import React, { useEffect, useState } from 'react';
import {
  App,
  Row,
  Col,
  Table,
  Button,
  Tag,
  Input,
  InputNumber,
  Select,
  Modal,
  Form,
  Space,
  Tooltip,
  Badge,
  Card,
  Progress,
  Tabs,
  Drawer,
  Dropdown,
  Timeline,
} from 'antd';
import apiClient from '../../services/apiClient';
import type { ColumnsType } from 'antd/es/table';
import {
  UserCheck,
  UserPlus,
  Briefcase,
  FileCheck,
  CheckCircle,
  Clock,
  Search,
  Filter,
  Eye,
  Send,
  Calendar,
  Building,
  MoreVertical,
} from 'lucide-react';
import { SalesModuleHeader } from '../sales/SalesPages';
import { SalesKpiCardsRow } from '../../components/dashboard/SalesKpiCardsRow';

const IT_DEPARTMENTS = [
  'Software Development',
  'Frontend Development',
  'Backend Development',
  'Full Stack Development',
  'Mobile App Development',
  'Cloud & DevOps',
  'Platform Engineering',
  'Site Reliability Engineering (SRE)',
  'Quality Assurance & Testing',
  'UI/UX Design',
  'Data Engineering',
  'Data Science & Analytics',
  'AI & Machine Learning',
  'Cybersecurity',
  'Database Administration',
  'Network & Infrastructure',
  'System Administration',
  'IT Support & Helpdesk',
  'Solution Architecture',
  'ERP & CRM Solutions',
  'Product Management',
  'Project Management (PMO)',
  'Business Analysis',
  'Technical Writing',
];

const BRAND_PURPLE = '#1d4ed8';

interface CandidateRecord {
  id: string;
  name: string;
  position: string;
  department: string;
  experience: string;
  phone: string;
  email: string;
  stage: 'Applied' | 'Screening' | 'Technical Round' | 'HR Interview' | 'Offer Released' | 'Onboarded';
  rating: number | null;
  expectedCtc: string;
}

const INITIAL_CANDIDATES: CandidateRecord[] = [
  {
    id: 'cand-1',
    name: 'Gowtham Sundaram',
    position: 'Senior Embedded Systems Engineer',
    department: 'R&D and Engineering',
    experience: '6 Years',
    phone: '+91 98402 11990',
    email: 'gowtham.s@gmail.com',
    stage: 'Offer Released',
    rating: 92,
    expectedCtc: '₹14,50,000 P.A.',
  },
  {
    id: 'cand-2',
    name: 'Priyanka Reddy',
    position: 'Industrial Automation Sales Manager',
    department: 'Manufacturing & Production',
    experience: '4.5 Years',
    phone: '+91 97890 33441',
    email: 'priyanka.reddy@yahoo.com',
    stage: 'Technical Round',
    rating: 86,
    expectedCtc: '₹10,00,000 P.A.',
  },
  {
    id: 'cand-3',
    name: 'Arun Prakash',
    position: 'Warehouse & Inventory Lead',
    department: 'Operations & Maintenance',
    experience: '5 Years',
    phone: '+91 94441 55662',
    email: 'arun.logistics@outlook.com',
    stage: 'Screening',
    rating: 78,
    expectedCtc: '₹7,50,000 P.A.',
  },
  {
    id: 'cand-4',
    name: 'Deepika Narayanan',
    position: 'Statutory Payroll & Accounts Executive',
    department: 'Administration & Facility',
    experience: '3 Years',
    phone: '+91 99620 77883',
    email: 'deepika.finance@gmail.com',
    stage: 'Onboarded',
    rating: 95,
    expectedCtc: '₹6,20,000 P.A.',
  },
];

