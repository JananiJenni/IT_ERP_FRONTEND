import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  App,
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { CreditCard, Edit, Sparkles } from 'lucide-react';
import { PageHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import {
  payslipService,
  type PayslipRecord,
  type PayslipStatus,
  type PayslipSummary,
} from '../../services/payslipService';

const { Text } = Typography;

export interface PayrollItem {
  key: string;
  empId: string;
  name: string;
  department: string;
  basicSalary: number;
  hra: number;
  allowances: number;
  overtime: number;
  bonus: number;
  advanceDeduction: number;
  pfDeduction: number;
  esiDeduction: number;
  taxDeduction: number;
  otherDeductions: number;
  grossSalary: number;
  totalDeductions: number;
  netPayable: number;
  status: 'Draft' | 'Pending Approval' | 'Processed' | 'Disbursed';
  month: string;
  entryType: 'Automatic' | 'Manual Entry';
  remarks?: string;
  submittedAt?: string;
}

const MANAGE_ROLES = new Set(['SUPER_ADMIN', 'ADMIN', 'HR_MANAGER', 'FINANCE']);

const EMPTY_SUMMARY: PayslipSummary = {
  totalCount: 0,
  paidCount: 0,
  pendingCount: 0,
  totalGross: 0,
  totalDeductions: 0,
  totalNet: 0,
};

const formatINR = (v: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(v);

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, idx) => ({
  value: idx + 1,
  label: dayjs().month(idx).format('MMMM'),
}));

const statusColorMap: Record<string, string> = {
  Generated: 'blue',
  'Pending Approval': 'orange',
  Processed: 'purple',
  Paid: 'green',
};

