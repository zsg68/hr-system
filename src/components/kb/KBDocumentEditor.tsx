import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { KBDocument, KBCategory, KBDocumentType, KBDocumentStatus } from '@/types/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Save, X, Eye, Code, Paperclip, Upload } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { uploadKBFile } from '@/db/api';
import { toast } from 'sonner';

interface KBDocumentEditorProps {
  initialData?: Partial<KBDocument>;
  categories: KBCategory[];
  onSave: (data: Partial<KBDocument>) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

const KBDocumentEditor: React.FC<KBDocumentEditorProps> = ({
  initialData,
  categories,
  onSave,
  onCancel,
  isSubmitting = false,
}) => {
  const [formData, setFormData] = useState<Partial<KBDocument>>({
    title: initialData?.title || '',
    category_id: initialData?.category_id || undefined,
    doc_type: initialData?.doc_type || 'rich-text',
    content: initialData?.content || '',
    status: initialData?.status || '草稿',
    tags: initialData?.tags || [],
    keywords: initialData?.keywords || '',
    ...initialData
  });

  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error('文件大小不能超过 10MB');
      return;
    }

    setUploading(true);
    try {
      const { url } = await uploadKBFile(file);
      if (formData.doc_type === 'attachment') {
        setFormData(prev => ({ ...prev, content: url }));
      } else {
        setFormData(prev => ({ 
          ...prev, 
          content: `${prev.content}\n\n[附件: ${file.name}](${url})` 
        }));
      }
      toast.success('上传成功');
    } catch (error) {
      console.error(error);
      toast.error('上传失败');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-none shadow-none bg-transparent">
        <CardHeader className="px-0 pt-0">
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl font-bold">
              {initialData?.id ? '编辑文档' : '创建新文档'}
            </CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onCancel} disabled={isSubmitting}>
                <X className="w-4 h-4 mr-2" /> 取消
              </Button>
              <Button onClick={() => onSave(formData)} disabled={isSubmitting}>
                <Save className="w-4 h-4 mr-2" /> {isSubmitting ? '保存中...' : '保存文档'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-0">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">标题</Label>
                <Input 
                  id="title" 
                  placeholder="输入文档标题..." 
                  value={formData.title}
                  onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label>正文内容</Label>
                <Tabs defaultValue="edit" className="w-full">
                  <TabsList className="grid w-full grid-cols-2 mb-2">
                    <TabsTrigger value="edit"><Code className="w-4 h-4 mr-2" /> 编辑</TabsTrigger>
                    <TabsTrigger value="preview"><Eye className="w-4 h-4 mr-2" /> 预览</TabsTrigger>
                  </TabsList>
                  <TabsContent value="edit" className="mt-0">
                    <Textarea 
                      placeholder="使用 Markdown 编写您的内容..." 
                      className="min-h-[500px] font-mono leading-relaxed"
                      value={formData.content}
                      onChange={e => setFormData(prev => ({ ...prev, content: e.target.value }))}
                    />
                  </TabsContent>
                  <TabsContent value="preview" className="mt-0 p-4 border rounded-md bg-white min-h-[500px] prose prose-slate max-w-none overflow-auto">
                    {formData.content ? (
                      <ReactMarkdown>{formData.content}</ReactMarkdown>
                    ) : (
                      <p className="text-muted-foreground italic">预览区域为空</p>
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">发布设置</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>所属分类</Label>
                    <Select 
                      value={formData.category_id || "none"}
                      onValueChange={v => setFormData(prev => ({ ...prev, category_id: v === "none" ? null : v }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="选择分类" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">无分类</SelectItem>
                        {categories.map(c => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>文档类型</Label>
                    <Select 
                      value={formData.doc_type}
                      onValueChange={v => setFormData(prev => ({ ...prev, doc_type: v as KBDocumentType }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="选择类型" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="rich-text">富文本</SelectItem>
                        <SelectItem value="markdown">Markdown</SelectItem>
                        <SelectItem value="attachment">文件附件</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>发布状态</Label>
                    <Select 
                      value={formData.status}
                      onValueChange={v => setFormData(prev => ({ ...prev, status: v as KBDocumentStatus }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="选择状态" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="草稿">草稿</SelectItem>
                        <SelectItem value="待审核">待审核</SelectItem>
                        <SelectItem value="已发布">已发布</SelectItem>
                        <SelectItem value="已归档">已归档</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>关键词 (逗号分隔)</Label>
                    <Input 
                      placeholder="关键词1, 关键词2..." 
                      value={formData.keywords}
                      onChange={e => setFormData(prev => ({ ...prev, keywords: e.target.value }))}
                    />
                  </div>

                  <div className="space-y-2 pt-2">
                    <Label>附件上传</Label>
                    <div className="flex items-center gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="w-full relative overflow-hidden"
                        disabled={uploading}
                        asChild
                      >
                        <label className="cursor-pointer">
                          {uploading ? '上传中...' : <><Upload className="w-4 h-4 mr-2" /> 上传附件</>}
                          <input 
                            type="file" 
                            className="absolute inset-0 opacity-0 hidden" 
                            onChange={handleFileChange}
                          />
                        </label>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {formData.doc_type === 'attachment' && formData.content && (
                <Card className="bg-primary/5 border-primary/20">
                  <CardContent className="p-4 flex items-center gap-3">
                    <Paperclip className="w-8 h-8 text-primary" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">当前附件</p>
                      <p className="text-xs text-muted-foreground truncate">{formData.content}</p>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => setFormData(prev => ({ ...prev, content: '' }))}
                    >
                      清除
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default KBDocumentEditor;
