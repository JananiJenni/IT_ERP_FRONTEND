import apiClient from './apiClient';

export type AssetSectionKey =
  | 'hardware-assets'
  | 'software-licenses'
  | 'asset-assignment'
  | 'asset-maintenance';

export interface AssetItemRecord {
  id: string;
  code: string;
  title: string;
  assetTitle?: string;
  serialNumber?: string;
  party: string;
  category: string;
  assetCategory?: string;
  assetKind?: 'Hardware' | 'Software';
  owner: string;
  assignedEmployeeId?: string | null;
  assetId?: string;
  assetCode?: string;
  employeeId?: string;
  seatCount?: number;
  date: string;
  dueDate: string;
  warrantyEndDate?: string | null;
  returnedDate?: string | null;
  amountOrHours: number;
  status: string;
  retiredAt?: string | null;
  notes: string;
}

export interface AssetSummary {
  totalRecords: number;
  healthyCount: number;
  attentionCount: number;
  totalValue: number;
}

export interface AssetListResponse {
  items: AssetItemRecord[];
  summary: AssetSummary;
}

export interface AssetQueryParams {
  search?: string;
  status?: string;
  fromDate?: string;
  toDate?: string;
}

const SECTION_PATH: Record<AssetSectionKey, string> = {
  'hardware-assets': '/assets/hardware',
  'software-licenses': '/assets/software',
  'asset-assignment': '/assets/assignments',
  'asset-maintenance': '/assets/maintenance',
};

export const assetService = {
  list: async (
    section: AssetSectionKey,
    params: AssetQueryParams = {},
  ): Promise<AssetListResponse> => {
    const res = await apiClient.get<AssetListResponse>(SECTION_PATH[section], {
      params,
    });
    return res.data;
  },

  create: async (section: AssetSectionKey, payload: Record<string, any>): Promise<AssetItemRecord> => {
    const res = await apiClient.post<AssetItemRecord>(SECTION_PATH[section], payload);
    return res.data;
  },

  update: async (
    section: AssetSectionKey,
    id: string,
    payload: Record<string, any>,
  ): Promise<AssetItemRecord> => {
    const res = await apiClient.patch<AssetItemRecord>(
      `${SECTION_PATH[section]}/${id}`,
      payload,
    );
    return res.data;
  },

  retire: async (
    section: 'hardware-assets' | 'software-licenses',
    id: string,
  ): Promise<AssetItemRecord> => {
    const res = await apiClient.patch<AssetItemRecord>(
      `${SECTION_PATH[section]}/${id}/retire`,
    );
    return res.data;
  },

  getMyAssignments: async (): Promise<AssetItemRecord[]> => {
    const res = await apiClient.get<AssetItemRecord[]>('/assets/my-assignments');
    return Array.isArray(res.data) ? res.data : [];
  },

  getNextHardwareCode: async (): Promise<string> => {
    const res = await apiClient.get<{ code: string }>('/assets/hardware/next-code');
    return res.data?.code || '';
  },
};
