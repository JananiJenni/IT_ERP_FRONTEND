import React from 'react';
import { Layout, Menu } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  Clock,
  ShoppingCart,
  FileCheck,
  Users,
  Undo2,
  Boxes,
  Layers,
  Truck,
  SlidersHorizontal,
  ShieldAlert,
  Building2,
  Package,
  Award,
  Receipt,
  TrendingUp,
  ShoppingBag,
  FileText,
  Target,
  UserCheck,
  CreditCard,
  CheckCircle,
  FileSpreadsheet,
  Briefcase,
  MapPin,
  MessageSquare,
  History,
  LogOut,
  Sparkles,
  Bell,
  Headphones,
  FileBox,
  ClipboardList,
  PhoneCall,
  BarChart3,
  Cpu,
  HardHat,
  HelpCircle,
  LifeBuoy,
  Shield,
  ThumbsUp,
  Wrench,
  Settings,
  Plug,
  Database,
  ShieldCheck,
  IndianRupee,
  Wallet,
  Percent,
  UserPlus,
  Contact2,
} from 'lucide-react';
import { getFilteredNavigation } from '../config/navigation';
import { ERP_PACKAGES } from '../config/erpPackageConfig';
import { useAuth } from '../context/AuthContext';
import type { ErpPackageId } from '../config/erpPackageConfig';

const { Sider } = Layout;

interface SidebarProps {
  collapsed: boolean;
  packageType: ErpPackageId;
  companyName: string;
  companyCode: string;
}

