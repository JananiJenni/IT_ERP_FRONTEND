import React, { useMemo, useState } from 'react';
import {
  App as AntdApp,
  Card,
  Row,
  Col,
  Typography,
  Tag,
  Button,
  Table,
  Input,
  Select,
  Modal,
  Drawer,
  Form,
  DatePicker,
  InputNumber,
  Switch,
  Steps,
  Space,
  Divider,
} from 'antd';
import {
  LogOut,
  Plus,
  Search,
  Clock,
  CheckCircle2,
  ShieldCheck,
  DollarSign,
  Eye,
} from 'lucide-react';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

type ResignationStatus = 'Submitted' | 'Under Review' | 'Accepted' | 'Rejected';
type ClearanceStatus = 'Pending' | 'Completed' | 'Rejected';
type SettlementStatus = 'Pending' | 'Processing' | 'Completed';

interface ClearanceItem {
  dept: 'HR Clearance' | 'IT / Asset Clearance' | 'Finance Clearance' | 'Department Manager Clearance';
  status: ClearanceStatus;
  responsible: string;
  completedDate?: string;
}

interface ExitRecord {
  key: string;
  empId: string;
  name: string;
  department: string;
  designation: string;
  resignationDate: string;
  noticeDays: number;
  lastWorkingDay: string;
  earlyReleaseApproved: boolean;
  reason: string;
  resignationStatus: ResignationStatus;
  exitInterview: {
    date?: string;
    interviewedBy?: string;
    leavingReason?: string;
    feedback?: string;
    suggestions?: string;
  };
  clearances: ClearanceItem[];
  settlement: {
    pendingSalary: number;
    leaveEncashment: number;
    expenseReimbursement: number;
    advanceRecovery: number;
    noticeRecovery: number;
    otherDeductions: number;
    status: SettlementStatus;
  };
  exitCompleted: boolean;
}

const INITIAL_EXITS: ExitRecord[] = [
  {
    key: '1',
    empId: 'EMP-108',
    name: 'Rohan Kulkarni',
    department: 'Engineering',
    designation: 'Backend Developer',
    resignationDate: '2026-11-20',
    noticeDays: 30,
    lastWorkingDay: '2026-12-20',
    earlyReleaseApproved: false,
    reason: 'Higher studies / Masters program',
    resignationStatus: 'Accepted',
    exitInterview: {
      date: '2026-12-10',
      interviewedBy: 'HR Manager',
      leavingReason: 'Higher Education',
      feedback: 'Great engineering culture and supportive team.',
      suggestions: 'More structured onboarding docs for new hires.',
    },
    clearances: [
      { dept: 'HR Clearance', status: 'Completed', responsible: 'Janani E', completedDate: '2026-12-11' },
      { dept: 'IT / Asset Clearance', status: 'Completed', responsible: 'IT Admin', completedDate: '2026-12-12' },
      { dept: 'Finance Clearance', status: 'Pending', responsible: 'Accounts Lead' },
      { dept: 'Department Manager Clearance', status: 'Completed', responsible: 'Priya Sharma', completedDate: '2026-12-11' },
    ],
    settlement: {
      pendingSalary: 48000,
      leaveEncashment: 12000,
      expenseReimbursement: 2500,
      advanceRecovery: 5000,
      noticeRecovery: 0,
      otherDeductions: 1200,
      status: 'Processing',
    },
    exitCompleted: false,
  },
  {
    key: '2',
    empId: 'EMP-112',
    name: 'Meera Nair',
    department: 'UI/UX Design',
    designation: 'UI Designer',
    resignationDate: '2026-12-05',
    noticeDays: 30,
    lastWorkingDay: '2027-01-04',
    earlyReleaseApproved: false,
    reason: 'Relocation to another city',
    resignationStatus: 'Under Review',
    exitInterview: {},
    clearances: [
      { dept: 'HR Clearance', status: 'Pending', responsible: 'Janani E' },
      { dept: 'IT / Asset Clearance', status: 'Pending', responsible: 'IT Admin' },
      { dept: 'Finance Clearance', status: 'Pending', responsible: 'Accounts Lead' },
      { dept: 'Department Manager Clearance', status: 'Pending', responsible: 'Ananya Iyer' },
    ],
    settlement: {
      pendingSalary: 42000,
      leaveEncashment: 8000,
      expenseReimbursement: 0,
      advanceRecovery: 0,
      noticeRecovery: 0,
      otherDeductions: 0,
      status: 'Pending',
    },
    exitCompleted: false,
  },
];

