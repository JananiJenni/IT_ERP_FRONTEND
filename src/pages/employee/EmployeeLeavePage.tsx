import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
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
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs, { type Dayjs } from 'dayjs';
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck,
  Plus,
  Search,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../services/apiClient';
import { safeStorage } from '../../utils/safeStorage';
import '../reports/ReportsAnalyticsPage.css';

const { Title, Text } = Typography;

type LeaveCategory = 'Casual Leave (CL)' | 'Sick Leave (SL)' | 'Earned Leave (EL)' | 'Unpaid Leave (LOP)';
type LeaveStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

interface LeavePolicyQuota {
  type: LeaveCategory;
  entitlement: number;
  accrued: number;
  carryForward: number;
  isPaid: boolean;
}

interface LeaveApplication {
  id: string;
  appliedDate: string;
  leaveType: LeaveCategory;
  fromDate: string;
  toDate: string;
  days: number;
  durationType: 'Full Day' | 'First Half' | 'Second Half';
  reason: string;
  documentRef?: string;
  emergencyContact?: string;
  status: LeaveStatus;
  approvedBy?: string;
  rejectionReason?: string;
  hrComments?: string;
}

const COMPANY_HOLIDAYS = new Set([
  '2026-01-01',
  '2026-01-26',
  '2026-05-01',
  '2026-08-15',
  '2026-10-02',
  '2026-11-08',
  '2026-12-25',
]);

const LEAVE_POLICIES: LeavePolicyQuota[] = [
  { type: 'Casual Leave (CL)', entitlement: 12, accrued: 0, carryForward: 0, isPaid: true },
  { type: 'Sick Leave (SL)', entitlement: 8, accrued: 0, carryForward: 0, isPaid: true },
  { type: 'Earned Leave (EL)', entitlement: 12, accrued: 3, carryForward: 5, isPaid: true },
  { type: 'Unpaid Leave (LOP)', entitlement: 0, accrued: 0, carryForward: 0, isPaid: false },
];

const SEED_LEAVES: LeaveApplication[] = [
  {
    id: 'LV-101',
    appliedDate: '2026-12-08',
    leaveType: 'Casual Leave (CL)',
    fromDate: '2026-12-18',
    toDate: '2026-12-18',
    days: 1,
    durationType: 'Full Day',
    reason: 'Family function in Coimbatore',
    status: 'Pending',
  },
  {
    id: 'LV-094',
    appliedDate: '2026-11-28',
    leaveType: 'Unpaid Leave (LOP)',
    fromDate: '2026-12-03',
    toDate: '2026-12-03',
    days: 1,
    durationType: 'Full Day',
    reason: 'Personal travel — exhausted monthly CL quota',
    status: 'Approved',
    approvedBy: 'Priya Nair',
    hrComments: 'Reflected as 1 LOP day in Dec payroll',
  },
  {
    id: 'LV-088',
    appliedDate: '2026-11-10',
    leaveType: 'Sick Leave (SL)',
    fromDate: '2026-11-12',
    toDate: '2026-11-13',
    days: 2,
    durationType: 'Full Day',
    reason: 'Viral fever & medical rest',
    documentRef: 'Medical_Cert_Nov2026.pdf',
    status: 'Approved',
    approvedBy: 'Priya Nair',
    hrComments: 'Medical certificate verified',
  },
  {
    id: 'LV-075',
    appliedDate: '2026-10-05',
    leaveType: 'Earned Leave (EL)',
    fromDate: '2026-10-14',
    toDate: '2026-10-16',
    days: 3,
    durationType: 'Full Day',
    reason: 'Planned annual vacation',
    status: 'Approved',
    approvedBy: 'Priya Nair',
    hrComments: 'Approved with handover to Vikram',
  },
  {
    id: 'LV-062',
    appliedDate: '2026-09-12',
    leaveType: 'Casual Leave (CL)',
    fromDate: '2026-09-15',
    toDate: '2026-09-16',
    days: 2,
    durationType: 'Full Day',
    reason: 'Personal work',
    status: 'Rejected',
    approvedBy: 'Priya Nair',
    rejectionReason: 'Release freeze week — critical sprint deployment',
  },
];

