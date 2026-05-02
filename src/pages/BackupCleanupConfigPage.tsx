import React, { useState, useEffect } from 'react';
import { 
  getSystemConfig, 
  updateSystemConfig, 
  triggerBackupCleanup 
} from '@/db/api';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { toast } from 'sonner';
import { 
  ShieldCheck, 
  Calendar, 
  Clock, 
  Database, 
  Loader2, 
  Trash2,
  AlertCircle
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function BackupCleanupConfigPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [triggering, setTriggering] = useState(false);
  const [settings, setSettings] = useState({
    enabled: false,
    retention_days: 180,
    execution_time: "02:00",
    frequency: "daily",
    backup_bucket: "backups"
  });

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        setLoading(true);
        const config = await getSystemConfig('backup_cleanup_settings');
        if (config && config.value) {
          setSettings(config.value);
        }
      } catch (error) {
        console.error('Fetch config error:', error);
        toast.error('加载配置失败');
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, []);

  const handleSave = async () => {
    try {
      setSaving(true);
      if (settings.retention_days < 1) {
        toast.error('保留天数必须大于等于1');
        return;
      }
      const res = await updateSystemConfig('backup_cleanup_settings', settings);
      if (res.success) {
        toast.success('配置已保存');
      } else {
        toast.error(`保存失败: ${res.error}`);
      }
    } catch (error) {
      console.error('Save config error:', error);
      toast.error('保存过程中发生错误');
    } finally {
      setSaving(false);
    }
  };

  const handleTriggerNow = async () => {
    if (!confirm('确定要立即执行清理任务吗？超过保留天数的备份文件将被永久删除。')) return;

    try {
      setTriggering(true);
      const res = await triggerBackupCleanup(true);
      if (res.success) {
        toast.success(res.data.message || '清理任务执行成功');
      } else {
        toast.error(`执行失败: ${res.error}`);
      }
    } catch (error) {
      console.error('Trigger cleanup error:', error);
      toast.error('触发清理失败');
    } finally {
      setTriggering(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">加载配置中...</span>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">备份文件自动清理配置</h1>
        <p className="text-muted-foreground">管理全系统备份文件的自动保留策略，节省服务器存储空间。</p>
      </div>

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>安全提示</AlertTitle>
        <AlertDescription>
          启用自动清理后，系统将按照设定的频率永久删除过期的备份文件（包含云端存储中的物理文件）。请谨慎配置保留天数。
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              策略开关
            </CardTitle>
            <CardDescription>开启或关闭自动清理计划任务</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/30">
              <div className="space-y-0.5">
                <Label className="text-base">启用自动清理</Label>
                <p className="text-sm text-muted-foreground">
                  开启后系统将按计划执行过期文件扫描
                </p>
              </div>
              <Switch 
                checked={settings.enabled} 
                onCheckedChange={(val) => setSettings({...settings, enabled: val})} 
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="retention_days">保留天数</Label>
              <div className="flex items-center gap-2">
                <Input 
                  id="retention_days" 
                  type="number" 
                  min="1"
                  value={settings.retention_days} 
                  onChange={(e) => setSettings({...settings, retention_days: parseInt(e.target.value) || 180})}
                  className="max-w-[120px]"
                />
                <span className="text-muted-foreground text-sm">天</span>
              </div>
              <p className="text-xs text-muted-foreground">超过此天数的备份将被删除（基于备份时间）。</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              执行计划
            </CardTitle>
            <CardDescription>配置任务执行的时间和频率</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>执行频率</Label>
              <Select 
                value={settings.frequency} 
                onValueChange={(val) => setSettings({...settings, frequency: val})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择执行频率" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">每天</SelectItem>
                  <SelectItem value="weekly">每周</SelectItem>
                  <SelectItem value="monthly">每月</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="execution_time">执行时间</Label>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <Input 
                  id="execution_time" 
                  type="time" 
                  value={settings.execution_time} 
                  onChange={(e) => setSettings({...settings, execution_time: e.target.value})}
                  className="max-w-[150px]"
                />
              </div>
              <p className="text-xs text-muted-foreground">建议在业务低峰期（如凌晨）执行。</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5 text-primary" />
            手动操作
          </CardTitle>
          <CardDescription>保存配置或立即手动触发一次清理任务</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col md:flex-row gap-4">
          <Button 
            onClick={handleSave} 
            disabled={saving}
            className="flex-1"
          >
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            保存配置
          </Button>
          <Button 
            variant="outline" 
            onClick={handleTriggerNow} 
            disabled={triggering}
            className="flex-1 text-destructive hover:bg-destructive/10"
          >
            {triggering ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
            立即执行清理任务
          </Button>
        </CardContent>
      </Card>

      <div className="p-4 border rounded-lg bg-primary/5 text-sm">
        <h4 className="font-semibold mb-2">执行历史与日志</h4>
        <p className="text-muted-foreground mb-4">
          所有的自动清理操作都会被记录在「操作日志」中。您可以前往系统管理的「操作日志」页面，筛选操作类型为「自动清理备份」的记录来查看详情。
        </p>
        <Button variant="link" className="p-0 h-auto" onClick={() => window.location.href = '/system/logs'}>
          前往操作日志 {"->"}
        </Button>
      </div>
    </div>
  );
}
