import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as meetingService from '@/services/meetingService';
import type { MeetingArchive, MeetingMaterial, MeetingExecution, MeetingQueryParams } from '@/types/types';

export function useMeetingList(params: MeetingQueryParams) {
  return useQuery({
    queryKey: ['meetings', params],
    queryFn: () => meetingService.getMeetingList(params),
    staleTime: 5 * 60 * 1000,
    keepPreviousData: true,
  });
}

export function useMeeting(id: string) {
  return useQuery({
    queryKey: ['meeting', id],
    queryFn: () => meetingService.getMeeting(id),
    staleTime: 1 * 60 * 1000,
    enabled: !!id,
  });
}

export function useCreateMeeting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: meetingService.createMeetingRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meetings'] });
    },
  });
}

export function useUpdateMeeting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, meeting }: { id: string; meeting: Partial<MeetingArchive> }) =>
      meetingService.updateMeetingRecord(id, meeting),
    onSuccess: (_result, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['meeting', id] });
      queryClient.invalidateQueries({ queryKey: ['meetings'] });
    },
  });
}

export function useDeleteMeeting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: meetingService.deleteMeetingRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meetings'] });
    },
  });
}

export function useMeetingMaterials(archiveId: string) {
  return useQuery({
    queryKey: ['meetingMaterials', archiveId],
    queryFn: () => meetingService.getMeetingMaterials(archiveId),
    staleTime: 1 * 60 * 1000,
    enabled: !!archiveId,
  });
}

export function useCreateMeetingMaterial() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: meetingService.createMeetingMaterial,
    onSuccess: (_result, { archive_id }) => {
      queryClient.invalidateQueries({ queryKey: ['meetingMaterials', archive_id] });
    },
  });
}

export function useDeleteMeetingMaterial() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, archiveId }: { id: string; archiveId: string }) => {
      return meetingService.deleteMeetingMaterial(id);
    },
    onSuccess: (_result, { archiveId }) => {
      queryClient.invalidateQueries({ queryKey: ['meetingMaterials', archiveId] });
    },
  });
}

export function useMeetingExecutions(archiveId: string) {
  return useQuery({
    queryKey: ['meetingExecutions', archiveId],
    queryFn: () => meetingService.getMeetingExecutions(archiveId),
    staleTime: 1 * 60 * 1000,
    enabled: !!archiveId,
  });
}

export function useCreateMeetingExecution() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: meetingService.createMeetingExecution,
    onSuccess: (_result, { archive_id }) => {
      queryClient.invalidateQueries({ queryKey: ['meetingExecutions', archive_id] });
    },
  });
}

export function useUpdateMeetingExecution() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, execution }: { id: string; execution: Partial<MeetingExecution> }) =>
      meetingService.updateMeetingExecution(id, execution),
    onSuccess: (_result, { execution }) => {
      queryClient.invalidateQueries({ queryKey: ['meetingExecutions', execution.archive_id] });
    },
  });
}

export function useDeleteMeetingExecution() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, archiveId }: { id: string; archiveId: string }) => {
      return meetingService.deleteMeetingExecution(id);
    },
    onSuccess: (_result, { archiveId }) => {
      queryClient.invalidateQueries({ queryKey: ['meetingExecutions', archiveId] });
    },
  });
}

export function useImportMeetings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: meetingService.importMeetings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meetings'] });
    },
  });
}

export function useMeetingStatistics(companyName?: string, month?: string) {
  return useQuery({
    queryKey: ['meetingStatistics', companyName, month],
    queryFn: () => meetingService.getMeetingStatistics(companyName, month),
    staleTime: 10 * 60 * 1000,
  });
}
