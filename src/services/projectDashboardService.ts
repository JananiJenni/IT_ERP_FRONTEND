import apiClient from './apiClient';

export interface ProjectDashboardFilters {
  startDate?: string;
  endDate?: string;
  projectId?: string;
  teamId?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export const projectDashboardService = {
  async getFilters() {
    const res = await apiClient.get<{
      projects: Array<{ id: string; code?: string | null; name: string; status: string }>;
      teams: Array<{ id: string; name: string }>;
      statuses: string[];
    }>('/project-dashboard/filters');
    return res.data;
  },

  async getSummary(params?: ProjectDashboardFilters) {
    const res = await apiClient.get<{
      total: number;
      active: number;
      completed: number;
      onHold: number;
      upcoming: number;
      overdue: number;
    }>('/project-dashboard/summary', { params });
    return res.data;
  },

  async getTaskOverview(params?: ProjectDashboardFilters) {
    const res = await apiClient.get<{
      total: number;
      byStatus: Record<string, number>;
    }>('/project-dashboard/task-overview', { params });
    return res.data;
  },

  async getTeamPerformance(params?: ProjectDashboardFilters) {
    const res = await apiClient.get<{
      items: Array<{
        teamId: string;
        teamName: string;
        teamLeader: string;
        employees: number;
        assigned: number;
        completed: number;
        pending: number;
      }>;
      meta: { total: number; page: number; limit: number; totalPages: number };
    }>('/project-dashboard/team-performance', { params });
    return res.data;
  },

  async getTimeline(params?: ProjectDashboardFilters) {
    const res = await apiClient.get<
      Array<{
        id: string;
        name: string;
        startDate?: string | null;
        endDate?: string | null;
        status: string;
        progress: number;
      }>
    >('/project-dashboard/timeline', { params });
    return Array.isArray(res.data) ? res.data : [];
  },

  async getActivities(params?: ProjectDashboardFilters) {
    const res = await apiClient.get<
      Array<{ id: string; who: string; what: string; when: string }>
    >('/project-dashboard/activities', { params });
    return Array.isArray(res.data) ? res.data : [];
  },

  async getProgress(params?: ProjectDashboardFilters) {
    const res = await apiClient.get<{
      items: Array<{
        id: string;
        code?: string | null;
        name: string;
        status: string;
        completedTasks: number;
        totalTasks: number;
        progress: number;
      }>;
      meta: { total: number; page: number; limit: number; totalPages: number };
    }>('/project-dashboard/progress', { params });
    return res.data;
  },
};
