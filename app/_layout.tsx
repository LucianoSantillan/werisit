// Initialize Sentry first (expo-router/entry does not run index.ts, so we load it here)
import '../config/sentry';

import { Stack, useRouter, useSegments } from 'expo-router';
import React, { Component, useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import * as Crypto from 'expo-crypto';
import * as Sentry from '@sentry/react-native';
import { useTranslation } from 'react-i18next';
import { setUUIDGenerator } from '../src/entities';
import { requestNotificationPermissions } from '../src/features/notifications';
import { log } from '../src/shared/lib/error-logging';
import { AlertProvider } from '../src/shared/contexts/AlertContext';
import { AuthProvider, useAuth } from '../src/features/auth';
import { HouseholdProvider, useHousehold } from '../src/features/household';
import { SubscriptionProvider } from '../src/features/subscription';
import { FirestoreSync } from '../src/features/sync/FirestoreSync';
import { useFakeDataPrompt } from '../src/dev-utils/useFakeDataPrompt';
import i18n, { initI18n } from '../src/i18n';
import { colors } from '../src/shared/theme/colors';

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
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: colors.background }}>
          <Text style={{ color: colors.danger, textAlign: 'center' }}>{i18n.t('rootLayout.errorBoundaryMessage')}</Text>
          <Text style={{ marginTop: 8, fontSize: 12, color: colors.textMuted }}>{this.state.error.message}</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

function AppGate() {
  const { t } = useTranslation();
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
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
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
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="item-form"
        options={{
          headerShown: true,
          title: t('itemForm.screenTitle'),
          presentation: 'card',
        }}
      />
      <Stack.Screen
        name="subscription"
        options={{
          headerShown: true,
          title: t('subscription.screenTitle'),
          presentation: 'modal',
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  // Prompt for fake data population in development mode
  // useFakeDataPrompt();
  const [i18nReady, setI18nReady] = useState(false);

  useEffect(() => {
    initI18n().finally(() => setI18nReady(true));
  }, []);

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

  if (!i18nReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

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
