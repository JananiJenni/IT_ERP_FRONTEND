import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  App,
  Button,
  Card,
  Col,
  Divider,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { CheckCircle2, Eye, Plus, Printer, Search, Sparkles, Wallet } from 'lucide-react';
import { PageHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { employeeService } from '../../services/employeeService';
import {
  payslipService,
  type PayslipRecord,
  type PayslipStatus,
  type PayslipSummary,
} from '../../services/payslipService';

const { Text, Title } = Typography;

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

const statusColorMap: Record<string, string> = {
  Generated: 'blue',
  'Pending Approval': 'orange',
  Processed: 'purple',
  Paid: 'green',
};

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, idx) => ({
  value: idx + 1,
  label: dayjs().month(idx).format('MMMM'),
}));

export const PayslipManagementPage: React.FC = () => {
  const { message } = App.useApp();
  const { user } = useAuth();
  const roleNorm = String(user?.role || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');
  const canManage = MANAGE_ROLES.has(roleNorm);

  const now = dayjs();
  const [payslips, setPayslips] = useState<PayslipRecord[]>([]);
  const [summary, setSummary] = useState<PayslipSummary>(EMPTY_SUMMARY);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [monthFilter, setMonthFilter] = useState<number | undefined>(now.month() + 1);
  const [yearFilter, setYearFilter] = useState<number | undefined>(now.year());
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const [viewing, setViewing] = useState<PayslipRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [createForm] = Form.useForm();

  const loadPayslips = useCallback(async () => {
    setLoading(true);
    try {
      const res = await payslipService.getAll({
        month: monthFilter,
        year: yearFilter,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        search: searchTerm.trim() || undefined,
      });
      setPayslips(res.items ?? []);
      setSummary(res.summary ?? EMPTY_SUMMARY);
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to load payslips');
    } finally {
      setLoading(false);
    }
  }, [monthFilter, yearFilter, statusFilter, searchTerm, message]);

  useEffect(() => {
    loadPayslips();
  }, [loadPayslips]);

  useEffect(() => {
    if (!canManage) return;
    employeeService
      .getAll({ limit: 100 })
      .then((res) => setEmployees(res.items ?? []))
      .catch(() => {});
  }, [canManage]);

  const yearOptions = useMemo(() => {
    const cur = dayjs().year();
    return [cur - 1, cur, cur + 1].map((y) => ({ value: y, label: String(y) }));
  }, []);

  const handleGenerateBulk = async () => {
    const targetMonth = monthFilter ?? dayjs().month() + 1;
    const targetYear = yearFilter ?? dayjs().year();
    setGenerating(true);
    try {
      const res = await payslipService.generate(targetMonth, targetYear);
      message.success(`Generated ${res.createdCount} payslip(s)`);
      if (res.skippedNoSalary.length > 0) {
        Modal.info({
          title: 'Skipped Employees (No Basic Salary)',
          content: (
            <div>
              <p>The following active employees have no basicSalary configured:</p>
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
      await loadPayslips();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to generate payslips');
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateSingle = async (values: any) => {
    setCreating(true);
    try {
      await payslipService.create({
        employeeId: values.employeeId,
        month: values.month,
        year: values.year,
        manualAllowance: values.manualAllowance ?? 0,
        ptDeduction: values.ptDeduction ?? 0,
        tdsDeduction: values.tdsDeduction ?? 0,
        otherDeductions: values.otherDeductions ?? 0,
        remarks: values.remarks,
      });
      message.success('Payslip generated successfully');
      setCreateOpen(false);
      createForm.resetFields();
      await loadPayslips();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to create payslip');
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (id: string, status: PayslipStatus) => {
    try {
      await payslipService.updateStatus(id, status);
      message.success(`Payslip status updated to ${status}`);
      await loadPayslips();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to update status');
    }
  };

  const handlePrintPayslip = (r: PayslipRecord) => {
    const win = window.open('', '_blank', 'width=760,height=640');
    if (!win) {
      message.error('Please allow pop-ups to print payslip');
      return;
    }
    const printMeta = [r.employeeCode, r.employeeName, r.department].filter(Boolean).join(' • ');
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Payslip - ${r.employeeCode || r.employeeName} (${r.monthLabel})</title><style>body{font-family:Segoe UI,Arial,sans-serif;padding:28px;color:#0f172a}h2{margin:0 0 4px;color:#4c1d95}.meta{font-size:12px;color:#475569;margin-bottom:16px}table{width:100%;border-collapse:collapse;font-size:13px;margin-top:12px}th,td{border:1px solid #e2e8f0;padding:8px 10px;text-align:left}th{background:#f8fafc}.net{margin-top:16px;font-size:18px;font-weight:700;color:#059669}</style></head><body><h2>IT ERP — Official Payslip</h2><div class="meta">${printMeta} (${r.designation})<br/>Month: ${r.monthLabel} • Status: ${r.status}</div><table><tr><th>Earnings</th><th>Amount</th><th>Deductions</th><th>Amount</th></tr><tr><td>Basic Salary</td><td>${formatINR(r.basicSalary)}</td><td>PF (Employee)</td><td>${formatINR(r.pfDeduction)}</td></tr><tr><td>HRA</td><td>${formatINR(r.hra)}</td><td>ESI (Employee)</td><td>${formatINR(r.esiDeduction)}</td></tr><tr><td>Manual Allowance</td><td>${formatINR(r.manualAllowance)}</td><td>PT</td><td>${formatINR(r.ptDeduction)}</td></tr><tr><td>Total Allowances</td><td>${formatINR(r.allowances)}</td><td>TDS</td><td>${formatINR(r.tdsDeduction)}</td></tr><tr><td><strong>Gross Salary</strong></td><td><strong>${formatINR(r.grossSalary)}</strong></td><td>Other Deductions</td><td>${formatINR(r.otherDeductions)}</td></tr><tr><td colspan="2"></td><td><strong>Total Deductions</strong></td><td><strong>${formatINR(r.deductions)}</strong></td></tr></table><div class="net">Net Payable: ${formatINR(r.netSalary)}</div></body></html>`);
    win.document.close();
    win.focus();
    win.print();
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
    { title: 'Month', dataIndex: 'monthLabel', key: 'monthLabel', width: 110 },
    {
      title: 'Basic',
      dataIndex: 'basicSalary',
      key: 'basicSalary',
      align: 'right',
      render: (v: number) => formatINR(v),
    },
    {
      title: 'Allowances',
      dataIndex: 'allowances',
      key: 'allowances',
      align: 'right',
      render: (v: number) => formatINR(v),
    },
    {
      title: 'Deductions',
      dataIndex: 'deductions',
      key: 'deductions',
      align: 'right',
      render: (v: number) => <Text type="danger">{formatINR(v)}</Text>,
    },
    {
      title: 'Net Salary',
      dataIndex: 'netSalary',
      key: 'netSalary',
      align: 'right',
      render: (v: number) => <Text strong style={{ color: '#059669' }}>{formatINR(v)}</Text>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (s: string, r) =>
        canManage ? (
          <Select
            size="small"
            value={s as PayslipStatus}
            style={{ width: 150 }}
            onChange={(next) => handleStatusChange(r.id, next)}
            options={[
              { value: 'Generated', label: 'Generated' },
              { value: 'Pending Approval', label: 'Pending Approval' },
              { value: 'Processed', label: 'Processed' },
              { value: 'Paid', label: 'Paid' },
            ]}
          />
        ) : (
          <Tag color={statusColorMap[s] || 'default'}>{s}</Tag>
        ),
    },
    {
      title: 'Actions',
      key: 'actions',
      fixed: 'right',
      width: 110,
      render: (_, r) => (
        <Space size={4}>
          <Button size="small" icon={<Eye size={13} />} onClick={() => setViewing(r)} />
          <Button size="small" icon={<Printer size={13} />} onClick={() => handlePrintPayslip(r)} />
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: '4px 0' }}>
      <PageHeader
        title="Payslip Management"
        subtitle="Generate, review, and print employee monthly payslips from verified database records."
        extra={
          canManage && (
            <Space wrap>
              <Button
                icon={<Sparkles size={14} />}
                loading={generating}
                onClick={handleGenerateBulk}
              >
                Generate Month Payslips
              </Button>
              <Button
                type="primary"
                icon={<Plus size={14} />}
                style={{ backgroundColor: '#4C1D95', borderColor: '#4C1D95' }}
                onClick={() => {
                  createForm.setFieldsValue({
                    month: monthFilter ?? now.month() + 1,
                    year: yearFilter ?? now.year(),
                    manualAllowance: 0,
                    ptDeduction: 0,
                    tdsDeduction: 0,
                    otherDeductions: 0,
                  });
                  setCreateOpen(true);
                }}
              >
                Create Payslip
              </Button>
            </Space>
          )
        }
      />

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <Card variant="borderless" style={{ borderRadius: 12 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>Total Payslips</Text>
            <Title level={4} style={{ margin: '4px 0 0' }}>{summary.totalCount}</Title>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card variant="borderless" style={{ borderRadius: 12 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>Gross Pay</Text>
            <Title level={4} style={{ margin: '4px 0 0', color: '#1D4ED8' }}>
              {formatINR(summary.totalGross)}
            </Title>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card variant="borderless" style={{ borderRadius: 12 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>Total Deductions</Text>
            <Title level={4} style={{ margin: '4px 0 0', color: '#DC2626' }}>
              {formatINR(summary.totalDeductions)}
            </Title>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card variant="borderless" style={{ borderRadius: 12 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>Net Payable</Text>
            <Title level={4} style={{ margin: '4px 0 0', color: '#059669' }}>
              {formatINR(summary.totalNet)}
            </Title>
          </Card>
        </Col>
      </Row>

      <Card variant="borderless" style={{ borderRadius: 12 }}>
        <Space wrap style={{ marginBottom: 14 }}>
          <Input
            allowClear
            prefix={<Search size={14} />}
            placeholder="Search employee or code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: 240 }}
          />
          <Select
            allowClear
            placeholder="All Months"
            value={monthFilter}
            onChange={setMonthFilter}
            options={MONTH_OPTIONS}
            style={{ width: 150 }}
          />
          <Select
            allowClear
            placeholder="All Years"
            value={yearFilter}
            onChange={setYearFilter}
            options={yearOptions}
            style={{ width: 110 }}
          />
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

        {payslips.length || loading ? (
          <Table
            className="deep-purple-table"
            rowKey="id"
            loading={loading}
            dataSource={payslips}
            columns={columns}
            pagination={{ pageSize: 10 }}
            scroll={{ x: 'max-content' }}
          />
        ) : (
          <Empty description="No payslips found for the selected filters" />
        )}
      </Card>

      <Modal
        open={Boolean(viewing)}
        title={viewing ? `Payslip — ${viewing.employeeName} (${viewing.monthLabel})` : 'Payslip'}
        onCancel={() => setViewing(null)}
        footer={[
          <Button key="close" onClick={() => setViewing(null)}>Close</Button>,
          viewing && (
            <Button key="print" type="primary" icon={<Printer size={14} />} onClick={() => handlePrintPayslip(viewing)}>
              Print
            </Button>
          ),
        ]}
        width={640}
      >
        {viewing && (
          <div>
            <Text type="secondary">
              {[viewing.employeeCode, viewing.department, viewing.designation].filter(Boolean).join(' • ')} • Status: <Tag color={statusColorMap[viewing.status] || 'default'}>{viewing.status}</Tag>
            </Text>
            <Divider />
            <Row gutter={[16, 12]}>
              <Col span={12}>
                <Card size="small" title="Earnings">
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Basic Salary</span><strong>{formatINR(viewing.basicSalary)}</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>HRA</span><strong>{formatINR(viewing.hra)}</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Manual Allowance</span><strong>{formatINR(viewing.manualAllowance)}</strong></div>
                  <Divider style={{ margin: '8px 0' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><strong>Gross Salary</strong><strong>{formatINR(viewing.grossSalary)}</strong></div>
                </Card>
              </Col>
              <Col span={12}>
                <Card size="small" title="Deductions">
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>PF (Employee)</span><strong>{formatINR(viewing.pfDeduction)}</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>ESI (Employee)</span><strong>{formatINR(viewing.esiDeduction)}</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>PT</span><strong>{formatINR(viewing.ptDeduction)}</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>TDS</span><strong>{formatINR(viewing.tdsDeduction)}</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Other</span><strong>{formatINR(viewing.otherDeductions)}</strong></div>
                  <Divider style={{ margin: '8px 0' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><strong>Total Deductions</strong><strong style={{ color: '#DC2626' }}>{formatINR(viewing.deductions)}</strong></div>
                </Card>
              </Col>
            </Row>
            <div style={{ marginTop: 14, display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: '#ECFDF5', borderRadius: 8 }}>
              <Text strong>Net Salary</Text>
              <Text strong style={{ color: '#059669', fontSize: 16 }}>{formatINR(viewing.netSalary)}</Text>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={createOpen}
        title="Create Employee Payslip"
        onCancel={() => setCreateOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form form={createForm} layout="vertical" onFinish={handleCreateSingle}>
          <Form.Item name="employeeId" label="Employee" rules={[{ required: true }]}>
            <Select
              showSearch
              optionFilterProp="label"
              filterOption={(input, option) =>
                String(option?.label ?? '').toLowerCase().includes(input.trim().toLowerCase())
              }
              placeholder="Select employee"
              options={employees.map((e) => {
                const code = String(e.employeeCode || '').trim();
                const fullName = [e.firstName, e.lastName]
                  .map((p) => String(p || '').trim())
                  .filter(Boolean)
                  .join(' ') || String(e.name || '').trim();
                return {
                  value: e.id,
                  label: [code, fullName].filter(Boolean).join(' — '),
                };
              })}
            />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="month" label="Month" rules={[{ required: true }]}>
                <Select options={MONTH_OPTIONS} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="year" label="Year" rules={[{ required: true }]}>
                <Select options={yearOptions} />
              </Form.Item>
            </Col>
          </Row>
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
          <Form.Item name="remarks" label="Remarks">
            <Input.TextArea rows={2} />
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={creating} style={{ backgroundColor: '#4C1D95', borderColor: '#4C1D95' }}>
              Create Payslip
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default PayslipManagementPage;
