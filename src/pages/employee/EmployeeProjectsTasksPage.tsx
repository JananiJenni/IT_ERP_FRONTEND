import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Input,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FolderKanban,
  ListTodo,
  Search,
} from 'lucide-react';
import dayjs from 'dayjs';
import { taskService, type BackendTask } from '../../services/taskService';
import { useAppNotification } from '../../context/NotificationContext';

const { Title, Text } = Typography;

type StatusFilterKey = 'ALL' | 'To Do' | 'In Progress' | 'Review' | 'Done' | 'Overdue';

export const EmployeeProjectsTasksPage: React.FC = () => {
  const notify = useAppNotification();
  const [tasks, setTasks] = useState<BackendTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  const [searchText, setSearchText] = useState('');
  const [projectFilter, setProjectFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>('ALL');

  const loadMyTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await taskService.getMyTasks();
      setTasks(data);
    } catch (err: any) {
      setTasks([]);
      const msg = err?.response?.data?.message || err?.message || 'Failed to load your assigned tasks';
      setError(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMyTasks();
  }, [loadMyTasks]);

  const isTaskOverdue = (t: BackendTask): boolean =>
    Boolean(t.dueDate && t.status !== 'Done' && dayjs(t.dueDate).isBefore(dayjs(), 'day'));

  const stats = useMemo(() => {
    const total = tasks.length;
    const todo = tasks.filter((t) => t.status === 'To Do').length;
    const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
    const completed = tasks.filter((t) => t.status === 'Done').length;
    const overdue = tasks.filter(isTaskOverdue).length;
    return { total, todo, inProgress, completed, overdue };
  }, [tasks]);

  const projectOptions = useMemo(() => {
    const map = new Map<string, string>();
    tasks.forEach((t) => {
      if (t.project?.id) {
        map.set(t.project.id, t.project.code ? `${t.project.code} — ${t.project.name}` : t.project.name);
      }
    });
    return [
      { value: 'ALL', label: 'All Projects' },
      ...Array.from(map.entries()).map(([id, name]) => ({ value: id, label: name })),
    ];
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return tasks.filter((t) => {
      if (projectFilter !== 'ALL' && t.project?.id !== projectFilter) return false;
      if (statusFilter === 'Overdue') {
        if (!isTaskOverdue(t)) return false;
      } else if (statusFilter !== 'ALL' && t.status !== statusFilter) {
        return false;
      }
      if (q && !t.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tasks, projectFilter, statusFilter, searchText]);

  const statCards: Array<{
    key: StatusFilterKey;
    label: string;
    value: number;
    accent: string;
    icon: React.ReactNode;
  }> = [
    { key: 'ALL', label: 'Total Tasks', value: stats.total, accent: '#2f5bea', icon: <FolderKanban size={18} /> },
    { key: 'To Do', label: 'To Do', value: stats.todo, accent: '#475569', icon: <ListTodo size={18} /> },
    { key: 'In Progress', label: 'In Progress', value: stats.inProgress, accent: '#0891b2', icon: <Clock size={18} /> },
    { key: 'Done', label: 'Completed', value: stats.completed, accent: '#16a34a', icon: <CheckCircle2 size={18} /> },
    { key: 'Overdue', label: 'Overdue', value: stats.overdue, accent: '#dc2626', icon: <AlertTriangle size={18} /> },
  ];

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>My Tasks</Title>
        <Text type="secondary">Tasks assigned to you across company projects</Text>
      </div>

      {/* Stat Cards */}
      <Row gutter={[14, 14]} style={{ marginBottom: 16 }}>
        {statCards.map((card) => {
          const isActive = statusFilter === card.key;
          return (
            <Col xs={24} sm={12} md={8} flex="1 1 0" key={card.key} style={{ display: 'flex' }}>
              <Card
                variant="borderless"
                hoverable
                onClick={() =>
                  setStatusFilter((prev) =>
                    card.key === 'ALL' ? 'ALL' : prev === card.key ? 'ALL' : card.key,
                  )
                }
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 16,
                  cursor: 'pointer',
                  background: `linear-gradient(135deg, ${card.accent}12 0%, ${card.accent}24 100%)`,
                  border: isActive ? `2px solid ${card.accent}` : `1px solid ${card.accent}33`,
                  boxShadow: isActive
                    ? `0 6px 18px ${card.accent}28`
                    : '0 4px 14px rgba(15, 23, 42, 0.04)',
                }}
                styles={{ body: { padding: '16px 18px', height: '100%', display: 'flex', alignItems: 'center' } }}
              >
                <Space align="center" style={{ width: '100%', justifyContent: 'space-between' }}>
                  <div style={{ minWidth: 0 }}>
                    <Text style={{ fontSize: 12, fontWeight: 700, color: '#475569', whiteSpace: 'nowrap' }}>
                      {card.label}
                    </Text>
                    <Title level={4} style={{ margin: '4px 0 0', color: '#0F172A', fontWeight: 800 }}>
                      {card.value}
                    </Title>
                  </div>
                  <div
                    style={{
                      background: card.accent,
                      color: '#FFFFFF',
                      borderRadius: 12,
                      width: 40,
                      height: 40,
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: `0 4px 10px ${card.accent}40`,
                    }}
                  >
                    {card.icon}
                  </div>
                </Space>
              </Card>
            </Col>
          );
        })}
      </Row>

      {/* Filters */}
      <Card style={{ borderRadius: 14, marginBottom: 16 }} styles={{ body: { padding: '14px 18px' } }}>
        <Space wrap size="middle" style={{ width: '100%' }}>
          <Input
            allowClear
            prefix={<Search size={14} />}
            placeholder="Search by task name..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: 240 }}
          />
          <Select
            value={projectFilter}
            onChange={setProjectFilter}
            style={{ width: 220 }}
            options={projectOptions}
          />
          <Select<StatusFilterKey>
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 170 }}
            options={[
              { value: 'ALL', label: 'All Statuses' },
              { value: 'To Do', label: 'To Do' },
              { value: 'In Progress', label: 'In Progress' },
              { value: 'Review', label: 'Review' },
              { value: 'Done', label: 'Completed' },
              { value: 'Overdue', label: 'Overdue' },
            ]}
          />
        </Space>
      </Card>

      <Card style={{ borderRadius: 14 }}>
        {error ? (
          <Alert
            type="error"
            showIcon
            message="Unable to load your assigned tasks"
            description={error}
            action={
              <Button size="small" onClick={() => void loadMyTasks()}>
                Retry
              </Button>
            }
          />
        ) : (
          <Table
            loading={loading}
            dataSource={filteredTasks}
            rowKey="id"
            pagination={{ pageSize: 10 }}
            scroll={{ x: 'max-content' }}
            locale={{ emptyText: <Empty description="No tasks assigned to you yet" /> }}
            columns={[
              { title: 'Task Name', dataIndex: 'title', render: (v: string) => <Text strong>{v}</Text> },
              { title: 'Project', render: (_: unknown, r) => r.project?.name || '—' },
              { title: 'Description', dataIndex: 'description', render: (v: string | null) => v || '—' },
              {
                title: 'Priority',
                dataIndex: 'priority',
                render: (p: string) => (
                  <Tag color={p === 'Urgent' ? 'red' : p === 'High' ? 'orange' : p === 'Medium' ? 'blue' : 'default'}>
                    {p || 'Medium'}
                  </Tag>
                ),
              },
              {
                title: 'Assigned By',
                dataIndex: 'assignedByName',
                render: (v: string | null | undefined) => v || '—',
              },
              {
                title: 'Due Date',
                dataIndex: 'dueDate',
                render: (d: string | null, r) => {
                  if (!d) return '—';
                  const overdue = isTaskOverdue(r);
                  return (
                    <span>
                      {dayjs(d).format('DD-MM-YYYY')}{' '}
                      {overdue && <Tag color="red">Overdue</Tag>}
                    </span>
                  );
                },
              },
              {
                title: 'Status',
                dataIndex: 'status',
                render: (s: string, r) => (
                  <Select
                    size="small"
                    value={s}
                    disabled={updatingTaskId === r.id}
                    loading={updatingTaskId === r.id}
                    style={{ width: 135 }}
                    onChange={async (val) => {
                      setUpdatingTaskId(r.id);
                      try {
                        await taskService.updateMyTaskStatus(r.id, val);
                        notify.success('Task status updated');
                        await loadMyTasks();
                      } catch (err: any) {
                        const msg = err?.response?.data?.message || err?.message || 'Failed to update task status';
                        notify.error(Array.isArray(msg) ? msg.join(', ') : msg);
                      } finally {
                        setUpdatingTaskId(null);
                      }
                    }}
                    options={['To Do', 'In Progress', 'Review', 'Done'].map((st) => ({ value: st, label: st }))}
                  />
                ),
              },
            ]}
          />
        )}
      </Card>
    </div>
  );
};

export default EmployeeProjectsTasksPage;
