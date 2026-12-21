import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Empty,
  Progress,
  Row,
  Select,
  Space,
  Spin,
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
import {
  projectDashboardService,
  type ProjectDashboardFilters,
} from '../../services/projectDashboardService';
import '../reports/ReportsAnalyticsPage.css';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const PIE_COLORS = ['#6366F1', '#3B82F6', '#F59E0B', '#10B981'];

export const ProjectDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [projectId, setProjectId] = useState<string | undefined>(undefined);
  const [teamId, setTeamId] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<string | undefined>(undefined);

  const [filterOptions, setFilterOptions] = useState<{
    projects: Array<{ id: string; code?: string | null; name: string; status: string }>;
    teams: Array<{ id: string; name: string }>;
    statuses: string[];
  }>({ projects: [], teams: [], statuses: [] });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    completed: 0,
    onHold: 0,
    upcoming: 0,
    overdue: 0,
  });
  const [taskOverview, setTaskOverview] = useState<{ total: number; byStatus: Record<string, number> }>({
    total: 0,
    byStatus: { 'To Do': 0, 'In Progress': 0, Review: 0, Done: 0 },
  });
  const [teamPerf, setTeamPerf] = useState<
    Array<{
      teamId: string;
      teamName: string;
      teamLeader: string;
      employees: number;
      assigned: number;
      completed: number;
      pending: number;
    }>
  >([]);
  const [timeline, setTimeline] = useState<
    Array<{ id: string; name: string; startDate?: string | null; endDate?: string | null; status: string; progress: number }>
  >([]);
  const [activities, setActivities] = useState<Array<{ id: string; who: string; what: string; when: string }>>([]);
  const [progressItems, setProgressItems] = useState<
    Array<{ id: string; code?: string | null; name: string; status: string; completedTasks: number; totalTasks: number; progress: number }>
  >([]);

  useEffect(() => {
    void projectDashboardService
      .getFilters()
      .then((res) => setFilterOptions(res))
      .catch(() => {});
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params: ProjectDashboardFilters = {
      ...(dateRange?.[0] && dateRange?.[1]
        ? {
            startDate: dateRange[0].format('YYYY-MM-DD'),
            endDate: dateRange[1].format('YYYY-MM-DD'),
          }
        : {}),
      ...(projectId ? { projectId } : {}),
      ...(teamId ? { teamId } : {}),
      ...(status ? { status } : {}),
    };

    try {
      const [sumRes, taskRes, teamRes, timeRes, actRes, progRes] = await Promise.all([
        projectDashboardService.getSummary(params),
        projectDashboardService.getTaskOverview(params),
        projectDashboardService.getTeamPerformance(params),
        projectDashboardService.getTimeline(params),
        projectDashboardService.getActivities(params),
        projectDashboardService.getProgress(params),
      ]);
      setSummary(sumRes);
      setTaskOverview(taskRes);
      setTeamPerf(teamRes.items || []);
      setTimeline(timeRes);
      setActivities(actRes);
      setProgressItems(progRes.items || []);
    } catch {
      setError('Failed to load project dashboard data');
    } finally {
      setLoading(false);
    }
  }, [dateRange, projectId, teamId, status]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleClearFilters = () => {
    setDateRange(null);
    setProjectId(undefined);
    setTeamId(undefined);
    setStatus(undefined);
  };

  const pieData = Object.entries(taskOverview.byStatus).map(([name, value]) => ({ name, value }));

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>Project Dashboard</Title>
          <Text type="secondary">Real-time overview of projects, tasks, teams, and timelines</Text>
        </div>
        <Button type="primary" onClick={() => navigate('/app/clients/tracking')}>
          Open Tasks
        </Button>
      </div>

      <Card style={{ marginBottom: 16, borderRadius: 12 }}>
        <Space wrap>
          <RangePicker value={dateRange} onChange={(val) => setDateRange(val)} format="DD-MM-YYYY" />
          <Select
            allowClear
            placeholder="All Projects"
            style={{ width: 200 }}
            value={projectId}
            onChange={setProjectId}
            options={filterOptions.projects.map((p) => ({ value: p.id, label: p.name }))}
          />
          <Select
            allowClear
            placeholder="All Teams"
            style={{ width: 180 }}
            value={teamId}
            onChange={setTeamId}
            options={filterOptions.teams.map((t) => ({ value: t.id, label: t.name }))}
          />
          <Select
            allowClear
            placeholder="All Statuses"
            style={{ width: 160 }}
            value={status}
            onChange={setStatus}
            options={filterOptions.statuses.map((s) => ({ value: s, label: s }))}
          />
          <Button onClick={handleClearFilters}>Clear Filters</Button>
        </Space>
      </Card>

      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}

      <Spin spinning={loading}>
        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={12} md={4}>
            <Card style={{ borderRadius: 12 }}>
              <Space><FolderKanban size={18} color="#6D28D9" /><Text type="secondary">Total</Text></Space>
              <Title level={3} style={{ margin: '4px 0 0' }}>{summary.total}</Title>
            </Card>
          </Col>
          <Col xs={12} md={4}>
            <Card style={{ borderRadius: 12 }}>
              <Space><Activity size={18} color="#2563EB" /><Text type="secondary">Active</Text></Space>
              <Title level={3} style={{ margin: '4px 0 0' }}>{summary.active}</Title>
            </Card>
          </Col>
          <Col xs={12} md={4}>
            <Card style={{ borderRadius: 12 }}>
              <Space><CheckCircle2 size={18} color="#16A34A" /><Text type="secondary">Completed</Text></Space>
              <Title level={3} style={{ margin: '4px 0 0' }}>{summary.completed}</Title>
            </Card>
          </Col>
          <Col xs={12} md={4}>
            <Card style={{ borderRadius: 12 }}>
              <Space><PauseCircle size={18} color="#D97706" /><Text type="secondary">On Hold</Text></Space>
              <Title level={3} style={{ margin: '4px 0 0' }}>{summary.onHold}</Title>
            </Card>
          </Col>
          <Col xs={12} md={4}>
            <Card style={{ borderRadius: 12 }}>
              <Space><Clock size={18} color="#7C3AED" /><Text type="secondary">Upcoming</Text></Space>
              <Title level={3} style={{ margin: '4px 0 0' }}>{summary.upcoming}</Title>
            </Card>
          </Col>
          <Col xs={12} md={4}>
            <Card style={{ borderRadius: 12 }}>
              <Space><AlertTriangle size={18} color="#DC2626" /><Text type="secondary">Overdue</Text></Space>
              <Title level={3} style={{ margin: '4px 0 0', color: '#DC2626' }}>{summary.overdue}</Title>
            </Card>
          </Col>
        </Row>

        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={24} lg={10}>
            <Card title={`Task Overview (${taskOverview.total})`} style={{ borderRadius: 12, height: 340 }}>
              {taskOverview.total === 0 ? (
                <Empty description="No tasks found" />
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                      {pieData.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </Card>
          </Col>
          <Col xs={24} lg={14}>
            <Card title="Project Timeline & Progress" style={{ borderRadius: 12, height: 340 }}>
              {timeline.length === 0 ? (
                <Empty description="No projects found" />
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={timeline}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis domain={[0, 100]} />
                    <RechartsTooltip />
                    <Bar dataKey="progress" fill="#6D28D9" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card>
          </Col>
        </Row>

        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={24} lg={14}>
            <Card title="Team Performance" style={{ borderRadius: 12 }}>
              <Table
                dataSource={teamPerf}
                rowKey="teamId"
                pagination={{ pageSize: 5 }}
                locale={{ emptyText: 'No teams found' }}
                columns={[
                  { title: 'Team', dataIndex: 'teamName' },
                  { title: 'Team Leader', dataIndex: 'teamLeader' },
                  { title: 'Employees', dataIndex: 'employees' },
                  { title: 'Assigned', dataIndex: 'assigned' },
                  { title: 'Completed', dataIndex: 'completed' },
                  { title: 'Pending', dataIndex: 'pending' },
                ]}
              />
            </Card>
          </Col>
          <Col xs={24} lg={10}>
            <Card title="Recent Activities" style={{ borderRadius: 12 }}>
              {activities.length === 0 ? (
                <Empty description="No recent activities" />
              ) : (
                <Timeline
                  items={activities.map((a) => ({
                    children: (
                      <div>
                        <Text strong>{a.who}: </Text>
                        <Text>{a.what}</Text>
                        <div>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {dayjs(a.when).format('DD-MM-YYYY HH:mm')}
                          </Text>
                        </div>
                      </div>
                    ),
                  }))}
                />
              )}
            </Card>
          </Col>
        </Row>

        <Card title="Project Progress" style={{ borderRadius: 12 }}>
          <Table
            dataSource={progressItems}
            rowKey="id"
            pagination={{ pageSize: 8 }}
            locale={{ emptyText: 'No projects found' }}
            columns={[
              { title: 'Project ID', dataIndex: 'code', render: (c: string | null, r) => c || r.id.slice(0, 8) },
              { title: 'Project Name', dataIndex: 'name', render: (v: string) => <Text strong>{v}</Text> },
              { title: 'Status', dataIndex: 'status', render: (s: string) => <Tag color="blue">{s}</Tag> },
              {
                title: 'Tasks',
                render: (_: unknown, r) => `${r.completedTasks} / ${r.totalTasks}`,
              },
              {
                title: 'Progress',
                dataIndex: 'progress',
                render: (v: number) => <Progress percent={v} size="small" strokeColor="#6D28D9" />,
              },
            ]}
          />
        </Card>
      </Spin>
    </div>
  );
};

export default ProjectDashboardPage;
