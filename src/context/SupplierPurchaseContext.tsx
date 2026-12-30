import React, { createContext, useContext, useState, useEffect } from 'react';
import { App as AntdApp } from 'antd';
import { safeStorage } from '../utils/safeStorage';

// ============================================================================
// 1. DATA MODELS FOR COMPLETE SUPPLIER & PURCHASE MANAGEMENT
// ============================================================================

export interface SupplierContact {
  id: string;
  name: string;
  designation: string;
  email: string;
  phone: string;
  isPrimary: boolean;
}

export interface SupplierDocument {
  id: string;
  docType: 'GST Certificate' | 'PAN Card' | 'Bank Proof' | 'Supplier Agreement' | 'Other';
  name: string;
  uploadDate: string;
  fileSize: string;
  fileUrl?: string;
}

export interface Supplier {
  id: string; // e.g. SUP-001
  supplierCode: string;
  name: string;
  companyName: string;
  supplierType: 'Manufacturer' | 'Authorized Distributor' | 'Wholesaler' | 'Specialized Service';
  category: 'Electrical & Motors' | 'Raw Materials' | 'Pneumatics & Hydraulics' | 'Packaging & Consumables' | 'General Spares';
  contactPerson: string;
  mobile: string;
  alternateMobile?: string;
  email: string;
  website?: string;
  // Address
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  // Tax Information
  gstRegistrationType: 'Regular' | 'Composition' | 'Unregistered' | 'Overseas';
  gstin: string;
  pan: string;
  taxApplicable: boolean;
  // Business Information
  paymentTerms: 'Cash' | 'Immediate' | '15 Days' | '30 Days' | '45 Days' | '60 Days' | 'Custom';
  creditLimit: number;
  openingBalance: number;
  bankName: string;
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  branch: string;
  // Additional
  supplierGroup: 'Tier 1 Preferred' | 'OEM Manufacturers' | 'Local Distributors' | 'Contractual Vendors';
  status: 'Active' | 'Inactive';
  notes?: string;
  contacts: SupplierContact[];
  documents: SupplierDocument[];
  createdAt: string;
}

export interface PurchaseItemLine {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  category: string;
  orderedQty: number;
  receivedQty?: number;
  acceptedQty?: number;
  rejectedQty?: number;
  unitPrice: number;
  discountPercent: number;
  gstPercent: number; // e.g. 18%
  taxableAmount: number; // orderedQty * unitPrice * (1 - discount/100)
  gstAmount: number;
  totalAmount: number;
  unit: string;
}

export interface PurchaseRequisition {
  id: string;
  prNumber: string;
  requestDate: string;
  requiredDate: string;
  requestedBy: string;
  department: string;
  warehouse: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  reason: string;
  items: PurchaseItemLine[];
  estimatedTotal: number;
  approvalStatus: 'Pending Approval' | 'Approved' | 'Rejected' | 'Converted to PO';
  approvedBy?: string;
  approvalDate?: string;
  notes?: string;
}

export interface SupplierQuotation {
  id: string;
  quotationNumber: string;
  supplierId: string;
  supplierName: string;
  quotationDate: string;
  validUntil: string;
  requisitionRef?: string;
  items: PurchaseItemLine[];
  subtotal: number;
  totalDiscount: number;
  totalGst: number;
  shippingCharges: number;
  totalAmount: number;
  paymentTerms: string;
  termsAndConditions: string;
  attachmentName?: string;
  status: 'Submitted' | 'Accepted' | 'Under Review' | 'Rejected';
}

export interface PurchaseOrder {
  id: string;
  poNumber: string; // Auto-generated e.g. PO-2026-101
  supplierId: string;
  supplierName: string;
  poDate: string;
  expectedDeliveryDate: string;
  warehouse: string;
  deliveryAddress: string;
  paymentTerms: string;
  items: PurchaseItemLine[];
  subtotal: number;
  discountTotal: number;
  gstTotal: number;
  shippingCharges: number;
  totalAmount: number;
  notes?: string;
  approvalStatus: 'Draft' | 'Pending Approval' | 'Approved' | 'Sent to Supplier' | 'Partially Received' | 'Fully Received' | 'Cancelled';
  grnStatus: 'Pending GRN' | 'Partially Received' | 'Completely Received';
  billingStatus: 'Unbilled' | 'Partially Billed' | 'Fully Billed';
  approvedBy?: string;
}

export interface GoodsReceivedNote {
  id: string;
  grnNumber: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  receivedDate: string;
  warehouse: string;
  receivedBy: string;
  remarks?: string;
  items: {
    productId: string;
    productName: string;
    sku: string;
    orderedQty: number;
    receivedQty: number;
    acceptedQty: number;
    rejectedQty: number;
    damagedQty: number;
    batchNumber: string;
    serialNumber?: string;
    expiryDate?: string;
    remarks?: string;
  }[];
  qcStatus: 'QC Passed' | 'QC Failed with Rejections';
  status: 'Approved & Stock Updated' | 'Pending Verification';
}

