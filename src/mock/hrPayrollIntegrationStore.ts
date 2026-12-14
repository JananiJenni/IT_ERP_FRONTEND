// ============================================================================
// UNIFIED ATTENDANCE, LEAVE, OVERTIME & PAYROLL INTEGRATION STORE
// Fully connected workflow for Universal ERP IT Business Module
// ============================================================================

export interface EmployeeProfile {
  empId: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  basicSalary: number;
  hra: number;
  allowances: number;
  overtimeHourlyRate: number;
  pfApplicable: boolean;
  esiApplicable: boolean;
  professionalTax: number;
  bankAccount: string;
  pan: string;
  shiftTiming: string;
}

export const INITIAL_EMPLOYEES: EmployeeProfile[] = [
  {
    empId: 'EMP-001',
    name: 'Janani',
    email: 'janani@gmail.com',
    department: 'Executive Management',
    designation: 'Managing Director & Operations',
    basicSalary: 65000,
    hra: 25000,
    allowances: 15000,
    overtimeHourlyRate: 450,
    pfApplicable: true,
    esiApplicable: false,
    professionalTax: 200,
    bankAccount: 'HDFC Corporate A/C #50201192',
    pan: 'ABCDE1234F',
    shiftTiming: '09:00 AM - 06:00 PM',
  },
  {
    empId: 'EMP-002',
    name: 'Suresh Kumar',
    email: 'suresh@gmail.com',
    department: 'Service Contracts',
    designation: 'Senior AMC Service Lead',
    basicSalary: 45000,
    hra: 18000,
    allowances: 10000,
    overtimeHourlyRate: 350,
    pfApplicable: true,
    esiApplicable: true,
    professionalTax: 200,
    bankAccount: 'SBI Industrial Branch #3319028',
    pan: 'BCDEF2345G',
    shiftTiming: '09:00 AM - 06:00 PM',
  },
  {
    empId: 'EMP-003',
    name: 'Murugan K.',
    email: 'murugan@gmail.com',
    department: 'Field Services',
    designation: 'Field Instrumentation Engineer',
    basicSalary: 38000,
    hra: 15000,
    allowances: 8000,
    overtimeHourlyRate: 300,
    pfApplicable: true,
    esiApplicable: true,
    professionalTax: 200,
    bankAccount: 'ICICI Commercial A/C #8841029',
    pan: 'CDEFG3456H',
    shiftTiming: '08:30 AM - 05:30 PM',
  },
  {
    empId: 'EMP-004',
    name: 'Ananya Sharma',
    email: 'ananya@gmail.com',
    department: 'Human Resources',
    designation: 'HR Executive & Payroll Specialist',
    basicSalary: 35000,
    hra: 14000,
    allowances: 7000,
    overtimeHourlyRate: 280,
    pfApplicable: true,
    esiApplicable: true,
    professionalTax: 200,
    bankAccount: 'Axis Bank A/C #99102847',
    pan: 'DEFGH4567I',
    shiftTiming: '09:00 AM - 06:00 PM',
  },
  {
    empId: 'EMP-005',
    name: 'Dinesh V.',
    email: 'dinesh@gmail.com',
    department: 'Technical Dispatch',
    designation: 'Logistics & Inventory Supervisor',
    basicSalary: 32000,
    hra: 12000,
    allowances: 6000,
    overtimeHourlyRate: 250,
    pfApplicable: true,
    esiApplicable: true,
    professionalTax: 200,
    bankAccount: 'Kotak Mahindra A/C #1102948',
    pan: 'EFGHI5678J',
    shiftTiming: '09:00 AM - 06:00 PM',
  },
];

export interface IntegratedSalaryAdvance {
  id: string;
  empId: string;
  empName: string;
  requestedAmount: number;
  approvedAmount: number;
  paidAmount: number;
  recoveryPerMonth: number;
  remainingBalance: number;
  requestDate: string;
  status: 'Pending HR Approval' | 'Approved & Disbursed' | 'Fully Recovered' | 'Rejected';
  notes?: string;
}

