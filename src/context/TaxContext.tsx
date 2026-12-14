import React, { createContext, useContext, useState, useEffect } from 'react';
import { safeStorage } from '../utils/safeStorage';

export interface TaxSlab {
  id: string;
  code: string;
  taxName: string;
  category: 'GST' | 'EXEMPT' | 'NIL_RATED' | 'ZERO_RATED';
  rate: number;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
  cessRate: number;
  applicableGoodsServices: 'Products & Services' | 'Only Goods' | 'Only Services' | 'Contracts';
  effectiveFrom: string;
  effectiveTo?: string;
  status: 'Active' | 'Inactive';
  description?: string;
  companyId?: string;
  branchId?: string;
}

export interface HsnSacMapping {
  id: string;
  type: 'HSN' | 'SAC';
  code: string;
  description: string;
  taxSlabId: string;
  taxRate: number;
  classification: 'Standard' | 'Concessional' | 'Exempt' | 'Nil Rated' | 'Zero Rated';
  mappedProductsCount: number;
  status: 'Active' | 'Inactive';
}

export interface RcmConfig {
  id: string;
  categoryName: string;
  applicableSection: string; // e.g. "Section 9(3) - GTA / Legal / Security", "Section 9(4) - Unregistered Inward"
  applicableGoodsServices: string;
  supplierCategory: 'Unregistered Vendor' | 'Goods Transport Agency (GTA)' | 'Legal Services Advocate' | 'Director Remuneration' | 'Security Services';
  recipientLiability: '100% Recipient Liability' | '50% Joint Reverse Charge';
  applicableTaxRate: number;
  effectiveDate: string;
  status: 'Active' | 'Inactive';
}

export interface TdsTcsConfig {
  id: string;
  type: 'TDS' | 'TCS';
  section: string; // e.g. "194C", "194J", "194Q", "206C(1H)"
  sectionDescription: string;
  applicableRate: number; // e.g. 1%, 2%, 10%, 0.1%
  thresholdLimit: number; // e.g. ₹30,000 single or ₹1,00,000 aggregate, or ₹50,00,000
  applicableTransactionType: 'Purchase of Goods' | 'Contractor Payments' | 'Professional & Technical Fees' | 'Sale of Goods' | 'Scrap Sale' | 'E-Commerce Marketplace';
  effectiveFrom: string;
  status: 'Active' | 'Inactive';
}

export interface TaxAuditLog {
  id: string;
  timestamp: string;
  action: 'CREATE' | 'UPDATE' | 'DISABLE' | 'ENABLE';
  module: 'SLAB' | 'HSN_SAC' | 'RCM' | 'TDS_TCS';
  targetIdentifier: string;
  details: string;
  performedBy: string;
}

interface TaxContextType {
  taxSlabs: TaxSlab[];
  hsnSacMappings: HsnSacMapping[];
  rcmConfigs: RcmConfig[];
  tdsTcsConfigs: TdsTcsConfig[];
  auditLogs: TaxAuditLog[];

  // GST Applicability Toggles
  isEInvoiceApplicable: boolean;
  isEWayBillApplicable: boolean;
  setIsEInvoiceApplicable: (val: boolean) => void;
  setIsEWayBillApplicable: (val: boolean) => void;

  // CRUD for Tax Slabs
  addTaxSlab: (slab: Omit<TaxSlab, 'id'>) => void;
  updateTaxSlab: (id: string, updates: Partial<TaxSlab>) => void;
  toggleTaxSlabStatus: (id: string) => void;

  // CRUD for HSN / SAC
  addHsnSacMapping: (mapping: Omit<HsnSacMapping, 'id'>) => void;
  updateHsnSacMapping: (id: string, updates: Partial<HsnSacMapping>) => void;
  toggleHsnSacStatus: (id: string) => void;

  // CRUD for RCM
  addRcmConfig: (config: Omit<RcmConfig, 'id'>) => void;
  updateRcmConfig: (id: string, updates: Partial<RcmConfig>) => void;
  toggleRcmStatus: (id: string) => void;

