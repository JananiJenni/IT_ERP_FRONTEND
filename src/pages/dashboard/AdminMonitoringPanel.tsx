import React, { useEffect, useMemo, useState } from 'react';
import { Card, Descriptions, Drawer, Input, Select, Space, Table, Tabs, Tag, Typography } from 'antd';
import { Search } from 'lucide-react';
import dayjs from 'dayjs';
import { superAdminService } from '../../services/superAdminService';

const { Text } = Typography;

interface MonitoringUser {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  designation: string;
  employeeCode: string;
  status: string;
  createdAt: string;
}

interface MonitoringTask {
  id: string;
  title: string;
  project: string;
  projectCode: string;
  assignee: string;
  department: string;
  priority: string;
  status: string;
  dueDate: string | null;
  assignedBy: string;
}

interface MonitoringProject {
  id: string;
  code: string;
  name: string;
  clientName: string;
  manager: string;
  teamLeader: string;
  department: string;
  status: string;
  priority: string;
  deadline: string | null;
  taskCount: number;
  projectValue: number | null;
}

interface MonitoringHrActivity {
  id: string;
  employee: string;
  employeeCode: string;
  department: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  days: number;
  status: string;
  createdAt: string;
}

interface MonitoringTeam {
  id: string;
  name: string;
  teamLead: string;
  department: string;
  memberCount: number;
}

interface MonitoringPayment {
  id: string;
  paymentCode: string;
  clientName: string;
  projectName: string;
  amountReceived: number;
  paymentDate: string;
  paymentMethod: string;
  referenceNumber: string;
  status: string;
}

interface MonitoringAuditLog {
  id: string;
  actorName: string;
  action: string;
  module: string;
  recordId: string | null;
  details: string;
  createdAt: string;
}

interface MonitoringPayload {
  users: MonitoringUser[];
  tasks: MonitoringTask[];
  projects: MonitoringProject[];
  hrActivities: MonitoringHrActivity[];
  teams: MonitoringTeam[];
  payments: MonitoringPayment[];
  auditLogs: MonitoringAuditLog[];
  departments: string[];
  roles: string[];
}

