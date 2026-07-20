// Initialize Sentry first (expo-router/entry does not run index.ts, so we load it here)
import '../config/sentry';

import { Stack, useRouter, useSegments } from 'expo-router';
import React, { Component, useEffect, useState } from 'react';
import { ActivityIndicator, Text, View, TouchableOpacity, StyleSheet } from 'react-native';
import * as Crypto from 'expo-crypto';
import * as Sentry from '@sentry/react-native';
import { setUUIDGenerator } from '../src/entities';
import { requestNotificationPermissions } from '../src/features/notifications';
import { log } from '../src/shared/lib/error-logging';
import { AlertProvider } from '../src/shared/contexts/AlertContext';
import { AuthProvider, useAuth } from '../src/features/auth';
import { HouseholdProvider, useHousehold } from '../src/features/household';
import { SubscriptionProvider } from '../src/features/subscription';
import { FirestoreSync } from '../src/features/sync/FirestoreSync';
import { useFakeDataPrompt } from '../src/dev-utils/useFakeDataPrompt';

// Configure UUID generator for the shared package
setUUIDGenerator(() => Crypto.randomUUID());

/** Catches React errors so they appear in logcat and Sentry instead of closing the app */
class RootErrorBoundary extends Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    log.error(error, '[RootLayout] Error boundary', { extra: { componentStack: errorInfo.componentStack } });
  }

  render() {
    if (this.state.error) {
      return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#f5f5f5' }}>
          <Text style={{ color: '#c00', textAlign: 'center' }}>Something went wrong. Check logcat or Sentry.</Text>
          <Text style={{ marginTop: 8, fontSize: 12, color: '#666' }}>{this.state.error.message}</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

function HeaderLogoutButton() {
  const { signOut } = useAuth();
  const [loading, setLoading] = useState(false);
  const handlePress = async () => {
    setLoading(true);
    try {
      await signOut();
    } finally {
      setLoading(false);
    }
  };
  return (
    <TouchableOpacity onPress={handlePress} disabled={loading} style={headerStyles.button}>
      {loading ? (
        <ActivityIndicator size="small" color="#2196F3" />
      ) : (
        <Text style={headerStyles.buttonText}>Log out</Text>
      )}
    </TouchableOpacity>
  );
}

const headerStyles = StyleSheet.create({
  button: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
  },
  buttonText: {
    color: '#2196F3',
    fontSize: 16,
  },
});

function AppGate() {
  const { status: authStatus } = useAuth();
  const { status: householdStatus } = useHousehold();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    // Wait for auth to resolve
    if (authStatus === 'loading') return;

    const onLoginScreen = segments[0] === 'login';
    const onHouseholdScreen = segments[0] === 'household';

    // Priority 1: Not authenticated → login
    if (authStatus === 'unauthenticated') {
      if (!onLoginScreen) router.replace('/login');
      return;
    }

    // Priority 2: Authenticated, wait for household to load
    if (householdStatus === 'loading') return;

    // Priority 3: Authenticated, no household → wait (HouseholdContext auto-creates one)
    if (householdStatus === 'none') return;

    // Priority 4: Authenticated + has household → main app
    if (onLoginScreen || onHouseholdScreen) {
      router.replace('/');
    }
  }, [authStatus, householdStatus, segments]);

  if (authStatus === 'loading' || (authStatus === 'authenticated' && householdStatus === 'loading')) {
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
      <Stack.Screen name="household" options={{ headerShown: false }} />
      <Stack.Screen
        name="index"
        options={{
          headerShown: true,
          title: 'Items',
          headerRight: () => <HeaderLogoutButton />,
        }}
      />
      <Stack.Screen
        name="item-form"
        options={{
          headerShown: true,
          title: 'Item',
          presentation: 'card',
        }}
      />
      <Stack.Screen
        name="subscription"
        options={{
          headerShown: true,
          title: 'Premium',
          presentation: 'modal',
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  // Prompt for fake data population in development mode
  // useFakeDataPrompt();

  useEffect(() => {
    Sentry.captureMessage('App started', { level: 'info' });
    // Flush so the event is sent immediately (helps confirm Sentry is receiving)
    Sentry.flush().catch(() => {});
  }, []);

  useEffect(() => {
    // Request notification permissions on app start
    requestNotificationPermissions().catch((error) => {
      log.error(error, 'Failed to request notification permissions');
    });
  }, []);

  return (
    <RootErrorBoundary>
      <AuthProvider>
        <SubscriptionProvider>
          <HouseholdProvider>
            <FirestoreSync />
            <AlertProvider>
              <AppGate />
            </AlertProvider>
          </HouseholdProvider>
        </SubscriptionProvider>
      </AuthProvider>
    </RootErrorBoundary>
  );
}
