import React, { useState, useMemo, useEffect, useRef } from 'react';
import { apiClient } from '../services/apiClient';
import {
  Dropdown,
  Avatar,
  Badge,
  Input,
  Select,
  Tooltip,
} from 'antd';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  BellOutlined,
  SearchOutlined,
  LogoutOutlined,
  SettingOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
} from '@ant-design/icons';
import {
  Sun,
  Building2,
  Sparkles,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Info,
  ExternalLink,
  ChevronDown,
  Layers,
  ShoppingBag,
  Wrench,
  Store,
  Boxes,
  Monitor,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ERP_PACKAGES } from '../config/erpPackageConfig';
import type { ErpPackageId } from '../config/erpPackageConfig';
import { canAccessRoute, getAuthorizedSearchItems, isEmployeeLevel, type SearchableNavItem } from '../config/navigation';

interface NavbarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ collapsed, onToggleCollapse }) => {
  const { user, selectedCompany, companies, selectCompany, updateCompanyPackage, logout, isSuperAdmin, allowedModules, rolePermissions } = useAuth() as any;
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [activeSearchIndex, setActiveSearchIndex] = useState(0);
  const [navVersion, setNavVersion] = useState(0);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const fn = () => setNavVersion((v) => v + 1);
    window.addEventListener('erp-role-changed', fn);
    return () => window.removeEventListener('erp-role-changed', fn);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const searchableItems = useMemo<SearchableNavItem[]>(() => {
    return getAuthorizedSearchItems(user?.role, allowedModules, rolePermissions);
  }, [user?.role, allowedModules, rolePermissions, navVersion]);

