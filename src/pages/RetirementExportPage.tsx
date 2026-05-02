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
  Users,
  FileJson,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet
} from 'lucide-react';
import { queryRetirementAlerts, supabase, createOperationLog } from '@/db/api';
import type { RetirementAlert } from '@/types/types';
import { toast } from 'sonner';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import * as XLSX from 'xlsx';

const EXPORT_FIELDS = [
  { id: 'name', label: '姓名' },
  { id: 'gender', label: '性别' },
  { id: 'company_name', label: '所属单位' },
  { id: 'department', label: '所属部门' },
  { id: 'birth_date', label: '出生日期' },
  { id: 'retirement_date', label: '退休日期' },
  { id: 'delay_months', label: '延迟月数' },
  { id: 'retirement_age', label: '退休年龄' },
  { id: 'days_until_retirement', label: '剩余天数' },
  { id: 'alert_level', label: '预警等级' },
];

export default function RetirementExportPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  
  // Data State
  const [alerts, setAlerts] = useState<RetirementAlert[]>([]);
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
    alert_level: 0,
    retirement_month: ''
  });

  const [companies, setCompanies] = useState<string[]>([]);
  
  useEffect(() => {
    fetchAlerts();
  }, [page, filters]);

  useEffect(() => {
    async function fetchCompanies() {
      const { data } = await supabase.from('person').select('company_name');
      if (data) {
        const unique = Array.from(new Set(data.map(d => d.company_name))).filter(Boolean);
        setCompanies(unique as string[]);
      }
    }
    fetchCompanies();
  }, []);

  async function fetchAlerts() {
    setLoading(true);
    try {
      const result = await queryRetirementAlerts({
        ...filters,
        alert_level: filters.alert_level || undefined,
        page,
        page_size: pageSize
      });
      setAlerts(result.data);
      setTotal(result.total);
    } catch (error) {
      toast.error('获取退休预警记录失败');
    } finally {
      setLoading(false);
    }
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const ids = alerts.map(a => a.id);
      setSelectedIds(prev => Array.from(new Set([...prev, ...ids])));
    } else {
      const ids = alerts.map(a => a.id);
      setSelectedIds(prev => prev.filter(id => !ids.includes(id)));
    }
  };

  const handleToggleAlert = (id: string) => {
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
        const { data, error } = await supabase.from('retirement_alert').select('*');
        if (error) throw error;
        dataToExport = data || [];
      } else {
        const BATCH_SIZE = 100;
        for (let i = 0; i < idsToExport.length; i += BATCH_SIZE) {
          const chunk = idsToExport.slice(i, i + BATCH_SIZE);
          const { data, error } = await supabase.from('retirement_alert').select('*').in('id', chunk);
          if (error) throw error;
          if (data) dataToExport = [...dataToExport, ...data];
        }
      }

      if (exportFormat === 'json') {
        const blob = new Blob([JSON.stringify({
          version: "1.0",
          export_time: new Date().toLocaleString(),
          type: "retirement_alert",
          data: dataToExport
        }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `退休预警导出_${new Date().getTime()}.json`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        // Excel Export
        const excelData = dataToExport.map(item => {
          const row: any = {};
          EXPORT_FIELDS.forEach(f => {
            if (selectedFields.includes(f.id)) {
              let val = (item as any)[f.id];
              if (f.id === 'alert_level') {
                val = val === 1 ? '一级' : val === 2 ? '二级' : val === 3 ? '三级' : '无';
              }
              row[f.label] = val;
            }
          });
          return row;
        });
        
        const ws = XLSX.utils.json_to_sheet(excelData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, '退休预警');
        XLSX.writeFile(wb, `退休预警导出_${new Date().getTime()}.xlsx`);
      }

      if (profile?.id) {
        await createOperationLog({
          operator_id: profile.id,
          operator_name: profile.full_name || '未知',
          operation_time: new Date().toISOString(),
          operation_type: '导出',
          operation_object: '退休预警记录导出',
          operation_detail: `导出了 ${dataToExport.length} 条退休预警记录，格式: ${exportFormat}`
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
        <Button variant="ghost" size="icon" onClick={() => navigate('/retirement/alerts')}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">预警记录导出</h1>
          <p className="text-muted-foreground text-sm">按筛选条件导出退休预警记录</p>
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
                  <Label>预警等级</Label>
                  <Select 
                    value={filters.alert_level.toString()} 
                    onValueChange={(v) => setFilters(f => ({ ...f, alert_level: parseInt(v) }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="全部等级" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">全部记录</SelectItem>
                      <SelectItem value="1">一级预警 (30天内)</SelectItem>
                      <SelectItem value="2">二级预警 (90天内)</SelectItem>
                      <SelectItem value="3">三级预警 (180天内)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>退休月份</Label>
                  <Input 
                    type="month" 
                    value={filters.retirement_month} 
                    onChange={e => setFilters(f => ({ ...f, retirement_month: e.target.value }))}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div className="space-y-1">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="h-4 w-4" />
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
                          checked={alerts.length > 0 && alerts.every(a => selectedIds.includes(a.id))}
                          onCheckedChange={handleSelectAll}
                          disabled={exportAll}
                        />
                      </TableHead>
                      <TableHead>姓名</TableHead>
                      <TableHead>单位</TableHead>
                      <TableHead>退休日期</TableHead>
                      <TableHead>剩余天数</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8">加载中...</TableCell>
                      </TableRow>
                    ) : alerts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8">暂无数据</TableCell>
                      </TableRow>
                    ) : (
                      alerts.map(a => (
                        <TableRow key={a.id}>
                          <TableCell>
                            <Checkbox 
                              checked={selectedIds.includes(a.id)} 
                              onCheckedChange={() => handleToggleAlert(a.id)}
                              disabled={exportAll}
                            />
                          </TableCell>
                          <TableCell className="font-medium">{a.name}</TableCell>
                          <TableCell>{a.company_name}</TableCell>
                          <TableCell>{a.retirement_date}</TableCell>
                          <TableCell>{a.days_until_retirement}天</TableCell>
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
                <span>导出的数据仅供参考，不影响人员档案主表。</span>
              </div>
              <div className="flex gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                <span>JSON 格式导出包含人员 ID，可用于重新导入恢复记录。</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
