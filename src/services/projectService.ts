import { apiClient } from './apiClient';

export interface BackendProject {
  id: string;
  code: string | null;
  name: string;
  projectType?: string | null;
  category?: string | null;
  description?: string | null;
  status: string;
  priority?: string | null;
  projectValue?: string | number | null;
  advanceAmount?: string | number | null;
  paymentStatus?: string | null;
  paymentTerms?: string | null;
  paymentNotes?: string | null;
  objectives?: string | null;
  scope?: string | null;
  techStack?: string[];
  requiredSkills?: string[];
  deliverables?: string[];
  startDate?: string | null;
  deadline?: string | null;
  isActive: boolean;
  clientId?: string | null;
  managerId?: string | null;
  teamLeaderId?: string | null;
  assignedTeam?: string | null;
  client?: { id: string; code: string | null; name: string } | null;
  manager?: { id: string; firstName: string; lastName: string; email?: string } | null;
  teamLeader?: { id: string; employeeCode?: string | null; firstName: string; lastName: string } | null;
  projectMembers?: Array<{
    employeeId: string;
    employee: { id: string; employeeCode?: string | null; firstName: string; lastName: string };
  }>;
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

  getManagers: async (): Promise<Array<{ id: string; name: string }>> => {
    const res = await apiClient.get('/projects/managers');
    const raw = res.data?.data ?? res.data;
    return Array.isArray(raw) ? raw : [];
  },

  getById: async (id: string): Promise<BackendProject> => {
    const res = await apiClient.get(`/projects/${id}`);
    return res.data?.data ?? res.data;
  },

  getMembers: async (projectId: string): Promise<Array<{ id: string; name: string }>> => {
    const res = await apiClient.get(`/projects/${projectId}/members`);
    const raw = res.data?.data ?? res.data;
    return Array.isArray(raw) ? raw : [];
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

  getStats: async (): Promise<{
    total: number;
    active: number;
    completed: number;
    totalValue: number;
  }> => {
    const res = await apiClient.get('/projects/stats');
    const raw = res.data?.data ?? res.data;
    return {
      total: Number(raw?.total ?? 0),
      active: Number(raw?.active ?? 0),
      completed: Number(raw?.completed ?? 0),
      totalValue: Number(raw?.totalValue ?? 0),
    };
  },
};
