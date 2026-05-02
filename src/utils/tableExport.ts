import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import JSZip from 'jszip';
import { 
  Person, 
  Education, 
  WorkExperience, 
  FamilyMember, 
  ProfessionalTitle, 
  AnnualAssessment, 
  RewardPunishment, 
  RegistrationQualification, 
  VocationalQualification, 
  Passport, 
  PositionChange, 
  Contract 
} from '@/types/types';
import { FIELD_MAPPING, SUB_FIELD_MAPPING } from './excelImport';
import { 
  generateDocBinary, 
  prepareExportData, 
  TEMPLATES as WORD_TEMPLATES 
} from './wordExport';
import { supabase } from '@/db/supabase';
import { 
  getEducationsByPersonId, 
  getWorkExperiencesByPersonId, 
  getWorkSubExperiencesByPersonId,
  getFamilyMembersByPersonId,
  getRewardPunishmentsByPersonId,
  getAnnualAssessmentsByPersonId,
  getCertificateQualificationsByPersonId,
  getProfessionalTitlesByPersonId,
  getPositionChangesByPersonId
} from '@/db/api';

/**
 * 格式化当前日期为 YYYYMMDD
 */
const getFormattedDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
};

/**
 * 导出类型枚举
 */
export enum ExportType {
  CADRE_FORM = 'CADRE_FORM',
  BASIC_FORM = 'BASIC_FORM',
  PERSONNEL_ROSTER = 'PERSONNEL_ROSTER',
  EDUCATION_LIST = 'EDUCATION_LIST',
  WORK_EXPERIENCE_LIST = 'WORK_EXPERIENCE_LIST',
  FAMILY_MEMBER_LIST = 'FAMILY_MEMBER_LIST',
  PROFESSIONAL_TITLE_LIST = 'PROFESSIONAL_TITLE_LIST',
  ANNUAL_ASSESSMENT_LIST = 'ANNUAL_ASSESSMENT_LIST',
  REWARD_PUNISHMENT_LIST = 'REWARD_PUNISHMENT_LIST',
  REG_QUALIFICATION_LIST = 'REG_QUALIFICATION_LIST',
  VOC_QUALIFICATION_LIST = 'VOC_QUALIFICATION_LIST',
  PASSPORT_LIST = 'PASSPORT_LIST',
  POSITION_CHANGE_LIST = 'POSITION_CHANGE_LIST',
  CONTRACT_LIST = 'CONTRACT_LIST',
  PARTTIME_LIST = 'PARTTIME_LIST',
  CERTIFICATE_LIST = 'CERTIFICATE_LIST',
}

/**
 * 导出配置定义
 */
export const EXPORT_CONFIGS: Record<string, { name: string; type: 'WORD' | 'EXCEL'; sheetName?: string }> = {
  [ExportType.CADRE_FORM]: { name: '干部任免审批表', type: 'WORD' },
  [ExportType.BASIC_FORM]: { name: '基本情况登记表', type: 'WORD' },
  [ExportType.PERSONNEL_ROSTER]: { name: '人员名册', type: 'EXCEL', sheetName: '基本信息' },
  [ExportType.EDUCATION_LIST]: { name: '教育经历汇总表', type: 'EXCEL', sheetName: '教育经历' },
  [ExportType.WORK_EXPERIENCE_LIST]: { name: '工作经历汇总表', type: 'EXCEL', sheetName: '工作经历' },
  [ExportType.FAMILY_MEMBER_LIST]: { name: '家庭成员汇总表', type: 'EXCEL', sheetName: '家庭成员' },
  [ExportType.PROFESSIONAL_TITLE_LIST]: { name: '职称证书汇总表', type: 'EXCEL', sheetName: '职称证书' },
  [ExportType.ANNUAL_ASSESSMENT_LIST]: { name: '年度考核汇总表', type: 'EXCEL', sheetName: '年度考核' },
  [ExportType.REWARD_PUNISHMENT_LIST]: { name: '奖惩情况汇总表', type: 'EXCEL', sheetName: '奖惩情况' },
  [ExportType.REG_QUALIFICATION_LIST]: { name: '注册执业资格汇总表', type: 'EXCEL', sheetName: '注册执业资格' },
  [ExportType.VOC_QUALIFICATION_LIST]: { name: '职业资格汇总表', type: 'EXCEL', sheetName: '职业资格' },
  [ExportType.PASSPORT_LIST]: { name: '出国证件汇总表', type: 'EXCEL', sheetName: '出国证件' },
  [ExportType.POSITION_CHANGE_LIST]: { name: '岗位变动记录表', type: 'EXCEL', sheetName: '岗位变动' },
  [ExportType.CONTRACT_LIST]: { name: '劳动合同汇总表', type: 'EXCEL', sheetName: '合同信息' },
  [ExportType.PARTTIME_LIST]: { name: '兼职情况汇总表', type: 'EXCEL', sheetName: '兼职情况' },
  [ExportType.CERTIFICATE_LIST]: { name: '证书资格汇总表', type: 'EXCEL', sheetName: '证书资格' },
};

