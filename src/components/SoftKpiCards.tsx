import React from 'react';
import { Card, Col, Row, Skeleton } from 'antd';

export interface SoftKpiCardItem {
  key?: string;
  title: string;
  value: React.ReactNode;
  subtitle?: React.ReactNode;
  icon: React.ComponentType<{ size?: number }>;
  colorIndex?: number;
}

const CARD_THEMES = [
  {
    bg: 'linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%)',
    iconBg: '#6366F1',
  },
  {
    bg: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
    iconBg: '#10B981',
  },
  {
    bg: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
    iconBg: '#F59E0B',
  },
  {
    bg: 'linear-gradient(135deg, #FFF1F2 0%, #FFE4E6 100%)',
    iconBg: '#F43F5E',
  },
] as const;

export const SoftKpiCards: React.FC<{
  items: SoftKpiCardItem[];
  loading?: boolean;
  style?: React.CSSProperties;
}> = ({ items, loading = false, style }) => (
  <Row gutter={[14, 14]} style={{ marginBottom: 16, ...style }}>
    {items.map((item, idx) => {
      const theme = CARD_THEMES[(item.colorIndex ?? idx) % CARD_THEMES.length];
      const IconComp = item.icon;
      return (
        <Col xs={24} sm={12} lg={6} key={item.key || item.title}>
          <Card
            variant="borderless"
            style={{
              borderRadius: 14,
              background: theme.bg,
              height: '100%',
              boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
              overflow: 'hidden',
            }}
            styles={{
              body: {
                padding: '14px 16px',
                background: theme.bg,
                borderRadius: 14,
              },
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: theme.iconBg,
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 4px 10px rgba(15, 23, 42, 0.12)',
                }}
              >
                <IconComp size={18} />
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: '#475569',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {item.title}
                </div>
                {loading ? (
                  <div style={{ marginTop: 4 }}>
                    <Skeleton.Input
                      active
                      size="small"
                      style={{ width: 64, height: 22 }}
                    />
                  </div>
                ) : (
                  <div
                    style={{
                      fontSize: 'clamp(15px, 1.3vw, 20px)',
                      fontWeight: 800,
                      color: '#0F172A',
                      lineHeight: 1.2,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.value}
                  </div>
                )}
                {item.subtitle ? (
                  <div
                    style={{
                      fontSize: 10.5,
                      fontWeight: 600,
                      color: '#64748B',
                      marginTop: 2,
                    }}
                  >
                    {item.subtitle}
                  </div>
                ) : null}
              </div>
            </div>
          </Card>
        </Col>
      );
    })}
  </Row>
);
