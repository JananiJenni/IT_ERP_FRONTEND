import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Card,
  Table,
  Button,
  Input,
  Select,
  Modal,
  Form,
  DatePicker,
  InputNumber,
  Tag,
  Progress,
  Space,
  Typography,
  Row,
  Col,
  Tabs,
  Drawer,
  Popconfirm,
  App,
} from 'antd';
import { Plus, Search, Edit, Eye, UserCheck, Users, AlertTriangle, IndianRupee } from 'lucide-react';
import dayjs from 'dayjs';
import {
  resourceAllocationService,
  type AvailabilityStatus,
  type EmployeeWorkloadRow,
  type ResourceAllocationRecord,
} from '../../services/resourceAllocationService';
import { projectService, type BackendProject } from '../../services/projectService';
import { milestoneService, type BackendMilestone } from '../../services/milestoneService';
import { taskService, type BackendTask } from '../../services/taskService';
import apiClient from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';

const { Title, Text } = Typography;

interface EmployeeOption {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  department?: { name: string } | null;
}

const availabilityColor: Record<AvailabilityStatus, string> = {
  Available: 'green',
  'Partially Allocated': 'blue',
  'Fully Allocated': 'orange',
  Overallocated: 'red',
  'On Leave': 'gold',
  Unavailable: 'default',
  Released: 'default',
};

const THEME_PURPLE = {
  navy: '#19153B',
  primary: '#6E56CF',
  secondary: '#7C66DC',
  bg: '#F7F6FA',
  white: '#FFFFFF',
  border: '#E5E7EB',
};

