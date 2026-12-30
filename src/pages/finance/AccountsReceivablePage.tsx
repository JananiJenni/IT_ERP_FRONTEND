import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Drawer,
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
import { AlertCircle, CheckCircle2, Download, Edit3, Eye, FileText, Plus, Search, Wallet } from 'lucide-react';
import dayjs, { type Dayjs } from 'dayjs';
import {
  accountsReceivableService,
  type ReceivableItem,
  type ReceivableSummary,
} from '../../services/accountsReceivableService';
import { clientInvoiceService } from '../../services/clientInvoiceService';
import { clientPaymentService } from '../../services/clientPaymentService';
import { clientService } from '../../services/clientService';
import { projectService, type BackendProject } from '../../services/projectService';
import { useAuth } from '../../context/AuthContext';
import {
  getKolkataToday,
  parsePaymentTermsDays,
} from '../../utils/invoiceDateUtils';
import { SoftKpiCards } from '../../components/SoftKpiCards';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const WRITE_ROLES = new Set(['ADMIN', 'SUPER_ADMIN', 'ACCOUNTANT', 'FINANCE']);
const PAYMENT_METHODS = ['Bank Transfer', 'UPI', 'Card', 'Cheque', 'Cash'];

const REFERENCE_FIELD_META: Record<string, { label: string; required: boolean; placeholder: string }> = {
  'Bank Transfer': { label: 'UTR Number', required: true, placeholder: 'Enter UTR number' },
  UPI: { label: 'UPI Transaction ID', required: true, placeholder: 'Enter UPI transaction ID' },
  Card: { label: 'Transaction ID', required: true, placeholder: 'Enter card transaction ID' },
  Cheque: { label: 'Cheque Number', required: true, placeholder: 'Enter cheque number' },
  Cash: { label: 'Receipt Number (optional)', required: false, placeholder: 'Optional receipt number' },
  Other: { label: 'Reference Number (optional)', required: false, placeholder: 'Optional reference number' },
};

const formatINR = (val: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(val);

const statusColorMap: Record<string, string> = {
  Paid: 'green',
  'Partially Paid': 'orange',
  Unpaid: 'blue',
  Overdue: 'red',
};

const bucketColorMap: Record<string, string> = {
  Paid: 'green',
  'No due date': 'default',
  'Not due': 'default',
  '0-30': 'gold',
  '31-60': 'orange',
  '61-90': 'volcano',
  'Above 90 Days': 'red',
};

function getDueInLabel(dueDateStr?: string): string | null {
  if (!dueDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dueDateStr)) return null;
  const todayStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  const [ty, tm, td] = todayStr.split('-').map(Number);
  const [dy, dm, dd] = dueDateStr.split('-').map(Number);
  const todayMs = Date.UTC(ty, tm - 1, td);
  const dueMs = Date.UTC(dy, dm - 1, dd);
  const diffDays = Math.floor((dueMs - todayMs) / 86_400_000);

  if (diffDays === 0) return 'Due today';
  if (diffDays > 0) return `Due in ${diffDays} ${diffDays === 1 ? 'day' : 'days'}`;
  return null;
}

