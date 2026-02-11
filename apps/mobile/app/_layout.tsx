import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import * as Crypto from 'expo-crypto';
import { setUUIDGenerator } from '@fordevreason/shared';
import { requestNotificationPermissions } from '../src/features/notifications';
import { AlertProvider } from '../src/shared/contexts/AlertContext';
import { AuthProvider, useAuth } from '../src/features/auth';
import { useFakeDataPrompt } from '../src/dev-utils/useFakeDataPrompt';

// Configure UUID generator for the shared package
setUUIDGenerator(() => Crypto.randomUUID());

function AuthGate() {
  const { status } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (status === 'loading') return;

    const onLoginScreen = segments[0] === 'login';

    if (status === 'unauthenticated' && !onLoginScreen) {
      router.replace('/login');
    } else if (status === 'authenticated' && onLoginScreen) {
      router.replace('/');
    }
  }, [status, segments]);

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f5f5f5' }}>
        <ActivityIndicator size="large" color="#2196F3" />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="login" options={{ headerShown: false }} />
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
  );
}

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
    <AuthProvider>
      <AlertProvider>
        <AuthGate />
      </AlertProvider>
    </AuthProvider>
  );
}
