import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Typography, Tag, Button, Table, Input, Alert, Spin } from 'antd';
import apiClient from '../../services/apiClient';
import {
  Users,
  UserCheck,
  Calendar,
  Clock,
  Plus,
  Search,
  CheckCircle2,
  FileText,
  Briefcase,
  DollarSign,
  UserPlus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
} from 'recharts';
import { useNavigate } from 'react-router-dom';

const { Title, Text } = Typography;

const MINI_BARS = [{ v: 30 }, { v: 55 }, { v: 40 }, { v: 70 }, { v: 50 }, { v: 85 }, { v: 65 }];
const MINI_WAVE = [{ v: 20 }, { v: 45 }, { v: 35 }, { v: 60 }, { v: 50 }, { v: 80 }, { v: 65 }];
const MINI_LINE = [{ v: 40 }, { v: 30 }, { v: 55 }, { v: 42 }, { v: 68 }, { v: 50 }, { v: 75 }];

export const HrDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [period, setPeriod] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'>('MONTHLY');
  const [searchText, setSearchText] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<any>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiClient
      .get('/employees/hr-dashboard', {
        params: { period, search: searchText || undefined, page, pageSize: 5 },
      })
      .then((res: any) => {
        if (!active) return;
        setDashboard(res.data);
      })
      .catch((err: any) => {
        if (!active) return;
        setError(err?.response?.data?.message || err?.message || 'Failed to load HR dashboard');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [period, searchText, page]);

  const cards = dashboard?.cards || { activeEmployees: 0, presentToday: 0, onTimePct: 0, approvedLeaveToday: 0, pendingApprovals: 0 };
  const overviewSeries = dashboard?.workforceOverview?.series || [];
  const split = dashboard?.attendanceSplit || { present: 0, onLeave: 0, absent: 0, notMarked: 0 };
  const trafficDonut = [
    { name: 'Present', value: split.present || 0, color: '#EC4899' },
    { name: 'On Leave', value: split.onLeave || 0, color: '#7C3AED' },
    { name: 'Absent', value: split.absent || 0, color: '#F59E0B' },
    { name: 'Not Marked', value: split.notMarked || 0, color: '#94A3B8' },
  ];
  const recentActivities = dashboard?.recentActivities || [];
  const tableRows = dashboard?.employeeStatusTable?.rows || [];
  const tableTotal = dashboard?.employeeStatusTable?.total || 0;

  const cardShell: React.CSSProperties = {
    borderRadius: 14,
    border: '1px solid #E2E8F0',
    boxShadow: '0 4px 18px rgba(15, 23, 42, 0.04)',
    background: '#FFFFFF',
    height: '100%',
  };

  return (
    <div style={{ padding: '4px 2px 24px' }}>
      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}
      <Spin spinning={loading}>
      {/* TOP ROW: 4 Vibrant Gradient Mini-Chart Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {[
          {
            title: 'Total Employees',
            val: error ? '-' : String(cards.activeEmployees ?? 0),
            sub: 'Active Staff',
            bg: 'linear-gradient(135deg, #EC4899 0%, #DB2777 100%)',
            type: 'bar',
            route: '/app/hr/employees',
          },
          {
            title: 'Present Today',
            val: error ? '-' : String(cards.presentToday ?? 0),
            sub: error ? '-' : `${cards.onTimePct ?? 0}% On Time`,
            bg: 'linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%)',
            type: 'wave',
            route: '/app/hr/attendance',
          },
          {
            title: 'On Leave Today',
            val: error ? '-' : String(cards.approvedLeaveToday ?? 0),
            sub: 'Approved Leaves',
            bg: 'linear-gradient(135deg, #38BDF8 0%, #0284C7 100%)',
            type: 'line',
            route: '/app/hr/leave',
          },
          {
            title: 'Pending Approvals',
            val: error ? '-' : String(cards.pendingApprovals ?? 0),
            sub: 'Action Required',
            bg: 'linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)',
            type: 'bar',
            route: '/app/hr/leave',
          },
        ].map((c) => (
          <Col xs={24} sm={12} lg={6} key={c.title}>
            <Card
              hoverable
              onClick={() => navigate(c.route)}
              variant="borderless"
              style={{
                borderRadius: 14,
                background: c.bg,
                boxShadow: '0 8px 20px rgba(15, 23, 42, 0.1)',
                height: '100%',
              }}
              styles={{ body: { padding: '16px 18px', background: c.bg, borderRadius: 14 } }}
            >
              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#FFFFFF', opacity: 0.92 }}>{c.title}</div>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 8 }}>
                <div style={{ width: 90, height: 44 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    {c.type === 'bar' ? (
                      <BarChart data={MINI_BARS}>
                        <Bar dataKey="v" fill="rgba(255,255,255,0.75)" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    ) : c.type === 'wave' ? (
                      <AreaChart data={MINI_WAVE}>
                        <Area type="monotone" dataKey="v" stroke="#FFFFFF" strokeWidth={2} fill="rgba(255,255,255,0.28)" />
                      </AreaChart>
                    ) : (
                      <LineChart data={MINI_LINE}>
                        <Line type="monotone" dataKey="v" stroke="#FFFFFF" strokeWidth={2} dot={false} />
                      </LineChart>
                    )}
                  </ResponsiveContainer>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.1 }}>{c.val}</div>
                  <div style={{ fontSize: 11, color: '#FFFFFF', opacity: 0.85, marginTop: 2 }}>{c.sub}</div>
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* MIDDLE ROW: Overview Area Chart (Left) + Donut Traffic (Right) */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} lg={16}>
          <Card variant="borderless" style={cardShell} styles={{ body: { padding: '18px 20px' } }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
              <div>
                <Title level={5} style={{ margin: 0, fontWeight: 700, color: '#0F172A' }}>
                  Workforce Overview
                </Title>
                <Text style={{ fontSize: 12, color: '#94A3B8' }}>Monthly Summary</Text>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  {(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'] as const).map((p) => (
                    <span
                      key={p}
                      onClick={() => setPeriod(p)}
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '4px 8px',
                        borderRadius: 6,
                        cursor: 'pointer',
                        color: period === p ? '#EC4899' : '#64748B',
                        borderBottom: period === p ? '2px solid #EC4899' : '2px solid transparent',
                      }}
                    >
                      {p}
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11.5, color: '#64748B' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#EC4899' }} /> Present
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#7C3AED' }} /> On Leave
                  </span>
                </div>
              </div>
            </div>

            {/* Body: Full-Width Area Chart */}
            <Row gutter={[16, 16]} align="middle">
              <Col xs={24}>
                <div style={{ height: 185 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={overviewSeries} margin={{ top: 12, right: 12, left: -24, bottom: 0 }}>
                      <defs>
                        <linearGradient id="warmStroke" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#F59E0B" />
                          <stop offset="100%" stopColor="#EC4899" />
                        </linearGradient>
                        <linearGradient id="warmFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#EC4899" stopOpacity={0.03} />
                        </linearGradient>
                        <linearGradient id="purpleStroke" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#EC4899" />
                          <stop offset="100%" stopColor="#7C3AED" />
                        </linearGradient>
                        <linearGradient id="purpleFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.32} />
                          <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.03} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                      <Tooltip
                        cursor={{ stroke: '#CBD5E1', strokeWidth: 1, strokeDasharray: '4 4' }}
                        contentStyle={{
                          borderRadius: 10,
                          border: '1px solid #E2E8F0',
                          boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="present"
                        stroke="url(#warmStroke)"
                        strokeWidth={2.5}
                        fill="url(#warmFill)"
                        activeDot={{ r: 5.5, fill: '#F59E0B', stroke: '#FFFFFF', strokeWidth: 2.5 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="leave"
                        stroke="url(#purpleStroke)"
                        strokeWidth={2.5}
                        fill="url(#purpleFill)"
                        activeDot={{ r: 5.5, fill: '#7C3AED', stroke: '#FFFFFF', strokeWidth: 2.5 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Col>
            </Row>

            {/* Bottom 4 Mini Summary Items */}
            <Row gutter={[12, 12]} style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid #F1F5F9' }}>
              {[
                { label: 'Overtime (OT)', val: error ? '-' : `${dashboard?.bottomStats?.currentMonthOtHours ?? 0} hrs`, color: '#EC4899', icon: Clock },
                { label: 'Approved Leaves', val: error ? '-' : `${dashboard?.bottomStats?.approvedLeaveDays ?? 0} Days`, color: '#7C3AED', icon: Calendar },
                { label: 'Earned Leave', val: error ? '-' : `${dashboard?.bottomStats?.earnedLeaveDays ?? 0} Days`, color: '#0EA5E9', icon: Briefcase },
                { label: 'Avg Attendance', val: error ? '-' : `${dashboard?.bottomStats?.averageAttendancePct ?? 0}%`, color: '#F59E0B', icon: UserCheck },
              ].map((m) => {
                const MIcon = m.icon;
                return (
                  <Col xs={12} sm={6} key={m.label}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: '50%',
                          background: m.color,
                          color: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <MIcon size={16} />
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 600 }}>{m.label}</div>
                        <div style={{ fontSize: 14, fontWeight: 800, color: '#0F172A' }}>{m.val}</div>
                      </div>
                    </div>
                  </Col>
                );
              })}
            </Row>
          </Card>
        </Col>

        {/* Right: Attendance Donut */}
        <Col xs={24} lg={8}>
          <Card variant="borderless" style={cardShell} styles={{ body: { padding: '18px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' } }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Title level={5} style={{ margin: 0, fontWeight: 700, color: '#0F172A' }}>
                Attendance Split
              </Title>
              <Tag style={{ margin: 0, borderRadius: 999, background: '#F1F5F9', border: 'none', color: '#475569', fontWeight: 600, fontSize: 11 }}>
                Today
              </Tag>
            </div>
            <div style={{ height: 172, margin: '8px 0', position: 'relative' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={trafficDonut} dataKey="value" innerRadius={54} outerRadius={74} paddingAngle={3} cornerRadius={4} stroke="none">
                    {trafficDonut.map((e: any) => (
                      <Cell key={e.name} fill={e.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#0F172A', lineHeight: 1.1 }}>
                  {trafficDonut.reduce((s, t) => s + Number(t.value || 0), 0)}
                </div>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#64748B', marginTop: 2 }}>Employees</div>
              </div>
            </div>
            <Row gutter={[8, 8]} style={{ paddingTop: 10, borderTop: '1px solid #F1F5F9' }}>
              {trafficDonut.map((t: any) => {
                const totalSplit = trafficDonut.reduce((s, x) => s + Number(x.value || 0), 0);
                const pct = totalSplit > 0 ? Math.round((Number(t.value || 0) / totalSplit) * 100) : 0;
                return (
                  <Col span={12} key={t.name}>
                    <div style={{ background: '#F8FAFC', borderRadius: 10, padding: '8px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '1px solid #F1F5F9' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#475569', fontWeight: 500 }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: t.color, flexShrink: 0 }} />
                        {t.name}
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#0F172A' }}>
                        {t.value} <span style={{ fontSize: 11, fontWeight: 600, color: '#94A3B8' }}>({pct}%)</span>
                      </div>
                    </div>
                  </Col>
                );
              })}
            </Row>
          </Card>
        </Col>
      </Row>

      {/* BOTTOM ROW: Recent Activities (Left) + Employee & Leave Status Table (Right) */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={8}>
          <Card variant="borderless" style={cardShell} styles={{ body: { padding: '20px 22px' } }}>
            <Title level={5} style={{ margin: '0 0 18px', fontWeight: 700, color: '#0F172A' }}>
              Recent activities
            </Title>
            <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 18 }}>
              {recentActivities.map((act: any, idx: number) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 14, position: 'relative' }}>
                  {idx < recentActivities.length - 1 && (
                    <div
                      style={{
                        position: 'absolute',
                        left: 4,
                        top: 14,
                        bottom: -18,
                        width: 1.5,
                        background: '#E2E8F0',
                      }}
                    />
                  )}
                  <div
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: act.color,
                      marginTop: 5,
                      flexShrink: 0,
                      zIndex: 1,
                    }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', lineHeight: 1.3 }}>{act.title}</div>
                    <div style={{ fontSize: 12, color: '#64748B', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {act.sub}
                    </div>
                    <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>{act.time}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={16}>
          <Card variant="borderless" style={cardShell} styles={{ body: { padding: '18px 20px' } }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
              <Title level={5} style={{ margin: 0, fontWeight: 700, color: '#0F172A' }}>
                Employee status
              </Title>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Input
                  placeholder="Search employees"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  style={{ width: 220, height: 36, borderRadius: 10, backgroundColor: '#FFFFFF' }}
                />
                <Button
                  type="primary"
                  icon={<Plus size={14} />}
                  onClick={() => navigate('/app/hr/employees')}
                  style={{
                    background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                    border: 'none',
                    borderRadius: 10,
                    height: 36,
                    padding: '0 16px',
                    boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)',
                    fontWeight: 700,
                    fontSize: 12,
                  }}
                >
                  Add employee
                </Button>
              </div>
            </div>

            <Table
              dataSource={tableRows}
              pagination={{ pageSize: 5, size: 'small' }}
              size="middle"
              columns={[
                {
                  title: 'Employee',
                  dataIndex: 'name',
                  key: 'name',
                  render: (v: string, r: any) => {
                    const initials = String(v || 'EM')
                      .split(/\s+/)
                      .map((p) => p[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase();
                    return (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: '50%',
                            background: '#EEF2FF',
                            color: '#4F46E5',
                            fontWeight: 700,
                            fontSize: 12,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {initials}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: '#0F172A', fontSize: 13 }}>{v}</div>
                          <div style={{ fontSize: 11, color: '#94A3B8' }}>{r.empId}</div>
                        </div>
                      </div>
                    );
                  },
                },
                { title: 'Department', dataIndex: 'dept', key: 'dept', render: (d: string) => <span style={{ color: '#475569' }}>{d}</span> },
                {
                  title: 'Attendance',
                  dataIndex: 'attendance',
                  key: 'attendance',
                  render: (v: string) => {
                    const num = parseInt(String(v || '0'), 10) || 0;
                    const barColor = num >= 95 ? '#10B981' : '#3B82F6';
                    return (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 130 }}>
                        <div style={{ flex: 1, height: 6, borderRadius: 999, background: '#E2E8F0', overflow: 'hidden' }}>
                          <div style={{ width: `${Math.min(100, num)}%`, height: '100%', background: barColor, borderRadius: 999 }} />
                        </div>
                        <span style={{ fontWeight: 600, fontSize: 12, color: '#334155', width: 34 }}>{v}</span>
                      </div>
                    );
                  },
                },
                {
                  title: 'Status',
                  dataIndex: 'status',
                  key: 'status',
                  render: (s: string) => {
                    const isLeave = s.toLowerCase().includes('leave');
                    const isPending = s.toLowerCase().includes('pending');
                    const bg = isLeave ? '#F3E8FF' : isPending ? '#FEF3C7' : '#ECFDF5';
                    const color = isLeave ? '#7C3AED' : isPending ? '#D97706' : '#059669';
                    return (
                      <Tag style={{ background: bg, color, border: 'none', borderRadius: 999, padding: '2px 12px', fontWeight: 700, fontSize: 11 }}>
                        {s}
                      </Tag>
                    );
                  },
                },
              ]}
            />
          </Card>
        </Col>
      </Row>
      </Spin>
    </div>
  );
};

export default HrDashboardPage;