export const AccountsReceivablePage: React.FC = () => {
  const { message, modal } = App.useApp();
  const { user } = useAuth();
  const normalizedRole = String(user?.role || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');
  const canWrite = WRITE_ROLES.has(normalizedRole);

  const [items, setItems] = useState<ReceivableItem[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<ReceivableSummary | null>(null);
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [viewing, setViewing] = useState<ReceivableItem | null>(null);
  const [editing, setEditing] = useState<ReceivableItem | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editForm] = Form.useForm();
  const watchedEditPaymentAmount = Form.useWatch('paymentAmount', editForm);
  const watchedEditPaymentMethod = Form.useWatch('paymentMethod', editForm);
  const currentEditBalance = useMemo(() => {
    if (!editing) return 0;
    return Math.max(0, Number((editing.invoiceAmount - editing.paidAmount).toFixed(2)));
  }, [editing]);
  const computedEditBalanceAfter = useMemo(() => {
    const amt = Number(watchedEditPaymentAmount ?? 0);
    if (!Number.isFinite(amt) || amt <= 0) return currentEditBalance;
    return Math.max(0, Number((currentEditBalance - amt).toFixed(2)));
  }, [currentEditBalance, watchedEditPaymentAmount]);

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [dueDateManual, setDueDateManual] = useState(false);
  const [defaultTermsDays, setDefaultTermsDays] = useState(30);
  const [defaultGstRate, setDefaultGstRate] = useState<number>(0);
  const [clients, setClients] = useState<Array<{ id: string; name: string }>>([]);
  const [projects, setProjects] = useState<BackendProject[]>([]);
  const [activeInvoiceProjectIds, setActiveInvoiceProjectIds] = useState<Set<string>>(
    new Set(),
  );
  const [createForm] = Form.useForm();
  const selectedClientId = Form.useWatch('clientId', createForm);
  const selectedProjectId = Form.useWatch('projectId', createForm);
  const watchedIssueDate = Form.useWatch('issueDate', createForm);
  const watchedCreateSubtotal = Form.useWatch('subtotal', createForm);
  const watchedCreateGstRate = Form.useWatch('gstRate', createForm);

  const computedCreateTaxAmount = useMemo(() => {
    const sub = Number(watchedCreateSubtotal ?? 0);
    const rate = Number(watchedCreateGstRate ?? 0);
    if (!Number.isFinite(sub) || !Number.isFinite(rate) || sub <= 0 || rate <= 0) {
      return 0;
    }
    return Number(((sub * rate) / 100).toFixed(2));
  }, [watchedCreateSubtotal, watchedCreateGstRate]);

  const computedCreateTotalAmount = useMemo(() => {
    const sub = Number(watchedCreateSubtotal ?? 0);
    if (!Number.isFinite(sub) || sub <= 0) return computedCreateTaxAmount;
    return Number((sub + computedCreateTaxAmount).toFixed(2));
  }, [watchedCreateSubtotal, computedCreateTaxAmount]);

  useEffect(() => {
    if (createOpen) {
      createForm.setFieldValue('taxAmount', computedCreateTaxAmount);
    }
  }, [createOpen, computedCreateTaxAmount, createForm]);

  const buildQueryParams = useCallback(
    (includePagination = true) => ({
      search: search.trim() || undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
      fromDate: dateRange?.[0] ? dateRange[0].format('YYYY-MM-DD') : undefined,
      toDate: dateRange?.[1] ? dateRange[1].format('YYYY-MM-DD') : undefined,
      ...(includePagination ? { page, limit: pageSize } : {}),
    }),
    [search, statusFilter, dateRange, page, pageSize],
  );

  const loadReceivables = useCallback(async () => {
    setLoading(true);
    try {
      const res = await accountsReceivableService.getAll(buildQueryParams(true));
      setItems(Array.isArray(res.items) ? res.items : []);
      setTotal(res.total ?? 0);
      setSummary(res.summary ?? null);
    } catch (err: any) {
      setSummary(null);
      message.error(
        err?.response?.data?.message || 'Failed to load accounts receivable',
      );
    } finally {
      setLoading(false);
    }
  }, [buildQueryParams, message]);

  useEffect(() => {
    loadReceivables();
  }, [loadReceivables]);

  const loadCreateLookups = async () => {
    try {
      const [clientRes, projectRes, invoiceList, invoiceDefaults] = await Promise.all([
        clientService.getAll({ limit: 100 }),
        projectService.getAll({ limit: 100 }),
        clientInvoiceService.getAll(),
        clientInvoiceService.getDefaults().catch(() => null),
      ]);
      const fallbackDays = invoiceDefaults?.paymentTermsDays ?? 30;
      setDefaultTermsDays(fallbackDays);
      if (typeof invoiceDefaults?.defaultGstRate === 'number') {
        setDefaultGstRate(invoiceDefaults.defaultGstRate);
        if (!createForm.isFieldTouched('gstRate')) {
          createForm.setFieldValue('gstRate', invoiceDefaults.defaultGstRate);
        }
      }
      setClients(
        (clientRes?.items || []).map((c) => ({ id: c.id, name: c.name })),
      );
      setProjects(projectRes?.items || []);
      setActiveInvoiceProjectIds(
        new Set(
          (invoiceList || [])
            .filter((inv) => inv.recordStatus !== 'Cancelled')
            .map((inv) => inv.projectId),
        ),
      );
    } catch (err: any) {
      message.error(
        err?.response?.data?.message || 'Failed to load clients and projects',
      );
    }
  };

  const openCreateModal = async () => {
    setDueDateManual(false);
    setCreateOpen(true);
    await loadCreateLookups();
  };

  useEffect(() => {
    if (createOpen) {
      const todayIst = getKolkataToday();
      createForm.resetFields();
      createForm.setFieldsValue({
        issueDate: todayIst,
        dueDate: todayIst.add(defaultTermsDays, 'day'),
        gstRate: defaultGstRate,
        taxAmount: 0,
      });
    }
  }, [createOpen, createForm, defaultTermsDays]);

  const eligibleProjects = useMemo(() => {
    return projects.filter((p) => {
      if (selectedClientId && p.clientId !== selectedClientId) return false;
      const val = Number(p.projectValue ?? 0);
      if (val <= 0) return false;
      if (activeInvoiceProjectIds.has(p.id)) return false;
      return true;
    });
  }, [projects, selectedClientId, activeInvoiceProjectIds]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? null,
    [projects, selectedProjectId],
  );

  const recalculateDueDate = (
    nextIssueDate: Dayjs | undefined,
    nextProject: BackendProject | null,
    notifyIfManual = false,
  ) => {
    if (!nextIssueDate) return;
    if (dueDateManual) {
      if (notifyIfManual) {
        message.info('Due Date was manually selected and kept unchanged.');
      }
      return;
    }
    const termDays = parsePaymentTermsDays(
      nextProject?.paymentTerms,
      defaultTermsDays,
    );
    createForm.setFieldValue('dueDate', nextIssueDate.add(termDays, 'day'));
  };

  const handleCreateInvoice = async () => {
    const vals = await createForm.validateFields();
    const subtotal = Number(Number(vals.subtotal ?? 0).toFixed(2));
    const gstRate = Number(vals.gstRate ?? 0);
    const taxAmount = Number(((subtotal * gstRate) / 100).toFixed(2));
    const totalAmount = Number((subtotal + taxAmount).toFixed(2));
    const projectValue = Number(selectedProject?.projectValue ?? 0);

    if (projectValue > 0 && totalAmount > projectValue) {
      message.error(
        `Invoice total (${formatINR(totalAmount)}) cannot exceed project value (${formatINR(projectValue)})`,
      );
      return;
    }

    modal.confirm({
      title: 'Create Client Invoice?',
      content: `This will generate an official invoice for ${selectedProject?.code ?? ''} (${selectedProject?.name ?? ''}) totalling ${formatINR(totalAmount)}.`,
      okText: 'Create Invoice',
      onOk: async () => {
        setCreating(true);
        try {
          await clientInvoiceService.create({
            clientId: vals.clientId,
            projectId: vals.projectId,
            issueDate: vals.issueDate.format('YYYY-MM-DD'),
            dueDate: vals.dueDate.format('YYYY-MM-DD'),
            subtotal,
            gstRate,
            taxAmount,
            collectionOwner: vals.collectionOwner?.trim() || undefined,
            followUpNotes: vals.followUpNotes?.trim() || undefined,
            notes: vals.notes?.trim() || undefined,
          });
          message.success('Invoice created successfully');
          setCreateOpen(false);
          await loadReceivables();
        } catch (err: any) {
          message.error(
            err?.response?.data?.message || 'Failed to create invoice',
          );
        } finally {
          setCreating(false);
        }
      },
    });
  };

  const closeEditDrawer = () => {
    setEditing(null);
    editForm.resetFields();
  };

  const openEditModal = (rec: ReceivableItem) => {
    editForm.resetFields();
    setEditing(rec);
    void accountsReceivableService
      .getAll({ search: rec.invoiceNumber, limit: 50 })
      .then((res) => {
        const fresh = res.items.find((item) => item.id === rec.id);
        if (fresh) {
          setEditing((prev) => (prev?.id === rec.id ? fresh : prev));
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (editing) {
      editForm.resetFields();
      editForm.setFieldsValue({
        dueDate: editing.dueDate ? dayjs(editing.dueDate, 'YYYY-MM-DD') : undefined,
        collectionOwner: editing.collectionOwner ?? '',
        followUpNotes: editing.followUpNotes ?? '',
        notes: editing.notes ?? '',
        paymentAmount: undefined,
        paymentMethod: undefined,
        referenceNumber: undefined,
        paymentDate: getKolkataToday(),
        nextPaymentDate: editing.nextPaymentDate
          ? dayjs(editing.nextPaymentDate, 'YYYY-MM-DD')
          : undefined,
      });
    }
  }, [editing, editForm]);

  const handleSaveEdit = async () => {
    if (!editing || savingEdit) return;
    const vals = await editForm.validateFields();
    setSavingEdit(true);
    try {
      const hasPayment =
        vals.paymentAmount !== undefined &&
        vals.paymentAmount !== null &&
        Number(vals.paymentAmount) > 0;
      const balanceAfter = hasPayment
        ? Math.max(0, Number((currentEditBalance - Number(vals.paymentAmount)).toFixed(2)))
        : currentEditBalance;

      const trimmedRef =
        typeof vals.referenceNumber === 'string' ? vals.referenceNumber.trim() : '';

      const updated = await accountsReceivableService.update(editing.id, {
        collectionOwner: vals.collectionOwner ?? '',
        followUpNotes: vals.followUpNotes ?? '',
        notes: vals.notes ?? '',
        ...(hasPayment
          ? {
              paymentAmount: Number(Number(vals.paymentAmount).toFixed(2)),
              paymentMethod: vals.paymentMethod,
              ...(trimmedRef ? { referenceNumber: trimmedRef } : {}),
              paymentDate: vals.paymentDate.format('YYYY-MM-DD'),
            }
          : {}),
        ...(balanceAfter <= 0
          ? { nextPaymentDate: null }
          : vals.nextPaymentDate
            ? { nextPaymentDate: vals.nextPaymentDate.format('YYYY-MM-DD') }
            : editing.nextPaymentDate
              ? { nextPaymentDate: null }
              : {}),
      });
      if (updated?.warning) {
        message.warning(updated.warning);
      }
      message.success(hasPayment ? 'Payment recorded and receivable updated' : 'Receivable updated successfully');
      setEditing(null);
      await Promise.all([
        loadReceivables(),
        clientPaymentService.getAll().catch(() => []),
      ]);
    } catch (err: any) {
      message.error(
        err?.response?.data?.message || 'Failed to update receivable',
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const blob = await accountsReceivableService.exportCsv(buildQueryParams(false));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'accounts-receivable.csv';
      a.click();
      URL.revokeObjectURL(url);
      message.success('Exported accounts receivable CSV');
    } catch (err: any) {
      message.error(
        err?.response?.data?.message || 'Failed to export CSV',
      );
    }
  };

  const columns: ColumnsType<ReceivableItem> = [
    {
      title: 'Invoice No',
      dataIndex: 'invoiceNumber',
      key: 'invoiceNumber',
      width: 145,
      render: (val: string) => <Text strong>{val}</Text>,
    },
    {
      title: 'Client',
      dataIndex: 'clientName',
      key: 'clientName',
      width: 150,
    },
    {
      title: 'Project',
      key: 'project',
      width: 210,
      render: (_, rec) => `${rec.projectCode} - ${rec.projectName}`,
    },
    {
      title: 'Ageing Bucket',
      dataIndex: 'ageingBucket',
      key: 'ageingBucket',
      width: 140,
      render: (b: string, rec: ReceivableItem) => {
        const effectiveDue =
          rec.receivableAmount > 0 && rec.nextPaymentDate
            ? rec.nextPaymentDate
            : rec.dueDate;
        const dueInLabel = b === 'Not due' ? getDueInLabel(effectiveDue) : null;
        return (
          <div>
            <Tag color={bucketColorMap[b] || 'default'}>{b}</Tag>
            {dueInLabel && (
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                {dueInLabel}
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: 'Days Overdue',
      dataIndex: 'daysOverdue',
      key: 'daysOverdue',
      width: 120,
      align: 'right',
      sorter: (a, b, sortOrder) => {
        const aMissing = typeof a.daysOverdue !== 'number';
        const bMissing = typeof b.daysOverdue !== 'number';
        if (aMissing && bMissing) return 0;
        const sign = sortOrder === 'descend' ? -1 : 1;
        if (aMissing) return 1 * sign;
        if (bMissing) return -1 * sign;
        return (a.daysOverdue as number) - (b.daysOverdue as number);
      },
      render: (d: number | '-') =>
        typeof d === 'number' ? (d > 0 ? <Text type="danger">{d} d</Text> : '0') : '-',
    },
    {
      title: 'Owner',
      dataIndex: 'collectionOwner',
      key: 'collectionOwner',
      width: 140,
      render: (v: string) => v || '—',
    },
    {
      title: 'Due Date',
      dataIndex: 'dueDate',
      key: 'dueDate',
      width: 120,
    },
    {
      title: 'Next Payment Date',
      dataIndex: 'nextPaymentDate',
      key: 'nextPaymentDate',
      width: 145,
      render: (v: string) => v || '—',
    },
    {
      title: 'Invoice Total',
      dataIndex: 'invoiceAmount',
      key: 'invoiceAmount',
      width: 135,
      align: 'right',
      render: (val: number) => formatINR(val),
    },
    {
      title: 'Paid',
      dataIndex: 'paidAmount',
      key: 'paidAmount',
      width: 125,
      align: 'right',
      render: (val: number) => formatINR(val),
    },
    {
      title: 'Receivable (INR)',
      dataIndex: 'receivableAmount',
      key: 'receivableAmount',
      width: 150,
      align: 'right',
      render: (val: number) => <Text strong>{formatINR(val)}</Text>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (s: string) => <Tag color={statusColorMap[s] || 'default'}>{s}</Tag>,
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 100,
      fixed: 'right',
      render: (_, rec) => (
        <Space size={4}>
          <Button
            type="text"
            size="small"
            icon={<Eye size={14} />}
            onClick={() => setViewing(rec)}
          />
          {canWrite && (
            <Button
              type="text"
              size="small"
              icon={<Edit3 size={14} />}
              onClick={() => openEditModal(rec)}
            />
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="reports-module">
      <div className="reports-hero">
        <div>
          <div className="reports-hero__eyebrow">FINANCE / ACCOUNTS RECEIVABLE</div>
          <Title level={2} className="reports-hero__title">
            Accounts Receivable
          </Title>
          <div className="reports-hero__subtitle">
            Track billed client invoices, ageing buckets, due dates, and collection follow-ups.
          </div>
        </div>
        <Space wrap className="reports-hero__actions">
          <Button icon={<Download size={15} />} onClick={handleExportCsv}>
            Export CSV
          </Button>
          {canWrite && (
            <Button type="primary" icon={<Plus size={15} />} onClick={openCreateModal}>
              Create Invoice
            </Button>
          )}
        </Space>
      </div>

      <SoftKpiCards
        loading={loading}
        items={[
          {
            key: 'totalReceivable',
            title: 'Total Receivable',
            value: summary ? formatINR(summary.totalInvoiced) : '-',
            subtitle: summary ? `${summary.totalRecords} invoices` : '-',
            icon: FileText,
          },
          {
            key: 'received',
            title: 'Received',
            value: summary ? formatINR(summary.totalPaid) : '-',
            subtitle: summary ? `${summary.paidCount} paid invoices` : '-',
            icon: CheckCircle2,
          },
          {
            key: 'outstanding',
            title: 'Outstanding',
            value: summary ? formatINR(summary.totalReceivable) : '-',
            subtitle: summary ? `${summary.unpaidCount + summary.partiallyPaidCount} open invoices` : '-',
            icon: Wallet,
          },
          {
            key: 'overdue',
            title: 'Overdue',
            value: summary ? summary.overdueCount : '-',
            subtitle: 'Past effective due date',
            icon: AlertCircle,
          },
        ]}
      />

      <div className="reports-filter-bar">
        <Space wrap size="middle">
          <Input
            allowClear
            prefix={<Search size={14} />}
            placeholder="Search invoice, client, project, or owner..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            style={{ width: 280 }}
          />
          <Select
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            style={{ width: 170 }}
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'Paid', label: 'Paid' },
              { value: 'Partially Paid', label: 'Partially Paid' },
              { value: 'Unpaid', label: 'Unpaid' },
              { value: 'Overdue', label: 'Overdue' },
            ]}
          />
          <RangePicker
            value={dateRange}
            onChange={(vals) => {
              setDateRange(vals);
              setPage(1);
            }}
          />
        </Space>
      </div>

      <Card variant="borderless" className="reports-panel-card">
        {items.length || loading ? (
          <Table
            className="deep-purple-table"
            rowKey="id"
            loading={loading}
            columns={columns}
            dataSource={items}
            pagination={{
              current: page,
              pageSize,
              total,
              showSizeChanger: true,
              onChange: (nextPage, nextSize) => {
                setPage(nextPage);
                setPageSize(nextSize);
              },
            }}
            scroll={{ x: 'max-content' }}
          />
        ) : (
          <Empty description="No matching receivables found" />
        )}
      </Card>

      <Drawer
        open={Boolean(editing)}
        placement="right"
        size={560}
        styles={{ wrapper: { maxWidth: '100vw' } }}
        title={editing ? `Edit Receivable — ${editing.invoiceNumber}` : 'Edit Receivable'}
        onClose={closeEditDrawer}
        destroyOnHidden
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={closeEditDrawer} disabled={savingEdit}>
              Cancel
            </Button>
            <Button type="primary" loading={savingEdit} onClick={handleSaveEdit}>
              Save Changes
            </Button>
          </div>
        }
      >
        <Form form={editForm} layout="vertical">
          <Form.Item label="Client Name">
            <div
              style={{
                padding: '6px 11px',
                minHeight: 32,
                borderRadius: 8,
                backgroundColor: '#f5f5f5',
                border: '1px solid #d9d9d9',
                color: 'rgba(0, 0, 0, 0.45)',
                cursor: 'not-allowed',
                userSelect: 'none',
                lineHeight: '20px',
              }}
            >
              {editing?.clientName || '—'}
            </div>
          </Form.Item>
          <Row gutter={12}>
            <Col xs={24} sm={8}>
              <Form.Item label="Invoice Total">
                <Input value={formatINR(editing?.invoiceAmount ?? 0)} readOnly disabled />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item label="Already Paid">
                <Input value={formatINR(editing?.paidAmount ?? 0)} readOnly disabled />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item label="Balance">
                <Input value={formatINR(computedEditBalanceAfter)} readOnly disabled />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={8}>
              <Form.Item
                name="paymentAmount"
                label={<span style={{ whiteSpace: 'nowrap' }}>New Payment Amount</span>}
                rules={[
                  {
                    validator: (_, val) => {
                      if (val === undefined || val === null || val === '') {
                        return Promise.resolve();
                      }
                      const num = Number(val);
                      if (!Number.isFinite(num) || num <= 0) {
                        return Promise.reject(new Error('Must be greater than 0'));
                      }
                      if (num > currentEditBalance) {
                        return Promise.reject(
                          new Error(`Cannot exceed ${formatINR(currentEditBalance)}`),
                        );
                      }
                      return Promise.resolve();
                    },
                  },
                ]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0.01}
                  precision={2}
                  placeholder="Optional"
                  disabled={currentEditBalance <= 0}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="paymentMethod"
                label="Payment Method"
                dependencies={['paymentAmount']}
                rules={[
                  ({ getFieldValue }) => ({
                    validator: (_, val) => {
                      const amt = getFieldValue('paymentAmount');
                      if (amt !== undefined && amt !== null && Number(amt) > 0 && !val) {
                        return Promise.reject(new Error('Select payment method'));
                      }
                      return Promise.resolve();
                    },
                  }),
                ]}
              >
                <Select
                  allowClear
                  placeholder="Select method"
                  disabled={currentEditBalance <= 0}
                  options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
                  onChange={() => editForm.setFieldValue('referenceNumber', undefined)}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="paymentDate"
                label="Payment Date"
                dependencies={['paymentAmount']}
                rules={[
                  ({ getFieldValue }) => ({
                    validator: (_, val) => {
                      const amt = getFieldValue('paymentAmount');
                      if (amt !== undefined && amt !== null && Number(amt) > 0 && !val) {
                        return Promise.reject(new Error('Select payment date'));
                      }
                      return Promise.resolve();
                    },
                  }),
                ]}
              >
                <DatePicker
                  style={{ width: '100%' }}
                  format="YYYY-MM-DD"
                  disabled={currentEditBalance <= 0}
                />
              </Form.Item>
            </Col>
          </Row>
          {watchedEditPaymentMethod && currentEditBalance > 0 && (() => {
            const meta = REFERENCE_FIELD_META[watchedEditPaymentMethod] ?? {
              label: 'Reference Number (optional)',
              required: false,
              placeholder: 'Optional reference number',
            };
            const hasAmount =
              watchedEditPaymentAmount !== undefined &&
              watchedEditPaymentAmount !== null &&
              Number(watchedEditPaymentAmount) > 0;
            return (
              <Form.Item
                name="referenceNumber"
                label={meta.label}
                dependencies={['paymentAmount', 'paymentMethod']}
                rules={[
                  ({ getFieldValue }) => ({
                    validator: (_, val) => {
                      const amt = getFieldValue('paymentAmount');
                      const trimmed = typeof val === 'string' ? val.trim() : '';
                      if (
                        amt !== undefined &&
                        amt !== null &&
                        Number(amt) > 0 &&
                        meta.required &&
                        !trimmed
                      ) {
                        return Promise.reject(
                          new Error(`${meta.label} is required`),
                        );
                      }
                      return Promise.resolve();
                    },
                  }),
                ]}
                required={hasAmount && meta.required}
              >
                <Input placeholder={meta.placeholder} />
              </Form.Item>
            );
          })()}
          <Row gutter={12}>
            <Col xs={24} sm={computedEditBalanceAfter > 0 ? 12 : 24}>
              <Form.Item name="dueDate" label="Due Date">
                <DatePicker
                  style={{ width: '100%' }}
                  format="YYYY-MM-DD"
                  disabled
                />
              </Form.Item>
            </Col>
            {computedEditBalanceAfter > 0 && (
              <Col xs={24} sm={12}>
                <Form.Item
                  name="nextPaymentDate"
                  label="Next Payment Date"
                  rules={[
                    {
                      validator: (_, val) => {
                        if (!val) return Promise.resolve();
                        const chosen = val.format('YYYY-MM-DD');
                        const todayStr = getKolkataToday().format('YYYY-MM-DD');
                        if (chosen !== editing?.nextPaymentDate && chosen < todayStr) {
                          return Promise.reject(new Error('Cannot be in the past'));
                        }
                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <DatePicker
                    style={{ width: '100%' }}
                    format="YYYY-MM-DD"
                    disabledDate={(current) => {
                      if (!current) return false;
                      const d = current.format('YYYY-MM-DD');
                      const todayStr = getKolkataToday().format('YYYY-MM-DD');
                      return d < todayStr && d !== editing?.nextPaymentDate;
                    }}
                  />
                </Form.Item>
              </Col>
            )}
          </Row>
          <Form.Item name="collectionOwner" label="Owner">
            <Input placeholder="e.g. Finance Desk or owner name" />
          </Form.Item>
          <Form.Item name="followUpNotes" label="Follow-up Notes">
            <Input.TextArea rows={3} placeholder="Collection follow-up notes..." />
          </Form.Item>
          <Form.Item name="notes" label="Invoice Notes">
            <Input.TextArea rows={2} placeholder="Optional invoice notes..." />
          </Form.Item>
        </Form>
      </Drawer>

      <Modal
        open={createOpen}
        title="Create Invoice"
        onCancel={() => setCreateOpen(false)}
        onOk={handleCreateInvoice}
        confirmLoading={creating}
        okText="Create Invoice"
        destroyOnHidden
      >
        <Form form={createForm} layout="vertical">
          <Form.Item
            name="clientId"
            label="Client"
            rules={[{ required: true, message: 'Client is required' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Select client"
              options={clients.map((c) => ({ value: c.id, label: c.name }))}
              onChange={() => createForm.setFieldValue('projectId', undefined)}
            />
          </Form.Item>
          <Form.Item
            name="projectId"
            label="Project (Unbilled projects only)"
            rules={[{ required: true, message: 'Project is required' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Select project"
              options={eligibleProjects.map((p) => ({
                value: p.id,
                label: `${p.code} - ${p.name} (Value: ${formatINR(Number(p.projectValue ?? 0))})`,
              }))}
              onChange={(projectId) => {
                const proj = projects.find((p) => p.id === projectId) ?? null;
                recalculateDueDate(createForm.getFieldValue('issueDate'), proj, true);
              }}
            />
          </Form.Item>
          {selectedProject && (
            <div style={{ marginBottom: 12 }}>
              <Text type="secondary">
                Max Invoice Total: {formatINR(Number(selectedProject.projectValue ?? 0))}
                {selectedProject.paymentTerms ? ` • Terms: ${selectedProject.paymentTerms}` : ''}
              </Text>
            </div>
          )}
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item
                name="issueDate"
                label="Issue Date"
                rules={[{ required: true, message: 'Issue date is required' }]}
              >
                <DatePicker
                  style={{ width: '100%' }}
                  format="YYYY-MM-DD"
                  onChange={(val) => {
                    if (val) {
                      recalculateDueDate(val, selectedProject, true);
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
                  { required: true, message: 'Due date is required' },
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
                  format="YYYY-MM-DD"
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
          </Row>
          <Row gutter={12}>
            <Col span={8}>
              <Form.Item
                name="subtotal"
                label="Subtotal (INR)"
                rules={[{ required: true, message: 'Subtotal is required' }]}
              >
                <InputNumber style={{ width: '100%' }} min={1} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="gstRate"
                label="GST (%)"
                rules={[{ required: true, message: 'GST % is required' }]}
              >
                <InputNumber style={{ width: '100%' }} min={0} max={40} precision={2} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="taxAmount" label="Tax Amount (INR)">
                <InputNumber style={{ width: '100%' }} min={0} readOnly disabled />
              </Form.Item>
            </Col>
          </Row>
          <div style={{ marginBottom: 12, textAlign: 'right' }}>
            <Text type="secondary">Total Amount (incl. GST): </Text>
            <Text strong style={{ fontSize: 15 }}>
              {formatINR(computedCreateTotalAmount)}
            </Text>
          </div>
          <Form.Item name="collectionOwner" label="Owner">
            <Input placeholder="Optional collection owner" />
          </Form.Item>
          <Form.Item name="followUpNotes" label="Follow-up Notes">
            <Input.TextArea rows={2} placeholder="Optional follow-up notes" />
          </Form.Item>
          <Form.Item name="notes" label="Invoice Notes">
            <Input.TextArea rows={2} placeholder="Optional invoice notes" />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        open={Boolean(viewing)}
        title={viewing ? `Receivable — ${viewing.invoiceNumber}` : 'Receivable'}
        size={480}
        onClose={() => setViewing(null)}
        extra={<FileText size={16} color="#2f5bea" />}
      >
        {viewing && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="Invoice No">{viewing.invoiceNumber}</Descriptions.Item>
            <Descriptions.Item label="Client">{viewing.clientName}</Descriptions.Item>
            <Descriptions.Item label="Project">
              {viewing.projectCode} - {viewing.projectName}
            </Descriptions.Item>
            <Descriptions.Item label="Issue Date">{viewing.issueDate}</Descriptions.Item>
            <Descriptions.Item label="Due Date">{viewing.dueDate}</Descriptions.Item>
            <Descriptions.Item label="Next Payment Date">
              {viewing.nextPaymentDate || '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Invoice Total">
              {formatINR(viewing.invoiceAmount)}
            </Descriptions.Item>
            <Descriptions.Item label="Paid Amount">
              {formatINR(viewing.paidAmount)}
            </Descriptions.Item>
            <Descriptions.Item label="Receivable (INR)">
              <Text strong>{formatINR(viewing.receivableAmount)}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="Days Overdue">{viewing.daysOverdue}</Descriptions.Item>
            <Descriptions.Item label="Ageing Bucket">
              <Tag color={bucketColorMap[viewing.ageingBucket] || 'default'}>
                {viewing.ageingBucket}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Status">
              <Tag color={statusColorMap[viewing.status] || 'default'}>
                {viewing.status}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Owner">
              {viewing.collectionOwner || '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Follow-up Notes">
              {viewing.followUpNotes || '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Invoice Notes">
              {viewing.notes || '—'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
};

export default AccountsReceivablePage;
