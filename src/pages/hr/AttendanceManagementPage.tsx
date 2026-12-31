import * as XLSX from 'xlsx';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { attendanceService } from '../../services/attendanceService';
import { apiClient } from '../../services/apiClient';
import { AttendanceAlertsBell } from '../../components/AttendanceAlertsBell';
import {
  Card,
  Table,
  Button,
  Dropdown,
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
  DatePicker,
  TimePicker,
  App,
  Tooltip,
  Badge,
  Progress,
  Radio,
  Avatar,
  Divider,
  Upload as AntUpload,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  Clock,
  Eye,
  MoreVertical,
  CheckCircle,
  AlertTriangle,
  Download,
  Calendar,
  Filter,
  UserCheck,
  ShieldAlert,
  Coffee,
  Utensils,
  Play,
  Square,
  Plus,
  User,
  CheckSquare,
  FileText,
  Briefcase,
  Layers,
  ArrowRight,
  Sparkles,
  Mail,
  Send,
  Fingerprint,
  Scan,
  ShieldCheck,
  Timer,
  Zap,
  ChevronRight,
  BarChart3,
  Info,
  CalendarDays,
  Paperclip,
  Upload,
  MessageSquare,
  CheckCircle2,
  FileUp,
  File,
  HelpCircle,
  LogIn,
  LogOut,
  Building,
} from 'lucide-react';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';

const { Text } = Typography;

// --------------------------------------------------------------------------
// STORAGE KEYS FOR PERSISTENCE & BIDIRECTIONAL SYNC
// --------------------------------------------------------------------------
const STORAGE_ATTENDANCE_KEY = 'erp_shared_attendance_records_v2';
const STORAGE_TASKS_KEY = 'erp_shared_employee_tasks_v1';
const STORAGE_LEAVES_KEY = 'erp_shared_employee_leaves_v1';
const STORAGE_QUERIES_KEY = 'erp_shared_project_queries_v1';
const STORAGE_MISSING_PUNCH_KEY = 'erp_shared_missing_punch_requests_v1';

// --------------------------------------------------------------------------
// TYPES & DATA CONTRACTS
// --------------------------------------------------------------------------
export interface MissingPunchRequest {
  id: string; // e.g. MPR-2026-001
  empId: string;
  empName: string;
  department: string;
  attendanceDate: string; // YYYY-MM-DD
  actualPunchIn: string; // e.g. '09:00 AM'
  scheduledPunchOut: string; // e.g. '06:30 PM'
  actualPunchOut?: string; // Confirmed by HR on approval
  reasonCategory: 'Working Overtime' | 'Client / Project Work' | 'Forgot to Punch Out' | 'Emergency Work' | 'Technical Issue' | 'Other';
  explanation: string;
  attachmentName?: string;
  submittedAt: string; // e.g. '07:05 PM'
  status: 'Pending HR Review' | 'Approved' | 'Rejected' | 'Clarification Requested';
  reviewedBy?: string;
  reviewedAt?: string;
  hrRemarks?: string;
}

export interface TaskAttachment {
  name: string;
  size: string;
  uploadedAt: string;
}

export interface AttendanceRecord {
  key: string;
  empId: string;
  name: string;
  email: string;
  date: string;
  checkIn: string;
  checkOut: string;
  punchInTimestamp?: number; // millisecond timestamp for real timer calculation
  punchOutTimestamp?: number;
  lunchBreakMins: number; // in minutes
  teaBreakMins: number;   // in minutes
  totalBreakMins: number; // lunch + tea
  grossHours: string;     // total span
  netHours: string;       // gross - break
  status: 'Present' | 'Late' | 'Half Day' | 'Absent' | 'On Leave';
  overtime: string;
  source: 'Biometric' | 'Web Portal' | 'HR Manual Entry';
  isPunchedIn?: boolean;
  isOnLunch?: boolean;
  isOnBreak?: boolean;
  lunchStartTime?: string;
  teaStartTime?: string;
  shiftStartTime?: string; // default '09:00 AM'
  shiftEndTime?: string;   // default '06:30 PM'
  missingPunchReported?: boolean;
}

export interface EmployeeTaskItem {
  id: string;
  title: string;
  empId: string;
  empName: string;
  empEmail: string; // HR assigns via employee Gmail / official email
  priority: 'Urgent' | 'High' | 'Medium' | 'Low';
  deadline: string;
  assignedBy: string;
  assignedAt: string;
  status: 'In Progress' | 'Completed' | 'Pending Review';
  progress: number;
  category?: string;
  description?: string;
  employeeNotes?: string;
  attachments?: TaskAttachment[];
}

export interface ProjectQueryMessage {
  id: string;
  senderRole: 'Employee' | 'HR';
  senderName: string;
  senderEmail: string;
  timestamp: string;
  message: string;
  attachmentName?: string;
}

export interface ProjectQueryTicket {
  id: string;
  projectOrTopic: string;
  empId: string;
  empName: string;
  empEmail: string;
  status: 'Open' | 'Resolved';
  createdAt: string;
  messages: ProjectQueryMessage[];
}

export interface EmployeeLeaveRequest {
  id: string;
  empId: string;
  empName: string;
  empEmail: string;
  leaveType: 'Casual Leave' | 'Sick Leave' | 'Earned Leave' | 'Compensatory Off' | string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'Approved' | 'Pending' | 'Rejected';
  appliedOn: string;
}

// --------------------------------------------------------------------------
// COMPANY EMPLOYEES ROSTER REFERENCE (WITH GMAIL / EMAILS)
// --------------------------------------------------------------------------
const COMPANY_EMPLOYEES = [
  { id: 'EMP-001', name: 'Janani', email: 'janani@gmail.com', dept: 'Executive Management', role: 'General Manager' },
  { id: 'EMP-002', name: 'Suresh Kumar', email: 'suresh@gmail.com', dept: 'Service Contracts', role: 'Service Manager' },
  { id: 'EMP-003', name: 'Murugan K.', email: 'murugan@gmail.com', dept: 'Field Services', role: 'Lead Field Engineer' },
  { id: 'EMP-004', name: 'Ananya Sharma', email: 'ananya@gmail.com', dept: 'Human Resources', role: 'HR Specialist' },
  { id: 'EMP-005', name: 'Dinesh V.', email: 'dinesh@gmail.com', dept: 'Technical Dispatch', role: 'Hydraulics Specialist' },
  { id: 'EMP-006', name: 'Karthik Raja', email: 'karthik@gmail.com', dept: 'Accounts & Finance', role: 'Senior Accountant' },
];

// --------------------------------------------------------------------------
// INITIAL SEED DATA
// --------------------------------------------------------------------------
const DEFAULT_MISSING_PUNCH_REQUESTS: MissingPunchRequest[] = [
  {
    id: 'MPR-2026-001',
    empId: 'EMP-002',
    empName: 'Suresh Kumar',
    department: 'Service Contracts',
    attendanceDate: '2026-11-25',
    actualPunchIn: '09:00 AM',
    scheduledPunchOut: '06:30 PM',
    reasonCategory: 'Working Overtime',
    explanation: 'Stayed on site at client facility completing critical AMC server inspection past 07:00 PM without internet access.',
    submittedAt: '07:15 PM',
    status: 'Pending HR Review',
  },
  {
    id: 'MPR-2026-002',
    empId: 'EMP-003',
    empName: 'Murugan K.',
    department: 'Field Services',
    attendanceDate: '2026-11-24',
    actualPunchIn: '09:00 AM',
    scheduledPunchOut: '06:30 PM',
    actualPunchOut: '07:45 PM',
    reasonCategory: 'Client / Project Work',
    explanation: 'Emergency hydraulic actuator troubleshooting at Ambattur site.',
    submittedAt: '07:08 PM',
    status: 'Approved',
    reviewedBy: 'Ananya Sharma (HR Manager)',
    reviewedAt: '2026-11-25 09:30 AM',
    hrRemarks: 'Approved based on site report. Overtime adjusted in payroll calculation.',
  },
];

const DEFAULT_ATTENDANCE: AttendanceRecord[] = [
  {
    key: '1',
    empId: 'EMP-001',
    name: 'Janani',
    email: 'janani@gmail.com',
    date: dayjs().format('YYYY-MM-DD'),
    checkIn: '--:--',
    checkOut: '--:--',
    lunchBreakMins: 0,
    teaBreakMins: 0,
    totalBreakMins: 0,
    grossHours: '0.0 hrs',
    netHours: '0.0 hrs',
    status: 'Absent',
    overtime: '0.0 hrs',
    source: 'Web Portal',
    isPunchedIn: false,
    isOnLunch: false,
    isOnBreak: false,
    shiftStartTime: '09:00 AM',
    shiftEndTime: '06:30 PM',
  },
  {
    key: '1-prev',
    empId: 'EMP-001',
    name: 'Janani',
    email: 'janani@gmail.com',
    date: '2026-11-24',
    checkIn: '08:58 AM',
    checkOut: '06:05 PM',
    lunchBreakMins: 45,
    teaBreakMins: 15,
    totalBreakMins: 60,
    grossHours: '9.1 hrs',
    netHours: '8.1 hrs',
    status: 'Present',
    overtime: '0.1 hrs',
    source: 'Web Portal',
    isPunchedIn: false,
  },
  {
    key: '2',
    empId: 'EMP-002',
    name: 'Suresh Kumar',
    email: 'suresh@gmail.com',
    date: '2026-11-25',
    checkIn: '09:42 AM',
    checkOut: '--:--',
    lunchBreakMins: 40,
    teaBreakMins: 20,
    totalBreakMins: 60,
    grossHours: '7.5 hrs',
    netHours: '6.5 hrs',
    status: 'Late',
    overtime: '0.0 hrs',
    source: 'Biometric',
    isPunchedIn: true,
  },
  {
    key: '3',
    empId: 'EMP-003',
    name: 'Murugan K.',
    email: 'murugan@gmail.com',
    date: '2026-11-25',
    checkIn: '08:45 AM',
    checkOut: '06:15 PM',
    lunchBreakMins: 50,
    teaBreakMins: 15,
    totalBreakMins: 65,
    grossHours: '9.5 hrs',
    netHours: '8.4 hrs',
    status: 'Present',
    overtime: '1.4 hrs',
    source: 'Web Portal',
    isPunchedIn: false,
  },
  {
    key: '4',
    empId: 'EMP-004',
    name: 'Ananya Sharma',
    email: 'ananya@gmail.com',
    date: '2026-11-25',
    checkIn: '09:05 AM',
    checkOut: '--:--',
    lunchBreakMins: 35,
    teaBreakMins: 15,
    totalBreakMins: 50,
    grossHours: '8.1 hrs',
    netHours: '7.3 hrs',
    status: 'Present',
    overtime: '0.0 hrs',
    source: 'HR Manual Entry',
    isPunchedIn: true,
  },
  {
    key: '5',
    empId: 'EMP-005',
    name: 'Dinesh V.',
    email: 'dinesh@gmail.com',
    date: '2026-11-25',
    checkIn: '--:--',
    checkOut: '--:--',
    lunchBreakMins: 0,
    teaBreakMins: 0,
    totalBreakMins: 0,
    grossHours: '0.0 hrs',
    netHours: '0.0 hrs',
    status: 'On Leave',
    overtime: '0.0 hrs',
    source: 'Web Portal',
    isPunchedIn: false,
  },
  {
    key: '6',
    empId: 'EMP-006',
    name: 'Karthik Raja',
    email: 'karthik@gmail.com',
    date: '2026-11-25',
    checkIn: '--:--',
    checkOut: '--:--',
    lunchBreakMins: 0,
    teaBreakMins: 0,
    totalBreakMins: 0,
    grossHours: '0.0 hrs',
    netHours: '0.0 hrs',
    status: 'Absent',
    overtime: '0.0 hrs',
    source: 'Biometric',
    isPunchedIn: false,
  },
];

const DEFAULT_TASKS: EmployeeTaskItem[] = [
  {
    id: 'TSK-101',
    empId: 'EMP-001',
    empName: 'Janani',
    empEmail: 'janani@gmail.com',
    title: 'Prepare ERP Product & AMC Commercial Proposals',
    description: 'Finalize pricing for client quotes and review margins',
    priority: 'High',
    deadline: '2026-11-28',
    assignedBy: 'HR Director',
    assignedAt: '2026-11-25 10:00 AM',
    status: 'In Progress',
    progress: 65,
  },
  {
    id: 'TSK-102',
    empId: 'EMP-001',
    empName: 'Janani',
    empEmail: 'janani@gmail.com',
    title: 'Review November HR Attendance & Payroll Reconciliation',
    description: 'Verify employee check-ins, lunch break hours and regularization approvals',
    priority: 'Urgent',
    deadline: '2026-11-26',
    assignedBy: 'HR Director',
    assignedAt: '2026-11-25 09:30 AM',
    status: 'In Progress',
    progress: 90,
  },
  {
    id: 'TSK-103',
    empId: 'EMP-001',
    empName: 'Janani',
    empEmail: 'janani@gmail.com',
    title: 'Approve Pending Team Leave Applications',
    description: 'Clear leave applications submitted for the upcoming week',
    priority: 'Medium',
    deadline: '2026-11-27',
    assignedBy: 'Operations Lead',
    assignedAt: '2026-11-24 04:15 PM',
    status: 'Pending Review',
    progress: 40,
  },
  {
    id: 'TSK-104',
    empId: 'EMP-002',
    empName: 'Suresh Kumar',
    empEmail: 'suresh@gmail.com',
    title: 'Dispatch field service engineer for AMC Client breakdown',
    priority: 'High',
    deadline: '2026-11-26',
    assignedBy: 'HR Admin',
    assignedAt: '2026-11-25 11:00 AM',
    status: 'In Progress',
    progress: 50,
  },
  {
    id: 'TSK-105',
    empId: 'EMP-003',
    empName: 'Murugan K.',
    empEmail: 'murugan@gmail.com',
    title: 'Client machine site breakdown fix and service ticket closure',
    priority: 'Urgent',
    deadline: '2026-11-25',
    assignedBy: 'HR Admin',
    assignedAt: '2026-11-25 08:30 AM',
    status: 'Completed',
    progress: 100,
  },
];

const DEFAULT_LEAVES: EmployeeLeaveRequest[] = [
  {
    id: 'LV-901',
    empId: 'EMP-001',
    empName: 'Janani',
    empEmail: 'janani@gmail.com',
    leaveType: 'Casual Leave',
    startDate: '2026-11-12',
    endDate: '2026-11-12',
    days: 1,
    reason: 'Personal family occasion',
    status: 'Approved',
    appliedOn: '2026-11-10',
  },
  {
    id: 'LV-902',
    empId: 'EMP-001',
    empName: 'Janani',
    empEmail: 'janani@gmail.com',
    leaveType: 'Sick Leave',
    startDate: '2026-12-02',
    endDate: '2026-12-03',
    days: 2,
    reason: 'Health checkup consultation',
    status: 'Pending',
    appliedOn: '2026-11-24',
  },
  {
    id: 'LV-903',
    empId: 'EMP-005',
    empName: 'Dinesh V.',
    empEmail: 'dinesh@gmail.com',
    leaveType: 'Casual Leave',
    startDate: '2026-11-25',
    endDate: '2026-11-25',
    days: 1,
    reason: 'Family medical emergency',
    status: 'Approved',
    appliedOn: '2026-11-24',
  },
];

const DEFAULT_QUERIES: ProjectQueryTicket[] = [
  {
    id: 'QRY-301',
    projectOrTopic: 'Apex Commercial Proposal Pricing',
    empId: 'EMP-001',
    empName: 'Janani',
    empEmail: 'janani@gmail.com',
    status: 'Open',
    createdAt: '2026-11-25 11:30 AM',
    messages: [
      {
        id: 'msg-1',
        senderRole: 'Employee',
        senderName: 'Janani',
        senderEmail: 'janani@gmail.com',
        timestamp: '11:30 AM',
        message: 'Sir, for the Apex Precision proposal, should we apply 12% GST or 18% GST for software license modules?',
      },
      {
        id: 'msg-2',
        senderRole: 'HR',
        senderName: 'HR Director',
        senderEmail: 'hr@abctraders.com',
        timestamp: '11:45 AM',
        message: 'Software licenses fall under SAC 997331 which carries 18% GST. Please apply 18% standard GST.',
      },
    ],
  },
  {
    id: 'QRY-302',
    projectOrTopic: 'Tambaram Site Hydraulic Pump Spare Availablity',
    empId: 'EMP-003',
    empName: 'Murugan K.',
    empEmail: 'murugan@gmail.com',
    status: 'Resolved',
    createdAt: '2026-11-25 09:15 AM',
    messages: [
      {
        id: 'msg-1',
        senderRole: 'Employee',
        senderName: 'Murugan K.',
        senderEmail: 'murugan@gmail.com',
        timestamp: '09:15 AM',
        message: 'The replacement seals are out of stock in Coimbatore Hub. Can we courier from Chennai HQ?',
      },
      {
        id: 'msg-2',
        senderRole: 'HR',
        senderName: 'HR Operations',
        senderEmail: 'hr@abctraders.com',
        timestamp: '09:30 AM',
        message: 'Approved. Dispatched via express courier today morning.',
      },
    ],
  },
];

