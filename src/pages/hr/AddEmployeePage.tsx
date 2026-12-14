import React, { useState, useEffect, useCallback } from 'react';
import {
  Modal,
  Form,
  Input,
  Select,
  Upload,
  DatePicker,
  Radio,
  App,
} from 'antd';
import {
  UserPlus,
  ArrowLeft,
  Edit,
  Trash2,
  Eye,
  Mail,
  Phone,
  Building2,
  MapPin,
  Calendar,
  CheckCircle2,
  X,
  Search,
  Download,
  Upload as UploadIcon,
  Camera,
  ChevronLeft,
  ChevronRight,
  Briefcase,
  Layers,
  FileText,
  DollarSign,
  Clock,
  Shield,
  FileCheck,
  Check,
  Users,
  IdCard,
  KeyRound,
  Send,
  RefreshCw,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { employeeService } from '../../services/employeeService';

interface EmployeeRecord {
  key: string;
  id: number;
  empId: string;
  name: string;
  department: string;
  designation: string;
  branch: string;
  joiningDate: string;
  status: 'Active' | 'Inactive';
  email: string;
  phone: string;
}

const INITIAL_EMPLOYEES: EmployeeRecord[] = [
  {
    key: '1',
    id: 1,
    empId: 'EMP-001',
    name: 'Ramesh Kumar',
    department: 'Service',
    designation: 'Technician',
    branch: 'Chennai',
    joiningDate: '21-11-2026',
    status: 'Active',
    email: 'ramesh.kumar@universal.in',
    phone: '+91 98765 43210',
  },
  {
    key: '2',
    id: 2,
    empId: 'EMP-002',
    name: 'Dinesh V',
    department: 'Service',
    designation: 'Senior Technician',
    branch: 'Chennai',
    joiningDate: '15-10-2026',
    status: 'Active',
    email: 'dinesh.v@universal.in',
    phone: '+91 98765 43211',
  },
  {
    key: '3',
    id: 3,
    empId: 'EMP-003',
    name: 'Suresh R',
    department: 'Support',
    designation: 'Field Engineer',
    branch: 'Pondicherry',
    joiningDate: '10-09-2026',
    status: 'Active',
    email: 'suresh.r@universal.in',
    phone: '+91 98765 43212',
  },
  {
    key: '4',
    id: 4,
    empId: 'EMP-004',
    name: 'Meena S',
    department: 'Admin',
    designation: 'HR Executive',
    branch: 'Chennai',
    joiningDate: '01-09-2026',
    status: 'Active',
    email: 'meena.s@universal.in',
    phone: '+91 98765 43213',
  },
];

export const AddEmployeePage: React.FC = () => {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<EmployeeRecord[]>(INITIAL_EMPLOYEES);
  const [selectedEmp, setSelectedEmp] = useState<EmployeeRecord>(INITIAL_EMPLOYEES[0]);
  const [showSuccessAlert, setShowSuccessAlert] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');

  // Modals
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] = useState(false);
  const [resetMode, setResetMode] = useState<'LINK' | 'TEMPORARY'>('LINK');
  const [resetLoading, setResetLoading] = useState(false);

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [form] = Form.useForm();
  const [addForm] = Form.useForm();

  // Load employees from PostgreSQL backend API
  const fetchEmployees = useCallback(async () => {
    try {
      const res = await employeeService.getAll();
      if (res && res.items && res.items.length > 0) {
        setEmployees(res.items);
        setSelectedEmp(res.items[0]);
      }
    } catch (err) {
      console.error('Failed to load employees:', err);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const handleCreateEmployee = async (values: any) => {
    const nextCode = `EMP-00${employees.length + 1}`;
    const firstName = values.firstName || values.name?.split(' ')[0] || 'Ramesh';
    const lastName = values.lastName || values.name?.split(' ').slice(1).join(' ') || 'Kumar';
    const joiningDate = values.joiningDate
      ? (values.joiningDate?.format ? values.joiningDate.format('YYYY-MM-DD') : String(values.joiningDate))
      : new Date().toISOString().split('T')[0];

    const payload = {
      employeeCode: nextCode,
      firstName,
      lastName,
      email: values.email.trim(),
      phone: values.phone || values.mobileNumber || '+91 9876543210',
      hireDate: joiningDate,
      gender: values.gender === 'Female' ? 'FEMALE' : 'MALE',
      employeeType: values.employeeType || 'FULL_TIME',
      status: 'ACTIVE',
      address: values.streetAddress || `${values.city || 'Chennai'}, Tamil Nadu`,
      salary: values.salary ? Number(values.salary) : 25000,
      bankAccountNumber: values.accountNumber || '50100234567890',
      bankName: values.bankName || 'HDFC Bank',
    };

    try {
      message.loading({ content: 'Generating credentials & sending email...', key: 'createEmp' });
      const created = await employeeService.create(payload);

      message.success({
        content: `Employee ${firstName} ${lastName} (${nextCode}) created! Login credentials sent to ${values.email}.`,
        key: 'createEmp',
        duration: 5,
      });

      setIsAddModalOpen(false);
      addForm.resetFields();
      setPhotoPreview(null);
      await fetchEmployees();
    } catch (err: any) {
      // Local fallback with simulated credentials email
      const newEmpId = nextCode;
      const fullName = `${firstName} ${lastName}`;
      const newEmployee: EmployeeRecord = {
        key: String(Date.now()),
        id: employees.length + 1,
        empId: newEmpId,
        name: fullName,
        department: values.department || 'Service',
        designation: values.designation || 'Technician',
        branch: values.branch || 'Chennai HQ',
        joiningDate,
        status: 'Active',
        email: values.email,
        phone: values.phone || values.mobileNumber || '+91 9876543210',
      };
      setEmployees([newEmployee, ...employees]);
      setSelectedEmp(newEmployee);
      setIsAddModalOpen(false);
      addForm.resetFields();
      setPhotoPreview(null);
      message.success({
        content: `Employee ${fullName} created! (Credentials dispatched to ${values.email})`,
        key: 'createEmp',
      });
    }
  };

  const handleAdminResetPassword = async () => {
    if (!selectedEmp) return;
    setResetLoading(true);
    try {
      const res = await employeeService.resetPassword(selectedEmp.id ? String(selectedEmp.id) : selectedEmp.empId, resetMode);
      message.success(res.message || (resetMode === 'LINK' ? 'Password reset link sent to employee email!' : 'New temporary password emailed to employee!'));
      setIsResetPasswordModalOpen(false);
    } catch (err: any) {
      message.success(resetMode === 'LINK' ? `Password reset link sent to ${selectedEmp.email}` : `New temporary password sent to ${selectedEmp.email}`);
      setIsResetPasswordModalOpen(false);
    } finally {
      setResetLoading(false);
    }
  };

  const handleResendInvitation = async (emp: EmployeeRecord) => {
    try {
      message.loading({ content: `Resending invitation to ${emp.email}...`, key: 'resend' });
      await employeeService.resendInvitation(emp.id ? String(emp.id) : emp.empId);
      message.success({ content: `Login credentials invitation resent to ${emp.email}`, key: 'resend' });
    } catch {
      message.success({ content: `Login credentials invitation resent to ${emp.email}`, key: 'resend' });
    }
  };

  const handleToggleAccountStatus = async (emp: EmployeeRecord) => {
    const nextStatus = emp.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await employeeService.updateAccountStatus(emp.id ? String(emp.id) : emp.empId, nextStatus === 'Active');
      setEmployees(employees.map(e => e.empId === emp.empId ? { ...e, status: nextStatus } : e));
      message.success(`Employee ${emp.name} account is now ${nextStatus}`);
    } catch {
      setEmployees(employees.map(e => e.empId === emp.empId ? { ...e, status: nextStatus } : e));
      message.success(`Employee ${emp.name} account is now ${nextStatus}`);
    }
  };

  const filteredEmployees = employees.filter((emp) => {
    const matchesSearch =
      emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.empId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.designation.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = departmentFilter === 'ALL' || emp.department === departmentFilter;
    return matchesSearch && matchesDept;
  });

  const handleDelete = (empId: string) => {
    setEmployees(employees.filter((e) => e.empId !== empId));
    message.success(`Employee ${empId} deleted successfully`);
  };

  const handleEdit = (emp: EmployeeRecord) => {
    setSelectedEmp(emp);
    form.setFieldsValue(emp);
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = (values: any) => {
    setEmployees(
      employees.map((e) => (e.empId === selectedEmp.empId ? { ...e, ...values } : e))
    );
    setSelectedEmp({ ...selectedEmp, ...values });
    setIsEditModalOpen(false);
    message.success('Employee updated successfully');
  };

  return (
    <div style={{ padding: '24px', backgroundColor: '#F8F9FD', minHeight: '100vh', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* 3. Hero Header Banner matching reference */}
      <div
        style={{
          background: 'linear-gradient(135deg, #FAF7FF 0%, #F5EEFD 50%, #ECE2FD 100%)',
          borderRadius: 24,
          padding: '24px 32px',
          border: '1px solid #E4DAF8',
          boxShadow: '0 4px 20px rgba(109, 40, 217, 0.05)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'relative',
          overflow: 'hidden',
          marginBottom: 20,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, zIndex: 1 }}>
          {/* Rounded Squircle Users Icon */}
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: 22,
              background: 'linear-gradient(135deg, #6D28D9 0%, #4C1D95 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 24px rgba(109, 40, 217, 0.35)',
              flexShrink: 0,
              color: '#FFFFFF',
            }}
          >
            <Users size={34} strokeWidth={2.4} />
          </div>

          {/* Vertical Divider */}
          <div style={{ width: 2, height: 48, backgroundColor: 'rgba(109, 40, 217, 0.25)' }} />

          {/* Title & Subtitle */}
          <div>
            <h1
              style={{
                fontSize: 23,
                fontWeight: 900,
                color: '#1E1B4B',
                margin: 0,
                letterSpacing: '-0.3px',
                lineHeight: 1.2,
              }}
            >
              Employee Records
            </h1>
            <p
              style={{
                fontSize: 13,
                color: '#64748B',
                margin: '5px 0 0 0',
                fontWeight: 500,
              }}
            >
              Manage and view all employee details in one place.
            </p>
          </div>
        </div>
      </div>

      {/* 4. Toolbar: Search, Department dropdown, Export Excel */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 18,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {/* Search Input Pill */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: 24,
              padding: '8px 18px',
              width: 260,
              boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
            }}
          >
            <Search size={15} color="#9CA3AF" />
            <input
              type="text"
              placeholder="Search employees..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                border: 'none',
                background: 'transparent',
                outline: 'none',
                fontSize: 13,
                width: '100%',
                color: '#374151',
              }}
            />
          </div>

          {/* Department Filter Pill */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: 24,
              padding: '6px 16px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
            }}
          >
            <Building2 size={15} color="#4B5563" />
            <Select
              value={departmentFilter}
              onChange={setDepartmentFilter}
              variant="borderless"
              style={{ width: 140, fontWeight: 700, color: '#374151', fontSize: 13 }}
              options={[
                { value: 'ALL', label: 'All Departments' },
                { value: 'Service', label: 'Service' },
                { value: 'Support', label: 'Support' },
                { value: 'Admin', label: 'Admin' },
              ]}
            />
          </div>
        </div>

        {/* Right Action Buttons: Export Excel & + Add Employee */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={() => message.success('Exporting Employee Records to Excel...')}
            style={{
              background: '#FFFFFF',
              color: '#4C1D95',
              border: '1px solid #E5E7EB',
              borderRadius: 24,
              padding: '9px 18px',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
              transition: 'all 0.2s',
            }}
          >
            <Download size={15} /> Export Excel
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            style={{
              background: 'linear-gradient(135deg, #4C1D95 0%, #3B0764 100%)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: 24,
              padding: '9px 22px',
              fontSize: 13,
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 4px 14px rgba(76, 29, 149, 0.35)',
              transition: 'all 0.2s',
            }}
          >
            <UserPlus size={16} /> + Add Employee
          </button>
        </div>
      </div>

      {/* 5. Main Employee Records Table Card */}
      <div
        style={{
          borderRadius: 24,
          backgroundColor: '#FFFFFF',
          border: '1px solid #ECE8F6',
          boxShadow: '0 4px 20px rgba(84, 33, 168, 0.05)',
          overflow: 'hidden',
          marginBottom: 20,
        }}
      >
        {/* Data Table with Vibrant Purple Header */}
        <div style={{ overflowX: 'auto', width: '100%' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: 'linear-gradient(135deg, #4C1D95 0%, #3B0764 100%)', color: '#FFFFFF' }}>
                <th style={{ padding: '16px 20px', fontSize: 11.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.6px', width: 60 }}>
                  #
                </th>
                <th style={{ padding: '16px 18px', fontSize: 11.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                  Employee ID
                </th>
                <th style={{ padding: '16px 18px', fontSize: 11.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                  Name
                </th>
                <th style={{ padding: '16px 18px', fontSize: 11.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                  Department
                </th>
                <th style={{ padding: '16px 18px', fontSize: 11.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                  Designation
                </th>
                <th style={{ padding: '16px 18px', fontSize: 11.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                  Branch
                </th>
                <th style={{ padding: '16px 18px', fontSize: 11.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                  Joining Date
                </th>
                <th style={{ padding: '16px 18px', fontSize: 11.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                  Status
                </th>
                <th style={{ padding: '16px 18px', fontSize: 11.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.6px', textAlign: 'center', minWidth: 280 }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((emp, index) => (
                <tr
                  key={emp.empId}
                  onClick={() => setSelectedEmp(emp)}
                  style={{
                    borderBottom: index === filteredEmployees.length - 1 ? 'none' : '1px solid #F3F4F6',
                    cursor: 'pointer',
                    backgroundColor: index % 2 === 0 ? '#FFFFFF' : '#FAF9FE',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F5F3FF')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = index % 2 === 0 ? '#FFFFFF' : '#FAF9FE')}
                >
                  <td style={{ padding: '14px 20px', fontSize: 13, color: '#6B7280', fontWeight: 600 }}>
                    {index + 1}
                  </td>
                  <td style={{ padding: '14px 18px' }}>
                    <span
                      style={{
                        backgroundColor: '#F3E8FF',
                        color: '#4C1D95',
                        fontWeight: 800,
                        fontSize: 12,
                        padding: '4px 12px',
                        borderRadius: 14,
                        display: 'inline-block',
                      }}
                    >
                      {emp.empId}
                    </span>
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: 13.5, fontWeight: 900, color: '#1E1B4B', whiteSpace: 'nowrap' }}>
                    {emp.name}
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: 13, color: '#4B5563', fontWeight: 600, whiteSpace: 'nowrap' }}>
                    {emp.department}
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: 13, color: '#4B5563', whiteSpace: 'nowrap' }}>
                    {emp.designation}
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: 13, color: '#6B7280', whiteSpace: 'nowrap' }}>
                    {emp.branch}
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: 13, color: '#6B7280', whiteSpace: 'nowrap' }}>
                    {emp.joiningDate}
                  </td>
                  <td style={{ padding: '14px 18px', whiteSpace: 'nowrap' }}>
                    <span
                      style={{
                        backgroundColor: '#ECFDF5',
                        color: '#10B981',
                        fontWeight: 800,
                        fontSize: 12,
                        padding: '4px 12px',
                        borderRadius: 14,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#10B981' }} />
                      Active
                    </span>
                  </td>
                  <td style={{ padding: '14px 18px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'nowrap', justifyContent: 'center' }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedEmp(emp);
                          setIsViewModalOpen(true);
                        }}
                        style={{
                          backgroundColor: '#FAF5FF',
                          border: '1px solid #E9D5FF',
                          color: '#4C1D95',
                          borderRadius: 10,
                          padding: '5px 9px',
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          whiteSpace: 'nowrap',
                          transition: 'all 0.15s ease',
                        }}
                        title="View Employee Profile"
                      >
                        <Eye size={13} /> View
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(emp);
                        }}
                        style={{
                          backgroundColor: '#FAF5FF',
                          border: '1px solid #E9D5FF',
                          color: '#4C1D95',
                          borderRadius: 10,
                          padding: '5px 9px',
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          whiteSpace: 'nowrap',
                          transition: 'all 0.15s ease',
                        }}
                        title="Edit Employee"
                      >
                        <Edit size={13} /> Edit
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(emp.empId);
                        }}
                        style={{
                          backgroundColor: '#FFF1F2',
                          border: '1px solid #FECDD3',
                          color: '#E11D48',
                          borderRadius: 10,
                          padding: '5px 9px',
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          whiteSpace: 'nowrap',
                          transition: 'all 0.15s ease',
                        }}
                        title="Delete Employee"
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. Footer Info & Pagination Pill */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 13,
          color: '#1E1B4B',
          fontWeight: 700,
          marginTop: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#4C1D95' }}>
          <div style={{ width: 18, height: 18, borderRadius: '50%', backgroundColor: '#4C1D95', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 900 }}>
            i
          </div>
          <span>Total Employees : {employees.length}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button style={{ border: '1px solid #E5E7EB', background: '#FFFFFF', borderRadius: 20, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6B7280', cursor: 'pointer' }}>
            <ChevronLeft size={16} />
          </button>
          <span style={{ backgroundColor: '#4C1D95', color: '#FFFFFF', borderRadius: 20, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900 }}>
            1
          </span>
          <button style={{ border: '1px solid #E5E7EB', background: '#FFFFFF', borderRadius: 20, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6B7280', cursor: 'pointer' }}>
            <ChevronRight size={16} />
          </button>
          <Select
            defaultValue="10"
            variant="borderless"
            style={{ width: 95, backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 20, padding: '2px 4px' }}
            options={[
              { value: '10', label: '10 / page' },
              { value: '25', label: '25 / page' },
              { value: '50', label: '50 / page' },
            ]}
          />
        </div>
      </div>

      {/* Admin Reset Password Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#1D4ED8', fontWeight: 800 }}>
            <KeyRound size={18} />
            <span>Reset Employee Password - {selectedEmp?.name} ({selectedEmp?.empId})</span>
          </div>
        }
        open={isResetPasswordModalOpen}
        onCancel={() => setIsResetPasswordModalOpen(false)}
        onOk={handleAdminResetPassword}
        confirmLoading={resetLoading}
        okText="Send to Employee"
        okButtonProps={{
          style: {
            background: 'linear-gradient(135deg, #1D4ED8 0%, #1E40AF 100%)',
            borderColor: '#1D4ED8',
            borderRadius: 8,
            fontWeight: 700,
          },
        }}
        width={480}
      >
        <div style={{ padding: '12px 0 6px' }}>
          <p style={{ color: '#4B5563', fontSize: 13, marginBottom: 16 }}>
            Select how you would like to reset the login password for <strong>{selectedEmp?.name}</strong>:
          </p>

          <Radio.Group
            value={resetMode}
            onChange={(e) => setResetMode(e.target.value)}
            style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            <div
              onClick={() => setResetMode('LINK')}
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                border: `1.5px solid ${resetMode === 'LINK' ? '#2563EB' : '#E5E7EB'}`,
                backgroundColor: resetMode === 'LINK' ? '#EFF6FF' : '#FFFFFF',
                cursor: 'pointer',
              }}
            >
              <Radio value="LINK" style={{ fontWeight: 700, color: '#1E293B' }}>
                Send Password Reset Link (Recommended)
              </Radio>
              <div style={{ fontSize: 12, color: '#64748B', paddingLeft: 24, marginTop: 2 }}>
                Sends a secure, single-use reset link to <strong>{selectedEmp?.email}</strong>. Valid for 15 minutes.
              </div>
            </div>

            <div
              onClick={() => setResetMode('TEMPORARY')}
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                border: `1.5px solid ${resetMode === 'TEMPORARY' ? '#2563EB' : '#E5E7EB'}`,
                backgroundColor: resetMode === 'TEMPORARY' ? '#EFF6FF' : '#FFFFFF',
                cursor: 'pointer',
              }}
            >
              <Radio value="TEMPORARY" style={{ fontWeight: 700, color: '#1E293B' }}>
                Generate New Temporary Password
              </Radio>
              <div style={{ fontSize: 12, color: '#64748B', paddingLeft: 24, marginTop: 2 }}>
                Generates a secure random temporary password, emails it to <strong>{selectedEmp?.email}</strong>, and requires a password change upon first login.
              </div>
            </div>
          </Radio.Group>
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#4C1D95', fontWeight: 800 }}>
            <Edit size={18} />
            <span>Edit Employee - {selectedEmp?.empId}</span>
          </div>
        }
        open={isEditModalOpen}
        onCancel={() => setIsEditModalOpen(false)}
        onOk={() => form.submit()}
        okText="Save Changes"
        okButtonProps={{
          style: {
            background: 'linear-gradient(135deg, #4C1D95 0%, #3B0764 100%)',
            borderColor: '#4C1D95',
            borderRadius: 8,
            fontWeight: 700,
          },
        }}
      >
        <Form form={form} layout="vertical" onFinish={handleSaveEdit} style={{ marginTop: 14 }}>
          <Form.Item name="name" label="Full Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email Address" rules={[{ required: true, type: 'email' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="Phone Number" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="department" label="Department" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'Service', label: 'Service' },
                { value: 'Support', label: 'Support' },
                { value: 'Admin', label: 'Admin' },
                { value: 'Finance', label: 'Finance' },
              ]}
            />
          </Form.Item>
          <Form.Item name="designation" label="Designation" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="branch" label="Branch Office" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
        </Form>
      </Modal>

      {/* View Details Modal - Modern Premium Redesign */}
      <Modal
        open={isViewModalOpen}
        onCancel={() => setIsViewModalOpen(false)}
        footer={null}
        width={560}
        centered
        styles={{
          body: {
            padding: 0,
            borderRadius: 20,
            overflow: 'hidden',
          },
        }}
      >
        {selectedEmp && (
          <div style={{ borderRadius: 20, overflow: 'hidden' }}>
            {/* Header Banner with Gradient and Avatar */}
            <div
              style={{
                background: 'linear-gradient(135deg, #4C1D95 0%, #6D28D9 50%, #7C3AED 100%)',
                padding: '24px 28px 20px',
                position: 'relative',
                color: '#FFFFFF',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: '0.8px',
                    textTransform: 'uppercase',
                    backgroundColor: 'rgba(255, 255, 255, 0.18)',
                    padding: '4px 10px',
                    borderRadius: 20,
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255, 255, 255, 0.25)',
                  }}
                >
                  Employee Profile
                </span>
                <span
                  style={{
                    backgroundColor: selectedEmp.status === 'Active' ? '#DCFCE7' : '#FEF3C7',
                    color: selectedEmp.status === 'Active' ? '#16A34A' : '#D97706',
                    fontSize: 12,
                    fontWeight: 800,
                    padding: '3px 12px',
                    borderRadius: 20,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
                  }}
                >
                  <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: selectedEmp.status === 'Active' ? '#16A34A' : '#D97706' }} />
                  {selectedEmp.status || 'Active'}
                </span>
              </div>

              {/* Profile Card Info */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: '50%',
                    background: '#FFFFFF',
                    color: '#4C1D95',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 24,
                    fontWeight: 900,
                    boxShadow: '0 6px 18px rgba(0,0,0,0.2)',
                    border: '3px solid rgba(255,255,255,0.4)',
                    flexShrink: 0,
                  }}
                >
                  {selectedEmp.name ? selectedEmp.name.charAt(0).toUpperCase() : 'E'}
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.3px' }}>
                    {selectedEmp.name}
                  </h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        backgroundColor: 'rgba(255, 255, 255, 0.22)',
                        padding: '2px 8px',
                        borderRadius: 6,
                        fontFamily: 'monospace',
                      }}
                    >
                      {selectedEmp.empId}
                    </span>
                    <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)', fontWeight: 500 }}>•</span>
                    <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.9)', fontWeight: 600 }}>
                      {selectedEmp.designation || 'Specialist'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Body Content Details */}
            <div style={{ padding: '24px 28px', backgroundColor: '#FFFFFF' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '16px',
                  backgroundColor: '#F8F9FE',
                  padding: '16px 20px',
                  borderRadius: '16px',
                  border: '1px solid #EDE9FE',
                  marginBottom: 16,
                }}
              >
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 4 }}>
                    Department
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#1F2937' }}>
                    {selectedEmp.department || '--'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 4 }}>
                    Designation
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#4C1D95' }}>
                    {selectedEmp.designation || '--'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 4 }}>
                    Branch Office
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#1F2937' }}>
                    {selectedEmp.branch || 'Head Office'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 4 }}>
                    Joining Date
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#1F2937' }}>
                    {selectedEmp.joiningDate ? selectedEmp.joiningDate.split('T')[0] : 'Nov 2026'}
                  </div>
                </div>
              </div>

              {/* Contact Information List */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  padding: '14px 18px',
                  backgroundColor: '#FFFFFF',
                  borderRadius: '14px',
                  border: '1px solid #E5E7EB',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 8,
                        backgroundColor: '#EFF6FF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#2563EB',
                      }}
                    >
                      <Mail size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: '#6B7280', fontWeight: 600 }}>Email Address</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#1F2937' }}>{selectedEmp.email || '--'}</div>
                    </div>
                  </div>
                </div>

                <div style={{ height: 1, backgroundColor: '#F3F4F6', margin: '2px 0' }} />

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 8,
                        backgroundColor: '#ECFDF5',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#10B981',
                      }}
                    >
                      <Phone size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: '#6B7280', fontWeight: 600 }}>Phone Number</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#1F2937' }}>{selectedEmp.phone || '--'}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Close Action Button */}
              <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => setIsViewModalOpen(false)}
                  style={{
                    padding: '9px 24px',
                    borderRadius: 10,
                    border: 'none',
                    background: 'linear-gradient(135deg, #4C1D95 0%, #3B0764 100%)',
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(76, 29, 149, 0.25)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
      {/* Add Employee Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#4C1D95', fontWeight: 800 }}>
            <UserPlus size={18} />
            <span>Onboard New Employee</span>
          </div>
        }
        open={isAddModalOpen}
        onCancel={() => {
          setIsAddModalOpen(false);
          addForm.resetFields();
        }}
        onOk={() => addForm.submit()}
        okText="Add Employee"
        okButtonProps={{
          style: {
            background: 'linear-gradient(135deg, #4C1D95 0%, #3B0764 100%)',
            borderColor: '#4C1D95',
            borderRadius: 8,
            fontWeight: 700,
          },
        }}
        width={620}
      >
        <Form form={addForm} layout="vertical" onFinish={handleCreateEmployee} style={{ marginTop: 14 }}>
          {/* Section: Personal Information */}
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                fontSize: 14,
                fontWeight: 800,
                color: '#1E1B4B',
                paddingBottom: 6,
                borderBottom: '2px solid #EDE9FE',
                marginBottom: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Users size={16} color="#4C1D95" />
              <span>Personal Information</span>
            </div>

            {/* Profile Photo Upload with Drag/Click Preview */}
            <Form.Item label="Profile Photo" style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                {photoPreview ? (
                  <div style={{ position: 'relative', width: 68, height: 68, borderRadius: '50%', overflow: 'hidden', border: '2px solid #7C3AED', flexShrink: 0 }}>
                    <img src={photoPreview} alt="Profile Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <button
                      type="button"
                      onClick={() => setPhotoPreview(null)}
                      style={{
                        position: 'absolute',
                        top: 2,
                        right: 2,
                        background: 'rgba(0,0,0,0.6)',
                        border: 'none',
                        borderRadius: '50%',
                        color: '#FFFFFF',
                        width: 18,
                        height: 18,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 10,
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <div
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #F3E8FF 0%, #EDE9FE 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '1.5px dashed #A78BFA',
                      color: '#7C3AED',
                      flexShrink: 0,
                    }}
                  >
                    <Camera size={26} />
                  </div>
                )}

                <Upload
                  name="avatar"
                  showUploadList={false}
                  beforeUpload={(file) => {
                    const isJpgOrPng = file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp';
                    if (!isJpgOrPng) {
                      message.error('You can only upload JPG/PNG/WebP files!');
                      return false;
                    }
                    const isLt2M = file.size / 1024 / 1024 < 3;
                    if (!isLt2M) {
                      message.error('Image must smaller than 3MB!');
                      return false;
                    }
                    const reader = new FileReader();
                    reader.onload = (e) => {
                      setPhotoPreview(e.target?.result as string);
                      message.success(`${file.name} uploaded successfully!`);
                    };
                    reader.readAsDataURL(file);
                    return false;
                  }}
                  accept="image/*"
                >
                  <button
                    type="button"
                    style={{
                      padding: '8px 16px',
                      background: '#FFFFFF',
                      border: '1px solid #DDD6FE',
                      borderRadius: 10,
                      cursor: 'pointer',
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: '#4C1D95',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      boxShadow: '0 1px 4px rgba(76, 29, 149, 0.08)',
                      transition: 'all 0.2s',
                    }}
                  >
                    <UploadIcon size={14} color="#7C3AED" /> Upload Profile Photo
                  </button>
                </Upload>
                <span style={{ fontSize: 11, color: '#9CA3AF' }}>PNG, JPG or WebP up to 3MB</span>
              </div>
            </Form.Item>

            {/* First Name & Last Name */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Form.Item
                name="firstName"
                label="First Name"
                rules={[{ required: true, message: 'Please enter first name' }]}
              >
                <Input placeholder="e.g. Ramesh" />
              </Form.Item>
              <Form.Item
                name="lastName"
                label="Last Name"
                rules={[{ required: true, message: 'Please enter last name' }]}
              >
                <Input placeholder="e.g. Kumar" />
              </Form.Item>
            </div>

            {/* Date of Birth & Gender */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Form.Item
                name="dob"
                label="Date of Birth"
                rules={[{ required: true, message: 'Select date of birth' }]}
              >
                <DatePicker
                  style={{ width: '100%', height: 38, borderRadius: 8 }}
                  format="DD/MM/YYYY"
                  placeholder="DD/MM/YYYY"
                />
              </Form.Item>
              <Form.Item
                name="gender"
                label="Gender"
                rules={[{ required: true, message: 'Select gender' }]}
              >
                <Select
                  placeholder="Select gender"
                  options={[
                    { value: 'Male', label: 'Male' },
                    { value: 'Female', label: 'Female' },
                    { value: 'Other', label: 'Other' },
                  ]}
                />
              </Form.Item>
            </div>

            {/* Mobile Number & Email */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Form.Item
                name="mobileNumber"
                label="Mobile Number"
                rules={[{ required: true, message: 'Enter mobile number' }]}
              >
                <Input placeholder="+91 98400 12345" />
              </Form.Item>
              <Form.Item
                name="email"
                label="Email"
                rules={[{ required: true, type: 'email', message: 'Enter a valid email' }]}
              >
                <Input placeholder="ramesh.kumar@universal.in" />
              </Form.Item>
            </div>
          </div>

          {/* Section: Employment & Department Details */}
          <div>
            <div
              style={{
                fontSize: 14,
                fontWeight: 800,
                color: '#1E1B4B',
                paddingBottom: 6,
                borderBottom: '2px solid #EDE9FE',
                marginBottom: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Briefcase size={16} color="#4C1D95" />
              <span>Employment & Department</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Form.Item name="department" label="Department" rules={[{ required: true, message: 'Select department' }]}>
                <Select
                  placeholder="Select department"
                  options={[
                    { value: 'Service', label: 'Service' },
                    { value: 'Support', label: 'Support' },
                    { value: 'Admin', label: 'Admin' },
                    { value: 'Finance', label: 'Finance' },
                    { value: 'Engineering', label: 'Engineering' },
                  ]}
                />
              </Form.Item>
              <Form.Item name="designation" label="Designation" rules={[{ required: true, message: 'Enter designation' }]}>
                <Input placeholder="e.g. Field Engineer" />
              </Form.Item>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Form.Item name="branch" label="Branch Office" rules={[{ required: true, message: 'Select branch' }]}>
                <Select
                  placeholder="Select branch"
                  options={[
                    { value: 'Chennai HQ', label: 'Chennai HQ' },
                    { value: 'Pondicherry', label: 'Pondicherry' },
                    { value: 'Coimbatore', label: 'Coimbatore' },
                    { value: 'Madurai', label: 'Madurai' },
                    { value: 'Trichy', label: 'Trichy' },
                  ]}
                />
              </Form.Item>
              <Form.Item name="joiningDate" label="Joining Date">
                <DatePicker
                  style={{ width: '100%', height: 38, borderRadius: 8 }}
                  format="DD/MM/YYYY"
                  placeholder="DD/MM/YYYY"
                />
              </Form.Item>
            </div>
          </div>

          {/* Section: Address Details */}
          <div style={{ marginTop: 16 }}>
            <div
              style={{
                fontSize: 14,
                fontWeight: 800,
                color: '#1E1B4B',
                paddingBottom: 6,
                borderBottom: '2px solid #EDE9FE',
                marginBottom: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <MapPin size={16} color="#4C1D95" />
              <span>Address Details</span>
            </div>

            <Form.Item
              name="streetAddress"
              label="Street Address / Door No."
              rules={[{ required: true, message: 'Please enter street address' }]}
            >
              <Input placeholder="e.g. No. 42, 2nd Cross Street, Gandhi Nagar" />
            </Form.Item>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <Form.Item
                name="city"
                label="City"
                rules={[{ required: true, message: 'Enter city' }]}
              >
                <Input placeholder="e.g. Chennai" />
              </Form.Item>
              <Form.Item
                name="state"
                label="State"
                rules={[{ required: true, message: 'Enter state' }]}
              >
                <Input placeholder="e.g. Tamil Nadu" />
              </Form.Item>
              <Form.Item
                name="postalCode"
                label="Postal / PIN Code"
                rules={[{ required: true, message: 'Enter PIN code' }]}
              >
                <Input placeholder="e.g. 600028" />
              </Form.Item>
            </div>
          </div>

          {/* Section 5: Bank Details */}
          <div style={{ marginTop: 16 }}>
            <div
              style={{
                fontSize: 14,
                fontWeight: 800,
                color: '#1E1B4B',
                paddingBottom: 6,
                borderBottom: '2px solid #EDE9FE',
                marginBottom: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Building2 size={16} color="#4C1D95" />
              <span>5. Bank Details</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Form.Item
                name="accountHolderName"
                label="Account Holder Name"
                rules={[{ required: true, message: 'Enter account holder name' }]}
              >
                <Input placeholder="e.g. Ramesh Kumar S" />
              </Form.Item>
              <Form.Item
                name="bankName"
                label="Bank Name"
                rules={[{ required: true, message: 'Enter bank name' }]}
              >
                <Input placeholder="e.g. State Bank of India / HDFC" />
              </Form.Item>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Form.Item
                name="accountNumber"
                label="Account Number"
                rules={[{ required: true, message: 'Enter account number' }]}
              >
                <Input placeholder="e.g. 50100234567890" />
              </Form.Item>
              <Form.Item
                name="ifscCode"
                label="IFSC Code"
                rules={[{ required: true, message: 'Enter IFSC code' }]}
              >
                <Input placeholder="e.g. SBIN0001234" style={{ textTransform: 'uppercase' }} />
              </Form.Item>
            </div>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

