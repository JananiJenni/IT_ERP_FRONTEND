import React, { useRef } from 'react';
import { Modal, Button, Tag, Divider, Row, Col, Table, message } from 'antd';
import {
  Printer,
  Download,
  Building2,
  CheckCircle,
  FileCheck,
  ShieldCheck,
  Receipt,
  AlertTriangle,
  BadgePercent,
  Calendar,
  Layers,
  FileSpreadsheet,
} from 'lucide-react';
import { GrnInspectionRecord } from '../mock/purchaseManagementStore';

interface GrnLandscapePrintModalProps {
  open: boolean;
  onClose: () => void;
  grn: GrnInspectionRecord | null;
}

export const GrnLandscapePrintModal: React.FC<GrnLandscapePrintModalProps> = ({
  open,
  onClose,
  grn,
}) => {
  const printContainerRef = useRef<HTMLDivElement>(null);

  if (!grn) return null;

  const item = grn.items[0] || ({} as any);
  const recQty = item.receivedQty ?? item.currentReceivedQty ?? 1;
  const cost = item.costPrice || (grn.invoiceAmount ? Math.round(grn.invoiceAmount / (recQty || 1)) : 45000);
  const discPct = grn.discountPercentage || item.discountPercent || 0;
  const gstRate = item.gstRate || 18;
  const marginPct = item.marginPercent || 20;

  // Calculation of GST breakdown
  const grossVal = recQty * cost;
  const discAmt = Math.round((grossVal * discPct) / 100);
  const taxableVal = Math.max(0, grossVal - discAmt);
  const isIntraState = true; // CGST + SGST
  const cgstAmt = isIntraState ? Math.round((taxableVal * (gstRate / 2)) / 100) : 0;
  const sgstAmt = isIntraState ? Math.round((taxableVal * (gstRate / 2)) / 100) : 0;
  const igstAmt = !isIntraState ? Math.round((taxableVal * gstRate) / 100) : 0;
  const totalGst = cgstAmt + sgstAmt + igstAmt;
  const netPayable = taxableVal + totalGst;

  // MRP / Recommended Selling Price
  const discountedCost = cost * (1 - discPct / 100);
  const costWithGst = discountedCost * (1 + gstRate / 100);
  const calculatedMrp = item.sellingPrice || Math.round(costWithGst * (1 + marginPct / 100));

  const handlePrint = () => {
    const printContent = printContainerRef.current;
    if (!printContent) {
      window.print();
      return;
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>GRN_${grn.grnNumber}_Landscape</title>
          <style>
            @page {
              size: A4 landscape;
              margin: 10mm;
            }
            body {
              font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
              color: #0F172A;
              margin: 0;
              padding: 10px;
              font-size: 11px;
              background: #FFFFFF;
            }
            .header-table {
              width: 100%;
              border-bottom: 2px solid #5421A8;
              padding-bottom: 8px;
              margin-bottom: 12px;
            }
            .brand-title {
              font-size: 20px;
              font-weight: 900;
              color: #5421A8;
              letter-spacing: -0.5px;
            }
            .grn-badge {
              display: inline-block;
              background: #F3EEFF;
              color: #5421A8;
              font-weight: 800;
              padding: 4px 10px;
              border-radius: 6px;
              border: 1px solid #D6BBFB;
              font-size: 13px;
            }
            .meta-grid {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 12px;
            }
            .meta-grid td {
              padding: 5px 8px;
              border: 1px solid #E2E8F0;
              font-size: 10.5px;
            }
            .meta-label {
              background: #F8FAFC;
              font-weight: 700;
              color: #475569;
              width: 14%;
            }
            .meta-value {
              font-weight: 600;
              color: #0F172A;
              width: 20%;
            }
            .items-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 12px;
            }
            .items-table th {
              background: #5421A8;
              color: #FFFFFF;
              font-weight: 700;
              font-size: 10px;
              padding: 6px 8px;
              text-align: left;
              border: 1px solid #4318FF;
              text-transform: uppercase;
            }
            .items-table td {
              padding: 6px 8px;
              border: 1px solid #CBD5E1;
              font-size: 10.5px;
            }
            .summary-table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 8px;
            }
            .summary-table td {
              padding: 4px 8px;
            }
            .total-cell {
              background: #F3EEFF;
              font-weight: 800;
              color: #5421A8;
              font-size: 12px;
            }
            .qc-pass-box {
              border: 1px solid #BBF7D0;
              background: #F0FDF4;
              color: #166534;
              padding: 8px;
              border-radius: 6px;
              font-size: 10.5px;
            }
            .debit-note-box {
              border: 1px solid #FECACA;
              background: #FEF2F2;
              color: #991B1B;
              padding: 8px;
              border-radius: 6px;
              font-size: 10.5px;
            }
            .footer-sign {
              margin-top: 25px;
              display: flex;
              justify-content: space-between;
              padding-top: 15px;
              border-top: 1px dashed #CBD5E1;
            }
            .sign-box {
              width: 180px;
              text-align: center;
              border-top: 1px solid #64748B;
              padding-top: 4px;
              font-size: 10px;
              color: #475569;
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      width={1000}
      title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#5421A8', fontWeight: 800 }}>
            <Printer size={18} />
            <span>Goods Received Note (GRN) Certificate • Landscape Download & Print</span>
          </div>
          <Tag color="purple" style={{ fontWeight: 700 }}>
            A4 Landscape Ready
          </Tag>
        </div>
      }
      footer={[
        <Button key="close" onClick={onClose}>
          Close
        </Button>,
        <Button
          key="download"
          type="primary"
          icon={<Download size={14} />}
          style={{ background: '#5421A8', borderColor: '#5421A8', fontWeight: 700 }}
          onClick={handlePrint}
        >
          Print / Download Landscape PDF
        </Button>,
      ]}
    >
      <div style={{ maxHeight: '72vh', overflowY: 'auto', padding: '10px 4px' }}>
        {/* Printable Landscape Sheet */}
        <div
          ref={printContainerRef}
          style={{
            background: '#FFFFFF',
            border: '1.5px solid #E2E8F0',
            borderRadius: 12,
            padding: 24,
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.05)',
            boxSizing: 'border-box',
          }}
        >
          {/* Header Banner */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #5421A8', paddingBottom: 14, marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 20, fontWeight: 900, color: '#5421A8', letterSpacing: '-0.02em' }}>
                UNIVERSAL ENTERPRISE ERP &bull; INWARD WAREHOUSE LOGISTICS
              </div>
              <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                Goods Inward Receipt, Statutory GST Inspection, QC Verification & Certified Commercial Audit Slip
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 13, fontWeight: 900, color: '#5421A8', background: '#F3EEFF', padding: '4px 10px', borderRadius: 6, border: '1px solid #D6BBFB', display: 'inline-block' }}>
                {grn.grnNumber}
              </div>
              <div style={{ fontSize: 10.5, color: '#64748B', marginTop: 4 }}>
                GRN Date: <strong>{grn.grnDate}</strong>
              </div>
            </div>
          </div>

          {/* Metadata Matrix */}
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 14, fontSize: 11 }}>
            <tbody>
              <tr>
                <td style={{ background: '#F8FAFC', padding: '5px 8px', fontWeight: 700, color: '#475569', border: '1px solid #E2E8F0', width: '13%' }}>Reference PO #:</td>
                <td style={{ padding: '5px 8px', fontWeight: 800, color: '#5421A8', border: '1px solid #E2E8F0', width: '20%' }}>{grn.poNumber}</td>
                <td style={{ background: '#F8FAFC', padding: '5px 8px', fontWeight: 700, color: '#475569', border: '1px solid #E2E8F0', width: '13%' }}>Supplier / Vendor:</td>
                <td style={{ padding: '5px 8px', fontWeight: 700, color: '#0F172A', border: '1px solid #E2E8F0', width: '24%' }}>{grn.supplierName}</td>
                <td style={{ background: '#F8FAFC', padding: '5px 8px', fontWeight: 700, color: '#475569', border: '1px solid #E2E8F0', width: '14%' }}>Delivery Challan:</td>
                <td style={{ padding: '5px 8px', fontWeight: 600, color: '#0F172A', border: '1px solid #E2E8F0', width: '16%' }}>{grn.supplierDeliveryChallan}</td>
              </tr>
              <tr>
                <td style={{ background: '#F8FAFC', padding: '5px 8px', fontWeight: 700, color: '#475569', border: '1px solid #E2E8F0' }}>Intake Warehouse:</td>
                <td style={{ padding: '5px 8px', fontWeight: 600, color: '#0F172A', border: '1px solid #E2E8F0' }}>{grn.warehouseName}</td>
                <td style={{ background: '#F8FAFC', padding: '5px 8px', fontWeight: 700, color: '#475569', border: '1px solid #E2E8F0' }}>Supplier Bill #:</td>
                <td style={{ padding: '5px 8px', fontWeight: 800, color: '#1E3A8A', border: '1px solid #E2E8F0' }}>
                  {grn.supplierInvoiceNumber || `BILL-${grn.grnNumber.slice(-4)}`} &bull; ({grn.paymentType || 'Credit'} {grn.creditPeriodDays || 30}d)
                </td>
                <td style={{ background: '#F8FAFC', padding: '5px 8px', fontWeight: 700, color: '#475569', border: '1px solid #E2E8F0' }}>QA Inspector:</td>
                <td style={{ padding: '5px 8px', fontWeight: 600, color: '#0F172A', border: '1px solid #E2E8F0' }}>{grn.qcInspector}</td>
              </tr>
              <tr>
                <td style={{ background: '#F8FAFC', padding: '5px 8px', fontWeight: 700, color: '#475569', border: '1px solid #E2E8F0' }}>Batch / Lot #:</td>
                <td style={{ padding: '5px 8px', fontFamily: 'monospace', fontWeight: 700, color: '#0F172A', border: '1px solid #E2E8F0' }}>{grn.batchLotNumber}</td>
                <td style={{ background: '#F8FAFC', padding: '5px 8px', fontWeight: 700, color: '#475569', border: '1px solid #E2E8F0' }}>Inspection Status:</td>
                <td style={{ padding: '5px 8px', border: '1px solid #E2E8F0' }}>
                  <strong style={{ color: grn.qcStatus === 'QC Passed' ? '#16A34A' : '#DC2626' }}>{grn.qcStatus}</strong>
                </td>
                <td style={{ background: '#F8FAFC', padding: '5px 8px', fontWeight: 700, color: '#475569', border: '1px solid #E2E8F0' }}>Stock Status:</td>
                <td style={{ padding: '5px 8px', fontWeight: 700, color: '#16A34A', border: '1px solid #E2E8F0' }}>{grn.status}</td>
              </tr>
            </tbody>
          </table>

          {/* Full Line Items Landscape Table */}
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 14, fontSize: 10.5 }}>
            <thead>
              <tr style={{ background: '#5421A8', color: '#FFFFFF' }}>
                <th style={{ padding: '6px 8px', textAlign: 'left', border: '1px solid #4318FF' }}>#</th>
                <th style={{ padding: '6px 8px', textAlign: 'left', border: '1px solid #4318FF' }}>Product Name / Description</th>
                <th style={{ padding: '6px 8px', textAlign: 'left', border: '1px solid #4318FF' }}>Brand & Category</th>
                <th style={{ padding: '6px 8px', textAlign: 'center', border: '1px solid #4318FF' }}>Ordered</th>
                <th style={{ padding: '6px 8px', textAlign: 'center', border: '1px solid #4318FF' }}>Received</th>
                <th style={{ padding: '6px 8px', textAlign: 'center', border: '1px solid #4318FF' }}>Accepted (QC)</th>
                <th style={{ padding: '6px 8px', textAlign: 'center', border: '1px solid #4318FF' }}>Rejected</th>
                <th style={{ padding: '6px 8px', textAlign: 'right', border: '1px solid #4318FF' }}>Unit Cost (₹)</th>
                <th style={{ padding: '6px 8px', textAlign: 'center', border: '1px solid #4318FF' }}>Disc (%)</th>
                <th style={{ padding: '6px 8px', textAlign: 'center', border: '1px solid #4318FF' }}>GST (%)</th>
                <th style={{ padding: '6px 8px', textAlign: 'center', border: '1px solid #4318FF' }}>Margin (%)</th>
                <th style={{ padding: '6px 8px', textAlign: 'right', border: '1px solid #4318FF' }}>Rec. MRP (₹)</th>
                <th style={{ padding: '6px 8px', textAlign: 'right', border: '1px solid #4318FF' }}>Net Total (₹)</th>
              </tr>
            </thead>
            <tbody>
              {grn.items.map((it, idx) => {
                const itemRec = it.receivedQty ?? it.currentReceivedQty ?? 0;
                const itemCost = it.costPrice || cost;
                const itemDisc = it.discountPercent ?? discPct;
                const itemGst = it.gstRate ?? gstRate;
                const itemMargin = it.marginPercent ?? marginPct;
                const itemMrp = Math.round(itemCost * (1 - itemDisc / 100) * (1 + itemGst / 100) * (1 + itemMargin / 100));
                const itemTotal = it.itemTotal || Math.round(itemRec * itemCost * (1 - itemDisc / 100) * (1 + itemGst / 100));
                const isShortage = !it.isSubstitutedOrAdditional && it.orderedQty > 0 && itemRec < it.orderedQty;

                return (
                  <tr key={it.productId || idx} style={{ background: it.isSubstitutedOrAdditional ? '#FEFCE8' : idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF' }}>
                    <td style={{ padding: '6px 8px', textAlign: 'center', border: '1px solid #CBD5E1' }}>{idx + 1}</td>
                    <td style={{ padding: '6px 8px', border: '1px solid #CBD5E1', fontWeight: 700, color: '#1E1B4B' }}>
                      {it.productName || 'Industrial Consignment Package'}
                      <div style={{ fontSize: 9.5, color: '#64748B' }}>SKU: {it.sku || 'SKU-INW-01'}</div>
                      {it.isSubstitutedOrAdditional && (
                        <div style={{ fontSize: 9, color: '#B45309', fontWeight: 700 }}>
                          ★ Replacement: {it.substitutionReason || 'Delivered as substitute item'}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '6px 8px', border: '1px solid #CBD5E1' }}>
                      <div>{it.brand || 'Industrial Std'}</div>
                      <div style={{ fontSize: 9.5, color: '#64748B' }}>{it.category || 'Plant Spares / Materials'}</div>
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'center', border: '1px solid #CBD5E1', fontWeight: 700 }}>
                      {it.isSubstitutedOrAdditional ? '-' : it.orderedQty || 0}
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'center', border: '1px solid #CBD5E1', fontWeight: 800, color: isShortage ? '#D97706' : '#0F172A' }}>
                      {itemRec}
                      {isShortage && (
                        <div style={{ fontSize: 9, color: '#D97706', fontWeight: 700 }}>(-{(it.orderedQty || 0) - itemRec} Shortage)</div>
                      )}
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'center', border: '1px solid #CBD5E1', fontWeight: 800, color: '#16A34A' }}>
                      {it.acceptedQty || itemRec}
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'center', border: '1px solid #CBD5E1', fontWeight: 800, color: (it.rejectedQty || 0) > 0 ? '#DC2626' : '#94A3B8' }}>
                      {it.rejectedQty || 0}
                      {(it.rejectedQty || 0) > 0 && (
                        <div style={{ fontSize: 9, color: '#DC2626' }}>(Debit Note)</div>
                      )}
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', border: '1px solid #CBD5E1', fontWeight: 700 }}>
                      ₹{itemCost.toLocaleString('en-IN')}
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'center', border: '1px solid #CBD5E1', color: '#059669', fontWeight: 700 }}>
                      {itemDisc}%
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'center', border: '1px solid #CBD5E1', fontWeight: 700 }}>
                      {itemGst}%
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'center', border: '1px solid #CBD5E1', color: '#7544D6', fontWeight: 700 }}>
                      {itemMargin}%
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', border: '1px solid #CBD5E1', fontWeight: 800, color: '#0F172A' }}>
                      ₹{itemMrp.toLocaleString('en-IN')}
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', border: '1px solid #CBD5E1', fontWeight: 900, color: '#5421A8' }}>
                      ₹{itemTotal.toLocaleString('en-IN')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Landscape Bottom Grid: Quality Verification & Commercials */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 14 }}>
            {/* Left: Quality Inspection & Discrepancy Note */}
            <div>
              <div style={{ padding: 10, borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', marginBottom: 8 }}>
                <div style={{ fontWeight: 800, color: '#334155', fontSize: 11, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ShieldCheck size={14} color="#5421A8" />
                  <span>Quality Assurance & Receiving Inspection Notes</span>
                </div>
                <div style={{ fontSize: 10.5, color: '#64748B', lineHeight: 1.5 }}>
                  Consignment received against Supplier Delivery Challan <strong>{grn.supplierDeliveryChallan}</strong> and PO <strong>{grn.poNumber}</strong>. Physical goods verified for specifications, lot integrity, and factory seal.
                  {item.rejectedQty > 0 ? (
                    <div style={{ color: '#DC2626', fontWeight: 700, marginTop: 4 }}>
                      QC Alert: {item.rejectedQty} units rejected due to: {item.rejectionReason || 'Quality check deviation'}. Auto Debit Note generated.
                    </div>
                  ) : (
                    <div style={{ color: '#16A34A', fontWeight: 700, marginTop: 4 }}>
                      QC Passed: 100% of delivered units matched engineering tolerance and entered into live stock inventory.
                    </div>
                  )}
                </div>
              </div>

              {item.rejectedQty > 0 && (
                <div style={{ padding: 8, borderRadius: 6, background: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', fontSize: 10.5 }}>
                  <strong>Debit Note Issued:</strong> Value of ₹{Math.round(item.rejectedQty * cost * (1 - discPct / 100) * (1 + gstRate / 100)).toLocaleString('en-IN')} adjusted against supplier payable ledger.
                </div>
              )}
            </div>

            {/* Right: Commercials & Statutory Tax Table */}
            <div style={{ background: '#FAF8FE', padding: '10px 14px', borderRadius: 8, border: '1px solid #E9D5FF' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                <tbody>
                  <tr>
                    <td style={{ color: '#64748B', padding: '3px 0' }}>Gross Valuation (Received Qty x Cost):</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>₹{grossVal.toLocaleString('en-IN')}</td>
                  </tr>
                  <tr>
                    <td style={{ color: '#64748B', padding: '3px 0' }}>Negotiated Discount ({discPct}%):</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: '#059669' }}>-₹{discAmt.toLocaleString('en-IN')}</td>
                  </tr>
                  <tr>
                    <td style={{ color: '#64748B', padding: '3px 0' }}>Taxable Net Base Value:</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: '#0F172A' }}>₹{taxableVal.toLocaleString('en-IN')}</td>
                  </tr>
                  <tr>
                    <td style={{ color: '#64748B', padding: '3px 0' }}>CGST ({gstRate / 2}%):</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>₹{cgstAmt.toLocaleString('en-IN')}</td>
                  </tr>
                  <tr>
                    <td style={{ color: '#64748B', padding: '3px 0' }}>SGST ({gstRate / 2}%):</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>₹{sgstAmt.toLocaleString('en-IN')}</td>
                  </tr>
                  <tr style={{ borderTop: '1.5px solid #DDD6FE' }}>
                    <td style={{ padding: '6px 0', fontWeight: 900, color: '#5421A8', fontSize: 12.5 }}>Net Payable / Stock Inward Value:</td>
                    <td style={{ padding: '6px 0', textAlign: 'right', fontWeight: 900, color: '#5421A8', fontSize: 13 }}>₹{netPayable.toLocaleString('en-IN')}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Official Signature Blocks */}
          <div style={{ marginTop: 28, display: 'flex', justifyContent: 'space-between', paddingTop: 14, borderTop: '1px dashed #CBD5E1' }}>
            <div style={{ width: 180, textAlign: 'center', borderTop: '1px solid #475569', paddingTop: 4, fontSize: 10, color: '#475569' }}>
              <strong>Warehouse Store In-Charge</strong>
              <div>Material Receiving Gate 1</div>
            </div>
            <div style={{ width: 180, textAlign: 'center', borderTop: '1px solid #475569', paddingTop: 4, fontSize: 10, color: '#475569' }}>
              <strong>Quality Inspection Officer</strong>
              <div>{grn.qcInspector}</div>
            </div>
            <div style={{ width: 180, textAlign: 'center', borderTop: '1px solid #475569', paddingTop: 4, fontSize: 10, color: '#475569' }}>
              <strong>Commercial Accounts Approval</strong>
              <div>ERP Automated Audit Slip</div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
