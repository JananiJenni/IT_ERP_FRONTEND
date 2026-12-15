import React, { useMemo, useState } from 'react';
import { Card, Descriptions, Drawer, Input, Select, Space, Table, Tabs, Tag, Typography } from 'antd';
import { Search } from 'lucide-react';
import { safeStorage } from '../../utils/safeStorage';
import { clientStore } from '../clients/clientStore';

const { Text } = Typography;

export const AdminMonitoringPanel: React.FC = () => {
  const [roleFilter, setRoleFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [detailRecord, setDetailRecord] = useState<Record<string, unknown> | null>(null);

  const storedUsers = safeStorage.getItem<Array<{ id: string; name: string; email: string; role: string; branch: string; status: string }>>(
    'tech_erp_users_v1',
    [],
  );
  const users = storedUsers.length > 0 ? storedUsers : [
    { id: 'USR-001', name: 'Arun Kumar', email: 'arun@iterp.com', role: 'Super Admin', branch: 'Chennai HQ', status: 'Active' },
    { id: 'USR-002', name: 'Janani E', email: 'janani@iterp.com', role: 'HR Manager', branch: 'Chennai HQ', status: 'Active' },
    { id: 'USR-003', name: 'Priya Sharma', email: 'priya@iterp.com', role: 'Project Manager', branch: 'Bengaluru', status: 'Active' },
    { id: 'USR-004', name: 'Suresh Kumar', email: 'suresh@iterp.com', role: 'Team Lead', branch: 'Chennai HQ', status: 'Active' },
    { id: 'USR-005', name: 'Vikram Nair', email: 'vikram@iterp.com', role: 'Finance', branch: 'Mumbai', status: 'Active' },
    { id: 'USR-006', name: 'Kanisha R', email: 'kanisha@iterp.com', role: 'Employee', branch: 'Chennai HQ', status: 'Active' },
  ];
  const ops = safeStorage.getItem<{ teams: any[]; projects: any[]; tasks: any[] }>('tech_erp_ops_hub_v1', {
    teams: [],
    projects: [],
    tasks: [],
  });
  const transfers = safeStorage.getItem<any[]>('tech_erp_team_transfers_v1', []);
  const auditLogs = safeStorage.getItem<Array<{ id: string; timestamp: string; user: string; module: string; action: string; details: string }>>(
    'tech_erp_audit_logs_v1',
    [],
  );
  const payments = useMemo(() => clientStore.getPayments(), []);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (q && !u.name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [users, roleFilter, search]);

  return (
    <Card
      title="Organization-Wide Admin Monitoring (Read-Only)"
      variant='borderless'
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
            options={['all', 'Super Admin', 'Admin', 'HR Manager', 'Recruiter', 'Project Manager', 'Team Lead', 'Finance', 'Employee'].map((r) => ({
              value: r,
              label: r === 'all' ? 'All Roles' : r,
            }))}
          />
          <Select
            value={deptFilter}
            onChange={setDeptFilter}
            style={{ width: 170 }}
            options={['all', 'Platform Engineering', 'Web & Cloud', 'Data & AI'].map((d) => ({
              value: d,
              label: d === 'all' ? 'All Departments' : d,
            }))}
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
                dataSource={filteredUsers}
                pagination={{ pageSize: 5 }}
                columns={[
                  { title: 'User ID', dataIndex: 'id', key: 'id' },
                  { title: 'Name', dataIndex: 'name', key: 'name' },
                  { title: 'Role', dataIndex: 'role', key: 'role', render: (r: string) => <Tag color="blue">{r}</Tag> },
                  { title: 'Branch', dataIndex: 'branch', key: 'branch' },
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
                dataSource={ops.tasks}
                pagination={{ pageSize: 5 }}
                columns={[
                  { title: 'Task', dataIndex: 'name', key: 'name' },
                  { title: 'Project', dataIndex: 'projectName', key: 'projectName' },
                  { title: 'Assignee', dataIndex: 'assignee', key: 'assignee' },
                  { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate' },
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
                dataSource={ops.projects}
                pagination={{ pageSize: 5 }}
                columns={[
                  { title: 'Project', dataIndex: 'name', key: 'name' },
                  { title: 'Client', dataIndex: 'clientName', key: 'clientName' },
                  { title: 'Manager', dataIndex: 'manager', key: 'manager' },
                  { title: 'End Date', dataIndex: 'endDate', key: 'endDate' },
                  { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color="blue">{s}</Tag> },
                ]}
              />
            ),
          },
          {
            key: 'hr',
            label: 'HR Activity & Transfers',
            children: (
              <Table
                rowKey="id"
                size="small"
                dataSource={transfers}
                pagination={{ pageSize: 5 }}
                columns={[
                  { title: 'Employee', dataIndex: 'empName', key: 'empName' },
                  { title: 'Old Dept', dataIndex: 'oldDept', key: 'oldDept' },
                  { title: 'New Dept / Team', key: 'new', render: (_, r) => `${r.newDept} (${r.newTeam})` },
                  { title: 'Transferred By', dataIndex: 'transferredBy', key: 'by' },
                  { title: 'Effective Date', dataIndex: 'effectiveDate', key: 'date' },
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
                dataSource={ops.teams}
                pagination={false}
                columns={[
                  { title: 'Team', dataIndex: 'name', key: 'name' },
                  { title: 'Team Lead', dataIndex: 'lead', key: 'lead' },
                  { title: 'Members', dataIndex: 'members', key: 'members', render: (m: string[]) => m.map((x) => <Tag key={x}>{x}</Tag>) },
                ]}
              />
            ),
          },
          {
            key: 'finance',
            label: 'Finance Monitoring',
            children: (
              <Table
                rowKey="paymentId"
                size="small"
                dataSource={payments.slice(0, 10)}
                pagination={{ pageSize: 5 }}
                columns={[
                  { title: 'Payment ID', dataIndex: 'paymentId', key: 'paymentId' },
                  { title: 'Client', dataIndex: 'clientName', key: 'clientName' },
                  { title: 'Project', dataIndex: 'projectName', key: 'projectName' },
                  { title: 'Amount (INR)', dataIndex: 'amountReceived', key: 'amt', render: (v: number) => `₹${v.toLocaleString('en-IN')}` },
                  { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color="green">{s}</Tag> },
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
                dataSource={auditLogs}
                pagination={{ pageSize: 5 }}
                onRow={(rec) => ({ onClick: () => setDetailRecord(rec as unknown as Record<string, unknown>), style: { cursor: 'pointer' } })}
                columns={[
                  { title: 'Timestamp', dataIndex: 'timestamp', key: 'timestamp' },
                  { title: 'Performed By', dataIndex: 'user', key: 'user' },
                  { title: 'Module', dataIndex: 'module', key: 'module', render: (m: string) => <Tag color="blue">{m}</Tag> },
                  { title: 'Action', dataIndex: 'action', key: 'action' },
                  { title: 'Details', dataIndex: 'details', key: 'details', ellipsis: true },
                ]}
              />
            ),
          },
        ]}
      />

      <Drawer open={Boolean(detailRecord)} title="Activity Record Details" width={460} onClose={() => setDetailRecord(null)}>
        {detailRecord && (
          <Descriptions bordered column={1} size="small">
            {Object.entries(detailRecord).map(([k, v]) => (
              <Descriptions.Item label={k} key={k}>
                <Text>{String(v)}</Text>
              </Descriptions.Item>
            ))}
          </Descriptions>
        )}
      </Drawer>
    </Card>
  );
};
