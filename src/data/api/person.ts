import { supabase } from '../../db/supabase';
import type { Person, PersonQueryParams, PaginatedResult } from '@/types/types';

function isValidUUID(uuid: any): boolean {
  if (typeof uuid !== 'string') return false;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

function sanitizeObject(obj: any) {
  if (!obj) return obj;
  const result: any = {};
  Object.entries(obj).forEach(([key, value]) => {
    if (key === '_action' || key === '_id') {
      result[key] = value;
      return;
    }
    if (key === 'person_status' && (value === '' || value === null || value === undefined)) {
      result[key] = '在职';
      return;
    }
    result[key] = value === '' ? null : value;
  });
  return result;
}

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
    identity_type,
    political_status,
    person_status,
    recruitment_method,
    ids,
    has_photo,
    is_deleted = false,
  } = params;

  let query;
  if (ids && ids.length > 0) {
    query = supabase.rpc('get_persons_by_ids', { p_ids: ids }).select('id');
  } else {
    query = supabase.from('person').select('id');
  }

  if (is_deleted) {
    query = query.not('deleted_at', 'is', null);
  } else {
    query = query.is('deleted_at', null);
  }

  if (keyword) {
    query = query.filter('matches_keyword', 'eq', keyword);
  }

  if (has_photo === true) {
    query = query.not('photo_url', 'is', null);
  } else if (has_photo === false) {
    query = query.is('photo_url', null);
  }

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

  const { data, error } = await query;

  if (error) {
    throw new Error(`获取人员 ID 失败: ${error.message}`);
  }

  return (data || []).map(p => p.id);
}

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
    identity_type,
    political_status,
    person_status,
    recruitment_method,
    has_photo,
    sort_field,
    sort_order,
    page = 1,
    page_size = 20,
    is_deleted = false,
    ids,
  } = params;

  const selectStr = '*, parttime_count:parttime(count)';

  let query;
  if (ids && ids.length > 0) {
    query = supabase.rpc('get_persons_by_ids', { p_ids: ids }, { count: 'exact' }).select(selectStr);
  } else {
    query = supabase.from('person').select(selectStr, { count: 'exact' });
  }

  if (is_deleted) {
    query = query.not('deleted_at', 'is', null);
  } else {
    query = query.is('deleted_at', null);
  }

  if (keyword) {
    query = query.filter('matches_keyword', 'eq', keyword);
  }

  if (has_photo === true) {
    query = query.not('photo_url', 'is', null);
  } else if (has_photo === false) {
    query = query.is('photo_url', null);
  }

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

  const from = (page - 1) * page_size;
  const to = from + page_size - 1;

  let finalSortField = sort_field || 'created_at';
  let finalSortOrder = sort_order || 'desc';

  if (finalSortField === 'completeness') {
    finalSortField = 'completeness_score';
  }

  const { data, error, count } = await query
    .order(finalSortField, { ascending: finalSortOrder === 'asc' })
    .range(from, to);

  if (error) {
    throw new Error(`查询人员列表失败: ${error.message}`);
  }

  return {
    data: (data || []).map((p: any) => ({
      ...p,
      parttime_count: p.parttime_count?.[0]?.count || 0,
    })),
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size),
  };
}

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

export async function createPerson(person: Omit<Person, 'id' | 'created_at' | 'updated_at'>): Promise<Person> {
  const { data, error } = await supabase
    .from('person')
    .insert(person)
    .select()
    .single();

  if (error) {
    throw new Error(`创建人员失败: ${error.message}`);
  }

  return data;
}

