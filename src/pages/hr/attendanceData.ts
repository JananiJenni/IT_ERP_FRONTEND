export interface ShiftPolicy {
  id: string;
  name: string;
  code: string;
  startTime: string; // '09:00'
  endTime: string;   // '18:00'
  gracePeriodMins: number; // e.g. 15 mins
  breakDurationMins: number; // e.g. 60 mins
  halfDayHours: number; // e.g. 4.5 hrs
  fullDayHours: number; // e.g. 8.0 hrs
  weeklyOff: string[]; // e.g. ['Sunday']
  branch?: string;
  applicableDepartments?: string[];
  assignedEmployeesCount: number;
}

export type AttendanceStatus =
  | 'Present'
  | 'Late'
  | 'Half Day'
  | 'Absent'
  | 'On Leave'
  | 'Early Leave'
  | 'Weekly Off'
  | 'Holiday'
  | 'Work From Home';

export interface PunchSession {
  punchInTime: string; // ISO string
  punchOutTime?: string; // ISO string
  breakDurationMins: number;
  workingHours: number; // in hours
}

export interface AttendanceAuditLog {
  id: string;
  modifiedAt: string;
  modifiedBy: string;
  fieldChanged: string;
  previousValue: string;
  newValue: string;
  reason: string;
}

export type AttendanceEntryMethod = 'Manual HR' | 'Employee Punch' | 'Bulk HR' | 'Biometric' | 'Regularized';

export interface AttendanceRecord {
  id: string;
  empId: string;
  empName: string;
  department: string;
  branch: string;
  date: string; // YYYY-MM-DD
  shiftId: string;
  shiftName: string;
  punchIn: string; // '09:05 AM' or '--:--'
  punchOut: string; // '06:05 PM' or '--:--'
  punchInTimestamp?: string;
  punchOutTimestamp?: string;
  totalWorkingHours: number; // decimal hours
  netWorkingHours?: number; // after break deduction
  breakHours: number;
  status: AttendanceStatus;
  lateArrivalMins: number;
  earlyDepartureMins: number;
  overtimeHours: number;
  source: 'Web Punch' | 'Mobile Punch' | 'Biometric' | 'Regularized' | 'Manual HR' | 'Bulk HR';
  entryMethod: AttendanceEntryMethod;
  isRegularized?: boolean;
  notes?: string;
  auditTrail?: AttendanceAuditLog[];
  sessions: PunchSession[];
}

export interface RegularizationRequest {
  id: string;
  empId: string;
  empName: string;
  department: string;
  date: string;
  type: 'Missing Punch In' | 'Missing Punch Out' | 'Incorrect Attendance Time' | 'Full Day Regularization';
  originalPunchIn?: string;
  originalPunchOut?: string;
  requestedPunchIn: string;
  requestedPunchOut: string;
  reason: string;
  requestDate: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  reviewedBy?: string;
  reviewDate?: string;
  remarks?: string;
}

export type LeaveType =
  | 'Casual Leave'
  | 'Sick Leave'
  | 'Earned Leave'
  | 'Compensatory Off'
  | 'Loss of Pay (LOP)'
  | 'Maternity Leave'
  | 'Paternity Leave'
  | 'Unpaid Leave';

export interface LeaveBalanceItem {
  leaveType: LeaveType;
  code: string;
  annualQuota: number;
  used: number;
  pending: number;
  available: number;
}

export interface EmployeeLeaveBalance {
  empId: string;
  empName: string;
  balances: Record<string, LeaveBalanceItem>;
}

export interface LeaveRecord {
  id: string;
  empId: string;
  empName: string;
  department: string;
  leaveType: LeaveType;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  isHalfDay?: boolean;
  halfDaySession?: 'First Half' | 'Second Half';
  days: number;
  reason: string;
  appliedDate: string;
  reportingManager: string;
  contactDuringLeave?: string;
  supportingDocName?: string;
  status: 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
  reviewedBy?: string;
  reviewDate?: string;
  rejectionRemarks?: string;
}

export interface LeavePolicyConfig {
  id: string;
  leaveType: LeaveType;
  annualEntitlement: number;
  monthlyAccrual: number;
  carryForwardMax: number;
  maxConsecutiveDays: number;
  allowHalfDay: boolean;
  requiresDocumentAfterDays: number;
  isActive: boolean;
}

export interface HolidayItem {
  id: string;
  title: string;
  date: string;
  type: 'National' | 'State / Regional' | 'Optional';
}

