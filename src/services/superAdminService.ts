import { apiClient } from './apiClient';

export const superAdminService = {
  getOverview: async (companyId?: string) => {
    const res = await apiClient.get('/super-admin/dashboard/overview', {
      params: companyId ? { companyId } : undefined,
    });
    return res.data?.data || res.data;
  },

  getMonitoring: async (companyId?: string) => {
    const res = await apiClient.get('/super-admin/dashboard/monitoring', {
      params: companyId ? { companyId } : undefined,
    });
    return res.data?.data || res.data;
  },

  getCompanyStatistics: async (companyId?: string) => {
    const res = await apiClient.get('/super-admin/dashboard/company-statistics', {
      params: companyId ? { companyId } : undefined,
    });
    return res.data?.data || res.data;
  },

  getAttendanceStatistics: async (companyId?: string) => {
    const res = await apiClient.get('/super-admin/dashboard/attendance-statistics', {
      params: companyId ? { companyId } : undefined,
    });
    return res.data?.data || res.data;
  },

  getPayrollStatistics: async (companyId?: string) => {
    const res = await apiClient.get('/super-admin/dashboard/payroll-statistics', {
      params: companyId ? { companyId } : undefined,
    });
    return res.data?.data || res.data;
  },

  getRecentActivities: async (companyId?: string) => {
    const res = await apiClient.get('/super-admin/dashboard/recent-activities', {
      params: companyId ? { companyId } : undefined,
    });
    return res.data?.data || res.data;
  },

  getPendingApprovals: async (companyId?: string) => {
    const res = await apiClient.get('/super-admin/dashboard/pending-approvals', {
      params: companyId ? { companyId } : undefined,
    });
    return res.data?.data || res.data;
  },
};
