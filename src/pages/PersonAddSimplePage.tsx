import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, Loader2 } from 'lucide-react';
import { createPerson } from '@/data/api/person';
import { toast } from 'sonner';

const personFormSchema = z.object({
  name: z.string().min(1, '姓名不能为空'),
  id_card: z.string().length(18, '身份证号必须为18位'),
  gender: z.string().min(1, '请选择性别'),
  company_name: z.string().min(1, '工作单位不能为空'),
  department: z.string().min(1, '部门/科室不能为空'),
});

type PersonFormValues = z.infer<typeof personFormSchema>;

const mockDictionaries = {
  gender: [
    { id: '1', value: '男', label: '男' },
    { id: '2', value: '女', label: '女' },
  ],
};

export default function PersonAddSimplePage() {
  const navigate = useNavigate();
  const [isSaving, setIsSaving] = useState(false);

  const form = useForm<PersonFormValues>({
    resolver: zodResolver(personFormSchema),
    defaultValues: {
      name: '',
      id_card: '',
      gender: '',
      company_name: '',
      department: '',
    }
  });

  const onSubmit = async (values: PersonFormValues) => {
    setIsSaving(true);
    try {
      const personData = {
        ...values,
        birth_date: null,
        person_status: '在职',
      };
      
      const newPerson = await createPerson(personData as any);
      toast.success('人员新增成功');
      navigate(`/persons/${newPerson.id}`);
    } catch (error) {
      toast.error(`新增失败: ${(error as Error).message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">新增人员</h1>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>基本信息</CardTitle>
              <CardDescription>请填写人员的基本信息，标记 * 为必填项</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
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
                          {mockDictionaries.gender?.map(item => (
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
                  name="company_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>工作单位 *</FormLabel>
                      <FormControl>
                        <Input placeholder="请输入工作单位" {...field} />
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
                      <FormLabel>部门/科室 *</FormLabel>
                      <FormControl>
                        <Input placeholder="请输入部门" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button variant="outline" onClick={() => navigate('/persons')}>
              取消
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              保存
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