export interface PurchaseBill {
  id: string;
  billNumber: string;
  supplierInvoiceNumber: string;
  supplierId: string;
  supplierName: string;
  poNumber: string;
  grnNumber: string;
  billDate: string;
  dueDate: string;
  items: PurchaseItemLine[];
  taxableAmount: number;
  gstAmount: number;
  shippingCharges: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  paymentStatus: 'Unpaid' | 'Partially Paid' | 'Paid' | 'Overdue';
  attachment?: string;
}

export interface PurchasePayment {
  id: string;
  paymentNumber: string;
  supplierId: string;
  supplierName: string;
  billNumber: string;
  paymentDate: string;
  amount: number;
  paymentMethod: 'NEFT' | 'RTGS' | 'Cheque' | 'UPI' | 'Cash';
  bankOrCashAccount: string;
  transactionRef: string;
  notes?: string;
}

export interface PurchaseReturn {
  id: string;
  returnNumber: string;
  supplierId: string;
  supplierName: string;
  originalPoNumber: string;
  originalGrnNumber: string;
  billNumber?: string;
  productName: string;
  sku: string;
  returnQty: number;
  unitPrice: number;
  returnAmount: number;
  returnReason: 'Damaged in Transit' | 'Quality Non-Conformance' | 'Defective Lot' | 'Excess Shipment' | 'Expired Material';
  returnDate: string;
  refundMethod: 'Supplier Debit Note' | 'Bank Refund' | 'Adjustment Next Bill';
  creditNoteRef?: string;
  status: 'Pending Approval' | 'Approved & Stock Deducted' | 'Settled';
}

// ============================================================================
// 2. SEED DATA - FULLY INTEGRATED & RELATIONAL
// ============================================================================

const SEED_SUPPLIERS: Supplier[] = [
  {
    id: 'SUP-001',
    supplierCode: 'SUP-SIEMENS',
    name: 'Siemens Precision Controls',
    companyName: 'Siemens Industrial Automation Ltd',
    supplierType: 'Manufacturer',
    category: 'Electrical & Motors',
    contactPerson: 'Harish Mehta',
    mobile: '+91 98401 99221',
    alternateMobile: '+91 98401 99220',
    email: 'b2b.orders@siemens-india.com',
    website: 'https://siemens.com',
    addressLine1: 'Worli Technology Hub, Dr. Annie Besant Road',
    addressLine2: 'Industrial Tower 4',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    pincode: '400018',
    gstRegistrationType: 'Regular',
    gstin: '27AAACS1234F1Z8',
    pan: 'AAACS1234F',
    taxApplicable: true,
    paymentTerms: '30 Days',
    creditLimit: 5000000,
    openingBalance: 0,
    bankName: 'HDFC Bank Ltd',
    accountHolderName: 'Siemens Industrial Automation Ltd',
    accountNumber: '50200011899201',
    ifscCode: 'HDFC0000060',
    branch: 'Worli Branch',
    supplierGroup: 'Tier 1 Preferred',
    status: 'Active',
    notes: 'Primary supplier for 3-Phase induction motors and automation PLC spares.',
    contacts: [
      { id: 'c-1', name: 'Harish Mehta', designation: 'Senior Key Account Manager', email: 'hmehta@siemens.com', phone: '+91 98401 99221', isPrimary: true },
      { id: 'c-2', name: 'Deepa Krishnan', designation: 'Billing & Accounts Specialist', email: 'billing.west@siemens.com', phone: '+91 98401 99225', isPrimary: false },
    ],
    documents: [
      { id: 'doc-1', docType: 'GST Certificate', name: 'GST_Reg_Siemens_27AAACS1234F1Z8.pdf', uploadDate: '2026-01-15', fileSize: '1.2 MB' },
      { id: 'doc-2', docType: 'Bank Proof', name: 'HDFC_Cancelled_Cheque_Siemens.pdf', uploadDate: '2026-01-15', fileSize: '680 KB' },
    ],
    createdAt: '2026-01-10',
  },
  {
    id: 'SUP-002',
    supplierCode: 'SUP-ABB',
    name: 'ABB Power & Drives',
    companyName: 'ABB Power & Drives India Pvt Ltd',
    supplierType: 'Manufacturer',
    category: 'Pneumatics & Hydraulics',
    contactPerson: 'Girish Kulkarni',
    mobile: '+91 98800 23411',
    email: 'drives.sales@in.abb.com',
    website: 'https://abb.com',
    addressLine1: 'Peenya Industrial Area, Phase II',
    city: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    pincode: '560058',
    gstRegistrationType: 'Regular',
    gstin: '29AAACA0123P1Z2',
    pan: 'AAACA0123P',
    taxApplicable: true,
    paymentTerms: '45 Days',
    creditLimit: 4000000,
    openingBalance: 0,
    bankName: 'Standard Chartered Bank',
    accountHolderName: 'ABB Power & Drives India Pvt Ltd',
    accountNumber: '22105991823001',
    ifscCode: 'SCBL0036001',
    branch: 'MG Road Bengaluru',
    supplierGroup: 'Tier 1 Preferred',
    status: 'Active',
    notes: 'Authorized supply partner for Variable Frequency Drives and servo controllers.',
    contacts: [
      { id: 'c-3', name: 'Girish Kulkarni', designation: 'Zonal Sales Head', email: 'gkulkarni@in.abb.com', phone: '+91 98800 23411', isPrimary: true },
    ],
    documents: [
      { id: 'doc-3', docType: 'GST Certificate', name: 'ABB_GSTIN_Certificate.pdf', uploadDate: '2026-02-01', fileSize: '950 KB' },
    ],
    createdAt: '2026-01-20',
  },
  {
    id: 'SUP-003',
    supplierCode: 'SUP-ASIANPAINTS',
    name: 'Asian Paints Industrial Supply',
    companyName: 'Asian Paints PPG India Pvt Ltd',
    supplierType: 'Manufacturer',
    category: 'Raw Materials',
    contactPerson: 'R. Venkatesan',
    mobile: '+91 94440 88219',
    email: 'industrial.chennai@asianpaints.com',
    website: 'https://asianpaints.com',
    addressLine1: 'Plot 78, Sriperumbudur SIPCOT Industrial Park',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    pincode: '602105',
    gstRegistrationType: 'Regular',
    gstin: '33AABCA1234N1Z5',
    pan: 'AABCA1234N',
    taxApplicable: true,
    paymentTerms: '30 Days',
    creditLimit: 3000000,
    openingBalance: 0,
    bankName: 'State Bank of India',
    accountHolderName: 'Asian Paints PPG India Pvt Ltd',
    accountNumber: '33100299812',
    ifscCode: 'SBIN0001822',
    branch: 'SIPCOT Sriperumbudur',
    supplierGroup: 'OEM Manufacturers',
    status: 'Active',
    notes: 'Direct bulk manufacturer for coatings, interior emulsion, wall primer, and industrial paints.',
    contacts: [
      { id: 'c-4', name: 'R. Venkatesan', designation: 'Commercial Manager', email: 'rvenkat@asianpaints.com', phone: '+91 94440 88219', isPrimary: true },
    ],
    documents: [
      { id: 'doc-4', docType: 'Supplier Agreement', name: 'Asian_Paints_Annual_Supply_Contract.pdf', uploadDate: '2026-01-05', fileSize: '2.4 MB' },
    ],
    createdAt: '2026-01-05',
  },
  {
    id: 'SUP-004',
    supplierCode: 'SUP-BHARAT-HYD',
    name: 'Bharat Hydraulic Components',
    companyName: 'Bharat Hydraulic Components Ltd',
    supplierType: 'Authorized Distributor',
    category: 'Pneumatics & Hydraulics',
    contactPerson: 'K. Parthasarathy',
    mobile: '+91 94440 22334',
    email: 'sales@bharathydraulics.in',
    addressLine1: '44 Industrial Estate, Ambattur',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    pincode: '600058',
    gstRegistrationType: 'Regular',
    gstin: '33AABCB5512L1Z9',
    pan: 'AABCB5512L',
    taxApplicable: true,
    paymentTerms: '15 Days',
    creditLimit: 2000000,
    openingBalance: 0,
    bankName: 'Canara Bank',
    accountHolderName: 'Bharat Hydraulic Components Ltd',
    accountNumber: '110299381029',
    ifscCode: 'CNRB0001029',
    branch: 'Ambattur Industrial Estate',
    supplierGroup: 'Local Distributors',
    status: 'Active',
    notes: 'Supplier for hydraulic seal kits, solenoid valves, and pneumatic fittings.',
    contacts: [
      { id: 'c-5', name: 'K. Parthasarathy', designation: 'Managing Partner', email: 'kpartha@bharathydraulics.in', phone: '+91 94440 22334', isPrimary: true },
    ],
    documents: [],
    createdAt: '2026-02-10',
  },
];

