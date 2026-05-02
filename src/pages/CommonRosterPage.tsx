import { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  FileText, Download, Filter, Search, Calendar, 
  Users, UserMinus, UserPlus, Heart, Award,
  Loader2, ChevronRight, Settings2, GripVertical, Check
} from 'lucide-react';
import { getCommonRosterData, getPersonExportData, getOrganizationUnits, getDepartmentsByCompany, supabase } from '@/db/api';
import { toast } from 'sonner';
import { formatDateToDisplay, calculateAge } from '@/utils/dateFormat';
import { maskIdCard, maskMobilePhone } from '@/utils/validation';
import { useDictionaries } from '@/hooks/useDictionary';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import { ExportExcelDialog, type ExportColumn } from '@/components/common/ExportExcelDialog';

import * as XLSX from 'xlsx';
import { cn } from '@/lib/utils';
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";


type RosterType = 'common' | 'middle_management' | 'party_members' | 'new_employees';

interface ColumnDef {
  id: string;
  label: string;
  group?: string;
  render?: (item: any) => React.ReactNode;
  exportValue?: (item: any) => string | number;
}

const ALL_COLUMNS: ColumnDef[] = [
  // 基本信息
  { id: 'company_name', label: '就职单位', group: '基本信息' },
  { id: 'name', label: '姓名', group: '基本信息', render: (item) => <div className="font-semibold">{item.name}</div> },
  { id: 'gender', label: '性别', group: '基本信息' },
  { id: 'ethnicity', label: '民族', group: '基本信息' },
  { id: 'birth_date', label: '出生日期', group: '基本信息', render: (item) => formatDateToDisplay(item.birth_date) },
  { id: 'id_card', label: '身份证号', group: '基本信息', render: (item) => maskIdCard(item.id_card) },
  { id: 'age', label: '年龄', group: '基本信息', render: (item) => item.birth_date ? calculateAge(item.birth_date) : '/' },
  { id: 'native_place', label: '籍贯', group: '基本信息' },
  { id: 'residence_street', label: '现居住地-街道', group: '基本信息' },
  { id: 'residence_community', label: '现居住地-社区', group: '基本信息' },
  { id: 'residence_address', label: '现居住地-详细地址', group: '基本信息' },
  { id: 'mobile_phone', label: '手机号', group: '基本信息', render: (item) => maskMobilePhone(item.mobile_phone) },
  { id: 'virtual_phone', label: '虚拟号', group: '基本信息' },

  // 工作与职务信息
  { id: 'retirement_years', label: '离退休年限', group: '工作信息' },
  { id: 'retirement_age', label: '离退休年纪', group: '工作信息' },
  { id: 'identity_type', label: '身份编制', group: '工作信息' },
  { id: 'current_position', label: '现任职务', group: '工作信息' },
  { id: 'major_match', label: '与所学专业是否对口', group: '工作信息' },
  { id: 'position_category', label: '岗位类别', group: '工作信息' },
  { id: 'current_level', label: '现任职级', group: '工作信息' },
  { id: 'current_position_date', label: '任现职时间', group: '工作信息', 
    render: (item) => {
      let date = item.current_position_date || '';
      if (item.current_position) {
        const posChanges = [...(item.position_change || [])]
          .filter(c => c.to_position === item.current_position && c.change_date)
          .sort((a, b) => (b.change_date || '').localeCompare(a.change_date || ''));
        if (posChanges.length > 0) {
          date = posChanges[0].change_date;
        } else {
          const works = [...(item.work_experience || [])]
            .filter(w => w.position === item.current_position && w.start_date)
            .sort((a, b) => (b.start_date || '').localeCompare(a.start_date || ''));
          if (works.length > 0) {
            date = works[0].start_date;
          }
        }
      }
      return formatDateToDisplay(date);
    }
  },
  { id: 'same_level_date', label: '任同职级时间', group: '工作信息', 
    render: (item) => {
      let date = item.same_level_date || '';
      if (item.current_level) {
        const levelChanges = [...(item.position_change || [])]
          .filter(c => c.to_level === item.current_level && c.change_date)
          .sort((a, b) => (b.change_date || '').localeCompare(a.change_date || ''));
        if (levelChanges.length > 0) {
          date = levelChanges[0].change_date;
        }
      }
      return formatDateToDisplay(date);
    }
  },
  { id: 'secondment_status', label: '借、调用情况', group: '工作信息' },
  { id: 'work_start_date', label: '参加工作时间', group: '工作信息', render: (item) => formatDateToDisplay(item.work_start_date) },
  { id: 'political_status', label: '政治面貌', group: '工作信息' },
  { id: 'party_join_date', label: '入党（团）时间', group: '工作信息', render: (item) => formatDateToDisplay(item.party_join_date) },
  { id: 'group_join_date', label: '入职本集团时间', group: '工作信息', render: (item) => formatDateToDisplay(item.group_join_date) },
  { id: 'previous_employer', label: '入职前单位名称', group: '工作信息' },
  { id: 'first_position_in_group', label: '入职集团职务', group: '工作信息' },
  { id: 'recruitment_method', label: '招录方式', group: '工作信息' },

  // 教育信息
  { id: 'highest_education', label: '最高学历', group: '教育信息' },
  { id: 'full_time_school_major', label: '全日制教育-院校专业', group: '教育信息' },
  { id: 'full_time_start_date', label: '全日制教育-入学时间', group: '教育信息', render: (item) => formatDateToDisplay(item.full_time_start_date) },
  { id: 'full_time_end_date', label: '全日制教育-毕业时间', group: '教育信息', render: (item) => formatDateToDisplay(item.full_time_end_date) },
  { id: 'full_time_education', label: '全日制教育-学历', group: '教育信息' },
  { id: 'full_time_degree', label: '全日制教育-学位', group: '教育信息' },
  
  { id: 'part_time_school_major', label: '在职教育-院校专业', group: '教育信息' },
  { id: 'part_time_start_date', label: '在职教育-入学时间', group: '教育信息', render: (item) => formatDateToDisplay(item.part_time_start_date) },
  { id: 'part_time_end_date', label: '在职教育-毕业时间', group: '教育信息', render: (item) => formatDateToDisplay(item.part_time_end_date) },
  { id: 'part_time_education', label: '在职教育-学历', group: '教育信息' },
  { id: 'part_time_degree', label: '在职教育-学位', group: '教育信息' },

  // 资格证书
  { id: 'professional_technical_title', label: '专业技术职称', group: '资格证书' },
  { id: 'professional_technical_time', label: '职称取得时间', group: '资格证书', render: (item) => formatDateToDisplay(item.professional_technical_time) },
  { id: 'professional_technical_major', label: '职称专业', group: '资格证书' },
  { id: 'registration_qualification', label: '注册（执业资格）', group: '资格证书' },
  { id: 'vocational_qualification', label: '职业资格', group: '资格证书' },
  { id: 'cert_category', label: '证书类别', group: '资格证书' },
  { id: 'cert_name', label: '证书名称', group: '资格证书' },

  // 其他
  { id: 'person_status', label: '人员状态', group: '其他', render: (item) => <Badge variant="outline">{item.person_status}</Badge> },
  { id: 'remark', label: '备注', group: '其他' },
];