export const AdminMonitoringPanel: React.FC = () => {
  const [roleFilter, setRoleFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<MonitoringPayload>({
    users: [],
    tasks: [],
    projects: [],
    hrActivities: [],
    teams: [],
    payments: [],
    auditLogs: [],
    departments: [],
    roles: [],
  });
  const [detailRecord, setDetailRecord] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    superAdminService
      .getMonitoring()
      .then((res) => {
        if (mounted && res) {
          setData({
            users: res.users ?? [],
            tasks: res.tasks ?? [],
            projects: res.projects ?? [],
            hrActivities: res.hrActivities ?? [],
            teams: res.teams ?? [],
            payments: res.payments ?? [],
            auditLogs: res.auditLogs ?? [],
            departments: res.departments ?? [],
            roles: res.roles ?? [],
          });
        }
      })
      .catch(() => {
        // Error banner is handled at dashboard level
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const q = search.trim().toLowerCase();

  const filteredUsers = useMemo(
    () =>
      data.users.filter((u) => {
        if (roleFilter !== 'all' && u.role !== roleFilter) return false;
        if (deptFilter !== 'all' && u.department !== deptFilter) return false;
        if (
          q &&
          !u.name.toLowerCase().includes(q) &&
          !u.email.toLowerCase().includes(q) &&
          !u.employeeCode.toLowerCase().includes(q) &&
          !u.role.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      }),
    [data.users, roleFilter, deptFilter, q],
  );

  const filteredTasks = useMemo(
    () =>
      data.tasks.filter((t) => {
        if (deptFilter !== 'all' && t.department !== deptFilter) return false;
        if (
          q &&
          !t.title.toLowerCase().includes(q) &&
          !t.project.toLowerCase().includes(q) &&
          !t.assignee.toLowerCase().includes(q) &&
          !t.status.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      }),
    [data.tasks, deptFilter, q],
  );

  const filteredProjects = useMemo(
    () =>
      data.projects.filter((p) => {
        if (deptFilter !== 'all' && p.department !== deptFilter) return false;
        if (
          q &&
          !p.name.toLowerCase().includes(q) &&
          !p.code.toLowerCase().includes(q) &&
          !p.clientName.toLowerCase().includes(q) &&
          !p.manager.toLowerCase().includes(q) &&
          !p.status.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      }),
    [data.projects, deptFilter, q],
  );

  const filteredHrActivities = useMemo(
    () =>
      data.hrActivities.filter((h) => {
        if (deptFilter !== 'all' && h.department !== deptFilter) return false;
        if (
          q &&
          !h.employee.toLowerCase().includes(q) &&
          !h.employeeCode.toLowerCase().includes(q) &&
          !h.leaveType.toLowerCase().includes(q) &&
          !h.status.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      }),
    [data.hrActivities, deptFilter, q],
  );

  const filteredTeams = useMemo(
    () =>
      data.teams.filter((tm) => {
        if (deptFilter !== 'all' && tm.department !== deptFilter) return false;
        if (
          q &&
          !tm.name.toLowerCase().includes(q) &&
          !tm.teamLead.toLowerCase().includes(q) &&
          !tm.department.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      }),
    [data.teams, deptFilter, q],
  );

  const filteredPayments = useMemo(
    () =>
      data.payments.filter((p) => {
        if (
          q &&
          !p.paymentCode.toLowerCase().includes(q) &&
          !p.clientName.toLowerCase().includes(q) &&
          !p.projectName.toLowerCase().includes(q) &&
          !p.status.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      }),
    [data.payments, q],
  );

  const filteredAuditLogs = useMemo(
    () =>
      data.auditLogs.filter((a) => {
        if (
          q &&
          !a.actorName.toLowerCase().includes(q) &&
          !a.module.toLowerCase().includes(q) &&
          !a.action.toLowerCase().includes(q) &&
          !a.details.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      }),
    [data.auditLogs, q],
  );

  return (
    <Card
      title="Organization-Wide Admin Monitoring (Read-Only)"
      variant="borderless"
      style={{ marginTop: 20, borderRadius: 16, border: '1px solid #e2e8f0' }}
      extra={
        <Space wrap>
          <Input
            allowClear
            prefix={<Search size={13} />}
            placeholder="Search user, task, project..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 200 }}
          />
          <Select
            value={roleFilter}
            onChange={setRoleFilter}
            style={{ width: 160 }}
            options={[
              { value: 'all', label: 'All Roles' },
              ...data.roles.map((r) => ({ value: r, label: r })),
            ]}
          />
          <Select
            value={deptFilter}
            onChange={setDeptFilter}
            style={{ width: 170 }}
            options={[
              { value: 'all', label: 'All Departments' },
              ...data.departments.map((d) => ({ value: d, label: d })),
            ]}
          />
        </Space>
      }
    >
      <Tabs
        type="card"
        items={[
          {
            key: 'users',
            label: 'All Users',
            children: (
              <Table
                rowKey="id"
                size="small"
                loading={loading}
                locale={{ emptyText: 'No data' }}
                dataSource={filteredUsers}
                pagination={{ pageSize: 5 }}
                columns={[
                  { title: 'Code', dataIndex: 'employeeCode', key: 'employeeCode' },
                  { title: 'Name', dataIndex: 'name', key: 'name' },
                  { title: 'Email', dataIndex: 'email', key: 'email' },
                  { title: 'Role', dataIndex: 'role', key: 'role', render: (r: string) => <Tag color="blue">{r}</Tag> },
                  { title: 'Department', dataIndex: 'department', key: 'department' },
                  { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={s === 'Active' ? 'green' : 'red'}>{s}</Tag> },
                ]}
              />
            ),
          },
          {
            key: 'tasks',
            label: 'Task Monitoring',
            children: (
              <Table
                rowKey="id"
                size="small"
                loading={loading}
                locale={{ emptyText: 'No data' }}
                dataSource={filteredTasks}
                pagination={{ pageSize: 5 }}
                columns={[
                  { title: 'Task', dataIndex: 'title', key: 'title' },
                  { title: 'Project', dataIndex: 'project', key: 'project' },
                  { title: 'Assignee', dataIndex: 'assignee', key: 'assignee' },
                  { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate', render: (d: string | null) => (d ? dayjs(d).format('DD MMM YYYY') : '—') },
                  { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color="blue">{s}</Tag> },
                ]}
              />
            ),
          },
          {
            key: 'projects',
            label: 'Project Monitoring',
            children: (
              <Table
                rowKey="id"
                size="small"
                loading={loading}
                locale={{ emptyText: 'No data' }}
                dataSource={filteredProjects}
                pagination={{ pageSize: 5 }}
                columns={[
                  { title: 'Code', dataIndex: 'code', key: 'code' },
                  { title: 'Project', dataIndex: 'name', key: 'name' },
                  { title: 'Client', dataIndex: 'clientName', key: 'clientName' },
                  { title: 'Manager', dataIndex: 'manager', key: 'manager' },
                  { title: 'Deadline', dataIndex: 'deadline', key: 'deadline', render: (d: string | null) => (d ? dayjs(d).format('DD MMM YYYY') : '—') },
                  { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color="blue">{s}</Tag> },
                ]}
              />
            ),
          },
          {
            key: 'hr',
            label: 'HR Activity & Leaves',
            children: (
              <Table
                rowKey="id"
                size="small"
                loading={loading}
                locale={{ emptyText: 'No data' }}
                dataSource={filteredHrActivities}
                pagination={{ pageSize: 5 }}
                columns={[
                  { title: 'Employee', dataIndex: 'employee', key: 'employee' },
                  { title: 'Department', dataIndex: 'department', key: 'department' },
                  { title: 'Leave Type', dataIndex: 'leaveType', key: 'leaveType' },
                  {
                    title: 'Dates',
                    key: 'dates',
                    render: (_, r) => `${dayjs(r.startDate).format('DD MMM')} – ${dayjs(r.endDate).format('DD MMM YYYY')} (${r.days}d)`,
                  },
                  { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={s === 'APPROVED' ? 'green' : s === 'REJECTED' ? 'red' : 'gold'}>{s}</Tag> },
                ]}
              />
            ),
          },
          {
            key: 'teams',
            label: 'Team Monitoring',
            children: (
              <Table
                rowKey="id"
                size="small"
                loading={loading}
                locale={{ emptyText: 'No data' }}
                dataSource={filteredTeams}
                pagination={false}
                columns={[
                  { title: 'Team', dataIndex: 'name', key: 'name' },
                  { title: 'Team Lead', dataIndex: 'teamLead', key: 'teamLead' },
                  { title: 'Members', dataIndex: 'memberCount', key: 'memberCount', render: (c: number) => <Tag color="blue">{c}</Tag> },
                ]}
              />
            ),
          },
          {
            key: 'finance',
            label: 'Finance Monitoring',
            children: (
              <Table
                rowKey="id"
                size="small"
                loading={loading}
                locale={{ emptyText: 'No data' }}
                dataSource={filteredPayments}
                pagination={{ pageSize: 5 }}
                columns={[
                  { title: 'Payment ID', dataIndex: 'paymentCode', key: 'paymentCode' },
                  { title: 'Client', dataIndex: 'clientName', key: 'clientName' },
                  { title: 'Project', dataIndex: 'projectName', key: 'projectName' },
                  { title: 'Amount (INR)', dataIndex: 'amountReceived', key: 'amt', render: (v: number) => `₹${v.toLocaleString('en-IN')}` },
                  { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={s === 'Cancelled' ? 'red' : 'green'}>{s}</Tag> },
                ]}
              />
            ),
          },
          {
            key: 'audit',
            label: 'Activity & Audit Log',
            children: (
              <Table
                rowKey="id"
                size="small"
                loading={loading}
                locale={{ emptyText: 'No data' }}
                dataSource={filteredAuditLogs}
                pagination={{ pageSize: 5 }}
                onRow={(rec) => ({ onClick: () => setDetailRecord(rec as unknown as Record<string, unknown>), style: { cursor: 'pointer' } })}
                columns={[
                  { title: 'Timestamp', dataIndex: 'createdAt', key: 'createdAt', render: (d: string) => dayjs(d).format('DD MMM YYYY, hh:mm A') },
                  { title: 'Performed By', dataIndex: 'actorName', key: 'actorName' },
                  { title: 'Module', dataIndex: 'module', key: 'module', render: (m: string) => <Tag color="blue">{m}</Tag> },
                  { title: 'Action', dataIndex: 'action', key: 'action' },
                  { title: 'Details', dataIndex: 'details', key: 'details', ellipsis: true },
                ]}
              />
            ),
          },
        ]}
      />

      <Drawer open={Boolean(detailRecord)} title="Activity Record Details" size={460} onClose={() => setDetailRecord(null)}>
        {detailRecord && (
          <Descriptions bordered column={1} size="small">
            {Object.entries(detailRecord).map(([k, v]) => (
              <Descriptions.Item label={k} key={k}>
                <Text>{v !== null && v !== undefined ? String(v) : '—'}</Text>
              </Descriptions.Item>
            ))}
          </Descriptions>
        )}
      </Drawer>
    </Card>
  );
};
