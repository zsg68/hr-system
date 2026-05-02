import * as attendanceApi from '@/data/api/attendance';
import type { LeaveConfig, LeaveQuota, LeaveRecord } from '@/types/types';

export async function getLeaveConfigs(): Promise<LeaveConfig[]> {
  return await attendanceApi.getLeaveConfigs();
}

export async function getLeaveConfig(id: string): Promise<LeaveConfig | null> {
  return await attendanceApi.getLeaveConfigById(id);
}

export async function createLeaveConfig(config: Omit<LeaveConfig, 'id' | 'created_at' | 'updated_at'>): Promise<LeaveConfig> {
  return await attendanceApi.createLeaveConfig(config);
}

export async function updateLeaveConfig(id: string, config: Partial<LeaveConfig>): Promise<LeaveConfig> {
  return await attendanceApi.updateLeaveConfig(id, config);
}

export async function deleteLeaveConfig(id: string): Promise<void> {
  return await attendanceApi.deleteLeaveConfig(id);
}

export async function getLeaveQuotas(params: { person_id?: string; year?: number; leave_type?: string }): Promise<LeaveQuota[]> {
  return await attendanceApi.getLeaveQuotas(params);
}

export async function createLeaveQuota(quota: Omit<LeaveQuota, 'id' | 'last_modified'>): Promise<LeaveQuota> {
  return await attendanceApi.createLeaveQuota(quota);
}

export async function updateLeaveQuota(id: string, quota: Partial<LeaveQuota>): Promise<LeaveQuota> {
  return await attendanceApi.updateLeaveQuota(id, quota);
}

export async function deleteLeaveQuota(id: string): Promise<void> {
  return await attendanceApi.deleteLeaveQuota(id);
}

export async function getLeaveRecordList(params: {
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
  return await attendanceApi.queryLeaveRecords(params);
}

export async function getLeaveRecord(id: string): Promise<LeaveRecord | null> {
  return await attendanceApi.getLeaveRecordById(id);
}

export async function createLeaveRecord(record: Omit<LeaveRecord, 'id' | 'register_time'>): Promise<LeaveRecord> {
  return await attendanceApi.createLeaveRecord(record);
}

export async function updateLeaveRecord(id: string, record: Partial<LeaveRecord>): Promise<LeaveRecord> {
  return await attendanceApi.updateLeaveRecord(id, record);
}

export async function deleteLeaveRecord(id: string): Promise<void> {
  return await attendanceApi.deleteLeaveRecord(id);
}

export async function importLeaveRecords(records: Omit<LeaveRecord, 'id' | 'register_time'>[]): Promise<{ success: number; failed: number; errors: string[] }> {
  return await attendanceApi.batchImportLeaveRecords(records);
}

export async function calculateAnnualLeaveDays(personId: string): Promise<number> {
  return await attendanceApi.calculateAnnualLeaveDays(personId);
}
