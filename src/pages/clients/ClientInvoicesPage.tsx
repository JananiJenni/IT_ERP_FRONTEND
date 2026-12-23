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
import { Eye, Plus, Search, Trash2 } from 'lucide-react';
import dayjs from 'dayjs';
import {
  clientInvoiceService,
  type ClientInvoiceRecord,
} from '../../services/clientInvoiceService';
import { clientService } from '../../services/clientService';
import { paymentSettingsService } from '../../services/paymentSettingsService';
import { projectService, type BackendProject } from '../../services/projectService';
import { useAuth } from '../../context/AuthContext';
import {
  getKolkataToday,
  parsePaymentTermsDays,
} from '../../utils/invoiceDateUtils';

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
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [viewing, setViewing] = useState<ClientInvoiceRecord | null>(null);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dueDateManual, setDueDateManual] = useState(false);
  const [defaultTermsDays, setDefaultTermsDays] = useState(30);

  const [form] = Form.useForm();
  const watchedClientId = Form.useWatch('clientId', form);
  const watchedProjectId = Form.useWatch('projectId', form);
  const watchedIssueDate = Form.useWatch('issueDate', form);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, clientRes, projRes, paySettings] = await Promise.all([
        clientInvoiceService.getAll(),
        clientService.getAll({ limit: 100 }),
        projectService.getAll({ limit: 100 }),
        paymentSettingsService.get().catch(() => null),
      ]);
      setInvoices(invRes);
      setClients(clientRes.items ?? []);
      setProjects(projRes.items ?? []);
      setDefaultTermsDays(paySettings?.paymentTermsDays ?? 30);
    } catch (err: unknown) {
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
    if (!watchedClientId) return projects;
    return projects.filter((p) => p.clientId === watchedClientId);
  }, [projects, watchedClientId]);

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

  const handleSave = async (values: any) => {
    if (values.dueDate && values.issueDate && values.dueDate.isBefore(values.issueDate, 'day')) {
      message.error('Due date must be on or after issue date');
      return;
    }
    setSaving(true);
    try {
      const created = await clientInvoiceService.create({
        clientId: values.clientId,
        projectId: values.projectId,
        issueDate: values.issueDate.format('YYYY-MM-DD'),
        dueDate: values.dueDate.format('YYYY-MM-DD'),
        subtotal: Number(values.subtotal),
        taxAmount: Number(values.taxAmount ?? 0),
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
    <div style={{ padding: '4px 2px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div>
          <Title level={3} style={{ margin: 0, fontWeight: 800, color: '#0F172A' }}>
            Client Invoices
          </Title>
          <Text style={{ fontSize: 13, color: '#64748B' }}>
            Create project invoices, track paid &amp; pending balances, and manage invoice status.
          </Text>
        </div>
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
            style={{ background: '#2563EB', borderColor: '#2563EB', borderRadius: 8, fontWeight: 700, height: 38 }}
          >
            Create Invoice
          </Button>
        )}
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
        {[
          { label: 'Total Invoiced', val: `₹${stats.totalInvoiced.toLocaleString('en-IN')}`, color: '#1D4ED8', bg: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)', border: '#BFDBFE' },
          { label: 'Total Paid', val: `₹${stats.totalPaid.toLocaleString('en-IN')}`, color: '#047857', bg: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)', border: '#A7F3D0' },
          { label: 'Pending Amount', val: `₹${stats.totalPending.toLocaleString('en-IN')}`, color: '#BE123C', bg: 'linear-gradient(135deg, #FFF1F2 0%, #FFE4E6 100%)', border: '#FECDD3' },
          { label: 'Active Invoices', val: stats.count, color: '#6D28D9', bg: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)', border: '#DDD6FE' },
        ].map((k) => (
          <Col xs={12} sm={6} key={k.label}>
            <Card
              variant="borderless"
              style={{ borderRadius: 14, background: k.bg, border: `1px solid ${k.border}`, height: '100%' }}
              styles={{ body: { padding: 16 } }}
            >
              <Text style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>{k.label}</Text>
              <Title level={4} style={{ margin: '6px 0 0', color: k.color, fontWeight: 800 }}>{k.val}</Title>
            </Card>
          </Col>
        ))}
      </Row>

      <Card variant="borderless" style={{ borderRadius: 14, border: '1px solid #E2E8F0' }}>
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} sm={12} md={8}>
            <Input
              prefix={<Search size={14} color="#94A3B8" />}
              placeholder="Search Invoice #, Client, Project..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
            />
          </Col>
          <Col xs={12} sm={8} md={5}>
            <Select style={{ width: '100%' }} value={statusFilter} onChange={setStatusFilter}>
              <Select.Option value="ALL">All Statuses</Select.Option>
              <Select.Option value="Paid">Paid</Select.Option>
              <Select.Option value="Partially Paid">Partially Paid</Select.Option>
              <Select.Option value="Unpaid">Unpaid</Select.Option>
              <Select.Option value="Overdue">Overdue</Select.Option>
              <Select.Option value="Cancelled">Cancelled</Select.Option>
            </Select>
          </Col>
        </Row>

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
                  onChange={() => form.setFieldValue('projectId', undefined)}
                  options={clients.map((c) => ({ value: c.id, label: c.name }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="projectId" label="Project" rules={[{ required: true, message: 'Select a project' }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select Project"
                  options={filteredProjects.map((p) => ({ value: p.id, label: p.name }))}
                  onChange={(projectId) => {
                    const proj = projects.find((p) => p.id === projectId);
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
                  }}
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
            <Col span={12}>
              <Form.Item name="subtotal" label="Subtotal (₹)" rules={[{ required: true }]}>
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="taxAmount" label="Tax Amount (₹)">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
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
        width={480}
      >
        {viewing && (
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <Tag color={statusColor[viewing.status] || 'default'}>{viewing.status}</Tag>
            <div><Text type="secondary">Client:</Text> <strong>{viewing.clientName}</strong></div>
            <div><Text type="secondary">Project:</Text> <strong>{viewing.projectName}</strong></div>
            <div><Text type="secondary">Issue Date:</Text> <strong>{dayjs(viewing.issueDate).format('DD-MM-YYYY')}</strong></div>
            <div><Text type="secondary">Due Date:</Text> <strong>{dayjs(viewing.dueDate).format('DD-MM-YYYY')}</strong></div>
            <div><Text type="secondary">Subtotal:</Text> <strong>₹{viewing.subtotal.toLocaleString('en-IN')}</strong></div>
            <div><Text type="secondary">Tax:</Text> <strong>₹{viewing.taxAmount.toLocaleString('en-IN')}</strong></div>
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
