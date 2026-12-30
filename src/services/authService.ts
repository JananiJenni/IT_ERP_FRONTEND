import { apiClient } from './apiClient';

export interface EmployeeLoginPayload {
  loginId: string;
  password: string;
  companyId?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export const authService = {
  login: async (email: string, password: string, selectedRole?: string) => {
    const res = await apiClient.post<any>('/auth/login', {
      email,
      password,
      ...(selectedRole ? { selectedRole } : {}),
    });
    return res.data?.data || res.data;
  },

  employeeLogin: async (payload: EmployeeLoginPayload) => {
    const res = await apiClient.post<any>('/auth/employee/login', payload);
    return res.data?.data || res.data;
  },

  changePassword: async (payload: ChangePasswordPayload) => {
    const res = await apiClient.post<any>('/auth/change-password', payload);
    return res.data?.data || res.data;
  },

  forgotPassword: async (emailOrLoginId: string) => {
    const res = await apiClient.post<any>('/auth/forgot-password', { email: emailOrLoginId });
    return res.data?.data || res.data;
  },

  resetPassword: async (token: string, newPassword: string) => {
    const res = await apiClient.post<any>('/auth/reset-password', { token, newPassword });
    return res.data?.data || res.data;
  },

  getMe: async () => {
    const res = await apiClient.get<any>('/auth/me');
    return res.data?.data || res.data;
  },

  updateProfile: async (payload: { name?: string; phone?: string }) => {
    const res = await apiClient.patch<any>('/auth/profile', payload);
    return res.data?.data || res.data;
  },
};
