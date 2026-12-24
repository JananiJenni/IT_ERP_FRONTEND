import React, { useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  DatePicker,
  Empty,
  Input,
  Progress,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs, { type Dayjs } from 'dayjs';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Briefcase,
  Bug,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  Download,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Layers,
  PieChart as PieChartIcon,
  Printer,
  Search,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { safeStorage } from '../../utils/safeStorage';
import './ReportsAnalyticsPage.css';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

type TimeframeKey = 'today' | 'week' | 'month' | 'quarter' | 'year' | 'custom';
type ProjectStatus = 'Active' | 'Completed' | 'Delayed' | 'On Hold';
type TaskStatus = 'Completed' | 'In Progress' | 'Pending' | 'Overdue';
type Priority = 'Low' | 'Medium' | 'High' | 'Critical';

interface ItProject {
  id: string;
  name: string;
  clientId: string;
  clientName: string;
  team: string;
  technology: string;
  status: ProjectStatus;
  progress: number;
  milestonesTotal: number;
  milestonesDone: number;
  budget: number;
  actualCost: number;
  revenue: number;
  paidAmount: number;
  startDate: string;
  dueDate: string;
  delayDays: number;
}

interface ItClient {
  id: string;
  name: string;
  industry: string;
  status: 'Active' | 'Inactive';
  acquiredDate: string;
  retained: boolean;
}

interface ItDeveloper {
  id: string;
  name: string;
  team: string;
  role: string;
  capacityHours: number;
  allocatedHours: number;
  tasksAssigned: number;
  tasksCompleted: number;
  onTimeRate: number;
  projectIds: string[];
}

interface ItTask {
  id: string;
  title: string;
  projectId: string;
  projectName: string;
  developerId: string;
  developerName: string;
  team: string;
  priority: Priority;
  status: TaskStatus;
  dueDate: string;
  estimatedHours: number;
  loggedHours: number;
}

interface ItBug {
  id: string;
  title: string;
  projectName: string;
  severity: Priority;
  status: 'Resolved' | 'Open' | 'In Review';
  reportedDate: string;
}

interface ItReportsDataset {
  projects: ItProject[];
  clients: ItClient[];
  developers: ItDeveloper[];
  tasks: ItTask[];
  bugs: ItBug[];
}

const STORAGE_KEY = 'tech_erp_it_reports_v1';

const SEED_DATASET: ItReportsDataset = {
  clients: [
    { id: 'CL-01', name: 'Apex FinTech Systems', industry: 'FinTech', status: 'Active', acquiredDate: '2026-01-15', retained: true },
    { id: 'CL-02', name: 'Nova HealthCloud', industry: 'HealthTech', status: 'Active', acquiredDate: '2026-03-10', retained: true },
    { id: 'CL-03', name: 'Vertex Logistics AI', industry: 'Logistics', status: 'Active', acquiredDate: '2026-06-22', retained: true },
    { id: 'CL-04', name: 'Kinetix Retail Corp', industry: 'E-Commerce', status: 'Active', acquiredDate: '2026-09-05', retained: true },
    { id: 'CL-05', name: 'Meridian Energy Grid', industry: 'CleanTech', status: 'Inactive', acquiredDate: '2025-11-12', retained: false },
  ],
  projects: [
    {
      id: 'PRJ-101',
      name: 'Core Banking API Gateway',
      clientId: 'CL-01',
      clientName: 'Apex FinTech Systems',
      team: 'Platform Engineering',
      technology: 'Node.js / TypeScript',
      status: 'Active',
      progress: 78,
      milestonesTotal: 6,
      milestonesDone: 5,
      budget: 2400000,
      actualCost: 1890000,
      revenue: 2850000,
      paidAmount: 2100000,
      startDate: '2026-08-01',
      dueDate: '2026-12-28',
      delayDays: 0,
    },
    {
      id: 'PRJ-102',
      name: 'Patient Telemetry Portal',
      clientId: 'CL-02',
      clientName: 'Nova HealthCloud',
      team: 'Web & Cloud',
      technology: 'React / AWS',
      status: 'Delayed',
      progress: 62,
      milestonesTotal: 5,
      milestonesDone: 3,
      budget: 1850000,
      actualCost: 1620000,
      revenue: 2150000,
      paidAmount: 1200000,
      startDate: '2026-07-15',
      dueDate: '2026-12-05',
      delayDays: 5,
    },
    {
      id: 'PRJ-103',
      name: 'Fleet Route Optimizer',
      clientId: 'CL-03',
      clientName: 'Vertex Logistics AI',
      team: 'Data & AI',
      technology: 'Python / FastAPI',
      status: 'Completed',
      progress: 100,
      milestonesTotal: 4,
      milestonesDone: 4,
      budget: 1500000,
      actualCost: 1380000,
      revenue: 1920000,
      paidAmount: 1920000,
      startDate: '2026-06-01',
      dueDate: '2026-11-20',
      delayDays: 0,
    },
    {
      id: 'PRJ-104',
      name: 'Omnichannel Checkout Engine',
      clientId: 'CL-04',
      clientName: 'Kinetix Retail Corp',
      team: 'Web & Cloud',
      technology: 'Next.js / Go',
      status: 'Active',
      progress: 54,
      milestonesTotal: 5,
      milestonesDone: 2,
      budget: 2100000,
      actualCost: 1180000,
      revenue: 2450000,
      paidAmount: 1225000,
      startDate: '2026-09-10',
      dueDate: '2027-01-30',
      delayDays: 0,
    },
    {
      id: 'PRJ-105',
      name: 'Smart Grid Analytics Suite',
      clientId: 'CL-05',
      clientName: 'Meridian Energy Grid',
      team: 'Data & AI',
      technology: 'Python / React',
      status: 'Completed',
      progress: 100,
      milestonesTotal: 4,
      milestonesDone: 4,
      budget: 1200000,
      actualCost: 1120000,
      revenue: 1450000,
      paidAmount: 1450000,
      startDate: '2026-04-01',
      dueDate: '2026-10-15',
      delayDays: 0,
    },
    {
      id: 'PRJ-106',
      name: 'Zero-Trust IAM Modernization',
      clientId: 'CL-01',
      clientName: 'Apex FinTech Systems',
      team: 'Platform Engineering',
      technology: 'Go / Kubernetes',
      status: 'Active',
      progress: 42,
      milestonesTotal: 4,
      milestonesDone: 2,
      budget: 1650000,
      actualCost: 780000,
      revenue: 1950000,
      paidAmount: 975000,
      startDate: '2026-10-15',
      dueDate: '2027-02-15',
      delayDays: 0,
    },
  ],
  developers: [
    { id: 'DEV-01', name: 'Arun Kumar', team: 'Platform Engineering', role: 'Principal Backend Engineer', capacityHours: 160, allocatedHours: 152, tasksAssigned: 14, tasksCompleted: 12, onTimeRate: 94, projectIds: ['PRJ-101', 'PRJ-106'] },
    { id: 'DEV-02', name: 'Priya Nair', team: 'Web & Cloud', role: 'Lead Frontend Architect', capacityHours: 160, allocatedHours: 172, tasksAssigned: 16, tasksCompleted: 13, onTimeRate: 88, projectIds: ['PRJ-102', 'PRJ-104'] },
    { id: 'DEV-03', name: 'Karthik Rajan', team: 'Data & AI', role: 'Senior ML Engineer', capacityHours: 160, allocatedHours: 136, tasksAssigned: 11, tasksCompleted: 11, onTimeRate: 98, projectIds: ['PRJ-103', 'PRJ-105'] },
    { id: 'DEV-04', name: 'Divya Menon', team: 'Web & Cloud', role: 'Full Stack Developer', capacityHours: 160, allocatedHours: 144, tasksAssigned: 12, tasksCompleted: 10, onTimeRate: 91, projectIds: ['PRJ-102', 'PRJ-104'] },
    { id: 'DEV-05', name: 'Vikram Seth', team: 'Platform Engineering', role: 'DevOps & SRE Lead', capacityHours: 160, allocatedHours: 96, tasksAssigned: 9, tasksCompleted: 8, onTimeRate: 95, projectIds: ['PRJ-101', 'PRJ-106'] },
  ],
  tasks: [
    { id: 'TSK-201', title: 'OAuth2 Token Rotation Service', projectId: 'PRJ-101', projectName: 'Core Banking API Gateway', developerId: 'DEV-01', developerName: 'Arun Kumar', team: 'Platform Engineering', priority: 'Critical', status: 'In Progress', dueDate: '2026-12-12', estimatedHours: 24, loggedHours: 18 },
    { id: 'TSK-202', title: 'HL7 FHIR Stream Parser', projectId: 'PRJ-102', projectName: 'Patient Telemetry Portal', developerId: 'DEV-02', developerName: 'Priya Nair', team: 'Web & Cloud', priority: 'High', status: 'Overdue', dueDate: '2026-12-06', estimatedHours: 32, loggedHours: 28 },
    { id: 'TSK-203', title: 'Dispatch Matrix Benchmarking', projectId: 'PRJ-103', projectName: 'Fleet Route Optimizer', developerId: 'DEV-03', developerName: 'Karthik Rajan', team: 'Data & AI', priority: 'Medium', status: 'Completed', dueDate: '2026-11-18', estimatedHours: 16, loggedHours: 15 },
    { id: 'TSK-204', title: 'Multi-currency Cart Validation', projectId: 'PRJ-104', projectName: 'Omnichannel Checkout Engine', developerId: 'DEV-04', developerName: 'Divya Menon', team: 'Web & Cloud', priority: 'High', status: 'In Progress', dueDate: '2026-12-15', estimatedHours: 20, loggedHours: 12 },
    { id: 'TSK-205', title: 'Kubernetes mTLS Policy Audit', projectId: 'PRJ-106', projectName: 'Zero-Trust IAM Modernization', developerId: 'DEV-05', developerName: 'Vikram Seth', team: 'Platform Engineering', priority: 'High', status: 'Pending', dueDate: '2026-12-18', estimatedHours: 18, loggedHours: 4 },
    { id: 'TSK-206', title: 'Payment Webhook Idempotency', projectId: 'PRJ-101', projectName: 'Core Banking API Gateway', developerId: 'DEV-01', developerName: 'Arun Kumar', team: 'Platform Engineering', priority: 'Critical', status: 'Completed', dueDate: '2026-12-08', estimatedHours: 14, loggedHours: 14 },
    { id: 'TSK-207', title: 'Telemetry Alert Threshold UI', projectId: 'PRJ-102', projectName: 'Patient Telemetry Portal', developerId: 'DEV-04', developerName: 'Divya Menon', team: 'Web & Cloud', priority: 'Medium', status: 'Overdue', dueDate: '2026-12-07', estimatedHours: 12, loggedHours: 10 },
    { id: 'TSK-208', title: 'Load Balancer Failover Runbook', projectId: 'PRJ-106', projectName: 'Zero-Trust IAM Modernization', developerId: 'DEV-05', developerName: 'Vikram Seth', team: 'Platform Engineering', priority: 'Low', status: 'Completed', dueDate: '2026-12-09', estimatedHours: 8, loggedHours: 8 },
  ],
  bugs: [
    { id: 'BUG-301', title: 'WebSocket reconnect race condition', projectName: 'Patient Telemetry Portal', severity: 'Critical', status: 'In Review', reportedDate: '2026-12-08' },
    { id: 'BUG-302', title: 'Decimal rounding mismatch on tax line', projectName: 'Omnichannel Checkout Engine', severity: 'High', status: 'Open', reportedDate: '2026-12-09' },
    { id: 'BUG-303', title: 'Rate limiter burst header missing', projectName: 'Core Banking API Gateway', severity: 'Medium', status: 'Resolved', reportedDate: '2026-12-04' },
    { id: 'BUG-304', title: 'GeoJSON polygon cache invalidation', projectName: 'Fleet Route Optimizer', severity: 'Low', status: 'Resolved', reportedDate: '2026-11-15' },
  ],
};

const formatINR = (value: number): string =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

const PIE_COLORS = ['#2f5bea', '#16a34a', '#dc2626', '#f59e0b'];

export const ReportsAnalyticsPage: React.FC = () => {
  const [dataset] = useState<ItReportsDataset>(() => safeStorage.getItem(STORAGE_KEY, SEED_DATASET));
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [timeframe, setTimeframe] = useState<TimeframeKey>('year');
  const [customRange, setCustomRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [clientFilter, setClientFilter] = useState<string>('all');
  const [teamFilter, setTeamFilter] = useState<string>('all');
  const [developerFilter, setDeveloperFilter] = useState<string>('all');
  const [searchText, setSearchText] = useState<string>('');
  const [customCategory, setCustomCategory] = useState<string>('projects');
  const [customStatus, setCustomStatus] = useState<string>('all');

  const dateBounds = useMemo(() => {
    const now = dayjs();
    if (timeframe === 'today') return { start: now.startOf('day'), end: now.endOf('day') };
    if (timeframe === 'week') return { start: now.startOf('week'), end: now.endOf('week') };
    if (timeframe === 'month') return { start: now.startOf('month'), end: now.endOf('month') };
    if (timeframe === 'quarter') return { start: now.subtract(3, 'month'), end: now.endOf('day') };
    if (timeframe === 'custom' && customRange?.[0] && customRange?.[1]) {
      return { start: customRange[0].startOf('day'), end: customRange[1].endOf('day') };
    }
    return { start: now.startOf('year'), end: now.endOf('year') };
  }, [timeframe, customRange]);

  const filteredProjects = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return dataset.projects.filter((p) => {
      if (projectFilter !== 'all' && p.id !== projectFilter) return false;
      if (clientFilter !== 'all' && p.clientId !== clientFilter) return false;
      if (teamFilter !== 'all' && p.team !== teamFilter) return false;
      if (developerFilter !== 'all') {
        const dev = dataset.developers.find((d) => d.id === developerFilter);
        if (dev && !dev.projectIds.includes(p.id)) return false;
      }
      if (q && !p.name.toLowerCase().includes(q) && !p.clientName.toLowerCase().includes(q) && !p.technology.toLowerCase().includes(q)) {
        return false;
      }
      const due = dayjs(p.dueDate);
      return due.isAfter(dateBounds.start.subtract(1, 'day')) || p.status === 'Active' || p.status === 'Delayed';
    });
  }, [dataset.projects, dataset.developers, projectFilter, clientFilter, teamFilter, developerFilter, searchText, dateBounds]);

  const filteredTasks = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return dataset.tasks.filter((t) => {
      if (projectFilter !== 'all' && t.projectId !== projectFilter) return false;
      if (teamFilter !== 'all' && t.team !== teamFilter) return false;
      if (developerFilter !== 'all' && t.developerId !== developerFilter) return false;
      if (clientFilter !== 'all') {
        const proj = dataset.projects.find((p) => p.id === t.projectId);
        if (proj && proj.clientId !== clientFilter) return false;
      }
      if (q && !t.title.toLowerCase().includes(q) && !t.projectName.toLowerCase().includes(q) && !t.developerName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [dataset.tasks, dataset.projects, projectFilter, clientFilter, teamFilter, developerFilter, searchText]);

  const filteredDevelopers = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return dataset.developers.filter((d) => {
      if (teamFilter !== 'all' && d.team !== teamFilter) return false;
      if (developerFilter !== 'all' && d.id !== developerFilter) return false;
      if (projectFilter !== 'all' && !d.projectIds.includes(projectFilter)) return false;
      if (q && !d.name.toLowerCase().includes(q) && !d.role.toLowerCase().includes(q) && !d.team.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [dataset.developers, teamFilter, developerFilter, projectFilter, searchText]);

  const filteredClients = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return dataset.clients.filter((c) => {
      if (clientFilter !== 'all' && c.id !== clientFilter) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.industry.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [dataset.clients, clientFilter, searchText]);

  const kpis = useMemo(() => {
    const totalProjects = filteredProjects.length;
    const activeProjects = filteredProjects.filter((p) => p.status === 'Active').length;
    const completedProjects = filteredProjects.filter((p) => p.status === 'Completed').length;
    const delayedProjects = filteredProjects.filter((p) => p.status === 'Delayed').length;
    const totalClients = filteredClients.length;
    const activeClients = filteredClients.filter((c) => c.status === 'Active').length;
    const totalDevelopers = filteredDevelopers.length;
    const activeTasks = filteredTasks.filter((t) => t.status === 'In Progress' || t.status === 'Pending').length;
    const overdueTasks = filteredTasks.filter((t) => t.status === 'Overdue').length;
    const totalRevenue = filteredProjects.reduce((sum, p) => sum + p.revenue, 0);
    const totalCost = filteredProjects.reduce((sum, p) => sum + p.actualCost, 0);
    const totalPaid = filteredProjects.reduce((sum, p) => sum + p.paidAmount, 0);
    const outstanding = totalRevenue - totalPaid;
    const profitability = totalRevenue > 0 ? Math.round(((totalRevenue - totalCost) / totalRevenue) * 100) : 0;
    const totalCap = filteredDevelopers.reduce((sum, d) => sum + d.capacityHours, 0);
    const totalAlloc = filteredDevelopers.reduce((sum, d) => sum + d.allocatedHours, 0);
    const utilization = totalCap > 0 ? Math.round((totalAlloc / totalCap) * 100) : 0;
    const completionRate = totalProjects > 0 ? Math.round((completedProjects / totalProjects) * 100) : 0;
    return {
      totalProjects,
      activeProjects,
      completedProjects,
      delayedProjects,
      totalClients,
      activeClients,
      totalDevelopers,
      activeTasks,
      overdueTasks,
      totalRevenue,
      totalCost,
      totalPaid,
      outstanding,
      profitability,
      utilization,
      completionRate,
    };
  }, [filteredProjects, filteredClients, filteredDevelopers, filteredTasks]);

  const projectStatusPie = useMemo(() => {
    const counts: Record<string, number> = { Active: 0, Completed: 0, Delayed: 0, 'On Hold': 0 };
    filteredProjects.forEach((p) => {
      counts[p.status] = (counts[p.status] ?? 0) + 1;
    });
    return Object.entries(counts)
      .filter(([, value]) => value > 0)
      .map(([name, value]) => ({ name, value }));
  }, [filteredProjects]);

  const revenueVsCostChart = useMemo(
    () =>
      filteredProjects.map((p) => ({
        name: p.name.split(' ').slice(0, 2).join(' '),
        Revenue: Math.round(p.revenue / 100000),
        Cost: Math.round(p.actualCost / 100000),
        Budget: Math.round(p.budget / 100000),
      })),
    [filteredProjects],
  );

  const clientRevenueChart = useMemo(() => {
    return filteredClients.map((c) => {
      const clientProjects = filteredProjects.filter((p) => p.clientId === c.id);
      const revenue = clientProjects.reduce((sum, p) => sum + p.revenue, 0);
      const paid = clientProjects.reduce((sum, p) => sum + p.paidAmount, 0);
      return {
        name: c.name.split(' ')[0],
        Revenue: Math.round(revenue / 100000),
        Collected: Math.round(paid / 100000),
      };
    });
  }, [filteredClients, filteredProjects]);

  const devProductivityChart = useMemo(
    () =>
      filteredDevelopers.map((d) => ({
        name: d.name.split(' ')[0],
        Completed: d.tasksCompleted,
        Assigned: d.tasksAssigned,
        Utilization: Math.round((d.allocatedHours / d.capacityHours) * 100),
      })),
    [filteredDevelopers],
  );

  const exportCsv = (filename: string, rows: Record<string, unknown>[]) => {
    if (!rows.length) {
      message.warning('No filtered records available to export.');
      return;
    }
    const headers = Object.keys(rows[0]);
    const csvLines = [
      headers.join(','),
      ...rows.map((row) =>
        headers
          .map((h) => `"${String(row[h] ?? '').replace(/"/g, '""')}"`)
          .join(','),
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    message.success(`Exported ${rows.length} rows to ${filename}`);
  };

  const projectColumns: ColumnsType<ItProject> = [
    { title: 'Project', dataIndex: 'name', key: 'name', sorter: (a, b) => a.name.localeCompare(b.name) },
    { title: 'Client', dataIndex: 'clientName', key: 'clientName', sorter: (a, b) => a.clientName.localeCompare(b.clientName) },
    { title: 'Team', dataIndex: 'team', key: 'team' },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: ProjectStatus) => (
        <Tag color={status === 'Completed' ? 'green' : status === 'Delayed' ? 'red' : 'blue'}>{status}</Tag>
      ),
    },
    {
      title: 'Progress',
      dataIndex: 'progress',
      key: 'progress',
      sorter: (a, b) => a.progress - b.progress,
      render: (val: number) => <Progress percent={val} size="small" strokeColor="#2f5bea" />,
    },
    {
      title: 'Milestones',
      key: 'milestones',
      render: (_, r) => `${r.milestonesDone} / ${r.milestonesTotal}`,
    },
    {
      title: 'Budget vs Actual',
      key: 'budget',
      render: (_, r) => (
        <Space orientation="vertical" size={0}>
          <Text strong>{formatINR(r.budget)}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>Actual: {formatINR(r.actualCost)}</Text>
        </Space>
      ),
    },
    {
      title: 'Revenue',
      dataIndex: 'revenue',
      key: 'revenue',
      sorter: (a, b) => a.revenue - b.revenue,
      render: (val: number) => formatINR(val),
    },
  ];

  const taskColumns: ColumnsType<ItTask> = [
    { title: 'Task ID', dataIndex: 'id', key: 'id', width: 96 },
    { title: 'Task', dataIndex: 'title', key: 'title' },
    { title: 'Project', dataIndex: 'projectName', key: 'projectName' },
    { title: 'Developer', dataIndex: 'developerName', key: 'developerName' },
    {
      title: 'Priority',
      dataIndex: 'priority',
      key: 'priority',
      render: (p: Priority) => <Tag color={p === 'Critical' ? 'red' : p === 'High' ? 'orange' : 'blue'}>{p}</Tag>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (s: TaskStatus) => (
        <Tag color={s === 'Completed' ? 'green' : s === 'Overdue' ? 'red' : s === 'In Progress' ? 'blue' : 'default'}>{s}</Tag>
      ),
    },
    {
      title: 'Hours (Est / Logged)',
      key: 'hours',
      render: (_, r) => `${r.estimatedHours}h / ${r.loggedHours}h`,
    },
    { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate' },
  ];

  const developerColumns: ColumnsType<ItDeveloper> = [
    { title: 'Developer', dataIndex: 'name', key: 'name' },
    { title: 'Team', dataIndex: 'team', key: 'team' },
    { title: 'Role', dataIndex: 'role', key: 'role' },
    {
      title: 'Tasks (Done / Assigned)',
      key: 'tasks',
      render: (_, d) => `${d.tasksCompleted} / ${d.tasksAssigned}`,
    },
    {
      title: 'On-Time Delivery',
      dataIndex: 'onTimeRate',
      key: 'onTimeRate',
      render: (val: number) => <Tag color={val >= 92 ? 'green' : 'blue'}>{val}%</Tag>,
    },
    {
      title: 'Utilization',
      key: 'util',
      render: (_, d) => {
        const pct = Math.round((d.allocatedHours / d.capacityHours) * 100);
        return <Progress percent={Math.min(pct, 100)} size="small" status={pct > 100 ? 'exception' : 'active'} format={() => `${pct}%`} />;
      },
    },
  ];

  const customReportRows = useMemo<Record<string, unknown>[]>(() => {
    if (customCategory === 'tasks') {
      return filteredTasks
        .filter((t) => customStatus === 'all' || t.status === customStatus)
        .map((t) => ({
          ID: t.id,
          Title: t.title,
          Project: t.projectName,
          Developer: t.developerName,
          Status: t.status,
          Priority: t.priority,
          DueDate: t.dueDate,
        }));
    }
    if (customCategory === 'developers') {
      return filteredDevelopers.map((d) => ({
        ID: d.id,
        Developer: d.name,
        Team: d.team,
        Role: d.role,
        TasksCompleted: d.tasksCompleted,
        UtilizationPct: Math.round((d.allocatedHours / d.capacityHours) * 100),
      }));
    }
    return filteredProjects
      .filter((p) => customStatus === 'all' || p.status === customStatus)
      .map((p) => ({
        ID: p.id,
        Project: p.name,
        Client: p.clientName,
        Team: p.team,
        Status: p.status,
        ProgressPct: p.progress,
        RevenueINR: p.revenue,
        ActualCostINR: p.actualCost,
      }));
  }, [customCategory, customStatus, filteredProjects, filteredTasks, filteredDevelopers]);

  const kpiCards = [
    { label: 'Total Projects', value: kpis.totalProjects, icon: <FolderKanban size={18} />, accent: '#2f5bea' },
    { label: 'Active Projects', value: kpis.activeProjects, icon: <Activity size={18} />, accent: '#0891b2' },
    { label: 'Completed Projects', value: kpis.completedProjects, icon: <CheckCircle2 size={18} />, accent: '#16a34a' },
    { label: 'Delayed Projects', value: kpis.delayedProjects, icon: <AlertTriangle size={18} />, accent: '#dc2626' },
    { label: 'Active Clients', value: `${kpis.activeClients} / ${kpis.totalClients}`, icon: <Briefcase size={18} />, accent: '#0f9d8a' },
    { label: 'Total Developers', value: kpis.totalDevelopers, icon: <Users size={18} />, accent: '#4f46e5' },
    { label: 'Active / Overdue Tasks', value: `${kpis.activeTasks} / ${kpis.overdueTasks}`, icon: <Clock size={18} />, accent: '#d97706' },
    { label: 'Total Revenue', value: formatINR(kpis.totalRevenue), icon: <Wallet size={18} />, accent: '#0b1b3f' },
    { label: 'Project Profitability', value: `${kpis.profitability}%`, icon: <TrendingUp size={18} />, accent: '#16a34a' },
    { label: 'Resource Utilization', value: `${kpis.utilization}%`, icon: <Cpu size={18} />, accent: '#2f5bea' },
    { label: 'Completion Rate', value: `${kpis.completionRate}%`, icon: <PieChartIcon size={18} />, accent: '#7c3aed' },
  ];

  return (
    <div className="reports-module">
      <div className="reports-hero">
        <div>
          <div className="reports-hero__eyebrow">IT COMPANY BUSINESS INTELLIGENCE</div>
          <Title level={2} className="reports-hero__title">
            Reports &amp; Analytics
          </Title>
          <div className="reports-hero__subtitle">
            Real-time project delivery, client revenue, developer productivity, and IT operations intelligence.
          </div>
        </div>
        <Space wrap className="reports-hero__actions">
          <Button
            icon={<Download size={15} />}
            onClick={() => exportCsv('it-erp-projects-report.csv', filteredProjects as unknown as Record<string, unknown>[])}
          >
            Export CSV
          </Button>
          <Button type="primary" icon={<Printer size={15} />} onClick={() => window.print()}>
            Export PDF
          </Button>
        </Space>
      </div>

      <div className="reports-filter-bar">
        <Space wrap size="middle" style={{ width: '100%' }}>
          <Select<TimeframeKey>
            value={timeframe}
            onChange={setTimeframe}
            style={{ width: 160 }}
            options={[
              { value: 'today', label: 'Today' },
              { value: 'week', label: 'This Week' },
              { value: 'month', label: 'This Month' },
              { value: 'quarter', label: 'This Quarter' },
              { value: 'year', label: 'This Year' },
              { value: 'custom', label: 'Custom Range' },
            ]}
          />
          {timeframe === 'custom' && (
            <RangePicker value={customRange} onChange={(vals) => setCustomRange(vals)} />
          )}
          <Select
            value={projectFilter}
            onChange={setProjectFilter}
            style={{ width: 200 }}
            options={[{ value: 'all', label: 'All Projects' }, ...dataset.projects.map((p) => ({ value: p.id, label: p.name }))]}
          />
          <Select
            value={clientFilter}
            onChange={setClientFilter}
            style={{ width: 190 }}
            options={[{ value: 'all', label: 'All Clients' }, ...dataset.clients.map((c) => ({ value: c.id, label: c.name }))]}
          />
          <Select
            value={teamFilter}
            onChange={setTeamFilter}
            style={{ width: 180 }}
            options={[
              { value: 'all', label: 'All Teams' },
              { value: 'Platform Engineering', label: 'Platform Engineering' },
              { value: 'Web & Cloud', label: 'Web & Cloud' },
              { value: 'Data & AI', label: 'Data & AI' },
            ]}
          />
          <Select
            value={developerFilter}
            onChange={setDeveloperFilter}
            style={{ width: 180 }}
            options={[{ value: 'all', label: 'All Developers' }, ...dataset.developers.map((d) => ({ value: d.id, label: d.name }))]}
          />
          <Input
            allowClear
            prefix={<Search size={14} />}
            placeholder="Search projects, clients, tasks..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: 230 }}
          />
        </Space>
      </div>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        type="card"
        items={[
          {
            key: 'overview',
            label: 'Overview',
            children: (
              <Space orientation="vertical" size="large" style={{ width: '100%' }}>
                <Row gutter={[14, 14]}>
                  {kpiCards.map((item) => (
                    <Col xs={24} sm={12} md={8} lg={6} key={item.label}>
                      <Card
                        variant='borderless'
                        className="reports-kpi-card"
                        style={{
                          borderRadius: 16,
                          background: `linear-gradient(135deg, ${item.accent}12 0%, ${item.accent}24 100%)`,
                          border: `1px solid ${item.accent}33`,
                          boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)',
                        }}
                      >
                        <Space align="center" style={{ width: '100%', justifyContent: 'space-between' }}>
                          <div>
                            <Text style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>{item.label}</Text>
                            <Title level={4} style={{ margin: '4px 0 0', color: '#0F172A', fontWeight: 800 }}>{item.value}</Title>
                          </div>
                          <div
                            className="reports-kpi-card__icon"
                            style={{
                              background: item.accent,
                              color: '#FFFFFF',
                              borderRadius: 12,
                              width: 40,
                              height: 40,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              boxShadow: `0 4px 10px ${item.accent}40`,
                            }}
                          >
                            {item.icon}
                          </div>
                        </Space>
                      </Card>
                    </Col>
                  ))}
                </Row>

                <Row gutter={[16, 16]}>
                  <Col xs={24} lg={8}>
                    <Card title="Project Status Distribution" variant='borderless' style={{ borderRadius: 12, border: '1px solid #e2e8f0' }}>
                      {projectStatusPie.length ? (
                        <ResponsiveContainer width="100%" height={260}>
                          <PieChart>
                            <Pie data={projectStatusPie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                              {projectStatusPie.map((entry, idx) => (
                                <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                              ))}
                            </Pie>
                            <RechartsTooltip />
                            <Legend />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <Empty description="No project data" />
                      )}
                    </Card>
                  </Col>
                  <Col xs={24} lg={16}>
                    <Card title="Revenue vs Actual Cost (₹ Lakhs)" variant='borderless' style={{ borderRadius: 12, border: '1px solid #e2e8f0' }}>
                      {revenueVsCostChart.length ? (
                        <ResponsiveContainer width="100%" height={260}>
                          <BarChart data={revenueVsCostChart}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <RechartsTooltip />
                            <Legend />
                            <Bar dataKey="Revenue" fill="#2f5bea" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="Cost" fill="#0b1b3f" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <Empty description="No financial data" />
                      )}
                    </Card>
                  </Col>
                </Row>
              </Space>
            ),
          },
          {
            key: 'projects',
            label: 'Project Reports',
            children: (
              <Space orientation="vertical" size="large" style={{ width: '100%' }}>
                <Card title="Project Budget vs Actual Cost (₹ Lakhs)" variant='borderless' style={{ borderRadius: 12 }}>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={revenueVsCostChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <RechartsTooltip />
                      <Legend />
                      <Bar dataKey="Budget" fill="#64748b" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="Cost" fill="#2f5bea" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Card>
                <Card title="Project Status, Milestone & Delay Analysis" variant='borderless' style={{ borderRadius: 12 }}>
                  <Table rowKey="id" columns={projectColumns} dataSource={filteredProjects} pagination={{ pageSize: 6 }} scroll={{ x: 900 }} />
                </Card>
              </Space>
            ),
          },
          {
            key: 'clients',
            label: 'Client Reports',
            children: (
              <Space orientation="vertical" size="large" style={{ width: '100%' }}>
                <Card title="Client Revenue vs Collected (₹ Lakhs)" variant='borderless' style={{ borderRadius: 12 }}>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={clientRevenueChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <RechartsTooltip />
                      <Legend />
                      <Bar dataKey="Revenue" fill="#2f5bea" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="Collected" fill="#16a34a" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Card>
                <Card title="Client Performance & Payment Summary" variant='borderless' style={{ borderRadius: 12 }}>
                  <Table
                    rowKey="id"
                    dataSource={filteredClients}
                    pagination={{ pageSize: 6 }}
                    columns={[
                      { title: 'Client', dataIndex: 'name', key: 'name' },
                      { title: 'Industry', dataIndex: 'industry', key: 'industry' },
                      { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={s === 'Active' ? 'green' : 'default'}>{s}</Tag> },
                      {
                        title: 'Projects',
                        key: 'projCount',
                        render: (_, c) => filteredProjects.filter((p) => p.clientId === c.id).length,
                      },
                      {
                        title: 'Total Revenue',
                        key: 'rev',
                        render: (_, c) => formatINR(filteredProjects.filter((p) => p.clientId === c.id).reduce((s, p) => s + p.revenue, 0)),
                      },
                      {
                        title: 'Outstanding',
                        key: 'out',
                        render: (_, c) => formatINR(filteredProjects.filter((p) => p.clientId === c.id).reduce((s, p) => s + (p.revenue - p.paidAmount), 0)),
                      },
                    ]}
                  />
                </Card>
              </Space>
            ),
          },
          {
            key: 'developers',
            label: 'Developer & Team Reports',
            children: (
              <Space orientation="vertical" size="large" style={{ width: '100%' }}>
                <Card title="Developer Productivity & Utilization" variant='borderless' style={{ borderRadius: 12 }}>
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={devProductivityChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <RechartsTooltip />
                      <Legend />
                      <Line type="monotone" dataKey="Completed" stroke="#16a34a" strokeWidth={2} />
                      <Line type="monotone" dataKey="Assigned" stroke="#2f5bea" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </Card>
                <Card title="Developer & Team Performance" variant='borderless' style={{ borderRadius: 12 }}>
                  <Table rowKey="id" columns={developerColumns} dataSource={filteredDevelopers} pagination={{ pageSize: 6 }} />
                </Card>
              </Space>
            ),
          },
          {
            key: 'tasks',
            label: 'Task & Activity Reports',
            children: (
              <Card title="Task & Activity Breakdown" variant='borderless' style={{ borderRadius: 12 }}>
                <Table rowKey="id" columns={taskColumns} dataSource={filteredTasks} pagination={{ pageSize: 8 }} scroll={{ x: 900 }} />
              </Card>
            ),
          },
          {
            key: 'financial',
            label: 'Financial Reports',
            children: (
              <Space orientation="vertical" size="large" style={{ width: '100%' }}>
                <Row gutter={[14, 14]}>
                  <Col xs={24} md={6}><Card variant='borderless'><Text type="secondary">Total Project Revenue</Text><Title level={4}>{formatINR(kpis.totalRevenue)}</Title></Card></Col>
                  <Col xs={24} md={6}><Card variant='borderless'><Text type="secondary">Total Project Cost</Text><Title level={4}>{formatINR(kpis.totalCost)}</Title></Card></Col>
                  <Col xs={24} md={6}><Card variant='borderless'><Text type="secondary">Net Profit</Text><Title level={4} style={{ color: '#16a34a' }}>{formatINR(kpis.totalRevenue - kpis.totalCost)}</Title></Card></Col>
                  <Col xs={24} md={6}><Card variant='borderless'><Text type="secondary">Outstanding Payments</Text><Title level={4} style={{ color: '#dc2626' }}>{formatINR(kpis.outstanding)}</Title></Card></Col>
                </Row>
                <Card title="Project-wise P&L and Payment Collection" variant='borderless' style={{ borderRadius: 12 }}>
                  <Table
                    rowKey="id"
                    dataSource={filteredProjects}
                    pagination={{ pageSize: 6 }}
                    columns={[
                      { title: 'Project', dataIndex: 'name', key: 'name' },
                      { title: 'Client', dataIndex: 'clientName', key: 'clientName' },
                      { title: 'Revenue', dataIndex: 'revenue', key: 'revenue', render: (v: number) => formatINR(v) },
                      { title: 'Cost', dataIndex: 'actualCost', key: 'actualCost', render: (v: number) => formatINR(v) },
                      { title: 'Collected', dataIndex: 'paidAmount', key: 'paidAmount', render: (v: number) => formatINR(v) },
                      { title: 'Outstanding', key: 'out', render: (_, r) => formatINR(r.revenue - r.paidAmount) },
                    ]}
                  />
                </Card>
              </Space>
            ),
          },
          {
            key: 'resources',
            label: 'Resource Reports',
            children: (
              <Card title="Developer Capacity & Resource Allocation" variant='borderless' style={{ borderRadius: 12 }}>
                <Table
                  rowKey="id"
                  dataSource={filteredDevelopers}
                  pagination={{ pageSize: 6 }}
                  columns={[
                    { title: 'Developer', dataIndex: 'name', key: 'name' },
                    { title: 'Team', dataIndex: 'team', key: 'team' },
                    { title: 'Capacity (hrs)', dataIndex: 'capacityHours', key: 'capacityHours' },
                    { title: 'Allocated (hrs)', dataIndex: 'allocatedHours', key: 'allocatedHours' },
                    {
                      title: 'Status',
                      key: 'status',
                      render: (_, d) => {
                        const pct = Math.round((d.allocatedHours / d.capacityHours) * 100);
                        if (pct > 100) return <Tag color="red">Overallocated ({pct}%)</Tag>;
                        if (pct < 70) return <Tag color="orange">Underutilized ({pct}%)</Tag>;
                        return <Tag color="green">Optimal ({pct}%)</Tag>;
                      },
                    },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: 'it-ops',
            label: 'IT Operations Reports',
            children: (
              <Space orientation="vertical" size="large" style={{ width: '100%' }}>
                <Row gutter={[14, 14]}>
                  <Col xs={24} md={8}>
                    <Card variant='borderless'>
                      <Space><Bug size={18} color="#dc2626" /><Text strong>Open / In-Review Bugs</Text></Space>
                      <Title level={3} style={{ margin: '8px 0 0' }}>
                        {dataset.bugs.filter((b) => b.status !== 'Resolved').length}
                      </Title>
                    </Card>
                  </Col>
                  <Col xs={24} md={8}>
                    <Card variant='borderless'>
                      <Space><Code2 size={18} color="#2f5bea" /><Text strong>Bug Resolution Rate</Text></Space>
                      <Title level={3} style={{ margin: '8px 0 0' }}>
                        {Math.round((dataset.bugs.filter((b) => b.status === 'Resolved').length / dataset.bugs.length) * 100)}%
                      </Title>
                    </Card>
                  </Col>
                  <Col xs={24} md={8}>
                    <Card variant='borderless'>
                      <Space><Layers size={18} color="#16a34a" /><Text strong>Tech Stacks Active</Text></Space>
                      <Title level={3} style={{ margin: '8px 0 0' }}>
                        {new Set(filteredProjects.map((p) => p.technology)).size}
                      </Title>
                    </Card>
                  </Col>
                </Row>
                <Card title="Bug & Issue Tracking Summary" variant='borderless' style={{ borderRadius: 12 }}>
                  <Table
                    rowKey="id"
                    dataSource={dataset.bugs}
                    pagination={{ pageSize: 6 }}
                    columns={[
                      { title: 'Bug ID', dataIndex: 'id', key: 'id' },
                      { title: 'Issue', dataIndex: 'title', key: 'title' },
                      { title: 'Project', dataIndex: 'projectName', key: 'projectName' },
                      { title: 'Severity', dataIndex: 'severity', key: 'severity', render: (s: Priority) => <Tag color={s === 'Critical' ? 'red' : 'blue'}>{s}</Tag> },
                      { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={s === 'Resolved' ? 'green' : 'orange'}>{s}</Tag> },
                      { title: 'Reported', dataIndex: 'reportedDate', key: 'reportedDate' },
                    ]}
                  />
                </Card>
              </Space>
            ),
          },
          {
            key: 'custom',
            label: 'Custom Reports',
            children: (
              <Card title="Custom Report Builder" variant='borderless' style={{ borderRadius: 12 }}>
                <Space wrap style={{ marginBottom: 16 }}>
                  <Select
                    value={customCategory}
                    onChange={(v) => {
                      setCustomCategory(v);
                      setCustomStatus('all');
                    }}
                    style={{ width: 200 }}
                    options={[
                      { value: 'projects', label: 'Project Reports' },
                      { value: 'tasks', label: 'Task Reports' },
                      { value: 'developers', label: 'Developer Reports' },
                    ]}
                  />
                  <Select
                    value={customStatus}
                    onChange={setCustomStatus}
                    style={{ width: 180 }}
                    options={[
                      { value: 'all', label: 'All Statuses' },
                      { value: 'Active', label: 'Active' },
                      { value: 'Completed', label: 'Completed' },
                      { value: 'Delayed', label: 'Delayed' },
                      { value: 'In Progress', label: 'In Progress' },
                      { value: 'Overdue', label: 'Overdue' },
                    ]}
                  />
                  <Button
                    icon={<FileSpreadsheet size={15} />}
                    onClick={() => exportCsv(`custom-${customCategory}-report.csv`, customReportRows)}
                  >
                    Export Excel / CSV
                  </Button>
                  <Button icon={<FileText size={15} />} onClick={() => window.print()}>
                    Export PDF
                  </Button>
                </Space>
                <Table
                  rowKey="ID"
                  dataSource={customReportRows}
                  pagination={{ pageSize: 8 }}
                  columns={
                    customReportRows.length
                      ? Object.keys(customReportRows[0]).map((key) => ({
                          title: key,
                          dataIndex: key,
                          key,
                        }))
                      : []
                  }
                />
              </Card>
            ),
          },
        ]}
      />
    </div>
  );
};

export default ReportsAnalyticsPage;
