import React, { useMemo, useState } from 'react';
import { Card, Table, Tag, Typography, Progress, Row, Col, Tabs, Button, Modal, Form, Input, DatePicker, Select, message } from 'antd';
import { Plus } from 'lucide-react';
import { clientStore, THEME, type MilestoneItem } from './clientStore';

const { Title, Text } = Typography;

export const ProjectTrackingPage: React.FC = () => {
  const projects = clientStore.getProjects();
  const [milestones, setMilestones] = useState<MilestoneItem[]>(() => clientStore.getMilestones());
  const tasks = clientStore.getTasks();
  const [msModal, setMsModal] = useState(false);
  const [form] = Form.useForm();

  const progressRows = useMemo(() => {
    return projects.map((p) => {
      const pTasks = tasks.filter((t) => t.projectId === p.projectId);
      const pMs = milestones.filter((m) => m.projectId === p.projectId);
      let pct = 0;
      if (pTasks.length > 0) {
        pct = Math.round(pTasks.reduce((s, t) => s + t.completionPercentage, 0) / pTasks.length);
      } else if (pMs.length > 0) {
        const done = pMs.filter((m) => m.status === 'Completed').length;
        pct = Math.round((done / pMs.length) * 100);
      } else if (p.projectStatus === 'Completed') {
        pct = 100;
      }
      return { ...p, overallProgress: pct };
    });
  }, [projects, tasks, milestones]);

  const ongoing = progressRows.filter((p) => p.projectStatus === 'In Progress').length;
  const completed = progressRows.filter((p) => p.projectStatus === 'Completed').length;
  const delayed = progressRows.filter(
    (p) => p.projectStatus !== 'Completed' && p.endDate && new Date(p.endDate) < new Date()
  ).length;
  const onSchedule = Math.max(0, ongoing - delayed);

  const handleAddMilestone = (values: any) => {
    const proj = projects.find((p) => p.projectId === values.projectId);
    const next: MilestoneItem = {
      id: `MS-${Date.now()}`,
      projectId: values.projectId,
      projectName: proj?.projectName ?? '',
      milestoneName: values.milestoneName,
      description: values.description,
      dueDate: values.dueDate ? values.dueDate.format('YYYY-MM-DD') : '',
      status: values.status,
    };
    const updated = [next, ...milestones];
    setMilestones(updated);
    clientStore.saveMilestones(updated);
    message.success('Milestone added');
    setMsModal(false);
    form.resetFields();
  };

  return (
    <div style={{ padding: 24, background: THEME.bg, minHeight: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0, color: THEME.navy }}>Project Tracking</Title>
          <Text style={{ color: THEME.secondaryText }}>Monitor project progress, milestones, and task completion</Text>
        </div>
        <Button type="primary" icon={<Plus size={16} />} onClick={() => setMsModal(true)}>
          Add Milestone
        </Button>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {[
          { label: 'Ongoing Projects', val: ongoing, color: THEME.blue },
          { label: 'On Schedule', val: onSchedule, color: THEME.success },
          { label: 'Delayed Projects', val: delayed, color: THEME.danger },
          { label: 'Completed Projects', val: completed, color: THEME.navy },
        ].map((k) => (
          <Col xs={12} sm={6} key={k.label}>
            <Card style={{ borderRadius: 12, border: `1px solid ${THEME.border}` }} bodyStyle={{ padding: 16 }}>
              <Text style={{ fontSize: 12, color: THEME.secondaryText }}>{k.label}</Text>
              <Title level={3} style={{ margin: '4px 0 0 0', color: k.color }}>{k.val}</Title>
            </Card>
          </Col>
        ))}
      </Row>

      <Card style={{ borderRadius: 12, border: `1px solid ${THEME.border}` }}>
        <Tabs
          items={[
            {
              key: 'progress',
              label: 'Project Progress',
              children: (
                <Table
                  dataSource={progressRows}
                  rowKey="projectId"
                  columns={[
                    { title: 'Project Name', dataIndex: 'projectName' },
                    { title: 'Client Name', dataIndex: 'clientName' },
                    { title: 'Project Manager', dataIndex: 'projectManager' },
                    {
                      title: 'Overall Progress',
                      dataIndex: 'overallProgress',
                      render: (v: number) => <Progress percent={v} strokeColor={THEME.blue} size="small" />,
                    },
                    { title: 'Start Date', dataIndex: 'startDate' },
                    { title: 'Expected End Date', dataIndex: 'endDate' },
                    { title: 'Status', dataIndex: 'projectStatus', render: (s: string) => <Tag color="blue">{s}</Tag> },
                  ]}
                />
              ),
            },
            {
              key: 'milestones',
              label: `Project Milestones (${milestones.length})`,
              children: (
                <Table
                  dataSource={milestones}
                  rowKey="id"
                  columns={[
                    { title: 'Milestone', dataIndex: 'milestoneName' },
                    { title: 'Project', dataIndex: 'projectName' },
                    { title: 'Due Date', dataIndex: 'dueDate' },
                    { title: 'Status', dataIndex: 'status', render: (s: string) => <Tag color={s === 'Completed' ? 'green' : 'blue'}>{s}</Tag> },
                  ]}
                />
              ),
            },
          ]}
        />
      </Card>

      <Modal title="Add Project Milestone" open={msModal} onCancel={() => setMsModal(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={handleAddMilestone}>
          <Form.Item name="projectId" label="Project" rules={[{ required: true }]}>
            <Select options={projects.map((p) => ({ value: p.projectId, label: p.projectName }))} />
          </Form.Item>
          <Form.Item name="milestoneName" label="Milestone Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="dueDate" label="Due Date" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="status" label="Status" initialValue="Not Started">
            <Select options={[{ value: 'Not Started', label: 'Not Started' }, { value: 'In Progress', label: 'In Progress' }, { value: 'Completed', label: 'Completed' }]} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ProjectTrackingPage;
