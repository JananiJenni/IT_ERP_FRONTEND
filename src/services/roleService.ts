import apiClient from './apiClient';
import { safeStorage } from '../utils/safeStorage';

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export';

export interface ModulePermission {
  moduleKey: string;
  moduleName: string;
  sidebarKeys: string[];
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  approve: boolean;
  export: boolean;
}

export interface RoleRecord {
  id: string;
  name: string;
  description: string;
  status: 'Active' | 'Inactive';
  isSystem: boolean;
  isSuperAdmin?: boolean;
  assignedUsers: string[];
  permissions: ModulePermission[];
  updatedAt: string;
}

export const ERP_PERMISSION_MODULES: Array<{ moduleKey: string; moduleName: string; sidebarKeys: string[] }> = [
  { moduleKey: 'dashboard', moduleName: 'Dashboard', sidebarKeys: ['dashboard'] },
  { moduleKey: 'calendar', moduleName: 'Calendar & Events', sidebarKeys: ['calendar-events'] },
  { moduleKey: 'hr-management', moduleName: 'HR Management', sidebarKeys: ['hr-dashboard'] },
  { moduleKey: 'employees', moduleName: 'Employee Management', sidebarKeys: ['hr-employees'] },
  { moduleKey: 'attendance', moduleName: 'Attendance & Shifts', sidebarKeys: ['hr-attendance'] },
  { moduleKey: 'leaves', moduleName: 'Leave Management', sidebarKeys: ['hr-leaves'] },
  { moduleKey: 'payroll', moduleName: 'Payroll Management', sidebarKeys: ['hr-payroll'] },
  { moduleKey: 'recruitment', moduleName: 'Recruitment & Onboarding', sidebarKeys: ['hr-recruitment'] },
  { moduleKey: 'expenses', moduleName: 'Expense Claims & Advances', sidebarKeys: ['hr-expenses'] },
  { moduleKey: 'performance', moduleName: 'Performance & KPI', sidebarKeys: ['hr-performance'] },
  { moduleKey: 'client-management', moduleName: 'Client Management', sidebarKeys: ['client-dashboard', 'client-contracts', 'client-communication', 'client-documents'] },
  { moduleKey: 'clients-master', moduleName: 'Clients Master', sidebarKeys: ['clients-master'] },
  { moduleKey: 'client-projects', moduleName: 'Client Projects', sidebarKeys: ['client-projects'] },
  { moduleKey: 'project-management', moduleName: 'Project Management', sidebarKeys: ['project-dashboard', 'project-tracking', 'project-milestones', 'timesheets', 'project-documents'] },
  { moduleKey: 'tasks', moduleName: 'Task & Activities', sidebarKeys: ['hr-tasks'] },
  { moduleKey: 'resources', moduleName: 'Resource Allocation', sidebarKeys: ['resource-allocation'] },
  { moduleKey: 'it-dev', moduleName: 'IT & Developer Management', sidebarKeys: ['hardware-assets', 'software-licenses', 'asset-assignment', 'asset-maintenance'] },
  { moduleKey: 'reports', moduleName: 'Reports & Analysis', sidebarKeys: ['reports-analytics'] },
  { moduleKey: 'finance', moduleName: 'Finance', sidebarKeys: ['invoicing-billing', 'client-payments', 'accounts-receivable', 'expense-management', 'outstanding-payments', 'financial-reports'] },
  { moduleKey: 'settings', moduleName: 'Settings', sidebarKeys: ['set-company', 'set-branches', 'set-users', 'set-roles', 'set-tax', 'set-payment', 'set-notifications', 'set-audit'] },
];

const MODULE_META_MAP = new Map(ERP_PERMISSION_MODULES.map((m) => [m.moduleKey, m]));

