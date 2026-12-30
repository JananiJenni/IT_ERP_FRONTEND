import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  App,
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
  Spin,
  Switch,
  Table,
  Tag,
  Typography,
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
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { safeStorage } from '../../utils/safeStorage';
import { companyProfileService, type CompanyProfileData } from '../../services/companyProfileService';
import { roleService, type RoleRecord } from '../../services/roleService';
import { userService, type BackendUserItem, type BranchOption, type UserStats } from '../../services/userService';
import { taxSettingsService, type TaxSettingsData } from '../../services/taxSettingsService';
import { paymentSettingsService, type PaymentSettingsData } from '../../services/paymentSettingsService';
import { notificationSettingsService, type NotificationSettingsData } from '../../services/notificationSettingsService';
import { auditLogService, type AuditLogItem } from '../../services/auditLogService';
import { SoftKpiCards } from '../../components/SoftKpiCards';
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

export const SettingsPage: React.FC<{ section: SettingsSectionKey }> = ({ section }) => {
  const { message } = App.useApp();
  const { isSuperAdmin, hasPermission } = useAuth();
  const canEditCompanyProfile = isSuperAdmin || hasPermission('settings', 'edit');
  const [companyForm] = Form.useForm();
  const [taxForm] = Form.useForm();
  const [paymentForm] = Form.useForm();
  const [notifForm] = Form.useForm();
  const [branchForm] = Form.useForm();
  const [userForm] = Form.useForm();

  const [branches, setBranches] = useState<BranchItem[]>(() => safeStorage.getItem('tech_erp_branches_v1', SEED_BRANCHES));
  const [users, setUsers] = useState<BackendUserItem[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('ALL');
  const [userStatusFilter, setUserStatusFilter] = useState<string>('ALL');
  const [userSaving, setUserSaving] = useState(false);
  const [editingUser, setEditingUser] = useState<BackendUserItem | null>(null);
  const [resetPwUser, setResetPwUser] = useState<BackendUserItem | null>(null);
  const [availableRoles, setAvailableRoles] = useState<RoleRecord[]>([]);
  const [availableBranches, setAvailableBranches] = useState<BranchOption[]>([]);
  const [matrix, setMatrix] = useState<Record<string, RolePermRow[]>>(() =>
    safeStorage.getItem('tech_erp_role_matrix_v1', DEFAULT_MATRIX),
  );
  const [selectedRole, setSelectedRole] = useState<string>('HR Manager');
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditPage, setAuditPage] = useState(1);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditSearch, setAuditSearch] = useState('');
  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [userStatsLoading, setUserStatsLoading] = useState(false);
  const [companyLoading, setCompanyLoading] = useState(false);
  const [companySaving, setCompanySaving] = useState(false);
  const [taxLoading, setTaxLoading] = useState(false);
  const [taxSaving, setTaxSaving] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [hasSavedPayment, setHasSavedPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifSaving, setNotifSaving] = useState(false);

  useEffect(() => {
    if (section !== 'audit-logs') return;
    let active = true;
    setAuditLoading(true);
    auditLogService
      .list({ page: auditPage, limit: 8, search: auditSearch.trim() || undefined })
      .then((res) => {
        if (!active) return;
        setAuditLogs(res.items);
        setAuditTotal(res.meta.total);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setAuditLogs([]);
        setAuditTotal(0);
        message.error((err as { message?: string })?.message || 'Failed to load audit logs');
      })
      .finally(() => {
        if (active) setAuditLoading(false);
      });
    return () => {
      active = false;
    };
  }, [section, auditPage, auditSearch, message]);

  useEffect(() => {
    if (section !== 'notifications') return;
    let active = true;
    setNotifLoading(true);
    notificationSettingsService
      .get()
      .then((data) => {
        if (!active) return;
        notifForm.setFieldsValue({
          emailAlerts: Boolean(data.emailAlerts),
          inAppAlerts: Boolean(data.inAppAlerts),
          overduePayments: Boolean(data.overduePayments),
          leaveApprovals: Boolean(data.leaveApprovals),
          contractRenewals: Boolean(data.contractRenewals),
        });
      })
      .catch((err: unknown) => {
        if (!active) return;
        message.error((err as { message?: string })?.message || 'Failed to load notification settings');
      })
      .finally(() => {
        if (active) setNotifLoading(false);
      });
    return () => {
      active = false;
    };
  }, [section, notifForm, message]);

  useEffect(() => {
    if (section !== 'payments') return;
    let active = true;
    setPaymentLoading(true);
    setPaymentError(null);
    paymentSettingsService
      .get()
      .then((data) => {
        if (!active) return;
        setHasSavedPayment(Boolean(data.id && data.accountNumber));
        paymentForm.setFieldsValue({
          bankName: data.bankName || '',
          accountName: data.accountName || '',
          accountNumber: data.accountNumber || '',
          ifsc: data.ifsc || '',
          upiId: data.upiId || '',
          paymentTermsDays: data.paymentTermsDays ?? 30,
        });
      })
      .catch((err: any) => {
        if (!active) return;
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          'Failed to load payment settings';
        const text = Array.isArray(msg) ? msg.join(', ') : String(msg);
        setPaymentError(text);
        message.error(text);
      })
      .finally(() => {
        if (active) setPaymentLoading(false);
      });
    return () => {
      active = false;
    };
  }, [section, paymentForm, message]);

  useEffect(() => {
    if (section !== 'tax') return;
    let active = true;
    setTaxLoading(true);
    taxSettingsService
      .get()
      .then((data) => {
        if (!active) return;
        taxForm.setFieldsValue({
          gstRate: data.gstRate,
          pfRate: data.pfRate,
          esiThreshold: data.esiThreshold,
          ptDefault: data.ptDefault,
          tdsRate: data.tdsRate,
        });
      })
      .catch((err: unknown) => {
        if (!active) return;
        message.error((err as { message?: string })?.message || 'Failed to load tax settings');
      })
      .finally(() => {
        if (active) setTaxLoading(false);
      });
    return () => {
      active = false;
    };
  }, [section, taxForm]);

  useEffect(() => {
    if (section !== 'users') return;
    let active = true;
    setUsersLoading(true);
    setUserStatsLoading(true);
    const extractError = (reason: unknown, fallback: string): string => {
      const err = reason as { response?: { data?: { message?: string | string[] } }; message?: string };
      const apiMsg = err?.response?.data?.message;
      if (Array.isArray(apiMsg)) return apiMsg.join(', ');
      if (typeof apiMsg === 'string' && apiMsg.trim()) return apiMsg;
      return err?.message || fallback;
    };

    Promise.allSettled([userService.list(), roleService.listRoles(), userService.listBranches(), userService.getStats()])
      .then(([usersRes, rolesRes, branchesRes, statsRes]) => {
        if (!active) return;
        if (usersRes.status === 'fulfilled') {
          setUsers(usersRes.value);
        } else {
          message.error(extractError(usersRes.reason, 'Failed to load users'));
        }
        if (rolesRes.status === 'fulfilled') {
          setAvailableRoles(rolesRes.value.roles.filter((r) => r.status === 'Active'));
        } else {
          message.error(extractError(rolesRes.reason, 'Failed to load roles'));
        }
        if (branchesRes.status === 'fulfilled') {
          setAvailableBranches(branchesRes.value);
        } else {
          message.error(extractError(branchesRes.reason, 'Failed to load branches'));
        }
        if (statsRes.status === 'fulfilled') {
          setUserStats(statsRes.value);
        }
      })
      .finally(() => {
        if (active) {
          setUsersLoading(false);
          setUserStatsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [section, message]);

  const userRoleOptions = useMemo(() => {
    const names = new Set<string>();
    availableRoles.forEach((r) => {
      if (r.name) names.add(r.name);
    });
    users.forEach((u) => {
      if (u.role) names.add(u.role);
    });
    return Array.from(names).map((name) => ({ value: name, label: name }));
  }, [availableRoles, users]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userRoleFilter !== 'ALL' && u.role !== userRoleFilter) return false;
      if (userStatusFilter !== 'ALL' && u.status !== userStatusFilter) return false;
      if (!q) return true;
      return (
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.loginId || '').toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, userRoleFilter, userStatusFilter]);

  useEffect(() => {
    if (section !== 'company') return;
    let active = true;
    setCompanyLoading(true);
    companyProfileService
      .get()
      .then((profile) => {
        if (!active) return;
        if (profile) {
          companyForm.setFieldsValue({
            companyName: profile.companyName,
            legalName: profile.legalName,
            gstin: profile.gstin ?? '',
            pan: profile.pan ?? '',
            website: profile.website ?? '',
            email: profile.email,
            phone: profile.phone,
            address: profile.address,
            city: profile.city ?? '',
            state: profile.state ?? '',
            pincode: profile.pincode ?? '',
          });
        } else {
          companyForm.resetFields();
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg =
          (err as { response?: { data?: { message?: string | string[] } }; message?: string })?.response?.data
            ?.message ||
          (err as { message?: string })?.message ||
          'Failed to load company profile';
        message.error(Array.isArray(msg) ? msg.join(', ') : msg);
      })
      .finally(() => {
        if (active) setCompanyLoading(false);
      });
    return () => {
      active = false;
    };
  }, [section, companyForm]);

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

  const refreshUserStats = async () => {
    try {
      const stats = await userService.getStats();
      setUserStats(stats);
    } catch {
      setUserStats(null);
    }
  };

  const handleAddUser = async () => {
    const vals = await userForm.validateFields();
    setUserSaving(true);
    try {
      if (editingUser) {
        const updated = await userService.update(editingUser.id, {
          name: vals.name,
          email: vals.email,
          roleId: vals.roleId,
          branchId: vals.branchId || null,
          status: vals.status,
        });
        setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
        message.success('User updated successfully');
      } else {
        const created = await userService.create({
          name: vals.name,
          email: vals.email,
          password: vals.password,
          roleId: vals.roleId,
          branchId: vals.branchId || undefined,
          status: vals.status || 'Active',
        });
        setUsers((prev) => [created, ...prev]);
        message.success('User account created');
      }
      setUserModalOpen(false);
      setEditingUser(null);
      userForm.resetFields();
      void refreshUserStats();
    } catch (err: unknown) {
      message.error((err as { message?: string })?.message || 'Failed to save user');
    } finally {
      setUserSaving(false);
    }
  };

  const handleToggleUserStatus = async (rec: BackendUserItem) => {
    const nextStatus = rec.isActive ? 'Suspended' : 'Active';
    try {
      const updated = await userService.updateStatus(rec.id, nextStatus);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      message.success(`User "${updated.name}" is now ${updated.status}`);
      void refreshUserStats();
    } catch (err: unknown) {
      message.error((err as { message?: string })?.message || 'Failed to update user status');
    }
  };

  const handleResetPassword = async () => {
    if (!resetPwUser || userSaving) return;
    setUserSaving(true);
    try {
      const res = await userService.resetPassword(resetPwUser.id);
      message.success(res?.message || `Password reset link sent to "${resetPwUser.email}"`);
      setResetPwUser(null);
    } catch (err: unknown) {
      const apiMsg = (err as { response?: { data?: { message?: string | string[] } }; message?: string })?.response?.data?.message;
      const errText = Array.isArray(apiMsg) ? apiMsg.join(', ') : apiMsg || (err as { message?: string })?.message;
      message.error(errText || 'Failed to send password reset email');
    } finally {
      setUserSaving(false);
    }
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

  const userCols: ColumnsType<BackendUserItem> = [
    {
      title: 'User ID',
      dataIndex: 'loginId',
      key: 'loginId',
      width: 120,
      render: (val: string | null, rec) => val || rec.id.slice(0, 8),
    },
    { title: 'Name', dataIndex: 'name', key: 'name' },
    { title: 'Email', dataIndex: 'email', key: 'email' },
    { title: 'Role', dataIndex: 'role', key: 'role', render: (r: string) => <Tag color="blue">{r}</Tag> },
    { title: 'Branch', dataIndex: 'branch', key: 'branch' },
    { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={s === 'Active' ? 'green' : 'red'}>{s}</Tag> },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, rec) => (
        <Space size={4}>
          <Button
            size="small"
            onClick={() => {
              setEditingUser(rec);
              userForm.setFieldsValue({
                name: rec.name,
                email: rec.email,
                roleId: rec.roleId,
                branchId: rec.branchId || undefined,
                status: rec.status,
              });
              setUserModalOpen(true);
            }}
          >
            Edit
          </Button>
          <Button size="small" onClick={() => void handleToggleUserStatus(rec)}>
            {rec.isActive ? 'Deactivate' : 'Activate'}
          </Button>
          <Button
            size="small"
            onClick={() => {
              setResetPwUser(rec);
            }}
          >
            Reset Password
          </Button>
        </Space>
      ),
    },
  ];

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
            <Button
              type="primary"
              icon={<Plus size={15} />}
              onClick={() => {
                setEditingUser(null);
                userForm.resetFields();
                userForm.setFieldsValue({ status: 'Active' });
                setUserModalOpen(true);
              }}
            >
              Add User
            </Button>
          )}
        </Space>
      </div>

      {section === 'company' && (
        <Card variant='borderless' className="reports-panel-card" title="Organization Details">
          <Spin spinning={companyLoading}>
            <Form
              form={companyForm}
              layout="vertical"
              disabled={!canEditCompanyProfile}
              onFinish={async (vals: CompanyProfileData) => {
                setCompanySaving(true);
                try {
                  const saved = await companyProfileService.upsert({
                    ...vals,
                    gstin: vals.gstin?.trim() ? vals.gstin.trim().toUpperCase() : null,
                    pan: vals.pan?.trim() ? vals.pan.trim().toUpperCase() : null,
                  });
                  companyForm.setFieldsValue({
                    ...saved,
                    gstin: saved?.gstin ?? '',
                    pan: saved?.pan ?? '',
                    website: saved?.website ?? '',
                    city: saved?.city ?? '',
                    state: saved?.state ?? '',
                    pincode: saved?.pincode ?? '',
                  });
                  message.success('Company profile saved');
                } catch (err: unknown) {
                  const msg =
                    (err as { response?: { data?: { message?: string | string[] } }; message?: string })?.response
                      ?.data?.message ||
                    (err as { message?: string })?.message ||
                    'Failed to save company profile';
                  message.error(Array.isArray(msg) ? msg.join(', ') : msg);
                } finally {
                  setCompanySaving(false);
                }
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
                  <Form.Item
                    name="gstin"
                    label="GSTIN"
                    rules={[
                      {
                        validator: (_, value) => {
                          const v = String(value || '').trim().toUpperCase();
                          if (!v) return Promise.resolve();
                          if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v)) {
                            return Promise.reject(new Error('GSTIN must be a valid 15-character code'));
                          }
                          return Promise.resolve();
                        },
                      },
                    ]}
                  >
                    <Input placeholder="Optional (15 characters)" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item
                    name="pan"
                    label="PAN Number"
                    rules={[
                      {
                        validator: (_, value) => {
                          const v = String(value || '').trim().toUpperCase();
                          if (!v) return Promise.resolve();
                          if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v)) {
                            return Promise.reject(new Error('PAN must be 10 characters (e.g. AAAAA9999A)'));
                          }
                          return Promise.resolve();
                        },
                      },
                    ]}
                  >
                    <Input placeholder="Optional (e.g. AAAAA9999A)" />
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
              {canEditCompanyProfile && (
                <Button type="primary" htmlType="submit" loading={companySaving} icon={<Save size={15} />}>
                  Save Company Profile
                </Button>
              )}
            </Form>
          </Spin>
        </Card>
      )}

      {section === 'branches' && (
        <Card variant='borderless' className="reports-panel-card" title="Active Delivery Centers & Offices">
          <Table rowKey="id" columns={branchCols} dataSource={branches} pagination={{ pageSize: 8 }} />
        </Card>
      )}

      {section === 'users' && (
        <>
          <SoftKpiCards
            loading={userStatsLoading}
            items={[
              {
                key: 'total',
                title: 'Total Users',
                value: userStats ? userStats.total : '-',
                subtitle: 'All company accounts',
                icon: Users,
              },
              {
                key: 'active',
                title: 'Active Users',
                value: userStats ? userStats.active : '-',
                subtitle: 'Enabled accounts',
                icon: UserCheck,
              },
              {
                key: 'inactive',
                title: 'Inactive Users',
                value: userStats ? userStats.inactive : '-',
                subtitle: 'Suspended accounts',
                icon: UserX,
              },
              {
                key: 'admins',
                title: 'Admins',
                value: userStats ? userStats.admins : '-',
                subtitle: 'Admin & Super Admin',
                icon: ShieldCheck,
              },
            ]}
          />
          <Card variant='borderless' className="reports-panel-card" title="ERP User Accounts">
          <Space wrap style={{ marginBottom: 16 }}>
            <Input
              allowClear
              prefix={<Search size={14} />}
              placeholder="Search by name, email, or login ID"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              style={{ width: 280 }}
            />
            <Select
              value={userRoleFilter}
              onChange={setUserRoleFilter}
              style={{ width: 180 }}
              options={[{ value: 'ALL', label: 'All Roles' }, ...userRoleOptions]}
            />
            <Select
              value={userStatusFilter}
              onChange={setUserStatusFilter}
              style={{ width: 150 }}
              options={[
                { value: 'ALL', label: 'All Statuses' },
                { value: 'Active', label: 'Active' },
                { value: 'Suspended', label: 'Suspended' },
              ]}
            />
          </Space>
          <Table rowKey="id" loading={usersLoading} columns={userCols} dataSource={filteredUsers} pagination={{ pageSize: 8 }} />
        </Card>
        </>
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
          <Spin spinning={taxLoading}>
            <Form
              form={taxForm}
              layout="vertical"
              onFinish={async (vals: TaxSettingsData) => {
                setTaxSaving(true);
                try {
                  const saved = await taxSettingsService.upsert({
                    gstRate: Number(vals.gstRate),
                    pfRate: Number(vals.pfRate),
                    esiThreshold: Number(vals.esiThreshold),
                    ptDefault: Number(vals.ptDefault),
                    tdsRate: Number(vals.tdsRate),
                  });
                  taxForm.setFieldsValue(saved);
                  message.success('Tax & statutory settings saved');
                } catch (err: unknown) {
                  message.error((err as { message?: string })?.message || 'Failed to save tax settings');
                } finally {
                  setTaxSaving(false);
                }
              }}
            >
              <Row gutter={16}>
                <Col xs={24} md={8}><Form.Item name="gstRate" label="Default GST (%)" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} min={0} max={40} /></Form.Item></Col>
                <Col xs={24} md={8}><Form.Item name="pfRate" label="Employer PF (%)" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} min={0} max={20} /></Form.Item></Col>
                <Col xs={24} md={8}><Form.Item name="esiThreshold" label="ESI Gross Threshold (INR)" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
                <Col xs={24} md={8}><Form.Item name="ptDefault" label="Professional Tax (INR/mo)" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
                <Col xs={24} md={8}><Form.Item name="tdsRate" label="Default TDS (%)" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} min={0} max={30} /></Form.Item></Col>
              </Row>
              <Button type="primary" htmlType="submit" loading={taxSaving} icon={<Save size={15} />}>Save Tax Settings</Button>
            </Form>
          </Spin>
        </Card>
      )}

      {section === 'payments' && (
        <Card variant='borderless' className="reports-panel-card" title="Corporate Bank & Payment Settings">
          {paymentError && (
            <Alert
              type="error"
              showIcon
              title={paymentError}
              style={{ marginBottom: 16 }}
            />
          )}
          <Spin spinning={paymentLoading}>
            <Form
              form={paymentForm}
              layout="vertical"
              onFinish={async (vals: PaymentSettingsData) => {
                setPaymentSaving(true);
                setPaymentError(null);
                try {
                  const saved = await paymentSettingsService.upsert({
                    bankName: vals.bankName,
                    accountName: vals.accountName,
                    accountNumber: vals.accountNumber || '',
                    ifsc: vals.ifsc,
                    upiId: vals.upiId || '',
                    paymentTermsDays: Number(vals.paymentTermsDays ?? 30),
                  });
                  setHasSavedPayment(Boolean(saved.id && saved.accountNumber));
                  paymentForm.setFieldsValue(saved);
                  message.success('Payment settings saved');
                } catch (err: any) {
                  const msg =
                    err?.response?.data?.message ||
                    err?.message ||
                    'Failed to save payment settings';
                  const text = Array.isArray(msg) ? msg.join(', ') : String(msg);
                  setPaymentError(text);
                  message.error(text);
                } finally {
                  setPaymentSaving(false);
                }
              }}
            >
              <Row gutter={16}>
                <Col xs={24} md={12}><Form.Item name="bankName" label="Bank Name" rules={[{ required: true }]}><Input /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item name="accountName" label="Account Holder Name" rules={[{ required: true }]}><Input /></Form.Item></Col>
                <Col xs={24} md={8}><Form.Item name="accountNumber" label="Account Number" rules={hasSavedPayment ? [] : [{ required: true }]}><Input /></Form.Item></Col>
                <Col xs={24} md={8}><Form.Item name="ifsc" label="IFSC Code" rules={[{ required: true }]}><Input /></Form.Item></Col>
                <Col xs={24} md={8}><Form.Item name="upiId" label="Corporate UPI ID"><Input /></Form.Item></Col>
                <Col xs={24} md={8}><Form.Item name="paymentTermsDays" label="Default Payment Terms (Days)" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} min={0} precision={0} /></Form.Item></Col>
              </Row>
              <Button type="primary" htmlType="submit" loading={paymentSaving} icon={<Save size={15} />}>Save Payment Settings</Button>
            </Form>
          </Spin>
        </Card>
      )}

      {section === 'notifications' && (
        <Card variant='borderless' className="reports-panel-card" title="Notification Preferences">
          <Spin spinning={notifLoading}>
            <Form
              form={notifForm}
              layout="vertical"
              onFinish={async (vals: NotificationSettingsData) => {
                setNotifSaving(true);
                try {
                  const saved = await notificationSettingsService.upsert({
                    emailAlerts: Boolean(vals.emailAlerts),
                    inAppAlerts: Boolean(vals.inAppAlerts),
                    overduePayments: Boolean(vals.overduePayments),
                    leaveApprovals: Boolean(vals.leaveApprovals),
                    contractRenewals: Boolean(vals.contractRenewals),
                  });
                  notifForm.setFieldsValue(saved);
                  message.success('Notification preferences saved');
                } catch (err: unknown) {
                  message.error((err as { message?: string })?.message || 'Failed to save notification preferences');
                } finally {
                  setNotifSaving(false);
                }
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 520, marginBottom: 20 }}>
                {[
                  { name: 'emailAlerts', label: 'Email Notifications' },
                  { name: 'inAppAlerts', label: 'In-App Bell Alerts' },
                  { name: 'overduePayments', label: 'Overdue Payment Reminders' },
                  { name: 'leaveApprovals', label: 'Leave & Attendance Approvals' },
                  { name: 'contractRenewals', label: 'Contract Renewal Alerts' },
                ].map((item) => (
                  <div
                    key={item.name}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 16,
                      padding: '8px 0',
                      borderBottom: '1px solid #f1f5f9',
                    }}
                  >
                    <Text style={{ flex: 1, whiteSpace: 'normal', wordBreak: 'break-word' }}>{item.label}</Text>
                    <Form.Item name={item.name} valuePropName="checked" style={{ marginBottom: 0 }}>
                      <Switch />
                    </Form.Item>
                  </div>
                ))}
              </div>
              <Button type="primary" htmlType="submit" loading={notifSaving} icon={<Save size={15} />}>Save Preferences</Button>
            </Form>
          </Spin>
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
              onChange={(e) => {
                setAuditPage(1);
                setAuditSearch(e.target.value);
              }}
              style={{ width: 240 }}
            />
          }
        >
          <Table
            rowKey="id"
            loading={auditLoading}
            dataSource={auditLogs}
            locale={{ emptyText: 'No audit logs recorded yet' }}
            pagination={{
              current: auditPage,
              pageSize: 8,
              total: auditTotal,
              onChange: (page) => setAuditPage(page),
            }}
            columns={[
              {
                title: 'Timestamp',
                dataIndex: 'timestamp',
                key: 'timestamp',
                width: 180,
                render: (ts: string) => new Date(ts).toLocaleString(),
              },
              { title: 'User', dataIndex: 'user', key: 'user' },
              { title: 'Module', dataIndex: 'module', key: 'module', render: (m: string) => <Tag color="blue">{m}</Tag> },
              { title: 'Action', dataIndex: 'action', key: 'action' },
              { title: 'Details', dataIndex: 'details', key: 'details' },
            ]}
          />
        </Card>
      )}

      <Modal open={branchModalOpen} title="Add Branch" onCancel={() => setBranchModalOpen(false)} onOk={handleAddBranch} forceRender>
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

      <Modal
        open={userModalOpen}
        title={editingUser ? `Edit User: ${editingUser.name}` : 'Add User'}
        confirmLoading={userSaving}
        onCancel={() => {
          setUserModalOpen(false);
          setEditingUser(null);
          userForm.resetFields();
        }}
        onOk={handleAddUser}
        forceRender
      >
        <Form form={userForm} layout="vertical" initialValues={{ status: 'Active' }}>
          <Form.Item name="name" label="Full Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
            <Input />
          </Form.Item>
          {!editingUser && (
            <Form.Item
              name="password"
              label="Password"
              rules={[
                { required: true, message: 'Password is required' },
                { min: 8, message: 'Password must be at least 8 characters' },
              ]}
            >
              <Input.Password />
            </Form.Item>
          )}
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="roleId" label="Role" rules={[{ required: true, message: 'Role is required' }]}>
                <Select
                  placeholder="Select role"
                  options={availableRoles.map((r) => ({ value: r.id, label: r.name }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="branchId" label="Branch">
                <Select
                  allowClear
                  placeholder="Select branch"
                  options={availableBranches.map((b) => ({ value: b.id, label: b.name }))}
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="status" label="Status">
            <Select options={[{ value: 'Active', label: 'Active' }, { value: 'Suspended', label: 'Suspended' }]} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={Boolean(resetPwUser)}
        title={resetPwUser ? `Send Password Reset Link: ${resetPwUser.name}` : 'Send Password Reset Link'}
        confirmLoading={userSaving}
        okText="Send Reset Link"
        okButtonProps={{ disabled: userSaving }}
        cancelButtonProps={{ disabled: userSaving }}
        onCancel={() => {
          if (!userSaving) setResetPwUser(null);
        }}
        onOk={handleResetPassword}
        destroyOnHidden
      >
        {resetPwUser && (
          <Space orientation="vertical" size="small" style={{ width: '100%' }}>
            <Text>
              Send a password reset link to <strong>{resetPwUser.email}</strong>?
            </Text>
            <Text type="secondary">
              The link expires in 30 minutes, works only once, and cancels any previous reset link.
            </Text>
          </Space>
        )}
      </Modal>
    </div>
  );
};

export default SettingsPage;
