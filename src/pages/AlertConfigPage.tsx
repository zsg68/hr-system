import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Settings, 
  ChevronLeft, 
  Save, 
  RefreshCcw, 
  Bell, 
  Clock, 
  Plus,
  Trash2,
  AlertTriangle,
  Database,
  Info,
  Edit2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogTrigger,
  DialogDescription
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { 
  getRetirementConfig, 
  updateRetirementConfig, 
  getAlertRules, 
  upsertAlertRule, 
  deleteAlertRule 
} from '@/db/api';
import type { RetirementConfig } from '@/types/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';

export default function AlertConfigPage() {
  const navigate = useNavigate();
  const [retConfig, setRetConfig] = useState<RetirementConfig | null>(null);
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [isRuleDialogOpen, setIsRuleDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<any>(null);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);
      const [configData, rulesData] = await Promise.all([
        getRetirementConfig(),
        getAlertRules()
      ]);
      if (configData) setRetConfig(configData);
      setRules(rulesData || []);
    } catch (error) {
      toast.error('加载配置失败');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveRetConfig() {
    if (!retConfig) return;

    if (retConfig.level1_threshold >= retConfig.level2_threshold || retConfig.level2_threshold >= retConfig.level3_threshold) {
      toast.error('退休预警阈值必须满足：一级 < 二级 < 三级');
      return;
    }

    setSaving(true);
    try {
      await updateRetirementConfig(retConfig);
      toast.success('保存基础配置成功');
    } catch (err: any) {
      toast.error('保存失败: ' + err.message);
    } finally {
      setSaving(false);
    }
  }

  const handleEditRule = (rule: any) => {
    setEditingRule({ ...rule });
    setIsRuleDialogOpen(true);
  };

  const handleAddRule = () => {
    setEditingRule({
      category: '自定义',
      name: '',
      trigger_condition: '',
      prompt_template: '',
      is_enabled: true,
      is_builtin: false,
      config_json: {}
    });
    setIsRuleDialogOpen(true);
  };

  const handleSaveRule = async () => {
    if (!editingRule.name || !editingRule.category) {
      toast.error('请填写必要信息');
      return;
    }
    try {
      await upsertAlertRule(editingRule);
      toast.success('保存规则成功');
      setIsRuleDialogOpen(false);
      fetchData();
    } catch (error: any) {
      toast.error('保存规则失败: ' + error.message);
    }
  };

  const handleDeleteRule = async (id: string) => {
    if (!confirm('确定要删除此规则吗？')) return;
    try {
      await deleteAlertRule(id);
      toast.success('删除成功');
      fetchData();
    } catch (error: any) {
      toast.error('删除失败: ' + error.message);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-[50vh]">
      <RefreshCcw className="h-8 w-8 animate-spin text-primary" />
    </div>
  );

  return (
    <div className="container mx-auto py-6 max-w-4xl space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/retirement/alerts')}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">预警中心配置</h1>
          <p className="text-muted-foreground text-sm">统一管理系统预警规则与触发逻辑</p>
        </div>
      </div>

      <Tabs defaultValue="rules" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="rules">预警规则引擎</TabsTrigger>
          <TabsTrigger value="basic">退休预警参数</TabsTrigger>
        </TabsList>

        <TabsContent value="rules" className="space-y-6 mt-6">
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Database className="h-5 w-5 text-primary" />
                SQL 规则配置
              </h2>
              <p className="text-sm text-muted-foreground">基于 SQL 条件配置动态预警触发逻辑</p>
            </div>
            <Button onClick={handleAddRule} size="sm">
              <Plus className="h-4 w-4 mr-2" />
              新增规则
            </Button>
          </div>

          <div className="grid gap-4">
            {rules.map((rule) => (
              <Card key={rule.id} className={rule.is_enabled ? '' : 'opacity-60 bg-muted/20'}>
                <CardHeader className="py-4 px-6 flex flex-row items-center justify-between space-y-0">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={rule.is_builtin ? "secondary" : "outline"} className="text-[10px] h-5">
                        {rule.is_builtin ? '内置' : '自定义'}
                      </Badge>
                      <CardTitle className="text-base">{rule.name}</CardTitle>
                      {rule.is_enabled ? (
                        <Badge variant="default" className="bg-emerald-500 text-[10px] h-5">启用中</Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px] h-5">已禁用</Badge>
                      )}
                    </div>
                    <CardDescription className="text-xs">分类: {rule.category}</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" onClick={() => handleEditRule(rule)}>
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    {!rule.is_builtin && (
                      <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDeleteRule(rule.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="py-2 px-6 pb-4">
                  <div className="space-y-2">
                    <div className="bg-muted/50 p-2 rounded text-[11px] font-mono whitespace-pre-wrap border">
                      <span className="text-blue-500">TRIGGER_CONDITION:</span> {rule.trigger_condition || '未配置条件'}
                    </div>
                    <div className="flex items-start gap-2 text-xs text-muted-foreground">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <span>提示模板: {rule.prompt_template || '未配置提示'}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="basic" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary" />
                退休预警分级阈值
              </CardTitle>
              <CardDescription>设置各级退休预警触发的剩余天数</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-red-500" />
                    一级预警 (天)
                  </Label>
                  <Input 
                    type="number" 
                    value={retConfig?.level1_threshold} 
                    onChange={e => setRetConfig(prev => prev ? {...prev, level1_threshold: parseInt(e.target.value)} : null)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-amber-500" />
                    二级预警 (天)
                  </Label>
                  <Input 
                    type="number" 
                    value={retConfig?.level2_threshold} 
                    onChange={e => setRetConfig(prev => prev ? {...prev, level2_threshold: parseInt(e.target.value)} : null)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-blue-500" />
                    三级预警 (天)
                  </Label>
                  <Input 
                    type="number" 
                    value={retConfig?.level3_threshold} 
                    onChange={e => setRetConfig(prev => prev ? {...prev, level3_threshold: parseInt(e.target.value)} : null)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                全局扫描机制
              </CardTitle>
              <CardDescription>配置后台预警检测任务的执行参数</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>启用自动后台扫描</Label>
                  <p className="text-xs text-muted-foreground italic">开启后系统将按照设定的频率自动重新计算预警状态</p>
                </div>
                <Switch 
                  checked={retConfig?.is_auto_scan_enabled} 
                  onCheckedChange={checked => setRetConfig(prev => prev ? {...prev, is_auto_scan_enabled: checked} : null)}
                />
              </div>

              <div className="space-y-2">
                <Label>执行频率</Label>
                <Select 
                  value={retConfig?.scan_frequency} 
                  onValueChange={val => setRetConfig(prev => prev ? {...prev, scan_frequency: val} : null)}
                  disabled={!retConfig?.is_auto_scan_enabled}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择频率" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">每日 (00:00 执行)</SelectItem>
                    <SelectItem value="weekly">每周 (周一 00:00 执行)</SelectItem>
                    <SelectItem value="monthly">每月 (1号 00:00 执行)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={fetchData}>取消</Button>
            <Button onClick={handleSaveRetConfig} disabled={saving}>
              {saving && <RefreshCcw className="h-4 w-4 mr-2 animate-spin" />}
              保存分级参数
            </Button>
          </div>
        </TabsContent>
      </Tabs>

      {/* 规则编辑对话框 */}
      <Dialog open={isRuleDialogOpen} onOpenChange={setIsRuleDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingRule?.id ? '编辑预警规则' : '新增预警规则'}</DialogTitle>
            <DialogDescription>
              配置规则的触发条件及展示模板，支持 SQL 条件语法。
            </DialogDescription>
          </DialogHeader>
          {editingRule && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>规则名称</Label>
                  <Input 
                    placeholder="例如: 证书过期预警" 
                    value={editingRule.name} 
                    onChange={e => setEditingRule({...editingRule, name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>预警分类</Label>
                  <Select 
                    value={editingRule.category} 
                    onValueChange={val => setEditingRule({...editingRule, category: val})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="退休预警">退休预警</SelectItem>
                      <SelectItem value="合同到期">合同到期</SelectItem>
                      <SelectItem value="证书到期">证书到期</SelectItem>
                      <SelectItem value="任期预警">任期预警</SelectItem>
                      <SelectItem value="自定义">自定义</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  触发条件 (SQL WHERE 子句)
                  <div className="group relative">
                    <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                    <div className="absolute bottom-full left-0 mb-2 w-64 p-2 bg-popover border rounded shadow-lg hidden group-hover:block z-50 text-[10px] leading-relaxed">
                      请输入符合 PostgreSQL 语法的条件。例如：<br/>
                      <code className="text-primary">expiry_date {'<'} CURRENT_DATE + interval '30 days'</code>
                    </div>
                  </div>
                </Label>
                <Textarea 
                  placeholder="请输入 SQL 条件内容..." 
                  className="font-mono text-xs"
                  rows={4}
                  value={editingRule.trigger_condition} 
                  onChange={e => setEditingRule({...editingRule, trigger_condition: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <Label>预警提示模板</Label>
                <Input 
                  placeholder="例如: 员工 {name} 的证书将于 {date} 到期" 
                  value={editingRule.prompt_template} 
                  onChange={e => setEditingRule({...editingRule, prompt_template: e.target.value})}
                />
              </div>

              <div className="flex items-center justify-between p-2 bg-muted/30 rounded border">
                <div className="space-y-0.5">
                  <Label className="text-sm">启用该规则</Label>
                  <p className="text-[10px] text-muted-foreground">禁用后该规则将停止检测</p>
                </div>
                <Switch 
                  checked={editingRule.is_enabled} 
                  onCheckedChange={checked => setEditingRule({...editingRule, is_enabled: checked})}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRuleDialogOpen(false)}>取消</Button>
            <Button onClick={handleSaveRule}>保存规则</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
