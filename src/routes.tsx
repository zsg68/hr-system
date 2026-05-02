import { lazy, Suspense, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

// 懒加载组件
const HomePage = lazy(() => import('./pages/HomePage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const NotFound = lazy(() => import('./pages/NotFound'));
const PersonListPage = lazy(() => import('./pages/PersonListPage'));
const PersonAddPage = lazy(() => import('./pages/PersonAddPage'));
const PersonDetailPage = lazy(() => import('./pages/PersonDetailPage'));
const ImportPage = lazy(() => import('./pages/ImportPage'));
const ExportPage = lazy(() => import('./pages/ExportPage'));
const StaffingPage = lazy(() => import('./pages/StaffingPage'));
const SystemPage = lazy(() => import('./pages/SystemPage'));
const RecycleBinPage = lazy(() => import('./pages/RecycleBinPage'));
const SalaryBudgetPage = lazy(() => import('./pages/SalaryBudgetPage'));
const SalaryPaymentPage = lazy(() => import('./pages/SalaryPaymentPage'));
const SalaryReportPage = lazy(() => import('./pages/SalaryReportPage'));
const StaffingQuotaPage = lazy(() => import('./pages/StaffingQuotaPage'));
const TemplateManagementPage = lazy(() => import('@/pages/TemplateManagementPage'));
const FilterTemplateManagementPage = lazy(() => import('@/pages/FilterTemplateManagementPage'));
const DictionaryManagementPage = lazy(() => import('@/pages/DictionaryManagementPage'));
const PersonnelChangePage = lazy(() => import('@/pages/PersonnelChangePage'));
const DeleteAllStaffingPage = lazy(() => import('./pages/DeleteAllStaffingPage'));
const MeetingListPage = lazy(() => import('@/pages/meeting/MeetingListPage'));
const MeetingAddPage = lazy(() => import('@/pages/meeting/MeetingAddPage'));
const MeetingDetailPage = lazy(() => import('@/pages/meeting/MeetingDetailPage'));
const MeetingStatisticsPage = lazy(() => import('@/pages/meeting/MeetingStatisticsPage'));
const KnowledgeListPage = lazy(() => import('@/pages/kb/KnowledgeListPage'));
const KnowledgeManagePage = lazy(() => import('@/pages/kb/KnowledgeManagePage'));
const KnowledgeDetailPage = lazy(() => import('@/pages/kb/KnowledgeDetailPage'));
const KnowledgeEditPage = lazy(() => import('@/pages/kb/KnowledgeEditPage'));
const BackupCleanupConfigPage = lazy(() => import('./pages/BackupCleanupConfigPage'));
const AlertCenterPage = lazy(() => import('./pages/AlertCenterPage'));
const AlertConfigPage = lazy(() => import('./pages/AlertConfigPage'));
const MeetingImportPage = lazy(() => import('@/pages/meeting/MeetingImportPage'));
const MeetingExportPage = lazy(() => import('@/pages/meeting/MeetingExportPage'));
const RetirementImportPage = lazy(() => import('@/pages/RetirementImportPage'));
const RetirementExportPage = lazy(() => import('@/pages/RetirementExportPage'));
const PersonnelChangeImportPage = lazy(() => import('@/pages/PersonnelChangeImportPage'));
const PersonnelChangeExportPage = lazy(() => import('@/pages/PersonnelChangeExportPage'));
const ImportHistoryPage = lazy(() => import('@/pages/ImportHistoryPage'));
const LeaveQuotaPage = lazy(() => import('@/pages/attendance/LeaveQuotaPage'));
const LeaveRecordPage = lazy(() => import('@/pages/attendance/LeaveRecordPage'));
const LeaveReportPage = lazy(() => import('@/pages/attendance/LeaveReportPage'));
const LeaveConfigPage = lazy(() => import('@/pages/attendance/LeaveConfigPage'));
const BulkArchiveImportPage = lazy(() => import('@/pages/BulkArchiveImportPage'));
const CommonRosterPage = lazy(() => import('./pages/CommonRosterPage'));
const TestPage = lazy(() => import('./pages/TestPage'));
const DictTestPage = lazy(() => import('./pages/DictTestPage'));
const DebugPage = lazy(() => import('./pages/DebugPage'));
const TestReactPage = lazy(() => import('./pages/TestReactPage'));

// 加载中组件
const PageLoader = () => (
  <div className="flex h-[400px] w-full items-center justify-center">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
  </div>
);

// 包装组件
const Loadable = (Component: any) => (props: any) => (
  <Suspense fallback={<PageLoader />}>
    <Component {...props} />
  </Suspense>
);

export interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
  /** Accessible without login. Routes without this flag require authentication. Has no effect when RouteGuard is not in use. */
  public?: boolean;
}

export const routes: RouteConfig[] = [
  {
    name: '工作台',
    path: '/',
    element: Loadable(HomePage)({}),
  },
  {
    name: '仪表盘',
    path: '/dashboard',
    element: Loadable(DashboardPage)({}),
  },
  {
    name: '人事档案',
    path: '/persons',
    element: Loadable(PersonListPage)({}),
  },
  {
    name: '新增人员',
    path: '/persons/new',
    element: Loadable(PersonAddPage)({}),
    public: true,
  },
  {
    name: '编辑人员',
    path: '/persons/:id/edit',
    element: Loadable(PersonAddPage)({}),
    visible: false,
  },
  {
    name: '回收站',
    path: '/persons/recycle-bin',
    element: Loadable(RecycleBinPage)({}),
  },
  {
    name: '人员详情',
    path: '/persons/:id',
    element: Loadable(PersonDetailPage)({}),
  },

  {
    name: '数据导入',
    path: '/import',
    element: Loadable(ImportPage)({}),
  },
  {
    name: '人事档案批量上传',
    path: '/persons/bulk-import',
    element: Loadable(BulkArchiveImportPage)({}),
  },
  {
    name: '表格导出',
    path: '/export',
    element: Loadable(ExportPage)({}),
  },
  {
    name: '薪酬预算',
    path: '/salary-budget',
    element: Loadable(SalaryBudgetPage)({}),
  },
  {
    name: '薪酬发放记录',
    path: '/salary-payment',
    element: Loadable(SalaryPaymentPage)({}),
  },
  {
    name: '薪酬报表中心',
    path: '/salary-report',
    element: Loadable(SalaryReportPage)({}),
  },
  {
    name: '考勤管理',
    path: '/attendance/leave-quota',
    element: Loadable(LeaveQuotaPage)({}),
  },
  {
    name: '请销假管理',
    path: '/attendance/leave-record',
    element: Loadable(LeaveRecordPage)({}),
  },
  {
    name: '假期统计报表',
    path: '/attendance/leave-report',
    element: Loadable(LeaveReportPage)({}),
  },
  {
    name: '假期基础配置',
    path: '/attendance/leave-config',
    element: Loadable(LeaveConfigPage)({}),
  },
  {
    name: '常用花名册',
    path: '/reports/common-roster',
    element: Loadable(CommonRosterPage)({}),
  },


  {
    name: '会议档案列表',
    path: '/meetings',
    element: Loadable(MeetingListPage)({}),
  },
  {
    name: '新增会议档案',
    path: '/meetings/new',
    element: Loadable(MeetingAddPage)({}),
    visible: false,
  },
  {
    name: '会议档案详情',
    path: '/meetings/:id',
    element: Loadable(MeetingDetailPage)({}),
    visible: false,
  },
  {
    name: '会议档案统计',
    path: '/meetings/statistics',
    element: Loadable(MeetingStatisticsPage)({}),
  },
  {
    name: '会议档案导入',
    path: '/meetings/import',
    element: Loadable(MeetingImportPage)({}),
    visible: false,
  },
  {
    name: '会议档案导出',
    path: '/meetings/export',
    element: Loadable(MeetingExportPage)({}),
    visible: false,
  },
  {
    name: '组织架构',
    path: '/staffing',
    element: Loadable(StaffingPage)({}),
  },
  {
    name: '岗位编制',
    path: '/staffing-quotas',
    element: Loadable(StaffingQuotaPage)({}),
  },
  {
    name: '岗位编制数据删除',
    path: '/staffing/delete-all',
    element: Loadable(DeleteAllStaffingPage)({}),
    visible: false,
  },
  {
    name: '人员异动',
    path: '/personnel-changes',
    element: Loadable(PersonnelChangePage)({}),
  },
  {
    name: '人员异动导入',
    path: '/personnel-changes/import',
    element: Loadable(PersonnelChangeImportPage)({}),
    visible: false,
  },
  {
    name: '人员异动导入历史',
    path: '/personnel-changes/import-history',
    element: Loadable(ImportHistoryPage)({}),
    visible: false,
  },
  {
    name: '人员异动导出',
    path: '/personnel-changes/export',
    element: Loadable(PersonnelChangeExportPage)({}),
    visible: false,
  },
  {
    name: '筛选模板',
    path: '/filter-templates',
    element: Loadable(FilterTemplateManagementPage)({}),
  },
  {
    name: '模板管理',
    path: '/templates',
    element: Loadable(TemplateManagementPage)({}),
    visible: false,
  },
  {
    name: '预警信息',
    path: '/retirement/alerts',
    element: Loadable(AlertCenterPage)({}),
  },
  {
    name: '预警配置',
    path: '/retirement/config',
    element: Loadable(AlertConfigPage)({}),
    visible: false,
  },
  {
    name: '预警记录导入',
    path: '/retirement/import',
    element: Loadable(RetirementImportPage)({}),
    visible: false,
  },
  {
    name: '预警记录导出',
    path: '/retirement/export',
    element: Loadable(RetirementExportPage)({}),
    visible: false,
  },
  {
    name: '系统管理',
    path: '/system',
    element: Loadable(SystemPage)({}),
  },
  {
    name: '备份自动清理配置',
    path: '/system/cleanup-config',
    element: Loadable(BackupCleanupConfigPage)({}),
    visible: false,
  },
  {
    name: '数据字典',
    path: '/dictionary',
    element: Loadable(DictionaryManagementPage)({}),
  },
  {
    name: '知识库中心',
    path: '/knowledge',
    element: Loadable(KnowledgeListPage)({}),
  },
  {
    name: '知识库管理',
    path: '/knowledge/manage',
    element: Loadable(KnowledgeManagePage)({}),
  },
  {
    name: '新增文档',
    path: '/knowledge/new',
    element: Loadable(KnowledgeEditPage)({}),
    visible: false,
  },
  {
    name: '编辑文档',
    path: '/knowledge/:id/edit',
    element: Loadable(KnowledgeEditPage)({}),
    visible: false,
  },
  {
    name: '文档详情',
    path: '/knowledge/:id',
    element: Loadable(KnowledgeDetailPage)({}),
    visible: false,
  },
  {
    name: '测试页面',
    path: '/test',
    element: Loadable(TestPage)({}),
    visible: false,
    public: true,
  },
  {
    name: '字典测试',
    path: '/dict-test',
    element: Loadable(DictTestPage)({}),
    visible: false,
    public: true,
  },
  
  {
    name: '调试页面',
    path: '/debug',
    element: Loadable(DebugPage)({}),
    visible: false,
    public: true,
  },
  {
    name: 'React测试',
    path: '/test-react',
    element: Loadable(TestReactPage)({}),
    visible: false,
    public: true,
  },
  {
    name: '登录',
    path: '/login',
    element: Loadable(LoginPage)({}),
    public: true,
  },
  {
    name: '404',
    path: '/404',
    element: Loadable(NotFound)({}),
    public: true,
  }
];
