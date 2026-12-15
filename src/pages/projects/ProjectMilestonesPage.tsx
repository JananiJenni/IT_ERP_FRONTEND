import React, { useState } from 'react';
import { safeStorage } from '../../utils/safeStorage';
import { Card, Table, Button, Input, Select, Modal, Form, DatePicker, InputNumber, Tag, Progress, Space, Typography, Alert, Row, Col } from 'antd';
import { Plus, Search, Eye, Edit } from 'lucide-react';
import dayjs from 'dayjs';
import { colors } from '../../theme/colors';

const { Title, Text } = Typography;

export type MilestoneStatus = 'Not Started' | 'In Progress' | 'Completed' | 'Delayed';

export interface ProjectMilestoneRecord {
  id: string;
  milestoneName: string;
  projectName: string;
  description: string;
  startDate: string;
  dueDate: string;
  completionStatus: MilestoneStatus;
  progress: number;
}

const statusColor: Record<MilestoneStatus, string> = {
  'Not Started': 'default',
  'In Progress': 'blue',
  Completed: 'green',
  Delayed: 'red',
};

const INITIAL_MILESTONES: ProjectMilestoneRecord[] = [
  {
    id: 'MS-101',
    milestoneName: 'API Security & OAuth2 Gateway',
    projectName: 'Core Banking API Gateway',
    description: 'Token rotation, rate limiting, and RBAC middleware.',
    startDate: '2026-12-01',
    dueDate: '2026-12-20',
    completionStatus: 'In Progress',
    progress: 65,
  },
  {
    id: 'MS-102',
    milestoneName: 'Real-Time Telemetry Dashboard',
    projectName: 'Patient Telemetry Portal',
    description: 'Live vitals stream and alert thresholds.',
    startDate: '2026-12-03',
    dueDate: '2026-12-28',
    completionStatus: 'In Progress',
    progress: 40,
  },
  {
    id: 'MS-103',
    milestoneName: 'Database Schema & Migration',
    projectName: 'Cloud ERP Migration',
    description: 'PostgreSQL schema cutover and verification.',
    startDate: '2026-11-15',
    dueDate: '2026-12-05',
    completionStatus: 'Completed',
    progress: 100,
  },
  {
    id: 'MS-104',
    milestoneName: 'UAT & Production Cutover',
    projectName: 'Core Banking API Gateway',
    description: 'End-to-end load testing and production release.',
    startDate: '2026-12-21',
    dueDate: '2027-01-05',
    completionStatus: 'Not Started',
    progress: 0,
  },
];

