import * as alertApi from '@/data/api/alert';
import type { RetirementAlert, RetirementConfig, RetirementSummary } from '@/types/types';

export async function getRetirementAlerts(params: {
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
  return await alertApi.queryRetirementAlerts(params);
}

export async function getRetirementConfig(): Promise<RetirementConfig | null> {
  return await alertApi.getRetirementConfig();
}

export async function updateRetirementConfig(config: Partial<RetirementConfig>): Promise<void> {
  return await alertApi.updateRetirementConfig(config);
}

export async function refreshRetirementAlerts(): Promise<void> {
  return await alertApi.scanRetirementAlerts();
}

export async function getRetirementSummary(companyName?: string, month?: string): Promise<RetirementSummary> {
  return await alertApi.getRetirementSummary(companyName, month);
}

export async function getContractExpiryAlerts(days?: number): Promise<any[]> {
  return await alertApi.getContractAlerts(days);
}

export async function getCertificateExpiryAlerts(days?: number): Promise<any[]> {
  return await alertApi.getCertificateAlerts(days);
}

export async function getSystemAlerts(): Promise<any[]> {
  return await alertApi.scanSystemAlerts();
}

export async function getPendingAlerts(): Promise<any[]> {
  return await alertApi.getPendingAlerts();
}

export async function getAlertEvents(params?: { status?: string; person_name?: string; alert_type?: string }): Promise<any[]> {
  return await alertApi.getAlertEvents(params);
}

export async function handleAlert(id: string, status: 'handled' | 'ignored', operatorId: string): Promise<any> {
  return await alertApi.handleAlertEvent(id, status, operatorId);
}

export async function getAlertRules(): Promise<any[]> {
  return await alertApi.getAlertRules();
}

export async function saveAlertRule(rule: any): Promise<any> {
  return await alertApi.upsertAlertRule(rule);
}

export async function removeAlertRule(id: string): Promise<void> {
  return await alertApi.deleteAlertRule(id);
}
