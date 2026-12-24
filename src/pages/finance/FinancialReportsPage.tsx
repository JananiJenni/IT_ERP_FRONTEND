import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Divider,
  Empty,
  Input,
  Modal,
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
  BarChart3,
  Download,
  Eye,
  FileText,
  Printer,
  Search,
  TrendingUp,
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
import {
  financialReportsService,
  type FinancialReportsResponse,
  type ReportPeriod,
  type ReportTxType,
} from '../../services/financialReportsService';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const BORDER_COLOR = '#E2E8F0';
const CHART_COLORS = ['#1D4ED8', '#059669', '#D97706', '#7C3AED', '#0284C7', '#DC2626'];

const formatINR = (val: number) => `₹${Math.round(val).toLocaleString('en-IN')}`;

const formatAxisINR = (val: number): string => {
  const abs = Math.abs(val);
  if (abs >= 1e7) return `₹${(val / 1e7).toFixed(1).replace(/\.0$/, '')} Cr`;
  if (abs >= 1e5) return `₹${(val / 1e5).toFixed(1).replace(/\.0$/, '')} L`;
  if (abs >= 1e3) return `₹${(val / 1e3).toFixed(0)} K`;
  return `₹${Math.round(val)}`;
};

const EMPTY_REPORT: FinancialReportsResponse = {
  periodBounds: {
    start: dayjs().format('YYYY-MM-DD'),
    end: dayjs().format('YYYY-MM-DD'),
    today: dayjs().format('YYYY-MM-DD'),
  },
  metrics: {
    recognizedRevenue: 0,
    amountCollected: 0,
    accountsReceivable: 0,
    totalExpenses: 0,
    cashOutflows: 0,
    netCashFlow: 0,
    netProfit: 0,
    profitMargin: 0,
    paymentsCount: 0,
    invoicesCount: 0,
  },
  gstSummary: { taxableValue: 0, outputTax: 0 },
  monthlyTrend: [],
  clientRevenue: [],
  projectRevenue: [],
  billingTypeData: [],
  receivablesRows: [],
  agingSummary: { current: 0, d30: 0, d60: 0, d90: 0, d90plus: 0, noDueDate: 0 },
  expenseRows: [],
  filters: { clients: [], projects: [] },
};