export const EmployeeExitManagementPage: React.FC = () => {
  const { message } = AntdApp.useApp();
  const [exits, setExits] = useState<ExitRecord[]>(INITIAL_EXITS);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [selectedExit, setSelectedExit] = useState<ExitRecord | null>(null);
  const [newForm] = Form.useForm();

  const filteredExits = useMemo(() => {
    return exits.filter((e) => {
      const matchSearch =
        e.name.toLowerCase().includes(searchText.toLowerCase()) ||
        e.empId.toLowerCase().includes(searchText.toLowerCase()) ||
        e.department.toLowerCase().includes(searchText.toLowerCase());
      const matchStatus = statusFilter === 'ALL' || e.resignationStatus === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [exits, searchText, statusFilter]);

  const activeExitsCount = exits.filter((e) => !e.exitCompleted).length;
  const pendingClearancesCount = exits.reduce(
    (sum, e) => sum + e.clearances.filter((c) => c.status === 'Pending').length,
    0,
  );
  const settlementsCompletedCount = exits.filter((e) => e.settlement.status === 'Completed').length;

  const calcFinalPayable = (s: ExitRecord['settlement']) =>
    s.pendingSalary + s.leaveEncashment + s.expenseReimbursement - s.advanceRecovery - s.noticeRecovery - s.otherDeductions;

  const handleCreateExit = (values: any) => {
    if (exits.some((e) => e.empId.toLowerCase() === values.empId.trim().toLowerCase() && !e.exitCompleted)) {
      message.error(`An active exit request already exists for ${values.empId}.`);
      return;
    }
    const resDate = values.resignationDate.format('YYYY-MM-DD');
    const lwd = dayjs(resDate).add(values.noticeDays || 30, 'day').format('YYYY-MM-DD');
    const newRec: ExitRecord = {
      key: String(Date.now()),
      empId: values.empId.trim().toUpperCase(),
      name: values.name.trim(),
      department: values.department,
      designation: values.designation,
      resignationDate: resDate,
      noticeDays: values.noticeDays || 30,
      lastWorkingDay: lwd,
      earlyReleaseApproved: Boolean(values.earlyReleaseApproved),
      reason: values.reason,
      resignationStatus: 'Submitted',
      exitInterview: {},
      clearances: [
        { dept: 'HR Clearance', status: 'Pending', responsible: 'HR Manager' },
        { dept: 'IT / Asset Clearance', status: 'Pending', responsible: 'IT Admin' },
        { dept: 'Finance Clearance', status: 'Pending', responsible: 'Finance Lead' },
        { dept: 'Department Manager Clearance', status: 'Pending', responsible: 'Reporting Manager' },
      ],
      settlement: {
        pendingSalary: 0,
        leaveEncashment: 0,
        expenseReimbursement: 0,
        advanceRecovery: 0,
        noticeRecovery: 0,
        otherDeductions: 0,
        status: 'Pending',
      },
      exitCompleted: false,
    };
    setExits((prev) => [newRec, ...prev]);
    message.success(`Exit request submitted for ${newRec.name} (${newRec.empId}).`);
    setIsNewModalOpen(false);
    newForm.resetFields();
  };

  const updateSelected = (updater: (rec: ExitRecord) => ExitRecord) => {
    if (!selectedExit) return;
    const updated = updater(selectedExit);
    setSelectedExit(updated);
    setExits((prev) => prev.map((e) => (e.key === updated.key ? updated : e)));
  };

  const getWorkflowStep = (rec: ExitRecord) => {
    if (rec.exitCompleted) return 5;
    if (rec.settlement.status === 'Completed') return 4;
    if (rec.clearances.every((c) => c.status === 'Completed')) return 3;
    if (rec.exitInterview.date) return 2;
    if (rec.resignationStatus === 'Accepted') return 1;
    return 0;
  };

  return (
    <div style={{ padding: '4px 2px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div>
          <Title level={3} style={{ margin: 0, fontWeight: 800, color: '#0F172A' }}>
            Employee Exit Management
          </Title>
          <Text style={{ fontSize: 13, color: '#64748B' }}>
            Manage resignations, notice periods, exit interviews, department clearances, and full & final settlements.
          </Text>
        </div>
        <Button
          type="primary"
          icon={<Plus size={15} />}
          onClick={() => setIsNewModalOpen(true)}
          style={{
            background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
            border: 'none',
            borderRadius: 8,
            fontWeight: 700,
            height: 38,
          }}
        >
          Initiate Exit Request
        </Button>
      </div>

      {/* KPI Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
        {[
          { title: 'Active Exit Requests', val: activeExitsCount, bg: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)', icon: LogOut },
          { title: 'Pending Clearances', val: pendingClearancesCount, bg: 'linear-gradient(135deg, #D97706 0%, #F59E0B 100%)', icon: ShieldCheck },
          { title: 'In Notice Period', val: exits.filter((e) => e.resignationStatus === 'Accepted' && !e.exitCompleted).length, bg: 'linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%)', icon: Clock },
          { title: 'Settlements Completed', val: settlementsCompletedCount, bg: 'linear-gradient(135deg, #059669 0%, #10B981 100%)', icon: DollarSign },
        ].map((k) => {
          const KIcon = k.icon;
          return (
            <Col xs={24} sm={12} lg={6} key={k.title}>
              <Card
                variant="borderless"
                style={{ borderRadius: 14, background: k.bg, boxShadow: '0 6px 18px rgba(15, 23, 42, 0.08)', height: '100%' }}
                styles={{ body: { padding: '16px 18px', background: k.bg, borderRadius: 14 } }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(255,255,255,0.22)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <KIcon size={20} color="#FFFFFF" />
                  </div>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: '#FFFFFF', opacity: 0.9 }}>{k.title}</div>
                    <div style={{ fontSize: 26, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.15 }}>{k.val}</div>
                  </div>
                </div>
              </Card>
            </Col>
          );
        })}
      </Row>

      {/* Main Table Card */}
      <Card variant="borderless" style={{ borderRadius: 14, border: '1px solid #E2E8F0', boxShadow: '0 4px 18px rgba(15, 23, 42, 0.04)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <Input
            placeholder="Search by Emp ID, Name, Department..."
            prefix={<Search size={14} color="#94A3B8" />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: 260, borderRadius: 8 }}
          />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 180 }}
            options={[
              { value: 'ALL', label: 'All Statuses' },
              { value: 'Submitted', label: 'Submitted' },
              { value: 'Under Review', label: 'Under Review' },
              { value: 'Accepted', label: 'Accepted' },
              { value: 'Rejected', label: 'Rejected' },
            ]}
          />
        </div>

        <Table
          className="deep-purple-table"
          dataSource={filteredExits}
          pagination={{ pageSize: 8 }}
          scroll={{ x: 'max-content' }}
          columns={[
            {
              title: 'Emp ID',
              dataIndex: 'empId',
              key: 'empId',
              width: 110,
              render: (v: string) => <Text strong style={{ color: '#2563EB', whiteSpace: 'nowrap' }}>{v}</Text>,
            },
            {
              title: 'Employee',
              dataIndex: 'name',
              key: 'name',
              render: (n: string, r: ExitRecord) => (
                <div>
                  <div style={{ fontWeight: 700, color: '#0F172A' }}>{n}</div>
                  <div style={{ fontSize: 11.5, color: '#64748B' }}>{r.department} • {r.designation}</div>
                </div>
              ),
            },
            { title: 'Resignation Date', dataIndex: 'resignationDate', key: 'resignationDate' },
            {
              title: 'Last Working Day',
              dataIndex: 'lastWorkingDay',
              key: 'lastWorkingDay',
              render: (d: string, r: ExitRecord) => (
                <span>
                  <strong>{d}</strong> <span style={{ fontSize: 11.5, color: '#64748B' }}>({r.noticeDays}d)</span>
                </span>
              ),
            },
            {
              title: 'Clearances',
              key: 'clearances',
              render: (_: any, r: ExitRecord) => {
                const done = r.clearances.filter((c) => c.status === 'Completed').length;
                return <Tag color={done === r.clearances.length ? 'green' : 'orange'}>{done}/{r.clearances.length} Completed</Tag>;
              },
            },
            {
              title: 'F&F Settlement',
              key: 'settlement',
              render: (_: any, r: ExitRecord) => (
                <Space size={6}>
                  <strong>₹{calcFinalPayable(r.settlement).toLocaleString()}</strong>
                  <Tag color={r.settlement.status === 'Completed' ? 'green' : r.settlement.status === 'Processing' ? 'blue' : 'default'}>
                    {r.settlement.status}
                  </Tag>
                </Space>
              ),
            },
            {
              title: 'Status',
              dataIndex: 'resignationStatus',
              key: 'resignationStatus',
              render: (s: ResignationStatus, r: ExitRecord) =>
                r.exitCompleted ? (
                  <Tag color="green">Exit Completed</Tag>
                ) : (
                  <Tag color={s === 'Accepted' ? 'blue' : s === 'Rejected' ? 'red' : 'orange'}>{s}</Tag>
                ),
            },
            {
              title: 'Action',
              key: 'action',
              render: (_: any, r: ExitRecord) => (
                <Button size="small" type="primary" icon={<Eye size={13} />} onClick={() => setSelectedExit(r)}>
                  Manage Exit
                </Button>
              ),
            },
          ]}
        />
      </Card>

      {/* Initiate Exit Modal */}
      <Modal
        title="Initiate Employee Exit Request"
        open={isNewModalOpen}
        onCancel={() => setIsNewModalOpen(false)}
        onOk={() => newForm.submit()}
        okText="Submit Exit Request"
      >
        <Form form={newForm} layout="vertical" onFinish={handleCreateExit} initialValues={{ noticeDays: 30 }}>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Employee ID" name="empId" rules={[{ required: true }]}>
                <Input placeholder="e.g. EMP-115" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Employee Name" name="name" rules={[{ required: true }]}>
                <Input placeholder="Full Name" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Department" name="department" rules={[{ required: true }]}>
                <Select
                  options={[
                    { value: 'Engineering', label: 'Engineering' },
                    { value: 'Product', label: 'Product' },
                    { value: 'UI/UX Design', label: 'UI/UX Design' },
                    { value: 'QA & Testing', label: 'QA & Testing' },
                    { value: 'HR & Operations', label: 'HR & Operations' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Designation" name="designation" rules={[{ required: true }]}>
                <Input placeholder="e.g. Software Engineer" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Resignation Date" name="resignationDate" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Notice Period (Days)" name="noticeDays" rules={[{ required: true }]}>
                <InputNumber min={0} max={90} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Resignation Reason" name="reason" rules={[{ required: true }]}>
            <Input.TextArea rows={2} placeholder="Reason for resignation..." />
          </Form.Item>
          <Form.Item label="Early Release / Notice Waiver Requested" name="earlyReleaseApproved" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>

      {/* Manage Exit Drawer */}
      <Drawer
        title={selectedExit ? `Exit Workflow — ${selectedExit.name} (${selectedExit.empId})` : 'Exit Workflow'}
        open={!!selectedExit}
        onClose={() => setSelectedExit(null)}
        size="large"
      >
        {selectedExit && (
          <div>
            <Steps
              size="small"
              current={getWorkflowStep(selectedExit)}
              style={{ marginBottom: 20 }}
              items={[
                { title: 'Resignation' },
                { title: 'Notice' },
                { title: 'Interview' },
                { title: 'Clearances' },
                { title: 'Settlement' },
                { title: 'Completed' },
              ]}
            />

            {/* 1. Resignation & Notice */}
            <Card size="small" title="1. Resignation & Notice Period" style={{ marginBottom: 14 }}>
              <Row gutter={[12, 8]}>
                <Col span={12}><Text type="secondary">Department:</Text> <strong>{selectedExit.department}</strong></Col>
                <Col span={12}><Text type="secondary">Last Working Day:</Text> <strong>{selectedExit.lastWorkingDay}</strong></Col>
                <Col span={24}><Text type="secondary">Reason:</Text> {selectedExit.reason}</Col>
              </Row>
              <Space style={{ marginTop: 12 }}>
                <Select
                  value={selectedExit.resignationStatus}
                  style={{ width: 160 }}
                  onChange={(val: ResignationStatus) => {
                    updateSelected((r) => ({ ...r, resignationStatus: val }));
                    message.success(`Resignation status updated to ${val}`);
                  }}
                  options={[
                    { value: 'Submitted', label: 'Submitted' },
                    { value: 'Under Review', label: 'Under Review' },
                    { value: 'Accepted', label: 'Accepted' },
                    { value: 'Rejected', label: 'Rejected' },
                  ]}
                />
                <Button
                  size="small"
                  onClick={() => {
                    updateSelected((r) => ({ ...r, earlyReleaseApproved: !r.earlyReleaseApproved }));
                    message.info('Early release waiver status toggled');
                  }}
                >
                  {selectedExit.earlyReleaseApproved ? 'Waiver Approved ✓' : 'Approve Early Release'}
                </Button>
              </Space>
            </Card>

            {/* 2. Department Clearances */}
            <Card size="small" title="2. Department Clearances" style={{ marginBottom: 14 }}>
              {selectedExit.clearances.map((c, idx) => (
                <div
                  key={c.dept}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 0',
                    borderBottom: idx < selectedExit.clearances.length - 1 ? '1px solid #F1F5F9' : 'none',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{c.dept}</div>
                    <div style={{ fontSize: 11.5, color: '#64748B' }}>Owner: {c.responsible} {c.completedDate ? `• ${c.completedDate}` : ''}</div>
                  </div>
                  <Select
                    size="small"
                    value={c.status}
                    style={{ width: 120 }}
                    onChange={(val: ClearanceStatus) => {
                      updateSelected((r) => ({
                        ...r,
                        clearances: r.clearances.map((item) =>
                          item.dept === c.dept
                            ? { ...item, status: val, completedDate: val === 'Completed' ? dayjs().format('YYYY-MM-DD') : undefined }
                            : item,
                        ),
                      }));
                    }}
                    options={[
                      { value: 'Pending', label: 'Pending' },
                      { value: 'Completed', label: 'Completed' },
                      { value: 'Rejected', label: 'Rejected' },
                    ]}
                  />
                </div>
              ))}
            </Card>

            {/* 3. Full & Final Settlement */}
            <Card size="small" title="3. Full & Final Settlement">
              <Row gutter={[12, 8]}>
                <Col span={12}><Text type="secondary">Pending Salary:</Text> <strong>₹{selectedExit.settlement.pendingSalary.toLocaleString()}</strong></Col>
                <Col span={12}><Text type="secondary">Leave Encashment:</Text> <strong>₹{selectedExit.settlement.leaveEncashment.toLocaleString()}</strong></Col>
                <Col span={12}><Text type="secondary">Expense Reimbursements:</Text> <strong>₹{selectedExit.settlement.expenseReimbursement.toLocaleString()}</strong></Col>
                <Col span={12}><Text type="secondary">Advance / Notice Recovery:</Text> <strong style={{ color: '#EF4444' }}>-₹{(selectedExit.settlement.advanceRecovery + selectedExit.settlement.noticeRecovery + selectedExit.settlement.otherDeductions).toLocaleString()}</strong></Col>
              </Row>
              <Divider style={{ margin: '10px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <Text type="secondary">Final Payable Amount:</Text>{' '}
                  <strong style={{ fontSize: 16, color: '#059669' }}>₹{calcFinalPayable(selectedExit.settlement).toLocaleString()}</strong>
                </div>
                <Space>
                  <Select
                    size="small"
                    value={selectedExit.settlement.status}
                    style={{ width: 130 }}
                    onChange={(val: SettlementStatus) =>
                      updateSelected((r) => ({ ...r, settlement: { ...r.settlement, status: val } }))
                    }
                    options={[
                      { value: 'Pending', label: 'Pending' },
                      { value: 'Processing', label: 'Processing' },
                      { value: 'Completed', label: 'Completed' },
                    ]}
                  />
                  <Button
                    type="primary"
                    size="small"
                    icon={<CheckCircle2 size={14} />}
                    disabled={
                      selectedExit.exitCompleted ||
                      selectedExit.resignationStatus !== 'Accepted' ||
                      !selectedExit.clearances.every((c) => c.status === 'Completed') ||
                      selectedExit.settlement.status !== 'Completed'
                    }
                    onClick={() => {
                      updateSelected((r) => ({ ...r, exitCompleted: true }));
                      message.success(`Employee exit completed for ${selectedExit.name}.`);
                    }}
                  >
                    Complete Exit
                  </Button>
                </Space>
              </div>
            </Card>
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default EmployeeExitManagementPage;
