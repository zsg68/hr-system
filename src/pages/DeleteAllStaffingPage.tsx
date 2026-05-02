import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { AlertTriangle, Loader2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { deleteAllStaffingData } from '@/db/api';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const CONFIRMATION_TEXT = '确认清空所有岗位编制';

export default function DeleteAllStaffingPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [confirmText, setConfirmText] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);

  // 权限检查
  const isAllowed = profile?.role === 'system_admin' || profile?.role === 'group_hr_admin';

  if (!isAllowed) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              权限不足
            </CardTitle>
            <CardDescription>
              您没有权限访问此页面。仅系统管理员和集团人事管理员可以执行此操作。
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button variant="outline" className="w-full" onClick={() => navigate('/staffing')}>
              返回组织架构
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  const handleDelete = async () => {
    if (confirmText !== CONFIRMATION_TEXT || !agreed) {
      toast.error('请完成所有确认步骤');
      return;
    }

    setLoading(true);
    try {
      if (!profile) throw new Error('用户信息未加载');
      await deleteAllStaffingData(profile);
      toast.success('所有岗位编制数据已成功清空');
      navigate('/staffing');
    } catch (error: any) {
      console.error('Delete all staffing error:', error);
      toast.error(`清空失败: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const isValid = confirmText === CONFIRMATION_TEXT && agreed;

  return (
    <div className="container max-w-2xl py-8">
      <Button 
        variant="ghost" 
        className="mb-6 gap-2" 
        onClick={() => navigate('/staffing')}
      >
        <ArrowLeft className="h-4 w-4" />
        返回组织架构
      </Button>

      <Card className="border-destructive">
        <CardHeader className="bg-destructive/5 border-b border-destructive/10">
          <CardTitle className="text-destructive flex items-center gap-2">
            <AlertTriangle className="h-6 w-6" />
            全量岗位编制清空
          </CardTitle>
          <CardDescription className="text-destructive font-medium">
            此操作将永久清空系统中所有的岗位编制数据（包括组织、部门、岗位关联及编制数），操作不可恢复，请谨慎使用。
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          <div className="space-y-3">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">将被删除的数据范围</h3>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm list-disc list-inside">
              <li>所有组织机构名称</li>
              <li>所有部门名称</li>
              <li>所有岗位名称</li>
              <li>所有计划编制数</li>
              <li>所有实际在岗人数记录</li>
              <li>所有岗位备注信息</li>
            </ul>
          </div>

          <div className="bg-muted/50 p-4 rounded-lg border text-sm space-y-2">
            <h3 className="font-semibold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              重要提示：
            </h3>
            <p className="text-muted-foreground">
              清空岗位编制数据不会删除人员档案，但会导致人员档案中的所属部门、岗位信息与编制系统的关联断开。建议在执行此操作前先进行全量数据导出备份。
            </p>
          </div>

          <div className="space-y-4 pt-4 border-t">
            <div className="space-y-2">
              <Label htmlFor="confirm-text">
                请输入 <span className="font-bold text-destructive select-all">确认清空所有岗位编制</span> 以确认操作
              </Label>
              <Input 
                id="confirm-text"
                placeholder={CONFIRMATION_TEXT}
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                autoComplete="off"
              />
            </div>

            <div className="flex items-start space-x-2">
              <Checkbox 
                id="agreed" 
                checked={agreed} 
                onCheckedChange={(checked) => setAgreed(checked === true)}
              />
              <div className="grid gap-1.5 leading-none">
                <label
                  htmlFor="agreed"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-destructive"
                >
                  我已知晓此操作的风险，并确认执行全量岗位编制清空
                </label>
                <p className="text-xs text-muted-foreground">
                  执行后所有已设置的编制数据将被清空，系统将回到初始无编制状态。
                </p>
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="bg-muted/30 border-t flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => navigate('/staffing')}>
            取消
          </Button>
          
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="flex-1" disabled={!isValid || loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    正在处理...
                  </>
                ) : (
                  '确认执行全量清空'
                )}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="text-destructive">最终确认：执行全量岗位编制清空？</AlertDialogTitle>
                <AlertDialogDescription>
                  您确定要执行此操作吗？这将彻底清空系统中所有的岗位编制数据。一旦执行，将没有任何办法可以恢复这些数据。
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>我再想想</AlertDialogCancel>
                <AlertDialogAction 
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={handleDelete}
                >
                  确定清空
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardFooter>
      </Card>
    </div>
  );
}
