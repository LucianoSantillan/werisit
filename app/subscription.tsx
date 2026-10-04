import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { httpsCallable } from 'firebase/functions';
import type { PurchasesPackage } from 'react-native-purchases';
import {
  getPremiumOffering,
  purchaseActionsPack,
  ACTIONS_PACK_PACKAGE_ID,
  restorePurchases,
  isUserCancelledError,
  useSubscription,
  displayAiActionBalance,
} from '../src/features/subscription';
import { log } from '../src/shared/lib/error-logging';
import { functions } from '../src/shared/lib/firebase';
import { colors } from '../src/shared/theme/colors';

const reconcileSubscriptionFn = httpsCallable<void, { status: string }>(functions, 'reconcileSubscription');

export default function SubscriptionScreen() {
  const { t } = useTranslation();
  const { subscription } = useSubscription();
  const [actionsPkg, setActionsPkg] = useState<PurchasesPackage | null>(null);
  const [loadingOffering, setLoadingOffering] = useState(true);
  const [purchasingActionsPack, setPurchasingActionsPack] = useState(false);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    getPremiumOffering()
      .then((offering) => {
        setActionsPkg(offering?.availablePackages.find((p) => p.identifier === ACTIONS_PACK_PACKAGE_ID) ?? null);
      })
      .catch((error) => log.error(error, 'Failed to load offering'))
      .finally(() => setLoadingOffering(false));
  }, []);

  const handlePurchaseActionsPack = async () => {
    setPurchasingActionsPack(true);
    try {
      await purchaseActionsPack();
      Alert.alert(t('subscription.successTitle'), t('subscription.actionsPackPurchasedMessage'));
    } catch (error) {
      if (isUserCancelledError(error)) {
        return;
      }
      log.error(error, 'Actions pack purchase failed');
      Alert.alert(t('subscription.purchaseFailedTitle'), error instanceof Error ? error.message : t('subscription.tryAgainMessage'));
    } finally {
      setPurchasingActionsPack(false);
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
      if (isUserCancelledError(error)) {
        return;
      }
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
        <Text style={styles.balanceLine}>
          {t('subscription.currentBalance', { count: displayAiActionBalance(subscription.aiActionBalance) })}
        </Text>

        {loadingOffering ? (
          <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
        ) : !actionsPkg ? (
          <Text style={styles.errorText}>{t('subscription.noSubscriptionAvailable')}</Text>
        ) : null}

        {actionsPkg && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('subscription.actionsPackName')}</Text>
            <Text style={styles.cardPrice}>{actionsPkg.product.priceString}</Text>
            <Text style={styles.featureItem}>{t('subscription.actionsPackDescription')}</Text>
            <TouchableOpacity
              style={[styles.button, styles.primaryButton, purchasingActionsPack && styles.buttonDisabled, styles.actionsPackButton]}
              onPress={handlePurchaseActionsPack}
              disabled={purchasingActionsPack}
            >
              {purchasingActionsPack ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryButtonText}>{t('subscription.buyActionsPack')}</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity onPress={handleRestore} disabled={restoring} style={styles.restoreLink}>
          {restoring ? (
            <ActivityIndicator size="small" color={colors.textMuted} />
          ) : (
            <Text style={styles.restoreLinkText}>{t('subscription.restorePurchases')}</Text>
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
  balanceLine: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.aiAccent,
    textAlign: 'center',
    marginBottom: 24,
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
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: colors.textPrimary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  cardPrice: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 8,
  },
  featureList: {
    marginTop: 16,
    alignSelf: 'stretch',
    gap: 8,
  },
  featureItem: {
    fontSize: 14,
    color: colors.textMuted,
  },
  button: {
    borderRadius: 12,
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
  actionsPackButton: {
    alignSelf: 'stretch',
    marginTop: 16,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  restoreLink: {
    marginTop: 28,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  restoreLinkText: {
    color: colors.textMuted,
    fontSize: 13,
    textDecorationLine: 'underline',
  },
});
