import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Result, Button, Typography } from 'antd';

const { Paragraph, Text } = Typography;

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error caught by ErrorBoundary:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleAutoRecoverAndReload = () => {
    try {
      // Clear oversized demo/temporary caches that might trigger browser quota or parse errors
      const essentialKeys = ['universal_erp_user_v2', 'universal_erp_company_id_v2'];
      Object.keys(localStorage).forEach((k) => {
        if (!essentialKeys.includes(k) && (k.startsWith('erp_') || k.startsWith('temp_'))) {
          localStorage.removeItem(k);
        }
      });
    } catch {}
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      const errorMsg = this.state.error?.message || 'Unknown runtime error';

      return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh', padding: 24, background: '#F8FAFC' }}>
          <div style={{ maxWidth: 640, width: '100%', background: '#FFFFFF', padding: 32, borderRadius: 16, boxShadow: '0 4px 20px rgba(0,0,0,0.06)' }}>
            <Result
              status="warning"
              title="Application Restored & Protected"
              subTitle="A runtime exception occurred in the view. You can continue or refresh cache to restore normal display."
              extra={
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                    <Button
                      type="primary"
                      size="large"
                      style={{ backgroundColor: '#4F46E5', borderRadius: 8, fontWeight: 700 }}
                      onClick={() => {
                        this.setState({ hasError: false, error: undefined, errorInfo: undefined });
                      }}
                    >
                      Continue to Application
                    </Button>
                    <Button
                      size="large"
                      style={{ borderRadius: 8, fontWeight: 600 }}
                      onClick={this.handleAutoRecoverAndReload}
                    >
                      Clear Cache & Reload
                    </Button>
                    <Button
                      size="large"
                      danger
                      onClick={() => {
                        try {
                          localStorage.clear();
                        } catch {}
                        window.location.href = '/app/dashboard';
                      }}
                    >
                      Reset All & Go to Dashboard
                    </Button>
                  </div>

                  {/* Collapsible Error Diagnosis Details */}
                  {this.state.error && (
                    <div style={{ textAlign: 'left', background: '#F1F5F9', padding: 16, borderRadius: 8, marginTop: 8 }}>
                      <Text strong style={{ color: '#DC2626', fontSize: 13 }}>
                        Diagnostics: {errorMsg}
                      </Text>
                      {this.state.error.stack && (
                        <Paragraph
                          ellipsis={{ rows: 3, expandable: true, symbol: 'View Details' }}
                          style={{ fontSize: 11, fontFamily: 'monospace', color: '#64748B', marginTop: 8, whiteSpace: 'pre-wrap' }}
                        >
                          {this.state.error.stack}
                        </Paragraph>
                      )}
                    </div>
                  )}
                </div>
              }
            />
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

