import {
  SEED_CRM_CLIENTS,
  SEED_CRM_PROJECTS,
  SEED_CRM_MILESTONES,
  SEED_CRM_TASKS,
  buildSeedPayments,
  buildSeedFollowUps,
  buildSeedEnquiries,
} from './clientSeed';

export type ClientStatus = 'Enquiry' | 'Converted' | 'New' | 'Active' | 'Inactive' | 'On Hold';
export type OnboardingStatus = 'Draft' | 'Submitted' | 'Under Verification' | 'Approved' | 'Rejected' | 'Active';
export type RequirementStatus = 'Submitted' | 'Internal Review' | 'Clarification Required' | 'Client Review' | 'Client Approved' | 'Rejected';
export type ProjectPriority = 'Low' | 'Medium' | 'High';
export type ProjectStatus = 'Not Started' | 'In Progress' | 'On Hold' | 'Completed' | 'Cancelled' | 'Archived';
export type PaymentStatus = 'Pending' | 'Partially Paid' | 'Paid' | 'Overdue';
export type PaymentMethod = 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';

export interface ClientItem {
  clientId: string;
  clientName: string;
  contactPerson: string;
  mobileNumber: string;
  email: string;
  gstNumber?: string;
  panNumber?: string;
  billingAddress: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  category?: string;
  relationshipManager?: string;
  leadSource?: 'Call' | 'Walk-in' | 'Reference' | 'Website' | 'Social Media';
  lostReason?: string;
  clientStatus: ClientStatus;
  onboardingStatus?: OnboardingStatus;
  createdAt: string;
}

export interface RequirementItem {
  requirementId: string;
  clientId: string;
  clientName: string;
  title: string;
  category: string;
  description: string;
  priority: ProjectPriority;
  requestedDate: string;
  expectedDeliveryDate: string;
  status: RequirementStatus;
  revision: number;
}

export interface ProjectItem {
  projectId: string;
  projectName: string;
  clientId: string;
  clientName: string;
  description?: string;
  projectValue: number;
  startDate: string;
  endDate: string;
  projectManager?: string;
  priority: ProjectPriority;
  projectStatus: ProjectStatus;
  paymentStatus: PaymentStatus;
  progressPct?: number;
  workDone?: string;
  workRemaining?: string;
  actualCompletionDate?: string;
}

export interface EnquiryFollowUpItem {
  id: string;
  clientId: string;
  date: string;
  time: string;
  mode: 'Call' | 'WhatsApp' | 'Meeting' | 'Email';
  asked: string;
  response: string;
  outcome: string;
  nextFollowUpDate?: string;
  reminderNote?: string;
}

export interface MilestoneItem {
  id: string;
  projectId: string;
  projectName: string;
  milestoneName: string;
  description?: string;
  dueDate: string;
  completionDate?: string;
  status: 'Not Started' | 'In Progress' | 'Completed' | 'Delayed';
}

export interface ClientTaskItem {
  id: string;
  projectId: string;
  projectName: string;
  taskName: string;
  assignedEmployee: string;
  startDate: string;
  dueDate: string;
  priority: ProjectPriority;
  status: 'To Do' | 'In Progress' | 'Completed' | 'Delayed';
  completionPercentage: number;
}

export interface ClientPaymentItem {
  paymentId: string;
  clientId: string;
  clientName: string;
  projectId: string;
  projectName: string;
  projectValue: number;
  amountReceived: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  referenceNumber: string;
  status: PaymentStatus;
  remarks?: string;
}

const KEYS = {
  clients: 'erp_it_clients_v1',
  requirements: 'erp_it_client_requirements_v1',
  projects: 'erp_it_client_projects_v1',
  milestones: 'erp_it_client_milestones_v1',
  tasks: 'erp_it_client_tasks_v1',
  payments: 'erp_it_client_payments_v1',
};

