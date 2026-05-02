import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Star, Trash2, Save, Loader2, FolderOpen, Settings2, Eye, EyeOff, ChevronUp, ChevronDown, ListFilter } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  getFilterViews,
  createFilterView,
  deleteFilterView,
  toggleFavoriteFilterView,
  getUserPreferences,
  updateUserPreferences,
  batchUpdateFilterViewOrder,
} from '@/db/api';
import { useAuth } from '@/contexts/AuthContext';
import type { FilterView, PersonQueryParams } from '@/types/types';
import { toast } from 'sonner';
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
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { SortableFilterItem } from './SortableFilterItem';
import { Checkbox } from '@/components/ui/checkbox';
import { DEFAULT_FILTER_GROUPS, type FilterGroup } from './AdvancedFilterPanel';

interface FilterViewManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentFilters: PersonQueryParams;
  onLoadView: (filters: PersonQueryParams) => void;
  visibleGroups?: string[];
  onVisibleGroupsChange?: (groups: string[]) => void;
  expandedGroups?: string[];
  onExpandedGroupsChange?: (groups: string[]) => void;
  visibleFields?: Record<string, string[]>;
  onVisibleFieldsChange?: (fields: Record<string, string[]>) => void;
}

export function FilterViewManager({
  open,
  onOpenChange,
  currentFilters,
  onLoadView,
  visibleGroups = ['global_search', 'basic', 'work', 'time', 'education', 'other'],
  onVisibleGroupsChange,
  expandedGroups = ['global_search', 'basic', 'work'],
  onExpandedGroupsChange,
  visibleFields = {},
  onVisibleFieldsChange,
}: FilterViewManagerProps) {
  const { profile } = useAuth();
  const [views, setViews] = useState<FilterView[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newViewName, setNewViewName] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [favoriteLimit, setFavoriteLimit] = useState(6);
  const [savingSettings, setSavingSettings] = useState(false);
  
  // 使用本地状态管理字段可见性，避免父组件状态更新延迟导致的问题
  const [localVisibleFields, setLocalVisibleFields] = useState<Record<string, string[]>>(visibleFields);


  // 当 Dialog 打开时，从 props 初始化本地状态
  useEffect(() => {
    if (open) {
      setLocalVisibleFields(visibleFields);
    }
  }, [open]);
  
  // 当本地状态变化时，同步到父组件
  useEffect(() => {
    if (open && onVisibleFieldsChange) {
      onVisibleFieldsChange(localVisibleFields);
    }
  }, [localVisibleFields, open]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const loadData = async () => {
    if (!profile?.id) return;

    setLoading(true);
    try {
      const [viewData, prefs] = await Promise.all([
        getFilterViews(profile.id),
        getUserPreferences(profile.id)
      ]);
      setViews(viewData);
      if (prefs?.preferences?.favorite_count_limit) {
        setFavoriteLimit(prefs.preferences.favorite_count_limit);
      }
    } catch (error) {
      toast.error(`加载数据失败: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadData();
    }
  }, [open, profile?.id]);

  const handleSave = async () => {
    if (!profile?.id) return;
    if (!newViewName.trim()) {
      toast.error('请输入视图名称');
      return;
    }

    setSaving(true);
    try {
      // 获取最大排序号
      const maxOrder = views.length > 0 ? Math.max(...views.map(v => v.sort_order || 0)) : 0;
      
      await createFilterView({
        user_id: profile.id,
        view_name: newViewName.trim(),
        is_public: false,
        is_favorite: false,
        filters: currentFilters,
        sort_order: maxOrder + 1,
      });
      toast.success('保存成功');
      setNewViewName('');
      loadData();
      window.dispatchEvent(new CustomEvent('refresh-favorite-filters'));
    } catch (error) {
      toast.error(`保存失败: ${(error as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteFilterView(id);
      toast.success('删除成功');
      setDeleteId(null);
      setViews(prev => prev.filter(v => v.id !== id));
      window.dispatchEvent(new CustomEvent('refresh-favorite-filters'));
    } catch (error) {
      toast.error(`删除失败: ${(error as Error).message}`);
    }
  };

  const handleToggleFavorite = async (view: FilterView) => {
    try {
      await toggleFavoriteFilterView(view.id, !view.is_favorite);
      toast.success(view.is_favorite ? '已取消常用' : '已设为常用');
      setViews(prev => prev.map(v => v.id === view.id ? { ...v, is_favorite: !view.is_favorite } : v));
      window.dispatchEvent(new CustomEvent('refresh-favorite-filters'));
    } catch (error) {
      toast.error(`操作失败: ${(error as Error).message}`);
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = views.findIndex((v) => v.id === active.id);
      const newIndex = views.findIndex((v) => v.id === over.id);

      const newViews = arrayMove(views, oldIndex, newIndex);
      setViews(newViews);

      // 保存新顺序
      try {
        const updates = newViews.map((view, index) => ({
          id: view.id,
          sort_order: index,
        }));
        await batchUpdateFilterViewOrder(updates);
        window.dispatchEvent(new CustomEvent('refresh-favorite-filters'));
      } catch (error) {
        toast.error('保存排序失败');
        loadData(); // 恢复
      }
    }
  };

  const handleUpdateLimit = async () => {
    if (!profile?.id) return;
    setSavingSettings(true);
    try {
      await updateUserPreferences(profile.id, { favorite_count_limit: favoriteLimit });
      toast.success('设置已保存');
      window.dispatchEvent(new CustomEvent('refresh-favorite-filters'));
    } catch (error) {
      toast.error('保存设置失败');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleLoad = (view: FilterView) => {
    onLoadView(view.filters);
    onOpenChange(false);
    toast.success(`已加载视图: ${view.view_name}`);
  };

  const toggleGroupVisibility = (id: string) => {
    if (!onVisibleGroupsChange) return;
    const newVisible = visibleGroups.includes(id)
      ? visibleGroups.filter(g => g !== id)
      : [...visibleGroups, id];
    onVisibleGroupsChange(newVisible);
  };

  const toggleGroupExpansion = (id: string) => {
    if (!onExpandedGroupsChange) return;
    const newExpanded = expandedGroups.includes(id)
      ? expandedGroups.filter(g => g !== id)
      : [...expandedGroups, id];
    onExpandedGroupsChange(newExpanded);
  };

  const handleToggleAllVisible = () => {
    if (!onVisibleGroupsChange) return;
    const allIds = DEFAULT_FILTER_GROUPS.map(g => g.id);
    if (visibleGroups.length === allIds.length) {
      onVisibleGroupsChange(['basic']); // Always keep at least one visible
    } else {
      onVisibleGroupsChange(allIds);
    }
  };

  const handleToggleAllExpanded = () => {
    if (!onExpandedGroupsChange) return;
    const allIds = DEFAULT_FILTER_GROUPS.map(g => g.id);
    if (expandedGroups.length === allIds.length) {
      onExpandedGroupsChange([]);
    } else {
      onExpandedGroupsChange(allIds);
    }
  };

  const toggleFieldVisibility = (groupId: string, fieldId: string) => {
    
    const currentFields = localVisibleFields[groupId] ?? DEFAULT_FILTER_GROUPS.find(g => g.id === groupId)?.fields.map(f => f.id) ?? [];
    
    
    const newFields = currentFields.includes(fieldId)
      ? currentFields.filter(f => f !== fieldId)
      : [...currentFields, fieldId];
    
      
    setLocalVisibleFields({
      ...localVisibleFields,
      [groupId]: newFields
    });
  };

  const getFilterCount = (filters: PersonQueryParams) => {
    return Object.values(filters).filter(
      (v) => v !== undefined && v !== '' && v !== 'all' && (!Array.isArray(v) || v.length > 0)
    ).length;
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0">
          <DialogHeader className="px-6 py-4 border-b">
            <div className="flex items-center justify-between">
              <DialogTitle className="flex items-center gap-2 text-xl">
                <FolderOpen className="h-6 w-6 text-primary" />
                筛选视图管理与配置
              </DialogTitle>
              <div className="flex items-center gap-2">
                <Label className="text-sm text-muted-foreground mr-1">显示常用限额：</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={1}
                    max={20}
                    className="w-16 h-8 text-sm"
                    value={favoriteLimit}
                    onChange={(e) => setFavoriteLimit(parseInt(e.target.value) || 6)}
                  />
                  <Button size="sm" variant="outline" className="h-8" onClick={handleUpdateLimit} disabled={savingSettings}>
                    {savingSettings ? <Loader2 className="h-3 w-3 animate-spin" /> : '更新'}
                  </Button>
                </div>
              </div>
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
            <DialogDescription className="text-sm text-muted-foreground bg-muted/30 p-3 rounded-lg border">
              在这里您可以保存当前筛选方案，也可以对每个筛选分组的显示、展开状态以及具体的可见字段进行精细化配置。修改后将自动保存并同步。
            </DialogDescription>

            {/* 筛选分组勾选配置 */}
            <div className="p-4 border rounded-lg bg-card space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ListFilter className="h-4 w-4 text-primary" />
                  <Label className="text-sm font-semibold">筛选分组显示与展开配置</Label>
                </div>
                <div className="flex gap-1 md:gap-4">
                   <Button variant="ghost" size="sm" onClick={handleToggleAllVisible} className="h-7 text-xs px-2 hover:bg-primary/10 hover:text-primary transition-colors">
                     全选显示
                   </Button>
                   <Button variant="ghost" size="sm" onClick={handleToggleAllExpanded} className="h-7 text-xs px-2 hover:bg-primary/10 hover:text-primary transition-colors">
                     全选展开
                   </Button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                {DEFAULT_FILTER_GROUPS.map(group => {
                  const isVisible = visibleGroups.includes(group.id);
                  const isExpanded = expandedGroups.includes(group.id);
                  // 使用本地状态而不是 props
                  const groupVisibleFields = localVisibleFields[group.id] ?? group.fields.map(f => f.id);
                  
                  
                  return (
                    <div key={group.id} className="flex flex-col p-2 rounded border bg-muted/10 hover:bg-muted/20 transition-colors group">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold truncate flex-1 mr-2">{group.label}</span>
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1.5 cursor-pointer hover:bg-muted/20 p-1 rounded">
                            <input
                              type="checkbox"
                              checked={isVisible}
                              onChange={() => toggleGroupVisibility(group.id)}
                              className="h-3.5 w-3.5 cursor-pointer"
                            />
                            <span className="text-[10px] text-muted-foreground select-none">显示组</span>
                          </label>
                          {group.id !== 'global_search' && (
                            <label className="flex items-center gap-1.5 cursor-pointer hover:bg-muted/20 p-1 rounded">
                              <input
                                type="checkbox"
                                checked={isExpanded}
                                onChange={() => toggleGroupExpansion(group.id)}
                                className="h-3.5 w-3.5 cursor-pointer"
                              />
                              <span className="text-[10px] text-muted-foreground select-none">展开组</span>
                            </label>
                          )}
                        </div>
                      </div>
                      
                      {/* 内部字段勾选 */}
                      {group.id !== 'global_search' && (
                        <div className="pl-1 space-y-1.5 mt-1 pt-1 border-t border-border/40">
                        <div className="flex items-center justify-between mb-1">
                          <Label className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block">显示字段</Label>
                          <div className="flex items-center gap-2">
                            <button 
                              type="button"
                              onClick={() => {
                                const allFieldIds = group.fields.map(f => f.id);
                                setLocalVisibleFields({
                                  ...localVisibleFields,
                                  [group.id]: allFieldIds
                                });
                              }}
                              className="text-[10px] text-primary hover:underline cursor-pointer bg-transparent border-none p-0"
                            >
                              全选
                            </button>
                            <button 
                              type="button"
                              onClick={() => {
                                setLocalVisibleFields({
                                  ...localVisibleFields,
                                  [group.id]: []
                                });
                              }}
                              className="text-[10px] text-primary hover:underline cursor-pointer bg-transparent border-none p-0"
                            >
                              全不选
                            </button>
                            <button 
                              type="button"
                              onClick={() => {
                                const currentFields = localVisibleFields[group.id] ?? group.fields.map(f => f.id);
                                const allFieldIds = group.fields.map(f => f.id);
                                const invertedFields = allFieldIds.filter(id => !currentFields.includes(id));
                                setLocalVisibleFields({
                                  ...localVisibleFields,
                                  [group.id]: invertedFields
                                });
                              }}
                              className="text-[10px] text-primary hover:underline cursor-pointer bg-transparent border-none p-0"
                            >
                              反选
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                          {group.fields.map(field => {
                            const isChecked = groupVisibleFields.includes(field.id);
                            return (
                              <label 
                                key={field.id} 
                                className="flex items-center gap-1.5 cursor-pointer hover:bg-muted/20 p-1 rounded transition-colors"
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={(e) => {
                                    const currentFields = localVisibleFields[group.id] ?? group.fields.map(f => f.id);
                                    
                                    let newFields;
                                    if (e.target.checked) {
                                      // 勾选：添加字段（如果不存在）
                                      if (!currentFields.includes(field.id)) {
                                        newFields = [...currentFields, field.id];
                                      } else {
                                        newFields = currentFields;
                                      }
                                    } else {
                                      // 取消勾选：移除字段
                                      newFields = currentFields.filter(f => f !== field.id);
                                    }
                                    
                                    
                                    setLocalVisibleFields({
                                      ...localVisibleFields,
                                      [group.id]: newFields
                                    });
                                  }}
                                  className="h-3 w-3 cursor-pointer"
                                />
                                <span className="text-[10px] select-none">{field.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

            {/* 保存当前视图 */}
            <div className="space-y-3 p-4 border rounded-lg">
              <Label className="text-sm font-semibold">保存当前筛选方案</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="输入视图名称（如：退休预警、高学历人才等）"
                  value={newViewName}
                  onChange={(e) => setNewViewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSave();
                  }}
                  className="h-10"
                />
                <Button onClick={handleSave} disabled={saving || !newViewName.trim()} className="h-10">
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-1" />
                  )}
                  保存
                </Button>
              </div>
              <div className="text-xs text-muted-foreground flex items-center gap-1">
                <Badge variant="secondary" className="font-normal">
                  当前筛选条件数：{getFilterCount(currentFilters)}
                </Badge>
                保存后可在上方常用栏快速调用
              </div>
            </div>

            {/* 已保存的视图列表 */}
            <div className="space-y-3">
              <Label className="text-sm font-semibold">所有保存的视图（拖拽可调整排序）</Label>
              {loading ? (
                <div className="flex flex-col items-center justify-center py-12 space-y-3">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">正在加载视图...</p>
                </div>
              ) : views.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground border-2 border-dashed rounded-lg bg-muted/10">
                  <FolderOpen className="h-12 w-12 mb-2 opacity-20" />
                  <p className="text-sm">暂无保存的视图</p>
                </div>
              ) : (
                <ScrollArea className="h-[350px] pr-3">
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext items={views.map(v => v.id)} strategy={verticalListSortingStrategy}>
                      <div className="space-y-2">
                        {views.map((view) => (
                          <SortableFilterItem
                            key={view.id}
                            view={view}
                            onToggleFavorite={handleToggleFavorite}
                            onLoad={handleLoad}
                            onDelete={setDeleteId}
                            getFilterCount={getFilterCount}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                </ScrollArea>
              )}
            </div>
          </div>

          <DialogFooter className="px-6 py-4 border-t bg-muted/10">
            <Button className="w-24" onClick={() => onOpenChange(false)}>
              保存并关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除视图？</AlertDialogTitle>
            <AlertDialogDescription>
              此操作将永久删除该筛选视图，无法恢复。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && handleDelete(deleteId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