export const HrRecruitmentPage: React.FC = () => {
  const { message } = App.useApp();
  const [candidates, setCandidates] = useState<CandidateRecord[]>([]);
  const [departments, setDepartments] = useState<{ value: string; label: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('ALL');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState<CandidateRecord | null>(null);
  const [dossierCandidate, setDossierCandidate] = useState<CandidateRecord | null>(null);
  const [form] = Form.useForm();

  const loadCandidates = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/recruitment/candidates');
      const raw = res?.data?.data || res?.data || [];
      if (Array.isArray(raw)) {
        setCandidates(
          raw.map((c: any) => ({
            id: c.id,
            name: c.name,
            position: c.position,
            department: c.department,
            experience: `${c.experience} Years`,
            phone: c.phone,
            email: c.email,
            stage: c.stage,
            rating: c.rating ?? null,
            expectedCtc: `₹${Number(c.expectedCtc || 0).toLocaleString('en-IN')} P.A.`,
          })),
        );
      }
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to load candidates');
    } finally {
      setLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const res = await apiClient.get('/employees/departments');
      const raw = res?.data?.data || res?.data || [];
      if (Array.isArray(raw) && raw.length > 0) {
        setDepartments(raw.map((d: any) => ({ value: d.name, label: d.name })));
      }
    } catch {
      // Fallback handled in Select
    }
  };

  useEffect(() => {
    void loadCandidates();
    void loadDepartments();
  }, []);

  const metrics = {
    totalOpenings: 8,
    activeCandidates: candidates.length,
    offersReleased: candidates.filter((c) => c.stage === 'Offer Released').length,
    onboardedThisMonth: candidates.filter((c) => c.stage === 'Onboarded').length,
  };

  const filtered = candidates.filter((c) => {
    const matchSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.position.toLowerCase().includes(search.toLowerCase()) ||
      c.department.toLowerCase().includes(search.toLowerCase());
    const matchStage = stageFilter === 'ALL' || c.stage === stageFilter;
    return matchSearch && matchStage;
  });

  const handleCreateCandidate = async (values: any) => {
    setSubmitting(true);
    try {
      const payload = {
        name: values.name,
        position: values.position,
        department: values.department,
        experience: Number(values.experience),
        expectedCtc: Number(values.expectedCtc),
        phone: values.phone,
        email: values.email,
        ...(values.rating !== undefined && values.rating !== null ? { rating: Number(values.rating) } : {}),
        ...(values.stage ? { stage: values.stage } : {}),
      };
      if (editingCandidate) {
        await apiClient.patch(`/recruitment/candidates/${editingCandidate.id}`, payload);
        message.success(`Candidate ${values.name} updated!`);
      } else {
        await apiClient.post('/recruitment/candidates', payload);
        message.success(`Candidate ${values.name} enrolled into talent pipeline!`);
      }
      setIsAddModalOpen(false);
      setEditingCandidate(null);
      form.resetFields();
      await loadCandidates();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to save candidate');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStageChange = async (id: string, stage: string) => {
    try {
      await apiClient.patch(`/recruitment/candidates/${id}`, { stage });
      message.success(`Stage updated to ${stage}`);
      await loadCandidates();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to update stage');
    }
  };

  const handleOnboard = async (r: CandidateRecord) => {
    try {
      await apiClient.post(`/recruitment/candidates/${r.id}/onboard`);
      message.success(`${r.name} onboarded as an active employee!`);
      await loadCandidates();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to onboard candidate');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiClient.delete(`/recruitment/candidates/${id}`);
      message.success('Candidate removed');
      await loadCandidates();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to delete candidate');
    }
  };

  const columns: ColumnsType<CandidateRecord> = [
    {
      title: 'Candidate Name',
      key: 'name',
      width: 220,
      render: (_, r) => (
        <div>
          <div style={{ fontWeight: 800, color: '#0F172A', fontSize: 13 }}>{r.name}</div>
          <div style={{ fontSize: 11, color: '#64748B' }}>
            {r.email} • {r.phone}
          </div>
        </div>
      ),
    },
    {
      title: 'Target Position & Dept',
      key: 'position',
      width: 200,
      render: (_, r) => (
        <div>
          <div style={{ fontWeight: 700, color: BRAND_PURPLE, fontSize: 12 }}>{r.position}</div>
          <Tag color="purple" style={{ fontSize: 10, marginTop: 2 }}>{r.department}</Tag>
        </div>
      ),
    },
    {
      title: 'Experience',
      dataIndex: 'experience',
      key: 'experience',
      width: 120,
    },
    {
      title: 'Expected CTC',
      dataIndex: 'expectedCtc',
      key: 'expectedCtc',
      width: 130,
      render: (t: string) => <span style={{ fontWeight: 700, color: '#0F172A' }}>{t}</span>,
    },
    {
      title: 'Interview Rating',
      dataIndex: 'rating',
      key: 'rating',
      width: 160,
      render: (score: number | null) =>
        score === null || score === undefined ? (
          <Tag color="default">Not rated</Tag>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Progress percent={score} size="small" style={{ width: 80 }} />
            <span style={{ fontWeight: 700, fontSize: 11 }}>{score}%</span>
          </div>
        ),
    },
    {
      title: 'Hiring Stage',
      dataIndex: 'stage',
      key: 'stage',
      width: 150,
      render: (st: string) => {
        const color =
          st === 'Onboarded' ? 'green' : st === 'Offer Released' ? 'gold' : st === 'Technical Round' ? 'processing' : 'default';
        return <Tag color={color} style={{ fontWeight: 700 }}>{st}</Tag>;
      },
    },
    {
      title: 'Actions',
      key: 'actions',
      align: 'right',
      width: 180,
      render: (_, r) => (
        <Space size={6}>
          <Button
            size="small"
            icon={<Eye size={13} />}
            onClick={() => setDossierCandidate(r)}
          >
            Review Dossier
          </Button>
          <Dropdown
            trigger={['click']}
            menu={{
              items: [
                {
                  key: 'edit',
                  label: 'Edit',
                  onClick: () => {
                    setEditingCandidate(r);
                    form.setFieldsValue({
                      name: r.name,
                      email: r.email,
                      phone: r.phone.replace(/\D/g, '').slice(-10),
                      position: r.position,
                      department: r.department,
                      experience: parseFloat(r.experience) || 0,
                      expectedCtc: Number(r.expectedCtc.replace(/[^\d.]/g, '')) || 0,
                      rating: r.rating ?? undefined,
                      stage: r.stage,
                    });
                    setIsAddModalOpen(true);
                  },
                },
                {
                  key: 'delete',
                  label: 'Delete',
                  danger: true,
                  onClick: () => {
                    Modal.confirm({
                      title: `Delete ${r.name}?`,
                      content: 'This will permanently remove the candidate from the pipeline.',
                      okText: 'Delete',
                      okButtonProps: { danger: true },
                      onOk: () => handleDelete(r.id),
                    });
                  },
                },
              ],
            }}
          >
            <Button size="small" type="text" icon={<MoreVertical size={15} />} />
          </Dropdown>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* 1. Header */}
      <SalesModuleHeader
        title="Recruitment & Talent Onboarding"
        subtitle="Manage job openings, candidate evaluations, multi-stage interview assessments, offer letters, and statutory onboarding."
        icon={<UserCheck size={20} />}
        searchPlaceholder="Search candidate, role, department..."
        searchValue={search}
        onSearchChange={setSearch}
        primaryActionLabel="Add Candidate"
        onPrimaryAction={() => {
          form.resetFields();
          setIsAddModalOpen(true);
        }}
      />

      {/* 2. 4 Distinct Colored Summary Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 12 }}>
        {[
          { title: 'Open Positions', value: `${metrics.totalOpenings} Roles`, sub: 'Across 5 Depts · Active Vacancies', bg: 'linear-gradient(135deg, #2f5bea 0%, #1d4ed8 100%)', icon: <Briefcase size={20} color="#2f5bea" /> },
          { title: 'In Talent Pipeline', value: `${metrics.activeCandidates} Candidates`, sub: 'Active Assessments · Screening to Final', bg: 'linear-gradient(135deg, #0891b2 0%, #0e7490 100%)', icon: <UserPlus size={20} color="#0891b2" /> },
          { title: 'Offers Released', value: `${metrics.offersReleased} Offers`, sub: 'CTC Approved · Awaiting Joining', bg: 'linear-gradient(135deg, #059669 0%, #047857 100%)', icon: <FileCheck size={20} color="#059669" /> },
          { title: 'Onboarded (Month)', value: `${metrics.onboardedThisMonth} Hires`, sub: 'PF/ESI Enrolled · Fully Inducted', bg: 'linear-gradient(135deg, #0b1b3f 0%, #1e3a8a 100%)', icon: <CheckCircle size={20} color="#0b1b3f" /> },
        ].map((c) => (
          <Col xs={24} sm={12} lg={6} key={c.title} style={{ display: 'flex' }}>
            <div style={{ width: '100%', height: '100%', background: c.bg, borderRadius: 18, padding: '18px 20px', color: '#fff', display: 'flex', alignItems: 'center', gap: 14, boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)' }}>
              <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {c.icon}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, opacity: 0.85, fontWeight: 600, whiteSpace: 'nowrap' }}>{c.title}</div>
                <div style={{ fontSize: 20, fontWeight: 800, lineHeight: 1.2, whiteSpace: 'nowrap' }}>{c.value}</div>
                <div style={{ fontSize: 11, opacity: 0.8, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.sub}</div>
              </div>
            </div>
          </Col>
        ))}
      </Row>

      {/* 3. Candidate Table */}
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: 20,
          padding: '20px 24px',
          border: '1px solid #ECE6F8',
          boxShadow: '0 6px 20px rgba(84, 33, 168, 0.04)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <Select
            value={stageFilter}
            onChange={setStageFilter}
            style={{ width: 180 }}
            options={[
              { value: 'ALL', label: 'All Hiring Stages' },
              { value: 'Screening', label: 'Screening' },
              { value: 'Technical Round', label: 'Technical Round' },
              { value: 'HR Interview', label: 'HR Interview' },
              { value: 'Offer Released', label: 'Offer Released' },
              { value: 'Onboarded', label: 'Onboarded' },
            ]}
          />
        </div>

        <Table<CandidateRecord>
          columns={columns}
          dataSource={filtered}
          rowKey="id"
          pagination={{ pageSize: 6, size: 'small' }}
          size="middle"
          scroll={{ x: 1050 }}
        />
      </div>

      {/* 4. Add Candidate Modal */}
      {/* Review Dossier Drawer */}
      <Drawer
        title={dossierCandidate ? `${dossierCandidate.name} — Candidate Dossier` : 'Candidate Dossier'}
        open={!!dossierCandidate}
        onClose={() => setDossierCandidate(null)}
        size={560}
      >
        {dossierCandidate && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Card size="small" variant="borderless" style={{ background: '#F8FAFC', borderRadius: 12 }}>
              <Row gutter={[12, 10]}>
                <Col span={12}><strong>Email:</strong> {dossierCandidate.email}</Col>
                <Col span={12}><strong>Mobile:</strong> {dossierCandidate.phone}</Col>
                <Col span={12}><strong>Position:</strong> {dossierCandidate.position}</Col>
                <Col span={12}><strong>Department:</strong> {dossierCandidate.department}</Col>
                <Col span={12}><strong>Experience:</strong> {dossierCandidate.experience}</Col>
                <Col span={12}><strong>Expected CTC:</strong> {dossierCandidate.expectedCtc}</Col>
                <Col span={12}>
                  <strong>Rating:</strong>{' '}
                  {dossierCandidate.rating !== null ? `${dossierCandidate.rating}%` : 'Not rated'}
                </Col>
                <Col span={12}>
                  <strong>Stage:</strong> <Tag color="blue">{dossierCandidate.stage}</Tag>
                </Col>
              </Row>
            </Card>
            <div>
              <div style={{ fontWeight: 700, marginBottom: 10 }}>Hiring Stage Timeline</div>
              <Timeline
                items={['Applied', 'Screening', 'Interview', 'Offered', 'Hired'].map((st) => ({
                  color: dossierCandidate.stage === st ? 'blue' : 'gray',
                  children: (
                    <span style={{ fontWeight: dossierCandidate.stage === st ? 700 : 400 }}>
                      {st}
                    </span>
                  ),
                }))}
              />
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        title={editingCandidate ? 'Edit Candidate' : 'Enroll New Candidate into Pipeline'}
        open={isAddModalOpen}
        onCancel={() => setIsAddModalOpen(false)}
        footer={null}
        width={560}
      >
        <Form form={form} layout="vertical" onFinish={handleCreateCandidate} scrollToFirstError>
          <Form.Item label="Candidate Full Name" name="name" rules={[{ required: true }]}>
            <Input placeholder="e.g. Ramesh Kumar" />
          </Form.Item>

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Target Position" name="position" rules={[{ required: true }]}>
                <Input placeholder="e.g. Senior Mechanical Design Engineer" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Department" name="department" rules={[{ required: true, message: 'Department is required' }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Search or select department"
                  options={Array.from(
                    new Set([...IT_DEPARTMENTS, ...departments.map((d) => d.value)]),
                  ).map((d) => ({ value: d, label: d }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Experience (Years)" name="experience" rules={[{ required: true, message: 'Experience is required' }]}>
                <InputNumber min={0} step={0.5} style={{ width: '100%' }} placeholder="e.g. 5" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Expected CTC (₹)" name="expectedCtc" rules={[{ required: true, message: 'Expected CTC is required' }]}>
                <InputNumber min={0} step={50000} style={{ width: '100%' }} placeholder="e.g. 900000" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item label="Contact Mobile" name="phone" rules={[{ required: true, pattern: /^\d{10}$/, message: 'Enter 10-digit mobile number' }]}>
                <Input placeholder="9876543210" maxLength={10} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Email Address" name="email" rules={[{ required: true, type: 'email', message: 'Valid email is required' }]}>
                <Input placeholder="candidate@email.com" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item label="Interview Rating (%)" name="rating">
                <InputNumber min={0} max={100} style={{ width: '100%' }} placeholder="0 - 100" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Hiring Stage" name="stage" initialValue="Applied">
                <Select
                  options={[
                    { value: 'Applied', label: 'Applied' },
                    { value: 'Screening', label: 'Screening' },
                    { value: 'Interview', label: 'Interview' },
                    { value: 'Offered', label: 'Offered' },
                    { value: 'Hired', label: 'Hired' },
                    { value: 'Rejected', label: 'Rejected' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
            <Button onClick={() => { setIsAddModalOpen(false); setEditingCandidate(null); }}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={submitting} style={{ backgroundColor: BRAND_PURPLE, borderColor: BRAND_PURPLE, fontWeight: 700 }}>
              {editingCandidate ? 'Save Changes' : 'Add to Pipeline'}
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default HrRecruitmentPage;
