import React from 'react';
import { Card, Row, Col, Typography, Tag, Button, Space } from 'antd';
import {
  Users,
  UserCheck,
  Calendar,
  UserX,
  ArrowRight,
  Activity,
  UserPlus,
  FileText,
  Clock,
  Zap,
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const SPARK = [{ v: 10 }, { v: 14 }, { v: 12 }, { v: 18 }, { v: 16 }, { v: 24 }];
const EMP_TREND = [
  { m: 'Jul', v: 148 },
  { m: 'Aug', v: 152 },
  { m: 'Sep', v: 156 },
  { m: 'Oct', v: 160 },
  { m: 'Nov', v: 164 },
  { m: 'Dec', v: 176 },
];

export const HrDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  const attendanceDonut = [
    { name: 'Present', value: 162, color: '#2563EB' },
    { name: 'On Leave', value: 8, color: '#F59E0B' },
    { name: 'Absent', value: 6, color: '#EF4444' },
  ];

  const leaveDonut = [
    { name: 'Casual Leave', value: 48, color: '#2563EB' },
    { name: 'Sick Leave', value: 32, color: '#10B981' },
    { name: 'Earned Leave', value: 28, color: '#F59E0B' },
    { name: 'Others', value: 16, color: '#94A3B8' },
  ];

  const cardStyle: React.CSSProperties = {
    borderRadius: 16,
    border: '1px solid #E2E8F0',
    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
    height: '100%',
  };

  return (
    <div style={{ padding: 24, background: '#F5F9FF', minHeight: '100%' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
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
              boxShadow: '0 4px 12px rgba(109, 40, 217, 0.25)',
            }}
          >
            <Users size={22} color="#FFFFFF" />
          </div>
          <div>
            <Title level={3} style={{ margin: 0, color: '#1E1B4B', fontWeight: 700 }}>HR Dashboard</Title>
            <Text style={{ color: '#64748B', fontSize: 13 }}>Manage your workforce efficiently</Text>
          </div>
        </div>
        <Tag
          icon={<Calendar size={13} style={{ marginRight: 6, verticalAlign: 'middle' }} />}
          style={{ padding: '6px 12px', borderRadius: 10, background: '#FFFFFF', border: '1px solid #E2E8F0' }}
        >
          {dayjs().format('ddd, DD MMM YYYY')}
        </Tag>
      </div>

      {/* 4 KPI Cards with Sparklines */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {[
          { title: 'Total Employees', val: '176', delta: '↑ 12%', color: '#2563EB', bg: '#EAF2FF', icon: Users, route: '/app/hr/employees' },
          { title: 'Present Today', val: '162', delta: '↑ 8%', color: '#10B981', bg: '#DCFCE7', icon: UserCheck, route: '/app/hr/attendance' },
          { title: 'On Leave Today', val: '8', delta: '↓ 2%', color: '#F59E0B', bg: '#FEF3C7', icon: Calendar, route: '/app/hr/leaves' },
          { title: 'Absent Today', val: '6', delta: '↓ 1%', color: '#EF4444', bg: '#FEE2E2', icon: UserX, route: '/app/hr/attendance' },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <Col xs={24} sm={12} lg={6} key={k.title}>
              <Card hoverable onClick={() => navigate(k.route)} style={cardStyle} bodyStyle={{ padding: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: k.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={18} color={k.color} />
                  </div>
                  <div>
                    <Text style={{ fontSize: 12, color: '#64748B', display: 'block' }}>{k.title}</Text>
                    <Space size={6}>
                      <Title level={4} style={{ margin: 0, color: '#1E1B4B' }}>{k.val}</Title>
                      <Text style={{ fontSize: 11, color: k.color, fontWeight: 600 }}>{k.delta}</Text>
                    </Space>
                  </div>
                </div>
                <div style={{ height: 36 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={SPARK}>
                      <Area type="monotone" dataKey="v" stroke={k.color} fill={k.bg} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </Col>
          );
        })}
      </Row>

      {/* 3 Analytics Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={8}>
          <Card title={<span style={{ color: '#1E1B4B', fontWeight: 600 }}>Attendance Overview</span>} style={cardStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 140, height: 140, position: 'relative', flexShrink: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={attendanceDonut} dataKey="value" innerRadius={44} outerRadius={62} paddingAngle={2}>
                      {attendanceDonut.map((d, i) => <Cell key={i} fill={d.color} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                  <Text strong style={{ fontSize: 20, color: '#1E1B4B', lineHeight: 1.1 }}>92%</Text>
                  <Text style={{ fontSize: 11, color: '#64748B' }}>Attendance</Text>
                </div>
              </div>
              <Space direction="vertical" size={10} style={{ flex: 1 }}>
                {attendanceDonut.map((d) => (
                  <div key={d.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                    <Space size={8}>
                      <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: d.color }} />
                      <Text style={{ color: '#475569' }}>{d.name}</Text>
                    </Space>
                    <Text strong style={{ color: '#1E1B4B' }}>{d.value}</Text>
                  </div>
                ))}
              </Space>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card title={<span style={{ color: '#1E1B4B', fontWeight: 600 }}>Employee Trend</span>} style={cardStyle}>
            <div style={{ height: 145 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={EMP_TREND}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="m" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[140, 185]} hide />
                  <Tooltip />
                  <Area type="monotone" dataKey="v" stroke="#2563EB" fill="#EAF2FF" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card title={<span style={{ color: '#1E1B4B', fontWeight: 600 }}>Leave Summary</span>} style={cardStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 140, height: 140, position: 'relative', flexShrink: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={leaveDonut} dataKey="value" innerRadius={44} outerRadius={62} paddingAngle={2}>
                      {leaveDonut.map((d, i) => <Cell key={i} fill={d.color} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                  <Text strong style={{ fontSize: 20, color: '#1E1B4B', lineHeight: 1.1 }}>124</Text>
                  <Text style={{ fontSize: 11, color: '#64748B' }}>Total Leaves</Text>
                </div>
              </div>
              <Space direction="vertical" size={8} style={{ flex: 1 }}>
                {leaveDonut.map((d) => (
                  <div key={d.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                    <Space size={8}>
                      <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: d.color }} />
                      <Text style={{ color: '#475569' }}>{d.name}</Text>
                    </Space>
                    <Text strong style={{ color: '#1E1B4B' }}>{d.value}</Text>
                  </div>
                ))}
              </Space>
            </div>
          </Card>
        </Col>
      </Row>

      {/* 3 Bottom Cards */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={9}>
          <Card title={<Space><Activity size={16} color="#2563EB" /><span>Recent Activities</span></Space>} style={cardStyle}>
            <Space direction="vertical" style={{ width: '100%' }} size={10}>
              {[
                { time: '10:45 AM', text: 'New employee registered: Priya Sharma', tag: 'HR', color: 'purple' },
                { time: '09:30 AM', text: 'Leave approved for Suresh Kumar', tag: 'Leave', color: 'green' },
                { time: 'Yesterday', text: 'Attendance updated for Chennai HQ', tag: 'Attendance', color: 'blue' },
                { time: 'Yesterday', text: 'Payroll processed for October 2026', tag: 'Payroll', color: 'geekblue' },
              ].map((a, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid #F1F5F9' }}>
                  <Space>
                    <Text type="secondary" style={{ fontSize: 12, width: 65 }}>{a.time}</Text>
                    <Text style={{ fontSize: 13 }}>{a.text}</Text>
                  </Space>
                  <Tag color={a.color}>{a.tag}</Tag>
                </div>
              ))}
            </Space>
          </Card>
        </Col>

        <Col xs={24} lg={9}>
          <Card
            title={<Space><Calendar size={16} color="#2563EB" /><span>Upcoming Events</span></Space>}
            extra={<Button type="link" onClick={() => navigate('/app/calendar')}>View Calendar <ArrowRight size={13} /></Button>}
            style={cardStyle}
          >
            <Space direction="vertical" style={{ width: '100%' }} size={10}>
              {[
                { day: '10 Dec', title: 'Team Standup Meeting', sub: '10:00 AM • Online', tag: 'Meeting', color: 'purple' },
                { day: '11 Dec', title: 'Interview - Developer', sub: '11:00 AM • Conference Room', tag: 'Recruitment', color: 'green' },
                { day: '12 Dec', title: 'Payroll Processing', sub: 'All Day', tag: 'Payroll', color: 'blue' },
              ].map((e, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid #F1F5F9' }}>
                  <Space>
                    <Tag color="purple">{e.day}</Tag>
                    <div>
                      <Text strong style={{ display: 'block', fontSize: 13 }}>{e.title}</Text>
                      <Text type="secondary" style={{ fontSize: 11 }}>{e.sub}</Text>
                    </div>
                  </Space>
                  <Tag color={e.color}>{e.tag}</Tag>
                </div>
              ))}
            </Space>
          </Card>
        </Col>

        <Col xs={24} lg={6}>
          <Card title={<Space><Zap size={16} color="#2563EB" /><span>Quick Actions</span></Space>} style={cardStyle}>
            <Space direction="vertical" style={{ width: '100%' }} size={10}>
              {[
                { label: 'Add Employee', icon: UserPlus, bg: '#EAF2FF', color: '#2563EB', route: '/app/hr/employees/add' },
                { label: 'Apply Leave', icon: Calendar, bg: '#DCFCE7', color: '#10B981', route: '/app/hr/leaves' },
                { label: 'View Reports', icon: FileText, bg: '#FEF3C7', color: '#D97706', route: '/app/reports' },
                { label: 'Mark Attendance', icon: Clock, bg: '#E0E7FF', color: '#4F46E5', route: '/app/hr/attendance' },
              ].map((q) => {
                const Icon = q.icon;
                return (
                  <div
                    key={q.label}
                    onClick={() => navigate(q.route)}
                    style={{
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      borderRadius: 12,
                      border: '1px solid #E2E8F0',
                      background: '#FFFFFF',
                      boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
                    }}
                  >
                    <Space size={10}>
                      <div style={{ width: 32, height: 32, borderRadius: 9, background: q.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Icon size={16} color={q.color} />
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 600, color: '#1E1B4B' }}>{q.label}</span>
                    </Space>
                    <ArrowRight size={14} color="#94A3B8" />
                  </div>
                );
              })}
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default HrDashboardPage;
