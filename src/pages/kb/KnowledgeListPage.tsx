import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { queryKBCategories, queryKBDocuments, deleteKBDocument } from '@/db/api';
import { KBCategory, KBDocument, UserRole } from '@/types/types';
import CategoryTree from '@/components/kb/CategoryTree';
import KBDocumentList from '@/components/kb/KBDocumentList';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Plus, Settings, HelpCircle, BookOpen } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const KnowledgeListPage: React.FC = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<KBCategory[]>([]);
  const [documents, setDocuments] = useState<KBDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | undefined>();
  const [searchKeyword, setSearchKeyword] = useState('');
  const [pagination, setPagination] = useState({ page: 1, total: 0 });

  const isAdmin = ['system_admin', 'group_hr_admin'].includes(profile?.role || '');

  useEffect(() => {
    loadCategories();
    loadDocuments();
  }, [selectedCategoryId, pagination.page]);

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
        title: searchKeyword,
        category_id: selectedCategoryId,
        company_name: profile?.company_name,
        page: pagination.page,
        page_size: 15, // 增加每页条数以填充空间
        status: '已发布' // 普通用户只能看已发布的
      });
      setDocuments(result.data);
      setPagination(prev => ({ ...prev, total: result.total }));
    } catch (error) {
      console.error(error);
      toast.error('加载文档失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadDocuments();
  };

  const handleDelete = async (id: string) => {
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
    <div className="w-full px-4 md:px-8 py-8">
      <div className="flex flex-col md:flex-row gap-8">
        {/* 左侧边栏 */}
        <div className="w-full md:w-64 shrink-0 space-y-6">
          <div className="flex items-center gap-2 px-2">
            <BookOpen className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-bold">知识库中心</h1>
          </div>

          <Card className="shadow-sm">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-semibold flex items-center justify-between">
                <span>文档分类</span>
                {isAdmin && (
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => navigate('/knowledge/manage')}>
                    <Settings className="w-3.5 h-3.5" />
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-2 pt-0">
              <CategoryTree 
                categories={categories} 
                selectedId={selectedCategoryId} 
                onSelect={setSelectedCategoryId}
              />
            </CardContent>
          </Card>

          <Card className="shadow-sm bg-primary/5 border-primary/10">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center gap-2 text-primary">
                <HelpCircle className="w-4 h-4" />
                <span className="text-sm font-medium">需要帮助？</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                如果您在查找资料或使用系统过程中遇到问题，请咨询系统管理员或查看《用户手册》。
              </p>
            </CardContent>
          </Card>
        </div>

        {/* 右侧主内容区 */}
        <div className="flex-1 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <form onSubmit={handleSearch} className="flex-1 w-full max-w-md relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                className="pl-9 bg-card" 
                placeholder="搜索文档标题、内容或关键词..." 
                value={searchKeyword}
                onChange={e => setSearchKeyword(e.target.value)}
              />
              <Button type="submit" className="absolute right-1 top-1/2 -translate-y-1/2 h-8 px-3 text-xs">搜索</Button>
            </form>

            {isAdmin && (
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => navigate('/knowledge/manage')}>
                  管理后台
                </Button>
                <Button onClick={() => navigate('/knowledge/new')}>
                  <Plus className="w-4 h-4 mr-2" /> 发布文档
                </Button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="flex items-center space-x-4 p-4 border rounded-md">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-[250px]" />
                    <Skeleton className="h-4 w-[200px]" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <KBDocumentList 
              documents={documents} 
              onDelete={handleDelete} 
              isAdmin={isAdmin}
            />
          )}

          {pagination.total > 10 && (
            <div className="flex justify-center pt-4">
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  disabled={pagination.page === 1}
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                >
                  上一页
                </Button>
                <Button 
                  variant="outline"
                  disabled={pagination.page * 10 >= pagination.total}
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                >
                  下一页
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default KnowledgeListPage;
