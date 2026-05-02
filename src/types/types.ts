// 用户角色类型
export type UserRole = 'system_admin' | 'group_hr_admin' | 'company_hr_staff' | 'department_head' | 'employee';

export type DataScope = 'own' | 'sub' | 'all';

// 用户配置
export interface Profile {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
  company_name?: string;
  department?: string;
  data_scope?: DataScope;
  role_display_name?: string;
  created_at: string;
  updated_at: string;
}

// RBAC Roles
export interface SysRole {
  id: string;
  name: string;
  code: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

// RBAC Permissions
export interface SysPermission {
  id: string;
  name: string;
  code: string;
  category?: string;
  created_at: string;
}

// RBAC Menus
export interface SysMenu {
  id: string;
  parent_id?: string;
  title: string;
  path?: string;
  icon?: string;
  sort_order: number;
  component?: string;
  created_at: string;
}


// 身份编制类型
export type IdentityType = '原A类' | '原B类' | '合同制' | '市场化' | '劳务派遣' | '项目用工';

// 职级类型
export type JobLevel = '集团中层正职' | '集团中层副职' | '子公司中层正职' | '子公司中层副职' | '工作人员' | string;

// 政治面貌类型
export type PoliticalStatus = '中共党员' | '共青团员' | '民主党派' | '群众';

// 人员状态类型
export type PersonStatus = '在职' | '离职' | '退休' | '借调';

// 学历类型
export type EducationLevel = '博士' | '硕士' | '本科' | '大专' | '中专' | '高中' | '初中';

// 学位类型
export type DegreeType = '博士' | '硕士' | '学士' | '无';

// 人员主表
export interface Person {
  id: string;
  name: string;
  id_card: string;
  gender?: '男' | '女';
  ethnicity?: string;
  native_place?: string;
  birth_date?: string;
  identity_type?: IdentityType;
  department?: string;
  current_position?: string;
  current_level?: JobLevel;
  current_position_date?: string;
  same_level_date?: string;
  work_start_date?: string;
  group_join_date?: string;
  political_status?: PoliticalStatus;
  party_join_date?: string;
  household_address?: string;
  residence_address?: string;
  salary_bank_card?: string;
  vehicle_plate?: string;
  person_status: PersonStatus;
  email?: string;
  mobile_phone?: string;
  short_number?: string;
  emergency_contact?: string;
  emergency_phone?: string;
  company_name?: string;
  photo_url?: string;
  professional_technical_position?: string;
  familiar_expertise?: string;
  total_work_years?: number;
  created_by?: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
  completeness_score?: number;
  recruitment_method?: string;
  // Common Roster Fields
  residence_street?: string;
  residence_community?: string;
  virtual_phone?: string;
  major_match?: string;
  position_category?: string;
  secondment_status?: string;
  previous_employer?: string;
  first_position_in_group?: string;
  retirement_years?: number;
  retirement_age?: number;
  professional_technical_title?: string;
  professional_technical_time?: string;
  professional_technical_major?: string;
  registration_qualification?: string;
  vocational_qualification?: string;
  remark?: string;
  parttime_count?: number;
  contract_signing_count?: number;
}

export interface RosterColumnTemplate {
  id: string;
  user_id: string;
  roster_type: string;
  template_name: string;
  column_order: string[];
  enabled_column_ids: string[];
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

// 会议档案类型
export type IssueType = '重大决策' | '重要人事' | '重大项目' | '大额资金';
export type MeetingStatus = '待上会' | '已决议' | '执行中' | '已办结' | '已归档';

export interface MeetingArchive {
  id: string;
  archive_number: string;
  title: string;
  issue_type: IssueType;
  meeting_name: string;
  meeting_date: string;
  meeting_time?: string;
  location?: string;
  host: string;
  participants?: string;
  reporters?: string;
  company_name: string;
  department?: string;
  vote_result?: string;
  resolution_content?: string;
  status: MeetingStatus;
  remarks?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

// 会议资料类型
export type MaterialPhase = '会前' | '会中' | '会后';
export type MaterialCategory = '报批文件' | '方案文件' | '签到表' | '会议记录' | '影像资料' | '会议纪要' | '公文';

export interface MeetingMaterial {
  id: string;
  archive_id: string;
  phase: MaterialPhase;
  category: MaterialCategory;
  file_name: string;
  file_url: string;
  file_size?: number;
  is_required: boolean;
  uploaded_by?: string;
  created_at: string;
}

// 执行记录类型
export type ExecutionStatus = '进行中' | '已完成' | '延期' | '暂停';

export interface MeetingExecution {
  id: string;
  archive_id: string;
  execution_date: string;
  content: string;
  status: ExecutionStatus;
  proof_files: { name: string; url: string }[];
  created_at: string;
  updated_at: string;
}

// 会议档案查询参数
export interface MeetingQueryParams {
  archive_number?: string;
  title?: string;
  issue_type?: IssueType | 'all';
  meeting_name?: string;
  date_start?: string;
  date_end?: string;
  company_name?: string;
  department?: string;
  status?: MeetingStatus | 'all';
  page?: number;
  page_size?: number;
}

// 教育类型
export type EducationType = '全日制' | '在职' | '函授' | '党校' | '网络教育' | '自学考试';

// 教育经历
export interface Education {
  id: string;
  person_id: string;
  id_card: string;
  education_type?: EducationType;
  school?: string;
  major?: string;
  education_level?: EducationLevel;
  degree?: DegreeType;
  is_first_education?: boolean;
  is_highest_education?: boolean;
  start_date?: string;
  end_date?: string;
  certificate_number?: string;
  created_at: string;
  updated_at: string;
}

// 工作经历
export interface WorkExperience {
  id: string;
  person_id: string;
  id_card: string;
  start_date?: string;
  end_date?: string;
  company?: string;
  position?: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

// 工作子经历类型
export type SubExperienceType = '学习' | '借调' | '挂职';

// 工作子经历
export interface WorkSubExperience {
  id: string;
  work_experience_id: string;
  person_id: string;
  id_card: string;
  start_date: string;
  end_date: string;
  content: string;
  sub_type: SubExperienceType;
  created_at: string;
  updated_at: string;
}

// 考核结果类型
export type AssessmentResult = '优秀' | '合格' | '基本合格' | '不合格' | '不定等次';

// 年度考核

// 证书资格类别
export type CertificateCategory = '职称证书' | '注册/执业资格' | '职业资格' | string;

// 证书资格统一表
export interface CertificateQualification {
  id: string;
  person_id: string;
  id_card: string;
  category?: CertificateCategory;
  level?: string; // 对应职称级别
  name?: string; // 对应职称名称或证书名称
  major?: string;
  issuing_authority?: string;
  obtain_date?: string;
  expiry_date?: string;
  created_at: string;
  updated_at: string;
}

export interface AnnualAssessment {
  id: string;
  person_id: string;
  id_card: string;
  assessment_year?: string;
  assessment_result?: AssessmentResult;
  remarks?: string;
  created_at: string;
  updated_at: string;
}

// 职称级别类型
export type TitleLevel = '高级' | '中级' | '初级';

// 职称证书
export interface ProfessionalTitle {
  id: string;
  person_id: string;
  id_card: string;
  title_level?: TitleLevel;
  title_name?: string;
  major?: string;
  obtain_date?: string;
  created_at: string;
  updated_at: string;
}

// 注册/执业资格
export interface RegistrationQualification {
  id: string;
  person_id: string;
  id_card: string;
  certificate_name?: string;
  major?: string;
  obtain_date?: string;
  created_at: string;
  updated_at: string;
}

// 职业资格
export interface VocationalQualification {
  id: string;
  person_id: string;
  id_card: string;
  certificate_name?: string;
  obtain_date?: string;
  created_at: string;
  updated_at: string;
}

// 出国证件
export interface Passport {
  id: string;
  person_id: string;
  id_card: string;
  document_name?: string;
  document_number?: string;
  valid_from?: string;
  valid_to?: string;
  created_at: string;
  updated_at: string;
}

// 奖惩类型
export type RewardPunishmentType = '奖励' | '处分';

// 奖惩情况
export interface RewardPunishment {
  id: string;
  person_id: string;
  id_card: string;
  rp_date?: string;
  rp_item?: string;
  rp_type?: RewardPunishmentType;
  created_at: string;
  updated_at: string;
}

// 家庭成员及社会关系
export interface FamilyMember {
  id: string;
  person_id: string;
  id_card: string;
  relationship?: string;
  member_name: string;
  member_id_card?: string;
  birth_date?: string;
  political_status?: PoliticalStatus;
  work_or_study_unit?: string;
  position?: string;
  mobile_phone?: string;
  age?: number;
  created_at: string;
  updated_at: string;
}

// 单位类型
export type UnitType = '事业单位' | '国企' | '社会组织';

// 兼职情况
export interface Parttime {
  id: string;
  person_id: string;
  id_card: string;
  current_company_position?: string;
  parttime_company?: string;
  unit_type?: UnitType;
  parttime_position?: string;
  parttime_date?: string;
  parttime_term?: number;
  is_approved?: boolean;
  approval_department?: string;
  remuneration_info?: string;
  created_at: string;
  updated_at: string;
}

// 合同状态类型
export type ContractStatus = '生效中' | '已到期' | '已终止';

// 合同信息
export interface Contract {
  id: string;
  person_id: string;
  id_card: string;
  contract_type?: string;
  contract_number?: string;
  start_date?: string;
  end_date?: string;
  contract_period?: number;
  contract_company?: string;
  probation_months?: number;
  contract_status?: ContractStatus;
  created_at: string;
  updated_at: string;
}

// 岗位变动类型
export type PositionChangeType = '晋升' | '平调' | '降职' | '轮岗';

// 岗位变动
export interface PositionChange {
  id: string;
  person_id: string;
  id_card: string;
  change_type?: PositionChangeType;
  from_department?: string;
  from_position?: string;
  to_department?: string;
  to_position?: string;
  change_date?: string;
  from_level?: JobLevel;
  to_level?: JobLevel;
  change_reason?: string;
  created_at: string;
  updated_at: string;
}

// 导出模板
export type TemplateType = 'CADRE' | 'BASIC' | 'OTHER';

export interface ExportTemplate {
  id: string;
  name: string;
  description: string | null;
  file_path: string;
  template_type: TemplateType;
  field_mappings: Record<string, string>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TemplateUpsertParams {
  id?: string;
  name: string;
  description?: string;
  file_path: string;
  template_type: TemplateType;
  field_mappings: Record<string, string>;
  is_active?: boolean;
}

// 入职备案
export interface EntryRecord {
  id: string;
  person_id: string;
  id_card: string;
  recruitment_reason: string;
  department_opinion?: string;
  hr_department_opinion?: string;
  remarks?: string;
  created_at: string;
  updated_at: string;
}

// 离职类型
export type DimissionType = '辞职' | '辞退' | '合同终止';

// 离职审批
export interface DimissionRecord {
  id: string;
  person_id: string;
  id_card: string;
  dimission_date: string;
  work_months: number;
  dimission_type: DimissionType;
  dimission_reason: string;
  approval_opinions?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

// 借调审批
export interface SecondmentRecord {
  id: string;
  person_id: string;
  id_card: string;
  from_company: string;
  to_company: string;
  secondment_reason: string;
  start_date: string;
  end_date: string;
  approval_opinions?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

// 薪酬调整
export interface SalaryAdjust {
  id: string;
  person_id: string;
  id_card: string;
  adjust_reason: string;
  effective_date: string;
  approval_opinions?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

// 评定等级类型
export type EvaluationGrade = '不合格' | '合格' | '良好' | '优秀';

// 综合评价结果类型
export type EvaluationResult = '按期转正' | '不合格退回' | '延长试用期';

// 试用期综合评价
export interface ProbationEvaluation {
  id: string;
  person_id: string;
  id_card: string;
  probation_start_date: string;
  probation_end_date: string;
  former_company_position?: string;
  current_position: string;
  work_attitude_score: number;
  professional_skill_score: number;
  management_ability_score: number;
  work_result_score: number;
  total_score: number;
  evaluation_grade: EvaluationGrade;
  evaluation_result: EvaluationResult;
  approval_opinions?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

// 岗位类别类型
export type PositionCategory = '管理' | '专业技术' | '工人' | '领导' | '职能' | '业务' | '技术' | '生产' | '辅助';

// 女职工退休年龄确认
export interface RetirementConfirm {
  id: string;
  person_id: string;
  id_card: string;
  id_card_birth_date: string;
  archive_birth_date: string;
  work_start_date: string;
  current_company: string;
  continuous_work_months: number;
  position_category: PositionCategory;
  work_history?: string;
  apply_retirement_age: number;
  approval_opinions?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

// 定编管理
export interface StaffingQuota {
  id: string;
  company_name: string;
  department: string;
  position_name: string;
  quota_count: number;
  current_count: number;
  created_at: string;
  updated_at: string;
}

// 岗位说明书/岗位编制详细信息
export interface JobDescription {
  id: string;
  position_name: string;
  org_name: string;
  dept_name: string;
  responsibilities?: string;
  professional_requirements?: string;
  experience_requirements?: string;
  certificate_requirements?: string;
  management_requirements?: string;
  other_requirements?: string;
  responsibility_scope?: string;
  performance_standards?: string;
  training_direction?: string;
  promotion_direction?: string;
  created_at: string;
  updated_at: string;
}

export interface JobChangeHistory {
  id: string;
  job_id: string;
  change_type: 'create' | 'update' | 'delete' | 'reassign';
  operator_name?: string;
  old_data?: Partial<JobDescription>;
  new_data?: Partial<JobDescription>;
  change_reason?: string;
  created_at: string;
}


// 操作类型
export type OperationType = '新增' | '修改' | '删除' | '恢复' | '永久删除' | '导出' | '导入' | '岗位变动与定编联动';

// 操作日志
export interface OperationLog {
  id: string;
  operator_id: string;
  operator_name: string;
  operation_time: string;
  ip_address?: string;
  operation_type: OperationType;
  operation_object: string;
  operation_detail?: string;
  person_id?: string;
  created_at: string;
}

// 假期核销单
export interface LeaveClearance {
  id: string;
  applicant_name: string;
  company_name?: string;
  department?: string;
  position_name?: string;
  leave_type: string;
  status: string;
  period: string;
  duration_hours: number;
  reason?: string;
  is_cleared: boolean;
  owner_id?: string;
  created_at: string;
  updated_at: string;
}


// 备份记录
export interface BackupRecord {
  id: string;
  backup_time: string;
  backup_type: '自动备份' | '手动备份';
  file_size?: number;
  file_path?: string;
  operator_id?: string;
  operator_name?: string;
  remarks?: string;
  created_at: string;
}

// 简历项
export interface ResumeItem {
  start_date: string;
  end_date: string;
  content: string;
  type: 'education' | 'work';
  sub_experiences?: string[];
}

// 查询参数
export interface PersonQueryParams {
  // 全局搜索
  keyword?: string;

