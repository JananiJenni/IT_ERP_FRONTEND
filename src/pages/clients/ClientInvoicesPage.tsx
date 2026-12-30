import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Drawer,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import { CheckCircle2, Clock, Download, Eye, FileText, IndianRupee, Plus, Search, Trash2 } from 'lucide-react';
import dayjs from 'dayjs';
import {
  clientInvoiceService,
  type ClientInvoiceRecord,
} from '../../services/clientInvoiceService';
import { clientService } from '../../services/clientService';
import { companyProfileService, type CompanyProfileData } from '../../services/companyProfileService';
import { projectService, type BackendProject } from '../../services/projectService';
import { useAuth } from '../../context/AuthContext';
import { SoftKpiCards } from '../../components/SoftKpiCards';
import {
  getKolkataToday,
  parsePaymentTermsDays,
} from '../../utils/invoiceDateUtils';
import '../reports/ReportsAnalyticsPage.css';

const { Title, Text } = Typography;

type ClientOption = { id: string; name: string };

const WRITE_ROLES = new Set(['ADMIN', 'SUPER_ADMIN', 'ACCOUNTANT', 'FINANCE']);

const statusColor: Record<string, string> = {
  Paid: 'green',
  'Partially Paid': 'orange',
  Unpaid: 'blue',
  Overdue: 'red',
  Cancelled: 'default',
};

