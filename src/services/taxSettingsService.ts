import apiClient from './apiClient';

export interface TaxSettingsData {
  id?: string;
  companyId?: string;
  gstRate: number;
  pfRate: number;
  esiThreshold: number;
  ptDefault: number;
  tdsRate: number;
}

export const taxSettingsService = {
  get: async (): Promise<TaxSettingsData> => {
    const res = await apiClient.get('/tax-settings');
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    return (res.data?.data ?? res.data) as TaxSettingsData;
  },

  upsert: async (payload: TaxSettingsData): Promise<TaxSettingsData> => {
    const res = await apiClient.put('/tax-settings', payload);
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    return (res.data?.data ?? res.data) as TaxSettingsData;
  },
};