function SortableItem({ id, label, checked, onToggle }: any) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 p-2 bg-background border rounded-md mb-2 group shadow-sm"
    >
      <div {...attributes} {...listeners} className="cursor-grab text-muted-foreground hover:text-foreground">
        <GripVertical className="h-4 w-4" />
      </div>
      <Checkbox 
        id={`col-${id}`} 
        checked={checked} 
        onCheckedChange={() => onToggle(id)}
      />
      <label 
        htmlFor={`col-${id}`}
        className="text-sm font-medium flex-1 cursor-pointer select-none"
      >
        {label}
      </label>
    </div>
  );
}

const ROSTER_CONFIGS: Record<RosterType, { title: string; icon: any; showDateRange: boolean; dateLabel?: string }> = {
  common: {
    title: '常规',
    icon: FileText,
    showDateRange: false
  },
  middle_management: {
    title: '集团中层干部花名册',
    icon: Users,
    showDateRange: false
  },
  party_members: {
    title: '党员花名册',
    icon: Award,
    showDateRange: false
  },
  new_employees: {
    title: '新入职人员花名册',
    icon: UserPlus,
    showDateRange: true,
    dateLabel: '入职时间'
  }
};

const EXPORT_COLUMNS: ExportColumn[] = ALL_COLUMNS.map(col => ({
  id: col.id,
  label: col.label,
  group: col.group
}));

