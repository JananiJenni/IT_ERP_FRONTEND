import {
  LayoutDashboard,
  LogOut,
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  Clock,
  ShoppingCart,
  FileCheck,
  Users,
  Undo2,
  Boxes,
  Layers,
  Truck,
  SlidersHorizontal,
  ShieldAlert,
  Building2,
  Package,
  Award,
  Receipt,
  TrendingUp,
  ShoppingBag,
  FileText,
  Target,
  UserCheck,
  CreditCard,
  CheckCircle,
  FileSpreadsheet,
  Briefcase,
  MapPin,
  MessageSquare,
  PhoneCall,
  History,
  ShieldCheck,
  Palette,
  Bell,
  Headphones,
  LifeBuoy,
  FileBox,
  FolderLock,
  Landmark,
  Scale,
  Percent,
  QrCode,
  Archive,
  BarChart3,
  HelpCircle,
  BookOpen,
  Calculator,
  Wallet,
  Coins,
  DollarSign,
  CheckSquare,
  Cpu,
  Wrench,
  LucideIcon,
} from 'lucide-react';

import type { RoleModulePermission } from '../context/AuthContext';

export interface NavItemConfig {
  key: string;
  label: string;
  route?: string;
  icon?: LucideIcon;
  iconName?: string;
  permissionKey?: string;
  badge?: string;
  children?: NavItemConfig[];
}

export interface NavSectionConfig {
  key: string;
  label: string;
  icon: LucideIcon;
  iconName: string;
  route?: string;
  permissionKey?: string;
  children?: NavItemConfig[];
}

/**
 * =========================================================================
 * UNIVERSAL ERP – FINALIZED 16-MODULE SIDEBAR NAVIGATION STRUCTURE
 * 1. Dashboard (Dashboard, Company Calendar)
 * 2. Suppliers & Purchase Management
 * 3. Inventory & Stock
 * 4. Products & Pricing
 * 5. Sales Management
 * 6. Leads Management (Separate Main Module)
 * 7. Customer Management (Separate Main Module)
 * 8. Invoice Management
 * 9. Payments & Banking (Customer Receipts, Cash & Bank, Bank Recon, Payment Reminders)
 * 10. HR & Employee Management (Salary Advance strictly inside Payroll Management)
 * 11. Finance & Accounting
 * 12. GST & Compliance
 * 13. Asset Management
 * 14. Reports & Analytics
 * 15. Operations & Desk
 * 16. Settings
 * =========================================================================
 */
