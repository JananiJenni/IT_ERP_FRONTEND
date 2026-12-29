import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { clientReportService, type ClientReportResponse } from '../../services/clientReportService';
import apiClient from '../../services/apiClient';
import {
  Button,
  Card,
  Col,
  Dropdown,
  DatePicker,
  Descriptions,
  Drawer,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Progress,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Timeline,
  Tooltip,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs, { type Dayjs } from 'dayjs';
import {
  Archive,
  ArrowRightCircle,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  MessageSquare,
  PhoneCall,
  Plus,
  Printer,
  Search,
  MoreVertical,
} from 'lucide-react';
import { clientStore, type ClientItem, type EnquiryFollowUpItem, type ProjectItem } from './clientStore';
import { useAppNotification } from '../../context/NotificationContext';
import { enquiryService, type BackendEnquiry } from '../../services/enquiryService';
import { clientService } from '../../services/clientService';
import { followUpService, type BackendFollowUp } from '../../services/followUpService';
import { projectService, type BackendProject } from '../../services/projectService';
import { taskService, type BackendTask } from '../../services/taskService';
import { clientPaymentService } from '../../services/clientPaymentService';
import { safeStorage } from '../../utils/safeStorage';
import '../reports/ReportsAnalyticsPage.css';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

export type ClientHubSection = 'enquiries' | 'followups' | 'invoices' | 'archived' | 'reports';

interface CrmEnquiry {
  id: string;
  clientId: string;
  clientName: string;
  phone?: string;
  date: string;
  contactPerson: string;
  source: string;
  serviceCategory: string;
  title: string;
  requirements: string;
  expectedBudget: number;
  expectedStartDate: string;
  expectedEndDate: string;
  assignedEmployeeId?: string;
  assignedEmployee: string;
  relationshipManager?: string;
  priority: 'Low' | 'Medium' | 'High';
  nextFollowUpDate: string;
  quotationAmount: number;
  status: 'New' | 'Contacted' | 'Follow-up Required' | 'Discussion' | 'Quotation Sent' | 'Negotiation' | 'Converted' | 'Lost' | 'On Hold';
  lostReason?: string;
}

interface CrmInvoice {
  invoiceId: string;
  clientId: string;
  clientName: string;
  projectId: string;
  projectName: string;
  issueDate: string;
  dueDate: string;
  amount: number;
  gstAmount: number;
  totalAmount: number;
  status: 'Draft' | 'Sent' | 'Paid' | 'Overdue';
}

const SEED_CRM_ENQUIRIES: CrmEnquiry[] = [
  {
    id: 'ENQ-101',
    clientId: 'CL-1001',
    clientName: 'Apex FinTech Systems',
    date: '2026-12-01',
    contactPerson: 'Rohan Mehta',
    source: 'Website',
    serviceCategory: 'Cloud & API',
    title: 'Zero-Trust IAM Modernization',
    requirements: 'SSO + RBAC + Audit trail across 12 microservices',
    expectedBudget: 1650000,
    expectedStartDate: '2026-12-20',
    expectedEndDate: '2027-03-31',
    assignedEmployee: 'Arun Kumar',
    priority: 'High',
    nextFollowUpDate: '2026-12-12',
    quotationAmount: 1650000,
    status: 'Quotation Sent',
  },
  {
    id: 'ENQ-102',
    clientId: 'CL-1002',
    clientName: 'Nova HealthCloud',
    date: '2026-12-04',
    contactPerson: 'Dr. Ananya Rao',
    source: 'Reference',
    serviceCategory: 'Web Portal',
    title: 'Mobile Patient Companion App',
    requirements: 'React Native app with appointment reminders',
    expectedBudget: 1200000,
    expectedStartDate: '2027-01-05',
    expectedEndDate: '2027-04-30',
    assignedEmployee: 'Priya Nair',
    priority: 'Medium',
    nextFollowUpDate: '2026-12-10',
    quotationAmount: 1200000,
    status: 'Follow-up Required',
  },
];

const SEED_CRM_INVOICES: CrmInvoice[] = [
  {
    invoiceId: 'INV-2026-084',
    clientId: 'CL-1001',
    clientName: 'Apex FinTech Systems',
    projectId: 'PRJ-101',
    projectName: 'Core Banking API Gateway',
    issueDate: '2026-12-01',
    dueDate: '2026-12-20',
    amount: 635593,
    gstAmount: 114407,
    totalAmount: 750000,
    status: 'Sent',
  },
  {
    invoiceId: 'INV-2026-071',
    clientId: 'CL-1002',
    clientName: 'Nova HealthCloud',
    projectId: 'PRJ-102',
    projectName: 'Patient Telemetry Portal',
    issueDate: '2026-11-02',
    dueDate: '2026-12-02',
    amount: 805085,
    gstAmount: 144915,
    totalAmount: 950000,
    status: 'Overdue',
  },
];

const formatINR = (v: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

export const ClientLifecycleHubPage: React.FC<{ section: ClientHubSection }> = ({ section }) => {
  const [dbArchivedProjects, setDbArchivedProjects] = useState<any[]>([]);
  const [editingEnquiryId, setEditingEnquiryId] = useState<string | null>(null);
  const [editingEnquiryStatus, setEditingEnquiryStatus] = useState<string | null>(null);
  const [editingFollowUpId, setEditingFollowUpId] = useState<string | null>(null);
  const [cancelFollowUpId, setCancelFollowUpId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelSaving, setCancelSaving] = useState(false);
  const [dbReport, setDbReport] = useState<ClientReportResponse | null>(null);
  const [hubLoading, setHubLoading] = useState(false);
  const [viewingProject, setViewingProject] = useState<BackendProject | null>(null);
  const [viewingProjectTasks, setViewingProjectTasks] = useState<BackendTask[]>([]);
  const [viewingProjectPaid, setViewingProjectPaid] = useState<number>(0);
  const [viewingProjectLoading, setViewingProjectLoading] = useState(false);
  const [employeeOptions, setEmployeeOptions] = useState<Array<{ id: string; name: string; roleOrDept?: string | null }>>([]);

  const loadHubData = useCallback(async () => {
    if (section !== 'archived' && section !== 'reports') return;
    setHubLoading(true);
    try {
      if (section === 'archived') {
        const res = await apiClient.get<{ items?: any[] }>('/projects?limit=100');
        const all = res.data?.items ?? [];
        setDbArchivedProjects(
          all.filter(
            (p) => p.status === 'Completed' || p.status === 'Archived' || Boolean(p.isArchived),
          ),
        );
      } else if (section === 'reports') {
        const rep = await clientReportService.getReport();
        setDbReport(rep);
      }
    } catch {
      message.error('Failed to load data');
    } finally {
      setHubLoading(false);
    }
  }, [section]);

  useEffect(() => {
    loadHubData();
  }, [loadHubData]);

  const handleRestoreProject = async (id: string) => {
    try {
      await apiClient.patch(`/projects/${id}/restore`);
      message.success('Project restored to Active');
      await loadHubData();
    } catch {
      message.error('Failed to restore project');
    }
  };

  const handleViewArchivedProject = async (record: BackendProject) => {
    setViewingProject(record);
    setViewingProjectTasks([]);
    setViewingProjectPaid(0);
    setViewingProjectLoading(true);
    try {
      const [projRes, tasksRes, paymentsRes] = await Promise.allSettled([
        projectService.getById(record.id),
        taskService.getAll({ projectId: record.id }),
        clientPaymentService.getAll(),
      ]);
      if (projRes.status === 'fulfilled' && projRes.value) {
        setViewingProject(projRes.value);
      }
      if (tasksRes.status === 'fulfilled' && Array.isArray(tasksRes.value) && tasksRes.value.length > 0) {
        setViewingProjectTasks(tasksRes.value);
      } else if (projRes.status === 'fulfilled' && Array.isArray((projRes.value as any)?.tasks)) {
        setViewingProjectTasks((projRes.value as any).tasks);
      }
      if (paymentsRes.status === 'fulfilled') {
        const totalPaid = (paymentsRes.value || [])
          .filter((p) => p.projectId === record.id && p.status !== 'Cancelled')
          .reduce((sum, p) => sum + Number(p.amountReceived || 0), 0);
        setViewingProjectPaid(totalPaid);
      }
    } finally {
      setViewingProjectLoading(false);
    }
  };
  const notify = useAppNotification();
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [projects] = useState<ProjectItem[]>(() => clientStore.getProjects());
  const [payments] = useState(() => clientStore.getPayments());
  const [enquiries, setEnquiries] = useState<CrmEnquiry[]>([]);
  const [enquiryUuidMap, setEnquiryUuidMap] = useState<Record<string, string>>({});
  const [followUps, setFollowUps] = useState<EnquiryFollowUpItem[]>([]);
  const [followUpUuidMap, setFollowUpUuidMap] = useState<Record<string, string>>({});
  const [invoices, setInvoices] = useState<CrmInvoice[]>(() => safeStorage.getItem('crm_invoices_v1', SEED_CRM_INVOICES));

  const mapBackendEnquiry = (e: BackendEnquiry): CrmEnquiry => ({
    id: e.code || e.id,
    clientId: e.clientId || '',
    clientName: e.client?.name || e.prospectName || '',
    phone: e.client?.phone || e.phone || '',
    date: e.createdAt ? e.createdAt.split('T')[0] : dayjs().format('YYYY-MM-DD'),
    contactPerson: e.prospectName,
    source: e.source || 'Website',
    serviceCategory: 'Web & Cloud',
    title: e.subject,
    requirements: e.requirements || '',
    expectedBudget: 0,
    expectedStartDate: e.followUpDate ? e.followUpDate.split('T')[0] : dayjs().format('YYYY-MM-DD'),
    expectedEndDate: dayjs().add(30, 'day').format('YYYY-MM-DD'),
    nextFollowUpDate: e.followUpDate ? e.followUpDate.split('T')[0] : '',
    quotationAmount: 0,
    assignedEmployeeId: e.assignedEmployeeId || undefined,
    assignedEmployee: e.assignedEmployee
      ? `${e.assignedEmployee.firstName} ${e.assignedEmployee.lastName}`.trim()
      : 'Unassigned',
    relationshipManager: (e.client as any)?.relationshipManager
      ? `${(e.client as any).relationshipManager.firstName} ${(e.client as any).relationshipManager.lastName}`.trim()
      : '',
    priority: 'Medium',
    status:
      e.status === 'CONVERTED'
        ? 'Converted'
        : e.status === 'FOLLOW_UP'
          ? ('Follow-up' as any)
          : e.status === 'IN_PROGRESS'
            ? 'In Progress'
            : e.status === 'LOST'
              ? 'Lost'
              : 'New',
  });

  const loadEnquiries = async () => {
    try {
      const res = await enquiryService.getAll({ limit: 100 });
      const map: Record<string, string> = {};
      const mapped = res.items.map((item) => {
        const key = item.code || item.id;
        map[key] = item.id;
        return { ...mapBackendEnquiry(item), backendId: item.id };
      });
      setEnquiryUuidMap(map);
      setEnquiries(mapped);
    } catch {
      // Keep empty state on API error
    }
  };

  React.useEffect(() => {
    void clientService.getAll({ limit: 100, status: 'Active' }).then((res) => {
      setClients(
        res.items.map((c) => ({
          clientId: c.id,
          clientName: c.name,
          contactPerson: c.contactPerson || '',
          mobileNumber: c.phone || '',
          email: c.email || '',
          gstNumber: c.gstNumber || '',
          panNumber: c.panNumber || '',
          category: (c.category as ClientItem['category']) || 'Enterprise',
          billingAddress: c.address || '',
          city: c.city || '',
          state: c.state || '',
          country: c.country || 'India',
          pincode: c.pincode || '',
          relationshipManagerId: c.relationshipManagerId || undefined,
          relationshipManager: c.relationshipManager
            ? `${c.relationshipManager.firstName} ${c.relationshipManager.lastName}`.trim()
            : '',
          clientStatus: (c.status as ClientItem['clientStatus']) || 'Active',
          createdAt: '',
        })),
      );
    }).catch(() => {});

    if (section === 'enquiries') {
      void apiClient
        .get<
          Array<{
            id: string;
            name?: string;
            firstName?: string;
            lastName?: string;
            department?: { name?: string | null } | null;
            designation?: { name?: string | null } | null;
          }>
        >('/employees/options')
        .then((res) => {
          const list = Array.isArray(res.data) ? res.data : [];
          setEmployeeOptions(
            list.map((e) => ({
              id: e.id,
              name: e.name || `${e.firstName || ''} ${e.lastName || ''}`.trim(),
              roleOrDept: e.designation?.name || e.department?.name || null,
            })),
          );
        })
        .catch(() => {});
    }

    setStatusFilter('all');
    if (section === 'enquiries') {
      void loadEnquiries();
    }
    if (section === 'followups') {
      void loadEnquiries();
      void loadFollowUps();
    }
  }, [section]);

  const mapBackendFollowUp = (f: BackendFollowUp): EnquiryFollowUpItem =>
    ({
      id: f.id,
      enquiryId: f.enquiryId || undefined,
      enquiryCode: f.enquiry?.code || '—',
      clientId: f.clientId,
      clientName: f.client?.name || f.enquiry?.client?.name || f.enquiry?.prospectName || '',
      contactPerson: f.client?.name || f.enquiry?.client?.name || f.enquiry?.prospectName || '',
      phone: f.client?.phone || f.enquiry?.client?.phone || f.enquiry?.phone || '',
      email: f.client?.email || '',
      date: f.followUpDate ? f.followUpDate.split('T')[0] : dayjs().format('YYYY-MM-DD'),
      mode: f.followUpType,
      asked: f.subject,
      response: f.notes || '',
      enquiryDate: f.followUpDate ? f.followUpDate.split('T')[0] : dayjs().format('YYYY-MM-DD'),
      source: f.followUpType,
      subject: f.subject,
      requirementsSummary: f.notes || '',
      nextFollowUpDate: f.followUpDate ? f.followUpDate.split('T')[0] : '',
      outcome: (f as { outcome?: string | null }).outcome || '',
      cancelReason: (f as { cancelReason?: string | null }).cancelReason || '',
      status: f.status || 'PENDING',
      statusLabel:
        f.status === 'COMPLETED'
          ? 'Converted'
          : f.status === 'CANCELLED'
            ? 'Cancelled'
            : 'Pending',
      assignedEmployeeId: f.assignedEmployeeId || undefined,
      assignedTo: f.assignedEmployee
        ? `${f.assignedEmployee.firstName} ${f.assignedEmployee.lastName}`.trim()
        : 'Unassigned',
      relationshipManager: (f.client as any)?.relationshipManager
        ? `${(f.client as any).relationshipManager.firstName} ${(f.client as any).relationshipManager.lastName}`.trim()
        : '',
      enquiryStatus: (() => {
        const enqStatus = (f.enquiry as any)?.status;
        if (enqStatus === 'NEW') return 'New';
        if (enqStatus === 'IN_PROGRESS') return 'In Progress';
        if (enqStatus === 'FOLLOW_UP') return 'Follow-up';
        if (enqStatus === 'CONVERTED') return 'Converted';
        if (enqStatus === 'LOST') return 'Lost';
        return '—';
      })(),
      communicationLogs: [],
    }) as unknown as EnquiryFollowUpItem;

  const loadFollowUps = async () => {
    try {
      const res = await followUpService.getAll({ limit: 100 });
      const map: Record<string, string> = {};
      const mapped = res.items.map((item) => {
        const key = item.enquiry?.code || item.id;
        map[key] = item.id;
        return mapBackendFollowUp(item);
      });
      setFollowUpUuidMap(map);
      setFollowUps(mapped);
    } catch {
      // Keep empty state on API error
    }
  };

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [profileClient, setProfileClient] = useState<ClientItem | null>(null);
  const [form] = Form.useForm();

  const handleConvertEnquiry = async (enq: CrmEnquiry) => {
    try {
      const uuid = enquiryUuidMap[enq.id] || enq.id;
      const res = await enquiryService.convertToProject(uuid);
      message.success(
        res?.alreadyConverted
          ? `Enquiry ${enq.id} was already converted`
          : `Converted ${enq.id} into Project ${res?.project?.name || ''}`,
      );
      await loadEnquiries();
    } catch {
      message.error('Failed to convert enquiry to project');
    }
  };

  const handleAddEnquiry = async () => {
    const vals = await form.validateFields();
    const client = clients.find((c) => c.clientId === vals.clientId);
    try {
      if (editingEnquiryId) {
        const existingEnq = enquiries.find((e) => (e as any).backendId === editingEnquiryId);
        await enquiryService.update(editingEnquiryId, {
          clientId: vals.clientId || undefined,
          prospectName: vals.contactPerson || client?.clientName || existingEnq?.contactPerson || 'Prospect',
          email: vals.email || client?.email || undefined,
          phone: vals.phone || client?.mobileNumber || undefined,
          subject: vals.title,
          requirements: vals.requirements,
          source: vals.source || existingEnq?.source || 'Website',
          assignedEmployeeId: vals.assignedEmployeeId || undefined,
          followUpDate: vals.expectedStartDate,
        });
        const editStatusMap: Record<string, 'NEW' | 'IN_PROGRESS' | 'FOLLOW_UP' | 'CONVERTED' | 'LOST'> = {
          New: 'NEW',
          'In Progress': 'IN_PROGRESS',
          'Follow-up': 'FOLLOW_UP',
          Discussion: 'IN_PROGRESS',
          Converted: 'CONVERTED',
          Lost: 'LOST',
        };
        const targetEditStatus = editStatusMap[String(vals.status || 'New')] || 'NEW';
        if (vals.status !== editingEnquiryStatus) {
          if (vals.status === 'Converted' && editingEnquiryStatus !== 'Converted') {
            await enquiryService.convertToProject(editingEnquiryId);
          }
          await enquiryService.updateStatus(editingEnquiryId, targetEditStatus);
        }
        message.success('Enquiry updated');
        setEditingEnquiryId(null);
        setEditingEnquiryStatus(null);
        setModalOpen(false);
        form.resetFields();
        await loadEnquiries();
        return;
      }
      const created = await enquiryService.create({
        clientId: vals.clientId || undefined,
        prospectName: vals.contactPerson || client?.clientName || 'Prospect',
        email: vals.email || client?.email || undefined,
        phone: vals.phone || client?.mobileNumber || undefined,
        subject: vals.title,
        requirements: vals.requirements,
        source: vals.source || 'Website',
        assignedEmployeeId: vals.assignedEmployeeId || undefined,
        followUpDate: vals.expectedStartDate,
      });
      const statusMap: Record<string, 'NEW' | 'IN_PROGRESS' | 'FOLLOW_UP' | 'CONVERTED' | 'LOST'> = {
        New: 'NEW',
        'In Progress': 'IN_PROGRESS',
        'Follow-up': 'FOLLOW_UP',
        Converted: 'CONVERTED',
        Lost: 'LOST',
      };
      const targetStatus = statusMap[String(vals.status || 'New')] || 'NEW';
      if (created?.id) {
        if (vals.status === 'Follow-up') {
          await followUpService.create({
            clientId: created.clientId || vals.clientId,
            enquiryId: created.id,
            followUpType: 'CALL',
            subject: vals.requirements?.trim() || vals.title,
            notes: '',
            assignedEmployeeId: vals.assignedEmployeeId || undefined,
            followUpDate: new Date().toISOString(),
            enquiryStatus: 'Follow-up',
          });
        } else if (vals.status === 'Converted') {
          await enquiryService.convertToProject(created.id);
          await enquiryService.updateStatus(created.id, 'CONVERTED');
        } else if (targetStatus !== 'NEW') {
          await enquiryService.updateStatus(created.id, targetStatus);
        }
      }
      message.success('Enquiry created');
      setModalOpen(false);
      form.resetFields();
      await loadEnquiries();
      return;
    } catch (err: any) {
      const msg = err?.message || (editingEnquiryId ? 'Failed to update enquiry' : 'Failed to create enquiry');
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
      await loadEnquiries();
      return;
    }
    const next: CrmEnquiry = {
      id: `ENQ-${Math.floor(110 + Math.random() * 800)}`,
      clientId: vals.clientId,
      clientName: client?.clientName || 'Client',
      date: dayjs().format('YYYY-MM-DD'),
      contactPerson: vals.contactPerson || client?.contactPerson || '',
      source: vals.source || 'Website',
      serviceCategory: vals.serviceCategory || 'Web & Cloud',
      title: vals.title,
      requirements: vals.requirements || '',
      expectedBudget: vals.expectedBudget || 500000,
      expectedStartDate: dayjs().add(7, 'day').format('YYYY-MM-DD'),
      expectedEndDate: dayjs().add(90, 'day').format('YYYY-MM-DD'),
      assignedEmployee: vals.assignedEmployee || 'Arun Kumar',
      priority: vals.priority || 'Medium',
      nextFollowUpDate: vals.nextFollowUpDate || dayjs().add(2, 'day').format('YYYY-MM-DD'),
      quotationAmount: vals.expectedBudget || 500000,
      status: 'New',
    };
    const updated = [next, ...enquiries];
    setEnquiries(updated);
    safeStorage.setItem('crm_enquiries_v1', updated);
    setModalOpen(false);
    form.resetFields();
    message.success('Enquiry logged');
  };

  const handleAddFollowUp = async () => {
    const vals = await form.validateFields();
    const next: EnquiryFollowUpItem = {
      id: `FU-${Math.floor(100 + Math.random() * 900)}`,
      clientId: vals.clientId,
      date: dayjs().format('YYYY-MM-DD'),
      time: dayjs().format('hh:mm A'),
      mode: vals.mode,
      asked: vals.asked,
      response: vals.response,
      outcome: vals.outcome || 'Scheduled',
      nextFollowUpDate: vals.nextFollowUpDate,
      reminderNote: vals.reminderNote,
    };
    try {
      const modeMap: Record<string, string> = {
        Call: 'CALL',
        Email: 'EMAIL',
        Meeting: 'MEETING',
        WhatsApp: 'WHATSAPP',
        Other: 'OTHER',
      };
      const parsedDate = vals.nextFollowUpDate
        ? dayjs(vals.nextFollowUpDate, ['YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY'])
        : dayjs();
      const enquiryUuid = enquiryUuidMap[vals.enquiryId] || vals.enquiryId;
      const isCancelled = vals.enquiryStatus === 'Cancelled';
      const payload = {
        clientId: vals.clientId,
        enquiryId: enquiryUuid,
        followUpType: modeMap[String(vals.mode || 'Call')] || 'CALL',
        subject: vals.asked,
        notes: vals.response,
        followUpDate: (parsedDate.isValid() ? parsedDate : dayjs()).toISOString(),
        outcome: vals.outcome,
        enquiryStatus: vals.enquiryStatus,
        ...(isCancelled
          ? { status: 'CANCELLED', cancelReason: vals.cancelReason?.trim() }
          : {}),
      };
      if (editingFollowUpId) {
        const { clientId: _omitClientId, ...updatePayload } = payload;
        await followUpService.update(editingFollowUpId, updatePayload);
        notify.success('Follow-up updated');
      } else {
        await followUpService.create(payload);
        notify.success('Follow-up logged');
      }
      setEditingFollowUpId(null);
      setModalOpen(false);
      form.resetFields();
      await Promise.all([loadFollowUps(), loadEnquiries()]);
    } catch (err: any) {
      const msg = err?.message || (editingFollowUpId ? 'Failed to update follow-up' : 'Failed to log follow-up');
      notify.error(Array.isArray(msg) ? msg.join(', ') : msg);
    }
  };

  const handleAddInvoice = async () => {
    const vals = await form.validateFields();
    const proj = projects.find((p) => p.projectId === vals.projectId);
    const amt = Number(vals.amount || 0);
    const gst = Math.round(amt * 0.18);
    const next: CrmInvoice = {
      invoiceId: `INV-2026-${Math.floor(100 + Math.random() * 899)}`,
      clientId: proj?.clientId || '',
      clientName: proj?.clientName || '',
      projectId: proj?.projectId || '',
      projectName: proj?.projectName || '',
      issueDate: dayjs().format('YYYY-MM-DD'),
      dueDate: dayjs().add(15, 'day').format('YYYY-MM-DD'),
      amount: amt,
      gstAmount: gst,
      totalAmount: amt + gst,
      status: 'Sent',
    };
    const updated = [next, ...invoices];
    setInvoices(updated);
    safeStorage.setItem('crm_invoices_v1', updated);
    setModalOpen(false);
    form.resetFields();
    message.success(`Invoice ${next.invoiceId} generated`);
  };

  const exportCsv = (filename: string, rows: Record<string, unknown>[]) => {
    if (!rows.length) {
      message.warning('No rows to export');
      return;
    }
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    message.success(`Exported ${rows.length} records`);
  };

  const archivedProjects = useMemo(
    () => projects.filter((p) => p.projectStatus === 'Archived' || p.projectStatus === 'Completed'),
    [projects],
  );

  const headerMap: Record<ClientHubSection, { eyebrow: string; title: string; subtitle: string; addLabel?: string }> = {
    enquiries: {
      eyebrow: 'CLIENT MANAGEMENT / ENQUIRIES',
      title: 'Client Enquiries',
      subtitle: 'Capture requirements, manage quotation discussions, and convert approved enquiries into projects.',
      addLabel: 'New Enquiry',
    },
    followups: {
      eyebrow: 'CLIENT MANAGEMENT / COMMUNICATION',
      title: 'Follow-ups & Communication',
      subtitle: 'Track calls, WhatsApp, emails, meetings, upcoming reminders, and missed follow-ups.',
      addLabel: 'Log Follow-up',
    },
    invoices: {
      eyebrow: 'CLIENT MANAGEMENT / INVOICES',
      title: 'Client Invoices',
      subtitle: 'Generate GST-compliant client invoices, track due dates, and print PDF copies.',
      addLabel: 'Create Invoice',
    },
    archived: {
      eyebrow: 'CLIENT MANAGEMENT / ARCHIVE',
      title: 'Completed & Archived Projects',
      subtitle: 'Read-only historical archive of completed engagements, deliverables, and payment settlements.',
    },
    reports: {
      eyebrow: 'CLIENT MANAGEMENT / REPORTS',
      title: 'Client Lifecycle Reports',
      subtitle: 'Export client registrations, enquiry conversions, project progress, and payment collections.',
    },
  };

  const meta = headerMap[section];

  return (
    <div className="reports-module">
      <div className="reports-hero">
        <div>
          <div className="reports-hero__eyebrow">{meta.eyebrow}</div>
          <Title level={2} className="reports-hero__title">{meta.title}</Title>
          <div className="reports-hero__subtitle">{meta.subtitle}</div>
        </div>
        <Space className="reports-hero__actions">
          {section === 'reports' && (
            <>
              <Button icon={<Download size={15} />} onClick={() => exportCsv('client-lifecycle-report.csv', projects as unknown as Record<string, unknown>[])}>
                Export CSV
              </Button>
              <Button type="primary" icon={<Printer size={15} />} onClick={() => window.print()}>
                Export PDF
              </Button>
            </>
          )}
          {meta.addLabel && (
            <Button
              type="primary"
              icon={<Plus size={15} />}
              onClick={() => {
                setEditingEnquiryId(null);
                setEditingEnquiryStatus(null);
                setEditingFollowUpId(null);
                form.resetFields();
                setModalOpen(true);
              }}
            >
              {meta.addLabel}
            </Button>
          )}
        </Space>
      </div>

      <div className="reports-filter-bar">
        <Space wrap size="middle">
          <Input allowClear prefix={<Search size={14} />} placeholder="Search client, title, or ID..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 250 }} />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 170 }}
            options={
              section === 'followups'
                ? [
                    { value: 'all', label: 'All Statuses' },
                    { value: 'PENDING', label: 'Pending' },
                    { value: 'COMPLETED', label: 'Converted' },
                    { value: 'CANCELLED', label: 'Cancelled' },
                  ]
                : [
                    { value: 'all', label: 'All Statuses' },
                    { value: 'Quotation Sent', label: 'Quotation Sent' },
                    { value: 'Converted', label: 'Converted' },
                    { value: 'Overdue', label: 'Overdue' },
                  ]
            }
          />
          <RangePicker value={dateRange} onChange={(v) => setDateRange(v)} />
        </Space>
      </div>

      {section === 'enquiries' && (
        <Card variant='borderless' className="reports-panel-card">
          <Table
            rowKey="id"
            dataSource={enquiries.filter((e) => (statusFilter === 'all' || e.status === statusFilter) && (!search || e.title.toLowerCase().includes(search.toLowerCase()) || e.clientName.toLowerCase().includes(search.toLowerCase())))}
            pagination={{ pageSize: 8 }}
            columns={[
              { title: 'Enquiry No', dataIndex: 'id', key: 'id', width: 110 },
              {
                title: 'Client Name',
                dataIndex: 'clientName',
                key: 'clientName',
                render: (name: string, rec) => (
                  <Button type="link" style={{ padding: 0 }} onClick={() => setProfileClient(clients.find((c) => c.clientId === rec.clientId) || null)}>
                    {name}
                  </Button>
                ),
              },
              {
                title: 'Relationship Manager',
                dataIndex: 'relationshipManager',
                key: 'relationshipManager',
                render: (v: string, rec: any) => v || (rec.assignedEmployee && rec.assignedEmployee !== 'Unassigned' ? rec.assignedEmployee : '—'),
              },
              { title: 'Enquiry / Project Name', dataIndex: 'title', key: 'title' },
              { title: 'Requirement', dataIndex: 'requirements', key: 'requirements', render: (v: string) => v || '—' },
              { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={s === 'Converted' ? 'green' : s === 'Lost' ? 'red' : 'blue'}>{s}</Tag> },
              {
                title: 'Actions',
                key: 'actions',
                render: (_, rec) => (
                  <Dropdown
                      trigger={['click']}
                      menu={{
                        items: [
                          {
                            key: 'edit',
                            label: 'Edit',
                            onClick: () => {
                              form.resetFields();
                              setEditingEnquiryId((rec as any).backendId);
                              setEditingEnquiryStatus(rec.status || 'New');
                              form.setFieldsValue({
                                clientId: rec.clientId || undefined,
                                title: rec.title,
                                requirements: rec.requirements,
                                expectedBudget: rec.expectedBudget,
                                status: rec.status || 'New',
                                assignedEmployeeId:
                                  (rec as any).assignedEmployeeId ||
                                  (clients.find((c) => c.clientId === rec.clientId) as any)?.relationshipManagerId ||
                                  undefined,
                              });
                              setModalOpen(true);
                            },
                          },
                          {
                            key: 'view',
                            label: 'View Details',
                            onClick: () => {
                              const found = clients.find((c) => c.clientId === rec.clientId);
                              if (found) setProfileClient(found);
                            },
                          },
                          { type: 'divider' },
                          {
                            key: 'delete',
                            label: 'Delete',
                            danger: true,
                            onClick: () => {
                              Modal.confirm({
                                title: 'Delete this enquiry?',
                                okText: 'Delete',
                                okButtonProps: { danger: true },
                                onOk: async () => {
                                  try {
                                    const uuid = enquiryUuidMap[rec.id] || rec.id;
                                    await enquiryService.updateStatus(uuid, 'LOST');
                                    notify.success('Enquiry deleted');
                                    await loadEnquiries();
                                  } catch {
                                    notify.error('Failed to delete enquiry');
                                  }
                                },
                              });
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
        </Card>
      )}

      {section === 'followups' && (
        <Card variant='borderless' className="reports-panel-card">
          {followUps.length ? (
            <Table
              rowKey="id"
              dataSource={followUps.filter((f) => {
                if (!f.nextFollowUpDate) return false;
                const st = (f as any).status;
                if (statusFilter !== 'all' && st !== statusFilter) return false;
                if (search) {
                  const q = search.toLowerCase();
                  return (
                    ((f as any).clientName || '').toLowerCase().includes(q) ||
                    f.asked.toLowerCase().includes(q) ||
                    ((f as any).enquiryCode || '').toLowerCase().includes(q)
                  );
                }
                return true;
              })}
              pagination={{ pageSize: 8 }}
              columns={[
                { title: 'Enquiry No', dataIndex: 'enquiryCode', key: 'enquiryCode', width: 110, render: (v: string) => v || '-' },
                { title: 'Client', dataIndex: 'clientName', key: 'clientName', render: (v: string) => v || '-' },
                {
                  title: 'Relationship Manager',
                  dataIndex: 'relationshipManager',
                  key: 'relationshipManager',
                  render: (v: string, rec: any) => v || (rec.assignedTo && rec.assignedTo !== 'Unassigned' ? rec.assignedTo : '—'),
                },
                { title: 'Date', dataIndex: 'date', key: 'date', render: (v: string) => v || '-' },
                { title: 'Mode', dataIndex: 'mode', key: 'mode', render: (m: string) => <Tag color="blue">{m || '-'}</Tag> },
                { title: 'Client Asked', dataIndex: 'asked', key: 'asked', render: (v: string) => v || '-' },
                { title: 'Our Response', dataIndex: 'response', key: 'response', render: (v: string) => v || '-' },
                { title: 'Next Follow-up', dataIndex: 'nextFollowUpDate', key: 'nextFollowUpDate', render: (v: string) => v || '-' },
                {
                  title: 'Status',
                  dataIndex: 'statusLabel',
                  key: 'status',
                  render: (s: string, rec: any) => (
                    <div>
                      <Tag color={rec.status === 'COMPLETED' ? 'green' : rec.status === 'CANCELLED' ? 'red' : 'gold'}>{s || 'Pending'}</Tag>
                      {rec.status === 'CANCELLED' ? (
                        <Tooltip title={rec.cancelReason || 'No reason recorded'}>
                          <div
                            style={{
                              fontSize: 12,
                              color: rec.cancelReason ? '#cf1322' : '#64748b',
                              marginTop: 4,
                              maxWidth: 200,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {rec.cancelReason || 'No reason recorded'}
                          </div>
                        </Tooltip>
                      ) : null}
                    </div>
                  ),
                },
                {
                  title: 'Actions',
                  key: 'actions',
                  width: 80,
                  render: (_: unknown, rec: EnquiryFollowUpItem) => (
                    <Dropdown
                      trigger={['click']}
                      menu={{
                        items: [
                          {
                            key: 'edit',
                            label: 'Edit',
                            onClick: () => {
                              form.resetFields();
                              setEditingFollowUpId(followUpUuidMap[rec.id] || rec.id);
                              const rawEnqId = (rec as any).enquiryId;
                              const matchedEnq = rawEnqId
                                ? enquiries.find((e) => (e as any).backendId === rawEnqId || e.id === rawEnqId)
                                : undefined;
                              const matchedClient = clients.find((c) => c.clientId === rec.clientId);
                              form.setFieldsValue({
                                enquiryId: matchedEnq ? matchedEnq.id : (rawEnqId || undefined),
                                clientId: rec.clientId,
                                clientNameReadonly:
                                  (rec as any).clientName ||
                                  matchedEnq?.clientName ||
                                  matchedClient?.clientName ||
                                  '',
                                clientPhoneReadonly:
                                  (rec as any).phone ||
                                  (matchedEnq as any)?.phone ||
                                  matchedClient?.mobileNumber ||
                                  '',
                                mode: rec.mode,
                                asked: rec.asked,
                                response: rec.response,
                                nextFollowUpDate: rec.nextFollowUpDate,
                                outcome: (rec as unknown as { outcome?: string }).outcome,
                                cancelReason: (rec as any).cancelReason || '',
                                enquiryStatus:
                                  (rec as any).status === 'CANCELLED'
                                    ? 'Cancelled'
                                    : (rec as any).enquiryStatus,
                              });
                              setModalOpen(true);
                            },
                          },
                          ...((rec as any).status === 'PENDING'
                            ? [
                                {
                                  key: 'complete',
                                  label: 'Mark Converted',
                                  onClick: async () => {
                                    try {
                                      const uuid = followUpUuidMap[rec.id] || rec.id;
                                      await followUpService.complete(uuid);
                                      notify.success('Follow-up marked as converted');
                                      await loadFollowUps();
                                    } catch (err: any) {
                                      notify.error(err?.message || 'Failed to convert follow-up');
                                    }
                                  },
                                },
                                {
                                  key: 'cancel',
                                  label: 'Cancel Follow-up',
                                  danger: true,
                                  onClick: () => {
                                    const uuid = followUpUuidMap[rec.id] || rec.id;
                                    setCancelFollowUpId(uuid);
                                    setCancelReason('');
                                  },
                                },
                              ]
                            : []),
                        ],
                      }}
                    >
                      <Button type="text" size="small" icon={<MoreVertical size={16} />} />
                    </Dropdown>
                  ),
                },
              ]}
            />
          ) : (
            <Empty description="No follow-ups logged yet. Click 'Log Follow-up' to add one." />
          )}
        </Card>
      )}

      {section === 'invoices' && (
        <Card variant='borderless' className="reports-panel-card">
          <Table
            rowKey="invoiceId"
            dataSource={invoices}
            pagination={{ pageSize: 8 }}
            columns={[
              { title: 'Invoice #', dataIndex: 'invoiceId', key: 'invoiceId' },
              { title: 'Client', dataIndex: 'clientName', key: 'clientName' },
              { title: 'Project', dataIndex: 'projectName', key: 'projectName' },
              { title: 'Base Amount', dataIndex: 'amount', key: 'amount', render: (v: number) => formatINR(v) },
              { title: 'GST (18%)', dataIndex: 'gstAmount', key: 'gstAmount', render: (v: number) => formatINR(v) },
              { title: 'Total', dataIndex: 'totalAmount', key: 'totalAmount', render: (v: number) => <Text strong>{formatINR(v)}</Text> },
              { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate' },
              { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={s === 'Paid' ? 'green' : s === 'Overdue' ? 'red' : 'blue'}>{s}</Tag> },
              { title: 'Print', key: 'print', render: () => <Button size="small" icon={<Printer size={13} />} onClick={() => window.print()}>PDF</Button> },
            ]}
          />
        </Card>
      )}

      {section === 'archived' && (
        <Card variant='borderless' className="reports-panel-card">
          {dbArchivedProjects.length ? (
            <Table
              loading={hubLoading}
              rowKey="id"
              dataSource={dbArchivedProjects.filter((p) => {
                const q = search.trim().toLowerCase();
                if (!q) return true;
                return (
                  p.name?.toLowerCase().includes(q) ||
                  p.code?.toLowerCase().includes(q) ||
                  p.id?.toLowerCase().includes(q) ||
                  p.client?.name?.toLowerCase().includes(q)
                );
              })}
              pagination={{ pageSize: 8 }}
              columns={[
                { title: 'Project ID', dataIndex: 'code', key: 'code', render: (c: string | null, r: any) => c || r.id.slice(0, 8).toUpperCase() },
                { title: 'Project Name', dataIndex: 'name', key: 'name' },
                { title: 'Client', dataIndex: ['client', 'name'], key: 'clientName', render: (v: string) => v || '—' },
                { title: 'Value', dataIndex: 'projectValue', key: 'projectValue', render: (v: number) => formatINR(Number(v || 0)) },
                { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={s === 'Completed' ? 'green' : 'default'}>{s}</Tag> },
                {
                  title: 'Actions',
                  key: 'actions',
                  render: (_: any, r: any) => (
                    <Space size={6}>
                      <Button
                        size="small"
                        icon={<Eye size={14} />}
                        onClick={() => void handleViewArchivedProject(r)}
                      >
                        View
                      </Button>
                      {r.status === 'Archived' || r.isArchived ? (
                        <Button size="small" type="primary" onClick={() => handleRestoreProject(r.id)}>
                          Restore
                        </Button>
                      ) : null}
                    </Space>
                  ),
                },
              ]}
            />
          ) : (
            <Empty description="No completed or archived projects yet" />
          )}
        </Card>
      )}

      {section === 'reports' && (
        <Space orientation="vertical" size="large" style={{ width: '100%' }}>
          <Row gutter={[14, 14]}>
            <Col xs={24} sm={12} lg={6}><Card variant='borderless' className="reports-kpi-card"><Text type="secondary">Total Clients</Text><Title level={3}>{dbReport?.summary.totalClients ?? 0}</Title></Card></Col>
            <Col xs={24} sm={12} lg={6}><Card variant='borderless' className="reports-kpi-card"><Text type="secondary">Total Project Value</Text><Title level={3}>{formatINR(dbReport?.summary.totalProjectValue ?? 0)}</Title></Card></Col>
            <Col xs={24} sm={12} lg={6}><Card variant='borderless' className="reports-kpi-card"><Text type="secondary">Total Invoiced</Text><Title level={3}>{formatINR(dbReport?.summary.totalInvoiced ?? 0)}</Title></Card></Col>
            <Col xs={24} sm={12} lg={6}><Card variant='borderless' className="reports-kpi-card"><Text type="secondary">Payments Recorded</Text><Title level={3} style={{ color: '#16a34a' }}>{formatINR(dbReport?.summary.totalPaid ?? 0)}</Title></Card></Col>
          </Row>
          <Card title="Client-wise Revenue & Project Summary" variant='borderless' className="reports-panel-card">
            <Table
              loading={hubLoading}
              rowKey="clientId"
              dataSource={(dbReport?.rows ?? []).filter((r) => {
                const q = search.trim().toLowerCase();
                if (!q) return true;
                return r.clientName.toLowerCase().includes(q);
              })}
              pagination={{ pageSize: 8 }}
              columns={[
                { title: 'Client', dataIndex: 'clientName', key: 'clientName' },
                { title: 'Projects', dataIndex: 'projectsCount', key: 'projectsCount' },
                { title: 'Project Value', dataIndex: 'projectValue', key: 'projectValue', render: (v: number) => formatINR(v) },
                { title: 'Invoiced', dataIndex: 'invoicedAmount', key: 'invoicedAmount', render: (v: number) => formatINR(v) },
                { title: 'Paid', dataIndex: 'paidAmount', key: 'paidAmount', render: (v: number) => <Text style={{ color: '#16a34a' }}>{formatINR(v)}</Text> },
                { title: 'Pending', dataIndex: 'pendingAmount', key: 'pendingAmount', render: (v: number) => <Text style={{ color: v > 0 ? '#dc2626' : '#16a34a' }}>{formatINR(v)}</Text> },
              ]}
            />
          </Card>
        </Space>
      )}

      <Modal
        forceRender
        open={modalOpen}
        title={
          editingFollowUpId
            ? 'Edit Follow-up'
            : editingEnquiryId
              ? 'Edit Enquiry'
              : meta.addLabel
        }
        onCancel={() => {
          setModalOpen(false);
          setEditingFollowUpId(null);
          setEditingEnquiryId(null);
          setEditingEnquiryStatus(null);
          form.resetFields();
        }}
        onOk={() => {
          if (section === 'enquiries') void handleAddEnquiry();
          else if (section === 'followups') void handleAddFollowUp();
          else if (section === 'invoices') void handleAddInvoice();
        }}
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          {section === 'enquiries' && (
            <>
              <Form.Item name="clientId" label="Client">
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select client (optional for new prospect)"
                  options={clients.map((c) => ({ value: c.clientId, label: c.clientName }))}
                  onChange={(clientId) => {
                    const matched = clients.find((c) => c.clientId === clientId) as
                      | (ClientItem & { relationshipManagerId?: string })
                      | undefined;
                    form.setFieldValue(
                      'assignedEmployeeId',
                      matched?.relationshipManagerId || undefined,
                    );
                  }}
                />
              </Form.Item>
              <Form.Item name="assignedEmployeeId" label="Relationship Manager / Assigned To">
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select manager"
                  options={employeeOptions.map((e) => ({
                    value: e.id,
                    label: e.roleOrDept ? `${e.name} (${e.roleOrDept})` : e.name,
                  }))}
                />
              </Form.Item>
              <Form.Item name="title" label="Enquiry Title" rules={[{ required: true }]}><Input /></Form.Item>
              <Form.Item name="requirements" label="Requirements"><Input.TextArea rows={2} /></Form.Item>
              <Form.Item name="status" label="Status" initialValue="New">
                <Select options={['New', 'In Progress', 'Follow-up', 'Converted', 'Lost'].map((s) => ({ value: s, label: s }))} />
              </Form.Item>
            </>
          )}
          {section === 'followups' && (
            <>
              <Form.Item name="enquiryId" label="Enquiry" rules={[{ required: true, message: 'Please select an enquiry' }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select Enquiry (No - Client - Subject)"
                  options={enquiries
                    .filter((e) => Boolean(e.nextFollowUpDate) && (editingFollowUpId || (e.status !== 'Converted' && e.status !== 'Lost')))
                    .map((e) => ({
                      value: e.id,
                      label: `${e.id} - ${e.clientName} - ${e.title}`,
                    }))}
                  onChange={(val) => {
                    const selected = enquiries.find((e) => e.id === val);
                    if (selected) {
                      const matchedClient = clients.find((c) => c.clientId === selected.clientId);
                      form.setFieldsValue({
                        clientId: selected.clientId,
                        clientNameReadonly: selected.clientName || matchedClient?.clientName || '',
                        clientPhoneReadonly:
                          matchedClient?.mobileNumber || (selected as any).phone || '',
                      });
                    }
                  }}
                />
              </Form.Item>
              <Form.Item name="clientId" hidden><Input /></Form.Item>
              <Row gutter={12}>
                <Col span={12}>
                  <Form.Item
                    name="clientNameReadonly"
                    label="Client Name"
                    rules={[{ required: true, message: 'Client Name is required' }]}
                  >
                    <Input />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="clientPhoneReadonly"
                    label="Phone"
                    rules={[{ required: true, message: 'Phone is required' }]}
                  >
                    <Input />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item name="mode" label="Mode" initialValue="Call" rules={[{ required: true }]}>
                <Select options={['Call', 'WhatsApp', 'Meeting', 'Email'].map((m) => ({ value: m, label: m }))} />
              </Form.Item>
              <Form.Item name="asked" label="What Client Asked" rules={[{ required: true }]}><Input /></Form.Item>
              <Form.Item name="response" label="Our Response" rules={[{ required: true }]}><Input /></Form.Item>
              <Form.Item name="enquiryStatus" label="Status" initialValue="Follow-up" rules={[{ required: true }]}>
                <Select options={['In Progress', 'Follow-up', 'Converted', 'Lost', 'Cancelled'].map((s) => ({ value: s, label: s }))} />
              </Form.Item>
              <Form.Item noStyle shouldUpdate={(prev, cur) => prev.enquiryStatus !== cur.enquiryStatus}>
                {({ getFieldValue }) => {
                  const st = getFieldValue('enquiryStatus');
                  if (st === 'Cancelled') {
                    return (
                      <Form.Item
                        name="cancelReason"
                        label="Cancel Reason"
                        rules={[
                          { required: true, message: 'Cancel reason is required' },
                          {
                            validator: (_, v) =>
                              String(v || '').trim()
                                ? Promise.resolve()
                                : Promise.reject(new Error('Cancel reason is required')),
                          },
                        ]}
                      >
                        <Input.TextArea rows={3} placeholder="Enter cancel reason..." />
                      </Form.Item>
                    );
                  }
                  if (st === 'Converted' || st === 'Lost') {
                    return null;
                  }
                  return (
                    <Form.Item
                      name="nextFollowUpDate"
                      label="Next Follow-up Date"
                      rules={[
                        {
                          required: st === 'Follow-up',
                          message: 'Next Follow-up Date is required',
                        },
                        {
                          validator: async (_, value) => {
                            if (!value) return;
                            const parsed = dayjs(value, 'YYYY-MM-DD', true);
                            if (!parsed.isValid()) {
                              throw new Error('Use YYYY-MM-DD format');
                            }
                            if (!editingFollowUpId && parsed.isBefore(dayjs().startOf('day'))) {
                              throw new Error('Date must be today or later');
                            }
                          },
                        },
                      ]}
                    >
                      <Input placeholder="YYYY-MM-DD" />
                    </Form.Item>
                  );
                }}
              </Form.Item>
            </>
          )}
          {section === 'invoices' && (
            <>
              <Form.Item name="projectId" label="Project" rules={[{ required: true }]}>
                <Select options={projects.map((p) => ({ value: p.projectId, label: `${p.projectName} (${p.clientName})` }))} />
              </Form.Item>
              <Form.Item name="amount" label="Base Amount (INR)" rules={[{ required: true }]}>
                <InputNumber style={{ width: '100%' }} min={1} />
              </Form.Item>
            </>
          )}
        </Form>
      </Modal>

      <Drawer
        open={Boolean(profileClient)}
        title={profileClient ? `360° Client Profile — ${profileClient.clientName}` : ''}
        size={680}
        onClose={() => setProfileClient(null)}
      >
        {profileClient && (
          <Descriptions bordered column={2} size="small">
            <Descriptions.Item label="Client ID">{profileClient.clientId}</Descriptions.Item>
            <Descriptions.Item label="Status"><Tag color="blue">{profileClient.clientStatus}</Tag></Descriptions.Item>
            <Descriptions.Item label="Contact Person">{profileClient.contactPerson}</Descriptions.Item>
            <Descriptions.Item label="Phone">{profileClient.mobileNumber}</Descriptions.Item>
            <Descriptions.Item label="Email">{profileClient.email}</Descriptions.Item>
            <Descriptions.Item label="Billing Address">{profileClient.billingAddress}</Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>

      <Drawer
        open={Boolean(viewingProject)}
        title={
          viewingProject
            ? `Project Details — ${viewingProject.code ? `${viewingProject.code} ` : ''}${viewingProject.name}`
            : 'Project Details'
        }
        size={680}
        onClose={() => {
          setViewingProject(null);
          setViewingProjectTasks([]);
          setViewingProjectPaid(0);
        }}
      >
        {viewingProject && (
          <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="Project ID">
                {viewingProject.code || viewingProject.id.slice(0, 8).toUpperCase()}
              </Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={viewingProject.status === 'Completed' ? 'green' : 'default'}>
                  {viewingProject.status}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Project Name" span={2}>
                {viewingProject.name}
              </Descriptions.Item>
              <Descriptions.Item label="Client">
                {viewingProject.client?.name || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Project Manager">
                {viewingProject.manager
                  ? `${viewingProject.manager.firstName} ${viewingProject.manager.lastName}`.trim()
                  : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Team Leader">
                {viewingProject.teamLeader
                  ? `${viewingProject.teamLeader.firstName} ${viewingProject.teamLeader.lastName}`.trim()
                  : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Assigned Team">
                {viewingProject.assignedTeam || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Team Members" span={2}>
                {viewingProject.projectMembers && viewingProject.projectMembers.length > 0
                  ? viewingProject.projectMembers
                      .map((m) => `${m.employee.firstName} ${m.employee.lastName}`.trim())
                      .join(', ')
                  : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Start Date">
                {viewingProject.startDate
                  ? dayjs(viewingProject.startDate).format('DD-MM-YYYY')
                  : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="End Date">
                {viewingProject.deadline
                  ? dayjs(viewingProject.deadline).format('DD-MM-YYYY')
                  : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Project Value">
                {formatINR(Number(viewingProject.projectValue || 0))}
              </Descriptions.Item>
              <Descriptions.Item label="Amount Paid">
                <Text style={{ color: '#16a34a', fontWeight: 600 }}>
                  {formatINR(viewingProjectPaid)}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Balance" span={2}>
                <Text strong>
                  {formatINR(
                    Math.max(0, Number(viewingProject.projectValue || 0) - viewingProjectPaid),
                  )}
                </Text>
              </Descriptions.Item>
              {viewingProject.description ? (
                <Descriptions.Item label="Description" span={2}>
                  {viewingProject.description}
                </Descriptions.Item>
              ) : null}
            </Descriptions>

            <div>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                Tasks ({viewingProjectTasks.length})
              </Text>
              <Table
                loading={viewingProjectLoading}
                size="small"
                rowKey="id"
                pagination={{ pageSize: 5 }}
                dataSource={viewingProjectTasks}
                locale={{ emptyText: <Empty description="No tasks for this project" /> }}
                columns={[
                  { title: 'Task', dataIndex: 'title', key: 'title' },
                  {
                    title: 'Assignee',
                    key: 'assignee',
                    render: (_: unknown, t: BackendTask) =>
                      t.assignedEmployee
                        ? `${t.assignedEmployee.firstName} ${t.assignedEmployee.lastName}`.trim()
                        : '—',
                  },
                  {
                    title: 'Due Date',
                    dataIndex: 'dueDate',
                    key: 'dueDate',
                    render: (d: string | null | undefined) =>
                      d ? dayjs(d).format('DD-MM-YYYY') : '—',
                  },
                  {
                    title: 'Status',
                    dataIndex: 'status',
                    key: 'status',
                    render: (s: string) => (
                      <Tag
                        color={
                          s === 'Done'
                            ? 'green'
                            : s === 'Review'
                              ? 'purple'
                              : s === 'In Progress'
                                ? 'blue'
                                : 'default'
                        }
                      >
                        {s}
                      </Tag>
                    ),
                  },
                ]}
              />
            </div>
          </Space>
        )}
      </Drawer>
      <Modal
        title="Cancel Follow-up"
        open={Boolean(cancelFollowUpId)}
        onCancel={() => {
          if (!cancelSaving) {
            setCancelFollowUpId(null);
            setCancelReason('');
          }
        }}
        okText="Confirm Cancel"
        cancelText="Back"
        confirmLoading={cancelSaving}
        okButtonProps={{
          danger: true,
          disabled: cancelSaving || !cancelReason.trim(),
        }}
        cancelButtonProps={{ disabled: cancelSaving }}
        onOk={async () => {
          if (!cancelFollowUpId || !cancelReason.trim()) return;
          setCancelSaving(true);
          try {
            await followUpService.cancel(cancelFollowUpId, cancelReason.trim());
            notify.success('Follow-up cancelled');
            setCancelFollowUpId(null);
            setCancelReason('');
            await loadFollowUps();
          } catch {
            notify.error('Failed to cancel follow-up');
          } finally {
            setCancelSaving(false);
          }
        }}
      >
        <div style={{ marginBottom: 8, fontWeight: 500 }}>
          Reason <span style={{ color: '#ff4d4f' }}>*</span>
        </div>
        <Input.TextArea
          rows={3}
          placeholder="Enter cancel reason..."
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
        />
      </Modal>
    </div>
  );
};

export default ClientLifecycleHubPage;
