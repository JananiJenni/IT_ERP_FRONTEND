import { apiClient } from './apiClient';

export interface EmployeeData {
  id?: string;
  key?: string;
  userId?: string | null;
  role?: string;
  empId: string;
  employeeCode?: string;
  name?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  department?: string;
  designation?: string;
  branch?: string;
  joiningDate?: string;
  hireDate?: string;
  status?: 'Active' | 'Inactive';
  employeeType?: string;
  salary?: number;
  credentials?: {
    loginId: string;
    emailSent: boolean;
    emailError?: string;
  };
}

export const employeeService = {
  // Fetch dashboard summary counts calculated from PostgreSQL
  getDashboardSummary: async () => {
    try {
      const res = await apiClient.get<any>('/employees/dashboard/summary');
      return res.data?.data || res.data;
    } catch (err) {
      console.error('Failed to get dashboard summary:', err);
      return null;
    }
  },

  // Fetch all employees from PostgreSQL via backend REST API
  getAll: async (params?: { page?: number; limit?: number; search?: string; department?: string; branch?: string; status?: string; role?: string; throwOnError?: boolean }) => {
    try {
      const { throwOnError: _throwOnError, ...queryParams } = params || {};
      const res = await apiClient.get<any>('/employees', { params: queryParams });
      const raw = res.data?.data || res.data;
      const items = Array.isArray(raw?.items)
        ? raw.items
        : Array.isArray(raw)
        ? raw
        : [];
      return {
        items: items.map((e: any) => ({
          key: e.id,
          id: e.id,
          userId: e.userId ?? e.user?.id ?? null,
          role: e.user?.role?.name || '',
          empId: e.employeeCode || e.id,
          employeeCode: e.employeeCode || '',
          name: `${e.firstName || ''} ${e.lastName || ''}`.trim(),
          firstName: e.firstName || '',
          lastName: e.lastName || '',
          department: e.department?.name || 'Service',
          designation: e.designation?.name || 'Technician',
          branch: e.city || e.branch || 'Head Office',
          joiningDate: e.joiningDate ? e.joiningDate.split('T')[0] : 'Nov 2026',
          status: e.isActive ? 'Active' : 'Inactive',
          email: e.email,
          phone: e.phone || '',
          employeeType: e.employmentType || 'FULL_TIME',
          salary: e.basicSalary ? `₹${Number(e.basicSalary).toLocaleString()}` : '₹45,000',
          documents: e.documents,
          _count: e._count,
          technicalRole: e.technicalRole,
          technicalSkills: e.technicalSkills,
          primarySkills: e.technicalSkills,
          annualCtc: e.annualCtc,
          basicSalary: e.basicSalary != null ? Number(e.basicSalary) : null,
          hra: e.hra,
          previousCompany: e.previousCompany,
          previousDesignation: e.previousDesignation,
          jobLevel: e.jobLevel,
          workMode: e.workMode,
          teamAssignment: e.teamAssignment,
          assignedProject: e.assignedProject,
          projectRole: e.projectRole,
          noticePeriodDays: e.noticePeriodDays,
        })),
        total: raw?.meta?.totalRecords || items.length,
      };
    } catch (err: any) {
      if (err?.code !== 'ERR_CANCELED' && err?.message !== 'Request aborted') {
        console.error('Failed to load employees from backend:', err);
      }
      if (params?.throwOnError) {
        throw err;
      }
      return { items: [], total: 0 };
    }
  },

  // Fetch employee by ID
  getById: async (id: string) => {
    const res = await apiClient.get<any>(`/employees/${id}`);
    return res.data?.data || res.data;
  },

  // Create new employee (Auto generates Login ID, temporary password and sends email)
  create: async (data: any) => {
    const res = await apiClient.post<any>('/employees', data);
    return res.data?.data || res.data;
  },

  // Update employee details
  update: async (id: string, data: any) => {
    const res = await apiClient.patch<any>(`/employees/${id}`, data);
    return res.data?.data || res.data;
  },

  // Delete employee (Soft deletion)
  remove: async (id: string) => {
    const res = await apiClient.delete<any>(`/employees/${id}`);
    return res.data?.data || res.data;
  },

  // Toggle status
  updateStatus: async (id: string, status: 'Active' | 'Inactive') => {
    const res = await apiClient.patch<any>(`/employees/${id}/status`, { status, isActive: status === 'Active' });
    return res.data?.data || res.data;
  },

  // Resend login credentials email
  resendInvitation: async (id: string) => {
    const res = await apiClient.post<any>(`/employees/${id}/resend-invitation`);
    return res.data?.data || res.data;
  },

  // Admin Reset Password (mode: 'LINK' or 'TEMPORARY')
  resetPassword: async (id: string, mode: 'LINK' | 'TEMPORARY' = 'LINK') => {
    const res = await apiClient.post<any>(`/employees/${id}/reset-password`, { mode });
    return res.data?.data || res.data;
  },

  // Toggle account active / inactive
  updateAccountStatus: async (id: string, isActive: boolean) => {
    const res = await apiClient.patch<any>(`/employees/${id}/account-status`, { isActive });
    return res.data?.data || res.data;
  },

  // Fetch departments list
  getDepartments: async () => {
    try {
      const res = await apiClient.get<any>('/employees/departments');
      return res.data?.data || res.data || [];
    } catch {
      return [];
    }
  },

  // Fetch designations list
  getDesignations: async () => {
    try {
      const res = await apiClient.get<any>('/employees/designations');
      return res.data?.data || res.data || [];
    } catch {
      return [];
    }
  },
};

export const employeeProfileService = {
  getProfile: async (id: string) => {
    const res = await apiClient.get<any>(`/employees/${id}/profile`);
    return res.data?.data || res.data;
  },
  updateProfile: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.patch<any>(`/employees/${id}/profile`, payload);
    return res.data?.data || res.data;
  },
  getAddress: async (id: string) => {
    const res = await apiClient.get<any>(`/employees/${id}/address`);
    return res.data?.data || res.data;
  },
  updateAddress: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.patch<any>(`/employees/${id}/address`, payload);
    return res.data?.data || res.data;
  },
  getBankDetails: async (id: string) => {
    const res = await apiClient.get<any>(`/employees/${id}/bank-details`);
    return res.data?.data || res.data;
  },
  updateBankDetails: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.patch<any>(`/employees/${id}/bank-details`, payload);
    return res.data?.data || res.data;
  },
  getEmergencyContact: async (id: string) => {
    const res = await apiClient.get<any>(`/employees/${id}/emergency-contact`);
    return res.data?.data || res.data;
  },
  updateEmergencyContact: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.patch<any>(`/employees/${id}/emergency-contact`, payload);
    return res.data?.data || res.data;
  },
  uploadPhoto: async (id: string, fileUrl: string) => {
    const res = await apiClient.post<any>(`/employees/${id}/photo`, { fileUrl });
    return res.data?.data || res.data;
  },
  removePhoto: async (id: string) => {
    const res = await apiClient.delete<any>(`/employees/${id}/photo`);
    return res.data?.data || res.data;
  },
  getDocuments: async (id: string) => {
    const res = await apiClient.get<any>(`/employees/${id}/documents`);
    return res.data?.data || res.data;
  },
  addDocument: async (
    id: string,
    payload: { documentType: string; documentName: string; fileUrl: string },
  ) => {
    const res = await apiClient.post<any>(`/employees/${id}/documents`, payload);
    return res.data?.data || res.data;
  },
  deleteDocument: async (id: string, documentId: string) => {
    const res = await apiClient.delete<any>(`/employees/${id}/documents/${documentId}`);
    return res.data?.data || res.data;
  },
};
