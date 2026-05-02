import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Edit, Save, Loader2, HelpCircle } from 'lucide-react';
import { toast } from 'sonner';
import { getLeaveConfigs, updateLeaveConfig } from '@/db/api';
import type { LeaveConfig } from '@/types/types';

export default function LeaveConfigPage() {
  const [configs, setConfigs] = useState<LeaveConfig[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingConfig, setEditingConfig] = useState<LeaveConfig | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<LeaveConfig>>({});

  useEffect(() => {
    loadConfigs();
  }, []);

  const loadConfigs = async () => {
    setLoading(true);
    try {
      const data = await getLeaveConfigs();
      setConfigs(data);
    } catch (error) {
      toast.error('加载配置失败');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (config: LeaveConfig) => {
    setEditingConfig(config);
    setFormData(config);
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    if (!editingConfig) return;
    try {
      await updateLeaveConfig(editingConfig.id, formData);
      toast.success('更新成功');
      setIsDialogOpen(false);
      loadConfigs();
    } catch (error) {
      toast.error('保存失败');
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">假期基础配置</h1>
        <Button variant="outline" size="icon" onClick={() => setIsHelpOpen(true)} title="查看计算规则与案例">
          <HelpCircle className="h-5 w-5" />
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>假期类型管理</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>假期类型</TableHead>
                <TableHead>额度性质</TableHead>
                <TableHead>年度上限</TableHead>
                <TableHead>是否累计</TableHead>
                <TableHead>计算依据</TableHead>
                <TableHead>需证明材料</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {configs.map((config) => (
                <TableRow key={config.id}>
                  <TableCell className="font-medium">{config.name}</TableCell>
                  <TableCell>
                    {config.quota_type === 'annual_limit' ? '年度限额' : 
                     config.quota_type === 'once' ? '一次性' : 
                     config.quota_type === 'unlimited' ? '无上限' : '按需'}
                  </TableCell>
                  <TableCell>{config.annual_limit_text || (config.default_days > 0 ? `${config.default_days}天` : '—')}</TableCell>
                  <TableCell>{config.period_type_text || (config.is_cumulative ? '累计' : '不累计')}</TableCell>
                  <TableCell className="text-muted-foreground text-xs max-w-[200px] truncate" title={config.calculation_basis || config.formula}>
                    {config.calculation_basis || config.formula || '—'}
                  </TableCell>
                  <TableCell>{config.requires_attachment ? '是' : '否'}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(config)}>
                      <Edit className="h-4 w-4 mr-1" /> 编辑
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* 帮助说明对话框 */}
      <Dialog open={isHelpOpen} onOpenChange={setIsHelpOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>假期计算规则、公式与案例</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <section className="space-y-2">
              <h3 className="font-bold border-l-4 border-primary pl-2 text-lg">1. 年休假计算规则</h3>
              <p className="text-sm text-muted-foreground">根据国家规定及公司制度，年休假天数与累计工作年限挂钩：</p>
              <ul className="list-disc list-inside text-sm space-y-1 pl-4">
                <li>已满1年不满10年的，年休假 <span className="font-bold text-primary">5天</span></li>
                <li>已满10年不满20年的，年休假 <span className="font-bold text-primary">10天</span></li>
                <li>已满20年的，年休假 <span className="font-bold text-primary">15天</span></li>
              </ul>
              <div className="bg-muted p-3 rounded-md text-sm italic">
                <strong>案例：</strong> 张三累计工龄12年，则其2024年度可享受年假为10天。
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="font-bold border-l-4 border-primary pl-2 text-lg">2. 独生子女父母陪护假</h3>
              <p className="text-sm text-muted-foreground">独生子女员工在父母（年满60周岁）住院期间可申请：</p>
              <ul className="list-disc list-inside text-sm space-y-1 pl-4">
                <li>每年累计不超过 <span className="font-bold text-primary">5天</span></li>
                <li>需提供父母独生子女证及住院证明</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h3 className="font-bold border-l-4 border-primary pl-2 text-lg">3. 产假相关规则</h3>
              <p className="text-sm text-muted-foreground">实行基础天数+奖励天数制度：</p>
              <ul className="list-disc list-inside text-sm space-y-1 pl-4">
                <li>基础产假：<span className="font-bold">98天</span></li>
                <li>省/市延长假：<span className="font-bold">60天或90天</span>（依属地政策）</li>
                <li>难产/多胞胎：每多一胎增加15天，难产增加15天</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h3 className="font-bold border-l-4 border-primary pl-2 text-lg">4. 额度清算说明</h3>
              <p className="text-sm text-muted-foreground">
                假期额度一般按 <span className="font-bold">自然年</span>（1月1日至12月31日）进行清算，逾期未休假通常不累计至下一年度（除特殊批准外）。一次性假期（如婚假、产假）需在有效期内一次性或连续休完。
              </p>
            </section>
          </div>
          <DialogFooter>
            <Button onClick={() => setIsHelpOpen(false)}>知道了</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>编辑假期配置 - {editingConfig?.name}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            <div className="space-y-2 col-span-2">
              <Label>假期名称</Label>
              <Input value={formData.name || ''} onChange={(e) => setFormData({...formData, name: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>额度性质</Label>
              <Select 
                value={formData.quota_type} 
                onValueChange={(val: any) => setFormData({...formData, quota_type: val})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="annual_limit">年度限额</SelectItem>
                  <SelectItem value="once">一次性</SelectItem>
                  <SelectItem value="unlimited">无上限</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>年度上限（文本）</Label>
              <Input 
                value={formData.annual_limit_text || ''} 
                onChange={(e) => setFormData({...formData, annual_limit_text: e.target.value})}
                placeholder="如: 5/10/15天"
              />
            </div>
            <div className="space-y-2">
              <Label>是否累计/周期</Label>
              <Input 
                value={formData.period_type_text || ''} 
                onChange={(e) => setFormData({...formData, period_type_text: e.target.value})}
                placeholder="如: 按自然年"
              />
            </div>
            <div className="space-y-2">
              <Label>默认天数（数值）</Label>
              <Input 
                type="number" 
                value={formData.default_days || 0} 
                onChange={(e) => setFormData({...formData, default_days: Number(e.target.value)})}
              />
            </div>
            <div className="space-y-2 col-span-2">
              <Label>计算依据</Label>
              <Input 
                value={formData.calculation_basis || ''} 
                onChange={(e) => setFormData({...formData, calculation_basis: e.target.value})}
                placeholder="如: 累计工作年限"
              />
            </div>
            <div className="flex items-center space-x-2 col-span-2 pt-2">
              <Switch 
                checked={formData.requires_attachment} 
                onCheckedChange={(val) => setFormData({...formData, requires_attachment: val})} 
              />
              <Label>强制要求证明材料</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>取消</Button>
            <Button onClick={handleSave}>保存修改</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
