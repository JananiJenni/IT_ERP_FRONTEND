import { apiClient } from './apiClient';

export interface BackendProject {
  id: string;
  code: string | null;
  name: string;
  description?: string | null;
  status: string;
  priority?: string | null;
  projectValue?: string | number | null;
  startDate?: string | null;
  deadline?: string | null;
  isActive: boolean;
  clientId?: string | null;
  managerId?: string | null;
  client?: { id: string; code: string | null; name: string } | null;
  manager?: { id: string; firstName: string; lastName: string; email?: string } | null;
  createdAt: string;
}

export const projectService = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    clientId?: string;
  }): Promise<{ items: BackendProject[]; meta: Record<string, number> }> => {
    const res = await apiClient.get('/projects', { params });
    const raw = res.data?.data ?? res.data;
    return {
      items: Array.isArray(raw?.items) ? raw.items : [],
      meta: raw?.meta ?? {},
    };
  },

  getById: async (id: string): Promise<BackendProject> => {
    const res = await apiClient.get(`/projects/${id}`);
    return res.data?.data ?? res.data;
  },

  create: async (payload: Record<string, unknown>): Promise<BackendProject> => {
    const res = await apiClient.post('/projects', payload);
    return res.data?.data ?? res.data;
  },

  update: async (id: string, payload: Record<string, unknown>): Promise<BackendProject> => {
    const res = await apiClient.patch(`/projects/${id}`, payload);
    return res.data?.data ?? res.data;
  },

  updateStatus: async (id: string, status: string): Promise<BackendProject> => {
    const res = await apiClient.patch(`/projects/${id}/status`, { status });
    return res.data?.data ?? res.data;
  },

  archive: async (id: string): Promise<BackendProject> => {
    const res = await apiClient.patch(`/projects/${id}/archive`);
    return res.data?.data ?? res.data;
  },

  restore: async (id: string): Promise<BackendProject> => {
    const res = await apiClient.patch(`/projects/${id}/restore`);
    return res.data?.data ?? res.data;
  },
};
