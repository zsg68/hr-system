import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Users, 
  TrendingUp, 
  UserPlus, 
  UserMinus, 
  BarChart3, 
  Gauge,
  Building2,
  ChevronRight,
  Phone,
  Briefcase,
  ArrowLeft,
  PieChart as PieChartIcon,
  DollarSign,
  Activity,
  Layers,
  Loader2
} from 'lucide-react';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboardAPI } from '@/db/api';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';

const COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
  'hsl(var(--primary))',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6'
];

const DASHBOARD_PERSIST_KEY = 'hr_dashboard_data_v1';

const ChartSkeleton = () => (
  <div className="w-full h-full flex flex-col gap-2 p-4">
    <Skeleton className="h-6 w-1/3 bg-muted" />
    <Skeleton className="flex-1 w-full bg-muted" />
  </div>
);

const renderSkeleton = () => (
  <div className="space-y-4">
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <Skeleton key={i} className="h-32 w-full rounded-xl bg-muted" />
      ))}
    </div>
    <Skeleton className="h-[400px] w-full rounded-xl bg-muted" />
    <div className="grid gap-6 md:grid-cols-2">
      <Skeleton className="h-[300px] w-full rounded-xl bg-muted" />
      <Skeleton className="h-[300px] w-full rounded-xl bg-muted" />
    </div>
  </div>
);

