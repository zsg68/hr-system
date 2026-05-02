import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Download, Upload, Check, ChevronsUpDown } from 'lucide-react';
import { 
  querySalaryPayments, createSalaryPayment, updateSalaryPayment, 
  deleteSalaryPayment, batchImportSalaryPayments, getSalaryOrgUnits 
} from '@/db/api';
import { supabase } from '@/db/supabase';
import { cn } from '@/lib/utils';
import type { SalaryPayment } from '@/types/types';
import { useAuth } from '@/contexts/AuthContext';
import * as XLSX from 'xlsx';

export default function SalaryPaymentPage() {
  const { profile } = useAuth();
  const [payments, setPayments] = useState<SalaryPayment[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [pageInput, setPageInput] = useState('1');
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [persons, setPersons] = useState<{ id: string, name: string, id_card: string, company_name: string, department: string, current_position: string }[]>([]);
  const [personSearchOpen, setPersonSearchOpen] = useState(false);
  const [availableOrgUnits, setAvailableOrgUnits] = useState<string[]>([]);
  const [filterOrgUnitsOpen, setFilterOrgUnitsOpen] = useState(false);
  const [formOrgUnitsOpen, setFormOrgUnitsOpen] = useState(false);

  // 筛选条件
  const [filterYear, setFilterYear] = useState<string>('');
  const [filterMonth, setFilterMonth] = useState<string>('');
  const [filterName, setFilterName] = useState<string>('');
  const [filterIdCard, setFilterIdCard] = useState<string>('');
  const [filterOrgUnit, setFilterOrgUnit] = useState<string>('');
  const [filterDept, setFilterDept] = useState<string>('');

  // 编辑对话框
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<Partial<SalaryPayment> | null>(null);

  // 表单数据
  const [formData, setFormData] = useState({
    payment_year: new Date().getFullYear(),
    payment_month: '',
    id_card: '',
    person_id: '',
    employee_name: '',
    org_unit: '',
    department: '',
    position: '',
    actual_amount: '',
    remarks: ''
  });

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => currentYear - 5 + i);
  const months = Array.from({ length: 12 }, (_, i) => i + 1);

  useEffect(() => {
    fetchPersons();
    fetchOrgUnits();
  }, []);

  const fetchPersons = async () => {
    try {
      const { data, error } = await supabase
        .from('person')
        .select('id, name, id_card, company_name, department, current_position')
        .eq('person_status', '在职');
      
      if (error) throw error;
      setPersons(data || []);
    } catch (error) {
      console.error('获取人员列表失败:', error);
    }
  };

  const fetchOrgUnits = async () => {
    try {
      const units = await getSalaryOrgUnits();
      setAvailableOrgUnits(units);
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
    loadPayments();
  }, [page, filterYear, filterMonth, filterName, filterIdCard, filterOrgUnit, filterDept]);

  const loadPayments = async () => {
    setLoading(true);
    try {
      const result = await querySalaryPayments({
        payment_year: filterYear ? parseInt(filterYear) : undefined,
        payment_month: filterMonth ? parseInt(filterMonth) : undefined,
        employee_name: filterName || undefined,
        id_card: filterIdCard || undefined,
        org_unit: filterOrgUnit || undefined,
        department: filterDept || undefined,
        page,
        page_size: pageSize
      });
      setPayments(result.data);
      setTotal(result.total);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '加载失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingPayment(null);
    setFormData({
      payment_year: currentYear,
      payment_month: '',
      id_card: '',
      person_id: '',
      employee_name: '',
      org_unit: profile?.role === 'company_hr_staff' ? (profile?.company_name || '') : '',
      department: '',
      position: '',
      actual_amount: '',
      remarks: ''
    });
    setDialogOpen(true);
  };

  const handleEdit = (payment: SalaryPayment) => {
    setEditingPayment(payment);
    setFormData({
      payment_year: payment.payment_year,
      payment_month: payment.payment_month?.toString() || '',
      id_card: payment.id_card,
      person_id: payment.person_id || '',
      employee_name: payment.employee_name,
      org_unit: payment.org_unit,
      department: payment.department,
      position: payment.position,
      actual_amount: payment.actual_amount.toString(),
      remarks: payment.remarks || ''
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除该发放记录吗？')) return;

    try {
      await deleteSalaryPayment(id);
      toast.success('删除成功');
      loadPayments();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '删除失败');
    }
  };

  const handlePersonSelect = (personId: string) => {
    const person = persons.find(p => p.id === personId);
    if (person) {
      setFormData(prev => ({
        ...prev,
        person_id: person.id,
        id_card: person.id_card,
        employee_name: person.name,
        org_unit: person.company_name || '',
        department: person.department || '',
        position: person.current_position || ''
      }));
      setPersonSearchOpen(false);
      toast.success('已自动关联员工信息');
    }
  };

  const handleSubmit = async () => {
    if (!formData.employee_name || !formData.org_unit || 
        !formData.department || !formData.position || !formData.actual_amount) {
      toast.error('请填写必填项');
      return;
    }

    const amount = parseFloat(formData.actual_amount);
    if (isNaN(amount) || amount < 0) {
      toast.error('实际发放金额必须为非负数值');
      return;
    }

    const paymentMonth = formData.payment_month && formData.payment_month !== 'none' && formData.payment_month !== 'undefined'
      ? parseInt(formData.payment_month) 
      : undefined;

    try {
      const data = {
        payment_year: formData.payment_year,
        payment_month: paymentMonth,
        id_card: formData.id_card,
        person_id: formData.person_id || undefined,
        employee_name: formData.employee_name,
        org_unit: formData.org_unit,
        department: formData.department,
        position: formData.position,
        actual_amount: amount,
        remarks: formData.remarks || undefined
      };

      if (editingPayment) {
        await updateSalaryPayment(editingPayment.id!, data);
        toast.success('更新成功');
      } else {
        await createSalaryPayment(data);
        toast.success('新增成功');
      }

      setDialogOpen(false);
      loadPayments();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '保存失败');
    }
  };

  const handleExport = () => {
    const exportData = payments.map(p => ({
      '发放年度': p.payment_year,
      '发放月份': p.payment_month || '-',
      '员工姓名': p.employee_name,
      '身份证号': p.id_card,
      '所属组织': p.org_unit,
      '所属部门': p.department,
      '所属岗位': p.position,
      '实际发放金额（元）': p.actual_amount,
      '备注说明': p.remarks || ''
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '薪酬发放记录');
    XLSX.writeFile(wb, `薪酬发放记录_${new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success('导出成功');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      const payments = jsonData.map((row: any) => ({
        payment_year: parseInt(row['发放年度']),
        payment_month: row['发放月份'] && row['发放月份'] !== '-' ? parseInt(row['发放月份']) : undefined,
        id_card: row['身份证号'],
        employee_name: row['员工姓名'],
        org_unit: row['所属组织'],
        department: row['所属部门'],
        position: row['所属岗位'],
        actual_amount: parseFloat(row['实际发放金额（元）']),
        remarks: row['备注说明'] || undefined
      }));

      const result = await batchImportSalaryPayments(payments);
      
      if (result.failed > 0) {
        toast.error(`导入完成：成功 ${result.success} 条，失败 ${result.failed} 条`, {
          description: result.errors.slice(0, 5).join('\n')
        });
      } else {
        toast.success(`导入成功：${result.success} 条记录`);
      }

      loadPayments();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '导入失败');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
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
        <h1 className="text-2xl font-bold">薪酬发放记录</h1>
        <div className="flex gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImport}
            accept=".xlsx,.xls"
            className="hidden"
          />
          <Button onClick={() => fileInputRef.current?.click()} variant="outline">
            <Upload className="w-4 h-4 mr-2" />
            批量导入
          </Button>
          <Button onClick={handleExport} variant="outline">
            <Download className="w-4 h-4 mr-2" />
            导出 Excel
          </Button>
          <Button onClick={handleAdd}>
            <Plus className="w-4 h-4 mr-2" />
            添加发放记录
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Select value={filterYear} onValueChange={setFilterYear}>
          <SelectTrigger>
            <SelectValue placeholder="发放年度" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部年度</SelectItem>
            {years.map(y => (
              <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterMonth} onValueChange={setFilterMonth}>
          <SelectTrigger>
            <SelectValue placeholder="发放月份" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部月份</SelectItem>
            {months.map(m => (
              <SelectItem key={m} value={m.toString()}>{m}月</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          placeholder="员工姓名"
          value={filterName}
          onChange={(e) => setFilterName(e.target.value)}
        />

        <Input
          placeholder="身份证号"
          value={filterIdCard}
          onChange={(e) => setFilterIdCard(e.target.value)}
        />

        <Popover open={filterOrgUnitsOpen} onOpenChange={setFilterOrgUnitsOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={filterOrgUnitsOpen}
              className="w-full justify-between font-normal"
              disabled={profile?.role === 'company_hr_staff'}
            >
              {filterOrgUnit || '所属组织'}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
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
                  {availableOrgUnits.map((unit) => (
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

        <Input
          placeholder="所属部门"
          value={filterDept}
          onChange={(e) => setFilterDept(e.target.value)}
        />
      </div>

      <div className="border rounded-lg overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>发放年度</TableHead>
              <TableHead>发放月份</TableHead>
              <TableHead>员工姓名</TableHead>
              <TableHead>身份证号</TableHead>
              <TableHead>所属组织</TableHead>
              <TableHead>所属部门</TableHead>
              <TableHead>所属岗位</TableHead>
              <TableHead className="text-right">实际发放金额（元）</TableHead>
              <TableHead>备注说明</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8">加载中...</TableCell>
              </TableRow>
            ) : payments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8">暂无数据</TableCell>
              </TableRow>
            ) : (
              payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell>{payment.payment_year}</TableCell>
                  <TableCell>{payment.payment_month || '-'}</TableCell>
                  <TableCell>{payment.employee_name}</TableCell>
                  <TableCell>{payment.id_card}</TableCell>
                  <TableCell>{payment.org_unit}</TableCell>
                  <TableCell>{payment.department}</TableCell>
                  <TableCell>{payment.position}</TableCell>
                  <TableCell className="text-right">{payment.actual_amount.toFixed(2)}</TableCell>
                  <TableCell>{payment.remarks || '-'}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="ghost" onClick={() => handleEdit(payment)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDelete(payment.id)}>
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
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPayment ? '编辑发放记录' : '新增发放记录'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>发放年度 *</Label>
                <Select
                  value={formData.payment_year.toString()}
                  onValueChange={(v) => setFormData({ ...formData, payment_year: parseInt(v) })}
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

              <div className="space-y-2">
                <Label>发放月份</Label>
                <Select
                  value={formData.payment_month}
                  onValueChange={(v) => setFormData({ ...formData, payment_month: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择月份（可选）" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">不指定</SelectItem>
                    {months.map(m => (
                      <SelectItem key={m} value={m.toString()}>{m}月</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 flex flex-col">
                <Label>员工姓名 *</Label>
                <Popover open={personSearchOpen} onOpenChange={setPersonSearchOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={personSearchOpen}
                      className={cn(
                        "w-full justify-between font-normal",
                        !formData.employee_name && "text-muted-foreground"
                      )}
                    >
                      {formData.employee_name || "选择员工"}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                    <Command className="border-none shadow-none">
                      <CommandInput 
                        placeholder="搜索姓名..." 
                        className="h-9 border-none outline-none focus:ring-0"
                      />
                      <CommandList className="max-h-60">
                        <CommandEmpty>未找到员工</CommandEmpty>
                        <CommandGroup>
                          {persons.map((person) => (
                            <CommandItem
                              key={person.id}
                              value={`${person.name}-${person.id_card}`}
                              onSelect={() => handlePersonSelect(person.id)}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  formData.person_id === person.id ? "opacity-100" : "opacity-0"
                                )}
                              />
                              <div className="flex flex-col">
                                <span>{person.name}</span>
                                <span className="text-xs text-muted-foreground">{person.id_card}</span>
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label>所属组织 *</Label>
                <Input
                  value={formData.org_unit}
                  onChange={(e) => setFormData({ ...formData, org_unit: e.target.value })}
                  placeholder="所属组织"
                  disabled={profile?.role === 'company_hr_staff'}
                />
              </div>

              <div className="space-y-2">
                <Label>所属部门 *</Label>
                <Input
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  placeholder="所属部门"
                  disabled
                />
              </div>

              <div className="space-y-2">
                <Label>所属岗位 *</Label>
                <Input
                  value={formData.position}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                  placeholder="所属岗位"
                  disabled
                />
              </div>

              <div className="space-y-2">
                <Label>实际发放金额（元）*</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={formData.actual_amount}
                  onChange={(e) => setFormData({ ...formData, actual_amount: e.target.value })}
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>备注说明</Label>
              <Input
                value={formData.remarks}
                onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                placeholder="对特殊发放情况进行文字说明"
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
