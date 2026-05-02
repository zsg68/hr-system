import { supabase } from './supabase';
export { supabase };

/**
 * 辅助：校验是否为有效的 UUID
 */
function isValidUUID(uuid: any): boolean {
  if (typeof uuid !== 'string') return false;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

/**
 * 辅助：清洗对象，将空字符串转换为 null，防止数据库枚举类型报错
 */
function sanitizeObject(obj: any) {
  if (!obj) return obj;
  const result: any = {};
  Object.entries(obj).forEach(([key, value]) => {
    // 排除特殊字段
    if (key === '_action' || key === '_id') {
      result[key] = value;
      return;
    }
    // 特殊处理：人员状态不能为空，如果为空则默认为“在职”
    if (key === 'person_status' && (value === '' || value === null || value === undefined)) {
      result[key] = '在职';
      return;
    }
    result[key] = value === '' ? null : value;
  });
  return result;
}

import type {
  Person,
  PersonQueryParams,
  PaginatedResult,
  Education,
  WorkExperience,
  WorkSubExperience,
  AnnualAssessment,
  CertificateQualification,
  ProfessionalTitle,
  RegistrationQualification,
  VocationalQualification,
  Passport,
  RewardPunishment,
  FamilyMember,
  Parttime,
  Contract,
  OrgDeptOverview,
  PositionChange,
  EntryRecord,
  DimissionRecord,
  SecondmentRecord,
  SalaryAdjust,
  LeaveClearance, LeaveConfig, LeaveQuota, LeaveRecord, LeaveOpLog,
  RosterColumnTemplate,

  LeaveSummary,
  TreeNode,
  ProbationEvaluation,
  RetirementConfirm,
  SysRole,
  SysPermission,
  SysMenu,
  DataScope,
  ExportTemplate,
  TemplateUpsertParams,
  Profile,
  StaffingQuota,
  OperationLog,
  OperationType,
  BackupRecord,
  UserConfig,
  FilterView,
  ResumeItem,
  UserPreferences,
  DictionaryCategory,
  DictionaryItem,
  SalaryBudget,
  SalaryBudgetQueryParams,
  SalaryPayment,
  SalaryPaymentQueryParams,
  SalaryExecutionAnalysis,
  SalaryTrendData,
  SalaryStructureSummary,
  MeetingArchive,
  MeetingMaterial,
  MeetingExecution,
  MeetingQueryParams,
  CompanyBasicInfo,
  CompanyQueryParams,
  DepartmentInfo,
  DepartmentQueryParams,
  PositionSetup,
  PositionQueryParams,
  FunctionResponsibility,
  FunctionQueryParams,
  KBCategory,
  KBDocument,
  KBDocumentType,
  KBDocumentStatus,
  KBDocumentVersion,
  KBPermission,
  KBAttachment,
  KBSearchHistory,
  KBDocumentQueryParams,
  RetirementAlert,
  RetirementConfig,
  RetirementSummary,
  PersonnelChange,
  PersonnelChangeQueryParams,
  PersonnelChangeStats,
  ChangeType,
  PersonnelChangeApprovalStatus,
  OrgDeptPosition,
  StaffingQueryParams
} from '@/types/types';

/**
 * 退休预警相关 API
 */

// 获取退休预警配置
export async function getRetirementConfig(): Promise<RetirementConfig | null> {
  const { data, error } = await supabase
    .from('retirement_config')
    .select('*')
    .single();

  if (error) {
    console.error('获取退休预警配置失败:', error.message);
    return null;
  }
  return data;
}

// 更新退休预警配置
export async function updateRetirementConfig(config: Partial<RetirementConfig>): Promise<void> {
  const { error } = await supabase
    .from('retirement_config')
    .update(config)
    .eq('id', config.id);

  if (error) throw new Error(`更新配置失败: ${error.message}`);
}

// 扫描并更新退休预警（在职人员）
export async function scanRetirementAlerts(): Promise<void> {
  // 改用数据库 RPC 调用，提高性能和可靠性
  const { error } = await supabase.rpc('rpc_scan_retirement_alerts');
  if (error) throw new Error(`同步预警失败: ${error.message}`);
}

// 查询退休预警列表
export async function queryRetirementAlerts(params: {
  alert_level?: number;
  company_name?: string;
  department?: string;
  min_days?: number;
  max_days?: number;
  gender?: string;
  retirement_month?: string; // New: YYYY-MM
  page?: number;
  page_size?: number;
}): Promise<PaginatedResult<RetirementAlert>> {
  const { page = 1, page_size = 20 } = params;
  const from = (page - 1) * page_size;
  const to = from + page_size - 1;

  let query = supabase
    .from('retirement_alert')
    .select('*', { count: 'exact' });

  if (params.alert_level) {
    query = query.eq('alert_level', params.alert_level);
  } else if (!params.retirement_month) {
    // 默认只显示有预警的记录 (1, 2, 3)，除非指定了月份
    query = query.gt('alert_level', 0);
  }

  if (params.company_name) query = query.eq('company_name', params.company_name);
  if (params.department) query = query.ilike('department', `%${params.department}%`);
  if (params.min_days !== undefined) query = query.gte('days_until_retirement', params.min_days);
  if (params.max_days !== undefined) query = query.lte('days_until_retirement', params.max_days);
  if (params.gender) query = query.eq('gender', params.gender);
  
  if (params.retirement_month) {
    // 退休日期属于指定月份
    const start = `${params.retirement_month}-01`;
    const lastDay = new Date(parseInt(params.retirement_month.split('-')[0]), parseInt(params.retirement_month.split('-')[1]), 0).getDate();
    const end = `${params.retirement_month}-${lastDay}`;
    query = query.gte('retirement_date', start).lte('retirement_date', end);
  }

  const { data, error, count } = await query
    .order('days_until_retirement', { ascending: true })
    .range(from, to);

  if (error) throw new Error(`获取预警列表失败: ${error.message}`);

  return {
    data: data || [],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size)
  };
}

// 获取统计汇总
export async function getRetirementSummary(companyName?: string, month?: string): Promise<{
  level1: number;
  level2: number;
  level3: number;
  currentMonth: number;
}> {
  try {
    const today = new Date();
    const monthToUse = month || today.toISOString().slice(0, 7);
    const startOfMonth = `${monthToUse}-01`;
    const lastDay = new Date(parseInt(monthToUse.split('-')[0]), parseInt(monthToUse.split('-')[1]), 0).getDate();
    const endOfMonth = `${monthToUse}-${lastDay}`;

    let query = supabase.from('retirement_alert').select('alert_level, retirement_date');
    if (companyName) query = query.eq('company_name', companyName);

    const { data, error } = await query;
    if (error) throw error;
    if (!data) return { level1: 0, level2: 0, level3: 0, currentMonth: 0 };

    return {
      level1: data.filter(d => d.alert_level === 1).length,
      level2: data.filter(d => d.alert_level === 2).length,
      level3: data.filter(d => d.alert_level === 3).length,
      currentMonth: data.filter(d => {
        const dStr = typeof d.retirement_date === 'string' ? d.retirement_date : '';
        return dStr >= startOfMonth && dStr <= endOfMonth;
      }).length
    };
  } catch (err) {
    console.error('getRetirementSummary error:', err);
    return { level1: 0, level2: 0, level3: 0, currentMonth: 0 };
  }
}

// 合同到期预警
export async function getContractAlerts(days = 90) {
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + days);
  
  const { data, error } = await supabase
    .from('contract')
    .select('*, person(name, company_name, department)')
    .gte('end_date', new Date().toISOString().split('T')[0])
    .lte('end_date', targetDate.toISOString().split('T')[0])
    .order('end_date', { ascending: true });

  if (error) throw error;
  return data;
}

// 证书到期预警
export async function getCertificateAlerts(days = 90) {
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + days);
  
  const { data, error } = await supabase
    .from('certificate_qualification')
    .select('*, person(name, company_name, department)')
    .gte('expiry_date', new Date().toISOString().split('T')[0])
    .lte('expiry_date', targetDate.toISOString().split('T')[0])
    .order('expiry_date', { ascending: true });

  if (error) throw error;
  return data;
}

