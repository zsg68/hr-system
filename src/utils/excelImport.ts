import * as XLSX from 'xlsx';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { IdentityType, JobLevel, PoliticalStatus, PersonStatus, EducationLevel, DegreeType, EducationType, TitleLevel, RewardPunishmentType, UnitType, PositionChangeType, DimissionType, EvaluationGrade, EvaluationResult, PositionCategory } from '@/types/types';
import { dictionaryAPI } from '@/db/api';

/**
 * 规范化表头键名，用于模糊匹配
 * 移除：空格、星号、各种括号、换行符、制表符、以及“(选项)”字样
 */
export const normalizeKey = (k: any): string => {
  if (k === null || k === undefined) return '';
  return String(k)
    .replace(/[\s\*\（\）\(\)\[\]【】\r\n\t]/g, '')
    .replace(/选项/g, '')
    .toLowerCase();
};

// 模板Sheet配置
export const TEMPLATES = {
  '基本信息': [
    '姓名*', '身份证号*', '性别', '民族', '籍贯', '出生年月(xxxx.xx)', '身份编制', '部门/科室', '现任职务', '现任职级',
    '任现职时间(xxxx.xx)', '任同职级时间(xxxx.xx)', '参加工作时间(xxxx.xx)', '入职集团时间(xxxx.xx)', '累计工龄', '政治面貌',
    '入党(团)时间(xxxx.xx.xx)', '户籍地址(精确到门牌)', '常住地址(精确到门牌)', '全日制学历', '全日制学位', '全日制学习院校及专业',
    '在职教育(学历)', '在职教育(学位)', '在职教育(学习院校及专业)', '工资银行卡号', '车辆号牌', '人员状态',
    '邮箱', '移动电话', '短号', '紧急联系人', '紧急联系电话', '工作单位'
  ],
  '教育经历': ['姓名*', '身份证号*', '教育类型', '学校', '专业', '学历', '学位', '是否第一学历', '是否最高学历', '入学日期(xxxx.xx)', '毕业日期(xxxx.xx)', '毕业证编号'],
  '工作经历': ['姓名*', '身份证号*', '开始时间(xxxx.xx)', '结束时间(xxxx.xx)', '单位', '职务', '内容'],
  '家庭成员': ['姓名*', '身份证号*', '称谓', '成员姓名', '身份证号(成员)', '出生日期(xxxx.xx)', '政治面貌', '工作/学习单位', '职务', '移动电话'],
  '证书资格': ['姓名*', '身份证号*', '证书类别', '证书名称', '级别/等级', '专业', '发证机构', '获得日期(xxxx.xx)', '有效期至(xxxx.xx.xx)'],
  '职称证书': ['姓名*', '身份证号*', '职称级别', '职称名称', '专业', '取得时间(xxxx.xx)'],
  '年度考核': ['姓名*', '身份证号*', '考核年度', '考核结果', '备注'],
  '奖惩情况': ['姓名*', '身份证号*', '奖惩时间(xxxx.xx)', '奖惩事项', '类型'],
  '注册执业资格': ['姓名*', '身份证号*', '证书名称', '专业', '取得时间(xxxx.xx)'],
  '职业资格': ['姓名*', '身份证号*', '证书名称', '取得时间(xxxx.xx)'],
  '出国证件': ['姓名*', '身份证号*', '证件名称', '证件号码', '有效期自(xxxx.xx.xx)', '有效期至(xxxx.xx.xx)'],
  '兼职情况': ['姓名*', '身份证号*', '现(原)工作单位及职务', '兼职单位名称', '单位类型', '担任职务', '兼职时间(xxxx.xx)', '兼职届数', '是否按干部管理权限报批', '批准部门', '取酬情况'],
  '岗位变动': ['姓名*', '身份证号*', '变动类型', '变动前部门', '变动前职务', '变动后部门', '变动后职务', '变动日期(xxxx.xx)', '变动原因'],
  '合同信息': ['姓名*', '身份证号*', '合同类型', '合同编号', '开始时间(xxxx.xx.xx)', '结束时间(xxxx.xx.xx)', '合同期限(月)', '签约单位', '试用期(月)', '合同状态'],
  '异动记录': [
    '姓名*', '身份证号*', '变动类型*', '生效日期*', '现就职单位', '现部门', '现岗位', '现职级', 
    '原就职单位', '原部门', '原岗位', '原职级', '变动原因', '备注',
    '出生日期(xxxx.xx.xx)', '性别', '政治面貌', '籍贯', '手机号', '家庭地址', 
    '学历', '学习方式', '专业', '毕业院校', '编制身份'
  ],
};

// 字段映射 (Excel列名 -> 数据库字段名)
export const FIELD_MAPPING: Record<string, string> = {
  '姓名*': 'name',
  '身份证号*': 'id_card',
  '性别': 'gender',
  '民族': 'ethnicity',
  '籍贯': 'native_place',
  '出生年月(xxxx.xx)': 'birth_date',
  '身份编制': 'identity_type',
  '部门/科室': 'department',
  '现任职务': 'current_position',
  '现任职级': 'current_level',
  '任现职时间(xxxx.xx)': 'current_position_date',
  '任同职级时间(xxxx.xx)': 'same_level_date',
  '参加工作时间(xxxx.xx)': 'work_start_date',
  '入职集团时间(xxxx.xx)': 'group_join_date',
  '累计工龄': 'total_work_years',
  '政治面貌': 'political_status',
  '入党(团)时间(xxxx.xx.xx)': 'party_join_date',
  '户籍地址(精确到门牌)': 'household_address',
  '常住地址(精确到门牌)': 'residence_address',
  '全日制学历': 'full_time_education',
  '全日制学位': 'full_time_degree',
  '全日制学习院校及专业': 'full_time_school_major',
  '在职教育(学历)': 'part_time_education',
  '在职教育(学位)': 'part_time_degree',
  '在职教育(学习院校及专业)': 'part_time_school_major',
  '工资银行卡号': 'salary_bank_card',
  '车辆号牌': 'vehicle_plate',
  '人员状态': 'person_status',
  '邮箱': 'email',
  '移动电话': 'mobile_phone',
  '短号': 'short_number',
  '紧急联系人': 'emergency_contact',
  '紧急联系电话': 'emergency_phone',
  '工作单位': 'company_name',
};

