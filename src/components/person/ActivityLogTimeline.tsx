import React from 'react';
import { OperationLog } from '@/types/types';
import { formatDateToDisplay } from '@/utils/dateFormat';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { History, Plus, Edit, Trash2, ArrowRightLeft, FileUp, FileDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ActivityLogTimelineProps {
  logs: OperationLog[];
  loading?: boolean;
}

export function ActivityLogTimeline({ logs, loading }: ActivityLogTimelineProps) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-10 text-muted-foreground space-y-2">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <p className="text-sm">正在加载动态记录...</p>
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-10 text-muted-foreground opacity-50 space-y-2">
        <History className="h-8 w-8" />
        <p className="text-sm font-medium">暂无动态记录</p>
      </div>
    );
  }

  const getIcon = (type: string) => {
    switch (type) {
      case '新增':
        return <Plus className="h-3 w-3" />;
      case '修改':
        return <Edit className="h-3 w-3" />;
      case '删除':
        return <Trash2 className="h-3 w-3" />;
      case '岗位变动与定编联动':
        return <ArrowRightLeft className="h-3 w-3" />;
      case '导入':
        return <FileUp className="h-3 w-3" />;
      case '导出':
        return <FileDown className="h-3 w-3" />;
      default:
        return <History className="h-3 w-3" />;
    }
  };

  const getBadgeColor = (type: string) => {
    switch (type) {
      case '新增':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200';
      case '修改':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200';
      case '删除':
      case '永久删除':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400 border-gray-200';
    }
  };

  const formatValue = (value: any, field: string) => {
    if (value === null || value === undefined || value === '') return '空';
    if (typeof value === 'boolean') return value ? '是' : '否';
    
    // 如果是日期相关的字段，尝试格式化
    if (field.includes('日期') || field.includes('时间') || field.includes('日')) {
      // 检查是否是有效的日期字符串
      if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
        return formatDateToDisplay(value, field.includes('xx:xx:xx') ? 'xxxx-xx-xx xx:xx:xx' : 'xxxx.xx.xx');
      }
    }
    
    return String(value);
  };

  return (
    <ScrollArea className="h-full pr-4">
      <div className="relative space-y-6 before:absolute before:inset-0 before:ml-2.5 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-border before:via-border/50 before:to-transparent">
        {logs.map((log) => {
          let detailData: { summary?: string; changes?: { field: string; old: any; new: any }[] } | null = null;
          try {
            if (log.operation_detail && (log.operation_detail.startsWith('{') || log.operation_detail.startsWith('['))) {
              detailData = JSON.parse(log.operation_detail);
            }
          } catch (e) {
            // Not JSON, use as is
          }

          return (
            <div key={log.id} className="relative pl-8 animate-in fade-in slide-in-from-left-2 duration-300">
              <div className={cn(
                "absolute left-0 flex h-5 w-5 items-center justify-center rounded-full ring-4 ring-background",
                log.operation_type === '新增' ? "bg-green-500" :
                log.operation_type === '修改' ? "bg-blue-500" :
                log.operation_type === '删除' ? "bg-red-500" : "bg-primary"
              )}>
                <div className="text-white">
                  {getIcon(log.operation_type)}
                </div>
              </div>
              
              <div className="flex flex-col gap-1.5 p-3 rounded-lg border bg-card hover:shadow-md transition-shadow duration-200">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className={cn("text-[10px] py-0 h-4 font-normal", getBadgeColor(log.operation_type))}>
                    {log.operation_type}
                  </Badge>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {formatDateToDisplay(log.operation_time, 'xxxx-xx-xx xx:xx:xx')}
                  </span>
                </div>
                
                <div className="text-sm font-medium leading-relaxed text-foreground/90">
                  {detailData?.summary || log.operation_detail || log.operation_object}
                </div>

                {detailData?.changes && detailData.changes.length > 0 && (
                  <div className="mt-2 space-y-3 border-l-2 border-muted pl-3 py-1">
                    <p className="text-[10px] text-muted-foreground mb-2 flex items-center gap-1">
                      <span>有 {detailData.changes.length} 处更改</span>
                    </p>
                    {detailData.changes.map((change, cIdx) => (
                      <div key={cIdx} className="text-xs space-y-1">
                        <div className="flex items-center gap-1.5 text-muted-foreground font-medium">
                          <Edit className="h-3 w-3" />
                          <span>{change.field}:</span>
                        </div>
                        <div className="flex flex-col gap-1 pl-4">
                          <div className="bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 px-2 py-0.5 rounded border border-red-100 dark:border-red-900/30 line-through opacity-70">
                            {formatValue(change.old, change.field)}
                          </div>
                          <div className="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 px-2 py-0.5 rounded border border-green-100 dark:border-green-900/30 font-medium">
                            {formatValue(change.new, change.field)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                
                <div className="flex items-center gap-2 mt-0.5 pt-1.5 border-t border-dashed">
                  <div className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary">
                    {log.operator_name.charAt(0)}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {log.operator_name}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
}