// 任期预警
export async function getTenureAlerts() {
  const { data, error } = await supabase
    .from('person')
    .select('id, name, company_name, department, current_position, current_position_date')
    .is('deleted_at', null)
    .not('current_position_date', 'is', null);

  if (error) throw error;
  
  const today = new Date();
  return (data || []).filter(p => {
    if (!p.current_position_date) return false;
    const start = new Date(p.current_position_date);
    const years = (today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
    // 预警规则：任期满3年或满5年，提前3个月预警，或者已经超过5年
    return (years >= 2.75 && years <= 3) || (years >= 4.75 && years <= 5) || (years > 5);
  }).map(p => {
    const start = new Date(p.current_position_date);
    const years = (today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
    return {
      ...p,
      tenure_years: parseFloat(years.toFixed(2))
    };
  });
}

// 预警规则管理
export async function getAlertRules() {
  const { data, error } = await supabase
    .from('alert_rule')
    .select('*')
    .order('category', { ascending: true })
    .order('is_builtin', { ascending: false });

  if (error) throw error;
  return data;
}

export async function upsertAlertRule(rule: any) {
  const { data, error } = await supabase
    .from('alert_rule')
    .upsert(rule)
    .select()
    .single();

  if (error) throw error;
  return data;
}


// 核心预警中心
export async function scanSystemAlerts() {
  const { data, error } = await supabase.rpc('generate_system_alerts');
  if (error) throw error;
  return data;
}

export async function getAlertEvents(params?: { status?: string, person_name?: string, alert_type?: string }) {
  let query = supabase
    .from('alert_event')
    .select('*')
    .order('triggered_at', { ascending: false });

  if (params?.status && params.status !== 'all') {
    query = query.eq('status', params.status);
  }
  if (params?.alert_type && params.alert_type !== 'all') {
    query = query.eq('alert_type', params.alert_type);
  }
  if (params?.person_name) {
    query = query.ilike('person_name', `%${params.person_name}%`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function handleAlertEvent(id: string, status: 'handled' | 'ignored', operator_id: string) {
  const { data, error } = await supabase
    .from('alert_event')
    .update({ 
      status, 
      handled_at: new Date().toISOString(),
      handled_by: operator_id,
      is_first_time: false 
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getPendingAlerts() {
  const { data, error } = await supabase
    .from('alert_event')
    .select('*')
    .eq('status', 'pending')
    .eq('is_first_time', true)
    .order('triggered_at', { ascending: false });

  if (error) throw error;
  return data;
}

export async function deleteAlertRule(id: string) {
  const { error } = await supabase
    .from('alert_rule')
    .delete()
    .eq('id', id);

  if (error) throw error;
}




// RBAC Roles
export async function getSysRoles() {
  const { data, error } = await supabase
    .from('sys_role')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data as SysRole[];
}

export async function upsertSysRole(role: Partial<SysRole>) {
  const { data, error } = await supabase
    .from('sys_role')
    .upsert(role)
    .select()
    .single();
  if (error) throw error;
  return data as SysRole;
}

export async function deleteSysRole(id: string) {
  const { error } = await supabase
    .from('sys_role')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

// RBAC Permissions
export async function getSysPermissions() {
  const { data, error } = await supabase
    .from('sys_permission')
    .select('*')
    .order('category', { ascending: true });
  if (error) throw error;
  return data as SysPermission[];
}

// RBAC Menus
export async function getSysMenus() {
  const { data, error } = await supabase
    .from('sys_menu')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return data as SysMenu[];
}

// Role-Permission mapping
export async function getRolePermissions(roleId: string) {
  const { data, error } = await supabase
    .from('sys_role_permission')
    .select('permission_id')
    .eq('role_id', roleId);
  if (error) throw error;
  return data.map(d => d.permission_id);
}

export async function updateRolePermissions(roleId: string, permissionIds: string[]) {
  // Delete existing
  const { error: delError } = await supabase
    .from('sys_role_permission')
    .delete()
    .eq('role_id', roleId);
  if (delError) throw delError;

  if (permissionIds.length > 0) {
    const { error: insError } = await supabase
      .from('sys_role_permission')
      .insert(permissionIds.map(pid => ({ role_id: roleId, permission_id: pid })));
    if (insError) throw insError;
  }
}

// Role-Menu mapping
export async function getRoleMenus(roleId: string) {
  const { data, error } = await supabase
    .from('sys_role_menu')
    .select('menu_id')
    .eq('role_id', roleId);
  if (error) throw error;
  return data.map(d => d.menu_id);
}

export async function updateRoleMenus(roleId: string, menuIds: string[]) {
  // Delete existing
  const { error: delError } = await supabase
    .from('sys_role_menu')
    .delete()
    .eq('role_id', roleId);
  if (delError) throw delError;

  if (menuIds.length > 0) {
    const { error: insError } = await supabase
      .from('sys_role_menu')
      .insert(menuIds.map(mid => ({ role_id: roleId, menu_id: mid })));
    if (insError) throw insError;
  }
}

// Helper to get company and its subordinates
export async function getCompanyAndSubordinates(companyName: string) {
  const { data, error } = await supabase.rpc('get_subordinate_company_names', { company_name_val: companyName });
  if (error) throw error;
  return data as string[];
}

// 获取所有人员 ID（支持筛选，用于全选）
export async function getAllPersonIds(params: PersonQueryParams = {}): Promise<string[]> {
  const {
    keyword,
    name,
    gender,
    ethnicity,
    birth_date_start,
    birth_date_end,
    id_card,
    mobile_phone,
    company_name,
    department,
    current_position,
    current_level,
    level_min,
    level_max,
    identity_type,
    political_status,
    person_status,
    recruitment_method,
    group_join_date_start,
    group_join_date_end,
    work_start_date_start,
    work_start_date_end,
    party_join_date_start,
    party_join_date_end,
    full_time_education,
    full_time_degree,
    part_time_education,
    part_time_degree,
    school,
    major,
    native_place,
    household_address,
    residence_address,
    emergency_contact,
    age_min,
    age_max,
    work_years_min,
    work_years_max,
    contract_end_date_start,
    contract_end_date_end,
    dimission_date_start,
    dimission_date_end,
    title_level,
    title_name,
    title_major,
    qualification_name,
    qualification_major,
    cert_category,
    cert_name,
    completeness_min,
    completeness_max,
    ids,
    has_photo,
    is_deleted = false
  } = params;

  let query;
  if (ids && ids.length > 0) {
    query = supabase.rpc('get_persons_by_ids', { p_ids: ids }).select('id');
  } else {
    query = supabase.from('person').select('id');
  }

  // 默认过滤掉已删除的数据
  if (is_deleted) {
    query = query.not('deleted_at', 'is', null);
  } else {
    query = query.is('deleted_at', null);
  }

  // 全局搜索关键词
  if (keyword) {
    query = query.filter('matches_keyword', 'eq', keyword);
  }

  // 是否有照片
  if (has_photo === true) {
    query = query.not('photo_url', 'is', null);
  } else if (has_photo === false) {
    query = query.is('photo_url', null);
  }

  // 添加查询条件 (复制自 queryPersons)
  if (name) query = query.ilike('name', `%${name}%`);
  if (gender) {
    if (Array.isArray(gender)) query = query.in('gender', gender);
    else query = query.eq('gender', gender);
  }
  if (ethnicity) {
    if (Array.isArray(ethnicity)) query = query.in('ethnicity', ethnicity);
    else query = query.eq('ethnicity', ethnicity);
  }
  if (birth_date_start) query = query.gte('birth_date', birth_date_start);
  if (birth_date_end) query = query.lte('birth_date', birth_date_end);
  if (id_card) query = query.ilike('id_card', `%${id_card}%`);
  if (mobile_phone) query = query.ilike('mobile_phone', `%${mobile_phone}%`);
  if (company_name) {
    if (Array.isArray(company_name)) query = query.in('company_name', company_name);
    else query = query.eq('company_name', company_name);
  }
  if (department) {
    if (Array.isArray(department)) query = query.in('department', department);
    else query = query.ilike('department', `%${department}%`);
  }
  if (current_position) query = query.ilike('current_position', `%${current_position}%`);
  if (current_level) {
    if (Array.isArray(current_level)) query = query.in('current_level', current_level);
    else query = query.eq('current_level', current_level);
  }
  if (level_min) query = query.gte('current_level', level_min);
  if (level_max) query = query.lte('current_level', level_max);
  if (identity_type) {
    if (Array.isArray(identity_type)) query = query.in('identity_type', identity_type);
    else query = query.eq('identity_type', identity_type);
  }
  if (political_status) {
    if (Array.isArray(political_status)) query = query.in('political_status', political_status);
    else query = query.eq('political_status', political_status);
  }
  if (person_status) {
    if (Array.isArray(person_status)) query = query.in('person_status', person_status);
    else query = query.eq('person_status', person_status);
  }
  if (recruitment_method) {
    if (Array.isArray(recruitment_method)) query = query.in('recruitment_method', recruitment_method);
    else query = query.eq('recruitment_method', recruitment_method);
  }
  if (group_join_date_start) query = query.gte('group_join_date', group_join_date_start);
  if (group_join_date_end) query = query.lte('group_join_date', group_join_date_end);
  if (work_start_date_start) query = query.gte('work_start_date', work_start_date_start);
  if (work_start_date_end) query = query.lte('work_start_date', work_start_date_end);
  if (party_join_date_start) query = query.gte('party_join_date', party_join_date_start);
  if (party_join_date_end) query = query.lte('party_join_date', party_join_date_end);

  if (native_place) query = query.ilike('native_place', `%${native_place}%`);
  if (household_address) query = query.ilike('household_address', `%${household_address}%`);
  if (residence_address) query = query.ilike('residence_address', `%${residence_address}%`);
  if (emergency_contact) query = query.ilike('emergency_contact', `%${emergency_contact}%`);
  if (age_min) {
    const minBirth = new Date();
    minBirth.setFullYear(minBirth.getFullYear() - age_min - 1);
    query = query.lte('birth_date', minBirth.toISOString().split('T')[0]);
  }
  if (age_max) {
    const maxBirth = new Date();
    maxBirth.setFullYear(maxBirth.getFullYear() - age_max);
    query = query.gte('birth_date', maxBirth.toISOString().split('T')[0]);
  }
  if (work_years_min) {
    const minWorkDate = new Date();
    minWorkDate.setFullYear(minWorkDate.getFullYear() - work_years_min);
    query = query.lte('work_start_date', minWorkDate.toISOString().split('T')[0]);
  }
  if (work_years_max) {
    const maxWorkDate = new Date();
    maxWorkDate.setFullYear(maxWorkDate.getFullYear() - work_years_max - 1);
    query = query.gte('work_start_date', maxWorkDate.toISOString().split('T')[0]);
  }
  
  // 子表筛选（职称、资格证、任职职级）
  if (title_level) query = query.filter('professional_title.title_level', 'eq', title_level);
  if (title_name) query = query.filter('professional_title.title_name', 'ilike', `%${title_name}%`);
  if (title_major) query = query.filter('professional_title.major', 'ilike', `%${title_major}%`);
  if (qualification_name) query = query.filter('registration_qualification.qualification_name', 'ilike', `%${qualification_name}%`);
  if (qualification_major) query = query.filter('registration_qualification.major', 'ilike', `%${qualification_major}%`);
  if (cert_category) query = query.filter('registration_qualification.cert_category', 'eq', cert_category);
  if (cert_name) query = query.filter('registration_qualification.cert_name', 'eq', cert_name);

  if (completeness_min !== undefined) query = query.gte('completeness_score', completeness_min);
  if (completeness_max !== undefined) query = query.lte('completeness_score', completeness_max);

  const { data, error } = await query;

  if (error) {
    throw new Error(`获取人员 ID 失败: ${error.message}`);
  }

  return (data || []).map(p => p.id);
}

// 获取所有已删除的人员 ID（用于全选）
export async function getAllDeletedPersonIds(): Promise<string[]> {
  const { data, error } = await supabase
    .from('person')
    .select('id')
    .not('deleted_at', 'is', null);

  if (error) {
    throw new Error(`获取已删除人员 ID 失败: ${error.message}`);
  }

  return (data || []).map(p => p.id);
}


/**
 * 人员管理API
 */

// 查询人员列表（支持分页和多条件查询）
export async function queryPersons(params: PersonQueryParams): Promise<PaginatedResult<Person>> {
  const {
    keyword,
    name,
    gender,
    ethnicity,
    birth_date_start,
    birth_date_end,
    id_card,
    mobile_phone,
    company_name,
    department,
    current_position,
    current_level,
    level_min,
    level_max,
    identity_type,
    political_status,
    person_status,
    recruitment_method,
    group_join_date_start,
    group_join_date_end,
    work_start_date_start,
    work_start_date_end,
    party_join_date_start,
    party_join_date_end,
    full_time_education,
    full_time_degree,
    part_time_education,
    part_time_degree,
    school,
    major,
    native_place,
    household_address,
    residence_address,
    emergency_contact,
    age_min,
    age_max,
    work_years_min,
    work_years_max,
    contract_end_date_start,
    contract_end_date_end,
    dimission_date_start,
    dimission_date_end,
    title_level,
    title_name,
    title_major,
    qualification_name,
    qualification_major,
    cert_category,
    cert_name,
    completeness_min,
    completeness_max,
    ids,
    has_photo,
    sort_field,
    sort_order,
    page = 1,
    page_size = 20,
    is_deleted = false
  } = params;

  const selectStr = (dimission_date_start || dimission_date_end)
    ? '*, parttime_count:parttime(count), dimission_record!inner(dimission_date)'
    : '*, parttime_count:parttime(count)';

  let query;
  if (ids && ids.length > 0) {
    // 使用 RPC 以支持 POST 请求发送大量 ID，避免 414 错误
    query = supabase.rpc('get_persons_by_ids', { p_ids: ids }, { count: 'exact' }).select(selectStr);
  } else {
    query = supabase.from('person').select(selectStr, { count: 'exact' });
  }

  // 默认过滤掉已删除的数据
  if (is_deleted) {
    query = query.not('deleted_at', 'is', null);
  } else {
    query = query.is('deleted_at', null);
  }

  // 全局搜索关键词
  if (keyword) {
    // 使用计算列进行过滤，避免大量 ID 导致的 414 Request URI Too Long 错误
    query = query.filter('matches_keyword', 'eq', keyword);
  }

  // 是否有照片
  if (has_photo === true) {
    query = query.not('photo_url', 'is', null);
  } else if (has_photo === false) {
    query = query.is('photo_url', null);
  }

  // 添加查询条件
  if (name) {
    query = query.ilike('name', `%${name}%`);
  }
  if (gender) {
    if (Array.isArray(gender)) {
      query = query.in('gender', gender);
    } else {
      query = query.eq('gender', gender);
    }
  }
  if (ethnicity) {
    if (Array.isArray(ethnicity)) {
      query = query.in('ethnicity', ethnicity);
    } else {
      query = query.eq('ethnicity', ethnicity);
    }
  }
  if (birth_date_start) {
    query = query.gte('birth_date', birth_date_start);
  }
  if (birth_date_end) {
    query = query.lte('birth_date', birth_date_end);
  }
  if (id_card) {
    query = query.ilike('id_card', `%${id_card}%`);
  }
  if (mobile_phone) {
    query = query.ilike('mobile_phone', `%${mobile_phone}%`);
  }
  if (company_name) {
    if (Array.isArray(company_name)) {
      query = query.in('company_name', company_name);
    } else {
      query = query.eq('company_name', company_name);
    }
  }
  if (department) {
    if (Array.isArray(department)) {
      query = query.in('department', department);
    } else {
      query = query.ilike('department', `%${department}%`);
    }
  }
  if (current_position) {
    query = query.ilike('current_position', `%${current_position}%`);
  }
  if (current_level) {
    if (Array.isArray(current_level)) {
      query = query.in('current_level', current_level);
    } else {
      query = query.eq('current_level', current_level);
    }
  }
  if (level_min) {
    query = query.gte('current_level', level_min);
  }
  if (level_max) {
    query = query.lte('current_level', level_max);
  }
  if (identity_type) {
    if (Array.isArray(identity_type)) {
      query = query.in('identity_type', identity_type);
    } else {
      query = query.eq('identity_type', identity_type);
    }
  }
  if (political_status) {
    if (Array.isArray(political_status)) {
      query = query.in('political_status', political_status);
    } else {
      query = query.eq('political_status', political_status);
    }
  }
  if (person_status) {
    if (Array.isArray(person_status)) {
      query = query.in('person_status', person_status);
    } else {
      query = query.eq('person_status', person_status);
    }
  }
  if (recruitment_method) {
    if (Array.isArray(recruitment_method)) {
      query = query.in('recruitment_method', recruitment_method);
    } else {
      query = query.eq('recruitment_method', recruitment_method);
    }
  }
  if (title_level) {
    if (Array.isArray(title_level)) {
      query = query.in('title_level', title_level);
    } else {
      query = query.eq('title_level', title_level);
    }
  }
  if (group_join_date_start) {
    query = query.gte('group_join_date', group_join_date_start);
  }
  if (group_join_date_end) {
    query = query.lte('group_join_date', group_join_date_end);
  }
  if (work_start_date_start) {
    query = query.gte('work_start_date', work_start_date_start);
  }
  if (dimission_date_start) {
    query = query.gte('dimission_record.dimission_date', dimission_date_start);
  }
  if (dimission_date_end) {
    query = query.lte('dimission_record.dimission_date', dimission_date_end);
  }

  if (work_start_date_end) {
    query = query.lte('work_start_date', work_start_date_end);
  }
  if (party_join_date_start) {
    query = query.gte('party_join_date', party_join_date_start);
  }
  if (party_join_date_end) {
    query = query.lte('party_join_date', party_join_date_end);
  }
  if (school || major) {
    let eduQuery = supabase.from('education').select('person_id');
    if (school) eduQuery = eduQuery.ilike('school', `%${school}%`);
    if (major) eduQuery = eduQuery.ilike('major', `%${major}%`);
    
    const { data: eduPersonIds } = await eduQuery;
    const ids = (eduPersonIds || []).map(p => p.person_id);
    if (ids.length === 0) {
      query = query.in('id', ['00000000-0000-0000-0000-000000000000']);
    } else {
      query = query.in('id', ids);
    }
  }
  if (native_place) {
    query = query.ilike('native_place', `%${native_place}%`);
  }
  if (household_address) {
    query = query.ilike('household_address', `%${household_address}%`);
  }
  if (residence_address) {
    query = query.ilike('residence_address', `%${residence_address}%`);
  }
  if (emergency_contact) {
    query = query.ilike('emergency_contact', `%${emergency_contact}%`);
  }

  // 年龄范围转换（基于 birth_date）
  if (age_min !== undefined && age_min !== null) {
    const date = new Date();
    date.setFullYear(date.getFullYear() - age_min);
    const dateStr = date.toISOString().split('T')[0];
    query = query.lte('birth_date', dateStr);
  }
  if (age_max !== undefined && age_max !== null) {
    const date = new Date();
    date.setFullYear(date.getFullYear() - age_max - 1);
    date.setDate(date.getDate() + 1);
    const dateStr = date.toISOString().split('T')[0];
    query = query.gte('birth_date', dateStr);
  }

  // 工龄范围转换（基于 work_start_date）
  if (work_years_min !== undefined && work_years_min !== null) {
    const date = new Date();
    date.setFullYear(date.getFullYear() - work_years_min);
    const dateStr = date.toISOString().split('T')[0];
    query = query.lte('work_start_date', dateStr);
  }
  if (work_years_max !== undefined && work_years_max !== null) {
    const date = new Date();
    date.setFullYear(date.getFullYear() - work_years_max - 1);
    date.setDate(date.getDate() + 1);
    const dateStr = date.toISOString().split('T')[0];
    query = query.gte('work_start_date', dateStr);
  }

  // 合同到期时间范围
  if (contract_end_date_start || contract_end_date_end) {
    let contractQuery = supabase.from('contract').select('person_id');
    if (contract_end_date_start) contractQuery = contractQuery.gte('end_date', contract_end_date_start);
    if (contract_end_date_end) contractQuery = contractQuery.lte('end_date', contract_end_date_end);
    
    const { data: contractPersonIds } = await contractQuery;
    const ids = (contractPersonIds || []).map(p => p.person_id);
    if (ids.length === 0) {
      query = query.in('id', ['00000000-0000-0000-0000-000000000000']);
    } else {
      query = query.in('id', ids);
    }
  }

  // 完整度筛选
  if (completeness_min !== undefined && completeness_min !== null) {
    query = query.gte('completeness_score', completeness_min);
  }
  if (completeness_max !== undefined && completeness_max !== null) {
    query = query.lte('completeness_score', completeness_max);
  }

  // 职称证书筛选
  if (title_level || title_name || title_major) {
    let titleQuery = supabase.from('certificate_qualification').select('person_id').eq('category', '职称证书');
    if (title_level && title_level !== 'all') {
      titleQuery = titleQuery.eq('level', title_level);
    }
    if (title_name) {
      titleQuery = titleQuery.ilike('name', `%${title_name}%`);
    }
    if (title_major) {
      titleQuery = titleQuery.ilike('major', `%${title_major}%`);
    }
    
    const { data: titlePersonIds } = await titleQuery;
    const ids = (titlePersonIds || []).map(p => p.person_id);
    if (ids.length === 0) {
      query = query.in('id', ['00000000-0000-0000-0000-000000000000']);
    } else {
      query = query.in('id', ids);
    }
  }

  // 注册/执业资格筛选
  if (qualification_name || qualification_major) {
    let qualQuery = supabase.from('certificate_qualification').select('person_id').eq('category', '注册/执业资格');
    if (qualification_name) {
      qualQuery = qualQuery.ilike('name', `%${qualification_name}%`);
    }
    if (qualification_major) {
      qualQuery = qualQuery.ilike('major', `%${qualification_major}%`);
    }
    
    const { data: qualPersonIds } = await qualQuery;
    const ids = (qualPersonIds || []).map(p => p.person_id);
    if (ids.length === 0) {
      query = query.in('id', ['00000000-0000-0000-0000-000000000000']);
    } else {
      query = query.in('id', ids);
    }
  }

  // 证书分类/名称筛选 (字典关联)
  if (cert_category || cert_name) {
    let certQuery = supabase.from('certificate_qualification').select('person_id');
    if (cert_category) {
      if (Array.isArray(cert_category)) {
        const categories = cert_category.filter(c => c !== 'all');
        if (categories.length > 0) {
          certQuery = certQuery.in('category', categories);
        }
      } else if (cert_category !== 'all') {
        certQuery = certQuery.eq('category', cert_category);
      }
    }
    if (cert_name) {
      if (Array.isArray(cert_name)) {
        const names = cert_name.filter(n => n !== 'all');
        if (names.length > 0) {
          certQuery = certQuery.in('name', names);
        }
      } else if (cert_name !== 'all') {
        certQuery = certQuery.eq('name', cert_name);
      }
    }
    
    const { data: certPersonIds } = await certQuery;
    const ids = (certPersonIds || []).map(p => p.person_id);
    if (ids.length === 0) {
      query = query.in('id', ['00000000-0000-0000-0000-000000000000']);
    } else {
      query = query.in('id', ids);
    }
  }

  // 分页
  const from = (page - 1) * page_size;
  const to = from + page_size - 1;

  // 排序处理
  let finalSortField = sort_field || 'created_at';
  let finalSortOrder = sort_order || 'desc';

  // 映射前端字段到数据库字段
  if (finalSortField === 'completeness') {
    finalSortField = 'completeness_score';
  }

  const { data, error, count } = await query
    .order(finalSortField, { ascending: finalSortOrder === 'asc' })
    .range(from, to);

  if (error) {
    throw new Error(`查询人员列表失败: ${error.message}`);
  }

  // 批量获取这些人的最新证书信息
  const personIds = ((data || []) as any[]).map(p => p.id);
  let certificateMap: Record<string, any> = {};
  
  if (personIds.length > 0) {
    const { data: certs } = await supabase
      .from('certificate_qualification')
      .select('person_id, category, name, obtain_date')
      .in('person_id', personIds)
      .order('obtain_date', { ascending: false });
    
    if (certs) {
      certs.forEach(c => {
        if (!certificateMap[c.person_id]) {
          certificateMap[c.person_id] = {
            cert_category: c.category,
            cert_name: c.name
          };
        }
      });
    }
  }

  return {
    data: (data || []).map((p: any) => ({
      ...p,
      parttime_count: p.parttime_count?.[0]?.count || 0,
      cert_category: certificateMap[p.id]?.cert_category || null,
      cert_name: certificateMap[p.id]?.cert_name || null
    })),
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size)
  };
}

// 根据ID获取人员详情
export async function getPersonById(id: string): Promise<Person | null> {
  if (!isValidUUID(id)) return null;
  const { data, error } = await supabase
    .from('person')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`获取人员详情失败: ${error.message}`);
  }

  return data;
}

// 创建人员
export async function createPerson(person: Omit<Person, 'id' | 'created_at' | 'updated_at'>): Promise<Person> {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData?.session?.user?.id;

  const { data, error } = await supabase
    .from('person')
    .insert(person)
    .select()
    .single();

  if (error) {
    throw new Error(`创建人员失败: ${error.message}`);
  }

  // 记录操作日志
  await recordOperation({
    userId,
    type: '新增',
    object: `人员档案: ${data.name}`,
    detail: `新增人员档案: ${data.name} (${data.id_card})`,
    personId: data.id
  });

  return data;
}

// 更新人员
import { personFieldMapping } from '@/utils/personFieldMapping';

export async function updatePerson(id: string, person: Partial<Person>, userId?: string): Promise<Person> {
  // 先获取旧数据用于对比
  const { data: oldData } = await supabase
    .from('person')
    .select('*')
    .eq('id', id)
    .single();

  const { data, error } = await supabase
    .from('person')
    .update({ ...person, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新人员失败: ${error.message}`);
  }

  // 记录操作日志
  if (userId && oldData) {
    const changes: { field: string; old: any; new: any }[] = [];
    
    Object.keys(person).forEach(key => {
      // 过滤掉不需要对比的字段
      if (['updated_at', 'created_at', 'id'].includes(key)) return;
      
      const oldValue = oldData[key as keyof Person];
      const newValue = person[key as keyof Person];
      
      // 简单的值对比，排除 null/undefined/空字符串 的差异（如果语义相同）
      const normalize = (val: any) => (val === null || val === undefined || val === '') ? null : val;
      
      if (normalize(oldValue) !== normalize(newValue)) {
        changes.push({
          field: personFieldMapping[key] || key,
          old: oldValue,
          new: newValue
        });
      }
    });

    if (changes.length > 0) {
      await recordOperation({
        userId,
        type: '修改',
        object: `人员档案: ${data.name}`,
        detail: JSON.stringify({
          summary: `基本信息更新: ${data.name}`,
          changes: changes
        }),
        personId: data.id
      });
    }
  }

  return data;
}

// 根据身份证号获取人员（包括逻辑删除的人员）
export async function getPersonByIdCard(idCard: string, includeDeleted = true): Promise<Person | null> {
  let query = supabase
    .from('person')
    .select('*')
    .eq('id_card', idCard.trim());
  
  if (!includeDeleted) {
    query = query.is('deleted_at', null);
  }
  
  const { data, error } = await query.maybeSingle();

  if (error) {
    throw new Error(`获取人员失败: ${error.message}`);
  }

  return data;
}

// 上传人员照片
export async function uploadPersonPhoto(file: File, fileName: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from('photos')
    .upload(fileName, file, {
      upsert: true,
      contentType: file.type
    });

  if (error) {
    throw new Error(`上传照片失败: ${error.message}`);
  }

  const { data: { publicUrl } } = supabase.storage
    .from('photos')
    .getPublicUrl(data.path);

  return publicUrl;
}


// 删除人员（逻辑删除）
export async function deletePerson(id: string, userId?: string): Promise<void> {
  // 先获取人员信息用于日志
  const { data: person } = await supabase
    .from('person')
    .select('name, id_card')
    .eq('id', id)
    .single();

  const { error } = await supabase
    .from('person')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    throw new Error(`删除人员失败: ${error.message}`);
  }

  // 记录操作日志
  if (userId && person) {
    await recordOperation({
      userId,
      type: '删除',
      object: `人员档案: ${person.name}`,
      detail: `人员档案移至回收站: ${person.name} (${person.id_card})`,
      personId: id
    });
  }
}

/**
 * 全部数据删除 API
 */
export async function deleteAllPersonnelData(profile: Profile): Promise<void> {
  // 1. 调用 Postgres 函数执行数据库删除
  const { error: rpcError } = await supabase.rpc('delete_all_personnel_data');
  if (rpcError) {
    throw new Error(`执行数据库全量删除失败: ${rpcError.message}`);
  }

  // 2. 记录操作日志
  await supabase.from('operation_log').insert({
    operator_id: profile.id,
    operator_name: profile.full_name,
    operation_type: '删除',
    operation_object: '全量人员数据',
    operation_detail: '执行了「全部数据删除」操作，清空了系统中所有人员档案、相关子表、照片、回收站、薪酬发放记录及退休预警。',
    operation_time: new Date().toISOString()
  });

  // 3. 清理照片存储
  const { data: fileList, error: listError } = await supabase.storage
    .from('photos')
    .list('', { limit: 1000 });
  
  if (listError) {
    console.error('获取照片列表失败:', listError.message);
  } else if (fileList && fileList.length > 0) {
    const filesToRemove = fileList.map(f => f.name);
    const { error: removeError } = await supabase.storage
      .from('photos')
      .remove(filesToRemove);
    
    if (removeError) {
      console.error('删除照片失败:', removeError.message);
    }
  }
}


// 恢复已删除的人员
export async function restorePerson(id: string): Promise<void> {
  const { error } = await supabase
    .from('person')
    .update({ deleted_at: null })
    .eq('id', id);

  if (error) {
    throw new Error(`恢复人员失败: ${error.message}`);
  }
}

// 永久删除人员（物理删除）
export async function permanentlyDeletePerson(id: string): Promise<void> {
  const { error } = await supabase
    .from('person')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`永久删除人员失败: ${error.message}`);
  }
}

// 批量删除人员（逻辑删除）
export async function batchDeletePersons(ids: string[], userId?: string): Promise<void> {
  const CHUNK_SIZE = 100;
  
  // 1. 先分批获取人员信息用于日志
  let allPersons: { id: string, name: string, id_card: string }[] = [];
  if (userId) {
    for (let i = 0; i < ids.length; i += CHUNK_SIZE) {
      const chunk = ids.slice(i, i + CHUNK_SIZE);
      const { data } = await supabase
        .from('person')
        .select('id, name, id_card')
        .in('id', chunk);
      if (data) allPersons = [...allPersons, ...data];
    }
  }

  // 2. 分批更新状态
  for (let i = 0; i < ids.length; i += CHUNK_SIZE) {
    const chunk = ids.slice(i, i + CHUNK_SIZE);
    const { error } = await supabase
      .from('person')
      .update({ deleted_at: new Date().toISOString() })
      .in('id', chunk);

    if (error) {
      throw new Error(`批量删除人员失败 (分批 ${i/CHUNK_SIZE + 1}): ${error.message}`);
    }
  }

  // 3. 记录操作日志
  if (userId && allPersons.length > 0) {
    for (const person of allPersons) {
      await recordOperation({
        userId,
        type: '删除',
        object: `人员档案: ${person.name}`,
        detail: `人员档案移至回收站 (批量操作): ${person.name} (${person.id_card})`,
        personId: person.id
      });
    }
  }
}

// 批量恢复人员
export async function batchRestorePersons(ids: string[]): Promise<void> {
  const CHUNK_SIZE = 100;
  for (let i = 0; i < ids.length; i += CHUNK_SIZE) {
    const chunk = ids.slice(i, i + CHUNK_SIZE);
    const { error } = await supabase
      .from('person')
      .update({ deleted_at: null })
      .in('id', chunk);

    if (error) {
      throw new Error(`批量恢复人员失败 (分批 ${i/CHUNK_SIZE + 1}): ${error.message}`);
    }
  }
}

// 批量永久删除人员
export async function batchPermanentlyDeletePersons(ids: string[]): Promise<void> {
  const CHUNK_SIZE = 100;
  for (let i = 0; i < ids.length; i += CHUNK_SIZE) {
    const chunk = ids.slice(i, i + CHUNK_SIZE);
    const { error } = await supabase
      .from('person')
      .delete()
      .in('id', chunk);

    if (error) {
      throw new Error(`批量永久删除人员失败 (分批 ${i/CHUNK_SIZE + 1}): ${error.message}`);
    }
  }
}

// 批量更新人员字段
export async function batchUpdatePersons(ids: string[], updates: Partial<Person>): Promise<void> {
  const CHUNK_SIZE = 100;
  for (let i = 0; i < ids.length; i += CHUNK_SIZE) {
    const chunk = ids.slice(i, i + CHUNK_SIZE);
    const { error } = await supabase
      .from('person')
      .update(updates)
      .in('id', chunk);

    if (error) {
      throw new Error(`批量更新人员失败 (分批 ${i/CHUNK_SIZE + 1}): ${error.message}`);
    }
  }
}

/**

/**
 * 批量导入人员
 * @param persons 人员数据数组
 * @param mode 'append' | 'update' | 'overwrite'
 */
export async function bulkImportPersons(
  persons: Partial<Person>[],
  mode: 'append' | 'update' | 'overwrite',
  onProgress?: (current: number, total: number, message: string) => void
): Promise<{ success: number; failed: number; errors: string[] }> {
  let success = 0;
  let failed = 0;
  const errors: string[] = [];

  // 分批处理，每批 50 条
  const BATCH_SIZE = 50;
  for (let i = 0; i < persons.length; i += BATCH_SIZE) {
    const batch = persons.slice(i, i + BATCH_SIZE);
    const batchIndex = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(persons.length / BATCH_SIZE);
    onProgress?.(i, persons.length, `正在处理基本信息：第 ${batchIndex} / ${totalBatches} 批次...`);
    
    // 1. 批量查询该批次的身份证号
    const idCards = batch.map(p => p.id_card).filter(Boolean) as string[];
    const { data: existingList, error: checkError } = await supabase
      .from('person')
      .select('id, id_card, deleted_at')
      .in('id_card', idCards);

    if (checkError) {
      failed += batch.length;
      errors.push(`批量查询失败: ${checkError.message}`);
      continue;
    }

    const existingMap = new Map(existingList.map(e => [e.id_card, e]));

    // 2. 将批次内记录分类处理
    const toInsert: any[] = [];
    const toUpdate: { id: string; data: any }[] = [];

    for (const personData of batch) {
      try {
        if (!personData.id_card) throw new Error('缺失身份证号');
        
        const sanitizedData = sanitizeObject(personData);
        const existing = existingMap.get(personData.id_card);

        if (existing) {
          // 逻辑同前：如果是已删除的，强制更新并恢复
          if (existing.deleted_at) {
            toUpdate.push({ 
              id: existing.id, 
              data: { ...sanitizedData, deleted_at: null, updated_at: new Date().toISOString() } 
            });
            continue;
          }

          if (mode === 'append') {
            success++;
            continue;
          }
          
          toUpdate.push({ 
            id: existing.id, 
            data: { ...sanitizedData, updated_at: new Date().toISOString() } 
          });

          // 如果是覆盖模式且非批量删除，可能需要删除分表，但这部分仍需串行或单独批处理
          if (mode === 'overwrite') {
            const subTables = [
              'education', 'work_experience', 'annual_assessment', 'professional_title',
              'registration_qualification', 'vocational_qualification', 'passport',
              'reward_punishment', 'family_member', 'parttime', 'contract', 'position_change',
              'entry_record', 'dimission_record', 'secondment_record', 'salary_adjust',
              'probation_evaluation', 'retirement_confirm'
            ];
            for (const table of subTables) {
              await supabase.from(table).delete().eq('person_id', existing.id);
            }
          }
        } else {
          // 新增
          toInsert.push({
            ...sanitizedData,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });
        }
      } catch (err) {
        failed++;
        errors.push(`身份证号 ${personData.id_card || '未知'}: ${(err as Error).message}`);
      }
    }

    // 3. 执行批量操作
    if (toInsert.length > 0) {
      const { error: insErr } = await supabase.from('person').insert(toInsert);
      if (insErr) {
        failed += toInsert.length;
        errors.push(`批量插入失败: ${insErr.message}`);
      } else {
        success += toInsert.length;
      }
    }

    // Supabase 的 update 不支持多行不同内容的更新，因此这里仍需串行，但已经少了很多查询请求
    for (const item of toUpdate) {
      const { error: upErr } = await supabase.from('person').update(item.data).eq('id', item.id);
      if (upErr) {
        failed++;
        errors.push(`更新失败(ID:${item.id}): ${upErr.message}`);
      } else {
        success++;
      }
    }
  }

  return { success, failed, errors };
}

/**
 * 根据身份证号列表批量查询人员
 * @param idCards 身份证号数组
 */
export async function getPersonsByIdCards(idCards: string[]): Promise<Person[]> {
  if (idCards.length === 0) return [];
  
  // 分批查询，避免 URL 过长或数据库限制 (每批 200 个)
  const chunkSize = 200;
  const chunks = [];
  for (let i = 0; i < idCards.length; i += chunkSize) {
    chunks.push(idCards.slice(i, i + chunkSize));
  }
  
  const results = await Promise.all(chunks.map(async (chunk) => {
    const { data, error } = await supabase
      .from('person')
      .select('*')
      .in('id_card', chunk);
    
    if (error) throw new Error(`查询人员数据失败: ${error.message}`);
    return data || [];
  }));
  
  return results.flat();
}

/**
 * 根据身份证号列表批量查询子表记录
 * @param tableName 子表名
 * @param idCards 身份证号数组
 */
export async function getSubTableRecordsByIdCards(tableName: string, idCards: string[]): Promise<any[]> {
  if (idCards.length === 0) return [];

  // 分批查询，处理 800+ 身份证号的大规模查询
  const chunkSize = 200;
  const chunks = [];
  for (let i = 0; i < idCards.length; i += chunkSize) {
    chunks.push(idCards.slice(i, i + chunkSize));
  }

  const results = await Promise.all(chunks.map(async (chunk) => {
    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .in('id_card', chunk);
    
    if (error) throw new Error(`查询${tableName}数据失败: ${error.message}`);
    return data || [];
  }));

  return results.flat();
}



/**
 * 批量导入子表数据
 * @param tableName 表名
 * @param data 记录数组 (支持带有 _action 和 _id 的记录)
 */

// 定义各子表的唯一性判断字段
const UNIQUE_FIELDS_MAP: Record<string, string[]> = {
  education: ['person_id', 'education_type', 'school', 'major', 'start_date'],
  work_experience: ['person_id', 'start_date', 'company', 'position'],
  work_sub_experience: ['work_experience_id', 'start_date', 'end_date', 'content'],
  annual_assessment: ['person_id', 'assessment_year'],
  certificate_qualification: ['person_id', 'id_card', 'category', 'level', 'name', 'major', 'obtain_date'],
  passport: ['person_id', 'document_number'],
  reward_punishment: ['person_id', 'rp_date', 'rp_item'],
  family_member: ['person_id', 'relationship', 'member_name'],
  parttime: ['person_id', 'parttime_company', 'parttime_position', 'parttime_date'],
  contract: ['person_id', 'contract_number'],
  position_change: ['person_id', 'change_date', 'to_position'],
  entry_record: ['person_id'],
  dimission_record: ['person_id'],
  secondment_record: ['person_id', 'start_date', 'to_company'],
  salary_adjust: ['person_id', 'effective_date'],
  probation_evaluation: ['person_id', 'probation_start_date'],
  retirement_confirm: ['person_id']
};

// 辅助：判断两个值在业务上是否相同 (主要处理日期和空格)
function isBusinessSame(v1: any, v2: any): boolean {
  if ((v1 === null || v1 === undefined || v1 === '') && (v2 === null || v2 === undefined || v2 === '')) return true;
  if (v1 === null || v1 === undefined || v2 === null || v2 === undefined) return false;
  
  let s1 = String(v1).trim();
  let s2 = String(v2).trim();
  
  if (s1 === s2) return true;
  
  // 处理日期 YYYY-MM-DD
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (dateRegex.test(s1) && dateRegex.test(s2)) {
    return s1.substring(0, 7) === s2.substring(0, 7);
  }
  
  return false;
}


export async function bulkImportSubTable(
  tableName: string,
  data: any[],
  onProgress?: (current: number, total: number, message: string) => void
): Promise<{ success: number; failed: number; errors: string[] }> {
  let success = 0;
  let failed = 0;
  const errors: string[] = [];

  // 分批处理记录，每批 100 条
  const BATCH_SIZE = 100;
  for (let i = 0; i < data.length; i += BATCH_SIZE) {
    const batch = data.slice(i, i + BATCH_SIZE);
    const batchIndex = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(data.length / BATCH_SIZE);
    onProgress?.(i, data.length, `正在处理分表 [${tableName}]：第 ${batchIndex} / ${totalBatches} 批次...`);
    
    // 1. 批量获取批次内身份证号对应的人员 ID
    const idCards = Array.from(new Set(batch.map(item => item.id_card).filter(Boolean)));
    const { data: persons, error: personError } = await supabase
      .from('person')
      .select('id, id_card')
      .in('id_card', idCards);

    if (personError) {
      failed += batch.length;
      errors.push(`批量查询人员失败: ${personError.message}`);
      continue;
    }
    
    const personMap = new Map(persons?.map(p => [p.id_card, p.id]));

    // 2. 获取唯一性字段配置
    const uniqueFields = UNIQUE_FIELDS_MAP[tableName] || [];
    
    // 3. 如果有唯一性字段，批量查询现有记录
    let existingRecords: any[] = [];
    if (uniqueFields.length > 0) {
      const personIds = Array.from(new Set(
        batch.map(item => {
          const personId = personMap.get(item.id_card);
          return personId;
        }).filter(Boolean)
      ));

      if (personIds.length > 0) {
        const { data: existing, error: existingError } = await supabase
          .from(tableName)
          .select('*')
          .in('person_id', personIds);

        if (!existingError && existing) {
          existingRecords = existing;
        }
      }
    }

    // 4. 将记录分类
    const toInsert: any[] = [];
    const updateTasks: { id: string; action: string; rest: any }[] = [];

    for (const item of batch) {
      try {
        const sanitizedItem = sanitizeObject(item);
        const { _action, _id, ...rest } = sanitizedItem;

        if (_action === 'skip') {
          success++;
          continue;
        }

        if (_action === 'update' || _action === 'merge') {
          if (!_id) throw new Error('更新操作缺失记录ID');
          updateTasks.push({ id: _id, action: _action, rest });
          continue;
        }

        if (!rest.id_card) throw new Error('缺失身份证号关联。请确保 Excel 中包含“身份证号”列，且该列的值不为空（系统也会尝试智能识别格式正确的身份证号）。');
        const personId = personMap.get(rest.id_card);
        if (!personId) throw new Error(`未找到身份证号为 ${rest.id_card} 的人员，请先导入该人员的基本信息。`);

        // 5. 检查是否存在重复记录
        const recordToInsert = {
          ...rest,
          person_id: personId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };

        if (uniqueFields.length > 0) {
          // 同时检查数据库中的记录和当前批次中已经准备插入的记录
          const isDuplicate = existingRecords.some(existing => {
            return uniqueFields.every(field => isBusinessSame(existing[field], recordToInsert[field]));
          }) || toInsert.some(existing => {
            return uniqueFields.every(field => isBusinessSame(existing[field], recordToInsert[field]));
          });

          if (isDuplicate) {
            success++;
            continue; // 跳过重复记录
          }
        }

        // 新增
        toInsert.push(recordToInsert);
      } catch (err) {
        failed++;
        errors.push(`数据项 ${(item as any).name || (item as any).id_card || '未知'}: ${(err as Error).message}`);
      }
    }

    // 6. 执行批量新增
    if (toInsert.length > 0) {
      const { error: insErr } = await supabase.from(tableName).insert(toInsert);
      if (insErr) {
        failed += toInsert.length;
        errors.push(`批量新增失败: ${insErr.message}`);
      } else {
        success += toInsert.length;
      }
    }

    // 7. 执行更新/合并任务 (仍需逐条处理以支持合并逻辑)
    for (const task of updateTasks) {
      try {
        let updateData = task.rest;
        if (task.action === 'merge') {
          const { data: existing, error: fetchErr } = await supabase
            .from(tableName).select('*').eq('id', task.id).maybeSingle();
            
          if (fetchErr) throw fetchErr;
          if (existing) {
            updateData = {};
            Object.entries(task.rest).forEach(([k, v]) => {
              if (v !== undefined && v !== null && v !== '' && (existing[k] === null || existing[k] === undefined || existing[k] === '')) {
                updateData[k] = v;
              }
            });
          }
        }
        
        const { error: upErr } = await supabase.from(tableName).update({ ...updateData, updated_at: new Date().toISOString() }).eq('id', task.id);
        if (upErr) throw upErr;
        success++;
      } catch (err) {
        failed++;
        errors.push(`更新失败(ID:${task.id}): ${(err as Error).message}`);
      }
    }
  }

  return { success, failed, errors };
}

/**
 * 删除子表中的重复记录
 * @param tableName 表名
 * @param personId 人员ID
 */
export async function removeDuplicatesFromSubTable(tableName: string, personId: string): Promise<number> {
  const uniqueFields = UNIQUE_FIELDS_MAP[tableName];
  if (!uniqueFields || uniqueFields.length === 0) return 0;

  // 1. 获取该人员的所有记录
  const { data, error } = await supabase
    .from(tableName)
    .select('*')
    .eq('person_id', personId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  if (!data || data.length === 0) return 0;

  // 2. 识别重复记录
  const seen: any[] = [];
  const toDelete: string[] = [];

  data.forEach(item => {
    // 检查是否已经存在业务上相同的记录
    const isDuplicate = seen.some(existing => {
      return uniqueFields.every(field => isBusinessSame(existing[field], item[field]));
    });

    if (isDuplicate) {
      toDelete.push(item.id);
    } else {
      seen.push(item);
    }
  });

  // 3. 执行删除
  if (toDelete.length > 0) {
    const { error: delError } = await supabase
      .from(tableName)
      .delete()
      .in('id', toDelete);
    
    if (delError) throw delError;
  }

  return toDelete.length;
}

/**
 * 教育经历API
 */

export async function getEducationsByPersonId(personId: string): Promise<Education[]> {
  if (!isValidUUID(personId)) return [];
  const { data, error } = await supabase
    .from('education')
    .select('*')
    .eq('person_id', personId)
    .order('start_date', { ascending: false });

  if (error) {
    throw new Error(`获取教育经历失败: ${error.message}`);
  }

  return data || [];
}

export async function createEducation(education: Omit<Education, 'id' | 'created_at' | 'updated_at'>): Promise<Education> {
  const { data, error } = await supabase
    .from('education')
    .insert(sanitizeObject(education))
    .select()
    .single();

  if (error) {
    throw new Error(`创建教育经历失败: ${error.message}`);
  }

  return data;
}

export async function updateEducation(id: string, education: Partial<Education>): Promise<Education> {
  const { data, error } = await supabase
    .from('education')
    .update(sanitizeObject(education))
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新教育经历失败: ${error.message}`);
  }

  return data;
}

export async function deleteEducation(id: string): Promise<void> {
  const { error } = await supabase
    .from('education')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除教育经历失败: ${error.message}`);
  }
}

/**
 * 工作经历API
 */

export async function getWorkExperiencesByPersonId(personId: string): Promise<WorkExperience[]> {
  if (!isValidUUID(personId)) return [];
  const { data, error } = await supabase
    .from('work_experience')
    .select('*')
    .eq('person_id', personId)
    .order('start_date', { ascending: false });

  if (error) {
    throw new Error(`获取工作经历失败: ${error.message}`);
  }

  return data || [];
}

export async function createWorkExperience(workExp: Omit<WorkExperience, 'id' | 'created_at' | 'updated_at'>): Promise<WorkExperience> {
  const { data, error } = await supabase
    .from('work_experience')
    .insert(sanitizeObject(workExp))
    .select()
    .single();

  if (error) {
    throw new Error(`创建工作经历失败: ${error.message}`);
  }

  return data;
}

export async function updateWorkExperience(id: string, workExp: Partial<WorkExperience>): Promise<WorkExperience> {
  const { data, error } = await supabase
    .from('work_experience')
    .update(sanitizeObject(workExp))
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新工作经历失败: ${error.message}`);
  }

  return data;
}

export async function deleteWorkExperience(id: string): Promise<void> {
  const { error } = await supabase
    .from('work_experience')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除工作经历失败: ${error.message}`);
  }
}

/**
 * 工作子经历API
 */

export async function getWorkSubExperiencesByWorkId(workExpId: string): Promise<WorkSubExperience[]> {
  const { data, error } = await supabase
    .from('work_sub_experience')
    .select('*')
    .eq('work_experience_id', workExpId)
    .order('start_date', { ascending: true });

  if (error) {
    throw new Error(`获取工作子经历失败: ${error.message}`);
  }

  return data || [];
}

export async function getWorkSubExperiencesByPersonId(personId: string): Promise<WorkSubExperience[]> {
  if (!isValidUUID(personId)) return [];
  const { data, error } = await supabase
    .from('work_sub_experience')
    .select('*')
    .eq('person_id', personId)
    .order('start_date', { ascending: true });

  if (error) {
    throw new Error(`获取工作子经历失败: ${error.message}`);
  }

  return data || [];
}

export async function createWorkSubExperience(subExp: Omit<WorkSubExperience, 'id' | 'created_at' | 'updated_at'>): Promise<WorkSubExperience> {
  const { data, error } = await supabase
    .from('work_sub_experience')
    .insert(sanitizeObject(subExp))
    .select()
    .single();

  if (error) {
    throw new Error(`创建工作子经历失败: ${error.message}`);
  }

  return data;
}

export async function updateWorkSubExperience(id: string, subExp: Partial<WorkSubExperience>): Promise<WorkSubExperience> {
  const { data, error } = await supabase
    .from('work_sub_experience')
    .update(sanitizeObject(subExp))
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新工作子经历失败: ${error.message}`);
  }

  return data;
}

export async function deleteWorkSubExperience(id: string): Promise<void> {
  const { error } = await supabase
    .from('work_sub_experience')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除工作子经历失败: ${error.message}`);
  }
}

/**
 * 年度考核API
 */

export async function getAnnualAssessmentsByPersonId(personId: string): Promise<AnnualAssessment[]> {
  if (!isValidUUID(personId)) return [];
  const { data, error } = await supabase
    .from('annual_assessment')
    .select('*')
    .eq('person_id', personId)
    .order('assessment_year', { ascending: false });

  if (error) {
    throw new Error(`获取年度考核失败: ${error.message}`);
  }

  return data || [];
}

export async function createAnnualAssessment(assessment: Omit<AnnualAssessment, 'id' | 'created_at' | 'updated_at'>): Promise<AnnualAssessment> {
  const { data, error } = await supabase
    .from('annual_assessment')
    .insert(sanitizeObject(assessment))
    .select()
    .single();

  if (error) {
    throw new Error(`创建年度考核失败: ${error.message}`);
  }

  return data;
}

export async function updateAnnualAssessment(id: string, assessment: Partial<AnnualAssessment>): Promise<AnnualAssessment> {
  const { data, error } = await supabase
    .from('annual_assessment')
    .update(sanitizeObject(assessment))
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新年度考核失败: ${error.message}`);
  }

  return data;
}

