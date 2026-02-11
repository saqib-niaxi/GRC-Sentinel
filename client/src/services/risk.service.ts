import api from './api';
import type {
  ApiResponse,
  PaginatedResponse,
  IRiskRecordResponse,
  IRiskRecordCreate,
  IRiskRecordUpdate,
  IRiskQueryParams,
} from '@shared/types';

export const riskService = {
  async getAll(params: IRiskQueryParams = {}) {
    const response = await api.get<PaginatedResponse<IRiskRecordResponse>>(
      '/risks',
      { params }
    );
    return response.data;
  },

  async getById(id: string) {
    const response = await api.get<ApiResponse<IRiskRecordResponse>>(
      `/risks/${id}`
    );
    return response.data;
  },

  async create(data: IRiskRecordCreate) {
    const response = await api.post<ApiResponse<IRiskRecordResponse>>(
      '/risks',
      data
    );
    return response.data;
  },

  async update(id: string, data: IRiskRecordUpdate) {
    const response = await api.put<ApiResponse<IRiskRecordResponse>>(
      `/risks/${id}`,
      data
    );
    return response.data;
  },

  async delete(id: string) {
    const response = await api.delete<ApiResponse>(`/risks/${id}`);
    return response.data;
  },

  async importRecords(records: IRiskRecordCreate[]) {
    const response = await api.post<
      ApiResponse<{ imported: number; failed: number }>
    >('/risks/import', { records });
    return response.data;
  },

  async export(format: 'json' | 'csv' = 'json') {
    if (format === 'csv') {
      const response = await api.get('/risks/export', {
        params: { format },
        responseType: 'blob',
      });
      return response.data;
    }
    const response = await api.get<ApiResponse<IRiskRecordResponse[]>>(
      '/risks/export'
    );
    return response.data;
  },
};
