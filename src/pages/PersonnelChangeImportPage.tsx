import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  ChevronLeft, 
  Upload, 
  FileUp,
  FileSpreadsheet,
  FileJson,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  Loader2,
  Download,
  Briefcase,
  UserPlus,
  UserMinus,
  RefreshCcw,
  Share2,
  History
} from 'lucide-react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription, 
  DialogFooter 
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { bulkImportPersonnelChanges, createOperationLog, batchMarkPersonnelChangesEffective, createImportHistory, supabase } from '@/db/api';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

import JSZip from 'jszip';
import { saveAs } from 'file-saver';

const TEMPLATE_CONFIGS = {
  '入职': ['人员姓名', '性别', '出生日期', '身份证号', '电话号码', '政治面貌', '籍贯', '家庭住址', '学历', '学习方式', '毕业学校', '专业', '变动后职位', '生效日期', '薪酬待遇', '招聘理由', '备注'],
  '离职': ['人员姓名', '身份证号', '变动前单位', '变动前部门', '变动前职位', '到岗日期', '当年度工作月份', '人员性质', '离职类型', '详细离职原因', '申请日期', '正式辞职时间', '交接人', '交接日期', '交接内容', '备注'],
  '内部调动': ['人员姓名', '性别', '出生年月', '文化程度', '参加工作时间', '现任工种', '工资等级', '户粮关系', '原合同期限', '原工作单位', '家庭住址', '转移到何单位', '转移工作理由', '生效日期', '备注'],
  '借调': ['人员姓名', '身份证号', '变动前单位', '变动前部门', '借入单位/部门', '借调岗位', '生效日期', '结束日期', '借调原因', '是否保留原岗位', '备注'],
  '兼职': ['人员姓名', '身份证号', '主职部门', '兼职单位', '兼职岗位', '开始日期', '结束日期', '工作内容', '额外薪酬', '备注']
};

const HEADER_MAP: Record<string, string> = {
  '人员姓名': 'person_name',
  '姓名': 'person_name',
  '身份证号': 'id_card',
  '证件号码': 'id_card',
  '变动类型': 'change_type',
  '变动前单位': 'from_company',
  '变动前部门': 'from_department',
  '变动前职位': 'from_position',
  '变动后单位': 'to_company',
  '变动后部门': 'to_department',
  '变动后职位': 'to_position',
  '生效日期': 'effective_date',
  '变动原因': 'change_reason',
  '备注': 'remark',
  '到岗日期': 'onboarding_date',
  '是否试用期': 'in_probation',
  '提出辞职时间': 'application_date',
  '正式辞职时间': 'effective_date',
  '离职原因': 'change_reason',
  '交接人': 'handover_recipient',
  '交接日期': 'handover_date',
  '交接内容': 'handover_content',
  '性别': 'gender',
  '出生日期': 'birth_date',
  '政治面貌': 'political_status',
  '籍贯': 'native_place',
  '学历': 'education_level',
  '学习方式': 'study_mode',
  '毕业学校': 'graduation_school',
  '专业': 'major',
  '人员性质': 'person_nature',
  '电话号码': 'mobile',
  '手机号': 'mobile',
  '联系电话': 'mobile',
  '薪酬待遇': 'salary_package',
  '工资待遇': 'salary_package',
  '家庭住址': 'home_address',
  '家庭地址': 'home_address',
  '招聘理由': 'recruitment_reason',
  '现任工种': 'current_job_type',
  '工资等级': 'salary_level',
  '户粮关系': 'household_registration_type',
  '原合同期限': 'original_contract_term',
  '参加工作时间': 'onboarding_date',
  '原工作单位': 'from_company',
  '转移到何单位': 'to_company',
  '转移工作理由': 'change_reason',
  '出生年月': 'birth_date',
  '文化程度': 'education_level',
  '离职类型': 'dimission_type',
  '详细离职原因': 'dimission_reason_detail',
  '申请日期': 'application_date',
  '当年度工作月份': 'work_months_current_year',
  '薪资是否变化': 'is_salary_changed',
  '结束日期': 'end_date',
  '是否保留原岗位': 'keep_original_position',
  '借入单位/部门': 'to_company',
  '借调岗位': 'to_position',
  '借调原因': 'change_reason',
  '主职部门': 'from_department',
  '兼职单位': 'to_company',
  '兼职岗位': 'to_position',
  '工作内容': 'change_reason',
  '额外薪酬': 'is_extra_compensation',
  '开始日期': 'effective_date',
  '调动原因': 'change_reason',
  '新部门': 'to_department',
  '新岗位': 'to_position',
  '拟任职位': 'to_position',
};

