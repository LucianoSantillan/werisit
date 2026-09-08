import { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, Pressable, Alert } from 'react-native';
import { observer } from '@legendapp/state/react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../features/auth';
import { useTierLimits } from '../../features/subscription';
import { getCurrentLanguage, setAppLanguage, type AppLanguage } from '../../i18n';
import { styles } from './UserSidebar.styles';

function getInitials(displayName: string | undefined, email: string): string {
  if (displayName && displayName.trim().length > 0) {
    const parts = displayName.trim().split(/\s+/);
    const first = parts[0]?.[0] ?? '';
    const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : '';
    return (first + last).toUpperCase();
  }
  return email.slice(0, 2).toUpperCase();
}

export const UserSidebar = observer(function UserSidebar() {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const [visible, setVisible] = useState(false);
  const [language, setLanguage] = useState<AppLanguage>(getCurrentLanguage());
  const usage = useTierLimits();

  if (!user) {
    return null;
  }

  const handleUsageHelp = () => {
    Alert.alert(t('sidebar.usageHelpTitle'), t('sidebar.usageHelpMessage'));
  };

  const initials = getInitials(user.displayName, user.email);

  const handleSignOut = () => {
    Alert.alert(t('sidebar.signOutConfirmTitle'), t('sidebar.signOutConfirmMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('sidebar.signOut'),
        style: 'destructive',
        onPress: () => {
          setVisible(false);
          signOut();
        },
      },
    ]);
  };

  const handleSelectLanguage = (nextLanguage: AppLanguage) => {
    setAppLanguage(nextLanguage);
    setLanguage(nextLanguage);
  };

  return (
    <>
      <TouchableOpacity style={styles.trigger} onPress={() => setVisible(true)}>
        <Text style={styles.triggerText}>{initials}</Text>
      </TouchableOpacity>

      <Modal
        visible={visible}
        animationType="slide"
        transparent
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.sidebar}>
            <View style={styles.sidebarContent}>
              <View style={styles.avatarLarge}>
                <Text style={styles.avatarLargeText}>{initials}</Text>
              </View>
              {user.displayName && (
                <Text style={styles.displayName}>{user.displayName}</Text>
              )}
              <Text style={styles.email}>{user.email}</Text>

              <View style={styles.usageSection}>
                <View style={styles.usageHeader}>
                  <Text style={styles.usageTitle}>{t('sidebar.usageTitle')}</Text>
                  <TouchableOpacity
                    style={styles.usageHelpButton}
                    onPress={handleUsageHelp}
                    accessibilityRole="button"
                    accessibilityLabel={t('sidebar.usageHelpTitle')}
                  >
                    <Text style={styles.usageHelpButtonText}>?</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.usageLine}>
                  {t('sidebar.usageItems', {
                    used: usage.items.count,
                    limit: usage.items.limit === Infinity ? '∞' : usage.items.limit,
                  })}
                </Text>
                <Text style={styles.usageLine}>
                  {t('sidebar.usageSpaces', { used: usage.spaces.count, limit: usage.spaces.limit })}
                </Text>
              </View>

              <Text style={styles.languageLabel}>{t('sidebar.language')}</Text>
              <View style={styles.languageOptions}>
                <TouchableOpacity
                  style={[styles.languageOption, language === 'en' && styles.languageOptionActive]}
                  onPress={() => handleSelectLanguage('en')}
                >
                  <Text
                    style={[
                      styles.languageOptionText,
                      language === 'en' && styles.languageOptionTextActive,
                    ]}
                  >
                    {t('sidebar.languageEnglish')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.languageOption, language === 'es' && styles.languageOptionActive]}
                  onPress={() => handleSelectLanguage('es')}
                >
                  <Text
                    style={[
                      styles.languageOptionText,
                      language === 'es' && styles.languageOptionTextActive,
                    ]}
                  >
                    {t('sidebar.languageSpanish')}
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
                <Text style={styles.signOutButtonText}>{t('sidebar.signOut')}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <Pressable style={styles.dismissArea} onPress={() => setVisible(false)} />
        </View>
      </Modal>
    </>
  );
});
