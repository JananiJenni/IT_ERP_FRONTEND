import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Card,
  Table,
  Tag,
  Typography,
  Row,
  Col,
  Button,
  Modal,
  Form,
  Select,
  InputNumber,
  DatePicker,
  Input,
  Upload,
  Drawer,
  Space,
  Divider,
  Popconfirm,
  App,
} from 'antd';
import { Plus, Search, Eye, Download, Upload as UploadIcon, Trash2, Printer } from 'lucide-react';
import dayjs from 'dayjs';
import apiClient from '../../services/apiClient';
import {
  clientPaymentService,
  type ClientPaymentRecord,
} from '../../services/clientPaymentService';
import {
  clientInvoiceService,
  type ClientInvoiceRecord,
} from '../../services/clientInvoiceService';
import { clientService } from '../../services/clientService';
import { projectService, type BackendProject } from '../../services/projectService';
import { useAuth } from '../../context/AuthContext';
import { THEME } from './clientStore';

type ClientOption = { id: string; name: string };

const { Title, Text } = Typography;
const CANCEL_ROLES = new Set(['ADMIN', 'SUPER_ADMIN', 'ACCOUNTANT', 'FINANCE']);

export const ClientPaymentsPage: React.FC = () => {
  const { message } = App.useApp();
  const { user } = useAuth();
  const normalizedRole = String(user?.role || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');
  const isProjectManager = normalizedRole === 'PROJECT_MANAGER';
  const canCancel = CANCEL_ROLES.has(normalizedRole);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [projects, setProjects] = useState<BackendProject[]>([]);
  const [invoices, setInvoices] = useState<ClientInvoiceRecord[]>([]);
  const [payments, setPayments] = useState<ClientPaymentRecord[]>([]);
  const [companyProfile, setCompanyProfile] = useState<{
    companyName?: string;
    logoUrl?: string;
    address?: string;
    phone?: string;
    email?: string;
    gstin?: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [viewingPayment, setViewingPayment] = useState<ClientPaymentRecord | null>(null);
  const [receiptPayment, setReceiptPayment] = useState<ClientPaymentRecord | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [payRes, clientRes, projRes, invRes, compRes] = await Promise.all([
        clientPaymentService.getAll(),
        clientService.getAll({ limit: 100 }),
        projectService.getAll({ limit: 100 }),
        clientInvoiceService.getAll().catch(() => []),
        apiClient.get('/company-profile').catch(() => ({ data: null })),
      ]);
      setPayments(payRes);
      setClients(clientRes.items ?? []);
      setProjects(projRes.items ?? []);
      setInvoices(invRes);
      setCompanyProfile(compRes?.data?.data ?? compRes?.data ?? null);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to load client payments';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const [searchText, setSearchText] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [proofFile, setProofFile] = useState<{ name: string; size: string } | null>(null);

  const [form] = Form.useForm();
  const watchedClientId = Form.useWatch('clientId', form);
  const watchedProjectId = Form.useWatch('projectId', form);
  const watchedInvoiceNo = Form.useWatch('invoiceNumber', form);
  const watchedMethod = Form.useWatch('paymentMethod', form);
  const watchedAmount = Form.useWatch('amountReceived', form) || 0;
  const watchedAdvance = Form.useWatch('advanceAmount', form) || 0;

  const filteredClientProjects = useMemo(() => {
    if (!watchedClientId) return projects;
    return projects.filter((p) => p.clientId === watchedClientId);
  }, [projects, watchedClientId]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === watchedProjectId),
    [projects, watchedProjectId],
  );

  const invoiceTotal = Number((selectedProject as any)?.projectValue ?? 0);
  const previouslyPaid = useMemo(() => {
    if (!watchedProjectId) return 0;
    return payments
      .filter((pay) => pay.projectId === watchedProjectId && pay.status !== 'Cancelled')
      .reduce((s, pay) => s + pay.amountReceived, 0);
  }, [payments, watchedProjectId]);

  const outstandingBalance = Math.max(0, invoiceTotal - previouslyPaid);
  const remainingBalance = Math.max(0, outstandingBalance - Number(watchedAmount || 0) - Number(watchedAdvance || 0));

  const stats = useMemo(() => {
    const totalValue = projects.reduce((s, p) => s + Number((p as any).projectValue ?? 0), 0);
    const activePayments = payments.filter((p) => p.status !== 'Cancelled');
    const totalReceived = activePayments.reduce((s, p) => s + p.amountReceived, 0);
    const outstanding = Math.max(0, totalValue - totalReceived);
    return { totalValue, totalReceived, outstanding, count: activePayments.length };
  }, [projects, payments]);

  const filteredPayments = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return payments.filter((p) => {
      if (methodFilter !== 'ALL' && p.paymentMethod !== methodFilter) return false;
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (
        q &&
        !p.paymentId.toLowerCase().includes(q) &&
        !(p.invoiceNumber || '').toLowerCase().includes(q) &&
        !p.clientName.toLowerCase().includes(q) &&
        !p.projectName.toLowerCase().includes(q) &&
        !(p.referenceNumber || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [payments, searchText, methodFilter, statusFilter]);

  const buildReceiptHtml = (r: ClientPaymentRecord) =>
    `<!doctype html><html><head><title>Payment Receipt ${r.paymentId}</title><style>body{font-family:sans-serif;padding:32px;color:#0f172a}h2{color:#1d4ed8;margin-bottom:4px}.box{border:1px solid #cbd5e1;border-radius:10px;padding:18px;margin-top:16px}.row{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #f1f5f9}</style></head><body><h2>IT ERP SOLUTIONS — PAYMENT RECEIPT</h2><div>Receipt ID: <strong>${r.paymentId}</strong> | Date: ${r.paymentDate}</div><div class="box"><div class="row"><span>Client</span><strong>${r.clientName}</strong></div><div class="row"><span>Project</span><strong>${r.projectName}</strong></div><div class="row"><span>Payment Method</span><strong>${r.paymentMethod}</strong></div><div class="row"><span>Reference / UTR</span><strong>${r.referenceNumber || '—'}</strong></div><div class="row"><span>Amount Paid</span><strong>₹${r.amountReceived.toLocaleString('en-IN')}</strong></div><div class="row"><span>Status</span><strong>${r.status}</strong></div></div></body></html>`;

  const handleDownloadReceipt = async (r: ClientPaymentRecord) => {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.setTextColor(29, 78, 216);
    doc.text('IT ERP SOLUTIONS — PAYMENT RECEIPT', 14, 22);

    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(`Receipt ID: ${r.paymentId}`, 14, 34);
    doc.text(`Date: ${r.paymentDate}`, 140, 34);

    doc.setDrawColor(203, 213, 225);
    doc.line(14, 40, 196, 40);

    const rows: Array<[string, string]> = [
      ['Client', r.clientName],
      ['Project', r.projectName],
      ['Payment Method', r.paymentMethod],
      ['Reference / UTR', r.referenceNumber || '—'],
      ['Amount Paid', `Rs. ${Number(r.amountReceived).toLocaleString('en-IN')}`],
      ['Status', r.status],
    ];

    let y = 52;
    for (const [label, value] of rows) {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text(label, 14, y);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(value, 80, y);
      y += 12;
    }

    doc.save(`receipt-${r.paymentId}.pdf`);
    message.success(`Downloaded PDF receipt for ${r.paymentId}`);
  };

  const handlePrintReceipt = (r: ClientPaymentRecord) => {
    const printWin = window.open('', '_blank', 'width=800,height=600');
    if (!printWin) {
      message.error('Please allow pop-ups to print the receipt.');
      return;
    }
    printWin.document.write(buildReceiptHtml(r));
    printWin.document.close();
    printWin.focus();
    printWin.print();
  };

  const handleSavePayment = async (values: any) => {
    if (!selectedProject) {
      message.error('Please select a valid project.');
      return;
    }
    const totalPaymentNow = Number(values.amountReceived || 0) + Number(values.advanceAmount || 0);
    if (totalPaymentNow <= 0) {
      message.error('Payment amount must be greater than zero.');
      return;
    }
    if (totalPaymentNow > outstandingBalance) {
      message.error(`Payment exceeds outstanding balance (₹${outstandingBalance.toLocaleString('en-IN')})`);
      return;
    }

    setSaving(true);
    try {
      const created = await clientPaymentService.create({
        clientId: selectedProject.clientId || '',
        projectId: selectedProject.id,
        invoiceId: values.invoiceId || undefined,
        amountReceived: Number(values.amountReceived || 0),
        advanceAmount: Number(values.advanceAmount || 0),
        paymentDate: values.paymentDate ? values.paymentDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
        paymentMethod: values.paymentMethod,
        referenceNumber: (values.chequeNumber || values.referenceNumber || '').trim() || undefined,
        remarks: values.remarks || undefined,
      });
      message.success(`Recorded ${created.paymentId} for ₹${created.amountReceived.toLocaleString('en-IN')}`);
      setModalOpen(false);
      form.resetFields();
      setProofFile(null);
      await loadData();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to record payment';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setSaving(false);
    }
  };

  const handleCancelPayment = async (id: string) => {
    try {
      await clientPaymentService.cancel(id);
      message.success('Payment cancelled');
      await loadData();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to cancel payment';
      message.error(msg);
    }
  };

  return (
    <div style={{ padding: '4px 2px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div>
          <Title level={3} style={{ margin: 0, fontWeight: 800, color: '#0F172A' }}>
            Client Payments &amp; Receipts
          </Title>
          <Text style={{ fontSize: 13, color: '#64748B' }}>
            Record client payments, track invoice balances, and manage payment receipts.
          </Text>
        </div>
        <Button
          type="primary"
          icon={<Plus size={15} />}
          disabled={isProjectManager}
          onClick={() => {
            form.resetFields();
            setProofFile(null);
            setModalOpen(true);
          }}
          style={{ background: '#2563EB', borderColor: '#2563EB', borderRadius: 8, fontWeight: 700, height: 38 }}
        >
          Record Payment
        </Button>
      </div>

      {/* KPI Cards */}
      <Row gutter={[14, 14]} style={{ marginBottom: 18 }}>
        {[
          { label: 'Total Project Value', val: `₹${stats.totalValue.toLocaleString('en-IN')}`, bg: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)', color: '#1D4ED8', border: '#BFDBFE' },
          { label: 'Total Received', val: `₹${stats.totalReceived.toLocaleString('en-IN')}`, bg: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)', color: '#047857', border: '#A7F3D0' },
          { label: 'Outstanding Balance', val: `₹${stats.outstanding.toLocaleString('en-IN')}`, bg: 'linear-gradient(135deg, #FFF1F2 0%, #FFE4E6 100%)', color: '#BE123C', border: '#FECDD3' },
          { label: 'Total Receipts', val: stats.count, bg: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)', color: '#6D28D9', border: '#DDD6FE' },
        ].map((k) => (
          <Col xs={12} sm={6} key={k.label}>
            <Card variant="borderless" style={{ borderRadius: 14, background: k.bg, border: `1px solid ${k.border}` }} styles={{ body: { padding: '14px 18px', background: k.bg, borderRadius: 14 } }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>{k.label}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: k.color, marginTop: 2 }}>{k.val}</div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Payment History Table */}
      <Card variant="borderless" style={{ borderRadius: 14, border: '1px solid #E2E8F0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <Space wrap>
            <Input
              placeholder="Search Payment ID, Client, UTR..."
              prefix={<Search size={14} color="#94A3B8" />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={{ width: 240, borderRadius: 8 }}
            />
            <Select
              value={methodFilter}
              onChange={setMethodFilter}
              style={{ width: 150 }}
              options={['ALL', 'Bank Transfer', 'UPI', 'Cheque', 'Cash', 'Other'].map((m) => ({
                value: m,
                label: m === 'ALL' ? 'All Methods' : m,
              }))}
            />
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              style={{ width: 150 }}
              options={['ALL', 'Paid', 'Partially Paid', 'Unpaid'].map((s) => ({
                value: s,
                label: s === 'ALL' ? 'All Statuses' : s,
              }))}
            />
          </Space>
        </div>

        <Table
          className="deep-purple-table"
          rowKey="paymentId"
          dataSource={filteredPayments}
          pagination={{ pageSize: 8 }}
          scroll={{ x: 'max-content' }}
          columns={[
            { title: 'Payment ID', dataIndex: 'paymentId', key: 'paymentId', render: (v) => <Text strong style={{ color: '#2563EB', whiteSpace: 'nowrap' }}>{v}</Text> },
            { title: 'Invoice ID', dataIndex: 'invoiceNumber', key: 'invoiceNumber', render: (v) => (v ? <Tag color="geekblue">{v}</Tag> : '—') },
            { title: 'Payment Date', dataIndex: 'paymentDate', key: 'paymentDate' },
            { title: 'Client Name', dataIndex: 'clientName', key: 'clientName', render: (v) => <strong>{v}</strong> },
            { title: 'Project Name', dataIndex: 'projectName', key: 'projectName' },
            { title: 'Invoice Total', dataIndex: 'projectValue', key: 'projectValue', render: (v) => <Text>₹{Number(v || 0).toLocaleString('en-IN')}</Text> },
            { title: 'Paid Now', dataIndex: 'amountReceived', key: 'amountReceived', render: (v) => <strong style={{ color: '#059669' }}>₹{Number(v).toLocaleString('en-IN')}</strong> },
            {
              title: 'Already Paid',
              key: 'alreadyPaid',
              render: (_: any, r: ClientPaymentRecord) => {
                const idx = payments.findIndex((x) => x.id === r.id);
                const priorPayments = idx >= 0 ? payments.slice(idx + 1) : [];
                const alreadyPaid = priorPayments
                  .filter((p) => p.projectId === r.projectId && p.status !== 'Cancelled')
                  .reduce((s, p) => s + p.amountReceived, 0);
                return <Text strong style={{ color: '#1D4ED8' }}>₹{alreadyPaid.toLocaleString('en-IN')}</Text>;
              },
            },
            {
              title: 'Remaining Balance',
              key: 'remainingBalance',
              render: (_: any, r: ClientPaymentRecord) => {
                const idx = payments.findIndex((x) => x.id === r.id);
                const priorPayments = idx >= 0 ? payments.slice(idx + 1) : [];
                const alreadyPaid = priorPayments
                  .filter((p) => p.projectId === r.projectId && p.status !== 'Cancelled')
                  .reduce((s, p) => s + p.amountReceived, 0);
                const paidIncludingCurrent =
                  alreadyPaid + (r.status !== 'Cancelled' ? r.amountReceived : 0);
                const rem = Math.max(0, Number(r.projectValue || 0) - paidIncludingCurrent);
                return (
                  <Text strong style={{ color: rem > 0 ? '#DC2626' : '#059669' }}>
                    ₹{rem.toLocaleString('en-IN')}
                  </Text>
                );
              },
            },
            { title: 'Method', dataIndex: 'paymentMethod', key: 'paymentMethod', render: (m) => <Tag color="blue">{m}</Tag> },
            { title: 'Reference / UTR', dataIndex: 'referenceNumber', key: 'referenceNumber', render: (r) => r || '—' },
            { title: 'Status', dataIndex: 'status', key: 'status', render: (s) => <Tag color={s === 'Paid' ? 'green' : s === 'Cancelled' ? 'default' : 'orange'}>{s}</Tag> },
            {
              title: 'Actions',
              key: 'actions',
              render: (_: any, r: ClientPaymentRecord) => (
                <Space size={6}>
                  <Button size="small" icon={<Eye size={13} />} onClick={() => setViewingPayment(r)}>
                    View
                  </Button>
                  <Button size="small" type="primary" icon={<Download size={13} />} onClick={() => setReceiptPayment(r)}>
                    Receipt
                  </Button>
                  {canCancel && r.status !== 'Cancelled' && (
                    <Popconfirm
                      title="Cancel this payment?"
                      description="The payment will be marked as Cancelled and excluded from totals."
                      onConfirm={() => handleCancelPayment(r.id)}
                      okText="Cancel Payment"
                    >
                      <Button size="small" danger icon={<Trash2 size={13} />} />
                    </Popconfirm>
                  )}
                </Space>
              ),
            },
          ]}
        />
      </Card>

      {/* Record Client Payment Modal */}
      <Modal
        title="Record Client Payment"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        okText="Record Payment"
        width={680}
      >
        <Form form={form} layout="vertical" onFinish={handleSavePayment} initialValues={{ paymentDate: dayjs(), paymentMethod: 'Bank Transfer' }}>
          <Text strong style={{ display: 'block', marginBottom: 8, color: '#1E3A8A' }}>A. Client &amp; Project Information</Text>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Client Name" name="clientId" rules={[{ required: true, message: 'Select a client' }]}>
                <Select
                  showSearch
                  placeholder="Select Client"
                  onChange={() => form.setFieldsValue({ projectId: undefined, invoiceNumber: undefined })}
                  options={clients.map((c) => ({ value: c.id, label: c.name }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Project" name="projectId" rules={[{ required: true, message: 'Select a project' }]}>
                <Select
                  showSearch
                  placeholder="Select Project"
                  onChange={() => form.setFieldsValue({ invoiceNumber: undefined })}
                  options={filteredClientProjects.map((p) => ({ value: p.id, label: p.name }))}
                />
              </Form.Item>
            </Col>
            {invoices.some(
              (inv) =>
                inv.recordStatus !== 'Cancelled' &&
                (!watchedClientId || inv.clientId === watchedClientId) &&
                (!watchedProjectId || inv.projectId === watchedProjectId),
            ) && (
              <Col span={24}>
                <Form.Item label="Invoice (Optional)" name="invoiceId">
                  <Select
                    allowClear
                    placeholder="Select Invoice"
                    options={invoices
                      .filter(
                        (inv) =>
                          inv.recordStatus !== 'Cancelled' &&
                          (!watchedClientId || inv.clientId === watchedClientId) &&
                          (!watchedProjectId || inv.projectId === watchedProjectId),
                      )
                      .map((inv) => ({
                        value: inv.id,
                        label: `${inv.invoiceNumber} — Total ₹${inv.totalAmount.toLocaleString('en-IN')} (Pending ₹${inv.pendingAmount.toLocaleString('en-IN')})`,
                      }))}
                  />
                </Form.Item>
              </Col>
            )}
          </Row>

          {selectedProject && (
            <Card size="small" style={{ marginBottom: 14, borderRadius: 12, background: '#F8FAFC', border: '1px solid #CBD5E1' }}>
              <Text strong style={{ display: 'block', marginBottom: 8, color: '#1E3A8A' }}>B. Invoice / Project Summary</Text>
              <Row gutter={[12, 6]}>
                <Col span={8}><Text type="secondary">Total Amount:</Text><br /><strong>₹{invoiceTotal.toLocaleString('en-IN')}</strong></Col>
                <Col span={8}><Text type="secondary">Previously Paid:</Text><br /><strong>₹{previouslyPaid.toLocaleString('en-IN')}</strong></Col>
                <Col span={8}><Text type="secondary">Outstanding:</Text><br /><strong style={{ color: '#DC2626' }}>₹{outstandingBalance.toLocaleString('en-IN')}</strong></Col>
                <Col span={8}><Text type="secondary">Current Payment:</Text><br /><strong style={{ color: '#2563EB' }}>₹{Number(watchedAmount || 0).toLocaleString('en-IN')}</strong></Col>
                <Col span={8}><Text type="secondary">Remaining Balance:</Text><br /><strong style={{ color: '#059669' }}>₹{remainingBalance.toLocaleString('en-IN')}</strong></Col>
                <Col span={8}>
                  <Text type="secondary">Status:</Text><br />
                  <Tag color={remainingBalance === 0 ? 'green' : 'orange'}>
                    {remainingBalance === 0 ? 'Paid' : 'Partially Paid'}
                  </Tag>
                </Col>
              </Row>
            </Card>
          )}

          <Text strong style={{ display: 'block', marginBottom: 8, color: '#1E3A8A' }}>C. Payment Details</Text>
          <Row gutter={12}>
            <Col span={6}>
              <Form.Item label="Payment Amount (₹)" name="amountReceived" rules={[{ required: true, message: 'Enter amount' }]}>
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item label="Advance Amount (₹)" name="advanceAmount">
                <InputNumber min={0} style={{ width: '100%' }} placeholder="0" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item label="Payment Date" name="paymentDate" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item label="Payment Method" name="paymentMethod" rules={[{ required: true }]}>
                <Select options={['Bank Transfer', 'UPI', 'Card', 'Cheque', 'Cash', 'Other'].map((v) => ({ value: v, label: v }))} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={12}>
              {(() => {
                const isCash = watchedMethod === 'Cash';
                const label =
                  watchedMethod === 'UPI' || watchedMethod === 'Bank Transfer'
                    ? 'UTR'
                    : watchedMethod === 'Cheque'
                      ? 'Cheque Number'
                      : watchedMethod === 'Card'
                        ? 'Transaction ID'
                        : isCash
                          ? 'Reference / Receipt No (Optional)'
                          : 'Reference / UTR';
                const placeholder =
                  watchedMethod === 'UPI' || watchedMethod === 'Bank Transfer'
                    ? 'Enter UTR'
                    : watchedMethod === 'Cheque'
                      ? 'Enter Cheque Number'
                      : watchedMethod === 'Card'
                        ? 'Enter Transaction ID'
                        : isCash
                          ? 'Leave blank to auto-generate CASH-PAY-xxxx'
                          : 'Enter Reference / UTR';
                return (
                  <Form.Item
                    label={label}
                    name="referenceNumber"
                    rules={
                      isCash
                        ? undefined
                        : [{ required: true, whitespace: true, message: `${label} is required` }]
                    }
                  >
                    <Input placeholder={placeholder} />
                  </Form.Item>
                );
              })()}
            </Col>
            <Col span={12}>
              <Form.Item label="Received By">
                <Input readOnly value={user?.name || 'Finance Manager'} style={{ background: '#F8FAFC' }} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="Remarks" name="remarks">
            <Input placeholder="Optional payment notes..." />
          </Form.Item>

          <Upload
            accept=".pdf,.jpg,.jpeg,.png"
            showUploadList={false}
            beforeUpload={(file) => {
              setProofFile({ name: file.name, size: `${Math.max(1, Math.round(file.size / 1024))} KB` });
              return false;
            }}
          >
            <Button icon={<UploadIcon size={14} />}>Attach Payment Proof (PDF, JPG, PNG)</Button>
          </Upload>
          {proofFile && (
            <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', background: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0' }}>
              <span><strong>{proofFile.name}</strong> ({proofFile.size})</span>
              <Button size="small" danger type="text" icon={<Trash2 size={13} />} onClick={() => setProofFile(null)} />
            </div>
          )}
        </Form>
      </Modal>

      {/* Payment Details Drawer */}
      <Drawer
        title={viewingPayment ? `Payment Details — ${viewingPayment.paymentId}` : 'Payment Details'}
        open={!!viewingPayment}
        onClose={() => setViewingPayment(null)}
        extra={
          viewingPayment && (
            <Button type="primary" size="small" icon={<Download size={13} />} onClick={() => setReceiptPayment(viewingPayment)}>
              Download Receipt
            </Button>
          )
        }
        size="default"
      >
        {viewingPayment && (
          <div>
            <div style={{ background: 'linear-gradient(135deg, #0F295C 0%, #1D4ED8 100%)', color: '#FFFFFF', borderRadius: 14, padding: '16px 18px', marginBottom: 14 }}>
              <div style={{ fontSize: 12, opacity: 0.85 }}>{viewingPayment.paymentId} • {viewingPayment.paymentDate}</div>
              <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>₹{viewingPayment.amountReceived.toLocaleString('en-IN')}</div>
              <div style={{ fontSize: 12.5, opacity: 0.9, marginTop: 2 }}>{viewingPayment.clientName} — {viewingPayment.projectName}</div>
            </div>
            <Divider />
            <Space orientation="vertical" style={{ width: '100%' }}>
              <Text><strong>Invoice ID:</strong> {viewingPayment.invoiceNumber || '—'}</Text>
              <Text><strong>Method:</strong> {viewingPayment.paymentMethod}</Text>
              <Text><strong>Reference / UTR:</strong> {viewingPayment.referenceNumber || '—'}</Text>
              <Text><strong>Status:</strong> <Tag color={viewingPayment.status === 'Paid' ? 'green' : 'orange'}>{viewingPayment.status}</Tag></Text>
              <Text><strong>Remarks:</strong> {viewingPayment.remarks || '—'}</Text>
            </Space>
          </div>
        )}
      </Drawer>

      {/* Payment Receipt Preview Modal */}
      <Modal
        title={receiptPayment ? `Payment Receipt — ${receiptPayment.paymentId}` : 'Payment Receipt'}
        open={!!receiptPayment}
        onCancel={() => setReceiptPayment(null)}
        width={640}
        footer={
          receiptPayment
            ? [
                <Button key="close" onClick={() => setReceiptPayment(null)}>
                  Close
                </Button>,
                <Button key="print" icon={<Printer size={14} />} onClick={() => handlePrintReceipt(receiptPayment)}>
                  Print
                </Button>,
                <Button key="download" type="primary" icon={<Download size={14} />} onClick={() => handleDownloadReceipt(receiptPayment)}>
                  Download
                </Button>,
              ]
            : null
        }
      >
        {receiptPayment && (
          <div style={{ border: '1px solid #E2E8F0', borderRadius: 12, padding: 20, background: '#FFFFFF' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #E2E8F0', paddingBottom: 14, marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 800, color: '#0F295C' }}>IT ERP SOLUTIONS</div>
                <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>Official Payment Receipt</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#1D4ED8' }}>{receiptPayment.paymentId}</div>
                <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>{receiptPayment.paymentDate}</div>
              </div>
            </div>

            <Space orientation="vertical" style={{ width: '100%' }} size={10}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F1F5F9', paddingBottom: 6 }}>
                <Text type="secondary">Client</Text>
                <Text strong>{receiptPayment.clientName}</Text>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F1F5F9', paddingBottom: 6 }}>
                <Text type="secondary">Project</Text>
                <Text strong>{receiptPayment.projectName}</Text>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F1F5F9', paddingBottom: 6 }}>
                <Text type="secondary">Payment Method</Text>
                <Text strong>{receiptPayment.paymentMethod}</Text>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F1F5F9', paddingBottom: 6 }}>
                <Text type="secondary">Reference / UTR</Text>
                <Text strong>{receiptPayment.referenceNumber || '—'}</Text>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F1F5F9', paddingBottom: 6 }}>
                <Text type="secondary">Status</Text>
                <Tag color={receiptPayment.status === 'Paid' ? 'green' : 'orange'}>{receiptPayment.status}</Tag>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 4 }}>
                <Text strong style={{ fontSize: 15 }}>Amount Paid</Text>
                <Text strong style={{ fontSize: 17, color: '#0F295C' }}>₹{receiptPayment.amountReceived.toLocaleString('en-IN')}</Text>
              </div>
            </Space>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ClientPaymentsPage;
