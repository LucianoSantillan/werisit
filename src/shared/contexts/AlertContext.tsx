import React, { createContext, useContext, useState, ReactNode, useRef } from 'react';
import { FloatingAlert } from '../components/FloatingAlert';

interface AlertConfig {
  message: string;
  actionText: string;
  onAction: () => void;
}

interface QueuedAlertConfig {
  message: string;
  actionText: string;
  data?: any; // Additional data to pass along
}

interface AlertContextType {
  showAlert: (config: AlertConfig) => void;
  hideAlert: () => void;
  queueAlert: (config: QueuedAlertConfig) => void;
  getQueuedAlert: () => QueuedAlertConfig | null;
  clearQueuedAlert: () => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

export function AlertProvider({ children }: { children: ReactNode }) {
  const [alertConfig, setAlertConfig] = useState<AlertConfig | null>(null);
  const [visible, setVisible] = useState(false);
  const queuedAlertRef = useRef<QueuedAlertConfig | null>(null);

  const showAlert = (config: AlertConfig) => {
    setAlertConfig(config);
    setVisible(true);
  };

  const queueAlert = (config: QueuedAlertConfig) => {
    queuedAlertRef.current = config;
  };

  const getQueuedAlert = () => {
    return queuedAlertRef.current;
  };

  const clearQueuedAlert = () => {
    queuedAlertRef.current = null;
  };

  const hideAlert = () => {
    setVisible(false);
    // Clear config after animation completes
    setTimeout(() => {
      setAlertConfig(null);
    }, 300);
  };

  return (
    <AlertContext.Provider value={{ showAlert, hideAlert, queueAlert, getQueuedAlert, clearQueuedAlert }}>
      {children}
      {alertConfig && (
        <FloatingAlert
          message={alertConfig.message}
          actionText={alertConfig.actionText}
          onAction={alertConfig.onAction}
          onDismiss={hideAlert}
          visible={visible}
        />
      )}
    </AlertContext.Provider>
  );
}

export function useAlert() {
  const context = useContext(AlertContext);
  if (context === undefined) {
    throw new Error('useAlert must be used within an AlertProvider');
  }
  return context;
}
