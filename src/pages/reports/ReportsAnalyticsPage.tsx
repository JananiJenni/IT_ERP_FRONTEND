import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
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
  Spin,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import {
  Activity,
  AlertTriangle,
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
import { useAuth } from '../../context/AuthContext';
import { useAppNotification } from '../../context/NotificationContext';
import {
  reportsService,
  type ClientReportItem,
  type ClientReportsResponse,
  type CustomReportsResponse,
  type DeveloperReportItem,
  type DeveloperReportsResponse,
  type FinancialReportItem,
  type FinancialReportsResponse,
  type ItOpsReportsResponse,
  type ProjectReportItem,
  type ProjectReportsResponse,
  type ReportsFilterOptionsResponse,
  type ReportsOverviewResponse,
  type ResourceReportItem,
  type ResourceReportsResponse,
  type TaskReportItem,
  type TaskReportsResponse,
} from '../../services/reportsService';
import './ReportsAnalyticsPage.css';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

type TimeframeKey = 'today' | 'week' | 'month' | 'quarter' | 'year' | 'custom';

const formatINR = (value: number): string =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

const PIE_COLORS = ['#2f5bea', '#16a34a', '#dc2626', '#f59e0b'];

export const ReportsAnalyticsPage: React.FC = () => {
  const { isSuperAdmin, hasPermission } = useAuth();
  const notify = useAppNotification();
  const canExport = isSuperAdmin || hasPermission('reports', 'export');

  const [filterOptions, setFilterOptions] = useState<ReportsFilterOptionsResponse>({
    isProjectManagerScope: false,
    projects: [],
    clients: [],
    teams: [],
    developers: [],
  });
  const [overviewData, setOverviewData] = useState<ReportsOverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState<boolean>(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const [projectsData, setProjectsData] = useState<ProjectReportsResponse | null>(null);
  const [projectsLoading, setProjectsLoading] = useState<boolean>(false);
  const [projectsError, setProjectsError] = useState<string | null>(null);

  const [clientsData, setClientsData] = useState<ClientReportsResponse | null>(null);
  const [clientsLoading, setClientsLoading] = useState<boolean>(false);
  const [clientsError, setClientsError] = useState<string | null>(null);

  const [developersData, setDevelopersData] = useState<DeveloperReportsResponse | null>(null);
  const [developersLoading, setDevelopersLoading] = useState<boolean>(false);
  const [developersError, setDevelopersError] = useState<string | null>(null);

  const [tasksData, setTasksData] = useState<TaskReportsResponse | null>(null);
  const [tasksLoading, setTasksLoading] = useState<boolean>(false);
  const [tasksError, setTasksError] = useState<string | null>(null);

  const [financialData, setFinancialData] = useState<FinancialReportsResponse | null>(null);
  const [financialLoading, setFinancialLoading] = useState<boolean>(false);
  const [financialError, setFinancialError] = useState<string | null>(null);

  const [resourcesData, setResourcesData] = useState<ResourceReportsResponse | null>(null);
  const [resourcesLoading, setResourcesLoading] = useState<boolean>(false);
  const [resourcesError, setResourcesError] = useState<string | null>(null);

  const [itOpsData, setItOpsData] = useState<ItOpsReportsResponse | null>(null);
  const [itOpsLoading, setItOpsLoading] = useState<boolean>(false);
  const [itOpsError, setItOpsError] = useState<string | null>(null);

  const [customData, setCustomData] = useState<CustomReportsResponse | null>(null);
  const [customLoading, setCustomLoading] = useState<boolean>(false);
  const [customError, setCustomError] = useState<string | null>(null);

  const [exportingCsv, setExportingCsv] = useState<boolean>(false);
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

  const overviewQueryParams = useMemo(
    () => ({
      startDate: dateBounds.start.format('YYYY-MM-DD'),
      endDate: dateBounds.end.format('YYYY-MM-DD'),
      projectId: projectFilter,
      clientId: clientFilter,
      teamId: teamFilter,
      developerId: developerFilter,
      search: searchText.trim() || undefined,
    }),
    [dateBounds, projectFilter, clientFilter, teamFilter, developerFilter, searchText],
  );

  useEffect(() => {
    let active = true;
    reportsService
      .getFilterOptions()
      .then((opts) => {
        if (active && opts) setFilterOptions(opts);
      })
      .catch(() => {
        // Error surfaced by overview loader if backend is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const extractErrMsg = (err: any, fallback: string) => {
    const msg = err?.response?.data?.message || err?.message || fallback;
    return Array.isArray(msg) ? msg.join(', ') : msg;
  };

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const data = await reportsService.getOverview(overviewQueryParams);
      setOverviewData(data);
    } catch (err: any) {
      setOverviewData(null);
      setOverviewError(extractErrMsg(err, 'Failed to load reports overview'));
    } finally {
      setOverviewLoading(false);
    }
  }, [overviewQueryParams]);

  const loadProjectReports = useCallback(async () => {
    setProjectsLoading(true);
    setProjectsError(null);
    try {
      setProjectsData(await reportsService.getProjects(overviewQueryParams));
    } catch (err: any) {
      setProjectsData(null);
      setProjectsError(extractErrMsg(err, 'Failed to load project reports'));
    } finally {
      setProjectsLoading(false);
    }
  }, [overviewQueryParams]);

  const loadClientReports = useCallback(async () => {
    setClientsLoading(true);
    setClientsError(null);
    try {
      setClientsData(await reportsService.getClients(overviewQueryParams));
    } catch (err: any) {
      setClientsData(null);
      setClientsError(extractErrMsg(err, 'Failed to load client reports'));
    } finally {
      setClientsLoading(false);
    }
  }, [overviewQueryParams]);

  const loadDeveloperReports = useCallback(async () => {
    setDevelopersLoading(true);
    setDevelopersError(null);
    try {
      setDevelopersData(await reportsService.getDevelopers(overviewQueryParams));
    } catch (err: any) {
      setDevelopersData(null);
      setDevelopersError(extractErrMsg(err, 'Failed to load developer reports'));
    } finally {
      setDevelopersLoading(false);
    }
  }, [overviewQueryParams]);

  const loadTaskReports = useCallback(async () => {
    setTasksLoading(true);
    setTasksError(null);
    try {
      setTasksData(await reportsService.getTasks(overviewQueryParams));
    } catch (err: any) {
      setTasksData(null);
      setTasksError(extractErrMsg(err, 'Failed to load task reports'));
    } finally {
      setTasksLoading(false);
    }
  }, [overviewQueryParams]);

  const loadFinancialReports = useCallback(async () => {
    setFinancialLoading(true);
    setFinancialError(null);
    try {
      setFinancialData(await reportsService.getFinancial(overviewQueryParams));
    } catch (err: any) {
      setFinancialData(null);
      setFinancialError(extractErrMsg(err, 'Failed to load financial reports'));
    } finally {
      setFinancialLoading(false);
    }
  }, [overviewQueryParams]);

  const loadResourceReports = useCallback(async () => {
    setResourcesLoading(true);
    setResourcesError(null);
    try {
      setResourcesData(await reportsService.getResources(overviewQueryParams));
    } catch (err: any) {
      setResourcesData(null);
      setResourcesError(extractErrMsg(err, 'Failed to load resource reports'));
    } finally {
      setResourcesLoading(false);
    }
  }, [overviewQueryParams]);

  const loadItOpsReports = useCallback(async () => {
    setItOpsLoading(true);
    setItOpsError(null);
    try {
      setItOpsData(await reportsService.getItOps(overviewQueryParams));
    } catch (err: any) {
      setItOpsData(null);
      setItOpsError(extractErrMsg(err, 'Failed to load IT operations reports'));
    } finally {
      setItOpsLoading(false);
    }
  }, [overviewQueryParams]);

  const loadCustomReports = useCallback(async () => {
    setCustomLoading(true);
    setCustomError(null);
    try {
      setCustomData(
        await reportsService.getCustom({
          ...overviewQueryParams,
          category: customCategory,
          status: customStatus,
        }),
      );
    } catch (err: any) {
      setCustomData(null);
      setCustomError(extractErrMsg(err, 'Failed to load custom report'));
    } finally {
      setCustomLoading(false);
    }
  }, [overviewQueryParams, customCategory, customStatus]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (activeTab === 'projects') void loadProjectReports();
    else if (activeTab === 'clients') void loadClientReports();
    else if (activeTab === 'developers') void loadDeveloperReports();
    else if (activeTab === 'tasks') void loadTaskReports();
    else if (activeTab === 'financial') void loadFinancialReports();
    else if (activeTab === 'resources') void loadResourceReports();
    else if (activeTab === 'it-ops') void loadItOpsReports();
    else if (activeTab === 'custom') void loadCustomReports();
  }, [
    activeTab,
    loadProjectReports,
    loadClientReports,
    loadDeveloperReports,
    loadTaskReports,
    loadFinancialReports,
    loadResourceReports,
    loadItOpsReports,
    loadCustomReports,
  ]);

  const exportCsv = (filename: string, rows: Record<string, unknown>[]) => {
    if (!rows.length) {
      notify.warning('No filtered records available to export.');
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
    notify.success(`Exported ${rows.length} rows to ${filename}`);
  };

  const handleExportActiveTabCsv = async () => {
    setExportingCsv(true);
    try {
      if (activeTab === 'projects') {
        const res = await reportsService.exportProjects(overviewQueryParams);
        exportCsv('it-erp-projects-report.csv', res?.rows || []);
      } else if (activeTab === 'clients') {
        const res = await reportsService.exportClients(overviewQueryParams);
        exportCsv('it-erp-clients-report.csv', res?.rows || []);
      } else if (activeTab === 'developers') {
        const res = await reportsService.exportDevelopers(overviewQueryParams);
        exportCsv('it-erp-developers-report.csv', res?.rows || []);
      } else if (activeTab === 'tasks') {
        const res = await reportsService.exportTasks(overviewQueryParams);
        exportCsv('it-erp-tasks-report.csv', res?.rows || []);
      } else if (activeTab === 'financial') {
        const res = await reportsService.exportFinancial(overviewQueryParams);
        exportCsv('it-erp-financial-report.csv', res?.rows || []);
      } else if (activeTab === 'resources') {
        const res = await reportsService.exportResources(overviewQueryParams);
        exportCsv('it-erp-resources-report.csv', res?.rows || []);
      } else if (activeTab === 'it-ops') {
        const res = await reportsService.exportItOps(overviewQueryParams);
        exportCsv('it-erp-it-ops-report.csv', res?.rows || []);
      } else if (activeTab === 'custom') {
        const res = await reportsService.exportCustom({
          ...overviewQueryParams,
          category: customCategory,
          status: customStatus,
        });
        exportCsv(`custom-${customCategory}-report.csv`, res?.rows || []);
      } else {
        const res = await reportsService.exportOverview(overviewQueryParams);
        exportCsv('it-erp-overview-report.csv', res?.rows || []);
      }
    } catch (err: any) {
      notify.error(extractErrMsg(err, 'Failed to export report'));
    } finally {
      setExportingCsv(false);
    }
  };

  const isPmScope = Boolean(overviewData?.isProjectManagerScope ?? filterOptions.isProjectManagerScope);
  const overviewKpis = overviewData?.kpis;
  const overviewPie = overviewData?.projectStatusPie ?? [];
  const overviewValueVsCollected = overviewData?.valueVsCollectedChart ?? [];

  const kpiCards = [
    { label: 'Total Projects', value: overviewKpis?.totalProjects ?? 0, icon: <FolderKanban size={18} />, accent: '#2f5bea' },
    { label: 'Active Projects', value: overviewKpis?.activeProjects ?? 0, icon: <Activity size={18} />, accent: '#0891b2' },
    { label: 'Completed Projects', value: overviewKpis?.completedProjects ?? 0, icon: <CheckCircle2 size={18} />, accent: '#16a34a' },
    { label: 'Delayed Projects', value: overviewKpis?.delayedProjects ?? 0, icon: <AlertTriangle size={18} />, accent: '#dc2626' },
    { label: 'Active Clients', value: `${overviewKpis?.activeClients ?? 0} / ${overviewKpis?.totalClients ?? 0}`, icon: <Briefcase size={18} />, accent: '#0f9d8a' },
    { label: 'Total Developers', value: overviewKpis?.totalDevelopers ?? 0, icon: <Users size={18} />, accent: '#4f46e5' },
    { label: 'Active / Overdue Tasks', value: `${overviewKpis?.activeTasks ?? 0} / ${overviewKpis?.overdueTasks ?? 0}`, icon: <Clock size={18} />, accent: '#d97706' },
    ...(!isPmScope
      ? [
          {
            label: 'Total Revenue',
            value: overviewKpis?.totalRevenue === null || overviewKpis?.totalRevenue === undefined ? 'No data' : formatINR(overviewKpis.totalRevenue),
            icon: <Wallet size={18} />,
            accent: '#0b1b3f',
          },
          {
            label: 'Project Profitability',
            value: overviewKpis?.profitability === null || overviewKpis?.profitability === undefined ? 'No data' : `${overviewKpis.profitability}%`,
            icon: <TrendingUp size={18} />,
            accent: '#16a34a',
          },
        ]
      : []),
    {
      label: 'Resource Utilization',
      value: overviewKpis?.utilization === null || overviewKpis?.utilization === undefined ? 'No data' : `${overviewKpis.utilization}%`,
      icon: <Cpu size={18} />,
      accent: '#2f5bea',
    },
    { label: 'Completion Rate', value: `${overviewKpis?.completionRate ?? 0}%`, icon: <PieChartIcon size={18} />, accent: '#7c3aed' },
  ];

  const customRows = customData?.rows ?? [];

  const tabItems = [
    {
      key: 'overview',
      label: 'Overview',
      children: (
        <Spin spinning={overviewLoading}>
          <Space orientation="vertical" size="large" style={{ width: '100%' }}>
            {overviewError && (
              <Alert
                type="error"
                showIcon
                message="Unable to load reports overview"
                description={overviewError}
                action={<Button size="small" onClick={() => void loadOverview()}>Retry</Button>}
              />
            )}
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
              <Col xs={24} lg={isPmScope ? 24 : 8}>
                <Card title="Project Status Distribution" variant='borderless' style={{ borderRadius: 12, border: '1px solid #e2e8f0' }}>
                  {overviewPie.length ? (
                    <ResponsiveContainer width="100%" height={260}>
                      <PieChart>
                        <Pie data={overviewPie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                          {overviewPie.map((entry, idx) => (
                            <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <Empty description="No data" />
                  )}
                </Card>
              </Col>
              {!isPmScope && (
                <Col xs={24} lg={16}>
                  <Card title="Project Value vs Collected Payments (₹ Lakhs)" variant='borderless' style={{ borderRadius: 12, border: '1px solid #e2e8f0' }}>
                    {overviewValueVsCollected.length ? (
                      <ResponsiveContainer width="100%" height={260}>
                        <BarChart data={overviewValueVsCollected}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="name" />
                          <YAxis />
                          <RechartsTooltip />
                          <Legend />
                          <Bar dataKey="projectValue" name="Project Value" fill="#2f5bea" radius={[6, 6, 0, 0]} />
                          <Bar dataKey="collectedPayments" name="Collected Payments" fill="#16a34a" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <Empty description="No data" />
                    )}
                  </Card>
                </Col>
              )}
            </Row>
          </Space>
        </Spin>
      ),
    },
    {
      key: 'projects',
      label: 'Project Reports',
      children: (
        <Spin spinning={projectsLoading}>
          <Space orientation="vertical" size="large" style={{ width: '100%' }}>
            {projectsError && (
              <Alert
                type="error"
                showIcon
                message="Unable to load project reports"
                description={projectsError}
                action={<Button size="small" onClick={() => void loadProjectReports()}>Retry</Button>}
              />
            )}
            {!isPmScope && (
              <Card title="Project Value vs Collected Payments (₹ Lakhs)" variant='borderless' style={{ borderRadius: 12 }}>
                {projectsData?.valueVsCollectedChart?.length ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={projectsData.valueVsCollectedChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <RechartsTooltip />
                      <Legend />
                      <Bar dataKey="projectValue" name="Project Value" fill="#2f5bea" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="collectedPayments" name="Collected Payments" fill="#16a34a" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <Empty description="No data" />
                )}
              </Card>
            )}
            <Card title="Project Status, Milestone & Delay Analysis" variant='borderless' style={{ borderRadius: 12 }}>
              <Table<ProjectReportItem>
                rowKey="id"
                dataSource={projectsData?.items ?? []}
                pagination={{ pageSize: 6 }}
                scroll={{ x: 900 }}
                locale={{ emptyText: <Empty description="No data" /> }}
                columns={[
                  { title: 'Project', dataIndex: 'name', key: 'name', sorter: (a, b) => a.name.localeCompare(b.name) },
                  { title: 'Client', dataIndex: 'clientName', key: 'clientName', sorter: (a, b) => a.clientName.localeCompare(b.clientName) },
                  { title: 'Team', dataIndex: 'team', key: 'team' },
                  {
                    title: 'Status',
                    dataIndex: 'status',
                    key: 'status',
                    render: (status: ProjectReportItem['status']) => (
                      <Tag color={status === 'Completed' ? 'green' : status === 'Delayed' ? 'red' : status === 'On Hold' ? 'orange' : 'blue'}>
                        {status}
                      </Tag>
                    ),
                  },
                  {
                    title: 'Progress',
                    dataIndex: 'progress',
                    key: 'progress',
                    render: (val: number | null) =>
                      val === null ? <Text type="secondary">No data</Text> : <Progress percent={val} size="small" strokeColor="#2f5bea" />,
                  },
                  { title: 'Milestones', key: 'milestones', render: (_, r) => `${r.milestonesDone} / ${r.milestonesTotal}` },
                  { title: 'Delay (Days)', dataIndex: 'delayDays', key: 'delayDays', render: (d: number) => (d > 0 ? <Tag color="red">{d}d</Tag> : '0') },
                  ...(!isPmScope
                    ? [
                        { title: 'Project Value', dataIndex: 'projectValue', key: 'projectValue', render: (val: number | null) => (val === null ? 'No data' : formatINR(val)) },
                        { title: 'Collected Payments', dataIndex: 'collectedPayments', key: 'collectedPayments', render: (val: number | null) => (val === null ? 'No data' : formatINR(val)) },
                      ]
                    : []),
                ]}
              />
            </Card>
          </Space>
        </Spin>
      ),
    },
    {
      key: 'clients',
      label: 'Client Reports',
      children: (
        <Spin spinning={clientsLoading}>
          <Space orientation="vertical" size="large" style={{ width: '100%' }}>
            {clientsError && (
              <Alert
                type="error"
                showIcon
                message="Unable to load client reports"
                description={clientsError}
                action={<Button size="small" onClick={() => void loadClientReports()}>Retry</Button>}
              />
            )}
            {!isPmScope && (
              <Card title="Client Project Value vs Collected Payments (₹ Lakhs)" variant='borderless' style={{ borderRadius: 12 }}>
                {clientsData?.valueVsCollectedChart?.length ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={clientsData.valueVsCollectedChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <RechartsTooltip />
                      <Legend />
                      <Bar dataKey="projectValue" name="Project Value" fill="#2f5bea" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="collectedPayments" name="Collected Payments" fill="#16a34a" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <Empty description="No data" />
                )}
              </Card>
            )}
            <Card title="Client Performance & Payment Summary" variant='borderless' style={{ borderRadius: 12 }}>
              <Table<ClientReportItem>
                rowKey="id"
                dataSource={clientsData?.items ?? []}
                pagination={{ pageSize: 6 }}
                locale={{ emptyText: <Empty description="No data" /> }}
                columns={[
                  { title: 'Client', dataIndex: 'name', key: 'name' },
                  { title: 'Industry', dataIndex: 'industry', key: 'industry' },
                  { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={s === 'Active' ? 'green' : 'default'}>{s}</Tag> },
                  { title: 'Projects', dataIndex: 'projectsCount', key: 'projectsCount' },
                  ...(!isPmScope
                    ? [
                        { title: 'Project Value', dataIndex: 'projectValue', key: 'projectValue', render: (v: number | null) => (v === null ? 'No data' : formatINR(v)) },
                        { title: 'Collected Payments', dataIndex: 'collectedAmount', key: 'collectedAmount', render: (v: number | null) => (v === null ? 'No data' : formatINR(v)) },
                        { title: 'Outstanding', dataIndex: 'outstandingAmount', key: 'outstandingAmount', render: (v: number | null) => (v === null ? 'No data' : formatINR(v)) },
                      ]
                    : []),
                ]}
              />
            </Card>
          </Space>
        </Spin>
      ),
    },
    {
      key: 'developers',
      label: 'Developer & Team Reports',
      children: (
        <Spin spinning={developersLoading}>
          <Space orientation="vertical" size="large" style={{ width: '100%' }}>
            {developersError && (
              <Alert
                type="error"
                showIcon
                message="Unable to load developer reports"
                description={developersError}
                action={<Button size="small" onClick={() => void loadDeveloperReports()}>Retry</Button>}
              />
            )}
            <Card title="Developer Productivity & Utilization" variant='borderless' style={{ borderRadius: 12 }}>
              {developersData?.productivityChart?.length ? (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={developersData.productivityChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <RechartsTooltip />
                    <Legend />
                    <Line type="monotone" dataKey="Completed" stroke="#16a34a" strokeWidth={2} />
                    <Line type="monotone" dataKey="Assigned" stroke="#2f5bea" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <Empty description="No data" />
              )}
            </Card>
            <Card title="Developer & Team Performance" variant='borderless' style={{ borderRadius: 12 }}>
              <Table<DeveloperReportItem>
                rowKey="id"
                dataSource={developersData?.items ?? []}
                pagination={{ pageSize: 6 }}
                locale={{ emptyText: <Empty description="No data" /> }}
                columns={[
                  { title: 'Developer', dataIndex: 'name', key: 'name' },
                  { title: 'Team', dataIndex: 'team', key: 'team' },
                  { title: 'Role', dataIndex: 'role', key: 'role' },
                  { title: 'Tasks (Done / Assigned)', key: 'tasks', render: (_, d) => `${d.tasksCompleted} / ${d.tasksAssigned}` },
                  {
                    title: 'On-Time Delivery',
                    dataIndex: 'onTimeRate',
                    key: 'onTimeRate',
                    render: (val: number | null) =>
                      val === null ? <Text type="secondary">No data</Text> : <Tag color={val >= 92 ? 'green' : 'blue'}>{val}%</Tag>,
                  },
                  {
                    title: 'Utilization',
                    dataIndex: 'utilization',
                    key: 'util',
                    render: (pct: number | null) =>
                      pct === null ? (
                        <Text type="secondary">No data</Text>
                      ) : (
                        <Progress percent={Math.min(pct, 100)} size="small" status={pct > 100 ? 'exception' : 'active'} format={() => `${pct}%`} />
                      ),
                  },
                ]}
              />
            </Card>
          </Space>
        </Spin>
      ),
    },
    {
      key: 'tasks',
      label: 'Task & Activity Reports',
      children: (
        <Spin spinning={tasksLoading}>
          <Space orientation="vertical" size="large" style={{ width: '100%' }}>
            {tasksError && (
              <Alert
                type="error"
                showIcon
                message="Unable to load task reports"
                description={tasksError}
                action={<Button size="small" onClick={() => void loadTaskReports()}>Retry</Button>}
              />
            )}
            <Card title="Task & Activity Breakdown" variant='borderless' style={{ borderRadius: 12 }}>
              <Table<TaskReportItem>
                rowKey="id"
                dataSource={tasksData?.items ?? []}
                pagination={{ pageSize: 8 }}
                scroll={{ x: 900 }}
                locale={{ emptyText: <Empty description="No data" /> }}
                columns={[
                  { title: 'Task', dataIndex: 'title', key: 'title' },
                  { title: 'Project', dataIndex: 'projectName', key: 'projectName' },
                  { title: 'Developer', dataIndex: 'developerName', key: 'developerName' },
                  { title: 'Priority', dataIndex: 'priority', key: 'priority', render: (p: string) => <Tag color={p === 'Critical' ? 'red' : p === 'High' ? 'orange' : 'blue'}>{p}</Tag> },
                  {
                    title: 'Status',
                    dataIndex: 'status',
                    key: 'status',
                    render: (s: string) => <Tag color={s === 'Completed' ? 'green' : s === 'Overdue' ? 'red' : s === 'In Progress' ? 'blue' : 'default'}>{s}</Tag>,
                  },
                  {
                    title: 'Hours (Est / Logged)',
                    key: 'hours',
                    render: (_, r) =>
                      `${r.estimatedHours === null ? 'No data' : `${r.estimatedHours}h`} / ${r.loggedHours === null ? 'No data' : `${r.loggedHours}h`}`,
                  },
                  { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate' },
                ]}
              />
            </Card>
          </Space>
        </Spin>
      ),
    },
    ...(!isPmScope
      ? [
          {
            key: 'financial',
            label: 'Financial Reports',
            children: (
              <Spin spinning={financialLoading}>
                <Space orientation="vertical" size="large" style={{ width: '100%' }}>
                  {financialError && (
                    <Alert
                      type="error"
                      showIcon
                      message="Unable to load financial reports"
                      description={financialError}
                      action={<Button size="small" onClick={() => void loadFinancialReports()}>Retry</Button>}
                    />
                  )}
                  <Row gutter={[14, 14]}>
                    <Col xs={24} md={6}>
                      <Card variant='borderless'>
                        <Text type="secondary">Total Revenue</Text>
                        <Title level={4}>{formatINR(financialData?.summary.totalRevenue ?? 0)}</Title>
                      </Card>
                    </Col>
                    <Col xs={24} md={6}>
                      <Card variant='borderless'>
                        <Text type="secondary">Total Project Cost</Text>
                        <Title level={4}>No data</Title>
                      </Card>
                    </Col>
                    <Col xs={24} md={6}>
                      <Card variant='borderless'>
                        <Text type="secondary">Net Profit</Text>
                        <Title level={4}>No data</Title>
                      </Card>
                    </Col>
                    <Col xs={24} md={6}>
                      <Card variant='borderless'>
                        <Text type="secondary">Outstanding Payments</Text>
                        <Title level={4} style={{ color: '#dc2626' }}>
                          {formatINR(financialData?.summary.outstandingPayments ?? 0)}
                        </Title>
                      </Card>
                    </Col>
                  </Row>
                  <Card title="Project-wise P&L and Payment Collection" variant='borderless' style={{ borderRadius: 12 }}>
                    <Table<FinancialReportItem>
                      rowKey="id"
                      dataSource={financialData?.items ?? []}
                      pagination={{ pageSize: 6 }}
                      locale={{ emptyText: <Empty description="No data" /> }}
                      columns={[
                        { title: 'Project', dataIndex: 'name', key: 'name' },
                        { title: 'Client', dataIndex: 'clientName', key: 'clientName' },
                        { title: 'Project Value', dataIndex: 'projectValue', key: 'projectValue', render: (v: number) => formatINR(v) },
                        { title: 'Invoiced', dataIndex: 'invoiced', key: 'invoiced', render: (v: number) => formatINR(v) },
                        { title: 'Collected', dataIndex: 'collected', key: 'collected', render: (v: number) => formatINR(v) },
                        { title: 'Outstanding', dataIndex: 'outstanding', key: 'outstanding', render: (v: number) => formatINR(v) },
                        { title: 'Cost', dataIndex: 'cost', key: 'cost', render: () => <Text type="secondary">No data</Text> },
                        { title: 'Profit', dataIndex: 'profit', key: 'profit', render: () => <Text type="secondary">No data</Text> },
                      ]}
                    />
                  </Card>
                </Space>
              </Spin>
            ),
          },
        ]
      : []),
    {
      key: 'resources',
      label: 'Resource Reports',
      children: (
        <Spin spinning={resourcesLoading}>
          <Space orientation="vertical" size="large" style={{ width: '100%' }}>
            {resourcesError && (
              <Alert
                type="error"
                showIcon
                message="Unable to load resource reports"
                description={resourcesError}
                action={<Button size="small" onClick={() => void loadResourceReports()}>Retry</Button>}
              />
            )}
            <Card title="Developer Capacity & Resource Allocation" variant='borderless' style={{ borderRadius: 12 }}>
              <Table<ResourceReportItem>
                rowKey="id"
                dataSource={resourcesData?.items ?? []}
                pagination={{ pageSize: 6 }}
                locale={{ emptyText: <Empty description="No data" /> }}
                columns={[
                  { title: 'Developer', dataIndex: 'name', key: 'name' },
                  { title: 'Team', dataIndex: 'team', key: 'team' },
                  {
                    title: 'Capacity (hrs)',
                    dataIndex: 'capacityHours',
                    key: 'capacityHours',
                    render: (v: number | null) => (v === null ? <Text type="secondary">No data</Text> : v),
                  },
                  {
                    title: 'Allocated (hrs)',
                    dataIndex: 'allocatedHours',
                    key: 'allocatedHours',
                    render: (v: number | null) => (v === null ? <Text type="secondary">No data</Text> : v),
                  },
                  {
                    title: 'Status',
                    dataIndex: 'status',
                    key: 'status',
                    render: (s: string, r) =>
                      r.allocationPct === null ? (
                        <Text type="secondary">No data</Text>
                      ) : r.allocationPct > 100 ? (
                        <Tag color="red">{s}</Tag>
                      ) : r.allocationPct < 70 ? (
                        <Tag color="orange">{s}</Tag>
                      ) : (
                        <Tag color="green">{s}</Tag>
                      ),
                  },
                ]}
              />
            </Card>
          </Space>
        </Spin>
      ),
    },
    {
      key: 'it-ops',
      label: 'IT Operations Reports',
      children: (
        <Spin spinning={itOpsLoading}>
          <Space orientation="vertical" size="large" style={{ width: '100%' }}>
            {itOpsError && (
              <Alert
                type="error"
                showIcon
                message="Unable to load IT operations reports"
                description={itOpsError}
                action={<Button size="small" onClick={() => void loadItOpsReports()}>Retry</Button>}
              />
            )}
            <Row gutter={[14, 14]}>
              <Col xs={24} md={8}>
                <Card variant='borderless'>
                  <Space><Bug size={18} color="#dc2626" /><Text strong>Open / In-Review Bugs</Text></Space>
                  <Title level={3} style={{ margin: '8px 0 0' }}>No data</Title>
                </Card>
              </Col>
              <Col xs={24} md={8}>
                <Card variant='borderless'>
                  <Space><Code2 size={18} color="#2f5bea" /><Text strong>Bug Resolution Rate</Text></Space>
                  <Title level={3} style={{ margin: '8px 0 0' }}>No data</Title>
                </Card>
              </Col>
              <Col xs={24} md={8}>
                <Card variant='borderless'>
                  <Space><Layers size={18} color="#16a34a" /><Text strong>Tech Stacks Active</Text></Space>
                  <Title level={3} style={{ margin: '8px 0 0' }}>
                    {itOpsData?.summary.activeTechStacksCount ?? 0}
                  </Title>
                </Card>
              </Col>
            </Row>
            <Card title="Bug & Issue Tracking Summary" variant='borderless' style={{ borderRadius: 12 }}>
              <Table
                rowKey="id"
                dataSource={itOpsData?.bugs ?? []}
                pagination={{ pageSize: 6 }}
                locale={{ emptyText: <Empty description="No data" /> }}
                columns={[
                  { title: 'Bug ID', dataIndex: 'id', key: 'id' },
                  { title: 'Issue', dataIndex: 'title', key: 'title' },
                  { title: 'Project', dataIndex: 'projectName', key: 'projectName' },
                  { title: 'Severity', dataIndex: 'severity', key: 'severity' },
                  { title: 'Status', dataIndex: 'status', key: 'status' },
                  { title: 'Reported', dataIndex: 'reportedDate', key: 'reportedDate' },
                ]}
              />
            </Card>
          </Space>
        </Spin>
      ),
    },
    {
      key: 'custom',
      label: 'Custom Reports',
      children: (
        <Spin spinning={customLoading}>
          <Card title="Custom Report Builder" variant='borderless' style={{ borderRadius: 12 }}>
            {customError && (
              <Alert
                type="error"
                showIcon
                style={{ marginBottom: 16 }}
                message="Unable to load custom report"
                description={customError}
                action={<Button size="small" onClick={() => void loadCustomReports()}>Retry</Button>}
              />
            )}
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
              {canExport && (
                <>
                  <Button
                    icon={<FileSpreadsheet size={15} />}
                    onClick={() => void handleExportActiveTabCsv()}
                  >
                    Export Excel / CSV
                  </Button>
                  <Button icon={<FileText size={15} />} onClick={() => window.print()}>
                    Export PDF
                  </Button>
                </>
              )}
            </Space>
            <Table
              rowKey="ID"
              dataSource={customRows}
              pagination={{ pageSize: 8 }}
              locale={{ emptyText: <Empty description="No data" /> }}
              columns={
                customRows.length
                  ? Object.keys(customRows[0]).map((key) => ({
                      title: key,
                      dataIndex: key,
                      key,
                    }))
                  : []
              }
            />
          </Card>
        </Spin>
      ),
    },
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
        {canExport && (
          <Space wrap className="reports-hero__actions">
            <Button
              icon={<Download size={15} />}
              loading={exportingCsv}
              onClick={() => void handleExportActiveTabCsv()}
            >
              Export CSV
            </Button>
            <Button type="primary" icon={<Printer size={15} />} onClick={() => window.print()}>
              Export PDF
            </Button>
          </Space>
        )}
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
            options={[{ value: 'all', label: 'All Projects' }, ...filterOptions.projects.map((p) => ({ value: p.id, label: p.name }))]}
          />
          <Select
            value={clientFilter}
            onChange={setClientFilter}
            style={{ width: 190 }}
            options={[{ value: 'all', label: 'All Clients' }, ...filterOptions.clients.map((c) => ({ value: c.id, label: c.name }))]}
          />
          <Select
            value={teamFilter}
            onChange={setTeamFilter}
            style={{ width: 180 }}
            options={[{ value: 'all', label: 'All Teams' }, ...filterOptions.teams.map((t) => ({ value: t.id, label: t.name }))]}
          />
          <Select
            value={developerFilter}
            onChange={setDeveloperFilter}
            style={{ width: 180 }}
            options={[{ value: 'all', label: 'All Developers' }, ...filterOptions.developers.map((d) => ({ value: d.id, label: d.name }))]}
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
        items={tabItems}
      />
    </div>
  );
};

export default ReportsAnalyticsPage;
