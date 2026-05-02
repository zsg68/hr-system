import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Upload, Download, Eye, Trash2, Loader2, AlertCircle } from 'lucide-react';
import { getMeetingMaterials, uploadMeetingMaterial, deleteMeetingMaterial, uploadMeetingFile, updateMeeting } from '@/db/api';
import type { MeetingMaterial, MaterialPhase, MaterialCategory, MeetingStatus } from '@/types/types';
import { toast } from 'sonner';
import { formatFileSize } from '@/utils/image-utils';

interface MeetingMaterialsTabProps {
  archiveId: string;
  status: MeetingStatus;
}

const CATEGORIES: { phase: MaterialPhase; category: MaterialCategory; isRequired: boolean }[] = [
  { phase: '会前', category: '报批文件', isRequired: true },
  { phase: '会前', category: '方案文件', isRequired: true },
  { phase: '会中', category: '签到表', isRequired: false },
  { phase: '会中', category: '会议记录', isRequired: true },
  { phase: '会中', category: '影像资料', isRequired: false },
  { phase: '会后', category: '会议纪要', isRequired: true },
  { phase: '会后', category: '公文', isRequired: false },
];

export function MeetingMaterialsTab({ archiveId, status }: MeetingMaterialsTabProps) {
  const [materials, setMaterials] = useState<MeetingMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedCategory, setSelectedCategory] = useState<{ phase: MaterialPhase; category: MaterialCategory } | null>(null);

  const loadMaterials = async () => {
    try {
      const data = await getMeetingMaterials(archiveId);
      setMaterials(data);
    } catch (error) {
      toast.error('加载资料失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMaterials();
  }, [archiveId]);

  const handleUploadClick = (phase: MaterialPhase, category: MaterialCategory) => {
    setSelectedCategory({ phase, category });
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedCategory) return;

    if (file.size > 50 * 1024 * 1024) {
      toast.error('单个文件大小不超过50MB');
      return;
    }

    const phaseMap: Record<MaterialPhase, string> = {
      '会前': 'before',
      '会中': 'during',
      '会后': 'after'
    };
    const phaseKey = phaseMap[selectedCategory.phase];
    const catKey = `${selectedCategory.phase}-${selectedCategory.category}`;
    setUploading(catKey);

    try {
      const extension = file.name.split('.').pop();
      const storagePath = `meetings/${archiveId}/${phaseKey}/${Date.now()}.${extension}`;
      const url = await uploadMeetingFile(file, storagePath);

      await uploadMeetingMaterial({
        archive_id: archiveId,
        phase: selectedCategory.phase,
        category: selectedCategory.category,
        file_name: file.name,
        file_url: url,
        file_size: file.size,
        is_required: CATEGORIES.find(c => c.category === selectedCategory.category)?.isRequired || false,
      });

      toast.success('上传成功');
      loadMaterials();
    } catch (error) {
      toast.error(`上传失败: ${(error as Error).message}`);
    } finally {
      setUploading(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('确认删除此资料吗？')) return;
    try {
      await deleteMeetingMaterial(id);
      toast.success('删除成功');
      loadMaterials();
    } catch (error) {
      toast.error('删除失败');
    }
  };

  const renderPhaseSection = (phase: MaterialPhase) => {
    const phaseCategories = CATEGORIES.filter(c => c.phase === phase);
    
    return (
      <div key={phase} className="space-y-4">
        <h3 className="text-lg font-bold border-l-4 border-primary pl-3">{phase}资料</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {phaseCategories.map((cat) => {
            const catMaterials = materials.filter(m => m.category === cat.category);
            const isMissing = cat.isRequired && catMaterials.length === 0 && (status !== '待上会');
            
            return (
              <Card key={cat.category} className={isMissing ? "border-destructive bg-destructive/5" : ""}>
                <CardContent className="p-4">
                  <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{cat.category}</span>
                      {cat.isRequired && <Badge variant="secondary" className="text-[10px] h-4">必传</Badge>}
                      {isMissing && <Badge variant="destructive" className="animate-pulse">缺失</Badge>}
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => handleUploadClick(cat.phase, cat.category)}
                      disabled={uploading === `${cat.phase}-${cat.category}`}
                    >
                      {uploading === `${cat.phase}-${cat.category}` ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Upload className="h-4 w-4 mr-2" />
                      )}
                      上传
                    </Button>
                  </div>
                  
                  <div className="space-y-2">
                    {catMaterials.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4 italic">暂无文件</p>
                    ) : (
                      catMaterials.map((m) => (
                        <div key={m.id} className="flex items-center justify-between p-2 bg-muted/50 rounded text-sm group">
                          <div className="flex-1 min-w-0 mr-4">
                            <p className="truncate font-medium" title={m.file_name}>{m.file_name}</p>
                            <p className="text-[10px] text-muted-foreground">
                              {m.file_size ? formatFileSize(m.file_size) : '未知大小'} · {new Date(m.created_at).toLocaleString()}
                            </p>
                          </div>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                              <a href={m.file_url} target="_blank" rel="noreferrer">
                                <Eye className="h-4 w-4" />
                              </a>
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(m.id)}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 pb-10">
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        className="hidden" 
      />
      
      {['会前', '会中', '会后'].map(phase => renderPhaseSection(phase as MaterialPhase))}

      {status !== '待上会' && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-md flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-800">
            <p className="font-bold mb-1">资料完整性说明</p>
            <p>当前会议处于【{status}】阶段，请确保所有标有“必传”的资料均已上传。缺失必传资料可能会影响后续流程及审计合规性。</p>
          </div>
        </div>
      )}
    </div>
  );
}
