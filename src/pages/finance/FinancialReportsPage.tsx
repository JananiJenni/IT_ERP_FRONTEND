import React, { useMemo, useState } from 'react';
import {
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
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import {
  BarChart3,
  Download,
  Eye,
  FileText,
  Printer,
  Search,
  TrendingDown,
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
import { clientStore, THEME } from '../clients/clientStore';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

type PeriodKey =
  | 'today'
  | 'week'
  | 'month'
  | 'last_month'
  | 'quarter'
  | 'last_quarter'
  | 'fy'
  | 'prev_fy'
  | 'custom';

const CHART_COLORS = ['#1D4ED8', '#059669', '#D97706', '#7C3AED', '#0284C7', '#DC2626'];

const formatINR = (val: number) => `₹${Math.round(val).toLocaleString('en-IN')}`;

export const FinancialReportsPage: React.FC = () => {
  const clients = clientStore.getClients();
  const projects = clientStore.getProjects();
  const payments = clientStore.getPayments();
  const invoices: any[] = (clientStore as any).getInvoices ? (clientStore as any).getInvoices() : [];

  const [period, setPeriod] = useState<PeriodKey>('fy');
  const [customRange, setCustomRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [clientFilter, setClientFilter] = useState<string>('ALL');
  const [projectFilter, setProjectFilter] = useState<string>('ALL');
  const [txTypeFilter, setTxTypeFilter] = useState<string>('ALL');
  const [reportSearch, setReportSearch] = useState('');
  const [activeReportModal, setActiveReportModal] = useState<{
    key: string;
    title: string;
    category: string;
  } | null>(null);

  const dateBounds = useMemo(() => {
    const now = dayjs();
    switch (period) {
      case 'today':
        return { start: now.startOf('day'), end: now.endOf('day') };
      case 'week':
        return { start: now.startOf('week'), end: now.endOf('week') };
      case 'month':
        return { start: now.startOf('month'), end: now.endOf('month') };
      case 'last_month': {
        const lm = now.subtract(1, 'month');
        return { start: lm.startOf('month'), end: lm.endOf('month') };
      }
      case 'quarter': {
        const qStartMonth = Math.floor(now.month() / 3) * 3;
        const start = now.month(qStartMonth).startOf('month');
        return { start, end: start.add(2, 'month').endOf('month') };
      }
      case 'last_quarter': {
        const qStartMonth = Math.floor(now.month() / 3) * 3 - 3;
        const start = now.month(qStartMonth).startOf('month');
        return { start, end: start.add(2, 'month').endOf('month') };
      }
      case 'prev_fy': {
        const fyYear = now.month() >= 3 ? now.year() - 1 : now.year() - 2;
        return { start: dayjs(`${fyYear}-04-01`), end: dayjs(`${fyYear + 1}-03-31`) };
      }
      case 'custom':
        if (customRange && customRange[0] && customRange[1]) {
          return { start: customRange[0].startOf('day'), end: customRange[1].endOf('day') };
        }
        return { start: now.startOf('year'), end: now.endOf('year') };
      case 'fy':
      default: {
        const fyYear = now.month() >= 3 ? now.year() : now.year() - 1;
        return { start: dayjs(`${fyYear}-04-01`), end: dayjs(`${fyYear + 1}-03-31`) };
      }
    }
  }, [period, customRange]);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if ((p as any).status === 'Cancelled') return false;
      if (clientFilter !== 'ALL' && p.clientId !== clientFilter) return false;
      if (projectFilter !== 'ALL' && p.projectId !== projectFilter) return false;
      return true;
    });
  }, [projects, clientFilter, projectFilter]);

  const filteredPayments = useMemo(() => {
    return payments.filter((pay) => {
      if (clientFilter !== 'ALL' && pay.clientId !== clientFilter) return false;
      if (projectFilter !== 'ALL' && pay.projectId !== projectFilter) return false;
      const d = dayjs(pay.paymentDate);
      if (d.isValid() && (d.isBefore(dateBounds.start, 'day') || d.isAfter(dateBounds.end, 'day'))) {
        return false;
      }
      return true;
    });
  }, [payments, clientFilter, projectFilter, dateBounds]);

  // Core Financial Metrics (never conflating invoice value, collection, and recognized revenue)
  const metrics = useMemo(() => {
    const validInvoices = invoices.filter((inv) => inv.status !== 'Draft' && inv.status !== 'Cancelled');
    const invoiceValue =
      validInvoices.length > 0
        ? validInvoices.reduce((s, inv) => s + Number(inv.totalAmount || 0), 0)
        : filteredProjects.reduce((s, p) => s + Number(p.projectValue || 0), 0);

    const recognizedRevenue = filteredProjects.reduce((s, p) => s + Number(p.projectValue || 0), 0);
    const amountCollected = filteredPayments.reduce((s, p) => s + Number(p.amountReceived || 0), 0);
    const accountsReceivable = Math.max(0, invoiceValue - amountCollected);

    // No separate expense/payable backend connected yet — keep 0 instead of inventing totals
    const totalExpenses = 0;
    const pendingPayables = 0;
    const netProfit = recognizedRevenue - totalExpenses;
    const profitMargin = recognizedRevenue > 0 ? (netProfit / recognizedRevenue) * 100 : 0;

    return {
      recognizedRevenue,
      invoiceValue,
      amountCollected,
      accountsReceivable,
      totalExpenses,
      pendingPayables,
      netProfit,
      profitMargin,
    };
  }, [invoices, filteredProjects, filteredPayments]);

  // Charts data
  const monthlyTrendData = useMemo(() => {
    const map = new Map<string, { month: string; revenue: number; collected: number; expenses: number }>();
    filteredPayments.forEach((p) => {
      const m = dayjs(p.paymentDate).isValid() ? dayjs(p.paymentDate).format('MMM YYYY') : 'Current';
      const cur = map.get(m) || { month: m, revenue: 0, collected: 0, expenses: 0 };
      cur.collected += Number(p.amountReceived || 0);
      map.set(m, cur);
    });
    filteredProjects.forEach((p) => {
      const m = dayjs(p.startDate).isValid() ? dayjs(p.startDate).format('MMM YYYY') : 'Current';
      const cur = map.get(m) || { month: m, revenue: 0, collected: 0, expenses: 0 };
      cur.revenue += Number(p.projectValue || 0);
      map.set(m, cur);
    });
    return Array.from(map.values());
  }, [filteredPayments, filteredProjects]);

  const clientRevenueData = useMemo(() => {
    const map = new Map<string, number>();
    filteredProjects.forEach((p) => {
      map.set(p.clientName, (map.get(p.clientName) || 0) + Number(p.projectValue || 0));
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [filteredProjects]);

  const projectRevenueData = useMemo(() => {
    return filteredProjects.map((p) => ({
      name: p.projectName,
      value: Number(p.projectValue || 0),
    }));
  }, [filteredProjects]);

  const billingTypeData = useMemo(() => {
    const fixed = filteredProjects.reduce((s, p) => s + Number(p.projectValue || 0), 0);
    return fixed > 0 ? [{ name: 'Fixed Price Projects', value: fixed }] : [];
  }, [filteredProjects]);

  const receivablesRows = useMemo(() => {
    return filteredProjects.map((p) => {
      const paid = payments
        .filter((pay) => pay.projectId === p.projectId)
        .reduce((s, pay) => s + Number(pay.amountReceived || 0), 0);
      const total = Number(p.projectValue || 0);
      const outstanding = Math.max(0, total - paid);
      const due = dayjs(p.endDate);
      const daysOverdue = due.isValid() && outstanding > 0 ? Math.max(0, dayjs().diff(due, 'day')) : 0;
      const status = outstanding === 0 ? 'Paid' : daysOverdue > 0 ? 'Overdue' : paid > 0 ? 'Partially Paid' : 'Unpaid';
      return {
        key: p.projectId,
        invoiceNumber: p.projectId,
        clientName: p.clientName,
        projectName: p.projectName,
        invoiceDate: p.startDate || '—',
        dueDate: p.endDate || '—',
        invoiceAmount: total,
        paidAmount: paid,
        outstandingBalance: outstanding,
        daysOverdue,
        paymentStatus: status,
      };
    });
  }, [filteredProjects, payments]);

  const agingSummary = useMemo(() => {
    const buckets = { current: 0, d30: 0, d60: 0, d90: 0, d90plus: 0 };
    receivablesRows.forEach((r) => {
      if (r.outstandingBalance <= 0) return;
      if (r.daysOverdue <= 0) buckets.current += r.outstandingBalance;
      else if (r.daysOverdue <= 30) buckets.d30 += r.outstandingBalance;
      else if (r.daysOverdue <= 60) buckets.d60 += r.outstandingBalance;
      else if (r.daysOverdue <= 90) buckets.d90 += r.outstandingBalance;
      else buckets.d90plus += r.outstandingBalance;
    });
    return buckets;
  }, [receivablesRows]);

  const gstSummary = useMemo(() => {
    const taxable = metrics.recognizedRevenue;
    const outputCgst = taxable * 0.09;
    const outputSgst = taxable * 0.09;
    const outputIgst = 0;
    const inputGst = 0;
    const netGst = outputCgst + outputSgst + outputIgst - inputGst;
    return { taxable, outputCgst, outputSgst, outputIgst, inputGst, netGst };
  }, [metrics.recognizedRevenue]);

  const reportDirectory = useMemo(() => {
    const list = [
      { key: 'revenue', title: 'Revenue Summary', category: 'Revenue', records: filteredProjects.length },
      { key: 'expense', title: 'Expense Summary', category: 'Expenses', records: 0 },
      { key: 'pnl', title: 'Profit & Loss Statement', category: 'Profitability', records: filteredProjects.length },
      { key: 'receivables', title: 'Accounts Receivable', category: 'Receivables', records: receivablesRows.length },
      { key: 'payables', title: 'Accounts Payable', category: 'Payables', records: 0 },
      { key: 'cashflow', title: 'Cash Flow Statement', category: 'Cash Flow', records: filteredPayments.length },
      { key: 'payroll', title: 'Payroll Cost Report', category: 'Payroll', records: 0 },
      { key: 'asset', title: 'Asset Valuation Report', category: 'Assets', records: 0 },
      { key: 'gst', title: 'GST Summary', category: 'Taxation', records: filteredProjects.length },
      { key: 'client', title: 'Client-Wise Financial Report', category: 'Clients', records: clientRevenueData.length },
      { key: 'project', title: 'Project-Wise Financial Report', category: 'Projects', records: filteredProjects.length },
    ];
    const q = reportSearch.trim().toLowerCase();
    return q ? list.filter((r) => r.title.toLowerCase().includes(q) || r.category.toLowerCase().includes(q)) : list;
  }, [filteredProjects.length, receivablesRows.length, filteredPayments.length, clientRevenueData.length, reportSearch]);

  const handleExportCsv = (title: string) => {
    const rows = [
      ['Invoice/Project ID', 'Client', 'Project', 'Invoice Amount', 'Paid Amount', 'Outstanding', 'Status'],
      ...receivablesRows.map((r) => [
        r.invoiceNumber,
        r.clientName,
        r.projectName,
        String(r.invoiceAmount),
        String(r.paidAmount),
        String(r.outstandingBalance),
        r.paymentStatus,
      ]),
    ];
    const csv = rows.map((row) => row.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/\s+/g, '-')}-${dayjs().format('YYYY-MM-DD')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    message.success(`Exported ${title} CSV`);
  };

  const handlePrintReport = () => {
    window.print();
  };

  const summaryCards = [
    {
      title: 'Total Revenue',
      value: formatINR(metrics.recognizedRevenue),
      sub: 'Recognized project & invoice revenue',
      bg: '#E5DBFF',
      border: '#D0BFFF',
      color: '#1E1B4B',
      iconBg: 'rgba(255,255,255,0.75)',
      icon: <TrendingUp size={16} color="#5B21B6" />,
    },
    {
      title: 'Net Profit / Loss',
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
      sub: 'Outstanding client balances',
      bg: '#FFE4E6',
      border: '#FECDD3',
      color: '#4C0519',
      iconBg: 'rgba(255,255,255,0.75)',
      icon: <FileText size={16} color="#BE123C" />,
    },
    {
      title: 'Amount Collected',
      value: formatINR(metrics.amountCollected),
      sub: `${filteredPayments.length} recorded payments`,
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <Title level={3} style={{ margin: 0, color: '#0F295C', fontWeight: 700 }}>
            Financial Reports & Analytics
          </Title>
          <Text type="secondary">
            Period: {dateBounds.start.format('DD MMM YYYY')} – {dateBounds.end.format('DD MMM YYYY')} • Generated {dayjs().format('DD MMM YYYY, HH:mm')}
          </Text>
        </div>
        <Space>
          <Button icon={<Printer size={15} />} onClick={handlePrintReport}>
            Print
          </Button>
          <Button type="primary" icon={<Download size={15} />} onClick={() => handleExportCsv('Financial-Summary')}>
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
              styles={{ body: { padding: '18px 20px', background: c.bg, borderRadius: 16, height: '100%' } }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <span style={{ width: 28, height: 28, borderRadius: 8, background: c.iconBg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  {c.icon}
                </span>
                <Text style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>{c.title}</Text>
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: c.color, letterSpacing: '-0.02em' }}>{c.value}</div>
              <Text style={{ fontSize: 11.5, color: '#475569', marginTop: 4, display: 'block' }}>{c.sub}</Text>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Filters (placed right above the Financial Reports table/tabs) */}
      <Card variant="borderless" style={{ borderRadius: 16, border: `1px solid ${THEME.border}`, marginBottom: 16, boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)' }}>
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
            options={[{ value: 'ALL', label: 'All Clients' }, ...clients.map((c) => ({ value: c.clientId, label: c.clientName }))]}
          />
          <Select
            value={projectFilter}
            onChange={setProjectFilter}
            style={{ width: 200 }}
            options={[
              { value: 'ALL', label: 'All Projects' },
              ...projects
                .filter((p) => clientFilter === 'ALL' || p.clientId === clientFilter)
                .map((p) => ({ value: p.projectId, label: p.projectName })),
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
      <Card variant="borderless" style={{ borderRadius: 12, border: `1px solid ${THEME.border}` }}>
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
                      <Card title="Monthly Revenue vs Collections" size="small" style={{ borderRadius: 10 }}>
                        {monthlyTrendData.length ? (
                          <ResponsiveContainer width="100%" height={260}>
                            <LineChart data={monthlyTrendData}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                              <XAxis dataKey="month" />
                              <YAxis />
                              <RechartsTooltip formatter={(v: any) => formatINR(Number(v))} />
                              <Legend />
                              <Line type="monotone" dataKey="revenue" name="Recognized Revenue" stroke="#1D4ED8" strokeWidth={2.5} />
                              <Line type="monotone" dataKey="collected" name="Collected" stroke="#059669" strokeWidth={2.5} />
                            </LineChart>
                          </ResponsiveContainer>
                        ) : (
                          <Empty description="No revenue data for selected period" />
                        )}
                      </Card>
                    </Col>
                    <Col xs={24} lg={12}>
                      <Card title="Client-Wise Revenue" size="small" style={{ borderRadius: 10 }}>
                        {clientRevenueData.length ? (
                          <ResponsiveContainer width="100%" height={260}>
                            <BarChart data={clientRevenueData}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                              <XAxis dataKey="name" />
                              <YAxis />
                              <RechartsTooltip formatter={(v: any) => formatINR(Number(v))} />
                              <Bar dataKey="value" name="Revenue" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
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
                      <Card title="Project-Wise Revenue" size="small" style={{ borderRadius: 10 }}>
                        {projectRevenueData.length ? (
                          <ResponsiveContainer width="100%" height={260}>
                            <BarChart data={projectRevenueData}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                              <XAxis dataKey="name" />
                              <YAxis />
                              <RechartsTooltip formatter={(v: any) => formatINR(Number(v))} />
                              <Bar dataKey="value" name="Project Value" fill="#0284C7" radius={[6, 6, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <Empty description="No project revenue data" />
                        )}
                      </Card>
                    </Col>
                    <Col xs={24} lg={12}>
                      <Card title="Revenue by Billing Type" size="small" style={{ borderRadius: 10 }}>
                        {billingTypeData.length ? (
                          <ResponsiveContainer width="100%" height={260}>
                            <PieChart>
                              <Pie data={billingTypeData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                                {billingTypeData.map((_, i) => (
                                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                                ))}
                              </Pie>
                              <RechartsTooltip formatter={(v: any) => formatINR(Number(v))} />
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
                          <Text>Project Revenue</Text>
                          <Text strong>{formatINR(metrics.recognizedRevenue)}</Text>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Text>IT Service & Recurring Revenue</Text>
                          <Text strong>{formatINR(0)}</Text>
                        </div>
                        <Divider style={{ margin: '8px 0' }} />
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Text strong>Total Income</Text>
                          <Text strong style={{ color: '#1D4ED8', fontSize: 16 }}>{formatINR(metrics.recognizedRevenue)}</Text>
                        </div>
                      </Space>
                    </Card>
                  </Col>
                  <Col xs={24} lg={12}>
                    <Card title="Expenses & Net Profit" size="small" style={{ borderRadius: 10 }}>
                      <Space direction="vertical" style={{ width: '100%' }} size={10}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Text>Approved Business & Payroll Expenses</Text>
                          <Text strong>{formatINR(metrics.totalExpenses)}</Text>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Text>Operating Profit</Text>
                          <Text strong>{formatINR(metrics.netProfit)}</Text>
                        </div>
                        <Divider style={{ margin: '8px 0' }} />
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Text strong>Net Profit / Loss</Text>
                          <Text strong style={{ color: metrics.netProfit >= 0 ? '#059669' : '#DC2626', fontSize: 16 }}>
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
                  <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
                    {[
                      { label: 'Current (Not Due)', val: agingSummary.current, color: '#059669' },
                      { label: '1–30 Days Overdue', val: agingSummary.d30, color: '#D97706' },
                      { label: '31–60 Days Overdue', val: agingSummary.d60, color: '#EA580C' },
                      { label: '61–90 Days Overdue', val: agingSummary.d90, color: '#DC2626' },
                      { label: '90+ Days Overdue', val: agingSummary.d90plus, color: '#991B1B' },
                    ].map((b) => (
                      <Col xs={24} sm={12} md={8} lg={4} key={b.label}>
                        <Card size="small" style={{ borderRadius: 10 }}>
                          <Text type="secondary" style={{ fontSize: 12 }}>{b.label}</Text>
                          <div style={{ fontSize: 17, fontWeight: 700, color: b.color, marginTop: 4 }}>{formatINR(b.val)}</div>
                        </Card>
                      </Col>
                    ))}
                  </Row>
                  <Table
                    className="deep-purple-table"
                    rowKey="key"
                    dataSource={receivablesRows}
                    pagination={{ pageSize: 8 }}
                    scroll={{ x: 'max-content' }}
                    columns={[
                      { title: 'Invoice / Project ID', dataIndex: 'invoiceNumber', key: 'invoiceNumber' },
                      { title: 'Client Name', dataIndex: 'clientName', key: 'clientName', render: (v) => <strong>{v}</strong> },
                      { title: 'Project Name', dataIndex: 'projectName', key: 'projectName' },
                      { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate' },
                      { title: 'Invoice Amount', dataIndex: 'invoiceAmount', key: 'invoiceAmount', render: (v) => formatINR(v) },
                      { title: 'Paid Amount', dataIndex: 'paidAmount', key: 'paidAmount', render: (v) => <Text style={{ color: '#059669' }}>{formatINR(v)}</Text> },
                      { title: 'Outstanding', dataIndex: 'outstandingBalance', key: 'outstandingBalance', render: (v) => <Text strong style={{ color: v > 0 ? '#DC2626' : '#059669' }}>{formatINR(v)}</Text> },
                      { title: 'Days Overdue', dataIndex: 'daysOverdue', key: 'daysOverdue' },
                      {
                        title: 'Status',
                        dataIndex: 'paymentStatus',
                        key: 'paymentStatus',
                        render: (s) => (
                          <Tag color={s === 'Paid' ? 'green' : s === 'Overdue' ? 'red' : 'orange'}>{s}</Tag>
                        ),
                      },
                    ]}
                  />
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
                        <Text type="secondary">Total Cash Inflows (Client Payments)</Text>
                        <div style={{ fontSize: 20, fontWeight: 700, color: '#059669', marginTop: 4 }}>{formatINR(metrics.amountCollected)}</div>
                      </Card>
                    </Col>
                    <Col xs={24} sm={8}>
                      <Card size="small" style={{ borderRadius: 10 }}>
                        <Text type="secondary">Total Cash Outflows</Text>
                        <div style={{ fontSize: 20, fontWeight: 700, color: '#DC2626', marginTop: 4 }}>{formatINR(0)}</div>
                      </Card>
                    </Col>
                    <Col xs={24} sm={8}>
                      <Card size="small" style={{ borderRadius: 10 }}>
                        <Text type="secondary">Net Cash Flow</Text>
                        <div style={{ fontSize: 20, fontWeight: 700, color: '#1D4ED8', marginTop: 4 }}>{formatINR(metrics.amountCollected)}</div>
                      </Card>
                    </Col>
                  </Row>
                  {monthlyTrendData.length ? (
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={monthlyTrendData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <RechartsTooltip formatter={(v: any) => formatINR(Number(v))} />
                        <Legend />
                        <Bar dataKey="collected" name="Cash Inflow" fill="#059669" radius={[6, 6, 0, 0]} />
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
                <Row gutter={[16, 16]}>
                  <Col xs={24} sm={12} lg={6}>
                    <Card size="small" style={{ borderRadius: 10 }}>
                      <Text type="secondary">Taxable Value</Text>
                      <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>{formatINR(gstSummary.taxable)}</div>
                    </Card>
                  </Col>
                  <Col xs={24} sm={12} lg={6}>
                    <Card size="small" style={{ borderRadius: 10 }}>
                      <Text type="secondary">Output CGST (9%)</Text>
                      <div style={{ fontSize: 18, fontWeight: 700, color: '#1D4ED8', marginTop: 4 }}>{formatINR(gstSummary.outputCgst)}</div>
                    </Card>
                  </Col>
                  <Col xs={24} sm={12} lg={6}>
                    <Card size="small" style={{ borderRadius: 10 }}>
                      <Text type="secondary">Output SGST (9%)</Text>
                      <div style={{ fontSize: 18, fontWeight: 700, color: '#1D4ED8', marginTop: 4 }}>{formatINR(gstSummary.outputSgst)}</div>
                    </Card>
                  </Col>
                  <Col xs={24} sm={12} lg={6}>
                    <Card size="small" style={{ borderRadius: 10 }}>
                      <Text type="secondary">Net GST Payable</Text>
                      <div style={{ fontSize: 18, fontWeight: 700, color: '#C2410C', marginTop: 4 }}>{formatINR(gstSummary.netGst)}</div>
                    </Card>
                  </Col>
                </Row>
              ),
            },
            {
              key: 'expenses-payables-payroll',
              label: 'Expenses, Payables & Payroll',
              children: (
                <Empty description="Expense Management, Accounts Payable, Payroll, and Asset Valuation records are not yet connected to this workspace." />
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
                      { title: 'Report Name', dataIndex: 'title', key: 'title', render: (v) => <strong>{v}</strong> },
                      { title: 'Category', dataIndex: 'category', key: 'category', render: (c) => <Tag color="blue">{c}</Tag> },
                      { title: 'Records', dataIndex: 'records', key: 'records' },
                      {
                        title: 'Actions',
                        key: 'actions',
                        render: (_: any, r) => (
                          <Space>
                            <Button size="small" icon={<Eye size={13} />} onClick={() => setActiveReportModal(r)}>
                              View Report
                            </Button>
                            <Button size="small" icon={<Download size={13} />} onClick={() => handleExportCsv(r.title)}>
                              CSV
                            </Button>
                            <Button size="small" icon={<Printer size={13} />} onClick={handlePrintReport}>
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
            onClick={() => activeReportModal && handleExportCsv(activeReportModal.title)}
          >
            Export CSV
          </Button>,
        ]}
      >
        {activeReportModal && (
          <div>
            <Text type="secondary">
              Period: {dateBounds.start.format('DD MMM YYYY')} – {dateBounds.end.format('DD MMM YYYY')} • Category: {activeReportModal.category}
            </Text>
            <Divider />
            <Row gutter={[12, 12]}>
              <Col span={8}>
                <Card size="small">
                  <Text type="secondary">Recognized Revenue</Text>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#1D4ED8' }}>{formatINR(metrics.recognizedRevenue)}</div>
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small">
                  <Text type="secondary">Collected</Text>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#059669' }}>{formatINR(metrics.amountCollected)}</div>
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small">
                  <Text type="secondary">Outstanding</Text>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#DC2626' }}>{formatINR(metrics.accountsReceivable)}</div>
                </Card>
              </Col>
            </Row>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default FinancialReportsPage;