export const INITIAL_SALARY_ADVANCES: IntegratedSalaryAdvance[] = [
  {
    id: 'ADV-2026-01',
    empId: 'EMP-002',
    empName: 'Suresh Kumar',
    requestedAmount: 15000,
    approvedAmount: 15000,
    paidAmount: 15000,
    recoveryPerMonth: 5000,
    remainingBalance: 5000,
    requestDate: '2026-10-15',
    status: 'Approved & Disbursed',
    notes: 'Festival advance - 3 monthly installments',
  },
  {
    id: 'ADV-2026-02',
    empId: 'EMP-005',
    empName: 'Dinesh V.',
    requestedAmount: 10000,
    approvedAmount: 10000,
    paidAmount: 10000,
    recoveryPerMonth: 5000,
    remainingBalance: 5000,
    requestDate: '2026-11-01',
    status: 'Approved & Disbursed',
    notes: 'Medical emergency advance approved by HR',
  },
];

export type IntegratedPayrollStatus =
  | 'Draft'
  | 'Pending HR Review'
  | 'Approved'
  | 'Payment Processing'
  | 'Paid'
  | 'Failed'
  | 'Cancelled';

export interface PayrollAuditLog {
  action: string;
  performedBy: string;
  role: string;
  timestamp: string;
  details?: string;
}

export interface IntegratedPayrollDraft {
  id: string;
  draftCode: string;
  empId: string;
  empName: string;
  empEmail: string;
  department: string;
  designation: string;
  payrollMonth: string;
  totalWorkingDays: number;
  presentDays: number;
  approvedPaidLeaveDays: number;
  unpaidLeaveDays: number; // Loss of Pay (LOP)
  halfDays: number;
  lateArrivalDeductions: number;
  overtimeHours: number;
  overtimeRate: number;
  overtimeAmount: number;
  basicSalary: number;
  hra: number;
  allowances: number;
  da?: number;
  conveyanceAllowance?: number;
  specialAllowance?: number;
  arrearsAmount?: number;
  bonusAmount?: number;
  approvedIncentives: number;
  grossSalary: number;
  // Employee Deductions
  lopDeduction: number;
  pfDeduction: number;
  esiDeduction: number;
  professionalTax: number;
  advanceRecovery: number;
  tdsDeduction: number;
  otherDeductions: number;
  totalDeductions: number;
  netSalary: number;
  // Employer Contributions (Cost to Company - Separate from deductions)
  employerPfContribution?: number;
  employerEsiContribution?: number;
  // Full & Final Settlement (FnF)
  isFnf?: boolean;
  fnfGratuity?: number;
  fnfLeaveEncashment?: number;
  fnfNoticePay?: number;
  // Status & Approvals
  status: IntegratedPayrollStatus;
  approvedBy?: string;
  approvalDate?: string;
  paidDate?: string;
  paymentMethod?: string;
  paymentRef?: string;
  disbursingAccount?: string;
  remarks?: string;
  auditTrail?: PayrollAuditLog[];
}