  // CRUD for TDS / TCS
  addTdsTcsConfig: (config: Omit<TdsTcsConfig, 'id'>) => void;
  updateTdsTcsConfig: (id: string, updates: Partial<TdsTcsConfig>) => void;
  toggleTdsTcsStatus: (id: string) => void;

  // Calculator Helper
  calculateTax: (params: {
    amount: number;
    taxRate: number;
    supplierState: string;
    buyerState: string;
    isRcmApplicable?: boolean;
    isExemptOrNil?: boolean;
  }) => {
    isInterstate: boolean;
    taxableAmount: number;
    cgst: number;
    sgst: number;
    igst: number;
    totalTax: number;
    netAmount: number;
    rcmPayableByRecipient: boolean;
  };
}

const TaxContext = createContext<TaxContextType | undefined>(undefined);

// Initial Standard Statutory GST Slabs
const INITIAL_TAX_SLABS: TaxSlab[] = [
  {
    id: 'ts-18',
    code: 'GST-18',
    taxName: 'Standard GST 18% (Industrial Machinery, Motors & Technical Services)',
    category: 'GST',
    rate: 18,
    cgstRate: 9,
    sgstRate: 9,
    igstRate: 18,
    cessRate: 0,
    applicableGoodsServices: 'Products & Services',
    effectiveFrom: '2017-07-01',
    status: 'Active',
    description: 'General industrial tariff rate applicable on electric motors, automation control panels, instrumentation, and professional tech support.',
  },
  {
    id: 'ts-12',
    code: 'GST-12',
    taxName: 'Standard Lower GST 12% (Pumps, Hydraulic Valves & Processing Units)',
    category: 'GST',
    rate: 12,
    cgstRate: 6,
    sgstRate: 6,
    igstRate: 12,
    cessRate: 0,
    applicableGoodsServices: 'Only Goods',
    effectiveFrom: '2017-07-01',
    status: 'Active',
    description: 'Concessional engineering tariff on hydraulic power packs, agricultural motors, sub-assemblies and testing apparatus.',
  },
  {
    id: 'ts-05',
    code: 'GST-05',
    taxName: 'Concessional GST 5% (Raw Minerals, Coal, Castings & Freight GTA)',
    category: 'GST',
    rate: 5,
    cgstRate: 2.5,
    sgstRate: 2.5,
    igstRate: 5,
    cessRate: 0,
    applicableGoodsServices: 'Products & Services',
    effectiveFrom: '2017-07-01',
    status: 'Active',
    description: 'Essential raw casting inputs, basic unworked pig iron, and road freight cargo booked under Goods Transport Agency.',
  },
  {
    id: 'ts-28',
    code: 'GST-28',
    taxName: 'Higher Peak GST 28% (Luxury, Automotive Heavy Parts & Specialized AC Units)',
    category: 'GST',
    rate: 28,
    cgstRate: 14,
    sgstRate: 14,
    igstRate: 28,
    cessRate: 0,
    applicableGoodsServices: 'Only Goods',
    effectiveFrom: '2017-07-01',
    status: 'Active',
    description: 'Specialized HVAC chiller compressors, luxury automotive transmission assemblies, and peak rated commercial apparatus.',
  },
  {
    id: 'ts-nil',
    code: 'GST-NIL',
    taxName: 'Nil-Rated (0% Statutory Rate - Zero Duty Schedule)',
    category: 'NIL_RATED',
    rate: 0,
    cgstRate: 0,
    sgstRate: 0,
    igstRate: 0,
    cessRate: 0,
    applicableGoodsServices: 'Products & Services',
    effectiveFrom: '2017-07-01',
    status: 'Active',
    description: 'Statutorily notified zero-duty commodities under Schedule I of the GST Tariff Act.',
  },
  {
    id: 'ts-exempt',
    code: 'GST-EXEMPT',
    taxName: 'Exempt Supplies (Unprocessed Natural Farm Produce & Government Notified)',
    category: 'EXEMPT',
    rate: 0,
    cgstRate: 0,
    sgstRate: 0,
    igstRate: 0,
    cessRate: 0,
    applicableGoodsServices: 'Products & Services',
    effectiveFrom: '2017-07-01',
    status: 'Active',
    description: 'Supplies explicitly exempted from payment of central and state tax under Section 11 of CGST Act.',
  },
  {
    id: 'ts-zero',
    code: 'GST-ZERO-SEZ',
    taxName: 'Zero-Rated Supplies (SEZ Developer / Unit Sales & Direct Exports)',
    category: 'ZERO_RATED',
    rate: 0,
    cgstRate: 0,
    sgstRate: 0,
    igstRate: 0,
    cessRate: 0,
    applicableGoodsServices: 'Products & Services',
    effectiveFrom: '2017-07-01',
    status: 'Active',
    description: 'Export of goods or services, or supplies made to Special Economic Zone (SEZ) developer / unit under LUT without payment of IGST.',
  },
];

