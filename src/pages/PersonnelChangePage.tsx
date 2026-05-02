import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DatePicker } from '@/components/ui/date-picker';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useForm, useFieldArray, useFormContext, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Plus,
  Edit,
  Trash2,
  Search,
  FileDown,
  FileUp,
  Loader2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  TrendingUp,
  Users,
  Activity,
  Check,
  ChevronsUpDown,
  UserPlus,
  UserMinus,
  RefreshCcw,
  Share2,
  Briefcase,
  Shield,
  Flame,
  ThumbsUp,
  Apple,
  X,
  Upload,
  Calendar as CalendarIcon,
  Eye,
  Settings2,
  GripVertical,
  Columns
} from 'lucide-react';
import { Reorder } from 'motion/react';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { PersonnelChange, PersonnelChangeQueryParams, PersonnelChangeStats, ChangeType, PersonnelChangeApprovalStatus, Person } from '@/types/types';
import {
  queryPersonnelChanges,
  createPersonnelChange,
  updatePersonnelChange,
  deletePersonnelChange,
  batchDeletePersonnelChanges,
  getPersonnelChangeStats,
  approvePersonnelChange,
  markPersonnelChangeEffective,
  batchMarkPersonnelChangesEffective,
  withdrawPersonnelChange,
  queryPersons,
  getStaffingOrgs,
  getStaffingDepts,
  getStaffingPositions,
  getPersonById,
  supabase
} from '@/db/api';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import { ExportExcelDialog, type ExportColumn, type QuickSelection } from '@/components/common/ExportExcelDialog';
import { useSupabaseUpload } from '@/hooks/use-supabase-upload';
import { formatDateToDisplay, parseDateFromDisplay } from '@/utils/dateFormat';
import { useAuth } from '@/contexts/AuthContext';
import { maskIdCard } from '@/utils/validation';
import { PersonnelChangeImportDialog } from '@/components/personnel-change/PersonnelChangeImportDialog';

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";

const CHANGE_TYPES: ChangeType[] = ['入职', '离职', '内部调动', '晋升', '降职', '转正', '试用期延长', '借调', '返岗', '兼职'];
const APPROVAL_STATUSES: PersonnelChangeApprovalStatus[] = ['待审批', '已批准', '已驳回', '已生效', '已撤回'];

const ALL_COLUMNS: ExportColumn[] = [
  { id: 'person_name', label: '姓名', group: '人员信息' },
  { id: 'id_card', label: '身份证号', group: '人员信息' },
  { id: 'change_type', label: '变动类型', group: '变动信息' },
  { id: 'effective_date', label: '生效日期', group: '变动信息' },
  { id: 'from_company', label: '变动前单位', group: '变动前' },
  { id: 'from_department', label: '变动前部门', group: '变动前' },
  { id: 'from_position', label: '变动前岗位', group: '变动前' },
  { id: 'to_company', label: '变动后单位', group: '变动后' },
  { id: 'to_department', label: '变动后部门', group: '变动后' },
  { id: 'to_position', label: '变动后岗位', group: '变动后' },
  { id: 'change_reason', label: '变动原因', group: '变动信息' },
  { id: 'recruitment_reason', label: '招聘理由', group: '变动信息' },
  { id: 'person_nature', label: '人员性质', group: '人员信息' },
  { id: 'gender', label: '性别', group: '人员信息' },
  { id: 'birth_date', label: '出生日期', group: '人员信息' },
  { id: 'mobile', label: '电话号码', group: '人员信息' },
  { id: 'political_status', label: '政治面貌', group: '人员信息' },
  { id: 'native_place', label: '籍贯', group: '人员信息' },
  { id: 'home_address', label: '家庭住址', group: '人员信息' },
  { id: 'education_level', label: '学历', group: '人员信息' },
  { id: 'study_mode', label: '学习方式', group: '人员信息' },
  { id: 'graduation_school', label: '毕业学校', group: '人员信息' },
  { id: 'major', label: '专业', group: '人员信息' },
  { id: 'is_salary_changed', label: '薪资是否变化', group: '薪资信息' },
  { id: 'is_extra_compensation', label: '额外薪酬', group: '薪资信息' },
  { id: 'salary_package', label: '薪酬待遇', group: '薪资信息' },
  { id: 'current_job_type', label: '现任工种', group: '变动信息' },
  { id: 'salary_level', label: '工资等级', group: '变动信息' },
  { id: 'household_registration_type', label: '户粮关系', group: '变动信息' },
  { id: 'original_contract_term', label: '原合同期限', group: '变动信息' },
  { id: 'onboarding_date', label: '参加工作时间', group: '变动信息' },
  { id: 'keep_original_position', label: '是否保留原岗位', group: '变动信息' },
  { id: 'end_date', label: '结束日期', group: '变动信息' },
  { id: 'application_date', label: '申请日期', group: '变动信息' },
  { id: 'dimission_type', label: '离职类型', group: '变动信息' },
  { id: 'dimission_reason_detail', label: '详细离职原因', group: '变动信息' },
  { id: 'work_months_current_year', label: '当年度工作月份', group: '变动信息' },
  { id: 'remark', label: '备注', group: '备注信息' },
];

const QUICK_SELECTIONS: QuickSelection[] = [
  {
    label: '入职',
    icon: <UserPlus className="h-4 w-4" />,
    ids: ['person_name', 'gender', 'birth_date', 'id_card', 'mobile', 'political_status', 'native_place', 'home_address', 'education_level', 'study_mode', 'graduation_school', 'major', 'effective_date', 'to_position', 'salary_package', 'recruitment_reason', 'remark']
  },
  {
    label: '离职',
    icon: <UserMinus className="h-4 w-4" />,
    ids: ['person_name', 'from_company', 'from_department', 'from_position', 'effective_date', 'work_months_current_year', 'person_nature', 'dimission_type', 'dimission_reason_detail', 'application_date']
  },
  {
    label: '内部调动',
    icon: <RefreshCcw className="h-4 w-4" />,
    ids: ['person_name', 'gender', 'birth_date', 'education_level', 'onboarding_date', 'current_job_type', 'salary_level', 'household_registration_type', 'original_contract_term', 'from_company', 'home_address', 'to_company', 'effective_date', 'change_reason', 'remark']
  },
  {
    label: '借调',
    icon: <Share2 className="h-4 w-4" />,
    ids: ['person_name', 'from_company', 'from_department', 'to_company', 'to_position', 'effective_date', 'end_date', 'change_reason', 'keep_original_position', 'remark']
  },
  {
    label: '兼职',
    icon: <Briefcase className="h-4 w-4" />,
    ids: ['person_name', 'from_department', 'to_company', 'to_position', 'effective_date', 'end_date', 'change_reason', 'is_extra_compensation', 'remark']
  }
];

const FormTable = ({ children, className }: { children: React.ReactNode, className?: string }) => (
  <div className={cn("border border-border rounded-sm overflow-hidden mb-4", className)}>
    <table className="w-full border-collapse table-fixed">
      {children}
    </table>
  </div>
);

const FormRow = ({ children }: { children: React.ReactNode }) => (
  <tr className="border-b border-border last:border-0">{children}</tr>
);

const FormLabelCell = ({ children, required, className, colSpan }: { children: React.ReactNode, required?: boolean, className?: string, colSpan?: number }) => (
  <td className={cn("bg-muted/30 px-4 py-3 text-sm font-medium border-r border-border text-center", className)} colSpan={colSpan}>
    <div className="flex items-center justify-center">
      {children}
      {required && <span className="text-red-500 ml-1">*</span>}
    </div>
  </td>
);

const FormValueCell = ({ children, className, colSpan }: { children: React.ReactNode, className?: string, colSpan?: number }) => (
  <td className={cn("px-4 py-2 border-r border-border last:border-0", className)} colSpan={colSpan}>
    {children}
  </td>
);

const dimissionSchema = z.object({
  person_id: z.string().min(1, "请选择人员"),
  person_name: z.string().min(1, "人员姓名不能为空"),
  from_company: z.string().optional().nullable(),
  from_department: z.string().optional().nullable(),
  from_position: z.string().optional().nullable(),
  effective_date: z.string().min(1, "请选择离职日期"),
  work_months_current_year: z.number().optional().nullable(),
  person_nature: z.string().optional().nullable(),
  dimission_type: z.string().min(1, "请选择离职类型"),
  dimission_reason_detail: z.string().optional().nullable(),
  application_date: z.string().min(1, "请选择申请日期"),
});

const entrySchema = z.object({
  person_name: z.string().min(1, "人员姓名不能为空"),
  gender: z.string().optional().nullable(),
  birth_date: z.string().optional().nullable(),
  id_card: z.string().optional().nullable(),
  mobile: z.string().optional().nullable(),
  political_status: z.string().optional().nullable(),
  native_place: z.string().optional().nullable(),
  home_address: z.string().optional().nullable(),
  effective_date: z.string().min(1, "请选择入职日期"),
  person_nature: z.string().optional().nullable(),
  to_company: z.string().optional().nullable(),
  to_department: z.string().optional().nullable(),
  to_position: z.string().optional().nullable(),
  remark: z.string().optional().nullable(),
});

type EntryFormValues = z.infer<typeof entrySchema>;
const internalTransferSchema = z.object({
  person_id: z.string().min(1, "请选择人员"),
  person_name: z.string().min(1, "人员姓名不能为空"),
  gender: z.string().optional().nullable(),
  birth_date: z.string().optional().nullable(),
  onboarding_date: z.string().optional().nullable(), // 参加工作时间
  from_company: z.string().optional().nullable(),
  from_department: z.string().optional().nullable(),
  from_position: z.string().optional().nullable(),
  home_address: z.string().optional().nullable(),
  to_company: z.string().min(1, "请选择转移到何单位"),
  to_department: z.string().optional().nullable(),
  to_position: z.string().optional().nullable(),
  effective_date: z.string().min(1, "请选择调动生效日期"),
  change_reason: z.string().min(1, "请输入转移工作理由"),
  family_members: z.array(z.object({
    name: z.string().optional().nullable(),
    gender: z.string().optional().nullable(),
    relationship: z.string().optional().nullable(),
    company: z.string().optional().nullable(),
  })).optional(),
  remark: z.string().optional().nullable(),
});

type InternalTransferFormValues = z.infer<typeof internalTransferSchema>;

const secondmentSchema = z.object({
  person_id: z.string().min(1, "请选择人员"),
  person_name: z.string().min(1, "人员姓名不能为空"),
  from_company: z.string().optional().nullable(),
  from_department: z.string().optional().nullable(),
  from_position: z.string().optional().nullable(),
  to_company: z.string().min(1, "请选择借入单位"),
  to_department: z.string().optional().nullable(),
  to_position: z.string().min(1, "请选择借调岗位"),
  effective_date: z.string().min(1, "请选择开始日期"),
  end_date: z.string().optional().nullable(),
  change_reason: z.string().optional().nullable(),
  keep_original_position: z.boolean(),
  remark: z.string().optional().nullable(),
});

type SecondmentFormValues = z.infer<typeof secondmentSchema>;

const partTimeSchema = z.object({
  person_id: z.string().min(1, "请选择人员"),
  person_name: z.string().min(1, "人员姓名不能为空"),
  from_company: z.string().optional().nullable(),
  from_department: z.string().optional().nullable(),
  from_position: z.string().optional().nullable(),
  to_company: z.string().min(1, "请选择兼职单位"),
  to_department: z.string().optional().nullable(),
  to_position: z.string().min(1, "请选择兼职岗位"),
  effective_date: z.string().min(1, "请选择开始日期"),
  end_date: z.string().optional().nullable(),
  change_reason: z.string().optional().nullable(),
  is_extra_compensation: z.boolean(),
  remark: z.string().optional().nullable(),
});

type PartTimeFormValues = z.infer<typeof partTimeSchema>;





type DimissionFormValues = z.infer<typeof dimissionSchema>;

