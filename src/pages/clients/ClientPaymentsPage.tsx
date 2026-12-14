import React, { useMemo, useState } from 'react';
import { Card, Table, Tag, Typography, Row, Col, Button, Modal, Form, Select, InputNumber, DatePicker, Input, message } from 'antd';
import { Plus } from 'lucide-react';
import { clientStore, THEME, type ClientPaymentItem } from './clientStore';

const { Title, Text } = Typography;

export const ClientPaymentsPage: React.FC = () => {
  const clients = clientStore.getClients();
  const [projects, setProjects] = useState(() => clientStore.getProjects());
  const [payments, setPayments] = useState<ClientPaymentItem[]>(() => clientStore.getPayments());
  const [modalOpen, setModalOpen] = useState(false);
  const [form] = Form.useForm();

  const stats = useMemo(() => {
    const totalValue = projects.reduce((s, p) => s + p.projectValue, 0);
    const totalReceived = payments.reduce((s, p) => s + p.amountReceived, 0);
    const outstanding = Math.max(0, totalValue - totalReceived);
    return { totalValue, totalReceived, outstanding, overdue: 0 };
  }, [projects, payments]);

  const handleSavePayment = (values: any) => {
    const project = projects.find((p) => p.projectId === values.projectId);
    if (!project) return;
    const alreadyPaid = payments
      .filter((pay) => pay.projectId === project.projectId)
      .reduce((s, pay) => s + pay.amountReceived, 0);
    const remaining = Math.max(0, project.projectValue - alreadyPaid);

    if (values.amountReceived > remaining) {
      message.error(`Payment exceeds remaining balance (₹${remaining.toLocaleString('en-IN')})`);
      return;
    }

    const newPaid = alreadyPaid + values.amountReceived;
    const nextStatus = newPaid >= project.projectValue ? 'Paid' : 'Partially Paid';

    const newPayment: ClientPaymentItem = {
      paymentId: `PAY-${String(payments.length + 1).padStart(4, '0')}`,
      clientId: project.clientId,
      clientName: project.clientName,
      projectId: project.projectId,
      projectName: project.projectName,
      projectValue: project.projectValue,
      amountReceived: values.amountReceived,
      paymentDate: values.paymentDate ? values.paymentDate.format('YYYY-MM-DD') : '',
      paymentMethod: values.paymentMethod,
      referenceNumber: values.referenceNumber || '',
      status: nextStatus,
      remarks: values.remarks,
    };

    const nextPayments = [newPayment, ...payments];
    setPayments(nextPayments);
    clientStore.savePayments(nextPayments);

    const nextProjects = projects.map((p) =>
      p.projectId === project.projectId ? { ...p, paymentStatus: nextStatus as any } : p
    );
    setProjects(nextProjects);
    clientStore.saveProjects(nextProjects);

    message.success('Payment recorded and balance updated');
    setModalOpen(false);
    form.resetFields();
  };

  return (
    <div style={{ padding: 24, background: THEME.bg, minHeight: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0, color: THEME.navy }}>Client Payments</Title>
          <Text style={{ color: THEME.secondaryText }}>Project-wise payment collection, balances, and receipts</Text>
        </div>
        <Button type="primary" icon={<Plus size={16} />} onClick={() => setModalOpen(true)}>
          Record Payment
        </Button>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {[
          { label: 'Total Project Value', val: `₹${stats.totalValue.toLocaleString('en-IN')}`, color: THEME.navy },
          { label: 'Total Amount Received', val: `₹${stats.totalReceived.toLocaleString('en-IN')}`, color: THEME.success },
          { label: 'Outstanding Amount', val: `₹${stats.outstanding.toLocaleString('en-IN')}`, color: THEME.warning },
          { label: 'Overdue Amount', val: `₹${stats.overdue.toLocaleString('en-IN')}`, color: THEME.danger },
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
        <Table
          dataSource={payments}
          rowKey="paymentId"
          scroll={{ x: 960 }}
          columns={[
            { title: 'Payment ID', dataIndex: 'paymentId' },
            { title: 'Client Name', dataIndex: 'clientName' },
            { title: 'Project Name', dataIndex: 'projectName' },
            { title: 'Project Value', dataIndex: 'projectValue', render: (v: number) => `₹${(v || 0).toLocaleString('en-IN')}` },
            { title: 'Amount Received', dataIndex: 'amountReceived', render: (v: number) => `₹${(v || 0).toLocaleString('en-IN')}` },
            { title: 'Payment Date', dataIndex: 'paymentDate' },
            { title: 'Method', dataIndex: 'paymentMethod' },
            { title: 'Reference', dataIndex: 'referenceNumber' },
            {
              title: 'Status',
              dataIndex: 'status',
              render: (s: string) => <Tag color={s === 'Paid' ? 'green' : 'blue'}>{s}</Tag>,
            },
          ]}
        />
      </Card>

      <Modal title="Record Client Payment" open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={handleSavePayment}>
          <Form.Item name="clientId" label="Client Name" rules={[{ required: true }]}>
            <Select options={clients.map((c) => ({ value: c.clientId, label: c.clientName }))} />
          </Form.Item>
          <Form.Item name="projectId" label="Project" rules={[{ required: true }]}>
            <Select options={projects.map((p) => ({ value: p.projectId, label: `${p.projectName} (₹${p.projectValue.toLocaleString('en-IN')})` }))} />
          </Form.Item>
          <Form.Item name="amountReceived" label="Payment Amount (₹)" rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%' }} min={1} />
          </Form.Item>
          <Form.Item name="paymentDate" label="Payment Date" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="paymentMethod" label="Payment Method" initialValue="Bank Transfer">
            <Select options={[{ value: 'Cash', label: 'Cash' }, { value: 'UPI', label: 'UPI' }, { value: 'Bank Transfer', label: 'Bank Transfer' }, { value: 'Cheque', label: 'Cheque' }]} />
          </Form.Item>
          <Form.Item name="referenceNumber" label="Transaction Reference Number">
            <Input />
          </Form.Item>
          <Form.Item name="remarks" label="Remarks">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ClientPaymentsPage;
