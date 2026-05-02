import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as salaryService from '@/services/salaryService';
import type { SalaryBudget, SalaryBudgetQueryParams, SalaryPayment, SalaryPaymentQueryParams } from '@/types/types';

export function useSalaryBudgetList(params: SalaryBudgetQueryParams) {
  return useQuery({
    queryKey: ['salaryBudgets', params],
    queryFn: () => salaryService.getSalaryBudgetList(params),
    staleTime: 5 * 60 * 1000,
    keepPreviousData: true,
  });
}

export function useSalaryBudget(id: string) {
  return useQuery({
    queryKey: ['salaryBudget', id],
    queryFn: () => salaryService.getSalaryBudget(id),
    staleTime: 1 * 60 * 1000,
    enabled: !!id,
  });
}

export function useCreateSalaryBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: salaryService.createSalaryBudgetRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salaryBudgets'] });
    },
  });
}

export function useUpdateSalaryBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, budget }: { id: string; budget: Partial<SalaryBudget> }) =>
      salaryService.updateSalaryBudgetRecord(id, budget),
    onSuccess: (_result, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['salaryBudget', id] });
      queryClient.invalidateQueries({ queryKey: ['salaryBudgets'] });
    },
  });
}

export function useDeleteSalaryBudget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: salaryService.deleteSalaryBudgetRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salaryBudgets'] });
    },
  });
}

export function useSalaryPaymentList(params: SalaryPaymentQueryParams) {
  return useQuery({
    queryKey: ['salaryPayments', params],
    queryFn: () => salaryService.getSalaryPaymentList(params),
    staleTime: 5 * 60 * 1000,
    keepPreviousData: true,
  });
}

export function useSalaryPayment(id: string) {
  return useQuery({
    queryKey: ['salaryPayment', id],
    queryFn: () => salaryService.getSalaryPayment(id),
    staleTime: 1 * 60 * 1000,
    enabled: !!id,
  });
}

export function useCreateSalaryPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: salaryService.createSalaryPaymentRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salaryPayments'] });
    },
  });
}

export function useUpdateSalaryPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payment }: { id: string; payment: Partial<SalaryPayment> }) =>
      salaryService.updateSalaryPaymentRecord(id, payment),
    onSuccess: (_result, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['salaryPayment', id] });
      queryClient.invalidateQueries({ queryKey: ['salaryPayments'] });
    },
  });
}

export function useDeleteSalaryPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: salaryService.deleteSalaryPaymentRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salaryPayments'] });
    },
  });
}

export function useImportSalaryPayments() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: salaryService.importSalaryPayments,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salaryPayments'] });
    },
  });
}

export function useSalaryExecutionAnalysis(year: number) {
  return useQuery({
    queryKey: ['salaryExecutionAnalysis', year],
    queryFn: () => salaryService.getSalaryExecutionAnalysis(year),
    staleTime: 30 * 60 * 1000,
  });
}

export function useSalaryTrendData(startYear: number, endYear: number) {
  return useQuery({
    queryKey: ['salaryTrendData', startYear, endYear],
    queryFn: () => salaryService.getSalaryTrendData(startYear, endYear),
    staleTime: 60 * 60 * 1000,
  });
}

export function useSalaryStructureSummary(year: number) {
  return useQuery({
    queryKey: ['salaryStructureSummary', year],
    queryFn: () => salaryService.getSalaryStructureSummary(year),
    staleTime: 30 * 60 * 1000,
  });
}

export function useTotalSalaryByMonth(year: number) {
  return useQuery({
    queryKey: ['totalSalaryByMonth', year],
    queryFn: () => salaryService.getTotalSalaryByMonth(year),
    staleTime: 30 * 60 * 1000,
  });
}