/**
 * 格式化反向映射 (数据库字段 -> Excel列名)
 */
const getReverseMapping = (mapping: Record<string, string>) => {
  const reverse: Record<string, string> = {};
  Object.entries(mapping).forEach(([excel, db]) => {
    reverse[db] = excel;
  });
  return reverse;
};

/**
 * 通用Excel导出函数
 */
export async function exportToExcel(
  tableName: string, 
  data: any[], 
  fileName: string, 
  sheetName: string,
  mapping: Record<string, string>
) {
  const reverseMapping = getReverseMapping(mapping);
  const headers = Object.keys(mapping);
  
  const excelData = data.map(item => {
    const row: Record<string, any> = {};
    headers.forEach(header => {
      const dbField = mapping[header];
      let value = item[dbField];
      
      // 处理布尔值
      if (typeof value === 'boolean') {
        value = value ? '是' : '否';
      } else if (header.includes('xxxx.xx') && value && !header.includes('xxxx.xx.xx')) {
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          value = `${year}.${month}`;
        }
      } else if (header.includes('xxxx/x/x') && value) {
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          value = `${year}.${month}.${day}`;
        }
      } else if (header.includes('xxxx.xx.xx') && value) {
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          value = `${year}.${month}.${day}`;
        }
      }
      
      row[header] = value || '';
    });
    return row;
  });

  const ws = XLSX.utils.json_to_sheet(excelData, { header: headers });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  
  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  saveAs(new Blob([wbout], { type: 'application/octet-stream' }), `${fileName}.xlsx`);
}

/**
 * 获取子表所有选中人员的数据
 */
async function fetchSubTableData(tableName: string, personIds: string[]) {
  const { data, error } = await supabase
    .from(tableName)
    .select('*')
    .in('person_id', personIds);
    
  if (error) throw error;
  return data || [];
}

/**
 * 执行导出逻辑
 */