  const searchResults = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return [];
    return searchableItems
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.parentModule.toLowerCase().includes(q),
      )
      .slice(0, 10);
  }, [searchText, searchableItems]);

  useEffect(() => {
    setActiveSearchIndex(0);
  }, [searchText]);

  const handleSelectSearchItem = (item: SearchableNavItem) => {
    navigate(item.path);
    setSearchText('');
    setSearchOpen(false);
  };

  const currentPkg: ErpPackageId = (selectedCompany?.packageType as ErpPackageId) || 'COMPLETE';
  const pkgMeta = ERP_PACKAGES[currentPkg] || ERP_PACKAGES.COMPLETE;

  // Real Enterprise Notifications matching the ERP context
  const [notifications, setNotifications] = useState<any[]>([]);
  const seenNotificationIdsRef = React.useRef<Set<string>>(new Set());
  const hasLoadedNotificationsRef = React.useRef(false);
  const refreshNotificationsRef = React.useRef<() => Promise<void> | void>(() => {});

  const playNotificationAlarm = () => {
    try {
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) {
        return;
      }
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const playTone = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.22, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + duration);
      };
      // Pleasant 3-note ascending bell chime (C5 -> E5 -> G5)
      playTone(523.25, now, 0.14);
      playTone(659.25, now + 0.12, 0.14);
      playTone(783.99, now + 0.24, 0.28);
      window.setTimeout(() => {
        void ctx.close().catch(() => {});
      }, 700);
    } catch {
      // Ignore if browser autoplay blocks audio before user interaction
    }
  };

  useEffect(() => {
    const BASE_DELAY_MS = 30_000;
    const MAX_DELAY_MS = 300_000;
    let active = true;
    let inFlight = false;
    let delayMs = BASE_DELAY_MS;
    let timer: number | undefined;

    const scheduleNext = (waitMs: number) => {
      if (!active) return;
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
      timer = window.setTimeout(() => {
        void loadNotifications();
      }, waitMs);
    };

    const loadNotifications = async () => {
      if (!active || inFlight) return;
      const token =
        localStorage.getItem('access_token') ||
        localStorage.getItem('universal_erp_token');
      if (!token) {
        delayMs = BASE_DELAY_MS;
        scheduleNext(delayMs);
        return;
      }

      inFlight = true;
      try {
        const res = await apiClient.get('/notifications');
        const raw = res.data?.data || res.data;
        if (active && Array.isArray(raw)) {
          const hasNewUnread = raw.some(
            (n: any) => !n.isRead && !seenNotificationIdsRef.current.has(n.id),
          );
          raw.forEach((n: any) => seenNotificationIdsRef.current.add(n.id));
          if (hasNewUnread) {
            playNotificationAlarm();
          }
          hasLoadedNotificationsRef.current = true;
          setNotifications(
            raw.map((n: any) => ({
              id: n.id,
              title: n.title,
              desc: n.message,
              time: n.createdAt
                ? new Date(n.createdAt).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZone: 'Asia/Kolkata',
                  })
                : '',
              type: n.type || 'info',
              link: n.link || null,
              read: Boolean(n.isRead),
            })),
          );
        }
        delayMs = BASE_DELAY_MS;
      } catch (err: any) {
        if (!err?.response) {
          delayMs = Math.min(delayMs * 2, MAX_DELAY_MS);
        }
      } finally {
        inFlight = false;
        scheduleNext(delayMs);
      }
    };

    const handleOnline = () => {
      delayMs = BASE_DELAY_MS;
      if (timer !== undefined) {
        window.clearTimeout(timer);
        timer = undefined;
      }
      void loadNotifications();
    };

    refreshNotificationsRef.current = loadNotifications;
    window.addEventListener('online', handleOnline);
    void loadNotifications();

    return () => {
      active = false;
      refreshNotificationsRef.current = () => {};
      window.removeEventListener('online', handleOnline);
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  // Notification Dropdown Panel
  const notificationMenuContent = (
    <div
      style={{
        width: 360,
        backgroundColor: '#FFFFFF',
        borderRadius: 18,
        boxShadow: '0 16px 40px rgba(25, 21, 59, 0.15)',
        border: '1px solid rgba(226, 232, 240, 0.9)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '16px 20px',
          background: 'linear-gradient(135deg, #1F1646 0%, #2D1B69 100%)',
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <BellOutlined style={{ fontSize: 16, color: '#2f5bea' }} />
          <span style={{ fontSize: 15, fontWeight: 800 }}>Notifications</span>
          {unreadCount > 0 && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                backgroundColor: '#EF4444',
                color: '#FFFFFF',
                padding: '1px 7px',
                borderRadius: 10,
              }}
            >
              {unreadCount} new
            </span>
          )}
        </div>
        {/* Notification List Items */}
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            style={{
              background: 'none',
              border: 'none',
              color: '#A5B4FC',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              padding: 0,
            }}
          >
            Mark all read
          </button>
        )}
      </div>

      {/* Notification List Items */}
      <div style={{ maxHeight: 340, overflowY: 'auto', padding: '6px 0' }}>
        {notifications.map((item) => {
          const icon =
            item.type === 'success' ? (
              <CheckCircle2 size={18} color="#10B981" />
            ) : item.type === 'warning' ? (
              <AlertTriangle size={18} color="#F59E0B" />
            ) : item.type === 'urgent' ? (
              <AlertTriangle size={18} color="#EF4444" />
            ) : (
              <Info size={18} color="#6366F1" />
            );

          const iconBg =
            item.type === 'success'
              ? '#ECFDF5'
              : item.type === 'warning'
              ? '#FFFBEB'
              : item.type === 'urgent'
              ? '#FEF2F2'
              : '#EEF2FF';

          return (
            <div
              key={item.id}
              onClick={() => {
                setNotifications((prev) =>
                  prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
                );
                apiClient.patch(`/notifications/${item.id}/read`).catch(() => {});
                if (item.link) {
                  navigate(item.link);
                } else if (
                  item.type === 'EXPENSE_CLAIM_SUBMITTED' ||
                  item.type === 'EXPENSE_CLAIM_APPROVED'
                ) {
                  navigate('/app/dashboard');
                } else if (item.type === 'LEAVE_REQUEST') {
                  navigate('/app/hr/leaves');
                } else if (
                  item.type === 'LEAVE_APPROVED' ||
                  item.type === 'LEAVE_REJECTED' ||
                  item.type === 'COMPANY_HOLIDAY_PUBLISHED' ||
                  item.type === 'LEAVE_QUOTA_UPDATED'
                ) {
                  navigate('/app/employee/leave');
                }
              }}
              style={{
                padding: '12px 18px',
                display: 'flex',
                gap: 12,
                cursor: 'pointer',
                backgroundColor: item.read ? '#FFFFFF' : 'rgba(99, 102, 241, 0.04)',
                borderBottom: '1px solid #F1F5F9',
                transition: 'background 0.2s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
              onMouseLeave={(e) =>
                (e.currentTarget.style.backgroundColor = item.read ? '#FFFFFF' : 'rgba(99, 102, 241, 0.04)')
              }
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  backgroundColor: iconBg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  marginTop: 2,
                }}
              >
                {icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: item.read ? 600 : 800,
                      color: '#0F172A',
                    }}
                  >
                    {item.title}
                  </span>
                  <span style={{ fontSize: 10.5, color: '#94A3B8', fontWeight: 500 }}>{item.time}</span>
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: '#64748B',
                    marginTop: 3,
                    lineHeight: 1.4,
                  }}
                >
                  {item.desc}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div
        style={{
          padding: '10px 18px',
          backgroundColor: '#F8FAFC',
          borderTop: '1px solid #E2E8F0',
          textAlign: 'center',
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: '#6E56CF',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
          }}
          onClick={() => navigate('/app/calendar')}
        >
          View System Calendar & Schedule <ExternalLink size={12} />
        </span>
      </div>
    </div>
  );

  const userMenuItems = [
    {
      key: 'user-info',
      disabled: true,
      label: (
        <div style={{ padding: '8px 6px' }}>
          <div style={{ fontWeight: 800, color: '#181433', fontSize: 14 }}>{user?.name || 'Administrator'}</div>
          <div style={{ fontSize: 12, color: '#7E7A9B' }}>{user?.email}</div>
          <div style={{ marginTop: 6 }}>
            <span
              style={{
                fontSize: 10,
                textTransform: 'uppercase',
                padding: '3px 10px',
                borderRadius: 20,
                backgroundColor: 'rgba(110, 86, 207, 0.12)',
                color: '#6E56CF',
                fontWeight: 800,
                letterSpacing: '0.04em',
              }}
            >
              {user?.role} &bull; {pkgMeta.name}
            </span>
          </div>
        </div>
      ),
    },
    { type: 'divider' as const },
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: ['admin', 'super_admin', 'super admin', 'company_admin', 'company admin'].includes(
        String(user?.role || '').trim().toLowerCase(),
      )
        ? 'Admin Profile'
        : 'My Profile',
      onClick: () =>
        navigate(
          ['admin', 'super_admin', 'super admin', 'company_admin', 'company admin'].includes(
            String(user?.role || '').trim().toLowerCase(),
          )
            ? '/app/profile'
            : '/app/employee/profile',
        ),
    },
    ...(['admin', 'super_admin', 'super admin', 'company_admin', 'company admin'].includes(
      String(user?.role || '').trim().toLowerCase(),
    )
      ? [
          {
            key: 'settings',
            icon: <SettingOutlined />,
            label: 'Company Settings',
            onClick: () => navigate('/app/settings'),
          },
        ]
      : []),
    ...(isSuperAdmin
      ? [
        {
          key: 'superadmin',
          icon: <SafetyCertificateOutlined />,
          label: <span style={{ color: '#6E56CF', fontWeight: 700 }}>Super Admin HQ</span>,
          onClick: () => navigate('/super-admin/dashboard'),
        },
      ]
      : []),
    { type: 'divider' as const },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      danger: true,
      label: 'Sign Out',
      onClick: () => {
        logout();
        window.history.replaceState(null, '', '/login');
        navigate('/login', { replace: true });
      },
    },
  ];

  return (
    <div
      style={{
        padding: '12px 28px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF8FF 100%)',
        borderBottom: '1px solid #ECE6F8',
        boxShadow: '0 4px 20px rgba(84, 33, 168, 0.04)',
        flexWrap: 'nowrap',
        width: '100%',
        boxSizing: 'border-box',
        gap: 16,
        zIndex: 50,
      }}
    >
      {/* 1. Left Greeting Area with Elegant Toggle */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
        <button
          type="button"
          onClick={onToggleCollapse}
          title={collapsed ? 'Expand Menu' : 'Collapse Menu'}
          style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            background: 'linear-gradient(135deg, #F8F5FF 0%, #EDE7FA 100%)',
            border: '1px solid #DCD2F5',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(84, 33, 168, 0.08)',
            color: '#5421A8',
            fontSize: 16,
            flexShrink: 0,
            outline: 'none',
            padding: 0,
            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#F5F2FC';
            e.currentTarget.style.transform = 'translateY(-1px)';
            e.currentTarget.style.borderColor = '#2f5bea';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(84, 33, 168, 0.16)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.borderColor = '#DCD2F5';
            e.currentTarget.style.boxShadow = '0 2px 8px rgba(84, 33, 168, 0.08)';
          }}
        >
          {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
        </button>

        <div style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
          <h1
            className="erp-navbar-welcome"
            style={{
              margin: 0,
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              lineHeight: 1.2,
              whiteSpace: 'nowrap',
              color: '#19153B',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <span style={{ color: '#19153B', fontWeight: 700 }}>Welcome,</span>
            <span
              style={{
                color: '#4338CA',
                fontWeight: 800,
              }}
            >
              {user?.name ? user.name.replace(/\s*\(.*?\)\s*/g, '').split('@')[0].split(' ')[0] : 'Janani'}!
            </span>
          </h1>
        </div>
      </div>

      {/* 2. Right Interactive Controls: Premium Rounded Pill Theme */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
        {/* Search Bar: Clean Rounded Pill */}
        <div ref={searchContainerRef} className="erp-navbar-search-wrap" style={{ position: 'relative', width: 320 }}>
          <button
            type="button"
            className="erp-navbar-search-icon-btn"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label="Open search"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: 6,
              borderRadius: 8,
            }}
          >
            <SearchOutlined style={{ color: '#2f5bea', fontSize: 18 }} />
          </button>
          <div className={mobileSearchOpen ? 'erp-navbar-search-box erp-navbar-search-box--open' : 'erp-navbar-search-box'}>
          <Input
            prefix={<SearchOutlined style={{ color: '#2f5bea', fontSize: 14, marginRight: 6 }} />}
            placeholder="Search features, modules..."
            allowClear
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
              setSearchOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setSearchOpen(false);
                return;
              }
              if (!searchOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
                if (searchResults.length > 0) setSearchOpen(true);
                return;
              }
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (searchResults.length > 0) {
                  setActiveSearchIndex((prev) => (prev + 1) % searchResults.length);
                }
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (searchResults.length > 0) {
                  setActiveSearchIndex((prev) => (prev - 1 + searchResults.length) % searchResults.length);
                }
              } else if (e.key === 'Enter') {
                if (searchResults.length > 0) {
                  e.preventDefault();
                  const target = searchResults[activeSearchIndex] ?? searchResults[0];
                  handleSelectSearchItem(target);
                }
              }
            }}
            style={{
              width: '100%',
              borderRadius: 20,
              backgroundColor: '#FFFFFF',
              height: 38,
              border: '1px solid #E2D9F3',
              fontSize: 12,
              fontWeight: 500,
              paddingLeft: 14,
              color: '#1E1035',
              boxShadow: '0 2px 10px rgba(84, 33, 168, 0.05)',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
            onFocus={(e) => {
              if (searchText.trim()) setSearchOpen(true);
              e.currentTarget.style.borderColor = '#2f5bea';
              e.currentTarget.style.boxShadow = '0 0 0 3px rgba(117, 68, 214, 0.12)';
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = '#E2D9F3';
              e.currentTarget.style.boxShadow = '0 2px 10px rgba(84, 33, 168, 0.05)';
            }}
          />
          {searchOpen && searchText.trim().length > 0 && (
            <div
              style={{
                position: 'absolute',
                top: 44,
                left: 0,
                width: 360,
                maxHeight: 340,
                overflowY: 'auto',
                backgroundColor: '#FFFFFF',
                borderRadius: 12,
                border: '1px solid #E2D9F3',
                boxShadow: '0 12px 32px rgba(25, 21, 59, 0.14)',
                zIndex: 1200,
                padding: 6,
              }}
            >
              {searchResults.length > 0 ? (
                searchResults.map((item, idx) => {
                  const isActive = idx === activeSearchIndex;
                  return (
                    <div
                      key={item.key}
                      onMouseDown={(ev) => {
                        ev.preventDefault();
                        handleSelectSearchItem(item);
                      }}
                      onMouseEnter={() => setActiveSearchIndex(idx)}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        padding: '8px 10px',
                        borderRadius: 8,
                        cursor: 'pointer',
                        backgroundColor: isActive ? '#F3EEFF' : 'transparent',
                      }}
                    >
                      <span style={{ fontWeight: 600, fontSize: 13, color: '#181433' }}>
                        {item.label}
                      </span>
                      <span style={{ fontSize: 11, color: '#8F8BA8', textAlign: 'right' }}>
                        {item.parentModule}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div
                  style={{
                    padding: '12px 10px',
                    textAlign: 'center',
                    fontSize: 12.5,
                    color: '#8F8BA8',
                  }}
                >
                  No results found
                </div>
              )}
            </div>
          )}
          </div>
        </div>
        {/* Notification List Items */}

        {/* Business Type & ERP Mode Switcher (Retail, Wholesale, IT Sales, Manufacturing, Complete) */}

        {/* Company Switcher Pill */}

        {/* Logged-in Role Pill */}
        <div className="erp-navbar-role-pill" style={{ display: 'flex', alignItems: 'center', gap: 6, height: 36, borderRadius: 20, background: 'linear-gradient(135deg, #F8F5FF 0%, #F1ECFA 100%)', border: '1px solid #DDD1F5', padding: '0 14px', boxShadow: '0 2px 8px rgba(109, 40, 217, 0.08)' }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: '#64748B' }}>Role:</span>
          <span style={{ fontWeight: 700, fontSize: 13, color: '#0b1b3f' }}>
            {String(user?.role || 'Employee').replace(/_/g, ' ')}
          </span>
        </div>
        {/* Divider */}
        <div style={{ width: 1, height: 20, backgroundColor: '#E2E8F0', margin: '0 2px' }} />

        {/* Theme Button */}

        {/* Notifications Button */}
        <Dropdown
          popupRender={() => notificationMenuContent}
          trigger={['click']}
          placement="bottomRight"
          onOpenChange={(open) => {
            if (open) void refreshNotificationsRef.current();
          }}
        >
          <div style={{ display: 'inline-block' }}>
            <Badge
              count={unreadCount}
              offset={[-4, 4]}
              styles={{
                indicator: {
                  backgroundColor: '#EF4444',
                  fontWeight: 800,
                  fontSize: 10.5,
                  boxShadow: '0 2px 6px rgba(239, 68, 68, 0.4)',
                },
              }}
            >
              <div
                title="System Notifications"
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2D9F3',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#5421A8',
                  padding: 0,
                  outline: 'none',
                  boxShadow: '0 2px 10px rgba(84, 33, 168, 0.05)',
                  transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                  flexShrink: 0,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#FAF8FD';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.borderColor = '#2f5bea';
                  e.currentTarget.style.boxShadow = '0 4px 14px rgba(84, 33, 168, 0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#FFFFFF';
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.borderColor = '#E2D9F3';
                  e.currentTarget.style.boxShadow = '0 2px 10px rgba(84, 33, 168, 0.05)';
                }}
              >
                <BellOutlined style={{ fontSize: 16 }} />
              </div>
            </Badge>
          </div>
        </Dropdown>

        {/* User Profile Avatar */}
        <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
          <div
            title={`${user?.name || 'Janani'} (Profile & Settings)`}
            style={{
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              padding: 2,
              borderRadius: 22,
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              flexShrink: 0,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-1px) scale(1.05)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0) scale(1)')}
          >
            <Avatar
              size={38}
              style={{
                background: 'linear-gradient(135deg, #2f5bea 0%, #1d4ed8 100%)',
                fontWeight: 900,
                fontSize: 15,
                boxShadow: '0 4px 14px rgba(84, 33, 168, 0.35)',
                color: '#FFFFFF',
                border: '2px solid #FFFFFF',
              }}
            >
              {user?.name?.charAt(0) || 'J'}
            </Avatar>
          </div>
        </Dropdown>
      </div>
    </div>
  );
};
