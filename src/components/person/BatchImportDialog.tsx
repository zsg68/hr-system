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
  checkConflicts,
  checkSubTableConflicts
} from '@/utils/excelImport';
import { 
  bulkImportPersons, 
  bulkImportSubTable,
  getPersonsByIdCards
} from '@/db/api';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';

interface BatchImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportSuccess?: () => void;
}

export function BatchImportDialog({ open, onOpenChange, onImportSuccess }: BatchImportDialogProps) {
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

    // 前端校验：格式
    const ext = selectedFile.name.split('.').pop()?.toLowerCase();
    if (!['xlsx', 'xls'].includes(ext || '')) {
      toast.error('仅支持 .xlsx 或 .xls 格式的 Excel 文件');
      return;
    }

    // 前端校验：大小 (10MB 限制)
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
      const errors = validateImportData(data, { validateBasicInfo: true, validateSubTables: false });
      setValidationErrors(errors);
      setProgress(100);
      
      if (errors.length > 0) {
        toast.warning(`检测到 ${errors.length} 个数据校验错误`);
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

      const idCards = data['基本信息'] ? data['基本信息'].map((p: any) => p['身份证号*']).filter(Boolean) : [];
      let existingBasic: any[] = [];
      if (idCards.length > 0) {
        existingBasic = await getPersonsByIdCards(idCards);
      }
      setProgress(40);

      // 这里为了简化，直接使用导入逻辑
      const successCount = { value: 0 };
      const failedCount = { value: 0 };
      const errorMessages: string[] = [];

      // 导入基本信息
      if (data['基本信息']) {
        const personsToImport = data['基本信息'];
        try {
          const res = await bulkImportPersons(personsToImport, 'update', (current, total) => {
            setProgress(40 + Math.floor((current / total) * 30));
          }); 
          successCount.value += res.success;
          failedCount.value += res.failed;
          errorMessages.push(...res.errors);
        } catch (err: any) {
          failedCount.value += personsToImport.length;
          errorMessages.push(`基本信息导入失败: ${err.message}`);
        }
      }
      setProgress(80);

      // 导入分表 (这里简化处理，只导入已有的分表)
      const subSheetNames = [
        '教育经历', '工作经历', '年度考核', '证书资格', '奖惩情况', '家庭成员',
        '岗位变动', '合同信息', '出国证件', '兼职情况'
      ].filter(name => data[name]);

      for (let i = 0; i < subSheetNames.length; i++) {
        const sheetName = subSheetNames[i];
        const dbTableMap: Record<string, string> = {
          '教育经历': 'education', '工作经历': 'work_experience', '年度考核': 'annual_assessment',
          '证书资格': 'certificate_qualification', '奖惩情况': 'reward_punishment', '家庭成员': 'family_member',
          '岗位变动': 'position_change', '合同信息': 'contract', '出国证件': 'passport', '兼职情况': 'parttime'
        };
        try {
          const res = await bulkImportSubTable(dbTableMap[sheetName], data[sheetName], (current, total) => {
            const baseProgress = 80 + Math.floor((i / subSheetNames.length) * 20);
            setProgress(baseProgress + Math.floor((current / total) * (20 / subSheetNames.length)));
          });
          successCount.value += res.success;
          failedCount.value += res.failed;
          errorMessages.push(...res.errors);
        } catch (err: any) {
          errorMessages.push(`${sheetName} 导入失败: ${err.message}`);
        }
      }

      setProgress(100);
      setResults({
        success: successCount.value,
        failed: failedCount.value,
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
    const toastId = toast.loading('正在准备标准模板，请稍候...');
    try {
      await downloadImportTemplateWithValidation();
      toast.success('下载标准模板成功', { id: toastId });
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
            人员数据导入
          </DialogTitle>
          <DialogDescription>
            支持从 Excel 文件批量导入或更新人员档案。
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
                  下载标准模板
                </Button>
                <Button variant="ghost" className="h-11 text-muted-foreground" onClick={() => window.open('/import', '_blank')}>
                  <Info className="mr-2 h-4 w-4" />
                  查看详细导入指南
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
                    文件解析成功，未发现数据格式错误，可以开始导入。
                  </AlertDescription>
                </Alert>
              )}

              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
                <p className="font-semibold flex items-center gap-1">
                  <Info className="h-4 w-4" /> 提示：
                </p>
                <ul className="list-disc list-inside mt-1 space-y-1">
                  <li>系统将根据身份证号自动更新已存在的记录</li>
                  <li>新增分表数据将追加到对应人员档案中</li>
                  <li>如有重大错误，导入将中止</li>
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
                    <p className="font-semibold text-lg">正在导入数据...</p>
                    <p className="text-sm text-muted-foreground">请勿关闭窗口，导入完成后将显示结果反馈。</p>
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
                      <p className="text-sm text-muted-foreground">已处理完成所有工作表数据。</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                      <p className="text-xs text-green-700 font-medium">成功导入/更新</p>
                      <p className="text-2xl font-bold text-green-800">{results?.success}</p>
                    </div>
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-xs text-red-700 font-medium">处理失败</p>
                      <p className="text-2xl font-bold text-red-800">{results?.failed}</p>
                    </div>
                  </div>

                  {results?.errors && results.errors.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm font-semibold flex items-center gap-2">
                        <XCircle className="h-4 w-4 text-destructive" />
                        失败详情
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
              <Button onClick={startImport} disabled={importing || validationErrors.length > 50}>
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
