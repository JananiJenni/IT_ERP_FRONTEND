import React, { useState } from 'react';
import {
  Modal,
  Table,
  Button,
  Tag,
  Row,
  Col,
  Space,
  Tooltip,
  Divider,
  Tabs,
  Badge,
  Card,
} from 'antd';
import {
  Building2,
  FileCheck,
  FileText,
  Truck,
  ShieldCheck,
  Percent,
  Receipt,
  Printer,
  BookOpen,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  XCircle,
  ExternalLink,
  MapPin,
  Phone,
  Mail,
  CreditCard,
  Package,
  Calendar,
  User,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GrnInspectionRecord, GrnItemLine, SupplierRecord } from '../mock/purchaseManagementStore';

interface GrnDetailComprehensiveModalProps {
  open: boolean;
  grn: GrnInspectionRecord | null;
  supplier?: SupplierRecord | null;
  onClose: () => void;
  onPrintLandscape: (grn: GrnInspectionRecord) => void;
  onOpenQcInspect: (grn: GrnInspectionRecord) => void;
}

export const GrnDetailComprehensiveModal: React.FC<GrnDetailComprehensiveModalProps> = ({
  open,
  grn,
  supplier,
  onClose,
  onPrintLandscape,
  onOpenQcInspect,
}) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<string>('PRODUCTS');

  if (!grn) return null;

  // Real or derived supplier data
  const supName = grn.supplierName || supplier?.supplierName || 'Siemens Industrial Automation Ltd';
  const supCode = supplier?.supplierCode || 'SUP-SIEMENS';
  const supId = supplier?.id || 'SUP-001';
  const supContact = supplier?.contactPerson || 'Harish Mehta';
  const supPhone = supplier?.phone || '+91 98401 99221';
  const supAltPhone = '+91 44 2831 9900';
  const supEmail = supplier?.email || 'b2b.orders@siemens-india.com';
  const supGstin = grn.supplierGstin || supplier?.gstin || '27AAACS1234F1Z8';
  const supPan = supplier?.pan || 'AAACS1234F';
  const supAddress = supplier?.address || 'Worli Technology Hub, Dr. Annie Besant Road';
  const supCity = supplier?.city || 'Mumbai';
  const supState = supplier?.state || 'Maharashtra';
  const supStateCode = supGstin ? supGstin.slice(0, 2) : '27';
  const supPin = supplier?.pincode || '400018';
  const supPaymentTerms = supplier?.paymentTerms || 'Net 30 Days';
  const supCreditDays = supplier?.creditPeriodDays || 30;
  const supType = supplier?.supplierType || 'Manufacturer';
  const supStatus = supplier?.status || 'Active';

  // Aggregate quantities
  const totalOrdered = grn.items.reduce((acc, it) => acc + (it.orderedQty || 0), 0);
  const totalReceived = grn.items.reduce((acc, it) => acc + (it.receivedQty ?? it.currentReceivedQty ?? it.orderedQty), 0);
  const totalAccepted = grn.items.reduce((acc, it) => acc + (it.acceptedQty || 0), 0);
  const totalRejected = grn.items.reduce((acc, it) => acc + (it.rejectedQty || 0), 0);
  const totalPending = Math.max(0, totalOrdered - totalReceived);
  const totalQcPassed = grn.items.reduce((acc, it) => acc + (it.qcPassedQty ?? it.acceptedQty ?? 0), 0);
  const totalQcFailed = grn.items.reduce((acc, it) => acc + (it.qcFailedQty ?? it.rejectedQty ?? 0), 0);

  // Financial computations
  const totalProductValue = grn.items.reduce((acc, it) => {
    const cost = it.costPrice || 45000;
    const qty = it.receivedQty ?? it.currentReceivedQty ?? it.orderedQty;
    return acc + qty * cost;
  }, 0);

  const totalDiscountAmount = grn.items.reduce((acc, it) => {
    const cost = it.costPrice || 45000;
    const qty = it.receivedQty ?? it.currentReceivedQty ?? it.orderedQty;
    const discPct = it.discountPercent || grn.discountPercentage || 5;
    return acc + (qty * cost * discPct) / 100;
  }, 0);

  const totalTaxable = totalProductValue - totalDiscountAmount;

  // Determine intra vs inter-state tax
  const isInterState = supStateCode !== '33'; // assuming TN company
  const gstRate = grn.items[0]?.gstRate || 18;
  const totalGst = (totalTaxable * gstRate) / 100;
  const totalCgst = isInterState ? 0 : totalGst / 2;
  const totalSgst = isInterState ? 0 : totalGst / 2;
  const totalIgst = isInterState ? totalGst : 0;
  const freight = grn.freightTransportation || 0;
  const grandTotal = totalTaxable + totalGst + freight;
  const acceptedValue = Math.round(totalAccepted * (totalTaxable / (totalReceived || 1)) * (1 + gstRate / 100));
  const rejectedValue = Math.round(totalRejected * (totalTaxable / (totalReceived || 1)) * (1 + gstRate / 100));
  const grniValue = acceptedValue; // Goods Received Not Invoiced until purchase bill posted

  // Product table columns (Requirement 4)
  const productColumns = [
    {
      title: 'Product Information',
      key: 'product',
      width: 240,
      render: (_: any, r: GrnItemLine) => (
        <div>
          <div style={{ fontWeight: 800, color: '#1E1B4B', fontSize: 13 }}>{r.productName}</div>
          <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
            SKU: <strong style={{ color: '#5421A8' }}>{r.sku || 'SKU-IND-01'}</strong> &bull; Brand: {r.brand || 'Std'}
          </div>
          <div style={{ fontSize: 10.5, color: '#94A3B8' }}>
            Category: {r.category || 'Industrial Consumables'} &bull; HSN: {r.hsnCode || '8483'} &bull; UOM: {r.uom || 'Pcs'}
          </div>
          {r.isSubstitutedOrAdditional && (
            <Tag color="gold" style={{ fontSize: 10, marginTop: 4, fontWeight: 700 }}>
              ★ Replacement / Substituted Delivery
            </Tag>
          )}
        </div>
      ),
    },
    {
      title: 'Qty Breakdown',
      key: 'qty',
      width: 190,
      render: (_: any, r: GrnItemLine) => {
        const rec = r.receivedQty ?? r.currentReceivedQty ?? r.orderedQty;
        const pend = Math.max(0, r.orderedQty - rec);
        return (
          <div style={{ fontSize: 11.5, lineHeight: 1.5 }}>
            <div>Ordered: <strong>{r.orderedQty}</strong> &bull; Recv: <strong style={{ color: '#2563EB' }}>{rec}</strong></div>
            <div>
              <span style={{ color: '#10B981', fontWeight: 700 }}>Accepted: {r.acceptedQty}</span>
              {r.rejectedQty > 0 && (
                <span style={{ color: '#EF4444', marginLeft: 8, fontWeight: 700 }}>
                  Rej: {r.rejectedQty}
                </span>
              )}
            </div>
            {pend > 0 ? (
              <div style={{ color: '#D97706', fontWeight: 600 }}>Pending: {pend} (Shortage)</div>
            ) : (
              <div style={{ color: '#059669', fontSize: 10.5 }}>✓ Fully Delivered</div>
            )}
          </div>
        );
      },
    },
    {
      title: 'Pricing & Landed Cost',
      key: 'pricing',
      width: 190,
      render: (_: any, r: GrnItemLine) => {
        const cost = r.costPrice || 45000;
        const disc = r.discountPercent || 5;
        const discounted = cost * (1 - disc / 100);
        const landed = Math.round(discounted * (1 + (r.gstRate || 18) / 100));
        return (
          <div style={{ fontSize: 11.5 }}>
            <div>Unit Cost: <strong>₹{cost.toLocaleString('en-IN')}</strong></div>
            <div style={{ color: '#059669' }}>Disc: {disc}% (₹{Math.round((cost * disc) / 100)})</div>
            <div style={{ fontWeight: 800, color: '#5421A8', marginTop: 2 }}>
              Landed: ₹{landed.toLocaleString('en-IN')}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Margin & Selling Price',
      key: 'margin',
      width: 180,
      render: (_: any, r: GrnItemLine) => {
        const cost = r.costPrice || 45000;
        const landed = Math.round(cost * 0.95 * 1.18);
        const sp = r.sellingPrice || Math.round(landed * 1.25);
        const profitPerUnit = sp - landed;
        const marginPct = sp > 0 ? ((profitPerUnit / sp) * 100).toFixed(1) : 'N/A';

        return (
          <div style={{ fontSize: 11.5 }}>
            <div>Exp. SP: <strong style={{ color: '#0F172A' }}>₹{sp.toLocaleString('en-IN')}</strong></div>
            <div>Profit: <strong style={{ color: '#16A34A' }}>₹{profitPerUnit.toLocaleString('en-IN')}</strong> / unit</div>
            <Tag color="cyan" style={{ fontWeight: 800, marginTop: 2 }}>
              Margin: {marginPct}%
            </Tag>
          </div>
        );
      },
    },
    {
      title: 'QC & Lot #',
      key: 'qc',
      width: 150,
      render: (_: any, r: GrnItemLine) => {
        const st = r.itemQcStatus || (r.rejectedQty > 0 ? 'QC Failed' : 'QC Passed');
        let col = 'default';
        if (st === 'QC Passed') col = 'success';
        else if (st === 'Partially Passed') col = 'warning';
        else if (st === 'QC Failed' || st === 'Rejected') col = 'error';

        return (
          <div style={{ fontSize: 11.5 }}>
            <Tag color={col} style={{ fontWeight: 700, borderRadius: 6 }}>{st}</Tag>
            <div style={{ fontSize: 10.5, color: '#64748B', marginTop: 3 }}>
              Lot: {r.batchNumber || grn.batchLotNumber}
            </div>
            {r.rejectionReason && (
              <div style={{ color: '#DC2626', fontSize: 10.5, marginTop: 2 }}>
                Reason: {r.rejectionReason}
              </div>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: '#2563EB',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
              }}
            >
              <FileCheck size={22} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 17, color: '#0F172A' }}>
                Goods Received Note (GRN) • {grn.grnNumber}
              </div>
              <div style={{ fontSize: 11.5, color: '#64748B' }}>
                Dated: {grn.grnDate} &bull; Warehouse: <strong>{grn.warehouseName}</strong> &bull; Status: <Tag color="blue" style={{ fontWeight: 700 }}>{grn.status}</Tag>
              </div>
            </div>
          </div>
          <Space>
            <Button
              icon={<ShieldCheck size={14} color="#2563EB" />}
              onClick={() => onOpenQcInspect(grn)}
              style={{ fontWeight: 700, borderColor: '#2563EB', color: '#2563EB' }}
            >
              QC Inspection
            </Button>
            <Button
              type="primary"
              icon={<Printer size={14} />}
              style={{ background: '#5421A8', borderColor: '#5421A8', fontWeight: 700 }}
              onClick={() => onPrintLandscape(grn)}
            >
              Print Landscape PDF
            </Button>
          </Space>
        </div>
      }
      open={open}
      onCancel={onClose}
      width={1240}
      footer={[
        <Button key="close" onClick={onClose} style={{ borderRadius: 8 }}>
          Close
        </Button>,
        <Button
          key="ledger"
          icon={<BookOpen size={14} />}
          onClick={() => {
            onClose();
            navigate(`/app/sales/purchase-bills?supplier=${encodeURIComponent(supName)}`);
          }}
          style={{ borderRadius: 8, borderColor: '#059669', color: '#059669', fontWeight: 700 }}
        >
          View Supplier Ledger
        </Button>,
        <Button
          key="qc"
          type="primary"
          icon={<ShieldCheck size={14} />}
          onClick={() => onOpenQcInspect(grn)}
          style={{ borderRadius: 8, background: '#2563EB', borderColor: '#2563EB', fontWeight: 700 }}
        >
          Open QC Review & Quarantine
        </Button>,
      ]}
    >
      {/* 1. Header Metrics Card Bar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 12,
          marginTop: 10,
          marginBottom: 16,
        }}
      >
        <div style={{ background: '#F8FAFC', padding: '10px 14px', borderRadius: 10, border: '1px solid #E2E8F0' }}>
          <div style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>Total Ordered Qty</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#0F172A' }}>{totalOrdered} Units</div>
        </div>
        <div style={{ background: '#EFF6FF', padding: '10px 14px', borderRadius: 10, border: '1px solid #BFDBFE' }}>
          <div style={{ fontSize: 11, color: '#1D4ED8', fontWeight: 600 }}>Actual Delivered Qty</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#1E40AF' }}>{totalReceived} Units</div>
        </div>
        <div style={{ background: '#ECFDF5', padding: '10px 14px', borderRadius: 10, border: '1px solid #A7F3D0' }}>
          <div style={{ fontSize: 11, color: '#047857', fontWeight: 600 }}>Accepted (Stocked)</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#065F46' }}>{totalAccepted} Units</div>
        </div>
        <div style={{ background: '#FEF2F2', padding: '10px 14px', borderRadius: 10, border: '1px solid #FECACA' }}>
          <div style={{ fontSize: 11, color: '#B91C1C', fontWeight: 600 }}>Rejected (Quarantine)</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#991B1B' }}>{totalRejected} Units</div>
        </div>
        <div style={{ background: '#FFFBEB', padding: '10px 14px', borderRadius: 10, border: '1px solid #FDE68A' }}>
          <div style={{ fontSize: 11, color: '#B45309', fontWeight: 600 }}>Pending PO Qty</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#92400E' }}>{totalPending} Units</div>
        </div>
      </div>

      {/* Structured Tabbed Layout to avoid overcrowding */}
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: 'PRODUCTS',
            label: <span style={{ fontWeight: 700 }}><Package size={14} style={{ display: 'inline', marginRight: 6 }} /> Product Details & Pricing</span>,
            children: (
              <div>
                <Table
                  dataSource={grn.items}
                  columns={productColumns}
                  rowKey={(r) => r.productId || r.productName}
                  pagination={false}
                  size="small"
                  bordered
                />

                {/* Section 5: PO vs Delivery Comparison Matrix */}
                <div style={{ marginTop: 16, background: '#FAF5FF', padding: '14px 16px', borderRadius: 10, border: '1px solid #E9D5FF' }}>
                  <div style={{ fontWeight: 800, color: '#581C87', fontSize: 13, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <TrendingUp size={16} /> Supplier Delivery vs Purchase Order Comparison
                  </div>
                  <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: '#F3E8FF', textAlign: 'left', color: '#6B21A8' }}>
                        <th style={{ padding: '6px 10px' }}>Product</th>
                        <th style={{ padding: '6px 10px', textAlign: 'right' }}>PO Ordered</th>
                        <th style={{ padding: '6px 10px', textAlign: 'right' }}>Actually Delivered</th>
                        <th style={{ padding: '6px 10px', textAlign: 'right' }}>Accepted</th>
                        <th style={{ padding: '6px 10px', textAlign: 'right' }}>Rejected / Damaged</th>
                        <th style={{ padding: '6px 10px', textAlign: 'right' }}>Pending PO Balance</th>
                        <th style={{ padding: '6px 10px', textAlign: 'center' }}>Delivery Variance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {grn.items.map((it, idx) => {
                        const rec = it.receivedQty ?? it.currentReceivedQty ?? it.orderedQty;
                        const pend = Math.max(0, it.orderedQty - rec);
                        return (
                          <tr key={idx} style={{ borderBottom: '1px solid #E9D5FF' }}>
                            <td style={{ padding: '8px 10px', fontWeight: 700 }}>{it.productName}</td>
                            <td style={{ padding: '8px 10px', textAlign: 'right' }}>{it.orderedQty}</td>
                            <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: '#2563EB' }}>{rec}</td>
                            <td style={{ padding: '8px 10px', textAlign: 'right', color: '#16A34A', fontWeight: 700 }}>{it.acceptedQty}</td>
                            <td style={{ padding: '8px 10px', textAlign: 'right', color: '#DC2626', fontWeight: 700 }}>{it.rejectedQty}</td>
                            <td style={{ padding: '8px 10px', textAlign: 'right', color: '#D97706', fontWeight: 700 }}>{pend}</td>
                            <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                              {rec < it.orderedQty ? (
                                <Tag color="warning">Shortage of {it.orderedQty - rec}</Tag>
                              ) : rec > it.orderedQty ? (
                                <Tag color="purple">Excess of {rec - it.orderedQty}</Tag>
                              ) : (
                                <Tag color="success">Exact Delivery (100%)</Tag>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ),
          },
          {
            key: 'SUPPLIER_PO',
            label: <span style={{ fontWeight: 700 }}><Building2 size={14} style={{ display: 'inline', marginRight: 6 }} /> Supplier & PO Reference</span>,
            children: (
              <Row gutter={16}>
                {/* 1. Supplier Information */}
                <Col span={12}>
                  <Card title={<div style={{ fontWeight: 800, color: '#1E1B4B' }}>Supplier Information</div>} size="small" bordered>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Supplier Name:</span>
                        <strong style={{ color: '#0F172A' }}>{supName}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Supplier Code & ID:</span>
                        <span><Tag color="purple">{supCode}</Tag> <span style={{ color: '#94A3B8' }}>({supId})</span></span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>GSTIN & PAN:</span>
                        <span style={{ fontFamily: 'monospace' }}>{supGstin} / {supPan}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Contact Person:</span>
                        <span>{supContact}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Phone & Email:</span>
                        <span>{supPhone} &bull; {supEmail}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Address:</span>
                        <span>{supAddress}, {supCity}, {supState} - {supPin} (State Code: {supStateCode})</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Payment Terms:</span>
                        <strong>{supPaymentTerms} ({supCreditDays} Days Credit)</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Supplier Type & Status:</span>
                        <span><Tag color="blue">{supType}</Tag> <Tag color="green">{supStatus}</Tag></span>
                      </div>
                    </div>
                  </Card>
                </Col>

                {/* 2. Purchase Order Information */}
                <Col span={12}>
                  <Card title={<div style={{ fontWeight: 800, color: '#1E1B4B' }}>Purchase Order Information</div>} size="small" bordered>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Purchase Order #:</span>
                        <Tag color="geekblue" style={{ fontWeight: 800, cursor: 'pointer' }} onClick={() => navigate('/app/sales/purchase-orders')}>
                          {grn.poNumber} <ExternalLink size={10} style={{ display: 'inline', marginLeft: 4 }} />
                        </Tag>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>PO Date:</span>
                        <span>{grn.poDate || grn.grnDate.slice(0, 10)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Ordered & Approved By:</span>
                        <span>P. Balasubramanian (VP Operations)</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Delivery Warehouse:</span>
                        <strong>{grn.warehouseName}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Delivery Challan #:</span>
                        <strong style={{ color: '#5421A8' }}>{grn.supplierDeliveryChallan}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Transporter & Vehicle:</span>
                        <span>{grn.transporterName || 'VRL Logistics Ltd'} ({grn.vehicleNumber || 'TN 09 BX 4410'})</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>E-Way Bill & LR:</span>
                        <span style={{ fontFamily: 'monospace' }}>{grn.eWayBillNumber || 'EWB-3310-9944-12'}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Batch / Lot Tracking:</span>
                        <strong style={{ fontFamily: 'monospace' }}>{grn.batchLotNumber}</strong>
                      </div>
                    </div>
                  </Card>
                </Col>
              </Row>
            ),
          },
          {
            key: 'FINANCIALS',
            label: <span style={{ fontWeight: 700 }}><Receipt size={14} style={{ display: 'inline', marginRight: 6 }} /> Financials & GST Summary</span>,
            children: (
              <Row gutter={16}>
                {/* Section 7: Complete GST Breakdown */}
                <Col span={12}>
                  <div style={{ background: '#F8FAFC', padding: 14, borderRadius: 10, border: '1px solid #E2E8F0', height: '100%' }}>
                    <div style={{ fontWeight: 800, color: '#0F172A', fontSize: 13, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Percent size={16} color="#2563EB" /> Complete GST & Taxation Breakdown
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Tax Classification:</span>
                        <Tag color={isInterState ? 'volcano' : 'green'} style={{ fontWeight: 700 }}>
                          {isInterState ? 'INTER-STATE (IGST)' : 'INTRA-STATE (CGST + SGST)'}
                        </Tag>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Total Taxable Value:</span>
                        <strong style={{ color: '#0F172A' }}>₹{totalTaxable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>GST Rate Applied:</span>
                        <span>{gstRate}%</span>
                      </div>
                      {!isInterState ? (
                        <>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: '#64748B' }}>CGST ({gstRate / 2}%):</span>
                            <span>₹{totalCgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: '#64748B' }}>SGST ({gstRate / 2}%):</span>
                            <span>₹{totalSgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                          </div>
                        </>
                      ) : (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: '#64748B' }}>IGST ({gstRate}%):</span>
                          <span>₹{totalIgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                      )}
                      <Divider style={{ margin: '6px 0' }} />
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 800, color: '#2563EB' }}>
                        <span>Total GST Amount:</span>
                        <span>₹{totalGst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>
                </Col>

                {/* Section 9: Executive Financial Summary */}
                <Col span={12}>
                  <div style={{ background: '#F8FAFC', padding: 14, borderRadius: 10, border: '1px solid #E2E8F0', height: '100%' }}>
                    <div style={{ fontWeight: 800, color: '#0F172A', fontSize: 13, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Receipt size={16} color="#5421A8" /> Executive Financial Summary
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Gross Product Value:</span>
                        <span>₹{totalProductValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Total Discounts Deducted:</span>
                        <span style={{ color: '#16A34A', fontWeight: 700 }}>- ₹{totalDiscountAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Net Taxable Goods Value:</span>
                        <strong>₹{totalTaxable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>Accepted Goods Value:</span>
                        <span style={{ color: '#16A34A', fontWeight: 700 }}>₹{acceptedValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      {totalRejected > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: '#64748B' }}>Rejected Goods Value (Debit Note):</span>
                          <span style={{ color: '#DC2626', fontWeight: 700 }}>₹{rejectedValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748B' }}>GRNI (Goods Received Not Invoiced):</span>
                        <Tag color="cyan" style={{ fontWeight: 800 }}>₹{grniValue.toLocaleString('en-IN')}</Tag>
                      </div>
                      <Divider style={{ margin: '6px 0' }} />
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 800, color: '#5421A8' }}>
                        <span>Total GRN Value:</span>
                        <span>₹{grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>
                </Col>
              </Row>
            ),
          },
          {
            key: 'OUTSTANDING',
            label: <span style={{ fontWeight: 700 }}><CreditCard size={14} style={{ display: 'inline', marginRight: 6 }} /> Supplier Outstanding & Ledger</span>,
            children: (
              <div>
                {/* Section 10: Supplier Outstanding and Purchase History */}
                <div style={{ background: '#F0FDF4', padding: '16px 18px', borderRadius: 10, border: '1px solid #BBF7D0', marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <div style={{ fontWeight: 800, color: '#14532D', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Building2 size={16} /> Supplier Financial Position & Running Outstanding
                    </div>
                    <Button
                      size="small"
                      type="primary"
                      onClick={() => {
                        onClose();
                        navigate(`/app/sales/purchase-bills?supplier=${encodeURIComponent(supName)}`);
                      }}
                      style={{ background: '#15803D', borderColor: '#15803D', fontWeight: 700 }}
                    >
                      Open Live Supplier Ledger →
                    </Button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                    <div style={{ background: '#FFFFFF', padding: 10, borderRadius: 8, border: '1px solid #DCFCE7' }}>
                      <div style={{ fontSize: 11, color: '#64748B' }}>Total Approved Bills</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#0F172A' }}>₹{(supplier?.totalSpend || 3250000).toLocaleString('en-IN')}</div>
                    </div>
                    <div style={{ background: '#FFFFFF', padding: 10, borderRadius: 8, border: '1px solid #DCFCE7' }}>
                      <div style={{ fontSize: 11, color: '#64748B' }}>Total Paid to Supplier</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#16A34A' }}>₹{((supplier?.totalSpend || 3250000) - (supplier?.outstandingBalance || 580000)).toLocaleString('en-IN')}</div>
                    </div>
                    <div style={{ background: '#FFFFFF', padding: 10, borderRadius: 8, border: '1px solid #DCFCE7' }}>
                      <div style={{ fontSize: 11, color: '#64748B' }}>Outstanding Payable</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#DC2626' }}>₹{(supplier?.outstandingBalance || 580000).toLocaleString('en-IN')}</div>
                    </div>
                    <div style={{ background: '#FFFFFF', padding: 10, borderRadius: 8, border: '1px solid #DCFCE7' }}>
                      <div style={{ fontSize: 11, color: '#64748B' }}>Unbilled GRN (GRNI)</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#2563EB' }}>₹{grniValue.toLocaleString('en-IN')}</div>
                    </div>
                  </div>
                  <div style={{ marginTop: 8, fontSize: 11, color: '#15803D' }}>
                    Note: Creating or approving a GRN updates warehouse stock and GRNI accrual. Official supplier payable is only recognized after Purchase Bill 3-way matching and authorization.
                  </div>
                </div>
              </div>
            ),
          },
        ]}
      />
    </Modal>
  );
};
