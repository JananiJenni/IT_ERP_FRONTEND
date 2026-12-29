import React, { Suspense, lazy } from 'react';
import { Button, Result, Spin, Tabs } from 'antd';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { useAuth } from '../context/AuthContext';
import { canAccessRoute, isEmployeeLevel } from '../config/navigation';
import { LoginPage } from '../pages/auth/LoginPage';
const ResetPasswordPage = lazyNamed(() => import('../pages/auth/ResetPasswordPage'), 'ResetPasswordPage');

function lazyNamed<T extends Record<string, React.ComponentType<any>>, K extends keyof T>(
  loader: () => Promise<T>,
  exportName: K,
) {
  return lazy(() => loader().then((mod) => ({ default: mod[exportName] })));
}

// HR & Employee Management Pages
const EmployeeManagementPage = lazyNamed(() => import('../pages/hr/EmployeeManagementPage'), 'EmployeeManagementPage');
const AddEmployeePage = lazyNamed(() => import('../pages/hr/AddEmployeePage'), 'AddEmployeePage');
const AttendanceManagementPage = lazyNamed(() => import('../pages/hr/AttendanceManagementPage'), 'AttendanceManagementPage');
const PayrollManagementPage = lazyNamed(() => import('../pages/hr/PayrollManagementPage'), 'PayrollManagementPage');
const HrRecruitmentPage = lazyNamed(() => import('../pages/hr/HrRecruitmentPage'), 'HrRecruitmentPage');
const ExpenseManagementPage = lazyNamed(() => import('../pages/hr/ExpenseManagementPage'), 'ExpenseManagementPage');
const PerformanceManagementPage = lazyNamed(() => import('../pages/hr/PerformanceManagementPage'), 'PerformanceManagementPage');
const EmployeeExitManagementPage = lazyNamed(() => import('../pages/hr/EmployeeExitManagementPage'), 'EmployeeExitManagementPage');
const TaskManagementPage = lazyNamed(() => import('../pages/hr/TaskManagementPage'), 'TaskManagementPage');
const LeaveManagementPage = lazyNamed(() => import('../pages/hr/LeaveManagementPage'), 'LeaveManagementPage');
const DepartmentsPage = lazyNamed(() => import('../pages/hr/DepartmentsPage'), 'DepartmentsPage');
const DesignationsPage = lazyNamed(() => import('../pages/hr/DesignationsPage'), 'DesignationsPage');
const ExitManagementPage = lazyNamed(() => import('../pages/hr/ExitManagementPage'), 'ExitManagementPage');
const EmployeePayslipsPage = lazyNamed(() => import('../pages/hr/EmployeePayslipsPage'), 'EmployeePayslipsPage');
const PayslipManagementPage = lazyNamed(() => import('../pages/hr/PayslipManagementPage'), 'PayslipManagementPage');
const PfManagementPage = lazyNamed(() => import('../pages/hr/PfManagementPage'), 'PfManagementPage');
const HrDashboardPage = lazyNamed(() => import('../pages/hr/HrDashboardPage'), 'HrDashboardPage');
const HrNotificationsPage = lazyNamed(() => import('../pages/hr/HrNotificationsPage'), 'HrNotificationsPage');

// Client Management Pages
const ClientDashboardPage = lazyNamed(() => import('../pages/clients/ClientDashboardPage'), 'ClientDashboardPage');
const ClientsMasterPage = lazyNamed(() => import('../pages/clients/ClientsMasterPage'), 'ClientsMasterPage');
const ClientProjectsPage = lazyNamed(() => import('../pages/clients/ClientProjectsPage'), 'ClientProjectsPage');
const ProjectTrackingPage = lazyNamed(() => import('../pages/clients/ProjectTrackingPage'), 'ProjectTrackingPage');
const ClientPaymentsPage = lazyNamed(() => import('../pages/clients/ClientPaymentsPage'), 'ClientPaymentsPage');
const ClientInvoicesPage = lazyNamed(() => import('../pages/clients/ClientInvoicesPage'), 'ClientInvoicesPage');
const FinancialReportsPage = lazyNamed(() => import('../pages/finance/FinancialReportsPage'), 'FinancialReportsPage');
const AccountsReceivablePage = lazyNamed(() => import('../pages/finance/AccountsReceivablePage'), 'AccountsReceivablePage');
const ClientLifecycleHubPage = lazyNamed(() => import('../pages/clients/ClientLifecycleHubPage'), 'ClientLifecycleHubPage');

