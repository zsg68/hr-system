import { supabase } from '../../db/supabase';
import type { MeetingArchive, MeetingMaterial, MeetingExecution, MeetingQueryParams } from '@/types/types';

export async function queryMeetings(params: MeetingQueryParams): Promise<{ data: MeetingArchive[]; total: number; page: number; page_size: number; total_pages: number }> {
  const { archive_number, title, issue_type, meeting_name, date_start, date_end, company_name, department, status, page = 1, page_size = 20 } = params;

  let query = supabase.from('meeting_archive').select('*', { count: 'exact' });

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
    .range(from, to);

  if (error) {
    throw new Error(`查询会议档案失败: ${error.message}`);
  }

  return {
    data: data || [],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size),
  };
}

export async function getMeetingById(id: string): Promise<MeetingArchive | null> {
  const { data, error } = await supabase
    .from('meeting_archive')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`获取会议档案失败: ${error.message}`);
  }

  return data;
}

export async function createMeeting(meeting: Omit<MeetingArchive, 'id' | 'created_at' | 'updated_at'>): Promise<MeetingArchive> {
  const { data, error } = await supabase
    .from('meeting_archive')
    .insert(meeting)
    .select()
    .single();

  if (error) {
    throw new Error(`创建会议档案失败: ${error.message}`);
  }

  return data;
}

export async function updateMeeting(id: string, meeting: Partial<MeetingArchive>): Promise<MeetingArchive> {
  const { data, error } = await supabase
    .from('meeting_archive')
    .update({ ...meeting, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新会议档案失败: ${error.message}`);
  }

  return data;
}

export async function deleteMeeting(id: string): Promise<void> {
  const { error } = await supabase
    .from('meeting_archive')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除会议档案失败: ${error.message}`);
  }
}

export async function getMeetingMaterials(archiveId: string): Promise<MeetingMaterial[]> {
  const { data, error } = await supabase
    .from('meeting_material')
    .select('*')
    .eq('archive_id', archiveId)
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(`获取会议资料失败: ${error.message}`);
  }

  return data || [];
}

export async function createMeetingMaterial(material: Omit<MeetingMaterial, 'id' | 'created_at'>): Promise<MeetingMaterial> {
  const { data, error } = await supabase
    .from('meeting_material')
    .insert(material)
    .select()
    .single();

  if (error) {
    throw new Error(`创建会议资料失败: ${error.message}`);
  }

  return data;
}

export async function deleteMeetingMaterial(id: string): Promise<void> {
  const { error } = await supabase
    .from('meeting_material')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除会议资料失败: ${error.message}`);
  }
}

export async function getMeetingExecutions(archiveId: string): Promise<MeetingExecution[]> {
  const { data, error } = await supabase
    .from('meeting_execution')
    .select('*')
    .eq('archive_id', archiveId)
    .order('execution_date', { ascending: true });

  if (error) {
    throw new Error(`获取执行记录失败: ${error.message}`);
  }

  return data || [];
}

export async function createMeetingExecution(execution: Omit<MeetingExecution, 'id' | 'created_at' | 'updated_at'>): Promise<MeetingExecution> {
  const { data, error } = await supabase
    .from('meeting_execution')
    .insert(execution)
    .select()
    .single();

  if (error) {
    throw new Error(`创建执行记录失败: ${error.message}`);
  }

  return data;
}

export async function updateMeetingExecution(id: string, execution: Partial<MeetingExecution>): Promise<MeetingExecution> {
  const { data, error } = await supabase
    .from('meeting_execution')
    .update({ ...execution, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新执行记录失败: ${error.message}`);
  }

  return data;
}

export async function deleteMeetingExecution(id: string): Promise<void> {
  const { error } = await supabase
    .from('meeting_execution')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除执行记录失败: ${error.message}`);
  }
}

export async function batchImportMeetings(meetings: Omit<MeetingArchive, 'id' | 'created_at' | 'updated_at'>[]): Promise<{ success: number; failed: number; errors: string[] }> {
  let success = 0;
  let failed = 0;
  const errors: string[] = [];

  const BATCH_SIZE = 50;
  for (let i = 0; i < meetings.length; i += BATCH_SIZE) {
    const batch = meetings.slice(i, i + BATCH_SIZE);
    const records = batch.map(m => ({
      ...m,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));

    const { error } = await supabase.from('meeting_archive').insert(records);
    if (error) {
      failed += batch.length;
      errors.push(`批量插入失败: ${error.message}`);
    } else {
      success += batch.length;
    }
  }

  return { success, failed, errors };
}

export async function getMeetingStatistics(companyName?: string, month?: string): Promise<{ total: number; byStatus: Record<string, number>; byIssueType: Record<string, number> }> {
  let query = supabase.from('meeting_archive').select('status, issue_type');
  if (companyName) query = query.eq('company_name', companyName);

  const { data, error } = await query;
  if (error) throw error;

  const result = {
    total: data?.length || 0,
    byStatus: {} as Record<string, number>,
    byIssueType: {} as Record<string, number>,
  };

  (data || []).forEach(meeting => {
    result.byStatus[meeting.status] = (result.byStatus[meeting.status] || 0) + 1;
    result.byIssueType[meeting.issue_type] = (result.byIssueType[meeting.issue_type] || 0) + 1;
  });

  return result;
}
