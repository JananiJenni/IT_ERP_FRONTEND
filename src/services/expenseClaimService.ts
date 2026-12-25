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
  receiptNumber: string;
  remarks?: string;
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
    const res = await apiClient.post<ExpenseClaimRecord>('/expense-claims', payload);
    if (!res?.data) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    return res.data;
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
