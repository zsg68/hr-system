import { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Eye, Edit, FileDown, Download, Trash2, MoreHorizontal, Recycle, Columns, GripVertical, ImageIcon, ArrowUp, ArrowDown, ArrowUpDown, Loader2, Upload, FileUp, AlertTriangle, Users } from 'lucide-react';
import { queryPersons, batchDeletePersons, deletePerson, createOperationLog, getUserPreferences, updateUserPreferences, getPersonById, getEducationsByPersonId, getWorkExperiencesByPersonId, getPersonExportData } from '@/db/api';
import type { Person, PersonQueryParams } from '@/types/types';
import { memo } from 'react';
import { toast } from 'sonner';
import { useDebounce } from '@/hooks/use-debounce';
import { BatchExportDialog } from '@/components/person/BatchExportDialog';
import { BatchEditDialog } from '@/components/person/BatchEditDialog';
import { BatchImportDialog } from '@/components/person/BatchImportDialog';
import { AdvancedFilterPanel } from '@/components/person/AdvancedFilterPanel';
import { maskIdCard, maskMobilePhone } from '@/utils/validation';
import { formatDateToDisplay, calculateAge } from '@/utils/dateFormat';
import { calculateCompleteness } from '@/components/person/CompletenessIndicator';
import { parseSearchKeyword } from '@/utils/searchParser';

import { Reorder } from 'motion/react';
import { useDictionaries } from '@/hooks/useDictionary';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useAuth } from '@/contexts/AuthContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { ExportExcelDialog, type ExportColumn } from '@/components/common/ExportExcelDialog';

import { Label } from '@/components/ui/label';

import { DataTablePagination } from '@/components/common/DataTablePagination';

const ALL_COLUMNS = [
  { id: 'photo_url', label: '照片' },
  { id: 'name', label: '姓名' },
  { id: 'gender', label: '性别' },
  { id: 'age', label: '年龄' },
  { id: 'ethnicity', label: '民族' },
  { id: 'native_place', label: '籍贯' },
  { id: 'political_status', label: '政治面貌' },
  { id: 'id_card', label: '身份证号' },
  { id: 'mobile_phone', label: '手机号' },
  { id: 'company_name', label: '工作单位' },
  { id: 'department', label: '部门' },
  { id: 'current_position', label: '现任职务' },
  { id: 'current_level', label: '现任职级' },
  { id: 'person_status', label: '状态' },
  { id: 'identity_type', label: '编制身份' },
  { id: 'recruitment_method', label: '招录方式' },
  { id: 'birth_date', label: '出生日期' },
  { id: 'work_start_date', label: '参加工作时间' },
  { id: 'group_join_date', label: '入职集团时间' },
  { id: 'current_position_date', label: '任现职时间' },
  { id: 'same_level_date', label: '任同职级时间' },
  { id: 'party_join_date', label: '入党（团）时间' },
  { id: 'cert_category', label: '证书类别' },
  { id: 'cert_name', label: '证书名称' },
  { id: 'email', label: '电子邮箱' },
  { id: 'completeness', label: '完整度' },
];

const ResizableHeader = ({ 
  id, 
  label, 
  width, 
  onResize, 
  sortField, 
  sortOrder, 
  onSort 
}: { 
  id: string, 
  label: string, 
  width: number, 
  onResize: (id: string, width: number) => void,
  sortField?: string,
  sortOrder?: 'asc' | 'desc',
  onSort: (id: string) => void
}) => {
  const [isResizing, setIsResizing] = useState(false);
  const startX = useRef(0);
  const startWidth = useRef(0);

  const onMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    startX.current = e.pageX;
    startWidth.current = width;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const delta = moveEvent.pageX - startX.current;
      onResize(id, startWidth.current + delta);
    };

    const onMouseUp = () => {
      setIsResizing(false);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const isSorted = sortField === id;

  // 哪些列支持排序 (除了照片)
  const isSortable = id !== 'photo_url' && id !== 'age';

  return (
    <TableHead 
      className={cn(
        "relative group select-none overflow-hidden h-10 transition-colors",
        isSortable && "cursor-pointer hover:bg-muted/50"
      )}
      style={{ width: `${width}px`, minWidth: `${width}px`, maxWidth: `${width}px` }}
      onClick={() => isSortable && onSort(id)}
    >
      <div className="flex items-center gap-1 overflow-hidden pr-4">
        <div className="truncate font-bold text-foreground" title={label}>{label}</div>
        {isSortable && (
          <div className={cn(
            "shrink-0 transition-opacity",
            isSorted ? "opacity-100" : "opacity-0 group-hover:opacity-40"
          )}>
            {isSorted ? (
              sortOrder === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
            ) : (
              <ArrowUpDown className="h-3 w-3" />
            )}
          </div>
        )}
      </div>
      <div
        className={cn(
          "absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-primary/50 transition-colors z-10",
          isResizing ? "bg-primary w-1" : "bg-transparent group-hover:bg-muted-foreground/30"
        )}
        onMouseDown={onMouseDown}
        onClick={(e) => e.stopPropagation()} // 防止触发排序
      />
    </TableHead>
  );
};

const getStatusBadge = (status: string) => {
  const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
    '在职': 'default',
    '离职': 'secondary',
    '退休': 'outline',
    '借调': 'outline'
  };
  return <Badge variant={variants[status] || 'default'}>{status}</Badge>;
};

