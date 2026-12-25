import apiClient from './apiClient';

export interface ClientReportRow {
  clientId: string;
  clientName: string;
  projectsCount: number;
  archivedProjectsCount: number;
  projectValue: number;
  invoicedAmount: number;
  paidAmount: number;
  pendingAmount: number;
}

export interface ClientReportResponse {
  summary: {
    totalClients: number;
    totalProjectValue: number;
    totalInvoiced: number;
    totalPaid: number;
    totalPending: number;
  };
  rows: ClientReportRow[];
}

export const clientReportService = {
  getReport: async (): Promise<ClientReportResponse> => {
    const res = await apiClient.get<ClientReportResponse>('/client-reports');
    return res.data;
  },
};
