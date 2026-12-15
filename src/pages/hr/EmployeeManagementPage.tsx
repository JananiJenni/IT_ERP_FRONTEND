import React, { useState, useMemo, useEffect } from 'react';
import { employeeService } from '../../services/employeeService';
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
  Drawer,
  Tabs,
  Row,
  Col,
  Statistic,
  Tooltip,
  message,
  Progress,
  Badge,
  Avatar,
  Divider,
  InputNumber,
  Upload,
} from 'antd';
import {
  Plus,
  Building2,
  Search,
  Filter,
  Download,
  UserPlus,
  Users,
  Briefcase,
  Boxes,
  MapPin,
  Eye,
  Edit,
  Trash2,
  Mail,
  Phone,
  Calendar,
  CheckCircle,
  Clock,
  CheckSquare,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  TrendingUp,
  Award,
  Sparkles,
  ExternalLink,
  CreditCard,
  DollarSign,
  Save,
  Send,
} from 'lucide-react';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components';
import {
  UniversalTaskItem,
  INITIAL_UNIVERSAL_TASKS,
} from '../../mock/taskCommunicationStore';
import {
  AttendanceRecord,
  INITIAL_ATTENDANCE_RECORDS,
} from './attendanceData';
import { PayrollItem } from './PayrollManagementPage';

const { Text, Title } = Typography;

export interface EmployeeItem {
  key: string;
  id: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  branch: string;
  status: 'Active' | 'Inactive' | 'On Leave';
  joiningDate: string;
  salary: string;
  avatarColor?: string;
}

const INITIAL_EMPLOYEES: EmployeeItem[] = [
  { key: '1', id: 'EMP-001', name: 'Janani', email: 'janani@abctraders.com', phone: '+91 98401 23456', department: 'Executive Management', designation: 'General Manager', branch: 'Chennai HQ', status: 'Active', joiningDate: '2023-01-10', salary: '₹1,20,000', avatarColor: '#6E56CF' },
  { key: '2', id: 'EMP-002', name: 'Suresh Kumar', email: 'suresh@abctraders.com', phone: '+91 98401 88990', department: 'Service Contracts', designation: 'Senior Service Manager', branch: 'Chennai HQ', status: 'Active', joiningDate: '2023-04-15', salary: '₹85,000', avatarColor: '#0ea5e9' },
  { key: '3', id: 'EMP-003', name: 'Murugan K.', email: 'murugan@abctraders.com', phone: '+91 98402 11223', department: 'Field Services', designation: 'Lead Field Engineer', branch: 'Coimbatore Hub', status: 'Active', joiningDate: '2022-08-10', salary: '₹75,000', avatarColor: '#10b981' },
  { key: '4', id: 'EMP-004', name: 'Ananya Sharma', email: 'ananya@abctraders.com', phone: '+91 98403 44556', department: 'Human Resources', designation: 'HR Specialist', branch: 'Chennai HQ', status: 'Active', joiningDate: '2023-11-01', salary: '₹60,000', avatarColor: '#f59e0b' },
  { key: '5', id: 'EMP-005', name: 'Dinesh V.', email: 'dinesh@abctraders.com', phone: '+91 98404 77889', department: 'Technical Dispatch', designation: 'Hydraulics Specialist', branch: 'Madurai Depot', status: 'On Leave', joiningDate: '2024-01-20', salary: '₹55,000', avatarColor: '#8b5cf6' },
  { key: '6', id: 'EMP-006', name: 'Karthik Raja', email: 'karthik@abctraders.com', phone: '+91 98405 99001', department: 'Accounts & Finance', designation: 'Senior Accountant', branch: 'Chennai HQ', status: 'Inactive', joiningDate: '2022-03-01', salary: '₹70,000', avatarColor: '#ef4444' },
];

const STORAGE_EMPLOYEES_KEY = 'erp_employee_master_roster_v1';
const STORAGE_TASKS_KEY = 'erp_universal_tasks_master_v1';
const STORAGE_ATTENDANCE_KEY = 'erp_attendance_records_v1';
const STORAGE_PAYROLL_KEY = 'erp_payroll_records_master_v1';

