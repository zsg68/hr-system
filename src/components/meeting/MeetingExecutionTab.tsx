import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, Loader2, Save, FileText, X, Edit } from 'lucide-react';
import { getMeetingExecutions, createMeetingExecution, updateMeetingExecution, deleteMeetingExecution, uploadMeetingFile } from '@/db/api';
import type { MeetingExecution, ExecutionStatus } from '@/types/types';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

interface MeetingExecutionTabProps {
  archiveId: string;
}

export function MeetingExecutionTab({ archiveId }: MeetingExecutionTabProps) {
  const [executions, setExecutions] = useState<MeetingExecution[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form State for Adding/Editing
  const [form, setForm] = useState<{
    execution_date: string;
    content: string;
    status: ExecutionStatus;
    proof_files: { name: string; url: string }[];
  }>({
    execution_date: new Date().toISOString().split('T')[0],
    content: '',
    status: '进行中',
    proof_files: [],
  });

  const loadExecutions = async () => {
    try {
      const data = await getMeetingExecutions(archiveId);
      setExecutions(data);
    } catch (error) {
      toast.error('加载执行记录失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExecutions();
  }, [archiveId]);

  const handleAdd = () => {
    setForm({
      execution_date: new Date().toISOString().split('T')[0],
      content: '',
      status: '进行中',
      proof_files: [],
    });
    setIsAdding(true);
    setEditingId(null);
  };

  const handleEdit = (ex: MeetingExecution) => {
    setForm({
      execution_date: ex.execution_date,
      content: ex.content,
      status: ex.status,
      proof_files: ex.proof_files || [],
    });
    setEditingId(ex.id);
    setIsAdding(false);
  };

  const handleCancel = () => {
    setIsAdding(false);
    setEditingId(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const extension = file.name.split('.').pop();
      const storagePath = `meetings/${archiveId}/execution/${Date.now()}.${extension}`;
      const url = await uploadMeetingFile(file, storagePath);
      setForm(prev => ({
        ...prev,
        proof_files: [...prev.proof_files, { name: file.name, url }]
      }));
      toast.success('证明文件上传成功');
    } catch (error) {
      toast.error('上传证明文件失败');
    } finally {
      e.target.value = '';
    }
  };

  const removeFile = (index: number) => {
    setForm(prev => ({
      ...prev,
      proof_files: prev.proof_files.filter((_, i) => i !== index)
    }));
  };

  const handleSave = async () => {
    if (!form.content) {
      toast.error('进展内容不能为空');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateMeetingExecution(editingId, form);
        toast.success('更新成功');
      } else {
        await createMeetingExecution({
          archive_id: archiveId,
          ...form
        });
        toast.success('添加成功');
      }
      handleCancel();
      loadExecutions();
    } catch (error) {
      toast.error('保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('确认删除此执行记录吗？')) return;
    try {
      await deleteMeetingExecution(id);
      toast.success('删除成功');
      loadExecutions();
    } catch (error) {
      toast.error('删除失败');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case '进行中': return <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50">进行中</Badge>;
      case '已完成': return <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">已完成</Badge>;
      case '延期': return <Badge variant="outline" className="text-red-600 border-red-200 bg-red-50">延期</Badge>;
      case '暂停': return <Badge variant="outline" className="text-gray-600 border-gray-200 bg-gray-50">暂停</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold border-l-4 border-primary pl-3">执行跟踪记录</h3>
        <Button onClick={handleAdd} disabled={isAdding || !!editingId}>
          <Plus className="h-4 w-4 mr-2" />
          新增进展
        </Button>
      </div>

      {(isAdding || editingId) && (
        <Card className="border-primary/50 shadow-md">
          <CardContent className="pt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 flex flex-col">
                <label className="text-sm font-medium">执行日期</label>
                <DatePicker 
                  value={form.execution_date} 
                  onChange={v => setForm({ ...form, execution_date: v })}
                  formatStr="xxxx.xx.xx"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">执行状态</label>
                <Select 
                  value={form.status} 
                  onValueChange={(v) => setForm({ ...form, status: v as ExecutionStatus })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="进行中">进行中</SelectItem>
                    <SelectItem value="已完成">已完成</SelectItem>
                    <SelectItem value="延期">延期</SelectItem>
                    <SelectItem value="暂停">暂停</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">进展内容</label>
              <Textarea 
                placeholder="请详细描述执行进展内容..." 
                className="min-h-[100px]"
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">证明文件</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {form.proof_files.map((file, i) => (
                  <div key={i} className="flex items-center gap-1 bg-muted px-2 py-1 rounded text-xs group">
                    <FileText className="h-3 w-3" />
                    <span className="truncate max-w-[150px]">{file.name}</span>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-4 w-4 opacity-0 group-hover:opacity-100"
                      onClick={() => removeFile(i)}
                    >
                      <X className="h-2 w-2" />
                    </Button>
                  </div>
                ))}
              </div>
              <Button variant="outline" size="sm" className="relative cursor-pointer" asChild>
                <span>
                  <Plus className="h-3 w-3 mr-1" />
                  上传附件
                  <input 
                    type="file" 
                    className="absolute inset-0 opacity-0 cursor-pointer" 
                    onChange={handleFileChange}
                  />
                </span>
              </Button>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={handleCancel}>取消</Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                保存记录
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : executions.length === 0 ? (
        <div className="text-center py-20 bg-muted/20 rounded-lg border-2 border-dashed">
          <p className="text-muted-foreground">暂无执行跟踪记录</p>
        </div>
      ) : (
        <div className="relative border-l-2 border-muted ml-3 pl-6 space-y-8">
          {executions.map((ex) => (
            <div key={ex.id} className="relative">
              <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-primary border-4 border-background" />
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-lg">{ex.execution_date}</span>
                    {getStatusBadge(ex.status)}
                  </div>
                  <div className="bg-card border rounded-lg p-4 shadow-sm max-w-2xl">
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">{ex.content}</p>
                    {ex.proof_files && ex.proof_files.length > 0 && (
                      <div className="mt-4 pt-4 border-t flex flex-wrap gap-2">
                        {ex.proof_files.map((file, i) => (
                          <a 
                            key={i} 
                            href={file.url} 
                            target="_blank" 
                            rel="noreferrer"
                            className="flex items-center gap-1.5 text-[10px] bg-primary/5 hover:bg-primary/10 text-primary px-2 py-1 rounded transition-colors"
                          >
                            <FileText className="h-3 w-3" />
                            {file.name}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(ex)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(ex.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
