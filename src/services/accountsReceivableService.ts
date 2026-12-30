import apiClient from './apiClient';

export type ReceivableStatus =
  | 'Paid'
  | 'Overdue'
  | 'Partially Paid'
  | 'Unpaid';
export type AgeingBucket =
  | 'Paid'
  | 'No due date'
  | 'Not due'
  | '0-30'
  | '31-60'
  | '61-90'
  | 'Above 90 Days';

export interface ReceivableItem {
  id: string;
  invoiceNumber: string;
  clientId: string;
  clientName: string;
  projectId: string;
  projectCode: string;
  projectName: string;
  issueDate: string;
  dueDate: string;
  nextPaymentDate?: string;
  invoiceAmount: number;
  paidAmount: number;
  receivableAmount: number;
  daysOverdue: number | '-';
  ageingBucket: AgeingBucket;
  status: ReceivableStatus;
  collectionOwner: string;
  followUpNotes: string;
  notes: string;
}

export interface ReceivableSummary {
  totalRecords: number;
  paidCount: number;
  overdueCount: number;
  partiallyPaidCount: number;
  unpaidCount: number;
  totalReceivable: number;
  totalInvoiced: number;
  totalPaid: number;
}

export interface ReceivableListResponse {
  items: ReceivableItem[];
  total: number;
  page: number;
  limit: number;
  summary: ReceivableSummary;
}

export interface ReceivableQueryParams {
  search?: string;
  status?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

export interface UpdateReceivablePayload {
  dueDate?: string;
  collectionOwner?: string;
  followUpNotes?: string;
  notes?: string;
  paymentAmount?: number;
  paymentMethod?: string;
  referenceNumber?: string;
  paymentDate?: string;
  nextPaymentDate?: string | null;
}

export const accountsReceivableService = {
  getAll: async (params: ReceivableQueryParams = {}): Promise<ReceivableListResponse> => {
    const res = await apiClient.get<ReceivableListResponse>('/accounts-receivable', {
      params,
    });
    return res.data;
  },

  update: async (
    id: string,
    payload: UpdateReceivablePayload,
  ): Promise<ReceivableItem & { warning?: string }> => {
    const res = await apiClient.patch<ReceivableItem & { warning?: string }>(
      `/accounts-receivable/${id}`,
      payload,
    );
    return res.data;
  },

  exportCsv: async (params: ReceivableQueryParams = {}): Promise<Blob> => {
    const res = await apiClient.get('/accounts-receivable/export', {
      params,
      responseType: 'blob',
    });
    return res.data;
  },
};
