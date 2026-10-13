import { useState } from 'react';
import { Text, View, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { getActiveFirestoreBackend } from '../lib/firebase';
import { useEmulatorReachability } from '../hooks/useEmulatorReachability';
import { colors } from '../theme/colors';

/**
 * `__DEV__`-only banner that reflects which Firestore/Storage backend this
 * build is actually connected to. It can be dismissed for the current app
 * session only (it comes back on the next reload), since it covers the top bar.
 *
 * Three states (see spec's "Production-connection banner" requirement):
 * - connected to production `(default)` -> visible, production warning
 * - connected to emulator, reachability probe succeeds -> hidden
 * - connected to emulator, reachability probe fails -> visible, distinct
 *   "emulator unreachable" warning (the probe is what surfaces the
 *   otherwise-silent SDK offline failure mode — see firebase.ts)
 *
 * Release safety: `__DEV__` is compile-time constant-folded by Metro's
 * release minifier, so the call site `{__DEV__ ? <DevBackendBanner/> : null}`
 * is dead-code-eliminated. This component's own `if (!__DEV__) return null`
 * below is a second, independent gate for the same guarantee.
 */
export function DevBackendBanner() {
  // __DEV__ is a build-time constant that never toggles across renders of a
  // given build, so this early return before the hooks below is safe.
  if (!__DEV__) return null;

  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const backend = getActiveFirestoreBackend();
  const reachable = useEmulatorReachability(backend);
  const [dismissed, setDismissed] = useState(false);

  // Hidden while connected to the emulator and either the probe hasn't
  // settled yet (reachable === null) or it succeeded (reachable === true).
  if (backend.kind === 'emulator' && reachable !== false) return null;
  if (dismissed) return null;

  const message =
    backend.kind === 'cloud'
      ? t('devBackendBanner.production')
      : t('devBackendBanner.emulatorUnreachable', { host: backend.host });

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Text style={styles.text}>{message}</Text>
      <TouchableOpacity
        style={styles.dismiss}
        onPress={() => setDismissed(true)}
        accessibilityRole="button"
        accessibilityLabel={t('devBackendBanner.dismiss')}
        hitSlop={8}
      >
        <MaterialCommunityIcons name="close" size={18} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.danger,
    zIndex: 9998, // one below FloatingAlert's 9999
  },
  text: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    paddingLeft: 12,
    paddingRight: 40,
    paddingVertical: 6,
  },
  dismiss: {
    position: 'absolute',
    right: 12,
    bottom: 6,
  },
});
