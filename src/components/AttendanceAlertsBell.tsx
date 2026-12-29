import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Button, Dropdown, Empty, notification, Tag, Typography } from 'antd';
import { Bell, CheckCheck, Clock, Coffee, LogIn, LogOut, Utensils } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';

const { Text } = Typography;

export interface AttendanceAlertItem {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  action: string;
  message: string;
  isLate?: boolean;
  timestamp: string;
  readBy: string[];
}

const ACTION_META: Record<string, { color: string; bg: string; icon: React.ReactNode }> = {
  punch_in: { color: '#15803D', bg: '#DCFCE7', icon: <LogIn size={14} /> },
  punch_out: { color: '#1D4ED8', bg: '#DBEAFE', icon: <LogOut size={14} /> },
  break_start: { color: '#B45309', bg: '#FEF3C7', icon: <Coffee size={14} /> },
  break_end: { color: '#B45309', bg: '#FEF3C7', icon: <Coffee size={14} /> },
  lunch_start: { color: '#B45309', bg: '#FEF3C7', icon: <Utensils size={14} /> },
  lunch_end: { color: '#B45309', bg: '#FEF3C7', icon: <Utensils size={14} /> },
  ot_in: { color: '#7E22CE', bg: '#F3E8FF', icon: <Clock size={14} /> },
  ot_out: { color: '#7E22CE', bg: '#F3E8FF', icon: <Clock size={14} /> },
};

