import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Typography, Tag, Button, Space } from 'antd';
import { HrDashboardPage } from '../hr/HrDashboardPage';
import { ClientDashboardPage } from '../clients/ClientDashboardPage';
import { Users, Briefcase, IndianRupee, CheckSquare, Calendar, ArrowRight, Activity } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, XAxis, Tooltip } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { clientStore } from '../clients/clientStore';
import { AdminMonitoringPanel } from './AdminMonitoringPanel';

const { Title, Text } = Typography;

const SPARK_DATA = [{ v: 10 }, { v: 14 }, { v: 12 }, { v: 18 }, { v: 16 }, { v: 24 }];
const FINANCE_DATA = [
  { m: 'Jul', v: 45 },
  { m: 'Aug', v: 62 },
  { m: 'Sep', v: 58 },
  { m: 'Oct', v: 80 },
  { m: 'Nov', v: 72 },
  { m: 'Dec', v: 95 },
];

export const OverallDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeRole, setActiveRole] = useState<string>(() => localStorage.getItem('erp_it_active_role') || 'Super Admin');

  useEffect(() => {
    const onRoleChange = () => setActiveRole(localStorage.getItem('erp_it_active_role') || 'Super Admin');
    window.addEventListener('erp-role-changed', onRoleChange);
    return () => window.removeEventListener('erp-role-changed', onRoleChange);
  }, []);

  if (activeRole === 'HR Manager' || activeRole === 'Recruiter') {
    return <HrDashboardPage />;
  }
  if (activeRole === 'Project Manager' || activeRole === 'Finance') {
    return <ClientDashboardPage />;
  }

  const projects = clientStore.getProjects();
  const totalRevenue = projects.reduce((s, p) => s + p.projectValue, 0);

  const hrDonut = [
    { name: 'Present', value: 162, color: '#2563EB' },
    { name: 'On Leave', value: 8, color: '#F59E0B' },
    { name: 'Absent', value: 6, color: '#EF4444' },
  ];

  const projDonut = [
    { name: 'On Track', value: Math.max(1, projects.filter((p) => p.projectStatus === 'In Progress').length), color: '#10B981' },
    { name: 'At Risk', value: 1, color: '#F59E0B' },
    { name: 'Delayed', value: 1, color: '#EF4444' },
  ];

  const cardStyle: React.CSSProperties = {
    borderRadius: 16,
    border: '1px solid #E2E8F0',
    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
  };

  return (
    <div style={{ padding: 24, background: '#F5F9FF', minHeight: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0, color: '#1E1B4B', fontWeight: 700 }}>Welcome back!</Title>
          <Text style={{ color: '#64748B' }}>Here's what's happening with your organization today.</Text>
        </div>
        <Tag icon={<Calendar size={13} style={{ marginRight: 6, verticalAlign: 'middle' }} />} style={{ padding: '6px 12px', borderRadius: 10, background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
          Mon, 09 Dec 2026
        </Tag>
      </div>

      {/* 4 KPI Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {[
          { title: 'Total Employees', val: '176', delta: '↑ 12%', color: '#2563EB', bg: '#EAF2FF', icon: Users },
          { title: 'Active Projects', val: String(projects.length), delta: '↑ 8%', color: '#10B981', bg: '#DCFCE7', icon: Briefcase },
          { title: 'Total Revenue', val: `₹${(totalRevenue / 100000).toFixed(1)} L`, delta: '↑ 15%', color: '#F59E0B', bg: '#FEF3C7', icon: IndianRupee },
          { title: 'Pending Tasks', val: '18', delta: '↓ 5%', color: '#EF4444', bg: '#FEE2E2', icon: CheckSquare },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <Col xs={24} sm={12} lg={6} key={k.title}>
              <Card style={cardStyle} bodyStyle={{ padding: 18 }}>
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
                    <AreaChart data={SPARK_DATA}>
                      <Area type="monotone" dataKey="v" stroke={k.color} fill={k.bg} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 140, height: 140 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={hrDonut} dataKey="value" innerRadius={42} outerRadius={62}>
                      {hrDonut.map((d, i) => <Cell key={i} fill={d.color} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <Space direction="vertical" size={6}>
                {hrDonut.map((d) => (
                  <div key={d.name} style={{ fontSize: 13 }}>
                    <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: d.color, marginRight: 8 }} />
                    <Text>{d.name}: </Text><Text strong>{d.value}</Text>
                  </div>
                ))}
              </Space>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card
            title={<span style={{ color: '#1E1B4B', fontWeight: 600 }}>Project Overview</span>}
            extra={<Button type="link" onClick={() => navigate('/app/clients/projects')}>View Details <ArrowRight size={13} /></Button>}
            style={{ ...cardStyle, height: '100%' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 140, height: 140 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={projDonut} dataKey="value" innerRadius={42} outerRadius={62}>
                      {projDonut.map((d, i) => <Cell key={i} fill={d.color} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <Space direction="vertical" size={6}>
                {projDonut.map((d) => (
                  <div key={d.name} style={{ fontSize: 13 }}>
                    <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: d.color, marginRight: 8 }} />
                    <Text>{d.name}: </Text><Text strong>{d.value}</Text>
                  </div>
                ))}
              </Space>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card
            title={<span style={{ color: '#1E1B4B', fontWeight: 600 }}>Finance Summary</span>}
            extra={<Button type="link" onClick={() => navigate('/app/clients/payments')}>View Details <ArrowRight size={13} /></Button>}
            style={{ ...cardStyle, height: '100%' }}
          >
            <Title level={3} style={{ margin: '0 0 8px 0', color: '#1E1B4B' }}>₹{totalRevenue.toLocaleString('en-IN')}</Title>
            <div style={{ height: 110 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={FINANCE_DATA}>
                  <XAxis dataKey="m" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="v" stroke="#2563EB" fill="#EAF2FF" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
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
            <Space direction="vertical" style={{ width: '100%' }} size={10}>
              {[
                { time: '10:45 AM', text: 'New client project added: Cloud ERP Migration', tag: 'Project', color: 'purple' },
                { time: '09:30 AM', text: 'Employee attendance marked', tag: 'HR', color: 'green' },
                { time: 'Yesterday', text: 'Payment received: ₹6,25,000', tag: 'Payment', color: 'cyan' },
              ].map((a, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid #F1F5F9' }}>
                  <Space>
                    <Text type="secondary" style={{ fontSize: 12, width: 70 }}>{a.time}</Text>
                    <Text>{a.text}</Text>
                  </Space>
                  <Tag color={a.color}>{a.tag}</Tag>
                </div>
              ))}
            </Space>
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card
            title={<Space><Calendar size={16} color="#2563EB" /><span>Upcoming Events</span></Space>}
            extra={<Button type="link" onClick={() => navigate('/app/calendar')}>View Calendar <ArrowRight size={13} /></Button>}
            style={{ ...cardStyle, height: '100%' }}
          >
            <Space direction="vertical" style={{ width: '100%' }} size={10}>
              {[
                { day: '10 Dec', title: 'Team Standup Meeting', sub: '10:00 AM • Online', tag: 'Meeting', color: 'purple' },
                { day: '11 Dec', title: 'Project Review – Q4', sub: '02:00 PM • Conference Room', tag: 'Project', color: 'blue' },
                { day: '12 Dec', title: 'Payroll Processing', sub: 'All Day', tag: 'Finance', color: 'green' },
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
      </Row>
      <AdminMonitoringPanel />
    </div>
  );
};

export default OverallDashboardPage;