export default function PersonnelChangePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<'list' | 'stats'>('list');
  const [changes, setChanges] = useState<PersonnelChange[]>([]);
  const changesRef = useRef<PersonnelChange[]>([]);
  
  useEffect(() => {
    changesRef.current = changes;
  }, [changes]);

  const [stats, setStats] = useState<PersonnelChangeStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [exportData, setExportData] = useState<PersonnelChange[]>([]);
  const [exporting, setExporting] = useState(false);

  const availableColumns = useMemo(() => {
    return ALL_COLUMNS.filter(col => {
      const sensitiveFields = ['birth_date', 'gender', 'political_status', 'native_place', 'id_card'];
      if (sensitiveFields.includes(col.id)) {
        return ['system_admin', 'group_hr_admin', 'company_hr_staff'].includes(profile?.role || '');
      }
      return true;
    });
  }, [profile]);

  const STORAGE_KEY_VISIBLE = 'personnel_change_visible_columns';
  const STORAGE_KEY_ORDER = 'personnel_change_column_order';
  
  const [visibleColumns, setVisibleColumns] = useState<string[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_VISIBLE);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) { console.error(e); }
    }
    return ['person_name', 'change_type', 'effective_date', 'from_company', 'to_company'];
  });

  const [columnOrder, setColumnOrder] = useState<string[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_ORDER);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) { console.error(e); }
    }
    return ALL_COLUMNS.map(c => c.id);
  });

  const currentColumnOrder = useMemo(() => {
    const availableIds = availableColumns.map(c => c.id);
    const orderedAvailable = columnOrder.filter(id => availableIds.includes(id));
    const newColumns = availableIds.filter(id => !columnOrder.includes(id));
    return [...orderedAvailable, ...newColumns];
  }, [columnOrder, availableColumns]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_VISIBLE, JSON.stringify(visibleColumns));
  }, [visibleColumns]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_ORDER, JSON.stringify(columnOrder));
  }, [columnOrder]);

  // 兼职登记表单对话框
  const [partTimeFormOpen, setPartTimeFormOpen] = useState(false);


  // 内部调动表单对话框
  const [internalTransferFormOpen, setInternalTransferFormOpen] = useState(false);
  const [secondmentFormOpen, setSecondmentFormOpen] = useState(false);


  // 筛选条件
  const [filters, setFilters] = useState<PersonnelChangeQueryParams>(() => {
    const params = new URLSearchParams(location.search);
    const status = params.get('approval_status');
    return status ? { approval_status: status as any } : {};
  });
  
  const [searchText, setSearchText] = useState('');

  // 选中的行
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // 人员搜索相关
  const [personSearchOpen, setPersonSearchOpen] = useState(false);
  const [persons, setPersons] = useState<Person[]>([]);
  const [personSearchLoading, setPersonSearchLoading] = useState(false);

  // 定编级联数据
  const [staffingOrgs, setStaffingOrgs] = useState<string[]>([]);
  const [staffingDepts, setStaffingDepts] = useState<string[]>([]);
  const [staffingPositions, setStaffingPositions] = useState<string[]>([]);

  // 编辑对话框
  // 入职表单对话框
  const [entryFormOpen, setEntryFormOpen] = useState(false);

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingChange, setEditingChange] = useState<Partial<PersonnelChange> | null>(null);
  const [isNewChange, setIsNewChange] = useState(false);

  // 删除确认对话框
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // 批量删除确认对话框
  const [batchDeleteDialogOpen, setBatchDeleteDialogOpen] = useState(false);

  // 批量导入对话框
  const [importDialogOpen, setImportDialogOpen] = useState(false);

  // 批量生效确认对话框
  const [batchEffectiveDialogOpen, setBatchEffectiveDialogOpen] = useState(false);

  // 变动类型选择对话框
  const [typeSelectionOpen, setTypeSelectionOpen] = useState(false);
  // 离职表单对话框
  const [dimissionFormOpen, setDimissionFormOpen] = useState(false);

  // 排序状态
  const [sortConfig, setSortConfig] = useState<{ field: string; order: 'asc' | 'desc' }>({
    field: 'created_at',
    order: 'desc'
  });

  const handleSort = (field: string) => {
    setSortConfig(prev => ({
      field,
      order: prev.field === field && prev.order === 'asc' ? 'desc' : 'asc'
    }));
    setPage(1);
  };

  const getSortIcon = (field: string) => {
    if (sortConfig.field !== field) return <ArrowUpDown className="ml-1 h-3 w-3" />;
    return sortConfig.order === 'asc' ? <ArrowUp className="ml-1 h-3 w-3 text-primary" /> : <ArrowDown className="ml-1 h-3 w-3 text-primary" />;
  };

  // 加载列表数据
  const loadChanges = async () => {
    setLoading(true);
    try {
      const result = await queryPersonnelChanges({
        ...filters,
        page,
        page_size: pageSize,
        sort_field: sortConfig.field,
        sort_order: sortConfig.order
      });
      setChanges(result.data);
      setTotal(result.total);
    } catch (error) {
      console.error('加载人员异动记录失败:', error);
      toast.error(`加载数据失败: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  // 搜索人员
  const handleSearchPersons = async (query: string) => {
    if (!query) {
      setPersons([]);
      return;
    }
    setPersonSearchLoading(true);
    try {
      const result = await queryPersons({ name: query, page: 1, page_size: 10 });
      setPersons(result.data);
    } catch (error) {
      console.error('搜索人员失败:', error);
    } finally {
      setPersonSearchLoading(false);
    }
  };

  // 选择人员后联动填充数据
  const handleSelectPerson = (person: Person) => {
    setEditingChange(prev => ({
      ...prev,
      person_id: person.id,
      person_name: person.name,
      id_card: person.id_card,
      from_company: person.company_name,
      from_department: person.department,
      from_position: person.current_position,
      from_level: person.current_level,
    }));
    setPersonSearchOpen(false);
  };

  // 加载统计数据
  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await getPersonnelChangeStats();
      setStats(data);
    } catch (error) {
      console.error('加载统计数据失败:', error);
      toast.error(`加载统计数据失败: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'list') {
      loadChanges();
    } else {
      loadStats();
    }
  }, [activeTab, page, filters, sortConfig]);

  useEffect(() => {
    const state = location.state as { newPersonId?: string };
    if (state?.newPersonId) {
      const fetchNewPerson = async () => {
        try {
          const person = await getPersonById(state.newPersonId!);
          if (person) {
            handleAddChange();
            handleSelectPerson(person);
          }
        } catch (error) {
          console.error('获取新人员信息失败:', error);
        }
      };
      fetchNewPerson();
      // 清除状态，防止刷新时再次触发
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, navigate, location.pathname]);


  // 开启实时同步
  useEffect(() => {
    const initRealtime = async () => {
      const { supabase } = await import('@/db/supabase');
      const channel = supabase
        .channel('personnel_change_realtime')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'personnel_change'
          },
          (payload) => {
            console.log('Realtime update received:', payload);
            if (payload.eventType === 'INSERT') {
              const newChange = payload.new as PersonnelChange;
              setChanges(prev => [newChange, ...prev.slice(0, pageSize - 1)]);
              setTotal(t => t + 1);
              toast.info(`收到新变动申请: ${newChange.person_name}`);
            } else if (payload.eventType === 'UPDATE') {
              const updatedChange = payload.new as PersonnelChange;
              setChanges(prev => prev.map(c => c.id === updatedChange.id ? updatedChange : c));
            } else if (payload.eventType === 'DELETE') {
              const deletedId = payload.old.id;
              setChanges(prev => prev.filter(c => c.id !== deletedId));
              setTotal(t => Math.max(0, t - 1));
            }
            
            // 如果在统计页，同步刷新统计数据
            if (activeTab === 'stats') {
              loadStats();
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    };

    initRealtime();
  }, [activeTab]);

  // 加载定编单位列表
  useEffect(() => {
    const fetchOrgs = async () => {
      try {
        const orgs = await getStaffingOrgs();
        setStaffingOrgs(orgs);
      } catch (error) {
        console.error('加载单位列表失败:', error);
      }
    };
    fetchOrgs();
  }, []);

  // 联动加载部门列表
  useEffect(() => {
    const fetchDepts = async () => {
      if (!editingChange?.to_company) {
        setStaffingDepts([]);
        return;
      }
      try {
        const depts = await getStaffingDepts(editingChange.to_company);
        setStaffingDepts(depts);
      } catch (error) {
        console.error('加载部门列表失败:', error);
      }
    };
    fetchDepts();
  }, [editingChange?.to_company]);

  // 联动加载岗位列表
  useEffect(() => {
    const fetchPositions = async () => {
      if (!editingChange?.to_company || !editingChange?.to_department) {
        setStaffingPositions([]);
        return;
      }
      try {
        const positions = await getStaffingPositions(editingChange.to_company, editingChange.to_department);
        setStaffingPositions(positions);
      } catch (error) {
        console.error('加载岗位列表失败:', error);
      }
    };
    fetchPositions();
  }, [editingChange?.to_company, editingChange?.to_department]);

  // 搜索处理
  const handleSearch = () => {
    setFilters({
      ...filters,
      person_name: searchText
    });
    setPage(1);
  };

  // 新增变动记录
  const handleAddChange = () => {
    setEditingChange(null);
    setTypeSelectionOpen(true);
  };

  const handleSelectType = (type: string) => {
    setTypeSelectionOpen(false);
    if (type === '离职') {
      setDimissionFormOpen(true);
    } else if (type === '入职') {
      setEntryFormOpen(true);
    } else if (type === '内部调动') {
      setInternalTransferFormOpen(true);
    } else if (type === '借调') {
      setSecondmentFormOpen(true);
    } else if (type === '兼职') {
      setPartTimeFormOpen(true);
    } else {
      toast.info(`${type}表单待开发`);
    }
  };

  // 编辑变动记录
  const handleEditChange = (change: PersonnelChange) => {
    setEditingChange(change);
    setIsNewChange(false);
    if (change.change_type === '离职') {
      setDimissionFormOpen(true);
    } else if (change.change_type === '入职') {
      setEntryFormOpen(true);
    } else if (change.change_type === '内部调动') {
      setInternalTransferFormOpen(true);
    } else if (change.change_type === '借调') {
      setSecondmentFormOpen(true);
    } else if (change.change_type === '兼职') {
      setPartTimeFormOpen(true);
    } else {
      setEditDialogOpen(true);
    }
  };

  // 保存变动记录
  const handleSaveChange = async () => {
    if (!editingChange) return;

    // 校验必填项
    if (!editingChange.person_name) {
      toast.error('人员姓名不能为空');
      return;
    }
    if (!editingChange.effective_date) {
      toast.error('生效日期不能为空');
      return;
    }

    setLoading(true);
    try {
      // 数据清理：空字符串转为 null，并转换日期格式
      const dateFields = ['onboarding_date', 'application_date', 'approval_date', 'effective_date', 'handover_date'];
      const sanitizedValues = Object.entries(editingChange).reduce((acc, [key, value]) => {
        if (value === '') {
          acc[key] = null;
        } else if (dateFields.includes(key) && typeof value === 'string') {
          acc[key] = parseDateFromDisplay(value);
        } else {
          acc[key] = value;
        }
        return acc;
      }, {} as any);

      let savedChange;
      if (isNewChange) {
        savedChange = await createPersonnelChange({
          ...sanitizedValues,
          approval_status: '已生效'
        } as Omit<PersonnelChange, 'id' | 'created_at' | 'updated_at'>);
        toast.success('新增变动记录成功');
      } else {
        savedChange = await updatePersonnelChange(editingChange.id!, {
          ...sanitizedValues,
          approval_status: '已生效'
        });
        toast.success('更新变动记录成功');
      }

      // 如果变动状态为已生效，同步更新人员基本信息
      if (editingChange.approval_status === '已生效' && savedChange?.id) {
        // 不阻塞主界面，异步执行同步操作以提升响应速度
        markPersonnelChangeEffective(savedChange.id)
          .then(() => {
            toast.success('人员基本信息已同步更新');
            loadChanges(); // 同步成功后刷新列表以确保状态最新
          })
          .catch(syncErr => {
            console.error('人员信息同步失败:', syncErr);
            toast.error('变动记录已保存，但人员信息同步失败，请重试');
          });
      }

      setEditDialogOpen(false);
      setEditingChange(null);
      loadChanges();
    } catch (error) {
      console.error('保存变动记录失败:', error);
      toast.error(`保存失败: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  // 删除变动记录
  const handleDeleteChange = async () => {
    if (!deletingId) return;

    setLoading(true);
    try {
      await deletePersonnelChange(deletingId);
      toast.success('删除变动记录成功');
      setDeleteDialogOpen(false);
      setDeletingId(null);
      loadChanges();
    } catch (error) {
      console.error('删除变动记录失败:', error);
      toast.error(`删除失败: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  // 批量删除
  const handleBatchDelete = async () => {
    if (selectedIds.length === 0) return;

    setLoading(true);
    try {
      await batchDeletePersonnelChanges(selectedIds);
      toast.success(`成功删除 ${selectedIds.length} 条记录`);
      setBatchDeleteDialogOpen(false);
      setSelectedIds([]);
      loadChanges();
    } catch (error) {
      console.error('批量删除失败:', error);
      toast.error(`批量删除失败: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleBatchEffective = async () => {
    if (selectedIds.length === 0) return;

    setLoading(true);
    try {
      const result = await batchMarkPersonnelChangesEffective(selectedIds);
      toast.success(result.message || `成功批量同步 ${selectedIds.length} 条记录`);
      setBatchEffectiveDialogOpen(false);
      setSelectedIds([]);
      loadChanges();
    } catch (error) {
      console.error('批量生效失败:', error);
      toast.error(`批量生效失败: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  // 撤回变动记录
  const handleWithdraw = async (id: string) => {
    setLoading(true);
    try {
      await withdrawPersonnelChange(id);
      toast.success('已撤回变动记录');
      loadChanges();
    } catch (error) {
      console.error('撤回失败:', error);
      toast.error(`撤回失败: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">人员异动管理</h1>
          <p className="text-muted-foreground mt-1">记录和追踪组织内人员的各类变动情况</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'list' | 'stats')}>
        <TabsList className="bg-muted mb-4">
          <TabsTrigger value="list">变动记录</TabsTrigger>
          <TabsTrigger value="stats">统计看板</TabsTrigger>
        </TabsList>

        {/* 列表视图 */}
        <TabsContent value="list" className="space-y-4">
          <Card className="border-none shadow-sm overflow-hidden bg-card">
            <CardHeader className="bg-gradient-to-r from-blue-700 to-blue-800 text-white py-3 px-6 shadow-md">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    人员异动记录
                  </CardTitle>
                  <CardDescription className="text-white/85">管理全公司的人员异动数据</CardDescription>
                </div>
                <div className="flex gap-2">
                  {selectedIds.length > 0 && (
                    <>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => setBatchEffectiveDialogOpen(true)}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        <Check className="mr-2 h-4 w-4" />
                        批量生效 ({selectedIds.length})
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setBatchDeleteDialogOpen(true)}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        批量删除 ({selectedIds.length})
                      </Button>
                    </>
                  )}
                  <Button variant="secondary" onClick={() => navigate('/personnel-changes/import')}>
                    <FileUp className="mr-2 h-4 w-4" />
                    导入
                  </Button>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="secondary" size="icon" title="列显示与排序">
                        <Columns className="h-4 w-4" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-64 p-3 shadow-xl">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between border-b pb-2">
                          <Label className="font-bold">显示列与排序</Label>
                          <span className="text-[10px] text-muted-foreground">可上下拖拽排序</span>
                        </div>
                        <div className="max-h-[400px] overflow-y-auto pr-1">
                          <Reorder.Group
                            axis="y"
                            values={currentColumnOrder}
                            onReorder={setColumnOrder}
                            className="space-y-1"
                          >
                            {currentColumnOrder.map((columnId) => {
                              const column = availableColumns.find(c => c.id === columnId);
                              if (!column) return null;
                              const isVisible = visibleColumns.includes(columnId);
                              
                              return (
                                <Reorder.Item
                                  key={columnId}
                                  value={columnId}
                                  className="flex items-center justify-between rounded-md border bg-card p-2 text-sm shadow-sm transition-colors hover:bg-accent/50 group"
                                >
                                  <div className="flex items-center gap-2 flex-1">
                                    <GripVertical className="h-3.5 w-3.5 text-muted-foreground/50 group-hover:text-muted-foreground cursor-grab active:cursor-grabbing" />
                                    <Checkbox
                                      id={`col-${columnId}`}
                                      checked={isVisible}
                                      onCheckedChange={(checked) => {
                                        if (checked) {
                                          setVisibleColumns([...visibleColumns, columnId]);
                                        } else {
                                          if (columnId === 'person_name') return;
                                          setVisibleColumns(visibleColumns.filter(id => id !== columnId));
                                        }
                                      }}
                                    />
                                    <Label
                                      htmlFor={`col-${columnId}`}
                                      className="cursor-pointer font-medium select-none truncate flex-1"
                                    >
                                      {column.label}
                                    </Label>
                                  </div>
                                </Reorder.Item>
                              );
                            })}
                          </Reorder.Group>
                        </div>
                        <div className="pt-2 border-t mt-2">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="w-full text-xs h-8"
                            onClick={() => {
                              setVisibleColumns(['person_name', 'change_type', 'effective_date', 'from_company', 'to_company']);
                              setColumnOrder(availableColumns.map(c => c.id));
                            }}
                          >
                            恢复默认设置
                          </Button>
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                  <Button 
                    variant="secondary" 
                    onClick={async () => {
                      if (selectedIds.length === 0) {
                        toast.error('请至少选择一条记录进行导出');
                        return;
                      }
                      setExporting(true);
                      try {
                        // 仅导出选中项
                        let query = supabase
                          .from('personnel_change')
                          .select('*')
                          .in('id', selectedIds);
                        
                        if (sortConfig) {
                          query = query.order(sortConfig.field as any, { ascending: sortConfig.order === 'asc' });
                        }
                        
                        const { data, error } = await query;
                        
                        if (error) throw error;
                        
                        setExportData(data || []);
                        setIsExportDialogOpen(true);
                      } catch (error) {
                        console.error('获取导出数据失败:', error);
                        toast.error('获取导出数据失败');
                      } finally {
                        setExporting(false);
                      }
                    }}
                    disabled={exporting}
                  >
                    {exporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                    导出选中项
                  </Button>
                  <Button variant="secondary" onClick={() => setImportDialogOpen(true)}>
                    <Upload className="mr-2 h-4 w-4" />
                    批量导入
                  </Button>
                  <Button onClick={handleAddChange}>
                    <Plus className="mr-2 h-4 w-4" />
                    新增变动
                  </Button>
                </div>
              </div>

              {/* 搜索栏 */}
              <div className="flex gap-2 mt-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-600" />
                    <Input
                      placeholder="搜索人员姓名..."
                      className="pl-8 bg-white text-gray-900"
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    />
                  </div>
                </div>
                <Select
                  value={filters.change_type || 'all'}
                  onValueChange={(v) => {
                    setFilters({ ...filters, change_type: v === 'all' ? undefined : v as ChangeType });
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-[150px] bg-white text-gray-900">
                    <SelectValue placeholder="变动类型" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部类型</SelectItem>
                    {CHANGE_TYPES.map(type => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="secondary" onClick={handleSearch}>
                  <Search className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="w-20">
                        <div className="flex items-center gap-2">
                          <Checkbox
                            checked={changes.length > 0 && changes.every(c => selectedIds.includes(c.id))}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                // 添加当前页所有未选中的 ID
                                const newIds = changes
                                  .map(c => c.id)
                                  .filter(id => !selectedIds.includes(id));
                                setSelectedIds([...selectedIds, ...newIds]);
                              } else {
                                // 移除当前页所有已选中的 ID
                                const pageIds = changes.map(c => c.id);
                                setSelectedIds(selectedIds.filter(id => !pageIds.includes(id)));
                              }
                            }}
                          />
                          <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">全选</span>
                        </div>
                      </TableHead>
                      {currentColumnOrder.filter(id => visibleColumns.includes(id)).map(id => {
                        const col = availableColumns.find(c => c.id === id);
                        if (!col) return null;
                        return (
                          <TableHead key={col.id}>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleSort(col.id)} 
                              className="h-8 px-2"
                            >
                              {col.label}
                              {getSortIcon(col.id)}
                            </Button>
                          </TableHead>
                        );
                      })}
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={visibleColumns.length + 2} className="text-center py-8">
                          <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                        </TableCell>
                      </TableRow>
                    ) : changes.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={visibleColumns.length + 2} className="text-center py-8 text-muted-foreground">
                          暂无数据
                        </TableCell>
                      </TableRow>
                    ) : (
                      changes.map((change) => (
                        <TableRow key={change.id}>
                          <TableCell>
                            <Checkbox
                              checked={selectedIds.includes(change.id)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setSelectedIds([...selectedIds, change.id]);
                                } else {
                                  setSelectedIds(selectedIds.filter(id => id !== change.id));
                                }
                              }}
                            />
                          </TableCell>
                          {currentColumnOrder.filter(id => visibleColumns.includes(id)).map(id => {
                            const col = availableColumns.find(c => c.id === id);
                            if (!col) return null;
                            let content: React.ReactNode = (change as any)[col.id];
                            
                            if (col.id === 'change_type') {
                              content = <Badge variant="outline">{change.change_type}</Badge>;
                            } else if (col.id === 'person_name') {
                              content = <span className="font-medium">{change.person_name}</span>;
                            } else if (col.id === 'id_card' && content) {
                              content = maskIdCard(content as string);
                            } else if (col.id === 'effective_date' || col.id === 'application_date' || col.id === 'end_date' || col.id === 'birth_date') {
                              content = content || '-';
                            } else if (typeof content === 'boolean') {
                              content = content ? '是' : '否';
                            } else if (!content) {
                              content = <span className="text-muted-foreground">-</span>;
                            }
                            
                            return <TableCell key={col.id}>{content}</TableCell>;
                          })}
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditChange(change)}
                                title="详情"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditChange(change)}
                                title="编辑"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setDeletingId(change.id);
                                  setDeleteDialogOpen(true);
                                }}
                                title="删除"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>


              {changes.length > 0 && changes.every(c => selectedIds.includes(c.id)) && selectedIds.length < total && (
                <div className="bg-primary/5 border border-primary/20 rounded-md p-2 text-center text-sm mt-2 animate-in fade-in slide-in-from-top-1">
                  已选择本页所有 <span className="font-bold">{changes.length}</span> 条记录。
                  <Button 
                    variant="link" 
                    className="h-auto p-0 px-2 font-bold" 
                    onClick={async () => {
                      setLoading(true);
                      try {
                        const { getAllPersonnelChangeIds } = await import('@/db/api');
                        const allIds = await getAllPersonnelChangeIds();
                        setSelectedIds(allIds);
                        toast.success(`已选择全部 ${allIds.length} 条记录`);
                      } catch (e) {
                        toast.error('选择全部失败');
                      } finally {
                        setLoading(false);
                      }
                    }}
                  >
                    选择全部 {total} 条记录
                  </Button>
                </div>
              )}

              <DataTablePagination
                page={page}
                total={total}
                pageSize={pageSize}
                onPageChange={setPage}
                selectedCount={selectedIds.length}
              />
          </CardContent>
        </Card>
        </TabsContent>

        {/* 统计看板视图 */}
        <TabsContent value="stats" className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : stats ? (
            <>
              {/* 统计卡片 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="border-none shadow-sm bg-primary/5">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">总变动数</CardTitle>
                    <Users className="h-4 w-4 text-primary" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.total_count}</div>
                  </CardContent>
                </Card>

                <Card className="border-none shadow-sm bg-primary/5">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">本月变动</CardTitle>
                    <TrendingUp className="h-4 w-4 text-primary" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {stats.by_month[stats.by_month.length - 1]?.count || 0}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* 按类型统计 */}
              <Card className="border-none shadow-sm overflow-hidden bg-card">
                <CardHeader className="bg-gradient-to-r from-blue-700 to-blue-800 text-white py-3 px-6">
                  <CardTitle className="text-base font-bold">变动类型分布</CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="space-y-2">
                    {Object.entries(stats.by_type).map(([type, count]) => (
                      <div key={type} className="flex items-center justify-between">
                        <span className="text-sm">{type}</span>
                        <div className="flex items-center gap-2">
                          <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary"
                              style={{ width: `${(count / stats.total_count) * 100}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium w-12 text-right">{count}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* 最近变动 */}
              <Card className="border-none shadow-sm overflow-hidden bg-card">
                <CardHeader className="bg-gradient-to-r from-blue-700 to-blue-800 text-white py-3 px-6">
                  <CardTitle className="text-base font-bold">最近变动记录</CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    {stats.recent_changes.map((change) => (
                      <div key={change.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex-1">
                          <div className="font-medium">{change.person_name}</div>
                          <div className="text-sm text-muted-foreground">
                            {change.change_type} · {change.effective_date}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          ) : null}
        </TabsContent>
      </Tabs>

      {/* 编辑对话框 */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isNewChange ? '新增变动记录' : '编辑变动记录'}</DialogTitle>
            <DialogDescription>
              填写人员异动的详细信息
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="change_type">变动类型 *</Label>
                <Select
                  value={editingChange?.change_type}
                  onValueChange={(v) => setEditingChange({ ...editingChange, change_type: v as ChangeType })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CHANGE_TYPES.map(type => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 flex flex-col">
                <Label htmlFor="person_name" className="mb-2">人员姓名 *</Label>
                <Popover open={personSearchOpen} onOpenChange={setPersonSearchOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={personSearchOpen}
                      className="justify-between"
                    >
                      {editingChange?.person_name || "选择人员..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] p-0" align="start">
                    <Command shouldFilter={false} className="border-none shadow-none ring-0">
                      <CommandInput 
                        placeholder="搜索姓名..." 
                        onValueChange={(v) => handleSearchPersons(v)}
                        className="focus:ring-0 focus:border-none border-none outline-none"
                      />
                      <CommandEmpty>
                        <div className="py-6 text-center text-sm">
                          <p className="text-muted-foreground mb-2">
                            {personSearchLoading ? "正在搜索..." : "未找到人员"}
                          </p>
                          {!personSearchLoading && (
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="h-8"
                              onClick={() => {
                                setEditDialogOpen(false);
                                navigate('/persons/new', { state: { from: '/personnel-changes' } });
                              }}
                            >
                              <UserPlus className="mr-2 h-4 w-4" />
                              新增人员
                            </Button>
                          )}
                        </div>
                      </CommandEmpty>
                      <CommandGroup>
                        {persons.map((person) => (
                          <CommandItem
                            key={person.id}
                            value={person.id}
                            onSelect={() => handleSelectPerson(person)}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                editingChange?.person_id === person.id ? "opacity-100" : "opacity-0"
                              )}
                            />
                            <div className="flex flex-col">
                              <span>{person.name}</span>
                              <span className="text-xs text-muted-foreground">{person.company_name} - {person.department}</span>
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 border-b pb-4">
              <div className="space-y-2">
                <Label htmlFor="from_company">原单位</Label>
                <Input
                  id="from_company"
                  value={editingChange?.from_company || ''}
                  readOnly
                  className="bg-muted"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="from_department">原部门</Label>
                <Input
                  id="from_department"
                  value={editingChange?.from_department || ''}
                  readOnly
                  className="bg-muted"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="from_position">原岗位</Label>
                <Input
                  id="from_position"
                  value={editingChange?.from_position || ''}
                  readOnly
                  className="bg-muted"
                />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="to_company">新单位</Label>
                <Select
                  value={editingChange?.to_company || ''}
                  onValueChange={(v) => setEditingChange({ ...editingChange, to_company: v, to_department: '', to_position: '' })}
                >
                  <SelectTrigger id="to_company">
                    <SelectValue placeholder="选择新单位" />
                  </SelectTrigger>
                  <SelectContent>
                    {staffingOrgs.length > 0 ? staffingOrgs.map(org => (
                      <SelectItem key={org} value={org}>{org}</SelectItem>
                    )) : <div className="p-2 text-sm text-muted-foreground">无可用单位</div>}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="to_department">新部门</Label>
                <Select
                  value={editingChange?.to_department || ''}
                  onValueChange={(v) => setEditingChange({ ...editingChange, to_department: v, to_position: '' })}
                  disabled={!editingChange?.to_company}
                >
                  <SelectTrigger id="to_department">
                    <SelectValue placeholder="选择新部门" />
                  </SelectTrigger>
                  <SelectContent>
                    {staffingDepts.length > 0 ? staffingDepts.map(dept => (
                      <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                    )) : <div className="p-2 text-sm text-muted-foreground">该单位下无部门</div>}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="to_position">新岗位</Label>
                <Select
                  value={editingChange?.to_position || ''}
                  onValueChange={(v) => setEditingChange({ ...editingChange, to_position: v })}
                  disabled={!editingChange?.to_department}
                >
                  <SelectTrigger id="to_position">
                    <SelectValue placeholder="选择新岗位" />
                  </SelectTrigger>
                  <SelectContent>
                    {staffingPositions.length > 0 ? staffingPositions.map(pos => (
                      <SelectItem key={pos} value={pos}>{pos}</SelectItem>
                    )) : <div className="p-2 text-sm text-muted-foreground">该部门下无岗位</div>}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="to_level">新职级</Label>
                <Input
                  id="to_level"
                  value={editingChange?.to_level || ''}
                  onChange={(e) => setEditingChange({ ...editingChange, to_level: e.target.value })}
                  placeholder="如 L1, L2..."
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="application_date">申请日期</Label>
                <DatePicker
                  value={editingChange?.application_date || ''}
                  onChange={(v) => setEditingChange({ ...editingChange, application_date: v })}
                  formatStr="xxxx.xx.xx"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="effective_date">生效日期 *</Label>
                <DatePicker
                  value={editingChange?.effective_date || ''}
                  onChange={(v) => setEditingChange({ ...editingChange, effective_date: v })}
                  formatStr="xxxx.xx.xx"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="change_reason">变动原因</Label>
              <Textarea
                id="change_reason"
                value={editingChange?.change_reason || ''}
                onChange={(e) => setEditingChange({ ...editingChange, change_reason: e.target.value })}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="remark">备注</Label>
              <Textarea
                id="remark"
                value={editingChange?.remark || ''}
                onChange={(e) => setEditingChange({ ...editingChange, remark: e.target.value })}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSaveChange} disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              此操作将永久删除该变动记录，是否继续？
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteChange}>确认删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 批量删除确认对话框 */}
      <AlertDialog open={batchDeleteDialogOpen} onOpenChange={setBatchDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认批量删除</AlertDialogTitle>
            <AlertDialogDescription>
              此操作将永久删除选中的 {selectedIds.length} 条变动记录，是否继续？
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleBatchDelete}>确认删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* 批量生效确认对话框 */}
      <AlertDialog open={batchEffectiveDialogOpen} onOpenChange={setBatchEffectiveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认批量生效</AlertDialogTitle>
            <AlertDialogDescription>
              此操作将同步选中的 {selectedIds.length} 条变动记录到人员档案，并自动生成相应的工作经历或岗位变动记录。是否继续？
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleBatchEffective} className="bg-green-600 hover:bg-green-700">确认生效</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <ExportExcelDialog
        open={isExportDialogOpen}
        onOpenChange={setIsExportDialogOpen}
        data={exportData}
        totalCount={exportData.length}
        columns={currentColumnOrder.map(id => availableColumns.find(c => c.id === id)!).filter(Boolean)}
        filename="人员异动记录表"
        sheetName="变动记录"
        onPrepareRow={(item, selectedColumns) => {
          const row: any = { '序号': exportData.indexOf(item) + 1 };
          selectedColumns.forEach(col => {
            let val = (item as any)[col.id];
            
            // 数据脱敏
            if (col.id === 'id_card' && val) {
              val = maskIdCard(val);
            }
            
            // 格式化布尔值
            if (val === true) val = '是';
            else if (val === false) val = '否';
            // 处理空值
            else if (val === null || val === undefined) val = '';
            
            row[col.label] = val;
          });
          return row;
        }}
        rosterType="personnel_change"
        showTemplates={false}
        quickSelections={QUICK_SELECTIONS}
        defaultSelectAll={false}
      />

      <ChangeTypeSelectionDialog 
        open={typeSelectionOpen} 
        onOpenChange={setTypeSelectionOpen} 
        onSelect={handleSelectType} 
      />

      <DimissionFormDialog
        open={dimissionFormOpen}
        onOpenChange={(open) => {
          setDimissionFormOpen(open);
          if (!open) {
            setEditingChange(null);
          }
        }}
        persons={persons}
        onSearchPersons={handleSearchPersons}
        onLoadingPersons={personSearchLoading}
        editingData={editingChange as PersonnelChange}
        onSubmit={async (values: DimissionFormValues) => {
          setLoading(true);
          try {
            // 数据清理：空字符串转为 null，并转换日期格式
            const dateFields = ['application_date', 'effective_date'];
            const sanitizedValues = Object.entries(values).reduce((acc, [key, value]) => {
              if (value === '') {
                acc[key] = null;
              } else if (dateFields.includes(key) && typeof value === 'string') {
                acc[key] = parseDateFromDisplay(value);
              } else {
                acc[key] = value;
              }
              return acc;
            }, {} as any);

            let saved;
            if (editingChange && editingChange.id) {
              saved = await updatePersonnelChange(editingChange.id, { ...sanitizedValues, approval_status: '已生效' });
              toast.success('离职登记已更新');
            } else {
              saved = await createPersonnelChange({
                ...sanitizedValues,
                change_type: '离职',
                approval_status: '已生效',
              });
              toast.success('离职登记已提交');
            }
            
            if (saved?.id) {
              try {
                await markPersonnelChangeEffective(saved.id);
              } catch (err) {
                console.error('同步人员离职状态失败:', err);
              }
            }
            setDimissionFormOpen(false);
            setEditingChange(null);
            loadChanges();
          } catch (error: any) {
            console.error('提交离职登记失败:', error);
            toast.error(`提交失败: ${error.message || '未知错误'}`);
          } finally {
            setLoading(false);
          }
        }}
      />
      <EntryFormDialog
        open={entryFormOpen}
        onOpenChange={(open) => {
          setEntryFormOpen(open);
          if (!open) {
            setEditingChange(null);
          }
        }}
        onSubmit={async (values: EntryFormValues) => {
          setLoading(true);
          try {
            // 数据清理：空字符串转为 null，并转换日期格式
            const dateFields = ['birth_date', 'effective_date'];
            const sanitizedValues = Object.entries(values).reduce((acc, [key, value]) => {
              if (value === '') {
                acc[key] = null;
              } else if (dateFields.includes(key) && typeof value === 'string' && value) {
                acc[key] = parseDateFromDisplay(value);
              } else {
                acc[key] = value;
              }
              return acc;
            }, {} as any);

            const data = {
              ...sanitizedValues,
              change_type: '入职',
              approval_status: '已生效'
            };
            
            let saved;
            if (editingChange?.id) {
              saved = await updatePersonnelChange(editingChange.id, { ...data, approval_status: '已生效' });
              toast.success('更新入职登记成功');
            } else {
              saved = await createPersonnelChange(data);
              toast.success('入职登记成功');
            }

            if (saved?.id) {
              try {
                await markPersonnelChangeEffective(saved.id);
              } catch (err) {
                console.error('同步人员入职信息失败:', err);
              }
            }
            setEntryFormOpen(false);
            loadChanges();
          } catch (error) {
            console.error('保存入职登记失败:', error);
            toast.error(`操作失败: ${(error as Error).message}`);
          } finally {
            setLoading(false);
          }
        }}
        editingData={editingChange as PersonnelChange}
      />
      <InternalTransferFormDialog
        open={internalTransferFormOpen}
        onOpenChange={(open) => {
          setInternalTransferFormOpen(open);
          if (!open) {
            setEditingChange(null);
          }
        }}
        persons={persons}
        onSearchPersons={handleSearchPersons}
        onLoadingPersons={personSearchLoading}
        onSubmit={async (values: InternalTransferFormValues) => {
          setLoading(true);
          try {
            // 数据清理
            const dateFields = ['effective_date'];
            const sanitizedValues = Object.entries(values).reduce((acc, [key, value]) => {
              if (value === '') {
                acc[key] = null;
              } else if (dateFields.includes(key) && typeof value === 'string' && value) {
                acc[key] = parseDateFromDisplay(value);
              } else {
                acc[key] = value;
              }
              return acc;
            }, {} as any);

            const data = {
              ...sanitizedValues,
              change_type: '内部调动',
              approval_status: '已生效'
            };
            
            let saved;
            if (editingChange?.id) {
              saved = await updatePersonnelChange(editingChange.id, { ...data, approval_status: '已生效' });
              toast.success('更新调动记录成功');
            } else {
              saved = await createPersonnelChange(data);
              toast.success('发起调动申请成功');
            }

            if (saved?.id) {
              try {
                await markPersonnelChangeEffective(saved.id);
              } catch (err) {
                console.error('同步人员调动信息失败:', err);
              }
            }
            setInternalTransferFormOpen(false);
            loadChanges();
          } catch (error) {
            console.error('保存调动申请失败:', error);
            toast.error(`操作失败: ${(error as Error).message}`);
          } finally {
            setLoading(false);
          }
        }}
        editingData={editingChange as PersonnelChange}
      />
      <SecondmentFormDialog
        open={secondmentFormOpen}
        onOpenChange={(open) => {
          setSecondmentFormOpen(open);
          if (!open) {
            setEditingChange(null);
          }
        }}
        persons={persons}
        onSearchPersons={handleSearchPersons}
        onLoadingPersons={personSearchLoading}
        onSubmit={async (values: SecondmentFormValues) => {
          setLoading(true);
          try {
            // 数据清理
            const dateFields = ['effective_date', 'end_date'];
            const sanitizedValues = Object.entries(values).reduce((acc, [key, value]) => {
              if (value === '') {
                acc[key] = null;
              } else if (dateFields.includes(key) && typeof value === 'string' && value) {
                acc[key] = parseDateFromDisplay(value);
              } else {
                acc[key] = value;
              }
              return acc;
            }, {} as any);

            const data = {
              ...sanitizedValues,
              change_type: '借调',
              approval_status: '已生效'
            };
            
            let saved;
            if (editingChange?.id) {
              saved = await updatePersonnelChange(editingChange.id, { ...data, approval_status: '已生效' });
              toast.success('更新借调记录成功');
            } else {
              saved = await createPersonnelChange(data);
              toast.success('借调登记成功');
            }

            if (saved?.id) {
              try {
                await markPersonnelChangeEffective(saved.id);
              } catch (err) {
                console.error('同步人员借调信息失败:', err);
              }
            }
            setSecondmentFormOpen(false);
            loadChanges();
          } catch (error) {
            console.error('保存借调登记失败:', error);
            toast.error(`操作失败: ${(error as Error).message}`);
          } finally {
            setLoading(false);
          }
        }}
        editingData={editingChange as PersonnelChange}
      />
      <PartTimeFormDialog
        open={partTimeFormOpen}
        onOpenChange={(open) => {
          setPartTimeFormOpen(open);
          if (!open) {
            setEditingChange(null);
          }
        }}
        persons={persons}
        onSearchPersons={handleSearchPersons}
        onLoadingPersons={personSearchLoading}
        onSubmit={async (values: PartTimeFormValues) => {
          setLoading(true);
          try {
            // 数据清理
            const dateFields = ['effective_date', 'end_date'];
            const sanitizedValues = Object.entries(values).reduce((acc, [key, value]) => {
              if (value === '') {
                acc[key] = null;
              } else if (dateFields.includes(key) && typeof value === 'string' && value) {
                acc[key] = parseDateFromDisplay(value);
              } else {
                acc[key] = value;
              }
              return acc;
            }, {} as any);

            const data = {
              ...sanitizedValues,
              change_type: '兼职',
              approval_status: '已生效'
            };
            
            let saved;
            if (editingChange?.id) {
              saved = await updatePersonnelChange(editingChange.id, { ...data, approval_status: '已生效' });
              toast.success('更新兼职记录成功');
            } else {
              saved = await createPersonnelChange(data);
              toast.success('兼职登记成功');
            }

            if (saved?.id) {
              try {
                await markPersonnelChangeEffective(saved.id);
              } catch (err) {
                console.error('同步人员兼职信息失败:', err);
              }
            }
            setPartTimeFormOpen(false);
            loadChanges();
          } catch (error) {
            console.error('保存兼职登记失败:', error);
            toast.error(`操作失败: ${(error as Error).message}`);
          } finally {
            setLoading(false);
          }
        }}
        editingData={editingChange as PersonnelChange}
      />




      <PersonnelChangeImportDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        onImportSuccess={() => {
          loadChanges();
          loadStats();
        }}
      />
    </div>
  );
}

function CascadingOrgSelect({ 
  control, 
  prefix, // "from" or "to"
  labelPrefix = "" // e.g. "变动后"
}: { 
  control: any; 
  prefix: "from" | "to";
  labelPrefix?: string;
}) {
  const companyField = `${prefix}_company`;
  const departmentField = `${prefix}_department`;
  const positionField = `${prefix}_position`;

  const [orgs, setOrgs] = useState<string[]>([]);
  const [depts, setDepts] = useState<string[]>([]);
  const [positions, setPositions] = useState<string[]>([]);

  // Watch company and department to trigger updates
  const companyValue = useFormContext().watch(companyField);
  const departmentValue = useFormContext().watch(departmentField);

  useEffect(() => {
    getStaffingOrgs().then(setOrgs);
  }, []);

  useEffect(() => {
    if (companyValue && companyValue !== '') {
      getStaffingDepts(companyValue).then(setDepts);
    } else {
      setDepts([]);
    }
  }, [companyValue]);

  useEffect(() => {
    if (companyValue && departmentValue && companyValue !== '' && departmentValue !== '') {
      getStaffingPositions(companyValue, departmentValue).then(setPositions);
    } else {
      setPositions([]);
    }
  }, [companyValue, departmentValue]);

  return (
    <>
      <FormField
        control={control}
        name={companyField}
        render={({ field }) => (
          <FormItem>
            <FormLabel>{labelPrefix}单位</FormLabel>
            <Select onValueChange={field.onChange} value={field.value || undefined}>
              <FormControl>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder={`选择${labelPrefix}单位`} />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {orgs.map(org => (
                  <SelectItem key={org} value={org}>{org}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name={departmentField}
        render={({ field }) => (
          <FormItem>
            <FormLabel>{labelPrefix}部门</FormLabel>
            <Select onValueChange={field.onChange} value={field.value || undefined} disabled={!companyValue}>
              <FormControl>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder={`选择${labelPrefix}部门`} />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {depts.map(dept => (
                  <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name={positionField}
        render={({ field }) => (
          <FormItem>
            <FormLabel>{labelPrefix}岗位</FormLabel>
            <Select onValueChange={field.onChange} value={field.value || undefined} disabled={!departmentValue}>
              <FormControl>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder={`选择${labelPrefix}岗位`} />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {positions.map(pos => (
                  <SelectItem key={pos} value={pos}>{pos}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
}

function CascadingOrgTableRows({ 
  control, 
  prefix, // "from" or "to"
  labelPrefix = "" // e.g. "原" or "新"
}: { 
  control: any; 
  prefix: "from" | "to";
  labelPrefix?: string;
}) {
  const companyField = `${prefix}_company`;
  const departmentField = `${prefix}_department`;
  const positionField = `${prefix}_position`;

  const [orgs, setOrgs] = useState<string[]>([]);
  const [depts, setDepts] = useState<string[]>([]);
  const [positions, setPositions] = useState<string[]>([]);

  const companyValue = useFormContext().watch(companyField);
  const departmentValue = useFormContext().watch(departmentField);

  useEffect(() => { getStaffingOrgs().then(setOrgs); }, []);
  useEffect(() => {
    if (companyValue && companyValue !== '') {
      getStaffingDepts(companyValue).then(setDepts);
    } else {
      setDepts([]);
    }
  }, [companyValue]);
  useEffect(() => {
    if (companyValue && departmentValue && companyValue !== '' && departmentValue !== '') {
      getStaffingPositions(companyValue, departmentValue).then(setPositions);
    } else {
      setPositions([]);
    }
  }, [companyValue, departmentValue]);

  return (
    <>
      <FormRow>
        <FormLabelCell>{labelPrefix}工作单位</FormLabelCell>
        <FormValueCell colSpan={7}>
          <FormField
            control={control}
            name={companyField}
            render={({ field }) => (
              <FormItem className="space-y-0">
                <Select onValueChange={field.onChange} value={field.value || undefined}>
                  <FormControl>
                    <SelectTrigger className="border-0 h-9 px-4 focus:ring-0 shadow-none hover:bg-transparent">
                      <SelectValue placeholder={`选择${labelPrefix}工作单位`} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {orgs.map(org => <SelectItem key={org} value={org}>{org}</SelectItem>)}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />
        </FormValueCell>
      </FormRow>
      <FormRow>
        <FormLabelCell>{labelPrefix}部门</FormLabelCell>
        <FormValueCell colSpan={3}>
           <FormField
            control={control}
            name={departmentField}
            render={({ field }) => (
              <FormItem className="space-y-0">
                <Select onValueChange={field.onChange} value={field.value || undefined} disabled={!companyValue}>
                  <FormControl>
                    <SelectTrigger className="border-0 h-9 px-4 focus:ring-0 shadow-none hover:bg-transparent">
                      <SelectValue placeholder={`选择${labelPrefix}部门`} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {depts.map(dept => <SelectItem key={dept} value={dept}>{dept}</SelectItem>)}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />
        </FormValueCell>
        <FormLabelCell>{labelPrefix}岗位</FormLabelCell>
        <FormValueCell colSpan={3}>
           <FormField
            control={control}
            name={positionField}
            render={({ field }) => (
              <FormItem className="space-y-0">
                <Select onValueChange={field.onChange} value={field.value || undefined} disabled={!departmentValue}>
                  <FormControl>
                    <SelectTrigger className="border-0 h-9 px-4 focus:ring-0 shadow-none hover:bg-transparent">
                      <SelectValue placeholder={`选择${labelPrefix}岗位`} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {positions.map(pos => <SelectItem key={pos} value={pos}>{pos}</SelectItem>)}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />
        </FormValueCell>
      </FormRow>
    </>
  );
}

function ChangeTypeSelectionDialog({ open, onOpenChange, onSelect }: { open: boolean; onOpenChange: (open: boolean) => void; onSelect: (type: string) => void }) {
  const types = [
    { name: '入职', icon: UserPlus, color: 'text-green-500' },
    { name: '离职', icon: UserMinus, color: 'text-red-500' },
    { name: '内部调动', icon: RefreshCcw, color: 'text-blue-500' },
    { name: '借调', icon: Share2, color: 'text-purple-500' },
    { name: '兼职', icon: Briefcase, color: 'text-orange-500' },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>选择变动类型</DialogTitle>
          <DialogDescription>请选择人员变动类型</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-5 gap-4 py-6">
          {types.map((type) => (
            <button
              key={type.name}
              onClick={() => onSelect(type.name)}
              className="flex flex-col items-center justify-center p-6 border-2 border-border rounded-lg hover:border-primary hover:bg-accent transition-all group"
            >
              <div className={cn("w-16 h-16 mb-3 flex items-center justify-center rounded-full bg-muted group-hover:bg-background", type.color)}>
                <type.icon className="w-8 h-8" />
              </div>
              <span className="text-sm font-medium">{type.name}</span>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DimissionFormDialog({ 
  open, 
  onOpenChange, 
  persons, 
  onSearchPersons, 
  onLoadingPersons, 
  onSubmit,
  editingData
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void; 
  persons: Person[]; 
  onSearchPersons: (query: string) => void; 
  onLoadingPersons: boolean;
  onSubmit: (values: DimissionFormValues) => void;
  editingData?: PersonnelChange | null;
}) {
  const { 
    getRootProps, 
    getInputProps, 
    isDragActive, 
    files, 
    setFiles, 
    onUpload, 
    loading: uploading,
    successes,
    open: openDropzone
  } = useSupabaseUpload({
    bucketName: 'documents',
    path: 'personnel-changes',
    supabase,
    maxFiles: 5,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp']
  });

  const form = useForm<DimissionFormValues>({
    resolver: zodResolver(dimissionSchema),
    defaultValues: {
      person_id: '',
      person_name: '',
      from_company: '',
      from_department: '',
      from_position: '',
      effective_date: '',
      work_months_current_year: undefined,
      person_nature: '',
      dimission_type: '',
      dimission_reason_detail: '',
      application_date: '',
      attachments: [],
    },
  });

  const [personSearchOpen, setPersonSearchOpen] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);

  // 当编辑数据变化或打开对话框时，重置表单
  useEffect(() => {
    if (open) {
      if (editingData) {
        form.reset({
          person_id: editingData.person_id || '',
          person_name: editingData.person_name || '',
          from_company: editingData.from_company || '',
          from_department: editingData.from_department || '',
          from_position: editingData.from_position || '',
          effective_date: editingData.effective_date ? formatDateToDisplay(editingData.effective_date, 'xxxx.xx.xx') : '',
          work_months_current_year: editingData.work_months_current_year,
          person_nature: editingData.person_nature || '',
          dimission_type: editingData.dimission_type || '',
          dimission_reason_detail: editingData.dimission_reason_detail || '',
          application_date: editingData.application_date ? formatDateToDisplay(editingData.application_date, 'xxxx.xx.xx') : '',
          attachments: editingData.attachments as string[] || [],
        });
      } else {
        form.reset({
          person_id: '',
          person_name: '',
          from_company: '',
          from_department: '',
          from_position: '',
          effective_date: '',
          work_months_current_year: undefined,
          person_nature: '',
          dimission_type: '',
          dimission_reason_detail: '',
          application_date: '',
          attachments: [],
        });
      }
      setFiles([]);
    }
  }, [open, editingData, form]);

  const handleSelectPerson = (person: Person) => {
    setSelectedPerson(person);
    form.setValue('person_id', person.id);
    form.setValue('person_name', person.name);
    form.setValue('from_company', person.company_name || '');
    form.setValue('from_department', person.department || '');
    form.setValue('from_position', person.current_position || '');
    form.setValue('person_nature', person.identity_type || '');
    setPersonSearchOpen(false);
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    onSubmit(values);
    form.reset();
    setFiles([]);
    setSelectedPerson(null);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-bold">离职登记</DialogTitle>
          <DialogDescription className="text-center">请填写人员离职登记详细信息</DialogDescription>
        </DialogHeader>
        <FormProvider {...form}>
          <form onSubmit={handleSubmit} className="space-y-6 pt-4">
            <div className="grid grid-cols-2 gap-x-8 gap-y-4">
              <FormField
                control={form.control}
                name="person_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>姓名 <span className="text-destructive">*</span></FormLabel>
                    <Popover open={personSearchOpen} onOpenChange={setPersonSearchOpen}>
                      <FormControl>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            className={cn("w-full justify-between h-10", !field.value && "text-muted-foreground")}
                            disabled={!!editingData}
                          >
                            {field.value || "点击选择用户"}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                      </FormControl>
                      <PopoverContent className="w-[400px] p-0">
                        <Command>
                          <CommandInput 
                            placeholder="搜索人员..." 
                            onValueChange={onSearchPersons}
                          />
                          <CommandEmpty>
                            {onLoadingPersons ? '搜索中...' : '未找到人员'}
                          </CommandEmpty>
                          <CommandGroup>
                            {persons.map((person) => (
                              <CommandItem
                                key={person.id}
                                value={person.name}
                                onSelect={() => handleSelectPerson(person)}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selectedPerson?.id === person.id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {person.name} - {person.department}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <CascadingOrgSelect control={form.control} prefix="from" labelPrefix="离职时" />

              <FormField
                control={form.control}
                name="effective_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>离职日期</FormLabel>
                    <FormControl>
                      <DatePicker
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="选择日期"
                        formatStr="xxxx.xx.xx"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="work_months_current_year"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>当年度工作月份</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        value={field.value ?? ''} 
                        onChange={(e) => field.onChange(e.target.value === '' ? null : Number(e.target.value))}
                        className="h-10" 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="person_nature"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>人员性质</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value ?? undefined}>
                      <FormControl>
                        <SelectTrigger className="h-10">
                          <SelectValue placeholder="请选择" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="原A类">原A类</SelectItem>
                        <SelectItem value="原B类">原B类</SelectItem>
                        <SelectItem value="合同制">合同制</SelectItem>
                        <SelectItem value="市场化">市场化</SelectItem>
                        <SelectItem value="劳务派遣">劳务派遣</SelectItem>
                        <SelectItem value="项目用工">项目用工</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="dimission_type"
                render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>离职类型 <span className="text-destructive">*</span></FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-10">
                          <SelectValue placeholder="请选择" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="辞职">辞职</SelectItem>
                        <SelectItem value="辞退">辞退</SelectItem>
                        <SelectItem value="合同到期">合同到期</SelectItem>
                        <SelectItem value="开除">开除</SelectItem>
                        <SelectItem value="退休">退休</SelectItem>
                        <SelectItem value="其它">其它</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="dimission_reason_detail"
                render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>详细离职原因</FormLabel>
                    <FormControl>
                      <Textarea 
                        value={field.value ?? ''}
                        onChange={field.onChange}
                        placeholder="请输入详细离职原因" 
                        className="min-h-[100px] resize-none" 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="application_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>申请日期</FormLabel>
                    <FormControl>
                      <DatePicker
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="选择日期"
                        formatStr="xxxx.xx.xx"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>取消</Button>
              <Button type="submit">确定</Button>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
}

function EntryFormDialog({ 
  open, 
  onOpenChange, 
  onSubmit,
  editingData
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void; 
  onSubmit: (values: EntryFormValues) => void; 
  editingData?: PersonnelChange | null;
}) {
  const form = useForm<EntryFormValues>({
    resolver: zodResolver(entrySchema),
    defaultValues: {
      person_name: '',
      gender: '男',
      birth_date: '',
      id_card: '',
      mobile: '',
      political_status: '群众',
      native_place: '',
      home_address: '',
      effective_date: formatDateToDisplay(new Date().toISOString(), 'xxxx.xx.xx'),
      to_company: '',
      to_department: '',
      to_position: '',
      salary_package: '',
      recruitment_reason: '',
      remark: '',
      attachments: [],
    }
  });

  useEffect(() => {
    if (open) {
      if (editingData) {
        form.reset({
          person_name: editingData.person_name || '',
          gender: editingData.gender || '男',
          birth_date: editingData.birth_date ? formatDateToDisplay(editingData.birth_date, 'xxxx.xx.xx') : '',
          id_card: editingData.id_card || '',
          mobile: editingData.mobile || '',
          political_status: editingData.political_status || '群众',
          native_place: editingData.native_place || '',
          home_address: editingData.home_address || '',
          effective_date: editingData.effective_date ? formatDateToDisplay(editingData.effective_date, 'xxxx.xx.xx') : '',
          to_company: editingData.to_company || '',
          to_department: editingData.to_department || '',
          to_position: editingData.to_position || '',
          salary_package: editingData.salary_package || '',
          recruitment_reason: editingData.recruitment_reason || '',
          remark: editingData.remark || '',
          attachments: editingData.attachments as string[] || [],
        });
      } else {
        form.reset({
          person_name: '',
          gender: '男',
          birth_date: '',
          id_card: '',
          mobile: '',
          political_status: '群众',
          native_place: '',
          home_address: '',
          effective_date: formatDateToDisplay(new Date().toISOString(), 'xxxx.xx.xx'),
          to_company: '',
          to_department: '',
          to_position: '',
          salary_package: '',
          recruitment_reason: '',
          remark: '',
          attachments: [],
        });
      }
    }
  }, [open, editingData, form]);

  const handleSubmit = form.handleSubmit((values) => {
    onSubmit(values);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-bold">入职登记</DialogTitle>
          <DialogDescription className="text-center">请填写人员入职登记详细信息</DialogDescription>
        </DialogHeader>
        <FormProvider {...form}>
          <form onSubmit={handleSubmit} className="space-y-6 pt-4">
            <div className="grid grid-cols-2 gap-x-8 gap-y-4">
              <FormField
                control={form.control}
                name="person_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>姓名 <span className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <Input {...field} className="h-10" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <CascadingOrgSelect control={form.control} prefix="to" labelPrefix="入职" />

              <FormField
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>性别</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || undefined}>
                      <FormControl>
                        <SelectTrigger className="h-10">
                          <SelectValue placeholder="选择性别" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="男">男</SelectItem>
                        <SelectItem value="女">女</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="birth_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>出生日期</FormLabel>
                    <FormControl>
                      <DatePicker
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="选择日期"
                        formatStr="xxxx.xx.xx"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="id_card"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>身份证号码</FormLabel>
                    <FormControl>
                      <Input value={field.value ?? ''} onChange={field.onChange} className="h-10" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="mobile"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>电话号码</FormLabel>
                    <FormControl>
                      <Input value={field.value ?? ''} onChange={field.onChange} className="h-10" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="political_status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>政治面貌</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || undefined}>
                      <FormControl>
                        <SelectTrigger className="h-10">
                          <SelectValue placeholder="选择政治面貌" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="中共党员">中共党员</SelectItem>
                        <SelectItem value="共青团员">共青团员</SelectItem>
                        <SelectItem value="民主党派">民主党派</SelectItem>
                        <SelectItem value="群众">群众</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="native_place"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>籍贯</FormLabel>
                    <FormControl>
                      <Input value={field.value ?? ''} onChange={field.onChange} className="h-10" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="home_address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>家庭住址</FormLabel>
                    <FormControl>
                      <Input value={field.value ?? ''} onChange={field.onChange} className="h-10" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="person_nature"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>编制身份</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || undefined}>
                      <FormControl>
                        <SelectTrigger className="h-10">
                          <SelectValue placeholder="选择编制身份" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="原A类">原A类</SelectItem>
                        <SelectItem value="原B类">原B类</SelectItem>
                        <SelectItem value="合同制">合同制</SelectItem>
                        <SelectItem value="市场化">市场化</SelectItem>
                        <SelectItem value="劳务派遣">劳务派遣</SelectItem>
                        <SelectItem value="项目用工">项目用工</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="effective_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>入职时间 <span className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <DatePicker
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="选择日期"
                        formatStr="xxxx.xx.xx"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="salary_package"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>薪酬待遇</FormLabel>
                    <FormControl>
                      <Input value={field.value ?? ''} onChange={field.onChange} className="h-10" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="recruitment_reason"
                render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>招聘理由</FormLabel>
                    <FormControl>
                      <Input value={field.value ?? ''} onChange={field.onChange} className="h-10" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="remark"
                render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>备注</FormLabel>
                    <FormControl>
                      <Textarea 
                        value={field.value ?? ''}
                        onChange={field.onChange}
                        placeholder="请输入备注" 
                        className="min-h-[80px] resize-none" 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>取消</Button>
              <Button type="submit">确定</Button>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
}


function InternalTransferFormDialog({ 
  open, 
  onOpenChange, 
  persons, 
  onSearchPersons, 
  onLoadingPersons, 
  onSubmit,
  editingData
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void; 
  persons: Person[]; 
  onSearchPersons: (query: string) => void; 
  onLoadingPersons: boolean;
  onSubmit: (values: InternalTransferFormValues) => void; 
  editingData?: PersonnelChange | null;
}) {
  const [personSearchOpen, setPersonSearchOpen] = useState(false);
  const form = useForm<InternalTransferFormValues>({
    resolver: zodResolver(internalTransferSchema),
    defaultValues: {
      person_id: '',
      person_name: '',
      gender: '男',
      birth_date: '',
      onboarding_date: '',
      current_job_type: '',
      salary_level: '',
      household_registration_type: '',
      original_contract_term: '',
      from_company: '',
      from_department: '',
      from_position: '',
      home_address: '',
      to_company: '',
      to_department: '',
      to_position: '',
      effective_date: formatDateToDisplay(new Date().toISOString(), 'xxxx.xx.xx'),
      change_reason: '',
      family_members: [
        { name: '', gender: '男', relationship: '', company: '' },
      ],
      remark: '',
      attachments: [],
    }
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "family_members"
  });

  useEffect(() => {
    if (open) {
      if (editingData) {
        form.reset({
          person_id: editingData.person_id || '',
          person_name: editingData.person_name || '',
          gender: editingData.gender || '男',
          birth_date: editingData.birth_date ? formatDateToDisplay(editingData.birth_date, 'xxxx.xx.xx') : '',
          onboarding_date: editingData.onboarding_date ? formatDateToDisplay(editingData.onboarding_date, 'xxxx.xx.xx') : '',
          current_job_type: editingData.current_job_type || '',
          salary_level: editingData.salary_level || '',
          household_registration_type: editingData.household_registration_type || '',
          original_contract_term: editingData.original_contract_term || '',
          from_company: editingData.from_company || '',
          from_department: editingData.from_department || '',
          from_position: editingData.from_position || '',
          home_address: editingData.home_address || '',
          to_company: editingData.to_company || '',
          to_department: editingData.to_department || '',
          to_position: editingData.to_position || '',
          effective_date: editingData.effective_date ? formatDateToDisplay(editingData.effective_date, 'xxxx.xx.xx') : '',
          change_reason: editingData.change_reason || '',
          family_members: editingData.family_members || [
            { name: '', gender: '男', relationship: '', company: '' },
          ],
          remark: editingData.remark || '',
          attachments: editingData.attachments as string[] || [],
        });
      } else {
        form.reset({
          person_id: '',
          person_name: '',
          gender: '男',
          birth_date: '',
          onboarding_date: '',
          current_job_type: '',
          salary_level: '',
          household_registration_type: '',
          original_contract_term: '',
          from_company: '',
          from_department: '',
          from_position: '',
          home_address: '',
          to_company: '',
          to_department: '',
          to_position: '',
          effective_date: formatDateToDisplay(new Date().toISOString(), 'xxxx.xx.xx'),
          change_reason: '',
          family_members: [
            { name: '', gender: '男', relationship: '', company: '' },
          ],
          remark: '',
          attachments: [],
        });
      }
    }
  }, [open, editingData, form]);

  const handleSelectPerson = (person: Person) => {
    form.setValue('person_id', person.id);
    form.setValue('person_name', person.name);
    form.setValue('gender', person.gender || '男');
    form.setValue('birth_date', person.birth_date ? formatDateToDisplay(person.birth_date, 'xxxx.xx.xx') : '');
    form.setValue('onboarding_date', person.work_start_date ? formatDateToDisplay(person.work_start_date, 'xxxx.xx.xx') : '');
    form.setValue('from_company', person.company_name || '');
    form.setValue('from_department', person.department || '');
    form.setValue('from_position', person.current_position || '');
    form.setValue('home_address', person.residence_address || person.household_address || '');
    setPersonSearchOpen(false);
  };

  const handleSubmit = form.handleSubmit((values) => {
    onSubmit(values);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[1380px] max-h-[95vh] overflow-y-auto p-0">
        <div className="px-16 py-10">
          <DialogHeader className="mb-8">
            <DialogTitle className="text-center text-xl font-bold">内部调动登记</DialogTitle>
            <DialogDescription className="text-center">请填写人员内部调动详细信息</DialogDescription>
          </DialogHeader>
          <FormProvider {...form}>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold tracking-wider">国有企业劳动合同制工人转移工作联系表</h2>
              </div>

              <FormTable>
                <colgroup>
                  <col className="w-[12%]" />
                  <col className="w-[13%]" />
                  <col className="w-[12%]" />
                  <col className="w-[13%]" />
                  <col className="w-[12%]" />
                  <col className="w-[13%]" />
                  <col className="w-[12%]" />
                  <col className="w-[13%]" />
                </colgroup>
                <tbody>
                  <FormRow>
                <FormLabelCell required>姓名</FormLabelCell>
                <FormValueCell>
                  <FormField
                    control={form.control}
                    name="person_name"
                    render={({ field }) => (
                      <FormItem className="space-y-0">
                        <Popover open={personSearchOpen} onOpenChange={setPersonSearchOpen}>
                          <PopoverTrigger asChild>
                            <Button
                              variant="ghost"
                              role="combobox"
                              className={cn(
                                "w-full justify-between h-9 text-left font-normal px-0 hover:bg-transparent",
                                !field.value && "text-muted-foreground"
                              )}
                              disabled={!!editingData}
                            >
                              {field.value || "选择人员"}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[400px] p-0">
                            <Command shouldFilter={false}>
                              <CommandInput 
                                placeholder="输入姓名搜索..." 
                                onValueChange={(val) => onSearchPersons(val)}
                              />
                              <CommandEmpty>
                                {onLoadingPersons ? "搜索中..." : "未找到人员"}
                              </CommandEmpty>
                              <CommandGroup>
                                {persons.map((person) => (
                                  <CommandItem
                                    key={person.id}
                                    value={person.name}
                                    onSelect={() => handleSelectPerson(person)}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        person.id === form.getValues('person_id') ? "opacity-100" : "opacity-0"
                                      )}
                                    />
                                    <div className="flex flex-col text-left">
                                      <span>{person.name}</span>
                                      <span className="text-xs text-muted-foreground">
                                        {person.company_name} - {person.department} - {person.current_position}
                                      </span>
                                    </div>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </Command>
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </FormValueCell>
                <FormLabelCell>性别</FormLabelCell>
                <FormValueCell>
                  <FormField
                    control={form.control}
                    name="gender"
                    render={({ field }) => (
                      <FormItem className="space-y-0">
                        <Select onValueChange={field.onChange} value={field.value || undefined}>
                          <FormControl>
                            <SelectTrigger className="border-0 h-9 px-0 focus:ring-0 shadow-none hover:bg-transparent">
                              <SelectValue placeholder="选择" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="男">男</SelectItem>
                            <SelectItem value="女">女</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                </FormValueCell>
                <FormLabelCell>出生年月</FormLabelCell>
                <FormValueCell colSpan={3}>
                  <FormField
                    control={form.control}
                    name="birth_date"
                    render={({ field }) => (
                      <FormItem className="space-y-0">
                        <FormControl>
                          <DatePicker
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="选择日期"
                            formatStr="xxxx.xx.xx"
                            className="border-0 shadow-none px-0 h-9"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </FormValueCell>
              </FormRow>

              <FormRow>
                <FormLabelCell>参加工作时间</FormLabelCell>
                <FormValueCell>
                  <FormField
                    control={form.control}
                    name="onboarding_date"
                    render={({ field }) => (
                      <FormItem className="space-y-0">
                        <FormControl>
                          <DatePicker
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="选择日期"
                            formatStr="xxxx.xx.xx"
                            className="border-0 shadow-none px-0 h-9"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </FormValueCell>
                <FormLabelCell>现任工种</FormLabelCell>
                <FormValueCell>
                  <FormField
                    control={form.control}
                    name="current_job_type"
                    render={({ field }) => (
                      <FormItem className="space-y-0">
                        <FormControl>
                          <Input {...field} value={field.value || ''} className="border-0 h-9 px-0 focus-visible:ring-0 shadow-none text-center" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </FormValueCell>
                <FormLabelCell>工资等级</FormLabelCell>
                <FormValueCell>
                  <FormField
                    control={form.control}
                    name="salary_level"
                    render={({ field }) => (
                      <FormItem className="space-y-0">
                        <FormControl>
                          <Input {...field} value={field.value || ''} className="border-0 h-9 px-0 focus-visible:ring-0 shadow-none text-center" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </FormValueCell>
                <FormLabelCell>户粮关系</FormLabelCell>
                <FormValueCell>
                  <FormField
                    control={form.control}
                    name="household_registration_type"
                    render={({ field }) => (
                      <FormItem className="space-y-0">
                        <FormControl>
                          <Input {...field} value={field.value || ''} className="border-0 h-9 px-0 focus-visible:ring-0 shadow-none text-center" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </FormValueCell>
              </FormRow>

              <FormRow>
                <FormLabelCell>原合同期限</FormLabelCell>
                <FormValueCell colSpan={7}>
                  <FormField
                    control={form.control}
                    name="original_contract_term"
                    render={({ field }) => (
                      <FormItem className="space-y-0">
                        <FormControl>
                          <Input {...field} value={field.value || ''} className="border-0 h-9 px-0 focus-visible:ring-0 shadow-none w-full" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </FormValueCell>
              </FormRow>

              <CascadingOrgTableRows control={form.control} prefix="from" labelPrefix="原" />

              <FormRow>
                <FormLabelCell>家庭住址</FormLabelCell>
                <FormValueCell colSpan={7}>
                  <FormField
                    control={form.control}
                    name="home_address"
                    render={({ field }) => (
                      <FormItem className="space-y-0">
                        <FormControl>
                          <Input {...field} value={field.value || ''} className="border-0 h-9 px-0 focus-visible:ring-0 shadow-none w-full" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </FormValueCell>
              </FormRow>

              <CascadingOrgTableRows control={form.control} prefix="to" labelPrefix="调往" />

              <FormRow>
                <FormLabelCell required>转移工作理由</FormLabelCell>
                <FormValueCell colSpan={7}>
                  <FormField
                    control={form.control}
                    name="change_reason"
                    render={({ field }) => (
                      <FormItem className="space-y-0">
                        <FormControl>
                          <Textarea 
                            {...field} 
                            value={field.value || ''} 
                            placeholder="请输入转移工作理由" 
                            className="border-0 focus-visible:ring-0 shadow-none w-full min-h-[80px] px-0 py-1 resize-none" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </FormValueCell>
              </FormRow>

              <FormRow>
                <td className="bg-muted/30 px-4 py-3 text-sm font-medium border-r border-border text-center" rowSpan={fields.length + 1}>
                  <div className="flex flex-col items-center gap-2">
                    <span>家庭主要成员情况</span>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm" 
                      onClick={() => append({ name: '', gender: '男', relationship: '', company: '' })}
                      className="h-8 px-2"
                    >
                      <Plus className="h-4 w-4 mr-1" /> 添加
                    </Button>
                  </div>
                </td>
                <td className="bg-muted/30 px-4 py-2 text-sm font-medium border-r border-border text-center">姓名</td>
                <td className="bg-muted/30 px-4 py-2 text-sm font-medium border-r border-border text-center">性别</td>
                <td className="bg-muted/30 px-4 py-2 text-sm font-medium border-r border-border text-center">与本人关系</td>
                <td className="bg-muted/30 px-4 py-2 text-sm font-medium border-r border-border text-center" colSpan={3}>工作单位</td>
                <td className="bg-muted/30 px-4 py-2 text-sm font-medium border-border text-center">操作</td>
              </FormRow>

              {fields.map((field, index) => (
                <FormRow key={field.id}>
                  <FormValueCell className="p-0">
                    <FormField
                      control={form.control}
                      name={`family_members.${index}.name`}
                      render={({ field }) => (
                        <FormItem className="space-y-0">
                          <FormControl>
                            <Input {...field} value={field.value || ''} className="border-0 h-9 px-4 focus-visible:ring-0 shadow-none text-center" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </FormValueCell>
                  <FormValueCell className="p-0">
                    <FormField
                      control={form.control}
                      name={`family_members.${index}.gender`}
                      render={({ field }) => (
                        <FormItem className="space-y-0">
                          <Select onValueChange={field.onChange} value={field.value || undefined}>
                            <FormControl>
                              <SelectTrigger className="border-0 h-9 px-4 focus:ring-0 shadow-none hover:bg-transparent justify-center">
                                <SelectValue placeholder="-" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="男">男</SelectItem>
                              <SelectItem value="女">女</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                  </FormValueCell>
                  <FormValueCell className="p-0">
                    <FormField
                      control={form.control}
                      name={`family_members.${index}.relationship`}
                      render={({ field }) => (
                        <FormItem className="space-y-0">
                          <FormControl>
                            <Input {...field} value={field.value || ''} className="border-0 h-9 px-4 focus-visible:ring-0 shadow-none text-center" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </FormValueCell>
                  <FormValueCell className="p-0" colSpan={3}>
                    <FormField
                      control={form.control}
                      name={`family_members.${index}.company`}
                      render={({ field }) => (
                        <FormItem className="space-y-0">
                          <FormControl>
                            <Input {...field} value={field.value || ''} className="border-0 h-9 px-4 focus-visible:ring-0 shadow-none" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </FormValueCell>
                  <FormValueCell className="p-0 text-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(index)}
                      className="h-8 w-8 text-destructive hover:text-destructive/80 hover:bg-destructive/10"
                      disabled={fields.length === 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </FormValueCell>
                </FormRow>
              ))}
                </tbody>
              </FormTable>

              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>取消</Button>
                <Button type="submit">确定</Button>
              </DialogFooter>
            </form>
          </FormProvider>
        </div>
      </DialogContent>
    </Dialog>
  );
}


function SecondmentFormDialog({ 
  open, 
  onOpenChange, 
  persons, 
  onSearchPersons, 
  onLoadingPersons, 
  onSubmit,
  editingData
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void; 
  persons: Person[]; 
  onSearchPersons: (query: string) => void; 
  onLoadingPersons: boolean;
  onSubmit: (values: SecondmentFormValues) => void; 
  editingData?: PersonnelChange | null;
}) {
  const [personSearchOpen, setPersonSearchOpen] = useState(false);
  const form = useForm<SecondmentFormValues>({
    resolver: zodResolver(secondmentSchema),
    defaultValues: {
      person_id: '',
      person_name: '',
      from_company: '',
      from_department: '',
      from_position: '',
      to_company: '',
      to_department: '',
      to_position: '',
      effective_date: formatDateToDisplay(new Date().toISOString(), 'xxxx.xx.xx'),
      end_date: '',
      change_reason: '',
      keep_original_position: true,
      remark: '',
      attachments: [],
    }
  });

  useEffect(() => {
    if (open) {
      if (editingData) {
        form.reset({
          person_id: editingData.person_id || '',
          person_name: editingData.person_name || '',
          from_company: editingData.from_company || '',
          from_department: editingData.from_department || '',
          from_position: editingData.from_position || '',
          to_company: editingData.to_company || '',
          to_department: editingData.to_department || '',
          to_position: editingData.to_position || '',
          effective_date: editingData.effective_date ? formatDateToDisplay(editingData.effective_date, 'xxxx.xx.xx') : '',
          end_date: editingData.end_date ? formatDateToDisplay(editingData.end_date, 'xxxx.xx.xx') : '',
          change_reason: editingData.change_reason || '',
          keep_original_position: editingData.keep_original_position ?? true,
          remark: editingData.remark || '',
          attachments: editingData.attachments as string[] || [],
        });
      } else {
        form.reset({
          person_id: '',
          person_name: '',
          from_company: '',
          from_department: '',
          to_company: '',
          to_position: '',
          effective_date: formatDateToDisplay(new Date().toISOString(), 'xxxx.xx.xx'),
          end_date: '',
          change_reason: '',
          keep_original_position: true,
          remark: '',
          attachments: [],
        });
      }
    }
  }, [open, editingData, form]);

  const handleSelectPerson = (person: Person) => {
    form.setValue('person_id', person.id);
    form.setValue('person_name', person.name);
    form.setValue('from_company', person.company_name || '');
    form.setValue('from_department', person.department || '');
    form.setValue('from_position', person.current_position || '');
    setPersonSearchOpen(false);
  };

  const handleSubmit = form.handleSubmit((values) => {
    onSubmit(values);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-bold">借调登记</DialogTitle>
          <DialogDescription className="text-center">请填写人员借调详细信息</DialogDescription>
        </DialogHeader>
        <FormProvider {...form}>
          <form onSubmit={handleSubmit} className="space-y-6 pt-4">
            <div className="grid grid-cols-2 gap-x-8 gap-y-4">
              <FormField
                control={form.control}
                name="person_name"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>姓名 <span className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <Popover open={personSearchOpen} onOpenChange={setPersonSearchOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            className={cn(
                              "w-full justify-between h-10 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                            disabled={!!editingData}
                          >
                            {field.value || "选择人员"}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[400px] p-0">
                          <Command shouldFilter={false}>
                            <CommandInput 
                              placeholder="输入姓名搜索..." 
                              onValueChange={(val) => onSearchPersons(val)}
                            />
                            <CommandEmpty>
                              {onLoadingPersons ? "搜索中..." : "未找到人员"}
                            </CommandEmpty>
                            <CommandGroup>
                              {persons.map((person) => (
                                <CommandItem
                                  key={person.id}
                                  value={person.name}
                                  onSelect={() => handleSelectPerson(person)}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      person.id === form.getValues('person_id') ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  <div className="flex flex-col">
                                    <span>{person.name}</span>
                                    <span className="text-xs text-muted-foreground">
                                      {person.company_name} - {person.department} - {person.current_position}
                                    </span>
                                  </div>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <CascadingOrgSelect control={form.control} prefix="from" labelPrefix="借出" />
              <CascadingOrgSelect control={form.control} prefix="to" labelPrefix="借入" />

              <FormField
                control={form.control}
                name="effective_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>开始日期 <span className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <DatePicker
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="选择日期"
                        formatStr="xxxx.xx.xx"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="end_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>结束日期</FormLabel>
                    <FormControl>
                      <DatePicker
                        value={field.value || ''}
                        onChange={field.onChange}
                        placeholder="选择日期"
                        formatStr="xxxx.xx.xx"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="change_reason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>借调原因</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value ?? ''} placeholder="请输入借调原因" className="h-10" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="keep_original_position"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>是否保留原岗位</FormLabel>
                    <Select 
                      onValueChange={(val) => field.onChange(val === 'true')} 
                      value={field.value ? 'true' : 'false'}
                    >
                      <FormControl>
                        <SelectTrigger className="h-10">
                          <SelectValue placeholder="请选择" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="true">是</SelectItem>
                        <SelectItem value="false">否</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="remark"
                render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>备注</FormLabel>
                    <FormControl>
                      <Textarea 
                        {...field}
                        value={field.value ?? ''}
                        placeholder="请输入备注" 
                        className="min-h-[100px] resize-none" 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => {
                form.reset();
              }}>重置</Button>
              <Button type="submit" className="bg-[#1a365d] hover:bg-[#2a4365]">
                <Activity className="mr-2 h-4 w-4" /> 录入记录
              </Button>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
}

function PartTimeFormDialog({ 
  open, 
  onOpenChange, 
  persons, 
  onSearchPersons, 
  onLoadingPersons, 
  onSubmit,
  editingData
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void; 
  persons: Person[]; 
  onSearchPersons: (query: string) => void; 
  onLoadingPersons: boolean;
  onSubmit: (values: PartTimeFormValues) => void; 
  editingData?: PersonnelChange | null;
}) {
  const [personSearchOpen, setPersonSearchOpen] = useState(false);
  const form = useForm<PartTimeFormValues>({
    resolver: zodResolver(partTimeSchema),
    defaultValues: {
      person_id: '',
      person_name: '',
      from_company: '',
      from_department: '',
      from_position: '',
      to_company: '',
      to_department: '',
      to_position: '',
      effective_date: formatDateToDisplay(new Date().toISOString(), 'xxxx.xx.xx'),
      end_date: '',
      change_reason: '',
      is_extra_compensation: false,
      remark: '',
      attachments: [],
    }
  });

  useEffect(() => {
    if (open) {
      if (editingData) {
        form.reset({
          person_id: editingData.person_id || '',
          person_name: editingData.person_name || '',
          from_company: editingData.from_company || '',
          from_department: editingData.from_department || '',
          from_position: editingData.from_position || '',
          to_company: editingData.to_company || '',
          to_department: editingData.to_department || '',
          to_position: editingData.to_position || '',
          effective_date: editingData.effective_date ? formatDateToDisplay(editingData.effective_date, 'xxxx.xx.xx') : '',
          end_date: editingData.end_date ? formatDateToDisplay(editingData.end_date, 'xxxx.xx.xx') : '',
          change_reason: editingData.change_reason || '',
          is_extra_compensation: editingData.is_extra_compensation || false,
          remark: editingData.remark || '',
          attachments: editingData.attachments as string[] || [],
        });
      } else {
        form.reset({
          person_id: '',
          person_name: '',
          from_company: '',
          from_department: '',
          from_position: '',
          to_company: '',
          to_department: '',
          to_position: '',
          effective_date: formatDateToDisplay(new Date().toISOString(), 'xxxx.xx.xx'),
          end_date: '',
          change_reason: '',
          is_extra_compensation: false,
          remark: '',
          attachments: [],
        });
      }
    }
  }, [open, editingData, form]);

  const handleSelectPerson = (person: Person) => {
    form.setValue('person_id', person.id);
    form.setValue('person_name', person.name);
    form.setValue('from_company', person.company_name || '');
    form.setValue('from_department', person.department || '');
    form.setValue('from_position', person.current_position || '');
    setPersonSearchOpen(false);
  };

  const handleSubmit = form.handleSubmit((values: PartTimeFormValues) => {
    onSubmit(values);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-bold">兼职登记</DialogTitle>
          <DialogDescription className="text-center">请填写人员兼职详细信息</DialogDescription>
        </DialogHeader>
        <FormProvider {...form}>
          <form onSubmit={handleSubmit} className="space-y-6 pt-4">
            <div className="grid grid-cols-2 gap-x-8 gap-y-4">
              <FormField
                control={form.control}
                name="person_name"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>姓名 <span className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <Popover open={personSearchOpen} onOpenChange={setPersonSearchOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            className={cn(
                              "w-full justify-between h-10 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                            disabled={!!editingData}
                          >
                            {field.value || "选择人员"}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[400px] p-0">
                          <Command shouldFilter={false}>
                            <CommandInput 
                              placeholder="输入姓名搜索..." 
                              onValueChange={(val) => onSearchPersons(val)}
                            />
                            <CommandEmpty>
                              {onLoadingPersons ? "搜索中..." : "未找到人员"}
                            </CommandEmpty>
                            <CommandGroup>
                              {persons.map((person) => (
                                <CommandItem
                                  key={person.id}
                                  value={person.name}
                                  onSelect={() => handleSelectPerson(person)}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      person.id === form.getValues('person_id') ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  <div className="flex flex-col">
                                    <span>{person.name}</span>
                                    <span className="text-xs text-muted-foreground">
                                      {person.company_name} - {person.department} - {person.current_position}
                                    </span>
                                  </div>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <CascadingOrgSelect control={form.control} prefix="from" labelPrefix="原" />
              <CascadingOrgSelect control={form.control} prefix="to" labelPrefix="兼职" />

              <FormField
                control={form.control}
                name="effective_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>开始日期 <span className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <DatePicker
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="选择日期"
                        formatStr="xxxx.xx.xx"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="end_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>结束日期</FormLabel>
                    <FormControl>
                      <DatePicker
                        value={field.value || ''}
                        onChange={field.onChange}
                        placeholder="选择日期"
                        formatStr="xxxx.xx.xx"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="change_reason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>工作内容</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value ?? ''} placeholder="请输入工作内容" className="h-10" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="is_extra_compensation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>额外薪酬</FormLabel>
                    <Select 
                      onValueChange={(val) => field.onChange(val === 'true')} 
                      value={field.value ? 'true' : 'false'}
                    >
                      <FormControl>
                        <SelectTrigger className="h-10">
                          <SelectValue placeholder="请选择" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="true">是</SelectItem>
                        <SelectItem value="false">否</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="remark"
                render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>备注</FormLabel>
                    <FormControl>
                      <Textarea 
                        {...field}
                        value={field.value ?? ''}
                        placeholder="请输入备注" 
                        className="min-h-[100px] resize-none" 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => {
                form.reset();
              }}>重置</Button>
              <Button type="submit" className="bg-[#1a365d] hover:bg-[#2a4365]">
                <Activity className="mr-2 h-4 w-4" /> 录入记录
              </Button>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
}