export const INITIAL_PAYROLL_DRAFTS: IntegratedPayrollDraft[] = [
  {
    id: 'PAY-DRAFT-001',
    draftCode: 'PR-2026-11-001',
    empId: 'EMP-001',
    empName: 'Janani',
    empEmail: 'janani@gmail.com',
    department: 'Executive Management',
    designation: 'Managing Director & Operations',
    payrollMonth: 'November 2026',
    totalWorkingDays: 30,
    presentDays: 28,
    approvedPaidLeaveDays: 2,
    unpaidLeaveDays: 0,
    halfDays: 0,
    lateArrivalDeductions: 0,
    overtimeHours: 4.5,
    overtimeRate: 450,
    overtimeAmount: 2025,
    basicSalary: 65000,
    hra: 25000,
    allowances: 15000,
    approvedIncentives: 5000,
    grossSalary: 112025,
    lopDeduction: 0,
    pfDeduction: 7800,
    esiDeduction: 0,
    professionalTax: 200,
    advanceRecovery: 0,
    tdsDeduction: 8500,
    otherDeductions: 0,
    totalDeductions: 16500,
    netSalary: 95525,
    status: 'Approved',
    approvedBy: 'HR Director',
    approvalDate: '2026-11-26',
    remarks: 'Approved by HR. Pending Accountant disbursement authorization.',
  },
  {
    id: 'PAY-DRAFT-002',
    empId: 'EMP-002',
    draftCode: 'PR-2026-11-002',
    empName: 'Suresh Kumar',
    empEmail: 'suresh@gmail.com',
    department: 'Service Contracts',
    designation: 'Senior AMC Service Lead',
    payrollMonth: 'November 2026',
    totalWorkingDays: 30,
    presentDays: 27,
    approvedPaidLeaveDays: 2,
    unpaidLeaveDays: 1, // 1 day LOP
    halfDays: 0,
    lateArrivalDeductions: 0,
    overtimeHours: 6.0,
    overtimeRate: 350,
    overtimeAmount: 2100,
    basicSalary: 45000,
    hra: 18000,
    allowances: 10000,
    approvedIncentives: 2500,
    grossSalary: 77600,
    lopDeduction: 2433, // 73000 / 30
    pfDeduction: 5400,
    esiDeduction: 582,
    professionalTax: 200,
    advanceRecovery: 5000, // Monthly advance recovery
    tdsDeduction: 3500,
    otherDeductions: 0,
    totalDeductions: 17115,
    netSalary: 60485,
    status: 'Pending HR Review',
    remarks: '1 Unpaid leave deducted automatically as LOP. Advance recovery ₹5,000 applied.',
  },
  {
    id: 'PAY-DRAFT-003',
    draftCode: 'PR-2026-11-003',
    empId: 'EMP-003',
    empName: 'Murugan K.',
    empEmail: 'murugan@gmail.com',
    department: 'Field Services',
    designation: 'Field Instrumentation Engineer',
    payrollMonth: 'November 2026',
    totalWorkingDays: 30,
    presentDays: 29,
    approvedPaidLeaveDays: 1,
    unpaidLeaveDays: 0,
    halfDays: 0,
    lateArrivalDeductions: 0,
    overtimeHours: 8.5,
    overtimeRate: 300,
    overtimeAmount: 2550,
    basicSalary: 38000,
    hra: 15000,
    allowances: 8000,
    approvedIncentives: 3000,
    grossSalary: 66550,
    lopDeduction: 0,
    pfDeduction: 4560,
    esiDeduction: 499,
    professionalTax: 200,
    advanceRecovery: 0,
    tdsDeduction: 2500,
    otherDeductions: 0,
    totalDeductions: 7759,
    netSalary: 58791,
    status: 'Draft',
    remarks: 'Auto-calculated from biometric attendance & approved OT. Awaiting HR verification.',
  },
  {
    id: 'PAY-DRAFT-004',
    draftCode: 'PR-2026-11-004',
    empId: 'EMP-004',
    empName: 'Ananya Sharma',
    empEmail: 'ananya@gmail.com',
    department: 'Human Resources',
    designation: 'HR Executive & Payroll Specialist',
    payrollMonth: 'November 2026',
    totalWorkingDays: 30,
    presentDays: 30,
    approvedPaidLeaveDays: 0,
    unpaidLeaveDays: 0,
    halfDays: 0,
    lateArrivalDeductions: 0,
    overtimeHours: 2.0,
    overtimeRate: 280,
    overtimeAmount: 560,
    basicSalary: 35000,
    hra: 14000,
    allowances: 7000,
    approvedIncentives: 1500,
    grossSalary: 58060,
    lopDeduction: 0,
    pfDeduction: 4200,
    esiDeduction: 435,
    professionalTax: 200,
    advanceRecovery: 0,
    tdsDeduction: 1800,
    otherDeductions: 0,
    totalDeductions: 6635,
    netSalary: 51425,
    status: 'Draft',
    remarks: 'Full 30 days present. Ready for review.',
  },
  {
    id: 'PAY-DRAFT-005',
    draftCode: 'PR-2026-11-005',
    empId: 'EMP-005',
    empName: 'Dinesh V.',
    empEmail: 'dinesh@gmail.com',
    department: 'Technical Dispatch',
    designation: 'Logistics & Inventory Supervisor',
    payrollMonth: 'November 2026',
    totalWorkingDays: 30,
    presentDays: 26,
    approvedPaidLeaveDays: 1,
    unpaidLeaveDays: 3, // 3 days unpaid LOP
    halfDays: 0,
    lateArrivalDeductions: 0,
    overtimeHours: 3.0,
    overtimeRate: 250,
    overtimeAmount: 750,
    basicSalary: 32000,
    hra: 12000,
    allowances: 6000,
    approvedIncentives: 0,
    grossSalary: 50750,
    lopDeduction: 5000, // (50000 / 30) * 3
    pfDeduction: 3840,
    esiDeduction: 381,
    professionalTax: 200,
    advanceRecovery: 5000, // Monthly advance recovery
    tdsDeduction: 1200,
    otherDeductions: 0,
    totalDeductions: 15621,
    netSalary: 35129,
    status: 'Draft',
    remarks: 'Auto-calculated. LOP of 3 days and advance deduction of ₹5,000 included.',
  },
];

