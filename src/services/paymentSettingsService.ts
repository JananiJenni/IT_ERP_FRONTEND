import apiClient from './apiClient';

export interface PaymentSettingsData {
  id?: string;
  companyId?: string;
  bankName: string;
  accountName: string;
  accountNumber?: string;
  ifsc: string;
  upiId?: string;
  paymentTermsDays: number;
}

export const paymentSettingsService = {
  get: async (): Promise<PaymentSettingsData> => {
    const res = await apiClient.get('/payment-settings');
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    return (res.data?.data ?? res.data) as PaymentSettingsData;
  },

  upsert: async (payload: PaymentSettingsData): Promise<PaymentSettingsData> => {
    const res = await apiClient.put('/payment-settings', payload);
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    return (res.data?.data ?? res.data) as PaymentSettingsData;
  },
};
