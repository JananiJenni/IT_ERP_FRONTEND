import React, { useState, useEffect } from 'react';
import { Layout, Drawer } from 'antd';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { Footer } from './Footer';
import { useAuth } from '../context/AuthContext';

const { Content } = Layout;

export const MainLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth <= 768;
    }
    return false;
  });
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const { selectedCompany } = useAuth();
  const location = useLocation();

  const isPosKiosk = location.pathname.startsWith('/app/sales/pos');
  const packageType = (selectedCompany?.packageType as any) || 'COMPLETE';

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 768;
      setIsMobile(mobile);
      if (!mobile) {
        setMobileDrawerOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // When mobile user navigates to another page, auto close drawer
  useEffect(() => {
    if (isMobile) {
      setMobileDrawerOpen(false);
    }
  }, [location.pathname, isMobile]);

  const handleToggle = () => {
    if (isMobile) {
      setMobileDrawerOpen((prev) => !prev);
    } else {
      setCollapsed((prev) => !prev);
    }
  };

  return (
    <Layout
      style={{
        height: '100vh',
        maxHeight: '100vh',
        overflow: 'hidden',
        backgroundColor: '#FFFFFF',
        display: 'flex',
        flexDirection: 'row',
        width: '100vw',
      }}
    >
      {/* Desktop Sider (Hidden on Mobile) */}
      {!isMobile && (
        <Sidebar
          collapsed={collapsed}
          packageType={packageType}
          companyName={selectedCompany?.name || 'Company ERP'}
          companyCode={selectedCompany?.code || 'ERP'}
        />
      )}

      {/* Mobile Drawer: Holds the EXACT full Sidebar with ALL its menus and content intact */}
      {isMobile && (
        <Drawer
          placement="left"
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          maskClosable
          closable={false}
          styles={{
            body: {
              padding: 0,
              height: '100%',
              overflow: 'hidden',
              backgroundColor: '#0b1b3f',
            },
            header: { display: 'none' },
          }}
          size={260}
          style={{ padding: 0 }}
        >
          <Sidebar
            collapsed={false}
            packageType={packageType}
            companyName={selectedCompany?.name || 'Company ERP'}
            companyCode={selectedCompany?.code || 'ERP'}
            onMobileClose={() => setMobileDrawerOpen(false)}
          />
        </Drawer>
      )}

      {/* Main Content Area */}
      <Layout
        style={{
          height: '100vh',
          maxHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          flex: 1,
          minWidth: 0,
          backgroundColor: '#FFFFFF',
        }}
      >
        <Navbar
          collapsed={isMobile ? !mobileDrawerOpen : collapsed}
          onToggleCollapse={handleToggle}
        />
        <Content
          style={{
            padding: isPosKiosk ? '0' : (isMobile ? '12px 12px 0' : '20px 24px 0'),
            overflowY: isPosKiosk ? 'hidden' : 'auto',
            overflowX: 'hidden',
            flex: 1,
            minHeight: 0,
            backgroundColor: isPosKiosk ? '#F6F7FB' : '#FFFFFF',
            display: isPosKiosk ? 'flex' : 'block',
            flexDirection: 'column',
          }}
        >
          <div style={{ maxWidth: '100%', minWidth: 0, overflowX: 'hidden', flex: isPosKiosk ? 1 : 'none', height: isPosKiosk ? '100%' : 'auto', display: isPosKiosk ? 'flex' : 'block', flexDirection: 'column' }}>
            <Outlet />
          </div>
        </Content>
        {!isPosKiosk && <Footer companyName={selectedCompany?.name} />}
      </Layout>
    </Layout>
  );
};
