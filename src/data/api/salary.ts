import { supabase } from '../../db/supabase';
import type { SalaryBudget, SalaryBudgetQueryParams, SalaryPayment, SalaryPaymentQueryParams, SalaryExecutionAnalysis, SalaryTrendData, SalaryStructureSummary } from '@/types/types';

export async function querySalaryBudget(params: SalaryBudgetQueryParams): Promise<{ data: SalaryBudget[]; total: number; page: number; page_size: number; total_pages: number }> {
  const { budget_year, org_unit, page = 1, page_size = 20 } = params;

  let query = supabase.from('salary_budget').select('*', { count: 'exact' });

  if (budget_year) query = query.eq('budget_year', budget_year);
  if (org_unit) query = query.ilike('org_unit', `%${org_unit}%`);

  const from = (page - 1) * page_size;
  const to = from + page_size - 1;

  const { data, error, count } = await query
    .order('budget_year', { ascending: false })
    .order('org_unit', { ascending: true })
    .range(from, to);

  if (error) {
    throw new Error(`查询薪酬预算失败: ${error.message}`);
  }

  return {
    data: data || [],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size),
  };
}

export async function getSalaryBudgetById(id: string): Promise<SalaryBudget | null> {
  const { data, error } = await supabase
    .from('salary_budget')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`获取薪酬预算失败: ${error.message}`);
  }

  return data;
}

export async function createSalaryBudget(budget: Omit<SalaryBudget, 'id' | 'created_at' | 'updated_at'>): Promise<SalaryBudget> {
  const { data, error } = await supabase
    .from('salary_budget')
    .insert(budget)
    .select()
    .single();

  if (error) {
    throw new Error(`创建薪酬预算失败: ${error.message}`);
  }

  return data;
}

export async function updateSalaryBudget(id: string, budget: Partial<SalaryBudget>): Promise<SalaryBudget> {
  const { data, error } = await supabase
    .from('salary_budget')
    .update({ ...budget, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新薪酬预算失败: ${error.message}`);
  }

  return data;
}

export async function deleteSalaryBudget(id: string): Promise<void> {
  const { error } = await supabase
    .from('salary_budget')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除薪酬预算失败: ${error.message}`);
  }
}

export async function querySalaryPayment(params: SalaryPaymentQueryParams): Promise<{ data: SalaryPayment[]; total: number; page: number; page_size: number; total_pages: number }> {
  const { payment_year, payment_month, employee_name, id_card, org_unit, department, page = 1, page_size = 20 } = params;

  let query = supabase.from('salary_payment').select('*', { count: 'exact' });

  if (payment_year) query = query.eq('payment_year', payment_year);
  if (payment_month) query = query.eq('payment_month', payment_month);
  if (employee_name) query = query.ilike('employee_name', `%${employee_name}%`);
  if (id_card) query = query.ilike('id_card', `%${id_card}%`);
  if (org_unit) query = query.ilike('org_unit', `%${org_unit}%`);
  if (department) query = query.ilike('department', `%${department}%`);

  const from = (page - 1) * page_size;
  const to = from + page_size - 1;

  const { data, error, count } = await query
    .order('payment_year', { ascending: false })
    .order('payment_month', { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error(`查询薪酬发放记录失败: ${error.message}`);
  }

  return {
    data: data || [],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size),
  };
}

export async function getSalaryPaymentById(id: string): Promise<SalaryPayment | null> {
  const { data, error } = await supabase
    .from('salary_payment')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`获取薪酬发放记录失败: ${error.message}`);
  }

  return data;
}

export async function createSalaryPayment(payment: Omit<SalaryPayment, 'id' | 'created_at' | 'updated_at'>): Promise<SalaryPayment> {
  const { data, error } = await supabase
    .from('salary_payment')
    .insert(payment)
    .select()
    .single();

  if (error) {
    throw new Error(`创建薪酬发放记录失败: ${error.message}`);
  }

  return data;
}

export async function updateSalaryPayment(id: string, payment: Partial<SalaryPayment>): Promise<SalaryPayment> {
  const { data, error } = await supabase
    .from('salary_payment')
    .update({ ...payment, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新薪酬发放记录失败: ${error.message}`);
  }

  return data;
}

export async function deleteSalaryPayment(id: string): Promise<void> {
  const { error } = await supabase
    .from('salary_payment')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除薪酬发放记录失败: ${error.message}`);
  }
}

export async function batchImportSalaryPayments(payments: Omit<SalaryPayment, 'id' | 'created_at' | 'updated_at'>[]): Promise<{ success: number; failed: number; errors: string[] }> {
  let success = 0;
  let failed = 0;
  const errors: string[] = [];

  const BATCH_SIZE = 50;
  for (let i = 0; i < payments.length; i += BATCH_SIZE) {
    const batch = payments.slice(i, i + BATCH_SIZE);
    const records = batch.map(p => ({
      ...p,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));

    const { error } = await supabase.from('salary_payment').insert(records);
    if (error) {
      failed += batch.length;
      errors.push(`批量插入失败: ${error.message}`);
    } else {
      success += batch.length;
    }
  }

  return { success, failed, errors };
}

export async function getSalaryExecutionAnalysis(year: number): Promise<SalaryExecutionAnalysis[]> {
  const { data, error } = await supabase.rpc('get_salary_execution_analysis', { p_year: year });

  if (error) {
    throw new Error(`获取薪酬执行分析失败: ${error.message}`);
  }

  return data || [];
}

export async function getSalaryTrendData(startYear: number, endYear: number): Promise<SalaryTrendData[]> {
  const { data, error } = await supabase.rpc('get_salary_trend_data', { p_start_year: startYear, p_end_year: endYear });

  if (error) {
    throw new Error(`获取薪酬趋势数据失败: ${error.message}`);
  }

  return data || [];
}

export async function getSalaryStructureSummary(year: number): Promise<SalaryStructureSummary[]> {
  const { data, error } = await supabase.rpc('get_salary_structure_summary', { p_year: year });

  if (error) {
    throw new Error(`获取薪酬结构汇总失败: ${error.message}`);
  }

  return data || [];
}

export async function getTotalSalaryByMonth(year: number): Promise<{ month: number; total: number }[]> {
  const { data, error } = await supabase
    .from('salary_payment')
    .select('payment_month, actual_amount')
    .eq('payment_year', year);

  if (error) {
    throw new Error(`获取月度薪酬汇总失败: ${error.message}`);
  }

  const result: Record<number, number> = {};
  (data || []).forEach(item => {
    const month = item.payment_month || 0;
    result[month] = (result[month] || 0) + (item.actual_amount || 0);
  });

  return Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    total: result[i + 1] || 0,
  }));
}
