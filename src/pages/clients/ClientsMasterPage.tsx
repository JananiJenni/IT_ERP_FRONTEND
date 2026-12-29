import React, { useEffect, useMemo, useState } from 'react';
import {
  clientRequirementService,
  type ClientRequirementRecord,
} from '../../services/clientRequirementService';
import dayjs from 'dayjs';
import { Alert, App as AntdApp, Card, Table, Button, Input, Select, Tag, Modal, Form, Space, Typography, Drawer, Tabs, Row, Col, Popconfirm, Radio, Divider, Dropdown } from 'antd';
import { Plus, Search, Eye, Edit, Trash2, Users, Phone, Mail, MoreVertical } from 'lucide-react';
import { clientStore, THEME, type ClientItem, type RequirementItem } from './clientStore';
import { clientService, type BackendClient } from '../../services/clientService';
import apiClient from '../../services/apiClient';
import { enquiryService, type BackendEnquiry } from '../../services/enquiryService';
import { ClientLifecycleHubPage } from './ClientLifecycleHubPage';

const { Title, Text } = Typography;

export const ClientsMasterPage: React.FC<{ defaultTab?: 'clients' | 'enquiries' }> = ({ defaultTab = 'clients' }) => {
  const { message } = AntdApp.useApp();
  const [activeTab, setActiveTab] = useState<'clients' | 'enquiries'>(defaultTab);
  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [clientUuidMap, setClientUuidMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [employees, setEmployees] = useState<Array<{ id: string; name: string; department?: string | null; designation?: string | null }>>([]);
  const [requirements, setRequirements] = useState<RequirementItem[]>([]);
  const [dbRequirements, setDbRequirements] = useState<ClientRequirementRecord[]>([]);
  const [reqLoading, setReqLoading] = useState(false);
  const [editingReqId, setEditingReqId] = useState<string | null>(null);
  const [projects, setProjects] = useState(() => clientStore.getProjects());
  const payments = clientStore.getPayments();
  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [reqForm] = Form.useForm();

  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientItem | null>(null);
  const [editingEnquiryId, setEditingEnquiryId] = useState<string | null>(null);
  const [leadStatusClient, setLeadStatusClient] = useState<ClientItem | null>(null);
  const [leadStatusValue, setLeadStatusValue] = useState<string>('Active');
  const [viewingClient, setViewingClient] = useState<ClientItem | null>(null);

  useEffect(() => {
    if (!viewingClient?.clientId) {
      setDbRequirements([]);
      return;
    }
    setReqLoading(true);
    clientRequirementService
      .getAll(viewingClient.clientId)
      .then((list) => setDbRequirements(list))
      .catch(() => message.error('Failed to load requirements'))
      .finally(() => setReqLoading(false));
  }, [viewingClient?.clientId]);
  const [clientEnquiries, setClientEnquiries] = useState<BackendEnquiry[]>([]);
  const [allEnquiries, setAllEnquiries] = useState<BackendEnquiry[]>([]);
  const [loadingClientEnquiries, setLoadingClientEnquiries] = useState(false);
  const [enqModalOpen, setEnqModalOpen] = useState(false);
  const [savingEnquiry, setSavingEnquiry] = useState(false);
  const [enqForm] = Form.useForm();
  const PENDING_CLIENT_KEY = 'pending_client_enquiry_registration';
  const [clientType, setClientType] = useState<'new' | 'existing'>('new');
  const [selectedExistingClientId, setSelectedExistingClientId] = useState<string | undefined>(undefined);
  const [pendingCreatedClient, setPendingCreatedClient] = useState<{
    id: string;
    name: string;
    contactPerson: string;
    email?: string;
    phone?: string;
  } | null>(() => {
    try {
      const raw = sessionStorage.getItem('pending_client_enquiry_registration');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [form] = Form.useForm<ClientItem & {
    relationshipManagerId?: string;
    enquirySubject?: string;
    enquirySource?: string;
    enquiryRequirements?: string;
    enquiryAssignedEmployeeId?: string;
    enquiryFollowUpDate?: string;
  }>();

  const savePendingClient = (
    data: { id: string; name: string; contactPerson: string; email?: string; phone?: string } | null,
  ) => {
    setPendingCreatedClient(data);
    try {
      if (data) {
        sessionStorage.setItem(PENDING_CLIENT_KEY, JSON.stringify(data));
      } else {
        sessionStorage.removeItem(PENDING_CLIENT_KEY);
      }
    } catch {
      // ignore storage errors
    }
  };

  const submitEnquiryForClient = async (
    clientUuid: string,
    clientInfo: { name: string; contactPerson?: string; email?: string; phone?: string },
    enquiryValues: {
      subject: string;
      source?: string;
      requirements?: string;
      assignedEmployeeId?: string;
      followUpDate?: string;
    },
  ) => {
    return enquiryService.create({
      clientId: clientUuid,
      prospectName: clientInfo.contactPerson || clientInfo.name,
      email: clientInfo.email || undefined,
      phone: clientInfo.phone || undefined,
      subject: enquiryValues.subject,
      requirements: enquiryValues.requirements,
      source: enquiryValues.source || 'Direct',
      assignedEmployeeId: enquiryValues.assignedEmployeeId || undefined,
      followUpDate: (() => {
        if (!enquiryValues.followUpDate) return undefined;
        const d = dayjs(enquiryValues.followUpDate, ['YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY']);
        return d.isValid() ? d.format('YYYY-MM-DD') : undefined;
      })(),
    });
  };

  const loadClientEnquiries = async (clientUuid: string) => {
    setLoadingClientEnquiries(true);
    try {
      const res = await enquiryService.getAll({ limit: 100 });
      const items = res.items || [];
      setAllEnquiries(items);
      setClientEnquiries(items.filter((e) => e.clientId === clientUuid));
    } catch {
      setClientEnquiries([]);
    } finally {
      setLoadingClientEnquiries(false);
    }
  };

  useEffect(() => {
    if (viewingClient) {
      const uuid = clientUuidMap[viewingClient.clientId] || viewingClient.clientId;
      void loadClientEnquiries(uuid);
    } else {
      setClientEnquiries([]);
    }
  }, [viewingClient, clientUuidMap]);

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
    relationshipManagerId: c.relationshipManagerId || undefined,
    relationshipManager: c.relationshipManager
      ? `${c.relationshipManager.firstName} ${c.relationshipManager.lastName}`.trim()
      : '',
    clientStatus: (c.status as ClientItem['clientStatus']) || 'Active',
    createdAt: new Date().toISOString(),
    totalProjects: Number((c as any).totalProjects ?? 0),
    businessValue: Number((c as any).businessValue ?? 0),
    outstanding: Number((c as any).outstanding ?? 0),
  } as ClientItem);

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
    void enquiryService.getAll({ limit: 100 }).then((r) => setAllEnquiries(r.items || [])).catch(() => {});
    const loadAllActiveEmployees = async () => {
      try {
        const res = await apiClient.get<
          Array<{
            id: string;
            name?: string;
            firstName?: string;
            lastName?: string;
            department?: { name?: string | null } | null;
            designation?: { name?: string | null } | null;
          }>
        >('/employees/options');
        const list = Array.isArray(res.data) ? res.data : [];
        setEmployees(
          list.map((e) => ({
            id: e.id,
            name: e.name || `${e.firstName || ''} ${e.lastName || ''}`.trim(),
            department: e.department?.name || null,
            designation: e.designation?.name || null,
          })),
        );
      } catch (err: any) {
        message.error(err?.response?.data?.message || err?.message || 'Failed to load active employees');
      }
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
      const totalProjects = Number((c as any).totalProjects ?? 0);
      const totalValue = Number((c as any).businessValue ?? 0);
      const outstanding = Number((c as any).outstanding ?? 0);
      return {
        ...c,
        totalProjects,
        totalValue,
        outstanding,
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
    setClientType('new');
    setSelectedExistingClientId(undefined);
    form.resetFields();
    form.setFieldsValue({
      clientId: `CL-${String(clients.length + 1).padStart(4, '0')}`,
      country: 'India',
      clientStatus: 'Active',
      enquirySource: 'Direct',
    });
    setModalOpen(true);
  };

  const openEditModal = (record: ClientItem & { relationshipManagerId?: string }) => {
    setEditingClient(record);
    const uuid = clientUuidMap[record.clientId] || record.clientId;
    const latestEnq = allEnquiries.find((e) => e.clientId === uuid);
    setEditingEnquiryId(latestEnq?.id || null);
    form.setFieldsValue({
      ...record,
      relationshipManagerId: record.relationshipManagerId || undefined,
      enquirySubject: latestEnq?.subject || '',
      enquirySource: latestEnq?.source || 'Direct',
      enquiryAssignedEmployeeId: latestEnq?.assignedEmployeeId || undefined,
      enquiryFollowUpDate: latestEnq?.followUpDate ? latestEnq.followUpDate.split('T')[0] : undefined,
      enquiryRequirements: latestEnq?.requirements || '',
    });
    setModalOpen(true);
    setTimeout(() => {
      void form.validateFields().catch(() => {});
    }, 0);
    void enquiryService.getAll({ limit: 100 }).then((res) => {
      const items = res.items || [];
      setAllEnquiries(items);
      const freshEnq = items.find((e) => e.clientId === uuid);
      if (freshEnq) {
        setEditingEnquiryId(freshEnq.id);
        form.setFieldsValue({
          enquirySubject: freshEnq.subject || '',
          enquirySource: freshEnq.source || 'Direct',
          enquiryAssignedEmployeeId: freshEnq.assignedEmployeeId || undefined,
          enquiryFollowUpDate: freshEnq.followUpDate ? freshEnq.followUpDate.split('T')[0] : undefined,
          enquiryRequirements: freshEnq.requirements || '',
        });
      }
    }).catch(() => {});
  };

  const handleSave = async (values: ClientItem & {
    relationshipManagerId?: string;
    enquirySubject?: string;
    enquirySource?: string;
    enquiryRequirements?: string;
    enquiryAssignedEmployeeId?: string;
    enquiryFollowUpDate?: string;
  }) => {
    setSaving(true);
    try {
      if (editingClient) {
        const payload = {
          name: values.clientName?.trim(),
          contactPerson: values.contactPerson?.trim(),
          email: values.email?.trim(),
          phone: values.mobileNumber?.trim(),
          gstNumber: values.gstNumber?.trim().toUpperCase() || undefined,
          panNumber: values.panNumber?.trim().toUpperCase() || undefined,
          category: values.category,
          address: values.billingAddress?.trim(),
          city: values.city?.trim(),
          state: values.state?.trim(),
          country: values.country?.trim() || 'India',
          pincode: values.pincode?.trim(),
          relationshipManagerId: values.relationshipManagerId ?? null,
          status: values.clientStatus || 'Active',
        };
        const uuid = clientUuidMap[editingClient.clientId] || editingClient.clientId;
        await clientService.update(uuid, payload);
        if (editingEnquiryId) {
          await enquiryService.update(editingEnquiryId, {
            subject: values.enquirySubject,
            source: values.enquirySource,
            requirements: values.enquiryRequirements,
            assignedEmployeeId: values.enquiryAssignedEmployeeId || undefined,
            followUpDate: values.enquiryFollowUpDate || undefined,
          });
        } else if (values.enquirySubject) {
          await submitEnquiryForClient(
            uuid,
            {
              name: values.clientName,
              contactPerson: values.contactPerson,
              email: values.email,
              phone: values.mobileNumber,
            },
            {
              subject: values.enquirySubject,
              source: values.enquirySource,
              requirements: values.enquiryRequirements,
              assignedEmployeeId: values.enquiryAssignedEmployeeId,
              followUpDate: values.enquiryFollowUpDate,
            },
          );
        }
        message.success('Client and Enquiry updated');
        setModalOpen(false);
        await loadClients();
        void enquiryService.getAll({ limit: 100 }).then((r) => setAllEnquiries(r.items || [])).catch(() => {});
        return;
      }

      if (clientType === 'existing') {
        if (!selectedExistingClientId) {
          message.error('Please select an existing client');
          return;
        }
        const existing = clients.find(
          (c) => (clientUuidMap[c.clientId] || c.clientId) === selectedExistingClientId,
        );
        await submitEnquiryForClient(
          selectedExistingClientId,
          {
            name: existing?.clientName || 'Client',
            contactPerson: existing?.contactPerson,
            email: existing?.email,
            phone: existing?.mobileNumber,
          },
          {
            subject: values.enquirySubject || '',
            source: values.enquirySource,
            requirements: values.enquiryRequirements,
            assignedEmployeeId: values.enquiryAssignedEmployeeId,
            followUpDate: values.enquiryFollowUpDate,
          },
        );
        message.success('Enquiry created for existing client');
        setModalOpen(false);
        await loadClients();
        return;
      }

        const created = await clientService.create({
          name: values.clientName?.trim(),
          contactPerson: values.contactPerson?.trim(),
          email: values.email?.trim(),
          phone: values.mobileNumber?.trim(),
          gstNumber: values.gstNumber?.trim().toUpperCase() || undefined,
          panNumber: values.panNumber?.trim().toUpperCase() || undefined,
          category: values.category,
          address: values.billingAddress?.trim(),
          city: values.city?.trim(),
          state: values.state?.trim(),
          country: values.country?.trim() || 'India',
          pincode: values.pincode?.trim(),
          relationshipManagerId: values.relationshipManagerId || undefined,
          status: values.clientStatus || 'Active',
        });
        savePendingClient(null);
        if (created) {
          message.success('Client registered successfully');
        }
        setModalOpen(false);
        await loadClients();
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Failed to save client');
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
              background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)',
            }}
          >
            <Users size={22} color="#FFFFFF" />
          </div>
          <div>
            <Title level={3} style={{ margin: 0, color: '#1E1B4B', fontWeight: 700 }}>Client Management</Title>
            <Text style={{ color: '#64748B', fontSize: 13 }}>Manage enterprise clients and enquiries</Text>
          </div>
        </div>
        {activeTab === 'clients' && (
        <Button
          type="primary"
          icon={<Plus size={16} />}
          onClick={openCreateModal}
          style={{
            background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
            border: 'none',
            borderRadius: 10,
            height: 40,
            fontWeight: 600,
            boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)',
          }}
        >
          Add Client
        </Button>
        )}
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
          scroll={{ x: 1850 }}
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
            { title: 'Client ID', dataIndex: 'clientId', key: 'clientId', width: 110, render: (v: string) => <Text strong>{v}</Text> },
            { title: 'Client Name', dataIndex: 'clientName', key: 'clientName', width: 160, render: (v: string) => <Text strong style={{ color: '#1E1B4B' }}>{v}</Text> },
            { title: 'Contact Person', dataIndex: 'contactPerson', key: 'contactPerson', width: 150 },
            {
              title: 'Phone',
              dataIndex: 'mobileNumber',
              key: 'mobileNumber',
              width: 140,
              render: (v: string) => (
                <Space size={6}><Phone size={13} color="#6D28D9" /><span>{v}</span></Space>
              ),
            },
            {
              title: 'Email',
              dataIndex: 'email',
              key: 'email',
              width: 230,
              ellipsis: true,
              render: (v: string) => (
                <Space size={6} style={{ maxWidth: '100%' }}>
                  <Mail size={13} color="#6D28D9" style={{ flexShrink: 0 }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'inline-block', maxWidth: 185 }}>{v}</span>
                </Space>
              ),
            },
            {
              title: 'Relationship Manager',
              dataIndex: 'relationshipManager',
              key: 'relationshipManager',
              render: (v: string) => v || '—',
            },
            {
              title: 'Projects',
              dataIndex: 'totalProjects',
              key: 'totalProjects',
              width: 90,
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
              width: 90,
              render: (_, record) => (
                <Dropdown
                  trigger={['click']}
                  menu={{
                    items: [
                      {
                        key: 'edit',
                        label: 'Edit',
                        onClick: () => openEditModal(record),
                      },
                      {
                        key: 'view',
                        label: 'View Details',
                        onClick: () => setViewingClient(record),
                      },
                      { type: 'divider' },
                      {
                        key: 'delete',
                        label: 'Delete',
                        danger: true,
                        onClick: () => {
                          Modal.confirm({
                            title: 'Delete this client?',
                            okText: 'Delete',
                            okButtonProps: { danger: true },
                            onOk: () => handleDelete(record.clientId),
                          });
                        },
                      },
                    ],
                  }}
                >
                  <Button type="text" size="small" icon={<MoreVertical size={16} />} />
                </Dropdown>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        forceRender
        title={editingClient ? 'Edit Client' : 'Register Client'}
        open={modalOpen}
        confirmLoading={saving}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        okText={editingClient ? 'Update' : 'Save'}
        width={760}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          {!editingClient && pendingCreatedClient && (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 16 }}
              message={`Pending Enquiry for newly created Client "${pendingCreatedClient.name}"`}
              description="Client was already saved. Submitting will retry Enquiry creation only without creating a duplicate Client."
              action={
                <Button size="small" onClick={() => savePendingClient(null)}>
                  Discard
                </Button>
              }
            />
          )}

          {!pendingCreatedClient ? (
            <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="clientId" label="Client ID" rules={[{ required: true, message: 'Client ID is required' }]}>
                <Input disabled />
              </Form.Item>
            </Col>
            <Col span={16}>
              <Form.Item
                name="clientName"
                label="Client / Company Name"
                rules={[{ required: true, whitespace: true, message: 'Company Name is required' }]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="contactPerson"
                label="Contact Person"
                rules={[{ required: true, whitespace: true, message: 'Contact Person is required' }]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="mobileNumber"
                label="Mobile Number"
                rules={[
                  { required: true, whitespace: true, message: 'Mobile Number is required' },
                  {
                    validator: (_, val) => {
                      const trimmed = typeof val === 'string' ? val.trim() : '';
                      if (!trimmed || /^\d{10}$/.test(trimmed)) return Promise.resolve();
                      return Promise.reject(new Error('Mobile number must be 10 digits'));
                    },
                  },
                ]}
              >
                <Input maxLength={15} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="email"
                label="Email Address"
                rules={[
                  { required: true, whitespace: true, message: 'Email Address is required' },
                  {
                    validator: (_, val) => {
                      const trimmed = typeof val === 'string' ? val.trim() : '';
                      if (!trimmed || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return Promise.resolve();
                      return Promise.reject(new Error('Please enter a valid Email address'));
                    },
                  },
                ]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="gstNumber"
                label="GST Number"
                rules={[
                  {
                    validator: (_, val) => {
                      const trimmed = typeof val === 'string' ? val.trim().toUpperCase() : '';
                      if (!trimmed || /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(trimmed)) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('Invalid GST format (e.g. 22AAAAA0000A1Z5)'));
                    },
                  },
                ]}
              >
                <Input maxLength={15} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="panNumber"
                label="PAN Number"
                rules={[
                  {
                    validator: (_, val) => {
                      const trimmed = typeof val === 'string' ? val.trim().toUpperCase() : '';
                      if (!trimmed || /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(trimmed)) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('Invalid PAN format (e.g. ABCDE1234F)'));
                    },
                  },
                ]}
              >
                <Input maxLength={10} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="category"
                label="Client Category"
                rules={[{ required: true, message: 'Client Category is required' }]}
              >
                <Select options={[{ value: 'Enterprise', label: 'Enterprise' }, { value: 'Mid-Market', label: 'Mid-Market' }, { value: 'Startup', label: 'Startup' }]} />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item
                name="billingAddress"
                label="Billing Address"
                rules={[{ required: true, whitespace: true, message: 'Billing Address is required' }]}
              >
                <Input.TextArea rows={2} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="city"
                label="City"
                rules={[{ required: true, whitespace: true, message: 'City is required' }]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="state"
                label="State"
                rules={[{ required: true, whitespace: true, message: 'State is required' }]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="country"
                label="Country"
                rules={[{ required: true, whitespace: true, message: 'Country is required' }]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="pincode"
                label="Pincode"
                dependencies={['country']}
                rules={[
                  { required: true, whitespace: true, message: 'Pincode is required' },
                  ({ getFieldValue }) => ({
                    validator(_, val) {
                      const trimmed = typeof val === 'string' ? val.trim() : '';
                      const countryVal = String(getFieldValue('country') || 'India').trim().toLowerCase();
                      if (!trimmed) return Promise.resolve();
                      if (countryVal === 'india' && !/^\d{6}$/.test(trimmed)) {
                        return Promise.reject(new Error('Pincode must be 6 digits for India'));
                      }
                      return Promise.resolve();
                    },
                  }),
                ]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="relationshipManagerId" label="Relationship Manager">
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select relationship manager"
                  filterOption={(input, option) =>
                    String(option?.label ?? '').toLowerCase().includes(input.trim().toLowerCase())
                  }
                  options={employees.map((e) => {
                    const roleOrDept = e.designation || e.department;
                    return {
                      value: e.id,
                      label: roleOrDept ? `${e.name} (${roleOrDept})` : e.name,
                    };
                  })}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="clientStatus"
                label="Client Status"
                rules={[{ required: true, message: 'Client Status is required' }]}
              >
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
          ) : null}
        </Form>
      </Modal>

      <Drawer
        title={viewingClient ? `Client Profile – ${viewingClient.clientName}` : 'Client Profile'}
        open={!!viewingClient}
        onClose={() => setViewingClient(null)}
        size={600}
      >
        {viewingClient && (
          <Tabs
            items={[
              {
                key: 'info',
                label: 'Basic & Contact',
                children: (
                  <Space orientation="vertical" style={{ width: '100%' }}>
                    <Text><strong>Client ID:</strong> {viewingClient.clientId}</Text>
                    <Text><strong>Contact Person:</strong> {viewingClient.contactPerson}</Text>
                    <Text><strong>Email:</strong> {viewingClient.email}</Text>
                    <Text><strong>Phone:</strong> {viewingClient.mobileNumber}</Text>
                    <Text><strong>GSTIN:</strong> {viewingClient.gstNumber || '—'}</Text>
                    <Text><strong>Relationship Manager:</strong> {viewingClient.relationshipManager || '—'}</Text>
                    <Text><strong>Address:</strong> {viewingClient.billingAddress}</Text>
                  </Space>
                ),
              },
              {
                key: 'enquiries',
                label: `Enquiries (${clientEnquiries.length})`,
                children: (
                  <Space orientation="vertical" style={{ width: '100%' }}>
                    <Button
                      type="primary"
                      size="small"
                      icon={<Plus size={14} />}
                      onClick={() => {
                        enqForm.resetFields();
                        setEnqModalOpen(true);
                      }}
                    >
                      Add Enquiry
                    </Button>
                    <Table
                      size="small"
                      rowKey="id"
                      loading={loadingClientEnquiries}
                      dataSource={clientEnquiries}
                      pagination={{ pageSize: 5 }}
                      columns={[
                        { title: 'Enquiry ID', dataIndex: 'code', render: (c: string | null, r: BackendEnquiry) => c || r.id.slice(0, 8) },
                        { title: 'Subject', dataIndex: 'subject' },
                        { title: 'Date', dataIndex: 'createdAt', render: (d: string) => d ? d.split('T')[0] : '—' },
                        { title: 'Status', dataIndex: 'status', render: (s: string) => <Tag color={s === 'CONVERTED' ? 'green' : s === 'IN_PROGRESS' ? 'purple' : 'blue'}>{s}</Tag> },
                        {
                          title: 'Action',
                          render: (_: unknown, r: BackendEnquiry) =>
                            r.status === 'NEW' ? (
                              <Button
                                size="small"
                                type="link"
                                onClick={async () => {
                                  try {
                                    await enquiryService.convertToProject(r.id);
                                    message.success(`Enquiry ${r.code || ''} moved to Follow-ups & Communication`);
                                    const uuid = clientUuidMap[viewingClient.clientId] || viewingClient.clientId;
                                    await loadClientEnquiries(uuid);
                                  } catch {
                                    message.error('Failed to convert enquiry');
                                  }
                                }}
                              >
                                Convert to Project
                              </Button>
                            ) : (
                              <Text type="secondary" style={{ fontSize: 12 }}>—</Text>
                            ),
                        },
                      ]}
                    />
                  </Space>
                ),
              },
              {
                key: 'requirements',
                label: 'Requirements',
                children: (
                  <Space orientation="vertical" style={{ width: '100%' }}>
                    <Button type="primary" size="small" icon={<Plus size={14} />} onClick={() => {
                      setEditingReqId(null);
                      reqForm.resetFields();
                      reqForm.setFieldsValue({
                        clientId: viewingClient.clientId,
                        priority: 'Medium',
                        status: 'Open',
                      });
                      setReqModalOpen(true);
                    }}>
                      Add Requirement
                    </Button>
                    <Table
                      size="small"
                      loading={reqLoading}
                      rowKey="id"
                      dataSource={dbRequirements}
                      columns={[
                        { title: 'Req ID', dataIndex: 'requirementId' },
                        { title: 'Title', dataIndex: 'title' },
                        { title: 'Priority', dataIndex: 'priority' },
                        { title: 'Status', dataIndex: 'status', render: (s: string) => <Tag color={s === 'Approved' ? 'green' : 'blue'}>{s}</Tag> },
                        {
                          title: 'Action',
                          render: (_: any, r: ClientRequirementRecord) => (
                            <Space size={4}>
                              <Button
                                type="link"
                                size="small"
                                onClick={() => {
                                  setEditingReqId(r.id);
                                  reqForm.setFieldsValue({
                                    requirementId: r.requirementId,
                                    clientId: r.clientId,
                                    title: r.title,
                                    description: r.description,
                                    priority: r.priority,
                                    status: r.status,
                                  });
                                  setReqModalOpen(true);
                                }}
                              >
                                Edit
                              </Button>
                              {r.status !== 'Approved' && (
                                <Button
                                  type="link"
                                  size="small"
                                  onClick={async () => {
                                    try {
                                      await clientRequirementService.update(r.id, { status: 'Approved' });
                                      message.success('Requirement approved');
                                      const list = await clientRequirementService.getAll(viewingClient.clientId);
                                      setDbRequirements(list);
                                    } catch {
                                      message.error('Failed to approve requirement');
                                    }
                                  }}
                                >
                                  Approve
                                </Button>
                              )}
                              <Popconfirm
                                title="Delete this requirement?"
                                onConfirm={async () => {
                                  try {
                                    await clientRequirementService.remove(r.id);
                                    message.success('Requirement deleted');
                                    const list = await clientRequirementService.getAll(viewingClient.clientId);
                                    setDbRequirements(list);
                                  } catch {
                                    message.error('Failed to delete requirement');
                                  }
                                }}
                                okText="Delete"
                              >
                                <Button type="link" size="small" danger>Delete</Button>
                              </Popconfirm>
                            </Space>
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

      <Modal
        forceRender
        title={`Add Enquiry – ${viewingClient?.clientName || ''}`}
        open={enqModalOpen}
        confirmLoading={savingEnquiry}
        onCancel={() => setEnqModalOpen(false)}
        onOk={() => enqForm.submit()}
      >
        <Form
          form={enqForm}
          layout="vertical"
          onFinish={async (vals) => {
            if (!viewingClient) return;
            setSavingEnquiry(true);
            try {
              const clientUuid = clientUuidMap[viewingClient.clientId] || viewingClient.clientId;
              await submitEnquiryForClient(
                clientUuid,
                {
                  name: viewingClient.clientName,
                  contactPerson: viewingClient.contactPerson,
                  email: viewingClient.email,
                  phone: viewingClient.mobileNumber,
                },
                {
                  subject: vals.subject,
                  source: vals.source,
                  requirements: vals.requirements,
                },
              );
              message.success('Enquiry created');
              setEnqModalOpen(false);
              await loadClientEnquiries(clientUuid);
            } catch {
              message.error('Failed to create enquiry');
            } finally {
              setSavingEnquiry(false);
            }
          }}
        >
          <Form.Item name="subject" label="Enquiry Subject / Title" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="source" label="Source" initialValue="Direct">
            <Select options={['Direct', 'Website', 'Referral', 'Email', 'Phone'].map((s) => ({ value: s, label: s }))} />
          </Form.Item>
          <Form.Item name="requirements" label="Requirements">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>
      <Modal
        title={`Change Lead Status – ${leadStatusClient?.clientName || ''}`}
        open={!!leadStatusClient}
        onCancel={() => setLeadStatusClient(null)}
        onOk={async () => {
          if (!leadStatusClient) return;
          try {
            const uuid = clientUuidMap[leadStatusClient.clientId] || leadStatusClient.clientId;
            await clientService.updateStatus(uuid, leadStatusValue);
            message.success('Lead status updated');
            setLeadStatusClient(null);
            await loadClients();
          } catch {
            message.error('Failed to update lead status');
          }
        }}
      >
        <Select
          style={{ width: '100%' }}
          value={leadStatusValue}
          onChange={setLeadStatusValue}
          options={[
            { value: 'Enquiry', label: 'Enquiry' },
            { value: 'Converted', label: 'Converted' },
            { value: 'Active', label: 'Active' },
            { value: 'On Hold', label: 'On Hold' },
            { value: 'Inactive', label: 'Inactive' },
          ]}
        />
      </Modal>
    </div>
  );
};

export default ClientsMasterPage;
