import React, { useState, useMemo, useEffect } from 'react';
import {
  Card,
  Table,
  Button,
  Tag,
  Space,
  Typography,
  Modal,
  Form,
  Input,
  Select,
  Tabs,
  Row,
  Col,
  Statistic,
  message,
  Tooltip,
  Divider,
  InputNumber,
  Alert,
} from 'antd';
import {
  CreditCard,
  CheckCircle,
  Clock,
  AlertTriangle,
  Download,
  Plus,
  FileText,
  DollarSign,
  Calculator,
  Printer,
  Edit,
  UserCheck,
  Building,
  Calendar,
  Save,
  Send,
  Sparkles,
  Info,
} from 'lucide-react';
import { PageHeader } from '../../components';

const { Text, Title } = Typography;

export interface PayrollItem {
  key: string;
  empId: string;
  name: string;
  department: string;
  basicSalary: number;
  hra: number;
  allowances: number;
  overtime: number;
  bonus: number;
  advanceDeduction: number;
  pfDeduction: number;
  esiDeduction: number;
  taxDeduction: number;
  otherDeductions: number;
  grossSalary: number;
  totalDeductions: number;
  netPayable: number;
  status: 'Draft' | 'Pending Approval' | 'Processed' | 'Disbursed';
  month: string;
  entryType: 'Automatic' | 'Manual Entry';
  remarks?: string;
  submittedAt?: string;
}

const INITIAL_PAYROLL: PayrollItem[] = [
  {
    key: '1',
    empId: 'EMP-001',
    name: 'Janani',
    department: 'Executive Management',
    basicSalary: 70000,
    hra: 30000,
    allowances: 20000,
    overtime: 0,
    bonus: 0,
    advanceDeduction: 0,
    pfDeduction: 8400,
    esiDeduction: 0,
    taxDeduction: 12000,
    otherDeductions: 0,
    grossSalary: 120000,
    totalDeductions: 20400,
    netPayable: 99600,
    status: 'Disbursed',
    month: 'October 2026',
    entryType: 'Automatic',
  },
  {
    key: '2',
    empId: 'EMP-002',
    name: 'Suresh Kumar',
    department: 'Service Contracts',
    basicSalary: 50000,
    hra: 20000,
    allowances: 15000,
    overtime: 2500,
    bonus: 0,
    advanceDeduction: 0,
    pfDeduction: 6000,
    esiDeduction: 0,
    taxDeduction: 7500,
    otherDeductions: 0,
    grossSalary: 87500,
    totalDeductions: 13500,
    netPayable: 74000,
    status: 'Disbursed',
    month: 'October 2026',
    entryType: 'Automatic',
  },
  {
    key: '3',
    empId: 'EMP-003',
    name: 'Murugan K.',
    department: 'Field Services',
    basicSalary: 45000,
    hra: 18000,
    allowances: 12000,
    overtime: 3000,
    bonus: 0,
    advanceDeduction: 5000,
    pfDeduction: 5400,
    esiDeduction: 650,
    taxDeduction: 5000,
    otherDeductions: 0,
    grossSalary: 78000,
    totalDeductions: 16050,
    netPayable: 61950,
    status: 'Disbursed',
    month: 'October 2026',
    entryType: 'Automatic',
  },
  {
    key: '4',
    empId: 'EMP-004',
    name: 'Ananya Sharma',
    department: 'Human Resources',
    basicSalary: 35000,
    hra: 15000,
    allowances: 10000,
    overtime: 0,
    bonus: 5000,
    advanceDeduction: 0,
    pfDeduction: 4200,
    esiDeduction: 0,
    taxDeduction: 3500,
    otherDeductions: 0,
    grossSalary: 65000,
    totalDeductions: 7700,
    netPayable: 57300,
    status: 'Pending Approval',
    month: 'November 2026',
    entryType: 'Automatic',
  },
  {
    key: '5',
    empId: 'EMP-005',
    name: 'Dinesh V.',
    department: 'Technical Dispatch',
    basicSalary: 32000,
    hra: 13000,
    allowances: 10000,
    overtime: 1500,
    bonus: 0,
    advanceDeduction: 0,
    pfDeduction: 3840,
    esiDeduction: 550,
    taxDeduction: 2800,
    otherDeductions: 0,
    grossSalary: 56500,
    totalDeductions: 7190,
    netPayable: 49310,
    status: 'Pending Approval',
    month: 'November 2026',
    entryType: 'Automatic',
  },
];

const AVAILABLE_EMPLOYEES = [
  { id: 'EMP-001', name: 'Janani', dept: 'Executive Management', defaultBasic: 70000, defaultHra: 30000, defaultAllowances: 20000 },
  { id: 'EMP-002', name: 'Suresh Kumar', dept: 'Service Contracts', defaultBasic: 50000, defaultHra: 20000, defaultAllowances: 15000 },
  { id: 'EMP-003', name: 'Murugan K.', dept: 'Field Services', defaultBasic: 45000, defaultHra: 18000, defaultAllowances: 12000 },
  { id: 'EMP-004', name: 'Ananya Sharma', dept: 'Human Resources', defaultBasic: 35000, defaultHra: 15000, defaultAllowances: 10000 },
  { id: 'EMP-005', name: 'Dinesh V.', dept: 'Technical Dispatch', defaultBasic: 32000, defaultHra: 13000, defaultAllowances: 10000 },
  { id: 'EMP-006', name: 'Karthik Raja', dept: 'Accounts & Finance', defaultBasic: 42000, defaultHra: 16000, defaultAllowances: 12000 },
  { id: 'EMP-007', name: 'Ramesh Sundaram', dept: 'Operations', defaultBasic: 38000, defaultHra: 15000, defaultAllowances: 10000 },
];

const STORAGE_PAYROLL_KEY = 'erp_payroll_records_master_v1';

