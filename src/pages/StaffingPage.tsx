import { useState, useEffect, useMemo, useCallback, memo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { 
  Plus,
  Edit, 
  Trash2, 
  Search, 
  ChevronRight, 
  ChevronDown,
  X,
  Building2,
  Users2,
  Briefcase,
  Loader2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Network,
  ListFilter,
  Trash,
  GripVertical,
  Upload,
  Download,
  LayoutGrid,
  Table as TableIcon,
  Save,
  Undo,
  Copy,
  PanelLeftClose,
  PanelLeftOpen,
  FileText
} from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import * as XLSX from 'xlsx';
import type { OrgDeptPosition, TreeNode, StaffingQueryParams, CompanyBasicInfo, DepartmentInfo, PositionSetup, CompanyLevel, DepartmentType } from '@/types/types';
import {
  queryStaffingPositions,
  createStaffingPosition,
  updateStaffingPosition,
  deleteStaffingPosition,
  getStaffingTreeData,
  batchDeleteStaffingPositions,
  updateOrganizationsSortOrder,
  updateDepartmentsSortOrder,
  updatePositionsSortOrder,
  createCompany,
  updateCompany,
  deleteCompany,
  getCompanyById,
  getAllCompanies,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentById,
  createPosition,
  updatePosition,
  deletePosition,
  getPositionById,
  getAllStaffingPositions,
  bulkImportStaffingPositions,
  batchUpdateStaffingPositions,
  userConfigAPI,
  getDepartmentsByCompanyId,
  getPositionsByDepartmentId,
  getAllPositionsSetup,
  getAllDepartments
} from '@/db/api';
import { useAuth } from '@/contexts/AuthContext';
import { DataTablePagination } from '@/components/common/DataTablePagination';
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
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

// 高性能可编辑单元格组件
const EditableCell = memo(({ 
  value, 
  onSave, 
  className, 
  type = "text" 
}: { 
  value: any; 
  onSave: (val: any) => void;
  className?: string;
  type?: string;
}) => {
  const [localValue, setLocalValue] = useState(value);
  
  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleBlur = () => {
    let finalValue = localValue;
    if (type === 'number') {
      finalValue = parseInt(localValue) || 0;
    }
    if (finalValue !== value) {
      onSave(finalValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      (e.target as HTMLInputElement).blur();
    }
  };

  return (
    <input
      type={type}
      className={cn("w-full h-10 px-3 bg-transparent border-0 focus:ring-2 focus:ring-primary/30 outline-none text-sm truncate", className)}
      value={localValue}
      onChange={(e) => setLocalValue(e.target.value)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      title={localValue}
    />
  );
});

// 可调整大小的表头组件
const ResizableTableHead = memo(({ 
  title, 
  width, 
  onResize, 
  onResizeEnd,
  className,
  children
}: { 
  title?: string; 
  width: number; 
  onResize: (width: number) => void;
  onResizeEnd: (width: number) => void;
  className?: string;
  children?: React.ReactNode;
}) => {
  const isResizing = useRef(false);
  const startX = useRef(0);
  const startWidth = useRef(0);

  const onMouseDown = (e: React.MouseEvent) => {
    isResizing.current = true;
    startX.current = e.clientX;
    startWidth.current = width;
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    document.body.style.cursor = 'col-resize';
    e.preventDefault();
  };

  const onMouseMove = (e: MouseEvent) => {
    if (!isResizing.current) return;
    const delta = e.clientX - startX.current;
    const newWidth = Math.max(50, startWidth.current + delta);
    onResize(newWidth);
  };

  const onMouseUp = () => {
    if (isResizing.current) {
      isResizing.current = false;
      onResizeEnd(width);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      document.body.style.cursor = 'default';
    }
  };

  return (
    <TableHead 
      className={cn("relative p-0 border-r group select-none h-10 bg-background sticky top-0 z-30 shadow-sm", className)}
      style={{ width: `${width}px`, minWidth: `${width}px` }}
    >
      <div className="flex items-center px-4 h-full truncate w-full font-bold text-xs uppercase tracking-wider text-muted-foreground bg-muted/50">
        {children || title}
      </div>
      <div
        className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-primary/50 transition-colors z-10"
        onMouseDown={onMouseDown}
      />
    </TableHead>
  );
});

// 高性能行组件
const OptimizedGridRow = memo(({ 
  row, 
  index, 
  onUpdateField, 
  onInsertBelow, 
  onCopyBelow, 
  onDelete,
  columnWidths,
  isSelected,
  onSelect
}: { 
  row: OrgDeptPosition; 
  index: number;
  onUpdateField: (id: string, field: string, value: any) => void;
  onInsertBelow: (id: string, index: number) => void;
  onCopyBelow: (id: string, index: number) => void;
  onDelete: (id: string) => void;
  columnWidths: Record<string, number>;
  isSelected: boolean;
  onSelect: (id: string, selected: boolean) => void;
}) => {
  return (
    <TableRow className={cn("hover:bg-primary/5 transition-colors border-b group h-[41px]", isSelected && "bg-primary/10")}>
      <TableCell className={cn(
        "p-0 text-center border-r w-10 min-w-[40px] sticky left-0 z-20 transition-colors",
        isSelected ? "bg-primary/10" : "bg-background group-hover:bg-muted/50"
      )}>
        <Checkbox 
          checked={isSelected} 
          onCheckedChange={(checked) => onSelect(row.id!, !!checked)}
          className="translate-y-[2px]"
        />
      </TableCell>
      <TableCell 
        className="text-center text-xs text-muted-foreground border-r bg-muted/5 p-0 shrink-0"
        style={{ width: `${columnWidths.index}px`, minWidth: `${columnWidths.index}px` }}
      >
        {index + 1}
      </TableCell>
      <TableCell className="p-0 border-r" style={{ width: `${columnWidths.org_name}px`, minWidth: `${columnWidths.org_name}px` }}>
        <EditableCell 
          value={row.org_name} 
          onSave={(val) => onUpdateField(row.id!, 'org_name', val)} 
        />
      </TableCell>
      <TableCell className="p-0 border-r" style={{ width: `${columnWidths.dept_name}px`, minWidth: `${columnWidths.dept_name}px` }}>
        <EditableCell 
          value={row.dept_name} 
          onSave={(val) => onUpdateField(row.id!, 'dept_name', val)} 
        />
      </TableCell>
      <TableCell className="p-0 border-r bg-primary/5" style={{ width: `${columnWidths.position_name}px`, minWidth: `${columnWidths.position_name}px` }}>
        <EditableCell 
          value={row.position_name} 
          className="font-medium"
          onSave={(val) => onUpdateField(row.id!, 'position_name', val)} 
        />
      </TableCell>
      <TableCell className="p-0 border-r" style={{ width: `${columnWidths.planned_count}px`, minWidth: `${columnWidths.planned_count}px` }}>
        <EditableCell 
          value={row.planned_count} 
          type="number"
          className="text-center"
          onSave={(val) => onUpdateField(row.id!, 'planned_count', val)} 
        />
      </TableCell>
      <TableCell className="p-0 border-r" style={{ width: `${columnWidths.actual_count}px`, minWidth: `${columnWidths.actual_count}px` }}>
        <EditableCell 
          value={row.actual_count} 
          type="number"
          className="text-center"
          onSave={(val) => onUpdateField(row.id!, 'actual_count', val)} 
        />
      </TableCell>
      <TableCell className="p-0 border-r flex-1 min-w-0" style={{ width: `${columnWidths.remarks}px`, minWidth: `${columnWidths.remarks}px` }}>
        <EditableCell 
          value={row.remarks || ''} 
          onSave={(val) => onUpdateField(row.id!, 'remarks', val)} 
        />
      </TableCell>
      <TableCell className={cn(
        "p-0 text-center shrink-0 sticky right-0 z-20 border-l transition-colors",
        isSelected ? "bg-primary/10" : "bg-background group-hover:bg-muted/50"
      )} style={{ width: `${columnWidths.actions}px`, minWidth: `${columnWidths.actions}px` }}>
        <div className="flex items-center justify-center gap-0.5 opacity-0 group-hover:opacity-100 transition-all">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-primary"
            title="向下插入行"
            onClick={() => onInsertBelow(row.id!, index)}
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-primary"
            title="向下复制行"
            onClick={() => onCopyBelow(row.id!, index)}
          >
            <Copy className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            title="删除行"
            onClick={() => onDelete(row.id!)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
});

function SortableTreeItem({ 
  node, 
  level, 
  isSelected, 
  isExpanded, 
  hasChildren, 
  onSelect, 
  onToggle,
  onEdit,
  onDelete,
  onAddChild
}: { 
  node: TreeNode, 
  level: number, 
  isSelected: boolean, 
  isExpanded: boolean, 
  hasChildren: boolean, 
  onSelect: (node: TreeNode) => void, 
  onToggle: (id: string) => void,
  onEdit: (node: TreeNode) => void,
  onDelete: (node: TreeNode) => void,
  onAddChild?: (node: TreeNode) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: node.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : 'auto',
  };

  return (
    <div ref={setNodeRef} style={style} className="select-none mb-1">
      <div 
        className={cn(
          "flex items-center py-1.5 px-2 rounded-md cursor-pointer transition-colors group relative",
          isSelected ? "bg-primary text-primary-foreground" : "hover:bg-muted"
        )}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onClick={() => onSelect(node)}
      >
        <div 
          className="w-4 h-4 mr-1 flex items-center justify-center rounded hover:bg-black/5"
          onClick={(e) => {
            if (hasChildren) {
              e.stopPropagation();
              onToggle(node.id);
            }
          }}
        >
          {hasChildren ? (
            isExpanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />
          ) : null}
        </div>
        
        {node.type === 'org' ? (
          <Building2 className={cn("h-4 w-4 mr-2", isSelected ? "text-primary-foreground" : "text-blue-500")} />
        ) : (
          <Users2 className={cn("h-4 w-4 mr-2", isSelected ? "text-primary-foreground" : "text-green-500")} />
        )}
        
        <span className="text-sm font-medium flex-1 break-words whitespace-normal py-0.5 leading-tight">{node.name}</span>
        
        {!isSelected && (
          <Badge variant="outline" className="text-[10px] ml-2 px-1 py-0 h-4 bg-background shrink-0">
            {node.actual_count}/{node.planned_count}
          </Badge>
        )}

        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity ml-1">
          {onAddChild && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-6 w-6" 
              onClick={(e) => { e.stopPropagation(); onAddChild(node); }}
              title="新增下级"
            >
              <Plus className="h-3 w-3" />
            </Button>
          )}
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6" 
            onClick={(e) => { e.stopPropagation(); onEdit(node); }}
            title="编辑"
          >
            <Edit className="h-3 w-3" />
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6 text-destructive hover:text-destructive hover:bg-destructive/10" 
            onClick={(e) => { e.stopPropagation(); onDelete(node); }}
            title="删除"
          >
            <Trash2 className="h-3 w-3" />
          </Button>
          <div 
            {...attributes} 
            {...listeners}
            className="ml-0.5 cursor-grab active:cursor-grabbing p-1"
            onClick={(e) => e.stopPropagation()}
            title="排序"
          >
            <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
          </div>
        </div>
      </div>
    </div>
  );
}

function SortableTableRow({ 
  id, 
  children, 
  isSelected,
  onClick 
}: { 
  id: string, 
  children: React.ReactNode, 
  isSelected: boolean,
  onClick?: () => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : 'auto',
  };

  return (
    <TableRow 
      ref={setNodeRef} 
      style={style} 
      className={cn("hover:bg-muted/50 group relative cursor-pointer", isSelected && "bg-muted")}
      onClick={onClick}
    >
      <TableCell className="w-10">
        <div 
          {...attributes} 
          {...listeners} 
          className="cursor-grab active:cursor-grabbing p-1 text-muted-foreground hover:text-primary transition-colors"
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="h-4 w-4" />
        </div>
      </TableCell>
      {children}
    </TableRow>
  );
}


export default function StaffingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [treeData, setTreeData] = useState<TreeNode[]>([]);
  const [positions, setPositions] = useState<OrgDeptPosition[]>([]);
  const [loading, setLoading] = useState(false);
  const [treeLoading, setTreeLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  
  // 选中的节点
  const [selectedNode, setSelectedNode] = useState<TreeNode | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [treeSearchText, setTreeSearchText] = useState('');
  
  // 列表筛选
  const [searchText, setSearchText] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sortConfig, setSortConfig] = useState<{ field: string; order: 'asc' | 'desc' }>({
    field: 'position_sort_order',
    order: 'asc'
  });

  const [batchEditOpen, setBatchEditOpen] = useState(false);
  const [batchEditField, setBatchEditField] = useState<'org_name' | 'dept_name' | 'planned_count'>('org_name');
  const [batchEditValue, setBatchEditValue] = useState<any>('');

  // 表格模式分页与筛选
  const [excelPage, setExcelPage] = useState(1);
  const [excelPageSize, setExcelPageSize] = useState(20);
  const [excelTotal, setExcelTotal] = useState(0);

  const [filterOrg, setFilterOrg] = useState('all');
  const [filterDept, setFilterDept] = useState('all');
  const [filterPos, setFilterPos] = useState('all');
  const [isCascading, setIsCascading] = useState(() => {
    try {
      const saved = localStorage.getItem('staffing_is_cascading');
      return saved !== null ? saved === 'true' : true;
    } catch (e) {
      return true;
    }
  }); // 默认开启级联

  useEffect(() => {
    localStorage.setItem('staffing_is_cascading', isCascading.toString());
  }, [isCascading]);

  const [isFilterCollapsed, setIsFilterCollapsed] = useState(true);
  
  // 批量选择
  const [selectedExcelIds, setSelectedExcelIds] = useState<string[]>([]);

  
  const [filterDeptOptions, setFilterDeptOptions] = useState<DepartmentInfo[]>([]);
  const [filterPosOptions, setFilterPosOptions] = useState<PositionSetup[]>([]);
  
  // 列宽配置
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({
    index: 50,
    org_name: 320,
    dept_name: 200,
    position_name: 200,
    planned_count: 100,
    actual_count: 100,
    remarks: 300,
    actions: 112
  });

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // 搜索过滤树（记忆化）
  const filteredTreeData = useMemo(() => {
    const filterNodes = (nodes: TreeNode[]): TreeNode[] => {
      return nodes
        .filter(node => node.type !== 'position')
        .map(node => ({
          ...node,
          children: node.children ? filterNodes(node.children) : undefined
        }))
        .filter(node => {
          if (!treeSearchText) return true;
          return node.name.toLowerCase().includes(treeSearchText.toLowerCase()) || 
                 (node.children && node.children.length > 0);
        });
    };
    
    return filterNodes(treeData);
  }, [treeData, treeSearchText]);

  // 当搜索时自动展开匹配的节点
  useEffect(() => {
    if (treeSearchText && filteredTreeData.length > 0) {
      const newExpanded = new Set(expandedNodes);
      const addExpanded = (nodes: TreeNode[]) => {
        nodes.forEach(node => {
          if (node.children && node.children.length > 0) {
            newExpanded.add(node.id);
            addExpanded(node.children);
          }
        });
      };
      addExpanded(filteredTreeData);
      setExpandedNodes(newExpanded);
    }
  }, [treeSearchText, filteredTreeData]);

  // 编辑对话框
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingPosition, setEditingPosition] = useState<Partial<OrgDeptPosition> | null>(null);
  const [isNewPosition, setIsNewPosition] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // 组织管理对话框
  const [orgDialogOpen, setOrgDialogOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState<Partial<CompanyBasicInfo> | null>(null);
  const [isNewOrg, setIsNewOrg] = useState(false);

  // 部门管理对话框
  const [deptDialogOpen, setDeptDialogOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Partial<DepartmentInfo> | null>(null);
  const [isNewDept, setIsNewDept] = useState(false);
  const [parentOrgName, setParentOrgName] = useState('');
  const [companies, setCompanies] = useState<CompanyBasicInfo[]>([]);

  // 导出设置
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [selectedExportUnits, setSelectedExportUnits] = useState<string[]>([]);

  // 删除确认对话框
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isBatchDelete, setIsBatchDelete] = useState(false);
  const [deletingNode, setDeletingNode] = useState<TreeNode | null>(null);

  // 视图模式：tree (标准树形架构) | excel (类Excel表格)
  const [viewMode, setViewMode] = useState<'tree' | 'excel'>('tree');
  const [excelData, setExcelData] = useState<OrgDeptPosition[]>([]);
  const [excelLoading, setExcelLoading] = useState(false);
  const [hasExcelChanges, setHasExcelChanges] = useState(false);
  const [excelDeletedIds, setExcelDeletedIds] = useState<string[]>([]);
  
  // 侧边栏折叠状态与移动端适配
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const isMobile = useIsMobile();
  
  const handleUpdateField = useCallback((id: string, field: string, value: any) => {
    setExcelData(prev => {
      const index = prev.findIndex(item => item.id === id);
      if (index === -1) return prev;
      const newData = [...prev];
      newData[index] = { ...newData[index], [field]: value };
      return newData;
    });
    setHasExcelChanges(true);
  }, []);

  const handleInsertBelow = useCallback((id: string, currentIndex: number) => {
    setExcelData(prev => {
      const actualIdx = prev.findIndex(item => item.id === id);
      const row = prev[actualIdx];
      const newId = `new-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      const newRow: OrgDeptPosition = {
        id: newId,
        org_name: row.org_name,
        dept_name: row.dept_name,
        position_name: '',
        planned_count: 0,
        actual_count: 0,
        remarks: '',
        position_sort_order: row.position_sort_order ? row.position_sort_order + 1 : actualIdx + 1
      };
      const newData = [...prev];
      newData.splice(actualIdx + 1, 0, newRow);
      return newData;
    });
    setHasExcelChanges(true);
  }, []);

  const handleCopyBelow = useCallback((id: string, currentIndex: number) => {
    setExcelData(prev => {
      const actualIdx = prev.findIndex(item => item.id === id);
      const row = prev[actualIdx];
      const newId = `new-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      const newRow: OrgDeptPosition = {
        ...row,
        id: newId,
        position_sort_order: row.position_sort_order ? row.position_sort_order + 1 : actualIdx + 1
      };
      const newData = [...prev];
      newData.splice(actualIdx + 1, 0, newRow);
      return newData;
    });
    setHasExcelChanges(true);
  }, []);

  const handleDeleteRow = useCallback((id: string) => {
    setExcelData(prev => prev.filter(item => item.id !== id));
    if (!id.startsWith('new-')) {
      setExcelDeletedIds(prev => [...prev, id]);
    }
    setHasExcelChanges(true);
  }, []);


  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    if (viewMode !== 'excel') return;
    
    const text = e.clipboardData.getData('text');
    if (!text) return;

    // 解析 Excel/TSV 数据
    const rows = text.split(/\r?\n/).filter(line => line.trim()).map(row => row.split('\t'));
    if (rows.length === 0) return;

    toast.info(`正在处理粘贴：${rows.length} 行数据...`);
    
    // 异步处理以避免 UI 冻结
    setTimeout(() => {
      setExcelData(prev => {
        const newData = [...prev];
        const newRows = rows.map((rowCells, i) => ({
          id: `new-paste-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 5)}`,
          org_name: rowCells[0] || '',
          dept_name: rowCells[1] || '',
          position_name: rowCells[2] || '',
          planned_count: parseInt(rowCells[3]) || 0,
          actual_count: parseInt(rowCells[4]) || 0,
          remarks: rowCells[5] || '',
          position_sort_order: prev.length + i + 1
        }));
        
        return [...newData, ...newRows];
      });
      setHasExcelChanges(true);
      toast.success('粘贴完成');
    }, 0);
  }, [viewMode]);

  // 初始化加载
  useEffect(() => {
    loadTreeData();
  }, []);

  // 节点选中后加载列表
  useEffect(() => {
    loadPositions();
  }, [selectedNode, page, sortConfig]);

  const loadTreeData = useCallback(async (forceRefresh = false) => {
    setTreeLoading(true);
    try {
      const [data, companiesData] = await Promise.all([
        getStaffingTreeData(forceRefresh),
        getAllCompanies()
      ]);
      setTreeData(data);
      setCompanies(companiesData);
      
      // 仅在初始加载且没有选中的节点时执行，使用 ref 或其它方式避免依赖循环
      if (data.length > 0) {
        setSelectedNode(prev => prev || data[0]);
        // 全部默认折叠，不再自动展开第一个节点
      }
    } catch (error) {
      toast.error('加载组织架构树失败');
    } finally {
      setTreeLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // 移除 selectedNode 依赖

  // 加载用户配置（列宽）
  useEffect(() => {
    if (user?.id) {
      userConfigAPI.getConfig(user.id).then(config => {
        if (config?.staffing_table_config) {
          setColumnWidths(prev => ({ ...prev, ...(config.staffing_table_config as any) }));
        }
      });
    }
  }, [user?.id]);

  // 保存列宽配置
  const saveColumnConfig = useCallback(async (newWidths: Record<string, number>) => {
    if (user?.id) {
      try {
        await userConfigAPI.saveConfig({
          user_id: user.id,
          staffing_table_config: newWidths
        });
      } catch (error) {
        console.error('保存列宽配置失败:', error);
      }
    }
  }, [user?.id]);

  // 加载表格数据（分页与筛选）
  const loadExcelData = useCallback(async () => {
    setExcelLoading(true);
    try {
      const filters: StaffingQueryParams = {};
      if (filterOrg !== 'all') {
        const org = companies.find(c => c.id === filterOrg);
        if (org) filters.org_name = org.company_full_name;
      }
      if (filterDept !== 'all') {
        const dept = filterDeptOptions.find(d => d.id === filterDept);
        if (dept) filters.dept_name = dept.department_name;
      }
      if (filterPos !== 'all') {
        const pos = filterPosOptions.find(p => p.id === filterPos);
        if (pos) filters.position_name = pos.position_name;
      }

      const result = await queryStaffingPositions({
        ...filters,
        page: excelPage,
        page_size: excelPageSize,
        sort_field: 'position_sort_order',
        sort_order: 'asc'
      });
      setExcelData(result.data);
      setExcelTotal(result.total);
      setHasExcelChanges(false);
      setExcelDeletedIds([]);
    } catch (error) {
      console.error('加载表格数据失败:', error);
      toast.error('加载表格数据失败');
    } finally {
      setExcelLoading(false);
    }
  }, [excelPage, excelPageSize, filterOrg, filterDept, filterPos, companies, filterDeptOptions, filterPosOptions]);

  // 级联加载逻辑
  useEffect(() => {
    const fetchCascadingData = async () => {
      try {
        if (isCascading) {
          if (filterOrg !== 'all') {
            const depts = await getDepartmentsByCompanyId(filterOrg);
            setFilterDeptOptions(depts);
          } else {
            setFilterDeptOptions([]);
            setFilterDept('all');
          }
        } else {
          // 非级联模式，加载所有部门
          const allDepts = await getAllDepartments();
          setFilterDeptOptions(allDepts);
        }
      } catch (error) {
        console.error('加载部门级联数据失败:', error);
      }
    };
    fetchCascadingData();
  }, [filterOrg, isCascading]);

  useEffect(() => {
    const fetchPosData = async () => {
      try {
        if (isCascading) {
          if (filterDept !== 'all') {
            const positionsData = await getPositionsByDepartmentId(filterDept);
            setFilterPosOptions(positionsData);
          } else {
            setFilterPosOptions([]);
            setFilterPos('all');
          }
        } else {
          // 非级联模式，加载所有岗位
          const allPos = await getAllPositionsSetup();
          setFilterPosOptions(allPos);
        }
      } catch (error) {
        console.error('加载岗位级联数据失败:', error);
      }
    };
    fetchPosData();
  }, [filterDept, isCascading]);

  useEffect(() => {
    if (viewMode === 'excel') {
      loadExcelData();
    }
  }, [viewMode, loadExcelData]);

  const loadPositions = useCallback(async () => {
    if (!selectedNode) return;
    setLoading(true);
    try {
      const filters: StaffingQueryParams = {};
      if (selectedNode.type === 'org') {
        filters.org_name = selectedNode.name;
      } else if (selectedNode.type === 'dept') {
        filters.org_name = selectedNode.org_name;
        filters.dept_name = selectedNode.name;
      }

      if (searchText) {
        filters.position_name = searchText;
      }

      const result = await queryStaffingPositions({
        ...filters,
        page,
        page_size: pageSize,
        sort_field: sortConfig.field,
        sort_order: sortConfig.order
      });
      setPositions(result.data);
      setTotal(result.total);
    } catch (error) {
      console.error('加载岗位失败:', error);
      toast.error('加载岗位数据失败');
    } finally {
      setLoading(false);
    }
  }, [selectedNode, page, pageSize, sortConfig, searchText]);

  const toggleNode = (nodeId: string) => {
    const next = new Set(expandedNodes);
    if (next.has(nodeId)) {
      next.delete(nodeId);
    } else {
      next.add(nodeId);
    }
    setExpandedNodes(next);
  };

  const handleSort = (field: string) => {
    setSortConfig(prev => ({
      field,
      order: prev.field === field && prev.order === 'asc' ? 'desc' : 'asc'
    }));
    setPage(1);
  };

  const getSortIcon = (field: string) => {
    if (sortConfig.field !== field) return <ArrowUpDown className="ml-1 h-3 w-3" />;
    return sortConfig.order === 'asc' ? <ArrowUp className="ml-1 h-3 w-3 text-primary" /> : <ArrowDown className="ml-1 h-3 w-3 text-primary" />;
  };

  const handleSavePosition = async () => {
    if (!editingPosition || isSaving) return;
    if (!editingPosition.org_name || !editingPosition.dept_name || !editingPosition.position_name) {
      toast.error('请填写完整信息');
      return;
    }

    setIsSaving(true);
    try {
      if (isNewPosition) {
        await createStaffingPosition(editingPosition as any);
        toast.success('新增成功');
      } else {
        await updateStaffingPosition(editingPosition.id!, editingPosition as any);
        toast.success('更新成功');
      }
      setEditDialogOpen(false);
      await Promise.all([
        loadPositions(),
        loadTreeData(true)
      ]);
    } catch (error) {
      toast.error('保存失败');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveOrg = async () => {
    if (!editingOrg?.company_full_name || isSaving) {
      toast.error('请输入单位全称');
      return;
    }

    setIsSaving(true);
    try {
      if (isNewOrg) {
        await createCompany(editingOrg as any);
        toast.success('单位新增成功');
      } else {
        await updateCompany(editingOrg.id!, editingOrg);
        toast.success('单位更新成功');
      }
      setOrgDialogOpen(false);
      await loadTreeData(true);
    } catch (error: any) {
      toast.error(`保存失败: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveDept = async () => {
    if (!editingDept?.department_name || !editingDept?.company_id || isSaving) {
      toast.error('请输入完整信息');
      return;
    }

    setIsSaving(true);
    try {
      if (isNewDept) {
        await createDepartment(editingDept as any);
        toast.success('部门新增成功');
      } else {
        await updateDepartment(editingDept.id!, editingDept);
        toast.success('部门更新成功');
      }
      setDeptDialogOpen(false);
      await loadTreeData(true);
    } catch (error: any) {
      toast.error(`保存失败: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      if (isBatchDelete) {
        await batchDeleteStaffingPositions(selectedIds);
        toast.success(`成功删除 ${selectedIds.length} 条记录`);
        setSelectedIds([]);
      } else if (deletingId) {
        if (deletingNode) {
          // If deleting the currently selected node, clear selection
          if (selectedNode && (selectedNode.id === deletingId || (deletingNode.type === 'org' && selectedNode.org_name === deletingNode.name))) {
            setSelectedNode(null);
          }
          
          if (deletingNode.type === 'org') {
            await deleteCompany(deletingId);
            toast.success('单位删除成功');
          } else if (deletingNode.type === 'dept') {
            await deleteDepartment(deletingId);
            toast.success('部门删除成功');
          }
        } else {
          await deleteStaffingPosition(deletingId);
          toast.success('删除成功');
        }
      }
      setDeleteDialogOpen(false);
      setDeletingId(null);
      setDeletingNode(null);
      setIsBatchDelete(false);
      
      // Use await to ensure we wait for the data to be fetched
      await Promise.all([
        loadPositions(),
        loadTreeData(true) // Use forceRefresh=true to bypass cache
      ]);
    } catch (error: any) {
      toast.error(`删除失败: ${error.message}`);
    }
  };

  const onEditNode = async (node: TreeNode) => {
    if (node.type === 'org') {
      const company = await getCompanyById(node.id);
      setEditingOrg(company || { 
        id: node.id, 
        company_full_name: node.name,
        company_level: '一级子公司',
        status: '正常'
      });
      setIsNewOrg(false);
      setOrgDialogOpen(true);
    } else if (node.type === 'dept') {
      const dept = await getDepartmentById(node.id);
      setParentOrgName(node.org_name || '');
      setEditingDept(dept || { 
        id: node.id, 
        department_name: node.name,
        company_id: node.org_name ? companies.find(c => c.company_full_name === node.org_name)?.id : undefined
      });
      setIsNewDept(false);
      setDeptDialogOpen(true);
    }
  };

  const onDeleteNode = (node: TreeNode) => {
    setDeletingId(node.id);
    setDeletingNode(node);
    setIsBatchDelete(false);
    setDeleteDialogOpen(true);
  };

  const onAddChildToNode = (node: TreeNode) => {
    if (node.type === 'org') {
      setParentOrgName(node.name);
      setEditingDept({
        company_id: node.id,
        department_name: '',
        department_type: '职能部门',
        staffing_quota: 0,
        actual_staff_count: 0,
        planned_mid_level_count: 0,
        actual_mid_level_count: 0,
        status: '正常',
        sort_order: 999
      });
      setIsNewDept(true);
      setDeptDialogOpen(true);
    }
  };

  const handleExport = () => {
    setSelectedExportUnits(companies.map(c => c.company_full_name));
    setExportDialogOpen(true);
  };

  const performExport = async () => {
    if (selectedExportUnits.length === 0) {
      toast.error('请选择要导出的单位');
      return;
    }

    try {
      const allData = await getAllStaffingPositions();
      const filteredData = allData.filter(item => selectedExportUnits.includes(item.org_name));
      
      if (filteredData.length === 0) {
        toast.info('所选单位没有岗位编制数据');
        return;
      }

      const exportData = filteredData.map(item => ({
        '单位名称': item.org_name,
        '部门名称': item.dept_name,
        '岗位名称': item.position_name,
        '编制人数': item.planned_count,
        '在岗人数': item.actual_count,
        '备注': item.remarks || ''
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "岗位编制");
      XLSX.writeFile(workbook, "组织架构岗位编制.xlsx");
      toast.success('导出成功');
      setExportDialogOpen(false);
    } catch (error) {
      toast.error('导出失败');
      console.error(error);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[];

        const formattedData = jsonData.map(item => ({
          org_name: String(item['单位名称'] || '').trim(),
          dept_name: String(item['部门名称'] || '').trim(),
          position_name: String(item['岗位名称'] || '').trim(),
          planned_count: Number(item['编制人数']) || 0,
          actual_count: Number(item['在岗人数']) || 0,
          remarks: String(item['备注'] || '').trim()
        })).filter(item => item.org_name && item.dept_name && item.position_name);

        if (formattedData.length === 0) {
          toast.error('未识别到有效数据，请确保包含：单位名称、部门名称、岗位名称、编制人数、在岗人数');
          return;
        }

        const result = await bulkImportStaffingPositions(formattedData);
        if (result.failed > 0) {
          toast.warning(`导入完成。成功: ${result.success}, 失败: ${result.failed}`);
        } else {
          toast.success(`导入成功，共 ${result.success} 条记录`);
        }
        
        loadTreeData();
        loadPositions();
      } catch (error) {
        toast.error('导入失败，请检查文件格式');
        console.error(error);
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = ''; // Reset input
  };

  const handleTreeDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    // 辅助函数寻找节点及其所属集合
    const findNodeAndSiblings = (nodes: TreeNode[]): [TreeNode | null, TreeNode | null, TreeNode[]] => {
      let a: TreeNode | null = null;
      let o: TreeNode | null = null;
      for (const node of nodes) {
        if (node.id === activeId) a = node;
        if (node.id === overId) o = node;
      }
      if (a && o) return [a, o, nodes];
      
      for (const node of nodes) {
        if (node.children) {
          const [foundA, foundO, siblings] = findNodeAndSiblings(node.children);
          if (foundA && foundO) return [foundA, foundO, siblings];
        }
      }
      return [null, null, []];
    };

    const [a, o, siblings] = findNodeAndSiblings(treeData);
    if (!a || !o) return;

    const oldIndex = siblings.findIndex(n => n.id === activeId);
    const newIndex = siblings.findIndex(n => n.id === overId);
    const newSiblings = arrayMove(siblings, oldIndex, newIndex);

    // 递归更新树状态
    const updateNodesRecursive = (nodes: TreeNode[]): TreeNode[] => {
      if (nodes === siblings) return newSiblings;
      return nodes.map(node => ({
        ...node,
        children: node.children ? updateNodesRecursive(node.children) : undefined
      }));
    };
    setTreeData(updateNodesRecursive(treeData));

    // 同步到数据库
    try {
      const sortData = newSiblings.map((node, index) => ({ id: node.id, sort_order: index + 1 }));
      if (a.type === 'org') {
        await updateOrganizationsSortOrder(sortData);
      } else if (a.type === 'dept') {
        await updateDepartmentsSortOrder(sortData);
      }
      toast.success('排序已更新');
    } catch (error) {
      toast.error('保存排序失败');
    }
  };

  const handleTableDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = positions.findIndex(p => p.id === active.id);
    const newIndex = positions.findIndex(p => p.id === over.id);
    const newPositions = arrayMove(positions, oldIndex, newIndex);

    setPositions(newPositions);

    try {
      const sortData = newPositions.map((p, index) => ({ id: p.id!, sort_order: index + 1 }));
      await updatePositionsSortOrder(sortData);
      toast.success('岗位排序已更新');
    } catch (error) {
      toast.error('保存排序失败');
    }
  };

  // 递归渲染树节点
  const renderTreeNodes = (nodes: TreeNode[], level = 0) => {
    return (
      <SortableContext 
        items={nodes.map(n => n.id)} 
        strategy={verticalListSortingStrategy}
      >
        {nodes
          .map(node => {
            const hasChildren = node.children && node.children.filter(c => c.type !== 'position').length > 0;
            
            return (
              <div key={node.id}>
                <SortableTreeItem
                  node={node}
                  level={level}
                  isSelected={selectedNode?.id === node.id}
                  isExpanded={expandedNodes.has(node.id)}
                  hasChildren={!!hasChildren}
                  onSelect={setSelectedNode}
                  onToggle={toggleNode}
                  onEdit={onEditNode}
                  onDelete={onDeleteNode}
                  onAddChild={node.type === 'org' ? onAddChildToNode : undefined}
                />
                {hasChildren && expandedNodes.has(node.id) && (
                  <div className="mt-0.5">
                    {renderTreeNodes(node.children!, level + 1)}
                  </div>
                )}
              </div>
            );
          })
        }
      </SortableContext>
    );
  };

  return (
    <>
      <div className="flex flex-col h-[calc(100vh-120px)] md:h-[calc(100vh-140px)] gap-4 overflow-hidden">
      {/* 顶部工具栏 */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-background p-2 rounded-lg border shadow-sm gap-2">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {viewMode === 'tree' && isMobile && (
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="h-8 w-8">
                  <Network className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 w-[300px]">
                <SheetHeader className="p-4 border-b">
                  <SheetTitle>组织架构</SheetTitle>
                </SheetHeader>
                <div className="flex flex-col h-full overflow-hidden">
                  <div className="p-4">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="搜索单位/部门..."
                        className="pl-8 h-9"
                        value={treeSearchText}
                        onChange={(e) => setTreeSearchText(e.target.value)}
                      />
                    </div>
                  </div>
                  <ScrollArea className="flex-1">
                    <div className="p-4 pt-0">
                      {treeLoading ? (
                        <div className="flex flex-col items-center justify-center h-40 gap-2 text-muted-foreground">
                          <Loader2 className="h-6 w-6 animate-spin text-primary" />
                          <span className="text-xs">加载架构中...</span>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {renderTreeNodes(filteredTreeData)}
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </div>
              </SheetContent>
            </Sheet>
          )}
          
          <div className="flex p-1 bg-muted rounded-md shrink-0">
            <Button 
              variant={viewMode === 'tree' ? 'secondary' : 'ghost'} 
              size="sm" 
              className={cn("h-8 gap-2 px-3", viewMode === 'tree' && "bg-background shadow-sm")}
              onClick={() => setViewMode('tree')}
            >
              <LayoutGrid className="h-4 w-4" />
              <span className="hidden xs:inline">架构视图</span>
            </Button>
            <Button 
              variant={viewMode === 'excel' ? 'secondary' : 'ghost'} 
              size="sm" 
              className={cn("h-8 gap-2 px-3", viewMode === 'excel' && "bg-background shadow-sm")}
              onClick={() => setViewMode('excel')}
            >
              <TableIcon className="h-4 w-4" />
              <span className="hidden xs:inline">类Excel编辑</span>
            </Button>
          </div>
          
        </div>
        
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          {viewMode === 'excel' && (
            <>
              {hasExcelChanges && (
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="hidden sm:inline-flex text-amber-600 bg-amber-50 border-amber-200">
                    未保存
                  </Badge>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-8 gap-1"
                    onClick={() => loadExcelData()}
                  >
                    <Undo className="h-4 w-4" />
                    <span className="hidden sm:inline">放弃</span>
                  </Button>
                  <Button 
                    variant="default" 
                    size="sm" 
                    className="h-8 gap-1"
                    disabled={excelLoading}
                    onClick={async () => {
                      setExcelLoading(true);
                      try {
                        if (excelDeletedIds.length > 0) {
                          await batchDeleteStaffingPositions(excelDeletedIds.filter(id => !id.startsWith('new-')));
                        }
                        await batchUpdateStaffingPositions(excelData);
                        toast.success('保存成功');
                        setHasExcelChanges(false);
                        setExcelDeletedIds([]);
                        loadTreeData(true);
                        loadExcelData();
                      } catch (error: any) {
                        toast.error(error.message);
                      } finally {
                        setExcelLoading(false);
                      }
                    }}
                  >
                    {excelLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    <span className="hidden sm:inline">全部保存</span>
                  </Button>
                </div>
              )}
              <Button variant="outline" size="sm" className="h-8 gap-1" onClick={handleExport}>
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">导出</span>
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 flex gap-4 overflow-hidden min-h-0">
        {viewMode === 'tree' ? (
          <>
            {/* 左侧：组织架构树 (桌面端) */}
            {!isMobile && (
              <Card className={cn(
                "flex flex-col shrink-0 overflow-hidden border shadow-sm transition-all duration-300",
                sidebarCollapsed ? "w-12" : "w-[540px]"
              )}>
                <CardHeader className={cn("p-4 pb-2 border-b bg-muted/20", sidebarCollapsed && "p-2 items-center")}>
                  {sidebarCollapsed ? (
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSidebarCollapsed(false)}>
                      <PanelLeftOpen className="h-4 w-4" />
                    </Button>
                  ) : (
                    <>
                      <CardTitle className="text-lg flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Network className="h-5 w-5 text-primary" />
                          <span className="truncate">组织架构</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-7 w-7" 
                            onClick={() => setSidebarCollapsed(true)}
                          >
                            <PanelLeftClose className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-7 w-7 hover:bg-primary/10 hover:text-primary" 
                            onClick={() => {
                              setParentOrgName('');
                              setEditingOrg({
                                company_full_name: '',
                                company_short_name: '',
                                company_level: '一级子公司',
                                status: '正常',
                                sort_order: 999
                              });
                              setIsNewOrg(true);
                              setOrgDialogOpen(true);
                            }}
                            title="新增单位"
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardTitle>
                      <div className="relative mt-2">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="搜索..."
                          className="pl-8 h-8 text-xs bg-background"
                          value={treeSearchText}
                          onChange={(e) => setTreeSearchText(e.target.value)}
                        />
                      </div>
                    </>
                  )}
                </CardHeader>
                {!sidebarCollapsed && (
                  <CardContent className="p-0 flex-1 overflow-hidden min-h-0">
                    <ScrollArea className="h-full">
                      <div className="p-3">
                        {treeLoading ? (
                          <div className="flex flex-col items-center justify-center h-40 gap-2 text-muted-foreground">
                            <Loader2 className="h-6 w-6 animate-spin text-primary" />
                            <span className="text-xs text-balance text-center">加载架构中...</span>
                          </div>
                        ) : filteredTreeData.length > 0 ? (
                          <div className="space-y-1">
                            <DndContext 
                              sensors={sensors}
                              collisionDetection={closestCenter}
                              onDragEnd={handleTreeDragEnd}
                            >
                              {renderTreeNodes(filteredTreeData)}
                            </DndContext>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center h-40 gap-2 text-muted-foreground">
                            <Search className="h-6 w-6 opacity-20" />
                            <span className="text-xs">未发现组织数据</span>
                            <Button 
                              variant="link" 
                              size="sm" 
                              className="h-auto p-0 text-xs"
                              onClick={() => loadTreeData(true)}
                            >
                              刷新数据
                            </Button>
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  </CardContent>
                )}
              </Card>
            )}

            {/* 右侧：岗位列表 */}
            <div className="flex-1 flex flex-col gap-4 min-w-0 h-full">
        <Card className="flex flex-col h-full overflow-hidden">
          <CardHeader className="p-4 pb-2 border-b">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle className="text-xl">
                    {selectedNode?.name || '岗位编制管理'}
                  </CardTitle>
                  {selectedNode && (
                    <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">
                      {selectedNode.type === 'org' ? '单位' : '部门'}
                    </Badge>
                  )}
                </div>
                <CardDescription className="mt-1">
                  {selectedNode ? `管理 ${selectedNode.name} 下的岗位编制信息` : '请在左侧选择组织或部门'}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => navigate('/staffing-quotas')}
                  className="gap-2"
                >
                  <FileText className="h-4 w-4" />
                  岗位说明书库
                </Button>
                {selectedIds.length > 0 && (
                  <Button 
                    variant="destructive" 
                    size="sm"
                    onClick={() => {
                      setIsBatchDelete(true);
                      setDeleteDialogOpen(true);
                    }}
                  >
                    <Trash className="h-4 w-4 mr-2" />
                    批量删除 ({selectedIds.length})
                  </Button>
                )}
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleExport}
                >
                  <Download className="h-4 w-4 mr-2" />
                  导出
                </Button>
                <div className="relative">
                  <input
                    id="staffing-import-input"
                    type="file"
                    className="hidden"
                    accept=".xlsx, .xls"
                    onChange={handleImport}
                  />
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => document.getElementById('staffing-import-input')?.click()}
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    导入
                  </Button>
                </div>
                <Button 
                  size="sm" 
                  onClick={() => {
                    setIsNewPosition(true);
                    setEditingPosition({
                      org_name: selectedNode?.org_name || (selectedNode?.type === 'org' ? selectedNode.name : ''),
                      dept_name: selectedNode?.type === 'dept' ? selectedNode.name : '',
                      planned_count: 0,
                      actual_count: 0
                    });
                    setEditDialogOpen(true);
                  }}
                  disabled={!selectedNode}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  新增岗位
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-4 pb-2">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="搜索岗位名称..."
                  className="pl-8 h-9"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadPositions()}
                />
              </div>
              <Button variant="outline" size="sm" onClick={loadPositions}>
                搜索
              </Button>
            </div>
          </CardHeader>
          
          <CardContent className="p-0 flex-1 overflow-hidden flex flex-col">
            <div className="flex-1 min-h-0 overflow-auto">
              <Table containerClassName="overflow-visible">
                <TableHeader className="sticky top-0 bg-background z-30 shadow-sm">
                  <TableRow>
                    <TableHead className="w-10 sticky top-0 bg-background z-30"></TableHead>
                    <TableHead className="w-10 sticky top-0 bg-background z-30">
                      <Checkbox 
                        checked={positions.length > 0 && selectedIds.length === positions.length}
                        onCheckedChange={(checked) => {
                          if (checked) setSelectedIds(positions.map(p => p.id!));
                          else setSelectedIds([]);
                        }}
                      />
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer hover:text-primary transition-colors sticky top-0 bg-background z-30"
                      onClick={() => handleSort('position_name')}
                    >
                      <div className="flex items-center">岗位名称 {getSortIcon('position_name')}</div>
                    </TableHead>
                    {selectedNode?.type === 'org' && (
                      <TableHead 
                        className="cursor-pointer hover:text-primary transition-colors sticky top-0 bg-background z-30"
                        onClick={() => handleSort('dept_name')}
                      >
                        <div className="flex items-center">所属部门 {getSortIcon('dept_name')}</div>
                      </TableHead>
                    )}
                    <TableHead 
                      className="cursor-pointer hover:text-primary transition-colors text-center sticky top-0 bg-background z-30"
                      onClick={() => handleSort('planned_count')}
                    >
                      <div className="flex items-center justify-center">编制数 {getSortIcon('planned_count')}</div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer hover:text-primary transition-colors text-center sticky top-0 bg-background z-30"
                      onClick={() => handleSort('actual_count')}
                    >
                      <div className="flex items-center justify-center">在岗人数 {getSortIcon('actual_count')}</div>
                    </TableHead>
                    <TableHead className="text-center sticky top-0 bg-background z-30">缺口</TableHead>
                    <TableHead className="text-right pr-6 sticky top-0 bg-background z-30">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-40 text-center">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Loader2 className="h-8 w-8 animate-spin text-primary" />
                          <span className="text-sm text-muted-foreground">正在加载数据...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : positions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-40 text-center text-muted-foreground">
                        暂无岗位数据
                      </TableCell>
                    </TableRow>
                  ) : (
                    <DndContext 
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={handleTableDragEnd}
                    >
                      <SortableContext 
                        items={positions.map(p => p.id!)} 
                        strategy={verticalListSortingStrategy}
                      >
                        {positions.map((pos) => {
                          const gap = (pos.planned_count || 0) - (pos.actual_count || 0);
                          return (
                            <SortableTableRow 
                              key={pos.id} 
                              id={pos.id!} 
                              isSelected={selectedIds.includes(pos.id!)}
                              onClick={() => {}} // Optional: handle row click
                            >
                              <TableCell>
                                <Checkbox 
                                  checked={selectedIds.includes(pos.id!)}
                                  onCheckedChange={(checked) => {
                                    if (checked) setSelectedIds([...selectedIds, pos.id!]);
                                    else setSelectedIds(selectedIds.filter(id => id !== pos.id!));
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                />
                              </TableCell>
                              <TableCell className="font-medium">
                                <div className="flex items-center gap-2">
                                  <Briefcase className="h-4 w-4 text-muted-foreground" />
                                  {pos.position_name}
                                </div>
                              </TableCell>
                              {selectedNode?.type === 'org' && (
                                <TableCell>{pos.dept_name}</TableCell>
                              )}
                              <TableCell className="text-center font-bold">{pos.planned_count}</TableCell>
                              <TableCell className="text-center">{pos.actual_count}</TableCell>
                              <TableCell className="text-center">
                                {gap > 0 ? (
                                  <Badge variant="outline" className="text-orange-600 bg-orange-50 border-orange-200">
                                    缺 {gap}
                                  </Badge>
                                ) : gap < 0 ? (
                                  <Badge variant="outline" className="text-red-600 bg-red-50 border-red-200">
                                    超 {Math.abs(gap)}
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="text-green-600 bg-green-50 border-green-200">
                                    满编
                                  </Badge>
                                )}
                              </TableCell>
                              <TableCell className="text-right pr-4">
                                <div className="flex justify-end gap-1">
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-8 w-8 text-primary hover:bg-primary/10"
                                    title="岗位说明书"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      navigate(`/staffing-quotas?position=${pos.position_name}&org=${pos.org_name}&dept=${pos.dept_name}`);
                                    }}
                                  >
                                    <FileText className="h-4 w-4" />
                                  </Button>
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-8 w-8 text-primary hover:bg-primary/10"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditingPosition(pos);
                                      setIsNewPosition(false);
                                      setEditDialogOpen(true);
                                    }}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-8 w-8 text-destructive hover:bg-destructive/10"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setDeletingId(pos.id!);
                                      setDeleteDialogOpen(true);
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </SortableTableRow>
                          );
                        })}
                      </SortableContext>
                    </DndContext>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
          <div className="p-2 border-t bg-muted/20">
            <DataTablePagination
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={setPage}
            />
          </div>
        </Card>
      </div>
    </>
  ) : (
    <Card className="flex-1 flex flex-col overflow-hidden border-0 shadow-lg bg-card/50 backdrop-blur-sm">
      <CardHeader className="p-4 py-3 bg-muted/30 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TableIcon className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">批量数据编辑模式</CardTitle>
            <div 
              className="ml-6 flex items-center gap-2 text-sm font-medium cursor-pointer hover:text-primary transition-colors group select-none"
              onClick={() => setIsFilterCollapsed(!isFilterCollapsed)}
            >
              <ListFilter className={cn("h-4 w-4 transition-colors", !isFilterCollapsed && "text-primary")} />
              <span>数据筛选</span>
              {isFilterCollapsed && (
                 <span className="text-xs text-muted-foreground font-normal ml-2">
                   模式: {isCascading ? '级联' : '独立'}
                 </span>
              )}
              <div className={cn("transition-transform duration-200", !isFilterCollapsed && "rotate-180")}>
                <ChevronDown className="h-4 w-4" />
              </div>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-0 overflow-hidden relative flex flex-col">
        {/* 批量操作工具栏 */}
        {selectedExcelIds.length > 0 && (
          <div className="bg-primary/5 border-b px-4 py-2 flex items-center justify-between animate-in slide-in-from-top duration-200">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">已选中 <span className="text-primary font-bold">{selectedExcelIds.length}</span> 条记录</span>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-7 text-xs"
                onClick={() => setSelectedExcelIds([])}
              >
                取消选择
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                className="h-7 text-xs gap-1"
                onClick={() => setBatchEditOpen(true)}
              >
                <Edit className="h-3 w-3" />
                批量编辑
              </Button>
              <Button 
                variant="destructive" 
                size="sm" 
                className="h-7 text-xs gap-1"
                onClick={() => {
                  setExcelData(prev => prev.filter(item => !selectedExcelIds.includes(item.id!)));
                  setExcelDeletedIds(prev => [...prev, ...selectedExcelIds.filter(id => !id.startsWith('new-'))]);
                  setSelectedExcelIds([]);
                  setHasExcelChanges(true);
                  toast.success(`已删除 ${selectedExcelIds.length} 条记录`);
                }}
              >
                <Trash2 className="h-3 w-3" />
                批量删除
              </Button>
            </div>
          </div>
        )}
        {/* 筛选栏 */}
        {!isFilterCollapsed && (
          <div className="border-b bg-muted/20 px-4 py-3 flex items-center gap-4 flex-wrap animate-in fade-in slide-in-from-top-1 duration-200">
            <div className="flex items-center gap-2 pr-4 border-r border-muted-foreground/10">
              <Label className="text-xs text-muted-foreground shrink-0">模式</Label>
              <div className="flex bg-background rounded-md border p-0.5">
                <Button
                  variant={isCascading ? "secondary" : "ghost"}
                  size="sm"
                  className="h-7 px-3 text-xs"
                  onClick={(e) => { e.stopPropagation(); setIsCascading(true); }}
                >
                  级联
                </Button>
                <Button
                  variant={!isCascading ? "secondary" : "ghost"}
                  size="sm"
                  className="h-7 px-3 text-xs"
                  onClick={(e) => { e.stopPropagation(); setIsCascading(false); }}
                >
                  独立
                </Button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground shrink-0">单位</Label>
              <Select value={filterOrg} onValueChange={(val) => {
                setFilterOrg(val);
                if (isCascading) {
                  setFilterDept('all');
                  setFilterPos('all');
                }
              }}>
                <SelectTrigger className="w-[180px] h-8 text-xs">
                  <SelectValue placeholder="全部单位" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部单位</SelectItem>
                  {companies.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.company_full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground shrink-0">部门</Label>
              <Select value={filterDept} onValueChange={(val) => {
                setFilterDept(val);
                if (isCascading) setFilterPos('all');
              }} disabled={isCascading && filterOrg === 'all'}>
                <SelectTrigger className="w-[180px] h-8 text-xs">
                  <SelectValue placeholder="全部部门" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部部门</SelectItem>
                  {filterDeptOptions.map(d => (
                    <SelectItem key={d.id} value={d.id}>{d.department_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground shrink-0">岗位</Label>
              <Select value={filterPos} onValueChange={setFilterPos} disabled={isCascading && filterDept === 'all'}>
                <SelectTrigger className="w-[180px] h-8 text-xs">
                  <SelectValue placeholder="全部岗位" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部岗位</SelectItem>
                  {filterPosOptions.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.position_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <Button size="sm" className="h-8 text-xs" onClick={(e) => { 
                e.stopPropagation(); 
                setExcelPage(1); 
                loadExcelData(); 
              }}>
                <Search className="h-3 w-3 mr-1" />
                查询
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="h-8 text-xs gap-1"
                onClick={() => {
                  setFilterOrg('all');
                  setFilterDept('all');
                  setFilterPos('all');
                  setExcelPage(1);
                }}
              >
                <X className="h-3 w-3" />
                清空筛选
              </Button>
            </div>
          </div>
        )}
        
        <div 
          className="flex-1 min-h-0 overflow-auto scroll-smooth"
        >
          <div className="min-w-[1200px]">
            <Table 
              className="border-collapse border-0"
              containerClassName="overflow-visible"
            >
              <TableHeader className="sticky top-0 z-30 shadow-sm">
                <TableRow className="hover:bg-transparent border-b bg-background">
                  <TableHead className="w-10 min-w-[40px] p-0 text-center border-r sticky left-0 top-0 bg-background z-40 shadow-sm">
                    <div className="flex items-center justify-center h-full w-full bg-muted/30">
                      <Checkbox 
                        checked={excelData.length > 0 && selectedExcelIds.length === excelData.length}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedExcelIds(excelData.map(r => r.id!));
                          } else {
                            setSelectedExcelIds([]);
                          }
                        }}
                        className="translate-y-[2px]"
                      />
                    </div>
                  </TableHead>
                  <ResizableTableHead 
                    title="#" 
                    width={columnWidths.index} 
                    onResize={(w) => setColumnWidths(prev => ({ ...prev, index: w }))}
                    onResizeEnd={saveColumnConfig}
                    className="text-center"
                  />
                  <ResizableTableHead 
                    title="单位名称" 
                    width={columnWidths.org_name} 
                    onResize={(w) => setColumnWidths(prev => ({ ...prev, org_name: w }))}
                    onResizeEnd={saveColumnConfig}
                  />
                  <ResizableTableHead 
                    title="部门名称" 
                    width={columnWidths.dept_name} 
                    onResize={(w) => setColumnWidths(prev => ({ ...prev, dept_name: w }))}
                    onResizeEnd={saveColumnConfig}
                  />
                  <ResizableTableHead 
                    title="岗位名称" 
                    width={columnWidths.position_name} 
                    onResize={(w) => setColumnWidths(prev => ({ ...prev, position_name: w }))}
                    onResizeEnd={saveColumnConfig}
                    className="font-bold text-primary"
                  />
                  <ResizableTableHead 
                    title="编制人数" 
                    width={columnWidths.planned_count} 
                    onResize={(w) => setColumnWidths(prev => ({ ...prev, planned_count: w }))}
                    onResizeEnd={saveColumnConfig}
                    className="text-center"
                  />
                  <ResizableTableHead 
                    title="在岗人数" 
                    width={columnWidths.actual_count} 
                    onResize={(w) => setColumnWidths(prev => ({ ...prev, actual_count: w }))}
                    onResizeEnd={saveColumnConfig}
                    className="text-center"
                  />
                  <ResizableTableHead 
                    title="备注" 
                    width={columnWidths.remarks} 
                    onResize={(w) => setColumnWidths(prev => ({ ...prev, remarks: w }))}
                    onResizeEnd={saveColumnConfig}
                  />
                  <ResizableTableHead 
                    title="操作" 
                    width={columnWidths.actions} 
                    onResize={(w) => setColumnWidths(prev => ({ ...prev, actions: w }))}
                    onResizeEnd={saveColumnConfig}
                    className="text-center sticky right-0 top-0 bg-background z-40 border-l shadow-sm"
                  />
                </TableRow>
              </TableHeader>
              <TableBody>
                {excelLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-64 text-center">
                      <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                        <Loader2 className="h-8 w-8 animate-spin" />
                        <span>正在加载数据...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : excelData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                      未找到匹配数据
                    </TableCell>
                  </TableRow>
                ) : (
                  <>
                    {excelData.map((row, idx) => (
                      <OptimizedGridRow
                        key={row.id}
                        row={row}
                        index={idx}
                        onUpdateField={handleUpdateField}
                        onInsertBelow={handleInsertBelow}
                        onCopyBelow={handleCopyBelow}
                        onDelete={handleDeleteRow}
                        columnWidths={columnWidths}
                        isSelected={selectedExcelIds.includes(row.id!)}
                        onSelect={(id, checked) => {
                          setSelectedExcelIds(prev => 
                            checked ? [...prev, id] : prev.filter(i => i !== id)
                          );
                        }}
                      />
                    ))}
                  </>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
        <div className="p-2 border-t bg-muted/20 flex items-center justify-between px-4 gap-4 overflow-x-auto">
          <div className="flex-1">
            <DataTablePagination
              page={excelPage}
              pageSize={excelPageSize}
              total={excelTotal}
              onPageChange={setExcelPage}
              onPageSizeChange={setExcelPageSize}
            />
          </div>
          {hasExcelChanges && (
            <Button 
              size="sm" 
              className="h-9 px-6 gap-2 shrink-0 shadow-lg"
              disabled={excelLoading}
              onClick={async () => {
                setExcelLoading(true);
                try {
                  if (excelDeletedIds.length > 0) {
                    await batchDeleteStaffingPositions(excelDeletedIds.filter(id => !id.startsWith('new-')));
                  }
                  await batchUpdateStaffingPositions(excelData);
                  toast.success('更改已保存');
                  setHasExcelChanges(false);
                  setExcelDeletedIds([]);
                  loadTreeData(true);
                  loadExcelData();
                } catch (error: any) {
                  toast.error(error instanceof Error ? error.message : '保存失败');
                } finally {
                  setExcelLoading(false);
                }
              }}
            >
              {excelLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              保存修改
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )}
      </div>
      </div>


      {/* 编辑岗位编制对话框 */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{isNewPosition ? '新增岗位编制' : '编辑岗位编制'}</DialogTitle>
            <DialogDescription>
              请输入岗位基本信息及编制人数。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">所属单位</Label>
              <Input 
                className="col-span-3 bg-muted" 
                value={editingPosition?.org_name || ''} 
                readOnly
                disabled
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">所属部门</Label>
              <Input 
                className={cn("col-span-3", selectedNode?.type === 'dept' && "bg-muted")}
                value={editingPosition?.dept_name || ''} 
                onChange={(e) => setEditingPosition({...editingPosition!, dept_name: e.target.value})}
                placeholder="所属部门名称"
                readOnly={!!(selectedNode?.type === 'dept')}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">岗位名称</Label>
              <Input 
                className="col-span-3" 
                value={editingPosition?.position_name || ''} 
                onChange={(e) => setEditingPosition({...editingPosition!, position_name: e.target.value})}
                placeholder="岗位名称"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">编制人数</Label>
              <Input 
                type="number"
                className="col-span-3" 
                value={editingPosition?.planned_count || 0} 
                onChange={(e) => setEditingPosition({...editingPosition!, planned_count: parseInt(e.target.value) || 0})}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">在岗人数</Label>
              <Input 
                type="number"
                className="col-span-3" 
                value={editingPosition?.actual_count || 0} 
                onChange={(e) => setEditingPosition({...editingPosition!, actual_count: parseInt(e.target.value) || 0})}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)} disabled={isSaving}>取消</Button>
            <Button onClick={handleSavePosition} disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 单位编辑对话框 */}
      <Dialog open={orgDialogOpen} onOpenChange={setOrgDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{isNewOrg ? '新增单位' : '编辑单位'}</DialogTitle>
            <DialogDescription>填写单位基本信息</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="company_full_name" className="text-right text-xs">单位全称</Label>
              <Input
                id="company_full_name"
                className="col-span-3"
                value={editingOrg?.company_full_name || ''}
                onChange={(e) => setEditingOrg({ ...editingOrg!, company_full_name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="company_short_name" className="text-right text-xs">单位简称</Label>
              <Input
                id="company_short_name"
                className="col-span-3"
                value={editingOrg?.company_short_name || ''}
                onChange={(e) => setEditingOrg({ ...editingOrg!, company_short_name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="company_level" className="text-right text-xs">单位层级</Label>
              <Select 
                value={editingOrg?.company_level || '一级子公司'} 
                onValueChange={(v) => setEditingOrg({ ...editingOrg!, company_level: v as CompanyLevel })}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="选择层级" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="集团本级">集团本级</SelectItem>
                  <SelectItem value="一级子公司">一级子公司</SelectItem>
                  <SelectItem value="二级子公司">二级子公司</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="status" className="text-right text-xs">状态</Label>
              <Select 
                value={editingOrg?.status || '正常'} 
                onValueChange={(v) => setEditingOrg({ ...editingOrg!, status: v as any })}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="选择状态" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="正常">正常</SelectItem>
                  <SelectItem value="注销">注销</SelectItem>
                  <SelectItem value="合并中">合并中</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOrgDialogOpen(false)} disabled={isSaving}>取消</Button>
            <Button onClick={handleSaveOrg} disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 部门编辑对话框 */}
      <Dialog open={deptDialogOpen} onOpenChange={setDeptDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{isNewDept ? '新增部门' : '编辑部门'}</DialogTitle>
            <DialogDescription>填写部门基本信息</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right text-xs">所属单位</Label>
              <Input
                className="col-span-3 bg-muted"
                value={parentOrgName || ''}
                readOnly
                disabled
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="department_name" className="text-right text-xs">部门名称</Label>
              <Input
                id="department_name"
                className="col-span-3"
                value={editingDept?.department_name || ''}
                onChange={(e) => setEditingDept({ ...editingDept!, department_name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="department_type" className="text-right text-xs">部门类型</Label>
              <Select 
                value={editingDept?.department_type || '职能部门'} 
                onValueChange={(v) => setEditingDept({ ...editingDept!, department_type: v })}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="选择类型" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="职能部门">职能部门</SelectItem>
                  <SelectItem value="业务部门">业务部门</SelectItem>
                  <SelectItem value="生产部门">生产部门</SelectItem>
                  <SelectItem value="辅助部门">辅助部门</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="staffing_quota" className="text-right text-xs">编制数</Label>
              <Input
                id="staffing_quota"
                type="number"
                className="col-span-3"
                value={editingDept?.staffing_quota || 0}
                onChange={(e) => setEditingDept({ ...editingDept!, staffing_quota: parseInt(e.target.value) || 0 })}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="remarks" className="text-right text-xs">备注</Label>
              <Textarea
                id="remarks"
                className="col-span-3"
                value={editingDept?.remarks || ''}
                onChange={(e) => setEditingDept({ ...editingDept!, remarks: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeptDialogOpen(false)} disabled={isSaving}>取消</Button>
            <Button onClick={handleSaveDept} disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认 */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除？</AlertDialogTitle>
            <AlertDialogDescription>
              {deletingNode 
                ? `确定要删除 ${deletingNode.type === 'org' ? '单位' : '部门'} "${deletingNode.name}" 吗？此操作无法撤销。`
                : '确定要删除该岗位的编制记录吗？此操作无法撤销。'
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 导出单位选择对话框 */}
      <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>选择导出单位</DialogTitle>
            <DialogDescription>请选择要导出岗位编制信息的单位，支持多选。</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="flex items-center justify-between mb-4 pb-2 border-b">
              <span className="text-sm font-medium">单位列表</span>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-8 text-primary"
                onClick={() => {
                  if (selectedExportUnits.length === companies.length) {
                    setSelectedExportUnits([]);
                  } else {
                    setSelectedExportUnits(companies.map(c => c.company_full_name));
                  }
                }}
              >
                {selectedExportUnits.length === companies.length ? '取消全选' : '全选'}
              </Button>
            </div>
            <ScrollArea className="h-[300px] pr-4">
              <div className="space-y-3">
                {companies.map((company) => (
                  <div key={company.id} className="flex items-center space-x-3 p-2 rounded-md hover:bg-muted transition-colors">
                    <Checkbox 
                      id={`export-${company.id}`}
                      checked={selectedExportUnits.includes(company.company_full_name)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedExportUnits([...selectedExportUnits, company.company_full_name]);
                        } else {
                          setSelectedExportUnits(selectedExportUnits.filter(u => u !== company.company_full_name));
                        }
                      }}
                    />
                    <Label 
                      htmlFor={`export-${company.id}`}
                      className="text-sm flex-1 cursor-pointer"
                    >
                      {company.company_full_name}
                    </Label>
                    <Badge variant="outline" className="text-[10px] text-muted-foreground">
                      {company.company_level}
                    </Badge>
                  </div>
                ))}
              </div>
            </ScrollArea>
            <div className="mt-4 pt-2 border-t text-xs text-muted-foreground">
              当前已选择 <span className="text-primary font-medium">{selectedExportUnits.length}</span> 个单位
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExportDialogOpen(false)}>取消</Button>
            <Button onClick={performExport} disabled={selectedExportUnits.length === 0}>
              <Download className="h-4 w-4 mr-2" />
              导出 Excel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 批量编辑对话框 */}
      <Dialog open={batchEditOpen} onOpenChange={setBatchEditOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>批量编辑</DialogTitle>
            <DialogDescription>
              将为选中的 {selectedExcelIds.length} 条记录统一设置以下字段的值。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right text-xs">修改字段</Label>
              <Select 
                value={batchEditField} 
                onValueChange={(val: any) => {
                  setBatchEditField(val);
                  setBatchEditValue('');
                }}
              >
                <SelectTrigger className="col-span-3 h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="org_name">单位名称</SelectItem>
                  <SelectItem value="dept_name">部门名称</SelectItem>
                  <SelectItem value="planned_count">编制人数</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right text-xs">修改为</Label>
              {batchEditField === 'planned_count' ? (
                <Input 
                  type="number"
                  className="col-span-3 h-8 text-xs"
                  value={batchEditValue}
                  onChange={(e) => setBatchEditValue(e.target.value)}
                />
              ) : (
                <Input 
                  className="col-span-3 h-8 text-xs"
                  value={batchEditValue}
                  onChange={(e) => setBatchEditValue(e.target.value)}
                />
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setBatchEditOpen(false)}>取消</Button>
            <Button size="sm" onClick={() => {
              const val = batchEditField === 'planned_count' ? parseInt(batchEditValue) || 0 : batchEditValue;
              setExcelData(prev => prev.map(item => 
                selectedExcelIds.includes(item.id!) ? { ...item, [batchEditField]: val } : item
              ));
              setHasExcelChanges(true);
              setBatchEditOpen(false);
              toast.success(`已更新 ${selectedExcelIds.length} 条记录`);
            }}>确认修改</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


    </>
  );
}