export const AttendanceAlertsBell: React.FC = () => {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<AttendanceAlertItem[]>([]);
  const [open, setOpen] = useState(false);
  const reconnectTimer = useRef<number | null>(null);

  const roleUpper = String(user?.role || '').toUpperCase().replace(/[\s-]+/g, '_');
  const isHrOrAdmin = ['SUPER_ADMIN', 'SUPERADMIN', 'ADMIN', 'HR_MANAGER', 'HR'].includes(roleUpper);

  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const mergeUniqueAlerts = (prev: AttendanceAlertItem[], incoming: AttendanceAlertItem[]) => {
    const map = new Map<string, AttendanceAlertItem>();
    for (const a of prev) map.set(a.id, a);
    for (const a of incoming) map.set(a.id, a);
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
  };

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const res = await apiClient.get<AttendanceAlertItem[]>(
        `/attendance/alerts?limit=20&offset=${alerts.length}`,
      );
      const list = Array.isArray(res.data) ? res.data : (res.data as any)?.data || [];
      if (Array.isArray(list)) {
        setAlerts((prev) => mergeUniqueAlerts(prev, list));
        if (list.length < 20) setHasMore(false);
      } else {
        setHasMore(false);
      }
    } catch {
      // ignore
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    if (!isHrOrAdmin || !user?.id) return;
    let active = true;

    const loadInitial = async () => {
      try {
        const res = await apiClient.get<AttendanceAlertItem[]>('/attendance/alerts?limit=20&offset=0');
        const list = Array.isArray(res.data) ? res.data : (res.data as any)?.data || [];
        if (active && Array.isArray(list)) {
          setAlerts(list);
          setHasMore(list.length >= 20);
        }
      } catch {
        // ignore
      }
    };
    loadInitial();

    const controller = new AbortController();
    const connectSse = async () => {
      const token =
        localStorage.getItem('access_token') ||
        localStorage.getItem('universal_erp_token') ||
        localStorage.getItem('erp_access_token') ||
        localStorage.getItem('accessToken') ||
        '';
      if (!token || !active) return;
      try {
        const base = (apiClient.defaults.baseURL || '').replace(/\/$/, '');
        if (!base) return;
        const resp = await fetch(`${base}/attendance/alerts/stream`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (!resp.ok || !resp.body) throw new Error('SSE failed');
        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (active) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split('\n\n');
          buffer = parts.pop() || '';
          for (const part of parts) {
            const dataLine = part
              .split('\n')
              .find((l) => l.startsWith('data:'));
            if (!dataLine) continue;
            try {
              const evt: AttendanceAlertItem = JSON.parse(dataLine.slice(5).trim());
              setAlerts((prev) => [evt, ...prev.filter((a) => a.id !== evt.id)]);
              const meta = ACTION_META[evt.action] || ACTION_META.punch_in;
              const timeStr = new Date(evt.timestamp).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
              });
              notification.open({
                message: (
                  <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                    <span style={{ color: meta.color }}>{meta.icon}</span>
                    <span>{evt.message}</span>
                  </div>
                ),
                description: `${evt.employeeCode} • ${timeStr}`,
                placement: 'topRight',
                duration: 5,
              });
            } catch {
              // ignore malformed SSE chunk
            }
          }
        }
      } catch {
        if (active) {
          reconnectTimer.current = window.setTimeout(connectSse, 4000);
        }
      }
    };
    connectSse();

    return () => {
      active = false;
      controller.abort();
      if (reconnectTimer.current) window.clearTimeout(reconnectTimer.current);
    };
  }, [isHrOrAdmin, user?.id]);

  const unreadCount = useMemo(() => {
    if (!user?.id) return 0;
    return alerts.filter((a) => !a.readBy?.includes(user.id)).length;
  }, [alerts, user?.id]);

  const grouped = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const today: AttendanceAlertItem[] = [];
    const earlier: AttendanceAlertItem[] = [];
    for (const a of alerts) {
      if (String(a.timestamp).slice(0, 10) === todayStr) today.push(a);
      else earlier.push(a);
    }
    return { today, earlier };
  }, [alerts]);

  if (!isHrOrAdmin) return null;

  const markRead = async (id: string) => {
    if (!user?.id) return;
    setAlerts((prev) =>
      prev.map((a) => (a.id === id && !a.readBy.includes(user.id) ? { ...a, readBy: [...a.readBy, user.id] } : a)),
    );
    try {
      await apiClient.patch(`/attendance/alerts/${id}/read`);
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    if (!user?.id) return;
    setAlerts((prev) =>
      prev.map((a) => (a.readBy.includes(user.id) ? a : { ...a, readBy: [...a.readBy, user.id] })),
    );
    try {
      await apiClient.patch('/attendance/alerts/read-all');
    } catch {
      // ignore
    }
  };

  const renderRow = (a: AttendanceAlertItem) => {
    const isUnread = user?.id ? !a.readBy?.includes(user.id) : false;
    const meta = ACTION_META[a.action] || ACTION_META.punch_in;
    const initials = (a.employeeName || 'E')
      .split(/\s+/)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    const alertDate = new Date(a.timestamp);
    const istTodayKey = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const istAlertKey = alertDate.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const timeOnly = alertDate.toLocaleTimeString('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const datePart = alertDate.toLocaleDateString('en-GB', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
    });
    const timeStr = istAlertKey === istTodayKey ? timeOnly : `${datePart}, ${timeOnly}`;
    return (
      <div
        key={a.id}
        role="button"
        tabIndex={0}
        onClick={() => markRead(a.id)}
        onKeyDown={(e) => e.key === 'Enter' && markRead(a.id)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 12px',
          borderRadius: 10,
          cursor: 'pointer',
          background: isUnread ? '#F8FAFF' : 'transparent',
          borderBottom: '1px solid #F1F5F9',
        }}
      >
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: '50%',
            background: meta.bg,
            color: meta.color,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: 12,
            flexShrink: 0,
          }}
        >
          {initials}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Text strong={isUnread} style={{ fontSize: 13, color: '#0F172A' }}>
              {a.message}
            </Text>
            {a.isLate && <Tag color="red" style={{ margin: 0, fontSize: 10 }}>Late</Tag>}
          </div>
          <div style={{ fontSize: 11.5, color: '#64748B' }}>
            {a.employeeCode} • {timeStr}
          </div>
        </div>
        {isUnread && (
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: '#1D4ED8',
              flexShrink: 0,
            }}
          />
        )}
      </div>
    );
  };

  const panel = (
    <div
      style={{
        width: 360,
        maxHeight: 440,
        overflowY: 'auto',
        background: '#FFFFFF',
        borderRadius: 14,
        boxShadow: '0 12px 32px rgba(15, 23, 42, 0.14)',
        border: '1px solid #E2E8F0',
        padding: 12,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingBottom: 10,
          borderBottom: '1px solid #E2E8F0',
          marginBottom: 8,
        }}
      >
        <Text strong style={{ fontSize: 14, color: '#0F172A' }}>
          Attendance Alerts
        </Text>
        {unreadCount > 0 && (
          <Button type="link" size="small" icon={<CheckCheck size={14} />} onClick={markAllRead}>
            Mark all as read
          </Button>
        )}
      </div>
      {alerts.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No attendance alerts yet" />
      ) : (
        <div>
          {grouped.today.length > 0 && (
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', padding: '4px 8px' }}>
                TODAY
              </div>
              {grouped.today.map(renderRow)}
            </div>
          )}
          {grouped.earlier.length > 0 && (
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', padding: '8px 8px 4px' }}>
                EARLIER
              </div>
              {grouped.earlier.map(renderRow)}
            </div>
          )}
          {hasMore && (
            <div style={{ textAlign: 'center', padding: '8px 0 4px' }}>
              <Button size="small" type="link" loading={loadingMore} onClick={handleLoadMore}>
                Load more
              </Button>
            </div>
          )}
          <div style={{ textAlign: 'center', borderTop: '1px solid #F1F5F9', paddingTop: 6, marginTop: 4 }}>
            <a href="/app/hr/notifications" style={{ fontSize: 12, fontWeight: 600 }}>
              View all notifications
            </a>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <Dropdown
      open={open}
      onOpenChange={setOpen}
      popupRender={() => panel}
      trigger={['click']}
      placement="bottomRight"
    >
      <button
        type="button"
        aria-label="Attendance alerts"
        style={{
          background: '#F1F5F9',
          border: '1px solid #E2E8F0',
          borderRadius: 10,
          width: 38,
          height: 38,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
        }}
      >
        <Badge count={unreadCount} size="small">
          <Bell size={18} color="#0F172A" />
        </Badge>
      </button>
    </Dropdown>
  );
};
