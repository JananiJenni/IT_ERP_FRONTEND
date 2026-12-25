import apiClient from './apiClient';

export type PayslipStatus =
  | 'Generated'
  | 'Pending Approval'
  | 'Processed'
  | 'Paid';

export interface PayslipRecord {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  designation: string;
  branch: string;
  paymentMode: string;
  month: number;
  year: number;
  monthLabel: string;
  basicSalary: number;
  hra: number;
  manualAllowance: number;
  allowances: number;
  grossSalary: number;
  pfDeduction: number;
  esiDeduction: number;
  ptDeduction: number;
  tdsDeduction: number;
  otherDeductions: number;
  deductions: number;
  netSalary: number;
  status: PayslipStatus;
  remarks: string;
  paidAt: string | null;
  createdAt: string;
}

export interface PayslipSummary {
  totalCount: number;
  paidCount: number;
  pendingCount: number;
  totalGross: number;
  totalDeductions: number;
  totalNet: number;
}

export interface PayslipListResponse {
  items: PayslipRecord[];
  summary: PayslipSummary;
}

export interface GeneratePayslipsResponse {
  createdCount: number;
  created: PayslipRecord[];
  skippedNoSalary: Array<{ employeeId: string; employeeCode: string; name: string }>;
  skippedDuplicate: Array<{ employeeId: string; employeeCode: string; name: string }>;
}

export interface CreatePayslipPayload {
  employeeId: string;
  month: number;
  year: number;
  manualAllowance?: number;
  ptDeduction?: number;
  tdsDeduction?: number;
  otherDeductions?: number;
  remarks?: string;
}

export interface UpdatePayslipPayload {
  manualAllowance?: number;
  ptDeduction?: number;
  tdsDeduction?: number;
  otherDeductions?: number;
  status?: PayslipStatus;
  remarks?: string;
}

export const payslipService = {
  getAll: async (params?: {
    month?: number;
    year?: number;
    status?: string;
    employeeId?: string;
    search?: string;
  }): Promise<PayslipListResponse> => {
    const res = await apiClient.get<PayslipListResponse>('/payslips', { params });
    return res.data;
  },

  getOne: async (id: string): Promise<PayslipRecord> => {
    const res = await apiClient.get<PayslipRecord>(`/payslips/${id}`);
    return res.data;
  },

  create: async (payload: CreatePayslipPayload): Promise<PayslipRecord> => {
    const res = await apiClient.post<PayslipRecord>('/payslips', payload);
    return res.data;
  },

  generate: async (month: number, year: number): Promise<GeneratePayslipsResponse> => {
    const res = await apiClient.post<GeneratePayslipsResponse>('/payslips/generate', {
      month,
      year,
    });
    return res.data;
  },

  update: async (id: string, payload: UpdatePayslipPayload): Promise<PayslipRecord> => {
    const res = await apiClient.patch<PayslipRecord>(`/payslips/${id}`, payload);
    return res.data;
  },

  updateStatus: async (id: string, status: PayslipStatus): Promise<PayslipRecord> => {
    const res = await apiClient.patch<PayslipRecord>(`/payslips/${id}/status`, { status });
    return res.data;
  },
};
