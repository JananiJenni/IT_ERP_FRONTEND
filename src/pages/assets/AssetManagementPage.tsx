import React, { useCallback, useEffect, useState } from 'react';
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
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Archive, Download, Edit3, Eye, FileText, Plus, Search } from 'lucide-react';
import dayjs, { type Dayjs } from 'dayjs';
import { useAuth } from '../../context/AuthContext';
import {
  assetService,
  type AssetItemRecord,
  type AssetSectionKey,
  type AssetSummary,
} from '../../services/assetService';
import { employeeService } from '../../services/employeeService';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const formatINR = (val: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(val);

const SECTION_META: Record<
  AssetSectionKey,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    addLabel: string;
    partyLabel: string;
    categoryLabel: string;
    dateLabel: string;
    dueLabel: string;
    amountLabel: string;
    statuses: string[];
    categories: string[];
  }
> = {
  'hardware-assets': {
    eyebrow: 'ASSET MANAGEMENT / HARDWARE',
    title: 'Hardware Assets',
    subtitle: 'Track company laptops, workstations, servers, monitors, serial numbers, and asset values.',
    addLabel: 'Add Hardware',
    partyLabel: 'Location / Branch',
    categoryLabel: 'Asset Type',
    dateLabel: 'Purchase Date',
    dueLabel: 'Warranty End',
    amountLabel: 'Asset Value (INR)',
    statuses: ['In Stock', 'Assigned', 'Under Repair', 'Retired'],
    categories: ['MacBook Pro', 'Linux Workstation', 'Cloud Server', 'Monitor / Dock', 'Other'],
  },
  'software-licenses': {
    eyebrow: 'ASSET MANAGEMENT / SOFTWARE',
    title: 'Software & License Management',
    subtitle: 'Manage SaaS subscriptions, IDE seats, cloud dev tools, renewal dates, and seat counts.',
    addLabel: 'Add License',
    partyLabel: 'Vendor',
    categoryLabel: 'License Type',
    dateLabel: 'Start Date',
    dueLabel: 'Renewal Date',
    amountLabel: 'Annual Cost (INR)',
    statuses: ['Active', 'Renewal Due', 'Expired', 'Retired'],
    categories: ['IDE / DevTools', 'Cloud SaaS', 'Design Suite', 'Security', 'Other'],
  },
  'asset-assignment': {
    eyebrow: 'ASSET MANAGEMENT / ASSIGNMENT',
    title: 'Asset Assignment Register',
    subtitle: 'Track hardware allocations to employees, departments, and return dates.',
    addLabel: 'Assign Asset',
    partyLabel: 'Employee',
    categoryLabel: 'Department',
    dateLabel: 'Assigned Date',
    dueLabel: 'Expected Return',
    amountLabel: 'Asset Value (INR)',
    statuses: ['Active', 'Returned', 'Pending Handover'],
    categories: [],
  },
  'asset-maintenance': {
    eyebrow: 'ASSET MANAGEMENT / MAINTENANCE',
    title: 'Maintenance & Warranty',
    subtitle: 'Monitor hardware warranty expirations, AMC contracts, and scheduled IT repair tickets.',
    addLabel: 'Log Maintenance',
    partyLabel: 'Vendor / Service Center',
    categoryLabel: 'Service Type',
    dateLabel: 'Service Date',
    dueLabel: 'Next Due Date',
    amountLabel: 'Repair Cost (INR)',
    statuses: ['Scheduled', 'In Progress', 'Completed', 'Cancelled'],
    categories: ['Warranty Claim', 'Battery Replacement', 'Preventive AMC', 'Upgrade', 'Other'],
  },
};

const DEFAULT_SUMMARY: AssetSummary = {
  totalRecords: 0,
  healthyCount: 0,
  attentionCount: 0,
  totalValue: 0,
};

const HEALTHY_STATUSES = new Set(['In Stock', 'Assigned', 'Active', 'Returned', 'Completed']);
const ATTENTION_STATUSES = new Set(['Under Repair', 'Renewal Due', 'Expired', 'Pending Handover', 'Scheduled', 'In Progress']);