const SEED_PURCHASE_ORDERS: PurchaseOrder[] = [
  {
    id: 'po-1',
    poNumber: 'PO-2026-101',
    supplierId: 'SUP-001',
    supplierName: 'Siemens Precision Controls',
    poDate: '2026-11-05',
    expectedDeliveryDate: '2026-11-15',
    warehouse: 'Chennai Central Depot (WH-01)',
    deliveryAddress: 'Plot 18, Central Logistics Way, Ambattur Industrial Estate, Chennai 600058',
    paymentTerms: '30 Days',
    approvalStatus: 'Fully Received',
    grnStatus: 'Completely Received',
    billingStatus: 'Fully Billed',
    approvedBy: 'Devi Admin',
    items: [
      {
        id: 'poi-1',
        productId: 'prod-01',
        productName: '3-Phase Induction Motor 15kW Heavy Duty',
        sku: 'MOT-3PH-015KW',
        category: 'Electrical Motors',
        orderedQty: 10,
        receivedQty: 10,
        acceptedQty: 10,
        unitPrice: 42500,
        discountPercent: 5,
        gstPercent: 18,
        taxableAmount: 403750,
        gstAmount: 72675,
        totalAmount: 476425,
        unit: 'PCS',
      },
    ],
    subtotal: 425000,
    discountTotal: 21250,
    gstTotal: 72675,
    shippingCharges: 2500,
    totalAmount: 478925,
    notes: 'Delivery completed with warranty cards and test certificates.',
  },
  {
    id: 'po-2',
    poNumber: 'PO-2026-102',
    supplierId: 'SUP-002',
    supplierName: 'ABB Power & Drives',
    poDate: '2026-11-08',
    expectedDeliveryDate: '2026-11-18',
    warehouse: 'Bangalore Regional Hub (WH-02)',
    deliveryAddress: 'Gate 2, Peenya Industrial Complex, Bengaluru 560058',
    paymentTerms: '45 Days',
    approvalStatus: 'Sent to Supplier',
    grnStatus: 'Pending GRN',
    billingStatus: 'Unbilled',
    approvedBy: 'Devi Admin',
    items: [
      {
        id: 'poi-2',
        productId: 'prod-02',
        productName: 'Variable Frequency Drive 22kW 415V IP65',
        sku: 'VFD-DRV-022KW',
        category: 'Automation Drives',
        orderedQty: 6,
        receivedQty: 0,
        unitPrice: 68000,
        discountPercent: 4,
        gstPercent: 18,
        taxableAmount: 391680,
        gstAmount: 70502,
        totalAmount: 462182,
        unit: 'PCS',
      },
    ],
    subtotal: 408000,
    discountTotal: 16320,
    gstTotal: 70502,
    shippingCharges: 1800,
    totalAmount: 463982,
    notes: 'In-transit shipment via VRL Logistics.',
  },
  {
    id: 'po-3',
    poNumber: 'PO-2026-103',
    supplierId: 'SUP-003',
    supplierName: 'Asian Paints Industrial Supply',
    poDate: '2026-11-10',
    expectedDeliveryDate: '2026-11-16',
    warehouse: 'Chennai Central Depot (WH-01)',
    deliveryAddress: 'Warehouse B, SIPCOT Phase 1, Chennai 602105',
    paymentTerms: '30 Days',
    approvalStatus: 'Fully Received',
    grnStatus: 'Completely Received',
    billingStatus: 'Fully Billed',
    approvedBy: 'Devi Admin',
    items: [
      {
        id: 'poi-3',
        productId: 'prod-paint-01',
        productName: 'Interior Emulsion Royal Gloss 20L',
        sku: 'STP-001',
        category: 'Paints',
        orderedQty: 100,
        receivedQty: 100,
        acceptedQty: 95,
        rejectedQty: 5,
        unitPrice: 2250,
        discountPercent: 10,
        gstPercent: 18,
        taxableAmount: 202500,
        gstAmount: 36450,
        totalAmount: 238950,
        unit: 'BUCKET',
      },
    ],
    subtotal: 225000,
    discountTotal: 22500,
    gstTotal: 36450,
    shippingCharges: 1200,
    totalAmount: 240150,
    notes: 'Batch manufacturing date verified; 5 buckets damaged in transit.',
  },
  {
    id: 'po-4',
    poNumber: 'PO-2026-104',
    supplierId: 'SUP-004',
    supplierName: 'Bharat Hydraulic Components',
    poDate: '2026-11-14',
    expectedDeliveryDate: '2026-11-20',
    warehouse: 'Chennai Central Depot (WH-01)',
    deliveryAddress: '44 Industrial Estate, Ambattur, Chennai',
    paymentTerms: '15 Days',
    approvalStatus: 'Approved',
    grnStatus: 'Pending GRN',
    billingStatus: 'Unbilled',
    approvedBy: 'Devi Admin',
    items: [
      {
        id: 'poi-4',
        productId: 'prod-04',
        productName: 'High-Pressure Hydraulic Seal Kit 40mm',
        sku: 'SEAL-HYD-040',
        category: 'Hydraulics',
        orderedQty: 40,
        unitPrice: 1200,
        discountPercent: 5,
        gstPercent: 18,
        taxableAmount: 45600,
        gstAmount: 8208,
        totalAmount: 53808,
        unit: 'KITS',
      },
    ],
    subtotal: 48000,
    discountTotal: 2400,
    gstTotal: 8208,
    shippingCharges: 500,
    totalAmount: 54308,
  },
];

