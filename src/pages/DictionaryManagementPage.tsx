import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Edit, Trash2, ArrowUp, ArrowDown, Search, FolderOpen, List, Download, Upload } from 'lucide-react';
import { dictionaryAPI } from '@/db/api';
import type { DictionaryCategory, DictionaryItem } from '@/types/types';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

// 发布环境可能因平台行数限制或迁移失败导致以下分类缺失，应用层自动补全
const SEED_CATEGORIES: Array<{ name: string; code: string; sort_order: number }> = [
  { name: '证书类别', code: 'certificate_category', sort_order: 12 },
  { name: '证书名称', code: 'certificate_name', sort_order: 13 },
  { name: '出国证件名称', code: 'passport_type', sort_order: 14 },
];

const SEED_ITEMS: Record<string, Array<{ label: string; value: string; sort_order: number }>> = {
  certificate_category: [
    { label: '职称', value: '职称', sort_order: 1 },
    { label: '职业资格', value: '职业资格', sort_order: 2 },
    { label: '注册类', value: '注册类', sort_order: 3 },
    { label: '岗位证书', value: '岗位证书', sort_order: 4 },
    { label: '技能等级', value: '技能等级', sort_order: 5 },
    { label: '学历学位', value: '学历学位', sort_order: 6 },
    { label: '其他', value: '其他', sort_order: 7 },
  ],
  certificate_name: [
    { label: '初级职称', value: '初级职称', sort_order: 1 },
    { label: '中级职称', value: '中级职称', sort_order: 2 },
    { label: '高级职称', value: '高级职称', sort_order: 3 },
    { label: '正高级职称', value: '正高级职称', sort_order: 4 },
    { label: '一级建造师', value: '一级建造师', sort_order: 5 },
    { label: '二级建造师', value: '二级建造师', sort_order: 6 },
    { label: '注册造价工程师', value: '注册造价工程师', sort_order: 7 },
    { label: '注册结构工程师', value: '注册结构工程师', sort_order: 8 },
    { label: '注册建筑师', value: '注册建筑师', sort_order: 9 },
    { label: '注册监理工程师', value: '注册监理工程师', sort_order: 10 },
    { label: '注册安全工程师', value: '注册安全工程师', sort_order: 11 },
    { label: '注册会计师（CPA）', value: '注册会计师（CPA）', sort_order: 12 },
    { label: '中级经济师', value: '中级经济师', sort_order: 13 },
    { label: '高级经济师', value: '高级经济师', sort_order: 14 },
    { label: '人力资源管理师', value: '人力资源管理师', sort_order: 15 },
    { label: '其他证书', value: '其他证书', sort_order: 16 },
  ],
  passport_type: [
    { label: '普通护照', value: '普通护照', sort_order: 1 },
    { label: '因公普通护照', value: '因公普通护照', sort_order: 2 },
    { label: '往来港澳通行证', value: '往来港澳通行证', sort_order: 3 },
    { label: '往来台湾通行证', value: '往来台湾通行证', sort_order: 4 },
  ],
};

