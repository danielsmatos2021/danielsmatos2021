export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'operator' | 'viewer';
}

export interface Guardian {
  name: string;
  relationship: string;
  phone: string;
  email?: string;
  cpf?: string;
  isMainGuardian: boolean;
}

export interface Photo {
  url: string;
  isMain: boolean;
  faceDescriptor?: number[];
  uploadedAt: string;
}

export interface Address {
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface Child {
  _id: string;
  name: string;
  birthDate: string;
  gender: 'M' | 'F' | 'O';
  cpf?: string;
  rg?: string;
  bloodType?: string;
  allergies?: string[];
  medicalConditions?: string[];
  medications?: string[];
  emergencyContact: string;
  emergencyPhone: string;
  address?: Address;
  guardians: Guardian[];
  photos: Photo[];
  enrollmentDate: string;
  class?: string;
  shift?: 'morning' | 'afternoon' | 'full';
  observations?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FaceRecognitionResult {
  recognized: boolean;
  confidence?: number;
  child?: Child & { matchedPhoto?: string };
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: string[];
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: {
    children: T[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  };
}

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Main: undefined;
  ChildDetail: { id: string };
  ChildForm: { id?: string };
};

export type MainTabParamList = {
  Home: undefined;
  Children: undefined;
  FaceRecognition: undefined;
  Profile: undefined;
};
