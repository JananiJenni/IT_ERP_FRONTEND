import React, { useMemo, useState } from 'react';
import {
  Card,
  Row,
  Col,
  Typography,
  Tag,
  Button,
  Table,
  Tabs,
  Progress,
  Rate,
  Modal,
  Form,
  InputNumber,
  Select,
  Input,
  Space,
  message,
} from 'antd';
import { Award, TrendingUp, Clock, Target, Eye, Edit3, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const { Title, Text } = Typography;

interface AppraisalRecord {
  key: string;
  empId: string;
  name: string;
  department: string;
  role: string;
  assignedGoals: number;
  completedGoals: number;
  score: number;
  rating: number;
  reviewCycle: string;
  status: 'Completed' | 'Pending' | 'In Review';
  kpiSummary: string;
  lastReviewedBy?: string;
  lastReviewedAt?: string;
}

const INITIAL_APPRAISALS: AppraisalRecord[] = [
  {
    key: '1',
    empId: 'EMP-101',
    name: 'Priya Sharma',
    department: 'Engineering',
    role: 'Senior Full-Stack Developer',
    assignedGoals: 8,
    completedGoals: 8,
    score: 94,
    rating: 5,
    reviewCycle: 'Q4 2026',
    status: 'Completed',
    kpiSummary: 'Sprint velocity 98%, zero critical production bugs, mentored 2 junior devs.',
    lastReviewedBy: 'HR Manager',
    lastReviewedAt: '2026-12-10',
  },
  {
    key: '2',
    empId: 'EMP-102',
    name: 'Suresh Kumar',
    department: 'Product',
    role: 'Product Manager',
    assignedGoals: 6,
    completedGoals: 5,
    score: 86,
    rating: 4,
    reviewCycle: 'Q4 2026',
    status: 'Completed',
    kpiSummary: 'Delivered Client Portal v2 roadmap on schedule; 92% stakeholder satisfaction.',
    lastReviewedBy: 'HR Manager',
    lastReviewedAt: '2026-12-09',
  },
  {
    key: '3',
    empId: 'EMP-103',
    name: 'Ananya Iyer',
    department: 'UI/UX Design',
    role: 'Lead Product Designer',
    assignedGoals: 7,
    completedGoals: 7,
    score: 91,
    rating: 5,
    reviewCycle: 'Q4 2026',
    status: 'Completed',
    kpiSummary: 'Shipped unified ERP design system & reduced UI handoff rework by 35%.',
    lastReviewedBy: 'HR Manager',
    lastReviewedAt: '2026-12-08',
  },
  {
    key: '4',
    empId: 'EMP-104',
    name: 'Vikram Nair',
    department: 'QA & Testing',
    role: 'QA Automation Lead',
    assignedGoals: 6,
    completedGoals: 4,
    score: 78,
    rating: 4,
    reviewCycle: 'Q4 2026',
    status: 'Pending',
    kpiSummary: 'Automated 140+ regression test cases; CI/CD coverage at 84%.',
  },
  {
    key: '5',
    empId: 'EMP-105',
    name: 'Deepak Verma',
    department: 'DevOps & Cloud',
    role: 'Cloud DevOps Engineer',
    assignedGoals: 5,
    completedGoals: 4,
    score: 82,
    rating: 4,
    reviewCycle: 'Q4 2026',
    status: 'In Review',
    kpiSummary: '99.95% uptime SLA maintained; reduced AWS staging cost by 18%.',
  },
];

export const PerformanceManagementPage: React.FC = () => {
  const { user } = useAuth();
  const activeRole = (user?.role || '').trim().toLowerCase();
  const isEmployee = activeRole === 'employee';
  const currentEmpName = user?.name || 'Kanisha';

  const [appraisals, setAppraisals] = useState<AppraisalRecord[]>(INITIAL_APPRAISALS);
  const [activeTab, setActiveTab] = useState('all');
  const [selectedRecord, setSelectedRecord] = useState<AppraisalRecord | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [form] = Form.useForm();

  const visibleAppraisals = useMemo(() => {
    if (!isEmployee) return appraisals;
    const matched = appraisals.filter(
      (a) => a.name.toLowerCase() === currentEmpName.toLowerCase() || a.empId === (user as any)?.employeeCode,
    );
    return matched.length > 0 ? matched : [appraisals[0]];
  }, [appraisals, isEmployee, currentEmpName, user]);

  // Dynamic KPIs calculated from appraisals
  const avgPerformance = useMemo(() => {
    if (!visibleAppraisals.length) return 0;
    return Math.round(visibleAppraisals.reduce((sum, r) => sum + r.score, 0) / visibleAppraisals.length);
  }, [visibleAppraisals]);

  const topPerformersCount = useMemo(
    () => visibleAppraisals.filter((r) => r.score >= 88).length,
    [visibleAppraisals],
  );

  const pendingAppraisalsCount = useMemo(
    () => visibleAppraisals.filter((r) => r.status !== 'Completed').length,
    [visibleAppraisals],
  );

  const targetAchievementPct = useMemo(() => {
    const totalAssigned = visibleAppraisals.reduce((s, r) => s + r.assignedGoals, 0);
    const totalCompleted = visibleAppraisals.reduce((s, r) => s + r.completedGoals, 0);
    if (!totalAssigned) return 0;
    return Math.round((totalCompleted / totalAssigned) * 100);
  }, [visibleAppraisals]);

  const teamSummary = useMemo(() => {
    const map = new Map<string, { dept: string; count: number; totalScore: number; assigned: number; completed: number }>();
    visibleAppraisals.forEach((r) => {
      const cur = map.get(r.department) || { dept: r.department, count: 0, totalScore: 0, assigned: 0, completed: 0 };
      cur.count += 1;
      cur.totalScore += r.score;
      cur.assigned += r.assignedGoals;
      cur.completed += r.completedGoals;
      map.set(r.department, cur);
    });
    return Array.from(map.values()).map((d) => ({
      key: d.dept,
      department: d.dept,
      members: d.count,
      avgScore: Math.round(d.totalScore / d.count),
      goalCompletion: d.assigned ? Math.round((d.completed / d.assigned) * 100) : 0,
    }));
  }, [visibleAppraisals]);

  const handleOpenReview = (record: AppraisalRecord) => {
    setSelectedRecord(record);
    form.setFieldsValue({
      completedGoals: record.completedGoals,
      score: record.score,
      rating: record.rating,
      status: record.status,
      kpiSummary: record.kpiSummary,
    });
    setIsReviewModalOpen(true);
  };

  const handleSaveReview = (values: any) => {
    if (!selectedRecord) return;
    setAppraisals((prev) =>
      prev.map((item) =>
        item.key === selectedRecord.key
          ? {
              ...item,
              completedGoals: values.completedGoals,
              score: values.score,
              rating: values.rating,
              status: values.status,
              kpiSummary: values.kpiSummary,
              lastReviewedBy: user?.name || 'HR Manager',
              lastReviewedAt: new Date().toISOString().slice(0, 10),
            }
          : item,
      ),
    );
    message.success(`Appraisal updated for ${selectedRecord.name}`);
    setIsReviewModalOpen(false);
    setSelectedRecord(null);
  };

  const columns = [
    {
      title: 'Emp ID',
      dataIndex: 'empId',
      key: 'empId',
      width: 115,
      render: (t: string) => <Text strong style={{ color: '#2563EB', whiteSpace: 'nowrap' }}>{t}</Text>,
    },
    {
      title: 'Employee',
      dataIndex: 'name',
      key: 'name',
      render: (n: string, r: AppraisalRecord) => (
        <div>
          <div style={{ fontWeight: 700, color: '#0F172A' }}>{n}</div>
          <div style={{ fontSize: 11.5, color: '#64748B' }}>{r.role}</div>
        </div>
      ),
    },
    {
      title: 'Department',
      dataIndex: 'department',
      key: 'department',
      render: (d: string) => <Tag color="blue" style={{ borderRadius: 6, fontWeight: 600 }}>{d}</Tag>,
    },
    {
      title: 'Assigned Goals',
      dataIndex: 'assignedGoals',
      key: 'assignedGoals',
      align: 'center' as const,
      render: (v: number) => <span style={{ fontWeight: 700 }}>{v}</span>,
    },
    {
      title: 'Completed Goals',
      dataIndex: 'completedGoals',
      key: 'completedGoals',
      align: 'center' as const,
      render: (v: number) => <span style={{ fontWeight: 700, color: '#10B981' }}>{v}</span>,
    },
    {
      title: 'Performance Score',
      dataIndex: 'score',
      key: 'score',
      width: 160,
      render: (s: number) => (
        <Progress
          percent={s}
          size="small"
          strokeColor={s >= 88 ? '#10B981' : s >= 75 ? '#2563EB' : '#F59E0B'}
        />
      ),
    },
    {
      title: 'Appraisal Rating',
      dataIndex: 'rating',
      key: 'rating',
      width: 145,
      render: (r: number) => <Rate disabled value={r} style={{ fontSize: 14 }} />,
    },
    {
      title: 'Review Cycle',
      dataIndex: 'reviewCycle',
      key: 'reviewCycle',
      render: (c: string, r: AppraisalRecord) => (
        <Space size={6}>
          <span style={{ fontWeight: 600, color: '#334155' }}>{c}</span>
          <Tag color={r.status === 'Completed' ? 'green' : r.status === 'In Review' ? 'blue' : 'orange'}>
            {r.status}
          </Tag>
        </Space>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: 110,
      render: (_: any, record: AppraisalRecord) => (
        <Button
          size="small"
          type={isEmployee ? 'default' : 'primary'}
          disabled={isEmployee}
          icon={isEmployee ? <Eye size={13} /> : <Edit3 size={13} />}
          onClick={() => handleOpenReview(record)}
          style={{ borderRadius: 6, fontWeight: 600 }}
        >
          {isEmployee ? 'View' : 'Review'}
        </Button>
      ),
    },
  ];

  return (
    <div style={{ padding: '4px 2px 24px' }}>
      <div style={{ marginBottom: 18 }}>
        <Title level={3} style={{ margin: 0, fontWeight: 800, color: '#0F172A' }}>
          Performance & KPI Management
        </Title>
        <Text style={{ fontSize: 13, color: '#64748B' }}>
          IT workforce appraisals, goal completion tracking, and quarterly KPI reviews.
        </Text>
      </div>

      {/* 1. KPI Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
        {[
          {
            title: 'Average Performance',
            val: `${avgPerformance}%`,
            bg: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
            icon: TrendingUp,
          },
          {
            title: 'Top Performers',
            val: `${topPerformersCount}`,
            bg: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
            icon: Award,
          },
          {
            title: 'Pending Appraisals',
            val: `${pendingAppraisalsCount}`,
            bg: 'linear-gradient(135deg, #D97706 0%, #F59E0B 100%)',
            icon: Clock,
          },
          {
            title: 'Target Achievement',
            val: `${targetAchievementPct}%`,
            bg: 'linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%)',
            icon: Target,
          },
        ].map((k) => {
          const KIcon = k.icon;
          return (
            <Col xs={24} sm={12} lg={6} key={k.title}>
              <Card
                variant="borderless"
                style={{
                  borderRadius: 14,
                  background: k.bg,
                  boxShadow: '0 6px 18px rgba(15, 23, 42, 0.08)',
                  height: '100%',
                }}
                styles={{ body: { padding: '16px 18px', background: k.bg, borderRadius: 14 } }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: 'rgba(255,255,255,0.22)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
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

      {/* 2. Tabs & Table */}
      <Card
        variant="borderless"
        style={{
          borderRadius: 14,
          border: '1px solid #E2E8F0',
          boxShadow: '0 4px 18px rgba(15, 23, 42, 0.04)',
        }}
      >
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'all',
              label: `All Appraisals (${visibleAppraisals.length})`,
              children: (
                <Table
                  className="deep-purple-table"
                  dataSource={visibleAppraisals}
                  columns={columns}
                  pagination={{ pageSize: 8 }}
                  scroll={{ x: 'max-content' }}
                />
              ),
            },
            {
              key: 'team',
              label: 'Team Performance',
              children: (
                <Table
                  className="deep-purple-table"
                  dataSource={teamSummary}
                  pagination={false}
                  columns={[
                    {
                      title: 'Department',
                      dataIndex: 'department',
                      key: 'department',
                      render: (d: string) => (
                        <Space>
                          <Users size={14} color="#2563EB" />
                          <strong>{d}</strong>
                        </Space>
                      ),
                    },
                    { title: 'Employees', dataIndex: 'members', key: 'members' },
                    {
                      title: 'Avg Performance Score',
                      dataIndex: 'avgScore',
                      key: 'avgScore',
                      render: (s: number) => <Progress percent={s} size="small" strokeColor="#2563EB" />,
                    },
                    {
                      title: 'Goal Completion',
                      dataIndex: 'goalCompletion',
                      key: 'goalCompletion',
                      render: (g: number) => <Tag color="green">{g}% Completed</Tag>,
                    },
                  ]}
                />
              ),
            },
            {
              key: 'goals',
              label: 'Goal & KPI Tracking',
              children: (
                <Table
                  className="deep-purple-table"
                  dataSource={visibleAppraisals}
                  pagination={{ pageSize: 8 }}
                  columns={[
                    {
                      title: 'Emp ID',
                      dataIndex: 'empId',
                      key: 'empId',
                      width: 115,
                      render: (t: string) => <Text strong style={{ color: '#2563EB', whiteSpace: 'nowrap' }}>{t}</Text>,
                    },
                    { title: 'Employee', dataIndex: 'name', key: 'name', render: (n: string) => <strong>{n}</strong> },
                    { title: 'KPI Summary', dataIndex: 'kpiSummary', key: 'kpiSummary' },
                    {
                      title: 'Goals Progress',
                      key: 'goalProg',
                      width: 180,
                      render: (_: any, r: AppraisalRecord) => (
                        <Progress
                          percent={r.assignedGoals ? Math.round((r.completedGoals / r.assignedGoals) * 100) : 0}
                          size="small"
                          format={() => `${r.completedGoals}/${r.assignedGoals}`}
                        />
                      ),
                    },
                  ]}
                />
              ),
            },
            {
              key: 'history',
              label: 'Review History',
              children: (
                <Table
                  className="deep-purple-table"
                  dataSource={visibleAppraisals.filter((r) => r.status === 'Completed')}
                  pagination={{ pageSize: 8 }}
                  columns={[
                    {
                      title: 'Emp ID',
                      dataIndex: 'empId',
                      key: 'empId',
                      width: 115,
                      render: (t: string) => <Text strong style={{ color: '#2563EB', whiteSpace: 'nowrap' }}>{t}</Text>,
                    },
                    { title: 'Employee', dataIndex: 'name', key: 'name', render: (n: string) => <strong>{n}</strong> },
                    { title: 'Review Cycle', dataIndex: 'reviewCycle', key: 'reviewCycle' },
                    { title: 'Score', dataIndex: 'score', key: 'score', render: (s: number) => <Tag color="blue">{s}%</Tag> },
                    { title: 'Reviewed By', dataIndex: 'lastReviewedBy', key: 'lastReviewedBy', render: (v: string) => v || 'HR Manager' },
                    { title: 'Review Date', dataIndex: 'lastReviewedAt', key: 'lastReviewedAt', render: (v: string) => v || '—' },
                  ]}
                />
              ),
            },
          ]}
        />
      </Card>

      {/* Review / View Modal */}
      <Modal
        title={selectedRecord ? `${isEmployee ? 'Appraisal Details' : 'Review Appraisal'} — ${selectedRecord.name} (${selectedRecord.empId})` : 'Appraisal'}
        open={isReviewModalOpen}
        onCancel={() => setIsReviewModalOpen(false)}
        footer={
          isEmployee
            ? [<Button key="close" onClick={() => setIsReviewModalOpen(false)}>Close</Button>]
            : undefined
        }
        onOk={() => form.submit()}
        okText="Save Appraisal"
      >
        <Form form={form} layout="vertical" onFinish={handleSaveReview} disabled={isEmployee}>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Completed Goals" name="completedGoals" rules={[{ required: true }]}>
                <InputNumber min={0} max={selectedRecord?.assignedGoals || 20} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Performance Score (%)" name="score" rules={[{ required: true }]}>
                <InputNumber min={0} max={100} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Appraisal Rating" name="rating" rules={[{ required: true }]}>
                <Rate />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Status" name="status" rules={[{ required: true }]}>
                <Select
                  options={[
                    { value: 'Pending', label: 'Pending' },
                    { value: 'In Review', label: 'In Review' },
                    { value: 'Completed', label: 'Completed' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="KPI Summary & Feedback" name="kpiSummary" rules={[{ required: true }]}>
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default PerformanceManagementPage;
