import React, { useMemo, useState } from 'react';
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
  message,
} from 'antd';
import { Plus, Search, Edit, Eye, UserCheck, Users, AlertTriangle, IndianRupee } from 'lucide-react';
import dayjs from 'dayjs';
import { clientStore } from '../clients/clientStore';

const { Title, Text } = Typography;

export type AvailabilityStatus =
  | 'Available'
  | 'Partially Allocated'
  | 'Fully Allocated'
  | 'Overallocated'
  | 'On Leave'
  | 'Unavailable';

export interface ResourceAllocationRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  designation?: string;
  clientName: string;
  projectId: string;
  projectName: string;
  projectManager: string;
  assignedRole: string;
  milestone: string;
  allocationType: 'Full-time' | 'Part-time' | 'Temporary';
  allocationPercentage: number;
  startDate: string;
  endDate: string;
  hoursPerDay: number;
  estimatedHours: number;
  hourlyCost: number;
  resourceCost: number;
  availabilityStatus: AvailabilityStatus;
}

const STORAGE_KEY = 'erp_it_resource_allocations_v1';

const DEFAULT_ALLOCATIONS: ResourceAllocationRecord[] = [
  {
    id: 'ALC-101',
    employeeId: 'EMP-101',
    employeeName: 'Arun Kumar',
    department: 'Platform Engineering',
    designation: 'Tech Lead',
    clientName: 'Freshworks Technologies',
    projectId: 'OP-101',
    projectName: 'Core Banking API Gateway',
    projectManager: 'Arun Kumar',
    assignedRole: 'Backend Architect',
    milestone: 'API Security & OAuth2',
    allocationType: 'Full-time',
    allocationPercentage: 80,
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    availabilityStatus: 'Partially Allocated',
    hoursPerDay: 6.5,
    estimatedHours: 140,
    hourlyCost: 600,
    resourceCost: 85000,
  },
  {
    id: 'ALC-102',
    employeeId: 'EMP-102',
    employeeName: 'Vikram Seth',
    department: 'Platform Engineering',
    designation: 'Senior Developer',
    clientName: 'Zoho Corp India',
    projectId: 'OP-102',
    projectName: 'Patient Telemetry Portal',
    projectManager: 'Priya Sharma',
    assignedRole: 'Full-Stack Developer',
    milestone: 'Dashboard & Real-time Streams',
    allocationType: 'Full-time',
    allocationPercentage: 100,
    startDate: '2026-12-01',
    endDate: '2027-01-15',
    availabilityStatus: 'Fully Allocated',
    hoursPerDay: 8,
    estimatedHours: 160,
    hourlyCost: 470,
    resourceCost: 75000,
  },
  {
    id: 'ALC-103',
    employeeId: 'EMP-103',
    employeeName: 'Divya Menon',
    department: 'Product & UI/UX',
    designation: 'UI/UX Designer',
    clientName: 'Freshworks Technologies',
    projectId: 'OP-101',
    projectName: 'Core Banking API Gateway',
    projectManager: 'Arun Kumar',
    assignedRole: 'UI/UX Lead',
    milestone: 'Developer Portal UI',
    allocationType: 'Part-time',
    allocationPercentage: 50,
    startDate: '2026-12-05',
    endDate: '2026-12-28',
    availabilityStatus: 'Partially Allocated',
    hoursPerDay: 4,
    estimatedHours: 80,
    hourlyCost: 560,
    resourceCost: 45000,
  },
];

function readAllocations(): ResourceAllocationRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ALLOCATIONS;
    const parsed = JSON.parse(raw) as ResourceAllocationRecord[];
    return parsed.length > 0 ? parsed : DEFAULT_ALLOCATIONS;
  } catch {
    return DEFAULT_ALLOCATIONS;
  }
}

