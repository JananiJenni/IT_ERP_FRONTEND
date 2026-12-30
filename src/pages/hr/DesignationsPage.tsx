import React from 'react';
import { Briefcase, Plus, ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import { App as AntdApp } from 'antd';

export const DesignationsPage: React.FC = () => {
  const { message } = AntdApp.useApp();
  const designations = [
    { code: 'DES-01', title: 'Senior Service Engineer', level: 'L3 Specialist', count: 8, minSalary: '₹40,000' },
    { code: 'DES-02', title: 'Field HVAC Technician', level: 'L2 Technician', count: 12, minSalary: '₹28,000' },
    { code: 'DES-03', title: 'Service Coordinator', level: 'L2 Operations', count: 5, minSalary: '₹25,000' },
    { code: 'DES-04', title: 'Junior Assembly Technician', level: 'L1 Trainee', count: 15, minSalary: '₹18,000' },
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
            <Briefcase size={26} />
          </div>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 900, color: '#1E1B4B', margin: 0, letterSpacing: '-0.3px' }}>
              Designations
            </h1>
            <p style={{ fontSize: 12, color: '#6B7280', margin: '4px 0 0' }}>
              Manage job designations, seniority pay bands, and technical role descriptions.
            </p>
          </div>
        </div>

        <button
          onClick={() => message.info('Add Designation modal')}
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
          Add Designation
        </button>
      </div>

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
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>Designation Code</th>
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>Job Title</th>
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>Seniority Band</th>
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>Active Employees</th>
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>Min Base Salary</th>
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase', textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {designations.map((des, idx) => (
              <tr key={des.code} style={{ borderBottom: '1px solid #F3F4F6', backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#FAF9FE' }}>
                <td style={{ padding: '14px 18px' }}>
                  <span style={{ backgroundColor: '#F3E8FF', color: '#4C1D95', fontWeight: 800, fontSize: 12, padding: '4px 12px', borderRadius: 14 }}>
                    {des.code}
                  </span>
                </td>
                <td style={{ padding: '14px 18px', fontWeight: 700, color: '#1F2937', fontSize: 13 }}>{des.title}</td>
                <td style={{ padding: '14px 18px', color: '#4B5563', fontSize: 12, fontWeight: 600 }}>{des.level}</td>
                <td style={{ padding: '14px 18px', fontWeight: 700, color: '#111827', fontSize: 13 }}>{des.count} Staff</td>
                <td style={{ padding: '14px 18px', fontWeight: 800, color: '#4C1D95', fontSize: 13 }}>{des.minSalary}</td>
                <td style={{ padding: '14px 18px', textAlign: 'center' }}>
                  <button
                    onClick={() => message.info(`Viewing ${des.title}`)}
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
        <span>Total Designations: {designations.length}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button style={{ border: '1px solid #E5E7EB', background: '#FFFFFF', borderRadius: 8, padding: '4px 6px', color: '#9CA3AF' }}><ChevronLeft size={14} /></button>
          <span style={{ backgroundColor: '#4C1D95', color: '#FFFFFF', borderRadius: 8, width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800 }}>1</span>
          <button style={{ border: '1px solid #E5E7EB', background: '#FFFFFF', borderRadius: 8, padding: '4px 6px', color: '#9CA3AF' }}><ChevronRight size={14} /></button>
        </div>
      </div>
    </div>
  );
};

