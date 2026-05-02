import React, { useState, useEffect } from 'react';
import { supabase } from '@/db/supabase';
import { 
  CertificateQualification, 
  CertificateCategory 
} from '@/types/types';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { 
  Plus, 
  Edit, 
  Trash2, 
  FileCheck,
  Search,
  Filter,
  Upload
} from 'lucide-react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { PersonSubTableImportDialog } from '../PersonSubTableImportDialog';
import { 
  Form, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormControl, 
  FormMessage 
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { formatDateToDisplay, parseDateFromDisplay } from '@/utils/dateFormat';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { useDictionary } from '@/hooks/useDictionary';

const formSchema = z.object({
  category: z.string().min(1, '请选择证书类别'),
  name: z.string().min(1, '请输入证书名称'),
  level: z.string().optional(),
  major: z.string().optional(),
  issuing_authority: z.string().optional(),
  obtain_date: z.string().optional(),
  expiry_date: z.string().optional(),
});

interface CertificateQualificationTabProps {
  personId: string;
  idCard: string;
  personName: string;
}

export function CertificateQualificationTab({ personId, idCard, personName }: CertificateQualificationTabProps) {
  const { items: categories, loading: categoriesLoading } = useDictionary('certificate_category');
  const { items: certNames } = useDictionary('certificate_name');
  const [data, setData] = useState<CertificateQualification[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      category: '',
      name: '',
      level: '',
      major: '',
      issuing_authority: '',
      obtain_date: '',
      expiry_date: '',
    },
  });

  // 设置默认类别
  useEffect(() => {
    if (categories.length > 0 && !form.getValues('category') && !editingId) {
      form.setValue('category', categories[0].value);
    }
  }, [categories, editingId]);

  const fetchData = async () => {
    if (!personId) {
      setData([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data: records, error } = await supabase
        .from('certificate_qualification')
        .select('*')
        .eq('person_id', personId)
        .order('obtain_date', { ascending: false });

      if (error) throw error;
      setData(records || []);
    } catch (error) {
      console.error('获取证书资格数据失败:', error);
      toast.error('获取证书资格数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [personId]);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      // 清洗数据：将空字符串转换为 null，并将显示日期格式转换为数据库日期格式
      const sanitizedValues: any = { ...values };
      Object.keys(sanitizedValues).forEach(key => {
        if (sanitizedValues[key] === '') {
          sanitizedValues[key] = null;
        } else if (typeof sanitizedValues[key] === 'string' && (key.endsWith('_date') || key === 'rp_date' || key === 'valid_from' || key === 'valid_to')) {
          // 如果是日期字段且格式正确，进行转换
          const parsed = parseDateFromDisplay(sanitizedValues[key]);
          if (parsed) {
            sanitizedValues[key] = parsed;
          }
        }
      });

      if (editingId) {
        const { error } = await supabase
          .from('certificate_qualification')
          .update({
            ...sanitizedValues,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingId);

        if (error) throw error;
        toast.success('更新成功');
      } else {
        const { error } = await supabase
          .from('certificate_qualification')
          .insert([{
            ...sanitizedValues,
            person_id: personId,
            id_card: idCard,
          }]);

        if (error) throw error;
        toast.success('新增成功');
      }
      setOpen(false);
      fetchData();
    } catch (error) {
      console.error('保存失败:', error);
      toast.error('保存失败');
    }
  };

  const handleEdit = (record: CertificateQualification) => {
    setEditingId(record.id);
    form.reset({
      category: record.category,
      name: record.name,
      level: record.level || '',
      major: record.major || '',
      issuing_authority: record.issuing_authority || '',
      obtain_date: record.obtain_date || '',
      expiry_date: record.expiry_date || '',
    });
    setOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这条记录吗？')) return;
    try {
      const { error } = await supabase
        .from('certificate_qualification')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('删除成功');
      fetchData();
    } catch (error) {
      console.error('删除失败:', error);
      toast.error('删除失败');
    }
  };

  const filteredData = categoryFilter === 'all' 
    ? data 
    : data.filter(d => d.category === categoryFilter);

  const getCategoryBadge = (category: string) => {
    // 优先从字典中查找显示文本
    const dictItem = categories.find(c => c.value === category);
    const label = dictItem ? dictItem.label : category;

    switch (category) {
      case '职称证书':
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">{label}</Badge>;
      case '注册/执业资格':
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">{label}</Badge>;
      case '职业资格':
        return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">{label}</Badge>;
      default:
        return <Badge variant="secondary">{label}</Badge>;
    }
  };

  const getNameDisplay = (name: string) => {
    const dictItem = certNames.find(n => n.value === name);
    return dictItem ? dictItem.label : name;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-full bg-muted" />
        <Skeleton className="h-32 w-full bg-muted" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-muted/50 p-1 rounded-md border text-xs">
            <Filter className="h-3 w-3 text-muted-foreground ml-1" />
            <span className="text-muted-foreground mr-1">分类:</span>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="h-7 border-none bg-transparent shadow-none focus:ring-0 w-[120px] text-xs">
                <SelectValue placeholder="全部类型" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部类型</SelectItem>
                {categories.map(item => (
                  <SelectItem key={item.id} value={item.value}>{item.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="h-8 gap-1" onClick={() => setIsImportDialogOpen(true)}>
            <Upload className="h-4 w-4" />
            单独导入
          </Button>
          <Dialog open={open} onOpenChange={(val) => {
          if (val && !personId) {
            toast.error('请先保存人员基本信息');
            return;
          }
          setOpen(val);
          if (!val) {
            setEditingId(null);
            form.reset({
              category: categories[0]?.value || '',
              name: '',
              level: '',
              major: '',
              issuing_authority: '',
              obtain_date: '',
              expiry_date: '',
            });
          }
        }}>
          <DialogTrigger asChild>
            <Button size="sm" className="h-8 gap-1">
              <Plus className="h-4 w-4" />
              新增证书
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingId ? '编辑证书资格' : '新增证书资格'}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>证书类别</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="请选择类别" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {categories.map(item => (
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
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>证书名称</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="选择或输入证书名称" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {certNames.map((item) => (
                            <SelectItem key={item.id} value={item.value}>{item.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="level"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>级别/等级</FormLabel>
                        <FormControl>
                          <Input placeholder="如：高级、中级、一级" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="major"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>专业</FormLabel>
                        <FormControl>
                          <Input placeholder="证书对应专业" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="issuing_authority"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>发证机构</FormLabel>
                      <FormControl>
                        <Input placeholder="请输入发证机构" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="obtain_date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>获得日期</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="expiry_date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>有效期至</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <DialogFooter className="pt-4">
                  <Button type="submit">保存</Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      <PersonSubTableImportDialog
        open={isImportDialogOpen}
        onOpenChange={setIsImportDialogOpen}
        personId={personId}
        personName={personName}
        idCard={idCard}
        tableName="certificate_qualification"
        sheetName="证书资格"
        onSuccess={() => {
          fetchData();
        }}
      />

      <div className="border rounded-md">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-[120px]">证书类别</TableHead>
              <TableHead>证书名称</TableHead>
              <TableHead>级别/专业/发证机构</TableHead>
              <TableHead className="w-[100px]">获得日期</TableHead>
              <TableHead className="w-[100px]">有效期至</TableHead>
              <TableHead className="text-right w-[80px]">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredData.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  暂无证书资格记录
                </TableCell>
              </TableRow>
            ) : (
              filteredData.map((record) => (
                <TableRow key={record.id}>
                  <TableCell>{getCategoryBadge(record.category || '')}</TableCell>
                  <TableCell className="font-medium">{getNameDisplay(record.name || '')}</TableCell>
                  <TableCell>
                    <div className="flex flex-col text-xs">
                      <span>{record.level || '-'}</span>
                      <span className="text-muted-foreground">{record.major || ''}</span>
                      {record.issuing_authority && <span className="text-muted-foreground text-xs">{record.issuing_authority}</span>}
                    </div>
                  </TableCell>
                  <TableCell>{formatDateToDisplay(record.obtain_date)}</TableCell>
                  <TableCell>{formatDateToDisplay(record.expiry_date)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(record)}>
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(record.id)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
