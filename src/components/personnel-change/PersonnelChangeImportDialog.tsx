import React, { useState, useRef } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { 
  FileUp, 
  Download, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  XCircle, 
  Info 
} from 'lucide-react';
import { toast } from 'sonner';
import { 
  downloadImportTemplateWithValidation, 
  parseImportFile, 
  validateImportData, 
  ValidationError,
  excelRowToSubTable
} from '@/utils/excelImport';
import { 
  batchCreatePersonnelChanges,
  batchMarkPersonnelChangesEffective
} from '@/db/api';
import { supabase } from '@/db/supabase';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';

import { useAuth } from '@/contexts/AuthContext';

interface PersonnelChangeImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportSuccess?: () => void;
}

export function PersonnelChangeImportDialog({ open, onOpenChange, onImportSuccess }: PersonnelChangeImportDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState<'upload' | 'preview' | 'result'>('upload');
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  const [results, setResults] = useState<{
    success: number;
    failed: number;
    errors: string[];
  } | null>(null);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  
  const { profile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetState = () => {
    setFile(null);
    setImporting(false);
    setProgress(0);
    setStep('upload');
    setValidationErrors([]);
    setResults(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    const ext = selectedFile.name.split('.').pop()?.toLowerCase();
    if (!['xlsx', 'xls'].includes(ext || '')) {
      toast.error('仅支持 .xlsx 或 .xls 格式的 Excel 文件');
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error('文件大小不能超过 10MB');
      return;
    }

    setFile(selectedFile);
    setStep('preview');
    handleParse(selectedFile);
  };

  const handleParse = async (selectedFile: File) => {
    setImporting(true);
    setProgress(10);
    try {
      const data = await parseImportFile(selectedFile);
      setProgress(40);
      // 对“异动记录”页签进行校验
      const errors = validateImportData(data, { validateBasicInfo: false, validateSubTables: true });
      // 过滤掉非“异动记录”页签的错误，如果我们只关心这个页签
      const filteredErrors = errors.filter(e => e.sheetName === '异动记录');
      setValidationErrors(filteredErrors);
      setProgress(100);
      
      if (filteredErrors.length > 0) {
        toast.warning(`检测到 ${filteredErrors.length} 个数据校验错误`);
      }
    } catch (error) {
      console.error('解析文件失败:', error);
      toast.error('解析 Excel 文件失败，请检查文件格式');
      setStep('upload');
    } finally {
      setImporting(false);
      setProgress(0);
    }
  };

  const startImport = async () => {
    if (!file) return;
    setImporting(true);
    setStep('result');
    setProgress(10);

    try {
      const data = await parseImportFile(file);
      setProgress(30);

      const changeRows = data['异动记录'] || [];
      if (changeRows.length === 0) {
        throw new Error('未在 Excel 中找到“异动记录”工作表或数据为空');
      }

      const changesToImport: any[] = [];
      const errorMessages: string[] = [];
      let successCount = 0;
      let failedCount = 0;

      // 转换为数据库格式
      changeRows.forEach((row: any, idx: number) => {
        const record = excelRowToSubTable('异动记录', row);
        if (record) {
          // 默认设为待审批，后续统一触发生效
          changesToImport.push({
            ...record,
            approval_status: '待审批',
            operator_id: profile?.id,
            operator_name: profile?.full_name,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });
        } else {
          errorMessages.push(`第 ${idx + 2} 行数据无效，已跳过`);
          failedCount++;
        }
      });

      if (changesToImport.length > 0) {
        setProgress(50);
        // 分批插入变动记录
        const BATCH_SIZE = 50;
        const insertedIds: string[] = [];
        
        for (let i = 0; i < changesToImport.length; i += BATCH_SIZE) {
          const batch = changesToImport.slice(i, i + BATCH_SIZE);
          try {
            // 这里我们希望获取插入后的 ID，所以不用 batchCreatePersonnelChanges，
            // 或者修改它以返回 ID。由于我们后面需要触发生效，需要 ID。
            // 简单起见，这里直接用 supabase 插入并获取 ID
            const { data: inserted, error } = await supabase
              .from('personnel_change')
              .insert(batch)
              .select('id');
            
            if (error) throw error;
            if (inserted) {
              insertedIds.push(...inserted.map((item: any) => item.id));
              successCount += batch.length;
            }
          } catch (err: any) {
            failedCount += batch.length;
            errorMessages.push(`批次 ${Math.floor(i/BATCH_SIZE) + 1} 导入失败: ${err.message}`);
          }
          setProgress(50 + Math.floor((i / changesToImport.length) * 30));
        }

        // 统一触发生效逻辑（这会处理入职档案创建及同步）
        if (insertedIds.length > 0) {
          setProgress(85);
          try {
            const syncResult = await batchMarkPersonnelChangesEffective(insertedIds);
            if (syncResult && syncResult.errors && syncResult.errors.length > 0) {
              errorMessages.push(...syncResult.errors.map((e: string) => `同步详情: ${e}`));
            }
          } catch (err: any) {
            errorMessages.push(`变动记录已导入，但自动生效同步失败: ${err.message}。请在列表中手动点击生效。`);
          }
        }
      }

      setProgress(100);
      setResults({
        success: successCount,
        failed: failedCount,
        errors: errorMessages
      });
      
      if (onImportSuccess) onImportSuccess();
    } catch (error: any) {
      console.error('导入失败:', error);
      toast.error('执行导入时发生错误: ' + error.message);
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = async () => {
    setDownloadingTemplate(true);
    const toastId = toast.loading('正在准备异动记录模板，请稍候...');
    try {
      // 指定只下载异动记录页签
      await downloadImportTemplateWithValidation(['异动记录']);
      toast.success('下载模板成功', { id: toastId });
    } catch (error) {
      toast.error('下载模板失败', { id: toastId });
    } finally {
      setDownloadingTemplate(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => {
      if (!val) resetState();
      onOpenChange(val);
    }}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-6 py-4 border-b">
          <DialogTitle className="flex items-center gap-2">
            <FileUp className="h-5 w-5 text-primary" />
            人员异动数据导入
          </DialogTitle>
          <DialogDescription>
            批量导入入职、调动、离职等异动记录。入职记录生效后将自动创建人员档案。
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {step === 'upload' && (
            <div className="space-y-6">
              <div 
                className="border-2 border-dashed rounded-xl p-10 flex flex-col items-center justify-center gap-4 hover:bg-muted/50 transition-colors cursor-pointer group"
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <FileUp className="h-8 w-8 text-primary" />
                </div>
                <div className="text-center space-y-1">
                  <p className="font-semibold text-lg">点击选择文件</p>
                  <p className="text-sm text-muted-foreground">支持 .xlsx, .xls 格式，最大 10MB</p>
                </div>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept=".xlsx, .xls"
                  onChange={handleFileChange}
                />
              </div>

              <div className="flex items-center justify-center gap-3">
                <Button variant="outline" className="h-11" onClick={downloadTemplate} disabled={downloadingTemplate}>
                  {downloadingTemplate ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                  下载异动导入模板
                </Button>
              </div>
            </div>
          )}

          {step === 'preview' && (
            <div className="space-y-6">
              <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                <div className="h-10 w-10 rounded bg-background border flex items-center justify-center font-bold text-primary">
                  XLS
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{file?.name}</p>
                  <p className="text-xs text-muted-foreground">{(file?.size || 0) / 1024 / 1024 < 1 ? `${((file?.size || 0) / 1024).toFixed(1)} KB` : `${((file?.size || 0) / 1024 / 1024).toFixed(2)} MB`}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={resetState}>修改文件</Button>
              </div>

              {importing && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>正在解析文件...</span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>
              )}

              {!importing && validationErrors.length > 0 && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>发现 {validationErrors.length} 个校验错误</AlertTitle>
                  <AlertDescription>
                    <ScrollArea className="h-32 mt-2 pr-4">
                      <div className="space-y-2">
                        {validationErrors.map((err, idx) => (
                          <div key={idx} className="text-xs">
                            <span className="font-bold">[{err.sheetName}]</span> 第{err.row}行 {err.column}: <span className="text-destructive-foreground">{err.message}</span>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </AlertDescription>
                </Alert>
              )}

              {!importing && validationErrors.length === 0 && (
                <Alert className="bg-green-50 border-green-200 text-green-800">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <AlertTitle>校验通过</AlertTitle>
                  <AlertDescription>
                    文件解析成功，可以开始导入。
                  </AlertDescription>
                </Alert>
              )}

              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
                <p className="font-semibold flex items-center gap-1">
                  <Info className="h-4 w-4" /> 提示：
                </p>
                <ul className="list-disc list-inside mt-1 space-y-1">
                  <li>入职记录如果人员不存在，系统将根据导入的信息自动创建档案</li>
                  <li>导入后变动将自动标记为“已生效”，并同步更新人员当前状态</li>
                  <li>请确保变动类型（入职、调动等）与系统中定义一致</li>
                </ul>
              </div>
            </div>
          )}

          {step === 'result' && (
            <div className="space-y-6">
              {importing ? (
                <div className="py-10 flex flex-col items-center justify-center gap-4">
                  <Loader2 className="h-10 w-10 animate-spin text-primary" />
                  <div className="text-center">
                    <p className="font-semibold text-lg">正在导入并执行变动生效...</p>
                    <p className="text-sm text-muted-foreground">正在处理人员档案自动同步，请稍候。</p>
                  </div>
                  <Progress value={progress} className="w-64 h-2 mt-2" />
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center gap-4 p-6 bg-muted/30 rounded-xl border">
                    <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                      <CheckCircle2 className="h-8 w-8 text-primary" />
                    </div>
                    <div>
                      <p className="font-bold text-xl">导入任务完成</p>
                      <p className="text-sm text-muted-foreground">已处理完成异动记录导入及同步。</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                      <p className="text-xs text-green-700 font-medium">成功导入</p>
                      <p className="text-2xl font-bold text-green-800">{results?.success}</p>
                    </div>
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-xs text-red-700 font-medium">失败/跳过</p>
                      <p className="text-2xl font-bold text-red-800">{results?.failed}</p>
                    </div>
                  </div>

                  {results?.errors && results.errors.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm font-semibold flex items-center gap-2">
                        <XCircle className="h-4 w-4 text-destructive" />
                        详情/错误反馈
                      </p>
                      <ScrollArea className="h-32 border rounded-lg p-3 bg-muted/50">
                        {results.errors.map((err, idx) => (
                          <div key={idx} className="text-xs text-destructive mb-1 last:mb-0">
                            • {err}
                          </div>
                        ))}
                      </ScrollArea>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="px-6 py-4 border-t bg-muted/10">
          {step === 'upload' && (
            <Button variant="ghost" onClick={() => onOpenChange(false)}>取消</Button>
          )}
          {step === 'preview' && (
            <div className="flex gap-2 w-full justify-end">
              <Button variant="outline" onClick={resetState}>取消</Button>
              <Button onClick={startImport} disabled={importing}>
                {importing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
                开始导入
              </Button>
            </div>
          )}
          {step === 'result' && (
            <Button className="w-full h-11" onClick={() => onOpenChange(false)} disabled={importing}>
              关闭并刷新列表
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
