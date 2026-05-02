import { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { 
  Plus, 
  Search, 
  MoreHorizontal, 
  Edit, 
  Trash2, 
  FileText, 
  ArrowLeft,
  Loader2,
  Printer,
  History,
  Filter,
  Download,
  LayoutGrid
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { 
  getJobDescriptions, 
  upsertJobDescription, 
  deleteJobDescription, 
  batchDeleteJobDescriptions,
  getAllStaffingContexts,
  getAllCompanies,
  getDepartmentsByCompanyId,
  getJobChangeHistory
} from '@/db/api';
import type { JobDescription, JobChangeHistory, CompanyBasicInfo, DepartmentInfo } from '@/types/types';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';

export default function StaffingQuotaPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<JobDescription[]>([]);
  const [searchTerm, setSearchTerm] = useState(queryParams.get('position') || '');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  
  // Filter states
  const [filterOrg, setFilterOrg] = useState<string>(queryParams.get('org') || 'all');
  const [filterDept, setFilterDept] = useState<string>(queryParams.get('dept') || 'all');
  
  // Dialog states
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [isBatchEditDialogOpen, setIsBatchEditDialogOpen] = useState(false);
  const [isHistoryDialogOpen, setIsHistoryDialogOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Partial<JobDescription> | null>(null);
  const [detailJob, setDetailJob] = useState<JobDescription | null>(null);
  const [batchEditData, setBatchEditData] = useState<Partial<JobDescription>>({});
  const [historyData, setHistoryData] = useState<JobChangeHistory[]>([]);
  
  // Selection linkage states
  const [contextSearch, setContextSearch] = useState('');
  const [cascOrg, setCascOrg] = useState<string>('all');
  const [cascDept, setCascDept] = useState<string>('all');
  const [cascPos, setCascPos] = useState<string>('all');

  // Available contexts for linkage
  const [availableContexts, setAvailableContexts] = useState<{ org_name: string; dept_name: string; position_name: string }[]>([]);
  const [companies, setCompanies] = useState<CompanyBasicInfo[]>([]);

  useEffect(() => {
    if (!isEditDialogOpen) {
      setContextSearch('');
      setCascOrg('all');
      setCascDept('all');
      setCascPos('all');
    }
  }, [isEditDialogOpen]);

  const [departments, setDepartments] = useState<DepartmentInfo[]>([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [descriptions, contexts, companiesData] = await Promise.all([
        getJobDescriptions({ org_name: filterOrg, dept_name: filterDept }),
        getAllStaffingContexts(),
        getAllCompanies()
      ]);
      setData(descriptions);
      setAvailableContexts(contexts);
      setCompanies(companiesData);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [filterOrg, filterDept]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, filterOrg, filterDept]);

  const filteredData = data.filter(item => {
    const matchSearch = item.position_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       item.org_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       item.dept_name?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchSearch;
  });

  const paginatedData = filteredData.slice((page - 1) * pageSize, page * pageSize);

  const uniqueOrgs = Array.from(new Set(companies.map(c => c.company_full_name))).filter(Boolean);
  const uniqueDepts = Array.from(new Set(departments.map(d => d.dept_name))).filter(Boolean);

  const handleOrgChange = async (org: string) => {
    setFilterOrg(org);
    setFilterDept('all');
    if (org !== 'all') {
      const company = companies.find(c => c.company_full_name === org);
      if (company) {
        const depts = await getDepartmentsByCompanyId(company.id);
        setDepartments(depts);
      }
    } else {
      setDepartments([]);
    }
  };

  const handleAdd = () => {
    setEditingJob({
      position_name: '',
      org_name: '',
      dept_name: '',
      responsibilities: '',
      professional_requirements: '',
      experience_requirements: '',
      certificate_requirements: '',
      management_requirements: '',
      other_requirements: '',
      responsibility_scope: '',
      performance_standards: '',
      training_direction: '',
      promotion_direction: ''
    });
    setIsEditDialogOpen(true);
  };

  const handleEdit = (job: JobDescription) => {
    setEditingJob(job);
    setIsEditDialogOpen(true);
  };

  const handleViewDetail = (job: JobDescription) => {
    setDetailJob(job);
    setIsDetailDialogOpen(true);
  };

  const handleViewHistory = async (jobId: string) => {
    try {
      const history = await getJobChangeHistory(jobId);
      setHistoryData(history);
      setIsHistoryDialogOpen(true);
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除该岗位编制信息吗？')) return;
    try {
      await deleteJobDescription(id);
      toast.success('删除成功');
      fetchData();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleBatchDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`确定要删除选中的 ${selectedIds.length} 项岗位编制信息吗？`)) return;
    try {
      await batchDeleteJobDescriptions(selectedIds);
      toast.success('批量删除成功');
      setSelectedIds([]);
      fetchData();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleSave = async () => {
    if (!editingJob?.position_name || !editingJob?.org_name || !editingJob?.dept_name) {
      toast.error('请填写岗位名称、所属单位和所属部门');
      return;
    }
    try {
      await upsertJobDescription(editingJob);
      toast.success('保存成功');
      setIsEditDialogOpen(false);
      fetchData();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleExport = () => {
    const exportData = filteredData.map(item => ({
      '所属单位': item.org_name,
      '所属部门': item.dept_name,
      '岗位名称': item.position_name,
      '岗位职责': item.responsibilities,
      '专业要求': item.professional_requirements,
      '经验要求': item.experience_requirements,
      '证书要求': item.certificate_requirements,
      '管理要求': item.management_requirements,
      '权责范围': item.responsibility_scope,
      '绩效标准': item.performance_standards,
      '培训方向': item.training_direction,
      '晋升方向': item.promotion_direction,
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "岗位编制列表");
    XLSX.writeFile(workbook, `岗位编制导出_${new Date().toLocaleDateString()}.xlsx`);
    toast.success('导出成功');
  };

  const handleBatchSave = async () => {
    if (Object.keys(batchEditData).length === 0) {
      toast.error('请至少填写一个要修改的字段');
      return;
    }
    
    try {
      const promises = selectedIds.map(id => {
        const original = data.find(item => item.id === id);
        if (!original) return Promise.resolve();
        return upsertJobDescription({
          ...original,
          ...batchEditData
        });
      });
      
      await Promise.all(promises);
      toast.success('批量修改成功');
      setIsBatchEditDialogOpen(false);
      setBatchEditData({});
      setSelectedIds([]);
      fetchData();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredData.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredData.map(item => item.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleContextSelect = (context: { org_name: string; dept_name: string; position_name: string }) => {
    setEditingJob(prev => ({
      ...prev,
      org_name: context.org_name,
      dept_name: context.dept_name,
      position_name: context.position_name
    }));
  };

  const filteredContexts = availableContexts.filter(ctx => {
    const matchesSearch = !contextSearch || 
      ctx.org_name.toLowerCase().includes(contextSearch.toLowerCase()) ||
      ctx.dept_name.toLowerCase().includes(contextSearch.toLowerCase()) ||
      ctx.position_name.toLowerCase().includes(contextSearch.toLowerCase());
    
    const matchesCascOrg = cascOrg === 'all' || ctx.org_name === cascOrg;
    const matchesCascDept = cascDept === 'all' || ctx.dept_name === cascDept;
    const matchesCascPos = cascPos === 'all' || ctx.position_name === cascPos;
    
    return matchesSearch && matchesCascOrg && matchesCascDept && matchesCascPos;
  });

  const cascOrgOptions = Array.from(new Set(availableContexts.map(c => c.org_name))).filter(Boolean);
  const cascDeptOptions = Array.from(new Set(
    availableContexts
      .filter(c => cascOrg === 'all' || c.org_name === cascOrg)
      .map(c => c.dept_name)
  )).filter(Boolean);
  const cascPosOptions = Array.from(new Set(
    availableContexts
      .filter(c => (cascOrg === 'all' || c.org_name === cascOrg) && (cascDept === 'all' || c.dept_name === cascDept))
      .map(c => c.position_name)
  )).filter(Boolean);

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-[1800px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">岗位编制管理</h1>
          <p className="text-muted-foreground">定义和管理各岗位的职责、任职要求及说明书，关联组织架构</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleExport} className="gap-2">
            <Download className="h-4 w-4" />
            导出列表
          </Button>
          <Button variant="outline" onClick={() => navigate('/staffing')} className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            返回组织架构
          </Button>
          <Button onClick={handleAdd} className="gap-2">
            <Plus className="h-4 w-4" />
            新增岗位编制
          </Button>
        </div>
      </div>

      <Card className="border-none shadow-sm overflow-hidden bg-card">
        <CardHeader className="bg-primary-deep text-primary-foreground py-3 px-6">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <LayoutGrid className="h-5 w-5" />
            岗位编制管理
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="p-4 border-b bg-muted/20">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative w-full md:w-72">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="搜索岗位、单位、部门..."
                    className="pl-9 bg-background"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="flex items-center gap-2">
                  {selectedIds.length > 0 && (
                    <>
                      <Button variant="outline" size="sm" onClick={() => setIsBatchEditDialogOpen(true)} className="gap-2 bg-background">
                        <Edit className="h-4 w-4" />
                        批量修改 ({selectedIds.length})
                      </Button>
                      <Button variant="destructive" size="sm" onClick={handleBatchDelete} className="gap-2">
                        <Trash2 className="h-4 w-4" />
                        批量删除 ({selectedIds.length})
                      </Button>
                    </>
                  )}
                  <Button variant="outline" size="sm" onClick={handleExport} className="gap-2 bg-background">
                    <Download className="h-4 w-4" />
                    导出数据
                  </Button>
                  <Button onClick={() => setIsAddDialogOpen(true)} className="gap-2">
                    <Plus className="h-4 w-4" />
                    新增编制
                  </Button>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Select value={filterOrg} onValueChange={handleOrgChange}>
                  <SelectTrigger className="w-48 bg-background">
                    <SelectValue placeholder="筛选单位" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部单位</SelectItem>
                    {uniqueOrgs.map(org => (
                      <SelectItem key={org} value={org}>{org}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={filterDept} onValueChange={setFilterDept} disabled={filterOrg === 'all'}>
                  <SelectTrigger className="w-48 bg-background">
                    <SelectValue placeholder="筛选部门" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部部门</SelectItem>
                    {uniqueDepts.map(dept => (
                      <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <div className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox 
                        checked={selectedIds.length > 0 && selectedIds.length === filteredData.length}
                        onCheckedChange={toggleSelectAll}
                      />
                    </TableHead>
                    <TableHead className="min-w-[150px]">所属单位</TableHead>
                    <TableHead className="min-w-[120px]">所属部门</TableHead>
                    <TableHead className="min-w-[150px]">岗位名称</TableHead>
                    <TableHead className="min-w-[200px]">岗位职责</TableHead>
                    <TableHead className="min-w-[150px]">专业要求</TableHead>
                    <TableHead className="min-w-[120px]">经验要求</TableHead>
                    <TableHead className="min-w-[150px]">证书要求</TableHead>
                    <TableHead className="min-w-[120px]">培训方向</TableHead>
                    <TableHead className="min-w-[120px]">晋升方向</TableHead>
                    <TableHead className="w-24 text-right sticky right-0 bg-background shadow-sm">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedData.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={11} className="h-24 text-center">
                        暂无数据
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedData.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <Checkbox 
                            checked={selectedIds.includes(item.id)}
                            onCheckedChange={() => toggleSelect(item.id)}
                          />
                        </TableCell>
                        <TableCell className="font-medium">{item.org_name}</TableCell>
                        <TableCell>{item.dept_name}</TableCell>
                        <TableCell className="font-medium">
                          <Button variant="link" className="p-0 h-auto font-medium" onClick={() => handleViewDetail(item)}>
                            {item.position_name}
                          </Button>
                        </TableCell>
                        <TableCell className="max-w-[300px] truncate">{item.responsibilities || '-'}</TableCell>
                        <TableCell className="max-w-[200px] truncate">{item.professional_requirements || '-'}</TableCell>
                        <TableCell>{item.experience_requirements || '-'}</TableCell>
                        <TableCell className="max-w-[200px] truncate">{item.certificate_requirements || '-'}</TableCell>
                        <TableCell>{item.training_direction || '-'}</TableCell>
                        <TableCell>{item.promotion_direction || '-'}</TableCell>
                        <TableCell className="text-right sticky right-0 bg-background shadow-sm">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleViewDetail(item)} className="gap-2">
                                <FileText className="h-4 w-4" /> 查看详情
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleEdit(item)} className="gap-2">
                                <Edit className="h-4 w-4" /> 编辑
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleViewHistory(item.id)} className="gap-2">
                                <History className="h-4 w-4" /> 变更历史
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDelete(item.id)} className="gap-2 text-destructive">
                                <Trash2 className="h-4 w-4" /> 删除
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
          </div>
        </CardContent>
        {filteredData.length > 0 && (
          <div className="px-6 pb-6">
            <DataTablePagination 
              page={page}
              total={filteredData.length}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(s) => {
                setPageSize(s);
                setPage(1);
              }}
            />
          </div>
        )}
      </Card>


      {/* Add/Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingJob?.id ? '编辑岗位编制' : '新增岗位编制'}</DialogTitle>
            <DialogDescription>
              请填写岗位的详细信息及任职要求。岗位必须关联至组织架构中的单位和部门。
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
            <div className="space-y-4 md:col-span-2 border rounded-xl p-4 bg-muted/20">
              <div className="flex flex-col gap-3">
                <Label className="text-base font-semibold">从组织架构选择 <span className="text-destructive">*</span></Label>
                <div className="flex flex-col md:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="快速搜索岗位、单位、部门..." 
                      className="pl-9"
                      value={contextSearch}
                      onChange={(e) => setContextSearch(e.target.value)}
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Select value={cascOrg} onValueChange={(val) => { setCascOrg(val); setCascDept('all'); setCascPos('all'); }}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择所属单位" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部单位</SelectItem>
                      {cascOrgOptions.map(org => <SelectItem key={org} value={org}>{org}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  
                  <Select value={cascDept} onValueChange={(val) => { setCascDept(val); setCascPos('all'); }}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择所属部门" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部部门</SelectItem>
                      {cascDeptOptions.map(dept => <SelectItem key={dept} value={dept}>{dept}</SelectItem>)}
                    </SelectContent>
                  </Select>

                  <Select value={cascPos} onValueChange={(val) => { 
                    setCascPos(val); 
                    if (val !== 'all') {
                      const selected = availableContexts.find(c => 
                        (cascOrg === 'all' || c.org_name === cascOrg) && 
                        (cascDept === 'all' || c.dept_name === cascDept) && 
                        c.position_name === val
                      );
                      if (selected) handleContextSelect(selected);
                    }
                  }}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择岗位名称" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部岗位</SelectItem>
                      {cascPosOptions.map(pos => <SelectItem key={pos} value={pos}>{pos}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <ScrollArea className="h-48 border rounded-md p-2 bg-background">
                {filteredContexts.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-muted-foreground text-sm py-8">
                    未找到匹配的组织架构项
                  </div>
                ) : (
                  filteredContexts.map((ctx, idx) => (
                    <div 
                      key={idx}
                      className="flex items-center justify-between p-2 hover:bg-muted rounded cursor-pointer group"
                      onClick={() => handleContextSelect(ctx)}
                    >
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="font-normal">{ctx.org_name}</Badge>
                        <span className="text-muted-foreground">/</span>
                        <Badge variant="outline" className="font-normal">{ctx.dept_name}</Badge>
                        <span className="text-muted-foreground">/</span>
                        <span className="font-medium group-hover:text-primary transition-colors">{ctx.position_name}</span>
                      </div>
                    </div>
                  ))
                )}
              </ScrollArea>
              <p className="text-xs text-muted-foreground">支持级联选择或通过列表快速选取，点击项即可自动填充下方字段</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="org_name">所属单位 <span className="text-destructive">*</span></Label>
              <Input 
                id="org_name" 
                value={editingJob?.org_name || ''} 
                onChange={(e) => setEditingJob(prev => ({ ...prev, org_name: e.target.value }))}
                placeholder="例如：浦江城投集团"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dept_name">所属部门 <span className="text-destructive">*</span></Label>
              <Input 
                id="dept_name" 
                value={editingJob?.dept_name || ''} 
                onChange={(e) => setEditingJob(prev => ({ ...prev, dept_name: e.target.value }))}
                placeholder="例如：人力资源部"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="position_name">岗位名称 <span className="text-destructive">*</span></Label>
              <Input 
                id="position_name" 
                value={editingJob?.position_name || ''} 
                onChange={(e) => setEditingJob(prev => ({ ...prev, position_name: e.target.value }))}
                placeholder="例如：人事行政经理"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="professional_requirements">专业要求</Label>
              <Input 
                id="professional_requirements" 
                value={editingJob?.professional_requirements || ''} 
                onChange={(e) => setEditingJob(prev => ({ ...prev, professional_requirements: e.target.value }))}
                placeholder="例如：大学本科及以上学历，人力资源管理相关专业"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="experience_requirements">经验要求</Label>
              <Input 
                id="experience_requirements" 
                value={editingJob?.experience_requirements || ''} 
                onChange={(e) => setEditingJob(prev => ({ ...prev, experience_requirements: e.target.value }))}
                placeholder="例如：三年以上相关工作经验"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="certificate_requirements">证书要求</Label>
              <Input 
                id="certificate_requirements" 
                value={editingJob?.certificate_requirements || ''} 
                onChange={(e) => setEditingJob(prev => ({ ...prev, certificate_requirements: e.target.value }))}
                placeholder="例如：二级人力资源管理师证书"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="training_direction">培训方向</Label>
              <Input 
                id="training_direction" 
                value={editingJob?.training_direction || ''} 
                onChange={(e) => setEditingJob(prev => ({ ...prev, training_direction: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="promotion_direction">晋升方向</Label>
              <Input 
                id="promotion_direction" 
                value={editingJob?.promotion_direction || ''} 
                onChange={(e) => setEditingJob(prev => ({ ...prev, promotion_direction: e.target.value }))}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="responsibilities">岗位职责</Label>
              <Textarea 
                id="responsibilities" 
                rows={5}
                value={editingJob?.responsibilities || ''} 
                onChange={(e) => setEditingJob(prev => ({ ...prev, responsibilities: e.target.value }))}
                placeholder="请详细描述岗位的日常职责和工作内容"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="responsibility_scope">权责范围</Label>
              <Textarea 
                id="responsibility_scope" 
                rows={3}
                value={editingJob?.responsibility_scope || ''} 
                onChange={(e) => setEditingJob(prev => ({ ...prev, responsibility_scope: e.target.value }))}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="management_requirements">管理要求</Label>
              <Textarea 
                id="management_requirements" 
                rows={3}
                value={editingJob?.management_requirements || ''} 
                onChange={(e) => setEditingJob(prev => ({ ...prev, management_requirements: e.target.value }))}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="performance_standards">绩效衡量标准</Label>
              <Textarea 
                id="performance_standards" 
                rows={3}
                value={editingJob?.performance_standards || ''} 
                onChange={(e) => setEditingJob(prev => ({ ...prev, performance_standards: e.target.value }))}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="other_requirements">其他要求</Label>
              <Textarea 
                id="other_requirements" 
                rows={2}
                value={editingJob?.other_requirements || ''} 
                onChange={(e) => setEditingJob(prev => ({ ...prev, other_requirements: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>取消</Button>
            <Button onClick={handleSave}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Batch Edit Dialog */}
      <Dialog open={isBatchEditDialogOpen} onOpenChange={setIsBatchEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>批量修改岗位编制</DialogTitle>
            <DialogDescription>
              将为选中的 {selectedIds.length} 个岗位统一修改以下字段。留空则表示不修改该字段。
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-4 py-4">
            <div className="space-y-2">
              <Label>所属单位</Label>
              <Input 
                value={batchEditData.org_name || ''} 
                onChange={(e) => setBatchEditData(prev => ({ ...prev, org_name: e.target.value }))}
                placeholder="统一修改所属单位..."
              />
            </div>
            <div className="space-y-2">
              <Label>所属部门</Label>
              <Input 
                value={batchEditData.dept_name || ''} 
                onChange={(e) => setBatchEditData(prev => ({ ...prev, dept_name: e.target.value }))}
                placeholder="统一修改所属部门..."
              />
            </div>
            <div className="space-y-2">
              <Label>专业要求</Label>
              <Input 
                value={batchEditData.professional_requirements || ''} 
                onChange={(e) => setBatchEditData(prev => ({ ...prev, professional_requirements: e.target.value }))}
                placeholder="统一设置专业要求..."
              />
            </div>
            <div className="space-y-2">
              <Label>经验要求</Label>
              <Input 
                value={batchEditData.experience_requirements || ''} 
                onChange={(e) => setBatchEditData(prev => ({ ...prev, experience_requirements: e.target.value }))}
                placeholder="统一设置经验要求..."
              />
            </div>
            <div className="space-y-2">
              <Label>培训方向</Label>
              <Input 
                value={batchEditData.training_direction || ''} 
                onChange={(e) => setBatchEditData(prev => ({ ...prev, training_direction: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>晋升方向</Label>
              <Input 
                value={batchEditData.promotion_direction || ''} 
                onChange={(e) => setBatchEditData(prev => ({ ...prev, promotion_direction: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsBatchEditDialogOpen(false)}>取消</Button>
            <Button onClick={handleBatchSave}>确认修改</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* History Dialog */}
      <Dialog open={isHistoryDialogOpen} onOpenChange={setIsHistoryDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>变更历史</DialogTitle>
            <DialogDescription>查看岗位编制的所有变更记录</DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-96">
            <div className="space-y-4">
              {historyData.map((record) => (
                <div key={record.id} className="border-l-2 border-primary pl-4 pb-4">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant={
                      record.change_type === 'create' ? 'default' :
                      record.change_type === 'update' ? 'secondary' :
                      record.change_type === 'delete' ? 'destructive' : 'outline'
                    }>
                      {record.change_type === 'create' ? '新增' :
                       record.change_type === 'update' ? '修改' :
                       record.change_type === 'delete' ? '删除' : '调整'}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(record.created_at).toLocaleString('zh-CN')}
                    </span>
                  </div>
                  {record.operator_name && (
                    <p className="text-sm text-muted-foreground">操作人：{record.operator_name}</p>
                  )}
                  {record.change_reason && (
                    <p className="text-sm mt-1">原因：{record.change_reason}</p>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button onClick={() => setIsHistoryDialogOpen(false)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog (Job Description Format) */}
      <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[95vh] overflow-y-auto bg-white p-0">
          <div className="p-8 space-y-8 print:p-0">
            <div className="text-center">
              <h1 className="text-3xl font-bold text-primary mb-2">岗位说明书</h1>
              <div className="h-1 w-24 bg-primary mx-auto"></div>
            </div>

            <div className="grid grid-cols-[120px_1fr] gap-y-3 border-b pb-4">
              <div className="text-base font-semibold text-muted-foreground">所属单位</div>
              <div className="text-base font-medium">{detailJob?.org_name}</div>
              <div className="text-base font-semibold text-muted-foreground">所属部门</div>
              <div className="text-base font-medium">{detailJob?.dept_name}</div>
              <div className="text-base font-semibold text-muted-foreground">岗位名称</div>
              <div className="text-lg font-bold">{detailJob?.position_name}</div>
            </div>

            <section className="space-y-4">
              <div className="flex items-center gap-2 text-primary font-bold text-xl">
                <div className="w-1.5 h-6 bg-primary rounded-full"></div>
                岗位职责
              </div>
              <div className="pl-4 border-l-2 border-muted py-1">
                <div className="whitespace-pre-wrap leading-relaxed text-foreground/90">
                  {detailJob?.responsibilities || '暂无详细描述'}
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              <section className="space-y-4">
                <div className="flex items-center gap-2 text-primary font-bold text-xl">
                  <div className="w-1.5 h-6 bg-primary rounded-full"></div>
                  权责范围
                </div>
                <div className="pl-4 whitespace-pre-wrap text-foreground/80 leading-relaxed">
                  {detailJob?.responsibility_scope || '-'}
                </div>
              </section>

              <section className="space-y-4">
                <div className="flex items-center gap-2 text-primary font-bold text-xl">
                  <div className="w-1.5 h-6 bg-primary rounded-full"></div>
                  工作绩效衡量标准
                </div>
                <div className="pl-4 whitespace-pre-wrap text-foreground/80 leading-relaxed">
                  {detailJob?.performance_standards || '-'}
                </div>
              </section>
            </div>

            <section className="space-y-4">
              <div className="flex items-center gap-2 text-primary font-bold text-xl">
                <div className="w-1.5 h-6 bg-primary rounded-full"></div>
                岗位任职要求
              </div>
              <div className="pl-4 grid grid-cols-1 md:grid-cols-2 gap-6 bg-muted/30 p-6 rounded-xl">
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-muted-foreground">专业要求</div>
                  <div className="font-medium">{detailJob?.professional_requirements || '-'}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-muted-foreground">经验要求</div>
                  <div className="font-medium">{detailJob?.experience_requirements || '-'}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-muted-foreground">证书要求</div>
                  <div className="font-medium">{detailJob?.certificate_requirements || '-'}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-muted-foreground">管理要求</div>
                  <div className="font-medium whitespace-pre-wrap">{detailJob?.management_requirements || '-'}</div>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <div className="text-sm font-semibold text-muted-foreground">其他要求</div>
                  <div className="font-medium whitespace-pre-wrap">{detailJob?.other_requirements || '-'}</div>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 border-t pt-8">
              <div className="flex items-center justify-between bg-primary/5 p-4 rounded-lg">
                <div className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">培训方向</div>
                <div className="text-lg font-bold text-primary">{detailJob?.training_direction || '-'}</div>
              </div>
              <div className="flex items-center justify-between bg-primary/5 p-4 rounded-lg">
                <div className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">职位晋升方向</div>
                <div className="text-lg font-bold text-primary">{detailJob?.promotion_direction || '-'}</div>
              </div>
            </div>
          </div>
          <DialogFooter className="p-6 bg-muted/20 print:hidden">
            <Button onClick={() => window.print()} variant="outline" className="gap-2">
              <Printer className="h-4 w-4" /> 打印说明书
            </Button>
            <Button onClick={() => setIsDetailDialogOpen(false)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
