import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Star, Trash2, GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { FilterView, PersonQueryParams } from '@/types/types';

interface SortableFilterItemProps {
  view: FilterView;
  onToggleFavorite: (view: FilterView) => void;
  onLoad: (view: FilterView) => void;
  onDelete: (id: string) => void;
  getFilterCount: (filters: PersonQueryParams) => number;
}

export function SortableFilterItem({
  view,
  onToggleFavorite,
  onLoad,
  onDelete,
  getFilterCount,
}: SortableFilterItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: view.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    opacity: isDragging ? 0.5 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-2 p-3 border rounded-lg bg-card hover:bg-muted/50 transition-colors group",
        isDragging && "shadow-lg border-primary/50"
      )}
    >
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing p-1 hover:bg-muted rounded text-muted-foreground shrink-0"
      >
        <GripVertical className="h-4 w-4" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h4 className="font-medium truncate text-sm">{view.view_name}</h4>
          {view.is_favorite && (
            <Star className="h-3 w-3 fill-primary text-primary shrink-0" />
          )}
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <Badge variant="outline" className="text-[10px] h-4 px-1">
            {getFilterCount(view.filters)} 条件
          </Badge>
          <span className="text-[10px] text-muted-foreground">
            {new Date(view.updated_at).toLocaleDateString()}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onToggleFavorite(view)}
          className="h-7 w-7 p-0"
          title={view.is_favorite ? '取消常用' : '设为常用'}
        >
          <Star
            className={cn(
              'h-3.5 w-3.5',
              view.is_favorite
                ? 'fill-primary text-primary'
                : 'text-muted-foreground'
            )}
          />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onLoad(view)}
          className="h-7 px-2 text-xs"
        >
          加载
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDelete(view.id)}
          className="h-7 w-7 p-0 text-destructive hover:text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