// Project & Operations Pages
const ProjectMilestonesPage = lazyNamed(() => import('../pages/projects/ProjectMilestonesPage'), 'ProjectMilestonesPage');
const ResourceAllocationPage = lazyNamed(() => import('../pages/projects/ResourceAllocationPage'), 'ResourceAllocationPage');
const TaskResourceManagementPage = lazyNamed(() => import('../pages/projects/TaskResourceManagementPage'), 'TaskResourceManagementPage');
const CalendarPage = lazyNamed(() => import('../pages/calendar/CalendarPage'), 'CalendarPage');
const OverallDashboardPage = lazyNamed(() => import('../pages/dashboard/OverallDashboardPage'), 'OverallDashboardPage');
const SuperAdminDashboardPage = lazyNamed(() => import('../pages/dashboard/SuperAdminDashboardPage'), 'SuperAdminDashboardPage');
const ReportsAnalyticsPage = lazyNamed(() => import('../pages/reports/ReportsAnalyticsPage'), 'ReportsAnalyticsPage');
const ItModuleWorkspacePage = lazyNamed(() => import('../pages/operations/ItModuleWorkspacePage'), 'ItModuleWorkspacePage');
const AssetManagementPage = lazyNamed(() => import('../pages/assets/AssetManagementPage'), 'AssetManagementPage');
const SettingsPage = lazyNamed(() => import('../pages/settings/SettingsPage'), 'SettingsPage');
const RolesPermissionsPage = lazyNamed(() => import('../pages/settings/RolesPermissionsPage'), 'RolesPermissionsPage');
const EmployeePortalPage = lazyNamed(() => import('../pages/employee/EmployeePortalPage'), 'EmployeePortalPage');
const EmployeeSalaryFinancePage = lazyNamed(() => import('../pages/employee/EmployeeSalaryFinancePage'), 'EmployeeSalaryFinancePage');
const EmployeeLeavePage = lazyNamed(() => import('../pages/employee/EmployeeLeavePage'), 'EmployeeLeavePage');
const EmployeeProjectsTasksPage = lazyNamed(() => import('../pages/employee/EmployeeProjectsTasksPage'), 'EmployeeProjectsTasksPage');
const ProjectOperationsHubPage = lazyNamed(() => import('../pages/projects/ProjectOperationsHubPage'), 'ProjectOperationsHubPage');
const ProjectCreationAutomationPage = lazyNamed(() => import('../pages/projects/ProjectCreationAutomationPage'), 'ProjectCreationAutomationPage');
const ProjectDashboardPage = lazyNamed(() => import('../pages/projects/ProjectDashboardPage'), 'ProjectDashboardPage');
const CreateTaskPage = lazyNamed(() => import('../pages/projects/CreateTaskPage'), 'CreateTaskPage');

const EMPLOYEE_ALLOWED_PREFIXES = [
  '/app/employee',
  '/app/hr/attendance',
  '/app/hr/employee-attendance',
  '/app/hr/leaves',
  '/app/hr/performance',
  '/app/hr/tasks',
];

const EmployeeRouteGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const location = useLocation();
  let effectiveRole = user?.role || '';
  try {
    const r = localStorage.getItem('erp_it_active_role');
    if (r) effectiveRole = r;
  } catch {}
  if (isEmployeeLevel(effectiveRole)) {
    const isAllowed =
      EMPLOYEE_ALLOWED_PREFIXES.some((prefix) => location.pathname.startsWith(prefix)) ||
      location.pathname.startsWith('/app/finance/reports');
    if (!isAllowed) {
      return <Navigate to="/app/employee/dashboard" replace />;
    }
  }
  return <>{children}</>;
};

const LeaveRouteView: React.FC = () => {
  const { user } = useAuth();
  let effectiveRole = user?.role || '';
  try {
    const r = localStorage.getItem('erp_it_active_role');
    if (r) effectiveRole = r;
  } catch {}
  return isEmployeeLevel(effectiveRole) ? <EmployeeLeavePage /> : <LeaveManagementPage />;
};

