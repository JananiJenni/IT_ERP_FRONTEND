import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import dayjs from 'dayjs';
import { Download, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  expenseClaimService,
  type ExpenseClaimRecord,
  type ExpenseClaimSummary,
  type ExpenseEmployeeOption,
} from '../../services/expenseClaimService';
import '../reports/ReportsAnalyticsPage.css';

const { Title, Text } = Typography;

const APPROVE_ROLES = new Set(['SUPER_ADMIN', 'ADMIN', 'COMPANY_ADMIN', 'FINANCE', 'HR_MANAGER']);
const PAY_ROLES = new Set(['SUPER_ADMIN', 'ADMIN', 'COMPANY_ADMIN', 'FINANCE']);

const EMPTY_SUMMARY: ExpenseClaimSummary = {
  totalClaimsMtd: 0,
  pendingCount: 0,
  approvedCount: 0,
  reimbursedAmount: 0,
};

export const ExpenseManagementPage: React.FC = () => {
  const { message } = App.useApp();
  const { user } = useAuth();
  const normalizedRole = String(user?.role || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');

  const canApprove = APPROVE_ROLES.has(normalizedRole);
  const canPay = PAY_ROLES.has(normalizedRole);

  const [expenses, setExpenses] = useState<ExpenseClaimRecord[]>([]);
  const [summary, setSummary] = useState<ExpenseClaimSummary>(EMPTY_SUMMARY);
  const [employees, setEmployees] = useState<ExpenseEmployeeOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');
  const [isClaimModal, setIsClaimModal] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<ExpenseClaimRecord | null>(null);
  const [form] = Form.useForm();
  const [rejectForm] = Form.useForm();

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const data = await expenseClaimService.getAll();
      setExpenses(data.items ?? []);
      setSummary(data.summary ?? EMPTY_SUMMARY);
      setEmployees(data.employees ?? []);
      return data;
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Failed to load expense claims';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
      return null;
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  const openClaimModal = async () => {
    let availableEmployees = employees;
    if (availableEmployees.length === 0) {
      const loaded = await loadExpenses();
      availableEmployees = loaded?.employees ?? [];
    }
    const selfEmp =
      availableEmployees.find((e) => e.isSelf) ?? availableEmployees[0];
    if (!selfEmp) {
      message.error(
        'No active employees found in your company. Please add an employee first.',
      );
      return;
    }
    form.setFieldsValue({
      employeeId: selfEmp.id,
      category: 'Fuel & Conveyance',
      amount: 1500,
      expenseDate: dayjs(),
      receiptNumber: '',
      remarks: '',
    });
    setIsClaimModal(true);
  };

  const handleCreateClaim = async (values: any) => {
    setSubmitting(true);
    try {
      await expenseClaimService.create({
        employeeId: values.employeeId,
        category: values.category,
        amount: Number(values.amount),
        expenseDate: values.expenseDate
          ? values.expenseDate.format('YYYY-MM-DD')
          : undefined,
        receiptNumber: values.receiptNumber.trim(),
        remarks: values.remarks?.trim() || undefined,
      });
      message.success('Expense claim filed successfully!');
      setIsClaimModal(false);
      form.resetFields();
      await loadExpenses();
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Failed to file expense claim';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (record: ExpenseClaimRecord) => {
    setActionId(record.id);
    try {
      await expenseClaimService.approve(record.id);
      message.success(`Expense ${record.claimId} approved!`);
      await loadExpenses();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to approve expense claim');
    } finally {
      setActionId(null);
    }
  };

  const handleConfirmReject = async (values: { rejectionReason: string }) => {
    if (!rejectTarget) return;
    setActionId(rejectTarget.id);
    try {
      await expenseClaimService.reject(rejectTarget.id, values.rejectionReason.trim());
      message.success(`Expense ${rejectTarget.claimId} rejected`);
      setRejectTarget(null);
      rejectForm.resetFields();
      await loadExpenses();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to reject expense claim');
    } finally {
      setActionId(null);
    }
  };

  const handleMarkPaid = async (record: ExpenseClaimRecord) => {
    setActionId(record.id);
    try {
      await expenseClaimService.markPaid(record.id);
      message.success(`Expense ${record.claimId} marked as Reimbursed!`);
      await loadExpenses();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to mark expense as paid');
    } finally {
      setActionId(null);
    }
  };

  const isTravelClaim = (e: ExpenseClaimRecord) => {
    const cat = String(e.category || '').trim().toLowerCase();
    return cat === 'travel' || cat === 'travel allowance' || cat === 'lodging';
  };

  const isFuelClaim = (e: ExpenseClaimRecord) => {
    const cat = String(e.category || '').trim().toLowerCase();
    return cat === 'fuel & conveyance' || cat === 'fuel' || cat === 'fleet';
  };

  const isReimbursedClaim = (e: ExpenseClaimRecord) =>
    e.rawStatus === 'REIMBURSED' || e.status === 'Reimbursed';

  const travelClaims = useMemo(() => expenses.filter(isTravelClaim), [expenses]);
  const fuelClaims = useMemo(() => expenses.filter(isFuelClaim), [expenses]);
  const settledClaims = useMemo(() => expenses.filter(isReimbursedClaim), [expenses]);

  const filteredExpenses = useMemo(() => {
    if (activeTab === 'travel') return travelClaims;
    if (activeTab === 'fuel') return fuelClaims;
    if (activeTab === 'settled') return settledClaims;
    return expenses;
  }, [expenses, activeTab, travelClaims, fuelClaims, settledClaims]);

  const handleExport = () => {
    const headers = [
      'Claim ID',
      'Employee',
      'Category',
      'Amount (INR)',
      'Date',
      'Receipt #',
      'Status',
      'Remarks',
    ];
    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredExpenses.map((e) =>
      [
        e.claimId,
        e.empName,
        e.category,
        e.amount.toFixed(2),
        e.date,
        e.receiptNumber,
        e.status,
        e.remarks,
      ]
        .map(escape)
        .join(','),
    );
    const csv = [headers.map(escape).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expense-claims-${dayjs().format('YYYY-MM-DD')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    message.success('Expense register exported');
  };

  const columns = [
    {
      title: 'Claim ID',
      dataIndex: 'claimId',
      key: 'claimId',
      render: (t: string) => (
        <Text strong style={{ color: '#4C1D95' }}>
          {t}
        </Text>
      ),
    },
    {
      title: 'Employee',
      dataIndex: 'empName',
      key: 'empName',
      render: (n: string) => <strong>{n}</strong>,
    },
    {
      title: 'Category',
      dataIndex: 'category',
      key: 'category',
      render: (c: string) => <Tag color="blue">{c}</Tag>,
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      render: (a: number) => (
        <span style={{ fontWeight: 700, color: '#19153B' }}>
          ₹{a.toLocaleString('en-IN')}
        </span>
      ),
    },
    { title: 'Date', dataIndex: 'date', key: 'date' },
    {
      title: 'Bill / Receipt #',
      dataIndex: 'receiptNumber',
      key: 'receiptNumber',
      render: (v: string, r: ExpenseClaimRecord) => (
        <Space size={6}>
          {v ? <span>{v}</span> : !r.hasBill ? '—' : null}
          {r.hasBill ? (
            <Button
              type="link"
              size="small"
              style={{ padding: 0 }}
              onClick={() =>
                void expenseClaimService.downloadBill(r.id, r.billFileName || undefined)
              }
            >
              {r.billFileName || 'Bill'}
            </Button>
          ) : null}
        </Space>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (st: string, r: ExpenseClaimRecord) => {
        const color =
          st === 'Reimbursed'
            ? 'green'
            : st === 'Approved'
              ? 'purple'
              : st === 'Rejected'
                ? 'red'
                : 'gold';
        const tag = <Tag color={color}>{st}</Tag>;
        return st === 'Rejected' && r.rejectionReason ? (
          <Tooltip title={`Reason: ${r.rejectionReason}`}>{tag}</Tooltip>
        ) : (
          tag
        );
      },
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, r: ExpenseClaimRecord) => {
        const busy = actionId === r.id;
        if (r.status === 'Pending Approval') {
          if (!canApprove || r.isSelf) {
            return (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {r.isSelf ? 'Awaiting reviewer' : 'Pending'}
              </Text>
            );
          }
          return (
            <Space>
              <Button
                size="small"
                type="primary"
                loading={busy}
                style={{ backgroundColor: '#4C1D95', borderColor: '#4C1D95' }}
                onClick={() => handleApprove(r)}
              >
                Approve
              </Button>
              <Button
                size="small"
                danger
                disabled={busy}
                onClick={() => {
                  rejectForm.resetFields();
                  setRejectTarget(r);
                }}
              >
                Reject
              </Button>
            </Space>
          );
        }
        if (r.status === 'Approved') {
          if (!canPay || r.isSelf) {
            return (
              <Text type="secondary" style={{ fontSize: 12 }}>
                Awaiting payout
              </Text>
            );
          }
          return (
            <Button
              size="small"
              type="primary"
              loading={busy}
              style={{ backgroundColor: '#4C1D95', borderColor: '#4C1D95' }}
              onClick={() => handleMarkPaid(r)}
            >
              Mark Paid
            </Button>
          );
        }
        if (r.status === 'Rejected') {
          return (
            <Text type="secondary" style={{ fontSize: 12 }}>
              Rejected
            </Text>
          );
        }
        return (
          <Text type="secondary" style={{ fontSize: 12 }}>
            Settled
          </Text>
        );
      },
    },
  ];

  return (
    <div className="reports-module">
      <div className="reports-hero">
        <div>
          <div className="reports-hero__eyebrow">FINANCE / EXPENSE MANAGEMENT</div>
          <Title level={2} className="reports-hero__title">
            Expense &amp; Reimbursement
          </Title>
          <div className="reports-hero__subtitle">
            Employee travel allowances, fuel vouchers, incidentals, and direct bank reimbursements.
          </div>
        </div>
        <Space wrap className="reports-hero__actions">
          <Button icon={<Download size={15} />} onClick={handleExport}>
            Export CSV
          </Button>
          <Button type="primary" icon={<Plus size={15} />} onClick={openClaimModal}>
            File Expense Claim
          </Button>
        </Space>
      </div>

      {/* KPI Cards */}
      <Row gutter={[14, 14]}>
        <Col xs={24} sm={12} lg={6}>
          <Card variant="borderless" className="reports-kpi-card">
            <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Total Claims (MTD)</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#0b1b3f' }}>
              {`₹${summary.totalClaimsMtd.toLocaleString('en-IN')}`}
            </Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant="borderless" className="reports-kpi-card">
            <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Pending Approvals</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#dc2626' }}>
              {summary.pendingCount}
            </Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant="borderless" className="reports-kpi-card">
            <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Approved to Disburse</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#16a34a' }}>
              {summary.approvedCount}
            </Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant="borderless" className="reports-kpi-card">
            <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Reimbursed (Settled)</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#2f5bea' }}>
              {`₹${summary.reimbursedAmount.toLocaleString('en-IN')}`}
            </Title>
          </Card>
        </Col>
      </Row>

      <Card variant="borderless" className="reports-panel-card">
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            { key: 'all', label: `All Claims (${expenses.length})` },
            { key: 'travel', label: `Travel & Conveyance (${travelClaims.length})` },
            { key: 'fuel', label: `Fuel & Fleet Vouchers (${fuelClaims.length})` },
            { key: 'settled', label: `Reimbursed Ledger (${settledClaims.length})` },
          ]}
        />

        <Table
          className="deep-purple-table"
          rowKey="id"
          loading={loading}
          dataSource={filteredExpenses}
          columns={columns}
          pagination={{ pageSize: 8 }}
          scroll={{ x: 960 }}
        />
      </Card>

      {/* Claim Modal */}
      <Modal
        title="File Official Expense Claim"
        open={isClaimModal}
        onCancel={() => setIsClaimModal(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleCreateClaim}>
          <Form.Item
            label="Employee"
            name="employeeId"
            rules={[{ required: true, message: 'Please select an employee' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              disabled={employees.length <= 1}
              options={employees.map((e) => ({ value: e.id, label: e.name }))}
              placeholder="Select employee"
            />
          </Form.Item>
          <Form.Item
            label="Expense Category"
            name="category"
            rules={[{ required: true }]}
          >
            <Select
              options={[
                { value: 'Fuel & Conveyance', label: 'Fuel & Conveyance' },
                { value: 'Travel Allowance', label: 'Travel Allowance' },
                { value: 'Client Entertainment', label: 'Client Entertainment' },
                { value: 'Tools & Consumables', label: 'Tools & Consumables' },
                { value: 'Lodging', label: 'Lodging' },
              ]}
            />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item
                label="Claim Amount (INR)"
                name="amount"
                rules={[
                  { required: true, message: 'Enter claim amount' },
                  {
                    validator: (_, val) =>
                      Number(val) > 0
                        ? Promise.resolve()
                        : Promise.reject(new Error('Amount must be greater than 0')),
                  },
                ]}
              >
                <InputNumber style={{ width: '100%' }} min={1} precision={2} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Expense Date" name="expenseDate">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            label="Bill Number"
            name="receiptNumber"
            rules={[
              { required: true, message: 'Bill number is required' },
              {
                validator: (_, val) =>
                  String(val || '').trim()
                    ? Promise.resolve()
                    : Promise.reject(new Error('Bill number is required')),
              },
            ]}
          >
            <Input placeholder="e.g. BILL-99201" />
          </Form.Item>
          <Form.Item label="Description & Purpose" name="remarks">
            <Input.TextArea
              rows={3}
              placeholder="Provide visit purpose or business justification..."
            />
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
            <Button onClick={() => setIsClaimModal(false)}>Cancel</Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={submitting}
              style={{ backgroundColor: '#4C1D95', borderColor: '#4C1D95' }}
            >
              Submit Claim
            </Button>
          </div>
        </Form>
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        title={`Reject Expense Claim ${rejectTarget?.claimId ?? ''}`}
        open={Boolean(rejectTarget)}
        onCancel={() => setRejectTarget(null)}
        footer={null}
      >
        <Form form={rejectForm} layout="vertical" onFinish={handleConfirmReject}>
          <Form.Item
            label="Rejection Reason"
            name="rejectionReason"
            rules={[
              { required: true, message: 'Rejection reason is required' },
              {
                validator: (_, val) =>
                  String(val || '').trim()
                    ? Promise.resolve()
                    : Promise.reject(new Error('Rejection reason is required')),
              },
            ]}
          >
            <Input.TextArea rows={3} placeholder="Explain why this claim is rejected..." />
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
            <Button onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button type="primary" danger htmlType="submit" loading={Boolean(actionId)}>
              Confirm Reject
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};
