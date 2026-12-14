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

export const ROLE_USERS_DIRECTORY = [
  { id: 'USR-01', name: 'Maya Krishnan', email: 'maya@techerp.in' },
  { id: 'USR-02', name: 'Arun Kumar', email: 'arun@techerp.in' },
  { id: 'USR-03', name: 'Priya Nair', email: 'priya@techerp.in' },
  { id: 'USR-04', name: 'Karthik Rajan', email: 'karthik@techerp.in' },
  { id: 'USR-05', name: 'Divya Menon', email: 'divya@techerp.in' },
  { id: 'USR-06', name: 'Vikram Seth', email: 'vikram@techerp.in' },
];

const buildPermissions = (allowedModules: 'ALL' | string[], fullActions = false): ModulePermission[] =>
  ERP_PERMISSION_MODULES.map((m) => {
    const enabled = allowedModules === 'ALL' || allowedModules.includes(m.moduleKey);
    return {
      ...m,
      view: enabled,
      create: enabled && (fullActions || m.moduleKey !== 'settings'),
      edit: enabled && (fullActions || m.moduleKey !== 'settings'),
      delete: enabled && fullActions,
      approve: enabled && (fullActions || ['leaves', 'expenses', 'project-management', 'finance'].includes(m.moduleKey)),
      export: enabled,
    };
  });

const SEED_ROLES: RoleRecord[] = [
  {
    id: 'ROLE-01',
    name: 'Super Admin',
    description: 'Unrestricted system-wide access across all tenants, modules, and security settings.',
    status: 'Active',
    isSystem: true,
    isSuperAdmin: true,
    assignedUsers: ['Maya Krishnan'],
    permissions: buildPermissions('ALL', true),
    updatedAt: '2026-12-01',
  },
  {
    id: 'ROLE-02',
    name: 'Admin',
    description: 'Organization-wide operational administrator with access to all business modules.',
    status: 'Active',
    isSystem: true,
    assignedUsers: ['Vikram Seth'],
    permissions: buildPermissions('ALL', true),
    updatedAt: '2026-12-03',
  },
  {
    id: 'ROLE-03',
    name: 'HR Manager',
    description: 'Manages employee lifecycle, attendance, leaves, payroll, recruitment, and KPIs.',
    status: 'Active',
    isSystem: true,
    assignedUsers: ['Priya Nair'],
    permissions: buildPermissions(['dashboard', 'calendar', 'hr-management', 'employees', 'attendance', 'leaves', 'payroll', 'recruitment', 'expenses', 'performance'], true),
    updatedAt: '2026-12-05',
  },
  {
    id: 'ROLE-04',
    name: 'Project Manager',
    description: 'Owns client delivery, project milestones, task boards, timesheets, and resource allocation.',
    status: 'Active',
    isSystem: true,
    assignedUsers: ['Arun Kumar'],
    permissions: buildPermissions(['dashboard', 'calendar', 'client-management', 'clients-master', 'client-projects', 'project-management', 'tasks', 'resources', 'reports'], false),
    updatedAt: '2026-12-07',
  },
  {
    id: 'ROLE-05',
    name: 'Finance',
    description: 'Handles invoicing, client payments, receivables, expenses, payroll review, and tax settings.',
    status: 'Active',
    isSystem: true,
    assignedUsers: ['Karthik Rajan'],
    permissions: buildPermissions(['dashboard', 'finance', 'payroll', 'expenses', 'reports'], false),
    updatedAt: '2026-12-08',
  },
  {
    id: 'ROLE-06',
    name: 'Employee',
    description: 'Self-service access for attendance, leaves, assigned tasks, and timesheets.',
    status: 'Active',
    isSystem: true,
    assignedUsers: ['Divya Menon'],
    permissions: buildPermissions(['dashboard', 'calendar', 'attendance', 'leaves', 'tasks'], false),
    updatedAt: '2026-12-09',
  },
];

const ROLES_STORAGE_KEY = 'tech_erp_roles_rbac_v1';

export const roleService = {
  async listRoles(): Promise<{ roles: RoleRecord[]; source: 'api' | 'local' }> {
    try {
      const res = await apiClient.get('/roles');
      if (res?.data && Array.isArray(res.data?.data || res.data)) {
        const apiRoles = (res.data?.data || res.data) as RoleRecord[];
        safeStorage.setItem(ROLES_STORAGE_KEY, apiRoles);
        return { roles: apiRoles, source: 'api' };
      }
    } catch {
      // Fallback to local storage in frontend-only mode
    }
    return { roles: safeStorage.getItem(ROLES_STORAGE_KEY, SEED_ROLES), source: 'local' };
  },

  async saveRoles(roles: RoleRecord[]): Promise<void> {
    safeStorage.setItem(ROLES_STORAGE_KEY, roles);
  },

  async createRole(role: Omit<RoleRecord, 'id' | 'updatedAt'>): Promise<{ role: RoleRecord; source: 'api' | 'local' }> {
    const newRole: RoleRecord = {
      ...role,
      id: `ROLE-${Math.floor(100 + Math.random() * 900)}`,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    try {
      const res = await apiClient.post('/roles', newRole);
      if (res?.data?.id || res?.data?.data?.id) {
        return { role: (res.data?.data || res.data) as RoleRecord, source: 'api' };
      }
    } catch {
      // Frontend-only fallback
    }
    const current = safeStorage.getItem(ROLES_STORAGE_KEY, SEED_ROLES);
    safeStorage.setItem(ROLES_STORAGE_KEY, [newRole, ...current]);
    return { role: newRole, source: 'local' };
  },

  async updateRole(updated: RoleRecord): Promise<{ role: RoleRecord; source: 'api' | 'local' }> {
    const nextRole = { ...updated, updatedAt: new Date().toISOString().slice(0, 10) };
    try {
      const res = await apiClient.put(`/roles/${updated.id}`, nextRole);
      if (res?.data) {
        return { role: nextRole, source: 'api' };
      }
    } catch {
      // Frontend-only fallback
    }
    const current = safeStorage.getItem(ROLES_STORAGE_KEY, SEED_ROLES);
    safeStorage.setItem(
      ROLES_STORAGE_KEY,
      current.map((r) => (r.id === updated.id ? nextRole : r)),
    );
    return { role: nextRole, source: 'local' };
  },

  async deleteRole(roleId: string): Promise<'api' | 'local'> {
    try {
      const res = await apiClient.delete(`/roles/${roleId}`);
      if (res?.data) return 'api';
    } catch {
      // Frontend-only fallback
    }
    const current = safeStorage.getItem(ROLES_STORAGE_KEY, SEED_ROLES);
    safeStorage.setItem(
      ROLES_STORAGE_KEY,
      current.filter((r) => r.id !== roleId),
    );
    return 'local';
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
