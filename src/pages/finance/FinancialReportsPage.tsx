import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  Result,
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
import '../reports/ReportsAnalyticsPage.css';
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
import { useAuth } from '../../context/AuthContext';
import { canAccessRoute } from '../../config/navigation';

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
  const { user, allowedModules } = useAuth() as any;
  const canViewReports = canAccessRoute(
    '/app/finance/reports',
    user?.role,
    allowedModules,
    user?.rolePermissions,
  );

  const [report, setReport] = useState<FinancialReportsResponse>(EMPTY_REPORT);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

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

  useEffect(() => {
    setReport(EMPTY_REPORT);
    setLoadError(null);
  }, [user?.id, user?.role]);

  const loadReport = useCallback(async () => {
    if (!canViewReports) {
      setReport(EMPTY_REPORT);
      setLoadError(null);
      return;
    }
    if (period === 'custom' && (!customRange?.[0] || !customRange?.[1])) {
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const data = await financialReportsService.getReport(buildQuery());
      setReport(data);
    } catch (err: any) {
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        'Failed to load financial reports';
      const displayMsg = Array.isArray(errMsg) ? errMsg.join(', ') : errMsg;
      setReport(EMPTY_REPORT);
      setLoadError(displayMsg);
      message.error({
        content: displayMsg,
        key: 'financial-reports-load-error',
      });
    } finally {
      setLoading(false);
    }
  }, [canViewReports, period, customRange, buildQuery, message]);

  useEffect(() => {
    if (!canViewReports) return;
    loadReport();
  }, [canViewReports, loadReport]);

  const { metrics, gstSummary, monthlyTrend, clientRevenue, projectRevenue, billingTypeData, receivablesRows, agingSummary, revenueRows = [], paymentRows = [], expenseRows, payrollRows = [], assetRows = [], filters, periodBounds } = report;

  const activeFilterSummary = useMemo(() => {
    const clientLabel =
      clientFilter === 'ALL'
        ? 'All Clients'
        : filters.clients.find((c) => c.id === clientFilter)?.name || 'Selected Client';
    const projectLabel =
      projectFilter === 'ALL'
        ? 'All Projects'
        : filters.projects.find((p) => p.id === projectFilter)?.name || 'Selected Project';
    const txLabel = txTypeFilter === 'ALL' ? 'All Transactions' : txTypeFilter;
    return `Client: ${clientLabel} • Project: ${projectLabel} • Type: ${txLabel}`;
  }, [clientFilter, projectFilter, txTypeFilter, filters.clients, filters.projects]);

  type ReportColumn = { title: string; dataIndex: string; key: string; isCurrency?: boolean };
  type ReportDataset = {
    columns: ReportColumn[];
    rows: Array<Record<string, any>>;
    totals: Array<{ label: string; value: string; color?: string }>;
  };

  const buildReportDataset = useCallback(
    (key: string): ReportDataset => {
      switch (key) {
        case 'revenue': {
          return {
            columns: [
              { title: 'Invoice #', dataIndex: 'invoiceNumber', key: 'invoiceNumber' },
              { title: 'Client', dataIndex: 'clientName', key: 'clientName' },
              { title: 'Project', dataIndex: 'projectName', key: 'projectName' },
              { title: 'Issue Date', dataIndex: 'issueDate', key: 'issueDate' },
              { title: 'Taxable (INR)', dataIndex: 'subtotal', key: 'subtotal', isCurrency: true },
              { title: 'Tax (INR)', dataIndex: 'taxAmount', key: 'taxAmount', isCurrency: true },
              { title: 'Total (INR)', dataIndex: 'totalAmount', key: 'totalAmount', isCurrency: true },
            ],
            rows: revenueRows,
            totals: [
              { label: 'Invoices', value: String(revenueRows.length), color: '#1D4ED8' },
              { label: 'Revenue (excl. GST)', value: formatINR(metrics.recognizedRevenue), color: '#1D4ED8' },
              { label: 'Total (incl. GST)', value: formatINR(revenueRows.reduce((s, r) => s + r.totalAmount, 0)), color: '#059669' },
            ],
          };
        }
        case 'expense': {
          return {
            columns: [
              { title: 'Claim ID', dataIndex: 'claimId', key: 'claimId' },
              { title: 'Employee', dataIndex: 'empName', key: 'empName' },
              { title: 'Category', dataIndex: 'category', key: 'category' },
              { title: 'Date', dataIndex: 'date', key: 'date' },
              { title: 'Amount (INR)', dataIndex: 'amount', key: 'amount', isCurrency: true },
              { title: 'Status', dataIndex: 'status', key: 'status' },
            ],
            rows: expenseRows,
            totals: [
              { label: 'Claims', value: String(expenseRows.length), color: '#7C3AED' },
              { label: 'Total Expenses', value: formatINR(metrics.totalExpenses), color: '#DC2626' },
            ],
          };
        }
        case 'pnl': {
          const pnlRows = [
            ...revenueRows.map((inv) => ({
              id: `rev-${inv.id}`,
              type: 'Income',
              reference: inv.invoiceNumber,
              party: inv.clientName,
              date: inv.issueDate,
              amount: inv.subtotal,
            })),
            ...expenseRows.map((exp) => ({
              id: `exp-${exp.id}`,
              type: 'Expense',
              reference: exp.claimId,
              party: exp.empName,
              date: exp.date,
              amount: exp.amount,
            })),
          ];
          return {
            columns: [
              { title: 'Type', dataIndex: 'type', key: 'type' },
              { title: 'Reference', dataIndex: 'reference', key: 'reference' },
              { title: 'Party / Employee', dataIndex: 'party', key: 'party' },
              { title: 'Date', dataIndex: 'date', key: 'date' },
              { title: 'Amount (INR)', dataIndex: 'amount', key: 'amount', isCurrency: true },
            ],
            rows: pnlRows,
            totals: [
              { label: 'Total Income', value: formatINR(metrics.recognizedRevenue), color: '#1D4ED8' },
              { label: 'Total Expenses', value: formatINR(metrics.totalExpenses), color: '#DC2626' },
              { label: 'Net Profit', value: formatINR(metrics.netProfit), color: metrics.netProfit >= 0 ? '#059669' : '#DC2626' },
            ],
          };
        }
        case 'receivables': {
          return {
            columns: [
              { title: 'Invoice #', dataIndex: 'invoiceNumber', key: 'invoiceNumber' },
              { title: 'Client', dataIndex: 'clientName', key: 'clientName' },
              { title: 'Project', dataIndex: 'projectName', key: 'projectName' },
              { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate' },
              { title: 'Invoice (INR)', dataIndex: 'invoiceAmount', key: 'invoiceAmount', isCurrency: true },
              { title: 'Paid (INR)', dataIndex: 'paidAmount', key: 'paidAmount', isCurrency: true },
              { title: 'Outstanding (INR)', dataIndex: 'outstandingBalance', key: 'outstandingBalance', isCurrency: true },
              { title: 'Days Overdue', dataIndex: 'daysOverdue', key: 'daysOverdue' },
              { title: 'Ageing', dataIndex: 'ageingBucket', key: 'ageingBucket' },
              { title: 'Status', dataIndex: 'paymentStatus', key: 'paymentStatus' },
            ],
            rows: receivablesRows,
            totals: [
              { label: 'Invoices', value: String(receivablesRows.length), color: '#1D4ED8' },
              { label: 'Total Outstanding', value: formatINR(metrics.accountsReceivable), color: '#DC2626' },
            ],
          };
        }
        case 'cashflow': {
          const cfRows = [
            ...paymentRows.map((p) => ({
              id: `in-${p.id}`,
              type: 'Inflow',
              reference: p.paymentCode,
              party: p.clientName,
              methodOrCategory: p.paymentMethod,
              date: p.date,
              amount: p.amount,
            })),
            ...expenseRows
              .filter((e) => e.status === 'Reimbursed')
              .map((e) => ({
                id: `out-${e.id}`,
                type: 'Outflow',
                reference: e.claimId,
                party: e.empName,
                methodOrCategory: e.category,
                date: e.date,
                amount: e.amount,
              })),
          ];
          return {
            columns: [
              { title: 'Type', dataIndex: 'type', key: 'type' },
              { title: 'Reference', dataIndex: 'reference', key: 'reference' },
              { title: 'Party / Employee', dataIndex: 'party', key: 'party' },
              { title: 'Method / Category', dataIndex: 'methodOrCategory', key: 'methodOrCategory' },
              { title: 'Date', dataIndex: 'date', key: 'date' },
              { title: 'Amount (INR)', dataIndex: 'amount', key: 'amount', isCurrency: true },
            ],
            rows: cfRows,
            totals: [
              { label: 'Cash Inflows', value: formatINR(metrics.amountCollected), color: '#059669' },
              { label: 'Cash Outflows', value: formatINR(metrics.cashOutflows), color: '#DC2626' },
              { label: 'Net Cash Flow', value: formatINR(metrics.netCashFlow), color: metrics.netCashFlow >= 0 ? '#1D4ED8' : '#DC2626' },
            ],
          };
        }
        case 'gst': {
          return {
            columns: [
              { title: 'Invoice #', dataIndex: 'invoiceNumber', key: 'invoiceNumber' },
              { title: 'Client', dataIndex: 'clientName', key: 'clientName' },
              { title: 'Issue Date', dataIndex: 'issueDate', key: 'issueDate' },
              { title: 'Taxable Value (INR)', dataIndex: 'subtotal', key: 'subtotal', isCurrency: true },
              { title: 'Output Tax (INR)', dataIndex: 'taxAmount', key: 'taxAmount', isCurrency: true },
              { title: 'Total (INR)', dataIndex: 'totalAmount', key: 'totalAmount', isCurrency: true },
            ],
            rows: revenueRows,
            totals: [
              { label: 'Taxable Value', value: formatINR(gstSummary.taxableValue), color: '#1D4ED8' },
              { label: 'Output Tax', value: formatINR(gstSummary.outputTax), color: '#D97706' },
            ],
          };
        }
        case 'client': {
          const rows = clientRevenue.map((c, idx) => ({ id: `${idx}-${c.name}`, ...c }));
          return {
            columns: [
              { title: 'Client', dataIndex: 'name', key: 'name' },
              { title: 'Revenue (excl. GST) (INR)', dataIndex: 'value', key: 'value', isCurrency: true },
            ],
            rows,
            totals: [
              { label: 'Clients', value: String(rows.length), color: '#1D4ED8' },
              { label: 'Total Revenue', value: formatINR(rows.reduce((s, r) => s + r.value, 0)), color: '#059669' },
            ],
          };
        }
        case 'project': {
          const rows = projectRevenue.map((p, idx) => ({ id: `${idx}-${p.name}`, ...p }));
          return {
            columns: [
              { title: 'Project', dataIndex: 'name', key: 'name' },
              { title: 'Revenue (excl. GST) (INR)', dataIndex: 'value', key: 'value', isCurrency: true },
            ],
            rows,
            totals: [
              { label: 'Projects', value: String(rows.length), color: '#1D4ED8' },
              { label: 'Total Revenue', value: formatINR(rows.reduce((s, r) => s + r.value, 0)), color: '#059669' },
            ],
          };
        }
        case 'payroll': {
          const totalBasic = payrollRows.reduce((s, r) => s + r.basicSalary, 0);
          const totalAllowances = payrollRows.reduce((s, r) => s + r.allowances, 0);
          const totalDeductions = payrollRows.reduce((s, r) => s + r.deductions, 0);
          const totalNet = payrollRows.reduce((s, r) => s + r.netSalary, 0);
          return {
            columns: [
              { title: 'Employee', dataIndex: 'empName', key: 'empName' },
              { title: 'Month', dataIndex: 'month', key: 'month' },
              { title: 'Basic (INR)', dataIndex: 'basicSalary', key: 'basicSalary', isCurrency: true },
              { title: 'Allowances (INR)', dataIndex: 'allowances', key: 'allowances', isCurrency: true },
              { title: 'Deductions (INR)', dataIndex: 'deductions', key: 'deductions', isCurrency: true },
              { title: 'Net Salary (INR)', dataIndex: 'netSalary', key: 'netSalary', isCurrency: true },
              { title: 'Status', dataIndex: 'status', key: 'status' },
            ],
            rows: payrollRows,
            totals: [
              { label: 'Payslips', value: String(payrollRows.length), color: '#1D4ED8' },
              { label: 'Total Basic', value: formatINR(totalBasic), color: '#1D4ED8' },
              { label: 'Total Allowances', value: formatINR(totalAllowances), color: '#059669' },
              { label: 'Total Deductions', value: formatINR(totalDeductions), color: '#D97706' },
              { label: 'Total Net Salary', value: formatINR(totalNet), color: '#7C3AED' },
            ],
          };
        }
        case 'asset': {
          const totalAssetVal = assetRows.reduce((s, r) => s + r.value, 0);
          return {
            columns: [
              { title: 'Code', dataIndex: 'code', key: 'code' },
              { title: 'Asset / License', dataIndex: 'title', key: 'title' },
              { title: 'Class', dataIndex: 'assetClass', key: 'assetClass' },
              { title: 'Type', dataIndex: 'category', key: 'category' },
              { title: 'Date', dataIndex: 'date', key: 'date' },
              { title: 'Value / Cost (INR)', dataIndex: 'value', key: 'value', isCurrency: true },
              { title: 'Status', dataIndex: 'status', key: 'status' },
            ],
            rows: assetRows,
            totals: [
              { label: 'Active Assets & Licenses', value: String(assetRows.length), color: '#1D4ED8' },
              { label: 'Total Valuation', value: formatINR(totalAssetVal), color: '#059669' },
            ],
          };
        }
        default:
          return { columns: [], rows: [], totals: [] };
      }
    },
    [
      revenueRows,
      paymentRows,
      expenseRows,
      receivablesRows,
      clientRevenue,
      projectRevenue,
      payrollRows,
      assetRows,
      metrics,
      gstSummary,
    ],
  );

  const reportDirectory = useMemo(() => {
    const reimbursedCount = expenseRows.filter((e) => e.status === 'Reimbursed').length;
    const list = [
      { key: 'revenue', title: 'Revenue Summary', category: 'Revenue', records: revenueRows.length, hasSource: true },
      { key: 'expense', title: 'Expense Summary', category: 'Expenses', records: expenseRows.length, hasSource: true },
      { key: 'pnl', title: 'Profit & Loss Statement', category: 'Profitability', records: revenueRows.length + expenseRows.length, hasSource: true },
      { key: 'receivables', title: 'Accounts Receivable', category: 'Receivables', records: receivablesRows.length, hasSource: true },
      { key: 'payables', title: 'Accounts Payable', category: 'Payables', records: 0, hasSource: false },
      { key: 'cashflow', title: 'Cash Flow Statement', category: 'Cash Flow', records: paymentRows.length + reimbursedCount, hasSource: true },
      { key: 'payroll', title: 'Payroll Cost Report', category: 'Payroll', records: payrollRows.length, hasSource: true },
      { key: 'asset', title: 'Asset Valuation Report', category: 'Assets', records: assetRows.length, hasSource: true },
      { key: 'gst', title: 'GST Summary', category: 'Taxation', records: revenueRows.length, hasSource: true },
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
    revenueRows.length,
    paymentRows.length,
    expenseRows,
    receivablesRows.length,
    clientRevenue.length,
    projectRevenue.length,
    payrollRows.length,
    assetRows.length,
    reportSearch,
  ]);

  const handleExportCsv = async (title: string, reportKey?: string) => {
    try {
      let csvText = '';
      if (reportKey) {
        const ds = buildReportDataset(reportKey);
        if (!ds.rows.length) {
          message.warning('No records for the selected filters');
          return;
        }
        const escapeCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const headerLine = ds.columns.map((c) => escapeCell(c.title)).join(',');
        const bodyLines = ds.rows.map((row) =>
          ds.columns
            .map((c) => {
              const raw = row[c.dataIndex];
              return escapeCell(c.isCurrency ? Number(raw ?? 0).toFixed(2) : raw);
            })
            .join(','),
        );
        csvText = '\uFEFF' + [headerLine, ...bodyLines].join('\n');
      } else {
        const blob = await financialReportsService.exportCsv(buildQuery());
        csvText = await blob.text();
        if (!csvText.startsWith('\uFEFF')) csvText = '\uFEFF' + csvText;
      }
      const outBlob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(outBlob);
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

  const handlePrintReport = (reportMeta?: { key: string; title: string; category: string; hasSource: boolean }) => {
    if (!reportMeta) {
      window.print();
      return;
    }
    const ds = buildReportDataset(reportMeta.key);
    const esc = (s: unknown) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const periodText = `${dayjs(periodBounds.start).format('DD MMM YYYY')} – ${dayjs(periodBounds.end).format('DD MMM YYYY')}`;
    const totalsHtml = ds.totals
      .map(
        (t) =>
          `<div class="kpi"><div class="kpi-label">${esc(t.label)}</div><div class="kpi-val">${esc(t.value)}</div></div>`,
      )
      .join('');
    const tableHtml = ds.rows.length
      ? `<table><thead><tr>${ds.columns.map((c) => `<th>${esc(c.title)}</th>`).join('')}</tr></thead><tbody>${ds.rows
          .map(
            (r) =>
              `<tr>${ds.columns
                .map((c) => {
                  const val = r[c.dataIndex];
                  return `<td>${esc(c.isCurrency ? formatINR(Number(val ?? 0)) : val ?? '—')}</td>`;
                })
                .join('')}</tr>`,
          )
          .join('')}</tbody></table>`
      : `<div class="empty">No records for the selected filters</div>`;

    const win = window.open('', '_blank', 'width=960,height=720');
    if (!win) {
      message.error('Please allow pop-ups to print the report');
      return;
    }
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(reportMeta.title)}</title><style>body{font-family:Segoe UI,Arial,sans-serif;padding:24px;color:#0f172a}h1{margin:0 0 6px;font-size:20px;color:#1e1035}.meta{font-size:12px;color:#475569;margin-bottom:14px}.kpis{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px}.kpi{border:1px solid #cbd5e1;border-radius:8px;padding:10px 14px;min-width:150px}.kpi-label{font-size:11px;color:#64748b}.kpi-val{font-size:16px;font-weight:700;margin-top:2px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #e2e8f0;padding:8px 10px;text-align:left}th{background:#f8fafc;font-weight:600}.empty{padding:24px;text-align:center;border:1px dashed #cbd5e1;border-radius:8px;color:#64748b}</style></head><body><h1>${esc(reportMeta.title)}</h1><div class="meta">Period: ${esc(periodText)} • Category: ${esc(reportMeta.category)}<br/>${esc(activeFilterSummary)}</div>${totalsHtml ? `<div class="kpis">${totalsHtml}</div>` : ''}${tableHtml}</body></html>`);
    win.document.close();
    win.focus();
    win.print();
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

  const [searchParams, setSearchParams] = useSearchParams();
  const validReportTabs = new Set([
    'revenue',
    'pnl',
    'receivables',
    'cashflow',
    'gst',
    'expenses-payables-payroll',
    'directory',
  ]);
  const tabParam = searchParams.get('tab') || 'revenue';
  const activeTab = validReportTabs.has(tabParam) ? tabParam : 'revenue';

  if (!canViewReports) {
    return (
      <Result
        status="403"
        title="Access Denied"
        subTitle="You do not have permission to view Financial Reports."
      />
    );
  }

  if (loadError && !loading) {
    return (
      <Result
        status="error"
        title="Failed to load financial reports"
        subTitle={loadError}
        extra={
          <Button type="primary" onClick={loadReport}>
            Retry
          </Button>
        }
      />
    );
  }

  const tabReportMetaMap: Record<
    string,
    { key: string; title: string; category: string; hasSource: boolean }
  > = {
    revenue: { key: 'revenue', title: 'Revenue Analysis', category: 'Revenue', hasSource: true },
    pnl: { key: 'pnl', title: 'Profit & Loss', category: 'Profitability', hasSource: true },
    receivables: { key: 'receivables', title: 'Accounts Receivable', category: 'Receivables', hasSource: true },
    cashflow: { key: 'cashflow', title: 'Cash Flow', category: 'Cash Flow', hasSource: true },
    gst: { key: 'gst', title: 'GST & Tax Summary', category: 'Taxation', hasSource: true },
    'expenses-payables-payroll': { key: 'expense', title: 'Expenses, Payables & Payroll', category: 'Expenses', hasSource: true },
    directory: { key: 'pnl', title: 'Financial Summary', category: 'Summary', hasSource: true },
  };
  const activeTabMeta = tabReportMetaMap[activeTab] ?? tabReportMetaMap.revenue;

  return (
    <div className="reports-module">
      {/* Header */}
      <div className="reports-hero">
        <div>
          <div className="reports-hero__eyebrow">FINANCE / FINANCIAL REPORTS</div>
          <Title level={2} className="reports-hero__title">
            Financial Reports &amp; Analytics
          </Title>
          <div className="reports-hero__subtitle">
            Period: {dayjs(periodBounds.start).format('DD MMM YYYY')} –{' '}
            {dayjs(periodBounds.end).format('DD MMM YYYY')} • Asia/Kolkata
          </div>
        </div>
        <Space wrap className="reports-hero__actions">
          <Button icon={<Printer size={15} />} onClick={() => handlePrintReport(activeTabMeta)}>
            Print
          </Button>
          <Button
            type="primary"
            icon={<Download size={15} />}
            onClick={() => handleExportCsv(activeTabMeta.title, activeTabMeta.key)}
          >
            Export CSV
          </Button>
        </Space>
      </div>

      {/* 4 Summary Cards */}
      <Row gutter={[14, 14]}>
        {summaryCards.map((c) => (
          <Col xs={24} sm={12} lg={6} key={c.title}>
            <Card variant="borderless" className="reports-kpi-card" style={{ height: '100%' }}>
              <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>
                {c.title}
              </Text>
              <Title level={3} style={{ margin: '4px 0 0', color: c.color }}>
                {c.value}
              </Title>
              <Text
                type="secondary"
                style={{
                  fontSize: 11.5,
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
      <div className="reports-filter-bar">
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
            showSearch
            optionFilterProp="label"
            filterOption={(input, option) =>
              String(option?.label ?? '').toLowerCase().includes(input.trim().toLowerCase())
            }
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
            showSearch
            optionFilterProp="label"
            filterOption={(input, option) =>
              String(option?.label ?? '').toLowerCase().includes(input.trim().toLowerCase())
            }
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
      </div>

      {/* Tabbed Financial Reports */}
      <Spin spinning={loading}>
        <Card variant="borderless" className="reports-panel-card">
          <Tabs
            activeKey={activeTab}
            onChange={(key) => setSearchParams({ tab: key })}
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
                        <Space orientation="vertical" style={{ width: '100%' }} size={10}>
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
                        <Space orientation="vertical" style={{ width: '100%' }} size={10}>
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
                      scroll={{ x: 'max-content' }}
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
                          fixed: 'right' as const,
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
                                onClick={() => handleExportCsv(r.title, r.key)}
                              >
                                CSV
                              </Button>
                              <Button
                                size="small"
                                icon={<Printer size={13} />}
                                onClick={() => handlePrintReport(r)}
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
          <Button key="print" icon={<Printer size={14} />} onClick={() => activeReportModal && handlePrintReport(activeReportModal)}>
            Print Report
          </Button>,
          <Button
            key="csv"
            type="primary"
            icon={<Download size={14} />}
            disabled={!activeReportModal?.hasSource}
            onClick={() => activeReportModal && handleExportCsv(activeReportModal.title, activeReportModal.key)}
          >
            Export CSV
          </Button>,
        ]}
      >
        {activeReportModal && (() => {
          const ds = buildReportDataset(activeReportModal.key);
          const tabReportMetaMap: Record<
    string,
    { key: string; title: string; category: string; hasSource: boolean }
  > = {
    revenue: { key: 'revenue', title: 'Revenue Analysis', category: 'Revenue', hasSource: true },
    pnl: { key: 'pnl', title: 'Profit & Loss', category: 'Profitability', hasSource: true },
    receivables: { key: 'receivables', title: 'Accounts Receivable', category: 'Receivables', hasSource: true },
    cashflow: { key: 'cashflow', title: 'Cash Flow', category: 'Cash Flow', hasSource: true },
    gst: { key: 'gst', title: 'GST & Tax Summary', category: 'Taxation', hasSource: true },
    'expenses-payables-payroll': { key: 'expense', title: 'Expenses, Payables & Payroll', category: 'Expenses', hasSource: true },
    directory: { key: 'pnl', title: 'Financial Summary', category: 'Summary', hasSource: true },
  };
  const activeTabMeta = tabReportMetaMap[activeTab] ?? tabReportMetaMap.revenue;

  return (
            <div>
              <Text type="secondary">
                Period: {dayjs(periodBounds.start).format('DD MMM YYYY')} –{' '}
                {dayjs(periodBounds.end).format('DD MMM YYYY')} • Category:{' '}
                {activeReportModal.category}
              </Text>
              <div style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>
                {activeFilterSummary}
              </div>
              <Divider />
              {activeReportModal.hasSource && ds.rows.length > 0 ? (
                <>
                  <Row gutter={[12, 12]} style={{ marginBottom: 14 }}>
                    {ds.totals.map((t) => (
                      <Col xs={24} sm={Math.max(8, Math.floor(24 / Math.max(1, ds.totals.length)))} key={t.label}>
                        <Card size="small">
                          <Text type="secondary">{t.label}</Text>
                          <div style={{ fontSize: 16, fontWeight: 700, color: t.color || '#1D4ED8' }}>
                            {t.value}
                          </div>
                        </Card>
                      </Col>
                    ))}
                  </Row>
                  <Table
                    className="deep-purple-table"
                    size="small"
                    rowKey={(row) => String(row.id ?? row.invoiceNumber ?? row.claimId ?? row.name)}
                    dataSource={ds.rows}
                    pagination={{ pageSize: 6 }}
                    scroll={{ x: 'max-content' }}
                    columns={ds.columns.map((c) => ({
                      title: c.title,
                      dataIndex: c.dataIndex,
                      key: c.key,
                      render: c.isCurrency ? (v: any) => formatINR(Number(v ?? 0)) : undefined,
                    }))}
                  />
                </>
              ) : (
                <Empty description="No records for the selected filters" />
              )}
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};

export default FinancialReportsPage;