// Helper to auto-calculate payroll from employee attendance & leaves
export function calculatePayrollFromAttendance(
  employee: EmployeeProfile,
  totalWorkingDays = 30,
  presentDays = 28,
  approvedPaidLeaves = 2,
  unpaidLeaves = 0,
  overtimeHours = 0,
  approvedIncentives = 0,
  advanceRecovery = 0,
  arrearsAmount = 0,
  bonusAmount = 0,
  salaryStructure?: DetailedSalaryStructure
): IntegratedPayrollDraft {
  const basic = salaryStructure ? salaryStructure.basicSalary : employee.basicSalary;
  const hra = salaryStructure ? salaryStructure.hra : employee.hra;
  const da = salaryStructure ? salaryStructure.da : 0;
  const conveyance = salaryStructure ? salaryStructure.conveyanceAllowance : 0;
  const specialAllowance = salaryStructure ? salaryStructure.specialAllowance : 0;
  const allowances = salaryStructure
    ? salaryStructure.otherAllowances + salaryStructure.medicalAllowance
    : employee.allowances;

  const otAmount = Math.round(overtimeHours * employee.overtimeHourlyRate);
  const totalAllowances = hra + da + conveyance + specialAllowance + allowances;
  const grossSalary = basic + totalAllowances + otAmount + approvedIncentives + arrearsAmount + bonusAmount;

  // Day rate for LOP deduction
  const dayRate = (basic + totalAllowances) / (totalWorkingDays || 30);
  const lopDeduction = Math.round(unpaidLeaves * dayRate);

  // Statutory
  const pfApplicable = salaryStructure ? salaryStructure.pfApplicable : employee.pfApplicable;
  const pfRate = salaryStructure ? (salaryStructure.pfRate / 100) : 0.12;
  const pfDeduction = pfApplicable ? Math.round(basic * pfRate) : 0;

  // Employer PF contribution (Cost to Company, not deducted from employee)
  const employerPfRate = salaryStructure ? (salaryStructure.employerPfRate / 100) : 0.12;
  const employerPfContribution = pfApplicable ? Math.round(basic * employerPfRate) : 0;

  // ESI
  const esiApplicable = salaryStructure ? salaryStructure.esiApplicable : employee.esiApplicable;
  const taxableGrossForEsi = grossSalary - otAmount;
  const esiDeduction = esiApplicable && taxableGrossForEsi <= 21000
    ? Math.round(grossSalary * (salaryStructure ? salaryStructure.esiRate / 100 : 0.0075))
    : 0;

  // Employer ESI contribution (Cost to Company, not deducted from employee)
  const employerEsiRate = salaryStructure ? (salaryStructure.employerEsiRate / 100) : 0.0325;
  const employerEsiContribution = esiApplicable && taxableGrossForEsi <= 21000
    ? Math.round(grossSalary * employerEsiRate)
    : 0;

  const professionalTax = employee.professionalTax || (salaryStructure ? salaryStructure.professionalTax : 200);
  const tdsDeduction = salaryStructure ? salaryStructure.tdsMonthly : (grossSalary > 50000 ? Math.round(grossSalary * 0.05) : 0);

  const totalDeductions = lopDeduction + pfDeduction + esiDeduction + professionalTax + advanceRecovery + tdsDeduction;
  const netSalary = Math.max(0, grossSalary - totalDeductions);

  return {
    id: `PAY-DRAFT-${employee.empId}-${Date.now()}`,
    draftCode: `PR-2026-11-${employee.empId.replace('EMP-', '')}`,
    empId: employee.empId,
    empName: employee.name,
    empEmail: employee.email,
    department: employee.department,
    designation: employee.designation,
    payrollMonth: 'November 2026',
    totalWorkingDays,
    presentDays,
    approvedPaidLeaveDays: approvedPaidLeaves,
    unpaidLeaveDays: unpaidLeaves,
    halfDays: 0,
    lateArrivalDeductions: 0,
    overtimeHours,
    overtimeRate: employee.overtimeHourlyRate,
    overtimeAmount: otAmount,
    basicSalary: basic,
    hra,
    allowances,
    da,
    conveyanceAllowance: conveyance,
    specialAllowance,
    arrearsAmount,
    bonusAmount,
    approvedIncentives,
    grossSalary,
    lopDeduction,
    pfDeduction,
    esiDeduction,
    professionalTax,
    advanceRecovery,
    tdsDeduction,
    otherDeductions: 0,
    totalDeductions,
    netSalary,
    employerPfContribution,
    employerEsiContribution,
    status: 'Draft',
    remarks: 'Auto-calculated via attendance & salary structure engine. Ready for HR verification.',
    auditTrail: [
      {
        action: 'Draft Generated',
        performedBy: 'Automated Payroll Engine',
        role: 'System',
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
        details: 'Initial sequential calculation from attendance and structure',
      },
    ],
  };
}


