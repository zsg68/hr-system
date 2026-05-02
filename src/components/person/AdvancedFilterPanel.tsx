import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, ChevronUp, Search, RotateCcw, FolderOpen, ChevronRight, ChevronLeft, Settings2, Trash2, ChevronsUpDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PersonQueryParams, EducationLevel, DegreeType, JobLevel, PoliticalStatus, PersonStatus, IdentityType, ExpansionTemplate } from '@/types/types';
import { useDictionaries } from '@/hooks/useDictionary';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getFilterViews, createFilterView, deleteFilterView, getOrganizationUnits, getDepartmentsByCompany, getPositionsByDept } from '@/db/api';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Loader2, Star } from 'lucide-react';
import type { FilterView } from '@/types/types';

interface AdvancedFilterPanelProps {
  filters: PersonQueryParams;
  onFiltersChange: (filters: PersonQueryParams | ((prev: PersonQueryParams) => PersonQueryParams)) => void;
  onSearch: () => void;
  onReset: () => void;
  visibleGroups?: string[];
  onVisibleGroupsChange?: (groups: string[]) => void;
  groupOrder?: string[];
  onGroupOrderChange?: (order: string[]) => void;
  expandedGroups?: string[];
  onExpandedGroupsChange?: (groups: string[]) => void;
  visibleFields?: Record<string, string[]>;
  onVisibleFieldsChange?: (fields: Record<string, string[]>) => void;
}

export interface FilterGroup {
  id: string;
  label: string;
  defaultOpen: boolean;
  fields: { id: string; label: string }[];
}

export const DEFAULT_FILTER_GROUPS: FilterGroup[] = [
  {
    id: 'global_search',
    label: '全局搜索',
    defaultOpen: true,
    fields: []
  },
  { 
    id: 'basic', 
    label: '基础信息', 
    defaultOpen: true,
    fields: [
      { id: 'name', label: '姓名' },
      { id: 'gender', label: '性别' },
      { id: 'ethnicity', label: '民族' },
      { id: 'id_card', label: '身份证号' },
      { id: 'mobile_phone', label: '手机号' },
      { id: 'birth_date', label: '出生日期' },
      { id: 'age', label: '年龄' },
      { id: 'political_status', label: '政治面貌' },
    ]
  },
  { 
    id: 'work', 
    label: '工作信息', 
    defaultOpen: true,
    fields: [
      { id: 'company_name', label: '工作单位' },
      { id: 'department', label: '部门' },
      { id: 'current_position', label: '现任职务' },
      { id: 'person_status', label: '人员状态' },
      { id: 'current_level', label: '现任职级' },
      { id: 'identity_type', label: '编制身份' },
      { id: 'recruitment_method', label: '招录方式' },
    ]
  },
  { 
    id: 'time', 
    label: '时间范围', 
    defaultOpen: false,
    fields: [
      { id: 'group_join_date', label: '入职集团时间' },
      { id: 'work_start_date', label: '参加工作时间' },
      { id: 'work_years', label: '工龄范围' },
      { id: 'dimission_date', label: '离职日期' },

    ]
  },
  { 
    id: 'education', 
    label: '教育背景', 
    defaultOpen: false,
    fields: [
      { id: 'school', label: '毕业院校' },
      { id: 'major', label: '所学专业' },
    ]
  },
  { 
    id: 'other', 
    label: '其他属性', 
    defaultOpen: false,
    fields: [
      { id: 'native_place', label: '籍贯' },
      { id: 'household_address', label: '户籍地址' },
      { id: 'residence_address', label: '常住地址' },
      { id: 'emergency_contact', label: '紧急联系人' },
    ]
  },
  { 
    id: 'certificate', 
    label: '证书资格', 
    defaultOpen: false,
    fields: [
      { id: 'title_level', label: '职称级别' },
      { id: 'title_name', label: '职称名称' },
      { id: 'title_major', label: '职称专业' },
      { id: 'qualification_name', label: '注册执业资格' },
      { id: 'qualification_major', label: '执业专业' },
      { id: 'cert_category', label: '证书类别' },
      { id: 'cert_name', label: '证书名称' },
    ]
  },
  {
    id: 'quality',
    label: '数据质量',
    defaultOpen: false,
    fields: [
      { id: 'completeness', label: '档案完整度' },
    ]
  },
];