export const SIDEBAR_NAVIGATION_CONFIG: NavSectionConfig[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    iconName: 'LayoutDashboard',
    route: '/app/dashboard',
    permissionKey: 'hr.view',
  },
  {
    key: 'calendar-events',
    label: 'Calendar & Events',
    icon: Calendar,
    iconName: 'Calendar',
    route: '/app/calendar',
    permissionKey: 'hr.view',
  },
  {
    key: 'hr-management',
    label: 'HR Management',
    icon: UserCheck,
    iconName: 'UserCheck',
    permissionKey: 'hr.view',
    children: [
      { key: 'hr-dashboard', label: 'HR Dashboard', route: '/app/hr', icon: LayoutDashboard, permissionKey: 'hr.view' },
      { key: 'hr-employees', label: 'Employee Management', route: '/app/hr/employees', icon: Users, permissionKey: 'hr.employees' },
      { key: 'hr-attendance', label: 'Attendance & Shifts', route: '/app/hr/attendance', icon: CheckCircle, permissionKey: 'hr.attendance' },
      { key: 'hr-leaves', label: 'Leave Management', route: '/app/hr/leaves', icon: Calendar, permissionKey: 'hr.attendance' },
      { key: 'hr-payroll', label: 'Payroll Management', route: '/app/hr/payroll', icon: CreditCard, permissionKey: 'hr.payroll' },
      { key: 'hr-recruitment', label: 'Recruitment & Onboarding', route: '/app/hr/recruitment', icon: Briefcase, permissionKey: 'hr.recruitment' },
      { key: 'hr-expenses', label: 'Expense Claims & Advances', route: '/app/hr/expenses', icon: Receipt, permissionKey: 'hr.expenses' },
      { key: 'hr-performance', label: 'Performance & KPI', route: '/app/hr/performance', icon: Target, permissionKey: 'hr.performance' },
      { key: 'hr-exit-management', label: 'Employee Exit Management', route: '/app/hr/exit-management', icon: LogOut, permissionKey: 'hr.employees' },
    ],
  },

  {
    key: 'client-management',
    label: 'Client Management',
    icon: Building2,
    iconName: 'Building2',
    permissionKey: 'clients.view',
    children: [
      { key: 'client-dashboard', label: 'Client Dashboard', route: '/app/clients', icon: LayoutDashboard, permissionKey: 'clients.view' },
      { key: 'clients-master', label: 'Clients Master', route: '/app/clients/master', icon: Users, permissionKey: 'clients.view' },
      { key: 'client-enquiries', label: 'Enquiries', route: '/app/clients/enquiries', icon: MessageSquare, permissionKey: 'clients.view' },
      { key: 'client-followups', label: 'Follow-ups & Communication', route: '/app/clients/followups', icon: PhoneCall, permissionKey: 'clients.view' },
      { key: 'client-projects', label: 'Client Projects', route: '/app/clients/projects', icon: Briefcase, permissionKey: 'clients.projects' },
      { key: 'project-tracking-tasks', label: 'Tasks & Milestones', route: '/app/clients/tracking', icon: TrendingUp, permissionKey: 'clients.projects' },
      { key: 'client-payments', label: 'Client Payments', route: '/app/clients/payments', icon: CreditCard, permissionKey: 'clients.payments' },
      { key: 'client-invoices', label: 'Invoices', route: '/app/clients/invoices', icon: FileText, permissionKey: 'clients.payments' },
      { key: 'archived-projects', label: 'Archived Projects', route: '/app/clients/archived', icon: Archive, permissionKey: 'clients.projects' },
      { key: 'client-reports', label: 'Client Reports', route: '/app/clients/reports', icon: BarChart3, permissionKey: 'clients.view' },
    ],
  },

  {
    key: 'project-operations',
    label: 'Project & Operations',
    icon: CheckSquare,
    iconName: 'CheckSquare',
    permissionKey: 'hr.view',
    children: [
      { key: 'project-dashboard', label: 'Project Dashboard', route: '/app/projects', icon: LayoutDashboard, permissionKey: 'clients.projects' },
      { key: 'project-create', label: 'Create Project', route: '/app/projects/create', icon: FileText, permissionKey: 'clients.projects' },
      { key: 'hr-tasks', label: 'Task Management', route: '/app/hr/tasks', icon: CheckSquare, permissionKey: 'hr.employees' },
      { key: 'project-tracking', label: 'Project Tracking', route: '/app/projects/tracking', icon: TrendingUp, permissionKey: 'clients.projects' },
      { key: 'project-milestones', label: 'Project Milestones', route: '/app/projects/milestones', icon: Target, permissionKey: 'clients.projects' },
      { key: 'resource-allocation', label: 'Resource Allocation', route: '/app/projects/resources', icon: Users, permissionKey: 'clients.projects' },
    ],
  },

  {
    key: 'finance',
    label: 'Finance',
    icon: FileText,
    iconName: 'FileText',
    permissionKey: 'finance.view',
    children: [
      { key: 'invoicing-billing', label: 'Invoicing & Billing', route: '/app/finance/invoicing', icon: FileText, permissionKey: 'finance.view' },
      { key: 'accounts-receivable', label: 'Accounts Receivable', route: '/app/finance/receivables', icon: TrendingUp, permissionKey: 'finance.view' },
      { key: 'expense-management', label: 'Expense Management', route: '/app/finance/expenses', icon: Receipt, permissionKey: 'finance.view' },
      { key: 'financial-reports', label: 'Financial Reports', route: '/app/finance/reports', icon: BarChart3, permissionKey: 'finance.view' },
    ],
  },

  {
    key: 'asset-management',
    label: 'Asset Management',
    icon: Cpu,
    iconName: 'Cpu',
    permissionKey: 'assets.view',
    children: [
      { key: 'hardware-assets', label: 'Hardware Assets', route: '/app/assets/hardware', icon: Cpu, permissionKey: 'assets.view' },
      { key: 'software-licenses', label: 'Software & License Management', route: '/app/assets/software', icon: Layers, permissionKey: 'assets.view' },
      { key: 'asset-assignment', label: 'Asset Assignment', route: '/app/assets/assignment', icon: Users, permissionKey: 'assets.view' },
      { key: 'asset-maintenance', label: 'Maintenance & Warranty', route: '/app/assets/maintenance', icon: Wrench, permissionKey: 'assets.view' },
    ],
  },

  {
    key: 'reports-analytics',
    label: 'Reports & Analytics',
    icon: BarChart3,
    iconName: 'BarChart3',
    route: '/app/reports',
    permissionKey: 'reports.view',
  },

  {
    key: 'settings',
    label: 'Settings',
    icon: SlidersHorizontal,
    iconName: 'SlidersHorizontal',
    permissionKey: 'settings.view',
    children: [
      {
        key: 'set-org', label: 'Organization', children: [
          { key: 'set-company', label: 'Company Profile', route: '/app/settings', icon: Briefcase, permissionKey: 'settings.company' },
        ]
      },
      {
        key: 'set-access', label: 'Access Control', children: [
          { key: 'set-users', label: 'User Management', route: '/app/settings/users', icon: UserCheck, permissionKey: 'settings.users' },
          { key: 'set-roles', label: 'Roles & Permissions', route: '/app/settings/roles', icon: ShieldAlert, permissionKey: 'settings.roles' },
        ]
      },
      {
        key: 'set-financial', label: 'Financial Configuration', children: [
          { key: 'set-tax', label: 'Tax Settings (GST)', route: '/app/settings/tax', icon: Receipt, permissionKey: 'settings.tax' },
          { key: 'set-payment', label: 'Payment Settings', route: '/app/settings/payments', icon: CreditCard, permissionKey: 'settings.payments' },
        ]
      },
      {
        key: 'set-system', label: 'System Configuration', children: [
          { key: 'set-notifications', label: 'Notification Settings', route: '/app/settings/notifications', icon: MessageSquare, permissionKey: 'settings.notifications' },
          { key: 'set-audit', label: 'Audit Logs', route: '/app/settings/audit-logs', icon: History, permissionKey: 'settings.audit' },
        ]
      },
    ],
  },
];

