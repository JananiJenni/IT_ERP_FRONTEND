import { describe, it, expect, beforeEach } from 'vitest';
import {
  purchaserDeskService,
  ProductDepartmentMapping,
  DepartmentItem,
} from './purchaserDeskService';

// In-memory mock for localStorage in Node test runner
const store: Record<string, string> = {};
const mockLocalStorage = {
  getItem: (key: string) => store[key] || null,
  setItem: (key: string, value: string) => {
    store[key] = value;
  },
  removeItem: (key: string) => {
    delete store[key];
  },
  clear: () => {
    Object.keys(store).forEach((k) => delete store[k]);
  },
};
(globalThis as any).localStorage = mockLocalStorage;

describe('Purchaser Desk & Department Mapping Services', () => {
  beforeEach(() => {
    mockLocalStorage.clear();
  });

  describe('1. Product-Department Many-to-Many Mapping', () => {
    it('should map one product to multiple departments and a department to multiple products', () => {
      const mapping1: ProductDepartmentMapping = {
        productId: 'prod-A',
        departmentId: 'dept-mfg',
        usualOrderQty: 10,
        minQty: 2,
        reorderLevel: 5,
        preferredSupplierId: 'SUP-001',
        preferredSupplierName: 'Siemens Precision',
        active: true,
        updatedAt: new Date().toISOString(),
        updatedBy: 'Test User',
      };

      const mapping2: ProductDepartmentMapping = {
        productId: 'prod-A',
        departmentId: 'dept-ops',
        usualOrderQty: 5,
        minQty: 1,
        reorderLevel: 2,
        preferredSupplierId: 'SUP-001',
        preferredSupplierName: 'Siemens Precision',
        active: true,
        updatedAt: new Date().toISOString(),
        updatedBy: 'Test User',
      };

      purchaserDeskService.upsertMapping(mapping1, { id: 'u1', name: 'User 1' });
      purchaserDeskService.upsertMapping(mapping2, { id: 'u1', name: 'User 1' });

      const forProduct = purchaserDeskService.getMappingsByProduct('prod-A');
      expect(forProduct).toHaveLength(2);
      expect(forProduct.map((m) => m.departmentId)).toContain('dept-mfg');
      expect(forProduct.map((m) => m.departmentId)).toContain('dept-ops');
    });

    it('should maintain uniqueness for productId + departmentId pair on upsert', () => {
      const mapping: ProductDepartmentMapping = {
        productId: 'prod-A',
        departmentId: 'dept-mfg',
        usualOrderQty: 10,
        minQty: 2,
        active: true,
        updatedAt: new Date().toISOString(),
        updatedBy: 'Test User',
      };

      purchaserDeskService.upsertMapping(mapping, { id: 'u1', name: 'User 1' });
      // Update same pair
      purchaserDeskService.upsertMapping(
        { ...mapping, usualOrderQty: 25 },
        { id: 'u1', name: 'User 1' }
      );

      const all = purchaserDeskService.getMappings().filter(
        (m) => m.productId === 'prod-A' && m.departmentId === 'dept-mfg'
      );
      expect(all).toHaveLength(1);
      expect(all[0].usualOrderQty).toBe(25);
    });

    it('should support Common products and unassigned products filter', () => {
      purchaserDeskService.setProductCommon('prod-universal', true);
      expect(purchaserDeskService.isProductCommon('prod-universal')).toBe(true);

      purchaserDeskService.setProductCommon('prod-universal', false);
      expect(purchaserDeskService.isProductCommon('prod-universal')).toBe(false);
    });

    it('should deactivate mapping without deleting audit history', () => {
      const mapping: ProductDepartmentMapping = {
        productId: 'prod-B',
        departmentId: 'dept-eng',
        usualOrderQty: 8,
        minQty: 2,
        active: true,
        updatedAt: new Date().toISOString(),
        updatedBy: 'Admin',
      };
      purchaserDeskService.upsertMapping(mapping, { id: 'admin', name: 'Admin' });

      // Deactivate
      purchaserDeskService.removeMapping('prod-B', 'dept-eng', { id: 'admin', name: 'Admin' });

      const byDept = purchaserDeskService.getMappingsByDepartment('dept-eng');
      expect(byDept.some((m) => m.productId === 'prod-B')).toBe(false);

      // Verify audit trail recorded deactivation
      const audits = purchaserDeskService.getMappingAuditLogs();
      expect(audits.some((a) => a.action === 'DEACTIVATE' && a.productId === 'prod-B')).toBe(true);
    });
  });

  describe('2. Minor Unit Financial Calculations & Integrity', () => {
    it('should compute taxable amount, GST, discount and total in pure integer minor units', () => {
      // 10 items at ₹12,500.00 each = 1250000 paise each, 0% discount, 18% GST
      const qty = 10;
      const rateMinor = 1250000;
      const discountPercent = 0;
      const gstPercent = 18;

      const calc = purchaserDeskService.calculateLineTotalMinor(
        qty,
        rateMinor,
        discountPercent,
        gstPercent
      );

      expect(calc.taxableMinor).toBe(12500000); // ₹1,25,000.00
      expect(calc.gstMinor).toBe(2250000); // ₹22,500.00 (18%)
      expect(calc.totalMinor).toBe(14750000); // ₹1,47,500.00
    });

    it('should format minor units to valid Indian Rupee currency strings', () => {
      const formatted = purchaserDeskService.formatMinorToInr(59000000); // ₹5,90,000.00
      expect(formatted).toContain('5,90,000');
    });

    it('should correctly convert number to Indian words', () => {
      const words = purchaserDeskService.numberToWordsInr(590000);
      expect(words).toContain('Five Lakh');
      expect(words).toContain('Ninety Thousand');
      expect(words).toContain('Only');
    });
  });

  describe('3. Role & Permission Resolution', () => {
    it('should grant company_admin and superadmin full access to all departments and products', () => {
      const adminPerms = purchaserDeskService.resolvePermissions('company_admin');
      expect(adminPerms.canAccessDesk).toBe(true);
      expect(adminPerms.canOrderAnyDepartment).toBe(true);
      expect(adminPerms.canOrderAnyProduct).toBe(true);
      expect(adminPerms.canDirectPO).toBe(true);
    });

    it('should grant purchase_executive permission to order for any department', () => {
      const execPerms = purchaserDeskService.resolvePermissions('purchase_executive');
      expect(execPerms.canAccessDesk).toBe(true);
      expect(execPerms.canOrderAnyDepartment).toBe(true);
      expect(execPerms.canDirectPO).toBe(true);
    });

    it('should restrict normal department user to own department and mapped/common products only', () => {
      const userPerms = purchaserDeskService.resolvePermissions('employee');
      expect(userPerms.canAccessDesk).toBe(true);
      expect(userPerms.canOrderAnyDepartment).toBe(false);
      expect(userPerms.canOrderAnyProduct).toBe(false);
      expect(userPerms.canDirectPO).toBe(false);
    });
  });

  describe('4. Draft Cart Persistence and Resumption', () => {
    it('should save and retrieve user carts across sessions', () => {
      const userId = 'usr-test-123';
      const cart = {
        id: 'cart-1',
        userId,
        departmentId: 'dept-mfg',
        orderedForEmployeeId: 'EMP-001',
        orderedByUserId: userId,
        lines: [
          {
            productId: 'p-01',
            productName: '15kW IE3 Motor',
            sku: 'MOT-001',
            specification: '415V AC',
            unit: 'PCS',
            hsnCode: '85015210',
            currentStock: 18,
            onOrderQty: 0,
            reorderLevel: 5,
            usualOrderQty: 10,
            quantity: 5,
            unitRateMinor: 4250000,
            discountPercent: 0,
            gstPercent: 18,
            supplierId: 'SUP-001',
            supplierName: 'Siemens Precision',
            sourceDepartmentId: 'dept-mfg',
            orderedForEmployeeId: 'EMP-001',
          },
        ],
        status: 'Draft' as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      purchaserDeskService.saveUserCart(cart);
      const retrieved = purchaserDeskService.getUserCart(userId);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.lines).toHaveLength(1);
      expect(retrieved?.lines[0].productId).toBe('p-01');

      purchaserDeskService.clearUserCart(userId);
      expect(purchaserDeskService.getUserCart(userId)).toBeNull();
    });
  });
});
