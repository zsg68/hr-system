import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2, Copy, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Person, Education, WorkExperience, WorkSubExperience } from '@/types/types';
import { generateResume as getResumeString } from '@/utils/resumeGenerator';
import { 
  getEducationsByPersonId, 
  getWorkExperiencesByPersonId, 
  getWorkSubExperiencesByPersonId,
  getFamilyMembersByPersonId,
  getRewardPunishmentsByPersonId,
  getAnnualAssessmentsByPersonId,
  getProfessionalTitlesByPersonId,
  templateAPI
} from '@/db/api';
import { exportCadreForm, exportWithCustomTemplate } from '@/utils/wordExport';
import { 
  Select, 
  SelectContent, 
  SelectGroup, 
  SelectItem, 
  SelectLabel, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { ExportTemplate } from '@/types/types';

interface ResumeDialogProps {
  person: Person;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ResumeDialog({ person, open, onOpenChange }: ResumeDialogProps) {
  const [loading, setLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [resumeText, setResumeText] = useState('');
  const [proposedPosition, setProposedPosition] = useState('');
  const [proposedRemoval, setProposedRemoval] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<string>('STANDARD');
  const [customTemplates, setCustomTemplates] = useState<ExportTemplate[]>([]);
  const [allData, setAllData] = useState<{
    educations: any[];
    workExps: any[];
    subExps: any[];
    family: any[];
    rewards: any[];
    assessments: any[];
    titles: any[];
  } | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [educations, workExps, subExps, family, rewards, assessments, templates, titles] = await Promise.all([
        getEducationsByPersonId(person.id),
        getWorkExperiencesByPersonId(person.id),
        getWorkSubExperiencesByPersonId(person.id),
        getFamilyMembersByPersonId(person.id),
        getRewardPunishmentsByPersonId(person.id),
        getAnnualAssessmentsByPersonId(person.id),
        templateAPI.getTemplates(),
        getProfessionalTitlesByPersonId(person.id)
      ]);

      const text = getResumeString(person, educations, workExps, subExps);
      setResumeText(text);
      setAllData({ educations, workExps, subExps, family, rewards, assessments, titles });
      setCustomTemplates(templates);
    } catch (error) {
      toast.error('获取数据失败: ' + (error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    if (!allData) return;
    setExportLoading(true);
    try {
      if (selectedTemplate === 'STANDARD') {
        await exportCadreForm(
          person,
          allData.educations,
          allData.workExps,
          allData.subExps,
          allData.family,
          allData.rewards,
          allData.assessments,
          allData.titles,
          proposedPosition,
          proposedRemoval
        );
      } else {
        const template = customTemplates.find(t => t.id === selectedTemplate);
        if (template) {
          await exportWithCustomTemplate(
            template,
            person,
            allData.educations,
            allData.workExps,
            allData.subExps,
            allData.family,
            allData.rewards,
            allData.assessments
          );
        }
      }
      toast.success('导出成功');
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setExportLoading(false);
    }
  };

  React.useEffect(() => {
    if (open) {
      fetchData();
    }
  }, [open, person.id]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(resumeText);
    toast.success('已复制到剪贴板');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>智能简历生成（干部任免审批表格式）</DialogTitle>
        </DialogHeader>
        
        <div className="grid grid-cols-2 gap-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="proposed">拟任职务</Label>
            <Input 
              id="proposed" 
              placeholder="如：XX集团副总经理" 
              value={proposedPosition}
              onChange={(e) => setProposedPosition(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="removal">拟免职务</Label>
            <Input 
              id="removal" 
              placeholder="如：XX公司经理" 
              value={proposedRemoval}
              onChange={(e) => setProposedRemoval(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2 mt-4">
          <Label>选择导出模板</Label>
          <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>系统标准</SelectLabel>
                <SelectItem value="STANDARD">干部任免审批表 (标准)</SelectItem>
              </SelectGroup>
              {customTemplates.length > 0 && (
                <SelectGroup>
                  <SelectLabel>自定义模板</SelectLabel>
                  {customTemplates.map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectGroup>
              )}
            </SelectContent>
          </Select>
        </div>
        
        <div className="flex-1 overflow-y-auto mt-4 p-4 bg-muted/50 rounded-md border font-sans text-sm leading-relaxed">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2">正在按照组织部规则生成简历...</span>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-4 border divide-x divide-y">
                <div className="p-2 bg-muted/30 font-semibold text-center">姓名</div>
                <div className="p-2 text-center">{person.name}</div>
                <div className="p-2 bg-muted/30 font-semibold text-center">性别</div>
                <div className="p-2 text-center">{person.gender}</div>
                
                <div className="p-2 bg-muted/30 font-semibold text-center">出生年月</div>
                <div className="p-2 text-center">{person.birth_date}</div>
                <div className="p-2 bg-muted/30 font-semibold text-center">籍贯</div>
                <div className="p-2 text-center">{person.native_place}</div>

                <div className="p-2 bg-muted/30 font-semibold text-center">民族</div>
                <div className="p-2 text-center">{person.ethnicity}</div>
                <div className="p-2 bg-muted/30 font-semibold text-center">政治面貌</div>
                <div className="p-2 text-center">{person.political_status}</div>

                <div className="p-2 bg-muted/30 font-semibold text-center">入党（团）时间</div>
                <div className="p-2 text-center">{person.party_join_date || '-'}</div>
                <div className="p-2 bg-muted/30 font-semibold text-center">参加工作</div>
                <div className="p-2 text-center">{person.work_start_date}</div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold border-b pb-1">简历栏（智能生成）</h4>
                <div className="bg-background p-3 rounded border whitespace-pre-wrap leading-loose">
                  {resumeText || '未获取到经历数据'}
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="mt-6 flex gap-2">
          <Button variant="outline" onClick={copyToClipboard} disabled={!resumeText || loading || exportLoading}>
            <Copy className="mr-2 h-4 w-4" />
            复制文本
          </Button>
          <Button onClick={handleExport} disabled={!allData || loading || exportLoading}>
            {exportLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <FileText className="mr-2 h-4 w-4" />
            )}
            导出Word
          </Button>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            关闭
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
