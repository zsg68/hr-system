import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FileText, Eye, Edit, Trash, FileDown, MoreHorizontal } from 'lucide-react';
import { KBDocument } from '@/types/types';
import { format } from 'date-fns';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useNavigate } from 'react-router-dom';

interface KBDocumentListProps {
  documents: KBDocument[];
  onDelete?: (id: string) => void;
  isAdmin?: boolean;
}

const KBDocumentList: React.FC<KBDocumentListProps> = ({
  documents,
  onDelete,
  isAdmin = false,
}) => {
  const navigate = useNavigate();

  const getStatusBadge = (status: string) => {
    switch (status) {
      case '已发布':
        return <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-none">已发布</Badge>;
      case '待审核':
        return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-none">待审核</Badge>;
      case '已归档':
        return <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100 border-none">已归档</Badge>;
      default:
        return <Badge variant="secondary" className="border-none">草稿</Badge>;
    }
  };

  const getDocTypeBadge = (type: string) => {
    switch (type) {
      case 'markdown':
        return <Badge variant="outline" className="font-mono text-[10px] h-5">MD</Badge>;
      case 'attachment':
        return <Badge variant="outline" className="font-mono text-[10px] h-5">FILE</Badge>;
      default:
        return <Badge variant="outline" className="font-mono text-[10px] h-5">RICH</Badge>;
    }
  };

  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-muted/20 rounded-lg border-2 border-dashed">
        <FileText className="w-12 h-12 text-muted-foreground/30 mb-4" />
        <p className="text-muted-foreground">暂无文档数据</p>
      </div>
    );
  }

  return (
    <div className="border rounded-md bg-card">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="w-[40%]">标题</TableHead>
            <TableHead>分类</TableHead>
            <TableHead>状态</TableHead>
            <TableHead>更新人</TableHead>
            <TableHead>更新时间</TableHead>
            <TableHead className="text-right">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {documents.map((doc) => (
            <TableRow key={doc.id} className="hover:bg-muted/50 transition-colors">
              <TableCell className="font-medium">
                <div className="flex items-center gap-2">
                  {getDocTypeBadge(doc.doc_type)}
                  <span 
                    className="cursor-pointer hover:text-primary transition-colors truncate"
                    onClick={() => navigate(`/knowledge/${doc.id}`)}
                  >
                    {doc.title}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant="outline" className="font-normal text-muted-foreground">
                  {doc.kb_category?.name || '未分类'}
                </Badge>
              </TableCell>
              <TableCell>{getStatusBadge(doc.status)}</TableCell>
              <TableCell className="text-muted-foreground text-sm">
                {doc.updater?.full_name || doc.creator?.full_name || '系统'}
              </TableCell>
              <TableCell className="text-muted-foreground text-sm">
                {format(new Date(doc.updated_at), 'yyyy-MM-dd HH:mm')}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8"
                    onClick={() => navigate(`/knowledge/${doc.id}`)}
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                  
                  {isAdmin && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => navigate(`/knowledge/${doc.id}/edit`)}>
                          <Edit className="w-4 h-4 mr-2" /> 编辑
                        </DropdownMenuItem>
                        {doc.doc_type === 'attachment' && (
                          <DropdownMenuItem onClick={() => window.open(doc.content, '_blank')}>
                            <FileDown className="w-4 h-4 mr-2" /> 下载
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem 
                          className="text-destructive focus:text-destructive"
                          onClick={() => onDelete?.(doc.id)}
                        >
                          <Trash className="w-4 h-4 mr-2" /> 删除
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default KBDocumentList;
