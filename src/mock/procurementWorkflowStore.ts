import { useState, useEffect } from 'react';

// ============================================================================
// 1. DATA MODELS FOR COMPLETE END-TO-END PROCUREMENT WORKFLOW
// ============================================================================

export interface PurchaseItemLine {
  id: string;
  productId: string;
  productName: string;
  brand: string;
  sku: string;
  category: string;
  orderedQty: number;
  receivedQty?: number;
  acceptedQty?: number;
  rejectedQty?: number;
  unitPrice: number;
  discountPercent: number;
  taxPercent: number; // e.g. 18%
  subtotal: number;
  taxAmount: number;
  total: number;
  unit: string;
  specification?: string;
}

export interface ApprovalHistoryEntry {
  id: string;
  approverName: string;
  role: string;
  action: 'Submitted' | 'Approved' | 'Rejected' | 'Sent for RFQ' | 'PO Awarded';
  timestamp: string;
  comments: string;
}

export interface PurchaseRequisition {
  id: string;
  prNumber: string;
  prDate: string;
  requestedBy: string;
  department: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  items: PurchaseItemLine[];
  estimatedTotal: number;
  purpose: string;
  requiredDate?: string;
  status: 'Pending Approval' | 'Approved' | 'Ready for RFQ' | 'RFQ Generated' | 'Converted to PO' | 'Rejected';
  approvedBy?: string;
  approvalDate?: string;
  rejectionReason?: string;
  approvalHistory: ApprovalHistoryEntry[];
  rfqNumber?: string;
  poNumber?: string;
}

export interface RfqSupplierQuote {
  id: string;
  supplierId: string;
  supplierName: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  quotationNumber: string;
  quotationDate: string;
  validUntil: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  taxPercent: number;
  taxAmount: number;
  totalAmount: number;
  deliveryDays: number;
  deliveryDate: string;
  paymentTerms: string;
  warranty: string;
  specificationsMatched: boolean;
  score: number; // 0 - 100 benchmark score
  rank?: 'L1' | 'L2' | 'L3' | 'L4' | 'L5';
  status: 'Draft' | 'Submitted' | 'Under Evaluation' | 'Selected / Approved' | 'Rejected' | 'Declined' | 'Disqualified';
  evaluationComments?: string;
  attachmentName?: string;
}

export interface RfqSupplierInvite {
  supplierId: string;
  supplierName: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  status: 'Pending' | 'Submitted' | 'Declined' | 'Disqualified';
  sentDate?: string;
  responseDate?: string;
  remarks?: string;
}

export interface RequestForQuotation {
  id: string;
  rfqNumber: string;
  rfqDate: string;
  dueDate: string;
  prNumber: string;
  prId: string;
  department: string;
  title: string;
  scopeOfWork: string;
  requiredDeliveryDate: string;
  items: PurchaseItemLine[];
  supplierIds: string[];
  supplierNames: string[];
  supplierInvites?: RfqSupplierInvite[];
  quotes: RfqSupplierQuote[];
  status: 'Draft' | 'Sent' | 'Responses Received' | 'Under Evaluation' | 'Ready for Award' | 'Awarded' | 'Closed / Cancelled';
  deliveryWarehouse?: string;
  deliveryTerms?: string;
  paymentTerms?: string;
  gstRequirement?: string;
  warrantyRequirement?: string;
  internalNotes?: string;
  attachments?: string[];
  awardedSupplierId?: string;
  awardedSupplierName?: string;
  awardedPoNumber?: string;
  notes?: string;
}

