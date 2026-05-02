import React, { useState, useEffect } from 'react';
import { ChangeEvent } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileUp, Download, AlertCircle, CheckCircle2, Loader2, Info, ArrowLeft, ArrowRight, FileCheck, Layers, Database, Shield, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { downloadImportTemplate, downloadImportTemplateWithValidation, parseImportFile, excelRowToPerson, excelRowToSubTable, validateImportData, ValidationError, checkConflicts, DataConflict, FIELD_MAPPING, SUB_FIELD_MAPPING, SUB_TABLE_UNIQUE_KEYS, checkSubTableConflicts, SubTableConflict, isSameValue, downloadSubTableTemplate, getCellValue } from '@/utils/excelImport';
import { bulkImportPersons, bulkImportSubTable, getPersonsByIdCards, getSubTableRecordsByIdCards, deleteAllPersonnelData, supabase, createOperationLog, queryPersons, getPersonByIdCard, updatePerson, uploadPersonPhoto } from '@/db/api';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { useNavigate } from 'react-router-dom';
import { 
  FileJson, 
  ChevronLeft, 
  Trash2, 
  Filter, 
  Users, 
  Search, 
  X, 
  XCircle, 
  FileDown, 
  ImageIcon, 
  RefreshCcw,
  Upload as UploadIcon
} from 'lucide-react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { compressImage } from '@/utils/image-utils';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import { useDictionaries } from '@/hooks/useDictionary';
import type { Person, PersonQueryParams } from '@/types/types';

const CONFIRMATION_TEXT = '确认删除全部数据';

const JSON_SUB_TABLES = [
  'education', 'work_experience', 'work_sub_experience', 'annual_assessment', 
  'certificate_qualification', 
  'passport', 'reward_punishment', 'family_member', 'parttime', 'contract', 
  'position_change', 'entry_record', 'dimission_record', 'secondment_record',
  'salary_adjust', 'probation_evaluation', 'retirement_confirm'
];

const EXPORT_OPTIONS = [
  { id: 'education', label: '教育经历' },
  { id: 'work_experience', label: '工作经历' },
  { id: 'work_sub_experience', label: '详细工作经历' },
  { id: 'annual_assessment', label: '年度考核' },
  { id: 'certificate_qualification', label: '证书资格 (职称/执业/职业)' },
  { id: 'passport', label: '出国证件' },
  { id: 'reward_punishment', label: '奖惩情况' },
  { id: 'family_member', label: '家庭成员及社会关系' },
  { id: 'parttime', label: '兼职情况' },
  { id: 'contract', label: '合同信息' },
  { id: 'position_change', label: '岗位变动' },
  { id: 'entry_record', label: '入职备案' },
  { id: 'dimission_record', label: '离职审批' },
  { id: 'secondment_record', label: '借调审批' },
  { id: 'salary_adjust', label: '薪酬调整' },
  { id: 'probation_evaluation', label: '试用期综合评价' },
  { id: 'retirement_confirm', label: '女职工退休年龄确认' },
];

interface JsonImportResult {
  total: number;
  success: number;
  fail: number;
  conflict: number;
  errors: { name: string; id_card: string; reason: string }[];
}

interface BatchUploadResult {
  fileName: string;
  idCard: string;
  status: 'success' | 'error' | 'pending';
  message?: string;
  personName?: string;
  url?: string;
}

