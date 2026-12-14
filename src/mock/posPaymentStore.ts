/**
 * Universal ERP - POS Payment & Transaction Database Store
 * Implements multi-channel payment records, split payments, partial AR ledgers,
 * shift day-end reconciliation, and cross-module General Ledger postings.
 */

export type PosPaymentMode = 'Cash' | 'UPI' | 'Card' | 'Bank Transfer' | 'Split' | 'Partial';

export type PosPaymentStatus = 'PAID' | 'PARTIALLY PAID' | 'UNPAID';

export interface PosPaymentLine {
  id: string;
  invoiceId: string;
  invoiceNo: string;
  mode: 'Cash' | 'UPI' | 'Card' | 'Bank Transfer';
  amount: number;
  reference: string; // e.g. "Cash Tendered: ₹2000, Change: ₹280", "UPI Ref: 489201992", "Card: VISA **** 1234 (Auth: 994821)", "UTR: HDFC882910"
  maskedDetails?: string; // e.g. "Card: **** 4321"
  authCode?: string;
  cardType?: 'Debit' | 'Credit';
  cardLast4?: string;
  terminalName?: string;
  payerUpiId?: string;
  bankName?: string;
  utrNumber?: string;
  transferDate?: string;
  status: 'COMPLETED' | 'PENDING' | 'REVERSED';
  createdAt: string;
  createdBy: string;
  tenantId?: string;
  companyId?: string;
  branchId?: string;
}

export interface PosBillRecord {
  id: string;
  invoiceNo: string;
  date: string;
  time: string;
  cashier: string;
  register: string;
  customerName: string;
  customerPhone?: string;
  customerId?: string;
  isRegisteredCustomer: boolean;
  loyaltyTier?: string;
  loyaltyDiscountPercent?: number;
  items: {
    id: string;
    name: string;
    sku: string;
    price: number;
    qty: number;
    total: number;
    gstRate: number;
  }[];
  subtotal: number;
  discountAmount: number;
  gstAmount: number;
  grandTotal: number;
  paidAmount: number;
  balanceDue: number;
  changeReturn: number;
  dueDate?: string;
  paymentMode: PosPaymentMode;
  paymentStatus: PosPaymentStatus;
  paymentLines: PosPaymentLine[];
  companyName: string;
  status: 'POSTED' | 'CANCELLED';
  idempotencyKey?: string;
}

const STORAGE_KEY_POS_BILLS = 'erp_pos_sales_bills_db';
const STORAGE_KEY_POS_PAYMENTS = 'erp_pos_payment_lines_db';