/**
 * Filter navigation items based on user role, granular permissions, dynamic applicability settings,
 * and business type (Retail, Wholesale, IT Sales, Manufacturing).
 */
export const EMPLOYEE_SIDEBAR_NAVIGATION: NavSectionConfig[] = [
  { key: 'emp-dashboard', label: 'Employee Dashboard', icon: LayoutDashboard, iconName: 'LayoutDashboard', route: '/app/employee/dashboard', permissionKey: 'hr.view' },
  { key: 'emp-attendance', label: 'My Attendance & Shifts', icon: CheckCircle, iconName: 'CheckCircle', route: '/app/hr/attendance', permissionKey: 'hr.attendance' },
  { key: 'emp-leaves', label: 'My Leave', icon: Calendar, iconName: 'Calendar', route: '/app/hr/leaves', permissionKey: 'hr.attendance' },
  { key: 'emp-salary-finance', label: 'My Salary & Finance', icon: CreditCard, iconName: 'CreditCard', route: '/app/employee/salary-finance', permissionKey: 'hr.view' },
  { key: 'emp-projects-tasks', label: 'My Projects & Tasks', icon: Briefcase, iconName: 'Briefcase', route: '/app/employee/projects-tasks', permissionKey: 'hr.employees' },
  { key: 'emp-assets', label: 'My Assigned Assets', icon: Cpu, iconName: 'Cpu', route: '/app/employee/assets', permissionKey: 'hr.view' },
  { key: 'emp-notifications', label: 'My Notifications', icon: Bell, iconName: 'Bell', route: '/app/employee/notifications', permissionKey: 'hr.view' },
  { key: 'emp-support', label: 'Help & Support', icon: HelpCircle, iconName: 'HelpCircle', route: '/app/employee/support', permissionKey: 'hr.view' },
];