export default function ImportPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [view, setView] = useState<'hub' | 'standard'>('hub');
  const [importType, setImportType] = useState<'full' | 'single'>('full');
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<'append' | 'update' | 'overwrite'>('update');
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [importMessage, setImportMessage] = useState('');
  const [step, setStep] = useState<'upload' | 'preview' | 'conflict' | 'result'>('upload');
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  const [conflicts, setConflicts] = useState<DataConflict[]>([]);
  const [conflictChoices, setConflictChoices] = useState<Record<string, 'excel' | 'existing'>>({});
  const [subTableConflicts, setSubTableConflicts] = useState<SubTableConflict[]>([]);
  const [subTableConflictChoices, setSubTableConflictChoices] = useState<Record<string, 'excel' | 'existing' | 'merge'>>({});
  const [excelData, setExcelData] = useState<Record<string, any[]>>({});
  const [previewSheet, setPreviewSheet] = useState<string | null>(null);
  const [existingRecordsForPreview, setExistingRecordsForPreview] = useState<Record<string, any[]>>({});
  const [comparing, setComparing] = useState(false);
  const [results, setResults] = useState<{
    success: number;
    failed: number;
    errors: string[];
    totalSheets: number;
    processedSheets: number;
  } | null>(null);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [showDiffOnly, setShowDiffOnly] = useState(false);
  const [validateBasicInfo, setValidateBasicInfo] = useState(true);
  const [validateSubTables, setValidateSubTables] = useState(false);
  const [dbIdCardToNameMap, setDbIdCardToNameMap] = useState<Map<string, string>>(new Map());

  // 全部数据删除相关状态
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteAgreed, setDeleteAgreed] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('excel');

  const { dictionaries } = useDictionaries(['person_status']);

  // JSON Import States
  const [jsonFile, setJsonFile] = useState<File | null>(null);
  const [jsonParsing, setJsonParsing] = useState(false);
  const [jsonData, setJsonData] = useState<any>(null);
  const [jsonPreviewData, setJsonPreviewData] = useState<any[]>([]);
  const [jsonImporting, setJsonImporting] = useState(false);
  const [jsonResult, setJsonResult] = useState<JsonImportResult | null>(null);

  // JSON Export States
  const [exportPersons, setExportPersons] = useState<Person[]>([]);
  const [exportTotal, setExportTotal] = useState(0);
  const [exportLoading, setExportLoading] = useState(false);
  const [exportPage, setExportPage] = useState(1);
  const exportPageSize = 20;
  const [exportSelectedIds, setExportSelectedIds] = useState<string[]>([]);
  const [exportAll, setExportAll] = useState(false);
  const [exportSelectedOptions, setExportSelectedOptions] = useState<string[]>(EXPORT_OPTIONS.map(o => o.id));
  const [exportFilters, setExportFilters] = useState<PersonQueryParams>({
    company_name: '',
    department: '',
    current_position: '',
    person_status: '在职'
  });
  const [exportCompanies, setExportCompanies] = useState<string[]>([]);
  const [exportFileName, setExportFileName] = useState(() => {
    const now = new Date();
    const ts = now.toISOString().slice(0, 16).replace(/[-T:]/g, '').slice(0, 12);
    return `人员数据_${ts}.json`;
  });
  const [isJsonExporting, setIsJsonExporting] = useState(false);

  // Photo Management States
  const [batchPhotoResults, setBatchPhotoResults] = useState<BatchUploadResult[]>([]);
  const [isBatchPhotoUploading, setIsBatchPhotoUploading] = useState(false);
  const [batchPhotoProgress, setBatchPhotoProgress] = useState(0);
  const batchPhotoFileInputRef = React.useRef<HTMLInputElement>(null);
  const [isPhotoExporting, setIsPhotoExporting] = useState(false);
  const [photoExportProgress, setPhotoExportProgress] = useState(0);

  const isDeleteAllowed = profile?.role === 'system_admin' || profile?.role === 'group_hr_admin';

  useEffect(() => {
    async function revalidate() {
      if (!excelData || Object.keys(excelData).length === 0) return;
      
      const errors = validateImportData(excelData, {
        validateBasicInfo,
        validateSubTables
      });

      // 额外的异步校验：如果缺少“基本信息”页，则校验分表中的姓名是否与数据库一致
      if (!excelData['基本信息']) {
        const idCardsToValidate = new Set<string>();
        const subSheetNames = Object.keys(excelData).filter(name => name !== '基本信息');
        
        subSheetNames.forEach(sheetName => {
          const rows = excelData[sheetName] || [];
          rows.forEach(r => {
            const idCard = String(getCellValue(r, '身份证号') || '').trim();
            if (idCard && getCellValue(r, '姓名')) idCardsToValidate.add(idCard);
          });
        });

        if (idCardsToValidate.size > 0) {
          let currentMap = dbIdCardToNameMap;
          // 检查是否有缺失的身份证号
          const missingIdCards = Array.from(idCardsToValidate).filter(id => !currentMap.has(id));
          
          if (missingIdCards.length > 0) {
            const existingPersons = await getPersonsByIdCards(missingIdCards);
            const newMap = new Map(currentMap);
            existingPersons.forEach(p => newMap.set(p.id_card, p.name));
            setDbIdCardToNameMap(newMap);
            currentMap = newMap;
          }

          subSheetNames.forEach(sheetName => {
            const rows = excelData[sheetName] || [];
            rows.forEach((row, rowIndex) => {
              const idCard = String(getCellValue(row, '身份证号') || '').trim();
              const name = String(getCellValue(row, '姓名') || '').trim();
              const dbName = currentMap.get(idCard);
              if (dbName && name && name !== dbName) {
                errors.push({
                  sheetName,
                  row: rowIndex + 2,
                  column: '姓名*',
                  message: `姓名与数据库不一致 (预期: ${dbName})`
                });
              }
            });
          });
        }
      }
      
      setValidationErrors(errors);
    }

    revalidate();
  }, [excelData, validateBasicInfo, validateSubTables]);

  const subTables = [
    '教育经历', '工作经历', '年度考核', '证书资格', '奖惩情况', '家庭成员',
    '岗位变动', '合同信息', '出国证件', '兼职情况'
  ];

  const handleDownloadValidatedTemplate = async () => {
    setDownloadingTemplate(true);
    const toastId = toast.loading('正在生成带数据验证的模板...');
    try {
      await downloadImportTemplateWithValidation();
      toast.success('模板下载成功！该模板包含下拉菜单限制，确保数据规范性。', { id: toastId });
    } catch (error) {
      console.error('下载模板失败:', error);
      toast.error('模板生成失败，请稍后重试', { id: toastId });
    } finally {
      setDownloadingTemplate(false);
    }
  };

  useEffect(() => {
    async function comparePreviewData() {
      if (!previewSheet || !excelData[previewSheet]) return;
      
      const rows = excelData[previewSheet].slice(0, 100);
      const idCards = Array.from(new Set(rows.map(r => getCellValue(r, '身份证号')).filter(Boolean)));
      if (idCards.length === 0) return;

      const dbTableMap: Record<string, string> = {
        '教育经历': 'education', '工作经历': 'work_experience', '年度考核': 'annual_assessment',
        '职称证书': 'certificate_qualification', '奖惩情况': 'reward_punishment', '家庭成员': 'family_member',
        '岗位变动': 'position_change', '合同信息': 'contract', '注册执业资格': 'certificate_qualification',
        '职业资格': 'certificate_qualification', '证书资格': 'certificate_qualification', '出国证件': 'passport', '兼职情况': 'parttime',
        '基本信息': 'person'
      };

      const dbTable = dbTableMap[previewSheet];
      if (!dbTable) return;

      setComparing(true);
      try {
        let existing: any[] = [];
        if (dbTable === 'persons') {
          existing = await getPersonsByIdCards(idCards);
        } else {
          existing = await getSubTableRecordsByIdCards(dbTable, idCards);
        }
        setExistingRecordsForPreview(prev => ({ ...prev, [previewSheet]: existing }));
      } finally {
        setComparing(false);
      }
    }

    if (previewSheet) {
      comparePreviewData();
    }
  }, [previewSheet, excelData]);


  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setImporting(true);
      try {
        let data = await parseImportFile(selectedFile);
        
        // 如果是单表导入模式，将第一个 sheet 映射为选中的分表名
        if (importType === 'single' && selectedSheet) {
          const firstSheetName = Object.keys(data)[0];
          if (firstSheetName && firstSheetName !== selectedSheet) {
            data = { [selectedSheet]: data[firstSheetName] };
          }
        }

        setExcelData(data);
        setStep('preview');
        toast.success('文件解析成功，正在进行数据校验...');
      } catch (err) {
        toast.error('文件解析失败，请检查格式');
        setFile(null);
      } finally {
        setImporting(false);
      }
    }
  };

  const handleImport = async () => {
    if (!file || Object.keys(excelData).length === 0) return;
    
    if (validationErrors.length > 0) {
      toast.error('请先修正数据中的格式错误');
      return;
    }

    // 在更新模式下，先检查冲突
    if (mode === 'update' && step !== 'conflict') {
      const basicData = excelData['基本信息'];
      setImporting(true);
      try {
        // 1. 收集所有涉及的身份证号并建立人员映射
        const allIdCards = new Set<string>();
        Object.values(excelData).forEach(rows => {
          rows.forEach(r => {
            const idCard = getCellValue(r, '身份证号');
            if (idCard) allIdCards.add(String(idCard).trim());
          });
        });
        
        const idCardsList = Array.from(allIdCards);
        const existingPersons = await getPersonsByIdCards(idCardsList);
        const personsMap: Record<string, string> = {};
        existingPersons.forEach(p => personsMap[p.id_card] = p.name);

        let foundConflicts: DataConflict[] = [];
        const basicData = excelData['基本信息'];

        if (basicData && importType !== 'single') {
          const excelPersons = basicData.map(excelRowToPerson);
          foundConflicts = checkConflicts(excelPersons, existingPersons);
          // 如果基本信息里有姓名，更新映射（以 Excel 为准）
          basicData.forEach(r => {
            const idCard = getCellValue(r, '身份证号');
            const name = getCellValue(r, '姓名');
            if (idCard && name) personsMap[String(idCard).trim()] = String(name);
          });
        }

        // 2. 子表冲突检测
        const allSubConflicts: SubTableConflict[] = [];
        let sheetNamesToCheck = Object.keys(excelData).filter(s => s !== '基本信息');
        if (importType === 'single' && selectedSheet !== 'all') {
          sheetNamesToCheck = sheetNamesToCheck.filter(s => s === selectedSheet);
        }

        const dbTableMap: Record<string, string> = {
          '教育经历': 'education', '工作经历': 'work_experience', '年度考核': 'annual_assessment',
          '证书资格': 'certificate_qualification', '职称证书': 'certificate_qualification', 
          '奖惩情况': 'reward_punishment', '家庭成员': 'family_member',
          '岗位变动': 'position_change', '合同信息': 'contract', 
          '注册执业资格': 'certificate_qualification',
          '职业资格': 'certificate_qualification', '出国证件': 'passport', '兼职情况': 'parttime'
        };

        for (const sheet of sheetNamesToCheck) {
          const mapping = SUB_FIELD_MAPPING[sheet];
          const dbTable = dbTableMap[sheet];

          if (mapping && dbTable && SUB_TABLE_UNIQUE_KEYS[sheet]) {
            let excelRows = excelData[sheet].map(r => excelRowToSubTable(sheet, r)).filter((item): item is any => !!item);
            
            // 补充证书分类
            if (dbTable === 'certificate_qualification') {
              excelRows = excelRows.map(item => {
                if (item && !item.category) {
                  if (sheet === '职称证书') item.category = '职称证书';
                  else if (sheet === '注册执业资格') item.category = '注册/执业资格';
                  else if (sheet === '职业资格') item.category = '职业资格';
                }
                return item;
              });
            }

            const existingRecords = await getSubTableRecordsByIdCards(dbTable, idCardsList);
            const foundSub = checkSubTableConflicts(sheet, excelRows as any[], existingRecords, personsMap);
            allSubConflicts.push(...foundSub);
          }
        }

        if (foundConflicts.length > 0 || allSubConflicts.length > 0) {
          setConflicts(foundConflicts);
          setSubTableConflicts(allSubConflicts);
          
          const initialChoices: Record<string, 'excel' | 'existing'> = {};
          foundConflicts.forEach(c => initialChoices[c.id_card] = 'excel');
          setConflictChoices(initialChoices);

          const initialSubChoices: Record<string, 'excel' | 'existing' | 'merge'> = {};
          allSubConflicts.forEach(c => initialSubChoices[`${c.sheetName}|${c.id_card}|${c.uniqueKey}`] = 'merge');
          setSubTableConflictChoices(initialSubChoices);

          setStep('conflict');
          setImporting(false);
          return;
        }
      } catch (err) {
        toast.error('冲突检测失败');
        setImporting(false);
        return;
      }
    }

    setImporting(true);
    setResults(null);
    setProgress(5);

    try {
      const sheetNames = Object.keys(excelData);
      let totalSuccess = 0;
      let totalFailed = 0;
      const allErrors: string[] = [];

      // 1. 处理基本信息
      const basicData = excelData['基本信息'];
      if (basicData) {
        setProgress(20);
        setImportMessage('正在准备基本信息数据...');
        let persons = basicData.map(excelRowToPerson);
        if (mode === 'update' && conflicts.length > 0) {
          persons = persons.map(p => {
            const choice = conflictChoices[p.id_card];
            if (choice === 'existing') return { id_card: p.id_card, _skip: true };
            return p;
          }).filter(p => !p._skip);
        }

        if (persons.length > 0) {
          const personResult = await bulkImportPersons(persons as any[], mode, (curr, total, msg) => {
            setImportMessage(msg);
            setProgress(10 + (curr / total) * 15);
          });
          totalSuccess += personResult.success;
          totalFailed += personResult.failed;
          allErrors.push(...personResult.errors.map(err => `[基本信息] ${err}`));
        }
      }

      // 2. 处理子表
      let otherSheets = Object.keys(excelData).filter(s => s !== '基本信息');
      if (importType === 'single' && selectedSheet !== 'all') {
        otherSheets = otherSheets.filter(s => s === selectedSheet);
      }

      const dbTableMap: Record<string, string> = {
        '教育经历': 'education', '工作经历': 'work_experience', '年度考核': 'annual_assessment',
        '证书资格': 'certificate_qualification', '职称证书': 'certificate_qualification',
        '奖惩情况': 'reward_punishment', '家庭成员': 'family_member',
        '岗位变动': 'position_change', '合同信息': 'contract', 
        '注册执业资格': 'certificate_qualification',
        '职业资格': 'certificate_qualification', '出国证件': 'passport', '兼职情况': 'parttime'
      };

      for (let i = 0; i < otherSheets.length; i++) {
        const sheet = otherSheets[i];
        const dbTable = dbTableMap[sheet];
        if (dbTable) {
          const sheetRows = excelData[sheet];
          if (!sheetRows) continue;

          let data = sheetRows.map(r => excelRowToSubTable(sheet, r)).filter((item): item is any => !!item);
          
          // 如果映射到证书表且没有分类字段，则根据表名补充分类
          if (dbTable === 'certificate_qualification') {
            data = data.map(item => {
              if (item && !item.category) {
                if (sheet === '职称证书') item.category = '职称证书';
                else if (sheet === '注册执业资格') item.category = '注册/执业资格';
                else if (sheet === '职业资格') item.category = '职业资格';
              }
              return item;
            });
          }
          
          if (mode === 'update') {
            setImportMessage(`正在检查分表 [${sheet}] 冲突...`);
            const uniqueKeys = SUB_TABLE_UNIQUE_KEYS[sheet];
            if (uniqueKeys) {
              const idCards = Array.from(new Set(data.map(d => d.id_card)));
              const existingRecords = await getSubTableRecordsByIdCards(dbTable, idCards);
              
              data = data.map(item => {
                if (!item) return null;
                const uniqueKey = uniqueKeys.map(k => String(item[k])).join('|');
                
                // 查找数据库中是否存在匹配唯一键的记录
                const dbRecord = existingRecords.find(dbR => {
                  if (dbR.id_card !== item.id_card) return false;
                  return uniqueKeys.every(key => isSameValue(item[key], dbR[key], key));
                });
                
                if (dbRecord) {
                  // 存在匹配记录，检查是否有字段差异
                  const hasDiff = Object.entries(item).some(([field, value]) => {
                    if (['id', 'person_id', 'id_card', 'created_at', 'updated_at'].includes(field)) return false;
                    if (value === undefined || value === null || value === '') return false;
                    return !isSameValue(value, dbRecord[field], field);
                  });
                  
                  // 如果完全相同且在更新模式下，静默跳过（防止重复插入）
                  if (!hasDiff) return null;
                  
                  // 如果有差异，根据之前的选择进行处理
                  const choiceKey = `${sheet}|${item.id_card}|${uniqueKey}`;
                  const choice = subTableConflictChoices[choiceKey];
                  
                  if (choice === 'existing') return null;
                  if (choice === 'excel') return { ...item, _action: 'update', _id: dbRecord.id };
                  // 默认为合并
                  return { ...item, _action: 'merge', _id: dbRecord.id };
                }
                return item;
              }).filter((item): item is any => !!item);
            }
          }
          
          const startProgress = 30 + (i / otherSheets.length) * 60;
          const endProgress = 30 + ((i + 1) / otherSheets.length) * 60;
          
          const subResult = await bulkImportSubTable(dbTable, data, (curr, total, msg) => {
            setImportMessage(msg);
            setProgress(startProgress + (curr / total) * (endProgress - startProgress));
          });
          totalSuccess += subResult.success;
          totalFailed += subResult.failed;
          allErrors.push(...subResult.errors.map(err => `[${sheet}] ${err}`));
        }
      }

      setResults({ success: totalSuccess, failed: totalFailed, errors: allErrors, totalSheets: sheetNames.length, processedSheets: sheetNames.length });
      setProgress(100);
      setStep('result');
      toast.success('导入任务完成');
    } catch (error) {
      toast.error(`导入失败: ${(error as Error).message}`);
    } finally {
      setImporting(false);
    }
  };

  const handleJsonFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    
    if (!selectedFile.name.endsWith('.json')) {
      toast.error('仅支持 .json 格式文件');
      return;
    }

    setJsonFile(selectedFile);
    setJsonParsing(true);
    setJsonResult(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = JSON.parse(e.target?.result as string);
        if (!content.data || !Array.isArray(content.data)) {
          throw new Error('无效的 JSON 格式：缺少 data 数组');
        }
        setJsonData(content);
        setJsonPreviewData(content.data.slice(0, 10));
        toast.success(`解析成功，共 ${content.data.length} 条记录`);
      } catch (err: any) {
        toast.error('解析失败: ' + err.message);
        setJsonFile(null);
      } finally {
        setJsonParsing(false);
      }
    };
    reader.readAsText(selectedFile);
  };

  async function handleJsonImport() {
    if (!jsonData || !jsonData.data) return;
    
    setJsonImporting(true);
    const stats: JsonImportResult = {
      total: jsonData.data.length,
      success: 0,
      fail: 0,
      conflict: 0,
      errors: []
    };

    try {
      for (const item of jsonData.data) {
        if (!item.name || !item.id_card) {
          stats.fail++;
          stats.errors.push({ name: item.name || '未知', id_card: item.id_card || '未知', reason: '缺少必填字段' });
          continue;
        }

        const { data: existing } = await supabase.from('person').select('id').eq('id_card', item.id_card).is('deleted_at', null).maybeSingle();
        if (existing) {
          stats.conflict++;
          stats.errors.push({ name: item.name, id_card: item.id_card, reason: '人员已存在' });
          continue;
        }

        const personData = { ...item };
        const subData: any = {};
        JSON_SUB_TABLES.forEach(table => {
          if (Array.isArray(personData[table])) {
            subData[table] = personData[table];
          }
          delete personData[table];
        });
        
        delete personData.id;
        delete personData.created_at;
        delete personData.updated_at;
        delete personData.deleted_at;

        const personDataToInsert = { ...personData };
        if (profile?.id) personDataToInsert.created_by = profile.id;

        const { data: newPerson, error: pError } = await supabase.from('person').insert(personDataToInsert).select('id').single();

        if (pError) {
          stats.fail++;
          stats.errors.push({ name: item.name, id_card: item.id_card, reason: '主表写入失败: ' + pError.message });
          continue;
        }

        const personId = newPerson.id;
        const workExpIdMap: Record<string, string> = {};
        
        for (const table of JSON_SUB_TABLES) {
          if (subData[table] && subData[table].length > 0) {
            try {
              if (table === 'work_experience') {
                for (const row of subData[table]) {
                  const oldId = row.id;
                  const cleanedRow = { ...row, person_id: personId, id_card: item.id_card };
                  delete cleanedRow.id; delete cleanedRow.created_at; delete cleanedRow.updated_at;
                  const { data: newWorkExp, error: weError } = await supabase.from('work_experience').insert(cleanedRow).select('id').single();
                  if (weError) throw new Error(`工作经历写入失败: ${weError.message}`);
                  if (oldId && newWorkExp) workExpIdMap[oldId] = newWorkExp.id;
                }
              } else if (table === 'work_sub_experience') {
                const rowsToInsert = subData[table].map((row: any) => {
                  const cleanedRow = { ...row, person_id: personId, id_card: item.id_card };
                  if (row.work_experience_id && workExpIdMap[row.work_experience_id]) cleanedRow.work_experience_id = workExpIdMap[row.work_experience_id];
                  delete cleanedRow.id; delete cleanedRow.created_at; delete cleanedRow.updated_at;
                  return cleanedRow;
                });
                const { error: sError } = await supabase.from(table).insert(rowsToInsert);
                if (sError) throw sError;
              } else {
                const rowsToInsert = subData[table].map((row: any) => {
                  const cleanedRow = { ...row, person_id: personId, id_card: item.id_card };
                  delete cleanedRow.id; delete cleanedRow.created_at; delete cleanedRow.updated_at;
                  return cleanedRow;
                });
                const { error: sError } = await supabase.from(table).insert(rowsToInsert);
                if (sError) throw sError;
              }
            } catch (err: any) {
              stats.errors.push({ name: item.name, id_card: item.id_card, reason: `子表(${table})失败: ${err.message}` });
            }
          }
        }
        stats.success++;
      }

      setJsonResult(stats);
      if (profile?.id) {
        await createOperationLog({
          operator_id: profile.id, operator_name: profile.full_name || '未知',
          operation_time: new Date().toISOString(), operation_type: '导入', operation_object: 'JSON数据导入',
          operation_detail: `成功: ${stats.success}, 冲突: ${stats.conflict}, 失败: ${stats.fail}`
        });
      }
      toast.success('JSON 导入完成');
    } catch (error: any) {
      toast.error('导入失败: ' + error.message);
    } finally {
      setJsonImporting(false);
    }
  }

  // JSON Export Handlers
  useEffect(() => {
    if (activeTab === 'json_export') fetchExportPersons();
  }, [exportPage, exportFilters, activeTab]);

  useEffect(() => {
    async function fetchCompanies() {
      const { data } = await supabase.from('person').select('company_name').is('deleted_at', null);
      if (data) setExportCompanies(Array.from(new Set(data.map(d => d.company_name))).filter(Boolean) as string[]);
    }
    fetchCompanies();
  }, []);

  async function fetchExportPersons() {
    setExportLoading(true);
    try {
      const result = await queryPersons({ ...exportFilters, page: exportPage, page_size: exportPageSize });
      setExportPersons(result.data);
      setExportTotal(result.total);
    } catch (error) {
      toast.error('获取人员数据失败');
    } finally {
      setExportLoading(false);
    }
  }

  const handleJsonExport = async () => {
    const idsToExport = exportAll ? [] : exportSelectedIds;
    if (!exportAll && idsToExport.length === 0) { toast.error('请至少选择一名人员'); return; }
    
    setIsJsonExporting(true);
    try {
      let personsToExport: any[] = [];
      if (exportAll) {
        const { data, error } = await supabase.from('person').select('*').is('deleted_at', null);
        if (error) throw error;
        personsToExport = data || [];
      } else {
        // 使用分批获取或 RPC 避免 414 错误
        const BATCH_SIZE = 100;
        for (let i = 0; i < idsToExport.length; i += BATCH_SIZE) {
          const chunk = idsToExport.slice(i, i + BATCH_SIZE);
          const { data, error } = await supabase.from('person').select('*').in('id', chunk);
          if (error) throw error;
          if (data) personsToExport = [...personsToExport, ...data];
        }
      }

      const personIds = personsToExport.map(p => p.id);
      const failedTables: string[] = [];
      if (exportSelectedOptions.length > 0 && personIds.length > 0) {
        for (const table of exportSelectedOptions) {
          const chunkSize = 50;
          for (let i = 0; i < personIds.length; i += chunkSize) {
            const chunk = personIds.slice(i, i + chunkSize);
            const { data, error } = await supabase.from(table).select('*').in('person_id', chunk);
            if (error) { failedTables.push(table); continue; }
            if (data) {
              data.forEach(row => {
                const person = personsToExport.find(p => p.id === row.person_id);
                if (person) {
                  if (!person[table]) person[table] = [];
                  person[table].push(row);
                }
              });
            }
          }
        }
      }

      const jsonOutput = {
        version: "1.0", export_time: new Date().toLocaleString(), total_count: personsToExport.length,
        included_tables: ['person', ...exportSelectedOptions], data: personsToExport
      };

      const blob = new Blob([JSON.stringify(jsonOutput, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = exportFileName.endsWith('.json') ? exportFileName : `${exportFileName}.json`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);

      if (profile?.id) {
        await createOperationLog({
          operator_id: profile.id, operator_name: profile.full_name || '未知',
          operation_time: new Date().toISOString(), operation_type: '导出', operation_object: 'JSON数据导出',
          operation_detail: `导出了 ${personsToExport.length} 条人员数据`
        });
      }
      toast.success(`导出成功，包含 ${personsToExport.length} 条人员数据`);
    } catch (error: any) {
      toast.error('导出失败: ' + error.message);
    } finally {
      setIsJsonExporting(false);
    }
  }

  // Photo Management Handlers
  const handleBatchPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (files.length > 50) { toast.error('一次最多支持上传50张照片'); return; }
    setBatchPhotoResults(files.map(file => ({
      fileName: file.name, idCard: file.name.split('.')[0], status: 'pending'
    })));
  };

  const startBatchPhotoUpload = async () => {
    if (batchPhotoResults.length === 0 || isBatchPhotoUploading) return;
    setIsBatchPhotoUploading(true); setBatchPhotoProgress(0);
    const files = batchPhotoFileInputRef.current?.files;
    if (!files) return;
    let successCount = 0; let failCount = 0;
    for (let i = 0; i < batchPhotoResults.length; i++) {
      const item = batchPhotoResults[i];
      const file = Array.from(files).find(f => f.name === item.fileName);
      if (!file) { updateBatchPhotoItem(i, { status: 'error', message: '文件丢失' }); failCount++; continue; }
      try {
        const person = await getPersonByIdCard(item.idCard);
        if (!person) { updateBatchPhotoItem(i, { status: 'error', message: '身份证号不存在' }); failCount++; continue; }
        updateBatchPhotoItem(i, { personName: person.name });
        const compressResult = await compressImage(file);
        const fileName = `photos/${person.id_card}/${Date.now()}-${compressResult.file.name.replace(/[^a-zA-Z0-9.]/g, '')}`;
        const url = await uploadPersonPhoto(compressResult.file, fileName);
        await updatePerson(person.id, { photo_url: url });
        updateBatchPhotoItem(i, { status: 'success', url: url });
        successCount++;
      } catch (error) {
        updateBatchPhotoItem(i, { status: 'error', message: (error as Error).message }); failCount++;
      }
      setBatchPhotoProgress(Math.round(((i + 1) / batchPhotoResults.length) * 100));
    }
    setIsBatchPhotoUploading(false);
    toast.success(`批量上传完成: 成功 ${successCount} 条, 失败 ${failCount} 条`);
  };

  const updateBatchPhotoItem = (index: number, update: Partial<BatchUploadResult>) => {
    setBatchPhotoResults(prev => prev.map((item, i) => i === index ? { ...item, ...update } : item));
  };

  const handlePhotoExport = async () => {
    setIsPhotoExporting(true); setPhotoExportProgress(0);
    try {
      const { data: personsWithPhotos } = await queryPersons({ has_photo: true, page_size: 1000 });
      if (!personsWithPhotos || personsWithPhotos.length === 0) { toast.error('系统中无员工照片'); return; }
      const zip = new JSZip(); const folder = zip.folder("员工照片");
      for (let i = 0; i < personsWithPhotos.length; i++) {
        const p = personsWithPhotos[i];
        if (!p.photo_url) continue;
        try {
          const response = await fetch(p.photo_url); const blob = await response.blob();
          const extension = p.photo_url.split('.').pop()?.split('?')[0] || 'jpg';
          folder?.file(`${p.name}_${p.id_card}.${extension}`, blob);
        } catch (e) { console.error(e); }
        setPhotoExportProgress(Math.round(((i + 1) / personsWithPhotos.length) * 100));
      }
      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, `浦江城投_员工照片导出_${new Date().toISOString().split('T')[0]}.zip`);
      toast.success('照片导出完成');
    } catch (error) {
      toast.error('照片导出失败');
    } finally {
      setIsPhotoExporting(false); setPhotoExportProgress(0);
    }
  };

  const handleDeleteAll = async () => {
    if (deleteConfirmText !== CONFIRMATION_TEXT || !deleteAgreed) {
      toast.error('请完成所有确认步骤');
      return;
    }

    setDeleteLoading(true);
    try {
      if (!profile) throw new Error('用户信息未加载');
      await deleteAllPersonnelData(profile);
      toast.success('所有人员数据已成功删除');
      setDeleteConfirmText('');
      setDeleteAgreed(false);
      navigate('/persons');
    } catch (error: any) {
      console.error('Delete all data error:', error);
      toast.error(`删除失败: ${error.message}`);
    } finally {
      setDeleteLoading(false);
    }
  };

  const reset = () => {
    setFile(null); setExcelData({}); setValidationErrors([]); setResults(null); setStep('upload'); setProgress(0);
  };

  if (view === 'hub') {
    return (
      <div className="container mx-auto py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">人事档案数据导入</h1>
          <p className="text-muted-foreground">请选择您需要的数据导入方式</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="hover:border-primary cursor-pointer transition-all hover:shadow-md group" onClick={() => setView('standard')}>
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                <FileUp className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="text-xl">通用导入</CardTitle>
              <CardDescription className="text-base">
                支持上传单个 Excel、JSON 或照片压缩包。适用于增量更新、分表导入或系统数据全量迁移。
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="text-sm text-muted-foreground space-y-2">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-500" /> 支持标准 Excel 档案模板</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-500" /> 支持 JSON 格式批量导入导出</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-500" /> 支持证件照片批量上传管理</li>
              </ul>
            </CardContent>
            <CardFooter>
              <Button 
                variant="ghost" 
                className="w-full group-hover:bg-primary group-hover:text-primary-foreground"
                onClick={(e) => {
                  e.stopPropagation();
                  setView('standard');
                }}
              >
                进入通用导入 <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>

          <Card className="hover:border-primary cursor-pointer transition-all hover:shadow-md group" onClick={() => navigate('/persons/bulk-import')}>
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                <Layers className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="text-xl">批量导入</CardTitle>
              <CardDescription className="text-base">
                支持同时选择并上传多个独立的 Excel 档案文件（每个文件代表一位员工）。适用于新员工集中入职建档。
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="text-sm text-muted-foreground space-y-2">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-500" /> 一次性上传多个独立档案文件</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-500" /> 独立解析每个文件的完整档案数据</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-500" /> 实时显示每个文件的导入成功/失败状态</li>
              </ul>
            </CardContent>
            <CardFooter>
              <Button 
                variant="ghost" 
                className="w-full group-hover:bg-primary group-hover:text-primary-foreground"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate('/persons/bulk-import');
                }}
              >
                进入批量导入 <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full p-6">
      <div className="flex items-center gap-2 mb-2">
        <Button variant="ghost" size="sm" onClick={() => setView('hub')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> 返回导入方式选择
        </Button>
      </div>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="mb-4 flex flex-wrap h-auto gap-1 bg-muted/50 p-1">
          <TabsTrigger value="excel" className="px-6">Excel 导入</TabsTrigger>
          <TabsTrigger value="json_import" className="px-6">JSON 导入</TabsTrigger>
          <TabsTrigger value="json_export" className="px-6">JSON 导出</TabsTrigger>
          <TabsTrigger value="photo_manage" className="px-6">照片管理</TabsTrigger>
          {isDeleteAllowed && <TabsTrigger value="delete" className="px-6 text-destructive data-[state=active]:text-destructive">数据删除</TabsTrigger>}
        </TabsList>

        <TabsContent value="excel" className="space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold tracking-tight">数据导入</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={downloadImportTemplate}>
            <Download className="mr-2 h-4 w-4" />下载基础模板
          </Button>
          <Button 
            variant="default" 
            onClick={handleDownloadValidatedTemplate}
            disabled={downloadingTemplate}
          >
            {downloadingTemplate ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Shield className="mr-2 h-4 w-4" />
            )}
            下载带验证模板（推荐）
          </Button>
        </div>
      </div>

      <Alert>
        <Info className="h-4 w-4" />
        <AlertTitle>模板说明</AlertTitle>
        <AlertDescription>
          <div className="space-y-1 text-sm">
            <p>• <strong>基础模板</strong>：仅包含表头的简单模板，适合熟悉系统的用户。</p>
            <p>• <strong>带验证模板（推荐）</strong>：包含下拉菜单限制、使用说明和示例数据，确保数据规范性，推荐首次使用。</p>
          </div>
        </AlertDescription>
      </Alert>

      <div className="flex items-center justify-center gap-4">
        <div className={`flex items-center gap-2 ${step === 'upload' ? 'text-primary font-semibold' : 'text-muted-foreground'}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step === 'upload' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>1</div>
          <span>上传文件</span>
        </div>
        <ArrowRight className="h-4 w-4 text-muted-foreground" />
        <div className={`flex items-center gap-2 ${step === 'preview' || step === 'conflict' ? 'text-primary font-semibold' : 'text-muted-foreground'}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step === 'preview' || step === 'conflict' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>2</div>
          <span>数据预览与冲突处理</span>
        </div>
        <ArrowRight className="h-4 w-4 text-muted-foreground" />
        <div className={`flex items-center gap-2 ${step === 'result' ? 'text-primary font-semibold' : 'text-muted-foreground'}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step === 'result' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>3</div>
          <span>导入结果</span>
        </div>
      </div>

      <div className="grid gap-6">
        {step === 'upload' && (
          <Card>
            <CardHeader>
              <CardTitle>数据批量导入</CardTitle>
              <CardDescription>支持全量数据导入或各分表数据单独导入</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Tabs value={importType} onValueChange={(v) => { setImportType(v as any); setFile(null); setExcelData({}); }} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="full" className="flex items-center gap-2">
                    <Layers className="h-4 w-4" /> 全量数据导入
                  </TabsTrigger>
                  <TabsTrigger value="single" className="flex items-center gap-2">
                    <Database className="h-4 w-4" /> 分表单独导入
                  </TabsTrigger>
                </TabsList>
                <div className="mt-4 p-4 border rounded-lg bg-muted/30">
                  {importType === 'full' ? (
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1 space-y-1">
                        <p className="text-sm font-medium">全量导入模式</p>
                        <p className="text-xs text-muted-foreground">上传包含“基本信息”及各分表的多 Sheet Excel 文件，实现全员档案一键同步。</p>
                      </div>
                      <Button variant="outline" size="sm" onClick={downloadImportTemplate} className="shrink-0">
                        <Download className="mr-2 h-3 w-3" /> 下载全量模板
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex-1 space-y-1">
                          <p className="text-sm font-medium">分表单独导入模式</p>
                          <p className="text-xs text-muted-foreground">选择特定的分表，上传对应的单 Sheet Excel 文件进行局部数据更新。</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                        <div className="space-y-2">
                          <Label>选择分表类型</Label>
                          <Select value={selectedSheet} onValueChange={setSelectedSheet}>
                            <SelectTrigger>
                              <SelectValue placeholder="请选择要导入的分表" />
                            </SelectTrigger>
                            <SelectContent>
                              {subTables.map(sheet => (
                                <SelectItem key={sheet} value={sheet}>{sheet}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <Button 
                          variant="outline" 
                          disabled={!selectedSheet || downloadingTemplate} 
                          onClick={async () => {
                            if (selectedSheet) {
                              setDownloadingTemplate(true);
                              const toastId = toast.loading(`正在生成${selectedSheet}模板...`);
                              try {
                                await downloadSubTableTemplate(selectedSheet);
                                toast.success('模板生成成功', { id: toastId });
                              } catch (error) {
                                console.error('下载模板失败:', error);
                                toast.error('模板生成失败', { id: toastId });
                              } finally {
                                setDownloadingTemplate(false);
                              }
                            }
                          }}
                          className="w-full md:w-auto"
                        >
                          {downloadingTemplate ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <Download className="mr-2 h-4 w-4" />
                          )}
                          下载{selectedSheet || '分表'}模板
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </Tabs>

              <div className="grid gap-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="file">选择上传文件 (.xlsx)</Label>
                  <input 
                    id="file" 
                    type="file" 
                    accept=".xlsx" 
                    onChange={handleFileChange} 
                    disabled={importing || (importType === 'single' && !selectedSheet)} 
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50" 
                  />
                  {importType === 'single' && !selectedSheet && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" /> 请先选择分表类型，再上传文件
                    </p>
                  )}
                </div>
                <div className="space-y-3">
                  <Label>数据处理模式</Label>
                  <RadioGroup value={mode} onValueChange={(v) => setMode(v as any)} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className={cn(
                      "flex items-center space-x-2 border p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer",
                      mode === 'append' && "border-primary/50 bg-primary/5"
                    )}>
                      <RadioGroupItem value="append" id="append" />
                      <Label htmlFor="append" className="cursor-pointer font-normal">
                        追加模式
                        <span className="block text-xs text-muted-foreground">仅新增记录，不改变已有数据</span>
                      </Label>
                    </div>
                    <div className={cn(
                      "flex items-center space-x-2 border p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer",
                      mode === 'update' && "border-primary/50 bg-primary/5"
                    )}>
                      <RadioGroupItem value="update" id="update" />
                      <Label htmlFor="update" className="cursor-pointer font-normal">
                        智能更新
                        <span className="block text-xs text-muted-foreground">匹配唯一键，更新差异字段</span>
                      </Label>
                    </div>
                    <div className={cn(
                      "flex items-center space-x-2 border p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer",
                      mode === 'overwrite' && "border-primary/50 bg-primary/5"
                    )}>
                      <RadioGroupItem value="overwrite" id="overwrite" />
                      <Label htmlFor="overwrite" className="cursor-pointer font-normal">
                        全量覆盖
                        <span className="block text-xs text-muted-foreground">清空旧记录，以新数据为准</span>
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="space-y-3 pt-2">
                  <Label>数据校验选项</Label>
                  <div className="flex flex-wrap gap-6">
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="validateBasic" 
                        checked={validateBasicInfo} 
                        onCheckedChange={(checked) => setValidateBasicInfo(!!checked)} 
                      />
                      <Label htmlFor="validateBasic" className="text-sm cursor-pointer font-normal">校验基本信息必填项</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="validateSub" 
                        checked={validateSubTables} 
                        onCheckedChange={(checked) => setValidateSubTables(!!checked)} 
                      />
                      <Label htmlFor="validateSub" className="text-sm cursor-pointer font-normal">校验子表单必填项</Label>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter className="bg-muted/30 pt-6 rounded-b-lg">
              <div className="text-sm text-muted-foreground flex items-start gap-2">
                <Info className="h-4 w-4 mt-0.5 text-blue-500" />
                <div className="space-y-1">
                  <p>提示：</p>
                  <ul className="list-disc list-inside space-y-0.5 ml-2">
                    <li>所有分表记录必须包含“身份证号*”列，用于关联对应人员。</li>
                    <li>身份证号必须已存在于系统中，否则该条分表数据将导入失败。</li>
                    <li>日期格式推荐使用 xxxx.xx (如 2024.01) 或标准日期格式。</li>
                  </ul>
                </div>
              </div>
            </CardFooter>
          </Card>
        )}

        {step === 'preview' && (
          <Card>
            <CardHeader>
              <CardTitle>数据预览与校验</CardTitle>
              <CardDescription>文件名: {file?.name} | 解析出 {Object.keys(excelData).length} 个 Sheet</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {validationErrors.length > 0 ? (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>数据校验未通过</AlertTitle>
                  <AlertDescription>发现 {validationErrors.length} 个格式错误，请修正后重新上传。</AlertDescription>
                </Alert>
              ) : (
                <Alert className="bg-green-50 border-green-200">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <AlertTitle className="text-green-800">校验通过</AlertTitle>
                  <AlertDescription className="text-green-700">数据格式符合系统要求，可以执行导入。</AlertDescription>
                </Alert>
              )}
              
              <div className="space-y-4">
                <Label>解析统计 (点击 Sheet 查看预览数据)</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {Object.entries(excelData).map(([name, rows]) => (
                    <Button 
                      key={name} 
                      variant={previewSheet === name ? 'default' : 'outline'}
                      size="sm"
                      className="justify-between"
                      onClick={() => setPreviewSheet(name === previewSheet ? null : name)}
                    >
                      <span className="truncate">{name}</span>
                      <Badge variant={previewSheet === name ? 'secondary' : 'outline'}>{rows.length}</Badge>
                    </Button>
                  ))}
                </div>

                {previewSheet && excelData[previewSheet] && (
                  <div className="space-y-2 border rounded-md p-4 bg-muted/20">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-4">
                        <h4 className="text-sm font-semibold text-primary">Sheet: {previewSheet} 预览 (前100条)</h4>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-orange-50 border border-orange-200 px-2 py-0.5 rounded">
                          <div className="w-2.5 h-2.5 bg-orange-100 border border-orange-300 rounded" />
                          <span>橙色表示与现有系统记录存在差异（鼠标悬停查看原值）</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                          <div className="w-2.5 h-2.5 bg-blue-100 border border-blue-300 rounded" />
                          <span>蓝色表示新记录</span>
                        </div>
                        <div className="flex items-center space-x-2 bg-muted/50 px-2 py-0.5 rounded border">
                          <Checkbox 
                            id="showDiffOnly" 
                            checked={showDiffOnly} 
                            onCheckedChange={(checked) => setShowDiffOnly(!!checked)} 
                          />
                          <label 
                            htmlFor="showDiffOnly" 
                            className="text-xs font-medium leading-none cursor-pointer select-none"
                          >
                            仅显示有差异行
                          </label>
                        </div>
                        {comparing && <Loader2 className="h-3 w-3 animate-spin" />}
                      </div>
                      <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setPreviewSheet(null)}>隐藏预览</Button>
                    </div>
                    <ScrollArea className="h-[350px]">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/50">
                            <TableHead className="text-sm font-bold h-8 whitespace-nowrap bg-muted/50 sticky left-0 z-10">数据状态</TableHead>
                            {Object.keys(excelData[previewSheet][0] || {}).map(key => (
                              <TableHead key={key} className="text-sm font-bold h-8 whitespace-nowrap bg-muted/50">{key}</TableHead>
                            ))}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(() => {
                            const isBasic = previewSheet === '基本信息';
                            const existing = existingRecordsForPreview[previewSheet] || [];
                            const mapping = isBasic ? FIELD_MAPPING : (SUB_FIELD_MAPPING[previewSheet] || {});
                            const uniqueKeys = isBasic ? ['id_card'] : (SUB_TABLE_UNIQUE_KEYS[previewSheet] || []);
                            
                            const rows = excelData[previewSheet].slice(0, 100).map((row, idx) => {
                              const converted = isBasic ? excelRowToPerson(row) : excelRowToSubTable(previewSheet, row);
                              const dbRecord = converted ? existing.find(dbR => 
                                uniqueKeys.every(k => isSameValue(converted[k], dbR[k], k))
                              ) : null;
                              const rowHasAnyDiff = dbRecord && Object.keys(mapping).some(key => {
                                const dbField = mapping[key];
                                return !isSameValue(converted?.[dbField], dbRecord?.[dbField], dbField);
                              });
                              return { row, idx, converted, dbRecord, rowHasAnyDiff, mapping };
                            });

                            const filteredRows = showDiffOnly ? rows.filter(r => r.rowHasAnyDiff) : rows;

                            if (showDiffOnly && filteredRows.length === 0 && !comparing) {
                              return (
                                <TableRow>
                                  <TableCell colSpan={Object.keys(excelData[previewSheet][0] || {}).length + 1} className="text-center py-10 text-muted-foreground italic">
                                    当前预览范围内未发现差异数据。
                                  </TableCell>
                                </TableRow>
                              );
                            }

                            return filteredRows.map(({ row, idx, converted, dbRecord, rowHasAnyDiff, mapping }) => (
                              <TableRow key={idx}>
                                <TableCell className={cn(
                                  "text-xs py-2 whitespace-nowrap border-r sticky left-0 z-10",
                                  !dbRecord ? "bg-blue-50" : rowHasAnyDiff ? "bg-orange-50" : "bg-white"
                                )}>
                                  {!dbRecord ? (
                                    <Badge variant="secondary" className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-blue-200 text-[10px] px-1 h-4">新记录</Badge>
                                  ) : rowHasAnyDiff ? (
                                    <Badge variant="secondary" className="bg-orange-100 text-orange-700 hover:bg-orange-100 border-orange-200 text-[10px] px-1 h-4">有差异</Badge>
                                  ) : (
                                    <Badge variant="secondary" className="bg-green-100 text-green-700 hover:bg-green-100 border-green-200 text-[10px] px-1 h-4">一致</Badge>
                                  )}
                                </TableCell>
                                {Object.keys(excelData[previewSheet][0] || {}).map(key => {
                                  const dbField = mapping[key];
                                  const excelVal = converted?.[dbField];
                                  const dbVal = dbRecord?.[dbField];
                                  const hasDiff = dbRecord && !isSameValue(excelVal, dbVal, dbField);
                                  
                                  return (
                                    <TableCell 
                                      key={key} 
                                      className={cn(
                                        "text-sm py-2 whitespace-nowrap border-r last:border-0",
                                        hasDiff && "bg-orange-100 text-orange-800 font-semibold"
                                      )}
                                      title={hasDiff ? `系统现有值: ${String(dbVal || '空')}` : undefined}
                                    >
                                      {String(row[key] || '-')}
                                    </TableCell>
                                  );
                                })}
                              </TableRow>
                            ));
                          })()}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  </div>
                )}
              </div>

              {validationErrors.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-destructive">校验错误详情</Label>
                  <ScrollArea className="h-64 border rounded-md">
                    <Table>
                      <TableHeader className="sticky top-0 bg-background">
                        <TableRow>
                          <TableHead>Sheet</TableHead>
                          <TableHead>行号</TableHead>
                          <TableHead>列名</TableHead>
                          <TableHead>错误信息</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {validationErrors.map((err, i) => (
                          <TableRow key={i}>
                            <TableCell>{err.sheetName}</TableCell>
                            <TableCell>{err.row}</TableCell>
                            <TableCell>{err.column}</TableCell>
                            <TableCell className="text-red-500">{err.message}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </div>
              )}
            </CardContent>
            <CardFooter className="flex justify-between border-t pt-6">
              <Button variant="outline" onClick={reset}>重新上传</Button>
              <Button onClick={handleImport} disabled={validationErrors.length > 0 || importing}>
                {importing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                执行导入流程
              </Button>
            </CardFooter>
          </Card>
        )}

        {step === 'conflict' && (
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><AlertCircle className="h-5 w-5 text-orange-500" />数据冲突处理</CardTitle>
              <CardDescription>
                解析到人员基本信息 {excelData['基本信息']?.length || 0} 条，其中 {conflicts.length} 条存在差异需人工核对；
                子表记录共 {Object.values(excelData).reduce((sum, rows) => sum + rows.length, 0) - (excelData['基本信息']?.length || 0)} 条，其中 {subTableConflicts.length} 条存在冲突。
                其余无差异数据将根据所选模式自动同步。
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="basic">
                <TabsList className="mb-4"><TabsTrigger value="basic">基本信息 ({conflicts.length})</TabsTrigger><TabsTrigger value="sub">子表记录 ({subTableConflicts.length})</TabsTrigger></TabsList>
                <TabsContent value="basic">
                  <ScrollArea className="h-[400px] border rounded-md">
                    <Table><TableHeader><TableRow><TableHead className="w-32">姓名</TableHead><TableHead>差异项 (数据库 {"->"} Excel)</TableHead><TableHead className="w-48">处理策略</TableHead></TableRow></TableHeader>
                      <TableBody>
                        {conflicts.length === 0 ? (
                          <TableRow><TableCell colSpan={3} className="text-center py-10 text-muted-foreground italic">
                            基本信息均与系统现有数据一致，无需手动核对，将根据所选模式自动同步。
                          </TableCell></TableRow>
                        ) : (
                          conflicts.map((conflict) => (
                            <TableRow key={conflict.id_card}><TableCell><div className="font-medium">{conflict.name}</div><div className="text-xs text-muted-foreground">{conflict.id_card}</div></TableCell>
                              <TableCell><div className="space-y-1">{conflict.diffFields.map(field => {
                                const label = Object.keys(FIELD_MAPPING).find(key => FIELD_MAPPING[key] === field);
                                return (<div key={field} className="text-xs flex gap-2"><Badge variant="outline">{label || field}</Badge><span className="line-through text-red-500">{String(conflict.existingData[field] || '空')}</span><ArrowRight className="h-3 w-3" /><span>{String(conflict.excelData[field])}</span></div>);
                              })}</div></TableCell>
                              <TableCell><RadioGroup value={conflictChoices[conflict.id_card]} onValueChange={(v) => setConflictChoices(prev => ({ ...prev, [conflict.id_card]: v as any }))} className="flex gap-4">
                                <div className="flex items-center space-x-1"><RadioGroupItem value="excel" id={`e-${conflict.id_card}`} /><Label htmlFor={`e-${conflict.id_card}`} className="text-xs">以Excel为准</Label></div>
                                <div className="flex items-center space-x-1"><RadioGroupItem value="existing" id={`x-${conflict.id_card}`} /><Label htmlFor={`x-${conflict.id_card}`} className="text-xs">跳过</Label></div>
                              </RadioGroup></TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody></Table>
                  </ScrollArea>
                </TabsContent>
                <TabsContent value="sub">
                  <ScrollArea className="h-[400px] border rounded-md">
                    <Table><TableHeader><TableRow><TableHead className="w-24">Sheet</TableHead><TableHead className="w-32">人员</TableHead><TableHead>差异项</TableHead><TableHead className="w-48">处理策略</TableHead></TableRow></TableHeader>
                      <TableBody>{subTableConflicts.map((c, i) => (
                        <TableRow key={i}><TableCell><Badge variant="outline">{c.sheetName}</Badge></TableCell><TableCell><div className="font-medium text-xs">{c.name}</div></TableCell>
                          <TableCell><div className="space-y-1">{c.diffFields.map(f => {
                            const label = SUB_FIELD_MAPPING[c.sheetName] ? Object.keys(SUB_FIELD_MAPPING[c.sheetName]).find(k => SUB_FIELD_MAPPING[c.sheetName][k] === f) : f;
                            return (<div key={f} className="text-[10px] flex gap-1 items-center"><span className="text-muted-foreground">{label}:</span><span>{String(c.existingData[f] || '空')}</span><ArrowRight className="h-2 w-2" /><span>{String(c.excelData[f])}</span></div>);
                          })}</div></TableCell>
                          <TableCell><RadioGroup value={subTableConflictChoices[`${c.sheetName}|${c.id_card}|${c.uniqueKey}`]} onValueChange={(v) => setSubTableConflictChoices(p => ({ ...p, [`${c.sheetName}|${c.id_card}|${c.uniqueKey}`]: v as any }))} className="flex flex-col gap-1">
                            <div className="flex items-center space-x-1"><RadioGroupItem value="merge" id={`m-${i}`} /><Label htmlFor={`m-${i}`} className="text-[10px]">合并(补全空位)</Label></div>
                            <div className="flex items-center space-x-1"><RadioGroupItem value="excel" id={`re-${i}`} /><Label htmlFor={`re-${i}`} className="text-[10px]">替换(覆盖原值)</Label></div>
                            <div className="flex items-center space-x-1"><RadioGroupItem value="existing" id={`sk-${i}`} /><Label htmlFor={`sk-${i}`} className="text-[10px]">跳过</Label></div>
                          </RadioGroup></TableCell>
                        </TableRow>
                      ))}</TableBody></Table>
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </CardContent>
            <CardFooter className="flex justify-between border-t pt-6"><Button variant="ghost" onClick={() => setStep('preview')}>返回预览</Button><Button onClick={handleImport} disabled={importing}>确认并执行导入</Button></CardFooter>
          </Card>
        )}

        {step === 'result' && results && (
          <Card>
            <CardHeader><CardTitle>导入结果</CardTitle><CardDescription>处理完成，共计 {results.success + results.failed} 条记录</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-green-50 rounded-lg text-center"><div className="text-2xl font-bold text-green-600">{results.success}</div><div className="text-sm text-green-700">成功处理</div></div>
                <div className="p-4 bg-red-50 rounded-lg text-center"><div className="text-2xl font-bold text-red-600">{results.failed}</div><div className="text-sm text-red-700">导入失败</div></div>
              </div>
              {results.errors.length > 0 && (
                <ScrollArea className="h-64 border rounded-md p-4 bg-slate-50">
                  <h4 className="font-semibold mb-2">详细错误信息:</h4>
                  <ul className="list-disc pl-5 space-y-1">{results.errors.map((err, i) => (<li key={i} className="text-xs text-red-600">{err}</li>))}</ul>
                </ScrollArea>
              )}
            </CardContent>
            <CardFooter className="flex justify-center border-t pt-6"><Button onClick={reset}>重新导入</Button></CardFooter>
          </Card>
        )}

        {importing && progress > 0 && progress < 100 && (
          <div className="fixed inset-0 bg-black/50 flex flex-col items-center justify-center z-50 p-6 backdrop-blur-sm">
            <Card className="w-full max-w-md shadow-2xl border-primary/20">
              <CardHeader className="text-center pb-2">
                <CardTitle className="text-xl flex items-center justify-center gap-2">
                  <span className="animate-spin">⏳</span> 正在导入数据...
                </CardTitle>
                <CardDescription>请勿关闭页面，以免导入中断</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6 pt-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm font-medium">
                    <span>总进度</span>
                    <span>{Math.round(progress)}%</span>
                  </div>
                  <Progress value={progress} className="h-3" />
                </div>
                <div className="bg-primary/5 p-4 rounded-lg border border-primary/10">
                  <p className="text-sm font-semibold text-primary mb-1 text-center">当前进度</p>
                  <p className="text-xs text-center text-muted-foreground animate-pulse">{importMessage}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </TabsContent>

    <TabsContent value="json_import" className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">JSON 数据导入</h1>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {!jsonFile ? (
            <Card>
              <CardContent className="pt-6">
                <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-12 text-center hover:bg-muted/50 transition-colors cursor-pointer relative">
                  <input type="file" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={handleJsonFileChange} accept=".json" />
                  <div className="flex flex-col items-center gap-2">
                    <FileJson className="h-10 w-10 text-muted-foreground" />
                    <p className="text-sm font-medium">点击或将 JSON 文件拖拽到此处</p>
                    <p className="text-xs text-muted-foreground">仅支持 .json 格式</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 p-2 rounded-lg text-primary"><FileJson className="h-6 w-6" /></div>
                  <div>
                    <CardTitle className="text-base">{jsonFile.name}</CardTitle>
                    <CardDescription>{(jsonFile.size / 1024 / 1024).toFixed(2)} MB</CardDescription>
                  </div>
                </div>
                {!jsonImporting && !jsonResult && (
                  <Button variant="ghost" size="icon" onClick={() => { setJsonFile(null); setJsonData(null); setJsonPreviewData([]); setJsonResult(null); }}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-6">
                {jsonParsing ? (
                  <div className="flex flex-col items-center justify-center py-10 space-y-4">
                    <Loader2 className="h-10 w-10 animate-spin text-primary" />
                    <p className="text-muted-foreground">正在解析文件...</p>
                  </div>
                ) : jsonData ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>数据预览 (前 10 条)</Label>
                      <span className="text-xs text-muted-foreground">共计 {jsonData.data.length} 条记录</span>
                    </div>
                    <div className="border rounded-md overflow-hidden">
                      <Table>
                        <TableHeader><TableRow><TableHead>姓名</TableHead><TableHead>身份证号</TableHead><TableHead>部门</TableHead></TableRow></TableHeader>
                        <TableBody>
                          {jsonPreviewData.map((p, idx) => (
                            <TableRow key={idx}><TableCell className="font-medium">{p.name}</TableCell><TableCell>{p.id_card}</TableCell><TableCell>{p.department}</TableCell></TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                ) : null}

                {jsonResult && (
                  <div className="space-y-4 border-t pt-4">
                    <div className="flex items-center gap-2 mb-2 font-semibold"><CheckCircle2 className="h-5 w-5 text-green-600" /><span>导入执行完毕</span></div>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="bg-green-50 p-3 rounded-lg border border-green-100 text-center"><div className="text-xl font-bold text-green-700">{jsonResult.success}</div><div className="text-xs text-green-600">成功</div></div>
                      <div className="bg-orange-50 p-3 rounded-lg border border-orange-100 text-center"><div className="text-xl font-bold text-orange-700">{jsonResult.conflict}</div><div className="text-xs text-orange-600">冲突跳过</div></div>
                      <div className="bg-red-50 p-3 rounded-lg border border-red-100 text-center"><div className="text-xl font-bold text-red-700">{jsonResult.fail}</div><div className="text-xs text-red-600">失败</div></div>
                    </div>
                    {jsonResult.errors.length > 0 && (
                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">异常详情 (前 50 条)</Label>
                        <ScrollArea className="h-48 border rounded-md">
                          <Table><TableHeader><TableRow><TableHead>姓名</TableHead><TableHead>异常原因</TableHead></TableRow></TableHeader>
                            <TableBody>{jsonResult.errors.slice(0, 50).map((err, i) => (<TableRow key={i}><TableCell className="text-xs">{err.name}</TableCell><TableCell className="text-xs text-destructive">{err.reason}</TableCell></TableRow>))}</TableBody>
                          </Table>
                        </ScrollArea>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
              {!jsonResult && (
                <CardFooter className="bg-muted/30 border-t pt-4">
                  <Button className="w-full" disabled={!jsonData || jsonImporting} onClick={handleJsonImport}>
                    {jsonImporting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />正在导入...</> : <><FileCheck className="mr-2 h-4 w-4" />开始导入数据</>}
                  </Button>
                </CardFooter>
              )}
            </Card>
          )}
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Info className="h-4 w-4 text-primary" />导入说明</CardTitle></CardHeader>
            <CardContent className="text-sm space-y-3 text-muted-foreground">
              <p>1. 必须使用系统导出的标准 JSON 格式进行导入。</p>
              <p>2. 导入时会自动根据身份证号进行去重检查，若人员已存在则跳过。</p>
              <p>3. 系统会自动关联并导入所有附属子表数据。</p>
              <p>4. 建议单次导入文件不超过 2000 条人员记录。</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </TabsContent>

    <TabsContent value="json_export" className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">JSON 数据导出</h1>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Filter className="h-4 w-4" />数据筛选</CardTitle></CardHeader>
            <CardContent><div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2"><Label>所属单位</Label><Select value={typeof exportFilters.company_name === 'string' ? exportFilters.company_name : ''} onValueChange={(v) => setExportFilters((f: PersonQueryParams) => ({ ...f, company_name: v === 'all' ? '' : v }))}><SelectTrigger><SelectValue placeholder="全部单位" /></SelectTrigger><SelectContent><SelectItem value="all">全部单位</SelectItem>{exportCompanies.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-2"><Label>部门</Label><Input placeholder="部门名称" value={exportFilters.department} onChange={e => setExportFilters((f: PersonQueryParams) => ({ ...f, department: e.target.value }))} /></div>
              <div className="space-y-2"><Label>职位</Label><Input placeholder="职位名称" value={exportFilters.current_position} onChange={e => setExportFilters((f: PersonQueryParams) => ({ ...f, current_position: e.target.value }))} /></div>
              <div className="space-y-2"><Label>在职状态</Label><Select value={typeof exportFilters.person_status === 'string' ? exportFilters.person_status : ''} onValueChange={(v) => setExportFilters((f: PersonQueryParams) => ({ ...f, person_status: v === 'all' ? undefined : v as any }))}><SelectTrigger><SelectValue placeholder="全部状态" /></SelectTrigger><SelectContent><SelectItem value="all">全部状态</SelectItem>{dictionaries.person_status?.map(s => <SelectItem key={s.id} value={s.value}>{s.value}</SelectItem>)}</SelectContent></Select></div>
            </div></CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div className="space-y-1"><CardTitle className="text-lg flex items-center gap-2"><Users className="h-4 w-4" />人员选择</CardTitle><CardDescription>已选中 {exportAll ? exportTotal : exportSelectedIds.length} 人</CardDescription></div>
              <div className="flex items-center gap-2"><Checkbox id="export-all" checked={exportAll} onCheckedChange={(c) => setExportAll(!!c)} /><Label htmlFor="export-all">导出全部 (忽略筛选)</Label></div>
            </CardHeader>
            <CardContent>
              <div className="border rounded-md overflow-hidden">
                <Table><TableHeader><TableRow><TableHead className="w-[50px]"><Checkbox checked={exportPersons.length > 0 && exportPersons.every(p => exportSelectedIds.includes(p.id))} onCheckedChange={(checked) => { if (checked) { const ids = exportPersons.map(p => p.id); setExportSelectedIds(prev => Array.from(new Set([...prev, ...ids]))); } else { const ids = exportPersons.map(p => p.id); setExportSelectedIds(prev => prev.filter(id => !ids.includes(id))); } }} disabled={exportAll} /></TableHead><TableHead>姓名</TableHead><TableHead>单位/部门</TableHead><TableHead>状态</TableHead></TableRow></TableHeader>
                  <TableBody>{exportLoading ? <TableRow><TableCell colSpan={4} className="text-center py-10"><Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" /><p className="text-xs text-muted-foreground mt-2">加载数据中...</p></TableCell></TableRow> : exportPersons.length === 0 ? <TableRow><TableCell colSpan={4} className="text-center py-10 text-muted-foreground">未找到匹配人员</TableCell></TableRow> : exportPersons.map(p => (
                    <TableRow key={p.id} className="cursor-pointer" onClick={() => !exportAll && (exportSelectedIds.includes(p.id) ? setExportSelectedIds(prev => prev.filter(i => i !== p.id)) : setExportSelectedIds(prev => [...prev, p.id]))}>
                      <TableCell onClick={e => e.stopPropagation()}><Checkbox checked={exportAll || exportSelectedIds.includes(p.id)} onCheckedChange={() => exportSelectedIds.includes(p.id) ? setExportSelectedIds(prev => prev.filter(i => i !== p.id)) : setExportSelectedIds(prev => [...prev, p.id])} disabled={exportAll} /></TableCell>
                      <TableCell className="font-medium text-xs">{p.name}</TableCell><TableCell className="text-xs text-muted-foreground">{p.company_name} / {p.department}</TableCell><TableCell><Badge variant="outline" className="text-[10px] h-4">{p.person_status}</Badge></TableCell>
                    </TableRow>
                  ))}</TableBody>
                </Table>
              </div>
              <DataTablePagination page={exportPage} total={exportTotal} pageSize={exportPageSize} onPageChange={setExportPage} />
            </CardContent>
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Database className="h-4 w-4" />导出配置</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2"><Label>导出文件名</Label><Input value={exportFileName} onChange={e => setExportFileName(e.target.value)} placeholder="请输入文件名" /></div>
              <div className="space-y-2"><Label>选择导出附属信息</Label>
                <ScrollArea className="h-[200px] border rounded-md p-2">
                  <div className="space-y-2">{EXPORT_OPTIONS.map(opt => (<div key={opt.id} className="flex items-center space-x-2"><Checkbox id={`opt-${opt.id}`} checked={exportSelectedOptions.includes(opt.id)} onCheckedChange={(c) => c ? setExportSelectedOptions(prev => [...prev, opt.id]) : setExportSelectedOptions(prev => prev.filter(id => id !== opt.id))} /><Label htmlFor={`opt-${opt.id}`} className="text-xs cursor-pointer">{opt.label}</Label></div>))}</div>
                </ScrollArea>
              </div>
              <Button className="w-full" disabled={isJsonExporting || (!exportAll && exportSelectedIds.length === 0)} onClick={handleJsonExport}>
                {isJsonExporting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />正在生成...</> : <><FileDown className="mr-2 h-4 w-4" />生成 JSON 导出文件</>}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </TabsContent>

    <TabsContent value="photo_manage" className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">照片批量管理</h1>
        <Button variant="outline" onClick={handlePhotoExport} disabled={isPhotoExporting}>
          {isPhotoExporting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />正在导出 {photoExportProgress}%</> : <><Download className="mr-2 h-4 w-4" />全员照片导出</>}
        </Button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><UploadIcon className="h-5 w-5" />批量上传照片</CardTitle>
              <CardDescription>照片需以身份证号命名（如 330101199001011234.jpg），系统将自动匹配。单次最多 50 张。</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <Button onClick={() => batchPhotoFileInputRef.current?.click()} disabled={isBatchPhotoUploading} variant="outline"><ImageIcon className="mr-2 h-4 w-4" />选择照片文件</Button>
                <input type="file" ref={batchPhotoFileInputRef} className="hidden" multiple accept="image/*" onChange={handleBatchPhotoChange} />
                {batchPhotoResults.length > 0 && (
                  <Button onClick={startBatchPhotoUpload} disabled={isBatchPhotoUploading}>
                    {isBatchPhotoUploading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />正在上传 {batchPhotoProgress}%</> : <>开始匹配上传 ({batchPhotoResults.length})</>}
                  </Button>
                )}
                {batchPhotoResults.length > 0 && !isBatchPhotoUploading && <Button variant="ghost" onClick={() => { setBatchPhotoResults([]); if (batchPhotoFileInputRef.current) batchPhotoFileInputRef.current.value = ''; }}>清空</Button>}
              </div>
              {isBatchPhotoUploading && <Progress value={batchPhotoProgress} className="h-2" />}
              <div className="border rounded-md overflow-hidden">
                <Table><TableHeader><TableRow><TableHead>文件名</TableHead><TableHead>匹配人员</TableHead><TableHead>状态</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {batchPhotoResults.length === 0 ? <TableRow><TableCell colSpan={3} className="text-center py-10 text-muted-foreground">暂无待上传文件</TableCell></TableRow> : 
                      batchPhotoResults.map((item, index) => (
                        <TableRow key={index}>
                          <TableCell className="max-w-[200px] truncate text-xs font-mono">{item.fileName}</TableCell>
                          <TableCell className="text-xs">{item.personName || (item.status === 'pending' ? '-' : <span className="text-destructive font-bold">未找到人员</span>)}</TableCell>
                          <TableCell>
                            {item.status === 'success' && <div className="flex items-center text-green-600 gap-1 text-[10px]"><CheckCircle2 className="h-3 w-3" />完成</div>}
                            {item.status === 'error' && <div className="flex items-center text-destructive gap-1 text-[10px]"><XCircle className="h-3 w-3" />{item.message}</div>}
                            {item.status === 'pending' && <div className="text-muted-foreground text-[10px] italic">等待中</div>}
                          </TableCell>
                        </TableRow>
                      ))
                    }
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="space-y-6">
          <Card className="bg-primary/5 border-primary/20">
            <CardHeader><CardTitle className="text-base">操作指引</CardTitle></CardHeader>
            <CardContent className="text-sm space-y-3 text-muted-foreground">
              <p>1. 准备照片文件，文件名必须准确对应员工的身份证号。</p>
              <p>2. 点击“选择照片”并选中所有要上传的文件。</p>
              <p>3. 系统会自动压缩图片以节省存储空间并提升加载速度。</p>
              <p>4. 点击“全员照片导出”可快速备份系统内所有员工照片。</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </TabsContent>

      {isDeleteAllowed && (
        <TabsContent value="delete">
          <div className="container max-w-2xl py-8 px-0">
            <Card className="border-destructive">
              <CardHeader className="bg-destructive/5 border-b border-destructive/10">
                <CardTitle className="text-destructive flex items-center gap-2">
                  <AlertTriangle className="h-6 w-6" />
                  全部数据删除
                </CardTitle>
                <CardDescription className="text-destructive font-medium">
                  此操作将永久删除系统中所有人员数据及相关记录，操作不可恢复，请谨慎使用。
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6 pt-6">
                <div className="space-y-3">
                  <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">将被删除的数据范围</h3>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm list-disc list-inside">
                    <li>所有人员档案（基本信息、教育、经历等）</li>
                    <li>所有人员照片</li>
                    <li>所有回收站记录</li>
                    <li>所有审批流程记录</li>
                    <li>所有薪酬发放记录</li>
                    <li>所有退休预警记录</li>
                    <li>所有高级筛选模板</li>
                    <li>所有JSON导入导出记录</li>
                  </ul>
                </div>

                <div className="bg-muted/50 p-4 rounded-lg border text-sm space-y-2">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Shield className="h-4 w-4 text-amber-500" />
                    以下数据不会被删除：
                  </h3>
                  <p className="text-muted-foreground">
                    组织架构、岗位编制、用户账号、角色权限、导出模板、数据字典、会议档案、知识库、系统配置。
                  </p>
                </div>

                <div className="space-y-4 pt-4 border-t">
                  <div className="space-y-2">
                    <Label htmlFor="delete-confirm-text">
                      请输入 <span className="font-bold text-destructive select-all">确认删除全部数据</span> 以确认操作
                    </Label>
                    <Input 
                      id="delete-confirm-text"
                      placeholder={CONFIRMATION_TEXT}
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      autoComplete="off"
                    />
                  </div>

                  <div className="flex items-start space-x-2">
                    <Checkbox 
                      id="delete-agreed" 
                      checked={deleteAgreed} 
                      onCheckedChange={(checked) => setDeleteAgreed(checked === true)}
                    />
                    <div className="grid gap-1.5 leading-none">
                      <label
                        htmlFor="delete-agreed"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-destructive"
                      >
                        我已知晓此操作的风险，并确认执行全量数据删除
                      </label>
                      <p className="text-xs text-muted-foreground">
                        删除后所有在职、离职、退休人员及其关联信息将被清空，无法找回。
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="bg-muted/30 border-t flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => setActiveTab('excel')}>
                  取消
                </Button>
                
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" className="flex-1" disabled={deleteConfirmText !== CONFIRMATION_TEXT || !deleteAgreed || deleteLoading}>
                      {deleteLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          正在删除...
                        </>
                      ) : (
                        '确认执行全量删除'
                      )}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle className="text-destructive">最终确认：执行全量数据删除？</AlertDialogTitle>
                      <AlertDialogDescription>
                        您确定要执行此操作吗？这将彻底清空系统中所有的人员相关历史数据。一旦执行，将没有任何办法可以恢复这些数据。
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>我再想想</AlertDialogCancel>
                      <AlertDialogAction 
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        onClick={handleDeleteAll}
                      >
                        确定删除
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardFooter>
            </Card>
          </div>
        </TabsContent>
      )}
    </Tabs>
  </div>
);
}
