import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider, App as AntdApp } from 'antd';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { SupplierPurchaseProvider } from './context/SupplierPurchaseContext';
import { TaxProvider } from './context/TaxContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AppRoutes } from './routes';
import { antdTheme } from './theme/antdTheme';
import './theme/global.css';

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <ConfigProvider theme={antdTheme}>
        <AntdApp>
          <AuthProvider>
            <NotificationProvider>
              <SupplierPurchaseProvider>
                <TaxProvider>
                  <BrowserRouter>
                    <AppRoutes />
                  </BrowserRouter>
                </TaxProvider>
              </SupplierPurchaseProvider>
            </NotificationProvider>
          </AuthProvider>
        </AntdApp>
      </ConfigProvider>
    </ErrorBoundary>
  );
};

export default App;
