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
  FileSpreadsheet
} from 'lucide-react';
import { queryMeetings, supabase, createOperationLog } from '@/db/api';
import type { MeetingArchive } from '@/types/types';
import { toast } from 'sonner';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import * as XLSX from 'xlsx';

const EXPORT_FIELDS = [
  { id: 'archive_number', label: '档案编号' },
  { id: 'title', label: '议题名称' },
  { id: 'issue_type', label: '议题类型' },
  { id: 'meeting_name', label: '会议名称' },
  { id: 'meeting_date', label: '会议日期' },
  { id: 'meeting_time', label: '会议时间' },
  { id: 'location', label: '会议地点' },
  { id: 'host', label: '主持人' },
  { id: 'participants', label: '参会人员' },
  { id: 'reporters', label: '列席人员/汇报人' },
  { id: 'company_name', label: '所属单位' },
  { id: 'department', label: '所属部门' },
  { id: 'vote_result', label: '表决结果' },
  { id: 'resolution_content', label: '决议内容' },
  { id: 'status', label: '状态' },
];

export default function MeetingExportPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  
  // Data State
  const [meetings, setMeetings] = useState<MeetingArchive[]>([]);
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
    company_name: '',
    department: '',
    issue_type: '',
    status: '',
    date_start: '',
    date_end: ''
  });

  const [companies, setCompanies] = useState<string[]>([]);
  
  useEffect(() => {
    fetchMeetings();
  }, [page, filters]);

  useEffect(() => {
    async function fetchCompanies() {
      const { data } = await supabase.from('meeting_archive').select('company_name');
      if (data) {
        const unique = Array.from(new Set(data.map(d => d.company_name))).filter(Boolean);
        setCompanies(unique as string[]);
      }
    }
    fetchCompanies();
  }, []);

  async function fetchMeetings() {
    setLoading(true);
    try {
      const result = await queryMeetings({
        ...filters,
        issue_type: (filters.issue_type === 'all' || !filters.issue_type) ? 'all' : filters.issue_type as any,
        status: (filters.status === 'all' || !filters.status) ? 'all' : filters.status as any,
        page,
        page_size: pageSize
      });
      setMeetings(result.data);
      setTotal(result.total);
    } catch (error) {
      toast.error('获取会议档案失败');
    } finally {
      setLoading(false);
    }
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const ids = meetings.map(m => m.id);
      setSelectedIds(prev => Array.from(new Set([...prev, ...ids])));
    } else {
      const ids = meetings.map(m => m.id);
      setSelectedIds(prev => prev.filter(id => !ids.includes(id)));
    }
  };

  const handleToggleMeeting = (id: string) => {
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
        const { data, error } = await supabase.from('meeting_archive').select('*');
        if (error) throw error;
        dataToExport = data || [];
      } else {
        const BATCH_SIZE = 100;
        for (let i = 0; i < idsToExport.length; i += BATCH_SIZE) {
          const chunk = idsToExport.slice(i, i + BATCH_SIZE);
          const { data, error } = await supabase.from('meeting_archive').select('*').in('id', chunk);
          if (error) throw error;
          if (data) dataToExport = [...dataToExport, ...data];
        }
      }

      if (exportFormat === 'json') {
        // Fetch materials and executions for JSON
        const fullData = [];
        for (const item of dataToExport) {
          const { data: materials } = await supabase.from('meeting_material').select('*').eq('archive_id', item.id);
          const { data: executions } = await supabase.from('meeting_execution').select('*').eq('archive_id', item.id);
          fullData.push({ ...item, materials: materials || [], executions: executions || [] });
        }
        
        const blob = new Blob([JSON.stringify({
          version: "1.0",
          export_time: new Date().toLocaleString(),
          type: "meeting_archive",
          data: fullData
        }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `会议档案导出_${new Date().getTime()}.json`;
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
        XLSX.utils.book_append_sheet(wb, ws, '会议档案');
        XLSX.writeFile(wb, `会议档案导出_${new Date().getTime()}.xlsx`);
      }

      if (profile?.id) {
        await createOperationLog({
          operator_id: profile.id,
          operator_name: profile.full_name || '未知',
          operation_time: new Date().toISOString(),
          operation_type: '导出',
          operation_object: '会议档案导出',
          operation_detail: `导出了 ${dataToExport.length} 条会议档案，格式: ${exportFormat}`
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
        <Button variant="ghost" size="icon" onClick={() => navigate('/meetings')}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">会议档案导出</h1>
          <p className="text-muted-foreground text-sm">按筛选条件导出会议档案数据</p>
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
                  <Label>所属单位</Label>
                  <Select 
                    value={filters.company_name} 
                    onValueChange={(v) => setFilters(f => ({ ...f, company_name: v === 'all' ? '' : v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="全部单位" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部单位</SelectItem>
                      {companies.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>部门</Label>
                  <Input 
                    placeholder="搜索部门" 
                    value={filters.department} 
                    onChange={e => setFilters(f => ({ ...f, department: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>状态</Label>
                  <Select 
                    value={filters.status} 
                    onValueChange={(v) => setFilters(f => ({ ...f, status: v === 'all' ? '' : v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="全部状态" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部状态</SelectItem>
                      <SelectItem value="草稿">草稿</SelectItem>
                      <SelectItem value="已归档">已归档</SelectItem>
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
                  <Calendar className="h-4 w-4" />
                  记录选择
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
                          checked={meetings.length > 0 && meetings.every(m => selectedIds.includes(m.id))}
                          onCheckedChange={handleSelectAll}
                          disabled={exportAll}
                        />
                      </TableHead>
                      <TableHead className="min-w-[150px]">议题名称</TableHead>
                      <TableHead className="min-w-[100px]">会议日期</TableHead>
                      <TableHead className="min-w-[100px]">所属部门</TableHead>
                      <TableHead className="min-w-[80px]">状态</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8">加载中...</TableCell>
                      </TableRow>
                    ) : meetings.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8">暂无数据</TableCell>
                      </TableRow>
                    ) : (
                      meetings.map(m => (
                        <TableRow key={m.id}>
                          <TableCell>
                            <Checkbox 
                              checked={selectedIds.includes(m.id)} 
                              onCheckedChange={() => handleToggleMeeting(m.id)}
                              disabled={exportAll}
                            />
                          </TableCell>
                          <TableCell className="font-medium">{m.title}</TableCell>
                          <TableCell>{m.meeting_date}</TableCell>
                          <TableCell>{m.department}</TableCell>
                          <TableCell>{m.status}</TableCell>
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
                      JSON (完整数据)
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
                  <div className="grid grid-cols-1 gap-2 border rounded-md p-3 max-h-[300px] overflow-y-auto">
                    {EXPORT_FIELDS.map(field => (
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
                <span>Excel 格式仅导出基本信息表中的字段。</span>
              </div>
              <div className="flex gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                <span>JSON 格式将导出完整数据，包含会议资料附件信息及执行跟踪记录。</span>
              </div>
              <div className="flex gap-2">
                <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
                <span>附件实体文件不随 JSON 导出，仅导出文件 URL 链接。</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