const SEED_GRNS: GoodsReceivedNote[] = [
  {
    id: 'grn-1',
    grnNumber: 'GRN-2026-081',
    poNumber: 'PO-2026-101',
    supplierId: 'SUP-001',
    supplierName: 'Siemens Precision Controls',
    receivedDate: '2026-11-14',
    warehouse: 'Chennai Central Depot (WH-01)',
    receivedBy: 'R. Gopinath (Warehouse Supv)',
    qcStatus: 'QC Passed',
    status: 'Approved & Stock Updated',
    remarks: 'Motors passed 415V insulation and vibration inspection.',
    items: [
      {
        productId: 'prod-01',
        productName: '3-Phase Induction Motor 15kW Heavy Duty',
        sku: 'MOT-3PH-015KW',
        orderedQty: 10,
        receivedQty: 10,
        acceptedQty: 10,
        rejectedQty: 0,
        damagedQty: 0,
        batchNumber: 'BAT-2026-M15',
        serialNumber: 'SN-SIE-1001 to 1010',
      },
    ],
  },
  {
    id: 'grn-2',
    grnNumber: 'GRN-2026-082',
    poNumber: 'PO-2026-103',
    supplierId: 'SUP-003',
    supplierName: 'Asian Paints Industrial Supply',
    receivedDate: '2026-11-15',
    warehouse: 'Chennai Central Depot (WH-01)',
    receivedBy: 'Santosh Gowda',
    qcStatus: 'QC Failed with Rejections',
    status: 'Approved & Stock Updated',
    remarks: '95 buckets accepted and stocked; 5 buckets rejected due to bottom seal leakage.',
    items: [
      {
        productId: 'prod-paint-01',
        productName: 'Interior Emulsion Royal Gloss 20L',
        sku: 'STP-001',
        orderedQty: 100,
        receivedQty: 100,
        acceptedQty: 95,
        rejectedQty: 5,
        damagedQty: 5,
        batchNumber: 'AP-LOT-2026-NOV',
        expiryDate: '2028-11-30',
        remarks: 'Seal leak on 5 cans; Debit note PR-2026-04 created',
      },
    ],
  },
];

