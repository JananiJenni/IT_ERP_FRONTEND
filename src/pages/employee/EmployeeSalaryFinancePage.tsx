import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  App as AntdApp,
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Progress,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
  Upload,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs, { type Dayjs } from 'dayjs';
import {
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  Eye,
  FileText,
  Plus,
  Printer,
  Receipt,
  TrendingDown,
  Upload as UploadIcon,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  expenseClaimService,
  type ExpenseClaimRecord as BackendExpenseClaimRecord,
} from '../../services/expenseClaimService';
import apiClient from '../../services/apiClient';
import { safeStorage } from '../../utils/safeStorage';
import '../reports/ReportsAnalyticsPage.css';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

interface SalaryMonthRecord {
  id: string;
  month: string;
  basicSalary: number;
  hra: number;
  otherAllowances: number;
  pfDeduction: number;
  esiDeduction: number;
  professionalTax: number;
  tds: number;
  advanceRecovery: number;
  leaveLopDeduction: number;
  lateDeduction: number;
  paymentDate: string;
  status: 'Paid' | 'Processing' | 'Pending';
}

interface AdvanceRecord {
  id: string;
  title: string;
  amountReceived: number;
  receivedDate: string;
  previousBalance: number;
  recoveredSoFar: number;
  monthlyRecovery: number;
  currentMonthDeduction: number;
  expectedCompletionDate: string;
  status: 'Active' | 'Settled' | 'Pending Approval';
}

interface AdvanceTx {
  id: string;
  advanceId: string;
  date: string;
  type: 'Disbursement' | 'Monthly Recovery';
  amount: number;
  balanceAfter: number;
  remarks: string;
}

interface LeaveDeductionRecord {
  id: string;
  month: string;
  totalLeaveTaken: number;
  paidLeaves: number;
  unpaidLopDays: number;
  leaveDeductionAmount: number;
  lateComingDays: number;
  lateComingDeduction: number;
  remarks: string;
}

interface AllowanceRecord {
  id: string;
  name: string;
  category: 'HRA' | 'Travel' | 'Food' | 'Medical' | 'Special' | 'Incentive';
  amount: number;
  applicableMonth: string;
  approvalStatus: 'Approved' | 'Pending';
  paymentStatus: 'Paid' | 'Scheduled';
}

interface ExpenseClaimRecord {
  id: string;
  date: string;
  category: 'Travel' | 'Client Meal' | 'Certification' | 'Equipment' | 'Internet';
  description: string;
  amount: number;
  approvalStatus: 'Approved' | 'Pending' | 'Rejected';
  paymentStatus: 'Paid' | 'Pending' | 'Not Applicable';
}

interface EmployeeFinanceBundle {
  salaries: SalaryMonthRecord[];
  advances: AdvanceRecord[];
  advanceTxs: AdvanceTx[];
  leaveDeductions: LeaveDeductionRecord[];
  allowances: AllowanceRecord[];
  expenses: ExpenseClaimRecord[];
}

