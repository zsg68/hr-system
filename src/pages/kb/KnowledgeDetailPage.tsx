import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  getKBDocumentById, 
  incrementKBViewCount, 
  getKBDocumentVersions,
  queryKBDocuments
} from '@/db/api';
import { KBDocument, KBDocumentVersion } from '@/types/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Calendar, 
  User, 
  Eye, 
  ArrowLeft, 
  Clock, 
  Edit, 
  FileText, 
  Share2, 
  Download,
  MoreVertical
} from 'lucide-react';
import { format } from 'date-fns';
import ReactMarkdown from 'react-markdown';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const KnowledgeDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [doc, setDoc] = useState<KBDocument | null>(null);
  const [versions, setVersions] = useState<KBDocumentVersion[]>([]);
  const [relatedDocs, setRelatedDocs] = useState<KBDocument[]>([]);
  const [loading, setLoading] = useState(true);

  const isAdmin = ['system_admin', 'group_hr_admin'].includes(profile?.role || '');

  useEffect(() => {
    if (id) {
      loadData(id);
      incrementKBViewCount(id);
    }
  }, [id]);

  const loadData = async (docId: string) => {
    try {
      const [document, vers] = await Promise.all([
        getKBDocumentById(docId),
        getKBDocumentVersions(docId)
      ]);
      setDoc(document);
      setVersions(vers);

      // 加载相关文档 (同分类下的其他文档)
      if (document?.category_id) {
        const related = await queryKBDocuments({
          category_id: document.category_id,
          page_size: 5,
          status: '已发布'
        });
        setRelatedDocs(related.data.filter(d => d.id !== docId));
      }
    } catch (error) {
      console.error(error);
      toast.error('加载文档详情失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('链接已复制到剪贴板');
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4 max-w-4xl space-y-6">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-[600px] w-full" />
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="container mx-auto py-20 px-4 text-center">
        <FileText className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-muted-foreground">文档未找到或已删除</h2>
        <Button variant="link" onClick={() => navigate('/knowledge')}>返回知识库</Button>
      </div>
    );
  }

  return (
    <div className="w-full px-4 md:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <Button variant="ghost" onClick={() => navigate('/knowledge')} className="gap-2">
          <ArrowLeft className="w-4 h-4" /> 返回知识库
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleCopyLink}>
            <Share2 className="w-4 h-4 mr-2" /> 分享
          </Button>
          {isAdmin && (
            <Button size="sm" onClick={() => navigate(`/knowledge/${doc.id}/edit`)}>
              <Edit className="w-4 h-4 mr-2" /> 编辑
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => window.print()}>
                打印文档
              </DropdownMenuItem>
              {doc.doc_type === 'attachment' && (
                <DropdownMenuItem onClick={() => window.open(doc.content, '_blank')}>
                  <Download className="w-4 h-4 mr-2" /> 下载附件
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-3 space-y-6">
          <Card className="border-none shadow-none bg-transparent">
            <CardHeader className="px-0 pt-0 border-b pb-6">
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Badge variant="secondary">{doc.kb_category?.name || '未分类'}</Badge>
                  {doc.tags?.map(tag => (
                    <Badge key={tag} variant="outline" className="font-normal">#{tag}</Badge>
                  ))}
                </div>
                <CardTitle className="text-3xl md:text-4xl font-bold leading-tight">
                  {doc.title}
                </CardTitle>
                <div className="flex flex-wrap items-center gap-y-2 gap-x-6 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <User className="w-4 h-4" />
                    <span>发布人: {doc.creator?.full_name || '系统'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" />
                    <span>发布时间: {format(new Date(doc.created_at), 'yyyy-MM-dd')}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Eye className="w-4 h-4" />
                    <span>浏览量: {doc.view_count || 0}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    <span>最近更新: {format(new Date(doc.updated_at), 'yyyy-MM-dd HH:mm')}</span>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-0 py-8 prose prose-slate max-w-none prose-headings:font-bold prose-a:text-primary">
              {doc.doc_type === 'attachment' ? (
                <div className="flex flex-col items-center justify-center py-12 border-2 border-dashed rounded-xl bg-muted/20">
                  <FileText className="w-20 h-20 text-primary/40 mb-4" />
                  <h3 className="text-xl font-semibold mb-2">文件附件文档</h3>
                  <p className="text-muted-foreground mb-6 text-center max-w-md px-4">
                    该文档类型为附件形式，请点击下方按钮查看或下载完整内容。
                  </p>
                  <Button onClick={() => window.open(doc.content, '_blank')}>
                    <Download className="w-4 h-4 mr-2" /> 立即下载 / 查看
                  </Button>
                </div>
              ) : (
                <ReactMarkdown>{doc.content || ''}</ReactMarkdown>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Tabs defaultValue="info">
            <TabsList className="w-full">
              <TabsTrigger value="info" className="flex-1">文档信息</TabsTrigger>
              <TabsTrigger value="history" className="flex-1">历史版本</TabsTrigger>
            </TabsList>
            <TabsContent value="info" className="pt-4 space-y-4">
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-sm">基本属性</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0 space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">所属单位</span>
                    <span className="font-medium">{doc.company_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">文档状态</span>
                    <Badge variant="outline" className="font-normal h-5">{doc.status}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">内容类型</span>
                    <span className="font-medium uppercase">{doc.doc_type}</span>
                  </div>
                  {doc.keywords && (
                    <div className="space-y-1">
                      <span className="text-muted-foreground block">关键词</span>
                      <p className="text-xs leading-relaxed">{doc.keywords}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="history" className="pt-4 space-y-4">
              {versions.length > 0 ? (
                <div className="relative pl-4 space-y-6 before:absolute before:left-0 before:top-2 before:bottom-2 before:w-0.5 before:bg-muted">
                  {versions.map((v, i) => (
                    <div key={v.id} className="relative">
                      <div className="absolute -left-[1.35rem] top-1.5 w-3 h-3 rounded-full bg-primary ring-4 ring-background" />
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold">版本 v{v.version_number}</span>
                          <span className="text-[10px] text-muted-foreground">{format(new Date(v.modified_at), 'MM-dd HH:mm')}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">{v.modified_by_name || '系统'} 修改</p>
                        {v.modified_reason && (
                          <p className="text-xs bg-muted p-2 rounded italic mt-1 text-muted-foreground">
                            "{v.modified_reason}"
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground text-sm italic">
                  暂无历史版本记录
                </div>
              )}
            </TabsContent>
          </Tabs>

          {relatedDocs.length > 0 && (
            <Card>
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-sm">相关推荐</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-3">
                {relatedDocs.map(r => (
                  <div 
                    key={r.id} 
                    className="group cursor-pointer"
                    onClick={() => navigate(`/knowledge/${r.id}`)}
                  >
                    <p className="text-sm font-medium line-clamp-2 group-hover:text-primary transition-colors">
                      {r.title}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {format(new Date(r.updated_at), 'yyyy-MM-dd')}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default KnowledgeDetailPage;
