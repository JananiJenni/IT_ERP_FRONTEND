import React, { useEffect, useMemo, useState } from 'react';
import {
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Divider,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
  Space,
  Steps,
  Switch,
  Tag,
  Typography,
  Upload,
} from 'antd';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Code2,
  CreditCard,
  FileText,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Upload as UploadIcon,
  User,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { employeeService } from '../../services/employeeService';
import { clientStore } from '../clients/clientStore';

const { Title, Text } = Typography;
const { TextArea } = Input;

const STEP_ITEMS = [
  { title: 'Basic Info', icon: <User size={15} /> },
  { title: 'Personal', icon: <User size={15} /> },
  { title: 'Employment', icon: <Briefcase size={15} /> },
  { title: 'Technical', icon: <Code2 size={15} /> },
  { title: 'Salary & Bank', icon: <CreditCard size={15} /> },
  { title: 'Documents', icon: <FileText size={15} /> },
  { title: 'Login & Access', icon: <KeyRound size={15} /> },
  { title: 'Review & Submit', icon: <ShieldCheck size={15} /> },
];

export const AddEmployeePage: React.FC = () => {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const [currentStep, setCurrentStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [existingEmployees, setExistingEmployees] = useState<any[]>([]);
  const [docFiles, setDocFiles] = useState<Record<string, string>>({});

  const projects = useMemo(() => clientStore.getProjects(), []);

  useEffect(() => {
    let active = true;
    employeeService.getAll({ limit: 100 }).then((res) => {
      if (!active) return;
      const items = res?.items || [];
      setExistingEmployees(items);
      const maxNum = items.reduce((max: number, e: any) => {
        const m = String(e.empId || e.id || '').match(/(\d+)$/);
        return m ? Math.max(max, Number(m[1])) : max;
      }, 0);
      form.setFieldsValue({
        employeeCode: `EMP-${String(maxNum + 1).padStart(3, '0')}`,
      });
    }).catch((err: any) => {
      if (active) {
        message.error(err?.response?.data?.message || err?.message || 'Failed to load existing employees');
      }
    });
    return () => {
      active = false;
    };
  }, [form]);

  const watchedBasic = Form.useWatch('basicSalary', form) || 0;
  const watchedHra = Form.useWatch('hra', form) || 0;
  const watchedSpecial = Form.useWatch('specialAllowance', form) || 0;
  const watchedOther = Form.useWatch('otherAllowances', form) || 0;
  const watchedPf = Form.useWatch('pfApplicable', form);
  const watchedEsi = Form.useWatch('esiApplicable', form);
  const watchedPt = Form.useWatch('professionalTax', form) || 0;
  const watchedOfficialEmail = Form.useWatch('email', form);

  useEffect(() => {
    if (watchedOfficialEmail) {
      form.setFieldValue('loginUsername', watchedOfficialEmail);
    }
  }, [watchedOfficialEmail, form]);

  const monthlyGross = Number(watchedBasic) + Number(watchedHra) + Number(watchedSpecial) + Number(watchedOther);
  const pfDeduction = watchedPf ? Math.round(Number(watchedBasic) * 0.12) : 0;
  const esiDeduction = watchedEsi && monthlyGross <= 21000 ? Math.round(monthlyGross * 0.0075) : 0;
  const totalDeductions = pfDeduction + esiDeduction + Number(watchedPt);
  const monthlyNet = Math.max(0, monthlyGross - totalDeductions);

  const generateTempPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$';
    let pwd = '';
    for (let i = 0; i < 10; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    form.setFieldValue('tempPassword', pwd);
    message.success('Generated secure temporary password');
  };

  const handleNext = async () => {
    try {
      await form.validateFields();
      setCurrentStep((s) => Math.min(STEP_ITEMS.length - 1, s + 1));
    } catch {
      message.warning('Please complete all required fields in this step.');
    }
  };

  const handlePrev = () => setCurrentStep((s) => Math.max(0, s - 1));

  const handleSubmit = async () => {
    try {
      const values = form.getFieldsValue(true);
      setSubmitting(true);

      const nameParts = String(values.fullName || `${values.firstName || ''} ${values.lastName || ''}`).trim().split(/\s+/);
      const firstName = values.firstName || nameParts[0] || '';
      const lastName = values.lastName || nameParts.slice(1).join(' ') || '-';

      await employeeService.create({
        employeeCode: values.employeeCode,
        firstName,
        lastName,
        email: values.email,
        phone: values.phone,
        joiningDate: values.joiningDate ? dayjs(values.joiningDate).format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
        employmentType: values.employmentType || 'FULL_TIME',
        basicSalary: Number(values.basicSalary || 0),
        teamAssignment: values.teamAssignment,
        reportingManagerId: values.reportingManagerId,
      });

      message.success(`Employee ${values.firstName} ${values.lastName} (${values.employeeCode}) created successfully!`);
      navigate('/app/hr/employees');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to create employee.';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setSubmitting(false);
    }
  };

  const allValues = form.getFieldsValue(true);

  return (
    <div style={{ padding: '24px', background: '#F8FAFC', minHeight: '100vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <Title level={3} style={{ margin: 0, color: '#0F295C', fontWeight: 700 }}>
            Add New Employee
          </Title>
          <Text type="secondary">Complete 7-step IT ERP employee onboarding & database registration</Text>
        </div>
        <Button icon={<ArrowLeft size={15} />} onClick={() => navigate('/app/hr/employees')}>
          Back to Employees
        </Button>
      </div>

      <Card variant="borderless" style={{ borderRadius: 14, border: '1px solid #E2E8F0', marginBottom: 20 }}>
        <Steps
          current={currentStep}
          size="small"
          items={STEP_ITEMS.map((s) => ({ title: s.title, icon: s.icon }))}
        />
      </Card>

      <Card variant="borderless" style={{ borderRadius: 14, border: '1px solid #E2E8F0' }}>
        <Form
          form={form}
          layout="vertical"
          initialValues={{
            employmentType: 'FULL_TIME',
            employmentStatus: 'Active',
            workMode: 'Office',
            jobLevel: 'Mid-Level',
            pfApplicable: true,
            esiApplicable: false,
            professionalTax: 200,
            paymentMode: 'Bank Transfer',
            systemRole: 'EMPLOYEE',
            accountStatus: 'Active',
          }}
        >
          {/* Step 1: Basic Information (Preserved Fields) */}
          {currentStep === 0 && (
            <Row gutter={16}>
              <Col xs={24} md={8}>
                <Form.Item label="Employee ID" name="employeeCode" rules={[{ required: true }]}>
                  <Input readOnly style={{ background: '#F8FAFC', fontWeight: 600 }} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Joining Date" name="joiningDate" rules={[{ required: true, message: 'Joining date is required' }]}>
                  <DatePicker style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Full Name" name="fullName" rules={[{ required: true, message: 'Full name is required' }]}>
                  <Input placeholder="e.g. Arun Kumar" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Official Email" name="email" rules={[{ required: true, type: 'email', message: 'Valid official email required' }]}>
                  <Input placeholder="arun.kumar@iterp.com" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Mobile Number" name="phone" rules={[{ required: true, message: 'Mobile number is required' }]}>
                  <Input placeholder="+91 98400 00000" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Department" name="department" rules={[{ required: true, message: 'Select department' }]}>
                  <Select
                    showSearch
                    placeholder="Select Department"
                    options={[
                      'Platform Engineering',
                      'Software Development',
                      'UI/UX Design',
                      'QA & Testing',
                      'Cloud & DevOps',
                      'Project Management',
                      'Human Resources',
                      'Accounts & Finance',
                    ].map((d) => ({ value: d, label: d }))}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Designation" name="designation" rules={[{ required: true, message: 'Select designation' }]}>
                  <Select
                    showSearch
                    placeholder="Select Designation"
                    options={[
                      'Software Engineer',
                      'Senior Software Engineer',
                      'Full Stack Developer',
                      'Frontend Developer',
                      'Backend Developer',
                      'UI/UX Designer',
                      'QA Engineer',
                      'DevOps Engineer',
                      'Tech Lead',
                      'Project Manager',
                      'Business Analyst',
                      'HR Manager',
                    ].map((d) => ({ value: d, label: d }))}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Status" name="employmentStatus" rules={[{ required: true }]}>
                  <Select options={['Active', 'Probation', 'Inactive', 'Resigned'].map((s) => ({ value: s, label: s }))} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Team Assignment" name="teamAssignment">
                  <Select
                    showSearch
                    placeholder="Select Team"
                    options={[
                      'Platform Engineering',
                      'Frontend UI Team',
                      'Backend API Team',
                      'QA Automation',
                      'Cloud & DevOps',
                    ].map((t) => ({ value: t, label: t }))}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Reporting Manager" name="reportingManagerId">
                  <Select
                    showSearch
                    allowClear
                    placeholder="Select Reporting Manager"
                    options={existingEmployees.map((e) => ({
                      value: e.id,
                      label: `${e.empId || e.id} · ${e.name}`,
                    }))}
                  />
                </Form.Item>
              </Col>
            </Row>
          )}

          {/* Step 2: Personal Information */}
          {currentStep === 1 && (
            <Row gutter={16}>
              <Col xs={24} md={8}>
                <Form.Item label="First Name" name="firstName">
                  <Input placeholder="e.g. Arun" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Last Name" name="lastName">
                  <Input placeholder="e.g. Kumar" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Personal Email" name="personalEmail" rules={[{ type: 'email' }]}>
                  <Input placeholder="arun@gmail.com" />
                </Form.Item>
              </Col>
              <Col xs={24} md={6}>
                <Form.Item label="Date of Birth" name="dob">
                  <DatePicker style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={24} md={6}>
                <Form.Item label="Gender" name="gender">
                  <Select options={['Male', 'Female', 'Other'].map((g) => ({ value: g, label: g }))} placeholder="Select" />
                </Form.Item>
              </Col>
              <Col xs={24} md={6}>
                <Form.Item label="Blood Group" name="bloodGroup">
                  <Select options={['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((b) => ({ value: b, label: b }))} placeholder="Select" />
                </Form.Item>
              </Col>
              <Col xs={24} md={6}>
                <Form.Item label="Marital Status" name="maritalStatus">
                  <Select options={['Single', 'Married', 'Other'].map((m) => ({ value: m, label: m }))} placeholder="Select" />
                </Form.Item>
              </Col>
              <Col xs={24} md={6}>
                <Form.Item label="Emergency Contact Name" name="emergencyContactName">
                  <Input placeholder="Contact person" />
                </Form.Item>
              </Col>
              <Col xs={24} md={6}>
                <Form.Item label="Emergency Contact Number" name="emergencyContact">
                  <Input placeholder="+91 98400 11111" />
                </Form.Item>
              </Col>
              <Col xs={24} md={6}>
                <Form.Item label="Current Address" name="currentAddress">
                  <TextArea rows={2} placeholder="Current residential address" />
                </Form.Item>
              </Col>
              <Col xs={24} md={6}>
                <Form.Item label="Permanent Address" name="permanentAddress">
                  <TextArea rows={2} placeholder="Permanent address" />
                </Form.Item>
              </Col>
            </Row>
          )}

          {/* Step 3: Employment Information */}
          {currentStep === 2 && (
            <Row gutter={16}>
              <Col xs={24} md={8}>
                <Form.Item label="Employment Type" name="employmentType" rules={[{ required: true }]}>
                  <Select
                    options={[
                      { value: 'FULL_TIME', label: 'Full-time' },
                      { value: 'PART_TIME', label: 'Part-time' },
                      { value: 'CONTRACT', label: 'Contract' },
                      { value: 'INTERN', label: 'Intern' },
                    ]}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Work Mode" name="workMode">
                  <Select options={['Office', 'Remote', 'Hybrid'].map((w) => ({ value: w, label: w }))} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Job Level" name="jobLevel">
                  <Select options={['Junior', 'Mid-Level', 'Senior', 'Lead', 'Manager'].map((l) => ({ value: l, label: l }))} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Previous Company" name="previousCompany">
                  <Input placeholder="Previous employer" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Previous Designation" name="previousDesignation">
                  <Input placeholder="Previous role" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Probation Start Date" name="probationStartDate">
                  <DatePicker style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Probation End Date" name="probationEndDate">
                  <DatePicker style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Confirmation Date" name="confirmationDate">
                  <DatePicker style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            </Row>
          )}

          {/* Step 4: Technical Information */}
          {currentStep === 3 && (
            <Row gutter={16}>
              <Col xs={24} md={8}>
                <Form.Item label="Technical Role" name="technicalRole">
                  <Select
                    placeholder="Select Technical Role"
                    options={[
                      'Frontend Developer',
                      'Backend Developer',
                      'Full Stack Developer',
                      'QA Engineer',
                      'DevOps Engineer',
                      'UI/UX Designer',
                      'Business Analyst',
                      'Project Manager',
                    ].map((r) => ({ value: r, label: r }))}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Primary Skills" name="primarySkills">
                  <Select mode="tags" placeholder="e.g. React, TypeScript, Node.js" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Secondary Skills" name="secondarySkills">
                  <Select mode="tags" placeholder="e.g. Docker, Redis, GraphQL" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Programming Languages" name="languages">
                  <Select mode="tags" placeholder="TypeScript, Python, Java" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Frameworks & Technologies" name="frameworks">
                  <Select mode="tags" placeholder="NestJS, Ant Design, PostgreSQL" />
                </Form.Item>
              </Col>
              <Col xs={24} md={4}>
                <Form.Item label="Experience (Years)" name="expYears">
                  <InputNumber min={0} max={40} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={24} md={4}>
                <Form.Item label="Experience (Months)" name="expMonths">
                  <InputNumber min={0} max={11} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Previous Company" name="previousCompany">
                  <Input placeholder="Previous employer" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Assigned Project" name="assignedProjectId">
                  <Select
                    allowClear
                    placeholder="Connect to Project"
                    options={projects.map((p) => ({ value: p.projectId, label: `${p.projectId} · ${p.projectName}` }))}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Project Role" name="projectRole">
                  <Input placeholder="e.g. Lead Developer" />
                </Form.Item>
              </Col>
            </Row>
          )}

          {/* Step 5: Salary & Bank Details */}
          {currentStep === 4 && (
            <div>
              <Row gutter={16}>
                <Col xs={24} md={6}>
                  <Form.Item label="Annual CTC (₹)" name="annualCtc">
                    <InputNumber min={0} style={{ width: '100%' }} placeholder="600000" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                  <Form.Item label="Basic Salary (Monthly ₹)" name="basicSalary" rules={[{ required: true, message: 'Basic salary required' }]}>
                    <InputNumber min={0} style={{ width: '100%' }} placeholder="25000" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                  <Form.Item label="HRA (Monthly ₹)" name="hra">
                    <InputNumber min={0} style={{ width: '100%' }} placeholder="10000" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                  <Form.Item label="Special Allowance (₹)" name="specialAllowance">
                    <InputNumber min={0} style={{ width: '100%' }} placeholder="10000" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                  <Form.Item label="Other Allowances (₹)" name="otherAllowances">
                    <InputNumber min={0} style={{ width: '100%' }} placeholder="5000" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                  <Form.Item label="Professional Tax (₹)" name="professionalTax">
                    <InputNumber min={0} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col xs={12} md={6}>
                  <Form.Item label="PF Applicable" name="pfApplicable" valuePropName="checked">
                    <Switch />
                  </Form.Item>
                </Col>
                <Col xs={12} md={6}>
                  <Form.Item label="ESI Applicable" name="esiApplicable" valuePropName="checked">
                    <Switch />
                  </Form.Item>
                </Col>
              </Row>

              <Card size="small" style={{ background: '#F8FAFC', borderRadius: 10, marginBottom: 16 }}>
                <Row gutter={16}>
                  <Col span={8}>
                    <Text type="secondary">Monthly Gross</Text>
                    <div style={{ fontSize: 18, fontWeight: 700, color: '#1D4ED8' }}>₹{monthlyGross.toLocaleString('en-IN')}</div>
                  </Col>
                  <Col span={8}>
                    <Text type="secondary">Deductions (PF/ESI/PT)</Text>
                    <div style={{ fontSize: 18, fontWeight: 700, color: '#DC2626' }}>₹{totalDeductions.toLocaleString('en-IN')}</div>
                  </Col>
                  <Col span={8}>
                    <Text type="secondary">Estimated Net Pay</Text>
                    <div style={{ fontSize: 18, fontWeight: 700, color: '#059669' }}>₹{monthlyNet.toLocaleString('en-IN')}</div>
                  </Col>
                </Row>
              </Card>

              <Divider>Bank Account Details</Divider>
              <Row gutter={16}>
                <Col xs={24} md={6}>
                  <Form.Item label="Payment Mode" name="paymentMode">
                    <Select options={['Bank Transfer', 'Cheque', 'Cash'].map((m) => ({ value: m, label: m }))} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                  <Form.Item label="Bank Name" name="bankName">
                    <Input placeholder="e.g. HDFC Bank" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                  <Form.Item label="Account Holder Name" name="accountHolderName">
                    <Input placeholder="As per bank passbook" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                  <Form.Item label="Account Number" name="accountNumber">
                    <Input placeholder="Account number" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={6}>
                  <Form.Item label="IFSC Code" name="ifscCode">
                    <Input placeholder="HDFC0001234" />
                  </Form.Item>
                </Col>
              </Row>
            </div>
          )}

          {/* Step 6: Documents */}
          {currentStep === 5 && (
            <Row gutter={[16, 16]}>
              {[
                'Resume',
                'Aadhaar Card',
                'PAN Card',
                'Educational Certificates',
                'Experience Certificate',
                'Relieving Letter',
                'Offer Letter',
                'Appointment Letter',
                'Other Supporting Documents',
              ].map((docLabel) => (
                <Col xs={24} md={8} key={docLabel}>
                  <Card size="small" style={{ borderRadius: 10 }}>
                    <div style={{ fontWeight: 600, marginBottom: 8 }}>{docLabel}</div>
                    <Upload
                      maxCount={1}
                      accept=".pdf,.jpg,.jpeg,.png"
                      beforeUpload={(file) => {
                        setDocFiles((prev) => ({ ...prev, [docLabel]: file.name }));
                        message.success(`${docLabel}: ${file.name} attached`);
                        return false;
                      }}
                      onRemove={() => {
                        setDocFiles((prev) => {
                          const next = { ...prev };
                          delete next[docLabel];
                          return next;
                        });
                      }}
                    >
                      <Button icon={<UploadIcon size={14} />}>Upload PDF / Image</Button>
                    </Upload>
                    {docFiles[docLabel] && (
                      <Tag color="green" style={{ marginTop: 8 }}>{docFiles[docLabel]}</Tag>
                    )}
                  </Card>
                </Col>
              ))}
            </Row>
          )}

          {/* Step 7: Login & Access */}
          {currentStep === 6 && (
            <Row gutter={16}>
              <Col xs={24} md={8}>
                <Form.Item label="Official Email / Username" name="loginUsername">
                  <Input readOnly style={{ background: '#F8FAFC' }} />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Temporary Password" name="tempPassword">
                  <Input
                    placeholder="Click Generate"
                    addonAfter={
                      <Button type="link" size="small" icon={<RefreshCw size={13} />} onClick={generateTempPassword} style={{ padding: 0 }}>
                        Generate
                      </Button>
                    }
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="System Role" name="systemRole">
                  <Select
                    options={[
                      { value: 'EMPLOYEE', label: 'Employee' },
                      { value: 'PROJECT_MANAGER', label: 'Project Manager' },
                      { value: 'HR_MANAGER', label: 'HR Manager' },
                    ]}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Module Permissions" name="modulePermissions">
                  <Select
                    mode="multiple"
                    placeholder="Select accessible modules"
                    options={['Attendance', 'Leave', 'Tasks', 'Projects', 'Payslips', 'Documents'].map((m) => ({ value: m, label: m }))}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Account Status" name="accountStatus">
                  <Select options={['Active', 'Disabled'].map((s) => ({ value: s, label: s }))} />
                </Form.Item>
              </Col>
            </Row>
          )}

          {/* Step 8: Review & Submit */}
          {currentStep === 7 && (
            <div>
              <Descriptions bordered size="small" column={{ xs: 1, sm: 2 }} style={{ marginBottom: 16 }}>
                <Descriptions.Item label="Employee ID">{allValues.employeeCode}</Descriptions.Item>
                <Descriptions.Item label="Full Name">{`${allValues.firstName || ''} ${allValues.lastName || ''}`.trim()}</Descriptions.Item>
                <Descriptions.Item label="Official Email">{allValues.email}</Descriptions.Item>
                <Descriptions.Item label="Mobile">{allValues.phone}</Descriptions.Item>
                <Descriptions.Item label="Department">{allValues.department}</Descriptions.Item>
                <Descriptions.Item label="Designation">{allValues.designation}</Descriptions.Item>
                <Descriptions.Item label="Employment Type">{allValues.employmentType}</Descriptions.Item>
                <Descriptions.Item label="Monthly Gross">₹{monthlyGross.toLocaleString('en-IN')}</Descriptions.Item>
                <Descriptions.Item label="System Role">{allValues.systemRole}</Descriptions.Item>
                <Descriptions.Item label="Attached Documents">{Object.keys(docFiles).length} file(s)</Descriptions.Item>
              </Descriptions>

              <Row gutter={16}>
                <Col xs={24} md={8}>
                  <Form.Item label="Notice Period (Days)" name="noticePeriod">
                    <InputNumber min={0} max={180} style={{ width: '100%' }} placeholder="30" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={16}>
                  <Form.Item label="Internal HR Remarks" name="hrRemarks">
                    <TextArea rows={2} placeholder="Optional onboarding remarks..." />
                  </Form.Item>
                </Col>
              </Row>
            </div>
          )}

          <Divider />
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Button disabled={currentStep === 0} icon={<ArrowLeft size={14} />} onClick={handlePrev}>
              Previous
            </Button>
            <Space>
              {currentStep < STEP_ITEMS.length - 1 ? (
                <Button type="primary" onClick={handleNext}>
                  Next <ArrowRight size={14} style={{ marginLeft: 4 }} />
                </Button>
              ) : (
                <Button
                  type="primary"
                  loading={submitting}
                  icon={<CheckCircle2 size={15} />}
                  onClick={handleSubmit}
                >
                  Create Employee
                </Button>
              )}
            </Space>
          </div>
        </Form>
      </Card>
    </div>
  );
};

export default AddEmployeePage;