  // 基础信息
  name?: string;
  gender?: string | string[];
  ethnicity?: string | string[];
  birth_date_start?: string;
  birth_date_end?: string;
  id_card?: string;
  mobile_phone?: string;
  email?: string;
  
  // 工作信息
  company_name?: string | string[];
  department?: string | string[];
  current_position?: string | string[];
  current_level?: string | string[];
  level_min?: string;
  level_max?: string;
  identity_type?: string | string[];
  person_status?: string | string[];
  recruitment_method?: string | string[];
  ids?: string[];
  has_photo?: boolean;
  
  // 时间范围
  group_join_date_start?: string;
  group_join_date_end?: string;
  work_start_date_start?: string;
  work_start_date_end?: string;
  party_join_date_start?: string;
  party_join_date_end?: string;
  
  // 教育背景
  school?: string;
  major?: string;
  
  // 政治面貌
  political_status?: string | string[];
  
  // 其他属性
  native_place?: string;
  household_address?: string;
  residence_address?: string;
  emergency_contact?: string;
  
  // 高级扩展筛选
  age_min?: number;
  age_max?: number;
  work_years_min?: number;
  work_years_max?: number;
  cert_category?: string | string[];
  cert_name?: string | string[];
  dimission_date_start?: string;
  dimission_date_end?: string;

  
  // 证书资格筛选
  title_level?: string | string[];
  title_name?: string;
  title_major?: string;
  qualification_name?: string;
  qualification_major?: string;