export const INITIAL_HOLIDAYS: HolidayItem[] = [
  { id: 'h-1', title: 'New Year Day', date: '2026-01-01', type: 'National' },
  { id: 'h-2', title: 'Pongal / Makar Sankranti', date: '2026-01-14', type: 'State / Regional' },
  { id: 'h-3', title: 'Republic Day', date: '2026-01-26', type: 'National' },
  { id: 'h-4', title: 'Tamil New Year / Good Friday', date: '2026-04-14', type: 'State / Regional' },
  { id: 'h-5', title: 'May Day / Labor Day', date: '2026-05-01', type: 'National' },
  { id: 'h-6', title: 'Independence Day', date: '2026-08-15', type: 'National' },
  { id: 'h-7', title: 'Gandhi Jayanti', date: '2026-10-02', type: 'National' },
  { id: 'h-8', title: 'Deepavali Festival', date: '2026-11-08', type: 'National' },
  { id: 'h-9', title: 'Christmas Day', date: '2026-12-25', type: 'National' },
];

export const INITIAL_LEAVE_POLICIES: LeavePolicyConfig[] = [
  {
    id: 'POL-CL',
    leaveType: 'Casual Leave',
    annualEntitlement: 12,
    monthlyAccrual: 1,
    carryForwardMax: 0,
    maxConsecutiveDays: 3,
    allowHalfDay: true,
    requiresDocumentAfterDays: 3,
    isActive: true,
  },
  {
    id: 'POL-SL',
    leaveType: 'Sick Leave',
    annualEntitlement: 10,
    monthlyAccrual: 0.83,
    carryForwardMax: 5,
    maxConsecutiveDays: 7,
    allowHalfDay: true,
    requiresDocumentAfterDays: 2,
    isActive: true,
  },
  {
    id: 'POL-EL',
    leaveType: 'Earned Leave',
    annualEntitlement: 15,
    monthlyAccrual: 1.25,
    carryForwardMax: 30,
    maxConsecutiveDays: 15,
    allowHalfDay: false,
    requiresDocumentAfterDays: 5,
    isActive: true,
  },
  {
    id: 'POL-CO',
    leaveType: 'Compensatory Off',
    annualEntitlement: 5,
    monthlyAccrual: 0,
    carryForwardMax: 0,
    maxConsecutiveDays: 2,
    allowHalfDay: true,
    requiresDocumentAfterDays: 0,
    isActive: true,
  },
  {
    id: 'POL-LOP',
    leaveType: 'Loss of Pay (LOP)',
    annualEntitlement: 0,
    monthlyAccrual: 0,
    carryForwardMax: 0,
    maxConsecutiveDays: 30,
    allowHalfDay: true,
    requiresDocumentAfterDays: 1,
    isActive: true,
  },
  {
    id: 'POL-MAT',
    leaveType: 'Maternity Leave',
    annualEntitlement: 180,
    monthlyAccrual: 0,
    carryForwardMax: 0,
    maxConsecutiveDays: 180,
    allowHalfDay: false,
    requiresDocumentAfterDays: 1,
    isActive: true,
  },
  {
    id: 'POL-PAT',
    leaveType: 'Paternity Leave',
    annualEntitlement: 15,
    monthlyAccrual: 0,
    carryForwardMax: 0,
    maxConsecutiveDays: 15,
    allowHalfDay: false,
    requiresDocumentAfterDays: 1,
    isActive: true,
  },
];