// 子表列名映射
export const SUB_FIELD_MAPPING: Record<string, Record<string, string>> = {
  '教育经历': {
    '姓名*': 'name', '身份证号*': 'id_card', '教育类型': 'education_type', '学校': 'school', '专业': 'major', '学历': 'education_level',
    '学位': 'degree', '是否第一学历': 'is_first_education', '是否最高学历': 'is_highest_education',
    '入学日期(xxxx.xx)': 'start_date', '毕业日期(xxxx.xx)': 'end_date', '毕业证编号': 'certificate_number'
  },
  '工作经历': {
    '姓名*': 'name', '身份证号*': 'id_card', '开始时间(xxxx.xx)': 'start_date', '结束时间(xxxx.xx)': 'end_date', '单位': 'company', '职务': 'position', '内容': 'description'
  },
  '家庭成员': {
    '姓名*': 'name', '身份证号*': 'id_card', '称谓': 'relationship', '成员姓名': 'member_name', '身份证号(成员)': 'member_id_card',
    '出生日期(xxxx.xx)': 'birth_date', '政治面貌': 'political_status', '工作/学习单位': 'work_or_study_unit',
    '职务': 'position', '移动电话': 'mobile_phone'
  },
  '证书资格': {
    '姓名*': 'name', '身份证号*': 'id_card', '证书类别': 'category', '证书名称': 'name', '级别/等级': 'level', '专业': 'major', 
    '发证机构': 'issuing_authority', '获得日期(xxxx.xx)': 'obtain_date', '有效期至(xxxx.xx.xx)': 'expiry_date'
  },
  '职称证书': {
    '姓名*': 'name', '身份证号*': 'id_card', '职称级别': 'level', '职称名称': 'name', '专业': 'major', '发证机构': 'issuing_authority', '取得时间(xxxx.xx)': 'obtain_date', '有效期至(xxxx.xx.xx)': 'expiry_date'
  },
  '注册执业资格': {
    '姓名*': 'name', '身份证号*': 'id_card', '证书名称': 'name', '专业': 'major', '发证机构': 'issuing_authority', '取得时间(xxxx.xx)': 'obtain_date', '有效期至(xxxx.xx.xx)': 'expiry_date'
  },
  '职业资格': {
    '姓名*': 'name', '身份证号*': 'id_card', '证书名称': 'name', '发证机构': 'issuing_authority', '取得时间(xxxx.xx)': 'obtain_date', '有效期至(xxxx.xx.xx)': 'expiry_date'
  },
  '出国证件': {
    '姓名*': 'name', '身份证号*': 'id_card', '证件名称': 'document_name', '证件号码': 'document_number', '有效期自(xxxx.xx.xx)': 'valid_from', '有效期至(xxxx.xx.xx)': 'valid_to'
  },
  '兼职情况': {
    '姓名*': 'name', '身份证号*': 'id_card', '现(原)工作单位及职务': 'current_company_position', '兼职单位名称': 'parttime_company',
    '单位类型': 'unit_type', '担任职务': 'parttime_position', '兼职时间(xxxx.xx)': 'parttime_date', '兼职届数': 'parttime_term',
    '是否按干部管理权限报批': 'is_approved', '批准部门': 'approval_department', '取酬情况': 'remuneration_info'
  },
  '岗位变动': {
    '姓名*': 'name', '身份证号*': 'id_card', '变动类型': 'change_type', '变动前部门': 'from_department', '变动前职务': 'from_position',
    '变动后部门': 'to_department', '变动后职务': 'to_position', '变动日期(xxxx.xx)': 'change_date', '变动原因': 'change_reason'
  },
  '合同信息': {
    '姓名*': 'name', '身份证号*': 'id_card', '合同类型': 'contract_type', '合同编号': 'contract_number', '开始时间(xxxx.xx.xx)': 'start_date',
    '结束时间(xxxx.xx.xx)': 'end_date', '合同期限(月)': 'contract_period', '签约单位': 'contract_company',
    '试用期(月)': 'probation_months', '合同状态': 'contract_status'
  },
  '异动记录': {
    '姓名*': 'person_name',
    '身份证号*': 'id_card',
    '变动类型*': 'change_type',
    '生效日期*': 'effective_date',
    '现就职单位': 'to_company',
    '现部门': 'to_department',
    '现岗位': 'to_position',
    '现职级': 'to_level',
    '原就职单位': 'from_company',
    '原部门': 'from_department',
    '原岗位': 'from_position',
    '原职级': 'from_level',
    '变动原因': 'change_reason',
    '备注': 'remark',
    '出生日期(xxxx.xx.xx)': 'birth_date',
    '性别': 'gender',
    '政治面貌': 'political_status',
    '籍贯': 'native_place',
    '手机号': 'mobile',
    '家庭地址': 'home_address',
    '编制身份': 'person_nature'
  }
};

// 子表唯一性标识字段 (用于冲突检测)
export const SUB_TABLE_UNIQUE_KEYS: Record<string, string[]> = {
  '教育经历': ['school', 'major', 'start_date'],
  '工作经历': ['company', 'position', 'start_date'],
  '家庭成员': ['member_name', 'relationship'],
  '证书资格': ['category', 'name', 'obtain_date'],
  '职称证书': ['name', 'obtain_date'],
  '年度考核': ['assessment_year'],
  '奖惩情况': ['rp_item', 'rp_date'],
  '注册执业资格': ['name', 'obtain_date'],
  '职业资格': ['name', 'obtain_date'],
  '出国证件': ['document_number'],
  '兼职情况': ['parttime_company', 'parttime_date'],
  '岗位变动': ['change_date', 'to_department', 'to_position'],
  '合同信息': ['contract_number'],
};

