import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SIDEBAR_MENU_GROUPS } from '../config/menuConfig';
import type { ErpPackageId } from '../config/erpPackageConfig';

interface ModuleAccessRouteProps {
  children: React.ReactNode;
}

export const ModuleAccessRoute: React.FC<ModuleAccessRouteProps> = ({ children }) => {
  const { selectedCompany, allowedModules, user } = useAuth() as any;
  const location = useLocation();

  const currentPkg: ErpPackageId = (selectedCompany?.packageType as ErpPackageId) || 'IT_PRODUCTS';
  const normalizedPath = location.pathname.replace(/\/$/, '');

  // Enforce backend /auth/me allowedModules for non-admin roles
  const roleUpper = String(user?.role || '').toUpperCase();
  if (
    allowedModules &&
    allowedModules.length > 0 &&
    roleUpper !== 'SUPER_ADMIN' &&
    roleUpper !== 'ADMIN'
  ) {
    const segment = normalizedPath.split('/')[2] || '';
    const segmentModuleMap: Record<string, string[]> = {
      sales: ['sales', 'crm', 'enquiry', 'quotation', 'orders'],
      products: ['products'],
      inventory: ['inventory', 'stock'],
      purchases: ['purchase', 'suppliers'],
      finance: ['finance', 'sales-finance', 'payments'],
      hr: ['hr', 'employees', 'attendance', 'leave', 'payroll'],
      customers: ['customers'],
      reports: ['reports'],
    };
    const requiredAny = segmentModuleMap[segment];
    if (requiredAny && !requiredAny.some((m) => allowedModules.includes(m))) {
      return <Navigate to="/forbidden" replace />;
    }
  }

  // Recursive helper to check if a group owns the path
  const groupContainsPath = (group: any): boolean => {
    const checkChildren = (items: any[]): boolean => {
      for (const item of items) {
        if (item.path === normalizedPath) return true;
        if (item.children && checkChildren(item.children)) return true;
      }
      return false;
    };
    return checkChildren(group.children || []);
  };

  // Find parent group that owns this path
  const matchingGroup = SIDEBAR_MENU_GROUPS.find((group) => groupContainsPath(group));

  // If path matches a group and current company ERP package is not allowed, block access
  if (matchingGroup && !matchingGroup.allowedPackages.includes(currentPkg)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
};
