import apiClient from './apiClient';

export interface ReportsFilterOption {
  id: string;
  name: string;
}

export interface ReportsFilterOptionsResponse {
  isProjectManagerScope: boolean;
  projects: ReportsFilterOption[];
  clients: ReportsFilterOption[];
  teams: ReportsFilterOption[];
  developers: ReportsFilterOption[];
}

export interface ReportsOverviewParams {
  startDate?: string;
  endDate?: string;
  projectId?: string;
  clientId?: string;
  teamId?: string;
  developerId?: string;
  search?: string;
}

export interface ReportsOverviewKpis {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  delayedProjects: number;
  totalClients: number;
  activeClients: number;
  totalDevelopers: number;
  activeTasks: number;
  overdueTasks: number;
  totalRevenue: number | null;
  profitability: number | null;
  utilization: number | null;
  completionRate: number;
}

export interface ReportsOverviewResponse {
  isProjectManagerScope: boolean;
  kpis: ReportsOverviewKpis;
  projectStatusPie: Array<{ name: string; value: number }>;
  valueVsCollectedChart: Array<{
    name: string;
    projectValue: number;
    collectedPayments: number;
  }>;
  exportRows: Record<string, unknown>[];
}

export interface ProjectReportItem {
  id: string;
  code: string;
  name: string;
  clientName: string;
  team: string;
  status: 'Active' | 'Completed' | 'Delayed' | 'On Hold';
  progress: number | null;
  milestonesDone: number;
  milestonesTotal: number;
  delayDays: number;
  budget: number | null;
  actualCost: number | null;
  projectValue: number | null;
  collectedPayments: number | null;
}

export interface ProjectReportsResponse {
  isProjectManagerScope: boolean;
  items: ProjectReportItem[];
  valueVsCollectedChart: Array<{
    name: string;
    projectValue: number;
    collectedPayments: number;
  }>;
  exportRows: Record<string, unknown>[];
}

export interface ClientReportItem {
  id: string;
  name: string;
  industry: string;
  status: string;
  projectsCount: number;
  projectValue: number | null;
  collectedAmount: number | null;
  outstandingAmount: number | null;
}

export interface ClientReportsResponse {
  isProjectManagerScope: boolean;
  items: ClientReportItem[];
  valueVsCollectedChart: Array<{
    name: string;
    projectValue: number;
    collectedPayments: number;
  }>;
  exportRows: Record<string, unknown>[];
}

export interface DeveloperReportItem {
  id: string;
  employeeCode: string;
  name: string;
  team: string;
  role: string;
  tasksAssigned: number;
  tasksCompleted: number;
  onTimeRate: number | null;
  utilization: number | null;
}

export interface DeveloperReportsResponse {
  isProjectManagerScope: boolean;
  items: DeveloperReportItem[];
  productivityChart: Array<{
    name: string;
    Completed: number;
    Assigned: number;
  }>;
  exportRows: Record<string, unknown>[];
}

export interface TaskReportItem {
  id: string;
  title: string;
  projectName: string;
  developerName: string;
  priority: string;
  status: string;
  estimatedHours: number | null;
  loggedHours: number | null;
  dueDate: string;
}

export interface TaskReportsResponse {
  isProjectManagerScope: boolean;
  items: TaskReportItem[];
  exportRows: Record<string, unknown>[];
}

export interface FinancialReportItem {
  id: string;
  name: string;
  clientName: string;
  projectValue: number;
  invoiced: number;
  collected: number;
  outstanding: number;
  cost: number | null;
  profit: number | null;
}

export interface FinancialReportsResponse {
  isProjectManagerScope: boolean;
  summary: {
    totalRevenue: number;
    totalProjectCost: number | null;
    netProfit: number | null;
    outstandingPayments: number;
  };
  items: FinancialReportItem[];
  exportRows: Record<string, unknown>[];
}

export interface ResourceReportItem {
  id: string;
  name: string;
  team: string;
  capacityHours: number | null;
  allocatedHours: number | null;
  allocationPct: number | null;
  status: string;
}

export interface ResourceReportsResponse {
  isProjectManagerScope: boolean;
  items: ResourceReportItem[];
  exportRows: Record<string, unknown>[];
}

export interface ItOpsReportsResponse {
  isProjectManagerScope: boolean;
  summary: {
    openBugs: number | null;
    bugResolutionRate: number | null;
    activeTechStacksCount: number;
    techStacks: string[];
  };
  bugs: Array<Record<string, unknown>>;
  exportRows: Record<string, unknown>[];
}

