import React, { useEffect, useState } from 'react';
import {
  Alert,
  App as AntdApp,
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Drawer,
  Form,
  Grid,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
  Upload,
} from 'antd';
import dayjs from 'dayjs';
import { Edit, Eye, Plus, Upload as UploadIcon } from 'lucide-react';
import { projectService, type BackendProject } from '../../services/projectService';
import { clientService } from '../../services/clientService';
import { employeeService } from '../../services/employeeService';
import { taskService, type BackendTask } from '../../services/taskService';
import '../reports/ReportsAnalyticsPage.css';

const { Title, Text } = Typography;

type ProjectWithMembers = BackendProject & {
  paymentStatus?: string | null;
  projectMembers?: Array<{
    employeeId: string;
    employee: { id: string; employeeCode?: string | null; firstName: string; lastName: string };
  }>;
};

export const ProjectCreationAutomationPage: React.FC = () => {
  const { message } = AntdApp.useApp();
  const screens = Grid.useBreakpoint();
  const isMdOrUp = !!screens.md;
  const [projects, setProjects] = useState<ProjectWithMembers[]>([]);
  const [clients, setClients] = useState<Array<{ id: string; code?: string | null; name: string }>>([]);
  const [tasks, setTasks] = useState<BackendTask[]>([]);
  const [employees, setEmployees] = useState<Array<{ id: string; userId?: string | null; name: string }>>([]);
  const [projectManagers, setProjectManagers] = useState<Array<{ id: string; name: string }>>([]);
  const [teamLeaders, setTeamLeaders] = useState<Array<{ id: string; userId?: string | null; name: string; role?: string }>>([]);
  const [loadingManagers, setLoadingManagers] = useState(false);
  const [loadingTeamLeaders, setLoadingTeamLeaders] = useState(false);
  const [managerError, setManagerError] = useState<string | null>(null);
  const [teamLeaderError, setTeamLeaderError] = useState<string | null>(null);
  const [deptError, setDeptError] = useState<string | null>(null);
  const [departments, setDepartments] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formDrawerOpen, setFormDrawerOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectWithMembers | null>(null);
  const [viewingProject, setViewingProject] = useState<ProjectWithMembers | null>(null);
  const [deliverables, setDeliverables] = useState<string[]>([]);
  const [deliverableInput, setDeliverableInput] = useState('');
  const [form] = Form.useForm();
  const selectedClientId = Form.useWatch('clientId', form) as string | undefined;

  const loadData = async () => {
    setLoading(true);
    setLoadingManagers(true);
    setLoadingTeamLeaders(true);
    setManagerError(null);
    setTeamLeaderError(null);
    setDeptError(null);
    const extractErr = (err: unknown, fallback: string) => {
      const e = err as { response?: { data?: { message?: string | string[] } }; message?: string };
      const apiMsg = e?.response?.data?.message;
      if (Array.isArray(apiMsg)) return apiMsg.join(', ');
      if (typeof apiMsg === 'string' && apiMsg.trim()) return apiMsg;
      return e?.message || fallback;
    };
    try {
      const [projRes, clientRes, taskRes, empRes, deptRes, pmRes, tlRes] = await Promise.all([
        projectService.getAll({ limit: 100 }),
        clientService.getAll({ limit: 100 }).catch(() => ({ items: [] })),
        taskService.getAll(),
        employeeService.getAll({ limit: 100, status: 'Active' }),
        employeeService.getDepartments().catch((err: unknown) => {
          setDeptError(extractErr(err, 'Failed to load teams'));
          return [];
        }),
        projectService.getManagers().catch((err: unknown) => {
          setManagerError(extractErr(err, 'Failed to load project managers'));
          return [];
        }),
        employeeService
          .getAll({ limit: 100, status: 'Active', role: 'TEAM_LEAD', throwOnError: true })
          .catch((err: unknown) => {
            setTeamLeaderError(extractErr(err, 'Failed to load team leaders'));
            return { items: [], total: 0 };
          }),
      ]);
      const projItems = (projRes.items || []) as ProjectWithMembers[];
      setProjects(projItems);
      const clientMap = new Map<string, { id: string; code?: string | null; name: string }>();
      for (const c of clientRes.items || []) {
        clientMap.set(c.id, { id: c.id, code: c.code, name: c.name });
      }
      for (const p of projItems) {
        if (p.client && !clientMap.has(p.client.id)) {
          clientMap.set(p.client.id, { id: p.client.id, code: p.client.code, name: p.client.name });
        }
      }
      setClients(Array.from(clientMap.values()));
      setTasks(taskRes);
      setDepartments(Array.isArray(deptRes) ? deptRes : []);
      const mapEmp = (e: { id: string; userId?: string | null; role?: string; firstName: string; lastName: string; employeeCode?: string | null }) => ({
        id: e.id,
        userId: e.userId,
        role: e.role,
        name: `${e.firstName} ${e.lastName}`.trim() || e.employeeCode || 'Employee',
      });
      setEmployees((empRes.items || []).map(mapEmp));
      setProjectManagers(Array.isArray(pmRes) ? pmRes : []);
      setTeamLeaders((tlRes.items || []).map(mapEmp));
    } catch {
      message.error('Failed to load projects');
    } finally {
      setLoading(false);
      setLoadingManagers(false);
      setLoadingTeamLeaders(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const clearProjectFields = (keepClientId?: string) => {
    setEditingProject(null);
    setDeliverables([]);
    setDeliverableInput('');
    form.resetFields();
    if (keepClientId) {
      form.setFieldsValue({ clientId: keepClientId });
    }
  };

  const mapRecordToFormValues = (record: ProjectWithMembers) => ({
    projectCode: record.code || record.id.slice(0, 8),
    clientId: record.clientId || record.client?.id || undefined,
    existingProjectId: record.id,
    name: record.name,
    projectType: record.projectType || undefined,
    category: record.category || undefined,
    projectValue: record.projectValue !== null && record.projectValue !== undefined ? Number(record.projectValue) : undefined,
    advanceAmount: record.advanceAmount !== null && record.advanceAmount !== undefined ? Number(record.advanceAmount) : undefined,
    priority: record.priority || 'Medium',
    status: record.status || 'Active',
    paymentStatus: record.paymentStatus || 'Pending',
    paymentTerms: record.paymentTerms || 'Net 30',
    paymentNotes: record.paymentNotes || '',
    objectives: record.objectives || '',
    scope: record.scope || '',
    description: record.description || '',
    techStack: record.techStack || [],
    requiredSkills: record.requiredSkills || [],
    memberIds: (record.projectMembers || []).map((m) => m.employeeId),
    managerId: record.managerId || undefined,
    teamLeaderId: record.teamLeaderId || undefined,
    assignedTeam: record.assignedTeam || undefined,
    startDate: record.startDate ? dayjs(record.startDate) : undefined,
    deadline: record.deadline ? dayjs(record.deadline) : undefined,
  });

  const openCreateDrawer = () => {
    setEditingProject(null);
    setDeliverables([]);
    setDeliverableInput('');
    form.resetFields();
    setFormDrawerOpen(true);
  };

  const openEdit = (record: ProjectWithMembers) => {
    setEditingProject(record);
    form.setFieldsValue(mapRecordToFormValues(record));
    setDeliverables(record.deliverables || []);
    setDeliverableInput('');
    setFormDrawerOpen(true);
  };

  const closeFormDrawer = () => {
    setFormDrawerOpen(false);
    setEditingProject(null);
    setDeliverables([]);
    setDeliverableInput('');
    form.resetFields();
  };

  const handleSave = async (values: {
    clientId?: string;
    name?: string;
    projectType?: string;
    category?: string;
    projectValue?: number;
    advanceAmount?: number;
    priority?: string;
    status?: string;
    paymentStatus?: string;
    paymentTerms?: string;
    paymentNotes?: string;
    objectives?: string;
    scope?: string;
    description?: string;
    techStack?: string[];
    requiredSkills?: string[];
    memberIds?: string[];
    managerId?: string;
    teamLeaderId?: string;
    assignedTeam?: string;
    startDate?: dayjs.Dayjs;
    deadline?: dayjs.Dayjs;
  }) => {
    if (!editingProject && !values.clientId) {
      message.error('Please select a client');
      return;
    }
    if (values.startDate && values.deadline && values.deadline.isBefore(values.startDate, 'day')) {
      message.error('End Date must not be before Start Date');
      return;
    }

    const oldIds = (editingProject?.projectMembers || []).map((m) => m.employeeId);
    const nextIds = values.memberIds || [];
    const removedIds = oldIds.filter((id) => !nextIds.includes(id));
    if (editingProject && removedIds.length > 0) {
      const hasUnfinished = tasks.some(
        (t) =>
          t.projectId === editingProject.id &&
          t.status !== 'Done' &&
          t.assignedEmployeeId &&
          removedIds.includes(t.assignedEmployeeId),
      );
      if (hasUnfinished) {
        message.warning('Warning: One or more removed team members have unfinished tasks on this project.');
      }
    }

    setSaving(true);
    try {
      const payload = {
        ...(values.clientId ? { clientId: values.clientId } : {}),
        name: values.name,
        projectType: values.projectType,
        category: values.category,
        projectValue: values.projectValue !== undefined && values.projectValue !== null ? Number(values.projectValue) : undefined,
        advanceAmount: values.advanceAmount !== undefined && values.advanceAmount !== null ? Number(values.advanceAmount) : undefined,
        priority: values.priority,
        status: values.status,
        paymentStatus: values.paymentStatus,
        paymentTerms: values.paymentTerms,
        paymentNotes: values.paymentNotes,
        objectives: values.objectives,
        scope: values.scope,
        description: values.description,
        techStack: values.techStack || [],
        requiredSkills: values.requiredSkills || [],
        deliverables: Array.from(
          new Set(
            [...deliverables, deliverableInput]
              .map((d) => d.trim())
              .filter(Boolean),
          ),
        ),
        memberIds: nextIds,
        managerId: values.managerId || null,
        teamLeaderId: values.teamLeaderId || null,
        assignedTeam: values.assignedTeam || null,
        startDate: values.startDate ? values.startDate.format('YYYY-MM-DD') : undefined,
        deadline: values.deadline ? values.deadline.format('YYYY-MM-DD') : undefined,
      };
      if (editingProject) {
        await projectService.update(editingProject.id, payload);
        message.success('Project updated');
      } else {
        await projectService.create(payload);
        message.success('Project created');
      }
      closeFormDrawer();
      await loadData();
    } catch (err: unknown) {
      const typedErr = err as { response?: { data?: { message?: string | string[] } }; message?: string };
      const msg = typedErr?.response?.data?.message || typedErr?.message || 'Failed to save project';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setSaving(false);
    }
  };

  const renderFormSections = (opts: {
    isEditDrawer: boolean;
    delivList: string[];
    setDelivList: React.Dispatch<React.SetStateAction<string[]>>;
    delivInput: string;
    setDelivInput: React.Dispatch<React.SetStateAction<string>>;
  }) => (
    <>
          <Card size="small" title="1. Project Basic Details" style={{ marginBottom: 12, borderRadius: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <Form.Item name="projectCode" label="Project ID">
                <Input readOnly disabled placeholder="Auto-generated" />
              </Form.Item>
              <Form.Item name="clientId" label="Client" rules={[{ required: true, message: 'Please select a client' }]}>
                <Select
                  allowClear={!opts.isEditDrawer}
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select client"
                  options={clients.map((c) => ({
                    value: c.id,
                    label: c.code ? `${c.code} — ${c.name}` : c.name,
                  }))}
                  onChange={
                    opts.isEditDrawer
                      ? undefined
                      : (val) => {
                          clearProjectFields(val);
                          if (val) {
                            const clientProjects = projects.filter(
                              (p) => (p.clientId || p.client?.id) === val,
                            );
                            if (clientProjects.length === 1) {
                              openEdit(clientProjects[0]);
                            }
                          }
                        }
                  }
                />
              </Form.Item>
              {!opts.isEditDrawer && (
                <Form.Item name="existingProjectId" label="Existing Project (Optional)">
                  <Select
                    allowClear
                    showSearch
                    disabled={!selectedClientId}
                    optionFilterProp="label"
                    placeholder={selectedClientId ? 'Select existing project or leave empty' : 'Select a client first'}
                    options={projects
                      .filter((p) => (p.clientId || p.client?.id) === selectedClientId)
                      .map((p) => ({
                        value: p.id,
                        label: p.code ? `${p.code} — ${p.name}` : p.name,
                      }))}
                    onChange={(projId) => {
                      if (!projId) {
                        clearProjectFields(selectedClientId);
                        return;
                      }
                      const found = projects.find((p) => p.id === projId);
                      if (found) {
                        openEdit(found);
                      }
                    }}
                  />
                </Form.Item>
              )}
              <Form.Item name="name" label="Project Name" rules={[{ required: true }]}>
                <Input autoComplete="off" />
              </Form.Item>
              <Form.Item
                name="projectType"
                label="Project Type"
                rules={!opts.isEditDrawer && !editingProject ? [{ required: true, message: 'Please select project type' }] : undefined}
              >
                <Select
                  allowClear
                  placeholder="Select project type"
                  options={[
                    'Fixed Bid',
                    'Time & Material',
                    'Retainer',
                    'Dedicated Team',
                    'Support & Maintenance',
                    'Internal',
                  ].map((t) => ({ value: t, label: t }))}
                />
              </Form.Item>
              <Form.Item name="category" label="Category">
                <Select
                  allowClear
                  placeholder="Select category"
                  options={[
                    'Web Development',
                    'Mobile App',
                    'Cloud & API',
                    'ERP / CRM',
                    'UI/UX Design',
                    'Data & AI',
                    'DevOps & Infrastructure',
                    'QA & Testing',
                    'Consulting',
                  ].map((c) => ({ value: c, label: c }))}
                />
              </Form.Item>
              <Form.Item name="priority" label="Priority" initialValue="Medium">
                <Select options={['Low', 'Medium', 'High', 'Urgent'].map((p) => ({ value: p, label: p }))} />
              </Form.Item>
              <Form.Item name="status" label="Project Status" initialValue="Active">
                <Select options={['Active', 'In Progress', 'On Hold', 'Completed'].map((s) => ({ value: s, label: s }))} />
              </Form.Item>
            </div>
          </Card>

          <Card size="small" title="2. Team & Manager" style={{ marginBottom: 12, borderRadius: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
              <Form.Item
                name="managerId"
                label="Project Manager"
                validateStatus={managerError ? 'error' : undefined}
                help={managerError || undefined}
              >
                <Select
                  allowClear
                  showSearch
                  loading={loadingManagers}
                  optionFilterProp="label"
                  filterOption={(input, option) =>
                    String(option?.label ?? '').toLowerCase().includes(input.trim().toLowerCase())
                  }
                  placeholder="Select project manager"
                  notFoundContent={managerError || 'No active Project Manager users found'}
                  options={(() => {
                    const opts = projectManagers.map((m) => ({ value: m.id, label: m.name }));
                    const savedId = editingProject?.managerId || editingProject?.manager?.id;
                    if (savedId && !opts.some((o) => o.value === savedId)) {
                      const mgr = editingProject?.manager;
                      const label = mgr
                        ? `${mgr.firstName || ''} ${mgr.lastName || ''}`.trim() || mgr.email || 'Assigned Manager'
                        : 'Assigned Manager';
                      opts.unshift({ value: savedId, label });
                    }
                    return opts;
                  })()}
                />
              </Form.Item>
              <Form.Item
                name="teamLeaderId"
                label="Team Leader"
                validateStatus={teamLeaderError ? 'error' : undefined}
                help={teamLeaderError || undefined}
              >
                <Select
                  allowClear
                  showSearch
                  loading={loadingTeamLeaders}
                  optionFilterProp="label"
                  filterOption={(input, option) =>
                    String(option?.label ?? '').toLowerCase().includes(input.trim().toLowerCase())
                  }
                  placeholder="Select team leader"
                  notFoundContent={teamLeaderError || 'No active Team Leader employees found'}
                  options={(() => {
                    const opts = teamLeaders.map((e) => ({ value: e.id, label: e.name }));
                    const savedId = editingProject?.teamLeaderId || editingProject?.teamLeader?.id;
                    if (savedId && !opts.some((o) => o.value === savedId)) {
                      const tl = editingProject?.teamLeader;
                      const label = tl
                        ? `${tl.firstName || ''} ${tl.lastName || ''}`.trim() || tl.employeeCode || 'Assigned Team Leader'
                        : 'Assigned Team Leader';
                      opts.unshift({ value: savedId, label });
                    }
                    return opts;
                  })()}
                />
              </Form.Item>
              <Form.Item
                name="assignedTeam"
                label="Assign Team"
                validateStatus={deptError ? 'error' : undefined}
                help={deptError || undefined}
              >
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select team / department"
                  notFoundContent={deptError || 'No active teams found'}
                  options={departments.map((d) => ({ value: d.name, label: d.name }))}
                />
              </Form.Item>
              <Form.Item name="memberIds" label="Team Members">
                <Select
                  mode="multiple"
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select project team members"
                  options={(() => {
                    const opts = employees.map((e) => ({ value: e.id, label: e.name }));
                    (editingProject?.projectMembers || []).forEach((m) => {
                      if (m.employeeId && !opts.some((o) => o.value === m.employeeId)) {
                        const label = m.employee
                          ? `${m.employee.firstName || ''} ${m.employee.lastName || ''}`.trim() ||
                            m.employee.employeeCode ||
                            'Assigned Member'
                          : 'Assigned Member';
                        opts.push({ value: m.employeeId, label });
                      }
                    });
                    return opts;
                  })()}
                />
              </Form.Item>
            </div>
          </Card>

          <Card size="small" title="3. Budget & Payment Details" style={{ marginBottom: 12, borderRadius: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              <Form.Item name="projectValue" label="Project Value (INR)">
                <InputNumber style={{ width: '100%' }} min={0} placeholder="Enter project value" />
              </Form.Item>
              <Form.Item name="advanceAmount" label="Advance Amount (INR)">
                <InputNumber style={{ width: '100%' }} min={0} placeholder="Enter advance amount" />
              </Form.Item>
              <Form.Item
                noStyle
                shouldUpdate={(prev, curr) =>
                  prev.projectValue !== curr.projectValue || prev.advanceAmount !== curr.advanceAmount
                }
              >
                {({ getFieldValue }) => {
                  const total = Number(getFieldValue('projectValue') || 0);
                  const advance = Number(getFieldValue('advanceAmount') || 0);
                  const remaining = total - advance;
                  return (
                    <Form.Item label="Remaining Amount (INR)">
                      <Text strong>₹{remaining.toLocaleString('en-IN')}</Text>
                    </Form.Item>
                  );
                }}
              </Form.Item>
              <Form.Item name="paymentTerms" label="Payment Terms" initialValue="Net 30">
                <Select
                  options={[
                    'Net 15',
                    'Net 30',
                    'Net 45',
                    'Net 60',
                    'Milestone Based',
                    '50% Advance / 50% Delivery',
                    '100% Advance',
                  ].map((t) => ({ value: t, label: t }))}
                />
              </Form.Item>
              <Form.Item name="paymentStatus" label="Payment Status" initialValue="Pending">
                <Select options={['Pending', 'Partial', 'Paid'].map((p) => ({ value: p, label: p }))} />
              </Form.Item>
            </div>
            <Form.Item name="paymentNotes" label="Payment Notes" style={{ marginBottom: 0 }}>
              <Input placeholder="Optional milestone or billing notes..." />
            </Form.Item>
          </Card>

          <Card size="small" title="4. Project Timeline" style={{ marginBottom: 12, borderRadius: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, alignItems: 'center' }}>
              <Form.Item name="startDate" label="Start Date">
                <DatePicker style={{ width: '100%' }} format="DD-MM-YYYY" />
              </Form.Item>
              <Form.Item name="deadline" label="Expected End Date">
                <DatePicker style={{ width: '100%' }} format="DD-MM-YYYY" />
              </Form.Item>
              <Form.Item noStyle shouldUpdate={(p, c) => p.startDate !== c.startDate || p.deadline !== c.deadline}>
                {({ getFieldValue }) => {
                  const s = getFieldValue('startDate');
                  const e = getFieldValue('deadline');
                  const days = s && e ? Math.max(0, dayjs(e).diff(dayjs(s), 'day')) : 0;
                  return (
                    <Form.Item label="Estimated Duration">
                      <Text strong>{days} days</Text>
                    </Form.Item>
                  );
                }}
              </Form.Item>
            </div>
          </Card>

          <Card size="small" title="5. Project Scope & Requirements" style={{ marginBottom: 12, borderRadius: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
              <Form.Item name="objectives" label="Project Objectives">
                <Input.TextArea rows={2} placeholder="What the project aims to achieve..." />
              </Form.Item>
              <Form.Item name="scope" label="Project Scope">
                <Input.TextArea rows={2} placeholder="Detailed explanation of included work..." />
              </Form.Item>
            </div>
            <Form.Item name="description" label="Key Requirements">
              <Input.TextArea rows={3} placeholder="Detailed client requirements..." />
            </Form.Item>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              <Form.Item name="techStack" label="Technology Stack">
                <Select
                  mode="tags"
                  allowClear
                  placeholder="Select technologies"
                  options={[
                    'React',
                    'TypeScript',
                    'Node.js',
                    'NestJS',
                    'Next.js',
                    'PostgreSQL',
                    'Prisma',
                    'Redis',
                    'Python',
                    'AWS',
                    'Docker',
                    'Ant Design',
                    'Tailwind CSS',
                  ].map((t) => ({ value: t, label: t }))}
                />
              </Form.Item>
              <Form.Item name="requiredSkills" label="Required Skills">
                <Select
                  mode="tags"
                  allowClear
                  placeholder="Select required skills"
                  options={[
                    'Frontend Development',
                    'Backend Development',
                    'Full Stack',
                    'UI/UX Design',
                    'Database Design',
                    'API Integration',
                    'DevOps',
                    'QA / Testing',
                    'Project Management',
                  ].map((s) => ({ value: s, label: s }))}
                />
              </Form.Item>
            </div>
            <Form.Item label="Expected Deliverables" style={{ marginBottom: 0 }}>
              <div style={{ display: 'flex', gap: 8, marginBottom: opts.delivList.length ? 8 : 0, maxWidth: 520 }}>
                <Input
                  value={opts.delivInput}
                  onChange={(e) => opts.setDelivInput(e.target.value)}
                  onPressEnter={(e) => {
                    e.preventDefault();
                    const trimmed = opts.delivInput.trim();
                    if (trimmed) {
                      opts.setDelivList((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
                      opts.setDelivInput('');
                    }
                  }}
                  placeholder="Add deliverable..."
                />
                <Button
                  htmlType="button"
                  onClick={() => {
                    const trimmed = opts.delivInput.trim();
                    if (trimmed) {
                      opts.setDelivList((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
                      opts.setDelivInput('');
                    } else {
                      opts.setDelivList((prev) => [...prev, '']);
                    }
                  }}
                >
                  + Add Deliverable
                </Button>
              </div>
              {opts.delivList.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 520 }}>
                  {opts.delivList.map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <Input
                        value={item}
                        placeholder={`Deliverable ${idx + 1}`}
                        onChange={(e) => {
                          const val = e.target.value;
                          opts.setDelivList((prev) => prev.map((d, i) => (i === idx ? val : d)));
                        }}
                      />
                      <Button
                        htmlType="button"
                        size="small"
                        danger
                        onClick={() => opts.setDelivList((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Form.Item>
          </Card>

          <Card size="small" title="6. Supporting Documents" style={{ marginBottom: 12, borderRadius: 10 }}>
            <Upload beforeUpload={() => false} multiple>
              <Button icon={<UploadIcon size={14} />}>Upload Requirement / Proposal / Reference Documents</Button>
            </Upload>
          </Card>
    </>
  );

  return (
    <div style={{ padding: 'clamp(12px, 3vw, 24px)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>Create Project & Team Setup</Title>
          <Text type="secondary">Manage project details, teams, managers, and schedules from real database projects</Text>
        </div>
        <Button type="primary" icon={<Plus size={16} />} onClick={openCreateDrawer}>
          Create Project
        </Button>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card
            loading={loading}
            variant="borderless"
            style={{ borderRadius: 14, background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)', border: '1px solid #BFDBFE' }}
          >
            <Text style={{ fontSize: 12, fontWeight: 700, color: '#1E40AF' }}>TOTAL PROJECTS</Text>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#1D4ED8', marginTop: 4 }}>
              {projects.length}
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card
            loading={loading}
            variant="borderless"
            style={{ borderRadius: 14, background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)', border: '1px solid #A7F3D0' }}
          >
            <Text style={{ fontSize: 12, fontWeight: 700, color: '#065F46' }}>TOTAL PROJECT VALUE</Text>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#047857', marginTop: 4 }}>
              {`₹${projects
                .reduce((sum, p: any) => sum + Number(p.budget ?? p.projectValue ?? p.value ?? 0), 0)
                .toLocaleString('en-IN')}`}
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card
            loading={loading}
            variant="borderless"
            style={{ borderRadius: 14, background: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)', border: '1px solid #DDD6FE' }}
          >
            <Text style={{ fontSize: 12, fontWeight: 700, color: '#5B21B6' }}>TEAM ASSIGNED</Text>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#6D28D9', marginTop: 4 }}>
              {projects.filter((p: any) => Boolean(p.teamId || p.departmentId || p.team?.id)).length}
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card
            loading={loading}
            variant="borderless"
            style={{ borderRadius: 14, background: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)', border: '1px solid #FDE68A' }}
          >
            <Text style={{ fontSize: 12, fontWeight: 700, color: '#92400E' }}>TEAM PENDING</Text>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#B45309', marginTop: 4 }}>
              {projects.length - projects.filter((p: any) => Boolean(p.teamId || p.departmentId || p.team?.id)).length}
            </div>
          </Card>
        </Col>
      </Row>

      <Card title={`Created Projects (${projects.length})`} style={{ borderRadius: 14 }}>
        <Table
          className="deep-purple-table"
          loading={loading}
          dataSource={projects}
          rowKey="id"
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 10 }}
          columns={[
            { title: 'Project ID', dataIndex: 'code', render: (c: string | null, r) => c || r.id.slice(0, 8) },
            { title: 'Project Name', dataIndex: 'name', render: (v: string) => <Text strong>{v}</Text> },
            { title: 'Client', render: (_: unknown, r) => r.client?.name || '—' },
            {
              title: 'Project Value',
              dataIndex: 'projectValue',
              render: (v: string | number | null | undefined) =>
                v !== null && v !== undefined && v !== ''
                  ? `₹${Number(v).toLocaleString('en-IN')}`
                  : '—',
            },
            {
              title: 'Team',
              render: (_: unknown, r) => {
                const members = r.projectMembers || [];
                const memberNames = members
                  .map((m) => `${m.employee.firstName} ${m.employee.lastName}`.trim())
                  .join(', ');
                if (!r.assignedTeam && !memberNames) return '—';
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {r.assignedTeam ? <Tag color="geekblue" style={{ width: 'fit-content', margin: 0 }}>{r.assignedTeam}</Tag> : null}
                    {memberNames ? <span>{memberNames}</span> : null}
                  </div>
                );
              },
            },
            {
              title: 'Manager',
              render: (_: unknown, r) => (r.manager ? `${r.manager.firstName} ${r.manager.lastName}`.trim() : '—'),
            },
            {
              title: 'Team Leader',
              render: (_: unknown, r) =>
                r.teamLeader ? `${r.teamLeader.firstName} ${r.teamLeader.lastName}`.trim() : '—',
            },
            {
              title: 'Start Date',
              dataIndex: 'startDate',
              render: (d: string | null) => (d ? dayjs(d).format('DD-MM-YYYY') : '—'),
            },
            {
              title: 'End Date',
              dataIndex: 'deadline',
              render: (d: string | null) => (d ? dayjs(d).format('DD-MM-YYYY') : '—'),
            },
            { title: 'Status', dataIndex: 'status', render: (s: string) => <Tag color="blue">{s}</Tag> },
            {
              title: 'Actions',
              fixed: 'right' as const,
              render: (_: unknown, r) => (
                <Space>
                  <Button size="small" icon={<Eye size={14} />} onClick={() => setViewingProject(r)}>
                    View
                  </Button>
                  <Button size="small" icon={<Edit size={14} />} onClick={() => openEdit(r)}>
                    Edit
                  </Button>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Drawer
        open={formDrawerOpen}
        placement="right"
        size="large"
        styles={{ wrapper: { width: 'min(720px, 100vw)', maxWidth: '100vw' } }}
        title={
          editingProject
            ? `Edit Project - ${editingProject.code || editingProject.id.slice(0, 8)}`
            : 'Create Project'
        }
        onClose={closeFormDrawer}
        destroyOnHidden
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
            <Button onClick={closeFormDrawer} disabled={saving} style={{ minHeight: 44 }}>
              Cancel
            </Button>
            <Button
              type="primary"
              loading={saving}
              disabled={!editingProject && !selectedClientId}
              onClick={() => form.submit()}
              style={{ minHeight: 44 }}
            >
              {editingProject ? 'Save Changes' : 'Create Project'}
            </Button>
          </div>
        }
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          {renderFormSections({
            isEditDrawer: Boolean(editingProject),
            delivList: deliverables,
            setDelivList: setDeliverables,
            delivInput: deliverableInput,
            setDelivInput: setDeliverableInput,
          })}
        </Form>
      </Drawer>

      <Drawer
        title={viewingProject ? `Project Details – ${viewingProject.code || viewingProject.name}` : 'Project Details'}
        open={!!viewingProject}
        onClose={() => setViewingProject(null)}
        size="large"
      >
        {viewingProject && (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="Project ID">{viewingProject.code || viewingProject.id.slice(0, 8)}</Descriptions.Item>
            <Descriptions.Item label="Project Name">{viewingProject.name}</Descriptions.Item>
            <Descriptions.Item label="Client">{viewingProject.client?.name || '—'}</Descriptions.Item>
            <Descriptions.Item label="Project Type">{(viewingProject as any).projectType || '—'}</Descriptions.Item>
            <Descriptions.Item label="Category">{(viewingProject as any).category || '—'}</Descriptions.Item>
            <Descriptions.Item label="Priority">{(viewingProject as any).priority || '—'}</Descriptions.Item>
            <Descriptions.Item label="Project Status">{viewingProject.status || '—'}</Descriptions.Item>
            <Descriptions.Item label="Project Manager">
              {viewingProject.manager ? `${viewingProject.manager.firstName} ${viewingProject.manager.lastName}`.trim() : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Team Leader">
              {(viewingProject as any).teamLeader ? `${(viewingProject as any).teamLeader.firstName} ${(viewingProject as any).teamLeader.lastName}`.trim() : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Assign Team">{(viewingProject as any).assignedTeam || '—'}</Descriptions.Item>
            <Descriptions.Item label="Team Members">
              {(viewingProject.projectMembers || []).length
                ? (viewingProject.projectMembers || []).map((m) => `${m.employee.firstName} ${m.employee.lastName}`.trim()).join(', ')
                : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Project Value (INR)">
              {viewingProject.projectValue !== null && viewingProject.projectValue !== undefined
                ? `₹${Number(viewingProject.projectValue).toLocaleString('en-IN')}`
                : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Advance Amount (INR)">
              {(viewingProject as any).advanceAmount !== null && (viewingProject as any).advanceAmount !== undefined
                ? `₹${Number((viewingProject as any).advanceAmount).toLocaleString('en-IN')}`
                : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Remaining Amount (INR)">
              {viewingProject.projectValue !== null && viewingProject.projectValue !== undefined
                ? `₹${Math.max(0, Number(viewingProject.projectValue ?? 0) - Number((viewingProject as any).advanceAmount ?? 0)).toLocaleString('en-IN')}`
                : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Payment Terms">{(viewingProject as any).paymentTerms || '—'}</Descriptions.Item>
            <Descriptions.Item label="Payment Status">{(viewingProject as any).paymentStatus || '—'}</Descriptions.Item>
            <Descriptions.Item label="Payment Notes">{(viewingProject as any).paymentNotes || '—'}</Descriptions.Item>
            <Descriptions.Item label="Start Date">
              {viewingProject.startDate ? dayjs(viewingProject.startDate).format('DD-MM-YYYY') : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Expected End Date">
              {viewingProject.deadline ? dayjs(viewingProject.deadline).format('DD-MM-YYYY') : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Project Description">{viewingProject.description || '—'}</Descriptions.Item>
            <Descriptions.Item label="Objectives">{(viewingProject as any).objectives || '—'}</Descriptions.Item>
            <Descriptions.Item label="Scope">{(viewingProject as any).scope || '—'}</Descriptions.Item>
            <Descriptions.Item label="Tech Stack">
              {(viewingProject as any).techStack?.length
                ? (viewingProject as any).techStack.map((t: string) => <Tag key={t}>{t}</Tag>)
                : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Required Skills">
              {(viewingProject as any).requiredSkills?.length
                ? (viewingProject as any).requiredSkills.map((s: string) => <Tag key={s}>{s}</Tag>)
                : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Expected Deliverables">
              {(viewingProject as any).deliverables?.length
                ? (viewingProject as any).deliverables.join(', ')
                : '—'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
};

export default ProjectCreationAutomationPage;
