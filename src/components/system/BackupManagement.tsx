import React, { useState, useEffect } from 'react';
import { 
  getBackupRecords, 
  triggerManualBackup, 
  deleteBackupRecord,
  getMonthlySnapshots,
  generateMonthlySnapshot,
  restoreFromSnapshot,
  exportSnapshotData,
  supabase 
} from '@/db/api';
import { BackupRecord } from '@/types/types';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { 
  Database, 
  Download, 
  Loader2, 
  RefreshCw, 
  Calendar,
  ShieldCheck,
  Trash2,
  History,
  RotateCcw,
  FileJson,
  Archive
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import * as XLSX from 'xlsx';

export function BackupManagement() {
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [snapshots, setSnapshots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [snapLoading, setSnapLoading] = useState(false);
  const [triggering, setTriggering] = useState(false);
  const [activeTab, setActiveTab] = useState('backups');

  const fetchBackups = async () => {
    try {
      setLoading(true);
      const data = await getBackupRecords();
      setBackups(data);
    } catch (error) {
      console.error('Fetch backups error:', error);
      toast.error('获取备份列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchSnapshots = async () => {
    try {
      setSnapLoading(true);
      const data = await getMonthlySnapshots();
      setSnapshots(data);
    } catch (error) {
      console.error('Fetch snapshots error:', error);
      toast.error('获取月度快照失败');
    } finally {
      setSnapLoading(false);
    }
  };

  useEffect(() => {
    fetchBackups();
    fetchSnapshots();
  }, []);

  const handleManualBackup = async () => {
    try {
      setTriggering(true);
      const res = await triggerManualBackup();
      if (res.success) {
        toast.success(`手动备份已完成，已生成 JSON 和 Excel 格式文件`);
        fetchBackups();
      } else {
        toast.error(`备份失败: ${res.error || '未知错误'}`);
      }
    } catch (error) {
      console.error('Manual backup error:', error);
      toast.error('触发备份失败');
    } finally {
      setTriggering(false);
    }
  };

  const handleManualSnapshot = async () => {
    try {
      const month = format(new Date(), 'yyyy-MM');
      setSnapLoading(true);
      const res = await generateMonthlySnapshot(month);
      toast.success(res);
      fetchSnapshots();
    } catch (error: any) {
      toast.error(`快照生成失败: ${error.message}`);
    } finally {
      setSnapLoading(false);
    }
  };

  const handleRestore = async (month: string) => {
    if (!confirm(`警告：确定要将系统还原到 ${month} 的快照状态吗？\n\n此操作将清空当前的组织架构、花名册及薪酬相关数据，并替换为快照中的版本。此操作不可逆，请务必先进行当前数据备份！`)) {
      return;
    }

    try {
      setSnapLoading(true);
      const res = await restoreFromSnapshot(month);
      toast.success(res);
      window.location.reload(); // 还原后刷新页面
    } catch (error: any) {
      toast.error(`还原失败: ${error.message}`);
    } finally {
      setSnapLoading(false);
    }
  };

  const handleExportSnapshot = async (month: string) => {
    try {
      setSnapLoading(true);
      const data = await exportSnapshotData(month);
      
      const workbook = XLSX.utils.book_new();
      data.forEach((table: any) => {
        const jsonData = table.data_json;
        if (jsonData && jsonData.length > 0) {
          const worksheet = XLSX.utils.json_to_sheet(jsonData);
          XLSX.utils.book_append_sheet(workbook, worksheet, table.table_name);
        }
      });

      XLSX.writeFile(workbook, `系统快照_${month}.xlsx`);
      toast.success('快照导出成功');
    } catch (error: any) {
      toast.error(`导出失败: ${error.message}`);
    } finally {
      setSnapLoading(false);
    }
  };

  const handleDelete = async (record: BackupRecord) => {
    if (!confirm('确定要删除这条备份记录及其文件吗？此操作不可撤销。')) return;

    try {
      const res = await deleteBackupRecord(record.id, record.file_path);
      if (res.success) {
        toast.success('删除成功');
        fetchBackups();
      } else {
        toast.error(`删除失败: ${res.error || '未知错误'}`);
      }
    } catch (error) {
      toast.error('删除过程中发生错误');
    }
  };

  const handleDownload = async (filePath: string) => {
    try {
      let fileName = filePath.split('/').pop() || 'backup';
      // 将英文存储文件名映射为中文下载文件名
      if (fileName.startsWith('full_system_backup_')) {
        fileName = fileName.replace('full_system_backup_', '全系统备份_');
      }
      
      const { data, error } = await supabase.storage
        .from('backups')
        .download(filePath);
      
      if (error) throw error;
      if (!data) throw new Error('No data received');

      const url = window.URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error: any) {
      console.error('Download error:', error);
      toast.error(`下载失败: ${error.message || '未知错误'}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" />
              自动化策略
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">每日全量 & 每月快照</div>
            <p className="text-xs text-muted-foreground mt-1">
              每日凌晨 00:00 自动生成系统 ZIP 备份。<br/>
              每月 1 号 00:00 自动生成历史快照归档。
            </p>
          </CardContent>
        </Card>
        <Card className="bg-green-50/50 border-green-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2 text-green-700">
              <ShieldCheck className="h-4 w-4" />
              数据可溯源
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-green-700">任意时点还原</div>
            <p className="text-xs text-green-600/80 mt-1">
              支持按月度一键导出历史花名册、组织架构及薪酬结构，支持一键还原。
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">即时操作</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Button 
              size="sm"
              onClick={handleManualBackup} 
              disabled={triggering}
              className="w-full"
            >
              {triggering ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Database className="mr-2 h-4 w-4" />}
              全系统压缩备份
            </Button>
            <Button 
              size="sm"
              variant="outline"
              onClick={handleManualSnapshot} 
              disabled={snapLoading}
              className="w-full"
            >
              {snapLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Archive className="mr-2 h-4 w-4" />}
              生成当前月度快照
            </Button>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="backups" onValueChange={setActiveTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="backups" className="gap-2">
            <Database className="h-4 w-4" />
            系统备份文件
          </TabsTrigger>
          <TabsTrigger value="snapshots" className="gap-2">
            <History className="h-4 w-4" />
            月度快照归档
          </TabsTrigger>
        </TabsList>

        <TabsContent value="backups">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>备份历史</CardTitle>
                <CardDescription>最近 30 条全系统压缩备份记录</CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={fetchBackups} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>备份时间</TableHead>
                    <TableHead>备份类型</TableHead>
                    <TableHead>文件大小</TableHead>
                    <TableHead>操作员</TableHead>
                    <TableHead>备注</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-10">加载中...</TableCell>
                    </TableRow>
                  ) : backups.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">暂无备份记录</TableCell>
                    </TableRow>
                  ) : (
                    backups.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell>
                          {format(new Date(record.backup_time), 'yyyy-MM-dd HH:mm:ss')}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{record.backup_type}</Badge>
                        </TableCell>
                        <TableCell>
                          {(Number(record.file_size) / 1024 / 1024).toFixed(2)} MB
                        </TableCell>
                        <TableCell>{record.operator_name}</TableCell>
                        <TableCell className="max-w-[200px] truncate">{record.remarks}</TableCell>
                        <TableCell className="text-right">
                          {record.file_path && (
                            <div className="flex justify-end gap-1">
                              {record.file_path.split(',').map((path, idx) => {
                                const trimmedPath = path.trim();
                                const isZip = trimmedPath.endsWith('.zip');
                                return (
                                  <Button 
                                    key={idx}
                                    variant="ghost" 
                                    size="sm"
                                    onClick={() => handleDownload(trimmedPath)}
                                  >
                                    <Download className="h-4 w-4 mr-1" />
                                    {isZip ? '下载 ZIP' : '下载'}
                                  </Button>
                                );
                              })}
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                onClick={() => handleDelete(record)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="snapshots">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>月度快照</CardTitle>
                <CardDescription>用于“任意时点还原”的数据级快照，包含所有核心表</CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={fetchSnapshots} disabled={snapLoading}>
                <RefreshCw className={`h-4 w-4 ${snapLoading ? 'animate-spin' : ''}`} />
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>归档月份</TableHead>
                    <TableHead>生成时间</TableHead>
                    <TableHead>操作人</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {snapLoading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-10">加载中...</TableCell>
                    </TableRow>
                  ) : snapshots.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-10 text-muted-foreground">暂无快照记录</TableCell>
                    </TableRow>
                  ) : (
                    snapshots.map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-bold text-primary">{item.snapshot_month}</TableCell>
                        <TableCell>{format(new Date(item.created_at), 'yyyy-MM-dd HH:mm:ss')}</TableCell>
                        <TableCell>{item.operator_name}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleExportSnapshot(item.snapshot_month)}
                              className="gap-1"
                            >
                              <FileJson className="h-4 w-4" />
                              一键导出
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleRestore(item.snapshot_month)}
                              className="text-orange-600 hover:text-orange-700 hover:bg-orange-50 border-orange-200 gap-1"
                            >
                              <RotateCcw className="h-4 w-4" />
                              一键还原
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
