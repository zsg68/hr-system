import { supabase } from '../../db/supabase';
import type { RetirementAlert, RetirementConfig, RetirementSummary } from '@/types/types';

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

export async function updateRetirementConfig(config: Partial<RetirementConfig>): Promise<void> {
  const { error } = await supabase
    .from('retirement_config')
    .update(config)
    .eq('id', config.id);

  if (error) throw new Error(`更新配置失败: ${error.message}`);
}

export async function scanRetirementAlerts(): Promise<void> {
  const { error } = await supabase.rpc('rpc_scan_retirement_alerts');
  if (error) throw new Error(`同步预警失败: ${error.message}`);
}

export async function queryRetirementAlerts(params: {
  alert_level?: number;
  company_name?: string;
  department?: string;
  min_days?: number;
  max_days?: number;
  gender?: string;
  retirement_month?: string;
  page?: number;
  page_size?: number;
}): Promise<{ data: RetirementAlert[]; total: number; page: number; page_size: number; total_pages: number }> {
  const { page = 1, page_size = 20 } = params;
  const from = (page - 1) * page_size;
  const to = from + page_size - 1;

  let query = supabase
    .from('retirement_alert')
    .select('*', { count: 'exact' });

  if (params.alert_level) {
    query = query.eq('alert_level', params.alert_level);
  } else if (!params.retirement_month) {
    query = query.gt('alert_level', 0);
  }

  if (params.company_name) query = query.eq('company_name', params.company_name);
  if (params.department) query = query.ilike('department', `%${params.department}%`);
  if (params.min_days !== undefined) query = query.gte('days_until_retirement', params.min_days);
  if (params.max_days !== undefined) query = query.lte('days_until_retirement', params.max_days);
  if (params.gender) query = query.eq('gender', params.gender);

  if (params.retirement_month) {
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
    total_pages: Math.ceil((count || 0) / page_size),
  };
}

export async function getRetirementSummary(companyName?: string, month?: string): Promise<RetirementSummary> {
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
      }).length,
    };
  } catch (err) {
    console.error('getRetirementSummary error:', err);
    return { level1: 0, level2: 0, level3: 0, currentMonth: 0 };
  }
}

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

export async function scanSystemAlerts() {
  const { data, error } = await supabase.rpc('generate_system_alerts');
  if (error) throw error;
  return data;
}

export async function getAlertEvents(params?: { status?: string; person_name?: string; alert_type?: string }) {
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
      is_first_time: false,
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