export function isEmployeeLevel(role?: string | null): boolean {
  const roleNorm = (role || '').trim().toLowerCase().replace(/_/g, ' ');
  return roleNorm === 'employee' || roleNorm === 'team lead';
}

function getCompanyProfileOnlySettingsSection(): NavSectionConfig | null {
  const settingsSec = SIDEBAR_NAVIGATION_CONFIG.find((s) => s.key === 'settings');
  if (!settingsSec || !settingsSec.children) return null;
  const orgGroup = settingsSec.children.find((c) => c.key === 'set-org');
  const companyItem = orgGroup?.children?.find((c) => c.key === 'set-company');
  if (!orgGroup || !companyItem) return null;
  return {
    ...settingsSec,
    children: [{ ...orgGroup, children: [companyItem] }],
  };
}

function appendCompanySettingsIfPermitted(
  sections: NavSectionConfig[],
  userRole?: string,
  rolePermissions?: RoleModulePermission[],
): NavSectionConfig[] {
  if (isSuperAdminRole(userRole)) return sections;
  const hasSettingsView = Boolean(
    rolePermissions?.some((p) => p.moduleKey === 'settings' && p.view),
  );
  if (!hasSettingsView) return sections;
  if (sections.some((s) => s.key === 'settings')) return sections;
  const companySettings = getCompanyProfileOnlySettingsSection();
  return companySettings ? [...sections, companySettings] : sections;
}