export const PayrollManagementPage: React.FC = () => {
  const [payrollList, setPayrollList] = useState<PayrollItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PAYROLL_KEY);
      return raw ? JSON.parse(raw) : INITIAL_PAYROLL;
    } catch {
      return INITIAL_PAYROLL;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PAYROLL_KEY, JSON.stringify(payrollList));
    } catch (e) {
      console.warn('Storage sync failed for payroll', e);
    }
  }, [payrollList]);

  const [activeTab, setActiveTab] = useState('overview');
  const [pendingSalaries, setPendingSalaries] = useState<any[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('erp_pending_salary_approvals_v1') || '[]');
    } catch {
      return [];
    }
  });
  const [rejectTarget, setRejectTarget] = useState<any | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const handleApproveSalary = (rec: any) => {
    const next = pendingSalaries.map((s) =>
      s.key === rec.key ? { ...s, approvalStatus: 'APPROVED', approvedDate: new Date().toISOString().split('T')[0] } : s,
    );
    setPendingSalaries(next);
    localStorage.setItem('erp_pending_salary_approvals_v1', JSON.stringify(next));
    message.success(`Approved salary structure for ${rec.employeeName} (${rec.employeeId})`);
  };

  const handleConfirmRejectSalary = () => {
    if (!rejectReason.trim()) {
      message.error('Please enter a rejection reason.');
      return;
    }
    const next = pendingSalaries.map((s) =>
      s.key === rejectTarget.key ? { ...s, approvalStatus: 'REJECTED', rejectionReason: rejectReason.trim() } : s,
    );
    setPendingSalaries(next);
    localStorage.setItem('erp_pending_salary_approvals_v1', JSON.stringify(next));
    message.warning(`Rejected salary structure for ${rejectTarget.employeeName}`);
    setRejectTarget(null);
    setRejectReason('');
  };
  const [entryFilter, setEntryFilter] = useState<'all' | 'Automatic' | 'Manual Entry'>('all');
  const [selectedPayslip, setSelectedPayslip] = useState<PayrollItem | null>(null);
  const [isProcessModal, setIsProcessModal] = useState(false);

  // Manual Salary Entry Modal & Form State
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<PayrollItem | null>(null);
  const [manualForm] = Form.useForm();
  const [calcValues, setCalcValues] = useState({
    grossSalary: 0,
    totalDeductions: 0,
    netPay: 0,
  });

  const [processForm] = Form.useForm();

  // Watch form fields to dynamically compute Gross, Deductions, and Net Pay
  const handleFormValuesChange = (_: any, allValues: any) => {
    const basic = Number(allValues.basicSalary) || 0;
    const hra = Number(allValues.hra) || 0;
    const allowances = Number(allValues.allowances) || 0;
    const overtime = Number(allValues.overtime) || 0;
    const bonus = Number(allValues.bonus) || 0;

    const advance = Number(allValues.advanceDeduction) || 0;
    const pf = Number(allValues.pfDeduction) || 0;
    const esi = Number(allValues.esiDeduction) || 0;
    const tax = Number(allValues.taxDeduction) || 0;
    const other = Number(allValues.otherDeductions) || 0;

    const gross = basic + hra + allowances + overtime + bonus;
    const deductions = advance + pf + esi + tax + other;
    const net = Math.max(0, gross - deductions);

    setCalcValues({
      grossSalary: gross,
      totalDeductions: deductions,
      netPay: net,
    });
  };

  // Pre-fill salary structure when employee is selected in Manual Entry
  const handleEmployeeSelect = (empId: string) => {
    const selected = AVAILABLE_EMPLOYEES.find((e) => e.id === empId);
    if (selected) {
      const basic = selected.defaultBasic;
      const hra = selected.defaultHra;
      const allowances = selected.defaultAllowances;
      const pf = Math.round(basic * 0.12);
      const esi = basic < 21000 ? Math.round(basic * 0.0075) : 0;
      const tax = basic > 50000 ? Math.round(basic * 0.1) : 0;

      manualForm.setFieldsValue({
        department: selected.dept,
        basicSalary: basic,
        hra: hra,
        allowances: allowances,
        pfDeduction: pf,
        esiDeduction: esi,
        taxDeduction: tax,
        overtime: 0,
        bonus: 0,
        advanceDeduction: 0,
        otherDeductions: 0,
      });

      handleFormValuesChange(null, manualForm.getFieldsValue());
    }
  };

  // Open Manual Salary Entry Modal (Create or Edit)
  const handleOpenManualEntry = (record?: PayrollItem) => {
    if (record) {
      setEditingRecord(record);
      manualForm.setFieldsValue({
        empId: record.empId,
        month: record.month,
        department: record.department,
        basicSalary: record.basicSalary,
        hra: record.hra,
        allowances: record.allowances,
        overtime: record.overtime || 0,
        bonus: record.bonus || 0,
        advanceDeduction: record.advanceDeduction || 0,
        pfDeduction: record.pfDeduction,
        esiDeduction: record.esiDeduction || 0,
        taxDeduction: record.taxDeduction,
        otherDeductions: record.otherDeductions || 0,
        remarks: record.remarks || '',
      });
      setCalcValues({
        grossSalary: record.grossSalary,
        totalDeductions: record.totalDeductions,
        netPay: record.netPayable,
      });
    } else {
      setEditingRecord(null);
      manualForm.resetFields();
      manualForm.setFieldsValue({
        month: 'November 2026',
        basicSalary: 0,
        hra: 0,
        allowances: 0,
        overtime: 0,
        bonus: 0,
        advanceDeduction: 0,
        pfDeduction: 0,
        esiDeduction: 0,
        taxDeduction: 0,
        otherDeductions: 0,
      });
      setCalcValues({ grossSalary: 0, totalDeductions: 0, netPay: 0 });
    }
    setIsManualModalOpen(true);
  };

  // Submit Manual Entry (Save as Draft or Submit for Approval)
  const handleSaveManualSalary = (status: 'Draft' | 'Pending Approval') => {
    manualForm.validateFields().then((values) => {
      const selectedEmp = AVAILABLE_EMPLOYEES.find((e) => e.id === values.empId);
      const empName = selectedEmp ? selectedEmp.name : values.empId;

      // Duplicate check: Prevent duplicate payroll entries for the same employee and month
      const isDuplicate = payrollList.some((item) => {
        if (editingRecord && item.key === editingRecord.key) return false;
        return item.empId === values.empId && item.month.toLowerCase() === values.month.toLowerCase();
      });

      if (isDuplicate) {
        message.error(`Salary record already exists for ${empName} for the month of ${values.month}! Duplicate entry prevented.`);
        return;
      }

      const basic = Number(values.basicSalary) || 0;
      const hra = Number(values.hra) || 0;
      const allowances = Number(values.allowances) || 0;
      const overtime = Number(values.overtime) || 0;
      const bonus = Number(values.bonus) || 0;

      const advance = Number(values.advanceDeduction) || 0;
      const pf = Number(values.pfDeduction) || 0;
      const esi = Number(values.esiDeduction) || 0;
      const tax = Number(values.taxDeduction) || 0;
      const other = Number(values.otherDeductions) || 0;

      const gross = basic + hra + allowances + overtime + bonus;
      const deductions = advance + pf + esi + tax + other;
      const net = Math.max(0, gross - deductions);

      if (editingRecord) {
        // Update existing record
        setPayrollList((prev) =>
          prev.map((item) =>
            item.key === editingRecord.key
              ? {
                  ...item,
                  empId: values.empId,
                  name: empName,
                  department: values.department || selectedEmp?.dept || 'General',
                  month: values.month,
                  basicSalary: basic,
                  hra: hra,
                  allowances: allowances,
                  overtime: overtime,
                  bonus: bonus,
                  advanceDeduction: advance,
                  pfDeduction: pf,
                  esiDeduction: esi,
                  taxDeduction: tax,
                  otherDeductions: other,
                  grossSalary: gross,
                  totalDeductions: deductions,
                  netPayable: net,
                  status: status,
                  remarks: values.remarks,
                  entryType: 'Manual Entry',
                }
              : item
          )
        );
        message.success(`Manual salary entry for ${empName} updated successfully as ${status}!`);
      } else {
        // Create new manual payroll entry
        const newRecord: PayrollItem = {
          key: String(Date.now()),
          empId: values.empId,
          name: empName,
          department: values.department || selectedEmp?.dept || 'General',
          month: values.month,
          basicSalary: basic,
          hra: hra,
          allowances: allowances,
          overtime: overtime,
          bonus: bonus,
          advanceDeduction: advance,
          pfDeduction: pf,
          esiDeduction: esi,
          taxDeduction: tax,
          otherDeductions: other,
          grossSalary: gross,
          totalDeductions: deductions,
          netPayable: net,
          status: status,
          remarks: values.remarks,
          entryType: 'Manual Entry',
          submittedAt: new Date().toLocaleTimeString(),
        };
        setPayrollList((prev) => [newRecord, ...prev]);
        message.success(
          status === 'Draft'
            ? `Manual salary for ${empName} saved as Draft.`
            : `Manual salary for ${empName} submitted for HR/Finance Approval!`
        );
      }

      setIsManualModalOpen(false);
      setEditingRecord(null);
    });
  };

  const handleProcessPayroll = (values: any) => {
    message.success(`Automated payroll cycle computation successfully queued for ${values.month}!`);
    setIsProcessModal(false);
  };

  const handleSyncAttendance = () => {
    message.loading('Syncing attendance logs & biometric punch data with payroll...', 1.5).then(() => {
      message.success('Attendance records synced! Overtime hours and loss-of-pay updated across all employees.');
    });
  };

  const handleApproveBatch = () => {
    setPayrollList(payrollList.map((p) => ({ ...p, status: 'Disbursed' })));
    message.success('All pending salary batches approved and marked as Disbursed!');
  };

  // Metrics summary
  const totalPayrollAmt = useMemo(() => {
    return payrollList.reduce((acc, curr) => acc + curr.netPayable, 0);
  }, [payrollList]);

  const disbursedCount = useMemo(() => {
    return payrollList.filter((p) => p.status === 'Disbursed').length;
  }, [payrollList]);

  const pendingCount = useMemo(() => {
    return payrollList.filter((p) => p.status === 'Pending Approval' || p.status === 'Draft').length;
  }, [payrollList]);

  const totalStatutory = useMemo(() => {
    return payrollList.reduce((acc, curr) => acc + (curr.pfDeduction + curr.taxDeduction + (curr.esiDeduction || 0)), 0);
  }, [payrollList]);

  const columns = [
    {
      title: 'Emp ID',
      dataIndex: 'empId',
      key: 'empId',
      width: 110,
      render: (t: string) => (
        <span
          style={{
            fontWeight: 800,
            color: '#4F46E5',
            fontFamily: 'monospace',
            backgroundColor: '#EEF2FF',
            padding: '2px 8px',
            borderRadius: 6,
            border: '1px solid #C7D2FE',
            fontSize: 12,
          }}
        >
          {t}
        </span>
      ),
    },
    {
      title: 'Employee',
      dataIndex: 'name',
      key: 'name',
      render: (n: string, r: PayrollItem) => (
        <div>
          <div style={{ fontWeight: 700, color: '#0F172A', fontSize: 13.5 }}>{n}</div>
          <div style={{ fontSize: 11.5, color: '#64748B' }}>{r.department}</div>
        </div>
      ),
    },
    {
      title: 'Month',
      dataIndex: 'month',
      key: 'month',
      render: (m: string) => <Tag color="blue" style={{ fontWeight: 650 }}>{m}</Tag>,
    },
    {
      title: 'Entry Mode',
      dataIndex: 'entryType',
      key: 'entryType',
      render: (type: string) => {
        const isManual = type === 'Manual Entry';
        return (
          <Tag
            color={isManual ? 'purple' : 'cyan'}
            style={{
              fontWeight: 750,
              borderRadius: 12,
              padding: '2px 9px',
              border: isManual ? '1px solid #C4B5FD' : '1px solid #A5F3FC',
            }}
          >
            {isManual ? '✏️ Manual Entry' : '⚙️ Automatic'}
          </Tag>
        );
      },
    },
    {
      title: 'Gross Salary',
      render: (_: any, r: PayrollItem) => (
        <span style={{ fontWeight: 700, color: '#1E293B' }}>
          ₹{(r.grossSalary || (r.basicSalary + r.hra + r.allowances)).toLocaleString()}
        </span>
      ),
    },
    {
      title: 'Total Deductions',
      render: (_: any, r: PayrollItem) => (
        <span style={{ color: '#EF4444', fontWeight: 700 }}>
          -₹{(r.totalDeductions || (r.pfDeduction + r.taxDeduction)).toLocaleString()}
        </span>
      ),
    },
    {
      title: 'Net In-Hand Salary',
      dataIndex: 'netPayable',
      key: 'netPayable',
      render: (v: number) => (
        <span style={{ fontWeight: 800, color: '#059669', fontSize: 14 }}>
          ₹{v.toLocaleString()}
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (st: string) => {
        const color =
          st === 'Disbursed'
            ? 'green'
            : st === 'Processed'
            ? 'blue'
            : st === 'Pending Approval'
            ? 'gold'
            : 'default';
        return <Tag color={color} style={{ fontWeight: 750 }}>{st}</Tag>;
      },
    },
    {
      title: 'Actions',
      key: 'action',
      render: (_: any, r: PayrollItem) => (
        <Space size={6}>
          <Button
            size="small"
            icon={<FileText size={13} />}
            onClick={() => setSelectedPayslip(r)}
            style={{ borderRadius: 6, fontWeight: 650 }}
          >
            Payslip
          </Button>
          <Button size='small' icon={<Edit size={13} />} onClick={() => handleOpenManualEntry(r)} style={{ borderRadius: 6, fontWeight: 650 }}>Manual Salary</Button>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: '4px 0' }}>
      <PageHeader
        title="Salary & Payroll Management Suite"
        subtitle="Comprehensive automated & manual salary computation, allowances, statutory PF/ESI, tax deductions, and bank disbursement."
        extra={
          <Space wrap>
            <Button
              icon={<Clock size={15} color="#059669" />}
              onClick={handleSyncAttendance}
              style={{ fontWeight: 650, borderRadius: 8, borderColor: '#A7F3D0', color: '#047857' }}
            >
              Sync Attendance
            </Button>
            <Button
              icon={<Download size={15} />}
              onClick={() => {
                const approvedRows = payrollList.filter((p) => p.status === 'Processed' || p.status === 'Disbursed');
                if (!approvedRows.length) {
                  message.warning('No Approved/Processed payroll records available for bank transfer. Approve batches first.');
                  return;
                }
                const headers = ['Employee ID', 'Employee Name', 'Department', 'Month', 'Payment Mode', 'Net Payable (INR)', 'Transfer Status'];
                const csvLines = [
                  headers.join(','),
                  ...approvedRows.map((r) =>
                    [r.empId, r.name, r.department, r.month, 'NEFT', r.netPayable, 'Pending']
                      .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
                      .join(','),
                  ),
                ];
                const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `bank-transfer-${(approvedRows[0]?.month || 'payroll').replace(/\s+/g, '-')}.csv`;
                a.click();
                URL.revokeObjectURL(url);
                message.success(`Generated bank transfer file for ${approvedRows.length} approved employee(s).`);
              }}
              style={{ borderRadius: 8 }}
            >
              Bank Transfer File
            </Button>
            <Button onClick={handleApproveBatch} style={{ borderRadius: 8, fontWeight: 600 }}>
              Approve Batches
            </Button>

            {/* PROMINENT MANUAL SALARY ENTRY BUTTON */}
            <Button
              type="primary"
              icon={<Edit size={15} />}
              onClick={() => handleOpenManualEntry()}
              style={{
                backgroundColor: '#0F172A',
                borderColor: '#0F172A',
                borderRadius: 8,
                fontWeight: 750,
                boxShadow: '0 4px 14px rgba(15, 23, 42, 0.25)',
              }}
            >
              Manual Salary Entry
            </Button>

            {/* RUN MONTHLY PAYROLL BUTTON */}
            <Button
              type="primary"
              icon={<Calculator size={15} />}
              style={{
                backgroundColor: '#2f5bea',
                borderColor: '#2f5bea',
                borderRadius: 8,
                fontWeight: 750,
                boxShadow: '0 4px 14px rgba(47, 91, 234, 0.25)',
              }}
              onClick={() => setIsProcessModal(true)}
            >
              Run Monthly Payroll
            </Button>
          </Space>
        }
      />

      {/* KPI Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        {[
          {
            title: 'Total Net Payroll',
            val: `₹${totalPayrollAmt.toLocaleString()}`,
            sub: 'Current cycle payable',
            bg: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
            border: '#BFDBFE',
            iconBg: '#2563EB',
            valColor: '#0F172A',
            icon: CreditCard,
          },
          {
            title: 'Disbursed Accounts',
            val: `${disbursedCount} Accounts`,
            sub: 'Completed payouts',
            bg: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
            border: '#A7F3D0',
            iconBg: '#10B981',
            valColor: '#065F46',
            icon: CheckCircle,
          },
          {
            title: 'Awaiting Approval',
            val: `${pendingCount} Accounts`,
            sub: 'Pending batch sign-off',
            bg: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
            border: '#FDE68A',
            iconBg: '#F59E0B',
            valColor: '#92400E',
            icon: Clock,
          },
          {
            title: 'Statutory PF / Tax / ESI',
            val: `₹${totalStatutory.toLocaleString()}`,
            sub: 'Total statutory deductions',
            bg: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)',
            border: '#DDD6FE',
            iconBg: '#7C3AED',
            valColor: '#4C1D95',
            icon: Calculator,
          },
        ].map((k) => {
          const IconComp = k.icon;
          return (
            <Col xs={24} sm={12} lg={6} key={k.title}>
              <Card
                variant="borderless"
                style={{
                  borderRadius: 14,
                  background: k.bg,
                  border: `1px solid ${k.border}`,
                  boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)',
                  position: 'relative',
                  overflow: 'hidden',
                }}
                styles={{ body: { padding: '16px 18px' } }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: k.iconBg,
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.12)',
                    }}
                  >
                    <IconComp size={20} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>{k.title}</div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: k.valColor, lineHeight: 1.2, marginTop: 2 }}>{k.val}</div>
                    <div style={{ fontSize: 11.5, fontWeight: 600, color: '#64748B', marginTop: 2 }}>{k.sub}</div>
                  </div>
                </div>
                <IconComp
                  size={52}
                  style={{
                    position: 'absolute',
                    right: 10,
                    bottom: -8,
                    opacity: 0.09,
                    color: k.iconBg,
                    pointerEvents: 'none',
                  }}
                />
              </Card>
            </Col>
          );
        })}
      </Row>

      {/* Main Payroll Tabs Card */}
      <Card
        variant='borderless'
        style={{
          borderRadius: 16,
          boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
          border: '1px solid #E2E8F0',
        }}
      >
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          tabBarGutter={24}
          items={[
            { key: 'overview', label: `Monthly Payroll Roster (${payrollList.length})` },
            {
              key: 'pending-approvals',
              label: `Pending Salary Approvals (${pendingSalaries.filter((s) => s.approvalStatus === 'PENDING_APPROVAL').length})`,
            },
            { key: 'components', label: 'Salary Components & Allowances' },
            { key: 'loans', label: 'Advances & Loans' },
            { key: 'statutory', label: 'Tax & Statutory PF/ESI' },
          ]}
        />

        {activeTab === 'pending-approvals' ? (
          <div>
            <Table
              className="deep-purple-table"
              rowKey="key"
              dataSource={pendingSalaries}
              pagination={{ pageSize: 8 }}
              scroll={{ x: 'max-content' }}
              columns={[
                { title: 'Employee ID', dataIndex: 'employeeId', key: 'employeeId', render: (v: string) => <Text strong style={{ color: '#2563EB' }}>{v}</Text> },
                { title: 'Employee Name', dataIndex: 'employeeName', key: 'employeeName', render: (v: string) => <strong>{v}</strong> },
                { title: 'Department', dataIndex: 'department', key: 'department' },
                { title: 'Designation', dataIndex: 'designation', key: 'designation' },
                { title: 'Basic Salary', dataIndex: 'basicSalary', key: 'basicSalary', render: (v: number) => `₹${Number(v || 0).toLocaleString('en-IN')}` },
                { title: 'Monthly Gross', dataIndex: 'monthlyGross', key: 'monthlyGross', render: (v: number) => <strong>₹{Number(v || 0).toLocaleString('en-IN')}</strong> },
                { title: 'Annual CTC', dataIndex: 'annualCtc', key: 'annualCtc', render: (v: number) => `₹${Number(v || 0).toLocaleString('en-IN')}` },
                { title: 'Submitted Date', dataIndex: 'submittedDate', key: 'submittedDate' },
                {
                  title: 'Approval Status',
                  dataIndex: 'approvalStatus',
                  key: 'approvalStatus',
                  render: (s: string) => (
                    <Tag color={s === 'APPROVED' ? 'green' : s === 'REJECTED' ? 'red' : 'orange'}>{s}</Tag>
                  ),
                },
                {
                  title: 'Actions',
                  key: 'actions',
                  render: (_: any, r: any) =>
                    r.approvalStatus === 'PENDING_APPROVAL' ? (
                      <Space>
                        <Button size="small" type="primary" onClick={() => handleApproveSalary(r)}>
                          Approve
                        </Button>
                        <Button size="small" danger onClick={() => setRejectTarget(r)}>
                          Reject
                        </Button>
                      </Space>
                    ) : (
                      <Text type="secondary">{r.rejectionReason || 'Processed'}</Text>
                    ),
                },
              ]}
            />
            <Modal
              title={rejectTarget ? `Reject Salary — ${rejectTarget.employeeName}` : 'Reject Salary'}
              open={!!rejectTarget}
              onCancel={() => {
                setRejectTarget(null);
                setRejectReason('');
              }}
              onOk={handleConfirmRejectSalary}
              okText="Confirm Reject"
              okButtonProps={{ danger: true }}
            >
              <Input.TextArea
                rows={3}
                placeholder="Enter mandatory rejection reason..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            </Modal>
          </div>
        ) : activeTab === 'overview' ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <Space>
                <Tag color="cyan" onClick={() => setEntryFilter((p) => (p === 'Automatic' ? 'all' : 'Automatic'))} style={{ fontWeight: 700, borderRadius: 12, cursor: 'pointer', border: entryFilter === 'Automatic' ? '1.5px solid #0891B2' : undefined }}>
                  ⚙️ Auto Payroll: {payrollList.filter((p) => p.entryType === 'Automatic').length}
                </Tag>
                <Tag color="purple" onClick={() => setEntryFilter((p) => (p === 'Manual Entry' ? 'all' : 'Manual Entry'))} style={{ fontWeight: 700, borderRadius: 12, cursor: 'pointer', border: entryFilter === 'Manual Entry' ? '1.5px solid #7C3AED' : undefined }}>
                  ✏️ Manual Entry: {payrollList.filter((p) => p.entryType === 'Manual Entry').length}
                </Tag>
              </Space>
              <Text type="secondary" style={{ fontSize: 12.5 }}>
                Showing <strong>{payrollList.length}</strong> payroll records
              </Text>
            </div>
            <Table
              dataSource={entryFilter === 'all' ? payrollList : payrollList.filter((p) => p.entryType === entryFilter)}
              columns={columns}
              pagination={{ pageSize: 8, showSizeChanger: true }}
              scroll={{ x: 1100 }}
            />
          </div>
        ) : activeTab === 'components' ? (
          <div style={{ padding: '16px 0' }}>
            <Table
              dataSource={[
                { key: '1', component: 'Basic Salary', type: 'Earning', calcRule: '50% of CTC', taxable: 'Yes' },
                { key: '2', component: 'House Rent Allowance (HRA)', type: 'Earning', calcRule: '40% of Basic', taxable: 'Exemption eligible' },
                { key: '3', component: 'Special & Travel Allowance', type: 'Earning', calcRule: 'Fixed Monthly Allowance', taxable: 'Yes' },
                { key: '4', component: 'Overtime Allowance (OT)', type: 'Earning', calcRule: 'Calculated from Attendance Logs', taxable: 'Yes' },
                { key: '5', component: 'Performance Bonus', type: 'Earning', calcRule: 'Variable / Discretionary', taxable: 'Yes' },
                { key: '6', component: 'Provident Fund (Employee PF)', type: 'Deduction', calcRule: '12% of Basic Salary', taxable: 'Deductible' },
                { key: '7', component: 'Employee State Insurance (ESI)', type: 'Deduction', calcRule: '0.75% of Gross for Gross < ₹21,000', taxable: 'Statutory' },
                { key: '8', component: 'Professional Tax (PT)', type: 'Deduction', calcRule: 'Slab-based state statutory', taxable: 'State Deductible' },
              ]}
              columns={[
                { title: 'Salary Component', dataIndex: 'component', key: 'component', render: (t: string) => <strong>{t}</strong> },
                { title: 'Component Type', dataIndex: 'type', key: 'type', render: (t: string) => <Tag color={t === 'Earning' ? 'green' : 'red'}>{t}</Tag> },
                { title: 'Computation Rule', dataIndex: 'calcRule', key: 'calcRule' },
                { title: 'Tax Impact', dataIndex: 'taxable', key: 'taxable' },
              ]}
              pagination={false}
            />
          </div>
        ) : activeTab === 'loans' ? (
          <div style={{ padding: '16px 0' }}>
            <Table
              dataSource={[
                { key: '1', emp: 'Murugan K.', loanType: 'Festival Advance', amount: '₹25,000', emi: '₹5,000 / mo', balance: '₹10,000', status: 'Active EMI' },
                { key: '2', emp: 'Vikram Seth', loanType: 'Emergency Relocation Loan', amount: '₹50,000', emi: '₹10,000 / mo', balance: '₹0 (Closed)', status: 'Closed' },
              ]}
              columns={[
                { title: 'Employee', dataIndex: 'emp', key: 'emp', render: (t: string) => <strong>{t}</strong> },
                { title: 'Loan Category', dataIndex: 'loanType', key: 'loanType' },
                { title: 'Sanctioned Amount', dataIndex: 'amount', key: 'amount' },
                { title: 'Monthly Deduction (EMI)', dataIndex: 'emi', key: 'emi' },
                { title: 'Remaining Balance', dataIndex: 'balance', key: 'balance' },
                { title: 'Status', dataIndex: 'status', key: 'status', render: (st: string) => <Tag color={st.includes('Active') ? 'processing' : 'default'}>{st}</Tag> },
              ]}
              pagination={false}
            />
          </div>
        ) : (
          <div style={{ padding: '16px 0' }}>
            <Table
              dataSource={[
                { key: '1', authority: 'EPFO (Provident Fund)', filingFreq: 'Monthly on 15th', totalStaff: '38 Employees', lastFiling: 'Paid (Oct 2026)', challanId: 'EPFO-TN-992144' },
                { key: '2', authority: 'ESIC (Employee State Insurance)', filingFreq: 'Monthly on 15th', totalStaff: '16 Eligible Employees', lastFiling: 'Paid (Oct 2026)', challanId: 'ESI-CH-481902' },
                { key: '3', authority: 'TDS Salary (Form 24Q)', filingFreq: 'Quarterly', totalStaff: '22 Taxable Employees', lastFiling: 'Filed (Q2 2026)', challanId: 'TDS-2026-Q2-019' },
              ]}
              columns={[
                { title: 'Statutory Body', dataIndex: 'authority', key: 'authority', render: (t: string) => <strong>{t}</strong> },
                { title: 'Filing Frequency', dataIndex: 'filingFreq', key: 'filingFreq' },
                { title: 'Enrolled Coverage', dataIndex: 'totalStaff', key: 'totalStaff' },
                { title: 'Filing Status', dataIndex: 'lastFiling', key: 'lastFiling', render: (s: string) => <Tag color="green">{s}</Tag> },
                { title: 'Reference Challan #', dataIndex: 'challanId', key: 'challanId' },
              ]}
              pagination={false}
            />
          </div>
        )}
      </Card>

      {/* ==================================================================== */}
      {/* MODAL 1: PREMIUM MANUAL SALARY ENTRY MODAL                           */}
      {/* ==================================================================== */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                backgroundColor: '#EEF2FF',
                color: '#4F46E5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Edit size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 17, color: '#0F172A' }}>
                {editingRecord ? 'Edit Manual Salary Record' : 'Manual Salary Entry'}
              </div>
              <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
                Enter customized salary components, earnings, overtime, and statutory deductions
              </div>
            </div>
          </div>
        }
        open={isManualModalOpen}
        onCancel={() => {
          setIsManualModalOpen(false);
          setEditingRecord(null);
        }}
        width={760}
        footer={[
          <Button
            key="cancel"
            onClick={() => {
              setIsManualModalOpen(false);
              setEditingRecord(null);
            }}
          >
            Cancel
          </Button>,
          <Button
            key="draft"
            icon={<Save size={14} />}
            onClick={() => handleSaveManualSalary('Draft')}
            style={{ fontWeight: 650, borderRadius: 8 }}
          >
            Save as Draft
          </Button>,
          <Button
            key="submit"
            type="primary"
            icon={<Send size={14} />}
            onClick={() => handleSaveManualSalary('Pending Approval')}
            style={{
              backgroundColor: '#4F46E5',
              borderColor: '#4F46E5',
              fontWeight: 750,
              borderRadius: 8,
              boxShadow: '0 4px 12px rgba(79, 70, 229, 0.3)',
            }}
          >
            Submit for Approval
          </Button>,
        ]}
      >
        <Form
          form={manualForm}
          layout="vertical"
          onValuesChange={handleFormValuesChange}
          style={{ marginTop: 16 }}
        >
          {/* Top Row: Employee & Salary Month */}
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label={<span style={{ fontWeight: 700, color: '#0F172A' }}>Select Employee</span>}
                name="empId"
                rules={[{ required: true, message: 'Please select an employee' }]}
              >
                <Select
                  placeholder="Select employee..."
                  onChange={handleEmployeeSelect}
                  disabled={!!editingRecord}
                  showSearch
                  optionFilterProp="label"
                  options={AVAILABLE_EMPLOYEES.map((emp) => ({
                    value: emp.id,
                    label: `${emp.name} (${emp.id}) - ${emp.dept}`,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label={<span style={{ fontWeight: 700, color: '#0F172A' }}>Salary Month</span>}
                name="month"
                rules={[{ required: true, message: 'Please select month' }]}
              >
                <Select
                  options={[
                    { value: 'November 2026', label: 'November 2026' },
                    { value: 'December 2026', label: 'December 2026' },
                    { value: 'October 2026', label: 'October 2026' },
                    { value: 'January 2027', label: 'January 2027' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Department" name="department">
                <Input placeholder="Department" readOnly style={{ backgroundColor: '#F8FAFC' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Reason / Remarks for Manual Entry" name="remarks">
                <Input placeholder="E.g., Mid-month increment, relocation adjustment" />
              </Form.Item>
            </Col>
          </Row>

          {/* Section 1: Earnings */}
          <div
            style={{
              backgroundColor: '#F0FDF4',
              border: '1px solid #BBF7D0',
              borderRadius: 12,
              padding: '14px 18px',
              marginBottom: 16,
            }}
          >
            <div style={{ fontWeight: 800, color: '#166534', fontSize: 13.5, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>=Ø°Ü Earnings Components</span>
            </div>
            <Row gutter={14}>
              <Col span={8}>
                <Form.Item
                  label={<span style={{ fontWeight: 650, fontSize: 12 }}>Basic Salary (₹)</span>}
                  name="basicSalary"
                  rules={[{ required: true, message: 'Required' }]}
                >
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    placeholder="50000"
                    formatter={(value) => `₹ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(value) => value!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item
                  label={<span style={{ fontWeight: 650, fontSize: 12 }}>HRA (₹)</span>}
                  name="hra"
                >
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    placeholder="20000"
                    formatter={(value) => `₹ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(value) => value!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item
                  label={<span style={{ fontWeight: 650, fontSize: 12 }}>Special Allowances (₹)</span>}
                  name="allowances"
                >
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    placeholder="10000"
                    formatter={(value) => `₹ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(value) => value!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={14}>
              <Col span={12}>
                <Form.Item
                  label={<span style={{ fontWeight: 650, fontSize: 12 }}>Overtime (OT) Pay (₹)</span>}
                  name="overtime"
                >
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    placeholder="0"
                    formatter={(value) => `₹ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(value) => value!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label={<span style={{ fontWeight: 650, fontSize: 12 }}>Bonus / Incentives (₹)</span>}
                  name="bonus"
                >
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    placeholder="0"
                    formatter={(value) => `₹ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(value) => value!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
            </Row>
          </div>

          {/* Section 2: Deductions */}
          <div
            style={{
              backgroundColor: '#FEF2F2',
              border: '1px solid #FECACA',
              borderRadius: 12,
              padding: '14px 18px',
              marginBottom: 16,
            }}
          >
            <div style={{ fontWeight: 800, color: '#991B1B', fontSize: 13.5, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>=ØáÞþ Statutory & Advance Deductions</span>
            </div>
            <Row gutter={14}>
              <Col span={8}>
                <Form.Item
                  label={<span style={{ fontWeight: 650, fontSize: 12 }}>Provident Fund (PF) (₹)</span>}
                  name="pfDeduction"
                >
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    placeholder="0"
                    formatter={(value) => `₹ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(value) => value!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item
                  label={<span style={{ fontWeight: 650, fontSize: 12 }}>ESI Deduction (₹)</span>}
                  name="esiDeduction"
                >
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    placeholder="0"
                    formatter={(value) => `₹ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(value) => value!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item
                  label={<span style={{ fontWeight: 650, fontSize: 12 }}>TDS Income Tax (₹)</span>}
                  name="taxDeduction"
                >
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    placeholder="0"
                    formatter={(value) => `₹ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(value) => value!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={14}>
              <Col span={12}>
                <Form.Item
                  label={<span style={{ fontWeight: 650, fontSize: 12 }}>Salary Advance / Loan EMI (₹)</span>}
                  name="advanceDeduction"
                >
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    placeholder="0"
                    formatter={(value) => `₹ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(value) => value!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label={<span style={{ fontWeight: 650, fontSize: 12 }}>Other Deductions / Loss of Pay (₹)</span>}
                  name="otherDeductions"
                >
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    placeholder="0"
                    formatter={(value) => `₹ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(value) => value!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
            </Row>
          </div>

          {/* Section 3: Live Auto Calculation Summary Banner */}
          <div
            style={{
              background: 'linear-gradient(135deg, #1E1B4B 0%, #312E81 100%)',
              borderRadius: 14,
              padding: '18px 22px',
              color: '#FFFFFF',
              boxShadow: '0 8px 24px -4px rgba(49, 46, 129, 0.3)',
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.2fr', gap: 16, alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 11.5, color: '#A5B4FC', fontWeight: 600, textTransform: 'uppercase' }}>
                  Gross Earnings
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#34D399', marginTop: 2 }}>
                  ₹{calcValues.grossSalary.toLocaleString()}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11.5, color: '#A5B4FC', fontWeight: 600, textTransform: 'uppercase' }}>
                  Total Deductions
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#F87171', marginTop: 2 }}>
                  -₹{calcValues.totalDeductions.toLocaleString()}
                </div>
              </div>

              <div
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  padding: '10px 16px',
                  borderRadius: 10,
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  textAlign: 'right',
                }}
              >
                <div style={{ fontSize: 11.5, color: '#E0E7FF', fontWeight: 600, textTransform: 'uppercase' }}>
                  Net Take-Home Pay
                </div>
                <div style={{ fontSize: 24, fontWeight: 900, color: '#FFFFFF', marginTop: 2 }}>
                  ₹{calcValues.netPay.toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        </Form>
      </Modal>

      {/* ==================================================================== */}
      {/* MODAL 2: EXECUTE MONTHLY PAYROLL CYCLE MODAL                          */}
      {/* ==================================================================== */}
      <Modal
        title="Execute Monthly Payroll Cycle"
        open={isProcessModal}
        onCancel={() => setIsProcessModal(false)}
        footer={null}
      >
        <Form form={processForm} layout="vertical" onFinish={handleProcessPayroll}>
          <Form.Item label="Payroll Cycle Month" name="month" initialValue="November 2026" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'November 2026', label: 'November 2026' },
                { value: 'December 2026', label: 'December 2026' },
              ]}
            />
          </Form.Item>
          <Form.Item label="Branch Coverage" name="branch" initialValue="All Branches">
            <Select
              options={[
                { value: 'All Branches', label: 'All Branches (Consolidated)' },
                { value: 'Chennai HQ', label: 'Chennai HQ only' },
              ]}
            />
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
            <Button onClick={() => setIsProcessModal(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" style={{ backgroundColor: '#6E56CF', borderColor: '#6E56CF' }}>
              Initiate Computation
            </Button>
          </div>
        </Form>
      </Modal>

      {/* ==================================================================== */}
      {/* MODAL 3: PAYSLIP VIEW & DOWNLOAD MODAL                               */}
      {/* ==================================================================== */}
      <Modal
        title="Employee Official Payslip"
        open={!!selectedPayslip}
        onCancel={() => setSelectedPayslip(null)}
        footer={[
          <Button key="close" onClick={() => setSelectedPayslip(null)}>
            Close
          </Button>,
          <Button
            key="print"
            type="primary"
            icon={<Printer size={14} />}
            style={{ backgroundColor: '#2563EB', borderColor: '#1D4ED8', fontWeight: 700, borderRadius: 8 }}
            onClick={() => message.success('Payslip PDF downloaded successfully!')}
          >
            Print / Download PDF
          </Button>,
        ]}
        width={650}
      >
        {selectedPayslip && (() => {
          const gross = selectedPayslip.grossSalary || (selectedPayslip.basicSalary + selectedPayslip.hra + selectedPayslip.allowances + selectedPayslip.overtime + selectedPayslip.bonus);
          const totalDed = selectedPayslip.totalDeductions || (selectedPayslip.pfDeduction + selectedPayslip.esiDeduction + selectedPayslip.taxDeduction + selectedPayslip.advanceDeduction + selectedPayslip.otherDeductions);
          const lineItems = [
            { desc: 'Basic Salary', type: 'Earning', amt: selectedPayslip.basicSalary, isDed: false },
            { desc: 'House Rent Allowance (HRA)', type: 'Earning', amt: selectedPayslip.hra, isDed: false },
            { desc: 'Special & Conveyance Allowances', type: 'Earning', amt: selectedPayslip.allowances, isDed: false },
            ...(selectedPayslip.overtime > 0 ? [{ desc: 'Approved Overtime Pay', type: 'Earning', amt: selectedPayslip.overtime, isDed: false }] : []),
            ...(selectedPayslip.bonus > 0 ? [{ desc: 'Performance Bonus / Incentive', type: 'Earning', amt: selectedPayslip.bonus, isDed: false }] : []),
            { desc: 'Provident Fund (PF)', type: 'Deduction', amt: selectedPayslip.pfDeduction, isDed: true },
            ...(selectedPayslip.esiDeduction > 0 ? [{ desc: 'Employee State Insurance (ESI)', type: 'Deduction', amt: selectedPayslip.esiDeduction, isDed: true }] : []),
            { desc: 'Income Tax (TDS)', type: 'Deduction', amt: selectedPayslip.taxDeduction, isDed: true },
            ...(selectedPayslip.advanceDeduction > 0 ? [{ desc: 'Salary Advance / Loan Recovery', type: 'Deduction', amt: selectedPayslip.advanceDeduction, isDed: true }] : []),
            ...(selectedPayslip.otherDeductions > 0 ? [{ desc: 'Other Approved Deductions', type: 'Deduction', amt: selectedPayslip.otherDeductions, isDed: true }] : []),
          ];

          return (
            <div style={{ background: '#F8FAFC', borderRadius: 14, overflow: 'hidden', border: '1px solid #E2E8F0' }}>
              {/* Top Curved Navy/Royal Blue Header */}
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
                    <div style={{ fontSize: 15, fontWeight: 800 }}>{selectedPayslip.name} ({selectedPayslip.empId})</div>
                    <div style={{ fontSize: 12, opacity: 0.88 }}>{selectedPayslip.department}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 24, fontSize: 12 }}>
                    <div>
                      <div style={{ opacity: 0.78, fontSize: 11 }}>Pay Period</div>
                      <div style={{ fontWeight: 700 }}>{selectedPayslip.month}</div>
                    </div>
                    <div>
                      <div style={{ opacity: 0.78, fontSize: 11 }}>Entry Mode</div>
                      <div style={{ fontWeight: 700 }}>{selectedPayslip.entryType}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating White Table Header Card */}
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

              {/* Itemized Rows */}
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
                      {item.isDed ? `-₹${item.amt.toLocaleString()}` : `₹${item.amt.toLocaleString()}`}
                    </span>
                  </div>
                ))}
              </div>

              {/* Bottom Two-Column Summary */}
              <div style={{ padding: '14px 24px 18px' }}>
                <Row gutter={16} align="bottom">
                  <Col xs={24} sm={13}>
                    <div style={{ border: '1px solid #CBD5E1', borderRadius: 12, padding: '12px 14px', background: '#FFFFFF', fontSize: 11.5 }}>
                      <div style={{ fontWeight: 800, color: '#1E293B', marginBottom: 6 }}>PAYMENT METHOD</div>
                      <div style={{ color: '#475569' }}>Mode: <strong>NEFT Bank Transfer</strong></div>
                      <div style={{ color: '#475569' }}>Account Name: <strong>{selectedPayslip.name}</strong></div>
                      <div style={{ fontWeight: 800, color: '#1E293B', marginTop: 10, marginBottom: 4 }}>NOTES & REMARKS</div>
                      <div style={{ color: '#64748B' }}>
                        {selectedPayslip.remarks || 'Salary credited as per approved monthly payroll cycle and company policy.'}
                      </div>
                    </div>
                  </Col>
                  <Col xs={24} sm={11}>
                    <div style={{ paddingLeft: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
                        <span style={{ color: '#64748B' }}>Gross Earnings</span>
                        <strong>₹{gross.toLocaleString()}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 10 }}>
                        <span style={{ color: '#64748B' }}>Total Deductions</span>
                        <strong style={{ color: '#EF4444' }}>-₹{totalDed.toLocaleString()}</strong>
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
                        <span>₹{selectedPayslip.netPayable.toLocaleString()}</span>
                      </div>
                      <div style={{ textAlign: 'center', marginTop: 18, borderTop: '1px solid #CBD5E1', paddingTop: 4, fontSize: 11, color: '#64748B' }}>
                        Authorised Signatory
                      </div>
                    </div>
                  </Col>
                </Row>
              </div>

              {/* Bottom Curved Navy Footer Pill */}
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
    </div>
  );
};
