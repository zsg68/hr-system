import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, Loader2, Check, ChevronsUpDown } from 'lucide-react';
import { 
  createPerson, 
  getPersonById, 
  updatePerson,
  getEducationsByPersonId,
  getWorkExperiencesByPersonId,
  getFamilyMembersByPersonId,
  getRewardPunishmentsByPersonId,
  getAnnualAssessmentsByPersonId,
  getCertificateQualificationsByPersonId,
  getContractsByPersonId,
  getPassportsByPersonId,
  getParttimesByPersonId
} from '@/data/api/person';
import {
  getOrganizationUnits,
  getDepartmentsByCompany,
  getPositionsByDept
} from '@/data/api/organization';
import { parseDateFromDisplay, formatDateToDisplay, calculateAge } from '@/utils/dateFormat';
import { toast } from 'sonner';
import { useDictionaries } from '@/hooks/useDictionary';
import { useEffect, useState, useMemo } from 'react';
import { ImageUpload } from '@/components/ui/image-upload';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EducationTab } from '@/components/person/tabs/EducationTab';
import { WorkExperienceTab } from '@/components/person/tabs/WorkExperienceTab';
import { AnnualAssessmentTab } from '@/components/person/tabs/AnnualAssessmentTab';
import { FamilyMemberTab } from '@/components/person/tabs/FamilyMemberTab';
import { RewardPunishmentTab } from '@/components/person/tabs/RewardPunishmentTab';
import { ContractTab } from '@/components/person/tabs/ContractTab';
import { CertificateQualificationTab } from '@/components/person/detail/CertificateQualificationTab';
import { PassportTab } from '@/components/person/tabs/PassportTab';
import { ParttimeTab } from '@/components/person/tabs/ParttimeTab';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';

import { DatePicker } from '@/components/ui/date-picker';

import { CompletenessIndicator } from '@/components/person/CompletenessIndicator';
import { useAuth } from '@/contexts/AuthContext';


