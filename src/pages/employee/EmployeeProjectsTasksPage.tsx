import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, Select, Table, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { taskService, type BackendTask } from '../../services/taskService';
import { useAppNotification } from '../../context/NotificationContext';

const { Title, Text } = Typography;

export const EmployeeProjectsTasksPage: React.FC = () => {
  const notify = useAppNotification();
  const [tasks, setTasks] = useState<BackendTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMyTasks = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await taskService.getMyTasks();
      setTasks(data);
    } catch (err: any) {
      setTasks([]);
      setError(err?.message || 'Failed to load your assigned tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMyTasks();
  }, []);

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>My Tasks</Title>
        <Text type="secondary">Tasks assigned to you across company projects</Text>
      </div>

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
            dataSource={tasks}
            rowKey="id"
            pagination={{ pageSize: 10 }}
            locale={{ emptyText: 'No tasks assigned to you yet' }}
            columns={[
            { title: 'Task Name', dataIndex: 'title', render: (v: string) => <Text strong>{v}</Text> },
            { title: 'Project', render: (_: unknown, r) => r.project?.name || '—' },
            { title: 'Description', dataIndex: 'description', render: (v: string | null) => v || '—' },
            {
              title: 'Due Date',
              dataIndex: 'dueDate',
              render: (d: string | null, r) => {
                if (!d) return '—';
                const isOverdue = r.status !== 'Done' && dayjs(d).isBefore(dayjs(), 'day');
                return (
                  <span>
                    {dayjs(d).format('DD-MM-YYYY')}{' '}
                    {isOverdue && <Tag color="red">Overdue</Tag>}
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
                  style={{ width: 135 }}
                  onChange={async (val) => {
                    try {
                      await taskService.updateMyTaskStatus(r.id, val);
                      notify.success('Task status updated');
                      await loadMyTasks();
                    } catch (err: any) {
                      notify.error(err?.message || 'Failed to update task status');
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