const SEED_BUNDLE: EmployeeFinanceBundle = {
  salaries: [
    {
      id: 'SAL-2026-12',
      month: 'Dec 2026',
      basicSalary: 52000,
      hra: 20800,
      otherAllowances: 14200,
      pfDeduction: 6240,
      esiDeduction: 0,
      professionalTax: 200,
      tds: 3200,
      advanceRecovery: 5000,
      leaveLopDeduction: 2900,
      lateDeduction: 500,
      paymentDate: '2026-12-31',
      status: 'Processing',
    },
    {
      id: 'SAL-2026-11',
      month: 'Nov 2026',
      basicSalary: 52000,
      hra: 20800,
      otherAllowances: 14200,
      pfDeduction: 6240,
      esiDeduction: 0,
      professionalTax: 200,
      tds: 3200,
      advanceRecovery: 5000,
      leaveLopDeduction: 0,
      lateDeduction: 0,
      paymentDate: '2026-11-30',
      status: 'Paid',
    },
    {
      id: 'SAL-2026-10',
      month: 'Oct 2026',
      basicSalary: 52000,
      hra: 20800,
      otherAllowances: 16200,
      pfDeduction: 6240,
      esiDeduction: 0,
      professionalTax: 200,
      tds: 3400,
      advanceRecovery: 5000,
      leaveLopDeduction: 1450,
      lateDeduction: 0,
      paymentDate: '2026-10-31',
      status: 'Paid',
    },
  ],
  advances: [
    {
      id: 'ADV-101',
      title: 'Relocation & Housing Deposit Advance',
      amountReceived: 40000,
      receivedDate: '2026-08-10',
      previousBalance: 25000,
      recoveredSoFar: 20000,
      monthlyRecovery: 5000,
      currentMonthDeduction: 5000,
      expectedCompletionDate: '2027-03-31',
      status: 'Active',
    },
    {
      id: 'ADV-089',
      title: 'Medical Emergency Advance',
      amountReceived: 15000,
      receivedDate: '2026-03-05',
      previousBalance: 0,
      recoveredSoFar: 15000,
      monthlyRecovery: 5000,
      currentMonthDeduction: 0,
      expectedCompletionDate: '2026-06-30',
      status: 'Settled',
    },
  ],
  advanceTxs: [
    { id: 'ATX-1', advanceId: 'ADV-101', date: '2026-08-10', type: 'Disbursement', amount: 40000, balanceAfter: 40000, remarks: 'NEFT credited to HDFC A/C' },
    { id: 'ATX-2', advanceId: 'ADV-101', date: '2026-09-30', type: 'Monthly Recovery', amount: 5000, balanceAfter: 35000, remarks: 'Sep 2026 Payroll EMI' },
    { id: 'ATX-3', advanceId: 'ADV-101', date: '2026-10-31', type: 'Monthly Recovery', amount: 5000, balanceAfter: 30000, remarks: 'Oct 2026 Payroll EMI' },
    { id: 'ATX-4', advanceId: 'ADV-101', date: '2026-11-30', type: 'Monthly Recovery', amount: 5000, balanceAfter: 25000, remarks: 'Nov 2026 Payroll EMI' },
    { id: 'ATX-5', advanceId: 'ADV-101', date: '2026-12-31', type: 'Monthly Recovery', amount: 5000, balanceAfter: 20000, remarks: 'Dec 2026 Payroll EMI' },
  ],
  leaveDeductions: [
    { id: 'LD-1', month: 'Dec 2026', totalLeaveTaken: 3, paidLeaves: 2, unpaidLopDays: 1, leaveDeductionAmount: 2900, lateComingDays: 2, lateComingDeduction: 500, remarks: '1 LOP day + 2 late arrivals beyond grace' },
    { id: 'LD-2', month: 'Nov 2026', totalLeaveTaken: 1, paidLeaves: 1, unpaidLopDays: 0, leaveDeductionAmount: 0, lateComingDays: 0, lateComingDeduction: 0, remarks: 'Casual Leave (Paid) — No deduction' },
    { id: 'LD-3', month: 'Oct 2026', totalLeaveTaken: 2.5, paidLeaves: 2, unpaidLopDays: 0.5, leaveDeductionAmount: 1450, lateComingDays: 0, lateComingDeduction: 0, remarks: '0.5 day LOP half-day' },
  ],
  allowances: [
    { id: 'ALW-1', name: 'House Rent Allowance (HRA)', category: 'HRA', amount: 20800, applicableMonth: 'Dec 2026', approvalStatus: 'Approved', paymentStatus: 'Scheduled' },
    { id: 'ALW-2', name: 'Travel & Commute Allowance', category: 'Travel', amount: 4500, applicableMonth: 'Dec 2026', approvalStatus: 'Approved', paymentStatus: 'Scheduled' },
    { id: 'ALW-3', name: 'Food & Meal Coupon Allowance', category: 'Food', amount: 2200, applicableMonth: 'Dec 2026', approvalStatus: 'Approved', paymentStatus: 'Scheduled' },
    { id: 'ALW-4', name: 'Medical Allowance', category: 'Medical', amount: 2500, applicableMonth: 'Dec 2026', approvalStatus: 'Approved', paymentStatus: 'Scheduled' },
    { id: 'ALW-5', name: 'Special Tech Allowance', category: 'Special', amount: 5000, applicableMonth: 'Dec 2026', approvalStatus: 'Approved', paymentStatus: 'Scheduled' },
    { id: 'ALW-6', name: 'Q3 Release Milestone Bonus', category: 'Incentive', amount: 2000, applicableMonth: 'Oct 2026', approvalStatus: 'Approved', paymentStatus: 'Paid' },
  ],
  expenses: [
    { id: 'EXP-401', date: '2026-12-06', category: 'Certification', description: 'AWS Solutions Architect Exam Fee', amount: 12500, approvalStatus: 'Pending', paymentStatus: 'Pending' },
    { id: 'EXP-392', date: '2026-11-22', category: 'Travel', description: 'Client Site Visit Cab & Toll (Bengaluru)', amount: 3400, approvalStatus: 'Approved', paymentStatus: 'Paid' },
    { id: 'EXP-384', date: '2026-11-12', category: 'Internet', description: 'Home Fiber Broadband Reimbursement', amount: 1200, approvalStatus: 'Approved', paymentStatus: 'Paid' },
    { id: 'EXP-370', date: '2026-10-18', category: 'Equipment', description: 'USB-C Multiport Hub (Duplicate request)', amount: 2800, approvalStatus: 'Rejected', paymentStatus: 'Not Applicable' },
  ],
};

