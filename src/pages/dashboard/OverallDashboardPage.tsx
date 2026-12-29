import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Card, Row, Col, Typography, Tag, Button, Space, Spin, Alert } from 'antd';
import { HrDashboardPage } from '../hr/HrDashboardPage';
import { ClientDashboardPage } from '../clients/ClientDashboardPage';
import { Users, Briefcase, IndianRupee, CheckSquare, Calendar, ArrowRight, Activity } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, BarChart, Bar, XAxis, Tooltip } from 'recharts';
import { Navigate, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { superAdminService } from '../../services/superAdminService';
import { AdminMonitoringPanel } from './AdminMonitoringPanel';

const { Title, Text } = Typography;

interface OverviewData {
  kpis?: {
    activeEmployees: number;
    activeProjects: number;
    totalRevenue: number;
    pendingTasks: number;
    revenueDeltaPct: number | null;
    revenueSparkline: Array<{ v: number }> | null;
  };
  hrOverview?: {
    presentToday: number;
    onLeaveToday: number;
    absentToday: number;
    notMarkedToday: number;
    totalMarked: number;
    activeEmployees: number;
    presentPct: number | null;
  };
  projectOverview?: {
    totalActive: number;
    onTrack: number;
    atRisk: number;
    delayed: number;
  };
  financeSummary?: {
    totalRevenue: number;
    deltaPct: number | null;
    monthlyPayments: Array<{ m: string; v: number }>;
  };
  recentActivities?: Array<{
    id: string;
    actorName: string;
    action: string;
    module: string;
    details: string;
    createdAt: string;
  }>;
  upcomingEvents?: Array<{
    id: string;
    title: string;
    category: string;
    eventType: string;
    eventDate: string;
    startTime: string;
    endTime: string;
    location: string | null;
  }>;
}

export const OverallDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeRole, setActiveRole] = useState<string>(() => localStorage.getItem('erp_it_active_role') || 'Super Admin');
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onRoleChange = () => setActiveRole(localStorage.getItem('erp_it_active_role') || 'Super Admin');
    window.addEventListener('erp-role-changed', onRoleChange);
    return () => window.removeEventListener('erp-role-changed', onRoleChange);
  }, []);

  const authRoleUpper = String(user?.role || '').toUpperCase().replace(/[\s-]+/g, '_');
  const isRedirectedOrDelegated =
    authRoleUpper === 'EMPLOYEE' ||
    authRoleUpper === 'HR' ||
    authRoleUpper === 'HR_MANAGER' ||
    authRoleUpper === 'RECRUITER' ||
    activeRole === 'HR Manager' ||
    activeRole === 'Recruiter' ||
    authRoleUpper === 'PROJECT_MANAGER' ||
    authRoleUpper === 'FINANCE' ||
    activeRole === 'Project Manager' ||
    activeRole === 'Finance';

  useEffect(() => {
    if (isRedirectedOrDelegated) return;
    let mounted = true;
    setLoading(true);
    setError(null);
    superAdminService
      .getOverview()
      .then((res) => {
        if (mounted) setOverview(res);
      })
      .catch((err) => {
        if (mounted) setError(err?.response?.data?.message || 'Failed to load dashboard overview');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [isRedirectedOrDelegated]);

  if (authRoleUpper === 'EMPLOYEE') {
    return <Navigate to="/app/employee/dashboard" replace />;
  }
  if (
    authRoleUpper === 'HR' ||
    authRoleUpper === 'HR_MANAGER' ||
    authRoleUpper === 'RECRUITER' ||
    activeRole === 'HR Manager' ||
    activeRole === 'Recruiter'
  ) {
    return <HrDashboardPage />;
  }
  if (
    authRoleUpper === 'PROJECT_MANAGER' ||
    authRoleUpper === 'FINANCE' ||
    activeRole === 'Project Manager' ||
    activeRole === 'Finance'
  ) {
    return <ClientDashboardPage />;
  }

  const kpis = overview?.kpis;
  const totalRevenue = kpis?.totalRevenue ?? 0;
  const revenueDelta = kpis?.revenueDeltaPct ?? null;
  const revenueSpark = kpis?.revenueSparkline ?? null;

  const hr = overview?.hrOverview;
  const hrDonut = [
    { name: 'Present', value: hr?.presentToday ?? 0, color: '#2563EB' },
    { name: 'On Leave', value: hr?.onLeaveToday ?? 0, color: '#F59E0B' },
    { name: 'Absent', value: hr?.absentToday ?? 0, color: '#EF4444' },
    { name: 'Not Marked', value: hr?.notMarkedToday ?? 0, color: '#94A3B8' },
  ];

  const proj = overview?.projectOverview;
  const projDonut = [
    { name: 'On Track', value: proj?.onTrack ?? 0, color: '#10B981' },
    { name: 'At Risk', value: proj?.atRisk ?? 0, color: '#F59E0B' },
    { name: 'Delayed', value: proj?.delayed ?? 0, color: '#EF4444' },
  ];

  const financeSeries = overview?.financeSummary?.monthlyPayments ?? [];
  const financeDelta = overview?.financeSummary?.deltaPct ?? null;
  const recentActivities = overview?.recentActivities ?? [];
  const upcomingEvents = overview?.upcomingEvents ?? [];

  const cardStyle: React.CSSProperties = {
    borderRadius: 20,
    border: '1px solid rgba(255, 255, 255, 0.85)',
    background: 'rgba(255, 255, 255, 0.72)',
    backdropFilter: 'blur(14px)',
    boxShadow: '0 8px 28px rgba(30, 58, 138, 0.07)',
  };

  const formatRevenueKpi = (val: number) => {
    if (val >= 100000) return `₹${(val / 100000).toFixed(1)} L`;
    return `₹${val.toLocaleString('en-IN')}`;
  };

  return (
    <div style={{ padding: 24, background: 'linear-gradient(135deg, #EEF2FF 0%, #DBEAFE 52%, #E0E7FF 100%)', minHeight: '100%', borderRadius: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0, color: '#0F172A', fontWeight: 800 }}>Welcome back!</Title>
          <Text style={{ color: '#475569' }}>Here's what's happening with your organization today.</Text>
        </div>
        <Tag icon={<Calendar size={13} style={{ marginRight: 6, verticalAlign: 'middle' }} />} style={{ padding: '6px 14px', borderRadius: 20, background: 'rgba(255, 255, 255, 0.8)', border: '1px solid rgba(255, 255, 255, 0.9)', fontWeight: 600 }}>
          {dayjs().format('ddd, DD MMM YYYY')}
        </Tag>
      </div>

      {error && (
        <Alert type="error" message={error} showIcon style={{ marginBottom: 16, borderRadius: 12 }} />
      )}

      <Spin spinning={loading}>
        {/* 4 KPI Cards */}
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          {[
            {
              title: 'Total Employees',
              val: kpis ? String(kpis.activeEmployees) : '—',
              delta: null as string | null,
              spark: null as Array<{ v: number }> | null,
              color: '#2563EB',
              bg: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
              border: '#BFDBFE',
              iconBg: '#2563EB',
              fill: 'rgba(37, 99, 235, 0.16)',
              icon: Users,
            },
            {
              title: 'Active Projects',
              val: kpis ? String(kpis.activeProjects) : '—',
              delta: null as string | null,
              spark: null as Array<{ v: number }> | null,
              color: '#059669',
              bg: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
              border: '#A7F3D0',
              iconBg: '#10B981',
              fill: 'rgba(16, 185, 129, 0.16)',
              icon: Briefcase,
            },
            {
              title: 'Total Revenue',
              val: kpis ? formatRevenueKpi(totalRevenue) : '—',
              delta: revenueDelta !== null ? `${revenueDelta >= 0 ? '↑' : '↓'} ${Math.abs(revenueDelta)}%` : null,
              spark: revenueSpark,
              color: '#D97706',
              bg: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
              border: '#FDE68A',
              iconBg: '#F59E0B',
              fill: 'rgba(245, 158, 11, 0.16)',
              icon: IndianRupee,
            },
            {
              title: 'Pending Tasks',
              val: kpis ? String(kpis.pendingTasks) : '—',
              delta: null as string | null,
              spark: null as Array<{ v: number }> | null,
              color: '#E11D48',
              bg: 'linear-gradient(135deg, #FFF1F2 0%, #FFE4E6 100%)',
              border: '#FECDD3',
              iconBg: '#F43F5E',
              fill: 'rgba(244, 63, 94, 0.16)',
              icon: CheckSquare,
            },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <Col xs={24} sm={12} lg={6} key={k.title}>
                <Card
                  variant="borderless"
                  style={{ borderRadius: 18, background: k.bg, border: `1px solid ${k.border}`, boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)', height: '100%' }}
                  styles={{ body: { padding: 18, background: k.bg, borderRadius: 18 } }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: k.spark ? 8 : 0 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 12, background: k.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Icon size={18} color="#FFFFFF" />
                    </div>
                    <div>
                      <Text style={{ fontSize: 12, color: '#475569', display: 'block', fontWeight: 600 }}>{k.title}</Text>
                      <Space size={6}>
                        <Title level={4} style={{ margin: 0, color: '#0F172A', fontWeight: 800 }}>{k.val}</Title>
                        {k.delta && <Text style={{ fontSize: 11, color: k.color, fontWeight: 700 }}>{k.delta}</Text>}
                      </Space>
                    </div>
                  </div>
                  {k.spark && (
                    <div style={{ height: 36 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={k.spark}>
                          <Area type="monotone" dataKey="v" stroke={k.color} fill={k.fill} strokeWidth={2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </Card>
              </Col>
            );
          })}
        </Row>

        {/* 3 Overview Cards */}
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          <Col xs={24} lg={8}>
            <Card
              title={<span style={{ color: '#1E1B4B', fontWeight: 600 }}>HR Overview</span>}
              extra={<Button type="link" onClick={() => navigate('/app/hr')}>View Details <ArrowRight size={13} /></Button>}
              style={{ ...cardStyle, height: '100%' }}
            >
              {hr && (hr.activeEmployees > 0 || hr.totalMarked > 0) ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ width: 145, height: 120, position: 'relative' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={hrDonut}
                          dataKey="value"
                          startAngle={180}
                          endAngle={0}
                          cy="82%"
                          innerRadius={44}
                          outerRadius={64}
                          paddingAngle={3}
                          stroke="none"
                        >
                          {hrDonut.map((d, i) => <Cell key={i} fill={d.color} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div style={{ position: 'absolute', bottom: 12, left: 0, right: 0, textAlign: 'center', pointerEvents: 'none' }}>
                      <div style={{ fontSize: 18, fontWeight: 800, color: '#0F172A', lineHeight: 1 }}>
                        {hr.presentPct !== null ? `${hr.presentPct}%` : '—'}
                      </div>
                      <div style={{ fontSize: 10, color: '#64748B', fontWeight: 600 }}>Present</div>
                    </div>
                  </div>
                  <Space orientation="vertical" size={6}>
                    {hrDonut.map((d) => (
                      <div key={d.name} style={{ fontSize: 13 }}>
                        <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: d.color, marginRight: 8 }} />
                        <Text>{d.name}: </Text><Text strong>{d.value}</Text>
                      </div>
                    ))}
                  </Space>
                </div>
              ) : (
                <div style={{ height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Text type="secondary">No data</Text>
                </div>
              )}
            </Card>
          </Col>

          <Col xs={24} lg={8}>
            <Card
              title={<span style={{ color: '#1E1B4B', fontWeight: 600 }}>Project Overview</span>}
              extra={<Button type="link" onClick={() => navigate('/app/clients/projects')}>View Details <ArrowRight size={13} /></Button>}
              style={{ ...cardStyle, height: '100%' }}
            >
              {proj && proj.totalActive > 0 ? (
                <div style={{ height: 135 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={projDonut} barSize={28} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }} />
                      <Bar dataKey="value" radius={[8, 8, 8, 8]}>
                        {projDonut.map((d, i) => <Cell key={i} fill={d.color} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div style={{ height: 135, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Text type="secondary">No data</Text>
                </div>
              )}
            </Card>
          </Col>

          <Col xs={24} lg={8}>
            <Card
              title={<span style={{ color: '#1E1B4B', fontWeight: 600 }}>Finance Summary</span>}
              extra={<Button type="link" onClick={() => navigate('/app/clients/payments')}>View Details <ArrowRight size={13} /></Button>}
              style={{ ...cardStyle, height: '100%' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <Title level={3} style={{ margin: 0, color: '#1E1B4B' }}>₹{totalRevenue.toLocaleString('en-IN')}</Title>
                {financeDelta !== null && (
                  <Tag color={financeDelta >= 0 ? 'green' : 'red'} style={{ margin: 0, borderRadius: 12, fontWeight: 700 }}>
                    {financeDelta >= 0 ? `+${financeDelta}%` : `${financeDelta}%`}
                  </Tag>
                )}
              </div>
              {financeSeries.some((x) => x.v > 0) ? (
                <div style={{ height: 110 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={financeSeries}>
                      <XAxis dataKey="m" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <Tooltip formatter={(val) => [`₹${Number(val ?? 0).toLocaleString('en-IN')}`, 'Payments']} />
                      <Area
                        type="monotone"
                        dataKey="v"
                        stroke="#2563EB"
                        fill="#DBEAFE"
                        strokeWidth={2.5}
                        dot={{ r: 3.5, fill: '#2563EB', stroke: '#FFFFFF', strokeWidth: 2 }}
                        activeDot={{ r: 5.5, fill: '#2563EB', stroke: '#FFFFFF', strokeWidth: 2.5 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div style={{ height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Text type="secondary">No data</Text>
                </div>
              )}
            </Card>
          </Col>
        </Row>

        {/* Bottom Panels */}
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={14}>
            <Card
              title={<Space><Activity size={16} color="#2563EB" /><span>Recent Activities</span></Space>}
              style={{ ...cardStyle, height: '100%' }}
            >
              {recentActivities.length > 0 ? (
                <Space orientation="vertical" style={{ width: '100%' }} size={10}>
                  {recentActivities.map((a) => (
                    <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: 12, background: 'rgba(248, 250, 252, 0.85)', border: '1px solid #F1F5F9', gap: 12 }}>
                      <Space size={10}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#2563EB', display: 'inline-block', flexShrink: 0 }} />
                        <Text type="secondary" style={{ fontSize: 12, minWidth: 110, fontWeight: 600 }}>
                          {dayjs(a.createdAt).format('DD MMM, hh:mm A')}
                        </Text>
                        <Text style={{ fontWeight: 600, color: '#0F172A' }}>
                          {a.details || `${a.actorName} — ${a.action}`}
                        </Text>
                      </Space>
                      <Tag color="blue" style={{ margin: 0, borderRadius: 12, fontWeight: 700 }}>{a.module}</Tag>
                    </div>
                  ))}
                </Space>
              ) : (
                <div style={{ padding: '24px 0', textAlign: 'center' }}>
                  <Text type="secondary">No data</Text>
                </div>
              )}
            </Card>
          </Col>

          <Col xs={24} lg={10}>
            <Card
              title={<Space><Calendar size={16} color="#2563EB" /><span>Upcoming Events</span></Space>}
              extra={<Button type="link" onClick={() => navigate('/app/calendar')}>View Calendar <ArrowRight size={13} /></Button>}
              style={{ ...cardStyle, height: '100%' }}
            >
              {upcomingEvents.length > 0 ? (
                <Space orientation="vertical" style={{ width: '100%' }} size={10}>
                  {upcomingEvents.map((e) => (
                    <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid #F1F5F9' }}>
                      <Space>
                        <Tag color="purple">{dayjs(e.eventDate).format('DD MMM')}</Tag>
                        <div>
                          <Text strong style={{ display: 'block', fontSize: 13 }}>{e.title}</Text>
                          <Text type="secondary" style={{ fontSize: 11 }}>
                            {dayjs(e.startTime).format('hh:mm A')} • {e.location || e.eventType}
                          </Text>
                        </div>
                      </Space>
                      <Tag color="blue">{e.category}</Tag>
                    </div>
                  ))}
                </Space>
              ) : (
                <div style={{ padding: '24px 0', textAlign: 'center' }}>
                  <Text type="secondary">No data</Text>
                </div>
              )}
            </Card>
          </Col>
        </Row>
      </Spin>
      <AdminMonitoringPanel />
    </div>
  );
};

export default OverallDashboardPage;
