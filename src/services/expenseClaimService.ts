import apiClient from './apiClient';

export type ExpenseUiStatus =
  | 'Pending Approval'
  | 'Approved'
  | 'Reimbursed'
  | 'Rejected';

export interface ExpenseClaimRecord {
  id: string;
  claimId: string;
  employeeId: string;
  empName: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  receiptNumber: string;
  billFileName?: string | null;
  hasBill?: boolean;
  remarks: string;
  status: ExpenseUiStatus;
  rawStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REIMBURSED';
  rejectionReason: string;
  createdByUserId: string;
  isSelf: boolean;
  createdAt: string;
}

export interface ExpenseClaimSummary {
  totalClaimsMtd: number;
  pendingCount: number;
  approvedCount: number;
  reimbursedAmount: number;
}

export interface ExpenseEmployeeOption {
  id: string;
  name: string;
  isSelf: boolean;
}

export interface ExpenseClaimListResponse {
  items: ExpenseClaimRecord[];
  summary: ExpenseClaimSummary;
  employees: ExpenseEmployeeOption[];
}

export interface CreateExpenseClaimPayload {
  employeeId?: string;
  title?: string;
  category: string;
  amount: number;
  expenseDate?: string;
  receiptNumber?: string;
  remarks?: string;
  billFile?: File;
}

export const expenseClaimService = {
  getAll: async (): Promise<ExpenseClaimListResponse> => {
    const res = await apiClient.get<ExpenseClaimListResponse>('/expense-claims');
    if (!res?.data) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    return res.data;
  },

  create: async (payload: CreateExpenseClaimPayload): Promise<ExpenseClaimRecord> => {
    let body: FormData | CreateExpenseClaimPayload = payload;
    let headers: Record<string, string> | undefined;
    if (payload.billFile) {
      const fd = new FormData();
      if (payload.employeeId) fd.append('employeeId', payload.employeeId);
      if (payload.title) fd.append('title', payload.title);
      fd.append('category', payload.category);
      fd.append('amount', String(payload.amount));
      if (payload.expenseDate) fd.append('expenseDate', payload.expenseDate);
      if (payload.receiptNumber) fd.append('receiptNumber', payload.receiptNumber);
      if (payload.remarks) fd.append('remarks', payload.remarks);
      fd.append('bill', payload.billFile);
      body = fd;
      headers = { 'Content-Type': 'multipart/form-data' };
    }
    const res = await apiClient.post<ExpenseClaimRecord>(
      '/expense-claims',
      body,
      headers ? { headers } : undefined,
    );
    if (!res?.data) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    return res.data;
  },

  downloadBill: async (id: string, fileName?: string): Promise<void> => {
    const res = await apiClient.get(`/expense-claims/${id}/bill`, {
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || `expense-bill-${id}`;
    a.click();
    URL.revokeObjectURL(url);
  },

  approve: async (id: string): Promise<ExpenseClaimRecord> => {
    const res = await apiClient.patch<ExpenseClaimRecord>(`/expense-claims/${id}/approve`);
    return res.data;
  },

  reject: async (id: string, rejectionReason: string): Promise<ExpenseClaimRecord> => {
    const res = await apiClient.patch<ExpenseClaimRecord>(`/expense-claims/${id}/reject`, {
      rejectionReason,
    });
    return res.data;
  },

  markPaid: async (id: string): Promise<ExpenseClaimRecord> => {
    const res = await apiClient.patch<ExpenseClaimRecord>(`/expense-claims/${id}/mark-paid`);
    return res.data;
  },
};