// Initial HSN / SAC Mappings
const INITIAL_HSN_SAC: HsnSacMapping[] = [
  {
    id: 'hsn-01',
    type: 'HSN',
    code: '8501',
    description: 'Electric Motors and Generators (Excluding Generating Sets)',
    taxSlabId: 'ts-18',
    taxRate: 18,
    classification: 'Standard',
    mappedProductsCount: 18,
    status: 'Active',
  },
  {
    id: 'hsn-02',
    type: 'HSN',
    code: '8414',
    description: 'Air or Vacuum Pumps, Air Compressors and Fans; Ventilating Hoods',
    taxSlabId: 'ts-18',
    taxRate: 18,
    classification: 'Standard',
    mappedProductsCount: 12,
    status: 'Active',
  },
  {
    id: 'hsn-03',
    type: 'HSN',
    code: '8481',
    description: 'Taps, Cocks, Valves and Similar Appliances for Pipes, Boiler Shells or Tanks',
    taxSlabId: 'ts-12',
    taxRate: 12,
    classification: 'Concessional',
    mappedProductsCount: 24,
    status: 'Active',
  },
  {
    id: 'hsn-04',
    type: 'HSN',
    code: '7307',
    description: 'Tube or Pipe Fittings (Couplings, Elbows, Sleeves), of Iron or Steel',
    taxSlabId: 'ts-18',
    taxRate: 18,
    classification: 'Standard',
    mappedProductsCount: 35,
    status: 'Active',
  },
  {
    id: 'sac-01',
    type: 'SAC',
    code: '9987',
    description: 'Maintenance, Repair and Installation (Except Construction) Services',
    taxSlabId: 'ts-18',
    taxRate: 18,
    classification: 'Standard',
    mappedProductsCount: 8,
    status: 'Active',
  },
  {
    id: 'sac-02',
    type: 'SAC',
    code: '9965',
    description: 'Goods Transport Agency (GTA) Road Freight Cargo Services',
    taxSlabId: 'ts-05',
    taxRate: 5,
    classification: 'Concessional',
    mappedProductsCount: 4,
    status: 'Active',
  },
  {
    id: 'sac-03',
    type: 'SAC',
    code: '9983',
    description: 'Other Professional, Technical and Industrial Automation Engineering Consultancy',
    taxSlabId: 'ts-18',
    taxRate: 18,
    classification: 'Standard',
    mappedProductsCount: 6,
    status: 'Active',
  },
];