export const AssetManagementPage: React.FC<{ section: AssetSectionKey }> = ({ section }) => {
  const { message } = App.useApp();
  const { user } = useAuth();
  const normalizedRole = String(user?.role || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');
  const canWriteSection =
    section === 'asset-maintenance'
      ? ['SUPER_ADMIN', 'ADMIN', 'FINANCE'].includes(normalizedRole)
      : ['SUPER_ADMIN', 'ADMIN'].includes(normalizedRole);
  const cfg = SECTION_META[section];

  const [items, setItems] = useState<AssetItemRecord[]>([]);
  const [summary, setSummary] = useState<AssetSummary>(DEFAULT_SUMMARY);
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);

  const [viewing, setViewing] = useState<AssetItemRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AssetItemRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const [hardwareOptions, setHardwareOptions] = useState<AssetItemRecord[]>([]);
  const [employeeOptions, setEmployeeOptions] = useState<any[]>([]);
  const [hardwareCodePreview, setHardwareCodePreview] = useState('');

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await assetService.list(section, {
        search: search.trim() || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        fromDate: dateRange?.[0] ? dateRange[0].format('YYYY-MM-DD') : undefined,
        toDate: dateRange?.[1] ? dateRange[1].format('YYYY-MM-DD') : undefined,
      });
      setItems(res.items ?? []);
      setSummary(res.summary ?? DEFAULT_SUMMARY);
    } catch (err: any) {
      message.error(err?.response?.data?.message || `Failed to load ${cfg.title}`);
    } finally {
      setLoading(false);
    }
  }, [section, search, statusFilter, dateRange, cfg.title, message]);

  useEffect(() => {
    setSearch('');
    setStatusFilter('all');
    setDateRange(null);
    setViewing(null);
    setModalOpen(false);
    setEditing(null);
  }, [section]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const loadLookups = async () => {
    if (section !== 'asset-assignment' && section !== 'asset-maintenance') return;
    try {
      const hwRes = await assetService.list('hardware-assets');
      setHardwareOptions(hwRes.items ?? []);
      if (section === 'asset-assignment') {
        const empRes = await employeeService.getAll({ limit: 100 });
        setEmployeeOptions((empRes.items ?? []).filter((e: any) => e.isActive !== false));
      }
    } catch {
      // handled on submit if missing
    }
  };

  const openCreate = async () => {
    setEditing(null);
    setHardwareCodePreview('');
    setModalOpen(true);
    if (section === 'hardware-assets') {
      assetService
        .getNextHardwareCode()
        .then((code) => setHardwareCodePreview(code))
        .catch(() => { });
    }
    await loadLookups();
  };

  const openEdit = async (rec: AssetItemRecord) => {
    setEditing(rec);
    setModalOpen(true);
    await loadLookups();
  };

  useEffect(() => {
    if (!modalOpen) return;
    if (editing) {
      form.setFieldsValue({
        title: editing.title,
        serialNumber: editing.serialNumber || '',
        party: editing.party,
        category: editing.category,
        owner: editing.owner === '—' ? '' : editing.owner,
        seatCount: editing.seatCount ?? 1,
        date: editing.date ? dayjs(editing.date) : undefined,
        dueDate: editing.dueDate ? dayjs(editing.dueDate) : undefined,
        returnedDate: editing.returnedDate ? dayjs(editing.returnedDate) : undefined,
        amountOrHours: editing.amountOrHours,
        status: editing.status,
        notes: editing.notes,
      });
    } else {
      form.resetFields();
      form.setFieldsValue({
        category: cfg.categories[0],
        status: cfg.statuses[0],
        seatCount: 1,
        date: dayjs(),
        amountOrHours: 0,
      });
    }
  }, [modalOpen, editing, form, cfg.categories, cfg.statuses]);

  const handleSave = async () => {
    const vals = await form.validateFields();
    setSaving(true);
    try {
      let savedRecord: AssetItemRecord | null = null;
      if (section === 'hardware-assets') {
        const payload = {
          title: vals.title,
          serialNumber: editing
            ? (vals.serialNumber?.trim() ?? '')
            : (vals.serialNumber?.trim() || undefined),
          location: vals.party,
          assetType: vals.category,
          purchaseDate: vals.date.format('YYYY-MM-DD'),
          warrantyEndDate: vals.dueDate
            ? vals.dueDate.format('YYYY-MM-DD')
            : (editing ? null : undefined),
          assetValue: Number(vals.amountOrHours ?? 0),
          status: vals.status,
          notes: editing ? (vals.notes ?? '') : (vals.notes || undefined),
        };
        if (editing) savedRecord = await assetService.update(section, editing.id, payload);
        else savedRecord = await assetService.create(section, payload);
      } else if (section === 'software-licenses') {
        const payload = {
          title: vals.title,
          vendor: vals.party,
          licenseType: vals.category,
          owner: vals.owner,
          seatCount: Number(vals.seatCount ?? 1),
          startDate: vals.date.format('YYYY-MM-DD'),
          renewalDate: vals.dueDate.format('YYYY-MM-DD'),
          annualCost: Number(vals.amountOrHours ?? 0),
          status: vals.status,
          notes: vals.notes,
        };
        if (editing) savedRecord = await assetService.update(section, editing.id, payload);
        else savedRecord = await assetService.create(section, payload);
      } else if (section === 'asset-assignment') {
        if (editing) {
          savedRecord = await assetService.update(section, editing.id, {
            expectedReturnDate: vals.dueDate ? vals.dueDate.format('YYYY-MM-DD') : undefined,
            returnedDate: vals.returnedDate ? vals.returnedDate.format('YYYY-MM-DD') : undefined,
            status: vals.status,
            notes: vals.notes,
          });
        } else {
          savedRecord = await assetService.create(section, {
            assetId: vals.assetId,
            employeeId: vals.employeeId,
            assignedDate: vals.date.format('YYYY-MM-DD'),
            expectedReturnDate: vals.dueDate ? vals.dueDate.format('YYYY-MM-DD') : undefined,
            status: vals.status,
            notes: vals.notes,
          });
        }
      } else if (section === 'asset-maintenance') {
        if (editing) {
          savedRecord = await assetService.update(section, editing.id, {
            vendor: vals.party,
            serviceType: vals.category,
            owner: vals.owner,
            serviceDate: vals.date.format('YYYY-MM-DD'),
            nextDueDate: vals.dueDate ? vals.dueDate.format('YYYY-MM-DD') : undefined,
            repairCost: Number(vals.amountOrHours ?? 0),
            status: vals.status,
            notes: vals.notes,
          });
        } else {
          savedRecord = await assetService.create(section, {
            assetId: vals.assetId,
            vendor: vals.party,
            serviceType: vals.category,
            owner: vals.owner,
            serviceDate: vals.date.format('YYYY-MM-DD'),
            nextDueDate: vals.dueDate ? vals.dueDate.format('YYYY-MM-DD') : undefined,
            repairCost: Number(vals.amountOrHours ?? 0),
            status: vals.status,
            notes: vals.notes,
          });
        }
      }
      if (editing) {
        message.success(
          savedRecord?.code
            ? `${savedRecord.code} updated successfully`
            : 'Record updated successfully',
        );
      } else {
        message.success(
          savedRecord?.code
            ? `${savedRecord.code} created successfully`
            : 'Record created successfully',
        );
      }
      setModalOpen(false);
      await loadItems();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to save record');
    } finally {
      setSaving(false);
    }
  };

  const handleRetire = async (rec: AssetItemRecord) => {
    if (section !== 'hardware-assets' && section !== 'software-licenses') return;
    try {
      await assetService.retire(section, rec.id);
      message.success(`${rec.code} retired`);
      await loadItems();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to retire record');
    }
  };

  const exportCsv = () => {
    if (!items.length) {
      message.warning('No records to export.');
      return;
    }
    const headers = ['Code', 'Title', cfg.partyLabel, cfg.categoryLabel, 'Owner', cfg.dateLabel, cfg.dueLabel, cfg.amountLabel, 'Status'];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = items.map((r) =>
      [r.code, r.title, r.party, r.category, r.owner, r.date, r.dueDate || '—', r.amountOrHours, r.status]
        .map(esc)
        .join(','),
    );
    const blob = new Blob(['\uFEFF' + [headers.map(esc).join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${section}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    message.success(`Exported ${items.length} records`);
  };

  const columns: ColumnsType<AssetItemRecord> = [
    { title: 'ID', dataIndex: 'code', key: 'code', width: 105 },
    {
      title: 'Title',
      dataIndex: 'title',
      key: 'title',
      sorter: (a, b) => a.title.localeCompare(b.title),
    },
    { title: cfg.partyLabel, dataIndex: 'party', key: 'party' },
    { title: cfg.categoryLabel, dataIndex: 'category', key: 'category', render: (c: string) => <Tag color="blue">{c}</Tag> },
    { title: 'Owner', dataIndex: 'owner', key: 'owner' },
    {
      title: cfg.dueLabel,
      dataIndex: 'dueDate',
      key: 'dueDate',
      sorter: (a, b, sortOrder) => {
        if (!a.dueDate && !b.dueDate) return 0;
        const sign = sortOrder === 'descend' ? -1 : 1;
        if (!a.dueDate) return 1 * sign;
        if (!b.dueDate) return -1 * sign;
        return a.dueDate.localeCompare(b.dueDate);
      },
      render: (v: string) => v || '—',
    },
    {
      title: cfg.amountLabel,
      dataIndex: 'amountOrHours',
      key: 'amountOrHours',
      align: 'right',
      sorter: (a, b) => a.amountOrHours - b.amountOrHours,
      render: (val: number) => formatINR(val),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (s: string) => {
        const color = HEALTHY_STATUSES.has(s) ? 'green' : ATTENTION_STATUSES.has(s) ? 'orange' : 'default';
        return <Tag color={color}>{s}</Tag>;
      },
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 120,
      fixed: 'right',
      render: (_, rec) => (
        <Space size={4}>
          <Button type="text" size="small" icon={<Eye size={14} />} onClick={() => setViewing(rec)} />
          {canWriteSection && (
            <Button type="text" size="small" icon={<Edit3 size={14} />} onClick={() => openEdit(rec)} />
          )}
          {canWriteSection && (section === 'hardware-assets' || section === 'software-licenses') && rec.status !== 'Retired' && (() => {
            const isAssignedHardware =
              section === 'hardware-assets' &&
              (Boolean(rec.assignedEmployeeId) || rec.status === 'Assigned');
            if (isAssignedHardware) {
              return (
                <Tooltip title="Cannot retire an assigned asset. Mark it returned first.">
                  <Button
                    type="text"
                    size="small"
                    danger
                    icon={<Archive size={14} />}
                    onClick={() =>
                      message.warning(
                        'Cannot retire an assigned asset. Mark it returned first.',
                      )
                    }
                  />
                </Tooltip>
              );
            }
            return (
              <Popconfirm
                title={`Retire ${rec.code}?`}
                description="Retired assets keep their history and cannot be assigned."
                onConfirm={() => handleRetire(rec)}
                okText="Retire"
              >
                <Button type="text" size="small" danger icon={<Archive size={14} />} />
              </Popconfirm>
            );
          })()}
        </Space>
      ),
    },
  ];

  const assignableAssets = hardwareOptions.filter((a) => a.status === 'In Stock');
  const maintainableAssets = hardwareOptions.filter((a) => a.status !== 'Retired');

  return (
    <div className="reports-module">
      <div className="reports-hero">
        <div>
          <div className="reports-hero__eyebrow">{cfg.eyebrow}</div>
          <Title level={2} className="reports-hero__title">{cfg.title}</Title>
          <div className="reports-hero__subtitle">{cfg.subtitle}</div>
        </div>
        <Space wrap className="reports-hero__actions">
          <Button icon={<Download size={15} />} onClick={exportCsv}>Export CSV</Button>
          {canWriteSection && (
            <Button type="primary" icon={<Plus size={15} />} onClick={openCreate}>{cfg.addLabel}</Button>
          )}
        </Space>
      </div>

      <Row gutter={[14, 14]}>
        <Col xs={24} sm={12} lg={6}>
          <Card variant="borderless" className="reports-kpi-card">
            <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Total Records</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#0b1b3f' }}>{summary.totalRecords}</Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant="borderless" className="reports-kpi-card">
            <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Healthy / Active</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#16a34a' }}>{summary.healthyCount}</Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant="borderless" className="reports-kpi-card">
            <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Attention / Renewal Due</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#dc2626' }}>{summary.attentionCount}</Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant="borderless" className="reports-kpi-card">
            <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>{cfg.amountLabel}</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#2f5bea' }}>{formatINR(summary.totalValue)}</Title>
          </Card>
        </Col>
      </Row>

      <div className="reports-filter-bar">
        <Space wrap size="middle">
          <Input
            allowClear
            prefix={<Search size={14} />}
            placeholder="Search code, title, party, or owner..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 260 }}
          />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 180 }}
            options={[{ value: 'all', label: 'All Statuses' }, ...cfg.statuses.map((s) => ({ value: s, label: s }))]}
          />
          <RangePicker value={dateRange} onChange={(vals) => setDateRange(vals)} />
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
            pagination={{ pageSize: 8 }}
            scroll={{ x: 'max-content' }}
          />
        ) : (
          <Empty description="No matching records found" />
        )}
      </Card>

      <Modal
        open={modalOpen}
        title={editing ? `Edit ${cfg.title} (${editing.code})` : cfg.addLabel}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={saving}
        okText={editing ? 'Save Changes' : 'Create'}
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          {section === 'hardware-assets' && (
            <Form.Item label={editing ? 'Hardware ID' : 'Hardware ID (Preview)'}>
              <Input
                readOnly
                disabled
                value={editing ? editing.code : hardwareCodePreview}
                placeholder="Auto-generated on save"
              />
            </Form.Item>
          )}
          {(section === 'hardware-assets' || section === 'software-licenses') && (
            <Form.Item name="title" label="Title" rules={[{ required: true, message: 'Title is required' }]}>
              <Input />
            </Form.Item>
          )}

          {section === 'hardware-assets' && (
            <Form.Item name="serialNumber" label="Serial Number (Optional)">
              <Input placeholder="Unique serial number per company" />
            </Form.Item>
          )}

          {(section === 'asset-assignment' || section === 'asset-maintenance') && !editing && (
            <Form.Item name="assetId" label="Hardware Asset" rules={[{ required: true, message: 'Select an asset' }]}>
              <Select
                showSearch
                optionFilterProp="label"
                filterOption={(input, option) =>
                  String(option?.label ?? '').toLowerCase().includes(input.trim().toLowerCase())
                }
                placeholder="Select hardware asset"
                options={(section === 'asset-assignment' ? assignableAssets : maintainableAssets).map((a) => {
                  const base = [a.code, a.title]
                    .map((p) => String(p || '').trim())
                    .filter(Boolean)
                    .join(' — ');
                  const statusText = a.status ? `(${a.status})` : '';
                  return {
                    value: a.id,
                    label: [base, statusText].filter(Boolean).join(' '),
                  };
                })}
              />
            </Form.Item>
          )}

          {section === 'asset-assignment' && !editing && (
            <Form.Item name="employeeId" label="Employee" rules={[{ required: true, message: 'Select an employee' }]}>
              <Select
                showSearch
                optionFilterProp="label"
                filterOption={(input, option) =>
                  String(option?.label ?? '').toLowerCase().includes(input.trim().toLowerCase())
                }
                placeholder="Select employee"
                options={employeeOptions.map((e) => {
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
          )}

          {(section === 'hardware-assets' || section === 'software-licenses' || section === 'asset-maintenance') && (
            <Row gutter={12}>
              <Col span={12}>
                <Form.Item name="party" label={cfg.partyLabel} rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="category" label={cfg.categoryLabel} rules={[{ required: true }]}>
                  <Select options={cfg.categories.map((c) => ({ value: c, label: c }))} />
                </Form.Item>
              </Col>
            </Row>
          )}

          <Row gutter={12}>
            {(section === 'software-licenses' || section === 'asset-maintenance') && (
              <Col span={12}>
                <Form.Item name="owner" label="Owner">
                  <Input />
                </Form.Item>
              </Col>
            )}
            {section === 'software-licenses' && (
              <Col span={12}>
                <Form.Item name="seatCount" label="Seats">
                  <InputNumber style={{ width: '100%' }} min={1} />
                </Form.Item>
              </Col>
            )}
            <Col span={12}>
              <Form.Item name="status" label="Status" rules={[{ required: true }]}>
                <Select
                  options={cfg.statuses
                    .filter((s) => section !== 'asset-assignment' || editing || s !== 'Returned')
                    .map((s) => ({
                      value: s,
                      label: s,
                      disabled:
                        section === 'hardware-assets' &&
                        s === 'Retired' &&
                        (Boolean(editing?.assignedEmployeeId) || editing?.status === 'Assigned'),
                    }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            {(section !== 'asset-assignment' || !editing) && (
              <Col span={8}>
                <Form.Item name="date" label={cfg.dateLabel} rules={[{ required: true }]}>
                  <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
                </Form.Item>
              </Col>
            )}
            <Col span={8}>
              <Form.Item
                name="dueDate"
                label={cfg.dueLabel}
                rules={section === 'software-licenses' ? [{ required: true }] : []}
              >
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            {section === 'asset-assignment' && editing && (
              <Col span={8}>
                <Form.Item name="returnedDate" label="Returned Date">
                  <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
                </Form.Item>
              </Col>
            )}
            {section !== 'asset-assignment' && (
              <Col span={8}>
                <Form.Item name="amountOrHours" label={cfg.amountLabel} rules={[{ required: true }]}>
                  <InputNumber style={{ width: '100%' }} min={0} />
                </Form.Item>
              </Col>
            )}
          </Row>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        open={Boolean(viewing)}
        title={viewing ? `${viewing.code} — ${viewing.title}` : 'Details'}
        size={460}
        onClose={() => setViewing(null)}
        extra={<FileText size={16} color="#2f5bea" />}
      >
        {viewing && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label={section === 'hardware-assets' ? 'Hardware ID' : 'Code'}>
              {viewing.code}
            </Descriptions.Item>
            {viewing.serialNumber && (
              <Descriptions.Item label="Serial Number">{viewing.serialNumber}</Descriptions.Item>
            )}
            <Descriptions.Item label={cfg.partyLabel}>{viewing.party}</Descriptions.Item>
            <Descriptions.Item label={cfg.categoryLabel}>{viewing.category}</Descriptions.Item>
            {section === 'software-licenses' && (
              <Descriptions.Item label="Seats">{viewing.seatCount ?? 1}</Descriptions.Item>
            )}
            <Descriptions.Item label="Owner">{viewing.owner}</Descriptions.Item>
            <Descriptions.Item label={cfg.dateLabel}>{viewing.date}</Descriptions.Item>
            <Descriptions.Item label={cfg.dueLabel}>{viewing.dueDate || '—'}</Descriptions.Item>
            {viewing.returnedDate && (
              <Descriptions.Item label="Returned Date">{viewing.returnedDate}</Descriptions.Item>
            )}
            <Descriptions.Item label={cfg.amountLabel}>{formatINR(viewing.amountOrHours)}</Descriptions.Item>
            <Descriptions.Item label="Status">{viewing.status}</Descriptions.Item>
            <Descriptions.Item label="Notes">{viewing.notes || '—'}</Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
};

export default AssetManagementPage;