export default function DictionaryManagementPage() {
  const [categories, setCategories] = useState<DictionaryCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<DictionaryCategory | null>(null);
  const [items, setItems] = useState<DictionaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [categorySearch, setCategorySearch] = useState('');

  // 分类弹窗状态
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<DictionaryCategory | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [categoryCode, setCategoryCode] = useState('');

  // 字典项弹窗状态
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DictionaryItem | null>(null);
  const [itemLabel, setItemLabel] = useState('');
  const [itemValue, setItemValue] = useState('');
  const [itemSort, setItemSort] = useState(0);
  const [itemActive, setItemActive] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (selectedCategory) {
      fetchItems(selectedCategory.code);
    } else {
      setItems([]);
    }
  }, [selectedCategory, categories]);

  const fetchCategories = async () => {
    try {
      const data = await dictionaryAPI.getCategories();

      // 检测并自动补全缺失的必要分类（应用层兜底，独立于数据库迁移）
      const missingCats = SEED_CATEGORIES.filter(
        (req) => !data.some((c) => c.code === req.code)
      );

      if (missingCats.length > 0) {
        // 1. Upsert 缺失的分类
        await dictionaryAPI.upsertCategories(
          missingCats.map((c) => ({ name: c.name, code: c.code, sort_order: c.sort_order }))
        );

        // 2. Upsert 对应的字典项
        const allItems = missingCats.flatMap((cat) =>
          (SEED_ITEMS[cat.code] || []).map((item) => ({
            category_code: cat.code,
            label: item.label,
            value: item.value,
            sort_order: item.sort_order,
            is_active: true,
          }))
        );
        if (allItems.length > 0) {
          await dictionaryAPI.upsertItems(allItems);
        }

        // 3. 重新拉取（补全后应包含新分类）
        const freshData = await dictionaryAPI.getCategories();
        setCategories(freshData);
        if (freshData.length > 0 && !selectedCategory) {
          setSelectedCategory(freshData[0]);
        }
        return;
      }

      setCategories(data);
      if (data.length > 0 && !selectedCategory) {
        setSelectedCategory(data[0]);
      }
    } catch (error) {
      toast.error('获取字典分类失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchItems = async (code: string) => {
    try {
      const data = await dictionaryAPI.getItems(code);
      setItems(data);
    } catch (error) {
      toast.error('获取字典项失败');
    }
  };

  // 分类操作
  const handleOpenCategoryDialog = (category?: DictionaryCategory) => {
    if (category) {
      setEditingCategory(category);
      setCategoryName(category.name);
      setCategoryCode(category.code);
    } else {
      setEditingCategory(null);
      setCategoryName('');
      setCategoryCode('');
    }
    setCategoryDialogOpen(true);
  };

  const handleSaveCategory = async () => {
    if (!categoryName || !categoryCode) {
      toast.error('请填写分类名称和编码');
      return;
    }
    try {
      if (editingCategory) {
        await dictionaryAPI.updateCategory(editingCategory.id, { name: categoryName, code: categoryCode });
        toast.success('更新分类成功');
      } else {
        await dictionaryAPI.createCategory({ name: categoryName, code: categoryCode, sort_order: categories.length + 1 });
        toast.success('创建分类成功');
      }
      setCategoryDialogOpen(false);
      fetchCategories();
    } catch (error) {
      toast.error('保存分类失败');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm('确认删除该分类？此操作将级联删除该分类下的所有字典项！')) return;
    try {
      await dictionaryAPI.deleteCategory(id);
      toast.success('删除成功');
      if (selectedCategory?.id === id) {
        setSelectedCategory(null);
      }
      fetchCategories();
    } catch (error) {
      toast.error('删除失败');
    }
  };

  // 字典项操作
  const handleOpenItemDialog = (item?: DictionaryItem) => {
    if (item) {
      setEditingItem(item);
      setItemLabel(item.label);
      setItemValue(item.value);
      setItemSort(item.sort_order);
      setItemActive(item.is_active);
    } else {
      setEditingItem(null);
      setItemLabel('');
      setItemValue('');
      setItemSort(items.length + 1);
      setItemActive(true);
    }
    setItemDialogOpen(true);
  };

  const handleSaveItem = async () => {
    if (!selectedCategory) return;
    if (!itemLabel || !itemValue) {
      toast.error('请填写字典项名称和值');
      return;
    }
    try {
      if (editingItem) {
        await dictionaryAPI.updateItem(editingItem.id, {
          label: itemLabel,
          value: itemValue,
          sort_order: itemSort,
          is_active: itemActive
        });
        toast.success('更新字典项成功');
      } else {
        await dictionaryAPI.createItem({
          category_code: selectedCategory.code,
          label: itemLabel,
          value: itemValue,
          sort_order: itemSort,
          is_active: itemActive
        });
        toast.success('创建字典项成功');
      }
      setItemDialogOpen(false);
      fetchItems(selectedCategory.code);
    } catch (error) {
      toast.error('保存字典项失败');
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm('确认删除该字典项？')) return;
    try {
      await dictionaryAPI.deleteItem(id);
      toast.success('删除成功');
      if (selectedCategory) fetchItems(selectedCategory.code);
    } catch (error) {
      toast.error('删除失败');
    }
  };

  const handleMoveItem = async (index: number, direction: 'up' | 'down') => {
    if (!selectedCategory) return;
    const newItems = [...items];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= items.length) return;

    const temp = newItems[index];
    newItems[index] = newItems[targetIndex];
    newItems[targetIndex] = temp;

    try {
      // 批量更新排序号
      await Promise.all(newItems.map((item, idx) => 
        dictionaryAPI.updateItem(item.id, { sort_order: idx + 1 })
      ));
      fetchItems(selectedCategory.code);
    } catch (error) {
      toast.error('移动排序失败');
    }
  };

  const handleExportAll = async () => {
    try {
      const cats = await dictionaryAPI.getCategories();
      const allItems = await dictionaryAPI.getAllItems();
      
      const data = {
        categories: cats.map(({ id, created_at, updated_at, ...rest }: any) => rest),
        items: allItems.map(({ id, created_at, updated_at, ...rest }: any) => rest)
      };
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `dictionary_backup_${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success('导出成功');
    } catch (error) {
      toast.error('导出失败');
    }
  };

  const handleImportAll = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const content = event.target?.result as string;
          const data = JSON.parse(content);
          
          if (!data.categories || !data.items) {
            throw new Error('无效的字典备份文件');
          }
          
          await dictionaryAPI.upsertCategories(data.categories);
          await dictionaryAPI.upsertItems(data.items);
          
          toast.success('导入成功');
          fetchCategories();
        } catch (error) {
          toast.error(`导入失败: ${(error as Error).message}`);
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };


  // 过滤分类
  const filteredCategories = useMemo(() => {
    const search = categorySearch.trim().toLowerCase();
    return categories.filter(cat => 
      (cat.name?.toLowerCase() || '').includes(search) || 
      (cat.code?.toLowerCase() || '').includes(search)
    );
  }, [categories, categorySearch]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">数据字典管理</h1>
          <p className="text-muted-foreground">管理系统下拉选项、枚举值等基础数据</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExportAll}>
            <Download className="mr-2 h-4 w-4" />
            全部分类导出
          </Button>
          <Button variant="outline" size="sm" onClick={handleImportAll}>
            <Upload className="mr-2 h-4 w-4" />
            全部分类导入
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-240px)]">
        {/* 左侧：分类列表 */}
        <Card className="col-span-12 md:col-span-4 lg:col-span-3 flex flex-col overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 border-b">
            <div className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">字典分类</CardTitle>
            </div>
            <Button variant="ghost" size="icon" onClick={() => handleOpenCategoryDialog()}>
              <Plus className="h-4 w-4" />
            </Button>
          </CardHeader>
          <div className="px-3 py-2 border-b bg-muted/20">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="搜索分类..."
                className="pl-8 h-8 text-xs bg-background"
                value={categorySearch}
                onChange={(e) => setCategorySearch(e.target.value)}
              />
            </div>
          </div>
          <CardContent className="p-0 overflow-y-auto flex-1">
            <div className="divide-y">
              {filteredCategories.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 text-muted-foreground">
                  <p>暂无分类</p>
                </div>
              ) : (
                filteredCategories.map((cat) => (
                  <div
                    key={cat.id}
                    className={cn(
                      "flex items-center justify-between p-3 cursor-pointer transition-colors hover:bg-muted group",
                      selectedCategory?.id === cat.id ? "bg-primary/5 text-primary border-r-2 border-primary font-medium" : ""
                    )}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    <div className="flex-1 truncate">
                      <p className="truncate">{cat.name}</p>
                    </div>
                    <div className="flex opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); handleOpenCategoryDialog(cat); }}>
                        <Edit className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={(e) => { e.stopPropagation(); handleDeleteCategory(cat.id); }}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
              {categories.length === 0 && !loading && (
                <div className="p-4 text-center text-muted-foreground">暂无分类</div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 右侧：字典项列表 */}
        <Card className="col-span-12 md:col-span-8 lg:col-span-9 flex flex-col overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 border-b">
            <div>
              <div className="flex items-center gap-2">
                <List className="h-4 w-4 text-primary" />
                <CardTitle className="text-base">
                  {selectedCategory ? `${selectedCategory.name} - 字典项` : '字典项列表'}
                </CardTitle>
              </div>
            </div>
            {selectedCategory && (
              <Button size="sm" onClick={() => handleOpenItemDialog()}>
                <Plus className="mr-2 h-4 w-4" />
                新增字典项
              </Button>
            )}
          </CardHeader>
          <CardContent className="p-0 overflow-y-auto flex-1">
            {selectedCategory ? (
              <Table>
                <TableHeader className="bg-muted/50 sticky top-0 z-10">
                  <TableRow>
                    <TableHead className="w-12 text-center">序号</TableHead>
                    <TableHead>显示名称</TableHead>
                    <TableHead>字典键值</TableHead>
                    <TableHead className="text-center w-24">排序</TableHead>
                    <TableHead className="text-center w-24">状态</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item, index) => (
                    <TableRow key={item.id}>
                      <TableCell className="text-center">{index + 1}</TableCell>
                      <TableCell className="font-medium">{item.label}</TableCell>
                      <TableCell className="font-mono text-xs">{item.value}</TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-1">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6" 
                            disabled={index === 0}
                            onClick={() => handleMoveItem(index, 'up')}
                          >
                            <ArrowUp className="h-3 w-3" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6" 
                            disabled={index === items.length - 1}
                            onClick={() => handleMoveItem(index, 'down')}
                          >
                            <ArrowDown className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className={cn(
                          "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium",
                          item.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"
                        )}>
                          {item.is_active ? '启用' : '停用'}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenItemDialog(item)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteItem(item.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                        暂无数据项
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                <Search className="h-12 w-12 mb-4 opacity-20" />
                <p>请先从左侧选择一个分类</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 分类编辑弹窗 */}
      <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingCategory ? '编辑分类' : '新增分类'}</DialogTitle>
            <DialogDescription>
              配置数据字典的分类信息
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="catName">分类名称</Label>
              <Input
                id="catName"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="如：职级"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="catCode">分类编码</Label>
              <Input
                id="catCode"
                value={categoryCode}
                onChange={(e) => setCategoryCode(e.target.value)}
                placeholder="如：job_level"
                disabled={!!editingCategory}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCategoryDialogOpen(false)}>取消</Button>
            <Button onClick={handleSaveCategory}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 字典项编辑弹窗 */}
      <Dialog open={itemDialogOpen} onOpenChange={setItemDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? '编辑字典项' : '新增字典项'}</DialogTitle>
            <DialogDescription>
              设置字典项的名称、键值和状态
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="itemLabel">显示名称</Label>
              <Input
                id="itemLabel"
                value={itemLabel}
                onChange={(e) => setItemLabel(e.target.value)}
                placeholder="展示在下拉框中的文字"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="itemValue">字典键值</Label>
              <Input
                id="itemValue"
                value={itemValue}
                onChange={(e) => setItemValue(e.target.value)}
                placeholder="存储在数据库中的值"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="itemSort">排序号</Label>
                <Input
                  id="itemSort"
                  type="number"
                  value={itemSort}
                  onChange={(e) => setItemSort(parseInt(e.target.value))}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label>状态</Label>
                <div className="flex items-center gap-2 h-10">
                  <Switch
                    id="itemActive"
                    checked={itemActive}
                    onCheckedChange={setItemActive}
                  />
                  <Label htmlFor="itemActive">{itemActive ? '启用' : '停用'}</Label>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setItemDialogOpen(false)}>取消</Button>
            <Button onClick={handleSaveItem}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
