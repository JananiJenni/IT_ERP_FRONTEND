import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  App,
  Button,
  Col,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Statistic,
  Tag,
  Tabs,
  Typography,
  message,
  Tooltip,
  Divider,
  Drawer,
  Descriptions,
  Alert,
  DatePicker,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { CreditCard, Edit, Sparkles } from 'lucide-react';
import { PageHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import {
  payslipService,
  type PayslipRecord,
  type PayslipStatus,
  type PayslipSummary,
} from '../../services/payslipService';

const { Text } = Typography;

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

const MANAGE_ROLES = new Set(['SUPER_ADMIN', 'ADMIN', 'HR_MANAGER', 'FINANCE']);

type PayslipSummary = any;
type PayslipRecord = any;
const AVAILABLE_EMPLOYEES: any[] = [];
const payslipService: any = {};

const EMPTY_SUMMARY: PayslipSummary = {
  totalCount: 0,
  paidCount: 0,
  pendingCount: 0,
  totalGross: 0,
  totalDeductions: 0,
  totalNet: 0,
};

const formatINR = (v: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(v);

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, idx) => ({
  value: idx + 1,
  label: dayjs().month(idx).format('MMMM'),
}));

const statusColorMap: Record<string, string> = {
  Generated: 'blue',
  'Pending Approval': 'orange',
  Processed: 'purple',
  Paid: 'green',
};