const calculateWorkingLeaveDays = (from: Dayjs | null, to: Dayjs | null, durationType: string): number => {
  if (!from || !to || to.isBefore(from, 'day')) return 0;
  let count = 0;
  let cursor = from.startOf('day');
  const end = to.startOf('day');
  let guard = 0;
  while (!cursor.isAfter(end, 'day') && guard < 366) {
    guard += 1;
    const dow = cursor.day();
    const key = cursor.format('YYYY-MM-DD');
    if (dow !== 0 && dow !== 6 && !COMPANY_HOLIDAYS.has(key)) {
      count += 1;
    }
    cursor = cursor.add(1, 'day');
  }
  if (durationType !== 'Full Day' && count > 0) {
    return 0.5;
  }
  return count;
};

export const EmployeeLeavePage: React.FC = () => {
  const { user } = useAuth();
  const storageKey = `emp_leave_portal_${user?.id || 'self'}_v1`;
  const [leaves, setLeaves] = useState<LeaveApplication[]>(() => safeStorage.getItem(storageKey, SEED_LEAVES));
  const [apiConnected, setApiConnected] = useState(false);

  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [searchText, setSearchText] = useState<string>('');
  const [applyOpen, setApplyOpen] = useState(false);
  const [computedDays, setComputedDays] = useState(0);
  const [watchedType, setWatchedType] = useState<LeaveCategory>('Casual Leave (CL)');
  const [form] = Form.useForm();

  useEffect(() => {
    if (!import.meta.env.VITE_API_URL) return;
    let mounted = true;
    apiClient
      .get('/employee/leaves')
      .then((res) => {
        const data = res?.data?.data || res?.data;
        if (mounted && Array.isArray(data)) {
          setLeaves(data as LeaveApplication[]);
          setApiConnected(true);
        }
      })
      .catch(() => {
        // Frontend-only fallback
      });
    return () => {
      mounted = false;
    };
  }, []);

  const persist = (next: LeaveApplication[]) => {
    setLeaves(next);
    safeStorage.setItem(storageKey, next);
  };

  const policyBalances = useMemo(() => {
    return LEAVE_POLICIES.map((pol) => {
      const approvedUsed = leaves
        .filter((l) => l.leaveType === pol.type && l.status === 'Approved')
        .reduce((s, l) => s + l.days, 0);
      const pendingDays = leaves
        .filter((l) => l.leaveType === pol.type && l.status === 'Pending')
        .reduce((s, l) => s + l.days, 0);
      const totalEligible = pol.entitlement + pol.accrued + pol.carryForward;
      const remaining = pol.isPaid ? Math.max(0, totalEligible - approvedUsed) : 0;
      return {
        ...pol,
        totalEligible,
        approvedUsed,
        pendingDays,
        remaining,
      };
    });
  }, [leaves]);

  const summary = useMemo(() => {
    const paidPolicies = policyBalances.filter((p) => p.isPaid);
    const totalAnnualEntitlement = paidPolicies.reduce((s, p) => s + p.totalEligible, 0);
    const paidUsed = paidPolicies.reduce((s, p) => s + p.approvedUsed, 0);
    const paidRemaining = paidPolicies.reduce((s, p) => s + p.remaining, 0);
    const lopTaken = policyBalances.find((p) => !p.isPaid)?.approvedUsed || 0;
    const pendingCount = leaves.filter((l) => l.status === 'Pending').length;
    const approvedDays = leaves.filter((l) => l.status === 'Approved').reduce((s, l) => s + l.days, 0);
    const rejectedCount = leaves.filter((l) => l.status === 'Rejected').length;
    return { totalAnnualEntitlement, paidUsed, paidRemaining, lopTaken, pendingCount, approvedDays, rejectedCount };
  }, [policyBalances, leaves]);

  const filteredLeaves = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return leaves.filter((l) => {
      if (typeFilter !== 'all' && l.leaveType !== typeFilter) return false;
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (monthFilter !== 'all' && !l.fromDate.startsWith(monthFilter)) return false;
      if (q && !l.reason.toLowerCase().includes(q) && !l.leaveType.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [leaves, typeFilter, statusFilter, monthFilter, searchText]);

  const handleApplyLeave = async () => {
    let vals: any;
    try {
      vals = await form.validateFields();
    } catch {
      message.error('Please fill all required fields (From Date, To Date, Leave Reason).');
      return;
    }
    if (computedDays <= 0) {
      message.error('Selected dates contain no working days (or To Date is before From Date).');
      return;
    }
    const bal = policyBalances.find((p) => p.type === vals.leaveType);
    if (bal && bal.isPaid && computedDays > bal.remaining) {
      message.error(`Insufficient ${vals.leaveType} balance. Remaining: ${bal.remaining} day(s).`);
      return;
    }
    const newLeave: LeaveApplication = {
      id: `LV-${Math.floor(200 + Math.random() * 700)}`,
      appliedDate: dayjs().format('YYYY-MM-DD'),
      leaveType: vals.leaveType,
      fromDate: dayjs(vals.fromDate).format('YYYY-MM-DD'),
      toDate: dayjs(vals.toDate).format('YYYY-MM-DD'),
      days: computedDays,
      durationType: vals.durationType,
      reason: vals.reason,
      documentRef: vals.documentRef,
      emergencyContact: vals.emergencyContact,
      status: 'Pending',
    };
    if (import.meta.env.VITE_API_URL) {
      try {
        await apiClient.post('/employee/leaves/apply', newLeave);
      } catch {
        // Frontend-only fallback
      }
    }
    persist([newLeave, ...leaves]);
    setApplyOpen(false);
    setComputedDays(0);
    form.resetFields();
    message.success(`Leave request for ${computedDays} day(s) submitted`);
  };

  const handleCancelLeave = (rec: LeaveApplication) => {
    Modal.confirm({
      title: `Cancel leave request ${rec.id}?`,
      content: 'Your leave request will be marked Cancelled and balance will remain intact.',
      okText: 'Cancel Leave',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await apiClient.post(`/employee/leaves/${rec.id}/cancel`);
        } catch {
          // Frontend-only fallback
        }
        persist(leaves.map((l) => (l.id === rec.id ? { ...l, status: 'Cancelled' } : l)));
        message.success('Leave request cancelled');
      },
    });
  };

  const columns: ColumnsType<LeaveApplication> = [
    { title: 'Applied On', dataIndex: 'appliedDate', key: 'appliedDate', width: 120, render: (d: string) => <span style={{ whiteSpace: 'nowrap' }}>{d}</span> },
    { title: 'Leave Type', dataIndex: 'leaveType', key: 'leaveType', width: 170, render: (t: string) => <Tag color="blue" style={{ whiteSpace: 'nowrap' }}>{t}</Tag> },
    { title: 'From', dataIndex: 'fromDate', key: 'fromDate', width: 115, render: (d: string) => <span style={{ whiteSpace: 'nowrap' }}>{d}</span> },
    { title: 'To', dataIndex: 'toDate', key: 'toDate', width: 115, render: (d: string) => <span style={{ whiteSpace: 'nowrap' }}>{d}</span> },
    { title: 'Days', dataIndex: 'days', key: 'days', width: 75 },
    { title: 'Mode', dataIndex: 'durationType', key: 'durationType', width: 110, render: (m: string) => <span style={{ whiteSpace: 'nowrap' }}>{m}</span> },
    { title: 'Reason', dataIndex: 'reason', key: 'reason', width: 200, ellipsis: true },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (s: LeaveStatus) => {
        const color = s === 'Approved' ? 'green' : s === 'Rejected' ? 'red' : s === 'Pending' ? 'orange' : 'default';
        return <Tag color={color}>{s}</Tag>;
      },
    },
    {
      title: 'HR / Approval Notes',
      key: 'notes',
      width: 240,
      ellipsis: true,
      render: (_, r) => r.rejectionReason || r.hrComments || (r.approvedBy ? `Approved by ${r.approvedBy}` : 'Awaiting review'),
    },
  ];

  return (
    <div className="reports-module">
      <div className="reports-hero">
        <div>
          <div className="reports-hero__eyebrow">EMPLOYEE SELF-SERVICE / MY LEAVE</div>
          <Title level={2} className="reports-hero__title">My Leave Management</Title>
          <div className="reports-hero__subtitle">
            View policy-based leave balances, apply for leave (excluding weekends &amp; holidays), and track approvals.
          </div>
        </div>
        <Space className="reports-hero__actions">
          <Button type="primary" icon={<Plus size={15} />} onClick={() => setApplyOpen(true)}>
            Apply for Leave
          </Button>
        </Space>
      </div>

      {applyOpen && (
        <Card
          title="Apply for Leave"
          variant="borderless"
          className="reports-panel-card"
          extra={<Button size="small" onClick={() => setApplyOpen(false)}>Close</Button>}
        >
          <Form
            form={form}
            layout="vertical"
            initialValues={{ leaveType: 'Casual Leave (CL)', durationType: 'Full Day' }}
            onValuesChange={(_, allValues) => {
              if (allValues.leaveType) setWatchedType(allValues.leaveType);
              setComputedDays(
                calculateWorkingLeaveDays(
                  allValues.fromDate ? dayjs(allValues.fromDate) : null,
                  allValues.toDate ? dayjs(allValues.toDate) : null,
                  allValues.durationType || 'Full Day',
                ),
              );
            }}
          >
            <Row gutter={12}>
              <Col xs={24} md={8}>
                <Form.Item name="leaveType" label="Leave Type" rules={[{ required: true }]}>
                  <Select options={LEAVE_POLICIES.map((p) => ({ value: p.type, label: p.type }))} />
                </Form.Item>
              </Col>
              <Col xs={24} md={4}>
                <Form.Item name="durationType" label="Day Option" rules={[{ required: true }]}>
                  <Select
                    options={[
                      { value: 'Full Day', label: 'Full Day' },
                      { value: 'First Half', label: 'First Half (0.5)' },
                      { value: 'Second Half', label: 'Second Half (0.5)' },
                    ]}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={6}>
                <Form.Item name="fromDate" label="From Date" rules={[{ required: true }]}>
                  <Input type="date" />
                </Form.Item>
              </Col>
              <Col xs={24} md={6}>
                <Form.Item name="toDate" label="To Date" rules={[{ required: true }]}>
                  <Input type="date" />
                </Form.Item>
              </Col>
            </Row>
            <Alert
              type="info"
              showIcon
              icon={<FileCheck size={15} />}
              style={{ marginBottom: 12 }}
              title={`Calculated Working Leave Days: ${computedDays} day(s) (weekends & company holidays excluded)`}
              description={
                watchedType
                  ? `Available ${watchedType} balance: ${policyBalances.find((b) => b.type === watchedType)?.remaining ?? 'LOP'} day(s)`
                  : undefined
              }
            />
            <Form.Item name="reason" label="Leave Reason" rules={[{ required: true, message: 'Reason is required' }]}>
              <Input.TextArea rows={2} placeholder="Explain the reason for leave..." />
            </Form.Item>
            <Row gutter={12}>
              <Col xs={24} md={12}>
                <Form.Item name="documentRef" label="Supporting Document / Medical Cert">
                  <Input placeholder="e.g. Medical_Cert.pdf" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="emergencyContact" label="Emergency Contact">
                  <Input placeholder="+91 98..." />
                </Form.Item>
              </Col>
            </Row>
            <Space>
              <Button onClick={() => setApplyOpen(false)}>Cancel</Button>
              <Button type="primary" onClick={() => void handleApplyLeave()}>Submit Leave Request</Button>
            </Space>
          </Form>
        </Card>
      )}

      {!apiConnected && (
        <Alert
          type="info"
          showIcon
          title="Policy-Calculated Leave Ledger (Frontend Mode)"
          description="Remaining balances are calculated dynamically from entitlement + accrued - approved used (pending requests are tracked separately without double deduction)."
          style={{ borderRadius: 12 }}
        />
      )}

      <Row gutter={[14, 14]}>
        <Col xs={24} sm={12} lg={6}>
          <Card variant="borderless" className="reports-kpi-card">
            <Space style={{ width: '100%', justifyContent: 'space-between' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Annual Paid Entitlement</Text>
                <Title level={3} style={{ margin: '4px 0 0', color: '#0b1b3f' }}>{summary.totalAnnualEntitlement} Days</Title>
              </div>
              <div className="reports-kpi-card__icon" style={{ color: '#2f5bea' }}><Calendar size={18} /></div>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant="borderless" className="reports-kpi-card">
            <Space style={{ width: '100%', justifyContent: 'space-between' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Paid Leave Remaining</Text>
                <Title level={3} style={{ margin: '4px 0 0', color: '#16a34a' }}>{summary.paidRemaining} Days</Title>
                <Text type="secondary" style={{ fontSize: 12 }}>{summary.paidUsed} paid used</Text>
              </div>
              <div className="reports-kpi-card__icon" style={{ color: '#16a34a' }}><CheckCircle2 size={18} /></div>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant="borderless" className="reports-kpi-card">
            <Space style={{ width: '100%', justifyContent: 'space-between' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Pending / Rejected</Text>
                <Title level={3} style={{ margin: '4px 0 0', color: '#d97706' }}>{summary.pendingCount} / {summary.rejectedCount}</Title>
                <Text type="secondary" style={{ fontSize: 12 }}>{summary.approvedDays} total approved days</Text>
              </div>
              <div className="reports-kpi-card__icon" style={{ color: '#d97706' }}><Clock size={18} /></div>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant="borderless" className="reports-kpi-card">
            <Space style={{ width: '100%', justifyContent: 'space-between' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Unpaid Leave (LOP)</Text>
                <Title level={3} style={{ margin: '4px 0 0', color: '#dc2626' }}>{summary.lopTaken} Days</Title>
                <Text type="secondary" style={{ fontSize: 12 }}>Reflected in payroll</Text>
              </div>
              <div className="reports-kpi-card__icon" style={{ color: '#dc2626' }}><XCircle size={18} /></div>
            </Space>
          </Card>
        </Col>
      </Row>

      <Card title="Category-wise Leave Balance & Policy" variant="borderless" className="reports-panel-card">
        <Table
          rowKey="type"
          pagination={false}
          scroll={{ x: 960 }}
          dataSource={policyBalances}
          columns={[
            { title: 'Leave Type', dataIndex: 'type', key: 'type', width: 200, render: (t: string) => <Text strong style={{ whiteSpace: 'nowrap' }}>{t}</Text> },
            { title: 'Entitlement', dataIndex: 'entitlement', key: 'entitlement', width: 110, align: 'center' },
            { title: 'Accrued + Carry Fwd', key: 'acc', width: 160, align: 'center', render: (_, r) => r.accrued + r.carryForward },
            { title: 'Approved Used', dataIndex: 'approvedUsed', key: 'approvedUsed', width: 130, align: 'center' },
            { title: 'Pending (Not Deducted)', dataIndex: 'pendingDays', key: 'pendingDays', width: 170, align: 'center', render: (v: number) => <Tag color="orange">{v}</Tag> },
            {
              title: 'Remaining Balance',
              key: 'rem',
              width: 150,
              align: 'center',
              render: (_, r) => (r.isPaid ? <Tag color="green" style={{ whiteSpace: 'nowrap' }}>{r.remaining} Days</Tag> : <Tag color="red" style={{ whiteSpace: 'nowrap' }}>LOP Tracked</Tag>),
            },
            {
              title: 'Usage',
              key: 'usage',
              width: 160,
              render: (_, r) =>
                r.isPaid ? (
                  <Progress percent={Math.round((r.approvedUsed / Math.max(r.totalEligible, 1)) * 100)} size="small" strokeColor="#2f5bea" />
                ) : (
                  <Text type="secondary">—</Text>
                ),
            },
          ]}
        />
      </Card>

      <div className="reports-filter-bar">
        <Space wrap size="middle">
          <Input
            allowClear
            prefix={<Search size={14} />}
            placeholder="Search leave reason or type..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: 230 }}
          />
          <Select
            value={typeFilter}
            onChange={setTypeFilter}
            style={{ width: 190 }}
            options={[{ value: 'all', label: 'All Leave Types' }, ...LEAVE_POLICIES.map((p) => ({ value: p.type, label: p.type }))]}
          />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 160 }}
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'Pending', label: 'Pending' },
              { value: 'Approved', label: 'Approved' },
              { value: 'Rejected', label: 'Rejected' },
              { value: 'Cancelled', label: 'Cancelled' },
            ]}
          />
          <Select
            value={monthFilter}
            onChange={setMonthFilter}
            style={{ width: 160 }}
            options={[
              { value: 'all', label: 'All Months' },
              { value: '2026-12', label: 'Dec 2026' },
              { value: '2026-11', label: 'Nov 2026' },
              { value: '2026-10', label: 'Oct 2026' },
              { value: '2026-09', label: 'Sep 2026' },
            ]}
          />
        </Space>
      </div>

      <Card title="Leave Application History" variant="borderless" className="reports-panel-card">
        <Table rowKey="id" columns={columns} dataSource={filteredLeaves} pagination={{ pageSize: 8 }} scroll={{ x: 1250 }} />
      </Card>

    </div>
  );
};

export default EmployeeLeavePage;