export const INITIAL_EMPLOYEE_LEAVE_BALANCES: Record<string, EmployeeLeaveBalance> = {
  'EMP-001': {
    empId: 'EMP-001',
    empName: 'Janani',
    balances: {
      'Casual Leave': { leaveType: 'Casual Leave', code: 'CL', annualQuota: 12, used: 4, pending: 1, available: 7 },
      'Sick Leave': { leaveType: 'Sick Leave', code: 'SL', annualQuota: 10, used: 2, pending: 0, available: 8 },
      'Earned Leave': { leaveType: 'Earned Leave', code: 'EL', annualQuota: 15, used: 5, pending: 0, available: 10 },
      'Compensatory Off': { leaveType: 'Compensatory Off', code: 'Comp Off', annualQuota: 3, used: 1, pending: 0, available: 2 },
      'Loss of Pay (LOP)': { leaveType: 'Loss of Pay (LOP)', code: 'LOP', annualQuota: 0, used: 0, pending: 0, available: 0 },
    },
  },
  'EMP-002': {
    empId: 'EMP-002',
    empName: 'Suresh Kumar',
    balances: {
      'Casual Leave': { leaveType: 'Casual Leave', code: 'CL', annualQuota: 12, used: 5, pending: 0, available: 7 },
      'Sick Leave': { leaveType: 'Sick Leave', code: 'SL', annualQuota: 10, used: 3, pending: 0, available: 7 },
      'Earned Leave': { leaveType: 'Earned Leave', code: 'EL', annualQuota: 15, used: 4, pending: 0, available: 11 },
      'Compensatory Off': { leaveType: 'Compensatory Off', code: 'Comp Off', annualQuota: 2, used: 0, pending: 0, available: 2 },
      'Loss of Pay (LOP)': { leaveType: 'Loss of Pay (LOP)', code: 'LOP', annualQuota: 0, used: 0, pending: 0, available: 0 },
    },
  },
  'EMP-005': {
    empId: 'EMP-005',
    empName: 'Dinesh V.',
    balances: {
      'Casual Leave': { leaveType: 'Casual Leave', code: 'CL', annualQuota: 12, used: 6, pending: 0, available: 6 },
      'Sick Leave': { leaveType: 'Sick Leave', code: 'SL', annualQuota: 10, used: 1, pending: 0, available: 9 },
      'Earned Leave': { leaveType: 'Earned Leave', code: 'EL', annualQuota: 15, used: 2, pending: 0, available: 13 },
      'Compensatory Off': { leaveType: 'Compensatory Off', code: 'Comp Off', annualQuota: 1, used: 0, pending: 0, available: 1 },
      'Loss of Pay (LOP)': { leaveType: 'Loss of Pay (LOP)', code: 'LOP', annualQuota: 0, used: 0, pending: 0, available: 0 },
    },
  },
};

export const INITIAL_SHIFTS: ShiftPolicy[] = [
  {
    id: 'SHIFT-GEN',
    name: 'General Day Shift',
    code: 'GS-0900',
    startTime: '09:00',
    endTime: '18:00',
    gracePeriodMins: 15,
    breakDurationMins: 60,
    halfDayHours: 4.5,
    fullDayHours: 8.0,
    weeklyOff: ['Sunday'],
    branch: 'Chennai HQ',
    applicableDepartments: ['Executive Management', 'Human Resources', 'Accounts & Finance', 'Service Contracts'],
    assignedEmployeesCount: 18,
  },
  {
    id: 'SHIFT-MORN',
    name: 'Morning Field Shift',
    code: 'MS-0730',
    startTime: '07:30',
    endTime: '16:30',
    gracePeriodMins: 10,
    breakDurationMins: 60,
    halfDayHours: 4.5,
    fullDayHours: 8.0,
    weeklyOff: ['Sunday'],
    branch: 'Coimbatore Hub',
    applicableDepartments: ['Field Services', 'Technical Dispatch'],
    assignedEmployeesCount: 8,
  },
  {
    id: 'SHIFT-EVE',
    name: 'Evening Support Shift',
    code: 'ES-1300',
    startTime: '13:00',
    endTime: '22:00',
    gracePeriodMins: 15,
    breakDurationMins: 60,
    halfDayHours: 4.5,
    fullDayHours: 8.0,
    weeklyOff: ['Monday'],
    branch: 'Chennai HQ',
    applicableDepartments: ['Field Services', 'Service Contracts'],
    assignedEmployeesCount: 6,
  },
  {
    id: 'SHIFT-NIGHT',
    name: 'Night Dispatch Shift',
    code: 'NS-2100',
    startTime: '21:00',
    endTime: '06:00',
    gracePeriodMins: 10,
    breakDurationMins: 60,
    halfDayHours: 4.5,
    fullDayHours: 8.0,
    weeklyOff: ['Sunday'],
    branch: 'Madurai Depot',
    applicableDepartments: ['Technical Dispatch'],
    assignedEmployeesCount: 4,
  },
];