// 冲突处理策略类型
export type ConflictStrategy = 'excel' | 'existing' | 'merge';

// 冲突数据模型
export interface DataConflict {
  id_card: string;
  name: string;
  excelData: any;
  existingData: any;
  diffFields: string[];
}

export interface SubTableConflict {
  sheetName: string;
  id_card: string;
  name: string;
  excelData: any;
  existingData: any;
  diffFields: string[];
  uniqueKey: string; // 唯一标识该子表记录的组合键值
}

// 辅助：解析日期格式
export function parseExcelDate(dateStr: string): string | null {
  if (!dateStr) return null;
  const str = String(dateStr).trim();
  if (!str || str === '/') return null;
  
  // 处理 xxxx.xx 格式
  if (/^\d{4}\.\d{1,2}$/.test(str)) {
    const [year, month] = str.split('.');
    return `${year}-${month.padStart(2, '0')}-01`;
  }
  
  // 处理 xxxx/x/x 或 xxxx.xx.xx 格式
  if (/^\d{4}[\/\.]\d{1,2}[\/\.]\d{1,2}$/.test(str)) {
    const parts = str.split(/[\/\.]/);
    const [year, month, day] = parts;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  const date = new Date(str);
  if (!isNaN(date.getTime())) {
    return date.toISOString().split('T')[0];
  }
  return null;
}

/**
 * 从 Excel 行中获取单元格值，兼容多种表头变体
 * 使用规范化模糊匹配，支持：
 * - 带/不带星号 (*)
 * - 带/不带 "(选项)" 后缀 (中英文括号)
 * - 各种空格、换行符等不可见字符
 * - 常见字段别名（如"身份证"、"证件号码"等）
 */
export function getCellValue(row: any, excelKey: string): any {
  // 1. 优先精确匹配
  if (row[excelKey] !== undefined) return row[excelKey];
  
  // 2. 规范化模糊匹配
  const target = normalizeKey(excelKey);
  if (!target) return undefined;

  const rowKeys = Object.keys(row);
  for (const k of rowKeys) {
    if (normalizeKey(k) === target) {
      return row[k];
    }
  }
  
  // 3. 尝试常见别名（针对关键字段）
  const baseKey = excelKey.replace(/\*/g, '').trim();
  let aliases: string[] = [];
  
  if (baseKey.includes('身份证号') || baseKey === '身份证号') {
    aliases = ['身份证', '证件号码', '身份证号码', '个人身份证明', 'ID Card', 'ID'];
  } else if (baseKey.includes('姓名') || baseKey === '姓名') {
    aliases = ['人员姓名', '员工姓名', 'Name', '名字'];
  }
  
  for (const alias of aliases) {
    const aliasTarget = normalizeKey(alias);
    for (const k of rowKeys) {
      if (normalizeKey(k) === aliasTarget) {
        return row[k];
      }
    }
  }
  
  return undefined;
}

// 转换逻辑
export function excelRowToPerson(row: any): Partial<any> {
  const person: any = {};
  Object.entries(FIELD_MAPPING).forEach(([excelKey, dbKey]) => {
    // 兼容多种表头变体：带/不带星号、带/不带"(选项)"后缀
    const value = getCellValue(row, excelKey);
    
    if (value !== undefined) {
      let val = value;
      // Trim string values
      if (typeof val === 'string') {
        val = val.trim();
      }
      if (excelKey.includes('时间') || excelKey.includes('出生年月') || excelKey.includes('日期') || excelKey.includes('xxxx.xx.xx')) {
        val = parseExcelDate(val);
      }
      person[dbKey] = val === '' ? null : val;
    }
  });

  // 如果没找到身份证号，尝试通过内容识别 (关键字段 fallback)
  if (!person.id_card) {
    const rowValues = Object.values(row);
    for (const val of rowValues) {
      if (typeof val === 'string' && /^\d{17}[\dX]$/i.test(val.trim())) {
        person.id_card = val.trim();
        break;
      }
    }
  }

  return person;
}

export function excelRowToSubTable(sheetName: string, row: any): Partial<any> | null {
  const mapping = SUB_FIELD_MAPPING[sheetName];
  if (!mapping) return null;
  const record: any = {};
  Object.entries(mapping).forEach(([excelKey, dbKey]) => {
    // 兼容多种表头变体：带/不带星号、带/不带"(选项)"后缀
    const value = getCellValue(row, excelKey);
    
    if (value !== undefined) {
      let val = value;
      // Trim string values
      if (typeof val === 'string') {
        val = val.trim();
      }
      
      if (excelKey.includes('时间') || excelKey.includes('日期') || excelKey.includes('有效期') || excelKey.includes('xxxx.xx.xx')) {
        val = parseExcelDate(val);
      }
      if (excelKey.includes('是否')) {
        val = val === '是' || val === 'true' || val === true;
      }
      record[dbKey] = val === '' ? null : val;
    }
  });

  // 如果没找到身份证号，尝试通过内容识别 (关键字段 fallback)
  if (!record.id_card) {
    const rowValues = Object.values(row);
    for (const val of rowValues) {
      if (typeof val === 'string' && /^\d{17}[\dX]$/i.test(val.trim())) {
        record.id_card = val.trim();
        break;
      }
    }
  }

  // 检查是否为有效记录（至少有一个业务字段有值，排除 id_card 和 name）
  const hasBusinessData = Object.entries(record).some(([key, value]) => {
    if (key === 'id_card' || key === 'name') return false;
    return value !== null && value !== undefined && value !== '';
  });

  if (!hasBusinessData) return null;

  // 自动填充证书类别（针对旧版单表模板导入）
  if (sheetName === '职称证书') record.category = '职称证书';
  if (sheetName === '注册执业资格') record.category = '注册/执业资格';
  if (sheetName === '职业资格') record.category = '职业资格';

  return record;
}

// 辅助：判断两个值是否在业务上视为相同（针对日期做了优化）
export function isSameValue(v1: any, v2: any, field: string): boolean {
  const s1 = String(v1 || '').trim();
  const s2 = String(v2 || '').trim();
  
  if (s1 === s2) return true;
  
  // 日期容错处理：如果 Excel 导出的日期是 YYYY-MM-01，而数据库是 YYYY-MM-DD，视为相同
  if (field.includes('date') || field.includes('time')) {
    if (s1 && s2 && s1.length >= 7 && s2.length >= 7) {
      if (s1.substring(0, 7) === s2.substring(0, 7)) {
        // 如果其中一个是 XX-01，则认为匹配（因为导入时丢失了具体的日）
        if (s1.endsWith('-01') || s2.endsWith('-01')) {
          return true;
        }
      }
    }
  }
  
  return false;
}

// 检测人员冲突
export function checkConflicts(excelPersons: any[], existingPersons: any[]): DataConflict[] {
  const conflicts: DataConflict[] = [];
  excelPersons.forEach(excelP => {
    const existingP = existingPersons.find(p => p.id_card === excelP.id_card);
    if (!existingP) return;
    const diffFields: string[] = [];
    Object.entries(excelP).forEach(([field, value]) => {
      if (['id', 'created_at', 'updated_at', 'created_by'].includes(field)) return;
      if (value === undefined || value === null || value === '') return;
      
      if (!isSameValue(value, existingP[field], field)) {
        diffFields.push(field);
      }
    });
    if (diffFields.length > 0) {
      conflicts.push({ id_card: excelP.id_card, name: excelP.name || existingP.name, excelData: excelP, existingData: existingP, diffFields });
    }
  });
  return conflicts;
}

// 检测子表冲突
export function checkSubTableConflicts(sheetName: string, excelRows: any[], existingRecords: any[], personsMap: Record<string, string>): SubTableConflict[] {
  const conflicts: SubTableConflict[] = [];
  const uniqueKeys = SUB_TABLE_UNIQUE_KEYS[sheetName];
  if (!uniqueKeys) return [];

  excelRows.forEach(excelRow => {
    const dbRecord = existingRecords.find(dbR => {
      if (dbR.id_card !== excelRow.id_card) return false;
      return uniqueKeys.every(key => {
        const excelVal = excelRow[key];
        const dbVal = dbR[key];
        return isSameValue(excelVal, dbVal, key);
      });
    });

    if (dbRecord) {
      const diffFields: string[] = [];
      Object.entries(excelRow).forEach(([field, value]) => {
        if (['id', 'person_id', 'id_card', 'created_at', 'updated_at'].includes(field)) return;
        if (value === undefined || value === null || value === '') return;
        
        if (!isSameValue(value, dbRecord[field], field)) {
          diffFields.push(field);
        }
      });

      if (diffFields.length > 0) {
        conflicts.push({
          sheetName,
          id_card: excelRow.id_card,
          name: personsMap[excelRow.id_card] || '未知人员',
          excelData: excelRow,
          existingData: dbRecord,
          diffFields,
          uniqueKey: uniqueKeys.map(k => String(excelRow[k])).join('|')
        });
      }
    }
  });

  return conflicts;
}

// 校验逻辑
export interface ValidationError {
  sheetName: string;
  row: number;
  column: string;
  message: string;
}

export interface ValidationOptions {
  validateBasicInfo?: boolean;
  validateSubTables?: boolean;
}

export function validateImportData(allData: Record<string, any[]>, options: ValidationOptions = { validateBasicInfo: true, validateSubTables: false }): ValidationError[] {
  const errors: ValidationError[] = [];
  
  // 1. 建立身份证号到姓名的映射（从基本信息页）
  const idCardToName: Record<string, string> = {};
  if (allData['基本信息']) {
    allData['基本信息'].forEach(row => {
      const idCard = String(getCellValue(row, '身份证号') || '').trim();
      const name = String(getCellValue(row, '姓名') || '').trim();
      if (idCard && name) {
        idCardToName[idCard] = name;
      }
    });
  }

  Object.entries(allData).forEach(([sheetName, rows]) => {
    const templateHeaders = TEMPLATES[sheetName as keyof typeof TEMPLATES];
    if (!templateHeaders) return;
    const requiredCols = templateHeaders.filter(h => h.endsWith('*'));
    
    const isBasicInfo = sheetName === '基本信息';
    const shouldValidateMandatory = isBasicInfo ? options.validateBasicInfo : options.validateSubTables;

    rows.forEach((row, index) => {
      const rowNum = index + 2;
      
      // 必填项检查
      if (shouldValidateMandatory) {
        requiredCols.forEach(col => {
          const val = getCellValue(row, col);
          if (val === undefined || val === null || String(val).trim() === '') {
            errors.push({ sheetName, row: rowNum, column: col, message: '必填项不能为空' });
          }
        });
      }
      
      // 身份证号格式检查 (如果存在的话进行检查，不论是否必填)
      const idCardVal = getCellValue(row, '身份证号');
      const currentIdCard = String(idCardVal || '').trim();
      
      // 子表必须有身份证号关联
      if (!isBasicInfo && !currentIdCard) {
        // 尝试内容识别 fallback (与 excelRowToSubTable 逻辑一致)
        const rowValues = Object.values(row);
        let foundIdCard = '';
        for (const val of rowValues) {
          if (typeof val === 'string' && /^\d{17}[\dX]$/i.test(val.trim())) {
            foundIdCard = val.trim();
            break;
          }
        }
        if (!foundIdCard) {
          errors.push({ sheetName, row: rowNum, column: '身份证号', message: '缺失身份证号关联，无法确定所属人员' });
        }
      }
      
      if (currentIdCard && !/^\d{17}[\dX]$/i.test(currentIdCard)) {
        errors.push({ sheetName, row: rowNum, column: '身份证号', message: '身份证号格式错误' });
      }
      
      // 姓名与基本信息页核验
      const nameVal = getCellValue(row, '姓名');
      const currentName = String(nameVal || '').trim();
      
      if (sheetName !== '基本信息' && currentName && currentIdCard && idCardToName[currentIdCard]) {
        const correctName = idCardToName[currentIdCard];
        if (currentName !== correctName) {
          errors.push({ 
            sheetName, 
            row: rowNum, 
            column: '姓名', 
            message: `姓名与基本信息页不一致 (预期: ${correctName})` 
          });
        }
      }

      // 日期格式规范检查
      templateHeaders.forEach(col => {
        const cellVal = getCellValue(row, col);
        if (col.includes('xxxx.xx') && cellVal) {
          const val = String(cellVal).trim();
          if (!/^\d{4}\.\d{1,2}$/.test(val) && isNaN(new Date(val).getTime())) {
            errors.push({ sheetName, row: rowNum, column: col, message: '日期格式不规范' });
          }
        }
      });
    });
  });
  return errors;
}

export function downloadImportTemplate() {
  const wb = XLSX.utils.book_new();
  Object.entries(TEMPLATES).forEach(([sheetName, headers]) => {
    const ws = XLSX.utils.aoa_to_sheet([headers]);
    
    // 设置列宽
    ws['!cols'] = headers.map(() => ({ wch: 22 }));
    
    // 设置身份证号列为文本格式
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const header = String(headers[C]);
      if (header.includes('身份证号')) {
        for (let R = range.s.r; R <= range.e.r; ++R) {
          const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
          if (!ws[cellAddress]) continue;
          ws[cellAddress].t = 's'; // 强制设为字符串类型
          ws[cellAddress].z = '@'; // 设为文本格式
        }
      }
    }
    
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  });
  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  saveAs(new Blob([wbout], { type: 'application/octet-stream' }), '人事信息导入模板.xlsx');
}

