import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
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
  Input,
  Space,
  Tooltip,
  Empty,
} from 'antd';
import { Award, TrendingUp, Clock, Target, Edit3, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppNotification } from '../../context/NotificationContext';
import {
  performanceService,
  type PerformanceAppraisalItem,
} from '../../services/performanceService';

const { Title, Text } = Typography;

export const PerformanceManagementPage: React.FC = () => {
  const { user, isSuperAdmin, hasPermission } = useAuth();
  const notify = useAppNotification();
  const roleNorm = (user?.role || '').trim().toUpperCase().replace(/\s+/g, '_');
  const isProjectManager = roleNorm === 'PROJECT_MANAGER';
  const canEdit = isSuperAdmin || hasPermission('performance', 'edit');

  const [appraisals, setAppraisals] = useState<PerformanceAppraisalItem[]>([]);
  const [reviewCycle, setReviewCycle] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>(isProjectManager ? 'goals' : 'all');
  const [selectedRecord, setSelectedRecord] = useState<PerformanceAppraisalItem | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [savingAction, setSavingAction] = useState<'draft' | 'submit' | null>(null);
  const [form] = Form.useForm();

  const loadPerformance = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await performanceService.getAll();
      setAppraisals(Array.isArray(res?.items) ? res.items : []);
      setReviewCycle(res?.reviewCycle || '');
    } catch (err: any) {
      setAppraisals([]);
      const msg = err?.response?.data?.message || err?.message || 'Failed to load performance data';
      setError(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPerformance();
  }, [loadPerformance]);

  useEffect(() => {
    if (isProjectManager && activeTab === 'all') {
      setActiveTab('goals');
    }
  }, [isProjectManager, activeTab]);

  // Dynamic KPIs calculated strictly from visible records; employees with 0 tasks (score === null) are excluded from average
  const avgPerformance = useMemo(() => {
    const scored = appraisals.filter((r) => r.score !== null);
    if (!scored.length) return null;
    return Math.round(scored.reduce((sum, r) => sum + (r.score ?? 0), 0) / scored.length);
  }, [appraisals]);

  const topPerformersCount = useMemo(
    () => appraisals.filter((r) => r.score !== null && r.score >= 88).length,
    [appraisals],
  );

  const pendingAppraisalsCount = useMemo(
    () => appraisals.filter((r) => r.status !== 'Completed').length,
    [appraisals],
  );

  const targetAchievementPct = useMemo(() => {
    const totalAssigned = appraisals.reduce((s, r) => s + r.assignedGoals, 0);
    const totalCompleted = appraisals.reduce((s, r) => s + r.completedGoals, 0);
    if (!totalAssigned) return 0;
    return Math.round((totalCompleted / totalAssigned) * 100);
  }, [appraisals]);

  const teamSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        dept: string;
        count: number;
        totalScore: number;
        scoredCount: number;
        assigned: number;
        completed: number;
      }
    >();
    appraisals.forEach((r) => {
      const cur = map.get(r.department) || {
        dept: r.department,
        count: 0,
        totalScore: 0,
        scoredCount: 0,
        assigned: 0,
        completed: 0,
      };
      cur.count += 1;
      if (r.score !== null) {
        cur.totalScore += r.score;
        cur.scoredCount += 1;
      }
      cur.assigned += r.assignedGoals;
      cur.completed += r.completedGoals;
      map.set(r.department, cur);
    });
    return Array.from(map.values()).map((d) => ({
      key: d.dept,
      department: d.dept,
      members: d.count,
      avgScore: d.scoredCount ? Math.round(d.totalScore / d.scoredCount) : null,
      goalCompletion: d.assigned ? Math.round((d.completed / d.assigned) * 100) : 0,
    }));
  }, [appraisals]);

  const handleOpenReview = (record: PerformanceAppraisalItem) => {
    setSelectedRecord(record);
    form.resetFields();
    form.setFieldsValue({
      rating: record.rating ?? undefined,
      kpiSummary: record.kpiSummary,
    });
    setIsReviewModalOpen(true);
  };

  const handleSaveReview = async (targetStatus: 'In Review' | 'Completed') => {
    if (!selectedRecord) return;
    const values = await form.validateFields();
    if (targetStatus === 'Completed' && (!values.rating || Number(values.rating) < 1)) {
      form.setFields([
        {
          name: 'rating',
          errors: ['Please select an appraisal rating before submitting'],
        },
      ]);
      return;
    }

    setSavingAction(targetStatus === 'Completed' ? 'submit' : 'draft');
    try {
      await performanceService.review(selectedRecord.employeeId, {
        rating: values.rating ?? null,
        status: targetStatus,
        kpiSummary: values.kpiSummary ?? '',
        reviewCycle: selectedRecord.reviewCycle || reviewCycle,
      });
      notify.success(
        targetStatus === 'Completed'
          ? `Review submitted for ${selectedRecord.name}`
          : `Draft saved for ${selectedRecord.name}`,
      );
      setIsReviewModalOpen(false);
      setSelectedRecord(null);
      await loadPerformance();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to save appraisal';
      notify.error(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setSavingAction(null);
    }
  };

  const renderProjects = (projects: PerformanceAppraisalItem['projects']) => {
    if (!projects || projects.length === 0) {
      return <Text type="secondary">—</Text>;
    }
    return (
      <Space size={[4, 4]} wrap>
        {projects.map((p) => (
          <Tag key={p.id} color="purple" style={{ borderRadius: 6, marginRight: 0 }}>
            {p.code ? `${p.code} — ${p.name}` : p.name}
          </Tag>
        ))}
      </Space>
    );
  };

  const renderAction = (_: any, record: PerformanceAppraisalItem) => {
    const disabled = !canEdit || !record.canReview;
    const reason = !canEdit
      ? 'You do not have edit permission'
      : record.reviewLockReason || undefined;

    const btn = (
      <Button
        size="small"
        type="primary"
        disabled={disabled}
        icon={<Edit3 size={13} />}
        onClick={() => handleOpenReview(record)}
        style={{ borderRadius: 6, fontWeight: 600 }}
      >
        Review
      </Button>
    );

    return reason ? <Tooltip title={reason}>{btn}</Tooltip> : btn;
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
      render: (n: string, r: PerformanceAppraisalItem) => (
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
      title: 'Project',
      dataIndex: 'projects',
      key: 'projects',
      render: renderProjects,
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
      render: (s: number | null) =>
        s === null ? (
          <Text type="secondary">—</Text>
        ) : (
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
      render: (r: number | null) =>
        r === null ? (
          <Text type="secondary">—</Text>
        ) : (
          <Rate disabled value={r} style={{ fontSize: 14 }} />
        ),
    },
    {
      title: 'Review Cycle',
      dataIndex: 'reviewCycle',
      key: 'reviewCycle',
      render: (c: string, r: PerformanceAppraisalItem) => (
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
      render: renderAction,
    },
  ];

  const tabItems = [
    ...(!isProjectManager
      ? [
          {
            key: 'all',
            label: `All Appraisals (${appraisals.length})`,
            children: (
              <Table
                className="deep-purple-table"
                rowKey="employeeId"
                loading={loading}
                dataSource={appraisals}
                columns={columns}
                pagination={{ pageSize: 8 }}
                scroll={{ x: 'max-content' }}
                locale={{ emptyText: <Empty description="No employee appraisals found" /> }}
              />
            ),
          },
        ]
      : []),
    {
      key: 'team',
      label: 'Team Performance',
      children: (
        <Table
          className="deep-purple-table"
          rowKey="key"
          loading={loading}
          dataSource={teamSummary}
          pagination={false}
          locale={{ emptyText: <Empty description="No team performance data available" /> }}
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
              render: (s: number | null) =>
                s === null ? (
                  <Text type="secondary">—</Text>
                ) : (
                  <Progress percent={s} size="small" strokeColor="#2563EB" />
                ),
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
          rowKey="employeeId"
          loading={loading}
          dataSource={appraisals}
          pagination={{ pageSize: 8 }}
          scroll={{ x: 'max-content' }}
          locale={{ emptyText: <Empty description="No goal & KPI tracking records found" /> }}
          columns={[
            {
              title: 'Emp ID',
              dataIndex: 'empId',
              key: 'empId',
              width: 115,
              render: (t: string) => <Text strong style={{ color: '#2563EB', whiteSpace: 'nowrap' }}>{t}</Text>,
            },
            { title: 'Employee', dataIndex: 'name', key: 'name', render: (n: string) => <strong>{n}</strong> },
            { title: 'Project', dataIndex: 'projects', key: 'projects', render: renderProjects },
            {
              title: 'KPI Summary',
              dataIndex: 'kpiSummary',
              key: 'kpiSummary',
              render: (v: string) => v || <Text type="secondary">—</Text>,
            },
            {
              title: 'Goals Progress',
              key: 'goalProg',
              width: 180,
              render: (_: any, r: PerformanceAppraisalItem) =>
                r.score === null ? (
                  <Text type="secondary">—</Text>
                ) : (
                  <Progress
                    percent={r.score}
                    size="small"
                    format={() => `${r.completedGoals}/${r.assignedGoals}`}
                  />
                ),
            },
            {
              title: 'Appraisal Rating',
              dataIndex: 'rating',
              key: 'rating',
              width: 135,
              render: (r: number | null) =>
                r === null ? (
                  <Text type="secondary">—</Text>
                ) : (
                  <Rate disabled value={r} style={{ fontSize: 14 }} />
                ),
            },
            {
              title: 'Review Cycle',
              dataIndex: 'reviewCycle',
              key: 'reviewCycle',
              render: (c: string, r: PerformanceAppraisalItem) => (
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
              render: renderAction,
            },
          ]}
        />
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
          IT workforce appraisals, goal completion tracking, and quarterly KPI reviews
          {reviewCycle ? ` (${reviewCycle})` : ''}.
        </Text>
      </div>

      {error && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          message="Unable to load performance data"
          description={error}
          action={
            <Button size="small" onClick={() => void loadPerformance()}>
              Retry
            </Button>
          }
        />
      )}

      {/* 1. KPI Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
        {[
          {
            title: 'Average Performance',
            val: avgPerformance === null ? '—' : `${avgPerformance}%`,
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
        <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} />
      </Card>

      {/* 3. Appraisal Review Modal */}
      <Modal
        title={`Performance Review — ${selectedRecord?.name} (${selectedRecord?.empId})`}
        open={isReviewModalOpen}
        onCancel={() => {
          setIsReviewModalOpen(false);
          setSelectedRecord(null);
        }}
        footer={[
          <Button
            key="cancel"
            disabled={savingAction !== null}
            onClick={() => {
              setIsReviewModalOpen(false);
              setSelectedRecord(null);
            }}
          >
            Cancel
          </Button>,
          <Button
            key="draft"
            loading={savingAction === 'draft'}
            disabled={savingAction === 'submit'}
            onClick={() => void handleSaveReview('In Review')}
          >
            Save Draft
          </Button>,
          <Button
            key="submit"
            type="primary"
            loading={savingAction === 'submit'}
            disabled={savingAction === 'draft'}
            onClick={() => void handleSaveReview('Completed')}
          >
            Submit Review
          </Button>,
        ]}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item label="Assigned / Completed Goals">
            <Input
              disabled
              value={
                selectedRecord
                  ? `${selectedRecord.completedGoals} / ${selectedRecord.assignedGoals} (${
                      selectedRecord.score === null ? '—' : `${selectedRecord.score}%`
                    })`
                  : '—'
              }
            />
          </Form.Item>
          <Form.Item name="rating" label="Appraisal Rating (1–5)">
            <Rate allowClear />
          </Form.Item>
          <Form.Item name="kpiSummary" label="KPI & Performance Notes">
            <Input.TextArea rows={3} placeholder="Enter sprint KPIs, delivery quality, and manager remarks..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default PerformanceManagementPage;