export interface PurchaseOrderRecord {
  id: string;
  poNumber: string;
  poDate: string;
  quotationRef?: string;
  rfqRef?: string;
  prRef?: string;
  supplierId: string;
  supplierName: string;
  supplierGstin: string;
  department: string;
  buyerName: string;
  items: PurchaseItemLine[];
  subtotal: number;
  totalDiscount: number;
  cgst: number;
  sgst: number;
  igst: number;
  grossTotal: number;
  paymentTerms: string;
  expectedDeliveryDate: string;
  deliveryWarehouse: string;
  approvalStatus: 'Draft' | 'Submitted' | 'Approved' | 'Rejected' | 'Cancelled';
  grnStatus: 'Pending GRN' | 'Partially Received' | 'Completely Received';
  billingStatus: 'Unbilled' | 'Partially Billed' | 'Fully Billed';
  approvedBy?: string;
  notes?: string;
}

// ============================================================================
// 2. SEED INITIAL DATA FOR COMPLETE WORKFLOW TESTING
// ============================================================================

export const SEED_PURCHASE_REQUISITIONS: PurchaseRequisition[] = [
  {
    id: 'pr-001',
    prNumber: 'PR-2026-001',
    prDate: '2026-11-20',
    requestedBy: 'Karthik Raja (Senior Production Engineer)',
    department: 'Manufacturing & Production',
    priority: 'Critical',
    purpose: 'Urgent replacement of high-torque motors for Assembly Line #2 to avoid breakdown.',
    requiredDate: '2026-11-30',
    estimatedTotal: 520000,
    status: 'Pending Approval',
    approvalHistory: [
      {
        id: 'h-1',
        approverName: 'Karthik Raja',
        role: 'Requester',
        action: 'Submitted',
        timestamp: '2026-11-20 09:30 AM',
        comments: 'Raised emergency requisition as per preventive maintenance schedule.',
      },
    ],
    items: [
      {
        id: 'item-101',
        productId: 'prod-001',
        productName: 'High-Torque AC Induction Motor 15kW IE3',
        brand: 'Siemens Precision',
        sku: 'MTR-AC-15KW-IE3',
        category: 'Heavy Industrial Motors',
        orderedQty: 10,
        unitPrice: 52000,
        discountPercent: 0,
        taxPercent: 18,
        subtotal: 520000,
        taxAmount: 93600,
        total: 613600,
        unit: 'Units',
        specification: '415V, 3-Phase, 1480 RPM, IP55 Enclosure, Foot Mounted B3',
      },
    ],
  },
  {
    id: 'pr-002',
    prNumber: 'PR-2026-002',
    prDate: '2026-11-21',
    requestedBy: 'Vignesh Raman (Maintenance Head)',
    department: 'Operations & Maintenance',
    priority: 'High',
    purpose: 'Plant overhaul consumables: Double-acting hydraulic cylinders for press machine #4.',
    requiredDate: '2026-12-05',
    estimatedTotal: 275000,
    status: 'Approved',
    approvedBy: 'Murugan Pillai (VP Operations)',
    approvalDate: '2026-11-22',
    approvalHistory: [
      {
        id: 'h-2a',
        approverName: 'Vignesh Raman',
        role: 'Requester',
        action: 'Submitted',
        timestamp: '2026-11-21 11:15 AM',
        comments: 'Quarterly hydraulic system overhaul parts requisition.',
      },
      {
        id: 'h-2b',
        approverName: 'Murugan Pillai',
        role: 'VP Operations',
        action: 'Approved',
        timestamp: '2026-11-22 02:40 PM',
        comments: 'Approved within budget. Proceed to RFQ floatation immediately.',
      },
    ],
    items: [
      {
        id: 'item-102',
        productId: 'prod-002',
        productName: 'Double-Acting Hydraulic Cylinder 100mm Bore',
        brand: 'Rexroth Hydraulics',
        sku: 'HYD-CYL-100-500',
        category: 'Hydraulics & Actuators',
        orderedQty: 15,
        unitPrice: 18333.33,
        discountPercent: 0,
        taxPercent: 18,
        subtotal: 275000,
        taxAmount: 49500,
        total: 324500,
        unit: 'Pcs',
        specification: '100mm bore, 500mm stroke, 210 bar max working pressure',
      },
    ],
  },
  {
    id: 'pr-003',
    prNumber: 'PR-2026-003',
    prDate: '2026-11-19',
    requestedBy: 'Senthil Nathan (Facility Admin)',
    department: 'Administration & Facility',
    priority: 'Medium',
    purpose: 'Standard LED industrial bay floodlights for warehouse yard lighting.',
    requiredDate: '2026-12-10',
    estimatedTotal: 96000,
    status: 'Rejected',
    approvedBy: 'Kavitha Balakrishnan (Finance Director)',
    approvalDate: '2026-11-20',
    rejectionReason: 'Exceeds Q4 facility discretionary spending cap. Re-submit under Q1 2027 Capex plan.',
    approvalHistory: [
      {
        id: 'h-3a',
        approverName: 'Senthil Nathan',
        role: 'Requester',
        action: 'Submitted',
        timestamp: '2026-11-19 10:00 AM',
        comments: 'Yard lighting upgrade proposal.',
      },
      {
        id: 'h-3b',
        approverName: 'Kavitha Balakrishnan',
        role: 'Finance Director',
        action: 'Rejected',
        timestamp: '2026-11-20 04:15 PM',
        comments: 'Exceeds Q4 facility discretionary spending cap. Re-submit under Q1 2027 Capex plan.',
      },
    ],
    items: [
      {
        id: 'item-103',
        productId: 'prod-003',
        productName: '150W IP66 High-Bay LED Floodlight',
        brand: 'Havells Professional',
        sku: 'LGT-BAY-150W',
        category: 'Electrical & Lighting',
        orderedQty: 32,
        unitPrice: 3000,
        discountPercent: 0,
        taxPercent: 18,
        subtotal: 96000,
        taxAmount: 17280,
        total: 113280,
        unit: 'Pcs',
        specification: '150W, 19500 Lumens, 6500K Cool Daylight, 50000 hrs rated life',
      },
    ],
  },
];

