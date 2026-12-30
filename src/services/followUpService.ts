import { apiClient } from './apiClient';

export type FollowUpType = 'CALL' | 'EMAIL' | 'MEETING' | 'WHATSAPP' | 'OTHER';
export type FollowUpStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED';

export interface BackendFollowUp {
  id: string;
  clientId?: string | null;
  enquiryId?: string | null;
  projectId?: string | null;
  assignedEmployeeId?: string | null;
  followUpDate: string;
  followUpType: FollowUpType;
  subject: string;
  notes?: string | null;
  status: FollowUpStatus;
  createdAt?: string;
  updatedAt?: string;
  client?: { id: string; code: string | null; name: string; email?: string | null; phone?: string | null } | null;
  enquiry?: {
    id: string;
    code: string | null;
    subject: string;
    status?: string;
    convertedProjectId?: string | null;
    convertedProject?: { id: string; code: string | null; name: string } | null;
    assignedEmployee?: { id: string; userId?: string | null; firstName?: string; lastName?: string } | null;
    prospectName?: string | null;
    phone?: string | null;
    client?: { id: string; name: string; phone?: string | null } | null;
  } | null;
  project?: { id: string; code: string | null; name: string } | null;
  assignedEmployee?: { id: string; employeeCode: string; firstName: string; lastName: string } | null;
}

export const followUpService = {
  getAll: async (params?: Record<string, unknown>): Promise<{ items: BackendFollowUp[]; meta: Record<string, number> }> => {
    const res = await apiClient.get('/follow-ups', { params });
    const raw = res.data?.data ?? res.data;
    return {
      items: Array.isArray(raw?.items) ? raw.items : [],
      meta: raw?.meta ?? {},
    };
  },

  getUpcoming: async (): Promise<BackendFollowUp[]> => {
    const res = await apiClient.get('/follow-ups/upcoming');
    return res.data?.data ?? res.data ?? [];
  },

  getOverdue: async (): Promise<BackendFollowUp[]> => {
    const res = await apiClient.get('/follow-ups/overdue');
    return res.data?.data ?? res.data ?? [];
  },

  create: async (payload: Record<string, unknown>): Promise<BackendFollowUp> => {
    const res = await apiClient.post('/follow-ups', payload);
    return res.data?.data ?? res.data;
  },

  update: async (id: string, payload: Record<string, unknown>): Promise<BackendFollowUp> => {
    const res = await apiClient.patch(`/follow-ups/${id}`, payload);
    return res.data?.data ?? res.data;
  },

  complete: async (id: string): Promise<BackendFollowUp> => {
    const res = await apiClient.patch(`/follow-ups/${id}/complete`);
    return res.data?.data ?? res.data;
  },

  cancel: async (id: string, cancelReason: string): Promise<BackendFollowUp> => {
    const res = await apiClient.patch(`/follow-ups/${id}/cancel`, { cancelReason });
    return res.data?.data ?? res.data;
  },

  createCommunication: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/communications', payload);
    return res.data?.data ?? res.data;
  },

  getCommunicationsByClient: async (clientId: string) => {
    const res = await apiClient.get(`/communications/client/${clientId}`);
    return res.data?.data ?? res.data ?? [];
  },

  getStats: async (): Promise<{
    total: number;
    pending: number;
    dueToday: number;
    overdue: number;
  }> => {
    const res = await apiClient.get('/follow-ups/stats');
    const raw = res.data?.data ?? res.data;
    return {
      total: Number(raw?.total ?? 0),
      pending: Number(raw?.pending ?? 0),
      dueToday: Number(raw?.dueToday ?? 0),
      overdue: Number(raw?.overdue ?? 0),
    };
  },
};
