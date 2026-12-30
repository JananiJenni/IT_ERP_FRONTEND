import React, { useState, useMemo, useEffect } from 'react';
import {
  App as AntdApp,
  Modal,
  Form,
  Input,
  Select,
  DatePicker,
  InputNumber,
  Button,
  Table,
  Checkbox,
  Tag,
  Row,
  Col,
  Divider,
  Alert,
  Tooltip,
  Typography,
} from 'antd';
import {
  CreditCard,
  Building,
  CheckCircle,
  AlertTriangle,
  Receipt,
  BadgePercent,
  Layers,
  ArrowRight,
  ShieldCheck,
  Send,
  Calendar,
  Percent,
} from 'lucide-react';
import dayjs, { Dayjs } from 'dayjs';
import { SupplierRecord, PurchaseBillRecord, PaymentMadeVoucher } from '../mock/purchaseManagementStore';

const { Text, Title } = Typography;

export interface BillSettlementItem {
  id: string;
  apRefNumber: string;
  billNumber: string;
  supplierInvoiceNumber: string;
  poNumber: string;
  grnNumber: string;
  invoiceDate: string;
  dueDate: string;
  originalBillAmount: number;
  grossProductAmount: number;
  purchaseDiscount: number; // Trade + Qty + Scheme
  gstAmount: number;
  previouslyPaid: number;
  outstandingAmount: number;
  paymentStatus: 'Unpaid' | 'Partially Paid' | 'Overdue' | 'Due Soon' | 'On Hold' | 'Disputed';
  paymentDiscountAmount: number;
  paymentDiscountPercent: number;
  netPayableAmount: number;
  allocatedPayment: number;
  remainingOutstanding: number;
}

interface SupplierBillPaymentModalProps {
  open: boolean;
  onClose: () => void;
  suppliers: SupplierRecord[];
  allBills: PurchaseBillRecord[];
  initialSupplierId?: string;
  onPaymentSuccess: (voucher: PaymentMadeVoucher, updatedBills: PurchaseBillRecord[]) => void;
  onOpenLedger?: (supplier: SupplierRecord) => void;
}

