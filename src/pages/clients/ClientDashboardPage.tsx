import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Card, Row, Col, Typography, Tag, Progress, Button, Empty, Skeleton } from 'antd';
import {
  Users,
  Briefcase,
  IndianRupee,
  AlertCircle,
  Plus,
  Calendar as CalendarIcon,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  clientDashboardService,
  ClientDashboardSummary,
} from '../../services/clientDashboardService';

const { Title, Text } = Typography;

export const ClientDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<ClientDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [projectTab, setProjectTab] = useState<'All' | 'In Progress' | 'Completed'>('All');

  useEffect(() => {
    let active = true;
    const loadSummary = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await clientDashboardService.getSummary();
        if (active) setSummary(data);
      } catch (err: unknown) {
        if (active) {
          const msg =
            (err as { response?: { data?: { message?: string } }; message?: string })
              ?.response?.data?.message ||
            (err as { message?: string })?.message ||
            'Failed to load client dashboard';
          setError(Array.isArray(msg) ? msg.join(', ') : msg);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadSummary();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const totalClients = summary?.totalClients ?? 0;
    const activeClients = summary?.activeClients ?? 0;
    const totalProjects = summary?.totalProjects ?? 0;
    const ongoingProjects = summary?.activeProjects ?? 0;
    const completedProjects = summary?.completedProjects ?? 0;
    const otherProjects = Math.max(0, totalProjects - ongoingProjects - completedProjects);
    const totalReceived = summary?.totalReceived ?? 0;
    const outstanding = summary?.outstandingAmount ?? 0;
    const totalValue = totalReceived + outstanding;
    const collectionPct = summary?.collectionPct ?? 0;
    return {
      totalClients,
      activeClients,
      totalProjects,
      ongoingProjects,
      completedProjects,
      otherProjects,
      totalValue,
      totalReceived,
      outstanding,
      collectionPct,
    };
  }, [summary]);

  const monthlyChartData = useMemo(
    () => summary?.monthlyProjectValues ?? [],
    [summary],
  );

  const priorityDonut = useMemo(
    () => [
      { name: 'In Progress', value: stats.ongoingProjects, color: '#6366F1' },
      { name: 'Completed', value: stats.completedProjects, color: '#10B981' },
      { name: 'Other', value: stats.otherProjects, color: '#F59E0B' },
    ],
    [stats],
  );

  const projects = useMemo(
    () =>
      (summary?.recentProjects ?? []).map((p) => ({
        projectId: p.id,
        projectName: p.projectName,
        clientId: p.clientId ?? '',
        clientName: p.clientName,
        startDate: p.startDate ?? '',
        endDate: p.deadline ?? '',
        deadline: p.deadline ?? '',
        projectStatus: p.projectStatus,
        projectValue: p.projectValue,
      })),
    [summary],
  );

  const filteredProjects = useMemo(() => {
    if (projectTab === 'All') return projects.slice(0, 5);
    return projects.filter((p) => p.projectStatus === projectTab).slice(0, 5);
  }, [projects, projectTab]);

  const pendingProjects = useMemo(
    () =>
      (summary?.pendingBalances ?? [])
        .filter((b) => Number(b.outstandingAmount ?? 0) > 0)
        .sort((a, b) => Number(b.outstandingAmount) - Number(a.outstandingAmount))
        .slice(0, 3)
        .map((b) => ({
          projectId: b.projectId,
          projectName: b.projectName,
          clientName: b.clientName,
          paid: Number(b.paidAmount ?? 0),
          balance: Number(b.outstandingAmount ?? 0),
        })),
    [summary],
  );

  const today = dayjs();
  const daysInMonth = today.daysInMonth();
  const startDay = today.startOf('month').day();
  const calendarDays = Array.from({ length: startDay + daysInMonth }, (_, i) =>
    i < startDay ? null : i - startDay + 1,
  );

  const cardShell: React.CSSProperties = {
    borderRadius: 16,
    border: '1px solid #E2E8F0',
    boxShadow: '0 4px 18px rgba(15, 23, 42, 0.04)',
    background: '#FFFFFF',
  };

  if (loading) {
    return (
      <div style={{ padding: '4px 2px 24px' }}>
        <Skeleton active paragraph={{ rows: 8 }} />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '4px 2px 24px' }}>
        <Alert type="error" showIcon title={error} />
      </div>
    );
  }

  return (
    <div style={{ padding: '4px 2px 24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div>
          <Title level={3} style={{ margin: 0, fontWeight: 800, color: '#0F172A' }}>
            Client Management Overview
          </Title>
          <Text style={{ fontSize: 13, color: '#64748B' }}>
            Track client accounts, active projects, revenue collections, and upcoming milestones.
          </Text>
        </div>
      </div>

      {/* ROW 1: 4 Soft-Tinted KPI Cards */}
      <Row gutter={[14, 14]} style={{ marginBottom: 16 }}>
        {[
          {
            title: 'Total Clients',
            val: stats.totalClients,
            sub: `${stats.activeClients} Active`,
            bg: 'linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%)',
            iconBg: '#6366F1',
            icon: Users,
          },
          {
            title: 'Active Projects',
            val: stats.ongoingProjects,
            sub: `${stats.completedProjects} Completed`,
            bg: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
            iconBg: '#10B981',
            icon: Briefcase,
          },
          {
            title: 'Total Received',
            val: `₹${stats.totalReceived.toLocaleString('en-IN')}`,
            sub: 'Collected payments',
            bg: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
            iconBg: '#F59E0B',
            icon: IndianRupee,
          },
          {
            title: 'Outstanding',
            val: `₹${stats.outstanding.toLocaleString('en-IN')}`,
            sub: 'Pending receivables',
            bg: 'linear-gradient(135deg, #FFF1F2 0%, #FFE4E6 100%)',
            iconBg: '#F43F5E',
            icon: AlertCircle,
          },
        ].map((k) => {
          const KIcon = k.icon;
          return (
            <Col xs={24} sm={12} xl={6} key={k.title}>
              <Card
                variant="borderless"
                style={{ borderRadius: 14, background: k.bg, height: '100%', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)', overflow: 'hidden' }}
                styles={{ body: { padding: '14px 16px', background: k.bg, borderRadius: 14 } }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      background: k.iconBg,
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      boxShadow: '0 4px 10px rgba(15, 23, 42, 0.12)',
                    }}
                  >
                    <KIcon size={18} />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', whiteSpace: 'nowrap' }}>{k.title}</div>
                    <div style={{ fontSize: 'clamp(15px, 1.3vw, 20px)', fontWeight: 800, color: '#0F172A', lineHeight: 1.2, whiteSpace: 'nowrap' }}>{k.val}</div>
                    <div style={{ fontSize: 10.5, fontWeight: 600, color: '#64748B', marginTop: 2 }}>{k.sub}</div>
                  </div>
                </div>
              </Card>
            </Col>
          );
        })}
      </Row>

      {/* ROW 2: Client Projects (Left) + Calendar (Right, aligned straight) */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} lg={17}>
          <Card variant="borderless" style={{ ...cardShell, height: '100%' }} styles={{ body: { padding: '16px 20px' } }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
              <Title level={5} style={{ margin: 0, fontWeight: 700, color: '#0F172A' }}>
                Client Projects
              </Title>
              <div style={{ display: 'flex', gap: 8 }}>
                {(['All', 'In Progress', 'Completed'] as const).map((t) => (
                  <span
                    key={t}
                    onClick={() => setProjectTab(t)}
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: 8,
                      cursor: 'pointer',
                      color: projectTab === t ? '#2563EB' : '#64748B',
                      background: projectTab === t ? '#EFF6FF' : 'transparent',
                    }}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            {filteredProjects.length === 0 ? (
              <Empty description="No projects found" />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {filteredProjects.map((p) => (
                  <div
                    key={p.projectId}
                    onClick={() => navigate('/app/clients/projects')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: '1px solid #F1F5F9',
                      cursor: 'pointer',
                      gap: 12,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <CheckCircle2 size={16} color={p.projectStatus === 'Completed' ? '#10B981' : '#94A3B8'} />
                      <span style={{ fontWeight: 700, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {p.projectName}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                      <Tag color="blue" style={{ margin: 0, borderRadius: 6 }}>{p.clientName}</Tag>
                      <span style={{ fontSize: 12, color: '#64748B' }}>{p.endDate || '—'}</span>
                      <Tag color={p.projectStatus === 'Completed' ? 'green' : p.projectStatus === 'In Progress' ? 'purple' : 'orange'} style={{ margin: 0, borderRadius: 6 }}>
                        {p.projectStatus}
                      </Tag>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={7}>
          <Card variant="borderless" style={{ ...cardShell, height: '100%' }} styles={{ body: { padding: '16px 18px' } }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <Title level={5} style={{ margin: 0, fontWeight: 700, color: '#0F172A' }}>Top Clients</Title>
              <Text
                onClick={() => navigate('/app/clients/master')}
                style={{ fontSize: 12, fontWeight: 700, color: '#6366F1', cursor: 'pointer' }}
              >
                View All →
              </Text>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {(summary?.topClients ?? []).slice(0, 4).map((c, idx) => {
                const clientVal = c.totalValue || 0;
                const maxVal = Math.max(1, stats.totalValue);
                const pct = Math.min(100, Math.round((clientVal / maxVal) * 100));
                const colors = ['#6366F1', '#10B981', '#F59E0B', '#EC4899'];
                return (
                  <div key={c.clientId}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <span style={{ fontWeight: 700, fontSize: 12.5, color: '#0F172A' }}>{c.clientName}</span>
                      <span style={{ fontWeight: 800, fontSize: 12.5, color: '#0F172A' }}>₹{clientVal.toLocaleString('en-IN')}</span>
                    </div>
                    <Progress percent={pct} showInfo={false} size="small" strokeColor={colors[idx % 4]} />
                  </div>
                );
              })}
            </div>
          </Card>
        </Col>
      </Row>

      {/* ROW 3: Project Value Overview + Projects by Status + Pending Balances (aligned straight) */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={9}>
          <Card variant="borderless" style={{ ...cardShell, height: '100%' }} styles={{ body: { padding: '18px 20px' } }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <Title level={5} style={{ margin: 0, fontWeight: 700, color: '#0F172A' }}>
                    Project Value Overview
                  </Title>
                  <Tag style={{ margin: 0, borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', color: '#475569', fontWeight: 600 }}>
                    Monthly
                  </Tag>
                </div>
                <div style={{ height: 190 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyChartData} margin={{ top: 10, right: 10, left: -16, bottom: 0 }} barSize={24}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#94A3B8' }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v: number) => (v >= 100000 ? `₹${(v / 100000).toFixed(0)}L` : `₹${v}`)}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                        formatter={(v: any) => [`₹${Number(v).toLocaleString('en-IN')}`, 'Value']}
                        contentStyle={{
                          borderRadius: 12,
                          border: 'none',
                          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      />
                      <Bar dataKey="value" radius={[10, 10, 10, 10]}>
                        {monthlyChartData.map((_, idx) => (
                          <Cell key={idx} fill={['#A78BFA', '#F9A8D4', '#FB923C', '#FCD34D', '#86EFAC', '#60A5FA'][idx % 6]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </Col>
            <Col xs={24} lg={8}>
              <Card variant="borderless" style={{ ...cardShell, height: '100%' }} styles={{ body: { padding: '18px 20px' } }}>
                <Title level={5} style={{ margin: '0 0 12px', fontWeight: 700, color: '#0F172A' }}>
                  Projects by Status
                </Title>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, height: 190 }}>
                  <div style={{ width: 135, height: 155, flexShrink: 0, filter: 'drop-shadow(0 6px 12px rgba(15, 23, 42, 0.08))' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={priorityDonut} dataKey="value" innerRadius={40} outerRadius={62} paddingAngle={3} stroke="none">
                          {priorityDonut.map((e, idx) => (
                            <Cell key={e.name} fill={['#FB7185', '#FCD34D', '#6EE7B7'][idx % 3]} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {priorityDonut.map((d, idx) => (
                      <div key={d.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, paddingBottom: 8, borderBottom: idx < priorityDonut.length - 1 ? '1px solid #F1F5F9' : 'none' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#475569', fontWeight: 600 }}>
                          <span style={{ width: 9, height: 9, borderRadius: '50%', background: ['#FB7185', '#FCD34D', '#6EE7B7'][idx % 3] }} />
                          {d.name}
                        </span>
                        <strong style={{ color: '#0F172A' }}>{d.value}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            </Col>

        <Col xs={24} lg={7}>
          <Card variant="borderless" style={{ ...cardShell, height: '100%' }} styles={{ body: { padding: '16px 18px' } }}>
            <Title level={5} style={{ margin: '0 0 12px', fontWeight: 700, color: '#0F172A' }}>Pending Balances</Title>
            {loading ? (
              <Skeleton active paragraph={{ rows: 3 }} />
            ) : error ? (
              <Alert type="error" showIcon title={error} />
            ) : summary && pendingProjects.length === 0 ? (
              <Empty description="All payments settled" />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {pendingProjects.map((p, idx) => {
                  const badgeColors = [
                    { bg: '#FFE4E6', color: '#E11D48' },
                    { bg: '#DBEAFE', color: '#2563EB' },
                    { bg: '#D1FAE5', color: '#059669' },
                  ][idx % 3];
                  return (
                    <div key={p.projectId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderRadius: 12, background: '#F8FAFC', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 10, background: badgeColors.bg, color: badgeColors.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <Briefcase size={15} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 12.5, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {p.projectName}
                          </div>
                          <div style={{ fontSize: 11, color: '#64748B' }}>{p.clientName}</div>
                        </div>
                      </div>
                      <Tag color="red" style={{ margin: 0, fontWeight: 700, borderRadius: 8 }}>₹{p.balance.toLocaleString('en-IN')}</Tag>
                    </div>
                  );
                })}
              </div>
            )}
            <div
              onClick={() => navigate('/app/clients/projects')}
              style={{ marginTop: 12, fontSize: 12.5, fontWeight: 700, color: '#6366F1', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <span>View all projects</span>
              <ArrowRight size={14} />
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default ClientDashboardPage;
