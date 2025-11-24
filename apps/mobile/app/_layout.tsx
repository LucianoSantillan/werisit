import { Stack } from 'expo-router';
import { useEffect } from 'react';
import * as Crypto from 'expo-crypto';
import { setUUIDGenerator } from '@fordevreason/shared';
import { requestNotificationPermissions } from '../src/features/notifications';
import { AlertProvider } from '../src/shared/contexts/AlertContext';

// Configure UUID generator for the shared package
setUUIDGenerator(() => Crypto.randomUUID());

export default function RootLayout() {
  useEffect(() => {
    // Request notification permissions on app start
    requestNotificationPermissions().catch((error) => {
      console.error('Failed to request notification permissions:', error);
    });
  }, []);

  return (
    <AlertProvider>
      <Stack
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen
          name="item-form"
          options={{
            headerShown: true,
            title: 'Item',
            presentation: 'card',
          }}
        />
      </Stack>
    </AlertProvider>
  );
}
