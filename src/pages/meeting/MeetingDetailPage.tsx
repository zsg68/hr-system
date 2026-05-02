import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit, Loader2, Printer } from 'lucide-react';
import { getMeetingById } from '@/db/api';
import type { MeetingArchive } from '@/types/types';
import { toast } from 'sonner';
import { MeetingMaterialsTab } from '@/components/meeting/MeetingMaterialsTab';
import { MeetingExecutionTab } from '@/components/meeting/MeetingExecutionTab';

export default function MeetingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [meeting, setMeeting] = useState<MeetingArchive | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMeeting = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await getMeetingById(id);
      if (data) {
        setMeeting(data);
      } else {
        toast.error('未找到该会议档案');
        navigate('/meetings');
      }
    } catch (error) {
      toast.error(`加载详情失败: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMeeting();
  }, [id]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case '待上会': return 'bg-gray-500';
      case '已决议': return 'bg-blue-500';
      case '执行中': return 'bg-orange-500';
      case '已办结': return 'bg-green-500';
      case '已归档': return 'bg-purple-500';
      default: return 'bg-gray-500';
    }
  };

  if (loading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!meeting) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate('/meetings')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            返回列表
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold">{meeting.title}</h2>
              <Badge className={getStatusColor(meeting.status)}>{meeting.status}</Badge>
            </div>
            <p className="text-muted-foreground font-mono mt-1">档案编号：{meeting.archive_number}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-2" />
            打印档案
          </Button>
          <Button onClick={() => navigate(`/meetings/${id}/edit`)}>
            <Edit className="h-4 w-4 mr-2" />
            编辑档案
          </Button>
        </div>
      </div>

      <Tabs defaultValue="basic" className="w-full">
        <TabsList className="w-full justify-start border-b rounded-none bg-transparent h-auto p-0 mb-6">
          <TabsTrigger value="basic" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3">基本信息</TabsTrigger>
          <TabsTrigger value="materials" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3">会议资料</TabsTrigger>
          <TabsTrigger value="execution" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3">执行跟踪</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-6 mt-0">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>会议详情</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-12">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground font-medium">会议名称</p>
                  <p>{meeting.meeting_name}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground font-medium">议题类型</p>
                  <p><Badge variant="outline">{meeting.issue_type}</Badge></p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground font-medium">会议日期</p>
                  <p>{meeting.meeting_date} {meeting.meeting_time}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground font-medium">会议地点</p>
                  <p>{meeting.location || '未记录'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground font-medium">主持人</p>
                  <p>{meeting.host}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground font-medium">汇报人/部门</p>
                  <p>{meeting.reporters || '未记录'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground font-medium">所属组织</p>
                  <p>{meeting.company_name}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground font-medium">所属部门</p>
                  <p>{meeting.department || '未记录'}</p>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <p className="text-sm text-muted-foreground font-medium">列席人员</p>
                  <p className="whitespace-pre-wrap">{meeting.participants || '无'}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="h-fit">
              <CardHeader>
                <CardTitle>决议结果</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground font-medium border-b pb-1">表决结果</p>
                  <p className="text-sm whitespace-pre-wrap">{meeting.vote_result || '未记录'}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground font-medium border-b pb-1">决策内容</p>
                  <div className="text-sm bg-muted/30 p-3 rounded-md min-h-[100px] whitespace-pre-wrap">
                    {meeting.resolution_content || '未记录'}
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground font-medium border-b pb-1">备注</p>
                  <div className="text-sm bg-muted/30 p-3 rounded-md min-h-[60px] whitespace-pre-wrap">
                    {meeting.remarks || '未记录'}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="materials" className="mt-0">
          <MeetingMaterialsTab archiveId={meeting.id} status={meeting.status} />
        </TabsContent>

        <TabsContent value="execution" className="mt-0">
          <MeetingExecutionTab archiveId={meeting.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
