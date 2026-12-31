import React, { useEffect, useMemo, useState } from 'react';
import { App, Card, Table, Button, Input, Select, Modal, Drawer, Form, DatePicker, Tag, Progress, Space, Typography, Alert, Row, Col, Popconfirm, Tooltip } from 'antd';
import { Plus, Search, Eye, Edit, Trash2, Target, Activity, CheckCircle2, AlertTriangle } from 'lucide-react';
import dayjs from 'dayjs';
import { colors } from '../../theme/colors';
import { milestoneService, type BackendMilestone } from '../../services/milestoneService';
import { projectService, type BackendProject } from '../../services/projectService';
import { SoftKpiCards } from '../../components/SoftKpiCards';

const { Title, Text } = Typography;

export type MilestoneStatus = 'Not Started' | 'In Progress' | 'Completed';

const statusColor: Record<string, string> = {
  'Not Started': 'default',
  'In Progress': 'blue',
  Completed: 'green',
};

export const ProjectMilestonesPage: React.FC = () => {
  const { message } = App.useApp();
  const [milestones, setMilestones] = useState<BackendMilestone[]>([]);
  const [projects, setProjects] = useState<BackendProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [viewing, setViewing] = useState<BackendMilestone | null>(null);
  const [editing, setEditing] = useState<BackendMilestone | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form] = Form.useForm();

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [msRes, projRes] = await Promise.all([
        milestoneService.getAll(),
        projectService.getAll({ limit: 100 }),
      ]);
      setMilestones(msRes);
      setProjects(projRes.items || []);
    } catch {
      setError('Failed to load milestones');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return milestones.filter((m) => {
      const matchesSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        (m.project?.name || '').toLowerCase().includes(q) ||
        (m.description || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || m.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [milestones, search, statusFilter]);

  const totalCount = milestones.length;
  const inProgressCount = milestones.filter((m) => m.status === 'In Progress').length;
  const completedCount = milestones.filter((m) => m.status === 'Completed').length;
  const overdueCount = milestones.filter(
    (m) => m.status !== 'Completed' && dayjs(m.dueDate).isBefore(dayjs(), 'day'),
  ).length;

  const getProgress = (m: BackendMilestone) => {
    const list = m.tasks || [];
    if (!list.length) return 0;
    const done = list.filter((t) => t.status === 'Done').length;
    return Math.round((done / list.length) * 100);
  };

  const handleDelete = async (id: string) => {
    try {
      await milestoneService.remove(id);
      message.success('Milestone deleted');
      await loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
        (err as { message?: string })?.message ||
        'Failed to delete milestone';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    }
  };

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ status: 'Not Started' });
    setModalOpen(true);
  };

  const openEdit = (record: BackendMilestone) => {
    setEditing(record);
    form.setFieldsValue({
      projectId: record.projectId,
      name: record.name,
      description: record.description || '',
      dueDate: record.dueDate ? dayjs(record.dueDate) : undefined,
      status: record.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (values: {
    projectId: string;
    name: string;
    description?: string;
    dueDate: dayjs.Dayjs;
    status?: string;
  }) => {
    setSaving(true);
    try {
      if (editing) {
        await milestoneService.update(editing.id, {
          name: values.name,
          description: values.description,
          dueDate: values.dueDate.format('YYYY-MM-DD'),
          status: values.status,
        });
        message.success('Milestone updated');
      } else {
        await milestoneService.create({
          projectId: values.projectId,
          name: values.name,
          description: values.description,
          dueDate: values.dueDate.format('YYYY-MM-DD'),
          status: values.status || 'Not Started',
        });
        message.success('Milestone created');
      }
      setModalOpen(false);
      await loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
        'Failed to save milestone';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0, color: colors.navy }}>Project Milestones</Title>
          <Text type="secondary">Track project milestones, due dates, and completion progress</Text>
        </div>
        <Button type="primary" icon={<Plus size={16} />} onClick={openCreate}>
          Add Milestone
        </Button>
      </div>

      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}

      <SoftKpiCards
        loading={loading}
        items={[
          { key: 'total', title: 'Total Milestones', value: totalCount, subtitle: 'All project milestones', icon: Target },
          { key: 'inProgress', title: 'In Progress', value: inProgressCount, subtitle: 'Active milestones', icon: Activity },
          { key: 'completed', title: 'Completed', value: completedCount, subtitle: 'Finished milestones', icon: CheckCircle2 },
          { key: 'overdue', title: 'Overdue', value: overdueCount, subtitle: 'Past due date', icon: AlertTriangle },
        ]}
      />

      <Card style={{ borderRadius: 14 }}>
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} sm={12} md={8}>
            <Input
              prefix={<Search size={15} />}
              placeholder="Search milestone or project..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              allowClear
            />
          </Col>
          <Col xs={12} sm={8} md={5}>
            <Select style={{ width: '100%' }} value={statusFilter} onChange={setStatusFilter}>
              <Select.Option value="ALL">All Status</Select.Option>
              <Select.Option value="Not Started">Not Started</Select.Option>
              <Select.Option value="In Progress">In Progress</Select.Option>
              <Select.Option value="Completed">Completed</Select.Option>
            </Select>
          </Col>
        </Row>

        <Table
          className="deep-purple-table"
          loading={loading}
          dataSource={filtered}
          rowKey="id"
          pagination={{ pageSize: 10 }}
          locale={{ emptyText: 'No milestones found' }}
          columns={[
            { title: 'Milestone', dataIndex: 'name', render: (v: string) => <Text strong>{v}</Text> },
            { title: 'Project', render: (_: unknown, r) => r.project?.name || '—' },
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
              title: 'Progress',
              render: (_: unknown, r) => <Progress percent={getProgress(r)} size="small" />,
            },
            {
              title: 'Status',
              dataIndex: 'status',
              render: (s: string) => <Tag color={statusColor[s] || 'default'}>{s}</Tag>,
            },
            {
              title: 'Actions',
              render: (_: unknown, r) => (
                <Space>
                  <Button size="small" icon={<Eye size={14} />} onClick={() => setViewing(r)} />
                  <Button size="small" icon={<Edit size={14} />} onClick={() => openEdit(r)} />
                  {(r.tasks?.length || 0) > 0 ? (
                    <Tooltip title="Cannot delete milestone with existing tasks">
                      <Button size="small" danger icon={<Trash2 size={14} />} disabled />
                    </Tooltip>
                  ) : (
                    <Popconfirm title="Delete this milestone?" onConfirm={() => handleDelete(r.id)}>
                      <Button size="small" danger icon={<Trash2 size={14} />} />
                    </Popconfirm>
                  )}
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Drawer
        title={editing ? 'Edit Milestone' : 'Add Milestone'}
        open={modalOpen}
        placement="right"
        size="large"
        styles={{ wrapper: { width: 'min(520px, 100vw)', maxWidth: '100vw' } }}
        onClose={() => setModalOpen(false)}
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="primary" loading={saving} onClick={() => form.submit()}>Save</Button>
          </div>
        }
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="projectId" label="Project" rules={[{ required: true }]}>
            <Select
              disabled={!!editing}
              options={projects.map((p) => ({ value: p.id, label: `${p.code || ''} ${p.name}`.trim() }))}
            />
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
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Drawer>

      <Modal
        title={viewing ? `Milestone – ${viewing.name}` : 'Milestone Details'}
        open={!!viewing}
        onCancel={() => setViewing(null)}
        footer={null}
      >
        {viewing && (
          <Space orientation="vertical" style={{ width: '100%' }}>
            <Text><strong>Project:</strong> {viewing.project?.name || '—'}</Text>
            <Text><strong>Due Date:</strong> {dayjs(viewing.dueDate).format('DD-MM-YYYY')}</Text>
            <Text><strong>Status:</strong> {viewing.status}</Text>
            <Text><strong>Description:</strong> {viewing.description || '—'}</Text>
          </Space>
        )}
      </Modal>
    </div>
  );
};

export default ProjectMilestonesPage;
