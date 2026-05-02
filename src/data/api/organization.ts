import { supabase } from '../../db/supabase';
import type { OrgDeptPosition, StaffingQuota, TreeNode, StaffingQueryParams } from '@/types/types';

export async function getOrgDeptPositionTree(): Promise<TreeNode[]> {
  const { data, error } = await supabase
    .from('org_dept_position')
    .select('*')
    .order('org_sort_order', { ascending: true })
    .order('dept_sort_order', { ascending: true })
    .order('position_sort_order', { ascending: true });

  if (error) {
    throw new Error(`获取组织架构树失败: ${error.message}`);
  }

  const orgMap = new Map<string, TreeNode>();
  const deptMap = new Map<string, { parent: string; node: TreeNode }>();
  const positionMap = new Map<string, { parent: string; node: TreeNode }>();

  (data || []).forEach(item => {
    const positionNode: TreeNode = {
      id: `position-${item.id}`,
      name: item.position_name,
      type: 'position',
      actual_count: item.actual_count,
      planned_count: item.planned_count,
      org_name: item.org_name,
      dept_name: item.dept_name,
      position_name: item.position_name,
    };
    positionMap.set(item.id, { parent: item.dept_name, node: positionNode });

    const deptKey = `${item.org_name}-${item.dept_name}`;
    if (!deptMap.has(deptKey)) {
      const deptNode: TreeNode = {
        id: `dept-${deptKey}`,
        name: item.dept_name,
        type: 'dept',
        actual_count: 0,
        planned_count: 0,
        org_name: item.org_name,
        dept_name: item.dept_name,
        children: [],
      };
      deptMap.set(deptKey, { parent: item.org_name, node: deptNode });
    }

    if (!orgMap.has(item.org_name)) {
      const orgNode: TreeNode = {
        id: `org-${item.org_name}`,
        name: item.org_name,
        type: 'org',
        actual_count: 0,
        planned_count: 0,
        org_name: item.org_name,
        children: [],
      };
      orgMap.set(item.org_name, orgNode);
    }
  });

  positionMap.forEach(({ parent, node }) => {
    const deptKey = `${node.org_name}-${parent}`;
    const deptEntry = deptMap.get(deptKey);
    if (deptEntry) {
      deptEntry.node.children = deptEntry.node.children || [];
      deptEntry.node.children.push(node);
      deptEntry.node.actual_count += node.actual_count;
      deptEntry.node.planned_count += node.planned_count;
    }
  });

  deptMap.forEach(({ parent, node }) => {
    const orgNode = orgMap.get(parent);
    if (orgNode) {
      orgNode.children = orgNode.children || [];
      orgNode.children.push(node);
      orgNode.actual_count += node.actual_count;
      orgNode.planned_count += node.planned_count;
    }
  });

  return Array.from(orgMap.values());
}

export async function queryStaffing(params: StaffingQueryParams): Promise<{ data: OrgDeptPosition[]; total: number; page: number; page_size: number; total_pages: number }> {
  const {
    org_name,
    dept_name,
    position_name,
    page = 1,
    page_size = 20,
    sort_field,
    sort_order,
  } = params;

  let query = supabase.from('org_dept_position').select('*', { count: 'exact' });

  if (org_name) query = query.ilike('org_name', `%${org_name}%`);
  if (dept_name) query = query.ilike('dept_name', `%${dept_name}%`);
  if (position_name) query = query.ilike('position_name', `%${position_name}%`);

  const finalSortField = sort_field || 'org_sort_order';
  const finalSortOrder = sort_order || 'asc';

  const from = (page - 1) * page_size;
  const to = from + page_size - 1;

  const { data, error, count } = await query
    .order(finalSortField, { ascending: finalSortOrder === 'asc' })
    .range(from, to);

  if (error) {
    throw new Error(`查询编制数据失败: ${error.message}`);
  }

  return {
    data: data || [],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size),
  };
}

export async function upsertStaffing(record: Partial<OrgDeptPosition>): Promise<OrgDeptPosition> {
  const { data, error } = await supabase
    .from('org_dept_position')
    .upsert(record)
    .select()
    .single();

  if (error) {
    throw new Error(`保存编制数据失败: ${error.message}`);
  }

  return data;
}

export async function deleteStaffing(id: string): Promise<void> {
  const { error } = await supabase
    .from('org_dept_position')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除编制数据失败: ${error.message}`);
  }
}

export async function getStaffingQuotas(): Promise<StaffingQuota[]> {
  const { data, error } = await supabase
    .from('staffing_quota')
    .select('*')
    .order('company_name', { ascending: true })
    .order('department', { ascending: true });

  if (error) {
    throw new Error(`获取编制配额失败: ${error.message}`);
  }

  return data || [];
}

export async function upsertStaffingQuota(quota: Partial<StaffingQuota>): Promise<StaffingQuota> {
  const { data, error } = await supabase
    .from('staffing_quota')
    .upsert(quota)
    .select()
    .single();

  if (error) {
    throw new Error(`保存编制配额失败: ${error.message}`);
  }

  return data;
}

export async function deleteStaffingQuota(id: string): Promise<void> {
  const { error } = await supabase
    .from('staffing_quota')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除编制配额失败: ${error.message}`);
  }
}

export async function getOrganizationUnits(): Promise<string[]> {
  const { data, error } = await supabase
    .from('org_dept_position')
    .select('org_name')
    .distinct();

  if (error) {
    throw new Error(`获取组织单位失败: ${error.message}`);
  }

  return (data || []).map(item => item.org_name).filter(Boolean);
}

export async function getDepartmentsByCompany(companyName: string | string[]): Promise<string[]> {
  let query = supabase.from('org_dept_position').select('department').distinct();

  if (Array.isArray(companyName)) {
    query = query.in('org_name', companyName);
  } else {
    query = query.eq('org_name', companyName);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`获取部门列表失败: ${error.message}`);
  }

  return (data || []).map(item => item.department).filter(Boolean);
}

export async function getPositionsByDept(companyName: string | string[], deptName: string | string[]): Promise<string[]> {
  let query = supabase.from('org_dept_position').select('position_name').distinct();

  if (Array.isArray(companyName)) {
    query = query.in('org_name', companyName);
  } else {
    query = query.eq('org_name', companyName);
  }

  if (Array.isArray(deptName)) {
    query = query.in('department', deptName);
  } else {
    query = query.eq('department', deptName);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`获取岗位列表失败: ${error.message}`);
  }

  return (data || []).map(item => item.position_name).filter(Boolean);
}
