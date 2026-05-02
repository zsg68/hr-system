import { useState, useEffect, useMemo } from 'react';
import { differenceInDays, parseISO, isAfter } from 'date-fns';
import { ImageUpload } from '@/components/ui/image-upload';
import { useParams, useNavigate } from 'react-router-dom';
import { getPersonById } from '@/db/api';
import type { Person } from '@/types/types';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { ChevronLeft, FileDown, Trash2, Loader2, Edit, CheckCircle2, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { EducationTab } from '@/components/person/tabs/EducationTab';
import { WorkExperienceTab } from '@/components/person/tabs/WorkExperienceTab';
import { AnnualAssessmentTab } from '@/components/person/tabs/AnnualAssessmentTab';
import { FamilyMemberTab } from '@/components/person/tabs/FamilyMemberTab';
import { ContractTab } from '@/components/person/tabs/ContractTab';
import { RewardPunishmentTab } from '@/components/person/tabs/RewardPunishmentTab';
import { CertificateQualificationTab } from '@/components/person/detail/CertificateQualificationTab';
import { PassportTab } from '@/components/person/tabs/PassportTab';
import { ParttimeTab } from '@/components/person/tabs/ParttimeTab';
import { PositionChangeTab } from '@/components/person/tabs/PositionChangeTab';
import { ResumeDialog } from '@/components/person/ResumeDialog';
import { formatDateToDisplay, calculateAge } from '@/utils/dateFormat';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel
} from '@/components/ui/dropdown-menu';
import { exportCadreFormDirect, exportBasicFormDirect } from '@/utils/wordExportDirect';
import { CompletenessIndicator } from '@/components/person/CompletenessIndicator';
import { 
  getEducationsByPersonId, 
  getWorkExperiencesByPersonId, 
  getWorkSubExperiencesByPersonId, 
  getFamilyMembersByPersonId, 
  getRewardPunishmentsByPersonId, 
  getAnnualAssessmentsByPersonId,
  getPositionChangesByPersonId,
  getCertificateQualificationsByPersonId,
  getLatestSalaryPaymentByPersonId,
  getLeaveSummaryByPersonId,
  getContractsByPersonId,
  getPassportsByPersonId,
  getParttimesByPersonId,
  templateAPI,
  deletePerson,
  getPersonActivityLogs,
  getUserPreferences,
  updateUserPreferences,
  updatePerson,
  uploadPersonPhoto
} from '@/db/api';
import { useAuth } from '@/contexts/AuthContext';
import { ActivityLogTimeline } from '@/components/person/ActivityLogTimeline';
import { History, ChevronRight, Filter, X, Search } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import { exportWithCustomTemplate } from '@/utils/wordExport';
import type { ExportTemplate, SalaryPayment, LeaveSummary, CertificateQualification, Contract, Passport } from '@/types/types';
import { calculateRetirement, getAlertLevelInfo } from '@/utils/retirement';
import { AlertCircle, HelpCircle, Wallet, Clock, FileText } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export default function PersonDetailPage() {
  const { profile } = useAuth();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [person, setPerson] = useState<Person | null>(null);
  const [salarySummary, setSalarySummary] = useState<SalaryPayment | null>(null);
  const [leaveSummary, setLeaveSummary] = useState<LeaveSummary | null>(null);
  const [certificates, setCertificates] = useState<CertificateQualification[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [passports, setPassports] = useState<Passport[]>([]);
  const [parttimes, setParttimes] = useState<any[]>([]);
  const [educations, setEducations] = useState<any[]>([]);
  const [workExps, setWorkExps] = useState<any[]>([]);
  const [familyMembers, setFamilyMembers] = useState<any[]>([]);
  const [rewardPunishments, setRewardPunishments] = useState<any[]>([]);
  const [annualAssessments, setAnnualAssessments] = useState<any[]>([]);
  const [positionChanges, setPositionChanges] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [resumeDialogOpen, setResumeDialogOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [customTemplates, setCustomTemplates] = useState<ExportTemplate[]>([]);
  const [activeTab, setActiveTab] = useState('base');
  const [activatedTabs, setActivatedTabs] = useState<Set<string>>(new Set(['base']));
  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(true);
  const [isCardsOpen, setIsCardsOpen] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);

  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const [logFilters, setLogFilters] = useState({
    type: 'all',
    operator: 'all',
    startDate: '',
    endDate: '',
    keyword: ''
  });

  const filteredLogs = activityLogs.filter(log => {
    if (logFilters.type !== 'all' && log.operation_type !== logFilters.type) return false;
    if (logFilters.operator !== 'all' && log.operator_name !== logFilters.operator) return false;
    if (logFilters.startDate && new Date(log.operation_time) < new Date(logFilters.startDate)) return false;
    if (logFilters.endDate) {
      const end = new Date(logFilters.endDate);
      end.setHours(23, 59, 59, 999);
      if (new Date(log.operation_time) > end) return false;
    }
    if (logFilters.keyword) {
      const kw = logFilters.keyword.toLowerCase();
      const matchObject = log.operation_object?.toLowerCase().includes(kw);
      const matchType = log.operation_type?.toLowerCase().includes(kw);
      const matchDetail = log.operation_detail?.toLowerCase().includes(kw);
      if (!matchObject && !matchType && !matchDetail) return false;
    }
    return true;
  });

  const operators = Array.from(new Set(activityLogs.map(log => log.operator_name)));
  const operationTypes = Array.from(new Set(activityLogs.map(log => log.operation_type)));


  useEffect(() => {
    if (id) {
    const loadPrefs = async () => {
      if (profile?.id) {
        try {
          const prefs = await getUserPreferences(profile.id);
          if (prefs?.preferences?.detail_page_logs_open !== undefined) {
            setIsCardsOpen(prefs.preferences.detail_page_logs_open);
          }
          if (prefs?.preferences?.detail_page_left_open !== undefined) {
            setIsLeftSidebarOpen(prefs.preferences.detail_page_left_open);
          }
        } catch (error) {
          console.error('加载用户偏好失败:', error);
        }
      }
    };
    loadPrefs();

      loadPerson();
      loadTemplates();
    }
  }, [id]);

  useEffect(() => {
    const handleDataChange = (event: any) => {
      if (event.detail?.personId === id) {
        loadPerson();
      }
    };
    window.addEventListener('personDataChanged', handleDataChange);
    return () => window.removeEventListener('personDataChanged', handleDataChange);
  }, [id]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    if (!activatedTabs.has(value)) {
      setActivatedTabs(prev => new Set(prev).add(value));
    }
  };

  const loadTemplates = async () => {
    try {
      const data = await templateAPI.getTemplates();
      setCustomTemplates(data.filter(t => t.is_active));
    } catch (error) {
      console.error('加载模板失败:', error);
    }
  };

  const handleDelete = async () => {
    if (!person) return;
    if (!confirm(`确定要将 ${person.name} 的档案移至回收站吗？`)) return;
    
    try {
      await deletePerson(person.id, profile?.id);
      toast.success('档案已移至回收站');
      navigate('/persons');
    } catch (error) {
      toast.error(`删除失败: ${(error as Error).message}`);
    }
  };

  const handleExport = async (type: 'CADRE' | 'BASIC' | string) => {
    if (!person) return;
    
    const customTemplate = customTemplates.find(t => t.id === type);
    const label = customTemplate ? customTemplate.name : (type === 'CADRE' ? '干部任免审批表' : '基本情况登记表');
    
    setExporting(true);
    const toastId = toast.loading(`正在生成${label}...`);
    
    try {
      const [educations, workExps, subExps, family, rewards, assessments, certificates, posChanges] = await Promise.all([
        getEducationsByPersonId(person.id),
        getWorkExperiencesByPersonId(person.id),
        getWorkSubExperiencesByPersonId(person.id),
        getFamilyMembersByPersonId(person.id),
        getRewardPunishmentsByPersonId(person.id),
        getAnnualAssessmentsByPersonId(person.id),
        getCertificateQualificationsByPersonId(person.id),
        getPositionChangesByPersonId(person.id)
      ]);

      const titles = certificates
        .filter((c: any) => c.category === '职称证书')
        .map((c: any) => ({
          id: c.id,
          person_id: c.person_id,
          id_card: c.id_card,
          title_name: c.name,
          title_level: c.level || '',
          major: c.major || '',
          obtain_date: c.obtain_date || '',
          created_at: c.created_at,
          updated_at: c.updated_at
        }));

      const qualifications = certificates
        .filter((c: any) => c.category === '注册/执业资格' || c.category === '职业技能等级');

      if (customTemplate) {
        const { exportWithCustomTemplate } = await import('@/utils/wordExport');
        await exportWithCustomTemplate(
          customTemplate, person, educations, workExps, subExps, family, rewards, assessments, posChanges, titles, qualifications
        );
      } else if (type === 'CADRE') {
        await exportCadreFormDirect(
          person, educations, workExps, subExps, family, rewards, assessments, titles, '', '', true, posChanges, qualifications
        );
      } else {
        await exportBasicFormDirect(
          person, educations, workExps, subExps, family, rewards, assessments, titles, true, posChanges, qualifications
        );
      }
      toast.success('导出成功', { id: toastId });
    } catch (error) {
      console.error('导出失败:', error);
      toast.error('导出失败，请重试', { id: toastId });
    } finally {
      setExporting(false);
    }
  };

  const loadPerson = async () => {
    setLoading(true);
    setLogsLoading(true);
    try {
      const data = await getPersonById(id!);
      if (data) {
        setPerson(data);
        // 并行加载所有子表及动态记录
        const [
          salary, leave, logs, certs, contractData, 
          passportData, parttimeData, educationData, 
          workExpData, familyData, rewardData, assessmentData,
          positionChangeData
        ] = await Promise.all([
          getLatestSalaryPaymentByPersonId(data.id),
          getLeaveSummaryByPersonId(data.id),
          getPersonActivityLogs(data.id),
          getCertificateQualificationsByPersonId(data.id),
          getContractsByPersonId(data.id),
          getPassportsByPersonId(data.id),
          getParttimesByPersonId(data.id),
          getEducationsByPersonId(data.id),
          getWorkExperiencesByPersonId(data.id),
          getFamilyMembersByPersonId(data.id),
          getRewardPunishmentsByPersonId(data.id),
          getAnnualAssessmentsByPersonId(data.id),
          getPositionChangesByPersonId(data.id)
        ]);
        setSalarySummary(salary);
        setLeaveSummary(leave);
        setActivityLogs(logs);
        setCertificates(certs);
        setContracts(contractData);
        setPassports(passportData);
        setParttimes(parttimeData);
        setEducations(educationData);
        setWorkExps(workExpData);
        setFamilyMembers(familyData);
        setRewardPunishments(rewardData);
        setAnnualAssessments(assessmentData);
        setPositionChanges(positionChangeData);
      } else {
        toast.error('人员不存在');
        navigate('/persons');
      }
    } catch (error) {
      toast.error(`加载人员信息失败: ${(error as Error).message}`);
    } finally {
      setLoading(false);
      setLogsLoading(false);
    }
  };

  const latestContractDate = useMemo(() => {
    if (contracts.length === 0) return null;
    const sorted = [...contracts].sort((a, b) => {
      if (!a.end_date) return 1;
      if (!b.end_date) return -1;
      return new Date(b.end_date).getTime() - new Date(a.end_date).getTime();
    });
    return sorted[0].end_date;
  }, [contracts]);

  const currentPositionDate = useMemo(() => {
    if (!person) return '';
    let date = person.current_position_date || '';
    if (person.current_position) {
      // 优先从异动记录找
      const posChanges = [...positionChanges]
        .filter(c => c.to_position === person.current_position && c.change_date)
        .sort((a, b) => (b.change_date || '').localeCompare(a.change_date || ''));
      
      if (posChanges.length > 0) {
        date = posChanges[0].change_date || '';
      } else {
        // 其次从工作经历找
        const works = [...workExps]
          .filter(w => w.position === person.current_position && w.start_date)
          .sort((a, b) => (b.start_date || '').localeCompare(a.start_date || ''));
        if (works.length > 0) {
          date = works[0].start_date || '';
        }
      }
    }
    return date;
  }, [person, positionChanges, workExps]);

  const tags = useMemo(() => {
    if (!person) return [];
    const items: any[] = [];
    const today = new Date();

    // 1. 退休预警
    const retireInfo = calculateRetirement(person.id_card, person.gender);
    if (retireInfo && retireInfo.alertLevel > 0) {
      const alertInfo = getAlertLevelInfo(retireInfo.alertLevel);
      items.push({
        label: `退休预警 (${alertInfo.label})`,
        variant: 'outline',
        className: cn(alertInfo.bgColor, alertInfo.color, alertInfo.borderColor),
        tooltip: alertInfo.description
      });
    }

    // 2. 合同到期预警
    const contractDate = latestContractDate;

    if (contractDate) {
      const endDate = parseISO(contractDate);
      const todayDate = new Date();
      todayDate.setHours(0, 0, 0, 0);
      const days = differenceInDays(endDate, todayDate);
      if (days <= 90) {
        const isExpired = days < 0;
        items.push({
          label: isExpired ? '合同已到期' : `合同到期预警 (${days}天)`,
          variant: 'outline',
          className: isExpired 
            ? 'bg-red-50 text-red-600 border-red-200' 
            : days <= 30 
              ? 'bg-amber-50 text-amber-600 border-amber-200' 
              : 'bg-blue-50 text-blue-600 border-blue-200',
          tooltip: `合同到期日期: ${contractDate}`
        });
      }
    }

    // 2.1 合同满两次转无固定期限预警
    if (contracts.length >= 2 && contractDate) {
      const endDate = parseISO(contractDate);
      const days = differenceInDays(endDate, today);
      if (days <= 90) {
        items.push({
          label: '合同满两次需转无固定期限',
          variant: 'outline',
          className: 'bg-indigo-50 text-indigo-600 border-indigo-200',
          tooltip: `该员工已签订 ${contracts.length} 次固定期限合同，当前合同将于 ${contractDate} 到期，按规定建议转为无固定期限合同。`
        });
      }
    }

    // 2.2 兼岗超限预警
    if (parttimes.length > 3) {
      items.push({
        label: '兼岗超限预警',
        variant: 'outline',
        className: 'bg-orange-50 text-orange-600 border-orange-200',
        tooltip: `该员工当前兼岗数量为 ${parttimes.length} 个，超过规定的3个上限。`
      });
    }

    // 2.3 任期超限预警
    if (currentPositionDate) {
      const start = parseISO(currentPositionDate);
      const years = differenceInDays(today, start) / 365.25;
      if (years >= 6) {
        items.push({
          label: '任期超限预警',
          variant: 'outline',
          className: 'bg-blue-50 text-blue-600 border-blue-200',
          tooltip: `该员工在当前岗位上任职已满 ${years.toFixed(1)} 年（超过6年上限）。`
        });
      }
    }

    // 3. 证书过期预警
    certificates.forEach(cert => {
      if (cert.expiry_date) {
        const expiryDate = parseISO(cert.expiry_date);
        const days = differenceInDays(expiryDate, today);
        if (days <= 90) {
          const isExpired = days < 0;
          items.push({
            label: isExpired ? `${cert.name}已过期` : `${cert.name}过期预警 (${days}天)`,
            variant: 'outline',
            className: isExpired 
              ? 'bg-red-50 text-red-600 border-red-200' 
              : days <= 30 
                ? 'bg-amber-50 text-amber-600 border-amber-200' 
                : 'bg-blue-50 text-blue-600 border-blue-200',
            tooltip: `证书: ${cert.name}\n有效期至: ${cert.expiry_date}`
          });
        }
      }
    });

    // 4. 出国证件过期预警
    passports.forEach(passport => {
      if (passport.valid_to) {
        const validTo = parseISO(passport.valid_to);
        const days = differenceInDays(validTo, today);
        if (days <= 180) {
          const isExpired = days < 0;
          items.push({
            label: isExpired ? `${passport.document_name}已过期` : `${passport.document_name}过期预警 (${days}天)`,
            variant: 'outline',
            className: isExpired 
              ? 'bg-red-50 text-red-600 border-red-200' 
              : days <= 30 
                ? 'bg-amber-50 text-amber-600 border-amber-200' 
                : 'bg-blue-50 text-blue-600 border-blue-200',
            tooltip: `证件: ${passport.document_name}\n证件号: ${passport.document_number}\n有效期至: ${passport.valid_to}`
          });
        }
      }
    });

    // 5. 从证书表获取主要职称/资格并展示为徽章
    const alertCertIds = new Set(certificates.filter(c => {
      if (!c.expiry_date) return false;
      return differenceInDays(parseISO(c.expiry_date), today) <= 90;
    }).map(c => c.id));

    certificates.forEach(cert => {
      if (alertCertIds.has(cert.id)) return;
      if (cert.category === '职称证书' || cert.category === '注册/执业资格') {
        items.push({
          label: cert.name,
          variant: 'outline',
          className: 'bg-blue-50 text-blue-600 border-blue-200'
        });
      }
    });

    // 6. 政治面貌
    if (person.political_status === '中共党员') {
      items.push({
        label: '中共党员',
        variant: 'outline',
        className: 'bg-red-50 text-red-600 border-red-100 hover:bg-red-50'
      });
    }

    // 7. 编制身份
    if (person.identity_type) {
      items.push({
        label: person.identity_type,
        variant: 'outline',
        className: 'bg-gray-50 text-gray-500 border-gray-200'
      });
    }

    // 8. 人员状态 (如果不是在职)
    if (person.person_status && person.person_status !== '在职') {
      items.push({
        label: person.person_status,
        variant: 'outline',
        className: 'bg-amber-50 text-amber-600 border-amber-200'
      });
    }

    return items;
  }, [person, certificates, contracts, passports]);

  const toggleLeftSidebar = async () => {
    const newState = !isLeftSidebarOpen;
    setIsLeftSidebarOpen(newState);
    if (profile?.id) {
      try {
        await updateUserPreferences(profile.id, { detail_page_left_open: newState });
      } catch (error) {
        console.error('保存用户偏好失败:', error);
      }
    }
  };

  const toggleCardsSidebar = async () => {
    const newState = !isCardsOpen;
    setIsCardsOpen(newState);
    if (profile?.id) {
      try {
        await updateUserPreferences(profile.id, { detail_page_logs_open: newState });
      } catch (error) {
        console.error('保存用户偏好失败:', error);
      }
    }
  };


  const handlePhotoChange = async (url: string) => {
    if (!person) return;
    try {
      await updatePerson(person.id, { photo_url: url });
      setPerson({ ...person, photo_url: url });
      toast.success(url ? '照片更新成功' : '照片已移除');
    } catch (error) {
      toast.error('操作失败');
    }
  };

  const completenessData = useMemo(() => {
    if (!person) return null;
    return {
      ...person,
      educations,
      work_experiences: workExps,
      family_members: familyMembers,
      reward_punishments: rewardPunishments,
      contracts,
      certificates,
      annual_assessments: annualAssessments,
      passports,
      parttimes
    };
  }, [person, educations, workExps, familyMembers, rewardPunishments, contracts, certificates, annualAssessments, passports, parttimes]);

  if (loading) {
    return <div className="flex items-center justify-center min-h-[400px]">加载中...</div>;
  }

  if (!person) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/persons')}>
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{person.name} 的档案</h1>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag, idx) => (
                <TooltipProvider key={idx}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Badge 
                        variant={tag.variant as any} 
                        className={cn("px-2 py-0.5 text-xs font-medium", tag.className)}
                      >
                        {tag.label}
                      </Badge>
                    </TooltipTrigger>
                    {tag.tooltip && (
                      <TooltipContent>
                        <p>{tag.tooltip}</p>
                      </TooltipContent>
                    )}
                  </Tooltip>
                </TooltipProvider>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate(`/persons/${person.id}/edit`)}>
            <Edit className="mr-2 h-4 w-4" />
            编辑
          </Button>
          <Button variant="outline" onClick={() => setResumeDialogOpen(true)}>
            <FileDown className="mr-2 h-4 w-4" />
            智能生成简历
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" disabled={exporting}>
                {exporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                导出表格
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleExport('CADRE')}>
                干部任免审批表 (Word)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport('BASIC')}>
                基本情况登记表 (Word)
              </DropdownMenuItem>
              {customTemplates.length > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">自定义模板</DropdownMenuLabel>
                  {customTemplates.map(template => (
                    <DropdownMenuItem key={template.id} onClick={() => handleExport(template.id)}>
                      {template.name}
                    </DropdownMenuItem>
                  ))}
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="destructive" onClick={handleDelete}>
            <Trash2 className="mr-2 h-4 w-4" />
            删除
          </Button>
        </div>
      </div>

      <ResumeDialog 
        person={person} 
        open={resumeDialogOpen} 
        onOpenChange={setResumeDialogOpen} 
      />

      <div className="flex flex-col lg:flex-row gap-6 items-start relative">
        {/* 左侧：基本信息 + 动态记录 (可折叠) */}
        <div className={cn(
          "transition-all duration-300 ease-in-out shrink-0 overflow-hidden",
          isLeftSidebarOpen ? "w-full lg:w-[320px] opacity-100" : "w-0 lg:w-[40px] opacity-100"
        )}>
          {isLeftSidebarOpen ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between px-1 mb-1">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  <span className="text-lg font-bold">基本概览</span>
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggleLeftSidebar}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              </div>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center justify-between">
                <span>基本信息</span>
                <Button variant="ghost" size="sm" className="h-8 px-2" onClick={() => navigate(`/persons/${person.id}/edit`)}>
                  <Edit className="h-4 w-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-center mb-4 pt-2">
                <ImageUpload 
                  value={person.photo_url} 
                  onChange={handlePhotoChange} 
                />
              </div>
              <div className="grid grid-cols-1 gap-3">
                <div className="flex justify-between items-center text-sm border-b pb-2">
                  <span className="text-muted-foreground">姓名</span>
                  <span className="font-medium">{person.name}</span>
                </div>
                <div className="flex justify-between items-center text-sm border-b pb-2">
                  <span className="text-muted-foreground">工号</span>
                  <span className="font-medium">{person.id_card.slice(-6)}</span>
                </div>
                <div className="flex justify-between items-center text-sm border-b pb-2">
                  <span className="text-muted-foreground">身份证号</span>
                  <span className="font-medium">{person.id_card}</span>
                </div>
                <div className="flex justify-between items-center text-sm border-b pb-2">
                  <span className="text-muted-foreground">职务</span>
                  <span className="font-medium">{person.current_position}</span>
                </div>
                <div className="flex justify-between items-center text-sm border-b pb-2">
                  <span className="text-muted-foreground">现任职级</span>
                  <span className="font-medium">{person.current_level}</span>
                </div>
                <div className="flex justify-between items-center text-sm border-b pb-2">
                  <span className="text-muted-foreground">单位</span>
                  <span className="font-medium">{person.company_name}</span>
                </div>
                <div className="flex justify-between items-center text-sm border-b pb-2">
                  <span className="text-muted-foreground">部门</span>
                  <span className="font-medium">{person.department}</span>
                </div>
                <div className="flex justify-between items-center text-sm border-b pb-2">
                  <span className="text-muted-foreground">合同到期时间</span>
                  <span className="font-medium">{formatDateToDisplay(latestContractDate, 'xxxx.xx.xx') || '-'}</span>
                </div>
                <div className="flex justify-between items-center text-sm border-b pb-2">
                  <span className="text-muted-foreground">状态</span>
                  <Badge variant="outline" className="font-medium">{person.person_status}</Badge>
                </div>
              </div>
              <CompletenessIndicator data={completenessData} variant="simple" />
            </CardContent>
          </Card>

          {/* 动态记录卡片 */}
          <Card className="flex flex-col h-fit">
            <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
              <CardTitle 
                className="text-lg flex items-center gap-2 cursor-pointer hover:text-primary transition-colors flex-1"
                onClick={() => setIsSearchExpanded(!isSearchExpanded)}
              >
                <History className="h-5 w-5 text-primary" />
                <span>动态记录</span>
                <ChevronRight className={cn("h-4 w-4 transition-transform", isSearchExpanded ? "rotate-90" : "")} />
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col h-[600px]">
              {/* 筛选器 */}
              {isSearchExpanded && (
                <div className="space-y-3 pb-4 border-b mb-4 shrink-0 animate-in slide-in-from-top-2 duration-200">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">操作类型</Label>
                      <Select 
                        value={logFilters.type} 
                        onValueChange={(val) => setLogFilters(prev => ({ ...prev, type: val }))}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue placeholder="全部类型" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">全部类型</SelectItem>
                          {operationTypes.map(t => (
                            <SelectItem key={t} value={t}>{t}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">操作人</Label>
                      <Select 
                        value={logFilters.operator} 
                        onValueChange={(val) => setLogFilters(prev => ({ ...prev, operator: val }))}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue placeholder="全部人员" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">全部人员</SelectItem>
                          {operators.map(o => (
                            <SelectItem key={o} value={o}>{o}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">关键字搜索</Label>
                    <div className="relative">
                      <Search className="absolute left-2 top-1.5 h-3.5 w-3.5 text-muted-foreground" />
                      <Input 
                        placeholder="搜索操作详情、字段变更内容..." 
                        className="h-8 pl-8 text-xs"
                        value={logFilters.keyword}
                        onChange={(e) => setLogFilters(prev => ({ ...prev, keyword: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">时间范围</Label>
                    <div className="flex items-center gap-1">
                      <DatePicker 
                        value={logFilters.startDate} 
                        onChange={(val) => setLogFilters(prev => ({ ...prev, startDate: val }))}
                        placeholder="开始"
                        className="h-8 text-xs flex-1"
                      />
                      <span className="text-muted-foreground text-xs">-</span>
                      <DatePicker 
                        value={logFilters.endDate} 
                        onChange={(val) => setLogFilters(prev => ({ ...prev, endDate: val }))}
                        placeholder="结束"
                        className="h-8 text-xs flex-1"
                      />
                    </div>
                  </div>
                  {(logFilters.type !== 'all' || logFilters.operator !== 'all' || logFilters.startDate || logFilters.endDate || logFilters.keyword) && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-7 w-full text-[10px] text-muted-foreground hover:text-primary mt-1"
                      onClick={() => setLogFilters({ type: 'all', operator: 'all', startDate: '', endDate: '', keyword: '' })}
                    >
                      <X className="h-3 w-3 mr-1" /> 重置筛选 ({filteredLogs.length} 条结果)
                    </Button>
                  )}
                </div>
              )}

              <div className="flex-1 overflow-hidden">
                <ActivityLogTimeline logs={filteredLogs} loading={logsLoading} />
              </div>
            </CardContent>
          </Card>
            </div>
          ) : (
            <div 
              className="hidden lg:flex flex-col items-center py-6 h-full bg-card border-r cursor-pointer hover:bg-muted/50 transition-colors group"
              onClick={toggleLeftSidebar}
            >
              <Button variant="ghost" size="icon" className="h-8 w-8 mb-4 group-hover:text-primary" onClick={toggleLeftSidebar}>
                <ChevronRight className="h-4 w-4" />
              </Button>
              <div className="[writing-mode:vertical-lr] text-sm font-medium text-muted-foreground tracking-[0.2em] flex items-center gap-2">
                <FileText className="h-4 w-4 rotate-90" />
                <span>基本概览</span>
              </div>
            </div>
          )}
        </div>

        {/* 中间：标签页区域 */}
        <div className="flex-1 min-w-0 transition-all duration-300">
            <Tabs defaultValue="base" value={activeTab} onValueChange={handleTabChange} className="w-full">
            <div className="overflow-x-auto">
              <TabsList className="w-max">
                <TabsTrigger value="base">基本信息</TabsTrigger>
                <TabsTrigger value="education">教育经历</TabsTrigger>
                <TabsTrigger value="work">工作经历</TabsTrigger>
                <TabsTrigger value="assessment">年度考核</TabsTrigger>
                <TabsTrigger value="certificates">证书资格</TabsTrigger>
                <TabsTrigger value="rewards">奖惩情况</TabsTrigger>
                <TabsTrigger value="family">家庭成员</TabsTrigger>
                <TabsTrigger value="contract">合同信息</TabsTrigger>
                <TabsTrigger value="passport">出国证件</TabsTrigger>
                <TabsTrigger value="parttime">兼职情况</TabsTrigger>
                <TabsTrigger value="position">岗位变动</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="base" className="pt-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                    <InfoItem label="性别" value={person.gender || '/'} />
                    <InfoItem label="民族" value={person.ethnicity || '/'} />
                    <InfoItem label="籍贯" value={person.native_place || '/'} />
                    <InfoItem label="出生日期" value={formatDateToDisplay(person.birth_date, 'xxxx.xx')} />
                    <InfoItem label="年龄(周岁)" value={person.birth_date ? calculateAge(person.birth_date).toString() : '-'} />
                    <InfoItem label="政治面貌" value={person.political_status || '/'} />
                    <InfoItem label="现任职级" value={person.current_level || '/'} />
                    <InfoItem label="身份编制" value={person.identity_type || '/'} />
                    <InfoItem label="招录方式" value={person.recruitment_method || '/'} />
                    <InfoItem label="入党（团）时间" value={formatDateToDisplay(person.party_join_date, 'xxxx.xx.xx') || '/'} />
                    {/* 移至子表自动提取，基础信息中隐藏 */}
                    <InfoItem label="参加工作时间" value={formatDateToDisplay(person.work_start_date, 'xxxx.xx')} />
                    <InfoItem label="入职集团时间" value={formatDateToDisplay(person.group_join_date, 'xxxx.xx')} />
                    <InfoItem label="移动电话" value={person.mobile_phone || '/'} />
                    <InfoItem label="短号" value={person.short_number || '/'} />
                    <InfoItem label="工资银行卡号" value={person.salary_bank_card || '/'} />
                    <InfoItem label="车辆号牌" value={person.vehicle_plate || '/'} />
                    <InfoItem label="紧急联系人" value={person.emergency_contact || '/'} />
                    <InfoItem label="紧急联系电话" value={person.emergency_phone || '/'} />
                    <InfoItem label="户籍地址" value={person.household_address || '/'} className="col-span-2" />
                    <InfoItem label="常住地址" value={person.residence_address || '/'} className="col-span-2" />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="education" className="pt-4">
              <Card>
                <CardContent className="pt-6">
                  {activatedTabs.has('education') && <EducationTab personId={person.id} idCard={person.id_card} personName={person.name} />}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="work" className="pt-4">
              <Card>
                <CardContent className="pt-6">
                  {activatedTabs.has('work') && <WorkExperienceTab personId={person.id} idCard={person.id_card} personName={person.name} />}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="assessment" className="pt-4">
              <Card>
                <CardContent className="pt-6">
                  {activatedTabs.has('assessment') && <AnnualAssessmentTab personId={person.id} idCard={person.id_card} personName={person.name} />}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="certificates" className="pt-4">
              <Card>
                <CardContent className="pt-6">
                  {activatedTabs.has('certificates') && (
                    <CertificateQualificationTab 
                      personId={person.id} 
                      idCard={person.id_card} 
                      personName={person.name} 
                    />
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="rewards" className="pt-4">
              <Card>
                <CardContent className="pt-6">
                  {activatedTabs.has('rewards') && <RewardPunishmentTab personId={person.id} idCard={person.id_card} personName={person.name} />}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="family" className="pt-4">
              <Card>
                <CardContent className="pt-6">
                  {activatedTabs.has('family') && <FamilyMemberTab personId={person.id} idCard={person.id_card} personName={person.name} />}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="contract" className="pt-4">
              <Card>
                <CardContent className="pt-6">
                  {activatedTabs.has('contract') && <ContractTab personId={person.id} idCard={person.id_card} personName={person.name} />}
                </CardContent>
              </Card>
            </TabsContent>


            <TabsContent value="passport" className="pt-4">
              <Card>
                <CardContent className="pt-6">
                  {activatedTabs.has('passport') && <PassportTab personId={person.id} idCard={person.id_card} personName={person.name} />}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="parttime" className="pt-4">
              <Card>
                <CardContent className="pt-6">
                  {activatedTabs.has('parttime') && <ParttimeTab personId={person.id} idCard={person.id_card} personName={person.name} />}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="position" className="pt-4">
              <Card>
                <CardContent className="pt-6">
                  {activatedTabs.has('position') && <PositionChangeTab personId={person.id} idCard={person.id_card} personName={person.name} />}
                </CardContent>
              </Card>
            </TabsContent>
            </Tabs>
          </div>
      {/* 右侧概览卡片 (可折叠) */}
      <div className={cn(
        "transition-all duration-300 ease-in-out shrink-0 overflow-hidden",
        isCardsOpen ? "w-full lg:w-[320px] opacity-100" : "w-0 lg:w-[40px] opacity-100"
      )}>
        {isCardsOpen ? (
          <Card className="h-fit flex flex-col border-l rounded-none shadow-none">
            <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-lg flex items-center gap-2">
                <Filter className="h-5 w-5 text-primary" />
                <span>概览卡片</span>
              </CardTitle>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggleCardsSidebar}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Wallet className="h-5 w-5 text-primary" />
                <span>薪酬信息概览</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {salarySummary ? (
                <div className="space-y-3">
                  <div className="bg-primary/5 p-3 rounded-lg text-center">
                    <p className="text-xs text-muted-foreground mb-1">最近发放金额 ({salarySummary.payment_year}年{salarySummary.payment_month}月)</p>
                    <p className="text-2xl font-bold text-primary">¥{salarySummary.actual_amount?.toLocaleString()}</p>
                  </div>
                  <div className="grid grid-cols-1 gap-2 text-sm">
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">发放年份</span>
                      <span>{salarySummary.payment_year}年</span>
                    </div>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">发放月份</span>
                      <span>{salarySummary.payment_month}月</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-4 text-center text-muted-foreground text-sm flex flex-col items-center gap-2">
                  <p>暂无薪酬发放记录</p>
                  <Button variant="ghost" size="sm" onClick={() => navigate('/salary/payment')}>去录入记录</Button>
                </div>
              )}
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full" 
                onClick={() => navigate('/salary/report')}
              >
                查看详细薪酬报表
              </Button>
            </CardContent>
          </Card>

          {/* 假勤情况概览卡片 */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                <span>假勤情况概览</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {leaveSummary ? (
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-2 bg-muted/30 rounded-md text-center">
                    <p className="text-[10px] text-muted-foreground uppercase">本年已休年假</p>
                    <p className="text-lg font-bold">{leaveSummary.annual_leave_taken} <span className="text-xs font-normal">天</span></p>
                  </div>
                  <div className="p-2 bg-primary/5 rounded-md text-center">
                    <p className="text-[10px] text-muted-foreground uppercase">剩余年假</p>
                    <p className="text-lg font-bold text-primary">{leaveSummary.annual_leave_remaining} <span className="text-xs font-normal">天</span></p>
                  </div>
                  <div className="p-2 bg-muted/30 rounded-md text-center">
                    <p className="text-[10px] text-muted-foreground uppercase">病假/事假</p>
                    <p className="text-lg font-bold">{leaveSummary.sick_leave_days + leaveSummary.personal_leave_days} <span className="text-xs font-normal">天</span></p>
                  </div>
                  <div className="p-2 bg-muted/30 rounded-md text-center">
                    <p className="text-[10px] text-muted-foreground uppercase">迟到/早退</p>
                    <p className="text-lg font-bold text-destructive">{leaveSummary.late_count + leaveSummary.early_leave_count} <span className="text-xs font-normal">次</span></p>
                  </div>
                </div>
              ) : (
                <div className="py-4 text-center text-muted-foreground text-sm">
                  <p>暂无假勤记录 (假期系统开发中)</p>
                </div>
              )}
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full" 
                onClick={() => navigate(`/attendance/leave-record?name=${person.name}`)}
              >
                查看详细假勤记录
              </Button>
            </CardContent>
          </Card>

          {/* 合同信息卡片 */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                <span>合同信息</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {person.latest_contract_end_date ? (
                <>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">最新合同到期日</p>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold">{formatDateToDisplay(person.latest_contract_end_date)}</p>
                      {(() => {
                        const days = Math.ceil((new Date(person.latest_contract_end_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                        if (days < 0) return <Badge variant="destructive">已过期</Badge>;
                        if (days <= 30) return <Badge variant="destructive">即将到期 ({days}天)</Badge>;
                        if (days <= 90) return <Badge className="bg-yellow-500 text-white">即将到期 ({days}天)</Badge>;
                        return null;
                      })()}
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground py-2 italic">暂无合同记录</p>
              )}
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full" 
                onClick={() => setActiveTab('contract')}
              >
                查看完整合同详情
              </Button>
            </CardContent>
          </Card>

          {/* 退休预警信息卡片 */}
          {(() => {
            const retirementInfo = calculateRetirement(person.id_card, person.gender);
            if (!retirementInfo) return (
              <Card className="border-destructive/30 bg-destructive/5">
                <CardContent className="pt-6 flex flex-col items-center gap-2">
                  <AlertCircle className="h-8 w-8 text-destructive/50" />
                  <p className="text-sm text-destructive font-medium text-center">身份证号格式错误<br/>无法计算退休日期</p>
                </CardContent>
              </Card>
            );

            if (person.person_status === '退休') return (
              <Card className="bg-muted">
                <CardContent className="pt-6 flex flex-col items-center gap-2">
                  <CheckCircle2 className="h-8 w-8 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground font-medium">该员工已退休</p>
                </CardContent>
              </Card>
            );

            const alertInfo = getAlertLevelInfo(retirementInfo.alertLevel);
            
            return (
              <Card className={cn(
                "overflow-hidden transition-all duration-300",
                retirementInfo.alertLevel > 0 ? alertInfo.borderColor + " border" : ""
              )}>
                <CardHeader className={cn(
                  "pb-2",
                  retirementInfo.alertLevel > 0 ? alertInfo.bgColor : "bg-muted/30"
                )}>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      退休预警信息
                    </CardTitle>
                    {retirementInfo.alertLevel > 0 && (
                      <Badge className={alertInfo.bgColor + ' ' + alertInfo.color + ' border ' + alertInfo.borderColor}>
                        {alertInfo.label}预警
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">退休日期</p>
                      <p className="font-bold text-sm">{formatDateToDisplay(retirementInfo.revisedRetirementDate)}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">延迟月数</p>
                      <p className="font-medium text-sm text-primary">延迟 {retirementInfo.delayMonths} 个月</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">退休年龄</p>
                      <p className="font-medium text-sm">{retirementInfo.revisedRetirementAgeStr}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">剩余天数</p>
                      <p className={cn(
                        "font-bold text-sm",
                        retirementInfo.daysUntilRetirement < 0 ? "text-destructive" : ""
                      )}>
                        {retirementInfo.daysUntilRetirement < 0 
                          ? `已超 ${Math.abs(retirementInfo.daysUntilRetirement)}` 
                          : retirementInfo.daysUntilRetirement} 天
                      </p>
                    </div>
                  </div>
                  
                  {retirementInfo.alertLevel > 0 && (
                    <div className={cn(
                      "p-3 rounded-md text-xs",
                      alertInfo.bgColor,
                      alertInfo.color
                    )}>
                      <p className="font-bold mb-1">建议措施：</p>
                      <p>{alertInfo.description}</p>
                    </div>
                  )}

                  <div className="pt-2 border-t flex items-center gap-1 text-[10px] text-muted-foreground">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <HelpCircle className="h-3 w-3 cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-[200px]">
                          <p>退休日期根据2025年国家渐进式延迟法定退休年龄政策自动计算。</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    依据 2025 延迟退休新规计算
                  </div>
                </CardContent>
              </Card>
            );
          })()}
            </CardContent>
          </Card>
        ) : (
          <div 
            className="hidden lg:flex flex-col items-center py-6 h-full bg-card border-l cursor-pointer hover:bg-muted/50 transition-colors group"
            onClick={toggleCardsSidebar}
          >
            <Button variant="ghost" size="icon" className="h-8 w-8 mb-4 group-hover:text-primary" onClick={toggleCardsSidebar}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="[writing-mode:vertical-lr] text-sm font-medium text-muted-foreground tracking-[0.2em] flex items-center gap-2">
              <Filter className="h-4 w-4 rotate-90" />
              <span>概览卡片</span>
            </div>
          </div>
        )}
      </div>
    </div>
  </div>
  );
}

function InfoItem({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={cn("space-y-1", className)}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium">{value || '/'}</p>
    </div>
  );
}
