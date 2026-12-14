import dayjs from 'dayjs';
import type { ClientItem, EnquiryFollowUpItem, MilestoneItem, ProjectItem, ClientTaskItem, ClientPaymentItem } from './clientStore';

const relDate = (offsetDays: number) => dayjs().add(offsetDays, 'day').format('YYYY-MM-DD');

export const SEED_CRM_CLIENTS: ClientItem[] = [
  { clientId: 'CL-1001', clientName: 'Apex FinTech Systems', contactPerson: 'Rohan Mehta', mobileNumber: '9845011223', email: 'rohan@apexfintech.in', gstNumber: '29AABCA1234F1Z5', billingAddress: 'Prestige Tech Park, Bengaluru', city: 'Bengaluru', state: 'Karnataka', country: 'India', pincode: '560103', category: 'FinTech', relationshipManager: 'Arun Kumar', leadSource: 'Website', clientStatus: 'Active', createdAt: relDate(-330) },
  { clientId: 'CL-1002', clientName: 'Nova HealthCloud', contactPerson: 'Dr. Ananya Rao', mobileNumber: '9840122334', email: 'ananya@novahealth.in', gstNumber: '33AABCN2345G1Z2', billingAddress: 'Tidel Park, Taramani, Chennai', city: 'Chennai', state: 'Tamil Nadu', country: 'India', pincode: '600113', category: 'HealthTech', relationshipManager: 'Priya Nair', leadSource: 'Reference', clientStatus: 'Active', createdAt: relDate(-295) },
  { clientId: 'CL-1003', clientName: 'Vertex Logistics AI', contactPerson: 'Siddharth Verma', mobileNumber: '9820133445', email: 'siddharth@vertexai.in', gstNumber: '36AABCV3456H1Z8', billingAddress: 'HITEC City, Madhapur, Hyderabad', city: 'Hyderabad', state: 'Telangana', country: 'India', pincode: '500081', category: 'Logistics', relationshipManager: 'Karthik Rajan', leadSource: 'Call', clientStatus: 'Active', createdAt: relDate(-260) },
  { clientId: 'CL-1004', clientName: 'Kinetix Retail Corp', contactPerson: 'Meera Iyer', mobileNumber: '9811244556', email: 'meera@kinetixretail.in', gstNumber: '27AABCK4567J1Z1', billingAddress: 'Magarpatta Cybercity, Pune', city: 'Pune', state: 'Maharashtra', country: 'India', pincode: '411028', category: 'E-Commerce', relationshipManager: 'Priya Nair', leadSource: 'Social Media', clientStatus: 'Active', createdAt: relDate(-225) },
  { clientId: 'CL-1005', clientName: 'Meridian Energy Grid', contactPerson: 'Rajeshwari Nair', mobileNumber: '9895055667', email: 'raji@meridiangrid.in', gstNumber: '32AABCM5678K1Z4', billingAddress: 'Infopark Phase 2, Kochi', city: 'Kochi', state: 'Kerala', country: 'India', pincode: '682042', category: 'CleanTech', relationshipManager: 'Vikram Seth', leadSource: 'Walk-in', clientStatus: 'Inactive', createdAt: relDate(-195) },
  { clientId: 'CL-1006', clientName: 'BluePeak EdTech', contactPerson: 'Aditya Kulkarni', mobileNumber: '9822066778', email: 'aditya@bluepeaked.in', gstNumber: '27AABCB6789L1Z9', billingAddress: 'Baner Road, Pune', city: 'Pune', state: 'Maharashtra', country: 'India', pincode: '411045', category: 'EdTech', relationshipManager: 'Arun Kumar', leadSource: 'Website', clientStatus: 'Active', createdAt: relDate(-165) },
  { clientId: 'CL-1007', clientName: 'ZestPay Digital', contactPerson: 'Kavya Sharma', mobileNumber: '9810077889', email: 'kavya@zestpay.in', gstNumber: '29AABCZ7890M1Z3', billingAddress: 'Indiranagar 100ft Rd, Bengaluru', city: 'Bengaluru', state: 'Karnataka', country: 'India', pincode: '560038', category: 'Payments', relationshipManager: 'Arun Kumar', leadSource: 'Reference', clientStatus: 'Converted', createdAt: relDate(-135) },
  { clientId: 'CL-1008', clientName: 'Orion Manufacturing IoT', contactPerson: 'Suresh Babu', mobileNumber: '9840988990', email: 'suresh@orioniot.in', gstNumber: '33AABCO8901N1Z6', billingAddress: 'Guindy Industrial Estate, Chennai', city: 'Chennai', state: 'Tamil Nadu', country: 'India', pincode: '600032', category: 'IoT', relationshipManager: 'Vikram Seth', leadSource: 'Call', clientStatus: 'Active', createdAt: relDate(-105) },
  { clientId: 'CL-1009', clientName: 'Nimbus Pharma Labs', contactPerson: 'Neha Deshmukh', mobileNumber: '9823099001', email: 'neha@nimbuspharma.in', gstNumber: '36AABCN9012P1Z7', billingAddress: 'Genome Valley, Hyderabad', city: 'Hyderabad', state: 'Telangana', country: 'India', pincode: '500078', category: 'Pharma', relationshipManager: 'Karthik Rajan', leadSource: 'Website', clientStatus: 'Enquiry', createdAt: relDate(-75) },
  { clientId: 'CL-1010', clientName: 'Vanguard PropTech', contactPerson: 'Arjun Malhotra', mobileNumber: '9818011122', email: 'arjun@vanguardprop.in', gstNumber: '27AABCV0123Q1Z0', billingAddress: 'Lower Parel, Mumbai', city: 'Mumbai', state: 'Maharashtra', country: 'India', pincode: '400013', category: 'PropTech', relationshipManager: 'Priya Nair', leadSource: 'Social Media', clientStatus: 'New', createdAt: relDate(-45) },
  { clientId: 'CL-1011', clientName: 'Crestline MediaWorks', contactPerson: 'Pooja Bhat', mobileNumber: '9845522233', email: 'pooja@crestlinemedia.in', gstNumber: '29AABCC1234R1Z2', billingAddress: 'Koramangala 4th Block, Bengaluru', city: 'Bengaluru', state: 'Karnataka', country: 'India', pincode: '560034', category: 'Media', relationshipManager: 'Divya Menon', leadSource: 'Walk-in', clientStatus: 'On Hold', createdAt: relDate(-20) },
  { clientId: 'CL-1012', clientName: 'Aether Mobility', contactPerson: 'Nikhil Krishnan', mobileNumber: '9840733344', email: 'nikhil@aethermobility.in', gstNumber: '33AABCA2345S1Z8', billingAddress: 'OMR Perungudi, Chennai', city: 'Chennai', state: 'Tamil Nadu', country: 'India', pincode: '600096', category: 'EV Tech', relationshipManager: 'Arun Kumar', leadSource: 'Reference', clientStatus: 'New', createdAt: relDate(-5) },
];

