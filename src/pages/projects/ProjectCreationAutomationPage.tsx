import React, { useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  Upload,
  message,
} from 'antd';
import dayjs from 'dayjs';
import { CheckCircle2, Plus, RotateCcw, Save, Trash2, Upload as UploadIcon, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { projectAutomationStore, type UploadedRequirementFile } from './projectAutomationStore';
import { clientStore } from '../clients/clientStore';
import { safeStorage } from '../../utils/safeStorage';
import '../reports/ReportsAnalyticsPage.css';

const { Title, Text } = Typography;

export const ProjectCreationAutomationPage: React.FC = () => {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [projectId, setProjectId] = useState(() => `PRJ-${Math.floor(200 + Math.random() * 799)}`);
  const [createdProjects, setCreatedProjects] = useState<any[]>(() =>
    safeStorage.getItem<any>('tech_erp_ops_hub_v1', { projects: [] }).projects || [],
  );

  const clients = useMemo(() => clientStore.getClients(), []);
  const opsData = useMemo(
    () =>
      safeStorage.getItem<{
        teams: Array<{ id: string; name: string; lead: string; members: string[] }>;
        projects: any[];
        tasks: any[];
      }>('tech_erp_ops_hub_v1', {
        teams: [
          { id: 'TM-1', name: 'Platform Engineering', lead: 'Arun Kumar', members: ['Arun Kumar', 'Vikram Seth', 'Divya Menon'] },
          { id: 'TM-2', name: 'Product & UI/UX', lead: 'Ananya Iyer', members: ['Ananya Iyer', 'Suresh Kumar', 'Meera Nair'] },
        ],
        projects: [],
        tasks: [],
      }),
    [],
  );

  const allEmployees = useMemo(() => {
    const set = new Set<string>();
    opsData.teams.forEach((t) => {
      if (t.lead) set.add(t.lead);
      t.members.forEach((m) => set.add(m));
    });
    return Array.from(set);
  }, [opsData]);

  const [selectedTeamId, setSelectedTeamId] = useState<string>(opsData.teams[0]?.id || '');
  const selectedTeam = opsData.teams.find((t) => t.id === selectedTeamId);

  const [deliverables, setDeliverables] = useState<string[]>(['Core System Architecture']);
  const [newDeliverable, setNewDeliverable] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<UploadedRequirementFile[]>([]);

  const watchedStart = Form.useWatch('startDate', form);
  const watchedEnd = Form.useWatch('expectedEndDate', form);
  const watchedEstimated = Form.useWatch('estimatedValue', form) || 0;
  const watchedAdvance = Form.useWatch('advanceAmount', form) || 0;

  const estimatedDurationDays = useMemo(() => {
    if (!watchedStart || !watchedEnd) return 0;
    const diff = dayjs(watchedEnd).diff(dayjs(watchedStart), 'day');
    return diff > 0 ? diff : 0;
  }, [watchedStart, watchedEnd]);

  const remainingAmount = Math.max(0, Number(watchedEstimated) - Number(watchedAdvance));

  const handleTeamChange = (teamId: string) => {
    setSelectedTeamId(teamId);
    const team = opsData.teams.find((t) => t.id === teamId);
    if (team) {
      form.setFieldsValue({
        teamLeader: team.lead,
        teamMembers: team.members,
      });
    }
  };

  const handleAddDeliverable = () => {
    const trimmed = newDeliverable.trim();
    if (!trimmed) return;
    if (deliverables.includes(trimmed)) {
      message.warning('Deliverable already added.');
      return;
    }
    setDeliverables((prev) => [...prev, trimmed]);
    setNewDeliverable('');
  };

  const saveProject = (status: 'Draft' | 'In Progress') => {
    form
      .validateFields()
      .then((values) => {
        if (values.expectedEndDate && values.startDate && !dayjs(values.expectedEndDate).isAfter(dayjs(values.startDate))) {
          message.error('Expected End Date must be later than Start Date.');
          return;
        }
        if ((values.advanceAmount || 0) > (values.estimatedValue || 0)) {
          message.error('Advance Amount cannot exceed Estimated Value.');
          return;
        }

        const startStr = values.startDate.format('YYYY-MM-DD');
        const endStr = values.expectedEndDate.format('YYYY-MM-DD');

        const newProject = {
          id: projectId,
          name: values.projectName.trim(),
          clientName: values.clientName,
          type: values.projectType,
          category: values.category,
          priority: values.priority,
          description: values.description || '',
          objectives: values.objectives || '',
          scope: values.scope || '',
          requirements: values.requirements || '',
          deliverables,
          techStack: values.techStack || [],
          requiredSkills: values.requiredSkills || [],
          teamId: values.teamId,
          teamName: selectedTeam?.name || '',
          teamLeader: values.teamLeader,
          members: values.teamMembers || [],
          manager: values.projectManager,
          startDate: startStr,
          endDate: endStr,
          estimatedValue: values.estimatedValue || 0,
          advanceAmount: values.advanceAmount || 0,
          paymentTerms: values.paymentTerms,
          paymentNotes: values.paymentNotes || '',
          attachments: uploadedFiles,
          status,
          progress: 0,
          createdAt: new Date().toISOString(),
        };

        // Persist to tech_erp_ops_hub_v1
        const currentHub = safeStorage.getItem<any>('tech_erp_ops_hub_v1', { teams: opsData.teams, projects: [], tasks: [], queries: [] });
        const exists = (currentHub.projects || []).some(
          (p: any) => p.name?.toLowerCase() === newProject.name.toLowerCase(),
        );
        if (exists) {
          message.error(`A project named "${newProject.name}" already exists.`);
          return;
        }

        const updatedProjects = [newProject, ...(currentHub.projects || [])];
        safeStorage.setItem('tech_erp_ops_hub_v1', {
          ...currentHub,
          projects: updatedProjects,
        });
        setCreatedProjects(updatedProjects);

        const autoStore = projectAutomationStore.getAll();
        projectAutomationStore.saveAll({
          ...autoStore,
          projects: [
            {
              id: newProject.id,
              name: newProject.name,
              clientName: newProject.clientName,
              projectType: newProject.type,
              category: newProject.category,
              description: newProject.description,
              priority: newProject.priority,
              value: newProject.estimatedValue,
              startDate: newProject.startDate,
              expectedEndDate: newProject.endDate,
              manager: newProject.manager,
              status: status === 'Draft' ? 'Draft' : 'In Progress',
              requirementText: newProject.requirements,
              requirementSummary: newProject.requirements,
              uploadedFiles,
              modules: deliverables.map((d, i) => ({
                id: `MOD-${i + 1}`,
                name: d,
                features: [],
                requiredSkills: newProject.requiredSkills,
                estimatedHours: 40,
                priority: newProject.priority,
              })),
              createdAt: newProject.createdAt,
            },
            ...autoStore.projects,
          ],
        });

        message.success(status === 'Draft' ? `Project ${newProject.id} saved as Draft.` : `Project ${newProject.name} (${newProject.id}) created!`);
        const nextId = `PRJ-${Math.floor(200 + Math.random() * 799)}`;
        setProjectId(nextId);
        form.resetFields();
        form.setFieldsValue({ projectId: nextId });
      })
      .catch(() => {
        message.error('Please fill all required fields.');
      });
  };

  return (
    <div className="reports-module">
      <div className="reports-hero">
        <div>
          <div className="reports-hero__eyebrow">PROJECT &amp; OPERATIONS</div>
          <Title level={2} className="reports-hero__title">
            Create Project
          </Title>
          <div className="reports-hero__subtitle">
            Define project details, assign teams, configure budget &amp; timeline, and attach scope documents.
          </div>
        </div>
        <Space wrap className="reports-hero__actions">
          <Button icon={<RotateCcw size={14} />} onClick={() => form.resetFields()}>
            Reset Form
          </Button>
          <Button icon={<X size={14} />} onClick={() => navigate('/app/projects')}>
            Cancel
          </Button>
          <Button icon={<Save size={14} />} onClick={() => saveProject('Draft')}>
            Save as Draft
          </Button>
          <Button type="primary" icon={<CheckCircle2 size={14} />} onClick={() => saveProject('In Progress')}>
            Create Project
          </Button>
        </Space>
      </div>

      <Form
        form={form}
        layout="vertical"
        initialValues={{
          projectId,
          projectType: 'Fixed Bid',
          category: 'Web Development',
          priority: 'High',
          paymentTerms: 'Net 30',
          teamId: selectedTeamId,
          teamLeader: selectedTeam?.lead,
          teamMembers: selectedTeam?.members || [],
          projectManager: allEmployees[0],
          estimatedValue: 0,
          advanceAmount: 0,
        }}
      >
        {/* 1. Basic Project Details */}
        <Card title="1. Basic Project Details" variant="borderless" className="reports-panel-card" style={{ marginBottom: 16 }}>
          <Row gutter={16}>
            <Col xs={24} md={8}>
              <Form.Item label="Project ID" name="projectId">
                <Input readOnly style={{ background: '#F8FAFC', fontWeight: 700, color: '#2563EB' }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Project Name" name="projectName" rules={[{ required: true, message: 'Project Name is required' }]}>
                <Input placeholder="e.g. Enterprise Cloud ERP" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Client Name" name="clientName" rules={[{ required: true, message: 'Select a client' }]}>
                <Select
                  showSearch
                  placeholder="Select Client"
                  options={clients.map((c) => ({ value: c.clientName, label: c.clientName }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Project Type" name="projectType" rules={[{ required: true }]}>
                <Select
                  options={[
                    { value: 'Fixed Bid', label: 'Fixed Bid' },
                    { value: 'Time & Material', label: 'Time & Material' },
                    { value: 'Dedicated Team', label: 'Dedicated Team' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Category" name="category" rules={[{ required: true }]}>
                <Select
                  options={[
                    { value: 'Web Development', label: 'Web Development' },
                    { value: 'Mobile App Development', label: 'Mobile App Development' },
                    { value: 'UI/UX Design', label: 'UI/UX Design' },
                    { value: 'Software Development', label: 'Software Development' },
                    { value: 'Cloud & DevOps', label: 'Cloud & DevOps' },
                    { value: 'Other', label: 'Other' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Priority" name="priority" rules={[{ required: true }]}>
                <Select
                  options={[
                    { value: 'Low', label: 'Low' },
                    { value: 'Medium', label: 'Medium' },
                    { value: 'High', label: 'High' },
                    { value: 'Critical', label: 'Critical' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Project Description" name="description" rules={[{ required: true, message: 'Project Description is required' }]}>
                <Input.TextArea rows={3} placeholder="Describe the project goals and overview..." />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        {/* 2. Team Assignment */}
        <Card title="2. Team Assignment" variant="borderless" className="reports-panel-card" style={{ marginBottom: 16 }}>
          <Row gutter={16}>
            <Col xs={24} md={8}>
              <Form.Item label="Assign Team" name="teamId" rules={[{ required: true, message: 'Select a team' }]}>
                <Select
                  onChange={handleTeamChange}
                  options={opsData.teams.map((t) => ({ value: t.id, label: t.name }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Team Leader" name="teamLeader" rules={[{ required: true }]}>
                <Select options={allEmployees.map((e) => ({ value: e, label: e }))} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Project Manager" name="projectManager" rules={[{ required: true }]}>
                <Select showSearch options={allEmployees.map((e) => ({ value: e, label: e }))} />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Team Members" name="teamMembers" rules={[{ required: true, message: 'Select at least one team member' }]}>
                <Select
                  mode="multiple"
                  placeholder="Select team members"
                  options={(selectedTeam?.members || allEmployees).map((m) => ({ value: m, label: m }))}
                />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        {/* 3. Budget & Payment Details */}
        <Card title="3. Budget & Payment Details" variant="borderless" className="reports-panel-card" style={{ marginBottom: 16 }}>
          <Row gutter={16}>
            <Col xs={24} md={6}>
              <Form.Item label="Estimated Value (INR)" name="estimatedValue" rules={[{ required: true }]}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item label="Advance Amount (INR)" name="advanceAmount">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item label="Remaining Amount (INR)">
                <Input readOnly value={`₹${remainingAmount.toLocaleString('en-IN')}`} style={{ background: '#F8FAFC', fontWeight: 700 }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item label="Payment Terms" name="paymentTerms" rules={[{ required: true }]}>
                <Select
                  options={['Advance', 'Due on Delivery', 'Net 15', 'Net 30', 'Net 45', 'Custom'].map((v) => ({
                    value: v,
                    label: v,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Payment Notes" name="paymentNotes">
                <Input placeholder="Optional milestone or billing notes..." />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        {/* 4. Project Timeline */}
        <Card title="4. Project Timeline" variant="borderless" className="reports-panel-card" style={{ marginBottom: 16 }}>
          <Row gutter={16}>
            <Col xs={24} md={8}>
              <Form.Item label="Start Date" name="startDate" rules={[{ required: true, message: 'Start Date is required' }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Expected End Date" name="expectedEndDate" rules={[{ required: true, message: 'Expected End Date is required' }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Estimated Duration">
                <Input readOnly value={`${estimatedDurationDays} days`} style={{ background: '#F8FAFC', fontWeight: 700 }} />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        {/* 5. Project Scope & Requirements */}
        <Card title="5. Project Scope & Requirements" variant="borderless" className="reports-panel-card" style={{ marginBottom: 16 }}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item label="Project Objectives" name="objectives">
                <Input.TextArea rows={2} placeholder="What the project aims to achieve..." />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Project Scope" name="scope">
                <Input.TextArea rows={2} placeholder="Detailed explanation of included work..." />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Key Requirements" name="requirements">
                <Input.TextArea rows={3} placeholder="Detailed client requirements..." />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Technology Stack" name="techStack">
                <Select
                  mode="multiple"
                  placeholder="Select technologies"
                  options={['React', 'Angular', 'Node.js', 'NestJS', 'PostgreSQL', 'MongoDB', 'AWS', 'TypeScript'].map((t) => ({
                    value: t,
                    label: t,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Required Skills" name="requiredSkills">
                <Select
                  mode="multiple"
                  placeholder="Select required skills"
                  options={['Frontend', 'Backend', 'UI/UX', 'DevOps', 'QA Automation', 'Database'].map((s) => ({
                    value: s,
                    label: s,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>Expected Deliverables</Text>
              <Space style={{ marginBottom: 10 }}>
                <Input
                  placeholder="Add deliverable..."
                  value={newDeliverable}
                  onChange={(e) => setNewDeliverable(e.target.value)}
                  onPressEnter={handleAddDeliverable}
                  style={{ width: 260 }}
                />
                <Button icon={<Plus size={14} />} onClick={handleAddDeliverable}>
                  Add Deliverable
                </Button>
              </Space>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {deliverables.map((d) => (
                  <Tag
                    key={d}
                    closable
                    onClose={() => setDeliverables((prev) => prev.filter((item) => item !== d))}
                    color="blue"
                    style={{ padding: '4px 10px', borderRadius: 8, fontWeight: 600 }}
                  >
                    {d}
                  </Tag>
                ))}
              </div>
            </Col>
          </Row>
        </Card>

        {/* 6. Supporting Documents */}
        <Card title="6. Supporting Documents" variant="borderless" className="reports-panel-card">
          <Upload
            multiple
            beforeUpload={(file) => {
              setUploadedFiles((prev) => [
                ...prev,
                {
                  id: `DOC-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  name: file.name,
                  type: file.type || 'Document',
                  sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
                },
              ]);
              return false;
            }}
            showUploadList={false}
          >
            <Button icon={<UploadIcon size={14} />}>Upload Requirement / Proposal / Reference Documents</Button>
          </Upload>
          {uploadedFiles.length > 0 && (
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {uploadedFiles.map((f) => (
                <div
                  key={f.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                  }}
                >
                  <span>
                    <strong>{f.name}</strong> <Text type="secondary">({f.sizeLabel})</Text>
                  </span>
                  <Button
                    size="small"
                    danger
                    type="text"
                    icon={<Trash2 size={14} />}
                    onClick={() => setUploadedFiles((prev) => prev.filter((x) => x.id !== f.id))}
                  />
                </div>
              ))}
            </div>
          )}
        </Card>
      </Form>

      {/* Created Projects Table */}
      <Card
        title={`Created Projects (${createdProjects.length})`}
        variant="borderless"
        className="reports-panel-card"
        style={{ marginTop: 16 }}
      >
        <Table
          className="deep-purple-table"
          rowKey="id"
          dataSource={createdProjects}
          pagination={{ pageSize: 6 }}
          scroll={{ x: 'max-content' }}
          columns={[
            { title: 'Project ID', dataIndex: 'id', key: 'id', render: (v: string) => <Text strong style={{ color: '#2563EB', whiteSpace: 'nowrap' }}>{v}</Text> },
            { title: 'Project Name', dataIndex: 'name', key: 'name', render: (n: string) => <strong>{n}</strong> },
            { title: 'Client', dataIndex: 'clientName', key: 'clientName' },
            { title: 'Team', dataIndex: 'teamName', key: 'teamName', render: (t: string) => <Tag color="blue">{t || '—'}</Tag> },
            { title: 'Manager', dataIndex: 'manager', key: 'manager' },
            { title: 'Start Date', dataIndex: 'startDate', key: 'startDate' },
            { title: 'End Date', dataIndex: 'endDate', key: 'endDate' },
            { title: 'Status', dataIndex: 'status', key: 'status', render: (s: string) => <Tag color={s === 'Draft' ? 'orange' : 'green'}>{s || 'In Progress'}</Tag> },
          ]}
        />
      </Card>
    </div>
  );
};

export default ProjectCreationAutomationPage;
