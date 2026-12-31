import React, { createContext, useContext, useState, useEffect } from 'react';
import { Spin } from 'antd';
import apiClient from '../services/apiClient';
import { authService } from '../services/authService';
import type { Company } from '../mocks/companies.mock';
import type { User } from '../mocks/users.mock';
import { SAMPLE_COMPANIES } from '../mocks/companies.mock';
import { MOCK_USERS } from '../mocks/users.mock';
import type { ErpPackageId } from '../config/erpPackageConfig';

export interface RoleModulePermission {
  moduleKey: string;
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  approve: boolean;
  export: boolean;
}

interface AuthContextType {
  user: User | null;
  selectedCompany: Company | null;
  companies: Company[];
  login: (email: string, role?: User['role'], companyId?: string) => boolean;
  loginWithCredentials: (
    email: string,
    password: string,
    selectedRole?: string,
    remember?: boolean,
  ) => Promise<User>;
  logout: () => void;
  selectCompany: (companyId: string) => void;
  updateCompanyPackage: (companyId: string, newPackage: ErpPackageId) => void;
  updateCompanyBusinessType: (companyId: string, newBusinessType: string) => void;
  addCompany: (newCompany: Omit<Company, 'id'>) => Company;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  allowedModules: string[];
  rolePermissions: RoleModulePermission[];
  hasPermission: (moduleKey: string, action?: keyof Omit<RoleModulePermission, 'moduleKey'>) => boolean;
  refreshUser: () => Promise<void>;
  authLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [companies, setCompanies] = useState<Company[]>(() => {
    const saved = localStorage.getItem('universal_erp_companies_v2');
    return saved ? JSON.parse(saved) : SAMPLE_COMPANIES;
  });

  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('universal_erp_user_v2');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.name === 'string') {
          parsed.name = parsed.name.replace(/ramesh|rekha/gi, '').replace(/\(.*?\)/g, '').trim();
          if (!parsed.name) parsed.name = 'Janani';
        }
        return parsed;
      } catch (e) {
        // ignore
      }
    }
    return null;
  });

  const [allowedModules, setAllowedModules] = useState<string[]>([]);
  const [rolePermissions, setRolePermissions] = useState<RoleModulePermission[]>([]);
  const [authLoading, setAuthLoading] = useState<boolean>(() =>
    Boolean(localStorage.getItem('access_token') || localStorage.getItem('universal_erp_token')),
  );

  const syncSessionFromServer = React.useCallback(async () => {
    const publicAuthPaths = ['/login', '/sales/login', '/register', '/sales/register'];
    if (publicAuthPaths.includes(window.location.pathname)) {
      setAuthLoading(false);
      return;
    }
    const token = localStorage.getItem('access_token') || localStorage.getItem('universal_erp_token');
    if (!token) {
      setUser(null);
      setAllowedModules([]);
      setAuthLoading(false);
      return;
    }
    try {
      const res = await apiClient.get('/auth/me');
      const data = res.data?.data || res.data;
      if (data?.user) {
        const u = data.user;
        localStorage.removeItem('erp_it_active_role');
        setUser({
          id: u.id,
          name: (u.name || `${u.firstName || ''} ${u.lastName || ''}`.trim()) || u.email,
          email: u.email,
          role: String(u.role || 'EMPLOYEE').toLowerCase() as User['role'],
          companyId: u.companyId,
          status: 'active',
        });
        const userPerms = Array.isArray(data.user?.modulePermissions)
          ? data.user.modulePermissions
          : [];
        if (userPerms.length > 0) {
          setAllowedModules(userPerms);
        } else if (Array.isArray(data.allowedModules)) {
          setAllowedModules(data.allowedModules);
        } else {
          setAllowedModules([]);
        }
        if (Array.isArray(data.rolePermissions)) {
          setRolePermissions(data.rolePermissions);
        } else {
          setRolePermissions([]);
        }
        if (u.companyId) {
          selectCompany(u.companyId);
        }
      }
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        setUser(null);
        setAllowedModules([]);
        setRolePermissions([]);
        localStorage.removeItem('access_token');
        localStorage.removeItem('universal_erp_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('erp_it_active_role');
        localStorage.removeItem('universal_erp_user_v2');
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    syncSessionFromServer();
    const handleStorageChange = (e: StorageEvent) => {
      if (
        e.key === 'access_token' ||
        e.key === 'universal_erp_token' ||
        e.key === 'universal_erp_user_v2' ||
        e.key === null
      ) {
        syncSessionFromServer();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [syncSessionFromServer]);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(() => {
    const savedId = localStorage.getItem('universal_erp_company_id_v2');
    const found = companies.find((c) => c.id === savedId);
    return found || companies[0] || null;
  });

  useEffect(() => {
    try {
      localStorage.setItem('universal_erp_companies_v2', JSON.stringify(companies));
    } catch (e) {
      console.warn('Could not persist companies to localStorage (storage quota):', e);
    }
  }, [companies]);

  useEffect(() => {
    try {
      if (user) localStorage.setItem('universal_erp_user_v2', JSON.stringify(user));
      else localStorage.removeItem('universal_erp_user_v2');
    } catch (e) {
      console.warn('Could not persist user to localStorage:', e);
    }
  }, [user]);

  useEffect(() => {
    try {
      if (selectedCompany) localStorage.setItem('universal_erp_company_id_v2', selectedCompany.id);
    } catch (e) {
      console.warn('Could not persist company ID to localStorage:', e);
    }
  }, [selectedCompany]);

  const selectCompany = (companyId: string) => {
    const target = companies.find((c) => c.id === companyId);
    if (target) setSelectedCompany(target);
  };

  const login = (emailOrUsername: string, role: User['role'] = 'company_admin', companyId?: string) => {
    const chosenCompanyId = companyId || selectedCompany?.id || companies[0]?.id;

    // Check if matching mock user exists by email or username
    const normalizedInput = emailOrUsername.trim().toLowerCase();
    const matchedUser = MOCK_USERS.find(
      (u) => u.email.toLowerCase() === normalizedInput || u.name.toLowerCase().includes(normalizedInput)
    );

    let displayName = 'Janani';
    if (matchedUser) {
      // Use clean proper name
      displayName = matchedUser.name.replace(/\s*\(.*?\)\s*/g, '').trim();
    } else if (emailOrUsername.includes('@')) {
      const prefix = emailOrUsername.split('@')[0];
      displayName = prefix.charAt(0).toUpperCase() + prefix.slice(1);
    } else {
      displayName = emailOrUsername.charAt(0).toUpperCase() + emailOrUsername.slice(1);
    }

    // Determine actual role
    const actualRole = matchedUser ? matchedUser.role : role;

    const newUser: User = {
      id: 'usr-' + Date.now(),
      name: displayName,
      email: emailOrUsername.includes('@') ? emailOrUsername : `${emailOrUsername.toLowerCase()}@universal-erp.io`,
      role: actualRole,
      companyId: actualRole === 'superadmin' ? undefined : chosenCompanyId,
      status: 'active',
    };
    setUser(newUser);
    if (chosenCompanyId) selectCompany(chosenCompanyId);
    return true;
  };

  const loginWithCredentials = async (
    email: string,
    password: string,
    selectedRole?: string,
    _remember = true,
  ): Promise<User> => {
    const res = await authService.login(email, password, selectedRole);
    if (!res?.accessToken || !res?.user) {
      throw new Error('Invalid login response from server');
    }
    localStorage.removeItem('erp_it_active_role');
    localStorage.setItem('access_token', res.accessToken);
    localStorage.setItem('universal_erp_token', res.accessToken);
    if (res.refreshToken) {
      localStorage.setItem('refresh_token', res.refreshToken);
    }
    localStorage.setItem('universal_erp_user_v2', JSON.stringify(res.user));
    if (res.user.companyId) {
      localStorage.setItem('universal_erp_company_id_v2', res.user.companyId);
      const matched = companies.find((c) => c.id === res.user.companyId);
      setSelectedCompany(matched || ({ id: res.user.companyId, name: (res.user as any).companyName || 'Company' } as Company));
    }
    setUser(res.user);
    const loginUserPerms = Array.isArray((res.user as any)?.modulePermissions)
      ? (res.user as any).modulePermissions
      : [];
    if (loginUserPerms.length > 0) {
      setAllowedModules(loginUserPerms);
    } else if (Array.isArray(res.allowedModules)) {
      setAllowedModules(res.allowedModules);
    }
    if (Array.isArray((res as any).rolePermissions)) {
      setRolePermissions((res as any).rolePermissions);
    } else {
      setRolePermissions([]);
    }
    return res.user;
  };

  const logout = () => {
    setUser(null);
    setAllowedModules([]);
    setRolePermissions([]);
    localStorage.removeItem('universal_erp_user_v2');
    localStorage.removeItem('universal_erp_company_id_v2');
    localStorage.removeItem('access_token');
    localStorage.removeItem('universal_erp_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('erp_it_active_role');
    sessionStorage.removeItem('universal_erp_user_v2');
    sessionStorage.removeItem('universal_erp_company_id_v2');
    sessionStorage.removeItem('access_token');
    sessionStorage.removeItem('universal_erp_token');
    sessionStorage.removeItem('refresh_token');
    sessionStorage.removeItem('erp_it_active_role');
  };

  const updateCompanyPackage = (companyId: string, newPackage: ErpPackageId) => {
    setCompanies((prev) =>
      prev.map((c) => {
        if (c.id === companyId) {
          const updated = { ...c, packageType: newPackage };
          if (selectedCompany?.id === companyId) {
            setSelectedCompany(updated);
          }
          return updated;
        }
        return c;
      })
    );
  };

  const updateCompanyBusinessType = (companyId: string, newBusinessType: string) => {
    setCompanies((prev) =>
      prev.map((c) => {
        if (c.id === companyId) {
          const updated = { ...c, businessType: newBusinessType };
          if (selectedCompany?.id === companyId) {
            setSelectedCompany(updated);
          }
          return updated;
        }
        return c;
      })
    );
    try {
      localStorage.setItem('universal_erp_selected_business_type', newBusinessType);
      window.dispatchEvent(new Event('erp_business_type_updated'));
    } catch {
      // ignore
    }
  };

  const addCompany = (newCompanyData: Omit<Company, 'id'>): Company => {
    const newCompany: Company = {
      ...newCompanyData,
      id: 'comp-' + Date.now(),
    };
    setCompanies((prev) => [...prev, newCompany]);
    return newCompany;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        selectedCompany,
        companies,
        login,
        loginWithCredentials,
        logout,
        selectCompany,
        updateCompanyPackage,
        updateCompanyBusinessType,
        addCompany,
        isAuthenticated: !!user,
        isSuperAdmin: user?.role === 'superadmin' || user?.role === ('SUPER_ADMIN' as any),
        allowedModules,
        rolePermissions,
        hasPermission: (moduleKey, action = 'view') => {
          const normRole = String(user?.role || '').trim().toUpperCase().replace(/\s+/g, '_');
          if (normRole === 'SUPER_ADMIN' || normRole === 'SUPERADMIN') return true;
          const entry = rolePermissions.find((p) => p.moduleKey === moduleKey);
          return Boolean(entry?.[action]);
        },
        refreshUser: syncSessionFromServer,
        authLoading,
      }}
    >
      {authLoading ? (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F8FAFC' }}>
          <Spin size="large" />
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    // Graceful fallback to prevent crash during React hot reload or boundary mount
    return {
      user: MOCK_USERS[1],
      selectedCompany: SAMPLE_COMPANIES[0],
      companies: SAMPLE_COMPANIES,
      login: () => true,
      loginWithCredentials: async () => MOCK_USERS[1],
      logout: () => { },
      selectCompany: () => { },
      updateCompanyPackage: () => { },
      updateCompanyBusinessType: () => {},
      addCompany: () => SAMPLE_COMPANIES[0],
      isAuthenticated: true,
      isSuperAdmin: false,
      allowedModules: [],
      rolePermissions: [],
      hasPermission: () => false,
      refreshUser: async () => {},
      authLoading: false,
    };
  }
  return context;
};
