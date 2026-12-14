// ============================================================================
// COMPLETE EMPLOYEE TASK MANAGEMENT & COMMUNICATION STORE
// Connected with Employee Management, HR, Attendance, Gmail & Notifications
// ============================================================================

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type TaskStatus =
  | 'Assigned'
  | 'Accepted'
  | 'In Progress'
  | 'On Hold'
  | 'Submitted for Review'
  | 'Revision Required'
  | 'Completed'
  | 'Cancelled';

export type QueryCategory =
  | 'Task Clarification'
  | 'Technical Issue'
  | 'Requirement Doubt'
  | 'Access / Permission Issue'
  | 'Dependency Issue'
  | 'Other';

export type QueryStatus =
  | 'Open'
  | 'Awaiting Response'
  | 'Replied'
  | 'In Discussion'
  | 'Resolved'
  | 'Reopened';

export interface TaskAttachment {
  name: string;
  size: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface TaskChecklistItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskAuditLog {
  id: string;
  action: string;
  performedBy: string;
  timestamp: string;
  details?: string;
}

export interface TaskQueryMessage {
  id: string;
  senderRole: 'Employee' | 'Manager' | 'HR';
  senderName: string;
  senderEmail: string;
  timestamp: string;
  message: string;
  attachmentName?: string;
}

export interface TaskQueryItem {
  id: string;
  queryCode: string;
  taskId: string;
  taskTitle: string;
  empId: string;
  empName: string;
  empEmail: string;
  subject: string;
  description: string;
  category: QueryCategory;
  priority: TaskPriority;
  status: QueryStatus;
  raisedAt: string;
  resolvedAt?: string;
  messages: TaskQueryMessage[];
}

export interface UniversalTaskItem {
  id: string;
  taskId: string; // e.g. TSK-2026-101
  title: string;
  description: string;
  projectName: string;
  department: string;
  assignedBy: string;
  assignedByEmail: string;
  assignedToId: string;
  assignedToName: string;
  assignedToEmail: string; // Employee Gmail
  startDate: string;
  dueDate: string;
  priority: TaskPriority;
  status: TaskStatus;
  estimatedHours: number;
  actualHoursSpent: number;
  progressPercent: number;
  taskCategory: string;
  instructions?: string;
  dependencies?: string;
  checklist: TaskChecklistItem[];
  attachments: TaskAttachment[];
  reviewFeedback?: string;
  revisionReason?: string;
  submittedAt?: string;
  completedAt?: string;
  isTimerRunning?: boolean;
  timerStartedAt?: string;
  timerSeconds?: number;
  pauseCount?: number;
  totalPausedSeconds?: number;
  timerStartTimestamp?: number;
  queries: TaskQueryItem[];
  auditLogs: TaskAuditLog[];
}

export const INITIAL_UNIVERSAL_TASKS: UniversalTaskItem[] = [
  {
    id: 'TSK-INT-001',
    taskId: 'TSK-2026-101',
    title: 'Prepare ERP Product & AMC Commercial Proposals for Tata Steel',
    description: 'Finalize enterprise pricing, multi-tier AMC maintenance models, and customer discount margins for Tata Steel Processing Ltd.',
    projectName: 'Tata Steel ERP Modernization',
    department: 'Executive Management',
    assignedBy: 'HR Director',
    assignedByEmail: 'hr@abctraders.com',
    assignedToId: 'EMP-001',
    assignedToName: 'Janani',
    assignedToEmail: 'janani@gmail.com',
    startDate: '2026-11-24',
    dueDate: '2026-11-28',
    priority: 'High',
    status: 'In Progress',
    estimatedHours: 16,
    actualHoursSpent: 9.5,
    progressPercent: 65,
    taskCategory: 'Commercial & Proposals',
    instructions: 'Refer to Master Product Price List and incorporate 18% standard GST for software licenses.',
    dependencies: 'Q4 Pricing Benchmarks from Finance Desk',
    checklist: [
      { id: 'c1', title: 'Compile software module line items', completed: true },
      { id: 'c2', title: 'Verify AMC terms with Service Engineering', completed: true },
      { id: 'c3', title: 'Draft payment milestone schedule', completed: false },
      { id: 'c4', title: 'Submit for Managing Director signoff', completed: false },
    ],
    attachments: [
      { name: 'Tata_Steel_Scope_v2.pdf', size: '2.4 MB', uploadedAt: '2026-11-24 10:15 AM', uploadedBy: 'HR Director' },
      { name: 'Pricing_Matrix_Q4.xlsx', size: '640 KB', uploadedAt: '2026-11-25 02:20 PM', uploadedBy: 'Janani' },
    ],
    queries: [
      {
        id: 'QRY-101',
        queryCode: 'QRY-2026-01',
        taskId: 'TSK-2026-101',
        taskTitle: 'Prepare ERP Product & AMC Commercial Proposals for Tata Steel',
        empId: 'EMP-001',
        empName: 'Janani',
        empEmail: 'janani@gmail.com',
        subject: 'Clarification regarding GST Rate for AMC Software Maintenance',
        description: 'Should the 18% GST rate apply to both software license and annual on-site maintenance services?',
        category: 'Task Clarification',
        priority: 'High',
        status: 'Replied',
        raisedAt: '2026-11-25 11:30 AM',
        messages: [
          {
            id: 'm1',
            senderRole: 'Employee',
            senderName: 'Janani',
            senderEmail: 'janani@gmail.com',
            timestamp: '2026-11-25 11:30 AM',
            message: 'Sir, for the Tata Steel AMC contract, does the standard 18% GST apply for software licenses SAC 997331 as well as on-site engineering SLA?',
          },
          {
            id: 'm2',
            senderRole: 'Manager',
            senderName: 'HR Director',
            senderEmail: 'hr@abctraders.com',
            timestamp: '2026-11-25 11:45 AM',
            message: 'Yes, both software licenses and IT technical support/AMC are taxed at 18% standard GST. Please draft the quote accordingly.',
          },
        ],
      },
    ],
    auditLogs: [
      { id: 'a1', action: 'Task Created & Assigned', performedBy: 'HR Director', timestamp: '2026-11-24 09:30 AM', details: 'Assigned to Janani via Gmail' },
      { id: 'a2', action: 'Task Accepted', performedBy: 'Janani', timestamp: '2026-11-24 09:45 AM' },
      { id: 'a3', action: 'Status Changed to In Progress', performedBy: 'Janani', timestamp: '2026-11-24 10:00 AM' },
      { id: 'a4', action: 'Progress Updated to 65%', performedBy: 'Janani', timestamp: '2026-11-25 04:30 PM' },
    ],
  },
  {
    id: 'TSK-INT-002',
    taskId: 'TSK-2026-102',
    title: 'Dispatch Senior Field Engineer for Lucas TVS Emergency Breakdown',
    description: 'Coordinate PLC controller calibration and actuator valve replacement at Lucas TVS Maraimalai Nagar plant.',
    projectName: 'Lucas TVS On-Site AMC Support',
    department: 'Service Contracts',
    assignedBy: 'Operations Lead',
    assignedByEmail: 'ops@abctraders.com',
    assignedToId: 'EMP-002',
    assignedToName: 'Suresh Kumar',
    assignedToEmail: 'suresh@gmail.com',
    startDate: '2026-11-25',
    dueDate: '2026-11-26',
    priority: 'Critical',
    status: 'In Progress',
    estimatedHours: 8,
    actualHoursSpent: 5.0,
    progressPercent: 50,
    taskCategory: 'Field Support',
    checklist: [
      { id: 'c1', title: 'Collect PLC calibration toolkit from store', completed: true },
      { id: 'c2', title: 'Perform on-site diagnostic and replace actuator', completed: false },
      { id: 'c3', title: 'Obtain customer physical service ticket signature', completed: false },
    ],
    attachments: [
      { name: 'Breakdown_Report_LucasTVS.pdf', size: '1.2 MB', uploadedAt: '2026-11-25 09:00 AM', uploadedBy: 'Operations Lead' },
    ],
    queries: [],
    auditLogs: [
      { id: 'a1', action: 'Task Created & Dispatched', performedBy: 'Operations Lead', timestamp: '2026-11-25 08:30 AM', details: 'Notification sent to suresh@gmail.com' },
      { id: 'a2', action: 'Task Accepted', performedBy: 'Suresh Kumar', timestamp: '2026-11-25 09:10 AM' },
    ],
  },
  {
    id: 'TSK-INT-003',
    taskId: 'TSK-2026-103',
    title: 'Perform Hydraulic Seal Kit Calibration & Quality Inspection',
    description: 'Inspect received batch of 40mm and 45mm high-temp hydraulic seal kits before transfer to finished goods store.',
    projectName: 'Vendor Quality Assurance Q4',
    department: 'Field Services',
    assignedBy: 'HR Admin',
    assignedByEmail: 'hr@abctraders.com',
    assignedToId: 'EMP-003',
    assignedToName: 'Murugan K.',
    assignedToEmail: 'murugan@gmail.com',
    startDate: '2026-11-23',
    dueDate: '2026-11-25',
    priority: 'High',
    status: 'Submitted for Review',
    estimatedHours: 12,
    actualHoursSpent: 11.5,
    progressPercent: 100,
    taskCategory: 'Quality Control',
    checklist: [
      { id: 'c1', title: 'Sample 50 units for dimension check', completed: true },
      { id: 'c2', title: 'Perform temperature stress test at 120°C', completed: true },
      { id: 'c3', title: 'Upload QC certificate', completed: true },
    ],
    attachments: [
      { name: 'QC_Seal_Kits_Pass_Cert.pdf', size: '890 KB', uploadedAt: '2026-11-25 03:00 PM', uploadedBy: 'Murugan K.' },
    ],
    submittedAt: '2026-11-25 03:15 PM',
    queries: [],
    auditLogs: [
      { id: 'a1', action: 'Task Created', performedBy: 'HR Admin', timestamp: '2026-11-23 10:00 AM' },
      { id: 'a2', action: 'Accepted & Started', performedBy: 'Murugan K.', timestamp: '2026-11-23 10:30 AM' },
      { id: 'a3', action: 'Submitted for Manager Review', performedBy: 'Murugan K.', timestamp: '2026-11-25 03:15 PM' },
    ],
  },
  {
    id: 'TSK-INT-004',
    taskId: 'TSK-2026-104',
    title: 'Compile Semi-Annual Employee Appraisals & Skill Matrix',
    description: 'Audit employee performance reviews, attendance records, and project completion rates for November HR cycle.',
    projectName: 'HR Annual Audit',
    department: 'Human Resources',
    assignedBy: 'Managing Director',
    assignedByEmail: 'md@abctraders.com',
    assignedToId: 'EMP-004',
    assignedToName: 'Ananya Sharma',
    assignedToEmail: 'ananya@gmail.com',
    startDate: '2026-11-15',
    dueDate: '2026-11-24',
    priority: 'Medium',
    status: 'Completed',
    estimatedHours: 20,
    actualHoursSpent: 18.0,
    progressPercent: 100,
    taskCategory: 'HR Operations',
    checklist: [
      { id: 'c1', title: 'Collect manager appraisal forms', completed: true },
      { id: 'c2', title: 'Verify training hours', completed: true },
      { id: 'c3', title: 'Finalize summary report', completed: true },
    ],
    attachments: [
      { name: 'Appraisal_Summary_Nov2026.xlsx', size: '1.8 MB', uploadedAt: '2026-11-24 04:00 PM', uploadedBy: 'Ananya Sharma' },
    ],
    completedAt: '2026-11-24 05:00 PM',
    queries: [],
    auditLogs: [
      { id: 'a1', action: 'Task Created', performedBy: 'Managing Director', timestamp: '2026-11-15 09:00 AM' },
      { id: 'a2', action: 'Submitted for Review', performedBy: 'Ananya Sharma', timestamp: '2026-11-24 04:15 PM' },
      { id: 'a3', action: 'Approved & Completed', performedBy: 'Managing Director', timestamp: '2026-11-24 05:00 PM' },
    ],
  },
  {
    id: 'TSK-INT-005',
    taskId: 'TSK-2026-105',
    title: 'Depot Stock Audit across Chennai & Coimbatore Hubs',
    description: 'Physical barcode verification and serial number audit for high-value hydraulic pump assemblies.',
    projectName: 'Warehouse Optimization',
    department: 'Technical Dispatch',
    assignedBy: 'Operations Lead',
    assignedByEmail: 'ops@abctraders.com',
    assignedToId: 'EMP-005',
    assignedToName: 'Dinesh V.',
    assignedToEmail: 'dinesh@gmail.com',
    startDate: '2026-11-20',
    dueDate: '2026-11-24',
    priority: 'Critical',
    status: 'Revision Required',
    estimatedHours: 14,
    actualHoursSpent: 10.0,
    progressPercent: 70,
    taskCategory: 'Warehouse Audit',
    checklist: [
      { id: 'c1', title: 'Scan Chennai Central rack barcodes', completed: true },
      { id: 'c2', title: 'Reconcile Coimbatore in-transit units', completed: false },
    ],
    attachments: [
      { name: 'Depot_Audit_Draft.csv', size: '420 KB', uploadedAt: '2026-11-23 05:00 PM', uploadedBy: 'Dinesh V.' },
    ],
    revisionReason: 'Discrepancy found in Bin-402: 3 units of 75mm seal kit missing from scan log. Please rescan and update report.',
    queries: [
      {
        id: 'QRY-102',
        queryCode: 'QRY-2026-02',
        taskId: 'TSK-2026-105',
        taskTitle: 'Depot Stock Audit across Chennai & Coimbatore Hubs',
        empId: 'EMP-005',
        empName: 'Dinesh V.',
        empEmail: 'dinesh@gmail.com',
        subject: 'Access permission for Coimbatore transit register',
        description: 'Unable to view shipment DO-2026-081 gate exit timestamps from Coimbatore terminal.',
        category: 'Access / Permission Issue',
        priority: 'High',
        status: 'Open',
        raisedAt: '2026-11-24 02:15 PM',
        messages: [
          {
            id: 'm1',
            senderRole: 'Employee',
            senderName: 'Dinesh V.',
            senderEmail: 'dinesh@gmail.com',
            timestamp: '2026-11-24 02:15 PM',
            message: 'Sir, I do not have permission to view Coimbatore transit gate register for DO-2026-081.',
          },
        ],
      },
    ],
    auditLogs: [
      { id: 'a1', action: 'Task Created', performedBy: 'Operations Lead', timestamp: '2026-11-20 11:00 AM' },
      { id: 'a2', action: 'Submitted for Review', performedBy: 'Dinesh V.', timestamp: '2026-11-23 05:15 PM' },
      { id: 'a3', action: 'Revision Requested by Manager', performedBy: 'Operations Lead', timestamp: '2026-11-24 10:00 AM', details: 'Discrepancy in Bin-402' },
    ],
  },
];
