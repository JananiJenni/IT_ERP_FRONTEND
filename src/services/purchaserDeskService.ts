import { safeStorage } from '../utils/safeStorage';

// ============================================================================
// DATA MODELS & TYPES FOR PRODUCT-DEPARTMENT MAPPING & PURCHASER DESK
// ============================================================================

export interface DepartmentItem {
  id: string; // e.g., 'dept-prod'
  name: string; // e.g., 'Manufacturing & Production'
  code: string; // 'MFG'
  headId: string; // 'EMP-001'
  headName: string; // 'Janani'
  allocatedBudgetMinor: number; // Stored in integer minor units (paise: e.g. 10,00,000 INR = 100000000)
  usedBudgetMinor: number; // In minor units
  active: boolean;
}

export interface ProductDepartmentMapping {
  productId: string;
  departmentId: string;
  usualOrderQty: number;
  minQty: number;
  reorderLevel?: number;
  preferredSupplierId?: string;
  preferredSupplierName?: string;
  active: boolean;
  notes?: string;
  updatedAt: string;
  updatedBy: string;
}

export interface MappingAuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: 'CREATE' | 'UPDATE' | 'DEACTIVATE' | 'ACTIVATE' | 'BULK_IMPORT' | 'REMOVE';
  productId: string;
  productName?: string;
  departmentId: string;
  departmentName?: string;
  details: string;
}

export interface DeskAuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: 'CART_SAVE' | 'ORDER_CREATE' | 'PO_ISSUE' | 'PDF_DOWNLOAD' | 'PRINT' | 'OVERRIDE_DEPARTMENT';
  documentNumber?: string;
  details: string;
  orderedByUserId: string;
  orderedForEmployeeId: string;
  departmentId: string;
}

export interface PurchaserCartLine {
  productId: string;
  productName: string;
  sku: string;
  specification: string;
  unit: string;
  hsnCode: string;
  currentStock: number;
  onOrderQty: number;
  reorderLevel: number;
  usualOrderQty: number;
  quantity: number;
  unitRateMinor: number; // In minor units (paise)
  discountPercent: number;
  gstPercent: number;
  supplierId: string;
  supplierName: string;
  supplierGstin?: string;
  notes?: string;
  sourceDepartmentId: string;
  orderedForEmployeeId: string;
}

export interface PurchaserCart {
  id: string;
  userId: string;
  departmentId: string;
  orderedForEmployeeId: string;
  orderedByUserId: string;
  lines: PurchaserCartLine[];
  status: 'Draft' | 'Submitted';
  createdAt: string;
  updatedAt: string;
}

// User permissions
export interface PurchaserPermissions {
  canAccessDesk: boolean; // purchaser.desk
  canOrderAnyDepartment: boolean; // purchaser.anyDepartment
  canOrderAnyProduct: boolean; // purchaser.anyProduct
  canDirectPO: boolean; // purchaser.directPO
}

// Initial Standard Departments
export const INITIAL_DEPARTMENTS: DepartmentItem[] = [
  {
    id: 'dept-mfg',
    name: 'Manufacturing & Production',
    code: 'MFG',
    headId: 'EMP-001',
    headName: 'Janani',
    allocatedBudgetMinor: 500000000, // ₹50,00,000 (50 Lakhs)
    usedBudgetMinor: 185000000, // ₹18,50,000
    active: true,
  },
  {
    id: 'dept-eng',
    name: 'R&D and Engineering',
    code: 'RND',
    headId: 'EMP-002',
    headName: 'Suresh Kumar',
    allocatedBudgetMinor: 250000000, // ₹25,00,000
    usedBudgetMinor: 94000000, // ₹9,40,000
    active: true,
  },
  {
    id: 'dept-ops',
    name: 'Operations & Maintenance',
    code: 'OPS',
    headId: 'EMP-003',
    headName: 'Murugan K.',
    allocatedBudgetMinor: 300000000, // ₹30,00,000
    usedBudgetMinor: 120000000, // ₹12,00,000
    active: true,
  },
  {
    id: 'dept-admin',
    name: 'Administration & Facility',
    code: 'ADM',
    headId: 'EMP-004',
    headName: 'Ananya Sharma',
    allocatedBudgetMinor: 150000000, // ₹15,00,000
    usedBudgetMinor: 45000000, // ₹4,50,000
    active: true,
  },
  {
    id: 'dept-fin',
    name: 'Accounts & Finance',
    code: 'FIN',
    headId: 'EMP-006',
    headName: 'Karthik Raja',
    allocatedBudgetMinor: 100000000, // ₹10,00,000
    usedBudgetMinor: 21000000, // ₹2,10,000
    active: true,
  },
];

