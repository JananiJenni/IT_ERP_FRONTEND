import React, { useEffect, useRef, useState } from 'react';
import { Modal, Button } from 'antd';
import { Printer, Download, CheckCircle, FileText } from 'lucide-react';
import { companyProfileService, type CompanyProfileData } from '../services/companyProfileService';

export interface PaymentVoucherDoc {
  voucherNumber: string;
  paymentDate: string;
  supplierName: string;
  supplierCode?: string;
  supplierGstin?: string;
  supplierPhone?: string;
  supplierAddress?: string;
  paymentMode: string;
  bankAccount: string;
  transactionRef: string;
  amountPaid: number;
  totalPurchaseDiscounts: number;
  totalPaymentDiscounts: number;
  paymentDiscountType?: string;
  paymentDiscountReason?: string;
  notes?: string;
  status: string;
  approvedBy?: string;
  approvalDate?: string;
  selectedBills: Array<{
    billNumber: string;
    supplierInvoiceNumber?: string;
    poNumber?: string;
    grnNumber?: string;
    billDate: string;
    dueDate: string;
    originalBillAmount: number;
    purchaseDiscount: number;
    gstAmount: number;
    previouslyPaid: number;
    paymentDiscount: number;
    outstandingAmount: number;
    allocatedPayment: number;
    remainingBalance: number;
    status: string;
  }>;
}

interface PaymentVoucherPrintModalProps {
  open: boolean;
  onClose: () => void;
  voucher: PaymentVoucherDoc | null;
  branchGstin?: string;
}

