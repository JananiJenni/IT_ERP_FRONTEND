import React, { useEffect, useState } from 'react';
import { App as AntdApp, Card, Table, Tabs, Button, Input, Select, Form, DatePicker, InputNumber, Tag, Space, Typography, Row, Col, Drawer, Popconfirm } from 'antd';
import { Plus, Search, Eye, Edit, Trash2, FolderKanban, Activity, CheckCircle2, IndianRupee } from 'lucide-react';
import dayjs from 'dayjs';
import { clientStore, THEME, type ClientItem, type PaymentStatus, type ProjectItem, type ProjectStatus } from './clientStore';
import { projectService, type BackendProject } from '../../services/projectService';
import { employeeService } from '../../services/employeeService';
import { clientService } from '../../services/clientService';
import { useAuth } from '../../context/AuthContext';
import { SoftKpiCards } from '../../components/SoftKpiCards';

const { Title, Text } = Typography;

const projectStatusColor: Record<ProjectStatus, string> = {
  'Not Started': 'default',
  'In Progress': 'blue',
  'On Hold': 'orange',
  Completed: 'green',
  Cancelled: 'red',
  Archived: 'purple',
};

const paymentStatusColor: Record<PaymentStatus, string> = {
  Pending: 'gold',
  'Partially Paid': 'blue',
  Paid: 'green',
  Overdue: 'red',
};