export function getFilteredNavigation(
  userRole?: string,
  userPermissions?: string[],
  rolePermissions?: RoleModulePermission[],
): NavSectionConfig[] {
  const roleNorm = (userRole || '').trim().toLowerCase().replace(/_/g, ' ');

  if (isEmployeeLevel(userRole)) {
    return appendCompanySettingsIfPermitted(
      EMPLOYEE_SIDEBAR_NAVIGATION,
      userRole,
      rolePermissions,
    );
  }

  const ROLE_ALLOWED_KEYS: Record<string, string[]> = {
    'hr': ['hr-dashboard', 'hr-employees', 'hr-attendance', 'hr-leaves', 'hr-payroll', 'hr-recruitment', 'hr-expenses', 'hr-performance', 'hr-exit-management'],
    'hr manager': ['hr-dashboard', 'hr-employees', 'hr-attendance', 'hr-leaves', 'hr-payroll', 'hr-recruitment', 'hr-expenses', 'hr-performance', 'hr-exit-management'],
    'hr executive': ['hr-dashboard', 'hr-employees', 'hr-attendance', 'hr-leaves', 'hr-recruitment'],
    'project manager': ['clients-master', 'client-projects', 'project-tracking', 'hr-tasks', 'project-milestones', 'resource-allocation', 'client-payments'],
    'project team member': ['hr-tasks', 'project-milestones'],
    'finance manager': ['client-payments', 'hr-payroll', 'hr-expenses', 'set-tax', 'set-payment'],
    'accounts executive': ['client-payments'],
    'client relationship manager': ['client-dashboard', 'clients-master', 'client-followups', 'client-projects', 'project-tracking', 'client-payments'],
    'employee': ['hr-attendance', 'hr-leaves', 'hr-tasks'],
  };

  if (roleNorm === 'hr manager' || roleNorm === 'hr') {
    const hrAllowed = new Set(ROLE_ALLOWED_KEYS[roleNorm]);
    const hrSections = SIDEBAR_NAVIGATION_CONFIG.map((sec) => {
      if (sec.key !== 'hr-management' || !sec.children) return null;
      const children = sec.children.filter((c) => hrAllowed.has(c.key));
      return children.length > 0 ? { ...sec, children } : null;
    }).filter((s): s is NonNullable<typeof s> => s !== null);
    return appendCompanySettingsIfPermitted(hrSections, userRole, rolePermissions);
  }

  if (roleNorm === 'finance') {
    const finSections = SIDEBAR_NAVIGATION_CONFIG.filter(
      (sec) => sec.key === 'finance' || sec.key === 'asset-management',
    );
    return appendCompanySettingsIfPermitted(finSections, userRole, rolePermissions);
  }

  if (roleNorm === 'project manager') {
    const hasPerfView = Boolean(
      rolePermissions?.some((p) => p.moduleKey === 'performance' && p.view),
    );
    const hasReportsView = Boolean(
      rolePermissions?.some((p) => p.moduleKey === 'reports' && p.view),
    );
    const hrSec = SIDEBAR_NAVIGATION_CONFIG.find((s) => s.key === 'hr-management');
    const perfItem = hrSec?.children?.find((c) => c.key === 'hr-performance');
    const reportsSec = SIDEBAR_NAVIGATION_CONFIG.find((s) => s.key === 'reports-analytics');

    const pmSections = SIDEBAR_NAVIGATION_CONFIG.filter(
      (sec) => sec.key === 'client-management' || sec.key === 'project-operations',
    ).map((sec) => {
      if (sec.key === 'project-operations' && hasPerfView && perfItem) {
        return {
          ...sec,
          children: [...(sec.children || []), perfItem],
        };
      }
      return sec;
    });
    if (hasReportsView && reportsSec) {
      pmSections.push(reportsSec);
    }
    return appendCompanySettingsIfPermitted(pmSections, userRole, rolePermissions);
  }

  if (roleNorm && ROLE_ALLOWED_KEYS[roleNorm]) {
    const allowed = new Set(ROLE_ALLOWED_KEYS[roleNorm]);
    const roleSections = SIDEBAR_NAVIGATION_CONFIG.map((sec) => {
      const filteredChildren = (sec.children || [])
        .map((child) => {
          if (child.children) {
            const nested = child.children.filter((n) => allowed.has(n.key));
            return nested.length > 0 ? { ...child, children: nested } : null;
          }
          return allowed.has(child.key) ? child : null;
        })
        .filter(Boolean) as NavItemConfig[];
      return filteredChildren.length > 0 ? { ...sec, children: filteredChildren } : null;
    }).filter(Boolean) as NavSectionConfig[];
    return appendCompanySettingsIfPermitted(roleSections, userRole, rolePermissions);
  }

  // Read business type from storage or selected company
  let activeBusinessType = 'Complete';
  try {
    const stored = localStorage.getItem('universal_erp_selected_business_type');
    if (stored) {
      activeBusinessType = stored;
    } else {
      const compId = localStorage.getItem('universal_erp_company_id_v2');
      const compsStr = localStorage.getItem('universal_erp_companies_v2');
      if (compsStr) {
        const comps = JSON.parse(compsStr);
        const comp = comps.find((c: any) => c.id === compId) || comps[0];
        const bType = (comp?.businessType || '').toLowerCase();
        if (bType.includes('retail')) activeBusinessType = 'Retail';
        else if (bType.includes('wholesale')) activeBusinessType = 'Wholesale';
        else if (bType.includes('manufacturing')) activeBusinessType = 'Manufacturing';
        else if (bType.includes('it')) activeBusinessType = 'IT Sales';
      }
    }
  } catch {
    // fallback
  }

  // Read GST dynamic module toggles from storage
  let isEInvoiceOn = false;
  let isEWayBillOn = true;
  try {
    const einv = localStorage.getItem('erp_gst_einvoice_applicable');
    if (einv !== null) isEInvoiceOn = JSON.parse(einv);

    const eway = localStorage.getItem('erp_gst_eway_applicable');
    if (eway !== null) {
      isEWayBillOn = JSON.parse(eway);
    } else {
      isEWayBillOn = !activeBusinessType.toLowerCase().includes('retail');
    }
  } catch {
    // fallback
  }

  const applyBusinessAndGstFilters = (sections: NavSectionConfig[]): NavSectionConfig[] => {
    const bTypeLower = activeBusinessType.toLowerCase();

    return sections
      .filter((sec) => {
        // Manufacturing section is permanently removed per user request
        if (sec.key === 'manufacturing-management') {
          return false;
        }

        return true;
      })
      .map((sec) => {
        if (!sec.children) return sec;

        // Dynamic child filtering per business type:
        let filteredChildren = sec.children;

        if (sec.key === 'sales-management') {
          if (bTypeLower.includes('wholesale')) {
            // Wholesale prioritizes quotations, bulk orders, invoices, receipts; hide POS
            filteredChildren = filteredChildren.filter((ch) => ch.key !== 'sales-pos');
          }
        }

        if (sec.key === 'gst-compliance') {
          filteredChildren = filteredChildren.filter((ch) => {
            if (ch.key === 'gst-einvoice' && !isEInvoiceOn) return false;
            if (ch.key === 'gst-ewaybill' && !isEWayBillOn) return false;
            return true;
          });
        }

        return { ...sec, children: filteredChildren };
      })
      .filter((sec) => !sec.children || sec.children.length > 0);
  };

  // Super Admins or Admins have access to permitted modules
  if (!userRole || isSuperAdminRole(userRole) || userRole === 'Admin') {
    return applyBusinessAndGstFilters(SIDEBAR_NAVIGATION_CONFIG);
  }

  // Filter based on assigned permission keys if available
  if (userPermissions && userPermissions.length > 0) {
    const roleFiltered = SIDEBAR_NAVIGATION_CONFIG.filter((section) => {
      if (section.permissionKey && !userPermissions.includes(section.permissionKey)) {
        return false;
      }
      return true;
    }).map((section) => {
      if (!section.children) return section;
      const validChildren = section.children.filter((item) => {
        return !item.permissionKey || userPermissions.includes(item.permissionKey);
      });
      return { ...section, children: validChildren };
    }).filter((section) => !section.children || section.children.length > 0);

    return applyBusinessAndGstFilters(roleFiltered);
  }

  return applyBusinessAndGstFilters(SIDEBAR_NAVIGATION_CONFIG);
}