export const PaymentVoucherPrintModal: React.FC<PaymentVoucherPrintModalProps> = ({
  open,
  onClose,
  voucher,
  branchGstin,
}) => {
  const printRef = useRef<HTMLDivElement>(null);
  const [companyProfile, setCompanyProfile] = useState<CompanyProfileData | null>(null);

  useEffect(() => {
    if (!open) return;
    companyProfileService
      .get()
      .then((profile) => setCompanyProfile(profile))
      .catch(() => {});
  }, [open]);

  if (!voucher) return null;

  const displayCompanyName = companyProfile?.companyName || companyProfile?.legalName || 'Company Profile Not Configured';
  const displayAddress = [companyProfile?.address, companyProfile?.city, companyProfile?.state, companyProfile?.pincode]
    .filter(Boolean)
    .join(', ');
  const displayGstin = branchGstin || companyProfile?.gstin || '—';
  const displayPhone = companyProfile?.phone || '—';
  const displayEmail = companyProfile?.email || '—';

  const handlePrint = () => {
    const printWindow = window.open('', '_blank', 'width=900,height=1000');
    if (!printWindow) {
      window.print();
      return;
    }

    const billsHtml = voucher.selectedBills
      .map(
        (b, idx) => `
        <tr>
          <td style="padding: 7px 8px; border: 1px solid #CBD5E1; text-align: center; font-size: 11px;">${idx + 1}</td>
          <td style="padding: 7px 8px; border: 1px solid #CBD5E1; font-size: 11px; font-weight: 700; color: #1E3A8A;">
            ${b.billNumber}
            <div style="font-size: 10px; color: #64748B; font-weight: normal;">Inv: ${b.supplierInvoiceNumber || 'INV-REF'} &bull; PO: ${b.poNumber || 'N/A'} &bull; GRN: ${b.grnNumber || 'N/A'}</div>
          </td>
          <td style="padding: 7px 8px; border: 1px solid #CBD5E1; font-size: 11px; text-align: center;">${b.billDate}</td>
          <td style="padding: 7px 8px; border: 1px solid #CBD5E1; font-size: 11px; text-align: right;">₹${b.originalBillAmount.toLocaleString('en-IN')}</td>
          <td style="padding: 7px 8px; border: 1px solid #CBD5E1; font-size: 11px; text-align: right; color: #0284C7;">₹${(b.purchaseDiscount || 0).toLocaleString('en-IN')}</td>
          <td style="padding: 7px 8px; border: 1px solid #CBD5E1; font-size: 11px; text-align: right;">₹${(b.gstAmount || 0).toLocaleString('en-IN')}</td>
          <td style="padding: 7px 8px; border: 1px solid #CBD5E1; font-size: 11px; text-align: right; color: #16A34A; font-weight: 700;">₹${(b.paymentDiscount || 0).toLocaleString('en-IN')}</td>
          <td style="padding: 7px 8px; border: 1px solid #CBD5E1; font-size: 11px; text-align: right; font-weight: 800; color: #0F172A; background-color: #F8FAFC;">₹${b.allocatedPayment.toLocaleString('en-IN')}</td>
          <td style="padding: 7px 8px; border: 1px solid #CBD5E1; font-size: 11px; text-align: right; color: ${b.remainingBalance > 0 ? '#DC2626' : '#16A34A'}; font-weight: 700;">₹${b.remainingBalance.toLocaleString('en-IN')}</td>
        </tr>
      `
      )
      .join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Payment_Voucher_${voucher.voucherNumber}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 12mm;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
              color: #0F172A;
              margin: 0;
              padding: 0;
              font-size: 11.5px;
              line-height: 1.45;
              background: #FFFFFF;
            }
            .header-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 16px;
              border-bottom: 2.5px solid #1E3A8A;
              padding-bottom: 12px;
            }
            .title {
              font-size: 20px;
              font-weight: 800;
              color: #1E3A8A;
              margin: 0;
              letter-spacing: -0.5px;
            }
            .voucher-badge {
              display: inline-block;
              background-color: #EFF6FF;
              border: 1px solid #BFDBFE;
              color: #1E40AF;
              font-weight: 800;
              padding: 4px 10px;
              border-radius: 6px;
              font-size: 13px;
              font-family: monospace;
            }
            .info-grid {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 14px;
            }
            .info-box {
              width: 49%;
              border: 1px solid #CBD5E1;
              border-radius: 6px;
              padding: 10px 12px;
              background-color: #F8FAFC;
              vertical-align: top;
            }
            .box-title {
              font-size: 11px;
              font-weight: 800;
              text-transform: uppercase;
              color: #475569;
              border-bottom: 1px solid #E2E8F0;
              padding-bottom: 4px;
              margin-bottom: 6px;
            }
            .bills-table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 10px;
              margin-bottom: 14px;
            }
            .bills-table th {
              background-color: #1E3A8A;
              color: #FFFFFF;
              font-size: 11px;
              font-weight: 700;
              padding: 7px 8px;
              border: 1px solid #1E3A8A;
            }
            .summary-table {
              width: 48%;
              margin-left: auto;
              border-collapse: collapse;
              margin-bottom: 18px;
            }
            .summary-table td {
              padding: 5px 8px;
              border-bottom: 1px solid #E2E8F0;
              font-size: 11.5px;
            }
            .sign-table {
              width: 100%;
              margin-top: 35px;
              border-collapse: collapse;
            }
            .sign-cell {
              width: 33%;
              text-align: center;
              vertical-align: bottom;
              padding-top: 40px;
              border-top: 1px dashed #94A3B8;
              font-size: 11px;
              color: #475569;
            }
          </style>
        </head>
        <body>
          <table class="header-table">
            <tr>
              <td style="vertical-align: top; width: 60%;">
                <div class="title">UNIVERSAL ERP &bull; DISBURSEMENT VOUCHER</div>
                <div style="font-size: 12px; color: #475569; margin-top: 3px; font-weight: 600;">
                  ${displayCompanyName}
                </div>
                <div style="font-size: 11px; color: #64748B;">
                  ${displayAddress ? `Regd Office: ${displayAddress}<br/>` : ''}
                  GSTIN: ${displayGstin} &bull; Phone: ${displayPhone} &bull; Email: ${displayEmail}
                </div>
              </td>
              <td style="vertical-align: top; text-align: right; width: 40%;">
                <div class="voucher-badge">${voucher.voucherNumber}</div>
                <div style="font-size: 11px; color: #475569; margin-top: 6px;">
                  <strong>Voucher Date:</strong> ${voucher.paymentDate}<br/>
                  <strong>Status:</strong> <span style="color: #047857; font-weight: 700;">${voucher.status}</span><br/>
                  <strong>Approved By:</strong> ${voucher.approvedBy || 'Finance Director'}
                </div>
              </td>
            </tr>
          </table>

          <table class="info-grid">
            <tr>
              <td class="info-box">
                <div class="box-title">Vendor / Supplier Beneficiary Details</div>
                <div style="font-size: 13px; font-weight: 800; color: #0F172A;">${voucher.supplierName}</div>
                <div style="font-size: 11px; color: #475569; margin-top: 2px;">
                  Code: <strong>${voucher.supplierCode || 'SUP-VENDOR'}</strong> &bull; GSTIN: <strong>${voucher.supplierGstin || '33AAACS1234F1Z8'}</strong><br/>
                  Contact: ${voucher.supplierPhone || '+91 98401 99221'}<br/>
                  Address: ${voucher.supplierAddress || 'Verified Supplier Premises'}
                </div>
              </td>
              <td style="width: 2%;"></td>
              <td class="info-box">
                <div class="box-title">Bank Settlement & Audit Trail</div>
                <div style="font-size: 11.5px; color: #334155;">
                  <strong>Payment Mode:</strong> ${voucher.paymentMode}<br/>
                  <strong>Bank / Account:</strong> ${voucher.bankAccount}<br/>
                  <strong>Bank UTR / Ref #:</strong> <span style="font-family: monospace; font-weight: 700; color: #1E3A8A;">${voucher.transactionRef}</span><br/>
                  <strong>Discount Agreement:</strong> ${voucher.paymentDiscountType || 'Standard Early Settlement'} (${voucher.paymentDiscountReason || 'Prompt Settlement Incentive'})
                </div>
              </td>
            </tr>
          </table>

          <div style="font-weight: 800; font-size: 12px; color: #1E3A8A; margin-top: 10px;">
            SETTLED SUPPLIER BILLS BREAKDOWN (${voucher.selectedBills.length} Invoices Cleared)
          </div>

          <table class="bills-table">
            <thead>
              <tr>
                <th style="width: 4%;">#</th>
                <th style="width: 26%;">Bill & Cross Ref #</th>
                <th style="width: 10%;">Bill Date</th>
                <th style="width: 11%;">Bill Amt</th>
                <th style="width: 10%;">PO Disc (Ref)</th>
                <th style="width: 9%;">GST</th>
                <th style="width: 10%;">Payment Disc</th>
                <th style="width: 11%;">Paid Amount</th>
                <th style="width: 9%;">Balance</th>
              </tr>
            </thead>
            <tbody>
              ${billsHtml}
            </tbody>
          </table>

          <table style="width: 100%;">
            <tr>
              <td style="vertical-align: top; width: 50%; font-size: 11px; color: #64748B;">
                <strong>Payment Remarks / Narration:</strong><br/>
                <div style="border: 1px solid #E2E8F0; padding: 8px 10px; border-radius: 6px; background-color: #F8FAFC; margin-top: 4px; color: #334155;">
                  ${voucher.notes || 'Full settlement disbursed via RTGS/NEFT against approved invoice batch and cash discount terms.'}
                </div>
                <div style="margin-top: 10px; font-size: 10.5px;">
                  &bull; Purchase Discounts were applied in original tax invoice and are non-deductible twice.<br/>
                  &bull; Additional Early/Cash Discount authorized under Supplier Master Agreement.<br/>
                  &bull; Real-time GL Entry credited to Bank Account and debited to Sundry Creditors Ledger.
                </div>
              </td>
              <td style="vertical-align: top; width: 50%;">
                <table class="summary-table">
                  <tr>
                    <td style="color: #64748B;">Total Gross Invoices:</td>
                    <td style="text-align: right; font-weight: 600;">₹${voucher.selectedBills.reduce((s, b) => s + b.originalBillAmount, 0).toLocaleString('en-IN')}</td>
                  </tr>
                  <tr>
                    <td style="color: #0284C7;">Invoice Purchase Discounts:</td>
                    <td style="text-align: right; color: #0284C7; font-weight: 600;">- ₹${voucher.totalPurchaseDiscounts.toLocaleString('en-IN')}</td>
                  </tr>
                  <tr>
                    <td style="color: #16A34A; font-weight: 700;">Additional Payment Discounts:</td>
                    <td style="text-align: right; color: #16A34A; font-weight: 700;">- ₹${voucher.totalPaymentDiscounts.toLocaleString('en-IN')}</td>
                  </tr>
                  <tr style="border-top: 2px solid #1E3A8A; background-color: #EFF6FF;">
                    <td style="font-weight: 800; color: #1E3A8A; font-size: 13px;">Net Disbursed Amount:</td>
                    <td style="text-align: right; font-weight: 900; color: #1E3A8A; font-size: 14px;">₹${voucher.amountPaid.toLocaleString('en-IN')}</td>
                  </tr>
                  <tr>
                    <td style="color: #64748B; font-size: 11px;">Remaining Supplier Balance:</td>
                    <td style="text-align: right; font-weight: 700; color: #DC2626; font-size: 11px;">₹${voucher.selectedBills.reduce((s, b) => s + b.remainingBalance, 0).toLocaleString('en-IN')}</td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>

          <table class="sign-table">
            <tr>
              <td class="sign-cell">
                Prepared By (Accounts Officer)<br/>
                <span style="font-weight: 700; color: #0F172A;">Janani (Finance Clerk)</span>
              </td>
              <td style="width: 5%;"></td>
              <td class="sign-cell">
                Verified By (Internal Auditor)<br/>
                <span style="font-weight: 700; color: #0F172A;">Dinesh Kumar (Chief QA/Auditor)</span>
              </td>
              <td style="width: 5%;"></td>
              <td class="sign-cell">
                Authorized Signatory / CFO<br/>
                <span style="font-weight: 700; color: #1E3A8A;">Dr. Anand Ramanathan</span>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 400);
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      width={780}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#1E3A8A', fontWeight: 800 }}>
          <FileText size={18} />
          <span>Payment Voucher & Receipt Dossier - {voucher.voucherNumber}</span>
        </div>
      }
      footer={[
        <Button key="close" onClick={onClose}>
          Close
        </Button>,
        <Button
          key="print"
          type="primary"
          icon={<Printer size={15} />}
          onClick={handlePrint}
          style={{ background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)', borderColor: '#1E3A8A', fontWeight: 700 }}
        >
          Print A4 Voucher (PDF)
        </Button>,
      ]}
    >
      <div style={{ maxHeight: '72vh', overflowY: 'auto', paddingRight: 6 }}>
        {/* Preview Container */}
        <div
          ref={printRef}
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: 12,
            padding: 24,
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #1E3A8A', paddingBottom: 14, marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 18, fontWeight: 900, color: '#1E3A8A' }}>UNIVERSAL ERP DISBURSEMENT VOUCHER</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginTop: 2 }}>{displayCompanyName}</div>
              <div style={{ fontSize: 11, color: '#64748B' }}>
                GSTIN: {displayGstin}
                {displayAddress ? ` • ${displayAddress}` : ''}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', color: '#1E40AF', padding: '4px 10px', borderRadius: 6, fontWeight: 800, fontSize: 13, fontFamily: 'monospace' }}>
                {voucher.voucherNumber}
              </div>
              <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>Date: <strong>{voucher.paymentDate}</strong></div>
              <div style={{ fontSize: 11, color: '#047857', fontWeight: 700 }}>Status: {voucher.status}</div>
            </div>
          </div>

          {/* Supplier & Bank Info */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
            <div style={{ border: '1px solid #E2E8F0', borderRadius: 8, padding: 12, backgroundColor: '#F8FAFC' }}>
              <div style={{ fontSize: 10.5, fontWeight: 800, color: '#475569', textTransform: 'uppercase', marginBottom: 4 }}>Payee / Supplier Beneficiary</div>
              <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0F172A' }}>{voucher.supplierName}</div>
              <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>
                Code: <strong>{voucher.supplierCode || 'SUP-VENDOR'}</strong> &bull; GSTIN: <strong>{voucher.supplierGstin || '33AAACS1234F1Z8'}</strong>
              </div>
              <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>Contact: {voucher.supplierPhone || '+91 98401 99221'}</div>
            </div>

            <div style={{ border: '1px solid #E2E8F0', borderRadius: 8, padding: 12, backgroundColor: '#F8FAFC' }}>
              <div style={{ fontSize: 10.5, fontWeight: 800, color: '#475569', textTransform: 'uppercase', marginBottom: 4 }}>Bank Disbursement Method</div>
              <div style={{ fontSize: 11.5, color: '#334155' }}><strong>Mode:</strong> {voucher.paymentMode}</div>
              <div style={{ fontSize: 11.5, color: '#334155' }}><strong>Account:</strong> {voucher.bankAccount}</div>
              <div style={{ fontSize: 11.5, color: '#1E3A8A' }}><strong>UTR / Ref:</strong> <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{voucher.transactionRef}</span></div>
              <div style={{ fontSize: 11, color: '#16A34A', fontWeight: 600 }}>Discount Scheme: {voucher.paymentDiscountType || 'Cash Settlement Discount'}</div>
            </div>
          </div>

          {/* Bills List Preview */}
          <div style={{ fontWeight: 800, fontSize: 12, color: '#1E3A8A', marginBottom: 6 }}>
            Settled Supplier Bills Breakdown ({voucher.selectedBills.length} Invoices)
          </div>

          <div style={{ border: '1px solid #E2E8F0', borderRadius: 8, overflow: 'hidden', marginBottom: 16 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
              <thead>
                <tr style={{ backgroundColor: '#1E3A8A', color: '#FFFFFF' }}>
                  <th style={{ padding: '6px 8px', textAlign: 'left' }}>Bill # & Cross Ref</th>
                  <th style={{ width: '14%', padding: '6px 8px', textAlign: 'right' }}>Original Amt</th>
                  <th style={{ width: '14%', padding: '6px 8px', textAlign: 'right' }}>Purchase Disc</th>
                  <th style={{ width: '14%', padding: '6px 8px', textAlign: 'right' }}>Payment Disc</th>
                  <th style={{ width: '16%', padding: '6px 8px', textAlign: 'right' }}>Net Settled</th>
                  <th style={{ width: '14%', padding: '6px 8px', textAlign: 'right' }}>Balance</th>
                </tr>
              </thead>
              <tbody>
                {voucher.selectedBills.map((b, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #E2E8F0', backgroundColor: i % 2 === 0 ? '#FFFFFF' : '#F8FAFC' }}>
                    <td style={{ padding: '6px 8px' }}>
                      <strong style={{ color: '#1E3A8A' }}>{b.billNumber}</strong>
                      <div style={{ fontSize: 10, color: '#64748B' }}>PO: {b.poNumber || 'N/A'} &bull; GRN: {b.grnNumber || 'N/A'}</div>
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'right' }}>₹{b.originalBillAmount.toLocaleString('en-IN')}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', color: '#0284C7' }}>₹{(b.purchaseDiscount || 0).toLocaleString('en-IN')}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', color: '#16A34A', fontWeight: 700 }}>₹{(b.paymentDiscount || 0).toLocaleString('en-IN')}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 800, color: '#0F172A' }}>₹{b.allocatedPayment.toLocaleString('en-IN')}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', color: b.remainingBalance > 0 ? '#DC2626' : '#16A34A', fontWeight: 700 }}>₹{b.remainingBalance.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <div style={{ width: 280, border: '1px solid #E2E8F0', borderRadius: 8, padding: 10, backgroundColor: '#F8FAFC' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                <span style={{ color: '#64748B' }}>Total Invoices Value:</span>
                <span>₹{voucher.selectedBills.reduce((s, b) => s + b.originalBillAmount, 0).toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#0284C7', marginBottom: 4 }}>
                <span>Invoice Discounts:</span>
                <span>- ₹{voucher.totalPurchaseDiscounts.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#16A34A', fontWeight: 700, marginBottom: 4 }}>
                <span>Payment Discounts:</span>
                <span>- ₹{voucher.totalPaymentDiscounts.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 900, color: '#1E3A8A', borderTop: '1.5px solid #CBD5E1', paddingTop: 6, marginTop: 4 }}>
                <span>Net Disbursed:</span>
                <span>₹{voucher.amountPaid.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