export const ClientProjectsPage: React.FC = () => {
  const { message } = AntdApp.useApp();
  const { user } = useAuth();
  const isProjectManager =
    String(user?.role || '')
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '_') === 'PROJECT_MANAGER';
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [projectStats, setProjectStats] = useState<{ total: number; active: number; completed: number; totalValue: number } | null>(null);
  const [projectStatsLoading, setProjectStatsLoading] = useState(true);
  const [projectUuidMap, setProjectUuidMap] = useState<Record<string, string>>({});
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [managers, setManagers] = useState<Array<{ userId: string; name: string }>>([]);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sourceTab, setSourceTab] = useState<'all' | 'enquiry' | 'direct'>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('ALL');
  const [formDrawerOpen, setFormDrawerOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [viewingProject, setViewingProject] = useState<ProjectItem | null>(null);
  const [form] = Form.useForm();

  const mapBackendProject = (p: BackendProject): ProjectItem & { enquiryCode?: string; managerId?: string } => ({
    projectId: p.code || p.id,
    enquiryCode: (p as unknown as { sourceEnquiry?: { code?: string | null } | null }).sourceEnquiry?.code || '-',
    projectName: p.name,
    clientId: p.clientId || '',
    clientName: p.client?.name || '',
    description: p.description || '',
    projectValue: Number(p.projectValue ?? 0),
    startDate: p.startDate ? p.startDate.split('T')[0] : '',
    endDate: p.deadline ? p.deadline.split('T')[0] : '',
    projectManager: p.manager
      ? `${p.manager.firstName} ${p.manager.lastName}`.trim()
      : '',
    managerId: p.managerId || undefined,
    priority: (p.priority as ProjectItem['priority']) || 'Medium',
    projectStatus: (p.status as ProjectStatus) || 'Not Started',
    paymentStatus: 'Pending',
  });

  const loadProjects = async () => {
    setProjectStatsLoading(true);
    try {
      const [res, stats] = await Promise.all([
        projectService.getAll({ limit: 100 }),
        projectService.getStats().catch(() => null),
      ]);
      const map: Record<string, string> = {};
      const mapped = res.items.map((item) => {
        const key = item.code || item.id;
        map[key] = item.id;
        return mapBackendProject(item);
      });
      setProjectUuidMap(map);
      setProjects(mapped);
      setProjectStats(stats);
    } catch {
      // Keep empty state on API error
    } finally {
      setProjectStatsLoading(false);
    }
  };

  useEffect(() => {
    void loadProjects();
    const handleRefresh = () => {
      void loadProjects();
    };
    window.addEventListener('client-projects:refresh', handleRefresh);
    void clientService.getAll({ limit: 100, status: 'Active' }).then((res) => {
      setClients(
        res.items.map((c) => ({
          clientId: c.id,
          clientName: c.name,
          contactPerson: c.contactPerson || '',
          mobileNumber: c.phone || '',
          email: c.email || '',
          gstNumber: c.gstNumber || '',
          panNumber: c.panNumber || '',
          category: (c.category as ClientItem['category']) || 'Enterprise',
          billingAddress: c.address || '',
          city: c.city || '',
          state: c.state || '',
          country: c.country || 'India',
          pincode: c.pincode || '',
          relationshipManager: '',
          clientStatus: (c.status as ClientItem['clientStatus']) || 'Active',
          createdAt: '',
        })),
      );
    }).catch(() => {});
    void employeeService.getAll({ limit: 100, status: 'Active' }).then((res) => {
      const list = (res.items || [])
        .filter((e: { userId?: string | null }) => Boolean(e.userId))
        .map((e: { userId?: string | null; firstName: string; lastName: string; employeeCode?: string | null }) => ({
          userId: e.userId!,
          name: `${e.firstName} ${e.lastName}`.trim() || e.employeeCode || 'Employee',
        }));
      setManagers(list);
    }).catch(() => {});
    return () => {
      window.removeEventListener('client-projects:refresh', handleRefresh);
    };
  }, []);

  const persist = (next: ProjectItem[]) => {
    setProjects(next);
  };

  const filteredProjects = projects.filter((p) => {
    const matchesSearch =
      p.projectId.toLowerCase().includes(searchText.toLowerCase()) ||
      p.clientName.toLowerCase().includes(searchText.toLowerCase()) ||
      p.projectName.toLowerCase().includes(searchText.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || p.projectStatus === statusFilter;
    const matchesPayment = paymentFilter === 'ALL' || p.paymentStatus === paymentFilter;
    return matchesSearch && matchesStatus && matchesPayment;
  });

  const openCreateModal = () => {
    setEditingProject(null);
    form.resetFields();
    form.setFieldsValue({
      projectId: `PRJ-${String(projects.length + 1).padStart(4, '0')}`,
      managerId: isProjectManager && user?.id ? user.id : undefined,
      priority: 'Medium',
      projectStatus: 'Not Started',
      paymentStatus: 'Pending',
    });
    setFormDrawerOpen(true);
  };

  const openEditModal = (record: ProjectItem) => {
    setEditingProject(record);
    form.setFieldsValue({
      ...record,
      startDate: record.startDate ? dayjs(record.startDate) : undefined,
      endDate: record.endDate ? dayjs(record.endDate) : undefined,
    });
    setFormDrawerOpen(true);
  };

  const closeFormDrawer = () => {
    setFormDrawerOpen(false);
    setEditingProject(null);
    form.resetFields();
  };

  const buildPayload = (values: any) => ({
    name: values.projectName,
    clientId: values.clientId,
    managerId: values.managerId || undefined,
    description: values.description,
    projectValue: values.projectValue !== undefined ? Number(values.projectValue) : undefined,
    startDate: values.startDate ? values.startDate.format('YYYY-MM-DD') : undefined,
    deadline: values.endDate ? values.endDate.format('YYYY-MM-DD') : undefined,
    priority: values.priority || 'Medium',
    status: values.projectStatus || 'Active',
    paymentStatus: values.paymentStatus || 'Pending',
  });

  const handleSave = async (values: any) => {
    setSaving(true);
    try {
      if (editingProject) {
        const uuid = projectUuidMap[editingProject.projectId] || editingProject.projectId;
        await projectService.update(uuid, buildPayload(values));
        message.success('Project updated');
      } else {
        await projectService.create(buildPayload(values));
        message.success('Project registered');
      }
      closeFormDrawer();
      await loadProjects();
    } catch (err: any) {
      const msg =
        err?.response?.data?.message || err?.message || 'Failed to save project';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setSaving(false);
    }
  };

  const renderProjectFormFields = () => (
    <Row gutter={12}>
      <Col xs={24} sm={12}>
        <Form.Item name="projectId" label="Project ID" rules={[{ required: true }]}>
          <Input disabled />
        </Form.Item>
      </Col>
      <Col xs={24} sm={12}>
        <Form.Item name="clientId" label="Client Name" rules={[{ required: true, message: 'Select client' }]}>
          <Select
            showSearch
            placeholder="Select Client from Clients Master"
            options={clients.map((c) => ({ value: c.clientId, label: c.clientName }))}
          />
        </Form.Item>
      </Col>
      <Col xs={24} sm={12}>
        <Form.Item name="projectName" label="Project Name" rules={[{ required: true }]}>
          <Input autoComplete="off" />
        </Form.Item>
      </Col>
      <Col xs={24} sm={12}>
        <Form.Item
          name="projectValue"
          label="Project Value (₹)"
          rules={[
            { required: true },
            {
              validator: (_, val) =>
                val && val > 0 ? Promise.resolve() : Promise.reject(new Error('Project Value must be > 0')),
            },
          ]}
        >
          <InputNumber style={{ width: '100%' }} min={1} />
        </Form.Item>
      </Col>
      <Col xs={24} sm={12}>
        <Form.Item name="startDate" label="Start Date" rules={[{ required: true }]}>
          <DatePicker style={{ width: '100%' }} />
        </Form.Item>
      </Col>
      <Col xs={24} sm={12}>
        <Form.Item
          name="endDate"
          label="Expected End Date"
          dependencies={['startDate']}
          rules={[
            { required: true },
            ({ getFieldValue }) => ({
              validator(_, value) {
                const start = getFieldValue('startDate');
                if (!value || !start || !start.isAfter(value, 'day')) return Promise.resolve();
                return Promise.reject(new Error('End Date cannot be earlier than Start Date'));
              },
            }),
          ]}
        >
          <DatePicker style={{ width: '100%' }} />
        </Form.Item>
      </Col>
      <Col xs={24} sm={8}>
        <Form.Item
          name="managerId"
          label="Project Manager"
          rules={[{ required: true, message: 'Select Project Manager' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="Select manager"
            options={(() => {
              const opts = managers.map((m) => ({ value: m.userId, label: m.name }));
              if (
                isProjectManager &&
                user?.id &&
                !opts.some((o) => o.value === user.id)
              ) {
                const selfName =
                  user.name ||
                  user.email ||
                  'Project Manager';
                opts.unshift({ value: user.id, label: selfName });
              }
              return opts;
            })()}
          />
        </Form.Item>
      </Col>
      <Col xs={24} sm={8}>
        <Form.Item name="priority" label="Priority">
          <Select options={[{ value: 'Low', label: 'Low' }, { value: 'Medium', label: 'Medium' }, { value: 'High', label: 'High' }]} />
        </Form.Item>
      </Col>
      <Col xs={24} sm={8}>
        <Form.Item name="projectStatus" label="Project Status">
          <Select
            options={[
              { value: 'Not Started', label: 'Not Started' },
              { value: 'In Progress', label: 'In Progress' },
              { value: 'On Hold', label: 'On Hold' },
              { value: 'Completed', label: 'Completed' },
              { value: 'Cancelled', label: 'Cancelled' },
            ]}
          />
        </Form.Item>
      </Col>
      <Col xs={24} sm={12}>
        <Form.Item name="paymentStatus" label="Payment Status" rules={[{ required: true }]}>
          <Select
            options={[
              { value: 'Pending', label: 'Pending' },
              { value: 'Partially Paid', label: 'Partially Paid' },
              { value: 'Paid', label: 'Paid' },
              { value: 'Overdue', label: 'Overdue' },
            ]}
          />
        </Form.Item>
      </Col>
      <Col span={24}>
        <Form.Item name="description" label="Project Description">
          <Input.TextArea rows={2} />
        </Form.Item>
      </Col>
    </Row>
  );

  return (
    <div style={{ padding: 24, background: THEME.bg, minHeight: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0, color: THEME.navy }}>Client Projects</Title>
          <Text style={{ color: THEME.secondaryText }}>Register and manage client IT projects</Text>
        </div>
        <Button type="primary" icon={<Plus size={16} />} onClick={openCreateModal}>
          Register Project
        </Button>
      </div>

      <SoftKpiCards
        loading={projectStatsLoading}
        items={[
          { key: 'total', title: 'Total', value: projectStats ? projectStats.total : '-', subtitle: 'All client projects', icon: FolderKanban },
          { key: 'active', title: 'Active', value: projectStats ? projectStats.active : '-', subtitle: 'Ongoing projects', icon: Activity },
          { key: 'completed', title: 'Completed', value: projectStats ? projectStats.completed : '-', subtitle: 'Delivered projects', icon: CheckCircle2 },
          { key: 'totalValue', title: 'Total Project Value', value: projectStats ? `₹${Number(projectStats.totalValue).toLocaleString('en-IN')}` : '-', subtitle: 'Combined contract value', icon: IndianRupee },
        ]}
      />

      <Card style={{ borderRadius: 12, border: `1px solid ${THEME.border}` }}>
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} sm={10} md={8}>
            <Input
              prefix={<Search size={15} color={THEME.secondaryText} />}
              placeholder="Search Project ID, Client, Project..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
            />
          </Col>
          <Col xs={12} sm={7} md={5}>
            <Select style={{ width: '100%' }} value={statusFilter} onChange={setStatusFilter}>
              <Select.Option value="ALL">All Project Status</Select.Option>
              <Select.Option value="Not Started">Not Started</Select.Option>
              <Select.Option value="In Progress">In Progress</Select.Option>
              <Select.Option value="On Hold">On Hold</Select.Option>
              <Select.Option value="Completed">Completed</Select.Option>
              <Select.Option value="Cancelled">Cancelled</Select.Option>
              <Select.Option value="Archived">Archived</Select.Option>
            </Select>
          </Col>
          <Col xs={12} sm={7} md={5}>
            <Select style={{ width: '100%' }} value={paymentFilter} onChange={setPaymentFilter}>
              <Select.Option value="ALL">All Payment Status</Select.Option>
              <Select.Option value="Pending">Pending</Select.Option>
              <Select.Option value="Partially Paid">Partially Paid</Select.Option>
              <Select.Option value="Paid">Paid</Select.Option>
              <Select.Option value="Overdue">Overdue</Select.Option>
            </Select>
          </Col>
        </Row>

        <Tabs
          activeKey={sourceTab}
          onChange={(k: string) => setSourceTab(k as 'all' | 'enquiry' | 'direct')}
          style={{ marginBottom: 12 }}
          items={[
            { key: 'all', label: `All Projects (${filteredProjects.length})` },
            {
              key: 'enquiry',
              label: `From Enquiry (${filteredProjects.filter((p: any) => p.source === 'ENQUIRY' || Boolean((p.enquiryCode && p.enquiryCode !== '-' && p.enquiryCode !== '—') || p.enquiryId)).length})`,
            },
            {
              key: 'direct',
              label: `Direct Registered (${filteredProjects.filter((p: any) => !(p.source === 'ENQUIRY' || Boolean((p.enquiryCode && p.enquiryCode !== '-' && p.enquiryCode !== '—') || p.enquiryId))).length})`,
            },
          ]}
        />

        <Table
          className="deep-purple-table"
          dataSource={
            sourceTab === 'enquiry'
              ? filteredProjects.filter((p: any) => p.source === 'ENQUIRY' || Boolean((p.enquiryCode && p.enquiryCode !== '-' && p.enquiryCode !== '—') || p.enquiryId))
              : sourceTab === 'direct'
                ? filteredProjects.filter((p: any) => !(p.source === 'ENQUIRY' || Boolean((p.enquiryCode && p.enquiryCode !== '-' && p.enquiryCode !== '—') || p.enquiryId)))
                : filteredProjects
          }
          rowKey="projectId"
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 10, showSizeChanger: true }}
          columns={[
            {
              title: 'Project ID',
              dataIndex: 'projectId',
              key: 'projectId',
              width: 120,
              render: (v: string) => <span style={{ whiteSpace: 'nowrap' }}>{v}</span>,
            },
            ...(sourceTab !== 'direct'
              ? [
                  {
                    title: 'Enquiry No',
                    dataIndex: 'enquiryCode',
                    key: 'enquiryCode',
                    width: 125,
                    render: (v: string) =>
                      v && v !== '-' && v !== '—' ? (
                        <Tag color="purple">{v}</Tag>
                      ) : (
                        <Tag color="blue">Direct</Tag>
                      ),
                  },
                ]
              : []),
            { title: 'Project Name', dataIndex: 'projectName', key: 'projectName' },
            { title: 'Client Name', dataIndex: 'clientName', key: 'clientName' },
            {
              title: 'Project Value (₹)',
              dataIndex: 'projectValue',
              key: 'projectValue',
              width: 145,
              render: (val: number) => (
                <span style={{ whiteSpace: 'nowrap' }}>
                  {val ? `₹${val.toLocaleString('en-IN')}` : '—'}
                </span>
              ),
            },
            {
              title: 'Start Date',
              dataIndex: 'startDate',
              key: 'startDate',
              width: 115,
              render: (v: string) => <span style={{ whiteSpace: 'nowrap' }}>{v || '—'}</span>,
            },
            {
              title: 'End Date',
              dataIndex: 'endDate',
              key: 'endDate',
              width: 115,
              render: (v: string) => <span style={{ whiteSpace: 'nowrap' }}>{v || '—'}</span>,
            },
            { title: 'Project Manager', dataIndex: 'projectManager', key: 'projectManager' },
            {
              title: 'Project Status',
              dataIndex: 'projectStatus',
              key: 'projectStatus',
              render: (status: ProjectStatus) => <Tag color={projectStatusColor[status]}>{status}</Tag>,
            },
            {
              title: 'Payment Status',
              dataIndex: 'paymentStatus',
              key: 'paymentStatus',
              render: (status: PaymentStatus) => <Tag color={paymentStatusColor[status]}>{status}</Tag>,
            },
            {
              title: 'Actions',
              key: 'actions',
              fixed: 'right',
              render: (_, record) => (
                <Space>
                  <Button type="text" size="small" icon={<Eye size={15} />} onClick={() => setViewingProject(record)} />
                  <Button type="text" size="small" icon={<Edit size={15} />} onClick={() => openEditModal(record)} />
                  {record.projectStatus === 'Completed' && record.paymentStatus === 'Paid' && (
                    <Button
                      type="link"
                      size="small"
                      onClick={() => {
                        persist(
                          projects.map((p) =>
                            p.projectId === record.projectId ? { ...p, projectStatus: 'Archived' } : p
                          )
                        );
                        message.success(`${record.projectName} moved to Archive`);
                      }}
                    >
                      Archive
                    </Button>
                  )}
                  <Popconfirm
                    title="Delete this project?"
                    onConfirm={() => {
                      persist(projects.filter((p) => p.projectId !== record.projectId));
                      message.success('Project deleted');
                    }}
                  >
                    <Button type="text" size="small" danger icon={<Trash2 size={15} />} />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Drawer
        open={formDrawerOpen}
        placement="right"
        size="large"
        styles={{ wrapper: { width: 'min(720px, 100vw)', maxWidth: '100vw' } }}
        title={editingProject ? `Edit Project - ${editingProject.projectId}` : 'Register Client Project'}
        onClose={closeFormDrawer}
        destroyOnHidden
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={closeFormDrawer} disabled={saving}>
              Cancel
            </Button>
            <Button type="primary" loading={saving} onClick={() => form.submit()}>
              {editingProject ? 'Save Changes' : 'Register'}
            </Button>
          </div>
        }
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          {renderProjectFormFields()}
        </Form>
      </Drawer>

      <Drawer
        title={viewingProject ? `Project Details – ${viewingProject.projectName}` : 'Project Details'}
        open={!!viewingProject}
        onClose={() => setViewingProject(null)}
        size={520}
      >
        {viewingProject && (
          <Space orientation="vertical" style={{ width: '100%' }}>
            <Text><strong>Project ID:</strong> {viewingProject.projectId}</Text>
            <Text><strong>Client:</strong> {viewingProject.clientName}</Text>
            <Text><strong>Budget:</strong> ₹{(viewingProject.projectValue || 0).toLocaleString('en-IN')}</Text>
            <Text><strong>Timeline:</strong> {viewingProject.startDate} to {viewingProject.endDate}</Text>
            <Text><strong>Manager:</strong> {viewingProject.projectManager || '—'}</Text>
            <Text><strong>Status:</strong> {viewingProject.projectStatus}</Text>
            <Text><strong>Payment Status:</strong> {viewingProject.paymentStatus}</Text>
            <Text><strong>Description:</strong> {viewingProject.description || '—'}</Text>
          </Space>
        )}
      </Drawer>
    </div>
  );
};

export default ClientProjectsPage;
