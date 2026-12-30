import apiClient from './apiClient';

export interface BackendUserItem {
  id: string;
  loginId?: string | null;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  roleId: string;
  role: string;
  isSuperAdmin?: boolean;
  branchId?: string | null;
  branch: string;
  status: 'Active' | 'Suspended';
  isActive: boolean;
}

export interface BranchOption {
  id: string;
  name: string;
  code?: string;
}

export interface UserStats {
  total: number;
  active: number;
  inactive: number;
  admins: number;
}

export const userService = {
  list: async (): Promise<BackendUserItem[]> => {
    const res = await apiClient.get('/users');
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    const raw = res.data?.data ?? res.data;
    return Array.isArray(raw) ? raw : [];
  },

  getStats: async (): Promise<UserStats> => {
    const res = await apiClient.get('/users/stats');
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    const raw = res.data?.data ?? res.data;
    return {
      total: Number(raw?.total ?? 0),
      active: Number(raw?.active ?? 0),
      inactive: Number(raw?.inactive ?? 0),
      admins: Number(raw?.admins ?? 0),
    };
  },

  listBranches: async (): Promise<BranchOption[]> => {
    const res = await apiClient.get('/branches');
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    const raw = res.data?.data ?? res.data;
    const items = Array.isArray(raw?.items) ? raw.items : Array.isArray(raw) ? raw : [];
    return items.map((b: { id: string; name: string; code?: string }) => ({
      id: b.id,
      name: b.name,
      code: b.code,
    }));
  },

  create: async (payload: {
    name: string;
    email: string;
    password: string;
    roleId: string;
    branchId?: string;
    status?: 'Active' | 'Suspended' | 'Inactive';
  }): Promise<BackendUserItem> => {
    const res = await apiClient.post('/users', payload);
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    return (res.data?.data ?? res.data) as BackendUserItem;
  },

  update: async (
    id: string,
    payload: {
      name?: string;
      email?: string;
      roleId?: string;
      branchId?: string | null;
      status?: 'Active' | 'Suspended' | 'Inactive';
    },
  ): Promise<BackendUserItem> => {
    const res = await apiClient.put(`/users/${id}`, payload);
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    return (res.data?.data ?? res.data) as BackendUserItem;
  },

  updateStatus: async (id: string, status: 'Active' | 'Suspended' | 'Inactive'): Promise<BackendUserItem> => {
    const res = await apiClient.patch(`/users/${id}/status`, { status });
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    return (res.data?.data ?? res.data) as BackendUserItem;
  },

  assignRole: async (id: string, roleId: string): Promise<BackendUserItem> => {
    const res = await apiClient.patch(`/users/${id}/role`, { roleId });
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    return (res.data?.data ?? res.data) as BackendUserItem;
  },

  resetPassword: async (id: string): Promise<{ message: string }> => {
    const res = await apiClient.patch(`/users/${id}/reset-password`);
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    return (res.data?.data ?? res.data) as { message: string };
  },
};
