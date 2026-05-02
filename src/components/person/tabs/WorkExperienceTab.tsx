import React, { useState, useEffect } from 'react';
import {
  getWorkExperiencesByPersonId,
  createWorkExperience,
  updateWorkExperience,
  deleteWorkExperience,
  getWorkSubExperiencesByWorkId,
  createWorkSubExperience,
  updateWorkSubExperience,
  deleteWorkSubExperience,
  removeDuplicatesFromSubTable,
} from '@/db/api';
import { WorkExperience, WorkSubExperience, SubExperienceType } from '@/types/types';
import { Button } from '@/components/ui/button';
import { formatDateToDisplay, parseDateFromDisplay } from '@/utils/dateFormat';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Plus,
  Edit,
  Trash2,
  ChevronDown,
  ChevronRight,
  Loader2,
  GitCommit,
  Upload,
  Eraser,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { useForm } from 'react-hook-form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PersonSubTableImportDialog } from '../PersonSubTableImportDialog';

import { useDictionary } from '@/hooks/useDictionary';

interface WorkExperienceTabProps {
  personId: string;
  idCard: string;
  personName: string;
}

export function WorkExperienceTab({ personId, idCard, personName }: WorkExperienceTabProps) {
  const { items: subExperienceTypes } = useDictionary('sub_experience_type');
  const [workExps, setWorkExps] = useState<(WorkExperience & { subExperiences: WorkSubExperience[]; isOpen: boolean })[]>([]);
  const [loading, setLoading] = useState(true);
  const [isWorkDialogOpen, setIsWorkDialogOpen] = useState(false);
  const [isSubDialogOpen, setIsSubDialogOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [editingWorkId, setEditingWorkId] = useState<string | null>(null);
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [currentWorkId, setCurrentWorkId] = useState<string | null>(null);

  const workForm = useForm<Partial<WorkExperience>>({
    defaultValues: {
      company: '',
      position: '',
      start_date: '',
      end_date: '',
      description: '',
    },
  });

  const subForm = useForm<Partial<WorkSubExperience>>({
    defaultValues: {
      sub_type: '借调',
      start_date: '',
      end_date: '',
      content: '',
    },
  });

  const loadData = async () => {
    if (!personId) {
      setWorkExps([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const exps = await getWorkExperiencesByPersonId(personId);
      const expsWithSubs = await Promise.all(
        exps.map(async (exp) => {
          const subs = await getWorkSubExperiencesByWorkId(exp.id);
          return { ...exp, subExperiences: subs, isOpen: false };
        })
      );
      setWorkExps(expsWithSubs);
    } catch (error) {
      toast.error('加载工作经历失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [personId]);

  const toggleOpen = (id: string) => {
    setWorkExps(prev =>
      prev.map(exp => (exp.id === id ? { ...exp, isOpen: !exp.isOpen } : exp))
    );
  };

  const handleDeduplicate = async () => {
    if (!confirm('确定要清理工作经历中的重复记录吗？系统将根据“单位、职务、开始时间”规则进行去重。')) return;
    setLoading(true);
    try {
      const removedCount = await removeDuplicatesFromSubTable('work_experience', personId);
      if (removedCount > 0) {
        toast.success(`成功清理了 ${removedCount} 条重复记录`);
        loadData();
      } else {
        toast.info('未发现重复记录');
      }
    } catch (error) {
      toast.error(`清理重复记录失败: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  // Work Experience CRUD
  const handleAddWork = () => {
    if (!personId) {
      toast.error('请先保存人员基本信息');
      return;
    }
    setEditingWorkId(null);
    workForm.reset({ company: '', position: '', start_date: '', end_date: '', description: '' });
    setIsWorkDialogOpen(true);
  };

  const handleEditWork = (exp: WorkExperience) => {
    setEditingWorkId(exp.id);
    workForm.reset(exp);
    setIsWorkDialogOpen(true);
  };

  const handleDeleteWork = async (id: string) => {
    if (!confirm('确定要删除这项工作经历吗？相关子经历也将被删除。')) return;
    try {
      await deleteWorkExperience(id);
      toast.success('删除成功');
      loadData();
    } catch (error) {
      toast.error('删除失败');
    }
  };

  const onWorkSubmit = async (values: Partial<WorkExperience>) => {
    try {
      const sanitizedValues: any = { ...values };
      Object.keys(sanitizedValues).forEach(key => {
        if (sanitizedValues[key] === '') {
          sanitizedValues[key] = null;
        } else if (typeof sanitizedValues[key] === 'string' && key.endsWith('_date')) {
          const parsed = parseDateFromDisplay(sanitizedValues[key]);
          if (parsed) sanitizedValues[key] = parsed;
        }
      });

      if (editingWorkId) {
        await updateWorkExperience(editingWorkId, sanitizedValues);
        toast.success('更新成功');
      } else {
        await createWorkExperience({ ...sanitizedValues, person_id: personId, id_card: idCard } as any);
        toast.success('添加成功');
      }
      setIsWorkDialogOpen(false);
      loadData();
    } catch (error) {
      toast.error('保存失败');
    }
  };

  // Sub Experience CRUD
  const handleAddSub = (workId: string) => {
    if (!personId) {
      toast.error('请先保存人员基本信息');
      return;
    }
    setCurrentWorkId(workId);
    setEditingSubId(null);
    subForm.reset({ sub_type: '借调', start_date: '', end_date: '', content: '' });
    setIsSubDialogOpen(true);
  };

  const handleEditSub = (sub: WorkSubExperience) => {
    setCurrentWorkId(sub.work_experience_id);
    setEditingSubId(sub.id);
    subForm.reset(sub);
    setIsSubDialogOpen(true);
  };

  const handleDeleteSub = async (id: string) => {
    if (!confirm('确定要删除这项子经历吗？')) return;
    try {
      await deleteWorkSubExperience(id);
      toast.success('删除成功');
      loadData();
    } catch (error) {
      toast.error('删除失败');
    }
  };

  const onSubSubmit = async (values: Partial<WorkSubExperience>) => {
    try {
      const sanitizedValues: any = { ...values };
      Object.keys(sanitizedValues).forEach(key => {
        if (sanitizedValues[key] === '') {
          sanitizedValues[key] = null;
        } else if (typeof sanitizedValues[key] === 'string' && key.endsWith('_date')) {
          const parsed = parseDateFromDisplay(sanitizedValues[key]);
          if (parsed) sanitizedValues[key] = parsed;
        }
      });

      if (editingSubId) {
        await updateWorkSubExperience(editingSubId, sanitizedValues);
        toast.success('更新成功');
      } else {
        await createWorkSubExperience({
          ...sanitizedValues,
          work_experience_id: currentWorkId!,
          person_id: personId,
          id_card: idCard
        } as any);
        toast.success('添加成功');
      }
      setIsSubDialogOpen(false);
      loadData();
    } catch (error) {
      toast.error('保存失败');
    }
  };

  if (loading) return <div className="py-10 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-primary">工作经历及子经历（学习/挂职/借调）</h3>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleDeduplicate} title="清理重复记录">
            <Eraser className="h-4 w-4 mr-1" />
            一键去重
          </Button>
          <Button variant="outline" size="sm" onClick={() => setIsImportDialogOpen(true)}>
            <Upload className="h-4 w-4 mr-1" />
            单独导入
          </Button>
          <Button size="sm" onClick={handleAddWork}>
            <Plus className="h-4 w-4 mr-1" />
            添加主干经历
          </Button>
        </div>
      </div>

      <div className="rounded-md border bg-card overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-[50px]"></TableHead>
              <TableHead>起止时间</TableHead>
              <TableHead>所在单位及部门</TableHead>
              <TableHead>职务</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {workExps.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                  暂无工作经历数据
                </TableCell>
              </TableRow>
            ) : (
              workExps.map((exp) => (
                <React.Fragment key={exp.id}>
                  <TableRow className="group hover:bg-accent/30">
                    <TableCell>
                      {exp.subExperiences.length > 0 && (
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggleOpen(exp.id)}>
                          {exp.isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </Button>
                      )}
                    </TableCell>
                    <TableCell className="font-medium whitespace-nowrap">
                      {formatDateToDisplay(exp.start_date, 'xxxx.xx')} ~ {exp.end_date ? formatDateToDisplay(exp.end_date, 'xxxx.xx') : '至今'}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">{exp.company}</TableCell>
                    <TableCell>{exp.position}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleAddSub(exp.id)} title="添加子经历">
                          <Plus className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditWork(exp)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteWork(exp.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                  {exp.isOpen && exp.subExperiences.map((sub) => (
                    <TableRow key={sub.id} className="bg-muted/30 border-l-4 border-l-primary/30">
                      <TableCell className="flex justify-end pr-2">
                        <GitCommit className="h-4 w-4 text-primary/50" />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground pl-8">
                        {formatDateToDisplay(sub.start_date, 'xxxx.xx')} ~ {formatDateToDisplay(sub.end_date, 'xxxx.xx')}
                      </TableCell>
                      <TableCell colSpan={2} className="text-xs">
                        <span className="font-semibold text-primary/80">【{sub.sub_type}】</span>
                        {sub.content}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1 scale-90">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEditSub(sub)}>
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDeleteSub(sub.id)}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </React.Fragment>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Main Work Dialog */}
      <Dialog open={isWorkDialogOpen} onOpenChange={setIsWorkDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingWorkId ? '编辑' : '添加'}主干经历</DialogTitle>
          </DialogHeader>
          <Form {...workForm}>
            <form onSubmit={workForm.handleSubmit(onWorkSubmit)} className="space-y-4">
              <FormField
                control={workForm.control}
                name="company"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>单位及部门</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={workForm.control}
                name="position"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>职务</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={workForm.control}
                  name="start_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>开始日期</FormLabel>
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
                  control={workForm.control}
                  name="end_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>结束日期</FormLabel>
                      <FormControl>
                        <DatePicker 
                          value={field.value} 
                          onChange={field.onChange} 
                          placeholder="留空表示至今"
                          formatStr="xxxx.xx"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={workForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>备注</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="submit">保存</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Sub Experience Dialog */}
      <Dialog open={isSubDialogOpen} onOpenChange={setIsSubDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingSubId ? '编辑' : '添加'}子经历（学习/借调/挂职）</DialogTitle>
          </DialogHeader>
          <Form {...subForm}>
            <form onSubmit={subForm.handleSubmit(onSubSubmit)} className="space-y-4">
              <FormField
                control={subForm.control}
                name="sub_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>类型</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="选择子经历类型" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {subExperienceTypes.map((type) => (
                          <SelectItem key={type.id} value={type.value}>{type.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={subForm.control}
                  name="start_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>开始日期</FormLabel>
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
                  control={subForm.control}
                  name="end_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>结束日期</FormLabel>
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
              </div>
              <FormField
                control={subForm.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>内容描述</FormLabel>
                    <FormControl><Input placeholder="如：在XX部门负责XX工作" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="submit">保存</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <PersonSubTableImportDialog
        open={isImportDialogOpen}
        onOpenChange={setIsImportDialogOpen}
        personId={personId}
        personName={personName}
        idCard={idCard}
        tableName="work_experience"
        sheetName="工作经历"
        onSuccess={loadData}
      />
    </div>
  );
}
