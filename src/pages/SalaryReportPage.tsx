import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { toast } from 'sonner';
import { 
  Download, TrendingUp, BarChart3, ChevronRight, ChevronDown, 
  DollarSign, Users, Target, AlertCircle, Search, Check, ChevronsUpDown 
} from 'lucide-react';
import { getSalaryExecutionAnalysis, getSalaryTrendAnalysis, getSalaryStructureSummary, getSalaryOrgUnits } from '@/db/api';
import { cn } from '@/lib/utils';
import type { SalaryExecutionAnalysis, SalaryTrendData, SalaryStructureSummary } from '@/types/types';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import * as XLSX from 'xlsx';

export default function SalaryReportPage() {
  const { profile } = useAuth();
  const [filterYear, setFilterYear] = useState<string>(new Date().getFullYear().toString());
  const [filterOrgUnit, setFilterOrgUnit] = useState<string>('all');
  const [availableOrgUnits, setAvailableOrgUnits] = useState<string[]>([]);
  const [orgUnitSearchOpen, setOrgUnitSearchOpen] = useState(false);
  const [orgUnitSearchQuery, setOrgUnitSearchQuery] = useState('');

  useEffect(() => {
    loadOrgUnits();
  }, []);

  const loadOrgUnits = async () => {
    try {
      const units = await getSalaryOrgUnits();
      setAvailableOrgUnits(units);
    } catch (error) {
      console.error('加载组织单元失败:', error);
    }
  };

  useEffect(() => {
    if (profile?.role === 'company_hr_staff' && profile?.company_name) {
      setFilterOrgUnit(profile.company_name);
    } else if (profile?.role !== 'company_hr_staff') {
      setFilterOrgUnit('all');
    }
  }, [profile]);

  // 执行差异分析
  const [executionData, setExecutionData] = useState<SalaryExecutionAnalysis[]>([]);
  const [loadingExecution, setLoadingExecution] = useState(false);

  // 趋势分析
  const [trendData, setTrendData] = useState<SalaryTrendData[]>([]);
  const [loadingTrend, setLoadingTrend] = useState(false);

  // 结构化汇总
  const [structureData, setStructureData] = useState<SalaryStructureSummary[]>([]);
  const [loadingStructure, setLoadingStructure] = useState(false);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => currentYear - 5 + i);

  useEffect(() => {
    loadExecutionAnalysis();
    loadTrendAnalysis();
    loadStructureSummary();
  }, [filterYear, filterOrgUnit]);

  const loadExecutionAnalysis = async () => {
    if (!filterYear) return;
    setLoadingExecution(true);
    try {
      const data = await getSalaryExecutionAnalysis(
        parseInt(filterYear),
        filterOrgUnit === 'all' ? undefined : filterOrgUnit
      );
      setExecutionData(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '加载执行差异分析失败');
    } finally {
      setLoadingExecution(false);
    }
  };

  const loadTrendAnalysis = async () => {
    setLoadingTrend(true);
    try {
      const data = await getSalaryTrendAnalysis(filterOrgUnit === 'all' ? undefined : filterOrgUnit);
      setTrendData(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '加载趋势分析失败');
    } finally {
      setLoadingTrend(false);
    }
  };

  const loadStructureSummary = async () => {
    if (!filterYear) return;
    setLoadingStructure(true);
    try {
      const data = await getSalaryStructureSummary(
        parseInt(filterYear),
        filterOrgUnit === 'all' ? undefined : filterOrgUnit
      );
      setStructureData(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '加载结构化汇总失败');
    } finally {
      setLoadingStructure(false);
    }
  };

  const getExecutionRateColor = (rate: number | null) => {
    if (rate === null) return '';
    if (rate > 100) return 'text-destructive';
    if (rate < 80) return 'text-warning';
    return 'text-success';
  };

  const getExecutionRateBgColor = (rate: number | null) => {
    if (rate === null) return '';
    if (rate > 100) return 'bg-destructive/10';
    if (rate < 80) return 'bg-warning/10';
    return 'bg-success/10';
  };

  // 计算关键指标
  const calculateKPIs = () => {
    const totalBudget = executionData.reduce((sum, item) => sum + (item.budget_amount || 0), 0);
    const totalActual = executionData.reduce((sum, item) => sum + item.actual_amount, 0);
    const avgExecutionRate = executionData.length > 0
      ? executionData.reduce((sum, item) => sum + (item.execution_rate || 0), 0) / executionData.filter(item => item.execution_rate !== null).length
      : 0;
    const overBudgetCount = executionData.filter(item => item.execution_rate && item.execution_rate > 100).length;

    return {
      totalBudget: totalBudget / 10000,
      totalActual: totalActual / 10000,
      avgExecutionRate,
      overBudgetCount
    };
  };

  const kpis = calculateKPIs();

  const handleExportExecution = () => {
    const exportData = executionData.map(d => ({
      '组织单元': d.org_unit,
      '年度预算额（万元）': d.budget_amount !== null ? (d.budget_amount / 10000).toFixed(2) : '-',
      '实际发放总计（万元）': (d.actual_amount / 10000).toFixed(2),
      '预算执行率（%）': d.execution_rate !== null ? d.execution_rate.toFixed(2) : '-',
      '差异金额（万元）': d.difference !== null ? (d.difference / 10000).toFixed(2) : '-'
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '执行差异分析');
    XLSX.writeFile(wb, `薪酬执行差异分析_${filterYear}.xlsx`);
    toast.success('导出成功');
  };

  const handleExportTrend = () => {
    const exportData = trendData.map(d => ({
      '年度': d.year,
      '总薪酬（万元）': (d.total_salary / 10000).toFixed(2),
      '人均薪酬（万元）': d.avg_salary !== null ? (d.avg_salary / 10000).toFixed(2) : '-',
      '在职人数': d.employee_count
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '薪酬趋势分析');
    XLSX.writeFile(wb, `薪酬趋势分析.xlsx`);
    toast.success('导出成功');
  };

  const handleExportStructure = () => {
    const flattenData: any[] = [];
    
    const flatten = (nodes: SalaryStructureSummary[], level: number = 0) => {
      nodes.forEach(node => {
        flattenData.push({
          '层级': level === 0 ? '集团/公司' : '部门',
          '名称': node.name,
          '实际发放总计（万元）': (node.actual_amount / 10000).toFixed(2),
          '年度预算额（万元）': node.budget_amount !== null ? (node.budget_amount / 10000).toFixed(2) : '-'
        });
        if (node.children) {
          flatten(node.children, level + 1);
        }
      });
    };

    flatten(structureData);

    const ws = XLSX.utils.json_to_sheet(flattenData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '结构化汇总');
    XLSX.writeFile(wb, `薪酬结构化汇总_${filterYear}.xlsx`);
    toast.success('导出成功');
  };

  const toggleNode = (name: string) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(name)) {
      newExpanded.delete(name);
    } else {
      newExpanded.add(name);
    }
    setExpandedNodes(newExpanded);
  };

  const renderStructureNode = (node: SalaryStructureSummary, level: number = 0) => {
    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = expandedNodes.has(node.name);

    return (
      <div key={node.name}>
        <div
          className={`flex items-center gap-2 py-2 px-4 hover:bg-muted/50 cursor-pointer ${
            level > 0 ? 'ml-8' : ''
          }`}
          onClick={() => hasChildren && toggleNode(node.name)}
        >
          {hasChildren ? (
            isExpanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )
          ) : (
            <div className="w-4" />
          )}
          <div className="flex-1 flex justify-between items-center">
            <span className="font-medium">{node.name}</span>
            <div className="flex gap-8 text-sm">
              <span>实际发放: {(node.actual_amount / 10000).toFixed(2)} 万元</span>
              {node.budget_amount !== null && (
                <span>预算: {(node.budget_amount / 10000).toFixed(2)} 万元</span>
              )}
            </div>
          </div>
        </div>
        {hasChildren && isExpanded && (
          <div>
            {node.children!.map(child => renderStructureNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="p-6 space-y-6 bg-gradient-to-br from-background via-background to-muted/20 min-h-screen">
      {/* 页面标题 */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            薪酬报表中心
          </h1>
          <p className="text-sm text-muted-foreground mt-1">全面掌握薪酬数据，助力科学决策</p>
        </div>
      </div>

      {/* 筛选条件 */}
      <Card className="border-none shadow-lg bg-card/50 backdrop-blur">
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <Select value={filterYear} onValueChange={setFilterYear}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="统计年度" />
              </SelectTrigger>
              <SelectContent>
                {years.map(y => (
                  <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Popover open={orgUnitSearchOpen} onOpenChange={setOrgUnitSearchOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={orgUnitSearchOpen}
                  className="w-60 justify-between font-normal"
                  disabled={profile?.role === 'company_hr_staff'}
                >
                  {filterOrgUnit === 'all' 
                    ? '组织单元（全部）' 
                    : availableOrgUnits.find((unit) => unit === filterOrgUnit) || filterOrgUnit}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-60 p-0" align="start">
                <Command>
                  <CommandInput placeholder="搜索组织单元..." />
                  <CommandList>
                    <CommandEmpty>未找到组织单元</CommandEmpty>
                    <CommandGroup>
                      {profile?.role !== 'company_hr_staff' && (
                        <CommandItem
                          value="all"
                          onSelect={() => {
                            setFilterOrgUnit('all');
                            setOrgUnitSearchOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              filterOrgUnit === "all" ? "opacity-100" : "opacity-0"
                            )}
                          />
                          全部组织
                        </CommandItem>
                      )}
                      {profile?.role === 'company_hr_staff' ? (
                        <CommandItem
                          value={profile.company_name || 'unknown'}
                          onSelect={() => {
                            setFilterOrgUnit(profile.company_name || 'unknown');
                            setOrgUnitSearchOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              filterOrgUnit === profile.company_name ? "opacity-100" : "opacity-0"
                            )}
                          />
                          {profile.company_name}
                        </CommandItem>
                      ) : (
                        availableOrgUnits.map((unit) => (
                          <CommandItem
                            key={unit}
                            value={unit}
                            onSelect={() => {
                              setFilterOrgUnit(unit);
                              setOrgUnitSearchOpen(false);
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
                        ))
                      )}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
        </CardContent>
      </Card>

      {/* KPI 指标卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-none shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-primary/10 to-primary/5">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">年度预算总额</p>
                <h3 className="text-2xl font-bold mt-2">{kpis.totalBudget.toFixed(2)}</h3>
                <p className="text-xs text-muted-foreground mt-1">万元</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
                <Target className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-success/10 to-success/5">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">实际发放总额</p>
                <h3 className="text-2xl font-bold mt-2">{kpis.totalActual.toFixed(2)}</h3>
                <p className="text-xs text-muted-foreground mt-1">万元</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-success/20 flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-success" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-info/10 to-info/5">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">平均执行率</p>
                <h3 className="text-2xl font-bold mt-2">{kpis.avgExecutionRate.toFixed(1)}%</h3>
                <p className="text-xs text-muted-foreground mt-1">预算执行情况</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-info/20 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-info" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-warning/10 to-warning/5">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">超预算单位</p>
                <h3 className="text-2xl font-bold mt-2">{kpis.overBudgetCount}</h3>
                <p className="text-xs text-muted-foreground mt-1">需重点关注</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-warning/20 flex items-center justify-center">
                <AlertCircle className="h-6 w-6 text-warning" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 执行差异分析 */}
        <Card className="border-none shadow-lg lg:col-span-1 overflow-hidden bg-card/50 backdrop-blur hover:shadow-xl transition-all duration-300">
          <CardHeader className="bg-primary/5 pb-4 border-b border-primary/10">
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary" />
                执行差异分析
              </CardTitle>
              <Button onClick={handleExportExecution} variant="ghost" size="sm" className="hover:bg-primary/10 text-primary">
                <Download className="w-4 h-4 mr-2" />
                导出
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {loadingExecution ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                <p className="text-sm text-muted-foreground font-medium">加载中...</p>
              </div>
            ) : executionData.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground font-medium italic">暂无数据</div>
            ) : (
              <div className="space-y-6">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={executionData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" />
                    <XAxis dataKey="org_unit" axisLine={false} tickLine={false} fontSize={12} />
                    <YAxis axisLine={false} tickLine={false} fontSize={12} tickFormatter={(value) => `${value / 10000}万`} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', backgroundColor: 'rgba(255, 255, 255, 0.9)', backdropFilter: 'blur(4px)' }}
                      formatter={(value: number) => [`${(value / 10000).toFixed(2)} 万元`, '']}
                    />
                    <Legend verticalAlign="top" height={36} iconType="circle" />
                    <Bar dataKey="budget_amount" name="预算额" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} barSize={20} />
                    <Bar dataKey="actual_amount" name="实际额" fill="hsl(var(--success))" radius={[6, 6, 0, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>

                <div className="border border-primary/10 rounded-xl overflow-hidden shadow-sm bg-background/50">
                  <Table>
                    <TableHeader className="bg-primary/5">
                      <TableRow>
                        <TableHead className="font-bold text-primary">组织单元</TableHead>
                        <TableHead className="text-right font-bold text-primary">预算执行率</TableHead>
                        <TableHead className="text-right font-bold text-primary">差异(万元)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {executionData.map((item) => (
                        <TableRow key={item.org_unit} className="hover:bg-primary/5 transition-colors border-b border-primary/5 last:border-0">
                          <TableCell className="font-semibold text-foreground/80">{item.org_unit}</TableCell>
                          <TableCell className="text-right">
                            <span className={cn(
                              "px-3 py-1 rounded-full text-xs font-bold shadow-sm",
                              getExecutionRateBgColor(item.execution_rate),
                              getExecutionRateColor(item.execution_rate)
                            )}>
                              {item.execution_rate !== null ? `${item.execution_rate.toFixed(1)}%` : '-'}
                            </span>
                          </TableCell>
                          <TableCell className="text-right font-mono font-medium text-foreground/70">
                            {item.difference !== null ? (item.difference / 10000).toFixed(2) : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 薪酬趋势分析 */}
        <Card className="border-none shadow-lg lg:col-span-1 overflow-hidden bg-card/50 backdrop-blur hover:shadow-xl transition-all duration-300">
          <CardHeader className="bg-primary/5 pb-4 border-b border-primary/10">
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                薪酬趋势分析
              </CardTitle>
              <Button onClick={handleExportTrend} variant="ghost" size="sm" className="hover:bg-primary/10 text-primary">
                <Download className="w-4 h-4 mr-2" />
                导出
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {loadingTrend ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                <p className="text-sm text-muted-foreground font-medium">加载中...</p>
              </div>
            ) : trendData.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground font-medium italic">暂无数据</div>
            ) : (
              <div className="space-y-6">
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={trendData}>
                    <defs>
                      <linearGradient id="colorSalary" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.01}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" />
                    <XAxis dataKey="year" axisLine={false} tickLine={false} fontSize={12} />
                    <YAxis axisLine={false} tickLine={false} fontSize={12} tickFormatter={(value) => `${value / 10000}万`} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', backgroundColor: 'rgba(255, 255, 255, 0.9)', backdropFilter: 'blur(4px)' }}
                      formatter={(value: number) => [`${(value / 10000).toFixed(2)} 万元`, '']}
                    />
                    <Legend verticalAlign="top" height={36} iconType="circle" />
                    <Area 
                      type="monotone" 
                      dataKey="total_salary" 
                      name="总薪酬" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={4}
                      fillOpacity={1} 
                      fill="url(#colorSalary)" 
                      animationDuration={1500}
                    />
                  </AreaChart>
                </ResponsiveContainer>

                <div className="border border-primary/10 rounded-xl overflow-hidden shadow-sm bg-background/50">
                  <Table>
                    <TableHeader className="bg-primary/5">
                      <TableRow>
                        <TableHead className="font-bold text-primary">年度</TableHead>
                        <TableHead className="text-right font-bold text-primary">人均薪酬(万)</TableHead>
                        <TableHead className="text-right font-bold text-primary">人数</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {trendData.map((item) => (
                        <TableRow key={item.year} className="hover:bg-primary/5 transition-colors border-b border-primary/5 last:border-0">
                          <TableCell className="font-semibold text-foreground/80">{item.year}年</TableCell>
                          <TableCell className="text-right font-mono font-medium text-foreground/70">
                            {item.avg_salary !== null ? (item.avg_salary / 10000).toFixed(2) : '-'}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5 font-medium text-foreground/70">
                              <Users className="h-4 w-4 text-primary/60" />
                              {item.employee_count}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 结构化汇总 */}
      <Card className="border-none shadow-lg overflow-hidden bg-card/50 backdrop-blur hover:shadow-xl transition-all duration-300">
        <CardHeader className="bg-primary/5 pb-4 border-b border-primary/10">
          <div className="flex justify-between items-center">
            <CardTitle className="text-lg flex items-center gap-2 text-primary font-bold">
              <BarChart3 className="w-5 h-5" />
              薪酬结构化汇总
            </CardTitle>
            <Button onClick={handleExportStructure} variant="ghost" size="sm" className="hover:bg-primary/10 text-primary">
              <Download className="w-4 h-4 mr-2" />
              导出
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loadingStructure ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
              <p className="text-sm text-muted-foreground font-medium">加载中...</p>
            </div>
          ) : structureData.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground font-medium italic">暂无数据</div>
          ) : (
            <div className="divide-y divide-primary/5 bg-background/30">
              {structureData.map(node => renderStructureNode(node))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
