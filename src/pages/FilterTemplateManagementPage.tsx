import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Star, Trash2, Search, Filter, Loader2, ArrowLeft } from 'lucide-react';
import { getFilterViews, deleteFilterView, updateFilterView } from '@/db/api';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import type { FilterView } from '@/types/types';

export default function FilterTemplateManagementPage({ hideHeader = false }: { hideHeader?: boolean }) {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<FilterView[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');

  const loadTemplates = async () => {
    if (!profile?.id) return;
    setLoading(true);
    try {
      const data = await getFilterViews(profile.id);
      setTemplates(data);
    } catch (error) {
      toast.error('加载模板失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profile?.id) {
      loadTemplates();
    }
  }, [profile?.id]);

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除该模板吗？')) return;
    try {
      await deleteFilterView(id);
      toast.success('删除成功');
      loadTemplates();
      window.dispatchEvent(new CustomEvent('refresh-favorite-filters'));
    } catch (error) {
      toast.error('删除失败');
    }
  };

  const toggleFavorite = async (template: FilterView) => {
    try {
      await updateFilterView(template.id, { is_favorite: !template.is_favorite });
      loadTemplates();
      window.dispatchEvent(new CustomEvent('refresh-favorite-filters'));
    } catch (error) {
      toast.error('操作失败');
    }
  };

  const filteredTemplates = templates.filter(t => 
    t.view_name.toLowerCase().includes(searchKeyword.toLowerCase())
  );

  return (
    <div className="space-y-6 pt-4">
      {!hideHeader && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold">高级筛选模板管理</h1>
              <p className="text-sm text-muted-foreground">管理您保存的个性化筛选模板</p>
            </div>
          </div>
          <Button onClick={() => navigate('/persons')}>
            <Filter className="mr-2 h-4 w-4" />
            前往使用
          </Button>
        </div>
      )}

      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="搜索模板名称..."
            className="pl-9"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
          />
        </div>
        {hideHeader && (
          <Button variant="outline" onClick={() => navigate('/persons')}>
            <Filter className="mr-2 h-4 w-4" />
            前往使用
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : filteredTemplates.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <Filter className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
            <p className="text-muted-foreground">暂无符合条件的模板</p>
            <Button variant="link" onClick={() => setSearchKeyword('')} className="mt-2">
              清空搜索内容
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTemplates.map((template) => (
            <Card key={template.id} className="group hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg truncate flex-1 pr-2">{template.view_name}</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    onClick={() => toggleFavorite(template)}
                  >
                    <Star className={`h-4 w-4 ${template.is_favorite ? 'fill-primary text-primary' : 'text-muted-foreground'}`} />
                  </Button>
                </div>
                <CardDescription>
                  创建于: {new Date(template.created_at || '').toLocaleDateString()}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {Object.entries(template.filters).map(([key, value]) => {
                    if (!value || value === 'all' || (Array.isArray(value) && value.length === 0)) return null;
                    return (
                      <Badge key={key} variant="secondary" className="text-[10px] font-normal px-1.5 py-0 h-5">
                        {key}: {String(value)}
                      </Badge>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1" 
                    onClick={() => {
                      // 这里跳转回列表页并应用筛选，可以通过 URL params 或 state 传值
                      navigate('/persons', { state: { applyFilters: template.filters } });
                    }}
                  >
                    立即应用
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-destructive hover:text-destructive hover:bg-destructive/10" 
                    onClick={() => handleDelete(template.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
