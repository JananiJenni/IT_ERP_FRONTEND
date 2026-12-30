import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  App as AntdApp,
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
  Upload,
  Tag,
  Typography,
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
  const { message, modal } = AntdApp.useApp();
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
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [backendBalances, setBackendBalances] = useState<any[] | null>(null);
  const [publishedHolidays, setPublishedHolidays] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [rejectionModal, setRejectionModal] = useState<any | null>(null);
  const [form] = Form.useForm();
  const watchedDuration = Form.useWatch('durationType', form);
  const isHalfDay = watchedDuration === 'First Half' || watchedDuration === 'Second Half';

  const mapBackendStatus = (s: string): LeaveStatus => {
    const up = (s || '').toUpperCase();
    if (up === 'APPROVED') return 'Approved';
    if (up === 'REJECTED') return 'Rejected';
    if (up === 'CANCELLED') return 'Cancelled';
    return 'Pending';
  };

  const loadLeaveData = async () => {
    try {
      const [leavesRes, balRes, holRes] = await Promise.all([
        apiClient.get('/employee/leaves'),
        apiClient.get('/employee/leaves/balances'),
        apiClient.get('/employee/holidays').catch(() => ({ data: [] })),
      ]);
      const rawLeaves = leavesRes?.data?.data || leavesRes?.data;
      if (Array.isArray(rawLeaves)) {
        const mapped: LeaveApplication[] = rawLeaves.map((r: any) => ({
          id: r.id,
          appliedDate: r.createdAt ? dayjs(r.createdAt).format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
          leaveType: r.leaveType,
          fromDate: r.startDate ? dayjs(r.startDate).format('YYYY-MM-DD') : '',
          toDate: r.endDate ? dayjs(r.endDate).format('YYYY-MM-DD') : '',
          days: Number(r.days || 0),
          durationType: r.durationType || 'Full Day',
          reason: r.reason || '',
          documentRef: r.documentName || undefined,
          emergencyContact: r.emergencyContact || undefined,
          status: mapBackendStatus(r.status),
          rejectionReason: r.rejectReason || undefined,
          approvedBy: r.approvedByName || '--',
          hrComments: r.reviewedAt ? dayjs(r.reviewedAt).format('YYYY-MM-DD') : '--',
        }));
        setLeaves(mapped);
        setApiConnected(true);
      }
      const rawBal = balRes?.data?.data || balRes?.data;
      if (Array.isArray(rawBal)) {
        setBackendBalances(rawBal);
      }
      const rawHol = holRes?.data?.data || holRes?.data;
      if (Array.isArray(rawHol)) {
        setPublishedHolidays(rawHol);
      }
    } catch {
      // Keep existing state if offline
    }
  };

  useEffect(() => {
    void loadLeaveData();
  }, []);

  const persist = (next: LeaveApplication[]) => {
    setLeaves(next);
    safeStorage.setItem(storageKey, next);
  };

  const policyBalances = useMemo(() => {
    return LEAVE_POLICIES.map((pol) => {
      const serverBal = backendBalances?.find((b: any) => b.type === pol.type);
      if (serverBal) {
        return {
          ...pol,
          entitlement: Number(serverBal.annualQuota ?? pol.entitlement),
          accrued: 0,
          carryForward: 0,
          totalEligible: Number(serverBal.annualQuota ?? 0),
          approvedUsed: Number(serverBal.used ?? 0),
          pendingDays: Number(serverBal.pending ?? 0),
          remaining: Number(serverBal.remaining ?? 0),
        };
      }
      const approvedUsed = leaves
        .filter((l) => l.leaveType === pol.type && l.status === 'Approved')
        .reduce((s, l) => s + l.days, 0);
      const pendingDays = leaves
        .filter((l) => l.leaveType === pol.type && l.status === 'Pending')
        .reduce((s, l) => s + l.days, 0);
      const totalEligible = pol.entitlement + pol.accrued + pol.carryForward;
      const remaining = pol.isPaid ? Math.max(0, totalEligible - approvedUsed - pendingDays) : 0;
      return {
        ...pol,
        totalEligible,
        approvedUsed,
        pendingDays,
        remaining,
      };
    });
  }, [leaves, backendBalances]);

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
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('leaveType', vals.leaveType);
      fd.append('durationType', vals.durationType || 'Full Day');
      fd.append('startDate', dayjs(vals.fromDate).format('YYYY-MM-DD'));
      fd.append('endDate', dayjs(vals.toDate).format('YYYY-MM-DD'));
      fd.append('days', String(computedDays));
      fd.append('reason', vals.reason);
      if (vals.emergencyContact) fd.append('emergencyContact', vals.emergencyContact);
      const uploadFile = vals.documentRef?.[0]?.originFileObj || selectedFile;
      if (uploadFile) fd.append('document', uploadFile);

      await apiClient.post('/employee/leaves/apply', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await loadLeaveData();
      setApplyOpen(false);
      setComputedDays(0);
      setSelectedFile(null);
      form.resetFields();
      message.success(`Leave request for ${computedDays} day(s) submitted`);
    } catch (err: any) {
      message.error(err?.response?.data?.message || err?.message || 'Failed to submit leave request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelLeave = (rec: LeaveApplication) => {
    modal.confirm({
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
    {
      title: 'Leave Type',
      dataIndex: 'leaveType',
      key: 'leaveType',
      width: 220,
      render: (t: string) => (
        <Tag
          color={t.includes('(Company Holiday)') ? 'purple' : 'blue'}
          style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'inline-block', verticalAlign: 'middle' }}
        >
          {t}
        </Tag>
      ),
    },
    { title: 'From', dataIndex: 'fromDate', key: 'fromDate', width: 115, render: (d: string) => <span style={{ whiteSpace: 'nowrap' }}>{d}</span> },
    { title: 'To', dataIndex: 'toDate', key: 'toDate', width: 115, render: (d: string) => <span style={{ whiteSpace: 'nowrap' }}>{d}</span> },
    { title: 'Days', dataIndex: 'days', key: 'days', width: 75 },
    { title: 'Mode', dataIndex: 'durationType', key: 'durationType', width: 110, render: (m: string) => <span style={{ whiteSpace: 'nowrap' }}>{m}</span> },
    { title: 'Reason', dataIndex: 'reason', key: 'reason', width: 200, ellipsis: true },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 160,
      render: (s: LeaveStatus, r: LeaveApplication) => {
        const color = s === 'Approved' ? 'green' : s === 'Rejected' ? 'red' : s === 'Pending' ? 'orange' : 'default';
        return (
          <Tag
            color={color}
            style={s === 'Rejected' ? { cursor: 'pointer' } : undefined}
            onClick={s === 'Rejected' ? () => setRejectionModal(r) : undefined}
          >
            {s}
          </Tag>
        );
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

      <Modal
        title="Apply for Leave"
        open={applyOpen}
        onCancel={() => setApplyOpen(false)}
        footer={null}
        width={720}
        transitionName=""
        maskTransitionName=""
      >
          <Form
            form={form}
            layout="vertical"
            initialValues={{ leaveType: 'Casual Leave (CL)', durationType: 'Full Day' }}
            onValuesChange={(changedValues, allValues) => {
              if (allValues.leaveType) setWatchedType(allValues.leaveType);
              let nextToDate = allValues.toDate;
              if (
                (changedValues.durationType || changedValues.fromDate) &&
                allValues.durationType &&
                allValues.durationType !== 'Full Day' &&
                allValues.fromDate
              ) {
                nextToDate = allValues.fromDate;
                form.setFieldValue('toDate', allValues.fromDate);
              }
              setComputedDays(
                calculateWorkingLeaveDays(
                  allValues.fromDate ? dayjs(allValues.fromDate) : null,
                  nextToDate ? dayjs(nextToDate) : null,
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
                <Form.Item name="fromDate" label="From Date" rules={[{ required: true, message: 'From Date is required' }]}>
                  <DatePicker format="YYYY-MM-DD" style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={24} md={6}>
                <Form.Item
                  name="toDate"
                  label="To Date"
                  dependencies={['fromDate']}
                  rules={[
                    { required: true, message: 'To Date is required' },
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        const from = getFieldValue('fromDate');
                        if (!from || !value || !dayjs(value).isBefore(dayjs(from), 'day')) {
                          return Promise.resolve();
                        }
                        return Promise.reject(new Error('To Date cannot be before From Date'));
                      },
                    }),
                  ]}
                >
                  <DatePicker format="YYYY-MM-DD" style={{ width: '100%' }} disabled={isHalfDay} />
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
                <Form.Item
                  name="documentRef"
                  label="Supporting Document / Medical Cert"
                  valuePropName="fileList"
                  getValueFromEvent={(e) => (Array.isArray(e) ? e : e?.fileList || [])}
                  extra="PDF, JPG, PNG, DOC, DOCX (max 10MB)"
                >
                  <Upload
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    maxCount={1}
                    beforeUpload={(file) => {
                      const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
                      const allowed = ['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx'];
                      if (!allowed.includes(ext)) {
                        message.error('Invalid file type. Allowed: PDF, JPG, PNG, DOC, DOCX');
                        return Upload.LIST_IGNORE;
                      }
                      if (file.size > 10 * 1024 * 1024) {
                        message.error('File size must be 10MB or less');
                        return Upload.LIST_IGNORE;
                      }
                      return false;
                    }}
                    onChange={(info) => {
                      const file = info.fileList[0]?.originFileObj as File | undefined;
                      setSelectedFile(file || null);
                    }}
                  >
                    <Button>Upload Document</Button>
                  </Upload>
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
              <Button type="primary" loading={submitting} onClick={() => void handleApplyLeave()}>Submit Leave Request</Button>
            </Space>
          </Form>
      </Modal>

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

      <Card title="Company Holidays" variant="borderless" className="reports-panel-card">
        <Table
          size="small"
          rowKey="id"
          pagination={false}
          dataSource={publishedHolidays}
          locale={{ emptyText: 'No published company holidays' }}
          columns={[
            { title: 'Holiday Name', dataIndex: 'name', render: (n: string) => <strong>{n}</strong> },
            {
              title: 'Date(s)',
              dataIndex: 'date',
              render: (d: string, r: any) => {
                const start = dayjs(d).format('YYYY-MM-DD');
                const end = r.endDate ? dayjs(r.endDate).format('YYYY-MM-DD') : start;
                return start === end ? start : `${start} to ${end}`;
              },
            },
            {
              title: 'Days',
              key: 'days',
              render: (_: any, r: any) => {
                const start = dayjs(r.date).format('YYYY-MM-DD');
                const end = r.endDate ? dayjs(r.endDate).format('YYYY-MM-DD') : start;
                const days = dayjs(end).diff(dayjs(start), 'day') + 1;
                return <Tag color="blue">{days} day{days === 1 ? '' : 's'}</Tag>;
              },
            },
            { title: 'Description', dataIndex: 'description', render: (d: string) => d || '--' },
            { title: 'Tag', key: 'tag', render: () => <Tag color="purple">Company Holiday</Tag> },
          ]}
        />
      </Card>

      <Card title="Leave Application History" variant="borderless" className="reports-panel-card">
        <Table
          rowKey="id"
          columns={columns}
          dataSource={[
            ...filteredLeaves,
            ...publishedHolidays.map((h: any) => {
              const start = dayjs(h.date).format('YYYY-MM-DD');
              const end = h.endDate ? dayjs(h.endDate).format('YYYY-MM-DD') : start;
              const days = dayjs(end).diff(dayjs(start), 'day') + 1;
              return {
                id: `holiday-${h.id}`,
                appliedDate: h.publishedAt ? dayjs(h.publishedAt).format('YYYY-MM-DD') : start,
                leaveType: `${h.name} (Company Holiday)` as any,
                fromDate: start,
                toDate: end,
                days,
                durationType: 'Full Day' as const,
                reason: h.description || 'Company Holiday',
                status: 'Assigned' as any,
              };
            }),
          ]}
          pagination={{ pageSize: 8 }}
          scroll={{ x: 1250 }}
        />
      </Card>

      <Modal
        title="Rejection Details"
        open={!!rejectionModal}
        onCancel={() => setRejectionModal(null)}
        footer={[
          <Button key="close" onClick={() => setRejectionModal(null)}>
            Close
          </Button>,
        ]}
      >
        {rejectionModal && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div><strong>Employee:</strong> {user?.name || 'Employee'}</div>
            <div><strong>Leave Type:</strong> {rejectionModal.leaveType}</div>
            <div><strong>Dates:</strong> {rejectionModal.fromDate} to {rejectionModal.toDate}</div>
            <div><strong>Days:</strong> {rejectionModal.days}</div>
            <div><strong>Leave Reason:</strong> {rejectionModal.reason || '--'}</div>
            <div style={{ color: '#cf1322' }}>
              <strong>Rejection Reason:</strong> {rejectionModal.rejectionReason || 'Not given'}
            </div>
            <div><strong>Rejected By:</strong> {rejectionModal.approvedBy || '--'}</div>
            <div><strong>Rejected Date:</strong> {rejectionModal.hrComments || '--'}</div>
          </div>
        )}
      </Modal>

    </div>
  );
};

export default EmployeeLeavePage;