export const ProjectMilestonesPage: React.FC = () => {
  const [milestones, setMilestones] = useState<ProjectMilestoneRecord[]>(INITIAL_MILESTONES);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectMilestoneRecord | null>(null);
  const [viewing, setViewing] = useState<ProjectMilestoneRecord | null>(null);
  const [form] = Form.useForm();

  const filtered = milestones.filter((m) => {
    const matchesSearch =
      m.milestoneName.toLowerCase().includes(searchText.toLowerCase()) ||
      m.projectName.toLowerCase().includes(searchText.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || m.completionStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ completionStatus: 'Not Started', progress: 0 });
    setModalOpen(true);
  };

  const openEdit = (record: ProjectMilestoneRecord) => {
    setEditing(record);
    form.setFieldsValue({
      ...record,
      startDate: record.startDate ? dayjs(record.startDate) : undefined,
      dueDate: record.dueDate ? dayjs(record.dueDate) : undefined,
    });
    setModalOpen(true);
  };

  const handleSave = (values: any) => {
    const formatted: ProjectMilestoneRecord = {
      ...values,
      id: editing ? editing.id : `MS-${String(milestones.length + 1).padStart(4, '0')}`,
      startDate: values.startDate ? values.startDate.format('YYYY-MM-DD') : '',
      dueDate: values.dueDate ? values.dueDate.format('YYYY-MM-DD') : '',
    };
    if (editing) {
      setMilestones((prev) => prev.map((m) => (m.id === editing.id ? formatted : m)));
    } else {
      setMilestones((prev) => [...prev, formatted]);
    }
    setModalOpen(false);
  };

  return (
    <div style={{ padding: 24, background: colors.canvasBg, minHeight: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0, color: colors.primaryText }}>Project Milestones</Title>
          <Text style={{ color: colors.secondaryText }}>Track internal project milestones, timelines, and upcoming deadlines</Text>
        </div>
        <Button type="primary" icon={<Plus size={16} />} onClick={openCreate}>
          Add Milestone
        </Button>
      </div>

      <Card style={{ borderRadius: colors.borderRadiusCard, border: `1px solid ${colors.cardBorder}` }}>
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} sm={12} md={8}>
            <Input
              prefix={<Search size={15} color={colors.secondaryText} />}
              placeholder="Search milestone or project..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
            />
          </Col>
          <Col xs={12} sm={8} md={5}>
            <Select style={{ width: '100%' }} value={statusFilter} onChange={setStatusFilter}>
              <Select.Option value="ALL">All Status</Select.Option>
              <Select.Option value="Not Started">Not Started</Select.Option>
              <Select.Option value="In Progress">In Progress</Select.Option>
              <Select.Option value="Completed">Completed</Select.Option>
              <Select.Option value="Delayed">Delayed</Select.Option>
            </Select>
          </Col>
        </Row>

        <Table
          dataSource={filtered}
          rowKey="id"
          pagination={{ pageSize: 10 }}
          columns={[
            { title: 'Milestone Name', dataIndex: 'milestoneName', key: 'milestoneName' },
            { title: 'Project Name', dataIndex: 'projectName', key: 'projectName' },
            { title: 'Start Date', dataIndex: 'startDate', key: 'startDate' },
            { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate' },
            {
              title: 'Progress',
              dataIndex: 'progress',
              key: 'progress',
              render: (val: number) => <Progress percent={val || 0} strokeColor={colors.primary} size="small" />,
            },
            {
              title: 'Completion Status',
              dataIndex: 'completionStatus',
              key: 'completionStatus',
              render: (s: MilestoneStatus) => <Tag color={statusColor[s]}>{s}</Tag>,
            },
            {
              title: 'Actions',
              key: 'actions',
              render: (_, record) => (
                <Space>
                  <Button type="text" size="small" icon={<Eye size={15} />} onClick={() => setViewing(record)} />
                  <Button type="text" size="small" icon={<Edit size={15} />} onClick={() => openEdit(record)} />
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={editing ? 'Edit Milestone' : 'Add Project Milestone'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        okText={editing ? 'Update' : 'Save'}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="milestoneName" label="Milestone Name" rules={[{ required: true, message: 'Enter milestone name' }]}>
            <Input placeholder="e.g. Phase 1 API Integration" />
          </Form.Item>
          <Form.Item name="projectName" label="Project Name" rules={[{ required: true, message: 'Enter project name' }]}>
            <Input placeholder="e.g. Cloud ERP Migration" />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={2} placeholder="Milestone deliverables" />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="startDate" label="Start Date" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="dueDate" label="Due Date" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="completionStatus" label="Completion Status">
                <Select
                  options={[
                    { value: 'Not Started', label: 'Not Started' },
                    { value: 'In Progress', label: 'In Progress' },
                    { value: 'Completed', label: 'Completed' },
                    { value: 'Delayed', label: 'Delayed' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="progress" label="Progress (%)">
                <InputNumber min={0} max={100} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <Modal
        title="Milestone Details"
        open={!!viewing}
        onCancel={() => setViewing(null)}
        footer={<Button type="primary" onClick={() => setViewing(null)}>Close</Button>}
        width={540}
      >
        {viewing && (
          <div style={{ paddingTop: 6 }}>
            <div
              style={{
                background: 'linear-gradient(135deg, #0F295C 0%, #1D4ED8 100%)',
                color: '#FFFFFF',
                borderRadius: 14,
                padding: '16px 18px',
                marginBottom: 14,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <Tag color="cyan" style={{ margin: 0, fontWeight: 700 }}>{viewing.id}</Tag>
                <Tag color={statusColor[viewing.completionStatus]} style={{ margin: 0, fontWeight: 700 }}>
                  {viewing.completionStatus}
                </Tag>
              </div>
              <div style={{ fontSize: 16, fontWeight: 800 }}>{viewing.milestoneName}</div>
              <div style={{ fontSize: 12.5, opacity: 0.85, marginTop: 2 }}>{viewing.projectName}</div>
            </div>

            <Row gutter={12} style={{ marginBottom: 14 }}>
              <Col span={12}>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '10px 12px' }}>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Start Date</div>
                  <div style={{ fontWeight: 700, color: '#0F172A' }}>{viewing.startDate}</div>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '10px 12px' }}>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Due Date</div>
                  <div style={{ fontWeight: 700, color: '#0F172A' }}>{viewing.dueDate}</div>
                </div>
              </Col>
            </Row>

            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '10px 12px', marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                <span style={{ color: '#64748B', fontWeight: 600 }}>Completion Progress</span>
                <strong style={{ color: '#2563EB' }}>{viewing.progress}%</strong>
              </div>
              <Progress percent={viewing.progress} showInfo={false} strokeColor="#2563EB" />
            </div>

            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '10px 12px' }}>
              <div style={{ fontSize: 11, color: '#64748B', marginBottom: 4 }}>Description</div>
              <div style={{ fontSize: 13, color: '#0F172A' }}>{viewing.description || '—'}</div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ProjectMilestonesPage;