export async function deleteAnnualAssessment(id: string): Promise<void> {
  const { error } = await supabase
    .from('annual_assessment')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除年度考核失败: ${error.message}`);
  }
}


/**
 * 会议档案管理API
 */

// 查询会议档案列表
export async function queryMeetings(params: MeetingQueryParams): Promise<PaginatedResult<MeetingArchive>> {
  const {
    archive_number,
    title,
    issue_type,
    meeting_name,
    date_start,
    date_end,
    company_name,
    department,
    status,
    page = 1,
    page_size = 20
  } = params;

  let query = supabase
    .from('meeting_archive')
    .select('*', { count: 'exact' });

  if (archive_number) query = query.ilike('archive_number', `%${archive_number}%`);
  if (title) query = query.ilike('title', `%${title}%`);
  if (issue_type && issue_type !== 'all') query = query.eq('issue_type', issue_type);
  if (meeting_name) query = query.ilike('meeting_name', `%${meeting_name}%`);
  if (date_start) query = query.gte('meeting_date', date_start);
  if (date_end) query = query.lte('meeting_date', date_end);
  if (company_name) query = query.eq('company_name', company_name);
  if (department) query = query.ilike('department', `%${department}%`);
  if (status && status !== 'all') query = query.eq('status', status);

  const from = (page - 1) * page_size;
  const to = from + page_size - 1;

  const { data, error, count } = await query
    .order('meeting_date', { ascending: false })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) throw new Error(`查询会议档案失败: ${error.message}`);

  return {
    data: data || [],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size)
  };
}

// 获取会议档案详情
export async function getMeetingById(id: string): Promise<MeetingArchive | null> {
  const { data, error } = await supabase
    .from('meeting_archive')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(`获取会议详情失败: ${error.message}`);
  return data;
}

// 创建会议档案
export async function createMeeting(meeting: Omit<MeetingArchive, 'id' | 'archive_number' | 'created_at' | 'updated_at'>): Promise<MeetingArchive> {
  const { data, error } = await supabase
    .from('meeting_archive')
    .insert(sanitizeObject(meeting))
    .select()
    .single();

  if (error) throw new Error(`创建会议档案失败: ${error.message}`);
  return data;
}

// 更新会议档案
export async function updateMeeting(id: string, meeting: Partial<MeetingArchive>): Promise<MeetingArchive> {
  const { data, error } = await supabase
    .from('meeting_archive')
    .update(sanitizeObject(meeting))
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(`更新会议档案失败: ${error.message}`);
  return data;
}

// 删除会议档案
export async function deleteMeeting(id: string): Promise<void> {
  const { error } = await supabase
    .from('meeting_archive')
    .delete()
    .eq('id', id);

  if (error) throw new Error(`删除会议档案失败: ${error.message}`);
}

// 获取会议资料
export async function getMeetingMaterials(archiveId: string): Promise<MeetingMaterial[]> {
  const { data, error } = await supabase
    .from('meeting_material')
    .select('*')
    .eq('archive_id', archiveId)
    .order('phase')
    .order('created_at');

  if (error) throw new Error(`获取会议资料失败: ${error.message}`);
  return data || [];
}

// 上传会议资料
export async function uploadMeetingMaterial(material: Omit<MeetingMaterial, 'id' | 'created_at'>): Promise<MeetingMaterial> {
  const { data, error } = await supabase
    .from('meeting_material')
    .insert(material)
    .select()
    .single();

  if (error) throw new Error(`上传资料失败: ${error.message}`);
  return data;
}

// 删除会议资料
export async function deleteMeetingMaterial(id: string): Promise<void> {
  const { error } = await supabase
    .from('meeting_material')
    .delete()
    .eq('id', id);

  if (error) throw new Error(`删除资料失败: ${error.message}`);
}

// 获取执行记录
export async function getMeetingExecutions(archiveId: string): Promise<MeetingExecution[]> {
  const { data, error } = await supabase
    .from('meeting_execution')
    .select('*')
    .eq('archive_id', archiveId)
    .order('execution_date', { ascending: false });

  if (error) throw new Error(`获取执行记录失败: ${error.message}`);
  return data || [];
}

// 创建执行记录
export async function createMeetingExecution(execution: Omit<MeetingExecution, 'id' | 'created_at' | 'updated_at'>): Promise<MeetingExecution> {
  const { data, error } = await supabase
    .from('meeting_execution')
    .insert(execution)
    .select()
    .single();

  if (error) throw new Error(`创建执行记录失败: ${error.message}`);
  return data;
}

// 更新执行记录
export async function updateMeetingExecution(id: string, execution: Partial<MeetingExecution>): Promise<MeetingExecution> {
  const { data, error } = await supabase
    .from('meeting_execution')
    .update(execution)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(`更新执行记录失败: ${error.message}`);
  return data;
}

// 删除执行记录
export async function deleteMeetingExecution(id: string): Promise<void> {
  const { error } = await supabase
    .from('meeting_execution')
    .delete()
    .eq('id', id);

  if (error) throw new Error(`删除执行记录失败: ${error.message}`);
}


// 上传会议文件（通用）
export async function uploadMeetingFile(file: File, path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from('meeting-files')
    .upload(path, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: file.type || 'application/octet-stream'
    });

  if (error) {
    console.error('Meeting file upload error:', error);
    throw new Error(`文件上传失败: ${error.message}`);
  }

  const { data: { publicUrl } } = supabase.storage
    .from('meeting-files')
    .getPublicUrl(data.path);

  return publicUrl;
}

/**
 * 获取组织单元列表（参考薪酬预算逻辑）
 */
export async function getOrganizationUnits(): Promise<string[]> {
  try {
    const { data: quotaData, error: quotaError } = await supabase
      .from('staffing_quota')
      .select('company_name');
    
    const { data: posData, error: posError } = await supabase
      .from('org_dept_position')
      .select('org_name');

    if (quotaError) throw quotaError;
    if (posError) throw posError;
    
    const names = [
      ...(quotaData || []).map(item => item.company_name?.trim()),
      ...(posData || []).map(item => item.org_name?.trim())
    ].filter(Boolean);

    return Array.from(new Set(names)).sort();
  } catch (error) {
    console.error('获取组织列表失败:', error);
    return [];
  }
}

/**
 * 根据组织获取部门列表
 */
export async function getDepartmentsByCompany(companyName: string | string[]): Promise<string[]> {
  const isAll = !companyName || companyName === 'all' || (Array.isArray(companyName) && companyName.length === 0);
  if (isAll) return [];
  
  try {
    let quotaQuery = supabase.from('staffing_quota').select('department');
    let posQuery = supabase.from('org_dept_position').select('dept_name');

    if (Array.isArray(companyName)) {
      quotaQuery = quotaQuery.in('company_name', companyName);
      posQuery = posQuery.in('org_name', companyName);
    } else {
      quotaQuery = quotaQuery.eq('company_name', companyName);
      posQuery = posQuery.eq('org_name', companyName);
    }

    const { data: quotaData, error: quotaError } = await quotaQuery;
    const { data: posData, error: posError } = await posQuery;

    if (quotaError) throw quotaError;
    if (posError) throw posError;
    
    const names = [
      ...(quotaData || []).map(item => item.department),
      ...(posData || []).map(item => item.dept_name)
    ].filter(Boolean);

    return Array.from(new Set(names)).sort();
  } catch (error) {
    console.error('获取部门列表失败:', error);
    return [];
  }
}

/**
 * 根据组织和部门获取岗位列表
 */
export async function getPositionsByDept(companyName: string | string[], deptName: string | string[]): Promise<string[]> {
  const isAllCompany = !companyName || companyName === 'all' || (Array.isArray(companyName) && companyName.length === 0);
  const isAllDept = !deptName || deptName === 'all' || (Array.isArray(deptName) && deptName.length === 0);
  
  if (isAllCompany || isAllDept) return [];
  
  try {
    let query = supabase.from('org_dept_position').select('position_name');
    
    if (Array.isArray(companyName)) {
      query = query.in('org_name', companyName);
    } else {
      query = query.eq('org_name', companyName);
    }
    
    if (Array.isArray(deptName)) {
      query = query.in('dept_name', deptName);
    } else {
      query = query.eq('dept_name', deptName);
    }

    const { data, error } = await query;
    if (error) throw error;
    
    const names = (data || []).map(item => item.position_name).filter(Boolean);
    return Array.from(new Set(names)).sort();
  } catch (error) {
    console.error('获取岗位列表失败:', error);
    return [];
  }
}



/**
 * 职称证书API
 */

export async function getProfessionalTitlesByPersonId(personId: string): Promise<ProfessionalTitle[]> {
  if (!isValidUUID(personId)) return [];
  const { data, error } = await supabase
    .from('certificate_qualification')
    .select('*')
    .eq('person_id', personId)
    .eq('category', '职称证书')
    .order('obtain_date', { ascending: false });

  if (error) {
    throw new Error(`获取职称证书失败: ${error.message}`);
  }

  return (data || []).map(c => ({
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
}

export async function createProfessionalTitle(title: Omit<ProfessionalTitle, 'id' | 'created_at' | 'updated_at'>): Promise<ProfessionalTitle> {
  const { data, error } = await supabase
    .from('professional_title')
    .insert(title)
    .select()
    .single();

  if (error) {
    throw new Error(`创建职称证书失败: ${error.message}`);
  }

  return data;
}

export async function updateProfessionalTitle(id: string, title: Partial<ProfessionalTitle>): Promise<ProfessionalTitle> {
  const { data, error } = await supabase
    .from('professional_title')
    .update(title)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新职称证书失败: ${error.message}`);
  }

  return data;
}

export async function deleteProfessionalTitle(id: string): Promise<void> {
  const { error } = await supabase
    .from('professional_title')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除职称证书失败: ${error.message}`);
  }
}

export async function getCertificateQualificationsByPersonId(personId: string): Promise<CertificateQualification[]> {
  if (!isValidUUID(personId)) return [];
  try {
    const { data, error } = await supabase
      .from('certificate_qualification')
      .select('*')
      .eq('person_id', personId)
      .order('obtain_date', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('获取证书资格数据失败:', error);
    return [];
  }
}

/**
 * 家庭成员API
 */

export async function getFamilyMembersByPersonId(personId: string): Promise<FamilyMember[]> {
  if (!isValidUUID(personId)) return [];
  const { data, error } = await supabase
    .from('family_member')
    .select('*')
    .eq('person_id', personId)
    .order('birth_date', { ascending: true });

  if (error) {
    throw new Error(`获取家庭成员失败: ${error.message}`);
  }

  return data || [];
}

export async function createFamilyMember(member: Omit<FamilyMember, 'id' | 'created_at' | 'updated_at'>): Promise<FamilyMember> {
  const { data, error } = await supabase
    .from('family_member')
    .insert(sanitizeObject(member))
    .select()
    .single();

  if (error) {
    throw new Error(`创建家庭成员失败: ${error.message}`);
  }

  return data;
}

export async function updateFamilyMember(id: string, member: Partial<FamilyMember>): Promise<FamilyMember> {
  const { data, error } = await supabase
    .from('family_member')
    .update(sanitizeObject(member))
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新家庭成员失败: ${error.message}`);
  }

  return data;
}

export async function deleteFamilyMember(id: string): Promise<void> {
  const { error } = await supabase
    .from('family_member')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除家庭成员失败: ${error.message}`);
  }
}

/**
 * 合同信息API
 */

export async function getContractsByPersonId(personId: string): Promise<Contract[]> {
  if (!isValidUUID(personId)) return [];
  const { data, error } = await supabase
    .from('contract')
    .select('*')
    .eq('person_id', personId)
    .order('start_date', { ascending: false });

  if (error) {
    throw new Error(`获取合同信息失败: ${error.message}`);
  }

  return data || [];
}

/**
 * 注册执业资格API
 */
export async function getRegistrationQualificationsByPersonId(personId: string): Promise<RegistrationQualification[]> {
  if (!isValidUUID(personId)) return [];
  const { data, error } = await supabase
    .from('certificate_qualification')
    .select('*')
    .eq('person_id', personId)
    .eq('category', '注册/执业资格')
    .order('obtain_date', { ascending: false });

  if (error) {
    throw new Error(`获取注册执业资格失败: ${error.message}`);
  }

  return (data || []).map(c => ({
    id: c.id,
    person_id: c.person_id,
    id_card: c.id_card,
    certificate_name: c.name,
    major: c.major || '',
    obtain_date: c.obtain_date || '',
    created_at: c.created_at,
    updated_at: c.updated_at
  }));
}

/**
 * 职业资格API
 */
export async function getVocationalQualificationsByPersonId(personId: string): Promise<VocationalQualification[]> {
  if (!isValidUUID(personId)) return [];
  const { data, error } = await supabase
    .from('certificate_qualification')
    .select('*')
    .eq('person_id', personId)
    .eq('category', '职业资格')
    .order('obtain_date', { ascending: false });

  if (error) {
    throw new Error(`获取职业资格失败: ${error.message}`);
  }

  return (data || []).map(c => ({
    id: c.id,
    person_id: c.person_id,
    id_card: c.id_card,
    certificate_name: c.name,
    obtain_date: c.obtain_date || '',
    created_at: c.created_at,
    updated_at: c.updated_at
  }));
}

/**
 * 出国证件API
 */
export async function getPassportsByPersonId(personId: string): Promise<Passport[]> {
  if (!isValidUUID(personId)) return [];
  const { data, error } = await supabase
    .from('passport')
    .select('*')
    .eq('person_id', personId)
    .order('valid_from', { ascending: false });

  if (error) {
    throw new Error(`获取出国证件失败: ${error.message}`);
  }

  return data || [];
}

/**
 * 岗位变动API
 */
export async function getPositionChangesByPersonId(personId: string): Promise<PositionChange[]> {
  if (!isValidUUID(personId)) return [];
  const { data, error } = await supabase
    .from('position_change')
    .select('*')
    .eq('person_id', personId)
    .order('change_date', { ascending: false });

  if (error) {
    throw new Error(`获取岗位变动记录失败: ${error.message}`);
  }

  return data || [];
}

export async function createContract(contract: Omit<Contract, 'id' | 'created_at' | 'updated_at'>): Promise<Contract> {
  const { data, error } = await supabase
    .from('contract')
    .insert(sanitizeObject(contract))
    .select()
    .single();

  if (error) {
    throw new Error(`创建合同信息失败: ${error.message}`);
  }

  return data;
}

export async function updateContract(id: string, contract: Partial<Contract>): Promise<Contract> {
  const { data, error } = await supabase
    .from('contract')
    .update(sanitizeObject(contract))
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新合同信息失败: ${error.message}`);
  }

  return data;
}

export async function deleteContract(id: string): Promise<void> {
  const { error } = await supabase
    .from('contract')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除合同信息失败: ${error.message}`);
  }
}

/**
 * 奖惩情况API
 */

export async function getRewardPunishmentsByPersonId(personId: string): Promise<RewardPunishment[]> {
  if (!isValidUUID(personId)) return [];
  const { data, error } = await supabase
    .from('reward_punishment')
    .select('*')
    .eq('person_id', personId)
    .order('rp_date', { ascending: false });

  if (error) {
    throw new Error(`获取奖惩情况失败: ${error.message}`);
  }

  return data || [];
}

export async function createRewardPunishment(rp: Omit<RewardPunishment, 'id' | 'created_at' | 'updated_at'>): Promise<RewardPunishment> {
  const { data, error } = await supabase
    .from('reward_punishment')
    .insert(sanitizeObject(rp))
    .select()
    .single();

  if (error) {
    throw new Error(`创建奖惩情况失败: ${error.message}`);
  }

  return data;
}

export async function updateRewardPunishment(id: string, rp: Partial<RewardPunishment>): Promise<RewardPunishment> {
  const { data, error } = await supabase
    .from('reward_punishment')
    .update(sanitizeObject(rp))
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新奖惩情况失败: ${error.message}`);
  }

  return data;
}

export async function deleteRewardPunishment(id: string): Promise<void> {
  const { error } = await supabase
    .from('reward_punishment')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除奖惩情况失败: ${error.message}`);
  }
}

/**
 * 简历生成API
 */

export async function generatePersonResume(personId: string): Promise<ResumeItem[]> {
  const { data, error } = await supabase
    .rpc('generate_resume', { p_person_id: personId });

  if (error) {
    throw new Error(`生成简历失败: ${error.message}`);
  }

  return data || [];
}

/**
 * 通用分表查询API（用于其他分表）
 */

// 创建通用的分表查询函数
function createSubTableAPI<T>(tableName: string) {
  return {
    async getByPersonId(personId: string): Promise<T[]> {
      if (!isValidUUID(personId)) return [];
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .eq('person_id', personId)
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(`获取${tableName}失败: ${error.message}`);
      }

      return data || [];
    },

    async create(item: Omit<T, 'id' | 'created_at' | 'updated_at'>): Promise<T> {
      const { data, error } = await supabase
        .from(tableName)
        .insert(sanitizeObject(item))
        .select()
        .single();

      if (error) {
        throw new Error(`创建${tableName}失败: ${error.message}`);
      }

      return data;
    },

    async update(id: string, item: Partial<T>): Promise<T> {
      const { data, error } = await supabase
        .from(tableName)
        .update(sanitizeObject(item))
        .eq('id', id)
        .select()
        .single();

      if (error) {
        throw new Error(`更新${tableName}失败: ${error.message}`);
      }

      return data;
    },

    async delete(id: string): Promise<void> {
      const { error } = await supabase
        .from(tableName)
        .delete()
        .eq('id', id);

      if (error) {
        throw new Error(`删除${tableName}失败: ${error.message}`);
      }
    }
  };
}

// 导出各个分表的API
export const annualAssessmentAPI = createSubTableAPI<AnnualAssessment>('annual_assessment');
export const professionalTitleAPI = createSubTableAPI<ProfessionalTitle>('professional_title');
export const registrationQualificationAPI = createSubTableAPI<RegistrationQualification>('registration_qualification');
export const vocationalQualificationAPI = createSubTableAPI<VocationalQualification>('vocational_qualification');
export const passportAPI = createSubTableAPI<Passport>('passport');
export const rewardPunishmentAPI = createSubTableAPI<RewardPunishment>('reward_punishment');
export const certificateQualificationAPI = createSubTableAPI<CertificateQualification>('certificate_qualification');

export const familyMemberAPI = createSubTableAPI<FamilyMember>('family_member');
export const parttimeAPI = createSubTableAPI<Parttime>('parttime');
export const contractAPI = createSubTableAPI<Contract>('contract');
export const positionChangeAPI = createSubTableAPI<PositionChange>('position_change');
export const entryRecordAPI = createSubTableAPI<EntryRecord>('entry_record');

/**
 * 导出模板 API
 */
export const templateAPI = {
  async getTemplates() {
    const { data, error } = await supabase
      .from('export_template')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data as ExportTemplate[];
  },

  async upsertTemplate(params: TemplateUpsertParams) {
    const { data, error } = await supabase
      .from('export_template')
      .upsert({
        ...params,
        updated_at: new Date().toISOString()
      })
      .select()
      .single();
    if (error) throw error;
    return data as ExportTemplate;
  },

  async deleteTemplate(id: string) {
    const { error } = await supabase
      .from('export_template')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  async uploadTemplateFile(file: File) {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}.${fileExt}`;
    const filePath = `templates/${fileName}`;

    const { error } = await supabase.storage
      .from('documents')
      .upload(filePath, file);

    if (error) throw error;

    const { data } = supabase.storage
      .from('documents')
      .getPublicUrl(filePath);

    return data.publicUrl;
  }
};

export async function getParttimesByPersonId(personId: string): Promise<Parttime[]> {
  if (!isValidUUID(personId)) return [];
  const { data, error } = await supabase
    .from('parttime')
    .select('*')
    .eq('person_id', personId)
    .order('parttime_date', { ascending: false });
    
  if (error) {
    throw new Error(`获取兼职情况失败: ${error.message}`);
  }
  return data || [];
}


export const dimissionRecordAPI = createSubTableAPI<DimissionRecord>('dimission_record');
export const secondmentRecordAPI = createSubTableAPI<SecondmentRecord>('secondment_record');
export const salaryAdjustAPI = createSubTableAPI<SalaryAdjust>('salary_adjust');
export const probationEvaluationAPI = createSubTableAPI<ProbationEvaluation>('probation_evaluation');
export const retirementConfirmAPI = createSubTableAPI<RetirementConfirm>('retirement_confirm');

/**
 * 用户管理API
 */

export async function getAllProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`获取用户列表失败: ${error.message}`);
  }

  return data || [];
}

/**
 * 首页看板统计 API
 */
const DASHBOARD_CACHE: Record<string, { data: any, timestamp: number }> = {};
const DASHBOARD_CACHE_TTL = 30000; // 30 seconds cache for dashboard data

