import * as salaryApi from '@/data/api/salary';
import type { SalaryBudget, SalaryBudgetQueryParams, SalaryPayment, SalaryPaymentQueryParams, SalaryExecutionAnalysis, SalaryTrendData, SalaryStructureSummary } from '@/types/types';

export async function getSalaryBudgetList(params: SalaryBudgetQueryParams): Promise<{ data: SalaryBudget[]; total: number; page: number; page_size: number; total_pages: number }> {
  return await salaryApi.querySalaryBudget(params);
}

export async function getSalaryBudget(id: string): Promise<SalaryBudget | null> {
  return await salaryApi.getSalaryBudgetById(id);
}

export async function createSalaryBudgetRecord(budget: Omit<SalaryBudget, 'id' | 'created_at' | 'updated_at'>): Promise<SalaryBudget> {
  return await salaryApi.createSalaryBudget(budget);
}

export async function updateSalaryBudgetRecord(id: string, budget: Partial<SalaryBudget>): Promise<SalaryBudget> {
  return await salaryApi.updateSalaryBudget(id, budget);
}

export async function deleteSalaryBudgetRecord(id: string): Promise<void> {
  return await salaryApi.deleteSalaryBudget(id);
}

export async function getSalaryPaymentList(params: SalaryPaymentQueryParams): Promise<{ data: SalaryPayment[]; total: number; page: number; page_size: number; total_pages: number }> {
  return await salaryApi.querySalaryPayment(params);
}

export async function getSalaryPayment(id: string): Promise<SalaryPayment | null> {
  return await salaryApi.getSalaryPaymentById(id);
}

export async function createSalaryPaymentRecord(payment: Omit<SalaryPayment, 'id' | 'created_at' | 'updated_at'>): Promise<SalaryPayment> {
  return await salaryApi.createSalaryPayment(payment);
}

export async function updateSalaryPaymentRecord(id: string, payment: Partial<SalaryPayment>): Promise<SalaryPayment> {
  return await salaryApi.updateSalaryPayment(id, payment);
}

export async function deleteSalaryPaymentRecord(id: string): Promise<void> {
  return await salaryApi.deleteSalaryPayment(id);
}

export async function importSalaryPayments(payments: Omit<SalaryPayment, 'id' | 'created_at' | 'updated_at'>[]): Promise<{ success: number; failed: number; errors: string[] }> {
  return await salaryApi.batchImportSalaryPayments(payments);
}

export async function getSalaryExecutionAnalysis(year: number): Promise<SalaryExecutionAnalysis[]> {
  return await salaryApi.getSalaryExecutionAnalysis(year);
}

export async function getSalaryTrendData(startYear: number, endYear: number): Promise<SalaryTrendData[]> {
  return await salaryApi.getSalaryTrendData(startYear, endYear);
}

export async function getSalaryStructureSummary(year: number): Promise<SalaryStructureSummary[]> {
  return await salaryApi.getSalaryStructureSummary(year);
}

export async function getTotalSalaryByMonth(year: number): Promise<{ month: number; total: number }[]> {
  return await salaryApi.getTotalSalaryByMonth(year);
}
