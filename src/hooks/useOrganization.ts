import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as organizationService from '@/services/organizationService';
import type { OrgDeptPosition, StaffingQuota, StaffingQueryParams } from '@/types/types';

export function useOrgTree() {
  return useQuery({
    queryKey: ['orgTree'],
    queryFn: organizationService.getOrgDeptPositionTree,
    staleTime: 10 * 60 * 1000,
  });
}

export function useStaffingList(params: StaffingQueryParams) {
  return useQuery({
    queryKey: ['staffingList', params],
    queryFn: () => organizationService.getStaffingList(params),
    staleTime: 5 * 60 * 1000,
    keepPreviousData: true,
  });
}

export function useCreateStaffing() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: organizationService.createStaffing,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgTree'] });
      queryClient.invalidateQueries({ queryKey: ['staffingList'] });
    },
  });
}

export function useUpdateStaffing() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, record }: { id: string; record: Partial<OrgDeptPosition> }) =>
      organizationService.updateStaffing(id, record),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgTree'] });
      queryClient.invalidateQueries({ queryKey: ['staffingList'] });
    },
  });
}

export function useDeleteStaffing() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: organizationService.deleteStaffing,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orgTree'] });
      queryClient.invalidateQueries({ queryKey: ['staffingList'] });
    },
  });
}

export function useStaffingQuotas() {
  return useQuery({
    queryKey: ['staffingQuotas'],
    queryFn: organizationService.getStaffingQuotas,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateStaffingQuota() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: organizationService.createStaffingQuota,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staffingQuotas'] });
    },
  });
}

export function useUpdateStaffingQuota() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, quota }: { id: string; quota: Partial<StaffingQuota> }) =>
      organizationService.updateStaffingQuota(id, quota),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staffingQuotas'] });
    },
  });
}

export function useDeleteStaffingQuota() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: organizationService.deleteStaffingQuota,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staffingQuotas'] });
    },
  });
}