export const SEED_RFQS: RequestForQuotation[] = [
  {
    id: 'rfq-001',
    rfqNumber: 'RFQ-2026-101',
    rfqDate: '2026-11-22',
    dueDate: '2026-11-28',
    prNumber: 'PR-2026-002',
    prId: 'pr-002',
    department: 'Operations & Maintenance',
    title: 'Double-Acting Hydraulic Cylinders, 100mm Bore',
    scopeOfWork: 'Supply, factory test certificate, and delivery to Sri Thillai Traders Central Stores.',
    requiredDeliveryDate: '2026-12-05',
    deliveryWarehouse: 'Sri Thillai Central Hub, Ambattur Industrial Estate, Chennai',
    deliveryTerms: 'DAP (Delivered at Place) with Unloading included',
    paymentTerms: '30 Days Net from date of material acceptance & GRN',
    gstRequirement: 'Mandatory GSTIN with valid HSN/SAC code mapping',
    warrantyRequirement: 'Minimum 24 Months OEM replacement warranty',
    internalNotes: 'Critical for Press Machine #4 maintenance overhaul schedule.',
    items: [
      {
        id: 'rfq-item-1',
        productId: 'prod-002',
        productName: 'Double-Acting Hydraulic Cylinder 100mm Bore',
        brand: 'Rexroth Hydraulics',
        sku: 'HYD-CYL-100-500',
        category: 'Hydraulics & Actuators',
        orderedQty: 15,
        unitPrice: 18333.33,
        discountPercent: 0,
        taxPercent: 18,
        subtotal: 275000,
        taxAmount: 49500,
        total: 324500,
        unit: 'Pcs',
        specification: '100mm bore, 500mm stroke, 210 bar max working pressure',
      },
    ],
    supplierIds: ['SUP-001', 'SUP-002', 'SUP-003'],
    supplierNames: [
      'Bharat Heavy Electricals Consortium',
      'L&T Precision Hydraulics Ltd',
      'Apex Fluid Controls India',
    ],
    supplierInvites: [
      {
        supplierId: 'SUP-002',
        supplierName: 'L&T Precision Hydraulics Ltd',
        contactPerson: 'Suresh Kumar',
        phone: '+91 98401 22334',
        email: 'sales@ltprecision.com',
        status: 'Submitted',
        sentDate: '2026-11-22',
        responseDate: '2026-11-23',
        remarks: 'Quote QTN-LT-2026-881 received and benchmarked as L1.',
      },
      {
        supplierId: 'SUP-003',
        supplierName: 'Apex Fluid Controls India',
        contactPerson: 'Manoj Verma',
        phone: '+91 94441 55667',
        email: 'quotes@apexfluid.com',
        status: 'Submitted',
        sentDate: '2026-11-22',
        responseDate: '2026-11-23',
        remarks: 'Quote QTN-APX-2026-402 received, ranked L2.',
      },
      {
        supplierId: 'SUP-001',
        supplierName: 'Bharat Heavy Electricals Consortium',
        contactPerson: 'Ramanathan Iyer',
        phone: '+91 97890 12345',
        email: 'tenders@bhec.co.in',
        status: 'Submitted',
        sentDate: '2026-11-22',
        responseDate: '2026-11-24',
        remarks: 'Quote QTN-BHE-2026-119 received, ranked L3.',
      },
    ],
    status: 'Responses Received',
    quotes: [
      {
        id: 'quote-001',
        supplierId: 'SUP-002',
        supplierName: 'L&T Precision Hydraulics Ltd',
        contactPerson: 'Suresh Kumar',
        phone: '+91 98401 22334',
        email: 'sales@ltprecision.com',
        quotationNumber: 'QTN-LT-2026-881',
        quotationDate: '2026-11-23',
        validUntil: '2026-12-30',
        unitPrice: 17200,
        quantity: 15,
        subtotal: 258000,
        taxPercent: 18,
        taxAmount: 46440,
        totalAmount: 304440,
        deliveryDays: 6,
        deliveryDate: '2026-11-29',
        paymentTerms: '30 Days Net',
        warranty: '24 Months Replacement',
        specificationsMatched: true,
        score: 96,
        rank: 'L1',
        status: 'Submitted',
        evaluationComments: 'Lowest quote, excellent OEM warranty and shortest delivery timeframe.',
      },
      {
        id: 'quote-002',
        supplierId: 'SUP-003',
        supplierName: 'Apex Fluid Controls India',
        contactPerson: 'Manoj Verma',
        phone: '+91 94441 55667',
        email: 'quotes@apexfluid.com',
        quotationNumber: 'QTN-APX-2026-402',
        quotationDate: '2026-11-23',
        validUntil: '2026-12-25',
        unitPrice: 18100,
        quantity: 15,
        subtotal: 271500,
        taxPercent: 18,
        taxAmount: 48870,
        totalAmount: 320370,
        deliveryDays: 10,
        deliveryDate: '2026-12-03',
        paymentTerms: '15 Days Advance',
        warranty: '12 Months',
        specificationsMatched: true,
        score: 88,
        rank: 'L2',
        status: 'Submitted',
      },
      {
        id: 'quote-003',
        supplierId: 'SUP-001',
        supplierName: 'Bharat Heavy Electricals Consortium',
        contactPerson: 'Ramanathan Iyer',
        phone: '+91 97890 12345',
        email: 'tenders@bhec.co.in',
        quotationNumber: 'QTN-BHE-2026-119',
        quotationDate: '2026-11-24',
        validUntil: '2026-12-31',
        unitPrice: 19500,
        quantity: 15,
        subtotal: 292500,
        taxPercent: 18,
        taxAmount: 52650,
        totalAmount: 345150,
        deliveryDays: 14,
        deliveryDate: '2026-12-07',
        paymentTerms: '45 Days Net',
        warranty: '36 Months Comprehensive',
        specificationsMatched: true,
        score: 84,
        rank: 'L3',
        status: 'Submitted',
      },
    ],
  },
];

