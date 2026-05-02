import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  Download, 
  ChevronLeft, 
  Filter, 
  Calendar,
  FileJson,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Activity
} from 'lucide-react';
import { queryPersonnelChanges, supabase, createOperationLog } from '@/db/api';
import type { PersonnelChange } from '@/types/types';
import { toast } from 'sonner';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import * as XLSX from 'xlsx';

const EXPORT_FIELDS = [
  { id: 'person_name', label: '人员姓名', group: '基本信息' },
  { id: 'id_card', label: '身份证号', group: '基本信息' },
  { id: 'change_type', label: '变动类型', group: '变动信息' },
  { id: 'effective_date', label: '生效日期/正式辞职时间', group: '变动信息' },
  { id: 'approval_status', label: '审批状态', group: '变动信息' },
  { id: 'from_company', label: '变动前单位', group: '变动前' },
  { id: 'from_department', label: '变动前部门', group: '变动前' },
  { id: 'from_position', label: '变动前职位', group: '变动前' },
  { id: 'to_company', label: '变动后单位', group: '变动后' },
  { id: 'to_department', label: '变动后部门', group: '变动后' },
  { id: 'to_position', label: '变动后职位', group: '变动后' },
  { id: 'is_salary_changed', label: '薪资是否变化', group: '变动信息' },
  { id: 'is_extra_compensation', label: '额外薪酬', group: '变动信息' },
  { id: 'keep_original_position', label: '是否保留原岗位', group: '变动信息' },
  { id: 'end_date', label: '结束日期', group: '变动信息' },
  { id: 'onboarding_date', label: '到岗日期', group: '离职信息' },
  { id: 'in_probation', label: '是否试用期', group: '离职信息' },
  { id: 'application_date', label: '提出辞职时间', group: '离职信息' },
  { id: 'change_reason', label: '离职原因/变动原因', group: '异动理由' },
  { id: 'handover_recipient', label: '交接人', group: '离职信息' },
  { id: 'handover_date', label: '交接日期', group: '离职信息' },
  { id: 'handover_content', label: '交接内容', group: '离职信息' },
  { id: 'gender', label: '性别', group: '入职信息' },
  { id: 'birth_date', label: '出生日期', group: '入职信息' },
  { id: 'political_status', label: '政治面貌', group: '入职信息' },
  { id: 'native_place', label: '籍贯', group: '入职信息' },
  { id: 'education_level', label: '学历', group: '入职信息' },
  { id: 'study_mode', label: '学习方式', group: '入职信息' },
  { id: 'graduation_school', label: '毕业学校', group: '入职信息' },
  { id: 'major', label: '专业', group: '入职信息' },
  { id: 'person_nature', label: '人员性质', group: '变动信息' },
  { id: 'remark', label: '备注', group: '基本信息' },
];