export const EmployeeManagementPage: React.FC = () => {
  const navigate = useNavigate();

  // Master Employee State (loaded from backend API)
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);

  useEffect(() => {
    let active = true;
    const loadEmployees = async () => {
      const res = await employeeService.getAll({ limit: 100 });
      if (active && Array.isArray(res?.items)) {
        setEmployees(
          res.items.map((e: any) => ({
            key: e.id || e.key,
            id: e.empId || e.id,
            name: e.name || `${e.firstName || ''} ${e.lastName || ''}`.trim(),
            email: e.email,
            phone: e.phone || '',
            department: e.department || 'General',
            designation: e.designation || 'Employee',
            branch: e.branch || 'Head Office',
            status: e.status || 'Active',
            joiningDate: e.joiningDate || '',
            salary: e.salary || '₹0',
            avatarColor: '#6E56CF',
          })),
        );
      }
    };
    void loadEmployees();
    return () => {
      active = false;
    };
  }, []);
  const [transferEmp, setTransferEmp] = useState<EmployeeItem | null>(null);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferForm] = Form.useForm();
  const [transferHistory, setTransferHistory] = useState<Array<{
    id: string;
    empId: string;
    empName: string;
    oldDept: string;
    newDept: string;
    newTeam: string;
    newManager: string;
    effectiveDate: string;
    reason: string;
    transferredBy: string;
  }>>(() => {
    try {
      const raw = localStorage.getItem('tech_erp_team_transfers_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Master Tasks State from LocalStorage
  const [tasks] = useState<UniversalTaskItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_TASKS_KEY);
      return raw ? JSON.parse(raw) : INITIAL_UNIVERSAL_TASKS;
    } catch {
      return INITIAL_UNIVERSAL_TASKS;
    }
  });

  // Master Attendance State from LocalStorage
  const [attendanceRecords] = useState<AttendanceRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ATTENDANCE_KEY);
      return raw ? JSON.parse(raw) : INITIAL_ATTENDANCE_RECORDS;
    } catch {
      return INITIAL_ATTENDANCE_RECORDS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_EMPLOYEES_KEY, JSON.stringify(employees));
    } catch (e) {
      console.warn('Storage sync failed for employees', e);
    }
  }, [employees]);

  // Tab & Filters
  const [activeTab, setActiveTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('all');
  const [selectedBranch, setSelectedBranch] = useState('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAddDeptModalOpen, setIsAddDeptModalOpen] = useState(false);
  const [deptForm] = Form.useForm();

  // Selected Employee for 360-Degree Profile & Records Drawer
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeItem | null>(null);
  const [profileDrawerTab, setProfileDrawerTab] = useState('overview');

  // Manual Salary Entry Modal State for Employee
  const [isSalaryModalOpen, setIsSalaryModalOpen] = useState(false);
  const [salaryEmployee, setSalaryEmployee] = useState<EmployeeItem | null>(null);
  const [salaryForm] = Form.useForm();
  const [salaryCalc, setSalaryCalc] = useState({
    grossSalary: 0,
    totalDeductions: 0,
    netPay: 0,
  });

  const [form] = Form.useForm();

  // Handle salary form changes for live calculation
  const handleSalaryValuesChange = (_: any, allValues: any) => {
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

    setSalaryCalc({
      grossSalary: gross,
      totalDeductions: deductions,
      netPay: net,
    });
  };

  // Open manual salary modal for employee
  const handleOpenSalaryModal = (emp?: EmployeeItem) => {
    const target = emp || selectedEmployee || employees[0];
    setSalaryEmployee(target);
    const numericSalary = Number(target.salary.replace(/[^0-9]/g, '')) || 50000;
    const basic = Math.round(numericSalary * 0.55);
    const hra = Math.round(numericSalary * 0.25);
    const allowances = Math.round(numericSalary * 0.20);
    const pf = Math.round(basic * 0.12);
    const esi = basic < 21000 ? Math.round(basic * 0.0075) : 0;
    const tax = basic > 50000 ? Math.round(basic * 0.1) : 0;
    const advance = Number((target as any).advanceBalance || 0);
    const totalQuota = Number((target as any).totalLeaveQuota ?? 12);
    const leavesTaken = Number((target as any).leavesTaken ?? (target.status === 'On Leave' ? 5 : 2));
    const extraLeaveDays = Math.max(0, leavesTaken - totalQuota);
    const lopDeduction = extraLeaveDays > 0 ? extraLeaveDays * Math.round(numericSalary / 30) : 0;

    salaryForm.setFieldsValue({
      empId: target.id,
      month: 'November 2026',
      basicSalary: basic,
      hra: hra,
      allowances: allowances,
      overtime: 0,
      bonus: 0,
      advanceDeduction: advance,
      pfDeduction: pf,
      esiDeduction: esi,
      taxDeduction: tax,
      extraLeaveDays: extraLeaveDays,
      otherDeductions: lopDeduction,
      remarks: 'Manually logged from Employee Management',
    });

    const gross = basic + hra + allowances;
    const deductions = advance + pf + esi + tax + lopDeduction;
    setSalaryCalc({
      grossSalary: gross,
      totalDeductions: deductions,
      netPay: Math.max(0, gross - deductions),
    });

    setIsSalaryModalOpen(true);
  };

  // Save manual salary entry to Payroll Store
  const handleSaveSalaryEntry = (status: 'Draft' | 'Pending Approval') => {
    salaryForm.validateFields().then((values) => {
      const targetEmp = employees.find((e) => e.id === values.empId) || salaryEmployee;
      const empName = targetEmp ? targetEmp.name : values.empId;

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

      // Read existing payroll
      let existingPayroll: any[] = [];
      try {
        const raw = localStorage.getItem(STORAGE_PAYROLL_KEY);
        existingPayroll = raw ? JSON.parse(raw) : [];
      } catch (e) {
        existingPayroll = [];
      }

      // Duplicate check
      const duplicateIndex = existingPayroll.findIndex(
        (p: any) => p.empId === values.empId && p.month.toLowerCase() === values.month.toLowerCase()
      );

      const newRecord: PayrollItem = {
        key: duplicateIndex >= 0 ? existingPayroll[duplicateIndex].key : String(Date.now()),
        empId: values.empId,
        name: empName,
        department: targetEmp?.department || 'General',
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
        submittedAt: dayjs().format('hh:mm A'),
      };

      if (duplicateIndex >= 0) {
        existingPayroll[duplicateIndex] = newRecord;
      } else {
        existingPayroll.unshift(newRecord);
      }

      localStorage.setItem(STORAGE_PAYROLL_KEY, JSON.stringify(existingPayroll));
      message.success(
        status === 'Draft'
          ? `Salary for ${empName} saved as Draft in Payroll Suite!`
          : `Salary for ${empName} submitted for HR Approval in Payroll Suite!`
      );
      setIsSalaryModalOpen(false);
      if (status === 'Pending Approval') {
        navigate('/app/hr/payroll');
      }
    }).catch((err) => {
      console.error('Salary validation failed:', err);
      message.error('Please fill all required salary fields before submitting.');
    });
  };

  // Filtered employee roster
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const matchesSearch =
        emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.designation.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesTab =
        activeTab === 'all'
          ? true
          : activeTab === 'active'
          ? emp.status === 'Active'
          : activeTab === 'inactive'
          ? emp.status === 'Inactive'
          : activeTab === 'onleave'
          ? emp.status === 'On Leave'
          : true;

      const matchesDept = selectedDept === 'all' || emp.department === selectedDept;
      const matchesBranch = selectedBranch === 'all' || emp.branch === selectedBranch;

      return matchesSearch && matchesTab && matchesDept && matchesBranch;
    });
  }, [employees, searchTerm, activeTab, selectedDept, selectedBranch]);

  // Auto-generate Employee ID when Add New Employee modal opens
  useEffect(() => {
    if (isAddModalOpen) {
      const nextCode = `EMP-${String(employees.length + 1).padStart(3, '0')}`;
      form.setFieldsValue({ id: nextCode });
    }
  }, [isAddModalOpen, employees.length, form]);

  // Handle Add Employee
  const handleAddEmployee = async (values: any) => {
    const nameParts = String(values.name || '').trim().split(/\s+/);
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '-';
    const employeeCode =
      values.id?.trim() || `EMP-${String(employees.length + 1).padStart(3, '0')}`;

    try {
      await employeeService.create({
        employeeCode,
        firstName,
        lastName,
        email: values.email,
        phone: values.phone,
        joiningDate: values.joiningDate || new Date().toISOString().split('T')[0],
        teamAssignment: values.teamAssignment,
        reportingManagerId: values.reportingManagerId,
      });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
        (err as { message?: string })?.message ||
        'This email is already registered';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
      return;
    }

    const newEmp: EmployeeItem = {
      key: String(Date.now()),
      id: employeeCode,
      name: values.name,
      email: values.email,
      phone: values.phone,
      department: values.department,
      designation: values.designation,
      branch: values.branch,
      status: values.status || 'Active',
      joiningDate: values.joiningDate || new Date().toISOString().split('T')[0],
      salary: values.salary ? `₹${Number(values.salary).toLocaleString()}` : '₹50,000',
      avatarColor: '#6E56CF',
      ...(values.leavesTaken !== undefined ? { leavesTaken: Number(values.leavesTaken) } : {}),
      ...(values.permissionsUsed !== undefined ? { permissionsUsed: Number(values.permissionsUsed) } : {}),
    } as any;
    setEmployees([newEmp, ...employees]);
    message.success(`Employee ${values.name} enrolled successfully!`);
    setIsAddModalOpen(false);
    form.resetFields();
  };

  // Helper: Get Tasks for specific Employee
  const getEmployeeTasks = (emp: EmployeeItem) => {
    return tasks.filter(
      (t) =>
        t.assignedToId === emp.id ||
        t.assignedToName?.toLowerCase().includes(emp.name.toLowerCase()) ||
        t.assignedToEmail?.toLowerCase() === emp.email.toLowerCase()
    );
  };

  // Helper: Get Attendance Records for specific Employee
  const getEmployeeAttendance = (emp: EmployeeItem) => {
    return attendanceRecords.filter(
      (a) =>
        a.empId === emp.id ||
        a.empName?.toLowerCase().includes(emp.name.toLowerCase())
    );
  };

  // Main Roster Table Columns with Integrated Task & Attendance Quick Metrics
  const columns = [
    {
      title: 'Employee ID',
      dataIndex: 'id',
      key: 'id',
      width: 110,
      render: (text: string) => (
        <span
          style={{
            fontWeight: 800,
            color: '#4F46E5',
            fontFamily: 'monospace',
            backgroundColor: '#EEF2FF',
            padding: '3px 8px',
            borderRadius: 6,
            border: '1px solid #C7D2FE',
            fontSize: 12,
          }}
        >
          {text}
        </span>
      ),
    },
    {
      title: 'Employee Profile',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, r: EmployeeItem) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              backgroundColor: r.avatarColor || '#6E56CF',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: 15,
              boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
            }}
          >
            {name.charAt(0)}
          </div>
          <div>
            <div style={{ fontWeight: 700, color: '#0F172A', fontSize: 13.5 }}>{name}</div>
            <div style={{ fontSize: 11.5, color: '#64748B' }}>{r.email}</div>
          </div>
        </div>
      ),
    },
    {
      title: 'Department & Role',
      key: 'deptRole',
      render: (_: any, r: EmployeeItem) => (
        <div>
          <Tag color="purple" style={{ fontWeight: 650, borderRadius: 4 }}>{r.department}</Tag>
          <div style={{ fontSize: 11.5, color: '#475569', marginTop: 2, fontWeight: 500 }}>{r.designation}</div>
        </div>
      ),
    },
    {
      title: 'Branch',
      dataIndex: 'branch',
      key: 'branch',
      render: (b: string) => (
        <Space orientation="horizontal" size={4}>
          <MapPin size={13} color="#64748B" />
          <span style={{ fontSize: 12.5, color: '#334155', fontWeight: 500 }}>{b}</span>
        </Space>
      ),
    },
    {
      title: 'Assigned Tasks',
      key: 'tasksSummary',
      render: (_: any, r: EmployeeItem) => {
        const empTasks = getEmployeeTasks(r);
        const inProgress = empTasks.filter((t) => t.status === 'In Progress').length;
        const completed = empTasks.filter((t) => t.status === 'Completed').length;
        const total = empTasks.length;

        return (
          <div
            onClick={() => {
              setSelectedEmployee(r);
              setProfileDrawerTab('tasks');
            }}
            style={{ cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontWeight: 800, fontSize: 13, color: '#0F172A' }}>{total} Tasks</span>
              {inProgress > 0 && (
                <Tag color="processing" style={{ fontSize: 10, padding: '0 5px', borderRadius: 10 }}>
                  {inProgress} active
                </Tag>
              )}
            </div>
            <div style={{ fontSize: 11, color: '#16A34A', fontWeight: 600 }}>
              {completed} of {total} completed
            </div>
          </div>
        );
      },
    },
    {
      title: 'Attendance Status',
      key: 'attendanceSummary',
      render: (_: any, r: EmployeeItem) => {
        const empAtt = getEmployeeAttendance(r);
        const latestAtt = empAtt[0];
        const status = latestAtt?.status || (r.status === 'On Leave' ? 'On Leave' : 'Present');
        const isPresent = status === 'Present';

        return (
          <div
            onClick={() => {
              setSelectedEmployee(r);
              setProfileDrawerTab('attendance');
            }}
            style={{ cursor: 'pointer' }}
          >
            <Tag
              color={isPresent ? 'success' : status === 'On Leave' ? 'warning' : 'default'}
              style={{ fontWeight: 750, borderRadius: 12, padding: '1px 8px' }}
            >
              ● {status}
            </Tag>
            <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
              {latestAtt ? `In: ${latestAtt.punchIn}` : 'Punch tracking active'}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Leave Balance',
      key: 'leaveBalance',
      render: (_: any, r: EmployeeItem) => {
        const totalQuota = (r as any).totalLeaveQuota ?? 12;
        const taken = (r as any).leavesTaken ?? (r.status === 'On Leave' ? 5 : 2);
        const remaining = Math.max(0, totalQuota - taken);
        return (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Tag color="orange" style={{ fontWeight: 700, borderRadius: 10, margin: 0 }}>
                {taken} Taken
              </Tag>
              <Tag color="green" style={{ fontWeight: 700, borderRadius: 10, margin: 0 }}>
                {remaining} Left
              </Tag>
            </div>
            <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
              Quota: {totalQuota} days/yr
            </div>
          </div>
        );
      },
    },
    {
      title: 'Permissions (Max 4)',
      key: 'permissionsBalance',
      render: (_: any, r: EmployeeItem) => {
        const maxPerms = 4;
        const used = (r as any).permissionsUsed ?? (r.status === 'On Leave' ? 3 : 1);
        const left = Math.max(0, maxPerms - used);
        return (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Tag color={used >= maxPerms ? 'red' : 'blue'} style={{ fontWeight: 700, borderRadius: 10, margin: 0 }}>
                {used} / {maxPerms} Used
              </Tag>
              <Tag color={left === 0 ? 'default' : 'cyan'} style={{ fontWeight: 700, borderRadius: 10, margin: 0 }}>
                {left} Left
              </Tag>
            </div>
            <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
              Monthly limit: 4
            </div>
          </div>
        );
      },
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (st: string) => {
        const color = st === 'Active' ? 'green' : st === 'On Leave' ? 'gold' : 'default';
        return <Tag color={color} style={{ fontWeight: 700 }}>{st}</Tag>;
      },
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, record: EmployeeItem) => (
        <Space orientation="horizontal" size={6}>
          <Tooltip title="View Complete 360° Profile (Tasks & Attendance)">
            <Button
              size="small"
              type="primary"
              ghost
              style={{
                borderRadius: 8,
                fontWeight: 700,
                color: '#6E56CF',
                borderColor: '#C4B5FD',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
              onClick={() => {
                setSelectedEmployee(record);
                setProfileDrawerTab('overview');
              }}
            >
              <Eye size={13} />
              <span>Details</span>
            </Button>
          </Tooltip>
          <Tooltip title="Change Team / Transfer Employee">
            <Button
              size="small"
              style={{ borderRadius: 8, fontWeight: 700, color: '#2f5bea', borderColor: '#bfdbfe', backgroundColor: '#eff6ff' }}
              onClick={() => {
                setTransferEmp(record);
                transferForm.resetFields();
                transferForm.setFieldsValue({
                  empDisplay: `${record.id} · ${record.name}`,
                  currentDept: record.department,
                });
                setTransferModalOpen(true);
              }}
            >
              Transfer
            </Button>
          </Tooltip>
          <Tooltip title="Post Manual Salary Entry for this Employee">
            <Button
              size="small"
              type="default"
              style={{
                borderRadius: 8,
                fontWeight: 700,
                color: '#059669',
                borderColor: '#A7F3D0',
                backgroundColor: '#F0FDF4',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
              onClick={() => handleOpenSalaryModal(record)}
            >
              <CreditCard size={13} />
              <span>Salary</span>
            </Button>
          </Tooltip>
          <Tooltip title="Deactivate / Toggle Status">
            <Button
              size="small"
              type="text"
              danger
              icon={<Trash2 size={14} />}
              onClick={() => {
                setEmployees(
                  employees.map((e) =>
                    e.id === record.id
                      ? { ...e, status: e.status === 'Active' ? 'Inactive' : 'Active' }
                      : e
                  )
                );
                message.success(`Status updated for ${record.name}`);
              }}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  // Specific employee's tasks and attendance
  const currentEmpTasks = useMemo(() => {
    return selectedEmployee ? getEmployeeTasks(selectedEmployee) : [];
  }, [selectedEmployee, tasks]);

  const currentEmpAttendance = useMemo(() => {
    return selectedEmployee ? getEmployeeAttendance(selectedEmployee) : [];
  }, [selectedEmployee, attendanceRecords]);

  return (
    <div style={{ padding: '4px 0' }}>
      <PageHeader
        title="Employee Management"
        subtitle="Manage complete employee directory, personal records, assigned tasks, and real-time attendance logs."
        extra={
          <Space wrap size={[8, 8]}>
            <Button
              icon={<Download size={15} />}
              onClick={() => message.success('Employee master roster exported successfully')}
              style={{ borderRadius: 8 }}
            >
              Export
            </Button>
            <Button
              type="primary"
              icon={<UserPlus size={15} />}
              style={{
                backgroundColor: '#6E56CF',
                borderColor: '#6E56CF',
                borderRadius: 8,
                fontWeight: 700,
              }}
              onClick={() => setIsAddModalOpen(true)}
            >
              Add Employee
            </Button>
          </Space>
        }
      />

      {/* KPI Summary Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={12} sm={6}>
          <div

            style={{
              padding: '20px 24px',
              borderRadius: 16,
              backgroundColor: '#F5F3FF', backgroundImage: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)',
              boxShadow: '0 4px 18px rgba(110, 86, 207, 0.12)',
              border: '1px solid #DDD6FE',
            }}
          >
            <Statistic
              title={<span style={{ fontSize: 13, color: '#5B21B6', fontWeight: 700 }}>Total Employees</span>}
              value={employees.length}
              prefix={<Users size={18} color="#6E56CF" style={{ marginRight: 6 }} />}
              valueStyle={{ fontWeight: 800, color: '#4C1D95' }}
            />
          </div>
        </Col>
        <Col xs={12} sm={6}>
          <div

            style={{
              padding: '20px 24px',
              borderRadius: 16,
              backgroundColor: '#ECFDF5', backgroundImage: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
              boxShadow: '0 4px 18px rgba(16, 185, 129, 0.12)',
              border: '1px solid #A7F3D0',
            }}
          >
            <Statistic
              title={<span style={{ fontSize: 13, color: '#065F46', fontWeight: 700 }}>Active Employees</span>}
              value={employees.filter((e) => e.status === 'Active').length}
              prefix={<CheckCircle size={18} color="#10B981" style={{ marginRight: 6 }} />}
              valueStyle={{ fontWeight: 800, color: '#047857' }}
            />
          </div>
        </Col>
        <Col xs={12} sm={6}>
          <div
            style={{
              padding: '20px 24px',
              borderRadius: 16,
              backgroundColor: '#EFF6FF', backgroundImage: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
              boxShadow: '0 4px 18px rgba(59, 130, 246, 0.12)',
              border: '1px solid #BFDBFE',
            }}
          >
            <Statistic
              title={<span style={{ fontSize: 13, color: '#1E40AF', fontWeight: 700 }}>On Probation</span>}
              value={employees.filter((e: any) => {
                const st = String(e.status || '').toLowerCase();
                if (st === 'probation' || st === 'on probation') return true;
                if (e.probationEndDate) {
                  const end = new Date(e.probationEndDate);
                  return !Number.isNaN(end.getTime()) && end > new Date();
                }
                return false;
              }).length}
              prefix={<Clock size={18} color="#3B82F6" style={{ marginRight: 6 }} />}
              valueStyle={{ fontWeight: 800, color: '#1D4ED8' }}
            />
          </div>
        </Col>
        <Col xs={12} sm={6}>
          <div
            style={{
              padding: '20px 24px',
              borderRadius: 16,
              backgroundColor: '#FFFBEB', backgroundImage: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
              boxShadow: '0 4px 18px rgba(245, 158, 11, 0.12)',
              border: '1px solid #FDE68A',
            }}
          >
            <Statistic
              title={<span style={{ fontSize: 13, color: '#92400E', fontWeight: 700 }}>New Joiners</span>}
              value={employees.filter((e: any) => {
                const raw = e.joinDate || e.joiningDate;
                if (!raw) return false;
                const d = new Date(raw);
                const now = new Date();
                return !Number.isNaN(d.getTime()) && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
              }).length}
              prefix={<UserPlus size={18} color="#D97706" style={{ marginRight: 6 }} />}
              valueStyle={{ fontWeight: 800, color: '#B45309' }}
            />
          </div>
        </Col>
      </Row>

      {/* Main Roster & Departments Card */}
      <Card
        variant='borderless'
        style={{
          borderRadius: 16,
          boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
          border: '1px solid #E2E8F0',
          overflow: 'hidden',
        }}
      >
        {/* Horizontal Navigation Tabs */}
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          tabBarGutter={24}
          items={[
            { key: 'all', label: `All Employees (${employees.length})` },
            { key: 'active', label: `Active (${employees.filter((e) => e.status === 'Active').length})` },
            { key: 'onleave', label: `On Leave (${employees.filter((e) => e.status === 'On Leave').length})` },
            { key: 'inactive', label: `Inactive (${employees.filter((e) => e.status === 'Inactive').length})` },
            { key: 'departments', label: 'Departments & Hierarchy' },
            { key: 'designations', label: 'Designations' },
          ]}
        />

        {activeTab !== 'departments' && activeTab !== 'designations' ? (
          <>
            {/* Filter Toolbar */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                margin: '16px 0 20px 0',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Space wrap size={12}>
                <Input
                  prefix={<Search size={15} color="#8C89A0" />}
                  placeholder="Search by ID, name, email, designation..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ width: 280, borderRadius: 8 }}
                />
                <Select
                  value={selectedDept}
                  onChange={setSelectedDept}
                  style={{ width: 190 }}
                  options={[
                    { value: 'all', label: 'All Departments' },
                    { value: 'Executive Management', label: 'Executive Management' },
                    { value: 'Service Contracts', label: 'Service Contracts' },
                    { value: 'Field Services', label: 'Field Services' },
                    { value: 'Human Resources', label: 'Human Resources' },
                    { value: 'Technical Dispatch', label: 'Technical Dispatch' },
                    { value: 'Accounts & Finance', label: 'Accounts & Finance' },
                  ]}
                />
                <Select
                  value={selectedBranch}
                  onChange={setSelectedBranch}
                  style={{ width: 160 }}
                  options={[
                    { value: 'all', label: 'All Branches' },
                    { value: 'Chennai HQ', label: 'Chennai HQ' },
                    { value: 'Coimbatore Hub', label: 'Coimbatore Hub' },
                    { value: 'Madurai Depot', label: 'Madurai Depot' },
                  ]}
                />
              </Space>
              <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
                Showing <strong>{filteredEmployees.length}</strong> of {employees.length} personnel
              </Text>
            </div>

            <Table
              className="deep-purple-table"
              dataSource={filteredEmployees}
              columns={columns}
              pagination={{ pageSize: 8, showSizeChanger: true }}
              scroll={{ x: 'max-content' }}
            />
          </>
        ) : activeTab === 'departments' ? (
          <div style={{ padding: '16px 0' }}>
            <Row gutter={[16, 16]}>
              {[
                { name: 'Executive Management', head: 'Janani', staffCount: 4, budget: '₹18.5L / mo' },
                { name: 'Service Contracts & Operations', head: 'Suresh Kumar', staffCount: 12, budget: '₹14.2L / mo' },
                { name: 'Field Services & Engineering', head: 'Murugan K.', staffCount: 16, budget: '₹16.8L / mo' },
                { name: 'Human Resources & Admin', head: 'Ananya Sharma', staffCount: 5, budget: '₹5.5L / mo' },
              ].map((dept, i) => (
                <Col xs={24} sm={12} md={6} key={i}>
                  <Card style={{ borderRadius: 12, border: '1px solid #ECE8F6' }}>
                    <div style={{ fontWeight: 700, fontSize: 15, color: '#19153B', marginBottom: 8 }}>{dept.name}</div>
                    <div style={{ fontSize: 12, color: '#8C89A0', marginBottom: 4 }}>
                      Department Head: <strong style={{ color: '#6E56CF' }}>{dept.head}</strong>
                    </div>
                    <div style={{ fontSize: 12, color: '#8C89A0', marginBottom: 4 }}>
                      Active Staff: <strong>{dept.staffCount} Members</strong>
                    </div>
                    <div style={{ fontSize: 12, color: '#8C89A0' }}>
                      Monthly Payroll: <strong>{dept.budget}</strong>
                    </div>
                  </Card>
                </Col>
              ))}
            </Row>
          </div>
        ) : (
          <div style={{ padding: '16px 0' }}>
            <Table
              dataSource={[
                { key: '1', title: 'General Manager', level: 'Grade L1', minSalary: '₹1,00,000', maxSalary: '₹1,50,000', count: 1 },
                { key: '2', title: 'Senior Account Executive', level: 'Grade L3', minSalary: '₹75,000', maxSalary: '₹1,00,000', count: 4 },
                { key: '3', title: 'Lead Field Engineer', level: 'Grade L3', minSalary: '₹65,000', maxSalary: '₹90,000', count: 6 },
                { key: '4', title: 'Field Technician', level: 'Grade L5', minSalary: '₹35,000', maxSalary: '₹50,000', count: 10 },
              ]}
              columns={[
                { title: 'Designation Title', dataIndex: 'title', key: 'title', render: (t: string) => <strong>{t}</strong> },
                { title: 'Pay Grade Level', dataIndex: 'level', key: 'level' },
                { title: 'Salary Band', render: (_: any, r: any) => `${r.minSalary} - ${r.maxSalary}` },
                { title: 'Allocated Employees', dataIndex: 'count', key: 'count', render: (c: number) => <Tag color="purple">{c} Active</Tag> },
              ]}
              pagination={false}
            />
          </div>
        )}
      </Card>

      {/* Add Department Modal */}
      <Modal
        title="Add New Department"
        open={isAddDeptModalOpen}
        onCancel={() => setIsAddDeptModalOpen(false)}
        footer={null}
        width={460}
      >
        <Form
          form={deptForm}
          layout="vertical"
          onFinish={async (values) => {
            try {
              const token = localStorage.getItem('erp_token') || localStorage.getItem('token') || '';
              const res = await fetch('http://localhost:5000/api/v1/employees/departments', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify(values),
              });
              if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                message.error(err.message || 'Failed to create department');
                return;
              }
              message.success(`Department "${values.name}" created!`);
              setIsAddDeptModalOpen(false);
              deptForm.resetFields();
            } catch {
              message.error('Network error while creating department');
            }
          }}
        >
          <Form.Item label="Department Name" name="name" rules={[{ required: true, message: 'Please enter department name' }]}>
            <Input placeholder="e.g. Field Operations" />
          </Form.Item>
          <Form.Item label="Description" name="description">
            <Input.TextArea rows={3} placeholder="Optional department description..." />
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Button onClick={() => setIsAddDeptModalOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" style={{ backgroundColor: '#4C1D95', borderColor: '#4C1D95' }}>
              Create Department
            </Button>
          </div>
        </Form>
      </Modal>

      {/* Add Employee Modal */}
      <Modal
        title="Add New Employee"
        open={isAddModalOpen}
        onCancel={() => setIsAddModalOpen(false)}
        footer={null}
        width={650}
      >
        <Form form={form} layout="vertical" onFinish={handleAddEmployee}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Employee ID" name="id">
                <Input placeholder={`Auto (e.g. EMP-00${employees.length + 1})`} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Joining Date" name="joiningDate" initialValue={new Date().toISOString().split('T')[0]}>
                <Input type="date" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Full Name" name="name" rules={[{ required: true, message: 'Please enter employee name' }]}>
                <Input placeholder="e.g. Ramesh Sundaram" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Official Email" name="email" rules={[{ required: true, type: 'email' }]}>
                <Input placeholder="employee@abctraders.com" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Mobile Number" name="phone" rules={[{ required: true }]}>
                <Input placeholder="+91 98400 00000" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Branch Allocation" name="branch" initialValue="Chennai HQ" rules={[{ required: true }]}>
                <Select
                  options={[
                    { value: 'Chennai HQ', label: 'Chennai HQ' },
                    { value: 'Coimbatore Hub', label: 'Coimbatore Hub' },
                    { value: 'Madurai Depot', label: 'Madurai Depot' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label={
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <span>Department</span>
                    <a onClick={() => setIsAddDeptModalOpen(true)} style={{ fontSize: 11.5, fontWeight: 700, color: '#6E56CF' }}>
                      + Add Department
                    </a>
                  </span>
                } name="department" initialValue="Field Services" rules={[{ required: true }]}>
                <Select
                  options={[
                    { value: 'Field Services', label: 'Field Services' },
                    { value: 'Service Contracts', label: 'Service Contracts' },
                    { value: 'Executive Management', label: 'Executive Management' },
                    { value: 'Accounts & Finance', label: 'Accounts & Finance' },
                    { value: 'Human Resources', label: 'Human Resources' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Designation" name="designation" rules={[{ required: true }]}>
                <Input placeholder="e.g. Senior Specialist" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}><Col span={12}><Form.Item label='Status' name='status' initialValue='Active'><Select options={[{ value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }]} /></Form.Item></Col><Col span={12}><Form.Item noStyle shouldUpdate={(prev, cur) => prev.department !== cur.department}>{({ getFieldValue }) => {
            const dept = String(getFieldValue('department') || '').toLowerCase();
            const allTeams = [
              { dept: 'platform', value: 'Platform Engineering', label: 'Platform Engineering' },
              { dept: 'web', value: 'Web & Cloud Pod', label: 'Web & Cloud Pod' },
              { dept: 'data', value: 'Data & AI Pod', label: 'Data & AI Pod' },
              { dept: 'service', value: 'Service Delivery Pod', label: 'Service Delivery Pod' },
            ];
            const filteredTeams = allTeams.filter((t) => !dept || t.dept.includes(dept) || dept.includes(t.dept));
            return (
              <Form.Item label='Team Assignment' name='team' initialValue={(filteredTeams[0] || allTeams[0]).value}>
                <Select options={filteredTeams.length ? filteredTeams : allTeams} />
              </Form.Item>
            );
          }}</Form.Item></Col></Row>
          <Row gutter={16}><Col span={12}><Form.Item noStyle shouldUpdate={(prev, cur) => prev.department !== cur.department}>{({ getFieldValue }) => {
            const dept = String(getFieldValue('department') || '').toLowerCase();
            const deptManagers = employees.filter((e) => !dept || e.department.toLowerCase().includes(dept));
            const list = deptManagers.length ? deptManagers : employees;
            return (
              <Form.Item label='Reporting Manager' name='reportingManager'>
                <Select placeholder='Select Reporting Manager' options={list.map((e) => ({ key: e.id, value: e.name, label: `${e.id} · ${e.name} (${e.department})` }))} />
              </Form.Item>
            );
          }}</Form.Item></Col></Row>
          <Form.Item
            label="Employee Documents (Resume, ID Proof, Offer Letter, Certificates)"
            name="documents"
            valuePropName="fileList"
            getValueFromEvent={(e) => (Array.isArray(e) ? e : e?.fileList)}
          >
            <Upload.Dragger
              multiple
              beforeUpload={() => false}
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              style={{
                backgroundColor: '#FAF5FF',
                borderColor: '#C4B5FD',
                borderRadius: 12,
                padding: '8px 12px',
              }}
            >
              <p style={{ margin: 0, fontWeight: 700, color: '#4C1D95', fontSize: 13 }}>
                Click or drag files here to upload documents
              </p>
              <p style={{ margin: '4px 0 0', color: '#64748B', fontSize: 11.5 }}>
                Supports PDF, DOC, DOCX, JPG, PNG (multiple files allowed)
              </p>
            </Upload.Dragger>
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
            <Button onClick={() => setIsAddModalOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" style={{ backgroundColor: '#4C1D95', borderColor: '#4C1D95' }}>
              Enroll Employee
            </Button>
          </div>
        </Form>
      </Modal>

      {/* DEDICATED MANUAL SALARY ENTRY MODAL */}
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
              <CreditCard size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16, color: '#0F172A' }}>
                Manual Salary Entry Desk
              </div>
              <div style={{ fontSize: 12, color: '#64748B' }}>
                Manually enter or adjust earnings, overtime, incentives, and statutory deductions
              </div>
            </div>
          </div>
        }
        open={isSalaryModalOpen}
        onCancel={() => setIsSalaryModalOpen(false)}
        width={720}
        footer={[
          <Button key="cancel" onClick={() => setIsSalaryModalOpen(false)}>
            Cancel
          </Button>,
          <Button
            key="draft"
            icon={<Save size={14} />}
            onClick={() => handleSaveSalaryEntry('Draft')}
            style={{ fontWeight: 650, borderRadius: 8 }}
          >
            Save as Draft
          </Button>,
          <Button
            key="submit"
            type="primary"
            icon={<Send size={14} />}
            onClick={() => handleSaveSalaryEntry('Pending Approval')}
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
          form={salaryForm}
          layout="vertical"
          onValuesChange={handleSalaryValuesChange}
          style={{ marginTop: 14 }}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label={<span style={{ fontWeight: 700 }}>Employee Name / ID</span>}
                name="empId"
                rules={[{ required: true }]}
              >
                <Select
                  showSearch
                  optionFilterProp="label"
                  options={employees.map((e) => ({
                    value: e.id,
                    label: `${e.name} (${e.id}) - ${e.department}`,
                  }))}
                  onChange={(val) => {
                    const found = employees.find((e) => e.id === val);
                    if (found) handleOpenSalaryModal(found);
                  }}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label={<span style={{ fontWeight: 700 }}>Payroll Month</span>}
                name="month"
                rules={[{ required: true }]}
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

          {/* Earnings Block */}
          <div
            style={{
              backgroundColor: '#F0FDF4',
              border: '1px solid #BBF7D0',
              borderRadius: 12,
              padding: '14px 16px',
              marginBottom: 14,
            }}
          >
            <div style={{ fontWeight: 800, color: '#166534', fontSize: 13, marginBottom: 10 }}>
              💰 Earnings Breakdown
            </div>
            <Row gutter={12}>
              <Col span={8}>
                <Form.Item label={<span style={{ fontSize: 12, fontWeight: 650 }}>Basic Salary (₹)</span>} name="basicSalary">
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    formatter={(v) => `₹ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(v) => v!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label={<span style={{ fontSize: 12, fontWeight: 650 }}>HRA (₹)</span>} name="hra">
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    formatter={(v) => `₹ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(v) => v!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label={<span style={{ fontSize: 12, fontWeight: 650 }}>Special Allowance (₹)</span>} name="allowances">
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    formatter={(v) => `₹ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(v) => v!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={12}>
              <Col span={6}>
                <Form.Item label={<span style={{ fontSize: 12, fontWeight: 650 }}>OT Hours</span>} name="overtimeHours" initialValue={0}>
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    onChange={(val) => {
                      const hrs = Number(val) || 0;
                      const basic = Number(salaryForm.getFieldValue('basicSalary')) || 0;
                      const hra = Number(salaryForm.getFieldValue('hra')) || 0;
                      const allowances = Number(salaryForm.getFieldValue('allowances')) || 0;
                      const hourlyRate = Math.round((basic + hra + allowances) / 240);
                      const multiplier = salaryForm.getFieldValue('doubleSalary') === '2x' ? 2 : 1;
                      salaryForm.setFieldsValue({ overtime: hrs * hourlyRate * multiplier });
                    }}
                  />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item label={<span style={{ fontSize: 12, fontWeight: 650 }}>Double Salary</span>} name="doubleSalary" initialValue="1x">
                  <Select
                    options={[
                      { value: '1x', label: 'Normal (1x)' },
                      { value: '2x', label: 'Double (2x)' },
                    ]}
                    onChange={(mult) => {
                      const prevBasic = Number(salaryForm.getFieldValue('basicSalary')) || 0;
                      const prevHra = Number(salaryForm.getFieldValue('hra')) || 0;
                      const prevAllowances = Number(salaryForm.getFieldValue('allowances')) || 0;
                      const prevOt = Number(salaryForm.getFieldValue('overtime')) || 0;
                      const factor = mult === '2x' ? 2 : 0.5;
                      const newBasic = Math.round(prevBasic * factor);
                      const newHra = Math.round(prevHra * factor);
                      const newAllowances = Math.round(prevAllowances * factor);
                      const newOt = Math.round(prevOt * factor);
                      salaryForm.setFieldsValue({
                        basicSalary: newBasic,
                        hra: newHra,
                        allowances: newAllowances,
                        overtime: newOt,
                      });
                      const bonus = Number(salaryForm.getFieldValue('bonus')) || 0;
                      const gross = newBasic + newHra + newAllowances + newOt + bonus;
                      const deductions =
                        (Number(salaryForm.getFieldValue('advanceDeduction')) || 0) +
                        (Number(salaryForm.getFieldValue('pfDeduction')) || 0) +
                        (Number(salaryForm.getFieldValue('esiDeduction')) || 0) +
                        (Number(salaryForm.getFieldValue('taxDeduction')) || 0) +
                        (Number(salaryForm.getFieldValue('otherDeductions')) || 0);
                      setSalaryCalc({
                        grossSalary: gross,
                        totalDeductions: deductions,
                        netPay: Math.max(0, gross - deductions),
                      });
                    }}
                  />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item label={<span style={{ fontSize: 12, fontWeight: 650 }}>Overtime (OT) Pay (₹)</span>} name="overtime">
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    formatter={(v) => `₹ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(v) => v!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item label={<span style={{ fontSize: 12, fontWeight: 650 }}>Bonus / Incentive (₹)</span>} name="bonus">
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    formatter={(v) => `₹ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(v) => v!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
            </Row>
          </div>

          {/* Extra Leave / Loss of Pay (LOP) Deduction Block */}
          <div
            style={{
              backgroundColor: '#FFF1F2',
              border: '1px solid #FECDD3',
              borderRadius: 12,
              padding: '10px 14px',
              marginBottom: 14,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 800, color: '#9F1239', marginBottom: 8 }}>
              Extra Leave / Loss of Pay (LOP) Deduction
            </div>
            <Row gutter={[12, 8]}>
              <Col span={12}>
                <Form.Item label={<span style={{ fontSize: 11.5, fontWeight: 650 }}>Extra Leave Days (Beyond Quota)</span>} name="extraLeaveDays" initialValue={0} style={{ marginBottom: 4 }}>
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    max={31}
                    onChange={(val) => {
                      const days = Number(val) || 0;
                      const basic = Number(salaryForm.getFieldValue('basicSalary')) || 0;
                      const hra = Number(salaryForm.getFieldValue('hra')) || 0;
                      const allowances = Number(salaryForm.getFieldValue('allowances')) || 0;
                      const perDay = Math.round((basic + hra + allowances) / 30);
                      const lopAmount = days * perDay;
                      salaryForm.setFieldsValue({
                        otherDeductions: lopAmount,
                      });
                    }}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label={<span style={{ fontSize: 11.5, fontWeight: 650 }}>LOP Salary Deduction (- ₹)</span>} name="otherDeductions" style={{ marginBottom: 4 }}>
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8, color: '#DC2626', fontWeight: 700 }}
                    min={0}
                    formatter={(v) => `- ₹ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(v) => v!.replace(/-\s?₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
            </Row>
          </div>

          {/* Advance & Deduction History Block (Editable Inputs) */}
          <div
            style={{
              backgroundColor: '#FFFBEB',
              border: '1px solid #FDE68A',
              borderRadius: 12,
              padding: '12px 14px',
              marginBottom: 14,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 800, color: '#92400E', marginBottom: 10 }}>
              Advance &amp; Monthly Deduction Setup
            </div>
            <Row gutter={[12, 8]}>
              <Col span={8}>
                <Form.Item label={<span style={{ fontSize: 11.5, fontWeight: 650 }}>Total Advance Taken (₹)</span>} name="advanceTotal" initialValue={(salaryEmployee as any)?.advanceTotal ?? 25000} style={{ marginBottom: 8 }}>
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    formatter={(v) => `₹ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(v) => v!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label={<span style={{ fontSize: 11.5, fontWeight: 650 }}>Advance Taken Date</span>} name="advanceTakenDate" initialValue={(salaryEmployee as any)?.advanceTakenDate || '2026-08-10'} style={{ marginBottom: 8 }}>
                  <Input type="date" style={{ borderRadius: 8 }} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label={<span style={{ fontSize: 11.5, fontWeight: 650 }}>Deduction Started From</span>} name="deductionStartDate" initialValue={(salaryEmployee as any)?.deductionStartDate || '2026-09-01'} style={{ marginBottom: 8 }}>
                  <Input type="date" style={{ borderRadius: 8 }} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label={<span style={{ fontSize: 11.5, fontWeight: 650 }}>Months Deducted</span>} name="monthsDeducted" initialValue={(salaryEmployee as any)?.monthsDeducted ?? 2} style={{ marginBottom: 4 }}>
                  <InputNumber style={{ width: '100%', borderRadius: 8 }} min={0} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label={<span style={{ fontSize: 11.5, fontWeight: 650 }}>Monthly Deduction (₹)</span>} name="monthlyAdvanceDeduction" initialValue={(salaryEmployee as any)?.monthlyAdvanceDeduction ?? 5000} style={{ marginBottom: 4 }}>
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    formatter={(v) => `₹ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(v) => v!.replace(/₹\s?|(,*)/g, '') as any}
                    onChange={(val) => {
                      const monthly = Number(val) || 0;
                      const totalAdv = Number(salaryForm.getFieldValue('advanceTotal')) || 0;
                      const months = Number(salaryForm.getFieldValue('monthsDeducted')) || 0;
                      const deductedSoFar = monthly * months;
                      const remaining = Math.max(0, totalAdv - deductedSoFar - monthly);
                      salaryForm.setFieldsValue({
                        advanceDeduction: monthly,
                        totalDeductedSoFar: deductedSoFar,
                        remainingAdvanceBalance: remaining,
                      });
                    }}
                  />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label={<span style={{ fontSize: 11.5, fontWeight: 650 }}>Remaining Balance (- ₹)</span>} name="remainingAdvanceBalance" initialValue={(salaryEmployee as any)?.advanceBalance ?? 15000} style={{ marginBottom: 4 }}>
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8, color: '#DC2626', fontWeight: 700 }}
                    min={0}
                    readOnly
                    formatter={(v) => `- ₹ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(v) => v!.replace(/-\s?₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
            </Row>
          </div>


          {/* Deductions Block */}
          <div
            style={{
              backgroundColor: '#FEF2F2',
              border: '1px solid #FECACA',
              borderRadius: 12,
              padding: '14px 16px',
              marginBottom: 14,
            }}
          >
            <div style={{ fontWeight: 800, color: '#991B1B', fontSize: 13, marginBottom: 10 }}>
              =ØáÞþ Deductions Breakdown
            </div>
            <Row gutter={12}>
              <Col span={8}>
                <Form.Item label={<span style={{ fontSize: 12, fontWeight: 650 }}>PF Deduction (₹)</span>} name="pfDeduction">
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    formatter={(v) => `₹ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(v) => v!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label={<span style={{ fontSize: 12, fontWeight: 650 }}>ESI Deduction (₹)</span>} name="esiDeduction">
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    formatter={(v) => `₹ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(v) => v!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label={<span style={{ fontSize: 12, fontWeight: 650 }}>TDS Tax (₹)</span>} name="taxDeduction">
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    formatter={(v) => `₹ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(v) => v!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={12}>
              <Col span={12}>
                <Form.Item label={<span style={{ fontSize: 12, fontWeight: 650 }}>Salary Advance / Loan (₹)</span>} name="advanceDeduction">
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    formatter={(v) => `₹ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(v) => v!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label={<span style={{ fontSize: 12, fontWeight: 650 }}>Other Loss of Pay (₹)</span>} name="otherDeductions">
                  <InputNumber
                    style={{ width: '100%', borderRadius: 8 }}
                    min={0}
                    formatter={(v) => `₹ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(v) => v!.replace(/₹\s?|(,*)/g, '') as any}
                  />
                </Form.Item>
              </Col>
            </Row>
          </div>


          {/* Live Calculation Strip */}
          <div
            style={{
              background: 'linear-gradient(135deg, #1E1B4B 0%, #312E81 100%)',
              borderRadius: 12,
              padding: '16px 20px',
              color: '#FFFFFF',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <div style={{ fontSize: 11, color: '#A5B4FC', fontWeight: 600 }}>GROSS EARNINGS</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#34D399' }}>
                ₹{salaryCalc.grossSalary.toLocaleString()}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#A5B4FC', fontWeight: 600 }}>TOTAL DEDUCTIONS</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#F87171' }}>
                -₹{salaryCalc.totalDeductions.toLocaleString()}
              </div>
            </div>
            <div
              style={{
                backgroundColor: 'rgba(255,255,255,0.1)',
                padding: '8px 14px',
                borderRadius: 8,
                textAlign: 'right',
                border: '1px solid rgba(255,255,255,0.15)',
              }}
            >
              <div style={{ fontSize: 11, color: '#E0E7FF', fontWeight: 600 }}>NET PAYABLE</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: '#FFFFFF' }}>
                ₹{salaryCalc.netPay.toLocaleString()}
              </div>
            </div>
          </div>
        </Form>
      </Modal>

      {/* 360-DEGREE EMPLOYEE PROFILE, TASKS & ATTENDANCE DRAWER */}
      <Drawer
        title={
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
            <span style={{ fontWeight: 800, color: '#0F172A', fontSize: 16 }}>
              Employee 360° Management & Records
            </span>
            {selectedEmployee && (
              <Tag color="purple" style={{ fontWeight: 700, fontFamily: 'monospace' }}>
                {selectedEmployee.id}
              </Tag>
            )}
          </div>
        }
        open={!!selectedEmployee}
        onClose={() => setSelectedEmployee(null)}
        width={720}
      >
        {selectedEmployee && (
          <div>
            {/* Header Profile Card */}
            <div
              style={{
                borderRadius: 16,
                padding: '20px 24px',
                background: 'linear-gradient(135deg, #FAF5FF 0%, #EEF2FF 100%)',
                border: '1.5px solid #E0E7FF',
                marginBottom: 20,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: '50%',
                    backgroundColor: selectedEmployee.avatarColor || '#6E56CF',
                    color: '#fff',
                    fontSize: 22,
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(110, 86, 207, 0.25)',
                  }}
                >
                  {selectedEmployee.name.charAt(0)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <h3 style={{ margin: 0, color: '#0F172A', fontSize: 20, fontWeight: 800 }}>
                      {selectedEmployee.name}
                    </h3>
                    <Tag color={selectedEmployee.status === 'Active' ? 'success' : 'warning'} style={{ fontWeight: 700 }}>
                      {selectedEmployee.status}
                    </Tag>
                  </div>
                  <div style={{ fontSize: 13, color: '#475569', marginTop: 3 }}>
                    <strong style={{ color: '#0F172A' }}>{selectedEmployee.designation}</strong> &bull; {selectedEmployee.department}
                  </div>
                  <div style={{ fontSize: 12, color: '#64748B', marginTop: 4, display: 'flex', gap: 14 }}>
                    <span>=ØçÜ {selectedEmployee.email}</span>
                    <span>=ØÞÜ {selectedEmployee.phone}</span>
                    <span>=ØÍÜ {selectedEmployee.branch}</span>
                  </div>
                </div>
              </div>

              {/* Quick Metrics Bar */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: 12,
                  marginTop: 18,
                  paddingTop: 16,
                  borderTop: '1px solid rgba(199, 210, 254, 0.6)',
                }}
              >
                <div>
                  <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>Assigned Tasks</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: '#4F46E5' }}>
                    {currentEmpTasks.length}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>In Progress</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: '#0284C7' }}>
                    {currentEmpTasks.filter((t) => t.status === 'In Progress').length}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>Completed Tasks</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: '#10B981' }}>
                    {currentEmpTasks.filter((t) => t.status === 'Completed').length}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>Attendance Records</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: '#059669' }}>
                    {currentEmpAttendance.length} Logs
                  </div>
                </div>
              </div>
            </div>

            {/* Profile Tabs: Overview, Tasks, Attendance, Documents */}
            <Tabs
              activeKey={profileDrawerTab}
              onChange={setProfileDrawerTab}
              items={[
                {
                  key: 'overview',
                  label: (
                    <span style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Users size={14} /> Profile & Overview
                    </span>
                  ),
                  children: (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 10 }}>
                      <Card
                        title="Employment & Organization Information"
                        size="small"
                        style={{ borderRadius: 12 }}
                      >
                        <Row gutter={[16, 14]}>
                          <Col span={12}>
                            <Text type="secondary" style={{ fontSize: 12 }}>Employee Code:</Text>
                            <div style={{ fontWeight: 700, color: '#0F172A' }}>{selectedEmployee.id}</div>
                          </Col>
                          <Col span={12}>
                            <Text type="secondary" style={{ fontSize: 12 }}>Joining Date:</Text>
                            <div style={{ fontWeight: 700, color: '#0F172A' }}>{selectedEmployee.joiningDate}</div>
                          </Col>
                          <Col span={12}>
                            <Text type="secondary" style={{ fontSize: 12 }}>Department:</Text>
                            <div style={{ fontWeight: 700, color: '#0F172A' }}>{selectedEmployee.department}</div>
                          </Col>
                          <Col span={12}>
                            <Text type="secondary" style={{ fontSize: 12 }}>Designation:</Text>
                            <div style={{ fontWeight: 700, color: '#0F172A' }}>{selectedEmployee.designation}</div>
                          </Col>
                          <Col span={12}>
                            <Text type="secondary" style={{ fontSize: 12 }}>Allocated Branch:</Text>
                            <div style={{ fontWeight: 700, color: '#0F172A' }}>{selectedEmployee.branch}</div>
                          </Col>
                          <Col span={12}>
                            <Text type="secondary" style={{ fontSize: 12 }}>Monthly Gross Salary:</Text>
                            <div style={{ fontWeight: 800, color: '#10B981' }}>{selectedEmployee.salary} / month</div>
                          </Col>
                        </Row>
                      </Card>

                      <Card
                        title="Quick Navigation to Modules"
                        size="small"
                        style={{ borderRadius: 12 }}
                      >
                        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                          <Button
                            type="dashed"
                            icon={<CheckSquare size={14} color="#6E56CF" />}
                            onClick={() => {
                              setSelectedEmployee(null);
                              navigate('/app/hr/tasks');
                            }}
                            style={{ borderRadius: 8, fontWeight: 650 }}
                          >
                            Open in Task Management Desk &rarr;
                          </Button>
                          <Button
                            type="dashed"
                            icon={<Clock size={14} color="#059669" />}
                            onClick={() => {
                              setSelectedEmployee(null);
                              navigate('/app/hr/attendance');
                            }}
                            style={{ borderRadius: 8, fontWeight: 650 }}
                          >
                            Open in Attendance Management Desk &rarr;
                          </Button>
                          <Button
                            type="primary"
                            icon={<CreditCard size={14} />}
                            onClick={() => handleOpenSalaryModal(selectedEmployee)}
                            style={{
                              borderRadius: 8,
                              fontWeight: 700,
                              backgroundColor: '#0F172A',
                              borderColor: '#0F172A',
                            }}
                          >
                            Post Manual Salary for {selectedEmployee.name} &rarr;
                          </Button>
                        </div>
                      </Card>
                    </div>
                  ),
                },
                {
                  key: 'tasks',
                  label: (
                    <span style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <CheckSquare size={14} /> Assigned Tasks ({currentEmpTasks.length})
                    </span>
                  ),
                  children: (
                    <div style={{ paddingTop: 10 }}>
                      <div
                        style={{
                          marginBottom: 12,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <span style={{ fontSize: 13, color: '#64748B', fontWeight: 600 }}>
                          Tasks assigned to <strong>{selectedEmployee.name}</strong>
                        </span>
                        <Button
                          type="primary"
                          size="small"
                          icon={<ExternalLink size={12} />}
                          onClick={() => {
                            setSelectedEmployee(null);
                            navigate('/app/hr/tasks');
                          }}
                          style={{
                            borderRadius: 6,
                            backgroundColor: '#6E56CF',
                            borderColor: '#6E56CF',
                            fontWeight: 700,
                          }}
                        >
                          Manage Tasks
                        </Button>
                      </div>

                      {currentEmpTasks.length === 0 ? (
                        <div
                          style={{
                            padding: '36px 20px',
                            textAlign: 'center',
                            backgroundColor: '#F8FAFC',
                            borderRadius: 12,
                            border: '1px dashed #CBD5E1',
                          }}
                        >
                          <CheckSquare size={28} color="#94A3B8" style={{ marginBottom: 8 }} />
                          <div style={{ fontWeight: 700, color: '#475569' }}>No tasks assigned yet</div>
                          <div style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>
                            Assign tasks using the Task Management Desk
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {currentEmpTasks.map((task) => (
                            <div
                              key={task.id}
                              style={{
                                padding: '14px 16px',
                                borderRadius: 12,
                                border: '1px solid #E2E8F0',
                                backgroundColor: '#FFFFFF',
                                boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <span style={{ fontWeight: 800, color: '#4F46E5', fontSize: 12, fontFamily: 'monospace' }}>
                                      {task.taskId}
                                    </span>
                                    <Tag
                                      color={
                                        task.priority === 'Critical'
                                          ? 'red'
                                          : task.priority === 'High'
                                          ? 'orange'
                                          : 'blue'
                                      }
                                      style={{ fontWeight: 700, fontSize: 10 }}
                                    >
                                      {task.priority}
                                    </Tag>
                                    <Tag
                                      color={
                                        task.status === 'Completed'
                                          ? 'green'
                                          : task.status === 'In Progress'
                                          ? 'processing'
                                          : 'default'
                                      }
                                      style={{ fontWeight: 700, fontSize: 10 }}
                                    >
                                      {task.status}
                                    </Tag>
                                  </div>
                                  <div style={{ fontWeight: 750, color: '#0F172A', fontSize: 14, marginTop: 4 }}>
                                    {task.title}
                                  </div>
                                  <div style={{ fontSize: 12, color: '#64748B', marginTop: 3 }}>
                                    Due Date: <strong>{task.dueDate}</strong> &bull; Dept: {task.department}
                                  </div>
                                </div>
                                <div style={{ textAlign: 'right', minWidth: 100 }}>
                                  <Progress
                                    percent={task.progressPercent}
                                    size="small"
                                    status={task.progressPercent === 100 ? 'success' : 'active'}
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'attendance',
                  label: (
                    <span style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Clock size={14} /> Attendance History ({currentEmpAttendance.length})
                    </span>
                  ),
                  children: (
                    <div style={{ paddingTop: 10 }}>
                      <div
                        style={{
                          marginBottom: 12,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <span style={{ fontSize: 13, color: '#64748B', fontWeight: 600 }}>
                          Attendance logs & punch records for <strong>{selectedEmployee.name}</strong>
                        </span>
                        <Button
                          type="primary"
                          size="small"
                          icon={<ExternalLink size={12} />}
                          onClick={() => {
                            setSelectedEmployee(null);
                            navigate('/app/hr/attendance');
                          }}
                          style={{
                            borderRadius: 6,
                            backgroundColor: '#059669',
                            borderColor: '#059669',
                            fontWeight: 700,
                          }}
                        >
                          Full Attendance Desk
                        </Button>
                      </div>

                      {currentEmpAttendance.length === 0 ? (
                        <div
                          style={{
                            padding: '36px 20px',
                            textAlign: 'center',
                            backgroundColor: '#F8FAFC',
                            borderRadius: 12,
                            border: '1px dashed #CBD5E1',
                          }}
                        >
                          <Clock size={28} color="#94A3B8" style={{ marginBottom: 8 }} />
                          <div style={{ fontWeight: 700, color: '#475569' }}>No punch records available</div>
                          <div style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>
                            Attendance is logged via Web Punch or Biometric integration
                          </div>
                        </div>
                      ) : (
                        <Table
                          dataSource={currentEmpAttendance}
                          rowKey="id"
                          pagination={{ pageSize: 5 }}
                          size="small"
                          columns={[
                            {
                              title: 'Date',
                              dataIndex: 'date',
                              key: 'date',
                              render: (d) => <span style={{ fontWeight: 700 }}>{d}</span>,
                            },
                            {
                              title: 'Punch In',
                              dataIndex: 'punchIn',
                              key: 'punchIn',
                              render: (inT) => <span style={{ color: '#059669', fontWeight: 700 }}>{inT}</span>,
                            },
                            {
                              title: 'Punch Out',
                              dataIndex: 'punchOut',
                              key: 'punchOut',
                              render: (outT) => (
                                <span style={{ color: outT !== '--:--' ? '#0F172A' : '#94A3B8', fontWeight: 700 }}>
                                  {outT}
                                </span>
                              ),
                            },
                            {
                              title: 'Net Hours',
                              dataIndex: 'netWorkingHours',
                              key: 'netWorkingHours',
                              render: (h) => <span>{h} hrs</span>,
                            },
                            {
                              title: 'Status',
                              dataIndex: 'status',
                              key: 'status',
                              render: (st) => (
                                <Tag
                                  color={
                                    st === 'Present'
                                      ? 'success'
                                      : st === 'Late'
                                      ? 'orange'
                                      : st === 'On Leave'
                                      ? 'purple'
                                      : 'error'
                                  }
                                  style={{ fontWeight: 700 }}
                                >
                                  {st}
                                </Tag>
                              ),
                            },
                          ]}
                        />
                      )}
                    </div>
                  ),
                },
                {
                  key: 'docs',
                  label: 'Documents & Verification',
                  children: (
                    <div style={{ paddingTop: 10 }}>
                      {[
                        'Aadhaar Card Verification',
                        'PAN Card Identification',
                        'Employment Agreement & Offer Letter',
                        'Educational & Academic Certificates',
                        'Bank Account & Cancelled Cheque',
                      ].map((doc, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '12px 14px',
                            borderBottom: '1px solid #F1F5F9',
                          }}
                        >
                          <span style={{ fontWeight: 600, color: '#1E293B' }}>{doc}</span>
                          <Tag color="success" style={{ fontWeight: 700 }}>Verified & Active</Tag>
                        </div>
                      ))}
                    </div>
                  ),
                },
              ]}
            />
          </div>
        )}
      </Drawer>
      <Modal
        open={transferModalOpen}
        title="Change Team / Transfer Employee"
        onCancel={() => setTransferModalOpen(false)}
        onOk={async () => {
          if (!transferEmp) return;
          const vals = await transferForm.validateFields();
          Modal.confirm({
            title: `Confirm transfer for ${transferEmp.name}?`,
            content: `Move from ${transferEmp.department} to ${vals.newDept} (${vals.newTeam}) effective ${vals.effectiveDate}?`,
            okText: 'Confirm Transfer',
            onOk: () => {
              const updatedEmps = employees.map((e) =>
                e.id === transferEmp.id ? { ...e, department: vals.newDept } : e,
              );
              setEmployees(updatedEmps);
              try {
                localStorage.setItem(STORAGE_EMPLOYEES_KEY, JSON.stringify(updatedEmps));
              } catch {}
              const entry = {
                id: `TRF-${Date.now()}`,
                empId: transferEmp.id,
                empName: transferEmp.name,
                oldDept: transferEmp.department,
                newDept: vals.newDept,
                newTeam: vals.newTeam,
                newManager: vals.newManager,
                effectiveDate: vals.effectiveDate,
                reason: vals.reason,
                transferredBy: 'HR Manager',
              };
              const nextHistory = [entry, ...transferHistory];
              setTransferHistory(nextHistory);
              try {
                localStorage.setItem('tech_erp_team_transfers_v1', JSON.stringify(nextHistory));
              } catch {}
              setTransferModalOpen(false);
              message.success(`${transferEmp.name} transferred to ${vals.newDept} (${vals.newTeam})`);
            },
          });
        }}
        destroyOnHidden
      >
        <Form form={transferForm} layout="vertical">
          <Form.Item name="empDisplay" label="Employee"><Input disabled /></Form.Item>
          <Form.Item name="currentDept" label="Current Department & Team"><Input disabled /></Form.Item>
          <Form.Item name="newDept" label="New Department" rules={[{ required: true }]}>
            <Select options={['Platform Engineering', 'Web & Cloud', 'Data & AI', 'Service Contracts', 'Executive Management'].map((d) => ({ value: d, label: d }))} />
          </Form.Item>
          <Form.Item name="newTeam" label="New Team" rules={[{ required: true }]}>
            <Select options={['Platform Engineering', 'Web & Cloud Pod', 'Data & AI Pod'].map((t) => ({ value: t, label: t }))} />
          </Form.Item>
          <Form.Item name="newManager" label="New Reporting Manager" rules={[{ required: true }]}>
            <Select options={employees.map((e) => ({ value: e.name, label: `${e.id} · ${e.name}` }))} />
          </Form.Item>
          <Form.Item name="effectiveDate" label="Effective Date" rules={[{ required: true }]}>
            <Input placeholder="YYYY-MM-DD" />
          </Form.Item>
          <Form.Item name="reason" label="Transfer Reason" rules={[{ required: true, message: 'Transfer reason is required' }]}>
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
