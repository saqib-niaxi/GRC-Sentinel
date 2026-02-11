import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { riskService } from '../services/risk.service';
import toast from 'react-hot-toast';
import type {
  IRiskRecordCreate,
  IRiskRecordUpdate,
  IRiskQueryParams,
} from '@shared/types';

export function useRisks(params: IRiskQueryParams = {}) {
  return useQuery({
    queryKey: ['risks', params],
    queryFn: () => riskService.getAll(params),
  });
}

export function useRisk(id: string | null) {
  return useQuery({
    queryKey: ['risk', id],
    queryFn: () => (id ? riskService.getById(id) : null),
    enabled: !!id,
  });
}

export function useCreateRisk() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: IRiskRecordCreate) => riskService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['risks'] });
      toast.success('Risk record created successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create risk record');
    },
  });
}

export function useUpdateRisk() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: IRiskRecordUpdate }) =>
      riskService.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['risks'] });
      queryClient.invalidateQueries({ queryKey: ['risk', variables.id] });
      toast.success('Risk record updated successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update risk record');
    },
  });
}

export function useDeleteRisk() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => riskService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['risks'] });
      toast.success('Risk record deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete risk record');
    },
  });
}

export function useImportRisks() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (records: IRiskRecordCreate[]) =>
      riskService.importRecords(records),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['risks'] });
      if (data.data) {
        toast.success(
          `Imported ${data.data.imported} records, ${data.data.failed} failed`
        );
      }
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to import records');
    },
  });
}
