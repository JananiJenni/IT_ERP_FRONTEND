import React, { useState } from 'react';
import { Alert, Button, Card, Form, Input, Result, Typography } from 'antd';
import { Lock } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import apiClient from '../../services/apiClient';

const { Title, Text } = Typography;

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const token = (searchParams.get('token') || '').trim();

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  const handleFinish = async (values: { newPassword: string; confirmPassword: string }) => {
    if (!token) {
      setErrorMsg('Invalid or missing password reset link.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await apiClient.post('/auth/reset-password', {
        token,
        newPassword: values.newPassword,
      });
      setCompleted(true);
    } catch (err: unknown) {
      const apiMsg = (
        err as { response?: { data?: { message?: string | string[] } }; message?: string }
      )?.response?.data?.message;
      const msg = Array.isArray(apiMsg)
        ? apiMsg.join(', ')
        : apiMsg || (err as { message?: string })?.message;
      setErrorMsg(msg || 'This password reset link is invalid, expired, or has already been used.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #F5F3FF 0%, #EEF2FF 100%)',
        padding: 16,
      }}
    >
      <Card
        style={{
          width: '100%',
          maxWidth: 420,
          borderRadius: 16,
          boxShadow: '0 10px 30px rgba(76, 29, 149, 0.12)',
          border: '1px solid #E9D5FF',
        }}
      >
        {completed ? (
          <Result
            status="success"
            title="Password Reset Successful"
            subTitle="Your password has been updated. All previous sessions have been signed out."
            extra={
              <Button
                type="primary"
                style={{ backgroundColor: '#4C1D95', borderColor: '#4C1D95' }}
                onClick={() => navigate('/login', { replace: true })}
              >
                Go to Login
              </Button>
            }
          />
        ) : !token ? (
          <Result
            status="error"
            title="Invalid Reset Link"
            subTitle="This password reset link is missing a token or is invalid."
            extra={
              <Button type="primary" onClick={() => navigate('/login', { replace: true })}>
                Back to Login
              </Button>
            }
          />
        ) : (
          <>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: '#F3E8FF',
                  color: '#4C1D95',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12,
                }}
              >
                <Lock size={22} />
              </div>
              <Title level={3} style={{ margin: 0, color: '#1E1B4B' }}>
                Reset Your Password
              </Title>
              <Text type="secondary">Enter a new password for your ERP account.</Text>
            </div>

            {errorMsg && (
              <Alert
                type="error"
                showIcon
                title={errorMsg}
                style={{ marginBottom: 16 }}
              />
            )}

            <Form form={form} layout="vertical" onFinish={handleFinish}>
              <Form.Item
                name="newPassword"
                label="New Password"
                rules={[
                  { required: true, message: 'New password is required' },
                  { min: 8, message: 'Password must be at least 8 characters' },
                ]}
              >
                <Input.Password placeholder="Minimum 8 characters" />
              </Form.Item>
              <Form.Item
                name="confirmPassword"
                label="Confirm Password"
                dependencies={['newPassword']}
                rules={[
                  { required: true, message: 'Please confirm your password' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('newPassword') === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('Passwords do not match'));
                    },
                  }),
                ]}
              >
                <Input.Password placeholder="Re-enter new password" />
              </Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                loading={submitting}
                disabled={submitting}
                style={{ backgroundColor: '#4C1D95', borderColor: '#4C1D95', marginTop: 8 }}
              >
                Update Password
              </Button>
            </Form>
          </>
        )}
      </Card>
    </div>
  );
};

export default ResetPasswordPage;
