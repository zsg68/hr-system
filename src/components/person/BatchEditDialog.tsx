import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { batchUpdatePersons, createOperationLog, getOrganizationUnits, getDepartmentsByCompany, getPositionsByDept } from '@/db/api';
import { useEffect } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { Checkbox } from '@/components/ui/checkbox';
import { useDictionaries } from '@/hooks/useDictionary';

const batchEditSchema = z.object({
  update_department: z.boolean(),
  department: z.string().optional(),
  update_company_name: z.boolean(),
  company_name: z.string().optional(),
  update_current_level: z.boolean(),
  current_level: z.string().optional(),
  update_current_position: z.boolean(),
  current_position: z.string().optional(),
  update_person_status: z.boolean(),
  person_status: z.string().optional(),
  update_recruitment_method: z.boolean(),
  recruitment_method: z.string().optional(),
});

type BatchEditFormValues = z.infer<typeof batchEditSchema>;

interface BatchEditDialogProps {
  selectedIds: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function BatchEditDialog({ selectedIds, open, onOpenChange, onSuccess }: BatchEditDialogProps) {
  const { profile } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [availableCompanies, setAvailableCompanies] = useState<string[]>([]);
  const [availableDepartments, setAvailableDepartments] = useState<string[]>([]);
  const [availablePositions, setAvailablePositions] = useState<string[]>([]);
  const [companySearchOpen, setCompanySearchOpen] = useState(false);
  const [departmentSearchOpen, setDepartmentSearchOpen] = useState(false);
  const [positionSearchOpen, setPositionSearchOpen] = useState(false);
  
  const [companySearch, setCompanySearch] = useState('');
  const [departmentSearch, setDepartmentSearch] = useState('');
  const [positionSearch, setPositionSearch] = useState('');
  const { dictionaries } = useDictionaries(['job_level', 'person_status', 'recruitment_method']);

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
  const jobLevels = dictionaries.job_level || [];
  const personStatusList = dictionaries.person_status || [];

  const form = useForm<BatchEditFormValues>({
    resolver: zodResolver(batchEditSchema),
    defaultValues: {
      update_department: false,
      department: '',
      update_company_name: false,
      company_name: '',
      update_current_level: false,
      current_level: '',
      update_current_position: false,
      current_position: '',
      update_person_status: false,
      person_status: '',
      update_recruitment_method: false,
      recruitment_method: '',
    },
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

  async function onSubmit(values: BatchEditFormValues) {
    if (selectedIds.length === 0) return;
    
    const updates: any = {};
    if (values.update_department && values.department) updates.department = values.department;
    if (values.update_company_name && values.company_name) updates.company_name = values.company_name;
    if (values.update_current_level && values.current_level) updates.current_level = values.current_level;
    if (values.update_current_position && values.current_position) updates.current_position = values.current_position;
    if (values.update_person_status && values.person_status) updates.person_status = values.person_status;
    if (values.update_recruitment_method && values.recruitment_method) updates.recruitment_method = values.recruitment_method;

    if (Object.keys(updates).length === 0) {
      toast.error('请选择并填写至少一个要修改的字段');
      return;
    }

    setIsSubmitting(true);
    try {
      await batchUpdatePersons(selectedIds, updates);
      
      // 记录日志
      if (profile) {
        await createOperationLog({
          operator_id: profile.id,
          operator_name: profile.full_name,
          operation_time: new Date().toISOString(),
          operation_type: '修改',
          operation_object: `批量修改人员(${selectedIds.length}人)`,
          operation_detail: `修改字段: ${Object.keys(updates).join(', ')}`
        });
      }

      toast.success('批量修改成功');
      onSuccess();
      onOpenChange(false);
      form.reset();
    } catch (error) {
      toast.error(`批量修改失败: ${(error as Error).message}`);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>批量编辑人员</DialogTitle>
          <DialogDescription>
            已选择 <span className="text-primary font-bold">{selectedIds.length}</span> 位人员，勾选并填写要修改的字段。未勾选的字段将保持不变。
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
            {/* 工作单位 */}
            <div className="flex items-end gap-4">
              <FormField
                control={form.control}
                name="update_company_name"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center space-x-2 space-y-0 pb-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="company_name"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormLabel className={!form.watch('update_company_name') ? 'text-muted-foreground' : ''}>工作单位</FormLabel>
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
                          disabled={!form.watch('update_company_name')}
                        >
                          {field.value || "请选择或输入新的工作单位"}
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
                            <CommandEmpty>未找到单位，按回车使用 "{companySearch}"</CommandEmpty>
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
            </div>

            {/* 部门 */}
            <div className="flex items-end gap-4">
              <FormField
                control={form.control}
                name="update_department"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center space-x-2 space-y-0 pb-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="department"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormLabel className={!form.watch('update_department') ? 'text-muted-foreground' : ''}>部门/科室</FormLabel>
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
                          disabled={!form.watch('update_department')}
                        >
                          {field.value || "请选择或输入新的部门名称"}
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
                            <CommandEmpty>未找到部门，按回车使用 "{departmentSearch}"</CommandEmpty>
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
            </div>

            {/* 现任职务 */}
            <div className="flex items-end gap-4">
              <FormField
                control={form.control}
                name="update_current_position"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center space-x-2 space-y-0 pb-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="current_position"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormLabel className={!form.watch('update_current_position') ? 'text-muted-foreground' : ''}>现任职务</FormLabel>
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
                          disabled={!form.watch('update_current_position')}
                        >
                          {field.value || "请选择或输入新的职务"}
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
                            <CommandEmpty>未找到职务，按回车使用 "{positionSearch}"</CommandEmpty>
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
            </div>

            {/* 职级 */}
            <div className="flex items-end gap-4">
              <FormField
                control={form.control}
                name="update_current_level"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center space-x-2 space-y-0 pb-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="current_level"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormLabel className={!form.watch('update_current_level') ? 'text-muted-foreground' : ''}>现任职级</FormLabel>
                    <Select 
                      disabled={!form.watch('update_current_level')}
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="请选择新的职级" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {jobLevels.map((item) => (
                          <SelectItem key={item.id} value={item.value}>{item.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* 状态 */}
            <div className="flex items-end gap-4">
              <FormField
                control={form.control}
                name="update_person_status"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center space-x-2 space-y-0 pb-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="person_status"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormLabel className={!form.watch('update_person_status') ? 'text-muted-foreground' : ''}>人员状态</FormLabel>
                    <Select 
                      disabled={!form.watch('update_person_status')}
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="请选择新的人员状态" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {personStatusList.map((item) => (
                          <SelectItem key={item.id} value={item.value}>{item.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* 招录方式 */}
            <div className="flex items-end gap-4">
              <FormField
                control={form.control}
                name="update_recruitment_method"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center space-x-2 space-y-0 pb-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="recruitment_method"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormLabel className={!form.watch('update_recruitment_method') ? 'text-muted-foreground' : ''}>招录方式</FormLabel>
                    <Select 
                      disabled={!form.watch('update_recruitment_method')}
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="请选择新的招录方式" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {dictionaries.recruitment_method?.map((item) => (
                          <SelectItem key={item.id} value={item.value}>{item.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                取消
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? '正在应用...' : '应用修改'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