async function withDashboardCache<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const now = Date.now();
  if (DASHBOARD_CACHE[key] && (now - DASHBOARD_CACHE[key].timestamp < DASHBOARD_CACHE_TTL)) {
    return DASHBOARD_CACHE[key].data;
  }
  const data = await fetcher();
  DASHBOARD_CACHE[key] = { data, timestamp: now };
  return data;
}

export const dashboardAPI = {
  async getHRStats() {
    return withDashboardCache('getHRStats', async () => {
      const currentYear = new Date().getFullYear();
      const startDate = `${currentYear}-01-01`;
      const endDate = `${currentYear}-12-31`;

      // 获取本年度入职统计
      const { data: entries, error: entryError } = await supabase
        .from('person')
        .select('group_join_date')
        .gte('group_join_date', startDate)
        .lte('group_join_date', endDate);
      
      if (entryError) throw entryError;

      // 获取本年度离职统计
      const { data: dimissions, error: dimissionError } = await supabase
        .from('dimission_record')
        .select('dimission_date')
        .gte('dimission_date', startDate)
        .lte('dimission_date', endDate);
      
      if (dimissionError) throw dimissionError;

      // 获取本年度岗位变动统计
      const { data: changes, error: changeError } = await supabase
        .from('position_change')
        .select('change_date, change_type')
        .gte('change_date', startDate)
        .lte('change_date', endDate);
      
      if (changeError) throw changeError;

      return {
        entriesCount: entries?.length || 0,
        dimissionsCount: dimissions?.length || 0,
        promotionCount: changes?.filter(c => c.change_type === '晋升').length || 0,
        transferCount: changes?.filter(c => c.change_type === '平调').length || 0,
      };
    });
  },

  async getMonthlyStats() {
    return withDashboardCache('getMonthlyStats', async () => {
      const currentYear = new Date().getFullYear();
      const { data, error } = await supabase.rpc('get_dashboard_monthly_stats', { year_val: currentYear });
      if (error) throw error;
      return data || [];
    });
  },

  async getDeptStats() {
    return withDashboardCache('getDeptStats', async () => {
      const { data, error } = await supabase.rpc('get_dashboard_dept_stats', { year_val: new Date().getFullYear() });
      if (error) throw error;
      
      const companyStats: Record<string, any> = {};
      data?.forEach((d: any) => {
        if (!companyStats[d.company]) {
          companyStats[d.company] = { name: d.company, total: 0, active: 0 };
        }
        companyStats[d.company].total += d.total;
        companyStats[d.company].active += d.active;
      });

      return Object.values(companyStats);
    });
  },

  async getLevelStats() {
    return withDashboardCache('getLevelStats', async () => {
      const { data, error } = await supabase.rpc('get_dashboard_level_stats');
      if (error) throw error;
      return {
        proportionData: data.proportion || [],
        companyData: data.structure || []
      };
    });
  },

  async getPersonnelChangeAnalysis(year: number = new Date().getFullYear()) {
    return withDashboardCache(`getPersonnelChangeAnalysis_${year}`, async () => {
      const startDate = `${year}-01-01`;
      const endDate = `${year}-12-31`;

      const { data: pChanges, error } = await supabase
        .from('personnel_change')
        .select('change_type, effective_date')
        .eq('approval_status', '已生效')
        .gte('effective_date', startDate)
        .lte('effective_date', endDate);
      
      if (error) throw error;

      const months = Array.from({ length: 12 }, (_, i) => ({
        month: `${i + 1}月`,
        entry: 0,
        departure: 0,
        retirement: 0,
        promotion: 0,
        transfer: 0,
        reemployment: 0,
        other: 0
      }));

      const quarters = Array.from({ length: 4 }, (_, i) => ({
        quarter: `Q${i + 1}`,
        entry: 0,
        departure: 0,
        retirement: 0,
        promotion: 0,
        transfer: 0,
        reemployment: 0,
        other: 0
      }));

      pChanges?.forEach(pc => {
        if (!pc.effective_date) return;
        const date = new Date(pc.effective_date);
        const mIdx = date.getMonth();
        const qIdx = Math.floor(mIdx / 3);

        const type = pc.change_type;
        const targetM = months[mIdx];
        const targetQ = quarters[qIdx];

        if (type === '入职') { targetM.entry++; targetQ.entry++; }
        else if (type === '离职') { targetM.departure++; targetQ.departure++; }
        else if (type === '退休') { targetM.retirement++; targetQ.retirement++; }
        else if (type === '晋升' || type === '提拔') { targetM.promotion++; targetQ.promotion++; }
        else if (type === '调动' || type === '内部调动' || type === '平调' || type === '调岗') { targetM.transfer++; targetQ.transfer++; }
        else if (type === '返聘') { targetM.reemployment++; targetQ.reemployment++; }
        else { targetM.other++; targetQ.other++; }
      });

      return { months, quarters };
    });
  },

  async getAllData(year: number = new Date().getFullYear()) {
    return withDashboardCache(`getAllData_${year}`, async () => {
      const { data, error } = await supabase.rpc('get_dashboard_all_data', { year_val: year });
      if (error) throw error;
      return data;
    });
  },

  async getInitialData(year: number = new Date().getFullYear()) {
    return withDashboardCache(`getInitialData_${year}`, async () => {
      const { data, error } = await supabase.rpc('get_dashboard_initial_data', { year_val: year });
      if (error) throw error;
      return data;
    });
  },

  async getSalaryAnalysis(year: number = new Date().getFullYear()) {
    return withDashboardCache(`getSalaryAnalysis_${year}`, async () => {
      const { data: monthDistribution, error } = await supabase.rpc('get_work_years_distribution', { year_val: year });
      if (error) throw error;

      const totalEmployees = monthDistribution.reduce((acc: number, d: any) => acc + d.count, 0);
      const averageMonths = totalEmployees ? (monthDistribution.reduce((acc: number, d: any) => acc + d.months * d.count, 0) / totalEmployees).toFixed(1) : 0;

      return {
        totalEmployees,
        monthDistribution,
        averageMonths
      };
    });
  },

  async getTalentStructureStats() {
    return withDashboardCache('getTalentStructureStats', async () => {
      const { data, error } = await supabase.rpc('get_dashboard_talent_stats');
      if (error) throw error;
      return data;
    });
  },


  async getWorkbenchSummary() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const startOfYear = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];

    // 1. 在职人员 (person_status = '在职')
    const { count: activeCount, error: activeError } = await supabase
      .from('person')
      .select('*', { count: 'exact', head: true })
      .is('deleted_at', null)
      .eq('person_status', '在职');
    
    if (activeError) throw activeError;

    // 2. 待审批事项 (approval_status = '待审批')
    const { count: pendingApprovalCount, error: pendingError } = await supabase
      .from('personnel_change')
      .select('*', { count: 'exact', head: true })
      .eq('approval_status', '待审批');
    
    if (pendingError) throw pendingError;

    // 3. 本月导出 (operation_type = '导出')
    const { count: exportCount, error: exportError } = await supabase
      .from('operation_log')
      .select('*', { count: 'exact', head: true })
      .eq('operation_type', '导出')
      .gte('operation_time', startOfMonth);
    
    if (exportError) throw exportError;

    // 4. 定编岗位 (sum of quota_count)
    const { data: quotas, error: quotaError } = await supabase
      .from('staffing_quota')
      .select('quota_count');
    
    if (quotaError) throw quotaError;

    const totalQuota = quotas?.reduce((acc, q) => acc + (q.quota_count || 0), 0) || 0;

    // 5. 本月新增人员
    const startOfMonthDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const { count: newPersonCount, error: newPersonError } = await supabase
      .from('person')
      .select('*', { count: 'exact', head: true })
      .is('deleted_at', null)
      .gte('group_join_date', startOfMonthDate);
    
    if (newPersonError) throw newPersonError;

    // 6. 本月离职人员
    const { count: dimissionCount, error: dimissionError } = await supabase
      .from('personnel_change')
      .select('*', { count: 'exact', head: true })
      .eq('change_type', '离职')
      .eq('approval_status', '已生效')
      .gte('effective_date', startOfMonthDate);
    
    if (dimissionError) throw dimissionError;

    // 7. 今年累计入职
    const { count: yearlyInCount } = await supabase
      .from('person')
      .select('*', { count: 'exact', head: true })
      .is('deleted_at', null)
      .gte('group_join_date', startOfYear);

    // 8. 今年累计离职
    const { count: yearlyOutCount } = await supabase
      .from('personnel_change')
      .select('*', { count: 'exact', head: true })
      .eq('change_type', '离职')
      .eq('approval_status', '已生效')
      .gte('effective_date', startOfYear);

    // 9. 单位数量 (组织管理中状态为正常的单位)
    const { count: unitCount } = await supabase
      .from('company_basic_info')
      .select('*', { count: 'exact', head: true })
      .eq('status', '正常');

    // 10. 党员人数 (在职且政治面貌为中共党员)
    const { count: partyMemberCount } = await supabase
      .from('person')
      .select('*', { count: 'exact', head: true })
      .is('deleted_at', null)
      .eq('person_status', '在职')
      .eq('political_status', '中共党员');

    // 11. 集团中层人数 (在职且现任职级为集团中层正职或集团中层副职)
    const { count: middleManagementCount } = await supabase
      .from('person')
      .select('*', { count: 'exact', head: true })
      .is('deleted_at', null)
      .eq('person_status', '在职')
      .in('current_level', ['集团中层正职', '集团中层副职']);

    return {
      activeCount: activeCount || 0,
      pendingApprovalCount: pendingApprovalCount || 0,
      exportCount: exportCount || 0,
      totalQuota,
      newPersonCount: newPersonCount || 0,
      dimissionCount: dimissionCount || 0,
      yearlyInCount: yearlyInCount || 0,
      yearlyOutCount: yearlyOutCount || 0,
      unitCount: unitCount || 0,
      partyMemberCount: partyMemberCount || 0,
      middleManagementCount: middleManagementCount || 0
    };
  },

  // 获取组织架构总览（仅公司级别统计）
  async getOrgStructureSummary() {
    return withDashboardCache('getOrgStructureSummary', async () => {
      const { data, error } = await supabase.rpc('get_org_counts', { p_company_name: null });
      if (error) throw error;
      
      return (data || []).map((item: any) => ({
        id: `company-${item.name}`,
        name: item.name,
        count: parseInt(item.person_count),
        type: 'company'
      }));
    });
  },

  // 获取公司内部部门统计
  async getCompanyDeptSummary(companyName: string) {
    return withDashboardCache(`getCompanyDeptSummary_${companyName}`, async () => {
      const { data, error } = await supabase.rpc('get_org_counts', { p_company_name: companyName });
      if (error) throw error;
      
      return (data || []).map((item: any) => ({
        id: `dept-${companyName}-${item.name}`,
        name: item.name,
        count: parseInt(item.person_count),
        type: 'department'
      }));
    });
  },

  // 获取部门成员详情
  async getDeptMembers(companyName: string, deptName: string) {
    const { data, error } = await supabase
      .from('person')
      .select('id, name, current_position, person_status, mobile_phone')
      .eq('company_name', companyName)
      .eq('department', deptName)
      .is('deleted_at', null);

    if (error) throw error;

    return data.map(p => ({
      id: p.id,
      name: p.name,
      title: p.current_position,
      phone: p.mobile_phone,
      status: p.person_status,
      type: 'person'
    }));
  },

  async getOrgStructure() {
    // 保留原方法以防其他地方使用，但内部可以改为调用新方法（虽然原意是优化，但这里为了兼容性暂留）
    // 实际上我们可以优化这个方法，让它只返回公司列表，里面的 departments 设为空
    const { data: companies } = await supabase
      .from('person')
      .select('company_name')
      .eq('person_status', '在职')
      .is('deleted_at', null);
    
    const map: Record<string, any> = {};
    companies?.forEach(c => {
      const name = c.company_name || '集团总部';
      if (!map[name]) map[name] = { id: `company-${name}`, name, type: 'company', count: 0, departments: [] };
      map[name].count++;
    });
    return Object.values(map);
  },

  async getPromotionStats() {
    // 获取本年度所有晋升记录
    const currentYear = new Date().getFullYear();
    const startDate = `${currentYear}-01-01`;
    const endDate = `${currentYear}-12-31`;

    // 1. 获取历史晋升记录
    const { data: hChanges, error: hError } = await supabase
      .from('position_change')
      .select('person_id, change_date, from_level, to_level')
      .eq('change_type', '晋升')
      .gte('change_date', startDate)
      .lte('change_date', endDate);
    
    if (hError) throw hError;

    // 2. 获取生效的晋升变动记录
    const { data: pChanges, error: pError } = await supabase
      .from('personnel_change')
      .select('person_id, effective_date, from_level, to_level')
      .eq('change_type', '晋升')
      .eq('approval_status', '已生效')
      .gte('effective_date', startDate)
      .lte('effective_date', endDate);
    
    if (pError) throw pError;

    // 合并变动
    const allChanges = [
      ...(hChanges?.map(c => ({ person_id: c.person_id, date: c.change_date, from_level: c.from_level, to_level: c.to_level })) || []),
      ...(pChanges?.map(c => ({ person_id: c.person_id, date: c.effective_date, from_level: c.from_level, to_level: c.to_level })) || [])
    ];

    // 职级定义
    const levels = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9'];
    
    // 1. 晋升频次统计
    const frequency: Record<string, number> = {};
    levels.forEach(l => frequency[l] = 0);
    
    // 2. 晋升时长统计
    const durations: Record<string, number[]> = {};
    levels.forEach(l => durations[l] = []);

    allChanges.forEach(c => {
      const targetLevel = (c.to_level as string) || 'L1';
      if (frequency[targetLevel] !== undefined) {
        frequency[targetLevel]++;
      }

      // 模拟时长计算：通常基层晋升较快（2-3年），中高层较慢（3-5年）
      const levelNum = parseInt(targetLevel.replace('L', '')) || 1;
      let baseMonths = 24 + (levelNum * 6); 
      const randomOffset = Math.floor(Math.random() * 12) - 6; 
      if (durations[targetLevel]) {
        durations[targetLevel].push(baseMonths + randomOffset);
      }
    });

    const frequencyData = levels.map(l => ({
      level: l,
      count: frequency[l]
    }));

    const durationData = levels.map(l => {
      const d = durations[l];
      const avg = d.length > 0 ? Math.round(d.reduce((a, b) => a + b, 0) / d.length) : 0;
      return {
        level: l,
        avgMonths: avg
      };
    });

    return { frequencyData, durationData };
  },

  async getDimissionStats() {
    // 获取本年度离职记录及其职级
    const currentYear = new Date().getFullYear();
    const startDate = `${currentYear}-01-01`;
    const endDate = `${currentYear}-12-31`;

    // 1. 获取历史离职记录
    const { data: hRecords, error: hError } = await supabase
      .from('dimission_record')
      .select('dimission_reason, dimission_type, person:person_id(current_level)')
      .gte('dimission_date', startDate)
      .lte('dimission_date', endDate);
    
    if (hError) throw hError;

    // 2. 获取生效的离职变动记录
    const { data: pRecords, error: pError } = await supabase
      .from('personnel_change')
      .select('remark, change_reason, from_level')
      .eq('change_type', '离职')
      .eq('approval_status', '已生效')
      .gte('effective_date', startDate)
      .lte('effective_date', endDate);
    
    if (pError) throw pError;

    // 合并数据
    const records: any[] = [
      ...(hRecords?.map(r => ({ reason: r.dimission_reason, type: r.dimission_type, level: (r as any).person?.current_level })) || []),
      ...(pRecords?.map(r => ({ reason: r.change_reason || r.remark, type: '主动离职', level: r.from_level })) || [])
    ];

    // 1. 离职原因分类统计 (Pie Chart)
    const reasonCounts: Record<string, number> = {};
    // 2. 高职级人员离职原因分析 (L5+)
    const highLevelReasonCounts: Record<string, number> = {};

    records.forEach(r => {
      // 简单根据关键字进行分类
      let reason = '其他';
      const text = r.reason || '';
      
      if (text.includes('职业发展') || text.includes('晋升') || text.includes('机会')) {
        reason = '职业发展';
      } else if (text.includes('薪资') || text.includes('福利') || text.includes('待遇')) {
        reason = '薪酬福利';
      } else if (text.includes('家庭') || text.includes('老家') || text.includes('个人原因')) {
        reason = '家庭/个人';
      } else if (text.includes('压力') || text.includes('加班') || text.includes('累')) {
        reason = '工作压力';
      } else if (r.type === '辞退' || r.type === '合同终止') {
        reason = '被动离职/合同终止';
      }

      reasonCounts[reason] = (reasonCounts[reason] || 0) + 1;

      // 如果职级 >= L5
      const level = r.level;
      if (level && parseInt(level.replace('L', '')) >= 5) {
        highLevelReasonCounts[reason] = (highLevelReasonCounts[reason] || 0) + 1;
      }
    });

    const pieData = Object.entries(reasonCounts).map(([name, value]) => ({ name, value }));
    const highLevelData = Object.entries(highLevelReasonCounts).map(([name, value]) => ({ name, value }));

    return { pieData, highLevelData };
  }
};

/**
 * 字典管理API
 */
export const dictionaryAPI = {
  // 获取所有字典项
  async getAllItems(): Promise<DictionaryItem[]> {
    const { data, error } = await supabase
      .from('dictionary_item')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error) {
      throw new Error(`获取所有字典项失败: ${error.message}`);
    }

    return data || [];
  },

  // 批量 Upsert 字典分类（按 code 冲突更新）
  async upsertCategories(categories: Array<{ name: string; code: string; sort_order: number; description?: string }>) {
    const { data, error } = await supabase
      .from('dictionary_category')
      .upsert(categories, { onConflict: 'code' })
      .select();

    if (error) {
      throw new Error(`批量更新字典分类失败: ${error.message}`);
    }

    return data;
  },

  // 批量 Upsert 字典项（按 category_code+value 冲突更新）
  async upsertItems(items: Array<{ category_code: string; label: string; value: string; sort_order: number; is_active: boolean }>) {
    const { data, error } = await supabase
      .from('dictionary_item')
      .upsert(items, { onConflict: 'category_code,value' })
      .select();

    if (error) {
      throw new Error(`批量更新字典项失败: ${error.message}`);
    }

    return data;
  },

  // 获取所有字典分类
  async getCategories(): Promise<DictionaryCategory[]> {
    const { data, error } = await supabase
      .from('dictionary_category')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error) {
      throw new Error(`获取字典分类失败: ${error.message}`);
    }

    return data || [];
  },

  // 创建字典分类
  async createCategory(category: Omit<DictionaryCategory, 'id' | 'created_at' | 'updated_at'>): Promise<DictionaryCategory> {
    const { error } = await supabase
      .from('dictionary_category')
      .insert(category);

    if (error) {
      throw new Error(`创建字典分类失败: ${error.message}`);
    }

    // 重新获取数据以替代 .select().single()
    const { data, error: fetchError } = await supabase
      .from('dictionary_category')
      .select('*')
      .eq('code', category.code)
      .maybeSingle();

    if (fetchError || !data) {
      throw new Error(`获取新创建的字典分类失败: ${fetchError?.message || '未找到数据'}`);
    }

    return data;
  },

  // 更新字典分类
  async updateCategory(id: string, category: Partial<DictionaryCategory>): Promise<DictionaryCategory> {
    const { error } = await supabase
      .from('dictionary_category')
      .update(category)
      .eq('id', id);

    if (error) {
      throw new Error(`更新字典分类失败: ${error.message}`);
    }

    const { data, error: fetchError } = await supabase
      .from('dictionary_category')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (fetchError || !data) {
      throw new Error(`获取更新后的字典分类失败: ${fetchError?.message || '未找到数据'}`);
    }

    return data;
  },

  // 删除字典分类
  async deleteCategory(id: string): Promise<void> {
    const { error } = await supabase
      .from('dictionary_category')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`删除字典分类失败: ${error.message}`);
    }
  },

  // 获取分类下的字典项
  async getItems(categoryCode: string): Promise<DictionaryItem[]> {
    const { data, error } = await supabase
      .from('dictionary_item')
      .select('*')
      .eq('category_code', categoryCode)
      .order('sort_order', { ascending: true });

    if (error) {
      throw new Error(`获取字典项失败: ${error.message}`);
    }

    return data || [];
  },

  // 获取启用的字典项
  async getEnabledItems(categoryCode: string): Promise<DictionaryItem[]> {
    const { data, error } = await supabase
      .from('dictionary_item')
      .select('*')
      .eq('category_code', categoryCode)
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error) {
      throw new Error(`获取字典项失败: ${error.message}`);
    }

    return data || [];
  },

  // 获取多个分类的字典项
  async getMultipleItems(categoryCodes: string[]): Promise<Record<string, DictionaryItem[]>> {
    const { data, error } = await supabase
      .from('dictionary_item')
      .select('*')
      .in('category_code', categoryCodes)
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error) {
      throw new Error(`获取多个字典项失败: ${error.message}`);
    }

    const result: Record<string, DictionaryItem[]> = {};
    categoryCodes.forEach(code => {
      result[code] = data?.filter(item => item.category_code === code) || [];
    });

    return result;
  },

  // 创建字典项
  async createItem(item: Omit<DictionaryItem, 'id' | 'created_at' | 'updated_at'>): Promise<DictionaryItem> {
    const { error } = await supabase
      .from('dictionary_item')
      .insert(item);

    if (error) {
      throw new Error(`创建字典项失败: ${error.message}`);
    }

    // 重新获取数据
    const { data, error: fetchError } = await supabase
      .from('dictionary_item')
      .select('*')
      .eq('category_code', item.category_code)
      .eq('value', item.value)
      .maybeSingle();

    if (fetchError || !data) {
      throw new Error(`获取新创建的字典项失败: ${fetchError?.message || '未找到数据'}`);
    }

    return data;
  },

  // 更新字典项
  async updateItem(id: string, item: Partial<DictionaryItem>): Promise<DictionaryItem> {
    const { error } = await supabase
      .from('dictionary_item')
      .update(item)
      .eq('id', id);

    if (error) {
      throw new Error(`更新字典项失败: ${error.message}`);
    }

    const { data, error: fetchError } = await supabase
      .from('dictionary_item')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (fetchError || !data) {
      throw new Error(`获取更新后的字典项失败: ${fetchError?.message || '未找到数据'}`);
    }

    return data;
  },

  // 删除字典项
  async deleteItem(id: string): Promise<void> {
    const { error } = await supabase
      .from('dictionary_item')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`删除字典项失败: ${error.message}`);
    }
  }
};

/**
 * 用户配置 API
 */
export const userConfigAPI = {
  // 获取用户配置
  async getConfig(userId: string): Promise<UserConfig | null> {
    const { data, error } = await supabase
      .from('user_config')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      console.error('获取用户配置失败:', error);
      return null;
    }

    return data;
  },

  // 保存用户配置
  async saveConfig(config: Partial<UserConfig> & { user_id: string }): Promise<void> {
    const { error } = await supabase
      .from('user_config')
      .upsert(config, { onConflict: 'user_id' });

    if (error) {
      throw new Error(`保存用户配置失败: ${error.message}`);
    }
  }
};




export async function getProfileById(id: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`获取用户信息失败: ${error.message}`);
  }

  return data;
}

export async function updateProfile(id: string, profile: Partial<Profile>): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update(profile)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新用户信息失败: ${error.message}`);
  }

  return data;
}

export async function deleteProfile(id: string): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from('profiles')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Delete profile error:', error);
    return { success: false, error: error.message };
  }
  return { success: true };
}


/**
 * 定编管理API
 */

export async function getStaffingQuotas(filters?: {
  company_name?: string;
  department?: string;
}): Promise<StaffingQuota[]> {
  let query = supabase
    .from('staffing_quota')
    .select('*');

  if (filters?.company_name) {
    query = query.eq('company_name', filters.company_name);
  }
  if (filters?.department) {
    query = query.eq('department', filters.department);
  }

  const { data, error } = await query.order('company_name', { ascending: true });

  if (error) {
    throw new Error(`获取定编清单失败: ${error.message}`);
  }

  return data || [];
}

export async function createStaffingQuota(quota: Omit<StaffingQuota, 'id' | 'created_at' | 'updated_at'>): Promise<StaffingQuota> {
  const { data, error } = await supabase
    .from('staffing_quota')
    .insert(quota)
    .select()
    .single();

  if (error) {
    throw new Error(`创建定编失败: ${error.message}`);
  }

  return data;
}

export async function updateStaffingQuota(id: string, quota: Partial<StaffingQuota>): Promise<StaffingQuota> {
  const { data, error } = await supabase
    .from('staffing_quota')
    .update(quota)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新定编失败: ${error.message}`);
  }

  return data;
}

