import { supabase } from '../../db/supabase';
import type { LeaveConfig, LeaveQuota, LeaveRecord } from '@/types/types';

export async function getLeaveConfigs(): Promise<LeaveConfig[]> {
  const { data, error } = await supabase
    .from('leave_config')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(`获取假期配置失败: ${error.message}`);
  }

  return data || [];
}

export async function getLeaveConfigById(id: string): Promise<LeaveConfig | null> {
  const { data, error } = await supabase
    .from('leave_config')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`获取假期配置失败: ${error.message}`);
  }

  return data;
}

export async function createLeaveConfig(config: Omit<LeaveConfig, 'id' | 'created_at' | 'updated_at'>): Promise<LeaveConfig> {
  const { data, error } = await supabase
    .from('leave_config')
    .insert(config)
    .select()
    .single();

  if (error) {
    throw new Error(`创建假期配置失败: ${error.message}`);
  }

  return data;
}

export async function updateLeaveConfig(id: string, config: Partial<LeaveConfig>): Promise<LeaveConfig> {
  const { data, error } = await supabase
    .from('leave_config')
    .update({ ...config, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新假期配置失败: ${error.message}`);
  }

  return data;
}

export async function deleteLeaveConfig(id: string): Promise<void> {
  const { error } = await supabase
    .from('leave_config')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除假期配置失败: ${error.message}`);
  }
}

export async function getLeaveQuotas(params: { person_id?: string; year?: number; leave_type?: string }): Promise<LeaveQuota[]> {
  let query = supabase.from('leave_quota').select('*, person(name, company_name, department)');

  if (params.person_id) query = query.eq('person_id', params.person_id);
  if (params.year) query = query.eq('year', params.year);
  if (params.leave_type) query = query.eq('leave_type', params.leave_type);

  const { data, error } = await query;

  if (error) {
    throw new Error(`获取假期额度失败: ${error.message}`);
  }

  return data || [];
}

export async function createLeaveQuota(quota: Omit<LeaveQuota, 'id' | 'last_modified'>): Promise<LeaveQuota> {
  const { data, error } = await supabase
    .from('leave_quota')
    .insert({ ...quota, last_modified: new Date().toISOString() })
    .select()
    .single();

  if (error) {
    throw new Error(`创建假期额度失败: ${error.message}`);
  }

  return data;
}

export async function updateLeaveQuota(id: string, quota: Partial<LeaveQuota>): Promise<LeaveQuota> {
  const { data, error } = await supabase
    .from('leave_quota')
    .update({ ...quota, last_modified: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新假期额度失败: ${error.message}`);
  }

  return data;
}

export async function deleteLeaveQuota(id: string): Promise<void> {
  const { error } = await supabase
    .from('leave_quota')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除假期额度失败: ${error.message}`);
  }
}

export async function queryLeaveRecords(params: {
  person_id?: string;
  applicant_name?: string;
  company_name?: string;
  department?: string;
  leave_type?: string;
  start_date?: string;
  end_date?: string;
  status?: string;
  page?: number;
  page_size?: number;
}): Promise<{ data: LeaveRecord[]; total: number; page: number; page_size: number; total_pages: number }> {
  const { person_id, applicant_name, company_name, department, leave_type, start_date, end_date, status, page = 1, page_size = 20 } = params;

  let query = supabase.from('leave_record').select('*, person(name, company_name, department)', { count: 'exact' });

  if (person_id) query = query.eq('person_id', person_id);
  if (applicant_name) query = query.ilike('applicant_name', `%${applicant_name}%`);
  if (company_name) query = query.eq('company_name', company_name);
  if (department) query = query.ilike('department', `%${department}%`);
  if (leave_type) query = query.eq('leave_type', leave_type);
  if (start_date) query = query.gte('start_date', start_date);
  if (end_date) query = query.lte('end_date', end_date);
  if (status) query = query.eq('status', status);

  const from = (page - 1) * page_size;
  const to = from + page_size - 1;

  const { data, error, count } = await query
    .order('register_time', { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error(`查询假期核销记录失败: ${error.message}`);
  }

  return {
    data: data || [],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size),
  };
}

export async function getLeaveRecordById(id: string): Promise<LeaveRecord | null> {
  const { data, error } = await supabase
    .from('leave_record')
    .select('*, person(name, company_name, department)')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`获取假期核销记录失败: ${error.message}`);
  }

  return data;
}

export async function createLeaveRecord(record: Omit<LeaveRecord, 'id' | 'register_time'>): Promise<LeaveRecord> {
  const { data, error } = await supabase
    .from('leave_record')
    .insert({ ...record, register_time: new Date().toISOString() })
    .select()
    .single();

  if (error) {
    throw new Error(`创建假期核销记录失败: ${error.message}`);
  }

  return data;
}

export async function updateLeaveRecord(id: string, record: Partial<LeaveRecord>): Promise<LeaveRecord> {
  const { data, error } = await supabase
    .from('leave_record')
    .update(record)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新假期核销记录失败: ${error.message}`);
  }

  return data;
}

export async function deleteLeaveRecord(id: string): Promise<void> {
  const { error } = await supabase
    .from('leave_record')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除假期核销记录失败: ${error.message}`);
  }
}

export async function batchImportLeaveRecords(records: Omit<LeaveRecord, 'id' | 'register_time'>[]): Promise<{ success: number; failed: number; errors: string[] }> {
  let success = 0;
  let failed = 0;
  const errors: string[] = [];

  const BATCH_SIZE = 50;
  for (let i = 0; i < records.length; i += BATCH_SIZE) {
    const batch = records.slice(i, i + BATCH_SIZE);
    const data = batch.map(r => ({
      ...r,
      register_time: new Date().toISOString(),
    }));

    const { error } = await supabase.from('leave_record').insert(data);
    if (error) {
      failed += batch.length;
      errors.push(`批量插入失败: ${error.message}`);
    } else {
      success += batch.length;
    }
  }

  return { success, failed, errors };
}

export async function calculateAnnualLeaveDays(personId: string): Promise<number> {
  const { data, error } = await supabase.rpc('calculate_annual_leave_days', { p_person_id: personId });
  if (error) {
    throw new Error(`计算年假天数失败: ${error.message}`);
  }
  return data || 0;
}
