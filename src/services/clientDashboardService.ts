import { apiClient } from './apiClient';

export interface ClientDashboardProjectItem {
  id: string;
  projectCode: string;
  projectName: string;
  clientId: string | null;
  clientName: string;
  startDate: string | null;
  deadline: string | null;
  projectStatus: string;
  projectValue: number;
}

export interface ClientDashboardTopClient {
  clientId: string;
  clientName: string;
  projectsCount: number;
  totalValue: number;
}

export interface ClientDashboardStatusCount {
  status: string;
  count: number;
}

export interface ClientDashboardSummary {
  totalClients: number;
  activeClients: number;
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  totalReceived: number;
  outstandingAmount: number;
  collectionPct: number;
  recentProjects: ClientDashboardProjectItem[];
  topClients: ClientDashboardTopClient[];
  monthlyProjectValues: Array<{ month: string; value: number }>;
  projectsByStatus: ClientDashboardStatusCount[];
  pendingBalances: Array<{
    invoiceId: string;
    projectId: string;
    projectName: string;
    clientName: string;
    invoiceAmount: number;
    paidAmount: number;
    outstandingAmount: number;
    dueDate: string | null;
    paymentStatus: string;
  }>;
}

export const clientDashboardService = {
  getSummary: async (): Promise<ClientDashboardSummary> => {
    const res = await apiClient.get<{ data?: ClientDashboardSummary } & ClientDashboardSummary>(
      '/client-dashboard/summary',
    );
    return res.data?.data ?? res.data;
  },
};