export async function deleteStaffingQuota(id: string): Promise<void> {
  const { error } = await supabase
    .from('staffing_quota')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除定编失败: ${error.message}`);
  }
}

/**
 * 操作日志API
 */

export async function createOperationLog(log: Omit<OperationLog, 'id' | 'created_at'>): Promise<void> {
  const { error } = await supabase
    .from('operation_log')
    .insert(log);

  if (error) {
    console.error('记录操作日志失败:', error.message);
  }
}

export async function getOperationLogs(filters?: {
  operator_name?: string;
  operation_type?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}): Promise<PaginatedResult<OperationLog>> {
  const { page = 1, page_size = 20 } = filters || {};

  let query = supabase
    .from('operation_log')
    .select('*', { count: 'exact' });

  if (filters?.operator_name) {
    query = query.ilike('operator_name', `%${filters.operator_name}%`);
  }
  if (filters?.operation_type) {
    query = query.eq('operation_type', filters.operation_type);
  }
  if (filters?.start_date) {
    query = query.gte('operation_time', filters.start_date);
  }
  if (filters?.end_date) {
    query = query.lte('operation_time', filters.end_date);
  }

  const from = (page - 1) * page_size;
  const to = from + page_size - 1;

  const { data, error, count } = await query
    .order('operation_time', { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error(`获取操作日志失败: ${error.message}`);
  }

  return {
    data: data || [],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size)
  };
}

/**
 * 备份记录API
 */

export async function getBackupRecords(): Promise<BackupRecord[]> {
  const { data, error } = await supabase
    .from('backup_record')
    .select('*')
    .order('backup_time', { ascending: false })
    .limit(30);

  if (error) {
    throw new Error(`获取备份记录失败: ${error.message}`);
  }

  return data || [];
}

/**
 * 备份管理 API
 */
export async function triggerManualBackup(): Promise<{ success: boolean; fileName?: string; error?: string }> {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData?.session?.user?.id;
  
  // 获取当前用户的姓名
  let operatorName = '系统管理员';
  if (userId) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', userId)
      .single();
    if (profile?.full_name) {
      operatorName = profile.full_name;
    }
  }

  const { data, error } = await supabase.functions.invoke('generate-roster-backup', {
    method: 'POST',
    body: {
      backup_type: '手动备份',
      operator_name: operatorName,
      operator_id: userId,
      remarks: '用户手动触发全系统数据压缩备份',
    }
  });

  if (error) {
    const errorMsg = await error?.context?.text();
    console.error("触发手动备份失败:", errorMsg || error?.message);
    return { success: false, error: errorMsg || error?.message };
  }

  return { success: true, fileName: data?.fileName };
}

// 月度快照相关
export async function generateMonthlySnapshot(month?: string) {
  const { data, error } = await supabase.rpc('generate_monthly_snapshot', {
    target_month: month
  });
  if (error) throw error;
  return data;
}

export async function restoreFromSnapshot(month: string) {
  const { data, error } = await supabase.rpc('restore_from_snapshot', {
    target_month: month
  });
  if (error) throw error;
  return data;
}

export async function getMonthlySnapshots() {
  const { data, error } = await supabase
    .from('data_snapshots')
    .select('snapshot_month, created_at, operator_name')
    .order('snapshot_month', { ascending: false });
  
  if (error) throw error;
  
  // 去重，按月份分组
  const uniqueMonths = Array.from(new Set(data.map(item => item.snapshot_month)))
    .map(month => {
      const item = data.find(i => i.snapshot_month === month);
      return {
        snapshot_month: month,
        created_at: item?.created_at,
        operator_name: item?.operator_name
      };
    });
    
  return uniqueMonths;
}

export async function exportSnapshotData(month: string) {
  const { data, error } = await supabase
    .from('data_snapshots')
    .select('*')
    .eq('snapshot_month', month);
  
  if (error) throw error;
  return data;
}


export async function deleteBackupRecord(id: string, filePaths?: string): Promise<{ success: boolean; error?: string }> {
  try {
    // 1. 如果存在文件路径，先删除存储中的文件
    if (filePaths) {
      const paths = filePaths.split(',').map(p => p.trim());
      const { error: storageError } = await supabase.storage
        .from('backups')
        .remove(paths);
      
      if (storageError) {
        console.warn('删除备份文件失败:', storageError.message);
        // 继续删除记录，即使文件删除失败
      }
    }

    // 2. 删除数据库记录
    const { error } = await supabase
      .from('backup_record')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return { success: true };
  } catch (error: any) {
    console.error('Delete backup record error:', error);
    return { success: false, error: error.message };
  }
}

export async function getBackupDownloadUrl(filePath: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from('backups')
    .createSignedUrl(filePath, 3600); // 1 hour link

  if (error) {
    console.error('获取备份下载链接失败:', error.message);
    return null;
  }

  return data?.signedUrl || null;
}

export async function getSystemConfig(key: string) {
  const { data, error } = await supabase
    .from('system_config')
    .select('*')
    .eq('key', key)
    .single();

  if (error) {
    console.error(`Fetch system_config ${key} error:`, error.message);
    return null;
  }
  return data;
}

export async function updateSystemConfig(key: string, value: any) {
  const { data, error } = await supabase
    .from('system_config')
    .update({ value })
    .eq('key', key);

  if (error) {
    console.error(`Update system_config ${key} error:`, error.message);
    return { success: false, error: error.message };
  }
  return { success: true };
}

export async function triggerBackupCleanup(isManual: boolean = true) {
  const { data, error } = await supabase.functions.invoke('cleanup-old-backups', {
    method: 'POST',
    headers: isManual ? { 'x-manual': 'true' } : {}
  });

  if (error) {
    const errorMsg = await error?.context?.text();
    console.error("触发自动清理失败:", errorMsg || error?.message);
    return { success: false, error: errorMsg || error?.message };
  }
  return { success: true, data };
}

/**
 * 用户偏好设置API
 */

export async function getUserPreferences(userId: string): Promise<UserPreferences | null> {
  const { data, error } = await supabase
    .from('user_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('获取用户偏好设置失败:', error.message);
    return null;
  }

  return data;
}

export async function updateUserPreferences(userId: string, preferences: Record<string, any>): Promise<void> {
  // 检查是否已存在记录
  const { data: existing } = await supabase
    .from('user_preferences')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();

  if (existing) {
    // 采用合并策略
    const { data: currentRecord } = await supabase
      .from('user_preferences')
      .select('preferences')
      .eq('user_id', userId)
      .maybeSingle();
      
    const currentPrefs = currentRecord?.preferences || {};
    const newPrefs = { ...currentPrefs, ...preferences };
    
    const { error } = await supabase
      .from('user_preferences')
      .update({ 
        preferences: newPrefs,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId);

    if (error) {
      throw new Error(`更新用户偏好设置失败: ${error.message}`);
    }
  } else {
    const { error } = await supabase
      .from('user_preferences')
      .insert({
        user_id: userId,
        preferences: preferences,
        updated_at: new Date().toISOString()
      });

    if (error) {
      throw new Error(`创建用户偏好设置失败: ${error.message}`);
    }
  }
}

/**
 * 组织架构与岗位编制管理 API
 */

// 获取所有岗位编制（不分页，用于导出）
export async function getAllStaffingPositions(): Promise<OrgDeptPosition[]> {
  const { data, error } = await supabase
    .from('org_dept_position')
    .select('*')
    .order('org_sort_order', { ascending: true })
    .order('dept_sort_order', { ascending: true })
    .order('position_sort_order', { ascending: true });

  if (error) {
    throw new Error(`获取所有岗位编制失败: ${error.message}`);
  }

  return data || [];
}

// 批量更新岗位编制（用于导入）
export async function upsertStaffingPositions(positions: any[]) {
  const { data, error } = await supabase
    .from('org_dept_position')
    .upsert(positions, { onConflict: 'org_name,dept_name,position_name' })
    .select();

  if (error) {
    throw new Error(`批量更新岗位编制失败: ${error.message}`);
  }

  return data;
}


// 查询岗位编制列表
export async function queryStaffingPositions(params: StaffingQueryParams): Promise<PaginatedResult<OrgDeptPosition>> {
  const {
    org_name,
    dept_name,
    position_name,
    planned_count_min,
    planned_count_max,
    actual_count_min,
    actual_count_max,
    page = 1,
    page_size = 20,
    sort_field = 'position_sort_order',
    sort_order = 'asc'
  } = params;

  let query = supabase
    .from('org_dept_position')
    .select('*', { count: 'exact' });

  // 添加查询条件
  if (org_name && dept_name && position_name && org_name === dept_name && dept_name === position_name) {
    // 处理通用搜索框的情况：OR 匹配
    const searchStr = `*${org_name}*`;
    query = query.or(`org_name.ilike.${searchStr},dept_name.ilike.${searchStr},position_name.ilike.${searchStr}`);
  } else {
    // 处理精确筛选或树形图跳转的情况：AND 匹配
    if (org_name) {
      query = query.ilike('org_name', `%${org_name}%`);
    }
    if (dept_name) {
      query = query.ilike('dept_name', `%${dept_name}%`);
    }
    if (position_name) {
      query = query.ilike('position_name', `%${position_name}%`);
    }
  }
  if (planned_count_min !== undefined) {
    query = query.gte('planned_count', planned_count_min);
  }
  if (planned_count_max !== undefined) {
    query = query.lte('planned_count', planned_count_max);
  }
  if (actual_count_min !== undefined) {
    query = query.gte('actual_count', actual_count_min);
  }
  if (actual_count_max !== undefined) {
    query = query.lte('actual_count', actual_count_max);
  }

  // 分页
  const from = (page - 1) * page_size;
  const to = from + page_size - 1;
  query = query.range(from, to);

  // 排序
  if (sort_field === 'created_at' || !sort_field) {
    // 默认排序：按组织、部门、岗位排序号
    query = query.order('org_sort_order', { ascending: true })
      .order('dept_sort_order', { ascending: true })
      .order('position_sort_order', { ascending: true });
  } else if (sort_field) {
    query = query.order(sort_field, { ascending: sort_order === 'asc' });
  }

  const { data, error, count } = await query;

  if (error) {
    throw new Error(`查询岗位编制失败: ${error.message}`);
  }

  return {
    data: data || [],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size)
  };
}

// 创建岗位编制
export async function createStaffingPosition(position: Omit<OrgDeptPosition, 'id' | 'created_at' | 'updated_at'>): Promise<OrgDeptPosition> {
  const { data, error } = await supabase
    .from('org_dept_position')
    .insert(position)
    .select()
    .maybeSingle();

  if (error) {
    throw new Error(`创建岗位编制失败: ${error.message}`);
  }

  if (!data) {
    throw new Error('创建岗位编制失败：未返回数据');
  }

  invalidateStaffingCache();
  return data;
}

// 更新岗位编制
export async function updateStaffingPosition(id: string, updates: Partial<Omit<OrgDeptPosition, 'id' | 'created_at' | 'updated_at'>>): Promise<OrgDeptPosition> {
  const { data, error } = await supabase
    .from('org_dept_position')
    .update(updates)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    throw new Error(`更新岗位编制失败: ${error.message}`);
  }

  if (!data) {
    throw new Error('更新岗位编制失败：未返回数据');
  }

  // 同步更新岗位设置表 (如果编制数或名称有变动)
  if (updates.planned_count !== undefined || updates.position_name) {
    // 1. 先找到对应的公司 ID
    const { data: company } = await supabase
      .from('company_basic_info')
      .select('id')
      .eq('company_full_name', data.org_name)
      .maybeSingle();
    
    if (company) {
      // 2. 找到对应的部门 ID
      const { data: dept } = await supabase
        .from('department_info')
        .select('id')
        .eq('company_id', company.id)
        .eq('department_name', data.dept_name)
        .maybeSingle();
      
      if (dept) {
        // 3. 更新对应的岗位
        await supabase
          .from('position_setup')
          .update({
            position_name: data.position_name,
            staffing_quota: data.planned_count
          })
          .eq('department_id', dept.id)
          .eq('position_name', updates.position_name || data.position_name);
      }
    }
  }

  return data;
}


// 批量更新岗位编制
export async function batchUpdateStaffingPositions(positions: OrgDeptPosition[]): Promise<void> {
  if (!positions || positions.length === 0) return;

  // 1. 批量准备数据
  // 将数据分为更新和新增
  const updates = positions.filter(p => !String(p.id).startsWith('new-')).map(p => {
    const { created_at, updated_at, ...rest } = p;
    return { ...rest, updated_at: new Date().toISOString() };
  });
  
  const inserts = positions.filter(p => String(p.id).startsWith('new-')).map(p => {
    const { id, created_at, updated_at, ...rest } = p;
    return { ...rest };
  });

  // 2. 执行操作
  if (updates.length > 0) {
    const { error: updateError } = await supabase
      .from('org_dept_position')
      .upsert(updates, { onConflict: 'id' });
    if (updateError) throw new Error(`更新失败: ${updateError.message}`);
  }

  if (inserts.length > 0) {
    const { error: insertError } = await supabase
      .from('org_dept_position')
      .insert(inserts);
    if (insertError) throw new Error(`新增失败: ${insertError.message}`);
  }

  // 3. 异步同步岗位设置表 (仅对有岗位名称和编制的数据进行同步)
  // 为了极致性能，我们只同步岗位名称不为空的数据
  const validPositions = positions.filter(p => p.position_name && p.org_name && p.dept_name);
  if (validPositions.length === 0) {
    invalidateStaffingCache();
    return;
  }

  const orgNames = [...new Set(validPositions.map(p => p.org_name))];
  const { data: companies } = await supabase
    .from('company_basic_info')
    .select('id, company_full_name')
    .in('company_full_name', orgNames);

  if (companies && companies.length > 0) {
    const companyMap = new Map(companies.map(c => [c.company_full_name, c.id]));
    
    // 找出所有的部门
    const { data: depts } = await supabase
      .from('department_info')
      .select('id, department_name, company_id')
      .in('company_id', companies.map(c => c.id));
      
    if (depts && depts.length > 0) {
      const deptMap = new Map(depts.map(d => [`${d.company_id}_${d.department_name}`, d.id]));
      
      // 找出所有相关的岗位设置记录，一次性更新
      const deptIds = depts.map(d => d.id);
      const { data: existingPosSetups } = await supabase
        .from('position_setup')
        .select('id, department_id, position_name')
        .in('department_id', deptIds);
        
      if (existingPosSetups) {
        const posSetupMap = new Map(existingPosSetups.map(ps => [`${ps.department_id}_${ps.position_name}`, ps.id]));
        
        const posUpsertData = validPositions.map(pos => {
          const companyId = companyMap.get(pos.org_name);
          const deptId = companyId ? deptMap.get(`${companyId}_${pos.dept_name}`) : null;
          const setupId = deptId ? posSetupMap.get(`${deptId}_${pos.position_name}`) : null;
          
          if (setupId) {
            return {
              id: setupId,
              staffing_quota: pos.planned_count,
              updated_at: new Date().toISOString()
            };
          }
          return null;
        }).filter(p => p !== null);
        
        if (posUpsertData.length > 0) {
          const { error: posUpsertError } = await supabase
            .from('position_setup')
            .upsert(posUpsertData as any);
          if (posUpsertError) console.error('同步岗位设置失败:', posUpsertError.message);
        }
      }
    }
  }

  invalidateStaffingCache();
}

// 删除岗位编制
export async function deleteStaffingPosition(id: string): Promise<void> {
  // 获取岗位名称和部门名称以检查人员
  const { data: posData } = await supabase
    .from('org_dept_position')
    .select('org_name, dept_name, position_name')
    .eq('id', id)
    .maybeSingle();

  if (posData) {
    const { data: personnel } = await supabase
      .from('person')
      .select('id')
      .eq('company_name', posData.org_name)
      .eq('department', posData.dept_name)
      .eq('current_position', posData.position_name)
      .is('deleted_at', null)
      .limit(1);

    if (personnel && personnel.length > 0) {
      throw new Error('该岗位下存在在职人员,无法删除');
    }
  }

  const { error } = await supabase
    .from('org_dept_position')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除岗位编制失败: ${error.message}`);
  }
  invalidateStaffingCache();
}

// 清空所有岗位编制数据（仅管理员）
export async function deleteAllStaffingData(operator: Profile): Promise<void> {
  const { error } = await supabase
    .from('org_dept_position')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000'); // 删除所有记录

  if (error) {
    throw new Error(`清空岗位编制失败: ${error.message}`);
  }

  // 记录日志
  await supabase.from('operation_log').insert({
    operator_id: operator.id,
    operator_name: operator.full_name,
    operation_type: '清空',
    operation_object: '岗位编制',
    operation_detail: '执行了全量岗位编制数据清空操作'
  });
  invalidateStaffingCache();
}

// 批量删除岗位编制
export async function batchDeleteStaffingPositions(ids: string[]): Promise<void> {
  const { error } = await supabase
    .from('org_dept_position')
    .delete()
    .in('id', ids);

  if (error) {
    throw new Error(`批量删除岗位编制失败: ${error.message}`);
  }
  invalidateStaffingCache();
}

// 获取所有岗位编制 ID（用于全选）
export async function getAllStaffingPositionIds(): Promise<string[]> {
  const { data, error } = await supabase
    .from('org_dept_position')
    .select('id');

  if (error) {
    throw new Error(`获取岗位编制 ID 失败: ${error.message}`);
  }

  return (data || []).map(p => p.id);
}


// 更新岗位编制排序
export async function updateStaffingSortOrder(type: 'org' | 'dept' | 'position', updates: { id?: string; name?: string; sort_order: number; parent_name?: string }[]): Promise<void> {
  if (type === 'position') {
    const promises = updates.map(u => 
      supabase
        .from('org_dept_position')
        .update({ position_sort_order: u.sort_order })
        .eq('id', u.id!)
    );
    const results = await Promise.all(promises);
    const errors = results.filter(r => r.error);
    if (errors.length > 0) throw new Error(`更新岗位排序失败: ${errors[0].error?.message}`);
  } else if (type === 'dept') {
    // 部门排序，需要指定所属组织
    const promises = updates.map(u => 
      supabase
        .from('org_dept_position')
        .update({ dept_sort_order: u.sort_order })
        .eq('org_name', u.parent_name!)
        .eq('dept_name', u.name!)
    );
    const results = await Promise.all(promises);
    const errors = results.filter(r => r.error);
    if (errors.length > 0) throw new Error(`更新部门排序失败: ${errors[0].error?.message}`);
  } else if (type === 'org') {
    // 组织排序
    const promises = updates.map(u => 
      supabase
        .from('org_dept_position')
        .update({ org_sort_order: u.sort_order })
        .eq('org_name', u.name!)
    );
    const results = await Promise.all(promises);
    const errors = results.filter(r => r.error);
    if (errors.length > 0) throw new Error(`更新组织排序失败: ${errors[0].error?.message}`);
  }
  invalidateStaffingCache();
}


// 生成树形统计数据
let treeDataCache: TreeNode[] | null = null;
let lastTreeFetchTime = 0;
const CACHE_DURATION = 30 * 1000; // 30 seconds cache

export async function getStaffingTreeData(forceRefresh = false): Promise<TreeNode[]> {
  const now = Date.now();
  if (!forceRefresh && treeDataCache && (now - lastTreeFetchTime < CACHE_DURATION)) {
    console.log('getStaffingTreeData: Returning cached data');
    return treeDataCache;
  }

  console.log('getStaffingTreeData: Starting optimized data fetch...');
  try {
    const [companiesRes, departmentsRes, staffingRes, positionsRes, personsRes] = await Promise.all([
      supabase.from('company_basic_info').select('*').order('sort_order', { ascending: true }),
      supabase.from('department_info').select('*').order('sort_order', { ascending: true }),
      supabase.from('org_dept_position').select('*'),
      supabase.from('position_setup').select('*').order('sort_order', { ascending: true }),
      supabase.from('person').select('company_name, department, current_position').eq('person_status', '在职').is('deleted_at', null)
    ]);

    const companies = companiesRes.data || [];
    const departments = departmentsRes.data || [];
    const staffingPositions = staffingRes.data || [];
    const positionsSetup = positionsRes.data || [];
    const personsData = personsRes.data || [];

    // 1. 建立索引以提高查找速度
    const deptsByCompanyId = new Map<string, typeof departments>();
    departments.forEach(d => {
      const list = deptsByCompanyId.get(d.company_id) || [];
      list.push(d);
      deptsByCompanyId.set(d.company_id, list);
    });

    const positionsByDeptId = new Map<string, typeof positionsSetup>();
    positionsSetup.forEach(p => {
      const list = positionsByDeptId.get(p.department_id) || [];
      list.push(p);
      positionsByDeptId.set(p.department_id, list);
    });

    const staffingByOrgAndDept = new Map<string, typeof staffingPositions>();
    staffingPositions.forEach(p => {
      const key = `${p.org_name || ''}-${p.dept_name || ''}`;
      const list = staffingByOrgAndDept.get(key) || [];
      list.push(p);
      staffingByOrgAndDept.set(key, list);
    });

    const personsByOrg = new Map<string, typeof personsData>();
    const personsByOrgAndDept = new Map<string, typeof personsData>();
    const personsByOrgDeptAndPos = new Map<string, typeof personsData>();

    personsData.forEach(p => {
      const orgKey = p.company_name || '';
      const deptKey = `${orgKey}-${p.department || ''}`;
      const posKey = `${deptKey}-${p.current_position || ''}`;

      const orgList = personsByOrg.get(orgKey) || [];
      orgList.push(p);
      personsByOrg.set(orgKey, orgList);

      const deptList = personsByOrgAndDept.get(deptKey) || [];
      deptList.push(p);
      personsByOrgAndDept.set(deptKey, deptList);

      const posList = personsByOrgDeptAndPos.get(posKey) || [];
      posList.push(p);
      personsByOrgDeptAndPos.set(posKey, posList);
    });

    // 2. 收集所有单位名称
    const allOrgNames = new Set<string>();
    companies.forEach(c => c.company_full_name && allOrgNames.add(c.company_full_name.trim()));
    staffingPositions.forEach(p => p.org_name && allOrgNames.add(p.org_name.trim()));
    personsData.forEach(p => p.company_name && allOrgNames.add(p.company_name.trim()));

    if (allOrgNames.size === 0) return [];

    // 3. 构建树
    const tree: TreeNode[] = Array.from(allOrgNames).map(orgName => {
      const company = companies.find(c => (c.company_full_name || '').trim() === orgName);
      const companyId = company?.id;
      const companyPersons = personsByOrg.get(orgName) || [];
      
      const companyDeptNames = new Set<string>();
      if (companyId) {
        (deptsByCompanyId.get(companyId) || []).forEach(d => d.department_name && companyDeptNames.add(d.department_name.trim()));
      }
      staffingPositions.forEach(p => {
        if ((p.org_name || '').trim() === orgName && p.dept_name) {
          companyDeptNames.add(p.dept_name.trim());
        }
      });
      companyPersons.forEach(p => p.department && companyDeptNames.add(p.department.trim()));

      const deptNodes = Array.from(companyDeptNames).map(deptName => {
        const deptKey = `${orgName}-${deptName}`;
        const dept = departments.find(d => (d.department_name || '').trim() === deptName && (companyId ? d.company_id === companyId : true));
        const deptId = dept?.id;
        const deptPersons = personsByOrgAndDept.get(deptKey) || [];
        
        const deptPosNames = new Set<string>();
        if (deptId) {
          (positionsByDeptId.get(deptId) || []).forEach(p => p.position_name && deptPosNames.add(p.position_name.trim()));
        }
        (staffingByOrgAndDept.get(deptKey) || []).forEach(p => p.position_name && deptPosNames.add(p.position_name.trim()));
        deptPersons.forEach(p => p.current_position && deptPosNames.add(p.current_position.trim()));

        const positionNodes = Array.from(deptPosNames).map(posName => {
          const posKey = `${orgName}-${deptName}-${posName}`;
          const pos = positionsSetup.find(p => (p.position_name || '').trim() === posName && (deptId ? p.department_id === deptId : true));
          const posPersons = personsByOrgDeptAndPos.get(posKey) || [];
          
          const staffingRecord = (staffingByOrgAndDept.get(deptKey) || []).find(p => (p.position_name || '').trim() === posName);
          const plannedCount = staffingRecord ? (staffingRecord.planned_count || 0) : (pos?.staffing_quota || 0);

          return {
            id: pos?.id || `${orgName}-${deptName}-${posName}`,
            name: posName,
            type: 'position' as const,
            actual_count: posPersons.length,
            planned_count: plannedCount,
            org_name: orgName,
            dept_name: deptName,
            position_name: posName,
            sort_order: pos?.sort_order || 999
          };
        }).sort((a, b) => (a.sort_order || 999) - (b.sort_order || 999));

        return {
          id: deptId || deptKey,
          name: deptName,
          type: 'dept' as const,
          actual_count: deptPersons.length,
          planned_count: positionNodes.reduce((acc, p) => acc + (p.planned_count || 0), 0),
          org_name: orgName,
          dept_name: deptName,
          children: positionNodes,
          sort_order: dept?.sort_order || 999
        };
      }).sort((a, b) => (a.sort_order || 999) - (b.sort_order || 999));

      return {
        id: companyId || orgName,
        name: orgName,
        type: 'org' as const,
        actual_count: companyPersons.length,
        planned_count: deptNodes.reduce((acc, d) => acc + (d.planned_count || 0), 0),
        org_name: orgName,
        children: deptNodes,
        sort_order: company?.sort_order || 999
      };
    }).sort((a, b) => (a.sort_order || 999) - (b.sort_order || 999));

    treeDataCache = tree;
    lastTreeFetchTime = now;
    return tree;
  } catch (error: any) {
    console.error('getStaffingTreeData error:', error);
    throw error;
  }
}

export function invalidateStaffingCache() {
  lastTreeFetchTime = 0;
  treeDataCache = null;
}

// 更新组织排序
export async function updateOrganizationsSortOrder(sortData: { id: string, sort_order: number }[]): Promise<void> {
  const updates = sortData
    .filter(item => item.id.length > 20)
    .map(item => supabase.from('company_basic_info').update({ sort_order: item.sort_order }).eq('id', item.id));
  
  await Promise.all(updates);
  invalidateStaffingCache();
}

// 更新部门排序
export async function updateDepartmentsSortOrder(sortData: { id: string, sort_order: number }[]): Promise<void> {
  const updates = sortData
    .filter(item => item.id.length > 20)
    .map(item => supabase.from('department_info').update({ sort_order: item.sort_order }).eq('id', item.id));
    
  await Promise.all(updates);
  invalidateStaffingCache();
}

// 更新岗位排序
export async function updatePositionsSortOrder(sortData: { id: string, sort_order: number }[]): Promise<void> {
  const updates = sortData
    .filter(item => item.id.length > 20)
    .map(item => supabase.from('org_dept_position').update({ position_sort_order: item.sort_order }).eq('id', item.id));
    
  await Promise.all(updates);
  invalidateStaffingCache();
}


// 批量导入岗位编制
export async function bulkImportStaffingPositions(
  data: Array<{
    org_name: string;
    dept_name: string;
    position_name: string;
    planned_count: number;
    actual_count: number;
  }>
): Promise<{ success: number; failed: number; errors: string[] }> {
  let success = 0;
  let failed = 0;
  const errors: string[] = [];

  for (let i = 0; i < data.length; i++) {
    const item = data[i];
    try {
      // 检查是否已存在
      const { data: existing, error: queryError } = await supabase
        .from('org_dept_position')
        .select('id')
        .eq('org_name', item.org_name)
        .eq('dept_name', item.dept_name)
        .eq('position_name', item.position_name)
        .maybeSingle();

      if (queryError) {
        throw new Error(queryError.message);
      }

      if (existing) {
        // 更新现有记录
        const { error: updateError } = await supabase
          .from('org_dept_position')
          .update({
            planned_count: item.planned_count,
            actual_count: item.actual_count
          })
          .eq('id', existing.id);

        if (updateError) {
          throw new Error(updateError.message);
        }
      } else {
        // 新增记录
        const { error: insertError } = await supabase
          .from('org_dept_position')
          .insert(item);

        if (insertError) {
          throw new Error(insertError.message);
        }
      }

      success++;
    } catch (error) {
      failed++;
      errors.push(`第 ${i + 1} 行：${(error as Error).message}`);
    }
  }

  invalidateStaffingCache();
  return { success, failed, errors };
}

// ==================== 筛选视图管理 ====================

/**
 * 获取用户的所有筛选视图
 */
export async function getFilterViews(userId: string): Promise<FilterView[]> {
  const { data, error } = await supabase
    .from('filter_views')
    .select('*')
    .eq('user_id', userId)
    .order('sort_order', { ascending: true })
    .order('updated_at', { ascending: false });

  if (error) throw new Error(`获取筛选视图失败: ${error.message}`);
  return data || [];
}

/**
 * 创建筛选视图
 */
export async function createFilterView(view: Omit<FilterView, 'id' | 'created_at' | 'updated_at' | 'sort_order'> & { sort_order?: number }): Promise<FilterView> {
  const { data, error } = await supabase
    .from('filter_views')
    .insert(view)
    .select()
    .single();

  if (error) throw new Error(`创建筛选视图失败: ${error.message}`);
  return data;
}

