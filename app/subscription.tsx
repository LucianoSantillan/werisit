import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { httpsCallable } from 'firebase/functions';
import type { PurchasesPackage } from 'react-native-purchases';
import {
  useSubscription,
  getPremiumOffering,
  purchasePremium,
  restorePurchases,
  isAlreadyActiveError,
} from '../src/features/subscription';
import { log } from '../src/shared/lib/error-logging';
import { functions } from '../src/shared/lib/firebase';
import { colors } from '../src/shared/theme/colors';

const reconcileSubscriptionFn = httpsCallable<void, { status: string }>(functions, 'reconcileSubscription');

export default function SubscriptionScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isEntitled } = useSubscription();
  const [pkg, setPkg] = useState<PurchasesPackage | null>(null);
  const [loadingOffering, setLoadingOffering] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    getPremiumOffering()
      .then((offering) => setPkg(offering?.availablePackages[0] ?? null))
      .catch((error) => log.error(error, 'Failed to load offering'))
      .finally(() => setLoadingOffering(false));
  }, []);

  const handlePurchase = async () => {
    setPurchasing(true);
    try {
      await purchasePremium();
      Alert.alert(t('subscription.successTitle'), t('subscription.subscriptionActiveMessage'));
      router.back();
    } catch (error) {
      if (isAlreadyActiveError(error)) {
        try {
          await reconcileSubscriptionFn();
          Alert.alert(t('subscription.successTitle'), t('subscription.subscriptionActiveMessage'));
          router.back();
          return;
        } catch (reconcileError) {
          log.error(reconcileError, 'Reconciliation after already-active purchase error failed');
        }
      }
      log.error(error, 'Purchase failed');
      Alert.alert(t('subscription.purchaseFailedTitle'), error instanceof Error ? error.message : t('subscription.tryAgainMessage'));
    } finally {
      setPurchasing(false);
    }
  };

  const handleRestore = async () => {
    setRestoring(true);
    try {
      await restorePurchases();
      try {
        await reconcileSubscriptionFn();
      } catch (reconcileError) {
        log.error(reconcileError, 'Reconciliation after restore failed');
      }
      Alert.alert(t('subscription.restoredTitle'), t('subscription.purchasesRestoredMessage'));
    } catch (error) {
      log.error(error, 'Restore failed');
      Alert.alert(t('subscription.restoreFailedTitle'), error instanceof Error ? error.message : t('subscription.tryAgainMessage'));
    } finally {
      setRestoring(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>{t('subscription.screenTitle')}</Text>
        <Text style={styles.subtitle}>{t('subscription.subtitle')}</Text>

        {isEntitled ? (
          <Text style={styles.activeText}>{t('subscription.alreadySubscribed')}</Text>
        ) : loadingOffering ? (
          <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
        ) : pkg ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{pkg.product.title}</Text>
              <Text style={styles.cardPrice}>{pkg.product.priceString}</Text>
            </View>
            <TouchableOpacity
              style={[styles.button, styles.primaryButton, purchasing && styles.buttonDisabled]}
              onPress={handlePurchase}
              disabled={purchasing}
            >
              {purchasing ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryButtonText}>{t('subscription.subscribe')}</Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <Text style={styles.errorText}>{t('subscription.noSubscriptionAvailable')}</Text>
        )}

        <TouchableOpacity
          style={[styles.button, styles.secondaryButton, restoring && styles.buttonDisabled]}
          onPress={handleRestore}
          disabled={restoring}
        >
          {restoring ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={styles.secondaryButtonText}>{t('subscription.restorePurchases')}</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    padding: 24,
    paddingTop: 48,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 32,
  },
  loader: {
    marginTop: 24,
  },
  activeText: {
    fontSize: 16,
    color: colors.success,
    textAlign: 'center',
    marginTop: 24,
  },
  errorText: {
    fontSize: 15,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 24,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  cardPrice: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 8,
  },
  button: {
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  primaryButton: {
    backgroundColor: colors.primary,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
});