export const SupplierBillPaymentModal: React.FC<SupplierBillPaymentModalProps> = ({
  open,
  onClose,
  suppliers,
  allBills,
  initialSupplierId,
  onPaymentSuccess,
  onOpenLedger,
}) => {
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm();
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | undefined>(initialSupplierId);
  const [selectedBillIds, setSelectedBillIds] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  
  // Additional Payment Discount (Early payment, cash discount, prompt settlement)
  const [paymentDiscountType, setPaymentDiscountType] = useState<string>('Cash Discount');
  const [paymentDiscountPercent, setPaymentDiscountPercent] = useState<number>(0);
  const [paymentDiscountReason, setPaymentDiscountReason] = useState<string>('Prompt Settlement Agreement');
  const [discountAgreementRef, setDiscountAgreementRef] = useState<string>('AGR-2026-DISC-01');

  // Manual payment amount input (if partial or custom)
  const [manualPayAmount, setManualPayAmount] = useState<number | null>(null);
  const [paymentMode, setPaymentMode] = useState<string>('Bank Transfer (NEFT/RTGS)');
  const [bankAccount, setBankAccount] = useState<string>('HDFC Corporate Current A/C #5020');

  // Sync initial supplier when opened
  useEffect(() => {
    if (open) {
      const supId = initialSupplierId || (suppliers[0]?.id ?? undefined);
      setSelectedSupplierId(supId);
      setSelectedBillIds([]);
      setManualPayAmount(null);
      setPaymentDiscountPercent(0);
      form.setFieldsValue({
        voucherNumber: `PV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        paymentDate: dayjs(),
        paymentMode: 'Bank Transfer (NEFT/RTGS)',
        bankAccount: 'HDFC Corporate Current A/C #5020',
        transactionRef: `UTR-HDFC-${Math.floor(100000 + Math.random() * 900000)}`,
        paymentRemarks: 'Supplier settlement with approved purchase and payment discounts.',
      });
    }
  }, [open, initialSupplierId, suppliers, form]);

  // Selected Supplier Profile
  const currentSupplier = useMemo(() => {
    return suppliers.find((s) => s.id === selectedSupplierId) || suppliers[0] || null;
  }, [suppliers, selectedSupplierId]);

  // Outstanding Bills for this supplier
  const supplierBills = useMemo(() => {
    if (!currentSupplier) return [];
    
    // Match bills by supplierId or supplierName
    const matched = allBills.filter(
      (b) =>
        b.supplierId === currentSupplier.id ||
        b.supplierName.toLowerCase() === currentSupplier.supplierName.toLowerCase()
    );

    return matched.map((b, idx): BillSettlementItem => {
      const origAmt = b.grossAmount || b.subtotal + b.cgst + b.sgst + b.igst || 100000;
      const paid = b.paidAmount || 0;
      const outstanding = Math.max(0, b.outstandingBalance !== undefined ? b.outstandingBalance : origAmt - paid);
      
      // Calculate realistic purchase discounts (trade, quantity, scheme) already in invoice
      const purchaseDisc = Math.round(b.subtotal * 0.05); // e.g. 5% already applied in invoice
      const grossProduct = b.subtotal + purchaseDisc;
      const gst = (b.cgst || 0) + (b.sgst || 0) + (b.igst || 0);

      // Determine dynamic status
      const isOverdue = dayjs().isAfter(dayjs(b.dueDate)) && outstanding > 0;
      const isDueSoon = !isOverdue && dayjs(b.dueDate).diff(dayjs(), 'day') <= 7 && outstanding > 0;
      
      let pStatus: BillSettlementItem['paymentStatus'] = 'Unpaid';
      if (b.status === 'Under Dispute') pStatus = 'Disputed';
      else if (isOverdue) pStatus = 'Overdue';
      else if (isDueSoon) pStatus = 'Due Soon';
      else if (paid > 0 && outstanding > 0) pStatus = 'Partially Paid';
      else if (outstanding === 0) pStatus = 'Unpaid'; // fallback

      // Calculate Payment Discount for this line
      const payDisc = Math.round((outstanding * paymentDiscountPercent) / 100);
      const netPayable = Math.max(0, outstanding - payDisc);

      return {
        id: b.id,
        apRefNumber: `AP-${currentSupplier.supplierCode || 'SUP'}-${String(idx + 1).padStart(3, '0')}`,
        billNumber: b.billNumber,
        supplierInvoiceNumber: `INV-${b.supplierId.slice(-3)}-${b.billNumber.slice(-4)}`,
        poNumber: b.poNumber || 'PO-2026-0891',
        grnNumber: b.grnNumber || 'GRN-2026-0481',
        invoiceDate: b.billDate,
        dueDate: b.dueDate,
        originalBillAmount: origAmt,
        grossProductAmount: grossProduct,
        purchaseDiscount: purchaseDisc,
        gstAmount: gst,
        previouslyPaid: paid,
        outstandingAmount: outstanding,
        paymentStatus: pStatus,
        paymentDiscountAmount: payDisc,
        paymentDiscountPercent: paymentDiscountPercent,
        netPayableAmount: netPayable,
        allocatedPayment: netPayable, // default to full net payable
        remainingOutstanding: 0,
      };
    });
  }, [currentSupplier, allBills, paymentDiscountPercent]);

  // Filtered bills by status
  const filteredBills = useMemo(() => {
    return supplierBills.filter((b) => {
      if (statusFilter === 'ALL') return true;
      return b.paymentStatus === statusFilter;
    });
  }, [supplierBills, statusFilter]);

  // Selected bills lines
  const selectedBillsData = useMemo(() => {
    return supplierBills.filter((b) => selectedBillIds.includes(b.id));
  }, [supplierBills, selectedBillIds]);

  // Combined Settlement Calculations
  const settlementSummary = useMemo(() => {
    const selectedCount = selectedBillsData.length;
    const totalOutstanding = selectedBillsData.reduce((s, b) => s + b.outstandingAmount, 0);
    const totalPurchaseDiscounts = selectedBillsData.reduce((s, b) => s + b.purchaseDiscount, 0);
    const totalPaymentDiscounts = selectedBillsData.reduce((s, b) => s + b.paymentDiscountAmount, 0);
    const totalNetPayable = Math.max(0, totalOutstanding - totalPaymentDiscounts);

    // If manual pay amount entered, allocate across selected bills
    const actualPayAmount = manualPayAmount !== null ? manualPayAmount : totalNetPayable;
    const unallocatedAmount = Math.max(0, actualPayAmount - totalNetPayable);
    const remainingOutstanding = Math.max(0, totalNetPayable - actualPayAmount);

    return {
      selectedCount,
      totalOutstanding,
      totalPurchaseDiscounts,
      totalPaymentDiscounts,
      totalNetPayable,
      actualPayAmount,
      unallocatedAmount,
      remainingOutstanding,
    };
  }, [selectedBillsData, manualPayAmount]);

  // Select all / deselect all helpers
  const handleSelectAll = () => {
    setSelectedBillIds(filteredBills.map((b) => b.id));
  };

  const handleClearSelection = () => {
    setSelectedBillIds([]);
    setManualPayAmount(null);
  };

  // Submit and Commit Payment
  const handleSubmitPayment = (values: any) => {
    if (selectedBillIds.length === 0) {
      message.error('Please select at least one outstanding purchase bill to settle.');
      return;
    }

    if (settlementSummary.actualPayAmount <= 0) {
      message.error('Disbursement amount must be greater than zero.');
      return;
    }

    // Allocate payment bill-by-bill
    let remainingDisbursement = settlementSummary.actualPayAmount;
    const updatedBillsList = allBills.map((originalBill) => {
      if (selectedBillIds.includes(originalBill.id)) {
        const item = selectedBillsData.find((s) => s.id === originalBill.id);
        if (!item) return originalBill;

        // Deduct payment discount first
        const netOwed = Math.max(0, item.outstandingAmount - item.paymentDiscountAmount);
        const thisBillPayment = Math.min(netOwed, remainingDisbursement);
        remainingDisbursement -= thisBillPayment;

        const newPaid = (originalBill.paidAmount || 0) + thisBillPayment + item.paymentDiscountAmount;
        const newBalance = Math.max(0, originalBill.grossAmount - newPaid);

        return {
          ...originalBill,
          paidAmount: newPaid,
          outstandingBalance: newBalance,
          paymentStatus: (newBalance === 0 ? 'Paid' : 'Partially Paid') as any,
          paymentHistory: [
            ...(originalBill.paymentHistory || []),
            {
              voucherNumber: values.voucherNumber,
              date: values.paymentDate.format('YYYY-MM-DD'),
              amount: thisBillPayment,
              mode: values.paymentMode,
              refNumber: values.transactionRef,
            },
          ],
        };
      }
      return originalBill;
    });

    const newVoucher: PaymentMadeVoucher = {
      id: `PM-${Date.now()}`,
      voucherNumber: values.voucherNumber,
      paymentDate: values.paymentDate.format('YYYY-MM-DD'),
      supplierId: currentSupplier?.id || 'SUP-001',
      supplierName: currentSupplier?.supplierName || 'Verified Supplier',
      billNumber: selectedBillsData.map((b) => b.billNumber).join(', '),
      poNumber: selectedBillsData.map((b) => b.poNumber).filter(Boolean).join(', '),
      amountPaid: settlementSummary.actualPayAmount,
      paymentMode: values.paymentMode,
      utrTransactionRef: values.transactionRef,
      bankAccount: values.bankAccount,
      reconciliationStatus: 'Reconciled',
      status: 'Completed',
      notes: `${values.paymentRemarks || ''} | Settled Bills: ${selectedBillsData.length} | Early Payment Discount: ₹${settlementSummary.totalPaymentDiscounts.toLocaleString('en-IN')}`,
    };

    // Update local storage
    localStorage.setItem('erp_purchase_bills', JSON.stringify(updatedBillsList));
    const rawPayments = localStorage.getItem('erp_purchase_payments');
    const existingPayments = rawPayments ? JSON.parse(rawPayments) : [];
    localStorage.setItem('erp_purchase_payments', JSON.stringify([newVoucher, ...existingPayments]));

    message.success(`Payment voucher ${newVoucher.voucherNumber} for ₹${newVoucher.amountPaid.toLocaleString('en-IN')} approved and settled successfully!`);
    onPaymentSuccess(newVoucher, updatedBillsList);
    onClose();
  };

  // Main bills selection table columns
  const billColumns = [
    {
      title: 'AP Ref & Bill #',
      key: 'billInfo',
      width: 170,
      render: (_: any, r: BillSettlementItem) => (
        <div>
          <div style={{ fontWeight: 800, color: '#1E3A8A', fontSize: 13 }}>{r.billNumber}</div>
          <div style={{ fontSize: 11, color: '#047857', fontWeight: 600 }}>{r.apRefNumber}</div>
          <div style={{ fontSize: 10.5, color: '#64748B' }}>Inv: {r.supplierInvoiceNumber}</div>
        </div>
      ),
    },
    {
      title: 'PO & GRN Ref',
      key: 'poGrn',
      width: 130,
      render: (_: any, r: BillSettlementItem) => (
        <div>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#583EC7' }}>{r.poNumber}</div>
          <div style={{ fontSize: 11, color: '#0284C7' }}>{r.grnNumber}</div>
        </div>
      ),
    },
    {
      title: 'Due Date',
      dataIndex: 'dueDate',
      key: 'dueDate',
      width: 105,
      render: (d: string, r: BillSettlementItem) => {
        const isOverdue = r.paymentStatus === 'Overdue';
        return (
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: isOverdue ? '#DC2626' : '#334155' }}>{d}</div>
            <div style={{ fontSize: 10, color: '#64748B' }}>Inv: {r.invoiceDate}</div>
          </div>
        );
      },
    },
    {
      title: 'Original Bill',
      dataIndex: 'originalBillAmount',
      key: 'originalBillAmount',
      align: 'right' as const,
      width: 110,
      render: (v: number) => <span style={{ fontWeight: 600, color: '#334155' }}>₹{v.toLocaleString('en-IN')}</span>,
    },
    {
      title: 'PO Disc (Ref)',
      dataIndex: 'purchaseDiscount',
      key: 'purchaseDiscount',
      align: 'right' as const,
      width: 110,
      render: (v: number) => (
        <Tooltip title="Already deducted in Tax Invoice - not subtracted again">
          <span style={{ color: '#0284C7', fontWeight: 600, fontSize: 11.5 }}>
            ₹{v.toLocaleString('en-IN')}
          </span>
        </Tooltip>
      ),
    },
    {
      title: 'Payment Disc',
      key: 'payDisc',
      align: 'right' as const,
      width: 115,
      render: (_: any, r: BillSettlementItem) => (
        <span style={{ color: '#16A34A', fontWeight: 700, fontSize: 12 }}>
          {r.paymentDiscountAmount > 0 ? `- ₹${r.paymentDiscountAmount.toLocaleString('en-IN')}` : '₹0'}
        </span>
      ),
    },
    {
      title: 'Outstanding (₹)',
      dataIndex: 'outstandingAmount',
      key: 'outstandingAmount',
      align: 'right' as const,
      width: 120,
      render: (v: number) => (
        <span style={{ fontWeight: 800, color: '#DC2626', fontSize: 13 }}>
          ₹{v.toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      title: 'Net Payable',
      key: 'netPayable',
      align: 'right' as const,
      width: 125,
      render: (_: any, r: BillSettlementItem) => (
        <span style={{ fontWeight: 900, color: '#0F172A', fontSize: 13.5 }}>
          ₹{r.netPayableAmount.toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'paymentStatus',
      key: 'paymentStatus',
      width: 110,
      align: 'center' as const,
      render: (status: BillSettlementItem['paymentStatus']) => {
        const color =
          status === 'Overdue'
            ? 'error'
            : status === 'Partially Paid'
            ? 'cyan'
            : status === 'Due Soon'
            ? 'warning'
            : status === 'Disputed'
            ? 'magenta'
            : 'default';
        return <Tag color={color} style={{ fontWeight: 700, borderRadius: 6 }}>{status}</Tag>;
      },
    },
  ];

  return (
    <Modal
      open={open}
      onCancel={onClose}
      width={1240}
      style={{ top: 20 }}
      title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ background: '#EFF6FF', padding: 8, borderRadius: 8, color: '#1E3A8A' }}>
              <CreditCard size={22} />
            </div>
            <div>
              <Title level={4} style={{ margin: 0, color: '#1E3A8A', fontWeight: 800 }}>
                Supplier Bill Payment & Discount Settlement
              </Title>
              <Text style={{ fontSize: 12, color: '#64748B' }}>
                Multi-bill clearing with purchase invoice verification, early payment discounts, and GL disbursement.
              </Text>
            </div>
          </div>
          {currentSupplier && onOpenLedger && (
            <Button
              type="default"
              onClick={() => onOpenLedger(currentSupplier)}
              style={{ borderRadius: 8, fontWeight: 700, borderColor: '#CBD5E1', color: '#1E3A8A' }}
            >
              View Supplier Ledger
            </Button>
          )}
        </div>
      }
      footer={null}
    >
      <Form form={form} layout="vertical" onFinish={handleSubmitPayment}>
        {/* 1. Supplier Selection & Profile Card */}
        <div
          style={{
            background: '#F8FAFC',
            borderRadius: 12,
            border: '1px solid #E2E8F0',
            padding: '16px 20px',
            marginBottom: 16,
          }}
        >
          <Row gutter={16} align="middle">
            <Col span={7}>
              <Form.Item label={<span style={{ fontWeight: 700, color: '#1E3A8A' }}>Select Target Supplier</span>} style={{ marginBottom: 0 }}>
                <Select
                  value={selectedSupplierId}
                  onChange={(val) => {
                    setSelectedSupplierId(val);
                    setSelectedBillIds([]);
                    setManualPayAmount(null);
                  }}
                  showSearch
                  optionFilterProp="label"
                  style={{ width: '100%' }}
                  options={suppliers.map((s) => ({
                    label: `${s.supplierName} (${s.supplierCode || s.id})`,
                    value: s.id,
                  }))}
                />
              </Form.Item>
            </Col>

            {currentSupplier && (
              <Col span={17}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Tax GSTIN & PAN</div>
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0F172A' }}>{currentSupplier.gstin || '27AAACS1234F1Z8'}</div>
                    <div style={{ fontSize: 11, color: '#64748B' }}>PAN: {currentSupplier.pan || 'AAACS1234F'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Credit Terms & Period</div>
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1E40AF' }}>{currentSupplier.paymentTerms || 'Net 30 Days'}</div>
                    <div style={{ fontSize: 11, color: '#64748B' }}>Limit: ₹{(currentSupplier.creditLimit || 5000000).toLocaleString('en-IN')}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Total Outstanding</div>
                    <div style={{ fontSize: 15, fontWeight: 900, color: '#DC2626' }}>
                      ₹{supplierBills.reduce((s, b) => s + b.outstandingAmount, 0).toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: 11, color: '#DC2626' }}>
                      Overdue: ₹{supplierBills.filter((b) => b.paymentStatus === 'Overdue').reduce((s, b) => s + b.outstandingAmount, 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Available Advance Balance</div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: '#16A34A' }}>₹0 (No Advance)</div>
                    <div style={{ fontSize: 11, color: '#64748B' }}>Contact: {currentSupplier.phone || '+91 98401 99221'}</div>
                  </div>
                </div>
              </Col>
            )}
          </Row>
        </div>

        {/* 2. Outstanding Bills Selection Table Toolbar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontWeight: 800, color: '#1E3A8A', fontSize: 13 }}>Outstanding Bills ({supplierBills.length})</span>
            <Select
              size="small"
              value={statusFilter}
              onChange={setStatusFilter}
              style={{ width: 140 }}
              options={[
                { label: 'All Statuses', value: 'ALL' },
                { label: 'Unpaid Only', value: 'Unpaid' },
                { label: 'Partially Paid', value: 'Partially Paid' },
                { label: 'Overdue Bills', value: 'Overdue' },
                { label: 'Due in 7 Days', value: 'Due Soon' },
                { label: 'Under Dispute', value: 'Disputed' },
              ]}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Button size="small" onClick={handleSelectAll} style={{ fontSize: 11.5, fontWeight: 600 }}>
              Select All
            </Button>
            <Button size="small" onClick={handleClearSelection} style={{ fontSize: 11.5 }}>
              Clear Selection
            </Button>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#1E3A8A', marginLeft: 8 }}>
              {selectedBillIds.length} Selected
            </span>
          </div>
        </div>

        {/* Bills Selection Table */}
        <div style={{ border: '1px solid #E2E8F0', borderRadius: 10, overflow: 'hidden', marginBottom: 16 }}>
          <Table<BillSettlementItem>
            dataSource={filteredBills}
            columns={billColumns}
            rowKey="id"
            pagination={{ pageSize: 4 }}
            size="small"
            rowSelection={{
              selectedRowKeys: selectedBillIds,
              onChange: (keys) => {
                setSelectedBillIds(keys as string[]);
                setManualPayAmount(null);
              },
            }}
          />
        </div>

        {/* 3. Dual Discounts & Calculation Section */}
        <Row gutter={16} style={{ marginBottom: 16 }}>
          {/* Left: Purchase Invoice Discount Reference & Additional Payment Discount */}
          <Col span={14}>
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: 12,
                padding: 16,
                boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, color: '#1E3A8A', marginBottom: 8 }}>
                <BadgePercent size={17} color="#2563EB" />
                <span>Supplier Settlement Discount Configuration</span>
              </div>

              {/* Notice regarding Purchase Invoice Discount */}
              <Alert
                type="info"
                showIcon
                style={{ fontSize: 11.5, padding: '6px 12px', marginBottom: 12 }}
                message={
                  <span>
                    <strong>Purchase Invoice Discounts (₹{settlementSummary.totalPurchaseDiscounts.toLocaleString('en-IN')}):</strong> Already deducted during invoice booking and GST calculation. Reference only — not deducted twice.
                  </span>
                }
              />

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 12 }}>
                <Form.Item label={<span style={{ fontSize: 12, fontWeight: 600 }}>Additional Payment Discount Type</span>} style={{ marginBottom: 10 }}>
                  <Select
                    value={paymentDiscountType}
                    onChange={setPaymentDiscountType}
                    options={[
                      { label: 'Early Payment Discount (2/10 Net 30)', value: 'Early Payment Discount' },
                      { label: 'Cash Settlement Discount', value: 'Cash Discount' },
                      { label: 'Prompt Payment Discount', value: 'Prompt Payment Discount' },
                      { label: 'Special Negotiated Discount', value: 'Special Supplier Discount' },
                    ]}
                  />
                </Form.Item>

                <Form.Item label={<span style={{ fontSize: 12, fontWeight: 600 }}>Discount Rate (%)</span>} style={{ marginBottom: 10 }}>
                  <InputNumber
                    style={{ width: '100%' }}
                    min={0}
                    max={25}
                    value={paymentDiscountPercent}
                    onChange={(v) => {
                      setPaymentDiscountPercent(v || 0);
                      setManualPayAmount(null);
                    }}
                    addonAfter="%"
                  />
                </Form.Item>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Form.Item label={<span style={{ fontSize: 12, fontWeight: 600 }}>Discount Reason</span>} style={{ marginBottom: 0 }}>
                  <Input
                    value={paymentDiscountReason}
                    onChange={(e) => setPaymentDiscountReason(e.target.value)}
                    placeholder="e.g. Cleared within 10 days"
                  />
                </Form.Item>

                <Form.Item label={<span style={{ fontSize: 12, fontWeight: 600 }}>Agreement Reference</span>} style={{ marginBottom: 0 }}>
                  <Input
                    value={discountAgreementRef}
                    onChange={(e) => setDiscountAgreementRef(e.target.value)}
                    placeholder="e.g. AGR-2026-DISC-01"
                  />
                </Form.Item>
              </div>
            </div>
          </Col>

          {/* Right: Real-time Multi-Bill Settlement Summary Card */}
          <Col span={10}>
            <div
              style={{
                background: '#F8FAFC',
                border: '1.5px solid #CBD5E1',
                borderRadius: 12,
                padding: 16,
              }}
            >
              <div style={{ fontWeight: 800, color: '#1E3A8A', fontSize: 13, marginBottom: 10, display: 'flex', justifyContent: 'space-between' }}>
                <span>Combined Settlement Summary</span>
                <Tag color="blue">{settlementSummary.selectedCount} Bills Selected</Tag>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', fontSize: 12, borderBottom: '1px solid #E2E8F0' }}>
                <span style={{ color: '#64748B' }}>Total Selected Outstanding:</span>
                <span style={{ fontWeight: 700, color: '#0F172A' }}>₹{settlementSummary.totalOutstanding.toLocaleString('en-IN')}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', fontSize: 12, borderBottom: '1px solid #E2E8F0' }}>
                <span style={{ color: '#0284C7' }}>Invoice Discounts (Ref Only):</span>
                <span style={{ fontWeight: 600, color: '#0284C7' }}>- ₹{settlementSummary.totalPurchaseDiscounts.toLocaleString('en-IN')}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', fontSize: 12, borderBottom: '1px solid #E2E8F0' }}>
                <span style={{ color: '#16A34A', fontWeight: 700 }}>Additional Payment Discount:</span>
                <span style={{ fontWeight: 800, color: '#16A34A' }}>- ₹{settlementSummary.totalPaymentDiscounts.toLocaleString('en-IN')}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', fontSize: 13.5, borderBottom: '1.5px solid #CBD5E1', background: '#EFF6FF', paddingLeft: 6, paddingRight: 6, borderRadius: 6, margin: '6px 0' }}>
                <span style={{ fontWeight: 800, color: '#1E3A8A' }}>Total Net Payable:</span>
                <span style={{ fontWeight: 900, color: '#1E3A8A' }}>₹{settlementSummary.totalNetPayable.toLocaleString('en-IN')}</span>
              </div>

              <div style={{ marginTop: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>Payment Disbursement Amount:</span>
                  {manualPayAmount !== null && (
                    <Button type="link" size="small" onClick={() => setManualPayAmount(null)} style={{ padding: 0, height: 'auto', fontSize: 11 }}>
                      Reset to Net Payable
                    </Button>
                  )}
                </div>
                <InputNumber
                  style={{ width: '100%', borderColor: '#3B82F6' }}
                  size="middle"
                  value={manualPayAmount !== null ? manualPayAmount : settlementSummary.totalNetPayable}
                  onChange={(val) => setManualPayAmount(val)}
                  prefix="₹"
                />
              </div>

              {settlementSummary.remainingOutstanding > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 11.5, color: '#DC2626', fontWeight: 700 }}>
                  <span>Remaining Unpaid Balance:</span>
                  <span>₹{settlementSummary.remainingOutstanding.toLocaleString('en-IN')}</span>
                </div>
              )}
            </div>
          </Col>
        </Row>

        {/* 4. Payment Entry & Bank Clearing Details */}
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 12,
            border: '1px solid #E2E8F0',
            padding: '14px 18px',
            marginBottom: 20,
          }}
        >
          <div style={{ fontWeight: 800, color: '#1E3A8A', fontSize: 13, marginBottom: 12 }}>
            Bank Disbursement & Clearing Credentials
          </div>

          <Row gutter={14}>
            <Col span={6}>
              <Form.Item name="voucherNumber" label={<span style={{ fontSize: 12, fontWeight: 600 }}>Payment Voucher #</span>} rules={[{ required: true }]}>
                <Input disabled style={{ fontWeight: 800, color: '#1E40AF', background: '#F8FAFC' }} />
              </Form.Item>
            </Col>

            <Col span={6}>
              <Form.Item name="paymentDate" label={<span style={{ fontSize: 12, fontWeight: 600 }}>Payment Date</span>} rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>

            <Col span={6}>
              <Form.Item name="paymentMode" label={<span style={{ fontSize: 12, fontWeight: 600 }}>Payment Mode</span>} rules={[{ required: true }]}>
                <Select
                  value={paymentMode}
                  onChange={setPaymentMode}
                  options={[
                    { label: 'Bank Transfer (NEFT/RTGS)', value: 'Bank Transfer (NEFT/RTGS)' },
                    { label: 'NEFT Instant', value: 'NEFT' },
                    { label: 'RTGS High Value', value: 'RTGS' },
                    { label: 'IMPS 24x7', value: 'IMPS' },
                    { label: 'Corporate UPI', value: 'UPI' },
                    { label: 'Corporate Cheque', value: 'Cheque' },
                    { label: 'Petty Cash', value: 'Cash' },
                  ]}
                />
              </Form.Item>
            </Col>

            <Col span={6}>
              <Form.Item name="transactionRef" label={<span style={{ fontSize: 12, fontWeight: 600 }}>Bank UTR / Transaction Ref #</span>} rules={[{ required: true }]}>
                <Input placeholder="e.g. UTR-HDFC-991823" style={{ fontFamily: 'monospace', fontWeight: 600 }} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={14}>
            <Col span={10}>
              <Form.Item name="bankAccount" label={<span style={{ fontSize: 12, fontWeight: 600 }}>Disbursement Cash / Bank Account</span>} rules={[{ required: true }]}>
                <Select
                  value={bankAccount}
                  onChange={setBankAccount}
                  options={[
                    { label: 'HDFC Corporate Current A/C #5020 (Balance: ₹48.5L)', value: 'HDFC Corporate Current A/C #5020' },
                    { label: 'ICICI Operational Current A/C #9914 (Balance: ₹22.1L)', value: 'ICICI Operational Current A/C #9914' },
                    { label: 'State Bank of India Master A/C #3310 (Balance: ₹75.0L)', value: 'SBI Master Operating A/C #3310' },
                    { label: 'Central Depot Cash In Hand (Balance: ₹1.4L)', value: 'Central Cash In Hand' },
                  ]}
                />
              </Form.Item>
            </Col>

            <Col span={14}>
              <Form.Item name="paymentRemarks" label={<span style={{ fontSize: 12, fontWeight: 600 }}>Payment Remarks & Audit Narration</span>}>
                <Input placeholder="Settlement against approved PO & GRN invoices net of cash discount..." />
              </Form.Item>
            </Col>
          </Row>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <Button onClick={onClose} style={{ borderRadius: 8, height: 38, padding: '0 20px' }}>
            Cancel
          </Button>

          <Button
            type="primary"
            htmlType="submit"
            icon={<CheckCircle size={15} />}
            disabled={selectedBillIds.length === 0}
            style={{
              borderRadius: 8,
              height: 38,
              padding: '0 24px',
              fontWeight: 700,
              background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
              borderColor: '#1E3A8A',
              boxShadow: '0 2px 8px rgba(37, 99, 235, 0.25)',
            }}
          >
            Authorize & Disburse ₹{settlementSummary.actualPayAmount.toLocaleString('en-IN')}
          </Button>
        </div>
      </Form>
    </Modal>
  );
};
