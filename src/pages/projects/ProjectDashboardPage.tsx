import React, { useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Drawer,
  Empty,
  Progress,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Timeline,
  Typography,
} from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FolderKanban,
  PauseCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import { safeStorage } from '../../utils/safeStorage';
import '../reports/ReportsAnalyticsPage.css';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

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
  status: string;
  members: string[];
}

interface OpTask {
  id: string;
  name: string;
  projectId: string;
  projectName: string;
  assignee: string;
  priority: string;
  startDate: string;
  dueDate: string;
  status: string;
  activityLog?: Array<{ who: string; what: string; when: string }>;
}

const PIE_COLORS = ['#64748b', '#2f5bea', '#d97706', '#16a34a'];

export const ProjectDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [ops] = useState<{ teams: OpTeam[]; projects: OpProject[]; tasks: OpTask[] }>(() =>
    safeStorage.getItem('tech_erp_ops_hub_v1', { teams: [], projects: [], tasks: [] }),
  );

  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [teamFilter, setTeamFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [detailProject, setDetailProject] = useState<OpProject | null>(null);

  const filteredProjects = useMemo(() => {
    return ops.projects.filter((p) => {
      if (projectFilter !== 'all' && p.id !== projectFilter) return false;
      if (teamFilter !== 'all' && p.teamId !== teamFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (dateRange?.[0] && dateRange?.[1]) {
        const end = dayjs(p.endDate);
        if (end.isBefore(dateRange[0].startOf('day')) || end.isAfter(dateRange[1].endOf('day'))) return false;
      }
      return true;
    });
  }, [ops.projects, projectFilter, teamFilter, statusFilter, dateRange]);

  const filteredTasks = useMemo(() => {
    const allowedProjIds = new Set(filteredProjects.map((p) => p.id));
    return ops.tasks.filter((t) => allowedProjIds.has(t.projectId));
  }, [ops.tasks, filteredProjects]);

  const getProjectProgress = (projectId: string) => {
    const pTasks = ops.tasks.filter((t) => t.projectId === projectId);
    if (!pTasks.length) return 0;
    const done = pTasks.filter((t) => t.status === 'Done').length;
    return Math.round((done / pTasks.length) * 100);
  };

  const isOverdueProject = (p: OpProject) => p.status !== 'Completed' && dayjs(p.endDate).isBefore(dayjs(), 'day');

  const projKpis = useMemo(() => {
    const total = filteredProjects.length;
    const active = filteredProjects.filter((p) => p.status === 'In Progress').length;
    const completed = filteredProjects.filter((p) => p.status === 'Completed').length;
    const onHold = filteredProjects.filter((p) => p.status === 'On Hold').length;
    const upcoming = filteredProjects.filter((p) => p.status === 'Not Started' || dayjs(p.startDate).isAfter(dayjs(), 'day')).length;
    const overdue = filteredProjects.filter(isOverdueProject).length;
    return { total, active, completed, onHold, upcoming, overdue };
  }, [filteredProjects]);

  const taskKpis = useMemo(() => {
    const total = filteredTasks.length;
    const pending = filteredTasks.filter((t) => t.status === 'To Do').length;
    const inProgress = filteredTasks.filter((t) => t.status === 'In Progress' || t.status === 'Review').length;
    const completed = filteredTasks.filter((t) => t.status === 'Done').length;
    const overdue = filteredTasks.filter((t) => t.status !== 'Done' && dayjs(t.dueDate).isBefore(dayjs(), 'day')).length;
    return { total, pending, inProgress, completed, overdue };
  }, [filteredTasks]);

  const taskChartData = useMemo(
    () => [
      { name: 'Pending', value: taskKpis.pending },
      { name: 'In Progress', value: taskKpis.inProgress },
      { name: 'Overdue', value: taskKpis.overdue },
      { name: 'Completed', value: taskKpis.completed },
    ],
    [taskKpis],
  );

  const teamPerformanceRows = useMemo(() => {
    return ops.teams
      .filter((t) => teamFilter === 'all' || t.id === teamFilter)
      .map((team) => {
        const teamProjIds = new Set(filteredProjects.filter((p) => p.teamId === team.id).map((p) => p.id));
        const teamTasks = filteredTasks.filter((t) => teamProjIds.has(t.projectId));
        const done = teamTasks.filter((t) => t.status === 'Done').length;
        const pending = teamTasks.length - done;
        const progress = teamTasks.length ? Math.round((done / teamTasks.length) * 100) : 0;
        return {
          id: team.id,
          name: team.name,
          lead: team.lead,
          totalEmployees: team.members.length,
          assignedTasks: teamTasks.length,
          completedTasks: done,
          pendingTasks: pending,
          progress,
        };
      });
  }, [ops.teams, filteredProjects, filteredTasks, teamFilter]);

  const recentActivities = useMemo(() => {
    const items: Array<{ who: string; what: string; when: string }> = [];
    filteredTasks.forEach((t) => {
      (t.activityLog || []).forEach((log) => items.push({ ...log, what: `${t.name}: ${log.what}` }));
    });
    return items.slice(0, 6);
  }, [filteredTasks]);

  return (
    <div className="reports-module">
      <div className="reports-hero">
        <div>
          <div className="reports-hero__eyebrow">PROJECT &amp; OPERATIONS / DASHBOARD</div>
          <Title level={2} className="reports-hero__title">Project Dashboard</Title>
          <div className="reports-hero__subtitle">
            Live overview of project statuses, task progress, team performance, and upcoming deadlines.
          </div>
        </div>
      </div>

      <div className="reports-filter-bar">
        <Space wrap size="middle">
          <RangePicker value={dateRange} onChange={(v) => setDateRange(v)} />
          <Select
            value={projectFilter}
            onChange={setProjectFilter}
            style={{ width: 210 }}
            options={[{ value: 'all', label: 'All Projects' }, ...ops.projects.map((p) => ({ value: p.id, label: p.name }))]}
          />
          <Select
            value={teamFilter}
            onChange={setTeamFilter}
            style={{ width: 190 }}
            options={[{ value: 'all', label: 'All Teams' }, ...ops.teams.map((t) => ({ value: t.id, label: t.name }))]}
          />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 170 }}
            options={['all', 'Not Started', 'In Progress', 'On Hold', 'Completed'].map((s) => ({
              value: s,
              label: s === 'all' ? 'All Statuses' : s,
            }))}
          />
        </Space>
      </div>

      <Row gutter={[14, 14]}>
        {[
          { label: 'Total Projects', val: projKpis.total, color: '#2f5bea', icon: <FolderKanban size={18} /> },
          { label: 'Active Projects', val: projKpis.active, color: '#0891b2', icon: <Activity size={18} /> },
          { label: 'Completed Projects', val: projKpis.completed, color: '#16a34a', icon: <CheckCircle2 size={18} /> },
          { label: 'On Hold Projects', val: projKpis.onHold, color: '#d97706', icon: <PauseCircle size={18} /> },
          { label: 'Upcoming Projects', val: projKpis.upcoming, color: '#4f46e5', icon: <Clock size={18} /> },
          { label: 'Overdue Projects', val: projKpis.overdue, color: '#dc2626', icon: <AlertTriangle size={18} /> },
        ].map((k) => (
          <Col xs={24} sm={12} md={8} lg={4} key={k.label}>
            <Card variant='borderless' className="reports-kpi-card">
              <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                <div>
                  <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>{k.label}</Text>
                  <Title level={3} style={{ margin: '4px 0 0', color: k.color }}>{k.val}</Title>
                </div>
                <div className="reports-kpi-card__icon" style={{ color: k.color }}>{k.icon}</div>
              </Space>
            </Card>
          </Col>
        ))}
      </Row>

      <Card title="Project Progress Overview" variant='borderless' className="reports-panel-card">
        <Table
          rowKey="id"
          dataSource={filteredProjects}
          pagination={{ pageSize: 6 }}
          scroll={{ x: 950 }}
          columns={[
            { title: 'Project Name', dataIndex: 'name', key: 'name' },
            { title: 'Client Name', dataIndex: 'clientName', key: 'clientName' },
            { title: 'Assigned Team', key: 'team', render: (_, p) => <Tag color="blue">{ops.teams.find((t) => t.id === p.teamId)?.name || '—'}</Tag> },
            { title: 'Project Manager', dataIndex: 'manager', key: 'manager' },
            { title: 'Start Date', dataIndex: 'startDate', key: 'startDate' },
            { title: 'Deadline', dataIndex: 'endDate', key: 'endDate' },
            { title: 'Overall Progress', key: 'prog', render: (_, p) => <Progress percent={getProjectProgress(p.id)} size="small" strokeColor="#2f5bea" /> },
            {
              title: 'Status',
              key: 'status',
              render: (_, p) => (
                <Space>
                  <Tag color={p.status === 'Completed' ? 'green' : 'blue'}>{p.status}</Tag>
                  {isOverdueProject(p) && <Tag color="red">Overdue</Tag>}
                </Space>
              ),
            },
            {
              title: 'Action',
              key: 'act',
              render: (_, p) => (
                <Button size="small" icon={<Eye size={13} />} onClick={() => setDetailProject(p)}>
                  View Details
                </Button>
              ),
            },
          ]}
        />
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10}>
          <Card
            title={`Task Overview (${taskKpis.total} Total)`}
            variant='borderless'
            className="reports-panel-card"
            extra={<Button type="link" onClick={() => navigate('/app/hr/tasks')}>Open Tasks</Button>}
          >
            {taskKpis.total ? (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={taskChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {taskChartData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <Empty description="No tasks for selected filters" />
            )}
          </Card>
        </Col>
        <Col xs={24} lg={14}>
          <Card title="Team Performance" variant='borderless' className="reports-panel-card">
            <Table
              rowKey="id"
              pagination={false}
              dataSource={teamPerformanceRows}
              columns={[
                { title: 'Team Name', dataIndex: 'name', key: 'name' },
                { title: 'Team Leader', dataIndex: 'lead', key: 'lead' },
                { title: 'Employees', dataIndex: 'totalEmployees', key: 'emp' },
                { title: 'Assigned', dataIndex: 'assignedTasks', key: 'assigned' },
                { title: 'Completed', dataIndex: 'completedTasks', key: 'comp' },
                { title: 'Pending', dataIndex: 'pendingTasks', key: 'pend' },
                { title: 'Progress', dataIndex: 'progress', key: 'prog', render: (v: number) => <Progress percent={v} size="small" strokeColor="#16a34a" /> },
              ]}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="Project Timeline & Deadlines" variant='borderless' className="reports-panel-card">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={filteredProjects.map((p) => ({ name: p.name.split(' ')[0], Progress: getProjectProgress(p.id) }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 100]} />
                <RechartsTooltip />
                <Bar dataKey="Progress" fill="#2f5bea" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="Recent Project Activities" variant='borderless' className="reports-panel-card">
            {recentActivities.length ? (
              <Timeline items={recentActivities.map((a) => ({ children: `${a.who} — ${a.what} (${a.when})` }))} />
            ) : (
              <Empty description="No recent activity" />
            )}
          </Card>
        </Col>
      </Row>

      <Drawer open={Boolean(detailProject)} title={detailProject?.name} width={520} onClose={() => setDetailProject(null)}>
        {detailProject && (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="Client">{detailProject.clientName}</Descriptions.Item>
            <Descriptions.Item label="Manager">{detailProject.manager}</Descriptions.Item>
            <Descriptions.Item label="Start Date">{detailProject.startDate}</Descriptions.Item>
            <Descriptions.Item label="Deadline">{detailProject.endDate}</Descriptions.Item>
            <Descriptions.Item label="Progress">{getProjectProgress(detailProject.id)}%</Descriptions.Item>
            <Descriptions.Item label="Description">{detailProject.description}</Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
};

export default ProjectDashboardPage;