const SEED_BILLS: PurchaseBill[] = [
  {
    id: 'bill-1',
    billNumber: 'PB-2026-091',
    supplierInvoiceNumber: 'INV-SIE-88190',
    supplierId: 'SUP-001',
    supplierName: 'Siemens Precision Controls',
    poNumber: 'PO-2026-101',
    grnNumber: 'GRN-2026-081',
    billDate: '2026-11-14',
    dueDate: '2026-12-14',
    taxableAmount: 403750,
    gstAmount: 72675,
    shippingCharges: 2500,
    totalAmount: 478925,
    paidAmount: 200000,
    balanceAmount: 278925,
    paymentStatus: 'Partially Paid',
    items: [
      {
        id: 'pbi-1',
        productId: 'prod-01',
        productName: '3-Phase Induction Motor 15kW Heavy Duty',
        sku: 'MOT-3PH-015KW',
        category: 'Electrical Motors',
        orderedQty: 10,
        acceptedQty: 10,
        unitPrice: 42500,
        discountPercent: 5,
        gstPercent: 18,
        taxableAmount: 403750,
        gstAmount: 72675,
        totalAmount: 476425,
        unit: 'PCS',
      },
    ],
  },
  {
    id: 'bill-2',
    billNumber: 'PB-2026-092',
    supplierInvoiceNumber: 'AP-INV-2026-778',
    supplierId: 'SUP-003',
    supplierName: 'Asian Paints Industrial Supply',
    poNumber: 'PO-2026-103',
    grnNumber: 'GRN-2026-082',
    billDate: '2026-11-15',
    dueDate: '2026-12-15',
    taxableAmount: 192375, // for 95 accepted
    gstAmount: 34628,
    shippingCharges: 1200,
    totalAmount: 228203,
    paidAmount: 228203,
    balanceAmount: 0,
    paymentStatus: 'Paid',
    items: [
      {
        id: 'pbi-2',
        productId: 'prod-paint-01',
        productName: 'Interior Emulsion Royal Gloss 20L',
        sku: 'STP-001',
        category: 'Paints',
        orderedQty: 95,
        unitPrice: 2250,
        discountPercent: 10,
        gstPercent: 18,
        taxableAmount: 192375,
        gstAmount: 34628,
        totalAmount: 227003,
        unit: 'BUCKET',
      },
    ],
  },
];

const SEED_PAYMENTS: PurchasePayment[] = [
  {
    id: 'pay-1',
    paymentNumber: 'PAY-2026-041',
    supplierId: 'SUP-001',
    supplierName: 'Siemens Precision Controls',
    billNumber: 'PB-2026-091',
    paymentDate: '2026-11-18',
    amount: 200000,
    paymentMethod: 'RTGS',
    bankOrCashAccount: 'HDFC Corporate Current Account (A/c ...8821)',
    transactionRef: 'UTR-HDFC-9918237721',
    notes: 'Advance part disbursement against PB-2026-091.',
  },
  {
    id: 'pay-2',
    paymentNumber: 'PAY-2026-042',
    supplierId: 'SUP-003',
    supplierName: 'Asian Paints Industrial Supply',
    billNumber: 'PB-2026-092',
    paymentDate: '2026-11-19',
    amount: 228203,
    paymentMethod: 'NEFT',
    bankOrCashAccount: 'SBI Primary Operating Account (A/c ...1029)',
    transactionRef: 'UTR-SBIN-8827163301',
    notes: 'Full payment cleared after debit note adjustment.',
  },
];

const SEED_RETURNS: PurchaseReturn[] = [
  {
    id: 'ret-1',
    returnNumber: 'PR-2026-04',
    supplierId: 'SUP-003',
    supplierName: 'Asian Paints Industrial Supply',
    originalPoNumber: 'PO-2026-103',
    originalGrnNumber: 'GRN-2026-082',
    billNumber: 'PB-2026-092',
    productName: 'Interior Emulsion Royal Gloss 20L',
    sku: 'STP-001',
    returnQty: 5,
    unitPrice: 2250,
    returnAmount: 11947,
    returnReason: 'Damaged in Transit',
    returnDate: '2026-11-16',
    refundMethod: 'Supplier Debit Note',
    creditNoteRef: 'DN-AP-2026-09',
    status: 'Approved & Stock Deducted',
  },
];

