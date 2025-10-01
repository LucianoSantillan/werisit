import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { formatDate, capitalize } from '@fordevreason/shared';

export default function App() {
  // Example usage of shared package
  const today = formatDate(new Date());
  const appName = capitalize('items manager');

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome to {appName}!</Text>
      <Text style={styles.subtitle}>React Native with Expo</Text>
      <Text style={styles.date}>Today: {today}</Text>
      <Text style={styles.info}>✅ Shared package working!</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  subtitle: {
    fontSize: 18,
    color: '#666',
    marginBottom: 20,
  },
  date: {
    fontSize: 16,
    color: '#888',
    marginBottom: 10,
  },
  info: {
    fontSize: 14,
    color: '#4CAF50',
    marginTop: 20,
  },
});