// Initial RCM Configurations
const INITIAL_RCM_CONFIGS: RcmConfig[] = [
  {
    id: 'rcm-01',
    categoryName: 'Goods Transport Agency (GTA) Inward Freight',
    applicableSection: 'Section 9(3) Notification 13/2017-CT(R)',
    applicableGoodsServices: 'Road Transport Freight Inward Shipments',
    supplierCategory: 'Goods Transport Agency (GTA)',
    recipientLiability: '100% Recipient Liability',
    applicableTaxRate: 5,
    effectiveDate: '2017-07-01',
    status: 'Active',
  },
  {
    id: 'rcm-02',
    categoryName: 'Legal & Advocate Consultancy Services',
    applicableSection: 'Section 9(3) Notification 13/2017-CT(R)',
    applicableGoodsServices: 'Legal Representation and Contract Retainer Fees',
    supplierCategory: 'Legal Services Advocate',
    recipientLiability: '100% Recipient Liability',
    applicableTaxRate: 18,
    effectiveDate: '2017-07-01',
    status: 'Active',
  },
  {
    id: 'rcm-03',
    categoryName: 'Security & Labour Contractor Services',
    applicableSection: 'Section 9(3) Notification 29/2018-CT(R)',
    applicableGoodsServices: 'Security Personnel & Factory Guard Patrol Services',
    supplierCategory: 'Security Services',
    recipientLiability: '100% Recipient Liability',
    applicableTaxRate: 18,
    effectiveDate: '2019-01-01',
    status: 'Active',
  },
  {
    id: 'rcm-04',
    categoryName: 'Procurement from Unregistered Suppliers',
    applicableSection: 'Section 9(4) Real Estate & Notified Inward',
    applicableGoodsServices: 'Unregistered Vendor Local Sourcing',
    supplierCategory: 'Unregistered Vendor',
    recipientLiability: '100% Recipient Liability',
    applicableTaxRate: 18,
    effectiveDate: '2019-04-01',
    status: 'Inactive',
  },
];

// Initial TDS / TCS Configurations
const INITIAL_TDS_TCS_CONFIGS: TdsTcsConfig[] = [
  {
    id: 'tds-01',
    type: 'TDS',
    section: 'Section 194C',
    sectionDescription: 'Payments to Contractors & Sub-contractors (Manufacturing, Fabrication, Labour)',
    applicableRate: 2,
    thresholdLimit: 100000,
    applicableTransactionType: 'Contractor Payments',
    effectiveFrom: '2020-04-01',
    status: 'Active',
  },
  {
    id: 'tds-02',
    type: 'TDS',
    section: 'Section 194J',
    sectionDescription: 'Fees for Professional or Technical Services (Engineering, IT, Legal, Audit)',
    applicableRate: 10,
    thresholdLimit: 30000,
    applicableTransactionType: 'Professional & Technical Fees',
    effectiveFrom: '2020-04-01',
    status: 'Active',
  },
  {
    id: 'tds-03',
    type: 'TDS',
    section: 'Section 194Q',
    sectionDescription: 'TDS on Purchase of Goods exceeding ₹50 Lakhs in financial year',
    applicableRate: 0.1,
    thresholdLimit: 5000000,
    applicableTransactionType: 'Purchase of Goods',
    effectiveFrom: '2021-07-01',
    status: 'Active',
  },
  {
    id: 'tcs-01',
    type: 'TCS',
    section: 'Section 206C(1H)',
    sectionDescription: 'TCS on Receipt of Sale of Goods exceeding ₹50 Lakhs in aggregate',
    applicableRate: 0.1,
    thresholdLimit: 5000000,
    applicableTransactionType: 'Sale of Goods',
    effectiveFrom: '2020-10-01',
    status: 'Active',
  },
  {
    id: 'tcs-02',
    type: 'TCS',
    section: 'Section 206C(1)',
    sectionDescription: 'TCS on Sale of Industrial Metal Scrap, Slag & Cast Waste',
    applicableRate: 1,
    thresholdLimit: 0,
    applicableTransactionType: 'Scrap Sale',
    effectiveFrom: '2018-04-01',
    status: 'Active',
  },
];

