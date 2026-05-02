import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Star } from 'lucide-react';
import { getFilterViews, getUserPreferences } from '@/db/api';
import { useAuth } from '@/contexts/AuthContext';
import type { FilterView, PersonQueryParams } from '@/types/types';

interface FavoriteFiltersBarProps {
  onLoadView: (filters: PersonQueryParams) => void;
  minimal?: boolean;
}

export function FavoriteFiltersBar({ onLoadView, minimal = false }: FavoriteFiltersBarProps) {
  const { profile } = useAuth();
  const [favoriteViews, setFavoriteViews] = useState<FilterView[]>([]);
  const [favoriteCountLimit, setFavoriteCountLimit] = useState(6);
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    if (!profile?.id) return;
    
    setLoading(true);
    try {
      const [views, prefs] = await Promise.all([
        getFilterViews(profile.id),
        getUserPreferences(profile.id)
      ]);
      
      const limit = prefs?.preferences?.favorite_count_limit || 6;
      setFavoriteCountLimit(limit);
      setFavoriteViews(views.filter(v => v.is_favorite).slice(0, limit));
    } catch (error) {
      console.error('加载常用筛选失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    
    // 监听设置变化（简单处理：使用全局事件或轮询，这里暂用简单的状态同步，或者依赖重新打开面板触发的更新）
    // 实际项目中推荐使用 Context 或状态管理
    const handleRefresh = () => loadData();
    window.addEventListener('refresh-favorite-filters', handleRefresh);
    return () => window.removeEventListener('refresh-favorite-filters', handleRefresh);
  }, [profile?.id]);

  if (favoriteViews.length === 0) {
    return null;
  }

  if (minimal) {
    return (
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground shrink-0 border-r pr-2">
          <Star className="h-3 w-3 fill-primary text-primary" />
          <span>常用</span>
        </div>
        <div className="flex gap-1.5">
          {favoriteViews.map((view) => (
            <Button
              key={view.id}
              variant="outline"
              size="sm"
              onClick={() => onLoadView(view.filters)}
              className="h-7 px-2 text-xs hover:bg-primary hover:text-primary-foreground transition-colors whitespace-nowrap"
            >
              {view.view_name}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 p-3 bg-muted/30 rounded-lg border">
      <div className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground shrink-0">
        <Star className="h-4 w-4 fill-primary text-primary" />
        <span>常用筛选</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {favoriteViews.map((view) => (
          <Button
            key={view.id}
            variant="outline"
            size="sm"
            onClick={() => onLoadView(view.filters)}
            className="h-7 text-xs hover:bg-primary hover:text-primary-foreground transition-colors"
          >
            {view.view_name}
          </Button>
        ))}
      </div>
    </div>
  );
}
