import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { HelpCircle, Download, Check, X, Eye, FileSpreadsheet, Save, LayoutTemplate, Trash2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { getRosterTemplates, saveRosterTemplate } from '@/db/api';
import { RosterColumnTemplate } from '@/types/types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface ExportColumn {
  id: string;
  label: string;
  group?: string;
}

export interface QuickSelection {
  label: string;
  ids: string[];
  icon?: React.ReactNode;
}

interface ExportExcelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: any[];
  columns: ExportColumn[];
  filename: string;
  sheetName?: string;
  onPrepareRow?: (item: any, selectedColumns: ExportColumn[]) => Record<string, any>;
  totalCount?: number;
  rosterType?: string;
  showTemplates?: boolean;
  quickSelections?: QuickSelection[];
  defaultSelectAll?: boolean;
}

export function ExportExcelDialog({
  open,
  onOpenChange,
  data,
  columns,
  filename,
  sheetName = 'Sheet1',
  onPrepareRow,
  totalCount,
  rosterType = 'common',
  showTemplates = true,
  quickSelections = [],
  defaultSelectAll = true
}: ExportExcelDialogProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState('fields');
  const [isSaving, setIsSaving] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      // Set initial selected columns based on defaultSelectAll prop
      if (defaultSelectAll) {
        setSelectedIds(columns.map(c => c.id));
      } else {
        setSelectedIds([]);
      }
      setActiveTab('fields');
      loadSavedTemplates();
    }
  }, [open, columns, defaultSelectAll]);

  const loadSavedTemplates = async () => {
    try {
      const templates = await getRosterTemplates(`export_${rosterType}`);
      // Templates are loaded into memory or can be applied directly via buttons
    } catch (error) {
      console.error('Failed to load export templates:', error);
    }
  };

  const handleSaveTemplate = async (templateName: string) => {
    if (selectedIds.length === 0) {
      toast.error('请选择至少一个字段以保存模板');
      return;
    }
    
    setIsSaving(templateName);
    try {
      await saveRosterTemplate({
        template_name: templateName,
        roster_type: `export_${rosterType}`,
        column_order: columns.map(c => c.id), // Store order just in case
        enabled_column_ids: selectedIds,
        is_default: false
      });
      toast.success(`${templateName}已保存`);
    } catch (error: any) {
      toast.error(`保存失败: ${error.message}`);
    } finally {
      setIsSaving(null);
    }
  };

  const handleApplyTemplate = async (templateName: string) => {
    try {
      const templates = await getRosterTemplates(`export_${rosterType}`);
      const template = templates.find((t: RosterColumnTemplate) => t.template_name === templateName);
      if (template) {
        setSelectedIds(template.enabled_column_ids);
        toast.success(`已应用${templateName}`);
      } else {
        toast.error(`未找到${templateName}配置，请先保存`);
      }
    } catch (error: any) {
      toast.error(`加载失败: ${error.message}`);
    }
  };

  const previewData = React.useMemo(() => {
    const selectedColumns = columns.filter(c => selectedIds.includes(c.id));
    return data.slice(0, 5).map((item, index) => {
      if (onPrepareRow) {
        return onPrepareRow(item, selectedColumns);
      }
      const row: Record<string, any> = { '序号': index + 1 };
      selectedColumns.forEach(col => {
        row[col.label] = item[col.id] || '';
      });
      return row;
    });
  }, [data, selectedIds, columns, onPrepareRow]);

  const handleToggle = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) 
        ? prev.filter(i => i !== id) 
        : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === columns.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(columns.map(c => c.id));
    }
  };

  const handleExport = () => {
    if (selectedIds.length === 0) {
      toast.error('请至少选择一个导出字段');
      return;
    }

    try {
      const selectedColumns = columns.filter(c => selectedIds.includes(c.id));
      
      const exportData = data.map((item, index) => {
        if (onPrepareRow) {
          return onPrepareRow(item, selectedColumns);
        }

        // Default mapping if no custom prepareRow provided
        const row: Record<string, any> = { '序号': index + 1 };
        selectedColumns.forEach(col => {
          row[col.label] = item[col.id] || '';
        });
        return row;
      });

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
      XLSX.writeFile(wb, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`);
      
      toast.success('导出成功');
      onOpenChange(false);
    } catch (error: any) {
      console.error('Export error:', error);
      toast.error('导出失败: ' + error.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[1200px] p-0 overflow-hidden flex flex-col max-h-[90vh]">
        <DialogHeader className="px-6 py-4 border-b">
          <DialogTitle className="text-xl flex items-center gap-2">
            导出Excel
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 overflow-hidden flex flex-col space-y-4 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-primary font-medium">
              <span className="text-destructive font-bold">共{totalCount || data.length}条</span>
              <HelpCircle className="h-4 w-4 opacity-70" />
            </div>
            {showTemplates && (
              <div className="flex items-center gap-1 bg-muted p-1 rounded-lg mr-2">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 text-xs font-semibold px-3 data-[state=active]:bg-background"
                  onClick={() => handleApplyTemplate('城投版')}
                >
                  城投版
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 text-xs font-semibold px-3 data-[state=active]:bg-background"
                  onClick={() => handleApplyTemplate('国资版')}
                >
                  国资版
                </Button>
              </div>
            )}
            <TabsList className="w-auto shrink-0">
              <TabsTrigger value="fields" className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5" />
                选择字段
              </TabsTrigger>
              <TabsTrigger value="preview" className="flex items-center gap-2">
                <Eye className="h-3.5 w-3.5" />
                实时预览
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="fields" className="flex-1 overflow-hidden flex flex-col mt-0 border-none p-0">
            <div className="space-y-3 flex-1 overflow-hidden flex flex-col">
              <Label className="text-base font-semibold">请选择导出字段</Label>
              
              <div className="border rounded-md overflow-hidden flex flex-col flex-1">
                <div className="bg-muted/50 px-4 py-2 border-b flex items-center gap-3">
                  <Checkbox 
                    id="select-all" 
                    checked={selectedIds.length === columns.length && columns.length > 0}
                    onCheckedChange={handleSelectAll}
                  />
                  <Label htmlFor="select-all" className="font-bold cursor-pointer flex-1">全选 / 反选</Label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground mr-2">已选 {selectedIds.length} 项</span>
                    {showTemplates && (
                      <>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-7 text-[11px] px-2 bg-primary/5 hover:bg-primary/10 border-primary/20"
                          onClick={() => handleSaveTemplate('城投版')}
                          disabled={isSaving === '城投版'}
                        >
                          <Save className="h-3 w-3 mr-1" />
                          保存为城投版
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-7 text-[11px] px-2 bg-primary/5 hover:bg-primary/10 border-primary/20"
                          onClick={() => handleSaveTemplate('国资版')}
                          disabled={isSaving === '国资版'}
                        >
                          <Save className="h-3 w-3 mr-1" />
                          保存为国资版
                        </Button>
                      </>
                    )}
                  </div>
                </div>
                
                <div className="flex-1 overflow-hidden flex">
                  <div className="flex-1 overflow-y-auto min-h-[300px] max-h-[500px]">
                    <div className="divide-y divide-border">
                      {/* Group columns by group name */}
                      {Object.entries(
                        columns.reduce((acc, col) => {
                          const group = col.group || '基本信息';
                          if (!acc[group]) acc[group] = [];
                          acc[group].push(col);
                          return acc;
                        }, {} as Record<string, ExportColumn[]>)
                      ).map(([group, groupCols]) => {
                        const allInGroupSelected = groupCols.every(c => selectedIds.includes(c.id));
                        const someInGroupSelected = groupCols.some(c => selectedIds.includes(c.id)) && !allInGroupSelected;

                        const handleToggleGroup = (checked: boolean | 'indeterminate') => {
                          const groupColIds = groupCols.map(c => c.id);
                          if (checked === true) {
                            setSelectedIds(prev => Array.from(new Set([...prev, ...groupColIds])));
                          } else {
                            setSelectedIds(prev => prev.filter(id => !groupColIds.includes(id)));
                          }
                        };

                        return (
                          <div key={group} className="flex flex-col">
                            <div className="bg-muted/80 px-4 py-2 text-sm font-bold flex items-center gap-3 sticky top-0 z-10 backdrop-blur-sm border-b border-t first:border-t-0">
                              <Checkbox 
                                id={`group-${group}`} 
                                checked={allInGroupSelected ? true : (someInGroupSelected ? 'indeterminate' : false)}
                                onCheckedChange={handleToggleGroup}
                              />
                              <Label 
                                htmlFor={`group-${group}`} 
                                className="flex-1 cursor-pointer font-bold text-primary"
                              >
                                {group}
                              </Label>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-px bg-border">
                              {groupCols.map((col) => (
                                <div 
                                  key={col.id} 
                                  className={cn(
                                    "bg-background px-4 py-3 flex items-center gap-3 transition-colors hover:bg-muted/30 cursor-pointer",
                                    selectedIds.includes(col.id) ? "bg-primary/5 text-primary font-medium" : ""
                                  )}
                                  onClick={() => handleToggle(col.id)}
                                >
                                  <Checkbox 
                                    id={`col-${col.id}`} 
                                    checked={selectedIds.includes(col.id)}
                                    onCheckedChange={() => handleToggle(col.id)}
                                    onClick={(e) => e.stopPropagation()}
                                  />
                                  <Label 
                                    htmlFor={`col-${col.id}`} 
                                    className="flex-1 cursor-pointer font-normal"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {col.label}
                                  </Label>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  {quickSelections && quickSelections.length > 0 && (
                    <div className="w-52 border-l bg-muted/20 p-4 space-y-4 shrink-0 overflow-y-auto">
                      <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">快速勾选类型字段</Label>
                      <div className="flex flex-col gap-2">
                        {quickSelections.map((qs, idx) => (
                          <Button
                            key={idx}
                            variant="outline"
                            size="sm"
                            className="justify-start h-auto py-2.5 px-3 text-left whitespace-normal font-medium hover:bg-primary/10 hover:text-primary border-primary/10 transition-all active:scale-[0.98]"
                            onClick={() => {
                              setSelectedIds(prev => Array.from(new Set([...prev, ...qs.ids])));
                              toast.success(`已叠加${qs.label}相关字段`);
                            }}
                          >
                            {qs.icon && <span className="mr-2 shrink-0">{qs.icon}</span>}
                            <span>{qs.label}</span>
                          </Button>
                        ))}
                        <Separator className="my-2" />
                        <Button
                          variant="ghost"
                          size="sm"
                          className="justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/5 h-9"
                          onClick={() => {
                            setSelectedIds([]);
                            toast.info('已清空所有勾选');
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          清空选择
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="preview" className="flex-1 overflow-hidden flex flex-col mt-0 border-none p-0">
            <div className="space-y-3 flex-1 overflow-hidden flex flex-col">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">样表预览 (前5条数据)</Label>
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <FileSpreadsheet className="h-3 w-3" />
                  预览列数: {selectedIds.length}
                </span>
              </div>
              
              <div className="border rounded-md overflow-hidden flex flex-col flex-1 bg-white">
                <div className="flex-1 overflow-auto">
                  {selectedIds.length > 0 ? (
                    <Table className="border-collapse min-w-full">
                      <TableHeader className="bg-muted/50 sticky top-0 z-20">
                        <TableRow>
                          {columns.filter(c => selectedIds.includes(c.id)).map(col => (
                            <TableHead key={col.id} className="whitespace-nowrap border-r last:border-r-0 h-10 px-4">
                              {col.label}
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {previewData.length > 0 ? (
                          previewData.map((row, rowIndex) => (
                            <TableRow key={rowIndex} className="hover:bg-muted/20">
                              {columns.filter(c => selectedIds.includes(c.id)).map(col => (
                                <TableCell key={col.id} className="whitespace-nowrap border-r last:border-r-0 py-2.5 px-4 text-sm">
                                  {String(row[col.label] ?? '')}
                                </TableCell>
                              ))}
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={selectedIds.length} className="h-32 text-center text-muted-foreground">
                              暂无预览数据
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-muted-foreground gap-2">
                      <X className="h-8 w-8 opacity-20" />
                      <p>请先选择需要导出的字段</p>
                    </div>
                  )}
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground italic">* 预览仅展示前5条数据的格式，实际导出将包含全部符合条件的记录。</p>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="px-6 py-4 border-t bg-muted/20">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={handleExport} className="min-w-[100px]">
            <Download className="h-4 w-4 mr-2" />
            确定导出
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