export interface CustomReportsResponse {
  isProjectManagerScope: boolean;
  rows: Record<string, unknown>[];
}

export const reportsService = {
  async getFilterOptions(): Promise<ReportsFilterOptionsResponse> {
    const res = await apiClient.get<ReportsFilterOptionsResponse>('/reports/filters');
    return res.data;
  },

  async getOverview(params: ReportsOverviewParams): Promise<ReportsOverviewResponse> {
    const res = await apiClient.get<ReportsOverviewResponse>('/reports/overview', {
      params,
    });
    return res.data;
  },

  async exportOverview(params: ReportsOverviewParams): Promise<{
    isProjectManagerScope: boolean;
    rows: Record<string, unknown>[];
  }> {
    const res = await apiClient.get('/reports/overview/export', { params });
    return res.data;
  },

  async getProjects(params: ReportsOverviewParams): Promise<ProjectReportsResponse> {
    const res = await apiClient.get<ProjectReportsResponse>('/reports/projects', {
      params,
    });
    return res.data;
  },

  async exportProjects(params: ReportsOverviewParams): Promise<{
    isProjectManagerScope: boolean;
    rows: Record<string, unknown>[];
  }> {
    const res = await apiClient.get('/reports/projects/export', { params });
    return res.data;
  },

  async getClients(params: ReportsOverviewParams): Promise<ClientReportsResponse> {
    const res = await apiClient.get<ClientReportsResponse>('/reports/clients', {
      params,
    });
    return res.data;
  },

  async exportClients(params: ReportsOverviewParams): Promise<{
    isProjectManagerScope: boolean;
    rows: Record<string, unknown>[];
  }> {
    const res = await apiClient.get('/reports/clients/export', { params });
    return res.data;
  },

  async getDevelopers(params: ReportsOverviewParams): Promise<DeveloperReportsResponse> {
    const res = await apiClient.get<DeveloperReportsResponse>('/reports/developers', {
      params,
    });
    return res.data;
  },

  async exportDevelopers(params: ReportsOverviewParams): Promise<{
    isProjectManagerScope: boolean;
    rows: Record<string, unknown>[];
  }> {
    const res = await apiClient.get('/reports/developers/export', { params });
    return res.data;
  },

  async getTasks(params: ReportsOverviewParams): Promise<TaskReportsResponse> {
    const res = await apiClient.get<TaskReportsResponse>('/reports/tasks', {
      params,
    });
    return res.data;
  },

  async exportTasks(params: ReportsOverviewParams): Promise<{
    isProjectManagerScope: boolean;
    rows: Record<string, unknown>[];
  }> {
    const res = await apiClient.get('/reports/tasks/export', { params });
    return res.data;
  },

  async getFinancial(params: ReportsOverviewParams): Promise<FinancialReportsResponse> {
    const res = await apiClient.get<FinancialReportsResponse>('/reports/financial', {
      params,
    });
    return res.data;
  },

  async exportFinancial(params: ReportsOverviewParams): Promise<{
    isProjectManagerScope: boolean;
    rows: Record<string, unknown>[];
  }> {
    const res = await apiClient.get('/reports/financial/export', { params });
    return res.data;
  },

  async getResources(params: ReportsOverviewParams): Promise<ResourceReportsResponse> {
    const res = await apiClient.get<ResourceReportsResponse>('/reports/resources', {
      params,
    });
    return res.data;
  },

  async exportResources(params: ReportsOverviewParams): Promise<{
    isProjectManagerScope: boolean;
    rows: Record<string, unknown>[];
  }> {
    const res = await apiClient.get('/reports/resources/export', { params });
    return res.data;
  },

  async getItOps(params: ReportsOverviewParams): Promise<ItOpsReportsResponse> {
    const res = await apiClient.get<ItOpsReportsResponse>('/reports/it-ops', {
      params,
    });
    return res.data;
  },

  async exportItOps(params: ReportsOverviewParams): Promise<{
    isProjectManagerScope: boolean;
    rows: Record<string, unknown>[];
  }> {
    const res = await apiClient.get('/reports/it-ops/export', { params });
    return res.data;
  },

  async getCustom(
    params: ReportsOverviewParams & { category?: string; status?: string },
  ): Promise<CustomReportsResponse> {
    const res = await apiClient.get<CustomReportsResponse>('/reports/custom', {
      params,
    });
    return res.data;
  },

  async exportCustom(
    params: ReportsOverviewParams & { category?: string; status?: string },
  ): Promise<CustomReportsResponse> {
    const res = await apiClient.get<CustomReportsResponse>('/reports/custom/export', {
      params,
    });
    return res.data;
  },
};
