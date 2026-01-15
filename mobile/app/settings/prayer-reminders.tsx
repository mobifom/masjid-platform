/**
 * Prayer Reminders Settings Screen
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
import { COLORS } from '../../src/constants/config';

interface PrayerPreference {
  prayer_name: string;
  enabled: boolean;
  minutes_before: number;
}

const PRAYERS = [
  { key: 'fajr', name: 'Fajr', icon: 'sunny-outline' },
  { key: 'dhuhr', name: 'Dhuhr', icon: 'sunny' },
  { key: 'asr', name: 'Asr', icon: 'partly-sunny-outline' },
  { key: 'maghrib', name: 'Maghrib', icon: 'moon-outline' },
  { key: 'isha', name: 'Isha', icon: 'moon' },
  { key: 'jummah', name: 'Jummah', icon: 'people-outline' },
];

const REMINDER_OPTIONS = [
  { value: 0, label: 'At prayer time' },
  { value: 5, label: '5 minutes before' },
  { value: 10, label: '10 minutes before' },
  { value: 15, label: '15 minutes before' },
  { value: 30, label: '30 minutes before' },
];

export default function PrayerRemindersScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [preferences, setPreferences] = useState<Record<string, PrayerPreference>>({});
  const [expandedPrayer, setExpandedPrayer] = useState<string | null>(null);

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      const response = await api.getPrayerPreferences();
      if (response.success && response.preferences) {
        const prefsMap: Record<string, PrayerPreference> = {};
        response.preferences.forEach((pref: PrayerPreference) => {
          prefsMap[pref.prayer_name.toLowerCase()] = pref;
        });
        setPreferences(prefsMap);
      } else {
        // Initialize with defaults
        const defaults: Record<string, PrayerPreference> = {};
        PRAYERS.forEach(prayer => {
          defaults[prayer.key] = {
            prayer_name: prayer.key,
            enabled: true,
            minutes_before: 10,
          };
        });
        setPreferences(defaults);
      }
    } catch (error) {
      console.error('Failed to load prayer preferences:', error);
      // Initialize with defaults on error
      const defaults: Record<string, PrayerPreference> = {};
      PRAYERS.forEach(prayer => {
        defaults[prayer.key] = {
          prayer_name: prayer.key,
          enabled: true,
          minutes_before: 10,
        };
      });
      setPreferences(defaults);
    } finally {
      setIsLoading(false);
    }
  };

  const savePreferences = async (newPrefs: Record<string, PrayerPreference>) => {
    setIsSaving(true);
    try {
      const prefsArray = Object.values(newPrefs);
      await api.savePrayerPreferences(prefsArray);
    } catch (error) {
      Alert.alert('Error', 'Failed to save preferences');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = (prayerKey: string) => {
    const newPrefs = {
      ...preferences,
      [prayerKey]: {
        ...preferences[prayerKey],
        enabled: !preferences[prayerKey]?.enabled,
      },
    };
    setPreferences(newPrefs);
    savePreferences(newPrefs);
  };

  const handleMinutesChange = (prayerKey: string, minutes: number) => {
    const newPrefs = {
      ...preferences,
      [prayerKey]: {
        ...preferences[prayerKey],
        minutes_before: minutes,
      },
    };
    setPreferences(newPrefs);
    savePreferences(newPrefs);
    setExpandedPrayer(null);
  };

  const enableAll = () => {
    const newPrefs: Record<string, PrayerPreference> = {};
    PRAYERS.forEach(prayer => {
      newPrefs[prayer.key] = {
        prayer_name: prayer.key,
        enabled: true,
        minutes_before: preferences[prayer.key]?.minutes_before || 10,
      };
    });
    setPreferences(newPrefs);
    savePreferences(newPrefs);
  };

  const disableAll = () => {
    const newPrefs: Record<string, PrayerPreference> = {};
    PRAYERS.forEach(prayer => {
      newPrefs[prayer.key] = {
        prayer_name: prayer.key,
        enabled: false,
        minutes_before: preferences[prayer.key]?.minutes_before || 10,
      };
    });
    setPreferences(newPrefs);
    savePreferences(newPrefs);
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Ionicons name="time" size={32} color={COLORS.primary} />
        </View>
        <Text style={styles.headerText}>
          Set reminders for each prayer time
        </Text>
      </View>

      <View style={styles.quickActions}>
        <TouchableOpacity style={styles.quickButton} onPress={enableAll}>
          <Text style={styles.quickButtonText}>Enable All</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.quickButton, styles.quickButtonSecondary]} onPress={disableAll}>
          <Text style={[styles.quickButtonText, styles.quickButtonTextSecondary]}>Disable All</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        {PRAYERS.map((prayer, index) => {
          const pref = preferences[prayer.key] || { enabled: true, minutes_before: 10 };
          const isExpanded = expandedPrayer === prayer.key;

          return (
            <View key={prayer.key}>
              <View
                style={[
                  styles.prayerItem,
                  index < PRAYERS.length - 1 && !isExpanded && styles.prayerItemBorder,
                ]}
              >
                <View style={styles.prayerIcon}>
                  <Ionicons name={prayer.icon as any} size={24} color={COLORS.primary} />
                </View>
                <View style={styles.prayerContent}>
                  <Text style={styles.prayerName}>{prayer.name}</Text>
                  {pref.enabled && (
                    <TouchableOpacity
                      style={styles.timingButton}
                      onPress={() => setExpandedPrayer(isExpanded ? null : prayer.key)}
                    >
                      <Text style={styles.timingText}>
                        {REMINDER_OPTIONS.find(o => o.value === pref.minutes_before)?.label || 'At prayer time'}
                      </Text>
                      <Ionicons
                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                        size={16}
                        color={COLORS.primary}
                      />
                    </TouchableOpacity>
                  )}
                </View>
                <Switch
                  value={pref.enabled}
                  onValueChange={() => handleToggle(prayer.key)}
                  trackColor={{ false: COLORS.lightGray, true: `${COLORS.primary}50` }}
                  thumbColor={pref.enabled ? COLORS.primary : COLORS.gray}
                  disabled={isSaving}
                />
              </View>

              {isExpanded && pref.enabled && (
                <View style={styles.timingOptions}>
                  {REMINDER_OPTIONS.map(option => (
                    <TouchableOpacity
                      key={option.value}
                      style={[
                        styles.timingOption,
                        pref.minutes_before === option.value && styles.timingOptionSelected,
                      ]}
                      onPress={() => handleMinutesChange(prayer.key, option.value)}
                    >
                      <Text
                        style={[
                          styles.timingOptionText,
                          pref.minutes_before === option.value && styles.timingOptionTextSelected,
                        ]}
                      >
                        {option.label}
                      </Text>
                      {pref.minutes_before === option.value && (
                        <Ionicons name="checkmark" size={20} color={COLORS.primary} />
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          );
        })}
      </View>

      <View style={styles.infoSection}>
        <Ionicons name="information-circle-outline" size={20} color={COLORS.gray} />
        <Text style={styles.infoText}>
          Prayer times are fetched from the masjid's official schedule. Reminders will be sent based on your selected time before each prayer.
        </Text>
      </View>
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
  quickActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  quickButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  quickButtonSecondary: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  quickButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
  quickButtonTextSecondary: {
    color: COLORS.primary,
  },
  section: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    overflow: 'hidden',
  },
  prayerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  prayerItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  prayerIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: `${COLORS.primary}10`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  prayerContent: {
    flex: 1,
    marginRight: 12,
  },
  prayerName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
  },
  timingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  timingText: {
    fontSize: 13,
    color: COLORS.primary,
  },
  timingOptions: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  timingOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: COLORS.white,
    marginTop: 8,
    borderRadius: 8,
  },
  timingOptionSelected: {
    backgroundColor: `${COLORS.primary}10`,
  },
  timingOptionText: {
    fontSize: 14,
    color: COLORS.black,
  },
  timingOptionTextSelected: {
    color: COLORS.primary,
    fontWeight: '600',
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
});