// ============================================================================
// EXTENDED SALARY STRUCTURE, EMPLOYER CONTRIBUTIONS & PAYROLL SETTINGS
// ============================================================================

export interface DetailedSalaryStructure {
  empId: string;
  empName: string;
  department: string;
  designation: string;
  employmentType: 'Full-Time Permanent' | 'Contract' | 'Probationary' | 'Trainee';
  salaryType: 'Monthly CTC' | 'Hourly' | 'Daily Wage';
  effectiveFrom: string;
  effectiveTo?: string;
  status: 'Active' | 'Inactive';
  // Earnings
  basicSalary: number;
  hra: number;
  da: number;
  conveyanceAllowance: number;
  medicalAllowance: number;
  specialAllowance: number;
  otherAllowances: number;
  // Employee Deductions
  pfApplicable: boolean;
  pfRate: number; // e.g. 12%
  esiApplicable: boolean;
  esiRate: number; // e.g. 0.75%
  professionalTax: number;
  tdsMonthly: number;
  // Employer Contributions (Cost to Company - Not deducted from take-home)
  employerPfRate: number; // 12% or 3.67% + 8.33% EPS
  employerEsiRate: number; // 3.25%
  monthlyCtc: number;
  estimatedNetSalary: number;
}

export const INITIAL_DETAILED_STRUCTURES: DetailedSalaryStructure[] = [
  {
    empId: 'EMP-001',
    empName: 'Janani',
    department: 'Executive Management',
    designation: 'Managing Director & Operations',
    employmentType: 'Full-Time Permanent',
    salaryType: 'Monthly CTC',
    effectiveFrom: '2026-04-01',
    status: 'Active',
    basicSalary: 65000,
    hra: 25000,
    da: 5000,
    conveyanceAllowance: 3000,
    medicalAllowance: 2000,
    specialAllowance: 5000,
    otherAllowances: 0,
    pfApplicable: true,
    pfRate: 12,
    esiApplicable: false,
    esiRate: 0,
    professionalTax: 200,
    tdsMonthly: 8500,
    employerPfRate: 12,
    employerEsiRate: 0,
    monthlyCtc: 112800,
    estimatedNetSalary: 95525,
  },
  {
    empId: 'EMP-002',
    empName: 'Suresh Kumar',
    department: 'Service Contracts',
    designation: 'Senior AMC Service Lead',
    employmentType: 'Full-Time Permanent',
    salaryType: 'Monthly CTC',
    effectiveFrom: '2026-04-01',
    status: 'Active',
    basicSalary: 45000,
    hra: 18000,
    da: 3000,
    conveyanceAllowance: 2500,
    medicalAllowance: 1500,
    specialAllowance: 3000,
    otherAllowances: 0,
    pfApplicable: true,
    pfRate: 12,
    esiApplicable: true,
    esiRate: 0.75,
    professionalTax: 200,
    tdsMonthly: 3500,
    employerPfRate: 12,
    employerEsiRate: 3.25,
    monthlyCtc: 81800,
    estimatedNetSalary: 60485,
  },
  {
    empId: 'EMP-003',
    empName: 'Murugan K.',
    department: 'Field Services',
    designation: 'Field Instrumentation Engineer',
    employmentType: 'Full-Time Permanent',
    salaryType: 'Monthly CTC',
    effectiveFrom: '2026-05-01',
    status: 'Active',
    basicSalary: 38000,
    hra: 15000,
    da: 2500,
    conveyanceAllowance: 2000,
    medicalAllowance: 1500,
    specialAllowance: 2000,
    otherAllowances: 0,
    pfApplicable: true,
    pfRate: 12,
    esiApplicable: true,
    esiRate: 0.75,
    professionalTax: 200,
    tdsMonthly: 2500,
    employerPfRate: 12,
    employerEsiRate: 3.25,
    monthlyCtc: 67800,
    estimatedNetSalary: 58791,
  },
  {
    empId: 'EMP-004',
    empName: 'Ananya Sharma',
    department: 'Human Resources',
    designation: 'HR Executive & Payroll Specialist',
    employmentType: 'Full-Time Permanent',
    salaryType: 'Monthly CTC',
    effectiveFrom: '2026-06-01',
    status: 'Active',
    basicSalary: 35000,
    hra: 14000,
    da: 2000,
    conveyanceAllowance: 2000,
    medicalAllowance: 1000,
    specialAllowance: 2000,
    otherAllowances: 0,
    pfApplicable: true,
    pfRate: 12,
    esiApplicable: true,
    esiRate: 0.75,
    professionalTax: 200,
    tdsMonthly: 1800,
    employerPfRate: 12,
    employerEsiRate: 3.25,
    monthlyCtc: 61400,
    estimatedNetSalary: 51425,
  },
  {
    empId: 'EMP-005',
    empName: 'Dinesh V.',
    department: 'Technical Dispatch',
    designation: 'Logistics & Inventory Supervisor',
    employmentType: 'Full-Time Permanent',
    salaryType: 'Monthly CTC',
    effectiveFrom: '2026-06-01',
    status: 'Active',
    basicSalary: 32000,
    hra: 12000,
    da: 2000,
    conveyanceAllowance: 1500,
    medicalAllowance: 1000,
    specialAllowance: 1500,
    otherAllowances: 0,
    pfApplicable: true,
    pfRate: 12,
    esiApplicable: true,
    esiRate: 0.75,
    professionalTax: 200,
    tdsMonthly: 1200,
    employerPfRate: 12,
    employerEsiRate: 3.25,
    monthlyCtc: 55400,
    estimatedNetSalary: 35129,
  },
];

