import React, { createContext, useContext } from 'react';
import { message } from 'antd';

interface NotificationContextType {
  success: (msg: string) => void;
  error: (msg: string) => void;
  info: (msg: string) => void;
  warning: (msg: string) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [messageApi, contextHolder] = message.useMessage();

  const success = (msg: string) => {
    void messageApi.success(msg);
  };
  const error = (msg: string) => {
    void messageApi.error(msg);
  };
  const info = (msg: string) => {
    void messageApi.info(msg);
  };
  const warning = (msg: string) => {
    void messageApi.warning(msg);
  };

  return (
    <NotificationContext.Provider value={{ success, error, info, warning }}>
      {contextHolder}
      {children}
    </NotificationContext.Provider>
  );
};

export const useAppNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useAppNotification must be used within NotificationProvider');
  return context;
};