// Initial Seed Mappings
export const INITIAL_PRODUCT_DEPARTMENT_MAPPINGS: ProductDepartmentMapping[] = [
  // Motor p-01 mapped to Manufacturing and Operations
  {
    productId: 'p-01',
    departmentId: 'dept-mfg',
    usualOrderQty: 10,
    minQty: 2,
    reorderLevel: 5,
    preferredSupplierId: 'SUP-001',
    preferredSupplierName: 'Siemens Precision Controls',
    active: true,
    notes: 'Primary 15kW IE3 induction motors for manufacturing assembly lines',
    updatedAt: '2026-01-10T10:00:00Z',
    updatedBy: 'Admin Janani',
  },
  {
    productId: 'p-01',
    departmentId: 'dept-ops',
    usualOrderQty: 5,
    minQty: 1,
    reorderLevel: 2,
    preferredSupplierId: 'SUP-001',
    preferredSupplierName: 'Siemens Precision Controls',
    active: true,
    notes: 'Emergency replacements for facility plant drives',
    updatedAt: '2026-01-10T10:00:00Z',
    updatedBy: 'Admin Janani',
  },
  // VFD p-02 mapped to R&D and Manufacturing (Low stock item)
  {
    productId: 'p-02',
    departmentId: 'dept-eng',
    usualOrderQty: 4,
    minQty: 1,
    reorderLevel: 6,
    preferredSupplierId: 'SUP-002',
    preferredSupplierName: 'Schneider Electric Industrial Solutions',
    active: true,
    notes: 'Bench testing and automation prototypes',
    updatedAt: '2026-01-15T11:00:00Z',
    updatedBy: 'Admin Janani',
  },
  {
    productId: 'p-02',
    departmentId: 'dept-mfg',
    usualOrderQty: 8,
    minQty: 2,
    reorderLevel: 6,
    preferredSupplierId: 'SUP-002',
    preferredSupplierName: 'Schneider Electric Industrial Solutions',
    active: true,
    notes: 'Conveyor drive panels',
    updatedAt: '2026-01-15T11:00:00Z',
    updatedBy: 'Admin Janani',
  },
  // Safety Equipment p-07 mapped to Administration and Manufacturing
  {
    productId: 'p-07',
    departmentId: 'dept-admin',
    usualOrderQty: 50,
    minQty: 10,
    reorderLevel: 15,
    preferredSupplierId: 'SUP-003',
    preferredSupplierName: 'Sri Thillai Safety Products',
    active: true,
    notes: 'Personal Protective Equipment for visitors and staff',
    updatedAt: '2026-01-20T09:00:00Z',
    updatedBy: 'Admin Janani',
  },
  {
    productId: 'p-07',
    departmentId: 'dept-mfg',
    usualOrderQty: 100,
    minQty: 20,
    reorderLevel: 25,
    preferredSupplierId: 'SUP-003',
    preferredSupplierName: 'Sri Thillai Safety Products',
    active: true,
    notes: 'Shopfloor worker protective gear',
    updatedAt: '2026-01-20T09:00:00Z',
    updatedBy: 'Admin Janani',
  },
];

// Local Storage Keys
const MAPPINGS_KEY = 'universal_erp_product_dept_mappings_v1';
const DEPARTMENTS_KEY = 'universal_erp_departments_v1';
const MAPPING_AUDIT_KEY = 'universal_erp_mapping_audit_v1';
const DESK_AUDIT_KEY = 'universal_erp_desk_audit_v1';
const PURCHASER_CART_PREFIX = 'universal_erp_purchaser_cart_';
const COMMON_PRODUCTS_KEY = 'universal_erp_common_products_v1';

// Initial Common Products (e.g. Printer paper, safety gloves, basic office consumables)
const INITIAL_COMMON_PRODUCT_IDS = ['p-07', 'p-10'];