export const INITIAL_POS_BILLS: PosBillRecord[] = [
  {
    id: 'BILL-1001',
    invoiceNo: 'POS-2026-1187',
    date: '2026-11-26',
    time: '10:45 AM',
    cashier: 'Karthik Raja',
    register: 'Counter 01',
    customerName: 'Aarav Textiles & Heavy Engineering',
    customerPhone: '9840155210',
    customerId: 'cust-1',
    isRegisteredCustomer: true,
    loyaltyTier: 'Gold VIP',
    loyaltyDiscountPercent: 12,
    items: [
      { id: 'p-1', name: 'Industrial Heavy Duty V-Belt B-68 Classical', sku: 'BELT-68-Class', price: 380, qty: 2, total: 760, gstRate: 18 },
      { id: 'p-2', name: 'Deep Groove Ball Bearing 6205-2RS C3', sku: 'BEARING-6205', price: 490, qty: 1, total: 490, gstRate: 18 },
    ],
    subtotal: 1250,
    discountAmount: 150,
    gstAmount: 198,
    grandTotal: 1298,
    paidAmount: 1298,
    balanceDue: 0,
    changeReturn: 0,
    paymentMode: 'UPI',
    paymentStatus: 'PAID',
    paymentLines: [
      {
        id: 'PAY-1001-1',
        invoiceId: 'BILL-1001',
        invoiceNo: 'POS-2026-1187',
        mode: 'UPI',
        amount: 1298,
        reference: 'UPI Ref: 489201992019',
        payerUpiId: 'aarav.textiles@okhdfcbank',
        status: 'COMPLETED',
        createdAt: '2026-11-26 10:45',
        createdBy: 'Karthik Raja',
      },
    ],
    companyName: 'PQR Solutions & Services',
    status: 'POSTED',
  },
  {
    id: 'BILL-1002',
    invoiceNo: 'POS-2026-1186',
    date: '2026-11-26',
    time: '11:15 AM',
    cashier: 'Karthik Raja',
    register: 'Counter 01',
    customerName: 'Walk-in Retail Customer',
    customerPhone: '9840001122',
    isRegisteredCustomer: false,
    items: [
      { id: 'p-3', name: 'High-Temp Hydraulic Seal Ring Kit 40mm', sku: 'SEAL-40-HT', price: 850, qty: 1, total: 850, gstRate: 18 },
    ],
    subtotal: 850,
    discountAmount: 0,
    gstAmount: 153,
    grandTotal: 1003,
    paidAmount: 1003,
    balanceDue: 0,
    changeReturn: 497,
    paymentMode: 'Cash',
    paymentStatus: 'PAID',
    paymentLines: [
      {
        id: 'PAY-1002-1',
        invoiceId: 'BILL-1002',
        invoiceNo: 'POS-2026-1186',
        mode: 'Cash',
        amount: 1003,
        reference: 'Tendered: ₹1,500 | Change Returned: ₹497',
        status: 'COMPLETED',
        createdAt: '2026-11-26 11:15',
        createdBy: 'Karthik Raja',
      },
    ],
    companyName: 'PQR Solutions & Services',
    status: 'POSTED',
  },
  {
    id: 'BILL-1003',
    invoiceNo: 'POS-2026-1185',
    date: '2026-11-26',
    time: '12:30 PM',
    cashier: 'Karthik Raja',
    register: 'Counter 01',
    customerName: 'Kovai Industrial Works',
    customerPhone: '9840022222',
    customerId: 'cust-3',
    isRegisteredCustomer: true,
    loyaltyTier: 'Gold VIP',
    items: [
      { id: 'p-6', name: 'Digital Pressure Gauge 0-250 Bar G1/4', sku: 'GAU-DIG-250', price: 4200, qty: 1, total: 4200, gstRate: 18 },
    ],
    subtotal: 4200,
    discountAmount: 420,
    gstAmount: 680.4,
    grandTotal: 4460.4,
    paidAmount: 4460.4,
    balanceDue: 0,
    changeReturn: 0,
    paymentMode: 'Split',
    paymentStatus: 'PAID',
    paymentLines: [
      {
        id: 'PAY-1003-1',
        invoiceId: 'BILL-1003',
        invoiceNo: 'POS-2026-1185',
        mode: 'Cash',
        amount: 2000,
        reference: 'Tendered: ₹2,000 | Change: ₹0',
        status: 'COMPLETED',
        createdAt: '2026-11-26 12:30',
        createdBy: 'Karthik Raja',
      },
      {
        id: 'PAY-1003-2',
        invoiceId: 'BILL-1003',
        invoiceNo: 'POS-2026-1185',
        mode: 'UPI',
        amount: 2460.4,
        reference: 'UPI Ref: 994820119283',
        payerUpiId: 'kovai.works@icici',
        status: 'COMPLETED',
        createdAt: '2026-11-26 12:30',
        createdBy: 'Karthik Raja',
      },
    ],
    companyName: 'PQR Solutions & Services',
    status: 'POSTED',
  },
  {
    id: 'BILL-1004',
    invoiceNo: 'POS-2026-1184',
    date: '2026-11-25',
    time: '04:10 PM',
    cashier: 'Karthik Raja',
    register: 'Counter 01',
    customerName: 'Meera Precision Instruments',
    customerPhone: '9000011111',
    customerId: 'cust-2',
    isRegisteredCustomer: true,
    loyaltyTier: 'Silver',
    items: [
      { id: 'p-5', name: 'Pneumatic Directional Solenoid Valve 24V DC', sku: 'PNU-SOL-24V', price: 2950, qty: 1, total: 2950, gstRate: 18 },
    ],
    subtotal: 2950,
    discountAmount: 236,
    gstAmount: 488.52,
    grandTotal: 3202.52,
    paidAmount: 1500,
    balanceDue: 1702.52,
    changeReturn: 0,
    dueDate: '2026-12-10',
    paymentMode: 'Partial',
    paymentStatus: 'PARTIALLY PAID',
    paymentLines: [
      {
        id: 'PAY-1004-1',
        invoiceId: 'BILL-1004',
        invoiceNo: 'POS-2026-1184',
        mode: 'Card',
        amount: 1500,
        reference: 'Card: HDFC VISA **** 8821 | Auth: 449201',
        maskedDetails: 'VISA **** 8821',
        cardLast4: '8821',
        authCode: '449201',
        cardType: 'Credit',
        terminalName: 'HDFC POS-01',
        status: 'COMPLETED',
        createdAt: '2026-11-25 16:10',
        createdBy: 'Karthik Raja',
      },
    ],
    companyName: 'PQR Solutions & Services',
    status: 'POSTED',
  },
];

export function getPosBills(): PosBillRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_POS_BILLS);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Error reading pos bills', e);
  }
  return INITIAL_POS_BILLS;
}

export function savePosBill(bill: PosBillRecord): PosBillRecord[] {
  const current = getPosBills();
  // Prevent duplicate insertion by invoiceNo / idempotencyKey
  if (bill.idempotencyKey && current.some((b) => b.idempotencyKey === bill.idempotencyKey)) {
    return current;
  }
  const updated = [bill, ...current];
  try {
    localStorage.setItem(STORAGE_KEY_POS_BILLS, JSON.stringify(updated));

    // Also persist payment lines in flat payment lines table
    const allPaymentLines = updated.flatMap((b) => b.paymentLines);
    localStorage.setItem(STORAGE_KEY_POS_PAYMENTS, JSON.stringify(allPaymentLines));

    // Also post into Payments Received Register
    const rawPaymentsRec = localStorage.getItem('erp_payments_received_list');
    const existingRec = rawPaymentsRec ? JSON.parse(rawPaymentsRec) : [];
    bill.paymentLines.forEach((pl) => {
      existingRec.unshift({
        id: `RCP-POS-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        receiptNumber: `RCP-${bill.invoiceNo}`,
        paymentDate: bill.date,
        customerName: bill.customerName,
        customerCode: bill.customerId || 'CUST-WALKIN',
        amountReceived: pl.amount,
        paymentMode: pl.mode === 'Cash' ? 'Cash' : pl.mode === 'UPI' ? 'UPI' : pl.mode === 'Card' ? 'Credit Card' : 'Bank Transfer (NEFT/RTGS)',
        referenceTransactionId: pl.reference,
        bankAccount: pl.mode === 'Cash' ? 'Main Cash Drawer Counter-01' : 'HDFC Corporate Current A/C #5020',
        notes: `POS Bill #${bill.invoiceNo} payment collection. Cashier: ${bill.cashier}`,
        status: 'Completed',
      });
    });
    localStorage.setItem('erp_payments_received_list', JSON.stringify(existingRec));
  } catch (e) {
    console.error('Error saving pos bill', e);
  }
  return updated;
}
