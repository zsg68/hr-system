import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as alertService from '@/services/alertService';

export function useRetirementAlerts(params: {
  alert_level?: number;
  company_name?: string;
  department?: string;
  min_days?: number;
  max_days?: number;
  gender?: string;
  retirement_month?: string;
  page?: number;
  page_size?: number;
}) {
  return useQuery({
    queryKey: ['retirementAlerts', params],
    queryFn: () => alertService.getRetirementAlerts(params),
    staleTime: 10 * 60 * 1000,
    keepPreviousData: true,
  });
}

export function useRetirementConfig() {
  return useQuery({
    queryKey: ['retirementConfig'],
    queryFn: alertService.getRetirementConfig,
    staleTime: 30 * 60 * 1000,
  });
}

export function useRetirementSummary(companyName?: string, month?: string) {
  return useQuery({
    queryKey: ['retirementSummary', companyName, month],
    queryFn: () => alertService.getRetirementSummary(companyName, month),
    staleTime: 5 * 60 * 1000,
  });
}

export function useContractAlerts(days?: number) {
  return useQuery({
    queryKey: ['contractAlerts', days],
    queryFn: () => alertService.getContractExpiryAlerts(days),
    staleTime: 30 * 60 * 1000,
  });
}

export function useCertificateAlerts(days?: number) {
  return useQuery({
    queryKey: ['certificateAlerts', days],
    queryFn: () => alertService.getCertificateExpiryAlerts(days),
    staleTime: 30 * 60 * 1000,
  });
}

export function usePendingAlerts() {
  return useQuery({
    queryKey: ['pendingAlerts'],
    queryFn: alertService.getPendingAlerts,
    staleTime: 1 * 60 * 1000,
  });
}

export function useAlertEvents(params?: { status?: string; person_name?: string; alert_type?: string }) {
  return useQuery({
    queryKey: ['alertEvents', params],
    queryFn: () => alertService.getAlertEvents(params),
    staleTime: 5 * 60 * 1000,
  });
}

export function useAlertRules() {
  return useQuery({
    queryKey: ['alertRules'],
    queryFn: alertService.getAlertRules,
    staleTime: 30 * 60 * 1000,
  });
}

export function useUpdateRetirementConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: alertService.updateRetirementConfig,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['retirementConfig'] });
    },
  });
}

export function useRefreshRetirementAlerts() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: alertService.refreshRetirementAlerts,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['retirementAlerts'] });
      queryClient.invalidateQueries({ queryKey: ['retirementSummary'] });
    },
  });
}

export function useHandleAlert() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status, operatorId }: { id: string; status: 'handled' | 'ignored'; operatorId: string }) =>
      alertService.handleAlert(id, status, operatorId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alertEvents'] });
      queryClient.invalidateQueries({ queryKey: ['pendingAlerts'] });
    },
  });
}

export function useSaveAlertRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: alertService.saveAlertRule,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alertRules'] });
    },
  });
}

export function useDeleteAlertRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: alertService.removeAlertRule,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alertRules'] });
    },
  });
}
