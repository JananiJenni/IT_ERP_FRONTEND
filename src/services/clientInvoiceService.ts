import apiClient from './apiClient';

export interface ClientInvoiceRecord {
  id: string;
  invoiceNumber: string;
  clientId: string;
  clientName: string;
  clientAddress?: string;
  clientGstin?: string;
  projectId: string;
  projectName: string;
  projectValue: number;
  issueDate: string;
  dueDate: string;
  subtotal: number;
  gstRate?: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  status: 'Paid' | 'Partially Paid' | 'Unpaid' | 'Overdue' | 'Cancelled';
  recordStatus: 'Active' | 'Cancelled';
  cancelledAt: string | null;
  notes: string;
}

export interface CreateClientInvoicePayload {
  clientId: string;
  projectId: string;
  issueDate: string;
  dueDate: string;
  subtotal: number;
  gstRate?: number;
  taxAmount?: number;
  notes?: string;
  collectionOwner?: string;
  followUpNotes?: string;
}

export const clientInvoiceService = {
  getDefaults: async (): Promise<{ paymentTermsDays: number; defaultGstRate: number }> => {
    const res = await apiClient.get<{ paymentTermsDays: number; defaultGstRate: number }>(
      '/client-invoices/defaults',
    );
    return res.data;
  },

  getAll: async (): Promise<ClientInvoiceRecord[]> => {
    const res = await apiClient.get<ClientInvoiceRecord[]>('/client-invoices');
    return Array.isArray(res.data) ? res.data : [];
  },

  create: async (payload: CreateClientInvoicePayload): Promise<ClientInvoiceRecord> => {
    const res = await apiClient.post<ClientInvoiceRecord>('/client-invoices', payload);
    return res.data;
  },

  cancel: async (id: string): Promise<{ id: string; status: string }> => {
    const res = await apiClient.patch<{ id: string; status: string }>(
      `/client-invoices/${id}/cancel`,
    );
    return res.data;
  },
};
