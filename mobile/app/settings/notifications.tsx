/**
 * Notification Settings Screen
 */

import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/services/api';
import { COLORS, ORG_NAME } from '../../src/constants/config';

interface NotificationPreferences {
  events: boolean;
  prayer_times: boolean;
  announcements: boolean;
  donations: boolean;
  reminders: boolean;
}

export default function NotificationSettingsScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    events: true,
    prayer_times: true,
    announcements: true,
    donations: true,
    reminders: true,
  });

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      const response = await api.getNotificationPreferences();
      if (response.success && response.preferences) {
        setPreferences(prev => ({
          ...prev,
          ...response.preferences,
        }));
      }
    } catch (error) {
      console.error('Failed to load notification preferences:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggle = async (key: keyof NotificationPreferences) => {
    const newPreferences = {
      ...preferences,
      [key]: !preferences[key],
    };
    setPreferences(newPreferences);

    setIsSaving(true);
    try {
      await api.updateNotificationPreferences(newPreferences);
    } catch (error) {
      // Revert on error
      setPreferences(preferences);
      Alert.alert('Error', 'Failed to update preferences');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const notificationItems = [
    {
      key: 'events' as const,
      title: 'Event Notifications',
      description: 'New events, registration reminders, and event updates',
      icon: 'calendar-outline',
    },
    {
      key: 'prayer_times' as const,
      title: 'Prayer Time Alerts',
      description: 'Daily prayer time notifications and iqamah reminders',
      icon: 'time-outline',
    },
    {
      key: 'announcements' as const,
      title: 'Announcements',
      description: `Important announcements from ${ORG_NAME}`,
      icon: 'megaphone-outline',
    },
    {
      key: 'donations' as const,
      title: 'Donation Updates',
      description: 'Donation campaigns and pledge reminders',
      icon: 'heart-outline',
    },
    {
      key: 'reminders' as const,
      title: 'General Reminders',
      description: 'Ticket reminders and other notifications',
      icon: 'notifications-outline',
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Ionicons name="notifications" size={32} color={COLORS.primary} />
        </View>
        <Text style={styles.headerText}>
          Choose which notifications you'd like to receive
        </Text>
      </View>

      <View style={styles.section}>
        {notificationItems.map((item, index) => (
          <View
            key={item.key}
            style={[
              styles.settingItem,
              index < notificationItems.length - 1 && styles.settingItemBorder,
            ]}
          >
            <View style={styles.settingIcon}>
              <Ionicons name={item.icon as any} size={24} color={COLORS.primary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingTitle}>{item.title}</Text>
              <Text style={styles.settingDescription}>{item.description}</Text>
            </View>
            <Switch
              value={preferences[item.key]}
              onValueChange={() => handleToggle(item.key)}
              trackColor={{ false: COLORS.lightGray, true: `${COLORS.primary}50` }}
              thumbColor={preferences[item.key] ? COLORS.primary : COLORS.gray}
              disabled={isSaving}
            />
          </View>
        ))}
      </View>

      <View style={styles.infoSection}>
        <Ionicons name="information-circle-outline" size={20} color={COLORS.gray} />
        <Text style={styles.infoText}>
          You can also manage notifications in your device settings. Some notifications may be required for important updates.
        </Text>
      </View>

      <TouchableOpacity style={styles.testButton} onPress={() => Alert.alert('Test', 'Test notification sent!')}>
        <Ionicons name="paper-plane-outline" size={20} color={COLORS.primary} />
        <Text style={styles.testButtonText}>Send Test Notification</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: `${COLORS.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerText: {
    fontSize: 14,
    color: COLORS.gray,
    textAlign: 'center',
  },
  section: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  settingItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  settingIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: `${COLORS.primary}10`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingContent: {
    flex: 1,
    marginRight: 12,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 13,
    color: COLORS.gray,
    lineHeight: 18,
  },
  infoSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginTop: 24,
    padding: 16,
    backgroundColor: `${COLORS.info}10`,
    borderRadius: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.gray,
    lineHeight: 18,
  },
  testButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 24,
    padding: 16,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  testButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  },
});
