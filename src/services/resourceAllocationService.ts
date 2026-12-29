import apiClient from './apiClient';

export type AvailabilityStatus =
  | 'Available'
  | 'Partially Allocated'
  | 'Fully Allocated'
  | 'Overallocated'
  | 'On Leave'
  | 'Unavailable'
  | 'Released';

export interface ResourceAllocationRecord {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  designation?: string;
  clientName: string;
  projectId: string;
  projectCode?: string;
  projectName: string;
  assignedRole: string;
  milestone: string;
  allocationType: 'Full-time' | 'Part-time' | 'Temporary';
  allocationPercentage: number;
  startDate: string;
  endDate: string;
  hoursPerDay: number;
  hourlyCost: number;
  estimatedHours: number;
  resourceCost: number;
  status: 'Active' | 'Released';
  availabilityStatus: AvailabilityStatus;
}

export interface CreateResourceAllocationPayload {
  employeeId: string;
  projectId: string;
  milestoneName?: string;
  assignedRole: string;
  allocationType?: 'Full-time' | 'Part-time' | 'Temporary';
  allocationPercentage: number;
  startDate: string;
  endDate: string;
  hoursPerDay?: number;
  hourlyCost?: number;
}

export interface EmployeeWorkloadRow {
  key: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  projectId: string;
  projectName: string;
  projectManagerName: string;
  taskCount: number;
  taskNames: string[];
  allocationPercentage: number | null;
  status: string;
}

export const resourceAllocationService = {
  getAll: async (): Promise<ResourceAllocationRecord[]> => {
    const res = await apiClient.get<ResourceAllocationRecord[]>('/resource-allocations');
    return Array.isArray(res.data) ? res.data : [];
  },

  getEmployeeWorkload: async (): Promise<EmployeeWorkloadRow[]> => {
    const res = await apiClient.get<EmployeeWorkloadRow[]>('/resource-allocations/employee-workload');
    return Array.isArray(res.data) ? res.data : [];
  },

  create: async (payload: CreateResourceAllocationPayload): Promise<ResourceAllocationRecord> => {
    const res = await apiClient.post<ResourceAllocationRecord>('/resource-allocations', payload);
    return res.data;
  },

  update: async (
    id: string,
    payload: Partial<CreateResourceAllocationPayload>,
  ): Promise<ResourceAllocationRecord> => {
    const res = await apiClient.patch<ResourceAllocationRecord>(`/resource-allocations/${id}`, payload);
    return res.data;
  },

  release: async (id: string): Promise<{ id: string; status: string }> => {
    const res = await apiClient.patch<{ id: string; status: string }>(
      `/resource-allocations/${id}/release`,
    );
    return res.data;
  },
};
