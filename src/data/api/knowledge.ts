import { supabase } from '../../db/supabase';
import type { KBCategory, KBDocument, KBDocumentQueryParams, KBDocumentVersion } from '@/types/types';

export async function getKBCategories(companyName?: string): Promise<KBCategory[]> {
  let query = supabase.from('kb_category').select('*').order('sort_order', { ascending: true });
  if (companyName) query = query.eq('company_name', companyName);

  const { data, error } = await query;

  if (error) {
    throw new Error(`获取知识分类失败: ${error.message}`);
  }

  return data || [];
}

export async function createKBCategory(category: Omit<KBCategory, 'id' | 'created_at' | 'updated_at'>): Promise<KBCategory> {
  const { data, error } = await supabase
    .from('kb_category')
    .insert(category)
    .select()
    .single();

  if (error) {
    throw new Error(`创建知识分类失败: ${error.message}`);
  }

  return data;
}

export async function updateKBCategory(id: string, category: Partial<KBCategory>): Promise<KBCategory> {
  const { data, error } = await supabase
    .from('kb_category')
    .update({ ...category, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新知识分类失败: ${error.message}`);
  }

  return data;
}

export async function deleteKBCategory(id: string): Promise<void> {
  const { error } = await supabase
    .from('kb_category')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除知识分类失败: ${error.message}`);
  }
}

export async function queryKBDocuments(params: KBDocumentQueryParams): Promise<{ data: KBDocument[]; total: number; page: number; page_size: number; total_pages: number }> {
  const { title, category_id, doc_type, status, tags, created_by, company_name, page = 1, page_size = 20, sort_field, sort_order } = params;

  let query = supabase.from('kb_document').select('*, kb_category(name), creator:profiles(full_name), updater:profiles!kb_document_updated_by_fkey(full_name)', { count: 'exact' });

  if (title) query = query.ilike('title', `%${title}%`);
  if (category_id) query = query.eq('category_id', category_id);
  if (doc_type && doc_type !== 'all') query = query.eq('doc_type', doc_type);
  if (status && status !== 'all') query = query.eq('status', status);
  if (created_by) query = query.eq('created_by', created_by);
  if (company_name) query = query.eq('company_name', company_name);

  if (tags && tags.length > 0) {
    tags.forEach(tag => {
      query = query.ilike('tags', `%${tag}%`);
    });
  }

  const finalSortField = sort_field || 'updated_at';
  const finalSortOrder = sort_order || 'desc';

  const from = (page - 1) * page_size;
  const to = from + page_size - 1;

  const { data, error, count } = await query
    .order(finalSortField, { ascending: finalSortOrder === 'asc' })
    .range(from, to);

  if (error) {
    throw new Error(`查询知识库文档失败: ${error.message}`);
  }

  return {
    data: data || [],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size),
  };
}

export async function getKBDocumentById(id: string): Promise<KBDocument | null> {
  const { data, error } = await supabase
    .from('kb_document')
    .select('*, kb_category(name), creator:profiles(full_name), updater:profiles!kb_document_updated_by_fkey(full_name)')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`获取知识库文档失败: ${error.message}`);
  }

  return data;
}

export async function createKBDocument(document: Omit<KBDocument, 'id' | 'created_at' | 'updated_at' | 'view_count'>): Promise<KBDocument> {
  const { data, error } = await supabase
    .from('kb_document')
    .insert({ ...document, view_count: 0 })
    .select()
    .single();

  if (error) {
    throw new Error(`创建知识库文档失败: ${error.message}`);
  }

  return data;
}

export async function updateKBDocument(id: string, document: Partial<KBDocument>): Promise<KBDocument> {
  const { data, error } = await supabase
    .from('kb_document')
    .update({ ...document, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`更新知识库文档失败: ${error.message}`);
  }

  return data;
}

export async function deleteKBDocument(id: string): Promise<void> {
  const { error } = await supabase
    .from('kb_document')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`删除知识库文档失败: ${error.message}`);
  }
}

export async function incrementDocumentViewCount(id: string): Promise<void> {
  const { error } = await supabase.rpc('increment_kb_view_count', { doc_id: id });
  if (error) {
    throw new Error(`更新浏览次数失败: ${error.message}`);
  }
}

export async function getDocumentVersions(documentId: string): Promise<KBDocumentVersion[]> {
  const { data, error } = await supabase
    .from('kb_document_version')
    .select('*, modified_by_name:profiles(full_name)')
    .eq('document_id', documentId)
    .order('modified_at', { ascending: false });

  if (error) {
    throw new Error(`获取文档版本失败: ${error.message}`);
  }

  return data || [];
}

export async function createDocumentVersion(version: Omit<KBDocumentVersion, 'id' | 'modified_at'>): Promise<KBDocumentVersion> {
  const { data, error } = await supabase
    .from('kb_document_version')
    .insert({ ...version, modified_at: new Date().toISOString() })
    .select()
    .single();

  if (error) {
    throw new Error(`创建文档版本失败: ${error.message}`);
  }

  return data;
}

export async function searchKBDocuments(keyword: string, companyName?: string): Promise<KBDocument[]> {
  let query = supabase
    .from('kb_document')
    .select('*')
    .ilike('title', `%${keyword}%`)
    .or(`keywords.ilike.%${keyword}%,content.ilike.%${keyword}%`);

  if (companyName) query = query.eq('company_name', companyName);

  const { data, error } = await query.limit(20);

  if (error) {
    throw new Error(`搜索知识库失败: ${error.message}`);
  }

  return data || [];
}