export async function executeExport(
  type: ExportType, 
  selectedPersons: Person[],
  onProgress?: (p: number) => void,
  scopeInfo?: { company?: string; department?: string }
) {
  const config = EXPORT_CONFIGS[type];
  const personIds = selectedPersons.map(p => p.id);
  
  // 生成文件名后缀：[单位][部门][日期]
  const dateStr = getFormattedDate();
  const companyStr = scopeInfo?.company && scopeInfo.company !== 'all' ? `_${scopeInfo.company}` : '';
  const deptStr = scopeInfo?.department && scopeInfo.department !== 'all' ? `_${scopeInfo.department}` : '';
  const fileSuffix = `${companyStr}${deptStr}_${dateStr}`;

  if (config.type === 'EXCEL') {
    let data: any[] = [];
    let mapping: Record<string, string> = {};
    
    if (type === ExportType.PERSONNEL_ROSTER) {
      data = selectedPersons;
      mapping = FIELD_MAPPING;
    } else {
      let dbTable = '';
      let categoryFilter: string | null = null;
      switch (type) {
        case ExportType.EDUCATION_LIST: dbTable = 'education'; break;
        case ExportType.WORK_EXPERIENCE_LIST: dbTable = 'work_experience'; break;
        case ExportType.FAMILY_MEMBER_LIST: dbTable = 'family_member'; break;
        case ExportType.PROFESSIONAL_TITLE_LIST: 
          dbTable = 'certificate_qualification'; 
          categoryFilter = '职称证书';
          break;
        case ExportType.ANNUAL_ASSESSMENT_LIST: dbTable = 'annual_assessment'; break;
        case ExportType.REWARD_PUNISHMENT_LIST: dbTable = 'reward_punishment'; break;
        case ExportType.REG_QUALIFICATION_LIST: 
          dbTable = 'certificate_qualification'; 
          categoryFilter = '注册/执业资格';
          break;
        case ExportType.VOC_QUALIFICATION_LIST: 
          dbTable = 'certificate_qualification'; 
          categoryFilter = '职业资格';
          break;
        case ExportType.CERTIFICATE_LIST:
          dbTable = 'certificate_qualification';
          break;
        case ExportType.PASSPORT_LIST: dbTable = 'passport'; break;
        case ExportType.POSITION_CHANGE_LIST: dbTable = 'position_change'; break;
        case ExportType.CONTRACT_LIST: dbTable = 'contract'; break;
        case ExportType.PARTTIME_LIST: dbTable = 'parttime'; break;
        default: throw new Error('未知的数据库表');
      }
      
      const { data: rawData, error } = categoryFilter 
        ? await supabase.from(dbTable).select('*').in('person_id', personIds).eq('category', categoryFilter)
        : await supabase.from(dbTable).select('*').in('person_id', personIds);
      
      if (error) throw error;
      data = rawData || [];
      
      // 添加姓名列
      data = data.map(item => {
        const person = selectedPersons.find(p => p.id === item.person_id);
        return { ...item, name: person?.name || '' };
      });
      
      const subMappingKey = config.sheetName || '';
      mapping = SUB_FIELD_MAPPING[subMappingKey] || {};
    }

    await exportToExcel(
      '', 
      data, 
      `${config.name}${fileSuffix}`, 
      config.sheetName || 'Sheet1', 
      mapping
    );
    return true;
  } else {
    // WORD 批量导出并打包
    const zip = new JSZip();
    const fileNameSuffix = config.name;

    for (let i = 0; i < selectedPersons.length; i++) {
      const person = selectedPersons[i];
      if (onProgress) onProgress(Math.round(((i + 0.1) / selectedPersons.length) * 100));
      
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
      if (type === ExportType.CADRE_FORM) {
        const { exportCadreFormDirect } = await import('./wordExportDirect');
        const blob = await exportCadreFormDirect(
          person, educations, workExps, subExps, family, rewards, assessments, titles, '', '', false, posChanges, qualifications
        ) as Blob;
        const arrayBuffer = await blob.arrayBuffer();
        binary = new Uint8Array(arrayBuffer);
      } else if (type === ExportType.BASIC_FORM) {
        const { exportBasicFormDirect } = await import('./wordExportDirect');
        const blob = await exportBasicFormDirect(
          person, educations, workExps, subExps, family, rewards, assessments, titles, false, posChanges, qualifications
        ) as Blob;
        const arrayBuffer = await blob.arrayBuffer();
        binary = new Uint8Array(arrayBuffer);
      } else {
        const templatePath = WORD_TEMPLATES.BASIC;
        const exportData = await prepareExportData(
          person, educations, workExps, subExps, family, rewards, assessments, '', '', posChanges, titles, qualifications
        );
        binary = await generateDocBinary(templatePath, exportData);
      }

      zip.file(`${person.name}_${fileNameSuffix}_${dateStr}.docx`, binary);
      if (onProgress) onProgress(Math.round(((i + 1) / selectedPersons.length) * 100));
    }

    const content = await zip.generateAsync({ type: 'blob' });
    saveAs(content, `批量导出_${fileNameSuffix}${fileSuffix}.zip`);
    return true;
  }
}
