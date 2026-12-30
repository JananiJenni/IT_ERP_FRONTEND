import { apiClient } from './apiClient';

export type BackendEnquiryStatus = 'NEW' | 'IN_PROGRESS' | 'FOLLOW_UP' | 'CONVERTED' | 'LOST';

export interface BackendEnquiry {
  id: string;
  code: string | null;
  clientId: string | null;
  prospectName: string;
  email?: string | null;
  phone?: string | null;
  subject: string;
  requirements?: string | null;
  source?: string | null;
  status: BackendEnquiryStatus;
  assignedEmployeeId?: string | null;
  followUpDate?: string | null;
  convertedProjectId?: string | null;
  client?: { id: string; code: string | null; name: string; phone?: string | null } | null;
  assignedEmployee?: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
  } | null;
  convertedProject?: {
    id: string;
    code: string | null;
    name: string;
    status: string;
  } | null;
  followUps?: Array<{
    id: string;
    followUpDate: string;
    status: string;
  }>;
  createdAt: string;
}

export const enquiryService = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: BackendEnquiryStatus;
  }): Promise<{ items: BackendEnquiry[]; meta: Record<string, number> }> => {
    const res = await apiClient.get('/enquiries', { params });
    const raw = res.data?.data ?? res.data;
    return {
      items: Array.isArray(raw?.items) ? raw.items : [],
      meta: raw?.meta ?? {},
    };
  },

  getById: async (id: string): Promise<BackendEnquiry> => {
    const res = await apiClient.get(`/enquiries/${id}`);
    return res.data?.data ?? res.data;
  },

  create: async (payload: Record<string, unknown>): Promise<BackendEnquiry> => {
    const res = await apiClient.post('/enquiries', payload);
    return res.data?.data ?? res.data;
  },

  update: async (id: string, payload: Record<string, unknown>): Promise<BackendEnquiry> => {
    const res = await apiClient.patch(`/enquiries/${id}`, payload);
    return res.data?.data ?? res.data;
  },

  updateStatus: async (
    id: string,
    status: BackendEnquiryStatus,
    projectManagerId?: string,
  ): Promise<BackendEnquiry> => {
    const res = await apiClient.patch(`/enquiries/${id}/status`, {
      status,
      ...(projectManagerId ? { projectManagerId } : {}),
    });
    return res.data?.data ?? res.data;
  },

  assignEmployee: async (id: string, assignedEmployeeId: string): Promise<BackendEnquiry> => {
    const res = await apiClient.patch(`/enquiries/${id}/assign`, { assignedEmployeeId });
    return res.data?.data ?? res.data;
  },

  convertToProject: async (id: string, projectManagerId?: string) => {
    const res = await apiClient.post(
      `/enquiries/${id}/convert-to-project`,
      projectManagerId ? { projectManagerId } : {},
    );
    return res.data?.data ?? res.data;
  },

  getStats: async (): Promise<{
    total: number;
    newCount: number;
    inProgress: number;
    converted: number;
  }> => {
    const res = await apiClient.get('/enquiries/stats');
    const raw = res.data?.data ?? res.data;
    return {
      total: Number(raw?.total ?? 0),
      newCount: Number(raw?.newCount ?? 0),
      inProgress: Number(raw?.inProgress ?? 0),
      converted: Number(raw?.converted ?? 0),
    };
  },
};
