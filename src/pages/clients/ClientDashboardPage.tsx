import React, { useMemo } from 'react';
import { Card, Row, Col, Typography, Tag, Table, Progress, Empty } from 'antd';
import { Users, UserCheck, Briefcase, Activity, CheckCircle2, IndianRupee, Clock, AlertCircle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { clientStore, THEME } from './clientStore';

const { Title, Text } = Typography;

export const ClientDashboardPage: React.FC = () => {
  const clients = clientStore.getClients();
  const projects = clientStore.getProjects();
  const payments = clientStore.getPayments();

  const stats = useMemo(() => {
    const activeClients = clients.filter((c) => c.clientStatus === 'Active').length;
    const ongoingProjects = projects.filter((p) => p.projectStatus === 'In Progress').length;
    const completedProjects = projects.filter((p) => p.projectStatus === 'Completed').length;
    const totalValue = projects.reduce((s, p) => s + (p.projectValue || 0), 0);
    const totalReceived = payments.reduce((s, p) => s + (p.amountReceived || 0), 0);
    const outstanding = Math.max(0, totalValue - totalReceived);
    return {
      totalClients: clients.length,
      activeClients,
      totalProjects: projects.length,
      ongoingProjects,
      completedProjects,
      totalValue,
      totalReceived,
      outstanding,
    };
  }, [clients, projects, payments]);

  const monthlyChartData = useMemo(() => {
    const map: Record<string, number> = {};
    projects.forEach((p) => {
      const m = p.startDate ? p.startDate.slice(0, 7) : 'Unknown';
      map[m] = (map[m] || 0) + p.projectValue;
    });
    return Object.entries(map).map(([month, value]) => ({ month, value }));
  }, [projects]);

  const pendingProjects = useMemo(() => {
    return projects
      .map((p) => {
        const paid = payments.filter((pay) => pay.projectId === p.projectId).reduce((s, pay) => s + pay.amountReceived, 0);
        const balance = Math.max(0, p.projectValue - paid);
        return { ...p, paid, balance };
      })
      .filter((p) => p.balance > 0);
  }, [projects, payments]);

  const kpis = [
    { title: 'Total Clients', value: stats.totalClients, icon: Users, color: THEME.blue, bg: THEME.lightBlue },
    { title: 'Active Clients', value: stats.activeClients, icon: UserCheck, color: THEME.success, bg: '#E8F7F2' },
    { title: 'Total Projects', value: stats.totalProjects, icon: Briefcase, color: THEME.navy, bg: THEME.lightBlue },
    { title: 'Ongoing Projects', value: stats.ongoingProjects, icon: Activity, color: THEME.blue, bg: THEME.lightBlue },
    { title: 'Completed Projects', value: stats.completedProjects, icon: CheckCircle2, color: THEME.success, bg: '#E8F7F2' },
    { title: 'Total Project Value', value: `₹${stats.totalValue.toLocaleString('en-IN')}`, icon: IndianRupee, color: THEME.navy, bg: THEME.lightBlue },
    { title: 'Payments Received', value: `₹${stats.totalReceived.toLocaleString('en-IN')}`, icon: IndianRupee, color: THEME.success, bg: '#E8F7F2' },
    { title: 'Outstanding Payments', value: `₹${stats.outstanding.toLocaleString('en-IN')}`, icon: Clock, color: THEME.warning, bg: '#FDF6E7' },
  ];

  const cardStyle: React.CSSProperties = {
    borderRadius: 12,
    border: `1px solid ${THEME.border}`,
    background: THEME.white,
  };

  return (
    <div style={{ padding: 24, background: THEME.bg, minHeight: '100%' }}>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0, color: THEME.navy }}>Client Dashboard</Title>
        <Text style={{ color: THEME.secondaryText }}>Live overview of clients, projects, and payment collections</Text>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Col xs={24} sm={12} lg={6} key={kpi.title}>
              <Card style={cardStyle} bodyStyle={{ padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <Text style={{ color: THEME.secondaryText, fontSize: 13 }}>{kpi.title}</Text>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: kpi.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={17} color={kpi.color} />
                  </div>
                </div>
                <Title level={3} style={{ margin: 0, color: THEME.navy }}>{kpi.value}</Title>
              </Card>
            </Col>
          );
        })}
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={14}>
          <Card title={<span style={{ color: THEME.navy }}>Monthly Project Value</span>} style={{ ...cardStyle, height: '100%' }}>
            {monthlyChartData.length === 0 ? (
              <Empty description="No project data yet" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <div style={{ height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={THEME.border} />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill={THEME.blue} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card title={<span style={{ color: THEME.navy }}>Payment Collection Overview</span>} style={{ ...cardStyle, height: '100%' }}>
            <div style={{ marginBottom: 16 }}>
              <Text style={{ color: THEME.secondaryText, fontSize: 12 }}>Collection Rate</Text>
              <Progress
                percent={stats.totalValue > 0 ? Math.round((stats.totalReceived / stats.totalValue) * 100) : 0}
                strokeColor={THEME.blue}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text>Total Billed Value</Text>
              <Text strong>₹{stats.totalValue.toLocaleString('en-IN')}</Text>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text>Received</Text>
              <Text strong style={{ color: THEME.success }}>₹{stats.totalReceived.toLocaleString('en-IN')}</Text>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <Text>Outstanding</Text>
              <Text strong style={{ color: THEME.warning }}>₹{stats.outstanding.toLocaleString('en-IN')}</Text>
            </div>
          </Card>
        </Col>
      </Row>

      <Card
        title={
          <span style={{ color: THEME.navy }}>
            <AlertCircle size={15} style={{ marginRight: 6, verticalAlign: 'middle' }} color={THEME.warning} />
            Pending Client Payments
          </span>
        }
        style={cardStyle}
      >
        <Table
          dataSource={pendingProjects}
          rowKey="projectId"
          size="small"
          locale={{ emptyText: 'No pending client payments' }}
          columns={[
            { title: 'Project ID', dataIndex: 'projectId', key: 'projectId' },
            { title: 'Client Name', dataIndex: 'clientName', key: 'clientName' },
            { title: 'Project Name', dataIndex: 'projectName', key: 'projectName' },
            { title: 'Project Value', dataIndex: 'projectValue', key: 'projectValue', render: (v: number) => `₹${v.toLocaleString('en-IN')}` },
            { title: 'Received', dataIndex: 'paid', key: 'paid', render: (v: number) => `₹${v.toLocaleString('en-IN')}` },
            { title: 'Balance', dataIndex: 'balance', key: 'balance', render: (v: number) => <Tag color="gold">₹{v.toLocaleString('en-IN')}</Tag> },
          ]}
        />
      </Card>
    </div>
  );
};

export default ClientDashboardPage;
