import apiClient from './apiClient';

export interface NotificationSettingsData {
  id?: string;
  companyId?: string;
  emailAlerts: boolean;
  inAppAlerts: boolean;
  overduePayments: boolean;
  leaveApprovals: boolean;
  contractRenewals: boolean;
}

export const notificationSettingsService = {
  get: async (): Promise<NotificationSettingsData> => {
    const res = await apiClient.get('/notification-settings');
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    return (res.data?.data ?? res.data) as NotificationSettingsData;
  },

  upsert: async (payload: NotificationSettingsData): Promise<NotificationSettingsData> => {
    const res = await apiClient.put('/notification-settings', payload);
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    return (res.data?.data ?? res.data) as NotificationSettingsData;
  },
};
