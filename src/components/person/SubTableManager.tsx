import React, { useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Plus, Edit, Trash2, Loader2, Upload, Eraser, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { Form } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { parseDateFromDisplay } from '@/utils/dateFormat';
import { zodResolver } from '@hookform/resolvers/zod';
import { PersonSubTableImportDialog } from './PersonSubTableImportDialog';
import { getPersonById, removeDuplicatesFromSubTable, recordOperation } from '@/db/api';
import type { Person } from '@/types/types';
import { useAuth } from '@/contexts/AuthContext';

interface Column<T> {
  header: string;
  accessorKey: keyof T;
  cell?: (value: any, row: T) => React.ReactNode;
}

interface SubTableManagerProps<T> {
  title: string;
  tableName: string; // 新增：数据库表名
  sheetName: string; // 新增：Excel Sheet 名
  personId: string;
  idCard: string;
  personName: string; // 新增：人员姓名
  userId?: string; // 新增：当前用户ID
  fetchData: (personId: string) => Promise<T[]>;
  createData: (data: any) => Promise<T>;
  updateData: (id: string, data: any) => Promise<T>;
  deleteData: (id: string) => Promise<void>;
  columns: Column<T>[];
  renderFormFields: (form: any) => React.ReactNode;
  defaultFormValues: any;
  zodSchema: any;
  onDataChange?: () => void;
}

export function SubTableManager<T extends { id: string }>({
  title,
  tableName,
  sheetName,
  personId,
  idCard,
  personName,
  userId,
  fetchData,
  createData,
  updateData,
  deleteData,
  columns,
  renderFormFields,
  defaultFormValues,
  zodSchema,
  onDataChange,
}: SubTableManagerProps<T>) {
  const { profile } = useAuth();
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm({
    resolver: zodSchema ? zodResolver(zodSchema) : undefined,
    defaultValues: { ...defaultFormValues, person_id: personId, id_card: idCard },
  });

  const notifyChange = () => {
    window.dispatchEvent(new CustomEvent('personDataChanged', { detail: { personId } }));
    if (onDataChange) onDataChange();
  };

  const loadData = async () => {
    if (!personId) {
      setData([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const result = await fetchData(personId);
      setData(result);
    } catch (error) {
      toast.error(`加载${title}失败: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [personId]);

  const handleDeduplicate = async () => {
    if (!personId) {
      toast.error('请先保存人员基本信息');
      return;
    }
    if (!confirm(`确定要清理${title}中的重复记录吗？系统将根据预设的唯一性规则进行去重。`)) return;
    setLoading(true);
    try {
      const removedCount = await removeDuplicatesFromSubTable(tableName, personId);
      if (removedCount > 0) {
        toast.success(`成功清理了 ${removedCount} 条重复记录`);
        loadData();
        notifyChange();
      } else {
        toast.info('未发现重复记录');
      }
    } catch (error) {
      toast.error(`清理重复记录失败: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    if (!personId) {
      toast.error('请先保存人员基本信息');
      return;
    }
    setEditingId(null);
    form.reset({ ...defaultFormValues, person_id: personId, id_card: idCard });
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (item: T) => {
    setEditingId(item.id);
    form.reset(item as any);
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm(`确定要删除这项${title}吗？`)) return;
    try {
      await deleteData(id);
      toast.success('删除成功');
      
      // 记录日志
      if (profile?.id) {
        await recordOperation({
          userId: profile.id,
          type: '删除',
          object: `${personName} 的 ${title}`,
          detail: `删除了一条 ${title} 记录`,
          personId: personId
        });
      }
      
      loadData();
      notifyChange();
    } catch (error) {
      toast.error(`删除失败: ${(error as Error).message}`);
    }
  };

  const onSubmit = async (values: any) => {
    setIsSubmitting(true);
    try {
      // 清洗数据：将空字符串转换为 null，并将显示日期格式转换为数据库日期格式，防止数据库日期/枚举等类型报错
      const sanitizedValues = { ...values };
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
        const oldItem = data.find(item => item.id === editingId);
        await updateData(editingId, sanitizedValues);
        toast.success('更新成功');
        
        // 记录日志
        if (profile?.id) {
          const changes: { field: string; old: any; new: any }[] = [];
          if (oldItem) {
            Object.keys(sanitizedValues).forEach(key => {
              if (['updated_at', 'created_at', 'id', 'person_id', 'id_card'].includes(key)) return;
              
              const oldValue = (oldItem as any)[key];
              const newValue = sanitizedValues[key];
              
              const normalize = (val: any) => (val === null || val === undefined || val === '') ? null : val;
              
              if (normalize(oldValue) !== normalize(newValue)) {
                // 查找列标题作为字段名
                const col = columns.find(c => c.accessorKey === key);
                changes.push({
                  field: col?.header || key,
                  old: oldValue,
                  new: newValue
                });
              }
            });
          }

          await recordOperation({
            userId: profile.id,
            type: '修改',
            object: `${personName} 的 ${title}`,
            detail: changes.length > 0 ? JSON.stringify({
              summary: `修改了 ${title} 记录`,
              changes: changes
            }) : `修改了 ${title} 记录`,
            personId: personId
          });
        }
      } else {
        await createData({ ...sanitizedValues, person_id: personId, id_card: idCard });
        toast.success('添加成功');
        
        // 记录日志
        if (profile?.id) {
          await recordOperation({
            userId: profile.id,
            type: '新增',
            object: `${personName} 的 ${title}`,
            detail: `新增了 ${title} 记录`,
            personId: personId
          });
        }
      }
      setIsDialogOpen(false);
      loadData();
      notifyChange();
    } catch (error) {
      toast.error(`提交失败: ${(error as Error).message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">{title}</h3>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleDeduplicate} title="清理重复记录">
            <Eraser className="h-4 w-4 mr-1" />
            一键去重
          </Button>
          <Button variant="outline" size="sm" onClick={() => setIsImportDialogOpen(true)}>
            <Upload className="h-4 w-4 mr-1" />
            单独导入
          </Button>
          <Button size="sm" onClick={handleOpenAdd}>
            <Plus className="h-4 w-4 mr-1" />
            添加{title}
          </Button>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((col, idx) => (
                <TableHead key={idx}>{col.header}</TableHead>
              ))}
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={columns.length + 1} className="text-center py-10">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                </TableCell>
              </TableRow>
            ) : data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length + 1} className="text-center py-10 text-muted-foreground">
                  暂无数据
                </TableCell>
              </TableRow>
            ) : (
              data.map((item) => (
                <TableRow key={item.id}>
                  {columns.map((col, idx) => (
                    <TableCell key={idx}>
                      {col.cell ? col.cell(item[col.accessorKey], item) : (item[col.accessorKey] as any)}
                    </TableCell>
                  ))}
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(item)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(item.id)} className="text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? '编辑' : '添加'}{title}</DialogTitle>
          </DialogHeader>

          {!editingId && tableName === 'contract' && data.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 p-3 rounded-md mb-4 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5" />
              <div className="text-sm text-amber-800 font-medium">
                系统检测到该人员已有 <span className="font-bold underline">{data.length}</span> 份历史合同，请核对本次新增合同信息是否正确。
              </div>
            </div>
          )}

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              {renderFormFields(form)}
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  取消
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  保存
                </Button>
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
        tableName={tableName}
        sheetName={sheetName}
        onSuccess={() => {
          loadData();
          notifyChange();
        }}
      />
    </div>
  );
}