export const TaxProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [taxSlabs, setTaxSlabs] = useState<TaxSlab[]>(() => {
    return safeStorage.getItem<TaxSlab[]>('erp_statutory_tax_slabs', INITIAL_TAX_SLABS);
  });

  const [hsnSacMappings, setHsnSacMappings] = useState<HsnSacMapping[]>(() => {
    return safeStorage.getItem<HsnSacMapping[]>('erp_hsn_sac_mappings', INITIAL_HSN_SAC);
  });

  const [rcmConfigs, setRcmConfigs] = useState<RcmConfig[]>(() => {
    return safeStorage.getItem<RcmConfig[]>('erp_rcm_configurations', INITIAL_RCM_CONFIGS);
  });

  const [tdsTcsConfigs, setTdsTcsConfigs] = useState<TdsTcsConfig[]>(() => {
    return safeStorage.getItem<TdsTcsConfig[]>('erp_tds_tcs_configurations', INITIAL_TDS_TCS_CONFIGS);
  });

  const [auditLogs, setAuditLogs] = useState<TaxAuditLog[]>(() => {
    return safeStorage.getItem<TaxAuditLog[]>('erp_tax_audit_logs', [
      {
        id: 'log-01',
        timestamp: '2026-11-20 10:30',
        action: 'UPDATE',
        module: 'SLAB',
        targetIdentifier: 'GST-18',
        details: 'Verified statutory compliance for industrial electric motor category under HSN 8501.',
        performedBy: 'Compliance Officer (Finance)',
      },
      {
        id: 'log-02',
        timestamp: '2026-11-15 14:15',
        action: 'CREATE',
        module: 'RCM',
        targetIdentifier: 'GTA Freight',
        details: 'Configured automated RCM 5% on inward logistics manifests under Section 9(3).',
        performedBy: 'Chief Financial Controller',
      },
    ]);
  });

  // Determine seeded default for E-Way Bill based on industry context (Wholesale, Manufacturing, IT -> true; Retail -> false)
  const getInitialEWayBillDefault = (): boolean => {
    try {
      const stored = localStorage.getItem('erp_gst_eway_applicable');
      if (stored !== null) return JSON.parse(stored);
      
      const compId = localStorage.getItem('universal_erp_company_id_v2');
      const companiesStr = localStorage.getItem('universal_erp_companies_v2');
      if (companiesStr) {
        const comps = JSON.parse(companiesStr);
        const comp = comps.find((c: any) => c.id === compId) || comps[0];
        const bType = (comp?.businessType || '').toLowerCase();
        if (bType.includes('retail') || bType.includes('counter')) return false;
        if (bType.includes('wholesale') || bType.includes('manufacturing') || bType.includes('trading') || bType.includes('services') || bType.includes('distribution')) return true;
      }
    } catch (e) {
      // ignore
    }
    return true; // Default true for commercial wholesale/manufacturing
  };

  const [isEInvoiceApplicable, setIsEInvoiceApplicableState] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem('erp_gst_einvoice_applicable');
      return stored !== null ? JSON.parse(stored) : false; // Default off
    } catch {
      return false;
    }
  });

  const [isEWayBillApplicable, setIsEWayBillApplicableState] = useState<boolean>(getInitialEWayBillDefault);

  const setIsEInvoiceApplicable = (val: boolean) => {
    setIsEInvoiceApplicableState(val);
    safeStorage.setItem('erp_gst_einvoice_applicable', val);
    window.dispatchEvent(new Event('erp_gst_config_updated'));
  };

  const setIsEWayBillApplicable = (val: boolean) => {
    setIsEWayBillApplicableState(val);
    safeStorage.setItem('erp_gst_eway_applicable', val);
    window.dispatchEvent(new Event('erp_gst_config_updated'));
  };

  // Keep persistent storage synced
  useEffect(() => {
    safeStorage.setItem('erp_statutory_tax_slabs', taxSlabs);
  }, [taxSlabs]);

  useEffect(() => {
    safeStorage.setItem('erp_hsn_sac_mappings', hsnSacMappings);
  }, [hsnSacMappings]);

  useEffect(() => {
    safeStorage.setItem('erp_rcm_configurations', rcmConfigs);
  }, [rcmConfigs]);

  useEffect(() => {
    safeStorage.setItem('erp_tds_tcs_configurations', tdsTcsConfigs);
  }, [tdsTcsConfigs]);

  useEffect(() => {
    safeStorage.setItem('erp_tax_audit_logs', auditLogs);
  }, [auditLogs]);

  // Audit Log Helper
  const logAudit = (action: TaxAuditLog['action'], module: TaxAuditLog['module'], targetIdentifier: string, details: string) => {
    const newLog: TaxAuditLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
      action,
      module,
      targetIdentifier,
      details,
      performedBy: 'System Administrator / Finance Head',
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  // Tax Slab Actions
  const addTaxSlab = (slab: Omit<TaxSlab, 'id'>) => {
    const newSlab: TaxSlab = {
      ...slab,
      id: `ts-${Date.now()}`,
    };
    setTaxSlabs((prev) => [newSlab, ...prev]);
    logAudit('CREATE', 'SLAB', slab.code, `Created new tax slab "${slab.taxName}" with rate ${slab.rate}%.`);
  };

  const updateTaxSlab = (id: string, updates: Partial<TaxSlab>) => {
    setTaxSlabs((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
    );
    const existing = taxSlabs.find((s) => s.id === id);
    logAudit('UPDATE', 'SLAB', existing?.code || id, `Updated tax slab properties for ${existing?.taxName || id}.`);
  };

  const toggleTaxSlabStatus = (id: string) => {
    setTaxSlabs((prev) =>
      prev.map((s) => {
        if (s.id === id) {
          const newStatus = s.status === 'Active' ? 'Inactive' : 'Active';
          logAudit(newStatus === 'Active' ? 'ENABLE' : 'DISABLE', 'SLAB', s.code, `Changed status to ${newStatus}.`);
          return { ...s, status: newStatus };
        }
        return s;
      })
    );
  };

  // HSN / SAC Actions
  const addHsnSacMapping = (mapping: Omit<HsnSacMapping, 'id'>) => {
    const newMapping: HsnSacMapping = {
      ...mapping,
      id: `hsn-${Date.now()}`,
    };
    setHsnSacMappings((prev) => [newMapping, ...prev]);
    logAudit('CREATE', 'HSN_SAC', `${mapping.type} ${mapping.code}`, `Mapped ${mapping.type} ${mapping.code} to ${mapping.taxRate}% GST.`);
  };

  const updateHsnSacMapping = (id: string, updates: Partial<HsnSacMapping>) => {
    setHsnSacMappings((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...updates } : m))
    );
    const existing = hsnSacMappings.find((m) => m.id === id);
    logAudit('UPDATE', 'HSN_SAC', existing?.code || id, `Updated HSN/SAC mapping details for code ${existing?.code}.`);
  };

  const toggleHsnSacStatus = (id: string) => {
    setHsnSacMappings((prev) =>
      prev.map((m) => {
        if (m.id === id) {
          const newStatus = m.status === 'Active' ? 'Inactive' : 'Active';
          logAudit(newStatus === 'Active' ? 'ENABLE' : 'DISABLE', 'HSN_SAC', m.code, `Changed status to ${newStatus}.`);
          return { ...m, status: newStatus };
        }
        return m;
      })
    );
  };

  // RCM Actions
  const addRcmConfig = (config: Omit<RcmConfig, 'id'>) => {
    const newConfig: RcmConfig = {
      ...config,
      id: `rcm-${Date.now()}`,
    };
    setRcmConfigs((prev) => [newConfig, ...prev]);
    logAudit('CREATE', 'RCM', config.categoryName, `Added RCM config for ${config.supplierCategory} at ${config.applicableTaxRate}%.`);
  };

  const updateRcmConfig = (id: string, updates: Partial<RcmConfig>) => {
    setRcmConfigs((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
    );
    const existing = rcmConfigs.find((c) => c.id === id);
    logAudit('UPDATE', 'RCM', existing?.categoryName || id, `Updated RCM configuration for ${existing?.categoryName}.`);
  };

  const toggleRcmStatus = (id: string) => {
    setRcmConfigs((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const newStatus = c.status === 'Active' ? 'Inactive' : 'Active';
          logAudit(newStatus === 'Active' ? 'ENABLE' : 'DISABLE', 'RCM', c.categoryName, `Changed status to ${newStatus}.`);
          return { ...c, status: newStatus };
        }
        return c;
      })
    );
  };

  // TDS / TCS Actions
  const addTdsTcsConfig = (config: Omit<TdsTcsConfig, 'id'>) => {
    const newConfig: TdsTcsConfig = {
      ...config,
      id: `tds-${Date.now()}`,
    };
    setTdsTcsConfigs((prev) => [newConfig, ...prev]);
    logAudit('CREATE', 'TDS_TCS', `${config.type} ${config.section}`, `Configured ${config.type} under ${config.section} at rate ${config.applicableRate}%.`);
  };

  const updateTdsTcsConfig = (id: string, updates: Partial<TdsTcsConfig>) => {
    setTdsTcsConfigs((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
    );
    const existing = tdsTcsConfigs.find((c) => c.id === id);
    logAudit('UPDATE', 'TDS_TCS', `${existing?.type} ${existing?.section}`, `Updated parameters for ${existing?.section}.`);
  };

  const toggleTdsTcsStatus = (id: string) => {
    setTdsTcsConfigs((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const newStatus = c.status === 'Active' ? 'Inactive' : 'Active';
          logAudit(newStatus === 'Active' ? 'ENABLE' : 'DISABLE', 'TDS_TCS', `${c.type} ${c.section}`, `Changed status to ${newStatus}.`);
          return { ...c, status: newStatus };
        }
        return c;
      })
    );
  };

  // Automated Tax Calculation Logic
  const calculateTax = ({
    amount,
    taxRate,
    supplierState,
    buyerState,
    isRcmApplicable = false,
    isExemptOrNil = false,
  }: {
    amount: number;
    taxRate: number;
    supplierState: string;
    buyerState: string;
    isRcmApplicable?: boolean;
    isExemptOrNil?: boolean;
  }) => {
    if (isExemptOrNil || taxRate <= 0) {
      return {
        isInterstate: false,
        taxableAmount: amount,
        cgst: 0,
        sgst: 0,
        igst: 0,
        totalTax: 0,
        netAmount: amount,
        rcmPayableByRecipient: false,
      };
    }

    const sStateClean = (supplierState || '').trim().toLowerCase();
    const bStateClean = (buyerState || '').trim().toLowerCase();
    const isInterstate = sStateClean !== '' && bStateClean !== '' && sStateClean !== bStateClean;

    const totalTaxVal = Math.round((amount * taxRate) / 100);

    let cgstVal = 0;
    let sgstVal = 0;
    let igstVal = 0;

    if (isInterstate) {
      igstVal = totalTaxVal;
    } else {
      cgstVal = Math.round(totalTaxVal / 2);
      sgstVal = totalTaxVal - cgstVal;
    }

    const netAmount = isRcmApplicable ? amount : amount + totalTaxVal;

    return {
      isInterstate,
      taxableAmount: amount,
      cgst: cgstVal,
      sgst: sgstVal,
      igst: igstVal,
      totalTax: totalTaxVal,
      netAmount,
      rcmPayableByRecipient: isRcmApplicable,
    };
  };

  return (
    <TaxContext.Provider
      value={{
        taxSlabs,
        hsnSacMappings,
        rcmConfigs,
        tdsTcsConfigs,
        auditLogs,
        addTaxSlab,
        updateTaxSlab,
        toggleTaxSlabStatus,
        addHsnSacMapping,
        updateHsnSacMapping,
        toggleHsnSacStatus,
        addRcmConfig,
        updateRcmConfig,
        toggleRcmStatus,
        addTdsTcsConfig,
        updateTdsTcsConfig,
        toggleTdsTcsStatus,
        isEInvoiceApplicable,
        isEWayBillApplicable,
        setIsEInvoiceApplicable,
        setIsEWayBillApplicable,
        calculateTax,
      }}
    >
      {children}
    </TaxContext.Provider>
  );
};

export const useTax = () => {
  const context = useContext(TaxContext);
  if (!context) {
    throw new Error('useTax must be used within a TaxProvider');
  }
  return context;
};