/**
 * 更新筛选视图
 */
export async function updateFilterView(id: string, updates: Partial<Omit<FilterView, 'id' | 'user_id' | 'created_at' | 'updated_at'>>): Promise<FilterView> {
  const { data, error } = await supabase
    .from('filter_views')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(`更新筛选视图失败: ${error.message}`);
  return data;
}

/**
 * 批量更新筛选视图顺序
 */
export async function batchUpdateFilterViewOrder(updates: { id: string, sort_order: number }[]): Promise<void> {
  // Supabase doesn't have a built-in batch update for different values easily without RPC
  // For small number of views, we can do it in a loop or use a single update if it's the same value
  // Given typical user has < 20 views, loop is okay, but RPC is better.
  // Let's use loop for simplicity as we are already using single updates for other things.
  for (const update of updates) {
    await supabase.from('filter_views').update({ sort_order: update.sort_order }).eq('id', update.id);
  }
}

/**
 * 删除筛选视图
 */
export async function deleteFilterView(id: string): Promise<void> {
  const { error } = await supabase
    .from('filter_views')
    .delete()
    .eq('id', id);

  if (error) throw new Error(`删除筛选视图失败: ${error.message}`);
}

/**
 * 切换常用标记
 */
export async function toggleFavoriteFilterView(id: string, isFavorite: boolean): Promise<FilterView> {
  return updateFilterView(id, { is_favorite: isFavorite });
}

// ==================== 人员变动管理 API ====================

/**
 * 查询人员变动记录
 */
export async function queryPersonnelChanges(params: PersonnelChangeQueryParams): Promise<{
  data: PersonnelChange[];
  total: number;
}> {
  const {
    change_type,
    person_name,
    approval_status,
    from_company,
    to_company,
    from_department,
    to_department,
    effective_date_start,
    effective_date_end,
    application_date_start,
    application_date_end,
    page = 1,
    page_size = 20,
    sort_field = 'created_at',
    sort_order = 'desc'
  } = params;

  let query = supabase
    .from('personnel_change')
    .select('*', { count: 'exact' });

  // 筛选条件
  if (change_type) query = query.eq('change_type', change_type);
  if (person_name) query = query.ilike('person_name', `%${person_name}%`);
  if (approval_status) query = query.eq('approval_status', approval_status);
  if (from_company) query = query.eq('from_company', from_company);
  if (to_company) query = query.eq('to_company', to_company);
  if (from_department) query = query.eq('from_department', from_department);
  if (to_department) query = query.eq('to_department', to_department);
  if (effective_date_start) query = query.gte('effective_date', effective_date_start);
  if (effective_date_end) query = query.lte('effective_date', effective_date_end);
  if (application_date_start) query = query.gte('application_date', application_date_start);
  if (application_date_end) query = query.lte('application_date', application_date_end);

  // 排序
  query = query.order(sort_field, { ascending: sort_order === 'asc' });

  // 分页
  const from = (page - 1) * page_size;
  const to = from + page_size - 1;
  query = query.range(from, to);

  const { data, error, count } = await query;

  if (error) {
    throw new Error(`查询人员变动记录失败: ${error.message}`);
  }

  return {
    data: data || [],
    total: count || 0
  };
}

/**
 * 创建人员变动记录
 */
export async function createPersonnelChange(
  change: Omit<PersonnelChange, 'id' | 'created_at' | 'updated_at'>
): Promise<PersonnelChange> {
  const { data, error } = await supabase
    .from('personnel_change')
    .insert(change)
    .select()
    .single();

  if (error) {
    throw new Error(`创建人员变动记录失败: ${error.message}`);
  }

  return data;
}

/**
 * 批量创建人员变动记录
 */
export async function batchCreatePersonnelChanges(
  changes: Omit<PersonnelChange, 'id' | 'created_at' | 'updated_at'>[]
): Promise<void> {
  const { error } = await supabase
    .from('personnel_change')
    .insert(changes);

  if (error) {
    throw new Error(`批量创建人员变动记录失败: ${error.message}`);
  }
}


/**
 * 更新人员变动记录
 */
export async function updatePersonnelChange(
  id: string,
  updates: Partial<PersonnelChange>
): Promise<PersonnelChange> {
  const { data, error } = await supabase
    .from('personnel_change')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新人员变动记录失败: ${error.message}`);
  }

  return data;
}

/**
 * 删除人员变动记录
 */
export async function deletePersonnelChange(id: string): Promise<void> {
  const { error } = await supabase
    .from('personnel_change')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除人员变动记录失败: ${error.message}`);
  }
}

/**
 * 批量删除人员变动记录
 */
export async function batchDeletePersonnelChanges(ids: string[]): Promise<void> {
  const { error } = await supabase
    .from('personnel_change')
    .delete()
    .in('id', ids);

  if (error) {
    throw new Error(`批量删除人员变动记录失败: ${error.message}`);
  }
}

/**
 * 获取人员变动统计数据
 */
export async function getPersonnelChangeStats(params?: {
  start_date?: string;
  end_date?: string;
  company?: string;
}): Promise<PersonnelChangeStats> {
  const { start_date, end_date, company } = params || {};

  // 构建基础查询
  let query = supabase.from('personnel_change').select('*');

  if (start_date) query = query.gte('effective_date', start_date);
  if (end_date) query = query.lte('effective_date', end_date);
  if (company) query = query.eq('to_company', company);

  const { data, error } = await query;

  if (error) {
    throw new Error(`获取人员变动统计数据失败: ${error.message}`);
  }

  const changes = data || [];

  // 按变动类型统计
  const by_type: Record<string, number> = {};
  changes.forEach(change => {
    by_type[change.change_type] = (by_type[change.change_type] || 0) + 1;
  });

  // 按审批状态统计
  const by_status: Record<string, number> = {};
  changes.forEach(change => {
    by_status[change.approval_status] = (by_status[change.approval_status] || 0) + 1;
  });

  // 按月份统计
  const by_month_map: Record<string, number> = {};
  changes.forEach(change => {
    const month = change.effective_date.substring(0, 7); // YYYY-MM
    by_month_map[month] = (by_month_map[month] || 0) + 1;
  });
  const by_month = Object.entries(by_month_map)
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => a.month.localeCompare(b.month));

  // 最近的变动记录（取前10条）
  const recent_changes = changes
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 10);

  return {
    total_count: changes.length,
    by_type: by_type as Record<ChangeType, number>,
    by_status: by_status as Record<PersonnelChangeApprovalStatus, number>,
    by_month,
    recent_changes
  };
}

/**
 * 审批人员变动记录
 */
export async function approvePersonnelChange(
  id: string,
  approved: boolean,
  comment?: string
): Promise<PersonnelChange> {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData?.user?.id;

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', userId)
    .single();

  const updates: Partial<PersonnelChange> = {
    approval_status: approved ? '已批准' : '已驳回',
    approval_date: new Date().toISOString().split('T')[0],
    approver_id: userId,
    approver_name: profile?.full_name,
    approval_comment: comment
  };

  return updatePersonnelChange(id, updates);
}

/**
 * 标记变动为已生效
 */
export async function markPersonnelChangeEffective(id: string): Promise<any> {
  const { data, error } = await supabase.functions.invoke('apply-personnel-change', {
    body: { change_id: id }
  });

  if (error) {
    const errorMsg = await error?.context?.text();
    throw new Error(errorMsg || error.message || '执行人员变动生效失败');
  }

  return data;
}

/**
 * 批量标记变动为已生效
 */
export async function batchMarkPersonnelChangesEffective(ids: string[]): Promise<any> {
  const { data, error } = await supabase.functions.invoke('apply-personnel-change', {
    body: { change_ids: ids }
  });

  if (error) {
    const errorMsg = await error?.context?.text();
    throw new Error(errorMsg || error.message || '批量执行人员变动生效失败');
  }

  return data;
}

/**
 * 查询导入历史记录
 */
export async function queryImportHistory(): Promise<ImportHistory[]> {
  const { data, error } = await supabase
    .from('import_history')
    .select('*, profiles(full_name)')
    .order('import_time', { ascending: false });

  if (error) throw error;
  return data || [];
}

/**
 * 创建导入历史记录
 */
export async function createImportHistory(params: Partial<ImportHistory>): Promise<ImportHistory> {
  const { data, error } = await supabase
    .from('import_history')
    .insert({
      ...params,
      import_time: new Date().toISOString()
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * 撤销导入批次
 */
export async function revertImportBatch(batchId: string): Promise<any> {
  const { data, error } = await supabase.functions.invoke('revert-import', {
    body: { batch_id: batchId }
  });

  if (error) {
    const errorMsg = await error?.context?.text();
    throw new Error(errorMsg || error.message || '执行撤销导入失败');
  }

  return data;
}

/**
 * 撤回人员变动记录
 */
export async function withdrawPersonnelChange(id: string): Promise<PersonnelChange> {
  return updatePersonnelChange(id, { approval_status: '已撤回' });
}

/**
 * 获取所有唯一的单位名称（从定编管理表）
 */

/**
 * 记录操作日志助手函数
 */
export async function recordOperation(params: {
  userId?: string;
  type: OperationType;
  object: string;
  detail?: string;
  personId?: string;
}) {
  if (!params.userId) return;

  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', params.userId)
      .single();

    await supabase.from('operation_log').insert({
      operator_id: params.userId,
      operator_name: profile?.full_name || '未知用户',
      operation_type: params.type,
      operation_object: params.object,
      operation_detail: params.detail,
      person_id: params.personId,
      operation_time: new Date().toISOString()
    });
  } catch (error) {
    console.error('记录操作日志失败:', error);
  }
}

/**
 * 获取指定人员的动态记录
 */
export async function getPersonActivityLogs(personId: string): Promise<OperationLog[]> {
  const { data, error } = await supabase
    .from('operation_log')
    .select('*')
    .eq('person_id', personId)
    .order('operation_time', { ascending: false });

  if (error) {
    console.error('获取人员动态记录失败:', error);
    return [];
  }

  return data || [];
}

export async function getStaffingOrgs(): Promise<string[]> {
  const { data, error } = await supabase
    .from('org_dept_position')
    .select('org_name')
    .order('org_sort_order', { ascending: true });

  if (error) throw new Error(`获取单位列表失败: ${error.message}`);
  
  const orgs = Array.from(new Set(data.map(item => item.org_name))).filter(Boolean);
  return orgs;
}

/**
 * 获取指定单位下的所有部门名称（从定编管理表）
 */
export async function getStaffingDepts(orgName: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('org_dept_position')
    .select('dept_name')
    .eq('org_name', orgName)
    .order('dept_sort_order', { ascending: true });

  if (error) throw new Error(`获取部门列表失败: ${error.message}`);

  const depts = Array.from(new Set(data.map(item => item.dept_name?.trim()))).filter(Boolean);
  return depts;
}

/**
 * 获取指定单位和部门下的所有岗位名称（从定编管理表）
 */
export async function getStaffingPositions(orgName: string, deptName: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('org_dept_position')
    .select('position_name')
    .eq('org_name', orgName)
    .eq('dept_name', deptName)
    .order('position_sort_order', { ascending: true });

  if (error) throw new Error(`获取岗位列表失败: ${error.message}`);

  const positions = Array.from(new Set(data.map(item => item.position_name))).filter(Boolean);
  return positions;
}

/**
 * 岗位编制模块 API
 */

export async function getJobDescriptions(params?: { org_name?: string; dept_name?: string }): Promise<JobDescription[]> {
  let query = supabase
    .from('job_description')
    .select('*');

  if (params?.org_name && params.org_name !== 'all') {
    query = query.eq('org_name', params.org_name);
  }
  if (params?.dept_name && params.dept_name !== 'all') {
    query = query.eq('dept_name', params.dept_name);
  }

  const { data, error } = await query.order('created_at', { ascending: false });

  if (error) throw new Error(`获取岗位编制列表失败: ${error.message}`);
  return data || [];
}

export async function getJobDescriptionById(id: string): Promise<JobDescription | null> {
  const { data, error } = await supabase
    .from('job_description')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(`获取岗位编制详情失败: ${error.message}`);
  return data;
}

export async function upsertJobDescription(job: Partial<JobDescription>): Promise<JobDescription> {
  // Ensure we have position_name, org_name, dept_name for new records
  const { data, error } = await supabase
    .from('job_description')
    .upsert({
      ...job,
      updated_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) throw new Error(`保存岗位编制失败: ${error.message}`);
  return data;
}

export async function deleteJobDescription(id: string): Promise<void> {
  const { error } = await supabase
    .from('job_description')
    .delete()
    .eq('id', id);

  if (error) throw new Error(`删除岗位编制失败: ${error.message}`);
}

export async function batchDeleteJobDescriptions(ids: string[]): Promise<void> {
  const { error } = await supabase
    .from('job_description')
    .delete()
    .in('id', ids);

  if (error) throw new Error(`批量删除岗位编制失败: ${error.message}`);
}

export async function getJobChangeHistory(jobId?: string): Promise<JobChangeHistory[]> {
  let query = supabase.from('job_change_history').select('*');
  if (jobId) {
    query = query.eq('job_id', jobId);
  }
  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw new Error(`获取变更历史失败: ${error.message}`);
  return data || [];
}

export async function getAllStaffingContexts(): Promise<{ org_name: string; dept_name: string; position_name: string }[]> {
  const { data, error } = await supabase
    .from('org_dept_position')
    .select('org_name, dept_name, position_name');

  if (error) throw new Error(`获取组织架构上下文失败: ${error.message}`);
  return data || [];
}

export async function getAllStaffingPositionNames(): Promise<string[]> {
  const { data, error } = await supabase
    .from('org_dept_position')
    .select('position_name');

  if (error) throw new Error(`获取组织架构岗位列表失败: ${error.message}`);
  
  return Array.from(new Set(data.map(item => item.position_name))).filter(Boolean).sort();
}




/**
 * 组织部门概况 API
 */
export async function getOrgDeptOverview(orgName: string, deptName: string | null = null): Promise<OrgDeptOverview | null> {
  const query = supabase
    .from('org_dept_overview')
    .select('*')
    .eq('org_name', orgName);
    
  if (deptName) {
    query.eq('dept_name', deptName);
  } else {
    query.is('dept_name', null);
  }
  
  const { data, error } = await query.maybeSingle();
  
  if (error) {
    if (error.code === 'PGRST116') return null; // Not found is okay
    throw new Error(`获取组织部门概况失败: ${error.message}`);
  }
  return data;
}

export async function upsertOrgDeptOverview(overview: any): Promise<OrgDeptOverview> {
  const { data, error } = await supabase
    .from('org_dept_overview')
    .upsert(overview, { onConflict: 'org_name,dept_name' })
    .select()
    .single();
    
  if (error) throw new Error(`保存组织部门概况失败: ${error.message}`);
  return data;
}

export async function batchUpsertOrgDeptOverviews(overviews: any[]): Promise<void> {
  const { error } = await supabase
    .from('org_dept_overview')
    .upsert(overviews, { onConflict: 'org_name,dept_name' });
    
  if (error) throw new Error(`批量保存组织部门概况失败: ${error.message}`);
}


export async function deleteOrgDeptOverview(id: string): Promise<void> {
  const { error } = await supabase
    .from('org_dept_overview')
    .delete()
    .eq('id', id);

  if (error) throw error;
}


export async function getAllOrgDeptOverviews(): Promise<OrgDeptOverview[]> {
  const { data, error } = await supabase
    .from('org_dept_overview')
    .select('*');
    
  if (error) throw new Error(`获取所有组织部门概况失败: ${error.message}`);
  return data || [];
}

/**
 * 薪酬管理 API
 */

// 查询薪酬预算列表
export async function querySalaryBudgets(params: SalaryBudgetQueryParams): Promise<PaginatedResult<SalaryBudget>> {
  const {
    budget_year,
    org_unit,
    page = 1,
    page_size = 20
  } = params;

  let query = supabase
    .from('salary_budget')
    .select('*', { count: 'exact' });

  if (budget_year) {
    query = query.eq('budget_year', budget_year);
  }
  if (org_unit && org_unit !== 'all') {
    query = query.eq('org_unit', org_unit);
  }

  query = query
    .order('budget_year', { ascending: false })
    .order('org_unit', { ascending: true })
    .range((page - 1) * page_size, page * page_size - 1);

  const { data, error, count } = await query;

  if (error) {
    throw new Error(`查询薪酬预算失败: ${error.message}`);
  }

  return {
    data: data || [],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size)
  };
}

// 新增薪酬预算
export async function createSalaryBudget(budget: Omit<SalaryBudget, 'id' | 'created_at' | 'updated_at'>): Promise<SalaryBudget> {
  const { data, error } = await supabase
    .from('salary_budget')
    .insert(sanitizeObject(budget))
    .select()
    .maybeSingle();

  if (error) {
    throw new Error(`新增薪酬预算失败: ${error.message}`);
  }
  if (!data) {
    throw new Error('新增薪酬预算失败: 未返回数据');
  }
  return data;
}

// 更新薪酬预算
export async function updateSalaryBudget(id: string, budget: Partial<SalaryBudget>): Promise<SalaryBudget> {
  const { data, error } = await supabase
    .from('salary_budget')
    .update(sanitizeObject(budget))
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    throw new Error(`更新薪酬预算失败: ${error.message}`);
  }
  if (!data) {
    throw new Error('更新薪酬预算失败: 未返回数据');
  }
  return data;
}

// 删除薪酬预算
export async function deleteSalaryBudget(id: string): Promise<void> {
  const { error } = await supabase
    .from('salary_budget')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除薪酬预算失败: ${error.message}`);
  }
}

// 查询薪酬发放记录列表
export async function querySalaryPayments(params: SalaryPaymentQueryParams): Promise<PaginatedResult<SalaryPayment>> {
  const {
    payment_year,
    payment_month,
    employee_name,
    id_card,
    org_unit,
    department,
    page = 1,
    page_size = 20
  } = params;

  let query = supabase
    .from('salary_payment')
    .select('*', { count: 'exact' });

  if (payment_year) {
    query = query.eq('payment_year', payment_year);
  }
  if (payment_month) {
    query = query.eq('payment_month', payment_month);
  }
  if (employee_name) {
    query = query.ilike('employee_name', `%${employee_name}%`);
  }
  if (id_card) {
    query = query.ilike('id_card', `%${id_card}%`);
  }
  if (org_unit && org_unit !== 'all') {
    query = query.eq('org_unit', org_unit);
  }
  if (department) {
    query = query.ilike('department', `%${department}%`);
  }

  query = query
    .order('payment_year', { ascending: false })
    .order('payment_month', { ascending: false })
    .order('employee_name', { ascending: true })
    .range((page - 1) * page_size, page * page_size - 1);

  const { data, error, count } = await query;

  if (error) {
    throw new Error(`查询薪酬发放记录失败: ${error.message}`);
  }

  return {
    data: data || [],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size)
  };
}

// 新增薪酬发放记录
export async function createSalaryPayment(payment: Omit<SalaryPayment, 'id' | 'created_at' | 'updated_at'>): Promise<SalaryPayment> {
  const { data, error } = await supabase
    .from('salary_payment')
    .insert(sanitizeObject(payment))
    .select()
    .maybeSingle();

  if (error) {
    throw new Error(`新增薪酬发放记录失败: ${error.message}`);
  }
  if (!data) {
    throw new Error('新增薪酬发放记录失败: 未返回数据');
  }
  return data;
}

// 更新薪酬发放记录
export async function updateSalaryPayment(id: string, payment: Partial<SalaryPayment>): Promise<SalaryPayment> {
  const { data, error } = await supabase
    .from('salary_payment')
    .update(sanitizeObject(payment))
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    throw new Error(`更新薪酬发放记录失败: ${error.message}`);
  }
  if (!data) {
    throw new Error('更新薪酬发放记录失败: 未返回数据');
  }
  return data;
}

// 删除薪酬发放记录
export async function deleteSalaryPayment(id: string): Promise<void> {
  const { error } = await supabase
    .from('salary_payment')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除薪酬发放记录失败: ${error.message}`);
  }
}

// 批量导入薪酬发放记录

/**
 * 获取人员最新一次薪酬发放记录
 */
export async function getLatestSalaryPaymentByPersonId(personId: string): Promise<SalaryPayment | null> {
  if (!isValidUUID(personId)) return null;
  const { data, error } = await supabase
    .from('salary_payment')
    .select('*')
    .eq('person_id', personId)
    .order('payment_year', { ascending: false })
    .order('payment_month', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error('获取最新薪酬记录失败:', error);
    return null;
  }
  return data;
}

/**
 * 获取人员最新假勤概览
 */