const formatINR = (val: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

const calcGross = (s: SalaryMonthRecord) => s.basicSalary + s.hra + s.otherAllowances;
const calcDeductions = (s: SalaryMonthRecord) =>
  s.pfDeduction + s.esiDeduction + s.professionalTax + s.tds + s.advanceRecovery + s.leaveLopDeduction + s.lateDeduction;
const calcNet = (s: SalaryMonthRecord) => calcGross(s) - calcDeductions(s);

export const EmployeeSalaryFinancePage: React.FC = () => {
  const { message } = AntdApp.useApp();
  const { user } = useAuth();
  const storageKey = `emp_salary_finance_${user?.id || 'self'}_v1`;
  const [bundle, setBundle] = useState<EmployeeFinanceBundle>(() => safeStorage.getItem(storageKey, SEED_BUNDLE));
  const [apiConnected, setApiConnected] = useState<boolean>(false);
  const [selectedMonth, setSelectedMonth] = useState<string>('Dec 2026');
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [payslipModal, setPayslipModal] = useState<SalaryMonthRecord | null>(null);
  const [claimModalOpen, setClaimModalOpen] = useState(false);
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [backendClaims, setBackendClaims] = useState<BackendExpenseClaimRecord[] | null>(null);
  const [advanceModalOpen, setAdvanceModalOpen] = useState(false);
  const [claimForm] = Form.useForm();
  const [advanceForm] = Form.useForm();

  useEffect(() => {
    if (!import.meta.env.VITE_API_URL) return;
    let mounted = true;
    apiClient
      .get('/employee/salary-finance')
      .then((res) => {
        const data = res?.data?.data || res?.data;
        if (mounted && data?.salaries) {
          setBundle(data as EmployeeFinanceBundle);
          setApiConnected(true);
        }
      })
      .catch(() => {
        // Frontend-only mode uses safeStorage
      });
    expenseClaimService
      .getAll()
      .then((data) => {
        if (mounted && Array.isArray(data?.items)) {
          setBackendClaims(data.items);
        }
      })
      .catch(() => {
        // Keep local fallback when API unavailable
      });
    return () => {
      mounted = false;
    };
  }, []);

  const persistBundle = (next: EmployeeFinanceBundle) => {
    setBundle(next);
    safeStorage.setItem(storageKey, next);
  };

  const currentSalary = useMemo(
    () => bundle.salaries.find((s) => s.month === selectedMonth) || bundle.salaries[0],
    [bundle.salaries, selectedMonth],
  );

  const grossSalary = calcGross(currentSalary);
  const totalDeductions = calcDeductions(currentSalary);
  const netSalary = calcNet(currentSalary);

  const advanceSummary = useMemo(() => {
    const totalReceived = bundle.advances.reduce((s, a) => s + a.amountReceived, 0);
    const totalRecovered = bundle.advances.reduce((s, a) => s + a.recoveredSoFar, 0);
    const remaining = totalReceived - totalRecovered;
    const monthlyRecovery = bundle.advances.filter((a) => a.status === 'Active').reduce((s, a) => s + a.monthlyRecovery, 0);
    return { totalReceived, totalRecovered, remaining, monthlyRecovery };
  }, [bundle.advances]);

  const expenseSummary = useMemo(() => {
    const filtered = bundle.expenses.filter((e) => {
      if (!dateRange?.[0] || !dateRange?.[1]) return true;
      const d = dayjs(e.date);
      return !d.isBefore(dateRange[0].startOf('day')) && !d.isAfter(dateRange[1].endOf('day'));
    });
    const total = filtered.length;
    const approved = filtered.filter((e) => e.approvalStatus === 'Approved').length;
    const pending = filtered.filter((e) => e.approvalStatus === 'Pending').length;
    const rejected = filtered.filter((e) => e.approvalStatus === 'Rejected').length;
    const paidAmount = filtered.filter((e) => e.paymentStatus === 'Paid').reduce((s, e) => s + e.amount, 0);
    const pendingAmount = filtered.filter((e) => e.paymentStatus === 'Pending').reduce((s, e) => s + e.amount, 0);
    return { filtered, total, approved, pending, rejected, paidAmount, pendingAmount };
  }, [bundle.expenses, dateRange]);

  const handleDownloadPayslipPdf = async (record: SalaryMonthRecord) => {
    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF();
      const empName = user?.name || 'Employee';
      const empId = (user as any)?.employeeCode || 'EMP-001';
      const gross = calcGross(record);
      const totalDed = calcDeductions(record);
      const net = calcNet(record);
      const fmtRs = (v: number) => `Rs. ${Number(v || 0).toLocaleString('en-IN')}`;

      doc.setFillColor(43, 66, 132);
      doc.rect(0, 0, 210, 38, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(16);
      doc.text('IT ERP SOLUTIONS', 14, 16);
      doc.setFontSize(10);
      doc.text(`Official Payslip - ${record.month}`, 14, 24);
      doc.text(`Employee: ${empName} (${empId})  |  Status: ${record.status}`, 14, 31);

      doc.setTextColor(15, 23, 42);
      doc.setFontSize(11);
      let y = 50;
      const rows: Array<[string, string, string]> = [
        ['Basic Salary', 'Earning', fmtRs(record.basicSalary)],
        ['House Rent Allowance (HRA)', 'Earning', fmtRs(record.hra)],
        ['Other Allowances', 'Earning', fmtRs(record.otherAllowances)],
        ['Provident Fund (PF)', 'Deduction', fmtRs(record.pfDeduction)],
        ['ESI Deduction', 'Deduction', fmtRs(record.esiDeduction)],
        ['Professional Tax (PT)', 'Deduction', fmtRs(record.professionalTax)],
        ['Income Tax (TDS)', 'Deduction', fmtRs(record.tds)],
        ['Advance Recovery', 'Deduction', fmtRs(record.advanceRecovery)],
        ['Leave / LOP Deduction', 'Deduction', fmtRs(record.leaveLopDeduction)],
        ['Late Attendance Deduction', 'Deduction', fmtRs(record.lateDeduction)],
      ];

      doc.setFont('helvetica', 'bold');
      doc.text('Component', 14, y);
      doc.text('Type', 115, y);
      doc.text('Amount', 196, y, { align: 'right' });
      y += 4;
      doc.setDrawColor(203, 213, 225);
      doc.line(14, y, 196, y);
      y += 8;

      doc.setFont('helvetica', 'normal');
      for (const [label, type, amt] of rows) {
        doc.text(label, 14, y);
        doc.text(type, 115, y);
        doc.text(amt, 196, y, { align: 'right' });
        y += 8;
      }

      y += 4;
      doc.line(14, y, 196, y);
      y += 9;
      doc.setFont('helvetica', 'bold');
      doc.text(`Gross Earnings: ${fmtRs(gross)}`, 14, y);
      y += 8;
      doc.text(`Total Deductions: ${fmtRs(totalDed)}`, 14, y);
      y += 10;
      doc.setFontSize(13);
      doc.setTextColor(22, 163, 74);
      doc.text(`Net Payable: ${fmtRs(net)}`, 14, y);

      doc.save(`Payslip_${empId}_${record.month.replace(/\s+/g, '_')}.pdf`);
      message.success(`Downloaded Payslip (${record.month})`);
    } catch {
      message.error('Failed to generate payslip PDF');
    }
  };

  const handleSubmitClaim = async () => {
    const vals = await claimForm.validateFields();
    setClaimSubmitting(true);
    try {
      const billFile = vals.bill?.[0]?.originFileObj as File | undefined;
      await expenseClaimService.create({
        category: vals.category,
        title: vals.description,
        remarks: vals.description,
        amount: Number(vals.amount),
        expenseDate: vals.date ? dayjs(vals.date).format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
        receiptNumber: vals.receiptNumber?.trim() || undefined,
        billFile,
      });
      const latest = await expenseClaimService.getAll();
      setBackendClaims(latest?.items ?? []);
      setClaimModalOpen(false);
      claimForm.resetFields();
      message.success('Expense claim submitted for approval');
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Failed to submit expense claim';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setClaimSubmitting(false);
    }
  };

  const handleRequestAdvance = async () => {
    const vals = await advanceForm.validateFields();
    const newAdv: AdvanceRecord = {
      id: `ADV-${Math.floor(110 + Math.random() * 800)}`,
      title: vals.title,
      amountReceived: vals.amountReceived,
      receivedDate: dayjs().format('YYYY-MM-DD'),
      previousBalance: vals.amountReceived,
      recoveredSoFar: 0,
      monthlyRecovery: vals.monthlyRecovery,
      currentMonthDeduction: 0,
      expectedCompletionDate: dayjs().add(Math.ceil(vals.amountReceived / Math.max(vals.monthlyRecovery, 1)), 'month').format('YYYY-MM-DD'),
      status: 'Pending Approval',
    };
    persistBundle({ ...bundle, advances: [newAdv, ...bundle.advances] });
    setAdvanceModalOpen(false);
    advanceForm.resetFields();
    message.success('Salary advance request submitted');
  };

  const breakdownRows = [
    { key: '1', component: 'Basic Salary', type: 'Earning', amount: currentSalary.basicSalary },
    { key: '2', component: 'House Rent Allowance (HRA)', type: 'Earning', amount: currentSalary.hra },
    { key: '3', component: 'Other Approved Allowances', type: 'Earning', amount: currentSalary.otherAllowances },
    { key: '4', component: 'Provident Fund (PF)', type: 'Deduction', amount: currentSalary.pfDeduction },
    { key: '5', component: 'Professional Tax (PT)', type: 'Deduction', amount: currentSalary.professionalTax },
    { key: '6', component: 'TDS (Income Tax)', type: 'Deduction', amount: currentSalary.tds },
    { key: '7', component: 'Salary Advance Recovery', type: 'Deduction', amount: currentSalary.advanceRecovery },
    { key: '8', component: 'Leave / LOP Deduction', type: 'Deduction', amount: currentSalary.leaveLopDeduction },
    { key: '9', component: 'Late Attendance Deduction', type: 'Deduction', amount: currentSalary.lateDeduction },
  ];

  const payslipCols: ColumnsType<SalaryMonthRecord> = [
    { title: 'Month', dataIndex: 'month', key: 'month' },
    { title: 'Gross Salary', key: 'gross', render: (_, r) => formatINR(calcGross(r)) },
    { title: 'Advance Recovery', dataIndex: 'advanceRecovery', key: 'adv', render: (v: number) => formatINR(v) },
    { title: 'Leave / LOP', dataIndex: 'leaveLopDeduction', key: 'lop', render: (v: number) => formatINR(v) },
    { title: 'Total Deductions', key: 'ded', render: (_, r) => formatINR(calcDeductions(r)) },
    { title: 'Net Salary', key: 'net', render: (_, r) => <Text strong style={{ color: '#16a34a' }}>{formatINR(calcNet(r))}</Text> },
    { title: 'Payment Date', dataIndex: 'paymentDate', key: 'paymentDate' },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (s: string) => <Tag color={s === 'Paid' ? 'green' : 'blue'}>{s}</Tag>,
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, r) => (
        <Space>
          <Button size="small" icon={<Eye size={13} />} onClick={() => setPayslipModal(r)}>View</Button>
          <Button size="small" type="primary" icon={<Download size={13} />} onClick={() => void handleDownloadPayslipPdf(r)}>
            PDF
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div className="reports-module">
      <div className="reports-hero">
        <div>
          <div className="reports-hero__eyebrow">EMPLOYEE SELF-SERVICE / PERSONAL FINANCE</div>
          <Title level={2} className="reports-hero__title">My Salary &amp; Finance</Title>
          <div className="reports-hero__subtitle">
            Complete personal salary breakdown, advance recovery schedule, LOP deductions, allowances, expense claims, and payslips.
          </div>
        </div>
        <Space wrap className="reports-hero__actions">
          <Select
            value={selectedMonth}
            onChange={setSelectedMonth}
            style={{ width: 150 }}
            options={bundle.salaries.map((s) => ({ value: s.month, label: s.month }))}
          />
          <Button icon={<Plus size={15} />} onClick={() => setAdvanceModalOpen(true)}>Salary Advance Request</Button>
          <Button type="primary" icon={<Plus size={15} />} onClick={() => setClaimModalOpen(true)}>Expense Claim</Button>
        </Space>
      </div>

      <Tabs
        type="card"
        items={[
          {
            key: 'overview',
            label: 'Salary Overview',
            children: (
              <Space orientation="vertical" size="large" style={{ width: '100%' }}>
                <Row gutter={[14, 14]}>
                  <Col xs={24} sm={12} lg={6}>
                    <Card variant='borderless' className="reports-kpi-card">
                      <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                        <div>
                          <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Gross Salary ({currentSalary.month})</Text>
                          <Title level={3} style={{ margin: '4px 0 0', color: '#0b1b3f' }}>{formatINR(grossSalary)}</Title>
                        </div>
                        <div className="reports-kpi-card__icon" style={{ color: '#2f5bea' }}><Wallet size={18} /></div>
                      </Space>
                    </Card>
                  </Col>
                  <Col xs={24} sm={12} lg={6}>
                    <Card variant='borderless' className="reports-kpi-card">
                      <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                        <div>
                          <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Total Deductions</Text>
                          <Title level={3} style={{ margin: '4px 0 0', color: '#dc2626' }}>{formatINR(totalDeductions)}</Title>
                        </div>
                        <div className="reports-kpi-card__icon" style={{ color: '#dc2626' }}><TrendingDown size={18} /></div>
                      </Space>
                    </Card>
                  </Col>
                  <Col xs={24} sm={12} lg={6}>
                    <Card variant='borderless' className="reports-kpi-card">
                      <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                        <div>
                          <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Net Salary (Take Home)</Text>
                          <Title level={3} style={{ margin: '4px 0 0', color: '#16a34a' }}>{formatINR(netSalary)}</Title>
                        </div>
                        <div className="reports-kpi-card__icon" style={{ color: '#16a34a' }}><CheckCircle2 size={18} /></div>
                      </Space>
                    </Card>
                  </Col>
                  <Col xs={24} sm={12} lg={6}>
                    <Card variant='borderless' className="reports-kpi-card">
                      <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                        <div>
                          <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Payment Date &amp; Status</Text>
                          <Title level={4} style={{ margin: '4px 0 0', color: '#0b1b3f' }}>{currentSalary.paymentDate}</Title>
                          <Tag color={currentSalary.status === 'Paid' ? 'green' : 'blue'}>{currentSalary.status}</Tag>
                        </div>
                        <div className="reports-kpi-card__icon" style={{ color: '#4f46e5' }}><Calendar size={18} /></div>
                      </Space>
                    </Card>
                  </Col>
                </Row>

                <Card title={`Monthly Summary — ${currentSalary.month}`} variant='borderless' className="reports-panel-card">
                  <Descriptions bordered column={{ xs: 1, sm: 2, md: 3 }} size="small">
                    <Descriptions.Item label="Basic Salary">{formatINR(currentSalary.basicSalary)}</Descriptions.Item>
                    <Descriptions.Item label="HRA">{formatINR(currentSalary.hra)}</Descriptions.Item>
                    <Descriptions.Item label="Other Allowances">{formatINR(currentSalary.otherAllowances)}</Descriptions.Item>
                    <Descriptions.Item label="PF / ESI">{formatINR(currentSalary.pfDeduction + currentSalary.esiDeduction)}</Descriptions.Item>
                    <Descriptions.Item label="Advance Recovery">{formatINR(currentSalary.advanceRecovery)}</Descriptions.Item>
                    <Descriptions.Item label="Leave / LOP Deduction">{formatINR(currentSalary.leaveLopDeduction)}</Descriptions.Item>
                  </Descriptions>
                  <div style={{ marginTop: 14 }}>
                    <Button type="primary" icon={<Download size={14} />} onClick={() => void handleDownloadPayslipPdf(currentSalary)}>
                      Download Payslip
                    </Button>
                  </div>
                </Card>
              </Space>
            ),
          },
          {
            key: 'breakdown',
            label: 'Salary Breakdown',
            children: (
              <Card title={`Earnings & Deductions Breakdown (${currentSalary.month})`} variant='borderless' className="reports-panel-card">
                <Table
                  rowKey="key"
                  pagination={false}
                  dataSource={breakdownRows}
                  columns={[
                    { title: 'Salary Component', dataIndex: 'component', key: 'component' },
                    {
                      title: 'Type',
                      dataIndex: 'type',
                      key: 'type',
                      render: (t: string) => <Tag color={t === 'Earning' ? 'green' : 'red'}>{t}</Tag>,
                    },
                    {
                      title: 'Amount (INR)',
                      dataIndex: 'amount',
                      key: 'amount',
                      render: (v: number, r) => (
                        <Text strong style={{ color: r.type === 'Earning' ? '#16a34a' : '#dc2626' }}>
                          {r.type === 'Earning' ? '+' : '-'} {formatINR(v)}
                        </Text>
                      ),
                    },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: 'advance',
            label: 'Salary Advance',
            children: (
              <Space orientation="vertical" size="large" style={{ width: '100%' }}>
                <Row gutter={[14, 14]}>
                  <Col xs={24} sm={12} lg={6}><Card variant='borderless' className="reports-kpi-card"><Text type="secondary">Total Advance Received</Text><Title level={3}>{formatINR(advanceSummary.totalReceived)}</Title></Card></Col>
                  <Col xs={24} sm={12} lg={6}><Card variant='borderless' className="reports-kpi-card"><Text type="secondary">Recovered So Far</Text><Title level={3} style={{ color: '#16a34a' }}>{formatINR(advanceSummary.totalRecovered)}</Title></Card></Col>
                  <Col xs={24} sm={12} lg={6}><Card variant='borderless' className="reports-kpi-card"><Text type="secondary">Remaining Balance</Text><Title level={3} style={{ color: '#dc2626' }}>{formatINR(advanceSummary.remaining)}</Title></Card></Col>
                  <Col xs={24} sm={12} lg={6}><Card variant='borderless' className="reports-kpi-card"><Text type="secondary">Monthly Recovery EMI</Text><Title level={3} style={{ color: '#2f5bea' }}>{formatINR(advanceSummary.monthlyRecovery)}</Title></Card></Col>
                </Row>

                <Card title="My Salary Advances" variant='borderless' className="reports-panel-card">
                  <Table
                    rowKey="id"
                    pagination={false}
                    dataSource={bundle.advances}
                    columns={[
                      { title: 'Advance', dataIndex: 'title', key: 'title' },
                      { title: 'Received Date', dataIndex: 'receivedDate', key: 'receivedDate' },
                      { title: 'Amount', dataIndex: 'amountReceived', key: 'amountReceived', render: (v: number) => formatINR(v) },
                      { title: 'Recovered', dataIndex: 'recoveredSoFar', key: 'recoveredSoFar', render: (v: number) => formatINR(v) },
                      {
                        title: 'Remaining',
                        key: 'rem',
                        render: (_, a) => formatINR(a.amountReceived - a.recoveredSoFar),
                      },
                      {
                        title: 'Recovery Progress',
                        key: 'prog',
                        render: (_, a) => (
                          <Progress
                            percent={Math.round((a.recoveredSoFar / Math.max(a.amountReceived, 1)) * 100)}
                            size="small"
                            strokeColor="#2f5bea"
                          />
                        ),
                      },
                      { title: 'Completion', dataIndex: 'expectedCompletionDate', key: 'expectedCompletionDate' },
                      { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={s === 'Settled' ? 'green' : s === 'Active' ? 'blue' : 'orange'}>{s}</Tag> },
                    ]}
                  />
                </Card>

                <Card title="Advance Transaction History" variant='borderless' className="reports-panel-card">
                  <Table
                    rowKey="id"
                    pagination={{ pageSize: 6 }}
                    dataSource={bundle.advanceTxs}
                    columns={[
                      { title: 'Date', dataIndex: 'date', key: 'date' },
                      { title: 'Advance ID', dataIndex: 'advanceId', key: 'advanceId' },
                      { title: 'Type', dataIndex: 'type', key: 'type', render: (t: string) => <Tag color={t === 'Disbursement' ? 'blue' : 'green'}>{t}</Tag> },
                      { title: 'Amount', dataIndex: 'amount', key: 'amount', render: (v: number) => formatINR(v) },
                      { title: 'Balance After', dataIndex: 'balanceAfter', key: 'balanceAfter', render: (v: number) => formatINR(v) },
                      { title: 'Remarks', dataIndex: 'remarks', key: 'remarks' },
                    ]}
                  />
                </Card>
              </Space>
            ),
          },
          {
            key: 'leave-deductions',
            label: 'Leave & Attendance Deductions',
            children: (
              <Card title="Month-wise Leave (LOP) & Attendance Deductions" variant='borderless' className="reports-panel-card">
                <Table
                  rowKey="id"
                  pagination={false}
                  dataSource={bundle.leaveDeductions}
                  columns={[
                    { title: 'Month', dataIndex: 'month', key: 'month' },
                    { title: 'Total Leaves', dataIndex: 'totalLeaveTaken', key: 'totalLeaveTaken' },
                    { title: 'Paid Leaves (No Deduction)', dataIndex: 'paidLeaves', key: 'paidLeaves' },
                    { title: 'Unpaid LOP Days', dataIndex: 'unpaidLopDays', key: 'unpaidLopDays', render: (v: number) => <Tag color={v > 0 ? 'red' : 'green'}>{v}</Tag> },
                    { title: 'Leave Deduction', dataIndex: 'leaveDeductionAmount', key: 'leaveDeductionAmount', render: (v: number) => formatINR(v) },
                    { title: 'Late Days', dataIndex: 'lateComingDays', key: 'lateComingDays' },
                    { title: 'Late Deduction', dataIndex: 'lateComingDeduction', key: 'lateComingDeduction', render: (v: number) => formatINR(v) },
                    { title: 'Remarks', dataIndex: 'remarks', key: 'remarks' },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: 'allowances',
            label: 'Allowances & Benefits',
            children: (
              <Card title="Approved Allowances & Incentives" variant='borderless' className="reports-panel-card">
                <Table
                  rowKey="id"
                  pagination={false}
                  dataSource={bundle.allowances}
                  columns={[
                    { title: 'Allowance / Benefit', dataIndex: 'name', key: 'name' },
                    { title: 'Category', dataIndex: 'category', key: 'category', render: (c: string) => <Tag color="blue">{c}</Tag> },
                    { title: 'Applicable Month', dataIndex: 'applicableMonth', key: 'applicableMonth' },
                    { title: 'Amount', dataIndex: 'amount', key: 'amount', render: (v: number) => formatINR(v) },
                    { title: 'Approval', dataIndex: 'approvalStatus', key: 'approvalStatus', render: (s: string) => <Tag color={s === 'Approved' ? 'green' : 'orange'}>{s}</Tag> },
                    { title: 'Payment', dataIndex: 'paymentStatus', key: 'paymentStatus', render: (s: string) => <Tag color={s === 'Paid' ? 'green' : 'blue'}>{s}</Tag> },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: 'expenses',
            label: 'Expense Claims & Reimbursements',
            children: (
              <Space orientation="vertical" size="large" style={{ width: '100%' }}>
                <Row gutter={[14, 14]}>
                  <Col xs={24} sm={12} lg={6}><Card variant='borderless' className="reports-kpi-card"><Text type="secondary">Total Claims</Text><Title level={3}>{expenseSummary.total}</Title><Text type="secondary">{expenseSummary.approved} approved · {expenseSummary.pending} pending</Text></Card></Col>
                  <Col xs={24} sm={12} lg={6}><Card variant='borderless' className="reports-kpi-card"><Text type="secondary">Paid Reimbursements</Text><Title level={3} style={{ color: '#16a34a' }}>{formatINR(expenseSummary.paidAmount)}</Title></Card></Col>
                  <Col xs={24} sm={12} lg={6}><Card variant='borderless' className="reports-kpi-card"><Text type="secondary">Pending Reimbursement</Text><Title level={3} style={{ color: '#d97706' }}>{formatINR(expenseSummary.pendingAmount)}</Title></Card></Col>
                  <Col xs={24} sm={12} lg={6}><Card variant='borderless' className="reports-kpi-card"><Text type="secondary">Rejected Claims</Text><Title level={3} style={{ color: '#dc2626' }}>{expenseSummary.rejected}</Title></Card></Col>
                </Row>

                <Card
                  title="Expense Claim History"
                  variant='borderless'
                  className="reports-panel-card"
                  extra={<RangePicker value={dateRange} onChange={(v) => setDateRange(v)} />}
                >
                  {(() => {
                    const sourceClaims =
                      backendClaims !== null
                        ? backendClaims
                            .filter((c) => {
                              if (!dateRange || !dateRange[0] || !dateRange[1]) return true;
                              return (
                                c.date >= dateRange[0].format('YYYY-MM-DD') &&
                                c.date <= dateRange[1].format('YYYY-MM-DD')
                              );
                            })
                            .map((c) => ({
                              id: c.id,
                              claimId: c.claimId,
                              date: c.date,
                              category: c.category,
                              description: c.title || c.remarks || '—',
                              amount: c.amount,
                              approvalStatus:
                                c.rawStatus === 'APPROVED' || c.rawStatus === 'REIMBURSED'
                                  ? 'Approved'
                                  : c.rawStatus === 'REJECTED'
                                    ? 'Rejected'
                                    : 'Pending',
                              paymentStatus:
                                c.rawStatus === 'REIMBURSED'
                                  ? 'Paid'
                                  : c.rawStatus === 'REJECTED'
                                    ? 'Not Applicable'
                                    : 'Pending',
                              receiptNumber: c.receiptNumber || '—',
                              billFileName: c.billFileName || null,
                              hasBill: Boolean(c.hasBill),
                              rejectionReason: c.rejectionReason || '',
                            }))
                        : expenseSummary.filtered.map((c) => ({
                            ...c,
                            claimId: c.id,
                            receiptNumber: '—',
                            billFileName: null,
                            hasBill: false,
                            rejectionReason: '',
                          }));

                    return sourceClaims.length ? (
                      <Table
                        rowKey="id"
                        pagination={{ pageSize: 6 }}
                        dataSource={sourceClaims}
                        columns={[
                          { title: 'Claim ID', dataIndex: 'claimId', key: 'claimId' },
                          { title: 'Date', dataIndex: 'date', key: 'date' },
                          { title: 'Category', dataIndex: 'category', key: 'category', render: (c: string) => <Tag color="blue">{c}</Tag> },
                          { title: 'Description', dataIndex: 'description', key: 'description' },
                          {
                            title: 'Bill',
                            key: 'bill',
                            render: (_: unknown, r: any) =>
                              r.hasBill ? (
                                <Button
                                  type="link"
                                  size="small"
                                  style={{ padding: 0 }}
                                  onClick={() =>
                                    void expenseClaimService.downloadBill(r.id, r.billFileName || undefined)
                                  }
                                >
                                  {r.billFileName || 'Download Bill'}
                                </Button>
                              ) : (
                                r.receiptNumber || '—'
                              ),
                          },
                          { title: 'Amount', dataIndex: 'amount', key: 'amount', render: (v: number) => formatINR(v) },
                          {
                            title: 'Approval',
                            dataIndex: 'approvalStatus',
                            key: 'approvalStatus',
                            render: (s: string) => <Tag color={s === 'Approved' ? 'green' : s === 'Rejected' ? 'red' : 'orange'}>{s}</Tag>,
                          },
                          {
                            title: 'Reimbursement',
                            dataIndex: 'paymentStatus',
                            key: 'paymentStatus',
                            render: (s: string) => <Tag color={s === 'Paid' ? 'green' : s === 'Pending' ? 'blue' : 'default'}>{s}</Tag>,
                          },
                        ]}
                      />
                    ) : (
                      <Empty description="No expense claims in selected range" />
                    );
                  })()}
                </Card>
              </Space>
            ),
          },
          {
            key: 'payslips',
            label: 'Payslips & Salary History',
            children: (
              <Card title="Monthly Payslips" variant='borderless' className="reports-panel-card">
                <Table rowKey="id" columns={payslipCols} dataSource={bundle.salaries} pagination={false} scroll={{ x: 900 }} />
              </Card>
            ),
          },
        ]}
      />

      <Modal
        open={Boolean(payslipModal)}
        title={payslipModal ? `Payslip — ${payslipModal.month}` : ''}
        onCancel={() => setPayslipModal(null)}
        footer={[
          <Button key="close" onClick={() => setPayslipModal(null)}>Close</Button>,
          <Button key="print" icon={<Printer size={14} />} onClick={() => window.print()}>
            Print
          </Button>,
          <Button key="download" type="primary" icon={<Download size={14} />} onClick={() => payslipModal && void handleDownloadPayslipPdf(payslipModal)}>
            Download PDF
          </Button>,
        ]}
        width={640}
      >
        {payslipModal && (() => {
          const gross = calcGross(payslipModal);
          const net = calcNet(payslipModal);
          const totalDed =
            payslipModal.pfDeduction +
            payslipModal.professionalTax +
            payslipModal.tds +
            payslipModal.advanceRecovery +
            payslipModal.leaveLopDeduction;
          const empName = user?.name || 'Employee';
          const empId = (user as any)?.employeeCode || 'EMP-001';
          const lineItems = [
            { desc: 'Basic Salary', type: 'Earning', amt: payslipModal.basicSalary, isDed: false },
            { desc: 'House Rent Allowance (HRA)', type: 'Earning', amt: payslipModal.hra, isDed: false },
            { desc: 'Other Allowances', type: 'Earning', amt: payslipModal.otherAllowances, isDed: false },
            { desc: 'Provident Fund (PF)', type: 'Deduction', amt: payslipModal.pfDeduction, isDed: true },
            ...(payslipModal.professionalTax > 0 ? [{ desc: 'Professional Tax', type: 'Deduction', amt: payslipModal.professionalTax, isDed: true }] : []),
            ...(payslipModal.tds > 0 ? [{ desc: 'Income Tax (TDS)', type: 'Deduction', amt: payslipModal.tds, isDed: true }] : []),
            ...(payslipModal.advanceRecovery > 0 ? [{ desc: 'Advance Recovery', type: 'Deduction', amt: payslipModal.advanceRecovery, isDed: true }] : []),
            ...(payslipModal.leaveLopDeduction > 0 ? [{ desc: 'Leave / LOP Deduction', type: 'Deduction', amt: payslipModal.leaveLopDeduction, isDed: true }] : []),
          ];

          return (
            <div style={{ background: '#F8FAFC', borderRadius: 14, overflow: 'hidden', border: '1px solid #E2E8F0' }}>
              <div
                style={{
                  background: 'linear-gradient(135deg, #2B4284 0%, #3B5298 100%)',
                  color: '#FFFFFF',
                  padding: '22px 24px 44px',
                  borderBottomLeftRadius: 28,
                  borderBottomRightRadius: 28,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '0.6px' }}>IT ERP SOLUTIONS</div>
                    <div style={{ fontSize: 10.5, opacity: 0.8, letterSpacing: '0.8px' }}>SOFTWARE & IT SERVICES</div>
                  </div>
                  <div style={{ textAlign: 'right', fontSize: 11.5, opacity: 0.9 }}>
                    <div style={{ fontWeight: 700, marginBottom: 2 }}>CONTACT</div>
                    <div>42 Commercial Axis, Mount Road, Chennai</div>
                    <div>hr@iterpsolutions.com</div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 18, flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 11, opacity: 0.78 }}>Payslip to</div>
                    <div style={{ fontSize: 15, fontWeight: 800 }}>{empName} ({empId})</div>
                  </div>
                  <div style={{ display: 'flex', gap: 24, fontSize: 12 }}>
                    <div>
                      <div style={{ opacity: 0.78, fontSize: 11 }}>Pay Period</div>
                      <div style={{ fontWeight: 700 }}>{payslipModal.month}</div>
                    </div>
                    <div>
                      <div style={{ opacity: 0.78, fontSize: 11 }}>Status</div>
                      <div style={{ fontWeight: 700 }}>{payslipModal.status || 'Processed'}</div>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ padding: '0 20px', marginTop: -24 }}>
                <div
                  style={{
                    background: '#FFFFFF',
                    borderRadius: 12,
                    padding: '12px 16px',
                    boxShadow: '0 6px 18px rgba(15, 23, 42, 0.08)',
                    display: 'grid',
                    gridTemplateColumns: '44px 1fr 90px 110px',
                    fontSize: 11.5,
                    fontWeight: 800,
                    color: '#334155',
                    letterSpacing: '0.4px',
                  }}
                >
                  <span>NO.</span>
                  <span>COMPONENT DESCRIPTION</span>
                  <span>TYPE</span>
                  <span style={{ textAlign: 'right' }}>AMOUNT</span>
                </div>
              </div>

              <div style={{ padding: '12px 36px 8px' }}>
                {lineItems.map((item, idx) => (
                  <div
                    key={item.desc}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '44px 1fr 90px 110px',
                      padding: '7px 0',
                      fontSize: 12.5,
                      borderBottom: '1px solid #EEF2F6',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ color: '#64748B', fontWeight: 600 }}>{idx + 1}.</span>
                    <span style={{ color: '#0F172A', fontWeight: 600 }}>{item.desc}</span>
                    <span>
                      <Tag color={item.isDed ? 'red' : 'blue'} style={{ margin: 0, fontSize: 10.5, borderRadius: 6 }}>
                        {item.type}
                      </Tag>
                    </span>
                    <span style={{ textAlign: 'right', fontWeight: 700, color: item.isDed ? '#EF4444' : '#0F172A' }}>
                      {item.isDed ? `-${formatINR(item.amt)}` : formatINR(item.amt)}
                    </span>
                  </div>
                ))}
              </div>

              <div style={{ padding: '14px 24px 18px' }}>
                <Row gutter={16} align="bottom">
                  <Col xs={24} sm={13}>
                    <div style={{ border: '1px solid #CBD5E1', borderRadius: 12, padding: '12px 14px', background: '#FFFFFF', fontSize: 11.5 }}>
                      <div style={{ fontWeight: 800, color: '#1E293B', marginBottom: 6 }}>PAYMENT METHOD</div>
                      <div style={{ color: '#475569' }}>Mode: <strong>NEFT Bank Transfer</strong></div>
                      <div style={{ color: '#475569' }}>Account Name: <strong>{empName}</strong></div>
                      <div style={{ fontWeight: 800, color: '#1E293B', marginTop: 10, marginBottom: 4 }}>NOTES & REMARKS</div>
                      <div style={{ color: '#64748B' }}>
                        Salary credited as per approved monthly payroll cycle and company policy.
                      </div>
                    </div>
                  </Col>
                  <Col xs={24} sm={11}>
                    <div style={{ paddingLeft: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
                        <span style={{ color: '#64748B' }}>Gross Earnings</span>
                        <strong>{formatINR(gross)}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 10 }}>
                        <span style={{ color: '#64748B' }}>Total Deductions</span>
                        <strong style={{ color: '#EF4444' }}>-{formatINR(totalDed)}</strong>
                      </div>
                      <div
                        style={{
                          background: 'linear-gradient(135deg, #2B4284 0%, #3B5298 100%)',
                          color: '#FFFFFF',
                          borderRadius: 10,
                          padding: '10px 14px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontWeight: 800,
                          fontSize: 14,
                        }}
                      >
                        <span>Net Payable</span>
                        <span>{formatINR(net)}</span>
                      </div>
                      <div style={{ textAlign: 'center', marginTop: 18, borderTop: '1px solid #CBD5E1', paddingTop: 4, fontSize: 11, color: '#64748B' }}>
                        Authorised Signatory
                      </div>
                    </div>
                  </Col>
                </Row>
              </div>

              <div style={{ padding: '0 24px' }}>
                <div
                  style={{
                    background: 'linear-gradient(135deg, #2B4284 0%, #3B5298 100%)',
                    color: '#FFFFFF',
                    textAlign: 'center',
                    padding: '8px 16px',
                    borderTopLeftRadius: 16,
                    borderTopRightRadius: 16,
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                >
                  Thank you for your contribution • IT ERP Solutions Pvt. Ltd.
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>

      <Modal
        open={claimModalOpen}
        title="Submit Expense Claim"
        confirmLoading={claimSubmitting}
        onCancel={() => {
          setClaimModalOpen(false);
          claimForm.resetFields();
        }}
        onOk={() => void handleSubmitClaim()}
        destroyOnHidden
      >
        <Form form={claimForm} layout="vertical" initialValues={{ category: 'Travel', date: dayjs() }}>
          <Form.Item name="category" label="Category" rules={[{ required: true }]}>
            <Select options={['Travel', 'Client Meal', 'Certification', 'Equipment', 'Internet'].map((c) => ({ value: c, label: c }))} />
          </Form.Item>
          <Form.Item name="description" label="Description" rules={[{ required: true, message: 'Description is required' }]}><Input /></Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item
                name="amount"
                label="Amount (INR)"
                rules={[
                  { required: true, message: 'Amount is required' },
                  {
                    validator: (_, val) =>
                      Number(val) > 0
                        ? Promise.resolve()
                        : Promise.reject(new Error('Amount must be above 0')),
                  },
                ]}
              >
                <InputNumber style={{ width: '100%' }} min={0.01} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="date" label="Expense Date" rules={[{ required: true, message: 'Expense date is required' }]}>
                <DatePicker
                  style={{ width: '100%' }}
                  format="YYYY-MM-DD"
                  disabledDate={(d) => Boolean(d && d.isAfter(dayjs(), 'day'))}
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="bill"
            label="Bill Attachment"
            valuePropName="fileList"
            getValueFromEvent={(e) => (Array.isArray(e) ? e : e?.fileList)}
            rules={[{ required: true, message: 'Please attach the bill file' }]}
          >
            <Upload
              beforeUpload={() => false}
              maxCount={1}
              accept=".pdf,.jpg,.jpeg,.png,.webp"
            >
              <Button icon={<UploadIcon size={14} />}>Attach Bill (PDF / Image)</Button>
            </Upload>
          </Form.Item>
          <Form.Item name="receiptNumber" label="Bill Number (Optional)">
            <Input placeholder="e.g. BILL-99201" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal open={advanceModalOpen} title="Request Salary Advance" onCancel={() => setAdvanceModalOpen(false)} onOk={() => void handleRequestAdvance()} destroyOnHidden>
        <Form form={advanceForm} layout="vertical" initialValues={{ monthlyRecovery: 5000 }}>
          <Form.Item name="title" label="Purpose / Title" rules={[{ required: true }]}><Input placeholder="e.g. Relocation Advance" /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="amountReceived" label="Requested Amount (INR)" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} min={1000} /></Form.Item></Col>
            <Col span={12}><Form.Item name="monthlyRecovery" label="Monthly Recovery (INR)" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} min={500} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
};

export default EmployeeSalaryFinancePage;