export const AttendanceManagementPage: React.FC<{ defaultViewRole?: 'hr' | 'employee' }> = ({ defaultViewRole }) => {
  const { message } = App.useApp();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Role Simulator / View Switcher (HR Admin View vs Employee Portal View)
  const roleUpper = String(user?.role || '').toUpperCase();
  const isHrOrAdmin =
    !user?.role ||
    roleUpper === 'SUPERADMIN' ||
    roleUpper === 'SUPER_ADMIN' ||
    roleUpper === 'COMPANY_ADMIN' ||
    roleUpper === 'HR_MANAGER';
  const [viewRole, setViewRole] = useState<'hr' | 'employee'>(() => {
    if (defaultViewRole) return defaultViewRole;
    const params = new URLSearchParams(window.location.search);
    if (params.get('view') === 'employee') return 'employee';
    return isHrOrAdmin ? 'hr' : 'employee';
  });

  useEffect(() => {
    setViewRole(defaultViewRole || (isHrOrAdmin ? 'hr' : 'employee'));
  }, [defaultViewRole, isHrOrAdmin]);

  // Load Persisted Synchronized State from localStorage
  const [records, setRecords] = useState<AttendanceRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ATTENDANCE_KEY);
      if (saved) {
        const parsed: AttendanceRecord[] = JSON.parse(saved);
        // Sanitize: ensure no records from prior dates are stuck in active isPunchedIn state
        const today = dayjs().format('YYYY-MM-DD');
        return parsed.map((r) => {
          if (r.date !== today && r.isPunchedIn) {
            return { ...r, isPunchedIn: false, isOnLunch: false, isOnBreak: false };
          }
          return r;
        });
      }
      return DEFAULT_ATTENDANCE;
    } catch {
      return DEFAULT_ATTENDANCE;
    }
  });

  const [tasks, setTasks] = useState<EmployeeTaskItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_TASKS_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_TASKS;
    } catch {
      return DEFAULT_TASKS;
    }
  });

  const [leaves, setLeaves] = useState<EmployeeLeaveRequest[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LEAVES_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_LEAVES;
    } catch {
      return DEFAULT_LEAVES;
    }
  });

  const [queries, setQueries] = useState<ProjectQueryTicket[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_QUERIES_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_QUERIES;
    } catch {
      return DEFAULT_QUERIES;
    }
  });

  // Missing Punch Requests State (Persisted in localStorage & synchronized with HR)
  const [missingPunchRequests, setMissingPunchRequests] = useState<MissingPunchRequest[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_MISSING_PUNCH_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_MISSING_PUNCH_REQUESTS;
    } catch {
      return DEFAULT_MISSING_PUNCH_REQUESTS;
    }
  });

  // Sync to localStorage whenever records change so both tabs and views stay 100% in sync
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ATTENDANCE_KEY, JSON.stringify(records));
    } catch (e) {
      console.warn('Storage sync failed for attendance', e);
    }
  }, [records]);

  const loadAttendance = useCallback(async () => {
    try {
      const res = await attendanceService.getAllAdmin({ page: 1, limit: 100 });
      if (!res.items.length) return;

      const fmtTime = (iso?: string | null) =>
        iso
          ? new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
          : '--:--';

      const statusMap: Record<string, AttendanceRecord['status']> = {
        PRESENT: 'Present',
        LATE: 'Late',
        HALF_DAY: 'Half Day',
        ABSENT: 'Absent',
        ON_LEAVE: 'On Leave',
      };

      const dbRecords: AttendanceRecord[] = res.items.map((r: any) => {
        const name = `${r.employee?.firstName ?? ''} ${r.employee?.lastName ?? ''}`.trim();
        const fmtMins = (m: number) => `${Math.floor(m / 60)}h ${m % 60}m`;
        const grossMins = r.checkIn && r.checkOut
          ? Math.max(0, Math.floor((new Date(r.checkOut).getTime() - new Date(r.checkIn).getTime()) / 60000))
          : (r.checkOut && r.workHours != null ? Math.round(Number(r.workHours) * 60) : null);
        const breakMins = r.breakDuration ?? 0;
        const netMins = grossMins !== null ? Math.max(0, grossMins - breakMins) : null;
        const grossHrs = grossMins !== null ? fmtMins(grossMins) : '--';
        const netHrs = netMins !== null ? fmtMins(netMins) : '--';
        return {
          key: r.id,
          employeeId: r.employeeId,
          empId: r.employee?.employeeCode ?? r.employeeId,
          name: name || r.employee?.email || 'Unknown',
          email: r.employee?.email ?? '',
          date: r.date ? String(r.date).slice(0, 10) : '',
          checkIn: fmtTime(r.checkIn),
          checkOut: fmtTime(r.checkOut),
          punchInTimestamp: r.checkIn ? new Date(r.checkIn).getTime() : undefined,
          punchOutTimestamp: r.checkOut ? new Date(r.checkOut).getTime() : undefined,
          lunchBreakMins: r.lunchDuration ?? 0,
          teaBreakMins: r.teaBreakDuration ?? Math.max(0, (r.breakDuration ?? 0) - (r.lunchDuration ?? 0)),
          totalBreakMins: r.breakDuration ?? 0,
          grossHours: grossHrs,
          netHours: netHrs,
          status: statusMap[r.status] ?? 'Present',
          overtime: r.overtime ? `${Number(r.overtime).toFixed(1)} hrs` : '0.0 hrs',
          otCheckIn: r.otIn ? fmtTime(r.otIn) : undefined,
          otCheckOut: r.otOut ? fmtTime(r.otOut) : undefined,
          source: 'Web Portal',
          isPunchedIn: !!r.checkIn && !r.checkOut,
          isOnBreak: Boolean(r.isOnBreak),
          isOnLunch: Boolean(r.isOnLunch),
        };
      });

      setRecords(dbRecords);
    } catch (e) {
      console.error('Load attendance failed:', e);
    }
  }, []);

  const [permissionBalance, setPermissionBalance] = useState<{ limit: number; taken: number; remaining: number }>({
    limit: 4,
    taken: 0,
    remaining: 4,
  });
  const [selectedPermModal, setSelectedPermModal] = useState<any | null>(null);
  const [permRejectReason, setPermRejectReason] = useState('');

  const loadPermissions = useCallback(async () => {
    try {
      const myRes = await apiClient.get('/permissions/my');
      const myData = myRes.data?.data || myRes.data;
      if (myData?.balance) setPermissionBalance(myData.balance);
      const myItems = Array.isArray(myData?.items) ? myData.items : [];

      let hrItems: any[] = [];
      if (isHrOrAdmin) {
        const hrRes = await apiClient.get('/permissions');
        const raw = hrRes.data?.data || hrRes.data;
        hrItems = Array.isArray(raw) ? raw : [];
      }

      const sourceList = isHrOrAdmin && hrItems.length > 0 ? hrItems : myItems;
      if (sourceList.length > 0) {
        const mapped = sourceList.map((p: any) => ({
          id: p.id,
          empId: p.employee?.employeeCode || p.employeeId,
          empName: p.employee
            ? `${p.employee.firstName || ''} ${p.employee.lastName || ''}`.trim()
            : user?.name || 'Employee',
          empEmail: p.employee?.email || user?.email || '',
          department: p.employee?.department?.name || '—',
          role: p.employee?.designation?.name || '—',
          fromTime: p.fromTime,
          toTime: p.toTime,
          durationMinutes: p.durationMinutes,
          rawReason: p.reason,
          approveNote: p.approveNote,
          rejectReason: p.rejectReason,
          reviewedAt: p.reviewedAt,
          leaveType: `Permission (${p.durationMinutes || 60} mins)`,
          startDate: p.date ? String(p.date).slice(0, 10) : '',
          endDate: p.date ? String(p.date).slice(0, 10) : '',
          days: 1,
          reason: `${p.fromTime} - ${p.toTime}: ${p.reason}${p.rejectReason ? ` (Rejected: ${p.rejectReason})` : ''}`,
          status: (p.status === 'APPROVED' ? 'Approved' : p.status === 'REJECTED' ? 'Rejected' : 'Pending') as 'Pending' | 'Approved' | 'Rejected',
          appliedOn: p.createdAt ? String(p.createdAt).slice(0, 10) : '',
          isPermissionApi: true,
        }));
        setLeaves((prev) => [
          ...mapped,
          ...prev.filter((l: any) => !l.isPermissionApi && !String(l.leaveType || '').startsWith('Permission')),
        ]);
      }
    } catch {
      // ignore if not logged in
    }
  }, [isHrOrAdmin, user?.name, user?.email]);

  const loadMissingPunches = useCallback(async () => {
    try {
      const res = await apiClient.get('/attendance/missing-punch');
      const raw = res.data?.data || res.data;
      if (Array.isArray(raw)) {
        setMissingPunchRequests(
          raw.map((m: any) => ({
            id: m.id,
            attendanceId: m.attendanceId,
            empId: m.employee?.employeeCode || m.employeeId,
            empName: m.employee
              ? `${m.employee.firstName || ''} ${m.employee.lastName || ''}`.trim()
              : 'Employee',
            empEmail: m.employee?.email || '',
            department: '—',
            attendanceDate: m.date ? String(m.date).slice(0, 10) : '',
            actualPunchIn: '--:--',
            scheduledPunchOut: '06:30 PM',
            graceEndTime: '07:00 PM',
            reasonCategory: m.reasonCategory || 'Pending Reason',
            explanation: m.explanation || '',
            attachmentName: m.attachmentName,
            attachmentUrl: m.attachmentUrl,
            submittedAt: m.createdAt
              ? new Date(m.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
              : '',
            status:
              m.status === 'APPROVED'
                ? 'Approved'
                : m.status === 'REJECTED'
                  ? 'Rejected'
                  : 'Pending HR Review',
            hrRemarks: m.hrRemarks,
          })),
        );
      }
    } catch {
      // ignore
    }
  }, [isHrOrAdmin]);

  useEffect(() => {
    loadAttendance();
    loadPermissions();
    loadMissingPunches();
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'missing-punch' && isHrOrAdmin) {
      setViewRole('hr');
      setHrMainTab('employee-attendance');
      setActiveTab('missing-punch');
    } else if (params.get('openMissingPunch') === '1') {
      setIsMissingPunchModalOpen(true);
    }
  }, [loadAttendance, loadPermissions, loadMissingPunches, isHrOrAdmin]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(tasks));
    } catch (e) {
      console.warn('Storage sync failed for tasks', e);
    }
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LEAVES_KEY, JSON.stringify(leaves));
    } catch (e) {
      console.warn('Storage sync failed for leaves', e);
    }
  }, [leaves]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_QUERIES_KEY, JSON.stringify(queries));
    } catch (e) {
      console.warn('Storage sync failed for queries', e);
    }
  }, [queries]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MISSING_PUNCH_KEY, JSON.stringify(missingPunchRequests));
    } catch (e) {
      console.warn('Storage sync failed for missing punch requests', e);
    }
  }, [missingPunchRequests]);

  // Tab state in HR view
  const [activeTab, setActiveTab] = useState('daily');
  const [hrRegisterDate, setHrRegisterDate] = useState<string>(dayjs().format('YYYY-MM-DD'));
  const [hrRegisterSearch, setHrRegisterSearch] = useState<string>('');
  const [hrRegisterDept, setHrRegisterDept] = useState<string | undefined>(undefined);
  const [hrDepartments, setHrDepartments] = useState<Array<{ id: string; name: string }>>([]);
  const [hrRegisterLoading, setHrRegisterLoading] = useState<boolean>(false);
  const [exportingExcel, setExportingExcel] = useState<boolean>(false);
  const [exportPreviewOpen, setExportPreviewOpen] = useState<boolean>(false);
  const [exportPreviewRows, setExportPreviewRows] = useState<any[]>([]);
  const [dailySubTab, setDailySubTab] = useState<'all' | 'punched_in' | 'not_punched_in'>('all');
  const [hrTablePage, setHrTablePage] = useState<number>(1);
  const [hrRegisterData, setHrRegisterData] = useState<{ daily: any[]; lateArrivals: any[]; absentees: any[] }>({
    daily: [],
    lateArrivals: [],
    absentees: [],
  });

  useEffect(() => {
    apiClient
      .get('/employees/departments')
      .then((res: any) => {
        const list = Array.isArray(res?.data) ? res.data : res?.data?.data || [];
        setHrDepartments(list);
      })
      .catch(() => { });
  }, []);

  useEffect(() => {
    if (!['daily', 'late', 'absent'].includes(activeTab)) return;
    let active = true;
    setHrRegisterLoading(true);
    apiClient
      .get('/attendance/hr-register', {
        params: {
          date: hrRegisterDate || undefined,
          search: hrRegisterSearch || undefined,
          departmentId: hrRegisterDept || undefined,
        },
      })
      .then((res: any) => {
        if (!active) return;
        setHrRegisterData({
          daily: res?.data?.daily || [],
          lateArrivals: res?.data?.lateArrivals || [],
          absentees: res?.data?.absentees || [],
        });
      })
      .catch(() => { })
      .finally(() => {
        if (active) setHrRegisterLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab, hrRegisterDate, hrRegisterSearch, hrRegisterDept]);
  const [hrMainTab, setHrMainTab] = useState<'my-attendance' | 'employee-attendance'>('employee-attendance');

  // Dedicated Punch Screen Modal State
  const [isDedicatedPunchModalOpen, setIsDedicatedPunchModalOpen] = useState(false);

  // Missing Punch Alert & Reason Form Modal State
  const [isMissingPunchModalOpen, setIsMissingPunchModalOpen] = useState(false);
  const [missingPunchForm] = Form.useForm();
  const [missingPunchAlertDismissed, setMissingPunchAlertDismissed] = useState(false);
  const [missingPunchUploadedFile, setMissingPunchUploadedFile] = useState<{ name: string; size: string } | null>(null);

  // HR Missing Punch Review Modal State
  const [selectedMissingRequest, setSelectedMissingRequest] = useState<MissingPunchRequest | null>(null);
  const [isHrMissingReviewModalOpen, setIsHrMissingReviewModalOpen] = useState(false);
  const [hrReviewPunchOutTime, setHrReviewPunchOutTime] = useState('06:30 PM');
  const [hrReviewRemarks, setHrReviewRemarks] = useState('');

  // Live wall-clock time
  const [liveCurrentTimeStr, setLiveCurrentTimeStr] = useState(dayjs().format('hh:mm:ss A'));
  useEffect(() => {
    const timer = setInterval(() => {
      setLiveCurrentTimeStr(dayjs().format('hh:mm:ss A'));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Modals & State for Task Updates, File Uploads, and Doubt/Query Box
  const [isHrManualModal, setIsHrManualModal] = useState(false);
  const [isQuickAttendanceOpen, setIsQuickAttendanceOpen] = useState(false);
  const [quickAction, setQuickAction] = useState<
    'punch_in' | 'punch_out' | 'break_start' | 'break_end' | 'lunch_start' | 'lunch_end' | 'ot_in' | 'ot_out'
  >('punch_in');
  const [quickLocation, setQuickLocation] = useState('Office');
  const [quickNotes, setQuickNotes] = useState('');
  const [quickSubmitting, setQuickSubmitting] = useState(false);

  // Biometric Fingerprint Punch Modal State
  const [isBiometricModalOpen, setIsBiometricModalOpen] = useState(false);
  const [biometricScanning, setBiometricScanning] = useState(false);
  const [biometricSuccess, setBiometricSuccess] = useState(false);
  const [biometricActionType, setBiometricActionType] = useState<'IN' | 'OUT'>('IN');
  const [isAssignTaskModal, setIsAssignTaskModal] = useState(false);
  const [isApplyLeaveModal, setIsApplyLeaveModal] = useState(false);
  const [isPermissionModalOpen, setIsPermissionModalOpen] = useState(false);
  const [permissionForm] = Form.useForm();
  const [isFingerprintRegistered, setIsFingerprintRegistered] = useState<boolean>(false);
  const [isFingerprintModalOpen, setIsFingerprintModalOpen] = useState(false);
  const [isUpdateTaskModal, setIsUpdateTaskModal] = useState(false);
  const [selectedTaskToUpdate, setSelectedTaskToUpdate] = useState<EmployeeTaskItem | null>(null);
  const [publishedHolidays, setPublishedHolidays] = useState<any[]>([]);

  useEffect(() => {
    apiClient
      .get('/employee/holidays')
      .then((res) => {
        const raw = res?.data?.data || res?.data || [];
        if (Array.isArray(raw)) {
          setPublishedHolidays(raw.filter((h: any) => h.status === 'PUBLISHED'));
        }
      })
      .catch(() => { });
  }, []);

  const getHolidayForDate = (dateStr?: string) => {
    if (!dateStr) return null;
    const d = dayjs(dateStr).format('YYYY-MM-DD');
    return publishedHolidays.find((h: any) => {
      const start = dayjs(h.date).format('YYYY-MM-DD');
      const end = h.endDate ? dayjs(h.endDate).format('YYYY-MM-DD') : start;
      return d >= start && d <= end;
    }) || null;
  };

  // Live Running Break Timer State (Lunch & Tea Break Stopwatch)
  const [breakElapsedSeconds, setBreakElapsedSeconds] = useState<number>(0);
  const [breakStartTimestamp, setBreakStartTimestamp] = useState<number | null>(null);
  const [activeBreakType, setActiveBreakType] = useState<'lunch' | 'tea' | null>(null);

  // Live Working Session Elapsed Seconds (Active Shift Stopwatch)
  const [sessionSeconds, setSessionSeconds] = useState<number>(0);
  const [customBreakModalOpen, setCustomBreakModalOpen] = useState<boolean>(false);
  const [customBreakType, setCustomBreakType] = useState<'lunch' | 'tea'>('lunch');
  const [customBreakDurationMins, setCustomBreakDurationMins] = useState<number>(60);

  // Doubt/Query Box State
  const [selectedTicketId, setSelectedTicketId] = useState<string>('QRY-301');
  const [newQueryTopic, setNewQueryTopic] = useState('');
  const [newQueryMessage, setNewQueryMessage] = useState('');
  const [isNewQueryModalOpen, setIsNewQueryModalOpen] = useState(false);

  // Forms
  const [hrManualForm] = Form.useForm();
  const [taskForm] = Form.useForm();
  const [leaveForm] = Form.useForm();
  const [taskUpdateForm] = Form.useForm();

  // Active current logged-in employee record (defaults to EMP-001 Janani or match by user email)
  const currentEmpId = useMemo<string>(() => {
    if ((user as any)?.employeeCode) return String((user as any).employeeCode);
    const userEmail = (user?.email || '').toLowerCase();
    const fromRecords = records.find((r) => r.email?.toLowerCase() === userEmail && r.empId && !r.empId.includes('-'.repeat(1)) || (r.empId && /^EMP-/i.test(r.empId) && r.email?.toLowerCase() === userEmail));
    if (fromRecords?.empId) return fromRecords.empId;
    const matched = COMPANY_EMPLOYEES.find(e => e.email.toLowerCase() === userEmail);
    return matched ? matched.id : String((user as any)?.employeeId || 'EMP-001');
  }, [user, records]);

  useEffect(() => {
    setIsFingerprintRegistered(localStorage.getItem(`erp_emp_fingerprint_${currentEmpId}`) === 'true');
  }, [currentEmpId]);

  const currentEmp = useMemo(() => {
    return COMPANY_EMPLOYEES.find(e => e.id === currentEmpId) || COMPANY_EMPLOYEES[0];
  }, [currentEmpId]);

  const currentEmpName = user?.name?.replace(/\s*\(.*?\)\s*/g, '').trim() || currentEmp.name;
  const currentEmpEmail = user?.email || currentEmp.email;

  const todayDateStr = dayjs().format('YYYY-MM-DD');

  const myAttendance = useMemo(() => {
    // Only match attendance record for TODAY. Do not fallback to old dates (which caused 73+ hour timers)!
    const authEmpUuid = (user as any)?.employeeId;
    const todayRec = records.find(
      (r) =>
        r.date === todayDateStr &&
        ((authEmpUuid && (r as any).employeeId === authEmpUuid) ||
          r.empId === currentEmpId ||
          r.email.toLowerCase() === currentEmpEmail.toLowerCase()),
    );
    if (todayRec) return todayRec;

    return {
      key: `rec-${currentEmpId}-${todayDateStr}`,
      empId: currentEmpId,
      name: currentEmpName,
      email: currentEmpEmail,
      date: todayDateStr,
      checkIn: '--:--',
      checkOut: '--:--',
      lunchBreakMins: 0,
      teaBreakMins: 0,
      totalBreakMins: 0,
      grossHours: '0.0 hrs',
      netHours: '0.0 hrs',
      status: 'Absent' as const,
      overtime: '0.0 hrs',
      source: 'Web Portal' as const,
      isPunchedIn: false,
      isOnLunch: false,
      isOnBreak: false,
      shiftStartTime: '09:00 AM',
      shiftEndTime: '06:30 PM',
    };
  }, [records, currentEmpId, currentEmpName, currentEmpEmail, todayDateStr]);

  // Auto-check for shift end (06:30 PM reminder) & Missing punch grace expiry (07:00 PM alert)
  useEffect(() => {
    if (!myAttendance.isPunchedIn || myAttendance.missingPunchReported || missingPunchAlertDismissed) {
      return;
    }

    const checkShiftAlerts = () => {
      const now = dayjs();
      const currentHour = now.hour();
      const currentMinute = now.minute();
      const currentMinsFromMidnight = currentHour * 60 + currentMinute;

      // Scheduled Shift End: 06:30 PM (18:30 = 1110 mins)
      const shiftEndMins = 18 * 60 + 30;
      // Grace period expiry: 07:00 PM (19:00 = 1140 mins)
      const missingPunchAlertMins = 19 * 60;

      if (currentMinsFromMidnight >= missingPunchAlertMins) {
        // Trigger automatic Missing Punch Alert & Modal Form
        setIsMissingPunchModalOpen(true);
      } else if (currentMinsFromMidnight >= shiftEndMins && currentMinsFromMidnight < missingPunchAlertMins) {
        // Gentle reminder toast at shift end
        console.info('Reminder: Shift ended at 06:30 PM. Please remember to punch out.');
      }
    };

    checkShiftAlerts();
    const interval = setInterval(checkShiftAlerts, 15000);
    return () => clearInterval(interval);
  }, [myAttendance.isPunchedIn, myAttendance.missingPunchReported, missingPunchAlertDismissed]);

  // Live ticking interval for break stopwatch & active working session
  useEffect(() => {
    let interval: any = null;
    if (activeBreakType && breakStartTimestamp) {
      interval = setInterval(() => {
        const diffSec = Math.max(0, Math.floor((Date.now() - breakStartTimestamp) / 1000));
        setBreakElapsedSeconds(diffSec);
      }, 1000);
    } else {
      setBreakElapsedSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeBreakType, breakStartTimestamp]);

  // Live ticking interval for overall working shift
  useEffect(() => {
    let timer: any = null;
    // Only calculate active running shift if employee is punched in FOR TODAY
    if (myAttendance.isPunchedIn && myAttendance.checkIn && myAttendance.checkIn !== '--:--' && myAttendance.date === todayDateStr) {
      const calculateShiftElapsed = () => {
        try {
          // If we have a millisecond timestamp, use it for 100% precision
          if (myAttendance.punchInTimestamp) {
            const diffSec = Math.max(0, Math.floor((Date.now() - myAttendance.punchInTimestamp) / 1000));
            const breakSec = (myAttendance.totalBreakMins || 0) * 60;
            setSessionSeconds(Math.max(0, diffSec - breakSec));
            return;
          }
          const inMoment = dayjs(`${todayDateStr} ${myAttendance.checkIn}`, ['YYYY-MM-DD hh:mm A', 'YYYY-MM-DD HH:mm', 'hh:mm A']);
          if (inMoment.isValid()) {
            const now = dayjs();
            const totalDiffSec = Math.max(0, now.diff(inMoment, 'second'));
            // Subtract breaks
            const breakSec = (myAttendance.totalBreakMins || 0) * 60;
            // Cap at sensible shift duration (max 14 hours) to avoid stale multi-day counters
            const clampedSec = Math.min(14 * 3600, Math.max(0, totalDiffSec - breakSec));
            setSessionSeconds(clampedSec);
          } else {
            setSessionSeconds((prev) => prev + 1);
          }
        } catch {
          setSessionSeconds((prev) => prev + 1);
        }
      };
      calculateShiftElapsed();
      timer = setInterval(calculateShiftElapsed, 1000);
    } else {
      setSessionSeconds(0);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [myAttendance.isPunchedIn, myAttendance.checkIn, myAttendance.date, myAttendance.punchInTimestamp, myAttendance.totalBreakMins, todayDateStr]);

  const formatBreakTime = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    if (hours > 0) {
      return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // All attendance records for this specific employee (historical + today)
  const myAttendanceRecords = useMemo(() => {
    const authEmail = String(user?.email || '').toLowerCase();
    const matched = records.filter(
      (r) =>
        r.empId === currentEmpId ||
        r.email.toLowerCase() === currentEmpEmail.toLowerCase() ||
        (authEmail && r.email.toLowerCase() === authEmail),
    );
    return matched.length > 0 ? matched : isHrOrAdmin ? records : [];
  }, [records, currentEmpId, currentEmpEmail, user?.email, isHrOrAdmin]);

  // Tasks assigned to this specific employee (matched by email or ID)
  const myTasks = useMemo(() => {
    return tasks.filter((t) => t.empId === currentEmpId || t.empEmail.toLowerCase() === currentEmpEmail.toLowerCase());
  }, [tasks, currentEmpId, currentEmpEmail]);

  // Leaves applied by this employee
  const myLeaves = useMemo(() => {
    return leaves.filter((l) => l.empId === currentEmpId || l.empEmail.toLowerCase() === currentEmpEmail.toLowerCase());
  }, [leaves, currentEmpId, currentEmpEmail]);

  // --------------------------------------------------------------------------
  const handleOtPunchIn = async () => {
    if (quickSubmitting) return;
    if (!myAttendance.checkOut || myAttendance.checkOut === '--:--') {
      message.warning('Complete regular Punch Out before starting Overtime (OT).');
      return;
    }
    if ((myAttendance as any).otCheckIn) {
      message.info('OT Punch In already recorded for today.');
      return;
    }
    setQuickSubmitting(true);
    try {
      await apiClient.post('/attendance/punch', { action: 'ot_in', location: 'Web Portal' });
      await loadAttendance();
      message.success(`OT Punch In recorded at ${dayjs().format('hh:mm A')}`);
    } catch (err: any) {
      console.error('OT Punch In failed:', err);
      const msg = err?.response?.data?.message || err?.message || 'OT Punch In failed';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setQuickSubmitting(false);
    }
  };

  const handleOtPunchOut = async () => {
    if (quickSubmitting) return;
    setQuickSubmitting(true);
    try {
      await apiClient.post('/attendance/punch', { action: 'ot_out', location: 'Web Portal' });
      await loadAttendance();
      message.success(`OT Punch Out recorded at ${dayjs().format('hh:mm A')}`);
    } catch (err: any) {
      console.error('OT Punch Out failed:', err);
      const msg = err?.response?.data?.message || err?.message || 'OT Punch Out failed';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setQuickSubmitting(false);
    }
  };

  // EMPLOYEE SELF-SERVICE ACTIONS: PUNCH IN, PUNCH OUT, LUNCH, TEA BREAK
  // (Changes instantly sync to HR Table and Employee Table)
  // --------------------------------------------------------------------------
  const handleEmployeePunchIn = async () => {
    console.log('[TodayCard] handleEmployeePunchIn called');
    try {
      await attendanceService.checkIn({ location: 'Web Portal', notes: 'Employee Punch In' });
    } catch (err: any) {
      console.error('Punch In failed:', err);
      const msg = err?.response?.data?.message || err?.message || 'Punch In failed';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
      return;
    }
    const nowTimeStr = dayjs().format('hh:mm A');
    const nowTimestamp = Date.now();
    setRecords((prev) => {
      const existsIndex = prev.findIndex((r) => r.empId === currentEmpId && r.date === todayDateStr);
      if (existsIndex >= 0) {
        const copy = [...prev];
        copy[existsIndex] = {
          ...copy[existsIndex],
          checkIn: nowTimeStr,
          checkOut: '--:--',
          punchInTimestamp: nowTimestamp,
          punchOutTimestamp: undefined,
          status: 'Present',
          isPunchedIn: true,
          grossHours: '--',
          netHours: '--',
          source: 'Web Portal',
          shiftStartTime: '09:00 AM',
          shiftEndTime: '06:30 PM',
          missingPunchReported: false,
        };
        return copy;
      } else {
        const newRecord: AttendanceRecord = {
          key: `rec-${currentEmpId}-${Date.now()}`,
          empId: currentEmpId,
          name: currentEmpName,
          email: currentEmpEmail,
          date: todayDateStr,
          checkIn: nowTimeStr,
          checkOut: '--:--',
          punchInTimestamp: nowTimestamp,
          lunchBreakMins: 0,
          teaBreakMins: 0,
          totalBreakMins: 0,
          grossHours: '--',
          netHours: '--',
          status: 'Present',
          overtime: '0h 0m',
          source: 'Web Portal',
          isPunchedIn: true,
          isOnLunch: false,
          isOnBreak: false,
          shiftStartTime: '09:00 AM',
          shiftEndTime: '06:30 PM',
          missingPunchReported: false,
        };
        return [newRecord, ...prev];
      }
    });

    setMissingPunchAlertDismissed(false);
    message.success(`${currentEmpName} punch in (${nowTimeStr})`);
  };

  const handleEmployeePunchOut = async () => {
    try {
      await attendanceService.checkOut({ location: 'Web Portal', notes: 'Employee Punch Out' });
    } catch (err: any) {
      console.error('Punch Out failed:', err);
      const msg = err?.response?.data?.message || err?.message || 'Punch Out failed';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
      return;
    }
    const nowTimeStr = dayjs().format('hh:mm A');
    const nowTimestamp = Date.now();
    setRecords((prev) =>
      prev.map((r) => {
        if (r.empId !== currentEmpId || r.date !== todayDateStr) return r;

        // Calculate gross elapsed hours from checkIn if available
        let grossHoursNum = Number.isFinite(parseFloat(r.grossHours)) ? parseFloat(r.grossHours) : 0;
        if (r.checkIn && r.checkIn !== '--:--') {
          try {
            const inTime = dayjs(`${r.date} ${r.checkIn}`, 'YYYY-MM-DD hh:mm A');
            const outTime = dayjs();
            const diffHours = outTime.diff(inTime, 'minute') / 60;
            if (diffHours >= 0) {
              grossHoursNum = Math.round(diffHours * 10) / 10;
            }
          } catch {
            // fallback
          }
        }

        const totalBreakHours = (r.totalBreakMins || 0) / 60;
        const netWorkNum = Math.max(0, grossHoursNum - totalBreakHours);
        // Standard full day shift is 8.0 hours; anything above is Overtime (OT)
        const standardShift = 8.0;
        const otHoursNum = Math.max(0, Math.round((netWorkNum - standardShift) * 10) / 10);

        return {
          ...r,
          checkOut: nowTimeStr,
          punchOutTimestamp: nowTimestamp,
          grossHours: `${grossHoursNum.toFixed(1)} hrs`,
          netHours: `${netWorkNum.toFixed(1)} hrs`,
          overtime: `${otHoursNum.toFixed(1)} hrs`,
          isPunchedIn: false,
          isOnLunch: false,
          isOnBreak: false,
          missingPunchReported: false,
        };
      })
    );

    setActiveBreakType(null);
    setBreakStartTimestamp(null);
    setBreakElapsedSeconds(0);
    setIsMissingPunchModalOpen(false);
    message.success(`${currentEmpName} punch out (${nowTimeStr})`);
  };

  // Submit Employee Missing Punch Reason Form
  const handleSubmitMissingPunchReason = async (values: any) => {
    try {
      const fd = new FormData();
      fd.append('reasonCategory', values.reasonCategory);
      fd.append('explanation', values.explanation);
      fd.append('date', todayDateStr);
      const fileObj = values.attachment?.[0]?.originFileObj;
      if (fileObj) {
        fd.append('file', fileObj);
      }
      await apiClient.post('/attendance/missing-punch', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await loadMissingPunches();
      setIsMissingPunchModalOpen(false);
      missingPunchForm.resetFields();
      message.success('Missing punch-out reason submitted to HR!');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to submit missing punch reason';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    }
    return;
    const newReqId = `MPR-2026-${String(missingPunchRequests.length + 1).padStart(3, '0')}`;
    const newReq: MissingPunchRequest = {
      id: newReqId,
      empId: currentEmpId,
      empName: currentEmpName,
      department: currentEmp.dept,
      attendanceDate: todayDateStr,
      actualPunchIn: myAttendance.checkIn || '09:00 AM',
      scheduledPunchOut: myAttendance.shiftEndTime || '06:30 PM',
      reasonCategory: values.reasonCategory,
      explanation: values.explanation,
      attachmentName: missingPunchUploadedFile?.name || values.attachmentName || undefined,
      submittedAt: dayjs().format('hh:mm A'),
      status: 'Pending HR Review',
    };

    setMissingPunchRequests((prev) => [newReq, ...prev]);

    // Mark missing punch reported on attendance record
    setRecords((prev) =>
      prev.map((r) => {
        if (r.empId !== currentEmpId || r.date !== todayDateStr) return r;
        return {
          ...r,
          missingPunchReported: true,
        };
      })
    );

    setIsMissingPunchModalOpen(false);
    setMissingPunchAlertDismissed(true);
    setMissingPunchUploadedFile(null);
    missingPunchForm.resetFields();
    message.success(`Missing Punch Reason (Request ID: ${newReqId}) submitted to HR for approval!`);
  };

  // HR Review: Approve Missing Punch Request
  const handleHrApproveMissingPunch = async (req: MissingPunchRequest, confirmedPunchOut: string, remarks: string) => {
    console.log('approve clicked', req.id);
    try {
      await apiClient.patch(`/attendance/missing-punch/${req.id}/approve`, {
        correctedPunchOut: confirmedPunchOut,
        hrRemarks: remarks,
      });
      await loadMissingPunches();
      await loadAttendance();
      setIsHrMissingReviewModalOpen(false);
      message.success(`Missing punch request ${req.id} approved!`);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to approve missing punch request';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    }
    return;
    setMissingPunchRequests((prev) =>
      prev.map((m) => {
        if (m.id !== req.id) return m;
        return {
          ...m,
          status: 'Approved',
          actualPunchOut: confirmedPunchOut,
          reviewedBy: `${user?.name || 'HR Specialist'} (HR)`,
          reviewedAt: dayjs().format('YYYY-MM-DD hh:mm A'),
          hrRemarks: remarks || 'Punch out confirmed and attendance synchronized.',
        };
      })
    );

    // Update Attendance Record
    setRecords((prev) =>
      prev.map((r) => {
        if (r.empId !== req.empId || r.date !== req.attendanceDate) return r;

        let grossHoursNum = 0;
        try {
          const inTime = dayjs(`${r.date} ${r.checkIn}`, 'YYYY-MM-DD hh:mm A');
          const outTime = dayjs(`${r.date} ${confirmedPunchOut}`, 'YYYY-MM-DD hh:mm A');
          const diffHours = outTime.diff(inTime, 'minute') / 60;
          if (diffHours >= 0) grossHoursNum = Math.round(diffHours * 10) / 10;
        } catch {
          grossHoursNum = 0;
        }

        const totalBreakHours = (r.totalBreakMins || 0) / 60;
        const netWorkNum = Math.max(0, grossHoursNum - totalBreakHours);
        const otHoursNum = Math.max(0, Math.round((netWorkNum - 8.0) * 10) / 10);

        return {
          ...r,
          checkOut: confirmedPunchOut,
          isPunchedIn: false,
          grossHours: `${grossHoursNum.toFixed(1)} hrs`,
          netHours: `${netWorkNum.toFixed(1)} hrs`,
          overtime: `${otHoursNum.toFixed(1)} hrs`,
          status: 'Present',
        };
      })
    );

    setIsHrMissingReviewModalOpen(false);
    setSelectedMissingRequest(null);
    message.success(`Missing punch request ${req.id} approved! Attendance record updated with punch out ${confirmedPunchOut}.`);
  };

  // HR Review: Reject Missing Punch Request
  const handleHrRejectMissingPunch = async (req: MissingPunchRequest, remarks: string) => {
    if (!remarks?.trim()) {
      message.warning('Rejection reason is required');
      return;
    }
    try {
      await apiClient.patch(`/attendance/missing-punch/${req.id}/reject`, {
        hrRemarks: remarks.trim(),
      });
      await loadMissingPunches();
      setIsHrMissingReviewModalOpen(false);
      message.success(`Missing punch request ${req.id} rejected.`);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to reject missing punch request';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    }
    return;
    setMissingPunchRequests((prev) =>
      prev.map((m) => {
        if (m.id !== req.id) return m;
        return {
          ...m,
          status: 'Rejected',
          reviewedBy: `${user?.name || 'HR Specialist'} (HR)`,
          reviewedAt: dayjs().format('YYYY-MM-DD hh:mm A'),
          hrRemarks: remarks || 'Insufficient explanation or unverified presence.',
        };
      })
    );

    setIsHrMissingReviewModalOpen(false);
    setSelectedMissingRequest(null);
    message.warning(`Missing punch request ${req.id} rejected.`);
  };

  // Biometric Fingerprint Handler with Live Hardware Scanner Simulation
  const handleOpenBiometricModal = (action: 'IN' | 'OUT') => {
    setBiometricActionType(action);
    setBiometricScanning(false);
    setBiometricSuccess(false);
    setIsBiometricModalOpen(true);
  };

  const handleStartBiometricScan = () => {
    setBiometricScanning(true);
    setBiometricSuccess(false);

    // Simulate real biometric sensor hardware scanning (1.2s delay)
    setTimeout(() => {
      setBiometricScanning(false);
      setBiometricSuccess(true);

      // Execute actual Punch In / Out
      setTimeout(() => {
        setIsBiometricModalOpen(false);
        if (biometricActionType === 'IN') {
          handleEmployeePunchIn();
          message.success('Biometric Fingerprint Verified! Punch In recorded successfully.');
        } else {
          handleEmployeePunchOut();
          message.success('Biometric Fingerprint Verified! Punch Out recorded successfully.');
        }
      }, 700);
    }, 1200);
  };

  const handleToggleLunch = (customMins?: number) => {
    const nowTimeStr = dayjs().format('hh:mm A');
    const wasOnLunch = !!myAttendance.isOnLunch;

    if (!wasOnLunch) {
      // START LUNCH BREAK
      setBreakStartTimestamp(Date.now());
      setBreakElapsedSeconds(0);
      setActiveBreakType('lunch');

      setRecords((prev) =>
        prev.map((r) => {
          if (r.empId !== currentEmpId || r.date !== todayDateStr) return r;
          return {
            ...r,
            isOnLunch: true,
            isOnBreak: false,
            lunchStartTime: nowTimeStr,
          };
        })
      );
      message.warning(`<Ø}ßþ Lunch Break started at ${nowTimeStr} (Standard 1 Hour / 60 Mins default). Running timer active!`);
    } else {
      // END LUNCH BREAK: If customMins provided, use that; otherwise calculate from elapsed stopwatch (default 60 mins if under 1 min or explicit)
      const elapsedMins = customMins !== undefined
        ? customMins
        : (breakElapsedSeconds < 60 ? 60 : Math.round(breakElapsedSeconds / 60));

      setActiveBreakType(null);
      setBreakStartTimestamp(null);
      setBreakElapsedSeconds(0);

      setRecords((prev) =>
        prev.map((r) => {
          if (r.empId !== currentEmpId || r.date !== todayDateStr) return r;
          const newLunch = (r.lunchBreakMins || 0) + elapsedMins;
          const newTotalBreak = newLunch + (r.teaBreakMins || 0);

          const grossNum = Number.isFinite(parseFloat(r.grossHours)) ? parseFloat(r.grossHours) : 0;
          const breakHours = newTotalBreak / 60;
          const netNum = Math.max(0, grossNum - breakHours).toFixed(1);

          return {
            ...r,
            isOnLunch: false,
            isOnBreak: false,
            lunchBreakMins: newLunch,
            totalBreakMins: newTotalBreak,
            netHours: `${netNum} hrs`,
          };
        })
      );
      message.success(`' Resumed from Lunch Break (+${elapsedMins} mins added to HR table breaks).`);
    }
  };

  const handleToggleTeaBreak = (customMins?: number) => {
    const nowTimeStr = dayjs().format('hh:mm A');
    const wasOnBreak = !!myAttendance.isOnBreak;

    if (!wasOnBreak) {
      // START TEA BREAK
      setBreakStartTimestamp(Date.now());
      setBreakElapsedSeconds(0);
      setActiveBreakType('tea');

      setRecords((prev) =>
        prev.map((r) => {
          if (r.empId !== currentEmpId || r.date !== todayDateStr) return r;
          return {
            ...r,
            isOnBreak: true,
            isOnLunch: false,
            teaStartTime: nowTimeStr,
          };
        })
      );
      message.warning(`& Quick Tea Break started at ${nowTimeStr} (Standard 15 Mins default). Running timer active!`);
    } else {
      // END TEA BREAK
      const elapsedMins = customMins !== undefined
        ? customMins
        : (breakElapsedSeconds < 60 ? 15 : Math.round(breakElapsedSeconds / 60));

      setActiveBreakType(null);
      setBreakStartTimestamp(null);
      setBreakElapsedSeconds(0);

      setRecords((prev) =>
        prev.map((r) => {
          if (r.empId !== currentEmpId || r.date !== todayDateStr) return r;
          const newTea = (r.teaBreakMins || 0) + elapsedMins;
          const newTotalBreak = (r.lunchBreakMins || 0) + newTea;

          const grossNum = Number.isFinite(parseFloat(r.grossHours)) ? parseFloat(r.grossHours) : 0;
          const breakHours = newTotalBreak / 60;
          const netNum = Math.max(0, grossNum - breakHours).toFixed(1);

          return {
            ...r,
            isOnBreak: false,
            isOnLunch: false,
            teaBreakMins: newTea,
            totalBreakMins: newTotalBreak,
            netHours: `${netNum} hrs`,
          };
        })
      );
      message.success(`' Resumed from Tea Break (+${elapsedMins} mins added to total breaks).`);
    }
  };

  // Quick helper to directly log completed custom break without running stopwatch
  const handleDirectAddBreak = (type: 'lunch' | 'tea', durationMinutes: number) => {
    setRecords((prev) =>
      prev.map((r) => {
        if (r.empId !== currentEmpId || r.date !== todayDateStr) return r;
        const newLunch = type === 'lunch' ? (r.lunchBreakMins || 0) + durationMinutes : (r.lunchBreakMins || 0);
        const newTea = type === 'tea' ? (r.teaBreakMins || 0) + durationMinutes : (r.teaBreakMins || 0);
        const newTotalBreak = newLunch + newTea;

        const grossNum = parseFloat(r.grossHours) || 8.0;
        const breakHours = newTotalBreak / 60;
        const netNum = Math.max(0, grossNum - breakHours).toFixed(1);

        return {
          ...r,
          isOnLunch: false,
          isOnBreak: false,
          lunchBreakMins: newLunch,
          teaBreakMins: newTea,
          totalBreakMins: newTotalBreak,
          netHours: `${netNum} hrs`,
        };
      })
    );
    setCustomBreakModalOpen(false);
    message.success(`Recorded ${durationMinutes} mins ${type === 'lunch' ? 'Lunch' : 'Tea'} Break directly into attendance record!`);
  };

  // --------------------------------------------------------------------------
  // HR MANUAL ATTENDANCE SUBMISSION
  // (Changes instantly sync to Employee View and HR Table)
  // --------------------------------------------------------------------------
  const handleHrManualSubmit = (values: any) => {
    const grossNum = values.grossHours != null && values.grossHours !== '' ? Number(values.grossHours) : 0;
    const lunchMins = Number(values.lunchBreakMins) || 45;
    const teaMins = Number(values.teaBreakMins) || 15;
    const totalBreakMins = lunchMins + teaMins;
    const breakHours = totalBreakMins / 60;
    const netNum = Math.max(0, grossNum - breakHours);
    // Auto calculate OT if not explicitly specified
    const standardShift = 8.0;
    const calcOt = Math.max(0, netNum - standardShift);
    const otValue = values.overtime !== undefined && values.overtime !== null && values.overtime !== ''
      ? `${Number(values.overtime).toFixed(1)} hrs`
      : `${calcOt.toFixed(1)} hrs`;

    const targetEmpId = values.empId;
    const targetEmpObj = COMPANY_EMPLOYEES.find(e => e.id === targetEmpId);
    const targetEmpName = targetEmpObj ? targetEmpObj.name : values.name;
    const targetEmpEmail = targetEmpObj ? targetEmpObj.email : `${targetEmpName.toLowerCase()}@gmail.com`;

    const newRecord: AttendanceRecord = {
      key: `rec-${Date.now()}`,
      empId: targetEmpId,
      name: targetEmpName,
      email: targetEmpEmail,
      date: values.date ? values.date.format('YYYY-MM-DD') : todayDateStr,
      checkIn: values.checkIn || '09:00 AM',
      checkOut: values.checkOut || '06:00 PM',
      lunchBreakMins: lunchMins,
      teaBreakMins: teaMins,
      totalBreakMins,
      grossHours: `${grossNum.toFixed(1)} hrs`,
      netHours: `${netNum.toFixed(1)} hrs`,
      status: values.status || 'Present',
      overtime: otValue,
      source: 'HR Manual Entry',
      isPunchedIn: false,
    };

    setRecords((prev) => {
      const existingIdx = prev.findIndex(
        (r) => r.empId === targetEmpId && r.date === newRecord.date
      );
      if (existingIdx >= 0) {
        const copy = [...prev];
        copy[existingIdx] = newRecord;
        return copy;
      }
      return [newRecord, ...prev];
    });

    message.success(`HR Attendance logged for ${targetEmpName}! Net working time: ${netNum} hrs calculated (Lunch: ${lunchMins}m, Tea: ${teaMins}m).`);
    setIsHrManualModal(false);
    hrManualForm.resetFields();
  };

  // --------------------------------------------------------------------------
  // HR TASK ASSIGNMENT VIA GMAIL / EMAIL
  // (Instant dispatch: employee will see this task in their login immediately)
  // --------------------------------------------------------------------------
  const handleAssignTaskSubmit = (values: any) => {
    const targetEmail = values.empEmail.trim().toLowerCase();
    const matchedEmployee = COMPANY_EMPLOYEES.find(
      (e) => e.email.toLowerCase() === targetEmail || e.id.toLowerCase() === targetEmail
    );

    const empId = matchedEmployee ? matchedEmployee.id : 'EMP-001';
    const empName = matchedEmployee ? matchedEmployee.name : targetEmail.split('@')[0];

    const newTask: EmployeeTaskItem = {
      id: `TSK-${Date.now().toString().slice(-4)}`,
      title: values.title,
      description: values.description,
      empId,
      empName,
      empEmail: targetEmail,
      priority: values.priority || 'High',
      deadline: values.deadline ? values.deadline.format('YYYY-MM-DD') : dayjs().add(2, 'day').format('YYYY-MM-DD'),
      assignedBy: 'HR Management',
      assignedAt: dayjs().format('YYYY-MM-DD hh:mm A'),
      status: 'In Progress',
      progress: 0,
    };

    setTasks([newTask, ...tasks]);
    message.success(`Task assigned to ${empName} (${targetEmail})! It is now visible in their employee portal instantly.`);
    setIsAssignTaskModal(false);
    taskForm.resetFields();
  };

  // --------------------------------------------------------------------------
  // EMPLOYEE TASK PROGRESS & FILE ATTACHMENT UPDATE
  // --------------------------------------------------------------------------
  const [dummyUploadedFileName, setDummyUploadedFileName] = useState<string>('');

  const handleOpenTaskUpdate = (task: EmployeeTaskItem) => {
    setSelectedTaskToUpdate(task);
    setDummyUploadedFileName('');
    taskUpdateForm.setFieldsValue({
      progress: task.progress,
      status: task.status,
      employeeNotes: task.employeeNotes || '',
    });
    setIsUpdateTaskModal(true);
  };

  const handleSaveTaskProgress = (values: any) => {
    if (!selectedTaskToUpdate) return;

    const newAttachments = [...(selectedTaskToUpdate.attachments || [])];
    if (dummyUploadedFileName) {
      newAttachments.push({
        name: dummyUploadedFileName,
        size: '1.4 MB',
        uploadedAt: dayjs().format('DD-MM-YYYY hh:mm A'),
      });
    }

    const updatedProgress = Number(values.progress) || 0;
    const computedStatus =
      updatedProgress === 100
        ? 'Completed'
        : values.status || (updatedProgress > 0 ? 'In Progress' : 'In Progress');

    setTasks((prev) =>
      prev.map((t) =>
        t.id === selectedTaskToUpdate.id
          ? {
            ...t,
            progress: updatedProgress,
            status: computedStatus,
            employeeNotes: values.employeeNotes,
            attachments: newAttachments,
          }
          : t
      )
    );

    message.success(
      `Task ${selectedTaskToUpdate.id} updated! Progress: ${updatedProgress}% (${computedStatus}). Both Employee and HR portals updated.`
    );
    setIsUpdateTaskModal(false);
    setSelectedTaskToUpdate(null);
    setDummyUploadedFileName('');
  };

  // --------------------------------------------------------------------------
  // PROJECT QUERY / DOUBT BOX COMMUNICATION (HR <-> EMPLOYEE)
  // --------------------------------------------------------------------------
  const [chatInputText, setChatInputText] = useState('');

  const handleSendMessage = () => {
    if (!chatInputText.trim()) return;

    const activeTicket = queries.find((q) => q.id === selectedTicketId) || queries[0];
    if (!activeTicket) return;

    const newMsg: ProjectQueryMessage = {
      id: `msg-${Date.now()}`,
      senderRole: viewRole === 'hr' ? 'HR' : 'Employee',
      senderName: viewRole === 'hr' ? 'HR Manager' : currentEmpName,
      senderEmail: viewRole === 'hr' ? 'hr@abctraders.com' : currentEmpEmail,
      timestamp: dayjs().format('hh:mm A'),
      message: chatInputText.trim(),
    };

    setQueries((prev) =>
      prev.map((q) =>
        q.id === activeTicket.id
          ? {
            ...q,
            messages: [...q.messages, newMsg],
          }
          : q
      )
    );

    setChatInputText('');
    message.success('Message sent in project query thread!');
  };

  const handleCreateNewQuery = () => {
    if (!newQueryTopic.trim() || !newQueryMessage.trim()) {
      message.error('Please enter topic and doubt description');
      return;
    }

    const newTicket: ProjectQueryTicket = {
      id: `QRY-${Date.now().toString().slice(-3)}`,
      projectOrTopic: newQueryTopic.trim(),
      empId: currentEmpId,
      empName: currentEmpName,
      empEmail: currentEmpEmail,
      status: 'Open',
      createdAt: dayjs().format('YYYY-MM-DD hh:mm A'),
      messages: [
        {
          id: `msg-${Date.now()}`,
          senderRole: viewRole === 'hr' ? 'HR' : 'Employee',
          senderName: viewRole === 'hr' ? 'HR Manager' : currentEmpName,
          senderEmail: viewRole === 'hr' ? 'hr@abctraders.com' : currentEmpEmail,
          timestamp: dayjs().format('hh:mm A'),
          message: newQueryMessage.trim(),
        },
      ],
    };

    setQueries([newTicket, ...queries]);
    setSelectedTicketId(newTicket.id);
    setNewQueryTopic('');
    setNewQueryMessage('');
    setIsNewQueryModalOpen(false);
    message.success(`New project doubt thread ${newTicket.id} opened for communication!`);
  };

  // --------------------------------------------------------------------------
  // EMPLOYEE APPLY LEAVE
  // --------------------------------------------------------------------------
  const handleEmployeeApplyLeave = (values: any) => {
    const days = values.dates ? values.dates[1].diff(values.dates[0], 'day') + 1 : 1;
    const newLeave: EmployeeLeaveRequest = {
      id: `LV-${Date.now().toString().slice(-4)}`,
      empId: currentEmpId,
      empName: currentEmpName,
      empEmail: currentEmpEmail,
      leaveType: values.leaveType,
      startDate: values.dates ? values.dates[0].format('YYYY-MM-DD') : todayDateStr,
      endDate: values.dates ? values.dates[1].format('YYYY-MM-DD') : todayDateStr,
      days,
      reason: values.reason,
      status: 'Pending',
      appliedOn: todayDateStr,
    };

    setLeaves([newLeave, ...leaves]);
    message.success(`Leave request for ${days} day(s) submitted to HR Manager!`);
    setIsApplyLeaveModal(false);
    leaveForm.resetFields();
  };

  // --------------------------------------------------------------------------
  // FILTERED ATTENDANCE TABLE (HR VIEW)
  // --------------------------------------------------------------------------
  const baseRecords =
    activeTab === 'daily' && hrRegisterData.daily.length > 0
      ? hrRegisterData.daily.map((d: any) => {
        const fmtTime = (v?: string | null) => (v ? dayjs(v).format('hh:mm A') : '-');
        const fmtMins = (m: number) => `${Math.floor(m / 60)}h ${m % 60}m`;
        const lunchBreakMins = Number(d.lunchBreakMins ?? 0);
        const teaBreakMins = Number(d.teaBreakMins ?? 0);
        const breakMins = Number(d.totalBreakMins ?? (lunchBreakMins + teaBreakMins));
        const grossMins =
          d.checkIn && d.checkOut
            ? Math.max(0, Math.round((new Date(d.checkOut).getTime() - new Date(d.checkIn).getTime()) / 60000))
            : null;
        const netMins = grossMins !== null ? Math.max(0, grossMins - breakMins) : null;
        const otMins =
          d.otIn && d.otOut
            ? Math.max(0, Math.round((new Date(d.otOut).getTime() - new Date(d.otIn).getTime()) / 60000))
            : 0;
        const checkInFormatted = fmtTime(d.checkIn);
        const checkOutFormatted = fmtTime(d.checkOut);
        return {
          ...d,
          id: d.employeeId,
          key: d.key,
          empId: d.employeeCode,
          name: d.name,
          department: d.department,
          departmentId: d.departmentId,
          date: d.date || hrRegisterDate || '',
          rawCheckIn: d.checkIn,
          checkIn: checkInFormatted,
          checkOut: checkOutFormatted,
          punchIn: checkInFormatted,
          punchOut: checkOutFormatted,
          otIn: d.otIn ? dayjs(d.otIn).format('hh:mm A') : '—',
          otOut: d.otOut ? dayjs(d.otOut).format('hh:mm A') : '—',
          otCheckIn: d.otIn ? dayjs(d.otIn).format('hh:mm A') : '—',
          otCheckOut: d.otOut ? dayjs(d.otOut).format('hh:mm A') : '—',
          otStatus: d.otStatus || null,
          breakMins,
          lunchBreakMins,
          teaBreakMins,
          totalBreakMins: breakMins,
          grossHours: d.grossHours ?? (grossMins !== null ? fmtMins(grossMins) : '--'),
          netHours: d.netHours ?? (netMins !== null ? fmtMins(netMins) : '--'),
          overallHours: d.overallHours ?? ((netMins !== null || otMins > 0) ? fmtMins((netMins ?? 0) + otMins) : '--'),
          workingHours: d.overallHours ?? d.workingHours ?? ((netMins !== null || otMins > 0) ? fmtMins((netMins ?? 0) + otMins) : '--'),
          overtime: d.otHours ?? (otMins > 0 ? fmtMins(otMins) : '0h 0m'),
          source: d.source || '—',
          isLate: Boolean(d.isLate),
          status: d.status === 'Not Checked In' ? 'Not Marked' : d.status,
        };
      })
      : records;

  const filteredByControls = baseRecords.filter((r) => {
    if (hrRegisterDate && (r as any).date && String((r as any).date).slice(0, 10) !== hrRegisterDate) {
      return false;
    }
    if (hrRegisterSearch.trim()) {
      const q = hrRegisterSearch.trim().toLowerCase();
      const matchName = String((r as any).name || (r as any).empName || (r as any).employeeName || '').toLowerCase().includes(q);
      const matchId = String((r as any).empId || '').toLowerCase().includes(q);
      const matchDept = String((r as any).department || '').toLowerCase().includes(q);
      if (!matchName && !matchId && !matchDept) return false;
    }
    if (hrRegisterDept) {
      const deptName = hrDepartments.find((d) => d.id === hrRegisterDept)?.name;
      const rDeptId = (r as any).departmentId;
      const rDeptName = (r as any).department;
      if (rDeptId !== hrRegisterDept && (!deptName || rDeptName !== deptName)) return false;
    }
    if (activeTab === 'daily') return true;
    if (activeTab === 'late') {
      const dt = r.punchInTimestamp ? new Date(r.punchInTimestamp) : null;
      return r.status === 'Late' || (dt !== null && dt.getHours() * 60 + dt.getMinutes() > 9 * 60 + 15);
    }
    if (activeTab === 'absent') return r.status === 'Absent' && !getHolidayForDate(r.date);
    if (activeTab === 'onleave') return r.status === 'On Leave';
    if (activeTab === 'overtime') return r.overtime !== '0.0 hrs' && r.overtime !== '0 hrs';
    if (activeTab === 'requests') return r.status === 'On Leave' || (r as any).permissionStatus === 'Pending';
    return true;
  });

  const isPunchedInRow = (r: any) =>
    Boolean(r.rawCheckIn) || (Boolean(r.punchIn) && r.punchIn !== '-' && r.punchIn !== '--:--');
  const punchedInRows = filteredByControls.filter(isPunchedInRow);
  const notPunchedInRows = filteredByControls.filter((r) => !isPunchedInRow(r));
  const allRows = filteredByControls;

  const filtered =
    activeTab === 'daily'
      ? hrRegisterDate
        ? dailySubTab === 'punched_in'
          ? punchedInRows
          : dailySubTab === 'not_punched_in'
            ? notPunchedInRows
            : allRows
        : punchedInRows
      : filteredByControls;

  const columns: ColumnsType<AttendanceRecord> = [
    {
      title: 'Emp ID',
      dataIndex: 'empId',
      key: 'empId',
      width: 100,
      render: (t: string) => <Text strong style={{ color: '#6E56CF', fontFamily: 'monospace' }}>{t}</Text>,
    },
    {
      title: 'Employee Name & Gmail',
      dataIndex: 'name',
      key: 'name',
      width: 200,
      render: (name: string, r: AttendanceRecord) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <Avatar size={32} style={{ backgroundColor: '#EEF2FF', color: '#6E56CF', fontWeight: 700, fontSize: 13 }}>
            {name.charAt(0)}
          </Avatar>
          <div>
            <div style={{ fontWeight: 700, color: '#0F172A', fontSize: 13.5 }}>{name}</div>
            <div style={{ fontSize: 11, color: '#64748B', display: 'flex', alignItems: 'center', gap: 3 }}>
              <Mail size={11} color="#94A3B8" /> {r.email}
            </div>
            {r.isPunchedIn && (
              <div style={{ fontSize: 10.5, color: '#10B981', fontWeight: 700, marginTop: 1 }}>
                ● Active Punch Session
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      width: 110,
    },
    {
      title: 'Punch In',
      dataIndex: 'checkIn',
      key: 'checkIn',
      width: 105,
      render: (t) => (
        <span style={{ fontWeight: 600, color: t !== '--:--' ? '#0F172A' : '#94A3B8' }}>{t}</span>
      ),
    },
    {
      title: 'Punch Out',
      dataIndex: 'checkOut',
      key: 'checkOut',
      width: 105,
      render: (t) => (
        <span style={{ fontWeight: 600, color: t !== '--:--' ? '#0F172A' : '#94A3B8' }}>{t}</span>
      ),
    },
    {
      title: 'Lunch Break Time',
      key: 'lunchBreakMins',
      width: 135,
      render: (_, r) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Utensils size={13} color="#F59E0B" />
            <span style={{ fontWeight: 700, color: '#D97706' }}>{r.lunchBreakMins} mins</span>
          </div>
          {r.isOnLunch && (
            <span style={{ fontSize: 10, color: '#EF4444', fontWeight: 800 }}>Ï% Currently Eating</span>
          )}
        </div>
      ),
    },
    {
      title: 'Tea Break Time',
      key: 'teaBreakMins',
      width: 130,
      render: (_, r) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Coffee size={13} color="#6366F1" />
            <span style={{ fontWeight: 700, color: '#4F46E5' }}>{r.teaBreakMins} mins</span>
          </div>
          {r.isOnBreak && (
            <span style={{ fontSize: 10, color: '#6366F1', fontWeight: 800 }}>Ï% On Tea Break</span>
          )}
        </div>
      ),
    },
    {
      title: 'Total Breaks',
      key: 'totalBreakMins',
      width: 115,
      render: (_, r) => (
        <Tag color="orange" style={{ fontWeight: 800, borderRadius: 6 }}>
          {r.totalBreakMins} mins
        </Tag>
      ),
    },
    {
      title: 'Calculated Net Time',
      key: 'netHours',
      width: 140,
      render: (_, r) => (
        <div>
          <div style={{ fontWeight: 800, color: '#10B981', fontSize: 14 }}>{r.netHours}</div>
          <div style={{ fontSize: 10.5, color: '#94A3B8' }}>Gross: {r.grossHours}</div>
        </div>
      ),
    },
    {
      title: 'Permission (Max 4)',
      key: 'permission',
      width: 140,
      render: (_, r) => {
        const rowMonth = String(r.date || '').slice(0, 7);
        const empPerms = leaves.filter(
          (l) =>
            (l.empId === r.empId || (r.email && l.empEmail === r.email)) &&
            String(l.leaveType || '').startsWith('Permission') &&
            (l.status === 'Approved' || l.status === 'Pending') &&
            (!rowMonth || String(l.startDate || '').slice(0, 7) === rowMonth)
        );
        const approvedCount = empPerms.filter((l) => l.status === 'Approved').length;
        const latest = empPerms[0];
        return (
          <div>
            <Tag color={approvedCount >= 4 ? 'red' : 'purple'} style={{ fontWeight: 700, borderRadius: 8, margin: 0 }}>
              {approvedCount} / 4 Used
            </Tag>
            {latest && (
              <div style={{ fontSize: 10.5, color: '#64748B', marginTop: 2 }}>
                {latest.leaveType} ({latest.status})
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: 'OT Punch In',
      key: 'otCheckIn',
      width: 110,
      render: (_: any, r: any) => <span style={{ fontWeight: 600, color: '#2f5bea' }}>{r.otCheckIn || '—'}</span>,
    },
    {
      title: 'OT Punch Out',
      key: 'otCheckOut',
      width: 115,
      render: (_: any, r: any) => <span style={{ fontWeight: 600, color: '#dc2626' }}>{r.otCheckOut || '—'}</span>,
    },
    {
      title: 'OT Status',
      key: 'otStatus',
      width: 115,
      render: (_: any, r: any) =>
        r.otStatus ? (
          <Tag color={r.otStatus === 'Approved' ? 'green' : r.otStatus === 'Rejected' ? 'red' : 'orange'}>{r.otStatus}</Tag>
        ) : (
          <span>—</span>
        ),
    },
    {
      title: 'Overtime (OT)',
      dataIndex: 'overtime',
      key: 'overtime',
      width: 130,
      render: (ot: string) => {
        const otNum = parseFloat(ot) || 0;
        const hasOt = otNum > 0;
        return (
          <div>
            <Tag
              color={hasOt ? 'purple' : 'default'}
              style={{
                fontWeight: 800,
                fontSize: 12,
                borderRadius: 6,
                padding: '2px 8px',
                border: hasOt ? '1px solid #C4B5FD' : '1px solid #E2E8F0',
                backgroundColor: hasOt ? '#F5F3FF' : '#F8FAFC',
                color: hasOt ? '#6E56CF' : '#64748B',
              }}
            >
              {hasOt ? `+${ot}` : '0.0 hrs'}
            </Tag>
          </div>
        );
      },
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 155,
      render: (st: string, r: any) => {
        const hol = getHolidayForDate(r?.date);
        if (hol) {
          return r?.punchInTimestamp ? (
            <Tag color="purple" style={{ fontWeight: 700, borderRadius: 6 }}>
              Worked on Holiday ({hol.name})
            </Tag>
          ) : (
            <Tag color="cyan" style={{ fontWeight: 700, borderRadius: 6 }}>
              Company Holiday ({hol.name})
            </Tag>
          );
        }
        const color =
          st === 'Present'
            ? 'success'
            : st === 'Late'
              ? 'warning'
              : st === 'Absent'
                ? 'error'
                : 'purple';
        return <Tag color={color} style={{ fontWeight: 700, borderRadius: 6 }}>{st}</Tag>;
      },
    },
    {
      title: 'Capture Mode',
      dataIndex: 'source',
      key: 'source',
      width: 130,
      render: (s: string) => (
        <Tag color={s === 'HR Manual Entry' ? 'blue' : s === 'Web Portal' ? 'cyan' : 'default'}>
          {s}
        </Tag>
      ),
    },
  ];

  // Employee's own attendance table columns
  const employeeAttendanceColumns: ColumnsType<AttendanceRecord> = [
    {
      title: 'Employee ID',
      dataIndex: 'employeeCode',
      key: 'employeeCode',
      width: 120,
      render: (code: string) => (
        <span style={{ fontWeight: 700, color: '#1E3A8A' }}>{code || currentEmpId || '--'}</span>
      ),
    },
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      width: 130,
      render: (d: string) => {
        const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
        const formatted = m ? `${m[3]}-${m[2]}-${m[1]}` : (d || '-');
        return (
          <span style={{ fontWeight: 700, color: '#0F172A', whiteSpace: 'nowrap' }}>
            {formatted} {d === todayDateStr && <Tag color="blue" style={{ marginLeft: 4, fontSize: 10 }}>Today</Tag>}
          </span>
        );
      },
    },
    {
      title: 'Punch In',
      dataIndex: 'checkIn',
      key: 'checkIn',
      width: 110,
      render: (t) => (
        <span style={{ fontWeight: 700, color: t !== '--:--' ? '#10B981' : '#94A3B8' }}>{t}</span>
      ),
    },
    {
      title: 'Punch Out',
      dataIndex: 'checkOut',
      key: 'checkOut',
      width: 110,
      render: (t) => (
        <span style={{ fontWeight: 700, color: t !== '--:--' ? '#EF4444' : '#94A3B8' }}>{t}</span>
      ),
    },
    {
      title: 'Lunch Break',
      dataIndex: 'lunchBreakMins',
      key: 'lunchBreakMins',
      width: 120,
      render: (m: number) => (
        <span style={{ color: '#D97706', fontWeight: 600 }}>{m} mins</span>
      ),
    },
    {
      title: 'Tea Break',
      dataIndex: 'teaBreakMins',
      key: 'teaBreakMins',
      width: 110,
      render: (m: number) => (
        <span style={{ color: '#4F46E5', fontWeight: 600 }}>{m} mins</span>
      ),
    },
    {
      title: 'Total Break',
      dataIndex: 'totalBreakMins',
      key: 'totalBreakMins',
      width: 110,
      render: (m: number) => (
        <Tag color="orange" style={{ fontWeight: 700 }}>{m} mins</Tag>
      ),
    },
    {
      title: 'Gross Hours',
      dataIndex: 'grossHours',
      key: 'grossHours',
      width: 115,
      render: (gh: string) => (
        <span style={{ fontWeight: 700, color: '#475569' }}>{gh || '--'}</span>
      ),
    },
    {
      title: 'Net Work Hours',
      dataIndex: 'netHours',
      key: 'netHours',
      width: 130,
      render: (h: string) => (
        <span style={{ fontWeight: 800, color: '#10B981', fontSize: 13 }}>{h}</span>
      ),
    },
    {
      title: 'Permission (Max 4)',
      key: 'permission',
      width: 140,
      render: (_, r) => {
        const rowMonth = String(r.date || '').slice(0, 7);
        const empPerms = leaves.filter(
          (l) =>
            (l.empId === r.empId || (r.email && l.empEmail === r.email)) &&
            String(l.leaveType || '').startsWith('Permission') &&
            (l.status === 'Approved' || l.status === 'Pending') &&
            (!rowMonth || String(l.startDate || '').slice(0, 7) === rowMonth)
        );
        const approvedCount = empPerms.filter((l) => l.status === 'Approved').length;
        const latest = empPerms[0];
        return (
          <div>
            <Tag color={approvedCount >= 4 ? 'red' : 'purple'} style={{ fontWeight: 700, borderRadius: 8, margin: 0 }}>
              {approvedCount} / 4 Used
            </Tag>
            {latest && (
              <div style={{ fontSize: 10.5, color: '#64748B', marginTop: 2 }}>
                {latest.leaveType} ({latest.status})
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: 'OT Punch In',
      key: 'otCheckIn',
      width: 110,
      render: (_: any, r: any) => <span style={{ fontWeight: 600, color: '#2f5bea' }}>{r.otCheckIn || '—'}</span>,
    },
    {
      title: 'OT Punch Out',
      key: 'otCheckOut',
      width: 115,
      render: (_: any, r: any) => <span style={{ fontWeight: 600, color: '#dc2626' }}>{r.otCheckOut || '—'}</span>,
    },
    {
      title: 'Overtime (OT)',
      dataIndex: 'overtime',
      key: 'overtime',
      width: 165,
      render: (ot: string, r: any) => {
        const otNum = parseFloat(ot) || 0;
        const hasOt = otNum > 0;
        return (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'nowrap' }}>
            <Tag
              color={hasOt ? 'purple' : 'default'}
              style={{
                margin: 0,
                fontWeight: 800,
                fontSize: 11.5,
                borderRadius: 6,
                backgroundColor: hasOt ? '#F5F3FF' : '#F8FAFC',
                borderColor: hasOt ? '#C4B5FD' : '#E2E8F0',
                color: hasOt ? '#6E56CF' : '#64748B',
              }}
            >
              {hasOt ? `+${ot}` : '0.0 hrs'}
            </Tag>
            {r.otStatus && (
              <Tag
                color={r.otStatus === 'Approved' ? 'green' : r.otStatus === 'Rejected' ? 'red' : 'orange'}
                style={{ margin: 0, fontSize: 10.5, fontWeight: 700, borderRadius: 6 }}
              >
                {r.otStatus}
              </Tag>
            )}
          </div>
        );
      },
    },
    {
      title: 'Overall Hours (Net + OT)',
      key: 'overallHours',
      width: 165,
      render: (_: any, r: AttendanceRecord) => {
        const toHours = (val?: string) => {
          if (!val) return 0;
          const hm = val.match(/(\d+)h\s*(\d+)m/i);
          if (hm) return Number(hm[1]) + Number(hm[2]) / 60;
          return parseFloat(val) || 0;
        };
        const total = toHours(r.netHours) + toHours(r.overtime);
        const hrs = Math.floor(total);
        const mins = Math.round((total - hrs) * 60);
        return <Tag color="blue" style={{ fontWeight: 800, whiteSpace: 'nowrap' }}>{`${hrs}h ${mins}m`}</Tag>;
      },
    },
    {
      title: 'Mode',
      dataIndex: 'source',
      key: 'source',
      width: 110,
      render: (s: string) => (
        <Tag color={s === 'Biometric' ? 'cyan' : s === 'Web Portal' ? 'blue' : 'gold'} style={{ fontWeight: 600 }}>
          {s}
        </Tag>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (st: string) => {
        const color =
          st === 'Present'
            ? 'success'
            : st === 'Late'
              ? 'warning'
              : st === 'Absent'
                ? 'error'
                : 'purple';
        return <Tag color={color} style={{ fontWeight: 700 }}>{st}</Tag>;
      },
    },
    {
      title: 'Queries / Reason',
      key: 'queriesReason',
      render: (_: any, r: AttendanceRecord) => {
        const mp = missingPunchRequests.find(
          (m: any) =>
            m.attendanceId === r.key ||
            (m.attendanceDate === r.date && (m.empId === r.empId || m.empEmail === r.email)),
        );
        if (mp) {
          const color =
            mp.status === 'Approved' ? 'green' : mp.status === 'Rejected' ? 'red' : 'gold';
          return (
            <Space size={6}>
              <Tag color={color} style={{ margin: 0, fontWeight: 600 }}>
                {mp.status === 'Pending HR Review' ? 'Pending' : mp.status}
              </Tag>
              <Button
                type="text"
                size="small"
                icon={<Eye size={15} color="#2563EB" />}
                onClick={() => {
                  setSelectedMissingRequest(mp);
                  setHrReviewPunchOutTime(mp.scheduledPunchOut || '06:30 PM');
                  setHrReviewRemarks(mp.hrRemarks || '');
                  setIsHrMissingReviewModalOpen(true);
                }}
              />
            </Space>
          );
        }
        return r.status === 'On Leave' || (r as any).permissionStatus === 'Pending' ? (
          <Text style={{ fontSize: 12.5, color: '#334155' }}>
            {(r as any).permissionReason || (r as any).leaveReason || (r as any).remarks || 'Leave / Permission Request'}
          </Text>
        ) : (
          <Text type="secondary">—</Text>
        );
      },
    },
    {
      title: 'Permission Queries',
      key: 'permissionQueries',
      render: (_: any, r: AttendanceRecord) => {
        const perm = leaves.find(
          (l: any) =>
            (l.isPermissionApi || String(l.leaveType || '').startsWith('Permission')) &&
            String(l.startDate || '').slice(0, 10) === String(r.date || '').slice(0, 10) &&
            (l.empId === r.empId || (r.email && l.empEmail === r.email)),
        );
        if (!perm) return <Text type="secondary">—</Text>;
        const color =
          perm.status === 'Approved' ? 'green' : perm.status === 'Rejected' ? 'red' : 'gold';
        return (
          <Space size={6}>
            <Tag color={color} style={{ margin: 0, fontWeight: 600 }}>
              {perm.status}
            </Tag>
            <Button
              type="text"
              size="small"
              icon={<Eye size={15} color="#2563EB" />}
              onClick={() => {
                setSelectedPermModal(perm);
                setPermRejectReason('');
              }}
            />
          </Space>
        );
      },
    },
  ];

  return (
    <div style={{ padding: '4px 0 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* 1. TOP HEADER ROW WITH VIEW SWITCHER */}
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: 14,
          border: '1px solid #E2E8F0',
          padding: '16px 22px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.02)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: '#EEF2FF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#6E56CF',
            }}
          >
            <Clock size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em' }}>
                Attendance & Time Management
              </h1>
              <Tag color={viewRole === 'hr' ? 'purple' : 'blue'} style={{ fontWeight: 800, borderRadius: 10 }}>
                {viewRole === 'hr' ? 'HR Administrator Master View' : 'Employee Self-Service View'}
              </Tag>
            </div>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#64748B' }}>
              Real-time synchronized punch logs, lunch/tea break timer deductions, and instant task assignment via Gmail
            </p>
          </div>
        </div>

        {/* Right Controls: Role Switcher & Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* Quick View Toggle (HR Master View only) */}
          {viewRole === 'hr' && (
            <div
              style={{
                background: '#F1F5F9',
                padding: '3px 4px',
                borderRadius: 10,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Button
                type="primary"
                size="small"
                onClick={() => setViewRole('hr')}
                style={{
                  borderRadius: 7,
                  fontWeight: 700,
                  fontSize: 12,
                  backgroundColor: '#6E56CF',
                  borderColor: '#6E56CF',
                }}
              >
                HR Master View
              </Button>
            </div>
          )}

          {isHrOrAdmin && (
            <div style={{ margin: '10px 0 6px' }}>
              <div
                style={{
                  display: 'inline-flex',
                  background: '#F1F5F9',
                  padding: 4,
                  borderRadius: 12,
                  border: '1px solid #E2E8F0',
                  gap: 4,
                }}
              >
                {[
                  { key: 'my-attendance', label: 'My Attendance (HR Punch-In / Out)' },
                  { key: 'employee-attendance', label: 'Employee Attendance (Monitor)' },
                ].map((tab) => {
                  const active = hrMainTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        const next = tab.key as 'my-attendance' | 'employee-attendance';
                        setHrMainTab(next);
                        setViewRole(next === 'my-attendance' ? 'employee' : 'hr');
                      }}
                      style={{
                        border: 'none',
                        cursor: 'pointer',
                        padding: '8px 16px',
                        borderRadius: 9,
                        fontSize: 13,
                        fontWeight: active ? 700 : 600,
                        color: active ? '#1D4ED8' : '#475569',
                        background: active ? '#FFFFFF' : 'transparent',
                        boxShadow: active ? '0 2px 6px rgba(15, 23, 42, 0.08)' : 'none',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {viewRole === 'hr' ? (
            <Space wrap size={[8, 8]}>
              <AttendanceAlertsBell />
              <Button
                icon={<Download size={15} />}
                loading={exportingExcel}
                onClick={() => {
                  const safeCell = (v: any) => {
                    const s = String(v ?? '');
                    return /^[=+\-@]/.test(s) ? `'${s}` : s;
                  };
                  const rows = filtered.map((r: any, idx: number) => ({
                    key: r.key || r.id || idx,
                    'EMP ID': safeCell(r.empId || r.employeeCode || ''),
                    Name: safeCell(r.name || ''),
                    Email: safeCell(r.email || ''),
                    Department: safeCell(r.department || '--'),
                    Date: safeCell((() => {
                      const m = String(r.date || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
                      return m ? `${m[3]}-${m[2]}-${m[1]}` : (r.date || '-');
                    })()),
                    'Punch In': safeCell(r.punchIn && r.punchIn !== '-' ? r.punchIn : '—'),
                    'Punch Out': safeCell(r.punchOut && r.punchOut !== '-' ? r.punchOut : '—'),
                    'Working Hours': safeCell(r.workingHours && r.workingHours !== '-' ? r.workingHours : '—'),
                    'OT Punch In': safeCell(r.otCheckIn || r.otIn || '—'),
                    'OT Punch Out': safeCell(r.otCheckOut || r.otOut || '—'),
                    Overtime: safeCell(r.overtime || '0 hrs'),
                    'OT Status': safeCell(r.otStatus || '—'),
                    'Capture Mode': safeCell(r.source || '—'),
                    Status: safeCell(r.status || 'Not Marked'),
                  }));
                  setExportPreviewRows(rows);
                  setExportPreviewOpen(true);
                }}
                style={{ borderRadius: 8 }}
              >
                Export
              </Button>
            </Space>
          ) : (
            <Space>
              <Button
                icon={<Clock size={14} />}
                onClick={() => setIsPermissionModalOpen(true)}
                style={{
                  borderColor: '#6E56CF',
                  color: '#6E56CF',
                  fontWeight: 700,
                  fontSize: 12.5,
                  borderRadius: 8,
                }}
              >
                Request Permission
              </Button>
              <Button
                type="primary"
                icon={<Clock size={14} />}
                disabled={!myAttendance.checkOut || myAttendance.checkOut === '--:--' || Boolean((myAttendance as any).otCheckIn)}
                onClick={handleOtPunchIn}
                style={{
                  borderRadius: 8,
                  fontWeight: 700,
                  fontSize: 12.5,
                  color: '#FFFFFF',
                  opacity: (!myAttendance.checkOut || myAttendance.checkOut === '--:--' || Boolean((myAttendance as any).otCheckIn)) ? 0.55 : 1,
                  background: 'linear-gradient(135deg, #2f5bea 0%, #1d4ed8 100%)',
                  border: 'none',
                  boxShadow: '0 4px 12px rgba(47, 91, 234, 0.25)',
                }}
              >
                OT Punch In
              </Button>
              <Button
                danger
                type="primary"
                icon={<Clock size={14} />}
                disabled={!(myAttendance as any).otCheckIn || Boolean((myAttendance as any).otCheckOut) || quickSubmitting}
                onClick={handleOtPunchOut}
                style={{
                  borderRadius: 8,
                  fontWeight: 700,
                  fontSize: 12.5,
                  color: '#FFFFFF',
                  opacity: (!(myAttendance as any).otCheckIn || Boolean((myAttendance as any).otCheckOut) || quickSubmitting) ? 0.55 : 1,
                  background: 'linear-gradient(135deg, #dc2626 0%, #ef4444 100%)',
                  border: 'none',
                  boxShadow: '0 4px 12px rgba(220, 38, 38, 0.22)',
                }}
              >
                OT Punch Out
              </Button>
              {/* Apply Leave Request moved to My Leave Management */}
            </Space>
          )}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* SECTION A: HR ADMINISTRATOR MASTER VIEW                              */}
      {/* ==================================================================== */}
      {viewRole === 'hr' && (
        <>
          {/* KPI STAT CARDS */}
          <Row gutter={[16, 16]} align="stretch">
            <Col xs={12} sm={4} lg={4} style={{ display: 'flex' }}>
              <Card
                variant="borderless"
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 16,
                  background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
                  border: '1px solid #A7F3D0',
                  boxShadow: '0 4px 16px rgba(16, 185, 129, 0.12)',
                }}
                styles={{ body: { background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)', borderRadius: 16, height: '100%' } }}
              >
                <Statistic
                  title={<span style={{ fontSize: 11.5, fontWeight: 700, color: '#065F46' }}>PRESENT</span>}
                  value={records.filter((r) => r.status === 'Present').length}
                  prefix={<CheckCircle size={15} color="#10B981" />}
                  styles={{ content: { color: '#047857', fontWeight: 800, fontSize: 24 } }}
                />
                <div style={{ fontSize: 11, color: '#047857', opacity: 0.8, marginTop: 4 }}>
                  Punched In / Marked
                </div>
              </Card>
            </Col>
            <Col xs={12} sm={5} lg={5} style={{ display: 'flex' }}>
              <Card
                variant="borderless"
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 16,
                  background: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)',
                  border: '1px solid #DDD6FE',
                  boxShadow: '0 4px 16px rgba(124, 58, 237, 0.12)',
                }}
                styles={{ body: { background: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)', borderRadius: 16, height: '100%' } }}
              >
                <Statistic
                  title={<span style={{ fontSize: 11.5, fontWeight: 700, color: '#5B21B6' }}>OVERTIME TRACKED</span>}
                  value={records.filter((r) => parseFloat(r.overtime) > 0).length}
                  suffix={
                    <span style={{ fontSize: 13, color: '#7C3AED', fontWeight: 700 }}>
                      ({records.reduce((acc, r) => acc + (parseFloat(r.overtime) || 0), 0).toFixed(1)}h total)
                    </span>
                  }
                  prefix={<Timer size={15} color="#7C3AED" />}
                  styles={{ content: { color: '#6D28D9', fontWeight: 800, fontSize: 24 } }}
                />
                <div style={{ fontSize: 11, color: '#5B21B6', opacity: 0.8, marginTop: 4 }}>
                  Staff working overtime
                </div>
              </Card>
            </Col>
            <Col xs={12} sm={5} lg={5} style={{ display: 'flex' }}>
              <Card
                variant="borderless"
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 16,
                  background: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
                  border: '1px solid #FDE68A',
                  boxShadow: '0 4px 16px rgba(245, 158, 11, 0.12)',
                }}
                styles={{ body: { background: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)', borderRadius: 16, height: '100%' } }}
              >
                <Statistic
                  title={<span style={{ fontSize: 11.5, fontWeight: 700, color: '#92400E' }}>ON BREAK / LUNCH</span>}
                  value={records.filter((r) => r.isOnLunch || r.isOnBreak).length}
                  prefix={<Utensils size={15} color="#D97706" />}
                  styles={{ content: { color: '#B45309', fontWeight: 800, fontSize: 24 } }}
                />
                <div style={{ fontSize: 11, color: '#92400E', opacity: 0.8, marginTop: 4 }}>
                  Currently away on pause
                </div>
              </Card>
            </Col>
            <Col xs={12} sm={5} lg={5} style={{ display: 'flex' }}>
              <Card
                variant="borderless"
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 16,
                  background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
                  border: '1px solid #BFDBFE',
                  boxShadow: '0 4px 16px rgba(59, 130, 246, 0.12)',
                }}
                styles={{ body: { background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)', borderRadius: 16, height: '100%' } }}
              >
                <Statistic
                  title={<span style={{ fontSize: 11.5, fontWeight: 700, color: '#1E40AF' }}>ACTIVE TASKS</span>}
                  value={tasks.filter((t) => t.status === 'In Progress').length}
                  prefix={<CheckSquare size={15} color="#3B82F6" />}
                  styles={{ content: { color: '#1D4ED8', fontWeight: 800, fontSize: 24 } }}
                />
                <div style={{ fontSize: 11, color: '#1E40AF', opacity: 0.8, marginTop: 4 }}>
                  Assigned via Gmails
                </div>
              </Card>
            </Col>
            <Col xs={12} sm={5} lg={5} style={{ display: 'flex' }}>
              <Card
                variant="borderless"
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 16,
                  background: 'linear-gradient(135deg, #FEF2F2 0%, #FEE2E2 100%)',
                  border: '1px solid #FECACA',
                  boxShadow: '0 4px 16px rgba(239, 68, 68, 0.12)',
                }}
                styles={{ body: { background: 'linear-gradient(135deg, #FEF2F2 0%, #FEE2E2 100%)', borderRadius: 16, height: '100%' } }}
              >
                <Statistic
                  title={<span style={{ fontSize: 11.5, fontWeight: 700, color: '#991B1B' }}>LEAVE APPLICATIONS</span>}
                  value={leaves.filter((l) => l.status === 'Pending').length}
                  prefix={<Calendar size={15} color="#EF4444" />}
                  styles={{ content: { color: '#DC2626', fontWeight: 800, fontSize: 24 } }}
                />
                <div style={{ fontSize: 11, color: '#991B1B', opacity: 0.8, marginTop: 4 }}>
                  Awaiting HR Approval
                </div>
              </Card>
            </Col>
          </Row>

          {/* MAIN HR REGISTER TABLE CARD */}
          <Card variant="borderless" style={{ borderRadius: 14, boxShadow: '0 1px 4px rgba(0,0,0,0.03)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 12, width: '100%', minWidth: 0 }}>
              <div style={{ flex: 1, minWidth: 0, width: '100%', overflow: 'hidden' }}>
                <Tabs
                  activeKey={activeTab}
                  onChange={setActiveTab}
                  tabBarStyle={{ marginBottom: 0 }}
                  tabBarGutter={20}
                  items={[
                    { key: 'daily', label: 'Daily Master Register (HR View)' },
                    { key: 'late', label: 'Late Arrivals' },
                    { key: 'absent', label: 'Absentees' },
                    { key: 'overtime', label: 'Overtime Tracking' },
                    { key: 'requests', label: 'Leave & Permission Approvals (HR)' },
                    {
                      key: 'missing-punch',
                      label: (
                        <span>
                          Missing Punch Requests{' '}
                          <Badge
                            count={missingPunchRequests.filter((m) => m.status === 'Pending HR Review').length}
                            style={{ backgroundColor: '#EF4444', marginLeft: 4 }}
                          />
                        </span>
                      ),
                    },
                  ]}
                  style={{ marginBottom: 0, width: '100%' }}
                />
              </div>
            </div>

            {['daily', 'late', 'absent'].includes(activeTab) && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, padding: '10px 12px', background: '#F8FAFC', borderRadius: 10, border: '1px solid #E2E8F0' }}>
                  <Space wrap size={10}>
                    <Input
                      type="date"
                      value={hrRegisterDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        setHrRegisterDate(val || (hrRegisterSearch.trim() ? '' : dayjs().format('YYYY-MM-DD')));
                      }}
                      style={{ width: 155, borderRadius: 8 }}
                    />
                    {!hrRegisterDate && (
                      <Tag color="blue" style={{ margin: 0, borderRadius: 999 }}>Showing all dates</Tag>
                    )}
                    <Input
                      placeholder="Search name or EMP ID..."
                      value={hrRegisterSearch}
                      onChange={(e) => {
                        const val = e.target.value;
                        const hadSearch = Boolean(hrRegisterSearch.trim());
                        const hasSearch = Boolean(val.trim());
                        setHrRegisterSearch(val);
                        if (!hadSearch && hasSearch) {
                          setHrRegisterDate('');
                        } else if (hadSearch && !hasSearch) {
                          setHrRegisterDate((prev) => prev || dayjs().format('YYYY-MM-DD'));
                        }
                      }}
                      allowClear
                      style={{ width: 220, borderRadius: 8 }}
                    />
                    <Select
                      showSearch
                      optionFilterProp="label"
                      allowClear
                      placeholder="All Departments"
                      value={hrRegisterDept ?? ''}
                      onChange={(v) => setHrRegisterDept(v || undefined)}
                      popupMatchSelectWidth={false}
                      style={{ width: 220 }}
                      options={[
                        { value: '', label: 'All Departments' },
                        ...hrDepartments.map((d) => ({ value: d.id, label: d.name })),
                      ]}
                    />
                  </Space>
                  <Space size={10}>
                    <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>
                      {activeTab === 'daily'
                        ? `${hrRegisterData.daily.length} records`
                        : activeTab === 'late'
                          ? `${hrRegisterData.lateArrivals.length} late arrivals`
                          : `${hrRegisterData.absentees.length} absentees`}
                    </Text>
                    <Modal
                      title="Export Attendance Preview"
                      open={exportPreviewOpen}
                      onCancel={() => setExportPreviewOpen(false)}
                      width={920}
                      footer={[
                        <Button key="cancel" onClick={() => setExportPreviewOpen(false)}>
                          Cancel
                        </Button>,
                        <Button
                          key="download"
                          type="primary"
                          disabled={exportPreviewRows.length === 0}
                          loading={exportingExcel}
                          onClick={() => {
                            setExportingExcel(true);
                            try {
                              const exportData = exportPreviewRows.map(({ key, ...rest }) => rest);
                              const ws = XLSX.utils.json_to_sheet(exportData);
                              const wb = XLSX.utils.book_new();
                              XLSX.utils.book_append_sheet(wb, ws, 'Attendance');
                              const fileName = hrRegisterDate
                                ? `attendance_${dailySubTab}_${hrRegisterDate}.xlsx`
                                : 'attendance_all-dates.xlsx';
                              XLSX.writeFile(wb, fileName);
                              message.success(`Exported ${exportData.length} record(s)`);
                              setExportPreviewOpen(false);
                            } finally {
                              setExportingExcel(false);
                            }
                          }}
                        >
                          Download Excel
                        </Button>,
                      ]}
                    >
                      <div style={{ marginBottom: 12, fontSize: 12.5, color: '#475569', display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                        <span><strong>Date:</strong> {hrRegisterDate || 'All dates'}</span>
                        <span><strong>Search:</strong> {hrRegisterSearch.trim() || 'None'}</span>
                        <span><strong>Department:</strong> {hrRegisterDept ? (hrDepartments.find((d) => d.id === hrRegisterDept)?.name || hrRegisterDept) : 'All Departments'}</span>
                        <span><strong>Rows:</strong> {exportPreviewRows.length}</span>
                        <span><strong>File:</strong> {hrRegisterDate ? `attendance_${dailySubTab}_${hrRegisterDate}.xlsx` : 'attendance_all-dates.xlsx'}</span>
                      </div>
                      <Table
                        size="small"
                        rowKey="key"
                        dataSource={exportPreviewRows}
                        pagination={{ pageSize: 10 }}
                        scroll={{ x: 'max-content' }}
                        locale={{ emptyText: 'No attendance data to export' }}
                        columns={[
                          { title: 'EMP ID', dataIndex: 'EMP ID', key: 'empId' },
                          { title: 'Name', dataIndex: 'Name', key: 'name' },
                          { title: 'Email', dataIndex: 'Email', key: 'email' },
                          { title: 'Department', dataIndex: 'Department', key: 'dept' },
                          { title: 'Date', dataIndex: 'Date', key: 'date' },
                          { title: 'Punch In', dataIndex: 'Punch In', key: 'in' },
                          { title: 'Punch Out', dataIndex: 'Punch Out', key: 'out' },
                          { title: 'Working Hours', dataIndex: 'Working Hours', key: 'hrs' },
                          { title: 'Overtime', dataIndex: 'Overtime', key: 'ot' },
                          { title: 'Status', dataIndex: 'Status', key: 'status' },
                        ]}
                      />
                    </Modal>
                  </Space>
                </div>

              </div>
            )}

            {activeTab === 'requests' ? (
              <Table
                rowKey="id"
                dataSource={leaves.filter((l: any) => l.isPermissionApi)}
                pagination={{ pageSize: 10 }}
                columns={[
                  { title: 'Emp ID', dataIndex: 'empId', key: 'empId' },
                  { title: 'Name', dataIndex: 'empName', key: 'empName' },
                  { title: 'Department', dataIndex: 'department', key: 'department', render: (v: string) => v || '—' },
                  { title: 'Role', dataIndex: 'role', key: 'role', render: (v: string) => v || '—' },
                  { title: 'Date', dataIndex: 'startDate', key: 'startDate' },
                  {
                    title: 'Time (from - to)',
                    key: 'timeRange',
                    render: (_: any, r: any) => `${r.fromTime || '--'} - ${r.toTime || '--'}`,
                  },
                  {
                    title: 'Permission Query',
                    key: 'permQuery',
                    align: 'center' as const,
                    render: (_: any, r: any) => (
                      <Button
                        type="text"
                        icon={<Eye size={16} color="#2563EB" />}
                        onClick={() => {
                          setSelectedPermModal(r);
                          setPermRejectReason('');
                        }}
                      />
                    ),
                  },
                  {
                    title: 'Status',
                    dataIndex: 'status',
                    key: 'status',
                    render: (st: string) => (
                      <Tag
                        color={st === 'Approved' ? 'green' : st === 'Rejected' ? 'red' : 'gold'}
                        style={{ fontWeight: 700 }}
                      >
                        {st}
                      </Tag>
                    ),
                  },
                ]}
              />
            ) : activeTab === 'missing-punch' ? (
              /* HR MISSING PUNCH REQUESTS & CORRECTION APPROVAL DESK */
              <div style={{ padding: '6px 0' }}>
                <div
                  style={{
                    marginBottom: 16,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12,
                    padding: '14px 18px',
                    borderRadius: 14,
                    background: 'linear-gradient(135deg, #FFF1F2 0%, #FFF5F5 100%)',
                    border: '1px solid #FECDD3',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 10,
                        background: '#FFE4E6',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <AlertTriangle size={18} color="#E11D48" />
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>
                        Missing Punch Approvals & Attendance Regularization
                      </h3>
                      <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#475569' }}>
                        Employees past scheduled shift end (06:30 PM / 07:00 PM grace) submit reason explanations here for HR audit and payroll hours confirmation.
                      </p>
                    </div>
                  </div>
                  <Tag color="red" style={{ fontWeight: 800, padding: '5px 14px', borderRadius: 20, margin: 0 }}>
                    {missingPunchRequests.filter(m => m.status === 'Pending HR Review').length} Pending HR Review
                  </Tag>
                </div>

                <Table
                  className="deep-purple-table"
                  dataSource={missingPunchRequests}
                  rowKey="id"
                  pagination={{ pageSize: 8 }}
                  scroll={{ x: 'max-content' }}
                  columns={[
                    {
                      title: 'Request ID',
                      dataIndex: 'id',
                      key: 'id',
                      width: 130,
                      render: (id) => <span style={{ fontWeight: 800, color: '#6E56CF', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>{id}</span>,
                    },
                    {
                      title: 'Employee Details',
                      key: 'emp',
                      render: (_, r) => (
                        <div>
                          <div style={{ fontWeight: 700, color: '#0F172A' }}>{r.empName}</div>
                          <div style={{ fontSize: 11, color: '#64748B' }}>{r.empId} &bull; {r.department}</div>
                        </div>
                      ),
                    },
                    {
                      title: 'Shift Timings',
                      key: 'shift',
                      width: 145,
                      render: (_, r) => (
                        <div style={{ whiteSpace: 'nowrap' }}>
                          <div style={{ fontSize: 12 }}>In: <strong style={{ color: '#059669' }}>{r.actualPunchIn}</strong></div>
                          <div style={{ fontSize: 12 }}>Shift End: <strong style={{ color: '#DC2626' }}>{r.scheduledPunchOut}</strong></div>
                        </div>
                      ),
                    },
                    {
                      title: 'Reason Category',
                      dataIndex: 'reasonCategory',
                      key: 'reasonCategory',
                      render: (cat) => (
                        <Tag color={cat === 'Working Overtime' ? 'purple' : cat === 'Emergency Work' ? 'volcano' : 'blue'} style={{ fontWeight: 700 }}>
                          {cat}
                        </Tag>
                      ),
                    },
                    {
                      title: 'Employee Explanation',
                      dataIndex: 'explanation',
                      key: 'explanation',
                      render: (exp) => (
                        <div style={{ maxWidth: 260, fontSize: 12, color: '#334155' }}>
                          "{exp}"
                        </div>
                      ),
                    },
                    {
                      title: 'Submitted At',
                      key: 'submitted',
                      render: (_, r) => (
                        <span style={{ fontSize: 11.5, color: '#64748B' }}>
                          {r.attendanceDate} {r.submittedAt}
                        </span>
                      ),
                    },
                    {
                      title: 'Status',
                      dataIndex: 'status',
                      key: 'status',
                      render: (st) => (
                        <Tag
                          color={st === 'Approved' ? 'green' : st === 'Rejected' ? 'red' : 'gold'}
                          style={{ fontWeight: 800 }}
                        >
                          {st}
                        </Tag>
                      ),
                    },
                    {
                      title: 'Actions',
                      key: 'actions',
                      align: 'center' as const,
                      render: (_, r) => (
                        <Dropdown
                          trigger={['click']}
                          menu={{
                            items: [
                              {
                                key: 'approve',
                                label: 'Approve',
                                disabled: !r.explanation || r.status !== 'Pending HR Review',
                                onClick: async () => {
                                  await handleHrApproveMissingPunch(r, r.scheduledPunchOut || '06:30 PM', '');
                                },
                              },
                              {
                                key: 'reject',
                                label: 'Reject',
                                danger: true,
                                onClick: async () => {
                                  const reason = window.prompt('Enter rejection reason:');
                                  if (!reason?.trim()) {
                                    message.warning('Rejection reason is required');
                                    return;
                                  }
                                  await handleHrRejectMissingPunch(r, reason.trim());
                                },
                              },
                              {
                                key: 'remind',
                                label: 'Remind',
                                onClick: async () => {
                                  try {
                                    await apiClient.post(`/attendance/missing-punch/${r.id}/remind`);
                                    message.success(`Reminder sent to ${r.empName}`);
                                  } catch (err: any) {
                                    message.error(err?.response?.data?.message || 'Failed to send reminder');
                                  }
                                },
                              },
                              {
                                key: 'review',
                                label: r.status === 'Pending HR Review' ? 'Review & Approve' : 'View Audit',
                                disabled: r.status === 'Pending HR Review' && !r.explanation,
                                onClick: () => {
                                  setSelectedMissingRequest(r);
                                  setHrReviewPunchOutTime(r.actualPunchOut || r.scheduledPunchOut || '06:30 PM');
                                  setHrReviewRemarks(r.hrRemarks || '');
                                  setIsHrMissingReviewModalOpen(true);
                                },
                              },
                            ],
                          }}
                        >
                          <Button type="text" size="small" icon={<MoreVertical size={16} />} />
                        </Dropdown>
                      ),
                    },
                  ]}
                />
              </div>
            ) : (
              <>
                {activeTab === 'daily' && hrRegisterDate && (
                  <Tabs
                    activeKey={dailySubTab}
                    onChange={(k) => {
                      setDailySubTab(k as 'all' | 'punched_in' | 'not_punched_in');
                      setHrTablePage(1);
                    }}
                    size="small"
                    style={{ marginBottom: 8 }}
                    items={[
                      { key: 'all', label: `All (${allRows.length})` },
                      { key: 'punched_in', label: `Punched In (${punchedInRows.length})` },
                      { key: 'not_punched_in', label: `Not Punched In (${notPunchedInRows.length})` },
                    ]}
                  />
                )}
                <Table
                  className="deep-purple-table"
                  dataSource={filtered}
                  columns={columns}
                  pagination={{ current: hrTablePage, pageSize: 8, onChange: (p) => setHrTablePage(p) }}
                  scroll={{ x: 'max-content' }}
                  locale={{ emptyText: 'No attendance records found' }}
                />
              </>
            )}
          </Card>
        </>
      )}

      {/* ==================================================================== */}
      {/* SECTION B: EMPLOYEE SELF-SERVICE LOGIN PORTAL                        */}
      {/* ==================================================================== */}
      {viewRole === 'employee' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Missing Punch Active Alert Banner (If Punched In and time >= 07:00 PM without punch out) */}
          {myAttendance.isPunchedIn && (
            <div
              style={{
                borderRadius: 14,
                backgroundColor: '#FFF1F2',
                border: '1.5px solid #FECDD3',
                padding: '14px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', backgroundColor: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <AlertTriangle size={19} color="#DC2626" />
                </div>
                <div>
                  <div style={{ fontWeight: 800, color: '#991B1B', fontSize: 13.5 }}>
                    Smart Shift Policy: Scheduled Shift Ended at 06:30 PM
                  </div>
                  <div style={{ fontSize: 12, color: '#7F1D1D' }}>
                    Scheduled punch-out is 06:30 PM (Grace limit 07:00 PM). If you are working overtime, on client duty, or forgot to punch out, submit your reason for HR approval.
                  </div>
                </div>
              </div>
              <Space>
                <Button
                  danger
                  type="primary"
                  onClick={() => setIsMissingPunchModalOpen(true)}
                  style={{ fontWeight: 800, borderRadius: 8 }}
                >
                  Submit Missing Punch Reason
                </Button>
                <Button
                  onClick={() => setIsDedicatedPunchModalOpen(true)}
                  style={{ fontWeight: 700, borderRadius: 8, borderColor: '#DC2626', color: '#DC2626' }}
                >
                  Punch Out Screen
                </Button>
              </Space>
            </div>
          )}

          {/* 1. PREMIUM EMPLOYEE ATTENDANCE DASHBOARD */}
          <Row gutter={[16, 16]} style={{ marginBottom: 16 }} align="stretch">
            {/* Left: Deep Purple Gradient Hero Banner */}
            <Col xs={24} lg={11} style={{ display: 'flex' }}>
              <div
                style={{
                  width: '100%',
                  borderRadius: 20,
                  background: 'linear-gradient(135deg, #5B21B6 0%, #7C3AED 55%, #4F46E5 100%)',
                  padding: '24px 26px',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 18,
                  boxShadow: '0 12px 28px rgba(91, 33, 182, 0.25)',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: 16,
                    background: 'rgba(255, 255, 255, 0.16)',
                    border: '1px solid rgba(255, 255, 255, 0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Calendar size={28} color="#FFFFFF" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1.2, letterSpacing: '-0.3px' }}>
                    Welcome Back, {currentEmpName}! 👋
                  </div>
                  <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.85)', marginTop: 4 }}>
                    Track your attendance and manage your work hours efficiently.
                  </div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      marginTop: 12,
                      padding: '5px 12px',
                      borderRadius: 20,
                      background: 'rgba(255, 255, 255, 0.16)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#10B981' }} />
                    <span>Today: {dayjs().format('dddd, DD MMM YYYY')}</span>
                  </div>
                </div>
              </div>
            </Col>

            {/* Right: Quick Attendance Actions */}
            <Col xs={24} lg={13} style={{ display: 'flex' }}>
              <div
                style={{
                  width: '100%',
                  backgroundColor: '#FFFFFF',
                  borderRadius: 20,
                  border: '1px solid #ECE8F6',
                  boxShadow: '0 4px 18px rgba(75, 0, 130, 0.04)',
                  padding: '16px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <Zap size={16} color="#7C3AED" />
                  <span style={{ fontSize: 14.5, fontWeight: 800, color: '#1E1B4B' }}>Quick Attendance Actions</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 10 }}>
                  {/* 1. Punch In */}
                  <div
                    onClick={() => {
                      const isCompleted =
                        Boolean(myAttendance.checkIn && myAttendance.checkIn !== '--:--') &&
                        Boolean(myAttendance.checkOut && myAttendance.checkOut !== '--:--');
                      if (isCompleted) {
                        message.info('Completed for today');
                        return;
                      }
                      if (myAttendance.isPunchedIn) {
                        message.info('Already punched in for today');
                        return;
                      }
                      handleEmployeePunchIn();
                    }}
                    style={{
                      background: 'linear-gradient(135deg, #5B21B6 0%, #6D28D9 100%)',
                      borderRadius: 16,
                      padding: '10px 8px',
                      color: '#FFFFFF',
                      textAlign: 'center',
                      cursor:
                        myAttendance.isPunchedIn ||
                          (myAttendance.checkIn !== '--:--' && myAttendance.checkOut !== '--:--')
                          ? 'not-allowed'
                          : 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 4,
                      boxShadow: '0 6px 16px rgba(91, 33, 182, 0.25)',
                      position: 'relative',
                    }}
                  >
                    <span style={{ position: 'absolute', top: 10, right: 10, width: 8, height: 8, borderRadius: '50%', backgroundColor: '#10B981', border: '1.5px solid #FFFFFF' }} />
                    <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Fingerprint size={18} color="#FFFFFF" />
                    </div>
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 800 }}>Punch In</div>
                      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.85)', marginTop: 2 }}>
                        {myAttendance.checkIn && myAttendance.checkIn !== '--:--' ? myAttendance.checkIn : '09:00 - 09:30 AM'}
                      </div>
                    </div>
                  </div>

                  {/* 2. Break */}
                  <div
                    onClick={async () => {
                      if (!myAttendance.isPunchedIn || quickSubmitting) return;
                      const action = myAttendance.isOnBreak ? 'break_end' : 'break_start';
                      setQuickSubmitting(true);
                      try {
                        await apiClient.post('/attendance/punch', { action, location: 'Web Portal' });
                        await loadAttendance();
                        message.success(myAttendance.isOnBreak ? 'Break ended' : 'Break started');
                      } catch (err: any) {
                        console.error('Break action failed:', err);
                        const msg = err?.response?.data?.message || err?.message || 'Break action failed';
                        if (err?.response?.status === 400) {
                          message.warning(Array.isArray(msg) ? msg.join(', ') : msg);
                          await loadAttendance();
                        } else {
                          message.error(Array.isArray(msg) ? msg.join(', ') : msg);
                        }
                      } finally {
                        setQuickSubmitting(false);
                      }
                    }}
                    style={{
                      backgroundColor: '#F5F3FF',
                      border: '1px solid #E9D8FD',
                      borderRadius: 16,
                      padding: '10px 8px',
                      textAlign: 'center',
                      cursor: myAttendance.isPunchedIn ? 'pointer' : 'not-allowed',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 4,
                    }}
                  >
                    <div style={{ width: 30, height: 30, borderRadius: '50%', backgroundColor: '#EDE9FE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Coffee size={16} color="#6D28D9" />
                    </div>
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1E1B4B' }}>
                        {myAttendance.isOnBreak ? 'End Break' : 'Break'}
                      </div>
                      <div style={{ fontSize: 10.5, color: '#64748B', marginTop: 2 }}>
                        {myAttendance.isOnBreak ? 'Running...' : `${myAttendance.teaBreakMins || 0} min`}
                      </div>
                    </div>
                  </div>

                  {/* 3. Lunch */}
                  <div
                    onClick={async () => {
                      if (!myAttendance.isPunchedIn || quickSubmitting) return;
                      const action = myAttendance.isOnLunch ? 'lunch_end' : 'lunch_start';
                      setQuickSubmitting(true);
                      try {
                        await apiClient.post('/attendance/punch', { action, location: 'Web Portal' });
                        await loadAttendance();
                        message.success(myAttendance.isOnLunch ? 'Lunch ended' : 'Lunch started');
                      } catch (err: any) {
                        console.error('Lunch action failed:', err);
                        const msg = err?.response?.data?.message || err?.message || 'Lunch action failed';
                        if (err?.response?.status === 400) {
                          message.warning(Array.isArray(msg) ? msg.join(', ') : msg);
                          await loadAttendance();
                        } else {
                          message.error(Array.isArray(msg) ? msg.join(', ') : msg);
                        }
                      } finally {
                        setQuickSubmitting(false);
                      }
                    }}
                    style={{
                      backgroundColor: '#ECFDF5',
                      border: '1px solid #A7F3D0',
                      borderRadius: 16,
                      padding: '10px 8px',
                      textAlign: 'center',
                      cursor: myAttendance.isPunchedIn ? 'pointer' : 'not-allowed',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 4,
                    }}
                  >
                    <div style={{ width: 30, height: 30, borderRadius: '50%', backgroundColor: '#D1FAE5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Utensils size={16} color="#059669" />
                    </div>
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1E1B4B' }}>
                        {myAttendance.isOnLunch ? 'End Lunch' : 'Lunch'}
                      </div>
                      <div style={{ fontSize: 10.5, color: '#64748B', marginTop: 2 }}>
                        {myAttendance.isOnLunch ? 'Running...' : `${myAttendance.lunchBreakMins || 0} min`}
                      </div>
                    </div>
                  </div>

                  {/* 4. Punch Out */}
                  <div
                    onClick={async () => {
                      if (!myAttendance.isPunchedIn || (myAttendance.checkOut && myAttendance.checkOut !== '--:--') || quickSubmitting) return;
                      setQuickSubmitting(true);
                      try {
                        await apiClient.post('/attendance/punch', { action: 'punch_out', location: 'Web Portal' });
                        await loadAttendance();
                        message.success(`${currentEmpName} punch out (${dayjs().format('hh:mm A')})`);
                      } catch (err: any) {
                        console.error('Punch Out failed:', err);
                        const msg = err?.response?.data?.message || err?.message || 'Punch Out failed';
                        if (err?.response?.status === 400) {
                          message.warning(Array.isArray(msg) ? msg.join(', ') : msg);
                          await loadAttendance();
                        } else {
                          message.error(Array.isArray(msg) ? msg.join(', ') : msg);
                        }
                      } finally {
                        setQuickSubmitting(false);
                      }
                    }}
                    style={{
                      backgroundColor: '#FEF2F2',
                      border: '1px solid #FECACA',
                      borderRadius: 16,
                      padding: '10px 8px',
                      textAlign: 'center',
                      cursor: myAttendance.isPunchedIn && !(myAttendance.checkOut && myAttendance.checkOut !== '--:--') ? 'pointer' : 'not-allowed',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 4,
                    }}
                  >
                    <div style={{ width: 30, height: 30, borderRadius: '50%', backgroundColor: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <LogOut size={16} color="#DC2626" />
                    </div>
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1E1B4B' }}>Punch Out</div>
                      <div style={{ fontSize: 10.5, color: '#64748B', marginTop: 2 }}>
                        {(myAttendance.checkOut && myAttendance.checkOut !== '--:--') ? myAttendance.checkOut : 'End of Day'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Col>
          </Row>

          {/* 2. ATTENDANCE OVERVIEW & TODAY'S ATTENDANCE TIMELINE */}
          <Row gutter={[16, 16]} style={{ marginBottom: 20 }} align="stretch">
            {/* Left: Attendance Overview */}
            <Col xs={24} lg={12} style={{ display: 'flex' }}>
              <div
                style={{
                  width: '100%',
                  backgroundColor: '#FFFFFF',
                  borderRadius: 20,
                  border: '1px solid #ECE8F6',
                  boxShadow: '0 4px 18px rgba(75, 0, 130, 0.04)',
                  padding: '18px 20px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <BarChart3 size={16} color="#5B21B6" />
                    <span style={{ fontSize: 15, fontWeight: 800, color: '#1E1B4B' }}>Attendance Overview</span>
                  </div>
                  <Tag color="purple" style={{ borderRadius: 20, fontWeight: 700, margin: 0, cursor: 'pointer' }}>
                    View Details →
                  </Tag>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 10 }}>
                  <div style={{ background: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)', borderRadius: 14, padding: '10px 8px', textAlign: 'center', border: '1px solid #DDD6FE' }}>
                    <div style={{ width: 26, height: 26, borderRadius: '50%', backgroundColor: '#6D28D9', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 5px' }}>
                      <Calendar size={15} />
                    </div>
                    <div style={{ fontSize: 19, fontWeight: 800, color: '#1E1B4B', lineHeight: 1.1 }}>26</div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: '#475569', marginTop: 2 }}>Total Days</div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#059669', marginTop: 2 }}>↑ +2%</div>
                  </div>
                  <div style={{ background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)', borderRadius: 14, padding: '10px 8px', textAlign: 'center', border: '1px solid #A7F3D0' }}>
                    <div style={{ width: 26, height: 26, borderRadius: '50%', backgroundColor: '#10B981', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 5px' }}>
                      <CheckCircle size={15} />
                    </div>
                    <div style={{ fontSize: 19, fontWeight: 800, color: '#047857', lineHeight: 1.1 }}>24</div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: '#475569', marginTop: 2 }}>Present</div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#059669', marginTop: 2 }}>↑ +2%</div>
                  </div>
                  <div style={{ background: 'linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 100%)', borderRadius: 14, padding: '10px 8px', textAlign: 'center', border: '1px solid #FED7AA' }}>
                    <div style={{ width: 26, height: 26, borderRadius: '50%', backgroundColor: '#F59E0B', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 5px' }}>
                      <Clock size={15} />
                    </div>
                    <div style={{ fontSize: 19, fontWeight: 800, color: '#B45309', lineHeight: 1.1 }}>1</div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: '#475569', marginTop: 2 }}>Absent</div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#DC2626', marginTop: 2 }}>↓ -1%</div>
                  </div>
                  <div style={{ background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)', borderRadius: 14, padding: '10px 8px', textAlign: 'center', border: '1px solid #BFDBFE' }}>
                    <div style={{ width: 26, height: 26, borderRadius: '50%', backgroundColor: '#3B82F6', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 5px' }}>
                      <Clock size={15} />
                    </div>
                    <div style={{ fontSize: 19, fontWeight: 800, color: '#1D4ED8', lineHeight: 1.1 }}>1</div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: '#475569', marginTop: 2 }}>Half Day</div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#3B82F6', marginTop: 2 }}>↑ 0%</div>
                  </div>
                </div>
              </div>
            </Col>

            {/* Right: Today's Attendance Timeline */}
            <Col xs={24} lg={12} style={{ display: 'flex' }}>
              <div
                style={{
                  width: '100%',
                  backgroundColor: '#FFFFFF',
                  borderRadius: 20,
                  border: '1px solid #ECE8F6',
                  boxShadow: '0 4px 18px rgba(75, 0, 130, 0.04)',
                  padding: '18px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Calendar size={16} color="#5B21B6" />
                    <span style={{ fontSize: 15, fontWeight: 800, color: '#1E1B4B' }}>Today&apos;s Attendance</span>
                  </div>
                  <Tag color="success" style={{ borderRadius: 20, fontWeight: 700, margin: 0 }}>
                    ● On Time
                  </Tag>
                </div>
                <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 10, textAlign: 'center', alignItems: 'start' }}>
                  <div style={{ position: 'absolute', top: 21, left: '12.5%', right: '12.5%', height: 3, borderRadius: 4, background: 'linear-gradient(90deg, #C4B5FD 0%, #818CF8 35%, #6EE7B7 70%, #E2E8F0 100%)', zIndex: 0 }} />
                  <div style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ width: 42, height: 42, borderRadius: '50%', backgroundColor: '#EDE9FE', border: '3px solid #FFFFFF', boxShadow: '0 4px 12px rgba(109, 40, 217, 0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px' }}>
                      <LogIn size={17} color="#6D28D9" />
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1E1B4B' }}>Punch In</div>
                    <div style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', marginTop: 2 }}>{myAttendance.checkIn || '09:12 AM'}</div>
                    <div style={{ fontSize: 10, color: 'transparent', userSelect: 'none' }}>-</div>
                    <CheckCircle2 size={15} color="#10B981" style={{ marginTop: 4 }} />
                  </div>
                  <div style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ width: 42, height: 42, borderRadius: '50%', backgroundColor: '#E0E7FF', border: '3px solid #FFFFFF', boxShadow: '0 4px 12px rgba(79, 70, 229, 0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px' }}>
                      <Coffee size={17} color="#4F46E5" />
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1E1B4B' }}>Break</div>
                    <div style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', marginTop: 2 }}>
                      {myAttendance.teaBreakMins > 0 ? `${myAttendance.teaBreakMins} min` : '--'}
                    </div>
                    <div style={{ fontSize: 10, color: '#94A3B8' }}>
                      ({myAttendance.teaBreakMins || 0} min)
                    </div>
                    <CheckCircle2 size={15} color="#10B981" style={{ marginTop: 4 }} />
                  </div>
                  <div style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ width: 42, height: 42, borderRadius: '50%', backgroundColor: '#D1FAE5', border: '3px solid #FFFFFF', boxShadow: '0 4px 12px rgba(5, 150, 105, 0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px' }}>
                      <Utensils size={17} color="#059669" />
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1E1B4B' }}>Lunch</div>
                    <div style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', marginTop: 2 }}>
                      {myAttendance.lunchBreakMins > 0 ? `${myAttendance.lunchBreakMins} min` : '--'}
                    </div>
                    <div style={{ fontSize: 10, color: '#94A3B8' }}>
                      ({myAttendance.lunchBreakMins || 0} min)
                    </div>
                    <CheckCircle2 size={15} color="#10B981" style={{ marginTop: 4 }} />
                  </div>
                  <div style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ width: 42, height: 42, borderRadius: '50%', backgroundColor: '#F1F5F9', border: '3px solid #FFFFFF', boxShadow: '0 4px 12px rgba(100, 116, 139, 0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px' }}>
                      <LogOut size={17} color="#64748B" />
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1E1B4B' }}>Punch Out</div>
                    <div style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', marginTop: 2 }}>{myAttendance.checkOut || '—'}</div>
                    <div style={{ fontSize: 10, color: 'transparent', userSelect: 'none' }}>-</div>
                    <CheckCircle2 size={15} color={(myAttendance.checkOut && myAttendance.checkOut !== '--:--') ? '#10B981' : '#CBD5E1'} style={{ marginTop: 4 }} />
                  </div>
                </div>
              </div>
            </Col>
          </Row>
          {/* 2. EMPLOYEE OWN ATTENDANCE HISTORY TABLE (SHOWS TODAY'S PUNCH & PREVIOUS DAYS) */}
          <Card
            title={
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CalendarDays size={18} color="#6E56CF" />
                  <span style={{ fontWeight: 800, fontSize: 15, color: '#0F172A' }}>
                    My Attendance History & Punch Register ({currentEmpName})
                  </span>
                </div>
                <Tag color="purple" style={{ fontWeight: 700 }}>
                  Emp ID: {currentEmpId}
                </Tag>
              </div>
            }
            variant="borderless"
            style={{ borderRadius: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}
          >
            <Table
              dataSource={myAttendanceRecords}
              columns={employeeAttendanceColumns}
              pagination={false}
              scroll={{ x: 'max-content' }}
            />
          </Card>

          {/* 3. LOWER SECTION: MY ASSIGNED TASKS (VIA GMAIL) & MY LEAVE REQUESTS */}
          {/* My Leave Requests moved to My Leave Management */}

        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 1: HR MANUAL ATTENDANCE ENTRY                                  */}
      {/* ==================================================================== */}
      {/* QUICK ATTENDANCE MODAL */}
      <Modal
        open={isQuickAttendanceOpen}
        onCancel={() => setIsQuickAttendanceOpen(false)}
        footer={null}
        closable={false}
        width={520}
        centered
        styles={{ body: { padding: 0, borderRadius: 18, overflow: 'hidden' } }}
      >
        <div
          style={{
            background: 'linear-gradient(135deg, #071952 0%, #1D4ED8 100%)',
            padding: '20px 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            color: '#FFFFFF',
          }}
        >
          <div>
            <div style={{ fontSize: 20, fontWeight: 800 }}>Quick attendance</div>
            <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.8)', marginTop: 2 }}>
              Record your next punch in one tap
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsQuickAttendanceOpen(false)}
            style={{
              width: 30,
              height: 30,
              borderRadius: '50%',
              border: 'none',
              background: 'rgba(255,255,255,0.18)',
              color: '#FFFFFF',
              cursor: 'pointer',
              fontSize: 16,
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>

        <div style={{ padding: '20px 24px 24px' }}>
          <div
            style={{
              background: '#F1F5FF',
              borderRadius: 12,
              padding: '12px 14px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 18,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: '#1D4ED8',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: 13,
                }}
              >
                {(currentEmpName || 'EMP')
                  .split(' ')
                  .map((p: string) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight: 700, color: '#0F172A', fontSize: 13.5 }}>
                  {currentEmpName} ({currentEmpId})
                </div>
                <div style={{ fontSize: 11.5, color: '#64748B' }}>
                  Employee Self-Service
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: '#0F172A' }}>
                {new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#1D4ED8' }}>
                {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
              </div>
            </div>
          </div>

          <div style={{ fontWeight: 700, fontSize: 13, color: '#0F172A', marginBottom: 10 }}>
            Select action <span style={{ color: '#EF4444' }}>*</span>
          </div>

          <div style={{ fontSize: 11.5, color: '#64748B', marginBottom: 6 }}>Shift</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
            {[
              { key: 'punch_in', label: 'Punch in' },
              { key: 'punch_out', label: 'Punch out' },
            ].map((opt) => {
              const active = quickAction === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setQuickAction(opt.key as any)}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 10,
                    border: active ? '1.5px solid #1D4ED8' : '1px solid #E2E8F0',
                    background: active ? 'linear-gradient(135deg, #1D4ED8 0%, #2563EB 100%)' : '#FFFFFF',
                    color: active ? '#FFFFFF' : '#0F172A',
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: 11.5, color: '#64748B', marginBottom: 6 }}>Breaks and lunch</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14 }}>
            {[
              { key: 'break_start', label: 'Break start' },
              { key: 'break_end', label: 'Break end' },
              { key: 'lunch_start', label: 'Lunch start' },
              { key: 'lunch_end', label: 'Lunch end' },
            ].map((opt) => {
              const active = quickAction === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setQuickAction(opt.key as any)}
                  style={{
                    padding: '10px 6px',
                    borderRadius: 10,
                    border: active ? '1.5px solid #1D4ED8' : '1px solid #E2E8F0',
                    background: active ? '#EEF2FF' : '#FFFFFF',
                    color: active ? '#1D4ED8' : '#0F172A',
                    fontWeight: 600,
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: 11.5, color: '#64748B', marginBottom: 6 }}>Overtime</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
            {[
              { key: 'ot_in', label: 'OT in' },
              { key: 'ot_out', label: 'OT out' },
            ].map((opt) => {
              const active = quickAction === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setQuickAction(opt.key as any)}
                  style={{
                    padding: '9px 14px',
                    borderRadius: 10,
                    border: active ? '1.5px solid #1D4ED8' : '1px solid #E2E8F0',
                    background: active ? '#EEF2FF' : '#FFFFFF',
                    color: active ? '#1D4ED8' : '#0F172A',
                    fontWeight: 600,
                    fontSize: 12.5,
                    cursor: 'pointer',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
            Location <span style={{ fontWeight: 400, color: '#64748B' }}>(optional)</span>
          </div>
          <Input
            value={quickLocation}
            onChange={(e) => setQuickLocation(e.target.value)}
            placeholder="Office"
            style={{ borderRadius: 10, marginBottom: 14 }}
          />

          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
            Notes <span style={{ fontWeight: 400, color: '#64748B' }}>(optional)</span>
          </div>
          <Input.TextArea
            value={quickNotes}
            onChange={(e) => setQuickNotes(e.target.value)}
            maxLength={200}
            showCount
            rows={3}
            placeholder="Reached on time"
            style={{ borderRadius: 10, marginBottom: 20 }}
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Button
              size="large"
              onClick={() => setIsQuickAttendanceOpen(false)}
              style={{ borderRadius: 10, fontWeight: 600 }}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              size="large"
              loading={quickSubmitting}
              disabled={quickSubmitting}
              onClick={async () => {
                console.log('[QA] 1 confirm clicked:', quickAction);
                setQuickSubmitting(true);
                try {
                  console.log('[QA] 2 before API:', { action: quickAction, location: quickLocation, notes: quickNotes });
                  const res = await apiClient.post('/attendance/punch', {
                    action: quickAction,
                    location: quickLocation,
                    notes: quickNotes,
                  });
                  console.log('[QA] 3 API response:', res.data);
                  setIsQuickAttendanceOpen(false);
                  await loadAttendance();
                  if (quickAction === 'punch_in') {
                    message.success(`${currentEmpName} punch in (${dayjs().format('hh:mm A')})`);
                  } else if (quickAction === 'punch_out') {
                    message.success(`${currentEmpName} punch out (${dayjs().format('hh:mm A')})`);
                  } else if (quickAction === 'break_start' || quickAction === 'break_end') {
                    handleToggleTeaBreak();
                  } else if (quickAction === 'lunch_start' || quickAction === 'lunch_end') {
                    handleToggleLunch();
                  } else if (quickAction === 'ot_in') {
                    message.success(`OT Punch In recorded at ${dayjs().format('hh:mm A')}`);
                  } else if (quickAction === 'ot_out') {
                    message.success(`OT Punch Out recorded at ${dayjs().format('hh:mm A')}`);
                  }
                } catch (err: any) {
                  console.error('[QA] punch failed:', err);
                  const msg = err?.response?.data?.message || err?.message || 'Failed to record attendance action';
                  message.error(Array.isArray(msg) ? msg.join(', ') : msg);
                } finally {
                  setQuickSubmitting(false);
                }
              }}
              style={{
                borderRadius: 10,
                fontWeight: 700,
                background: 'linear-gradient(135deg, #1D4ED8 0%, #2563EB 100%)',
                border: 'none',
              }}
            >
              Confirm action
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0F172A', fontWeight: 800 }}>
            <Clock size={16} color="#6E56CF" />
            <span>HR Manual Attendance Entry & Time Logging</span>
          </div>
        }
        open={isHrManualModal}
        onCancel={() => setIsHrManualModal(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={hrManualForm}
          layout="vertical"
          style={{ marginTop: 16 }}
          initialValues={{
            empId: 'EMP-001',
            name: 'Janani',
            date: dayjs(),
            checkIn: '09:00 AM',
            checkOut: '06:00 PM',
            lunchBreakMins: 45,
            teaBreakMins: 15,
            grossHours: 8.0,
            status: 'Present',
            overtime: 0,
          }}
          onFinish={handleHrManualSubmit}
        >
          <Row gutter={16}>
            <Col span={10}>
              <Form.Item label="Employee ID" name="empId" rules={[{ required: true }]}>
                <Select
                  options={COMPANY_EMPLOYEES.map((e) => ({
                    value: e.id,
                    label: `${e.id} (${e.name})`,
                  }))}
                  onChange={(val) => {
                    const found = COMPANY_EMPLOYEES.find((e) => e.id === val);
                    if (found) {
                      hrManualForm.setFieldValue('name', found.name);
                    }
                  }}
                />
              </Form.Item>
            </Col>
            <Col span={14}>
              <Form.Item label="Employee Name" name="name" rules={[{ required: true }]}>
                <Input readOnly />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Attendance Date" name="date" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} format="DD-MM-YYYY" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Attendance Status" name="status" rules={[{ required: true }]}>
                <Select
                  options={[
                    { value: 'Present', label: 'Present' },
                    { value: 'Late', label: 'Late' },
                    { value: 'Half Day', label: 'Half Day' },
                    { value: 'On Leave', label: 'On Leave' },
                    { value: 'Absent', label: 'Absent' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Punch In Time" name="checkIn">
                <Input placeholder="09:00 AM" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Punch Out Time" name="checkOut">
                <Input placeholder="06:00 PM" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item label="Lunch Break (Mins)" name="lunchBreakMins">
                <Input type="number" placeholder="45" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="Tea Break (Mins)" name="teaBreakMins">
                <Input type="number" placeholder="15" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="Gross Hours" name="grossHours">
                <Input type="number" step="0.1" placeholder="8.0" />
              </Form.Item>
            </Col>
          </Row>

          <div
            style={{
              padding: '10px 14px',
              borderRadius: 8,
              backgroundColor: '#F8FAFC',
              border: '1px dashed #CBD5E1',
              marginBottom: 16,
              fontSize: 12,
              color: '#64748B',
            }}
          >
            =Ø¡Ü <strong>Automatic Timing Calculation:</strong> Total Break (Lunch + Tea) will be automatically deducted from Gross Hours to compute Net Working Hours.
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Button onClick={() => setIsHrManualModal(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" style={{ backgroundColor: '#6E56CF', borderColor: '#6E56CF', fontWeight: 700 }}>
              Save HR Attendance
            </Button>
          </div>
        </Form>
      </Modal>

      {/* ==================================================================== */}
      {/* MODAL 3: EMPLOYEE APPLY LEAVE REQUEST                                */}
      {/* ==================================================================== */}
      {/* FINGERPRINT REGISTRATION MODAL (FIRST-TIME BIOMETRIC SETUP) */}
      <Modal
        title="Employee Biometric Fingerprint Registration"
        open={isFingerprintModalOpen}
        onCancel={() => setIsFingerprintModalOpen(false)}
        footer={null}
        width={420}
      >
        <div style={{ textAlign: 'center', padding: '16px 8px' }}>
          <div
            style={{
              width: 84,
              height: 84,
              borderRadius: '50%',
              background: isFingerprintRegistered
                ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)'
                : 'linear-gradient(135deg, #6D28D9 0%, #4F46E5 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 14px',
              boxShadow: '0 8px 24px rgba(109, 40, 217, 0.25)',
            }}
          >
            <Fingerprint size={42} color="#FFFFFF" />
          </div>
          <div style={{ fontSize: 16, fontWeight: 800, color: '#1E1B4B' }}>
            {isFingerprintRegistered ? 'Fingerprint Already Registered' : `Register Fingerprint for ${currentEmpName}`}
          </div>
          <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 6, marginBottom: 18 }}>
            {isFingerprintRegistered
              ? `Biometric ID linked to ${currentEmpId}. You can re-scan to update your fingerprint.`
              : `Place your finger on the biometric scanner to register ${currentEmpId} for daily attendance punch-in.`}
          </div>
          <Button
            type="primary"
            size="large"
            icon={<Fingerprint size={16} />}
            onClick={async () => {
              // Simulated frontend-only biometric registration (ready for future backend API integration)
              const simulatedCredId = `BIO-${currentEmpId}-${Date.now()}`;
              try {
                localStorage.setItem(`erp_emp_fingerprint_${currentEmpId}`, simulatedCredId);
              } catch {
                // Ignore storage quota errors
              }
              setIsFingerprintRegistered(true);
              message.success(
                isFingerprintRegistered
                  ? `Simulated fingerprint updated for ${currentEmpName} (${currentEmpId})!`
                  : `Simulated fingerprint registered for ${currentEmpName} (${currentEmpId})!`
              );
              setIsFingerprintModalOpen(false);
            }}
            style={{
              backgroundColor: isFingerprintRegistered ? '#059669' : '#6D28D9',
              borderColor: isFingerprintRegistered ? '#059669' : '#6D28D9',
              fontWeight: 700,
              borderRadius: 10,
              width: '100%',
            }}
          >
            {isFingerprintRegistered ? 'Re-scan & Update Fingerprint' : 'Scan & Register Fingerprint'}
          </Button>
        </div>
      </Modal>

      {/* PERMISSION QUERY DETAIL MODAL */}
      <Modal
        title="Permission Request Details"
        open={!!selectedPermModal}
        onCancel={() => {
          setSelectedPermModal(null);
          setPermRejectReason('');
        }}
        footer={null}
      >
        {selectedPermModal && (
          <Space orientation="vertical" style={{ width: '100%' }} size={12}>
            <div>
              <strong>Employee:</strong> {selectedPermModal.empName} ({selectedPermModal.empId})
            </div>
            <div>
              <strong>Department / Role:</strong>{' '}
              {(() => {
                const match = records.find(
                  (rec) => rec.empId === selectedPermModal.empId || (selectedPermModal.empEmail && rec.email === selectedPermModal.empEmail),
                );
                const dept = selectedPermModal.department || (match as any)?.department || '—';
                const role = selectedPermModal.role || (match as any)?.designation || (match as any)?.role || '—';
                return `${dept} / ${role}`;
              })()}
            </div>
            <div>
              <strong>Date:</strong> {selectedPermModal.startDate}
            </div>
            <div>
              <strong>Time:</strong> {selectedPermModal.fromTime} - {selectedPermModal.toTime} ({selectedPermModal.durationMinutes || 60} mins)
            </div>
            <div>
              <strong>Reason:</strong> {selectedPermModal.rawReason || selectedPermModal.reason}
            </div>
            {selectedPermModal.approveNote && (
              <div style={{ color: '#15803D' }}>
                <strong>HR Note:</strong> {selectedPermModal.approveNote}
              </div>
            )}
            {selectedPermModal.rejectReason && (
              <div style={{ color: '#DC2626' }}>
                <strong>Reject Reason:</strong> {selectedPermModal.rejectReason}
              </div>
            )}
            {selectedPermModal.reviewedAt && (
              <div>
                <strong>Reviewed At:</strong>{' '}
                {new Date(selectedPermModal.reviewedAt).toLocaleString()}
              </div>
            )}
            <div>
              <strong>Status:</strong>{' '}
              <Tag color={selectedPermModal.status === 'Approved' ? 'green' : selectedPermModal.status === 'Rejected' ? 'red' : 'gold'}>
                {selectedPermModal.status}
              </Tag>
            </div>
            {selectedPermModal.status === 'Pending' && (
              <>
                <Input.TextArea
                  rows={2}
                  placeholder="HR note (optional for approve) or rejection reason (required for reject)"
                  value={permRejectReason}
                  onChange={(e) => setPermRejectReason(e.target.value)}
                />
                <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
                  <Button
                    type="primary"
                    onClick={async () => {
                      try {
                        await apiClient.patch(`/permissions/${selectedPermModal.id}/approve`, {
                          approveNote: permRejectReason.trim() || undefined,
                        });
                        await loadPermissions();
                        message.success(`Approved ${selectedPermModal.empName}`);
                        setSelectedPermModal(null);
                        setPermRejectReason('');
                      } catch (err: any) {
                        const msg = err?.response?.data?.message || err?.message || 'Failed to approve';
                        message.error(Array.isArray(msg) ? msg.join(', ') : msg);
                      }
                    }}
                  >
                    Approve
                  </Button>
                  <Button
                    danger
                    onClick={async () => {
                      if (!permRejectReason.trim()) {
                        message.warning('Rejection reason is required');
                        return;
                      }
                      try {
                        await apiClient.patch(`/permissions/${selectedPermModal.id}/reject`, {
                          rejectReason: permRejectReason.trim(),
                        });
                        await loadPermissions();
                        message.success(`Rejected ${selectedPermModal.empName}`);
                        setSelectedPermModal(null);
                        setPermRejectReason('');
                      } catch (err: any) {
                        const msg = err?.response?.data?.message || err?.message || 'Failed to reject';
                        message.error(Array.isArray(msg) ? msg.join(', ') : msg);
                      }
                    }}
                  >
                    Reject
                  </Button>
                </Space>
              </>
            )}
          </Space>
        )}
      </Modal>

      {/* REQUEST PERMISSION MODAL (GOES TO HR TABLE) */}
      <Modal
        title="Request Permission (Max 4 / Month)"
        open={isPermissionModalOpen}
        onCancel={() => setIsPermissionModalOpen(false)}
        footer={null}
      >
        {(() => {
          const usedCount = leaves.filter(
            (l) => l.empId === currentEmpId && l.leaveType.startsWith('Permission')
          ).length;
          const remainingCount = Math.max(0, 4 - usedCount);
          return (
            <div
              style={{
                backgroundColor: '#F5F3FF',
                border: '1px solid #DDD6FE',
                borderRadius: 12,
                padding: '10px 14px',
                marginBottom: 14,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#4C1D95' }}>
                  Monthly Permission Balance ({currentEmpName})
                </div>
                <div style={{ fontSize: 11, color: '#64748B' }}>
                  Monthly Limit: 4 Permissions
                </div>
              </div>
              <Space>
                <Tag color={usedCount >= 4 ? 'red' : 'purple'} style={{ fontWeight: 700, borderRadius: 10, margin: 0 }}>
                  {usedCount} / 4 Taken
                </Tag>
                <Tag color={remainingCount === 0 ? 'default' : 'green'} style={{ fontWeight: 700, borderRadius: 10, margin: 0 }}>
                  {remainingCount} Left
                </Tag>
              </Space>
            </div>
          );
        })()}
        <Form
          form={permissionForm}
          layout="vertical"
          onFinish={async (values) => {
            const to24h = (val: string) => {
              const parsed = dayjs(val, ['HH:mm', 'H:mm', 'hh:mm A', 'h:mm A', 'hh:mm a', 'h:mm a'], true);
              return parsed.isValid() ? parsed.format('HH:mm') : val;
            };
            const fromTime = to24h(String(values.fromTime || '10:00'));
            const toTime = to24h(String(values.toTime || '11:00'));
            try {
              const created = await apiClient.post('/permissions', {
                date: values.date || dayjs().format('YYYY-MM-DD'),
                fromTime,
                toTime,
                reason: values.reason,
              });
              const saved = created.data?.data || created.data;
              const newPerm = {
                id: saved?.id || `PERM-${Date.now()}`,
                empId: currentEmpId,
                empName: currentEmpName,
                empEmail: currentEmpEmail,
                leaveType: `Permission (${values.duration})`,
                startDate: values.date || dayjs().format('YYYY-MM-DD'),
                endDate: values.date || dayjs().format('YYYY-MM-DD'),
                days: 1,
                reason: `${fromTime} - ${toTime}: ${values.reason}`,
                status: 'Pending' as const,
                appliedOn: dayjs().format('YYYY-MM-DD'),
              };
              setLeaves([newPerm, ...leaves]);
              await loadPermissions();
              message.success('Permission request submitted to HR!');
              setIsPermissionModalOpen(false);
              permissionForm.resetFields();
            } catch (err: any) {
              const msg = err?.response?.data?.message || err?.message || 'Failed to submit permission request';
              message.error(Array.isArray(msg) ? msg.join(', ') : msg);
            }
          }}
        >
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Date" name="date" initialValue={dayjs().format('YYYY-MM-DD')} rules={[{ required: true }]}>
                <Input type="date" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Duration" name="duration" initialValue="1 Hour" rules={[{ required: true }]}>
                <Select
                  options={[
                    { value: '1 Hour', label: '1 Hour' },
                    { value: '2 Hours', label: '2 Hours' },
                    { value: 'Half Day', label: 'Half Day' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="From Time" name="fromTime" initialValue="10:00 AM" rules={[{ required: true }]}>
                <Input placeholder="e.g. 10:00 AM" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="To Time" name="toTime" initialValue="11:00 AM" rules={[{ required: true }]}>
                <Input placeholder="e.g. 11:00 AM" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Reason" name="reason" rules={[{ required: true, message: 'Please enter reason' }]}>
            <Input.TextArea rows={3} placeholder="Reason for permission..." />
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Button onClick={() => setIsPermissionModalOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" style={{ backgroundColor: '#6E56CF', borderColor: '#6E56CF' }}>
              Submit to HR
            </Button>
          </div>
        </Form>
      </Modal>

      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0F172A', fontWeight: 800 }}>
            <Calendar size={16} color="#6E56CF" />
            <span>Apply For Leave</span>
          </div>
        }
        open={isApplyLeaveModal}
        onCancel={() => setIsApplyLeaveModal(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={leaveForm}
          layout="vertical"
          style={{ marginTop: 16 }}
          initialValues={{
            empName: `${currentEmpName} (${currentEmpEmail})`,
            leaveType: 'Casual Leave',
          }}
          onFinish={handleEmployeeApplyLeave}
        >
          <Form.Item label="Employee" name="empName">
            <Input readOnly disabled />
          </Form.Item>

          <Form.Item label="Leave Type" name="leaveType" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'Casual Leave', label: 'Casual Leave (CL) - Personal' },
                { value: 'Sick Leave', label: 'Sick Leave (SL) - Medical' },
                { value: 'Earned Leave', label: 'Earned Leave (EL) - Vacation' },
                { value: 'Compensatory Off', label: 'Compensatory Off' },
              ]}
            />
          </Form.Item>

          <Form.Item label="Leave Duration Dates" name="dates" rules={[{ required: true, message: 'Please select dates' }]}>
            <DatePicker.RangePicker style={{ width: '100%' }} format="DD-MM-YYYY" />
          </Form.Item>

          <Form.Item label="Reason for Leave" name="reason" rules={[{ required: true, message: 'Reason required' }]}>
            <Input.TextArea rows={3} placeholder="Please provide reason for taking leave..." />
          </Form.Item>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
            <Button onClick={() => setIsApplyLeaveModal(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" style={{ backgroundColor: '#6E56CF', borderColor: '#6E56CF', fontWeight: 700 }}>
              Submit Leave Request
            </Button>
          </div>
        </Form>
      </Modal>

      {/* ==================================================================== */}
      {/* MODAL 4: BIOMETRIC FINGERPRINT SCANNER & HARDWARE VERIFICATION       */}
      {/* ==================================================================== */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0F172A', fontWeight: 800 }}>
            <Fingerprint size={18} color="#4F46E5" />
            <span>Biometric Fingerprint Scanner "  {biometricActionType === 'IN' ? 'Punch In' : 'Punch Out'}</span>
          </div>
        }
        open={isBiometricModalOpen}
        onCancel={() => {
          if (!biometricScanning) setIsBiometricModalOpen(false);
        }}
        footer={null}
        width={440}
        centered
        destroyOnHidden
      >
        <div style={{ textAlign: 'center', padding: '20px 10px 10px' }}>
          {/* Biometric Sensor Visual Display */}
          <div
            onClick={!biometricScanning && !biometricSuccess ? handleStartBiometricScan : undefined}
            style={{
              width: 130,
              height: 130,
              borderRadius: '50%',
              backgroundColor: biometricSuccess ? '#ECFDF5' : biometricScanning ? '#EEF2FF' : '#F8FAFC',
              border: biometricSuccess ? '3px solid #10B981' : biometricScanning ? '3px solid #6366F1' : '3px dashed #CBD5E1',
              margin: '0 auto 18px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: biometricScanning || biometricSuccess ? 'default' : 'pointer',
              boxShadow: biometricScanning ? '0 0 25px rgba(99, 102, 241, 0.45)' : biometricSuccess ? '0 0 25px rgba(16, 185, 129, 0.45)' : 'none',
              transition: 'all 0.3s ease',
              position: 'relative',
            }}
          >
            {biometricSuccess ? (
              <ShieldCheck size={56} color="#10B981" />
            ) : (
              <Fingerprint
                size={58}
                color={biometricScanning ? '#4F46E5' : '#64748B'}
                style={{
                  animation: biometricScanning ? 'pulse 1s infinite alternate' : 'none',
                  transition: 'color 0.2s',
                }}
              />
            )}
          </div>

          <div style={{ fontSize: 16, fontWeight: 800, color: '#0F172A', marginBottom: 4 }}>
            {biometricSuccess ? 'Fingerprint Matched 100%' : biometricScanning ? 'Scanning Fingerprint...' : 'Place Finger on Sensor'}
          </div>

          <div style={{ fontSize: 12.5, color: '#64748B', maxWidth: 300, margin: '0 auto 20px', lineHeight: 1.4 }}>
            {biometricSuccess ? (
              <span style={{ color: '#059669', fontWeight: 700 }}>
                Identity Verified: {currentEmpName} ({currentEmp.id}). Recording {biometricActionType === 'IN' ? 'Punch In' : 'Punch Out'}...
              </span>
            ) : biometricScanning ? (
              'Reading biometric ridges & cross-verifying with employee database...'
            ) : (
              <span>Touch the sensor or click <strong>"Scan Fingerprint"</strong> to verify employee identity.</span>
            )}
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <Button
              disabled={biometricScanning}
              onClick={() => setIsBiometricModalOpen(false)}
              style={{ borderRadius: 8, height: 40, padding: '0 20px', fontWeight: 600 }}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              loading={biometricScanning}
              disabled={biometricSuccess}
              onClick={handleStartBiometricScan}
              icon={<Fingerprint size={16} />}
              style={{
                borderRadius: 8,
                height: 40,
                padding: '0 24px',
                fontWeight: 800,
                backgroundColor: '#4F46E5',
                borderColor: '#4F46E5',
                boxShadow: '0 4px 12px rgba(79, 70, 229, 0.35)',
              }}
            >
              {biometricScanning ? 'Scanning...' : 'Scan Fingerprint'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ==================================================================== */}
      {/* MODAL 5: EMPLOYEE UPDATE TASK PROGRESS & UPLOAD PROOF FILE           */}


      {/* ==================================================================== */}
      {/* MODAL 7: DEDICATED FULL ATTENDANCE PUNCH SCREEN                      */}
      {/* ==================================================================== */}
      <Modal
        title={null}
        open={isDedicatedPunchModalOpen}
        onCancel={() => setIsDedicatedPunchModalOpen(false)}
        footer={null}
        width={780}
        destroyOnHidden
        styles={{ body: { padding: 0 } }}
      >
        <div style={{ borderRadius: 14, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
          {/* Header Banner */}
          <div
            style={{
              background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
              padding: '24px 28px',
              color: '#FFFFFF',
              position: 'relative',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
              <div>
                <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: '#94A3B8', letterSpacing: '0.08em' }}>
                  Universal ERP &bull; Smart Shift Punch Portal
                </span>
                <h2 style={{ margin: '4px 0 0', fontSize: 24, fontWeight: 800, color: '#FFFFFF' }}>
                  {currentEmpName}
                </h2>
                <div style={{ fontSize: 13, color: '#CBD5E1', marginTop: 2 }}>
                  Employee ID: <strong style={{ color: '#93C5FD' }}>{currentEmpId}</strong> &bull; Department: <strong>{currentEmp.dept}</strong> &bull; {currentEmp.role}
                </div>
              </div>

              {/* Live Wall Clock */}
              <div
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: 12,
                  padding: '8px 18px',
                  textAlign: 'right',
                }}
              >
                <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 600 }}>TODAY'S DATE & LIVE TIME</div>
                <div style={{ fontSize: 20, fontWeight: 900, fontFamily: 'monospace', color: '#38BDF8', letterSpacing: '1px' }}>
                  {liveCurrentTimeStr}
                </div>
                <div style={{ fontSize: 11, color: '#CBD5E1' }}>
                  {dayjs().format('dddd, DD MMMM YYYY')}
                </div>
              </div>
            </div>
          </div>

          <div style={{ padding: '24px 28px' }}>
            {/* Shift Timings & Policy Grid */}
            <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
              <Col xs={12} sm={6}>
                <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '12px 14px' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Assigned Shift</div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#0F172A', marginTop: 3 }}>General Day Shift</div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>09:00 AM - 06:30 PM</div>
                </div>
              </Col>
              <Col xs={12} sm={6}>
                <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '12px 14px' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Actual Punch In</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: myAttendance.isPunchedIn ? '#059669' : '#94A3B8', marginTop: 3 }}>
                    {myAttendance.checkIn !== '--:--' ? myAttendance.checkIn : 'Not Punched In'}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Server verified</div>
                </div>
              </Col>
              <Col xs={12} sm={6}>
                <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '12px 14px' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Shift End & Grace</div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#DC2626', marginTop: 3 }}>06:30 PM (End)</div>
                  <div style={{ fontSize: 11, color: '#DC2626', fontWeight: 600 }}>07:00 PM Grace Limit</div>
                </div>
              </Col>
              <Col xs={12} sm={6}>
                <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '12px 14px' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Attendance Status</div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: myAttendance.isPunchedIn ? '#10B981' : '#64748B', marginTop: 3 }}>
                    {myAttendance.isPunchedIn ? 'Present & Working' : myAttendance.status}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Web Verified Session</div>
                </div>
              </Col>
            </Row>

            {/* Giant Live Working Shift Stopwatch Display */}
            <div
              style={{
                backgroundColor: myAttendance.isPunchedIn ? '#F0FDF4' : '#F8FAFC',
                border: myAttendance.isPunchedIn ? '2px solid #86EFAC' : '1px solid #E2E8F0',
                borderRadius: 16,
                padding: '24px 20px',
                textAlign: 'center',
                marginBottom: 24,
                boxShadow: myAttendance.isPunchedIn ? '0 6px 20px rgba(34, 197, 94, 0.12)' : 'none',
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 800, color: myAttendance.isPunchedIn ? '#166534' : '#64748B', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
                {myAttendance.isPunchedIn ? 'Ï% LIVE WORKING SESSION (NET TIME)' : 'SESSION STATUS: OFF DUTY'}
              </div>
              <div
                style={{
                  fontSize: 48,
                  fontWeight: 900,
                  fontFamily: 'monospace',
                  color: myAttendance.isPunchedIn ? '#15803D' : '#64748B',
                  letterSpacing: '3px',
                  lineHeight: 1.1,
                }}
              >
                {myAttendance.isPunchedIn && sessionSeconds > 0
                  ? formatBreakTime(sessionSeconds)
                  : myAttendance.isPunchedIn
                    ? '00:00:01'
                    : '00:00:00'}
              </div>
              <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 8 }}>
                Total Breaks Tracked: <strong style={{ color: '#D97706' }}>{myAttendance.totalBreakMins || 0} mins</strong> &bull; Gross Hours: <strong>{myAttendance.grossHours}</strong> &bull; Net Calculated: <strong>{myAttendance.netHours}</strong>
              </div>
            </div>

            {/* Prominent Action Buttons */}
            <div style={{ display: 'flex', gap: 14, marginBottom: 16 }}>
              {!myAttendance.isPunchedIn ? (
                <button
                  type="button"
                  onClick={() => {
                    handleEmployeePunchIn();
                  }}
                  style={{
                    flex: 1,
                    height: 56,
                    borderRadius: 12,
                    backgroundColor: '#10B981',
                    color: '#FFFFFF',
                    border: 'none',
                    fontWeight: 900,
                    fontSize: 16,
                    letterSpacing: '0.04em',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    boxShadow: '0 4px 16px rgba(16, 185, 129, 0.35)',
                    transition: 'all 0.2s',
                  }}
                >
                  <Play size={20} />
                  <span>RECORD PUNCH IN (09:00 AM SHIFT)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    handleEmployeePunchOut();
                  }}
                  style={{
                    flex: 1,
                    height: 56,
                    borderRadius: 12,
                    backgroundColor: '#EF4444',
                    color: '#FFFFFF',
                    border: 'none',
                    fontWeight: 900,
                    fontSize: 16,
                    letterSpacing: '0.04em',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    boxShadow: '0 4px 16px rgba(239, 68, 68, 0.35)',
                    transition: 'all 0.2s',
                  }}
                >
                  <Square size={20} />
                  <span>RECORD PUNCH OUT (06:30 PM SHIFT END)</span>
                </button>
              )}
            </div>

            {/* Break Controls Inside Dedicated Screen */}
            <div style={{ display: 'flex', gap: 12 }}>
              <Button
                disabled={!myAttendance.isPunchedIn || !!myAttendance.isOnBreak}
                onClick={() => handleToggleLunch()}
                style={{
                  flex: 1,
                  height: 42,
                  borderRadius: 8,
                  fontWeight: 700,
                  backgroundColor: myAttendance.isOnLunch ? '#DC2626' : '#FFFBEB',
                  color: myAttendance.isOnLunch ? '#FFFFFF' : '#B45309',
                  borderColor: myAttendance.isOnLunch ? '#B91C1C' : '#FDE68A',
                }}
              >
                <Utensils size={15} style={{ marginRight: 6 }} />
                {myAttendance.isOnLunch ? `End Lunch (${formatBreakTime(breakElapsedSeconds)})` : 'Start Lunch Break (1 Hr)'}
              </Button>

              <Button
                disabled={!myAttendance.isPunchedIn || !!myAttendance.isOnLunch}
                onClick={() => handleToggleTeaBreak()}
                style={{
                  flex: 1,
                  height: 42,
                  borderRadius: 8,
                  fontWeight: 700,
                  backgroundColor: myAttendance.isOnBreak ? '#4F46E5' : '#EEF2FF',
                  color: myAttendance.isOnBreak ? '#FFFFFF' : '#4338CA',
                  borderColor: myAttendance.isOnBreak ? '#4338CA' : '#C7D2FE',
                }}
              >
                <Coffee size={15} style={{ marginRight: 6 }} />
                {myAttendance.isOnBreak ? `End Tea (${formatBreakTime(breakElapsedSeconds)})` : 'Start Tea Break (15m)'}
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* ==================================================================== */}
      {/* MODAL 8: EMPLOYEE MISSING PUNCH OUT REASON SUBMISSION FORM           */}
      {/* ==================================================================== */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#DC2626', fontWeight: 800 }}>
            <AlertTriangle size={20} color="#DC2626" />
            <span>Missing Punch Out Reason Form (Shift Grace Expired)</span>
          </div>
        }
        open={isMissingPunchModalOpen}
        onCancel={() => {
          setIsMissingPunchModalOpen(false);
          setMissingPunchAlertDismissed(true);
        }}
        footer={null}
        destroyOnHidden
        width={560}
      >
        <div style={{ paddingTop: 10 }}>
          <div
            style={{
              padding: '12px 16px',
              backgroundColor: '#FEF2F2',
              border: '1.5px solid #FCA5A5',
              borderRadius: 10,
              marginBottom: 16,
              fontSize: 13,
              color: '#991B1B',
              lineHeight: 1.5,
            }}
          >
            <strong>Attention {currentEmpName}:</strong> Your scheduled shift ended at <strong>06:30 PM</strong>, but your Punch Out is still missing as of <strong>07:00 PM</strong> grace expiration.
            <div style={{ marginTop: 4, color: '#7F1D1D', fontSize: 12 }}>
              Please select a valid reason category and provide details so HR can review and regularize your attendance for payroll.
            </div>
          </div>

          <Form
            form={missingPunchForm}
            layout="vertical"
            initialValues={{
              reasonCategory: 'Working Overtime',
            }}
            onFinish={handleSubmitMissingPunchReason}
          >
            <Row gutter={16}>
              <Col span={12}>
                <div style={{ fontSize: 12, color: '#64748B', marginBottom: 12 }}>
                  Employee: <strong style={{ color: '#0F172A' }}>{currentEmpName} ({currentEmpId})</strong>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ fontSize: 12, color: '#64748B', marginBottom: 12, textAlign: 'right' }}>
                  Punch In: <strong style={{ color: '#059669' }}>{myAttendance.checkIn || '09:00 AM'}</strong>
                </div>
              </Col>
            </Row>

            <Form.Item
              label={<span style={{ fontWeight: 700, color: '#0F172A' }}>Reason Category</span>}
              name="reasonCategory"
              rules={[{ required: true, message: 'Please select a reason' }]}
            >
              <Select
                size="large"
                options={[
                  { value: 'Working Overtime', label: 'Working Overtime' },
                  { value: 'Client / Project Work', label: 'Client / Project Work' },
                  { value: 'Forgot to Punch Out', label: 'Forgot to Punch Out' },
                  { value: 'Emergency Work', label: 'Emergency Work' },
                  { value: 'Technical Issue', label: 'Technical Issue' },
                  { value: 'Other', label: 'Other' },
                ]}
              />
            </Form.Item>

            <Form.Item
              label={<span style={{ fontWeight: 700, color: '#0F172A' }}>Detailed Explanation</span>}
              name="explanation"
              rules={[{ required: true, message: 'Please provide detailed explanation for HR' }]}
            >
              <Input.TextArea
                rows={3}
                placeholder="Explain why you could not punch out at 06:30 PM or details of client / overtime work completed..."
                style={{ borderRadius: 8 }}
              />
            </Form.Item>

            <Form.Item
              label={<span style={{ fontWeight: 700, color: '#0F172A' }}>Supporting Document / Attachment Proof</span>}
              name="attachmentName"
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <Input
                  placeholder="E.g., Site Supervisor Signature / Client Ticket #8839"
                  style={{ borderRadius: 8 }}
                  value={missingPunchUploadedFile?.name}
                  onChange={(e) => {
                    if (e.target.value) {
                      setMissingPunchUploadedFile({ name: e.target.value, size: '1.2 MB' });
                    } else {
                      setMissingPunchUploadedFile(null);
                    }
                  }}
                />

                {/* Drag and Drop File Upload Area */}
                <AntUpload.Dragger
                  name="proofFile"
                  multiple={false}
                  showUploadList={false}
                  beforeUpload={(file: any) => {
                    setMissingPunchUploadedFile({
                      name: file.name,
                      size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
                    });
                    missingPunchForm.setFieldsValue({ attachmentName: file.name });
                    message.success(`File "${file.name}" attached successfully!`);
                    return false; // prevent server upload
                  }}
                  style={{
                    backgroundColor: '#F8FAFC',
                    border: '1.5px dashed #C7D2FE',
                    borderRadius: 12,
                    padding: '12px 10px',
                  }}
                >
                  <p className="ant-upload-drag-icon" style={{ marginBottom: 6 }}>
                    <Paperclip size={24} color="#6E56CF" />
                  </p>
                  <p style={{ margin: 0, fontWeight: 700, color: '#334155', fontSize: 13 }}>
                    Click or drag file here to attach proof
                  </p>
                  <p style={{ margin: 0, color: '#64748B', fontSize: 11.5 }}>
                    Supports PDF, PNG, JPG, DOCX (Max 10MB)
                  </p>
                </AntUpload.Dragger>

                {/* Display Selected / Attached File Pill */}
                {missingPunchUploadedFile && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: '#EEF2FF',
                      border: '1px solid #C7D2FE',
                      padding: '8px 12px',
                      borderRadius: 8,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Paperclip size={15} color="#4F46E5" />
                      <span style={{ fontWeight: 700, color: '#312E81', fontSize: 12.5 }}>
                        {missingPunchUploadedFile.name}
                      </span>
                      <span style={{ color: '#6366F1', fontSize: 11 }}>
                        ({missingPunchUploadedFile.size})
                      </span>
                    </div>
                    <Button
                      size="small"
                      type="text"
                      danger
                      onClick={() => {
                        setMissingPunchUploadedFile(null);
                        missingPunchForm.setFieldsValue({ attachmentName: undefined });
                      }}
                      style={{ fontSize: 12, fontWeight: 700 }}
                    >
                      Remove
                    </Button>
                  </div>
                )}
              </div>
            </Form.Item>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <Button onClick={() => {
                setIsMissingPunchModalOpen(false);
                setMissingPunchAlertDismissed(true);
              }}>
                Dismiss Alert
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                style={{ backgroundColor: '#DC2626', borderColor: '#DC2626', fontWeight: 800 }}
              >
                Submit to HR for Review
              </Button>
            </div>
          </Form>
        </div>
      </Modal>

      {/* ==================================================================== */}
      {/* MODAL 9: HR MISSING PUNCH REVIEW & APPROVAL MODAL                    */}
      {/* ==================================================================== */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0F172A', fontWeight: 800 }}>
            <ShieldCheck size={20} color="#6E56CF" />
            <span>HR Missing Punch Audit & Regularization</span>
          </div>
        }
        open={isHrMissingReviewModalOpen}
        onCancel={() => {
          setIsHrMissingReviewModalOpen(false);
          setSelectedMissingRequest(null);
        }}
        footer={null}
        destroyOnHidden
        width={560}
      >
        {selectedMissingRequest && (
          <div style={{ paddingTop: 10 }}>
            <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '14px 16px', marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontWeight: 800, color: '#6E56CF' }}>{selectedMissingRequest.id}</span>
                <Tag color={selectedMissingRequest.status === 'Approved' ? 'green' : selectedMissingRequest.status === 'Rejected' ? 'red' : 'gold'}>
                  {selectedMissingRequest.status}
                </Tag>
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A' }}>
                {selectedMissingRequest.empName} ({selectedMissingRequest.empId}) &bull; {selectedMissingRequest.department}
              </div>
              <div style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>
                Attendance Date: <strong>{selectedMissingRequest.attendanceDate}</strong> &bull; Punch In: <strong>{selectedMissingRequest.actualPunchIn}</strong> &bull; Scheduled Out: <strong>{selectedMissingRequest.scheduledPunchOut}</strong>
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>
                Reason Category & Employee Explanation:
              </label>
              <div style={{ padding: '10px 14px', backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 8, fontSize: 12.5, color: '#92400E' }}>
                <strong>[{selectedMissingRequest.reasonCategory}]</strong> {selectedMissingRequest.explanation}
                {(selectedMissingRequest as any).attachmentUrl && (
                  <div style={{ marginTop: 8 }}>
                    <Button
                      size="small"
                      type="link"
                      onClick={async () => {
                        try {
                          const res = await apiClient.get(
                            `/attendance/missing-punch/${selectedMissingRequest.id}/attachment`,
                            { responseType: 'blob' },
                          );
                          const url = URL.createObjectURL(res.data);
                          window.open(url, '_blank', 'noopener,noreferrer');
                        } catch {
                          message.error('Failed to load attachment');
                        }
                      }}
                    >
                      View Attachment ({selectedMissingRequest.attachmentName || 'File'})
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {selectedMissingRequest.status === 'Pending HR Review' ? (
              <div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 6 }}>
                    Confirm Actual Punch Out Time:
                  </label>
                  <Select
                    style={{ width: '100%', height: 40 }}
                    value={hrReviewPunchOutTime}
                    onChange={setHrReviewPunchOutTime}
                    options={[
                      { value: '06:30 PM', label: '06:30 PM (Scheduled End)' },
                      { value: '07:00 PM', label: '07:00 PM (Grace Limit)' },
                      { value: '07:30 PM', label: '07:30 PM (+1 Hr Overtime)' },
                      { value: '08:00 PM', label: '08:00 PM (+1.5 Hrs Overtime)' },
                      { value: '08:30 PM', label: '08:30 PM (+2 Hrs Overtime)' },
                    ]}
                  />
                </div>

                <div style={{ marginBottom: 20 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#0F172A', display: 'block', marginBottom: 6 }}>
                    HR Approver Remarks:
                  </label>
                  <Input.TextArea
                    rows={2}
                    value={hrReviewRemarks}
                    onChange={(e) => setHrReviewRemarks(e.target.value)}
                    placeholder="Enter approval note or overtime policy clarification..."
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <Button
                    danger
                    onClick={() => handleHrRejectMissingPunch(selectedMissingRequest, hrReviewRemarks)}
                  >
                    Reject Request
                  </Button>
                  <Button
                    type="primary"
                    onClick={() => handleHrApproveMissingPunch(selectedMissingRequest, hrReviewPunchOutTime, hrReviewRemarks)}
                    style={{ backgroundColor: '#10B981', borderColor: '#10B981', fontWeight: 800 }}
                  >
                    Approve & Update Attendance
                  </Button>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ padding: '12px 14px', backgroundColor: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12.5 }}>
                  <div><strong>Reviewed By:</strong> {selectedMissingRequest.reviewedBy} on {selectedMissingRequest.reviewedAt}</div>
                  <div style={{ marginTop: 4 }}><strong>HR Remarks:</strong> {selectedMissingRequest.hrRemarks}</div>
                  {selectedMissingRequest.actualPunchOut && (
                    <div style={{ marginTop: 4 }}><strong>Confirmed Punch Out:</strong> {selectedMissingRequest.actualPunchOut}</div>
                  )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
                  <Button onClick={() => setIsHrMissingReviewModalOpen(false)}>Close</Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