export interface SearchableNavItem {
  key: string;
  label: string;
  path: string;
  parentModule: string;
}

const ROUTE_IN_PAGE_TABS: Record<string, Array<{ key: string; label: string }>> = {
  '/app/finance/reports': [
    { key: 'revenue', label: 'Revenue Analysis' },
    { key: 'pnl', label: 'Profit & Loss' },
    { key: 'receivables', label: 'Accounts Receivable' },
    { key: 'cashflow', label: 'Cash Flow' },
    { key: 'gst', label: 'GST & Tax Summary' },
    { key: 'expenses-payables-payroll', label: 'Expenses, Payables & Payroll' },
    { key: 'directory', label: 'All Reports' },
  ],
};

export function isSuperAdminRole(role?: string | null): boolean {
  return (
    String(role || '')
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '_') === 'SUPER_ADMIN'
  );
}

function stripUsersForNonSuperAdmin(
  sections: NavSectionConfig[],
  userRole?: string,
): NavSectionConfig[] {
  if (isSuperAdminRole(userRole)) {
    return sections;
  }

  const NON_SUPER_ADMIN_RESTRICTED_SETTINGS = new Set([
    'set-users',
    'set-roles',
    'set-tax',
    'set-payment',
    'set-notifications',
    'set-audit',
    'set-branches',
  ]);

  const filterItems = (items: NavItemConfig[]): NavItemConfig[] =>
    items
      .filter((item) => !NON_SUPER_ADMIN_RESTRICTED_SETTINGS.has(item.key))
      .map((item) =>
        item.children
          ? { ...item, children: filterItems(item.children) }
          : item,
      )
      .filter((item) => !item.children || item.children.length > 0);

  return sections
    .map((sec) =>
      sec.children ? { ...sec, children: filterItems(sec.children) } : sec,
    )
    .filter((sec) => !sec.children || sec.children.length > 0);
}

