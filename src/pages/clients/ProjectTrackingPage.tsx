import React, { useEffect, useMemo, useState } from 'react';
import { Card, Table, Tag, Typography, Progress, Row, Col, Tabs, Button, Modal, Form, Input, DatePicker, Select, message } from 'antd';
import { Plus } from 'lucide-react';
import dayjs from 'dayjs';
import { THEME } from './clientStore';
import { projectService, type BackendProject } from '../../services/projectService';
import { milestoneService, type BackendMilestone } from '../../services/milestoneService';
import { taskService, type BackendTask } from '../../services/taskService';

const { Title, Text } = Typography;

export const ProjectTrackingPage: React.FC = () => {
  const [projects, setProjects] = useState<BackendProject[]>([]);
  const [milestones, setMilestones] = useState<BackendMilestone[]>([]);
  const [tasks, setTasks] = useState<BackendTask[]>([]);
  const [projectMembers, setProjectMembers] = useState<Array<{ id: string; name: string }>>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msModal, setMsModal] = useState(false);
  const [taskModal, setTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<BackendTask | null>(null);
  const [form] = Form.useForm();
  const [taskForm] = Form.useForm();
  const selectedProjectId = Form.useWatch('projectId', taskForm);

  const loadData = async () => {
    setLoading(true);
    try {
      const [projRes, msRes, taskRes] = await Promise.all([
        projectService.getAll({ limit: 100 }),
        milestoneService.getAll(),
        taskService.getAll(),
      ]);
      setProjects(projRes.items || []);
      setMilestones(msRes);
      setTasks(taskRes);
    } catch {
      message.error('Failed to load project tracking data');
    } finally {
      setLoading(false);
    }
  };

  const loadProjectMembers = async (projectId?: string) => {
    if (!projectId) {
      setProjectMembers([]);
      return;
    }
    setMembersLoading(true);
    try {
      const members = await projectService.getMembers(projectId);
      setProjectMembers(members);
    } catch {
      setProjectMembers([]);
      message.error('Failed to load project team members');
    } finally {
      setMembersLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <Title level={3} style={{ margin: 0, color: THEME.navy }}>Project Tracking</Title>
          <Text type="secondary">Monitor project progress, milestones, and task completion</Text>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button
            icon={<Plus size={16} />}
            onClick={() => {
              setEditingTask(null);
              setProjectMembers([]);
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

      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={12} md={6}><Card style={{ borderRadius: 12 }}><Text type="secondary">Ongoing Projects</Text><Title level={3} style={{ margin: 0, color: THEME.blue }}>{ongoing}</Title></Card></Col>
        <Col xs={12} md={6}><Card style={{ borderRadius: 12 }}><Text type="secondary">On Schedule</Text><Title level={3} style={{ margin: 0, color: '#16A34A' }}>{onSchedule}</Title></Card></Col>
        <Col xs={12} md={6}><Card style={{ borderRadius: 12 }}><Text type="secondary">Delayed Projects</Text><Title level={3} style={{ margin: 0, color: '#DC2626' }}>{delayed}</Title></Card></Col>
        <Col xs={12} md={6}><Card style={{ borderRadius: 12 }}><Text type="secondary">Completed Projects</Text><Title level={3} style={{ margin: 0, color: THEME.navy }}>{completed}</Title></Card></Col>
      </Row>

      <Card style={{ borderRadius: 14, border: `1px solid ${THEME.border}` }}>
        <Tabs
          items={[
            {
              key: 'progress',
              label: 'Project Progress',
              children: (
                <Table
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
                    { title: 'Status', dataIndex: 'status', render: (s: string) => <Tag color="blue">{s}</Tag> },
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
                      render: (s: string, r) => (
                        <Select
                          size="small"
                          value={s}
                          style={{ width: 130 }}
                          onChange={async (val) => {
                            try {
                              await taskService.update(r.id, { status: val });
                              message.success('Task status updated');
                              await loadData();
                            } catch {
                              message.error('Failed to update task status');
                            }
                          }}
                          options={['To Do', 'In Progress', 'Review', 'Done'].map((st) => ({ value: st, label: st }))}
                        />
                      ),
                    },
                    {
                      title: 'Action',
                      render: (_: unknown, r) => (
                        <Button
                          size="small"
                          onClick={() => {
                            setEditingTask(r);
                            void loadProjectMembers(r.projectId);
                            taskForm.setFieldsValue({
                              projectId: r.projectId,
                              milestoneId: r.milestoneId || undefined,
                              assignedEmployeeId: r.assignedEmployeeId || undefined,
                              title: r.title,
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
            priority?: string;
            status?: string;
            dueDate?: dayjs.Dayjs;
          }) => {
            setSaving(true);
            try {
              if (editingTask) {
                await taskService.update(editingTask.id, {
                  milestoneId: vals.milestoneId,
                  assignedEmployeeId: vals.assignedEmployeeId,
                  title: vals.title,
                  priority: vals.priority,
                  status: vals.status,
                  dueDate: vals.dueDate ? vals.dueDate.format('YYYY-MM-DD') : undefined,
                });
                message.success('Task updated');
              } else {
                await taskService.create({
                  projectId: vals.projectId,
                  milestoneId: vals.milestoneId,
                  assignedEmployeeId: vals.assignedEmployeeId,
                  title: vals.title,
                  priority: vals.priority || 'Medium',
                  status: vals.status || 'To Do',
                  dueDate: vals.dueDate ? vals.dueDate.format('YYYY-MM-DD') : undefined,
                });
                message.success('Task added');
              }
              setTaskModal(false);
              await loadData();
            } catch (err: unknown) {
              const typedErr = err as { response?: { data?: { message?: string | string[] } }; message?: string };
              const msg = typedErr?.response?.data?.message || typedErr?.message || 'Failed to save task';
              message.error(Array.isArray(msg) ? msg.join(', ') : msg);
            } finally {
              setSaving(false);
            }
          }}
        >
          <Form.Item name="projectId" label="Project" rules={[{ required: true }]}>
            <Select
              disabled={!!editingTask}
              placeholder="Select project"
              onChange={(projectId: string) => {
                taskForm.setFieldValue('assignedEmployeeId', undefined);
                void loadProjectMembers(projectId);
              }}
              options={projects.map((p) => ({ value: p.id, label: `${p.code || ''} ${p.name}`.trim() }))}
            />
          </Form.Item>
          <Form.Item name="milestoneId" label="Milestone">
            <Select
              allowClear
              options={milestones.map((m) => ({ value: m.id, label: m.name }))}
            />
          </Form.Item>
          <Form.Item name="title" label="Task Title" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="assignedEmployeeId" label="Assigned Employee">
            <Select
              allowClear
              showSearch
              disabled={!selectedProjectId}
              loading={membersLoading}
              placeholder={selectedProjectId ? 'Select team member' : 'Select a project first'}
              notFoundContent={membersLoading ? 'Loading...' : 'No team members in this project'}
              optionFilterProp="label"
              options={projectMembers.map((e) => ({ value: e.id, label: e.name }))}
            />
          </Form.Item>
          <Form.Item name="dueDate" label="Due Date">
            <DatePicker style={{ width: '100%' }} format="DD-MM-YYYY" />
          </Form.Item>
          <Form.Item name="status" label="Status" initialValue="To Do">
            <Select options={['To Do', 'In Progress', 'Review', 'Done'].map((s) => ({ value: s, label: s }))} />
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