/**
 * 下载带数据验证的导入模板（增强版）
 * 使用 exceljs 为有预设选项的字段添加真实下拉菜单限制
 */
export async function downloadImportTemplateWithValidation() {
  try {
    // 1. 获取所有字典数据
    const categories = await dictionaryAPI.getCategories();
    const categoryCodes = categories.map(c => c.code);
    const allItems = await dictionaryAPI.getMultipleItems(categoryCodes);
    
    const dictData: Record<string, string[]> = {};
    Object.entries(allItems).forEach(([code, items]) => {
      dictData[code] = items.map(item => item.label);
    });

    // 添加固定的是/否选项
    dictData['yes_no'] = ['是', '否'];

    // 定义字段与字典的映射关系
    const fieldDictMapping: Record<string, Record<string, string>> = {
      '基本信息': {
        '性别': 'gender',
        '民族': 'ethnicity',
        '身份编制': 'identity_type',
        '政治面貌': 'political_status',
        '全日制学历': 'education_level',
        '全日制学位': 'degree_type',
        '在职教育(学历)': 'education_level',
        '在职教育(学位)': 'degree_type',
        '人员状态': 'person_status',
        '现任职级': 'job_level'
      },
      '教育经历': {
        '教育类型': 'education_type',
        '学历': 'education_level',
        '学位': 'degree_type',
        '是否第一学历': 'yes_no',
        '是否最高学历': 'yes_no'
      },
      '家庭成员': {
        '政治面貌': 'political_status'
      },
      '职称证书': {
        '职称级别': 'title_level',
        '职称名称': 'certificate_name'
      },
      '年度考核': {
        '考核结果': 'assessment_result'
      },
      '证书资格': {
        '证书类别': 'certificate_category',
        '证书名称': 'certificate_name'
      },
      '注册执业资格': {
        '证书名称': 'certificate_name'
      },
      '职业资格': {
        '证书名称': 'certificate_name'
      },
      '出国证件': {
        '证件名称': 'passport_type'
      },
      '奖惩情况': {
        '类型': 'rp_type'
      },
      '兼职情况': {
        '单位类型': 'unit_type',
        '是否按干部管理权限报批': 'yes_no'
      },
      '岗位变动': {
        '变动类型': 'change_type'
      },
      '合同信息': {
        '合同状态': 'contract_status'
      }
    };

    // 2. 创建 exceljs 工作簿
    const workbook = new ExcelJS.Workbook();
    
    // 3. 创建"字典选项"工作表，用于存储下拉菜单的数据源（随后隐藏）
    const dictSheet = workbook.addWorksheet('DictionaryData');
    const dictColMapping: Record<string, { colIndex: number; maxRow: number }> = {};
    
    // 按列排放字典数据
    let dictColIdx = 1;
    Object.entries(dictData).forEach(([code, values]) => {
      if (values.length > 0) {
        // 第一行放名称标识，第二行起放值
        dictSheet.getCell(1, dictColIdx).value = code;
        values.forEach((val, valIdx) => {
          dictSheet.getCell(valIdx + 2, dictColIdx).value = val;
        });
        dictColMapping[code] = { colIndex: dictColIdx, maxRow: values.length + 1 };
        dictColIdx++;
      }
    });
    // 隐藏字典选项 Sheet，保持模板整洁
    dictSheet.state = 'veryHidden';

    // 辅助：获取列字母
    const getColLetter = (n: number) => {
      let letter = '';
      while (n > 0) {
        let r = (n - 1) % 26;
        letter = String.fromCharCode(65 + r) + letter;
        n = Math.floor((n - r) / 26);
      }
      return letter;
    };

    // 4. 为每个业务工作表创建带数据验证的模板
    Object.entries(TEMPLATES).forEach(([sheetName, headers]) => {
      const worksheet = workbook.addWorksheet(sheetName);
      
      // 第一行：综合使用说明
      const instructions = `【${sheetName}数据填写说明】 1. 带 * 号的列为必填项。 2. 带下拉箭头的列（已标注“选项”）请务必从列表中选择，不要手动输入。 3. 日期格式：年月填写 xxxx.xx（如2020.01），年月日填写 xxxx.xx.xx（如2020.01.15）。 4. 第4行为示例数据，可参考。`;
      worksheet.mergeCells(1, 1, 1, headers.length);
      const instructionCell = worksheet.getCell(1, 1);
      instructionCell.value = instructions;
      instructionCell.style = {
        font: { color: { argb: 'FFFF0000' }, size: 10 },
        alignment: { vertical: 'middle', wrapText: true },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } }
      };
      worksheet.getRow(1).height = 40;

      // 第三行：表头
      const fieldMapping = fieldDictMapping[sheetName] || {};
      headers.forEach((header, idx) => {
        const colIdx = idx + 1;
        const cell = worksheet.getCell(3, colIdx);
        // 如果有字典映射，在表头加上 (选项) 标注
        cell.value = fieldMapping[header] ? `${header}(选项)` : header;
        cell.style = {
          font: { bold: true, color: { argb: 'FFFFFFFF' } },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } },
          alignment: { horizontal: 'center', vertical: 'middle' },
          border: {
            top: { style: 'thin' }, left: { style: 'thin' },
            bottom: { style: 'thin' }, right: { style: 'thin' }
          }
        };
        worksheet.getColumn(colIdx).width = 20;
      });
      worksheet.getRow(3).height = 25;

      // 第四行：示例数据
      if (sheetName === '基本信息') {
        const exampleData = [
          '张三', '330726199001011234', '男', '汉族', '浙江金华', '1990.01', '在编', '人力资源部', 
          '部门经理', '中级', '2020.01', '2020.01', '2012.07', '2015.01', '8', '中共党员', 
          '2010.05.01', '浙江省浦江县黄宅镇XX村1号', '浙江省浦江县黄宅镇XX村1号', '本科', '学士', '浙江大学 计算机科学与技术', 
          '硕士', '硕士', '同济大学 软件工程', '6222021234567890123', '浙A88888', '在职', 
          'zhangsan@example.com', '13800138000', '668000', '李四', '13900139000', '浦江城投集团'
        ];
        exampleData.forEach((val, idx) => {
          const cell = worksheet.getCell(4, idx + 1);
          cell.value = val;
          cell.font = { color: { argb: 'FF808080' }, italic: true };
        });
      } else if (sheetName === '教育经历') {
        const exampleData = ['张三', '330726199001011234', '全日制', '浙江大学', '计算机科学与技术', '本科', '学士', '是', '否', '2008.09', '2012.06', 'G12345678'];
        exampleData.forEach((val, idx) => {
          const cell = worksheet.getCell(4, idx + 1);
          cell.value = val;
          cell.font = { color: { argb: 'FF808080' }, italic: true };
        });
      } else if (sheetName === '工作经历') {
        const exampleData = ['张三', '330726199001011234', '2012.07', '2020.12', '某科技公司', '软件工程师', '负责系统开发'];
        exampleData.forEach((val, idx) => {
          const cell = worksheet.getCell(4, idx + 1);
          cell.value = val;
          cell.font = { color: { argb: 'FF808080' }, italic: true };
        });
      } else if (sheetName === '家庭成员') {
        const exampleData = ['张三', '330726199001011234', '配偶', '李四', '330726199101011234', '1991.01', '群众', '某医院', '医生', '13900139000'];
        exampleData.forEach((val, idx) => {
          const cell = worksheet.getCell(4, idx + 1);
          cell.value = val;
          cell.font = { color: { argb: 'FF808080' }, italic: true };
        });
      } else if (sheetName === '职称证书') {
        const exampleData = ['张三', '330726199001011234', '中级', '工程师', '计算机', '2018.06'];
        exampleData.forEach((val, idx) => {
          const cell = worksheet.getCell(4, idx + 1);
          cell.value = val;
          cell.font = { color: { argb: 'FF808080' }, italic: true };
        });
      } else if (sheetName === '年度考核') {
        const exampleData = ['张三', '330726199001011234', '2023', '优秀', '表现优异'];
        exampleData.forEach((val, idx) => {
          const cell = worksheet.getCell(4, idx + 1);
          cell.value = val;
          cell.font = { color: { argb: 'FF808080' }, italic: true };
        });
      } else if (sheetName === '奖惩情况') {
        const exampleData = ['张三', '330726199001011234', '2022.06', '年度优秀员工', '奖励'];
        exampleData.forEach((val, idx) => {
          const cell = worksheet.getCell(4, idx + 1);
          cell.value = val;
          cell.font = { color: { argb: 'FF808080' }, italic: true };
        });
      } else if (sheetName === '注册执业资格') {
        const exampleData = ['张三', '330726199001011234', '一级建造师', '建筑工程', '2020.10'];
        exampleData.forEach((val, idx) => {
          const cell = worksheet.getCell(4, idx + 1);
          cell.value = val;
          cell.font = { color: { argb: 'FF808080' }, italic: true };
        });
      } else if (sheetName === '职业资格') {
        const exampleData = ['张三', '330726199001011234', '电工证', '2019.05'];
        exampleData.forEach((val, idx) => {
          const cell = worksheet.getCell(4, idx + 1);
          cell.value = val;
          cell.font = { color: { argb: 'FF808080' }, italic: true };
        });
      } else if (sheetName === '出国证件') {
        const exampleData = ['张三', '330726199001011234', '普通护照', 'E12345678', '2020.01.01', '2030.01.01'];
        exampleData.forEach((val, idx) => {
          const cell = worksheet.getCell(4, idx + 1);
          cell.value = val;
          cell.font = { color: { argb: 'FF808080' }, italic: true };
        });
      } else if (sheetName === '兼职情况') {
        const exampleData = ['张三', '330726199001011234', '浦江城投集团 部门经理', '某协会', '社会组织', '理事', '2020.01', '第一届', '是', '组织部', '无'];
        exampleData.forEach((val, idx) => {
          const cell = worksheet.getCell(4, idx + 1);
          cell.value = val;
          cell.font = { color: { argb: 'FF808080' }, italic: true };
        });
      } else if (sheetName === '岗位变动') {
        const exampleData = ['张三', '330726199001011234', '晋升', '技术部', '工程师', '人力资源部', '部门经理', '2020.01', '工作表现优秀'];
        exampleData.forEach((val, idx) => {
          const cell = worksheet.getCell(4, idx + 1);
          cell.value = val;
          cell.font = { color: { argb: 'FF808080' }, italic: true };
        });
      } else if (sheetName === '合同信息') {
        const exampleData = ['张三', '330726199001011234', '劳动合同', 'HT2020001', '2020.01', '2023.01', '36', '浦江城投集团', '3', '在履行'];
        exampleData.forEach((val, idx) => {
          const cell = worksheet.getCell(4, idx + 1);
          cell.value = val;
          cell.font = { color: { argb: 'FF808080' }, italic: true };
        });
      }

      // 5. 设置数据验证 (下拉菜单)
      headers.forEach((header, idx) => {
        const colIdx = idx + 1;
        const dictCode = fieldMapping[header];
        if (dictCode && dictColMapping[dictCode]) {
          const { colIndex, maxRow } = dictColMapping[dictCode];
          const colLetter = getColLetter(colIndex);
          // 引用公式：'DictionaryData'!$A$2:$A$10
          const formula = `'DictionaryData'!$${colLetter}$2:$${colLetter}$${maxRow}`;
          
          // 为该列的第4行到第1000行应用验证
          for (let r = 4; r <= 1000; r++) {
            worksheet.getCell(r, colIdx).dataValidation = {
              type: 'list',
              allowBlank: true,
              formulae: [formula],
              showErrorMessage: true,
              errorTitle: '选择错误',
              error: '请从下拉列表中选择预设选项。',
              promptTitle: '选择提示',
              prompt: `请选择一个${header.replace('*', '')}`
            };
          }
        }

        // 针对身份证号、银行卡号等设置文本格式，防止自动转科学计数法
        if (header.includes('身份证号') || header.includes('银行卡号') || header.includes('证件号码') || header.includes('合同编号')) {
          worksheet.getColumn(colIdx).numFmt = '@';
        }
      });

      // 冻结前三行
      worksheet.views = [{ state: 'frozen', xSplit: 0, ySplit: 3 }];
    });

    // 6. 生成并触发下载
    const buffer = await workbook.xlsx.writeBuffer();
    const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    saveAs(
      new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 
      `人事信息导入模板_带下拉菜单_${timestamp}.xlsx`
    );
    
    return true;
  } catch (error) {
    console.error('生成增强模板失败:', error);
    throw new Error('生成带下拉菜单的模板失败，请检查网络或稍后重试');
  }
}

