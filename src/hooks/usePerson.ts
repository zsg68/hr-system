import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as personService from '@/services/personService';
import type { Person, PersonQueryParams } from '@/types/types';

export function usePersonList(params: PersonQueryParams) {
  return useQuery({
    queryKey: ['persons', params],
    queryFn: () => personService.getPersonList(params),
    staleTime: 5 * 60 * 1000,
    keepPreviousData: true,
  });
}

export function usePersonDetail(id: string) {
  return useQuery({
    queryKey: ['person', id],
    queryFn: () => personService.getPersonWithDetail(id),
    staleTime: 1 * 60 * 1000,
    enabled: !!id,
  });
}

export function useCreatePerson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: personService.createPersonRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['persons'] });
    },
  });
}

export function useUpdatePerson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Person> }) =>
      personService.updatePersonRecord(id, data),
    onSuccess: (_result, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['person', id] });
      queryClient.invalidateQueries({ queryKey: ['persons'] });
    },
  });
}

export function useDeletePerson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: personService.deletePersonRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['persons'] });
    },
  });
}

export function useRestorePerson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: personService.restorePersonRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['persons'] });
    },
  });
}

export function useBatchDeletePersons() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: personService.batchDeletePersonRecords,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['persons'] });
    },
  });
}

export function useImportPersons() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ persons, mode }: { persons: Partial<Person>[]; mode: 'append' | 'update' | 'overwrite' }) =>
      personService.importPersonData(persons, mode),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['persons'] });
    },
  });
}
