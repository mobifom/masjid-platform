/**
 * Prayer Times Store (Zustand)
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../services/api';
import { STORAGE_KEYS } from '../constants/config';
import type { PrayerTimes, PrayerNotificationPref } from '../types';

interface PrayerStore {
  todayTimes: PrayerTimes | null;
  weekTimes: PrayerTimes[];
  nextPrayer: { name: string; time: string; is_tomorrow?: boolean } | null;
  preferences: PrayerNotificationPref[];
  isLoading: boolean;
  error: string | null;

  fetchTodayTimes: () => Promise<void>;
  fetchWeekTimes: () => Promise<void>;
  fetchNextPrayer: () => Promise<void>;
  fetchPreferences: () => Promise<void>;
  savePreferences: (prefs: PrayerNotificationPref[]) => Promise<boolean>;
  loadCachedTimes: () => Promise<void>;
}

export const usePrayerStore = create<PrayerStore>((set, get) => ({
  todayTimes: null,
  weekTimes: [],
  nextPrayer: null,
  preferences: [],
  isLoading: false,
  error: null,

  fetchTodayTimes: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.getPrayerTimes();
      if (response.success) {
        set({ todayTimes: response.prayer_times });
        // Cache the times
        await AsyncStorage.setItem(
          STORAGE_KEYS.PRAYER_TIMES_CACHE,
          JSON.stringify({ today: response.prayer_times, timestamp: Date.now() })
        );
      }
    } catch (error: any) {
      set({ error: error.message || 'Failed to fetch prayer times' });
      // Try to load from cache
      await get().loadCachedTimes();
    } finally {
      set({ isLoading: false });
    }
  },

  fetchWeekTimes: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.getWeekPrayerTimes();
      if (response.success) {
        set({ weekTimes: response.week_times });
      }
    } catch (error: any) {
      set({ error: error.message || 'Failed to fetch week prayer times' });
    } finally {
      set({ isLoading: false });
    }
  },

  fetchNextPrayer: async () => {
    try {
      const response = await api.getNextPrayer();
      if (response.success) {
        set({ nextPrayer: response.next_prayer });
      }
    } catch (error: any) {
      console.error('Failed to fetch next prayer:', error);
    }
  },

  fetchPreferences: async () => {
    try {
      const response = await api.getPrayerPreferences();
      if (response.success) {
        set({ preferences: response.preferences });
      }
    } catch (error: any) {
      console.error('Failed to fetch prayer preferences:', error);
    }
  },

  savePreferences: async (prefs) => {
    try {
      const response = await api.savePrayerPreferences(prefs);
      if (response.success) {
        set({ preferences: prefs });
        return true;
      }
      return false;
    } catch (error: any) {
      console.error('Failed to save prayer preferences:', error);
      return false;
    }
  },

  loadCachedTimes: async () => {
    try {
      const cached = await AsyncStorage.getItem(STORAGE_KEYS.PRAYER_TIMES_CACHE);
      if (cached) {
        const { today, timestamp } = JSON.parse(cached);
        // Check if cache is from today
        const cacheDate = new Date(timestamp).toDateString();
        const todayDate = new Date().toDateString();
        if (cacheDate === todayDate) {
          set({ todayTimes: today });
        }
      }
    } catch (error) {
      console.error('Failed to load cached prayer times:', error);
    }
  },
}));
