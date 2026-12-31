import React, { useMemo, useState } from 'react';
import {
  Alert,
  App as AntdApp,
  Button,
  Card,
  Col,
  DatePicker,
  Drawer,
  Form,
  Input,
  Modal,
  Progress,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Timeline,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import {
  CheckCircle2,
  Clock,
  FileText,
  FolderKanban,
  MessageSquare,
  Pause,
  Play,
  Plus,
  Square,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { safeStorage } from '../../utils/safeStorage';
import '../reports/ReportsAnalyticsPage.css';

const { Title, Text } = Typography;

type ProjStatus = 'Not Started' | 'In Progress' | 'On Hold' | 'Completed' | 'Cancelled';
type TaskStatus = 'To Do' | 'In Progress' | 'Review' | 'Done';

interface OpTeam {
  id: string;
  name: string;
  lead: string;
  members: string[];
}

interface OpProject {
  id: string;
  name: string;
  clientName: string;
  description: string;
  teamId: string;
  manager: string;
  startDate: string;
  endDate: string;
  status: ProjStatus;
  members: string[];
}

interface PauseEntry {
  startMs: number;
  endMs?: number;
  reason: string;
}

interface WorkSession {
  id: string;
  taskId: string;
  taskName: string;
  projectId: string;
  projectName: string;
  employee: string;
  date: string;
  startMs: number;
  endMs?: number;
  pauses: PauseEntry[];
  netHours: number;
  timesheetStatus: 'Draft' | 'Submitted' | 'Approved' | 'Rejected';
  pmComment?: string;
}

interface TaskQuery {
  id: string;
  taskId: string;
  title: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High';
  raisedBy: string;
  status: 'Open' | 'Answered' | 'Closed';
  replies: Array<{ by: string; text: string; at: string }>;
}

interface OpTask {
  id: string;
  name: string;
  description: string;
  projectId: string;
  projectName: string;
  assignee: string;
  priority: 'Low' | 'Medium' | 'High';
  startDate: string;
  dueDate: string;
  status: TaskStatus;
  remarks: string;
  activityLog: Array<{ who: string; what: string; when: string }>;
}

interface OpDocument {
  id: string;
  name: string;
  version: number;
  projectName: string;
  uploadedBy: string;
  uploadDate: string;
}

interface OpsStore {
  teams: OpTeam[];
  projects: OpProject[];
  tasks: OpTask[];
  sessions: WorkSession[];
  queries: TaskQuery[];
  documents: OpDocument[];
}

const EMPLOYEES = ['Arun Kumar', 'Priya Nair', 'Karthik Rajan', 'Divya Menon', 'Vikram Seth'];

const EMPLOYEE_DESIGNATIONS: Record<string, { id: string; designation: string }> = {
  'Arun Kumar': { id: 'EMP-101', designation: 'Principal Backend Engineer' },
  'Priya Nair': { id: 'EMP-102', designation: 'Lead Frontend Architect' },
  'Karthik Rajan': { id: 'EMP-103', designation: 'Senior ML Engineer' },
  'Divya Menon': { id: 'EMP-104', designation: 'Full Stack Developer' },
  'Vikram Seth': { id: 'EMP-105', designation: 'DevOps & SRE Lead' },
};

const SEED_OPS: OpsStore = {
  teams: [
    { id: 'TM-1', name: 'Platform Engineering', lead: 'Arun Kumar', members: ['Arun Kumar', 'Vikram Seth', 'Divya Menon'] },
    { id: 'TM-2', name: 'Web & Cloud Pod', lead: 'Priya Nair', members: ['Priya Nair', 'Divya Menon', 'Karthik Rajan'] },
  ],
  projects: [
    {
      id: 'OP-101',
      name: 'Core Banking API Gateway',
      clientName: 'Apex FinTech Systems',
      description: 'OAuth2 & high-throughput payment gateway',
      teamId: 'TM-1',
      manager: 'Arun Kumar',
      startDate: dayjs().subtract(30, 'day').format('YYYY-MM-DD'),
      endDate: dayjs().add(20, 'day').format('YYYY-MM-DD'),
      status: 'In Progress',
      members: ['Arun Kumar', 'Vikram Seth', 'Divya Menon'],
    },
    {
      id: 'OP-102',
      name: 'Patient Telemetry Portal',
      clientName: 'Nova HealthCloud',
      description: 'Real-time HL7 vitals dashboard',
      teamId: 'TM-2',
      manager: 'Priya Nair',
      startDate: dayjs().subtract(45, 'day').format('YYYY-MM-DD'),
      endDate: dayjs().subtract(3, 'day').format('YYYY-MM-DD'),
      status: 'In Progress',
      members: ['Priya Nair', 'Divya Menon'],
    },
  ],
  tasks: [
    {
      id: 'TSK-1',
      name: 'OAuth2 Token Rotation',
      description: 'Implement refresh token rotation with Redis',
      projectId: 'OP-101',
      projectName: 'Core Banking API Gateway',
      assignee: 'Divya Menon',
      priority: 'High',
      startDate: dayjs().subtract(5, 'day').format('YYYY-MM-DD'),
      dueDate: dayjs().add(3, 'day').format('YYYY-MM-DD'),
      status: 'In Progress',
      remarks: 'Unit tests 80% complete',
      activityLog: [{ who: 'Arun Kumar', what: 'Task assigned to Divya Menon', when: dayjs().subtract(5, 'day').format('YYYY-MM-DD HH:mm') }],
    },
    {
      id: 'TSK-2',
      name: 'HL7 Stream Parser',
      description: 'Parse incoming vitals frames',
      projectId: 'OP-102',
      projectName: 'Patient Telemetry Portal',
      assignee: 'Divya Menon',
      priority: 'High',
      startDate: dayjs().subtract(10, 'day').format('YYYY-MM-DD'),
      dueDate: dayjs().subtract(1, 'day').format('YYYY-MM-DD'),
      status: 'To Do',
      remarks: 'Awaiting sample payload',
      activityLog: [{ who: 'Priya Nair', what: 'Task created', when: dayjs().subtract(10, 'day').format('YYYY-MM-DD HH:mm') }],
    },
    {
      id: 'TSK-3',
      name: 'API Rate Limiter',
      description: 'Sliding window rate limiter',
      projectId: 'OP-101',
      projectName: 'Core Banking API Gateway',
      assignee: 'Vikram Seth',
      priority: 'Medium',
      startDate: dayjs().subtract(8, 'day').format('YYYY-MM-DD'),
      dueDate: dayjs().subtract(2, 'day').format('YYYY-MM-DD'),
      status: 'Done',
      remarks: 'Deployed to staging',
      activityLog: [{ who: 'Vikram Seth', what: 'Marked Done', when: dayjs().subtract(2, 'day').format('YYYY-MM-DD HH:mm') }],
    },
  ],
  sessions: [
    {
      id: 'WS-1',
      taskId: 'TSK-3',
      taskName: 'API Rate Limiter',
      projectId: 'OP-101',
      projectName: 'Core Banking API Gateway',
      employee: 'Vikram Seth',
      date: dayjs().subtract(2, 'day').format('YYYY-MM-DD'),
      startMs: Date.now() - 1000 * 60 * 60 * 5,
      endMs: Date.now() - 1000 * 60 * 60 * 1,
      pauses: [{ startMs: 0, endMs: 1800000, reason: 'Standup meeting' }],
      netHours: 3.5,
      timesheetStatus: 'Submitted',
    },
  ],
  queries: [
    {
      id: 'Q-1',
      taskId: 'TSK-2',
      title: 'Sample HL7 v2.5 payload needed',
      description: 'Need anonymized sample payload from Nova HealthCloud.',
      priority: 'High',
      raisedBy: 'Divya Menon',
      status: 'Open',
      replies: [{ by: 'Priya Nair', text: 'Requested from client, will share by EOD.', at: dayjs().subtract(1, 'day').format('YYYY-MM-DD HH:mm') }],
    },
  ],
  documents: [
    { id: 'DOC-1', name: 'Gateway_Architecture_Spec.pdf', version: 1, projectName: 'Core Banking API Gateway', uploadedBy: 'Arun Kumar', uploadDate: dayjs().subtract(12, 'day').format('YYYY-MM-DD') },
  ],
};

export const ProjectOperationsHubPage: React.FC = () => {
  const { message } = AntdApp.useApp();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialProjectId = searchParams.get('projectId') || 'all';
  const initialTab = searchParams.get('tab') || 'tasks';
  let activeRole = user?.role || '';
  try {
    const r = localStorage.getItem('erp_it_active_role');
    if (r) activeRole = r;
  } catch {}
  const roleNorm = activeRole.trim().toLowerCase();
  const isEmployee = roleNorm === 'employee';
  const currentUserName = user?.name || 'Divya Menon';

  const [store, setStore] = useState<OpsStore>(() => safeStorage.getItem('tech_erp_ops_hub_v1', SEED_OPS));
  const [selectedTask, setSelectedTask] = useState<OpTask | null>(null);
  const [pauseModalOpen, setPauseModalOpen] = useState(false);
  const [pauseReason, setPauseReason] = useState('');
  const [queryModalOpen, setQueryModalOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [projModalOpen, setProjModalOpen] = useState(false);
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(initialProjectId);
  const [teamFilter, setTeamFilter] = useState<string>('all');
  const [empSearch, setEmpSearch] = useState<string>('');
  const [selectedTeamForNewProj, setSelectedTeamForNewProj] = useState<string>(SEED_OPS.teams[0].id);
  const [queryForm] = Form.useForm();
  const [taskForm] = Form.useForm();
  const [projForm] = Form.useForm();
  const [docForm] = Form.useForm();

  const persist = (next: OpsStore) => {
    setStore(next);
    safeStorage.setItem('tech_erp_ops_hub_v1', next);
  };

  const activeSession = useMemo(
    () => store.sessions.find((s) => !s.endMs && s.employee === currentUserName),
    [store.sessions, currentUserName],
  );

  const visibleTasks = useMemo(
    () => (isEmployee ? store.tasks.filter((t) => t.assignee === currentUserName || t.assignee === 'Divya Menon') : store.tasks),
    [store.tasks, isEmployee, currentUserName],
  );

  const projectProgress = (projectId: string) => {
    const pTasks = store.tasks.filter((t) => t.projectId === projectId);
    if (!pTasks.length) return 0;
    const done = pTasks.filter((t) => t.status === 'Done').length;
    return Math.round((done / pTasks.length) * 100);
  };

  const isProjectDelayed = (p: OpProject) => p.status !== 'Completed' && dayjs(p.endDate).isBefore(dayjs(), 'day');

  const handleStartWork = (task: OpTask) => {
    if (activeSession) {
      message.error(`You already have an active session on "${activeSession.taskName}". Stop it first.`);
      return;
    }
    const newSession: WorkSession = {
      id: `WS-${Date.now()}`,
      taskId: task.id,
      taskName: task.name,
      projectId: task.projectId,
      projectName: task.projectName,
      employee: currentUserName,
      date: dayjs().format('YYYY-MM-DD'),
      startMs: Date.now(),
      pauses: [],
      netHours: 0,
      timesheetStatus: 'Draft',
    };
    const nextTasks = store.tasks.map((t) =>
      t.id === task.id
        ? {
            ...t,
            status: 'In Progress' as TaskStatus,
            activityLog: [{ who: currentUserName, what: 'Started work session', when: dayjs().format('YYYY-MM-DD HH:mm') }, ...t.activityLog],
          }
        : t,
    );
    persist({ ...store, sessions: [newSession, ...store.sessions], tasks: nextTasks });
    message.success(`Started work on ${task.name}`);
  };

  const handleConfirmPause = () => {
    if (!activeSession || !pauseReason.trim()) {
      message.error('Pause reason is mandatory');
      return;
    }
    const updated = store.sessions.map((s) =>
      s.id === activeSession.id ? { ...s, pauses: [...s.pauses, { startMs: Date.now(), reason: pauseReason.trim() }] } : s,
    );
    persist({ ...store, sessions: updated });
    setPauseReason('');
    setPauseModalOpen(false);
    message.info('Work session paused');
  };

  const handleResumeWork = () => {
    if (!activeSession) return;
    const updated = store.sessions.map((s) => {
      if (s.id !== activeSession.id) return s;
      const pauses = s.pauses.map((p, idx) => (idx === s.pauses.length - 1 && !p.endMs ? { ...p, endMs: Date.now() } : p));
      return { ...s, pauses };
    });
    persist({ ...store, sessions: updated });
    message.success('Work session resumed');
  };

  const handleStopWork = () => {
    if (!activeSession) return;
    const endMs = Date.now();
    const updated = store.sessions.map((s) => {
      if (s.id !== activeSession.id) return s;
      const pauses = s.pauses.map((p) => (p.endMs ? p : { ...p, endMs }));
      const pauseMs = pauses.reduce((sum, p) => sum + ((p.endMs || endMs) - p.startMs), 0);
      const netHours = Number(Math.max(0.01, (endMs - s.startMs - pauseMs) / 3600000).toFixed(2));
      return { ...s, endMs, pauses, netHours };
    });
    persist({ ...store, sessions: updated });
    message.success('Work session stopped & logged to Timesheet');
  };

  const handleCreateTask = async () => {
    const vals = await taskForm.validateFields();
    const proj = store.projects.find((p) => p.id === vals.projectId);
    if (!proj) return;
    const newTask: OpTask = {
      id: `TSK-${Math.floor(10 + Math.random() * 900)}`,
      name: vals.name,
      description: vals.description || '',
      projectId: proj.id,
      projectName: proj.name,
      assignee: vals.assignee,
      priority: vals.priority,
      startDate: dayjs().format('YYYY-MM-DD'),
      dueDate: vals.dueDate || dayjs().add(5, 'day').format('YYYY-MM-DD'),
      status: 'To Do',
      remarks: '',
      activityLog: [{ who: currentUserName, what: `Assigned to ${vals.assignee}`, when: dayjs().format('YYYY-MM-DD HH:mm') }],
    };
    persist({ ...store, tasks: [newTask, ...store.tasks] });
    setTaskModalOpen(false);
    taskForm.resetFields();
    message.success(`Task created & notification sent to ${vals.assignee}`);
  };

  const handleRaiseQuery = async () => {
    if (!selectedTask) return;
    const vals = await queryForm.validateFields();
    const q: TaskQuery = {
      id: `Q-${Date.now()}`,
      taskId: selectedTask.id,
      title: vals.title,
      description: vals.description,
      priority: vals.priority,
      raisedBy: currentUserName,
      status: 'Open',
      replies: [],
    };
    persist({ ...store, queries: [q, ...store.queries] });
    setQueryModalOpen(false);
    queryForm.resetFields();
    message.success('Query raised & Project Manager notified');
  };

  const selectedProjectObj = useMemo(
    () => store.projects.find((p) => p.id === selectedProjectId) || null,
    [store.projects, selectedProjectId],
  );

  const employeeDirectoryRows = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    return EMPLOYEES.map((name) => {
      const meta = EMPLOYEE_DESIGNATIONS[name] || { id: 'EMP-100', designation: 'Software Engineer' };
      const team = store.teams.find((t) => t.members.includes(name));
      const empTasks = store.tasks.filter(
        (t) => t.assignee === name && (selectedProjectId === 'all' || t.projectId === selectedProjectId),
      );
      const latestTask = empTasks[0];
      return {
        empId: meta.id,
        name,
        teamId: team?.id || '',
        teamName: team?.name || 'Unassigned',
        designation: meta.designation,
        tasks: empTasks,
        latestTask,
      };
    }).filter((row) => {
      if (teamFilter !== 'all' && row.teamId !== teamFilter) return false;
      if (q && !row.name.toLowerCase().includes(q) && !row.empId.toLowerCase().includes(q) && !row.designation.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [store.teams, store.tasks, selectedProjectId, teamFilter, empSearch]);

  const handleCreateProject = async () => {
    const vals = await projForm.validateFields();
    const team = store.teams.find((t) => t.id === vals.teamId);
    const newProj: OpProject = {
      id: `OP-${Math.floor(110 + Math.random() * 800)}`,
      name: vals.name,
      clientName: vals.clientName,
      description: vals.description || '',
      teamId: vals.teamId,
      manager: vals.manager,
      startDate: vals.startDate || dayjs().format('YYYY-MM-DD'),
      endDate: vals.endDate || dayjs().add(30, 'day').format('YYYY-MM-DD'),
      status: 'In Progress',
      members: team?.members || [],
    };
    persist({ ...store, projects: [newProj, ...store.projects] });
    setProjModalOpen(false);
    projForm.resetFields();
    message.success(`Project "${newProj.name}" assigned to ${team?.name}`);
  };

  const handleUploadDoc = async () => {
    const vals = await docForm.validateFields();
    const existingVersions = store.documents.filter((d) => d.name === vals.name && d.projectName === vals.projectName);
    const nextVersion = existingVersions.length ? Math.max(...existingVersions.map((d) => d.version)) + 1 : 1;
    const newDoc: OpDocument = {
      id: `DOC-${Date.now()}`,
      name: vals.name,
      version: nextVersion,
      projectName: vals.projectName,
      uploadedBy: currentUserName,
      uploadDate: dayjs().format('YYYY-MM-DD'),
    };
    persist({ ...store, documents: [newDoc, ...store.documents] });
    setDocModalOpen(false);
    docForm.resetFields();
    message.success(`Uploaded ${vals.name} (v${nextVersion})`);
  };

  const taskCols: ColumnsType<OpTask> = [
    { title: 'Task', dataIndex: 'name', key: 'name' },
    { title: 'Project', dataIndex: 'projectName', key: 'projectName' },
    { title: 'Assignee', dataIndex: 'assignee', key: 'assignee' },
    { title: 'Priority', dataIndex: 'priority', key: 'priority', render: (p: string) => <Tag color={p === 'High' ? 'red' : 'blue'}>{p}</Tag> },
    {
      title: 'Due Date',
      dataIndex: 'dueDate',
      key: 'dueDate',
      render: (d: string, r) => (
        <Space>
          <span>{d}</span>
          {r.status !== 'Done' && dayjs(d).isBefore(dayjs(), 'day') && <Tag color="red">Overdue</Tag>}
        </Space>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (s: TaskStatus, r) => (
        <Select
          size="small"
          value={s}
          style={{ width: 125 }}
          onChange={(nextStatus: TaskStatus) => {
            const nextTasks = store.tasks.map((t) =>
              t.id === r.id
                ? {
                    ...t,
                    status: nextStatus,
                    activityLog: [{ who: currentUserName, what: `Status changed to ${nextStatus}`, when: dayjs().format('YYYY-MM-DD HH:mm') }, ...t.activityLog],
                  }
                : t,
            );
            persist({ ...store, tasks: nextTasks });
            message.success(`Updated status to ${nextStatus}`);
          }}
          options={['To Do', 'In Progress', 'Review', 'Done'].map((st) => ({ value: st, label: st }))}
        />
      ),
    },
    {
      title: 'Work & Details',
      key: 'actions',
      render: (_, r) => {
        const isRunning = activeSession?.taskId === r.id;
        const isPaused = isRunning && activeSession?.pauses.some((p) => !p.endMs);
        return (
          <Space size={4}>
            {!isRunning && (
              <Button size="small" type="primary" icon={<Play size={12} />} onClick={() => handleStartWork(r)}>
                Start
              </Button>
            )}
            {isRunning && !isPaused && (
              <Button size="small" icon={<Pause size={12} />} onClick={() => setPauseModalOpen(true)}>
                Pause
              </Button>
            )}
            {isRunning && isPaused && (
              <Button size="small" type="primary" icon={<Play size={12} />} onClick={handleResumeWork}>
                Resume
              </Button>
            )}
            {isRunning && (
              <Button size="small" danger icon={<Square size={12} />} onClick={handleStopWork}>
                Stop
              </Button>
            )}
            <Button size="small" onClick={() => setSelectedTask(r)}>Details</Button>
          </Space>
        );
      },
    },
  ];

  return (
    <div className="reports-module">
      <div className="reports-hero">
        <div>
          <div className="reports-hero__eyebrow">PROJECT &amp; OPERATIONS HUB</div>
          <Title level={2} className="reports-hero__title">Project &amp; Operations</Title>
          <div className="reports-hero__subtitle">
            Connected project delivery, team allocation, task work tracking, queries, timesheets, and versioned documents.
          </div>
        </div>
        <Space className="reports-hero__actions">
          <Button
            type="primary"
            icon={<Plus size={15} />}
            onClick={() => navigate('/app/projects/create')}
            style={{
              background: '#2563EB',
              borderColor: '#1D4ED8',
              borderRadius: 10,
              fontWeight: 700,
              height: 38,
            }}
          >
            Create Project
          </Button>
        </Space>
      </div>

      <Row gutter={[14, 14]}>
        <Col xs={24} sm={12} lg={6}>
          <Card variant='borderless' style={{ borderRadius: 14, background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)', border: '1px solid #BFDBFE', boxShadow: '0 4px 12px rgba(37, 99, 235, 0.08)' }} styles={{ body: { padding: '16px 18px', background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)', borderRadius: 14 } }}>
            <Text style={{ color: '#1E40AF', fontWeight: 700 }}>Total Projects</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#1D4ED8', fontWeight: 800 }}>{store.projects.length}</Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant='borderless' style={{ borderRadius: 14, background: 'linear-gradient(135deg, #FFF1F2 0%, #FFE4E6 100%)', border: '1px solid #FECDD3', boxShadow: '0 4px 12px rgba(225, 29, 72, 0.08)' }} styles={{ body: { padding: '16px 18px', background: 'linear-gradient(135deg, #FFF1F2 0%, #FFE4E6 100%)', borderRadius: 14 } }}>
            <Text style={{ color: '#9F1239', fontWeight: 700 }}>Delayed Projects</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#E11D48', fontWeight: 800 }}>{store.projects.filter(isProjectDelayed).length}</Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant='borderless' style={{ borderRadius: 14, background: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)', border: '1px solid #DDD6FE', boxShadow: '0 4px 12px rgba(124, 58, 237, 0.08)' }} styles={{ body: { padding: '16px 18px', background: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)', borderRadius: 14 } }}>
            <Text style={{ color: '#5B21B6', fontWeight: 700 }}>Open Tasks</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#6D28D9', fontWeight: 800 }}>{visibleTasks.filter((t) => t.status !== 'Done').length}</Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant='borderless' style={{ borderRadius: 14, background: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)', border: '1px solid #FDE68A', boxShadow: '0 4px 12px rgba(217, 119, 6, 0.08)' }} styles={{ body: { padding: '16px 18px', background: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)', borderRadius: 14 } }}>
            <Text style={{ color: '#92400E', fontWeight: 700 }}>Open Queries</Text>
            <Title level={3} style={{ margin: '4px 0 0', color: '#B45309', fontWeight: 800 }}>{store.queries.filter((q) => q.status === 'Open').length}</Title>
          </Card>
        </Col>
      </Row>

      <Tabs
        type="card"
        defaultActiveKey={initialTab}
        items={[
          {
            key: 'tasks',
            label: 'Task Page & Work Tracking',
            children: (
              <Card variant='borderless' className="reports-panel-card">
                <Table className="deep-purple-table" rowKey="id" columns={taskCols} dataSource={visibleTasks} pagination={{ pageSize: 8 }} scroll={{ x: 950 }} />
              </Card>
            ),
          },
          {
            key: 'assignment',
            label: 'Employee Assignment',
            children: (
              <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
                <Card variant='borderless' className="reports-panel-card">
                  <Space wrap size="middle" style={{ width: '100%' }}>
                    <Select
                      value={selectedProjectId}
                      onChange={(pid) => {
                        setSelectedProjectId(pid);
                        const p = store.projects.find((x) => x.id === pid);
                        setTeamFilter(p ? p.teamId : 'all');
                      }}
                      style={{ width: 240 }}
                      options={[
                        { value: 'all', label: 'All Projects' },
                        ...store.projects.map((p) => ({ value: p.id, label: p.name })),
                      ]}
                    />
                    <Select
                      value={teamFilter}
                      onChange={setTeamFilter}
                      style={{ width: 210 }}
                      options={[
                        { value: 'all', label: 'All Teams' },
                        ...store.teams.map((t) => ({ value: t.id, label: t.name })),
                      ]}
                    />
                    <Input
                      allowClear
                      placeholder="Search employee..."
                      value={empSearch}
                      onChange={(e) => setEmpSearch(e.target.value)}
                      style={{ width: 220 }}
                    />
                  </Space>
                  {selectedProjectObj && (
                    <div style={{ marginTop: 12, padding: 10, background: '#f8faff', borderRadius: 8 }}>
                      <Space wrap size="large">
                        <Text><strong>Project:</strong> {selectedProjectObj.name}</Text>
                        <Text><strong>Team:</strong> {store.teams.find((t) => t.id === selectedProjectObj.teamId)?.name}</Text>
                        <Text><strong>Manager:</strong> {selectedProjectObj.manager}</Text>
                        <Text><strong>Dates:</strong> {selectedProjectObj.startDate} → {selectedProjectObj.endDate}</Text>
                      </Space>
                    </div>
                  )}
                </Card>

                <Card variant='borderless' className="reports-panel-card">
                  <Table
                    className="deep-purple-table"
                    rowKey="empId"
                    dataSource={employeeDirectoryRows}
                    pagination={{ pageSize: 8 }}
                    scroll={{ x: 1000 }}
                    columns={[
                      { title: 'Employee ID', dataIndex: 'empId', key: 'empId', width: 110 },
                      { title: 'Employee Name', dataIndex: 'name', key: 'name' },
                      { title: 'Team', dataIndex: 'teamName', key: 'teamName', render: (t: string) => <Tag color="blue">{t}</Tag> },
                      { title: 'Designation', dataIndex: 'designation', key: 'designation' },
                      { title: 'Assigned Tasks', key: 'cnt', width: 120, render: (_, r) => <Tag color="geekblue">{r.tasks.length}</Tag> },
                      {
                        title: 'Task Title',
                        key: 'taskAssign',
                        render: (_, r) => (r.tasks.length ? r.tasks.map((t) => <Tag key={t.id}>{t.name}</Tag>) : <Text type="secondary">Unassigned</Text>),
                      },
                      { title: 'Priority', key: 'prio', render: (_, r) => (r.latestTask ? <Tag color={r.latestTask.priority === 'High' ? 'red' : 'blue'}>{r.latestTask.priority}</Tag> : '—') },
                      { title: 'Start Date', key: 'sDate', render: (_, r) => r.latestTask?.startDate || '—' },
                      { title: 'Due Date', key: 'dDate', render: (_, r) => r.latestTask?.dueDate || '—' },
                      { title: 'Status', key: 'st', render: (_, r) => (r.latestTask ? <Tag color={r.latestTask.status === 'Done' ? 'green' : 'blue'}>{r.latestTask.status}</Tag> : '—') },
                      {
                        title: 'Action',
                        key: 'act',
                        render: (_, r) => (
                          <Button
                            size="small"
                            type="primary"
                            onClick={() => navigate('/app/hr/tasks')}
                          >
                            Assign Task
                          </Button>
                        ),
                      },
                    ]}
                  />
                </Card>
              </Space>
            ),
          },
          {
            key: 'projects',
            label: 'Project Master',
            children: (
              <Card
                variant='borderless'
                className="reports-panel-card"
                extra={!isEmployee && <Button type="primary" size="small" icon={<Plus size={13} />} onClick={() => setProjModalOpen(true)}>Add Project</Button>}
              >
                <Table
                  className="deep-purple-table"
                  rowKey="id"
                  dataSource={store.projects}
                  pagination={false}
                  columns={[
                    { title: 'Project', dataIndex: 'name', key: 'name' },
                    { title: 'Client', dataIndex: 'clientName', key: 'clientName' },
                    { title: 'Team', key: 'team', render: (_, p) => <Tag color="blue">{store.teams.find((t) => t.id === p.teamId)?.name || '—'}</Tag> },
                    { title: 'Manager', dataIndex: 'manager', key: 'manager' },
                    { title: 'Progress', key: 'prog', render: (_, p) => <Progress percent={projectProgress(p.id)} size="small" strokeColor="#2f5bea" /> },
                    { title: 'End Date', dataIndex: 'endDate', key: 'endDate' },
                    {
                      title: 'Status',
                      key: 'status',
                      render: (_, p) => (
                        <Space>
                          <Tag color={p.status === 'Completed' ? 'green' : 'blue'}>{p.status}</Tag>
                          {isProjectDelayed(p) && <Tag color="red">Delayed</Tag>}
                        </Space>
                      ),
                    },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: 'timesheets',
            label: 'Timesheets',
            children: (
              <Card variant='borderless' className="reports-panel-card">
                <Table
                  className="deep-purple-table"
                  rowKey="id"
                  dataSource={store.sessions.filter((s) => s.endMs)}
                  pagination={{ pageSize: 8 }}
                  columns={[
                    { title: 'Date', dataIndex: 'date', key: 'date' },
                    { title: 'Employee', dataIndex: 'employee', key: 'employee' },
                    { title: 'Project', dataIndex: 'projectName', key: 'projectName' },
                    { title: 'Task', dataIndex: 'taskName', key: 'taskName' },
                    { title: 'Pauses', key: 'pauses', render: (_, s) => s.pauses.length },
                    { title: 'Net Hours', dataIndex: 'netHours', key: 'netHours', render: (h: number) => `${h}h` },
                    { title: 'Status', dataIndex: 'timesheetStatus', key: 'timesheetStatus', render: (st: string) => <Tag color={st === 'Approved' ? 'green' : st === 'Rejected' ? 'red' : 'blue'}>{st}</Tag> },
                    {
                      title: 'Action',
                      key: 'act',
                      render: (_, s) => (
                        <Space>
                          {s.timesheetStatus === 'Draft' && (
                            <Button
                              size="small"
                              type="primary"
                              onClick={() => {
                                persist({ ...store, sessions: store.sessions.map((x) => (x.id === s.id ? { ...x, timesheetStatus: 'Submitted' } : x)) });
                                message.success('Timesheet submitted');
                              }}
                            >
                              Submit
                            </Button>
                          )}
                          {!isEmployee && s.timesheetStatus === 'Submitted' && (
                            <Button
                              size="small"
                              onClick={() => {
                                persist({ ...store, sessions: store.sessions.map((x) => (x.id === s.id ? { ...x, timesheetStatus: 'Approved' } : x)) });
                                message.success('Timesheet approved');
                              }}
                            >
                              Approve
                            </Button>
                          )}
                        </Space>
                      ),
                    },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: 'documents',
            label: 'Documents',
            children: (
              <Card
                variant='borderless'
                className="reports-panel-card"
                extra={<Button type="primary" size="small" icon={<Plus size={13} />} onClick={() => setDocModalOpen(true)}>Upload Document</Button>}
              >
                <Table
                  className="deep-purple-table"
                  rowKey="id"
                  dataSource={store.documents}
                  pagination={false}
                  columns={[
                    { title: 'File Name', dataIndex: 'name', key: 'name' },
                    { title: 'Version', dataIndex: 'version', key: 'version', render: (v: number) => <Tag color="blue">v{v}</Tag> },
                    { title: 'Project', dataIndex: 'projectName', key: 'projectName' },
                    { title: 'Uploaded By', dataIndex: 'uploadedBy', key: 'uploadedBy' },
                    { title: 'Date', dataIndex: 'uploadDate', key: 'uploadDate' },
                  ]}
                />
              </Card>
            ),
          },
        ]}
      />

      <Modal open={pauseModalOpen} title="Pause Work Session" onCancel={() => setPauseModalOpen(false)} onOk={handleConfirmPause}>
        <Input placeholder="Enter mandatory pause reason (e.g. Client call, Lunch break)" value={pauseReason} onChange={(e) => setPauseReason(e.target.value)} />
      </Modal>

      <Drawer
        open={Boolean(selectedTask)}
        title={selectedTask ? `Task: ${selectedTask.name}` : ''}
        size={620}
        onClose={() => setSelectedTask(null)}
        extra={<Button size="small" onClick={() => setQueryModalOpen(true)}>Raise Query</Button>}
      >
        {selectedTask && (
          <Space orientation="vertical" size="large" style={{ width: '100%' }}>
            <Text>{selectedTask.description}</Text>
            <Card size="small" title="Queries">
              {store.queries.filter((q) => q.taskId === selectedTask.id).map((q) => (
                <Card key={q.id} size="small" style={{ marginBottom: 8 }}>
                  <Space style={{ justifyContent: 'space-between', width: '100%' }}>
                    <Text strong>{q.title}</Text>
                    <Tag color={q.status === 'Closed' ? 'default' : 'orange'}>{q.status}</Tag>
                  </Space>
                  <p>{q.description}</p>
                  {q.replies.map((rep, idx) => (
                    <div key={idx} style={{ fontSize: 12, color: '#475569' }}>
                      <strong>{rep.by}:</strong> {rep.text} ({rep.at})
                    </div>
                  ))}
                  <Space style={{ marginTop: 8 }}>
                    <Input size="small" placeholder="Reply..." value={replyText} onChange={(e) => setReplyText(e.target.value)} />
                    <Button
                      size="small"
                      onClick={() => {
                        if (!replyText.trim()) return;
                        const nextQ = store.queries.map((x) =>
                          x.id === q.id
                            ? { ...x, status: 'Answered' as const, replies: [...x.replies, { by: currentUserName, text: replyText.trim(), at: dayjs().format('YYYY-MM-DD HH:mm') }] }
                            : x,
                        );
                        persist({ ...store, queries: nextQ });
                        setReplyText('');
                      }}
                    >
                      Reply
                    </Button>
                  </Space>
                </Card>
              ))}
            </Card>
            <Card size="small" title="Activity Log">
              <Timeline items={selectedTask.activityLog.map((a) => ({ content: `${a.who}: ${a.what} (${a.when})` }))} />
            </Card>
          </Space>
        )}
      </Drawer>

      <Modal open={queryModalOpen} title="Raise Query" onCancel={() => setQueryModalOpen(false)} onOk={() => void handleRaiseQuery()} destroyOnHidden>
        <Form form={queryForm} layout="vertical" initialValues={{ priority: 'Medium' }}>
          <Form.Item name="title" label="Title" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="description" label="Description" rules={[{ required: true }]}><Input.TextArea rows={3} /></Form.Item>
          <Form.Item name="priority" label="Priority"><Select options={['Low', 'Medium', 'High'].map((p) => ({ value: p, label: p }))} /></Form.Item>
        </Form>
      </Modal>

      <Modal open={taskModalOpen} title="Create & Assign Task" onCancel={() => setTaskModalOpen(false)} onOk={() => void handleCreateTask()} destroyOnHidden>
        <Form form={taskForm} layout="vertical" initialValues={{ priority: 'Medium', projectId: store.projects[0]?.id, assignee: EMPLOYEES[0] }}>
          <Form.Item name="projectId" label="Project" rules={[{ required: true }]}><Select options={store.projects.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item>
          <Form.Item name="name" label="Task Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="description" label="Description"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="assignee" label="Assignee" rules={[{ required: true }]}><Select options={EMPLOYEES.map((e) => ({ value: e, label: e }))} /></Form.Item>
          <Form.Item name="priority" label="Priority"><Select options={['Low', 'Medium', 'High'].map((p) => ({ value: p, label: p }))} /></Form.Item>
          <Form.Item name="dueDate" label="Due Date"><Input placeholder="YYYY-MM-DD" /></Form.Item>
        </Form>
      </Modal>

      <Modal open={projModalOpen} title="Add Project & Assign Team" onCancel={() => setProjModalOpen(false)} onOk={() => void handleCreateProject()} destroyOnHidden>
        <Form form={projForm} layout="vertical" initialValues={{ teamId: store.teams[0]?.id, manager: EMPLOYEES[0] }}>
          <Form.Item name="name" label="Project Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="clientName" label="Client Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="teamId" label="Assign Team" rules={[{ required: true }]}>
            <Select onChange={(v) => setSelectedTeamForNewProj(v)} options={store.teams.map((t) => ({ value: t.id, label: t.name }))} />
          </Form.Item>
          <div style={{ marginBottom: 12 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>Team Members: </Text>
            {(store.teams.find((t) => t.id === selectedTeamForNewProj)?.members || []).map((m) => (
              <Tag key={m} color="blue">{m}</Tag>
            ))}
          </div>
          <Form.Item name="manager" label="Project Manager" rules={[{ required: true }]}><Select options={EMPLOYEES.map((e) => ({ value: e, label: e }))} /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="startDate" label="Start Date"><Input placeholder="YYYY-MM-DD" /></Form.Item></Col>
            <Col span={12}><Form.Item name="endDate" label="End Date"><Input placeholder="YYYY-MM-DD" /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>

      <Modal open={docModalOpen} title="Upload Project Document" onCancel={() => setDocModalOpen(false)} onOk={() => void handleUploadDoc()} destroyOnHidden>
        <Form form={docForm} layout="vertical" initialValues={{ projectName: store.projects[0]?.name }}>
          <Form.Item name="projectName" label="Project" rules={[{ required: true }]}><Select options={store.projects.map((p) => ({ value: p.name, label: p.name }))} /></Form.Item>
          <Form.Item name="name" label="File Name (same name creates new version)" rules={[{ required: true }]}><Input placeholder="e.g. Gateway_Architecture_Spec.pdf" /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ProjectOperationsHubPage;
