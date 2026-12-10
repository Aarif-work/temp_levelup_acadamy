import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { evaluationsApi } from '../services/evaluationsApi';

export const EVALUATION_KEYS = {
  all: ['teacher-evaluations'],
  list: (filters) => ['teacher-evaluations', 'list', filters],
  detail: (id) => ['teacher-evaluations', 'detail', id],
};

export function useEvaluationsList(filters = {}) {
  return useQuery({
    queryKey: EVALUATION_KEYS.list(filters),
    queryFn: () => evaluationsApi.listEvaluations(filters),
  });
}

export function useEvaluationDetail(evaluationId) {
  return useQuery({
    queryKey: EVALUATION_KEYS.detail(evaluationId),
    queryFn: () => evaluationsApi.getEvaluationById(evaluationId),
    enabled: Boolean(evaluationId),
  });
}

export function useUploadEvaluation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (formData) => evaluationsApi.uploadEvaluation(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EVALUATION_KEYS.all });
    },
  });
}

export function useDeleteEvaluation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (evaluationId) => evaluationsApi.deleteEvaluation(evaluationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EVALUATION_KEYS.all });
    },
  });
}