export const INITIAL_APPROVED_LEAVES: LeaveRecord[] = [
  {
    id: 'LR-101',
    empId: 'EMP-005',
    empName: 'Dinesh V.',
    department: 'Technical Dispatch',
    leaveType: 'Casual Leave',
    startDate: '2026-11-24',
    endDate: '2026-11-25',
    days: 2,
    status: 'Approved',
    reason: 'Family emergency / personal commitment',
    appliedDate: '2026-11-20',
    reportingManager: 'Murugan Pillai (VP Operations)',
  },
  {
    id: 'LR-103',
    empId: 'EMP-007',
    empName: 'Pooja Hegde',
    department: 'Quality Assurance',
    leaveType: 'Sick Leave',
    startDate: '2026-11-24',
    endDate: '2026-11-24',
    days: 1,
    status: 'Approved',
    reason: 'Medical rest & doctor checkup',
    appliedDate: '2026-11-23',
    reportingManager: 'Murugan Pillai (VP Operations)',
  },
];

export const INITIAL_ATTENDANCE_RECORDS: AttendanceRecord[] = [
  {
    id: 'ATT-2026-1124-001',
    empId: 'EMP-001',
    empName: 'Janani',
    department: 'Executive Management',
    branch: 'Chennai HQ',
    date: '2026-11-24',
    shiftId: 'SHIFT-GEN',
    shiftName: 'General Day Shift',
    punchIn: '08:55 AM',
    punchOut: '--:--',
    punchInTimestamp: '2026-11-24T08:55:00',
    totalWorkingHours: 2.1,
    netWorkingHours: 2.1,
    breakHours: 0.0,
    status: 'Present',
    lateArrivalMins: 0,
    earlyDepartureMins: 0,
    overtimeHours: 0,
    source: 'Web Punch',
    entryMethod: 'Employee Punch',
    sessions: [
      {
        punchInTime: '2026-11-24T08:55:00',
        breakDurationMins: 0,
        workingHours: 2.1,
      },
    ],
  },
  {
    id: 'ATT-2026-1124-002',
    empId: 'EMP-002',
    empName: 'Suresh Kumar',
    department: 'Service Contracts',
    branch: 'Chennai HQ',
    date: '2026-11-24',
    shiftId: 'SHIFT-GEN',
    shiftName: 'General Day Shift',
    punchIn: '09:35 AM',
    punchOut: '--:--',
    punchInTimestamp: '2026-11-24T09:35:00',
    totalWorkingHours: 1.4,
    netWorkingHours: 1.4,
    breakHours: 0.0,
    status: 'Late',
    lateArrivalMins: 20,
    earlyDepartureMins: 0,
    overtimeHours: 0,
    source: 'Web Punch',
    entryMethod: 'Employee Punch',
    sessions: [
      {
        punchInTime: '2026-11-24T09:35:00',
        breakDurationMins: 0,
        workingHours: 1.4,
      },
    ],
  },
  {
    id: 'ATT-2026-1124-003',
    empId: 'EMP-003',
    empName: 'Murugan K.',
    department: 'Field Services',
    branch: 'Coimbatore Hub',
    date: '2026-11-24',
    shiftId: 'SHIFT-MORN',
    shiftName: 'Morning Field Shift',
    punchIn: '07:28 AM',
    punchOut: '--:--',
    punchInTimestamp: '2026-11-24T07:28:00',
    totalWorkingHours: 3.5,
    netWorkingHours: 3.5,
    breakHours: 0.0,
    status: 'Present',
    lateArrivalMins: 0,
    earlyDepartureMins: 0,
    overtimeHours: 0,
    source: 'Biometric',
    entryMethod: 'Employee Punch',
    sessions: [
      {
        punchInTime: '2026-11-24T07:28:00',
        breakDurationMins: 0,
        workingHours: 3.5,
      },
    ],
  },
  {
    id: 'ATT-2026-1124-004',
    empId: 'EMP-004',
    empName: 'Ananya Sharma',
    department: 'Human Resources',
    branch: 'Chennai HQ',
    date: '2026-11-24',
    shiftId: 'SHIFT-GEN',
    shiftName: 'General Day Shift',
    punchIn: '09:00 AM',
    punchOut: '06:00 PM',
    punchInTimestamp: '2026-11-24T09:00:00',
    punchOutTimestamp: '2026-11-24T18:00:00',
    totalWorkingHours: 9.0,
    netWorkingHours: 8.0,
    breakHours: 1.0,
    status: 'Present',
    lateArrivalMins: 0,
    earlyDepartureMins: 0,
    overtimeHours: 0,
    source: 'Manual HR',
    entryMethod: 'Manual HR',
    notes: 'Marked manually by HR on site duty',
    auditTrail: [
      {
        id: 'aud-001',
        modifiedAt: '2026-11-24 09:15 AM',
        modifiedBy: 'Kavitha Balakrishnan (HR Lead)',
        fieldChanged: 'Status & Punch Times',
        previousValue: 'Not Marked',
        newValue: 'Present (09:00 AM - 06:00 PM)',
        reason: 'HR onsite training session without biometric device',
      },
    ],
    sessions: [
      {
        punchInTime: '2026-11-24T09:00:00',
        punchOutTime: '2026-11-24T18:00:00',
        breakDurationMins: 60,
        workingHours: 8.0,
      },
    ],
  },
  {
    id: 'ATT-2026-1124-005',
    empId: 'EMP-005',
    empName: 'Dinesh V.',
    department: 'Technical Dispatch',
    branch: 'Madurai Depot',
    date: '2026-11-24',
    shiftId: 'SHIFT-NIGHT',
    shiftName: 'Night Dispatch Shift',
    punchIn: '--:--',
    punchOut: '--:--',
    totalWorkingHours: 0,
    netWorkingHours: 0,
    breakHours: 0,
    status: 'On Leave',
    lateArrivalMins: 0,
    earlyDepartureMins: 0,
    overtimeHours: 0,
    source: 'Regularized',
    entryMethod: 'Manual HR',
    notes: 'Approved Casual Leave (Family Emergency)',
    sessions: [],
  },
  {
    id: 'ATT-2026-1124-006',
    empId: 'EMP-006',
    empName: 'Karthik Raja',
    department: 'Accounts & Finance',
    branch: 'Chennai HQ',
    date: '2026-11-24',
    shiftId: 'SHIFT-GEN',
    shiftName: 'General Day Shift',
    punchIn: '--:--',
    punchOut: '--:--',
    totalWorkingHours: 0,
    netWorkingHours: 0,
    breakHours: 0,
    status: 'Absent',
    lateArrivalMins: 0,
    earlyDepartureMins: 0,
    overtimeHours: 0,
    source: 'Manual HR',
    entryMethod: 'Manual HR',
    notes: 'Uninformed absence - follow up initiated',
    sessions: [],
  },
];