const SEED_CLIENTS: ClientItem[] = [
  {
    clientId: 'CL-0001',
    clientName: 'Zoho Corp India',
    contactPerson: 'Karthik Subramanian',
    mobileNumber: '+91 98400 11223',
    email: 'karthik@zohocorp.in',
    gstNumber: '33AAACT1234F1Z5',
    billingAddress: 'Estancia IT Park, Guduvanchery, Chennai',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    pincode: '603202',
    category: 'Enterprise',
    relationshipManager: 'Priya Nair',
    clientStatus: 'Active',
    onboardingStatus: 'Active',
    createdAt: '2026-10-01T09:00:00.000Z',
  },
  {
    clientId: 'CL-0002',
    clientName: 'Freshworks Technologies',
    contactPerson: 'Ananya Iyer',
    mobileNumber: '+91 98450 22334',
    email: 'ananya@freshworks.in',
    gstNumber: '29AABCF5678G1Z2',
    billingAddress: 'Global Infocity Park, Perungudi, Chennai',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    pincode: '600096',
    category: 'Enterprise',
    relationshipManager: 'Aarav Mehta',
    clientStatus: 'Active',
    onboardingStatus: 'Active',
    createdAt: '2026-10-15T09:00:00.000Z',
  },
  {
    clientId: 'CL-0003',
    clientName: 'Razorpay Software Pvt Ltd',
    contactPerson: 'Vikram Rao',
    mobileNumber: '+91 99001 33445',
    email: 'vikram@razorpay.in',
    gstNumber: '29AABCR9012H1Z8',
    billingAddress: 'SJR Cyber, Koramangala, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    pincode: '560030',
    category: 'Mid-Market',
    relationshipManager: 'Priya Nair',
    clientStatus: 'Active',
    onboardingStatus: 'Active',
    createdAt: '2026-11-01T09:00:00.000Z',
  },
];

const SEED_PROJECTS: ProjectItem[] = [
  {
    projectId: 'PRJ-0001',
    projectName: 'Cloud ERP Migration',
    clientId: 'CL-0001',
    clientName: 'Zoho Corp India',
    description: 'End-to-end cloud migration and HRMS integration',
    projectValue: 1250000,
    startDate: '2026-10-10',
    endDate: '2026-12-30',
    projectManager: 'Priya Nair',
    priority: 'High',
    projectStatus: 'In Progress',
    paymentStatus: 'Partially Paid',
  },
  {
    projectId: 'PRJ-0002',
    projectName: 'Customer Support AI Portal',
    clientId: 'CL-0002',
    clientName: 'Freshworks Technologies',
    description: 'AI-assisted ticketing and SLA analytics dashboard',
    projectValue: 850000,
    startDate: '2026-09-01',
    endDate: '2026-11-30',
    projectManager: 'Aarav Mehta',
    priority: 'Medium',
    projectStatus: 'Completed',
    paymentStatus: 'Paid',
  },
  {
    projectId: 'PRJ-0003',
    projectName: 'Payment Gateway Reconciliation',
    clientId: 'CL-0003',
    clientName: 'Razorpay Software Pvt Ltd',
    description: 'Automated settlement and GST reconciliation engine',
    projectValue: 600000,
    startDate: '2026-11-15',
    endDate: '2027-01-31',
    projectManager: 'Vikram Rao',
    priority: 'High',
    projectStatus: 'In Progress',
    paymentStatus: 'Pending',
  },
];

const SEED_MILESTONES: MilestoneItem[] = [
  { id: 'MS-0001', projectId: 'PRJ-0001', projectName: 'Cloud ERP Migration', milestoneName: 'Architecture & DB Setup', dueDate: '2026-11-01', status: 'Completed' },
  { id: 'MS-0002', projectId: 'PRJ-0001', projectName: 'Cloud ERP Migration', milestoneName: 'API & Frontend Integration', dueDate: '2026-12-15', status: 'In Progress' },
  { id: 'MS-0003', projectId: 'PRJ-0002', projectName: 'Customer Support AI Portal', milestoneName: 'Production Go-Live', dueDate: '2026-11-28', status: 'Completed' },
];