export default function PersonnelChangeExportPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  
  // Data State
  const [changes, setChanges] = useState<PersonnelChange[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 15;

  // Selection State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [exportAll, setExportAll] = useState(false);
  const [exportFormat, setExportFormat] = useState<'excel' | 'json'>('excel');
  const [selectedFields, setSelectedFields] = useState<string[]>(EXPORT_FIELDS.map(f => f.id));

  // Filter State
  const [filters, setFilters] = useState({
    person_name: '',
    change_type: '',
    approval_status: '',
    effective_date_start: '',
    effective_date_end: ''
  });

  useEffect(() => {
    fetchChanges();
  }, [page, filters]);

  async function fetchChanges() {
    setLoading(true);
    try {
      const result = await queryPersonnelChanges({
        ...filters,
        change_type: filters.change_type === 'all' ? undefined : filters.change_type as any,
        approval_status: filters.approval_status === 'all' ? undefined : filters.approval_status as any,
        page,
        page_size: pageSize
      });
      setChanges(result.data);
      setTotal(result.total);
    } catch (error) {
      toast.error('获取人员异动记录失败');
    } finally {
      setLoading(false);
    }
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const ids = changes.map(c => c.id);
      setSelectedIds(prev => Array.from(new Set([...prev, ...ids])));
    } else {
      const ids = changes.map(c => c.id);
      setSelectedIds(prev => prev.filter(id => !ids.includes(id)));
    }
  };

  const handleToggleChange = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const [isExporting, setIsExporting] = useState(false);

  async function handleExport() {
    const idsToExport = exportAll ? [] : selectedIds;
    if (!exportAll && idsToExport.length === 0) {
      toast.error('请至少选择一条记录');
      return;
    }
    
    setIsExporting(true);
    try {
      let dataToExport: any[] = [];
      if (exportAll) {
        // 分页获取全部数据，或者如果数据量不大直接获取
        const { data, error } = await supabase.from('personnel_change').select('*');
        if (error) throw error;
        dataToExport = data || [];
      } else {
        const BATCH_SIZE = 100;
        for (let i = 0; i < idsToExport.length; i += BATCH_SIZE) {
          const chunk = idsToExport.slice(i, i + BATCH_SIZE);
          const { data, error } = await supabase.from('personnel_change').select('*').in('id', chunk);
          if (error) throw error;
          if (data) dataToExport = [...dataToExport, ...data];
        }
      }

      if (exportFormat === 'json') {
        const blob = new Blob([JSON.stringify({
          version: "1.0",
          export_time: new Date().toLocaleString(),
          type: "personnel_change",
          data: dataToExport
        }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `人员异动导出_${new Date().getTime()}.json`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        // Excel Export
        const excelData = dataToExport.map(item => {
          const row: any = {};
          EXPORT_FIELDS.forEach(f => {
            if (selectedFields.includes(f.id)) {
              row[f.label] = (item as any)[f.id];
            }
          });
          return row;
        });
        
        const ws = XLSX.utils.json_to_sheet(excelData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, '人员异动记录');
        XLSX.writeFile(wb, `人员异动导出_${new Date().getTime()}.xlsx`);
      }

      if (profile?.id) {
        await createOperationLog({
          operator_id: profile.id,
          operator_name: profile.full_name || '未知',
          operation_time: new Date().toISOString(),
          operation_type: '导出',
          operation_object: '人员异动记录导出',
          operation_detail: `导出了 ${dataToExport.length} 条人员异动记录，格式: ${exportFormat}`
        });
      }

      toast.success('导出完成');
    } catch (error: any) {
      toast.error('导出失败: ' + error.message);
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/personnel-changes')}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">人员异动记录导出</h1>
          <p className="text-muted-foreground text-sm">按筛选条件导出人员异动数据</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Filter className="h-4 w-4" />
                数据筛选
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>人员姓名</Label>
                  <Input 
                    placeholder="搜索姓名" 
                    value={filters.person_name} 
                    onChange={e => setFilters(f => ({ ...f, person_name: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>变动类型</Label>
                  <Select 
                    value={filters.change_type} 
                    onValueChange={(v) => setFilters(f => ({ ...f, change_type: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="全部类型" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部类型</SelectItem>
                      <SelectItem value="入职">入职</SelectItem>
                      <SelectItem value="离职">离职</SelectItem>
                      <SelectItem value="内部调动">内部调动</SelectItem>
                      <SelectItem value="晋升">晋升</SelectItem>
                      <SelectItem value="降职">降职</SelectItem>
                      <SelectItem value="转正">转正</SelectItem>
                      <SelectItem value="试用期延长">试用期延长</SelectItem>
                      <SelectItem value="借调">借调</SelectItem>
                      <SelectItem value="返岗">返岗</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>审批状态</Label>
                  <Select 
                    value={filters.approval_status} 
                    onValueChange={(v) => setFilters(f => ({ ...f, approval_status: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="全部状态" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部状态</SelectItem>
                      <SelectItem value="待审批">待审批</SelectItem>
                      <SelectItem value="已批准">已批准</SelectItem>
                      <SelectItem value="已驳回">已驳回</SelectItem>
                      <SelectItem value="已生效">已生效</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div className="space-y-1">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  变动记录选择
                </CardTitle>
                <CardDescription>已选中 {exportAll ? total : selectedIds.length} 条</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox 
                  id="export-all" 
                  checked={exportAll} 
                  onCheckedChange={(c) => setExportAll(!!c)} 
                />
                <Label htmlFor="export-all">导出全部 (忽略筛选)</Label>
              </div>
            </CardHeader>
            <CardContent>
              <div className="border rounded-md overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px]">
                        <Checkbox 
                          checked={changes.length > 0 && changes.every(c => selectedIds.includes(c.id))}
                          onCheckedChange={handleSelectAll}
                          disabled={exportAll}
                        />
                      </TableHead>
                      <TableHead className="min-w-[100px]">人员姓名</TableHead>
                      <TableHead className="min-w-[100px]">变动类型</TableHead>
                      <TableHead className="min-w-[120px]">生效日期</TableHead>
                      <TableHead className="min-w-[100px]">状态</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8">加载中...</TableCell>
                      </TableRow>
                    ) : changes.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8">暂无数据</TableCell>
                      </TableRow>
                    ) : (
                      changes.map(c => (
                        <TableRow key={c.id}>
                          <TableCell>
                            <Checkbox 
                              checked={selectedIds.includes(c.id)} 
                              onCheckedChange={() => handleToggleChange(c.id)}
                              disabled={exportAll}
                            />
                          </TableCell>
                          <TableCell className="font-medium">{c.person_name}</TableCell>
                          <TableCell>{c.change_type}</TableCell>
                          <TableCell>{c.effective_date}</TableCell>
                          <TableCell>{c.approval_status}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
              <div className="mt-4">
                <DataTablePagination
                  page={page}
                  pageSize={pageSize}
                  total={total}
                  onPageChange={setPage}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">导出配置</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>导出格式</Label>
                <div className="flex gap-4">
                  <div className="flex items-center gap-2 cursor-pointer" onClick={() => setExportFormat('excel')}>
                    <Checkbox checked={exportFormat === 'excel'} />
                    <Label className="flex items-center gap-1 cursor-pointer">
                      <FileSpreadsheet className="h-4 w-4 text-green-600" />
                      Excel
                    </Label>
                  </div>
                  <div className="flex items-center gap-2 cursor-pointer" onClick={() => setExportFormat('json')}>
                    <Checkbox checked={exportFormat === 'json'} />
                    <Label className="flex items-center gap-1 cursor-pointer">
                      <FileJson className="h-4 w-4 text-blue-600" />
                      JSON
                    </Label>
                  </div>
                </div>
              </div>

              {exportFormat === 'excel' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>导出字段</Label>
                    <div className="flex gap-2">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-7 text-xs"
                        onClick={() => setSelectedFields(EXPORT_FIELDS.map(f => f.id))}
                      >
                        全选
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-7 text-xs"
                        onClick={() => setSelectedFields([])}
                      >
                        清空
                      </Button>
                    </div>
                  </div>
                  <div className="border rounded-md p-3 max-h-[400px] overflow-y-auto space-y-4">
                    {Array.from(new Set(EXPORT_FIELDS.map(f => f.group))).map(group => (
                      <div key={group} className="space-y-2">
                        <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider bg-muted/50 p-1 px-2 rounded">
                          {group}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pl-1">
                          {EXPORT_FIELDS.filter(f => f.group === group).map(field => (
                            <div key={field.id} className="flex items-center gap-2">
                              <Checkbox 
                                id={field.id} 
                                checked={selectedFields.includes(field.id)}
                                onCheckedChange={(c) => {
                                  setSelectedFields(prev => 
                                    c ? [...prev, field.id] : prev.filter(i => i !== field.id)
                                  );
                                }}
                              />
                              <Label htmlFor={field.id} className="text-sm cursor-pointer">{field.label}</Label>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Button 
                className="w-full" 
                size="lg" 
                onClick={handleExport}
                disabled={isExporting}
              >
                {isExporting ? '正在导出...' : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    立即导出
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">导出说明</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-2">
              <div className="flex gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                <span>Excel 格式导出的数据可直接用于离线报表分析。</span>
              </div>
              <div className="flex gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                <span>JSON 格式导出的数据包含系统完整字段，适用于数据迁移或备份。</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