export async function updatePerson(id: string, person: Partial<Person>): Promise<Person> {
  const { data, error } = await supabase
    .from('person')
    .update({ ...person, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新人员失败: ${error.message}`);
  }

  return data;
}

export async function deletePerson(id: string): Promise<void> {
  const { error } = await supabase
    .from('person')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    throw new Error(`删除人员失败: ${error.message}`);
  }
}

export async function restorePerson(id: string): Promise<void> {
  const { error } = await supabase
    .from('person')
    .update({ deleted_at: null })
    .eq('id', id);

  if (error) {
    throw new Error(`恢复人员失败: ${error.message}`);
  }
}

export async function permanentlyDeletePerson(id: string): Promise<void> {
  const { error } = await supabase
    .from('person')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`永久删除人员失败: ${error.message}`);
  }
}

export async function batchDeletePersons(ids: string[]): Promise<void> {
  const CHUNK_SIZE = 100;
  for (let i = 0; i < ids.length; i += CHUNK_SIZE) {
    const chunk = ids.slice(i, i + CHUNK_SIZE);
    const { error } = await supabase
      .from('person')
      .update({ deleted_at: new Date().toISOString() })
      .in('id', chunk);

    if (error) {
      throw new Error(`批量删除人员失败: ${error.message}`);
    }
  }
}

export async function batchRestorePersons(ids: string[]): Promise<void> {
  const CHUNK_SIZE = 100;
  for (let i = 0; i < ids.length; i += CHUNK_SIZE) {
    const chunk = ids.slice(i, i + CHUNK_SIZE);
    const { error } = await supabase
      .from('person')
      .update({ deleted_at: null })
      .in('id', chunk);

    if (error) {
      throw new Error(`批量恢复人员失败: ${error.message}`);
    }
  }
}

export async function bulkImportPersons(
  persons: Partial<Person>[],
  mode: 'append' | 'update' | 'overwrite',
  onProgress?: (current: number, total: number, message: string) => void
): Promise<{ success: number; failed: number; errors: string[] }> {
  let success = 0;
  let failed = 0;
  const errors: string[] = [];

  const BATCH_SIZE = 50;
  for (let i = 0; i < persons.length; i += BATCH_SIZE) {
    const batch = persons.slice(i, i + BATCH_SIZE);
    onProgress?.(i, persons.length, `正在处理：第 ${Math.floor(i / BATCH_SIZE) + 1} 批次`);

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
    const toInsert: any[] = [];
    const toUpdate: { id: string; data: any }[] = [];

    for (const personData of batch) {
      try {
        if (!personData.id_card) throw new Error('缺失身份证号');

        const sanitizedData = sanitizeObject(personData);
        const existing = existingMap.get(personData.id_card);

        if (existing) {
          if (existing.deleted_at) {
            toUpdate.push({
              id: existing.id,
              data: { ...sanitizedData, deleted_at: null, updated_at: new Date().toISOString() },
            });
            continue;
          }

          if (mode === 'append') {
            success++;
            continue;
          }

          toUpdate.push({
            id: existing.id,
            data: { ...sanitizedData, updated_at: new Date().toISOString() },
          });
        } else {
          toInsert.push({
            ...sanitizedData,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        }
      } catch (err) {
        failed++;
        errors.push(`身份证号 ${personData.id_card || '未知'}: ${(err as Error).message}`);
      }
    }

    if (toInsert.length > 0) {
      const { error: insErr } = await supabase.from('person').insert(toInsert);
      if (insErr) {
        failed += toInsert.length;
        errors.push(`批量插入失败: ${insErr.message}`);
      } else {
        success += toInsert.length;
      }
    }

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

export async function uploadPersonPhoto(file: File, fileName: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from('photos')
    .upload(fileName, file, {
      upsert: true,
      contentType: file.type,
    });

  if (error) {
    throw new Error(`上传照片失败: ${error.message}`);
  }

  const { data: { publicUrl } } = supabase.storage
    .from('photos')
    .getPublicUrl(data.path);

  return publicUrl;
}

export async function getEducationsByPersonId(personId: string): Promise<any[]> {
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

export async function getWorkExperiencesByPersonId(personId: string): Promise<any[]> {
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

export async function getFamilyMembersByPersonId(personId: string): Promise<any[]> {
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

export async function getRewardPunishmentsByPersonId(personId: string): Promise<any[]> {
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

export async function getAnnualAssessmentsByPersonId(personId: string): Promise<any[]> {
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

export async function getCertificateQualificationsByPersonId(personId: string): Promise<any[]> {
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
    throw new Error(`获取资质证书失败: ${(error as Error).message}`);
  }
}

export async function getContractsByPersonId(personId: string): Promise<any[]> {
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

export async function getPassportsByPersonId(personId: string): Promise<any[]> {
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

export async function getParttimesByPersonId(personId: string): Promise<any[]> {
  if (!isValidUUID(personId)) return [];
  const { data, error } = await supabase
    .from('parttime')
    .select('*')
    .eq('person_id', personId)
    .order('start_date', { ascending: false });

  if (error) {
    throw new Error(`获取兼职信息失败: ${error.message}`);
  }

  return data || [];
}
