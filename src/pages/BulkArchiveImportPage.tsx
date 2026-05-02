import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle, 
  CardFooter 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  FileUp, 
  Loader2, 
  CheckCircle2, 
  XCircle, 
  Info, 
  ArrowLeft,
  X,
  FileSpreadsheet,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { 
  parseImportFile, 
  excelRowToPerson, 
  excelRowToSubTable, 
  validateImportData,
  downloadImportTemplate
} from '@/utils/excelImport';
import { 
  createPerson, 
  getPersonByIdCard, 
  updatePerson,
  bulkImportSubTable,
  createOperationLog,
  supabase
} from '@/db/api';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface FileStatus {
  file: File;
  status: 'pending' | 'parsing' | 'importing' | 'success' | 'error';
  progress: number;
  message?: string;
  personName?: string;
  idCard?: string;
}

export default function BulkArchiveImportPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [files, setFiles] = useState<FileStatus[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<{
    total: number;
    success: number;
    failed: number;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map(file => ({
        file,
        status: 'pending' as const,
        progress: 0
      }));
      setFiles(prev => [...prev, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    if (isProcessing) return;
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const clearFiles = () => {
    if (isProcessing) return;
    setFiles([]);
    setResults(null);
  };

  const processFiles = async () => {
    if (files.length === 0 || isProcessing) return;

    setIsProcessing(true);
    setResults(null);
    let successCount = 0;
    let failedCount = 0;

    const updatedFiles = [...files];

    for (let i = 0; i < updatedFiles.length; i++) {
      const fileStatus = updatedFiles[i];
      if (fileStatus.status === 'success') {
        successCount++;
        continue;
      }

      try {
        // Step 1: Parsing
        updatedFiles[i] = { ...fileStatus, status: 'parsing', progress: 20 };
        setFiles([...updatedFiles]);
        
        const data = await parseImportFile(fileStatus.file);
        
        // Step 2: Validate basic structure
        if (!data['基本信息'] || data['基本信息'].length === 0) {
          throw new Error('未找到“基本信息”工作表或内容为空');
        }

        const personData = excelRowToPerson(data['基本信息'][0]);
        const personName = personData.name || '未知人员';
        const idCard = personData.id_card;

        if (!idCard) {
          throw new Error('档案中缺少身份证号');
        }

        updatedFiles[i] = { ...updatedFiles[i], personName, idCard, progress: 40 };
        setFiles([...updatedFiles]);

        // Step 3: Data Validation
        const validationErrors = validateImportData(data, {
          validateBasicInfo: true,
          validateSubTables: false // For bulk archive, we might be more lenient or strict
        });

        if (validationErrors.length > 0) {
          const firstError = validationErrors[0];
          throw new Error(`数据校验失败: [${firstError.sheetName}] 第${firstError.row}行 ${firstError.message}`);
        }

        // Step 4: Import/Update
        updatedFiles[i] = { ...updatedFiles[i], status: 'importing', progress: 60 };
        setFiles([...updatedFiles]);

        // Check if person exists (including deleted ones)
        const trimmedIdCard = idCard.trim();
        const existingPerson = await getPersonByIdCard(trimmedIdCard, true);
        let personId: string;

        if (existingPerson) {
          // If person exists (possibly deleted), update and restore
          await updatePerson(existingPerson.id, { 
            ...personData, 
            deleted_at: null 
          } as any);
          personId = existingPerson.id;
        } else {
          // New person
          const newPerson = await createPerson(personData as any);
          personId = newPerson.id;
        }

        updatedFiles[i] = { ...updatedFiles[i], progress: 80 };
        setFiles([...updatedFiles]);

        // Import Sub-tables
        const subSheetNames = Object.keys(data).filter(name => name !== '基本信息');
        const dbTableMap: Record<string, string> = {
          '教育经历': 'education', 
          '工作经历': 'work_experience', 
          '年度考核': 'annual_assessment',
          '证书资格': 'certificate_qualification',
          '职称证书': 'certificate_qualification',
          '奖惩情况': 'reward_punishment', 
          '家庭成员': 'family_member',
          '岗位变动': 'position_change', 
          '合同信息': 'contract', 
          '注册执业资格': 'certificate_qualification',
          '职业资格': 'certificate_qualification',
          '出国证件': 'passport', 
          '兼职情况': 'parttime'
        };

        for (const sheetName of subSheetNames) {
          const dbTable = dbTableMap[sheetName];
          if (dbTable) {
            // If updating existing person, clear existing sub-table data to prevent duplicates
            if (existingPerson) {
              await supabase
                .from(dbTable)
                .delete()
                .eq('person_id', personId);
            }

            let rows = data[sheetName].map(row => {
              const subData = excelRowToSubTable(sheetName, row);
              if (!subData) return null;
              return { ...subData, person_id: personId, id_card: subData.id_card || trimmedIdCard };
            }).filter(Boolean);
            
            // 补充证书分类
            if (dbTable === 'certificate_qualification') {
              rows = rows.map(item => {
                if (item && !item.category) {
                  if (sheetName === '职称证书') item.category = '职称证书';
                  else if (sheetName === '注册执业资格') item.category = '注册/执业资格';
                  else if (sheetName === '职业资格') item.category = '职业资格';
                }
                return item;
              });
            }
            
            if (rows.length > 0) {
              await bulkImportSubTable(dbTable, rows);
            }
          }
        }

        // Success
        updatedFiles[i] = { ...updatedFiles[i], status: 'success', progress: 100 };
        successCount++;
        
        // Log operation
        if (profile) {
          await createOperationLog({
            operator_id: profile.id,
            operator_name: profile.full_name,
            operation_time: new Date().toISOString(),
            operation_type: existingPerson ? '修改' : '新增',
            operation_object: `档案导入: ${personName}`,
            operation_detail: `通过批量档案上传功能${existingPerson ? '更新' : '创建'}人员档案`
          });
        }
      } catch (err: any) {
        console.error(`Error processing file ${fileStatus.file.name}:`, err);
        updatedFiles[i] = { 
          ...updatedFiles[i], 
          status: 'error', 
          message: err.message || '未知错误',
          progress: 100 
        };
        failedCount++;
      }
      setFiles([...updatedFiles]);
    }

    setIsProcessing(false);
    setResults({
      total: updatedFiles.length,
      success: successCount,
      failed: failedCount
    });
    
    if (failedCount === 0) {
      toast.success(`成功导入 ${successCount} 份档案`);
    } else {
      toast.warning(`导入完成：${successCount} 成功, ${failedCount} 失败`);
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">人事档案批量上传</h1>
            <p className="text-muted-foreground text-sm">支持批量上传多个 Excel 档案文件，每个文件对应一位员工的完整信息</p>
          </div>
        </div>
        <Button variant="outline" onClick={() => downloadImportTemplate()}>
          下载档案模板
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 左侧：上传区域 */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>文件选择</CardTitle>
            <CardDescription>选择一个或多个 .xls/.xlsx 文件</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div 
              className={cn(
                "border-2 border-dashed rounded-lg p-10 flex flex-col items-center justify-center space-y-4 transition-colors",
                isProcessing ? "opacity-50 cursor-not-allowed" : "hover:border-primary cursor-pointer"
              )}
              onClick={() => !isProcessing && fileInputRef.current?.click()}
            >
              <div className="p-4 rounded-full bg-primary/10">
                <FileUp className="h-10 w-10 text-primary" />
              </div>
              <div className="text-center">
                <p className="font-medium">点击或拖拽文件到此处</p>
                <p className="text-sm text-muted-foreground">支持批量上传多个 Excel 档案</p>
              </div>
              <input 
                type="file" 
                multiple 
                accept=".xls,.xlsx" 
                className="hidden" 
                ref={fileInputRef}
                onChange={handleFileSelect}
                disabled={isProcessing}
              />
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-semibold flex items-center gap-2">
                <Info className="h-4 w-4" /> 导入说明
              </h4>
              <ul className="text-xs text-muted-foreground list-disc list-inside space-y-1">
                <li>每个 Excel 文件代表一个独立的人员档案</li>
                <li>文件必须包含名为“基本信息”的工作表</li>
                <li>其他工作表（如教育经历、工作经历）将作为子表数据导入</li>
                <li>如果系统中已存在相同身份证号的人员，将更新现有档案</li>
              </ul>
            </div>
          </CardContent>
          <CardFooter className="flex gap-2">
            <Button 
              className="flex-1" 
              onClick={processFiles} 
              disabled={files.length === 0 || isProcessing}
            >
              {isProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isProcessing ? '正在处理...' : '开始批量导入'}
            </Button>
            <Button variant="outline" onClick={clearFiles} disabled={isProcessing}>
              清空列表
            </Button>
          </CardFooter>
        </Card>

        {/* 右侧：列表区域 */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>待处理队列</CardTitle>
              <CardDescription>共有 {files.length} 个文件等待处理</CardDescription>
            </div>
            {results && (
              <div className="flex gap-2">
                <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">成功: {results.success}</Badge>
                <Badge variant="outline" className="text-red-600 border-red-200 bg-red-50">失败: {results.failed}</Badge>
              </div>
            )}
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[500px] pr-4">
              {files.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-[400px] text-muted-foreground space-y-2">
                  <FileSpreadsheet className="h-12 w-12 opacity-20" />
                  <p>暂无待处理的文件</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {files.map((item, index) => (
                    <div 
                      key={index} 
                      className={cn(
                        "p-4 border rounded-lg space-y-3 transition-shadow",
                        item.status === 'error' ? "border-red-200 bg-red-50/30" : "bg-card"
                      )}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <FileSpreadsheet className={cn(
                            "h-5 w-5 shrink-0",
                            item.status === 'success' ? "text-green-500" : 
                            item.status === 'error' ? "text-red-500" : "text-primary"
                          )} />
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{item.file.name}</p>
                            {item.personName && (
                              <p className="text-xs text-muted-foreground">
                                人员: {item.personName} {item.idCard && `(${item.idCard})`}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {item.status === 'pending' && (
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              onClick={() => removeFile(index)}
                              disabled={isProcessing}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          )}
                          {item.status === 'parsing' && (
                            <div className="flex items-center gap-2 text-primary text-xs font-medium">
                              <Loader2 className="h-3 w-3 animate-spin" /> 解析中
                            </div>
                          )}
                          {item.status === 'importing' && (
                            <div className="flex items-center gap-2 text-primary text-xs font-medium">
                              <Loader2 className="h-3 w-3 animate-spin" /> 导入中
                            </div>
                          )}
                          {item.status === 'success' && (
                            <div className="flex items-center gap-2 text-green-600 text-xs font-medium">
                              <CheckCircle2 className="h-4 w-4" /> 导入成功
                            </div>
                          )}
                          {item.status === 'error' && (
                            <div className="flex items-center gap-2 text-red-600 text-xs font-medium">
                              <XCircle className="h-4 w-4" /> 失败
                            </div>
                          )}
                        </div>
                      </div>
                      
                      {(item.status === 'parsing' || item.status === 'importing' || item.status === 'success') && (
                        <Progress value={item.progress} className="h-1" />
                      )}
                      
                      {item.status === 'error' && item.message && (
                        <Alert variant="destructive" className="py-2 px-3">
                          <AlertCircle className="h-4 w-4" />
                          <AlertDescription className="text-xs">
                            {item.message}
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