// 身份证18位校验
const idCardRegex = /^[1-9]\d{5}(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/;

// 日期格式 xxxx.xx 校验
const dateFormatRegex = /^\d{4}\.(0[1-9]|1[0-2])$/;
// 日期格式 xxxx.xx.xx 校验
const fullDateFormatRegex = /^(\d{4}\.\d{2}\.\d{2}|\/)$/;
// 灵活日期校验，支持 xxxx.xx 和 xxxx.xx.xx 以及 xxxx/x/x
const flexibleDateRegex = /^(\d{4}\.(0[1-9]|1[0-2])|\d{4}\.\d{2}\.\d{2}|\d{4}\/\d{1,2}\/\d{1,2}|\/)$/;

// 表单验证schema
const personFormSchema = z.object({
  name: z.string().min(1, '姓名不能为空'),
  id_card: z.string().regex(idCardRegex, '身份证号格式不正确，必须为18位'),
  gender: z.string().min(1, '请选择性别'),
  birth_date: z.string().regex(dateFormatRegex, '日期格式为 xxxx.xx'),
  company_name: z.string().min(1, '工作单位不能为空'),
  department: z.string().min(1, '部门/科室不能为空'),
  person_status: z.string().min(1, '请选择人员状态'),

  // 可选字段
  ethnicity: z.string().optional().or(z.literal('')),
  native_place: z.string().optional().or(z.literal('')),
  identity_type: z.string().optional().or(z.literal('')),
  current_position: z.string().optional().or(z.literal('')),
  current_level: z.string().optional().or(z.literal('')),
  current_position_date: z.string().optional().or(z.literal('')).refine(val => !val || dateFormatRegex.test(val), '日期格式为 xxxx.xx'),
  same_level_date: z.string().optional().or(z.literal('')).refine(val => !val || dateFormatRegex.test(val), '日期格式为 xxxx.xx'),
  work_start_date: z.string().optional().or(z.literal('')).refine(val => !val || dateFormatRegex.test(val), '日期格式为 xxxx.xx'),
  group_join_date: z.string().optional().or(z.literal('')).refine(val => !val || dateFormatRegex.test(val), '日期格式为 xxxx.xx'),
  political_status: z.string().optional().or(z.literal('')),
  party_join_date: z.string().optional().or(z.literal('')),
  household_address: z.string().optional().or(z.literal('')),
  residence_address: z.string().optional().or(z.literal('')),
  salary_card_number: z.string().optional().or(z.literal('')),
  vehicle_plate: z.string().optional().or(z.literal('')),
  email: z.string().optional().or(z.literal('')),
  mobile_phone: z.string().optional().or(z.literal('')),
  short_number: z.string().optional().or(z.literal('')),
  emergency_contact: z.string().optional().or(z.literal('')),
  emergency_phone: z.string().optional().or(z.literal('')),
  professional_technical_position: z.string().optional().or(z.literal('')),
  familiar_expertise: z.string().optional().or(z.literal('')),
  recruitment_method: z.string().optional().or(z.literal('')),
  photo_url: z.string().optional().or(z.literal('')),
  total_work_years: z.string().optional().or(z.literal('')),
  is_draft: z.boolean().optional(),
}).refine((data) => {
  // 政治面貌为党员或团员时，入党（团）时间必填
  if (data.political_status === '中共党员' || data.political_status === '共青团员') {
    return !!data.party_join_date && flexibleDateRegex.test(data.party_join_date);
  }
  return true;
}, {
  message: '日期格式不正确',
  path: ['party_join_date']
});

type PersonFormValues = {
  name: string;
  id_card: string;
  gender: string;
  birth_date: string;
  company_name: string;
  department: string;
  person_status: string;
  ethnicity?: string;
  native_place?: string;
  identity_type?: string;
  current_position?: string;
  current_level?: string;
  current_position_date?: string;
  same_level_date?: string;
  work_start_date?: string;
  group_join_date?: string;
  political_status?: string;
  party_join_date?: string;
  household_address?: string;
  residence_address?: string;
  salary_card_number?: string;
  vehicle_plate?: string;
  email?: string;
  mobile_phone?: string;
  short_number?: string;
  emergency_contact?: string;
  emergency_phone?: string;
  professional_technical_position?: string;
  familiar_expertise?: string;
  recruitment_method?: string;
  photo_url?: string;
  total_work_years?: string;
  is_draft?: boolean;
};

export default function PersonAddPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const { id } = useParams();
  const isEdit = !!id;
  const [isFetching, setIsFetching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [subTableCounts, setSubTableCounts] = useState<any>({});
  const [ethnicitySearchOpen, setEthnicitySearchOpen] = useState(false);
  const [companySearchOpen, setCompanySearchOpen] = useState(false);
  const [departmentSearchOpen, setDepartmentSearchOpen] = useState(false);
  const [positionSearchOpen, setPositionSearchOpen] = useState(false);
  const [availableCompanies, setAvailableCompanies] = useState<string[]>([]);
  const [availableDepartments, setAvailableDepartments] = useState<string[]>([]);
  const [availablePositions, setAvailablePositions] = useState<string[]>([]);
  
  const [companySearch, setCompanySearch] = useState('');
  const [departmentSearch, setDepartmentSearch] = useState('');
  const [positionSearch, setPositionSearch] = useState('');

  useEffect(() => {
    const fetchCompanies = async () => {
      let units = await getOrganizationUnits();
      // 根据权限过滤单位
      if ((profile?.role === 'company_hr_staff' || profile?.role === 'department_head') && profile.company_name) {
        units = [profile.company_name];
      }
      setAvailableCompanies(units);
    };
    fetchCompanies();
  }, [profile]);

  const cleanPersonData = (values: PersonFormValues, asDraft: boolean) => {
    const { salary_card_number, ...restValues } = values;
    
    // 处理所有字段，将空字符串转换为 null
    const cleanedData: any = {};
    Object.entries(restValues).forEach(([key, value]) => {
      cleanedData[key] = (value === '' || value === undefined) ? null : value;
    });

    // 辅助函数：解析日期并确保返回 null 而不是空字符串
    const getValidDate = (dateStr?: string) => {
      if (!dateStr || dateStr === '') return null;
      const parsed = parseDateFromDisplay(dateStr);
      return parsed === '' ? null : parsed;
    };

    // 特殊处理日期和特定字段
    const finalData = {
      ...cleanedData,
      salary_bank_card: salary_card_number || null,
      birth_date: getValidDate(values.birth_date),
      current_position_date: getValidDate(values.current_position_date),
      same_level_date: getValidDate(values.same_level_date),
      work_start_date: getValidDate(values.work_start_date),
      group_join_date: getValidDate(values.group_join_date),
      party_join_date: getValidDate(values.party_join_date),
      total_work_years: (values.total_work_years === '' || values.total_work_years === undefined || values.total_work_years === null) ? null : Number(values.total_work_years),
      is_draft: asDraft,
    };

    // 如果 person_status 为空，确保不传递 null 导致数据库报错（因为该列为 NOT NULL）
    if (!finalData.person_status) {
      finalData.person_status = '在职';
    }

    return finalData;
  };

  const { dictionaries, loading, error: dictError } = useDictionaries([
    'gender',
    'identity_type',
    'job_level',
    'political_status',
    'education_level',
    'person_status',
    'ethnicity',
    'recruitment_method'
  ]);

  const mockDictionaries = {
    gender: [
      { id: '1', value: '男', label: '男' },
      { id: '2', value: '女', label: '女' },
    ],
    identity_type: [
      { id: '1', value: '正式', label: '正式' },
      { id: '2', value: '劳务派遣', label: '劳务派遣' },
      { id: '3', value: '外包', label: '外包' },
    ],
    job_level: [
      { id: '1', value: '一级', label: '一级' },
      { id: '2', value: '二级', label: '二级' },
      { id: '3', value: '三级', label: '三级' },
    ],
    political_status: [
      { id: '1', value: '中共党员', label: '中共党员' },
      { id: '2', value: '共青团员', label: '共青团员' },
      { id: '3', value: '群众', label: '群众' },
      { id: '4', value: '民主党派', label: '民主党派' },
    ],
    education_level: [
      { id: '1', value: '小学', label: '小学' },
      { id: '2', value: '初中', label: '初中' },
      { id: '3', value: '高中', label: '高中' },
      { id: '4', value: '大专', label: '大专' },
      { id: '5', value: '本科', label: '本科' },
      { id: '6', value: '硕士', label: '硕士' },
      { id: '7', value: '博士', label: '博士' },
    ],
    person_status: [
      { id: '1', value: '在职', label: '在职' },
      { id: '2', value: '离职', label: '离职' },
      { id: '3', value: '退休', label: '退休' },
    ],
    ethnicity: [
      { id: '1', value: '汉族', label: '汉族' },
      { id: '2', value: '蒙古族', label: '蒙古族' },
      { id: '3', value: '回族', label: '回族' },
      { id: '4', value: '藏族', label: '藏族' },
      { id: '5', value: '维吾尔族', label: '维吾尔族' },
    ],
    recruitment_method: [
      { id: '1', value: '统招', label: '统招' },
      { id: '2', value: '社会招聘', label: '社会招聘' },
      { id: '3', value: '内部调动', label: '内部调动' },
    ],
  };

  const getDict = (key: string) => {
    if (dictionaries[key] && dictionaries[key].length > 0) {
      return dictionaries[key];
    }
    console.warn(`字典 ${key} 加载失败，使用mock数据`);
    return mockDictionaries[key] || [];
  };

  const form = useForm<PersonFormValues>({
    resolver: zodResolver(personFormSchema),
    defaultValues: {
      name: '',
      id_card: '',
      gender: '',
      ethnicity: '',
      native_place: '',
      birth_date: '',
      identity_type: '',
      department: '',
      current_position: '',
      current_level: '',
      current_position_date: '',
      same_level_date: '',
      work_start_date: '',
      group_join_date: '',
      political_status: '',
      household_address: '',
      residence_address: '',
      salary_card_number: '',
      person_status: '',
      mobile_phone: '',
      emergency_contact: '',
      emergency_phone: '',
      company_name: '',
      recruitment_method: '',
      total_work_years: '',
      is_draft: false,
    }
  });

  const watchCompany = form.watch('company_name');
  const watchDepartment = form.watch('department');

  useEffect(() => {
    const fetchDepartments = async () => {
      if (watchCompany) {
        let depts = await getDepartmentsByCompany(watchCompany);
        // 如果是部门主管，进一步过滤部门列表
        if (profile?.role === 'department_head' && profile.department && watchCompany === profile.company_name) {
          depts = depts.filter(d => d === profile.department);
        }
        setAvailableDepartments(depts);
      } else {
        setAvailableDepartments([]);
      }
    };
    fetchDepartments();
  }, [watchCompany, profile]);

  useEffect(() => {
    const fetchPositions = async () => {
      if (watchCompany && watchDepartment) {
        const positions = await getPositionsByDept(watchCompany, watchDepartment);
        setAvailablePositions(positions);
      } else {
        setAvailablePositions([]);
      }
    };
    fetchPositions();
  }, [watchCompany, watchDepartment]);

  const idCardValue = form.watch('id_card');

  useEffect(() => {
    if (idCardValue && idCardRegex.test(idCardValue)) {
      const year = idCardValue.substring(6, 10);
      const month = idCardValue.substring(10, 12);
      const birthDateStr = `${year}.${month}`;
      
      const idCardState = form.getFieldState('id_card');
      const birthDateState = form.getFieldState('birth_date');

      // 自动填充条件：身份证号字段被修改过，或者出生年月字段当前为空
      if (idCardState.isDirty || !form.getValues('birth_date')) {
        form.setValue('birth_date', birthDateStr, { shouldValidate: true });

        // 提取性别
        const genderDigit = parseInt(idCardValue.charAt(16));
        const gender = genderDigit % 2 === 0 ? '女' : '男';
        form.setValue('gender', gender, { shouldValidate: true });
      }
    }
  }, [idCardValue, form]);

  const watchWorkStartDate = form.watch('work_start_date');
  const watchGroupJoinDate = form.watch('group_join_date');
  const watchPoliticalStatus = form.watch('political_status');

  useEffect(() => {
    if (watchPoliticalStatus === '群众' || watchPoliticalStatus === '民主党派') {
      form.setValue('party_join_date', '');
    }
  }, [watchPoliticalStatus, form]);

  useEffect(() => {
    const startDate = watchWorkStartDate || watchGroupJoinDate;
    if (startDate && /^\d{4}\.(0[1-9]|1[0-2])$/.test(startDate)) {
      const parts = startDate.split('.');
      const startYear = parseInt(parts[0]);
      const startMonth = parseInt(parts[1]);
      
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth() + 1;
      
      let years = currentYear - startYear;
      let months = currentMonth - startMonth;
      
      if (months < 0) {
        years -= 1;
        months += 12;
      }
      
      const totalYears = years + months / 12;
      // 只有在字段没有被手动修改过或者是新增模式下才自动填充
      const state = form.getFieldState('total_work_years');
      if (!state.isDirty || !form.getValues('total_work_years')) {
        form.setValue('total_work_years', totalYears.toFixed(1), { shouldValidate: true });
      }
    }
  }, [watchWorkStartDate, watchGroupJoinDate, form]);

  useEffect(() => {
    if (Object.keys(form.formState.errors).length > 0) {
      console.log('Form Validation Errors:', form.formState.errors);
    }
  }, [form.formState.errors]);


  const fetchSubTableCounts = async (personId: string) => {
    try {
      const [
        educations, workExps, family, rewards, 
        assessments, certs, contracts, passports, parttimes
      ] = await Promise.all([
        getEducationsByPersonId(personId),
        getWorkExperiencesByPersonId(personId),
        getFamilyMembersByPersonId(personId),
        getRewardPunishmentsByPersonId(personId),
        getAnnualAssessmentsByPersonId(personId),
        getCertificateQualificationsByPersonId(personId),
        getContractsByPersonId(personId),
        getPassportsByPersonId(personId),
        getParttimesByPersonId(personId)
      ]);
      setSubTableCounts({
        educations: educations.length,
        work_experiences: workExps.length,
        family_members: family.length,
        reward_punishments: rewards.length,
        annual_assessments: assessments.length,
        certificates: certs.length,
        contracts: contracts.length,
        passports: passports.length,
        parttimes: parttimes.length
      });
    } catch (error) {
      console.error('获取子表统计失败:', error);
    }
  };

  useEffect(() => {
    if (isEdit) {
      const fetchPerson = async () => {
        setIsFetching(true);
        try {
          const person = await getPersonById(id!);
          if (person) {
            // 获取子表统计
            fetchSubTableCounts(id!);
            // 处理 null 值，将其转换为空字符串，防止 Zod 报错和 Input 组件报错
            const sanitizedPerson = { ...person };
            Object.keys(sanitizedPerson).forEach(key => {
              if ((sanitizedPerson as any)[key] === null) {
                (sanitizedPerson as any)[key] = '';
              }
            });
            form.reset({
              ...sanitizedPerson,
              salary_card_number: sanitizedPerson.salary_bank_card,
              birth_date: formatDateToDisplay(sanitizedPerson.birth_date, 'xxxx.xx'),
              current_position_date: formatDateToDisplay(sanitizedPerson.current_position_date, 'xxxx.xx'),
              same_level_date: formatDateToDisplay(sanitizedPerson.same_level_date, 'xxxx.xx'),
              work_start_date: formatDateToDisplay(sanitizedPerson.work_start_date, 'xxxx.xx'),
              group_join_date: formatDateToDisplay(sanitizedPerson.group_join_date, 'xxxx.xx'),
              party_join_date: sanitizedPerson.party_join_date ? formatDateToDisplay(sanitizedPerson.party_join_date, 'xxxx/x/x') : '',
              email: sanitizedPerson.email || '',
              vehicle_plate: sanitizedPerson.vehicle_plate || '',
              short_number: sanitizedPerson.short_number || '',
              total_work_years: sanitizedPerson.total_work_years?.toString() || '',
            } as any);
          } else {
            toast.error('未找到人员信息');
            navigate('/persons');
          }
        } catch (error) {
          toast.error(`获取人员信息失败: ${(error as Error).message}`);
        } finally {
          setIsFetching(false);
        }
      };
      fetchPerson();
    }
  }, [id, isEdit, form, navigate]);

  useEffect(() => {
    const handleDataChange = (event: any) => {
      if (id && event.detail?.personId === id) {
        fetchSubTableCounts(id);
      }
    };
    window.addEventListener('personDataChanged', handleDataChange);
    return () => window.removeEventListener('personDataChanged', handleDataChange);
  }, [id]);

  const formValues = form.watch();
  const completenessData = useMemo(() => ({
    ...formValues,
    ...subTableCounts
  }), [formValues, subTableCounts]);

  if (isFetching) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const onSubmit = async (values: PersonFormValues) => {
    setIsSaving(true);
    try {
      const personData = cleanPersonData(values, false);

      if (isEdit) {
        await updatePerson(id, personData, profile?.id);
        toast.success('人员信息更新成功');
        navigate(`/persons/${id}`);
      } else {
        try {
          const newPerson = await createPerson(personData);
          toast.success('人员新增成功');
          if (from === '/personnel-changes') {
            navigate('/personnel-changes', { state: { newPersonId: newPerson.id } });
          } else {
            navigate(`/persons/${newPerson.id}`);
          }
        } catch (error: any) {
          if (error.message.includes('duplicate key') && error.message.includes('id_card')) {
            toast.error('人员新增失败：该身份证号已存在，请勿重复创建');
          } else {
            throw error;
          }
        }
      }
    } catch (error) {
      console.error('Save failed:', error);
      toast.error(`${isEdit ? '更新' : '新增'}失败: ${(error as Error).message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const onSaveDraft = async () => {
    const values = form.getValues();
    if (!values.name || !values.id_card) {
      toast.error('暂存至少需要填写姓名和身份证号');
      return;
    }
    
    setIsSaving(true);
    try {
      const personData = cleanPersonData(values, true);

      if (isEdit) {
        await updatePerson(id, personData, profile?.id);
        toast.success('人员信息已暂存');
      } else {
        try {
          const newPerson = await createPerson(personData);
          toast.success('人员信息已暂存');
          navigate(`/persons/${newPerson.id}/edit`, { replace: true });
        } catch (error: any) {
          if (error.message.includes('duplicate key') && error.message.includes('id_card')) {
            toast.error('暂存失败：该身份证号已存在，请检查或在已有档案中修改');
          } else {
            throw error;
          }
        }
      }
    } catch (error) {
      toast.error(`暂存失败: ${(error as Error).message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const onFormError = (errors: any) => {
    console.log('Form Validation Errors:', errors);
    toast.error('表单填写不完整或有误，请检查所有必填字段');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sticky top-0 bg-background/95 backdrop-blur z-30 py-2 border-b">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold">{isEdit ? '编辑人员' : '新增人员'}</h1>
        </div>
        
        <div className="flex flex-1 max-w-md bg-muted/30 p-2 rounded-lg border">
          <CompletenessIndicator data={completenessData} className="flex-1 space-y-1" showSuggestions={false} />
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit, onFormError)} className="space-y-6">
          {/* 基本信息 */}
          <Card>
            <CardHeader>
              <CardTitle>基本信息</CardTitle>
              <CardDescription>请填写人员的基本信息，标记 * 为必填项</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="photo_url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>人员照片</FormLabel>
                    <FormControl>
                      <ImageUpload value={field.value} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>姓名 *</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入姓名" {...field} />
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
                    <FormLabel>身份证号 *</FormLabel>
                    <FormControl>
                      <Input placeholder="18位身份证号" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>性别 *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="请选择性别" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {getDict('gender').map(item => (
                          <SelectItem key={item.id} value={item.value}>{item.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="ethnicity"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>民族</FormLabel>
                    <Popover open={ethnicitySearchOpen} onOpenChange={setEthnicitySearchOpen}>
                      <FormControl>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            className={cn(
                              "w-full justify-between font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value || "请选择民族"}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                      </FormControl>
                      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                        <Command>
                          <CommandInput placeholder="搜索民族..." className="h-9" />
                          <CommandList>
                            <CommandEmpty>未找到该民族</CommandEmpty>
                            <CommandGroup>
                              {getDict('ethnicity').map((item) => (
                                <CommandItem
                                  key={item.id}
                                  value={item.label}
                                  onSelect={() => {
                                    form.setValue("ethnicity", item.value);
                                    setEthnicitySearchOpen(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      item.value === field.value ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  {item.label}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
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
                      <Input placeholder="如：浦江黄宅" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="birth_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>出生年月 *</FormLabel>
                    <div className="flex items-center gap-2">
                      <FormControl className="flex-1">
                        <DatePicker 
                          value={field.value} 
                          onChange={field.onChange} 
                          placeholder="选择出生年月"
                          formatStr="xxxx.xx"
                        />
                      </FormControl>
                      {field.value && /^\d{4}\.(0[1-9]|1[0-2])$/.test(field.value) && (
                        <div className="px-3 py-2 bg-muted rounded-md text-sm border shrink-0">
                          {calculateAge(parseDateFromDisplay(field.value))} 周岁
                        </div>
                      )}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
        </Card>

          {/* 工作信息 */}
          <Card>
            <CardHeader>
              <CardTitle>工作信息</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="company_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>工作单位（所属公司全称）*</FormLabel>
                    <Popover open={companySearchOpen} onOpenChange={setCompanySearchOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={companySearchOpen}
                          className={cn(
                            "w-full justify-between font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value || "请选择或输入单位"}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
                        <Command>
                          <CommandInput 
                            placeholder="搜索单位..." 
                            className="h-9" 
                            onValueChange={setCompanySearch}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && companySearch) {
                                form.setValue('company_name', companySearch);
                                form.setValue('department', '');
                                form.setValue('current_position', '');
                                setCompanySearchOpen(false);
                              }
                            }}
                          />
                          <CommandList>
                            <CommandEmpty>
                              <div className="py-2 px-4 text-sm text-muted-foreground">未找到单位，按回车使用 "{companySearch}"</div>
                            </CommandEmpty>
                            <CommandGroup>
                              {availableCompanies.map((company) => (
                                <CommandItem
                                  key={company}
                                  value={company}
                                  onSelect={() => {
                                    form.setValue('company_name', company);
                                    form.setValue('department', '');
                                    form.setValue('current_position', '');
                                    setCompanySearchOpen(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      field.value === company ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  {company}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="department"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>部门/科室 *</FormLabel>
                    <Popover open={departmentSearchOpen} onOpenChange={setDepartmentSearchOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={departmentSearchOpen}
                          className={cn(
                            "w-full justify-between font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value || "请选择或输入部门"}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
                        <Command>
                          <CommandInput 
                            placeholder="搜索部门..." 
                            className="h-9" 
                            onValueChange={setDepartmentSearch}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && departmentSearch) {
                                form.setValue('department', departmentSearch);
                                form.setValue('current_position', '');
                                setDepartmentSearchOpen(false);
                              }
                            }}
                          />
                          <CommandList>
                            <CommandEmpty>
                              <div className="py-2 px-4 text-sm text-muted-foreground">未找到部门，按回车使用 "{departmentSearch}"</div>
                            </CommandEmpty>
                            <CommandGroup>
                              {availableDepartments.map((dept) => (
                                <CommandItem
                                  key={dept}
                                  value={dept}
                                  onSelect={() => {
                                    form.setValue('department', dept);
                                    form.setValue('current_position', '');
                                    setDepartmentSearchOpen(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      field.value === dept ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  {dept}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="current_position"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>现任职务</FormLabel>
                    <Popover open={positionSearchOpen} onOpenChange={setPositionSearchOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={positionSearchOpen}
                          className={cn(
                            "w-full justify-between font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value || "请选择或输入职务"}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
                        <Command>
                          <CommandInput 
                            placeholder="搜索职务..." 
                            className="h-9" 
                            onValueChange={setPositionSearch}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && positionSearch) {
                                form.setValue('current_position', positionSearch);
                                setPositionSearchOpen(false);
                              }
                            }}
                          />
                          <CommandList>
                            <CommandEmpty>
                              <div className="py-2 px-4 text-sm text-muted-foreground">未找到职务，按回车使用 "{positionSearch}"</div>
                            </CommandEmpty>
                            <CommandGroup>
                              {availablePositions.map((pos) => (
                                <CommandItem
                                  key={pos}
                                  value={pos}
                                  onSelect={() => {
                                    form.setValue('current_position', pos);
                                    setPositionSearchOpen(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      field.value === pos ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  {pos}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="current_level"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>现任职级</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="请选择现任职级" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {getDict('job_level').map(item => (
                          <SelectItem key={item.id} value={item.value}>{item.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="identity_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>身份编制</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="请选择身份编制" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {getDict('identity_type').map(item => (
                          <SelectItem key={item.id} value={item.value}>{item.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="recruitment_method"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>招录方式</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="请选择招录方式" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {getDict('recruitment_method').map(item => (
                          <SelectItem key={item.id} value={item.value}>{item.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* 相关功能在子表中体现，基础信息中隐藏 */}
              {/* <FormField
                control={form.control}
                name="professional_technical_position"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>专业技术职务</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入专业技术职务" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="familiar_expertise"
                render={({ field }) => (
                  <FormItem className="lg:col-span-2">
                    <FormLabel>熟悉专业有何专长</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入熟悉专业有何专长" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              /> */}

              {/* 移至子表自动提取，基础信息中隐藏 */}
              {/* <FormField
                control={form.control}
                name="current_position_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>任现职时间</FormLabel>
                    <FormControl>
                      <DatePicker 
                        value={field.value} 
                        onChange={field.onChange} 
                        placeholder="选择日期"
                        formatStr="xxxx.xx"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="same_level_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>任同职级时间</FormLabel>
                    <FormControl>
                      <DatePicker 
                        value={field.value} 
                        onChange={field.onChange} 
                        placeholder="选择日期"
                        formatStr="xxxx.xx"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              /> */}

              <FormField
                control={form.control}
                name="work_start_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>参加工作时间</FormLabel>
                    <FormControl>
                      <DatePicker 
                        value={field.value} 
                        onChange={field.onChange} 
                        placeholder="选择日期"
                        formatStr="xxxx.xx"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="total_work_years"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>累计工作年限（年）</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        step="0.1" 
                        placeholder="系统自动计算或手动修改" 
                        {...field} 
                        value={field.value ?? ''}
                        onChange={(e) => field.onChange(e.target.value === '' ? null : e.target.value)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="group_join_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>入职集团时间</FormLabel>
                    <FormControl>
                      <DatePicker 
                        value={field.value} 
                        onChange={field.onChange} 
                        placeholder="选择日期"
                        formatStr="xxxx.xx"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="person_status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>人员状态 *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="请选择人员状态" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {getDict('person_status').map(item => (
                          <SelectItem key={item.id} value={item.value}>{item.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* 政治面貌 */}
          <Card>
            <CardHeader>
              <CardTitle>政治面貌</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="political_status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>政治面貌</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="请选择政治面貌" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {getDict('political_status').map(item => (
                          <SelectItem key={item.id} value={item.value}>{item.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="party_join_date"
                render={({ field }) => {
                  const status = form.watch('political_status');
                  const isDisabled = status === '群众' || status === '民主党派';
                  const isRequired = status === '中共党员' || status === '共青团员';
                  return (
                    <FormItem>
                      <FormLabel>入党（团）时间 {isRequired && '*'}</FormLabel>
                      <FormControl>
                        <DatePicker 
                          value={field.value} 
                          onChange={field.onChange} 
                          placeholder={isDisabled ? "/" : "选择日期"}
                          formatStr="xxxx/x/x"
                          disabled={isDisabled}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />
            </CardContent>
          </Card>

          {/* 联系方式 */}
          <Card>
            <CardHeader>
              <CardTitle>联系方式</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="mobile_phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>移动电话</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入手机号" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="short_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>短号</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入短号" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>邮箱</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入邮箱" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="emergency_contact"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>紧急联系人</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入紧急联系人" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="emergency_phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>紧急联系电话</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入紧急联系电话" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="household_address"
                render={({ field }) => (
                  <FormItem className="md:col-span-2 lg:col-span-3">
                    <FormLabel>户籍地址</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入户籍地址" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="residence_address"
                render={({ field }) => (
                  <FormItem className="md:col-span-2 lg:col-span-3">
                    <FormLabel>常住地址</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入常住地址" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* 其他信息 */}
          <Card>
            <CardHeader>
              <CardTitle>其他信息</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="salary_card_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>工资银行卡号</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入银行卡号" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="vehicle_plate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>车辆号牌</FormLabel>
                    <FormControl>
                      <Input placeholder="如：浙G12345" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* 提交按钮 */}
          <div className="flex justify-end gap-4 pb-12">
            <Button type="button" variant="outline" onClick={() => navigate(from || '/persons')} disabled={isSaving}>
              取消
            </Button>
            <Button type="button" variant="outline" onClick={onSaveDraft} disabled={isSaving}>
              <Save className="mr-2 h-4 w-4" />
              暂存
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  保存中...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {isEdit ? '更新人员' : '完成并提交'}
                </>
              )}
            </Button>
          </div>
        </form>

        {isEdit && (
          <div className="mt-8 space-y-6 pb-20">
            <div className="flex items-center justify-between border-t pt-8">
              <div>
                <h2 className="text-xl font-bold text-primary">专项信息补充</h2>
                <p className="text-sm text-muted-foreground">基本信息已锁定，现在可以完善以下专项信息：</p>
              </div>
            </div>
            <Tabs defaultValue="education" className="w-full">
              <div className="overflow-x-auto pb-2">
                <TabsList className="inline-flex w-auto min-w-full justify-start border-b rounded-none bg-transparent h-auto p-0">
                  <TabsTrigger value="education" className="px-6 py-3 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent">教育经历</TabsTrigger>
                  <TabsTrigger value="work" className="px-6 py-3 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent">工作经历</TabsTrigger>
                  <TabsTrigger value="assessment" className="px-6 py-3 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent">年度考核</TabsTrigger>
                  <TabsTrigger value="certificates" className="px-6 py-3 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent">证书资格</TabsTrigger>
                  <TabsTrigger value="rewards" className="px-6 py-3 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent">奖惩情况</TabsTrigger>
                  <TabsTrigger value="family" className="px-6 py-3 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent">家庭成员</TabsTrigger>
                  <TabsTrigger value="passport" className="px-6 py-3 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent">出国证件</TabsTrigger>
                  <TabsTrigger value="contract" className="px-6 py-3 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent">合同信息</TabsTrigger>
                  <TabsTrigger value="parttime" className="px-6 py-3 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent">兼职情况</TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="education" className="pt-4">
                <Card>
                  <CardContent className="pt-6">
                    <EducationTab personId={id} idCard={form.watch('id_card')} personName={form.watch('name')} />
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="work" className="pt-4">
                <Card>
                  <CardContent className="pt-6">
                    <WorkExperienceTab personId={id} idCard={form.watch('id_card')} personName={form.watch('name')} />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="assessment" className="pt-4">
                <Card>
                  <CardContent className="pt-6">
                    <AnnualAssessmentTab personId={id} idCard={form.watch('id_card')} personName={form.watch('name')} />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="certificates" className="pt-4">
                <Card>
                  <CardContent className="pt-6">
                    <CertificateQualificationTab personId={id!} idCard={form.watch('id_card')} personName={form.watch('name')} />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="rewards" className="pt-4">
                <Card>
                  <CardContent className="pt-6">
                    <RewardPunishmentTab personId={id} idCard={form.watch('id_card')} personName={form.watch('name')} />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="family" className="pt-4">
                <Card>
                  <CardContent className="pt-6">
                    <FamilyMemberTab personId={id} idCard={form.watch('id_card')} personName={form.watch('name')} />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="passport" className="pt-4">
                <Card>
                  <CardContent className="pt-6">
                    <PassportTab personId={id} idCard={form.watch('id_card')} personName={form.watch('name')} />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="contract" className="pt-4">
                <Card>
                  <CardContent className="pt-6">
                    <ContractTab personId={id} idCard={form.watch('id_card')} personName={form.watch('name')} />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="parttime" className="pt-4">
                <Card>
                  <CardContent className="pt-6">
                    <ParttimeTab personId={id} idCard={form.watch('id_card')} personName={form.watch('name')} />
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </Form>
    </div>
  );
}
