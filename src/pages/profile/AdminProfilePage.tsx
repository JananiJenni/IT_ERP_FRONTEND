import React, { useEffect, useState } from 'react';
import { App, Button, Card, Col, Divider, Form, Input, Row, Space, Spin, Typography } from 'antd';
import { KeyRound, Save, User } from 'lucide-react';
import { authService } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';

const { Title, Text } = Typography;

export const AdminProfilePage: React.FC = () => {
  const { message } = App.useApp();
  const { refreshUser } = useAuth();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    authService
      .getMe()
      .then((res) => {
        if (!active) return;
        const u = res?.user ?? res;
        form.setFieldsValue({
          name: u?.name || `${u?.firstName || ''} ${u?.lastName || ''}`.trim() || '',
          email: u?.email || '',
          role: u?.role || '',
          phone: u?.phone || '',
        });
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg =
          (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
          (err as { message?: string })?.message ||
          'Failed to load profile';
        message.error(msg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [form, message]);

  const handleSave = async (vals: {
    name: string;
    phone?: string;
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  }) => {
    setSaving(true);
    try {
      const res = await authService.updateProfile({
        name: vals.name.trim(),
        phone: vals.phone?.trim() || '',
      });
      const u = res?.user ?? res;
      form.setFieldsValue({
        name: u?.name || vals.name.trim(),
        email: u?.email || '',
        role: u?.role || '',
        phone: u?.phone || '',
      });
      await refreshUser();

      const wantsPasswordChange = Boolean(vals.currentPassword || vals.newPassword || vals.confirmPassword);
      if (wantsPasswordChange) {
        await authService.changePassword({
          currentPassword: vals.currentPassword!,
          newPassword: vals.newPassword!,
        });
        form.setFieldsValue({
          currentPassword: undefined,
          newPassword: undefined,
          confirmPassword: undefined,
        });
        message.success('Profile and password updated successfully');
      } else {
        message.success('Profile updated successfully');
      }
    } catch (err: unknown) {
      const apiMsg = (err as { response?: { data?: { message?: string | string[] } }; message?: string })?.response?.data?.message;
      const errText = Array.isArray(apiMsg) ? apiMsg.join(', ') : apiMsg || (err as { message?: string })?.message;
      message.error(errText || 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 20 }}>
        <Title level={3} style={{ margin: 0 }}>My Profile</Title>
        <Text type="secondary">Manage your account details and password</Text>
      </div>

      <Spin spinning={loading}>
        <Card
          variant="borderless"
          className="reports-panel-card"
          style={{ maxWidth: 820 }}
          title={
            <Space>
              <User size={16} />
              <span>Account Details</span>
            </Space>
          }
        >
          <Form form={form} layout="vertical" onFinish={handleSave}>
            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="name"
                  label="Full Name"
                  rules={[
                    { required: true, message: 'Name is required' },
                    {
                      validator: (_, v) =>
                        String(v || '').trim()
                          ? Promise.resolve()
                          : Promise.reject(new Error('Name cannot be empty')),
                    },
                  ]}
                >
                  <Input placeholder="Enter full name" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="phone"
                  label="Phone Number"
                  rules={[
                    {
                      pattern: /^(\+91\s*)?(\d\s*){10}$/,
                      message: 'Enter a valid 10-digit phone number (e.g. +91 98765 43210)',
                    },
                  ]}
                >
                  <Input placeholder="e.g. +91 98765 43210" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="email" label="Email">
                  <Input disabled />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="role" label="Role">
                  <Input disabled />
                </Form.Item>
              </Col>
            </Row>

            <Divider style={{ margin: '12px 0 20px' }} />

            <Space style={{ marginBottom: 16 }}>
              <KeyRound size={16} />
              <Text strong>Change Password (Optional)</Text>
            </Space>

            <Row gutter={16}>
              <Col xs={24} sm={8}>
                <Form.Item
                  name="currentPassword"
                  label="Current Password"
                  dependencies={['newPassword', 'confirmPassword']}
                  rules={[
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        const needsPassword = Boolean(getFieldValue('newPassword') || getFieldValue('confirmPassword'));
                        if (!needsPassword || value) {
                          return Promise.resolve();
                        }
                        return Promise.reject(new Error('Current password is required'));
                      },
                    }),
                  ]}
                >
                  <Input.Password placeholder="Enter current password" autoComplete="current-password" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={8}>
                <Form.Item
                  name="newPassword"
                  label="New Password"
                  dependencies={['currentPassword', 'confirmPassword']}
                  rules={[
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        const needsPassword = Boolean(getFieldValue('currentPassword') || getFieldValue('confirmPassword'));
                        if (!value && !needsPassword) {
                          return Promise.resolve();
                        }
                        if (!value) {
                          return Promise.reject(new Error('New password is required'));
                        }
                        if (String(value).length < 6) {
                          return Promise.reject(new Error('Password must be at least 6 characters'));
                        }
                        return Promise.resolve();
                      },
                    }),
                  ]}
                >
                  <Input.Password placeholder="Enter new password" autoComplete="new-password" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={8}>
                <Form.Item
                  name="confirmPassword"
                  label="Confirm New Password"
                  dependencies={['currentPassword', 'newPassword']}
                  rules={[
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        const newPwd = getFieldValue('newPassword');
                        const needsPassword = Boolean(getFieldValue('currentPassword') || newPwd);
                        if (!value && !needsPassword) {
                          return Promise.resolve();
                        }
                        if (!value) {
                          return Promise.reject(new Error('Please confirm your new password'));
                        }
                        if (newPwd !== value) {
                          return Promise.reject(new Error('Passwords do not match'));
                        }
                        return Promise.resolve();
                      },
                    }),
                  ]}
                >
                  <Input.Password placeholder="Confirm new password" autoComplete="new-password" />
                </Form.Item>
              </Col>
            </Row>

            <Button type="primary" htmlType="submit" loading={saving} icon={<Save size={15} />}>
              Save Changes
            </Button>
          </Form>
        </Card>
      </Spin>
    </div>
  );
};

export default AdminProfilePage;
