import React, { useState } from 'react';
import { View, Text, Button, ScrollView, StyleSheet, Alert } from 'react-native';
import {
  getLogFileInfo,
  shareLogFile,
  clearLogs,
  readLogFile,
} from '../lib/file-logger';


/**
 * Debug component to view and share logs
 * Only use this in debug builds
 */
export function DebugLogViewer() {
  const [logs, setLogs] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const logInfo = getLogFileInfo();

  const handleLoadLogs = async () => {
    setIsLoading(true);
    try {
      const content = await readLogFile();
      setLogs(content);
    } catch (error) {
      Alert.alert('Error', 'Failed to load logs');
    } finally {
      setIsLoading(false);
    }
  };

  const handleShareLogs = async () => {
    try {
      await shareLogFile();
    } catch (error) {
      Alert.alert('Error', 'Failed to share logs');
    }
  };

  const handleClearLogs = () => {
    Alert.alert(
      'Clear Logs',
      'Are you sure you want to clear all logs?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            try {
              clearLogs();
              setLogs('');
              Alert.alert('Success', 'Logs cleared');
            } catch (error) {
              Alert.alert('Error', 'Failed to clear logs');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Debug Logs</Text>

      <View style={styles.infoContainer}>
        <Text style={styles.infoLabel}>Log file path:</Text>
        <Text style={styles.infoText}>{logInfo.path}</Text>

        <Text style={styles.infoLabel}>ADB command to pull logs:</Text>
        <Text style={styles.codeText}>{logInfo.adbCommand}</Text>
      </View>

      <View style={styles.buttonContainer}>
        <Button title="Load Logs" onPress={handleLoadLogs} disabled={isLoading} />
        <Button title="Share Logs" onPress={handleShareLogs} />
        <Button title="Clear Logs" onPress={handleClearLogs} color="#ff4444" />
      </View>

      <ScrollView style={styles.logContainer}>
        <Text style={styles.logText}>{isLoading ? 'Loading...' : logs || 'No logs loaded'}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  infoContainer: {
    backgroundColor: '#e0e0e0',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 4,
  },
  infoText: {
    fontSize: 11,
    fontFamily: 'monospace',
    color: '#333',
  },
  codeText: {
    fontSize: 10,
    fontFamily: 'monospace',
    backgroundColor: '#333',
    color: '#0f0',
    padding: 8,
    borderRadius: 4,
    marginTop: 4,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
    gap: 8,
  },
  logContainer: {
    flex: 1,
    backgroundColor: '#1e1e1e',
    borderRadius: 8,
    padding: 12,
  },
  logText: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: '#d4d4d4',
  },
});