const renderIcon = (name?: string) => {
  const props = { size: 16, style: { marginRight: 8 } };
  switch (name) {
    case 'LayoutDashboard': return <LayoutDashboard {...props} />;
    case 'Calendar': return <Calendar {...props} />;
    case 'Clock': return <Clock {...props} />;
    case 'ShoppingCart': return <ShoppingCart {...props} />;
    case 'FileCheck': return <FileCheck {...props} />;
    case 'Users': return <Users {...props} />;
    case 'Undo2': return <Undo2 {...props} />;
    case 'Boxes': return <Boxes {...props} />;
    case 'Layers': return <Layers {...props} />;
    case 'Truck': return <Truck {...props} />;
    case 'SlidersHorizontal': return <SlidersHorizontal {...props} />;
    case 'ShieldAlert': return <ShieldAlert {...props} />;
    case 'Building2': return <Building2 {...props} />;
    case 'Package': return <Package {...props} />;
    case 'Award': return <Award {...props} />;
    case 'Receipt': return <Receipt {...props} />;
    case 'TrendingUp': return <TrendingUp {...props} />;
    case 'ShoppingBag': return <ShoppingBag {...props} />;
    case 'FileText': return <FileText {...props} />;
    case 'Target': return <Target {...props} />;
    case 'UserCheck': return <UserCheck {...props} />;
    case 'CreditCard': return <CreditCard {...props} />;
    case 'CheckCircle': return <CheckCircle {...props} />;
    case 'FileSpreadsheet': return <FileSpreadsheet {...props} />;
    case 'Briefcase': return <Briefcase {...props} />;
    case 'MapPin': return <MapPin {...props} />;
    case 'MessageSquare': return <MessageSquare {...props} />;
    case 'History': return <History {...props} />;
    case 'BarChart3': return <BarChart3 {...props} />;
    case 'Cpu': return <Cpu {...props} />;
    case 'HardHat': return <HardHat {...props} />;
    case 'HelpCircle': return <HelpCircle {...props} />;
    case 'LifeBuoy': return <LifeBuoy {...props} />;
    case 'Shield': return <Shield {...props} />;
    case 'ThumbsUp': return <ThumbsUp {...props} />;
    case 'Wrench': return <Wrench {...props} />;
    case 'Settings': return <Settings {...props} />;
    case 'Plug': return <Plug {...props} />;
    case 'Database': return <Database {...props} />;
    case 'ShieldCheck': return <ShieldCheck {...props} />;
    case 'Bell': return <Bell {...props} />;
    case 'IndianRupee': return <IndianRupee {...props} />;
    case 'Wallet': return <Wallet {...props} />;
    case 'Percent': return <Percent {...props} />;
    case 'UserPlus': return <UserPlus {...props} />;
    case 'Contact2': return <Contact2 {...props} />;
    default: return <Package {...props} />;
  }
};

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  packageType: propPackageType,
  companyName,
  companyCode,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout, user, selectedCompany, allowedModules } = useAuth() as any;
  const [navVersion, setNavVersion] = React.useState(0);
  React.useEffect(() => { const fn = () => setNavVersion((v) => v + 1); window.addEventListener('erp-role-changed', fn); return () => window.removeEventListener('erp-role-changed', fn); }, []);

  // Always determine active package directly from company state or props
  const packageType: ErpPackageId = (selectedCompany?.packageType as ErpPackageId) || propPackageType || 'COMPLETE';

  React.useEffect(() => {
    const handleConfigUpdate = () => setNavVersion((v) => v + 1);
    window.addEventListener('erp_gst_config_updated', handleConfigUpdate);
    window.addEventListener('erp_business_type_updated', handleConfigUpdate);
    window.addEventListener('storage', handleConfigUpdate);
    return () => {
      window.removeEventListener('erp_gst_config_updated', handleConfigUpdate);
      window.removeEventListener('erp_business_type_updated', handleConfigUpdate);
      window.removeEventListener('storage', handleConfigUpdate);
    };
  }, []);

  const menuGroups = React.useMemo(() => {
    const groups = getFilteredNavigation(user?.role);
    const roleUpper = String(user?.role || '').toUpperCase();
    if (
      !allowedModules ||
      allowedModules.length === 0 ||
      roleUpper === 'SUPER_ADMIN' ||
      roleUpper === 'ADMIN'
    ) {
      return groups;
    }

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

    const isItemAllowed = (item: any): boolean => {
      if (!item.path) return true;
      const seg = String(item.path).split('/')[2] || '';
      if (!seg || seg === 'dashboard') return true;
      const required = segmentModuleMap[seg];
      if (!required) return true;
      return required.some((m) => allowedModules.includes(m));
    };

    return groups
      .map((g) => {
        if (!g.children) return g;
        const filteredChildren = g.children.filter(isItemAllowed);
        return { ...g, children: filteredChildren };
      })
      .filter((g) => (g.children ? g.children.length > 0 : isItemAllowed(g)));
  }, [packageType, user?.role, navVersion, allowedModules]);
  const pkgMeta = ERP_PACKAGES[packageType] || ERP_PACKAGES.COMPLETE;

  const buildAntMenuItem = (item: any): any => {
    if (item.children && item.children.length > 0) {
      return {
        key: item.key,
        icon: item.iconName ? renderIcon(item.iconName) : undefined,
        label: item.label,
        children: item.children.map(buildAntMenuItem),
      };
    }
    return {
      key: item.route || item.path || item.key,
      icon: item.iconName ? renderIcon(item.iconName) : undefined,
      label: item.label,
    };
  };

  const antMenuItems = menuGroups.map((group) => {
    if (group.route || !group.children || group.children.length === 0) {
      return {
        key: group.route || group.key,
        icon: renderIcon(group.iconName),
        label: group.label,
      };
    }
    return {
      key: group.key,
      icon: renderIcon(group.iconName),
      label: group.label,
      children: group.children.map(buildAntMenuItem),
    };
  });

  // Find active open group key based on location.pathname
  const findActiveGroupKey = (): string => {
    for (const group of menuGroups) {
      if (group.route === location.pathname) {
        return group.key;
      }
      if (group.children) {
        for (const child of group.children) {
          if (child.route === location.pathname) {
            return group.key;
          }
          if (child.children) {
            for (const sub of child.children) {
              if (sub.route === location.pathname) {
                return group.key;
              }
            }
          }
        }
      }
    }
    return menuGroups[0]?.key || 'dash-overview';
  };

  const [openKeys, setOpenKeys] = React.useState<string[]>([findActiveGroupKey()]);

  React.useEffect(() => {
    const activeKey = findActiveGroupKey();
    if (activeKey && !openKeys.includes(activeKey)) {
      setOpenKeys((prev) => [...prev, activeKey]);
    }
  }, [location.pathname]);

  const onOpenChange = (keys: string[]) => {
    setOpenKeys(keys);
  };

  return (
    <Sider
      trigger={null}
      collapsible
      collapsed={collapsed}
      width={250}
      className="erp-dark-sidebar"
      style={{
        backgroundColor: '#0b1b3f',
        background: 'linear-gradient(180deg, #0b1b3f 0%, #102a63 50%, #0b1b3f 100%)',
        height: '100vh',
        maxHeight: '100vh',
        zIndex: 100,
        position: 'sticky',
        top: 0,
        left: 0,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: '4px 0 24px rgba(11, 27, 63, 0.32)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          maxHeight: '100vh',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {/* Soft Blue Glow Atmosphere */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 180,
            background: 'radial-gradient(ellipse at bottom, rgba(47, 91, 234, 0.28) 0%, rgba(29, 78, 216, 0.14) 50%, transparent 80%)',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />

        {/* Ambient Wave SVG at Bottom */}
        <svg
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            height: 80,
            opacity: 0.35,
            pointerEvents: 'none',
            zIndex: 1,
          }}
          viewBox="0 0 260 80"
          preserveAspectRatio="none"
        >
          <path
            d="M0,45 Q65,15 130,40 T260,20 L260,80 L0,80 Z"
            fill="url(#sidebarWaveGradDark)"
          />
          <defs>
            <linearGradient id="sidebarWaveGradDark" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.3" />
            </linearGradient>
          </defs>
        </svg>

        {/* Brand Header */}
        <div
          style={{
            padding: collapsed ? '22px 8px' : '22px 20px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            flexShrink: 0,
            position: 'relative',
            zIndex: 2,
          }}
        >
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #3b68f0 0%, #1d4ed8 100%)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 900,
              fontSize: 16,
              flexShrink: 0,
              boxShadow: '0 4px 12px rgba(29, 78, 216, 0.45)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
            }}
          >
            {companyCode?.slice(0, 2) || (packageType === 'SERVICE' ? 'SV' : packageType === 'SALES' ? 'SL' : 'SE')}
          </div>
          {!collapsed && (
            <div style={{ overflow: 'hidden', whiteSpace: 'nowrap' }}>
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 900,
                  color: '#FFFFFF',
                  letterSpacing: '-0.2px',
                  lineHeight: 1.2,
                }}
              >
                {pkgMeta?.name || (packageType === 'SERVICE' ? 'Service ERP' : packageType === 'SALES' ? 'Sales ERP' : 'Complete ERP')}
              </div>
              <div
                style={{
                  fontSize: 9.5,
                  fontWeight: 700,
                  color: '#93c5fd',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  marginTop: 2,
                }}
              >
                {pkgMeta?.tagline || 'Enterprise System'}
              </div>
            </div>
          )}
        </div>

        {/* Navigation Menu List */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            overflowX: 'hidden',
            padding: '8px 8px',
            position: 'relative',
            zIndex: 2,
          }}
        >
          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={[location.pathname]}
            openKeys={collapsed ? undefined : openKeys}
            onOpenChange={onOpenChange}
            items={antMenuItems}
            onClick={({ key }) => {
              if (key && key.startsWith('/')) {
                navigate(key);
              }
            }}
            style={{
              backgroundColor: 'transparent',
              fontSize: 12.5,
              fontWeight: 500,
              border: 'none',
            }}
          />
        </div>

        {/* Bottom User / Logout Footer */}
        <div
          style={{
            padding: collapsed ? '12px 8px' : '14px 18px',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'space-between',
            background: 'rgba(8, 20, 48, 0.72)',
            backdropFilter: 'blur(10px)',
            flexShrink: 0,
            position: 'relative',
            zIndex: 2,
          }}
        >
          {!collapsed && (
            <div style={{ overflow: 'hidden', minWidth: 0, paddingRight: 8 }}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#FFFFFF',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {user?.name || companyName || 'Admin User'}
              </div>
              <div
                style={{
                  fontSize: 10,
                  color: '#93c5fd',
                  fontWeight: 600,
                  textTransform: 'capitalize',
                }}
              >
                {user?.role || 'Enterprise Admin'}
              </div>
            </div>
          )}
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            title="Log Out"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: '#93c5fd',
              padding: 6,
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#EF4444';
              e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.15)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#93c5fd';
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </Sider>
  );
};
