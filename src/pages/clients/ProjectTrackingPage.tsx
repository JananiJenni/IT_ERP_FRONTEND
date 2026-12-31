import React, { useEffect, useMemo, useState } from 'react';
import { App, AutoComplete, Card, Table, Tag, Typography, Progress, Row, Col, Tabs, Button, Modal, Form, Input, DatePicker, Select, Popconfirm, Space } from 'antd';
import { Plus, ListChecks, Clock, Activity, CheckCircle2, FolderKanban, CalendarCheck2, AlertTriangle, Trophy } from 'lucide-react';
import dayjs from 'dayjs';
import { THEME } from './clientStore';
import { projectService, type BackendProject } from '../../services/projectService';
import { milestoneService, type BackendMilestone } from '../../services/milestoneService';
import { taskService, type BackendTask } from '../../services/taskService';
import { employeeService } from '../../services/employeeService';
import { SoftKpiCards } from '../../components/SoftKpiCards';

const { Title, Text } = Typography;

export const ProjectTrackingPage: React.FC = () => {
  const { message, modal } = App.useApp();
  const [projects, setProjects] = useState<BackendProject[]>([]);
  const [milestones, setMilestones] = useState<BackendMilestone[]>([]);
  const [tasks, setTasks] = useState<BackendTask[]>([]);
  const [employees, setEmployees] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [milestoneStats, setMilestoneStats] = useState<{ total: number; notStarted: number; inProgress: number; completed: number } | null>(null);
  const [milestoneStatsLoading, setMilestoneStatsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msModal, setMsModal] = useState(false);
  const [taskModal, setTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<BackendTask | null>(null);
  const [form] = Form.useForm();
  const [taskForm] = Form.useForm();

  const loadData = async () => {
    setLoading(true);
    setMilestoneStatsLoading(true);
    try {
      const [projRes, msRes, taskRes, msStatsRes] = await Promise.allSettled([
        projectService.getAll({ limit: 100 }),
        milestoneService.getAll(),
        taskService.getAll(),
        milestoneService.getStats(),
      ]);
      if (projRes.status === 'fulfilled') setProjects(projRes.value.items || []);
      if (msRes.status === 'fulfilled') setMilestones(msRes.value);
      if (msStatsRes.status === 'fulfilled') setMilestoneStats(msStatsRes.value);
      else setMilestoneStats(null);
      if (taskRes.status === 'fulfilled') {
        setTasks(taskRes.value);
      } else {
        const status = (taskRes.reason as { response?: { status?: number } })?.response?.status;
        if (status === 403) {
          message.warning("You don't have access to tasks");
        } else {
          message.error('Failed to load project tracking data');
        }
      }
      if (projRes.status === 'rejected' && msRes.status === 'rejected') {
        message.error('Failed to load project tracking data');
      }
    } finally {
      setLoading(false);
      setMilestoneStatsLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    void employeeService.getAll({ limit: 100, status: 'Active' }).then((res) => {
      setEmployees(
        (res.items || []).map((e: { id: string; firstName: string; lastName: string; employeeCode?: string | null }) => ({
          id: e.id,
          name: `${e.firstName} ${e.lastName}`.trim() || e.employeeCode || 'Employee',
        })),
      );
    }).catch(() => { });
  }, []);

  const progressRows = useMemo(() => {
    return projects.map((p) => {
      const pTasks = tasks.filter((t) => t.projectId === p.id);
      const doneTasks = pTasks.filter((t) => t.status === 'Done').length;
      const pct = pTasks.length > 0 ? Math.round((doneTasks / pTasks.length) * 100) : 0;
      return {
        ...p,
        overallProgress: pct,
        totalTasks: pTasks.length,
        doneTasks,
      };
    });
  }, [projects, tasks]);

  const ongoing = progressRows.filter((p) => p.status !== 'Completed').length;
  const completed = progressRows.filter((p) => p.status === 'Completed').length;
  const delayed = progressRows.filter(
    (p) => p.status !== 'Completed' && p.deadline && new Date(p.deadline) < new Date(),
  ).length;
  const onSchedule = Math.max(0, ongoing - delayed);

  const handleMarkProjectCompleted = async (projectId: string) => {
    try {
      await projectService.updateStatus(projectId, 'Completed');
      message.success('Project marked as Completed');
      await loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
        (err as { message?: string })?.message ||
        'Failed to mark project as Completed';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    }
  };

  const handleAddMilestone = async (values: {
    projectId: string;
    name: string;
    dueDate: dayjs.Dayjs;
    status?: string;
    description?: string;
  }) => {
    const proj = projects.find((p) => p.id === values.projectId);
    if (proj) {
      const due = values.dueDate.startOf('day');
      if (proj.startDate && due.isBefore(dayjs(proj.startDate).startOf('day'))) {
        message.error('Milestone due date cannot be before project start date');
        return;
      }
      if (proj.deadline && due.isAfter(dayjs(proj.deadline).startOf('day'))) {
        message.error('Milestone due date cannot be after project end date');
        return;
      }
    }

    setSaving(true);
    try {
      await milestoneService.create({
        projectId: values.projectId,
        name: values.name,
        dueDate: values.dueDate.format('YYYY-MM-DD'),
        status: values.status || 'Not Started',
        description: values.description,
      });
      setMsModal(false);
      form.resetFields();
      message.success('Milestone added');
      await loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
        'Failed to add milestone';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ padding: 24, background: THEME.bg, minHeight: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <Title level={3} style={{ margin: 0, color: THEME.navy }}>Project Tracking</Title>
          <Text type="secondary">Monitor project progress, milestones, and task completion</Text>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Button
            icon={<Plus size={16} />}
            onClick={() => {
              setEditingTask(null);
              taskForm.resetFields();
              taskForm.setFieldsValue({ status: 'To Do', priority: 'Medium' });
              setTaskModal(true);
            }}
          >
            Add Task
          </Button>
          <Button type="primary" icon={<Plus size={16} />} onClick={() => setMsModal(true)}>
            Add Milestone
          </Button>
        </div>
      </div>

      <SoftKpiCards
        loading={loading}
        items={[
          { key: 'ongoing', title: 'Ongoing Projects', value: ongoing, subtitle: 'Currently active', icon: FolderKanban, colorIndex: 0 },
          { key: 'onSchedule', title: 'On Schedule', value: onSchedule, subtitle: 'Within deadline', icon: CalendarCheck2, colorIndex: 1 },
          { key: 'delayed', title: 'Delayed Projects', value: delayed, subtitle: 'Past target deadline', icon: AlertTriangle, colorIndex: 3 },
          { key: 'completedProjects', title: 'Completed Projects', value: completed, subtitle: 'Delivered projects', icon: Trophy, colorIndex: 2 },
        ]}
      />

      <SoftKpiCards
        loading={milestoneStatsLoading}
        items={[
          { key: 'total', title: 'Total Milestones', value: milestoneStats ? milestoneStats.total : '-', subtitle: 'All project milestones', icon: ListChecks },
          { key: 'notStarted', title: 'Not Started', value: milestoneStats ? milestoneStats.notStarted : '-', subtitle: 'Awaiting kickoff', icon: Clock },
          { key: 'inProgress', title: 'In Progress', value: milestoneStats ? milestoneStats.inProgress : '-', subtitle: 'Active milestones', icon: Activity },
          { key: 'completed', title: 'Completed', value: milestoneStats ? milestoneStats.completed : '-', subtitle: 'Finished milestones', icon: CheckCircle2 },
        ]}
      />

      <Card style={{ borderRadius: 14, border: `1px solid ${THEME.border}` }}>
        <Tabs
          items={[
            {
              key: 'progress',
              label: 'Project Progress',
              children: (
                <Table
                  className="deep-purple-table"
                  loading={loading}
                  dataSource={progressRows}
                  rowKey="id"
                  pagination={{ pageSize: 8 }}
                  columns={[
                    { title: 'Project ID', dataIndex: 'code', render: (c: string | null, r) => c || r.id.slice(0, 8) },
                    { title: 'Project Name', dataIndex: 'name', render: (v: string) => <Text strong>{v}</Text> },
                    { title: 'Client', render: (_: unknown, r) => r.client?.name || '—' },
                    { title: 'Manager', render: (_: unknown, r) => (r.manager ? `${r.manager.firstName} ${r.manager.lastName}`.trim() : '—') },
                    {
                      title: 'Overall Progress',
                      dataIndex: 'overallProgress',
                      render: (v: number) => <Progress percent={v} size="small" strokeColor={THEME.blue} />,
                    },
                    {
                      title: 'Status',
                      dataIndex: 'status',
                      render: (s: string, r: typeof progressRows[number]) => (
                        <Space size={6}>
                          <Tag color={s === 'Completed' ? 'green' : 'blue'}>{s}</Tag>
                          {r.overallProgress === 100 && s !== 'Completed' && s !== 'Archived' ? (
                            <Popconfirm
                              title="Mark this project as Completed?"
                              okText="Yes"
                              cancelText="No"
                              onConfirm={() => void handleMarkProjectCompleted(r.id)}
                            >
                              <Button size="small" type="link" style={{ padding: 0 }}>
                                Mark Completed
                              </Button>
                            </Popconfirm>
                          ) : null}
                        </Space>
                      ),
                    },
                    {
                      title: 'End Date',
                      dataIndex: 'deadline',
                      render: (d: string | null, r) => {
                        if (!d) return '—';
                        const isOverdue = r.status !== 'Completed' && dayjs(d).isBefore(dayjs(), 'day');
                        return (
                          <span>
                            {dayjs(d).format('DD-MM-YYYY')}{' '}
                            {isOverdue && <Tag color="red">Overdue</Tag>}
                          </span>
                        );
                      },
                    },
                  ]}
                />
              ),
            },
            {
              key: 'milestones',
              label: `Project Milestones (${milestones.length})`,
              children: (
                <Table
                  className="deep-purple-table"
                  loading={loading}
                  dataSource={milestones}
                  rowKey="id"
                  pagination={{ pageSize: 8 }}
                  columns={[
                    { title: 'Milestone', dataIndex: 'name', render: (v: string) => <Text strong>{v}</Text> },
                    { title: 'Project', render: (_: unknown, r) => r.project?.name || '—' },
                    {
                      title: 'Progress',
                      render: (_: unknown, r) => {
                        const list = r.tasks || [];
                        const done = list.filter((t) => t.status === 'Done').length;
                        const pct = list.length > 0 ? Math.round((done / list.length) * 100) : 0;
                        return <Progress percent={pct} size="small" strokeColor={THEME.blue} />;
                      },
                    },
                    {
                      title: 'Due Date',
                      dataIndex: 'dueDate',
                      render: (d: string, r) => {
                        const isOverdue = r.status !== 'Completed' && dayjs(d).isBefore(dayjs(), 'day');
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
                      render: (s: string) => (
                        <Tag color={s === 'Completed' ? 'green' : s === 'In Progress' ? 'blue' : 'default'}>
                          {s}
                        </Tag>
                      ),
                    },
                  ]}
                />
              ),
            },
            {
              key: 'tasks',
              label: `Tasks (${tasks.length})`,
              children: (
                <Table
                  className="deep-purple-table"
                  loading={loading}
                  dataSource={tasks}
                  rowKey="id"
                  pagination={{ pageSize: 8 }}
                  columns={[
                    { title: 'Task', dataIndex: 'title', render: (v: string) => <Text strong>{v}</Text> },
                    { title: 'Project', render: (_: unknown, r) => r.project?.name || '—' },
                    { title: 'Milestone', render: (_: unknown, r) => r.milestone?.name || '—' },
                    {
                      title: 'Assigned To',
                      render: (_: unknown, r) =>
                        r.assignedEmployee ? `${r.assignedEmployee.firstName} ${r.assignedEmployee.lastName}`.trim() : 'Unassigned',
                    },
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
                      render: (s: string) => (
                        <Tag color={s === 'Done' ? 'green' : s === 'In Progress' ? 'blue' : s === 'Review' ? 'orange' : 'default'}>
                          {s}
                        </Tag>
                      ),
                    },
                    {
                      title: 'Action',
                      render: (_: unknown, r) => (
                        <Button
                          size="small"
                          onClick={() => {
                            setEditingTask(r);
                            taskForm.setFieldsValue({
                              projectId: r.projectId,
                              milestoneId: r.milestoneId || undefined,
                              assignedEmployeeId: r.assignedEmployeeId || undefined,
                              title: r.title,
                              description: r.description || '',
                              priority: r.priority,
                              status: r.status,
                              dueDate: r.dueDate ? dayjs(r.dueDate) : undefined,
                            });
                            setTaskModal(true);
                          }}
                        >
                          Edit
                        </Button>
                      ),
                    },
                  ]}
                />
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={editingTask ? 'Edit Task' : 'Add Task'}
        open={taskModal}
        confirmLoading={saving}
        onCancel={() => setTaskModal(false)}
        onOk={() => taskForm.submit()}
      >
        <Form
          form={taskForm}
          layout="vertical"
          onFinish={async (vals: {
            projectId: string;
            milestoneId?: string;
            assignedEmployeeId?: string;
            title: string;
            description: string;
            priority?: string;
            status?: string;
            dueDate?: dayjs.Dayjs;
          }) => {
            setSaving(true);
            try {
              if (editingTask) {
                const saved = await taskService.update(editingTask.id, {
                  milestoneId: vals.milestoneId,
                  assignedEmployeeId: vals.assignedEmployeeId,
                  title: vals.title,
                  description: vals.description?.trim(),
                  priority: vals.priority,
                  status: vals.status,
                  dueDate: vals.dueDate ? vals.dueDate.format('YYYY-MM-DD') : undefined,
                });
                if (saved.emailWarning) {
                  message.warning(saved.emailWarning);
                } else {
                  message.success('Task updated');
                }
              } else {
                const saved = await taskService.create({
                  projectId: vals.projectId,
                  milestoneId: vals.milestoneId,
                  assignedEmployeeId: vals.assignedEmployeeId,
                  title: vals.title,
                  description: vals.description?.trim(),
                  priority: vals.priority || 'Medium',
                  status: vals.status || 'To Do',
                  dueDate: vals.dueDate ? vals.dueDate.format('YYYY-MM-DD') : undefined,
                });
                if (saved.emailWarning) {
                  message.warning(saved.emailWarning);
                } else {
                  message.success('Task added');
                }
              }
              setTaskModal(false);
              await loadData();
              if (editingTask && vals.status === 'Done') {
                const targetProj = projects.find((p) => p.id === editingTask.projectId);
                const projTasks = tasks
                  .filter((t) => t.projectId === editingTask.projectId)
                  .map((t) => (t.id === editingTask.id ? { ...t, status: 'Done' } : t));
                if (
                  targetProj &&
                  targetProj.status !== 'Completed' &&
                  targetProj.status !== 'Archived' &&
                  projTasks.length > 0 &&
                  projTasks.every((t) => t.status === 'Done')
                ) {
                  modal.confirm({
                    title: 'Mark this project as Completed?',
                    okText: 'Yes',
                    cancelText: 'No',
                    onOk: () => handleMarkProjectCompleted(editingTask.projectId),
                  });
                }
              }
            } catch (err: unknown) {
              const msg =
                (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
                'Failed to save task';
              message.error(Array.isArray(msg) ? msg.join(', ') : msg);
            } finally {
              setSaving(false);
            }
          }}
        >
          <Form.Item name="projectId" label="Project" rules={[{ required: true }]}>
            <Select
              disabled={!!editingTask}
              onChange={() => {
                taskForm.setFieldsValue({
                  milestoneId: undefined,
                  title: undefined,
                  assignedEmployeeId: undefined,
                });
              }}
              options={projects.map((p) => ({ value: p.id, label: `${p.code || ''} ${p.name}`.trim() }))}
            />
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(p, c) => p.projectId !== c.projectId}>
            {({ getFieldValue }) => {
              const pid = getFieldValue('projectId');
              const projectMilestones = pid
                ? milestones.filter((m) => m.projectId === pid)
                : [];
              return (
                <Form.Item name="milestoneId" label="Milestone">
                  <Select
                    allowClear
                    showSearch
                    optionFilterProp="label"
                    disabled={!pid}
                    placeholder={pid ? 'Select milestone' : 'Select project first'}
                    onChange={() => {
                      taskForm.setFieldsValue({ title: undefined });
                    }}
                    options={projectMilestones.map((m) => ({ value: m.id, label: m.name }))}
                  />
                </Form.Item>
              );
            }}
          </Form.Item>
          <Form.Item
            noStyle
            shouldUpdate={(p, c) => p.projectId !== c.projectId || p.milestoneId !== c.milestoneId}
          >
            {({ getFieldValue }) => {
              const pid = getFieldValue('projectId');
              const mid = getFieldValue('milestoneId');
              const milestoneTasks = mid
                ? tasks.filter((t) => (!pid || t.projectId === pid) && t.milestoneId === mid)
                : [];
              const taskOptions = Array.from(
                new Set(milestoneTasks.map((t) => t.title).filter(Boolean)),
              ).map((title) => ({ value: title, label: title }));
              return (
                <Form.Item name="title" label="Task Title" rules={[{ required: true }]}>
                  <AutoComplete
                    allowClear
                    options={taskOptions}
                    filterOption={(inputValue, option) =>
                      String(option?.value ?? '')
                        .toLowerCase()
                        .includes(inputValue.trim().toLowerCase())
                    }
                    placeholder={
                      mid && taskOptions.length > 0
                        ? 'Select existing task or type a new task'
                        : 'Enter task title'
                    }
                  />
                </Form.Item>
              );
            }}
          </Form.Item>
          <Form.Item
            name="description"
            label="Description"
            rules={[{ required: true, message: 'Please enter a task description' }]}
          >
            <Input.TextArea rows={2} placeholder="Enter task description" />
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(p, c) => p.projectId !== c.projectId}>
            {({ getFieldValue }) => {
              const pid = getFieldValue('projectId');
              const proj = projects.find((pr) => pr.id === pid) as (BackendProject & {
                projectMembers?: Array<{ employee: { id: string; firstName: string; lastName: string } }>;
              }) | undefined;
              const memberOptions = (proj?.projectMembers || []).map((m) => ({
                value: m.employee.id,
                label: `${m.employee.firstName} ${m.employee.lastName}`.trim(),
              }));
              return (
                <Form.Item name="assignedEmployeeId" label="Assigned Employee">
                  <Select
                    allowClear
                    showSearch
                    optionFilterProp="label"
                    placeholder={memberOptions.length ? 'Select project member' : 'No team members assigned to this project'}
                    options={memberOptions}
                  />
                </Form.Item>
              );
            }}
          </Form.Item>
          <Form.Item name="dueDate" label="Due Date">
            <DatePicker style={{ width: '100%' }} format="DD-MM-YYYY" />
          </Form.Item>
          <Form.Item name="status" label="Status" initialValue="To Do">
            <Select disabled={!!editingTask} options={['To Do', 'In Progress', 'Review', 'Done'].map((s) => ({ value: s, label: s }))} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Add Milestone"
        open={msModal}
        confirmLoading={saving}
        onCancel={() => setMsModal(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={handleAddMilestone}>
          <Form.Item name="projectId" label="Project" rules={[{ required: true }]}>
            <Select options={projects.map((p) => ({ value: p.id, label: `${p.code || ''} ${p.name}`.trim() }))} />
          </Form.Item>
          <Form.Item name="name" label="Milestone Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="dueDate" label="Due Date" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} format="DD-MM-YYYY" />
          </Form.Item>
          <Form.Item name="status" label="Status" initialValue="Not Started">
            <Select
              options={[
                { value: 'Not Started', label: 'Not Started' },
                { value: 'In Progress', label: 'In Progress' },
                { value: 'Completed', label: 'Completed' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ProjectTrackingPage;