export const INITIAL_REGULARIZATIONS: RegularizationRequest[] = [
  {
    id: 'REG-2026-001',
    empId: 'EMP-002',
    empName: 'Suresh Kumar',
    department: 'Service Contracts',
    date: '2026-11-21',
    type: 'Missing Punch Out',
    requestedPunchIn: '09:00 AM',
    requestedPunchOut: '06:15 PM',
    reason: 'Attended on-site client audit at Sriperumbudur and could not punch out at HQ portal.',
    requestDate: '2026-11-22',
    status: 'Pending',
  },
  {
    id: 'REG-2026-002',
    empId: 'EMP-003',
    empName: 'Murugan K.',
    department: 'Field Services',
    date: '2026-11-20',
    type: 'Incorrect Attendance Time',
    requestedPunchIn: '08:30 AM',
    requestedPunchOut: '05:45 PM',
    reason: 'Biometric device network connectivity timeout registered incorrect punch-in timestamp.',
    requestDate: '2026-11-21',
    status: 'Approved',
    reviewedBy: 'Ananya Sharma (HR)',
    reviewDate: '2026-11-21',
    remarks: 'Verified with site supervisor field entry register.',
  },
];

// -------------------------------------------------------------
// Daily Manual Worker / Employee Attendance (Site & Trade based)
// -------------------------------------------------------------
export interface DailyManualAttendanceItem {
  id: string;
  workerId: string;       // e.g. 'GR-WRK-012'
  workerName: string;     // e.g. 'Mani'
  siteName: string;       // e.g. 'Mr.Jagadesh Project'
  siteCode: string;       // e.g. 'GR-SITE-07'
  siteStage?: string;     // e.g. 'Final'
  trade: string;          // e.g. 'TAMIL MASON', 'TAMIL HELPER', 'SIDHU HINDI TEAM MASON'
  dailyWage: number;      // e.g. 1200
  status: 'PRESENT' | 'ABSENT' | 'HALF DAY';
  overtimeHours: number;  // e.g. 0 or 4
  overtimeWage: number;   // e.g. 0 or 525
  isNightShift: boolean;  // 2x night shift multiplier
  supervisor: string;     // e.g. 'Mr.Subash', 'Muthamizh'
  date: string;           // '2026-11-24'
}

