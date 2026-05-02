import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import { saveAs } from 'file-saver';
import { Person, Education, WorkExperience, WorkSubExperience, FamilyMember, RewardPunishment, AnnualAssessment, ExportTemplate, ProfessionalTitle, PositionChange } from '@/types/types';
import { generateResume } from './resumeGenerator';
import { formatDateToDisplay, calculateAge } from './dateFormat';

// 模板URL配置
const TEMPLATES = {
  ORDINARY: 'https://miaoda-conversation-file.cdn.bcebos.com/user-2bnygw3q81kw/20260415/file-az4t17fphj42.docx',
  SPECIAL: 'https://miaoda-conversation-file.cdn.bcebos.com/user-2bnygw3q81kw/20260415/file-az4t17fphj40.docx',
  BASIC: 'https://miaoda-conversation-file.cdn.bcebos.com/user-2bnygw3q81kw/conv-az4v2v98v9xc/20260415/file-az51gmet1af4.docx',
};

/**
 * 获取导出数据
 */
export async function prepareExportData(
  person: Person,
  educations: Education[],
  workExperiences: WorkExperience[],
  subExperiences: WorkSubExperience[],
  familyMembers: FamilyMember[],
  rewards: RewardPunishment[],
  assessments: AnnualAssessment[],
  proposedPosition: string = '',
  proposedRemoval: string = '',
  positionChanges: PositionChange[] = [],
  professionalTitles: ProfessionalTitle[] = [],
  qualifications: any[] = []
) {
  const resumeStr = generateResume(person, educations, workExperiences, subExperiences);

  // 专业技术职务：从职称子表中获取所有职称并连接
  const titleStr = professionalTitles.length > 0 
    ? professionalTitles.map(t => t.title_name).filter(Boolean).join('、')
    : '';

  // 熟悉专业有何专长：从注册/执业资格子表中获取并连接
  const expertiseStr = qualifications.length > 0
    ? qualifications.map(q => q.name || q.certificate_name).filter(Boolean).join('、')
    : '';

  // 动态提取任现职时间和任同职级时间
  let currentPositionDate = person.current_position_date || '';
  let sameLevelDate = person.same_level_date || '';

  if (person.current_position) {
    // 优先从异动记录找
    const posChanges = [...positionChanges]
      .filter(c => c.to_position === person.current_position && c.change_date)
      .sort((a, b) => (b.change_date || '').localeCompare(a.change_date || ''));
    
    if (posChanges.length > 0) {
      currentPositionDate = posChanges[0].change_date || '';
    } else {
      // 其次从工作经历找
      const workExps = [...workExperiences]
        .filter(w => w.position === person.current_position && w.start_date)
        .sort((a, b) => (b.start_date || '').localeCompare(a.start_date || ''));
      if (workExps.length > 0) {
        currentPositionDate = workExps[0].start_date || '';
      }
    }
  }

  if (person.current_level) {
    const levelChanges = [...positionChanges]
      .filter(c => c.to_level === person.current_level && c.change_date)
      .sort((a, b) => (b.change_date || '').localeCompare(a.change_date || ''));
    
    if (levelChanges.length > 0) {
      sameLevelDate = levelChanges[0].change_date || '';
    }
  }
  
  const rewardsStr = rewards.length > 0 
    ? rewards.map(r => `${formatDateToDisplay(r.rp_date)} ${r.rp_item}`).join('\n')
    : '无';
    
  const assessmentStr = assessments.length > 0
    ? assessments.slice(0, 3).map(a => `${formatDateToDisplay(a.assessment_year, 'xxxx')}年度考核结果为${a.assessment_result}`).join('；')
    : '无';

  const familyData = familyMembers.slice(0, 8).map(f => ({
    relationship: f.relationship,
    称谓: f.relationship,
    关系: f.relationship,
    name: f.member_name,
    姓名: f.member_name,
    birth_date: f.birth_date ? formatDateToDisplay(f.birth_date) : '',
    出生年月: f.birth_date ? formatDateToDisplay(f.birth_date) : '',
    出生日期: f.birth_date ? formatDateToDisplay(f.birth_date, 'xxxx.xx.xx') : '',
    political: f.political_status || '',
    政治面貌: f.political_status || '',
    work_unit: f.work_or_study_unit || '',
    工作单位: f.work_or_study_unit || '',
    position: f.position || '',
    职务: f.position || '',
    工作单位及职务: `${f.work_or_study_unit || ''}${f.position ? (f.work_or_study_unit ? ' ' : '') + f.position : ''}`
  }));

  const age = person.birth_date ? calculateAge(person.birth_date) : '';
  const partyJoinDate = person.party_join_date ? formatDateToDisplay(person.party_join_date) : '';

  const ft_edu_obj = educations.find(e => e.is_first_education) || educations.find(e => e.education_type === '全日制');
  const ft_edu = ft_edu_obj ? `${ft_edu_obj.education_level || ''}${ft_edu_obj.degree && ft_edu_obj.degree !== '无' ? ft_edu_obj.degree : ''}` : '';
  const ft_school = ft_edu_obj ? `${ft_edu_obj.school || ''} ${ft_edu_obj.major || ''}`.trim() : '';
  
  const pt_edu_obj = educations.find(e => e.education_type !== '全日制' && e.is_highest_education) || educations.find(e => e.education_type !== '全日制');
  const pt_edu = pt_edu_obj ? `${pt_edu_obj.education_level || ''}${pt_edu_obj.degree && pt_edu_obj.degree !== '无' ? pt_edu_obj.degree : ''}` : '';
  const pt_school = pt_edu_obj ? `${pt_edu_obj.school || ''} ${pt_edu_obj.major || ''}`.trim() : '';

  return {
    // 原始英文字段保持兼容
    name: person.name,
    gender: person.gender,
    birth_date: formatDateToDisplay(person.birth_date),
    ethnicity: person.ethnicity,
    native_place: person.native_place,
    party_join_date: partyJoinDate,
    work_start_date: formatDateToDisplay(person.work_start_date),
    current_position_date: formatDateToDisplay(currentPositionDate),
    same_level_date: formatDateToDisplay(sameLevelDate),
    
    ft_edu: ft_edu,
    ft_school: ft_school,
    
    pt_edu: pt_edu,
    pt_school: pt_school,
    
    current_position: person.current_position || '',
    proposed_position: proposedPosition,
    proposed_removal: proposedRemoval,
    resume: resumeStr,
    rewards: rewardsStr,
    assessment: assessmentStr,
    family: familyData,
    
    // 补充英文字段
    id_card: person.id_card,
    identity_type: person.identity_type || '',
    department: person.department || '',
    current_level: person.current_level || '',
    mobile_phone: person.mobile_phone || '',
    household_address: person.household_address || '',
    residence_address: person.residence_address || '',
    emergency_contact: person.emergency_contact || '',
    emergency_phone: person.emergency_phone || '',
    company_name: person.company_name || '',
    person_status: person.person_status || '',
    political_status: person.political_status || '',

    // 中文映射字段，增强模板映射成功率
    姓名: person.name,
    性别: person.gender,
    出生年月: `${formatDateToDisplay(person.birth_date)}\n（${age}岁）`,
    年龄: age,
    民族: person.ethnicity,
    籍贯: person.native_place,
    出生地: person.native_place, // 默认同籍贯
    入党时间: partyJoinDate,
    '入党（团）时间': partyJoinDate,
    参加工作时间: formatDateToDisplay(person.work_start_date),
    '任现职时间': formatDateToDisplay(currentPositionDate),
    '任同职级时间': formatDateToDisplay(sameLevelDate),
    健康状况: '健康',
    专业技术职务: titleStr,
    熟悉专业有何专长: expertiseStr,
    全日制教育学历学位: ft_edu,
    全日制教育毕业院校系及专业: ft_school,
    在职教育学历学位: pt_edu,
    在职教育毕业院校系及专业: pt_school,
    现任职务: person.current_position || '',
    拟任职务: proposedPosition,
    拟免职务: proposedRemoval,
    简历: resumeStr,
    奖惩情况: rewardsStr,
    年度考核结果: assessmentStr,
    家庭成员: familyData,
    家庭成员及重要社会关系: familyData,
    任免理由: '',
  };
}

