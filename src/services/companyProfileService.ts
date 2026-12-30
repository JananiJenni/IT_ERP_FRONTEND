import { apiClient } from './apiClient';

export interface CompanyProfileData {
  id?: string;
  companyId?: string;
  companyName: string;
  legalName: string;
  gstin?: string | null;
  pan?: string | null;
  email: string;
  phone: string;
  website?: string | null;
  address: string;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export const companyProfileService = {
  get: async (): Promise<CompanyProfileData | null> => {
    const res = await apiClient.get('/company-profile');
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    const data = res.data?.data ?? res.data;
    return data && typeof data === 'object' ? data : null;
  },

  upsert: async (payload: CompanyProfileData): Promise<CompanyProfileData> => {
    const res = await apiClient.put('/company-profile', payload);
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    const data = res.data?.data ?? res.data;
    if (!data || typeof data !== 'object') {
      throw new Error('Failed to save company profile');
    }
    return data;
  },
};