export const ResourceAllocationPage: React.FC = () => {
  const { message } = App.useApp();
  const { user } = useAuth();
  const isProjectManager =
    String(user?.role || '').trim().toUpperCase().replace(/\s+/g, '_') === 'PROJECT_MANAGER';
  const [allocations, setAllocations] = useState<ResourceAllocationRecord[]>([]);
  const [projects, setProjects] = useState<BackendProject[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [milestones, setMilestones] = useState<BackendMilestone[]>([]);
  const [tasks, setTasks] = useState<BackendTask[]>([]);
  const [workloadRows, setWorkloadRows] = useState<EmployeeWorkloadRow[]>([]);
  const [taskEmpFilter, setTaskEmpFilter] = useState<string>('ALL');
  const [taskProjectFilter, setTaskProjectFilter] = useState<string>('ALL');
  const [taskStatusFilter, setTaskStatusFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ResourceAllocationRecord | null>(null);
  const [viewing, setViewing] = useState<ResourceAllocationRecord | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | undefined>(undefined);
  const [form] = Form.useForm();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [allocRes, projRes, empRes, msRes, taskRes, workloadRes] = await Promise.all([
        resourceAllocationService.getAll(),
        projectService.getAll({ limit: 100 }),
        apiClient.get<{ data?: EmployeeOption[] } | EmployeeOption[]>('/employees/options'),
        milestoneService.getAll(),
        taskService.getAll(),
        resourceAllocationService.getEmployeeWorkload(),
      ]);
      const allProjects = projRes.items ?? [];
      const scopedProjects =
        isProjectManager && user?.id
          ? allProjects.filter((p) => p.managerId === user.id)
          : allProjects;
      const scopedProjectIds = new Set(scopedProjects.map((p) => p.id));
      const scopedAllocations =
        isProjectManager && user?.id
          ? allocRes.filter((a) => scopedProjectIds.has(a.projectId))
          : allocRes;

      setAllocations(scopedAllocations);
      setProjects(scopedProjects);
      const empRaw = empRes.data;
      setEmployees(Array.isArray(empRaw) ? empRaw : empRaw?.data ?? []);
      setMilestones(msRes);
      setTasks(Array.isArray(taskRes) ? taskRes : []);
      setWorkloadRows(Array.isArray(workloadRes) ? workloadRes : []);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to load resource allocations';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  }, [message, isProjectManager, user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeAllocations = useMemo(
    () => allocations.filter((a) => a.status !== 'Released'),
    [allocations],
  );

  const taskProjectOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of projects) {
      map.set(p.id, p.code ? `${p.code} - ${p.name}` : p.name);
    }
    for (const t of tasks) {
      const pid = t.projectId || t.project?.id;
      if (!pid || map.has(pid)) continue;
      const pname = t.project?.name || pid;
      map.set(pid, t.project?.code ? `${t.project.code} - ${pname}` : pname);
    }
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [projects, tasks]);

  const taskStatusOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const t of tasks) {
      const raw = String(t.status || '').trim();
      if (!raw) continue;
      const key = raw.toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, raw);
      }
    }
    if (seen.size === 0) {
      for (const s of ['To Do', 'In Progress', 'Review', 'Done']) {
        seen.set(s.toLowerCase(), s);
      }
    }
    return Array.from(seen.values()).map((s) => ({ value: s, label: s }));
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const empFilter = taskEmpFilter || 'ALL';
    const projFilter = taskProjectFilter || 'ALL';
    const statusFilterVal = (taskStatusFilter || 'ALL').trim().toLowerCase();
    return tasks.filter((t) => {
      if (empFilter !== 'ALL' && t.assignedEmployeeId !== empFilter) return false;
      const taskProjId = t.projectId || t.project?.id;
      if (projFilter !== 'ALL' && taskProjId !== projFilter) return false;
      if (
        statusFilterVal !== 'all' &&
        String(t.status || '').trim().toLowerCase() !== statusFilterVal
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, taskEmpFilter, taskProjectFilter, taskStatusFilter]);

  const stats = useMemo(() => {
    const uniqueEmps = new Set(activeAllocations.map((a) => a.employeeId)).size;
    const partial = activeAllocations.filter((a) => a.availabilityStatus === 'Partially Allocated').length;
    const full = activeAllocations.filter((a) => a.availabilityStatus === 'Fully Allocated').length;
    const over = activeAllocations.filter((a) => a.availabilityStatus === 'Overallocated').length;
    const totalCost = activeAllocations.reduce((s, a) => s + (a.resourceCost || 0), 0);
    return { uniqueEmps, partial, full, over, totalCost, activeProjects: projects.length };
  }, [activeAllocations, projects.length]);

  const filtered = allocations.filter((a) => {
    const matchesSearch =
      a.employeeName.toLowerCase().includes(searchText.toLowerCase()) ||
      a.employeeCode.toLowerCase().includes(searchText.toLowerCase()) ||
      a.projectName.toLowerCase().includes(searchText.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || a.availabilityStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openCreate = () => {
    setEditing(null);
    setSelectedProjectId(undefined);
    form.resetFields();
    form.setFieldsValue({
      allocationType: 'Full-time',
      allocationPercentage: 50,
      hoursPerDay: 8,
      hourlyCost: 1200,
    });
    setModalOpen(true);
  };

  const openEdit = (record: ResourceAllocationRecord) => {
    setEditing(record);
    setSelectedProjectId(record.projectId);
    form.setFieldsValue({
      employeeId: record.employeeId,
      department: record.department,
      projectId: record.projectId,
      clientName: record.clientName,
      milestoneName: record.milestone || undefined,
      assignedRole: record.assignedRole,
      allocationType: record.allocationType,
      allocationPercentage: record.allocationPercentage,
      startDate: record.startDate ? dayjs(record.startDate) : undefined,
      endDate: record.endDate ? dayjs(record.endDate) : undefined,
      hoursPerDay: record.hoursPerDay,
      hourlyCost: record.hourlyCost,
    });
    setModalOpen(true);
  };

  const handleEmployeeChange = (empId: string) => {
    const emp = employees.find((e) => e.id === empId);
    form.setFieldValue('department', emp?.department?.name || '—');
  };

  const handleProjectChange = (projId: string) => {
    setSelectedProjectId(projId);
    const proj = projects.find((p) => p.id === projId);
    form.setFieldValue('clientName', proj?.client?.name || '—');
    form.setFieldValue('milestoneName', undefined);
  };

  const handleSave = async (values: any) => {
    if (values.endDate && values.startDate && values.endDate.isBefore(values.startDate, 'day')) {
      message.error('End date must be on or after start date');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        employeeId: values.employeeId,
        projectId: values.projectId,
        milestoneName: values.milestoneName || undefined,
        assignedRole: values.assignedRole,
        allocationType: values.allocationType,
        allocationPercentage: Number(values.allocationPercentage),
        startDate: values.startDate.format('YYYY-MM-DD'),
        endDate: values.endDate.format('YYYY-MM-DD'),
        hoursPerDay: Number(values.hoursPerDay ?? 8),
        hourlyCost: Number(values.hourlyCost ?? 0),
      };

      if (editing) {
        await resourceAllocationService.update(editing.id, payload);
        message.success('Allocation updated');
      } else {
        await resourceAllocationService.create(payload);
        message.success('Resource allocated');
      }
      setModalOpen(false);
      await loadData();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to save allocation';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setSaving(false);
    }
  };

  const handleRelease = async (id: string) => {
    try {
      await resourceAllocationService.release(id);
      message.success('Resource released');
      await loadData();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to release resource';
      message.error(msg);
    }
  };

  const projectMilestones = useMemo(
    () =>
      selectedProjectId
        ? milestones.filter((m) => m.projectId === selectedProjectId)
        : milestones,
    [milestones, selectedProjectId],
  );

  return (
    <div style={{ padding: 24, background: THEME_PURPLE.bg, minHeight: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0, color: THEME_PURPLE.navy }}>Resource Allocation Management</Title>
          <Text type="secondary">Manage employee project assignments, workload capacity, and resource costs</Text>
        </div>
        <Button
          type="primary"
          icon={<Plus size={16} />}
          onClick={openCreate}
          style={{ background: THEME_PURPLE.primary, borderColor: THEME_PURPLE.primary }}
        >
          Add Resource Allocation
        </Button>
      </div>

      {/* 1. Dashboard Summary Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {[
          { label: 'Allocated Employees', val: stats.uniqueEmps, icon: Users, color: '#6D28D9', bg: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)', border: '#DDD6FE' },
          { label: 'Partially Allocated', val: stats.partial, icon: UserCheck, color: '#1D4ED8', bg: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)', border: '#BFDBFE' },
          { label: 'Fully Allocated', val: stats.full, icon: UserCheck, color: '#B45309', bg: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)', border: '#FDE68A' },
          { label: 'Overallocated', val: stats.over, icon: AlertTriangle, color: '#BE123C', bg: 'linear-gradient(135deg, #FFF1F2 0%, #FFE4E6 100%)', border: '#FECDD3' },
          { label: 'Active Projects', val: stats.activeProjects, icon: Users, color: '#4338CA', bg: 'linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%)', border: '#C7D2FE' },
          { label: 'Total Resource Cost', val: `₹${stats.totalCost.toLocaleString('en-IN')}`, icon: IndianRupee, color: '#047857', bg: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)', border: '#A7F3D0' },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <Col xs={12} sm={8} lg={4} key={k.label}>
              <Card
                variant="borderless"
                style={{ borderRadius: 14, background: k.bg, border: `1px solid ${k.border}`, height: '100%', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)' }}
                styles={{ body: { padding: 16, background: k.bg, borderRadius: 14, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' } }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>{k.label}</Text>
                  <Icon size={16} color={k.color} />
                </div>
                <Title level={4} style={{ margin: 0, color: k.color, fontWeight: 800 }}>{k.val}</Title>
              </Card>
            </Col>
          );
        })}
      </Row>

      <Card style={{ borderRadius: 12, border: `1px solid ${THEME_PURPLE.border}` }}>
        <Tabs
          items={[
            {
              key: 'allocations',
              label: 'Resource Allocations',
              children: (
                <>
                  <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
                    <Col xs={24} sm={12} md={8}>
                      <Input
                        prefix={<Search size={15} />}
                        placeholder="Search Employee ID, Name, Project..."
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        allowClear
                      />
                    </Col>
                    <Col xs={12} sm={8} md={5}>
                      <Select style={{ width: '100%' }} value={statusFilter} onChange={setStatusFilter}>
                        <Select.Option value="ALL">All Availability</Select.Option>
                        <Select.Option value="Partially Allocated">Partially Allocated</Select.Option>
                        <Select.Option value="Fully Allocated">Fully Allocated</Select.Option>
                        <Select.Option value="Overallocated">Overallocated</Select.Option>
                        <Select.Option value="Released">Released</Select.Option>
                      </Select>
                    </Col>
                  </Row>

                  <Table
                    className="deep-purple-table"
                    loading={loading}
                    dataSource={filtered}
                    rowKey="id"
                    scroll={{ x: 'max-content' }}
                    pagination={{ pageSize: 10 }}
                    columns={[
                      { title: 'Allocation ID', dataIndex: 'id', render: (id: string) => id.slice(0, 8).toUpperCase() },
                      { title: 'Employee Name', dataIndex: 'employeeName' },
                      { title: 'Employee ID', dataIndex: 'employeeCode' },
                      { title: 'Department', dataIndex: 'department' },
                      { title: 'Client', dataIndex: 'clientName' },
                      { title: 'Project', dataIndex: 'projectName' },
                      { title: 'Role', dataIndex: 'assignedRole' },
                      {
                        title: 'Allocation %',
                        dataIndex: 'allocationPercentage',
                        render: (val: number) => <Progress percent={val || 0} strokeColor={THEME_PURPLE.primary} size="small" />,
                      },
                      { title: 'Est. Hours', dataIndex: 'estimatedHours', render: (v: number) => `${v || 0}h` },
                      { title: 'Resource Cost', dataIndex: 'resourceCost', render: (v: number) => `₹${(v || 0).toLocaleString('en-IN')}` },
                      {
                        title: 'Status',
                        dataIndex: 'availabilityStatus',
                        render: (s: AvailabilityStatus) => <Tag color={availabilityColor[s]}>{s}</Tag>,
                      },
                      {
                        title: 'Actions',
                        fixed: 'right',
                        render: (_, record) => (
                          <Space>
                            <Button type="text" size="small" icon={<Eye size={15} />} onClick={() => setViewing(record)} />
                            {record.status !== 'Released' && (
                              <>
                                <Button type="text" size="small" icon={<Edit size={15} />} onClick={() => openEdit(record)} />
                                <Popconfirm
                                  title="Release this resource?"
                                  description="The record will be marked as Released and excluded from active capacity."
                                  onConfirm={() => handleRelease(record.id)}
                                  okText="Release"
                                >
                                  <Button type="link" size="small" danger>Release</Button>
                                </Popconfirm>
                              </>
                            )}
                          </Space>
                        ),
                      },
                    ]}
                  />
                </>
              ),
            },
            {
              key: 'workload',
              label: 'Employee-wise Projects & Workload',
              children: (
                <Table
                  className="deep-purple-table"
                  loading={loading}
                  dataSource={workloadRows}
                  rowKey="key"
                  columns={[
                    { title: 'Employee', dataIndex: 'employeeName', render: (v: string) => <strong>{v}</strong> },
                    { title: 'Project', dataIndex: 'projectName' },
                    { title: 'Project Manager', dataIndex: 'projectManagerName' },
                    {
                      title: 'Tasks',
                      key: 'tasks',
                      render: (_: unknown, r: EmployeeWorkloadRow) => (
                        <div>
                          <Text strong>{r.taskCount}</Text>
                          {r.taskNames.length > 0 && (
                            <div style={{ fontSize: 12, color: '#6b7280' }}>
                              {r.taskNames.join(', ')}
                            </div>
                          )}
                        </div>
                      ),
                    },
                    {
                      title: 'Allocation %',
                      dataIndex: 'allocationPercentage',
                      render: (v: number | null) => (v !== null && v !== undefined ? <strong>{v}%</strong> : '—'),
                    },
                    {
                      title: 'Status',
                      dataIndex: 'status',
                      render: (s: string) => <Tag color={s === 'Active' ? 'green' : 'default'}>{s}</Tag>,
                    },
                  ]}
                />
              ),
            },
            {
              key: 'task-assignments',
              label: 'Task Assignments',
              children: (
                <>
                  <Space wrap style={{ marginBottom: 16 }}>
                    <Select
                      allowClear
                      value={taskEmpFilter}
                      onChange={(v) => setTaskEmpFilter(v || 'ALL')}
                      style={{ width: 200 }}
                      options={[
                        { value: 'ALL', label: 'All Employees' },
                        ...employees.map((e) => ({
                          value: e.id,
                          label: `${e.firstName} ${e.lastName}`.trim(),
                        })),
                      ]}
                    />
                    <Select
                      allowClear
                      showSearch
                      optionFilterProp="label"
                      value={taskProjectFilter}
                      onChange={(v) => setTaskProjectFilter(v || 'ALL')}
                      style={{ width: 240 }}
                      options={[
                        { value: 'ALL', label: 'All Projects' },
                        ...taskProjectOptions,
                      ]}
                    />
                    <Select
                      allowClear
                      value={taskStatusFilter}
                      onChange={(v) => setTaskStatusFilter(v || 'ALL')}
                      style={{ width: 160 }}
                      options={[
                        { value: 'ALL', label: 'All Statuses' },
                        ...taskStatusOptions,
                      ]}
                    />
                  </Space>
                  <Table
                    className="deep-purple-table"
                    loading={loading}
                    rowKey="id"
                    dataSource={filteredTasks}
                    columns={[
                      {
                        title: 'Employee',
                        key: 'employee',
                        render: (_: unknown, r: BackendTask) =>
                          r.assignedEmployee
                            ? `${r.assignedEmployee.firstName} ${r.assignedEmployee.lastName}`.trim()
                            : 'Unassigned',
                      },
                      {
                        title: 'Project',
                        key: 'project',
                        render: (_: unknown, r: BackendTask) => r.project?.name || '—',
                      },
                      {
                        title: 'Task',
                        dataIndex: 'title',
                        key: 'title',
                        render: (v: string) => <strong>{v}</strong>,
                      },
                      {
                        title: 'Assigned By',
                        dataIndex: 'assignedByName',
                        key: 'assignedByName',
                        render: (v: string | null | undefined) => v || '—',
                      },
                      {
                        title: 'Status',
                        dataIndex: 'status',
                        key: 'status',
                        render: (s: string) => (
                          <Tag color={s === 'Done' ? 'green' : s === 'Review' ? 'purple' : s === 'In Progress' ? 'blue' : 'default'}>
                            {s}
                          </Tag>
                        ),
                      },
                      {
                        title: 'Due Date',
                        dataIndex: 'dueDate',
                        key: 'dueDate',
                        render: (v: string | null | undefined) => (v ? dayjs(v).format('YYYY-MM-DD') : '—'),
                      },
                    ]}
                  />
                </>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={editing ? 'Edit Resource Allocation' : 'Add Resource Allocation'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={saving}
        width={720}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="employeeId" label="Employee" rules={[{ required: true, message: 'Select an employee' }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select employee"
                  onChange={handleEmployeeChange}
                  options={employees.map((e) => ({
                    value: e.id,
                    label: `${e.employeeCode} - ${e.firstName} ${e.lastName}`.trim(),
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="department" label="Department">
                <Input disabled placeholder="Auto-filled from employee" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="projectId" label="Select Project" rules={[{ required: true, message: 'Select a project' }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select project"
                  onChange={handleProjectChange}
                  options={projects.map((p) => ({
                    value: p.id,
                    label: p.name,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="clientName" label="Client">
                <Input disabled placeholder="Auto-filled from project" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="milestoneName" label="Project Milestone">
                <Select
                  allowClear
                  placeholder="Optional milestone"
                  options={projectMilestones.map((m) => ({ value: m.name, label: m.name }))}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="assignedRole" label="Assigned Role" rules={[{ required: true, message: 'Enter role' }]} initialValue="Developer">
                <Input />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="allocationType" label="Allocation Type">
                <Select options={[{ value: 'Full-time', label: 'Full-time' }, { value: 'Part-time', label: 'Part-time' }, { value: 'Temporary', label: 'Temporary' }]} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="allocationPercentage" label="Allocation (%)" rules={[{ required: true }]}>
                <InputNumber min={1} max={100} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={4}>
              <Form.Item name="hoursPerDay" label="Hrs/Day">
                <InputNumber min={0.5} max={16} step={0.5} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={4}>
              <Form.Item name="hourlyCost" label="₹/Hr">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="startDate" label="Start Date" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} format="DD-MM-YYYY" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="endDate" label="End Date" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} format="DD-MM-YYYY" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <Drawer
        title={viewing ? `Allocation Details – ${viewing.id.slice(0, 8).toUpperCase()}` : 'Allocation Details'}
        open={!!viewing}
        onClose={() => setViewing(null)}
        size={520}
      >
        {viewing && (
          <div>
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
                <Tag color="cyan" style={{ margin: 0, fontWeight: 700 }}>{viewing.id.slice(0, 8).toUpperCase()}</Tag>
                <Tag color={availabilityColor[viewing.availabilityStatus]} style={{ margin: 0, fontWeight: 700 }}>
                  {viewing.availabilityStatus}
                </Tag>
              </div>
              <div style={{ fontSize: 16, fontWeight: 800 }}>
                {viewing.employeeName} <span style={{ opacity: 0.85, fontSize: 13 }}>({viewing.employeeCode})</span>
              </div>
              <div style={{ fontSize: 12.5, opacity: 0.85, marginTop: 2 }}>{viewing.department} • {viewing.assignedRole}</div>
            </div>

            <Row gutter={[10, 10]} style={{ marginBottom: 14 }}>
              <Col span={12}>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '10px 12px' }}>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Client</div>
                  <div style={{ fontWeight: 700, color: '#0F172A' }}>{viewing.clientName}</div>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '10px 12px' }}>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Project</div>
                  <div style={{ fontWeight: 700, color: '#0F172A' }}>{viewing.projectName}</div>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '10px 12px' }}>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Milestone</div>
                  <div style={{ fontWeight: 700, color: '#0F172A' }}>{viewing.milestone || '—'}</div>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '10px 12px' }}>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Duration</div>
                  <div style={{ fontWeight: 700, color: '#0F172A' }}>{viewing.startDate} → {viewing.endDate}</div>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '10px 12px' }}>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Estimated Hours</div>
                  <div style={{ fontWeight: 700, color: '#0F172A' }}>{viewing.estimatedHours}h</div>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: 10, padding: '10px 12px' }}>
                  <div style={{ fontSize: 11, color: '#065F46' }}>Estimated Resource Cost</div>
                  <div style={{ fontWeight: 800, color: '#047857' }}>₹{(viewing.resourceCost || 0).toLocaleString('en-IN')}</div>
                </div>
              </Col>
            </Row>

            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '10px 12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                <span style={{ color: '#64748B', fontWeight: 600 }}>Allocation ({viewing.allocationType})</span>
                <strong style={{ color: '#2563EB' }}>{viewing.allocationPercentage}%</strong>
              </div>
              <Progress percent={viewing.allocationPercentage} showInfo={false} strokeColor="#2563EB" />
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default ResourceAllocationPage;
