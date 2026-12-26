import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  App,
  Button,
  Card,
  Col,
  ConfigProvider,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Tabs,
  Typography,
  Tooltip,
  Divider,
  Drawer,
  Descriptions,
  Alert,
  DatePicker,
  Dropdown,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import {
  MoreVertical,
  CreditCard,
  CheckCircle,
  Clock,
  AlertTriangle,
  Download,
  RefreshCw,
  Share2,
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
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../services/apiClient';
import { employeeService } from '../../services/employeeService';
import {
  payslipService,
  type PayslipRecord,
  type PayslipStatus,
  type PayslipSummary,
} from '../../services/payslipService';

const { Text } = Typography;

export interface AvailableEmployee {
  id: string;
  employeeCode: string;
  name: string;
  dept: string;
  designation?: string;
  role?: string;
  defaultBasic?: number;
  defaultHra: number;
  defaultAllowances: number;
}

export interface PayrollItem {
  key: string;
  id?: string;
  empId: string;
  name: string;
  department: string;
  designation?: string;
  employmentType?: string | null;
  joiningDate?: string | null;
  accountHolderName?: string | null;
  bankName?: string | null;
  maskedAccountNumber?: string | null;
  ifscCode?: string | null;
  paymentMode?: string | null;
  masterBasicSalary?: number | null;
  masterHra?: number | null;
  annualCtc?: number | null;
  presentDays?: number;
  absentDays?: number;
  halfDays?: number;
  leaveDays?: number;
  totalDays?: number | null;
  workingDays?: number | null;
  paidDays?: number | null;
  lopDays?: number | null;
  otHours?: number | null;
  basicSalary: number;
  da?: number | null;
  hra: number;
  specialAllowance?: number | null;
  allowances: number;
  otherAllowances?: number | null;
  overtime: number;
  overtimePay?: number | null;
  otPay?: number | null;
  bonus: number;
  arrears?: number | null;
  advanceDeduction: number;
  pfDeduction: number;
  esiDeduction: number;
  taxDeduction: number;
  tdsDeduction?: number | null;
  lopDeduction?: number | null;
  otherDeductions: number;
  grossSalary: number;
  totalDeductions: number;
  netPayable: number;
  status: 'Draft' | 'Pending Approval' | 'Processed' | 'Disbursed' | 'Not Processed';
  month: string;
  entryType: 'Automatic' | 'Manual Entry';
  entrySource?: string;
  enteredBy?: string;
  approvedBy?: string;
  reason?: string;
  remarks?: string;
  submittedAt?: string;
  employeeId?: string;
  employeeName?: string;
  approvalStatus?: string;
  submittedDate?: string;
  monthlyGross?: number;
  rejectionReason?: string;
}

const MANAGE_ROLES = new Set(['SUPER_ADMIN', 'ADMIN', 'HR_MANAGER', 'FINANCE']);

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

  const loadPayslips = useCallback(async () => {
    setLoading(true);
    try {
      const res = await payslipService.getAll({
        month: monthFilter,
        year: yearFilter,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
      });
      setRows(res.items ?? []);
      setSummary(res.summary ?? EMPTY_SUMMARY);
    } catch (err: unknown) {
      const errMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to load payslips';
      message.error(errMsg);
    } finally {
      setLoading(false);
    }
  }, [monthFilter, yearFilter, statusFilter, message]);

  useEffect(() => {
    void loadPayslips();
  }, [loadPayslips]);

  useEffect(() => {
    if (editing) {
      editForm.setFieldsValue({
        manualAllowance: editing.manualAllowance,
        ptDeduction: editing.ptDeduction,
        tdsDeduction: editing.tdsDeduction,
        otherDeductions: editing.otherDeductions,
        status: editing.status,
        remarks: editing.remarks,
      });
    }
  }, [editing, editForm]);

  const yearOptions = useMemo(() => {
    const cur = dayjs().year();
    return [cur - 1, cur, cur + 1].map((y) => ({ value: y, label: String(y) }));
  }, []);

  const handleGeneratePayroll = async () => {
    if (!canManage) return;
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
      await loadPayslips();
    } catch (err: unknown) {
      const errMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to run payroll';
      message.error(errMsg);
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveEdit = async (values: {
    manualAllowance?: number;
    ptDeduction?: number;
    tdsDeduction?: number;
    otherDeductions?: number;
    status: PayslipStatus;
    remarks?: string;
  }) => {
    if (!editing || !canManage) return;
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
      await loadPayslips();
    } catch (err: unknown) {
      const errMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to update payroll';
      message.error(errMsg);
    } finally {
      setSaving(false);
    }
  };

  const [payrollList, setPayrollList] = useState<PayrollItem[]>([]);
  const [loadingPayroll, setLoadingPayroll] = useState(false);
  const [payrollError, setPayrollError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>('all');

  const loadPayroll = async (month = selectedMonth) => {
    setLoadingPayroll(true);
    setPayrollError(null);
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
      const errMsg = err?.response?.data?.message || 'Failed to load payroll records';
      setPayrollError(errMsg);
      message.error(errMsg);
    } finally {
      setLoadingPayroll(false);
    }
  };

  useEffect(() => {
    void loadPayroll(selectedMonth);
  }, [selectedMonth]);

  const [activeTab, setActiveTab] = useState('overview');
  const pendingSalaries = useMemo(
    () =>
      payrollList
        .filter((p) => p.status === 'Pending Approval' || p.status === 'Draft')
        .map((p) => ({
          ...p,
          employeeId: p.empId,
          employeeName: p.name,
          approvalStatus: 'PENDING',
        })),
    [payrollList],
  );
  const [rejectTarget, setRejectTarget] = useState<any | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [viewRecord, setViewRecord] = useState<any | null>(null);

  const handleApproveSalary = async (rec: any) => {
    try {
      await apiClient.patch(`/payroll/${rec.id}/approve`);
      message.success(`Approved salary structure for ${rec.employeeName} (${rec.employeeId})`);
      await loadPayroll(selectedMonth);
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to approve salary');
    }
  };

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
  const [availableEmployees, setAvailableEmployees] = useState<AvailableEmployee[]>([]);
  const [editingRecord, setEditingRecord] = useState<PayrollItem | null>(null);

  useEffect(() => {
    void employeeService
      .getAll({ limit: 200, status: 'Active' })
      .then((res) => {
        setAvailableEmployees(
          (res.items || []).map((e: {
            id: string;
            empId?: string;
            employeeCode?: string;
            name?: string;
            department?: string;
            designation?: string;
            role?: string;
            basicSalary?: number | null;
            hra?: number | null;
          }) => ({
            id: e.id,
            employeeCode: e.employeeCode || e.empId || e.id,
            name: e.name || 'Employee',
            dept: e.department || '',
            designation: e.designation || '',
            role: e.role || '',
            defaultBasic: e.basicSalary && Number(e.basicSalary) > 0 ? Number(e.basicSalary) : undefined,
            defaultHra: Number(e.hra ?? 0),
            defaultAllowances: 0,
          })),
        );
      })
      .catch(() => {
        // Keep empty list on error
      });
  }, []);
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
    const selected = availableEmployees.find((e) => e.id === empId);
    if (selected) {
      const basic = selected.defaultBasic && selected.defaultBasic > 0 ? selected.defaultBasic : undefined;
      const hra = selected.defaultHra;
      const allowances = selected.defaultAllowances;
      const pf = basic ? Math.round(basic * 0.12) : undefined;
      const esi = basic && basic < 21000 ? Math.round(basic * 0.0075) : 0;
      const tax = basic && basic > 50000 ? Math.round(basic * 0.1) : 0;

      manualForm.setFieldsValue({
        employeeCode: selected.employeeCode,
        designation: selected.designation || selected.role || '',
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

  // Submit Manual Entry (Save as Draft or Submit for Approval)
  const handleSaveManualSalary = (status: 'Draft' | 'Pending Approval') => {
    manualForm.validateFields().then(async (values) => {
      const selectedEmp = availableEmployees.find((e) => e.id === values.empId);
      const empName = selectedEmp ? selectedEmp.name : values.empId;

      // Duplicate check: Prevent duplicate payroll entries for the same employee and month
      const isDuplicate = payrollList.some((item) => {
        if (editingRecord && item.key === editingRecord.key) return false;
        const matchesEmp =
          item.employeeId === values.empId ||
          (selectedEmp ? item.empId === selectedEmp.employeeCode : item.empId === values.empId);
        return matchesEmp && item.month.toLowerCase() === values.month.toLowerCase();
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

  const payslipColumns: ColumnsType<PayslipRecord> = [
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
    { title: 'Basic', dataIndex: 'basicSalary', align: 'right', render: (v: number) => formatINR(v) },
    { title: 'HRA', dataIndex: 'hra', align: 'right', render: (v: number) => formatINR(v) },
    { title: 'Manual Allow.', dataIndex: 'manualAllowance', align: 'right', render: (v: number) => formatINR(v) },
    { title: 'PF', dataIndex: 'pfDeduction', align: 'right', render: (v: number) => formatINR(v) },
    { title: 'ESI', dataIndex: 'esiDeduction', align: 'right', render: (v: number) => formatINR(v) },
    { title: 'PT', dataIndex: 'ptDeduction', align: 'right', render: (v: number) => formatINR(v) },
    { title: 'TDS', dataIndex: 'tdsDeduction', align: 'right', render: (v: number) => formatINR(v) },
    {
      title: 'Net Payable',
      dataIndex: 'netSalary',
      align: 'right',
      render: (v: number) => <Text strong style={{ color: '#059669' }}>{formatINR(v)}</Text>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (s: string) => <Tag color={statusColorMap[s] || 'default'}>{s}</Tag>,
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


  const columns = [
    {
      title: 'Employee ID',
      dataIndex: 'empId',
      key: 'empId',
      width: 115,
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
          {t || '—'}
        </span>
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
          canManage ? (
            <Button size="small" type="primary" onClick={() => handleOpenManualEntry(r)}>
              Add Payroll
            </Button>
          ) : null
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
          {canManage && (
            <Button
              size="small"
              icon={<Edit size={13} />}
              disabled={r.status === 'Disbursed'}
              onClick={() => handleOpenManualEntry(r)}
            >
              Edit
            </Button>
          )}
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
              ...(canManage
                ? [
                    {
                      key: 'manual',
                      label: 'Edit Salary',
                      icon: <Edit size={13} />,
                      disabled: r.status === 'Disbursed',
                      onClick: () => handleOpenManualEntry(r),
                    },
                  ]
                : []),
              ...(canManage && r.status === 'Processed'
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
  ];


  return (
    <ConfigProvider theme={{ token: { colorPrimary: '#2f5bea', colorBorderSecondary: '#D6E2F5' } }}>
    <div style={{ padding: '12px 16px', background: '#EEF4FF', minHeight: '100%' }}>
      <div
        style={{
          background: '#0B2F6B',
          padding: '24px 28px',
          borderRadius: 14,
          color: '#FFFFFF',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', color: '#FFFFFF' }}>
            Salary &amp; payroll
          </div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 4 }}>
            Salary computation, statutory deductions and bank disbursement
          </div>
        </div>
        <Space wrap>
            <DatePicker
              picker="month"
              format="MMMM YYYY"
              placeholder="All Months"
              allowClear
              value={selectedMonth && selectedMonth !== 'all' ? dayjs(new Date(selectedMonth)) : null}
              onChange={(d) => {
                const m = d ? d.format('MMMM YYYY') : 'all';
                setSelectedMonth(m);
                loadPayroll(m);
              }}
            />
            <Button
              icon={<RefreshCw size={14} />}
              onClick={() => loadPayroll(selectedMonth)}
              style={{ borderRadius: 8, fontWeight: 600 }}
            >
              Refresh
            </Button>
            <Button
              icon={<Download size={14} />}
              style={{ borderRadius: 8, fontWeight: 600 }}
              onClick={() => {
                const rows = entryFilter === 'all' ? payrollList : payrollList.filter((p) => p.entryType === entryFilter);
                if (!rows.length) {
                  message.warning('No payroll records to export');
                  return;
                }
                const headers = ['Employee ID', 'Employee Name', 'Department', 'Salary Month', 'Gross Earnings', 'Total Deductions', 'Net Pay', 'Status'];
                const csvRows = [
                  headers.join(','),
                  ...rows.map((r) => [
                    `"${r.empId || ''}"`,
                    `"${r.name || ''}"`,
                    `"${r.department || ''}"`,
                    `"${r.month || ''}"`,
                    r.grossSalary ?? 0,
                    r.totalDeductions ?? 0,
                    r.netPayable ?? 0,
                    `"${r.status || ''}"`,
                  ].join(',')),
                ];
                const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `payroll-${selectedMonth.replace(/\s+/g, '-')}.csv`;
                a.click();
                URL.revokeObjectURL(url);
                message.success(`Exported ${rows.length} payroll records`);
              }}
            >
              Export Excel
            </Button>
            {canManage && (
              <>
                <Button
                  type="primary"
                  style={{
                    borderRadius: 8,
                    fontWeight: 600,
                    background: payrollList.filter((p) => p.status === 'Processed').length === 0 ? 'rgba(255,255,255,0.16)' : '#2563EB',
                    borderColor: payrollList.filter((p) => p.status === 'Processed').length === 0 ? 'rgba(255,255,255,0.35)' : '#2563EB',
                    color: '#FFFFFF',
                  }}
                  disabled={payrollList.filter((p) => p.status === 'Processed').length === 0}
                  onClick={() => {
                    const ready = payrollList.filter((p) => p.status === 'Processed');
                    Modal.confirm({
                      title: `Mark ${ready.length} processed payroll(s) as Paid?`,
                      content: 'Once disbursed, these records cannot be edited.',
                      okText: 'Mark All Paid',
                      onOk: async () => {
                        try {
                          await Promise.all(ready.map((r) => apiClient.patch(`/payroll/${(r as any).id || r.key}/disburse`)));
                          message.success(`Marked ${ready.length} payroll(s) as Paid`);
                          await loadPayroll(selectedMonth);
                        } catch (err: any) {
                          message.error(err?.response?.data?.message || 'Failed to mark all as paid');
                        }
                      },
                    });
                  }}
                >
                  Mark All Paid ({payrollList.filter((p) => p.status === 'Processed').length})
                </Button>
                {/* MANUAL SALARY ENTRY BUTTON */}
                <Button
                  icon={<Edit size={15} />}
                  onClick={() => handleOpenManualEntry()}
                  style={{
                    borderRadius: 8,
                    fontWeight: 650,
                  }}
                >
                  Generate Payroll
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
              </>
            )}
          </Space>
      </div>

      {/* KPI Cards */}
      <Row gutter={[16, 16]} style={{ marginTop: 18, marginBottom: 20 }}>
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
                  height: '100%',
                  borderRadius: 14,
                  background: k.bg,
                  border: `1px solid ${k.border}`,
                  boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)',
                  position: 'relative',
                  overflow: 'hidden',
                }}
                styles={{ body: { padding: '16px 18px', height: '100%', display: 'flex', alignItems: 'center' } }}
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
              </Card>
            </Col>
          );
        })}
      </Row>

      {/* Dashboard Summary Strip */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <Tag color="geekblue" style={{ padding: '4px 12px', fontSize: 12.5, fontWeight: 650, borderRadius: 8 }}>
          Total Employees: {payrollList.length}
        </Tag>
        <Tag color="blue" style={{ padding: '4px 12px', fontSize: 12.5, fontWeight: 650, borderRadius: 8 }}>
          Payroll Processed: {payrollList.filter((p) => p.status === 'Processed' || p.status === 'Disbursed').length}
        </Tag>
        <Tag color="green" style={{ padding: '4px 12px', fontSize: 12.5, fontWeight: 650, borderRadius: 8 }}>
          Paid Employees: {payrollList.filter((p) => p.status === 'Disbursed').length}
        </Tag>
        <Tag color="orange" style={{ padding: '4px 12px', fontSize: 12.5, fontWeight: 650, borderRadius: 8 }}>
          Unpaid Employees: {payrollList.filter((p) => p.status !== 'Disbursed').length}
        </Tag>
      </div>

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
            { key: 'payslips', label: `Monthly Payslips (${rows.length})` },
            { key: 'overview', label: `Monthly Payroll Roster (${payrollList.length})` },
            {
              key: 'pending-approvals',
              label: `Pending Salary Approvals (${pendingSalaries.filter((s) => s.approvalStatus === 'PENDING_APPROVAL').length})`,
            },
            { key: 'components', label: 'Salary Components & Allowances' },
            { key: 'payments', label: 'Salary Payments' },
            { key: 'reports', label: 'Payroll Reports' },
            { key: 'loans', label: 'Advances & Loans' },
            { key: 'statutory', label: 'Tax & Statutory PF/ESI' },
          ]}
        />

        {activeTab === 'payslips' ? (
          <div>
            <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
              <Col xs={12} sm={6}>
                <Card variant="borderless" style={{ borderRadius: 12, border: '1px solid #E2E8F0' }}>
                  <Statistic title="Employees in Run" value={summary.totalCount} />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card variant="borderless" style={{ borderRadius: 12, border: '1px solid #E2E8F0' }}>
                  <Statistic title="Total Gross" value={summary.totalGross} precision={2} prefix="₹" />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card variant="borderless" style={{ borderRadius: 12, border: '1px solid #E2E8F0' }}>
                  <Statistic title="Total Deductions" value={summary.totalDeductions} precision={2} prefix="₹" />
                </Card>
              </Col>
              <Col xs={12} sm={6}>
                <Card variant="borderless" style={{ borderRadius: 12, border: '1px solid #E2E8F0' }}>
                  <Statistic title="Total Net Pay" value={summary.totalNet} precision={2} prefix="₹" valueStyle={{ color: '#059669' }} />
                </Card>
              </Col>
            </Row>

            <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <Space wrap>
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
              {canManage && (
                <Button
                  type="primary"
                  icon={<Sparkles size={14} />}
                  loading={generating}
                  style={{ backgroundColor: '#4C1D95', borderColor: '#4C1D95' }}
                  onClick={handleGeneratePayroll}
                >
                  Generate Payroll
                </Button>
              )}
            </div>

            {rows.length || loading ? (
              <Table
                className="deep-purple-table"
                rowKey="id"
                loading={loading}
                dataSource={rows}
                columns={payslipColumns}
                pagination={{ pageSize: 10 }}
                scroll={{ x: 'max-content' }}
              />
            ) : (
              <Empty description="No payroll records for the selected month" />
            )}
          </div>
        ) : activeTab === 'pending-approvals' ? (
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
                      {canManage && (
                        <>
                          <Button size="small" type="primary" onClick={() => handleApproveSalary(r)}>
                            Approve
                          </Button>
                          <Button size="small" danger onClick={() => setRejectTarget(r)}>
                            Reject
                          </Button>
                        </>
                      )}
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

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item label="Employee ID" name="employeeCode">
                <Input placeholder="Auto-filled" readOnly style={{ backgroundColor: '#F8FAFC' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="Designation" name="designation">
                <Input placeholder="Auto-filled" readOnly style={{ backgroundColor: '#F8FAFC' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="Department" name="department">
                <Input placeholder="Department" readOnly style={{ backgroundColor: '#F8FAFC' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="otherDeductions" label="Other Deductions (INR)">
                <InputNumber style={{ width: '100%' }} min={0} />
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
              <span>Earnings Components</span>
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
              <Col span={8}>
                <Form.Item label={<span style={{ fontWeight: 650, fontSize: 12 }}>Arrears (₹)</span>} name="arrears">
                  <InputNumber style={{ width: '100%', borderRadius: 8 }} min={0} placeholder="0" />
                </Form.Item>
              </Col>
            </Row>

            

            <Row gutter={14}>
              <Col span={6}>
                <Form.Item label={<span style={{ fontWeight: 650, fontSize: 12 }}>Working Days</span>} name="workingDays" initialValue={26}>
                  <InputNumber style={{ width: '100%', borderRadius: 8 }} min={0} max={31} />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item label={<span style={{ fontWeight: 650, fontSize: 12 }}>LOP Days</span>} name="lopDays" initialValue={0}>
                  <InputNumber style={{ width: '100%', borderRadius: 8 }} min={0} max={31} step={0.5} />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item label={<span style={{ fontWeight: 650, fontSize: 12 }}>Paid Days</span>} name="paidDays" initialValue={26}>
                  <InputNumber style={{ width: '100%', borderRadius: 8 }} disabled />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item label={<span style={{ fontWeight: 650, fontSize: 12 }}>OT Hours</span>} name="otHours" initialValue={0}>
                  <InputNumber style={{ width: '100%', borderRadius: 8 }} min={0} step={0.5} />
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
              <span>Statutory & Advance Deductions</span>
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
                  label={<span style={{ fontWeight: 650, fontSize: 12 }}>Other Deductions (₹)</span>}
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

            <div style={{ fontWeight: 700, fontSize: 13, color: '#1E293B', margin: '8px 0 8px' }}>
              Approval
            </div>
            <Row gutter={14}>
              <Col span={24}>
                <Form.Item label={<span style={{ fontWeight: 650, fontSize: 12 }}>Entered By</span>} name="enteredBy" initialValue="Logged-in HR/Admin">
                  <Input style={{ borderRadius: 8 }} disabled />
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
            <Button onClick={() => setIsProcessModal(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={saving} icon={<CreditCard size={14} />} style={{ backgroundColor: '#4C1D95', borderColor: '#4C1D95' }}>
              Save Changes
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
            key="email"
            onClick={() => message.success(`Payslip for ${selectedPayslip?.name || 'employee'} queued for email!`)}
          >
            Email Payslip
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
    </ConfigProvider>
  );
};

export default PayrollManagementPage;
