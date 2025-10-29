import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import SpacesItemsListPage from './src/pages/spaces-items-list';
import { requestNotificationPermissions } from './src/features/notifications';

export default function App() {
  useEffect(() => {
    // Request notification permissions on app start
    requestNotificationPermissions().catch((error) => {
      console.error('Failed to request notification permissions:', error);
    });
  }, []);

  return (
    <>
      <SpacesItemsListPage />
      <StatusBar style="auto" />
    </>
  );
}