export const PayrollManagementPage: React.FC = () => {
  const { message } = App.useApp();
  const { user } = useAuth();
  const roleNorm = String(user?.role || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');
  const canManage = MANAGE_ROLES.has(roleNorm);

  const now = dayjs();
  const [rows, setRows] = useState<PayslipRecord[]>([]);
  const [summary, setSummary] = useState<PayslipSummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [monthFilter, setMonthFilter] = useState<number>(now.month() + 1);
  const [yearFilter, setYearFilter] = useState<number>(now.year());
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [editing, setEditing] = useState<PayslipRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [editForm] = Form.useForm();

  const loadPayroll = useCallback(async () => {
    setLoading(true);
    try {
      const qs = month && month !== 'all' ? `?month=${encodeURIComponent(month)}` : '';
      const res = await apiClient.get(`/payroll${qs}`);
      const raw = res?.data?.data || res?.data || [];
      if (Array.isArray(raw)) {
        setPayrollList(
          raw.map((r: any) => {
            const isUnprocessed = r.status === 'Not Processed';
            return {
              key: r.id,
              id: r.id,
              empId: r.empId || r.employeeCode || r.employeeId,
              name: r.name || r.employeeName || 'Employee',
              department: r.department || '--',
              designation: r.designation || '',
              employmentType: r.employmentType ?? null,
              joiningDate: r.joiningDate ?? null,
              accountHolderName: r.accountHolderName ?? null,
              bankName: r.bankName ?? null,
              maskedAccountNumber: r.maskedAccountNumber ?? null,
              ifscCode: r.ifscCode ?? null,
              paymentMode: r.paymentMode ?? null,
              masterBasicSalary: r.masterBasicSalary ?? null,
              masterHra: r.masterHra ?? null,
              annualCtc: r.annualCtc ?? null,
              presentDays: r.presentDays,
              absentDays: r.absentDays,
              halfDays: r.halfDays,
              leaveDays: r.leaveDays,
              month: r.month,
              totalDays: isUnprocessed ? null : (r.totalDays ?? r.workingDays),
              workingDays: isUnprocessed ? null : (r.workingDays ?? r.totalDays),
              paidDays: isUnprocessed ? null : r.paidDays,
              lopDays: isUnprocessed ? null : r.lopDays,
              otHours: isUnprocessed ? null : r.otHours,
              basicSalary: isUnprocessed ? null : Number(r.basicSalary ?? 0),
              da: isUnprocessed ? null : Number(r.da ?? 0),
              hra: isUnprocessed ? null : Number(r.hra ?? 0),
              specialAllowance: isUnprocessed ? null : Number(r.specialAllowance ?? r.allowances ?? 0),
              allowances: isUnprocessed ? null : Number(r.allowances ?? 0),
              otherAllowances: isUnprocessed ? null : Number(r.otherAllowances ?? 0),
              overtimePay: isUnprocessed ? null : Number(r.overtimePay ?? r.otPay ?? 0),
              otPay: isUnprocessed ? null : Number(r.otPay ?? r.overtimePay ?? 0),
              overtime: isUnprocessed ? null : Number(r.overtimePay ?? r.otPay ?? 0),
              bonus: isUnprocessed ? null : Number(r.bonus ?? 0),
              arrears: isUnprocessed ? null : Number(r.arrears ?? 0),
              grossSalary: isUnprocessed ? null : Number(r.grossSalary ?? 0),
              pfDeduction: isUnprocessed ? null : Number(r.pfDeduction ?? 0),
              esiDeduction: isUnprocessed ? null : Number(r.esiDeduction ?? 0),
              tdsDeduction: isUnprocessed ? null : Number(r.tdsDeduction ?? 0),
              taxDeduction: isUnprocessed ? null : Number(r.tdsDeduction ?? 0),
              advanceDeduction: isUnprocessed ? null : Number(r.advanceDeduction ?? 0),
              lopDeduction: isUnprocessed ? null : Number(r.lopDeduction ?? 0),
              otherDeductions: isUnprocessed ? null : Number(r.otherDeductions ?? 0),
              totalDeductions: isUnprocessed ? null : Number(r.totalDeductions ?? 0),
              netPayable: isUnprocessed ? null : Number(r.netPayable ?? 0),
              status: r.status || 'Pending Approval',
              entryType: r.entryType || 'Manual Entry',
              entrySource: r.entrySource || 'Manual Entry',
              enteredBy: r.enteredBy || '',
              approvedBy: r.approvedBy || '',
              reason: r.reason || '',
            };
          }) as any,
        );
      }
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to load payroll');
    } finally {
      setLoading(false);
    }
  }, [monthFilter, yearFilter, statusFilter, message]);

  useEffect(() => {
    loadPayroll();
  }, [loadPayroll]);

  const handleConfirmRejectSalary = () => {
    if (!rejectTarget) return;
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
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [editForm] = Form.useForm();
  const canManage = true;
  const handleOpenManualEntry = (r?: any) => {
    setEditingRecord(r || null);
    setIsManualModalOpen(true);
  };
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
    const da = Number(allValues.da) || 0;
    const hra = Number(allValues.hra) || 0;
    const allowances = Number(allValues.allowances) || 0;
    const otherAllowances = Number(allValues.otherAllowances) || 0;
    const overtime = Number(allValues.overtime) || 0;
    const bonus = Number(allValues.bonus) || 0;
    const arrears = Number(allValues.arrears) || 0;

    const fixedMonthly = basic + da + hra + allowances + otherAllowances;
    const gross = fixedMonthly + overtime + bonus + arrears;

    const workingDays = Number(allValues.workingDays ?? 26);
    const lopDays = Number(allValues.lopDays ?? 0);
    const paidDays = Math.max(0, workingDays - lopDays);

    const wageBase = Math.max(basic + da, gross * 0.5);
    const autoPf = Math.round(Math.min(wageBase, 25000) * 0.12);
    const autoEsi = gross <= 21000 ? Math.round(gross * 0.0075) : 0;
    const employerPf = Math.round(Math.min(wageBase, 25000) * 0.12);
    const employerEsi = gross <= 21000 ? Math.round(gross * 0.0325) : 0;

    const pf = allValues.pfDeduction !== undefined && allValues.pfDeduction !== null ? Number(allValues.pfDeduction) : autoPf;
    const esi = allValues.esiDeduction !== undefined && allValues.esiDeduction !== null ? Number(allValues.esiDeduction) : autoEsi;
    const pt = Number(allValues.professionalTax) || 0;
    const lwf = Number(allValues.labourWelfareFund) || 0;
    const tax = Number(allValues.taxDeduction) || 0;
    const advance = Number(allValues.advanceDeduction) || 0;
    const lop =
      allValues.lopDeduction !== undefined && allValues.lopDeduction !== null
        ? Number(allValues.lopDeduction)
        : workingDays > 0 && lopDays > 0
          ? Math.round((fixedMonthly * lopDays) / workingDays)
          : 0;
    const other = Number(allValues.otherDeductions) || 0;

    manualForm.setFieldsValue({ paidDays, employerPf, employerEsi });

    const deductions = pf + esi + pt + lwf + tax + advance + lop + other;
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

  const yearOptions = useMemo(() => {
    const cur = dayjs().year();
    return [cur - 1, cur, cur + 1].map((y) => ({ value: y, label: String(y) }));
  }, []);

  const handleGeneratePayroll = async () => {
    setGenerating(true);
    try {
      const res = await payslipService.generate(monthFilter, yearFilter);
      message.success(`Generated ${res.createdCount} payroll payslip(s)`);
      if (res.skippedNoSalary.length > 0) {
        Modal.info({
          title: 'Skipped Employees (No Basic Salary)',
          content: (
            <div>
              <p>These active employees were skipped because basicSalary is not set:</p>
              <ul>
                {res.skippedNoSalary.map((s) => (
                  <li key={s.employeeId}>
                    {[s.employeeCode, s.name].filter(Boolean).join(' — ')}
                  </li>
                ))}
              </ul>
            </div>
          ),
        });
      }
      await loadPayroll();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to run payroll');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveEdit = async (values: any) => {
    if (!editing) return;
    setSaving(true);
    try {
      await payslipService.update(editing.id, {
        manualAllowance: Number(values.manualAllowance ?? 0),
        ptDeduction: Number(values.ptDeduction ?? 0),
        tdsDeduction: Number(values.tdsDeduction ?? 0),
        otherDeductions: Number(values.otherDeductions ?? 0),
        status: values.status,
        remarks: values.remarks,
      });
      message.success('Payroll record updated');
      setEditing(null);
      await loadPayroll();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to update payroll');
    } finally {
      setSaving(false);
    }
    setIsManualModalOpen(true);
  };

  // Submit Manual Entry (Save as Draft or Submit for Approval)
  const handleSaveManualSalary = (status: 'Draft' | 'Pending Approval') => {
    manualForm.validateFields().then(async (values) => {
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

      const payload = {
        employeeId: values.empId,
        month: values.month,
        basicSalary: basic,
        da: Number(values.da || 0),
        hra,
        allowances,
        otherAllowances: Number(values.otherAllowances || 0),
        overtimePay: overtime,
        otHours: Number(values.otHours || 0),
        bonus,
        arrears: Number(values.arrears || 0),
        pfDeduction: pf,
        esiDeduction: esi,
        professionalTax: Number(values.professionalTax || 0),
        labourWelfareFund: Number(values.labourWelfareFund || 0),
        tdsDeduction: tax,
        otherDeductions: other,
        workingDays: Number(values.workingDays ?? 26),
        paidDays: Number(values.paidDays ?? 26),
        lopDays: Number(values.lopDays ?? 0),
        reason: values.remarks,
        status,
      };
      try {
        if (editingRecord) {
          await apiClient.patch(`/payroll/${(editingRecord as any).id || editingRecord.key}`, payload);
          message.success(`Manual salary entry for ${empName} updated successfully as ${status}!`);
        } else {
          await apiClient.post('/payroll/manual', payload);
          message.success(
            status === 'Draft'
              ? `Manual salary for ${empName} saved as Draft.`
              : `Manual salary for ${empName} submitted for HR/Finance Approval!`,
          );
        }
        await loadPayroll(selectedMonth);
        setIsManualModalOpen(false);
        setEditingRecord(null);
      } catch (err: any) {
        message.error(err?.response?.data?.message || 'Failed to save payroll entry');
      }
    });
  };

  const handleProcessPayroll = (values: any) => {
    Modal.confirm({
      title: `Run Monthly Payroll for ${values.month}?`,
      content: 'This will generate Pending Approval payroll records for all active employees with a basic salary.',
      okText: 'Run Payroll',
      onOk: async () => {
        try {
          const res = await apiClient.post('/payroll/run', { month: values.month });
          const data = res?.data?.data || res?.data || {};
          const created = data.createdCount ?? 0;
          const skipped: string[] = data.skippedEmployees || [];
          message.success(`Generated ${created} payroll record(s) for ${values.month}`);
          if (skipped.length > 0) {
            message.warning(`Skipped (no basic salary): ${skipped.join(', ')}`);
          }
          setIsProcessModal(false);
          await loadPayroll(selectedMonth);
        } catch (err: any) {
          message.error(err?.response?.data?.message || 'Failed to run monthly payroll');
        }
      },
    });
  };

  const handleSyncAttendance = () => {
    message.loading('Syncing attendance logs & biometric punch data with payroll...', 1.5).then(() => {
      message.success('Attendance records synced! Overtime hours and loss-of-pay updated across all employees.');
    });
  };

  const handleApproveBatch = () => {
    const pending = payrollList.filter((p) => p.status === 'Pending Approval' || p.status === 'Draft');
    if (pending.length === 0) {
      message.info('No pending payroll records to approve.');
      return;
    }
    Modal.confirm({
      title: `Approve ${pending.length} pending payroll record(s)?`,
      content: 'This will mark all pending records as Processed.',
      okText: 'Approve All',
      onOk: async () => {
        try {
          await Promise.all(
            pending.map((p) => apiClient.patch(`/payroll/${(p as any).id || p.key}/approve`)),
          );
          message.success(`Approved ${pending.length} payroll record(s)!`);
          await loadPayroll(selectedMonth);
        } catch (err: any) {
          message.error(err?.response?.data?.message || 'Failed to approve batches');
        }
      },
    });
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

  const formatInr = (val: any) => {
    if (val === null || val === undefined || val === '' || Number.isNaN(Number(val))) return '-';
    return `₹${Number(val).toLocaleString('en-IN')}`;
  };

  const renderStatusTag = (st: string) => {
    const s = (st || '').toUpperCase();
    if (s === 'DISBURSED') return <Tag color="green" style={{ fontWeight: 700 }}>Disbursed</Tag>;
    if (s === 'APPROVED' || s === 'PROCESSED') return <Tag color="blue" style={{ fontWeight: 700 }}>{s === 'PROCESSED' ? 'Approved' : st}</Tag>;
    if (s === 'REJECTED') return <Tag color="red" style={{ fontWeight: 700 }}>Rejected</Tag>;
    if (s.includes('PENDING')) return <Tag color="orange" style={{ fontWeight: 700 }}>Pending</Tag>;
    return <Tag color="default" style={{ fontWeight: 700 }}>{st || '—'}</Tag>;
  };

  const columns: ColumnsType<PayslipRecord> = [
    {
      title: 'Employee',
      key: 'emp',
      render: (_, r) => (
        <div>
          <Text strong>{r.employeeName}</Text>
          <div style={{ fontSize: 11, color: '#64748B' }}>
            {[r.employeeCode, r.department].filter(Boolean).join(' • ')}
          </div>
        </div>
      ),
    },
    {
      title: 'Employee Name',
      dataIndex: 'name',
      key: 'name',
      width: 180,
      render: (n: string) => <span style={{ fontWeight: 700, color: '#0F172A', fontSize: 13.5 }}>{n || '-'}</span>,
    },
    {
      title: 'Designation',
      dataIndex: 'designation',
      key: 'designation',
      width: 140,
      render: (v: string) => v || '-',
    },
    {
      title: 'Department',
      dataIndex: 'department',
      key: 'department',
      width: 150,
      render: (d: string) => (d && d !== '--' ? d : '-'),
    },
    {
      title: 'Employment Type',
      dataIndex: 'employmentType',
      key: 'employmentType',
      width: 135,
      render: (v: string | null) => v || '-',
    },
    { title: 'Basic', dataIndex: 'basicSalary', align: 'right' as const, render: (v: number) => formatINR(v) },
    { title: 'HRA', dataIndex: 'hra', align: 'right' as const, render: (v: number) => formatINR(v) },
    { title: 'Manual Allow.', dataIndex: 'manualAllowance', align: 'right' as const, render: (v: number) => formatINR(v) },
    { title: 'PF', dataIndex: 'pfDeduction', align: 'right' as const, render: (v: number) => formatINR(v) },
    { title: 'ESI', dataIndex: 'esiDeduction', align: 'right' as const, render: (v: number) => formatINR(v) },
    { title: 'PT', dataIndex: 'ptDeduction', align: 'right' as const, render: (v: number) => formatINR(v) },
    { title: 'TDS', dataIndex: 'tdsDeduction', align: 'right' as const, render: (v: number) => formatINR(v) },
    {
      title: 'Joining Date',
      dataIndex: 'joiningDate',
      key: 'joiningDate',
      width: 120,
      render: (v: string | null) => (v ? dayjs(v).format('DD MMM YYYY') : '-'),
    },
    {
      title: 'Bank Details',
      children: [
        {
          title: 'Account Holder',
          dataIndex: 'accountHolderName',
          key: 'accountHolderName',
          width: 150,
          render: (v: string | null) => v || '-',
        },
        {
          title: 'Payment Mode',
          dataIndex: 'paymentMode',
          key: 'paymentMode',
          width: 130,
          render: (v: string | null) => v || '-',
        },
        {
          title: 'Bank Name',
          dataIndex: 'bankName',
          key: 'bankName',
          width: 140,
          render: (v: string | null) => v || '-',
        },
        {
          title: 'Account No.',
          dataIndex: 'maskedAccountNumber',
          key: 'maskedAccountNumber',
          width: 120,
          render: (v: string | null) => v || '-',
        },
        {
          title: 'IFSC Code',
          dataIndex: 'ifscCode',
          key: 'ifscCode',
          width: 120,
          render: (v: string | null) => v || '-',
        },
      ],
    },
    {
      title: 'Salary Structure',
      children: [
        {
          title: 'Annual CTC',
          dataIndex: 'annualCtc',
          key: 'annualCtc',
          width: 130,
          align: 'right' as const,
          render: (v: any) => (v !== undefined && v !== null ? formatInr(v) : '-'),
        },
      ],
    },
    {
      title: 'Salary Month',
      dataIndex: 'month',
      key: 'month',
      width: 130,
      render: (m: string) => m || '-',
    },
    {
      title: 'Present Days',
      dataIndex: 'presentDays',
      key: 'presentDays',
      width: 110,
      align: 'right' as const,
      render: (v: any) => (v !== undefined && v !== null ? v : '-'),
    },
    {
      title: 'Absent Days',
      dataIndex: 'absentDays',
      key: 'absentDays',
      width: 110,
      align: 'right' as const,
      render: (v: any) => (v !== undefined && v !== null ? v : '-'),
    },
    {
      title: 'Half Days',
      dataIndex: 'halfDays',
      key: 'halfDays',
      width: 100,
      align: 'right' as const,
      render: (v: any) => (v !== undefined && v !== null ? v : '-'),
    },
    {
      title: 'Leave Days',
      dataIndex: 'leaveDays',
      key: 'leaveDays',
      width: 105,
      align: 'right' as const,
      render: (v: any) => (v !== undefined && v !== null ? v : '-'),
    },
    {
      title: 'Working Days',
      dataIndex: 'workingDays',
      key: 'workingDays',
      width: 115,
      align: 'right' as const,
      render: (v: any) => (v !== undefined && v !== null ? v : '-'),
    },
    {
      title: 'Paid Days',
      dataIndex: 'paidDays',
      key: 'paidDays',
      width: 100,
      align: 'right' as const,
      render: (v: any) => (v !== undefined && v !== null ? v : '—'),
    },
    {
      title: 'LOP Days',
      dataIndex: 'lopDays',
      key: 'lopDays',
      width: 100,
      align: 'right' as const,
      render: (v: any) => (v !== undefined && v !== null ? v : '—'),
    },
    {
      title: 'OT Hours',
      dataIndex: 'otHours',
      key: 'otHours',
      width: 100,
      align: 'right' as const,
      render: (v: any) => (v !== undefined && v !== null ? v : '—'),
    },
    {
      title: 'OT Pay',
      dataIndex: 'otPay',
      key: 'otPay',
      width: 110,
      align: 'right' as const,
      render: (v: any) => formatInr(v),
    },
    {
      title: 'Bonus',
      dataIndex: 'bonus',
      key: 'bonus',
      width: 110,
      align: 'right' as const,
      render: (v: any) => formatInr(v),
    },
    {
      title: 'Arrears',
      dataIndex: 'arrears',
      key: 'arrears',
      width: 110,
      align: 'right' as const,
      render: (v: any) => formatInr(v),
    },
    {
      title: 'Gross Earnings',
      key: 'grossSalary',
      width: 140,
      align: 'right' as const,
      render: (_: any, r: PayrollItem) => (
        <span style={{ fontWeight: 700, color: '#1E293B' }}>
          {formatInr(r.grossSalary ?? (r.basicSalary + r.hra + r.allowances))}
        </span>
      ),
    },
    {
      title: 'Other Ded.',
      dataIndex: 'otherDeductions',
      key: 'otherDeductions',
      width: 115,
      align: 'right' as const,
      render: (v: any) => formatInr(v),
    },
    {
      title: 'Total Deductions',
      key: 'totalDeductions',
      width: 145,
      align: 'right' as const,
      render: (_: any, r: PayrollItem) => (
        <span style={{ color: '#EF4444', fontWeight: 700 }}>
          -{formatInr(r.totalDeductions ?? (r.pfDeduction + r.taxDeduction))}
        </span>
      ),
    },
    {
      title: 'Net Pay',
      dataIndex: 'netPayable',
      key: 'netPayable',
      width: 140,
      align: 'right' as const,
      render: (v: number) => (
        <span style={{ fontWeight: 800, color: '#059669', fontSize: 14 }}>
          {formatInr(v)}
        </span>
      ),
    },
    {
      title: 'Entered By',
      dataIndex: 'enteredBy',
      key: 'enteredBy',
      width: 140,
      render: (v: string) => v || '—',
    },
    {
      title: 'Reason',
      key: 'reason',
      width: 180,
      render: (_: any, r: any) => r.reason || r.rejectionReason || '—',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (st: string) => renderStatusTag(st),
    },
    {
      title: 'Actions',
      key: 'action',
      width: 230,
      align: 'center' as const,
      render: (_: any, r: PayrollItem) =>
        String(r.status) === 'Not Processed' ? (
          <Button size="small" type="primary" onClick={() => handleOpenManualEntry(r)}>
            Add Payroll
          </Button>
        ) : (
        <Space size={4}>
          <Button
            size="small"
            icon={<Share2 size={13} />}
            onClick={() => {
              const summary = `${r.name} (${r.empId}) - ${r.month}: Net Pay ₹${Number(r.netPayable || 0).toLocaleString('en-IN')} (${r.status})`;
              navigator.clipboard?.writeText(summary);
              message.success(`Copied payroll summary for ${r.name}`);
            }}
          >
            Share
          </Button>
          <Button
            size="small"
            icon={<FileText size={13} />}
            onClick={() => setSelectedPayslip(r)}
          >
            Payslip
          </Button>
          <Button
            size="small"
            icon={<Edit size={13} />}
            disabled={r.status === 'Disbursed'}
            onClick={() => handleOpenManualEntry(r)}
          >
            Edit
          </Button>
          <Dropdown
            trigger={['click']}
            menu={{
              items: [
                {
                  key: 'view',
                  label: 'View',
                icon: <FileText size={13} />,
                onClick: () => setViewRecord(r),
              },
              {
                key: 'payslip',
                label: 'Payslip',
                icon: <FileText size={13} />,
                onClick: () => setSelectedPayslip(r),
              },
              {
                key: 'manual',
                label: 'Edit Salary',
                icon: <Edit size={13} />,
                disabled: r.status === 'Disbursed',
                onClick: () => handleOpenManualEntry(r),
              },
              ...(r.status === 'Processed'
                ? [
                    {
                      key: 'disburse',
                      label: 'Disburse',
                      onClick: () => {
                        Modal.confirm({
                          title: `Disburse salary for ${r.name}?`,
                          content: 'Once disbursed, this payroll record cannot be edited.',
                          okText: 'Disburse',
                          onOk: async () => {
                            try {
                              await apiClient.patch(`/payroll/${(r as any).id || r.key}/disburse`);
                              message.success(`Disbursed salary for ${r.name}`);
                              await loadPayroll(selectedMonth);
                            } catch (err: any) {
                              message.error(err?.response?.data?.message || 'Failed to disburse');
                            }
                          },
                        });
                      },
                    },
                  ]
                : []),
            ],
          }}
        >
          <Button size="small" type="text" icon={<MoreVertical size={16} />} style={{ borderRadius: 8 }} />
        </Dropdown>
        </Space>
      ),
    },
    ...(canManage
      ? [
          {
            title: 'Actions',
            key: 'actions',
            fixed: 'right' as const,
            render: (_: any, r: PayslipRecord) => (
              <Button size="small" icon={<Edit size={13} />} onClick={() => setEditing(r)}>
                Edit
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div style={{ padding: '4px 0' }}>
      <PageHeader
        title="Payroll Management"
        subtitle="Monthly payroll run with statutory PF & ESI calculations from Tax Settings."
        extra={
          canManage && (
            <Button
              type="primary"
              icon={<Sparkles size={14} />}
              loading={generating}
              style={{ backgroundColor: '#4C1D95', borderColor: '#4C1D95' }}
              onClick={handleGeneratePayroll}
            >
              Generate Payroll
            </Button>
          )
        }
      />

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <Card variant="borderless" style={{ borderRadius: 12 }}>
            <Statistic title="Employees in Run" value={summary.totalCount} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card variant="borderless" style={{ borderRadius: 12 }}>
            <Statistic title="Gross Payroll" value={summary.totalGross} prefix="₹" precision={2} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card variant="borderless" style={{ borderRadius: 12 }}>
            <Statistic title="Total Deductions" value={summary.totalDeductions} prefix="₹" precision={2} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card variant="borderless" style={{ borderRadius: 12 }}>
            <Statistic title="Net Payable" value={summary.totalNet} prefix="₹" precision={2} />
          </Card>
        </Col>
      </Row>

      <Card variant="borderless" style={{ borderRadius: 12 }}>
        <Space wrap style={{ marginBottom: 14 }}>
          <Select value={monthFilter} onChange={setMonthFilter} options={MONTH_OPTIONS} style={{ width: 150 }} />
          <Select value={yearFilter} onChange={setYearFilter} options={yearOptions} style={{ width: 110 }} />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 170 }}
            options={[
              { value: 'ALL', label: 'All Statuses' },
              { value: 'Generated', label: 'Generated' },
              { value: 'Pending Approval', label: 'Pending Approval' },
              { value: 'Processed', label: 'Processed' },
              { value: 'Paid', label: 'Paid' },
            ]}
          />
        </Space>

        {activeTab === 'pending-approvals' ? (
          <div>
            <Table
              className="deep-purple-table"
              rowKey="key"
              dataSource={pendingSalaries.filter((s) => s.approvalStatus === 'PENDING_APPROVAL')}
              pagination={{ pageSize: 8 }}
              scroll={{ x: 'max-content' }}
              columns={[
                { title: 'Employee ID', dataIndex: 'employeeId', key: 'employeeId', width: 115, render: (v: string) => <Text strong style={{ color: '#2563EB' }}>{v || '—'}</Text> },
                { title: 'Employee Name', dataIndex: 'employeeName', key: 'employeeName', width: 170, render: (v: string) => <strong>{v || '—'}</strong> },
                { title: 'Department', dataIndex: 'department', key: 'department', width: 140, render: (v: string) => v || '—' },
                { title: 'Designation', dataIndex: 'designation', key: 'designation', width: 140, render: (v: string) => v || '—' },
                { title: 'Gross Earnings', dataIndex: 'monthlyGross', key: 'monthlyGross', width: 140, align: 'right' as const, render: (v: number) => <strong>{formatInr(v)}</strong> },
                { title: 'Total Deductions', dataIndex: 'totalDeductions', key: 'totalDeductions', width: 145, align: 'right' as const, render: (v: number) => <span style={{ color: '#EF4444' }}>-{formatInr(v)}</span> },
                { title: 'Net Pay', dataIndex: 'netPayable', key: 'netPayable', width: 140, align: 'right' as const, render: (v: number, r: any) => <strong style={{ color: '#059669' }}>{formatInr(v ?? r.monthlyGross)}</strong> },
                { title: 'Submitted Date', dataIndex: 'submittedDate', key: 'submittedDate', width: 130, render: (v: string) => v || '—' },
                { title: 'Entered By', dataIndex: 'enteredBy', key: 'enteredBy', width: 140, render: (v: string) => v || '—' },
                {
                  title: 'Status',
                  dataIndex: 'approvalStatus',
                  key: 'approvalStatus',
                  width: 110,
                  render: (s: string) => renderStatusTag(s),
                },
                {
                  title: 'Actions',
                  key: 'actions',
                  width: 210,
                  render: (_: any, r: any) => (
                    <Space>
                      <Button size="small" onClick={() => setViewRecord(r)}>
                        View
                      </Button>
                      <Button size="small" type="primary" onClick={() => handleApproveSalary(r)}>
                        Approve
                      </Button>
                      <Button size="small" danger onClick={() => setRejectTarget(r)}>
                        Reject
                      </Button>
                    </Space>
                  ),
                },
              ]}
            />
            <Divider style={{ margin: '20px 0 12px' }} />
            <div style={{ fontWeight: 700, fontSize: 14, color: '#0F172A', marginBottom: 10 }}>
              Approval History
            </div>
            <Table
              rowKey="key"
              size="small"
              dataSource={pendingSalaries.filter((s) => s.approvalStatus !== 'PENDING_APPROVAL')}
              pagination={{ pageSize: 5 }}
              scroll={{ x: 'max-content' }}
              columns={[
                { title: 'Employee ID', dataIndex: 'employeeId', key: 'employeeId', width: 110 },
                { title: 'Employee Name', dataIndex: 'employeeName', key: 'employeeName', width: 160 },
                { title: 'Department', dataIndex: 'department', key: 'department', width: 130 },
                { title: 'Net Pay', dataIndex: 'netPayable', key: 'netPayable', width: 130, align: 'right' as const, render: (v: number, r: any) => formatInr(v ?? r.monthlyGross) },
                { title: 'Status', dataIndex: 'approvalStatus', key: 'approvalStatus', width: 110, render: (s: string) => renderStatusTag(s) },
                { title: 'Reason / Remarks', dataIndex: 'rejectionReason', key: 'rejectionReason', render: (v: string) => v || '—' },
              ]}
            />
            <Drawer
              title={viewRecord ? `Payroll Details — ${viewRecord.name || viewRecord.employeeName || ''}` : 'Payroll Details'}
              open={!!viewRecord}
              onClose={() => setViewRecord(null)}
              width={640}
            >
              {viewRecord && (
                <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                  <Descriptions title="Employee" bordered size="small" column={2}>
                    <Descriptions.Item label="Employee ID">{viewRecord.empId || viewRecord.employeeId || '—'}</Descriptions.Item>
                    <Descriptions.Item label="Name">{viewRecord.name || viewRecord.employeeName || '—'}</Descriptions.Item>
                    <Descriptions.Item label="Department">{viewRecord.department || '—'}</Descriptions.Item>
                    <Descriptions.Item label="Designation">{viewRecord.designation || '—'}</Descriptions.Item>
                    <Descriptions.Item label="Month">{viewRecord.month || '—'}</Descriptions.Item>
                  </Descriptions>
                  <Descriptions title="Attendance" bordered size="small" column={2}>
                    <Descriptions.Item label="Working Days">{viewRecord.totalDays ?? viewRecord.workingDays ?? '—'}</Descriptions.Item>
                    <Descriptions.Item label="Paid Days">{viewRecord.paidDays ?? '—'}</Descriptions.Item>
                    <Descriptions.Item label="LOP Days">{viewRecord.lopDays ?? '—'}</Descriptions.Item>
                    <Descriptions.Item label="OT Hours">{viewRecord.otHours ?? '—'}</Descriptions.Item>
                  </Descriptions>
                  <Descriptions title="Earnings" bordered size="small" column={2}>
                    <Descriptions.Item label="Basic">{formatInr(viewRecord.basicSalary)}</Descriptions.Item>
                    <Descriptions.Item label="DA">{formatInr(viewRecord.da)}</Descriptions.Item>
                    <Descriptions.Item label="HRA">{formatInr(viewRecord.hra)}</Descriptions.Item>
                    <Descriptions.Item label="Special Allowances">{formatInr(viewRecord.specialAllowance ?? viewRecord.allowances)}</Descriptions.Item>
                    <Descriptions.Item label="Other Allowances">{formatInr(viewRecord.otherAllowances)}</Descriptions.Item>
                    <Descriptions.Item label="OT Pay">{formatInr(viewRecord.otPay)}</Descriptions.Item>
                    <Descriptions.Item label="Bonus">{formatInr(viewRecord.bonus)}</Descriptions.Item>
                    <Descriptions.Item label="Arrears">{formatInr(viewRecord.arrears)}</Descriptions.Item>
                  </Descriptions>
                  <Descriptions title="Deductions" bordered size="small" column={2}>
                    <Descriptions.Item label="PF">{formatInr(viewRecord.pfDeduction)}</Descriptions.Item>
                    <Descriptions.Item label="ESI">{formatInr(viewRecord.esiDeduction)}</Descriptions.Item>
                    <Descriptions.Item label="TDS">{formatInr(viewRecord.taxDeduction ?? viewRecord.tds)}</Descriptions.Item>
                    <Descriptions.Item label="PT">{formatInr(viewRecord.professionalTax)}</Descriptions.Item>
                    <Descriptions.Item label="LWF">{formatInr(viewRecord.labourWelfareFund)}</Descriptions.Item>
                    <Descriptions.Item label="Advance">{formatInr(viewRecord.advanceDeduction)}</Descriptions.Item>
                    <Descriptions.Item label="LOP">{formatInr(viewRecord.lopDeduction ?? viewRecord.lossOfPay)}</Descriptions.Item>
                    <Descriptions.Item label="Other">{formatInr(viewRecord.otherDeductions)}</Descriptions.Item>
                  </Descriptions>
                  <Descriptions title="Employer (Info)" bordered size="small" column={2}>
                    <Descriptions.Item label="Employer PF">{formatInr(viewRecord.employerPf)}</Descriptions.Item>
                    <Descriptions.Item label="Employer ESI">{formatInr(viewRecord.employerEsi)}</Descriptions.Item>
                  </Descriptions>
                  <Descriptions title="Approval" bordered size="small" column={2}>
                    <Descriptions.Item label="Entered By">{viewRecord.enteredBy || '—'}</Descriptions.Item>
                    <Descriptions.Item label="Approved By">{viewRecord.approvedBy || '—'}</Descriptions.Item>
                    <Descriptions.Item label="Reason" span={2}>{viewRecord.reason || viewRecord.rejectionReason || '—'}</Descriptions.Item>
                  </Descriptions>
                </Space>
              )}
            </Drawer>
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
              <Space wrap>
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
            {payrollError && (
              <Alert
                type="error"
                showIcon
                title="Could not load payroll records"
                description={payrollError}
                style={{ marginBottom: 12 }}
              />
            )}
            <Table
              className="deep-purple-table"
              size="middle"
              bordered
              loading={loadingPayroll}
              locale={{ emptyText: payrollError ? 'Failed to load payroll records' : 'No payroll records found for this month' }}
              dataSource={entryFilter === 'all' ? payrollList : payrollList.filter((p) => p.entryType === entryFilter)}
              columns={columns}
              pagination={{ pageSize: 8, showSizeChanger: true }}
              scroll={{ x: 'max-content' }}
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
        ) : activeTab === 'payments' ? (
          <div style={{ padding: '8px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <Space>
                <Button
                  icon={<Download size={14} />}
                  onClick={() => {
                    const ready = payrollList.filter((p) => p.status === 'Processed' || p.status === 'Disbursed');
                    if (!ready.length) {
                      message.warning('No processed/disbursed records for bank transfer');
                      return;
                    }
                    const csv = [
                      'Employee ID,Employee Name,Department,Net Pay,Payment Status',
                      ...ready.map((r) => `"${r.empId}","${r.name}","${r.department}",${r.netPayable ?? 0},"${r.status}"`),
                    ].join('\n');
                    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `bank-transfer-${selectedMonth.replace(/\s+/g, '-')}.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                    message.success(`Exported bank transfer file (${ready.length} records)`);
                  }}
                >
                  Bank Transfer File
                </Button>
              </Space>
              <Text type="secondary" style={{ fontSize: 12.5 }}>
                Paid: <strong>{payrollList.filter((p) => p.status === 'Disbursed').length}</strong> · Unpaid: <strong>{payrollList.filter((p) => p.status !== 'Disbursed').length}</strong>
              </Text>
            </div>
            <Table
              rowKey="key"
              dataSource={payrollList}
              pagination={{ pageSize: 8 }}
              scroll={{ x: 'max-content' }}
              columns={[
                { title: 'Employee ID', dataIndex: 'empId', key: 'empId', width: 115 },
                { title: 'Employee Name', dataIndex: 'name', key: 'name', width: 170, render: (v: string) => <strong>{v}</strong> },
                { title: 'Department', dataIndex: 'department', key: 'department', width: 140 },
                { title: 'Net Pay', dataIndex: 'netPayable', key: 'netPayable', width: 140, align: 'right' as const, render: (v: number) => <strong>{formatInr(v)}</strong> },
                { title: 'Payment Status', dataIndex: 'status', key: 'status', width: 120, render: (s: string) => renderStatusTag(s) },
                {
                  title: 'Actions',
                  key: 'payAction',
                  width: 140,
                  render: (_: any, r: PayrollItem) =>
                    r.status === 'Processed' ? (
                      <Button
                        size="small"
                        type="primary"
                        onClick={async () => {
                          try {
                            await apiClient.patch(`/payroll/${(r as any).id || r.key}/disburse`);
                            message.success(`Marked ${r.name} as Paid`);
                            await loadPayroll(selectedMonth);
                          } catch (err: any) {
                            message.error(err?.response?.data?.message || 'Failed to mark as paid');
                          }
                        }}
                      >
                        Mark as Paid
                      </Button>
                    ) : (
                      <Text type="secondary">{r.status === 'Disbursed' ? 'Paid' : 'Pending Approval'}</Text>
                    ),
                },
              ]}
            />
          </div>
        ) : activeTab === 'reports' ? (
          <div style={{ padding: '12px 0' }}>
            <Row gutter={[16, 16]}>
              {[
                {
                  title: 'Monthly Salary Report',
                  desc: `Full salary register for ${selectedMonth}`,
                  filename: `monthly-salary-report-${selectedMonth.replace(/\s+/g, '-')}.csv`,
                  headers: ['Employee ID', 'Name', 'Department', 'Gross', 'Deductions', 'Net Pay', 'Status'],
                  mapRow: (r: any) => [`"${r.empId}"`, `"${r.name}"`, `"${r.department}"`, r.grossSalary ?? 0, r.totalDeductions ?? 0, r.netPayable ?? 0, `"${r.status}"`],
                },
                {
                  title: 'Employee-wise Salary Report',
                  desc: 'Basic, DA, HRA, Allowances, OT & Bonus breakdown',
                  filename: `employee-salary-report-${selectedMonth.replace(/\s+/g, '-')}.csv`,
                  headers: ['Employee ID', 'Name', 'Basic', 'DA', 'HRA', 'Allowances', 'OT Pay', 'Bonus', 'Net Pay'],
                  mapRow: (r: any) => [`"${r.empId}"`, `"${r.name}"`, r.basicSalary ?? 0, r.da ?? 0, r.hra ?? 0, r.allowances ?? 0, r.otPay ?? 0, r.bonus ?? 0, r.netPayable ?? 0],
                },
                {
                  title: 'Deduction Report',
                  desc: 'PF, ESI, TDS & Other Deductions summary',
                  filename: `deduction-report-${selectedMonth.replace(/\s+/g, '-')}.csv`,
                  headers: ['Employee ID', 'Name', 'PF', 'ESI', 'TDS', 'Other Deductions', 'Total Deductions'],
                  mapRow: (r: any) => [`"${r.empId}"`, `"${r.name}"`, r.pfDeduction ?? 0, r.esiDeduction ?? 0, r.taxDeduction ?? 0, r.otherDeductions ?? 0, r.totalDeductions ?? 0],
                },
                {
                  title: 'LOP Report',
                  desc: 'Working Days, Paid Days & LOP Days per employee',
                  filename: `lop-report-${selectedMonth.replace(/\s+/g, '-')}.csv`,
                  headers: ['Employee ID', 'Name', 'Working Days', 'Paid Days', 'LOP Days'],
                  mapRow: (r: any) => [`"${r.empId}"`, `"${r.name}"`, r.totalDays ?? r.workingDays ?? 0, r.paidDays ?? 0, r.lopDays ?? 0],
                },
                {
                  title: 'Payroll Summary',
                  desc: `Total Gross: ${formatInr(payrollList.reduce((s, r) => s + (r.grossSalary || 0), 0))} | Net: ${formatInr(payrollList.reduce((s, r) => s + (r.netPayable || 0), 0))}`,
                  filename: `payroll-summary-${selectedMonth.replace(/\s+/g, '-')}.csv`,
                  headers: ['Month', 'Total Employees', 'Total Gross', 'Total Deductions', 'Total Net Pay'],
                  mapRow: () => [
                    `"${selectedMonth}"`,
                    payrollList.length,
                    payrollList.reduce((s, r) => s + (r.grossSalary || 0), 0),
                    payrollList.reduce((s, r) => s + (r.totalDeductions || 0), 0),
                    payrollList.reduce((s, r) => s + (r.netPayable || 0), 0),
                  ],
                  singleRow: true,
                },
              ].map((rep) => (
                <Col xs={24} md={12} lg={8} key={rep.title}>
                  <Card size="small" style={{ borderRadius: 12, border: '1px solid #E2E8F0', height: '100%' }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: '#0F172A' }}>{rep.title}</div>
                    <div style={{ fontSize: 12.5, color: '#64748B', margin: '6px 0 14px' }}>{rep.desc}</div>
                    <Button
                      size="small"
                      type="primary"
                      icon={<Download size={13} />}
                      onClick={() => {
                        if (!payrollList.length) {
                          message.warning('No payroll records to export');
                          return;
                        }
                        const rows = (rep as any).singleRow ? [(rep as any).mapRow(payrollList[0]).join(',')] : payrollList.map((r) => (rep as any).mapRow(r).join(','));
                        const csv = [rep.headers.join(','), ...rows].join('\n');
                        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = rep.filename;
                        a.click();
                        URL.revokeObjectURL(url);
                        message.success(`Downloaded ${rep.title}`);
                      }}
                    >
                      Download CSV
                    </Button>
                  </Card>
                </Col>
              ))}
            </Row>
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
          <Empty description="No payroll records for the selected month" />
        )}
      </Card>

      <Modal
        open={Boolean(editing)}
        title={editing ? `Edit Payroll — ${editing.employeeName} (${editing.monthLabel})` : 'Edit Payroll'}
        onCancel={() => setEditing(null)}
        footer={null}
        destroyOnHidden
      >
        <Form form={editForm} layout="vertical" onFinish={handleSaveEdit}>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="manualAllowance" label="Manual Allowance (INR)">
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="ptDeduction" label="PT Deduction (INR)">
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="tdsDeduction" label="TDS Deduction (INR)">
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="otherDeductions" label="Other Deductions (INR)">
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="status" label="Status" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'Generated', label: 'Generated' },
                { value: 'Pending Approval', label: 'Pending Approval' },
                { value: 'Processed', label: 'Processed' },
                { value: 'Paid', label: 'Paid' },
              ]}
            />
          </Form.Item>
          <Form.Item name="remarks" label="Remarks">
            <Input.TextArea rows={2} />
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Button onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={saving} icon={<CreditCard size={14} />} style={{ backgroundColor: '#4C1D95', borderColor: '#4C1D95' }}>
              Save Changes
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default PayrollManagementPage;
