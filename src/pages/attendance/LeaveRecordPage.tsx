import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Search, Plus, Trash2, Loader2, Download, AlertCircle, Upload, FileDown, FileUp } from 'lucide-react';
import { toast } from 'sonner';
import { 
  getLeaveRecords, 
  createLeaveRecord, 
  updateLeaveRecord,
  batchUpdateLeaveRecords,
  deleteLeaveRecord, 
  getLeaveConfigs, 
  getLeaveQuotas, 
  initPersonLeaveQuotas,
  getOrganizationUnits,
  queryPersons,
  getStaffingQuotas,
  batchCreateLeaveRecords,
  batchDeleteLeaveRecords,
  supabase
} from '@/db/api';
import { useDebounce } from '@/hooks/use-debounce';
import type { LeaveRecord, LeaveConfig, Person, StaffingQuota } from '@/types/types';
import { Badge } from '@/components/ui/badge';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import { cn } from '@/lib/utils';
import { Check, Edit } from 'lucide-react';
import { ImageUpload } from '@/components/ui/image-upload';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import * as XLSX from 'xlsx';
import { ExportExcelDialog, type ExportColumn } from '@/components/common/ExportExcelDialog';

export default function LeaveRecordPage() {
  const [searchParams] = useSearchParams();
  const initialName = searchParams.get('name') || '';

  const [data, setData] = useState<LeaveRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  
  const [filters, setFilters] = useState({
    year: new Date().getFullYear(),
    company_name: 'all',
    name: initialName,
    leave_type: 'all',
    is_overproof: undefined as boolean | undefined
  });

  const [configs, setConfigs] = useState<LeaveConfig[]>([]);
  const [companies, setCompanies] = useState<string[]>([]);
  const [staffingData, setStaffingData] = useState<StaffingQuota[]>([]);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [entryMode, setEntryMode] = useState<'detailed' | 'simple'>('detailed');
  
  const [formData, setFormData] = useState<any>({
    person_id: '',
    applicant_name: '',
    company_name: '',
    department: '',
    position_name: '',
    leave_type: '',
    start_date: '',
    end_date: '',
    actual_days: 1,
    duration_hours: 0,
    write_off_no: '',
    proof_attachment: '',
    remark: '',
    reason: '',
    status: '',
    overproof_reason: '',
    is_overproof: false,
    is_cleared: false
  });

  const [personSearchValue, setPersonSearchValue] = useState('');
  const debouncedSearchValue = useDebounce(personSearchValue, 300);
  const [foundPersons, setFoundPersons] = useState<Person[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);
  const [remainingQuota, setRemainingQuota] = useState<number | null>(null);
  const [isQuotaMissing, setIsQuotaMissing] = useState(false);
  const [initializingQuota, setInitializingQuota] = useState(false);
  const [isOverLimit, setIsOverLimit] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);

  const EXPORT_COLUMNS: ExportColumn[] = [
    { id: 'applicant_name', label: '姓名', group: '基本信息' },
    { id: 'company_name', label: '单位', group: '基本信息' },
    { id: 'department', label: '部门', group: '基本信息' },
    { id: 'position_name', label: '岗位', group: '基本信息' },
    { id: 'leave_type', label: '假期类型', group: '假期信息' },
    { id: 'start_date', label: '开始日期', group: '假期信息' },
    { id: 'end_date', label: '结束日期', group: '假期信息' },
    { id: 'actual_days', label: '实际天数', group: '假期信息' },
    { id: 'duration_hours', label: '时长（小时）', group: '假期信息' },
    { id: 'status', label: '状态', group: '假期信息' },
    { id: 'reason', label: '事由', group: '假期信息' },
    { id: 'is_cleared', label: '是否销假', group: '假期信息' },
    { id: 'is_overproof', label: '是否超标', group: '假期信息' },
    { id: 'overproof_reason', label: '超标原因', group: '假期信息' },
    { id: 'write_off_no', label: '核销单号', group: '其他信息' },
    { id: 'remark', label: '备注', group: '其他信息' },
  ];

  useEffect(() => {
    loadData();
    loadMetadata();
  }, [page, filters]);

  const loadMetadata = async () => {
    try {
      const [configData, companyData, staffing] = await Promise.all([
        getLeaveConfigs(),
        getOrganizationUnits(),
        getStaffingQuotas()
      ]);
      setConfigs(configData);
      setCompanies(companyData);
      setStaffingData(staffing);
    } catch (error) {
      console.error('加载元数据失败', error);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getLeaveRecords({
        ...filters,
        company_name: filters.company_name === 'all' ? undefined : filters.company_name,
        leave_type: filters.leave_type === 'all' ? undefined : filters.leave_type,
        page,
        page_size: pageSize
      });
      setData(res.data);
      setTotal(res.total);
    } catch (error) {
      toast.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  // 搜索人员
  useEffect(() => {
    const fetchPersons = async () => {
      if (debouncedSearchValue.trim().length < 1) {
        setFoundPersons([]);
        setIsSearching(false);
        return;
      }
      setIsSearching(true);
      try {
        const { data } = await queryPersons({ name: debouncedSearchValue, page: 1, page_size: 10 });
        setFoundPersons(data || []);
      } catch (error) {
        console.error('搜索人员失败', error);
      } finally {
        setIsSearching(false);
      }
    };
    fetchPersons();
  }, [debouncedSearchValue]);

  // 检查额度（仅详细模式）
  useEffect(() => {
    const checkQuota = async () => {
      if (entryMode === 'detailed' && formData.person_id && formData.leave_type && formData.start_date) {
        const year = new Date(formData.start_date).getFullYear();
        const { data } = await getLeaveQuotas({
          year,
          leave_type: formData.leave_type,
          page: 1,
          page_size: 1000
        });
        
        const userQuota = data.find(q => q.person_id === formData.person_id);
        if (userQuota) {
          setRemainingQuota(userQuota.remaining_days);
          setIsOverLimit(formData.actual_days > userQuota.remaining_days);
          setIsQuotaMissing(false);
        } else {
          setRemainingQuota(null);
          setIsOverLimit(false);
          // 仅针对有额度限制的假期类型（年假和陪护假）
          setIsQuotaMissing(['annual_leave', 'parent_care'].includes(formData.leave_type));
        }
      } else {
        setRemainingQuota(null);
        setIsOverLimit(false);
        setIsQuotaMissing(false);
      }
    };
    checkQuota();
  }, [entryMode, formData.person_id, formData.leave_type, formData.start_date, formData.actual_days]);

  const handleAdd = () => {
    setEditingId(null);
    setSelectedPerson(null);
    setPersonSearchValue('');
    setFormData({
      person_id: '',
      applicant_name: '',
      company_name: '',
      department: '',
      position_name: '',
      leave_type: '',
      start_date: '',
      end_date: '',
      actual_days: 1,
      duration_hours: 0,
      write_off_no: '',
      proof_attachment: '',
      remark: '',
      reason: '',
      status: '',
      overproof_reason: '',
      is_overproof: false,
      is_cleared: true
    });
    setEntryMode('detailed');
    setIsAddDialogOpen(true);
  };

  const handleInitQuota = async () => {
    if (!formData.person_id || !formData.start_date) return;
    setInitializingQuota(true);
    try {
      const year = new Date(formData.start_date).getFullYear();
      await initPersonLeaveQuotas(formData.person_id, year);
      toast.success('假期额度初始化成功');
      // 触发重新检查
      setFormData({ ...formData });
    } catch (error) {
      toast.error('初始化失败');
    } finally {
      setInitializingQuota(false);
    }
  };

  const handleEdit = (record: LeaveRecord) => {
    setEditingId(record.id);
    setEntryMode(record.person_id ? 'detailed' : 'simple');
    setSelectedPerson(record.person as any || null);
    setFormData({
      person_id: record.person_id || '',
      applicant_name: record.applicant_name || '',
      company_name: record.company_name || record.person?.company_name || '',
      department: record.department || record.person?.department || '',
      position_name: record.position_name || '',
      leave_type: record.leave_type,
      start_date: record.start_date,
      end_date: record.end_date,
      actual_days: record.actual_days,
      duration_hours: record.duration_hours || 0,
      write_off_no: record.write_off_no || '',
      proof_attachment: record.proof_attachment || '',
      remark: record.remark || '',
      reason: record.reason || '',
      status: record.status || '',
      overproof_reason: record.overproof_reason || '',
      is_overproof: record.is_overproof,
      is_cleared: record.is_cleared
    });
    setIsAddDialogOpen(true);
  };

  const handleSave = async () => {
    if (entryMode === 'detailed') {
      if (!formData.person_id || !formData.leave_type || !formData.start_date || !formData.end_date) {
        toast.error('请填写必填字段');
        return;
      }
      if (isOverLimit && !formData.overproof_reason) {
        toast.error('已超标，请填写超标原因');
        return;
      }
    } else {
      if (!formData.applicant_name || !formData.leave_type || !formData.start_date || !formData.end_date) {
        toast.error('请填写必填字段');
        return;
      }
    }

    try {
      const payload: any = {
        leave_type: formData.leave_type,
        start_date: formData.start_date,
        end_date: formData.end_date,
        actual_days: formData.actual_days,
        write_off_no: formData.write_off_no || null,
        proof_attachment: formData.proof_attachment || null,
        remark: formData.remark || null,
        status: formData.status || null,
        reason: formData.reason || null,
        duration_hours: formData.duration_hours || 0,
        is_cleared: formData.is_cleared || false,
        is_overproof: entryMode === 'detailed' ? isOverLimit : false,
        overproof_reason: formData.overproof_reason || null
      };

      if (entryMode === 'detailed') {
        payload.person_id = formData.person_id;
        payload.applicant_name = null;
        payload.company_name = null;
        payload.department = null;
        payload.position_name = null;
      } else {
        payload.person_id = null;
        payload.applicant_name = formData.applicant_name;
        payload.company_name = formData.company_name || null;
        payload.department = formData.department || null;
        payload.position_name = formData.position_name || null;
      }

      if (editingId) {
        await updateLeaveRecord(editingId, payload);
        toast.success('更新成功');
      } else {
        await createLeaveRecord(payload);
        toast.success('登记成功');
      }
      setIsAddDialogOpen(false);
      loadData();
    } catch (error) {
      toast.error('保存失败');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确认删除该记录？如关联人员档案，额度将自动恢复。')) return;
    try {
      await deleteLeaveRecord(id);
      toast.success('删除成功');
      loadData();
    } catch (error) {
      toast.error('删除失败');
    }
  };

  const handleBatchDelete = async () => {
    if (selectedIds.length === 0) {
      toast.error('请选择要删除的记录');
      return;
    }
    if (!confirm(`确认删除选中的 ${selectedIds.length} 条记录？`)) return;
    try {
      await batchDeleteLeaveRecords(selectedIds);
      toast.success('批量删除成功');
      setSelectedIds([]);
      loadData();
    } catch (error) {
      toast.error(`批量删除失败: ${(error as Error).message}`);
    }
  };

  const handleBatchClearLeave = async () => {
    if (selectedIds.length === 0) {
      toast.error('请选择要操作的记录');
      return;
    }
    if (!confirm(`确认将选中的 ${selectedIds.length} 条记录设置为“已销假”？`)) return;
    try {
      await batchUpdateLeaveRecords(selectedIds, { is_cleared: true });
      toast.success('批量销假成功');
      setSelectedIds([]);
      loadData();
    } catch (error) {
      toast.error(`批量销假失败: ${(error as Error).message}`);
    }
  };


  const [exportRecords, setExportRecords] = useState<LeaveRecord[]>([]);

  useEffect(() => {
    if (isExportDialogOpen) {
      getLeaveRecords({ page: 1, page_size: 10000 }).then(res => setExportRecords(res.data));
    }
  }, [isExportDialogOpen]);

  const onPrepareExportRow = (r: LeaveRecord, selectedColumns: ExportColumn[]) => {
    const row: Record<string, any> = {};
    selectedColumns.forEach(col => {
      switch (col.id) {
        case 'applicant_name':
          row[col.label] = r.person?.name || r.applicant_name || '';
          break;
        case 'company_name':
          row[col.label] = r.person?.company_name || r.company_name || '';
          break;
        case 'department':
          row[col.label] = r.person?.department || r.department || '';
          break;
        case 'position_name':
          row[col.label] = r.position_name || '';
          break;
        case 'leave_type':
          row[col.label] = configs.find(c => c.type_key === r.leave_type)?.name || r.leave_type;
          break;
        case 'is_cleared':
          row[col.label] = r.is_cleared ? '是' : '否';
          break;
        case 'is_overproof':
          row[col.label] = r.is_overproof ? '是' : '否';
          break;
        default:
          row[col.label] = (r as any)[col.id] || '';
      }
    });
    return row;
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const data = await file.arrayBuffer();
      const wb = XLSX.read(data);
      const ws = wb.Sheets[wb.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(ws) as any[];

      const records = jsonData.map(row => ({
        applicant_name: row['姓名'] || '',
        company_name: row['单位'] || '',
        department: row['部门'] || '',
        position_name: row['岗位'] || '',
        leave_type: row['假期类型'] || '',
        start_date: row['开始日期'] || '',
        end_date: row['结束日期'] || '',
        actual_days: Number(row['实际天数']) || 0,
        duration_hours: Number(row['时长（小时）']) || 0,
        status: row['状态'] || '',
        reason: row['事由'] || '',
        is_cleared: row['是否销假'] === '是',
        write_off_no: row['核销单号'] || '',
        remark: row['备注'] || ''
      }));

      await batchCreateLeaveRecords(records);
      toast.success(`成功导入 ${records.length} 条记录`);
      loadData();
    } catch (error) {
      toast.error(`导入失败: ${(error as Error).message}`);
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const getDepartments = (company: string) => 
    Array.from(new Set(staffingData.filter(s => s.company_name === company).map(s => s.department))).sort();
  
  const getPositions = (company: string, dept: string) => 
    Array.from(new Set(staffingData.filter(s => s.company_name === company && s.department === dept).map(s => s.position_name))).sort();

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">请销假管理</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => document.getElementById('import-file')?.click()} disabled={importing}>
            {importing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
            导入
          </Button>
          <input
            id="import-file"
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={handleImport}
          />
          <Button variant="outline" onClick={() => setIsExportDialogOpen(true)}>
            <Download className="h-4 w-4 mr-2" /> 导出
          </Button>
          {selectedIds.length > 0 && (
            <>
              <Button variant="secondary" onClick={handleBatchClearLeave}>
                <Check className="h-4 w-4 mr-2" /> 批量销假 ({selectedIds.length})
              </Button>
              <Button variant="destructive" onClick={handleBatchDelete}>
                <Trash2 className="h-4 w-4 mr-2" /> 批量删除 ({selectedIds.length})
              </Button>
            </>
          )}
          <Button onClick={handleAdd}>
            <Plus className="h-4 w-4 mr-2" /> 新增记录
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="space-y-2">
              <Label>年度</Label>
              <Select 
                value={filters.year.toString()} 
                onValueChange={(val) => setFilters({...filters, year: parseInt(val)})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[2024, 2025, 2026, 2027].map(y => (
                    <SelectItem key={y} value={y.toString()}>{y}年</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>单位</Label>
              <Select 
                value={filters.company_name} 
                onValueChange={(val) => setFilters({...filters, company_name: val})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部单位</SelectItem>
                  {companies.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>假期类型</Label>
              <Select 
                value={filters.leave_type} 
                onValueChange={(val) => setFilters({...filters, leave_type: val})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部类型</SelectItem>
                  {configs.map(c => (
                    <SelectItem key={c.id} value={c.type_key}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>姓名</Label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="搜索员工姓名..." 
                  className="pl-8" 
                  value={filters.name}
                  onChange={(e) => setFilters({...filters, name: e.target.value})}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === data.length && data.length > 0}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedIds(data.map(d => d.id));
                        } else {
                          setSelectedIds([]);
                        }
                      }}
                    />
                  </TableHead>
                  <TableHead>核销单号</TableHead>
                  <TableHead>姓名</TableHead>
                  <TableHead>单位/部门</TableHead>
                  <TableHead>假期类型</TableHead>
                  <TableHead>起止时间</TableHead>
                  <TableHead>实际天数</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>超标</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-10">
                      <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                    </TableCell>
                  </TableRow>
                ) : data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-10 text-muted-foreground">暂无核销记录</TableCell>
                  </TableRow>
                ) : data.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedIds([...selectedIds, item.id]);
                          } else {
                            setSelectedIds(selectedIds.filter(id => id !== item.id));
                          }
                        }}
                      />
                    </TableCell>
                    <TableCell className="font-mono text-xs">{item.write_off_no || '-'}</TableCell>
                    <TableCell className="font-medium">{item.person?.name || item.applicant_name}</TableCell>
                    <TableCell className="text-xs">
                      {item.person?.company_name || item.company_name}<br/>
                      <span className="text-muted-foreground">{item.person?.department || item.department}</span>
                    </TableCell>
                    <TableCell>{configs.find(c => c.type_key === item.leave_type)?.name || item.leave_type}</TableCell>
                    <TableCell className="text-xs whitespace-nowrap">
                      {item.start_date} 至<br/>
                      {item.end_date}
                    </TableCell>
                    <TableCell>{item.actual_days}</TableCell>
                    <TableCell>
                      {item.is_cleared ? (
                        <Badge variant="outline">已销假</Badge>
                      ) : (
                        <Badge variant="secondary">未销假</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {item.is_overproof ? (
                        <Badge variant="destructive">超标</Badge>
                      ) : (
                        <Badge variant="outline">正常</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(item)}>
                          <Edit className="h-4 w-4 mr-1" /> 编辑
                        </Button>
                        <Button variant="ghost" size="sm" className="text-red-500" onClick={() => handleDelete(item.id)}>
                          <Trash2 className="h-4 w-4 mr-1" /> 删除
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <DataTablePagination 
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
          />
        </CardContent>
      </Card>

      {/* 新增对话框 */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? '编辑' : '新增'}假期核销记录</DialogTitle>
            <DialogDescription>
              选择录入模式：详细模式关联人员档案并自动校验额度，简易模式仅记录文本信息。
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>录入模式</Label>
              <RadioGroup value={entryMode} onValueChange={(val: any) => setEntryMode(val)}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="detailed" id="detailed" />
                  <Label htmlFor="detailed" className="font-normal cursor-pointer">
                    详细模式（关联人员档案，自动校验额度）
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="simple" id="simple" />
                  <Label htmlFor="simple" className="font-normal cursor-pointer">
                    简易模式（仅记录文本信息，不校验额度）
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {entryMode === 'detailed' ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 col-span-2">
                  <Label>选择人员 *</Label>
                  <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
                    <Input 
                      placeholder="输入姓名搜索..." 
                      className="pl-9 h-10 border-input focus:ring-1 focus:ring-primary focus:border-primary focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary ring-offset-background"
                      value={selectedPerson ? selectedPerson.name : personSearchValue}
                      onChange={(e) => {
                        setPersonSearchValue(e.target.value);
                        if (selectedPerson) setSelectedPerson(null);
                      }}
                    />
                    {!selectedPerson && (personSearchValue.trim().length > 0 || isSearching || foundPersons.length > 0) && (
                      <div className="absolute z-[100] w-full mt-1 bg-background border rounded-md shadow-lg max-h-60 overflow-y-auto">
                        {isSearching ? (
                          <div className="p-4 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            搜索中...
                          </div>
                        ) : foundPersons.length > 0 ? (
                          foundPersons.map(p => (
                            <div 
                              key={p.id} 
                              className="p-3 hover:bg-muted cursor-pointer text-sm flex justify-between items-center border-b last:border-0 transition-colors"
                              onClick={() => {
                                setSelectedPerson(p);
                                setFormData({...formData, person_id: p.id});
                                setPersonSearchValue('');
                                setFoundPersons([]);
                              }}
                            >
                              <div className="flex flex-col">
                                <div className="font-semibold text-foreground">{p.name}</div>
                                <div className="text-xs text-muted-foreground mt-0.5">{p.company_name} · {p.department}</div>
                              </div>
                            </div>
                          ))
                        ) : personSearchValue.trim().length > 0 ? (
                          <div className="p-4 text-center text-sm text-muted-foreground">
                            未找到相关人员
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>
                  {selectedPerson && (
                    <div className="flex items-center gap-2 p-2 bg-primary/5 rounded-md border border-primary/20 animate-in slide-in-from-top-1">
                      <Check className="h-4 w-4 text-primary" />
                      <div className="text-xs text-muted-foreground">
                        已选择：<span className="font-semibold text-foreground">{selectedPerson.name}</span> · {selectedPerson.company_name} · {selectedPerson.department}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>假期类型 *</Label>
                  <Select value={formData.leave_type} onValueChange={(val) => setFormData({...formData, leave_type: val})}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择假期类型" />
                    </SelectTrigger>
                    <SelectContent>
                      {configs.map(c => (
                        <SelectItem key={c.id} value={c.type_key}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>开始日期 *</Label>
                  <Input type="date" value={formData.start_date} onChange={(e) => setFormData({...formData, start_date: e.target.value})} />
                </div>

                <div className="space-y-2">
                  <Label>结束日期 *</Label>
                  <Input type="date" value={formData.end_date} onChange={(e) => setFormData({...formData, end_date: e.target.value})} />
                </div>

                <div className="space-y-2">
                  <Label>实际天数 *</Label>
                  <Input type="number" min="0" step="0.5" value={formData.actual_days} onChange={(e) => setFormData({...formData, actual_days: parseFloat(e.target.value) || 0})} />
                </div>

                {remainingQuota !== null && (
                  <div className="col-span-2 p-3 bg-muted rounded-md">
                    <div className="flex items-center gap-2">
                      <AlertCircle className={cn("h-4 w-4", isOverLimit ? "text-destructive" : "text-primary")} />
                      <span className="text-sm">
                        剩余额度：<span className={cn("font-bold", isOverLimit ? "text-destructive" : "text-primary")}>{remainingQuota}</span> 天
                        {isOverLimit && <span className="text-destructive ml-2">（已超标）</span>}
                      </span>
                    </div>
                  </div>
                )}

                {isQuotaMissing && (
                  <div className="col-span-2 p-3 bg-destructive/5 rounded-md border border-destructive/20">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-destructive" />
                        <span className="text-sm text-destructive font-medium">
                          该员工 {new Date(formData.start_date).getFullYear()} 年度假期额度尚未初始化
                        </span>
                      </div>
                      <Button 
                        size="sm" 
                        variant="destructive" 
                        className="h-8" 
                        onClick={handleInitQuota}
                        disabled={initializingQuota}
                      >
                        {initializingQuota ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : null}
                        按规则初始化
                      </Button>
                    </div>
                  </div>
                )}

                {isOverLimit && (
                  <div className="space-y-2 col-span-2">
                    <Label>超标原因 *</Label>
                    <Textarea 
                      placeholder="请说明超标原因..." 
                      value={formData.overproof_reason}
                      onChange={(e) => setFormData({...formData, overproof_reason: e.target.value})}
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label>核销单号</Label>
                  <Input placeholder="选填" value={formData.write_off_no} onChange={(e) => setFormData({...formData, write_off_no: e.target.value})} />
                </div>

                <div className="space-y-2 flex flex-col justify-end pb-1">
                  <div className="flex items-center space-x-2">
                    <Switch 
                      id="is_cleared" 
                      checked={formData.is_cleared} 
                      onCheckedChange={(val) => setFormData({...formData, is_cleared: val})} 
                    />
                    <Label htmlFor="is_cleared">已完成销假</Label>
                  </div>
                </div>

                <div className="space-y-2 col-span-2">
                  <Label>审批状态</Label>
                  <Select value={formData.status} onValueChange={(val) => setFormData({...formData, status: val})}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择状态" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="已批准">已批准</SelectItem>
                      <SelectItem value="待审批">待审批</SelectItem>
                      <SelectItem value="已核销">已核销</SelectItem>
                      <SelectItem value="已驳回">已驳回</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2 col-span-2">
                  <Label>请假事由</Label>
                  <Textarea placeholder="选填" value={formData.reason} onChange={(e) => setFormData({...formData, reason: e.target.value})} />
                </div>

                <div className="space-y-2 col-span-2">
                  <Label>备注</Label>
                  <Textarea placeholder="选填" value={formData.remark} onChange={(e) => setFormData({...formData, remark: e.target.value})} />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>姓名 *</Label>
                  <Input placeholder="请输入姓名" value={formData.applicant_name} onChange={(e) => setFormData({...formData, applicant_name: e.target.value})} />
                </div>

                <div className="space-y-2">
                  <Label>单位</Label>
                  <Select value={formData.company_name} onValueChange={(val) => setFormData({...formData, company_name: val, department: '', position_name: ''})}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择单位" />
                    </SelectTrigger>
                    <SelectContent>
                      {companies.map(c => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>部门</Label>
                  <Select 
                    value={formData.department} 
                    onValueChange={(val) => setFormData({...formData, department: val, position_name: ''})}
                    disabled={!formData.company_name}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择部门" />
                    </SelectTrigger>
                    <SelectContent>
                      {getDepartments(formData.company_name).map(d => (
                        <SelectItem key={d} value={d}>{d}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>岗位</Label>
                  <Select 
                    value={formData.position_name} 
                    onValueChange={(val) => setFormData({...formData, position_name: val})}
                    disabled={!formData.department}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择岗位" />
                    </SelectTrigger>
                    <SelectContent>
                      {getPositions(formData.company_name, formData.department).map(p => (
                        <SelectItem key={p} value={p}>{p}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>假期类型 *</Label>
                  <Select value={formData.leave_type} onValueChange={(val) => setFormData({...formData, leave_type: val})}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择假期类型" />
                    </SelectTrigger>
                    <SelectContent>
                      {configs.map(c => (
                        <SelectItem key={c.id} value={c.type_key}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>开始日期 *</Label>
                  <Input type="date" value={formData.start_date} onChange={(e) => setFormData({...formData, start_date: e.target.value})} />
                </div>

                <div className="space-y-2">
                  <Label>结束日期 *</Label>
                  <Input type="date" value={formData.end_date} onChange={(e) => setFormData({...formData, end_date: e.target.value})} />
                </div>

                <div className="space-y-2">
                  <Label>实际天数 *</Label>
                  <Input type="number" min="0" step="0.5" value={formData.actual_days} onChange={(e) => setFormData({...formData, actual_days: parseFloat(e.target.value) || 0})} />
                </div>

                <div className="space-y-2">
                  <Label>时长（小时）</Label>
                  <Input type="number" min="0" value={formData.duration_hours} onChange={(e) => setFormData({...formData, duration_hours: parseFloat(e.target.value) || 0})} />
                </div>

                <div className="space-y-2 col-span-2">
                  <Label>审批状态</Label>
                  <Select value={formData.status} onValueChange={(val) => setFormData({...formData, status: val})}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择状态" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="已批准">已批准</SelectItem>
                      <SelectItem value="待审批">待审批</SelectItem>
                      <SelectItem value="已核销">已核销</SelectItem>
                      <SelectItem value="已驳回">已驳回</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>核销单号</Label>
                  <Input placeholder="选填" value={formData.write_off_no} onChange={(e) => setFormData({...formData, write_off_no: e.target.value})} />
                </div>

                <div className="space-y-2 flex flex-col justify-end pb-1">
                  <div className="flex items-center space-x-2">
                    <Switch 
                      id="is_cleared_simple" 
                      checked={formData.is_cleared} 
                      onCheckedChange={(val) => setFormData({...formData, is_cleared: val})} 
                    />
                    <Label htmlFor="is_cleared_simple">已完成销假</Label>
                  </div>
                </div>

                <div className="space-y-2 col-span-2">
                  <Label>请假事由</Label>
                  <Textarea placeholder="选填" value={formData.reason} onChange={(e) => setFormData({...formData, reason: e.target.value})} />
                </div>

                <div className="space-y-2 col-span-2">
                  <Label>备注</Label>
                  <Textarea placeholder="选填" value={formData.remark} onChange={(e) => setFormData({...formData, remark: e.target.value})} />
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>取消</Button>
            <Button onClick={handleSave}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 导出对话框 */}
      <ExportExcelDialog
        open={isExportDialogOpen}
        onOpenChange={setIsExportDialogOpen}
        columns={EXPORT_COLUMNS}
        data={exportRecords}
        onPrepareRow={onPrepareExportRow}
        filename="假期核销记录"
      />
    </div>
  );
}
