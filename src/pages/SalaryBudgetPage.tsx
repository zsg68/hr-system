import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Download, Check, ChevronsUpDown } from 'lucide-react';
import { querySalaryBudgets, createSalaryBudget, updateSalaryBudget, deleteSalaryBudget } from '@/db/api';
import { supabase } from '@/db/supabase';
import { cn } from '@/lib/utils';
import type { SalaryBudget } from '@/types/types';
import { useAuth } from '@/contexts/AuthContext';
import * as XLSX from 'xlsx';

export default function SalaryBudgetPage() {
  const { profile } = useAuth();
  const [budgets, setBudgets] = useState<SalaryBudget[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [pageInput, setPageInput] = useState('1');
  const [orgUnits, setOrgUnits] = useState<string[]>([]);
  const [filterOrgUnitsOpen, setFilterOrgUnitsOpen] = useState(false);
  const [formOrgUnitsOpen, setFormOrgUnitsOpen] = useState(false);

  // 筛选条件
  const [filterYear, setFilterYear] = useState<string>('');
  const [filterOrgUnit, setFilterOrgUnit] = useState<string>('');

  // 编辑对话框
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Partial<SalaryBudget> | null>(null);

  // 表单数据
  const [formData, setFormData] = useState({
    budget_year: new Date().getFullYear(),
    org_unit: '',
    last_year_actual: '',
    adjustment_ratio: '',
    current_year_budget: '',
    remarks: ''
  });

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => currentYear - 5 + i);

  useEffect(() => {
    fetchOrgUnits();
  }, []);

  const fetchOrgUnits = async () => {
    try {
      const { data: quotaData, error: quotaError } = await supabase
        .from('staffing_quota')
        .select('company_name');
      
      const { data: posData, error: posError } = await supabase
        .from('org_dept_position')
        .select('org_name');

      if (quotaError) throw quotaError;
      if (posError) throw posError;
      
      const names = [
        ...(quotaData || []).map(item => item.company_name),
        ...(posData || []).map(item => item.org_name)
      ].filter(Boolean);

      const uniqueOrgUnits = Array.from(new Set(names)).sort();
      setOrgUnits(uniqueOrgUnits);
    } catch (error) {
      console.error('获取组织列表失败:', error);
    }
  };

  useEffect(() => {
    if (profile?.role === 'company_hr_staff' && profile?.company_name) {
      setFilterOrgUnit(profile.company_name);
    }
  }, [profile]);

  useEffect(() => {
    loadBudgets();
  }, [page, filterYear, filterOrgUnit]);

  const loadBudgets = async () => {
    setLoading(true);
    try {
      const result = await querySalaryBudgets({
        budget_year: filterYear ? parseInt(filterYear) : undefined,
        org_unit: filterOrgUnit || undefined,
        page,
        page_size: pageSize
      });
      setBudgets(result.data);
      setTotal(result.total);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '加载失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingBudget(null);
    setFormData({
      budget_year: currentYear,
      org_unit: profile?.role === 'company_hr_staff' ? (profile?.company_name || '') : '',
      last_year_actual: '',
      adjustment_ratio: '',
      current_year_budget: '',
      remarks: ''
    });
    setDialogOpen(true);
  };

  const handleEdit = (budget: SalaryBudget) => {
    setEditingBudget(budget);
    setFormData({
      budget_year: budget.budget_year,
      org_unit: budget.org_unit,
      last_year_actual: budget.last_year_actual?.toString() || '',
      adjustment_ratio: budget.adjustment_ratio?.toString() || '',
      current_year_budget: budget.current_year_budget.toString(),
      remarks: budget.remarks || ''
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除该预算记录吗？')) return;

    try {
      await deleteSalaryBudget(id);
      toast.success('删除成功');
      loadBudgets();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '删除失败');
    }
  };

  const handleSubmit = async () => {
    if (!formData.org_unit || !formData.current_year_budget) {
      toast.error('请填写必填项');
      return;
    }

    try {
      const data = {
        budget_year: formData.budget_year,
        org_unit: formData.org_unit,
        last_year_actual: formData.last_year_actual ? parseFloat(formData.last_year_actual) : undefined,
        adjustment_ratio: formData.adjustment_ratio ? parseFloat(formData.adjustment_ratio) : undefined,
        current_year_budget: parseFloat(formData.current_year_budget),
        remarks: formData.remarks || undefined
      };

      if (editingBudget) {
        await updateSalaryBudget(editingBudget.id!, data);
        toast.success('更新成功');
      } else {
        await createSalaryBudget(data);
        toast.success('新增成功');
      }

      setDialogOpen(false);
      loadBudgets();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '保存失败');
    }
  };

  // 自动计算本年度预算额
  useEffect(() => {
    if (formData.last_year_actual && formData.adjustment_ratio) {
      const lastYear = parseFloat(formData.last_year_actual);
      const ratio = parseFloat(formData.adjustment_ratio);
      if (!isNaN(lastYear) && !isNaN(ratio)) {
        const calculated = lastYear * (1 + ratio / 100);
        setFormData(prev => ({
          ...prev,
          current_year_budget: calculated.toFixed(2)
        }));
      }
    }
  }, [formData.last_year_actual, formData.adjustment_ratio]);

  const handleExport = () => {
    const exportData = budgets.map(b => ({
      '预算年度': b.budget_year,
      '组织单元': b.org_unit,
      '上年度实际总额（万元）': b.last_year_actual || '-',
      '调整比例（%）': b.adjustment_ratio || '-',
      '本年度预算额（万元）': b.current_year_budget,
      '备注说明': b.remarks || ''
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '薪酬预算');
    XLSX.writeFile(wb, `薪酬预算_${new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success('导出成功');
  };

  const handlePageJump = () => {
    const targetPage = parseInt(pageInput);
    const totalPages = Math.ceil(total / pageSize);
    if (isNaN(targetPage) || targetPage < 1 || targetPage > totalPages) {
      toast.error(`请输入有效的页码（1-${totalPages}）`);
      return;
    }
    setPage(targetPage);
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">薪酬预算</h1>
        <div className="flex gap-2">
          <Button onClick={handleExport} variant="outline">
            <Download className="w-4 h-4 mr-2" />
            导出 Excel
          </Button>
          <Button onClick={handleAdd}>
            <Plus className="w-4 h-4 mr-2" />
            添加预算
          </Button>
        </div>
      </div>

      <div className="flex gap-4">
        <Select value={filterYear} onValueChange={setFilterYear}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="预算年度" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部年度</SelectItem>
            {years.map(y => (
              <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Popover open={filterOrgUnitsOpen} onOpenChange={setFilterOrgUnitsOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={filterOrgUnitsOpen}
              className="w-60 justify-between font-normal"
              disabled={profile?.role === 'company_hr_staff'}
            >
              {filterOrgUnit || '组织单元'}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-60 p-0" align="start">
            <Command>
              <CommandInput placeholder="搜索组织单元..." />
              <CommandList>
                <CommandEmpty>未找到组织单元</CommandEmpty>
                <CommandGroup>
                  <CommandItem
                    value="all"
                    onSelect={() => {
                      setFilterOrgUnit('');
                      setFilterOrgUnitsOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        !filterOrgUnit ? "opacity-100" : "opacity-0"
                      )}
                    />
                    全部组织
                  </CommandItem>
                  {orgUnits.map((unit) => (
                    <CommandItem
                      key={unit}
                      value={unit}
                      onSelect={() => {
                        setFilterOrgUnit(unit);
                        setFilterOrgUnitsOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          filterOrgUnit === unit ? "opacity-100" : "opacity-0"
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

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>预算年度</TableHead>
              <TableHead>组织单元</TableHead>
              <TableHead className="text-right">上年度实际总额（万元）</TableHead>
              <TableHead className="text-right">调整比例（%）</TableHead>
              <TableHead className="text-right">本年度预算额（万元）</TableHead>
              <TableHead>备注说明</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">加载中...</TableCell>
              </TableRow>
            ) : budgets.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">暂无数据</TableCell>
              </TableRow>
            ) : (
              budgets.map((budget) => (
                <TableRow key={budget.id}>
                  <TableCell>{budget.budget_year}</TableCell>
                  <TableCell>{budget.org_unit}</TableCell>
                  <TableCell className="text-right">{budget.last_year_actual?.toFixed(2) || '-'}</TableCell>
                  <TableCell className="text-right">{budget.adjustment_ratio?.toFixed(2) || '-'}</TableCell>
                  <TableCell className="text-right">{budget.current_year_budget.toFixed(2)}</TableCell>
                  <TableCell>{budget.remarks || '-'}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="ghost" onClick={() => handleEdit(budget)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDelete(budget.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex justify-between items-center">
        <div className="text-sm text-muted-foreground">
          共 {total} 条记录，第 {page} / {totalPages} 页
        </div>
        <div className="flex gap-2 items-center">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 1}
            onClick={() => setPage(p => p - 1)}
          >
            上一页
          </Button>
          <div className="flex gap-2 items-center">
            <Input
              type="text"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handlePageJump()}
              className="w-16 text-center"
            />
            <Button size="sm" onClick={handlePageJump}>跳转</Button>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage(p => p + 1)}
          >
            下一页
          </Button>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingBudget ? '编辑预算' : '新增预算'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>预算年度 *</Label>
                <Select
                  value={formData.budget_year.toString()}
                  onValueChange={(v) => setFormData({ ...formData, budget_year: parseInt(v) })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map(y => (
                      <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 flex flex-col">
                <Label>组织单元 *</Label>
                <Popover open={formOrgUnitsOpen} onOpenChange={setFormOrgUnitsOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={formOrgUnitsOpen}
                      className={cn(
                        "w-full justify-between",
                        !formData.org_unit && "text-muted-foreground"
                      )}
                      disabled={profile?.role === 'company_hr_staff'}
                    >
                      {formData.org_unit || "选择组织单元"}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                    <Command className="border-none shadow-none">
                      <CommandInput 
                        placeholder="搜索组织单元..." 
                        className="h-9 border-none outline-none focus:ring-0"
                      />
                      <CommandList className="max-h-60">
                        <CommandEmpty>未找到组织单元</CommandEmpty>
                        <CommandGroup>
                          {orgUnits.map((org) => (
                            <CommandItem
                              key={org}
                              value={org}
                              onSelect={(currentValue) => {
                                setFormData({ ...formData, org_unit: currentValue });
                                setFormOrgUnitsOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  formData.org_unit === org ? "opacity-100" : "opacity-0"
                                )}
                              />
                              {org}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label>上年度实际总额（万元）</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={formData.last_year_actual}
                  onChange={(e) => setFormData({ ...formData, last_year_actual: e.target.value })}
                  placeholder="0.00"
                />
              </div>

              <div className="space-y-2">
                <Label>调整比例（%）</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={formData.adjustment_ratio}
                  onChange={(e) => setFormData({ ...formData, adjustment_ratio: e.target.value })}
                  placeholder="0.00"
                />
              </div>

              <div className="space-y-2">
                <Label>本年度预算额（万元）*</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={formData.current_year_budget}
                  onChange={(e) => setFormData({ ...formData, current_year_budget: e.target.value })}
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>备注说明</Label>
              <Input
                value={formData.remarks}
                onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                placeholder="对预算的大幅波动或特殊政策调整进行文字说明"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>取消</Button>
              <Button onClick={handleSubmit}>保存</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
