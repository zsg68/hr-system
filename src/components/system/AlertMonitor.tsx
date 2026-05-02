import React, { useState, useEffect } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, User, Info, CheckCircle, Eye } from 'lucide-react';
import { getPendingAlerts, handleAlertEvent } from '@/db/api';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

export function AlertMonitor() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState<any[]>([]);
  const [currentAlert, setCurrentAlert] = useState<any>(null);
  const [open, setOpen] = useState(false);

  const fetchAlerts = async () => {
    if (!profile) return;
    try {
      const pending = await getPendingAlerts();
      if (pending && pending.length > 0) {
        setAlerts(pending);
        if (!open) {
          setCurrentAlert(pending[0]);
          setOpen(true);
        }
      }
    } catch (error) {
      console.error('Failed to fetch pending alerts:', error);
    }
  };

  useEffect(() => {
    // 首次加载和之后每5分钟检查一次
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [profile]);

  const handleAction = async (status: 'handled' | 'ignored') => {
    if (!currentAlert || !profile) return;
    try {
      await handleAlertEvent(currentAlert.id, status, profile.id);
      toast.success(status === 'handled' ? '已标记为处理完成' : '已暂时忽略');
      
      // 处理完当前预警，检查是否有下一个
      const remaining = alerts.filter(a => a.id !== currentAlert.id);
      setAlerts(remaining);
      
      if (remaining.length > 0) {
        setCurrentAlert(remaining[0]);
      } else {
        setOpen(false);
        setCurrentAlert(null);
      }
    } catch (error) {
      toast.error('操作失败');
    }
  };

  const handleViewDetail = () => {
    setOpen(false);
    navigate('/alert-center');
  };

  if (!currentAlert) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-2 text-destructive mb-2">
            <AlertTriangle className="h-6 w-6" />
            <DialogTitle className="text-xl">系统预警提醒</DialogTitle>
          </div>
          <DialogDescription>
            监测到关键职务或任期规则触发，请及时核查处理。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="p-4 bg-muted/50 rounded-lg border border-destructive/20 space-y-3">
            <div className="flex items-center justify-between">
              <Badge variant="destructive" className="px-2 py-1">
                {currentAlert.rule_name}
              </Badge>
              <span className="text-xs text-muted-foreground">
                触发时间: {new Date(currentAlert.triggered_at).toLocaleString()}
              </span>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="p-2 bg-background rounded-full">
                <User className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="font-bold text-lg">{currentAlert.person_name}</p>
                <p className="text-sm text-muted-foreground">{currentAlert.message}</p>
              </div>
            </div>

            {currentAlert.details && (
              <div className="mt-2 text-xs grid grid-cols-2 gap-2 bg-background/50 p-2 rounded">
                {currentAlert.alert_type === 'excessive_parttime' && (
                  <>
                    <div>兼任总数: <span className="font-medium">{currentAlert.details.parttime_count}</span></div>
                    <div>主职: <span className="font-medium">{currentAlert.details.current_position || '无'}</span></div>
                  </>
                )}
                {currentAlert.alert_type === 'tenure_limit' && (
                  <>
                    <div>任职年限: <span className="font-medium">{currentAlert.details.tenure_years} 年</span></div>
                    <div>起始日期: <span className="font-medium">{currentAlert.details.start_date}</span></div>
                  </>
                )}
                {currentAlert.alert_type === 'multiple_positions' && (
                  <>
                    <div>兼任总数: <span className="font-medium">{currentAlert.details.position_count}</span></div>
                    <div>主职: <span className="font-medium">{currentAlert.details.current_position || '无'}</span></div>
                  </>
                )}
                {(currentAlert.alert_type === 'director_tenure' || currentAlert.alert_type === 'mid_management_tenure') && (
                  <>
                    <div>任职年限: <span className="font-medium">{currentAlert.details.tenure_years} 年</span></div>
                    <div>职务: <span className="font-medium">{currentAlert.details.position}</span></div>
                  </>
                )}
                {currentAlert.alert_type === 'contract_two_terms' && (
                  <>
                    <div>签订次数: <span className="font-medium">{currentAlert.details.contract_signing_count} 次</span></div>
                    <div>到期日期: <span className="font-medium">{currentAlert.details.latest_contract_end_date}</span></div>
                  </>
                )}
              </div>
            )}
          </div>
          
          {alerts.length > 1 && (
            <p className="text-xs text-center text-muted-foreground">
              还有 {alerts.length - 1} 条其它预警待处理
            </p>
          )}
        </div>

        <DialogFooter className="flex sm:justify-between items-center">
          <Button variant="ghost" size="sm" onClick={handleViewDetail} className="gap-1">
            <Eye className="h-4 w-4" />
            查看全部
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => handleAction('ignored')} className="gap-1">
              <Info className="h-4 w-4" />
              暂时忽略
            </Button>
            <Button variant="default" size="sm" onClick={() => handleAction('handled')} className="gap-1">
              <CheckCircle className="h-4 w-4" />
              标记已处理
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