const PersonRow = memo(({ 
  person, 
  selectedIds, 
  toggleSelect, 
  navigate, 
  visibleColumns, 
  columnOrder, 
  columnWidths, 
  profile,
  setDeleteId,
  dictionaries
}: { 
  person: Person, 
  selectedIds: string[], 
  toggleSelect: (id: string) => void,
  navigate: (path: string) => void,
  visibleColumns: string[],
  columnOrder: string[],
  columnWidths: Record<string, number>,
  profile: any,
  setDeleteId: (id: string | null) => void,
  dictionaries?: Record<string, any[]>
}) => {
  const isSelected = selectedIds.includes(person.id);
  const isAuthorized = ['system_admin', 'group_hr_admin', 'company_hr_staff'].includes(profile?.role || '');

  // 检查多重职务预警
  const mainPosCount = person.current_position ? 1 : 0;
  const totalPosCount = mainPosCount + (person.parttime_count || 0);
  const hasMultiplePositionsWarning = totalPosCount >= 3;

  // 预加载详情数据，提升点击后的感知速度
  const handleMouseEnter = () => {
    // 延迟 prefetch 以避免快速划过时的无效请求
    const timer = setTimeout(() => {
      // 预取基本信息
      getPersonById(person.id).catch(() => {});
      // 也可以预取一些常用的子表数据
      getEducationsByPersonId(person.id).catch(() => {});
      getWorkExperiencesByPersonId(person.id).catch(() => {});
    }, 200);
    
    (window as any)[`prefetch_timer_${person.id}`] = timer;
  };

  const handleMouseLeave = () => {
    const timer = (window as any)[`prefetch_timer_${person.id}`];
    if (timer) clearTimeout(timer);
  };

  return (
    <TableRow 
      key={person.id} 
      className={cn(
        "cursor-pointer transition-colors hover:bg-muted/80",
        isSelected ? 'bg-muted/50' : '',
        hasMultiplePositionsWarning ? 'bg-red-50 hover:bg-red-100/80 border-l-4 border-l-destructive' : ''
      )}
      onClick={() => navigate(`/persons/${person.id}`)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <TableCell onClick={(e) => e.stopPropagation()} style={{ width: '50px' }}>
        <Checkbox 
          checked={isSelected}
          onCheckedChange={() => toggleSelect(person.id)}
        />
      </TableCell>
      {columnOrder.filter(id => visibleColumns.includes(id)).map(id => {
        const col = ALL_COLUMNS.find(c => c.id === id);
        if (!col) return null;
        
        let value = person[col.id as keyof Person];
        
        if (!isAuthorized) {
          if (col.id === 'id_card') value = maskIdCard(String(value));
          if (col.id === 'mobile_phone') value = maskMobilePhone(String(value));
        }

        // 处理日期字段
        const dateFields = [
          'group_join_date', 
          'birth_date', 
          'work_start_date', 
          'current_position_date', 
          'same_level_date', 
          'party_join_date'
        ];
        if (dateFields.includes(id)) {
          value = formatDateToDisplay(String(value));
        }

        // 处理字典字段显示
        if (id === 'cert_category' && dictionaries?.certificate_category) {
          const dict = dictionaries.certificate_category.find((item: any) => item.value === value);
          if (dict) value = dict.label;
        }
        if (id === 'cert_name' && dictionaries?.certificate_name) {
          const dict = dictionaries.certificate_name.find((item: any) => item.value === value);
          if (dict) value = dict.label;
        }

        if (col.id === 'age') {
          value = person.birth_date ? calculateAge(person.birth_date).toString() : '-';
        }

        return (
          <TableCell key={col.id} className="truncate" style={{ width: `${columnWidths[id] || 150}px`, minWidth: `${columnWidths[id] || 150}px`, maxWidth: `${columnWidths[id] || 150}px` }}>
            {col.id === 'photo_url' ? (
              <div className="w-8 h-10 border overflow-hidden bg-muted flex items-center justify-center">
                {person.photo_url ? (
                  <img src={person.photo_url} alt={person.name} className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="h-4 w-4 text-muted-foreground/50" />
                )}
              </div>
            ) : col.id === 'person_status' ? (
              getStatusBadge(person.person_status)
            ) : col.id === 'name' ? (
              <div className="flex items-center gap-2 overflow-hidden">
                <span className="font-medium truncate" title={person.name}>{person.name}</span>
                {hasMultiplePositionsWarning && (
                  <span title="多重职务预警 (>=3个)">
                    <AlertTriangle className="h-3.5 w-3.5 text-destructive shrink-0" />
                  </span>
                )}
                {(person as any).is_draft && (
                  <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 border-yellow-200 text-[10px] h-4 px-1 shrink-0">暂存</Badge>
                )}
              </div>
            ) : col.id === 'completeness' ? (
              (() => {
                const score = (person.completeness_score !== undefined && person.completeness_score !== null) ? person.completeness_score : calculateCompleteness(person).score;
                const getScoreColor = (s: number) => {
                  if (s < 60) return 'text-red-500';
                  if (s < 85) return 'text-orange-500';
                  return 'text-green-600';
                };
                return (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden hidden md:block max-w-[40px]">
                      <div 
                        className={cn(
                          "h-full transition-all",
                          score < 60 ? "bg-red-500" : score < 85 ? "bg-orange-500" : "bg-green-600"
                        )}
                        style={{ width: `${score}%` }}
                      />
                    </div>
                    <span className={cn("text-xs font-medium tabular-nums", getScoreColor(score))}>
                      {score}%
                    </span>
                  </div>
                );
              })()
            ) : (
              <span className="truncate block" title={String(value || '-')}>{String(value || '-')}</span>
            )}
          </TableCell>
        );
      })}
      <TableCell className="text-right" onClick={(e) => e.stopPropagation()} style={{ width: '100px' }}>
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-primary"
            title="查看"
            onClick={() => navigate(`/persons/${person.id}`)}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-primary"
            title="编辑"
            onClick={() => navigate(`/persons/${person.id}/edit`)}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            title="删除"
            onClick={() => setDeleteId(person.id)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
});

PersonRow.displayName = 'PersonRow';

const EXPORT_COLUMNS: ExportColumn[] = [
  { id: 'name', label: '姓名', group: '基本信息' },
  { id: 'gender', label: '性别', group: '基本信息' },
  { id: 'age', label: '年龄', group: '基本信息' },
  { id: 'ethnicity', label: '民族', group: '基本信息' },
  { id: 'native_place', label: '籍贯', group: '基本信息' },
  { id: 'political_status', label: '政治面貌', group: '基本信息' },
  { id: 'id_card', label: '身份证号', group: '基本信息' },
  { id: 'mobile_phone', label: '手机号', group: '基本信息' },
  { id: 'company_name', label: '工作单位', group: '基本信息' },
  { id: 'department', label: '部门', group: '基本信息' },
  { id: 'current_position', label: '现任职务', group: '基本信息' },
  { id: 'current_level', label: '现任职级', group: '基本信息' },
  { id: 'person_status', label: '状态', group: '基本信息' },
  { id: 'identity_type', label: '编制身份', group: '基本信息' },
  { id: 'recruitment_method', label: '招录方式', group: '基本信息' },
  { id: 'birth_date', label: '出生日期', group: '基本信息' },
  { id: 'work_start_date', label: '参加工作时间', group: '基本信息' },
  { id: 'group_join_date', label: '入职集团时间', group: '基本信息' },
  { id: 'current_position_date', label: '任现职时间', group: '基本信息' },
  { id: 'same_level_date', label: '任同职级时间', group: '基本信息' },
  { id: 'party_join_date', label: '入党（团）时间', group: '基本信息' },
  { id: 'education_detail', label: '教育经历明细', group: '子表数据' },
  { id: 'work_detail', label: '工作经历明细', group: '子表数据' },
  { id: 'family_detail', label: '家庭成员明细', group: '子表数据' },
  { id: 'rp_detail', label: '奖惩情况明细', group: '子表数据' },
  { id: 'title_detail', label: '职称信息明细', group: '子表数据' },
  { id: 'qualification_detail', label: '资格证书明细', group: '子表数据' },
  { id: 'assessment_detail', label: '年度考核明细', group: '子表数据' },
  { id: 'contract_detail', label: '合同信息明细', group: '子表数据' },
  { id: 'passport_detail', label: '出国证件明细', group: '子表数据' },
  { id: 'parttime_detail', label: '兼职情况明细', group: '子表数据' },
  { id: 'position_change_detail', label: '岗位变动明细', group: '子表数据' },
];

export default function PersonListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { profile } = useAuth();
  const { dictionaries } = useDictionaries(['job_level', 'person_status', 'political_status', 'certificate_category', 'certificate_name']);
  const jobLevels = dictionaries.job_level || [];
  const personStatusList = dictionaries.person_status || [];
  const politicalStatusList = dictionaries.political_status || [];
  
  const location = useLocation();

  const [page, setPage] = useState(() => {
    const p = searchParams.get('page');
    return p ? parseInt(p) : 1;
  });
  const [pageSize, setPageSize] = useState(() => {
    const ps = searchParams.get('pageSize');
    return ps ? parseInt(ps) : 10;
  });

  useEffect(() => {
    // 处理来自 state 的筛选模板
    if (location.state?.applyFilters) {
      setFilters(prev => ({ ...prev, ...location.state.applyFilters }));
      toast.success('已应用筛选模板');
      window.history.replaceState({}, document.title);
    }
    
    // 处理来自 URL query 的初始筛选
    const params = new URLSearchParams(location.search);
    const company = params.get('company_name');
    const dept = params.get('department');
    const status = params.get('person_status');
    const keyword = params.get('keyword');
    const level = params.get('current_level');
    const politicalStatus = params.get('political_status');
    const p = params.get('page');
    const ps = params.get('pageSize');
    
    if (company || dept || status || keyword || level || politicalStatus) {
      setFilters(prev => ({
        ...prev,
        company_name: company || prev.company_name,
        department: dept || prev.department,
        person_status: (status as any) || prev.person_status,
        keyword: keyword || prev.keyword,
        current_level: level ? (level.includes(',') ? level.split(',') : level) : prev.current_level,
        political_status: politicalStatus || prev.political_status
      }));
    }

    if (p) setPage(parseInt(p));
    if (ps) setPageSize(parseInt(ps));
  }, [location.search, location.state]);

  const [persons, setPersons] = useState<Person[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [exportData, setExportData] = useState<any[]>([]);
  const [isExporting, setIsExporting] = useState(false);

  // 初始化设置
  const STORAGE_KEY = 'hr_person_list_layout_v1';
  
  const [columnOrder, setColumnOrder] = useState<string[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    const allIds = ALL_COLUMNS.map(c => c.id);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.columnOrder)) {
          const savedOrder = parsed.columnOrder;
          // 确保新加入的列也能出现在列表中
          const missing = allIds.filter(id => !savedOrder.includes(id));
          return [...savedOrder, ...missing];
        }
      } catch (e) { console.error(e); }
    }
    return allIds;
  });

  const [visibleColumns, setVisibleColumns] = useState<string[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    const defaultVisible = ['name', 'gender', 'age', 'department', 'current_position', 'current_level', 'political_status', 'person_status', 'completeness'];
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.visibleColumns)) {
          const savedVisible = parsed.visibleColumns;
          if (!savedVisible.includes('completeness')) {
            return [...savedVisible, 'completeness'];
          }
          return savedVisible;
        }
      } catch (e) { console.error(e); }
    }
    return defaultVisible;
  });

  const [columnWidths, setColumnWidths] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    const defaults = {
      photo_url: 60,
      name: 120,
      gender: 60,
      age: 60,
      id_card: 180,
      mobile_phone: 130,
      company_name: 180,
      department: 150,
      current_position: 180,
      current_level: 120,
      person_status: 100,
      identity_type: 120,
      political_status: 100,
      group_join_date: 150,
      completeness: 100,
      ethnicity: 80,
      native_place: 150,
      birth_date: 150,
      work_start_date: 150,
      current_position_date: 150,
      same_level_date: 150,
      party_join_date: 150,
      full_time_education: 120,
      part_time_education: 120,
      email: 200,
    };
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.columnWidths) return { ...defaults, ...parsed.columnWidths };
      } catch (e) { console.error(e); }
    }
    return defaults;
  });

  const [visibleFilterGroups, setVisibleFilterGroups] = useState<string[]>(['global_search', 'basic', 'work', 'time', 'education', 'other', 'certificate', 'quality']);
  const [groupOrder, setGroupOrder] = useState<string[]>(['global_search', 'basic', 'work', 'time', 'education', 'other', 'certificate', 'quality']);
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
  const [visibleFields, setVisibleFields] = useState<Record<string, string[]>>({});

  // 获取云端配置并初始化
  useEffect(() => {
    if (profile?.id) {
      const allIds = ALL_COLUMNS.map(c => c.id);
      getUserPreferences(profile.id).then(data => {
        if (data?.preferences?.person_list_layout) {
          const layout = data.preferences.person_list_layout;
          if (layout.columnOrder) {
            const savedOrder = layout.columnOrder as string[];
            const missing = allIds.filter(id => !savedOrder.includes(id));
            setColumnOrder([...savedOrder, ...missing]);
          }
          if (layout.visibleColumns) {
            const savedVisible = layout.visibleColumns as string[];
            // 如果是老用户，没有 completeness 列，默认给加上
            if (!savedVisible.includes('completeness')) {
              setVisibleColumns([...savedVisible, 'completeness']);
            } else {
              setVisibleColumns(savedVisible);
            }
          }
          if (layout.columnWidths) {
            setColumnWidths(prev => ({
              ...prev,
              ...(layout.columnWidths as Record<string, number>)
            }));
          }
        }
        if (data?.preferences?.visible_filter_groups) {
          const loadedVisible = data.preferences.visible_filter_groups as string[];
          // 确保系统默认的分组至少有一个可见标识
          const allIds = ['global_search', 'basic', 'work', 'time', 'education', 'other', 'certificate', 'quality'];
          // 如果加载的配置里完全没有 global_search（旧配置），则默认显示它
          let updatedVisible = [...loadedVisible];
          if (!loadedVisible.includes('global_search') && !data.preferences.filter_group_order?.includes('global_search')) {
            updatedVisible = ['global_search', ...updatedVisible];
          }
          if (!updatedVisible.includes('quality')) {
            updatedVisible = [...updatedVisible, 'quality'];
          }
          setVisibleFilterGroups(updatedVisible);
        }
        if (data?.preferences?.filter_group_order) {
          const loadedOrder = data.preferences.filter_group_order as string[];
          const allIds = ['global_search', 'basic', 'work', 'time', 'education', 'other', 'certificate', 'quality'];
          const missing = allIds.filter(id => !loadedOrder.includes(id));
          if (missing.length > 0) {
            setGroupOrder([...loadedOrder, ...missing]);
          } else {
            setGroupOrder(loadedOrder);
          }
        }
        if (data?.preferences?.expanded_filter_groups) {
          setExpandedGroups(data.preferences.expanded_filter_groups);
        }
        if (data?.preferences?.visible_filter_fields) {
          setVisibleFields(data.preferences.visible_filter_fields);
        }
      });
    }
  }, [profile?.id]);

  // 使用 useDebounce 准备保存到云端的数据
  const debouncedLayoutStr = useDebounce(JSON.stringify({
    columnOrder,
    visibleColumns,
    columnWidths,
    visibleFilterGroups,
    groupOrder,
    expandedGroups,
    visibleFields
  }), 2000);

  // 同步到云端
  useEffect(() => {
    if (profile?.id && debouncedLayoutStr) {
      try {
        const debouncedLayout = JSON.parse(debouncedLayoutStr);
        updateUserPreferences(profile.id, {
          person_list_layout: {
            columnOrder: debouncedLayout.columnOrder,
            visibleColumns: debouncedLayout.visibleColumns,
            columnWidths: debouncedLayout.columnWidths
          },
          visible_filter_groups: debouncedLayout.visibleFilterGroups,
          filter_group_order: debouncedLayout.groupOrder,
          expanded_filter_groups: debouncedLayout.expandedGroups,
          visible_filter_fields: debouncedLayout.visibleFields
        }).catch(err => {
          console.error('同步配置到云端失败:', err);
        });
      } catch (e) {
        console.error('解析 debouncedLayoutStr 失败:', e);
      }
    }
  }, [debouncedLayoutStr, profile?.id]);

  // 保存设置到 localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      columnOrder,
      visibleColumns,
      columnWidths
    }));
  }, [columnOrder, visibleColumns, columnWidths]);

  const resetLayout = () => {
    setColumnOrder(ALL_COLUMNS.map(c => c.id));
    setVisibleColumns(['name', 'gender', 'age', 'department', 'current_position', 'current_level', 'person_status', 'completeness']);
    setColumnWidths({
      photo_url: 60,
      name: 120,
      gender: 60,
      age: 60,
      id_card: 180,
      mobile_phone: 130,
      company_name: 180,
      department: 150,
      current_position: 180,
      current_level: 100,
      person_status: 100,
      identity_type: 120,
      group_join_date: 150,
      completeness: 100,
    });

    if (profile?.id) {
      createOperationLog({
        operator_id: profile.id,
        operator_name: profile.full_name || '未知用户',
        operation_type: '修改',
        operation_object: '列布局配置',
        operation_detail: '重置人员列表列布局为默认配置',
        operation_time: new Date().toISOString()
      }).catch(err => console.error('记录重置日志失败:', err));
    }
    
    toast.success('已恢复默认布局');
  };

  const handleResize = (id: string, newWidth: number) => {
    setColumnWidths(prev => ({
      ...prev,
      [id]: Math.max(50, newWidth)
    }));
  };

  // 自动适配列宽 (基于当前页及前100条数据)
  const handleAutoFit = async () => {
    if (persons.length === 0) {
      toast.info('暂无数据，无法自动适配宽度');
      return;
    }

    const toastId = toast.loading('正在分析数据并适配列宽...');

    try {
      // 获取全量数据的前100条进行更精准的计算
      const scanResult = await queryPersons({
        ...filters,
        page: 1,
        page_size: 100
      });

      const scanData = scanResult.data;
      // 合并当前页数据和前100条数据，去重
      const combinedData = [...scanData];
      persons.forEach(p => {
        if (!combinedData.some(item => item.id === p.id)) {
          combinedData.push(p);
        }
      });

      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      if (!context) throw new Error('无法创建测量上下文');
      context.font = '14px Inter, sans-serif'; 

      const measureText = (text: string) => {
        return context.measureText(text).width;
      };

      const newWidths = { ...columnWidths };

      visibleColumns.forEach(id => {
        const col = ALL_COLUMNS.find(c => c.id === id);
        if (!col) return;

        // 1. 检查标题宽度
        let maxWidth = measureText(col.label) + 40; 

        // 2. 检查合并后的数据宽度
        combinedData.forEach(person => {
          const isAuthorized = ['system_admin', 'group_hr_admin', 'company_hr_staff'].includes(profile?.role || '');
          let value = String(person[id as keyof Person] || '-');
          
          if (!isAuthorized) {
            if (id === 'id_card') value = maskIdCard(value);
            if (id === 'mobile_phone') value = maskMobilePhone(value);
          }

          if (id === 'group_join_date') {
            value = formatDateToDisplay(value);
          }

          if (id === 'person_status') {
            value = '在职在职'; 
          }

          if (id === 'completeness') {
            value = '100% 100'; // 给进度条留点余量
          }

          const width = measureText(value) + 24; 
          if (width > maxWidth) maxWidth = width;
        });

        newWidths[id] = Math.min(Math.max(maxWidth, 60), 400); 
      });

      setColumnWidths(newWidths);
      toast.success('已基于样本数据完成全局列宽适配', { id: toastId });
    } catch (error) {
      toast.error('自动适配失败', { id: toastId });
      console.error(error);
    }
  };
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [batchEditDialogOpen, setBatchEditDialogOpen] = useState(false);
  
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [batchDeleteDialogOpen, setBatchDeleteDialogOpen] = useState(false);

  const toggleSelectAll = () => {
    const allOnPageSelected = persons.length > 0 && persons.every(p => selectedIds.includes(p.id));
    if (allOnPageSelected) {
      // 移除当前页所有已选中的 ID
      const pageIds = persons.map(p => p.id);
      setSelectedIds(selectedIds.filter(id => !pageIds.includes(id)));
    } else {
      // 添加当前页所有未选中的 ID
      const newIds = persons
        .map(p => p.id)
        .filter(id => !selectedIds.includes(id));
      setSelectedIds([...selectedIds, ...newIds]);
    }
  };

  const toggleSelect = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(i => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const selectedPersons = persons.filter(p => selectedIds.includes(p.id));

  const [filters, setFilters] = useState<PersonQueryParams>({
    keyword: '',
    sort_field: 'created_at',
    sort_order: 'desc'
  });


  // 处理全局搜索关键词解析
  useEffect(() => {
    if (filters.keyword) {
      const parsed = parseSearchKeyword(filters.keyword);
      if (Object.keys(parsed).length > 0) {
        setFilters(prev => ({
          ...prev,
          ...parsed
        }));
        // 如果解析成功，给出提示
        toast.success(`已自动解析搜索条件`, {
          description: filters.keyword
        });
      }
    }
  }, [filters.keyword]);

  const debouncedFilters = useDebounce(filters, 300);

  // 同步 page 和 pageSize 到 URL
  useEffect(() => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', page.toString());
    newParams.set('pageSize', pageSize.toString());
    setSearchParams(newParams, { replace: true });
  }, [page, pageSize, setSearchParams]);

  const loadPersons = async () => {
    setLoading(true);
    try {
      const result = await queryPersons({
        ...filters,
        page,
        page_size: pageSize
      });
      setPersons(result.data);
      setTotal(result.total);
    } catch (error) {
      toast.error(`加载人员列表失败: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPersons();
  }, [page, pageSize]);

  useEffect(() => {
    if (page === 1) {
      loadPersons();
    } else {
      setPage(1);
    }
  }, [debouncedFilters]);

  const handleSearch = () => {
    setPage(1);
    loadPersons();
  };

  const handleReset = () => {
    setFilters({
      keyword: '',
      sort_field: 'created_at',
      sort_order: 'desc'
    });
    setPage(1);
  };

  const handleSort = (field: string) => {
    setFilters(prev => {
      let newOrder: 'asc' | 'desc' = 'desc';
      if (prev.sort_field === field) {
        newOrder = prev.sort_order === 'desc' ? 'asc' : 'desc';
      }
      return {
        ...prev,
        sort_field: field,
        sort_order: newOrder
      };
    });
    setPage(1);
  };

  const handleDelete = async (id: string) => {
    setIsDeleting(true);
    try {
      await deletePerson(id, profile?.id);
      
      toast.success('删除成功');
      setDeleteId(null);
      loadPersons();
    } catch (error) {
      toast.error(`删除失败: ${(error as Error).message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBatchDelete = async () => {
    if (selectedIds.length === 0) return;
    
    setIsDeleting(true);
    try {
      await batchDeletePersons(selectedIds, profile?.id);
      
      toast.success(`成功删除 ${selectedIds.length} 位人员`);
      setBatchDeleteDialogOpen(false);
      setSelectedIds([]);
      loadPersons();
    } catch (error) {
      toast.error(`批量删除失败: ${(error as Error).message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">人事档案</h1>
        <div className="flex gap-2">
          {selectedIds.length > 0 ? (
              <div className="flex items-center gap-2 p-1 bg-muted rounded-md animate-in fade-in slide-in-from-top-1">
                <span className="text-sm font-medium px-2 text-muted-foreground border-r pr-4">
                  已选择 {selectedIds.length} 项
                </span>
                {selectedIds.length < total && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-primary hover:text-primary hover:bg-background"
                    onClick={async () => {
                      setLoading(true);
                      try {
                        const { getAllPersonIds } = await import('@/db/api');
                        const allIds = await getAllPersonIds(filters);
                        setSelectedIds(allIds);
                        toast.success(`已选择全部 ${allIds.length} 条记录`);
                      } catch (e) {
                        toast.error('选择全部失败');
                      } finally {
                        setLoading(false);
                      }
                    }}
                  >
                    选择全部 {total} 项
                  </Button>
                )}
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setExportDialogOpen(true)}
                className="hover:bg-background"
              >
                <Download className="mr-2 h-4 w-4" />
                批量导出
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setBatchEditDialogOpen(true)}
                className="hover:bg-background"
              >
                <Edit className="mr-2 h-4 w-4" />
                批量编辑
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-destructive hover:text-destructive hover:bg-background"
                onClick={() => setBatchDeleteDialogOpen(true)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                批量删除
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setSelectedIds([])}
                className="hover:bg-background"
              >
                取消选择
              </Button>
            </div>
          ) : (
            <>
              <Button variant="outline" onClick={() => navigate('/persons/recycle-bin')}>
                <Trash2 className="mr-2 h-4 w-4 text-muted-foreground" />
                回收站
              </Button>
              <Button variant="outline" onClick={() => navigate('/import')}>
                <FileUp className="mr-2 h-4 w-4 text-muted-foreground" />
                导入
              </Button>
              <Button 
                variant="outline"
                onClick={async () => {
                  setIsExporting(true);
                  try {
                    let idsToFetch: string[] = [];
                    if (selectedIds.length > 0) {
                      idsToFetch = selectedIds;
                    } else {
                      // Fetch all matching filters
                      const res = await queryPersons({
                        ...filters,
                        page: 1,
                        page_size: 10000
                      });
                      idsToFetch = res.data.map(d => d.id);
                    }
                    
                    if (idsToFetch.length === 0) {
                      toast.error('没有可导出的数据');
                      return;
                    }

                    const fullData = await getPersonExportData(idsToFetch);
                    setExportData(fullData);
                    setIsExportDialogOpen(true);
                  } catch (err: any) {
                    toast.error('准备导出数据失败: ' + err.message);
                  } finally {
                    setIsExporting(false);
                  }
                }}
                disabled={isExporting}
              >
                {isExporting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2 text-muted-foreground" />}
                {selectedIds.length > 0 ? `导出已选 (${selectedIds.length})` : '导出'}
              </Button>
              <Button onClick={() => navigate('/persons/new')}>
                <Plus className="mr-2 h-4 w-4" />
                新增人员
              </Button>
            </>
          )}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="icon" title="自定义列及排序">
                <Columns className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 p-3 shadow-xl">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b pb-2">
                  <Label className="font-bold">显示列与排序</Label>
                  <span className="text-[10px] text-muted-foreground">可上下拖拽排序</span>
                </div>
                <Reorder.Group
                  axis="y"
                  values={columnOrder}
                  onReorder={setColumnOrder}
                  className="space-y-1"
                >
                  {columnOrder.map((columnId) => {
                    const column = ALL_COLUMNS.find(c => c.id === columnId);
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
                                if (columnId === 'name') return;
                                setVisibleColumns(visibleColumns.filter(id => id !== columnId));
                              }
                            }}
                          />
                          <Label
                            htmlFor={`col-${columnId}`}
                            className="cursor-pointer font-medium select-none truncate"
                          >
                            {column.label}
                          </Label>
                        </div>
                      </Reorder.Item>
                    );
                  })}
                </Reorder.Group>
                <div className="pt-2 border-t flex flex-col gap-2">
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" className="h-7 text-[10px] flex-1" onClick={handleAutoFit}>
                      自动适配宽度
                    </Button>
                    <Button variant="ghost" size="sm" className="h-7 text-[10px] flex-1" onClick={resetLayout}>
                      重置布局
                    </Button>
                  </div>
                  <div className="text-[10px] text-muted-foreground text-center">
                    * 姓名列不可隐藏
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <BatchExportDialog 
        selectedPersons={selectedPersons}
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
        onSuccess={() => setSelectedIds([])}
      />

      <BatchEditDialog 
        selectedIds={selectedIds}
        open={batchEditDialogOpen}
        onOpenChange={setBatchEditDialogOpen}
        onSuccess={() => {
          setSelectedIds([]);
          loadPersons();
        }}
      />

      {/* 批量删除确认对话框 */}
      <AlertDialog open={batchDeleteDialogOpen} onOpenChange={setBatchDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除人员？</AlertDialogTitle>
            <AlertDialogDescription>
              此操作将选中的 <span className="text-primary font-bold">{selectedIds.length}</span> 位人员移至回收站。您可以在回收站中恢复或彻底清除这些数据。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>取消</AlertDialogCancel>
            <AlertDialogAction 
              onClick={(e) => {
                e.preventDefault();
                handleBatchDelete();
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isDeleting}
            >
              {isDeleting ? '正在删除...' : '确认删除'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 单条删除确认对话框 */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除人员？</AlertDialogTitle>
            <AlertDialogDescription>
              此操作将该人员移至回收站。您可以在回收站中恢复或彻底清除该人员的所有档案资料。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>取消</AlertDialogCancel>
            <AlertDialogAction 
              onClick={(e) => {
                e.preventDefault();
                if (deleteId) handleDelete(deleteId);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isDeleting}
            >
              {isDeleting ? '正在删除...' : '确认删除'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 高级筛选面板 */}
      <AdvancedFilterPanel
        filters={filters}
        onFiltersChange={setFilters}
        onSearch={handleSearch}
        onReset={handleReset}
        visibleGroups={visibleFilterGroups}
        onVisibleGroupsChange={setVisibleFilterGroups}
        groupOrder={groupOrder}
        onGroupOrderChange={setGroupOrder}
        expandedGroups={expandedGroups}
        onExpandedGroupsChange={setExpandedGroups}
        visibleFields={visibleFields}
        onVisibleFieldsChange={setVisibleFields}
      />

      <Card className="border-none shadow-sm overflow-hidden bg-card">
        <CardHeader className="bg-primary-deep text-primary-foreground py-3 px-6">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Users className="h-5 w-5" />
              人事档案库
            </CardTitle>
            <div className="text-xs font-medium text-primary-foreground/80 bg-white/10 px-2 py-1 rounded-full backdrop-blur-sm">
              共计 {total} 份档案
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table style={{ tableLayout: 'fixed', width: 'max-content', minWidth: '100%' }}>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead style={{ width: '80px' }}>
                    <div className="flex items-center gap-2">
                      <Checkbox 
                        checked={persons.length > 0 && persons.every(p => selectedIds.includes(p.id))}
                        onCheckedChange={toggleSelectAll}
                      />
                      <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">全选</span>
                    </div>
                  </TableHead>
                  {columnOrder.filter(id => visibleColumns.includes(id)).map(id => {
                    const col = ALL_COLUMNS.find(c => c.id === id);
                    if (!col) return null;
                    return (
                      <ResizableHeader
                        key={id}
                        id={id}
                        label={col.label}
                        width={columnWidths[id] || 150}
                        onResize={handleResize}
                        sortField={filters.sort_field}
                        sortOrder={filters.sort_order}
                        onSort={handleSort}
                      />
                    );
                  })}
                  <TableHead className="text-right" style={{ width: '100px' }}>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={visibleColumns.length + 2} className="text-center py-8">
                      加载中...
                    </TableCell>
                  </TableRow>
                ) : persons.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={visibleColumns.length + 2} className="text-center py-8 text-muted-foreground">
                      暂无数据
                    </TableCell>
                  </TableRow>
                ) : (
                  persons.map((person) => (
                    <PersonRow 
                      key={person.id}
                      person={person}
                      selectedIds={selectedIds}
                      toggleSelect={toggleSelect}
                      navigate={navigate}
                      visibleColumns={visibleColumns}
                      columnOrder={columnOrder}
                      columnWidths={columnWidths}
                      profile={profile}
                      setDeleteId={setDeleteId}
                      dictionaries={dictionaries}
                    />
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {persons.length > 0 && persons.every(p => selectedIds.includes(p.id)) && selectedIds.length < total && (
            <div className="bg-primary/5 border border-primary/20 rounded-md p-2 text-center text-sm mt-2 animate-in fade-in slide-in-from-top-1">
              已选择本页所有 <span className="font-bold">{persons.length}</span> 条记录。
              <Button 
                variant="link" 
                className="h-auto p-0 px-2 font-bold" 
                onClick={async () => {
                  setLoading(true);
                  try {
                    const { getAllPersonIds } = await import('@/db/api');
                    const allIds = await getAllPersonIds(filters);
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

      <ExportExcelDialog
        open={isExportDialogOpen}
        onOpenChange={setIsExportDialogOpen}
        data={exportData}
        columns={EXPORT_COLUMNS}
        filename="人员管理导出"
        totalCount={exportData.length}
        onPrepareRow={(item, selectedColumns) => {
          const row: Record<string, any> = { '序号': exportData.indexOf(item) + 1 };
          
          selectedColumns.forEach(col => {
            const isAuthorized = ['system_admin', 'group_hr_admin', 'company_hr_staff'].includes(profile?.role || '');

            if (col.id === 'education_detail') {
              row[col.label] = item.education?.map((e: any) => 
                `${e.start_date}至${e.end_date} ${e.school} ${e.major} (${e.education_level}${e.degree || ''})`
              ).join('\n') || '';
            } else if (col.id === 'work_detail') {
              row[col.label] = item.work_experience?.map((w: any) => 
                `${w.start_date}至${w.end_date || '至今'} ${w.company} ${w.position}`
              ).join('\n') || '';
            } else if (col.id === 'family_detail') {
              row[col.label] = item.family_member?.map((f: any) => 
                `${f.relationship}: ${f.member_name} (${f.work_or_study_unit}${f.position ? '-' + f.position : ''})`
              ).join('\n') || '';
            } else if (col.id === 'rp_detail') {
              row[col.label] = item.reward_punishment?.map((r: any) => 
                `[${r.rp_type}] ${r.rp_date} ${r.rp_item}`
              ).join('\n') || '';
            } else if (col.id === 'title_detail') {
              row[col.label] = item.professional_title?.map((t: any) => 
                `${t.title_name}(${t.title_level}) ${t.obtain_date}`
              ).join('\n') || '';
            } else if (col.id === 'qualification_detail') {
              const quals = [
                ...(item.registration_qualification || []),
                ...(item.vocational_qualification || []),
                ...(item.certificate_qualification || [])
              ];
              row[col.label] = quals.map((q: any) => `${q.certificate_name || q.name} ${q.obtain_date}`).join('\n') || '';
            } else if (col.id === 'assessment_detail') {
              row[col.label] = item.annual_assessment?.map((a: any) => 
                `${a.assessment_year}: ${a.assessment_result}`
              ).join('\n') || '';
            } else if (col.id === 'contract_detail') {
              row[col.label] = item.contract?.map((c: any) => 
                `${c.contract_type} (${c.start_date}至${c.end_date || '无固定期限'})`
              ).join('\n') || '';
            } else if (col.id === 'passport_detail') {
              row[col.label] = item.passport?.map((p: any) => 
                `${p.passport_type}: ${p.passport_number} (${p.issue_date}至${p.expiry_date})`
              ).join('\n') || '';
            } else if (col.id === 'parttime_detail') {
              row[col.label] = item.parttime?.map((p: any) => 
                `${p.company} ${p.position} (${p.start_date}至${p.end_date || '至今'})`
              ).join('\n') || '';
            } else if (col.id === 'position_change_detail') {
              row[col.label] = item.position_change?.map((p: any) => 
                `${p.change_date} ${p.change_type}: ${p.from_position} -> ${p.to_position}`
              ).join('\n') || '';
            } else if (col.id === 'age') {
              row[col.label] = item.birth_date ? calculateAge(item.birth_date) : '';
            } else if (col.id === 'current_position_date') {
              let date = item.current_position_date || '';
              if (item.current_position) {
                // 优先从异动记录找
                const posChanges = [...(item.position_change || [])]
                  .filter((c: any) => c.to_position === item.current_position && c.change_date)
                  .sort((a: any, b: any) => (b.change_date || '').localeCompare(a.change_date || ''));
                
                if (posChanges.length > 0) {
                  date = posChanges[0].change_date;
                } else {
                  // 其次从工作经历找
                  const works = [...(item.work_experience || [])]
                    .filter((w: any) => w.position === item.current_position && w.start_date)
                    .sort((a: any, b: any) => (b.start_date || '').localeCompare(a.start_date || ''));
                  if (works.length > 0) {
                    date = works[0].start_date;
                  }
                }
              }
              row[col.label] = formatDateToDisplay(date);
            } else if (col.id === 'same_level_date') {
              let date = item.same_level_date || '';
              if (item.current_level) {
                const levelChanges = [...(item.position_change || [])]
                  .filter((c: any) => c.to_level === item.current_level && c.change_date)
                  .sort((a: any, b: any) => (b.change_date || '').localeCompare(a.change_date || ''));
                
                if (levelChanges.length > 0) {
                  date = levelChanges[0].change_date;
                }
              }
              row[col.label] = formatDateToDisplay(date);
            } else if (['birth_date', 'party_join_date', 'work_start_date', 'group_join_date'].includes(col.id)) {
              row[col.label] = formatDateToDisplay(item[col.id]);
            } else if (col.id === 'dimission_date') {
              row[col.label] = formatDateToDisplay(item.dimission_record?.[0]?.dimission_date || item.dimission_record?.dimission_date);
            } else if (col.id === 'retirement_date') {
              row[col.label] = formatDateToDisplay(item.retirement_alert?.[0]?.retirement_date || item.retirement_alert?.retirement_date);
            } else if (col.id === 'id_card') {
              row[col.label] = isAuthorized ? item.id_card : maskIdCard(item.id_card);
            } else if (col.id === 'mobile_phone') {
              row[col.label] = isAuthorized ? item.mobile_phone : maskMobilePhone(item.mobile_phone);
            } else {
              row[col.label] = item[col.id] || '';
            }
          });
          
          return row;
        }}
      />

      <div className="mt-4 flex flex-col items-center">
        <DataTablePagination
          page={page}
          total={total}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setPage(1);
          }}
          pageSizeOptions={[10, 20, 50, 500]}
          selectedCount={selectedIds.length}
        />
      </div>
        </CardContent>
      </Card>
      <BatchImportDialog
        open={isImportDialogOpen}
        onOpenChange={setIsImportDialogOpen}
        onImportSuccess={loadPersons}
      />
    </div>
  );
}
