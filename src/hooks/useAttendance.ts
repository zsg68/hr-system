import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as attendanceService from '@/services/attendanceService';
import type { LeaveConfig, LeaveQuota, LeaveRecord } from '@/types/types';

export function useLeaveConfigs() {
  return useQuery({
    queryKey: ['leaveConfigs'],
    queryFn: attendanceService.getLeaveConfigs,
    staleTime: 10 * 60 * 1000,
  });
}

export function useLeaveConfig(id: string) {
  return useQuery({
    queryKey: ['leaveConfig', id],
    queryFn: () => attendanceService.getLeaveConfig(id),
    staleTime: 1 * 60 * 1000,
    enabled: !!id,
  });
}

export function useCreateLeaveConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: attendanceService.createLeaveConfig,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaveConfigs'] });
    },
  });
}

export function useUpdateLeaveConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, config }: { id: string; config: Partial<LeaveConfig> }) =>
      attendanceService.updateLeaveConfig(id, config),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaveConfigs'] });
    },
  });
}

export function useDeleteLeaveConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: attendanceService.deleteLeaveConfig,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaveConfigs'] });
    },
  });
}

export function useLeaveQuotas(params: { person_id?: string; year?: number; leave_type?: string }) {
  return useQuery({
    queryKey: ['leaveQuotas', params],
    queryFn: () => attendanceService.getLeaveQuotas(params),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateLeaveQuota() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: attendanceService.createLeaveQuota,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaveQuotas'] });
    },
  });
}

export function useUpdateLeaveQuota() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, quota }: { id: string; quota: Partial<LeaveQuota> }) =>
      attendanceService.updateLeaveQuota(id, quota),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaveQuotas'] });
    },
  });
}

export function useDeleteLeaveQuota() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: attendanceService.deleteLeaveQuota,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaveQuotas'] });
    },
  });
}

export function useLeaveRecordList(params: {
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
}) {
  return useQuery({
    queryKey: ['leaveRecords', params],
    queryFn: () => attendanceService.getLeaveRecordList(params),
    staleTime: 5 * 60 * 1000,
    keepPreviousData: true,
  });
}

export function useLeaveRecord(id: string) {
  return useQuery({
    queryKey: ['leaveRecord', id],
    queryFn: () => attendanceService.getLeaveRecord(id),
    staleTime: 1 * 60 * 1000,
    enabled: !!id,
  });
}

export function useCreateLeaveRecord() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: attendanceService.createLeaveRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaveRecords'] });
    },
  });
}

export function useUpdateLeaveRecord() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, record }: { id: string; record: Partial<LeaveRecord> }) =>
      attendanceService.updateLeaveRecord(id, record),
    onSuccess: (_result, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['leaveRecord', id] });
      queryClient.invalidateQueries({ queryKey: ['leaveRecords'] });
    },
  });
}

export function useDeleteLeaveRecord() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: attendanceService.deleteLeaveRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaveRecords'] });
    },
  });
}

export function useImportLeaveRecords() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: attendanceService.importLeaveRecords,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaveRecords'] });
    },
  });
}

export function useCalculateAnnualLeaveDays(personId: string) {
  return useQuery({
    queryKey: ['annualLeaveDays', personId],
    queryFn: () => attendanceService.calculateAnnualLeaveDays(personId),
    staleTime: 30 * 60 * 1000,
    enabled: !!personId,
  });
}
