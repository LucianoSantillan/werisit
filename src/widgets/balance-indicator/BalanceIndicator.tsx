import { Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSubscription, displayAiActionBalance } from '../../features/subscription';
import { colors } from '../../shared/theme/colors';
import { styles } from './BalanceIndicator.styles';

interface BalanceIndicatorProps {
  onPress?: () => void;
}

export function BalanceIndicator({ onPress }: BalanceIndicatorProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { subscription, isLoading } = useSubscription();

  const handlePress = onPress ?? (() => router.push('/subscription'));

  if (isLoading) {
    return (
      <TouchableOpacity style={styles.pill} onPress={handlePress} disabled>
        <ActivityIndicator size="small" color={colors.aiAccent} />
      </TouchableOpacity>
    );
  }

  const count = displayAiActionBalance(subscription.aiActionBalance);

  return (
    <TouchableOpacity
      style={styles.pill}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={t('balanceIndicator.accessibilityLabel', { count })}
    >
      <Text style={styles.label}>{t('balanceIndicator.label', { count })}</Text>
    </TouchableOpacity>
  );
}
