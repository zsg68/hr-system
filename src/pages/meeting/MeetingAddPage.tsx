import { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { ArrowLeft, Save, Loader2, Check, ChevronsUpDown } from 'lucide-react';
import { createMeeting, updateMeeting, getMeetingById, getOrganizationUnits, getDepartmentsByCompany } from '@/db/api';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

const meetingSchema = z.object({
  title: z.string().min(1, '议题标题不能为空'),
  issue_type: z.enum(['重大决策', '重要人事', '重大项目', '大额资金']),
  meeting_name: z.string().min(1, '会议名称不能为空'),
  meeting_date: z.string().min(1, '会议日期不能为空'),
  meeting_time: z.string().optional(),
  location: z.string().optional(),
  host: z.string().min(1, '主持人不能为空'),
  participants: z.string().optional(),
  reporters: z.string().optional(),
  company_name: z.string().min(1, '所属组织不能为空'),
  department: z.string().optional(),
  vote_result: z.string().optional(),
  resolution_content: z.string().optional(),
  status: z.enum(['待上会', '已决议', '执行中', '已办结', '已归档']),
  remarks: z.string().optional(),
});

type MeetingFormValues = z.infer<typeof meetingSchema>;

export default function MeetingAddPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isEdit = !!id;
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEdit);
  const [companies, setCompanies] = useState<string[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [orgUnitsOpen, setOrgUnitsOpen] = useState(false);

  useEffect(() => {
    const loadCompanies = async () => {
      const data = await getOrganizationUnits();
      setCompanies(data);
    };
    loadCompanies();
  }, []);

  const form = useForm<MeetingFormValues>({
    resolver: zodResolver(meetingSchema),
    defaultValues: {
      title: '',
      issue_type: '重大决策',
      meeting_name: '',
      meeting_date: new Date().toISOString().split('T')[0],
      meeting_time: '',
      location: '',
      host: '',
      participants: '',
      reporters: '',
      company_name: profile?.company_name || '',
      department: '',
      vote_result: '',
      resolution_content: '',
      status: '待上会',
      remarks: '',
    },
  });

  const watchCompany = form.watch('company_name');

  useEffect(() => {
    const loadDepartments = async () => {
      if (watchCompany) {
        const data = await getDepartmentsByCompany(watchCompany);
        setDepartments(data);
        // 如果当前部门不在新列表中且不是空，则保持原样或重置？
        // 通常在新增时，如果改了单位，部门应该清空
        // 但在编辑模式初始化时，不应该清空。
      } else {
        setDepartments([]);
      }
    };
    loadDepartments();
  }, [watchCompany]);

  useEffect(() => {
    if (isEdit) {
      const fetchMeeting = async () => {
        try {
          const data = await getMeetingById(id);
          if (data) {
            form.reset({
              title: data.title,
              issue_type: data.issue_type,
              meeting_name: data.meeting_name,
              meeting_date: data.meeting_date,
              meeting_time: data.meeting_time || '',
              location: data.location || '',
              host: data.host,
              participants: data.participants || '',
              reporters: data.reporters || '',
              company_name: data.company_name,
              department: data.department || '',
              vote_result: data.vote_result || '',
              resolution_content: data.resolution_content || '',
              status: data.status,
              remarks: data.remarks || '',
            });
          }
        } catch (error) {
          toast.error('加载会议详情失败');
        } finally {
          setFetching(false);
        }
      };
      fetchMeeting();
    }
  }, [id, isEdit, form]);

  const onSubmit = async (values: MeetingFormValues) => {
    setLoading(true);
    try {
      if (isEdit) {
        // 议题类型不可修改校验已经在后端CHECK约束中，这里前端也做一下
        // 虽然PRD说不可修改，但在编辑模式下，如果不改变它，后端是允许的
        await updateMeeting(id, values);
        toast.success('更新成功');
        navigate(`/meetings/${id}`);
      } else {
        const newMeeting = await createMeeting(values);
        toast.success('创建成功');
        navigate(`/meetings/${newMeeting.id}`);
      }
    } catch (error) {
      toast.error(`${isEdit ? '更新' : '创建'}失败: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          返回
        </Button>
        <h2 className="text-2xl font-bold">{isEdit ? '编辑会议档案' : '新增会议档案'}</h2>
        <div className="w-20"></div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>基本信息</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>议题标题</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入议题标题" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="issue_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>议题类型</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value} 
                      disabled={isEdit} // PRD要求一旦保存不可修改
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="选择议题类型" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="重大决策">重大决策</SelectItem>
                        <SelectItem value="重要人事">重要人事</SelectItem>
                        <SelectItem value="重大项目">重大项目</SelectItem>
                        <SelectItem value="大额资金">大额资金</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>状态</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="选择状态" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="待上会">待上会</SelectItem>
                        <SelectItem value="已决议">已决议</SelectItem>
                        <SelectItem value="执行中">执行中</SelectItem>
                        <SelectItem value="已办结">已办结</SelectItem>
                        <SelectItem value="已归档">已归档</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="meeting_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>会议名称</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入会议名称" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="meeting_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>会议日期</FormLabel>
                    <FormControl>
                      <DatePicker 
                        value={field.value} 
                        onChange={field.onChange} 
                        formatStr="xxxx.xx.xx"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="meeting_time"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>会议时间</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>会议地点</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入会议地点" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="host"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>主持人</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入主持人姓名" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="company_name"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>所属组织</FormLabel>
                    <FormControl>
                      <Popover open={orgUnitsOpen} onOpenChange={setOrgUnitsOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            className={cn(
                              "w-full justify-between font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                            disabled={profile?.role === 'company_hr_staff'}
                          >
                            {field.value || "选择所属组织"}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[400px] p-0">
                          <Command>
                            <CommandInput placeholder="搜索组织单元..." />
                            <CommandList>
                              <CommandEmpty>未找到组织单元</CommandEmpty>
                              <CommandGroup>
                                {companies.map((unit) => (
                                  <CommandItem
                                    key={unit}
                                    value={unit}
                                    onSelect={() => {
                                      form.setValue("company_name", unit);
                                      setOrgUnitsOpen(false);
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        unit === field.value ? "opacity-100" : "opacity-0"
                                      )}
                                    />
                                    {unit}
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="department"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>所属部门</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value || undefined}
                      disabled={!watchCompany}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={watchCompany ? "选择所属部门" : "请先选择所属组织"} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {departments.map((dept) => (
                          <SelectItem key={dept} value={dept}>
                            {dept}
                          </SelectItem>
                        ))}
                        {/* 允许手动输入或者保留原有不在列表中的值？通常人事系统中部门比较固定 */}
                        {!departments.includes(field.value || '') && field.value && (
                          <SelectItem value={field.value}>{field.value}</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="reporters"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>汇报人/部门</FormLabel>
                    <FormControl>
                      <Input placeholder="请输入汇报人或部门" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="participants"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>列席人员</FormLabel>
                    <FormControl>
                      <Textarea placeholder="请输入列席人员,多人用逗号分隔" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>决议详情</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="vote_result"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>表决结果</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="记录具体的投票情况（赞成、反对、弃权人数）" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="resolution_content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>决策内容</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="最终决策内容的详细描述" 
                        className="min-h-[150px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="remarks"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>备注</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="请输入备注信息" 
                        className="min-h-[100px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button variant="outline" type="button" onClick={() => navigate(-1)}>
              取消
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              <Save className="h-4 w-4 mr-2" />
              保存会议档案
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
