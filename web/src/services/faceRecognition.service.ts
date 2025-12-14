import api from './api';
import { ApiResponse, FaceRecognitionResult } from '../types';

interface ServiceStatus {
  serviceAvailable: boolean;
  childrenWithFaceData: number;
  totalActiveChildren: number;
  coverage: number;
}

export const faceRecognitionService = {
  async recognize(imageFile: File): Promise<FaceRecognitionResult> {
    const formData = new FormData();
    formData.append('image', imageFile);

    const response = await api.post<ApiResponse<FaceRecognitionResult>>(
      '/face-recognition/recognize',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data.data!;
  },

  async recognizeFromBlob(blob: Blob): Promise<FaceRecognitionResult> {
    const formData = new FormData();
    formData.append('image', blob, 'capture.jpg');

    const response = await api.post<ApiResponse<FaceRecognitionResult>>(
      '/face-recognition/recognize',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data.data!;
  },

  async detect(imageFile: File): Promise<{ faceDetected: boolean }> {
    const formData = new FormData();
    formData.append('image', imageFile);

    const response = await api.post<ApiResponse<{ faceDetected: boolean }>>(
      '/face-recognition/detect',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data.data!;
  },

  async getStatus(): Promise<ServiceStatus> {
    const response = await api.get<ApiResponse<ServiceStatus>>('/face-recognition/status');
    return response.data.data!;
  },

  async reprocessPhotos(childId: string): Promise<{ total: number; success: number; failed: number }> {
    const response = await api.post<ApiResponse<{ total: number; success: number; failed: number }>>(
      `/face-recognition/reprocess/${childId}`
    );
    return response.data.data!;
  },
};
