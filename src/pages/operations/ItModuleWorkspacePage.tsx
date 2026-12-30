import React, { useMemo, useState } from 'react';
import {
  App as AntdApp,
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
import dayjs, { type Dayjs } from 'dayjs';
import {
  Download,
  Edit3,
  Eye,
  FileText,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { safeStorage } from '../../utils/safeStorage';
import '../reports/ReportsAnalyticsPage.css';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

export type WorkspaceModuleKey =
  | 'contracts'
  | 'communication'
  | 'client-documents'
  | 'project-dashboard'
  | 'timesheets'
  | 'project-documents'
  | 'receivables'
  | 'outstanding'
  | 'hardware-assets'
  | 'software-licenses'
  | 'asset-assignment'
  | 'asset-maintenance';

interface WorkspaceRecord {
  id: string;
  title: string;
  party: string;
  category: string;
  owner: string;
  date: string;
  dueDate: string;
  amountOrHours: number;
  status: string;
  notes: string;
}

interface ModuleConfig {
  eyebrow: string;
  title: string;
  subtitle: string;
  addLabel: string;
  partyLabel: string;
  categoryLabel: string;
  amountLabel: string;
  isCurrency: boolean;
  statuses: string[];
  categories: string[];
  seed: WorkspaceRecord[];
}

const MODULE_CONFIGS: Record<WorkspaceModuleKey, ModuleConfig> = {
  contracts: {
    eyebrow: 'CLIENT MANAGEMENT / CONTRACTS',
    title: 'Client Contracts & Agreements',
    subtitle: 'Manage Master Service Agreements, Statements of Work, contract values, and renewal reminders.',
    addLabel: 'New Contract',
    partyLabel: 'Client',
    categoryLabel: 'Agreement Type',
    amountLabel: 'Contract Value (INR)',
    isCurrency: true,
    statuses: ['Active', 'Renewal Due', 'Under Review', 'Expired'],
    categories: ['MSA', 'SOW', 'NDA', 'Retainer'],
    seed: [
      { id: 'CTR-101', title: 'Apex FinTech Annual MSA', party: 'Apex FinTech Systems', category: 'MSA', owner: 'Maya Krishnan', date: '2026-01-15', dueDate: '2027-01-14', amountOrHours: 4800000, status: 'Active', notes: 'Auto-renewal with 30-day notice.' },
      { id: 'CTR-102', title: 'Nova HealthCloud Phase-2 SOW', party: 'Nova HealthCloud', category: 'SOW', owner: 'Arun Kumar', date: '2026-07-10', dueDate: '2026-12-20', amountOrHours: 2150000, status: 'Renewal Due', notes: 'Includes telemetry SLA addendum.' },
      { id: 'CTR-103', title: 'Kinetix Retail Cloud Retainer', party: 'Kinetix Retail Corp', category: 'Retainer', owner: 'Priya Nair', date: '2026-09-01', dueDate: '2027-08-31', amountOrHours: 2450000, status: 'Active', notes: 'Dedicated 4-engineer pod.' },
    ],
  },
  communication: {
    eyebrow: 'CLIENT MANAGEMENT / COMMUNICATION',
    title: 'Client Communication Log',
    subtitle: 'Track client calls, architecture reviews, escalation threads, and scheduled follow-ups.',
    addLabel: 'Log Communication',
    partyLabel: 'Client',
    categoryLabel: 'Channel',
    amountLabel: 'Duration (mins)',
    isCurrency: false,
    statuses: ['Completed', 'Follow-up Due', 'Scheduled'],
    categories: ['Video Call', 'Email Thread', 'QBR Meeting', 'Slack Connect'],
    seed: [
      { id: 'COM-201', title: 'API Gateway Sprint 14 Demo', party: 'Apex FinTech Systems', category: 'Video Call', owner: 'Arun Kumar', date: '2026-12-09', dueDate: '2026-12-16', amountOrHours: 45, status: 'Completed', notes: 'Client signed off on OAuth2 flow.' },
      { id: 'COM-202', title: 'Telemetry UAT Clarification', party: 'Nova HealthCloud', category: 'QBR Meeting', owner: 'Priya Nair', date: '2026-12-10', dueDate: '2026-12-12', amountOrHours: 60, status: 'Follow-up Due', notes: 'Share updated HL7 schema mapping.' },
    ],
  },
  'client-documents': {
    eyebrow: 'CLIENT MANAGEMENT / DOCUMENTS',
    title: 'Client Documents Repository',
    subtitle: 'Centralized repository for KYC, GST certificates, signed proposals, and compliance files.',
    addLabel: 'Add Document',
    partyLabel: 'Client',
    categoryLabel: 'Document Type',
    amountLabel: 'Version',
    isCurrency: false,
    statuses: ['Verified', 'Pending Review', 'Expired'],
    categories: ['GST Certificate', 'Signed Proposal', 'NDA', 'Technical Spec'],
    seed: [
      { id: 'DOC-301', title: 'Apex FinTech Signed SOW v2.pdf', party: 'Apex FinTech Systems', category: 'Signed Proposal', owner: 'Maya Krishnan', date: '2026-08-01', dueDate: '2027-08-01', amountOrHours: 2, status: 'Verified', notes: 'Countersigned by VP Engineering.' },
      { id: 'DOC-302', title: 'Nova HealthCloud HIPAA NDA.pdf', party: 'Nova HealthCloud', category: 'NDA', owner: 'Divya Menon', date: '2026-07-05', dueDate: '2027-07-05', amountOrHours: 1, status: 'Verified', notes: 'Stored in compliance vault.' },
    ],
  },
  'project-dashboard': {
    eyebrow: 'PROJECT & OPERATIONS / OVERVIEW',
    title: 'Project Delivery Dashboard',
    subtitle: 'Monitor active IT engineering engagements, delivery velocity, sprint health, and budgets.',
    addLabel: 'Add Initiative',
    partyLabel: 'Client',
    categoryLabel: 'Practice',
    amountLabel: 'Budget (INR)',
    isCurrency: true,
    statuses: ['On Track', 'At Risk', 'Completed'],
    categories: ['Platform Engineering', 'Web & Cloud', 'Data & AI', 'DevSecOps'],
    seed: [
      { id: 'ENG-101', title: 'Core Banking API Gateway', party: 'Apex FinTech Systems', category: 'Platform Engineering', owner: 'Arun Kumar', date: '2026-08-01', dueDate: '2026-12-28', amountOrHours: 2400000, status: 'On Track', notes: '78% complete, 5/6 milestones delivered.' },
      { id: 'ENG-102', title: 'Patient Telemetry Portal', party: 'Nova HealthCloud', category: 'Web & Cloud', owner: 'Priya Nair', date: '2026-07-15', dueDate: '2026-12-15', amountOrHours: 1850000, status: 'At Risk', notes: 'HL7 stream parser needs extra QA.' },
      { id: 'ENG-103', title: 'Fleet Route Optimizer', party: 'Vertex Logistics AI', category: 'Data & AI', owner: 'Karthik Rajan', date: '2026-06-01', dueDate: '2026-11-20', amountOrHours: 1500000, status: 'Completed', notes: 'Delivered on budget.' },
    ],
  },
  timesheets: {
    eyebrow: 'PROJECT & OPERATIONS / TIMESHEETS',
    title: 'Timesheet Management',
    subtitle: 'Track daily and weekly billable engineering hours across active IT projects and sprints.',
    addLabel: 'Log Timesheet',
    partyLabel: 'Project',
    categoryLabel: 'Work Type',
    amountLabel: 'Hours Logged',
    isCurrency: false,
    statuses: ['Approved', 'Submitted', 'Draft'],
    categories: ['Billable Dev', 'Code Review', 'Architecture', 'QA & Testing'],
    seed: [
      { id: 'TS-401', title: 'OAuth2 Token Rotation Sprint 14', party: 'Core Banking API Gateway', category: 'Billable Dev', owner: 'Arun Kumar', date: '2026-12-09', dueDate: '2026-12-13', amountOrHours: 38, status: 'Approved', notes: 'Includes unit & integration tests.' },
      { id: 'TS-402', title: 'Telemetry Alert Threshold UI', party: 'Patient Telemetry Portal', category: 'Billable Dev', owner: 'Divya Menon', date: '2026-12-10', dueDate: '2026-12-13', amountOrHours: 32, status: 'Submitted', notes: 'Awaiting PM approval.' },
      { id: 'TS-403', title: 'Kubernetes mTLS Policy Audit', party: 'Zero-Trust IAM Modernization', category: 'Architecture', owner: 'Vikram Seth', date: '2026-12-10', dueDate: '2026-12-13', amountOrHours: 24, status: 'Approved', notes: 'Zero-trust ingress rules verified.' },
    ],
  },
  'project-documents': {
    eyebrow: 'PROJECT & OPERATIONS / DOCUMENTS',
    title: 'Project Documents & Specs',
    subtitle: 'Architecture diagrams, RFCs, API contracts, UAT sign-offs, and deployment runbooks.',
    addLabel: 'Upload Spec',
    partyLabel: 'Project',
    categoryLabel: 'Artifact Type',
    amountLabel: 'Revision',
    isCurrency: false,
    statuses: ['Approved', 'In Review', 'Draft'],
    categories: ['Architecture RFC', 'OpenAPI Spec', 'UAT Sign-off', 'Runbook'],
    seed: [
      { id: 'PDOC-501', title: 'Core Banking OpenAPI v3.1 Spec', party: 'Core Banking API Gateway', category: 'OpenAPI Spec', owner: 'Arun Kumar', date: '2026-11-28', dueDate: '2026-12-28', amountOrHours: 3, status: 'Approved', notes: 'Published to developer portal.' },
      { id: 'PDOC-502', title: 'Zero-Trust Failover Runbook', party: 'Zero-Trust IAM Modernization', category: 'Runbook', owner: 'Vikram Seth', date: '2026-12-05', dueDate: '2027-01-15', amountOrHours: 1, status: 'In Review', notes: 'SRE peer review pending.' },
    ],
  },
  receivables: {
    eyebrow: 'FINANCE / ACCOUNTS RECEIVABLE',
    title: 'Accounts Receivable',
    subtitle: 'Track billed client invoices, ageing buckets, due dates, and collection follow-ups.',
    addLabel: 'Add Receivable',
    partyLabel: 'Client',
    categoryLabel: 'Ageing Bucket',
    amountLabel: 'Receivable (INR)',
    isCurrency: true,
    statuses: ['Current', 'Due Soon', 'Overdue', 'Settled'],
    categories: ['0-15 Days', '16-30 Days', '31-60 Days', '60+ Days'],
    seed: [
      { id: 'AR-601', title: 'INV-2026-084 Milestone 4', party: 'Apex FinTech Systems', category: '0-15 Days', owner: 'Finance Desk', date: '2026-12-01', dueDate: '2026-12-20', amountOrHours: 750000, status: 'Current', notes: 'PO #APX-9921 attached.' },
      { id: 'AR-602', title: 'INV-2026-071 Telemetry Phase 1', party: 'Nova HealthCloud', category: '31-60 Days', owner: 'Finance Desk', date: '2026-11-02', dueDate: '2026-12-02', amountOrHours: 950000, status: 'Overdue', notes: 'Reminder sent to AP team.' },
    ],
  },
  outstanding: {
    eyebrow: 'FINANCE / OUTSTANDING PAYMENTS',
    title: 'Outstanding Payments',
    subtitle: 'Prioritized view of pending and overdue client balances requiring collection action.',
    addLabel: 'Record Follow-up',
    partyLabel: 'Client',
    categoryLabel: 'Payment Mode',
    amountLabel: 'Balance Due (INR)',
    isCurrency: true,
    statuses: ['Overdue', 'Pending', 'Promised'],
    categories: ['NEFT / RTGS', 'Wire Transfer', 'UPI Corporate'],
    seed: [
      { id: 'OUT-701', title: 'Patient Telemetry Portal Balance', party: 'Nova HealthCloud', category: 'NEFT / RTGS', owner: 'Finance Desk', date: '2026-11-05', dueDate: '2026-12-05', amountOrHours: 950000, status: 'Overdue', notes: 'Escalated to Account Manager.' },
      { id: 'OUT-702', title: 'Omnichannel Checkout Tranche 2', party: 'Kinetix Retail Corp', category: 'Wire Transfer', owner: 'Finance Desk', date: '2026-12-01', dueDate: '2026-12-25', amountOrHours: 1225000, status: 'Pending', notes: 'Scheduled for month-end cycle.' },
    ],
  },
  'hardware-assets': {
    eyebrow: 'ASSET MANAGEMENT / HARDWARE',
    title: 'Hardware Assets',
    subtitle: 'Track company laptops, workstations, servers, monitors, serial numbers, and asset values.',
    addLabel: 'Add Hardware',
    partyLabel: 'Location / Branch',
    categoryLabel: 'Asset Type',
    amountLabel: 'Asset Value (INR)',
    isCurrency: true,
    statuses: ['Assigned', 'In Stock', 'Under Repair', 'Retired'],
    categories: ['MacBook Pro', 'Linux Workstation', 'Cloud Server', 'Monitor / Dock'],
    seed: [
      { id: 'HW-801', title: 'MacBook Pro 16" M3 Max (SN-9921)', party: 'Bengaluru HQ', category: 'MacBook Pro', owner: 'Arun Kumar', date: '2026-02-14', dueDate: '2029-02-14', amountOrHours: 285000, status: 'Assigned', notes: 'AppleCare+ active.' },
      { id: 'HW-802', title: 'ThinkPad X1 Carbon Gen 12 (SN-4410)', party: 'Chennai ODC', category: 'Linux Workstation', owner: 'Unassigned', date: '2026-08-20', dueDate: '2029-08-20', amountOrHours: 165000, status: 'In Stock', notes: 'Ready for new onboarding.' },
      { id: 'HW-803', title: 'Dell PowerEdge R750 Test Node', party: 'Hyderabad DC', category: 'Cloud Server', owner: 'Vikram Seth', date: '2025-11-10', dueDate: '2028-11-10', amountOrHours: 640000, status: 'Assigned', notes: 'Staging Kubernetes cluster.' },
    ],
  },
  'software-licenses': {
    eyebrow: 'ASSET MANAGEMENT / SOFTWARE',
    title: 'Software & License Management',
    subtitle: 'Manage SaaS subscriptions, IDE seats, cloud dev tools, renewal dates, and seat counts.',
    addLabel: 'Add License',
    partyLabel: 'Vendor',
    categoryLabel: 'License Type',
    amountLabel: 'Annual Cost (INR)',
    isCurrency: true,
    statuses: ['Active', 'Renewal Due', 'Expired'],
    categories: ['IDE / DevTools', 'Cloud SaaS', 'Design Suite', 'Security'],
    seed: [
      { id: 'SW-901', title: 'GitHub Enterprise (45 Seats)', party: 'GitHub Inc.', category: 'IDE / DevTools', owner: 'Vikram Seth', date: '2026-01-01', dueDate: '2026-12-31', amountOrHours: 810000, status: 'Renewal Due', notes: '42 of 45 seats assigned.' },
      { id: 'SW-902', title: 'Figma Organization (12 Seats)', party: 'Figma', category: 'Design Suite', owner: 'Priya Nair', date: '2026-05-01', dueDate: '2027-04-30', amountOrHours: 320000, status: 'Active', notes: 'Design system seats.' },
    ],
  },
  'asset-assignment': {
    eyebrow: 'ASSET MANAGEMENT / ASSIGNMENT',
    title: 'Asset Assignment Register',
    subtitle: 'Track hardware and software seat allocations to engineers, teams, and return dates.',
    addLabel: 'Assign Asset',
    partyLabel: 'Employee',
    categoryLabel: 'Department',
    amountLabel: 'Asset Value (INR)',
    isCurrency: true,
    statuses: ['Active', 'Returned', 'Pending Handover'],
    categories: ['Platform Engineering', 'Web & Cloud', 'Data & AI'],
    seed: [
      { id: 'ASN-1001', title: 'MacBook Pro 16" M3 Max (SN-9921)', party: 'Arun Kumar', category: 'Platform Engineering', owner: 'IT Ops', date: '2026-02-15', dueDate: '2029-02-14', amountOrHours: 285000, status: 'Active', notes: 'Signed handover receipt.' },
      { id: 'ASN-1002', title: 'MacBook Pro 14" M3 Pro (SN-7731)', party: 'Priya Nair', category: 'Web & Cloud', owner: 'IT Ops', date: '2026-04-10', dueDate: '2029-04-10', amountOrHours: 215000, status: 'Active', notes: 'Includes 4K Dell monitor.' },
    ],
  },
  'asset-maintenance': {
    eyebrow: 'ASSET MANAGEMENT / MAINTENANCE',
    title: 'Maintenance & Warranty',
    subtitle: 'Monitor hardware warranty expirations, AMC contracts, and scheduled IT repair tickets.',
    addLabel: 'Log Maintenance',
    partyLabel: 'Vendor / Service Center',
    categoryLabel: 'Service Type',
    amountLabel: 'Repair Cost (INR)',
    isCurrency: true,
    statuses: ['Scheduled', 'In Progress', 'Completed'],
    categories: ['Warranty Claim', 'Battery Replacement', 'Preventive AMC', 'Upgrade'],
    seed: [
      { id: 'MNT-1101', title: 'Dell PowerEdge Firmware & UPS AMC', party: 'Dell Enterprise Support', category: 'Preventive AMC', owner: 'Vikram Seth', date: '2026-12-05', dueDate: '2026-12-22', amountOrHours: 48000, status: 'Scheduled', notes: 'Quarterly DC maintenance window.' },
      { id: 'MNT-1102', title: 'Workstation RAM Upgrade (64GB)', party: 'Lenovo Authorized Care', category: 'Upgrade', owner: 'IT Ops', date: '2026-12-02', dueDate: '2026-12-08', amountOrHours: 24500, status: 'Completed', notes: 'Verified memtest pass.' },
    ],
  },
};

const formatINR = (val: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

export const ItModuleWorkspacePage: React.FC<{ moduleKey: WorkspaceModuleKey }> = ({ moduleKey }) => {
  const { message, modal } = AntdApp.useApp();
  const cfg = MODULE_CONFIGS[moduleKey];
  const storageKey = `tech_erp_workspace_${moduleKey}_v1`;

  const [records, setRecords] = useState<WorkspaceRecord[]>(() => safeStorage.getItem(storageKey, cfg.seed));
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WorkspaceRecord | null>(null);
  const [viewing, setViewing] = useState<WorkspaceRecord | null>(null);
  const [form] = Form.useForm();

  // Keep records synced when moduleKey changes across shared route component
  React.useEffect(() => {
    setRecords(safeStorage.getItem(`tech_erp_workspace_${moduleKey}_v1`, MODULE_CONFIGS[moduleKey].seed));
    setSearch('');
    setStatusFilter('all');
    setDateRange(null);
  }, [moduleKey]);

  const persist = (next: WorkspaceRecord[]) => {
    setRecords(next);
    safeStorage.setItem(storageKey, next);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (q && !r.title.toLowerCase().includes(q) && !r.party.toLowerCase().includes(q) && !r.owner.toLowerCase().includes(q)) {
        return false;
      }
      if (dateRange?.[0] && dateRange?.[1]) {
        const d = dayjs(r.date);
        if (d.isBefore(dateRange[0].startOf('day')) || d.isAfter(dateRange[1].endOf('day'))) return false;
      }
      return true;
    });
  }, [records, search, statusFilter, dateRange]);

  const totalMetric = useMemo(() => filtered.reduce((sum, r) => sum + r.amountOrHours, 0), [filtered]);
  const primaryActiveCount = useMemo(
    () => filtered.filter((r) => ['Active', 'On Track', 'Approved', 'Completed', 'Verified', 'Current'].includes(r.status)).length,
    [filtered],
  );
  const attentionCount = useMemo(
    () => filtered.filter((r) => ['Overdue', 'At Risk', 'Renewal Due', 'Expired', 'Follow-up Due'].includes(r.status)).length,
    [filtered],
  );

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({
      category: cfg.categories[0],
      status: cfg.statuses[0],
      date: dayjs().format('YYYY-MM-DD'),
      dueDate: dayjs().add(30, 'day').format('YYYY-MM-DD'),
      amountOrHours: 0,
    });
    setModalOpen(true);
  };

  const openEdit = (rec: WorkspaceRecord) => {
    setEditing(rec);
    form.setFieldsValue(rec);
    setModalOpen(true);
  };

  const handleSave = async () => {
    const vals = await form.validateFields();
    if (editing) {
      persist(records.map((r) => (r.id === editing.id ? { ...editing, ...vals } : r)));
      message.success('Record updated successfully');
    } else {
      const next: WorkspaceRecord = {
        id: `${moduleKey.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`,
        ...vals,
      };
      persist([next, ...records]);
      message.success('Record created successfully');
    }
    setModalOpen(false);
  };

  const handleDelete = (rec: WorkspaceRecord) => {
    modal.confirm({
      title: `Delete "${rec.title}"?`,
      content: 'This action cannot be undone.',
      okText: 'Delete',
      okButtonProps: { danger: true },
      onOk: () => {
        persist(records.filter((r) => r.id !== rec.id));
        message.success('Record deleted');
      },
    });
  };

  const exportCsv = () => {
    if (!filtered.length) {
      message.warning('No records to export.');
      return;
    }
    const headers = ['ID', 'Title', cfg.partyLabel, cfg.categoryLabel, 'Owner', 'Date', 'Due Date', cfg.amountLabel, 'Status'];
    const rows = filtered.map((r) =>
      [r.id, r.title, r.party, r.category, r.owner, r.date, r.dueDate, r.amountOrHours, r.status]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(','),
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${moduleKey}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    message.success(`Exported ${filtered.length} records`);
  };

  const columns: ColumnsType<WorkspaceRecord> = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 105 },
    { title: 'Title', dataIndex: 'title', key: 'title', sorter: (a, b) => a.title.localeCompare(b.title) },
    { title: cfg.partyLabel, dataIndex: 'party', key: 'party' },
    { title: cfg.categoryLabel, dataIndex: 'category', key: 'category', render: (c: string) => <Tag color="blue">{c}</Tag> },
    { title: 'Owner', dataIndex: 'owner', key: 'owner' },
    { title: 'Due / Target', dataIndex: 'dueDate', key: 'dueDate', sorter: (a, b) => a.dueDate.localeCompare(b.dueDate) },
    {
      title: cfg.amountLabel,
      dataIndex: 'amountOrHours',
      key: 'amountOrHours',
      sorter: (a, b) => a.amountOrHours - b.amountOrHours,
      render: (val: number) => (cfg.isCurrency ? formatINR(val) : val),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (s: string) => {
        const color = ['Active', 'On Track', 'Approved', 'Completed', 'Verified', 'Current'].includes(s)
          ? 'green'
          : ['Overdue', 'At Risk', 'Expired'].includes(s)
            ? 'red'
            : 'orange';
        return <Tag color={color}>{s}</Tag>;
      },
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 130,
      render: (_, rec) => (
        <Space size={4}>
          <Button type="text" size="small" icon={<Eye size={14} />} onClick={() => setViewing(rec)} />
          <Button type="text" size="small" icon={<Edit3 size={14} />} onClick={() => openEdit(rec)} />
          <Button type="text" size="small" danger icon={<Trash2 size={14} />} onClick={() => handleDelete(rec)} />
        </Space>
      ),
    },
  ];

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
          <Button type="primary" icon={<Plus size={15} />} onClick={openCreate}>{cfg.addLabel}</Button>
        </Space>
      </div>

      <Row gutter={[14, 14]}>
        <Col xs={24} sm={12} lg={6}>
          <Card variant='borderless' className="reports-kpi-card">
            <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Total Records</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#0b1b3f' }}>{filtered.length}</Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant='borderless' className="reports-kpi-card">
            <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Healthy / Active</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#16a34a' }}>{primaryActiveCount}</Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant='borderless' className="reports-kpi-card">
            <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Attention / Renewal Due</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#dc2626' }}>{attentionCount}</Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant='borderless' className="reports-kpi-card">
            <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>{cfg.amountLabel}</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#2f5bea' }}>
              {cfg.isCurrency ? formatINR(totalMetric) : totalMetric}
            </Title>
          </Card>
        </Col>
      </Row>

      <div className="reports-filter-bar">
        <Space wrap size="middle">
          <Input
            allowClear
            prefix={<Search size={14} />}
            placeholder="Search title, party, or owner..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 250 }}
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

      <Card variant='borderless' className="reports-panel-card">
        {filtered.length ? (
          <Table className="deep-purple-table" rowKey="id" columns={columns} dataSource={filtered} pagination={{ pageSize: 8 }} scroll={{ x: 'max-content' }} />
        ) : (
          <Empty description="No matching records found" />
        )}
      </Card>

      <Modal
        open={modalOpen}
        title={editing ? `Edit ${cfg.title}` : cfg.addLabel}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        okText={editing ? 'Save Changes' : 'Create'}
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Form.Item name="title" label="Title" rules={[{ required: true, message: 'Title is required' }]}>
            <Input />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="party" label={cfg.partyLabel} rules={[{ required: true, message: `${cfg.partyLabel} is required` }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="owner" label="Owner" rules={[{ required: true, message: 'Owner is required' }]}>
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="category" label={cfg.categoryLabel} rules={[{ required: true }]}>
                <Select options={cfg.categories.map((c) => ({ value: c, label: c }))} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="status" label="Status" rules={[{ required: true }]}>
                <Select options={cfg.statuses.map((s) => ({ value: s, label: s }))} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="date" label="Start Date" rules={[{ required: true }]}>
                <Input placeholder="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="dueDate" label="Due Date" rules={[{ required: true }]}>
                <Input placeholder="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="amountOrHours" label={cfg.amountLabel} rules={[{ required: true }]}>
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        open={Boolean(viewing)}
        title={viewing?.title}
        size={460}
        onClose={() => setViewing(null)}
        extra={<FileText size={16} color="#2f5bea" />}
      >
        {viewing && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="ID">{viewing.id}</Descriptions.Item>
            <Descriptions.Item label={cfg.partyLabel}>{viewing.party}</Descriptions.Item>
            <Descriptions.Item label={cfg.categoryLabel}>{viewing.category}</Descriptions.Item>
            <Descriptions.Item label="Owner">{viewing.owner}</Descriptions.Item>
            <Descriptions.Item label="Date">{viewing.date}</Descriptions.Item>
            <Descriptions.Item label="Due Date">{viewing.dueDate}</Descriptions.Item>
            <Descriptions.Item label={cfg.amountLabel}>
              {cfg.isCurrency ? formatINR(viewing.amountOrHours) : viewing.amountOrHours}
            </Descriptions.Item>
            <Descriptions.Item label="Status">{viewing.status}</Descriptions.Item>
            <Descriptions.Item label="Notes">{viewing.notes || '—'}</Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
};

export default ItModuleWorkspacePage;