export const ClientInvoicesPage: React.FC = () => {
  const { message } = App.useApp();
  const { user } = useAuth();
  const normalizedRole = String(user?.role || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');
  const canWrite = WRITE_ROLES.has(normalizedRole);

  const [invoices, setInvoices] = useState<ClientInvoiceRecord[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [projects, setProjects] = useState<BackendProject[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [viewing, setViewing] = useState<ClientInvoiceRecord | null>(null);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dueDateManual, setDueDateManual] = useState(false);
  const [defaultTermsDays, setDefaultTermsDays] = useState(30);
  const [companyProfile, setCompanyProfile] = useState<CompanyProfileData | null>(null);

  const [form] = Form.useForm();
  const watchedClientId = Form.useWatch('clientId', form);
  const watchedProjectId = Form.useWatch('projectId', form);
  const watchedIssueDate = Form.useWatch('issueDate', form);
  const watchedSubtotal = Form.useWatch('subtotal', form);
  const watchedGstRate = Form.useWatch('gstRate', form);

  const computedTaxAmount = useMemo(() => {
    const sub = Number(watchedSubtotal ?? 0);
    const rate = Number(watchedGstRate ?? 0);
    if (!Number.isFinite(sub) || !Number.isFinite(rate) || sub <= 0 || rate <= 0) {
      return 0;
    }
    return Number(((sub * rate) / 100).toFixed(2));
  }, [watchedSubtotal, watchedGstRate]);

  const computedTotalAmount = useMemo(() => {
    const sub = Number(watchedSubtotal ?? 0);
    if (!Number.isFinite(sub) || sub <= 0) return computedTaxAmount;
    return Number((sub + computedTaxAmount).toFixed(2));
  }, [watchedSubtotal, computedTaxAmount]);

  useEffect(() => {
    if (modalOpen) {
      form.setFieldValue('taxAmount', computedTaxAmount);
    }
  }, [modalOpen, computedTaxAmount, form]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [invRes, clientRes, projRes, invoiceDefaults, profileRes] = await Promise.all([
        clientInvoiceService.getAll(),
        clientService.getAll({ limit: 100 }),
        projectService.getAll({ limit: 100 }),
        clientInvoiceService.getDefaults().catch(() => null),
        companyProfileService.get().catch(() => null),
      ]);
      setInvoices(invRes);
      setClients(clientRes.items ?? []);
      setProjects(projRes.items ?? []);
      setDefaultTermsDays(invoiceDefaults?.paymentTermsDays ?? 30);
      setCompanyProfile(profileRes);
    } catch (err: unknown) {
      setLoadError(true);
      const msg = (err as { message?: string })?.message || 'Failed to load invoices';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredProjects = useMemo(() => {
    if (!watchedClientId) return [];
    return projects.filter((p) => (p.clientId || p.client?.id) === watchedClientId);
  }, [projects, watchedClientId]);

  const applyProjectDefaults = useCallback(
    (projectId: string) => {
      const proj = projects.find((p) => p.id === projectId);
      const projValue = Number(proj?.projectValue || 0);
      const earlierSubtotals = invoices
        .filter(
          (inv) =>
            inv.projectId === projectId &&
            inv.status !== 'Cancelled' &&
            inv.recordStatus !== 'Cancelled',
        )
        .reduce((sum, inv) => sum + Number(inv.subtotal || 0), 0);
      const remainingSubtotal = Math.max(
        0,
        Number((projValue - earlierSubtotals).toFixed(2)),
      );
      form.setFieldsValue({
        projectId,
        subtotal: remainingSubtotal,
      });
      const issue = form.getFieldValue('issueDate');
      if (issue) {
        if (dueDateManual) {
          message.info('Due Date was manually selected and kept unchanged.');
        } else {
          const termDays = parsePaymentTermsDays(
            proj?.paymentTerms,
            defaultTermsDays,
          );
          form.setFieldValue('dueDate', issue.add(termDays, 'day'));
        }
      }
    },
    [projects, invoices, form, dueDateManual, defaultTermsDays, message],
  );

  const stats = useMemo(() => {
    const active = invoices.filter((inv) => inv.recordStatus !== 'Cancelled');
    const totalInvoiced = active.reduce((s, inv) => s + inv.totalAmount, 0);
    const totalPaid = active.reduce((s, inv) => s + inv.paidAmount, 0);
    const totalPending = active.reduce((s, inv) => s + inv.pendingAmount, 0);
    return { totalInvoiced, totalPaid, totalPending, count: active.length };
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== 'ALL' && inv.status !== statusFilter) return false;
      if (
        q &&
        !inv.invoiceNumber.toLowerCase().includes(q) &&
        !inv.clientName.toLowerCase().includes(q) &&
        !inv.projectName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [invoices, searchText, statusFilter]);

  const handleDownloadInvoice = async (r: ClientInvoiceRecord) => {
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);

      const esc = (v: string) =>
        v
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');

      const companyName = companyProfile?.companyName?.trim() || '';
      const companyAddress = [
        companyProfile?.address,
        companyProfile?.city,
        companyProfile?.state,
        companyProfile?.pincode,
      ]
        .filter((x): x is string => Boolean(x && x.trim()))
        .join(', ');
      const companyGstin = companyProfile?.gstin?.trim() || '';
      const companyLogo =
        (companyProfile as (CompanyProfileData & { logoUrl?: string; logo?: string }) | null)?.logoUrl ||
        (companyProfile as (CompanyProfileData & { logoUrl?: string; logo?: string }) | null)?.logo ||
        '';

      const gstPct =
        r.gstRate !== undefined
          ? Number(r.gstRate)
          : r.subtotal > 0
            ? Number(((r.taxAmount / r.subtotal) * 100).toFixed(2))
            : 0;

      const fmtINR = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

      const rows: Array<[string, string]> = [
        ['Invoice Number', r.invoiceNumber],
        ['Issue Date', dayjs(r.issueDate).format('DD-MM-YYYY')],
        ['Due Date', dayjs(r.dueDate).format('DD-MM-YYYY')],
        ['Project', r.projectName],
        ['Subtotal', fmtINR(r.subtotal)],
        ['GST (%)', `${gstPct}%`],
        ['Tax Amount', fmtINR(r.taxAmount)],
        ['Total Amount', fmtINR(r.totalAmount)],
        ['Paid Amount', fmtINR(r.paidAmount)],
        ['Pending Amount', fmtINR(r.pendingAmount)],
        ['Status', r.status],
      ];
      if (r.notes && r.notes.trim()) {
        rows.push(['Notes', r.notes.trim()]);
      }

      const container = document.createElement('div');
      container.style.position = 'fixed';
      container.style.left = '-10000px';
      container.style.top = '0';
      container.style.width = '760px';
      container.style.background = '#ffffff';
      container.style.padding = '36px';
      container.style.fontFamily = 'Inter, Arial, sans-serif';
      container.style.color = '#0f172a';

      container.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #1d4ed8;padding-bottom:16px;margin-bottom:20px;">
          <div style="display:flex;gap:14px;align-items:flex-start;">
            ${companyLogo ? `<img src="${esc(companyLogo)}" crossorigin="anonymous" style="max-height:54px;max-width:120px;object-fit:contain;" />` : ''}
            <div>
              ${companyName ? `<div style="font-size:20px;font-weight:800;color:#1d4ed8;">${esc(companyName)}</div>` : ''}
              ${companyAddress ? `<div style="font-size:12px;color:#475569;margin-top:4px;max-width:360px;">${esc(companyAddress)}</div>` : ''}
              ${companyGstin ? `<div style="font-size:12px;color:#334155;margin-top:3px;"><strong>GSTIN:</strong> ${esc(companyGstin)}</div>` : ''}
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:18px;font-weight:800;color:#0f172a;">TAX INVOICE</div>
            <div style="font-size:13px;font-weight:700;color:#1d4ed8;margin-top:4px;">${esc(r.invoiceNumber)}</div>
          </div>
        </div>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 16px;margin-bottom:18px;">
          <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;margin-bottom:4px;">Bill To</div>
          <div style="font-size:14px;font-weight:700;color:#0f172a;">${esc(r.clientName)}</div>
          ${r.clientAddress ? `<div style="font-size:12px;color:#475569;margin-top:3px;">${esc(r.clientAddress)}</div>` : ''}
          ${r.clientGstin ? `<div style="font-size:12px;color:#334155;margin-top:3px;"><strong>GSTIN:</strong> ${esc(r.clientGstin)}</div>` : ''}
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          ${rows
            .map(
              ([label, val]) => `
            <tr>
              <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#64748b;width:36%;">${esc(label)}</td>
              <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:600;">${esc(val)}</td>
            </tr>`,
            )
            .join('')}
        </table>
      `;

      document.body.appendChild(container);
      try {
        const canvas = await html2canvas(container, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
        const imgData = canvas.toDataURL('image/png');
        const doc = new jsPDF('p', 'mm', 'a4');
        const pageWidth = doc.internal.pageSize.getWidth();
        const imgWidth = pageWidth - 20;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        doc.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);
        doc.save(`${r.invoiceNumber}.pdf`);
        message.success(`Downloaded ${r.invoiceNumber}.pdf`);
      } finally {
        document.body.removeChild(container);
      }
    } catch {
      message.error('Failed to download invoice PDF');
    }
  };

  const handleSave = async (values: any) => {
    if (values.dueDate && values.issueDate && values.dueDate.isBefore(values.issueDate, 'day')) {
      message.error('Due date must be on or after issue date');
      return;
    }
    setSaving(true);
    try {
      const subtotal = Number(Number(values.subtotal).toFixed(2));
      const gstRate = Number(values.gstRate);
      const taxAmount = Number(((subtotal * gstRate) / 100).toFixed(2));
      const created = await clientInvoiceService.create({
        clientId: values.clientId,
        projectId: values.projectId,
        issueDate: values.issueDate.format('YYYY-MM-DD'),
        dueDate: values.dueDate.format('YYYY-MM-DD'),
        subtotal,
        gstRate,
        taxAmount,
        notes: values.notes || undefined,
      });
      message.success(`Created ${created.invoiceNumber}`);
      setModalOpen(false);
      form.resetFields();
      await loadData();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to create invoice';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await clientInvoiceService.cancel(id);
      message.success('Invoice cancelled');
      await loadData();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to cancel invoice';
      message.error(msg);
    }
  };

  return (
    <div className="reports-module">
      <div className="reports-hero">
        <div>
          <div className="reports-hero__eyebrow">FINANCE / INVOICING &amp; BILLING</div>
          <Title level={2} className="reports-hero__title">
            Client Invoices
          </Title>
          <div className="reports-hero__subtitle">
            Create project invoices, track paid &amp; pending balances, and manage invoice status.
          </div>
        </div>
        <Space wrap className="reports-hero__actions">
          {canWrite && (
            <Button
              type="primary"
              icon={<Plus size={15} />}
              onClick={() => {
                const todayIst = getKolkataToday();
                setDueDateManual(false);
                form.resetFields();
                form.setFieldsValue({
                  issueDate: todayIst,
                  dueDate: todayIst.add(defaultTermsDays, 'day'),
                  taxAmount: 0,
                });
                setModalOpen(true);
              }}
            >
              Create Invoice
            </Button>
          )}
        </Space>
      </div>

      <SoftKpiCards
        loading={loading}
        items={[
          {
            key: 'totalInvoices',
            title: 'Total Invoices',
            value: loadError ? '-' : stats.count,
            subtitle: 'Active invoices',
            icon: FileText,
          },
          {
            key: 'totalBilled',
            title: 'Total Billed',
            value: loadError ? '-' : `₹${stats.totalInvoiced.toLocaleString('en-IN')}`,
            subtitle: 'Gross invoice amount',
            icon: IndianRupee,
          },
          {
            key: 'paidAmount',
            title: 'Paid Amount',
            value: loadError ? '-' : `₹${stats.totalPaid.toLocaleString('en-IN')}`,
            subtitle: 'Payments received',
            icon: CheckCircle2,
          },
          {
            key: 'pendingAmount',
            title: 'Pending Amount',
            value: loadError ? '-' : `₹${stats.totalPending.toLocaleString('en-IN')}`,
            subtitle: 'Remaining balance',
            icon: Clock,
          },
        ]}
      />

      <div className="reports-filter-bar">
        <Space wrap size="middle">
          <Input
            prefix={<Search size={14} />}
            placeholder="Search Invoice #, Client, Project..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
            style={{ width: 260 }}
          />
          <Select style={{ width: 180 }} value={statusFilter} onChange={setStatusFilter}>
            <Select.Option value="ALL">All Statuses</Select.Option>
            <Select.Option value="Paid">Paid</Select.Option>
            <Select.Option value="Partially Paid">Partially Paid</Select.Option>
            <Select.Option value="Unpaid">Unpaid</Select.Option>
            <Select.Option value="Overdue">Overdue</Select.Option>
            <Select.Option value="Cancelled">Cancelled</Select.Option>
          </Select>
        </Space>
      </div>

      <Card variant="borderless" className="reports-panel-card">
        <Table
          className="deep-purple-table"
          loading={loading}
          rowKey="id"
          dataSource={filteredInvoices}
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 10 }}
          columns={[
            { title: 'Invoice #', dataIndex: 'invoiceNumber', render: (v: string) => <Text strong style={{ color: '#2563EB' }}>{v}</Text> },
            { title: 'Client', dataIndex: 'clientName' },
            { title: 'Project', dataIndex: 'projectName' },
            { title: 'Issue Date', dataIndex: 'issueDate', render: (d: string) => dayjs(d).format('DD-MM-YYYY') },
            { title: 'Due Date', dataIndex: 'dueDate', render: (d: string) => dayjs(d).format('DD-MM-YYYY') },
            { title: 'Total Amount', dataIndex: 'totalAmount', render: (v: number) => `₹${v.toLocaleString('en-IN')}` },
            { title: 'Paid', dataIndex: 'paidAmount', render: (v: number) => <Text style={{ color: '#059669' }}>₹{v.toLocaleString('en-IN')}</Text> },
            { title: 'Pending', dataIndex: 'pendingAmount', render: (v: number) => <Text style={{ color: v > 0 ? '#DC2626' : '#059669' }}>₹{v.toLocaleString('en-IN')}</Text> },
            { title: 'Status', dataIndex: 'status', render: (s: string) => <Tag color={statusColor[s] || 'default'}>{s}</Tag> },
            {
              title: 'Actions',
              fixed: 'right',
              render: (_: any, r: ClientInvoiceRecord) => (
                <Space>
                  <Button size="small" icon={<Eye size={13} />} onClick={() => setViewing(r)}>View</Button>
                  <Button size="small" type="primary" icon={<Download size={13} />} onClick={() => void handleDownloadInvoice(r)}>Download</Button>
                  {canWrite && r.recordStatus !== 'Cancelled' && (
                    <Popconfirm
                      title="Cancel this invoice?"
                      description="Invoices with active payments cannot be cancelled."
                      onConfirm={() => handleCancel(r.id)}
                      okText="Cancel Invoice"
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

      <Modal
        forceRender
        title="Create Client Invoice"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={saving}
        width={620}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="clientId" label="Client" rules={[{ required: true, message: 'Select a client' }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select Client"
                  onChange={(clientId) => {
                    form.setFieldsValue({
                      projectId: undefined,
                      subtotal: undefined,
                      taxAmount: 0,
                    });
                    const clientProjs = projects.filter(
                      (p) => (p.clientId || p.client?.id) === clientId,
                    );
                    if (clientProjs.length === 1) {
                      applyProjectDefaults(clientProjs[0].id);
                    }
                  }}
                  options={clients.map((c) => ({ value: c.id, label: c.name }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="projectId" label="Project" rules={[{ required: true, message: 'Select a project' }]}>
                <Select
                  showSearch
                  disabled={!watchedClientId}
                  optionFilterProp="label"
                  placeholder={watchedClientId ? 'Select Project' : 'Select a client first'}
                  notFoundContent={watchedClientId ? 'No projects found for this client' : 'Select a client first'}
                  options={filteredProjects.map((p) => ({ value: p.id, label: p.name }))}
                  onChange={(projectId) => applyProjectDefaults(projectId)}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="issueDate" label="Issue Date" rules={[{ required: true }]}>
                <DatePicker
                  style={{ width: '100%' }}
                  format="DD-MM-YYYY"
                  onChange={(val) => {
                    if (val) {
                      if (dueDateManual) {
                        message.info('Due Date was manually selected and kept unchanged.');
                      } else {
                        const proj = projects.find((p) => p.id === watchedProjectId);
                        const termDays = parsePaymentTermsDays(
                          proj?.paymentTerms,
                          defaultTermsDays,
                        );
                        form.setFieldValue('dueDate', val.add(termDays, 'day'));
                      }
                    }
                  }}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="dueDate"
                label="Due Date"
                rules={[
                  { required: true },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      const issue = getFieldValue('issueDate');
                      if (!value || !issue) return Promise.resolve();
                      if (value.format('YYYY-MM-DD') < issue.format('YYYY-MM-DD')) {
                        return Promise.reject(
                          new Error('Due date cannot be before issue date'),
                        );
                      }
                      return Promise.resolve();
                    },
                  }),
                ]}
              >
                <DatePicker
                  style={{ width: '100%' }}
                  format="DD-MM-YYYY"
                  disabledDate={(current) =>
                    Boolean(
                      watchedIssueDate &&
                        current &&
                        current.format('YYYY-MM-DD') <
                          watchedIssueDate.format('YYYY-MM-DD'),
                    )
                  }
                  onChange={() => setDueDateManual(true)}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="subtotal"
                label="Subtotal (₹)"
                rules={[
                  { required: true, message: 'Enter subtotal' },
                  {
                    validator: (_, val) =>
                      Number(val) > 0
                        ? Promise.resolve()
                        : Promise.reject(new Error('Subtotal must be greater than 0')),
                  },
                ]}
              >
                <InputNumber min={0} precision={2} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="gstRate"
                label="GST (%)"
                rules={[
                  { required: true, message: 'Enter GST %' },
                  {
                    validator: (_, val) => {
                      if (val === undefined || val === null || val === '') {
                        return Promise.reject(new Error('Enter GST %'));
                      }
                      const n = Number(val);
                      if (!Number.isFinite(n) || n < 0 || n > 100) {
                        return Promise.reject(new Error('GST % must be between 0 and 100'));
                      }
                      return Promise.resolve();
                    },
                  },
                ]}
              >
                <InputNumber
                  min={0}
                  max={100}
                  precision={2}
                  placeholder="e.g. 18 or 0"
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="taxAmount" label="Tax Amount (₹)">
                <InputNumber min={0} readOnly disabled style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={24}>
              <div style={{ marginBottom: 12, textAlign: 'right' }}>
                <Text type="secondary">Total Amount (incl. GST): </Text>
                <Text strong style={{ fontSize: 15 }}>
                  ₹{computedTotalAmount.toLocaleString('en-IN')}
                </Text>
              </div>
            </Col>
            <Col span={24}>
              <Form.Item name="notes" label="Notes">
                <Input.TextArea rows={2} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <Drawer
        title={viewing ? `Invoice ${viewing.invoiceNumber}` : 'Invoice Details'}
        open={!!viewing}
        onClose={() => setViewing(null)}
        size={480}
        extra={
          viewing ? (
            <Button
              size="small"
              type="primary"
              icon={<Download size={13} />}
              onClick={() => void handleDownloadInvoice(viewing)}
            >
              Download
            </Button>
          ) : null
        }
      >
        {viewing && (
          <Space orientation="vertical" size={12} style={{ width: '100%' }}>
            <Tag color={statusColor[viewing.status] || 'default'}>{viewing.status}</Tag>
            <div><Text type="secondary">Client:</Text> <strong>{viewing.clientName}</strong></div>
            <div><Text type="secondary">Project:</Text> <strong>{viewing.projectName}</strong></div>
            <div><Text type="secondary">Issue Date:</Text> <strong>{dayjs(viewing.issueDate).format('DD-MM-YYYY')}</strong></div>
            <div><Text type="secondary">Due Date:</Text> <strong>{dayjs(viewing.dueDate).format('DD-MM-YYYY')}</strong></div>
            <div><Text type="secondary">Subtotal:</Text> <strong>₹{viewing.subtotal.toLocaleString('en-IN')}</strong></div>
            <div>
              <Text type="secondary">Tax:</Text>{' '}
              <strong>
                ₹{viewing.taxAmount.toLocaleString('en-IN')} ({viewing.gstRate ?? (viewing.subtotal > 0 ? Number(((viewing.taxAmount / viewing.subtotal) * 100).toFixed(2)) : 0)}%)
              </strong>
            </div>
            <div><Text type="secondary">Total Amount:</Text> <strong>₹{viewing.totalAmount.toLocaleString('en-IN')}</strong></div>
            <div><Text type="secondary">Paid:</Text> <strong style={{ color: '#059669' }}>₹{viewing.paidAmount.toLocaleString('en-IN')}</strong></div>
            <div><Text type="secondary">Pending:</Text> <strong style={{ color: '#DC2626' }}>₹{viewing.pendingAmount.toLocaleString('en-IN')}</strong></div>
            {viewing.notes && <div><Text type="secondary">Notes:</Text> <div>{viewing.notes}</div></div>}
          </Space>
        )}
      </Drawer>
    </div>
  );
};

export default ClientInvoicesPage;
