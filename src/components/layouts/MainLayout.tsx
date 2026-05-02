import { ReactNode, useState, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { AlertMonitor } from '@/components/system/AlertMonitor';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import {
  Users,
  FileUp,
  FileDown,
  CheckSquare,
  Briefcase,
  Settings,
  Menu,
  LogOut,
  User,
  Home,
  FileText,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ArrowUp,
  ArrowDown,
  RefreshCcw,
  LayoutGrid,
  ImageIcon,
  UserCog,
  DollarSign,
  TriangleAlert as AlertTriangle,
  Clock,
  Gauge,
} from 'lucide-react';
import { toast } from 'sonner';
import { userConfigAPI } from '@/db/api';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface MenuItem {
  title: string;
  icon?: ReactNode;
  path?: string;
  roles?: string[];
  children?: { title: string; path: string; roles?: string[] }[];
}

const INITIAL_MENU_ITEMS: MenuItem[] = [
  {
    title: '工作台',
    icon: <Home className="h-5 w-5" />,
    path: '/',
  },
  {
    title: '仪表盘',
    icon: <Gauge className="h-5 w-5" />,
    path: '/dashboard',
  },
  {
    title: '人员管理',
    icon: <Users className="h-5 w-5" />,
    roles: ['system_admin', 'group_hr_admin', 'company_hr_staff', 'department_head'],
    children: [
      { title: '人事档案', path: '/persons' },
      { title: '人员异动', path: '/personnel-changes' },
      { title: '常用花名册', path: '/reports/common-roster' },
    ]
  },
  {
    title: '薪酬管理',
    icon: <DollarSign className="h-5 w-5" />,
    roles: ['system_admin', 'group_hr_admin', 'company_hr_staff', 'department_head'],
    children: [
      { title: '薪酬预算', path: '/salary-budget' },
      { title: '薪酬发放记录', path: '/salary-payment' },
    ]
  },
  {
    title: '假勤管理',
    icon: <Clock className="h-5 w-5" />,
    roles: ['system_admin', 'group_hr_admin', 'company_hr_staff', 'department_head'],
    children: [
      { title: '考勤管理', path: '/attendance/leave-quota' },
      { title: '请销假管理', path: '/attendance/leave-record' },
    ]
  },
  {
    title: '会议管理',
    icon: <CheckSquare className="h-5 w-5" />,
    path: '/meetings',
    roles: ['system_admin', 'group_hr_admin', 'company_hr_staff', 'department_head'],
  },
  {
    title: '组织机构',
    icon: <LayoutGrid className="h-5 w-5" />,
    roles: ['system_admin', 'group_hr_admin', 'company_hr_staff', 'department_head'],
    children: [
      { title: '组织架构', path: '/staffing' },
      { title: '岗位编制', path: '/staffing-quotas' },
    ]
  },
  {
    title: '预警中心',
    icon: <AlertTriangle className="h-5 w-5" />,
    roles: ['system_admin', 'group_hr_admin', 'company_hr_staff', 'department_head'],
    children: [
      { title: '预警信息', path: '/retirement/alerts' },
      { title: '预警配置', path: '/retirement/config' },
    ]
  },
  {
    title: '知识中心',
    icon: <BookOpen className="h-5 w-5" />,
    path: '/knowledge',
  },
  {
    title: '系统管理',
    icon: <Settings className="h-5 w-5" />,
    roles: ['system_admin', 'group_hr_admin', 'company_hr_staff'],
    children: [
      { title: '系统设置', path: '/system' },
      { title: '数据字典', path: '/dictionary' },
    ]
  },
];

interface MainLayoutProps {
  children: ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [orderedItems, setOrderedItems] = useState<MenuItem[]>(INITIAL_MENU_ITEMS);
  const [expandedFolders, setExpandedFolders] = useState<string[]>([]);

  const toggleFolder = (title: string) => {
    setExpandedFolders(prev => 
      prev.includes(title) 
        ? prev.filter(t => t !== title) 
        : [...prev, title]
    );
  };

  // 加载用户配置
  useEffect(() => {
    if (profile?.id) {
      userConfigAPI.getConfig(profile.id).then(config => {
        if (config) {
          setIsCollapsed(config.nav_collapsed);
          if (config.nav_order && Array.isArray(config.nav_order) && config.nav_order.length > 0) {
            const seen = new Set<string>();
            const sorted: MenuItem[] = [];
            
            // 按用户保存的顺序排列，并去重
            config.nav_order.forEach(id => {
              const item = INITIAL_MENU_ITEMS.find(m => m.path === id || m.title === id);
              if (item) {
                const itemKey = item.path || item.title;
                if (itemKey && !seen.has(itemKey)) {
                  sorted.push(item);
                  seen.add(itemKey);
                }
              }
            });
            
            // 补全可能新增或在配置中缺失的菜单
            INITIAL_MENU_ITEMS.forEach(item => {
              const itemKey = item.path || item.title;
              if (itemKey && !seen.has(itemKey)) {
                sorted.push(item);
                seen.add(itemKey);
              }
            });
            
            setOrderedItems(sorted);
          }
        }
      });
    }
  }, [profile?.id]);

  const handleSignOut = async () => {
    await signOut();
    toast.success('已退出登录');
    navigate('/login');
  };

  const toggleCollapse = async () => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);
    if (profile?.id) {
      try {
        await userConfigAPI.saveConfig({
          user_id: profile.id,
          nav_collapsed: newState
        });
      } catch (error) {
        console.error('保存折叠状态失败', error);
      }
    }
  };

  const handleMoveItem = async (index: number, direction: 'up' | 'down') => {
    const newItems = [...orderedItems];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    
    if (targetIndex < 0 || targetIndex >= orderedItems.length) return;
    
    [newItems[index], newItems[targetIndex]] = [newItems[targetIndex], newItems[index]];
    setOrderedItems(newItems);
    
    if (profile?.id) {
      try {
        await userConfigAPI.saveConfig({
          user_id: profile.id,
          nav_order: newItems.map(item => item.path || item.title).filter(Boolean) as string[]
        });
      } catch (error) {
        toast.error('保存菜单顺序失败');
      }
    }
  };

  const handleResetConfig = async () => {
    if (!confirm('确认重置导航栏配置？')) return;
    
    setOrderedItems(INITIAL_MENU_ITEMS);
    setIsCollapsed(false);
    
    if (profile?.id) {
      try {
        await userConfigAPI.saveConfig({
          user_id: profile.id,
          nav_collapsed: false,
          nav_order: INITIAL_MENU_ITEMS.map(item => item.path || item.title).filter(Boolean) as string[]
        });
        toast.success('重置成功');
      } catch (error) {
        toast.error('重置失败');
      }
    }
  };

  // 根据用户角色过滤菜单
  const filteredMenuItems = useMemo(() => {
    return orderedItems.filter(item => {
      if (!item.roles) return true;
      return profile && item.roles.includes(profile.role);
    });
  }, [orderedItems, profile]);

  const isActive = (path: string, exact = false) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return exact ? location.pathname === path : location.pathname.startsWith(path);
  };

  const renderSidebarContent = (isMobile = false) => {
    const collapsed = !isMobile && isCollapsed;
    
    return (
      <div className="flex flex-col h-full bg-sidebar border-r border-sidebar-border overflow-hidden transition-all duration-300">
        <div className={cn(
          "pl-4 pr-1 py-5 border-b border-sidebar-border flex items-center",
          collapsed ? "justify-center px-4" : "justify-between"
        )}>
          {!collapsed && (
            <div className="flex flex-col flex-1 min-w-0 pr-1">
              <h1 className="font-bold text-sidebar-foreground text-[24px] whitespace-nowrap overflow-visible">浦江城投集团</h1>
              <p className="text-base text-sidebar-foreground/70">人事管理系统</p>
            </div>
          )}
          {!isMobile && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 text-sidebar-foreground hover:bg-sidebar-accent"
              onClick={toggleCollapse}
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          )}
        </div>
        <nav className="flex-1 p-2 space-y-1 overflow-y-auto overflow-x-hidden">
          <TooltipProvider>
            {filteredMenuItems.map((item, index) => {
              const visibleChildren = item.children?.filter(child => !child.roles || (profile && child.roles.includes(profile.role))) || [];
              const hasChildren = visibleChildren.length > 0;
              const active = item.path ? isActive(item.path) : false;
              const anyChildActive = hasChildren && visibleChildren.some(child => isActive(child.path, true));
              const currentActive = active || anyChildActive;

              // 渲染主菜单项
              const renderMainItem = (isCollapsedState: boolean) => (
                <div 
                  className={cn(
                    "group relative flex items-center gap-3 px-4 py-3 rounded-lg transition-all w-full cursor-pointer mb-1",
                    currentActive
                      ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm'
                      : 'text-sidebar-foreground hover:bg-sidebar-accent/50',
                    isCollapsedState ? "justify-center px-0" : ""
                  )}
                  onClick={() => {
                    if (hasChildren) {
                      toggleFolder(item.title);
                    } else if (item.path) {
                      navigate(item.path);
                    }
                  }}
                >
                  <div className={currentActive ? 'text-sidebar-accent-foreground' : 'text-sidebar-foreground/70'}>
                    {item.icon}
                  </div>
                  {!isCollapsedState && (
                    <>
                      <span className="text-[1.05rem] font-medium tracking-wide truncate flex-1">{item.title}</span>
                      {hasChildren && (
                        expandedFolders.includes(item.title) 
                          ? <ChevronDown className="h-4 w-4 text-sidebar-foreground/50" /> 
                          : <ChevronRight className="h-4 w-4 text-sidebar-foreground/50" />
                      )}
                      {isEditMode && (
                        <div className="flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity bg-sidebar/80 rounded p-0.5">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-4 w-4" 
                            disabled={index === 0}
                            onClick={(e) => { 
                              e.preventDefault(); 
                              e.stopPropagation(); 
                              handleMoveItem(index, 'up'); 
                            }}
                          >
                            <ArrowUp className="h-3 w-3" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-4 w-4" 
                            disabled={index === filteredMenuItems.length - 1}
                            onClick={(e) => { 
                              e.preventDefault(); 
                              e.stopPropagation(); 
                              handleMoveItem(index, 'down'); 
                            }}
                          >
                            <ArrowDown className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );

              if (collapsed) {
                return (
                  <Tooltip key={item.path || item.title}>
                    <TooltipTrigger>
                      {renderMainItem(true)}
                    </TooltipTrigger>
                    <TooltipContent side="right">
                      {item.title}
                    </TooltipContent>
                  </Tooltip>
                );
              }

              return (
                <div key={item.path || item.title} className="mb-2">
                  {renderMainItem(false)}
                  {hasChildren && expandedFolders.includes(item.title) && (
                    <div className="ml-9 space-y-1 animate-in slide-in-from-top-1 duration-200">
                      {visibleChildren.map((child) => {
                        const childActive = isActive(child.path, true);
                        return (
                          <Link
                            key={child.path}
                            to={child.path}
                            className={cn(
                              "flex items-center px-3 py-2 rounded-md transition-all text-sm",
                              childActive
                                ? 'bg-sidebar-accent/50 text-sidebar-accent-foreground font-medium'
                                : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/30 hover:text-sidebar-foreground'
                            )}
                          >
                            <span className="truncate">{child.title}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </TooltipProvider>
        </nav>
        <div className="p-2 border-t border-sidebar-border space-y-1">
          {!collapsed && (
            <div className="flex items-center justify-between mb-2">
              <Button 
                variant="ghost" 
                size="sm" 
                className={cn(
                  "text-[10px] h-7 px-2", 
                  isEditMode ? "text-primary bg-primary/10" : "text-sidebar-foreground/50"
                )}
                onClick={() => setIsEditMode(!isEditMode)}
              >
                <LayoutGrid className="h-3 w-3 mr-1" />
                {isEditMode ? '完成排序' : '编辑排序'}
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-[10px] h-7 px-2 text-sidebar-foreground/50"
                onClick={handleResetConfig}
              >
                <RefreshCcw className="h-3 w-3 mr-1" />
                重置
              </Button>
            </div>
          )}
          <div className={cn(
            "text-[10px] text-sidebar-foreground/50 px-2 truncate",
            collapsed ? "text-center" : ""
          )}>
            {collapsed ? '© 26' : '© 2026 浦江城投集团'}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* 桌面端侧边栏 */}
      <aside className={cn(
        "hidden lg:block h-screen sticky top-0 transition-all duration-300 z-30",
        isCollapsed ? "w-16" : "w-64"
      )}>
        {renderSidebarContent(false)}
      </aside>

      {/* 主内容区 */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* 顶部导航栏 */}
        <header className="h-16 border-b border-border bg-card flex items-center justify-between px-4 lg:px-6 sticky top-0 z-20">
          <div className="flex items-center gap-4">
            {/* 移动端菜单按钮 */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0 bg-sidebar border-r-0">
                {renderSidebarContent(true)}
              </SheetContent>
            </Sheet>

            <div className="text-lg font-semibold text-foreground truncate max-w-[200px] md:max-w-none">
              {(() => {
                for (const item of INITIAL_MENU_ITEMS) {
                  if (item.path && isActive(item.path)) return item.title;
                  if (item.children) {
                    const activeChild = item.children.find(child => isActive(child.path));
                    if (activeChild) return activeChild.title;
                  }
                }
                return '首页';
              })()}
            </div>
          </div>

          {/* 用户信息 */}
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2 h-10">
                  <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium text-xs">
                    {profile?.full_name?.charAt(0) || 'U'}
                  </div>
                  <span className="hidden sm:inline font-medium text-sm">{profile?.full_name || '用户'}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-semibold">{profile?.full_name}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <span className="px-1.5 py-0.5 rounded bg-muted">
                        {profile?.role === 'system_admin' && '系统管理员'}
                        {profile?.role === 'group_hr_admin' && '集团人事管理员'}
                        {profile?.role === 'company_hr_staff' && '子公司人事专员'}
                        {profile?.role === 'department_head' && '部门负责人'}
                        {profile?.role === 'employee' && '员工'}
                      </span>
                    </p>
                    {profile?.company_name && (
                      <p className="text-xs text-muted-foreground truncate">{profile.company_name}</p>
                    )}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>退出登录</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* 页面内容 */}
        <main className="flex-1 overflow-auto">
          <div className="p-4 lg:p-6 w-full h-full">
            {children}
          </div>
        </main>
        <AlertMonitor />
      </div>
    </div>
  );
}
