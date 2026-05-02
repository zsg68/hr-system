import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Plus, Trash2, Edit, Download, Check, X, FileText, AlertCircle, HelpCircle } from 'lucide-react';
import { toast } from 'sonner';
import { templateAPI } from '@/db/api';
import { ExportTemplate, TemplateType } from '@/types/types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const STANDARD_FIELDS = [
  { label: '姓名', value: 'name' },
  { label: '性别', value: 'gender' },
  { label: '出生年月', value: 'birth_date' },
  { label: '民族', value: 'ethnicity' },
  { label: '籍贯', value: 'native_place' },
  { label: '身份证号', value: 'id_card' },
  { label: '政治面貌', value: 'political_status' },
  { label: '联系电话', value: 'mobile_phone' },
  { label: '入党时间', value: 'party_join_date' },
  { label: '参加工作时间', value: 'work_start_date' },
  { label: '现任职务', value: 'current_position' },
  { label: '所在单位', value: 'company_name' },
  { label: '所在部门', value: 'department' },
  { label: '现任职级', value: 'current_level' },
  { label: '全日制教育', value: 'ft_edu' },
  { label: '全日制毕业院校', value: 'ft_school' },
  { label: '在职教育', value: 'pt_edu' },
  { label: '在职毕业院校', value: 'pt_school' },
  { label: '简历', value: 'resume' },
  { label: '奖惩情况', value: 'rewards' },
  { label: '年度考核', value: 'assessment' },
  { label: '人员状态', value: 'person_status' },
  { label: '户籍地址', value: 'household_address' },
  { label: '居住地址', value: 'residence_address' },
  { label: '证书类别', value: 'certificate_category' },
  { label: '证书名称', value: 'certificate_name' },
];

