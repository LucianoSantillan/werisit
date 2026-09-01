import { Alert } from 'react-native';
import type { TFunction } from 'i18next';
import type { LimitedResource, WriteIntent } from './tier-limits';

export interface ShowTierLimitAlertOptions {
  resource: LimitedResource;
  intent: WriteIntent;
  limit: number;
  t: TFunction;
  onUpgrade: () => void;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Blocking paywall-CTA alert shown when a create/edit is refused for being
 * at or over the effective tier limit. Generalizes the pattern previously
 * inlined in `app/item-form.tsx` so every gate (items/spaces x create/edit)
 * shares one implementation.
 */
export function showTierLimitAlert({ resource, intent, limit, t, onUpgrade }: ShowTierLimitAlertOptions): void {
  const messageKey = `tierLimits.${resource}${capitalize(intent)}Blocked`;

  Alert.alert(
    t('tierLimits.title'),
    t(messageKey, { limit }),
    [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('tierLimits.upgrade'), onPress: onUpgrade },
    ]
  );
}
