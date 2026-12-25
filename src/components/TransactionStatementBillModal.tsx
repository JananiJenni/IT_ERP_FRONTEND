import React, { useEffect, useRef, useState } from 'react';
import { Modal, Button, Tag, Divider, Table } from 'antd';
import { Printer, Download, Building2, Calendar, FileText, CheckCircle2, ShieldCheck, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { companyProfileService, type CompanyProfileData } from '../services/companyProfileService';

export interface BillItem {
  id: string;
  date: string;
  referenceNo: string;
  entityName: string; // Supplier Name / Customer Name / Warehouse / Product
  entitySubtext?: string; // Contact, SKU, GSTIN, etc.
  description: string;
  type?: 'PURCHASE' | 'SALE' | 'INWARD' | 'OUTWARD' | 'ADJUSTMENT';
  quantity?: number;
  rate?: number;
  amount: number;
  status: string;
}

export interface TransactionBillModalProps {
  open: boolean;
  onClose: () => void;
  moduleTitle: string; // e.g. "Supplier Transaction Statement & Bill", "Purchase Orders Statement", "Inventory Stock Movement Ledger", "Sales Order Billing Statement"
  docPrefix: string; // e.g. "BILL", "PO", "STMT", "INV"
  dateRange: [string, string]; // [From Date, To Date]
  filterSummary?: string; // e.g. "Supplier: Siemens Precision Controls • Status: All"
  partyDetails?: {
    name: string;
    codeOrId?: string;
    contact?: string;
    email?: string;
    gstin?: string;
    address?: string;
  };
  items: BillItem[];
  totalPurchasesOrSales?: number;
  totalTax?: number;
  netPayableOrReceivable?: number;
  branchGstin?: string;
}

export const TransactionStatementBillModal: React.FC<TransactionBillModalProps> = ({
  open,
  onClose,
  moduleTitle,
  docPrefix,
  dateRange,
  filterSummary,
  partyDetails,
  items,
  totalPurchasesOrSales,
  totalTax = 0,
  netPayableOrReceivable,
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

  const displayCompanyName = companyProfile?.companyName || companyProfile?.legalName || 'Company Profile Not Configured';
  const displayGstin = branchGstin || companyProfile?.gstin || '—';
  const displayLocation = [companyProfile?.city, companyProfile?.state].filter(Boolean).join(', ');

  const billNo = React.useMemo(() => {
    return `${docPrefix}-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
  }, [open, docPrefix]);

  const computedSubtotal = React.useMemo(() => {
    if (totalPurchasesOrSales !== undefined) return totalPurchasesOrSales;
    return items.reduce((sum, item) => sum + (item.amount || 0), 0);
  }, [items, totalPurchasesOrSales]);

  const computedNet = React.useMemo(() => {
    if (netPayableOrReceivable !== undefined) return netPayableOrReceivable;
    return computedSubtotal + totalTax;
  }, [computedSubtotal, totalTax, netPayableOrReceivable]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    window.print();
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      width={900}
      footer={[
        <Button key="close" onClick={onClose} style={{ borderRadius: 8, fontWeight: 600 }}>
          Close
        </Button>,
        <Button
          key="print"
          icon={<Printer size={15} />}
          onClick={handlePrint}
          style={{ borderRadius: 8, fontWeight: 600, borderColor: '#CBD5E1' }}
        >
          Print Statement / Bill
        </Button>,
        <Button
          key="download"
          type="primary"
          icon={<Download size={15} />}
          onClick={handleDownloadPdf}
          style={{
            borderRadius: 8,
            fontWeight: 700,
            background: '#2563EB',
            borderColor: '#2563EB',
          }}
        >
          Download PDF / Bill
        </Button>,
      ]}
      style={{ top: 20 }}
    >
      <div
        ref={printRef}
        id="printable-bill-container"
        style={{
          padding: '24px 28px',
          background: '#FFFFFF',
          color: '#0F172A',
          fontFamily: 'Inter, system-ui, sans-serif',
        }}
      >
        {/* Printable Style Sheet */}
        <style>{`
          @media print {
            body * {
              visibility: hidden;
            }
            #printable-bill-container, #printable-bill-container * {
              visibility: visible;
            }
            #printable-bill-container {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              padding: 20px;
            }
            .ant-modal-close, .ant-modal-footer {
              display: none !important;
            }
          }
        `}</style>

        {/* 1. Header & Enterprise Branding */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #2563EB', paddingBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)',
              }}
            >
              <Building2 size={26} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em' }}>
                {displayCompanyName}
              </h2>
              <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                GSTIN: {displayGstin}
                {displayLocation ? ` • ${displayLocation}` : ''}
              </div>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div
              style={{
                display: 'inline-block',
                background: '#EFF6FF',
                color: '#2563EB',
                fontWeight: 800,
                fontSize: 12,
                padding: '4px 10px',
                borderRadius: 6,
                border: '1px solid #BFDBFE',
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
              }}
            >
              OFFICIAL BILL & AUDIT STATEMENT
            </div>
            <div style={{ fontSize: 14, fontWeight: 800, color: '#0F172A', marginTop: 6 }}>
              Doc #: {billNo}
            </div>
            <div style={{ fontSize: 11.5, color: '#64748B' }}>
              Generated: {new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
            </div>
          </div>
        </div>

        {/* 2. Document Title & Period Banner */}
        <div
          style={{
            margin: '16px 0',
            padding: '12px 18px',
            background: '#F8FAFC',
            borderRadius: 10,
            border: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#1E293B' }}>{moduleTitle}</div>
            {filterSummary && (
              <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                Scope: <span style={{ fontWeight: 600, color: '#334155' }}>{filterSummary}</span>
              </div>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: '#FFFFFF',
              padding: '6px 12px',
              borderRadius: 8,
              border: '1px solid #CBD5E1',
            }}
          >
            <Calendar size={15} color="#2563EB" />
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A' }}>
              Period: <span style={{ color: '#2563EB' }}>{dateRange[0]}</span> to <span style={{ color: '#2563EB' }}>{dateRange[1]}</span>
            </div>
          </div>
        </div>

        {/* 3. Party Details (Customer / Supplier / Warehouse if applicable) */}
        {partyDetails && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 16,
              padding: '12px 16px',
              borderRadius: 8,
              background: '#F1F5F9',
              marginBottom: 16,
              fontSize: 12,
            }}
          >
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                Account / Entity Details
              </div>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#0F172A', marginTop: 2 }}>
                {partyDetails.name} {partyDetails.codeOrId ? `(${partyDetails.codeOrId})` : ''}
              </div>
              {partyDetails.address && <div style={{ color: '#475569', marginTop: 2 }}>{partyDetails.address}</div>}
            </div>

            <div style={{ textAlign: 'right' }}>
              {partyDetails.gstin && (
                <div>
                  <span style={{ color: '#64748B' }}>GSTIN:</span> <strong style={{ color: '#0F172A' }}>{partyDetails.gstin}</strong>
                </div>
              )}
              {partyDetails.contact && (
                <div style={{ marginTop: 2 }}>
                  <span style={{ color: '#64748B' }}>Contact:</span> <strong style={{ color: '#0F172A' }}>{partyDetails.contact}</strong>
                </div>
              )}
              {partyDetails.email && (
                <div style={{ marginTop: 2, color: '#475569' }}>
                  <span>Email:</span> {partyDetails.email}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. Transactions Table */}
        <div style={{ margin: '14px 0' }}>
          <Table
            size="small"
            dataSource={items}
            rowKey="id"
            pagination={false}
            columns={[
              {
                title: 'Date & Ref',
                dataIndex: 'date',
                key: 'date',
                width: 140,
                render: (d, r) => (
                  <div>
                    <div style={{ fontWeight: 700, color: '#0F172A', fontSize: 12 }}>{d}</div>
                    <div style={{ fontSize: 11, color: '#2563EB', fontWeight: 600 }}>{r.referenceNo}</div>
                  </div>
                ),
              },
              {
                title: 'Particulars & Description',
                key: 'particulars',
                render: (_, r) => (
                  <div>
                    <div style={{ fontWeight: 700, color: '#0F172A', fontSize: 12.5 }}>{r.entityName}</div>
                    <div style={{ fontSize: 11, color: '#64748B' }}>
                      {r.description} {r.entitySubtext ? `• ${r.entitySubtext}` : ''}
                    </div>
                  </div>
                ),
              },
              {
                title: 'Quantity & Rate',
                key: 'qtyRate',
                width: 130,
                align: 'right',
                render: (_, r) => (
                  <div>
                    {r.quantity !== undefined && (
                      <div style={{ fontWeight: 600, color: '#0F172A', fontSize: 12 }}>
                        {r.quantity} Units
                      </div>
                    )}
                    {r.rate !== undefined && (
                      <div style={{ fontSize: 11, color: '#64748B' }}>@ ₹{r.rate.toLocaleString()}</div>
                    )}
                  </div>
                ),
              },
              {
                title: 'Status',
                dataIndex: 'status',
                key: 'status',
                width: 120,
                render: (st) => (
                  <Tag
                    color={
                      st === 'Active' || st === 'Delivered' || st === 'Confirmed' || st === 'Accepted' || st === 'Paid'
                        ? 'green'
                        : st === 'Pending' || st === 'Processing'
                        ? 'orange'
                        : 'blue'
                    }
                    style={{ fontSize: 11, fontWeight: 600 }}
                  >
                    {st}
                  </Tag>
                ),
              },
              {
                title: 'Amount (₹)',
                dataIndex: 'amount',
                key: 'amount',
                width: 140,
                align: 'right',
                render: (amt, r) => (
                  <div style={{ fontWeight: 800, fontSize: 13, color: r.type === 'OUTWARD' ? '#DC2626' : '#0F172A' }}>
                    ₹{Number(amt || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                ),
              },
            ]}
          />
        </div>

        {/* 5. Statement Financial Summary */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
          <div
            style={{
              width: 320,
              background: '#F8FAFC',
              borderRadius: 10,
              padding: '14px 18px',
              border: '1px solid #E2E8F0',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#475569', marginBottom: 6 }}>
              <span>Subtotal Transactions ({items.length} records):</span>
              <span style={{ fontWeight: 700, color: '#0F172A' }}>₹{computedSubtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
            {totalTax > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#475569', marginBottom: 6 }}>
                <span>Applicable GST (18%):</span>
                <span style={{ fontWeight: 700, color: '#0F172A' }}>₹{totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>
            )}
            <Divider style={{ margin: '8px 0', borderColor: '#CBD5E1' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 800, color: '#0F172A' }}>
              <span>Total Statement Value:</span>
              <span style={{ color: '#2563EB', fontSize: 16 }}>₹{computedNet.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>

        {/* 6. Footer Notes & Authorization */}
        <div style={{ marginTop: 24, paddingTop: 14, borderTop: '1px dashed #CBD5E1', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 11, color: '#64748B' }}>
          <div>
            <div style={{ fontWeight: 700, color: '#334155' }}>Terms & Authorization:</div>
            <div>1. This is a system-generated statement and transaction bill valid without physical signature.</div>
            <div>2. Any discrepancies should be notified within 7 days of the statement period close.</div>
          </div>
          <div style={{ textAlign: 'center', minWidth: 160 }}>
            <div style={{ fontWeight: 700, color: '#0F172A', marginBottom: 30 }}>For Enterprise Sales ERP</div>
            <div style={{ borderTop: '1px solid #94A3B8', paddingTop: 4, fontWeight: 600 }}>Authorized Signatory</div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
