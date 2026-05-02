import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Download, AlertTriangle, FileText, PieChart, TrendingUp, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { getOverproofLeaveList, getOrganizationUnits, getLeaveConfigs } from '@/db/api';
import * as XLSX from 'xlsx';

export default function LeaveReportPage() {
  const [overproofData, setOverproofData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [companies, setCompanies] = useState<string[]>([]);
  const [configs, setConfigs] = useState<any[]>([]);
  const [filters, setFilters] = useState({
    year: new Date().getFullYear(),
    company_name: 'all'
  });

  useEffect(() => {
    loadData();
    loadMetadata();
  }, [filters]);

  const loadMetadata = async () => {
    try {
      const [companyData, configData] = await Promise.all([
        getOrganizationUnits(),
        getLeaveConfigs()
      ]);
      setCompanies(companyData);
      setConfigs(configData);
    } catch (error) {
      console.error('加载元数据失败', error);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getOverproofLeaveList(filters);
      setOverproofData(data);
    } catch (error) {
      toast.error('加载统计数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    const exportData = overproofData.map(item => ({
      '子公司': item.person?.company_name,
      '员工': item.person?.name,
      '部门': item.person?.department,
      '假期类型': configs.find(c => c.type_key === item.leave_type)?.name || item.leave_type,
      '年度总天数': item.total_days,
      '已用天数': item.used_days,
      '超出天数': Math.abs(item.remaining_days),
      '更新时间': new Date(item.last_modified).toLocaleString()
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '假期超额名单');
    XLSX.writeFile(wb, `假期超额名单_${filters.year}.xlsx`);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">假期统计与监控</h1>
        <Button onClick={handleExport} variant="outline">
          <Download className="h-4 w-4 mr-2" /> 导出超标名单
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">年度超标总人数</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{overproofData.length} 人</div>
            <p className="text-xs text-muted-foreground">
              剩余额度为负数的员工
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">在职员工数</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">已覆盖</div>
            <p className="text-xs text-muted-foreground">
              全集团/子公司假期额度已生成
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">统计年度</CardTitle>
            <PieChart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{filters.year} 年度</div>
            <p className="text-xs text-muted-foreground">
              当前展示年度统计数据
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center text-red-600">
            <AlertTriangle className="h-5 w-5 mr-2" />
            假期超额人员名单（{filters.year}年度）
          </CardTitle>
          <CardDescription>
            列出所有已休假天数超出年度额度的员工明细。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 mb-4">
            <div className="w-48">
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
            <div className="w-48">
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
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>子公司</TableHead>
                <TableHead>员工</TableHead>
                <TableHead>假期类型</TableHead>
                <TableHead>总额度</TableHead>
                <TableHead>已休</TableHead>
                <TableHead className="text-red-500 font-bold">超出</TableHead>
                <TableHead>最后记录时间</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10">加载中...</TableCell>
                </TableRow>
              ) : overproofData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">暂无超标人员</TableCell>
                </TableRow>
              ) : overproofData.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.person?.company_name}</TableCell>
                  <TableCell className="font-medium">{item.person?.name}</TableCell>
                  <TableCell>{configs.find(c => c.type_key === item.leave_type)?.name || item.leave_type}</TableCell>
                  <TableCell>{item.total_days}</TableCell>
                  <TableCell>{item.used_days}</TableCell>
                  <TableCell className="text-red-500 font-bold">{Math.abs(item.remaining_days)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(item.last_modified).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
