import apiClient from './apiClient';

export interface AuditLogItem {
  id: string;
  timestamp: string;
  user: string;
  userId?: string | null;
  module: string;
  action: string;
  recordId?: string | null;
  details: string;
  ipAddress?: string | null;
}

export interface AuditLogListResponse {
  items: AuditLogItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const auditLogService = {
  list: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    module?: string;
    action?: string;
  }): Promise<AuditLogListResponse> => {
    const res = await apiClient.get('/audit-logs', { params });
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    const raw = res.data?.data ?? res.data;
    return {
      items: Array.isArray(raw?.items) ? raw.items : [],
      meta: raw?.meta ?? { total: 0, page: 1, limit: 8, totalPages: 0 },
    };
  },
};
