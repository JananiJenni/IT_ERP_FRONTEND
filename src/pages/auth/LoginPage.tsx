import React, { useState } from 'react';
import { Alert, Button, Card, Checkbox, Form, Input, Select, Typography } from 'antd';
import { Lock, Mail } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const { Title, Text } = Typography;

const AVAILABLE_ROLES = [
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
  { value: 'HR_MANAGER', label: 'HR Manager' },
  { value: 'PROJECT_MANAGER', label: 'Project Manager' },
  { value: 'FINANCE', label: 'Finance' },
  { value: 'EMPLOYEE', label: 'Employee' },
];

interface LoginFormValues {
  selectedRole: string;
  email: string;
  password: string;
  remember?: boolean;
}

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { loginWithCredentials } = useAuth();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const onFinish = async (values: LoginFormValues) => {
    setErrorMessage(null);
    setLoading(true);
    try {
      const loggedInUser = await loginWithCredentials(
        values.email.trim(),
        values.password,
        values.selectedRole,
        values.remember,
      );
      const normalizedRole = String(loggedInUser?.role || '')
        .trim()
        .toUpperCase()
        .replace(/\s+/g, '_');

      switch (normalizedRole) {
        case 'SUPER_ADMIN':
          navigate('/app/dashboard', { replace: true });
          break;
        case 'HR_MANAGER':
        case 'HR':
          navigate('/app/hr', { replace: true });
          break;
        case 'PROJECT_MANAGER':
          navigate('/app/projects', { replace: true });
          break;
        case 'TEAM_LEAD':
          navigate('/app/hr/tasks', { replace: true });
          break;
        case 'FINANCE':
          navigate('/app/finance/invoicing', { replace: true });
          break;
        case 'EMPLOYEE':
        default:
          navigate('/app/employee/dashboard', { replace: true });
          break;
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
        (err as { message?: string })?.message ||
        'Invalid email, password, or role';
      setErrorMessage(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="erp-login-page"
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 50%, #ffffff 100%)',
        padding: 16,
      }}
    >
      <Card
        className="erp-login-card"
        style={{
          width: '100%',
          maxWidth: 420,
          borderRadius: 16,
          boxShadow: '0 20px 45px rgba(110, 86, 207, 0.14)',
          border: '1px solid #e9e4ff',
        }}
        styles={{ body: { padding: 32 } }}
      >
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: '#6E56CF',
              color: '#ffffff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: 20,
              marginBottom: 12,
            }}
          >
            ERP
          </div>
          <Title level={3} style={{ margin: 0, color: '#1e1b4b' }}>
            Sign in to IT ERP
          </Title>
          <Text type="secondary">Select your role and enter your credentials</Text>
        </div>

        {errorMessage && (
          <Alert
            type="error"
            showIcon
            title={errorMessage}
            style={{ marginBottom: 16 }}
          />
        )}

        <Form<LoginFormValues>
          layout="vertical"
          onFinish={onFinish}
          initialValues={{ remember: true, selectedRole: 'HR_MANAGER' }}
          requiredMark={false}
        >
          <Form.Item
            label="Select Role"
            name="selectedRole"
            rules={[{ required: true, message: 'Please select your role' }]}
          >
            <Select size="large" options={AVAILABLE_ROLES} />
          </Form.Item>

          <Form.Item
            label="Official Email"
            name="email"
            rules={[
              { required: true, message: 'Please enter your official email' },
              { type: 'email', message: 'Please enter a valid email address' },
            ]}
          >
            <Input
              size="large"
              prefix={<Mail size={16} color="#6E56CF" />}
              placeholder="name@company.com"
              autoComplete="email"
            />
          </Form.Item>

          <Form.Item
            label="Password"
            name="password"
            rules={[{ required: true, message: 'Please enter your password' }]}
          >
            <Input.Password
              size="large"
              prefix={<Lock size={16} color="#6E56CF" />}
              placeholder="Enter your password"
              autoComplete="current-password"
            />
          </Form.Item>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 20,
            }}
          >
            <Form.Item name="remember" valuePropName="checked" noStyle>
              <Checkbox>Remember me</Checkbox>
            </Form.Item>
            <a
              href="#forgot-password"
              onClick={(e) => {
                e.preventDefault();
                setErrorMessage('Use Forgot Password or contact HR to reset your password.');
              }}
              style={{ color: '#6E56CF', fontSize: 13 }}
            >
              Forgot Password?
            </a>
          </div>

          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={loading}
            style={{
              background: '#6E56CF',
              borderColor: '#6E56CF',
              height: 44,
              fontWeight: 600,
              borderRadius: 10,
            }}
          >
            Sign In
          </Button>
        </Form>
      </Card>
    </div>
  );
};
