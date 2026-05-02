import React, { useState } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogDescription
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Progress } from '@/components/ui/progress';
import { Download, Upload, Info, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { 
  parseImportFile, 
  excelRowToSubTable, 
  downloadSubTableTemplate,
  SUB_FIELD_MAPPING,
  TEMPLATES,
  SUB_TABLE_UNIQUE_KEYS,
  isSameValue
} from '@/utils/excelImport';
import { bulkImportSubTable } from '@/db/api';
import { supabase } from '@/db/supabase';
import { recordOperation } from '@/db/api';
import { useAuth } from '@/contexts/AuthContext';

import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, FileCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PersonSubTableImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  personId: string;
  personName: string;
  idCard: string;
  tableName: string;
  sheetName: string;
  onSuccess: () => void;
}

export function PersonSubTableImportDialog({
  open,
  onOpenChange,
  personId,
  personName,
  idCard,
  tableName,
  sheetName,
  onSuccess
}: PersonSubTableImportDialogProps) {
  const { profile } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [mode, setMode] = useState<'append' | 'update' | 'overwrite'>('append');
  const [results, setResults] = useState<{ success: number; failed: number; errors: string[] } | null>(null);
  const [step, setStep] = useState<'upload' | 'preview' | 'result'>('upload');
  const [previewRows, setPreviewRows] = useState<any[]>([]);
  const [parsedData, setParsedData] = useState<any[]>([]);
  const [existingData, setExistingData] = useState<any[]>([]);
  const [comparing, setComparing] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!personId) {
      toast.error('请先保存人员基本信息');
      return;
    }
    if (e.target.files?.[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setImporting(true);
      setMessage('正在解析文件...');
      try {
        const excelData = await parseImportFile(selectedFile);
        const sheetKeys = Object.keys(excelData);
        const targetSheet = sheetKeys.find(k => k === sheetName) || sheetKeys[0];
        const rows = excelData[targetSheet] || [];

        if (rows.length === 0) {
          throw new Error(`在文件中未找到有效的 [${sheetName}] 数据`);
        }

        // 存储原始行用于预览（取前20行）
        setPreviewRows(rows.slice(0, 20));
        
        // 转换数据用于导入
        const converted = rows.map(r => {
          const item = excelRowToSubTable(sheetName, r);
          if (item) {
            return { ...item, id_card: idCard, person_id: personId };
          }
          return null;
        }).filter(Boolean);

        if (converted.length === 0) {
          throw new Error('没有解析到有效的记录，请检查模板格式');
        }

        setParsedData(converted);
        
        // 如果是追加或更新模式（虽然此处只有追加和覆盖，但为了预览对比，我们先获取现有数据）
        setComparing(true);
        const { data: existing, error: fetchErr } = await supabase
          .from(tableName)
          .select('*')
          .eq('person_id', personId);
        
        if (!fetchErr && existing) {
          setExistingData(existing);
        }

        setStep('preview');
      } catch (err: any) {
        toast.error(err.message || '文件解析失败');
        setFile(null);
      } finally {
        setImporting(false);
        setComparing(false);
      }
    }
  };

  const handleImport = async () => {
    if (parsedData.length === 0) return;

    setImporting(true);
    setProgress(5);
    setMessage('正在准备导入...');
    setResults(null);

    try {
      let finalData = parsedData;

      // 如果是更新模式，需要给数据打上标记
      if (mode === 'update') {
        const uniqueKeys = SUB_TABLE_UNIQUE_KEYS[sheetName] || [];
        finalData = parsedData.map(item => {
          const dbRecord = existingData.find(dbR => 
            uniqueKeys.every(k => isSameValue(item[k], dbR[k], k))
          );
          
          if (dbRecord) {
            // 检查差异
            const hasDiff = Object.entries(item).some(([field, value]) => {
              if (['id', 'person_id', 'id_card', 'created_at', 'updated_at'].includes(field)) return false;
              if (value === undefined || value === null || value === '') return false;
              return !isSameValue(value, dbRecord[field], field);
            });
            
            if (!hasDiff) return { ...item, _action: 'skip' };
            return { ...item, _action: 'update', _id: dbRecord.id };
          }
          return item;
        });
      }

      // 3. 处理覆盖模式
      if (mode === 'overwrite') {
        setMessage('正在清空历史记录 (覆盖模式)...');
        const { error: delErr } = await supabase
          .from(tableName)
          .delete()
          .eq('person_id', personId);
        
        if (delErr) throw new Error(`清空历史数据失败: ${delErr.message}`);
      }

      // 4. 执行导入
      const result = await bulkImportSubTable(tableName, finalData, (curr, total, msg) => {
        setMessage(msg);
        setProgress(20 + (curr / total) * 80);
      });

      setResults(result);
      setStep('result');
      setProgress(100);
      
      if (result.success > 0) {
        toast.success(`成功导入 ${result.success} 条数据`);
        onSuccess();
        
        // 记录日志
        if (profile?.id) {
          await recordOperation({
            userId: profile.id,
            type: '导入',
            object: `${personName} 的 ${sheetName}`,
            detail: `成功导入了 ${result.success} 条 ${sheetName} 记录`,
            personId: personId
          });
        }
      } else if (result.failed > 0) {
        toast.error('导入失败，请查看错误详情');
      }

    } catch (error) {
      console.error('导入出错:', error);
      toast.error(`导入出错: ${(error as Error).message}`);
    } finally {
      setImporting(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResults(null);
    setProgress(0);
    setMessage('');
    setImporting(false);
    setStep('upload');
    setPreviewRows([]);
    setParsedData([]);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if(!v) reset(); }}>
      <DialogContent className={cn(
        "transition-all duration-300 ease-in-out sm:max-w-none",
        step === 'preview' ? "w-[1200px]" : "w-[700px]",
        "max-w-[95vw]"
      )}>
        <DialogHeader>
          <DialogTitle>单独导入 - {sheetName}</DialogTitle>
          <DialogDescription>
            为人员 <span className="font-bold text-foreground">{personName}</span> 导入 {sheetName} 数据
          </DialogDescription>
        </DialogHeader>

        {step === 'upload' && (
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <Label>数据处理模式</Label>
              <RadioGroup value={mode} onValueChange={(v) => setMode(v as any)} className="grid grid-cols-3 gap-4">
                <div className={cn(
                  "flex items-center space-x-2 border p-3 rounded-lg hover:bg-muted/50 cursor-pointer",
                  mode === 'append' && "border-primary/50 bg-primary/5"
                )}>
                  <RadioGroupItem value="append" id="dlg-append" />
                  <Label htmlFor="dlg-append" className="cursor-pointer">追加模式</Label>
                </div>
                <div className={cn(
                  "flex items-center space-x-2 border p-3 rounded-lg hover:bg-muted/50 cursor-pointer",
                  mode === 'update' && "border-primary/50 bg-primary/5"
                )}>
                  <RadioGroupItem value="update" id="dlg-update" />
                  <Label htmlFor="dlg-update" className="cursor-pointer font-normal">
                    智能更新
                  </Label>
                </div>
                <div className={cn(
                  "flex items-center space-x-2 border p-3 rounded-lg hover:bg-muted/50 cursor-pointer",
                  mode === 'overwrite' && "border-primary/50 bg-primary/5"
                )}>
                  <RadioGroupItem value="overwrite" id="dlg-overwrite" />
                  <Label htmlFor="dlg-overwrite" className="cursor-pointer text-destructive">全量覆盖</Label>
                </div>
              </RadioGroup>
              <p className="text-xs text-muted-foreground pt-1">
                {mode === 'append' ? '仅新增上传的数据，不改变已有记录。' : 
                 mode === 'update' ? '根据唯一键匹配，仅更新有差异的字段。' :
                 '将清空该人员所有已有的' + sheetName + '记录，以本次上传为准。'}
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>上传 Excel 文件</Label>
                <Button variant="link" size="sm" onClick={() => downloadSubTableTemplate(sheetName, idCard, personName)} className="h-auto p-0">
                  <Download className="h-3 w-3 mr-1" /> 下载模板
                </Button>
              </div>
              <div 
                className={`border-2 border-dashed rounded-lg p-8 flex flex-col items-center justify-center transition-colors ${file ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'}`}
                onClick={() => !importing && document.getElementById('single-import-file')?.click()}
              >
                <input 
                  id="single-import-file" 
                  type="file" 
                  className="hidden" 
                  accept=".xlsx" 
                  onChange={handleFileChange}
                />
                {importing ? (
                  <div className="flex flex-col items-center">
                    <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
                    <p className="text-sm font-medium">{message}</p>
                  </div>
                ) : file ? (
                  <>
                    <CheckCircle2 className="h-8 w-8 text-primary mb-2" />
                    <p className="text-sm font-medium">{file.name}</p>
                    <p className="text-xs text-muted-foreground mt-1">{(file.size / 1024).toFixed(1)} KB</p>
                  </>
                ) : (
                  <>
                    <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                    <p className="text-sm font-medium">点击或拖拽上传</p>
                    <p className="text-xs text-muted-foreground mt-1">支持 .xlsx 格式文件</p>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {step === 'preview' && (
          <div className="space-y-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCheck className="h-5 w-5 text-green-500" />
                <span className="font-semibold text-sm">解析成功 - 待导入数据预览</span>
              </div>
              <Badge variant="outline">{parsedData.length} 条记录</Badge>
            </div>

            <ScrollArea className="h-[300px] border rounded-md">
              <Table>
                <TableHeader className="bg-muted/50 sticky top-0">
                  <TableRow>
                    {TEMPLATES[sheetName as keyof typeof TEMPLATES]?.map((h) => (
                      <TableHead key={h} className="text-sm font-bold whitespace-nowrap bg-muted/50">{h}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {previewRows.map((row, i) => {
                    const converted = excelRowToSubTable(sheetName, row);
                    const uniqueKeys = SUB_TABLE_UNIQUE_KEYS[sheetName] || [];
                    const dbRecord = converted ? existingData.find(dbR => 
                      uniqueKeys.every(k => isSameValue(converted[k], dbR[k], k))
                    ) : null;

                    return (
                      <TableRow key={i}>
                        {TEMPLATES[sheetName as keyof typeof TEMPLATES]?.map((h) => {
                          const dbField = SUB_FIELD_MAPPING[sheetName]?.[h];
                          const excelVal = converted?.[dbField];
                          const dbVal = dbRecord?.[dbField];
                          const hasDiff = mode === 'append' ? false : (dbRecord && !isSameValue(excelVal, dbVal, dbField));

                          return (
                            <TableCell 
                              key={h} 
                              className={cn(
                                "text-sm whitespace-nowrap px-4 py-2 border-r last:border-0",
                                hasDiff && "bg-orange-100 text-orange-800 font-semibold"
                              )}
                              title={hasDiff ? `系统现有值: ${String(dbVal || '空')}` : undefined}
                            >
                              {row[h] || '-'}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </ScrollArea>

            <div className="flex flex-wrap gap-x-6 gap-y-2 p-3 bg-blue-50 text-blue-700 rounded-lg text-xs items-center">
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 mt-0.5 shrink-0" />
                <p>请核对预览数据（展示前20条），确认后点击“开始导入”。</p>
              </div>
              {mode !== 'append' && (
                <div className="flex items-center gap-1.5 ml-auto">
                  <div className="w-3 h-3 bg-orange-100 border border-orange-300 rounded" />
                  <span>橙色背景表示系统已存在此记录且检测到差异字段</span>
                </div>
              )}
            </div>

            {importing && (
              <div className="space-y-2 pt-2">
                <div className="flex justify-between text-xs">
                  <span>{message}</span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            )}
          </div>
        )}

        {step === 'result' && results && (
          <div className="py-6 space-y-4">
            <div className={`p-4 rounded-lg flex items-start gap-3 ${results.failed === 0 ? 'bg-green-500/10 text-green-600' : 'bg-amber-500/10 text-amber-600'}`}>
              {results.failed === 0 ? <CheckCircle2 className="h-5 w-5 mt-0.5" /> : <AlertCircle className="h-5 w-5 mt-0.5" />}
              <div>
                <p className="font-semibold">导入完成</p>
                <p className="text-sm">成功: {results.success} 条 | 失败: {results.failed} 条</p>
              </div>
            </div>

            {results.errors.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">失败详情:</p>
                <ScrollArea className="max-h-40 border rounded p-2 bg-muted/30">
                  {results.errors.map((err, i) => (
                    <p key={i} className="text-xs text-destructive py-1 border-b last:border-0">{err}</p>
                  ))}
                </ScrollArea>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          {step === 'upload' && (
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={importing}>取消</Button>
          )}
          {step === 'preview' && (
            <>
              <Button variant="ghost" onClick={reset} disabled={importing}>重新上传</Button>
              <Button onClick={handleImport} disabled={importing}>
                {importing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                开始导入
              </Button>
            </>
          )}
          {step === 'result' && (
            <Button className="w-full" onClick={() => onOpenChange(false)}>关闭</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
