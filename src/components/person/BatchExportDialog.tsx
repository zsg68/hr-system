import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2, Download, CheckCircle2, FileSpreadsheet, FileText, Settings2 } from 'lucide-react';
import { toast } from 'sonner';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { Person } from '@/types/types';
import { prepareExportData, generateDocBinary, generateCustomDocBinary, TEMPLATES } from '@/utils/wordExport';
import { ExportType, EXPORT_CONFIGS } from '@/utils/tableExport';
import * as XLSX from 'xlsx';
import { 
  getEducationsByPersonId, 
  getWorkExperiencesByPersonId, 
  getWorkSubExperiencesByPersonId,
  getFamilyMembersByPersonId,
  getRewardPunishmentsByPersonId,
  getAnnualAssessmentsByPersonId,
  getProfessionalTitlesByPersonId,
  getCertificateQualificationsByPersonId,
  getRegistrationQualificationsByPersonId,
  getVocationalQualificationsByPersonId,
  getPassportsByPersonId,
  getPositionChangesByPersonId,
  getContractsByPersonId,
  getParttimesByPersonId,
  templateAPI
} from '@/db/api';
import { FIELD_MAPPING, SUB_FIELD_MAPPING } from '@/utils/excelImport';
import { Label } from '@/components/ui/label';
import { ExportTemplate } from '@/types/types';
import { Badge } from '@/components/ui/badge';

import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

