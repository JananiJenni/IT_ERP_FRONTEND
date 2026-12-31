import React, { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { App, Card, Table, Button, Tag, Space, Typography, Modal, Form, Input, InputNumber, Select, Tabs, Row, Col, Statistic, DatePicker, Tooltip, Dropdown, Drawer } from 'antd';
import { Calendar, CheckCircle, Clock, AlertTriangle, Download, Plus, FileText, UserCheck, ChevronRight, MoreVertical } from 'lucide-react';
import dayjs from 'dayjs';
import { PageHeader } from '../../components';
import apiClient from '../../services/apiClient';

const { Text } = Typography;
const { RangePicker } = DatePicker;

interface LeaveRequestItem {
  key: string;
  id: string;
  empCode?: string;
  empName: string;
  leaveType: string;
  shortType?: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  documentName?: string;
  emergencyContact?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
  appliedOn: string;
  rejectReason?: string;
}

const shortLeaveCode = (lt: string): string => {
  if (lt.includes('(CL)')) return 'CL';
  if (lt.includes('(SL)')) return 'SL';
  if (lt.includes('(EL)')) return 'EL';
  if (lt.includes('(LOP)')) return 'LOP';
  if (lt.toLowerCase().includes('maternity') || lt.toLowerCase().includes('paternity')) return 'ML/PL';
  return lt;
};

const INITIAL_REQUESTS: LeaveRequestItem[] = [
  { key: '1', id: 'LR-101', empName: 'Dinesh V.', leaveType: 'Casual Leave', startDate: '2026-11-16', endDate: '2026-11-17', days: 2, reason: 'Family emergency / personal commitment', status: 'Approved', appliedOn: '2026-11-14' },
  { key: '2', id: 'LR-102', empName: 'Vikram Seth', leaveType: 'Earned Leave', startDate: '2026-11-20', endDate: '2026-11-24', days: 5, reason: 'Annual travel vacation', status: 'Pending', appliedOn: '2026-11-15' },
  { key: '3', id: 'LR-103', empName: 'Murugan K.', leaveType: 'Sick Leave', startDate: '2026-11-12', endDate: '2026-11-13', days: 2, reason: 'Seasonal fever / medical rest', status: 'Approved', appliedOn: '2026-11-12' },
  { key: '4', id: 'LR-104', empName: 'Ananya Sharma', leaveType: 'Casual Leave', startDate: '2026-11-28', endDate: '2026-11-28', days: 1, reason: 'Bank work & official document renewal', status: 'Pending', appliedOn: '2026-11-16' },
];

export const LeaveManagementPage: React.FC = () => {
  const { message } = App.useApp();
  const [requests, setRequests] = useState<LeaveRequestItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('requests');
  const [exportPreviewOpen, setExportPreviewOpen] = useState(false);
  const [exportPreviewRows, setExportPreviewRows] = useState<Array<Record<string, string>>>([]);
  const [exportingExcel, setExportingExcel] = useState(false);

  const safeCell = (v: unknown): string => {
    const s = String(v ?? '');
    return /^[=+\-@]/.test(s) ? `'${s}` : s;
  };

  const exportFileName = `leave_records_${new Date().toISOString().slice(0, 10)}.xlsx`;

  const exportPreviewColumns = [
    'EMP ID',
    'Name',
    'Department',
    'Leave Type',
    'From Date',
    'To Date',
    'Days',
    'Reason',
    'Status',
    'Approved By',
    'Applied On',
  ].map((col) => ({
    title: col,
    dataIndex: col,
    key: col,
    ellipsis: true,
  }));

  const handleOpenExportPreview = () => {
    if (requests.length === 0) {
      message.warning('No leave records to export');
      return;
    }
    const rows = requests.map((r: any) => ({
      'EMP ID': safeCell(r.empId || r.employeeCode || r.id || '—'),
      'Name': safeCell(r.empName || r.employeeName || '—'),
      'Department': safeCell(r.department || '—'),
      'Leave Type': safeCell(r.leaveType || '—'),
      'From Date': safeCell(r.startDate || '—'),
      'To Date': safeCell(r.endDate || '—'),
      'Days': safeCell(r.days ?? '—'),
      'Reason': safeCell(r.reason || '—'),
      'Status': safeCell(r.status || '—'),
      'Approved By': safeCell(r.approvedBy || '—'),
      'Applied On': safeCell(r.appliedOn || '—'),
    }));
    setExportPreviewRows(rows);
    setExportPreviewOpen(true);
  };

  const handleDownloadExportExcel = () => {
    if (exportPreviewRows.length === 0) {
      message.warning('No leave records to export');
      return;
    }
    try {
      setExportingExcel(true);
      const ws = XLSX.utils.json_to_sheet(exportPreviewRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Leave Records');
      XLSX.writeFile(wb, exportFileName);
      message.success(`Exported ${exportPreviewRows.length} leave records to ${exportFileName}`);
      setExportPreviewOpen(false);
    } catch (err: any) {
      message.error(err?.message || 'Failed to export leave records');
    } finally {
      setExportingExcel(false);
    }
  };
  const [isApplyModal, setIsApplyModal] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<LeaveRequestItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectionModal, setRejectionModal] = useState<LeaveRequestItem | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [form] = Form.useForm();

  const [overviewData, setOverviewData] = useState<any[]>([]);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [selectedEmpIds, setSelectedEmpIds] = useState<React.Key[]>([]);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignForm] = Form.useForm();
  const [singleAssignEmp, setSingleAssignEmp] = useState<any | null>(null);
  const [singleAssignForm] = Form.useForm();
  const [detailEmployee, setDetailEmployee] = useState<any | null>(null);

  const [holidays, setHolidays] = useState<any[]>([]);
  const [holidaysLoading, setHolidaysLoading] = useState(false);
  const [selectedHolidayIds, setSelectedHolidayIds] = useState<React.Key[]>([]);
  const [holidayModalOpen, setHolidayModalOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<any | null>(null);
  const [holidayForm] = Form.useForm();

  const loadHolidays = async () => {
    setHolidaysLoading(true);
    try {
      const res = await apiClient.get('/employee/holidays');
      const raw = res?.data?.data || res?.data || [];
      if (Array.isArray(raw)) setHolidays(raw);
    } catch {
      // Non-blocking
    } finally {
      setHolidaysLoading(false);
    }
  };

  const loadOverview = async (yr = selectedYear) => {
    setOverviewLoading(true);
    try {
      const res = await apiClient.get(`/employee/leaves/overview?year=${yr}`);
      const raw = res?.data?.data || res?.data || [];
      if (Array.isArray(raw)) {
        setOverviewData(raw);
      }
    } catch {
      // Non-blocking
    } finally {
      setOverviewLoading(false);
    }
  };

  const loadAllLeaves = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/employee/leaves/all');
      const raw = res?.data?.data || res?.data || [];
      if (Array.isArray(raw)) {
        const mapped: LeaveRequestItem[] = raw.map((r: any) => {
          const st = (r.status || 'PENDING').toUpperCase();
          const status: LeaveRequestItem['status'] =
            st === 'APPROVED' ? 'Approved' : st === 'REJECTED' ? 'Rejected' : st === 'CANCELLED' ? 'Cancelled' : 'Pending';
          const empName = r.employee
            ? `${r.employee.firstName || ''} ${r.employee.lastName || ''}`.trim() || 'Employee'
            : 'Employee';
          return {
            key: r.id,
            id: r.id,
            empCode: r.employee?.employeeCode || '--',
            empName,
            leaveType: r.leaveType,
            shortType: shortLeaveCode(r.leaveType || ''),
            startDate: r.startDate ? dayjs(r.startDate).format('YYYY-MM-DD') : '',
            endDate: r.endDate ? dayjs(r.endDate).format('YYYY-MM-DD') : '',
            days: Number(r.days || 0),
            reason: r.reason || '',
            documentName: r.documentName || undefined,
            emergencyContact: r.emergencyContact || undefined,
            status,
            appliedOn: r.createdAt ? dayjs(r.createdAt).format('YYYY-MM-DD') : '',
            rejectReason: r.rejectReason || undefined,
            approvedByName: r.approvedByName || '--',
            reviewedAt: r.reviewedAt ? dayjs(r.reviewedAt).format('YYYY-MM-DD') : '--',
          };
        });
        setRequests(mapped);
      }
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to load leave requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAllLeaves();
    void loadOverview(selectedYear);
    void loadHolidays();
  }, []);

  const handleApplyLeave = (values: any) => {
    const newReq: LeaveRequestItem = {
      key: String(Date.now()),
      id: `LR-${100 + requests.length + 1}`,
      empName: values.empName || 'Janani',
      leaveType: values.leaveType,
      startDate: '2026-11-22',
      endDate: '2026-11-23',
      days: Number(values.days) || 1,
      reason: values.reason,
      status: 'Pending',
      appliedOn: new Date().toISOString().split('T')[0],
    };
    setRequests([newReq, ...requests]);
    message.success('Leave application submitted for approval!');
    setIsApplyModal(false);
    form.resetFields();
  };

  const handleApprove = async (id: string) => {
    setActionLoading(true);
    try {
      await apiClient.patch(`/employee/leaves/${id}/approve`);
      message.success('Leave request approved');
      await Promise.all([loadAllLeaves(), loadOverview(selectedYear)]);
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to approve leave request');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      message.warning('Please enter a rejection reason');
      return;
    }
    setActionLoading(true);
    try {
      await apiClient.patch(`/employee/leaves/${rejectTarget.id}/reject`, {
        reason: rejectReason.trim(),
      });
      message.success('Leave request rejected');
      setRejectTarget(null);
      setRejectReason('');
      await Promise.all([loadAllLeaves(), loadOverview(selectedYear)]);
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to reject leave request');
    } finally {
      setActionLoading(false);
    }
  };

  const handleViewDocument = async (id: string, fileName?: string) => {
    try {
      const res = await apiClient.get(`/employee/leaves/${id}/document`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      message.error(err?.response?.data?.message || `Failed to open ${fileName || 'document'}`);
    }
  };

  const columns = [
    { title: 'Emp ID', dataIndex: 'empCode', key: 'empCode', width: 100, render: (t: string) => <Text strong style={{ color: '#A855F7' }}>{t}</Text> },
    { title: 'Employee', dataIndex: 'empName', key: 'empName', width: 150, render: (n: string) => <strong>{n}</strong> },
    { title: 'Leave Type', dataIndex: 'shortType', key: 'leaveType', width: 100, render: (lt: string) => <Tag color="blue">{lt}</Tag> },
    { title: 'Dates', width: 180, render: (_: any, r: LeaveRequestItem) => `${r.startDate} to ${r.endDate}` },
    { title: 'Days', dataIndex: 'days', key: 'days', width: 90, render: (d: number) => <Tag color="purple">{d} Day(s)</Tag> },
    { title: 'Reason', dataIndex: 'reason', key: 'reason', width: 200, ellipsis: true },
    {
      title: 'Document',
      key: 'documentName',
      width: 170,
      ellipsis: true,
      render: (_: any, r: LeaveRequestItem) =>
        r.documentName ? (
          <Button
            size="small"
            type="link"
            style={{ padding: 0, maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'inline-block', textAlign: 'left' }}
            onClick={() => void handleViewDocument(r.id, r.documentName)}
          >
            {r.documentName}
          </Button>
        ) : (
          <Text type="secondary">--</Text>
        ),
    },
    { title: 'Contact', dataIndex: 'emergencyContact', key: 'emergencyContact', width: 140, render: (c: string) => c || '--' },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (st: string, r: LeaveRequestItem) =>
        st === 'Rejected' ? (
          <Tag
            color="red"
            style={{ cursor: 'pointer' }}
            onClick={() => setRejectionModal(r)}
          >
            Rejected
          </Tag>
        ) : (
          <Tag color={st === 'Approved' ? 'green' : st === 'Pending' ? 'gold' : 'red'}>{st}</Tag>
        ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 90,
      align: 'center' as const,
      fixed: 'right' as const,
      render: (_: any, r: LeaveRequestItem) => {
        const menuItems =
          r.status === 'Pending'
            ? [
                {
                  key: 'approve',
                  label: 'Approve',
                  onClick: () => void handleApprove(r.id),
                },
                {
                  key: 'reject',
                  label: 'Reject',
                  danger: true,
                  onClick: () => {
                    setRejectTarget(r);
                    setRejectReason('');
                  },
                },
              ]
            : [
                ...(r.documentName
                  ? [
                      {
                        key: 'document',
                        label: 'View Document',
                        onClick: () => void handleViewDocument(r.id, r.documentName),
                      },
                    ]
                  : []),
                {
                  key: 'status',
                  label: `Status: ${r.status}`,
                  disabled: true,
                },
              ];

        return (
          <Dropdown trigger={['click']} menu={{ items: menuItems }}>
            <Button
              size="small"
              type="text"
              loading={actionLoading}
              icon={<MoreVertical size={16} />}
              style={{ borderRadius: 8 }}
            />
          </Dropdown>
        );
      },
    },
  ].filter((col) => {
    let activeRole = '';
    try {
      activeRole = localStorage.getItem('erp_it_active_role') || '';
    } catch {}
    return !(activeRole.trim().toLowerCase() === 'employee' && col.key === 'actions');
  });

  return (
    <div style={{ padding: '8px 16px' }}>
      <PageHeader
        title="Leave Management"
        subtitle="Employee leave requests, approvals workflow, vacation balances, and company holiday calendar."
        extra={
          <Space wrap size={[8, 8]}>
            <Button
              icon={<Download size={15} />}
              onClick={handleOpenExportPreview}
              style={{ borderRadius: 8 }}
            >
              Export
            </Button>
          </Space>
        }
      />

      {/* Modern Soft Pill KPI Cards Matching Image */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        {/* 1. Pending Approvals - Soft Peach / Warm Amber Pill */}
        <Col xs={24} sm={12} lg={6}>
          <div
            style={{
              background: 'linear-gradient(135deg, #FFFDF8 0%, #FFF5EB 100%)',
              border: '1px solid rgba(245, 158, 11, 0.2)',
              borderRadius: 20,
              padding: '16px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 6px 20px rgba(245, 158, 11, 0.06)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  backgroundColor: '#FFE8CC',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#EA580C',
                }}
              >
                <Clock size={20} />
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#1E1B4B', marginBottom: 2 }}>
                  Pending Approvals
                </div>
                <div style={{ fontSize: 24, fontWeight: 900, color: '#D97706', lineHeight: 1 }}>
                  {requests.filter(r => r.status === 'Pending').length}
                </div>
              </div>
            </div>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                backgroundColor: 'rgba(217, 119, 6, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#D97706',
              }}
            >
              <ChevronRight size={16} />
            </div>
          </div>
        </Col>

        {/* 2. Approved Leaves - Soft Pastel Green Pill */}
        <Col xs={24} sm={12} lg={6}>
          <div
            style={{
              background: 'linear-gradient(135deg, #F8FFF9 0%, #EEFDF3 100%)',
              border: '1px solid rgba(16, 185, 129, 0.2)',
              borderRadius: 20,
              padding: '16px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 6px 20px rgba(16, 185, 129, 0.06)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: '#10B981',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                }}
              >
                <CheckCircle size={22} />
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#1E1B4B', marginBottom: 2 }}>
                  Approved Leaves
                </div>
                <div style={{ fontSize: 24, fontWeight: 900, color: '#059669', lineHeight: 1 }}>
                  {requests.filter(r => r.status === 'Approved').length}
                </div>
              </div>
            </div>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#059669',
              }}
            >
              <ChevronRight size={16} />
            </div>
          </div>
        </Col>

        {/* 3. Casual Leave Pool - Soft Sky Blue Pill */}
        <Col xs={24} sm={12} lg={6}>
          <div
            style={{
              background: 'linear-gradient(135deg, #F9FBFF 0%, #EFF6FF 100%)',
              border: '1px solid rgba(59, 130, 246, 0.2)',
              borderRadius: 20,
              padding: '16px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 6px 20px rgba(59, 130, 246, 0.06)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  backgroundColor: '#DBEAFE',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#2563EB',
                }}
              >
                <Calendar size={20} />
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#1E1B4B', marginBottom: 2 }}>
                  Casual Leave Pool
                </div>
                <div style={{ fontSize: 22, fontWeight: 900, color: '#1E3A8A', lineHeight: 1 }}>
                  12 Days
                </div>
              </div>
            </div>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                backgroundColor: 'rgba(37, 99, 235, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#2563EB',
              }}
            >
              <ChevronRight size={16} />
            </div>
          </div>
        </Col>

        {/* 4. Upcoming Holidays - Soft Light Violet / Purple Pill */}
        <Col xs={24} sm={12} lg={6}>
          <div
            style={{
              background: 'linear-gradient(135deg, #FCFAFF 0%, #F5F0FF 100%)',
              border: '1px solid rgba(147, 51, 234, 0.2)',
              borderRadius: 20,
              padding: '16px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 6px 20px rgba(147, 51, 234, 0.06)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  backgroundColor: '#F3E8FF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#7C3AED',
                }}
              >
                <Calendar size={20} />
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#1E1B4B', marginBottom: 2 }}>
                  Upcoming Holidays
                </div>
                <div style={{ fontSize: 22, fontWeight: 900, color: '#6D28D9', lineHeight: 1 }}>
                  2 Days
                </div>
              </div>
            </div>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                backgroundColor: 'rgba(124, 58, 237, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#7C3AED',
              }}
            >
              <ChevronRight size={16} />
            </div>
          </div>
        </Col>
      </Row>

      <Card
        variant='borderless'
        style={{
          borderRadius: 24,
          backgroundColor: '#FFFFFF',
          boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08), 0 2px 8px rgba(15, 23, 42, 0.04)',
          border: '1px solid rgba(226, 232, 240, 0.8)',
          padding: '12px 16px 24px 16px',
        }}
      >
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            { key: 'overview', label: 'Employees & Leave Assignment' },
            { key: 'requests', label: 'Leaves & Approvals' },
            { key: 'holidays', label: 'Holiday Assignment' },
          ]}
        />

        {activeTab === 'overview' ? (
          <div>
            <Space wrap style={{ marginBottom: 14, width: '100%', justifyContent: 'space-between' }}>
              <Space wrap>
                <Input.Search
                  placeholder="Search name or code..."
                  allowClear
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ width: 220 }}
                />
                <Select
                  value={deptFilter}
                  onChange={setDeptFilter}
                  style={{ width: 170 }}
                  options={[
                    { value: 'all', label: 'All Departments' },
                    ...Array.from(new Set(overviewData.map((e) => e.department).filter(Boolean))).map((d) => ({
                      value: d,
                      label: d,
                    })),
                  ]}
                />
                <Select
                  value={selectedYear}
                  onChange={(yr) => {
                    setSelectedYear(yr);
                    void loadOverview(yr);
                  }}
                  style={{ width: 100 }}
                  options={[2025, 2026, 2027].map((y) => ({ value: y, label: String(y) }))}
                />
              </Space>
              <Button
                type="primary"
                disabled={selectedEmpIds.length === 0}
                onClick={() => {
                  assignForm.setFieldsValue({ year: selectedYear, leaveType: 'Casual Leave (CL)', assignedDays: 12 });
                  setAssignModalOpen(true);
                }}
              >
                Assign Leave Quota ({selectedEmpIds.length})
              </Button>
            </Space>
            <Table
              loading={overviewLoading}
              rowKey="id"
              rowSelection={{
                selectedRowKeys: selectedEmpIds,
                onChange: (keys) => setSelectedEmpIds(keys),
              }}
              dataSource={overviewData.filter((emp) => {
                const q = searchQuery.trim().toLowerCase();
                const matchSearch =
                  !q ||
                  (emp.name || '').toLowerCase().includes(q) ||
                  (emp.employeeCode || '').toLowerCase().includes(q);
                const matchDept = deptFilter === 'all' || emp.department === deptFilter;
                return matchSearch && matchDept;
              })}
              pagination={{ pageSize: 10 }}
              scroll={{ x: 1100 }}
              columns={[
                { title: 'Emp ID', dataIndex: 'employeeCode', width: 95, render: (t: string) => <Text strong style={{ color: '#A855F7' }}>{t || '--'}</Text> },
                {
                  title: 'Employee',
                  dataIndex: 'name',
                  width: 170,
                  render: (n: string, r: any) => (
                    <Button type="link" style={{ padding: 0, fontWeight: 700 }} onClick={() => setDetailEmployee(r)}>
                      {n}
                    </Button>
                  ),
                },
                { title: 'Department', dataIndex: 'department', width: 130, render: (d: string) => d || '--' },
                { title: 'Designation', dataIndex: 'designation', width: 140, render: (d: string) => d || '--' },
                ...['CL', 'SL', 'EL', 'ML/PL'].map((code) => ({
                  title: code,
                  key: code,
                  width: 145,
                  render: (_: any, r: any) => {
                    const b = (r.balances || []).find((x: any) => x.shortCode === code);
                    if (!b || b.notAssigned) {
                      return <Tag color="default">Not assigned</Tag>;
                    }
                    return (
                      <div style={{ whiteSpace: 'nowrap', lineHeight: 1.6 }}>
                        <div>
                          <strong style={{ fontSize: 16, color: b.remaining <= 0 ? '#cf1322' : undefined }}>
                            {b.remaining}
                          </strong>{' '}
                          left of {b.assigned}
                        </div>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>
                          Used {b.used} ·{' '}
                          <span style={{ color: b.pending > 0 ? '#d46b08' : undefined }}>
                            Pending {b.pending}
                          </span>
                        </div>
                      </div>
                    );
                  },
                })),
                {
                  title: 'LOP',
                  key: 'LOP',
                  width: 80,
                  render: (_: any, r: any) => {
                    const b = (r.balances || []).find((x: any) => x.shortCode === 'LOP');
                    return <Tag color="default">{b?.used ?? 0}d</Tag>;
                  },
                },
                {
                  title: 'Action',
                  key: 'action',
                  width: 120,
                  fixed: 'right' as const,
                  render: (_: any, r: any) => (
                    <Button
                      size="small"
                      type="primary"
                      onClick={() => {
                        setSingleAssignEmp(r);
                        const initial: Record<string, number | undefined> = {};
                        ['Casual Leave (CL)', 'Sick Leave (SL)', 'Earned Leave (EL)', 'Maternity / Paternity'].forEach((lt) => {
                          const b = (r.balances || []).find((x: any) => x.type === lt);
                          initial[lt] = b && !b.notAssigned ? Number(b.assigned) : undefined;
                        });
                        singleAssignForm.setFieldsValue(initial);
                      }}
                    >
                      Assign Leave
                    </Button>
                  ),
                },
              ]}
            />
          </div>
        ) : activeTab === 'requests' ? (
          <Table loading={loading} dataSource={requests} columns={columns} pagination={{ pageSize: 8 }} scroll={{ x: 1000 }} />
        ) : activeTab === 'balances_unused' ? (
          <Table
            dataSource={[
              { key: '1', emp: 'Janani', casual: '8 / 12', sick: '6 / 8', earned: '15 / 18', totalAvail: '29 Days' },
              { key: '2', emp: 'Vikram Seth', casual: '4 / 12', sick: '5 / 8', earned: '10 / 18', totalAvail: '19 Days' },
              { key: '3', emp: 'Murugan K.', casual: '6 / 12', sick: '3 / 8', earned: '12 / 18', totalAvail: '21 Days' },
              { key: '4', emp: 'Ananya Sharma', casual: '9 / 12', sick: '7 / 8', earned: '16 / 18', totalAvail: '32 Days' },
            ]}
            columns={[
              {
                title: 'Employee',
                dataIndex: 'emp',
                key: 'emp',
                render: (t: string) => <strong style={{ color: '#181433', fontWeight: 700 }}>{t}</strong>,
              },
              { title: 'Casual Leave (CL)', dataIndex: 'casual', key: 'casual', render: (val: string) => <span style={{ color: '#4A4660', fontWeight: 500 }}>{val}</span> },
              { title: 'Sick Leave (SL)', dataIndex: 'sick', key: 'sick', render: (val: string) => <span style={{ color: '#4A4660', fontWeight: 500 }}>{val}</span> },
              { title: 'Earned Leave (EL)', dataIndex: 'earned', key: 'earned', render: (val: string) => <span style={{ color: '#4A4660', fontWeight: 500 }}>{val}</span> },
              {
                title: 'Total Available Balance',
                dataIndex: 'totalAvail',
                key: 'totalAvail',
                render: (t: string) => (
                  <span
                    style={{
                      display: 'inline-block',
                      backgroundColor: '#DCFCE7',
                      color: '#15803D',
                      padding: '3px 12px',
                      borderRadius: 14,
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {t}
                  </span>
                ),
              },
            ]}
            pagination={false}
            scroll={{ x: 700 }}
          />
        ) : activeTab === 'holidays' ? (
          <div>
            <Space wrap style={{ marginBottom: 14, width: '100%', justifyContent: 'space-between' }}>
              <Button
                type="primary"
                icon={<Plus size={14} />}
                onClick={() => {
                  setEditingHoliday(null);
                  holidayForm.resetFields();
                  setHolidayModalOpen(true);
                }}
              >
                Add Holiday (Draft)
              </Button>
              <Button
                type="primary"
                disabled={selectedHolidayIds.length === 0}
                onClick={() => {
                  Modal.confirm({
                    title: 'Assign holidays to all employees?',
                    content: `Publish ${selectedHolidayIds.length} draft holiday(s) for all active employees in your company and notify them?`,
                    okText: 'Publish & Notify',
                    onOk: async () => {
                      try {
                        const res = await apiClient.post('/employee/holidays/publish', {
                          holidayIds: selectedHolidayIds,
                          recalculateExisting: false,
                        });
                        const data = res?.data?.data || res?.data;
                        if (data?.needsConfirmation) {
                          Modal.confirm({
                            title: 'Existing Leave Requests Affected',
                            content: `${data.affectedLeaves.length} pending/approved leave request(s) overlap these holiday dates. Recalculate their working days and balances?`,
                            okText: 'Recalculate & Publish',
                            onOk: async () => {
                              await apiClient.post('/employee/holidays/publish', {
                                holidayIds: selectedHolidayIds,
                                recalculateExisting: true,
                              });
                              message.success('Holidays published and leave days recalculated');
                              setSelectedHolidayIds([]);
                              await Promise.all([loadHolidays(), loadAllLeaves(), loadOverview(selectedYear)]);
                            },
                          });
                        } else {
                          message.success(`Holidays published and ${data?.notifiedCount ?? 0} employee(s) notified`);
                          setSelectedHolidayIds([]);
                          await loadHolidays();
                        }
                      } catch (err: any) {
                        message.error(err?.response?.data?.message || 'Failed to publish holidays');
                      }
                    },
                  });
                }}
              >
                Approve &amp; Assign ({selectedHolidayIds.length})
              </Button>
            </Space>
            <Table
              loading={holidaysLoading}
              rowKey="id"
              rowSelection={{
                selectedRowKeys: selectedHolidayIds,
                onChange: (keys) => setSelectedHolidayIds(keys),
                getCheckboxProps: (r: any) => ({ disabled: r.status !== 'DRAFT' }),
              }}
              dataSource={holidays}
              pagination={{ pageSize: 10 }}
              columns={[
                {
                  title: 'Date(s)',
                  dataIndex: 'date',
                  render: (d: string, r: any) => {
                    const start = dayjs(d).format('YYYY-MM-DD');
                    const end = r.endDate ? dayjs(r.endDate).format('YYYY-MM-DD') : start;
                    const days = dayjs(end).diff(dayjs(start), 'day') + 1;
                    return (
                      <span>
                        <strong>{start === end ? start : `${start} to ${end}`}</strong>{' '}
                        <Tag color="blue" style={{ marginLeft: 4 }}>{days} day{days === 1 ? '' : 's'}</Tag>
                      </span>
                    );
                  },
                },
                { title: 'Holiday Name', dataIndex: 'name' },
                { title: 'Description', dataIndex: 'description', render: (d: string) => d || '--' },
                {
                  title: 'Status',
                  dataIndex: 'status',
                  render: (s: string) => <Tag color={s === 'PUBLISHED' ? 'green' : 'gold'}>{s}</Tag>,
                },
                {
                  title: 'Actions',
                  width: 90,
                  align: 'center' as const,
                  render: (_: any, r: any) =>
                    r.status === 'DRAFT' ? (
                      <Dropdown
                        trigger={['click']}
                        menu={{
                          items: [
                            {
                              key: 'assign',
                              label: 'Assign',
                              onClick: () => {
                                Modal.confirm({
                                  title: `Assign "${r.name}" to all employees?`,
                                  content: 'This will publish the holiday to all active employees in your company and notify them.',
                                  okText: 'Approve & Assign',
                                  onOk: async () => {
                                    try {
                                      const res = await apiClient.post('/employee/holidays/publish', {
                                        holidayIds: [r.id],
                                        recalculateExisting: false,
                                      });
                                      const data = res?.data?.data || res?.data;
                                      if (data?.needsConfirmation) {
                                        Modal.confirm({
                                          title: 'Existing Leave Requests Affected',
                                          content: `${data.affectedLeaves.length} pending/approved leave request(s) overlap this holiday date. Recalculate their working days and balances?`,
                                          okText: 'Recalculate & Publish',
                                          onOk: async () => {
                                            await apiClient.post('/employee/holidays/publish', {
                                              holidayIds: [r.id],
                                              recalculateExisting: true,
                                            });
                                            message.success('Holiday published and leave days recalculated');
                                            await Promise.all([loadHolidays(), loadAllLeaves(), loadOverview(selectedYear)]);
                                          },
                                        });
                                      } else {
                                        message.success(`Holiday assigned and ${data?.notifiedCount ?? 0} employee(s) notified`);
                                        await loadHolidays();
                                      }
                                    } catch (err: any) {
                                      message.error(err?.response?.data?.message || 'Failed to assign holiday');
                                    }
                                  },
                                });
                              },
                            },
                            {
                              key: 'edit',
                              label: 'Edit',
                              onClick: () => {
                                setEditingHoliday(r);
                                holidayForm.setFieldsValue({
                                  name: r.name,
                                  startDate: dayjs(r.date),
                                  endDate: dayjs(r.endDate || r.date),
                                  description: r.description,
                                });
                                setHolidayModalOpen(true);
                              },
                            },
                            {
                              key: 'delete',
                              label: 'Delete',
                              danger: true,
                              onClick: async () => {
                                try {
                                  await apiClient.delete(`/employee/holidays/${r.id}`);
                                  message.success('Draft holiday deleted');
                                  await loadHolidays();
                                } catch (err: any) {
                                  message.error(err?.response?.data?.message || 'Failed to delete');
                                }
                              },
                            },
                          ],
                        }}
                      >
                        <Button size="small" type="text" icon={<MoreVertical size={16} />} style={{ borderRadius: 8 }} />
                      </Dropdown>
                    ) : (
                      <Text type="secondary" style={{ fontSize: 12 }}>Published</Text>
                    ),
                },
              ]}
            />
          </div>
        ) : (
          <div style={{ padding: '16px 0' }}>
            <Table
              dataSource={[
                { key: '1', type: 'Casual Leave (CL)', maxDays: '12 Days / Yr', carryForward: 'No', encashable: 'No', description: 'Urgent personal work, doctor appointments' },
                { key: '2', type: 'Sick / Medical Leave (SL)', maxDays: '8 Days / Yr', carryForward: 'Yes (Up to 15)', encashable: 'No', description: 'Medical recovery, doctor certificate needed for > 2 days' },
                { key: '3', type: 'Earned / Privilege Leave (EL)', maxDays: '18 Days / Yr', carryForward: 'Yes (Up to 45)', encashable: 'Yes (At exit)', description: 'Planned vacations, requires 7 days advance notice' },
                { key: '4', type: 'Maternity Leave', maxDays: '26 Weeks', carryForward: 'No', encashable: 'No', description: 'Statutory maternity support as per maternity benefit act' },
              ]}
              columns={[
                { title: 'Leave Type', dataIndex: 'type', key: 'type', render: (t: string) => <strong>{t}</strong> },
                { title: 'Annual Quota', dataIndex: 'maxDays', key: 'maxDays' },
                { title: 'Carry Forward', dataIndex: 'carryForward', key: 'carryForward' },
                { title: 'Encashable', dataIndex: 'encashable', key: 'encashable' },
                { title: 'Policy Notes', dataIndex: 'description', key: 'description' },
              ]}
              pagination={false}
            />
          </div>
        )}
      </Card>

      {/* Per-Employee Assign Leave Modal */}
      <Modal
        title={singleAssignEmp ? `Assign Leave — ${singleAssignEmp.name} (${singleAssignEmp.employeeCode || '--'})` : 'Assign Leave'}
        open={!!singleAssignEmp}
        onCancel={() => { setSingleAssignEmp(null); singleAssignForm.resetFields(); }}
        okText="Save"
        width={520}
        styles={{ body: { maxHeight: '70vh', overflowY: 'auto' } }}
        confirmLoading={actionLoading}
        onOk={async () => {
          if (!singleAssignEmp) return;
          try {
            const vals = await singleAssignForm.validateFields();
            const quotas = ['Casual Leave (CL)', 'Sick Leave (SL)', 'Earned Leave (EL)', 'Maternity / Paternity']
              .filter((lt) => vals[lt] !== undefined && vals[lt] !== null && vals[lt] !== '')
              .map((lt) => ({ leaveType: lt, assignedDays: Number(vals[lt]) }));
            if (quotas.length === 0) {
              message.warning('Enter at least one leave quota');
              return;
            }
            setActionLoading(true);
            await apiClient.post('/employee/leaves/quotas/employee', {
              employeeId: singleAssignEmp.id,
              year: selectedYear,
              quotas,
            });
            message.success('Leave quotas saved');
            setSingleAssignEmp(null);
            await loadOverview(selectedYear);
          } catch (err: any) {
            if (err?.response?.data?.message) {
              message.error(err.response.data.message);
            }
          } finally {
            setActionLoading(false);
          }
        }}
      >
        {singleAssignEmp && (
          <div>
            <div style={{ marginBottom: 14, color: '#4A4660', fontSize: 13 }}>
              <strong>Department:</strong> {singleAssignEmp.department || '--'} &bull; <strong>Year:</strong> {selectedYear}
            </div>
            <Form form={singleAssignForm} layout="vertical">
              {['Casual Leave (CL)', 'Sick Leave (SL)', 'Earned Leave (EL)', 'Maternity / Paternity'].map((lt) => {
                const b = (singleAssignEmp.balances || []).find((x: any) => x.type === lt);
                const committed = Number(b?.used || 0) + Number(b?.pending || 0);
                return (
                  <Form.Item
                    key={lt}
                    name={lt}
                    label={lt}
                    extra={
                      b && !b.notAssigned
                        ? `Assigned: ${b.assigned} | Used: ${b.used} | Pending: ${b.pending} | Remaining: ${b.remaining}`
                        : `Not assigned (Used: ${b?.used || 0} | Pending: ${b?.pending || 0})`
                    }
                    rules={[
                      {
                        validator(_, value) {
                          if (value === undefined || value === null || value === '') return Promise.resolve();
                          if (Number(value) < committed) {
                            return Promise.reject(new Error(`Cannot be less than Used + Pending (${committed})`));
                          }
                          return Promise.resolve();
                        },
                      },
                    ]}
                  >
                    <InputNumber min={0} step={0.5} style={{ width: '100%' }} placeholder="Leave empty if unassigned" />
                  </Form.Item>
                );
              })}
            </Form>
          </div>
        )}
      </Modal>

      {/* Assign Leave Quota Modal */}
      <Modal
        title={`Assign Leave Quota (${selectedEmpIds.length} employee${selectedEmpIds.length === 1 ? '' : 's'})`}
        open={assignModalOpen}
        onCancel={() => setAssignModalOpen(false)}
        onOk={async () => {
          try {
            const vals = await assignForm.validateFields();
            setActionLoading(true);
            await apiClient.post('/employee/leaves/quotas', {
              employeeIds: selectedEmpIds,
              year: vals.year,
              leaveType: vals.leaveType,
              assignedDays: vals.assignedDays,
            });
            message.success('Leave quota updated');
            setAssignModalOpen(false);
            setSelectedEmpIds([]);
            await loadOverview(selectedYear);
          } catch (err: any) {
            message.error(err?.response?.data?.message || 'Failed to update leave quota');
          } finally {
            setActionLoading(false);
          }
        }}
        confirmLoading={actionLoading}
      >
        <Form form={assignForm} layout="vertical">
          <Form.Item name="year" label="Year" rules={[{ required: true }]}>
            <Select options={[2025, 2026, 2027].map((y) => ({ value: y, label: String(y) }))} />
          </Form.Item>
          <Form.Item name="leaveType" label="Leave Type" rules={[{ required: true }]}>
            <Select
              options={[
                'Casual Leave (CL)',
                'Sick Leave (SL)',
                'Earned Leave (EL)',
                'Maternity / Paternity',
              ].map((t) => ({ value: t, label: t }))}
            />
          </Form.Item>
          <Form.Item name="assignedDays" label="Assigned Days" rules={[{ required: true }]}>
            <InputNumber min={0} max={365} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Employee Leave Details Drawer */}
      <Drawer
        title={detailEmployee ? `${detailEmployee.name} (${detailEmployee.employeeCode || '--'})` : 'Employee Details'}
        open={!!detailEmployee}
        onClose={() => setDetailEmployee(null)}
        size={640}
      >
        {detailEmployee && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <div><strong>Email:</strong> {detailEmployee.email || '--'}</div>
              <div><strong>Department:</strong> {detailEmployee.department || '--'} &bull; <strong>Designation:</strong> {detailEmployee.designation || '--'}</div>
            </div>
            <Table
              size="small"
              rowKey="id"
              dataSource={detailEmployee.requests || []}
              pagination={{ pageSize: 6 }}
              columns={[
                { title: 'Type', dataIndex: 'leaveType', render: (t: string) => shortLeaveCode(t) },
                { title: 'Dates', render: (_: any, r: any) => `${dayjs(r.startDate).format('YYYY-MM-DD')} to ${dayjs(r.endDate).format('YYYY-MM-DD')}` },
                { title: 'Days', dataIndex: 'days' },
                { title: 'Reason', dataIndex: 'reason', ellipsis: true, render: (v: string) => v || '--' },
                { title: 'Status', dataIndex: 'status', render: (s: string) => <Tag color={s === 'APPROVED' ? 'green' : s === 'PENDING' ? 'gold' : 'red'}>{s}</Tag> },
                { title: 'Approved By', dataIndex: 'approvedByName', render: (v: string) => v || '--' },
                { title: 'Reviewed', dataIndex: 'reviewedAt', render: (d: string) => d ? dayjs(d).format('YYYY-MM-DD') : '--' },
              ]}
            />
          </div>
        )}
      </Drawer>

      {/* Add / Edit Holiday Modal */}
      <Modal
        title={editingHoliday ? 'Edit Draft Holiday' : 'Add Company Holiday (Draft)'}
        open={holidayModalOpen}
        onCancel={() => setHolidayModalOpen(false)}
        onOk={async () => {
          try {
            const vals = await holidayForm.validateFields();
            const payload = {
              name: vals.name,
              date: dayjs(vals.startDate).format('YYYY-MM-DD'),
              endDate: dayjs(vals.endDate).format('YYYY-MM-DD'),
              description: vals.description,
            };
            if (editingHoliday) {
              await apiClient.patch(`/employee/holidays/${editingHoliday.id}`, payload);
              message.success('Draft holiday updated');
            } else {
              await apiClient.post('/employee/holidays', payload);
              message.success('Draft holiday added');
            }
            setHolidayModalOpen(false);
            await loadHolidays();
          } catch (err: any) {
            message.error(err?.response?.data?.message || 'Failed to save holiday');
          }
        }}
      >
        <Form form={holidayForm} layout="vertical">
          <Form.Item name="name" label="Holiday Name" rules={[{ required: true }]}>
            <Input placeholder="e.g. Pongal" />
          </Form.Item>
          <Form.Item
            name="startDate"
            label="Start Date"
            rules={[{ required: true, message: 'Select start date' }]}
          >
            <DatePicker format="YYYY-MM-DD" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="endDate"
            label="End Date"
            dependencies={['startDate']}
            rules={[
              { required: true, message: 'Select end date' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  const start = getFieldValue('startDate');
                  return !value || !start || !value.isBefore(start, 'day')
                    ? Promise.resolve()
                    : Promise.reject(new Error('End date cannot be before start date'));
                },
              }),
            ]}
          >
            <DatePicker format="YYYY-MM-DD" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={2} placeholder="Optional description..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* Rejection Details Modal */}
      <Modal
        title="Rejection Details"
        open={!!rejectionModal}
        onCancel={() => setRejectionModal(null)}
        footer={[
          <Button key="close" onClick={() => setRejectionModal(null)}>
            Close
          </Button>,
        ]}
      >
        {rejectionModal && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div><strong>Employee:</strong> {rejectionModal.empName}</div>
            <div><strong>Leave Type:</strong> {rejectionModal.leaveType}</div>
            <div><strong>Dates:</strong> {rejectionModal.startDate} to {rejectionModal.endDate}</div>
            <div><strong>Days:</strong> {rejectionModal.days}</div>
            <div><strong>Leave Reason:</strong> {rejectionModal.reason || '--'}</div>
            <div style={{ color: '#cf1322' }}>
              <strong>Rejection Reason:</strong> {rejectionModal.rejectReason || 'Not given'}
            </div>
            <div><strong>Rejected By:</strong> {(rejectionModal as any).approvedByName || '--'}</div>
            <div><strong>Rejected Date:</strong> {(rejectionModal as any).reviewedAt || '--'}</div>
          </div>
        )}
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        title={`Reject Leave Request (${rejectTarget?.empName || ''})`}
        open={!!rejectTarget}
        onCancel={() => { setRejectTarget(null); setRejectReason(''); }}
        onOk={() => void handleConfirmReject()}
        okText="Reject Leave"
        okButtonProps={{ danger: true, loading: actionLoading }}
      >
        <Input.TextArea
          rows={3}
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="Enter reason for rejection (required)..."
        />
      </Modal>

      {/* Apply Leave Modal */}
      <Modal title="Apply For Leave" open={isApplyModal} onCancel={() => setIsApplyModal(false)} footer={null}>
        <Form form={form} layout="vertical" onFinish={handleApplyLeave}>
          <Form.Item label="Employee Name" name="empName" initialValue="Janani" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item label="Leave Type" name="leaveType" initialValue="Casual Leave" rules={[{ required: true }]}>
            <Select options={[
              { value: 'Casual Leave', label: 'Casual Leave' },
              { value: 'Sick Leave', label: 'Sick Leave' },
              { value: 'Earned Leave', label: 'Earned Leave' },
            ]} />
          </Form.Item>
          <Form.Item label="Number of Days" name="days" initialValue={1} rules={[{ required: true }]}>
            <Input type="number" min={1} max={30} />
          </Form.Item>
          <Form.Item label="Reason for Leave" name="reason" rules={[{ required: true, message: 'Please specify the reason' }]}>
            <Input.TextArea rows={3} placeholder="Provide brief reason for request..." />
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
            <Button onClick={() => setIsApplyModal(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" style={{ backgroundColor: '#4C1D95', borderColor: '#4C1D95' }}>Submit Application</Button>
          </div>
        </Form>
      </Modal>

      <Modal
        title="Export Leave Records Preview"
        open={exportPreviewOpen}
        onCancel={() => setExportPreviewOpen(false)}
        width={1000}
        footer={[
          <Button key="cancel" onClick={() => setExportPreviewOpen(false)}>
            Cancel
          </Button>,
          <Button
            key="download"
            type="primary"
            icon={<Download size={15} />}
            loading={exportingExcel}
            disabled={exportPreviewRows.length === 0}
            onClick={handleDownloadExportExcel}
          >
            Download Excel
          </Button>,
        ]}
      >
        <Space orientation="vertical" style={{ width: '100%' }} size={12}>
          <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
            <Text type="secondary">
              Total rows: <strong>{exportPreviewRows.length}</strong>
            </Text>
            <Text type="secondary">
              File: <strong>{exportFileName}</strong>
            </Text>
          </Space>
          <Table
            size="small"
            dataSource={exportPreviewRows}
            columns={exportPreviewColumns}
            rowKey="EMP ID"
            pagination={{ pageSize: 10 }}
            scroll={{ x: 'max-content' }}
            locale={{ emptyText: 'No leave records to export' }}
          />
        </Space>
      </Modal>
    </div>
  );
};
