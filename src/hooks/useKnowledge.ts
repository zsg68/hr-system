import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as knowledgeService from '@/services/knowledgeService';
import type { KBCategory, KBDocument, KBDocumentQueryParams } from '@/types/types';

export function useKBCategories(companyName?: string) {
  return useQuery({
    queryKey: ['kbCategories', companyName],
    queryFn: () => knowledgeService.getKBCategories(companyName),
    staleTime: 10 * 60 * 1000,
  });
}

export function useCreateKBCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: knowledgeService.createKBCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kbCategories'] });
    },
  });
}

export function useUpdateKBCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, category }: { id: string; category: Partial<KBCategory> }) =>
      knowledgeService.updateKBCategory(id, category),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kbCategories'] });
    },
  });
}

export function useDeleteKBCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: knowledgeService.deleteKBCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kbCategories'] });
    },
  });
}

export function useKBDocumentList(params: KBDocumentQueryParams) {
  return useQuery({
    queryKey: ['kbDocuments', params],
    queryFn: () => knowledgeService.getKBDocumentList(params),
    staleTime: 5 * 60 * 1000,
    keepPreviousData: true,
  });
}

export function useKBDocument(id: string) {
  return useQuery({
    queryKey: ['kbDocument', id],
    queryFn: () => knowledgeService.getKBDocument(id),
    staleTime: 1 * 60 * 1000,
    enabled: !!id,
  });
}

export function useCreateKBDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: knowledgeService.createKBDocument,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kbDocuments'] });
    },
  });
}

export function useUpdateKBDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, document }: { id: string; document: Partial<KBDocument> }) =>
      knowledgeService.updateKBDocument(id, document),
    onSuccess: (_result, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['kbDocument', id] });
      queryClient.invalidateQueries({ queryKey: ['kbDocuments'] });
    },
  });
}

export function useDeleteKBDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: knowledgeService.deleteKBDocument,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kbDocuments'] });
    },
  });
}

export function useIncrementViewCount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: knowledgeService.incrementViewCount,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['kbDocument', id] });
    },
  });
}

export function useDocumentVersions(documentId: string) {
  return useQuery({
    queryKey: ['documentVersions', documentId],
    queryFn: () => knowledgeService.getDocumentVersions(documentId),
    staleTime: 1 * 60 * 1000,
    enabled: !!documentId,
  });
}

export function useCreateDocumentVersion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: knowledgeService.createDocumentVersion,
    onSuccess: (_result, { document_id }) => {
      queryClient.invalidateQueries({ queryKey: ['documentVersions', document_id] });
    },
  });
}

export function useSearchDocuments(keyword: string, companyName?: string) {
  return useQuery({
    queryKey: ['searchDocuments', keyword, companyName],
    queryFn: () => knowledgeService.searchDocuments(keyword, companyName),
    staleTime: 1 * 60 * 1000,
    enabled: !!keyword,
  });
}
