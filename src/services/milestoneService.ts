import apiClient from './apiClient';

export interface BackendMilestone {
  id: string;
  companyId: string;
  projectId: string;
  name: string;
  description?: string | null;
  dueDate: string;
  status: 'Not Started' | 'In Progress' | 'Completed';
  createdAt: string;
  updatedAt: string;
  project?: {
    id: string;
    code?: string | null;
    name: string;
    startDate?: string | null;
    deadline?: string | null;
  };
  tasks?: Array<{
    id: string;
    title: string;
    status: string;
    dueDate?: string | null;
  }>;
}

export const milestoneService = {
  async getAll(projectId?: string): Promise<BackendMilestone[]> {
    const res = await apiClient.get<BackendMilestone[]>('/milestones', {
      params: projectId ? { projectId } : undefined,
    });
    return Array.isArray(res.data) ? res.data : [];
  },

  async create(payload: {
    projectId: string;
    name: string;
    description?: string;
    dueDate: string;
    status?: string;
  }): Promise<BackendMilestone> {
    const res = await apiClient.post<BackendMilestone>('/milestones', payload);
    return res.data;
  },

  async update(
    id: string,
    payload: {
      name?: string;
      description?: string;
      dueDate?: string;
      status?: string;
    },
  ): Promise<BackendMilestone> {
    const res = await apiClient.patch<BackendMilestone>(`/milestones/${id}`, payload);
    return res.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/milestones/${id}`);
  },
};
