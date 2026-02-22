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
import { log } from '../src/shared/lib/error-logging';
import { useHousehold } from '../src/features/household';
import { useAuth } from '../src/features/auth';

function CreateOrJoinView() {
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
      Alert.alert('Error', 'Could not create household. Please try again.');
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
        ? 'Invalid invite code. Please check and try again.'
        : 'Could not join household. Please try again.';
      Alert.alert('Error', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Welcome!</Text>
      <Text style={styles.subtitle}>Create or join a household to get started</Text>

      {/* Create section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Create a Household</Text>
        <TextInput
          style={styles.input}
          placeholder="Household name"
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
            <Text style={styles.primaryButtonText}>Create</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Divider */}
      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>or</Text>
        <View style={styles.dividerLine} />
      </View>

      {/* Join section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Join a Household</Text>
        <TextInput
          style={styles.input}
          placeholder="Invite code"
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
            <ActivityIndicator color="#2196F3" />
          ) : (
            <Text style={styles.secondaryButtonText}>Join</Text>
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
            Alert.alert('Error', 'Could not sign out.');
          } finally {
            setSigningOut(false);
          }
        }}
        disabled={loading || signingOut}
      >
        {signingOut ? (
          <ActivityIndicator color="#e53935" />
        ) : (
          <Text style={styles.dangerButtonText}>Sign out</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

function ActiveHouseholdView() {
  const { household, leaveHousehold, regenerateInviteCode } = useHousehold();
  const { user, signOut } = useAuth();
  const [loading, setLoading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  if (!household) return null;

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Join my household "${household.name}" on Items Manager! Use invite code: ${household.inviteCode}`,
      });
    } catch {}
  };

  const handleRegenerate = async () => {
    setLoading(true);
    try {
      await regenerateInviteCode();
    } catch (error) {
      log.error(error, 'Failed to regenerate code');
      Alert.alert('Error', 'Could not regenerate invite code.');
    } finally {
      setLoading(false);
    }
  };

  const handleLeave = () => {
    Alert.alert(
      'Leave Household',
      `Are you sure you want to leave "${household.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              await leaveHousehold();
            } catch (error) {
              log.error(error, 'Failed to leave household');
              Alert.alert('Error', 'Could not leave household.');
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
        <Text style={styles.sectionTitle}>Invite Code</Text>
        <View style={styles.codeContainer}>
          <Text style={styles.codeText}>{household.inviteCode}</Text>
        </View>
        <View style={styles.row}>
          <TouchableOpacity
            style={[styles.button, styles.primaryButton, { flex: 1, marginRight: 8 }]}
            onPress={handleShare}
          >
            <Text style={styles.primaryButtonText}>Share</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.secondaryButton, { flex: 1 }, loading && styles.buttonDisabled]}
            onPress={handleRegenerate}
            disabled={loading}
          >
            <Text style={styles.secondaryButtonText}>New Code</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Members */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Members ({household.members.length})
        </Text>
        {household.members.map((memberId) => (
          <View key={memberId} style={styles.memberRow}>
            <Text style={styles.memberText}>
              {memberId === user?.uid ? 'You' : memberId}
              {memberId === household.createdBy ? ' (owner)' : ''}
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
        <Text style={styles.dangerButtonText}>Leave Household</Text>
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
            Alert.alert('Error', 'Could not sign out.');
          } finally {
            setSigningOut(false);
          }
        }}
        disabled={loading || signingOut}
      >
        {signingOut ? (
          <ActivityIndicator color="#e53935" />
        ) : (
          <Text style={styles.dangerButtonText}>Sign out</Text>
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
          <ActivityIndicator size="large" color="#2196F3" />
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
    backgroundColor: '#f5f5f5',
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
    color: '#333',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: '#666',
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
    color: '#444',
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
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
    backgroundColor: '#2196F3',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#2196F3',
  },
  secondaryButtonText: {
    color: '#2196F3',
    fontSize: 16,
    fontWeight: '600',
  },
  dangerButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e53935',
    marginTop: 16,
  },
  signOutButton: {
    marginTop: 12,
  },
  dangerButtonText: {
    color: '#e53935',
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
    backgroundColor: '#ddd',
  },
  dividerText: {
    marginHorizontal: 16,
    color: '#999',
    fontSize: 14,
  },
  codeContainer: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  codeText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#2196F3',
    letterSpacing: 4,
  },
  row: {
    flexDirection: 'row',
  },
  memberRow: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  memberText: {
    fontSize: 15,
    color: '#333',
  },
});
