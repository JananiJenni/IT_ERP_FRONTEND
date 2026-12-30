import React, { useState, useMemo } from 'react';
import {
  App as AntdApp,
  Row,
  Col,
  Table,
  Button,
  Tag,
  Input,
  Select,
  Modal,
  Drawer,
  Space,
  Tooltip,
  Divider,
  Avatar,
  Badge,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  FileText,
  Search,
  Download,
  Eye,
  Send,
  Printer,
  CheckCircle,
  Clock,
  AlertCircle,
  Calendar,
  Building,
  User,
  CreditCard,
  IndianRupee,
  ShieldCheck,
  FileDown,
  Layers,
  Sparkles,
  ArrowRight,
  Receipt,
  Mail,
  Check,
} from 'lucide-react';
import {
  PayrollTransactionRecord,
  SalaryStructureItem,
} from '../payroll/payrollData';
import {
  INITIAL_PAYROLL_TRANSACTIONS,
  INITIAL_SALARY_STRUCTURES,
} from '../payroll/payrollMockData';

// Theme Colors
const BRAND_NAVY = '#1E3A8A';
const BRAND_PURPLE = '#4F46E5';
const BRAND_BG_LIGHT = '#F8FAFC';

// Extended Payslip Record based on ERP Payroll Records
export interface EmployeePayslipRecord {
  payslipId: string;
  employeeId: string;
  employeeName: string;
  avatarUrl?: string;
  department: string;
  designation: string;
  branch: string;
  payPeriod: string;
  workingDays: number;
  paidDays: number;
  lossOfPayDays: number;
  // Earnings
  basicSalary: number;
  hra: number;
  allowances: number;
  overtimeAmount: number;
  bonusIncentives: number;
  grossSalary: number;
  // Deductions
  pfDeduction: number;
  esiDeduction: number;
  professionalTax: number;
  tdsDeduction: number;
  otherDeductions: number;
  advanceRecovery: number;
  loanRecovery: number;
  totalDeductions: number;
  // Final Net
  netSalary: number;
  paymentStatus: 'Paid' | 'Pending' | 'Processing';
  paymentDate?: string;
  paymentMode: string;
  bankAccount: string;
  transactionRef?: string;
  sentDate?: string;
  isSent: boolean;
}

// 4 realistic employee payslips matching existing ERP records & structure
const INITIAL_PAYSLIPS: EmployeePayslipRecord[] = [
  {
    payslipId: 'PS-2026-11-001',
    employeeId: 'EMP-001',
    employeeName: 'Janani',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
    department: 'Executive Management',
    designation: 'Managing Director',
    branch: 'Chennai HQ',
    payPeriod: 'November 2026',
    workingDays: 30,
    paidDays: 30,
    lossOfPayDays: 0,
    basicSalary: 65000,
    hra: 25000,
    allowances: 35000, // Travel + DA + Special
    overtimeAmount: 0,
    bonusIncentives: 15000,
    grossSalary: 140000,
    pfDeduction: 7800,
    esiDeduction: 0,
    professionalTax: 200,
    tdsDeduction: 8500,
    otherDeductions: 0,
    advanceRecovery: 0,
    loanRecovery: 0,
    totalDeductions: 16500,
    netSalary: 123500,
    paymentStatus: 'Paid',
    paymentDate: '2026-11-05',
    paymentMode: 'Bank Transfer (NEFT)',
    bankAccount: 'HDFC Bank - 50200084920194',
    transactionRef: 'NEFT-HDFC-992019401',
    sentDate: '2026-11-05 10:30 AM',
    isSent: true,
  },
  {
    payslipId: 'PS-2026-11-002',
    employeeId: 'EMP-002',
    employeeName: 'Suresh Kumar',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    department: 'Service Engineering',
    designation: 'Lead Field Engineer',
    branch: 'Chennai HQ',
    payPeriod: 'November 2026',
    workingDays: 30,
    paidDays: 28,
    lossOfPayDays: 2,
    basicSalary: 42000,
    hra: 16000,
    allowances: 18000, // Travel + DA + Fuel
    overtimeAmount: 4500,
    bonusIncentives: 6000,
    grossSalary: 86500,
    pfDeduction: 5040,
    esiDeduction: 648,
    professionalTax: 200,
    tdsDeduction: 4200,
    otherDeductions: 0,
    advanceRecovery: 5000,
    loanRecovery: 3500,
    totalDeductions: 18588,
    netSalary: 67912,
    paymentStatus: 'Paid',
    paymentDate: '2026-11-05',
    paymentMode: 'Bank Transfer (RTGS)',
    bankAccount: 'ICICI Bank - 000201948294',
    transactionRef: 'RTGS-ICIC-884918204',
    sentDate: '2026-11-05 11:15 AM',
    isSent: true,
  },
  {
    payslipId: 'PS-2026-11-003',
    employeeId: 'EMP-004',
    employeeName: 'Ananya Sharma',
    avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150',
    department: 'Human Resources',
    designation: 'HR Manager',
    branch: 'Chennai HQ',
    payPeriod: 'November 2026',
    workingDays: 30,
    paidDays: 29,
    lossOfPayDays: 1,
    basicSalary: 38000,
    hra: 12000,
    allowances: 10000,
    overtimeAmount: 0,
    bonusIncentives: 0,
    grossSalary: 60000,
    pfDeduction: 4560,
    esiDeduction: 450,
    professionalTax: 200,
    tdsDeduction: 3200,
    otherDeductions: 0,
    advanceRecovery: 0,
    loanRecovery: 0,
    totalDeductions: 8410,
    netSalary: 51590,
    paymentStatus: 'Processing',
    paymentDate: '2026-11-10',
    paymentMode: 'Bank Transfer (IMPS)',
    bankAccount: 'SBI - 304918294819',
    transactionRef: 'IMPS-SBI-772918401',
    sentDate: undefined,
    isSent: false,
  },
  {
    payslipId: 'PS-2026-11-004',
    employeeId: 'EMP-005',
    employeeName: 'Dinesh V.',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    department: 'Technical Dispatch',
    designation: 'Field Dispatch Lead',
    branch: 'Coimbatore Hub',
    payPeriod: 'November 2026',
    workingDays: 30,
    paidDays: 30,
    lossOfPayDays: 0,
    basicSalary: 35000,
    hra: 10000,
    allowances: 8000,
    overtimeAmount: 2800,
    bonusIncentives: 4000,
    grossSalary: 59800,
    pfDeduction: 4200,
    esiDeduction: 448,
    professionalTax: 200,
    tdsDeduction: 2800,
    otherDeductions: 0,
    advanceRecovery: 2500,
    loanRecovery: 0,
    totalDeductions: 10148,
    netSalary: 49652,
    paymentStatus: 'Pending',
    paymentDate: undefined,
    paymentMode: 'Bank Transfer (NEFT)',
    bankAccount: 'Axis Bank - 9180200194819',
    transactionRef: undefined,
    sentDate: undefined,
    isSent: false,
  },
];