export const buildSeedEnquiries = () => {
  const statuses = ['New', 'Contacted', 'Follow-up Required', 'Discussion', 'Quotation Sent', 'Negotiation', 'Converted', 'Lost', 'On Hold'] as const;
  return Array.from({ length: 24 }, (_, idx) => {
    const client = SEED_CRM_CLIENTS[idx % SEED_CRM_CLIENTS.length];
    const status = statuses[idx % statuses.length];
    return {
      id: `ENQ-${101 + idx}`,
      clientId: client.clientId,
      clientName: client.clientName,
      date: relDate(-(idx * 4 + 1)),
      contactPerson: client.contactPerson,
      source: client.leadSource || 'Website',
      serviceCategory: ['Web Development', 'Mobile App', 'ERP', 'Cloud', 'UI/UX', 'Maintenance'][idx % 6],
      title: `${client.clientName.split(' ')[0]} ${['Portal', 'API Gateway', 'Mobile App', 'Cloud Migration', 'Analytics', 'Security Audit'][idx % 6]}`,
      requirements: 'End-to-end architecture, UI/UX, API integration, and QA sign-off.',
      expectedBudget: 800000 + (idx % 6) * 350000,
      expectedStartDate: relDate(idx + 5),
      expectedEndDate: relDate(idx + 95),
      assignedEmployee: client.relationshipManager || 'Arun Kumar',
      priority: (['High', 'Medium', 'Low'] as const)[idx % 3],
      nextFollowUpDate: relDate((idx % 7) - 2),
      quotationAmount: 800000 + (idx % 6) * 350000,
      status,
      lostReason: status === 'Lost' ? 'Budget deferred to next fiscal quarter' : undefined,
    };
  });
};