export async function downloadSubTableTemplate(sheetName: string, idCard?: string, name?: string) {
  const headers = TEMPLATES[sheetName as keyof typeof TEMPLATES];
  if (!headers) return;
  
  try {
    // 1. 获取所有字典数据
    const categories = await dictionaryAPI.getCategories();
    const dictData: Record<string, string[]> = {};
    for (const category of categories) {
      const items = await dictionaryAPI.getEnabledItems(category.code);
      dictData[category.code] = items.map(item => item.label);
    }
    dictData['yes_no'] = ['是', '否'];

    // 定义字段映射
    const fieldDictMapping: Record<string, Record<string, string>> = {
      '教育经历': { '教育类型': 'education_type', '学历': 'education_level', '学位': 'degree_type', '是否第一学历': 'yes_no', '是否最高学历': 'yes_no' },
      '家庭成员': { '政治面貌': 'political_status' },
      '职称证书': { '职称级别': 'title_level', '职称名称': 'certificate_name' },
      '年度考核': { '考核结果': 'assessment_result' },
      '证书资格': { '证书类别': 'certificate_category', '证书名称': 'certificate_name' },
      '奖惩情况': { '类型': 'rp_type' },
      '注册执业资格': { '证书名称': 'certificate_name' },
      '职业资格': { '证书名称': 'certificate_name' },
      '出国证件': { '证件名称': 'passport_type' },
      '兼职情况': { '单位类型': 'unit_type', '是否按干部管理权限报批': 'yes_no' },
      '岗位变动': { '变动类型': 'change_type' },
      '合同信息': { '合同状态': 'contract_status' }
    };

    const workbook = new ExcelJS.Workbook();
    const dictSheet = workbook.addWorksheet('DictionaryData');
    const dictColMapping: Record<string, { colIndex: number; maxRow: number }> = {};
    
    let dictColIdx = 1;
    Object.entries(dictData).forEach(([code, values]) => {
      if (values.length > 0) {
        dictSheet.getCell(1, dictColIdx).value = code;
        values.forEach((val, valIdx) => { dictSheet.getCell(valIdx + 2, dictColIdx).value = val; });
        dictColMapping[code] = { colIndex: dictColIdx, maxRow: values.length + 1 };
        dictColIdx++;
      }
    });
    dictSheet.state = 'veryHidden';

    const getColLetter = (n: number) => {
      let letter = '';
      while (n > 0) {
        let r = (n - 1) % 26;
        letter = String.fromCharCode(65 + r) + letter;
        n = Math.floor((n - r) / 26);
      }
      return letter;
    };

    const worksheet = workbook.addWorksheet(sheetName);
    const fieldMapping = fieldDictMapping[sheetName] || {};

    // 第一行：使用说明
    const instructions = `【${sheetName}数据填写说明】 1. 带 * 号的列为必填项。 2. 带下拉箭头的列（已标注“选项”）请务必从列表中选择。 3. 日期格式：年月填写 xxxx.xx（如2020.01），年月日填写 xxxx.xx.xx（如2020.01.15）。 4. 第3行为示例数据。`;
    worksheet.mergeCells(1, 1, 1, headers.length);
    const instructionCell = worksheet.getCell(1, 1);
    instructionCell.value = instructions;
    instructionCell.style = {
      font: { color: { argb: 'FFFF0000' }, size: 10 },
      alignment: { vertical: 'middle', wrapText: true },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } }
    };
    worksheet.getRow(1).height = 40;

    // 第二行：表头
    headers.forEach((header, idx) => {
      const colIdx = idx + 1;
      const cell = worksheet.getCell(2, colIdx);
      cell.value = fieldMapping[header] ? `${header}(选项)` : header;
      cell.style = {
        font: { bold: true, color: { argb: 'FFFFFFFF' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } },
        alignment: { horizontal: 'center' },
        border: { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } }
      };
      worksheet.getColumn(colIdx).width = 22;

      // 数据验证
      const dictCode = fieldMapping[header];
      if (dictCode && dictColMapping[dictCode]) {
        const { colIndex, maxRow } = dictColMapping[dictCode];
        const colLetter = getColLetter(colIndex);
        const formula = `'DictionaryData'!$${colLetter}$2:$${colLetter}$${maxRow}`;
        for (let r = 3; r <= 1000; r++) {
          worksheet.getCell(r, colIdx).dataValidation = {
            type: 'list',
            allowBlank: true,
            formulae: [formula]
          };
        }
      }
      if (header.includes('身份证号') || header.includes('证件号码')) {
        worksheet.getColumn(colIdx).numFmt = '@';
      }
    });

    // 第三行：示例数据
    const examples: Record<string, string[]> = {
      '教育经历': ['张三', '330726199001011234', '全日制', '浙江大学', '计算机科学与技术', '本科', '学士', '是', '否', '2008.09', '2012.06', 'G12345678'],
      '工作经历': ['张三', '330726199001011234', '2012.07', '2020.12', '某科技公司', '软件工程师', '负责系统开发'],
      '家庭成员': ['张三', '330726199001011234', '配偶', '李四', '330726199101011234', '1991.01', '群众', '某医院', '医生', '13900139000'],
      '职称证书': ['张三', '330726199001011234', '中级', '工程师', '计算机', '2018.06'],
      '年度考核': ['张三', '330726199001011234', '2023', '优秀', '表现优异'],
      '奖惩情况': ['张三', '330726199001011234', '2022.06', '年度优秀员工', '奖励'],
      '兼职情况': ['张三', '330726199001011234', '浦江城投集团 部门经理', '某协会', '社会组织', '理事', '2020.01', '第一届', '是', '组织部', '无'],
      '岗位变动': ['张三', '330726199001011234', '晋升', '技术部', '工程师', '人力资源部', '部门经理', '2020.01', '工作表现优秀'],
      '合同信息': ['张三', '330726199001011234', '劳动合同', 'HT2020001', '2021.01', '2024.01', '36', '浦江城投集团', '3', '在履行'],
      '注册执业资格': ['张三', '330726199001011234', '一级建造师', '建筑工程', '2020.10'],
      '职业资格': ['张三', '330726199001011234', '电工证', '2019.05'],
      '出国证件': ['张三', '330726199001011234', '普通护照', 'E12345678', '2020.01.01', '2030.01.01']
    };

    if (examples[sheetName]) {
      examples[sheetName].forEach((val, idx) => {
        const cell = worksheet.getCell(3, idx + 1);
        cell.value = val;
        cell.font = { color: { argb: 'FF808080' }, italic: true };
      });
    }

    // 预填身份证号和姓名 (如果提供了则覆盖示例中的数据)
    if (idCard) {
      const idCardCol = headers.findIndex(h => h === '身份证号*' || h === '身份证号') + 1;
      if (idCardCol > 0) {
        worksheet.getCell(3, idCardCol).value = idCard;
        worksheet.getCell(3, idCardCol).font = { color: { argb: 'FF000000' }, italic: false };
      }
    }
    if (name) {
      const nameCol = headers.findIndex(h => h === '姓名*' || h === '姓名') + 1;
      if (nameCol > 0) {
        worksheet.getCell(3, nameCol).value = name;
        worksheet.getCell(3, nameCol).font = { color: { argb: 'FF000000' }, italic: false };
      }
    }

    // 冻结前两行 (说明 + 表头)
    worksheet.views = [{ state: 'frozen', xSplit: 0, ySplit: 2 }];

    const buffer = await workbook.xlsx.writeBuffer();
    saveAs(new Blob([buffer]), `${sheetName}导入模板.xlsx`);
  } catch (error) {
    console.error('下载分表模板失败:', error);
    throw error;
  }
}