const SEED_PAYMENTS: ClientPaymentItem[] = [
  {
    paymentId: 'PAY-0001',
    clientId: 'CL-0001',
    clientName: 'Zoho Corp India',
    projectId: 'PRJ-0001',
    projectName: 'Cloud ERP Migration',
    projectValue: 1250000,
    amountReceived: 625000,
    paymentDate: '2026-10-20',
    paymentMethod: 'Bank Transfer',
    referenceNumber: 'UTR2026102001',
    status: 'Partially Paid',
    remarks: '50% advance payment',
  },
  {
    paymentId: 'PAY-0002',
    clientId: 'CL-0002',
    clientName: 'Freshworks Technologies',
    projectId: 'PRJ-0002',
    projectName: 'Customer Support AI Portal',
    projectValue: 850000,
    amountReceived: 850000,
    paymentDate: '2026-11-29',
    paymentMethod: 'Bank Transfer',
    referenceNumber: 'UTR2026112902',
    status: 'Paid',
    remarks: 'Full & final settlement',
  },
];

function readList<T>(key: string, fallback: T[] = []): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T[];
    if (fallback.length > 0) {
      localStorage.setItem(key, JSON.stringify(fallback));
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function writeList<T>(key: string, data: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export const clientStore = {
  getClients: () => readList<ClientItem>(KEYS.clients, SEED_CRM_CLIENTS),
  saveClients: (items: ClientItem[]) => writeList(KEYS.clients, items),

  getRequirements: () => readList<RequirementItem>(KEYS.requirements),
  saveRequirements: (items: RequirementItem[]) => writeList(KEYS.requirements, items),

  getProjects: () => readList<ProjectItem>(KEYS.projects, SEED_CRM_PROJECTS),
  saveProjects: (items: ProjectItem[]) => writeList(KEYS.projects, items),

  getMilestones: () => readList<MilestoneItem>(KEYS.milestones, SEED_CRM_MILESTONES),
  saveMilestones: (items: MilestoneItem[]) => writeList(KEYS.milestones, items),

  getTasks: () => readList<ClientTaskItem>(KEYS.tasks, SEED_CRM_TASKS),
  saveTasks: (items: ClientTaskItem[]) => writeList(KEYS.tasks, items),

  getPayments: () => readList<ClientPaymentItem>(KEYS.payments, buildSeedPayments()),
  savePayments: (items: ClientPaymentItem[]) => writeList(KEYS.payments, items),

  getEnquiries: () => readList<EnquiryFollowUpItem>('erp_client_enquiries_v1', buildSeedFollowUps()),
  saveEnquiries: (items: EnquiryFollowUpItem[]) => writeList('erp_client_enquiries_v1', items),

  resetDemoData: () => {
    writeList(KEYS.clients, SEED_CRM_CLIENTS);
    writeList(KEYS.projects, SEED_CRM_PROJECTS);
    writeList(KEYS.milestones, SEED_CRM_MILESTONES);
    writeList(KEYS.tasks, SEED_CRM_TASKS);
    writeList(KEYS.payments, buildSeedPayments());
    writeList('erp_client_enquiries_v1', buildSeedFollowUps());
    writeList('crm_enquiries_v1', buildSeedEnquiries());
  },
};

export const THEME = {
  navy: '#163A5F',
  blue: '#287BC1',
  secondaryBlue: '#5A9BD5',
  lightBlue: '#EAF4FF',
  bg: '#F5F9FD',
  white: '#FFFFFF',
  border: '#E3ECF5',
  primaryText: '#20364D',
  secondaryText: '#718096',
  success: '#159B72',
  warning: '#D99A27',
  danger: '#D95757',
};
