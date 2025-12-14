import api from './api';
import { Child, ChildFormData, ApiResponse, PaginatedResponse, Statistics } from '../types';

interface ListParams {
  page?: number;
  limit?: number;
  search?: string;
  class?: string;
  shift?: string;
  active?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export const childService = {
  async list(params: ListParams = {}): Promise<PaginatedResponse<Child>['data']> {
    const response = await api.get<PaginatedResponse<Child>>('/children', { params });
    return response.data.data;
  },

  async getById(id: string): Promise<Child> {
    const response = await api.get<ApiResponse<{ child: Child }>>(`/children/${id}`);
    return response.data.data!.child;
  },

  async create(data: ChildFormData): Promise<Child> {
    const response = await api.post<ApiResponse<{ child: Child }>>('/children', data);
    return response.data.data!.child;
  },

  async update(id: string, data: Partial<ChildFormData>): Promise<Child> {
    const response = await api.put<ApiResponse<{ child: Child }>>(`/children/${id}`, data);
    return response.data.data!.child;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/children/${id}`);
  },

  async uploadPhoto(id: string, file: File, isMain: boolean = false): Promise<{ faceDetected: boolean }> {
    const formData = new FormData();
    formData.append('photo', file);
    formData.append('isMain', String(isMain));

    const response = await api.post<ApiResponse<{ faceDetected: boolean }>>(
      `/children/${id}/photos`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data.data!;
  },

  async deletePhoto(id: string, photoIndex: number): Promise<void> {
    await api.delete(`/children/${id}/photos/${photoIndex}`);
  },

  async getStatistics(): Promise<Statistics> {
    const response = await api.get<ApiResponse<Statistics>>('/children/statistics');
    return response.data.data!;
  },
};
