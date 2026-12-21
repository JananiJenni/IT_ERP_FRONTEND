import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Table,
  Tag,
  Typography,
  Upload,
  message,
} from 'antd';
import dayjs from 'dayjs';
import { Edit, Upload as UploadIcon } from 'lucide-react';
import { projectService, type BackendProject } from '../../services/projectService';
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
  const [projects, setProjects] = useState<ProjectWithMembers[]>([]);
  const [tasks, setTasks] = useState<BackendTask[]>([]);
  const [employees, setEmployees] = useState<Array<{ id: string; userId?: string | null; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectWithMembers | null>(null);
  const [form] = Form.useForm();

  const loadData = async () => {
    setLoading(true);
    try {
      const [projRes, taskRes, empRes] = await Promise.all([
        projectService.getAll({ limit: 100 }),
        taskService.getAll(),
        employeeService.getAll({ limit: 100, status: 'Active' }),
      ]);
      setProjects((projRes.items || []) as ProjectWithMembers[]);
      setTasks(taskRes);
      setEmployees(
        (empRes.items || []).map((e: { id: string; userId?: string | null; firstName: string; lastName: string; employeeCode?: string | null }) => ({
          id: e.id,
          userId: e.userId,
          name: `${e.firstName} ${e.lastName}`.trim() || e.employeeCode || 'Employee',
        })),
      );
    } catch {
      message.error('Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const openEdit = (record: ProjectWithMembers) => {
    setEditingProject(record);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    form.setFieldsValue({
      projectCode: record.code || record.id.slice(0, 8),
      clientName: record.client?.name || '—',
      name: record.name,
      projectValue: record.projectValue ? Number(record.projectValue) : 0,
      priority: record.priority || 'Medium',
      status: record.status || 'Active',
      paymentStatus: record.paymentStatus || 'Pending',
      description: record.description || '',
      memberIds: (record.projectMembers || []).map((m) => m.employeeId),
      managerId: record.managerId || undefined,
      startDate: record.startDate ? dayjs(record.startDate) : undefined,
      deadline: record.deadline ? dayjs(record.deadline) : undefined,
    });
  };

  const handleSave = async (values: {
    name?: string;
    projectValue?: number;
    priority?: string;
    status?: string;
    paymentStatus?: string;
    description?: string;
    memberIds?: string[];
    managerId?: string;
    startDate?: dayjs.Dayjs;
    deadline?: dayjs.Dayjs;
  }) => {
    if (!editingProject) return;
    if (values.startDate && values.deadline && values.deadline.isBefore(values.startDate, 'day')) {
      message.error('End Date must not be before Start Date');
      return;
    }

    const oldIds = (editingProject.projectMembers || []).map((m) => m.employeeId);
    const nextIds = values.memberIds || [];
    const removedIds = oldIds.filter((id) => !nextIds.includes(id));
    if (removedIds.length > 0) {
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
      await projectService.update(editingProject.id, {
        name: values.name,
        projectValue: values.projectValue !== undefined ? Number(values.projectValue) : undefined,
        priority: values.priority,
        status: values.status,
        paymentStatus: values.paymentStatus,
        description: values.description,
        memberIds: nextIds,
        managerId: values.managerId || undefined,
        startDate: values.startDate ? values.startDate.format('YYYY-MM-DD') : undefined,
        deadline: values.deadline ? values.deadline.format('YYYY-MM-DD') : undefined,
      });
      message.success('Project updated');
      setEditingProject(null);
      await loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
        'Failed to update project';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>Create Project & Team Setup</Title>
        <Text type="secondary">Manage project details, teams, managers, and schedules from real database projects</Text>
      </div>

      <Card
        title={editingProject ? `Edit Project – ${editingProject.code || editingProject.name}` : 'Project Details (Click Edit on a row below)'}
        style={{ borderRadius: 14, marginBottom: 16 }}
        extra={editingProject ? <Button onClick={() => { setEditingProject(null); form.resetFields(); }}>Clear</Button> : null}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Card size="small" title="1. Project Basic Details" style={{ marginBottom: 12, borderRadius: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <Form.Item name="projectCode" label="Project ID">
                <Input readOnly disabled />
              </Form.Item>
              <Form.Item name="clientName" label="Client">
                <Input readOnly disabled />
              </Form.Item>
              <Form.Item name="name" label="Project Name" rules={[{ required: true }]}>
                <Input />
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
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              <Form.Item name="managerId" label="Project Manager">
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select project manager"
                  options={employees
                    .filter((e) => Boolean(e.userId))
                    .map((e) => ({ value: e.userId!, label: e.name }))}
                />
              </Form.Item>
              <Form.Item name="memberIds" label="Team Members">
                <Select
                  mode="multiple"
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select project team members"
                  options={employees.map((e) => ({ value: e.id, label: e.name }))}
                />
              </Form.Item>
            </div>
          </Card>

          <Card size="small" title="3. Budget & Payment Details" style={{ marginBottom: 12, borderRadius: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
              <Form.Item name="projectValue" label="Estimated Value (INR)">
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>
              <Form.Item name="paymentStatus" label="Payment Status" initialValue="Pending">
                <Select options={['Pending', 'Partial', 'Paid'].map((p) => ({ value: p, label: p }))} />
              </Form.Item>
            </div>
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
            <Form.Item name="description" label="Description / Requirements">
              <Input.TextArea rows={3} />
            </Form.Item>
          </Card>

          <Card size="small" title="6. Supporting Documents" style={{ marginBottom: 12, borderRadius: 10 }}>
            <Upload beforeUpload={() => false} multiple>
              <Button icon={<UploadIcon size={14} />}>Upload Requirement / Proposal / Reference Documents</Button>
            </Upload>
          </Card>

          <Button type="primary" htmlType="submit" loading={saving} disabled={!editingProject}>
            Save Changes
          </Button>
        </Form>
      </Card>

      <Card title={`Created Projects (${projects.length})`} style={{ borderRadius: 14 }}>
        <Table
          loading={loading}
          dataSource={projects}
          rowKey="id"
          pagination={{ pageSize: 10 }}
          columns={[
            { title: 'Project ID', dataIndex: 'code', render: (c: string | null, r) => c || r.id.slice(0, 8) },
            { title: 'Project Name', dataIndex: 'name', render: (v: string) => <Text strong>{v}</Text> },
            { title: 'Client', render: (_: unknown, r) => r.client?.name || '—' },
            {
              title: 'Team',
              render: (_: unknown, r) => {
                const members = r.projectMembers || [];
                if (!members.length) return '—';
                return members.map((m) => `${m.employee.firstName} ${m.employee.lastName}`.trim()).join(', ');
              },
            },
            {
              title: 'Manager',
              render: (_: unknown, r) => (r.manager ? `${r.manager.firstName} ${r.manager.lastName}`.trim() : '—'),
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
              render: (_: unknown, r) => (
                <Button size="small" icon={<Edit size={14} />} onClick={() => openEdit(r)}>
                  Edit
                </Button>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
};

export default ProjectCreationAutomationPage;
