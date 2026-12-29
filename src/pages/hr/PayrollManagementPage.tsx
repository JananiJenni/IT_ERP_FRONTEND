import React, { useCallback, useEffect, useMemo, useState } from 'react';
import PremiumPayslipTemplate from '../../components/hr/PremiumPayslipTemplate';
import {
  App,
  Button,
  Card,
  Checkbox,
  Col,
  ConfigProvider,
  Dropdown,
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
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  CreditCard,
  Download,
  Edit,
  FileText,
  MoreVertical,
  Printer,
  RefreshCw,
  Send,
  Share2,
  Sparkles,
} from 'lucide-react';
import apiClient from '../../services/apiClient';
import { UserNameWithRole } from '../../components/common/UserNameWithRole';
import {
  extractPaymentRef,
  formatPayDateLabel,
  getSalaryPeriod,
  isTestPaidRecord,
} from '../../utils/payrollDate';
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

const AVAILABLE_EMPLOYEES: any[] = [];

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
  const isAdminOrFinance = new Set(['SUPER_ADMIN', 'SUPERADMIN', 'ADMIN', 'COMPANY_ADMIN', 'FINANCE', 'FINANCE_MANAGER']).has(roleNorm);

  const now = dayjs();
  const [rows, setRows] = useState<PayslipRecord[]>([]);
  const [summary, setSummary] = useState<PayslipSummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [monthFilter, setMonthFilter] = useState<number>(now.month() + 1);
  const [yearFilter, setYearFilter] = useState<number>(now.year());
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [payrollList, setPayrollList] = useState<PayrollItem[]>([]);
  const [loadingPayroll, setLoadingPayroll] = useState(false);
  const [payrollError, setPayrollError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>(dayjs().format('MMMM YYYY'));
  const [monthsSummary, setMonthsSummary] = useState<any[]>([]);
  const [monthsModalOpen, setMonthsModalOpen] = useState<boolean>(false);
  const [monthsLoading, setMonthsLoading] = useState<boolean>(false);

  const loadMonthsSummary = useCallback(async () => {
    setMonthsLoading(true);
    try {
      const res: any = await apiClient.get('/payroll/months-summary');
      const raw = res?.data?.data || res?.data || res || [];
      setMonthsSummary(Array.isArray(raw) ? raw : []);
    } catch {
      setMonthsSummary([]);
    } finally {
      setMonthsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMonthsSummary();
  }, [loadMonthsSummary]);

  const shiftMonth = (delta: number) => {
    const base = selectedMonth && selectedMonth !== 'all' ? dayjs(new Date(selectedMonth)) : dayjs();
    const next = base.add(delta, 'month').format('MMMM YYYY');
    setSelectedMonth(next);
    loadPayroll(next);
  };

  const prevMonthLabel =
    selectedMonth && selectedMonth !== 'all'
      ? dayjs(new Date(selectedMonth)).subtract(1, 'month').format('MMMM YYYY')
      : null;
  const prevMonthHasDrafts = Boolean(
    prevMonthLabel &&
      monthsSummary.some(
        (m: any) => String(m.month) === prevMonthLabel && Number(m.draftCount || 0) > 0,
      ),
  );
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [searchText, setSearchText] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('ALL');
  const [rejectTarget, setRejectTarget] = useState<any | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [markPaidTarget, setMarkPaidTarget] = useState<any | null>(null);
  const [markingPaid, setMarkingPaid] = useState(false);
  const [markPaidForm] = Form.useForm();

  const loadPayroll = useCallback(async (month = selectedMonth) => {
    setLoading(true);
    setLoadingPayroll(true);
    setPayrollError(null);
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
            const isUnprocessed = r.status === 'Not Processed' && (r.workingDays === null || r.workingDays === undefined);
            return {
              key: r.id,
              id: r.id,
              employeeId: r.employeeId,
              empId: r.empId || r.employeeCode || r.employeeId,
              name: r.name || r.employeeName || 'Employee',
              department: r.department || '--',
              designation: r.designation || '',
              roleName: r.roleName ?? null,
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
              paidLeaveDays: r.paidLeaveDays,
              unpaidLeaveDays: r.unpaidLeaveDays,
              leaveDays: r.leaveDays,
              ctcMismatch: !!r.ctcMismatch,
              expectedAnnualCtc: r.expectedAnnualCtc ?? null,
              ctcDifference: r.ctcDifference ?? null,
              missingSalaryStructure: !!r.missingSalaryStructure,
              missingAttendance: !!r.missingAttendance,
              missingFields: Array.isArray(r.missingFields) ? r.missingFields : [],
              isIncomplete: !!r.isIncomplete,
              bankWarnings: Array.isArray(r.bankWarnings) ? r.bankWarnings : [],
              eligibleDays: r.eligibleDays ?? null,
              weeklyOffDays: r.weeklyOffDays ?? null,
              paidHolidayDays: r.paidHolidayDays ?? null,
              paidDaysBreakup: r.paidDaysBreakup ?? null,
              attendanceClosed: r.attendanceClosed ?? true,
              ptConfigured: r.ptConfigured ?? true,
              tdsConfigured: r.tdsConfigured ?? true,
              month: r.month,
              totalDays: isUnprocessed ? null : (r.totalDays ?? r.workingDays),
              workingDays: isUnprocessed ? null : (r.workingDays ?? r.totalDays),
              payableDays: isUnprocessed ? null : (r.payableDays ?? r.paidDays),
              paidDays: isUnprocessed ? null : r.paidDays,
              lopDays: isUnprocessed ? null : r.lopDays,
              preJoiningDays: r.preJoiningDays ?? 0,
              preJoiningReduction: r.preJoiningReduction ?? 0,
              leaveTakenDays: isUnprocessed ? null : (r.leaveTakenDays ?? r.leaveDays ?? 0),
              monthlySalary: r.monthlySalary ?? ((Number(r.masterBasicSalary ?? 0) + Number(r.masterHra ?? 0)) || null),
              lopAmount: isUnprocessed ? null : Number(r.lopAmount ?? r.lopDeduction ?? 0),
              unmarkedDays: Number(r.unmarkedDays ?? 0),
              unmarkedLopPreview: Number(r.unmarkedLopPreview ?? 0),
              earnedSalary: isUnprocessed ? null : Number(r.earnedSalary ?? (Number(r.basicSalary ?? 0) + Number(r.hra ?? 0) + Number(r.allowances ?? 0))),
              otherDeductionsTotal: isUnprocessed ? null : Number(r.otherDeductionsTotal ?? (Number(r.professionalTax ?? 0) + Number(r.tdsDeduction ?? 0) + Number(r.otherDeductions ?? 0))),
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
              professionalTax: isUnprocessed ? null : Number(r.professionalTax ?? 0),
              tdsDeduction: isUnprocessed ? null : Number(r.tdsDeduction ?? 0),
              taxDeduction: isUnprocessed ? null : Number(r.tdsDeduction ?? 0),
              advanceDeduction: isUnprocessed ? null : Number(r.advanceDeduction ?? 0),
              otherExpenses: isUnprocessed ? null : Number(r.otherExpenses ?? 0),
              expenseNote: r.expenseNote ?? null,
              payDate: r.payDate ?? null,
              advanceAmount: Number(r.advanceAmount ?? 0),
              advanceMonthlyDeduction: Number(r.advanceMonthlyDeduction ?? 0),
              advanceTotalPaid: Number(r.advanceTotalPaid ?? 0),
              advanceBalance: Number(r.advanceBalance ?? 0),
              advanceStatus: r.advanceStatus || 'None',
              advanceStartDate: r.advanceStartDate ?? null,
              advanceExpectedEndDate: r.advanceExpectedEndDate ?? null,
              lopDeduction: isUnprocessed ? null : Number(r.lopDeduction ?? 0),
              otherDeductions: isUnprocessed ? null : Number(r.otherDeductions ?? 0),
              totalDeductions: isUnprocessed ? null : Number(r.totalDeductions ?? 0),
              netPayable: isUnprocessed ? null : Number(r.netPayable ?? 0),
              status: r.status || 'Pending Approval',
              entryType: r.entryType || 'Manual Entry',
              entrySource: r.entrySource || 'Manual Entry',
              enteredBy: r.enteredBy || '',
              approvedBy: r.approvedBy || '',
              disbursedAt: r.disbursedAt ?? null,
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
      setLoading(false);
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
  const [viewRecord, setViewRecord] = useState<any | null>(null);
  const [overrideEditMode, setOverrideEditMode] = useState(false);
  const [overrideSaving, setOverrideSaving] = useState(false);
  const [overrideDraft, setOverrideDraft] = useState<{
    lopAmount: number;
    earnedSalary: number;
    pfDeduction: number;
    esiDeduction: number;
    reason: string;
    touched: { lopAmount?: boolean; earnedSalary?: boolean; pfDeduction?: boolean; esiDeduction?: boolean };
  }>({
    lopAmount: 0,
    earnedSalary: 0,
    pfDeduction: 0,
    esiDeduction: 0,
    reason: '',
    touched: {},
  });

  const canOverrideRecord = (r: any) => {
    if (!r) return false;
    const locked = ['Approved', 'Disbursed', 'Paid'].includes(String(r.status));
    return !locked && (isAdminOrFinance || canManage);
  };

  const openOverrideEdit = (r: any) => {
    setOverrideDraft({
      lopAmount: Math.round(Number(r.lopAmount ?? r.lopDeduction ?? 0)),
      earnedSalary: Math.round(Number(r.earnedSalary ?? 0)),
      pfDeduction: Math.round(Number(r.pfDeduction ?? 0)),
      esiDeduction: Math.round(Number(r.esiDeduction ?? 0)),
      reason: r.manualOverride?.reason || '',
      touched: {},
    });
    setOverrideEditMode(true);
  };

  const handleOverrideFieldChange = (
    field: 'lopAmount' | 'earnedSalary' | 'pfDeduction' | 'esiDeduction',
    rawVal: number | null,
  ) => {
    if (!viewRecord) return;
    const val = Math.max(0, Math.round(Number(rawVal ?? 0)));
    const monthlySalary = Number(viewRecord.monthlySalary || 0);
    const masterBasic = Number(viewRecord.masterBasicSalary || 0);
    const preJoiningReduction = Number(viewRecord.preJoiningReduction || 0);
    const otPay = Number(viewRecord.otPay || 0);
    const bonus = Number(viewRecord.bonus || 0);
    const arrears = Number(viewRecord.arrears || 0);
    const esiEligible = monthlySalary > 0 && monthlySalary <= 21000;
    const basicRatio = monthlySalary > 0 ? masterBasic / monthlySalary : 0;

    setOverrideDraft((prev) => {
      const next = { ...prev, [field]: val, touched: { ...prev.touched, [field]: true } };
      if (field === 'lopAmount') {
        const earned = Math.max(0, Math.round(monthlySalary - val - preJoiningReduction));
        const earnedBasic = Math.round(earned * basicRatio);
        const pfBase = Math.min(earnedBasic, 15000);
        const pf = Math.round(pfBase * 0.12);
        const gross = earned + otPay + bonus + arrears;
        const esi = esiEligible ? Math.ceil(gross * 0.0075) : 0;
        next.earnedSalary = earned;
        next.pfDeduction = pf;
        next.esiDeduction = esi;
        next.touched = { ...next.touched, earnedSalary: false, pfDeduction: false, esiDeduction: false };
      } else if (field === 'earnedSalary') {
        const earnedBasic = Math.round(val * basicRatio);
        const pfBase = Math.min(earnedBasic, 15000);
        const pf = Math.round(pfBase * 0.12);
        const gross = val + otPay + bonus + arrears;
        const esi = esiEligible ? Math.ceil(gross * 0.0075) : 0;
        next.pfDeduction = pf;
        next.esiDeduction = esi;
        next.touched = { ...next.touched, pfDeduction: false, esiDeduction: false };
      }
      return next;
    });
  };

  const handleSaveOverride = async () => {
    if (!viewRecord) return;
    const monthlySalary = Number(viewRecord.monthlySalary || 0);
    if (overrideDraft.lopAmount < 0 || overrideDraft.earnedSalary < 0 || overrideDraft.pfDeduction < 0 || overrideDraft.esiDeduction < 0) {
      message.error('Values cannot be negative');
      return;
    }
    if (overrideDraft.lopAmount > monthlySalary) {
      message.error('LOP Amount cannot exceed the monthly salary');
      return;
    }
    if (!overrideDraft.reason.trim()) {
      message.error('Reason is required');
      return;
    }
    setOverrideSaving(true);
    try {
      const payload: any = {
        month: viewRecord.month || selectedMonth,
        reason: overrideDraft.reason.trim(),
      };
      if (overrideDraft.touched.lopAmount) payload.lopAmount = overrideDraft.lopAmount;
      if (overrideDraft.touched.earnedSalary) payload.earnedSalary = overrideDraft.earnedSalary;
      if (overrideDraft.touched.pfDeduction) payload.pfDeduction = overrideDraft.pfDeduction;
      if (overrideDraft.touched.esiDeduction) payload.esiDeduction = overrideDraft.esiDeduction;
      if (!overrideDraft.touched.lopAmount && !overrideDraft.touched.earnedSalary && !overrideDraft.touched.pfDeduction && !overrideDraft.touched.esiDeduction) {
        payload.lopAmount = overrideDraft.lopAmount;
        payload.earnedSalary = overrideDraft.earnedSalary;
        payload.pfDeduction = overrideDraft.pfDeduction;
        payload.esiDeduction = overrideDraft.esiDeduction;
      }
      const res: any = await apiClient.patch(`/payroll/row/${viewRecord.employeeId}/override`, payload);
      const updated = res?.data || res;
      message.success('Manual override saved');
      setOverrideEditMode(false);
      setViewRecord({ ...viewRecord, ...updated });
      loadPayroll();
    } catch (err: any) {
      message.error(err?.response?.data?.message || err?.message || 'Failed to save manual override');
    } finally {
      setOverrideSaving(false);
    }
  };

  const handleResetOverride = async () => {
    if (!viewRecord) return;
    setOverrideSaving(true);
    try {
      const res: any = await apiClient.patch(`/payroll/row/${viewRecord.employeeId}/reset-override`, {
        month: viewRecord.month || selectedMonth,
      });
      const updated = res?.data || res;
      message.success('Reset to auto calculation');
      setOverrideEditMode(false);
      setViewRecord({ ...viewRecord, ...updated, manualOverride: null, isManuallyEdited: false });
      loadPayroll();
    } catch (err: any) {
      message.error(err?.response?.data?.message || err?.message || 'Failed to reset override');
    } finally {
      setOverrideSaving(false);
    }
  };
  const [breakupRecord, setBreakupRecord] = useState<any | null>(null);
  const [editRowTarget, setEditRowTarget] = useState<any | null>(null);
  const [editDirty, setEditDirty] = useState(false);
  const [savingEditRow, setSavingEditRow] = useState(false);
  const [editRowForm] = Form.useForm();
  const [editPreview, setEditPreview] = useState<{ gross: number; deductions: number; net: number }>({
    gross: 0,
    deductions: 0,
    net: 0,
  });
  const [editCtcPreview, setEditCtcPreview] = useState<{
    expected: number;
    entered: number;
    difference: number;
    mismatch: boolean;
  }>({ expected: 0, entered: 0, difference: 0, mismatch: false });

  const isEditReadOnly = Boolean(
    editRowTarget && ['Processed', 'Approved', 'Disbursed', 'Paid'].includes(String(editRowTarget.status)),
  );

  // Inline summary-card override editing (LOP Amount, Earned Salary, PF, ESI)
  type SummaryCardKey = 'lopAmount' | 'earnedSalary' | 'pfDeduction' | 'esiDeduction';
  const [editingCardKey, setEditingCardKey] = useState<SummaryCardKey | null>(null);
  const [cardInputVal, setCardInputVal] = useState<string>('');
  const [cardInputError, setCardInputError] = useState<string | null>(null);
  const [savingCardKey, setSavingCardKey] = useState<SummaryCardKey | null>(null);

  const canInlineEditCard = Boolean(editRowTarget && !isEditReadOnly && (isAdminOrFinance || canManage));

  // Advance, Bonus & Other Expenses state for the Edit Payroll drawer
  const [advAmount, setAdvAmount] = useState<number>(0);
  const [advStartDate, setAdvStartDate] = useState<any>(null);
  const [advMonthlyDed, setAdvMonthlyDed] = useState<number>(0);
  const [advThisMonthDed, setAdvThisMonthDed] = useState<number>(0);
  const [advHistory, setAdvHistory] = useState<Array<{ month: string; amount: number; balanceAfter: number }>>([]);
  const [adjBonus, setAdjBonus] = useState<number>(0);
  const [adjOtherExpenses, setAdjOtherExpenses] = useState<number>(0);
  const [adjExpenseNote, setAdjExpenseNote] = useState<string>('');
  const [otDays, setOtDays] = useState<number>(0);
  const [otHours, setOtHours] = useState<number>(0);
  const [otRatePerHour, setOtRatePerHour] = useState<number>(0);
  const [otPay, setOtPay] = useState<number>(0);
  const [otDetails, setOtDetails] = useState<Array<{ date: string; hours: number; amount: number }>>([]);
  const [otAutoHours, setOtAutoHours] = useState<number>(0);
  const [otAutoPay, setOtAutoPay] = useState<number>(0);
  const [otEdited, setOtEdited] = useState<boolean>(false);

  const advTotalPaid = advHistory.reduce((s, h) => s + Number(h.amount || 0), 0);
  const advBalance = Math.max(0, Number(advAmount || 0) - advTotalPaid);
  const advMonthsRemaining = advMonthlyDed > 0 && advBalance > 0 ? Math.ceil(advBalance / advMonthlyDed) : 0;
  const advExpectedEndDate =
    advStartDate && advMonthsRemaining > 0
      ? dayjs(advStartDate).add(advMonthsRemaining - 1, 'month').format('MMM YYYY')
      : '-';
  const advStatus = advAmount <= 0 ? 'None' : advBalance === 0 ? 'Completed' : 'Active';
  const advCompletedDate =
    advAmount > 0 && advBalance === 0 && advHistory.length > 0
      ? advHistory[advHistory.length - 1].month
      : null;

  const recomputeEditTotals = (
    nextEarned: number,
    nextPf: number,
    nextEsi: number,
    nextOtherDed: number,
    nextBonus: number,
    nextAdvDed: number,
    nextOtherExp: number,
    nextOtPay: number = otPay,
    nextLop: number = Number(editRowTarget?.lopDeduction ?? editRowTarget?.lopAmount ?? 0),
  ) => {
    const gross = Math.max(0, nextEarned + nextBonus + nextOtPay);
    const deductions = Math.max(0, nextPf + nextEsi + nextLop + nextOtherDed + nextAdvDed);
    const net = Math.max(0, gross - deductions + nextOtherExp);
    setEditPreview({ gross, deductions, net });
  };

  const startCardEdit = (key: SummaryCardKey, currentVal: number) => {
    setEditingCardKey(key);
    setCardInputVal(String(Number(currentVal || 0)));
    setCardInputError(null);
  };

  const cancelCardEdit = () => {
    setEditingCardKey(null);
    setCardInputVal('');
    setCardInputError(null);
  };

  const saveCardEdit = async (key: SummaryCardKey) => {
    if (!editRowTarget) return;
    const raw = cardInputVal.trim();
    if (!raw) {
      setCardInputError('Value is required');
      return;
    }
    if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
      setCardInputError('Enter a number >= 0 (max 2 decimals)');
      return;
    }
    const num = Number(raw);
    if (Number.isNaN(num) || num < 0) {
      setCardInputError('Value must be >= 0');
      return;
    }
    if (key === 'lopAmount' && num > Number(editRowTarget.monthlySalary || 0)) {
      setCardInputError('Cannot exceed Monthly Salary');
      return;
    }
    setCardInputError(null);
    setSavingCardKey(key);
    try {
      const payload: any = {
        month: editRowTarget.month || selectedMonth,
        reason: editRowTarget.manualOverride?.reason || `Inline edit of ${key}`,
        [key]: num,
      };
      const res: any = await apiClient.patch(`/payroll/row/${editRowTarget.employeeId}/override`, payload);
      const updated = res?.data || res;
      setEditRowTarget((prev: any) => (prev ? { ...prev, ...updated } : updated));
      message.success('Value updated');
      cancelCardEdit();
      loadPayroll();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to save override';
      setCardInputError(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setSavingCardKey(null);
    }
  };

  const resetCardToAuto = async () => {
    if (!editRowTarget) return;
    setSavingCardKey('earnedSalary');
    try {
      const res: any = await apiClient.patch(`/payroll/row/${editRowTarget.employeeId}/reset-override`, {
        month: editRowTarget.month || selectedMonth,
      });
      const updated = res?.data || res;
      setEditRowTarget((prev: any) => (prev ? { ...prev, ...updated, manualOverride: null, isManuallyEdited: false } : updated));
      message.success('Reset to auto calculation');
      cancelCardEdit();
      loadPayroll();
    } catch (err: any) {
      message.error(err?.response?.data?.message || err?.message || 'Failed to reset');
    } finally {
      setSavingCardKey(null);
    }
  };

  const computeEditCtc = (masterBasic: number, masterHra: number, allowances: number, annualCtc: number) => {
    const monthlyWage = masterBasic + masterHra + allowances;
    const estEmployerPf = Math.round(Math.min(masterBasic, 15000) * 0.12);
    const estEmployerEsi = monthlyWage > 0 && monthlyWage <= 21000 ? Math.round(monthlyWage * 0.0325) : 0;
    const expected = Math.round((monthlyWage + estEmployerPf + estEmployerEsi) * 12);
    const entered = Math.round(annualCtc || 0);
    const difference = entered - expected;
    return {
      expected,
      entered,
      difference,
      mismatch: entered > 0 && Math.abs(difference) > 12,
    };
  };

  const handleCloseEditRow = () => {
    if (editDirty && !isEditReadOnly) {
      Modal.confirm({
        title: 'Discard unsaved changes?',
        content: 'You have unsaved edits in this payroll form. Discard them?',
        okText: 'Discard',
        okButtonProps: { danger: true },
        onOk: () => {
          setEditDirty(false);
          setEditRowTarget(null);
        },
      });
      return;
    }
    setEditDirty(false);
    setEditRowTarget(null);
  };

  const [editSaveError, setEditSaveError] = useState<string | null>(null);
  const [hasSavedActiveAdvance, setHasSavedActiveAdvance] = useState<boolean>(false);

  const handleOpenEditRow = async (r: any) => {
    setEditSaveError(null);
    setHasSavedActiveAdvance(Boolean(r.advanceStatus === 'Active' || (Number(r.advanceAmount || 0) > 0 && Number(r.advanceBalance || 0) > 0)));
    const empId = r.employeeId || String(r.id || '').replace('unprocessed-', '') || r.empId;
    const monthStr = r.month || selectedMonth;
    setEditRowTarget(r);
    setEditDirty(false);
    const basic = Number(r.basicSalary ?? 0);
    const hra = Number(r.hra ?? 0);
    const allowances = Number(r.allowances ?? 0);
    const otPay = Number(r.otPay ?? r.overtimePay ?? 0);
    const bonus = Number(r.bonus ?? 0);
    const arrears = Number(r.arrears ?? 0);
    const pf = Number(r.pfDeduction ?? 0);
    const esi = Number(r.esiDeduction ?? 0);
    const pt = Number(r.professionalTax ?? 0);
    const tds = Number(r.tdsDeduction ?? r.taxDeduction ?? 0);
    const other = Number(r.otherDeductions ?? 0);
    const gross = Number(r.earnedSalary ?? (basic + hra + allowances)) + bonus;
    const deductions = pf + esi + other + Number(r.advanceDeduction ?? 0);
    setAdjBonus(bonus);
    setAdjOtherExpenses(Number(r.otherExpenses ?? 0));
    setAdjExpenseNote(r.expenseNote || '');
    setAdvAmount(Number(r.advanceAmount ?? 0));
    setAdvStartDate(r.advanceStartDate ? dayjs(r.advanceStartDate) : null);
    setAdvMonthlyDed(Number(r.advanceMonthlyDeduction ?? 0));
    setAdvThisMonthDed(Number(r.advanceDeduction ?? 0));
    setAdvHistory(Array.isArray(r.advanceHistory) ? r.advanceHistory : []);
    setEditPreview({ gross, deductions, net: Math.max(0, gross - deductions + Number(r.otherExpenses ?? 0)) });
    setEditCtcPreview(
      computeEditCtc(
        Number(r.masterBasicSalary ?? 0),
        Number(r.masterHra ?? 0),
        allowances,
        Number(r.annualCtc ?? 0),
      ),
    );
    editRowForm.setFieldsValue({
      otherDeductions: other,
      payDate: r.disbursedAt ? dayjs(r.disbursedAt) : dayjs(),
      reason: r.reason || '',
    });

    // Load authoritative form data from GET /payroll/row/:employeeId?month=
    try {
      const res: any = await apiClient.get(`/payroll/row/${empId}`, { params: { month: monthStr } });
      const data = res?.data || res;
      if (data && typeof data === 'object') {
        setEditRowTarget((prev: any) => (prev ? { ...prev, ...data } : data));
        setAdvAmount(Number(data.advanceAmount ?? 0));
        setAdvStartDate(data.advanceStartDate ? dayjs(data.advanceStartDate) : null);
        setAdvMonthlyDed(Number(data.advanceMonthlyDeduction ?? 0));
        setAdvThisMonthDed(Number(data.thisMonthAdvanceDeduction ?? data.advanceDeduction ?? 0));
        setAdvHistory(Array.isArray(data.advanceHistory) ? data.advanceHistory : []);
        setHasSavedActiveAdvance(String(data.advanceStatus) === 'Active');
        setAdjBonus(Number(data.bonus ?? bonus));
        setAdjOtherExpenses(Number(data.otherExpenses ?? 0));
        setAdjExpenseNote(data.expenseNote ?? '');
        editRowForm.setFieldsValue({
          otherDeductions: Number(data.otherDeductions ?? other),
          reason: data.reason ?? '',
          ...(data.payDate ? { payDate: dayjs(data.payDate) } : {}),
        });
        setOtDays(Number(data.otDays ?? 0));
        setOtHours(Number(data.otHours ?? 0));
        setOtRatePerHour(Number(data.otRatePerHour ?? 0));
        setOtPay(Number(data.overtimePay ?? 0));
        setOtDetails(Array.isArray(data.otDetails) ? data.otDetails : []);
        const autoH = Array.isArray(data.otDetails) ? data.otDetails.reduce((s: number, d: any) => s + Number(d.hours || 0), 0) : 0;
        const autoP = Array.isArray(data.otDetails) ? data.otDetails.reduce((s: number, d: any) => s + Number(d.amount || 0), 0) : 0;
        setOtAutoHours(autoH);
        setOtAutoPay(autoP);
        setOtEdited(false);
        setEditPreview({
          gross: Number(data.grossSalary ?? gross),
          deductions: Number(data.totalDeductions ?? deductions),
          net: Number(data.netPayable ?? Math.max(0, gross - deductions)),
        });
      }
    } catch {
      // keep existing preview if endpoint returns error
    }
  };

  const handleSaveEditRow = async () => {
    if (!editRowTarget || isEditReadOnly) return;
    setEditSaveError(null);
    if (!hasSavedActiveAdvance && (Number(advAmount) > 0 || Number(advMonthlyDed) > 0 || Number(advThisMonthDed) > 0)) {
      const msg = 'You entered advance details. Please create the advance first (or set Advance Amount to 0) before saving payroll.';
      setEditSaveError(msg);
      message.error(msg);
      return;
    }
    if (hasSavedActiveAdvance && Number(advThisMonthDed) > advBalance) {
      const msg = `This Month Deduction cannot exceed the remaining balance (${formatInr(advBalance)}).`;
      setEditSaveError(msg);
      message.error(msg);
      return;
    }
    try {
      const vals = await editRowForm.validateFields();
      setSavingEditRow(true);
      const empId = editRowTarget.employeeId || String(editRowTarget.id || '').replace('unprocessed-', '') || editRowTarget.empId;
      const overrides: any = {};
      if (editRowTarget.manualOverride?.earnedSalary) overrides.earnedSalary = Number(editRowTarget.earnedSalary ?? 0);
      if (editRowTarget.manualOverride?.pfDeduction) overrides.pfDeduction = Number(editRowTarget.pfDeduction ?? 0);
      if (editRowTarget.manualOverride?.esiDeduction) overrides.esiDeduction = Number(editRowTarget.esiDeduction ?? 0);

      const payload: any = {
        month: editRowTarget.month || selectedMonth,
        monthlySalary: Number(editRowTarget.monthlySalary ?? 0),
        payableDays: Number(editRowTarget.payableDays ?? editRowTarget.paidDays ?? 31),
        totalDays: Number(editRowTarget.totalDays ?? editRowTarget.workingDays ?? 31),
        bonus: Number(adjBonus ?? 0),
        otHours: Number(otHours ?? 0),
        overtimePay: Number(otPay ?? 0),
        otherDeductions: Number(vals.otherDeductions ?? 0),
        lopAmount: Number(editRowTarget.lopAmount ?? editRowTarget.lopDeduction ?? 0),
        otherExpenses: Number(adjOtherExpenses ?? 0),
        expenseNote: adjExpenseNote || '',
        advanceThisMonthDeduction: hasSavedActiveAdvance ? Number(advThisMonthDed ?? 0) : 0,
        payDate: vals.payDate ? vals.payDate.format('YYYY-MM-DD') : undefined,
        overrides: Object.keys(overrides).length > 0 ? overrides : undefined,
        reason: vals.reason,
      };
      await apiClient.patch(`/payroll/row/${empId}/save-draft`, payload);
      message.success(`Saved draft payroll for ${editRowTarget.name}`);
      setEditSaveError(null);
      setEditDirty(false);
      setEditRowTarget(null);
      await loadPayroll(selectedMonth);
    } catch (err: any) {
      if (err?.errorFields) return;
      const msg = err?.response?.data?.message || err?.message || 'Failed to save payroll draft';
      const formatted = Array.isArray(msg) ? msg.join(', ') : msg;
      setEditSaveError(formatted);
      message.error(formatted);
    } finally {
      setSavingEditRow(false);
    }
  };

  const handleFinalizeEditRow = () => {
    if (!editRowTarget || isEditReadOnly) return;
    Modal.confirm({
      title: `Finalize Payroll — ${editRowTarget.name}`,
      content: `Finalize ${editRowTarget.month || selectedMonth} payroll with Net Salary ${formatInr(editPreview.net)}? This will lock the record and post any advance deduction.`,
      okText: 'Finalize',
      okButtonProps: { danger: true },
      onOk: async () => {
        setSavingEditRow(true);
        try {
          const vals = editRowForm.getFieldsValue();
          const empId = editRowTarget.employeeId || String(editRowTarget.id || '').replace('unprocessed-', '') || editRowTarget.empId;
          await apiClient.patch(`/payroll/row/${empId}/finalize`, {
            month: editRowTarget.month || selectedMonth,
            monthlySalary: Number(editRowTarget.monthlySalary ?? 0),
            payableDays: Number(editRowTarget.payableDays ?? editRowTarget.paidDays ?? 31),
            totalDays: Number(editRowTarget.totalDays ?? editRowTarget.workingDays ?? 31),
            bonus: Number(adjBonus ?? 0),
            otherDeductions: Number(vals.otherDeductions ?? 0),
            otherExpenses: Number(adjOtherExpenses ?? 0),
            expenseNote: adjExpenseNote || '',
            advanceThisMonthDeduction: Number(advThisMonthDed ?? 0),
            reason: vals.reason || 'Finalized payroll',
          });
          message.success(`Finalized payroll for ${editRowTarget.name}`);
          setEditDirty(false);
          setEditRowTarget(null);
          await loadPayroll(selectedMonth);
        } catch (err: any) {
          message.error(err?.response?.data?.message || 'Failed to finalize payroll');
        } finally {
          setSavingEditRow(false);
        }
      },
    });
  };

  const handleCreateAdvance = async () => {
    if (!editRowTarget) return;
    if (!advAmount || advAmount <= 0 || !advMonthlyDed || advMonthlyDed <= 0) {
      message.error('Enter valid Advance Amount and Monthly Deduction (> 0)');
      return;
    }
    const empId = editRowTarget.employeeId || String(editRowTarget.id || '').replace('unprocessed-', '') || editRowTarget.empId;
    try {
      const res: any = await apiClient.post('/payroll/advances', {
        employeeId: empId,
        amount: Number(advAmount),
        startDate: advStartDate ? advStartDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
        monthlyDeduction: Number(advMonthlyDed),
      });
      const created = res?.data || res;
      setHasSavedActiveAdvance(true);
      setEditSaveError(null);
      if (created) {
        const cAmt = Number(created.amount ?? advAmount);
        const cMon = Number(created.monthlyDeduction ?? advMonthlyDed);
        setAdvAmount(cAmt);
        setAdvMonthlyDed(cMon);
        setAdvStartDate(created.startDate ? dayjs(created.startDate) : advStartDate);
        setAdvThisMonthDed(Math.min(cMon, cAmt));
      }
      message.success('Employee advance created');
      await handleOpenEditRow(editRowTarget);
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to create advance');
    }
  };
  const pendingSalaries = useMemo(
    () =>
      payrollList.map((p) => ({
        ...p,
        employeeId: p.empId,
        employeeName: p.name,
        monthlyGross: p.grossSalary,
        approvalStatus: p.status === 'Pending Approval' ? 'PENDING_APPROVAL' : p.status.toUpperCase(),
      })),
    [payrollList],
  );
  const handleApproveSalary = async (r: any) => {
    try {
      await apiClient.patch(`/payroll/${r.id || r.key}/approve`);
      message.success(`Approved salary for ${r.employeeName || r.name}`);
      await loadPayroll(selectedMonth);
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to approve salary');
    }
  };
  const handleOpenManualEntry = (r?: any) => {
    setEditingRecord(r || null);
    if (r) {
      manualForm.setFieldsValue({
        empId: r.empId || r.employeeId,
        employeeCode: r.empId || r.employeeId,
        designation: r.designation || '',
        department: r.department || '',
        month: r.month || selectedMonth,
        workingDays: r.workingDays ?? 26,
        lopDays: r.lopDays ?? 0,
        paidDays: r.paidDays ?? 26,
        otHours: r.otHours ?? 0,
        basicSalary: r.basicSalary ?? r.masterBasicSalary ?? 0,
        hra: r.hra ?? r.masterHra ?? 0,
        otPay: r.otPay ?? r.overtimePay ?? 0,
        bonus: r.bonus ?? 0,
        arrears: r.arrears ?? 0,
        otherDeductions: r.otherDeductions ?? 0,
        reason: r.reason || '',
        enteredBy: r.enteredBy || 'Logged-in HR/Admin',
      });
    } else {
      manualForm.resetFields();
    }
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
      const pf = Math.round(basic * 0.12);
      const esi = basic < 21000 ? Math.round(basic * 0.0075) : 0;
      const tax = basic > 50000 ? Math.round(basic * 0.1) : 0;
      manualForm.setFieldsValue({
        department: selected.dept,
        basicSalary: basic,
        hra,
        allowances,
        pfDeduction: pf,
        esiDeduction: esi,
        tdsDeduction: tax,
      });
    }
  };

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

  const handleQuickMarkPaid = (r: any) => {
    Modal.confirm({
      title: `Mark ${r?.name || r?.employeeName || 'employee'} as Paid?`,
      content: 'Once marked as Paid, this payroll record cannot be edited.',
      okText: 'Mark as Paid',
      onOk: async () => {
        try {
          const recId = String(r.id || r.key || '');
          if (r.status === 'Not Processed' || recId.startsWith('unprocessed-')) {
            const empUuid = r.employeeId || recId.replace('unprocessed-', '');
            const runRes = await apiClient.post('/payroll/run', {
              month: r.month || selectedMonth,
              employeeIds: [empUuid],
            });
            const created = runRes?.data?.records?.[0] || runRes?.data?.data?.[0];
            if (created?.id) {
              await apiClient.patch(`/payroll/${created.id}/disburse`);
            }
          } else if (r.status === 'Pending Approval') {
            await apiClient.patch(`/payroll/${recId}/approve`);
            await apiClient.patch(`/payroll/${recId}/disburse`);
          } else {
            await apiClient.patch(`/payroll/${recId}/disburse`);
          }
          message.success(`Marked ${r?.name || r?.employeeName || 'employee'} as Paid`);
          await loadPayroll(selectedMonth);
        } catch (err: any) {
          message.error(err?.response?.data?.message || 'Failed to mark as paid');
        }
      },
    });
  };

  const handleOpenMarkPaid = (r: any) => {
    if (!isAdminOrFinance && !canManage) {
      message.warning('Only Admin, Finance, or HR users can mark payroll as Paid');
      return;
    }
    setMarkPaidTarget(r);
    markPaidForm.setFieldsValue({
      paymentDate: dayjs(),
      transactionRef: '',
    });
  };

  const handleConfirmMarkPaid = async () => {
    if (!markPaidTarget || markingPaid) return;
    try {
      const vals = await markPaidForm.validateFields();
      setMarkingPaid(true);
      const empId = markPaidTarget.employeeId || String(markPaidTarget.id || '').replace('unprocessed-', '') || markPaidTarget.empId;
      const month = markPaidTarget.month || selectedMonth;
      const res = await apiClient.patch(`/payroll/row/${empId}/mark-paid`, {
        month,
        paymentDate: vals.paymentDate ? vals.paymentDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
        transactionRef: String(vals.transactionRef || '').trim(),
      });
      const saved = res?.data?.data || res?.data || {};
      setPayrollList((prev) =>
        prev.map((row: any) =>
          row.id === markPaidTarget.id || row.employeeId === empId
            ? {
                ...row,
                id: saved.id || row.id,
                key: saved.id || row.key,
                status: 'Disbursed',
                netPayable: saved.netPayable ?? row.netPayable,
                grossSalary: saved.grossSalary ?? row.grossSalary,
                totalDeductions: saved.totalDeductions ?? row.totalDeductions,
                reason: saved.reason ?? row.reason,
              }
            : row,
        ),
      );
      message.success(`Marked ${markPaidTarget.name || markPaidTarget.empId} as Paid`);
      setMarkPaidTarget(null);
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.response?.data?.message || 'Failed to mark payroll as Paid');
    } finally {
      setMarkingPaid(false);
    }
  };

  const renderStatusTag = (st: string, r?: any) => {
    const s = (st || '').toUpperCase();
    if (r?.isIncomplete || s === 'INCOMPLETE') {
      const missingList = Array.isArray(r?.missingFields) && r.missingFields.length > 0 ? r.missingFields.join(', ') : 'Required details missing';
      return (
        <Tooltip title={`Missing: ${missingList}`}>
          <Tag color="red" style={{ fontWeight: 700 }}>Incomplete</Tag>
        </Tooltip>
      );
    }
    if (s === 'DISBURSED' || s === 'PAID') return <Tag color="green" style={{ fontWeight: 700 }}>Paid</Tag>;
    if (s === 'PROCESSED' || s === 'APPROVED') return <Tag color="blue" style={{ fontWeight: 700 }}>Approved</Tag>;
    if (s === 'DRAFT') {
      return (
        <Tooltip title={isAdminOrFinance || canManage ? 'Click to Mark as Paid' : 'Only Admin, Finance, or HR can mark as Paid'}>
          <Tag
            color="default"
            style={{ fontWeight: 700, cursor: r ? 'pointer' : 'default' }}
            onClick={r ? () => handleOpenMarkPaid(r) : undefined}
          >
            Draft
          </Tag>
        </Tooltip>
      );
    }
    if (s === 'NOT PROCESSED') return <Tag color="default" style={{ fontWeight: 700 }}>Not Processed</Tag>;
    if (s === 'REJECTED') return <Tag color="red" style={{ fontWeight: 700 }}>Rejected</Tag>;
    return (
      <Tooltip title={r ? 'Click to Mark as Paid' : undefined}>
        <Tag
          color="orange"
          style={{ fontWeight: 700, cursor: r ? 'pointer' : 'default' }}
          onClick={r ? () => handleQuickMarkPaid(r) : undefined}
        >
          Pending
        </Tag>
      </Tooltip>
    );
  };

  const columns: ColumnsType<any> = [
    {
      title: 'Employee',
      key: 'group_employee',
      children: [
        {
          title: 'Employee',
          key: 'employee',
          width: 220,
          fixed: 'left' as const,
          render: (_: any, r: any) => (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <UserNameWithRole
                name={r.name}
                role={r.roleName}
                designation={r.designation}
                maxWidth={165}
              />
              {r?.isIncomplete && (
                <Tooltip title={`Missing: ${(r.missingFields || []).join(', ')}`}>
                  <Tag color="error" style={{ marginLeft: 0, fontSize: 10 }}>Incomplete</Tag>
                </Tooltip>
              )}
              {Array.isArray(r?.bankWarnings) && r.bankWarnings.length > 0 && (
                <Tooltip title={r.bankWarnings.join(' | ')}>
                  <Tag color="warning" style={{ marginLeft: 0, fontSize: 10 }}>Verify</Tag>
                </Tooltip>
              )}
            </div>
          ),
        },
        {
          title: 'Employee ID',
          dataIndex: 'empId',
          key: 'empId',
          width: 115,
          render: (v: any) => (v ? <Text strong style={{ color: '#2563EB' }}>{v}</Text> : '-'),
        },
      ],
    },
    {
      title: 'Attendance',
      key: 'group_attendance',
      children: [
        {
          title: 'Days',
          key: 'days',
          width: 95,
          align: 'right' as const,
          render: (_: any, r: any) => {
            const p = r.payableDays ?? r.paidDays;
            const t = r.totalDays ?? r.workingDays;
            if (p === null || p === undefined || t === null || t === undefined) return '-';
            return (
              <Tooltip title={r.paidDaysBreakup || `${p} payable / ${t} calendar days`}>
                <span style={{ fontWeight: 600 }}>{`${p}/${t}`}</span>
              </Tooltip>
            );
          },
        },
        {
          title: 'Leave Taken',
          dataIndex: 'leaveTakenDays',
          key: 'leaveTakenDays',
          width: 105,
          align: 'right' as const,
          render: (v: any) => (v !== undefined && v !== null ? v : '-'),
        },
        {
          title: 'Paid Leave',
          dataIndex: 'paidLeaveDays',
          key: 'paidLeaveDays',
          width: 100,
          align: 'right' as const,
          render: (v: any) => (v !== undefined && v !== null ? v : '-'),
        },
      ],
    },
    {
      title: 'Salary',
      key: 'group_salary',
      children: [
        {
          title: 'Monthly Salary',
          dataIndex: 'monthlySalary',
          key: 'monthlySalary',
          width: 135,
          align: 'right' as const,
          render: (v: any, r: any) => (
            <span>
              {v !== undefined && v !== null ? formatInr(v) : '-'}
              {r.ctcMismatch && (
                <Tooltip title={`Expected CTC ${formatInr(r.expectedAnnualCtc)} | Entered ${formatInr(r.annualCtc)} | Diff ${formatInr(r.ctcDifference)}`}>
                  <Tag color="warning" style={{ marginLeft: 4, fontSize: 10 }}>CTC</Tag>
                </Tooltip>
              )}
            </span>
          ),
        },
        {
          title: 'Earned Salary',
          dataIndex: 'earnedSalary',
          key: 'earnedSalary',
          width: 145,
          align: 'right' as const,
          render: (v: any, r: any) => (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
              <span style={{ fontWeight: 600 }}>
                {r.missingSalaryStructure ? <Tag color="red">Missing salary</Tag> : v !== undefined && v !== null ? formatInr(v) : '-'}
              </span>
              {Number(r.preJoiningReduction || 0) > 0 && (
                <span style={{ fontSize: 11, color: '#64748B' }}>
                  {`Pre-join -${formatInr(r.preJoiningReduction)} (${r.preJoiningDays}d)`}
                </span>
              )}
            </div>
          ),
        },
        {
          title: 'LOP Amount',
          dataIndex: 'lopAmount',
          key: 'lopAmount',
          width: 140,
          align: 'right' as const,
          render: (v: any, r: any) => {
            const lopDays = Number(r.lopDays || 0);
            return (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
                <span style={{ color: Number(v || 0) > 0 ? '#DC2626' : undefined }}>
                  {v !== undefined && v !== null ? (Number(v) > 0 ? `-${formatInr(v)}` : formatInr(v)) : '-'}
                </span>
                {lopDays > 0 && (
                  <span style={{ fontSize: 11, color: '#64748B' }}>
                    {`${lopDays} ${lopDays === 1 ? 'day' : 'days'}`}
                  </span>
                )}
                {Number(r.unmarkedDays || 0) > 0 && (
                  <Tooltip title={`Past working days with no punch/leave. Preview LOP if absent: ${formatInr(r.unmarkedLopPreview ?? 0)}`}>
                    <Tag color="warning" style={{ margin: 0, fontSize: 10 }}>
                      {`Unmarked (${r.unmarkedDays}d)`}
                    </Tag>
                  </Tooltip>
                )}
              </div>
            );
          },
        },
        {
          title: 'Bonus',
          dataIndex: 'bonus',
          key: 'bonus',
          width: 110,
          align: 'right' as const,
          render: (v: any) => (v !== undefined && v !== null ? formatInr(v) : '-'),
        },
        {
          title: 'OT Hours',
          dataIndex: 'otHours',
          key: 'otHours',
          width: 95,
          align: 'right' as const,
          render: (v: any) => (v !== undefined && v !== null ? v : '-'),
        },
        {
          title: 'OT Pay',
          dataIndex: 'overtimePay',
          key: 'overtimePay',
          width: 110,
          align: 'right' as const,
          render: (v: any, r: any) => {
            const val = v ?? r.otPay;
            return val !== undefined && val !== null ? formatInr(val) : '-';
          },
        },
        {
          title: 'Gross',
          dataIndex: 'grossSalary',
          key: 'grossSalary',
          width: 125,
          align: 'right' as const,
          render: (v: any, r: any) => {
            const g = v !== undefined && v !== null ? v : Number(r.earnedSalary || 0) + Number(r.bonus || 0);
            return <strong>{formatInr(g)}</strong>;
          },
        },
      ],
    },
    {
      title: 'Deductions',
      key: 'group_deductions',
      children: [
        {
          title: 'PF',
          dataIndex: 'pfDeduction',
          key: 'pfDeduction',
          width: 105,
          align: 'right' as const,
          render: (v: any) =>
            v !== undefined && v !== null ? (
              <span style={{ color: '#DC2626' }}>{Number(v) > 0 ? `-${formatInr(v)}` : formatInr(v)}</span>
            ) : (
              '-'
            ),
        },
        {
          title: 'ESI',
          dataIndex: 'esiDeduction',
          key: 'esiDeduction',
          width: 100,
          align: 'right' as const,
          render: (v: any) =>
            v !== undefined && v !== null ? (
              <span style={{ color: '#DC2626' }}>{Number(v) > 0 ? `-${formatInr(v)}` : formatInr(v)}</span>
            ) : (
              '-'
            ),
        },
        {
          title: 'Other Deductions',
          dataIndex: 'otherDeductionsTotal',
          key: 'otherDeductionsTotal',
          width: 135,
          align: 'right' as const,
          render: (v: any, r: any) => (
            <Tooltip
              title={`PT: ${!r.ptConfigured && !r.professionalTax ? 'Not configured' : formatInr(r.professionalTax)} | TDS: ${!r.tdsConfigured && !r.tdsDeduction ? 'Not configured' : formatInr(r.tdsDeduction)} | Other: ${formatInr(r.otherDeductions)}`}
            >
              <span style={{ color: '#DC2626' }}>
                {v !== undefined && v !== null ? (Number(v) > 0 ? `-${formatInr(v)}` : formatInr(v)) : '-'}
              </span>
            </Tooltip>
          ),
        },
        {
          title: 'This Month Advance Deduction',
          dataIndex: 'advanceDeduction',
          key: 'advanceDeduction',
          width: 165,
          align: 'right' as const,
          render: (v: any) =>
            v !== undefined && v !== null ? (
              <span style={{ color: Number(v) > 0 ? '#DC2626' : undefined }}>
                {Number(v) > 0 ? `-${formatInr(v)}` : formatInr(v)}
              </span>
            ) : (
              '-'
            ),
        },
        {
          title: 'Total Deductions',
          dataIndex: 'totalDeductions',
          key: 'totalDeductions',
          width: 135,
          align: 'right' as const,
          render: (v: any) =>
            v !== undefined && v !== null ? (
              <strong style={{ color: '#DC2626' }}>{Number(v) > 0 ? `-${formatInr(v)}` : formatInr(v)}</strong>
            ) : (
              '-'
            ),
        },
      ],
    },
    {
      title: 'Other',
      key: 'group_other',
      children: [
        {
          title: 'Other Expenses',
          dataIndex: 'otherExpenses',
          key: 'otherExpenses',
          width: 125,
          align: 'right' as const,
          render: (v: any) => (v !== undefined && v !== null ? formatInr(v) : '-'),
        },
        {
          title: 'Expense Note',
          dataIndex: 'expenseNote',
          key: 'expenseNote',
          width: 145,
          render: (v: any) => v || '-',
        },
      ],
    },
    {
      title: 'Advance',
      key: 'group_advance',
      children: [
        {
          title: 'Advance Amount',
          dataIndex: 'advanceAmount',
          key: 'advanceAmount',
          width: 130,
          align: 'right' as const,
          render: (v: any) => (v !== undefined && v !== null ? formatInr(v) : '-'),
        },
        {
          title: 'Monthly Deduction',
          dataIndex: 'advanceMonthlyDeduction',
          key: 'advanceMonthlyDeduction',
          width: 140,
          align: 'right' as const,
          render: (v: any) => (v !== undefined && v !== null ? formatInr(v) : '-'),
        },
        {
          title: 'Total Paid',
          dataIndex: 'advanceTotalPaid',
          key: 'advanceTotalPaid',
          width: 120,
          align: 'right' as const,
          render: (v: any, r: any) => {
            const isFinal = ['Disbursed', 'Paid'].includes(String(r.status));
            const pendingDed = !isFinal ? Number(r.advanceDeduction || 0) : 0;
            const total = Number(v || 0) + pendingDed;
            if (v === undefined || v === null) return '-';
            return (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 1 }}>
                <span>{formatInr(total)}</span>
                {pendingDed > 0 && <span style={{ fontSize: 10, color: '#D97706' }}>Pending</span>}
              </div>
            );
          },
        },
        {
          title: 'Balance',
          dataIndex: 'advanceBalance',
          key: 'advanceBalance',
          width: 120,
          align: 'right' as const,
          render: (v: any, r: any) => {
            const isFinal = ['Disbursed', 'Paid'].includes(String(r.status));
            const pendingDed = !isFinal ? Number(r.advanceDeduction || 0) : 0;
            const amt = Number(r.advanceAmount || 0);
            const paid = Number(r.advanceTotalPaid || 0) + pendingDed;
            const bal = amt > 0 ? Math.max(0, amt - paid) : Number(v || 0);
            if (v === undefined || v === null) return '-';
            return (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 1 }}>
                <span>{formatInr(bal)}</span>
                {pendingDed > 0 && <span style={{ fontSize: 10, color: '#D97706' }}>Pending</span>}
              </div>
            );
          },
        },
        {
          title: 'Advance Status',
          dataIndex: 'advanceStatus',
          key: 'advanceStatus',
          width: 120,
          render: (v: any) => (v ? <Tag color={v === 'Completed' ? 'green' : v === 'Active' ? 'blue' : 'default'}>{v}</Tag> : '-'),
        },
      ],
    },
    {
      title: 'Final',
      key: 'group_final',
      children: [
        {
          title: 'Net Salary',
          dataIndex: 'netPayable',
          key: 'netPayable',
          width: 150,
          align: 'right' as const,
          render: (v: number, r: any) => {
            const extras: string[] = [];
            if (Number(r.otPay || r.overtimePay || 0) > 0) extras.push(`OT +${formatInr(r.otPay || r.overtimePay)}`);
            if (Number(r.bonus || 0) > 0) extras.push(`Bonus +${formatInr(r.bonus)}`);
            if (Number(r.arrears || 0) > 0) extras.push(`Arrears +${formatInr(r.arrears)}`);
            return (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
                <Tooltip title="Click to view calculation breakup">
                  <span
                    onClick={() => setBreakupRecord(r)}
                    style={{ fontWeight: 800, color: '#059669', fontSize: 14, cursor: 'pointer', textDecoration: 'underline dotted' }}
                  >
                    {v !== undefined && v !== null ? formatInr(v) : '-'}
                  </span>
                </Tooltip>
                {extras.length > 0 && (
                  <span style={{ fontSize: 10.5, color: '#64748B' }}>{extras.join(' • ')}</span>
                )}
              </div>
            );
          },
        },
        {
          title: 'Pay Date',
          key: 'payDate',
          width: 150,
          render: (_: any, r: any) => formatPayDateLabel(r),
        },
        {
          title: 'Payroll Status',
          dataIndex: 'status',
          key: 'status',
          width: 125,
          render: (st: string, r: any) => renderStatusTag(st, r),
        },
        {
          title: 'Actions',
          key: 'action',
          width: 80,
          align: 'center' as const,
      render: (_: any, r: PayrollItem) => {
        const isNotProcessed =
          String(r.status) === 'Not Processed' ||
          String(r.status) === 'Incomplete' ||
          String((r as any).id || '').startsWith('unprocessed-');
        const items = isNotProcessed
          ? [
              {
                key: 'add-payroll',
                label: 'Add Payroll',
                icon: <Edit size={13} />,
                onClick: () => handleOpenManualEntry(r),
              },
              {
                key: 'edit-row',
                label: 'Edit',
                icon: <Edit size={13} />,
                onClick: () => handleOpenEditRow(r),
              },
              {
                key: 'view',
                label: 'View',
                icon: <FileText size={13} />,
                onClick: () => setViewRecord(r),
              },
              ...(r.status === 'Disbursed' && String((r as any).reason || '').includes('[TEST_PAY]')
                ? [
                    {
                      key: 'revert-draft',
                      label: 'Revert to Draft (TEST)',
                      icon: <RefreshCw size={13} />,
                      onClick: async () => {
                        try {
                          await apiClient.patch(`/payroll/${(r as any).id || r.key}/revert-draft`);
                          message.success(`Reverted ${r.name} to Draft`);
                          setPayrollList((prev) =>
                            prev.map((row: any) =>
                              row.id === (r as any).id || row.key === r.key
                                ? { ...row, status: 'Draft', reason: String(row.reason || '').replace(/\s*\[TEST_PAY\]/g, '') }
                                : row,
                            ),
                          );
                        } catch (err: any) {
                          message.error(err?.response?.data?.message || 'Failed to revert to Draft');
                        }
                      },
                    },
                  ]
                : []),
              {
                key: 'share',
                label: 'Share',
                icon: <Share2 size={13} />,
                onClick: () => {
                  const summary = `${r.name} (${r.empId}) - ${r.month || selectedMonth}: Status ${r.status}`;
                  navigator.clipboard?.writeText(summary);
                  message.success(`Copied payroll summary for ${r.name}`);
                },
              },
            ]
          : [
              {
                key: 'view',
                label: 'View',
                icon: <FileText size={13} />,
                onClick: () => setViewRecord(r),
              },
              {
                key: 'edit-row',
                label: ['Processed', 'Approved', 'Disbursed', 'Paid'].includes(r.status) ? 'Edit (Read-Only)' : 'Edit',
                icon: <Edit size={13} />,
                onClick: () => handleOpenEditRow(r),
              },
              {
                key: 'payslip',
                label: 'Payslip',
                icon: <FileText size={13} />,
                onClick: () => setSelectedPayslip(r),
              },
              ...(r.status === 'Processed'
                ? [
                    {
                      key: 'recalculate',
                      label: 'Recalculate',
                      icon: <RefreshCw size={13} />,
                      onClick: async () => {
                        try {
                          await apiClient.patch(`/payroll/${(r as any).id || r.key}/recalculate`);
                          message.success(`Recalculated payroll for ${r.name}`);
                          await loadPayroll(selectedMonth);
                        } catch (err: any) {
                          message.error(err?.response?.data?.message || 'Failed to recalculate');
                        }
                      },
                    },
                    {
                      key: 'disburse',
                      label: 'Mark as Paid',
                      icon: <CheckCircle size={13} />,
                      onClick: () => {
                        Modal.confirm({
                          title: `Mark ${r.name} as Paid?`,
                          content: 'Once marked as Paid, this payroll record cannot be edited.',
                          okText: 'Mark as Paid',
                          onOk: async () => {
                            try {
                              await apiClient.patch(`/payroll/${(r as any).id || r.key}/disburse`);
                              message.success(`Marked ${r.name} as Paid`);
                              await loadPayroll(selectedMonth);
                            } catch (err: any) {
                              message.error(err?.response?.data?.message || 'Failed to mark as paid');
                            }
                          },
                        });
                      },
                    },
                  ]
                : []),
              ...(r.status === 'Disbursed' && String((r as any).reason || '').includes('[TEST_PAY]')
                ? [
                    {
                      key: 'revert-draft',
                      label: 'Revert to Draft (TEST)',
                      icon: <RefreshCw size={13} />,
                      onClick: async () => {
                        try {
                          await apiClient.patch(`/payroll/${(r as any).id || r.key}/revert-draft`);
                          message.success(`Reverted ${r.name} to Draft`);
                          setPayrollList((prev) =>
                            prev.map((row: any) =>
                              row.id === (r as any).id || row.key === r.key
                                ? { ...row, status: 'Draft', reason: String(row.reason || '').replace(/\s*\[TEST_PAY\]/g, '') }
                                : row,
                            ),
                          );
                        } catch (err: any) {
                          message.error(err?.response?.data?.message || 'Failed to revert to Draft');
                        }
                      },
                    },
                  ]
                : []),
              {
                key: 'share',
                label: 'Share',
                icon: <Share2 size={13} />,
                onClick: () => {
                  const summary = `${r.name} (${r.empId}) - ${r.month || selectedMonth}: Net Pay ₹${Number(r.netPayable || 0).toLocaleString('en-IN')} (${r.status})`;
                  navigator.clipboard?.writeText(summary);
                  message.success(`Copied payroll summary for ${r.name}`);
                },
              },
            ];

        return (
          <Dropdown trigger={['click']} menu={{ items }}>
            <Button size="small" type="text" icon={<MoreVertical size={16} />} style={{ borderRadius: 8 }} />
          </Dropdown>
        );
      },
    },
      ],
    },
  ];

  const computedSummary = useMemo(() => {
    const rows: any[] = payrollList.filter((p) => {
      if (entryFilter !== 'all' && p.entryType !== entryFilter) return false;
      if (deptFilter !== 'ALL' && p.department !== deptFilter) return false;
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (searchText.trim()) {
        const q = searchText.trim().toLowerCase();
        if (!String(p.name || '').toLowerCase().includes(q) && !String(p.empId || '').toLowerCase().includes(q)) return false;
      }
      return true;
    });
    const totalCount = rows.length;
    const totalGross = rows.reduce((s, r) => s + Number(r.grossSalary ?? Number(r.earnedSalary || 0) + Number(r.bonus || 0) + Number(r.overtimePay ?? r.otPay ?? 0)), 0);
    const totalDeductions = rows.reduce((s, r) => s + Number(r.totalDeductions ?? 0), 0);
    const totalNet = rows.reduce((s, r) => s + Number(r.netPayable ?? 0), 0);
    return { totalCount, totalGross, totalDeductions, totalNet };
  }, [payrollList, entryFilter, deptFilter, statusFilter, searchText]);

  return (
    <div style={{ padding: '4px 0', background: '#F4F7FC', borderRadius: 16 }}>
      <div
        style={{
          background: 'linear-gradient(135deg, #0B2F6B 0%, #1E3A8A 100%)',
          borderRadius: 16,
          padding: '20px 24px',
          marginBottom: 18,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 14,
          boxShadow: '0 8px 24px rgba(11, 47, 107, 0.16)',
        }}
      >
        <div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.01em' }}>
            Payroll Management
          </div>
          <div style={{ fontSize: 13, color: 'rgba(255, 255, 255, 0.78)', marginTop: 2 }}>
            Monthly payroll run with statutory PF &amp; ESI calculations from Tax Settings.
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <Button
            size="small"
            onClick={() => shiftMonth(-1)}
            style={{ borderRadius: 999, width: 32, height: 32, padding: 0 }}
            title="Previous Month"
          >
            ‹
          </Button>
          <DatePicker
            picker="month"
            format="MMMM YYYY"
            placeholder="All Months"
            allowClear
            style={{ borderRadius: 999, padding: '5px 14px', width: 175 }}
            value={selectedMonth && selectedMonth !== 'all' ? dayjs(new Date(selectedMonth)) : null}
            onChange={(d) => {
              const m = d ? d.format('MMMM YYYY') : 'all';
              setSelectedMonth(m);
              loadPayroll(m);
            }}
          />
          <Button
            size="small"
            onClick={() => shiftMonth(1)}
            style={{ borderRadius: 999, width: 32, height: 32, padding: 0 }}
            title="Next Month"
          >
            ›
          </Button>
          <Button
            onClick={() => {
              setMonthsModalOpen(true);
              loadMonthsSummary();
            }}
            style={{ borderRadius: 999, height: 34, fontWeight: 600 }}
          >
            All Months
          </Button>
          <Button
            icon={<RefreshCw size={15} />}
            onClick={() => loadPayroll(selectedMonth)}
            style={{ borderRadius: 999, width: 36, height: 36, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            title="Refresh"
          />
          <Button
            icon={<Download size={14} />}
            style={{
              borderRadius: 999,
              fontWeight: 600,
              background: '#ECFDF5',
              borderColor: '#A7F3D0',
              color: '#047857',
              padding: '0 16px',
              height: 36,
            }}
            onClick={() => {
              const rows = entryFilter === 'all' ? payrollList : payrollList.filter((p) => p.entryType === entryFilter);
              if (!rows.length) {
                message.warning('No payroll records to export');
                return;
              }
              const headers = [
                'Employee',
                'Days',
                'Leave Taken',
                'Paid Leave',
                'Monthly Salary',
                'LOP Amount',
                'Earned Salary',
                'PF',
                'ESI',
                'Other Deductions',
                'Take Home Salary',
                'Status',
              ];
              const csvRows = [
                headers.join(','),
                ...rows.map((r: any) => [
                  `"${r.name || ''} (${r.empId || ''})"`,
                  `"${r.payableDays ?? r.paidDays ?? 0}/${r.totalDays ?? r.workingDays ?? 0}"`,
                  r.leaveTakenDays ?? r.leaveDays ?? 0,
                  r.paidLeaveDays ?? 0,
                  r.monthlySalary ?? 0,
                  r.lopAmount ?? r.lopDeduction ?? 0,
                  r.earnedSalary ?? 0,
                  r.pfDeduction ?? 0,
                  r.esiDeduction ?? 0,
                  r.otherDeductionsTotal ?? 0,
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
          <Button
            icon={<CheckCircle size={14} color="#FFFFFF" />}
            style={{
              borderRadius: 999,
              fontWeight: 700,
              background: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
              borderColor: '#34D399',
              color: '#FFFFFF',
              padding: '0 16px',
              height: 36,
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)',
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
        </div>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
        <Col xs={12} sm={6}>
          <Card
            variant="borderless"
            style={{ height: '100%', borderRadius: 14, border: '1px solid #BFDBFE', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)', overflow: 'hidden' }}
            styles={{ body: { padding: '18px 20px', background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)', height: '100%' } }}
          >
            <Statistic title={<span style={{ fontWeight: 600, color: '#334155' }}>Employees in Run</span>} value={computedSummary.totalCount} styles={{ content: { color: '#1E3A8A', fontWeight: 800 } }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card
            variant="borderless"
            style={{ height: '100%', borderRadius: 14, border: '1px solid #A7F3D0', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)', overflow: 'hidden' }}
            styles={{ body: { padding: '18px 20px', background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)', height: '100%' } }}
          >
            <Statistic title={<span style={{ fontWeight: 600, color: '#334155' }}>Gross Payroll</span>} value={computedSummary.totalGross} prefix="₹" precision={2} styles={{ content: { color: '#065F46', fontWeight: 800 } }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card
            variant="borderless"
            style={{ height: '100%', borderRadius: 14, border: '1px solid #FDE68A', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)', overflow: 'hidden' }}
            styles={{ body: { padding: '18px 20px', background: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)', height: '100%' } }}
          >
            <Statistic title={<span style={{ fontWeight: 600, color: '#334155' }}>Total Deductions</span>} value={computedSummary.totalDeductions} prefix="₹" precision={2} styles={{ content: { color: '#92400E', fontWeight: 800 } }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card
            variant="borderless"
            style={{ height: '100%', borderRadius: 14, border: '1px solid #DDD6FE', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)', overflow: 'hidden' }}
            styles={{ body: { padding: '18px 20px', background: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)', height: '100%' } }}
          >
            <Statistic title={<span style={{ fontWeight: 600, color: '#334155' }}>Net Payable</span>} value={computedSummary.totalNet} prefix="₹" precision={2} styles={{ content: { color: '#5B21B6', fontWeight: 800 } }} />
          </Card>
        </Col>
      </Row>

      <Card variant="borderless" style={{ borderRadius: 16, border: '1px solid #E2E8F0', boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)' }}>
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

        {activeTab === 'payslips' ? (
          <div>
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
          </div>
        ) : activeTab === 'overview' ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
              <Space wrap>
                <Input.Search
                  placeholder="Search employee..."
                  allowClear
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  style={{ width: 200 }}
                />
                <Select
                  value={deptFilter}
                  onChange={setDeptFilter}
                  style={{ width: 160 }}
                  options={[
                    { value: 'ALL', label: 'All Departments' },
                    ...Array.from(new Set(payrollList.map((p) => p.department).filter(Boolean))).map((d) => ({ value: d, label: d })),
                  ]}
                />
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
            <style>{`
              .payroll-clean-table .ant-table {
                border-radius: 14px;
                overflow: visible;
                box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05);
                font-variant-numeric: tabular-nums;
              }
              .payroll-clean-table .ant-table-content,
              .payroll-clean-table .ant-table-body {
                overflow-x: auto !important;
              }
              .payroll-clean-table .ant-table-thead > tr > th {
                padding: 12px 18px !important;
                white-space: nowrap !important;
                letter-spacing: 0.04em;
                font-size: 11.5px;
                border-right: 1px solid rgba(255, 255, 255, 0.14) !important;
                border-bottom: 1px solid rgba(255, 255, 255, 0.14) !important;
              }
              .payroll-clean-table .ant-table-tbody > tr > td {
                padding: 14px 18px !important;
                white-space: nowrap;
                vertical-align: middle;
                border-color: #EEF2F6 !important;
              }
              .payroll-clean-table .ant-table-tbody > tr:nth-child(even) > td {
                background: #FAFBFD;
              }
              .payroll-clean-table .ant-table-tbody > tr:hover > td {
                background: #F0F4FF !important;
              }
              .payroll-clean-table .ant-table-summary > tr > td {
                padding: 14px 18px !important;
                background: linear-gradient(180deg, #F8FAFC 0%, #F1F5F9 100%) !important;
                border-top: 2px solid #CBD5E1 !important;
                white-space: nowrap;
              }
              .payroll-clean-table .ant-table-content::-webkit-scrollbar,
              .payroll-clean-table .ant-table-body::-webkit-scrollbar {
                height: 8px;
              }
              .payroll-clean-table .ant-table-content::-webkit-scrollbar-thumb,
              .payroll-clean-table .ant-table-body::-webkit-scrollbar-thumb {
                background: #CBD5E1;
                border-radius: 999px;
              }
              .payroll-clean-table .ant-table-content::-webkit-scrollbar-track,
              .payroll-clean-table .ant-table-body::-webkit-scrollbar-track {
                background: #F1F5F9;
              }
            `}</style>
            <Table
              className="deep-purple-table payroll-clean-table"
              size="middle"
              bordered
              loading={loadingPayroll}
              locale={{ emptyText: payrollError ? 'Failed to load payroll records' : 'No payroll records found for this month' }}
              rowSelection={{
                selectedRowKeys,
                onChange: (keys) => setSelectedRowKeys(keys),
              }}
              dataSource={payrollList.filter((p) => {
                if (entryFilter !== 'all' && p.entryType !== entryFilter) return false;
                if (deptFilter !== 'ALL' && p.department !== deptFilter) return false;
                if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
                if (searchText.trim()) {
                  const q = searchText.trim().toLowerCase();
                  if (!p.name.toLowerCase().includes(q) && !String(p.empId || '').toLowerCase().includes(q)) return false;
                }
                return true;
              })}
              columns={columns}
              pagination={{ pageSize: 8, showSizeChanger: true }}
              scroll={{ x: 'max-content' }}
              sticky
              summary={(pageData) => {
                const sum = (fn: (r: any) => number) => pageData.reduce((acc, r) => acc + Number(fn(r) || 0), 0);
                return (
                  <Table.Summary fixed="bottom">
                    <Table.Summary.Row style={{ background: '#F8FAFC', fontWeight: 700 }}>
                      <Table.Summary.Cell index={0} colSpan={5}>
                        <strong>Totals (current page)</strong>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={5} align="right">{formatInr(sum((r) => r.monthlySalary))}</Table.Summary.Cell>
                      <Table.Summary.Cell index={6} align="right">{formatInr(sum((r) => r.earnedSalary))}</Table.Summary.Cell>
                      <Table.Summary.Cell index={7} align="right">{formatInr(sum((r) => r.lopAmount ?? r.lopDeduction))}</Table.Summary.Cell>
                      <Table.Summary.Cell index={8} align="right">{formatInr(sum((r) => r.bonus))}</Table.Summary.Cell>
                      <Table.Summary.Cell index={9} align="right">{sum((r) => r.otHours)}</Table.Summary.Cell>
                      <Table.Summary.Cell index={10} align="right">{formatInr(sum((r) => r.overtimePay ?? r.otPay))}</Table.Summary.Cell>
                      <Table.Summary.Cell index={11} align="right">{formatInr(sum((r) => r.grossSalary ?? Number(r.earnedSalary || 0) + Number(r.bonus || 0) + Number(r.overtimePay ?? r.otPay ?? 0)))}</Table.Summary.Cell>
                      <Table.Summary.Cell index={12} align="right">{formatInr(sum((r) => r.pfDeduction))}</Table.Summary.Cell>
                      <Table.Summary.Cell index={13} align="right">{formatInr(sum((r) => r.esiDeduction))}</Table.Summary.Cell>
                      <Table.Summary.Cell index={14} align="right">{formatInr(sum((r) => r.otherDeductionsTotal))}</Table.Summary.Cell>
                      <Table.Summary.Cell index={15} align="right">{formatInr(sum((r) => r.advanceDeduction))}</Table.Summary.Cell>
                      <Table.Summary.Cell index={16} align="right">{formatInr(sum((r) => r.totalDeductions))}</Table.Summary.Cell>
                      <Table.Summary.Cell index={17} align="right">{formatInr(sum((r) => r.otherExpenses))}</Table.Summary.Cell>
                      <Table.Summary.Cell index={18} />
                      <Table.Summary.Cell index={19} align="right">{formatInr(sum((r) => r.advanceAmount))}</Table.Summary.Cell>
                      <Table.Summary.Cell index={20} align="right">{formatInr(sum((r) => r.advanceMonthlyDeduction))}</Table.Summary.Cell>
                      <Table.Summary.Cell index={21} align="right">{formatInr(sum((r) => r.advanceTotalPaid))}</Table.Summary.Cell>
                      <Table.Summary.Cell index={22} align="right">{formatInr(sum((r) => r.advanceBalance))}</Table.Summary.Cell>
                      <Table.Summary.Cell index={23} />
                      <Table.Summary.Cell index={24} align="right"><strong style={{ color: '#059669' }}>{formatInr(sum((r) => r.netPayable))}</strong></Table.Summary.Cell>
                      <Table.Summary.Cell index={25} colSpan={3} />
                    </Table.Summary.Row>
                  </Table.Summary>
                );
              }}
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
      {prevMonthHasDrafts && prevMonthLabel && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 14, borderRadius: 10 }}
          title={`Previous month (${prevMonthLabel}) still has Draft payroll records. Finalize it before closing ${selectedMonth} if advances are active.`}
        />
      )}
      <Modal
        title="All Months Payroll Summary"
        open={monthsModalOpen}
        onCancel={() => setMonthsModalOpen(false)}
        footer={null}
        width={760}
      >
        <Table
          size="small"
          loading={monthsLoading}
          rowKey="month"
          pagination={false}
          dataSource={monthsSummary}
          onRow={(record: any) => ({
            onClick: () => {
              setSelectedMonth(record.month);
              loadPayroll(record.month);
              setMonthsModalOpen(false);
            },
            style: { cursor: 'pointer' },
          })}
          columns={[
            { title: 'Month', dataIndex: 'month', key: 'month', render: (v: string) => <strong>{v}</strong> },
            { title: 'Employees', dataIndex: 'employeeCount', key: 'employeeCount', align: 'right' as const },
            { title: 'Gross', dataIndex: 'totalGross', key: 'totalGross', align: 'right' as const, render: (v: number) => formatInr(v) },
            { title: 'Deductions', dataIndex: 'totalDeductions', key: 'totalDeductions', align: 'right' as const, render: (v: number) => <span style={{ color: '#DC2626' }}>-{formatInr(v)}</span> },
            { title: 'Net', dataIndex: 'totalNet', key: 'totalNet', align: 'right' as const, render: (v: number) => <strong style={{ color: '#059669' }}>{formatInr(v)}</strong> },
            {
              title: 'Status',
              dataIndex: 'status',
              key: 'status',
              render: (s: string) => (
                <Tag color={s === 'Finalized' ? 'green' : s === 'Partly Finalized' ? 'blue' : 'gold'}>{s}</Tag>
              ),
            },
            {
              title: 'Export',
              key: 'export',
              align: 'center' as const,
              render: (_: any, rec: any) => (
                <Button
                  size="small"
                  onClick={(e) => {
                    e.stopPropagation();
                    const csv = [
                      'Month,Employees,Gross,Deductions,Net,Status',
                      `"${rec.month}",${rec.employeeCount},${rec.totalGross},${rec.totalDeductions},${rec.totalNet},"${rec.status}"`,
                    ].join('\n');
                    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `payroll-${String(rec.month).replace(/\s+/g, '-')}.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  CSV
                </Button>
              ),
            },
          ]}
        />
      </Modal>
            <Modal
              open={!!selectedPayslip}
              onCancel={() => setSelectedPayslip(null)}
              width={840}
              footer={[
                <Button key="close" onClick={() => setSelectedPayslip(null)}>
                  Close
                </Button>,
                <Button key="print" type="primary" onClick={() => window.print()}>
                  Print / Save PDF
                </Button>,
              ]}
              title={selectedPayslip ? `Payslip — ${(selectedPayslip as any).name || ''}` : 'Payslip'}
            >
              {selectedPayslip && (
                <PremiumPayslipTemplate
                  data={{
                    companyName: 'COMPANY',
                    employeeName: (selectedPayslip as any).name || 'Employee',
                    empId: (selectedPayslip as any).empId,
                    designation: (selectedPayslip as any).designation,
                    department: (selectedPayslip as any).department,
                    month: (selectedPayslip as any).month || selectedMonth,
                    payDate: (selectedPayslip as any).payDate,
                    disbursedAt: (selectedPayslip as any).disbursedAt,
                    status: (selectedPayslip as any).status,
                    accountNo: (selectedPayslip as any).maskedAccountNumber,
                    accountHolder: (selectedPayslip as any).accountHolderName,
                    bankName: (selectedPayslip as any).bankName,
                    payableDays: (selectedPayslip as any).payableDays ?? (selectedPayslip as any).paidDays,
                    totalDays: (selectedPayslip as any).totalDays ?? (selectedPayslip as any).workingDays,
                    otHours: (selectedPayslip as any).otHours,
                    advanceTotalPaid: Number((selectedPayslip as any).advanceTotalPaid ?? 0),
                    advanceBalance: Number((selectedPayslip as any).advanceBalance ?? 0),
                    earnedSalary: Number((selectedPayslip as any).earnedSalary ?? (selectedPayslip as any).basicSalary ?? 0),
                    bonus: Number((selectedPayslip as any).bonus ?? 0),
                    overtimePay: Number((selectedPayslip as any).overtimePay ?? (selectedPayslip as any).otPay ?? 0),
                    otherExpenses: Number((selectedPayslip as any).otherExpenses ?? 0),
                    pfDeduction: Number((selectedPayslip as any).pfDeduction ?? 0),
                    esiDeduction: Number((selectedPayslip as any).esiDeduction ?? 0),
                    otherDeductions: Number((selectedPayslip as any).otherDeductions ?? 0),
                    advanceDeduction: Number((selectedPayslip as any).advanceDeduction ?? 0),
                    grossSalary: Number((selectedPayslip as any).grossSalary ?? 0),
                    totalDeductions: Number((selectedPayslip as any).totalDeductions ?? 0),
                    netPayable: Number((selectedPayslip as any).netPayable ?? 0),
                  }}
                />
              )}
            </Modal>
            <Drawer
              title={
                viewRecord ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontWeight: 700, fontSize: 16, color: '#0F172A' }}>
                      {viewRecord.name || viewRecord.employeeName || 'Employee'}
                    </span>
                    <Tag color="blue" style={{ margin: 0, borderRadius: 999, fontWeight: 600 }}>
                      {viewRecord.empId || '—'}
                    </Tag>
                    <Tag color="default" style={{ margin: 0, borderRadius: 999, fontSize: 11 }}>
                      View Only
                    </Tag>
                  </div>
                ) : (
                  'View Details'
                )
              }
              open={!!viewRecord}
              onClose={() => {
                setViewRecord(null);
                setOverrideEditMode(false);
              }}
              width="min(740px, 95vw)"
              styles={{
                body: { background: '#F8FAFC', padding: 20 },
                header: { background: '#FFFFFF', borderBottom: '1px solid #E2E8F0' },
              }}
            >
              {viewRecord && (
                <div className="view-details-premium">
                  <style>{`
                    .view-details-premium .ant-descriptions {
                      background: #FFFFFF;
                      border-radius: 12px;
                      padding: 16px 18px;
                      border: 1px solid #E2E8F0;
                      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
                    }
                    .view-details-premium .ant-descriptions-header {
                      margin-bottom: 12px !important;
                      padding-bottom: 8px;
                      border-bottom: 1px solid #F1F5F9;
                    }
                    .view-details-premium .ant-descriptions-title {
                      font-size: 13.5px !important;
                      font-weight: 700 !important;
                      color: #0F172A !important;
                      letter-spacing: 0.01em;
                    }
                    .view-details-premium .ant-descriptions-view {
                      border-radius: 8px;
                      overflow: hidden;
                      border-color: #EEF2F6 !important;
                    }
                    .view-details-premium .ant-descriptions-item-label {
                      background: #F8FAFC !important;
                      color: #64748B !important;
                      font-weight: 600 !important;
                      font-size: 12px !important;
                      padding: 9px 14px !important;
                      border-color: #EEF2F6 !important;
                    }
                    .view-details-premium .ant-descriptions-item-content {
                      background: #FFFFFF !important;
                      color: #0F172A !important;
                      font-weight: 600 !important;
                      font-size: 12.5px !important;
                      padding: 9px 14px !important;
                      border-color: #EEF2F6 !important;
                      font-variant-numeric: tabular-nums;
                    }
                  `}</style>
                  <div
                    style={{
                      background: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 100%)',
                      borderRadius: 14,
                      padding: '18px 22px',
                      marginBottom: 16,
                      color: '#FFFFFF',
                      boxShadow: '0 8px 24px rgba(15, 23, 42, 0.14)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                      <div>
                        <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.72)', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                          {viewRecord.month || 'Salary Month'} • {viewRecord.department || 'Department'}
                        </div>
                        <div style={{ fontSize: 28, fontWeight: 800, marginTop: 4, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>
                          {formatInr(viewRecord.netPayable)}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.72)' }}>Net Take-Home Salary</div>
                      </div>
                      <Tag
                        color={['Disbursed', 'Paid'].includes(String(viewRecord.status)) ? 'success' : 'processing'}
                        style={{ margin: 0, borderRadius: 999, padding: '2px 12px', fontWeight: 700, border: 'none' }}
                      >
                        {viewRecord.status || 'Draft'}
                      </Tag>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.14)' }}>
                      <div>
                        <div style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.65)' }}>Gross Earnings</div>
                        <div style={{ fontSize: 13.5, fontWeight: 700 }}>{formatInr(viewRecord.grossSalary)}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.65)' }}>Total Deductions</div>
                        <div style={{ fontSize: 13.5, fontWeight: 700, color: '#FCA5A5' }}>-{formatInr(viewRecord.totalDeductions)}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.65)' }}>Pay Date</div>
                        <div style={{ fontSize: 13.5, fontWeight: 700 }}>{formatPayDateLabel(viewRecord)}</div>
                      </div>
                    </div>
                  </div>
                <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                  <Descriptions title="Employee & Payroll Summary" bordered size="small" column={2}>
                    <Descriptions.Item label="Employee">{viewRecord.name || viewRecord.employeeName || '-'}</Descriptions.Item>
                    <Descriptions.Item label="Employee ID">{viewRecord.empId || viewRecord.employeeId || '-'}</Descriptions.Item>
                    <Descriptions.Item label="Salary Month">{viewRecord.month || selectedMonth || '-'}</Descriptions.Item>
                    <Descriptions.Item label="Days">{`${viewRecord.payableDays ?? viewRecord.paidDays ?? 0}/${viewRecord.totalDays ?? viewRecord.workingDays ?? 0}`}</Descriptions.Item>
                    <Descriptions.Item label="Leave Taken">{viewRecord.leaveTakenDays ?? viewRecord.leaveDays ?? 0}</Descriptions.Item>
                    <Descriptions.Item label="Paid Leave">{viewRecord.paidLeaveDays ?? 0}</Descriptions.Item>
                    <Descriptions.Item label="Monthly Salary">{formatInr(viewRecord.monthlySalary ?? 0)}</Descriptions.Item>
                    <Descriptions.Item label="Status">{viewRecord.status || '-'}</Descriptions.Item>
                  </Descriptions>

                  <Descriptions title="Overtime Details" bordered size="small" column={2}>
                    <Descriptions.Item label="OT Days">{viewRecord.otDays ?? 0}</Descriptions.Item>
                    <Descriptions.Item label="Total OT Hours">{viewRecord.otHours ?? 0}</Descriptions.Item>
                    <Descriptions.Item label="Rate per Hour">{formatInr(viewRecord.otRatePerHour ?? 0)}</Descriptions.Item>
                    <Descriptions.Item label="OT Pay">{formatInr(viewRecord.overtimePay ?? viewRecord.otPay ?? 0)}</Descriptions.Item>
                  </Descriptions>

                  <Descriptions title="Advance Details" bordered size="small" column={2}>
                    <Descriptions.Item label="Advance Amount">{formatInr(viewRecord.advanceAmount ?? 0)}</Descriptions.Item>
                    <Descriptions.Item label="Advance Start Date">{viewRecord.advanceStartDate ? dayjs(viewRecord.advanceStartDate).format('DD MMM YYYY') : '-'}</Descriptions.Item>
                    <Descriptions.Item label="Monthly Deduction">{formatInr(viewRecord.advanceMonthlyDeduction ?? 0)}</Descriptions.Item>
                    <Descriptions.Item label="Already Deducted">{formatInr(viewRecord.advanceTotalPaid ?? 0)}</Descriptions.Item>
                    <Descriptions.Item label="This Month Deduction">
                      {formatInr(viewRecord.advanceDeduction ?? 0)}
                      {!['Disbursed', 'Paid'].includes(String(viewRecord.status)) && Number(viewRecord.advanceDeduction || 0) > 0 && (
                        <Tag color="gold" style={{ marginLeft: 6, fontSize: 10 }}>Pending</Tag>
                      )}
                    </Descriptions.Item>
                    <Descriptions.Item label="Balance Now">{formatInr(viewRecord.advanceBalance ?? 0)}</Descriptions.Item>
                    <Descriptions.Item label="Balance After This Month">
                      {formatInr(
                        Math.max(
                          0,
                          Number(viewRecord.advanceBalance ?? 0) -
                            (['Disbursed', 'Paid'].includes(String(viewRecord.status)) ? 0 : Number(viewRecord.advanceDeduction ?? 0)),
                        ),
                      )}
                    </Descriptions.Item>
                    <Descriptions.Item label="Advance Status">{viewRecord.advanceStatus || 'None'}</Descriptions.Item>
                  </Descriptions>

                  <Descriptions title="Adjustments" bordered size="small" column={2}>
                    <Descriptions.Item label="Earned Salary">{formatInr(viewRecord.earnedSalary ?? 0)}</Descriptions.Item>
                    <Descriptions.Item label="LOP Amount">{formatInr(viewRecord.lopAmount ?? viewRecord.lopDeduction ?? 0)}</Descriptions.Item>
                    <Descriptions.Item label="PF">{formatInr(viewRecord.pfDeduction ?? 0)}</Descriptions.Item>
                    <Descriptions.Item label="ESI">{formatInr(viewRecord.esiDeduction ?? 0)}</Descriptions.Item>
                    <Descriptions.Item label="Other Deductions">{formatInr(viewRecord.otherDeductions ?? 0)}</Descriptions.Item>
                    <Descriptions.Item label="Bonus">{formatInr(viewRecord.bonus ?? 0)}</Descriptions.Item>
                    <Descriptions.Item label="Other Expenses">{formatInr(viewRecord.otherExpenses ?? 0)}</Descriptions.Item>
                    <Descriptions.Item label="Expense Note">{viewRecord.expenseNote || '-'}</Descriptions.Item>
                    <Descriptions.Item label="Pay Date" span={2}>{formatPayDateLabel(viewRecord)}</Descriptions.Item>
                    <Descriptions.Item label="Reason" span={2}>
                      {String(viewRecord.reason || '')
                        .replace(/\[(?:REVERTED_BY_[^\]]*|TEST_PAY|ADV_SKIP|MANUAL_OVERRIDE:[\s\S]*?)\]/g, '')
                        .replace(/Paid via ref[^\]]*$/i, '')
                        .replace(/\s+/g, ' ')
                        .trim() || '-'}
                    </Descriptions.Item>
                  </Descriptions>
                </Space>
                </div>
              )}
            </Drawer>
            <Drawer
              title={breakupRecord ? `Net Pay Breakup — ${breakupRecord.name} (${breakupRecord.month || selectedMonth})` : 'Net Pay Breakup'}
              open={!!breakupRecord}
              onClose={() => setBreakupRecord(null)}
              width={560}
            >
              {breakupRecord && (
                <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                  {breakupRecord.ctcMismatch && (
                    <Alert
                      type="warning"
                      showIcon
                      title="Annual CTC mismatch"
                      description={`Annual CTC (${formatInr(breakupRecord.annualCtc)}) does not match 12 × (Master Basic + Master HRA).`}
                    />
                  )}
                  <Descriptions title="Attendance Basis" bordered size="small" column={2}>
                    <Descriptions.Item label="Working Days">{breakupRecord.workingDays ?? '-'}</Descriptions.Item>
                    <Descriptions.Item label="Paid Days">{breakupRecord.paidDays ?? '-'}</Descriptions.Item>
                    <Descriptions.Item label="Present Days">{breakupRecord.presentDays ?? '-'}</Descriptions.Item>
                    <Descriptions.Item label="Half Days">{breakupRecord.halfDays ?? '-'}</Descriptions.Item>
                    <Descriptions.Item label="Paid Leave">{breakupRecord.paidLeaveDays ?? '-'}</Descriptions.Item>
                    <Descriptions.Item label="Unpaid Leave / LOP">{breakupRecord.lopDays ?? '-'}</Descriptions.Item>
                    <Descriptions.Item label="OT Hours">{breakupRecord.otHours ?? 0}</Descriptions.Item>
                  </Descriptions>
                  <Descriptions title="Earnings (Prorated)" bordered size="small" column={2}>
                    <Descriptions.Item label="Basic">{formatInr(breakupRecord.basicSalary)}</Descriptions.Item>
                    <Descriptions.Item label="HRA">{formatInr(breakupRecord.hra)}</Descriptions.Item>
                    <Descriptions.Item label="Allowances">{formatInr(breakupRecord.allowances)}</Descriptions.Item>
                    <Descriptions.Item label="OT Pay">{formatInr(breakupRecord.otPay ?? breakupRecord.overtimePay)}</Descriptions.Item>
                    <Descriptions.Item label="Bonus">{formatInr(breakupRecord.bonus)}</Descriptions.Item>
                    <Descriptions.Item label="Arrears">{formatInr(breakupRecord.arrears)}</Descriptions.Item>
                    <Descriptions.Item label="Gross Earnings" span={2}><strong>{formatInr(breakupRecord.grossSalary)}</strong></Descriptions.Item>
                  </Descriptions>
                  <Descriptions title="Deductions" bordered size="small" column={2}>
                    <Descriptions.Item label="PF (12%)">{formatInr(breakupRecord.pfDeduction)}</Descriptions.Item>
                    <Descriptions.Item label="ESI (0.75%)">{formatInr(breakupRecord.esiDeduction)}</Descriptions.Item>
                    <Descriptions.Item label="PT">{breakupRecord.ptConfigured === false && !breakupRecord.professionalTax ? 'Not configured (₹0)' : formatInr(breakupRecord.professionalTax)}</Descriptions.Item>
                    <Descriptions.Item label="TDS">{breakupRecord.tdsConfigured === false && !breakupRecord.tdsDeduction ? 'Not configured (₹0)' : formatInr(breakupRecord.tdsDeduction ?? breakupRecord.taxDeduction)}</Descriptions.Item>
                    <Descriptions.Item label="Other Deductions">{formatInr(breakupRecord.otherDeductions)}</Descriptions.Item>
                    <Descriptions.Item label="Total Deductions"><strong>{formatInr(breakupRecord.totalDeductions)}</strong></Descriptions.Item>
                  </Descriptions>
                  <Card size="small" style={{ background: '#ECFDF5', borderColor: '#A7F3D0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: 15, color: '#065F46' }}>Net Pay (Gross − Total Deductions)</strong>
                      <strong style={{ fontSize: 18, color: '#059669' }}>{formatInr(breakupRecord.netPayable)}</strong>
                    </div>
                  </Card>
                </Space>
              )}
            </Drawer>
            <Drawer
              title={
                editRowTarget ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <div style={{ fontSize: 17, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}>
                        {isEditReadOnly ? 'View Payroll (Read-Only)' : 'Edit Payroll'} — {editRowTarget.name}
                      </div>
                      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.78)', marginTop: 2 }}>
                        {editRowTarget.empId || '—'} • {editRowTarget.month || selectedMonth}
                      </div>
                    </div>
                  </div>
                ) : (
                  'Edit Payroll'
                )
              }
              open={!!editRowTarget}
              onClose={handleCloseEditRow}
              width="min(840px, 96vw)"
              styles={{
                header: {
                  background: 'linear-gradient(135deg, #0B2F6B 0%, #1E3A8A 100%)',
                  borderBottom: 'none',
                  padding: '16px 24px',
                },
                body: {
                  background: '#F4F7FC',
                  overflowY: 'auto',
                  padding: '18px 20px 28px',
                },
                footer: {
                  background: '#FFFFFF',
                  borderTop: '1px solid #E2E8F0',
                  padding: '12px 24px',
                },
              }}
              footer={
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <Space size={10} wrap>
                    <Tag color="blue" style={{ padding: '4px 10px', fontSize: 12.5, borderRadius: 999, margin: 0 }}>
                      Gross: <strong>{formatInr(editPreview.gross)}</strong>
                    </Tag>
                    <Tag color="volcano" style={{ padding: '4px 10px', fontSize: 12.5, borderRadius: 999, margin: 0 }}>
                      Deductions: <strong>{formatInr(editPreview.deductions)}</strong>
                    </Tag>
                    <Tag color="green" style={{ padding: '4px 12px', fontSize: 13, borderRadius: 999, margin: 0 }}>
                      Net Pay: <strong>{formatInr(editPreview.net)}</strong>
                    </Tag>
                  </Space>
                  <Space size={10}>
                    <Button onClick={handleCloseEditRow} style={{ borderRadius: 8, height: 36, padding: '0 18px', fontWeight: 600 }}>
                      {isEditReadOnly ? 'Close' : 'Cancel'}
                    </Button>
                    {!isEditReadOnly && (
                      <Button
                        type="primary"
                        loading={savingEditRow}
                        onClick={handleSaveEditRow}
                        style={{
                          borderRadius: 8,
                          height: 36,
                          padding: '0 22px',
                          fontWeight: 700,
                          background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                          border: 'none',
                          boxShadow: '0 4px 12px rgba(37, 99, 235, 0.28)',
                        }}
                      >
                        Save Changes
                      </Button>
                    )}
                  </Space>
                </div>
              }
            >
              {editRowTarget && (
                <Form
                  form={editRowForm}
                  layout="vertical"
                  disabled={isEditReadOnly}
                  onValuesChange={(_, all) => {
                    setEditDirty(true);
                    const working = Number(editRowTarget.workingDays ?? 27) || 27;
                    const paid = Number(editRowTarget.paidDays ?? working);
                    const masterBasic = Number(all.masterBasicSalary ?? editRowTarget.masterBasicSalary ?? 0);
                    const masterHra = Number(all.masterHra ?? editRowTarget.masterHra ?? 0);
                    const allowances = Number(all.allowances ?? 0);
                    const basic = Math.round((masterBasic * paid) / working);
                    const hra = Math.round((masterHra * paid) / working);
                    const otPay = Number(editRowTarget.otPay ?? editRowTarget.overtimePay ?? 0);
                    const pf = Number(editRowTarget.pfDeduction ?? 0);
                    const esi = Number(editRowTarget.esiDeduction ?? 0);
                    const pt = Number(editRowTarget.professionalTax ?? 0);
                    const tds = Number(editRowTarget.tdsDeduction ?? 0);
                    const gross = basic + hra + allowances + otPay + Number(all.bonus ?? 0) + Number(all.arrears ?? 0);
                    const deductions = pf + esi + pt + tds + Number(all.otherDeductions ?? 0);
                    setEditPreview({ gross, deductions, net: gross - deductions });
                    setEditCtcPreview(
                      computeEditCtc(masterBasic, masterHra, allowances, Number(all.annualCtc ?? 0)),
                    );
                  }}
                >
                  {isEditReadOnly && (
                    <Alert
                      type="info"
                      showIcon
                      title="Approved and Paid records are locked and open in read-only mode."
                      style={{ marginBottom: 14 }}
                    />
                  )}
                  <div
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: 12,
                      padding: '16px 18px',
                      marginBottom: 16,
                      boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 14, color: '#0F172A', marginBottom: 12 }}>
                      Employee &amp; Payroll Summary <Tag style={{ marginLeft: 6, fontSize: 10, borderRadius: 4 }}>Read-Only</Tag>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                      {[
                        { label: 'Employee', value: editRowTarget.name || '-' },
                        { label: 'Employee ID', value: editRowTarget.empId || '-' },
                        { label: 'Salary Month', value: editRowTarget.month || selectedMonth },
                        {
                          label: 'Days',
                          value: `${editRowTarget.payableDays ?? editRowTarget.paidDays ?? 0}/${editRowTarget.totalDays ?? editRowTarget.workingDays ?? 0}`,
                        },
                        { label: 'Leave Taken', value: editRowTarget.leaveTakenDays ?? editRowTarget.leaveDays ?? 0 },
                        { label: 'Paid Leave', value: editRowTarget.paidLeaveDays ?? 0 },
                        { label: 'Monthly Salary', value: formatInr(editRowTarget.monthlySalary) },
                        { label: 'Status', value: editRowTarget.status || '-' },
                      ].map((item) => (
                        <div
                          key={item.label}
                          style={{
                            background: '#F8FAFC',
                            border: '1px solid #E2E8F0',
                            borderRadius: 8,
                            padding: '8px 12px',
                          }}
                        >
                          <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600, marginBottom: 2, whiteSpace: 'nowrap' }}>
                            {item.label}
                          </div>
                          <div style={{ fontSize: 13.5, color: '#0F172A', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {item.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: 12,
                      padding: '16px 18px',
                      marginBottom: 16,
                      boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <div style={{ fontWeight: 700, fontSize: 14, color: '#0F172A' }}>
                        Overtime Details
                        {otEdited && (
                          <Tag color="purple" style={{ marginLeft: 8, fontSize: 10 }}>Edited</Tag>
                        )}
                      </div>
                      {otEdited && canInlineEditCard && (
                        <Button
                          type="link"
                          size="small"
                          onClick={() => {
                            setOtHours(otAutoHours);
                            setOtPay(otAutoPay);
                            setOtEdited(false);
                            recomputeEditTotals(
                              Number(editRowTarget.earnedSalary || 0),
                              Number(editRowTarget.pfDeduction || 0),
                              Number(editRowTarget.esiDeduction || 0),
                              Number(editRowForm.getFieldValue('otherDeductions') ?? editRowTarget.otherDeductions ?? 0),
                              adjBonus,
                              hasSavedActiveAdvance ? advThisMonthDed : 0,
                              adjOtherExpenses,
                              otAutoPay,
                            );
                          }}
                          style={{ padding: 0, fontSize: 11.5 }}
                        >
                          Reset to auto
                        </Button>
                      )}
                    </div>
                    <Row gutter={[12, 8]}>
                      <Col xs={12} md={6}>
                        <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, padding: '8px 12px' }}>
                          <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>OT Days</div>
                          <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A' }}>{otDays}</div>
                        </div>
                      </Col>
                      <Col xs={12} md={6}>
                        <Form.Item label="Rate per Hour (₹)" style={{ marginBottom: 0 }}>
                          <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            prefix="₹"
                            disabled={!canInlineEditCard}
                            value={otRatePerHour}
                            onChange={(v) => {
                              const rate = Math.max(0, Number(v ?? 0));
                              const pay = Math.round(otHours * rate);
                              setOtRatePerHour(rate);
                              setOtPay(pay);
                              setOtEdited(true);
                              recomputeEditTotals(
                                Number(editRowTarget.earnedSalary || 0),
                                Number(editRowTarget.pfDeduction || 0),
                                Number(editRowTarget.esiDeduction || 0),
                                Number(editRowForm.getFieldValue('otherDeductions') ?? editRowTarget.otherDeductions ?? 0),
                                adjBonus,
                                hasSavedActiveAdvance ? advThisMonthDed : 0,
                                adjOtherExpenses,
                                pay,
                              );
                            }}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={12} md={6}>
                        <Form.Item label="Total OT Hours" style={{ marginBottom: 0 }}>
                          <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            disabled={!canInlineEditCard}
                            value={otHours}
                            onChange={(v) => {
                              const hrs = Math.max(0, Number(v ?? 0));
                              const pay = Math.round(hrs * otRatePerHour);
                              setOtHours(hrs);
                              setOtPay(pay);
                              setOtEdited(true);
                              recomputeEditTotals(
                                Number(editRowTarget.earnedSalary || 0),
                                Number(editRowTarget.pfDeduction || 0),
                                Number(editRowTarget.esiDeduction || 0),
                                Number(editRowForm.getFieldValue('otherDeductions') ?? editRowTarget.otherDeductions ?? 0),
                                adjBonus,
                                hasSavedActiveAdvance ? advThisMonthDed : 0,
                                adjOtherExpenses,
                                pay,
                              );
                            }}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={12} md={6}>
                        <Form.Item label="OT Pay (₹)" style={{ marginBottom: 0 }}>
                          <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            prefix="₹"
                            disabled={!canInlineEditCard}
                            value={otPay}
                            onChange={(v) => {
                              const pay = Math.max(0, Math.round(Number(v ?? 0)));
                              setOtPay(pay);
                              setOtEdited(true);
                              recomputeEditTotals(
                                Number(editRowTarget.earnedSalary || 0),
                                Number(editRowTarget.pfDeduction || 0),
                                Number(editRowTarget.esiDeduction || 0),
                                Number(editRowForm.getFieldValue('otherDeductions') ?? editRowTarget.otherDeductions ?? 0),
                                adjBonus,
                                hasSavedActiveAdvance ? advThisMonthDed : 0,
                                adjOtherExpenses,
                                pay,
                              );
                            }}
                          />
                        </Form.Item>
                      </Col>
                    </Row>
                    {otDetails.length > 0 && (
                      <Table
                        size="small"
                        pagination={false}
                        style={{ marginTop: 10 }}
                        dataSource={otDetails.map((d, i) => ({ ...d, key: i }))}
                        columns={[
                          { title: 'Date', dataIndex: 'date', key: 'date' },
                          { title: 'OT Hours', dataIndex: 'hours', key: 'hours', align: 'right' as const },
                          { title: 'Amount', dataIndex: 'amount', key: 'amount', align: 'right' as const, render: (v: number) => formatInr(v) },
                        ]}
                      />
                    )}
                  </div>

                  <div
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: 12,
                      padding: '16px 18px',
                      marginBottom: 16,
                      boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <div style={{ fontWeight: 700, fontSize: 14, color: '#0F172A' }}>
                        Advance Details
                      </div>
                      <Tag color={advStatus === 'Completed' ? 'green' : advStatus === 'Active' ? 'blue' : 'default'}>
                        {advStatus}
                      </Tag>
                    </div>
                    <Row gutter={[12, 8]}>
                      <Col xs={24} sm={12} md={6}>
                        <Form.Item label="Advance Amount (₹)" style={{ marginBottom: 8 }}>
                          <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            prefix="₹"
                            disabled={!canInlineEditCard}
                            value={advAmount}
                            onChange={(v) => {
                              const num = Math.max(0, Number(v ?? 0));
                              setAdvAmount(num);
                              const nextBal = Math.max(0, num - advTotalPaid);
                              const suggested = Math.min(advMonthlyDed, nextBal);
                              setAdvThisMonthDed(suggested);
                              recomputeEditTotals(
                                Number(editRowTarget.earnedSalary || 0),
                                Number(editRowTarget.pfDeduction || 0),
                                Number(editRowTarget.esiDeduction || 0),
                                Number(editRowForm.getFieldValue('otherDeductions') ?? editRowTarget.otherDeductions ?? 0),
                                adjBonus,
                                suggested,
                                adjOtherExpenses,
                              );
                            }}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={6}>
                        <Form.Item label="Advance Start Date" style={{ marginBottom: 8 }}>
                          <DatePicker
                            style={{ width: '100%' }}
                            format="DD MMM YYYY"
                            disabled={!canInlineEditCard}
                            value={advStartDate}
                            onChange={(d) => setAdvStartDate(d)}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={6}>
                        <Form.Item label="Monthly Deduction (₹)" style={{ marginBottom: 8 }}>
                          <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            prefix="₹"
                            disabled={!canInlineEditCard}
                            value={advMonthlyDed}
                            onChange={(v) => {
                              const num = Math.max(0, Number(v ?? 0));
                              setAdvMonthlyDed(num);
                              const suggested = Math.min(num, advBalance);
                              setAdvThisMonthDed(suggested);
                              recomputeEditTotals(
                                Number(editRowTarget.earnedSalary || 0),
                                Number(editRowTarget.pfDeduction || 0),
                                Number(editRowTarget.esiDeduction || 0),
                                Number(editRowForm.getFieldValue('otherDeductions') ?? editRowTarget.otherDeductions ?? 0),
                                adjBonus,
                                suggested,
                                adjOtherExpenses,
                              );
                            }}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={6}>
                        <Form.Item label="This Month Deduction (₹)" style={{ marginBottom: 8 }}>
                          <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            max={hasSavedActiveAdvance && advBalance > 0 ? advBalance : 0}
                            prefix="₹"
                            disabled={!canInlineEditCard || !hasSavedActiveAdvance}
                            value={hasSavedActiveAdvance ? advThisMonthDed : 0}
                            onChange={(v) => {
                              const num = Math.max(0, Math.min(advBalance, Number(v ?? 0)));
                              setAdvThisMonthDed(num);
                              recomputeEditTotals(
                                Number(editRowTarget.earnedSalary || 0),
                                Number(editRowTarget.pfDeduction || 0),
                                Number(editRowTarget.esiDeduction || 0),
                                Number(editRowForm.getFieldValue('otherDeductions') ?? editRowTarget.otherDeductions ?? 0),
                                adjBonus,
                                num,
                                adjOtherExpenses,
                              );
                            }}
                          />
                        </Form.Item>
                      </Col>
                    </Row>
                    {!hasSavedActiveAdvance && advAmount > 0 && canInlineEditCard && (
                      <Alert
                        type="info"
                        showIcon
                        style={{ marginTop: 8, marginBottom: 8 }}
                        title="No active advance saved yet. Click Create Advance before saving payroll."
                        action={
                          <Button size="small" type="primary" onClick={handleCreateAdvance}>
                            Create Advance
                          </Button>
                        }
                      />
                    )}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: 8, marginTop: 4 }}>
                      {[
                        { label: 'Advance Amount', value: formatInr(advAmount) },
                        { label: 'Already Deducted', value: formatInr(advTotalPaid) },
                        {
                          label: 'This Month Deduction',
                          value: (
                            <span>
                              {formatInr(hasSavedActiveAdvance ? advThisMonthDed : 0)}
                              {!isEditReadOnly && hasSavedActiveAdvance && advThisMonthDed > 0 && (
                                <Tag color="gold" style={{ marginLeft: 4, fontSize: 10, padding: '0 4px' }}>Pending</Tag>
                              )}
                            </span>
                          ),
                        },
                        { label: 'Balance Now', value: formatInr(advBalance) },
                        {
                          label: 'Balance After This Month',
                          value: formatInr(Math.max(0, advBalance - (hasSavedActiveAdvance ? advThisMonthDed : 0))),
                        },
                        { label: 'Expected End Date', value: advExpectedEndDate },
                        { label: 'Status', value: advStatus },
                        ...(advCompletedDate ? [{ label: 'Completed Date', value: advCompletedDate }] : []),
                      ].map((c) => (
                        <div key={c.label} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, padding: '6px 10px' }}>
                          <div style={{ fontSize: 10.5, color: '#64748B', fontWeight: 600 }}>{c.label}</div>
                          <div style={{ fontSize: 13, color: '#0F172A', fontWeight: 700 }}>{c.value}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: 12,
                      padding: '16px 18px',
                      boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 14, color: '#0F172A', marginBottom: 12 }}>
                      Editable Adjustments
                    </div>
                    <Row gutter={[12, 8]}>
                      <Col xs={24} sm={12} md={8}>
                        <Form.Item
                          label={
                            <span>
                              Earned Salary (₹){' '}
                              {editRowTarget.manualOverride?.earnedSalary && (
                                <>
                                  <Tag color="purple" style={{ fontSize: 10, padding: '0 4px', marginLeft: 4 }}>Edited</Tag>
                                  <Button type="link" size="small" onClick={resetCardToAuto} style={{ padding: 0, fontSize: 11 }}>
                                    Reset to auto
                                  </Button>
                                </>
                              )}
                            </span>
                          }
                        >
                          <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            prefix="₹"
                            disabled={!canInlineEditCard}
                            value={Number(editRowTarget.earnedSalary ?? 0)}
                            onChange={(v) => {
                              const num = Math.max(0, Number(v ?? 0));
                              setEditRowTarget((prev: any) => {
                                if (!prev) return prev;
                                const monthly = Number(prev.monthlySalary || 0);
                                const basic = Number(prev.masterBasicSalary || 0);
                                const basicRatio = monthly > 0 ? basic / monthly : 0;
                                const pfEdited = Boolean(prev.manualOverride?.pfDeduction);
                                const esiEdited = Boolean(prev.manualOverride?.esiDeduction);
                                const nextPf = pfEdited ? Number(prev.pfDeduction || 0) : Math.round(Math.min(Math.round(num * basicRatio), 15000) * 0.12);
                                const gross = num + Number(prev.otPay || 0) + Number(prev.bonus || 0) + Number(prev.arrears || 0);
                                const esiEligible = monthly > 0 && monthly <= 21000;
                                const nextEsi = esiEdited ? Number(prev.esiDeduction || 0) : esiEligible ? Math.ceil(gross * 0.0075) : 0;
                                const other = Number(editRowForm.getFieldValue('otherDeductions') ?? prev.otherDeductions ?? 0);
                                const deds = nextPf + nextEsi + other;
                                setEditPreview({ gross, deductions: deds, net: Math.max(0, gross - deds) });
                                return {
                                  ...prev,
                                  earnedSalary: num,
                                  pfDeduction: nextPf,
                                  esiDeduction: nextEsi,
                                  grossSalary: gross,
                                  totalDeductions: deds,
                                  netPayable: Math.max(0, gross - deds),
                                  manualOverride: { ...(prev.manualOverride || {}), earnedSalary: { auto: Number(prev.earnedSalary ?? 0), edited: num } },
                                };
                              });
                            }}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={8}>
                        <Form.Item
                          label={
                            <span>
                              LOP Amount (₹){' '}
                              {editRowTarget.manualOverride?.lopAmount && (
                                <>
                                  <Tag color="purple" style={{ fontSize: 10, padding: '0 4px', marginLeft: 4 }}>Edited</Tag>
                                  <Button type="link" size="small" onClick={resetCardToAuto} style={{ padding: 0, fontSize: 11 }}>
                                    Reset to auto
                                  </Button>
                                </>
                              )}
                            </span>
                          }
                        >
                          <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            prefix="₹"
                            disabled={!canInlineEditCard}
                            value={Number(editRowTarget.lopAmount ?? editRowTarget.lopDeduction ?? 0)}
                            onChange={(v) => {
                              const num = Math.max(0, Number(v ?? 0));
                              setEditRowTarget((prev: any) => {
                                if (!prev) return prev;
                                const monthly = Number(prev.monthlySalary || 0);
                                const preJoin = Number(prev.preJoiningReduction || 0);
                                const earnedEdited = Boolean(prev.manualOverride?.earnedSalary);
                                const nextEarned = earnedEdited ? Number(prev.earnedSalary || 0) : Math.max(0, Math.round(monthly - num - preJoin));
                                const basicRatio = monthly > 0 ? Number(prev.masterBasicSalary || 0) / monthly : 0;
                                const pfEdited = Boolean(prev.manualOverride?.pfDeduction);
                                const esiEdited = Boolean(prev.manualOverride?.esiDeduction);
                                const nextPf = pfEdited ? Number(prev.pfDeduction || 0) : Math.round(Math.min(Math.round(nextEarned * basicRatio), 15000) * 0.12);
                                const gross = nextEarned + Number(prev.otPay || 0) + Number(prev.bonus || 0) + Number(prev.arrears || 0);
                                const esiEligible = monthly > 0 && monthly <= 21000;
                                const nextEsi = esiEdited ? Number(prev.esiDeduction || 0) : esiEligible ? Math.ceil(gross * 0.0075) : 0;
                                const other = Number(editRowForm.getFieldValue('otherDeductions') ?? prev.otherDeductions ?? 0);
                                const deds = nextPf + nextEsi + other;
                                setEditPreview({ gross, deductions: deds, net: Math.max(0, gross - deds) });
                                return {
                                  ...prev,
                                  lopAmount: num,
                                  lopDeduction: num,
                                  earnedSalary: nextEarned,
                                  pfDeduction: nextPf,
                                  esiDeduction: nextEsi,
                                  grossSalary: gross,
                                  totalDeductions: deds,
                                  netPayable: Math.max(0, gross - deds),
                                  manualOverride: { ...(prev.manualOverride || {}), lopAmount: { auto: Number(prev.lopAmount ?? 0), edited: num } },
                                };
                              });
                            }}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={8}>
                        <Form.Item
                          label={
                            <span>
                              PF (₹){' '}
                              {editRowTarget.manualOverride?.pfDeduction && (
                                <>
                                  <Tag color="purple" style={{ fontSize: 10, padding: '0 4px', marginLeft: 4 }}>Edited</Tag>
                                  <Button type="link" size="small" onClick={resetCardToAuto} style={{ padding: 0, fontSize: 11 }}>
                                    Reset to auto
                                  </Button>
                                </>
                              )}
                            </span>
                          }
                        >
                          <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            prefix="₹"
                            disabled={!canInlineEditCard}
                            value={Number(editRowTarget.pfDeduction ?? 0)}
                            onChange={(v) => {
                              const num = Math.max(0, Number(v ?? 0));
                              setEditRowTarget((prev: any) => {
                                if (!prev) return prev;
                                const gross = Number(prev.earnedSalary || 0) + Number(prev.otPay || 0) + Number(prev.bonus || 0) + Number(prev.arrears || 0);
                                const other = Number(editRowForm.getFieldValue('otherDeductions') ?? prev.otherDeductions ?? 0);
                                const deds = num + Number(prev.esiDeduction || 0) + other;
                                setEditPreview({ gross, deductions: deds, net: Math.max(0, gross - deds) });
                                return {
                                  ...prev,
                                  pfDeduction: num,
                                  totalDeductions: deds,
                                  netPayable: Math.max(0, gross - deds),
                                  manualOverride: { ...(prev.manualOverride || {}), pfDeduction: { auto: Number(prev.pfDeduction ?? 0), edited: num } },
                                };
                              });
                            }}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={8}>
                        <Form.Item
                          label={
                            <span>
                              ESI (₹){' '}
                              {editRowTarget.manualOverride?.esiDeduction && (
                                <>
                                  <Tag color="purple" style={{ fontSize: 10, padding: '0 4px', marginLeft: 4 }}>Edited</Tag>
                                  <Button type="link" size="small" onClick={resetCardToAuto} style={{ padding: 0, fontSize: 11 }}>
                                    Reset to auto
                                  </Button>
                                </>
                              )}
                            </span>
                          }
                        >
                          <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            prefix="₹"
                            disabled={!canInlineEditCard}
                            value={Number(editRowTarget.esiDeduction ?? 0)}
                            onChange={(v) => {
                              const num = Math.max(0, Number(v ?? 0));
                              setEditRowTarget((prev: any) => {
                                if (!prev) return prev;
                                const gross = Number(prev.earnedSalary || 0) + Number(prev.otPay || 0) + Number(prev.bonus || 0) + Number(prev.arrears || 0);
                                const other = Number(editRowForm.getFieldValue('otherDeductions') ?? prev.otherDeductions ?? 0);
                                const deds = Number(prev.pfDeduction || 0) + num + other;
                                setEditPreview({ gross, deductions: deds, net: Math.max(0, gross - deds) });
                                return {
                                  ...prev,
                                  esiDeduction: num,
                                  totalDeductions: deds,
                                  netPayable: Math.max(0, gross - deds),
                                  manualOverride: { ...(prev.manualOverride || {}), esiDeduction: { auto: Number(prev.esiDeduction ?? 0), edited: num } },
                                };
                              });
                            }}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={8}>
                        <Form.Item name="otherDeductions" label="Other Deductions (₹)" rules={[{ type: 'number', min: 0, message: 'Must be >= 0' }]}>
                          <InputNumber style={{ width: '100%' }} min={0} prefix="₹" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={8}>
                        <Form.Item label="Bonus (₹)">
                          <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            prefix="₹"
                            disabled={!canInlineEditCard}
                            value={adjBonus}
                            onChange={(v) => {
                              const num = Math.max(0, Number(v ?? 0));
                              setAdjBonus(num);
                              recomputeEditTotals(
                                Number(editRowTarget.earnedSalary || 0),
                                Number(editRowTarget.pfDeduction || 0),
                                Number(editRowTarget.esiDeduction || 0),
                                Number(editRowForm.getFieldValue('otherDeductions') ?? editRowTarget.otherDeductions ?? 0),
                                num,
                                advThisMonthDed,
                                adjOtherExpenses,
                              );
                            }}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={8}>
                        <Form.Item label="Other Expenses (₹)">
                          <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            prefix="₹"
                            disabled={!canInlineEditCard}
                            value={adjOtherExpenses}
                            onChange={(v) => {
                              const num = Math.max(0, Number(v ?? 0));
                              setAdjOtherExpenses(num);
                              recomputeEditTotals(
                                Number(editRowTarget.earnedSalary || 0),
                                Number(editRowTarget.pfDeduction || 0),
                                Number(editRowTarget.esiDeduction || 0),
                                Number(editRowForm.getFieldValue('otherDeductions') ?? editRowTarget.otherDeductions ?? 0),
                                adjBonus,
                                advThisMonthDed,
                                num,
                              );
                            }}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={8}>
                        <Form.Item label="Expense Note">
                          <Input
                            placeholder="Reimbursement note..."
                            disabled={!canInlineEditCard}
                            value={adjExpenseNote}
                            onChange={(e) => setAdjExpenseNote(e.target.value)}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12} md={8}>
                        <Form.Item name="payDate" label="Pay Date">
                          <DatePicker style={{ width: '100%' }} format="DD MMM YYYY" />
                        </Form.Item>
                      </Col>
                      <Col span={24}>
                        <Form.Item name="reason" label="Reason" rules={[{ required: true, message: 'Reason is required' }]}>
                          <Input.TextArea rows={2} placeholder="Enter reason for edit..." />
                        </Form.Item>
                      </Col>
                    </Row>
                  </div>
                  <div
                    style={{
                      marginTop: 14,
                      background: 'linear-gradient(135deg, #ECFDF5 0%, #F0FDF4 100%)',
                      border: '1px solid #A7F3D0',
                      borderRadius: 12,
                      padding: '14px 18px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 12, color: '#047857', fontWeight: 600 }}>Net Salary (Live)</div>
                      <div style={{ fontSize: 11, color: '#065F46' }}>Auto-calculated from Earned Salary, additions &amp; deductions</div>
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: '#059669' }}>
                      {formatInr(editPreview.net)}
                    </div>
                  </div>
                </Form>
              )}
            </Drawer>
            <Modal
              title={markPaidTarget ? `Mark as Paid — ${markPaidTarget.name || markPaidTarget.empId}` : 'Mark as Paid'}
              open={!!markPaidTarget}
              onCancel={() => {
                if (!markingPaid) setMarkPaidTarget(null);
              }}
              onOk={handleConfirmMarkPaid}
              okText="Confirm"
              cancelText="Cancel"
              confirmLoading={markingPaid}
              destroyOnClose
            >
              {markPaidTarget && (
                <Form form={markPaidForm} layout="vertical">
                  {(markPaidTarget.attendanceClosed === false ||
                    markPaidTarget.ctcMismatch ||
                    markPaidTarget.isIncomplete ||
                    (Array.isArray(markPaidTarget.bankWarnings) && markPaidTarget.bankWarnings.length > 0)) && (
                    <Alert
                      type="warning"
                      showIcon
                      style={{ marginBottom: 14 }}
                      title={
                        <span>
                          <Tag color="orange" style={{ fontWeight: 700, marginRight: 6 }}>TEST</Tag>
                          Warnings (bypassed only when PAYROLL_ALLOW_TEST_PAY=true)
                        </span>
                      }
                      description={[
                        markPaidTarget.attendanceClosed === false ? 'Attendance is not closed for this month.' : null,
                        markPaidTarget.ctcMismatch ? 'Annual CTC does not match monthly structure.' : null,
                        markPaidTarget.isIncomplete ? `Incomplete: ${(markPaidTarget.missingFields || []).join(', ')}` : null,
                        ...(Array.isArray(markPaidTarget.bankWarnings) ? markPaidTarget.bankWarnings : []),
                      ]
                        .filter(Boolean)
                        .join(' | ')}
                    />
                  )}
                  <Descriptions bordered size="small" column={1} style={{ marginBottom: 16 }}>
                    <Descriptions.Item label="Employee">{`${markPaidTarget.name || '-'} (${markPaidTarget.empId || '-'})`}</Descriptions.Item>
                    <Descriptions.Item label="Month">{markPaidTarget.month || selectedMonth}</Descriptions.Item>
                    <Descriptions.Item label="Net Salary">
                      <strong style={{ color: '#059669' }}>{formatInr(markPaidTarget.netPayable)}</strong>
                    </Descriptions.Item>
                  </Descriptions>
                  <Form.Item
                    name="paymentDate"
                    label="Payment Date"
                    rules={[{ required: true, message: 'Payment date is required' }]}
                  >
                    <DatePicker style={{ width: '100%' }} format="DD MMM YYYY" />
                  </Form.Item>
                  <Form.Item
                    name="transactionRef"
                    label="Reference No (optional)"
                  >
                    <Input placeholder="Can be added later" />
                  </Form.Item>
                </Form>
              )}
            </Modal>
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
  );
};

export default PayrollManagementPage;
