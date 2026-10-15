import React, { createContext, useContext, useState, ReactNode, useRef } from 'react';
import { FloatingAlert } from '../components/FloatingAlert';

export interface AlertConfig {
  message: string;
  actionText: string;
  onAction: () => void;
  /** Auto-dismiss time in ms (FloatingAlert default when omitted). */
  duration?: number;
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
  // Bumped on every showAlert so a new alert remounts FloatingAlert (fresh timer, old action dropped)
  const [alertKey, setAlertKey] = useState(0);
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queuedAlertRef = useRef<QueuedAlertConfig | null>(null);

  const showAlert = (config: AlertConfig) => {
    // A pending hide of the previous alert must not clear this one
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
    setAlertConfig(config);
    setAlertKey(key => key + 1);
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
    hideTimeoutRef.current = setTimeout(() => {
      hideTimeoutRef.current = null;
      setAlertConfig(null);
    }, 300);
  };

  return (
    <AlertContext.Provider value={{ showAlert, hideAlert, queueAlert, getQueuedAlert, clearQueuedAlert }}>
      {children}
      {alertConfig && (
        <FloatingAlert
          key={alertKey}
          message={alertConfig.message}
          actionText={alertConfig.actionText}
          onAction={alertConfig.onAction}
          onDismiss={hideAlert}
          visible={visible}
          duration={alertConfig.duration}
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