interface BatchExportDialogProps {
  selectedPersons: Person[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function BatchExportDialog({ selectedPersons, open, onOpenChange, onSuccess }: BatchExportDialogProps) {
  const [loading, setLoading] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([ExportType.CADRE_FORM]);
  const [progress, setProgress] = useState(0);
  const [customTemplates, setCustomTemplates] = useState<ExportTemplate[]>([]);
  const [exportMode, setExportMode] = useState<'merged' | 'independent'>('merged');

  useEffect(() => {
    if (open) {
      templateAPI.getTemplates().then(setCustomTemplates).catch(console.error);
    }
  }, [open]);

  const toggleType = (type: string) => {
    setSelectedTypes(prev => 
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  const toggleAllExcel = () => {
    const excelKeys = Object.entries(EXPORT_CONFIGS)
      .filter(([_, cfg]) => cfg.type === 'EXCEL')
      .map(([key]) => key);
    
    const allExcelSelected = excelKeys.every(key => selectedTypes.includes(key));
    
    if (allExcelSelected) {
      setSelectedTypes(prev => prev.filter(t => !excelKeys.includes(t)));
    } else {
      setSelectedTypes(prev => Array.from(new Set([...prev, ...excelKeys])));
    }
  };

  const formatDateToExcel = (dateStr: any, format: string = 'xxxx.xx') => {
    if (!dateStr) return '';
    
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    if (format === 'xxxx/x/x' || format === 'xxxx.xx.xx') {
      return `${year}.${month}.${day}`;
    }
    
    return `${year}.${month}`;
  };

  const handleBatchExport = async () => {
    if (selectedPersons.length === 0 || selectedTypes.length === 0) return;
    setLoading(true);
    setProgress(0);
    const zip = new JSZip();
    let hasWord = false;
    let hasExcel = false;

    // 获取当前日期
    const now = new Date();
    const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    
    // 尝试获取统一的单位和部门信息
    const companies = Array.from(new Set(selectedPersons.map(p => p.company_name).filter(Boolean)));
    const depts = Array.from(new Set(selectedPersons.map(p => p.department).filter(Boolean)));
    
    const companyStr = companies.length === 1 ? `_${companies[0]}` : '';
    const deptStr = depts.length === 1 ? `_${depts[0]}` : '';
    const fileSuffix = `${companyStr}${deptStr}_${dateStr}`;

    const wordTypes = selectedTypes.filter(t => {
      const isCustom = customTemplates.some(ct => ct.id === t);
      const config = EXPORT_CONFIGS[t];
      return isCustom || (config && config.type === 'WORD');
    });
    
    const excelTypes = selectedTypes.filter(t => {
      const config = EXPORT_CONFIGS[t];
      return config && config.type === 'EXCEL';
    });

    try {
      // 1. 处理 Excel 导出
      let excelBlob: Blob | null = null;
      if (excelTypes.length > 0) {
        hasExcel = true;
        
        if (exportMode === 'merged') {
          const wb = XLSX.utils.book_new();
          for (let j = 0; j < excelTypes.length; j++) {
            const type = excelTypes[j];
            const config = EXPORT_CONFIGS[type];
            const mapping = typeToMapping(type);
            const allData: any[] = [];

            for (let i = 0; i < selectedPersons.length; i++) {
              const person = selectedPersons[i];
              const subData = await fetchSubDataForType(type, person.id);
              const processed = subData.map(item => ({
                ...item,
                name: person.name,
                id_card: person.id_card
              }));
              allData.push(...processed);
              setProgress(Math.round(((j * selectedPersons.length + i + 1) / (selectedTypes.length * selectedPersons.length)) * 100));
            }

            const excelRows = allData.map(item => {
              const row: Record<string, any> = {};
              Object.entries(mapping).forEach(([excelHeader, dbField]) => {
                let value = item[dbField];
                if (typeof value === 'boolean') {
                  value = value ? '是' : '否';
                } else if (excelHeader.includes('xxxx.xx') && value && !excelHeader.includes('xxxx.xx.xx')) {
                  value = formatDateToExcel(value, 'xxxx.xx');
                } else if (excelHeader.includes('xxxx.xx.xx') && value) {
                  value = formatDateToExcel(value, 'xxxx.xx.xx');
                } else if (excelHeader.includes('xxxx/x/x') && value) {
                  value = formatDateToExcel(value, 'xxxx.xx.xx');
                }
                row[excelHeader] = value || '';
              });
              return row;
            });

            const ws = XLSX.utils.json_to_sheet(excelRows, { header: Object.keys(mapping) });
            XLSX.utils.book_append_sheet(wb, ws, config.sheetName || `Sheet${j+1}`);
          }
          const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
          excelBlob = new Blob([wbout], { type: 'application/octet-stream' });
        } else {
          // 独立导出模式：每人生成一个 Excel，包含所选的所有 Excel 类型
          const excelWeight = wordTypes.length > 0 ? 50 : 100;
          for (let i = 0; i < selectedPersons.length; i++) {
            const person = selectedPersons[i];
            const wb = XLSX.utils.book_new();
            
            for (let j = 0; j < excelTypes.length; j++) {
              const type = excelTypes[j];
              const config = EXPORT_CONFIGS[type];
              const mapping = typeToMapping(type);
              const subData = await fetchSubDataForType(type, person.id);
              
              const excelRows = subData.map(item => {
                const row: Record<string, any> = {};
                Object.entries(mapping).forEach(([excelHeader, dbField]) => {
                  let value = item[dbField];
                  if (typeof value === 'boolean') {
                    value = value ? '是' : '否';
                  } else if (excelHeader.includes('xxxx.xx') && value && !excelHeader.includes('xxxx.xx.xx')) {
                    value = formatDateToExcel(value, 'xxxx.xx');
                  } else if (excelHeader.includes('xxxx.xx.xx') && value) {
                    value = formatDateToExcel(value, 'xxxx.xx.xx');
                  } else if (excelHeader.includes('xxxx/x/x') && value) {
                    value = formatDateToExcel(value, 'xxxx.xx.xx');
                  }
                  row[excelHeader] = value || '';
                });
                return row;
              });

              const ws = XLSX.utils.json_to_sheet(excelRows, { header: Object.keys(mapping) });
              XLSX.utils.book_append_sheet(wb, ws, config.sheetName || `Sheet${j+1}`);
            }
            
            const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
            const pExcelBlob = new Blob([wbout], { type: 'application/octet-stream' });
            // 命名规则：姓名_身份证后四位.xlsx (因为没有工号字段)
            const uniqueId = person.id_card ? `_${person.id_card.slice(-4)}` : '';
            zip.file(`${person.name}${uniqueId}.xlsx`, pExcelBlob);
            
            setProgress(Math.round(((i + 1) / selectedPersons.length) * excelWeight));
          }
        }
      }

      // 2. 处理 Word 导出
      if (wordTypes.length > 0) {
        hasWord = true;
        const excelProgress = excelTypes.length > 0 ? (exportMode === 'merged' ? 50 : 50) : 0;
        const wordWeight = excelTypes.length > 0 ? 50 : 100;
        
        for (let j = 0; j < wordTypes.length; j++) {
          const type = wordTypes[j];
          const customTemplate = customTemplates.find(t => t.id === type);
          const isCustom = !!customTemplate;
          const config = EXPORT_CONFIGS[type];
          const fileNameSuffix = isCustom ? customTemplate.name : (config?.name || '表单');

          for (let i = 0; i < selectedPersons.length; i++) {
            const person = selectedPersons[i];
            const [educations, workExps, subExps, family, rewards, assessments, certificates, posChanges] = await Promise.all([
              getEducationsByPersonId(person.id),
              getWorkExperiencesByPersonId(person.id),
              getWorkSubExperiencesByPersonId(person.id),
              getFamilyMembersByPersonId(person.id),
              getRewardPunishmentsByPersonId(person.id),
              getAnnualAssessmentsByPersonId(person.id),
              getCertificateQualificationsByPersonId(person.id),
              getPositionChangesByPersonId(person.id)
            ]);

            const titles = certificates
              .filter((c: any) => c.category === '职称证书')
              .map((c: any) => ({
                id: c.id,
                person_id: c.person_id,
                id_card: c.id_card,
                title_name: c.name,
                title_level: c.level || '',
                major: c.major || '',
                obtain_date: c.obtain_date || '',
                created_at: c.created_at,
                updated_at: c.updated_at
              }));

            const qualifications = certificates
              .filter((c: any) => c.category === '注册/执业资格' || c.category === '职业技能等级');

            let binary: Uint8Array;
            if (isCustom) {
              const { generateCustomDocBinary } = await import('@/utils/wordExport');
              binary = await generateCustomDocBinary(
                customTemplate, person, educations, workExps, subExps, family, rewards, assessments, posChanges, titles, qualifications
              );
            } else if (type === ExportType.CADRE_FORM) {
              const { exportCadreFormDirect } = await import('@/utils/wordExportDirect');
              const blob = await exportCadreFormDirect(
                person, educations, workExps, subExps, family, rewards, assessments, titles, '', '', false, posChanges, qualifications
              ) as Blob;
              const arrayBuffer = await blob.arrayBuffer();
              binary = new Uint8Array(arrayBuffer);
            } else if (type === ExportType.BASIC_FORM) {
              const { exportBasicFormDirect } = await import('@/utils/wordExportDirect');
              const blob = await exportBasicFormDirect(
                person, educations, workExps, subExps, family, rewards, assessments, titles, false, posChanges, qualifications
              ) as Blob;
              const arrayBuffer = await blob.arrayBuffer();
              binary = new Uint8Array(arrayBuffer);
            } else {
              const templatePath = TEMPLATES.BASIC;
              const data = await prepareExportData(
                person, educations, workExps, subExps, family, rewards, assessments
              );
              binary = await generateDocBinary(templatePath, data);
            }

            const folderName = wordTypes.length > 1 ? `${fileNameSuffix}/` : '';
            zip.file(`${folderName}${person.name}_${fileNameSuffix}_${dateStr}.docx`, binary);
            
            setProgress(Math.round(excelProgress + ((j * selectedPersons.length + i + 1) / (wordTypes.length * selectedPersons.length)) * wordWeight));
          }
        }
      }

      // 3. 最终下载
      if (hasWord || (hasExcel && exportMode === 'independent')) {
        if (hasExcel && exportMode === 'merged' && excelBlob) {
          zip.file(`汇总统计表${fileSuffix}.xlsx`, excelBlob);
        }
        const content = await zip.generateAsync({ type: 'blob' });
        saveAs(content, `批量导出${fileSuffix}.zip`);
      } else if (hasExcel && excelBlob) {
        saveAs(excelBlob, `汇总统计表${fileSuffix}.xlsx`);
      }

      toast.success('导出成功');
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      console.error('导出失败:', error);
      toast.error('导出失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const fetchSubDataForType = async (type: string, personId: string) => {
    switch (type) {
      case ExportType.PERSONNEL_ROSTER: return [selectedPersons.find(p => p.id === personId)];
      case ExportType.EDUCATION_LIST: return await getEducationsByPersonId(personId);
      case ExportType.WORK_EXPERIENCE_LIST: return await getWorkExperiencesByPersonId(personId);
      case ExportType.FAMILY_MEMBER_LIST: return await getFamilyMembersByPersonId(personId);
      case ExportType.PROFESSIONAL_TITLE_LIST: return await getProfessionalTitlesByPersonId(personId);
      case ExportType.ANNUAL_ASSESSMENT_LIST: return await getAnnualAssessmentsByPersonId(personId);
      case ExportType.REWARD_PUNISHMENT_LIST: return await getRewardPunishmentsByPersonId(personId);
      case ExportType.REG_QUALIFICATION_LIST: return await getRegistrationQualificationsByPersonId(personId);
      case ExportType.VOC_QUALIFICATION_LIST: return await getVocationalQualificationsByPersonId(personId);
      case ExportType.PASSPORT_LIST: return await getPassportsByPersonId(personId);
      case ExportType.POSITION_CHANGE_LIST: return await getPositionChangesByPersonId(personId);
      case ExportType.CONTRACT_LIST: return await getContractsByPersonId(personId);
      case ExportType.PARTTIME_LIST: return await getParttimesByPersonId(personId);
      default: return [];
    }
  };

  const typeToMapping = (type: string) => {
    const config = EXPORT_CONFIGS[type];
    if (type === ExportType.PERSONNEL_ROSTER) return FIELD_MAPPING;
    return SUB_FIELD_MAPPING[config?.sheetName || ''] || {};
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>批量导出文档</DialogTitle>
        </DialogHeader>
        
        <div className="py-6 space-y-6">
          <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
            <span className="text-sm font-medium">已选中人员</span>
            <span className="text-2xl font-bold text-primary">{selectedPersons.length} <span className="text-xs font-normal text-muted-foreground">人</span></span>
          </div>

          <div className="space-y-4">
            <Label className="text-sm font-semibold text-foreground flex items-center justify-between">
              导出模式
              <Settings2 className="h-4 w-4 text-muted-foreground" />
            </Label>
            <RadioGroup 
              value={exportMode} 
              onValueChange={(v: 'merged' | 'independent') => setExportMode(v)}
              className="grid grid-cols-2 gap-4"
            >
              <div className="flex items-center space-x-2 border rounded-md p-3 cursor-pointer hover:bg-accent transition-colors">
                <RadioGroupItem value="merged" id="mode-merged" />
                <Label htmlFor="mode-merged" className="cursor-pointer font-medium">标准汇总导出</Label>
              </div>
              <div className="flex items-center space-x-2 border rounded-md p-3 cursor-pointer hover:bg-accent transition-colors">
                <RadioGroupItem value="independent" id="mode-independent" />
                <Label htmlFor="mode-independent" className="cursor-pointer font-medium">独立文件压缩包</Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-4">
            <Label className="text-sm font-semibold text-foreground flex items-center justify-between">
              选择导出内容
              <span className="text-xs font-normal text-muted-foreground">已选 {selectedTypes.length} 项</span>
            </Label>
            
            <ScrollArea className="h-[300px] pr-4 border rounded-md p-4">
              <div className="space-y-6">
                <section className="space-y-3">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                    <FileText className="h-3 w-3" />
                    Word 表单 (单人独立文件)
                  </h4>
                  <div className="grid grid-cols-1 gap-2">
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id={ExportType.CADRE_FORM} 
                        checked={selectedTypes.includes(ExportType.CADRE_FORM)}
                        onCheckedChange={() => toggleType(ExportType.CADRE_FORM)}
                      />
                      <label htmlFor={ExportType.CADRE_FORM} className="text-sm font-medium leading-none cursor-pointer">干部任免审批表</label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id={ExportType.BASIC_FORM} 
                        checked={selectedTypes.includes(ExportType.BASIC_FORM)}
                        onCheckedChange={() => toggleType(ExportType.BASIC_FORM)}
                      />
                      <label htmlFor={ExportType.BASIC_FORM} className="text-sm font-medium leading-none cursor-pointer">基本情况登记表</label>
                    </div>
                    {customTemplates.map(template => (
                      <div key={template.id} className="flex items-center space-x-2">
                        <Checkbox 
                          id={template.id} 
                          checked={selectedTypes.includes(template.id)}
                          onCheckedChange={() => toggleType(template.id)}
                        />
                        <label htmlFor={template.id} className="text-sm font-medium leading-none cursor-pointer flex items-center gap-2">
                          {template.name}
                          <Badge variant="outline" className="text-[10px] h-4">自定义</Badge>
                        </label>
                      </div>
                    ))}
                  </div>
                </section>

                <Separator />

                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                      <FileSpreadsheet className="h-3 w-3 text-green-600" />
                      Excel 统计表 (汇总汇总)
                    </h4>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-6 text-xs text-primary"
                      onClick={toggleAllExcel}
                    >
                      {Object.entries(EXPORT_CONFIGS)
                        .filter(([_, cfg]) => cfg.type === 'EXCEL')
                        .every(([key]) => selectedTypes.includes(key)) ? '取消全选' : '全选'}
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    {Object.entries(EXPORT_CONFIGS)
                      .filter(([_, cfg]) => cfg.type === 'EXCEL')
                      .map(([key, cfg]) => (
                        <div key={key} className="flex items-center space-x-2">
                          <Checkbox 
                            id={key} 
                            checked={selectedTypes.includes(key)}
                            onCheckedChange={() => toggleType(key)}
                          />
                          <label htmlFor={key} className="text-sm font-medium leading-none cursor-pointer">{cfg.name}</label>
                        </div>
                      ))
                    }
                  </div>
                </section>

                {customTemplates.length > 0 && (
                  <>
                    <Separator />
                    <section className="space-y-3">
                      <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                        <FileText className="h-3 w-3 text-purple-500" />
                        自定义 Word 模板
                      </h4>
                      <div className="grid grid-cols-1 gap-3">
                        {customTemplates.map(t => (
                          <div key={t.id} className="flex items-center space-x-2">
                            <Checkbox 
                              id={t.id} 
                              checked={selectedTypes.includes(t.id)}
                              onCheckedChange={() => toggleType(t.id)}
                            />
                            <label htmlFor={t.id} className="text-sm font-medium leading-none cursor-pointer">{t.name}</label>
                          </div>
                        ))}
                      </div>
                    </section>
                  </>
                )}
              </div>
            </ScrollArea>
          </div>

          <div className="p-3 bg-blue-50 border border-blue-100 rounded-md">
            <p className="text-xs text-blue-600 leading-relaxed">
              提示：{exportMode === 'merged' 
                ? 'Word 表单将为每个选中的人员生成独立文档并打包下载；Excel 统计表将所有选中人员的数据汇总到一个工作簿中导出。'
                : '所有选中的文档（包括 Word 和 Excel）都将为每位人员生成独立文件，并打包到一个 ZIP 压缩包中下载。'
              }
            </p>
          </div>

          {loading && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span>正在处理数据...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div 
                  className="bg-primary h-full transition-all duration-300" 
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            取消
          </Button>
          <Button onClick={handleBatchExport} disabled={loading || selectedPersons.length === 0}>
            {loading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            开始导出
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