export const INITIAL_MANUAL_WORKERS: DailyManualAttendanceItem[] = [
  {
    id: 'DMA-001',
    workerId: 'GR-WRK-012',
    workerName: 'Mani',
    siteName: 'Mr.Jagadesh Project',
    siteCode: 'GR-SITE-07',
    siteStage: 'Final',
    trade: 'TAMIL MASON',
    dailyWage: 1200,
    status: 'PRESENT',
    overtimeHours: 0,
    overtimeWage: 0,
    isNightShift: false,
    supervisor: 'Mr.Subash',
    date: '2026-11-24',
  },
  {
    id: 'DMA-002',
    workerId: 'GR-WRK-017',
    workerName: 'Mathi',
    siteName: 'Mr.Jagadesh Project',
    siteCode: 'GR-SITE-07',
    siteStage: 'Final',
    trade: 'TAMIL MASON',
    dailyWage: 1200,
    status: 'PRESENT',
    overtimeHours: 0,
    overtimeWage: 0,
    isNightShift: false,
    supervisor: 'Mr.Subash',
    date: '2026-11-24',
  },
  {
    id: 'DMA-003',
    workerId: 'GR-WRK-065',
    workerName: 'Anifa',
    siteName: 'Mr.Jagadesh Project',
    siteCode: 'GR-SITE-07',
    siteStage: 'Final',
    trade: 'TAMIL HELPER',
    dailyWage: 900,
    status: 'PRESENT',
    overtimeHours: 0,
    overtimeWage: 0,
    isNightShift: false,
    supervisor: 'Mr.Subash',
    date: '2026-11-24',
  },
  {
    id: 'DMA-004',
    workerId: 'GR-WRK-066',
    workerName: 'Srinivasan',
    siteName: 'Mr.Jagadesh Project',
    siteCode: 'GR-SITE-07',
    siteStage: 'Final',
    trade: 'TAMIL HELPER',
    dailyWage: 900,
    status: 'PRESENT',
    overtimeHours: 0,
    overtimeWage: 0,
    isNightShift: false,
    supervisor: 'Mr.Subash',
    date: '2026-11-24',
  },
  {
    id: 'DMA-005',
    workerId: 'GR-WRK-212',
    workerName: 'Vijaya',
    siteName: 'Mr.Jagadesh Project',
    siteCode: 'GR-SITE-07',
    siteStage: 'Final',
    trade: 'TAMIL WOMEN MAZDOOR',
    dailyWage: 700,
    status: 'PRESENT',
    overtimeHours: 0,
    overtimeWage: 0,
    isNightShift: false,
    supervisor: 'Mr.Subash',
    date: '2026-11-24',
  },
  {
    id: 'DMA-006',
    workerId: 'GR-WRK-118',
    workerName: 'samim',
    siteName: 'Mrs.Anbarasu Project',
    siteCode: 'GR-SITE-06',
    siteStage: 'Final',
    trade: 'SIDHU HINDI TEAM MASON',
    dailyWage: 1050,
    status: 'PRESENT',
    overtimeHours: 4,
    overtimeWage: 525,
    isNightShift: true,
    supervisor: 'Muthamizh',
    date: '2026-11-24',
  },
  {
    id: 'DMA-007',
    workerId: 'GR-WRK-251',
    workerName: 'Kismat khan',
    siteName: 'Mrs.Anbarasu Project',
    siteCode: 'GR-SITE-06',
    siteStage: 'Final',
    trade: 'SIDHU HINDI TEAM HELPER',
    dailyWage: 800,
    status: 'PRESENT',
    overtimeHours: 4,
    overtimeWage: 400,
    isNightShift: true,
    supervisor: 'Muthamizh',
    date: '2026-11-24',
  },
  {
    id: 'DMA-008',
    workerId: 'GR-WRK-253',
    workerName: 'Rasal SK',
    siteName: 'Mrs.Anbarasu Project',
    siteCode: 'GR-SITE-06',
    siteStage: 'Final',
    trade: 'SIDHU HINDI TEAM HELPER',
    dailyWage: 800,
    status: 'PRESENT',
    overtimeHours: 4,
    overtimeWage: 400,
    isNightShift: true,
    supervisor: 'Muthamizh',
    date: '2026-11-24',
  },
  {
    id: 'DMA-009',
    workerId: 'GR-WRK-247',
    workerName: 'Doulat',
    siteName: 'Mrs.Anbarasu Project',
    siteCode: 'GR-SITE-06',
    siteStage: 'Final',
    trade: 'SIDHU HINDI TEAM HELPER',
    dailyWage: 800,
    status: 'PRESENT',
    overtimeHours: 4,
    overtimeWage: 400,
    isNightShift: true,
    supervisor: 'Muthamizh',
    date: '2026-11-24',
  },
  {
    id: 'DMA-010',
    workerId: 'GR-WRK-088',
    workerName: 'Ramasamy K.',
    siteName: 'Grand City Commercial Hub',
    siteCode: 'GR-SITE-02',
    siteStage: 'Structure',
    trade: 'CENTERING',
    dailyWage: 1100,
    status: 'PRESENT',
    overtimeHours: 0,
    overtimeWage: 0,
    isNightShift: false,
    supervisor: 'Mr.Subash',
    date: '2026-11-24',
  },
  {
    id: 'DMA-011',
    workerId: 'GR-WRK-092',
    workerName: 'Murugesan V.',
    siteName: 'Grand City Commercial Hub',
    siteCode: 'GR-SITE-02',
    siteStage: 'Structure',
    trade: 'CENTERING',
    dailyWage: 1100,
    status: 'PRESENT',
    overtimeHours: 0,
    overtimeWage: 0,
    isNightShift: false,
    supervisor: 'Mr.Subash',
    date: '2026-11-24',
  },
  {
    id: 'DMA-012',
    workerId: 'GR-WRK-104',
    workerName: 'Chinnathambi P.',
    siteName: 'Thiyagadurugam Housing Block',
    siteCode: 'GR-SITE-04',
    siteStage: 'Finishing',
    trade: 'THIYAGADURUGAM MASON',
    dailyWage: 1150,
    status: 'PRESENT',
    overtimeHours: 0,
    overtimeWage: 0,
    isNightShift: false,
    supervisor: 'Muthamizh',
    date: '2026-11-24',
  },
  {
    id: 'DMA-013',
    workerId: 'GR-WRK-105',
    workerName: 'Velu M.',
    siteName: 'Thiyagadurugam Housing Block',
    siteCode: 'GR-SITE-04',
    siteStage: 'Finishing',
    trade: 'THIYAGADURUGAM MASON',
    dailyWage: 1150,
    status: 'PRESENT',
    overtimeHours: 0,
    overtimeWage: 0,
    isNightShift: false,
    supervisor: 'Muthamizh',
    date: '2026-11-24',
  },
  {
    id: 'DMA-014',
    workerId: 'GR-WRK-106',
    workerName: 'Selvi K.',
    siteName: 'Thiyagadurugam Housing Block',
    siteCode: 'GR-SITE-04',
    siteStage: 'Finishing',
    trade: 'THIYAGADURUGAM WOMEN MAZDOOR',
    dailyWage: 750,
    status: 'PRESENT',
    overtimeHours: 0,
    overtimeWage: 0,
    isNightShift: false,
    supervisor: 'Muthamizh',
    date: '2026-11-24',
  },
  {
    id: 'DMA-015',
    workerId: 'GR-WRK-107',
    workerName: 'Vasanthi S.',
    siteName: 'Thiyagadurugam Housing Block',
    siteCode: 'GR-SITE-04',
    siteStage: 'Finishing',
    trade: 'THIYAGADURUGAM WOMEN MAZDOOR',
    dailyWage: 750,
    status: 'PRESENT',
    overtimeHours: 0,
    overtimeWage: 0,
    isNightShift: false,
    supervisor: 'Muthamizh',
    date: '2026-11-24',
  },
];

