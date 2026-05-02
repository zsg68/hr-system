import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { 
  queryKBCategories, 
  upsertKBCategory, 
  deleteKBCategory, 
  queryKBDocuments, 
  deleteKBDocument 
} from '@/db/api';
import { KBCategory, KBDocument, KBDocumentStatus } from '@/types/types';
import CategoryTree from '@/components/kb/CategoryTree';
import KBDocumentList from '@/components/kb/KBDocumentList';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Settings, List, FolderPlus, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

const KnowledgeManagePage: React.FC = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<KBCategory[]>([]);
  const [documents, setDocuments] = useState<KBDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | undefined>();
  const [activeTab, setActiveTab] = useState('documents');
  
  // Category Dialog State
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Partial<KBCategory> | null>(null);

  useEffect(() => {
    loadCategories();
    loadDocuments();
  }, [selectedCategoryId]);

  const loadCategories = async () => {
    try {
      const data = await queryKBCategories(profile?.company_name);
      setCategories(data);
    } catch (error) {
      console.error(error);
      toast.error('加载分类失败');
    }
  };

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const result = await queryKBDocuments({
        category_id: selectedCategoryId,
        company_name: profile?.company_name,
        page_size: 50, // 后台显示更多
      });
      setDocuments(result.data);
    } catch (error) {
      console.error(error);
      toast.error('加载文档失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCategory = async () => {
    if (!editingCategory?.name) {
      toast.error('请输入分类名称');
      return;
    }
    try {
      await upsertKBCategory({
        ...editingCategory,
        company_name: profile?.company_name || '集团',
      });
      toast.success('保存分类成功');
      setCategoryDialogOpen(false);
      loadCategories();
    } catch (error) {
      console.error(error);
      toast.error('保存分类失败');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!window.confirm('确定要删除该分类及其子分类吗？')) return;
    try {
      await deleteKBCategory(id);
      toast.success('删除成功');
      loadCategories();
    } catch (error) {
      console.error(error);
      toast.error('删除失败');
    }
  };

  const handleDeleteDocument = async (id: string) => {
    if (!window.confirm('确定要删除该文档吗？')) return;
    try {
      await deleteKBDocument(id);
      toast.success('删除成功');
      loadDocuments();
    } catch (error) {
      console.error(error);
      toast.error('删除失败');
    }
  };

  return (
    <div className="w-full px-4 md:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/knowledge')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Settings className="w-6 h-6 text-primary" />
            知识库管理后台
          </h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => {
            setEditingCategory({ parent_id: null, sort_order: 0 });
            setCategoryDialogOpen(true);
          }}>
            <FolderPlus className="w-4 h-4 mr-2" /> 新增顶级分类
          </Button>
          <Button onClick={() => navigate('/knowledge/new')}>
            <Plus className="w-4 h-4 mr-2" /> 发布新文档
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        <Card className="md:col-span-1 shadow-sm h-fit">
          <CardHeader>
            <CardTitle className="text-sm font-semibold">全部分类</CardTitle>
          </CardHeader>
          <CardContent className="p-2">
            <CategoryTree 
              categories={categories} 
              selectedId={selectedCategoryId} 
              onSelect={setSelectedCategoryId}
              editable={true}
              onAdd={(parentId) => {
                setEditingCategory({ parent_id: parentId, sort_order: 0 });
                setCategoryDialogOpen(true);
              }}
              onEdit={(category) => {
                setEditingCategory(category);
                setCategoryDialogOpen(true);
              }}
              onDelete={handleDeleteCategory}
            />
          </CardContent>
        </Card>

        <div className="md:col-span-3 space-y-6">
          <Tabs defaultValue="documents" value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="documents"><List className="w-4 h-4 mr-2" /> 文档列表</TabsTrigger>
            </TabsList>
            <TabsContent value="documents" className="mt-6">
              <KBDocumentList 
                documents={documents} 
                onDelete={handleDeleteDocument} 
                isAdmin={true}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Category Dialog */}
      <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingCategory?.id ? '编辑分类' : '新增分类'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">分类名称</Label>
              <Input 
                id="name" 
                value={editingCategory?.name || ''} 
                onChange={e => setEditingCategory(prev => ({ ...prev!, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sort">排序 (数字越小越靠前)</Label>
              <Input 
                id="sort" 
                type="number"
                value={editingCategory?.sort_order || 0} 
                onChange={e => setEditingCategory(prev => ({ ...prev!, sort_order: parseInt(e.target.value) }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="desc">描述</Label>
              <Input 
                id="desc" 
                value={editingCategory?.description || ''} 
                onChange={e => setEditingCategory(prev => ({ ...prev!, description: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCategoryDialogOpen(false)}>取消</Button>
            <Button onClick={handleSaveCategory}>确认保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default KnowledgeManagePage;
