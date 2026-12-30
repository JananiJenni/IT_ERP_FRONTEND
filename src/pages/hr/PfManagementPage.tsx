import React from 'react';
import { FileText, Plus, ChevronLeft, ChevronRight, Eye, Users, Coins, Clock, CheckCircle2 } from 'lucide-react';
import { App as AntdApp, Row, Col } from 'antd';

export const PfManagementPage: React.FC = () => {
  const { message } = AntdApp.useApp();
  const pfRecords = [
    { uan: '100928172610', name: 'Suresh Kumar', pfNo: 'TN/MAS/0049281/001', employeeShare: '₹1,800', employerShare: '₹1,800', status: 'Active' },
    { uan: '100928172611', name: 'Ramesh Sundaram', pfNo: 'TN/MAS/0049281/002', employeeShare: '₹1,800', employerShare: '₹1,800', status: 'Active' },
    { uan: '100928172612', name: 'Priya Mohan', pfNo: 'TN/MAS/0049281/003', employeeShare: '₹1,800', employerShare: '₹1,800', status: 'Active' },
    { uan: '100928172613', name: 'Karthik Raja', pfNo: 'TN/MAS/0049281/004', employeeShare: '₹1,800', employerShare: '₹1,800', status: 'Active' },
  ];

  return (
    <div style={{ padding: '24px', backgroundColor: '#F8F9FD' }}>
      <div
        style={{
          background: 'linear-gradient(135deg, #F5F1FD 0%, #EDE7FB 100%)',
          borderRadius: 20,
          padding: '24px 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          border: '1px solid #E4DAF8',
          marginBottom: 24,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 50,
              height: 50,
              borderRadius: 14,
              background: 'linear-gradient(135deg, #6B21A8 0%, #4C1D95 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              boxShadow: '0 4px 14px rgba(107, 33, 168, 0.3)',
            }}
          >
            <FileText size={26} />
          </div>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 900, color: '#1E1B4B', margin: 0, letterSpacing: '-0.3px' }}>
              PF & Statutory Deductions
            </h1>
            <p style={{ fontSize: 12, color: '#6B7280', margin: '4px 0 0' }}>
              Manage Employee Provident Fund (EPF), ESI, and monthly statutory payroll compliance.
            </p>
          </div>
        </div>

        <button
          onClick={() => message.info('Generate ECR Challan')}
          style={{
            background: 'linear-gradient(135deg, #4C1D95 0%, #3B0764 100%)',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: 24,
            fontWeight: 800,
            height: 40,
            padding: '0 24px',
            boxShadow: '0 4px 14px rgba(76, 29, 149, 0.3)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 13,
            cursor: 'pointer',
          }}
        >
          <Plus size={16} />
          Export ECR File
        </button>
      </div>

      {/* Four Top KPI Metric Cards matching other pages */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        {/* Card 1: Total PF Registered */}
        <Col xs={24} sm={12} lg={6}>
          <div
            style={{
              background: 'linear-gradient(135deg, #FAF5FF 0%, #F5EEFD 100%)',
              border: '1px solid #E9D5FF',
              borderRadius: 16,
              padding: '12px 16px',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: '0 2px 8px rgba(147, 51, 234, 0.04)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: '#EDE9FE',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#4C1D95',
                }}
              >
                <Users size={16} />
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#4B5563' }}>
                Total PF Registered
              </div>
            </div>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#1E1B4B', lineHeight: 1.2 }}>
              48 Employees
            </div>
            <div style={{ fontSize: 10.5, color: '#10B981', fontWeight: 700, marginTop: 2 }}>
              ↑ +2 this month
            </div>
          </div>
        </Col>

        {/* Card 2: Total PF Contribution */}
        <Col xs={24} sm={12} lg={6}>
          <div
            style={{
              background: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
              border: '1px solid #FDE68A',
              borderRadius: 16,
              padding: '12px 16px',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: '0 2px 8px rgba(245, 158, 11, 0.04)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: '#FEF3C7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#D97706',
                }}
              >
                <Coins size={16} />
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#4B5563' }}>
                Total PF Contribution
              </div>
            </div>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#1E1B4B', lineHeight: 1.2 }}>
              ₹1.72 Lakhs
            </div>
            <div style={{ fontSize: 10.5, color: '#10B981', fontWeight: 700, marginTop: 2 }}>
              ↑ +8.5% vs last month
            </div>
          </div>
        </Col>

        {/* Card 3: Pending ECR Filing */}
        <Col xs={24} sm={12} lg={6}>
          <div
            style={{
              background: 'linear-gradient(135deg, #F0FDF4 0%, #DCFCE7 100%)',
              border: '1px solid #BBF7D0',
              borderRadius: 16,
              padding: '12px 16px',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: '0 2px 8px rgba(34, 197, 94, 0.04)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: '#DCFCE7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#16A34A',
                }}
              >
                <Clock size={16} />
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#4B5563' }}>
                Pending ECR Remittance
              </div>
            </div>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#1E1B4B', lineHeight: 1.2 }}>
              ₹0.14 Lakhs
            </div>
            <div style={{ fontSize: 10.5, color: '#EF4444', fontWeight: 700, marginTop: 2 }}>
              ↓ -5.2% vs last month
            </div>
          </div>
        </Col>

        {/* Card 4: Remitted / Compliance Rate */}
        <Col xs={24} sm={12} lg={6}>
          <div
            style={{
              background: 'linear-gradient(135deg, #F0FDFA 0%, #CCFBF1 100%)',
              border: '1px solid #99F6E4',
              borderRadius: 16,
              padding: '12px 16px',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: '0 2px 8px rgba(20, 184, 166, 0.04)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: '#CCFBF1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#0D9488',
                }}
              >
                <CheckCircle2 size={16} />
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#4B5563' }}>
                Compliance Remitted
              </div>
            </div>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#1E1B4B', lineHeight: 1.2 }}>
              ₹1.58 Lakhs
            </div>
            <div style={{ fontSize: 10.5, color: '#10B981', fontWeight: 700, marginTop: 2 }}>
              ↑ +12.3% vs last month
            </div>
          </div>
        </Col>
      </Row>

      <div
        style={{
          borderRadius: 20,
          backgroundColor: '#FFFFFF',
          border: '1px solid #ECE8F6',
          boxShadow: '0 4px 20px rgba(84, 33, 168, 0.05)',
          overflow: 'hidden',
          marginBottom: 20,
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: 'linear-gradient(135deg, #4C1D95 0%, #3B0764 100%)', color: '#FFFFFF' }}>
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>UAN Number</th>
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>Employee Name</th>
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>PF Account #</th>
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>Employee Share (12%)</th>
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>Employer Share (12%)</th>
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase', textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {pfRecords.map((item, idx) => (
              <tr key={item.uan} style={{ borderBottom: '1px solid #F3F4F6', backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#FAF9FE' }}>
                <td style={{ padding: '14px 18px' }}>
                  <span style={{ backgroundColor: '#F3E8FF', color: '#4C1D95', fontWeight: 800, fontSize: 12, padding: '4px 12px', borderRadius: 14 }}>
                    {item.uan}
                  </span>
                </td>
                <td style={{ padding: '14px 18px', fontWeight: 700, color: '#1F2937', fontSize: 13 }}>{item.name}</td>
                <td style={{ padding: '14px 18px', color: '#4B5563', fontSize: 12, fontWeight: 600 }}>{item.pfNo}</td>
                <td style={{ padding: '14px 18px', fontWeight: 700, color: '#111827', fontSize: 13 }}>{item.employeeShare}</td>
                <td style={{ padding: '14px 18px', fontWeight: 800, color: '#4C1D95', fontSize: 13 }}>{item.employerShare}</td>
                <td style={{ padding: '14px 18px', textAlign: 'center' }}>
                  <button
                    onClick={() => message.info(`Viewing PF ledger for ${item.name}`)}
                    style={{ backgroundColor: '#FAF5FF', border: '1px solid #E9D5FF', color: '#4C1D95', padding: '5px 14px', borderRadius: 16, fontSize: 11, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  >
                    <Eye size={12} /> View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: '#6B7280', padding: '0 8px' }}>
        <span>Total PF Registered Employees: {pfRecords.length}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button style={{ border: '1px solid #E5E7EB', background: '#FFFFFF', borderRadius: 8, padding: '4px 6px', color: '#9CA3AF' }}><ChevronLeft size={14} /></button>
          <span style={{ backgroundColor: '#4C1D95', color: '#FFFFFF', borderRadius: 8, width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800 }}>1</span>
          <button style={{ border: '1px solid #E5E7EB', background: '#FFFFFF', borderRadius: 8, padding: '4px 6px', color: '#9CA3AF' }}><ChevronRight size={14} /></button>
        </div>
      </div>
    </div>
  );
};