export const PayrollManagementPage: React.FC = () => {
  const { message } = App.useApp();
  const { user } = useAuth();
  const roleNorm = String(user?.role || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');
  const canManage = MANAGE_ROLES.has(roleNorm);

  const now = dayjs();
  const [rows, setRows] = useState<PayslipRecord[]>([]);
  const [summary, setSummary] = useState<PayslipSummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [monthFilter, setMonthFilter] = useState<number>(now.month() + 1);
  const [yearFilter, setYearFilter] = useState<number>(now.year());
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [editing, setEditing] = useState<PayslipRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [editForm] = Form.useForm();

  const loadPayroll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await payslipService.getAll({
        month: monthFilter,
        year: yearFilter,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
      });
      setRows(res.items ?? []);
      setSummary(res.summary ?? EMPTY_SUMMARY);
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to load payroll');
    } finally {
      setLoading(false);
    }
  }, [monthFilter, yearFilter, statusFilter, message]);

  useEffect(() => {
    loadPayroll();
  }, [loadPayroll]);

  useEffect(() => {
    if (editing) {
      editForm.setFieldsValue({
        manualAllowance: editing.manualAllowance,
        ptDeduction: editing.ptDeduction,
        tdsDeduction: editing.tdsDeduction,
        otherDeductions: editing.otherDeductions,
        status: editing.status,
        remarks: editing.remarks,
      });
    }
  }, [editing, editForm]);

  const yearOptions = useMemo(() => {
    const cur = dayjs().year();
    return [cur - 1, cur, cur + 1].map((y) => ({ value: y, label: String(y) }));
  }, []);

  const handleGeneratePayroll = async () => {
    setGenerating(true);
    try {
      const res = await payslipService.generate(monthFilter, yearFilter);
      message.success(`Generated ${res.createdCount} payroll payslip(s)`);
      if (res.skippedNoSalary.length > 0) {
        Modal.info({
          title: 'Skipped Employees (No Basic Salary)',
          content: (
            <div>
              <p>These active employees were skipped because basicSalary is not set:</p>
              <ul>
                {res.skippedNoSalary.map((s) => (
                  <li key={s.employeeId}>
                    {[s.employeeCode, s.name].filter(Boolean).join(' — ')}
                  </li>
                ))}
              </ul>
            </div>
          ),
        });
      }
      await loadPayroll();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to run payroll');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveEdit = async (values: any) => {
    if (!editing) return;
    setSaving(true);
    try {
      await payslipService.update(editing.id, {
        manualAllowance: Number(values.manualAllowance ?? 0),
        ptDeduction: Number(values.ptDeduction ?? 0),
        tdsDeduction: Number(values.tdsDeduction ?? 0),
        otherDeductions: Number(values.otherDeductions ?? 0),
        status: values.status,
        remarks: values.remarks,
      });
      message.success('Payroll record updated');
      setEditing(null);
      await loadPayroll();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to update payroll');
    } finally {
      setSaving(false);
    }
  };

  const columns: ColumnsType<PayslipRecord> = [
    {
      title: 'Employee',
      key: 'emp',
      render: (_, r) => (
        <div>
          <Text strong>{r.employeeName}</Text>
          <div style={{ fontSize: 11, color: '#64748B' }}>
            {[r.employeeCode, r.department].filter(Boolean).join(' • ')}
          </div>
        </div>
      ),
    },
    { title: 'Basic', dataIndex: 'basicSalary', align: 'right', render: (v: number) => formatINR(v) },
    { title: 'HRA', dataIndex: 'hra', align: 'right', render: (v: number) => formatINR(v) },
    { title: 'Manual Allow.', dataIndex: 'manualAllowance', align: 'right', render: (v: number) => formatINR(v) },
    { title: 'PF', dataIndex: 'pfDeduction', align: 'right', render: (v: number) => formatINR(v) },
    { title: 'ESI', dataIndex: 'esiDeduction', align: 'right', render: (v: number) => formatINR(v) },
    { title: 'PT', dataIndex: 'ptDeduction', align: 'right', render: (v: number) => formatINR(v) },
    { title: 'TDS', dataIndex: 'tdsDeduction', align: 'right', render: (v: number) => formatINR(v) },
    {
      title: 'Net Payable',
      dataIndex: 'netSalary',
      align: 'right',
      render: (v: number) => <Text strong style={{ color: '#059669' }}>{formatINR(v)}</Text>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (s: string) => <Tag color={statusColorMap[s] || 'default'}>{s}</Tag>,
    },
    ...(canManage
      ? [
          {
            title: 'Actions',
            key: 'actions',
            fixed: 'right' as const,
            render: (_: any, r: PayslipRecord) => (
              <Button size="small" icon={<Edit size={13} />} onClick={() => setEditing(r)}>
                Edit
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div style={{ padding: '4px 0' }}>
      <PageHeader
        title="Payroll Management"
        subtitle="Monthly payroll run with statutory PF & ESI calculations from Tax Settings."
        extra={
          canManage && (
            <Button
              type="primary"
              icon={<Sparkles size={14} />}
              loading={generating}
              style={{ backgroundColor: '#4C1D95', borderColor: '#4C1D95' }}
              onClick={handleGeneratePayroll}
            >
              Generate Payroll
            </Button>
          )
        }
      />

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <Card variant="borderless" style={{ borderRadius: 12 }}>
            <Statistic title="Employees in Run" value={summary.totalCount} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card variant="borderless" style={{ borderRadius: 12 }}>
            <Statistic title="Gross Payroll" value={summary.totalGross} prefix="₹" precision={2} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card variant="borderless" style={{ borderRadius: 12 }}>
            <Statistic title="Total Deductions" value={summary.totalDeductions} prefix="₹" precision={2} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card variant="borderless" style={{ borderRadius: 12 }}>
            <Statistic title="Net Payable" value={summary.totalNet} prefix="₹" precision={2} />
          </Card>
        </Col>
      </Row>

      <Card variant="borderless" style={{ borderRadius: 12 }}>
        <Space wrap style={{ marginBottom: 14 }}>
          <Select value={monthFilter} onChange={setMonthFilter} options={MONTH_OPTIONS} style={{ width: 150 }} />
          <Select value={yearFilter} onChange={setYearFilter} options={yearOptions} style={{ width: 110 }} />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 170 }}
            options={[
              { value: 'ALL', label: 'All Statuses' },
              { value: 'Generated', label: 'Generated' },
              { value: 'Pending Approval', label: 'Pending Approval' },
              { value: 'Processed', label: 'Processed' },
              { value: 'Paid', label: 'Paid' },
            ]}
          />
        </Space>

        {rows.length || loading ? (
          <Table
            className="deep-purple-table"
            rowKey="id"
            loading={loading}
            dataSource={rows}
            columns={columns}
            pagination={{ pageSize: 10 }}
            scroll={{ x: 'max-content' }}
          />
        ) : (
          <Empty description="No payroll records for the selected month" />
        )}
      </Card>

      <Modal
        open={Boolean(editing)}
        title={editing ? `Edit Payroll — ${editing.employeeName} (${editing.monthLabel})` : 'Edit Payroll'}
        onCancel={() => setEditing(null)}
        footer={null}
        destroyOnHidden
      >
        <Form form={editForm} layout="vertical" onFinish={handleSaveEdit}>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="manualAllowance" label="Manual Allowance (INR)">
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="ptDeduction" label="PT Deduction (INR)">
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="tdsDeduction" label="TDS Deduction (INR)">
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="otherDeductions" label="Other Deductions (INR)">
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="status" label="Status" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'Generated', label: 'Generated' },
                { value: 'Pending Approval', label: 'Pending Approval' },
                { value: 'Processed', label: 'Processed' },
                { value: 'Paid', label: 'Paid' },
              ]}
            />
          </Form.Item>
          <Form.Item name="remarks" label="Remarks">
            <Input.TextArea rows={2} />
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Button onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={saving} icon={<CreditCard size={14} />} style={{ backgroundColor: '#4C1D95', borderColor: '#4C1D95' }}>
              Save Changes
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default PayrollManagementPage;
