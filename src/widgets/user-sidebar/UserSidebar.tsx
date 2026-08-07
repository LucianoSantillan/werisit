import { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, Pressable, Alert } from 'react-native';
import { useAuth } from '../../features/auth';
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

export function UserSidebar() {
  const { user, signOut } = useAuth();
  const [visible, setVisible] = useState(false);

  if (!user) {
    return null;
  }

  const initials = getInitials(user.displayName, user.email);

  const handleSignOut = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          setVisible(false);
          signOut();
        },
      },
    ]);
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
              <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
                <Text style={styles.signOutButtonText}>Sign out</Text>
              </TouchableOpacity>
            </View>
          </View>
          <Pressable style={styles.dismissArea} onPress={() => setVisible(false)} />
        </View>
      </Modal>
    </>
  );
}
