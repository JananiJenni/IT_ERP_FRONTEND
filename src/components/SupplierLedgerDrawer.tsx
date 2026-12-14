import React, { useMemo } from 'react';
import { Drawer, Table, Tag, Button, Typography, Space } from 'antd';
import { BookOpen, Download, Printer, ExternalLink, Calendar, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

export interface LedgerEntry {
  id: string;
  date: string;
  transactionType: 'Purchase Bill' | 'Payment Voucher' | 'Purchase Return' | 'Debit Note' | 'Advance Payment';
  refNumber: string;
  poNumber?: string;
  grnNumber?: string;
  narration: string;
  debit: number; // Payments, Debit Notes, Returns
  credit: number; // Purchase Bills, Invoices
  runningBalance: number;
}

interface SupplierLedgerDrawerProps {
  open: boolean;
  onClose: () => void;
  supplier: {
    id: string;
    supplierCode?: string;
    supplierName: string;
    gstin?: string;
    phone?: string;
    paymentTerms?: string;
    creditLimit?: number;
    openingBalance?: number;
  } | null;
  ledgerEntries?: LedgerEntry[];
  onOpenDocRef?: (type: string, refNo: string) => void;
}

export const SupplierLedgerDrawer: React.FC<SupplierLedgerDrawerProps> = ({
  open,
  onClose,
  supplier,
  ledgerEntries = [],
  onOpenDocRef,
}) => {
  if (!supplier) return null;

  // Calculate Running Balances from start
  const sortedAndBalancedEntries = useMemo(() => {
    let currentBal = supplier.openingBalance || 0;
    const sorted = [...ledgerEntries].sort((a, b) => dayjs(a.date).diff(dayjs(b.date)));

    return sorted.map((entry) => {
      // Credit increases amount payable to supplier, Debit decreases it
      currentBal = currentBal + (entry.credit || 0) - (entry.debit || 0);
      return {
        ...entry,
        runningBalance: currentBal,
      };
    });
  }, [ledgerEntries, supplier]);

  const totalCredits = sortedAndBalancedEntries.reduce((sum, e) => sum + e.credit, 0);
  const totalDebits = sortedAndBalancedEntries.reduce((sum, e) => sum + e.debit, 0);
  const closingBalance = (supplier.openingBalance || 0) + totalCredits - totalDebits;

  const handlePrintLedger = () => {
    const printWindow = window.open('', '_blank', 'width=950,height=1000');
    if (!printWindow) {
      window.print();
      return;
    }

    const rowsHtml = sortedAndBalancedEntries
      .map(
        (e, idx) => `
        <tr>
          <td style="padding: 6px 8px; border: 1px solid #CBD5E1; text-align: center; font-size: 11px;">${idx + 1}</td>
          <td style="padding: 6px 8px; border: 1px solid #CBD5E1; font-size: 11px;">${e.date}</td>
          <td style="padding: 6px 8px; border: 1px solid #CBD5E1; font-size: 11px; font-weight: 700; color: #1E3A8A;">${e.transactionType}</td>
          <td style="padding: 6px 8px; border: 1px solid #CBD5E1; font-size: 11px; font-family: monospace;">${e.refNumber}</td>
          <td style="padding: 6px 8px; border: 1px solid #CBD5E1; font-size: 10.5px; color: #475569;">${e.narration}</td>
          <td style="padding: 6px 8px; border: 1px solid #CBD5E1; text-align: right; font-size: 11px; color: #16A34A; font-weight: 600;">${e.debit ? '₹' + e.debit.toLocaleString('en-IN') : '-'}</td>
          <td style="padding: 6px 8px; border: 1px solid #CBD5E1; text-align: right; font-size: 11px; color: #1E3A8A; font-weight: 600;">${e.credit ? '₹' + e.credit.toLocaleString('en-IN') : '-'}</td>
          <td style="padding: 6px 8px; border: 1px solid #CBD5E1; text-align: right; font-size: 11px; font-weight: 800; color: ${e.runningBalance > 0 ? '#DC2626' : '#16A34A'};">₹${Math.abs(e.runningBalance).toLocaleString('en-IN')} ${e.runningBalance >= 0 ? 'Cr' : 'Dr'}</td>
        </tr>
      `
      )
      .join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Supplier_Statement_${supplier.supplierCode || 'SUP'}</title>
          <style>
            @page { size: A4 portrait; margin: 12mm; }
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; color: #0F172A; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th { background-color: #1E3A8A; color: white; padding: 7px 8px; border: 1px solid #1E3A8A; font-size: 11px; }
          </style>
        </head>
        <body>
          <div style="border-bottom: 2px solid #1E3A8A; padding-bottom: 8px; margin-bottom: 12px;">
            <div style="font-size: 18px; font-weight: 800; color: #1E3A8A;">UNIVERSAL ERP &bull; VENDOR STATEMENT OF ACCOUNT</div>
            <div style="font-size: 12px; font-weight: 700;">${supplier.supplierName} (${supplier.supplierCode || 'SUP-01'})</div>
            <div style="font-size: 11px; color: #64748B;">GSTIN: ${supplier.gstin || '33AAACB1209Q1Z4'} &bull; Period: All Ledger Transactions to Date</div>
          </div>
          <table>
            <thead>
              <tr>
                <th>#</th><th>Date</th><th>Type</th><th>Ref #</th><th>Narration</th><th>Debit (Disbursed)</th><th>Credit (Billed)</th><th>Balance</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
          <div style="margin-top: 14px; text-align: right; font-size: 13px; font-weight: 800; color: #1E3A8A;">
            Closing Net Payable Balance: ₹${closingBalance.toLocaleString('en-IN')} Cr
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 350);
  };

  const columns = [
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      width: 105,
      render: (d: string) => <span style={{ fontSize: 11.5, color: '#475569', fontWeight: 600 }}>{d}</span>,
    },
    {
      title: 'Transaction Type',
      dataIndex: 'transactionType',
      key: 'transactionType',
      width: 150,
      render: (type: string) => {
        const isDebit = type.includes('Payment') || type.includes('Return') || type.includes('Debit');
        return (
          <Tag
            color={isDebit ? 'green' : 'blue'}
            style={{ fontWeight: 700, borderRadius: 6, fontSize: 11 }}
          >
            {type}
          </Tag>
        );
      },
    },
    {
      title: 'Reference #',
      dataIndex: 'refNumber',
      key: 'refNumber',
      width: 140,
      render: (ref: string, r: LedgerEntry) => (
        <div>
          <Button
            type="link"
            size="small"
            style={{ padding: 0, fontWeight: 700, color: '#1E40AF', height: 'auto' }}
            onClick={() => onOpenDocRef && onOpenDocRef(r.transactionType, ref)}
          >
            {ref}
          </Button>
          {r.poNumber && <div style={{ fontSize: 10, color: '#64748B' }}>PO: {r.poNumber}</div>}
        </div>
      ),
    },
    {
      title: 'Narration & Details',
      dataIndex: 'narration',
      key: 'narration',
      render: (txt: string) => <span style={{ fontSize: 11, color: '#334155' }}>{txt}</span>,
    },
    {
      title: 'Debit (Paid/Adj)',
      dataIndex: 'debit',
      key: 'debit',
      align: 'right' as const,
      width: 130,
      render: (v: number) =>
        v ? (
          <span style={{ fontWeight: 700, color: '#16A34A', fontSize: 12 }}>
            ₹{v.toLocaleString('en-IN')}
          </span>
        ) : (
          <span style={{ color: '#94A3B8' }}>-</span>
        ),
    },
    {
      title: 'Credit (Invoiced)',
      dataIndex: 'credit',
      key: 'credit',
      align: 'right' as const,
      width: 130,
      render: (v: number) =>
        v ? (
          <span style={{ fontWeight: 700, color: '#1E3A8A', fontSize: 12 }}>
            ₹{v.toLocaleString('en-IN')}
          </span>
        ) : (
          <span style={{ color: '#94A3B8' }}>-</span>
        ),
    },
    {
      title: 'Running Balance',
      dataIndex: 'runningBalance',
      key: 'runningBalance',
      align: 'right' as const,
      width: 140,
      render: (bal: number) => (
        <span
          style={{
            fontWeight: 800,
            fontSize: 12.5,
            color: bal > 0 ? '#DC2626' : '#16A34A',
          }}
        >
          ₹{Math.abs(bal).toLocaleString('en-IN')} {bal >= 0 ? 'Cr' : 'Dr'}
        </span>
      ),
    },
  ];

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width={940}
      title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ background: '#EFF6FF', padding: 8, borderRadius: 8, color: '#1E3A8A' }}>
              <BookOpen size={20} />
            </div>
            <div>
              <Title level={4} style={{ margin: 0, color: '#1E3A8A', fontWeight: 800 }}>
                Supplier Statement of Account & Ledger
              </Title>
              <Text style={{ fontSize: 12, color: '#64748B' }}>
                Complete running balance audit trail including bills, payments, advances, and returns.
              </Text>
            </div>
          </div>
          <Space>
            <Button icon={<Printer size={14} />} onClick={handlePrintLedger}>
              Print Ledger
            </Button>
          </Space>
        </div>
      }
    >
      {/* Supplier Profile Bar */}
      <div
        style={{
          background: '#F8FAFC',
          borderRadius: 12,
          padding: '14px 18px',
          border: '1px solid #E2E8F0',
          marginBottom: 18,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 11, color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Supplier Name</div>
          <div style={{ fontSize: 14, fontWeight: 800, color: '#0F172A' }}>{supplier.supplierName}</div>
          <div style={{ fontSize: 11.5, color: '#475569' }}>Code: {supplier.supplierCode || 'SUP-001'}</div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Tax Registration</div>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#334155' }}>GSTIN: {supplier.gstin || '33AAACB1209Q1Z4'}</div>
          <div style={{ fontSize: 11, color: '#64748B' }}>Terms: {supplier.paymentTerms || 'Net 30 Days'}</div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Total Invoiced (Cr)</div>
          <div style={{ fontSize: 14, fontWeight: 800, color: '#1E3A8A' }}>₹{totalCredits.toLocaleString('en-IN')}</div>
          <div style={{ fontSize: 11, color: '#64748B' }}>Total Debits: ₹{totalDebits.toLocaleString('en-IN')}</div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Current Outstanding</div>
          <div style={{ fontSize: 16, fontWeight: 900, color: closingBalance > 0 ? '#DC2626' : '#16A34A' }}>
            ₹{Math.abs(closingBalance).toLocaleString('en-IN')} {closingBalance >= 0 ? 'Cr (Payable)' : 'Dr (Advance)'}
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div style={{ border: '1px solid #E2E8F0', borderRadius: 12, overflow: 'hidden' }}>
        <Table
          dataSource={sortedAndBalancedEntries}
          columns={columns}
          rowKey="id"
          pagination={{ pageSize: 8 }}
          size="middle"
        />
      </div>
    </Drawer>
  );
};