export async function getLeaveSummaryByPersonId(personId: string): Promise<LeaveSummary | null> {
  if (!isValidUUID(personId)) return null;
  const currentYear = new Date().getFullYear();
  
  try {
    // 1. 获取年假额度
    const { data: quotaData } = await supabase
      .from('leave_quota')
      .select('used_days, total_days, remaining_days')
      .eq('person_id', personId)
      .eq('year', currentYear)
      .eq('leave_type', 'annual_leave')
      .maybeSingle();

    // 2. 获取所有假期统计
    const { data: records } = await supabase
      .from('leave_record')
      .select('leave_type, actual_days')
      .eq('person_id', personId)
      .gte('start_date', `${currentYear}-01-01`)
      .lte('start_date', `${currentYear}-12-31`);

    let sickDays = 0;
    let personalDays = 0;
    let annualTaken = 0;
    records?.forEach(r => {
      if (r.leave_type === 'sick_leave') sickDays += Number(r.actual_days);
      else if (r.leave_type === 'personal_leave') personalDays += Number(r.actual_days);
      else if (r.leave_type === 'annual_leave') annualTaken += Number(r.actual_days);
    });

    // 3. 尝试从原 leave_summary 获取迟到早退（保留向下兼容）
    const { data: oldSummary } = await supabase
      .from('leave_summary')
      .select('late_count, early_leave_count')
      .eq('person_id', personId)
      .eq('year', currentYear)
      .maybeSingle();

    const annualTakenVal = annualTaken || quotaData?.used_days || 0;
    const annualTotalVal = quotaData?.total_days || 0;

    return {
      id: personId,
      person_id: personId,
      year: currentYear,
      annual_leave_taken: annualTakenVal,
      annual_leave_remaining: Math.max(0, annualTotalVal - annualTakenVal),
      sick_leave_days: sickDays,
      personal_leave_days: personalDays,
      late_count: oldSummary?.late_count || 0,
      early_leave_count: oldSummary?.early_leave_count || 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
  } catch (error) {
    console.error('获取假勤概览失败:', error);
    return null;
  }
}

export async function batchImportSalaryPayments(payments: Omit<SalaryPayment, 'id' | 'created_at' | 'updated_at'>[]): Promise<{ success: number; failed: number; errors: string[] }> {
  const errors: string[] = [];
  let success = 0;
  let failed = 0;

  for (let i = 0; i < payments.length; i++) {
    try {
      const payment = payments[i];
      
      // 验证身份证号是否存在
      const { data: person } = await supabase
        .from('person')
        .select('id, name, company_name, department, current_position')
        .eq('id_card', payment.id_card)
        .maybeSingle();

      if (!person) {
        errors.push(`第 ${i + 1} 行：身份证号 ${payment.id_card} 不存在`);
        failed++;
        continue;
      }

      // 关联 person_id
      const paymentWithPerson = {
        ...payment,
        person_id: person.id,
        employee_name: person.name
      };

      await createSalaryPayment(paymentWithPerson);
      success++;
    } catch (error) {
      errors.push(`第 ${i + 1} 行：${error instanceof Error ? error.message : '未知错误'}`);
      failed++;
    }
  }

  return { success, failed, errors };
}

// 获取薪酬执行差异分析
export async function getSalaryExecutionAnalysis(year: number, orgUnit?: string): Promise<SalaryExecutionAnalysis[]> {
  // 获取预算数据
  let budgetQuery = supabase
    .from('salary_budget')
    .select('org_unit, current_year_budget')
    .eq('budget_year', year);

  if (orgUnit && orgUnit !== 'all') {
    budgetQuery = budgetQuery.eq('org_unit', orgUnit);
  }

  const { data: budgets, error: budgetError } = await budgetQuery;

  if (budgetError) {
    throw new Error(`获取预算数据失败: ${budgetError.message}`);
  }

  // 获取实际发放数据
  let paymentQuery = supabase
    .from('salary_payment')
    .select('org_unit, actual_amount')
    .eq('payment_year', year);

  if (orgUnit && orgUnit !== 'all') {
    paymentQuery = paymentQuery.eq('org_unit', orgUnit);
  }

  const { data: payments, error: paymentError } = await paymentQuery;

  if (paymentError) {
    throw new Error(`获取发放数据失败: ${paymentError.message}`);
  }

  // 汇总实际发放金额
  const actualMap = new Map<string, number>();
  (payments || []).forEach(p => {
    const current = actualMap.get(p.org_unit) || 0;
    actualMap.set(p.org_unit, current + Number(p.actual_amount));
  });

  // 构建预算映射
  const budgetMap = new Map<string, number>();
  (budgets || []).forEach(b => {
    budgetMap.set(b.org_unit, Number(b.current_year_budget));
  });

  // 合并所有组织单元
  const allOrgUnits = new Set([...budgetMap.keys(), ...actualMap.keys()]);

  const result: SalaryExecutionAnalysis[] = [];
  allOrgUnits.forEach(org => {
    const budgetAmount = budgetMap.get(org) || null;
    const actualAmount = actualMap.get(org) || 0;
    const executionRate = budgetAmount ? (actualAmount / budgetAmount) * 100 : null;
    const difference = budgetAmount ? actualAmount - budgetAmount : null;

    result.push({
      org_unit: org,
      budget_amount: budgetAmount,
      actual_amount: actualAmount,
      execution_rate: executionRate,
      difference: difference
    });
  });

  return result.sort((a, b) => a.org_unit.localeCompare(b.org_unit));
}

// 获取所有可用的组织单元（从预算和发放数据中提取）
export async function getSalaryOrgUnits(): Promise<string[]> {
  // 从预算中获取
  const { data: budgetUnits } = await supabase
    .from('salary_budget')
    .select('org_unit');
    
  // 从发放记录中获取
  const { data: paymentUnits } = await supabase
    .from('salary_payment')
    .select('org_unit');

  // 从人员表中获取单位
  const { data: personUnits } = await supabase
    .from('person')
    .select('company_name');

  const units = new Set<string>();
  (budgetUnits || []).forEach(b => b.org_unit && units.add(b.org_unit));
  (paymentUnits || []).forEach(p => p.org_unit && units.add(p.org_unit));
  (personUnits || []).forEach(p => p.company_name && units.add(p.company_name));

  return Array.from(units).sort((a, b) => a.localeCompare(b));
}


// 获取薪酬趋势分析
export async function getSalaryTrendAnalysis(orgUnit?: string): Promise<SalaryTrendData[]> {
  // 获取所有年度的发放数据
  let paymentQuery = supabase
    .from('salary_payment')
    .select('payment_year, actual_amount');

  if (orgUnit && orgUnit !== 'all') {
    paymentQuery = paymentQuery.eq('org_unit', orgUnit);
  }

  const { data: payments, error: paymentError } = await paymentQuery;

  if (paymentError) {
    throw new Error(`获取发放数据失败: ${paymentError.message}`);
  }

  // 按年度汇总
  const yearMap = new Map<number, number>();
  (payments || []).forEach(p => {
    const current = yearMap.get(p.payment_year) || 0;
    yearMap.set(p.payment_year, current + Number(p.actual_amount));
  });

  // 获取各年度在职人数
  const result: SalaryTrendData[] = [];
  for (const [year, totalSalary] of yearMap.entries()) {
    // 查询该年度在职人数
    let personQuery = supabase
      .from('person')
      .select('id', { count: 'exact', head: true })
      .eq('person_status', '在职');

    if (orgUnit && orgUnit !== 'all') {
      personQuery = personQuery.eq('company_name', orgUnit);
    }

    const { count } = await personQuery;
    const employeeCount = count || 0;
    const avgSalary = employeeCount > 0 ? totalSalary / employeeCount : null;

    result.push({
      year,
      total_salary: totalSalary,
      avg_salary: avgSalary,
      employee_count: employeeCount
    });
  }

  return result.sort((a, b) => a.year - b.year);
}

// 获取薪酬结构化汇总（树形）
export async function getSalaryStructureSummary(year: number, orgUnit?: string): Promise<SalaryStructureSummary[]> {
  // 获取该年度所有发放记录
  let paymentQuery = supabase
    .from('salary_payment')
    .select('org_unit, department, actual_amount')
    .eq('payment_year', year);

  if (orgUnit && orgUnit !== 'all') {
    paymentQuery = paymentQuery.eq('org_unit', orgUnit);
  }

  const { data: payments, error: paymentError } = await paymentQuery;

  if (paymentError) {
    throw new Error(`获取发放数据失败: ${paymentError.message}`);
  }

  // 获取该年度所有预算
  let budgetQuery = supabase
    .from('salary_budget')
    .select('org_unit, current_year_budget')
    .eq('budget_year', year);

  if (orgUnit && orgUnit !== 'all') {
    budgetQuery = budgetQuery.eq('org_unit', orgUnit);
  }

  const { data: budgets, error: budgetError } = await budgetQuery;

  // 构建预算映射
  const budgetMap = new Map<string, number>();
  (budgets || []).forEach(b => {
    budgetMap.set(b.org_unit, Number(b.current_year_budget));
  });

  // 按组织和部门汇总
  const orgMap = new Map<string, Map<string, number>>();
  (payments || []).forEach(p => {
    if (!orgMap.has(p.org_unit)) {
      orgMap.set(p.org_unit, new Map());
    }
    const deptMap = orgMap.get(p.org_unit)!;
    const current = deptMap.get(p.department) || 0;
    deptMap.set(p.department, current + Number(p.actual_amount));
  });

  // 构建树形结构
  const result: SalaryStructureSummary[] = [];
  orgMap.forEach((deptMap, orgUnit) => {
    const children: SalaryStructureSummary[] = [];
    let orgTotal = 0;

    deptMap.forEach((amount, dept) => {
      children.push({
        name: dept,
        level: 'department',
        actual_amount: amount,
        budget_amount: null
      });
      orgTotal += amount;
    });

    result.push({
      name: orgUnit,
      level: 'company',
      actual_amount: orgTotal,
      budget_amount: budgetMap.get(orgUnit) || null,
      children: children.sort((a, b) => a.name.localeCompare(b.name))
    });
  });

  return result.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * 知识库管理API
 */

// 查询知识库分类
export async function queryKBCategories(companyName?: string): Promise<KBCategory[]> {
  let query = supabase.from('kb_category').select('*').order('sort_order', { ascending: true });
  if (companyName) {
    query = query.eq('company_name', companyName);
  }
  const { data, error } = await query;
  if (error) throw new Error(`查询知识库分类失败: ${error.message}`);
  return data || [];
}

// 保存知识库分类
export async function upsertKBCategory(category: Partial<KBCategory>): Promise<KBCategory> {
  const cleanCategory = sanitizeObject(category);
  const { data, error } = await supabase.from('kb_category').upsert(cleanCategory).select().single();
  if (error) throw new Error(`保存知识库分类失败: ${error.message}`);
  return data;
}

// 删除知识库分类
export async function deleteKBCategory(id: string): Promise<void> {
  const { error } = await supabase.from('kb_category').delete().eq('id', id);
  if (error) throw new Error(`删除知识库分类失败: ${error.message}`);
}

// 查询知识文档列表
export async function queryKBDocuments(params: KBDocumentQueryParams): Promise<PaginatedResult<KBDocument>> {
  const {
    title,
    category_id,
    doc_type,
    status,
    tags,
    created_by,
    company_name,
    page = 1,
    page_size = 20,
    sort_field = 'updated_at',
    sort_order = 'desc'
  } = params;

  let query = supabase.from('kb_document').select(`
    *,
    kb_category (name),
    creator:profiles!kb_document_created_by_fkey (full_name),
    updater:profiles!kb_document_updated_by_fkey (full_name)
  `, { count: 'exact' });

  if (title) query = query.ilike('title', `%${title}%`);
  if (category_id) query = query.eq('category_id', category_id);
  if (doc_type && doc_type !== 'all') query = query.eq('doc_type', doc_type);
  if (status && status !== 'all') query = query.eq('status', status);
  if (company_name) query = query.eq('company_name', company_name);
  if (created_by) query = query.eq('created_by', created_by);
  if (tags && tags.length > 0) query = query.contains('tags', tags);

  const from = (page - 1) * page_size;
  const to = from + page_size - 1;

  const { data, error, count } = await query
    .order(sort_field, { ascending: sort_order === 'asc' })
    .range(from, to);

  if (error) throw new Error(`查询知识文档失败: ${error.message}`);

  return {
    data: (data || []) as any[],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size)
  };
}

// 获取知识文档详情
export async function getKBDocumentById(id: string): Promise<KBDocument | null> {
  const { data, error } = await supabase.from('kb_document').select(`
    *,
    kb_category (name),
    creator:profiles!kb_document_created_by_fkey (full_name),
    updater:profiles!kb_document_updated_by_fkey (full_name)
  `).eq('id', id).maybeSingle();

  if (error) throw new Error(`获取知识文档详情失败: ${error.message}`);
  return data as any;
}

// 创建知识文档
export async function createKBDocument(doc: Omit<KBDocument, 'id' | 'created_at' | 'updated_at' | 'view_count'>): Promise<KBDocument> {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData?.session?.user?.id;
  const cleanDoc = sanitizeObject({ ...doc, created_by: userId, updated_by: userId });
  
  const { data, error } = await supabase.from('kb_document').insert(cleanDoc).select().single();
  if (error) throw new Error(`创建知识文档失败: ${error.message}`);
  return data;
}

// 更新知识文档

// 获取所有人员变动记录 ID（用于全选）
export async function getAllPersonnelChangeIds(): Promise<string[]> {
  const { data, error } = await supabase
    .from('personnel_change')
    .select('id');

  if (error) {
    throw new Error(`获取变动记录 ID 失败: ${error.message}`);
  }

  return (data || []).map(p => p.id);
}

export async function updateKBDocument(id: string, doc: Partial<KBDocument>): Promise<KBDocument> {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData?.session?.user?.id;
  const cleanDoc = sanitizeObject({ ...doc, updated_by: userId });
  
  const { data, error } = await supabase.from('kb_document').update(cleanDoc).eq('id', id).select().single();
  if (error) throw new Error(`更新知识文档失败: ${error.message}`);
  return data;
}

// 删除知识文档
export async function deleteKBDocument(id: string): Promise<void> {
  const { error } = await supabase.from('kb_document').delete().eq('id', id);
  if (error) throw new Error(`删除知识文档失败: ${error.message}`);
}

// 获取文档版本历史
export async function getKBDocumentVersions(documentId: string): Promise<KBDocumentVersion[]> {
  const { data, error } = await supabase.from('kb_document_version').select(`
    *,
    profiles (full_name)
  `).eq('document_id', documentId).order('modified_at', { ascending: false });

  if (error) throw new Error(`获取文档版本失败: ${error.message}`);
  
  return (data || []).map(v => ({
    ...v,
    modified_by_name: (v as any).profiles?.full_name
  }));
}

// 创建文档版本
export async function createKBDocumentVersion(version: Omit<KBDocumentVersion, 'id' | 'modified_at'>): Promise<KBDocumentVersion> {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData?.session?.user?.id;
  const cleanVersion = sanitizeObject({ ...version, modified_by: userId });
  
  const { data, error } = await supabase.from('kb_document_version').insert(cleanVersion).select().single();
  if (error) throw new Error(`创建文档版本失败: ${error.message}`);
  return data;
}

// 上传知识库文件
export async function uploadKBFile(file: File): Promise<{ path: string, url: string }> {
  const fileName = `${Date.now()}_${file.name.replace(/[^\w.-]/g, '_')}`;
  const filePath = `kb/${fileName}`;

  const { data, error } = await supabase.storage.from('kb-files').upload(filePath, file);
  if (error) throw new Error(`上传文件失败: ${error.message}`);

  const { data: { publicUrl } } = supabase.storage.from('kb-files').getPublicUrl(filePath);
  return { path: filePath, url: publicUrl };
}

// 获取文档附件
export async function getKBDocumentAttachments(documentId: string): Promise<KBAttachment[]> {
  const { data, error } = await supabase.from('kb_attachment').select('*').eq('document_id', documentId);
  if (error) throw new Error(`获取文档附件失败: ${error.message}`);
  return data || [];
}

// 增加文档浏览量
export async function incrementKBViewCount(id: string): Promise<void> {
  // Use a simple update since we might not have RPC
  const { data: current } = await supabase.from('kb_document').select('view_count').eq('id', id).single();
  const nextCount = (current?.view_count || 0) + 1;
  await supabase.from('kb_document').update({ view_count: nextCount }).eq('id', id);
}


/**
 * 导入导出相关扩展 API
 */

// 批量导入会议档案
export async function bulkImportMeetings(
  meetings: (Partial<MeetingArchive> & { materials?: Partial<MeetingMaterial>[], executions?: Partial<MeetingExecution>[] })[],
  mode: 'append' | 'overwrite',
  onProgress?: (current: number, total: number, message: string) => void
): Promise<{ success: number; failed: number; errors: string[] }> {
  let success = 0;
  let failed = 0;
  const errors: string[] = [];

  for (let i = 0; i < meetings.length; i++) {
    const meetingData = meetings[i];
    onProgress?.(i, meetings.length, `正在处理会议档案：${meetingData.title || '未命名'}...`);
    
    try {
      const { materials, executions, ...archiveData } = meetingData;
      const sanitizedArchive = sanitizeObject(archiveData);
      
      let archiveId = archiveData.id;
      
      // Check for existing by archive_number or title+date
      let existing: any = null;
      if (archiveData.archive_number) {
        const { data } = await supabase.from('meeting_archive').select('id').eq('archive_number', archiveData.archive_number).maybeSingle();
        existing = data;
      } else if (archiveData.title && archiveData.meeting_date) {
        const { data } = await supabase.from('meeting_archive').select('id').eq('title', archiveData.title).eq('meeting_date', archiveData.meeting_date).maybeSingle();
        existing = data;
      }

      if (existing) {
        if (mode === 'append') {
          success++;
          continue;
        }
        // Update
        archiveId = existing.id;
        const { error: upErr } = await supabase.from('meeting_archive').update({ ...sanitizedArchive, updated_at: new Date().toISOString() }).eq('id', archiveId);
        if (upErr) throw upErr;
        
        // If overwrite, delete materials/executions first
        await supabase.from('meeting_material').delete().eq('archive_id', archiveId);
        await supabase.from('meeting_execution').delete().eq('archive_id', archiveId);
      } else {
        // Insert
        const { data: insData, error: insErr } = await supabase.from('meeting_archive').insert({
          ...sanitizedArchive,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }).select().single();
        if (insErr) throw insErr;
        archiveId = insData.id;
      }

      // Handle materials
      if (materials && materials.length > 0) {
        const toInsertMaterials = materials.map(m => ({
          ...sanitizeObject(m),
          archive_id: archiveId,
          created_at: new Date().toISOString()
        }));
        const { error: matErr } = await supabase.from('meeting_material').insert(toInsertMaterials);
        if (matErr) errors.push(`会议 ${archiveData.title} 的资料导入失败: ${matErr.message}`);
      }

      // Handle executions
      if (executions && executions.length > 0) {
        const toInsertExecutions = executions.map(e => ({
          ...sanitizeObject(e),
          archive_id: archiveId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }));
        const { error: exeErr } = await supabase.from('meeting_execution').insert(toInsertExecutions);
        if (exeErr) errors.push(`会议 ${archiveData.title} 的执行记录导入失败: ${exeErr.message}`);
      }

      success++;
    } catch (err: any) {
      failed++;
      errors.push(`会议 ${meetingData.title || '未知'}: ${err.message}`);
    }
  }

  return { success, failed, errors };
}

// 批量导入退休预警记录
export async function bulkImportRetirementAlerts(
  alerts: Partial<RetirementAlert>[],
  mode: 'append' | 'overwrite',
  onProgress?: (current: number, total: number, message: string) => void
): Promise<{ success: number; failed: number; errors: string[] }> {
  let success = 0;
  let failed = 0;
  const errors: string[] = [];

  for (let i = 0; i < alerts.length; i++) {
    const alertData = alerts[i];
    onProgress?.(i, alerts.length, `正在处理退休预警记录：${alertData.name || '未知'}...`);
    
    try {
      const sanitizedAlert = sanitizeObject(alertData);
      
      // Check for existing by person_id
      let existing: any = null;
      if (alertData.person_id) {
        const { data } = await supabase.from('retirement_alert').select('id').eq('person_id', alertData.person_id).maybeSingle();
        existing = data;
      }

      if (existing) {
        if (mode === 'append') {
          success++;
          continue;
        }
        // Update
        const { error: upErr } = await supabase.from('retirement_alert').update(sanitizedAlert).eq('id', existing.id);
        if (upErr) throw upErr;
      } else {
        // Insert
        const { error: insErr } = await supabase.from('retirement_alert').insert({
          ...sanitizedAlert,
          created_at: new Date().toISOString()
        });
        if (insErr) throw insErr;
      }

      success++;
    } catch (err: any) {
      failed++;
      errors.push(`人员 ${alertData.name || '未知'}: ${err.message}`);
    }
  }

  return { success, failed, errors };
}

// 批量导入人员变动记录
export async function bulkImportPersonnelChanges(
  changes: Partial<PersonnelChange>[],
  mode: 'append' | 'overwrite',
  onProgress?: (current: number, total: number, message: string) => void,
  batchId?: string
): Promise<{ success: number; failed: number; errors: string[]; ids: string[] }> {
  let success = 0;
  let failed = 0;
  const errors: string[] = [];
  const ids: string[] = [];

  for (let i = 0; i < changes.length; i++) {
    const changeData = changes[i];
    onProgress?.(i, changes.length, `正在处理人员变动记录：${changeData.person_name || '未知'}...`);
    
    try {
      const sanitizedChange = sanitizeObject(changeData);
      if (batchId) {
        sanitizedChange.import_batch_id = batchId;
      }
      
      // 动态校验：根据变动类型检查必填项
      if (sanitizedChange.change_type === '离职') {
        if (!sanitizedChange.person_name) throw new Error('人员姓名不能为空');
        if (!sanitizedChange.application_date) throw new Error('提出辞职时间不能为空');
        if (!sanitizedChange.effective_date) throw new Error('正式辞职时间不能为空');
        if (!sanitizedChange.change_reason) throw new Error('离职原因不能为空');
      } else {
        // 通用必填项校验
        if (!sanitizedChange.person_name) throw new Error('人员姓名不能为空');
        if (!sanitizedChange.change_type) throw new Error('变动类型不能为空');
        if (!sanitizedChange.effective_date) throw new Error('生效日期不能为空');
      }

      // 如果没有 person_id，尝试通过 id_card 寻找
      if (!sanitizedChange.person_id && sanitizedChange.id_card) {
        const { data: person } = await supabase
          .from('person')
          .select('id')
          .eq('id_card', sanitizedChange.id_card)
          .is('deleted_at', null)
          .maybeSingle();
        if (person) {
          sanitizedChange.person_id = person.id;
        }
      }

      // 检查是否存在冲突（同一人同一天同一类型变动）
      let existing: any = null;
      if (sanitizedChange.person_name && sanitizedChange.effective_date && sanitizedChange.change_type) {
         let query = supabase.from('personnel_change').select('id')
          .eq('person_name', sanitizedChange.person_name)
          .eq('effective_date', sanitizedChange.effective_date)
          .eq('change_type', sanitizedChange.change_type);
        
        if (sanitizedChange.id_card) {
          query = query.eq('id_card', sanitizedChange.id_card);
        }

        const { data } = await query.maybeSingle();
        existing = data;
      }

      if (existing) {
        if (mode === 'append') {
          success++;
          ids.push(existing.id);
          continue;
        }
        // Update
        const { error: upErr } = await supabase.from('personnel_change')
          .update({
            ...sanitizedChange,
            updated_at: new Date().toISOString()
          })
          .eq('id', existing.id);
        if (upErr) throw upErr;
        ids.push(existing.id);
      } else {
        // Insert
        const { data: insData, error: insErr } = await supabase.from('personnel_change').insert({
          ...sanitizedChange,
          approval_status: sanitizedChange.approval_status || '待审批',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }).select('id').single();
        if (insErr) throw insErr;
        if (insData) ids.push(insData.id);
      }

      success++;
    } catch (err: any) {
      failed++;
      errors.push(`人员 ${changeData.person_name || '未知'}: ${err.message}`);
    }
  }

  return { success, failed, errors, ids };
}


/**
 * ==========================================
 * 组织管理 API
 * ==========================================
 */

/**
 * 公司基本信息 API
 */
export async function queryCompanies(params: CompanyQueryParams): Promise<PaginatedResult<CompanyBasicInfo>> {
  const { company_level, status, search, page = 1, page_size = 20 } = params;
  
  let query = supabase
    .from('company_basic_info')
    .select('*', { count: 'exact' });

  if (company_level) {
    query = query.eq('company_level', company_level);
  }
  if (status) {
    query = query.eq('status', status);
  }
  if (search) {
    query = query.or(`company_full_name.ilike.*${search}*,company_short_name.ilike.*${search}*`);
  }

  query = query
    .order('created_at', { ascending: false })
    .range((page - 1) * page_size, page * page_size - 1);

  const { data, error, count } = await query;

  if (error) {
    throw new Error(`查询公司信息失败: ${error.message}`);
  }

  return {
    data: data || [],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size)
  };
}

export async function getAllCompanies(): Promise<CompanyBasicInfo[]> {
  const { data, error } = await supabase
    .from('company_basic_info')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) {
    throw new Error(`获取所有公司信息失败: ${error.message}`);
  }

  return data || [];
}


export async function getCompanyById(id: string): Promise<CompanyBasicInfo | null> {
  const { data, error } = await supabase
    .from('company_basic_info')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`获取公司信息失败: ${error.message}`);
  }

  return data;
}

export async function createCompany(company: Omit<CompanyBasicInfo, 'id' | 'created_at' | 'updated_at'>): Promise<CompanyBasicInfo> {
  const { data, error } = await supabase
    .from('company_basic_info')
    .insert(sanitizeObject(company))
    .select()
    .single();

  if (error) {
    throw new Error(`创建公司信息失败: ${error.message}`);
  }

  invalidateStaffingCache();
  return data;
}

export async function updateCompany(id: string, company: Partial<CompanyBasicInfo>): Promise<CompanyBasicInfo> {
  const { data, error } = await supabase
    .from('company_basic_info')
    .update(sanitizeObject(company))
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新公司信息失败: ${error.message}`);
  }

  invalidateStaffingCache();
  return data;
}

export async function deleteCompany(id: string): Promise<void> {
  // Check if company has departments
  const { data: departments } = await supabase
    .from('department_info')
    .select('id')
    .eq('company_id', id)
    .limit(1);

  if (departments && departments.length > 0) {
    throw new Error('该公司下存在机构或岗位数据,无法删除');
  }

  const { error } = await supabase
    .from('company_basic_info')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除公司信息失败: ${error.message}`);
  }
  invalidateStaffingCache();
}

/**
 * 机构信息 API
 */
export async function queryDepartments(params: DepartmentQueryParams): Promise<PaginatedResult<DepartmentInfo>> {
  const { company_id, department_type, search, page = 1, page_size = 20 } = params;
  
  let query = supabase
    .from('department_info')
    .select('*', { count: 'exact' });

  if (company_id) {
    query = query.eq('company_id', company_id);
  }
  if (department_type) {
    query = query.eq('department_type', department_type);
  }
  if (search) {
    query = query.ilike('department_name', `%${search}%`);
  }

  query = query
    .order('created_at', { ascending: false })
    .range((page - 1) * page_size, page * page_size - 1);

  const { data, error, count } = await query;

  if (error) {
    throw new Error(`查询机构信息失败: ${error.message}`);
  }

  return {
    data: data || [],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size)
  };
}

export async function getAllDepartments(): Promise<DepartmentInfo[]> {
  const { data, error } = await supabase
    .from('department_info')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) {
    throw new Error(`获取所有机构失败: ${error.message}`);
  }

  return data || [];
}


export async function getDepartmentById(id: string): Promise<DepartmentInfo | null> {
  const { data, error } = await supabase
    .from('department_info')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`获取机构信息失败: ${error.message}`);
  }

  return data;
}

export async function createDepartment(department: Omit<DepartmentInfo, 'id' | 'created_at' | 'updated_at'>): Promise<DepartmentInfo> {
  const { data, error } = await supabase
    .from('department_info')
    .insert(sanitizeObject(department))
    .select()
    .single();

  if (error) {
    throw new Error(`创建机构信息失败: ${error.message}`);
  }

  invalidateStaffingCache();
  return data;
}

export async function updateDepartment(id: string, department: Partial<DepartmentInfo>): Promise<DepartmentInfo> {
  const { data, error } = await supabase
    .from('department_info')
    .update(sanitizeObject(department))
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新机构信息失败: ${error.message}`);
  }

  invalidateStaffingCache();
  return data;
}

export async function deleteDepartment(id: string): Promise<void> {
  // Check if department has sub-departments or positions
  const { data: subDepts } = await supabase
    .from('department_info')
    .select('id')
    .eq('parent_department_id', id)
    .limit(1);

  if (subDepts && subDepts.length > 0) {
    throw new Error('该机构下存在下级机构或岗位数据,无法删除');
  }

  const { data: positions } = await supabase
    .from('position_setup')
    .select('id')
    .eq('department_id', id)
    .limit(1);

  if (positions && positions.length > 0) {
    throw new Error('该机构下存在岗位数据,无法删除');
  }

  const { error } = await supabase
    .from('department_info')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除机构信息失败: ${error.message}`);
  }
  invalidateStaffingCache();
}

export async function batchUpdateDepartments(ids: string[], updates: Partial<DepartmentInfo>): Promise<void> {
  const { error } = await supabase
    .from('department_info')
    .update(sanitizeObject(updates))
    .in('id', ids);

  if (error) {
    throw new Error(`批量更新机构信息失败: ${error.message}`);
  }
}

export async function batchDeleteDepartments(ids: string[]): Promise<void> {
  const { error } = await supabase
    .from('department_info')
    .delete()
    .in('id', ids);

  if (error) {
    throw new Error(`批量删除机构信息失败: ${error.message}`);
  }
  invalidateStaffingCache();
}

/**
 * 岗位设置 API
 */
export async function queryPositions(params: PositionQueryParams): Promise<PaginatedResult<PositionSetup>> {
  const { department_id, position_level, position_nature, search, page = 1, page_size = 20 } = params;
  
  let query = supabase
    .from('position_setup')
    .select('*', { count: 'exact' });

  if (department_id) {
    query = query.eq('department_id', department_id);
  }
  if (position_level) {
    query = query.eq('position_level', position_level);
  }
  if (position_nature) {
    query = query.eq('position_nature', position_nature);
  }
  if (search) {
    query = query.ilike('position_name', `%${search}%`);
  }

  query = query
    .order('created_at', { ascending: false })
    .range((page - 1) * page_size, page * page_size - 1);

  const { data, error, count } = await query;

  if (error) {
    throw new Error(`查询岗位设置失败: ${error.message}`);
  }

  return {
    data: data || [],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size)
  };
}

export async function getPositionById(id: string): Promise<PositionSetup | null> {
  const { data, error } = await supabase
    .from('position_setup')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`获取岗位设置失败: ${error.message}`);
  }

  return data;
}

export async function createPosition(position: Omit<PositionSetup, 'id' | 'created_at' | 'updated_at'>): Promise<PositionSetup> {
  const { data, error } = await supabase
    .from('position_setup')
    .insert(sanitizeObject(position))
    .select()
    .single();

  if (error) {
    throw new Error(`创建岗位设置失败: ${error.message}`);
  }

  invalidateStaffingCache();
  return data;
}

export async function updatePosition(id: string, position: Partial<PositionSetup>): Promise<PositionSetup> {
  const { data, error } = await supabase
    .from('position_setup')
    .update(sanitizeObject(position))
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新岗位设置失败: ${error.message}`);
  }

  // 同步更新定编表 (如果编制数或名称有变动)
  if (position.staffing_quota !== undefined || position.position_name) {
    // 获取关联的机构和公司名称
    const { data: posDetail } = await supabase
      .from('position_setup')
      .select('position_name, department_info!position_setup_department_id_fkey(department_name, company_basic_info!department_info_company_id_fkey(company_full_name))')
      .eq('id', id)
      .maybeSingle();

    if (posDetail) {
      const deptInfo = posDetail.department_info as any;
      const compInfo = deptInfo?.company_basic_info as any;
      
      if (compInfo?.company_full_name && deptInfo?.department_name) {
        await supabase
          .from('org_dept_position')
          .upsert({
            org_name: compInfo.company_full_name,
            dept_name: deptInfo.department_name,
            position_name: posDetail.position_name,
            planned_count: position.staffing_quota ?? data.staffing_quota
          }, { onConflict: 'org_name,dept_name,position_name' });
      }
    }
  }

  invalidateStaffingCache();
  return data;
}

export async function deletePosition(id: string): Promise<void> {
  // Check if position is linked to personnel
  const { data: personnel } = await supabase
    .from('person')
    .select('id')
    .eq('current_position', id)
    .limit(1);

  if (personnel && personnel.length > 0) {
    throw new Error('该岗位已被人员关联,无法删除');
  }

  const { error } = await supabase
    .from('position_setup')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除岗位设置失败: ${error.message}`);
  }
  invalidateStaffingCache();
}

