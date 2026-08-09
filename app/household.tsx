import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Share,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { log } from '../src/shared/lib/error-logging';
import { useHousehold } from '../src/features/household';
import { useAuth } from '../src/features/auth';
import { colors } from '../src/shared/theme/colors';

function CreateOrJoinView() {
  const { t } = useTranslation();
  const { createHousehold, joinHousehold } = useHousehold();
  const { signOut } = useAuth();
  const [householdName, setHouseholdName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleCreate = async () => {
    const name = householdName.trim();
    if (!name) return;
    setLoading(true);
    try {
      await createHousehold(name);
    } catch (error) {
      log.error(error, 'Failed to create household');
      Alert.alert(t('common.error'), t('household.createErrorMessage'));
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    const code = inviteCode.trim();
    if (!code) return;
    setLoading(true);
    try {
      await joinHousehold(code);
    } catch (error: any) {
      log.error(error, 'Failed to join household');
      const message = error?.message?.includes('No household found')
        ? t('household.invalidInviteCodeMessage')
        : t('household.joinErrorMessage');
      Alert.alert(t('common.error'), message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{t('household.welcomeTitle')}</Text>
      <Text style={styles.subtitle}>{t('household.welcomeSubtitle')}</Text>

      {/* Create section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('household.createSectionTitle')}</Text>
        <TextInput
          style={styles.input}
          placeholder={t('household.householdNamePlaceholder')}
          value={householdName}
          onChangeText={setHouseholdName}
          editable={!loading}
        />
        <TouchableOpacity
          style={[styles.button, styles.primaryButton, loading && styles.buttonDisabled]}
          onPress={handleCreate}
          disabled={loading || !householdName.trim()}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryButtonText}>{t('household.create')}</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Divider */}
      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>{t('household.orDivider')}</Text>
        <View style={styles.dividerLine} />
      </View>

      {/* Join section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('household.joinSectionTitle')}</Text>
        <TextInput
          style={styles.input}
          placeholder={t('household.inviteCodePlaceholder')}
          value={inviteCode}
          onChangeText={setInviteCode}
          autoCapitalize="characters"
          editable={!loading}
        />
        <TouchableOpacity
          style={[styles.button, styles.secondaryButton, loading && styles.buttonDisabled]}
          onPress={handleJoin}
          disabled={loading || !inviteCode.trim()}
        >
          {loading ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={styles.secondaryButtonText}>{t('household.join')}</Text>
          )}
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={[styles.button, styles.dangerButton, styles.signOutButton, (loading || signingOut) && styles.buttonDisabled]}
        onPress={async () => {
          setSigningOut(true);
          try {
            await signOut();
          } catch (error) {
            log.error(error, 'Sign out failed');
            Alert.alert(t('common.error'), t('household.signOutErrorMessage'));
          } finally {
            setSigningOut(false);
          }
        }}
        disabled={loading || signingOut}
      >
        {signingOut ? (
          <ActivityIndicator color={colors.danger} />
        ) : (
          <Text style={styles.dangerButtonText}>{t('sidebar.signOut')}</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

function ActiveHouseholdView() {
  const { t } = useTranslation();
  const { household, leaveHousehold, regenerateInviteCode } = useHousehold();
  const { user, signOut } = useAuth();
  const [loading, setLoading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  if (!household) return null;

  const handleShare = async () => {
    try {
      await Share.share({
        message: t('household.shareMessage', { name: household.name, code: household.inviteCode }),
      });
    } catch {}
  };

  const handleRegenerate = async () => {
    setLoading(true);
    try {
      await regenerateInviteCode();
    } catch (error) {
      log.error(error, 'Failed to regenerate code');
      Alert.alert(t('common.error'), t('household.regenerateErrorMessage'));
    } finally {
      setLoading(false);
    }
  };

  const handleLeave = () => {
    Alert.alert(
      t('household.leaveHouseholdTitle'),
      t('household.leaveHouseholdMessage', { name: household.name }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('household.leave'),
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              await leaveHousehold();
            } catch (error) {
              log.error(error, 'Failed to leave household');
              Alert.alert(t('common.error'), t('household.leaveErrorMessage'));
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <Text style={styles.title}>{household.name}</Text>

      {/* Invite code */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('household.inviteCodeLabel')}</Text>
        <View style={styles.codeContainer}>
          <Text style={styles.codeText}>{household.inviteCode}</Text>
        </View>
        <View style={styles.row}>
          <TouchableOpacity
            style={[styles.button, styles.primaryButton, { flex: 1, marginRight: 8 }]}
            onPress={handleShare}
          >
            <Text style={styles.primaryButtonText}>{t('household.share')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.secondaryButton, { flex: 1 }, loading && styles.buttonDisabled]}
            onPress={handleRegenerate}
            disabled={loading}
          >
            <Text style={styles.secondaryButtonText}>{t('household.newCode')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Members */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          {t('household.membersLabel', { count: household.members.length })}
        </Text>
        {household.members.map((memberId) => (
          <View key={memberId} style={styles.memberRow}>
            <Text style={styles.memberText}>
              {memberId === user?.uid ? t('household.you') : memberId}
              {memberId === household.createdBy ? ` (${t('household.owner')})` : ''}
            </Text>
          </View>
        ))}
      </View>

      {/* Leave */}
      <TouchableOpacity
        style={[styles.button, styles.dangerButton, loading && styles.buttonDisabled]}
        onPress={handleLeave}
        disabled={loading}
      >
        <Text style={styles.dangerButtonText}>{t('household.leaveHouseholdTitle')}</Text>
      </TouchableOpacity>

      {/* Sign out */}
      <TouchableOpacity
        style={[styles.button, styles.dangerButton, styles.signOutButton, (loading || signingOut) && styles.buttonDisabled]}
        onPress={async () => {
          setSigningOut(true);
          try {
            await signOut();
          } catch (error) {
            log.error(error, 'Sign out failed');
            Alert.alert(t('common.error'), t('household.signOutErrorMessage'));
          } finally {
            setSigningOut(false);
          }
        }}
        disabled={loading || signingOut}
      >
        {signingOut ? (
          <ActivityIndicator color={colors.danger} />
        ) : (
          <Text style={styles.dangerButtonText}>{t('sidebar.signOut')}</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

export default function HouseholdScreen() {
  const { status } = useHousehold();

  if (status === 'loading') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {status === 'none' ? <CreateOrJoinView /> : <ActiveHouseholdView />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  button: {
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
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
  dangerButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.danger,
    marginTop: 16,
  },
  signOutButton: {
    marginTop: 12,
  },
  dangerButtonText: {
    color: colors.danger,
    fontSize: 16,
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    marginHorizontal: 16,
    color: colors.textMuted,
    fontSize: 14,
  },
  codeContainer: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  codeText: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 4,
  },
  row: {
    flexDirection: 'row',
  },
  memberRow: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  memberText: {
    fontSize: 15,
    color: colors.textPrimary,
  },
});