function SortableGroupItem({ 
  group, 
  isVisible, 
  onVisibilityChange 
}: { 
  group: FilterGroup; 
  isVisible: boolean; 
  onVisibilityChange: (visible: boolean) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: group.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    opacity: isDragging ? 0.5 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-2 p-2 rounded-md hover:bg-muted/50 transition-colors",
        isDragging && "bg-muted shadow-sm"
      )}
    >
      <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground">
        <GripVertical className="h-4 w-4" />
      </div>
      <Checkbox 
        id={`group-${group.id}`} 
        checked={isVisible}
        onCheckedChange={(checked) => onVisibilityChange(!!checked)}
      />
      <Label 
        htmlFor={`group-${group.id}`}
        className="text-sm font-normal cursor-pointer flex-1"
      >
        {group.label}
      </Label>
    </div>
  );
}

function MultiSelectFilter({ 
  label, 
  options, 
  value, 
  onChange, 
  searchPlaceholder = "搜索..."
}: { 
  label: string; 
  options: { label: string; value: string }[]; 
  value: string | string[] | undefined; 
  onChange: (value: string[]) => void;
  searchPlaceholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const selectedValues = Array.isArray(value) ? value : (value ? [value] : []);

  return (
    <div className="space-y-1.5 flex flex-col">
      <Label className="text-xs">{label}</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="h-9 justify-between font-normal bg-background px-3"
          >
            <div className="flex gap-1 truncate text-left">
              {selectedValues.length === 0 ? "全部" : 
               selectedValues.length === 1 ? options.find(o => o.value === selectedValues[0])?.label || selectedValues[0] :
               `已选择 ${selectedValues.length} 项`}
            </div>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
          <Command className="border-none shadow-none">
            <CommandInput placeholder={searchPlaceholder} className="h-9 border-none outline-none focus:ring-0" />
            <CommandList className="max-h-60 overflow-y-auto">
              <CommandEmpty>未找到相关选项</CommandEmpty>
              <CommandGroup>
                <CommandItem
                  onSelect={() => {
                    onChange([]);
                    setOpen(false);
                  }}
                  className="cursor-pointer"
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      selectedValues.length === 0 ? "opacity-100" : "opacity-0"
                    )}
                  />
                  全部
                </CommandItem>
                {options.map((option) => (
                  <CommandItem
                    key={option.value}
                    onSelect={() => {
                      const isSelected = selectedValues.includes(option.value);
                      const newValue = isSelected
                        ? selectedValues.filter(v => v !== option.value)
                        : [...selectedValues, option.value];
                      onChange(newValue);
                    }}
                    className="cursor-pointer"
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        selectedValues.includes(option.value) ? "opacity-100" : "opacity-0"
                      )}
                    />
                    {option.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}


export function AdvancedFilterPanel({ 
  filters, 
  onFiltersChange, 
  onSearch, 
  onReset,
  visibleGroups,
  onVisibleGroupsChange,
  groupOrder,
  onGroupOrderChange,
  expandedGroups = [],
  onExpandedGroupsChange,
  visibleFields,
  onVisibleFieldsChange
}: AdvancedFilterPanelProps) {
  const { dictionaries } = useDictionaries([
    'job_level',
    'person_status',
    'political_status',
    'education_level',
    'degree_type',
    'identity_type',
    'ethnicity',
    'title_level',
    'recruitment_method',
    'certificate_category',
    'certificate_name',
  ]);
  const { profile } = useAuth();

  const toggleGroupExpansion = (groupId: string) => {
    if (!onExpandedGroupsChange) return;
    if (expandedGroups.includes(groupId)) {
      onExpandedGroupsChange(expandedGroups.filter(id => id !== groupId));
    } else {
      onExpandedGroupsChange([...expandedGroups, groupId]);
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const defaultIds = DEFAULT_FILTER_GROUPS.map(g => g.id);
  // 合并系统默认分组，确保新添加的分组不会在配置中丢失
  const currentGroupOrder = groupOrder 
    ? [...new Set([...defaultIds.filter(id => !groupOrder.includes(id)), ...groupOrder])] 
    : defaultIds;
    
  const orderedGroups = currentGroupOrder.map(id => 
    DEFAULT_FILTER_GROUPS.find(g => g.id === id)
  ).filter(Boolean) as FilterGroup[];

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id && onGroupOrderChange) {
      const oldIndex = currentGroupOrder.indexOf(active.id as string);
      const newIndex = currentGroupOrder.indexOf(over.id as string);
      onGroupOrderChange(arrayMove(currentGroupOrder, oldIndex, newIndex));
    }
  };

  const jobLevels = dictionaries.job_level || [];
  const personStatusList = dictionaries.person_status || [];
  const politicalStatusList = dictionaries.political_status || [];
  const educationLevels = dictionaries.education_level || [];
  const degreeTypes = dictionaries.degree_type || [];
  const identityTypes = dictionaries.identity_type || [];
  const ethnicities = dictionaries.ethnicity || [];
  const titleLevels = dictionaries.title_level || [];
  const certificateCategories = dictionaries.certificate_category || [];
  const certificateNames = dictionaries.certificate_name || [];

  const [isCollapsed, setIsCollapsed] = useState(true);
  const [availableCompanies, setAvailableCompanies] = useState<string[]>([]);
  const [availableDepartments, setAvailableDepartments] = useState<string[]>([]);
  const [availablePositions, setAvailablePositions] = useState<string[]>([]);
  
  const isCompanyDisabled = profile?.role === 'company_hr_staff' || profile?.role === 'department_head';
  const isDepartmentDisabled = profile?.role === 'department_head';

  useEffect(() => {
    if (profile) {
      if (isCompanyDisabled && profile.company_name && filters.company_name !== profile.company_name) {
        updateFilters({ company_name: profile.company_name });
      }
      if (isDepartmentDisabled && profile.department && filters.department !== profile.department) {
        updateFilters({ department: profile.department });
      }
    }
  }, [profile, isCompanyDisabled, isDepartmentDisabled]);

  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        let units = await getOrganizationUnits();
        // 根据权限过滤单位
        if (isCompanyDisabled && profile?.company_name) {
          units = [profile.company_name];
        }
        setAvailableCompanies(units);
      } catch (error) {
        console.error('获取公司列表失败:', error);
      }
    };
    fetchCompanies();
  }, [profile, isCompanyDisabled]);

  useEffect(() => {
    const fetchDepartments = async () => {
      if (filters.company_name) {
        try {
          let depts = await getDepartmentsByCompany(filters.company_name);
          // 如果是部门主管权限，过滤部门列表
          if (isDepartmentDisabled && profile?.department) {
            depts = depts.filter(d => d === profile.department);
          }
          setAvailableDepartments(depts);
        } catch (error) {
          console.error('获取部门列表失败:', error);
        }
      } else {
        setAvailableDepartments([]);
      }
    };
    fetchDepartments();
  }, [filters.company_name, isDepartmentDisabled, profile]);

  useEffect(() => {
    const fetchPositions = async () => {
      if (filters.company_name && filters.department) {
        try {
          const positions = await getPositionsByDept(filters.company_name, filters.department);
          setAvailablePositions(positions);
        } catch (error) {
          console.error('获取岗位列表失败:', error);
        }
      } else {
        setAvailablePositions([]);
      }
    };
    fetchPositions();
  }, [filters.company_name, filters.department]);

  const updateFilters = (newValues: Partial<PersonQueryParams>) => {
    onFiltersChange(prev => ({ ...prev, ...newValues }));
  };

  const updateFilter = (key: keyof PersonQueryParams, value: any) => {
    updateFilters({ [key]: value });
  };

  const renderBasicInfo = () => {
    const isVisible = (fieldId: string) => {
      if (!visibleFields || !visibleFields.basic) return true;
      return visibleFields.basic.includes(fieldId);
    };
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {isVisible('name') && (
          <div className="space-y-1.5">
            <Label className="text-xs">姓名</Label>
            <Input
              placeholder="请输入姓名"
              value={filters.name || ''}
              onChange={(e) => updateFilter('name', e.target.value)}
              className="h-9"
            />
          </div>
        )}
        {isVisible('gender') && (
          <MultiSelectFilter
            label="性别"
            value={filters.gender}
            options={[
              { label: '男', value: '男' },
              { label: '女', value: '女' }
            ]}
            onChange={(v) => updateFilter('gender', v)}
          />
        )}
        {isVisible('ethnicity') && (
          <MultiSelectFilter
            label="民族"
            value={filters.ethnicity}
            options={ethnicities}
            onChange={(v) => updateFilter('ethnicity', v)}
            searchPlaceholder="搜索民族..."
          />
        )}
        {isVisible('id_card') && (
          <div className="space-y-1.5">
            <Label className="text-xs">身份证号</Label>
            <Input
              placeholder="请输入身份证号"
              value={filters.id_card || ''}
              onChange={(e) => updateFilter('id_card', e.target.value)}
              className="h-9"
            />
          </div>
        )}
        {isVisible('mobile_phone') && (
          <div className="space-y-1.5">
            <Label className="text-xs">手机号</Label>
            <Input
              placeholder="请输入手机号"
              value={filters.mobile_phone || ''}
              onChange={(e) => updateFilter('mobile_phone', e.target.value)}
              className="h-9"
            />
          </div>
        )}
        {isVisible('birth_date') && (
          <div className="space-y-1.5">
            <Label className="text-xs">出生日期范围</Label>
            <div className="flex items-center gap-2">
              <DatePicker 
                value={filters.birth_date_start || ''} 
                onChange={v => updateFilter('birth_date_start', v)}
                className="h-9"
                formatStr="xxxx.xx.xx"
              />
              <span className="text-muted-foreground">-</span>
              <DatePicker 
                value={filters.birth_date_end || ''} 
                onChange={v => updateFilter('birth_date_end', v)}
                className="h-9"
                formatStr="xxxx.xx.xx"
              />
            </div>
          </div>
        )}
        {isVisible('age') && (
          <div className="space-y-1.5">
            <Label className="text-xs">年龄范围</Label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                placeholder="最小"
                value={filters.age_min ?? ''}
                onChange={(e) => updateFilter('age_min', e.target.value === '' ? undefined : Number(e.target.value))}
                className="h-9"
              />
              <span className="text-muted-foreground">-</span>
              <Input
                type="number"
                placeholder="最大"
                value={filters.age_max ?? ''}
                onChange={(e) => updateFilter('age_max', e.target.value === '' ? undefined : Number(e.target.value))}
                className="h-9"
              />
            </div>
          </div>
        )}
        {isVisible('political_status') && (
          <MultiSelectFilter
            label="政治面貌"
            value={filters.political_status}
            options={politicalStatusList.map(s => ({ label: s.label, value: s.value }))}
            onChange={(v) => updateFilter('political_status', v)}
          />
        )}
      </div>
    );
  };

  const renderWorkInfo = () => {
    const isVisible = (fieldId: string) => {
      if (!visibleFields || !visibleFields.work) return true;
      return visibleFields.work.includes(fieldId);
    };
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {isVisible('company_name') && (
          <MultiSelectFilter
            label="工作单位"
            value={filters.company_name}
            options={availableCompanies.map(c => ({ label: c, value: c }))}
            onChange={(v) => updateFilters({ company_name: v, department: [], current_position: [] })}
            searchPlaceholder="搜索单位名称..."
          />
        )}
        {isVisible('department') && (
          <MultiSelectFilter
            label="部门"
            value={filters.department}
            options={availableDepartments.map(d => ({ label: d, value: d }))}
            onChange={(v) => updateFilters({ department: v, current_position: [] })}
            searchPlaceholder="搜索部门名称..."
          />
        )}
        {isVisible('current_position') && (
          <MultiSelectFilter
            label="现任职务"
            value={filters.current_position}
            options={availablePositions.map(p => ({ label: p, value: p }))}
            onChange={(v) => updateFilters({ current_position: v })}
            searchPlaceholder="搜索职务名称..."
          />
        )}
        {isVisible('person_status') && (
          <MultiSelectFilter
            label="人员状态"
            value={filters.person_status}
            options={personStatusList.map(s => ({ label: s.label, value: s.value }))}
            onChange={(v) => updateFilter('person_status', v)}
          />
        )}
        {isVisible('current_level') && (
          <MultiSelectFilter
            label="现任职级"
            value={filters.current_level}
            options={jobLevels.map(l => ({ label: l.label, value: l.value }))}
            onChange={(v) => updateFilter('current_level', v)}
            searchPlaceholder="搜索职级..."
          />
        )}
        {isVisible('identity_type') && (
          <MultiSelectFilter
            label="编制身份"
            value={filters.identity_type}
            options={identityTypes.map(t => ({ label: t.label, value: t.value }))}
            onChange={(v) => updateFilter('identity_type', v)}
          />
        )}
        {isVisible('recruitment_method') && (
          <MultiSelectFilter
            label="招录方式"
            value={filters.recruitment_method}
            options={(dictionaries.recruitment_method || []).map(m => ({ label: m.label, value: m.value }))}
            onChange={(v) => updateFilter('recruitment_method', v)}
          />
        )}
      </div>
    );
  };

  const renderTimeRange = () => {
    const isVisible = (fieldId: string) => {
      if (!visibleFields || !visibleFields.time) return true;
      return visibleFields.time.includes(fieldId);
    };
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {isVisible('group_join_date') && (
          <div className="space-y-1.5">
            <Label className="text-xs">入职集团时间</Label>
            <div className="flex items-center gap-2">
              <DatePicker 
                value={filters.group_join_date_start || ''} 
                onChange={v => updateFilter('group_join_date_start', v)}
                className="h-9"
                formatStr="xxxx.xx"
              />
              <span className="text-muted-foreground">-</span>
              <DatePicker 
                value={filters.group_join_date_end || ''} 
                onChange={v => updateFilter('group_join_date_end', v)}
                className="h-9"
                formatStr="xxxx.xx"
              />
            </div>
          </div>
        )}
        {isVisible('work_start_date') && (
          <div className="space-y-1.5">
            <Label className="text-xs">参加工作时间</Label>
            <div className="flex items-center gap-2">
              <DatePicker 
                value={filters.work_start_date_start || ''} 
                onChange={v => updateFilter('work_start_date_start', v)}
                className="h-9"
                formatStr="xxxx.xx"
              />
              <span className="text-muted-foreground">-</span>
              <DatePicker 
                value={filters.work_start_date_end || ''} 
                onChange={v => updateFilter('work_start_date_end', v)}
                className="h-9"
                formatStr="xxxx.xx"
              />
            </div>
          </div>
        )}
        {isVisible('work_years') && (
          <div className="space-y-1.5">
            <Label className="text-xs">工龄范围 (年)</Label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                placeholder="最小"
                value={filters.work_years_min ?? ''}
                onChange={(e) => updateFilter('work_years_min', e.target.value === '' ? undefined : Number(e.target.value))}
                className="h-9"
              />
              <span className="text-muted-foreground">-</span>
              <Input
                type="number"
                placeholder="最大"
                value={filters.work_years_max ?? ''}
                onChange={(e) => updateFilter('work_years_max', e.target.value === '' ? undefined : Number(e.target.value))}
                className="h-9"
              />
            </div>
          </div>
        )}
        {isVisible('dimission_date') && (
          <div className="space-y-1.5">
            <Label className="text-xs">离职日期</Label>
            <div className="flex items-center gap-2">
              <DatePicker 
                value={filters.dimission_date_start || ''} 
                onChange={v => updateFilter('dimission_date_start', v)}
                className="h-9"
                formatStr="xxxx.xx.xx"
              />
              <span className="text-muted-foreground">-</span>
              <DatePicker 
                value={filters.dimission_date_end || ''} 
                onChange={v => updateFilter('dimission_date_end', v)}
                className="h-9"
                formatStr="xxxx.xx.xx"
              />
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderEducation = () => {
    const isVisible = (fieldId: string) => {
      if (!visibleFields || !visibleFields.education) return true;
      return visibleFields.education.includes(fieldId);
    };
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {isVisible('school') && (
          <div className="space-y-1.5">
            <Label className="text-xs">毕业院校</Label>
            <Input
              placeholder="请输入院校名称"
              value={filters.school || ''}
              onChange={(e) => updateFilter('school', e.target.value)}
              className="h-9"
            />
          </div>
        )}
        {isVisible('major') && (
          <div className="space-y-1.5">
            <Label className="text-xs">所学专业</Label>
            <Input
              placeholder="请输入专业"
              value={filters.major || ''}
              onChange={(e) => updateFilter('major', e.target.value)}
              className="h-9"
            />
          </div>
        )}
      </div>
    );
  };

  const renderOtherAttributes = () => {
    const isVisible = (fieldId: string) => {
      if (!visibleFields || !visibleFields.other) return true;
      return visibleFields.other.includes(fieldId);
    };
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {isVisible('native_place') && (
          <div className="space-y-1.5">
            <Label className="text-xs">籍贯</Label>
            <Input
              placeholder="请输入籍贯"
              value={filters.native_place || ''}
              onChange={(e) => updateFilter('native_place', e.target.value)}
              className="h-9"
            />
          </div>
        )}
        {isVisible('household_address') && (
          <div className="space-y-1.5">
            <Label className="text-xs">户籍地址</Label>
            <Input
              placeholder="请输入户籍地址"
              value={filters.household_address || ''}
              onChange={(e) => updateFilter('household_address', e.target.value)}
              className="h-9"
            />
          </div>
        )}
        {isVisible('residence_address') && (
          <div className="space-y-1.5">
            <Label className="text-xs">常住地址</Label>
            <Input
              placeholder="请输入常住地址"
              value={filters.residence_address || ''}
              onChange={(e) => updateFilter('residence_address', e.target.value)}
              className="h-9"
            />
          </div>
        )}
        {isVisible('emergency_contact') && (
          <div className="space-y-1.5">
            <Label className="text-xs">紧急联系人</Label>
            <Input
              placeholder="请输入紧急联系人"
              value={filters.emergency_contact || ''}
              onChange={(e) => updateFilter('emergency_contact', e.target.value)}
              className="h-9"
            />
          </div>
        )}
      </div>
    );
  };

  const renderCertificateInfo = () => {
    const isVisible = (fieldId: string) => {
      if (!visibleFields || !visibleFields.certificate) return true;
      return visibleFields.certificate.includes(fieldId);
    };
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {isVisible('title_level') && (
          <MultiSelectFilter
            label="职称级别"
            value={filters.title_level}
            options={titleLevels.map(l => ({ label: l.label, value: l.value }))}
            onChange={(v) => updateFilter('title_level', v)}
          />
        )}
        {isVisible('title_name') && (
          <div className="space-y-1.5">
            <Label className="text-xs">职称名称</Label>
            <Input
              placeholder="请输入职称名称"
              value={filters.title_name || ''}
              onChange={(e) => updateFilter('title_name', e.target.value)}
              className="h-9"
            />
          </div>
        )}
        {isVisible('title_major') && (
          <div className="space-y-1.5">
            <Label className="text-xs">职称专业</Label>
            <Input
              placeholder="请输入职称专业"
              value={filters.title_major || ''}
              onChange={(e) => updateFilter('title_major', e.target.value)}
              className="h-9"
            />
          </div>
        )}
        {isVisible('qualification_name') && (
          <div className="space-y-1.5">
            <Label className="text-xs">注册执业资格</Label>
            <Input
              placeholder="请输入证书名称"
              value={filters.qualification_name || ''}
              onChange={(e) => updateFilter('qualification_name', e.target.value)}
              className="h-9"
            />
          </div>
        )}
        {isVisible('qualification_major') && (
          <div className="space-y-1.5">
            <Label className="text-xs">执业专业</Label>
            <Input
              placeholder="请输入专业"
              value={filters.qualification_major || ''}
              onChange={(e) => updateFilter('qualification_major', e.target.value)}
              className="h-9"
            />
          </div>
        )}
        {isVisible('cert_category') && (
          <MultiSelectFilter
            label="证书类别"
            value={filters.cert_category}
            options={certificateCategories.map(c => ({ label: c.label, value: c.value }))}
            onChange={(v) => updateFilter('cert_category', v)}
          />
        )}
        {isVisible('cert_name') && (
          <MultiSelectFilter
            label="证书名称"
            value={filters.cert_name}
            options={certificateNames.map(n => ({ label: n.label, value: n.value }))}
            onChange={(v) => updateFilter('cert_name', v)}
          />
        )}
      </div>
    );
  };

  const renderQualityInfo = () => {
    const isVisible = (fieldId: string) => {
      if (!visibleFields || !visibleFields.quality) return true;
      return visibleFields.quality.includes(fieldId);
    };
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3 pt-1 border-t border-dashed mt-2 first:mt-0 first:pt-0 first:border-t-0">
        {isVisible('completeness') && (
          <div className="space-y-1.5 md:col-span-2">
            <Label className="text-xs font-medium text-muted-foreground">档案完整度范围 (%)</Label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                placeholder="最小分值 (0-100)"
                min={0}
                max={100}
                value={filters.completeness_min ?? ''}
                onChange={(e) => updateFilter('completeness_min', e.target.value === '' ? undefined : Number(e.target.value))}
                className="h-9"
              />
              <span className="text-muted-foreground text-sm">-</span>
              <Input
                type="number"
                placeholder="最大分值 (0-100)"
                min={0}
                max={100}
                value={filters.completeness_max ?? ''}
                onChange={(e) => updateFilter('completeness_max', e.target.value === '' ? undefined : Number(e.target.value))}
                className="h-9"
              />
            </div>
          </div>
        )}
      </div>
    );
  };

  const groupRenderers: Record<string, () => React.ReactNode> = {
    basic: renderBasicInfo,
    work: renderWorkInfo,
    time: renderTimeRange,
    education: renderEducation,
    other: renderOtherAttributes,
    certificate: renderCertificateInfo,
    quality: renderQualityInfo,
  };

  if (isCollapsed) {
    return (
      <div className="border rounded-lg p-2 bg-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsCollapsed(false)}
              className="h-8"
            >
              <ChevronRight className="h-4 w-4 mr-1" />
              展开筛选
            </Button>
            <span className="text-sm text-muted-foreground">
              {Object.values(filters).filter(v => v !== undefined && v !== '' && v !== 'all').length} 个筛选条件
            </span>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={onSearch} className="h-8">
              <Search className="h-3.5 w-3.5 mr-1" />
              查询
            </Button>
            <Button variant="outline" size="sm" onClick={onReset} className="h-8">
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              重置
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="border rounded-lg bg-card overflow-hidden">
        <div className="p-3 border-b bg-muted/30">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="flex items-center gap-2 shrink-0">
                <h3 className="font-semibold whitespace-nowrap">高级筛选</h3>
                {(onVisibleGroupsChange || onGroupOrderChange) && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                        <Settings2 className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-64 p-3" align="start">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-semibold">配置筛选分组</h4>
                        </div>
                        
                        <DndContext
                          sensors={sensors}
                          collisionDetection={closestCenter}
                          onDragEnd={handleDragEnd}
                        >
                          <SortableContext 
                            items={currentGroupOrder} 
                            strategy={verticalListSortingStrategy}
                          >
                            <div className="space-y-1">
                              {orderedGroups.map(group => (
                                <SortableGroupItem 
                                  key={group.id}
                                  group={group}
                                  isVisible={visibleGroups ? visibleGroups.includes(group.id) : true}
                                  onVisibilityChange={(checked) => {
                                    if (!onVisibleGroupsChange) return;
                                    const current = visibleGroups || DEFAULT_FILTER_GROUPS.map(g => g.id);
                                    if (checked) {
                                      onVisibleGroupsChange([...current, group.id]);
                                    } else {
                                      onVisibleGroupsChange(current.filter(id => id !== group.id));
                                    }
                                  }}
                                />
                              ))}
                            </div>
                          </SortableContext>
                        </DndContext>

                        <p className="text-[10px] text-muted-foreground border-t pt-2">
                          勾选显示区块，拖拽左侧抓取柄调整顺序
                        </p>
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1 border-r pr-2 mr-1">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => onExpandedGroupsChange?.(DEFAULT_FILTER_GROUPS.map(g => g.id))} 
                  className="h-7 px-2 text-xs"
                >
                  全部展开
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => onExpandedGroupsChange?.([])} 
                  className="h-7 px-2 text-xs"
                >
                  全部折叠
                </Button>
              </div>
              
              <Button size="sm" onClick={onSearch} className="h-8">
                <Search className="h-3.5 w-3.5 mr-1" />
                查询
              </Button>
              <Button variant="outline" size="sm" onClick={onReset} className="h-8">
                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                重置
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsCollapsed(true)}
                className="h-8 px-2"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-3">
          {/* 动态渲染筛选组 - 标签化一行显示以节省空间 */}
          <div className="flex flex-wrap gap-2 mb-4">
            {orderedGroups.map(group => {
              if (visibleGroups && !visibleGroups.includes(group.id)) return null;
              // 全局搜索栏不以标签形式显示
              if (group.id === 'global_search') return null;
              
              const isExpanded = expandedGroups.includes(group.id);
              
              return (
                <div 
                  key={group.id} 
                  onClick={() => toggleGroupExpansion(group.id)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-full border cursor-pointer transition-all duration-200 select-none text-xs md:text-sm shadow-sm",
                    isExpanded 
                      ? "bg-primary text-primary-foreground border-primary" 
                      : "bg-background hover:bg-muted border-border hover:border-muted-foreground/30"
                  )}
                >
                  <Checkbox
                    checked={isExpanded}
                    onCheckedChange={() => toggleGroupExpansion(group.id)}
                    onClick={(e) => e.stopPropagation()}
                    className={cn(
                      "h-3.5 w-3.5 transition-colors",
                      isExpanded && "border-primary-foreground data-[state=checked]:bg-primary-foreground data-[state=checked]:text-primary"
                    )}
                  />
                  <span className="font-medium whitespace-nowrap">{group.label}</span>
                </div>
              );
            })}
          </div>

          {/* 筛选内容区 */}
          <div className="space-y-4">
            {orderedGroups.map(group => {
              if (visibleGroups && !visibleGroups.includes(group.id)) return null;
              
              // 特殊处理全局搜索栏
              if (group.id === 'global_search') {
                return (
                  <div key="global_search" className="flex items-center gap-3 mb-2 p-3 bg-muted/20 rounded-lg border border-border/50 animate-in fade-in slide-in-from-top-1 duration-200">
                    <Label className="text-sm font-semibold shrink-0 flex items-center gap-2">
                      <Search className="h-4 w-4" />
                      全局搜索
                    </Label>
                    <div className="relative flex-1">
                      <Input
                        placeholder="搜索姓名、身份证、手机号、部门、职务..."
                        className="h-10 pl-3 bg-background"
                        value={filters.keyword || ''}
                        onChange={(e) => updateFilter('keyword', e.target.value)}
                      />
                    </div>
                  </div>
                );
              }

              const renderer = groupRenderers[group.id];
              const isExpanded = expandedGroups.includes(group.id);
              
              if (!isExpanded || !renderer) return null;
              
              return (
                <div key={group.id} className="border rounded-lg bg-card shadow-sm overflow-hidden animate-in fade-in slide-in-from-top-1 duration-200">
                  <div className="px-3 py-2 bg-muted/30 border-b flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{group.label}</span>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-6 w-6 p-0 hover:bg-muted rounded-full"
                      onClick={() => toggleGroupExpansion(group.id)}
                    >
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="p-3 pt-2">
                    {renderer()}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
