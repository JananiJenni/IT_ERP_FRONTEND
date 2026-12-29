import React from 'react';
import { Tooltip } from 'antd';

export interface UserNameWithRoleProps {
  name?: string | null;
  role?: string | null;
  designation?: string | null;
  subText?: string | null;
  align?: 'left' | 'right' | 'center';
  compact?: boolean;
  nameColor?: string;
  maxWidth?: number | string;
}

export function formatRoleLabel(role?: string | null): string {
  const raw = String(role || '').trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (!raw) return '';
  if (raw === 'SUPER_ADMIN' || raw === 'SUPERADMIN' || raw === 'COMPANY_ADMIN' || raw === 'ADMIN') return 'ADMIN';
  if (raw === 'HR_MANAGER') return 'HR MANAGER';
  if (raw === 'HR') return 'HR';
  if (raw === 'MANAGER' || raw === 'PROJECT_MANAGER') return 'MANAGER';
  if (raw === 'FINANCE_MANAGER') return 'FINANCE MANAGER';
  if (raw === 'FINANCE') return 'FINANCE';
  if (raw === 'EMPLOYEE') return 'EMPLOYEE';
  return raw.replace(/_/g, ' ');
}

export const UserNameWithRole: React.FC<UserNameWithRoleProps> = ({
  name,
  role,
  designation,
  subText,
  align = 'left',
  compact = false,
  nameColor = '#0F172A',
  maxWidth = 180,
}) => {
  const displayName = String(name || '—').trim() || '—';
  const roleLabel = formatRoleLabel(role);
  const badgeText = roleLabel || String(designation || '').trim() || '';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: align === 'right' ? 'flex-end' : align === 'center' ? 'center' : 'flex-start',
        lineHeight: 1.2,
        minWidth: 0,
        maxWidth,
      }}
    >
      <Tooltip title={displayName}>
        <span
          style={{
            fontWeight: 700,
            fontSize: compact ? 13 : 13.5,
            color: nameColor,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: '100%',
            display: 'block',
          }}
        >
          {displayName}
        </span>
      </Tooltip>
      {(badgeText || subText) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            marginTop: 2,
            flexWrap: 'nowrap',
            maxWidth: '100%',
          }}
        >
          {badgeText && (
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                color: '#4F46E5',
                background: '#EEF2FF',
                border: '1px solid #C7D2FE',
                borderRadius: 4,
                padding: '1px 5px',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '100%',
              }}
            >
              {badgeText}
            </span>
          )}
          {subText && (
            <span
              style={{
                fontSize: 11,
                color: '#64748B',
                whiteSpace: 'nowrap',
              }}
            >
              {subText}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default UserNameWithRole;