export default function PersonnelChangeImportPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [importing, setImporting] = useState(false);
  const [importMode, setImportMode] = useState<'append' | 'overwrite'>('append');
  const [autoEffective, setAutoEffective] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressMsg, setProgressMsg] = useState('');
  const [importResult, setImportResult] = useState<{ success: number; failed: number; errors: string[] } | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setImportResult(null);
    setProgress(0);
    
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = event.target?.result;
        if (selectedFile.name.endsWith('.json')) {
          const json = JSON.parse(data as string);
          setPreviewData(Array.isArray(json) ? json.slice(0, 5) : (json.data?.slice(0, 5) || []));
        } else {
          const workbook = XLSX.read(data, { type: 'binary' });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          const rawData = XLSX.utils.sheet_to_json(sheet);
          
          // Map headers
          const mappedData = rawData.map((row: any) => {
            const newRow: any = {};
            Object.entries(row).forEach(([key, value]) => {
              const mappedKey = HEADER_MAP[key.trim()] || key;
              newRow[mappedKey] = value;
            });
            return newRow;
          });
          setPreviewData(mappedData.slice(0, 5));
        }
      } catch (error) {
        toast.error('文件解析失败，请检查文件格式');
        setFile(null);
      }
    };

    if (selectedFile.name.endsWith('.json')) {
      reader.readAsText(selectedFile);
    } else {
      reader.readAsBinaryString(selectedFile);
    }
  };

  const handleImport = async () => {
    if (!file) return;
    setImporting(true);
    setImportResult(null);
    
    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const data = event.target?.result;
        let finalData: any[] = [];
        
        if (file.name.endsWith('.json')) {
          const json = JSON.parse(data as string);
          finalData = Array.isArray(json) ? json : (json.data || []);
        } else {
          const workbook = XLSX.read(data, { type: 'binary' });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          const rawData = XLSX.utils.sheet_to_json(sheet);
          finalData = rawData.map((row: any) => {
            const newRow: any = {};
            Object.entries(row).forEach(([key, value]) => {
              const mappedKey = HEADER_MAP[key.trim()] || key;
              newRow[mappedKey] = value;
            });
            return newRow;
          });
        }

        // 创建导入历史记录
        let batchId: string | undefined;
        try {
          const history = await createImportHistory({
            importer_id: profile?.id,
            import_type: '人员变动',
            file_name: file.name,
            status: '已完成'
          });
          batchId = history.id;
        } catch (historyErr) {
          console.error('Failed to create import history:', historyErr);
        }

        const res = await bulkImportPersonnelChanges(finalData, importMode, (curr, total, msg) => {
          setProgress(Math.round((curr / total) * 100));
          setProgressMsg(msg);
        }, batchId);

        // 更新历史记录的数量
        if (batchId) {
          try {
            await supabase.from('import_history')
              .update({ 
                success_count: res.success, 
                failed_count: res.failed,
                status: res.failed > 0 && res.success === 0 ? '失败' : '已完成'
              })
              .eq('id', batchId);
          } catch (updateErr) {
            console.error('Failed to update import history stats:', updateErr);
          }
        }

        // 如果开启了自动生效，调用批量生效接口
        if (autoEffective && res.ids.length > 0) {
          setProgressMsg('正在执行自动生效同步...');
          try {
            await batchMarkPersonnelChangesEffective(res.ids);
            toast.success('变动记录已导入并自动生效同步');
          } catch (syncErr: any) {
            console.error('自动生效同步失败:', syncErr);
            toast.error('导入成功，但自动生效同步失败: ' + syncErr.message);
          }
        }

        setImportResult(res);
        
        if (profile?.id) {
          await createOperationLog({
            operator_id: profile.id,
            operator_name: profile.full_name || '未知',
            operation_time: new Date().toISOString(),
            operation_type: '导入',
            operation_object: '人员异动记录导入',
            operation_detail: `成功: ${res.success}, 失败: ${res.failed}, 模式: ${importMode}, 文件名: ${file.name}`
          });
        }

        if (res.failed === 0) {
          toast.success('导入成功');
        } else if (res.success > 0) {
          toast.warning(`导入完成，但有 ${res.failed} 条失败`);
        } else {
          toast.error('导入全部失败');
        }
      };

      if (file.name.endsWith('.json')) {
        reader.readAsText(file);
      } else {
        reader.readAsBinaryString(file);
      }
    } catch (error: any) {
      toast.error('导入过程中发生错误: ' + error.message);
    } finally {
      setImporting(false);
    }
  };

  const clearFile = () => {
    setFile(null);
    setPreviewData([]);
    setImportResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false);

  const generateTemplateBuffer = (type: string) => {
    const columns = TEMPLATE_CONFIGS[type as keyof typeof TEMPLATE_CONFIGS];
    const sampleRow: Record<string, string> = {};
    columns.forEach(col => {
      sampleRow[col] = '';
    });
    
    // Add some sample data if needed
    sampleRow['人员姓名'] = '示例姓名';
    sampleRow['身份证号'] = '110101199001011234';
    if (type === '入职') {
      sampleRow['生效日期'] = '2023-10-01';
      sampleRow['变动后职位'] = '专员';
      sampleRow['电话号码'] = '13800000000';
      sampleRow['薪酬待遇'] = '10k-15k';
      sampleRow['家庭住址'] = '上海市浦东新区...';
      sampleRow['招聘理由'] = '业务扩展需要';
    } else if (type === '离职') {
      sampleRow['正式辞职时间'] = '2023-10-01';
      sampleRow['离职类型'] = '辞职';
    } else if (type === '内部调动') {
      sampleRow['生效日期'] = '2023-10-01';
      sampleRow['薪资是否变化'] = '否';
    } else if (type === '借调') {
      sampleRow['生效日期'] = '2023-10-01';
      sampleRow['是否保留原岗位'] = '是';
    } else if (type === '兼职') {
      sampleRow['开始日期'] = '2023-10-01';
      sampleRow['额外薪酬'] = '否';
    }

    const ws = XLSX.utils.json_to_sheet([sampleRow], { header: columns });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, type);
    return XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  };

  const handleDownloadTemplate = (type: string | 'all') => {
    if (type === 'all') {
      const zip = new JSZip();
      Object.keys(TEMPLATE_CONFIGS).forEach(t => {
        const buffer = generateTemplateBuffer(t);
        zip.file(`人员异动导入模板_${t}.xlsx`, buffer);
      });
      zip.generateAsync({ type: 'blob' }).then((content) => {
        saveAs(content, '人员异动导入模板_全部.zip');
      });
    } else {
      const buffer = generateTemplateBuffer(type);
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      saveAs(blob, `人员异动导入模板_${type}.xlsx`);
    }
    setIsTemplateDialogOpen(false);
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/personnel-changes')}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">人员异动记录导入</h1>
          <p className="text-muted-foreground text-sm">通过 Excel 或 JSON 文件批量导入变动记录</p>
        </div>
        <div className="ml-auto">
          <Button variant="outline" onClick={() => navigate('/personnel-changes/import-history')}>
            <History className="h-4 w-4 mr-2" />
            查看导入历史
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg">文件上传</CardTitle>
            <CardDescription>支持 .xlsx, .xls, .json 格式</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div 
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${file ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-primary'}`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const droppedFile = e.dataTransfer.files[0];
                if (droppedFile) {
                  const fakeEvent = { target: { files: [droppedFile] } } as any;
                  handleFileChange(fakeEvent);
                }
              }}
            >
              {file ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-center gap-3 text-primary">
                    {file.name.endsWith('.json') ? <FileJson className="h-10 w-10" /> : <FileSpreadsheet className="h-10 w-10" />}
                    <div className="text-left">
                      <p className="font-medium truncate max-w-[200px]">{file.name}</p>
                      <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(2)} KB</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={clearFile} disabled={importing}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-muted w-12 h-12 rounded-full flex items-center justify-center mx-auto">
                    <Upload className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium">点击或拖拽文件上传</p>
                    <p className="text-xs text-muted-foreground">推荐使用标准 Excel 模板</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                    选择文件
                  </Button>
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept=".xlsx,.xls,.json"
                onChange={handleFileChange}
              />
            </div>

            <div className="space-y-3">
              <Label>导入模式</Label>
              <RadioGroup value={importMode} onValueChange={(v: any) => setImportMode(v)} disabled={importing}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="append" id="append" />
                  <Label htmlFor="append" className="cursor-pointer">追加：跳过重复记录</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="overwrite" id="overwrite" />
                  <Label htmlFor="overwrite" className="cursor-pointer">覆盖：更新冲突记录</Label>
                </div>
              </RadioGroup>
            </div>

            <div className="flex items-center space-x-2 border p-3 rounded-md bg-muted/30">
              <Checkbox 
                id="auto-effective" 
                checked={autoEffective} 
                onCheckedChange={(v) => setAutoEffective(!!v)} 
                disabled={importing}
              />
              <div className="grid gap-1.5 leading-none">
                <Label 
                  htmlFor="auto-effective" 
                  className="text-sm font-medium leading-none cursor-pointer"
                >
                  导入后直接自动生效
                </Label>
                <p className="text-xs text-muted-foreground">
                  导入成功的记录将立即同步到人员档案，并生成档案记录。
                </p>
              </div>
            </div>

            <Button className="w-full" size="lg" disabled={!file || importing} onClick={handleImport}>
              {importing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  正在导入...
                </>
              ) : (
                <>
                  <FileUp className="h-4 w-4 mr-2" />
                  开始导入
                </>
              )}
            </Button>

            <Button variant="outline" className="w-full" onClick={() => setIsTemplateDialogOpen(true)}>
              <Download className="h-4 w-4 mr-2" />
              下载 Excel 模板
            </Button>
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          {importing && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">导入进度</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Progress value={progress} className="h-2" />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{progressMsg}</span>
                  <span>{progress}%</span>
                </div>
              </CardContent>
            </Card>
          )}

          {importResult && (
            <Alert variant={importResult.failed > 0 ? "destructive" : "default"} className={importResult.failed === 0 ? "border-green-500 bg-green-50" : ""}>
              {importResult.failed > 0 ? <AlertCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4 text-green-500" />}
              <AlertTitle>{importResult.failed > 0 ? '导入完成（含错误）' : '导入成功'}</AlertTitle>
              <AlertDescription>
                成功: {importResult.success} 条，失败: {importResult.failed} 条。
                {importResult.errors.length > 0 && (
                  <div className="mt-2 max-h-[200px] overflow-y-auto text-xs space-y-1">
                    {importResult.errors.slice(0, 10).map((err, idx) => (
                      <p key={idx}>• {err}</p>
                    ))}
                    {importResult.errors.length > 10 && <p>... 以及另外 {importResult.errors.length - 10} 个错误</p>}
                  </div>
                )}
              </AlertDescription>
            </Alert>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">数据预览</CardTitle>
              <CardDescription>显示前 5 条待导入数据</CardDescription>
            </CardHeader>
            <CardContent>
              {previewData.length > 0 ? (
                <div className="border rounded-md">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>人员姓名</TableHead>
                        <TableHead>变动类型</TableHead>
                        <TableHead>生效/辞职日期</TableHead>
                        <TableHead>内容预览</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {previewData.map((row, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{row.person_name || '未知'}</TableCell>
                          <TableCell>{row.change_type || '-'}</TableCell>
                          <TableCell>{row.effective_date || '-'}</TableCell>
                          <TableCell className="text-xs max-w-[200px] truncate">
                            {row.change_type === '离职' 
                              ? `原因: ${row.change_reason || '-'}, 交接人: ${row.handover_recipient || '-'}`
                              : `${row.from_company || '-'} → ${row.to_company || '-'}`
                            }
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground bg-muted/20 rounded-lg border-2 border-dashed">
                  上传文件后可在此预览数据
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={isTemplateDialogOpen} onOpenChange={setIsTemplateDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>下载导入模板</DialogTitle>
            <DialogDescription>请选择需要下载的变动类型模板，支持按类型单独下载或一键全部下载</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 py-4">
            <Button 
              variant="outline" 
              className="h-24 flex flex-col gap-2 hover:border-primary hover:text-primary"
              onClick={() => handleDownloadTemplate('入职')}
            >
              <UserPlus className="h-8 w-8 text-green-500" />
              <span>入职模板</span>
            </Button>
            <Button 
              variant="outline" 
              className="h-24 flex flex-col gap-2 hover:border-primary hover:text-primary"
              onClick={() => handleDownloadTemplate('离职')}
            >
              <UserMinus className="h-8 w-8 text-red-500" />
              <span>离职模板</span>
            </Button>
            <Button 
              variant="outline" 
              className="h-24 flex flex-col gap-2 hover:border-primary hover:text-primary"
              onClick={() => handleDownloadTemplate('内部调动')}
            >
              <RefreshCcw className="h-8 w-8 text-blue-500" />
              <span>内部调动模板</span>
            </Button>
            <Button 
              variant="outline" 
              className="h-24 flex flex-col gap-2 hover:border-primary hover:text-primary"
              onClick={() => handleDownloadTemplate('借调')}
            >
              <Share2 className="h-8 w-8 text-purple-500" />
              <span>借调模板</span>
            </Button>
            <Button 
              variant="outline" 
              className="h-24 flex flex-col gap-2 hover:border-primary hover:text-primary"
              onClick={() => handleDownloadTemplate('兼职')}
            >
              <Briefcase className="h-8 w-8 text-orange-500" />
              <span>兼职模板</span>
            </Button>
            <Button 
              variant="default" 
              className="h-24 flex flex-col gap-2"
              onClick={() => handleDownloadTemplate('all')}
            >
              <Download className="h-8 w-8" />
              <span>全部下载 (ZIP)</span>
            </Button>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsTemplateDialogOpen(false)}>取消</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
