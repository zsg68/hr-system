import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Users, 
  FileText, 
  CheckSquare, 
  Briefcase, 
  TrendingUp, 
  UserPlus, 
  UserMinus,
  BarChart3,
  PlusCircle,
  CalendarDays,
  Database,
  Search,
  TriangleAlert as AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  ClipboardList,
  MessageSquare,
  LayoutDashboard,
  Settings,
  Bell,
  RefreshCw,
  Gauge,
  ShieldCheck,
  Award,
  History
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboardAPI, getRetirementSummary, getOperationLogs } from '@/db/api';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';

export default function HomePage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [workbenchSummary, setWorkbenchSummary] = useState<any>(null);
  const [retirementStats, setRetirementStats] = useState<{level1: number, level2: number, level3: number} | null>(null);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAllData = async () => {
    try {
      const [summary, retireData, logsData] = await Promise.all([
        dashboardAPI.getWorkbenchSummary(),
        getRetirementSummary(),
        getOperationLogs({ page: 1, page_size: 5 })
      ]);
      setWorkbenchSummary(summary);
      setRetirementStats(retireData);
      setRecentLogs(logsData.data);
    } catch (error) {
      console.error('获取统计数据失败:', error);
      toast.error('获取统计数据失败');
    }
  };

  useEffect(() => {
    async function init() {
      setLoading(true);
      await fetchAllData();
      setLoading(false);
    }
    init();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAllData();
    setRefreshing(false);
    toast.success('数据已更新');
  };

  const stats = [
    {
      title: '在职总人数',
      value: workbenchSummary?.activeCount || '0',
      icon: <Users className="h-5 w-5" />,
      description: '集团全口径在职员工',
      path: '/persons?person_status=在职',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-l-blue-500'
    },
    {
      title: '单位数量',
      value: workbenchSummary?.unitCount || '0',
      icon: <Briefcase className="h-5 w-5" />,
      description: '组织架构中单位总数量',
      path: '/staffing',
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
      borderColor: 'border-l-indigo-500'
    },
    {
      title: '党员人数',
      value: workbenchSummary?.partyMemberCount || '0',
      icon: <ShieldCheck className="h-5 w-5" />,
      description: '在职并政治面貌为中共党员',
      path: '/reports/common-roster?type=party_members',
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      borderColor: 'border-l-amber-500'
    },
    {
      title: '集团中层人数',
      value: workbenchSummary?.middleManagementCount || '0',
      icon: <Award className="h-5 w-5" />,
      description: '集团中层正职和副职总人数',
      path: '/reports/common-roster?type=middle_management',
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      borderColor: 'border-l-orange-500'
    }
  ];

  const quickActions = [
    { group: '人员管理', items: [
      { label: '新增人员', icon: <PlusCircle className="h-5 w-5" />, path: '/persons/new', color: 'text-blue-600' },
      { label: '档案查询', icon: <Search className="h-5 w-5" />, path: '/persons', color: 'text-blue-600' },
      { label: '人员异动', icon: <TrendingUp className="h-5 w-5" />, path: '/personnel-changes', color: 'text-blue-600' },
    ]},
    { group: '统计分析', items: [
      { label: '报表中心', icon: <FileText className="h-5 w-5" />, path: '/export', color: 'text-purple-600' },
      { label: '薪酬分析', icon: <BarChart3 className="h-5 w-5" />, path: '/salary-report', color: 'text-purple-600' },
      { label: '数据大屏', icon: <Gauge className="h-5 w-5" />, path: '/dashboard', color: 'text-purple-600' },
    ]},
    { group: '综合办公', items: [
      { label: '会议管理', icon: <CalendarDays className="h-5 w-5" />, path: '/meetings', color: 'text-green-600' },
      { label: '知识库', icon: <Database className="h-5 w-5" />, path: '/knowledge', color: 'text-green-600' },
    ]},
    { group: '系统维护', items: [
      { label: '预警配置', icon: <AlertTriangle className="h-5 w-5" />, path: '/retirement/alerts', color: 'text-gray-600' },
      { label: '系统设置', icon: <Settings className="h-5 w-5" />, path: '/system', color: 'text-gray-600' },
    ]}
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const quotaProgress = workbenchSummary?.totalQuota > 0 
    ? (workbenchSummary.activeCount / workbenchSummary.totalQuota) * 100 
    : 0;

  return (
    <div className="w-full max-w-[1920px] mx-auto space-y-8 pb-10 px-2 md:px-4">
      {/* 头部欢迎区域 */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-primary/5 p-6 md:p-8 rounded-2xl border border-primary/10 relative">
        <Button 
          variant="ghost" 
          size="icon" 
          className="absolute top-4 right-4 text-muted-foreground hover:text-primary transition-colors"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
        </Button>
        <div className="flex items-center gap-6">
          <div className="h-20 w-20 rounded-2xl bg-primary flex items-center justify-center text-primary-foreground text-3xl font-bold shadow-lg shadow-primary/20">
            {profile?.full_name?.charAt(0) || 'U'}
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              早安，{profile?.full_name}
            </h1>
            <p className="text-muted-foreground mt-2 flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-green-500"></span>
              浦江城投集团人事管理系统 · 欢迎回来
            </p>
          </div>
        </div>
        <div className="flex items-center gap-6 text-right md:border-l pl-6 border-primary/20">
          <div>
            <p className="text-xl font-semibold">{new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}</p>
            <p className="text-sm text-muted-foreground font-medium">{new Date().toLocaleDateString('zh-CN', { weekday: 'long' })}</p>
          </div>
          <div className="h-12 w-[1px] bg-primary/10 hidden md:block"></div>
          <div className="hidden lg:block">
            <p className="text-xs text-muted-foreground mb-1 font-medium">系统状态</p>
            <Badge variant="outline" className="bg-white text-green-600 border-green-200 gap-1 px-2 py-1">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
              运行正常
            </Badge>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* 左侧主要工作区 */}
        <div className="lg:col-span-9 space-y-8">
          {/* 核心指标概览 */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <LayoutDashboard className="h-5 w-5 text-primary" />
                工作日常概览
              </h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat, index) => (
                <div 
                  key={index} 
                  className="card-stat cursor-pointer group"
                  onClick={() => navigate(stat.path)}
                >
                  <div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl ${stat.borderColor.replace('border-l-', 'bg-')}`}></div>
                  <div className="p-5 pl-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-xs font-medium text-muted-foreground mb-2 tracking-wide">{stat.title}</p>
                        <div className="text-3xl font-bold tracking-tight bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
                          {stat.value}
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">{stat.description}</p>
                      </div>
                      <div className={`p-3 rounded-xl ${stat.bgColor} ${stat.color} group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
                        {stat.icon}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 业务快捷入口 */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <PlusCircle className="h-5 w-5 text-primary" />
                业务快捷入口
              </h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {quickActions.map((group, groupIdx) => (
                <div key={groupIdx} className="card-gradient-border">
                  <div className="px-5 py-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-transparent">
                    <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{group.group}</h3>
                  </div>
                  <div className="p-4">
                    <div className="grid grid-cols-3 gap-3">
                      {group.items.map((item, itemIdx) => (
                        <button
                          key={itemIdx}
                          onClick={() => navigate(item.path)}
                          className="flex flex-col items-center justify-center gap-2 p-3 rounded-xl bg-white/50 hover:bg-white hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group"
                        >
                          <div className={`p-2.5 rounded-xl bg-white shadow-sm ${item.color} group-hover:scale-110 group-hover:rotate-3 transition-all duration-200`}>
                            {item.icon}
                          </div>
                          <span className="text-xs font-medium text-slate-700">{item.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 年度及核心概览 */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <History className="h-5 w-5 text-primary" />
                年度进出及变动看板
              </h2>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <Card className="relative overflow-hidden group border-l-4 border-l-green-500">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <UserPlus className="h-20 w-20 text-green-600" />
                </div>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="h-14 w-14 rounded-2xl bg-green-50 flex items-center justify-center">
                        <ArrowUpRight className="h-8 w-8 text-green-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">今年累计入职</p>
                        <div className="text-3xl font-bold text-green-600 flex items-baseline gap-1">
                          {workbenchSummary?.yearlyInCount || 0}
                          <span className="text-sm font-normal text-muted-foreground">人</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground mb-1">本月新增</p>
                      <Badge className="bg-green-100 text-green-700 hover:bg-green-200 border-none">
                        +{workbenchSummary?.newPersonCount || 0}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="relative overflow-hidden group border-l-4 border-l-red-500">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <UserMinus className="h-20 w-20 text-red-600" />
                </div>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="h-14 w-14 rounded-2xl bg-red-50 flex items-center justify-center">
                        <ArrowDownRight className="h-8 w-8 text-red-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">今年累计离职</p>
                        <div className="text-3xl font-bold text-red-600 flex items-baseline gap-1">
                          {workbenchSummary?.yearlyOutCount || 0}
                          <span className="text-sm font-normal text-muted-foreground">人</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground mb-1">本月减少</p>
                      <Badge className="bg-red-100 text-red-700 hover:bg-red-200 border-none">
                        -{workbenchSummary?.dimissionCount || 0}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>
        </div>

        {/* 右侧辅助信息区 */}
        <div className="lg:col-span-3 space-y-8">
          {/* 编制进度 */}
          <Card className="border-primary/10 bg-primary/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold flex items-center justify-between">
                <span>编制占位进度</span>
                <span className="text-primary">{quotaProgress.toFixed(1)}%</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Progress value={quotaProgress} className="h-3 mb-3" />
              <div className="flex justify-between text-xs text-muted-foreground font-medium">
                <span>在职 {workbenchSummary?.activeCount}</span>
                <span>定编 {workbenchSummary?.totalQuota}</span>
              </div>
            </CardContent>
          </Card>

          {/* 待办提醒 */}
          <Card className="shadow-none border">
            <CardHeader className="py-4 bg-muted/30">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-primary" />
                待办事项与提醒
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y">
                {workbenchSummary?.pendingApprovalCount > 0 && (
                  <div className="p-4 hover:bg-muted/50 transition-colors flex items-start gap-3 group cursor-pointer" onClick={() => navigate('/personnel-changes?approval_status=待审批')}>
                    <div className="h-10 w-10 shrink-0 rounded-full bg-orange-100 flex items-center justify-center text-orange-600">
                      <CheckSquare className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold group-hover:text-primary transition-colors">人员异动待审批</p>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                        您有 {workbenchSummary.pendingApprovalCount} 项人事异动单需要尽快审核处理。
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                )}
                {retirementStats && (retirementStats.level1 + retirementStats.level2) > 0 && (
                  <div className="p-4 hover:bg-muted/50 transition-colors flex items-start gap-3 group cursor-pointer" onClick={() => navigate('/retirement/alerts')}>
                    <div className="h-10 w-10 shrink-0 rounded-full bg-red-100 flex items-center justify-center text-red-600 font-bold text-lg">
                      !
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold group-hover:text-destructive transition-colors text-destructive">退休预警提示</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        有 {retirementStats.level1 + retirementStats.level2} 人处于退休预警期，请提前做好交接安排。
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                )}
                {workbenchSummary?.pendingApprovalCount === 0 && (!retirementStats || (retirementStats.level1 + retirementStats.level2) === 0) && (
                  <div className="p-10 text-center flex flex-col items-center gap-3">
                    <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                      <MessageSquare className="h-6 w-6" />
                    </div>
                    <p className="text-xs text-muted-foreground italic">暂无紧急待办事项</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* 最近操作日志 */}
          <Card className="shadow-none border">
            <CardHeader className="py-4 bg-muted/30">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Database className="h-4 w-4 text-primary" />
                最近操作记录
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y">
                {recentLogs.length > 0 ? (
                  recentLogs.map((log: any, idx: number) => (
                    <div key={idx} className="p-4">
                      <div className="flex justify-between items-start mb-1">
                        <Badge variant="secondary" className="text-[10px] font-bold px-1.5 h-4">
                          {log.operation_type}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground font-medium">
                          {new Date(log.operation_time).toLocaleString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-foreground line-clamp-2">{log.operation_content}</p>
                      <p className="text-[10px] text-muted-foreground mt-1 font-bold">操作员：{log.operator_name}</p>
                    </div>
                  ))
                ) : (
                  <div className="p-10 text-center text-xs text-muted-foreground italic">
                    暂无操作日志
                  </div>
                )}
              </div>
              {recentLogs.length > 0 && (
                <div className="p-3 border-t bg-muted/10">
                  <Button variant="ghost" size="sm" className="w-full text-xs font-bold" onClick={() => navigate('/system?tab=logs')}>
                    查看全部日志
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
