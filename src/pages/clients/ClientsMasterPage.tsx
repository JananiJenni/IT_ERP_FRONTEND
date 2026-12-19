import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Card, Table, Button, Input, Select, Tag, Modal, Form, Space, Typography, Drawer, Tabs, Row, Col, Popconfirm, message } from 'antd';
import { Plus, Search, Eye, Edit, Trash2, Users, Phone, Mail } from 'lucide-react';
import { clientStore, THEME, type ClientItem, type RequirementItem } from './clientStore';
import { clientService, type BackendClient } from '../../services/clientService';
import { employeeService } from '../../services/employeeService';

const { Title, Text } = Typography;

export const ClientsMasterPage: React.FC = () => {
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [clientUuidMap, setClientUuidMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [employees, setEmployees] = useState<Array<{ id: string; name: string }>>([]);
  const [requirements, setRequirements] = useState<RequirementItem[]>([]);
  const [projects, setProjects] = useState(() => clientStore.getProjects());
  const payments = clientStore.getPayments();
  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [reqForm] = Form.useForm();

  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientItem | null>(null);
  const [viewingClient, setViewingClient] = useState<ClientItem | null>(null);
  const [form] = Form.useForm<ClientItem>();

  const mapBackendClient = (c: BackendClient): ClientItem => ({
    clientId: c.code || c.id,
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
    relationshipManager: c.relationshipManager
      ? `${c.relationshipManager.firstName} ${c.relationshipManager.lastName}`.trim()
      : '',
    clientStatus: (c.status as ClientItem['clientStatus']) || 'Active',
    createdAt: new Date().toISOString(),
  });

  const loadClients = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await clientService.getAll({ limit: 100 });
      const uuidMap: Record<string, string> = {};
      const mapped = res.items.map((c) => {
        const key = c.code || c.id;
        uuidMap[key] = c.id;
        return mapBackendClient(c);
      });
      setClientUuidMap(uuidMap);
      setClients(mapped);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
        (err as { message?: string })?.message ||
        'Failed to load clients';
      setError(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadClients();
    const loadAllActiveEmployees = async () => {
      const all: Array<{ id: string; name: string }> = [];
      let page = 1;
      let total = 0;
      do {
        const res = await employeeService.getAll({ page, limit: 100, status: 'Active' });
        const items = Array.isArray(res?.items) ? res.items : [];
        all.push(...items.map((e: any) => ({ id: e.id, name: e.name })));
        total = res?.total ?? all.length;
        page += 1;
        if (items.length === 0) break;
      } while (all.length < total);
      setEmployees(all);
    };
    void loadAllActiveEmployees();
  }, []);

  const openViewDrawer = async (record: ClientItem) => {
    setViewingClient(record);
    try {
      const uuid = clientUuidMap[record.clientId] || record.clientId;
      const fresh = await clientService.getById(uuid);
      setViewingClient(mapBackendClient(fresh));
    } catch {
      // Keep current record if detail fetch fails
    }
  };

  const handleStatusChange = async (clientId: string, status: string) => {
    try {
      const uuid = clientUuidMap[clientId] || clientId;
      await clientService.updateStatus(uuid, status);
      message.success(`Client status updated to ${status}`);
      await loadClients();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
        (err as { message?: string })?.message ||
        'Failed to update client status';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    }
  };

  const enrichedClients = useMemo(() => {
    return clients.map((c) => {
      const cProjects = projects.filter((p) => p.clientId === c.clientId);
      const totalValue = cProjects.reduce((s, p) => s + p.projectValue, 0);
      const totalPaid = payments
        .filter((pay) => pay.clientId === c.clientId)
        .reduce((s, pay) => s + pay.amountReceived, 0);
      return {
        ...c,
        totalProjects: cProjects.length,
        totalValue,
        outstanding: Math.max(0, totalValue - totalPaid),
      };
    });
  }, [clients, projects, payments]);

  const filtered = enrichedClients.filter((c) => {
    const matchesSearch =
      c.clientName.toLowerCase().includes(searchText.toLowerCase()) ||
      c.clientId.toLowerCase().includes(searchText.toLowerCase()) ||
      c.contactPerson.toLowerCase().includes(searchText.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || c.clientStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openCreateModal = () => {
    setEditingClient(null);
    form.resetFields();
    form.setFieldsValue({
      clientId: `CL-${String(clients.length + 1).padStart(4, '0')}`,
      country: 'India',
      clientStatus: 'Active',
    });
    setModalOpen(true);
  };

  const openEditModal = (record: ClientItem) => {
    setEditingClient(record);
    form.setFieldsValue(record);
    setModalOpen(true);
  };

  const handleSave = async (values: ClientItem) => {
    setSaving(true);
    try {
      const matchedEmp = employees.find(
        (e) => e.id === values.relationshipManager || e.name === values.relationshipManager,
      );
      const payload = {
        name: values.clientName,
        contactPerson: values.contactPerson,
        email: values.email || undefined,
        phone: values.mobileNumber,
        gstNumber: values.gstNumber,
        panNumber: values.panNumber,
        category: values.category,
        address: values.billingAddress,
        city: values.city,
        state: values.state,
        country: values.country || 'India',
        pincode: values.pincode,
        relationshipManagerId: matchedEmp?.id,
        status: values.clientStatus || 'Active',
      };

      if (editingClient) {
        const uuid = clientUuidMap[editingClient.clientId] || editingClient.clientId;
        await clientService.update(uuid, payload);
        message.success('Client updated');
      } else {
        await clientService.create(payload);
        message.success('Client registered');
      }
      setModalOpen(false);
      await loadClients();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
        (err as { message?: string })?.message ||
        'Failed to save client';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (clientId: string) => {
    try {
      const uuid = clientUuidMap[clientId] || clientId;
      await clientService.archive(uuid);
      message.success('Client archived');
      await loadClients();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
        (err as { message?: string })?.message ||
        'Failed to archive client';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    }
  };

  return (
    <div style={{ padding: 24, background: THEME.bg, minHeight: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(109, 40, 217, 0.25)',
            }}
          >
            <Users size={22} color="#FFFFFF" />
          </div>
          <div>
            <Title level={3} style={{ margin: 0, color: '#1E1B4B', fontWeight: 700 }}>Clients Master</Title>
            <Text style={{ color: '#64748B', fontSize: 13 }}>Register and manage enterprise clients</Text>
          </div>
        </div>
        <Button
          type="primary"
          icon={<Plus size={16} />}
          onClick={openCreateModal}
          style={{
            background: 'linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%)',
            border: 'none',
            borderRadius: 10,
            height: 40,
            fontWeight: 600,
            boxShadow: '0 4px 12px rgba(109, 40, 217, 0.25)',
          }}
        >
          Add Client
        </Button>
      </div>

      <Card style={{ borderRadius: 16, border: '1px solid #E2E8F0', boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)' }}>
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} sm={12} md={8}>
            <Input
              prefix={<Search size={15} color={THEME.secondaryText} />}
              placeholder="Search Client ID, Name, Contact..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
            />
          </Col>
          <Col xs={12} sm={8} md={5}>
            <Select style={{ width: '100%' }} value={statusFilter} onChange={setStatusFilter}>
              <Select.Option value="ALL">All Status</Select.Option>
              <Select.Option value="Enquiry">Enquiry</Select.Option>
              <Select.Option value="Converted">Converted</Select.Option>
              <Select.Option value="Active">Active</Select.Option>
              <Select.Option value="Inactive">Inactive</Select.Option>
              <Select.Option value="On Hold">On Hold</Select.Option>
            </Select>
          </Col>
        </Row>

        <Table
          dataSource={filtered}
          rowKey="clientId"
          scroll={{ x: 1350 }}
          pagination={{ pageSize: 10 }}
          columns={[
            {
              title: '#',
              key: 'idx',
              width: 56,
              render: (_, __, idx) => (
                <span style={{ display: 'inline-flex', width: 26, height: 26, borderRadius: '50%', background: '#EDE9FE', color: '#6D28D9', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: 12 }}>
                  {idx + 1}
                </span>
              ),
            },
            { title: 'Client ID', dataIndex: 'clientId', key: 'clientId', render: (v: string) => <Text strong>{v}</Text> },
            { title: 'Client Name', dataIndex: 'clientName', key: 'clientName', render: (v: string) => <Text strong style={{ color: '#1E1B4B' }}>{v}</Text> },
            { title: 'Contact Person', dataIndex: 'contactPerson', key: 'contactPerson' },
            {
              title: 'Phone',
              dataIndex: 'mobileNumber',
              key: 'mobileNumber',
              render: (v: string) => (
                <Space size={6}><Phone size={13} color="#6D28D9" /><span>{v}</span></Space>
              ),
            },
            {
              title: 'Email',
              dataIndex: 'email',
              key: 'email',
              render: (v: string) => (
                <Space size={6}><Mail size={13} color="#6D28D9" /><span>{v}</span></Space>
              ),
            },
            {
              title: 'Projects',
              dataIndex: 'totalProjects',
              key: 'totalProjects',
              render: (v: number) => (
                <span style={{ background: '#EDE9FE', color: '#6D28D9', padding: '2px 10px', borderRadius: 8, fontWeight: 600, fontSize: 12 }}>
                  {v}
                </span>
              ),
            },
            {
              title: 'Business Value',
              dataIndex: 'totalValue',
              key: 'totalValue',
              render: (v: number) => <Text strong>₹{v.toLocaleString('en-IN')}</Text>,
            },
            {
              title: 'Outstanding',
              dataIndex: 'outstanding',
              key: 'outstanding',
              render: (v: number) => (
                <span style={{ background: v > 0 ? '#FEE2E2' : '#DCFCE7', color: v > 0 ? '#DC2626' : '#16A34A', padding: '3px 10px', borderRadius: 999, fontWeight: 600, fontSize: 12 }}>
                  ₹{v.toLocaleString('en-IN')}
                </span>
              ),
            },
            {
              title: 'Status',
              dataIndex: 'clientStatus',
              key: 'clientStatus',
              render: (s: string) => <Tag color={s === 'Active' ? 'green' : 'default'}>{s}</Tag>,
            },
            {
              title: 'Actions',
              key: 'actions',
              fixed: 'right',
              render: (_, record) => (
                <Space>
                  <Button type="text" size="small" icon={<Eye size={15} />} onClick={() => setViewingClient(record)} />
                  <Button type="text" size="small" icon={<Edit size={15} />} onClick={() => openEditModal(record)} />
                  <Popconfirm title="Delete this client?" onConfirm={() => handleDelete(record.clientId)}>
                    <Button type="text" size="small" danger icon={<Trash2 size={15} />} />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={editingClient ? 'Edit Client' : 'Register Client'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        okText={editingClient ? 'Update' : 'Save'}
        width={720}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="clientId" label="Client ID" rules={[{ required: true }]}>
                <Input disabled />
              </Form.Item>
            </Col>
            <Col span={16}>
              <Form.Item name="clientName" label="Client / Company Name" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="contactPerson" label="Contact Person" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="mobileNumber" label="Mobile Number" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="email" label="Email Address" rules={[{ required: true, type: 'email' }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="gstNumber" label="GST Number">
                <Input />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="panNumber" label="PAN Number">
                <Input />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="category" label="Client Category">
                <Select options={[{ value: 'Enterprise', label: 'Enterprise' }, { value: 'Mid-Market', label: 'Mid-Market' }, { value: 'Startup', label: 'Startup' }]} />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="billingAddress" label="Billing Address" rules={[{ required: true }]}>
                <Input.TextArea rows={2} />
              </Form.Item>
            </Col>
            <Col span={6}><Form.Item name="city" label="City"><Input /></Form.Item></Col>
            <Col span={6}><Form.Item name="state" label="State"><Input /></Form.Item></Col>
            <Col span={6}><Form.Item name="country" label="Country"><Input /></Form.Item></Col>
            <Col span={6}><Form.Item name="pincode" label="Pincode"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="relationshipManager" label="Relationship Manager"><Input /></Form.Item></Col>
            <Col span={12}>
              <Form.Item name="clientStatus" label="Client Status">
                <Select
                  options={[
                    { value: 'Enquiry', label: 'Enquiry' },
                    { value: 'Converted', label: 'Converted' },
                    { value: 'Active', label: 'Active' },
                    { value: 'On Hold', label: 'On Hold' },
                    { value: 'Inactive', label: 'Inactive' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <Drawer
        title={viewingClient ? `Client Profile – ${viewingClient.clientName}` : 'Client Profile'}
        open={!!viewingClient}
        onClose={() => setViewingClient(null)}
        width={600}
      >
        {viewingClient && (
          <Tabs
            items={[
              {
                key: 'info',
                label: 'Basic & Contact',
                children: (
                  <Space direction="vertical" style={{ width: '100%' }}>
                    <Text><strong>Client ID:</strong> {viewingClient.clientId}</Text>
                    <Text><strong>Contact Person:</strong> {viewingClient.contactPerson}</Text>
                    <Text><strong>Email:</strong> {viewingClient.email}</Text>
                    <Text><strong>Phone:</strong> {viewingClient.mobileNumber}</Text>
                    <Text><strong>GSTIN:</strong> {viewingClient.gstNumber || '—'}</Text>
                    <Text><strong>Address:</strong> {viewingClient.billingAddress}</Text>
                  </Space>
                ),
              },
              {
                key: 'requirements',
                label: 'Requirements',
                children: (
                  <Space direction="vertical" style={{ width: '100%' }}>
                    <Button type="primary" size="small" icon={<Plus size={14} />} onClick={() => {
                      reqForm.resetFields();
                      reqForm.setFieldsValue({
                        requirementId: `REQ-${String(requirements.length + 1).padStart(4, '0')}`,
                        clientId: viewingClient.clientId,
                        priority: 'Medium',
                        status: 'Submitted',
                      });
                      setReqModalOpen(true);
                    }}>
                      Add Requirement
                    </Button>
                    <Table
                      size="small"
                      rowKey="requirementId"
                      dataSource={requirements.filter((r) => r.clientId === viewingClient.clientId)}
                      columns={[
                        { title: 'Req ID', dataIndex: 'requirementId' },
                        { title: 'Title', dataIndex: 'title' },
                        { title: 'Status', dataIndex: 'status', render: (s: string) => <Tag color={s === 'Client Approved' ? 'green' : 'blue'}>{s}</Tag> },
                        {
                          title: 'Action',
                          render: (_, r: RequirementItem) =>
                            r.status === 'Client Approved' ? (
                              <Button
                                type="link"
                                size="small"
                                onClick={() => {
                                  const newProj = {
                                    projectId: `PRJ-${String(projects.length + 1).padStart(4, '0')}`,
                                    projectName: r.title,
                                    clientId: r.clientId,
                                    clientName: r.clientName,
                                    description: r.description,
                                    projectValue: 100000,
                                    startDate: r.requestedDate || '2026-12-09',
                                    endDate: r.expectedDeliveryDate || '2026-12-31',
                                    priority: r.priority,
                                    projectStatus: 'Not Started' as const,
                                    paymentStatus: 'Pending' as const,
                                  };
                                  const next = [newProj, ...projects];
                                  setProjects(next);
                                  clientStore.saveProjects(next);
                                  message.success(`Converted ${r.requirementId} to Project ${newProj.projectId}`);
                                }}
                              >
                                Convert to Project
                              </Button>
                            ) : (
                              <Button
                                type="link"
                                size="small"
                                onClick={() => {
                                  const next = requirements.map((item) =>
                                    item.requirementId === r.requirementId ? { ...item, status: 'Client Approved' as const } : item
                                  );
                                  setRequirements(next);
                                  clientStore.saveRequirements(next);
                                  message.success('Requirement approved');
                                }}
                              >
                                Approve
                              </Button>
                            ),
                        },
                      ]}
                    />
                  </Space>
                ),
              },
              {
                key: 'projects',
                label: 'Associated Projects',
                children: (
                  <Table
                    size="small"
                    rowKey="projectId"
                    dataSource={projects.filter((p) => p.clientId === viewingClient.clientId)}
                    columns={[
                      { title: 'Project', dataIndex: 'projectName' },
                      { title: 'Value', dataIndex: 'projectValue', render: (v: number) => `₹${v.toLocaleString('en-IN')}` },
                      { title: 'Status', dataIndex: 'projectStatus' },
                    ]}
                  />
                ),
              },
              {
                key: 'payments',
                label: 'Payment History',
                children: (
                  <Table
                    size="small"
                    rowKey="paymentId"
                    dataSource={payments.filter((p) => p.clientId === viewingClient.clientId)}
                    columns={[
                      { title: 'Payment ID', dataIndex: 'paymentId' },
                      { title: 'Project', dataIndex: 'projectName' },
                      { title: 'Amount', dataIndex: 'amountReceived', render: (v: number) => `₹${v.toLocaleString('en-IN')}` },
                      { title: 'Date', dataIndex: 'paymentDate' },
                    ]}
                  />
                ),
              },
            ]}
          />
        )}
      </Drawer>

      <Modal
        title="Add Client Requirement"
        open={reqModalOpen}
        onCancel={() => setReqModalOpen(false)}
        onOk={() => reqForm.submit()}
      >
        <Form
          form={reqForm}
          layout="vertical"
          onFinish={(vals) => {
            const nextReq: RequirementItem = {
              ...vals,
              clientName: viewingClient?.clientName ?? '',
              requestedDate: '2026-12-09',
              expectedDeliveryDate: '2026-12-31',
              revision: 1,
            };
            const next = [nextReq, ...requirements];
            setRequirements(next);
            clientStore.saveRequirements(next);
            message.success('Requirement recorded');
            setReqModalOpen(false);
          }}
        >
          <Form.Item name="requirementId" label="Requirement ID"><Input disabled /></Form.Item>
          <Form.Item name="clientId" hidden><Input /></Form.Item>
          <Form.Item name="title" label="Requirement Title" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="category" label="Category" initialValue="Web / Cloud"><Input /></Form.Item>
          <Form.Item name="priority" label="Priority"><Select options={[{ value: 'Low', label: 'Low' }, { value: 'Medium', label: 'Medium' }, { value: 'High', label: 'High' }]} /></Form.Item>
          <Form.Item name="status" label="Status"><Select options={[{ value: 'Submitted', label: 'Submitted' }, { value: 'Internal Review', label: 'Internal Review' }, { value: 'Client Approved', label: 'Client Approved' }]} /></Form.Item>
          <Form.Item name="description" label="Detailed Requirements" rules={[{ required: true }]}><Input.TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ClientsMasterPage;
