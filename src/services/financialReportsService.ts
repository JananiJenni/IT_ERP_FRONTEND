import apiClient from './apiClient';

export type ReportPeriod =
  | 'today'
  | 'week'
  | 'month'
  | 'last_month'
  | 'quarter'
  | 'last_quarter'
  | 'fy'
  | 'prev_fy'
  | 'custom';

export type ReportTxType = 'ALL' | 'Revenue' | 'Collections' | 'Expenses';

export interface FinancialReportsQuery {
  period?: ReportPeriod;
  fromDate?: string;
  toDate?: string;
  clientId?: string;
  projectId?: string;
  txType?: ReportTxType;
}

export interface FinancialReportsResponse {
  periodBounds: {
    start: string;
    end: string;
    today: string;
  };
  metrics: {
    recognizedRevenue: number;
    amountCollected: number;
    accountsReceivable: number;
    totalExpenses: number;
    cashOutflows: number;
    netCashFlow: number;
    netProfit: number;
    profitMargin: number;
    paymentsCount: number;
    invoicesCount: number;
  };
  gstSummary: {
    taxableValue: number;
    outputTax: number;
  };
  monthlyTrend: Array<{
    monthKey: string;
    month: string;
    revenue: number;
    collected: number;
    expenses: number;
  }>;
  clientRevenue: Array<{ name: string; value: number }>;
  projectRevenue: Array<{ name: string; value: number }>;
  billingTypeData: Array<{ name: string; value: number }>;
  receivablesRows: Array<{
    id: string;
    invoiceNumber: string;
    clientName: string;
    projectName: string;
    dueDate: string;
    invoiceAmount: number;
    paidAmount: number;
    outstandingBalance: number;
    daysOverdue: number | '-';
    ageingBucket: string;
    paymentStatus: string;
  }>;
  agingSummary: {
    current: number;
    d30: number;
    d60: number;
    d90: number;
    d90plus: number;
    noDueDate: number;
  };
  revenueRows?: Array<{
    id: string;
    invoiceNumber: string;
    clientName: string;
    projectName: string;
    issueDate: string;
    subtotal: number;
    taxAmount: number;
    totalAmount: number;
  }>;
  paymentRows?: Array<{
    id: string;
    paymentCode: string;
    clientName: string;
    projectName: string;
    date: string;
    paymentMethod: string;
    amount: number;
  }>;
  expenseRows: Array<{
    id: string;
    claimId: string;
    empName: string;
    category: string;
    amount: number;
    date: string;
    status: string;
  }>;
  payrollRows?: Array<{
    id: string;
    empName: string;
    month: string;
    basicSalary: number;
    allowances: number;
    deductions: number;
    netSalary: number;
    status: string;
  }>;
  assetRows?: Array<{
    id: string;
    code: string;
    title: string;
    assetClass: string;
    category: string;
    date: string;
    value: number;
    status: string;
  }>;
  filters: {
    clients: Array<{ id: string; name: string }>;
    projects: Array<{ id: string; name: string; clientId: string }>;
  };
}

export const financialReportsService = {
  getReport: async (
    params: FinancialReportsQuery = {},
  ): Promise<FinancialReportsResponse> => {
    const res = await apiClient.get<FinancialReportsResponse>('/financial-reports', {
      params,
    });
    return res.data;
  },

  exportCsv: async (params: FinancialReportsQuery = {}): Promise<Blob> => {
    const res = await apiClient.get('/financial-reports/export', {
      params,
      responseType: 'blob',
    });
    return res.data;
  },
};
