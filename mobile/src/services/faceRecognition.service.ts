import api from './api';
import { ApiResponse, FaceRecognitionResult } from '../types';

export const faceRecognitionService = {
  async recognize(uri: string): Promise<FaceRecognitionResult> {
    const formData = new FormData();

    const filename = uri.split('/').pop() || 'photo.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : 'image/jpeg';

    formData.append('image', {
      uri,
      name: filename,
      type,
    } as any);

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

  async getStatus(): Promise<{
    serviceAvailable: boolean;
    childrenWithFaceData: number;
    totalActiveChildren: number;
    coverage: number;
  }> {
    const response = await api.get('/face-recognition/status');
    return response.data.data;
  },
};