const availabilityColor: Record<AvailabilityStatus, string> = {
  Available: 'green',
  'Partially Allocated': 'blue',
  'Fully Allocated': 'orange',
  Overallocated: 'red',
  'On Leave': 'gold',
  Unavailable: 'default',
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
  const [allocations, setAllocations] = useState<ResourceAllocationRecord[]>(() => readAllocations());
  const projects = clientStore.getProjects();
  const milestones = clientStore.getMilestones();

  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ResourceAllocationRecord | null>(null);
  const [viewing, setViewing] = useState<ResourceAllocationRecord | null>(null);
  const [form] = Form.useForm();

  const persist = (next: ResourceAllocationRecord[]) => {
    setAllocations(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const stats = useMemo(() => {
    const uniqueEmps = new Set(allocations.map((a) => a.employeeId)).size;
    const partial = allocations.filter((a) => a.availabilityStatus === 'Partially Allocated').length;
    const full = allocations.filter((a) => a.availabilityStatus === 'Fully Allocated').length;
    const over = allocations.filter((a) => a.availabilityStatus === 'Overallocated').length;
    const totalCost = allocations.reduce((s, a) => s + (a.resourceCost || 0), 0);
    return { uniqueEmps, partial, full, over, totalCost, activeProjects: projects.length };
  }, [allocations, projects.length]);

  const filtered = allocations.filter((a) => {
    const matchesSearch =
      a.employeeName.toLowerCase().includes(searchText.toLowerCase()) ||
      a.employeeId.toLowerCase().includes(searchText.toLowerCase()) ||
      a.projectName.toLowerCase().includes(searchText.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || a.availabilityStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({
      id: `RA-${String(allocations.length + 1).padStart(4, '0')}`,
      allocationType: 'Full-time',
      allocationPercentage: 50,
      hoursPerDay: 8,
      hourlyCost: 1200,
    });
    setModalOpen(true);
  };

  const openEdit = (record: ResourceAllocationRecord) => {
    setEditing(record);
    form.setFieldsValue({
      ...record,
      startDate: record.startDate ? dayjs(record.startDate) : undefined,
      endDate: record.endDate ? dayjs(record.endDate) : undefined,
    });
    setModalOpen(true);
  };

  const handleSave = (values: any) => {
    const proj = projects.find((p) => p.projectId === values.projectId);
    const start = values.startDate ? values.startDate : dayjs();
    const end = values.endDate ? values.endDate : dayjs().add(30, 'day');
    const days = Math.max(1, end.diff(start, 'day') + 1);
    const estimatedHours = Math.round(days * (values.hoursPerDay || 8) * ((values.allocationPercentage || 100) / 100));
    const resourceCost = estimatedHours * (values.hourlyCost || 0);

    const existingPct = allocations
      .filter((a) => a.employeeId === values.employeeId && a.id !== editing?.id)
      .reduce((s, a) => s + a.allocationPercentage, 0);
    const totalPct = existingPct + (values.allocationPercentage || 0);

    if (totalPct > 100) {
      message.warning(`Warning: Total allocation for ${values.employeeName} is ${totalPct}% (Overallocated)`);
    }

    const availabilityStatus: AvailabilityStatus =
      totalPct > 100 ? 'Overallocated' : totalPct === 100 ? 'Fully Allocated' : 'Partially Allocated';

    const formatted: ResourceAllocationRecord = {
      ...values,
      id: editing ? editing.id : `RA-${String(allocations.length + 1).padStart(4, '0')}`,
      clientName: proj?.clientName ?? values.clientName ?? '',
      projectName: proj?.projectName ?? values.projectName ?? '',
      projectManager: proj?.projectManager ?? values.projectManager ?? '',
      startDate: start.format('YYYY-MM-DD'),
      endDate: end.format('YYYY-MM-DD'),
      estimatedHours,
      resourceCost,
      availabilityStatus,
    };

    if (editing) {
      persist(allocations.map((a) => (a.id === editing.id ? formatted : a)));
      message.success('Allocation updated');
    } else {
      persist([formatted, ...allocations]);
      message.success('Resource allocated');
    }
    setModalOpen(false);
  };

  const handleRelease = (id: string) => {
    persist(allocations.filter((a) => a.id !== id));
    message.success('Resource released');
  };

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
                      </Select>
                    </Col>
                  </Row>

                  <Table
                    className="deep-purple-table"
                    dataSource={filtered}
                    rowKey="id"
                    scroll={{ x: 'max-content' }}
                    pagination={{ pageSize: 10 }}
                    columns={[
                      { title: 'Allocation ID', dataIndex: 'id' },
                      { title: 'Employee Name', dataIndex: 'employeeName' },
                      { title: 'Employee ID', dataIndex: 'employeeId' },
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
                            <Button type="text" size="small" icon={<Edit size={15} />} onClick={() => openEdit(record)} />
                            <Button type="link" size="small" danger onClick={() => handleRelease(record.id)}>Release</Button>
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
                  dataSource={Array.from(
                    allocations.reduce((map, a) => {
                      const cur = map.get(a.employeeName) || {
                        employeeName: a.employeeName,
                        employeeId: a.employeeId,
                        department: a.department,
                        projects: [] as string[],
                        totalPct: 0,
                        totalCost: 0,
                      };
                      if (!cur.projects.includes(a.projectName)) cur.projects.push(a.projectName);
                      cur.totalPct += a.allocationPercentage || 0;
                      cur.totalCost += a.resourceCost || 0;
                      map.set(a.employeeName, cur);
                      return map;
                    }, new Map<string, any>()).values(),
                  )}
                  rowKey="employeeName"
                  columns={[
                    { title: 'Emp ID', dataIndex: 'employeeId', render: (v: string) => <Text strong style={{ color: '#2563EB' }}>{v}</Text> },
                    { title: 'Employee', dataIndex: 'employeeName', render: (v: string) => <strong>{v}</strong> },
                    { title: 'Department', dataIndex: 'department' },
                    {
                      title: 'Working Projects',
                      dataIndex: 'projects',
                      render: (projs: string[]) => (
                        <Space wrap size={4}>
                          {projs.map((p) => (
                            <Tag key={p} color="blue" style={{ margin: 0 }}>{p}</Tag>
                          ))}
                        </Space>
                      ),
                    },
                    { title: 'Total Allocation %', dataIndex: 'totalPct', render: (v: number) => <strong>{v}%</strong> },
                    {
                      title: 'Workload Band',
                      dataIndex: 'totalPct',
                      render: (v: number) => (
                        <Tag color={v > 100 ? 'red' : v >= 80 ? 'orange' : v >= 50 ? 'blue' : 'green'}>
                          {v > 100 ? 'Overallocated' : v >= 80 ? 'High Workload' : v >= 50 ? 'Balanced' : 'Low Workload'}
                        </Tag>
                      ),
                    },
                    { title: 'Est. Cost', dataIndex: 'totalCost', render: (v: number) => `₹${(v || 0).toLocaleString('en-IN')}` },
                  ]}
                />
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
        width={720}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Row gutter={12}>
            <Col span={8}><Form.Item name="id" label="Allocation ID"><Input disabled /></Form.Item></Col>
            <Col span={8}>
              <Form.Item name="projectId" label="Select Project" rules={[{ required: true }]}>
                <Select options={projects.map((p) => ({ value: p.projectId, label: p.projectName }))} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="milestone" label="Project Milestone">
                <Select allowClear options={milestones.map((m) => ({ value: m.milestoneName, label: m.milestoneName }))} />
              </Form.Item>
            </Col>
            <Col span={8}><Form.Item name="employeeId" label="Employee ID" rules={[{ required: true }]}><Input placeholder="EMP-001" /></Form.Item></Col>
            <Col span={8}><Form.Item name="employeeName" label="Employee Name" rules={[{ required: true }]}><Input placeholder="Arun Kumar" /></Form.Item></Col>
            <Col span={8}><Form.Item name="department" label="Department" initialValue="Engineering"><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="assignedRole" label="Assigned Role" initialValue="Developer"><Input /></Form.Item></Col>
            <Col span={8}>
              <Form.Item name="allocationType" label="Allocation Type">
                <Select options={[{ value: 'Full-time', label: 'Full-time' }, { value: 'Part-time', label: 'Part-time' }, { value: 'Temporary', label: 'Temporary' }]} />
              </Form.Item>
            </Col>
            <Col span={8}><Form.Item name="allocationPercentage" label="Allocation (%)" rules={[{ required: true }]}><InputNumber min={5} max={150} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="startDate" label="Start Date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="endDate" label="End Date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={4}><Form.Item name="hoursPerDay" label="Hrs/Day"><InputNumber min={1} max={16} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={4}><Form.Item name="hourlyCost" label="₹/Hr"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>

      <Drawer
        title={viewing ? `Allocation Details – ${viewing.id}` : 'Allocation Details'}
        open={!!viewing}
        onClose={() => setViewing(null)}
        width={520}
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
                <Tag color="cyan" style={{ margin: 0, fontWeight: 700 }}>{viewing.id}</Tag>
                <Tag color={availabilityColor[viewing.availabilityStatus]} style={{ margin: 0, fontWeight: 700 }}>
                  {viewing.availabilityStatus}
                </Tag>
              </div>
              <div style={{ fontSize: 16, fontWeight: 800 }}>
                {viewing.employeeName} <span style={{ opacity: 0.85, fontSize: 13 }}>({viewing.employeeId})</span>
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
