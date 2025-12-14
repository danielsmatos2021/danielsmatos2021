import api from './api';
import { Child, ApiResponse, PaginatedResponse } from '../types';

interface ListParams {
  page?: number;
  limit?: number;
  search?: string;
  active?: string;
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

  async create(data: Partial<Child>): Promise<Child> {
    const response = await api.post<ApiResponse<{ child: Child }>>('/children', data);
    return response.data.data!.child;
  },

  async update(id: string, data: Partial<Child>): Promise<Child> {
    const response = await api.put<ApiResponse<{ child: Child }>>(`/children/${id}`, data);
    return response.data.data!.child;
  },

  async uploadPhoto(id: string, uri: string, isMain: boolean = false): Promise<{ faceDetected: boolean }> {
    const formData = new FormData();

    const filename = uri.split('/').pop() || 'photo.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : 'image/jpeg';

    formData.append('photo', {
      uri,
      name: filename,
      type,
    } as any);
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
};
