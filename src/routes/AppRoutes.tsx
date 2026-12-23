import { Tabs } from 'antd';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { useAuth } from '../context/AuthContext';
import { LoginPage } from '../pages/auth/LoginPage';

// HR & Employee Management Pages
import { EmployeeManagementPage } from '../pages/hr/EmployeeManagementPage';
import { AddEmployeePage } from '../pages/hr/AddEmployeePage';
import { AttendanceManagementPage } from '../pages/hr/AttendanceManagementPage';
import { PayrollManagementPage } from '../pages/hr/PayrollManagementPage';
import { HrRecruitmentPage } from '../pages/hr/HrRecruitmentPage';
import { ExpenseManagementPage } from '../pages/hr/ExpenseManagementPage';
import { PerformanceManagementPage } from '../pages/hr/PerformanceManagementPage';
import { EmployeeExitManagementPage } from '../pages/hr/EmployeeExitManagementPage';
import { TaskManagementPage } from '../pages/hr/TaskManagementPage';
import { LeaveManagementPage } from '../pages/hr/LeaveManagementPage';
import { DepartmentsPage } from '../pages/hr/DepartmentsPage';
import { DesignationsPage } from '../pages/hr/DesignationsPage';
import { ExitManagementPage } from '../pages/hr/ExitManagementPage';
import { EmployeePayslipsPage } from '../pages/hr/EmployeePayslipsPage';
import { PayslipManagementPage } from '../pages/hr/PayslipManagementPage';
import { PfManagementPage } from '../pages/hr/PfManagementPage';
import { HrDashboardPage } from '../pages/hr/HrDashboardPage';

// Client Management Pages
import { ClientDashboardPage } from '../pages/clients/ClientDashboardPage';
import { ClientsMasterPage } from '../pages/clients/ClientsMasterPage';
import { ClientProjectsPage } from '../pages/clients/ClientProjectsPage';
import { ProjectTrackingPage } from '../pages/clients/ProjectTrackingPage';
import { ClientPaymentsPage } from '../pages/clients/ClientPaymentsPage';
import { ClientInvoicesPage } from '../pages/clients/ClientInvoicesPage';
import { FinancialReportsPage } from '../pages/finance/FinancialReportsPage';
import { AccountsReceivablePage } from '../pages/finance/AccountsReceivablePage';
import { ClientLifecycleHubPage } from '../pages/clients/ClientLifecycleHubPage';

// Project & Operations Pages
import { ProjectMilestonesPage } from '../pages/projects/ProjectMilestonesPage';
import { ResourceAllocationPage } from '../pages/projects/ResourceAllocationPage';
import { TaskResourceManagementPage } from '../pages/projects/TaskResourceManagementPage';
import { CalendarPage } from '../pages/calendar/CalendarPage';
import { OverallDashboardPage } from '../pages/dashboard/OverallDashboardPage';
import { SuperAdminDashboardPage } from '../pages/dashboard/SuperAdminDashboardPage';
import { ReportsAnalyticsPage } from '../pages/reports/ReportsAnalyticsPage';
import { ItModuleWorkspacePage } from '../pages/operations/ItModuleWorkspacePage';
import { SettingsPage } from '../pages/settings/SettingsPage';
import { RolesPermissionsPage } from '../pages/settings/RolesPermissionsPage';
import { EmployeePortalPage } from '../pages/employee/EmployeePortalPage';
import { EmployeeSalaryFinancePage } from '../pages/employee/EmployeeSalaryFinancePage';
import { EmployeeLeavePage } from '../pages/employee/EmployeeLeavePage';
import { EmployeeProjectsTasksPage } from '../pages/employee/EmployeeProjectsTasksPage';
import { ProjectOperationsHubPage } from '../pages/projects/ProjectOperationsHubPage';
import { ProjectCreationAutomationPage } from '../pages/projects/ProjectCreationAutomationPage';
import { ProjectDashboardPage } from '../pages/projects/ProjectDashboardPage';
import { CreateTaskPage } from '../pages/projects/CreateTaskPage';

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
  if (effectiveRole.trim().toLowerCase() === 'employee') {
    const isAllowed = EMPLOYEE_ALLOWED_PREFIXES.some((prefix) => location.pathname.startsWith(prefix));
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
  return effectiveRole.trim().toLowerCase() === 'employee' ? <EmployeeLeavePage /> : <LeaveManagementPage />;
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

const RoleDashboardRoute: React.FC = () => {
  return <OverallDashboardPage />;
};

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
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
          <Route path="performance" element={<PerformanceManagementPage />} />
          <Route path="exit-management" element={<EmployeeExitManagementPage />} />
          <Route path="tasks" element={<TaskRouteView />} />
          <Route path="leaves" element={<LeaveRouteView />} />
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
          <Route path="invoices" element={<ClientLifecycleHubPage section="invoices" />} />
          <Route path="archived" element={<ClientLifecycleHubPage section="archived" />} />
          <Route path="reports" element={<ClientLifecycleHubPage section="reports" />} />
          <Route path="contracts" element={<ItModuleWorkspacePage moduleKey="contracts" />} />
          <Route path="communication" element={<ItModuleWorkspacePage moduleKey="communication" />} />
          <Route path="documents" element={<ItModuleWorkspacePage moduleKey="client-documents" />} />
          <Route path="tracking" element={<ProjectTrackingPage />} />
          <Route path="payments" element={<ClientPaymentsPage />} />
          <Route path="invoices" element={<ClientInvoicesPage />} />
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
        <Route path="finance/invoicing" element={<ClientPaymentsPage />} />
        <Route path="finance/receivables" element={<AccountsReceivablePage />} />
        <Route path="finance/expenses" element={<ExpenseManagementPage />} />
        <Route path="finance/outstanding" element={<ItModuleWorkspacePage moduleKey="outstanding" />} />
        <Route path="finance/reports" element={<FinancialReportsPage />} />
        <Route path="assets">
          <Route index element={<ItModuleWorkspacePage moduleKey="hardware-assets" />} />
          <Route path="hardware" element={<ItModuleWorkspacePage moduleKey="hardware-assets" />} />
          <Route path="software" element={<ItModuleWorkspacePage moduleKey="software-licenses" />} />
          <Route path="assignment" element={<ItModuleWorkspacePage moduleKey="asset-assignment" />} />
          <Route path="maintenance" element={<ItModuleWorkspacePage moduleKey="asset-maintenance" />} />
        </Route>
        <Route path="reports" element={<ReportsAnalyticsPage />} />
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
          <Route index element={<SettingsPage section="company" />} />
          <Route path="branches" element={<SettingsPage section="branches" />} />
          <Route path="users" element={<SettingsPage section="users" />} />
          <Route path="roles" element={<RolesPermissionsPage />} />
          <Route path="tax" element={<SettingsPage section="tax" />} />
          <Route path="payments" element={<SettingsPage section="payments" />} />
          <Route path="notifications" element={<SettingsPage section="notifications" />} />
          <Route path="audit-logs" element={<SettingsPage section="audit-logs" />} />
        </Route>
        <Route path="*" element={<Navigate to="/app/hr/employees" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/app/hr/employees" replace />} />
    </Routes>
  );
};

export default AppRoutes;
