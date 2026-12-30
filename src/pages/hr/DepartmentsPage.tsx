import React from 'react';
import { Building2, Plus, Users, ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import { App as AntdApp } from 'antd';

export const DepartmentsPage: React.FC = () => {
  const { message } = AntdApp.useApp();
  const departments = [
    { code: 'DEP-01', name: 'Service Operations', head: 'Rajesh V', staffCount: 14, budget: '₹12,50,000' },
    { code: 'DEP-02', name: 'Field Engineering', head: 'Karthik S', staffCount: 22, budget: '₹18,00,000' },
    { code: 'DEP-03', name: 'Quality Assurance', head: 'Priya M', staffCount: 6, budget: '₹6,20,000' },
    { code: 'DEP-04', name: 'Customer Care & SLA', head: 'Anita R', staffCount: 8, budget: '₹7,50,000' },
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
            <Building2 size={26} />
          </div>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 900, color: '#1E1B4B', margin: 0, letterSpacing: '-0.3px' }}>
              Departments
            </h1>
            <p style={{ fontSize: 12, color: '#6B7280', margin: '4px 0 0' }}>
              Manage business organizational departments, functional units, and branch assignments.
            </p>
          </div>
        </div>

        <button
          onClick={() => message.info('Add Department modal')}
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
          Add Department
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
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>Department Code</th>
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>Department Name</th>
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>Department Head</th>
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>Total Staff</th>
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>Monthly Budget</th>
              <th style={{ padding: '14px 18px', fontSize: 11, fontWeight: 800, textTransform: 'uppercase', textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {departments.map((dept, idx) => (
              <tr key={dept.code} style={{ borderBottom: '1px solid #F3F4F6', backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#FAF9FE' }}>
                <td style={{ padding: '14px 18px' }}>
                  <span style={{ backgroundColor: '#F3E8FF', color: '#4C1D95', fontWeight: 800, fontSize: 12, padding: '4px 12px', borderRadius: 14 }}>
                    {dept.code}
                  </span>
                </td>
                <td style={{ padding: '14px 18px', fontWeight: 700, color: '#1F2937', fontSize: 13 }}>{dept.name}</td>
                <td style={{ padding: '14px 18px', color: '#4B5563', fontSize: 12, fontWeight: 600 }}>{dept.head}</td>
                <td style={{ padding: '14px 18px', fontWeight: 700, color: '#111827', fontSize: 13 }}>{dept.staffCount} Members</td>
                <td style={{ padding: '14px 18px', fontWeight: 800, color: '#4C1D95', fontSize: 13 }}>{dept.budget}</td>
                <td style={{ padding: '14px 18px', textAlign: 'center' }}>
                  <button
                    onClick={() => message.info(`Viewing ${dept.name}`)}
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
        <span>Total Departments: {departments.length}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button style={{ border: '1px solid #E5E7EB', background: '#FFFFFF', borderRadius: 8, padding: '4px 6px', color: '#9CA3AF' }}><ChevronLeft size={14} /></button>
          <span style={{ backgroundColor: '#4C1D95', color: '#FFFFFF', borderRadius: 8, width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800 }}>1</span>
          <button style={{ border: '1px solid #E5E7EB', background: '#FFFFFF', borderRadius: 8, padding: '4px 6px', color: '#9CA3AF' }}><ChevronRight size={14} /></button>
        </div>
      </div>
    </div>
  );
};

