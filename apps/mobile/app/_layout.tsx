import { Stack } from 'expo-router';
import { useEffect } from 'react';
import * as Crypto from 'expo-crypto';
import { setUUIDGenerator } from '@fordevreason/shared';
import { requestNotificationPermissions } from '../src/features/notifications';
import { AlertProvider } from '../src/shared/contexts/AlertContext';
import { useFakeDataPrompt } from '../src/dev-utils/useFakeDataPrompt';


// Configure UUID generator for the shared package
setUUIDGenerator(() => Crypto.randomUUID());

export default function RootLayout() {
  // Prompt for fake data population in development mode
  useFakeDataPrompt();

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