export interface CompanyEmployeeMeta {
  id: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  branch: string;
  assignedShiftId: string;
  status: 'Active' | 'On Leave' | 'Inactive';
}

export const COMPANY_EMPLOYEES_ROSTER: CompanyEmployeeMeta[] = [
  { id: 'EMP-001', name: 'Janani', email: 'janani@abctraders.com', department: 'Executive Management', designation: 'General Manager', branch: 'Chennai HQ', assignedShiftId: 'SHIFT-GEN', status: 'Active' },
  { id: 'EMP-002', name: 'Suresh Kumar', email: 'suresh@abctraders.com', department: 'Service Contracts', designation: 'Senior Service Manager', branch: 'Chennai HQ', assignedShiftId: 'SHIFT-GEN', status: 'Active' },
  { id: 'EMP-003', name: 'Murugan K.', email: 'murugan@abctraders.com', department: 'Field Services', designation: 'Lead Field Engineer', branch: 'Coimbatore Hub', assignedShiftId: 'SHIFT-MORN', status: 'Active' },
  { id: 'EMP-004', name: 'Ananya Sharma', email: 'ananya@abctraders.com', department: 'Human Resources', designation: 'HR Specialist', branch: 'Chennai HQ', assignedShiftId: 'SHIFT-GEN', status: 'Active' },
  { id: 'EMP-005', name: 'Dinesh V.', email: 'dinesh@abctraders.com', department: 'Technical Dispatch', designation: 'Hydraulics Specialist', branch: 'Madurai Depot', assignedShiftId: 'SHIFT-NIGHT', status: 'On Leave' },
  { id: 'EMP-006', name: 'Karthik Raja', email: 'karthik@abctraders.com', department: 'Accounts & Finance', designation: 'Senior Accountant', branch: 'Chennai HQ', assignedShiftId: 'SHIFT-GEN', status: 'Active' },
  { id: 'EMP-007', name: 'Pooja Hegde', email: 'pooja@abctraders.com', department: 'Quality Assurance', designation: 'QA Lead', branch: 'Chennai HQ', assignedShiftId: 'SHIFT-GEN', status: 'Active' },
  { id: 'EMP-008', name: 'Vigneshwaran P.', email: 'vignesh@abctraders.com', department: 'Operations & Maintenance', designation: 'Plant Supervisor', branch: 'Coimbatore Hub', assignedShiftId: 'SHIFT-MORN', status: 'Active' },
];