const SEED_REQUISITIONS: PurchaseRequisition[] = [
  {
    id: 'pr-1',
    prNumber: 'PR-2026-01',
    requestDate: '2026-11-02',
    requiredDate: '2026-11-12',
    requestedBy: 'Rajesh Subramanian',
    department: 'Manufacturing & Assembly',
    warehouse: 'Chennai Central Depot (WH-01)',
    priority: 'Critical',
    reason: 'Depleted motor stock for ongoing heavy pump conveyor build.',
    estimatedTotal: 425000,
    approvalStatus: 'Converted to PO',
    approvedBy: 'Devi Admin',
    approvalDate: '2026-11-04',
    items: [
      {
        id: 'pri-1',
        productId: 'prod-01',
        productName: '3-Phase Induction Motor 15kW Heavy Duty',
        sku: 'MOT-3PH-015KW',
        category: 'Electrical Motors',
        orderedQty: 10,
        unitPrice: 42500,
        discountPercent: 0,
        gstPercent: 18,
        taxableAmount: 425000,
        gstAmount: 76500,
        totalAmount: 501500,
        unit: 'PCS',
      },
    ],
  },
  {
    id: 'pr-2',
    prNumber: 'PR-2026-02',
    requestDate: '2026-11-15',
    requiredDate: '2026-11-25',
    requestedBy: 'Santosh Gowda',
    department: 'Maintenance & Spares',
    warehouse: 'Bangalore Regional Hub (WH-02)',
    priority: 'High',
    reason: 'Low stock safety replenishment for pneumatic seals and pressure gauges.',
    estimatedTotal: 180000,
    approvalStatus: 'Pending Approval',
    items: [
      {
        id: 'pri-2',
        productId: 'prod-04',
        productName: 'High-Pressure Hydraulic Seal Kit 40mm',
        sku: 'SEAL-HYD-040',
        category: 'Hydraulics',
        orderedQty: 50,
        unitPrice: 1200,
        discountPercent: 0,
        gstPercent: 18,
        taxableAmount: 60000,
        gstAmount: 10800,
        totalAmount: 70800,
        unit: 'KITS',
      },
    ],
  },
];

const SEED_QUOTATIONS: SupplierQuotation[] = [
  {
    id: 'q-1',
    quotationNumber: 'RFQ-SIE-2026-90',
    supplierId: 'SUP-001',
    supplierName: 'Siemens Precision Controls',
    quotationDate: '2026-11-03',
    validUntil: '2026-12-03',
    requisitionRef: 'PR-2026-01',
    items: [
      {
        id: 'qi-1',
        productId: 'prod-01',
        productName: '3-Phase Induction Motor 15kW Heavy Duty',
        sku: 'MOT-3PH-015KW',
        category: 'Electrical Motors',
        orderedQty: 10,
        unitPrice: 42500,
        discountPercent: 5,
        gstPercent: 18,
        taxableAmount: 403750,
        gstAmount: 72675,
        totalAmount: 476425,
        unit: 'PCS',
      },
    ],
    subtotal: 425000,
    totalDiscount: 21250,
    totalGst: 72675,
    shippingCharges: 2500,
    totalAmount: 478925,
    paymentTerms: 'Net 30 Days from invoice',
    termsAndConditions: 'Ex-works Mumbai, 18 months standard replacement warranty.',
    status: 'Accepted',
  },
  {
    id: 'q-2',
    quotationNumber: 'RFQ-ABB-2026-44',
    supplierId: 'SUP-002',
    supplierName: 'ABB Power & Drives',
    quotationDate: '2026-11-04',
    validUntil: '2026-12-04',
    requisitionRef: 'PR-2026-01',
    items: [
      {
        id: 'qi-2',
        productId: 'prod-01',
        productName: '3-Phase Induction Motor 15kW Heavy Duty',
        sku: 'MOT-3PH-015KW',
        category: 'Electrical Motors',
        orderedQty: 10,
        unitPrice: 44000,
        discountPercent: 3,
        gstPercent: 18,
        taxableAmount: 426800,
        gstAmount: 76824,
        totalAmount: 503624,
        unit: 'PCS',
      },
    ],
    subtotal: 440000,
    totalDiscount: 13200,
    totalGst: 76824,
    shippingCharges: 3000,
    totalAmount: 506624,
    paymentTerms: 'Net 45 Days',
    termsAndConditions: 'Door delivery Bengaluru hub included.',
    status: 'Rejected',
  },
];

// ============================================================================
// 3. CONTEXT & STATE HOOK
// ============================================================================

interface SupplierPurchaseContextType {
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  grns: GoodsReceivedNote[];
  purchaseBills: PurchaseBill[];
  payments: PurchasePayment[];
  returns: PurchaseReturn[];
  requisitions: PurchaseRequisition[];
  quotations: SupplierQuotation[];
  // Actions
  addSupplier: (supplier: Omit<Supplier, 'id' | 'createdAt' | 'contacts' | 'documents'>) => Supplier;
  updateSupplier: (id: string, updates: Partial<Supplier>) => void;
  deleteSupplier: (id: string) => boolean;
  addPurchaseOrder: (po: Omit<PurchaseOrder, 'id'>) => PurchaseOrder;
  updatePurchaseOrderStatus: (id: string, status: PurchaseOrder['approvalStatus']) => void;
  addGrn: (grn: Omit<GoodsReceivedNote, 'id'>) => GoodsReceivedNote;
  addPurchaseBill: (bill: Omit<PurchaseBill, 'id'>) => PurchaseBill;
  addPayment: (payment: Omit<PurchasePayment, 'id'>) => PurchasePayment;
  addReturn: (ret: Omit<PurchaseReturn, 'id'>) => PurchaseReturn;
  addRequisition: (req: Omit<PurchaseRequisition, 'id'>) => PurchaseRequisition;
  addQuotation: (quo: Omit<SupplierQuotation, 'id'>) => SupplierQuotation;
  // Computed supplier metrics helper
  getSupplierMetrics: (supplierId: string) => {
    totalPurchases: number;
    totalOrders: number;
    totalQuantity: number;
    totalPaid: number;
    outstandingBalance: number;
    lastPurchaseDate: string;
    totalReturns: number;
    poList: PurchaseOrder[];
    billList: PurchaseBill[];
    paymentList: PurchasePayment[];
    returnList: PurchaseReturn[];
  };
}

