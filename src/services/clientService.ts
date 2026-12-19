import { apiClient } from './apiClient';

export interface BackendClient {
  id: string;
  code: string | null;
  name: string;
  contactPerson?: string | null;
  email?: string | null;
  phone?: string | null;
  gstNumber?: string | null;
  panNumber?: string | null;
  category?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  pincode?: string | null;
  relationshipManagerId?: string | null;
  relationshipManager?: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
  } | null;
  status: string;
  isActive: boolean;
  _count?: { projects: number };
}

export const clientService = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  }): Promise<{ items: BackendClient[]; meta: Record<string, number> }> => {
    const res = await apiClient.get('/clients', { params });
    const raw = res.data?.data ?? res.data;
    return {
      items: Array.isArray(raw?.items) ? raw.items : [],
      meta: raw?.meta ?? {},
    };
  },

  getById: async (id: string): Promise<BackendClient> => {
    const res = await apiClient.get(`/clients/${id}`);
    return res.data?.data ?? res.data;
  },

  create: async (payload: Record<string, unknown>): Promise<BackendClient> => {
    const res = await apiClient.post('/clients', payload);
    return res.data?.data ?? res.data;
  },

  update: async (id: string, payload: Record<string, unknown>): Promise<BackendClient> => {
    const res = await apiClient.patch(`/clients/${id}`, payload);
    return res.data?.data ?? res.data;
  },

  updateStatus: async (id: string, status: string): Promise<BackendClient> => {
    const res = await apiClient.patch(`/clients/${id}/status`, { status });
    return res.data?.data ?? res.data;
  },

  archive: async (id: string): Promise<BackendClient> => {
    const res = await apiClient.delete(`/clients/${id}`);
    return res.data?.data ?? res.data;
  },
};
