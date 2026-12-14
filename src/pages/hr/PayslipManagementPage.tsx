import React, { useState, useEffect } from 'react';
import { Row, Col, Select, message, Pagination, Modal } from 'antd';
import {
  Wallet,
  Calendar,
  DollarSign,
  CheckCircle2,
  Search,
  Filter,
  Eye,
  Download,
  Printer,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { employeeService } from '../../services/employeeService';

interface PayslipItem {
  id: number;
  empId: string;
  employeeName: string;
  department: string;
  designation: string;
  branch: string;
  month: string;
  grossSalary: number;
  netSalary: number;
  status: 'Paid' | 'Pending';
  basicSalary: number;
  hra: number;
  specialAllowance: number;
  otherAllowance: number;
  pf: number;
  esi: number;
  professionalTax: number;
  loanDeduction: number;
  paymentDate: string;
}

const DEFAULT_PAYSLIPS: PayslipItem[] = [
  {
    id: 1,
    empId: 'EMP001',
    employeeName: 'Janani',
    department: 'Service',
    designation: 'Service Executive',
    branch: 'Chennai',
    month: 'Nov 2026',
    grossSalary: 45000,
    netSalary: 40500,
    status: 'Paid',
    basicSalary: 30000,
    hra: 7500,
    specialAllowance: 5000,
    otherAllowance: 2500,
    pf: 1800,
    esi: 450,
    professionalTax: 200,
    loanDeduction: 1050,
    paymentDate: '30-Nov-2026',
  },
  {
    id: 2,
    empId: 'EMP002',
    employeeName: 'Dinesh V',
    department: 'Support',
    designation: 'Senior Technician',
    branch: 'Chennai',
    month: 'Nov 2026',
    grossSalary: 42000,
    netSalary: 37800,
    status: 'Paid',
    basicSalary: 28000,
    hra: 7000,
    specialAllowance: 4500,
    otherAllowance: 2500,
    pf: 1800,
    esi: 420,
    professionalTax: 200,
    loanDeduction: 1780,
    paymentDate: '30-Nov-2026',
  },
  {
    id: 3,
    empId: 'EMP003',
    employeeName: 'Suresh R',
    department: 'Field Engineer',
    designation: 'Field Engineer',
    branch: 'Pondicherry',
    month: 'Nov 2026',
    grossSalary: 48000,
    netSalary: 43200,
    status: 'Paid',
    basicSalary: 32000,
    hra: 8000,
    specialAllowance: 5500,
    otherAllowance: 2500,
    pf: 1800,
    esi: 480,
    professionalTax: 200,
    loanDeduction: 2320,
    paymentDate: '30-Nov-2026',
  },
  {
    id: 4,
    empId: 'EMP004',
    employeeName: 'Kumar S',
    department: 'Technical',
    designation: 'Technician',
    branch: 'Chennai',
    month: 'Nov 2026',
    grossSalary: 50000,
    netSalary: 45000,
    status: 'Pending',
    basicSalary: 34000,
    hra: 8500,
    specialAllowance: 5000,
    otherAllowance: 2500,
    pf: 1800,
    esi: 500,
    professionalTax: 200,
    loanDeduction: 2500,
    paymentDate: 'Pending',
  },
  {
    id: 5,
    empId: 'EMP005',
    employeeName: 'Priya M',
    department: 'Service',
    designation: 'Service Specialist',
    branch: 'Chennai',
    month: 'Nov 2026',
    grossSalary: 42000,
    netSalary: 37800,
    status: 'Paid',
    basicSalary: 28000,
    hra: 7000,
    specialAllowance: 4500,
    otherAllowance: 2500,
    pf: 1800,
    esi: 420,
    professionalTax: 200,
    loanDeduction: 1780,
    paymentDate: '30-Nov-2026',
  },
];

export const PayslipManagementPage: React.FC = () => {
  const [payslips, setPayslips] = useState<PayslipItem[]>(DEFAULT_PAYSLIPS);
  const [selectedPayslip, setSelectedPayslip] = useState<PayslipItem>(DEFAULT_PAYSLIPS[0]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Load real employees from PostgreSQL and merge with payslips list
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const res = await employeeService.getAll();
        if (res && res.items && res.items.length > 0) {
          const livePayslips: PayslipItem[] = res.items.map((emp: any, idx: number) => {
            const basic = emp.salary ? Number(emp.salary.replace(/[^0-9]/g, '')) || 30000 : 30000;
            const gross = Math.round(basic * 1.5);
            const pf = 1800;
            const esi = Math.round(gross * 0.0075);
            const pt = 200;
            const loan = 1000;
            const net = gross - (pf + esi + pt + loan);
            return {
              id: idx + 1,
              empId: emp.empId || `EMP00${idx + 1}`,
              employeeName: emp.name,
              department: emp.department || 'Service',
              designation: emp.designation || 'Technician',
              branch: emp.branch || 'Chennai',
              month: 'Nov 2026',
              grossSalary: gross,
              netSalary: net,
              status: idx % 4 === 3 ? 'Pending' : 'Paid',
              basicSalary: basic,
              hra: Math.round(basic * 0.25),
              specialAllowance: Math.round(basic * 0.15),
              otherAllowance: Math.round(basic * 0.1),
              pf,
              esi,
              professionalTax: pt,
              loanDeduction: loan,
              paymentDate: idx % 4 === 3 ? 'Pending' : '30-Nov-2026',
            };
          });
          setPayslips(livePayslips);
          setSelectedPayslip(livePayslips[0]);
        }
      } catch (err) {
        console.error('Failed to load employee records for payslips:', err);
      }
    };

    fetchEmployees();
  }, []);

  const filtered = payslips.filter((p) => {
    const matchSearch =
      p.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.empId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.department.toLowerCase().includes(searchTerm.toLowerCase());
    const matchDept = departmentFilter === 'ALL' || p.department.toLowerCase() === departmentFilter.toLowerCase();
    return matchSearch && matchDept;
  });

  const totalEmployees = 48;
  const totalPayroll = '₹3,82,500';
  const avgSalary = '₹47,813';
  const payslipsGenerated = 48;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    message.success(`Downloading PDF Payslip for ${selectedPayslip.employeeName} (${selectedPayslip.month})`);
  };

  const handleGeneratePayslips = () => {
    message.success('Generated all monthly payslips for active workforce successfully!');
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
        minHeight: '100%',
        paddingBottom: 30,
      }}
    >
      {/* 1. Header Bar with Title, Filters, and Generate Button */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          backgroundColor: '#FFFFFF',
          padding: '16px 24px',
          borderRadius: 20,
          border: '1px solid #ECE8F6',
          boxShadow: '0 2px 12px rgba(76, 29, 149, 0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: 14,
              background: 'linear-gradient(135deg, #7C3AED 0%, #4C1D95 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(76, 29, 149, 0.25)',
              color: '#FFFFFF',
            }}
          >
            <Wallet size={22} />
          </div>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 900, color: '#1E1B4B', margin: 0 }}>
              Payslip Management
            </h1>
            <p style={{ fontSize: 12, color: '#6B7280', margin: '2px 0 0' }}>
              View and download employee payslips
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              backgroundColor: '#F9FAFB',
              border: '1px solid #E5E7EB',
              borderRadius: 12,
              padding: '6px 14px',
              fontSize: 13,
              fontWeight: 600,
              color: '#4B5563',
              gap: 8,
            }}
          >
            <Calendar size={15} color="#6B7280" />
            <span>Select Date Range</span>
          </div>

          <Select
            value={departmentFilter}
            onChange={setDepartmentFilter}
            style={{ width: 160 }}
            options={[
              { value: 'ALL', label: 'All Departments' },
              { value: 'Service', label: 'Service' },
              { value: 'Support', label: 'Support' },
              { value: 'Field Engineer', label: 'Field Engineer' },
              { value: 'Technical', label: 'Technical' },
            ]}
          />

          <button
            onClick={handleGeneratePayslips}
            style={{
              background: 'linear-gradient(135deg, #5B21B6 0%, #4C1D95 100%)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: 12,
              padding: '9px 20px',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 4px 14px rgba(76, 29, 149, 0.3)',
              transition: 'all 0.2s ease',
            }}
          >
            <span>Generate Payslips</span>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* 2. Top Summary KPI Cards (4 Cards matching the exact screenshot design) */}
      <Row gutter={[16, 16]}>
        {/* KPI 1: Total Employees (Soft Purple Tint) */}
        <Col xs={24} sm={12} lg={6}>
          <div
            style={{
              backgroundColor: '#F7F4FD',
              border: '1px solid #E9D5FF',
              borderRadius: 20,
              padding: '20px 22px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 2px 10px rgba(124, 58, 237, 0.04)',
            }}
          >
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#4B5563', marginBottom: 6 }}>
                Total Employees
              </div>
              <div style={{ fontSize: 26, fontWeight: 900, color: '#1E1B4B' }}>
                {totalEmployees}
              </div>
            </div>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: '#EDE9FE',
                color: '#6D28D9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Wallet size={22} />
            </div>
          </div>
        </Col>

        {/* KPI 2: This Month Payroll (Soft Mint Green Tint) */}
        <Col xs={24} sm={12} lg={6}>
          <div
            style={{
              backgroundColor: '#EDFCF2',
              border: '1px solid #BBF7D0',
              borderRadius: 20,
              padding: '20px 22px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 2px 10px rgba(16, 185, 129, 0.04)',
            }}
          >
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#4B5563', marginBottom: 6 }}>
                This Month Payroll
              </div>
              <div style={{ fontSize: 26, fontWeight: 900, color: '#1E1B4B' }}>
                {totalPayroll}
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#10B981', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                <TrendingUp size={13} /> +8.5%
              </div>
            </div>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: '#DCFCE7',
                color: '#10B981',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Calendar size={22} />
            </div>
          </div>
        </Col>

        {/* KPI 3: Avg Salary (Soft Gold/Warm Amber Tint) */}
        <Col xs={24} sm={12} lg={6}>
          <div
            style={{
              backgroundColor: '#FEF9EE',
              border: '1px solid #FDE68A',
              borderRadius: 20,
              padding: '20px 22px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 2px 10px rgba(245, 158, 11, 0.04)',
            }}
          >
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#4B5563', marginBottom: 6 }}>
                Avg Salary
              </div>
              <div style={{ fontSize: 26, fontWeight: 900, color: '#1E1B4B' }}>
                {avgSalary}
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#D97706', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                <TrendingUp size={13} /> +5.2%
              </div>
            </div>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: '#FEF3C7',
                color: '#D97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <DollarSign size={22} />
            </div>
          </div>
        </Col>

        {/* KPI 4: Payslips Generated (Soft Sky Blue Tint) */}
        <Col xs={24} sm={12} lg={6}>
          <div
            style={{
              backgroundColor: '#F0F9FF',
              border: '1px solid #BAE6FD',
              borderRadius: 20,
              padding: '20px 22px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 2px 10px rgba(14, 165, 233, 0.04)',
            }}
          >
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#4B5563', marginBottom: 6 }}>
                Payslips Generated
              </div>
              <div style={{ fontSize: 26, fontWeight: 900, color: '#1E1B4B' }}>
                {payslipsGenerated}
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#0284C7', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                <TrendingUp size={13} /> 100%
              </div>
            </div>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: '#E0F2FE',
                color: '#0284C7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CheckCircle2 size={22} />
            </div>
          </div>
        </Col>
      </Row>

      {/* 3. Main Full-Width Payslip List Table */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 20,
          border: '1px solid #ECE8F6',
          boxShadow: '0 4px 20px rgba(84, 33, 168, 0.04)',
          overflow: 'hidden',
        }}
      >
        {/* Top Toolbar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid #F3F4F6',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 800, color: '#1E1B4B' }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                backgroundColor: '#EDE9FE',
                color: '#6D28D9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Wallet size={16} />
            </div>
            <span>Payslip List</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* Search Input */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                backgroundColor: '#F9FAFB',
                border: '1px solid #E5E7EB',
                borderRadius: 12,
                padding: '6px 12px',
                width: 220,
              }}
            >
              <Search size={14} color="#9CA3AF" />
              <input
                type="text"
                placeholder="Search employee..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                  fontSize: 12,
                  width: '100%',
                  color: '#374151',
                }}
              />
            </div>

            {/* Filter Button */}
            <button
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E7EB',
                borderRadius: 12,
                padding: '6px 14px',
                fontSize: 12,
                fontWeight: 700,
                color: '#4B5563',
                cursor: 'pointer',
              }}
            >
              <Filter size={13} /> Filter
            </button>
          </div>
        </div>

        {/* Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: '#4C1D95', color: '#FFFFFF' }}>
                <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, width: 44 }}>#</th>
                <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800 }}>Employee Name</th>
                <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800 }}>Department</th>
                <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800 }}>Month</th>
                <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800 }}>Gross Salary</th>
                <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800 }}>Total Salary</th>
                <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800 }}>Status</th>
                <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item, index) => {
                const isSelected = selectedPayslip.id === item.id;
                return (
                  <tr
                    key={item.id}
                    onClick={() => {
                      setSelectedPayslip(item);
                      setIsModalOpen(true);
                    }}
                    style={{
                      borderBottom: '1px solid #F3F4F6',
                      backgroundColor: isSelected ? '#FAF5FF' : index % 2 === 0 ? '#FFFFFF' : '#FAFAFD',
                      cursor: 'pointer',
                      transition: 'background-color 0.15s',
                    }}
                  >
                    <td style={{ padding: '14px 18px', fontSize: 12, color: '#6B7280', fontWeight: 600 }}>
                      {index + 1}
                    </td>
                    <td style={{ padding: '14px 18px', fontSize: 13, fontWeight: 800, color: '#1E1B4B' }}>
                      {item.employeeName}
                    </td>
                    <td style={{ padding: '14px 18px', fontSize: 12, color: '#4B5563', fontWeight: 600 }}>
                      {item.department}
                    </td>
                    <td style={{ padding: '14px 18px', fontSize: 12, color: '#6B7280' }}>
                      {item.month}
                    </td>
                    <td style={{ padding: '14px 18px', fontSize: 12.5, fontWeight: 700, color: '#1F2937' }}>
                      ₹{item.grossSalary.toLocaleString()}
                    </td>
                    <td style={{ padding: '14px 18px', fontSize: 12.5, fontWeight: 800, color: '#4C1D95' }}>
                      ₹{item.netSalary.toLocaleString()}
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 11.5,
                          fontWeight: 700,
                          color: item.status === 'Paid' ? '#10B981' : '#F59E0B',
                        }}
                      >
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            backgroundColor: item.status === 'Paid' ? '#10B981' : '#F59E0B',
                          }}
                        />
                        {item.status}
                      </span>
                    </td>
                    <td style={{ padding: '14px 18px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPayslip(item);
                            setIsModalOpen(true);
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            backgroundColor: '#EDE9FE',
                            border: 'none',
                            borderRadius: 14,
                            padding: '5px 12px',
                            color: '#4C1D95',
                            fontSize: 11.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          <Eye size={12} /> View
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            message.success(`Downloading payslip for ${item.employeeName}`);
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: 28,
                            height: 28,
                            borderRadius: '50%',
                            backgroundColor: '#F3F4F6',
                            border: 'none',
                            color: '#4B5563',
                            cursor: 'pointer',
                          }}
                        >
                          <Download size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            borderTop: '1px solid #F3F4F6',
          }}
        >
          <div style={{ fontSize: 12, color: '#6B7280' }}>
            Showing 1-{filtered.length} of {totalEmployees} employees
          </div>
          <Pagination
            current={currentPage}
            pageSize={pageSize}
            total={filtered.length}
            onChange={(page) => setCurrentPage(page)}
            size="small"
          />
        </div>
      </div>

      {/* Pop-up Modal for Payslip Preview (Opens on 'View' click) */}
      <Modal
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        width={580}
        styles={{ body: { padding: 0 } }}
      >
        <div style={{ padding: '24px 28px', backgroundColor: '#FFFFFF', borderRadius: 16 }}>
          {/* Header inside modal */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  backgroundColor: '#6D28D9',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 900,
                  fontSize: 18,
                }}
              >
                PQ
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: '#1E1B4B' }}>
                  Service ERP
                </h3>
                <p style={{ margin: 0, fontSize: 10.5, color: '#6B7280' }}>
                  Field Service, Maintenance
                </p>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#4C1D95', textTransform: 'uppercase' }}>
                Monthly Payslip
              </div>
              <div style={{ fontSize: 11, color: '#4B5563', fontWeight: 600 }}>
                {selectedPayslip.month}
              </div>
            </div>
          </div>

          {/* Employee Details Box */}
          <div
            style={{
              backgroundColor: '#FAF9FE',
              border: '1px solid #EDE9FE',
              borderRadius: 12,
              padding: '12px 16px',
              marginBottom: 16,
              fontSize: 12,
            }}
          >
            <div style={{ fontWeight: 800, color: '#1E1B4B', marginBottom: 6, fontSize: 12 }}>
              Employee Details
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '110px 10px 1fr', rowGap: 4, color: '#4B5563' }}>
              <div>Employee Name</div>
              <div>:</div>
              <div style={{ fontWeight: 700, color: '#1F2937' }}>{selectedPayslip.employeeName}</div>

              <div>Employee ID</div>
              <div>:</div>
              <div style={{ fontWeight: 700, color: '#4C1D95' }}>{selectedPayslip.empId}</div>

              <div>Department</div>
              <div>:</div>
              <div>{selectedPayslip.department}</div>

              <div>Designation</div>
              <div>:</div>
              <div>{selectedPayslip.designation}</div>

              <div>Branch</div>
              <div>:</div>
              <div>{selectedPayslip.branch}</div>
            </div>
          </div>

          {/* Earnings & Deductions Tables */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 12,
              border: '1px solid #E5E7EB',
              borderRadius: 10,
              overflow: 'hidden',
              marginBottom: 16,
              fontSize: 11,
            }}
          >
            {/* Earnings Side */}
            <div style={{ borderRight: '1px solid #E5E7EB' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  backgroundColor: '#4C1D95',
                  color: '#FFFFFF',
                  padding: '6px 10px',
                  fontWeight: 800,
                }}
              >
                <span>Earnings</span>
                <span>Amount (₹)</span>
              </div>
              <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>
                  <span>Basic Salary</span>
                  <span style={{ fontWeight: 600 }}>{selectedPayslip.basicSalary.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>
                  <span>HRA</span>
                  <span style={{ fontWeight: 600 }}>{selectedPayslip.hra.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>
                  <span>Special Allowance</span>
                  <span style={{ fontWeight: 600 }}>{selectedPayslip.specialAllowance.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>
                  <span>Other Allowance</span>
                  <span style={{ fontWeight: 600 }}>{selectedPayslip.otherAllowance.toLocaleString()}</span>
                </div>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  backgroundColor: '#F3E8FF',
                  padding: '6px 10px',
                  fontWeight: 800,
                  color: '#4C1D95',
                  borderTop: '1px solid #E5E7EB',
                }}
              >
                <span>Total Earnings</span>
                <span>{selectedPayslip.grossSalary.toLocaleString()}</span>
              </div>
            </div>

            {/* Deductions Side */}
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  backgroundColor: '#4C1D95',
                  color: '#FFFFFF',
                  padding: '6px 10px',
                  fontWeight: 800,
                }}
              >
                <span>Deductions</span>
                <span>Amount (₹)</span>
              </div>
              <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>
                  <span>PF</span>
                  <span style={{ fontWeight: 600 }}>{selectedPayslip.pf.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>
                  <span>ESI</span>
                  <span style={{ fontWeight: 600 }}>{selectedPayslip.esi.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>
                  <span>Professional Tax</span>
                  <span style={{ fontWeight: 600 }}>{selectedPayslip.professionalTax.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>
                  <span>Loan Deduction</span>
                  <span style={{ fontWeight: 600 }}>{selectedPayslip.loanDeduction.toLocaleString()}</span>
                </div>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  backgroundColor: '#F3E8FF',
                  padding: '6px 10px',
                  fontWeight: 800,
                  color: '#4C1D95',
                  borderTop: '1px solid #E5E7EB',
                }}
              >
                <span>Total Deductions</span>
                <span>{(selectedPayslip.pf + selectedPayslip.esi + selectedPayslip.professionalTax + selectedPayslip.loanDeduction).toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Total Salary Highlight Bar */}
          <div
            style={{
              backgroundColor: '#4C1D95',
              color: '#FFFFFF',
              borderRadius: 10,
              padding: '10px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 12,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700 }}>Total Salary</div>
            <div style={{ fontSize: 18, fontWeight: 900 }}>
              ₹{selectedPayslip.netSalary.toLocaleString()}
            </div>
          </div>

          {/* Action Buttons: Print & Download */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }}>
            <div style={{ fontSize: 11, color: '#6B7280' }}>
              Payment Date: <strong style={{ color: '#1F2937' }}>{selectedPayslip.paymentDate}</strong>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={handlePrint}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E5E7EB',
                  borderRadius: 10,
                  padding: '6px 14px',
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#374151',
                  cursor: 'pointer',
                }}
              >
                <Printer size={13} /> Print
              </button>
              <button
                onClick={handleDownloadPdf}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  backgroundColor: '#4C1D95',
                  border: 'none',
                  borderRadius: 10,
                  padding: '6px 16px',
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#FFFFFF',
                  cursor: 'pointer',
                }}
              >
                <Download size={13} /> Download PDF
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};
