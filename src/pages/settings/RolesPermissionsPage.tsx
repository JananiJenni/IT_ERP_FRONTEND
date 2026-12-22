import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  App,
  Avatar,
  Button,
  Card,
  Checkbox,
  Col,
  Descriptions,
  Drawer,
  Empty,
  Form,
  Input,
  Modal,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CheckSquare,
  Copy,
  Edit3,
  Eye,
  Lock,
  Plus,
  Power,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  ERP_PERMISSION_MODULES,
  roleService,
  type ModulePermission,
  type PermissionAction,
  type RoleRecord,
} from '../../services/roleService';
import '../reports/ReportsAnalyticsPage.css';

const { Title, Text } = Typography;

const ACTIONS: PermissionAction[] = ['view', 'create', 'edit', 'delete', 'approve', 'export'];

const createBlankPermissions = (): ModulePermission[] =>
  ERP_PERMISSION_MODULES.map((m) => ({
    ...m,
    view: false,
    create: false,
    edit: false,
    delete: false,
    approve: false,
    export: false,
  }));

const countGrantedPermissions = (perms: ModulePermission[]): number =>
  perms.reduce(
    (sum, p) => sum + ACTIONS.filter((a) => p[a]).length,
    0,
  );

export const RolesPermissionsPage: React.FC = () => {
  const { message } = App.useApp();
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [dataSourceMode, setDataSourceMode] = useState<'api' | 'local'>('local');
  const [searchText, setSearchText] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');

  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [editingRole, setEditingRole] = useState<RoleRecord | null>(null);
  const [viewingRole, setViewingRole] = useState<RoleRecord | null>(null);
  const [draftPerms, setDraftPerms] = useState<ModulePermission[]>(createBlankPermissions);
  const [saving, setSaving] = useState<boolean>(false);
  const [form] = Form.useForm();

  const loadRoles = async () => {
    setLoading(true);
    try {
      const { roles: loaded, source } = await roleService.listRoles();
      setRoles(loaded);
      setDataSourceMode(source);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to load roles';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRoles();
  }, []);

  const filteredRoles = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return roles.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (q && !r.name.toLowerCase().includes(q) && !r.description.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [roles, searchText, statusFilter]);

  const kpis = useMemo(() => {
    const totalRoles = roles.length;
    const activeRoles = roles.filter((r) => r.status === 'Active').length;
    const totalPermissions = ERP_PERMISSION_MODULES.length * ACTIONS.length;
    const uniqueUsers = new Set(roles.flatMap((r) => r.assignedUsers)).size;
    return { totalRoles, activeRoles, totalPermissions, uniqueUsers };
  }, [roles]);

  const openCreateDrawer = () => {
    setEditingRole(null);
    form.resetFields();
    form.setFieldsValue({ status: 'Active', assignedUsers: [] });
    setDraftPerms(createBlankPermissions());
    setDrawerOpen(true);
  };

  const openEditDrawer = (role: RoleRecord) => {
    if (role.isSuperAdmin) {
      message.info('Super Admin role is system-protected and cannot be modified.');
      return;
    }
    setEditingRole(role);
    form.setFieldsValue({
      name: role.name,
      description: role.description,
      status: role.status,
      assignedUsers: role.assignedUsers,
    });
    const merged = ERP_PERMISSION_MODULES.map((m) => {
      const existing = role.permissions.find((p) => p.moduleKey === m.moduleKey);
      return existing ? { ...existing } : { ...m, view: false, create: false, edit: false, delete: false, approve: false, export: false };
    });
    setDraftPerms(merged);
    setDrawerOpen(true);
  };

  const handleToggleCell = (moduleKey: string, action: PermissionAction, checked: boolean) => {
    setDraftPerms((prev) =>
      prev.map((row) => {
        if (row.moduleKey !== moduleKey) return row;
        const next = { ...row, [action]: checked };
        if (action !== 'view' && checked) next.view = true;
        if (action === 'view' && !checked) {
          next.create = false;
          next.edit = false;
          next.delete = false;
          next.approve = false;
          next.export = false;
        }
        return next;
      }),
    );
  };

  const handleToggleRowAll = (moduleKey: string, checked: boolean) => {
    setDraftPerms((prev) =>
      prev.map((row) =>
        row.moduleKey === moduleKey
          ? { ...row, view: checked, create: checked, edit: checked, delete: checked, approve: checked, export: checked }
          : row,
      ),
    );
  };

  const handleSelectAll = (checked: boolean) => {
    setDraftPerms((prev) =>
      prev.map((row) => ({
        ...row,
        view: checked,
        create: checked,
        edit: checked,
        delete: checked,
        approve: checked,
        export: checked,
      })),
    );
  };

  const handleSaveRole = async () => {
    try {
      const vals = await form.validateFields();
      const trimmedName = String(vals.name).trim();
      const isNameChanged = !editingRole || trimmedName !== editingRole.name;
      const duplicate =
        isNameChanged &&
        roles.some(
          (r) => r.name.trim().toLowerCase() === trimmedName.toLowerCase() && r.id !== editingRole?.id,
        );
      if (duplicate) {
        message.error('A role with this name already exists.');
        return;
      }
      setSaving(true);
      if (editingRole) {
        const updated: RoleRecord = {
          ...editingRole,
          name: vals.name.trim(),
          description: vals.description?.trim() || '',
          status: vals.status,
          assignedUsers: vals.assignedUsers || [],
          permissions: draftPerms,
        };
        const { role: saved } = await roleService.updateRole(updated);
        setRoles((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
        message.success(`Role "${saved.name}" updated`);
      } else {
        const { role: created } = await roleService.createRole({
          name: vals.name.trim(),
          description: vals.description?.trim() || '',
          status: vals.status,
          isSystem: false,
          assignedUsers: vals.assignedUsers || [],
          permissions: draftPerms,
        });
        setRoles((prev) => [created, ...prev]);
        message.success(`Role "${created.name}" created`);
      }
      setDrawerOpen(false);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message;
      if (msg) message.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (role: RoleRecord) => {
    try {
      const { role: created } = await roleService.createRole({
        name: `${role.name} (Copy)`,
        description: role.description,
        status: 'Active',
        isSystem: false,
        assignedUsers: [],
        permissions: role.permissions.map((p) => ({ ...p })),
      });
      setRoles((prev) => [created, ...prev]);
      message.success(`Duplicated "${role.name}" as "${created.name}"`);
    } catch (err: unknown) {
      message.error((err as { message?: string })?.message || 'Failed to duplicate role');
    }
  };

  const handleToggleStatus = async (role: RoleRecord) => {
    if (role.isSuperAdmin) {
      message.warning('Super Admin cannot be deactivated.');
      return;
    }
    const nextStatus: 'Active' | 'Inactive' = role.status === 'Active' ? 'Inactive' : 'Active';
    try {
      const { role: saved } = await roleService.updateRole({ ...role, status: nextStatus });
      setRoles((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
      message.success(`Role "${saved.name}" is now ${nextStatus}`);
    } catch (err: unknown) {
      message.error((err as { message?: string })?.message || 'Failed to update role status');
    }
  };

  const handleDelete = (role: RoleRecord) => {
    if (role.isSuperAdmin || role.isSystem) {
      message.warning('System-critical roles cannot be deleted.');
      return;
    }
    Modal.confirm({
      title: `Delete role "${role.name}"?`,
      content: 'Users assigned to this role will lose these custom permissions.',
      okText: 'Delete Role',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await roleService.deleteRole(role.id);
          setRoles((prev) => prev.filter((r) => r.id !== role.id));
          message.success(`Role "${role.name}" deleted`);
        } catch (err: unknown) {
          message.error((err as { message?: string })?.message || 'Failed to delete role');
        }
      },
    });
  };

  const columns: ColumnsType<RoleRecord> = [
    {
      title: 'Role Name',
      dataIndex: 'name',
      key: 'name',
      width: 240,
      sorter: (a, b) => a.name.localeCompare(b.name),
      render: (name: string, rec) => (
        <Space size={6} style={{ whiteSpace: 'nowrap' }}>
          <Text strong style={{ color: '#0b1b3f', whiteSpace: 'nowrap' }}>{name}</Text>
          {rec.isSuperAdmin && (
            <Tag color="blue" icon={<Lock size={11} style={{ marginRight: 4 }} />}>
              Protected
            </Tag>
          )}
          {!rec.isSuperAdmin && rec.isSystem && <Tag color="geekblue">System</Tag>}
        </Space>
      ),
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      width: 280,
      ellipsis: true,
    },
    {
      title: 'Assigned Users',
      dataIndex: 'assignedUsers',
      key: 'assignedUsers',
      width: 160,
      render: (users: string[]) => (
        <Space size={6} style={{ whiteSpace: 'nowrap' }}>
          <Avatar.Group max={{ count: 3, style: { backgroundColor: '#2f5bea', color: '#fff' } }} size="small">
            {users.map((u, idx) => (
              <Tooltip title={u} key={`${u}-${idx}`}>
                <Avatar style={{ backgroundColor: '#0b1b3f' }}>{u.slice(0, 2).toUpperCase()}</Avatar>
              </Tooltip>
            ))}
          </Avatar.Group>
          <Text type="secondary" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{users.length} users</Text>
        </Space>
      ),
    },
    {
      title: 'Permissions Count',
      key: 'permsCount',
      width: 160,
      sorter: (a, b) => countGrantedPermissions(a.permissions) - countGrantedPermissions(b.permissions),
      render: (_, rec) => (
        <Tag color="blue" style={{ whiteSpace: 'nowrap' }}>{countGrantedPermissions(rec.permissions)} / {kpis.totalPermissions}</Tag>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (s: string) => <Tag color={s === 'Active' ? 'green' : 'default'}>{s}</Tag>,
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 210,
      render: (_, rec) => (
        <Space size={4}>
          <Tooltip title="View Details">
            <Button type="text" size="small" icon={<Eye size={14} />} onClick={() => setViewingRole(rec)} />
          </Tooltip>
          <Tooltip title={rec.isSuperAdmin ? 'Protected Role' : 'Edit Role & Permissions'}>
            <Button type="text" size="small" disabled={rec.isSuperAdmin} icon={<Edit3 size={14} />} onClick={() => openEditDrawer(rec)} />
          </Tooltip>
          <Tooltip title="Duplicate Role">
            <Button type="text" size="small" icon={<Copy size={14} />} onClick={() => void handleDuplicate(rec)} />
          </Tooltip>
          <Tooltip title={rec.status === 'Active' ? 'Deactivate' : 'Activate'}>
            <Button
              type="text"
              size="small"
              disabled={rec.isSuperAdmin}
              icon={<Power size={14} />}
              onClick={() => void handleToggleStatus(rec)}
            />
          </Tooltip>
          <Tooltip title={rec.isSystem ? 'System role cannot be deleted' : 'Delete Role'}>
            <Button
              type="text"
              size="small"
              danger
              disabled={rec.isSystem || rec.isSuperAdmin}
              icon={<Trash2 size={14} />}
              onClick={() => handleDelete(rec)}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div className="reports-module">
      <div className="reports-hero">
        <div>
          <div className="reports-hero__eyebrow">SETTINGS / ACCESS CONTROL</div>
          <Title level={2} className="reports-hero__title">Roles &amp; Permissions</Title>
          <div className="reports-hero__subtitle">
            Manage enterprise RBAC roles, module-level access matrices, and user role assignments.
          </div>
        </div>
        <Space className="reports-hero__actions">
          <Button type="primary" icon={<Plus size={15} />} onClick={openCreateDrawer}>
            Add Role
          </Button>
        </Space>
      </div>

      {dataSourceMode === 'local' && (
        <Alert
          type="info"
          showIcon
          title="Frontend RBAC Mode"
          description="No backend API server detected in this workspace. Role updates are persisted locally and immediately drive sidebar module visibility."
          style={{ borderRadius: 12 }}
        />
      )}

      <Row gutter={[14, 14]}>
        <Col xs={24} sm={12} lg={6}>
          <Card variant='borderless' className="reports-kpi-card">
            <Space style={{ width: '100%', justifyContent: 'space-between' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Total Roles</Text>
                <Title level={3} style={{ margin: '4px 0 0', color: '#0b1b3f' }}>{kpis.totalRoles}</Title>
              </div>
              <div className="reports-kpi-card__icon" style={{ color: '#2f5bea' }}><Shield size={18} /></div>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant='borderless' className="reports-kpi-card">
            <Space style={{ width: '100%', justifyContent: 'space-between' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Active Roles</Text>
                <Title level={3} style={{ margin: '4px 0 0', color: '#16a34a' }}>{kpis.activeRoles}</Title>
              </div>
              <div className="reports-kpi-card__icon" style={{ color: '#16a34a' }}><ShieldCheck size={18} /></div>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant='borderless' className="reports-kpi-card">
            <Space style={{ width: '100%', justifyContent: 'space-between' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Total Permissions</Text>
                <Title level={3} style={{ margin: '4px 0 0', color: '#0b1b3f' }}>{kpis.totalPermissions}</Title>
              </div>
              <div className="reports-kpi-card__icon" style={{ color: '#4f46e5' }}><CheckSquare size={18} /></div>
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card variant='borderless' className="reports-kpi-card">
            <Space style={{ width: '100%', justifyContent: 'space-between' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>Total Assigned Users</Text>
                <Title level={3} style={{ margin: '4px 0 0', color: '#2f5bea' }}>{kpis.uniqueUsers}</Title>
              </div>
              <div className="reports-kpi-card__icon" style={{ color: '#0891b2' }}><Users size={18} /></div>
            </Space>
          </Card>
        </Col>
      </Row>

      <div className="reports-filter-bar">
        <Space wrap size="middle">
          <Input
            allowClear
            prefix={<Search size={14} />}
            placeholder="Search roles or descriptions..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: 260 }}
          />
          <Select<'All' | 'Active' | 'Inactive'>
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 160 }}
            options={[
              { value: 'All', label: 'All Statuses' },
              { value: 'Active', label: 'Active' },
              { value: 'Inactive', label: 'Inactive' },
            ]}
          />
        </Space>
      </div>

      <Card variant='borderless' className="reports-panel-card">
        {filteredRoles.length || loading ? (
          <Table
            rowKey="id"
            loading={loading}
            columns={columns}
            dataSource={filteredRoles}
            pagination={{ pageSize: 8 }}
            scroll={{ x: 1140 }}
          />
        ) : (
          <Empty description="No matching roles found" />
        )}
      </Card>

      <Drawer
        open={drawerOpen}
        title={editingRole ? `Edit Role: ${editingRole.name}` : 'Create New Role'}
        size={820}
        onClose={() => setDrawerOpen(false)}
        extra={
          <Space>
            <Button onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" loading={saving} onClick={() => void handleSaveRole()}>
              {editingRole ? 'Save Changes' : 'Create Role'}
            </Button>
          </Space>
        }
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="name" label="Role Name" rules={[{ required: true, message: 'Role name is required' }]}>
                <Input placeholder="e.g. Delivery Lead" disabled={Boolean(editingRole?.isSystem)} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="status" label="Role Status" rules={[{ required: true }]}>
                <Select options={[{ value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }]} />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item name="description" label="Role Description">
                <Input.TextArea rows={2} placeholder="Describe the responsibilities and access scope..." />
              </Form.Item>
            </Col>
          </Row>
        </Form>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '12px 0' }}>
          <Text strong style={{ color: '#0b1b3f' }}>Module-wise Permissions Matrix</Text>
          <Space>
            <Button size="small" onClick={() => handleSelectAll(true)}>Select All</Button>
            <Button size="small" onClick={() => handleSelectAll(false)}>Clear All</Button>
          </Space>
        </div>

        <Table
          rowKey="moduleKey"
          size="small"
          pagination={false}
          dataSource={draftPerms}
          scroll={{ y: 380 }}
          columns={[
            { title: 'ERP Module', dataIndex: 'moduleName', key: 'moduleName', width: 220 },
            {
              title: 'All',
              key: 'all',
              align: 'center',
              render: (_, row) => {
                const allChecked = ACTIONS.every((a) => row[a]);
                return (
                  <Checkbox
                    checked={allChecked}
                    onChange={(e) => handleToggleRowAll(row.moduleKey, e.target.checked)}
                  />
                );
              },
            },
            ...ACTIONS.map((action) => ({
              title: action.charAt(0).toUpperCase() + action.slice(1),
              dataIndex: action,
              key: action,
              align: 'center' as const,
              render: (val: boolean, row: ModulePermission) => (
                <Checkbox
                  checked={val}
                  onChange={(e) => handleToggleCell(row.moduleKey, action, e.target.checked)}
                />
              ),
            })),
          ]}
        />
      </Drawer>

      <Drawer
        open={Boolean(viewingRole)}
        title={viewingRole ? `Role Details: ${viewingRole.name}` : ''}
        size={680}
        onClose={() => setViewingRole(null)}
      >
        {viewingRole && (
          <Space orientation="vertical" size="large" style={{ width: '100%' }}>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="Role Name">{viewingRole.name}</Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={viewingRole.status === 'Active' ? 'green' : 'default'}>{viewingRole.status}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Type">
                {viewingRole.isSuperAdmin ? 'Protected Super Admin' : viewingRole.isSystem ? 'System Role' : 'Custom Role'}
              </Descriptions.Item>
              <Descriptions.Item label="Last Updated">{viewingRole.updatedAt}</Descriptions.Item>
              <Descriptions.Item label="Description" span={2}>{viewingRole.description || '—'}</Descriptions.Item>
              <Descriptions.Item label="Assigned Users" span={2}>
                {viewingRole.assignedUsers.length
                  ? viewingRole.assignedUsers.map((u) => <Tag key={u} color="blue">{u}</Tag>)
                  : 'No users assigned'}
              </Descriptions.Item>
            </Descriptions>

            <Table
              rowKey="moduleKey"
              size="small"
              pagination={false}
              dataSource={viewingRole.permissions}
              columns={[
                { title: 'Module', dataIndex: 'moduleName', key: 'moduleName' },
                ...ACTIONS.map((a) => ({
                  title: a.toUpperCase(),
                  dataIndex: a,
                  key: a,
                  align: 'center' as const,
                  render: (val: boolean) => (val ? <Tag color="green">Yes</Tag> : <Text type="secondary">—</Text>),
                })),
              ]}
            />
          </Space>
        )}
      </Drawer>
    </div>
  );
};

export default RolesPermissionsPage;