export function getAuthorizedNavigation(
  userRole?: string,
  allowedModules?: string[],
  rolePermissions?: RoleModulePermission[],
): NavSectionConfig[] {
  const groups = stripUsersForNonSuperAdmin(
    getFilteredNavigation(userRole, undefined, rolePermissions),
    userRole,
  );
  const roleUpper = String(userRole || '').trim().toUpperCase().replace(/\s+/g, '_');
  if (
    !allowedModules ||
    allowedModules.length === 0 ||
    isSuperAdminRole(userRole) ||
    roleUpper === 'ADMIN' ||
    roleUpper === 'HR_MANAGER' ||
    roleUpper === 'HR'
  ) {
    return groups;
  }

  const segmentModuleMap: Record<string, string[]> = {
    sales: ['sales', 'crm', 'enquiry', 'quotation', 'orders'],
    products: ['products'],
    inventory: ['inventory', 'stock'],
    purchases: ['purchase', 'suppliers'],
    finance: ['finance', 'sales-finance', 'payments'],
    hr: ['hr', 'employees', 'attendance', 'leave', 'payroll', 'performance'],
    customers: ['customers'],
    reports: ['reports'],
    settings: ['settings'],
  };

  const isItemAllowed = (item: { route?: string; path?: string }): boolean => {
    const targetPath = item.route || item.path;
    if (!targetPath) return true;
    const seg = String(targetPath).split('/')[2] || '';
    if (!seg || seg === 'dashboard') return true;
    const required = segmentModuleMap[seg];
    if (!required) return true;
    return required.some((m) => allowedModules.includes(m));
  };

  const groupsWithSettings =
    allowedModules.includes('settings') && !groups.some((g) => g.key === 'settings')
      ? [...groups, ...SIDEBAR_NAVIGATION_CONFIG.filter((sec) => sec.key === 'settings')]
      : groups;

  return groupsWithSettings
    .map((g) => {
      if (!g.children) return g;
      const filteredChildren = g.children.filter(isItemAllowed);
      return { ...g, children: filteredChildren };
    })
    .filter((g) => (g.children ? g.children.length > 0 : isItemAllowed(g)));
}

export function getAuthorizedSearchItems(
  userRole?: string,
  allowedModules?: string[],
  rolePermissions?: RoleModulePermission[],
): SearchableNavItem[] {
  const sections = getAuthorizedNavigation(userRole, allowedModules, rolePermissions);
  const list: SearchableNavItem[] = [];

  const pushRouteWithTabs = (
    key: string,
    label: string,
    route: string,
    parentModule: string,
  ) => {
    list.push({ key, label, path: route, parentModule });
    const tabs = ROUTE_IN_PAGE_TABS[route];
    if (tabs) {
      tabs.forEach((tab) => {
        list.push({
          key: `${key}::${tab.key}`,
          label: tab.label,
          path: `${route}?tab=${encodeURIComponent(tab.key)}`,
          parentModule: `${parentModule} > ${label}`,
        });
      });
    }
  };

  const walkItems = (items: NavItemConfig[], parentLabel: string) => {
    items.forEach((item) => {
      if (item.route) {
        pushRouteWithTabs(item.key, item.label, item.route, parentLabel);
      }
      if (item.children && item.children.length > 0) {
        walkItems(item.children, `${parentLabel} > ${item.label}`);
      }
    });
  };

  sections.forEach((sec) => {
    if (sec.children && sec.children.length > 0) {
      walkItems(sec.children, sec.label);
    } else if (sec.route) {
      pushRouteWithTabs(sec.key, sec.label, sec.route, sec.label);
    }
  });

  return list;
}

export function canAccessRoute(
  routePath: string,
  userRole?: string,
  allowedModules?: string[],
  rolePermissions?: RoleModulePermission[],
): boolean {
  const items = getAuthorizedSearchItems(userRole, allowedModules, rolePermissions);
  const normalizedTarget = routePath.split('?')[0];
  return items.some((item) => item.path.split('?')[0] === normalizedTarget);
}