export const buildSeedFollowUps = (): EnquiryFollowUpItem[] => {
  const modes: Array<'Call' | 'Email' | 'Meeting' | 'WhatsApp'> = ['Call', 'Email', 'Meeting', 'WhatsApp'];
  return Array.from({ length: 35 }, (_, idx) => {
    const client = SEED_CRM_CLIENTS[idx % SEED_CRM_CLIENTS.length];
    const offset = (idx % 14) - 5;
    return {
      id: `FU-${201 + idx}`,
      clientId: client.clientId,
      date: relDate(offset - 3),
      time: `${9 + (idx % 8)}:30 AM`,
      mode: modes[idx % 4],
      asked: `Clarification on ${['milestone schedule', 'API SLA', 'GST invoice terms', 'cloud hosting'][idx % 4]}`,
      response: 'Shared updated proposal deck and timeline breakdown.',
      outcome: offset < 0 ? 'Completed' : offset === 0 ? 'Due Today' : 'Scheduled',
      nextFollowUpDate: relDate(offset),
      reminderNote: `Follow up with ${client.contactPerson}`,
    };
  });
};

export const SEED_CRM_PROJECTS: ProjectItem[] = [
  { projectId: 'PRJ-101', projectName: 'Core Banking API Gateway', clientId: 'CL-1001', clientName: 'Apex FinTech Systems', projectValue: 2850000, startDate: relDate(-90), endDate: relDate(25), projectManager: 'Arun Kumar', priority: 'High', projectStatus: 'In Progress', paymentStatus: 'Partially Paid' },
  { projectId: 'PRJ-102', projectName: 'Patient Telemetry Portal', clientId: 'CL-1002', clientName: 'Nova HealthCloud', projectValue: 2150000, startDate: relDate(-110), endDate: relDate(-5), projectManager: 'Priya Nair', priority: 'High', projectStatus: 'In Progress', paymentStatus: 'Overdue' },
  { projectId: 'PRJ-103', projectName: 'Fleet Route Optimizer', clientId: 'CL-1003', clientName: 'Vertex Logistics AI', projectValue: 1920000, startDate: relDate(-150), endDate: relDate(-20), projectManager: 'Karthik Rajan', priority: 'Medium', projectStatus: 'Completed', paymentStatus: 'Paid' },
  { projectId: 'PRJ-104', projectName: 'Omnichannel Checkout Engine', clientId: 'CL-1004', clientName: 'Kinetix Retail Corp', projectValue: 2450000, startDate: relDate(-60), endDate: relDate(45), projectManager: 'Priya Nair', priority: 'High', projectStatus: 'In Progress', paymentStatus: 'Partially Paid' },
  { projectId: 'PRJ-105', projectName: 'Smart Grid Analytics Suite', clientId: 'CL-1005', clientName: 'Meridian Energy Grid', projectValue: 1450000, startDate: relDate(-210), endDate: relDate(-40), projectManager: 'Vikram Seth', priority: 'Low', projectStatus: 'Archived', paymentStatus: 'Paid' },
  { projectId: 'PRJ-106', projectName: 'LMS Mobile App v2', clientId: 'CL-1006', clientName: 'BluePeak EdTech', projectValue: 1650000, startDate: relDate(-100), endDate: relDate(-10), projectManager: 'Arun Kumar', priority: 'Medium', projectStatus: 'Completed', paymentStatus: 'Partially Paid' },
  { projectId: 'PRJ-107', projectName: 'UPI Merchant Settlement Hub', clientId: 'CL-1007', clientName: 'ZestPay Digital', projectValue: 1950000, startDate: relDate(-30), endDate: relDate(60), projectManager: 'Arun Kumar', priority: 'High', projectStatus: 'In Progress', paymentStatus: 'Pending' },
  { projectId: 'PRJ-108', projectName: 'Factory Sensor Telemetry', clientId: 'CL-1008', clientName: 'Orion Manufacturing IoT', projectValue: 1350000, startDate: relDate(-120), endDate: relDate(-15), projectManager: 'Vikram Seth', priority: 'Medium', projectStatus: 'Completed', paymentStatus: 'Partially Paid' },
  { projectId: 'PRJ-109', projectName: 'Clinical Trial Data Lake', clientId: 'CL-1002', clientName: 'Nova HealthCloud', projectValue: 1100000, startDate: relDate(-15), endDate: relDate(75), projectManager: 'Karthik Rajan', priority: 'Medium', projectStatus: 'On Hold', paymentStatus: 'Pending' },
  { projectId: 'PRJ-110', projectName: 'Legacy ERP Cloud Lift', clientId: 'CL-1001', clientName: 'Apex FinTech Systems', projectValue: 1750000, startDate: relDate(-240), endDate: relDate(-70), projectManager: 'Vikram Seth', priority: 'Low', projectStatus: 'Archived', paymentStatus: 'Paid' },
  { projectId: 'PRJ-111', projectName: 'B2B Partner Portal UI/UX', clientId: 'CL-1004', clientName: 'Kinetix Retail Corp', projectValue: 780000, startDate: relDate(5), endDate: relDate(55), projectManager: 'Divya Menon', priority: 'Low', projectStatus: 'Not Started', paymentStatus: 'Pending' },
  { projectId: 'PRJ-112', projectName: 'Predictive Fleet Maintenance', clientId: 'CL-1003', clientName: 'Vertex Logistics AI', projectValue: 1580000, startDate: relDate(-80), endDate: relDate(10), projectManager: 'Karthik Rajan', priority: 'High', projectStatus: 'In Progress', paymentStatus: 'Overdue' },
];