// Helper to calculate L1, L2, L3 ranks automatically
export function rankSupplierQuotes(quotes: RfqSupplierQuote[]): RfqSupplierQuote[] {
  const sorted = [...quotes].sort((a, b) => a.totalAmount - b.totalAmount);
  return sorted.map((q, index) => {
    let rank: 'L1' | 'L2' | 'L3' | 'L4' | 'L5' = 'L5';
    if (index === 0) rank = 'L1';
    else if (index === 1) rank = 'L2';
    else if (index === 2) rank = 'L3';
    else if (index === 3) rank = 'L4';
    return {
      ...q,
      rank,
    };
  });
}

// ============================================================================
// 3. COMPLETE REACT HOOK WITH PERSISTENCE & INTEGRATION
// ============================================================================

export function useProcurementWorkflow() {
  const [requisitions, setRequisitions] = useState<PurchaseRequisition[]>(() => {
    const raw = localStorage.getItem('erp_procurement_requisitions');
    return raw ? JSON.parse(raw) : SEED_PURCHASE_REQUISITIONS;
  });

  const [rfqs, setRfqs] = useState<RequestForQuotation[]>(() => {
    const raw = localStorage.getItem('erp_procurement_rfqs');
    return raw ? JSON.parse(raw) : SEED_RFQS;
  });

  // Safe saving
  useEffect(() => {
    try {
      localStorage.setItem('erp_procurement_requisitions', JSON.stringify(requisitions));
    } catch (e) {
      console.warn('Storage save error', e);
    }
  }, [requisitions]);

  useEffect(() => {
    try {
      localStorage.setItem('erp_procurement_rfqs', JSON.stringify(rfqs));
    } catch (e) {
      console.warn('Storage save error', e);
    }
  }, [rfqs]);

  // Actions: Approve PR
  const approveRequisition = (prId: string, approverName: string, comments: string = 'Approved for RFQ sourcing.') => {
    setRequisitions((prev) =>
      prev.map((pr) => {
        if (pr.id !== prId) return pr;
        const now = new Date();
        const timestamp = now.toLocaleDateString('en-GB') + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const newHistory: ApprovalHistoryEntry = {
          id: `appr-${Date.now()}`,
          approverName,
          role: 'Approver / Head of Procurement',
          action: 'Approved',
          timestamp,
          comments,
        };
        return {
          ...pr,
          status: 'Approved',
          approvedBy: approverName,
          approvalDate: now.toISOString().slice(0, 10),
          approvalHistory: [...(pr.approvalHistory || []), newHistory],
        };
      })
    );
  };

  // Actions: Reject PR
  const rejectRequisition = (prId: string, approverName: string, reason: string) => {
    setRequisitions((prev) =>
      prev.map((pr) => {
        if (pr.id !== prId) return pr;
        const now = new Date();
        const timestamp = now.toLocaleDateString('en-GB') + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const newHistory: ApprovalHistoryEntry = {
          id: `appr-${Date.now()}`,
          approverName,
          role: 'Approver / Head of Procurement',
          action: 'Rejected',
          timestamp,
          comments: reason,
        };
        return {
          ...pr,
          status: 'Rejected',
          approvedBy: approverName,
          approvalDate: now.toISOString().slice(0, 10),
          rejectionReason: reason,
          approvalHistory: [...(pr.approvalHistory || []), newHistory],
        };
      })
    );
  };

  // Actions: Create RFQ from Approved PR
  const createRfqFromPr = (
    pr: PurchaseRequisition,
    supplierIds: string[],
    supplierNames: string[],
    dueDate: string,
    notes?: string
  ): RequestForQuotation => {
    const rfqNumber = `RFQ-2026-${Math.floor(100 + Math.random() * 900)}`;
    const newRfq: RequestForQuotation = {
      id: `rfq-${Date.now()}`,
      rfqNumber,
      rfqDate: new Date().toISOString().slice(0, 10),
      dueDate,
      prNumber: pr.prNumber,
      prId: pr.id,
      department: pr.department,
      title: `RFQ for ${pr.items[0]?.productName || 'Procurement Package'}`,
      scopeOfWork: pr.purpose || 'Technical specifications as detailed in requisition.',
      requiredDeliveryDate: pr.requiredDate || new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
      items: pr.items,
      supplierIds,
      supplierNames,
      quotes: [],
      status: 'Sent',
      notes,
    };

    // Update PR status to RFQ Generated and link RFQ number (unless draft)
    if (newRfq.status !== 'Draft') {
      setRequisitions((prev) =>
        prev.map((p) => {
          if (p.id !== pr.id) return p;
          const now = new Date();
          const timestamp = now.toLocaleDateString('en-GB') + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const newHistory: ApprovalHistoryEntry = {
            id: `appr-${Date.now()}`,
            approverName: 'Procurement Specialist',
            role: 'Sourcing Team',
            action: 'Sent for RFQ',
            timestamp,
            comments: `RFQ ${rfqNumber} generated and dispatched to ${supplierNames.length} selected vendors.`,
          };
          return {
            ...p,
            status: 'RFQ Generated',
            rfqNumber,
            approvalHistory: [...(p.approvalHistory || []), newHistory],
          };
        })
      );
    }

    setRfqs((prev) => [newRfq, ...prev]);
    return newRfq;
  };

  // Actions: Send Draft RFQ to Vendors
  const sendRfqToVendors = (rfqId: string) => {
    setRfqs((prev) =>
      prev.map((r) => {
        if (r.id !== rfqId) return r;
        return {
          ...r,
          status: 'Sent',
        };
      })
    );
  };

  // Actions: Update RFQ Status (e.g. Under Evaluation, Ready for Award, Closed / Cancelled)
  const updateRfqStatus = (rfqId: string, status: RequestForQuotation['status'], notes?: string) => {
    setRfqs((prev) =>
      prev.map((r) => {
        if (r.id !== rfqId) return r;
        return {
          ...r,
          status,
          internalNotes: notes ? `${r.internalNotes ? r.internalNotes + '\n' : ''}${notes}` : r.internalNotes,
        };
      })
    );
  };

  // Actions: Add/Submit Quote to RFQ
  const addQuoteToRfq = (rfqId: string, quote: Omit<RfqSupplierQuote, 'id' | 'rank' | 'status'>) => {
    setRfqs((prev) =>
      prev.map((rfq) => {
        if (rfq.id !== rfqId) return rfq;
        const newQuote: RfqSupplierQuote = {
          ...quote,
          id: `quote-${Date.now()}`,
          status: 'Submitted',
        };
        const updatedQuotes = rankSupplierQuotes([...(rfq.quotes || []), newQuote]);
        return {
          ...rfq,
          quotes: updatedQuotes,
          status: 'Responses Received',
        };
      })
    );
  };

  // Actions: Award PO to selected Supplier Quote
  const awardQuoteAndGeneratePo = (
    rfqId: string,
    selectedQuoteId: string,
    buyerName: string = 'Sri Thillai Purchasing Authority'
  ): { poNumber: string; order: PurchaseOrderRecord } | null => {
    const targetRfq = rfqs.find((r) => r.id === rfqId);
    if (!targetRfq) return null;
    const selectedQuote = targetRfq.quotes.find((q) => q.id === selectedQuoteId);
    if (!selectedQuote) return null;

    const poNumber = `PO-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    // Build PO items from quote & RFQ
    const poItems: PurchaseItemLine[] = targetRfq.items.map((item) => ({
      ...item,
      unitPrice: selectedQuote.unitPrice,
      taxPercent: selectedQuote.taxPercent,
      subtotal: selectedQuote.subtotal,
      taxAmount: selectedQuote.taxAmount,
      total: selectedQuote.totalAmount,
    }));

    const cgst = selectedQuote.taxAmount / 2;
    const sgst = selectedQuote.taxAmount / 2;

    const newPo: PurchaseOrderRecord = {
      id: `po-${Date.now()}`,
      poNumber,
      poDate: new Date().toISOString().slice(0, 10),
      quotationRef: selectedQuote.quotationNumber,
      rfqRef: targetRfq.rfqNumber,
      prRef: targetRfq.prNumber,
      supplierId: selectedQuote.supplierId,
      supplierName: selectedQuote.supplierName,
      supplierGstin: '33AAACT1029P1Z4',
      department: targetRfq.department,
      buyerName,
      items: poItems,
      subtotal: selectedQuote.subtotal,
      totalDiscount: 0,
      cgst,
      sgst,
      igst: 0,
      grossTotal: selectedQuote.totalAmount,
      paymentTerms: selectedQuote.paymentTerms,
      expectedDeliveryDate: selectedQuote.deliveryDate,
      deliveryWarehouse: 'Sri Thillai Central Hub, Chennai',
      approvalStatus: 'Approved',
      grnStatus: 'Pending GRN',
      billingStatus: 'Unbilled',
      approvedBy: buyerName,
      notes: `Generated automatically through RFQ ${targetRfq.rfqNumber} and ${selectedQuote.rank || 'L1'} Quotation ${selectedQuote.quotationNumber}.`,
    };

    // Save PO into global localStorage erp_purchase_orders so Goods Received and Bills pick it up
    try {
      const existingOrdersRaw = localStorage.getItem('erp_purchase_orders');
      const existingOrders: PurchaseOrderRecord[] = existingOrdersRaw ? JSON.parse(existingOrdersRaw) : [];
      const updatedOrders = [newPo, ...existingOrders];
      localStorage.setItem('erp_purchase_orders', JSON.stringify(updatedOrders));
    } catch (e) {
      console.warn('Could not persist to erp_purchase_orders', e);
    }

    // Update RFQ status to Awarded
    setRfqs((prev) =>
      prev.map((r) => {
        if (r.id !== rfqId) return r;
        const updatedQuotes = r.quotes.map((q) => ({
          ...q,
          status: q.id === selectedQuoteId ? ('Selected / Approved' as const) : ('Rejected' as const),
        }));
        return {
          ...r,
          status: 'Awarded',
          awardedSupplierId: selectedQuote.supplierId,
          awardedSupplierName: selectedQuote.supplierName,
          awardedPoNumber: poNumber,
          quotes: updatedQuotes,
        };
      })
    );

    // Update PR status to Converted to PO
    setRequisitions((prev) =>
      prev.map((p) => {
        if (p.prNumber !== targetRfq.prNumber) return p;
        const now = new Date();
        const timestamp = now.toLocaleDateString('en-GB') + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const newHistory: ApprovalHistoryEntry = {
          id: `appr-${Date.now()}`,
          approverName: buyerName,
          role: 'Procurement Specialist',
          action: 'PO Awarded',
          timestamp,
          comments: `Purchase Order ${poNumber} awarded to ${selectedQuote.supplierName} (${selectedQuote.rank || 'L1'}) for ₹${selectedQuote.totalAmount.toLocaleString('en-IN')}.`,
        };
        return {
          ...p,
          status: 'Converted to PO',
          poNumber,
          approvalHistory: [...(p.approvalHistory || []), newHistory],
        };
      })
    );

    return { poNumber, order: newPo };
  };

  return {
    requisitions,
    setRequisitions,
    rfqs,
    setRfqs,
    approveRequisition,
    rejectRequisition,
    createRfqFromPr,
    sendRfqToVendors,
    updateRfqStatus,
    addQuoteToRfq,
    awardQuoteAndGeneratePo,
  };
}
