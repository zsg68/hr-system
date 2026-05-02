import * as knowledgeApi from '@/data/api/knowledge';
import type { KBCategory, KBDocument, KBDocumentQueryParams, KBDocumentVersion } from '@/types/types';

export async function getKBCategories(companyName?: string): Promise<KBCategory[]> {
  return await knowledgeApi.getKBCategories(companyName);
}

export async function createKBCategory(category: Omit<KBCategory, 'id' | 'created_at' | 'updated_at'>): Promise<KBCategory> {
  return await knowledgeApi.createKBCategory(category);
}

export async function updateKBCategory(id: string, category: Partial<KBCategory>): Promise<KBCategory> {
  return await knowledgeApi.updateKBCategory(id, category);
}

export async function deleteKBCategory(id: string): Promise<void> {
  return await knowledgeApi.deleteKBCategory(id);
}

export async function getKBDocumentList(params: KBDocumentQueryParams): Promise<{ data: KBDocument[]; total: number; page: number; page_size: number; total_pages: number }> {
  return await knowledgeApi.queryKBDocuments(params);
}

export async function getKBDocument(id: string): Promise<KBDocument | null> {
  return await knowledgeApi.getKBDocumentById(id);
}

export async function createKBDocument(document: Omit<KBDocument, 'id' | 'created_at' | 'updated_at' | 'view_count'>): Promise<KBDocument> {
  return await knowledgeApi.createKBDocument(document);
}

export async function updateKBDocument(id: string, document: Partial<KBDocument>): Promise<KBDocument> {
  return await knowledgeApi.updateKBDocument(id, document);
}

export async function deleteKBDocument(id: string): Promise<void> {
  return await knowledgeApi.deleteKBDocument(id);
}

export async function incrementViewCount(id: string): Promise<void> {
  return await knowledgeApi.incrementDocumentViewCount(id);
}

export async function getDocumentVersions(documentId: string): Promise<KBDocumentVersion[]> {
  return await knowledgeApi.getDocumentVersions(documentId);
}

export async function createDocumentVersion(version: Omit<KBDocumentVersion, 'id' | 'modified_at'>): Promise<KBDocumentVersion> {
  return await knowledgeApi.createDocumentVersion(version);
}

export async function searchDocuments(keyword: string, companyName?: string): Promise<KBDocument[]> {
  return await knowledgeApi.searchKBDocuments(keyword, companyName);
}