const SupplierPurchaseContext = createContext<SupplierPurchaseContextType | undefined>(undefined);

export const SupplierPurchaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { message } = AntdApp.useApp();
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => {
    return safeStorage.getItem('erp_suppliers', SEED_SUPPLIERS);
  });

  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(() => {
    return safeStorage.getItem('erp_purchase_orders', SEED_PURCHASE_ORDERS);
  });

  const [grns, setGrns] = useState<GoodsReceivedNote[]>(() => {
    return safeStorage.getItem('erp_grns', SEED_GRNS);
  });

  const [purchaseBills, setPurchaseBills] = useState<PurchaseBill[]>(() => {
    return safeStorage.getItem('erp_purchase_bills', SEED_BILLS);
  });

  const [payments, setPayments] = useState<PurchasePayment[]>(() => {
    return safeStorage.getItem('erp_purchase_payments', SEED_PAYMENTS);
  });

  const [returns, setReturns] = useState<PurchaseReturn[]>(() => {
    return safeStorage.getItem('erp_purchase_returns', SEED_RETURNS);
  });

  const [requisitions, setRequisitions] = useState<PurchaseRequisition[]>(() => {
    return safeStorage.getItem('erp_purchase_requisitions', SEED_REQUISITIONS);
  });

  const [quotations, setQuotations] = useState<SupplierQuotation[]>(() => {
    return safeStorage.getItem('erp_supplier_quotations', SEED_QUOTATIONS);
  });

  useEffect(() => {
    safeStorage.setItem('erp_suppliers', suppliers);
  }, [suppliers]);

  useEffect(() => {
    safeStorage.setItem('erp_purchase_orders', purchaseOrders);
  }, [purchaseOrders]);

  useEffect(() => {
    safeStorage.setItem('erp_grns', grns);
  }, [grns]);

  useEffect(() => {
    safeStorage.setItem('erp_purchase_bills', purchaseBills);
  }, [purchaseBills]);

  useEffect(() => {
    safeStorage.setItem('erp_purchase_payments', payments);
  }, [payments]);

  useEffect(() => {
    safeStorage.setItem('erp_purchase_returns', returns);
  }, [returns]);

  // Actions
  const addSupplier = (supplierData: Omit<Supplier, 'id' | 'createdAt' | 'contacts' | 'documents'>): Supplier => {
    const newId = `SUP-${String(suppliers.length + 1).padStart(3, '0')}`;
    const newSupplier: Supplier = {
      ...supplierData,
      id: newId,
      createdAt: new Date().toISOString().split('T')[0],
      contacts: [],
      documents: [],
    };
    setSuppliers([newSupplier, ...suppliers]);
    message.success(`Supplier ${newSupplier.name} registered successfully with ID ${newId}`);
    return newSupplier;
  };

  const updateSupplier = (id: string, updates: Partial<Supplier>) => {
    setSuppliers((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
    message.success('Supplier details updated successfully');
  };

  const deleteSupplier = (id: string): boolean => {
    // Check if supplier has active transactions
    const hasOrders = purchaseOrders.some((po) => po.supplierId === id);
    if (hasOrders) {
      message.error('Cannot delete supplier with active purchase orders. Mark as Inactive instead.');
      return false;
    }
    setSuppliers((prev) => prev.filter((s) => s.id !== id));
    message.success('Supplier deleted successfully');
    return true;
  };

  const addPurchaseOrder = (poData: Omit<PurchaseOrder, 'id'>): PurchaseOrder => {
    const newPo: PurchaseOrder = {
      ...poData,
      id: `po-${Date.now()}`,
    };
    setPurchaseOrders([newPo, ...purchaseOrders]);
    message.success(`Purchase Order ${newPo.poNumber} created successfully!`);
    return newPo;
  };

  const updatePurchaseOrderStatus = (id: string, status: PurchaseOrder['approvalStatus']) => {
    setPurchaseOrders((prev) => prev.map((po) => (po.id === id ? { ...po, approvalStatus: status } : po)));
    message.success(`Purchase Order status updated to ${status}`);
  };

  const addGrn = (grnData: Omit<GoodsReceivedNote, 'id'>): GoodsReceivedNote => {
    const newGrn: GoodsReceivedNote = {
      ...grnData,
      id: `grn-${Date.now()}`,
    };
    setGrns([newGrn, ...grns]);

    // Automatically update Purchase Order status
    setPurchaseOrders((prev) =>
      prev.map((po) => {
        if (po.poNumber === newGrn.poNumber) {
          return {
            ...po,
            approvalStatus: 'Fully Received',
            grnStatus: 'Completely Received',
          };
        }
        return po;
      })
    );

    message.success(`Goods Received Note ${newGrn.grnNumber} generated! Inventory stock updated.`);
    return newGrn;
  };

  const addPurchaseBill = (billData: Omit<PurchaseBill, 'id'>): PurchaseBill => {
    const newBill: PurchaseBill = {
      ...billData,
      id: `bill-${Date.now()}`,
    };
    setPurchaseBills([newBill, ...purchaseBills]);

    // Update PO billing status
    setPurchaseOrders((prev) =>
      prev.map((po) => (po.poNumber === newBill.poNumber ? { ...po, billingStatus: 'Fully Billed' } : po))
    );

    message.success(`Purchase Bill ${newBill.billNumber} booked successfully!`);
    return newBill;
  };

  const addPayment = (paymentData: Omit<PurchasePayment, 'id'>): PurchasePayment => {
    const newPayment: PurchasePayment = {
      ...paymentData,
      id: `pay-${Date.now()}`,
    };
    setPayments([newPayment, ...payments]);

    // Update Linked Purchase Bill balance
    setPurchaseBills((prev) =>
      prev.map((bill) => {
        if (bill.billNumber === newPayment.billNumber) {
          const newPaid = bill.paidAmount + newPayment.amount;
          const newBalance = Math.max(0, bill.totalAmount - newPaid);
          return {
            ...bill,
            paidAmount: newPaid,
            balanceAmount: newBalance,
            paymentStatus: newBalance === 0 ? 'Paid' : 'Partially Paid',
          };
        }
        return bill;
      })
    );

    message.success(`Payment voucher ${newPayment.paymentNumber} processed successfully!`);
    return newPayment;
  };

  const addReturn = (returnData: Omit<PurchaseReturn, 'id'>): PurchaseReturn => {
    const newReturn: PurchaseReturn = {
      ...returnData,
      id: `ret-${Date.now()}`,
    };
    setReturns([newReturn, ...returns]);
    message.success(`Purchase Return ${newReturn.returnNumber} filed & debit note issued!`);
    return newReturn;
  };

  const addRequisition = (reqData: Omit<PurchaseRequisition, 'id'>): PurchaseRequisition => {
    const newReq: PurchaseRequisition = {
      ...reqData,
      id: `req-${Date.now()}`,
    };
    setRequisitions([newReq, ...requisitions]);
    message.success(`Purchase Requisition ${newReq.prNumber} created!`);
    return newReq;
  };

  const addQuotation = (quoData: Omit<SupplierQuotation, 'id'>): SupplierQuotation => {
    const newQuo: SupplierQuotation = {
      ...quoData,
      id: `quo-${Date.now()}`,
    };
    setQuotations([newQuo, ...quotations]);
    message.success(`Supplier Quotation ${newQuo.quotationNumber} recorded!`);
    return newQuo;
  };

  // Dynamic automatic calculation of supplier metrics across all transactions
  const getSupplierMetrics = (supplierId: string) => {
    const poList = purchaseOrders.filter((po) => po.supplierId === supplierId);
    const billList = purchaseBills.filter((b) => b.supplierId === supplierId);
    const paymentList = payments.filter((p) => p.supplierId === supplierId);
    const returnList = returns.filter((r) => r.supplierId === supplierId);

    const totalPurchases = billList.reduce((acc, b) => acc + b.totalAmount, 0) || poList.reduce((acc, po) => acc + po.totalAmount, 0);
    const totalOrders = poList.length;
    const totalQuantity = poList.reduce((acc, po) => acc + po.items.reduce((s, it) => s + it.orderedQty, 0), 0);
    const totalPaid = paymentList.reduce((acc, p) => acc + p.amount, 0);
    const outstandingBalance = Math.max(0, totalPurchases - totalPaid);
    const totalReturnAmt = returnList.reduce((acc, r) => acc + r.returnAmount, 0);

    const dates = poList.map((po) => po.poDate).sort().reverse();
    const lastPurchaseDate = dates[0] || 'No Purchases';

    return {
      totalPurchases,
      totalOrders,
      totalQuantity,
      totalPaid,
      outstandingBalance,
      lastPurchaseDate,
      totalReturns: totalReturnAmt,
      poList,
      billList,
      paymentList,
      returnList,
    };
  };

  return (
    <SupplierPurchaseContext.Provider
      value={{
        suppliers,
        purchaseOrders,
        grns,
        purchaseBills,
        payments,
        returns,
        requisitions,
        quotations,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        addPurchaseOrder,
        updatePurchaseOrderStatus,
        addGrn,
        addPurchaseBill,
        addPayment,
        addReturn,
        addRequisition,
        addQuotation,
        getSupplierMetrics,
      }}
    >
      {children}
    </SupplierPurchaseContext.Provider>
  );
};

export const useSupplierPurchase = () => {
  const context = useContext(SupplierPurchaseContext);
  if (!context) {
    throw new Error('useSupplierPurchase must be used within a SupplierPurchaseProvider');
  }
  return context;
};
