import React, { useEffect, useState } from 'react';
import { App, Card, Col, Empty, Row, Select, Skeleton, Statistic, Table, Tag, Typography } from 'antd';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { superAdminService } from '../../services/superAdminService';

const { Title, Text } = Typography;

export const SuperAdminDashboardPage: React.FC = () => {
  const { message } = App.useApp();
  const [companyId, setCompanyId] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<Record<string, number>>({});
  const [companyStats, setCompanyStats] = useState<{ companies: any[]; departments: any[] }>({
    companies: [],
    departments: [],
  });
  const [recent, setRecent] = useState<{ recentCompanies: any[]; recentUsers: any[]; recentLogs: any[] }>({
    recentCompanies: [],
    recentUsers: [],
    recentLogs: [],
  });

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const [ov, cs, ra] = await Promise.all([
          superAdminService.getOverview(companyId),
          superAdminService.getCompanyStatistics(companyId),
          superAdminService.getRecentActivities(companyId),
        ]);
        if (!active) return;
        if (ov) setOverview(ov);
        if (cs) setCompanyStats(cs);
        if (ra) setRecent(ra);
      } catch (err: any) {
        if (active) {
          message.error(err?.response?.data?.message || err?.message || 'Failed to load dashboard');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadDashboard();
    return () => {
      active = false;
    };
  }, [companyId]);

  const kpis = [
    { title: 'Total Companies', value: overview.totalCompanies ?? 0, color: '#6E56CF' },
    { title: 'Total Users', value: overview.totalUsers ?? 0, color: '#2563EB' },
    { title: 'Total Employees', value: overview.totalEmployees ?? 0, color: '#059669' },
    { title: 'Active Employees', value: overview.activeEmployees ?? 0, color: '#10B981' },
    { title: "Today's Present", value: overview.presentToday ?? 0, color: '#0284C7' },
    { title: 'On Leave', value: overview.onLeaveToday ?? 0, color: '#D97706' },
    { title: 'Pending Approvals', value: overview.pendingApprovals ?? 0, color: '#DC2626' },
    { title: 'Monthly Payroll (₹)', value: overview.totalMonthlyPayroll ?? 0, color: '#7C3AED' },
  ];

  return (
    <div style={{ padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>Super Admin Dashboard</Title>
          <Text type="secondary">Consolidated multi-company ERP overview</Text>
        </div>
        <Select
          style={{ width: 240 }}
          placeholder="All Companies"
          allowClear
          value={companyId}
          onChange={(val) => setCompanyId(val)}
          options={[
            { value: undefined, label: 'All Companies' },
            ...(companyStats.companies || []).map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
      </div>

      {loading ? (
        <Skeleton active paragraph={{ rows: 6 }} />
      ) : (
        <>
          <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
            {kpis.map((kpi) => (
              <Col xs={24} sm={12} md={6} key={kpi.title}>
                <Card style={{ borderRadius: 12 }}>
                  <Statistic title={kpi.title} value={kpi.value} styles={{ content: { color: kpi.color } }} />
                </Card>
              </Col>
            ))}
          </Row>

          <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
            <Col xs={24} lg={12}>
              <Card title="Company-wise Employee Overview" style={{ borderRadius: 12 }}>
                {companyStats.companies?.length ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={companyStats.companies}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="employeesCount" fill="#6E56CF" name="Employees" />
                      <Bar dataKey="usersCount" fill="#2563EB" name="Users" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <Empty description="No company data" />
                )}
              </Card>
            </Col>
            <Col xs={24} lg={12}>
              <Card title="Department-wise Employee Distribution" style={{ borderRadius: 12 }}>
                {companyStats.departments?.length ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={companyStats.departments}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="employeesCount" fill="#10B981" name="Employees" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <Empty description="No department data" />
                )}
              </Card>
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col xs={24} lg={12}>
              <Card title="Recent Companies" style={{ borderRadius: 12 }}>
                <Table
                  size="small"
                  rowKey="id"
                  pagination={false}
                  dataSource={recent.recentCompanies || []}
                  columns={[
                    { title: 'Name', dataIndex: 'name' },
                    { title: 'Code', dataIndex: 'code' },
                    { title: 'Type', dataIndex: 'type', render: (t: string) => <Tag color="purple">{t}</Tag> },
                  ]}
                />
              </Card>
            </Col>
            <Col xs={24} lg={12}>
              <Card title="Recent User Registrations" style={{ borderRadius: 12 }}>
                <Table
                  size="small"
                  rowKey="id"
                  pagination={false}
                  dataSource={recent.recentUsers || []}
                  columns={[
                    { title: 'Email', dataIndex: 'email' },
                    { title: 'Role', render: (_: unknown, r: any) => <Tag color="blue">{r.role?.name}</Tag> },
                    { title: 'Company', render: (_: unknown, r: any) => r.company?.name || '-' },
                  ]}
                />
              </Card>
            </Col>
          </Row>
        </>
      )}
    </div>
  );
};
