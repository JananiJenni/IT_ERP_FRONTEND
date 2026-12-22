import apiClient from './apiClient';

export interface ClientRequirementRecord {
  id: string;
  requirementId: string;
  clientId: string;
  enquiryId: string | null;
  title: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Open' | 'In Review' | 'Approved' | 'Implemented' | 'Closed';
  createdAt: string;
  updatedAt: string;
}

export interface CreateClientRequirementPayload {
  clientId: string;
  enquiryId?: string;
  title: string;
  description: string;
  priority?: string;
  status?: string;
}

export const clientRequirementService = {
  getAll: async (clientId?: string): Promise<ClientRequirementRecord[]> => {
    const res = await apiClient.get<ClientRequirementRecord[]>('/client-requirements', {
      params: clientId ? { clientId } : undefined,
    });
    return Array.isArray(res.data) ? res.data : [];
  },

  create: async (payload: CreateClientRequirementPayload): Promise<ClientRequirementRecord> => {
    const res = await apiClient.post<ClientRequirementRecord>('/client-requirements', payload);
    return res.data;
  },

  update: async (
    id: string,
    payload: Partial<CreateClientRequirementPayload>,
  ): Promise<ClientRequirementRecord> => {
    const res = await apiClient.patch<ClientRequirementRecord>(`/client-requirements/${id}`, payload);
    return res.data;
  },

  remove: async (id: string): Promise<{ id: string; deleted: boolean }> => {
    const res = await apiClient.delete<{ id: string; deleted: boolean }>(
      `/client-requirements/${id}`,
    );
    return res.data;
  },
};