export const buildSeedPayments = (): ClientPaymentItem[] => {
  const methods: Array<'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque'> = ['Bank Transfer', 'UPI', 'Cheque', 'Cash'];
  return Array.from({ length: 42 }, (_, idx) => {
    const proj = SEED_CRM_PROJECTS[idx % SEED_CRM_PROJECTS.length];
    return {
      paymentId: `PAY-${5001 + idx}`,
      clientId: proj.clientId,
      clientName: proj.clientName,
      projectId: proj.projectId,
      projectName: proj.projectName,
      projectValue: proj.projectValue,
      amountReceived: 125000 + (idx % 5) * 75000,
      paymentDate: relDate(-(idx * 3 + 1)),
      paymentMethod: methods[idx % 4],
      referenceNumber: `UTR${20261200 + idx}`,
      status: proj.paymentStatus,
      remarks: `Tranche #${Math.floor(idx / 12) + 1} settlement`,
    };
  });
};

export const SEED_CRM_MILESTONES: MilestoneItem[] = SEED_CRM_PROJECTS.slice(0, 8).map((p, idx) => ({
  id: `MS-${301 + idx}`,
  projectId: p.projectId,
  projectName: p.projectName,
  milestoneName: `Phase ${(idx % 3) + 1} Delivery & UAT`,
  dueDate: relDate(idx * 5 - 10),
  status: p.projectStatus === 'Completed' || p.projectStatus === 'Archived' ? 'Completed' : 'In Progress',
}));

export const SEED_CRM_TASKS: ClientTaskItem[] = SEED_CRM_PROJECTS.slice(0, 8).map((p, idx) => ({
  id: `CT-${401 + idx}`,
  projectId: p.projectId,
  projectName: p.projectName,
  taskName: `Deliverable Sprint ${idx + 1}`,
  assignedEmployee: p.projectManager || 'Arun Kumar',
  startDate: relDate(-15),
  dueDate: relDate(idx * 4 - 5),
  priority: p.priority,
  status: p.projectStatus === 'Completed' ? 'Completed' : 'In Progress',
  completionPercentage: p.projectStatus === 'Completed' ? 100 : 65,
}));