export async function parseImportFile(file: File): Promise<Record<string, any[]>> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { 
          type: 'array',
          cellDates: true,
          dateNF: 'yyyy.mm'
        });
        const result: Record<string, any[]> = {};
        
        // 所有可能的已知表头（用于自动识别表头行）
        const normalizedKnownHeaders = new Set([
          ...Object.keys(FIELD_MAPPING),
          ...Object.values(SUB_FIELD_MAPPING).flatMap(m => Object.keys(m))
        ].map(k => normalizeKey(k)));

        workbook.SheetNames.forEach(sheetName => {
          const worksheet = workbook.Sheets[sheetName];
          if (!worksheet) return;

          // 尝试寻找表头行 (前 10 行内匹配度最高的行)
          const rows: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, range: 0, defval: '' });
          let headerRowIndex = 0;
          let maxMatchCount = 0;

          for (let i = 0; i < Math.min(rows.length, 10); i++) {
            const row = rows[i];
            const matchCount = row.filter(cell => cell && normalizedKnownHeaders.has(normalizeKey(cell))).length;
            if (matchCount > maxMatchCount) {
              maxMatchCount = matchCount;
              headerRowIndex = i;
            }
          }

          // 从识别到的表头行开始解析
          result[sheetName] = XLSX.utils.sheet_to_json(worksheet, {
            range: headerRowIndex,
            raw: false,
            dateNF: 'yyyy.mm'
          });
        });
        resolve(result);
      } catch (error) { reject(error); }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
}
