import React, { useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
  Space,
  Switch,
  Tag,
  Typography,
  Upload,
  message,
} from 'antd';
import dayjs from 'dayjs';
import { CheckCircle2, Plus, Upload as UploadIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { projectAutomationStore } from './projectAutomationStore';
import { safeStorage } from '../../utils/safeStorage';
import '../reports/ReportsAnalyticsPage.css';

const { Title, Text } = Typography;

const EMPLOYEE_DIRECTORY = [
  { id: 'EMP-101', name: 'Arun Kumar', designation: 'Principal Backend Engineer', teamId: 'TM-1' },
  { id: 'EMP-102', name: 'Priya Nair', designation: 'Lead Frontend Architect', teamId: 'TM-2' },
  { id: 'EMP-103', name: 'Karthik Rajan', designation: 'Senior ML Engineer', teamId: 'TM-2' },
  { id: 'EMP-104', name: 'Divya Menon', designation: 'Full Stack Developer', teamId: 'TM-1' },
  { id: 'EMP-105', name: 'Vikram Seth', designation: 'DevOps & SRE Lead', teamId: 'TM-1' },
];

export const CreateTaskPage: React.FC = () => {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [taskId, setTaskId] = useState(() => `TSK-${Math.floor(200 + Math.random() * 799)}`);
  const [showAllTeams, setShowAllTeams] = useState(false);
  const [attachments, setAttachments] = useState<string[]>([]);

  const opsData = safeStorage.getItem<{
    teams: Array<{ id: string; name: string; lead: string; members: string[] }>;
    projects: Array<{
      id: string;
      name: string;
      clientName: string;
      teamId: string;
      manager: string;
      startDate: string;
      endDate: string;
      status: string;
    }>;
    tasks: any[];
  }>('tech_erp_ops_hub_v1', { teams: [], projects: [], tasks: [] });

  const autoProjects = projectAutomationStore.getAll().projects;
  const selectedProjectId = Form.useWatch('projectId', form) as string | undefined;

  const selectedProject = useMemo(
    () => opsData.projects.find((p) => p.id === selectedProjectId) || null,
    [opsData.projects, selectedProjectId],
  );

  const assignedTeam = useMemo(
    () => opsData.teams.find((t) => t.id === selectedProject?.teamId) || null,
    [opsData.teams, selectedProject],
  );

  const projectModules = useMemo(() => {
    const match = autoProjects.find((p) => p.name === selectedProject?.name || p.id === selectedProject?.id);
    return match?.modules || [{ id: 'MOD-GEN', name: 'Core Delivery' }];
  }, [autoProjects, selectedProject]);

  const eligibleEmployees = useMemo(() => {
    if (showAllTeams || !assignedTeam) return EMPLOYEE_DIRECTORY;
    return EMPLOYEE_DIRECTORY.filter((e) => assignedTeam.members.includes(e.name) || e.teamId === assignedTeam.id);
  }, [showAllTeams, assignedTeam]);

  const handleCreateTask = async () => {
    const vals = await form.validateFields();
    if (vals.startDate && vals.dueDate && vals.dueDate.isBefore(vals.startDate, 'day')) {
      message.error('Due Date cannot be earlier than Start Date.');
      return;
    }
    if (selectedProject) {
      if (vals.startDate && vals.startDate.isBefore(dayjs(selectedProject.startDate), 'day')) {
        message.error(`Task Start Date cannot be before Project Start Date (${selectedProject.startDate}).`);
        return;
      }
      if (vals.dueDate && vals.dueDate.isAfter(dayjs(selectedProject.endDate), 'day')) {
        message.error(`Task Due Date cannot be after Project Deadline (${selectedProject.endDate}).`);
        return;
      }
    }

    const assignees: string[] = Array.isArray(vals.assignees) ? vals.assignees : [vals.assignees];
    const newTasks = assignees.map((emp, idx) => ({
      id: idx === 0 ? taskId : `${taskId}-${idx + 1}`,
      name: vals.title,
      description: vals.description || '',
      projectId: selectedProject?.id || '',
      projectName: selectedProject?.name || '',
      moduleName: vals.moduleName || 'Core Delivery',
      taskType: vals.taskType || 'Feature',
      assignee: emp,
      priority: vals.priority || 'Medium',
      startDate: vals.startDate ? vals.startDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
      dueDate: vals.dueDate ? vals.dueDate.format('YYYY-MM-DD') : dayjs().add(5, 'day').format('YYYY-MM-DD'),
      estimatedHours: vals.estimatedHours || 8,
      dependencies: vals.dependencies || '',
      status: vals.status === 'Pending' ? 'To Do' : vals.status,
      remarks: vals.remarks || '',
      attachments,
      activityLog: [{ who: 'Admin', what: `Task assigned to ${emp}`, when: dayjs().format('YYYY-MM-DD HH:mm') }],
    }));

    safeStorage.setItem('tech_erp_ops_hub_v1', {
      ...opsData,
      tasks: [...newTasks, ...opsData.tasks],
    });
    message.success(`Created ${newTasks.length} task(s) under ${selectedProject?.name}`);
    setTaskId(`TSK-${Math.floor(200 + Math.random() * 799)}`);
    form.resetFields(['title', 'description', 'remarks', 'dependencies']);
    setAttachments([]);
  };

  return (
    <div className="reports-module">
      <div className="reports-hero">
        <div>
          <div className="reports-hero__eyebrow">PROJECT &amp; OPERATIONS / CREATE TASK</div>
          <Title level={2} className="reports-hero__title">Create Task</Title>
          <div className="reports-hero__subtitle">
            Assign tasks to eligible project team members with timeline validation and module mapping.
          </div>
        </div>
        <Space className="reports-hero__actions">
          <Button onClick={() => navigate('/app/hr/tasks')}>View Task Management</Button>
        </Space>
      </div>

      <Card variant='borderless' className="reports-panel-card">
        <Form
          form={form}
          layout="vertical"
          initialValues={{
            projectId: opsData.projects[0]?.id,
            taskType: 'Feature',
            priority: 'Medium',
            status: 'Pending',
            estimatedHours: 8,
          }}
        >
          <Row gutter={16}>
            <Col xs={24} md={8}>
              <Form.Item name="projectId" label="Select Project" rules={[{ required: true }]}>
                <Select options={opsData.projects.map((p) => ({ value: p.id, label: p.name }))} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="moduleName" label="Project Module" rules={[{ required: true }]}>
                <Select options={projectModules.map((m) => ({ value: m.name, label: m.name }))} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Task ID">
                <Input value={taskId} disabled />
              </Form.Item>
            </Col>
          </Row>

          {selectedProject && (
            <Descriptions bordered size="small" column={{ xs: 1, sm: 2, md: 5 }} style={{ marginBottom: 16 }}>
              <Descriptions.Item label="Client">{selectedProject.clientName}</Descriptions.Item>
              <Descriptions.Item label="Assigned Team"><Tag color="blue">{assignedTeam?.name || '—'}</Tag></Descriptions.Item>
              <Descriptions.Item label="Manager">{selectedProject.manager}</Descriptions.Item>
              <Descriptions.Item label="Start">{selectedProject.startDate}</Descriptions.Item>
              <Descriptions.Item label="Deadline">{selectedProject.endDate}</Descriptions.Item>
            </Descriptions>
          )}

          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="title" label="Task Title" rules={[{ required: true, message: 'Task title is required' }]}>
                <Input placeholder="e.g. Implement OAuth2 Refresh Endpoint" />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item name="taskType" label="Task Type">
                <Select options={['Feature', 'Bug Fix', 'API', 'UI/UX', 'Testing'].map((t) => ({ value: t, label: t }))} />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item name="priority" label="Priority">
                <Select options={['High', 'Medium', 'Low'].map((p) => ({ value: p, label: p }))} />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item name="description" label="Task Description">
                <Input.TextArea rows={2} placeholder="Describe deliverables and acceptance criteria..." />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                name="assignees"
                label={
                  <Space>
                    <span>Assign Employee(s)</span>
                    <Switch size="small" checked={showAllTeams} onChange={setShowAllTeams} />
                    <Text type="secondary" style={{ fontSize: 12 }}>All Teams</Text>
                  </Space>
                }
                rules={[{ required: true, message: 'Select at least one employee' }]}
              >
                <Select
                  mode="multiple"
                  placeholder="Select team members"
                  options={eligibleEmployees.map((e) => ({
                    value: e.name,
                    label: `${e.id} · ${e.name} (${e.designation})`,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item name="status" label="Status">
                <Select options={['Pending', 'In Progress', 'On Hold', 'Completed'].map((s) => ({ value: s, label: s }))} />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item name="estimatedHours" label="Estimated Hours">
                <InputNumber style={{ width: '100%' }} min={1} />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="startDate" label="Start Date">
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="dueDate" label="Due Date">
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="dependencies" label="Dependencies (Optional)">
                <Input placeholder="e.g. TSK-101" />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item name="remarks" label="Remarks (Optional)">
                <Input placeholder="Additional notes or instructions..." />
              </Form.Item>
            </Col>
          </Row>

          <Space wrap style={{ marginBottom: 16 }}>
            <Upload
              multiple
              beforeUpload={(file) => {
                setAttachments((prev) => [...prev, file.name]);
                return false;
              }}
              showUploadList={false}
            >
              <Button icon={<UploadIcon size={14} />}>Attach Reference Files</Button>
            </Upload>
            {attachments.map((a) => (
              <Tag key={a} closable onClose={() => setAttachments((prev) => prev.filter((x) => x !== a))}>
                {a}
              </Tag>
            ))}
          </Space>

          <div>
            <Button type="primary" icon={<CheckCircle2 size={15} />} onClick={() => void handleCreateTask()}>
              Create &amp; Assign Task
            </Button>
          </div>
        </Form>
      </Card>
    </div>
  );
};

export default CreateTaskPage;
