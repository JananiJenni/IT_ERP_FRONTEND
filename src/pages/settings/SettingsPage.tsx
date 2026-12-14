import React, { useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  Bell,
  Building2,
  CreditCard,
  History,
  MapPin,
  Plus,
  Receipt,
  Save,
  Search,
  Shield,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { safeStorage } from '../../utils/safeStorage';
import '../reports/ReportsAnalyticsPage.css';

const { Title, Text } = Typography;

export type SettingsSectionKey =
  | 'company'
  | 'branches'
  | 'users'
  | 'roles'
  | 'tax'
  | 'payments'
  | 'notifications'
  | 'audit-logs';

interface BranchItem {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  manager: string;
  employees: number;
  status: 'Active' | 'Inactive';
}

interface UserItem {
  id: string;
  name: string;
  email: string;
  role: string;
  branch: string;
  status: 'Active' | 'Suspended';
}

interface RolePermRow {
  module: string;
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  approve: boolean;
  export: boolean;
}

interface AuditLogItem {
  id: string;
  timestamp: string;
  user: string;
  module: string;
  action: string;
  details: string;
}

const SEED_BRANCHES: BranchItem[] = [
  { id: 'BR-01', code: 'BLR-HQ', name: 'Bengaluru HQ', city: 'Bengaluru', state: 'Karnataka', manager: 'Maya Krishnan', employees: 64, status: 'Active' },
  { id: 'BR-02', code: 'CHN-ODC', name: 'Chennai ODC', city: 'Chennai', state: 'Tamil Nadu', manager: 'Arun Kumar', employees: 38, status: 'Active' },
  { id: 'BR-03', code: 'HYD-DC', name: 'Hyderabad Delivery Center', city: 'Hyderabad', state: 'Telangana', manager: 'Vikram Seth', employees: 26, status: 'Active' },
  { id: 'BR-04', code: 'PNQ-HUB', name: 'Pune Tech Hub', city: 'Pune', state: 'Maharashtra', manager: 'Priya Nair', employees: 18, status: 'Active' },
];

const SEED_USERS: UserItem[] = [
  { id: 'USR-01', name: 'Maya Krishnan', email: 'maya@techerp.in', role: 'Super Admin', branch: 'Bengaluru HQ', status: 'Active' },
  { id: 'USR-02', name: 'Arun Kumar', email: 'arun@techerp.in', role: 'Project Manager', branch: 'Chennai ODC', status: 'Active' },
  { id: 'USR-03', name: 'Priya Nair', email: 'priya@techerp.in', role: 'HR Manager', branch: 'Pune Tech Hub', status: 'Active' },
  { id: 'USR-04', name: 'Karthik Rajan', email: 'karthik@techerp.in', role: 'Finance', branch: 'Bengaluru HQ', status: 'Active' },
  { id: 'USR-05', name: 'Divya Menon', email: 'divya@techerp.in', role: 'Employee', branch: 'Chennai ODC', status: 'Active' },
];

const DEFAULT_MATRIX: Record<string, RolePermRow[]> = {
  'Super Admin': [
    { module: 'Dashboard & Reports', view: true, create: true, edit: true, delete: true, approve: true, export: true },
    { module: 'HR Management', view: true, create: true, edit: true, delete: true, approve: true, export: true },
    { module: 'Client & Projects', view: true, create: true, edit: true, delete: true, approve: true, export: true },
    { module: 'Finance & Invoicing', view: true, create: true, edit: true, delete: true, approve: true, export: true },
    { module: 'Asset Management', view: true, create: true, edit: true, delete: true, approve: true, export: true },
    { module: 'Settings & Access', view: true, create: true, edit: true, delete: true, approve: true, export: true },
  ],
  'HR Manager': [
    { module: 'Dashboard & Reports', view: true, create: false, edit: false, delete: false, approve: false, export: true },
    { module: 'HR Management', view: true, create: true, edit: true, delete: false, approve: true, export: true },
    { module: 'Client & Projects', view: false, create: false, edit: false, delete: false, approve: false, export: false },
    { module: 'Finance & Invoicing', view: false, create: false, edit: false, delete: false, approve: false, export: false },
    { module: 'Asset Management', view: true, create: true, edit: true, delete: false, approve: false, export: false },
    { module: 'Settings & Access', view: false, create: false, edit: false, delete: false, approve: false, export: false },
  ],
  'Project Manager': [
    { module: 'Dashboard & Reports', view: true, create: false, edit: false, delete: false, approve: false, export: true },
    { module: 'HR Management', view: true, create: false, edit: false, delete: false, approve: true, export: false },
    { module: 'Client & Projects', view: true, create: true, edit: true, delete: false, approve: true, export: true },
    { module: 'Finance & Invoicing', view: true, create: false, edit: false, delete: false, approve: false, export: false },
    { module: 'Asset Management', view: true, create: false, edit: false, delete: false, approve: false, export: false },
    { module: 'Settings & Access', view: false, create: false, edit: false, delete: false, approve: false, export: false },
  ],
};

const SEED_AUDIT: AuditLogItem[] = [
  { id: 'AUD-101', timestamp: '2026-12-11 09:42:10', user: 'Maya Krishnan', module: 'Client Management', action: 'Created Contract', details: 'Apex FinTech Annual MSA (₹48,00,000)' },
  { id: 'AUD-102', timestamp: '2026-12-11 09:18:45', user: 'Karthik Rajan', module: 'Finance', action: 'Updated Tax Settings', details: 'Confirmed GST 18% (CGST 9% + SGST 9%)' },
  { id: 'AUD-103', timestamp: '2026-12-10 17:30:22', user: 'Arun Kumar', module: 'Project & Operations', action: 'Approved Timesheet', details: 'TS-401 (38 hrs) for Core Banking API Gateway' },
  { id: 'AUD-104', timestamp: '2026-12-10 15:11:04', user: 'Priya Nair', module: 'HR Management', action: 'Approved Leave', details: 'Casual Leave for Divya Menon (2 days)' },
];

export const SettingsPage: React.FC<{ section: SettingsSectionKey }> = ({ section }) => {
  const [companyForm] = Form.useForm();
  const [taxForm] = Form.useForm();
  const [paymentForm] = Form.useForm();
  const [notifForm] = Form.useForm();
  const [branchForm] = Form.useForm();
  const [userForm] = Form.useForm();

  const [branches, setBranches] = useState<BranchItem[]>(() => safeStorage.getItem('tech_erp_branches_v1', SEED_BRANCHES));
  const [users, setUsers] = useState<UserItem[]>(() => safeStorage.getItem('tech_erp_users_v1', SEED_USERS));
  const [matrix, setMatrix] = useState<Record<string, RolePermRow[]>>(() =>
    safeStorage.getItem('tech_erp_role_matrix_v1', DEFAULT_MATRIX),
  );
  const [selectedRole, setSelectedRole] = useState<string>('HR Manager');
  const [auditLogs] = useState<AuditLogItem[]>(() => safeStorage.getItem('tech_erp_audit_logs_v1', SEED_AUDIT));
  const [auditSearch, setAuditSearch] = useState('');
  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [userModalOpen, setUserModalOpen] = useState(false);

  const companyDefaults = useMemo(
    () =>
      safeStorage.getItem('tech_erp_company_profile_v1', {
        companyName: 'TechERP Solutions Pvt. Ltd.',
        legalName: 'TechERP Information Systems Private Limited',
        gstin: '29AABCT1332L1ZM',
        pan: 'AABCT1332L',
        email: 'ops@techerp.in',
        phone: '080-41239800',
        website: 'https://techerp.in',
        address: '14th Floor, Prestige Tech Park, Outer Ring Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560103',
      }),
    [],
  );

  const taxDefaults = useMemo(
    () =>
      safeStorage.getItem('tech_erp_tax_settings_v1', {
        gstRate: 18,
        pfRate: 12,
        esiThreshold: 21000,
        ptDefault: 200,
        tdsRate: 10,
      }),
    [],
  );

  const paymentDefaults = useMemo(
    () =>
      safeStorage.getItem('tech_erp_payment_settings_v1', {
        bankName: 'HDFC Bank Ltd.',
        accountName: 'TechERP Solutions Pvt. Ltd.',
        accountNumber: '50200048192011',
        ifsc: 'HDFC0000240',
        upiId: 'techerp.corp@hdfcbank',
        paymentTermsDays: 30,
      }),
    [],
  );

  const notifDefaults = useMemo(
    () =>
      safeStorage.getItem('tech_erp_notif_settings_v1', {
        emailAlerts: true,
        inAppAlerts: true,
        overduePayments: true,
        leaveApprovals: true,
        contractRenewals: true,
      }),
    [],
  );

  const headerMeta: Record<SettingsSectionKey, { eyebrow: string; title: string; subtitle: string; icon: React.ReactNode }> = {
    company: {
      eyebrow: 'SETTINGS / ORGANIZATION',
      title: 'Company Profile',
      subtitle: 'Configure legal entity details, GSTIN, registered office address, and corporate contact info.',
      icon: <Building2 size={18} />,
    },
    branches: {
      eyebrow: 'SETTINGS / ORGANIZATION',
      title: 'Branch Management',
      subtitle: 'Manage IT delivery centers, regional offices, branch heads, and headcount distribution.',
      icon: <MapPin size={18} />,
    },
    users: {
      eyebrow: 'SETTINGS / ACCESS CONTROL',
      title: 'User Management',
      subtitle: 'Manage ERP login accounts, assigned roles, branch access, and account status.',
      icon: <UserCheck size={18} />,
    },
    roles: {
      eyebrow: 'SETTINGS / ACCESS CONTROL',
      title: 'Roles & Permissions',
      subtitle: 'Configure module-level View, Create, Edit, Delete, Approve, and Export permissions.',
      icon: <Shield size={18} />,
    },
    tax: {
      eyebrow: 'SETTINGS / FINANCIAL CONFIGURATION',
      title: 'Tax Settings (GST & Statutory)',
      subtitle: 'Configure GST rate, PF contribution cap, ESI threshold, Professional Tax, and TDS defaults.',
      icon: <Receipt size={18} />,
    },
    payments: {
      eyebrow: 'SETTINGS / FINANCIAL CONFIGURATION',
      title: 'Payment Settings',
      subtitle: 'Configure corporate bank accounts, IFSC, UPI collection handle, and invoice payment terms.',
      icon: <CreditCard size={18} />,
    },
    notifications: {
      eyebrow: 'SETTINGS / SYSTEM CONFIGURATION',
      title: 'Notification Settings',
      subtitle: 'Control automated alerts for overdue invoices, leave approvals, and contract renewals.',
      icon: <Bell size={18} />,
    },
    'audit-logs': {
      eyebrow: 'SETTINGS / SYSTEM CONFIGURATION',
      title: 'Audit Logs',
      subtitle: 'Immutable activity trail of configuration updates, approvals, and commercial actions.',
      icon: <History size={18} />,
    },
  };

  const meta = headerMeta[section];

  const handleAddBranch = async () => {
    const vals = await branchForm.validateFields();
    const next: BranchItem = { id: `BR-${Math.floor(10 + Math.random() * 89)}`, ...vals };
    const updated = [next, ...branches];
    setBranches(updated);
    safeStorage.setItem('tech_erp_branches_v1', updated);
    setBranchModalOpen(false);
    branchForm.resetFields();
    message.success('Branch added successfully');
  };

  const handleAddUser = async () => {
    const vals = await userForm.validateFields();
    const next: UserItem = { id: `USR-${Math.floor(10 + Math.random() * 89)}`, ...vals };
    const updated = [next, ...users];
    setUsers(updated);
    safeStorage.setItem('tech_erp_users_v1', updated);
    setUserModalOpen(false);
    userForm.resetFields();
    message.success('User account created');
  };

  const togglePermission = (moduleName: string, key: keyof Omit<RolePermRow, 'module'>, val: boolean) => {
    if (selectedRole === 'Super Admin') {
      message.info('Super Admin permissions are locked.');
      return;
    }
    const currentRows = matrix[selectedRole] || DEFAULT_MATRIX['HR Manager'];
    const nextRows = currentRows.map((row) => (row.module === moduleName ? { ...row, [key]: val } : row));
    const nextMatrix = { ...matrix, [selectedRole]: nextRows };
    setMatrix(nextMatrix);
    safeStorage.setItem('tech_erp_role_matrix_v1', nextMatrix);
    message.success(`Updated ${moduleName} (${key})`);
  };

  const branchCols: ColumnsType<BranchItem> = [
    { title: 'Code', dataIndex: 'code', key: 'code', width: 110 },
    { title: 'Branch Name', dataIndex: 'name', key: 'name' },
    { title: 'City', dataIndex: 'city', key: 'city' },
    { title: 'State', dataIndex: 'state', key: 'state' },
    { title: 'Branch Head', dataIndex: 'manager', key: 'manager' },
    { title: 'Employees', dataIndex: 'employees', key: 'employees' },
    { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={s === 'Active' ? 'green' : 'default'}>{s}</Tag> },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, rec) => (
        <Button
          type="text"
          danger
          size="small"
          icon={<Trash2 size={14} />}
          onClick={() => {
            Modal.confirm({
              title: `Remove ${rec.name}?`,
              okButtonProps: { danger: true },
              onOk: () => {
                const updated = branches.filter((b) => b.id !== rec.id);
                setBranches(updated);
                safeStorage.setItem('tech_erp_branches_v1', updated);
                message.success('Branch removed');
              },
            });
          }}
        />
      ),
    },
  ];

  const userCols: ColumnsType<UserItem> = [
    { title: 'User ID', dataIndex: 'id', key: 'id', width: 100 },
    { title: 'Name', dataIndex: 'name', key: 'name' },
    { title: 'Email', dataIndex: 'email', key: 'email' },
    { title: 'Role', dataIndex: 'role', key: 'role', render: (r: string) => <Tag color="blue">{r}</Tag> },
    { title: 'Branch', dataIndex: 'branch', key: 'branch' },
    { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={s === 'Active' ? 'green' : 'red'}>{s}</Tag> },
  ];

  const filteredAudit = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (a) =>
        a.user.toLowerCase().includes(q) ||
        a.module.toLowerCase().includes(q) ||
        a.action.toLowerCase().includes(q) ||
        a.details.toLowerCase().includes(q),
    );
  }, [auditLogs, auditSearch]);

  return (
    <div className="reports-module">
      <div className="reports-hero">
        <div>
          <div className="reports-hero__eyebrow">{meta.eyebrow}</div>
          <Title level={2} className="reports-hero__title">{meta.title}</Title>
          <div className="reports-hero__subtitle">{meta.subtitle}</div>
        </div>
        <Space className="reports-hero__actions">
          {section === 'branches' && (
            <Button type="primary" icon={<Plus size={15} />} onClick={() => setBranchModalOpen(true)}>
              Add Branch
            </Button>
          )}
          {section === 'users' && (
            <Button type="primary" icon={<Plus size={15} />} onClick={() => setUserModalOpen(true)}>
              Add User
            </Button>
          )}
        </Space>
      </div>

      {section === 'company' && (
        <Card variant='borderless' className="reports-panel-card" title="Organization Details">
          <Form
            form={companyForm}
            layout="vertical"
            initialValues={companyDefaults}
            onFinish={(vals) => {
              safeStorage.setItem('tech_erp_company_profile_v1', vals);
              message.success('Company profile saved');
            }}
          >
            <Row gutter={16}>
              <Col xs={24} md={12}>
                <Form.Item name="companyName" label="Company Name" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="legalName" label="Legal Entity Name" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="gstin" label="GSTIN" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="pan" label="PAN Number" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="website" label="Website">
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="email" label="Official Email" rules={[{ required: true, type: 'email' }]}>
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="phone" label="Phone" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24}>
                <Form.Item name="address" label="Registered Address" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="city" label="City"><Input /></Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="state" label="State"><Input /></Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item name="pincode" label="Pincode"><Input /></Form.Item>
              </Col>
            </Row>
            <Button type="primary" htmlType="submit" icon={<Save size={15} />}>
              Save Company Profile
            </Button>
          </Form>
        </Card>
      )}

      {section === 'branches' && (
        <Card variant='borderless' className="reports-panel-card" title="Active Delivery Centers & Offices">
          <Table rowKey="id" columns={branchCols} dataSource={branches} pagination={{ pageSize: 8 }} />
        </Card>
      )}

      {section === 'users' && (
        <Card variant='borderless' className="reports-panel-card" title="ERP User Accounts">
          <Table rowKey="id" columns={userCols} dataSource={users} pagination={{ pageSize: 8 }} />
        </Card>
      )}

      {section === 'roles' && (
        <Card
          variant='borderless'
          className="reports-panel-card"
          title="Role Permission Matrix"
          extra={
            <Select
              value={selectedRole}
              onChange={setSelectedRole}
              style={{ width: 200 }}
              options={Object.keys(matrix).map((r) => ({ value: r, label: r }))}
            />
          }
        >
          <Table
            rowKey="module"
            pagination={false}
            dataSource={matrix[selectedRole] || []}
            columns={[
              { title: 'Module', dataIndex: 'module', key: 'module' },
              ...(['view', 'create', 'edit', 'delete', 'approve', 'export'] as const).map((perm) => ({
                title: perm.toUpperCase(),
                dataIndex: perm,
                key: perm,
                render: (val: boolean, record: RolePermRow) => (
                  <Switch
                    checked={val}
                    disabled={selectedRole === 'Super Admin'}
                    onChange={(checked) => togglePermission(record.module, perm, checked)}
                  />
                ),
              })),
            ]}
          />
        </Card>
      )}

      {section === 'tax' && (
        <Card variant='borderless' className="reports-panel-card" title="GST & Statutory Configuration">
          <Form
            form={taxForm}
            layout="vertical"
            initialValues={taxDefaults}
            onFinish={(vals) => {
              safeStorage.setItem('tech_erp_tax_settings_v1', vals);
              message.success('Tax & statutory settings saved');
            }}
          >
            <Row gutter={16}>
              <Col xs={24} md={8}><Form.Item name="gstRate" label="Default GST (%)"><InputNumber style={{ width: '100%' }} min={0} max={28} /></Form.Item></Col>
              <Col xs={24} md={8}><Form.Item name="pfRate" label="Employer PF (%)"><InputNumber style={{ width: '100%' }} min={0} max={20} /></Form.Item></Col>
              <Col xs={24} md={8}><Form.Item name="esiThreshold" label="ESI Gross Threshold (INR)"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
              <Col xs={24} md={8}><Form.Item name="ptDefault" label="Professional Tax (INR/mo)"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
              <Col xs={24} md={8}><Form.Item name="tdsRate" label="Default TDS (%)"><InputNumber style={{ width: '100%' }} min={0} max={30} /></Form.Item></Col>
            </Row>
            <Button type="primary" htmlType="submit" icon={<Save size={15} />}>Save Tax Settings</Button>
          </Form>
        </Card>
      )}

      {section === 'payments' && (
        <Card variant='borderless' className="reports-panel-card" title="Corporate Bank & Payment Settings">
          <Form
            form={paymentForm}
            layout="vertical"
            initialValues={paymentDefaults}
            onFinish={(vals) => {
              safeStorage.setItem('tech_erp_payment_settings_v1', vals);
              message.success('Payment settings saved');
            }}
          >
            <Row gutter={16}>
              <Col xs={24} md={12}><Form.Item name="bankName" label="Bank Name" rules={[{ required: true }]}><Input /></Form.Item></Col>
              <Col xs={24} md={12}><Form.Item name="accountName" label="Account Holder Name" rules={[{ required: true }]}><Input /></Form.Item></Col>
              <Col xs={24} md={8}><Form.Item name="accountNumber" label="Account Number" rules={[{ required: true }]}><Input /></Form.Item></Col>
              <Col xs={24} md={8}><Form.Item name="ifsc" label="IFSC Code" rules={[{ required: true }]}><Input /></Form.Item></Col>
              <Col xs={24} md={8}><Form.Item name="upiId" label="Corporate UPI ID"><Input /></Form.Item></Col>
              <Col xs={24} md={8}><Form.Item name="paymentTermsDays" label="Default Payment Terms (Days)"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
            </Row>
            <Button type="primary" htmlType="submit" icon={<Save size={15} />}>Save Payment Settings</Button>
          </Form>
        </Card>
      )}

      {section === 'notifications' && (
        <Card variant='borderless' className="reports-panel-card" title="Notification Preferences">
          <Form
            form={notifForm}
            layout="horizontal"
            labelCol={{ span: 8 }}
            initialValues={notifDefaults}
            onFinish={(vals) => {
              safeStorage.setItem('tech_erp_notif_settings_v1', vals);
              message.success('Notification preferences saved');
            }}
          >
            <Form.Item name="emailAlerts" label="Email Notifications" valuePropName="checked"><Switch /></Form.Item>
            <Form.Item name="inAppAlerts" label="In-App Bell Alerts" valuePropName="checked"><Switch /></Form.Item>
            <Form.Item name="overduePayments" label="Overdue Payment Reminders" valuePropName="checked"><Switch /></Form.Item>
            <Form.Item name="leaveApprovals" label="Leave & Attendance Approvals" valuePropName="checked"><Switch /></Form.Item>
            <Form.Item name="contractRenewals" label="Contract Renewal Alerts" valuePropName="checked"><Switch /></Form.Item>
            <Button type="primary" htmlType="submit" icon={<Save size={15} />}>Save Preferences</Button>
          </Form>
        </Card>
      )}

      {section === 'audit-logs' && (
        <Card
          variant='borderless'
          className="reports-panel-card"
          title="System Audit Trail"
          extra={
            <Input
              allowClear
              prefix={<Search size={14} />}
              placeholder="Filter logs..."
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              style={{ width: 240 }}
            />
          }
        >
          <Table
            rowKey="id"
            dataSource={filteredAudit}
            pagination={{ pageSize: 8 }}
            columns={[
              { title: 'Timestamp', dataIndex: 'timestamp', key: 'timestamp', width: 170 },
              { title: 'User', dataIndex: 'user', key: 'user' },
              { title: 'Module', dataIndex: 'module', key: 'module', render: (m: string) => <Tag color="blue">{m}</Tag> },
              { title: 'Action', dataIndex: 'action', key: 'action' },
              { title: 'Details', dataIndex: 'details', key: 'details' },
            ]}
          />
        </Card>
      )}

      <Modal open={branchModalOpen} title="Add Branch" onCancel={() => setBranchModalOpen(false)} onOk={handleAddBranch} destroyOnHidden>
        <Form form={branchForm} layout="vertical" initialValues={{ status: 'Active', employees: 10 }}>
          <Form.Item name="code" label="Branch Code" rules={[{ required: true }]}><Input placeholder="e.g. MUM-HUB" /></Form.Item>
          <Form.Item name="name" label="Branch Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="city" label="City" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="state" label="State" rules={[{ required: true }]}><Input /></Form.Item></Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="manager" label="Branch Head" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="employees" label="Employees"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
          </Row>
          <Form.Item name="status" label="Status"><Select options={[{ value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }]} /></Form.Item>
        </Form>
      </Modal>

      <Modal open={userModalOpen} title="Add User" onCancel={() => setUserModalOpen(false)} onOk={handleAddUser} destroyOnHidden>
        <Form form={userForm} layout="vertical" initialValues={{ status: 'Active', role: 'Employee', branch: 'Bengaluru HQ' }}>
          <Form.Item name="name" label="Full Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}><Input /></Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="role" label="Role">
                <Select options={['Super Admin', 'Admin', 'HR Manager', 'Project Manager', 'Finance', 'Employee'].map((r) => ({ value: r, label: r }))} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="branch" label="Branch">
                <Select options={branches.map((b) => ({ value: b.name, label: b.name }))} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="status" label="Status"><Select options={[{ value: 'Active', label: 'Active' }, { value: 'Suspended', label: 'Suspended' }]} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default SettingsPage;
