import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { 
  getKBDocumentById, 
  createKBDocument, 
  updateKBDocument, 
  queryKBCategories,
  createKBDocumentVersion
} from '@/db/api';
import { KBDocument, KBCategory } from '@/types/types';
import KBDocumentEditor from '@/components/kb/KBDocumentEditor';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';

const KnowledgeEditPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [doc, setDoc] = useState<KBDocument | null>(null);
  const [categories, setCategories] = useState<KBCategory[]>([]);
  const [loading, setLoading] = useState(!!id);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      const [cats, document] = await Promise.all([
        queryKBCategories(profile?.company_name),
        id ? getKBDocumentById(id) : Promise.resolve(null)
      ]);
      setCategories(cats);
      if (document) setDoc(document);
    } catch (error) {
      console.error(error);
      toast.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (data: Partial<KBDocument>) => {
    if (!data.title) {
      toast.error('请输入文档标题');
      return;
    }
    setIsSubmitting(true);
    try {
      if (id) {
        // 创建一个版本记录
        const reason = window.prompt('请输入修改原因(可选)');
        await Promise.all([
          updateKBDocument(id, data),
          createKBDocumentVersion({
            document_id: id,
            version_number: (new Date().getTime() % 1000).toString(), // 简单版本号生成
            content: data.content || '',
            modified_reason: reason || '更新内容'
          })
        ]);
        toast.success('更新成功');
      } else {
        await createKBDocument({
          ...data,
          company_name: profile?.company_name || '集团',
          view_count: 0
        } as any);
        toast.success('发布成功');
      }
      navigate('/knowledge/manage');
    } catch (error) {
      console.error(error);
      toast.error('保存失败');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4 space-y-6">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-[600px] w-full" />
      </div>
    );
  }

  return (
    <div className="w-full px-4 md:px-8 py-8">
      <KBDocumentEditor 
        initialData={doc || {}} 
        categories={categories}
        onSave={handleSave}
        onCancel={() => navigate(-1)}
        isSubmitting={isSubmitting}
      />
    </div>
  );
};

export default KnowledgeEditPage;
