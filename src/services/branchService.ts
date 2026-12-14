import apiClient from './apiClient';

export interface BranchItem {
  id: string;
  code: string;
  name: string;
  branchType?: string;
  manager: string;
  managerId?: string;
  location: string;
  address?: string;
  phone: string;
  email: string;
  status: 'Active' | 'Inactive';
  createdOn: string;
}

export interface BranchSummary {
  totalBranches: number;
  activeBranches: number;
  inactiveBranches: number;
  headOffice: string;
}

export interface BranchListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  location?: string;
}

export const branchService = {
  getSummary: async (): Promise<BranchSummary> => {
    const res = await apiClient.get('/branches/summary');
    return res.data?.data || res.data;
  },

  getAll: async (params?: BranchListParams): Promise<{ data: BranchItem[]; meta: any }> => {
    const res = await apiClient.get('/branches', { params });
    const payload = res.data?.data !== undefined ? res.data : { data: res.data, meta: {} };
    return {
      data: Array.isArray(payload.data) ? payload.data : [],
      meta: payload.meta || {},
    };
  },

  getById: async (id: string): Promise<BranchItem> => {
    const res = await apiClient.get(`/branches/${id}`);
    return res.data?.data || res.data;
  },

  create: async (payload: {
    branchCode?: string;
    branchName: string;
    branchType?: string;
    location: string;
    address?: string;
    contactNumber?: string;
    email?: string;
    branchManagerName?: string;
    status?: string;
  }): Promise<any> => {
    const res = await apiClient.post('/branches', payload);
    return res.data?.data || res.data;
  },

  update: async (
    id: string,
    payload: {
      branchName?: string;
      branchType?: string;
      location?: string;
      address?: string;
      contactNumber?: string;
      email?: string;
      branchManagerName?: string;
      status?: string;
    }
  ): Promise<any> => {
    const res = await apiClient.patch(`/branches/${id}`, payload);
    return res.data?.data || res.data;
  },

  delete: async (id: string): Promise<any> => {
    const res = await apiClient.delete(`/branches/${id}`);
    return res.data?.data || res.data;
  },
};

export default branchService;

