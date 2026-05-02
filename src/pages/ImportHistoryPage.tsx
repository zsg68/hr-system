import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  ChevronLeft, 
  RotateCcw, 
  Loader2,
  Calendar,
  User,
  FileText,
  AlertCircle,
  CheckCircle2,
  History
} from 'lucide-react';
import { queryImportHistory, revertImportBatch } from '@/db/api';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog';
import { formatDateToDisplay } from '@/utils/dateFormat';

export default function ImportHistoryPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<any[]>([]);
  const [revertingId, setRevertingId] = useState<string | null>(null);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const data = await queryImportHistory();
      setHistory(data);
    } catch (error: any) {
      toast.error('获取导入历史失败: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleRevert = async (id: string) => {
    setRevertingId(id);
    try {
      await revertImportBatch(id);
      toast.success('撤销成功');
      fetchHistory();
    } catch (error: any) {
      console.error('Revert error:', error);
      toast.error('撤销失败: ' + error.message);
    } finally {
      setRevertingId(null);
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/personnel-changes')}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <History className="h-6 w-6" />
            导入历史记录
          </h1>
          <p className="text-muted-foreground text-sm">查看导入批次并支持一键撤销导入及关联更新</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">导入批次列表</CardTitle>
          <CardDescription>最近 30 天内的导入记录支持撤销功能</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin mb-4" />
              正在加载历史记录...
            </div>
          ) : history.length > 0 ? (
            <div className="border rounded-md overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="whitespace-nowrap">导入时间</TableHead>
                    <TableHead className="whitespace-nowrap">导入人</TableHead>
                    <TableHead className="whitespace-nowrap">文件名称</TableHead>
                    <TableHead className="whitespace-nowrap">成功/失败</TableHead>
                    <TableHead className="whitespace-nowrap">状态</TableHead>
                    <TableHead className="text-right whitespace-nowrap">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          {formatDateToDisplay(item.import_time)}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          {item.profiles?.full_name || '未知'}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          {item.file_name || '-'}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <span className="text-green-600 font-medium">{item.success_count || 0}</span>
                        <span className="text-muted-foreground mx-1">/</span>
                        <span className="text-red-600 font-medium">{item.failed_count || 0}</span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge variant={item.status === '已撤销' ? 'destructive' : 'default'}>
                          {item.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        {item.status !== '已撤销' && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="text-destructive hover:bg-destructive hover:text-white"
                                disabled={revertingId === item.id}
                              >
                                {revertingId === item.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                ) : (
                                  <RotateCcw className="h-4 w-4 mr-2" />
                                )}
                                撤销导入
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>确认撤销本次导入？</AlertDialogTitle>
                                <AlertDialogDescription>
                                  撤销操作将删除本次导入的所有变动记录，并尝试回滚已生效的档案数据及关联的档案子集记录。
                                  <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-md text-amber-800 text-xs flex gap-2">
                                    <AlertCircle className="h-4 w-4 shrink-0" />
                                    <span>
                                      如果导入后已手动编辑过相关人员的档案，回滚操作将按原有数据强制覆盖。此操作不可逆，请谨慎执行。
                                    </span>
                                  </div>
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>取消</AlertDialogCancel>
                                <AlertDialogAction 
                                  onClick={() => handleRevert(item.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  确认撤销
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-20 text-muted-foreground border-2 border-dashed rounded-lg">
              <History className="h-12 w-12 mx-auto mb-4 opacity-20" />
              暂无导入历史记录
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