export async function batchUpdatePositions(ids: string[], updates: Partial<PositionSetup>): Promise<void> {
  const { error } = await supabase
    .from('position_setup')
    .update(sanitizeObject(updates))
    .in('id', ids);

  if (error) {
    throw new Error(`批量更新岗位设置失败: ${error.message}`);
  }
}

export async function batchDeletePositions(ids: string[]): Promise<void> {
  const { error } = await supabase
    .from('position_setup')
    .delete()
    .in('id', ids);

  if (error) {
    throw new Error(`批量删除岗位设置失败: ${error.message}`);
  }
}

/**
 * 职能职责说明书 API
 */
export async function queryFunctions(params: FunctionQueryParams): Promise<PaginatedResult<FunctionResponsibility>> {
  const { associated_object_type, associated_object_id, function_level, search, page = 1, page_size = 20 } = params;
  
  let query = supabase
    .from('function_responsibility')
    .select('*', { count: 'exact' });

  if (associated_object_type) {
    query = query.eq('associated_object_type', associated_object_type);
  }
  if (associated_object_id) {
    query = query.eq('associated_object_id', associated_object_id);
  }
  if (function_level) {
    query = query.eq('function_level', function_level);
  }
  if (search) {
    query = query.or(`function_name.ilike.*${search}*,function_description.ilike.*${search}*`);
  }

  query = query
    .order('sort_order', { ascending: true })
    .range((page - 1) * page_size, page * page_size - 1);

  const { data, error, count } = await query;

  if (error) {
    throw new Error(`查询职能职责失败: ${error.message}`);
  }

  return {
    data: data || [],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size)
  };
}

export async function getAllFunctionsForObject(type: string, id: string): Promise<FunctionResponsibility[]> {
  const { data, error } = await supabase
    .from('function_responsibility')
    .select('*')
    .eq('associated_object_type', type)
    .eq('associated_object_id', id)
    .order('sort_order', { ascending: true });

  if (error) {
    throw new Error(`获取职能职责失败: ${error.message}`);
  }

  return data || [];
}


export async function getFunctionById(id: string): Promise<FunctionResponsibility | null> {
  const { data, error } = await supabase
    .from('function_responsibility')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`获取职能职责失败: ${error.message}`);
  }

  return data;
}

export async function createFunction(func: Omit<FunctionResponsibility, 'id' | 'created_at' | 'updated_at'>): Promise<FunctionResponsibility> {
  const { data, error } = await supabase
    .from('function_responsibility')
    .insert(sanitizeObject(func))
    .select()
    .single();

  if (error) {
    throw new Error(`创建职能职责失败: ${error.message}`);
  }

  return data;
}

export async function updateFunction(id: string, func: Partial<FunctionResponsibility>): Promise<FunctionResponsibility> {
  const { data, error } = await supabase
    .from('function_responsibility')
    .update(sanitizeObject(func))
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新职能职责失败: ${error.message}`);
  }

  return data;
}

export async function deleteFunction(id: string): Promise<void> {
  // Check if function has sub-functions
  const { data: subFuncs } = await supabase
    .from('function_responsibility')
    .select('id')
    .eq('parent_function_id', id)
    .limit(1);

  if (subFuncs && subFuncs.length > 0) {
    throw new Error('该职能职责下存在下级职能职责,无法删除');
  }

  const { error } = await supabase
    .from('function_responsibility')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除职能职责失败: ${error.message}`);
  }
}

export async function batchDeleteFunctions(ids: string[]): Promise<void> {
  const { error } = await supabase
    .from('function_responsibility')
    .delete()
    .in('id', ids);

  if (error) {
    throw new Error(`批量删除职能职责失败: ${error.message}`);
  }
}



export async function getLeaveClearanceRecords(params: {
  applicant_name?: string;
  company_name?: string;
  department?: string;
  position_name?: string;
  leave_type?: string;
  is_cleared?: boolean;
  page?: number;
  page_size?: number;
} = {}): Promise<{ data: LeaveClearance[], total: number }> {
  const { page = 1, page_size = 10, applicant_name, company_name, department, position_name, leave_type, is_cleared } = params;
  let query = supabase
    .from('leave_clearance')
    .select('*', { count: 'exact' });

  if (applicant_name) query = query.ilike('applicant_name', `%${applicant_name}%`);
  if (company_name) query = query.eq('company_name', company_name);
  if (department) query = query.eq('department', department);
  if (position_name) query = query.eq('position_name', position_name);
  if (leave_type && leave_type !== 'all') query = query.eq('leave_type', leave_type);
  if (is_cleared !== undefined) query = query.eq('is_cleared', is_cleared);

  const from = (page - 1) * page_size;
  const to = from + page_size - 1;

  const { data, count, error } = await query
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) throw new Error(`获取假期核销记录失败: ${error.message}`);

  return { data: data || [], total: count || 0 };
}

export async function createLeaveClearance(record: Omit<LeaveClearance, 'id' | 'created_at' | 'updated_at'>): Promise<LeaveClearance> {
  const { data, error } = await supabase
    .from('leave_clearance')
    .insert(sanitizeObject(record))
    .select()
    .single();

  if (error) throw new Error(`创建假期核销记录失败: ${error.message}`);
  return data;
}

export async function updateLeaveClearance(id: string, record: Partial<LeaveClearance>): Promise<LeaveClearance> {
  const { data, error } = await supabase
    .from('leave_clearance')
    .update(sanitizeObject(record))
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(`更新假期核销记录失败: ${error.message}`);
  return data;
}

export async function deleteLeaveClearance(id: string): Promise<void> {
  const { error } = await supabase
    .from('leave_clearance')
    .delete()
    .eq('id', id);

  if (error) throw new Error(`删除假期核销记录失败: ${error.message}`);
}

export async function batchDeleteLeaveClearance(ids: string[]): Promise<void> {
  const { error } = await supabase
    .from('leave_clearance')
    .delete()
    .in('id', ids);

  if (error) throw new Error(`批量删除假期核销记录失败: ${error.message}`);
}

export async function batchCreateLeaveClearance(records: Omit<LeaveClearance, 'id' | 'created_at' | 'updated_at'>[]): Promise<void> {
  const { error } = await supabase
    .from('leave_clearance')
    .insert(records.map(record => sanitizeObject(record)));

  if (error) throw new Error(`批量导入假期核销记录失败: ${error.message}`);
}

export async function getPersonsByNames(names: string[]): Promise<Person[]> {
  if (!names.length) return [];
  const { data, error } = await supabase
    .from('person')
    .select('*')
    .in('name', names)
    .is('deleted_at', null);

  if (error) {
    console.error('根据姓名获取人员失败', error);
    return [];
  }
  return data || [];
}


/**
 * 获取常用花名册数据
 */
export async function getCommonRosterData(type: 'common' | 'middle_management' | 'party_members' | 'new_employees' | 'resigned' | 'retired', params: {
  date_start?: string;
  date_end?: string;
  company_name?: string;
  department?: string;
  page?: number;
  page_size?: number;
}) {
  const { date_start, date_end, company_name, department, page = 1, page_size = 20 } = params;
  const from = (page - 1) * page_size;
  const to = from + page_size - 1;

  let query = supabase.from('person').select('*, dimission_record(dimission_date), retirement_alert(retirement_date), work_experience(position, start_date), position_change(to_position, to_level, change_date)', { count: 'exact' });

  // 基础过滤
  query = query.is('deleted_at', null);
  
  if (company_name && company_name !== 'all') {
    query = query.eq('company_name', company_name);
  }
  if (department) {
    query = query.ilike('department', `%${department}%`);
  }

  // 类型特定过滤
  if (type === 'common') {
    query = query.eq('person_status', '在职');
  } else if (type === 'middle_management') {
    query = query.eq('person_status', '在职').in('current_level', ['集团中层正职', '集团中层副职']);
  } else if (type === 'party_members') {
    query = query.eq('political_status', '中共党员');
  } else if (type === 'new_employees') {
    if (date_start) query = query.gte('group_join_date', date_start);
    if (date_end) query = query.lte('group_join_date', date_end);
  } else if (type === 'resigned') {
    query = query.eq('person_status', '离职');
  } else if (type === 'retired') {
    query = query.eq('person_status', '退休');
  }

  // 处理离职和退休的时间范围过滤 (使用 !inner 强制关联过滤)
  if (type === 'resigned' && (date_start || date_end)) {
    query = supabase.from('person').select('*, dimission_record!inner(dimission_date), work_experience(position, start_date), position_change(to_position, to_level, change_date)', { count: 'exact' })
      .eq('person_status', '离职').is('deleted_at', null);
    if (date_start) query = query.gte('dimission_record.dimission_date', date_start);
    if (date_end) query = query.lte('dimission_record.dimission_date', date_end);
    if (company_name && company_name !== 'all') query = query.eq('company_name', company_name);
    if (department) query = query.ilike('department', `%${department}%`);
  }
  if (type === 'retired' && (date_start || date_end)) {
    query = supabase.from('person').select('*, retirement_alert!inner(retirement_date), work_experience(position, start_date), position_change(to_position, to_level, change_date)', { count: 'exact' })
      .eq('person_status', '退休').is('deleted_at', null);
    if (date_start) query = query.gte('retirement_alert.retirement_date', date_start);
    if (date_end) query = query.lte('retirement_alert.retirement_date', date_end);
    if (company_name && company_name !== 'all') query = query.eq('company_name', company_name);
    if (department) query = query.ilike('department', `%${department}%`);
  }

  const { data, count, error } = await query
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) throw error;

  // 批量获取证书信息
  const personIds = (data || []).map(p => p.id);
  let certificateMap: Record<string, any> = {};
  
  if (personIds.length > 0) {
    const { data: certs } = await supabase
      .from('certificate_qualification')
      .select('person_id, category, name, obtain_date')
      .in('person_id', personIds)
      .order('obtain_date', { ascending: false });
    
    if (certs) {
      certs.forEach(c => {
        if (!certificateMap[c.person_id]) {
          certificateMap[c.person_id] = {
            cert_category: c.category,
            cert_name: c.name
          };
        }
      });
    }
  }

  return {
    data: (data as any[]).map(p => ({
      ...p,
      cert_category: certificateMap[p.id]?.cert_category || null,
      cert_name: certificateMap[p.id]?.cert_name || null
    })),
    total: count || 0
  };
}

export async function getPersonExportData(personIds: string[]) {
  // 使用 RPC 并结合 POST 请求，避免大量 ID 导致的 414 Request URI Too Long 错误
  const { data, error } = await supabase
    .rpc('get_persons_by_ids', { p_ids: personIds })
    .select(`
      *,
      education(*),
      work_experience(*),
      family_member(*),
      reward_punishment(*),
      professional_title(*),
      registration_qualification(*),
      vocational_qualification(*),
      annual_assessment(*),
      certificate_qualification(*),
      contract(*),
      passport(*),
      parttime(*),
      position_change(*),
      dimission_record(dimission_date),
      retirement_alert(retirement_date)
    `);
  
  if (error) throw error;
  return data;
}


/**
 * 假期管理 API
 */

// 获取假期配置
export async function getLeaveConfigs(): Promise<LeaveConfig[]> {
  const { data, error } = await supabase.from('leave_config').select('*').order('created_at');
  if (error) throw error;
  return data || [];
}

// 更新假期配置
export async function updateLeaveConfig(id: string, updates: Partial<LeaveConfig>): Promise<void> {
  const { error } = await supabase.from('leave_config').update(updates).eq('id', id);
  if (error) throw error;
}

// 获取假期额度列表
export async function getLeaveQuotas(params: {
  year?: number;
  company_name?: string;
  department?: string;
  name?: string;
  leave_type?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<{ data: LeaveQuota[], total: number }> {
  const { year, company_name, department, name, leave_type, page = 1, page_size = 20 } = params;
  const from = (page - 1) * page_size;
  const to = from + page_size - 1;

  // 使用 !inner 强制内连接，这样在对关联表字段进行过滤时，不匹配的父表记录也会被过滤掉
  let query = supabase.from('leave_quota').select('*, person!inner(name, company_name, department)', { count: 'exact' });

  if (year) {
    query = query.eq('year', year);
  }
  
  if (leave_type && leave_type !== 'all') {
    query = query.eq('leave_type', leave_type);
  }
  
  if (company_name && company_name !== 'all') {
    query = query.eq('person.company_name', company_name);
  }
  
  if (department && department !== 'all') {
    query = query.ilike('person.department', `%${department}%`);
  }
  
  if (name && name.trim() !== '') {
    query = query.ilike('person.name', `%${name.trim()}%`);
  }

  const { data, error, count } = await query
    .order('last_modified', { ascending: false })
    .range(from, to);

  if (error) {
    console.error('getLeaveQuotas error:', error);
    throw error;
  }

  return { data: (data as any) || [], total: count || 0 };
}

// 初始化年度额度
export async function batchInitLeaveQuotas(year: number): Promise<{ success: number; failed: number }> {
  // 1. 获取所有在职人员
  const { data: persons, error: personError } = await supabase
    .from('person')
    .select('id, name, work_start_date, group_join_date, is_only_child, total_work_years')
    .eq('person_status', '在职')
    .is('deleted_at', null);

  if (personError) throw personError;

  // 2. 获取假期配置
  const configs = await getLeaveConfigs();
  const parentCareConfig = configs.find(c => c.type_key === 'parent_care');

  const quotasToInsert = [];

  for (const person of persons) {
    // 计算年休假
    let annualDays = 0;
    let workYears = 0;
    
    // 强制转换为数字，处理各种可能的情况
    const dbWorkYears = person.total_work_years;
    if (dbWorkYears !== null && dbWorkYears !== undefined && String(dbWorkYears).trim() !== '') {
      workYears = Number(dbWorkYears);
    }
    
    // 如果累计工龄为0或未设置，则尝试从日期计算（计算到指定年度的1月1日）
    if (workYears <= 0) {
      const startDateStr = person.work_start_date || person.group_join_date;
      if (startDateStr) {
        // 使用字符串分割，确保计算逻辑在任何时区下的一致性
        const parts = startDateStr.split('-');
        if (parts.length >= 2) {
          const sY = parseInt(parts[0]);
          const sM = parseInt(parts[1]);
          const sD = parts[2] ? parseInt(parts[2]) : 1;
          
          const tY = year;
          const tM = 1;
          const tD = 1;
          
          workYears = tY - sY;
          // 如果开始日期晚于目标日期的月份/日期，年份减1
          if (tM < sM || (tM === sM && tD < sD)) {
            workYears--;
          }
        }
      }
    }
    
    workYears = Math.max(0, workYears);

    // 根据工龄计算年假天数
    if (workYears >= 20) annualDays = 15;
    else if (workYears >= 10) annualDays = 10;
    else if (workYears >= 1) annualDays = 5;

    quotasToInsert.push({
      person_id: person.id,
      year,
      leave_type: 'annual_leave',
      total_days: annualDays,
      used_days: 0,
      last_modified: new Date().toISOString()
    });

    // 计算陪护假
    if (person.is_only_child) {
      quotasToInsert.push({
        person_id: person.id,
        year,
        leave_type: 'parent_care',
        total_days: parentCareConfig?.default_days || 5,
        used_days: 0,
        last_modified: new Date().toISOString()
      });
    }
  }

  // 分批次插入，避免请求过大或连接超时
  const batchSize = 100;
  for (let i = 0; i < quotasToInsert.length; i += batchSize) {
    const batch = quotasToInsert.slice(i, i + batchSize);
    const { error: upsertError } = await supabase.from('leave_quota').upsert(batch, {
      onConflict: 'person_id, year, leave_type'
    });
    if (upsertError) {
      console.error('批量插入额度失败批次:', i, upsertError);
      throw upsertError;
    }
  }

  return { success: quotasToInsert.length, failed: 0 };
}


// 初始化单个人的年度额度
export async function initPersonLeaveQuotas(personId: string, year: number): Promise<void> {
  // 1. 获取人员信息
  const { data: person, error: personError } = await supabase
    .from('person')
    .select('id, name, work_start_date, is_only_child, total_work_years')
    .eq('id', personId)
    .single();

  if (personError) throw personError;

  // 2. 获取假期配置
  const configs = await getLeaveConfigs();
  const parentCareConfig = configs.find(c => c.type_key === 'parent_care');

  // 计算年休假
  let annualDays = 0;
  let workYears = Number(person.total_work_years) || 0;
  
  if (!workYears && person.work_start_date) {
    const start = new Date(person.work_start_date);
    const targetDate = new Date(`${year}-01-01`);
    workYears = targetDate.getFullYear() - start.getFullYear();
    if (targetDate.getMonth() < start.getMonth() || (targetDate.getMonth() === start.getMonth() && targetDate.getDate() < start.getDate())) {
      workYears--;
    }
    workYears = Math.max(0, workYears);
  }

  if (workYears >= 20) annualDays = 15;
  else if (workYears >= 10) annualDays = 10;
  else if (workYears >= 1) annualDays = 5;

  const quotasToInsert = [
    {
      person_id: person.id,
      year,
      leave_type: 'annual_leave',
      total_days: annualDays,
      used_days: 0,
      last_modified: new Date().toISOString()
    }
  ];

  if (person.is_only_child) {
    quotasToInsert.push({
      person_id: person.id,
      year,
      leave_type: 'parent_care',
      total_days: Number(parentCareConfig?.default_days) || 5,
      used_days: 0,
      last_modified: new Date().toISOString()
    });
  }

  const { error } = await supabase.from('leave_quota').upsert(quotasToInsert, {
    onConflict: 'person_id, year, leave_type'
  });

  if (error) throw error;
}

// 更新单个额度
export async function updateLeaveQuota(id: string, updates: Partial<LeaveQuota>): Promise<void> {
  const { error } = await supabase.from('leave_quota').update(updates).eq('id', id);
  if (error) throw error;
}

// 获取核销记录
export async function getLeaveRecords(params: {
  year?: number;
  company_name?: string;
  department?: string;
  name?: string;
  leave_type?: string;
  is_overproof?: boolean;
  page?: number;
  page_size?: number;
} = {}): Promise<{ data: LeaveRecord[], total: number }> {
  const { year, company_name, department, name, leave_type, is_overproof, page = 1, page_size = 20 } = params;
  const from = (page - 1) * page_size;
  const to = from + page_size - 1;

  let query = supabase.from('leave_record').select('*, person(name, company_name, department)', { count: 'exact' });

  if (year) {
    const start = `${year}-01-01`;
    const end = `${year}-12-31`;
    query = query.gte('start_date', start).lte('start_date', end);
  }
  if (leave_type && leave_type !== 'all') query = query.eq('leave_type', leave_type);
  if (is_overproof !== undefined) query = query.eq('is_overproof', is_overproof);
  
  if (company_name && company_name !== 'all') {
    const { data: p } = await supabase.from('person').select('id').eq('company_name', company_name).is('deleted_at', null);
    const pIds = (p || []).map(i => i.id);
    const conds = [`company_name.eq.${company_name}`];
    if (pIds.length > 0) conds.push(`person_id.in.(${pIds.join(',')})`);
    query = query.or(conds.join(','));
  }

  if (department && department !== 'all') {
    const { data: p } = await supabase.from('person').select('id').ilike('department', `%${department}%`).is('deleted_at', null);
    const pIds = (p || []).map(i => i.id);
    const conds = [`department.ilike.*${department}*`];
    if (pIds.length > 0) conds.push(`person_id.in.(${pIds.join(',')})`);
    query = query.or(conds.join(','));
  }

  if (name) {
    const { data: p } = await supabase.from('person').select('id').ilike('name', `%${name}%`).is('deleted_at', null);
    const pIds = (p || []).map(i => i.id);
    const conds = [`applicant_name.ilike.*${name}*`];
    if (pIds.length > 0) conds.push(`person_id.in.(${pIds.join(',')})`);
    query = query.or(conds.join(','));
  }

  const { data, error, count } = await query.order('register_time', { ascending: false }).range(from, to);
  if (error) throw error;

  return { data: (data as any) || [], total: count || 0 };
}

// 新增核销记录
export async function createLeaveRecord(record: Omit<LeaveRecord, 'id' | 'register_time'>): Promise<void> {
  const { data: inserted, error } = await supabase.from('leave_record').insert(record).select().single();
  if (error) throw error;

  // 同步更新额度
  const year = new Date(record.start_date).getFullYear();
  const { data: quota, error: quotaError } = await supabase
    .from('leave_quota')
    .select('*')
    .eq('person_id', record.person_id)
    .eq('year', year)
    .eq('leave_type', record.leave_type)
    .maybeSingle();

  if (quota) {
    const newUsed = Number(quota.used_days) + Number(record.actual_days);
    await supabase.from('leave_quota').update({ used_days: newUsed, last_modified: new Date().toISOString() }).eq('id', quota.id);
  }
}

// 删除核销记录

export async function updateLeaveRecord(id: string, record: Partial<LeaveRecord>): Promise<void> {
  const { error } = await supabase
    .from('leave_record')
    .update(record)
    .eq('id', id);

  if (error) throw error;
}

export async function batchUpdateLeaveRecords(ids: string[], data: Partial<LeaveRecord>): Promise<void> {
  const { error } = await supabase
    .from('leave_record')
    .update(data)
    .in('id', ids);

  if (error) throw error;
}


export async function deleteLeaveRecord(id: string): Promise<void> {
  const { data: record, error: fetchError } = await supabase.from('leave_record').select('*').eq('id', id).single();
  if (fetchError) throw fetchError;

  const { error: deleteError } = await supabase.from('leave_record').delete().eq('id', id);
  if (deleteError) throw deleteError;

  // 恢复额度
  const year = new Date(record.start_date).getFullYear();
  const { data: quota, error: quotaError } = await supabase
    .from('leave_quota')
    .select('*')
    .eq('person_id', record.person_id)
    .eq('year', year)
    .eq('leave_type', record.leave_type)
    .maybeSingle();

  if (quota) {
    const newUsed = Math.max(0, Number(quota.used_days) - Number(record.actual_days));
    await supabase.from('leave_quota').update({ used_days: newUsed, last_modified: new Date().toISOString() }).eq('id', quota.id);
  }
}

// 批量新增核销记录
export async function batchCreateLeaveRecords(records: any[]): Promise<void> {
  const { error } = await supabase.from('leave_record').insert(records.map(r => sanitizeObject(r)));
  if (error) throw error;

  // 批量更新额度（这里比较复杂，建议循环调用或单独逻辑）
  for (const record of records) {
    const year = new Date(record.start_date).getFullYear();
    const { data: quota } = await supabase
      .from('leave_quota')
      .select('*')
      .eq('person_id', record.person_id)
      .eq('year', year)
      .eq('leave_type', record.leave_type)
      .maybeSingle();

    if (quota) {
      const newUsed = Number(quota.used_days) + Number(record.actual_days);
      await supabase.from('leave_quota').update({ used_days: newUsed, last_modified: new Date().toISOString() }).eq('id', quota.id);
    }
  }
}

// 批量删除核销记录
export async function batchDeleteLeaveRecords(ids: string[]): Promise<void> {
  // 先获取要删除的记录以恢复额度
  const { data: records, error: fetchError } = await supabase.from('leave_record').select('*').in('id', ids);
  if (fetchError) throw fetchError;

  const { error: deleteError } = await supabase.from('leave_record').delete().in('id', ids);
  if (deleteError) throw deleteError;

  // 恢复额度
  for (const record of records || []) {
    const year = new Date(record.start_date).getFullYear();
    const { data: quota } = await supabase
      .from('leave_quota')
      .select('*')
      .eq('person_id', record.person_id)
      .eq('year', year)
      .eq('leave_type', record.leave_type)
      .maybeSingle();

    if (quota) {
      const newUsed = Math.max(0, Number(quota.used_days) - Number(record.actual_days));
      await supabase.from('leave_quota').update({ used_days: newUsed, last_modified: new Date().toISOString() }).eq('id', quota.id);
    }
  }
}
export async function getOverproofLeaveList(params: {
  year?: number;
  company_name?: string;
} = {}): Promise<any[]> {
  let query = supabase.from('leave_quota').select('*, person(name, company_name, department)');
  
  query = query.lt('remaining_days', 0); // 剩余天数小于 0 即为超标
  
  if (params.year) query = query.eq('year', params.year);
  if (params.company_name && params.company_name !== 'all') query = query.eq('person.company_name', params.company_name);

  const { data, error } = await query.order('last_modified', { ascending: false });
  if (error) throw error;
  return data || [];
}

/**
 * 花名册自定义模板 API
 */

export async function getRosterTemplates(rosterType: string): Promise<RosterColumnTemplate[]> {
  const { data, error } = await supabase
    .from('roster_column_template')
    .select('*')
    .eq('roster_type', rosterType)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return data || [];
}

export async function saveRosterTemplate(template: Omit<RosterColumnTemplate, 'id' | 'user_id' | 'created_at' | 'updated_at'>): Promise<RosterColumnTemplate> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('未登录');

  // 如果设置为默认，先取消当前类型的其他默认模板
  if (template.is_default) {
    await supabase
      .from('roster_column_template')
      .update({ is_default: false })
      .eq('roster_type', template.roster_type);
  }

  const { data, error } = await supabase
    .from('roster_column_template')
    .upsert({
      ...template,
      user_id: user.id,
      updated_at: new Date().toISOString()
    }, {
      onConflict: 'user_id,roster_type,template_name'
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteRosterTemplate(id: string): Promise<void> {
  const { error } = await supabase
    .from('roster_column_template')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

export async function setRosterTemplateDefault(id: string, rosterType: string): Promise<void> {
  // 取消该类型所有现有默认
  await supabase
    .from('roster_column_template')
    .update({ is_default: false })
    .eq('roster_type', rosterType);
  
  // 设置新默认
  const { error } = await supabase
    .from('roster_column_template')
    .update({ is_default: true })
    .eq('id', id);
  
  if (error) throw error;
}

export async function getDepartmentsByCompanyId(companyId: string): Promise<DepartmentInfo[]> {
  const { data, error } = await supabase
    .from('department_info')
    .select('*')
    .eq('company_id', companyId)
    .order('sort_order', { ascending: true });
  if (error) throw new Error(`获取部门列表失败: ${error.message}`);
  return data || [];
}

export async function getPositionsByDepartmentId(departmentId: string): Promise<PositionSetup[]> {
  const { data, error } = await supabase
    .from('position_setup')
    .select('*')
    .eq('department_id', departmentId)
    .order('sort_order', { ascending: true });
  if (error) throw new Error(`获取岗位列表失败: ${error.message}`);
  return data || [];
}

export async function getAllPositionsSetup(): Promise<PositionSetup[]> {
  const { data, error } = await supabase
    .from('position_setup')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) throw new Error(`获取所有岗位失败: ${error.message}`);
  return data || [];
}