  // 完整度筛选
  completeness_min?: number;
  completeness_max?: number;

  // 排序
  sort_field?: string;
  sort_order?: 'asc' | 'desc';

  // 分页参数
  page?: number;
  page_size?: number;
  
  // 逻辑删除
  is_deleted?: boolean;
}

export interface PastLeader {
  id: string;
  name: string;
  position: string;
  start_date: string;
  end_date: string | null;
  remark: string | null;
}

export interface HistoricalData {
  id: string;
  year: string;
  indicator: string;
  value: string;
  unit: string | null;
}

export interface Honor {
  id: string;
  date: string;
  name: string;
  authority: string;
  level: string | null;
}

export interface Attachment {
  id: string;
  name: string;
  url: string;
  size: number;
  type: string;
  upload_date: string;
}

export interface OrgDeptOverview {
  id: string;
  org_name: string;
  dept_name: string | null;
  establishment_date: string | null;
  leader_name: string | null;
  contact_info: string | null;
  office_location: string | null;
  legal_representative: string | null;
  registered_capital: string | null;
  main_business: string | null;
  business_scope: string | null;
  introduction: string | null;
  past_leaders: PastLeader[];
  historical_data: HistoricalData[];
  honors: Honor[];
  attachments: Attachment[];
  created_at: string;
  updated_at: string;
}

// 筛选视图
export interface FilterView {
  id: string;
  user_id: string;
  view_name: string;
  is_public: boolean;
  is_favorite: boolean;
  filters: PersonQueryParams;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

// 分页结果
export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}


// 用户偏好配置
export interface UserPreferences {
  user_id: string;
  preferences: {
    detail_page_logs_open?: boolean;
    [key: string]: any;
  };
  updated_at: string;
}

// 筛选分组展开状态模板
export interface ExpansionTemplate {
  id: string;
  name: string;
  expanded_groups: string[];
  created_at: string;
}

// 组织架构与岗位编制管理
export interface OrgDeptPosition {
  id: string;
  org_name: string;
  dept_name: string;
  position_name: string;
  planned_count: number;
  actual_count: number;
  org_sort_order: number;
  dept_sort_order: number;
  position_sort_order: number;
  remarks?: string;
  created_at: string;
  updated_at: string;
}

// 树形节点类型
export interface TreeNode {
  id: string;
  name: string;
  type: 'org' | 'dept' | 'position';
  actual_count: number;
  planned_count: number;
  children?: TreeNode[];
  // 用于列表视图跳转定位
  org_name?: string;
  dept_name?: string;
  position_name?: string;
  sort_order?: number;
}

// 岗位编制查询参数
export interface StaffingQueryParams {
  org_name?: string;
  dept_name?: string;
  position_name?: string;
  planned_count_min?: number;
  planned_count_max?: number;
  actual_count_min?: number;
  actual_count_max?: number;
  page?: number;
  page_size?: number;
  sort_field?: string;
  sort_order?: 'asc' | 'desc';
}

// 人员变动类型
export type ChangeType = '入职' | '离职' | '内部调动' | '晋升' | '降职' | '转正' | '试用期延长' | '借调' | '返岗' | '兼职';

// 人员变动审批状态类型
export type PersonnelChangeApprovalStatus = '待审批' | '已批准' | '已驳回' | '已生效' | '已撤回';

// 人员变动记录
export interface PersonnelChange {
  id: string;
  change_type: ChangeType;
  person_id?: string;
  person_name: string;
  id_card?: string;
  from_company?: string;
  from_department?: string;
  from_position?: string;
  from_level?: string;
  to_company?: string;
  to_department?: string;
  to_position?: string;
  to_level?: string;
  application_date?: string;
  approval_date?: string;
  effective_date: string;
  approval_status: PersonnelChangeApprovalStatus;
  change_reason?: string;
  remark?: string;
  operator_id?: string;
  operator_name?: string;
  created_at: string;
  updated_at: string;
  