/**
 * 导出干部任免审批表（标准）
 */
export async function exportCadreForm(
  person: Person,
  educations: Education[],
  workExperiences: WorkExperience[],
  subExperiences: WorkSubExperience[],
  familyMembers: FamilyMember[],
  rewards: RewardPunishment[],
  assessments: AnnualAssessment[],
  professionalTitles: ProfessionalTitle[] = [],
  proposedPosition: string = '',
  proposedRemoval: string = '',
  positionChanges: PositionChange[] = []
) {
  // 使用直接 XML 操作方式导出
  const { exportCadreFormDirect } = await import('./wordExportDirect');
  return exportCadreFormDirect(
    person, educations, workExperiences, subExperiences,
    familyMembers, rewards, assessments, professionalTitles,
    proposedPosition, proposedRemoval, true, positionChanges
  );
}

/**
 * 生成标准Word文档二进制数据
 */
export async function generateDocBinary(templateUrl: string, data: any): Promise<Uint8Array> {
  const response = await fetch(templateUrl);
  const content = await response.arrayBuffer();
  
  const zip = new PizZip(content);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
  });
  
  doc.setData(data);
  doc.render();
  
  return doc.getZip().generate({
    type: 'uint8array',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}

/**
 * 使用自定义模板导出
 */
export async function exportWithCustomTemplate(
  template: ExportTemplate,
  person: Person,
  educations: Education[],
  workExperiences: WorkExperience[],
  subExperiences: WorkSubExperience[],
  familyMembers: FamilyMember[],
  rewards: RewardPunishment[],
  assessments: AnnualAssessment[],
  positionChanges: PositionChange[] = [],
  professionalTitles: ProfessionalTitle[] = [],
  qualifications: any[] = []
) {
  try {
    const response = await fetch(template.file_path);
    const content = await response.arrayBuffer();
    
    const baseData = await prepareExportData(
      person, educations, workExperiences, subExperiences, 
      familyMembers, rewards, assessments, '', '', positionChanges, professionalTitles, qualifications
    );

    const finalData: Record<string, any> = {};
    Object.entries(template.field_mappings).forEach(([placeholder, field]) => {
      finalData[placeholder] = baseData[field as keyof typeof baseData] || '';
    });

    const zip = new PizZip(content);
    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
    });
    
    doc.setData(finalData);
    doc.render();
    
    const out = doc.getZip().generate({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    
    saveAs(out, `${person.name}_${template.name}.docx`);
    return true;
  } catch (error) {
    console.error('自定义模板导出失败:', error);
    throw new Error('导出失败，请检查模板格式和映射定义');
  }
}

/**
 * 为批量导出准备自定义模板二进制数据
 */
export async function generateCustomDocBinary(
  template: ExportTemplate,
  person: Person,
  educations: Education[],
  workExperiences: WorkExperience[],
  subExperiences: WorkSubExperience[],
  familyMembers: FamilyMember[],
  rewards: RewardPunishment[],
  assessments: AnnualAssessment[],
  positionChanges: PositionChange[] = [],
  professionalTitles: ProfessionalTitle[] = [],
  qualifications: any[] = []
): Promise<Uint8Array> {
  const response = await fetch(template.file_path);
  const content = await response.arrayBuffer();
  
  const baseData = await prepareExportData(
    person, educations, workExperiences, subExperiences, 
    familyMembers, rewards, assessments, '', '', positionChanges, professionalTitles, qualifications
  );

  const finalData: Record<string, any> = {};
  Object.entries(template.field_mappings).forEach(([placeholder, field]) => {
    finalData[placeholder] = baseData[field as keyof typeof baseData] || '';
  });

  const zip = new PizZip(content);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
  });
  
  doc.setData(finalData);
  doc.render();
  
  return doc.getZip().generate({
    type: 'uint8array',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}

export { TEMPLATES };