const enrichRole = (role: RoleRecord): RoleRecord => {
  const existingMap = new Map((role.permissions || []).map((p) => [p.moduleKey, p]));
  const permissions: ModulePermission[] = ERP_PERMISSION_MODULES.map((m) => {
    const existing = existingMap.get(m.moduleKey);
    return {
      moduleKey: m.moduleKey,
      moduleName: m.moduleName,
      sidebarKeys: m.sidebarKeys,
      view: Boolean(existing?.view),
      create: Boolean(existing?.create),
      edit: Boolean(existing?.edit),
      delete: Boolean(existing?.delete),
      approve: Boolean(existing?.approve),
      export: Boolean(existing?.export),
    };
  });
  return {
    ...role,
    assignedUsers: Array.isArray(role.assignedUsers) ? role.assignedUsers : [],
    permissions,
  };
};

const toRolePayload = (role: {
  name: string;
  description?: string;
  status: 'Active' | 'Inactive';
  permissions: ModulePermission[];
}) => ({
  name: role.name.trim(),
  description: role.description?.trim() || '',
  status: role.status,
  permissions: role.permissions.map((p) => ({
    moduleKey: p.moduleKey,
    moduleName: MODULE_META_MAP.get(p.moduleKey)?.moduleName || p.moduleName || p.moduleKey,
    view: Boolean(p.view),
    create: Boolean(p.create),
    edit: Boolean(p.edit),
    delete: Boolean(p.delete),
    approve: Boolean(p.approve),
    export: Boolean(p.export),
  })),
});

const ROLES_STORAGE_KEY = 'tech_erp_roles_rbac_v1';

export const roleService = {
  async listRoles(): Promise<{ roles: RoleRecord[]; source: 'api' | 'local' }> {
    const res = await apiClient.get('/roles');
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    const raw = res.data?.data ?? res.data;
    const apiRoles = (Array.isArray(raw) ? raw : []).map(enrichRole);
    safeStorage.setItem(ROLES_STORAGE_KEY, apiRoles);
    return { roles: apiRoles, source: 'api' };
  },

  async saveRoles(roles: RoleRecord[]): Promise<void> {
    safeStorage.setItem(ROLES_STORAGE_KEY, roles);
  },

  async createRole(role: Omit<RoleRecord, 'id' | 'updatedAt'>): Promise<{ role: RoleRecord; source: 'api' | 'local' }> {
    const res = await apiClient.post('/roles', toRolePayload(role));
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    const created = enrichRole((res.data?.data ?? res.data) as RoleRecord);
    const current = safeStorage.getItem<RoleRecord[]>(ROLES_STORAGE_KEY, []);
    safeStorage.setItem(ROLES_STORAGE_KEY, [created, ...current]);
    return { role: created, source: 'api' };
  },

  async updateRole(updated: RoleRecord): Promise<{ role: RoleRecord; source: 'api' | 'local' }> {
    const res = await apiClient.put(`/roles/${updated.id}`, toRolePayload(updated));
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    const saved = enrichRole((res.data?.data ?? res.data) as RoleRecord);
    const current = safeStorage.getItem<RoleRecord[]>(ROLES_STORAGE_KEY, []);
    safeStorage.setItem(
      ROLES_STORAGE_KEY,
      current.map((r) => (r.id === saved.id ? saved : r)),
    );
    return { role: saved, source: 'api' };
  },

  async deleteRole(roleId: string): Promise<'api' | 'local'> {
    const res = await apiClient.delete(`/roles/${roleId}`);
    if (!res || res.status === undefined) {
      throw new Error('Unable to reach server. Please ensure the backend is running.');
    }
    const current = safeStorage.getItem<RoleRecord[]>(ROLES_STORAGE_KEY, []);
    safeStorage.setItem(
      ROLES_STORAGE_KEY,
      current.filter((r) => r.id !== roleId),
    );
    return 'api';
  },

  getAllowedSidebarKeysForRole(roleName?: string): string[] | null {
    if (!roleName) return null;
    const roles = safeStorage.getItem<RoleRecord[]>(ROLES_STORAGE_KEY, []);
    if (!roles.length) return null;
    const match = roles.find((r) => r.name.trim().toLowerCase() === roleName.trim().toLowerCase() && r.status === 'Active');
    if (!match || match.isSuperAdmin) return null;
    const keys = new Set<string>();
    match.permissions.forEach((p) => {
      if (p.view) {
        p.sidebarKeys.forEach((k) => keys.add(k));
      }
    });
    return Array.from(keys);
  },
};
