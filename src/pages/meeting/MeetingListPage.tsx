import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Eye, Edit, Trash2, Check, ChevronsUpDown, Download, Upload, Loader2 } from 'lucide-react';
import { queryMeetings, deleteMeeting, getOrganizationUnits, getDepartmentsByCompany } from '@/db/api';
import type { MeetingArchive, MeetingQueryParams } from '@/types/types';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { ExportExcelDialog, type ExportColumn } from '@/components/common/ExportExcelDialog';


export default function MeetingListPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [meetings, setMeetings] = useState<MeetingArchive[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [exportData, setExportData] = useState<MeetingArchive[]>([]);
  const [exporting, setExporting] = useState(false);

  const EXPORT_COLUMNS: ExportColumn[] = [
    { id: 'archive_number', label: '档案编号', group: '基本信息' },
    { id: 'title', label: '议题标题', group: '基本信息' },
    { id: 'issue_type', label: '议题类型', group: '基本信息' },
    { id: 'company_name', label: '单位', group: '归属信息' },
    { id: 'department', label: '部门', group: '归属信息' },
    { id: 'meeting_name', label: '会议名称', group: '会议信息' },
    { id: 'meeting_date', label: '会议日期', group: '会议信息' },
    { id: 'host', label: '主持人', group: '会议信息' },
    { id: 'status', label: '状态', group: '会议信息' },
  ];
  const [companies, setCompanies] = useState<string[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [orgUnitsOpen, setOrgUnitsOpen] = useState(false);
  const [params, setParams] = useState<MeetingQueryParams>({
    title: '',
    issue_type: 'all',
    status: 'all',
    company_name: '',
    department: '',
  });

  useEffect(() => {
    const loadCompanies = async () => {
      const data = await getOrganizationUnits();
      setCompanies(data);
    };
    loadCompanies();
  }, []);

  useEffect(() => {
    const loadDepartments = async () => {
      if (params.company_name) {
        const data = await getDepartmentsByCompany(params.company_name);
        setDepartments(data);
      } else {
        setDepartments([]);
      }
    };
    loadDepartments();
  }, [params.company_name]);

  useEffect(() => {
    if (profile?.role === 'company_hr_staff' && profile?.company_name) {
      setParams(prev => ({ ...prev, company_name: profile.company_name }));
    }
  }, [profile]);

  const loadMeetings = async () => {
    setLoading(true);
    try {
      const result = await queryMeetings({
        ...params,
        page,
        page_size: pageSize
      });
      setMeetings(result.data);
      setTotal(result.total);
    } catch (error) {
      toast.error(`加载会议档案失败: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMeetings();
  }, [page, params.issue_type, params.status]);

  const handleReset = () => {
    setParams({
      title: '',
      issue_type: 'all',
      status: 'all',
      company_name: profile?.role === 'company_hr_staff' ? (profile?.company_name || '') : '',
      department: '',
    });
    setPage(1);
  };


  const handleSearch = () => {
    setPage(1);
    loadMeetings();
  };

  const handleDelete = async (id: string, number: string) => {
    if (!window.confirm(`确认删除会议档案 ${number} 吗？`)) return;
    try {
      await deleteMeeting(id);
      toast.success('删除成功');
      loadMeetings();
    } catch (error) {
      toast.error(`删除失败: ${(error as Error).message}`);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case '待上会': return 'bg-gray-500';
      case '已决议': return 'bg-blue-500';
      case '执行中': return 'bg-orange-500';
      case '已办结': return 'bg-green-500';
      case '已归档': return 'bg-purple-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">会议档案管理</h2>
          <p className="text-muted-foreground">管理“三重一大”决策档案及执行过程跟踪</p>
        </div>
        <div className="flex gap-2">
          {['system_admin', 'group_hr_admin', 'company_hr_staff'].includes(profile?.role || '') && (
            <>
              <Button variant="outline" onClick={() => navigate('/meetings/import')}>
                <Upload className="h-4 w-4 mr-2" />
                导入
              </Button>
              <Button 
                variant="outline" 
                onClick={async () => {
                  setExporting(true);
                  try {
                    const result = await queryMeetings({
                      ...params,
                      page: 1,
                      page_size: 10000
                    });
                    setExportData(result.data);
                    setIsExportDialogOpen(true);
                  } catch (error) {
                    toast.error('获取导出数据失败');
                  } finally {
                    setExporting(false);
                  }
                }}
                disabled={exporting}
              >
                {exporting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
                导出
              </Button>
            </>
          )}
          <Button onClick={() => navigate('/meetings/new')}>
            <Plus className="h-4 w-4 mr-2" />
            新增会议档案
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col space-y-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">议题标题 / 档案编号</label>
                <Input
                  placeholder="搜索标题或编号..."
                  value={params.title}
                  onChange={(e) => setParams({ ...params, title: e.target.value })}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">组织单元</label>
                <Popover open={orgUnitsOpen} onOpenChange={setOrgUnitsOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={orgUnitsOpen}
                      className="w-full justify-between font-normal h-10"
                      disabled={profile?.role === 'company_hr_staff'}
                    >
                      {params.company_name || '全部单位'}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[200px] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="搜索单位..." />
                      <CommandList>
                        <CommandEmpty>未找到单位</CommandEmpty>
                        <CommandGroup>
                          <CommandItem
                            value="all"
                            onSelect={() => {
                              setParams({ ...params, company_name: '', department: '' });
                              setOrgUnitsOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                !params.company_name ? "opacity-100" : "opacity-0"
                              )}
                            />
                            全部单位
                          </CommandItem>
                          {companies.map((unit) => (
                            <CommandItem
                              key={unit}
                              value={unit}
                              onSelect={() => {
                                setParams({ ...params, company_name: unit, department: '' });
                                setOrgUnitsOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  params.company_name === unit ? "opacity-100" : "opacity-0"
                                )}
                              />
                              {unit}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">所属部门</label>
                <Select
                  value={params.department || 'all'}
                  onValueChange={(v) => setParams({ ...params, department: v === 'all' ? '' : v })}
                  disabled={!params.company_name}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="全部部门" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部部门</SelectItem>
                    {departments.map(dept => (
                      <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">议题类型</label>
                <Select
                  value={params.issue_type}
                  onValueChange={(v) => setParams({ ...params, issue_type: v as any })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="全部类型" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部类型</SelectItem>
                    <SelectItem value="重大决策">重大决策</SelectItem>
                    <SelectItem value="重要人事">重要人事</SelectItem>
                    <SelectItem value="重大项目">重大项目</SelectItem>
                    <SelectItem value="大额资金">大额资金</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">状态</label>
                <Select
                  value={params.status}
                  onValueChange={(v) => setParams({ ...params, status: v as any })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="全部状态" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部状态</SelectItem>
                    <SelectItem value="待上会">待上会</SelectItem>
                    <SelectItem value="已决议">已决议</SelectItem>
                    <SelectItem value="执行中">执行中</SelectItem>
                    <SelectItem value="已办结">已办结</SelectItem>
                    <SelectItem value="已归档">已归档</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button onClick={handleSearch} className="px-8">
                <Search className="h-4 w-4 mr-2" />
                查询
              </Button>
              <Button
                variant="outline"
                onClick={handleReset}
              >
                重置
              </Button>
            </div>
          </div>

          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>档案编号</TableHead>
                  <TableHead className="min-w-[200px]">议题标题</TableHead>
                  <TableHead>议题类型</TableHead>
                  <TableHead>会议名称</TableHead>
                  <TableHead>会议日期</TableHead>
                  <TableHead>主持人</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center">
                      加载中...
                    </TableCell>
                  </TableRow>
                ) : meetings.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center">
                      暂无会议档案记录
                    </TableCell>
                  </TableRow>
                ) : (
                  meetings.map((meeting) => (
                    <TableRow key={meeting.id}>
                      <TableCell className="font-medium">{meeting.archive_number}</TableCell>
                      <TableCell className="max-w-[300px] truncate" title={meeting.title}>
                        {meeting.title}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{meeting.issue_type}</Badge>
                      </TableCell>
                      <TableCell>{meeting.meeting_name}</TableCell>
                      <TableCell>{meeting.meeting_date}</TableCell>
                      <TableCell>{meeting.host}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(meeting.status)}>
                          {meeting.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => navigate(`/meetings/${meeting.id}`)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => navigate(`/meetings/${meeting.id}?edit=true`)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          {profile?.role === 'system_admin' && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive"
                              onClick={() => handleDelete(meeting.id, meeting.archive_number)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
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
      <ExportExcelDialog
        open={isExportDialogOpen}
        onOpenChange={setIsExportDialogOpen}
        data={exportData}
        totalCount={exportData.length}
        columns={EXPORT_COLUMNS}
        filename="会议档案表"
        sheetName="会议档案"
        onPrepareRow={(item, selectedColumns) => {
          const row: any = { '序号': exportData.indexOf(item) + 1 };
          selectedColumns.forEach(col => {
            let val = (item as any)[col.id];
            row[col.label] = val || '';
          });
          return row;
        }}
      />
    </div>
  );
}
