import apiClient from './apiClient';

export interface ClientPaymentRecord {
  id: string;
  paymentId: string;
  clientId: string;
  clientName: string;
  projectId: string;
  projectCode?: string;
  projectName: string;
  projectValue: number;
  invoiceId?: string | null;
  invoiceNumber?: string;
  amountReceived: number;
  advanceAmount?: number;
  paymentDate: string;
  paymentMethod: string;
  referenceNumber?: string;
  status: 'Paid' | 'Partially Paid' | 'Cancelled';
  remarks?: string;
}

export interface CreateClientPaymentPayload {
  clientId: string;
  projectId: string;
  invoiceId?: string;
  invoiceNumber?: string;
  amountReceived: number;
  advanceAmount?: number;
  paymentDate: string;
  paymentMethod: string;
  referenceNumber?: string;
  remarks?: string;
}

export const clientPaymentService = {
  getAll: async (): Promise<ClientPaymentRecord[]> => {
    const res = await apiClient.get<ClientPaymentRecord[]>('/client-payments');
    return Array.isArray(res.data) ? res.data : [];
  },

  create: async (payload: CreateClientPaymentPayload): Promise<ClientPaymentRecord> => {
    const res = await apiClient.post<ClientPaymentRecord>('/client-payments', payload);
    return res.data;
  },

  cancel: async (id: string): Promise<{ id: string; status: string }> => {
    const res = await apiClient.patch<{ id: string; status: string }>(
      `/client-payments/${id}/cancel`,
    );
    return res.data;
  },
};
