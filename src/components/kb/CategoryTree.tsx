import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Folder, FolderOpen, ChevronRight, ChevronDown, Plus, MoreVertical, Edit, Trash } from 'lucide-react';
import { KBCategory } from '@/types/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

interface CategoryTreeProps {
  categories: KBCategory[];
  selectedId?: string;
  onSelect: (id: string | undefined) => void;
  onAdd?: (parentId?: string) => void;
  onEdit?: (category: KBCategory) => void;
  onDelete?: (id: string) => void;
  editable?: boolean;
}

const CategoryTree: React.FC<CategoryTreeProps> = ({
  categories,
  selectedId,
  onSelect,
  onAdd,
  onEdit,
  onDelete,
  editable = false,
}) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const toggleExpand = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const renderTree = (parentId: string | null = null, level: number = 0) => {
    const items = categories
      .filter(c => c.parent_id === parentId)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

    if (items.length === 0) return null;

    return (
      <div className={cn("space-y-1", level > 0 && "ml-4 border-l border-border/50 pl-2")}>
        {items.map(item => {
          const isExpanded = expanded[item.id];
          const isSelected = selectedId === item.id;
          const hasChildren = categories.some(c => c.parent_id === item.id);

          return (
            <div key={item.id} className="group">
              <div
                className={cn(
                  "flex items-center justify-between py-1.5 px-2 rounded-md cursor-pointer transition-colors",
                  isSelected ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                )}
                onClick={() => onSelect(item.id)}
              >
                <div className="flex items-center gap-1.5 overflow-hidden">
                  <div 
                    onClick={(e) => hasChildren && toggleExpand(e, item.id)}
                    className="w-4 h-4 flex items-center justify-center text-muted-foreground group-hover:text-foreground"
                  >
                    {hasChildren ? (
                      isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />
                    ) : null}
                  </div>
                  {isExpanded ? (
                    <FolderOpen className={cn("w-4 h-4 shrink-0", isSelected ? "text-primary-foreground" : "text-primary")} />
                  ) : (
                    <Folder className={cn("w-4 h-4 shrink-0", isSelected ? "text-primary-foreground" : "text-primary")} />
                  )}
                  <span className="text-sm truncate font-medium">{item.name}</span>
                </div>

                {editable && (
                  <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-6 w-6">
                          <MoreVertical className="w-3.5 h-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-32">
                        <DropdownMenuItem onClick={() => onAdd?.(item.id)}>
                          <Plus className="w-4 h-4 mr-2" /> 新增子类
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onEdit?.(item)}>
                          <Edit className="w-4 h-4 mr-2" /> 编辑
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          className="text-destructive focus:text-destructive" 
                          onClick={() => onDelete?.(item.id)}
                        >
                          <Trash className="w-4 h-4 mr-2" /> 删除
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )}
              </div>
              {isExpanded && renderTree(item.id, level + 1)}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-1">
      <div
        className={cn(
          "flex items-center gap-2 py-1.5 px-2 rounded-md cursor-pointer transition-colors mb-2",
          !selectedId ? "bg-primary text-primary-foreground" : "hover:bg-muted"
        )}
        onClick={() => onSelect(undefined)}
      >
        <Folder className={cn("w-4 h-4 shrink-0", !selectedId ? "text-primary-foreground" : "text-primary")} />
        <span className="text-sm font-medium">全部文档</span>
      </div>
      {renderTree(null)}
    </div>
  );
};

export default CategoryTree;
