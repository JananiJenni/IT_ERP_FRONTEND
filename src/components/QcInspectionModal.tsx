import React, { useState } from 'react';
import {
  App as AntdApp,
  Modal,
  Table,
  Button,
  Tag,
  Form,
  Input,
  InputNumber,
  Select,
  Row,
  Col,
  Space,
  Tooltip,
  Divider,
  Alert,
  Tabs,
  Badge,
  Upload,
} from 'antd';
import {
  ShieldCheck,
  CheckCircle,
  XCircle,
  AlertTriangle,
  FileCheck,
  Clock,
  Printer,
  Undo2,
  PackageCheck,
  History,
  FileText,
  UploadCloud,
  Check,
  X,
  User,
  Calendar,
} from 'lucide-react';
import { GrnInspectionRecord, GrnItemLine, QcStatusType } from '../mock/purchaseManagementStore';

interface QcInspectionModalProps {
  open: boolean;
  grn: GrnInspectionRecord | null;
  onClose: () => void;
  onSaveQc: (updatedGrn: GrnInspectionRecord) => void;
}

export const QcInspectionModal: React.FC<QcInspectionModalProps> = ({
  open,
  grn,
  onClose,
  onSaveQc,
}) => {
  const { message } = AntdApp.useApp();
  if (!grn) return null;

  // Local state for product-level inspection lines
  const [items, setItems] = useState<GrnItemLine[]>(() => {
    return (grn.items || []).map((it) => {
      const rec = it.receivedQty ?? it.currentReceivedQty ?? it.orderedQty;
      const acc = it.acceptedQty ?? rec;
      const rej = it.rejectedQty ?? 0;
      const pass = it.qcPassedQty ?? acc;
      const fail = it.qcFailedQty ?? rej;
      const insp = it.inspectedQty ?? (pass + fail > 0 ? pass + fail : rec);
      const qcSt = it.itemQcStatus || (rej > 0 ? (acc > 0 ? 'Partially Passed' : 'QC Failed') : 'QC Passed');

      return {
        ...it,
        receivedQty: rec,
        inspectedQty: insp,
        qcPassedQty: pass,
        qcFailedQty: fail,
        acceptedQty: acc,
        rejectedQty: rej,
        itemQcStatus: qcSt,
        rejectionReason: it.rejectionReason || (rej > 0 ? 'Quality defect identified during intake inspection' : undefined),
        rejectionCategory: it.rejectionCategory || (rej > 0 ? 'Defective' : undefined),
        qualityRemarks: it.qualityRemarks || (acc > 0 ? 'Tested as per ISO quality control inspection checklist.' : ''),
        inspectorName: it.inspectorName || grn.qcInspector || 'Dinesh Kumar (QA Lead)',
        inspectionDate: it.inspectionDate || grn.grnDate.slice(0, 10),
        quarantineLocation: it.quarantineLocation || 'Quarantine Zone - Bay Q3',
      };
    });
  });

  const [activeTabKey, setActiveTabKey] = useState<'INSPECTION' | 'SUMMARY' | 'HISTORY'>('INSPECTION');
  const [overallRemarks, setOverallRemarks] = useState(grn.remarks || '');
  const [currentInspector, setCurrentInspector] = useState(grn.qcInspector || 'Dinesh Kumar (QA Lead)');

  // Dynamic Totals across all lines
  const totalReceived = items.reduce((sum, it) => sum + (it.receivedQty || 0), 0);
  const totalInspected = items.reduce((sum, it) => sum + (it.inspectedQty || 0), 0);
  const totalQcPassed = items.reduce((sum, it) => sum + (it.qcPassedQty || 0), 0);
  const totalQcFailed = items.reduce((sum, it) => sum + (it.qcFailedQty || 0), 0);
  const totalAccepted = items.reduce((sum, it) => sum + (it.acceptedQty || 0), 0);
  const totalRejected = items.reduce((sum, it) => sum + (it.rejectedQty || 0), 0);
  const pendingInspection = Math.max(0, totalReceived - totalInspected);

  // Derive Overall QC Status
  const derivedQcStatus: QcStatusType =
    totalRejected > 0 && totalAccepted > 0
      ? 'Partially Passed'
      : totalRejected > 0 && totalAccepted === 0
      ? 'QC Failed'
      : totalInspected === totalReceived
      ? 'QC Passed'
      : totalInspected > 0
      ? 'QC In Progress'
      : 'QC Pending';

  // Handler to update product inspection line
  const handleUpdateItem = (index: number, updates: Partial<GrnItemLine>) => {
    setItems((prev) => {
      const next = [...prev];
      const target = { ...next[index], ...updates };

      // Auto-validate calculation
      const rec = target.receivedQty || 0;
      const passed = target.qcPassedQty ?? 0;
      const failed = target.qcFailedQty ?? 0;
      const inspected = passed + failed;

      target.inspectedQty = inspected;
      target.acceptedQty = passed;
      target.rejectedQty = failed;

      if (failed > 0 && passed > 0) {
        target.itemQcStatus = 'Partially Passed';
      } else if (failed > 0 && passed === 0) {
        target.itemQcStatus = 'QC Failed';
      } else if (inspected >= rec && failed === 0) {
        target.itemQcStatus = 'QC Passed';
      } else if (inspected > 0) {
        target.itemQcStatus = 'QC In Progress';
      } else {
        target.itemQcStatus = 'QC Pending';
      }

      next[index] = target;
      return next;
    });
  };

  // Commit QC Workflow (Submit / Verify / Approve / Reject)
  const handleCommitQc = (action: 'QC Submitted' | 'QC Verified' | 'QC Approved' | 'QC Rejected') => {
    // 1. Validation check
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const rec = it.receivedQty || 0;
      const insp = (it.qcPassedQty || 0) + (it.qcFailedQty || 0);

      if (insp > rec) {
        message.error(`Product "${it.productName}": Inspected quantity (${insp}) cannot exceed received quantity (${rec}).`);
        return;
      }
      if (it.qcFailedQty && it.qcFailedQty > 0 && !it.rejectionReason?.trim()) {
        message.error(`Product "${it.productName}": Please enter a mandatory rejection reason for ${it.qcFailedQty} failed units.`);
        return;
      }
    }

    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const auditEntry = {
      id: `qc-audit-${Date.now()}`,
      action,
      performedBy: currentInspector,
      role: action === 'QC Approved' ? 'Quality Control Director' : 'Senior QA Inspector',
      timestamp: now,
      status: action === 'QC Rejected' ? ('Rejected' as QcStatusType) : derivedQcStatus,
      remarks: overallRemarks || `Action "${action}" processed with Passed: ${totalQcPassed}, Failed: ${totalQcFailed} units.`,
    };

    const updatedGrn: GrnInspectionRecord = {
      ...grn,
      items,
      qcStatus: action === 'QC Rejected' ? 'Rejected' : derivedQcStatus,
      status: action === 'QC Approved' ? 'Approved' : grn.status,
      qcInspector: currentInspector,
      qcInspectionDate: now.slice(0, 10),
      remarks: overallRemarks,
      qcAuditHistory: [auditEntry, ...(grn.qcAuditHistory || [])],
      // Available stock is strictly the accepted quantity
      subtotal: totalAccepted * (items[0]?.costPrice || 45000),
      netPayableAmount: totalAccepted * (items[0]?.costPrice || 45000) * 1.18,
    };

    onSaveQc(updatedGrn);
    message.success(`Quality Control ${action} successfully! Status updated to "${updatedGrn.qcStatus}".`);
    onClose();
  };

  const inspectionColumns = [
    {
      title: 'Product Information',
      key: 'product',
      width: 230,
      render: (_: any, r: GrnItemLine) => (
        <div>
          <div style={{ fontWeight: 800, color: '#1E1B4B', fontSize: 13 }}>{r.productName}</div>
          <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
            SKU: <strong style={{ color: '#5421A8' }}>{r.sku || 'SKU-GEN'}</strong> &bull; Brand: {r.brand || 'Std'}
          </div>
          <div style={{ fontSize: 10.5, color: '#94A3B8' }}>
            Category: {r.category || 'Industrial Consumables'} &bull; HSN: {r.hsnCode || '8483'}
          </div>
        </div>
      ),
    },
    {
      title: 'Received',
      dataIndex: 'receivedQty',
      key: 'receivedQty',
      width: 85,
      align: 'center' as const,
      render: (val: number) => <Tag color="blue" style={{ fontWeight: 800, fontSize: 12 }}>{val}</Tag>,
    },
    {
      title: 'QC Passed Qty',
      key: 'qcPassedQty',
      width: 115,
      render: (_: any, r: GrnItemLine, idx: number) => (
        <InputNumber
          min={0}
          max={r.receivedQty || 100}
          value={r.qcPassedQty}
          style={{ width: '100%', borderColor: '#10B981', fontWeight: 700 }}
          onChange={(val) => {
            const passed = Number(val) || 0;
            const rec = r.receivedQty || 0;
            const failed = Math.max(0, rec - passed);
            handleUpdateItem(idx, { qcPassedQty: passed, qcFailedQty: failed });
          }}
        />
      ),
    },
    {
      title: 'QC Failed Qty',
      key: 'qcFailedQty',
      width: 115,
      render: (_: any, r: GrnItemLine, idx: number) => (
        <InputNumber
          min={0}
          max={r.receivedQty || 100}
          value={r.qcFailedQty}
          style={{ width: '100%', borderColor: r.qcFailedQty && r.qcFailedQty > 0 ? '#EF4444' : '#E2E8F0', fontWeight: 700 }}
          onChange={(val) => {
            const failed = Number(val) || 0;
            const rec = r.receivedQty || 0;
            const passed = Math.max(0, rec - failed);
            handleUpdateItem(idx, { qcFailedQty: failed, qcPassedQty: passed });
          }}
        />
      ),
    },
    {
      title: 'QC Status',
      key: 'status',
      width: 125,
      align: 'center' as const,
      render: (_: any, r: GrnItemLine) => {
        const st = r.itemQcStatus || 'QC Passed';
        let color = 'default';
        if (st === 'QC Passed') color = 'success';
        else if (st === 'Partially Passed') color = 'warning';
        else if (st === 'QC Failed' || st === 'Rejected') color = 'error';
        else if (st === 'QC In Progress') color = 'processing';
        return <Tag color={color} style={{ fontWeight: 700, borderRadius: 6 }}>{st}</Tag>;
      },
    },
    {
      title: 'Rejection Reason & Defect Type',
      key: 'rejectionReason',
      width: 220,
      render: (_: any, r: GrnItemLine, idx: number) => {
        const hasFailures = (r.qcFailedQty || 0) > 0;
        return (
          <Space orientation="vertical" size={4} style={{ width: '100%' }}>
            <Select
              size="small"
              placeholder="Defect Category"
              value={r.rejectionCategory}
              disabled={!hasFailures}
              style={{ width: '100%' }}
              onChange={(val) => handleUpdateItem(idx, { rejectionCategory: val })}
              options={[
                { value: 'Damaged', label: '🔴 Damaged in Transit' },
                { value: 'Defective', label: '⚠️ Manufacturing Defect' },
                { value: 'Wrong Specification', label: '📐 Wrong Specification' },
                { value: 'Expired', label: '⌛ Expired / Past Date' },
                { value: 'Poor Quality', label: '🔍 Substandard Quality' },
                { value: 'Packaging Torn', label: '📦 Packaging Torn' },
              ]}
            />
            <Input
              size="small"
              placeholder={hasFailures ? 'Mandatory reason for rejection...' : 'Optional QC notes'}
              value={r.rejectionReason}
              onChange={(e) => handleUpdateItem(idx, { rejectionReason: e.target.value })}
              style={{ borderColor: hasFailures && !r.rejectionReason ? '#EF4444' : undefined }}
            />
          </Space>
        );
      },
    },
    {
      title: 'Quarantine / Warehouse Bay',
      key: 'quarantine',
      width: 160,
      render: (_: any, r: GrnItemLine, idx: number) => (
        <div style={{ fontSize: 11.5 }}>
          {r.qcFailedQty && r.qcFailedQty > 0 ? (
            <div style={{ color: '#DC2626', fontWeight: 700 }}>
              <span>Quarantine: </span>
              <Input
                size="small"
                value={r.quarantineLocation}
                onChange={(e) => handleUpdateItem(idx, { quarantineLocation: e.target.value })}
                style={{ width: 130, marginTop: 2, fontSize: 11 }}
              />
            </div>
          ) : (
            <div style={{ color: '#16A34A', fontWeight: 600 }}>
              Main Warehouse Live Bay
            </div>
          )}
        </div>
      ),
    },
  ];

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: '#2563EB',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
              }}
            >
              <ShieldCheck size={22} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16, color: '#0F172A' }}>
                Quality Control (QC) Inspection – {grn.grnNumber}
              </div>
              <div style={{ fontSize: 11.5, color: '#64748B' }}>
                Ref PO: <strong style={{ color: '#5421A8' }}>{grn.poNumber}</strong> &bull; Supplier: <strong>{grn.supplierName}</strong> &bull; Warehouse: {grn.warehouseName}
              </div>
            </div>
          </div>
          <Tag
            color={
              derivedQcStatus === 'QC Passed'
                ? 'success'
                : (derivedQcStatus as string) === 'QC Failed' || (derivedQcStatus as string) === 'Rejected'
                ? 'error'
                : 'warning'
            }
            style={{ fontSize: 12, fontWeight: 800, padding: '4px 10px', borderRadius: 8 }}
          >
            {derivedQcStatus}
          </Tag>
        </div>
      }
      open={open}
      onCancel={onClose}
      width={1120}
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 12, color: '#64748B', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>Inspector:</span>
            <Input
              size="small"
              value={currentInspector}
              onChange={(e) => setCurrentInspector(e.target.value)}
              style={{ width: 200, fontWeight: 600 }}
              prefix={<User size={12} color="#64748B" />}
            />
          </div>
          <Space>
            <Button onClick={onClose} style={{ borderRadius: 8 }}>
              Close
            </Button>
            <Button
              danger
              onClick={() => handleCommitQc('QC Rejected')}
              style={{ borderRadius: 8, fontWeight: 700 }}
            >
              Reject Entire Shipment
            </Button>
            <Button
              onClick={() => handleCommitQc('QC Submitted')}
              style={{ borderRadius: 8, fontWeight: 700, borderColor: '#2563EB', color: '#2563EB' }}
            >
              Submit QC Results
            </Button>
            <Button
              onClick={() => handleCommitQc('QC Verified')}
              style={{ borderRadius: 8, fontWeight: 700, borderColor: '#059669', color: '#059669' }}
            >
              Verify QC
            </Button>
            <Button
              type="primary"
              onClick={() => handleCommitQc('QC Approved')}
              style={{
                borderRadius: 8,
                fontWeight: 700,
                background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                borderColor: '#059669',
              }}
            >
              Approve QC & Release Accepted Stock
            </Button>
          </Space>
        </div>
      }
    >
      {/* 1. QC Executive Summary Matrix (Requirement 6) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(6, 1fr)',
          gap: 12,
          marginBottom: 16,
          marginTop: 10,
        }}
      >
        <div style={{ background: '#F8FAFC', padding: '10px 12px', borderRadius: 10, border: '1px solid #E2E8F0', textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>Total Received</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#0F172A' }}>{totalReceived}</div>
        </div>
        <div style={{ background: '#EFF6FF', padding: '10px 12px', borderRadius: 10, border: '1px solid #BFDBFE', textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: '#1D4ED8', fontWeight: 600 }}>Total Inspected</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#1E40AF' }}>{totalInspected}</div>
        </div>
        <div style={{ background: '#ECFDF5', padding: '10px 12px', borderRadius: 10, border: '1px solid #A7F3D0', textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: '#047857', fontWeight: 600 }}>QC Passed Qty</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#065F46' }}>{totalQcPassed}</div>
        </div>
        <div style={{ background: '#FEF2F2', padding: '10px 12px', borderRadius: 10, border: '1px solid #FECACA', textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: '#B91C1C', fontWeight: 600 }}>QC Failed Qty</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#991B1B' }}>{totalQcFailed}</div>
        </div>
        <div style={{ background: '#F0FDF4', padding: '10px 12px', borderRadius: 10, border: '1px solid #BBF7D0', textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: '#15803D', fontWeight: 600 }}>Accepted (In Stock)</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#166534' }}>{totalAccepted}</div>
        </div>
        <div style={{ background: '#FFFBEB', padding: '10px 12px', borderRadius: 10, border: '1px solid #FDE68A', textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: '#B45309', fontWeight: 600 }}>Pending Inspection</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#92400E' }}>{pendingInspection}</div>
        </div>
      </div>

      {totalQcFailed > 0 && (
        <Alert
          type="warning"
          showIcon
          message={
            <div style={{ fontWeight: 700, fontSize: 12.5 }}>
              Quarantine Active: {totalQcFailed} units failed quality control inspection and are strictly segregated from available inventory.
            </div>
          }
          description="These units will not be posted to available stock and can be processed for supplier return or debit note adjustment."
          style={{ marginBottom: 14, borderRadius: 8 }}
        />
      )}

      {/* Tabs: Product Inspection Table, Inspection Details & Remarks, Audit History */}
      <Tabs
        activeKey={activeTabKey}
        onChange={(k) => setActiveTabKey(k as any)}
        items={[
          {
            key: 'INSPECTION',
            label: (
              <span style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={14} /> Product Inspection Table ({items.length})
              </span>
            ),
            children: (
              <div>
                <Table
                  dataSource={items}
                  columns={inspectionColumns}
                  rowKey={(r) => r.productId || r.productName}
                  pagination={false}
                  size="small"
                  bordered
                />

                <div style={{ marginTop: 14 }}>
                  <div style={{ fontWeight: 700, fontSize: 12.5, color: '#1E293B', marginBottom: 6 }}>
                    Overall Inspection Remarks & Quality Observations
                  </div>
                  <Input.TextArea
                    rows={2}
                    value={overallRemarks}
                    onChange={(e) => setOverallRemarks(e.target.value)}
                    placeholder="Enter overall QA/QC remarks, testing parameters, environmental conditions, and authorization notes..."
                  />
                </div>
              </div>
            ),
          },
          {
            key: 'SUMMARY',
            label: (
              <span style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <FileText size={14} /> QC Summary & Warehouse Allocation
              </span>
            ),
            children: (
              <div style={{ padding: '8px 4px' }}>
                <Row gutter={16}>
                  <Col span={12}>
                    <div style={{ background: '#F8FAFC', padding: 14, borderRadius: 10, border: '1px solid #E2E8F0' }}>
                      <div style={{ fontWeight: 700, color: '#16A34A', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                        <CheckCircle size={16} /> QC Passed Workflow (Accepted Stock)
                      </div>
                      <div style={{ fontSize: 12, color: '#475569', lineHeight: 1.6 }}>
                        • <strong>{totalAccepted} units</strong> cleared all technical, dimensional and material tolerance tests.<br />
                        • Eligible for live inventory posting in <strong>{grn.warehouseName}</strong>.<br />
                        • GRN Accepted Quantity updated to <strong>{totalAccepted} units</strong>.<br />
                        • Only accepted units will be billable under Purchase Bills.
                      </div>
                    </div>
                  </Col>
                  <Col span={12}>
                    <div style={{ background: '#FEF2F2', padding: 14, borderRadius: 10, border: '1px solid #FECACA' }}>
                      <div style={{ fontWeight: 700, color: '#DC2626', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                        <XCircle size={16} /> QC Failed Workflow (Quarantined Rejections)
                      </div>
                      <div style={{ fontSize: 12, color: '#7F1D1D', lineHeight: 1.6 }}>
                        • <strong>{totalRejected} units</strong> flagged for defects or non-conformance.<br />
                        • Segregated in <strong>Quarantine Bay Q3</strong>; excluded from live sellable stock.<br />
                        • Eligible for Supplier Return / Purchase Return with automated Debit Note.<br />
                        • Supplier payable is NOT recognized for rejected quantities.
                      </div>
                    </div>
                  </Col>
                </Row>
              </div>
            ),
          },
          {
            key: 'HISTORY',
            label: (
              <span style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <History size={14} /> QC Audit History ({grn.qcAuditHistory?.length || 0})
              </span>
            ),
            children: (
              <div style={{ padding: '10px 0' }}>
                {grn.qcAuditHistory && grn.qcAuditHistory.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {grn.qcAuditHistory.map((h, i) => (
                      <div
                        key={h.id || i}
                        style={{
                          padding: '10px 14px',
                          borderRadius: 8,
                          background: '#F8FAFC',
                          border: '1px solid #E2E8F0',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, color: '#0F172A', fontSize: 12.5 }}>
                            {h.action} &bull; <span style={{ color: '#5421A8' }}>{h.performedBy}</span> ({h.role || 'QA'})
                          </div>
                          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>{h.remarks}</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <Tag color="purple">{h.status}</Tag>
                          <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 3 }}>{h.timestamp}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '24px 0', color: '#94A3B8', fontSize: 13 }}>
                    No audit records logged yet. Initial intake inspection in progress.
                  </div>
                )}
              </div>
            ),
          },
        ]}
      />
    </Modal>
  );
};