export const FinancialReportsPage: React.FC = () => {
  const { message } = App.useApp();

  const [report, setReport] = useState<FinancialReportsResponse>(EMPTY_REPORT);
  const [loading, setLoading] = useState(false);

  const [period, setPeriod] = useState<ReportPeriod>('fy');
  const [customRange, setCustomRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [clientFilter, setClientFilter] = useState<string>('ALL');
  const [projectFilter, setProjectFilter] = useState<string>('ALL');
  const [txTypeFilter, setTxTypeFilter] = useState<ReportTxType>('ALL');
  const [reportSearch, setReportSearch] = useState('');
  const [activeReportModal, setActiveReportModal] = useState<{
    key: string;
    title: string;
    category: string;
    hasSource: boolean;
  } | null>(null);

  const buildQuery = useCallback(() => {
    return {
      period,
      ...(period === 'custom' && customRange?.[0] && customRange?.[1]
        ? {
            fromDate: customRange[0].format('YYYY-MM-DD'),
            toDate: customRange[1].format('YYYY-MM-DD'),
          }
        : {}),
      clientId: clientFilter !== 'ALL' ? clientFilter : undefined,
      projectId: projectFilter !== 'ALL' ? projectFilter : undefined,
      txType: txTypeFilter,
    };
  }, [period, customRange, clientFilter, projectFilter, txTypeFilter]);

  const loadReport = useCallback(async () => {
    if (period === 'custom' && (!customRange?.[0] || !customRange?.[1])) {
      return;
    }
    setLoading(true);
    try {
      const data = await financialReportsService.getReport(buildQuery());
      setReport(data);
    } catch (err: any) {
      message.error(
        err?.response?.data?.message || 'Failed to load financial reports',
      );
    } finally {
      setLoading(false);
    }
  }, [period, customRange, buildQuery, message]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const { metrics, gstSummary, monthlyTrend, clientRevenue, projectRevenue, billingTypeData, receivablesRows, agingSummary, expenseRows, filters, periodBounds } = report;

  const reportDirectory = useMemo(() => {
    const list = [
      { key: 'revenue', title: 'Revenue Summary', category: 'Revenue', records: metrics.invoicesCount, hasSource: true },
      { key: 'expense', title: 'Expense Summary', category: 'Expenses', records: expenseRows.length, hasSource: true },
      { key: 'pnl', title: 'Profit & Loss Statement', category: 'Profitability', records: metrics.invoicesCount + expenseRows.length, hasSource: true },
      { key: 'receivables', title: 'Accounts Receivable', category: 'Receivables', records: receivablesRows.length, hasSource: true },
      { key: 'payables', title: 'Accounts Payable', category: 'Payables', records: 0, hasSource: false },
      { key: 'cashflow', title: 'Cash Flow Statement', category: 'Cash Flow', records: metrics.paymentsCount, hasSource: true },
      { key: 'payroll', title: 'Payroll Cost Report', category: 'Payroll', records: 0, hasSource: false },
      { key: 'asset', title: 'Asset Valuation Report', category: 'Assets', records: 0, hasSource: false },
      { key: 'gst', title: 'GST Summary', category: 'Taxation', records: metrics.invoicesCount, hasSource: true },
      { key: 'client', title: 'Client-Wise Financial Report', category: 'Clients', records: clientRevenue.length, hasSource: true },
      { key: 'project', title: 'Project-Wise Financial Report', category: 'Projects', records: projectRevenue.length, hasSource: true },
    ];
    const q = reportSearch.trim().toLowerCase();
    return q
      ? list.filter(
          (r) =>
            r.title.toLowerCase().includes(q) ||
            r.category.toLowerCase().includes(q),
        )
      : list;
  }, [
    metrics.invoicesCount,
    metrics.paymentsCount,
    expenseRows.length,
    receivablesRows.length,
    clientRevenue.length,
    projectRevenue.length,
    reportSearch,
  ]);

  const handleExportCsv = async (title: string) => {
    try {
      const blob = await financialReportsService.exportCsv(buildQuery());
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title.toLowerCase().replace(/\s+/g, '-')}-${dayjs().format('YYYY-MM-DD')}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      message.success(`Exported ${title} CSV`);
    } catch {
      message.error('Failed to export financial report CSV');
    }
  };

  const handlePrintReport = () => {
    window.print();
  };

  const summaryCards = [
    {
      title: 'Total Revenue',
      value: formatINR(metrics.recognizedRevenue),
      sub: 'Invoice subtotal (excl. GST)',
      bg: '#E5DBFF',
      border: '#D0BFFF',
      color: '#1E1B4B',
      iconBg: 'rgba(255,255,255,0.75)',
      icon: <TrendingUp size={16} color="#5B21B6" />,
    },
    {
      title: 'Net Profit (excluding payroll)',
      value: formatINR(metrics.netProfit),
      sub: `Margin: ${metrics.profitMargin.toFixed(1)}%`,
      bg: '#B7F0CC',
      border: '#86EFAC',
      color: '#064E3B',
      iconBg: 'rgba(255,255,255,0.75)',
      icon: <BarChart3 size={16} color="#047857" />,
    },
    {
      title: 'Accounts Receivable',
      value: formatINR(metrics.accountsReceivable),
      sub: 'All unpaid balances as of today',
      bg: '#FFE4E6',
      border: '#FECDD3',
      color: '#4C0519',
      iconBg: 'rgba(255,255,255,0.75)',
      icon: <FileText size={16} color="#BE123C" />,
    },
    {
      title: 'Amount Collected',
      value: formatINR(metrics.amountCollected),
      sub: `${metrics.paymentsCount} recorded payments (incl. GST)`,
      bg: '#C7DCFF',
      border: '#93C5FD',
      color: '#0F172A',
      iconBg: 'rgba(255,255,255,0.75)',
      icon: <Wallet size={16} color="#1D4ED8" />,
    },
  ];

  return (
    <div style={{ padding: '24px', background: '#F8FAFC', minHeight: '100vh' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 20,
        }}
      >
        <div>
          <Title level={3} style={{ margin: 0, color: '#0F295C', fontWeight: 700 }}>
            Financial Reports & Analytics
          </Title>
          <Text type="secondary">
            Period: {dayjs(periodBounds.start).format('DD MMM YYYY')} –{' '}
            {dayjs(periodBounds.end).format('DD MMM YYYY')} • Asia/Kolkata
          </Text>
        </div>
        <Space>
          <Button icon={<Printer size={15} />} onClick={handlePrintReport}>
            Print
          </Button>
          <Button
            type="primary"
            icon={<Download size={15} />}
            onClick={() => handleExportCsv('Financial-Summary')}
          >
            Export CSV
          </Button>
        </Space>
      </div>

      {/* 4 Pastel Summary Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        {summaryCards.map((c) => (
          <Col xs={24} sm={12} lg={6} key={c.title}>
            <Card
              variant="borderless"
              style={{
                borderRadius: 16,
                background: c.bg,
                border: `1px solid ${c.border}`,
                height: '100%',
                overflow: 'hidden',
                boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)',
              }}
              styles={{
                body: {
                  padding: '18px 20px',
                  background: c.bg,
                  borderRadius: 16,
                  height: '100%',
                },
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <span
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    background: c.iconBg,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {c.icon}
                </span>
                <Text style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
                  {c.title}
                </Text>
              </div>
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  color: c.color,
                  letterSpacing: '-0.02em',
                }}
              >
                {c.value}
              </div>
              <Text
                style={{
                  fontSize: 11.5,
                  color: '#475569',
                  marginTop: 4,
                  display: 'block',
                }}
              >
                {c.sub}
              </Text>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Filters */}
      <Card
        variant="borderless"
        style={{
          borderRadius: 16,
          border: `1px solid ${BORDER_COLOR}`,
          marginBottom: 16,
          boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)',
        }}
      >
        <Space wrap size={12}>
          <Select
            value={period}
            onChange={(v) => setPeriod(v)}
            style={{ width: 190 }}
            options={[
              { value: 'today', label: 'Today' },
              { value: 'week', label: 'This Week' },
              { value: 'month', label: 'This Month' },
              { value: 'last_month', label: 'Last Month' },
              { value: 'quarter', label: 'This Quarter' },
              { value: 'last_quarter', label: 'Last Quarter' },
              { value: 'fy', label: 'This Financial Year' },
              { value: 'prev_fy', label: 'Previous Financial Year' },
              { value: 'custom', label: 'Custom Date Range' },
            ]}
          />
          {period === 'custom' && (
            <RangePicker value={customRange} onChange={(vals) => setCustomRange(vals)} />
          )}
          <Select
            value={clientFilter}
            onChange={(v) => {
              setClientFilter(v);
              setProjectFilter('ALL');
            }}
            style={{ width: 200 }}
            options={[
              { value: 'ALL', label: 'All Clients' },
              ...filters.clients.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
          <Select
            value={projectFilter}
            onChange={setProjectFilter}
            style={{ width: 200 }}
            options={[
              { value: 'ALL', label: 'All Projects' },
              ...filters.projects
                .filter((p) => clientFilter === 'ALL' || p.clientId === clientFilter)
                .map((p) => ({ value: p.id, label: p.name })),
            ]}
          />
          <Select
            value={txTypeFilter}
            onChange={setTxTypeFilter}
            style={{ width: 170 }}
            options={[
              { value: 'ALL', label: 'All Transactions' },
              { value: 'Revenue', label: 'Revenue' },
              { value: 'Collections', label: 'Collections' },
              { value: 'Expenses', label: 'Expenses' },
            ]}
          />
        </Space>
      </Card>

      {/* Tabbed Financial Reports */}
      <Spin spinning={loading}>
        <Card
          variant="borderless"
          style={{ borderRadius: 12, border: `1px solid ${BORDER_COLOR}` }}
        >
          <Tabs
            defaultActiveKey="revenue"
            items={[
              {
                key: 'revenue',
                label: 'Revenue Analysis',
                children: (
                  <div>
                    <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                      <Col xs={24} lg={12}>
                        <Card
                          title="Monthly Revenue vs Collections"
                          size="small"
                          style={{ borderRadius: 10 }}
                        >
                          {monthlyTrend.length ? (
                            <ResponsiveContainer width="100%" height={260}>
                              <LineChart
                                data={monthlyTrend}
                                margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
                              >
                                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                                <XAxis dataKey="month" />
                                <YAxis width={72} tickFormatter={formatAxisINR} />
                                <RechartsTooltip
                                  formatter={(v: any) => formatINR(Number(v))}
                                />
                                <Legend />
                                <Line
                                  type="monotone"
                                  dataKey="revenue"
                                  name="Revenue (excl. GST)"
                                  stroke="#1D4ED8"
                                  strokeWidth={2.5}
                                />
                                <Line
                                  type="monotone"
                                  dataKey="collected"
                                  name="Collections (incl. GST)"
                                  stroke="#059669"
                                  strokeWidth={2.5}
                                />
                              </LineChart>
                            </ResponsiveContainer>
                          ) : (
                            <Empty description="No revenue or collection data for selected period" />
                          )}
                        </Card>
                      </Col>
                      <Col xs={24} lg={12}>
                        <Card
                          title="Client-Wise Revenue (excl. GST)"
                          size="small"
                          style={{ borderRadius: 10 }}
                        >
                          {clientRevenue.length ? (
                            <ResponsiveContainer width="100%" height={260}>
                              <BarChart
                                data={clientRevenue}
                                margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
                              >
                                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                                <XAxis dataKey="name" />
                                <YAxis width={72} tickFormatter={formatAxisINR} />
                                <RechartsTooltip
                                  formatter={(v: any) => formatINR(Number(v))}
                                />
                                <Bar
                                  dataKey="value"
                                  name="Revenue (excl. GST)"
                                  fill="#1D4ED8"
                                  radius={[6, 6, 0, 0]}
                                />
                              </BarChart>
                            </ResponsiveContainer>
                          ) : (
                            <Empty description="No client revenue data" />
                          )}
                        </Card>
                      </Col>
                    </Row>
                    <Row gutter={[16, 16]}>
                      <Col xs={24} lg={12}>
                        <Card
                          title="Project-Wise Revenue (excl. GST)"
                          size="small"
                          style={{ borderRadius: 10 }}
                        >
                          {projectRevenue.length ? (
                            <ResponsiveContainer width="100%" height={260}>
                              <BarChart
                                data={projectRevenue}
                                margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
                              >
                                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                                <XAxis dataKey="name" />
                                <YAxis width={72} tickFormatter={formatAxisINR} />
                                <RechartsTooltip
                                  formatter={(v: any) => formatINR(Number(v))}
                                />
                                <Bar
                                  dataKey="value"
                                  name="Revenue (excl. GST)"
                                  fill="#0284C7"
                                  radius={[6, 6, 0, 0]}
                                />
                              </BarChart>
                            </ResponsiveContainer>
                          ) : (
                            <Empty description="No project revenue data" />
                          )}
                        </Card>
                      </Col>
                      <Col xs={24} lg={12}>
                        <Card
                          title="Revenue by Billing Type"
                          size="small"
                          style={{ borderRadius: 10 }}
                        >
                          {billingTypeData.length ? (
                            <ResponsiveContainer width="100%" height={260}>
                              <PieChart>
                                <Pie
                                  data={billingTypeData}
                                  dataKey="value"
                                  nameKey="name"
                                  innerRadius={55}
                                  outerRadius={90}
                                  paddingAngle={3}
                                >
                                  {billingTypeData.map((_, i) => (
                                    <Cell
                                      key={i}
                                      fill={CHART_COLORS[i % CHART_COLORS.length]}
                                    />
                                  ))}
                                </Pie>
                                <RechartsTooltip
                                  formatter={(v: any) => formatINR(Number(v))}
                                />
                                <Legend />
                              </PieChart>
                            </ResponsiveContainer>
                          ) : (
                            <Empty description="No billing type breakdown available" />
                          )}
                        </Card>
                      </Col>
                    </Row>
                  </div>
                ),
              },
              {
                key: 'pnl',
                label: 'Profit & Loss',
                children: (
                  <Row gutter={[16, 16]}>
                    <Col xs={24} lg={12}>
                      <Card title="Income" size="small" style={{ borderRadius: 10 }}>
                        <Space direction="vertical" style={{ width: '100%' }} size={10}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Text>Invoice Revenue (excl. GST)</Text>
                            <Text strong>{formatINR(metrics.recognizedRevenue)}</Text>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Text type="secondary">IT Service & Recurring Revenue (No separate data source)</Text>
                            <Text type="secondary">—</Text>
                          </div>
                          <Divider style={{ margin: '8px 0' }} />
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Text strong>Total Income</Text>
                            <Text strong style={{ color: '#1D4ED8', fontSize: 16 }}>
                              {formatINR(metrics.recognizedRevenue)}
                            </Text>
                          </div>
                        </Space>
                      </Card>
                    </Col>
                    <Col xs={24} lg={12}>
                      <Card
                        title="Expenses & Net Profit (excluding payroll)"
                        size="small"
                        style={{ borderRadius: 10 }}
                      >
                        <Space direction="vertical" style={{ width: '100%' }} size={10}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Text>Approved & Reimbursed Expense Claims</Text>
                            <Text strong>{formatINR(metrics.totalExpenses)}</Text>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Text type="secondary">Payroll Cost (No data source)</Text>
                            <Text type="secondary">—</Text>
                          </div>
                          <Divider style={{ margin: '8px 0' }} />
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Text strong>Net Profit (excluding payroll)</Text>
                            <Text
                              strong
                              style={{
                                color: metrics.netProfit >= 0 ? '#059669' : '#DC2626',
                                fontSize: 16,
                              }}
                            >
                              {formatINR(metrics.netProfit)} ({metrics.profitMargin.toFixed(1)}%)
                            </Text>
                          </div>
                        </Space>
                      </Card>
                    </Col>
                  </Row>
                ),
              },
              {
                key: 'receivables',
                label: 'Accounts Receivable',
                children: (
                  <div>
                    <Text
                      type="secondary"
                      style={{ display: 'block', marginBottom: 12, fontSize: 12.5 }}
                    >
                      Showing all unpaid balances as of today (client and project filters apply; period filter does not).
                    </Text>
                    <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
                      {[
                        { label: 'Current (Not Due)', val: agingSummary.current, color: '#059669' },
                        { label: '0–30 Days Overdue', val: agingSummary.d30, color: '#D97706' },
                        { label: '31–60 Days Overdue', val: agingSummary.d60, color: '#EA580C' },
                        { label: '61–90 Days Overdue', val: agingSummary.d90, color: '#DC2626' },
                        { label: 'Above 90 Days', val: agingSummary.d90plus, color: '#991B1B' },
                      ].map((b) => (
                        <Col xs={24} sm={12} md={8} lg={4} key={b.label}>
                          <Card size="small" style={{ borderRadius: 10 }}>
                            <Text type="secondary" style={{ fontSize: 12 }}>
                              {b.label}
                            </Text>
                            <div
                              style={{
                                fontSize: 17,
                                fontWeight: 700,
                                color: b.color,
                                marginTop: 4,
                              }}
                            >
                              {formatINR(b.val)}
                            </div>
                          </Card>
                        </Col>
                      ))}
                    </Row>
                    {receivablesRows.length ? (
                      <Table
                        className="deep-purple-table"
                        rowKey="id"
                        dataSource={receivablesRows}
                        pagination={{ pageSize: 8 }}
                        scroll={{ x: 'max-content' }}
                        columns={[
                          { title: 'Invoice No', dataIndex: 'invoiceNumber', key: 'invoiceNumber' },
                          {
                            title: 'Client Name',
                            dataIndex: 'clientName',
                            key: 'clientName',
                            render: (v) => <strong>{v}</strong>,
                          },
                          { title: 'Project Name', dataIndex: 'projectName', key: 'projectName' },
                          { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate', render: (v) => v || '—' },
                          {
                            title: 'Invoice Amount',
                            dataIndex: 'invoiceAmount',
                            key: 'invoiceAmount',
                            render: (v) => formatINR(v),
                          },
                          {
                            title: 'Paid Amount',
                            dataIndex: 'paidAmount',
                            key: 'paidAmount',
                            render: (v) => <Text style={{ color: '#059669' }}>{formatINR(v)}</Text>,
                          },
                          {
                            title: 'Outstanding',
                            dataIndex: 'outstandingBalance',
                            key: 'outstandingBalance',
                            render: (v) => (
                              <Text strong style={{ color: v > 0 ? '#DC2626' : '#059669' }}>
                                {formatINR(v)}
                              </Text>
                            ),
                          },
                          { title: 'Days Overdue', dataIndex: 'daysOverdue', key: 'daysOverdue' },
                          {
                            title: 'Status',
                            dataIndex: 'paymentStatus',
                            key: 'paymentStatus',
                            render: (s) => (
                              <Tag color={s === 'Paid' ? 'green' : s === 'Overdue' ? 'red' : 'orange'}>
                                {s}
                              </Tag>
                            ),
                          },
                        ]}
                      />
                    ) : (
                      <Empty description="No receivables data found" />
                    )}
                  </div>
                ),
              },
              {
                key: 'cashflow',
                label: 'Cash Flow',
                children: (
                  <div>
                    <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                      <Col xs={24} sm={8}>
                        <Card size="small" style={{ borderRadius: 10 }}>
                          <Text type="secondary">Cash Inflows (Collections incl. GST)</Text>
                          <div style={{ fontSize: 20, fontWeight: 700, color: '#059669', marginTop: 4 }}>
                            {formatINR(metrics.amountCollected)}
                          </div>
                        </Card>
                      </Col>
                      <Col xs={24} sm={8}>
                        <Card size="small" style={{ borderRadius: 10 }}>
                          <Text type="secondary">Cash Outflows (Reimbursed Claims)</Text>
                          <div style={{ fontSize: 20, fontWeight: 700, color: '#DC2626', marginTop: 4 }}>
                            {formatINR(metrics.cashOutflows)}
                          </div>
                        </Card>
                      </Col>
                      <Col xs={24} sm={8}>
                        <Card size="small" style={{ borderRadius: 10 }}>
                          <Text type="secondary">Net Cash Flow</Text>
                          <div style={{ fontSize: 20, fontWeight: 700, color: '#1D4ED8', marginTop: 4 }}>
                            {formatINR(metrics.netCashFlow)}
                          </div>
                        </Card>
                      </Col>
                    </Row>
                    {monthlyTrend.length ? (
                      <ResponsiveContainer width="100%" height={260}>
                        <BarChart
                          data={monthlyTrend}
                          margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="month" />
                          <YAxis width={72} tickFormatter={formatAxisINR} />
                          <RechartsTooltip formatter={(v: any) => formatINR(Number(v))} />
                          <Legend />
                          <Bar dataKey="collected" name="Collections (incl. GST)" fill="#059669" radius={[6, 6, 0, 0]} />
                          <Bar dataKey="expenses" name="Cash Outflow" fill="#DC2626" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <Empty description="No cash flow transactions for selected period" />
                    )}
                  </div>
                ),
              },
              {
                key: 'gst',
                label: 'GST & Tax Summary',
                children: (
                  <div>
                    <Row gutter={[16, 16]} style={{ marginBottom: 12 }}>
                      <Col xs={24} sm={12} lg={6}>
                        <Card size="small" style={{ borderRadius: 10 }}>
                          <Text type="secondary">Taxable Value (Subtotal)</Text>
                          <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>
                            {formatINR(gstSummary.taxableValue)}
                          </div>
                        </Card>
                      </Col>
                      <Col xs={24} sm={12} lg={6}>
                        <Card size="small" style={{ borderRadius: 10 }}>
                          <Text type="secondary">Output Tax / GST (From Invoices)</Text>
                          <div style={{ fontSize: 18, fontWeight: 700, color: '#1D4ED8', marginTop: 4 }}>
                            {formatINR(gstSummary.outputTax)}
                          </div>
                        </Card>
                      </Col>
                      <Col xs={24} sm={12} lg={6}>
                        <Card size="small" style={{ borderRadius: 10 }}>
                          <Text type="secondary">CGST / SGST / IGST Split</Text>
                          <div style={{ fontSize: 14, fontWeight: 600, color: '#64748B', marginTop: 8 }}>
                            No data source
                          </div>
                        </Card>
                      </Col>
                      <Col xs={24} sm={12} lg={6}>
                        <Card size="small" style={{ borderRadius: 10 }}>
                          <Text type="secondary">Input GST Credit</Text>
                          <div style={{ fontSize: 14, fontWeight: 600, color: '#64748B', marginTop: 8 }}>
                            No data source
                          </div>
                        </Card>
                      </Col>
                    </Row>
                  </div>
                ),
              },
              {
                key: 'expenses-payables-payroll',
                label: 'Expenses, Payables & Payroll',
                children: (
                  <div>
                    {expenseRows.length ? (
                      <Table
                        className="deep-purple-table"
                        rowKey="id"
                        dataSource={expenseRows}
                        pagination={{ pageSize: 8 }}
                        columns={[
                          { title: 'Claim ID', dataIndex: 'claimId', key: 'claimId' },
                          { title: 'Employee', dataIndex: 'empName', key: 'empName' },
                          { title: 'Category', dataIndex: 'category', key: 'category' },
                          { title: 'Date', dataIndex: 'date', key: 'date' },
                          {
                            title: 'Amount',
                            dataIndex: 'amount',
                            key: 'amount',
                            render: (v) => formatINR(v),
                          },
                          {
                            title: 'Status',
                            dataIndex: 'status',
                            key: 'status',
                            render: (s) => (
                              <Tag color={s === 'Reimbursed' ? 'green' : 'purple'}>{s}</Tag>
                            ),
                          },
                        ]}
                      />
                    ) : (
                      <Empty description="No approved or reimbursed expense claims for selected period. Accounts Payable, Payroll, and Asset Valuation have no backend data source yet." />
                    )}
                  </div>
                ),
              },
              {
                key: 'directory',
                label: 'All Reports',
                children: (
                  <div>
                    <Input
                      placeholder="Search report name or category..."
                      prefix={<Search size={14} color="#94A3B8" />}
                      value={reportSearch}
                      onChange={(e) => setReportSearch(e.target.value)}
                      style={{ width: 280, marginBottom: 14, borderRadius: 8 }}
                    />
                    <Table
                      className="deep-purple-table"
                      rowKey="key"
                      dataSource={reportDirectory}
                      pagination={false}
                      columns={[
                        {
                          title: 'Report Name',
                          dataIndex: 'title',
                          key: 'title',
                          render: (v) => <strong>{v}</strong>,
                        },
                        {
                          title: 'Category',
                          dataIndex: 'category',
                          key: 'category',
                          render: (c) => <Tag color="blue">{c}</Tag>,
                        },
                        {
                          title: 'Records',
                          dataIndex: 'records',
                          key: 'records',
                          render: (n: number, r) =>
                            r.hasSource ? n : <Text type="secondary">No data source</Text>,
                        },
                        {
                          title: 'Actions',
                          key: 'actions',
                          render: (_: any, r) => (
                            <Space>
                              <Button
                                size="small"
                                icon={<Eye size={13} />}
                                onClick={() => setActiveReportModal(r)}
                              >
                                View Report
                              </Button>
                              <Button
                                size="small"
                                icon={<Download size={13} />}
                                disabled={!r.hasSource}
                                onClick={() => handleExportCsv(r.title)}
                              >
                                CSV
                              </Button>
                              <Button
                                size="small"
                                icon={<Printer size={13} />}
                                onClick={handlePrintReport}
                              >
                                Print
                              </Button>
                            </Space>
                          ),
                        },
                      ]}
                    />
                  </div>
                ),
              },
            ]}
          />
        </Card>
      </Spin>

      {/* Report Details Modal */}
      <Modal
        open={!!activeReportModal}
        title={activeReportModal ? `${activeReportModal.title} — Details` : 'Report Details'}
        onCancel={() => setActiveReportModal(null)}
        width={760}
        footer={[
          <Button key="close" onClick={() => setActiveReportModal(null)}>
            Close
          </Button>,
          <Button key="print" icon={<Printer size={14} />} onClick={handlePrintReport}>
            Print Report
          </Button>,
          <Button
            key="csv"
            type="primary"
            icon={<Download size={14} />}
            disabled={!activeReportModal?.hasSource}
            onClick={() => activeReportModal && handleExportCsv(activeReportModal.title)}
          >
            Export CSV
          </Button>,
        ]}
      >
        {activeReportModal && (
          <div>
            <Text type="secondary">
              Period: {dayjs(periodBounds.start).format('DD MMM YYYY')} –{' '}
              {dayjs(periodBounds.end).format('DD MMM YYYY')} • Category:{' '}
              {activeReportModal.category}
            </Text>
            <Divider />
            {activeReportModal.hasSource ? (
              <Row gutter={[12, 12]}>
                <Col span={8}>
                  <Card size="small">
                    <Text type="secondary">Revenue (excl. GST)</Text>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#1D4ED8' }}>
                      {formatINR(metrics.recognizedRevenue)}
                    </div>
                  </Card>
                </Col>
                <Col span={8}>
                  <Card size="small">
                    <Text type="secondary">Collections (incl. GST)</Text>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#059669' }}>
                      {formatINR(metrics.amountCollected)}
                    </div>
                  </Card>
                </Col>
                <Col span={8}>
                  <Card size="small">
                    <Text type="secondary">Accounts Receivable</Text>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#DC2626' }}>
                      {formatINR(metrics.accountsReceivable)}
                    </div>
                  </Card>
                </Col>
              </Row>
            ) : (
              <Empty description="No real database source exists for this report yet." />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default FinancialReportsPage;
