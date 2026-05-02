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
import { Trash2, Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { 
  entryRecordAPI, 
  dimissionRecordAPI, 
  secondmentRecordAPI, 
  salaryAdjustAPI, 
  probationEvaluationAPI,
  retirementConfirmAPI,
  recordOperation
} from '@/db/api';
import { formatDateToDisplay } from '@/utils/dateFormat';
import { useAuth } from '@/contexts/AuthContext';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ApprovalRecordTabProps {
  personId: string;
  personName: string;
}

type RecordType = '入职备案' | '离职审批' | '借调审批' | '薪酬调整' | '试用期评价' | '退休确认';

interface UnifiedRecord {
  id: string;
  type: RecordType;
  date: string;
  detail: string;
  tableName: string;
  raw: any;
}

export function ApprovalRecordTab({ personId, personName }: ApprovalRecordTabProps) {
  const { profile } = useAuth();
  const [records, setRecords] = useState<UnifiedRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingRecord, setDeletingRecord] = useState<UnifiedRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadRecords = async () => {
    if (!personId) return;
    setLoading(true);
    try {
      const [
        entryRecords,
        dimissionRecords,
        secondmentRecords,
        salaryAdjusts,
        probationEvaluations,
        retirementConfirms
      ] = await Promise.all([
        entryRecordAPI.getByPersonId(personId),
        dimissionRecordAPI.getByPersonId(personId),
        secondmentRecordAPI.getByPersonId(personId),
        salaryAdjustAPI.getByPersonId(personId),
        probationEvaluationAPI.getByPersonId(personId),
        retirementConfirmAPI.getByPersonId(personId)
      ]);

      const unified: UnifiedRecord[] = [
        ...entryRecords.map(r => ({
          id: r.id,
          type: '入职备案' as const,
          date: r.created_at,
          detail: `招聘理由: ${r.recruitment_reason || '无'}`,
          tableName: 'entry_record',
          raw: r
        })),
        ...dimissionRecords.map(r => ({
          id: r.id,
          type: '离职审批' as const,
          date: r.dimission_date,
          detail: `${r.dimission_type} - 原因: ${r.dimission_reason || '无'}`,
          tableName: 'dimission_record',
          raw: r
        })),
        ...secondmentRecords.map(r => ({
          id: r.id,
          type: '借调审批' as const,
          date: r.start_date,
          detail: `从 ${r.from_company} 到 ${r.to_company} - 理由: ${r.secondment_reason || '无'}`,
          tableName: 'secondment_record',
          raw: r
        })),
        ...salaryAdjusts.map(r => ({
          id: r.id,
          type: '薪酬调整' as const,
          date: r.effective_date,
          detail: `调整原因: ${r.adjust_reason || '无'}`,
          tableName: 'salary_adjust',
          raw: r
        })),
        ...probationEvaluations.map(r => ({
          id: r.id,
          type: '试用期评价' as const,
          date: r.probation_end_date,
          detail: `评分: ${r.total_score} - 结果: ${r.evaluation_result}`,
          tableName: 'probation_evaluation',
          raw: r
        })),
        ...retirementConfirms.map(r => ({
          id: r.id,
          type: '退休确认' as const,
          date: r.created_at,
          detail: `确认退休年龄: ${r.apply_retirement_age} - 类别: ${r.position_category}`,
          tableName: 'retirement_confirm',
          raw: r
        }))
      ];

      // 按日期降序排序
      unified.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setRecords(unified);
    } catch (error) {
      console.error('加载审批记录失败:', error);
      toast.error('加载审批记录失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, [personId]);

  const handleDelete = async () => {
    if (!deletingRecord) return;
    setIsDeleting(true);
    try {
      let api: any;
      switch (deletingRecord.tableName) {
        case 'entry_record': api = entryRecordAPI; break;
        case 'dimission_record': api = dimissionRecordAPI; break;
        case 'secondment_record': api = secondmentRecordAPI; break;
        case 'salary_adjust': api = salaryAdjustAPI; break;
        case 'probation_evaluation': api = probationEvaluationAPI; break;
        case 'retirement_confirm': api = retirementConfirmAPI; break;
      }

      if (api) {
        await api.delete(deletingRecord.id);
        toast.success(`删除${deletingRecord.type}成功`);

        // 记录操作日志
        if (profile?.id) {
          await recordOperation({
            userId: profile.id,
            type: '删除',
            object: `${personName} 的 ${deletingRecord.type}`,
            detail: `删除了一条 ${deletingRecord.type} 记录 (ID: ${deletingRecord.id})`,
            personId: personId
          });
        }

        loadRecords();
      }
    } catch (error) {
      console.error('删除失败:', error);
      toast.error(`删除失败: ${(error as Error).message}`);
    } finally {
      setIsDeleting(false);
      setDeletingRecord(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          审批记录
          <span className="text-sm font-normal text-muted-foreground">(子集数据)</span>
        </h3>
      </div>

      <div className="rounded-md border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-[150px]">变动/审批类型</TableHead>
              <TableHead className="w-[150px]">关联日期</TableHead>
              <TableHead>详细摘要</TableHead>
              <TableHead className="text-right w-[100px]">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-10">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                </TableCell>
              </TableRow>
            ) : records.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-20 text-muted-foreground italic">
                  暂无相关的子集审批记录数据
                </TableCell>
              </TableRow>
            ) : (
              records.map((record) => (
                <TableRow key={`${record.tableName}-${record.id}`} className="hover:bg-muted/30 transition-colors">
                  <TableCell className="font-medium">
                    <div className="flex flex-col gap-1">
                      <span>{record.type}</span>
                      <span className="text-[10px] text-muted-foreground font-normal font-mono">{record.tableName}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDateToDisplay(record.date, 'xxxx.xx.xx') || '-'}
                  </TableCell>
                  <TableCell className="text-sm">
                    <div className="max-w-md truncate md:max-w-xl" title={record.detail}>
                      {record.detail}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => setDeletingRecord(record)} 
                      className="text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/20 p-3 rounded-md">
        <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
        <p>
          注意：此列表集中展示了人员档案中的“审批/备案”类子表记录（入职、离职、借调、薪资调整等）。
          删除记录将永久移除该条审批流水，不会影响人员当前的基本状态（如已生效的岗位、单位等信息），请谨慎操作。
        </p>
      </div>

      <AlertDialog open={!!deletingRecord} onOpenChange={(open) => !open && setDeletingRecord(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确定要删除此记录吗？</AlertDialogTitle>
            <AlertDialogDescription>
              即将删除 {personName} 的 <span className="font-bold text-foreground">[{deletingRecord?.type}]</span> 记录。
              此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>取消</AlertDialogCancel>
            <AlertDialogAction 
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isDeleting}
            >
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              确定删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