export const EmployeePayslipsPage: React.FC = () => {
  const { message } = AntdApp.useApp();
  const [payslips, setPayslips] = useState<EmployeePayslipRecord[]>(INITIAL_PAYSLIPS);
  const [searchTerm, setSearchTerm] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [periodFilter, setPeriodFilter] = useState('November 2026');

  // Selected for View / Send Modal
  const [selectedPayslip, setSelectedPayslip] = useState<EmployeePayslipRecord | null>(null);
  const [isDetailDrawerOpen, setIsDetailDrawerOpen] = useState(false);
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [emailRecipient, setEmailRecipient] = useState('');
  const [sendNotes, setSendNotes] = useState('');

  // 1. KPI Summary Cards Calculations
  const metrics = useMemo(() => {
    const totalCount = payslips.length;
    const generatedCount = payslips.filter((p) => p.paymentStatus === 'Paid' || p.paymentStatus === 'Processing').length;
    const pendingCount = payslips.filter((p) => p.paymentStatus === 'Pending').length;
    const totalNetSalaryPaid = payslips
      .filter((p) => p.paymentStatus === 'Paid')
      .reduce((acc, p) => acc + p.netSalary, 0);

    return {
      totalCount,
      generatedCount,
      pendingCount,
      totalNetSalaryPaid,
    };
  }, [payslips]);

  // Filtered List
  const filteredPayslips = useMemo(() => {
    return payslips.filter((p) => {
      const matchSearch =
        p.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.payslipId.toLowerCase().includes(searchTerm.toLowerCase());

      const matchDept = deptFilter === 'ALL' || p.department === deptFilter;
      const matchStatus = statusFilter === 'ALL' || p.paymentStatus === statusFilter;
      const matchPeriod = periodFilter === 'ALL' || p.payPeriod === periodFilter;

      return matchSearch && matchDept && matchStatus && matchPeriod;
    });
  }, [payslips, searchTerm, deptFilter, statusFilter, periodFilter]);

  // Actions
  const handleView = (record: EmployeePayslipRecord) => {
    setSelectedPayslip(record);
    setIsDetailDrawerOpen(true);
  };

  const handleDownloadPDF = (record: EmployeePayslipRecord) => {
    message.loading(`Generating PDF for ${record.payslipId} (${record.employeeName})...`, 1.2).then(() => {
      // Create a printable text/document representation or trigger browser print
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Payslip - ${record.payslipId} - ${record.employeeName}</title>
              <style>
                body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 28px; color: #1e293b; }
                .header { border-bottom: 2px solid #1E3A8A; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; }
                .company-title { font-size: 22px; font-weight: 800; color: #1E3A8A; }
                .payslip-badge { font-size: 14px; background: #EEF2FF; color: #4338CA; padding: 4px 10px; border-radius: 6px; font-weight: 700; }
                table { width: 100%; border-collapse: collapse; margin-top: 14px; }
                th, td { border: 1px solid #cbd5e1; padding: 8px 12px; font-size: 13px; text-align: left; }
                th { background-color: #f8fafc; font-weight: 700; color: #334155; }
                .total-row { font-weight: 800; background-color: #f1f5f9; }
                .net-box { margin-top: 24px; padding: 14px 20px; background: #ecfdf5; border: 1px solid #6ee7b7; border-radius: 8px; font-size: 16px; font-weight: 800; color: #047857; text-align: right; }
              </style>
            </head>
            <body>
              <div class="header">
                <div>
                  <div class="company-title">UNIVERSAL ERP ENTERPRISES PVT LTD</div>
                  <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Plot 42, Tech Corridor, Guindy Industrial Estate, Chennai - 600032</div>
                  <div style="font-size: 12px; color: #64748b;">GSTIN: 33AAAAU9981B1ZO &bull; PF Code: TN/CHN/1029481 &bull; ESI: 5100084920</div>
                </div>
                <div style="text-align: right;">
                  <span class="payslip-badge">PAYSLIP: ${record.payslipId}</span>
                  <div style="font-size: 12px; color: #475569; margin-top: 6px;">Pay Period: <strong>${record.payPeriod}</strong></div>
                  <div style="font-size: 11px; color: #94a3b8;">Status: ${record.paymentStatus.toUpperCase()}</div>
                </div>
              </div>

              <h3>Employee Salary Statement</h3>
              <table>
                <tr>
                  <th>Employee ID</th><td>${record.employeeId}</td>
                  <th>Employee Name</th><td><strong>${record.employeeName}</strong></td>
                </tr>
                <tr>
                  <th>Department</th><td>${record.department}</td>
                  <th>Designation</th><td>${record.designation}</td>
                </tr>
                <tr>
                  <th>Working Days</th><td>${record.workingDays} Days</td>
                  <th>Paid Days</th><td>${record.paidDays} Days (LOP: ${record.lossOfPayDays})</td>
                </tr>
                <tr>
                  <th>Payment Mode</th><td>${record.paymentMode}</td>
                  <th>Bank / Ref</th><td>${record.bankAccount} ${record.transactionRef ? `(${record.transactionRef})` : ''}</td>
                </tr>
              </table>

              <table style="margin-top: 20px;">
                <thead>
                  <tr style="background: #1E3A8A; color: white;">
                    <th style="color: white; width: 50%;">Earnings</th>
                    <th style="color: white; width: 50%;">Deductions</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <div style="display: flex; justify-content: space-between;"><span>Basic Salary:</span><span>₹${record.basicSalary.toLocaleString('en-IN')}</span></div>
                      <div style="display: flex; justify-content: space-between; margin-top: 4px;"><span>House Rent Allowance (HRA):</span><span>₹${record.hra.toLocaleString('en-IN')}</span></div>
                      <div style="display: flex; justify-content: space-between; margin-top: 4px;"><span>Special / Travel Allowances:</span><span>₹${record.allowances.toLocaleString('en-IN')}</span></div>
                      ${record.overtimeAmount > 0 ? `<div style="display: flex; justify-content: space-between; margin-top: 4px;"><span>Overtime:</span><span>₹${record.overtimeAmount.toLocaleString('en-IN')}</span></div>` : ''}
                      ${record.bonusIncentives > 0 ? `<div style="display: flex; justify-content: space-between; margin-top: 4px;"><span>Bonus / Incentive:</span><span>₹${record.bonusIncentives.toLocaleString('en-IN')}</span></div>` : ''}
                    </td>
                    <td>
                      <div style="display: flex; justify-content: space-between;"><span>Provident Fund (PF):</span><span>₹${record.pfDeduction.toLocaleString('en-IN')}</span></div>
                      <div style="display: flex; justify-content: space-between; margin-top: 4px;"><span>Employee State Insurance (ESI):</span><span>₹${record.esiDeduction.toLocaleString('en-IN')}</span></div>
                      <div style="display: flex; justify-content: space-between; margin-top: 4px;"><span>Professional Tax (PT):</span><span>₹${record.professionalTax.toLocaleString('en-IN')}</span></div>
                      <div style="display: flex; justify-content: space-between; margin-top: 4px;"><span>TDS / Income Tax:</span><span>₹${record.tdsDeduction.toLocaleString('en-IN')}</span></div>
                      ${record.advanceRecovery > 0 ? `<div style="display: flex; justify-content: space-between; margin-top: 4px; color: #dc2626;"><span>Salary Advance Recovery:</span><span>₹${record.advanceRecovery.toLocaleString('en-IN')}</span></div>` : ''}
                      ${record.loanRecovery > 0 ? `<div style="display: flex; justify-content: space-between; margin-top: 4px; color: #dc2626;"><span>Loan EMI Recovery:</span><span>₹${record.loanRecovery.toLocaleString('en-IN')}</span></div>` : ''}
                    </td>
                  </tr>
                  <tr class="total-row">
                    <td>Total Gross Earnings: ₹${record.grossSalary.toLocaleString('en-IN')}</td>
                    <td>Total Deductions: ₹${record.totalDeductions.toLocaleString('en-IN')}</td>
                  </tr>
                </tbody>
              </table>

              <div class="net-box">
                Net Take-Home Salary: ₹${record.netSalary.toLocaleString('en-IN')}
              </div>

              <div style="margin-top: 40px; display: flex; justify-content: space-between; font-size: 12px; color: #64748b;">
                <div>Computer generated statement. No physical signature required.</div>
                <div>Authorized Signatory<br><strong>Universal ERP HR Systems</strong></div>
              </div>
            </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
          printWindow.print();
        }, 300);
      }
      message.success(`Payslip ${record.payslipId}.pdf ready for download!`);
    });
  };

  const handleOpenSendModal = (record: EmployeePayslipRecord) => {
    setSelectedPayslip(record);
    setEmailRecipient(`${record.employeeName.toLowerCase().replace(/[^a-z]/g, '')}@universal-erp.com`);
    setSendNotes(`Dear ${record.employeeName},\nPlease find attached your salary statement for ${record.payPeriod}.`);
    setIsSendModalOpen(true);
  };

  const handleSendPayslipConfirm = () => {
    if (!selectedPayslip) return;
    const updated = payslips.map((p) =>
      p.payslipId === selectedPayslip.payslipId
        ? { ...p, isSent: true, sentDate: 'Just now' }
        : p
    );
    setPayslips(updated);
    message.success(`Payslip ${selectedPayslip.payslipId} successfully sent to ${emailRecipient}!`);
    setIsSendModalOpen(false);
  };

  const handleBulkDownload = () => {
    message.loading('Preparing bulk payslip ZIP archive for current period...', 1.5).then(() => {
      message.success(`Downloaded all ${filteredPayslips.length} payslips as ZIP archive.`);
    });
  };

  // Table Columns
  const columns: ColumnsType<EmployeePayslipRecord> = [
    {
      title: 'Payslip ID',
      dataIndex: 'payslipId',
      key: 'payslipId',
      width: 140,
      render: (text) => (
        <span style={{ fontWeight: 700, color: BRAND_NAVY, fontFamily: 'monospace', fontSize: 13 }}>
          {text}
        </span>
      ),
    },
    {
      title: 'Employee ID',
      dataIndex: 'employeeId',
      key: 'employeeId',
      width: 120,
      render: (id) => (
        <Tag color="geekblue" style={{ fontWeight: 600, borderRadius: 6 }}>
          {id}
        </Tag>
      ),
    },
    {
      title: 'Employee Name',
      dataIndex: 'employeeName',
      key: 'employeeName',
      width: 180,
      render: (name, record) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Avatar
            src={record.avatarUrl}
            style={{ backgroundColor: '#2563EB', fontWeight: 700 }}
          >
            {name.charAt(0)}
          </Avatar>
          <div>
            <div style={{ fontWeight: 700, color: '#0F172A', fontSize: 13.5 }}>{name}</div>
            <div style={{ fontSize: 11.5, color: '#64748B' }}>{record.designation}</div>
          </div>
        </div>
      ),
    },
    {
      title: 'Department',
      dataIndex: 'department',
      key: 'department',
      width: 160,
      render: (dept) => (
        <span style={{ fontSize: 12.5, color: '#334155', fontWeight: 500 }}>
          {dept}
        </span>
      ),
    },
    {
      title: 'Pay Period',
      dataIndex: 'payPeriod',
      key: 'payPeriod',
      width: 140,
      render: (period) => (
        <span style={{ fontSize: 12.5, color: '#475569', fontWeight: 600 }}>
          {period}
        </span>
      ),
    },
    {
      title: 'Gross Salary',
      dataIndex: 'grossSalary',
      key: 'grossSalary',
      width: 130,
      align: 'right',
      render: (val) => (
        <span style={{ fontWeight: 600, color: '#1E293B' }}>
          ₹{val.toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      title: 'Deductions',
      dataIndex: 'totalDeductions',
      key: 'totalDeductions',
      width: 130,
      align: 'right',
      render: (val) => (
        <span style={{ fontWeight: 600, color: '#DC2626' }}>
          -₹{val.toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      title: 'Net Salary',
      dataIndex: 'netSalary',
      key: 'netSalary',
      width: 140,
      align: 'right',
      render: (val) => (
        <span style={{ fontWeight: 800, color: '#059669', fontSize: 14 }}>
          ₹{val.toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      title: 'Payment Status',
      dataIndex: 'paymentStatus',
      key: 'paymentStatus',
      width: 140,
      align: 'center',
      render: (status: 'Paid' | 'Pending' | 'Processing') => {
        if (status === 'Paid') {
          return (
            <Tag
              style={{
                backgroundColor: '#ECFDF5',
                color: '#059669',
                borderColor: '#A7F3D0',
                borderRadius: 20,
                padding: '2px 12px',
                fontWeight: 700,
                fontSize: 12,
              }}
            >
              ● Paid
            </Tag>
          );
        }
        if (status === 'Pending') {
          return (
            <Tag
              style={{
                backgroundColor: '#FFF7ED',
                color: '#EA580C',
                borderColor: '#FFEDD5',
                borderRadius: 20,
                padding: '2px 12px',
                fontWeight: 700,
                fontSize: 12,
              }}
            >
              ● Pending
            </Tag>
          );
        }
        return (
          <Tag
            style={{
              backgroundColor: '#EFF6FF',
              color: '#2563EB',
              borderColor: '#BFDBFE',
              borderRadius: 20,
              padding: '2px 12px',
              fontWeight: 700,
              fontSize: 12,
            }}
          >
            ● Processing
          </Tag>
        );
      },
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 220,
      align: 'center',
      render: (_, record) => (
        <Space size={6}>
          <Tooltip title="View Payslip">
            <Button
              type="text"
              size="small"
              icon={<Eye size={15} color="#2563EB" />}
              onClick={() => handleView(record)}
              style={{
                backgroundColor: '#EFF6FF',
                borderRadius: 6,
                border: '1px solid #BFDBFE',
              }}
            />
          </Tooltip>
          <Tooltip title="Download PDF">
            <Button
              type="text"
              size="small"
              icon={<Download size={15} color="#059669" />}
              onClick={() => handleDownloadPDF(record)}
              style={{
                backgroundColor: '#ECFDF5',
                borderRadius: 6,
                border: '1px solid #A7F3D0',
              }}
            />
          </Tooltip>
          <Tooltip title={record.isSent ? `Sent on ${record.sentDate}` : 'Send Payslip via Email'}>
            <Button
              type="text"
              size="small"
              icon={<Send size={14} color={record.isSent ? '#10B981' : '#6366F1'} />}
              onClick={() => handleOpenSendModal(record)}
              style={{
                backgroundColor: record.isSent ? '#F0FDF4' : '#EEF2FF',
                borderRadius: 6,
                border: record.isSent ? '1px solid #86EFAC' : '1px solid #C7D2FE',
              }}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: '24px 28px', backgroundColor: '#F8FAFC', minHeight: '100vh' }}>
      {/* Breadcrumb & Page Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#64748B', marginBottom: 8 }}>
          <span>HR & Employee Management</span>
          <span>&gt;</span>
          <span style={{ color: BRAND_NAVY, fontWeight: 700 }}>Employee Payslips</span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: 26,
                fontWeight: 900,
                letterSpacing: '-0.02em',
                color: '#0F172A',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 12px rgba(37,99,235,0.2)',
                }}
              >
                <FileText size={22} color="#FFFFFF" />
              </div>
              Employee Payslips
            </h1>
            <p style={{ margin: '4px 0 0', color: '#64748B', fontSize: 13.5 }}>
              Manage employee salary statements, monthly payroll records, payment status, and downloadable payslips.
            </p>
          </div>

          <Space size={10}>
            <Button
              icon={<FileDown size={16} />}
              onClick={handleBulkDownload}
              style={{
                height: 40,
                borderRadius: 9,
                fontWeight: 600,
                border: '1.5px solid #CBD5E1',
                color: '#334155',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              Bulk Download
            </Button>
            <Button
              type="primary"
              icon={<Sparkles size={16} />}
              onClick={() => message.info('All 4 employee payslips for November 2026 are generated.')}
              style={{
                height: 40,
                borderRadius: 9,
                fontWeight: 700,
                background: 'linear-gradient(135deg, #1E3A8A 0%, #3B82F6 100%)',
                borderColor: '#1E3A8A',
                boxShadow: '0 4px 14px rgba(30,58,138,0.25)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              Generate Cycle Payslips
            </Button>
          </Space>
        </div>
      </div>

      {/* 1. KPI Summary Cards (4 Cards) */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {/* Total Payslips */}
        <Col xs={24} sm={12} lg={6}>
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: 14,
              padding: '20px 22px',
              border: '1px solid #E2E8F0',
              boxShadow: '0 2px 8px rgba(15,23,42,0.03)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#64748B', letterSpacing: '0.04em' }}>
                  Total Payslips
                </div>
                <div style={{ fontSize: 28, fontWeight: 900, color: '#0F172A', marginTop: 4 }}>
                  {metrics.totalCount}
                </div>
                <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 4 }}>
                  Across all corporate departments
                </div>
              </div>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  backgroundColor: '#EEF2FF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Layers size={22} color="#4F46E5" />
              </div>
            </div>
            <div
              style={{
                position: 'absolute',
                right: -10,
                bottom: -15,
                opacity: 0.05,
                pointerEvents: 'none',
              }}
            >
              <FileText size={90} color="#4F46E5" />
            </div>
          </div>
        </Col>

        {/* Generated Payslips */}
        <Col xs={24} sm={12} lg={6}>
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: 14,
              padding: '20px 22px',
              border: '1px solid #E2E8F0',
              boxShadow: '0 2px 8px rgba(15,23,42,0.03)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#047857', letterSpacing: '0.04em' }}>
                  Generated Payslips
                </div>
                <div style={{ fontSize: 28, fontWeight: 900, color: '#047857', marginTop: 4 }}>
                  {metrics.generatedCount}
                </div>
                <div style={{ fontSize: 11.5, color: '#10B981', marginTop: 4 }}>
                  Calculated & verified ready
                </div>
              </div>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  backgroundColor: '#ECFDF5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CheckCircle size={22} color="#059669" />
              </div>
            </div>
            <div
              style={{
                position: 'absolute',
                right: -10,
                bottom: -15,
                opacity: 0.06,
                pointerEvents: 'none',
              }}
            >
              <CheckCircle size={90} color="#059669" />
            </div>
          </div>
        </Col>

        {/* Pending Payslips */}
        <Col xs={24} sm={12} lg={6}>
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: 14,
              padding: '20px 22px',
              border: '1px solid #E2E8F0',
              boxShadow: '0 2px 8px rgba(15,23,42,0.03)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#EA580C', letterSpacing: '0.04em' }}>
                  Pending Payslips
                </div>
                <div style={{ fontSize: 28, fontWeight: 900, color: '#EA580C', marginTop: 4 }}>
                  {metrics.pendingCount}
                </div>
                <div style={{ fontSize: 11.5, color: '#F97316', marginTop: 4 }}>
                  Awaiting cycle authorization
                </div>
              </div>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  backgroundColor: '#FFF7ED',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Clock size={22} color="#EA580C" />
              </div>
            </div>
            <div
              style={{
                position: 'absolute',
                right: -10,
                bottom: -15,
                opacity: 0.06,
                pointerEvents: 'none',
              }}
            >
              <Clock size={90} color="#EA580C" />
            </div>
          </div>
        </Col>

        {/* Total Net Salary Paid */}
        <Col xs={24} sm={12} lg={6}>
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: 14,
              padding: '20px 22px',
              border: '1px solid #E2E8F0',
              boxShadow: '0 2px 8px rgba(15,23,42,0.03)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#1E3A8A', letterSpacing: '0.04em' }}>
                  Total Net Salary Paid
                </div>
                <div style={{ fontSize: 26, fontWeight: 900, color: '#1E3A8A', marginTop: 4 }}>
                  ₹{(metrics.totalNetSalaryPaid / 100000).toFixed(2)} Lakhs
                </div>
                <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 4 }}>
                  ₹{metrics.totalNetSalaryPaid.toLocaleString('en-IN')} disbursed
                </div>
              </div>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  backgroundColor: '#EFF6FF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CreditCard size={22} color="#2563EB" />
              </div>
            </div>
            <div
              style={{
                position: 'absolute',
                right: -10,
                bottom: -15,
                opacity: 0.06,
                pointerEvents: 'none',
              }}
            >
              <IndianRupee size={90} color="#1E3A8A" />
            </div>
          </div>
        </Col>
      </Row>

      {/* 2. Search & Filters Bar */}
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: 14,
          padding: '16px 20px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 1px 4px rgba(15,23,42,0.02)',
          marginBottom: 20,
        }}
      >
        <Row gutter={[14, 14]} align="middle">
          {/* Search */}
          <Col xs={24} md={8}>
            <Input
              prefix={<Search size={16} color="#94A3B8" />}
              placeholder="Search by Employee Name, Employee ID or Payslip ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ height: 40, borderRadius: 8 }}
              allowClear
            />
          </Col>

          {/* Month & Year selector */}
          <Col xs={24} sm={8} md={5}>
            <Select
              value={periodFilter}
              onChange={setPeriodFilter}
              style={{ width: '100%', height: 40 }}
              options={[
                { value: 'ALL', label: 'All Cycles' },
                { value: 'November 2026', label: 'November 2026 (Active)' },
                { value: 'October 2026', label: 'October 2026' },
                { value: 'September 2026', label: 'September 2026' },
              ]}
            />
          </Col>

          {/* Department filter */}
          <Col xs={24} sm={8} md={5}>
            <Select
              value={deptFilter}
              onChange={setDeptFilter}
              style={{ width: '100%', height: 40 }}
              options={[
                { value: 'ALL', label: 'All Departments' },
                { value: 'Executive Management', label: 'Executive Management' },
                { value: 'Service Engineering', label: 'Service Engineering' },
                { value: 'Human Resources', label: 'Human Resources' },
                { value: 'Technical Dispatch', label: 'Technical Dispatch' },
              ]}
            />
          </Col>

          {/* Payment Status filter */}
          <Col xs={24} sm={8} md={6}>
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              style={{ width: '100%', height: 40 }}
              options={[
                { value: 'ALL', label: 'All Payment Statuses' },
                { value: 'Paid', label: 'Paid (Settled)' },
                { value: 'Processing', label: 'Processing' },
                { value: 'Pending', label: 'Pending Payout' },
              ]}
            />
          </Col>
        </Row>
      </div>

      {/* 3. Payslip Management Table */}
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: 14,
          border: '1px solid #E2E8F0',
          boxShadow: '0 2px 10px rgba(15,23,42,0.02)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #F1F5F9',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#0F172A' }}>
              Employee Salary Statements & Payslip Register
            </h3>
            <p style={{ margin: 0, fontSize: 12, color: '#64748B' }}>
              Showing {filteredPayslips.length} of {payslips.length} records for cycle {periodFilter}
            </p>
          </div>
          <div style={{ fontSize: 12, color: '#475569', fontWeight: 600 }}>
            Currency: <span style={{ color: '#0F172A' }}>INR (₹)</span>
          </div>
        </div>

        <Table
          columns={columns}
          dataSource={filteredPayslips}
          rowKey="payslipId"
          pagination={{ pageSize: 10, showSizeChanger: false }}
          scroll={{ x: 1200 }}
          style={{ backgroundColor: '#FFFFFF' }}
        />
      </div>

      {/* 4. Payslip Details View (Professional Salary Statement Drawer) */}
      <Drawer
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                backgroundColor: '#EEF2FF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FileText size={18} color="#1E3A8A" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 800, color: '#0F172A' }}>
                Salary Statement & Payslip Details
              </div>
              <div style={{ fontSize: 12, color: '#64748B' }}>
                {selectedPayslip?.payslipId} &bull; {selectedPayslip?.payPeriod}
              </div>
            </div>
          </div>
        }
        width={720}
        open={isDetailDrawerOpen}
        onClose={() => setIsDetailDrawerOpen(false)}
        extra={
          selectedPayslip && (
            <Space>
              <Button
                icon={<Download size={14} />}
                onClick={() => handleDownloadPDF(selectedPayslip)}
              >
                Download PDF
              </Button>
              <Button
                type="primary"
                icon={<Send size={14} />}
                onClick={() => handleOpenSendModal(selectedPayslip)}
                style={{ backgroundColor: BRAND_PURPLE, borderColor: BRAND_PURPLE }}
              >
                Send Payslip
              </Button>
            </Space>
          )
        }
      >
        {selectedPayslip && (
          <div style={{ padding: '0 4px' }}>
            {/* Enterprise Header Box */}
            <div
              style={{
                background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
                color: '#FFFFFF',
                borderRadius: 14,
                padding: '20px 24px',
                marginBottom: 20,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 900 }}>UNIVERSAL ERP ENTERPRISES</div>
                  <div style={{ fontSize: 12, opacity: 0.85, marginTop: 2 }}>
                    Plot 42, Tech Corridor, Guindy Industrial Estate, Chennai - 600032
                  </div>
                  <div style={{ fontSize: 11, opacity: 0.75 }}>
                    GSTIN: 33AAAAU9981B1ZO | PF: TN/CHN/1029481 | ESI: 5100084920
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <Tag
                    style={{
                      background: 'rgba(255,255,255,0.2)',
                      color: '#FFFFFF',
                      border: 'none',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {selectedPayslip.paymentStatus.toUpperCase()}
                  </Tag>
                  <div style={{ fontSize: 11.5, marginTop: 6, opacity: 0.9 }}>
                    Cycle: <strong>{selectedPayslip.payPeriod}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Employee Details Grid */}
            <div
              style={{
                background: '#FFFFFF',
                borderRadius: 12,
                border: '1px solid #E2E8F0',
                padding: '16px 20px',
                marginBottom: 20,
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 800, color: '#1E3A8A', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <User size={15} /> Employee Details
              </div>

              <Row gutter={[16, 12]}>
                <Col span={12}>
                  <div style={{ fontSize: 11.5, color: '#64748B' }}>Employee ID</div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0F172A' }}>{selectedPayslip.employeeId}</div>
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 11.5, color: '#64748B' }}>Employee Name</div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0F172A' }}>{selectedPayslip.employeeName}</div>
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 11.5, color: '#64748B' }}>Department</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>{selectedPayslip.department}</div>
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 11.5, color: '#64748B' }}>Designation</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>{selectedPayslip.designation}</div>
                </Col>
                <Col span={8}>
                  <div style={{ fontSize: 11.5, color: '#64748B' }}>Pay Period</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>{selectedPayslip.payPeriod}</div>
                </Col>
                <Col span={8}>
                  <div style={{ fontSize: 11.5, color: '#64748B' }}>Working Days</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>{selectedPayslip.workingDays} Days</div>
                </Col>
                <Col span={8}>
                  <div style={{ fontSize: 11.5, color: '#64748B' }}>Paid Days</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#059669' }}>
                    {selectedPayslip.paidDays} Days {selectedPayslip.lossOfPayDays > 0 && <span style={{ color: '#DC2626' }}>({selectedPayslip.lossOfPayDays} LOP)</span>}
                  </div>
                </Col>
              </Row>
            </div>

            {/* Earnings & Deductions Breakup */}
            <Row gutter={16} style={{ marginBottom: 20 }}>
              {/* Earnings */}
              <Col span={12}>
                <div
                  style={{
                    background: '#FFFFFF',
                    borderRadius: 12,
                    border: '1px solid #E2E8F0',
                    padding: 16,
                    height: '100%',
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: 13, color: '#047857', marginBottom: 12, borderBottom: '1px solid #E2E8F0', paddingBottom: 6 }}>
                    Earnings
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12.5 }}>
                    <span style={{ color: '#475569' }}>Basic Salary:</span>
                    <span style={{ fontWeight: 600, color: '#0F172A' }}>₹{selectedPayslip.basicSalary.toLocaleString('en-IN')}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12.5 }}>
                    <span style={{ color: '#475569' }}>HRA:</span>
                    <span style={{ fontWeight: 600, color: '#0F172A' }}>₹{selectedPayslip.hra.toLocaleString('en-IN')}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12.5 }}>
                    <span style={{ color: '#475569' }}>Allowances (Travel/DA):</span>
                    <span style={{ fontWeight: 600, color: '#0F172A' }}>₹{selectedPayslip.allowances.toLocaleString('en-IN')}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12.5 }}>
                    <span style={{ color: '#475569' }}>Overtime:</span>
                    <span style={{ fontWeight: 600, color: '#0F172A' }}>₹{selectedPayslip.overtimeAmount.toLocaleString('en-IN')}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12.5 }}>
                    <span style={{ color: '#475569' }}>Bonus / Incentive:</span>
                    <span style={{ fontWeight: 600, color: '#0F172A' }}>₹{selectedPayslip.bonusIncentives.toLocaleString('en-IN')}</span>
                  </div>

                  <Divider style={{ margin: '10px 0' }} />

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 800 }}>
                    <span style={{ color: '#047857' }}>Gross Salary:</span>
                    <span style={{ color: '#047857' }}>₹{selectedPayslip.grossSalary.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </Col>

              {/* Deductions */}
              <Col span={12}>
                <div
                  style={{
                    background: '#FFFFFF',
                    borderRadius: 12,
                    border: '1px solid #E2E8F0',
                    padding: 16,
                    height: '100%',
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: 13, color: '#DC2626', marginBottom: 12, borderBottom: '1px solid #E2E8F0', paddingBottom: 6 }}>
                    Deductions
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12.5 }}>
                    <span style={{ color: '#475569' }}>Provident Fund (PF):</span>
                    <span style={{ fontWeight: 600, color: '#0F172A' }}>₹{selectedPayslip.pfDeduction.toLocaleString('en-IN')}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12.5 }}>
                    <span style={{ color: '#475569' }}>ESI:</span>
                    <span style={{ fontWeight: 600, color: '#0F172A' }}>₹{selectedPayslip.esiDeduction.toLocaleString('en-IN')}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12.5 }}>
                    <span style={{ color: '#475569' }}>Professional Tax (PT):</span>
                    <span style={{ fontWeight: 600, color: '#0F172A' }}>₹{selectedPayslip.professionalTax.toLocaleString('en-IN')}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12.5 }}>
                    <span style={{ color: '#475569' }}>TDS / Tax:</span>
                    <span style={{ fontWeight: 600, color: '#0F172A' }}>₹{selectedPayslip.tdsDeduction.toLocaleString('en-IN')}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12.5 }}>
                    <span style={{ color: '#475569' }}>Advance / Loan Recovery:</span>
                    <span style={{ fontWeight: 600, color: '#DC2626' }}>
                      ₹{(selectedPayslip.advanceRecovery + selectedPayslip.loanRecovery).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <Divider style={{ margin: '10px 0' }} />

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 800 }}>
                    <span style={{ color: '#DC2626' }}>Total Deductions:</span>
                    <span style={{ color: '#DC2626' }}>₹{selectedPayslip.totalDeductions.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </Col>
            </Row>

            {/* Final Salary & Payment Payout Coordinates */}
            <div
              style={{
                background: '#F0FDF4',
                borderRadius: 14,
                padding: '20px',
                border: '1.5px solid #86EFAC',
                marginBottom: 16,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 800, textTransform: 'uppercase', color: '#166534', letterSpacing: '0.04em' }}>
                    Net Payable Salary
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 900, color: '#15803D', marginTop: 2 }}>
                    ₹{selectedPayslip.netSalary.toLocaleString('en-IN')}
                  </div>
                </div>
                <Tag
                  color={selectedPayslip.paymentStatus === 'Paid' ? 'green' : 'orange'}
                  style={{ fontSize: 13, padding: '4px 14px', borderRadius: 20, fontWeight: 800 }}
                >
                  {selectedPayslip.paymentStatus.toUpperCase()}
                </Tag>
              </div>

              <Divider style={{ margin: '12px 0', borderColor: '#BBF7D0' }} />

              <Row gutter={[12, 8]}>
                <Col span={12}>
                  <div style={{ fontSize: 11.5, color: '#166534' }}>Payment Mode:</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#14532D' }}>{selectedPayslip.paymentMode}</div>
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 11.5, color: '#166534' }}>Bank Coordinates:</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#14532D' }}>{selectedPayslip.bankAccount}</div>
                </Col>
                {selectedPayslip.paymentDate && (
                  <Col span={12}>
                    <div style={{ fontSize: 11.5, color: '#166534' }}>Payment Date:</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#14532D' }}>{selectedPayslip.paymentDate}</div>
                  </Col>
                )}
                {selectedPayslip.transactionRef && (
                  <Col span={12}>
                    <div style={{ fontSize: 11.5, color: '#166534' }}>Transaction Reference:</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#14532D', fontFamily: 'monospace' }}>
                      {selectedPayslip.transactionRef}
                    </div>
                  </Col>
                )}
              </Row>
            </div>
          </div>
        )}
      </Drawer>

      {/* 5. Send Payslip Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Mail size={18} color="#4F46E5" />
            <span style={{ fontWeight: 800 }}>Send Payslip: {selectedPayslip?.payslipId}</span>
          </div>
        }
        open={isSendModalOpen}
        onCancel={() => setIsSendModalOpen(false)}
        onOk={handleSendPayslipConfirm}
        okText="Send Email"
        okButtonProps={{ style: { backgroundColor: BRAND_PURPLE, borderColor: BRAND_PURPLE } }}
      >
        <div style={{ padding: '8px 0' }}>
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Recipient Email Address
            </label>
            <Input
              value={emailRecipient}
              onChange={(e) => setEmailRecipient(e.target.value)}
              placeholder="employee@universal-erp.com"
              style={{ height: 38, borderRadius: 8 }}
            />
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Email Message / Notes
            </label>
            <Input.TextArea
              rows={3}
              value={sendNotes}
              onChange={(e) => setSendNotes(e.target.value)}
              style={{ borderRadius: 8 }}
            />
          </div>

          <div
            style={{
              background: '#F8FAFC',
              padding: 12,
              borderRadius: 8,
              border: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <FileText size={22} color="#2563EB" />
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A' }}>
                {selectedPayslip?.payslipId}.pdf
              </div>
              <div style={{ fontSize: 11, color: '#64748B' }}>
                Generated salary statement with company seal & tax deduction breakdown attached
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default EmployeePayslipsPage;
