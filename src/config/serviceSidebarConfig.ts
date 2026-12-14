import type { MenuGroupConfig } from './menuConfig';

/**
 * PURE DEDICATED SERVICE ERP SIDEBAR CONFIGURATION
 * Contains ONLY Service modules and general utilities (Dashboard, Calendar, Settings).
 * Completely free of Sales / Trading modules.
 */
export const SERVICE_SIDEBAR_MENU_GROUPS: MenuGroupConfig[] = [
  // 1. Dashboard
  {
    key: 'service-dashboard',
    label: 'Dashboard',
    iconName: 'LayoutDashboard',
    path: '/app/services/dashboard',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
  },

  // 2. Company Calendar
  {
    key: 'service-calendar',
    label: 'Company Calendar',
    iconName: 'Calendar',
    path: '/app/calendar',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
  },

  // 3. Customer Management
  {
    key: 'service-customer-mgmt',
    label: 'Customer Management',
    iconName: 'Users',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
    children: [
      { key: 'cust-all', label: 'All Customers', path: '/app/customers', iconName: 'Users' },
      { key: 'cust-contacts', label: 'Customer Contacts', path: '/app/customers/contacts', iconName: 'Contact2' },
      { key: 'cust-groups', label: 'Customer Groups', path: '/app/customers/groups', iconName: 'Building2' },
    ],
  },

  // 4. Service Requests & Intake Queue
  {
    key: 'service-requests-mgmt',
    label: 'Service Requests',
    iconName: 'FileText',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
    children: [
      { key: 'sr-intake', label: 'All Requests Queue', path: '/app/services/requests', iconName: 'FileText' },
      { key: 'sr-customer-requests', label: 'Customer Requests Portal', path: '/app/services/customer-request', iconName: 'MessageSquare' },
      { key: 'sr-enquiries', label: 'Service Enquiries', path: '/app/services/enquiries', iconName: 'HelpCircle' },
      { key: 'sr-complaints', label: 'Complaint Management', path: '/app/services/complaints', iconName: 'ShieldAlert' },
      { key: 'sr-tracking', label: 'Service Tracking', path: '/app/services/tracking', iconName: 'Clock' },
    ],
  },

  // 4. Service Management
  {
    key: 'service-management-core',
    label: 'Service Management',
    iconName: 'Wrench',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
    children: [
      { key: 'sm-dashboard', label: 'Operations Overview', path: '/app/services/operations-overview', iconName: 'LayoutDashboard' },
      { key: 'sm-tickets', label: 'Service Tickets', path: '/app/services/tickets', iconName: 'LifeBuoy' },
      { key: 'sm-quotations', label: 'Service Quotations', path: '/app/services/quotations', iconName: 'FileSpreadsheet' },
      { key: 'sm-orders', label: 'Service Orders', path: '/app/services/orders', iconName: 'ShoppingBag' },
      { key: 'sm-work-orders', label: 'Work Order Management', path: '/app/services/jobs', iconName: 'UserCheck' },
      { key: 'sm-scheduling', label: 'Service Scheduling', path: '/app/services/scheduling', iconName: 'Calendar' },
      { key: 'sm-technicians', label: 'Technician Management', path: '/app/services/technicians', iconName: 'HardHat' },
      { key: 'sm-warranty', label: 'Warranty Management', path: '/app/services/warranty', iconName: 'ShieldAlert' },
      { key: 'sm-amc', label: 'AMC & Contracts', path: '/app/services/amc', iconName: 'FileCheck' },
      { key: 'sm-spares', label: 'Spares & Parts Management', path: '/app/services/spares-parts', iconName: 'Cpu' },
      { key: 'sm-billing', label: 'Service Invoicing & Billing', path: '/app/services/billing', iconName: 'Receipt' },
      { key: 'sm-sla', label: 'SLA Management', path: '/app/services/sla-management', iconName: 'Shield' },
      { key: 'sm-feedback', label: 'Customer Feedback', path: '/app/services/feedback', iconName: 'ThumbsUp' },
    ],
  },

  // 4. Inventory Management
  {
    key: 'service-inventory-mgmt',
    label: 'Inventory Management',
    iconName: 'Boxes',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
    children: [
      { key: 'inv-dashboard', label: 'Inventory Dashboard', path: '/app/inventory/dashboard', iconName: 'LayoutDashboard' },
      { key: 'inv-spare-parts', label: 'Spare Parts Management', path: '/app/services/spare-parts', iconName: 'Cpu' },
      { key: 'inv-stock-in-out', label: 'Stock In / Stock Out', path: '/app/inventory/stock-in-out', iconName: 'Truck' },
      { key: 'inv-stock-adjustment', label: 'Stock Adjustment', path: '/app/inventory/stock-adjustments', iconName: 'SlidersHorizontal' },
      { key: 'inv-low-stock-alerts', label: 'Low Stock Alerts', path: '/app/inventory/low-stock-alerts', iconName: 'ShieldAlert' },
      { key: 'inv-supplier-mgmt', label: 'Supplier Management', path: '/app/inventory/suppliers', iconName: 'Building2' },
      { key: 'inv-purchase-orders', label: 'Purchase Orders', path: '/app/inventory/purchase-orders', iconName: 'ShoppingCart' },
      { key: 'inv-stock-history', label: 'Stock History', path: '/app/inventory/stock-history', iconName: 'History' },
      { key: 'inv-parts-usage', label: 'Service-wise Parts Usage', path: '/app/services/parts-consumption', iconName: 'Wrench' },
    ],
  },

  // 5. Service Finance
  {
    key: 'service-finance-mgmt',
    label: 'Service Finance',
    iconName: 'Building2',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
    children: [
      { key: 'fin-dashboard', label: 'Finance Dashboard', path: '/app/finance/dashboard', iconName: 'Building2' },
      { key: 'fin-income', label: 'Service Income', path: '/app/finance/income', iconName: 'IndianRupee' },
      { key: 'fin-expenses', label: 'Expenses', path: '/app/finance/expenses', iconName: 'Wallet' },
      { key: 'fin-customer-payments', label: 'Customer Payments', path: '/app/billing/payments-received', iconName: 'CreditCard' },
      { key: 'fin-pending-payments', label: 'Pending Payments', path: '/app/billing/outstanding-receivables', iconName: 'Clock' },
      { key: 'fin-payment-history', label: 'Payment History', path: '/app/billing/history', iconName: 'History' },
      { key: 'fin-profit-loss', label: 'Profit & Loss', path: '/app/finance/profit-loss', iconName: 'TrendingUp' },
    ],
  },

  // 6. GST Management
  {
    key: 'service-gst-mgmt',
    label: 'GST Management',
    iconName: 'Receipt',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
    children: [
      { key: 'gst-dashboard', label: 'GST Dashboard', path: '/app/finance/gst/dashboard', iconName: 'LayoutDashboard' },
      { key: 'gst-settings', label: 'GST Configuration', path: '/app/finance/gst/settings', iconName: 'Settings' },
      { key: 'gst-rates', label: 'GST Rates', path: '/app/finance/gst/rates', iconName: 'Percent' },
      { key: 'gst-invoices', label: 'GST Invoices', path: '/app/finance/gst/e-invoice', iconName: 'FileText' },
      { key: 'gst-itc', label: 'Input Tax Credit', path: '/app/finance/gst/itc', iconName: 'Wallet' },
      { key: 'gst-returns', label: 'GST Returns', path: '/app/finance/gst/reports', iconName: 'FileSpreadsheet' },
    ],
  },

  // 7. Reports & Analytics
  {
    key: 'service-reports-mgmt',
    label: 'Reports',
    iconName: 'BarChart3',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
    children: [
      { key: 'rep-service-income', label: 'Service Income Report', path: '/app/reports/service-income', iconName: 'IndianRupee' },
      { key: 'rep-expense', label: 'Expense Report', path: '/app/reports/expense', iconName: 'Wallet' },
      { key: 'rep-payment', label: 'Payment Report', path: '/app/reports/payment', iconName: 'CreditCard' },
      { key: 'rep-pending-payment', label: 'Pending Payment Report', path: '/app/reports/pending-payment', iconName: 'Clock' },
      { key: 'rep-profit-loss', label: 'Profit & Loss Report', path: '/app/reports/profit-loss', iconName: 'TrendingUp' },
      { key: 'rep-gst', label: 'GST Report', path: '/app/reports/gst', iconName: 'Receipt' },
    ],
  },

  // 17. Employee Management (HR Suite for Service Operations)
  {
    key: 'service-employee-mgmt',
    label: 'Employee Management',
    iconName: 'Users',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
    children: [
      { key: 'emp-all', label: 'All Employees', path: '/app/services/employee/all', iconName: 'Users' },
      { key: 'emp-add', label: 'Add Employee', path: '/app/services/employee/add', iconName: 'UserCheck' },
      { key: 'emp-departments', label: 'Departments', path: '/app/services/employee/departments', iconName: 'Building2' },
      { key: 'emp-designations', label: 'Designations', path: '/app/services/employee/designations', iconName: 'Briefcase' },
      { key: 'emp-payslips', label: 'Payslips', path: '/app/services/employee/payslips', iconName: 'CreditCard' },
      { key: 'emp-leave', label: 'Leave Management', path: '/app/services/employee/leave', iconName: 'Calendar' },
      { key: 'emp-pf', label: 'PF Management', path: '/app/services/employee/pf', iconName: 'FileText' },
      { key: 'emp-attendance', label: 'Attendance', path: '/app/services/employee/attendance', iconName: 'Clock' },
    ],
  },

  // 17. Settings
  {
    key: 'service-settings-mgmt',
    label: 'Settings',
    iconName: 'Settings',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
    children: [
      { key: 'set-company-profile', label: 'Company Profile', path: '/app/settings', iconName: 'Briefcase' },
      { key: 'set-branch-mgmt', label: 'Branch Management', path: '/app/settings/branches', iconName: 'Building2' },
      { key: 'set-user-mgmt', label: 'User Management', path: '/app/settings/users', iconName: 'Users' },
      { key: 'set-roles-perm', label: 'Roles & Permissions', path: '/app/settings/roles', iconName: 'ShieldCheck' },
      { key: 'set-tax-settings', label: 'Tax Settings', path: '/app/settings/tax', iconName: 'Receipt' },
      { key: 'set-notification-settings', label: 'Notification Settings', path: '/app/settings/notifications', iconName: 'Bell' },
      { key: 'set-integrations', label: 'Integrations', path: '/app/settings/integrations', iconName: 'Plug' },
      { key: 'set-import-export', label: 'Import / Export', path: '/app/settings/import-export', iconName: 'Database' },
      { key: 'set-audit-logs', label: 'Audit Logs', path: '/app/settings/audit-logs', iconName: 'History' },
      { key: 'set-system-settings', label: 'System Settings', path: '/app/settings/system', iconName: 'Settings' },
    ],
  },
];
