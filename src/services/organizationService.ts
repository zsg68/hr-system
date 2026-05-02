import * as organizationApi from '@/data/api/organization';
import type { OrgDeptPosition, StaffingQuota, TreeNode, StaffingQueryParams } from '@/types/types';

export async function getOrgDeptPositionTree(): Promise<TreeNode[]> {
  return await organizationApi.getOrgDeptPositionTree();
}

export async function getStaffingList(params: StaffingQueryParams): Promise<{ data: OrgDeptPosition[]; total: number; page: number; page_size: number; total_pages: number }> {
  return await organizationApi.queryStaffing(params);
}

export async function createStaffing(record: Partial<OrgDeptPosition>): Promise<OrgDeptPosition> {
  return await organizationApi.upsertStaffing(record);
}

export async function updateStaffing(id: string, record: Partial<OrgDeptPosition>): Promise<OrgDeptPosition> {
  return await organizationApi.upsertStaffing({ ...record, id });
}

export async function deleteStaffing(id: string): Promise<void> {
  return await organizationApi.deleteStaffing(id);
}

export async function getStaffingQuotas(): Promise<StaffingQuota[]> {
  return await organizationApi.getStaffingQuotas();
}

export async function createStaffingQuota(quota: Partial<StaffingQuota>): Promise<StaffingQuota> {
  return await organizationApi.upsertStaffingQuota(quota);
}

export async function updateStaffingQuota(id: string, quota: Partial<StaffingQuota>): Promise<StaffingQuota> {
  return await organizationApi.upsertStaffingQuota({ ...quota, id });
}

export async function deleteStaffingQuota(id: string): Promise<void> {
  return await organizationApi.deleteStaffingQuota(id);
}
