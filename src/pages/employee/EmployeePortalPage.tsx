import React, { useCallback, useEffect, useMemo, useState } from 'react';
import dayjs from 'dayjs';
import apiClient from '../../services/apiClient';
import { assetService } from '../../services/assetService';
import { taskService, type BackendTask } from '../../services/taskService';
import { eventService } from '../../services/eventService';
import {
  Alert,
  App as AntdApp,
  Avatar,
  Badge,
  Button,
  Card,
  Col,
  Descriptions,
  Empty,
  Form,
  Input,
  Modal,
  Progress,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import {
  Bell,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  FileText,
  HelpCircle,
  LogIn,
  LogOut,
  Mail,
  Plus,
  Receipt,
  Save,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { safeStorage } from '../../utils/safeStorage';
import '../reports/ReportsAnalyticsPage.css';

const { Title, Text } = Typography;

export type EmployeePortalSection =
  | 'dashboard'
  | 'profile'
  | 'projects'
  | 'team'
  | 'assets'
  | 'documents'
  | 'notifications'
  | 'support';

interface SupportTicket {
  id: string;
  subject: string;
  category: string;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Open' | 'In Progress' | 'Resolved';
  createdAt: string;
}

interface EmployeeNotification {
  id: string;
  title: string;
  detail: string;
  time: string;
  read: boolean;
}

export const EmployeePortalPage: React.FC<{ section: EmployeePortalSection }> = ({ section }) => {
  const { message } = AntdApp.useApp();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profileForm] = Form.useForm();
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (section !== 'profile') return;
    let active = true;
    apiClient
      .get('/employees/my-profile')
      .then((res: any) => {
        if (!active) return;
        const d = res?.data || {};
        const mapped = {
          ...d,
          fullName: d.fullName || d.name || user?.name || '',
          email: d.email || user?.email || '',
          designation: d.designation || d.designationName || d.jobRole || '',
          skills: Array.isArray(d.skills)
            ? d.skills.join(', ')
            : d.skills || (Array.isArray(d.technicalSkills) ? d.technicalSkills.join(', ') : d.technicalSkills || ''),
        };
        profileForm.setFieldsValue(mapped);
        setProfile(mapped);
      })
      .catch((err: any) => {
        if (!active) return;
        const fallback = {
          fullName: user?.name || '',
          email: user?.email || '',
        };
        profileForm.setFieldsValue(fallback);
        setProfile((prev) => ({ ...prev, ...fallback }));
        message.warning(err?.response?.data?.message || 'Employee record not linked');
      });
    return () => {
      active = false;
    };
  }, [section]);
  const [ticketForm] = Form.useForm();

  const [punchedInAt, setPunchedInAt] = useState<string | null>(() =>
    safeStorage.getItem<string | null>('emp_portal_punch_in_v1', '09:28 AM'),
  );
  const [punchedOutAt, setPunchedOutAt] = useState<string | null>(() =>
    safeStorage.getItem<string | null>('emp_portal_punch_out_v1', null),
  );

  const [profile, setProfile] = useState({
    fullName: user?.name || '',
    employeeCode: '',
    email: user?.email || '',
    phone: '',
    emergencyContact: '',
    department: '-',
    designation: '-',
    manager: '',
    location: '',
    address: '',
    skills: '',
  });

  const [tickets, setTickets] = useState<SupportTicket[]>(() =>
    safeStorage.getItem('emp_portal_tickets_v1', [
      { id: 'SUP-201', subject: 'VPN Certificate Renewal for Staging', category: 'IT Infra', priority: 'High', status: 'In Progress', createdAt: '2026-12-10' },
      { id: 'SUP-198', subject: 'Form 16 Investment Proof Clarification', category: 'HR & Payroll', priority: 'Low', status: 'Resolved', createdAt: '2026-12-03' },
    ]),
  );
  const [ticketModalOpen, setTicketModalOpen] = useState(false);

  const [notifications, setNotifications] = useState<EmployeeNotification[]>([]);

  useEffect(() => {
    let active = true;
    const loadNotifs = async () => {
      try {
        const res = await apiClient.get('/notifications');
        const list = Array.isArray(res?.data?.items)
          ? res.data.items
          : Array.isArray(res?.data)
            ? res.data
            : [];
        if (active) {
          setNotifications(
            list.map((n: any) => ({
              id: String(n.id),
              title: n.title || n.type || 'Notification',
              detail: n.message || n.body || n.description || '',
              time: n.createdAt
                ? new Date(n.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
                : n.time || '',
              read: Boolean(n.isRead ?? n.read),
            })),
          );
        }
      } catch {
        // Keep current list on transient error
      }
    };
    void loadNotifs();
    return () => {
      active = false;
    };
  }, [section]);

  const [dashboardData, setDashboardData] = useState<{
    employee: { name: string; employeeCode: string; jobRole: string; team: string; branch: string } | null;
    attendanceToday: { status: string; checkIn: string | null; checkOut: string | null; workMinutes: number | null; breakMinutes: number | null } | null;
    leaveSummary: { remainingDays: number | null; pendingRequests: number } | null;
    latestPayslip: { month: number; year: number; netSalary: number; status: string } | null;
    pendingClaimsCount: number;
    projectsCount: number;
  } | null>(null);
  const [myTasks, setMyTasks] = useState<BackendTask[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<Array<{ id: string; title: string; category: string; eventDate: string; startTime: string }>>([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  const loadDashboard = useCallback(async () => {
    setDashboardLoading(true);
    try {
      const [dashRes, tasksRes, eventsRes] = await Promise.all([
        apiClient.get('/employees/dashboard/summary').then((r) => r.data?.data ?? r.data).catch(() => null),
        taskService.getMyTasks().catch(() => []),
        eventService.getUpcomingEvents().catch(() => []),
      ]);
      if (dashRes) setDashboardData(dashRes);
      setMyTasks(Array.isArray(tasksRes) ? tasksRes : []);
      setUpcomingEvents(Array.isArray(eventsRes) ? eventsRes : []);
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  useEffect(() => {
    if (section === 'dashboard') {
      void loadDashboard();
    }
  }, [section, loadDashboard]);

  const assignedProjects = useMemo(() => [], []);

  const [assignedAssets, setAssignedAssets] = useState<
    Array<{
      key: string;
      id: string;
      name: string;
      serial: string;
      category: string;
      assetKind: 'Hardware' | 'Software';
      assignedOn: string;
      warranty: string;
      status: string;
    }>
  >([]);
  const [assetsLoading, setAssetsLoading] = useState(true);
  const [assetsError, setAssetsError] = useState<string | null>(null);

  const loadAssignedAssets = useCallback(async () => {
    setAssetsLoading(true);
    setAssetsError(null);
    try {
      const list = await assetService.getMyAssignments();
      setAssignedAssets(
        (list || []).map((a) => ({
          key: a.id,
          id: a.assetCode || a.code,
          name: a.assetTitle || a.title,
          serial: a.serialNumber || a.assetCode || '—',
          category: a.assetCategory || a.assetKind || a.category || '—',
          assetKind: a.assetKind || 'Hardware',
          assignedOn: a.date || '—',
          warranty: a.warrantyEndDate || a.dueDate || '—',
          status: a.status || 'Active',
        })),
      );
    } catch (err: any) {
      setAssignedAssets([]);
      setAssetsError(err?.message || 'Failed to load assigned assets');
    } finally {
      setAssetsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAssignedAssets();
  }, [loadAssignedAssets]);

  const myDocs = useMemo(
    () => [
      { id: 'DOC-1', name: 'Employment Offer Letter.pdf', category: 'HR Onboarding', uploadedOn: '2025-06-01', status: 'Verified' },
      { id: 'DOC-2', name: 'Mutual NDA & IP Agreement.pdf', category: 'Compliance', uploadedOn: '2025-06-01', status: 'Verified' },
      { id: 'DOC-3', name: 'FY 2025-26 Form 16.pdf', category: 'Tax & Payroll', uploadedOn: '2026-06-15', status: 'Available' },
    ],
    [],
  );

  const teamMembers = useMemo(
    () => [
      { name: 'Priya Nair', role: 'Lead Frontend Architect (Manager)', dept: 'Web & Cloud', email: 'priya@techerp.in', status: 'Online' },
      { name: 'Arun Kumar', role: 'Principal Backend Engineer', dept: 'Platform Engineering', email: 'arun@techerp.in', status: 'In Meeting' },
      { name: 'Karthik Rajan', role: 'Senior ML Engineer', dept: 'Data & AI', email: 'karthik@techerp.in', status: 'Online' },
      { name: 'Vikram Seth', role: 'DevOps & SRE Lead', dept: 'Platform Engineering', email: 'vikram@techerp.in', status: 'Online' },
    ],
    [],
  );

  const handlePunchIn = () => {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setPunchedInAt(now);
    setPunchedOutAt(null);
    safeStorage.setItem('emp_portal_punch_in_v1', now);
    safeStorage.setItem('emp_portal_punch_out_v1', null);
    message.success(`Punched in at ${now}`);
  };

  const handlePunchOut = () => {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setPunchedOutAt(now);
    safeStorage.setItem('emp_portal_punch_out_v1', now);
    message.success(`Punched out at ${now}`);
  };

  const handleCreateTicket = async () => {
    const vals = await ticketForm.validateFields();
    const next: SupportTicket = {
      id: `SUP-${Math.floor(300 + Math.random() * 600)}`,
      ...vals,
      status: 'Open',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const updated = [next, ...tickets];
    setTickets(updated);
    safeStorage.setItem('emp_portal_tickets_v1', updated);
    setTicketModalOpen(false);
    ticketForm.resetFields();
    message.success('Support ticket submitted');
  };

  const empHeader = dashboardData?.employee;
  const headerMap: Record<EmployeePortalSection, { eyebrow: string; title: string; subtitle: string }> = {
    dashboard: {
      eyebrow: 'EMPLOYEE PORTAL / OVERVIEW',
      title: `Welcome back, ${empHeader?.name || user?.name || 'Employee'}`,
      subtitle: empHeader
        ? `${empHeader.jobRole} · ${empHeader.team} · ${empHeader.branch}`
        : '—',
    },
    profile: { eyebrow: 'EMPLOYEE SELF-SERVICE', title: 'My Profile', subtitle: 'View and update your personal contact details, emergency contact, and technical skills.' },
    projects: { eyebrow: 'EMPLOYEE PORTAL / WORK', title: 'My Projects', subtitle: 'Active IT delivery engagements and project milestones assigned to you.' },
    team: { eyebrow: 'EMPLOYEE PORTAL / COLLABORATION', title: 'Team & Collaboration', subtitle: 'Connect with your engineering pod, reporting manager, and cross-functional leads.' },
    assets: { eyebrow: 'EMPLOYEE PORTAL / ASSETS', title: 'My Assigned Assets', subtitle: 'Company hardware devices and software licenses allocated to your account.' },
    documents: { eyebrow: 'EMPLOYEE PORTAL / DOCUMENTS', title: 'My Documents', subtitle: 'Employment letters, compliance NDAs, and annual tax documents.' },
    notifications: { eyebrow: 'EMPLOYEE PORTAL / ALERTS', title: 'My Notifications', subtitle: 'Stay updated on sprint meetings, leave approvals, and payroll releases.' },
    support: { eyebrow: 'EMPLOYEE PORTAL / HELP DESK', title: 'Help & Support', subtitle: 'Raise IT infrastructure, access, or HR support requests and track resolution.' },
  };

  const meta = headerMap[section];

  return (
    <div className="reports-module">
      <div className="reports-hero">
        <div>
          <div className="reports-hero__eyebrow">{meta.eyebrow}</div>
          <Title level={2} className="reports-hero__title">{meta.title}</Title>
          <div className="reports-hero__subtitle">{meta.subtitle}</div>
        </div>
        <Space wrap className="reports-hero__actions">
          {section === 'support' && (
            <Button type="primary" icon={<Plus size={15} />} onClick={() => setTicketModalOpen(true)}>
              New Support Ticket
            </Button>
          )}
        </Space>
      </div>

      {section === 'dashboard' && (() => {
        const att = dashboardData?.attendanceToday;
        const workMins = att?.workMinutes ?? null;
        const workFormatted =
          workMins !== null ? `${Math.floor(workMins / 60)}h ${workMins % 60}m` : '—';
        const breakFormatted =
          att?.breakMinutes !== null && att?.breakMinutes !== undefined
            ? `Break: ${att.breakMinutes}m`
            : 'No attendance today';

        const leave = dashboardData?.leaveSummary;
        const leaveBalanceText =
          leave && leave.remainingDays !== null ? `${leave.remainingDays} Days` : '—';
        const pendingLeaves = leave?.pendingRequests ?? 0;

        const payslip = dashboardData?.latestPayslip;
        const payslipMonthLabel = payslip
          ? ` (${dayjs(new Date(payslip.year, payslip.month - 1, 1)).format('MMM')})`
          : '';
        const pendingClaims = dashboardData?.pendingClaimsCount ?? 0;

        const activeTasksCount = myTasks.filter(
          (t) => !['done', 'completed'].includes((t.status || '').trim().toLowerCase()),
        ).length;
        const projectsCount = dashboardData?.projectsCount ?? 0;

        return (
        <Space orientation="vertical" size="large" style={{ width: '100%' }}>
          <Row gutter={[14, 14]}>
            <Col xs={24} sm={12} lg={6}>
              <Card variant='borderless' className="reports-kpi-card" loading={dashboardLoading}>
                <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                  <div>
                    <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Working Hours Today</Text>
                    <Title level={3} style={{ margin: '4px 0 0', color: '#0b1b3f' }}>{workFormatted}</Title>
                    <Text type="secondary" style={{ fontSize: 12 }}>{breakFormatted}</Text>
                  </div>
                  <div className="reports-kpi-card__icon" style={{ color: '#2f5bea' }}><Clock size={18} /></div>
                </Space>
              </Card>
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <Card variant='borderless' className="reports-kpi-card" loading={dashboardLoading} onClick={() => navigate('/app/hr/leaves')} style={{ cursor: 'pointer' }}>
                <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                  <div>
                    <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Leave Balance</Text>
                    <Title level={3} style={{ margin: '4px 0 0', color: '#16a34a' }}>{leaveBalanceText}</Title>
                    <Text type="secondary" style={{ fontSize: 12 }}>{pendingLeaves} pending {pendingLeaves === 1 ? 'request' : 'requests'}</Text>
                  </div>
                  <div className="reports-kpi-card__icon" style={{ color: '#16a34a' }}><Calendar size={18} /></div>
                </Space>
              </Card>
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <Card variant='borderless' className="reports-kpi-card" loading={dashboardLoading} onClick={() => navigate('/app/hr/employee-payslips')} style={{ cursor: 'pointer' }}>
                <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                  <div>
                    <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Latest Payslip{payslipMonthLabel}</Text>
                    <Title level={3} style={{ margin: '4px 0 0', color: '#0b1b3f' }}>
                      {payslip ? `₹${payslip.netSalary.toLocaleString('en-IN')}` : 'No data'}
                    </Title>
                    <Text type="secondary" style={{ fontSize: 12 }}>{pendingClaims} {pendingClaims === 1 ? 'claim' : 'claims'} pending</Text>
                  </div>
                  <div className="reports-kpi-card__icon" style={{ color: '#4f46e5' }}><Receipt size={18} /></div>
                </Space>
              </Card>
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <Card variant='borderless' className="reports-kpi-card" loading={dashboardLoading} onClick={() => navigate('/app/employee/projects')} style={{ cursor: 'pointer' }}>
                <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                  <div>
                    <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Assigned Tasks</Text>
                    <Title level={3} style={{ margin: '4px 0 0', color: '#2f5bea' }}>{activeTasksCount} Active</Title>
                    <Text type="secondary" style={{ fontSize: 12 }}>{projectsCount} projects · {assignedAssets.length} assets</Text>
                  </div>
                  <div className="reports-kpi-card__icon" style={{ color: '#0891b2' }}><CheckCircle2 size={18} /></div>
                </Space>
              </Card>
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col xs={24} lg={14}>
              <Card
                title="My Assigned Tasks & Deadlines"
                variant="borderless"
                className="reports-panel-card"
                style={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 16, border: '1px solid #E2E8F0', boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)' }}
                styles={{ body: { flex: 1 } }}
              >
                <Table
                  rowKey="id"
                  loading={dashboardLoading}
                  locale={{ emptyText: 'No data' }}
                  pagination={false}
                  size="small"
                  scroll={{ x: 'max-content' }}
                  dataSource={myTasks}
                  columns={[
                    { title: 'Task', dataIndex: 'title', key: 'title' },
                    { title: 'Project', key: 'project', render: (_: unknown, r: BackendTask) => r.project?.name || '—' },
                    {
                      title: 'Description',
                      dataIndex: 'description',
                      key: 'description',
                      render: (v: string | null | undefined) => (v && v.trim() ? v : '-'),
                    },
                    { title: 'Priority', dataIndex: 'priority', key: 'priority', render: (p: string) => <Tag color={p === 'High' || p === 'Critical' ? 'orange' : 'blue'}>{p || 'Medium'}</Tag> },
                    { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate', render: (d: string | null) => (d ? dayjs(d).format('DD MMM YYYY') : '—') },
                    { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={s === 'Done' || s === 'Completed' ? 'green' : 'blue'}>{s || 'To Do'}</Tag> },
                  ]}
                />
              </Card>
            </Col>
            <Col xs={24} lg={10}>
              <Card
                title="Upcoming Meetings & Announcements"
                variant="borderless"
                className="reports-panel-card"
                loading={dashboardLoading}
                style={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 16, border: '1px solid #E2E8F0', boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)' }}
                styles={{ body: { flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' } }}
              >
                {upcomingEvents.length > 0 ? (
                  <div>
                    {upcomingEvents.slice(0, 6).map((item, idx, arr) => (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '8px 0',
                          borderBottom: idx < arr.length - 1 ? '1px solid #f0f0f0' : 'none',
                          gap: 8,
                        }}
                      >
                        <div>
                          <Text strong style={{ fontSize: 13, display: 'block' }}>{item.title}</Text>
                          <Text type="secondary" style={{ fontSize: 11.5 }}>
                            {dayjs(item.eventDate).format('DD MMM YYYY')} · {dayjs(item.startTime).format('hh:mm A')}
                          </Text>
                        </div>
                        <Tag color="blue">{item.category}</Tag>
                      </div>
                    ))}
                  </div>
                ) : (
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No data" />
                )}
              </Card>
            </Col>
          </Row>
        </Space>
        );
      })()}

      {section === 'profile' && (
        <Card variant='borderless' className="reports-panel-card" title="Personal & Job Details">
          <Form
            form={profileForm}
            layout="vertical"
            onFinish={async (vals) => {
              setSavingProfile(true);
              try {
                const res = await apiClient.patch('/employees/my-profile', {
                  phone: vals.phone,
                  address: vals.address,
                  skills: vals.skills ?? '',
                });
                const data = res.data || {};
                const mapped = {
                  ...data,
                  department: data.department || '-',
                  designation: data.designation || '-',
                  skills: data.skills || '',
                };
                profileForm.setFieldsValue(mapped);
                setProfile(mapped);
                message.success('Profile updated');
              } catch (err: any) {
                message.error(err?.response?.data?.message || err?.message || 'Failed to update profile');
              } finally {
                setSavingProfile(false);
              }
            }}
          >
            <Row gutter={16}>
              <Col xs={24} md={8}><Form.Item name="fullName" label="Full Name"><Input disabled /></Form.Item></Col>
              <Col xs={24} md={8}><Form.Item name="employeeCode" label="Employee ID"><Input disabled /></Form.Item></Col>
              <Col xs={24} md={8}><Form.Item name="email" label="Work Email"><Input disabled /></Form.Item></Col>
              <Col xs={24} md={8}><Form.Item name="department" label="Department"><Input disabled /></Form.Item></Col>
              <Col xs={24} md={8}><Form.Item name="designation" label="Designation"><Input disabled /></Form.Item></Col>
              <Col xs={24} md={12}>
                <Form.Item
                  name="phone"
                  label="Mobile Number"
                  rules={[
                    { required: true, message: 'Mobile number is required' },
                    { pattern: /^\+?[0-9\s-]{8,15}$/, message: 'Enter a valid mobile number' },
                  ]}
                >
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24}>
                <Form.Item name="skills" label="Technical Skills">
                  <Input placeholder="e.g. React, TypeScript, Node.js (comma-separated)" />
                </Form.Item>
              </Col>
              <Col xs={24}><Form.Item name="address" label="Current Address"><Input.TextArea rows={2} /></Form.Item></Col>
            </Row>
            <Space>
              <Button type="primary" htmlType="submit" icon={<Save size={15} />} loading={savingProfile}>
                Update Permitted Fields
              </Button>
              <Button
                disabled={savingProfile}
                onClick={() => {
                  profileForm.resetFields();
                  profileForm.setFieldsValue(profile);
                  if (window.history.length > 1) {
                    navigate(-1);
                  } else {
                    navigate('/app/dashboard');
                  }
                }}
              >
                Cancel
              </Button>
            </Space>
          </Form>
        </Card>
      )}

      {section === 'projects' && (
        <Card variant='borderless' className="reports-panel-card" title="My Assigned Projects">
          <Table
            rowKey="id"
            dataSource={assignedProjects}
            pagination={false}
            columns={[
              { title: 'Project ID', dataIndex: 'id', key: 'id' },
              { title: 'Project Name', dataIndex: 'name', key: 'name' },
              { title: 'Client', dataIndex: 'client', key: 'client' },
              { title: 'My Role', dataIndex: 'role', key: 'role' },
              { title: 'Progress', dataIndex: 'progress', key: 'progress', render: (v: number) => <Progress percent={v} size="small" strokeColor="#2f5bea" /> },
              { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate' },
              { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color="green">{s}</Tag> },
            ]}
          />
        </Card>
      )}

      {section === 'team' && (
        <Row gutter={[16, 16]}>
          {teamMembers.map((m) => (
            <Col xs={24} sm={12} lg={6} key={m.email}>
              <Card variant='borderless' className="reports-kpi-card">
                <Space orientation="vertical" size={8} style={{ width: '100%' }}>
                  <Space>
                    <Avatar style={{ backgroundColor: '#2f5bea' }}>{m.name.slice(0, 2).toUpperCase()}</Avatar>
                    <div>
                      <Text strong style={{ display: 'block', color: '#0b1b3f' }}>{m.name}</Text>
                      <Tag color={m.status === 'Online' ? 'green' : 'blue'}>{m.status}</Tag>
                    </div>
                  </Space>
                  <Text type="secondary" style={{ fontSize: 12 }}>{m.role}</Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>{m.dept}</Text>
                  <Space><Mail size={13} /><Text style={{ fontSize: 12 }}>{m.email}</Text></Space>
                </Space>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      {section === 'assets' && (
        <Card variant='borderless' className="reports-panel-card" title="My Assigned Hardware & Software">
          {assetsError ? (
            <Alert
              type="error"
              showIcon
              message="Unable to load assigned assets"
              description={assetsError}
              action={
                <Button size="small" onClick={() => void loadAssignedAssets()}>
                  Retry
                </Button>
              }
            />
          ) : (
            <Table
              rowKey="key"
              loading={assetsLoading}
              dataSource={assignedAssets}
              pagination={false}
              locale={{
                emptyText: <Empty description="No hardware or software assets assigned to you" />,
              }}
              columns={[
                { title: 'Asset ID', dataIndex: 'id', key: 'id' },
                { title: 'Asset Name', dataIndex: 'name', key: 'name' },
                { title: 'Serial / Key', dataIndex: 'serial', key: 'serial' },
                {
                  title: 'Category',
                  dataIndex: 'category',
                  key: 'category',
                  render: (c: string, record) => (
                    <Space size={4}>
                      <Tag color={record.assetKind === 'Software' ? 'purple' : 'blue'}>{record.assetKind}</Tag>
                      <span>{c}</span>
                    </Space>
                  ),
                },
                { title: 'Assigned Date', dataIndex: 'assignedOn', key: 'assignedOn' },
                { title: 'Warranty / Renewal', dataIndex: 'warranty', key: 'warranty' },
                {
                  title: 'Status',
                  dataIndex: 'status',
                  key: 'status',
                  render: (s: string) => (
                    <Tag color={s === 'Active' ? 'green' : s === 'Returned' || s === 'Retired' ? 'default' : 'orange'}>
                      {s}
                    </Tag>
                  ),
                },
              ]}
            />
          )}
        </Card>
      )}

      {section === 'documents' && (
        <Card variant='borderless' className="reports-panel-card" title="My Personal & Tax Documents">
          <Table
            rowKey="id"
            dataSource={myDocs}
            pagination={false}
            columns={[
              { title: 'Document Name', dataIndex: 'name', key: 'name' },
              { title: 'Category', dataIndex: 'category', key: 'category', render: (c: string) => <Tag color="blue">{c}</Tag> },
              { title: 'Date', dataIndex: 'uploadedOn', key: 'uploadedOn' },
              { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color="green">{s}</Tag> },
              {
                title: 'Action',
                key: 'action',
                render: (_, doc) => (
                  <Button size="small" icon={<FileText size={13} />} onClick={() => message.success(`Downloaded ${doc.name}`)}>
                    Download
                  </Button>
                ),
              },
            ]}
          />
        </Card>
      )}

      {section === 'notifications' && (
        <Card
          variant='borderless'
          className="reports-panel-card"
          title="My Notifications"
          extra={
            <Button
              size="small"
              onClick={() => {
                const next = notifications.map((n) => ({ ...n, read: true }));
                setNotifications(next);
                safeStorage.setItem('emp_portal_notifs_v1', next);
                message.success('All notifications marked as read');
              }}
            >
              Mark all read
            </Button>
          }
        >
          <div>
            {notifications.map((n, idx) => (
              <div
                key={n.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  padding: '12px 0',
                  borderBottom: idx < notifications.length - 1 ? '1px solid #f0f0f0' : 'none',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <Badge dot={!n.read}>
                    <Bell size={18} color="#2f5bea" />
                  </Badge>
                  <div>
                    <div>
                      <Text strong={!n.read}>{n.title}</Text>
                    </div>
                    <Text type="secondary" style={{ fontSize: 13 }}>
                      {n.detail}
                    </Text>
                  </div>
                </div>
                <Text type="secondary" style={{ whiteSpace: 'nowrap' }}>
                  {n.time}
                </Text>
              </div>
            ))}
          </div>
        </Card>
      )}

      {section === 'support' && (
        <Card variant='borderless' className="reports-panel-card" title="My Helpdesk Tickets">
          <Table
            rowKey="id"
            dataSource={tickets}
            pagination={false}
            columns={[
              { title: 'Ticket ID', dataIndex: 'id', key: 'id' },
              { title: 'Subject', dataIndex: 'subject', key: 'subject' },
              { title: 'Category', dataIndex: 'category', key: 'category', render: (c: string) => <Tag color="blue">{c}</Tag> },
              { title: 'Priority', dataIndex: 'priority', key: 'priority' },
              { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={s === 'Resolved' ? 'green' : 'orange'}>{s}</Tag> },
              { title: 'Created', dataIndex: 'createdAt', key: 'createdAt' },
            ]}
          />
        </Card>
      )}

      <Modal open={ticketModalOpen} title="Raise Support Ticket" onCancel={() => setTicketModalOpen(false)} onOk={() => void handleCreateTicket()} destroyOnHidden>
        <Form form={ticketForm} layout="vertical" initialValues={{ category: 'IT Infra', priority: 'Medium' }}>
          <Form.Item name="subject" label="Subject" rules={[{ required: true }]}><Input placeholder="Describe your issue..." /></Form.Item>
          <Form.Item name="category" label="Category">
            <Select options={['IT Infra', 'HR & Payroll', 'Access & VPN', 'Assets'].map((c) => ({ value: c, label: c }))} />
          </Form.Item>
          <Form.Item name="priority" label="Priority">
            <Select options={['Low', 'Medium', 'High'].map((p) => ({ value: p, label: p }))} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default EmployeePortalPage;
