import type { MenuGroupConfig } from './menuConfig';

/**
 * Service ERP - Employee Portal Navigation
 * Strictly matching user requirements for Employee Portal:
 * 1. Dashboard
 * 2. My Calendar
 * 3. My Service Requests
 * 4. My Assigned Services
 * 5. Work Progress
 * 6. My Attendance
 * 7. My Service Reports
 * 8. My Salary
 * 9. Leave Management
 * 10. My Expenses
 * 11. Notifications
 * 12. My Profile
 */
export const SERVICE_EMPLOYEE_MENU_GROUPS: MenuGroupConfig[] = [
  {
    key: 'emp-dashboard',
    label: 'Dashboard',
    iconName: 'LayoutDashboard',
    path: '/app/dashboard',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
  },
  {
    key: 'emp-calendar',
    label: 'My Calendar',
    iconName: 'Calendar',
    path: '/app/calendar',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
  },
  {
    key: 'emp-service-requests',
    label: 'My Service Requests',
    iconName: 'FileText',
    path: '/app/services/employee/requests',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
  },
  {
    key: 'emp-assigned-services',
    label: 'My Assigned Services',
    iconName: 'Wrench',
    path: '/app/services/tasks',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
  },
  {
    key: 'emp-work-progress',
    label: 'Work Progress',
    iconName: 'Clock',
    path: '/app/services/employee/work-progress',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
  },
  {
    key: 'emp-attendance',
    label: 'My Attendance',
    iconName: 'CheckCircle',
    path: '/app/services/employee/my-attendance',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
  },
  {
    key: 'emp-service-reports',
    label: 'My Service Reports',
    iconName: 'FileSpreadsheet',
    path: '/app/services/employee/reports',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
  },
  {
    key: 'emp-salary',
    label: 'My Salary',
    iconName: 'Wallet',
    path: '/app/services/employee/my-salary',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
  },
  {
    key: 'emp-leave-management',
    label: 'Leave Management',
    iconName: 'CalendarCheck',
    path: '/app/services/employee/leaves',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
  },
  {
    key: 'emp-expenses',
    label: 'My Expenses',
    iconName: 'CreditCard',
    path: '/app/services/employee/expenses',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
  },
  {
    key: 'emp-notifications',
    label: 'Notifications',
    iconName: 'Bell',
    path: '/app/notifications',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
  },
  {
    key: 'emp-profile',
    label: 'My Profile',
    iconName: 'Users',
    path: '/app/profile',
    section: 'services',
    allowedPackages: ['SERVICE', 'COMPLETE'],
  },
];