const TaskRouteView: React.FC = () => {
  const { user } = useAuth();
  let effectiveRole = user?.role || '';
  try {
    const r = localStorage.getItem('erp_it_active_role');
    if (r) effectiveRole = r;
  } catch {}
  return <TaskResourceManagementPage />;
};

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, authLoading } = useAuth();
  if (authLoading) return null;
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const RoutePermissionGuard: React.FC<{
  routePath: string;
  children: React.ReactNode;
}> = ({ routePath, children }) => {
  const { user, allowedModules, rolePermissions } = useAuth() as any;
  const navigate = useNavigate();
  const allowed = canAccessRoute(routePath, user?.role, allowedModules, rolePermissions);
  if (!allowed) {
    return (
      <Result
        status="403"
        title="Access Denied"
        subTitle="You do not have permission to access this page."
        extra={
          <Button type="primary" onClick={() => navigate('/app/dashboard')}>
            Back to Dashboard
          </Button>
        }
      />
    );
  }
  return <>{children}</>;
};

const RoleDashboardRoute: React.FC = () => {
  return <OverallDashboardPage />;
};

export const AppRoutes: React.FC = () => {
  return (
    <Suspense
      fallback={
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <Spin size="large" />
        </div>
      }
    >
      <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/super-admin/dashboard" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
        <Route index element={<OverallDashboardPage />} />
      </Route>
      <Route path="/" element={<Navigate to="/app/dashboard" replace />} />
      <Route path="/app" element={<ProtectedRoute><EmployeeRouteGuard><MainLayout /></EmployeeRouteGuard></ProtectedRoute>}>
        <Route index element={<Navigate to="/app/dashboard" replace />} />
        <Route path="dashboard" element={<RoleDashboardRoute />} />
        <Route path="hr">
          <Route index element={<HrDashboardPage />} />
          <Route path="employees" element={<EmployeeManagementPage />} />
          <Route path="employees/add" element={<AddEmployeePage />} />
          <Route path="attendance" element={<AttendanceManagementPage />} />
          <Route path="employee-attendance" element={<AttendanceManagementPage />} />
          <Route path="payroll" element={<PayrollManagementPage />} />
          <Route path="recruitment" element={<HrRecruitmentPage />} />
          <Route path="expenses" element={<ExpenseManagementPage />} />
          <Route
            path="performance"
            element={
              <RoutePermissionGuard routePath="/app/hr/performance">
                <PerformanceManagementPage />
              </RoutePermissionGuard>
            }
          />
          <Route path="exit-management" element={<EmployeeExitManagementPage />} />
          <Route path="tasks" element={<TaskRouteView />} />
          <Route path="leaves" element={<LeaveRouteView />} />
          <Route path="notifications" element={<HrNotificationsPage />} />
          <Route path="departments" element={<DepartmentsPage />} />
          <Route path="designations" element={<DesignationsPage />} />
          <Route path="exit" element={<ExitManagementPage />} />
          <Route path="payslips" element={<PayslipManagementPage />} />
          <Route path="employee-payslips" element={<EmployeePayslipsPage />} />
          <Route path="pf" element={<PfManagementPage />} />
        </Route>
        <Route path="clients">
          <Route index element={<ClientDashboardPage />} />
          <Route path="master" element={<ClientsMasterPage />} />
          <Route path="enquiries" element={<ClientLifecycleHubPage section="enquiries" />} />
          <Route path="followups" element={<ClientLifecycleHubPage section="followups" />} />
          <Route path="projects" element={<ClientProjectsPage />} />
          <Route path="tracking" element={<ProjectTrackingPage />} />
          <Route path="payments" element={<ClientPaymentsPage />} />
          <Route path="invoices" element={<ClientInvoicesPage />} />
          <Route path="archived" element={<ClientLifecycleHubPage section="archived" />} />
          <Route path="reports" element={<ClientLifecycleHubPage section="reports" />} />
          <Route path="contracts" element={<ItModuleWorkspacePage moduleKey="contracts" />} />
          <Route path="communication" element={<ItModuleWorkspacePage moduleKey="communication" />} />
          <Route path="documents" element={<ItModuleWorkspacePage moduleKey="client-documents" />} />
          <Route path="tracking" element={<ProjectTrackingPage />} />
          <Route path="payments" element={<ClientPaymentsPage />} />
        </Route>
        <Route path="projects">
          <Route index element={<ProjectDashboardPage />} />
          <Route path="operations" element={<ProjectOperationsHubPage />} />
          <Route path="create" element={<ProjectCreationAutomationPage />} />
          <Route path="tasks/create" element={<CreateTaskPage />} />
          <Route path="tracking" element={<ProjectTrackingPage />} />
          <Route path="milestones" element={<ProjectMilestonesPage />} />
          <Route path="timesheets" element={<ItModuleWorkspacePage moduleKey="timesheets" />} />
          <Route path="resources" element={<ResourceAllocationPage />} />
          <Route path="documents" element={<ItModuleWorkspacePage moduleKey="project-documents" />} />
        </Route>
        <Route path="finance/invoicing" element={<ClientInvoicesPage />} />
        <Route path="finance/receivables" element={<AccountsReceivablePage />} />
        <Route path="finance/expenses" element={<ExpenseManagementPage />} />
        <Route path="finance/outstanding" element={<ItModuleWorkspacePage moduleKey="outstanding" />} />
        <Route
          path="finance/reports"
          element={
            <RoutePermissionGuard routePath="/app/finance/reports">
              <FinancialReportsPage />
            </RoutePermissionGuard>
          }
        />
        <Route path="assets">
          <Route
            index
            element={
              <RoutePermissionGuard routePath="/app/assets/hardware">
                <AssetManagementPage section="hardware-assets" />
              </RoutePermissionGuard>
            }
          />
          <Route
            path="hardware"
            element={
              <RoutePermissionGuard routePath="/app/assets/hardware">
                <AssetManagementPage section="hardware-assets" />
              </RoutePermissionGuard>
            }
          />
          <Route
            path="software"
            element={
              <RoutePermissionGuard routePath="/app/assets/software">
                <AssetManagementPage section="software-licenses" />
              </RoutePermissionGuard>
            }
          />
          <Route
            path="assignment"
            element={
              <RoutePermissionGuard routePath="/app/assets/assignment">
                <AssetManagementPage section="asset-assignment" />
              </RoutePermissionGuard>
            }
          />
          <Route
            path="maintenance"
            element={
              <RoutePermissionGuard routePath="/app/assets/maintenance">
                <AssetManagementPage section="asset-maintenance" />
              </RoutePermissionGuard>
            }
          />
        </Route>
        <Route
          path="reports"
          element={
            <RoutePermissionGuard routePath="/app/reports">
              <ReportsAnalyticsPage />
            </RoutePermissionGuard>
          }
        />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="calendar/meetings" element={<CalendarPage />} />
        <Route path="calendar/celebrations" element={<CalendarPage />} />
        <Route path="employee">
          <Route index element={<Navigate to="/app/employee/dashboard" replace />} />
          <Route path="dashboard" element={<EmployeePortalPage section="dashboard" />} />
          <Route path="profile" element={<EmployeePortalPage section="profile" />} />
          <Route path="salary-finance" element={<EmployeeSalaryFinancePage />} />
          <Route path="projects-tasks" element={<EmployeeProjectsTasksPage />} />
          <Route path="projects" element={<EmployeePortalPage section="projects" />} />
          <Route path="assets" element={<EmployeePortalPage section="assets" />} />
          <Route path="documents" element={<EmployeePortalPage section="documents" />} />
          <Route path="notifications" element={<EmployeePortalPage section="notifications" />} />
          <Route path="support" element={<EmployeePortalPage section="support" />} />
        </Route>
        <Route path="settings">
          <Route
            index
            element={
              <RoutePermissionGuard routePath="/app/settings">
                <SettingsPage section="company" />
              </RoutePermissionGuard>
            }
          />
          <Route
            path="branches"
            element={
              <RoutePermissionGuard routePath="/app/settings/branches">
                <SettingsPage section="branches" />
              </RoutePermissionGuard>
            }
          />
          <Route
            path="users"
            element={
              <RoutePermissionGuard routePath="/app/settings/users">
                <SettingsPage section="users" />
              </RoutePermissionGuard>
            }
          />
          <Route
            path="roles"
            element={
              <RoutePermissionGuard routePath="/app/settings/roles">
                <RolesPermissionsPage />
              </RoutePermissionGuard>
            }
          />
          <Route
            path="tax"
            element={
              <RoutePermissionGuard routePath="/app/settings/tax">
                <SettingsPage section="tax" />
              </RoutePermissionGuard>
            }
          />
          <Route
            path="payments"
            element={
              <RoutePermissionGuard routePath="/app/settings/payments">
                <SettingsPage section="payments" />
              </RoutePermissionGuard>
            }
          />
          <Route
            path="notifications"
            element={
              <RoutePermissionGuard routePath="/app/settings/notifications">
                <SettingsPage section="notifications" />
              </RoutePermissionGuard>
            }
          />
          <Route
            path="audit-logs"
            element={
              <RoutePermissionGuard routePath="/app/settings/audit-logs">
                <SettingsPage section="audit-logs" />
              </RoutePermissionGuard>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/app/hr/employees" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/app/hr/employees" replace />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