export default function DashboardPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  
  // 初始从本地缓存尝试恢复
  const [initialCache] = useState(() => {
    try {
      const cached = localStorage.getItem(DASHBOARD_PERSIST_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch (e) {
      return null;
    }
  });

  const [statsData, setStatsData] = useState<any[]>(initialCache?.statsData || []);
  const [deptData, setDeptData] = useState<any[]>(initialCache?.deptData || []);
  const [levelStats, setLevelStats] = useState<any>(initialCache?.levelStats || null);
  const [orgStructure, setOrgStructure] = useState<any[]>(initialCache?.orgStructure || []);
  
  const [changeAnalysis, setChangeAnalysis] = useState<any>(initialCache?.changeAnalysis || null);
  const [salaryAnalysis, setSalaryAnalysis] = useState<any>(initialCache?.salaryAnalysis || null);
  const [talentStats, setTalentStats] = useState<any>(initialCache?.talentStats || null);

  const [loading, setLoading] = useState(!initialCache);
  const [drillLoading, setDrillLoading] = useState(false);
  
  // 各模块独立加载状态 - 如果有缓存则初始不显示 loading
  const [loadingStates, setLoadingStates] = useState({
    org: !initialCache,
    stats: !initialCache,
    dept: !initialCache,
    level: !initialCache,
    change: !initialCache,
    salary: !initialCache,
    talent: !initialCache
  });

  // 组织架构下钻状态
  const [drillPath, setDrillPath] = useState<any[]>([]);
  const [currentView, setCurrentView] = useState<any>(initialCache ? { type: 'root', data: initialCache.orgStructure } : null);

  useEffect(() => {
    async function fetchAllData() {
      try {
        const data = await dashboardAPI.getAllData();
        
        // 1. 组织架构
        const orgData = (data.org_summary || []).map((item: any) => ({
          ...item,
          id: `company-${item.name}`,
          type: 'company'
        }));
        setOrgStructure(orgData);
        // 只有当路径为空时才更新当前视图
        setDrillPath(prev => {
          if (prev.length === 0) {
            setCurrentView({ type: 'root', data: orgData });
          }
          return prev;
        });

        // 2. 趋势数据
        const monthlyStats = data.monthly_stats || [];
        setStatsData(monthlyStats);

        // 3. 部门统计
        const deptStatsRaw = data.dept_stats || [];
        const companyStats: Record<string, any> = {};
        deptStatsRaw.forEach((d: any) => {
          if (!companyStats[d.company]) {
            companyStats[d.company] = { name: d.company, total: 0, active: 0 };
          }
          companyStats[d.company].total += d.total;
          companyStats[d.company].active += d.active;
        });
        const processedDeptData = Object.values(companyStats);
        setDeptData(processedDeptData);

        // 4. 职级统计
        const processedLevelStats = {
          proportionData: data.level_stats?.proportion || [],
          companyData: data.level_stats?.structure || []
        };
        setLevelStats(processedLevelStats);

        // 5. 人才结构
        const processedTalentStats = data.talent_stats || { levels: [], titles: [], categories: [] };
        setTalentStats(processedTalentStats);

        // 6. 薪酬分析
        const processedSalaryAnalysis = data.salary_analysis;
        setSalaryAnalysis(processedSalaryAnalysis);

        // 7. 异动分析 (前端再做一次处理，后端目前只返回 raw_changes)
        const rawChanges = data.change_analysis?.raw_changes || [];
        const months = Array.from({ length: 12 }, (_, i) => ({
          month: `${i + 1}月`,
          entry: 0,
          departure: 0,
          retirement: 0,
          promotion: 0,
          transfer: 0,
          reemployment: 0,
          other: 0
        }));
        const quarters = Array.from({ length: 4 }, (_, i) => ({
          quarter: `Q${i + 1}`,
          entry: 0,
          departure: 0,
          retirement: 0,
          promotion: 0,
          transfer: 0,
          reemployment: 0,
          other: 0
        }));

        rawChanges.forEach((pc: any) => {
          if (!pc.effective_date) return;
          const date = new Date(pc.effective_date);
          const mIdx = date.getMonth();
          const qIdx = Math.floor(mIdx / 3);
          const type = pc.change_type;
          const targetM = months[mIdx];
          const targetQ = quarters[qIdx];

          if (type === '入职') { targetM.entry++; targetQ.entry++; }
          else if (type === '离职') { targetM.departure++; targetQ.departure++; }
          else if (type === '退休') { targetM.retirement++; targetQ.retirement++; }
          else if (type === '晋升' || type === '提拔') { targetM.promotion++; targetQ.promotion++; }
          else if (type === '调动' || type === '内部调动' || type === '平调' || type === '调岗') { targetM.transfer++; targetQ.transfer++; }
          else if (type === '返聘') { targetM.reemployment++; targetQ.reemployment++; }
          else { targetM.other++; targetQ.other++; }
        });
        const processedChangeAnalysis = { months, quarters };
        setChangeAnalysis(processedChangeAnalysis);

        // 批量设置 loading 结束
        setLoadingStates({
          org: false,
          stats: false,
          dept: false,
          level: false,
          change: false,
          salary: false,
          talent: false
        });
        setLoading(false);

        // 更新持久化缓存
        localStorage.setItem(DASHBOARD_PERSIST_KEY, JSON.stringify({
          statsData: monthlyStats,
          deptData: processedDeptData,
          levelStats: processedLevelStats,
          orgStructure: orgData,
          changeAnalysis: processedChangeAnalysis,
          salaryAnalysis: processedSalaryAnalysis,
          talentStats: processedTalentStats,
          updatedAt: new Date().toISOString()
        }));

      } catch (error) {
        console.error('获取工作台数据失败:', error);
        toast.error('获取实时数据失败，正在展示最后一次缓存的数据');
        setLoading(false);
        // 即使失败也关闭加载状态，显示旧数据或空白
        setLoadingStates({
          org: false,
          stats: false,
          dept: false,
          level: false,
          change: false,
          salary: false,
          talent: false
        });
      }
    }

    fetchAllData();
  }, []); // 移除 drillPath.length 依赖

  const handleDrillDown = useCallback(async (item: any) => {
    if (item.type === 'company') {
      setDrillLoading(true);
      try {
        const depts = await dashboardAPI.getCompanyDeptSummary(item.name);
        setDrillPath(prev => [...prev, { name: item.name, type: 'company' }]);
        setCurrentView({ type: 'company', data: depts });
      } catch (error) {
        toast.error('获取部门数据失败');
      } finally {
        setDrillLoading(false);
      }
    } else if (item.type === 'department') {
      setDrillLoading(true);
      try {
        const companyName = drillPath[drillPath.length - 1].name;
        const members = await dashboardAPI.getDeptMembers(companyName, item.name);
        setDrillPath(prev => [...prev, { name: item.name, type: 'department' }]);
        setCurrentView({ type: 'department', data: members });
      } catch (error) {
        toast.error('获取成员数据失败');
      } finally {
        setDrillLoading(false);
      }
    } else if (item.type === 'person') {
      navigate(`/persons/${item.id}`);
    }
  }, [drillPath, navigate]);

  const handleDrillUp = useCallback(async () => {
    if (drillPath.length === 0) return;
    
    const newPath = [...drillPath];
    newPath.pop();
    setDrillPath(newPath);

    if (newPath.length === 0) {
      setCurrentView({ type: 'root', data: orgStructure });
    } else if (newPath.length === 1) {
      setDrillLoading(true);
      try {
        const depts = await dashboardAPI.getCompanyDeptSummary(newPath[0].name);
        setCurrentView({ type: 'company', data: depts });
      } catch (error) {
        toast.error('返回上级失败');
      } finally {
        setDrillLoading(false);
      }
    }
  }, [drillPath, orgStructure]);

  if (loading) {
    return (
      <div className="w-full max-w-[1920px] mx-auto p-8 px-2 md:px-4">
        {renderSkeleton()}
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1920px] mx-auto space-y-8 px-2 md:px-4">
      {/* 页面标题 */}
      <div className="flex items-center gap-3">
        <div className="p-2 bg-primary/10 rounded-lg">
          <Gauge className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">决策驾驶舱</h1>
          <p className="text-sm text-muted-foreground">系统核心数据概览与组织架构分析</p>
        </div>
      </div>

      {/* 组织架构分析模块 */}
      <Card className="card-gradient-border border-none">
        <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Building2 className="h-5 w-5 text-primary" />
                组织架构分析
              </CardTitle>
              <CardDescription className="mt-1">
                点击任意节点下钻查看详细信息，最终可查看人员详情
              </CardDescription>
            </div>
            {drillPath.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleDrillUp}>
                <ArrowLeft className="h-4 w-4 mr-1" />
                返回上级
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {/* 面包屑导航 */}
          {drillPath.length > 0 && (
            <div className="flex items-center gap-2 mb-4 text-sm text-muted-foreground">
              <span className="cursor-pointer hover:text-primary" onClick={() => {
                setDrillPath([]);
                setCurrentView({ type: 'root', data: orgStructure });
              }}>
                集团总览
              </span>
              {drillPath.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <ChevronRight className="h-4 w-4" />
                  <span className={idx === drillPath.length - 1 ? 'text-foreground font-medium' : 'cursor-pointer hover:text-primary'}>
                    {item.name}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* 组织架构可视化 */}
          <ScrollArea className="h-[500px]">
            {drillLoading ? (
              <div className="flex flex-col items-center justify-center h-full space-y-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">正在加载数据...</p>
              </div>
            ) : (
              <>
                {currentView?.type === 'root' && (
                  <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-5">
                    {currentView.data.map((company: any, idx: number) => (
                      <Card 
                        key={company.id} 
                        className="cursor-pointer hover:shadow-lg transition-all border-l-4 group"
                        style={{ borderLeftColor: COLORS[idx % COLORS.length] }}
                        onClick={() => handleDrillDown(company)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1 min-w-0">
                              <h3 className="font-bold text-sm mb-0.5 group-hover:text-primary transition-colors truncate" title={company.name}>{company.name}</h3>
                              <p className="text-[10px] text-muted-foreground">
                                在职人数汇总
                              </p>
                            </div>
                            <div className="p-2 rounded-lg bg-primary/10 shrink-0">
                              <Building2 className="h-4 w-4 text-primary" />
                            </div>
                          </div>
                          <div className="flex items-center justify-between pt-2 border-t">
                            <div>
                              <p className="text-[10px] text-muted-foreground mb-0.5">在职人数</p>
                              <p className="text-lg font-bold">{company.count}</p>
                            </div>
                            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}

                {currentView?.type === 'company' && (
                  <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-5">
                    {currentView.data.map((dept: any, idx: number) => (
                      <Card 
                        key={dept.id} 
                        className="cursor-pointer hover:shadow-lg transition-all border-l-4 group"
                        style={{ borderLeftColor: COLORS[idx % COLORS.length] }}
                        onClick={() => handleDrillDown(dept)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1 min-w-0">
                              <h3 className="font-bold text-sm mb-0.5 group-hover:text-primary transition-colors truncate" title={dept.name}>{dept.name}</h3>
                              <p className="text-[10px] text-muted-foreground">
                                部门成员汇总
                              </p>
                            </div>
                            <div className="p-2 rounded-lg bg-primary/10 shrink-0">
                              <Users className="h-4 w-4 text-primary" />
                            </div>
                          </div>
                          <div className="flex items-center justify-between pt-2 border-t">
                            <div>
                              <p className="text-[10px] text-muted-foreground mb-0.5">在职人数</p>
                              <p className="text-lg font-bold">{dept.count}</p>
                            </div>
                            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}

                {currentView?.type === 'department' && (
                  <div className="space-y-3">
                    {currentView.data.map((person: any) => (
                      <Card 
                        key={person.id} 
                        className="cursor-pointer hover:shadow-md transition-all group"
                        onClick={() => handleDrillDown(person)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4 flex-1">
                              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg shrink-0">
                                {person.name?.charAt(0) || 'U'}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <h3 className="font-bold group-hover:text-primary transition-colors">{person.name}</h3>
                                  <Badge variant={person.status === '在职' ? 'default' : 'secondary'} className="text-xs">
                                    {person.status}
                                  </Badge>
                                </div>
                                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                  <div className="flex items-center gap-1">
                                    <Briefcase className="h-3.5 w-3.5" />
                                    <span>{person.title || '未设置'}</span>
                                  </div>
                                  {person.phone && (
                                    <div className="flex items-center gap-1">
                                      <Phone className="h-3.5 w-3.5" />
                                      <span>{person.phone}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* 数据分析图表 - 使用 Tabs 分类展示 */}
      <Tabs defaultValue="personnel" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid">
          <TabsTrigger value="personnel" className="gap-2">
            <Activity className="h-4 w-4" />
            人事异动分析
          </TabsTrigger>
          <TabsTrigger value="salary" className="gap-2">
            <DollarSign className="h-4 w-4" />
            薪酬决算分析
          </TabsTrigger>
          <TabsTrigger value="talent" className="gap-2">
            <Layers className="h-4 w-4" />
            人才结构统计
          </TabsTrigger>
        </TabsList>

        {/* 人事异动分析 */}
        <TabsContent value="personnel" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  月度人事异动趋势
                </CardTitle>
                <CardDescription>展示入职、离职、退休、晋升、调岗、返聘的月度变化</CardDescription>
              </CardHeader>
              <CardContent className="h-[350px] pt-4">
                {loadingStates.change ? (
                  <ChartSkeleton />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={changeAnalysis?.months || []}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          borderColor: 'hsl(var(--border))',
                          borderRadius: '8px',
                          fontSize: '12px'
                        }}
                      />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                      <Line type="monotone" dataKey="entry" name="入职" stroke="hsl(var(--chart-1))" strokeWidth={2} isAnimationActive={false} />
                      <Line type="monotone" dataKey="departure" name="离职" stroke="hsl(var(--chart-2))" strokeWidth={2} isAnimationActive={false} />
                      <Line type="monotone" dataKey="retirement" name="退休" stroke="hsl(var(--chart-3))" strokeWidth={2} isAnimationActive={false} />
                      <Line type="monotone" dataKey="promotion" name="晋升" stroke="hsl(var(--chart-4))" strokeWidth={2} isAnimationActive={false} />
                      <Line type="monotone" dataKey="transfer" name="调岗" stroke="hsl(var(--chart-5))" strokeWidth={2} isAnimationActive={false} />
                      <Line type="monotone" dataKey="reemployment" name="返聘" stroke="#10b981" strokeWidth={2} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  季度人事异动汇总
                </CardTitle>
                <CardDescription>按季度统计各类人事异动的总量</CardDescription>
              </CardHeader>
              <CardContent className="h-[350px] pt-4">
                {loadingStates.change ? (
                  <ChartSkeleton />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={changeAnalysis?.quarters || []}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="quarter" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          borderColor: 'hsl(var(--border))',
                          borderRadius: '8px',
                          fontSize: '12px'
                        }}
                      />
                      <Legend iconType="rect" wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="entry" name="入职" fill="hsl(var(--chart-1))" isAnimationActive={false} />
                      <Bar dataKey="departure" name="离职" fill="hsl(var(--chart-2))" isAnimationActive={false} />
                      <Bar dataKey="promotion" name="晋升" fill="hsl(var(--chart-4))" isAnimationActive={false} />
                      <Bar dataKey="transfer" name="调岗" fill="hsl(var(--chart-5))" isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* 薪酬决算分析 */}
        <TabsContent value="salary" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <DollarSign className="h-5 w-5 text-primary" />
                  年度在岗月份数分布
                </CardTitle>
                <CardDescription>
                  统计员工在本年度的在岗月份数，用于薪酬决算
                </CardDescription>
              </CardHeader>
              <CardContent className="h-[350px] pt-4">
                {loadingStates.salary ? (
                  <ChartSkeleton />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={salaryAnalysis?.monthDistribution || []}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="months" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                        label={{ value: '在岗月份数', position: 'insideBottom', offset: -5, fontSize: 12 }}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                        label={{ value: '人数', angle: -90, position: 'insideLeft', fontSize: 12 }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          borderColor: 'hsl(var(--border))',
                          borderRadius: '8px',
                          fontSize: '12px'
                        }}
                        formatter={(value: any, name: string) => {
                          if (name === 'count') return [value, '人数'];
                          return [value, name];
                        }}
                      />
                      <Bar dataKey="count" name="人数" fill="hsl(var(--primary))" isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Activity className="h-5 w-5 text-primary" />
                  薪酬决算概览
                </CardTitle>
                <CardDescription>年度薪酬决算关键指标</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {loadingStates.salary ? (
                  <div className="space-y-4">
                    <Skeleton className="h-24 w-full bg-muted" />
                    <Skeleton className="h-24 w-full bg-muted" />
                    <Skeleton className="h-24 w-full bg-muted" />
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between p-4 rounded-lg bg-primary/5 border border-primary/10">
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">统计总人数</p>
                        <p className="text-3xl font-bold text-primary">{salaryAnalysis?.totalEmployees || 0}</p>
                      </div>
                      <Users className="h-12 w-12 text-primary/30" />
                    </div>
                    <div className="flex items-center justify-between p-4 rounded-lg bg-green-50 border border-green-200">
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">平均在岗月份</p>
                        <p className="text-3xl font-bold text-green-600">{salaryAnalysis?.averageMonths || 0}</p>
                      </div>
                      <BarChart3 className="h-12 w-12 text-green-600/30" />
                    </div>
                    <div className="p-4 rounded-lg bg-muted/30 border">
                      <p className="text-xs text-muted-foreground mb-2">说明</p>
                      <p className="text-sm leading-relaxed">
                        在岗月份数用于年度薪酬决算，统计每位员工在本年度实际在岗的月份数。
                        满12个月表示全年在岗，少于12个月表示年中入职或离职。
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* 人才结构统计 */}
        <TabsContent value="talent" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <PieChartIcon className="h-5 w-5 text-primary" />
                  职务层级分布
                </CardTitle>
                <CardDescription>按职务层级统计在职人员</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px] pt-4">
                {loadingStates.talent ? (
                  <ChartSkeleton />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={talentStats?.levels || []}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                        isAnimationActive={false}
                      >
                        {(talentStats?.levels || []).map((_: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <PieChartIcon className="h-5 w-5 text-primary" />
                  职称结构分布
                </CardTitle>
                <CardDescription>按专业技术职称统计</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px] pt-4">
                {loadingStates.talent ? (
                  <ChartSkeleton />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={talentStats?.titles || []}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                        isAnimationActive={false}
                      >
                        {(talentStats?.titles || []).map((_: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <PieChartIcon className="h-5 w-5 text-primary" />
                  岗位类别分布
                </CardTitle>
                <CardDescription>按岗位类别统计在职人员</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px] pt-4">
                {loadingStates.talent ? (
                  <ChartSkeleton />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={talentStats?.categories || []}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                        isAnimationActive={false}
                      >
                        {(talentStats?.categories || []).map((_: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* 原有的数据分析图表 */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-5 w-5 text-primary" />
              本年度岗位变动趋势
            </CardTitle>
            <CardDescription>展示晋升、平调、降职和轮岗的月度人数变动</CardDescription>
          </CardHeader>
          <CardContent 
            className="h-[300px] pt-4 cursor-pointer hover:bg-muted/30 transition-colors"
            onClick={() => navigate('/personnel-changes')}
          >
            {loadingStates.stats ? (
              <ChartSkeleton />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={statsData}>
                <defs>
                  <linearGradient id="colorPromotion" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorTransfer" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    borderColor: 'hsl(var(--border))',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: 'hsl(var(--foreground))'
                  }}
                  itemStyle={{ fontSize: '12px' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                <Area 
                  type="monotone" 
                  dataKey="promotion" 
                  name="晋升" 
                  stroke="hsl(var(--chart-1))" 
                  fillOpacity={1} 
                  fill="url(#colorPromotion)" 
                  isAnimationActive={false}
                />
                <Area 
                  type="monotone" 
                  dataKey="transfer" 
                  name="平调" 
                  stroke="hsl(var(--chart-2))" 
                  fillOpacity={1} 
                  fill="url(#colorTransfer)" 
                  isAnimationActive={false}
                />
                <Area 
                  type="monotone" 
                  dataKey="rotation" 
                  name="轮岗" 
                  stroke="hsl(var(--chart-3))" 
                  fillOpacity={0} 
                  strokeWidth={2}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <div className="flex gap-1">
                <UserPlus className="h-5 w-5 text-info" />
                <UserMinus className="h-5 w-5 text-destructive" />
              </div>
              本年度入职/离职统计
            </CardTitle>
            <CardDescription>对比分析本月度员工流入与流出情况</CardDescription>
          </CardHeader>
          <CardContent 
            className="h-[300px] pt-4 cursor-pointer hover:bg-muted/30 transition-colors"
            onClick={() => navigate('/personnel-changes')}
          >
            {loadingStates.stats ? (
              <ChartSkeleton />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statsData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip 
                    cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: 'hsl(var(--foreground))'
                    }}
                    itemStyle={{ fontSize: '12px' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="entry" name="入职" fill="hsl(var(--chart-4))" radius={[4, 4, 0, 0]} barSize={20} isAnimationActive={false} />
                  <Bar dataKey="departure" name="离职" fill="hsl(var(--chart-5))" radius={[4, 4, 0, 0]} barSize={20} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">全员职级分布比例</CardTitle>
            <CardDescription>在职人员职级分布情况</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px] p-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={levelStats?.proportionData || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  isAnimationActive={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  onClick={(data) => {
                    if (data && data.name) {
                      navigate(`/persons?current_level=${data.name}&person_status=在职`);
                    }
                  }}
                >
                  {levelStats?.proportionData?.map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    borderColor: 'hsl(var(--border))',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }} 
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm font-semibold">重点子公司职级结构对比</CardTitle>
            <CardDescription>不同公司间中高级管理岗位的构成比例对比</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px] p-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={levelStats?.structureData || []}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                onClick={(data) => {
                  if (data && data.activeLabel) {
                    navigate(`/persons?company_name=${data.activeLabel}&person_status=在职`);
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip 
                  cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    borderColor: 'hsl(var(--border))',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }} 
                />
                <Legend iconType="rect" wrapperStyle={{ fontSize: '11px' }} />
                {levelStats?.allLevels?.map((level: string, index: number) => (
                  <Bar 
                    key={level} 
                    dataKey={level} 
                    stackId="a" 
                    fill={COLORS[index % COLORS.length]} 
                    radius={index === (levelStats?.allLevels?.length || 0) - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                    barSize={30}
                    isAnimationActive={false}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="h-5 w-5 text-indigo-500" />
            子公司人员流动对比
          </CardTitle>
          <CardDescription>展示本年度各子公司的入职、离职及当前在职人数对比</CardDescription>
        </CardHeader>
        <CardContent className="h-[400px] pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart 
              data={deptData} 
              layout="vertical" 
              margin={{ left: 40, right: 20 }}
              onClick={(data) => {
                if (data && data.activeLabel) {
                  navigate(`/persons?company_name=${data.activeLabel}&person_status=在职`);
                }
              }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="hsl(var(--border))" />
              <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis 
                type="category" 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} 
                width={120}
              />
              <Tooltip 
                cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))', 
                  borderColor: 'hsl(var(--border))',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: 'hsl(var(--foreground))'
                }}
                itemStyle={{ fontSize: '12px' }}
              />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="active" name="在职人数" fill="hsl(var(--chart-1))" radius={[0, 4, 4, 0]} barSize={12} isAnimationActive={false} />
              <Bar dataKey="entry" name="本年入职" fill="hsl(var(--chart-4))" radius={[0, 4, 4, 0]} barSize={12} isAnimationActive={false} />
              <Bar dataKey="departure" name="本年离职" fill="hsl(var(--chart-5))" radius={[0, 4, 4, 0]} barSize={12} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
