import apiClient from './apiClient';

export interface BackendTask {
  id: string;
  companyId: string;
  projectId: string;
  milestoneId?: string | null;
  assignedEmployeeId?: string | null;
  assignedByName?: string | null;
  title: string;
  description?: string | null;
  status: 'To Do' | 'In Progress' | 'Review' | 'Done';
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  dueDate?: string | null;
  createdAt: string;
  updatedAt: string;
  project?: {
    id: string;
    code?: string | null;
    name: string;
  };
  milestone?: {
    id: string;
    name: string;
  } | null;
  assignedEmployee?: {
    id: string;
    employeeCode?: string | null;
    firstName: string;
    lastName: string;
  } | null;
  emailWarning?: string;
}

export const taskService = {
  async getAll(params?: { projectId?: string; milestoneId?: string }): Promise<BackendTask[]> {
    const res = await apiClient.get<BackendTask[]>('/tasks', { params });
    return Array.isArray(res.data) ? res.data : [];
  },

  async getMyTasks(): Promise<BackendTask[]> {
    const res = await apiClient.get<BackendTask[]>('/tasks/my');
    return Array.isArray(res.data) ? res.data : [];
  },

  async updateMyTaskStatus(id: string, status: string): Promise<BackendTask> {
    const res = await apiClient.patch<BackendTask>(`/tasks/${id}/my-status`, { status });
    return res.data;
  },

  async create(payload: {
    projectId: string;
    milestoneId?: string;
    assignedEmployeeId?: string;
    title: string;
    description?: string;
    status?: string;
    priority?: string;
    dueDate?: string;
  }): Promise<BackendTask> {
    const res = await apiClient.post<BackendTask>('/tasks', payload);
    return res.data;
  },

  async update(
    id: string,
    payload: {
      milestoneId?: string;
      assignedEmployeeId?: string;
      title?: string;
      description?: string;
      status?: string;
      priority?: string;
      dueDate?: string;
    },
  ): Promise<BackendTask> {
    const res = await apiClient.patch<BackendTask>(`/tasks/${id}`, payload);
    return res.data;
  },
};
