/**
 * Notification Service
 * Handles scheduling and managing notifications for item expiration
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logNotificationError, logStorageError } from '../../shared/lib/error-logging';
import { colors } from '../../shared/theme/colors';

// Storage key for notification IDs
const NOTIFICATION_IDS_KEY = 'itemNotificationIds';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Request notification permissions
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.warn('Notification permissions not granted');
      return false;
    }

    // Configure notification channel for Android
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('item-expiration', {
        name: 'Item Expiration',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: colors.primary,
      });
    }

    return true;
  } catch (error) {
    logNotificationError(error, 'permission', {
      context: { platform: Platform.OS },
    });
    return false;
  }
}

/**
 * Calculate trigger time for notification (day before deletableDate at 9 AM)
 */
function calculateTriggerTime(deletableDate: Date): Date | null {
  const now = new Date();
  const trigger = new Date(deletableDate);

  // Set to day before at 9 AM
  trigger.setDate(trigger.getDate() - 1);
  trigger.setHours(9, 0, 0, 0);

  // If trigger time is in the past, don't schedule
  if (trigger <= now) {
    console.log('Trigger time is in the past, not scheduling notification');
    return null;
  }

  return trigger;
}

/**
 * Schedule a notification for an item that expires tomorrow
 */
export async function scheduleItemExpirationNotification(
  itemId: string,
  itemName: string,
  deletableDate: Date | string
): Promise<string | null> {
  try {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) {
      console.warn('No notification permissions, skipping scheduling');
      return null;
    }

    const dateObj = typeof deletableDate === 'string' ? new Date(deletableDate) : deletableDate;
    if (isNaN(dateObj.getTime())) {
      logNotificationError(new Error('Invalid deletableDate'), 'schedule', {
        context: { itemId, deletableDate: String(deletableDate) },
      });
      return null;
    }

    const triggerTime = calculateTriggerTime(dateObj);
    if (!triggerTime) {
      return null;
    }

    // Cancel existing notification for this item
    await cancelItemNotification(itemId);

    // Schedule the notification
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Item Expiring Tomorrow',
        body: `"${itemName}" can be deleted or disposed of tomorrow.`,
        data: { itemId },
        sound: true,
        priority: Notifications.AndroidNotificationPriority.HIGH,
      },
      trigger: {
        date: triggerTime,
        channelId: Platform.OS === 'android' ? 'item-expiration' : undefined,
      },
    });

    // Store notification ID
    await storeNotificationId(itemId, notificationId);

    console.log(`Scheduled notification ${notificationId} for item ${itemId} at ${triggerTime.toISOString()}`);
    return notificationId;
  } catch (error) {
    logNotificationError(error, 'schedule', {
      context: { itemId, itemName },
    });
    return null;
  }
}

/**
 * Cancel notification for a specific item
 */
export async function cancelItemNotification(itemId: string): Promise<void> {
  try {
    const notificationId = await getNotificationId(itemId);
    if (notificationId) {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
      await removeNotificationId(itemId);
      console.log(`Cancelled notification ${notificationId} for item ${itemId}`);
    }
  } catch (error) {
    logNotificationError(error, 'cancel', {
      context: { itemId },
    });
  }
}

/**
 * Cancel all scheduled notifications
 */
export async function cancelAllNotifications(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await AsyncStorage.removeItem(NOTIFICATION_IDS_KEY);
    console.log('Cancelled all notifications');
  } catch (error) {
    logNotificationError(error, 'cancel', {
      context: { operation: 'cancel all' },
    });
  }
}

/**
 * Store notification ID for an item
 */
async function storeNotificationId(itemId: string, notificationId: string): Promise<void> {
  try {
    const stored = await AsyncStorage.getItem(NOTIFICATION_IDS_KEY);
    const notificationIds = stored ? JSON.parse(stored) : {};
    notificationIds[itemId] = notificationId;
    await AsyncStorage.setItem(NOTIFICATION_IDS_KEY, JSON.stringify(notificationIds));
  } catch (error) {
    logStorageError(error, 'save', 'notification ID', {
      context: { itemId, notificationId },
    });
  }
}

/**
 * Get notification ID for an item
 */
async function getNotificationId(itemId: string): Promise<string | null> {
  try {
    const stored = await AsyncStorage.getItem(NOTIFICATION_IDS_KEY);
    if (stored) {
      const notificationIds = JSON.parse(stored);
      return notificationIds[itemId] || null;
    }
    return null;
  } catch (error) {
    logStorageError(error, 'load', 'notification ID', {
      context: { itemId },
    });
    return null;
  }
}

/**
 * Remove notification ID for an item
 */
async function removeNotificationId(itemId: string): Promise<void> {
  try {
    const stored = await AsyncStorage.getItem(NOTIFICATION_IDS_KEY);
    if (stored) {
      const notificationIds = JSON.parse(stored);
      delete notificationIds[itemId];
      await AsyncStorage.setItem(NOTIFICATION_IDS_KEY, JSON.stringify(notificationIds));
    }
  } catch (error) {
    logStorageError(error, 'delete', 'notification ID', {
      context: { itemId },
    });
  }
}

/**
 * Get all scheduled notifications
 */
export async function getAllScheduledNotifications() {
  try {
    const notifications = await Notifications.getAllScheduledNotificationsAsync();
    console.log('Scheduled notifications:', notifications);
    return notifications;
  } catch (error) {
    logNotificationError(error, 'schedule', {
      context: { operation: 'get all scheduled' },
    });
    return [];
  }
}