export default function TemplateManagementPage() {
  const [templates, setTemplates] = useState<ExportTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isHelpDialogOpen, setIsHelpDialogOpen] = useState(false);
  const [currentTemplate, setCurrentTemplate] = useState<Partial<ExportTemplate> | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [mappings, setMappings] = useState<Record<string, string>>({});
  const [newPlaceholder, setNewPlaceholder] = useState('');

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const data = await templateAPI.getTemplates();
      setTemplates(data);
    } catch (error) {
      toast.error('加载模板失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  const handleCreate = () => {
    setCurrentTemplate({
      name: '',
      description: '',
      template_type: 'OTHER',
      is_active: true,
    });
    setFile(null);
    setMappings({});
    setIsDialogOpen(true);
  };

  const handleEdit = (template: ExportTemplate) => {
    setCurrentTemplate(template);
    setFile(null);
    setMappings(template.field_mappings || {});
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除该模板吗？')) return;
    try {
      await templateAPI.deleteTemplate(id);
      toast.success('删除成功');
      loadTemplates();
    } catch (error: any) {
      console.error('Delete template error:', error);
      toast.error(`删除失败: ${error.message || '未知错误'}`);
    }
  };

  const handleSave = async () => {
    if (!currentTemplate?.name) return toast.error('请输入模板名称');
    
    setLoading(true);
    try {
      let filePath = currentTemplate.file_path || '';
      if (file) {
        toast.info('正在上传模板文件...');
        filePath = await templateAPI.uploadTemplateFile(file);
      }

      if (!filePath) {
        toast.error('请上传模板文件');
        setLoading(false);
        return;
      }

      if (Object.keys(mappings).length === 0) {
        toast.warning('您尚未定义任何字段映射，导出时可能无法填充数据');
      }

      await templateAPI.upsertTemplate({
        id: currentTemplate.id,
        name: currentTemplate.name,
        description: currentTemplate.description || '',
        template_type: currentTemplate.template_type as TemplateType,
        file_path: filePath,
        field_mappings: mappings,
        is_active: currentTemplate.is_active,
      });

      toast.success('模板保存成功');
      setIsDialogOpen(false);
      loadTemplates();
    } catch (error: any) {
      console.error(error);
      const errorMessage = error.message || '未知错误';
      if (errorMessage.includes('row-level security')) {
        toast.error('权限不足：您的账号可能不具备管理模板的权限');
      } else {
        toast.error(`保存失败: ${errorMessage}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const addMapping = () => {
    if (!newPlaceholder) return toast.error('请输入 Word 中的占位符名称');
    const cleanPlaceholder = newPlaceholder.trim().replace(/[{}]/g, '');
    if (!cleanPlaceholder) return toast.error('无效的占位符');
    if (mappings[cleanPlaceholder]) {
      toast.warning('占位符已存在');
      return;
    }
    setMappings({ ...mappings, [cleanPlaceholder]: 'name' });
    setNewPlaceholder('');
    toast.success('已添加映射，请在下方选择系统字段');
  };

  const removeMapping = (key: string) => {
    const newMappings = { ...mappings };
    delete newMappings[key];
    setMappings(newMappings);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">导出模板管理</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setIsHelpDialogOpen(true)}>
            <HelpCircle className="mr-2 h-4 w-4" />
            使用说明
          </Button>
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            新增模板
          </Button>
        </div>
      </div>

      {templates.length === 0 && !loading ? (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>提示</AlertTitle>
          <AlertDescription>
            暂无自定义模板。系统将使用预定义的标准模板进行导出。
          </AlertDescription>
        </Alert>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((template) => (
            <Card key={template.id} className={template.is_active ? '' : 'opacity-60'}>
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <CardTitle className="text-lg">{template.name}</CardTitle>
                    <CardDescription className="line-clamp-2">{template.description || '无描述'}</CardDescription>
                  </div>
                  <Badge variant={template.template_type === 'CADRE' ? 'default' : 'secondary'}>
                    {template.template_type === 'CADRE' ? '干部表' : '其他'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex justify-between items-center text-sm text-muted-foreground mb-4">
                  <span>映射字段: {Object.keys(template.field_mappings || {}).length} 个</span>
                  <span>{new Date(template.updated_at).toLocaleDateString()}</span>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => handleEdit(template)}>
                    <Edit className="mr-2 h-4 w-4" />
                    编辑
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => window.open(template.file_path)}>
                    <Download className="mr-2 h-4 w-4" />
                    下载
                  </Button>
                  <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(template.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{currentTemplate?.id ? '编辑模板' : '新增模板'}</DialogTitle>
            <DialogDescription>
              上传 Word 模板并在下方定义占位符与系统字段的映射关系。
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-6 py-4">
              <div className="grid gap-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>模板名称</Label>
                    <Input 
                      value={currentTemplate?.name || ''} 
                      onChange={(e) => setCurrentTemplate({ ...currentTemplate, name: e.target.value })}
                      placeholder="如：自定义干部任免表"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>模板类型</Label>
                    <Select 
                      value={currentTemplate?.template_type} 
                      onValueChange={(v) => setCurrentTemplate({ ...currentTemplate, template_type: v as any })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CADRE">干部任免审批表</SelectItem>
                        <SelectItem value="BASIC">基本情况登记表</SelectItem>
                        <SelectItem value="OTHER">其他模板</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>描述</Label>
                  <Input 
                    value={currentTemplate?.description || ''} 
                    onChange={(e) => setCurrentTemplate({ ...currentTemplate, description: e.target.value })}
                    placeholder="简要说明模板用途"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Word 模板文件 (.docx)</Label>
                  <div className="flex items-center gap-4">
                    <Input 
                      type="file" 
                      accept=".docx"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      className="flex-1"
                    />
                    {currentTemplate?.file_path && !file && (
                      <Badge variant="outline" className="h-10">已存在模板</Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      字段映射定义
                    </h3>
                  </div>
                  <div className="flex gap-2 items-end">
                    <div className="flex-1 space-y-1">
                      <Label className="text-xs text-muted-foreground">Word 占位符 (如: {`{name}`})</Label>
                      <Input 
                        placeholder="例如: name" 
                        value={newPlaceholder}
                        onChange={(e) => setNewPlaceholder(e.target.value.replace(/[{}]/g, ''))}
                      />
                    </div>
                    <Button onClick={addMapping}>添加映射</Button>
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    提示：在 Word 模板中使用 {`{占位符}`} 进行标记，此处填入不带花括号的占位符。
                  </p>
                </div>

                <div className="rounded-md border bg-muted/30">
                  <div className="grid grid-cols-2 border-b p-2 font-medium bg-muted">
                    <div>模板占位符 {'{...}'}</div>
                    <div>对应系统字段</div>
                  </div>
                  <div className="divide-y max-h-60 overflow-y-auto">
                    {Object.keys(mappings).length === 0 && (
                      <div className="p-4 text-center text-sm text-muted-foreground">
                        尚未定义映射关系。
                      </div>
                    )}
                    {Object.entries(mappings).map(([key, value]) => (
                      <div key={key} className="grid grid-cols-2 p-2 items-center gap-2">
                        <div className="font-mono text-sm">{key}</div>
                        <div className="flex gap-2 items-center">
                          <Select 
                            value={value} 
                            onValueChange={(v) => setMappings({ ...mappings, [key]: v })}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {STANDARD_FIELDS.map(f => (
                                <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeMapping(key)}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </ScrollArea>

          <DialogFooter className="pt-4 border-t">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>取消</Button>
            <Button onClick={handleSave} disabled={loading}>
              <Check className="mr-2 h-4 w-4" />
              保存模板
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isHelpDialogOpen} onOpenChange={setIsHelpDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-primary" />
              模板管理使用说明
            </DialogTitle>
            <DialogDescription>
              了解如何上传 Word 模板并配置字段映射，以便在人事档案中进行批量或单人导出。
            </DialogDescription>
          </DialogHeader>
          <Tabs defaultValue="guide" className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="guide">操作指南</TabsTrigger>
              <TabsTrigger value="fields">占位符对照表</TabsTrigger>
            </TabsList>
            
            <TabsContent value="guide" className="flex-1 mt-0 min-h-0 overflow-hidden">
              <ScrollArea className="h-full pr-4">
                <div className="space-y-6 py-4 text-sm leading-relaxed">
                  <section className="space-y-3">
                    <h3 className="text-base font-bold text-primary flex items-center gap-2">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">1</span>
                      第一步：准备 Word 模板文件
                    </h3>
                    <div className="pl-8 space-y-2 text-muted-foreground">
                      <p>1. 在您的电脑上打开 Word，编写好表格样式。</p>
                      <p>2. 在需要填充数据的地方输入<span className="font-bold text-foreground">占位符</span>。建议使用简单的英文单词或拼音，并用花括号包裹，例如：<code className="bg-muted px-1 rounded">{`{name}`}</code>、<code className="bg-muted px-1 rounded">{`{gender}`}</code>、<code className="bg-muted px-1 rounded">{`{id_card}`}</code>。</p>
                      <p>3. 保存并关闭文件（确保文件格式为 <code className="bg-muted px-1 rounded">.docx</code>）。</p>
                    </div>
                  </section>

                  <section className="space-y-3">
                    <h3 className="text-base font-bold text-primary flex items-center gap-2">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">2</span>
                      第二步：进入模板管理页面
                    </h3>
                    <div className="pl-8 space-y-2 text-muted-foreground">
                      <p>1. 在系统左侧导航栏点击<span className="font-bold text-foreground">“模板管理”</span>图标。</p>
                      <p>2. 点击页面右上角的<span className="font-bold text-foreground">“新增模板”</span>按钮，弹出编辑对话框。</p>
                    </div>
                  </section>

                  <section className="space-y-3">
                    <h3 className="text-base font-bold text-primary flex items-center gap-2">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">3</span>
                      第三步：填写基础信息并上传
                    </h3>
                    <div className="pl-8 space-y-2 text-muted-foreground">
                      <p>1. <span className="font-bold text-foreground">模板名称</span>：输入易于识别的名字，如“集团中层干部信息登记表”。</p>
                      <p>2. <span className="font-bold text-foreground">模板类型</span>：根据用途选择（如：干部任免审批表、基本情况登记表或其他）。</p>
                      <p>3. <span className="font-bold text-foreground">描述</span>：选填，记录模板的用途或版本。</p>
                      <p>4. <span className="font-bold text-foreground">上传文件</span>：点击文件选择框，选中您刚才准备好的 <code className="bg-muted px-1 rounded">.docx</code> 文件。</p>
                    </div>
                  </section>

                  <section className="space-y-3">
                    <h3 className="text-base font-bold text-primary flex items-center gap-2">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">4</span>
                      第四步：设置字段映射（核心步骤）
                    </h3>
                    <div className="pl-8 space-y-2 text-muted-foreground">
                      <p>这一步是告诉系统，Word 里的哪个占位符对应人事档案里的哪个数据项。</p>
                      <p>1. 在“字段映射定义”区域的输入框中，输入您在 Word 中定义的占位符名称（<span className="font-bold text-destructive underline">注意：不要带花括号</span>）。例如，如果您 Word 里写的是 <code className="bg-muted px-1 rounded">{`{name}`}</code>，这里只填 <code className="bg-muted px-1 rounded">name</code>。</p>
                      <p>2. 点击<span className="font-bold text-foreground">“添加映射”</span>按钮。</p>
                      <p>3. 在下方生成的映射列表中，点击右侧的下拉菜单，选择对应的系统字段（如“姓名”）。</p>
                      <p>4. 重复以上步骤，直到所有 Word 中的占位符都与系统字段关联上。</p>
                    </div>
                  </section>

                  <section className="space-y-3">
                    <h3 className="text-base font-bold text-primary flex items-center gap-2">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">5</span>
                      第五步：保存并测试
                    </h3>
                    <div className="pl-8 space-y-2 text-muted-foreground">
                      <p>1. 点击对话框右下角的<span className="font-bold text-foreground">“保存模板”</span>。</p>
                      <p>2. 保存成功后，回到<span className="font-bold text-foreground">“人事档案”</span>列表。</p>
                      <p>3. 勾选一名人员，点击<span className="font-bold text-foreground">“批量导出”</span>，或者进入该人员的<span className="font-bold text-foreground">“详情页”</span>。</p>
                      <p>4. 在导出选项中，您就能看到刚才新增的模板名称了。点击它，系统就会自动将该人员的信息填入您的 Word 模板并下载。</p>
                    </div>
                  </section>

                  <div className="mt-8 p-4 bg-muted rounded-lg border">
                    <h4 className="font-bold mb-2 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-amber-500" />
                      💡 小贴士
                    </h4>
                    <ul className="list-disc pl-5 space-y-1 text-xs text-muted-foreground">
                      <li><span className="font-bold">占位符一致性</span>：Word 里的占位符必须和映射定义里的名称完全一致。</li>
                      <li><span className="font-bold">激活状态</span>：确保模板列表中的模板是开启状态（默认开启），关闭后在导出菜单中将不再显示。</li>
                      <li><span className="font-bold">复杂数据</span>：目前支持基础信息字段映射。如果需要关联复杂的子表数据（如教育经历列表），通常建议使用系统内置的“干部任免审批表”标准模板。</li>
                    </ul>
                  </div>
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="fields" className="flex-1 mt-0 min-h-0 overflow-hidden">
              <ScrollArea className="h-full pr-4">
                <div className="py-4 space-y-4">
                  <div className="p-4 bg-primary/5 rounded-lg border border-primary/10">
                    <h3 className="text-base font-bold text-primary flex items-center gap-2 mb-3">
                      <FileText className="h-5 w-5" />
                      常用占位符对照表
                    </h3>
                    <p className="text-xs text-muted-foreground mb-4">
                      提示：您可以直接在 Word 中复制下方的占位符（带花括号部分），系统会自动识别并填充对应数据。
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {STANDARD_FIELDS.map(field => (
                        <div key={field.value} className="flex flex-col p-2 border rounded bg-card hover:border-primary/50 transition-colors">
                          <code className="text-[10px] text-primary font-mono mb-1">{`{${field.value}}`}</code>
                          <span className="text-xs font-medium">{field.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
          <DialogFooter className="mt-4 border-t pt-4">
            <Button onClick={() => setIsHelpDialogOpen(false)}>我明白了</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
