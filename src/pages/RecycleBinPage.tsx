import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  ArrowLeft, 
  RotateCcw, 
  Trash2, 
  Search, 
  Loader2,
  TriangleAlert as AlertTriangle
} from 'lucide-react';
import { 
  queryPersons, 
  restorePerson, 
  permanentlyDeletePerson,
  batchRestorePersons,
  batchPermanentlyDeletePersons,
  createOperationLog 
} from '@/db/api';
import type { Person } from '@/types/types';
import { toast } from 'sonner';
import { Checkbox } from '@/components/ui/checkbox';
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
} from '@/components/ui/alert-dialog';
import { format } from 'date-fns';

import { DataTablePagination } from '@/components/common/DataTablePagination';

export default function RecycleBinPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [persons, setPersons] = useState<Person[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [actionLoading, setActionLoading] = useState(false);
  
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [batchPermanentlyDeleteDialogOpen, setBatchPermanentlyDeleteDialogOpen] = useState(false);

  const loadDeletedPersons = async () => {
    setLoading(true);
    try {
      const result = await queryPersons({
        page,
        page_size: pageSize,
        is_deleted: true
      });
      setPersons(result.data);
      setTotal(result.total);
    } catch (error) {
      toast.error(`加载回收站数据失败: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeletedPersons();
  }, [page]);

  const toggleSelectAll = () => {
    const allOnPageSelected = persons.length > 0 && persons.every(p => selectedIds.includes(p.id));
    if (allOnPageSelected) {
      // 移除当前页所有已选中的 ID
      const pageIds = persons.map(p => p.id);
      setSelectedIds(selectedIds.filter(id => !pageIds.includes(id)));
    } else {
      // 添加当前页所有未选中的 ID
      const newIds = persons
        .map(p => p.id)
        .filter(id => !selectedIds.includes(id));
      setSelectedIds([...selectedIds, ...newIds]);
    }
  };

  const toggleSelect = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(i => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleRestore = async (id: string) => {
    setActionLoading(true);
    try {
      await restorePerson(id);
      
      if (profile) {
        await createOperationLog({
          operator_id: profile.id,
          operator_name: profile.full_name,
          operation_time: new Date().toISOString(),
          operation_type: '恢复',
          operation_object: '人员',
          person_id: id
        });
      }

      toast.success('恢复成功');
      loadDeletedPersons();
    } catch (error) {
      toast.error(`恢复失败: ${(error as Error).message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handlePermanentlyDelete = async (id: string) => {
    setActionLoading(true);
    try {
      await permanentlyDeletePerson(id);
      
      if (profile) {
        await createOperationLog({
          operator_id: profile.id,
          operator_name: profile.full_name,
          operation_time: new Date().toISOString(),
          operation_type: '永久删除',
          operation_object: '人员',
          operation_detail: `人员ID: ${id}`
        });
      }

      toast.success('永久删除成功');
      setDeleteId(null);
      loadDeletedPersons();
    } catch (error) {
      toast.error(`永久删除失败: ${(error as Error).message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleBatchRestore = async () => {
    if (selectedIds.length === 0) return;
    
    setActionLoading(true);
    try {
      await batchRestorePersons(selectedIds);
      
      if (profile) {
        await createOperationLog({
          operator_id: profile.id,
          operator_name: profile.full_name,
          operation_time: new Date().toISOString(),
          operation_type: '恢复',
          operation_object: `批量恢复人员(${selectedIds.length}人)`,
        });
      }

      toast.success(`成功恢复 ${selectedIds.length} 位人员`);
      setSelectedIds([]);
      loadDeletedPersons();
    } catch (error) {
      toast.error(`批量恢复失败: ${(error as Error).message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleBatchPermanentlyDelete = async () => {
    if (selectedIds.length === 0) return;
    
    setActionLoading(true);
    try {
      await batchPermanentlyDeletePersons(selectedIds);
      
      if (profile) {
        await createOperationLog({
          operator_id: profile.id,
          operator_name: profile.full_name,
          operation_time: new Date().toISOString(),
          operation_type: '永久删除',
          operation_object: `批量永久删除人员(${selectedIds.length}人)`,
        });
      }

      toast.success(`成功永久删除 ${selectedIds.length} 位人员`);
      setBatchPermanentlyDeleteDialogOpen(false);
      setSelectedIds([]);
      loadDeletedPersons();
    } catch (error) {
      toast.error(`批量永久删除失败: ${(error as Error).message}`);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => navigate('/persons')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-2xl font-bold">回收站</h1>
        </div>
        <div className="flex gap-2">
          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2 p-1 bg-muted rounded-md animate-in fade-in slide-in-from-top-1">
              <span className="text-sm font-medium px-2 text-muted-foreground border-r pr-4">
                已选择 {selectedIds.length} 项
              </span>
              {selectedIds.length < total && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 text-primary hover:text-primary hover:bg-background"
                  onClick={async () => {
                    setActionLoading(true);
                    try {
                      const { getAllDeletedPersonIds } = await import('@/db/api');
                      const allIds = await getAllDeletedPersonIds();
                      setSelectedIds(allIds);
                      toast.success(`已选择全部 ${allIds.length} 条记录`);
                    } catch (e) {
                      toast.error('选择全部失败');
                    } finally {
                      setActionLoading(false);
                    }
                  }}
                >
                  选择全部 {total} 项
                </Button>
              )}
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleBatchRestore}
                disabled={actionLoading}
                className="hover:bg-background"
              >
                {actionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RotateCcw className="mr-2 h-4 w-4" />}
                批量恢复
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-destructive hover:text-destructive hover:bg-background"
                onClick={() => setBatchPermanentlyDeleteDialogOpen(true)}
                disabled={actionLoading}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                批量清除
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setSelectedIds([])}
                className="hover:bg-background"
              >
                取消选择
              </Button>
            </div>
          )}
        </div>
      </div>

      <AlertDialog open={batchPermanentlyDeleteDialogOpen} onOpenChange={setBatchPermanentlyDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              确认彻底清除？
            </AlertDialogTitle>
            <AlertDialogDescription>
              此操作将从数据库中永久删除选中的 <span className="font-bold">{selectedIds.length}</span> 位人员及其所有历史资料。此操作不可撤销，请谨慎操作！
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoading}>取消</AlertDialogCancel>
            <AlertDialogAction 
              onClick={(e) => {
                e.preventDefault();
                handleBatchPermanentlyDelete();
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={actionLoading}
            >
              {actionLoading ? '正在清除...' : '确认清除'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              确认彻底清除？
            </AlertDialogTitle>
            <AlertDialogDescription>
              此操作将永久删除该人员及其所有历史资料。此操作不可撤销！
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoading}>取消</AlertDialogCancel>
            <AlertDialogAction 
              onClick={(e) => {
                e.preventDefault();
                if (deleteId) handlePermanentlyDelete(deleteId);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={actionLoading}
            >
              {actionLoading ? '正在清除...' : '确认清除'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Card>
        <CardHeader>
          <CardTitle>已删除人员</CardTitle>
          <CardDescription>
            您可以恢复 30 天内删除的人员。彻底清除后将无法恢复。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-[80px]">
                    <div className="flex items-center gap-2">
                      <Checkbox 
                        checked={persons.length > 0 && persons.every(p => selectedIds.includes(p.id))}
                        onCheckedChange={toggleSelectAll}
                      />
                      <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">全选</span>
                    </div>
                  </TableHead>
                  <TableHead>姓名</TableHead>
                  <TableHead>原部门</TableHead>
                  <TableHead>原职位</TableHead>
                  <TableHead>删除时间</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                      <span className="mt-2 block">正在加载...</span>
                    </TableCell>
                  </TableRow>
                ) : persons.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      回收站暂无记录
                    </TableCell>
                  </TableRow>
                ) : (
                  persons.map((person) => (
                    <TableRow key={person.id} className={selectedIds.includes(person.id) ? 'bg-muted/50' : ''}>
                      <TableCell>
                        <Checkbox 
                          checked={selectedIds.includes(person.id)}
                          onCheckedChange={() => toggleSelect(person.id)}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{person.name}</TableCell>
                      <TableCell>{person.department}</TableCell>
                      <TableCell>{person.current_position}</TableCell>
                      <TableCell>
                        {person.deleted_at ? format(new Date(person.deleted_at), 'yyyy-MM-dd HH:mm') : '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-primary hover:text-primary/80"
                            onClick={() => handleRestore(person.id)}
                            disabled={actionLoading}
                          >
                            <RotateCcw className="h-4 w-4 mr-1" />
                            恢复
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive/80"
                            onClick={() => setDeleteId(person.id)}
                            disabled={actionLoading}
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            彻底清除
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>


          {persons.length > 0 && persons.every(p => selectedIds.includes(p.id)) && selectedIds.length < total && (
            <div className="bg-primary/5 border border-primary/20 rounded-md p-2 text-center text-sm mt-2 animate-in fade-in slide-in-from-top-1">
              已选择本页所有 <span className="font-bold">{persons.length}</span> 条记录。
              <Button 
                variant="link" 
                className="h-auto p-0 px-2 font-bold" 
                onClick={async () => {
                  setActionLoading(true);
                  try {
                    const { getAllDeletedPersonIds } = await import('@/db/api');
                    const allIds = await getAllDeletedPersonIds();
                    setSelectedIds(allIds);
                    toast.success(`已选择全部 ${allIds.length} 条记录`);
                  } catch (e) {
                    toast.error('选择全部失败');
                  } finally {
                    setActionLoading(false);
                  }
                }}
              >
                选择全部 {total} 条记录
              </Button>
            </div>
          )}

          <DataTablePagination
            page={page}
            total={total}
            pageSize={pageSize}
            onPageChange={setPage}
            selectedCount={selectedIds.length}
          />
        </CardContent>
      </Card>
    </div>
  );
}