export const ALL_TRADES_LIST = [
  'BAR BENDER',
  'CARPENTER',
  'CENTERING',
  'DEVA HINDI TEAM HELPER',
  'DEVA HINDI TEAM MASON',
  'ELECTRICIAN',
  'FITTER',
  'HINDI MASON D',
  'LABOUR',
  'MASON',
  'MASON CATEGORY-1',
  'MAZDOOR',
  'PAINTER',
  'PAINTER HINDI',
  'PLUMBER',
  'SIDHU HINDI TEAM HELPER',
  'SIDHU HINDI TEAM MASON',
  'TAMIL HELPER',
  'TAMIL MASON',
  'TAMIL WOMEN MAZDOOR',
  'THIYAGADURUGAM HELPER',
  'THIYAGADURUGAM MASON',
  'THIYAGADURUGAM WOMEN MAZDOOR',
  'WAJIR TEAM HELPER',
  'WAJIR TEAM MASON',
];

/**
 * Helper to calculate shift punctuality, grace period, and status
 */
export function calculateShiftPunctuality(
  punchInTimeHHMM: string,
  shift: ShiftPolicy
): { status: AttendanceStatus; lateMins: number } {
  const [inH, inM] = punchInTimeHHMM.split(':').map(Number);
  const [shiftH, shiftM] = shift.startTime.split(':').map(Number);

  const inTotalMins = inH * 60 + inM;
  const shiftTotalMins = shiftH * 60 + shiftM;
  const graceLimitMins = shiftTotalMins + (shift.gracePeriodMins || 15);

  if (inTotalMins <= shiftTotalMins) {
    return { status: 'Present', lateMins: 0 };
  } else if (inTotalMins <= graceLimitMins) {
    return { status: 'Present', lateMins: inTotalMins - shiftTotalMins };
  } else {
    return { status: 'Late', lateMins: inTotalMins - shiftTotalMins };
  }
}

/**
 * Calculate net working hours and overtime
 */
export function calculateWorkingAndOvertime(
  punchInIso: string,
  punchOutIso: string,
  shift: ShiftPolicy
): { totalHours: number; netHours: number; breakHours: number; overtimeHours: number } {
  const start = new Date(punchInIso).getTime();
  const end = new Date(punchOutIso).getTime();
  const diffHours = Math.max(0, (end - start) / (1000 * 3600));

  const breakHours = (shift.breakDurationMins || 60) / 60;
  const netHours = Math.max(0, diffHours > breakHours ? diffHours - breakHours : diffHours);
  const fullDay = shift.fullDayHours || 8.0;
  const overtimeHours = netHours > fullDay ? Math.round((netHours - fullDay) * 10) / 10 : 0;

  return {
    totalHours: Math.round(diffHours * 10) / 10,
    netHours: Math.round(netHours * 10) / 10,
    breakHours,
    overtimeHours,
  };
}

