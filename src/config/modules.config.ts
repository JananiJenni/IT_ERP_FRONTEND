/**
 * Central Feature Flag & Module Configuration for Universal ERP
 * Allows enabling/disabling optional modules based on business type:
 * Manufacturing, Retail, Wholesale, Trading, IT Services, Service-based Businesses.
 */

export type ErpPackage = 'SALES' | 'SERVICES' | 'BOTH' | 'COMPLETE';

export interface ModuleConfig {
  id: string;
  name: string;
  category: string;
  allowedPackages: ErpPackage[];
  path?: string;
}

export const ERP_PACKAGES_METADATA: Record<ErpPackage, { title: string; subtitle: string; name: string; badgeBg: string; badgeColor: string }> = {
  SALES: { title: 'Sales ERP', subtitle: 'Trading, wholesale, distribution and retail', name: 'Sales ERP', badgeBg: '#EEF2FF', badgeColor: '#4338CA' },
  SERVICES: { title: 'Services ERP', subtitle: 'Field operations, contracts and support', name: 'Services ERP', badgeBg: '#F0FDF4', badgeColor: '#15803D' },
  BOTH: { title: 'Unified ERP', subtitle: 'Combined sales and service management', name: 'Unified ERP', badgeBg: '#FAF5FF', badgeColor: '#7E22CE' },
  COMPLETE: { title: 'Universal ERP', subtitle: 'Full-suite enterprise capabilities', name: 'Universal ERP', badgeBg: '#EFF6FF', badgeColor: '#1D4ED8' },
};

export const ERP_MODULES: ModuleConfig[] = [
  { id: 'dashboard', name: 'Dashboard', category: 'Common', allowedPackages: ['SALES', 'SERVICES', 'BOTH', 'COMPLETE'], path: '/app/dashboard' },
  { id: 'sales', name: 'Sales Management', category: 'Sales', allowedPackages: ['SALES', 'BOTH', 'COMPLETE'], path: '/app/sales' },
  { id: 'purchases', name: 'Purchase Management', category: 'Sales', allowedPackages: ['SALES', 'BOTH', 'COMPLETE'], path: '/app/purchases' },
  { id: 'inventory', name: 'Inventory Management', category: 'Sales', allowedPackages: ['SALES', 'BOTH', 'COMPLETE'], path: '/app/inventory' },
  { id: 'crm', name: 'CRM & Customers', category: 'Common', allowedPackages: ['SALES', 'SERVICES', 'BOTH', 'COMPLETE'], path: '/app/crm' },
  { id: 'finance', name: 'Finance & Accounting', category: 'Common', allowedPackages: ['SALES', 'SERVICES', 'BOTH', 'COMPLETE'], path: '/app/finance' },
  { id: 'hr', name: 'HR & Management', category: 'Common', allowedPackages: ['SALES', 'SERVICES', 'BOTH', 'COMPLETE'], path: '/app/hr' },
  { id: 'settings', name: 'Settings', category: 'Common', allowedPackages: ['SALES', 'SERVICES', 'BOTH', 'COMPLETE'], path: '/app/settings' },
];

export interface BusinessModuleConfig {
  // Optional Modules (Configurable by business requirements)
  recruitment: boolean;         // HR: Recruitment & Onboarding
  performanceKpi: boolean;      // HR: Performance & KPI
  budgets: boolean;             // Finance: Budgets & Utilization
  multiCurrency: boolean;       // Finance: Multi-Currency & Forex
  customReportBuilder: boolean; // Reports: Custom Report Builder
  assetManagement: boolean;     // Asset Management Module
  supportHelpdesk: boolean;     // Support & Helpdesk Module
}

// Default settings can be overridden via localStorage
const STORAGE_KEY = 'erp_business_module_config';

export const DEFAULT_MODULE_CONFIG: BusinessModuleConfig = {
  recruitment: false,          // Optional (default OFF)
  performanceKpi: false,       // Optional (default OFF)
  budgets: false,              // Optional (default OFF)
  multiCurrency: false,        // Optional (default OFF)
  customReportBuilder: false,  // Optional (default OFF)
  assetManagement: true,       // Configurable
  supportHelpdesk: true,       // Configurable
};

export function getBusinessModuleConfig(): BusinessModuleConfig {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return { ...DEFAULT_MODULE_CONFIG, ...JSON.parse(saved) };
    }
  } catch (e) {
    console.error('Error loading module config', e);
  }
  return DEFAULT_MODULE_CONFIG;
}

export function saveBusinessModuleConfig(config: Partial<BusinessModuleConfig>): BusinessModuleConfig {
  const current = getBusinessModuleConfig();
  const updated = { ...current, ...config };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Error saving module config', e);
  }
  return updated;
}