export interface PayrollSettingsConfig {
  payrollFrequency: 'Monthly' | 'Bi-Weekly' | 'Weekly';
  payableDaysBasis: 'Fixed 30 Days' | 'Calendar Days' | 'Working Days (Excl Weekends)';
  overtimeCalculationRule: 'Standard Hourly Rate (1.0x)' | 'Double Overtime Rate (2.0x)' | 'Fixed Slab Rate';
  lopDeductionFormula: 'Base Gross / Payable Days' | 'Basic Only / 30' | 'Full CTC / Payable Days';
  pfEmployeePercentage: number;
  pfEmployerPercentage: number;
  esiWageCeiling: number;
  esiEmployeePercentage: number;
  esiEmployerPercentage: number;
  professionalTaxMonthly: number;
  allowAdvanceRecoveryOverride: boolean;
  roundOffNetPayable: boolean;
}

export const DEFAULT_PAYROLL_SETTINGS: PayrollSettingsConfig = {
  payrollFrequency: 'Monthly',
  payableDaysBasis: 'Fixed 30 Days',
  overtimeCalculationRule: 'Standard Hourly Rate (1.0x)',
  lopDeductionFormula: 'Base Gross / Payable Days',
  pfEmployeePercentage: 12,
  pfEmployerPercentage: 12,
  esiWageCeiling: 21000,
  esiEmployeePercentage: 0.75,
  esiEmployerPercentage: 3.25,
  professionalTaxMonthly: 200,
  allowAdvanceRecoveryOverride: true,
  roundOffNetPayable: true,
};
