import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  Upload, 
  ChevronLeft, 
  FileJson,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Loader2,
  Trash2,
  FileCheck,
  Download,
  FileSpreadsheet
} from 'lucide-react';
import { bulkImportRetirementAlerts, createOperationLog } from '@/db/api';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

export default function RetirementImportPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  
  const [file, setFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [importType, setImportType] = useState<'excel' | 'json' | null>(null);
  const [importMode, setImportMode] = useState<'append' | 'overwrite'>('append');
  
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, message: '' });
  const [result, setResult] = useState<{ success: number; failed: number; errors: string[] } | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    
    const isJson = selectedFile.name.endsWith('.json');
    const isExcel = selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls');

    if (!isJson && !isExcel) {
      toast.error('仅支持 .json 或 .xlsx/.xls 格式文件');
      return;
    }

    setFile(selectedFile);
    setImportType(isJson ? 'json' : 'excel');
    setParsing(true);
    setResult(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        let importedData: any[] = [];
        if (isJson) {
          const content = JSON.parse(e.target?.result as string);
          importedData = Array.isArray(content.data) ? content.data : (Array.isArray(content) ? content : []);
        } else {
          const workbook = XLSX.read(e.target?.result, { type: 'binary' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const rawData = XLSX.utils.sheet_to_json(worksheet);
          
          // Map Excel headers back to fields
          const headerMap: Record<string, string> = {
            '姓名': 'name',
            '性别': 'gender',
            '所属单位': 'company_name',
            '所属部门': 'department',
            '出生日期': 'birth_date',
            '退休日期': 'retirement_date',
            '延迟月数': 'delay_months',
            '退休年龄': 'retirement_age',
            '剩余天数': 'days_until_retirement',
            '预警等级': 'alert_level',
          };

          importedData = rawData.map((row: any) => {
            const item: any = {};
            Object.entries(row).forEach(([key, val]) => {
              if (headerMap[key]) {
                if (key === '预警等级') {
                  if (val === '一级') item[headerMap[key]] = 1;
                  else if (val === '二级') item[headerMap[key]] = 2;
                  else if (val === '三级') item[headerMap[key]] = 3;
                  else item[headerMap[key]] = 0;
                } else {
                  item[headerMap[key]] = val;
                }
              }
            });
            return item;
          });
        }

        if (importedData.length === 0) {
          throw new Error('未发现有效数据记录');
        }

        setData(importedData);
        toast.success(`解析成功，共 ${importedData.length} 条记录`);
      } catch (err: any) {
        toast.error('解析失败: ' + err.message);
        setFile(null);
      } finally {
        setParsing(false);
      }
    };

    if (isJson) {
      reader.readAsText(selectedFile);
    } else {
      reader.readAsBinaryString(selectedFile);
    }
  };

  const removeFile = () => {
    setFile(null);
    setData([]);
    setImportType(null);
    setResult(null);
  };

  async function handleImport() {
    if (data.length === 0) return;
    
    setImporting(true);
    try {
      const res = await bulkImportRetirementAlerts(data, importMode, (current, total, message) => {
        setProgress({ current, total, message });
      });
      
      setResult(res);
      
      if (profile?.id) {
        await createOperationLog({
          operator_id: profile.id,
          operator_name: profile.full_name || '未知',
          operation_time: new Date().toISOString(),
          operation_type: '导入',
          operation_object: '退休预警记录导入',
          operation_detail: `成功: ${res.success}, 失败: ${res.failed}, 模式: ${importMode}, 文件名: ${file?.name}`
        });
      }

      if (res.failed === 0) {
        toast.success('导入任务全部完成');
      } else {
        toast.warning(`导入完成，但存在 ${res.failed} 条失败记录`);
      }
    } catch (error: any) {
      toast.error('导入过程中发生异常: ' + error.message);
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/retirement/alerts')}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">预警记录导入</h1>
          <p className="text-muted-foreground text-sm">批量导入退休预警记录 (Excel / JSON)</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {!file ? (
            <Card>
              <CardContent className="pt-6">
                <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-12 text-center hover:bg-muted/50 transition-colors cursor-pointer relative">
                  <input
                    type="file"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={handleFileChange}
                    accept=".json,.xlsx,.xls"
                  />
                  <div className="flex flex-col items-center gap-2">
                    <Upload className="h-10 w-10 text-muted-foreground" />
                    <p className="text-sm font-medium">点击或将文件拖拽到此处</p>
                    <p className="text-xs text-muted-foreground">支持 .json 或 .xlsx/.xls 格式</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 p-2 rounded-lg text-primary">
                    {importType === 'json' ? <FileJson className="h-6 w-6" /> : <FileSpreadsheet className="h-6 w-6" />}
                  </div>
                  <div>
                    <CardTitle className="text-base">{file.name}</CardTitle>
                    <CardDescription>{(file.size / 1024 / 1024).toFixed(2)} MB</CardDescription>
                  </div>
                </div>
                {!importing && !result && (
                  <Button variant="ghost" size="icon" onClick={removeFile}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-6">
                {parsing ? (
                  <div className="flex flex-col items-center justify-center py-10 space-y-4">
                    <Loader2 className="h-10 w-10 animate-spin text-primary" />
                    <p className="text-muted-foreground">正在解析文件...</p>
                  </div>
                ) : data.length > 0 ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <Label className="text-xs">导入模式</Label>
                        <div className="flex gap-2">
                          <Button 
                            variant={importMode === 'append' ? 'default' : 'outline'} 
                            size="sm"
                            onClick={() => setImportMode('append')}
                            disabled={importing || !!result}
                          >
                            追加模式 (跳过冲突)
                          </Button>
                          <Button 
                            variant={importMode === 'overwrite' ? 'default' : 'outline'} 
                            size="sm"
                            onClick={() => setImportMode('overwrite')}
                            disabled={importing || !!result}
                          >
                            覆盖模式 (更新旧数据)
                          </Button>
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground">共计 {data.length} 条记录</span>
                    </div>
                    
                    <div className="border rounded-md max-h-[400px] overflow-auto">
                      <Table>
                        <TableHeader className="sticky top-0 bg-background z-10">
                          <TableRow>
                            <TableHead>姓名</TableHead>
                            <TableHead>退休日期</TableHead>
                            <TableHead>单位</TableHead>
                            <TableHead>预警</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {data.slice(0, 10).map((p, idx) => (
                            <TableRow key={idx}>
                              <TableCell className="font-medium">{p.name}</TableCell>
                              <TableCell>{p.retirement_date}</TableCell>
                              <TableCell>{p.company_name}</TableCell>
                              <TableCell>{p.alert_level}级</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>

                    {!result && (
                      <Button className="w-full" size="lg" onClick={handleImport} disabled={importing}>
                        {importing ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            正在导入 ({progress.current}/{progress.total})...
                          </>
                        ) : (
                          <>
                            <Upload className="h-4 w-4 mr-2" />
                            开始导入
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                ) : null}

                {result && (
                  <div className="space-y-6 pt-4 border-t">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-green-50 dark:bg-green-950/20 p-4 rounded-lg text-center border border-green-200 dark:border-green-900">
                        <div className="text-green-600 dark:text-green-400 font-bold text-2xl">{result.success}</div>
                        <div className="text-xs text-green-700 dark:text-green-500">成功处理</div>
                      </div>
                      <div className="bg-red-50 dark:bg-red-950/20 p-4 rounded-lg text-center border border-red-200 dark:border-red-900">
                        <div className="text-red-600 dark:text-red-400 font-bold text-2xl">{result.failed}</div>
                        <div className="text-xs text-red-700 dark:text-red-500">失败记录</div>
                      </div>
                    </div>

                    {result.errors.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-red-600">异常记录详情</span>
                        </div>
                        <div className="border rounded-md max-h-[200px] overflow-auto p-2 bg-muted/30">
                          {result.errors.slice(0, 50).map((err, idx) => (
                            <div key={idx} className="text-xs text-red-500 py-1 border-b last:border-0">
                              {err}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <Button variant="secondary" className="w-full" onClick={() => navigate('/retirement/alerts')}>
                      返回预警看板
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <FileCheck className="h-4 w-4" />
                导入规则
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-4">
              <div className="space-y-2">
                <p className="font-semibold text-xs">Excel 导入</p>
                <ul className="list-disc list-inside text-muted-foreground text-[11px] space-y-1">
                  <li>表头必须包含：姓名、退休日期、所属单位等字段</li>
                  <li>建议使用系统导出的 Excel 作为模板</li>
                </ul>
              </div>
              <div className="space-y-2">
                <p className="font-semibold text-xs">冲突处理</p>
                <ul className="list-disc list-inside text-muted-foreground text-[11px] space-y-1">
                  <li>系统通过人员 ID 或唯一标识进行匹配</li>
                  <li>追加模式：跳过已存在的记录</li>
                  <li>覆盖模式：更新已存在的记录</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">温馨提示</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-3">
              <div className="flex gap-2">
                <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
                <span>导入退休预警记录不会自动同步到人员档案基本信息中。</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