// Service methods
export const purchaserDeskService = {
  // --- Departments ---
  getDepartments: (): DepartmentItem[] => {
    return safeStorage.getItem(DEPARTMENTS_KEY, INITIAL_DEPARTMENTS);
  },
  saveDepartments: (depts: DepartmentItem[]): void => {
    safeStorage.setItem(DEPARTMENTS_KEY, depts);
  },
  getDepartmentById: (deptId: string): DepartmentItem | undefined => {
    return purchaserDeskService.getDepartments().find((d) => d.id === deptId || d.name === deptId);
  },
  upsertDepartment: (dept: Partial<DepartmentItem> & { name: string; id?: string }): DepartmentItem => {
    const list = purchaserDeskService.getDepartments();
    const id = dept.id || `dept-${dept.name.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 15)}`;
    const idx = list.findIndex((d) => d.id.toLowerCase() === id.toLowerCase() || d.name.toLowerCase() === dept.name.toLowerCase());
    
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...dept, id: list[idx].id };
      purchaserDeskService.saveDepartments(list);
      return list[idx];
    } else {
      const newDept: DepartmentItem = {
        id,
        name: dept.name,
        code: dept.code || dept.name.slice(0, 3).toUpperCase(),
        headId: dept.headId || 'EMP-001',
        headName: dept.headName || 'Department Head',
        allocatedBudgetMinor: dept.allocatedBudgetMinor || 100000000,
        usedBudgetMinor: dept.usedBudgetMinor || 0,
        active: true,
      };
      list.push(newDept);
      purchaserDeskService.saveDepartments(list);
      return newDept;
    }
  },

  // --- Common Products ---
  getCommonProductIds: (): string[] => {
    return safeStorage.getItem(COMMON_PRODUCTS_KEY, INITIAL_COMMON_PRODUCT_IDS);
  },
  setProductCommon: (productId: string, isCommon: boolean): void => {
    const list = new Set(purchaserDeskService.getCommonProductIds());
    if (isCommon) list.add(productId);
    else list.delete(productId);
    safeStorage.setItem(COMMON_PRODUCTS_KEY, Array.from(list));
  },
  isProductCommon: (productId: string): boolean => {
    return purchaserDeskService.getCommonProductIds().includes(productId);
  },

  // --- Product-Department Mappings ---
  getMappings: (): ProductDepartmentMapping[] => {
    return safeStorage.getItem(MAPPINGS_KEY, INITIAL_PRODUCT_DEPARTMENT_MAPPINGS);
  },
  saveMappings: (mappings: ProductDepartmentMapping[]): void => {
    safeStorage.setItem(MAPPINGS_KEY, mappings);
  },
  getMappingsByProduct: (productId: string): ProductDepartmentMapping[] => {
    return purchaserDeskService.getMappings().filter((m) => m.productId === productId);
  },
  getMappingsByDepartment: (departmentId: string): ProductDepartmentMapping[] => {
    return purchaserDeskService.getMappings().filter((m) => m.departmentId === departmentId && m.active);
  },
  upsertMapping: (mapping: ProductDepartmentMapping, user: { id: string; name: string }): void => {
    const all = purchaserDeskService.getMappings();
    const idx = all.findIndex((m) => m.productId === mapping.productId && m.departmentId === mapping.departmentId);
    const now = new Date().toISOString();
    const isNew = idx === -1;

    const updatedMapping = {
      ...mapping,
      updatedAt: now,
      updatedBy: user.name || user.id,
    };

    if (idx >= 0) {
      all[idx] = updatedMapping;
    } else {
      all.push(updatedMapping);
    }
    purchaserDeskService.saveMappings(all);

    // Audit log
    purchaserDeskService.logMappingAudit({
      id: 'aud-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      timestamp: now,
      userId: user.id,
      userName: user.name,
      action: isNew ? 'CREATE' : mapping.active ? 'UPDATE' : 'DEACTIVATE',
      productId: mapping.productId,
      departmentId: mapping.departmentId,
      details: `${isNew ? 'Added' : 'Updated'} mapping for product ${mapping.productId} with dept ${mapping.departmentId}. Usual qty: ${mapping.usualOrderQty}, Active: ${mapping.active}`,
    });
  },

  removeMapping: (productId: string, departmentId: string, user: { id: string; name: string }): void => {
    // Per requirement: "Removing a mapping never deletes history. Deactivating hides it from new orders only."
    const all = purchaserDeskService.getMappings();
    const item = all.find((m) => m.productId === productId && m.departmentId === departmentId);
    if (item) {
      item.active = false;
      item.updatedAt = new Date().toISOString();
      item.updatedBy = user.name;
      purchaserDeskService.saveMappings(all);

      purchaserDeskService.logMappingAudit({
        id: 'aud-' + Date.now(),
        timestamp: new Date().toISOString(),
        userId: user.id,
        userName: user.name,
        action: 'DEACTIVATE',
        productId,
        departmentId,
        details: `Deactivated mapping between product ${productId} and department ${departmentId}`,
      });
    }
  },

  // --- Audit Logs ---
  getMappingAuditLogs: (): MappingAuditLog[] => {
    return safeStorage.getItem(MAPPING_AUDIT_KEY, []);
  },
  logMappingAudit: (log: MappingAuditLog): void => {
    const logs = purchaserDeskService.getMappingAuditLogs();
    logs.unshift(log);
    safeStorage.setItem(MAPPING_AUDIT_KEY, logs.slice(0, 500));
  },
  getDeskAuditLogs: (): DeskAuditLog[] => {
    return safeStorage.getItem(DESK_AUDIT_KEY, []);
  },
  logDeskAudit: (log: DeskAuditLog): void => {
    const logs = purchaserDeskService.getDeskAuditLogs();
    logs.unshift(log);
    safeStorage.setItem(DESK_AUDIT_KEY, logs.slice(0, 500));
  },

  // --- Draft Carts per User ---
  getUserCart: (userId: string): PurchaserCart | null => {
    return safeStorage.getItem(`${PURCHASER_CART_PREFIX}${userId}`, null);
  },
  saveUserCart: (cart: PurchaserCart): void => {
    safeStorage.setItem(`${PURCHASER_CART_PREFIX}${cart.userId}`, cart);
    purchaserDeskService.logDeskAudit({
      id: 'aud-' + Date.now(),
      timestamp: new Date().toISOString(),
      userId: cart.userId,
      userName: cart.userId,
      action: 'CART_SAVE',
      details: `Saved draft cart with ${cart.lines.length} lines for dept ${cart.departmentId}`,
      orderedByUserId: cart.orderedByUserId,
      orderedForEmployeeId: cart.orderedForEmployeeId,
      departmentId: cart.departmentId,
    });
  },
  clearUserCart: (userId: string): void => {
    safeStorage.removeItem(`${PURCHASER_CART_PREFIX}${userId}`);
  },

  // --- Permissions Resolution ---
  resolvePermissions: (userRole?: string): PurchaserPermissions => {
    const role = (userRole || '').toLowerCase();
    if (role === 'superadmin' || role === 'company_admin' || role === 'purchase_head') {
      return {
        canAccessDesk: true,
        canOrderAnyDepartment: true,
        canOrderAnyProduct: true,
        canDirectPO: true,
      };
    }
    if (role === 'purchase_executive' || role === 'purchaser') {
      return {
        canAccessDesk: true,
        canOrderAnyDepartment: true,
        canOrderAnyProduct: true,
        canDirectPO: true, // Draft PO
      };
    }
    if (role === 'department_head' || role === 'service_manager' || role === 'sales_manager') {
      return {
        canAccessDesk: true,
        canOrderAnyDepartment: false,
        canOrderAnyProduct: false,
        canDirectPO: false,
      };
    }
    // Standard employee/user
    return {
      canAccessDesk: true,
      canOrderAnyDepartment: false,
      canOrderAnyProduct: false,
      canDirectPO: false,
    };
  },

  // --- Calculations (Pure Integer Minor Units) ---
  calculateLineTotalMinor: (
    qty: number,
    rateMinor: number,
    discountPercent: number,
    gstPercent: number
  ): {
    taxableMinor: number;
    discountMinor: number;
    gstMinor: number;
    totalMinor: number;
  } => {
    const grossMinor = Math.round(qty * rateMinor);
    const discountMinor = Math.round((grossMinor * discountPercent) / 100);
    const taxableMinor = Math.max(0, grossMinor - discountMinor);
    const gstMinor = Math.round((taxableMinor * gstPercent) / 100);
    const totalMinor = taxableMinor + gstMinor;
    return {
      taxableMinor,
      discountMinor,
      gstMinor,
      totalMinor,
    };
  },

  // Format minor units (paise) to INR string
  formatMinorToInr: (minor: number): string => {
    const inr = minor / 100;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(inr);
  },

  // Convert number to Indian currency words
  numberToWordsInr: (amountInr: number): string => {
    const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    const num = Math.floor(amountInr);
    const paise = Math.round((amountInr - num) * 100);

    const inWords = (n: number): string => {
      let str = '';
      if (n > 9999999) {
        str += inWords(Math.floor(n / 10000000)) + 'Crore ';
        n %= 10000000;
      }
      if (n > 99999) {
        str += inWords(Math.floor(n / 100000)) + 'Lakh ';
        n %= 100000;
      }
      if (n > 999) {
        str += inWords(Math.floor(n / 1000)) + 'Thousand ';
        n %= 1000;
      }
      if (n > 99) {
        str += inWords(Math.floor(n / 100)) + 'Hundred ';
        n %= 100;
      }
      if (n > 19) {
        str += b[Math.floor(n / 10)] + ' ' + a[n % 10];
      } else if (n > 0) {
        str += a[n];
      }
      return str;
    };

    if (num === 0 && paise === 0) return 'Zero Rupees Only';
    let result = '';
    if (num > 0) result += 'Rupees ' + inWords(num).trim() + ' ';
    if (paise > 0) result += 'and ' + inWords(paise).trim() + 'Paise ';
    return result.trim() + ' Only';
  },
};