export default function CommonRosterPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rosterType = (searchParams.get('type') as RosterType) || 'common';
  const config = ROSTER_CONFIGS[rosterType];

  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [exportData, setExportData] = useState<any[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const { dictionaries } = useDictionaries(['job_level', 'person_status', 'political_status', 'certificate_category', 'certificate_name']);

  // Column configuration
  const [columnOrder, setColumnOrder] = useState<string[]>(ALL_COLUMNS.map(c => c.id));
  const [enabledColumnIds, setEnabledColumnIds] = useState<string[]>([]);
  const [isColumnConfigDirty, setIsColumnConfigDirty] = useState(false);

  useEffect(() => {
    if (!isColumnConfigDirty) {
      let defaultCols = ['name', 'company_name', 'department', 'current_position', 'current_level', 'political_status', 'group_join_date'];
      if (rosterType === 'common') {
        defaultCols = ['name', 'company_name', 'current_position', 'current_level', 'identity_type', 'mobile_phone', 'person_status'];
      } else if (rosterType === 'party_members') {
        defaultCols = ['name', 'company_name', 'department', 'current_position', 'current_level', 'party_join_date', 'political_status'];
      }
      setEnabledColumnIds(defaultCols);
      // Reset column order to default as well when switching roster types if not dirty
      setColumnOrder(ALL_COLUMNS.map(c => c.id));
    }
  }, [rosterType, isColumnConfigDirty]);

  const enabledColumns = useMemo(() => {
    return columnOrder
      .filter(id => enabledColumnIds.includes(id))
      .map(id => ALL_COLUMNS.find(col => col.id === id))
      .filter(Boolean) as ColumnDef[];
  }, [columnOrder, enabledColumnIds]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    if (active && over && active.id !== over.id) {
      setColumnOrder((items) => {
        const oldIndex = items.indexOf(active.id);
        const newIndex = items.indexOf(over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
      setIsColumnConfigDirty(true);
    }
  };

  const toggleColumn = (id: string) => {
    setIsColumnConfigDirty(true);
    setEnabledColumnIds(prev => {
      if (prev.includes(id)) {
        if (prev.length <= 1) {
          toast.error('至少保留一列');
          return prev;
        }
        return prev.filter(c => c !== id);
      }
      return [...prev, id];
    });
  };

  // Filters
  const [companyName, setCompanyName] = useState('all');
  const [department, setDepartment] = useState('all');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [companies, setCompanies] = useState<string[]>([]);
  const [availableDepartments, setAvailableDepartments] = useState<string[]>([]);

  // Default date range for last month if applicable
  useEffect(() => {
    if (config.showDateRange) {
      const end = new Date();
      const start = new Date();
      start.setMonth(start.getMonth() - 1);
      
      setDateStart(start.toISOString().split('T')[0]);
      setDateEnd(end.toISOString().split('T')[0]);
    } else {
      setDateStart('');
      setDateEnd('');
    }
    setPage(1);
  }, [rosterType]);

  useEffect(() => {
    fetchCompanies();
  }, []);

  useEffect(() => {
    const fetchDepartments = async () => {
      setDepartment('all');
      if (companyName && companyName !== 'all') {
        const depts = await getDepartmentsByCompany(companyName);
        setAvailableDepartments(depts);
      } else {
        setAvailableDepartments([]);
      }
    };
    fetchDepartments();
  }, [companyName]);

  useEffect(() => {
    fetchData();
  }, [rosterType, page, companyName, department, dateStart, dateEnd]);

  async function fetchCompanies() {
    const units = await getOrganizationUnits();
    setCompanies(units);
  }

  async function fetchData() {
    setLoading(true);
    try {
      const res = await getCommonRosterData(rosterType, {
        date_start: dateStart || undefined,
        date_end: dateEnd || undefined,
        company_name: companyName,
        department: department === 'all' ? undefined : department,
        page,
        page_size: pageSize
      });
      setData(res.data);
      setTotal(res.total);
    } catch (error: any) {
      toast.error('加载花名册失败: ' + error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <FileText className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">常用花名册</h1>
            <p className="text-sm text-muted-foreground">根据系统档案实时统计生成</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Settings2 className="h-4 w-4 mr-2" />
                显示列与排序
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md max-h-[80vh] flex flex-col">
              <DialogHeader>
                <DialogTitle>设置显示列与排序</DialogTitle>
                <p className="text-xs text-muted-foreground">拖动图标可调整显示顺序，勾选可设置显示或隐藏</p>
              </DialogHeader>
              <div className="flex-1 overflow-y-auto pr-2 py-4">
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={columnOrder}
                    strategy={verticalListSortingStrategy}
                  >
                    {columnOrder.map((id) => {
                      const col = ALL_COLUMNS.find(c => c.id === id);
                      if (!col) return null;
                      return (
                        <SortableItem 
                          key={id} 
                          id={id} 
                          label={col.label}
                          checked={enabledColumnIds.includes(id)}
                          onToggle={toggleColumn}
                        />
                      );
                    })}
                  </SortableContext>
                </DndContext>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => {
                  setIsColumnConfigDirty(false);
                  let defaultCols = ['name', 'company_name', 'department', 'current_position', 'current_level', 'political_status', 'group_join_date'];
                  if (rosterType === 'common') {
                    defaultCols = ['name', 'company_name', 'current_position', 'current_level', 'identity_type', 'mobile_phone', 'person_status'];
                  } else if (rosterType === 'party_members') {
                    defaultCols = ['name', 'company_name', 'department', 'current_position', 'current_level', 'party_join_date', 'political_status'];
                  }
                  setEnabledColumnIds(defaultCols);
                  setColumnOrder(ALL_COLUMNS.map(c => c.id));
                }}>
                  重置默认
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Button 
            onClick={async () => {
              setIsExporting(true);
              try {
                let idsToFetch: string[] = [];
                if (selectedIds.length > 0) {
                  idsToFetch = selectedIds;
                } else {
                  const res = await getCommonRosterData(rosterType, {
                    date_start: dateStart || undefined,
                    date_end: dateEnd || undefined,
                    company_name: companyName,
                    department: department === 'all' ? undefined : department,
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
            disabled={loading || data.length === 0 || isExporting}
          >
            {isExporting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
            {selectedIds.length > 0 ? `导出已选 (${selectedIds.length})` : '导出 Excel'}
          </Button>
        </div>
      </div>

      <ExportExcelDialog 
        open={isExportDialogOpen}
        onOpenChange={setIsExportDialogOpen}
        data={exportData}
        columns={EXPORT_COLUMNS}
        filename={config.title}
        sheetName="花名册"
        totalCount={exportData.length}
        rosterType={rosterType}
        onPrepareRow={(item, selectedColumns) => {
          const row: Record<string, any> = { '序号': exportData.indexOf(item) + 1 };
          
          selectedColumns.forEach(col => {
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
                const posChanges = [...(item.position_change || [])]
                  .filter(c => c.to_position === item.current_position && c.change_date)
                  .sort((a, b) => (b.change_date || '').localeCompare(a.change_date || ''));
                if (posChanges.length > 0) {
                  date = posChanges[0].change_date;
                } else {
                  const works = [...(item.work_experience || [])]
                    .filter(w => w.position === item.current_position && w.start_date)
                    .sort((a, b) => (b.start_date || '').localeCompare(a.start_date || ''));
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
                  .filter(c => c.to_level === item.current_level && c.change_date)
                  .sort((a, b) => (b.change_date || '').localeCompare(a.change_date || ''));
                if (levelChanges.length > 0) {
                  date = levelChanges[0].change_date;
                }
              }
              row[col.label] = formatDateToDisplay(date);
            } else if (['birth_date', 'party_join_date', 'work_start_date', 'group_join_date', 'full_time_start_date', 'full_time_end_date', 'part_time_start_date', 'part_time_end_date', 'professional_technical_time'].includes(col.id)) {
              row[col.label] = formatDateToDisplay(item[col.id]);
            } else {
              row[col.label] = item[col.id] || '';
            }
          });
          
          return row;
        }}
      />

      <Tabs 
        value={rosterType} 
        onValueChange={(value) => setSearchParams({ type: value })}
        className="w-full"
      >
        <TabsList className="grid w-full grid-cols-4 h-auto p-1 bg-muted/50 border mb-6">
          {(Object.entries(ROSTER_CONFIGS) as [RosterType, typeof ROSTER_CONFIGS['common']][]).map(([type, cfg]) => (
            <TabsTrigger 
              key={type} 
              value={type}
              className="py-2.5 flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm"
            >
              <cfg.icon className="h-4 w-4" />
              <span className="truncate">{cfg.title}</span>
            </TabsTrigger>
          ))}
        </TabsList>

      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="space-y-2">
              <Label>工作单位</Label>
              <Select value={companyName} onValueChange={setCompanyName}>
                <SelectTrigger>
                  <SelectValue placeholder="全部单位" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部单位</SelectItem>
                  {companies.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>部门</Label>
              <Select 
                value={department} 
                onValueChange={setDepartment}
                disabled={companyName === 'all'}
              >
                <SelectTrigger>
                  <SelectValue placeholder="全部部门" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部部门</SelectItem>
                  {availableDepartments.map(d => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {config.showDateRange && (
              <>
                <div className="space-y-2">
                  <Label>{config.dateLabel} (起)</Label>
                  <Input 
                    type="date" 
                    value={dateStart} 
                    onChange={(e) => setDateStart(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>{config.dateLabel} (止)</Label>
                  <Input 
                    type="date" 
                    value={dateEnd} 
                    onChange={(e) => setDateEnd(e.target.value)}
                  />
                </div>
              </>
            )}
            {!config.showDateRange && (
               <Button variant="secondary" onClick={fetchData} className="w-full">
                <Search className="h-4 w-4 mr-2" />
                查询
               </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px] whitespace-nowrap">
                  <Checkbox 
                    checked={data.length > 0 && selectedIds.length === data.length}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelectedIds(data.map(item => item.id));
                      } else {
                        setSelectedIds([]);
                      }
                    }}
                  />
                </TableHead>
                <TableHead className="w-[80px] whitespace-nowrap">序号</TableHead>
                {enabledColumns.map(col => (
                  <TableHead key={col.id} className="whitespace-nowrap">{col.label}</TableHead>
                ))}
                <TableHead className="text-right whitespace-nowrap">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={enabledColumns.length + 3} className="h-64 text-center">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                    <p className="mt-2 text-muted-foreground">正在加载数据...</p>
                  </TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={enabledColumns.length + 3} className="h-64 text-center text-muted-foreground">
                    未找到相关记录
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item, index) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Checkbox 
                        checked={selectedIds.includes(item.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedIds(prev => [...prev, item.id]);
                          } else {
                            setSelectedIds(prev => prev.filter(id => id !== item.id));
                          }
                        }}
                      />
                    </TableCell>
                    <TableCell className="font-medium whitespace-nowrap">
                      {(page - 1) * pageSize + index + 1}
                    </TableCell>
                    {enabledColumns.map(col => (
                      <TableCell key={col.id} className="whitespace-nowrap">
                        {col.id === 'cert_category' && dictionaries?.certificate_category ? (
                          dictionaries.certificate_category.find(d => d.value === item[col.id])?.label || item[col.id] || '/'
                        ) : col.id === 'cert_name' && dictionaries?.certificate_name ? (
                          dictionaries.certificate_name.find(d => d.value === item[col.id])?.label || item[col.id] || '/'
                        ) : col.render ? col.render(item) : (item[col.id] || '/')}
                      </TableCell>
                    ))}
                    <TableCell className="text-right whitespace-nowrap">
                       <Button variant="ghost" size="sm" asChild>
                          <Link to={`/persons/${item.id}`}>
                            查看档案
                          </Link>
                       </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <div className="p-4 border-t">
            <DataTablePagination
              page={page}
              total={total}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        </CardContent>
      </Card>
      </Tabs>
    </div>
  );
}
