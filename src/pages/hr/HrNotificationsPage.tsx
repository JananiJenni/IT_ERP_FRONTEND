import React, { useCallback, useEffect, useState } from 'react';
import { App as AntdApp, Badge, Button, Card, List, Space, Tag, Typography } from 'antd';
import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../../services/apiClient';
import '../reports/ReportsAnalyticsPage.css';

const { Text } = Typography;

interface HrNotificationItem {
  id: string;
  source: 'notification' | 'attendance_alert';
  title: string;
  detail: string;
  time: string;
  timestampMs: number;
  read: boolean;
  type: string;
  link?: string | null;
}

function resolveNotificationRoute(item: HrNotificationItem): string {
  if (item.link) return item.link;
  const t = (item.type || '').toLowerCase();
  if (item.source === 'attendance_alert') return '/app/hr/attendance';
  if (t.includes('leave')) return '/app/hr/leaves';
  if (t.includes('permission')) return '/app/hr/attendance';
  if (t.includes('missing') || t.includes('punch') || t.includes('attendance')) return '/app/hr/attendance';
  if (t.includes('holiday')) return '/app/calendar';
  return '/app/hr/dashboard';
}

export const HrNotificationsPage: React.FC = () => {
  const { message } = AntdApp.useApp();
  const navigate = useNavigate();
  const [items, setItems] = useState<HrNotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [alertOffset, setAlertOffset] = useState(0);
  const [hasMoreAlerts, setHasMoreAlerts] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const formatIst = (iso: string) =>
    new Date(iso).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [notifRes, alertRes] = await Promise.all([
        apiClient.get('/notifications').catch(() => ({ data: [] })),
        apiClient.get('/attendance/alerts?limit=20&offset=0').catch(() => ({ data: [] })),
      ]);
      const notifsRaw = Array.isArray(notifRes?.data?.items)
        ? notifRes.data.items
        : Array.isArray(notifRes?.data)
          ? notifRes.data
          : [];
      const alertsRaw = Array.isArray(alertRes?.data) ? alertRes.data : [];

      const mappedNotifs: HrNotificationItem[] = notifsRaw.map((n: any) => ({
        id: String(n.id),
        source: 'notification',
        title: n.title || n.type || 'Notification',
        detail: n.message || n.body || n.description || '',
        time: n.createdAt ? formatIst(n.createdAt) : '',
        timestampMs: n.createdAt ? new Date(n.createdAt).getTime() : 0,
        read: Boolean(n.isRead ?? n.read),
        type: String(n.type || 'SYSTEM'),
        link: n.link || null,
      }));

      const mappedAlerts: HrNotificationItem[] = alertsRaw.map((a: any) => ({
        id: String(a.id),
        source: 'attendance_alert',
        title: a.message || `${a.employeeName || 'Employee'} (${a.action || 'attendance'})`,
        detail: `${a.employeeCode || 'EMP'} • ${String(a.action || '').replace(/_/g, ' ')}`,
        time: a.timestamp ? formatIst(a.timestamp) : '',
        timestampMs: a.timestamp ? new Date(a.timestamp).getTime() : 0,
        read: Array.isArray(a.readBy) && a.readBy.length > 0,
        type: String(a.action || 'attendance'),
        link: '/app/hr/attendance',
      }));

      const merged = [...mappedNotifs, ...mappedAlerts].sort((a, b) => b.timestampMs - a.timestampMs);
      setItems(merged);
      setAlertOffset(alertsRaw.length);
      setHasMoreAlerts(alertsRaw.length >= 20);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMoreAlerts) return;
    setLoadingMore(true);
    try {
      const res = await apiClient.get(`/attendance/alerts?limit=20&offset=${alertOffset}`);
      const alertsRaw = Array.isArray(res?.data) ? res.data : [];
      const mappedAlerts: HrNotificationItem[] = alertsRaw.map((a: any) => ({
        id: String(a.id),
        source: 'attendance_alert',
        title: a.message || `${a.employeeName || 'Employee'} (${a.action || 'attendance'})`,
        detail: `${a.employeeCode || 'EMP'} • ${String(a.action || '').replace(/_/g, ' ')}`,
        time: a.timestamp ? formatIst(a.timestamp) : '',
        timestampMs: a.timestamp ? new Date(a.timestamp).getTime() : 0,
        read: Array.isArray(a.readBy) && a.readBy.length > 0,
        type: String(a.action || 'attendance'),
        link: '/app/hr/attendance',
      }));
      setItems((prev) => {
        const map = new Map<string, HrNotificationItem>();
        for (const it of prev) map.set(`${it.source}:${it.id}`, it);
        for (const it of mappedAlerts) map.set(`${it.source}:${it.id}`, it);
        return Array.from(map.values()).sort((a, b) => b.timestampMs - a.timestampMs);
      });
      setAlertOffset((prev) => prev + alertsRaw.length);
      if (alertsRaw.length < 20) setHasMoreAlerts(false);
    } finally {
      setLoadingMore(false);
    }
  };

  const handleClickItem = async (item: HrNotificationItem) => {
    if (!item.read) {
      setItems((prev) => prev.map((it) => (it.id === item.id && it.source === item.source ? { ...it, read: true } : it)));
      try {
        if (item.source === 'attendance_alert') {
          await apiClient.patch(`/attendance/alerts/${item.id}/read`);
        } else {
          await apiClient.patch(`/notifications/${item.id}/read`);
        }
      } catch {
        // ignore transient errors
      }
    }
    navigate(resolveNotificationRoute(item));
  };

  const handleMarkAllRead = async () => {
    setItems((prev) => prev.map((it) => ({ ...it, read: true })));
    try {
      await Promise.all([
        apiClient.patch('/notifications/read-all').catch(() => undefined),
        apiClient.patch('/attendance/alerts/read-all').catch(() => undefined),
      ]);
      message.success('All notifications marked as read');
    } catch {
      message.error('Failed to mark all as read');
    }
  };

  return (
    <div style={{ padding: '20px 24px' }}>
      <div
        style={{
          background: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 55%, #1E1B4B 100%)',
          borderRadius: 16,
          padding: '22px 26px',
          marginBottom: 18,
          boxShadow: '0 10px 28px rgba(15, 23, 42, 0.16)',
          color: '#FFFFFF',
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: '#93C5FD', marginBottom: 4 }}>
          HR PORTAL / ALERTS
        </div>
        <div style={{ fontSize: 24, fontWeight: 800, lineHeight: 1.2, marginBottom: 4 }}>Notifications</div>
        <div style={{ fontSize: 13.5, color: '#CBD5E1' }}>
          Stay updated on attendance punches, leave approvals, permissions, and company holidays.
        </div>
      </div>
      <Card
        variant="borderless"
        className="reports-panel-card"
        title="Notifications"
        extra={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Button size="small" onClick={handleMarkAllRead}>
              Mark all read
            </Button>
            <Button
              size="small"
              onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/app/dashboard'))}
            >
              Close
            </Button>
          </div>
        }
      >
        <List
          loading={loading}
          dataSource={items}
          locale={{ emptyText: 'No notifications yet' }}
          renderItem={(n) => (
            <List.Item
              onClick={() => handleClickItem(n)}
              style={{
                cursor: 'pointer',
                background: n.read ? 'transparent' : '#F8FAFF',
                padding: '12px 14px',
                borderRadius: 8,
              }}
              extra={<Text type="secondary" style={{ fontSize: 13 }}>{n.time}</Text>}
            >
              <List.Item.Meta
                avatar={
                  <Badge dot={!n.read}>
                    <Bell size={18} color="#1e3a8a" />
                  </Badge>
                }
                title={<Text strong={!n.read}>{n.title}</Text>}
                description={n.detail}
              />
            </List.Item>
          )}
        />
        {hasMoreAlerts && (
          <div style={{ textAlign: 'center', marginTop: 12 }}>
            <Button size="small" type="link" loading={loadingMore} onClick={handleLoadMore}>
              Load more
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
};

export default HrNotificationsPage;
