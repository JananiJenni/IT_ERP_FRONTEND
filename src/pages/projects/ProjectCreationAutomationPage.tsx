import React, { useRef, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Form,
  Input,
  InputNumber,
  List,
  Modal,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  Upload,
  message,
} from 'antd';
import dayjs from 'dayjs';
import {
  CheckCircle2,
  FileText,
  Mic,
  Plus,
  Sparkles,
  Square,
  Trash2,
  Upload as UploadIcon,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  projectAutomationStore,
  type AutomatedProject,
  type AutomatedTask,
  type ProjectModule,
  type UploadedRequirementFile,
} from './projectAutomationStore';
import { clientStore } from '../clients/clientStore';
import { safeStorage } from '../../utils/safeStorage';
import '../reports/ReportsAnalyticsPage.css';

const { Title, Text } = Typography;

export const ProjectCreationAutomationPage: React.FC = () => {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [projectId] = useState(() => `PRJ-${Math.floor(200 + Math.random() * 799)}`);
  const clients = clientStore.getClients();
  const opsData = safeStorage.getItem<{ teams: Array<{ id: string; name: string; lead: string; members: string[] }>; projects: any[]; tasks: any[] }>(
    'tech_erp_ops_hub_v1',
    { teams: [{ id: 'TM-1', name: 'Platform Engineering', lead: 'Arun Kumar', members: ['Arun Kumar', 'Vikram Seth', 'Divya Menon'] }], projects: [], tasks: [] },
  );
  const [selectedTeamId, setSelectedTeamId] = useState<string>(opsData.teams[0]?.id || '');
  const selectedTeam = opsData.teams.find((t) => t.id === selectedTeamId);
  const watchedStart = Form.useWatch('startDate', form);
  const watchedEnd = Form.useWatch('expectedEndDate', form);
  const durationDays =
    watchedStart && watchedEnd && !watchedEnd.isBefore(watchedStart, 'day')
      ? watchedEnd.diff(watchedStart, 'day') + 1
      : 0;
  const [files, setFiles] = useState<UploadedRequirementFile[]>([]);
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const [reqSummary, setReqSummary] = useState('');
  const [planGenerated, setPlanGenerated] = useState(false);
  const [modules, setModules] = useState<ProjectModule[]>([]);
  const [plannedTasks, setPlannedTasks] = useState<AutomatedTask[]>([]);
  const [approvedProject, setApprovedProject] = useState<AutomatedProject | null>(null);
  const [addModModal, setAddModModal] = useState(false);
  const [newModName, setNewModName] = useState('');

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      mediaRecorderRef.current = rec;
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) {
          setFiles((prev) => [
            ...prev,
            {
              id: `AUD-${Date.now()}`,
              name: `Requirement_Recording_${dayjs().format('HHmmss')}.webm`,
              type: 'audio/webm',
              sizeLabel: `${(e.data.size / 1024).toFixed(1)} KB`,
            },
          ]);
        }
      };
      rec.start();
      setRecording(true);
      message.info('Recording started');
    } catch {
      message.warning('Microphone permission unavailable in this browser.');
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current?.stream.getTracks().forEach((t) => t.stop());
    setRecording(false);
    message.success('Audio recording attached');
  };

  const handleGeneratePlan = async () => {
    const vals = await form.validateFields();
    const demoModules: ProjectModule[] = [
      { id: 'MOD-1', name: 'Core Architecture & Auth', features: ['SSO / RBAC', 'API Gateway'], requiredSkills: ['TypeScript', 'Node.js'] },
      { id: 'MOD-2', name: `${vals.category || 'Business'} Workflows`, features: ['CRUD & Approvals', 'Audit Trail'], requiredSkills: ['React', 'Ant Design'] },
      { id: 'MOD-3', name: 'Reporting & QA Sign-off', features: ['Analytics', 'CSV/PDF Export'], requiredSkills: ['Recharts', 'Vitest'] },
    ];
    const start = vals.startDate ? vals.startDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD');
    const end = vals.expectedEndDate ? vals.expectedEndDate.format('YYYY-MM-DD') : dayjs().add(45, 'day').format('YYYY-MM-DD');

    const demoTasks: AutomatedTask[] = demoModules.flatMap((m, idx) => [
      {
        id: `TSK-${Date.now()}-${idx}-1`,
        projectId,
        moduleId: m.id,
        moduleName: m.name,
        title: `Design & Setup ${m.name}`,
        description: `Implement ${m.features.join(', ')}`,
        priority: idx === 0 ? 'High' : 'Medium',
        status: 'To Do',
        estimatedHours: 24,
        department: 'Engineering',
        requiredDesignation: 'Senior Developer',
        teamLead: vals.manager || 'Arun Kumar',
        assignedEmployees: ['Divya Menon'],
        employeeSkills: m.requiredSkills.join(', '),
        responsibilities: 'Implementation & unit testing',
        estimatedWorkload: '50%',
        startDate: start,
        endDate: end,
        deadline: end,
        checklist: ['Spec review', 'Implementation'],
        comments: [],
      },
    ]);

    if (!reqSummary.trim()) {
      setReqSummary(vals.requirementText || 'Structured 3-module IT delivery plan generated from demo template.');
    }
    setModules(demoModules);
    setPlannedTasks(demoTasks);
    setPlanGenerated(true);
    message.success('Demo project plan generated. Review and edit before approving.');
  };

  const handleApproveAndStart = async (asDraft = false) => {
    const vals = await form.validateFields();
    if (vals.startDate && vals.expectedEndDate && vals.expectedEndDate.isBefore(vals.startDate, 'day')) {
      message.error('Expected End Date cannot be earlier than Start Date.');
      return;
    }
    const existing = opsData.projects.some((p: any) => p.name?.trim().toLowerCase() === String(vals.name).trim().toLowerCase());
    if (existing) {
      message.error('A project with this name already exists.');
      return;
    }
    const newProj: AutomatedProject = {
      id: projectId,
      name: vals.name,
      clientName: vals.clientName,
      projectType: vals.projectType || 'Fixed Bid',
      category: vals.category || 'Web Development',
      description: vals.description || '',
      priority: vals.priority || 'Medium',
      value: vals.value || 1500000,
      startDate: vals.startDate ? vals.startDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
      expectedEndDate: vals.expectedEndDate ? vals.expectedEndDate.format('YYYY-MM-DD') : dayjs().add(45, 'day').format('YYYY-MM-DD'),
      manager: vals.manager || selectedTeam?.lead || 'Arun Kumar',
      status: asDraft ? 'Draft' : 'In Progress',
      requirementText: vals.requirementText || '',
      requirementSummary: reqSummary,
      uploadedFiles: files,
      modules,
      createdAt: dayjs().format('YYYY-MM-DD'),
    };
    const current = projectAutomationStore.getAll();
    projectAutomationStore.saveAll({
      projects: [newProj, ...current.projects],
      tasks: [...plannedTasks, ...current.tasks],
    });
    safeStorage.setItem('tech_erp_ops_hub_v1', {
      ...opsData,
      projects: [
        {
          id: projectId,
          name: vals.name,
          clientName: vals.clientName,
          description: vals.description || '',
          teamId: selectedTeamId,
          manager: newProj.manager,
          startDate: newProj.startDate,
          endDate: newProj.expectedEndDate,
          status: asDraft ? 'Not Started' : 'In Progress',
          members: selectedTeam?.members || [],
        },
        ...opsData.projects,
      ],
    });
    setApprovedProject(newProj);
    message.success(asDraft ? `Project "${newProj.name}" saved as Draft` : `Project "${newProj.name}" created! Redirecting to Team & Task Assignment...`);
    if (!asDraft) {
      navigate(`/app/projects/operations?projectId=${encodeURIComponent(projectId)}&tab=assignment`);
    }
  };

  if (approvedProject) {
    return (
      <div className="reports-module">
        <div className="reports-hero">
          <div>
            <div className="reports-hero__eyebrow">PROJECT OVERVIEW / ACTIVE</div>
            <Title level={2} className="reports-hero__title">{approvedProject.name}</Title>
            <div className="reports-hero__subtitle">Project approved and started. Modules and tasks are now available in Task Management.</div>
          </div>
          <Space className="reports-hero__actions">
            <Button onClick={() => navigate('/app/projects')}>Back to Project &amp; Operations</Button>
          </Space>
        </div>
        <Card variant='borderless' className="reports-panel-card" title="Approved Project Overview">
          <Descriptions bordered column={2} size="small">
            <Descriptions.Item label="Project ID">{approvedProject.id}</Descriptions.Item>
            <Descriptions.Item label="Status"><Tag color="blue">{approvedProject.status}</Tag></Descriptions.Item>
            <Descriptions.Item label="Client">{approvedProject.clientName}</Descriptions.Item>
            <Descriptions.Item label="Manager">{approvedProject.manager}</Descriptions.Item>
            <Descriptions.Item label="Modules Generated">{approvedProject.modules.length}</Descriptions.Item>
            <Descriptions.Item label="Tasks Generated">{plannedTasks.length}</Descriptions.Item>
          </Descriptions>
        </Card>
      </div>
    );
  }

  return (
    <div className="reports-module">
      <div className="reports-hero">
        <div>
          <div className="reports-hero__eyebrow">PROJECT &amp; OPERATIONS / CREATE PROJECT</div>
          <Title level={2} className="reports-hero__title">Project Creation &amp; Plan Automation</Title>
          <div className="reports-hero__subtitle">
            Capture project details, requirements, audio/documents, generate a structured plan, and approve to start.
          </div>
        </div>
        <Space className="reports-hero__actions">
          <Button onClick={() => navigate('/app/projects')}>Back</Button>
        </Space>
      </div>

      <Alert
        type="info"
        showIcon
        message="Frontend Demonstration Mode"
        description="Plan generation uses structured frontend demo data. Actual AI analysis, audio transcription, and server-side document extraction require backend integration."
        style={{ borderRadius: 12 }}
      />

      {!planGenerated && (
      <Card title="1. Basic Project Details & Requirements" variant='borderless' className="reports-panel-card">
        <Form form={form} layout="vertical" initialValues={{ projectType: 'Fixed Bid', category: 'Web Development', priority: 'High', manager: 'Arun Kumar', value: 1500000 }}>
          <Row gutter={16}>
            <Col xs={24} md={6}><Form.Item label="Project ID"><Input value={projectId} disabled /></Form.Item></Col>
            <Col xs={24} md={9}><Form.Item name="name" label="Project Name" rules={[{ required: true }]}><Input placeholder="e.g. Cloud Billing Portal" /></Form.Item></Col>
            <Col xs={24} md={9}><Form.Item name="clientName" label="Client Name" rules={[{ required: true }]}><Select options={clients.map((c) => ({ value: c.clientName, label: c.clientName }))} /></Form.Item></Col>
            <Col xs={24} md={6}><Form.Item label="Assign Team"><Select value={selectedTeamId} onChange={setSelectedTeamId} options={opsData.teams.map((t) => ({ value: t.id, label: t.name }))} /></Form.Item></Col>
            <Col xs={24} md={6}><Form.Item label="Team Leader"><Input value={selectedTeam?.lead || '—'} disabled /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item label="Team Members (Auto-loaded)"><div>{(selectedTeam?.members || []).map((m) => <Tag key={m} color="blue">{m}</Tag>)}</div></Form.Item></Col>
            <Col xs={24} md={6}><Form.Item name="projectType" label="Project Type"><Select options={['Fixed Bid', 'Time & Material', 'Retainer'].map((t) => ({ value: t, label: t }))} /></Form.Item></Col>
            <Col xs={24} md={6}><Form.Item name="category" label="Category"><Select options={['Web Development', 'Mobile App', 'Cloud & API', 'ERP'].map((c) => ({ value: c, label: c }))} /></Form.Item></Col>
            <Col xs={24} md={6}><Form.Item name="priority" label="Priority"><Select options={['Low', 'Medium', 'High'].map((p) => ({ value: p, label: p }))} /></Form.Item></Col>
            <Col xs={24} md={6}><Form.Item name="value" label="Estimated Value (INR)"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
            <Col xs={24} md={6}><Form.Item name="advanceAmount" label="Advance Amount (INR)"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
            <Col xs={24} md={6}><Form.Item name="paymentTerms" label="Payment Terms"><Select defaultValue="Net 30" options={['Net 15', 'Net 30', 'Milestone-based'].map((t) => ({ value: t, label: t }))} /></Form.Item></Col>
            <Col xs={24} md={6}><Form.Item name="startDate" label="Start Date"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col xs={24} md={6}><Form.Item name="expectedEndDate" label="Expected End Date"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col xs={24} md={6}><Form.Item label="Estimated Duration"><Input value={durationDays ? `${durationDays} days` : '—'} disabled /></Form.Item></Col>
            <Col xs={24} md={8}><Form.Item name="manager" label="Project Manager"><Select options={['Arun Kumar', 'Priya Nair', 'Vikram Seth'].map((m) => ({ value: m, label: m }))} /></Form.Item></Col>
            <Col xs={24}><Form.Item name="description" label="Project Description"><Input.TextArea rows={2} /></Form.Item></Col>
            <Col xs={24}><Form.Item name="requirementText" label="Requirement Text Editor"><Input.TextArea rows={3} placeholder="Enter functional & technical requirements..." /></Form.Item></Col>
          </Row>
        </Form>

        <Space wrap style={{ marginBottom: 16 }}>
          {!recording ? (
            <Button icon={<Mic size={14} />} onClick={() => void startRecording()}>Record Audio</Button>
          ) : (
            <Button danger icon={<Square size={14} />} onClick={stopRecording}>Stop Recording</Button>
          )}
          <Upload
            multiple
            accept=".mp3,.wav,.m4a,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,image/*"
            beforeUpload={(file) => {
              setFiles((prev) => [
                ...prev,
                { id: `${Date.now()}-${file.name}`, name: file.name, type: file.type || 'document', sizeLabel: `${(file.size / 1024).toFixed(1)} KB` },
              ]);
              return false;
            }}
            showUploadList={false}
          >
            <Button icon={<UploadIcon size={14} />}>Upload Audio / Docs / Images</Button>
          </Upload>
          <Button type="primary" icon={<Sparkles size={14} />} onClick={() => void handleGeneratePlan()}>
            Generate Project Plan
          </Button>
          <Button type="primary" icon={<CheckCircle2 size={14} />} onClick={() => void handleApproveAndStart(false)}>
            Create Project
          </Button>
        </Space>

        {files.length > 0 && (
          <List
            size="small"
            bordered
            dataSource={files}
            renderItem={(f) => (
              <List.Item
                extra={
                  <Button type="text" danger size="small" icon={<Trash2 size={13} />} onClick={() => setFiles((prev) => prev.filter((x) => x.id !== f.id))} />
                }
              >
                <Space><FileText size={14} /><Text strong>{f.name}</Text><Tag>{f.type}</Tag><Text type="secondary">{f.sizeLabel}</Text></Space>
              </List.Item>
            )}
          />
        )}
      </Card>
      )}

      {planGenerated && (
        <Card
          title={`Generated Project Plan — ${form.getFieldValue('name') || projectId}`}
          variant='borderless'
          className="reports-panel-card"
          extra={
            <Space>
              <Button size="small" onClick={() => setPlanGenerated(false)}>Back to Form</Button>
              <Button size="small" icon={<Plus size={13} />} onClick={() => setAddModModal(true)}>Add Module</Button>
              <Button onClick={() => void handleApproveAndStart(true)}>Save as Draft</Button>
              <Button type="primary" icon={<CheckCircle2 size={14} />} onClick={() => void handleApproveAndStart(false)}>
                Create &amp; Start Project
              </Button>
            </Space>
          }
        >
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Table
              rowKey="id"
              pagination={false}
              scroll={{ x: 1450 }}
              dataSource={plannedTasks}
              columns={[
                { title: 'Project ID', key: 'pid', width: 110, render: () => <span style={{ whiteSpace: 'nowrap' }}>{projectId}</span> },
                { title: 'Project Name', key: 'proj', width: 140, render: () => <span style={{ whiteSpace: 'nowrap' }}>{form.getFieldValue('name') || '—'}</span> },
                { title: 'Client', key: 'client', width: 160, render: () => <span style={{ whiteSpace: 'nowrap' }}>{form.getFieldValue('clientName') || '—'}</span> },
                { title: 'Team', key: 'team', width: 160, render: () => <span style={{ whiteSpace: 'nowrap' }}>{selectedTeam?.name || '—'}</span> },
                { title: 'Team Leader', dataIndex: 'teamLead', key: 'teamLead', width: 130, render: (l: string) => <span style={{ whiteSpace: 'nowrap' }}>{l}</span> },
                { title: 'Duration', key: 'dur', width: 100, render: () => <span style={{ whiteSpace: 'nowrap' }}>{durationDays ? `${durationDays} days` : '—'}</span> },
                { title: 'Module', dataIndex: 'moduleName', key: 'moduleName', width: 200, render: (m: string) => <Tag color="blue" style={{ whiteSpace: 'nowrap' }}>{m}</Tag> },
                { title: 'Task', dataIndex: 'title', key: 'title', width: 240, render: (t: string) => <span style={{ whiteSpace: 'nowrap' }}>{t}</span> },
                { title: 'Designation', dataIndex: 'requiredDesignation', key: 'requiredDesignation', width: 150, render: (d: string) => <span style={{ whiteSpace: 'nowrap' }}>{d}</span> },
                { title: 'Est. Hours', dataIndex: 'estimatedHours', key: 'estimatedHours', width: 100, render: (h: number) => <span style={{ whiteSpace: 'nowrap' }}>{h}</span> },
                {
                  title: 'Action',
                  key: 'act',
                  width: 80,
                  render: (_, t) => (
                    <Button size="small" danger type="text" icon={<Trash2 size={13} />} onClick={() => setPlannedTasks((prev) => prev.filter((x) => x.id !== t.id))} />
                  ),
                },
              ]}
            />
          </Space>
        </Card>
      )}

      <Modal open={addModModal} title="Add Module" onCancel={() => setAddModModal(false)} onOk={() => {
        if (!newModName.trim()) return;
        setModules((prev) => [...prev, { id: `MOD-${Date.now()}`, name: newModName.trim(), features: ['Custom Feature'], requiredSkills: ['TypeScript'] }]);
        setNewModName('');
        setAddModModal(false);
      }}>
        <Input placeholder="Module name" value={newModName} onChange={(e) => setNewModName(e.target.value)} />
      </Modal>
    </div>
  );
};

export default ProjectCreationAutomationPage;
