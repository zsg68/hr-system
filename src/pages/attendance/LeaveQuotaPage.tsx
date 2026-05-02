import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Search, RotateCcw, Edit, Loader2, Download, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { getLeaveQuotas, batchInitLeaveQuotas, updateLeaveQuota, getLeaveConfigs, getOrganizationUnits } from '@/db/api';
import type { LeaveQuota, LeaveConfig } from '@/types/types';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import * as XLSX from 'xlsx';

export default function LeaveQuotaPage() {
  const [data, setData] = useState<LeaveQuota[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  
  const [filters, setFilters] = useState({
    year: new Date().getFullYear(),
    company_name: 'all',
    name: '',
    leave_type: 'all'
  });

  const [configs, setConfigs] = useState<LeaveConfig[]>([]);
  const [companies, setCompanies] = useState<string[]>([]);
  const [isInitDialogOpen, setIsInitDialogOpen] = useState(false);
  const [initYear, setInitYear] = useState(new Date().getFullYear());
  const [isInitializing, setIsInitializing] = useState(false);

  const [editingQuota, setEditingQuota] = useState<LeaveQuota | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({ total_days: 0, used_days: 0, remark: '' });

  useEffect(() => {
    loadMetadata();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [page, filters]);

  const loadMetadata = async () => {
    try {
      const [configData, companyData] = await Promise.all([
        getLeaveConfigs(),
        getOrganizationUnits()
      ]);
      setConfigs(configData);
      setCompanies(companyData);
    } catch (error) {
      console.error('加载元数据失败', error);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getLeaveQuotas({
        ...filters,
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

  const handleInit = async () => {
    setIsInitializing(true);
    try {
      const res = await batchInitLeaveQuotas(initYear);
      toast.success(`成功生成 ${res.success} 条额度记录`);
      setIsInitDialogOpen(false);
      loadData();
    } catch (error) {
      toast.error('初始化失败');
    } finally {
      setIsInitializing(false);
    }
  };

  const handleEdit = (quota: LeaveQuota) => {
    setEditingQuota(quota);
    setEditFormData({
      total_days: quota.total_days,
      used_days: quota.used_days,
      remark: quota.remark || ''
    });
    setIsEditDialogOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editingQuota) return;
    try {
      await updateLeaveQuota(editingQuota.id, editFormData);
      toast.success('更新成功');
      setIsEditDialogOpen(false);
      loadData();
    } catch (error) {
      toast.error('保存失败');
    }
  };

  const handleExport = () => {
    const exportData = data.map(q => ({
      '年度': q.year,
      '员工': q.person?.name,
      '单位': q.person?.company_name,
      '部门': q.person?.department,
      '假期类型': configs.find(c => c.type_key === q.leave_type)?.name || q.leave_type,
      '总天数': q.total_days,
      '已用': q.used_days,
      '剩余': q.remaining_days,
      '状态': q.remaining_days < 0 ? '超标' : '正常',
      '备注': q.remark
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '假期额度');
    XLSX.writeFile(wb, `假期额度_${filters.year}.xlsx`);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">考勤管理</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setIsInitDialogOpen(true)}>
            <RotateCcw className="h-4 w-4 mr-2" /> 批量初始化额度
          </Button>
          <Button onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" /> 导出 Excel
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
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
                  {configs.filter(c => c.quota_type === 'annual_limit').map(c => (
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
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={() => setFilters({
                  year: new Date().getFullYear(),
                  company_name: 'all',
                  name: '',
                  leave_type: 'all'
                })}
              >
                重置筛选
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>员工</TableHead>
                <TableHead>单位/部门</TableHead>
                <TableHead>假期类型</TableHead>
                <TableHead>总天数</TableHead>
                <TableHead>已用</TableHead>
                <TableHead>剩余</TableHead>
                <TableHead>状态</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-10">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                  </TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">暂无额度数据</TableCell>
                </TableRow>
              ) : data.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.person?.name}</TableCell>
                  <TableCell className="text-xs">
                    {item.person?.company_name}<br/>
                    <span className="text-muted-foreground">{item.person?.department}</span>
                  </TableCell>
                  <TableCell>{configs.find(c => c.type_key === item.leave_type)?.name || item.leave_type}</TableCell>
                  <TableCell>{item.total_days}</TableCell>
                  <TableCell>{item.used_days}</TableCell>
                  <TableCell className={item.remaining_days < 0 ? "text-red-500 font-bold" : ""}>
                    {item.remaining_days}
                  </TableCell>
                  <TableCell>
                    {item.remaining_days < 0 ? (
                      <span className="flex items-center text-red-500 text-xs">
                        <AlertCircle className="h-3 w-3 mr-1" /> 超标
                      </span>
                    ) : (
                      <span className="text-green-600 text-xs font-medium">正常</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(item)}>
                      <Edit className="h-4 w-4 mr-1" /> 调整
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <DataTablePagination 
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
          />
        </CardContent>
      </Card>

      {/* 初始化对话框 */}
      <Dialog open={isInitDialogOpen} onOpenChange={setIsInitDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>批量初始化额度</DialogTitle>
            <DialogDescription>
              将按照系统规则（工龄、独生子女标识）为所有在职员工生成指定年度的初始假期额度。
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <Label>选择年度</Label>
              <Select value={initYear.toString()} onValueChange={(val) => setInitYear(parseInt(val))}>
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
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-800 space-y-2">
              <div className="font-bold flex items-center gap-1">
                <AlertCircle className="h-4 w-4" /> 计算规则说明：
              </div>
              <ul className="list-disc list-inside space-y-1 ml-1 text-xs">
                <li><strong>年休假：</strong>工龄≥20年(15天)，10-20年(10天)，1-10年(5天)</li>
                <li><strong>工龄认定：</strong>优先取“累计工龄”字段，未填写则按“参加工作时间”计算，若仍为空则按“入职集团时间”计算</li>
                <li><strong>陪护假：</strong>仅限独生子女，默认 5 天/年</li>
              </ul>
            </div>
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md text-sm text-yellow-800 flex gap-2">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <div>
                注意：重新生成额度将覆盖现有记录（已用天数将保留，但总天数会按最新工龄重算）。
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsInitDialogOpen(false)}>取消</Button>
            <Button onClick={handleInit} disabled={isInitializing}>
              {isInitializing && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              开始生成
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 编辑对话框 */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>调整额度 - {editingQuota?.person?.name}</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>总天数</Label>
                <Input 
                  type="number" 
                  step="0.5" 
                  value={editFormData.total_days} 
                  onChange={(e) => setEditFormData({...editFormData, total_days: Number(e.target.value)})}
                />
              </div>
              <div className="space-y-2">
                <Label>已用天数</Label>
                <Input 
                  type="number" 
                  step="0.5" 
                  value={editFormData.used_days} 
                  onChange={(e) => setEditFormData({...editFormData, used_days: Number(e.target.value)})}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>调整备注</Label>
              <Input 
                value={editFormData.remark} 
                onChange={(e) => setEditFormData({...editFormData, remark: e.target.value})}
                placeholder="填写调整原因..."
              />
            </div>
            <div className="text-sm text-muted-foreground p-2 bg-muted rounded">
              计算结果：剩余 <span className="font-bold text-foreground">{(editFormData.total_days - editFormData.used_days).toFixed(1)}</span> 天
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>取消</Button>
            <Button onClick={handleSaveEdit}>保存调整</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