  // 新增字段
  import_batch_id?: string;
  previous_person_data?: any;
  synced_record_ids?: any;

  // 离职相关字段
  onboarding_date?: string;
  approver_id?: string;
  approver_name?: string;
  approval_comment?: string;
  attachments?: string[];
  in_probation?: boolean;
  handover_recipient?: string;
  handover_date?: string;
  handover_content?: string;
  work_months_current_year?: number;
  person_nature?: string;
  dimission_type?: string;
  dimission_reason_detail?: string;
  applicant?: string;
  gender?: string;
  birth_date?: string;
  political_status?: string;
  native_place?: string;
  is_salary_changed?: boolean;
  end_date?: string;
  keep_original_position?: boolean;
  is_extra_compensation?: boolean;
  mobile?: string;
  salary_package?: string;
  home_address?: string;
  recruitment_reason?: string;
  current_job_type?: string;
  salary_level?: string;
  household_registration_type?: string;
  original_contract_term?: string;
  family_members?: any[];
  created_by?: string;
  created_at: string;
  updated_at: string;
}

// 导入历史记录
export interface ImportHistory {
  id: string;
  import_time: string;
  importer_id: string;
  import_type: string;
  file_name?: string;
  success_count: number;
  failed_count: number;
  status: '已完成' | '已撤销' | '失败';
  created_at: string;
  profiles?: {
    full_name: string;
  };
}

// 人员变动查询参数
export interface PersonnelChangeQueryParams {
  change_type?: ChangeType;
  person_name?: string;
  approval_status?: PersonnelChangeApprovalStatus;
  from_company?: string;
  to_company?: string;
  from_department?: string;
  to_department?: string;
  effective_date_start?: string;
  effective_date_end?: string;
  application_date_start?: string;
  application_date_end?: string;
  page?: number;
  page_size?: number;
  sort_field?: string;
  sort_order?: 'asc' | 'desc';
}

// 人员变动统计数据
export interface PersonnelChangeStats {
  total_count: number;
  by_type: Record<ChangeType, number>;
  by_status: Record<PersonnelChangeApprovalStatus, number>;
  by_month: Array<{ month: string; count: number }>;
  recent_changes: PersonnelChange[];
}

// 字典分类
export interface DictionaryCategory {
  id: string;
  name: string;
  code: string;
  description?: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

// 字典项

// 知识库分类
export interface KBCategory {
  id: string;
  name: string;
  parent_id?: string | null;
  sort_order: number;
  company_name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

// 文档类型
export type KBDocumentType = 'rich-text' | 'markdown' | 'attachment';
// 文档状态
export type KBDocumentStatus = '草稿' | '待审核' | '已发布' | '已归档';

// 知识库文档
export interface KBDocument {
  id: string;
  title: string;
  category_id?: string | null;
  doc_type: KBDocumentType;
  content?: string;
  tags?: string[];
  keywords?: string;
  status: KBDocumentStatus;
  company_name: string;
  created_by?: string;
  updated_by?: string;
  view_count: number;
  created_at: string;
  updated_at: string;
  // 关联字段
  kb_category?: { name: string };
  creator?: { full_name: string };
  updater?: { full_name: string };
}

// 文档版本
export interface KBDocumentVersion {
  id: string;
  document_id: string;
  version_number: string;
  content?: string;
  modified_by?: string;
  modified_at: string;
  modified_reason?: string;
  modified_by_name?: string;
}

// 文档权限
export interface KBPermission {
  id: string;
  document_id: string;
  role_or_user_id: string;
  permission_type: '查看' | '编辑' | '删除';
  created_at: string;
}

// 文档附件
export interface KBAttachment {
  id: string;
  document_id: string;
  file_name: string;
  file_path: string;
  file_size?: number;
  file_type?: string;
  created_at: string;
}

// 搜索历史
export interface KBSearchHistory {
  id: string;
  user_id: string;
  keyword: string;
  created_at: string;
}

// 知识库查询参数
export interface KBDocumentQueryParams {
  title?: string;
  category_id?: string;
  doc_type?: KBDocumentType | 'all';
  status?: KBDocumentStatus | 'all';
  tags?: string[];
  created_by?: string;
  company_name?: string;
  page?: number;
  page_size?: number;
  sort_field?: string;
  sort_order?: 'asc' | 'desc';
}

export interface DictionaryItem {
  id: string;
  category_code: string;
  label: string;
  value: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// 薪酬预算管理
export interface SalaryBudget {
  id: string;
  budget_year: number;
  org_unit: string;
  last_year_actual?: number;
  adjustment_ratio?: number;
  current_year_budget: number;
  remarks?: string;
  created_at: string;
  updated_at: string;
}

export interface SalaryBudgetQueryParams {
  budget_year?: number;
  org_unit?: string;
  page?: number;
  page_size?: number;
}

// 薪酬发放记录
export interface SalaryPayment {
  id: string;
  payment_year: number;
  payment_month?: number;
  person_id?: string;
  employee_name: string;
  id_card: string;
  org_unit: string;
  department: string;
  position: string;
  actual_amount: number;
  remarks?: string;
  created_at: string;
  updated_at: string;
}

export interface SalaryPaymentQueryParams {
  payment_year?: number;
  payment_month?: number;
  employee_name?: string;
  id_card?: string;
  org_unit?: string;
  department?: string;
  page?: number;
  page_size?: number;
}

// 假勤概览
export interface LeaveSummary {
  id: string;
  person_id: string;
  year: number;
  annual_leave_taken: number;
  annual_leave_remaining: number;
  sick_leave_days: number;
  personal_leave_days: number;
  late_count: number;
  early_leave_count: number;
  created_at: string;
  updated_at: string;
}

// 薪酬报表统计结果
export interface SalaryExecutionAnalysis {
  org_unit: string;
  budget_amount: number | null;
  actual_amount: number;
  execution_rate: number | null;
  difference: number | null;
}

export interface SalaryTrendData {
  year: number;
  total_salary: number;
  avg_salary: number | null;
  employee_count: number;
}

export interface SalaryStructureSummary {
  name: string;
  level: 'group' | 'company' | 'department';
  actual_amount: number;
  budget_amount: number | null;
  children?: SalaryStructureSummary[];
}

// 用户侧边栏及个性化配置
export interface UserConfig {
  user_id: string;
  nav_collapsed: boolean;
  nav_order: string[]; // 菜单路径排序
  created_at?: string;
  updated_at?: string;
}

// 退休预警相关
export interface RetirementAlert {
  id: string;
  person_id: string;
  name: string;
  gender: string;
  department?: string;
  company_name?: string;
  birth_date: string;
  retirement_date: string;
  delay_months: number;
  retirement_age: string;
  days_until_retirement: number;
  alert_level: number;
  last_scanned_at?: string;
  created_at?: string;
}

export interface RetirementConfig {
  id: string;
  level1_threshold: number;
  level2_threshold: number;
  level3_threshold: number;
  scan_frequency: string;
  is_auto_scan_enabled: boolean;
  updated_at?: string;
}

export interface RetirementSummary {
  level1: number;
  level2: number;
  level3: number;
  currentMonth: number;
}

// 组织管理相关类型

// 公司层级类型
export type CompanyLevel = '集团本级' | '一级子公司' | '二级子公司';

// 公司状态类型
export type CompanyStatus = '正常' | '注销' | '合并中';

// 岗位级别类型
export type PositionLevel = '高层正职' | '高层副职' | '中层正职' | '中层副职' | '普通员工';

// 岗位性质类型
export type PositionNature = '管理岗' | '技术岗' | '工勤岗';

// 岗位类别类型

// 部门类型
export type DepartmentType = '职能部门' | '业务部门' | '生产部门' | '辅助部门';

// 职能类别
export type FunctionCategory = '行政' | '财务' | '工程' | '运维' | '营销' | '技术' | '生产' | '采购';

// 关联对象类型
export type AssociatedObjectType = '机构' | '岗位';

// 职能层级类型
export type FunctionLevel = '一级' | '二级' | '三级';

// 公司基本信息
export interface CompanyBasicInfo {
  id: string;
  company_full_name: string;
  company_short_name: string;
  unified_social_credit_code?: string;
  company_level: CompanyLevel;
  parent_company_id?: string;
  registered_capital?: number;
  establishment_date?: string;
  credit_rating?: string;
  main_business?: string;
  business_scope?: string;
  total_assets?: number;
  legal_representative?: string;
  status: CompanyStatus;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

// 机构信息 (部门)
export interface DepartmentInfo {
  id: string;
  company_id: string;
  department_name: string;
  department_code?: string;
  department_level?: string;
  department_type: DepartmentType | string;
  function_category?: FunctionCategory | string;
  parent_department_id?: string;
  head_person?: string;
  head_position?: string;
  contact_phone?: string;
  staffing_quota: number;
  actual_staff_count: number;
  planned_mid_level_count: number;
  actual_mid_level_count: number;
  status: string;
  sort_order: number;
  remarks?: string;
  created_at: string;
  updated_at: string;
}

// 岗位设置
export interface PositionSetup {
  id: string;
  department_id: string;
  position_name: string;
  position_code?: string;
  position_level: PositionLevel;
  rank_order: number;
  position_nature: PositionNature;
  position_category?: PositionCategory | string;
  staffing_quota: number;
  actual_on_job_count: number;
  vacancy_count: number;
  qualification_requirements?: string;
  professional_requirements?: string;
  job_responsibility?: string;
  status: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

// 职能职责说明书
export interface FunctionResponsibility {
  id: string;
  associated_object_type: AssociatedObjectType;
  associated_object_id: string;
  function_level: FunctionLevel;
  function_name: string;
  function_description: string;
  parent_function_id?: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

// 查询参数
export interface CompanyQueryParams {
  company_level?: CompanyLevel;
  status?: CompanyStatus;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface DepartmentQueryParams {
  company_id?: string;
  department_type?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface PositionQueryParams {
  department_id?: string;
  position_level?: PositionLevel;
  position_nature?: PositionNature;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface FunctionQueryParams {
  associated_object_type?: AssociatedObjectType;
  associated_object_id?: string;
  function_level?: FunctionLevel;
  search?: string;
  page?: number;
  page_size?: number;
}



// 假期配置
export interface LeaveConfig {
  id: string;
  name: string;
  type_key: string;
  quota_type: 'annual_limit' | 'once' | 'unlimited';
  is_cumulative: boolean;
  formula?: string;
  default_days: number;
  requires_attachment: boolean;
  annual_limit_text?: string;
  period_type_text?: string;
  calculation_basis?: string;
  created_at: string;
  updated_at: string;
}

// 假期额度
export interface LeaveQuota {
  id: string;
  person_id: string;
  year: number;
  leave_type: string;
  total_days: number;
  used_days: number;
  remaining_days: number;
  remark?: string;
  last_modified: string;
  // 附加字段，方便前端显示
  person?: {
    name: string;
    company_name: string;
    department: string;
  };
}

// 假期核销记录
export interface LeaveRecord {
  id: string;
  person_id?: string;
  applicant_name?: string;
  company_name?: string;
  department?: string;
  position_name?: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  actual_days: number;
  write_off_no?: string;
  proof_attachment?: string;
  is_overproof: boolean;
  overproof_reason?: string;
  operator_id?: string;
  register_time: string;
  remark?: string;
  leave_clearance_id?: string;
  status?: string;
  reason?: string;
  duration_hours?: number;
  is_cleared?: boolean;
  // 附加字段
  person?: {
    name: string;
    company_name: string;
    department: string;
  };
}

// 假期操作日志
export interface LeaveOpLog {
  id: string;
  operation_type: string;
  target_table: string;
  target_id: string;
  before_value?: any;
  after_value?: any;
  operator_id?: string;
  operate_time: string;
}
