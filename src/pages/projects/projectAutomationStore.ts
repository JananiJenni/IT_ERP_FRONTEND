import dayjs from 'dayjs';
import { safeStorage } from '../../utils/safeStorage';

export interface UploadedRequirementFile {
  id: string;
  name: string;
  type: string;
  sizeLabel: string;
}

export interface AutomatedTask {
  id: string;
  projectId: string;
  moduleId: string;
  moduleName: string;
  submodule?: string;
  title: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Draft' | 'To Do' | 'In Progress' | 'Review' | 'Done';
  estimatedHours: number;
  dependencies?: string;
  department: string;
  requiredDesignation: string;
  teamLead: string;
  assignedEmployees: string[];
  employeeSkills: string;
  responsibilities: string;
  estimatedWorkload: string;
  startDate: string;
  endDate: string;
  deadline: string;
  actualStartDate?: string;
  actualCompletionDate?: string;
  checklist: string[];
  comments: string[];
  internalNotes?: string;
}

export interface ProjectModule {
  id: string;
  name: string;
  features: string[];
  requiredSkills: string[];
}

export interface AutomatedProject {
  id: string;
  name: string;
  clientName: string;
  projectType: string;
  category: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High';
  value: number;
  startDate: string;
  expectedEndDate: string;
  manager: string;
  status: 'Draft' | 'In Progress' | 'Completed';
  requirementText: string;
  requirementSummary: string;
  uploadedFiles: UploadedRequirementFile[];
  modules: ProjectModule[];
  createdAt: string;
}

const STORAGE_KEY = 'tech_erp_project_automation_v1';

const SEED_DATA: { projects: AutomatedProject[]; tasks: AutomatedTask[] } = {
  projects: [
    {
      id: 'PRJ-AUTO-101',
      name: 'Core Banking API Gateway',
      clientName: 'Apex FinTech Systems',
      projectType: 'Fixed Bid',
      category: 'Cloud & API',
      description: 'OAuth2 gateway, rate limiting, and audit logging.',
      priority: 'High',
      value: 2850000,
      startDate: dayjs().subtract(20, 'day').format('YYYY-MM-DD'),
      expectedEndDate: dayjs().add(40, 'day').format('YYYY-MM-DD'),
      manager: 'Arun Kumar',
      status: 'In Progress',
      requirementText: 'Build OAuth2 gateway with Redis rate limiting and compliance audit logs.',
      requirementSummary: '2 core modules: Auth & Gateway, Telemetry & Audit.',
      uploadedFiles: [{ id: 'F-1', name: 'Apex_Gateway_SRS.pdf', type: 'application/pdf', sizeLabel: '1.4 MB' }],
      modules: [
        { id: 'MOD-1', name: 'Auth & Token Gateway', features: ['OAuth2', 'JWT Rotation'], requiredSkills: ['Node.js', 'Redis'] },
        { id: 'MOD-2', name: 'Telemetry & Audit', features: ['Audit Trail', 'Rate Limiting'], requiredSkills: ['TypeScript', 'PostgreSQL'] },
      ],
      createdAt: dayjs().subtract(20, 'day').format('YYYY-MM-DD'),
    },
  ],
  tasks: [
    {
      id: 'TSK-AUTO-1',
      projectId: 'PRJ-AUTO-101',
      moduleId: 'MOD-1',
      moduleName: 'Auth & Token Gateway',
      submodule: 'OAuth2',
      title: 'Implement Refresh Token Rotation',
      description: 'Rotate refresh tokens on every use with reuse detection.',
      priority: 'High',
      status: 'In Progress',
      estimatedHours: 24,
      department: 'Platform Engineering',
      requiredDesignation: 'Backend Engineer',
      teamLead: 'Arun Kumar',
      assignedEmployees: ['Divya Menon'],
      employeeSkills: 'Node.js, Redis',
      responsibilities: 'API & unit tests',
      estimatedWorkload: '60%',
      startDate: dayjs().subtract(5, 'day').format('YYYY-MM-DD'),
      endDate: dayjs().add(5, 'day').format('YYYY-MM-DD'),
      deadline: dayjs().add(5, 'day').format('YYYY-MM-DD'),
      checklist: ['Token endpoint', 'Redis blacklist'],
      comments: [],
    },
  ],
};

export const projectAutomationStore = {
  getAll: () => safeStorage.getItem(STORAGE_KEY, SEED_DATA),
  saveAll: (data: { projects: AutomatedProject[]; tasks: AutomatedTask[] }) => safeStorage.setItem(STORAGE_KEY, data),
};
