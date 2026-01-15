/**
 * Prayer Times Screen
 */

import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePrayerStore } from '../../src/store/prayerStore';
import { COLORS, PRAYER_NAMES } from '../../src/constants/config';

const PRAYER_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  fajr: 'moon',
  sunrise: 'sunny',
  dhuhr: 'sunny',
  asr: 'partly-sunny',
  maghrib: 'cloudy-night',
  isha: 'moon',
};

export default function PrayerTimesScreen() {
  const {
    todayTimes,
    nextPrayer,
    isLoading,
    fetchTodayTimes,
    fetchNextPrayer,
  } = usePrayerStore();

  const [showIqamah, setShowIqamah] = useState(true);

  useEffect(() => {
    fetchTodayTimes();
    fetchNextPrayer();
  }, []);

  const onRefresh = async () => {
    await Promise.all([fetchTodayTimes(), fetchNextPrayer()]);
  };

  const today = new Date();
  const isFriday = today.getDay() === 5;

  const prayers = todayTimes
    ? [
        { name: 'fajr', time: todayTimes.fajr, iqamah: todayTimes.iqamah_fajr },
        { name: 'sunrise', time: todayTimes.sunrise, iqamah: null },
        { name: 'dhuhr', time: todayTimes.dhuhr, iqamah: todayTimes.iqamah_dhuhr },
        { name: 'asr', time: todayTimes.asr, iqamah: todayTimes.iqamah_asr },
        { name: 'maghrib', time: todayTimes.maghrib, iqamah: todayTimes.iqamah_maghrib },
        { name: 'isha', time: todayTimes.isha, iqamah: todayTimes.iqamah_isha },
      ]
    : [];

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={isLoading} onRefresh={onRefresh} />
      }
    >
      {/* Date Header */}
      <View style={styles.dateHeader}>
        <Text style={styles.dateText}>
          {today.toLocaleDateString('en-NZ', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </Text>
        {todayTimes?.hijri_date && (
          <Text style={styles.hijriDate}>{todayTimes.hijri_date}</Text>
        )}
      </View>

      {/* Jumu'ah Banner (Friday only) */}
      {isFriday && todayTimes?.jumuah_time && (
        <View style={styles.jumuahBanner}>
          <View style={styles.jumuahHeader}>
            <Ionicons name="star" size={20} color={COLORS.white} />
            <Text style={styles.jumuahTitle}>Jumu'ah (Friday Prayer)</Text>
          </View>
          <View style={styles.jumuahTimes}>
            <View style={styles.jumuahTimeBlock}>
              <Text style={styles.jumuahLabel}>Khutbah</Text>
              <Text style={styles.jumuahTime}>{todayTimes.jumuah_time}</Text>
            </View>
            {todayTimes.jumuah_iqamah && (
              <View style={styles.jumuahTimeBlock}>
                <Text style={styles.jumuahLabel}>Iqamah</Text>
                <Text style={styles.jumuahTime}>{todayTimes.jumuah_iqamah}</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Toggle Button */}
      <View style={styles.toggleContainer}>
        <TouchableOpacity
          style={[styles.toggleButton, !showIqamah && styles.toggleButtonActive]}
          onPress={() => setShowIqamah(false)}
        >
          <Text style={[styles.toggleText, !showIqamah && styles.toggleTextActive]}>
            Adhan Only
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleButton, showIqamah && styles.toggleButtonActive]}
          onPress={() => setShowIqamah(true)}
        >
          <Text style={[styles.toggleText, showIqamah && styles.toggleTextActive]}>
            With Iqamah
          </Text>
        </TouchableOpacity>
      </View>

      {/* Column Headers */}
      {showIqamah && (
        <View style={styles.columnHeaders}>
          <Text style={styles.columnHeaderLeft}>Prayer</Text>
          <View style={styles.columnHeaderRight}>
            <Text style={styles.columnHeaderText}>Adhan</Text>
            <Text style={styles.columnHeaderText}>Iqamah</Text>
          </View>
        </View>
      )}

      {/* Prayer Times List */}
      <View style={styles.prayersList}>
        {prayers.map((prayer) => {
          const isNext = nextPrayer?.name === prayer.name && !nextPrayer?.is_tomorrow;
          const hasIqamah = prayer.iqamah && prayer.name !== 'sunrise';

          return (
            <View
              key={prayer.name}
              style={[styles.prayerRow, isNext && styles.prayerRowActive]}
            >
              <View style={styles.prayerLeft}>
                <View
                  style={[
                    styles.iconContainer,
                    isNext && styles.iconContainerActive,
                  ]}
                >
                  <Ionicons
                    name={PRAYER_ICONS[prayer.name]}
                    size={24}
                    color={isNext ? COLORS.white : COLORS.primary}
                  />
                </View>
                <View>
                  <Text
                    style={[styles.prayerName, isNext && styles.prayerNameActive]}
                  >
                    {PRAYER_NAMES[prayer.name as keyof typeof PRAYER_NAMES]}
                  </Text>
                  {isNext && <Text style={styles.nextLabel}>Next Prayer</Text>}
                </View>
              </View>

              {showIqamah && hasIqamah ? (
                <View style={styles.timesContainer}>
                  <View style={styles.timeBlock}>
                    <Text style={[styles.timeLabel, isNext && styles.timeLabelActive]}>
                      Adhan
                    </Text>
                    <Text style={[styles.prayerTime, isNext && styles.prayerTimeActive]}>
                      {prayer.time || '--:--'}
                    </Text>
                  </View>
                  <View style={styles.timeBlock}>
                    <Text style={[styles.timeLabel, isNext && styles.timeLabelActive]}>
                      Iqamah
                    </Text>
                    <Text style={[styles.iqamahTime, isNext && styles.prayerTimeActive]}>
                      {prayer.iqamah || '--:--'}
                    </Text>
                  </View>
                </View>
              ) : (
                <Text style={[styles.prayerTime, isNext && styles.prayerTimeActive]}>
                  {prayer.time || '--:--'}
                </Text>
              )}
            </View>
          );
        })}
      </View>

      {/* Info */}
      <View style={styles.infoCard}>
        <Ionicons name="location" size={20} color={COLORS.gray} />
        <Text style={styles.infoText}>
          Prayer times for North Shore Islamic Association, Auckland
        </Text>
      </View>

      {/* Legend */}
      <View style={styles.legendCard}>
        <Text style={styles.legendTitle}>What's the difference?</Text>
        <View style={styles.legendItem}>
          <Text style={styles.legendLabel}>Adhan:</Text>
          <Text style={styles.legendDesc}>Time when the call to prayer begins</Text>
        </View>
        <View style={styles.legendItem}>
          <Text style={styles.legendLabel}>Iqamah:</Text>
          <Text style={styles.legendDesc}>Time when the congregation prayer starts</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  dateHeader: {
    backgroundColor: COLORS.primary,
    padding: 20,
    alignItems: 'center',
  },
  dateText: {
    fontSize: 18,
    color: COLORS.white,
    fontWeight: '600',
  },
  hijriDate: {
    fontSize: 14,
    color: COLORS.white,
    opacity: 0.8,
    marginTop: 4,
  },
  jumuahBanner: {
    backgroundColor: COLORS.secondary,
    margin: 16,
    marginBottom: 8,
    borderRadius: 12,
    padding: 16,
  },
  jumuahHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  jumuahTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  jumuahTimes: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  jumuahTimeBlock: {
    alignItems: 'center',
  },
  jumuahLabel: {
    fontSize: 12,
    color: COLORS.white,
    opacity: 0.8,
  },
  jumuahTime: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  toggleContainer: {
    flexDirection: 'row',
    margin: 16,
    marginBottom: 8,
    backgroundColor: COLORS.lightGray,
    borderRadius: 8,
    padding: 4,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
  },
  toggleButtonActive: {
    backgroundColor: COLORS.white,
  },
  toggleText: {
    fontSize: 14,
    color: COLORS.gray,
  },
  toggleTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  columnHeaders: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginHorizontal: 16,
    marginBottom: 4,
  },
  columnHeaderLeft: {
    fontSize: 12,
    color: COLORS.gray,
    fontWeight: '500',
  },
  columnHeaderRight: {
    flexDirection: 'row',
    gap: 32,
  },
  columnHeaderText: {
    fontSize: 12,
    color: COLORS.gray,
    fontWeight: '500',
    width: 50,
    textAlign: 'center',
  },
  prayersList: {
    backgroundColor: COLORS.white,
    margin: 16,
    marginTop: 8,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  prayerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  prayerRowActive: {
    backgroundColor: COLORS.primary,
  },
  prayerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: `${COLORS.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainerActive: {
    backgroundColor: COLORS.primaryDark,
  },
  prayerName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
  },
  prayerNameActive: {
    color: COLORS.white,
  },
  nextLabel: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 2,
  },
  timesContainer: {
    flexDirection: 'row',
    gap: 16,
  },
  timeBlock: {
    alignItems: 'center',
  },
  timeLabel: {
    fontSize: 10,
    color: COLORS.gray,
    marginBottom: 2,
  },
  timeLabelActive: {
    color: COLORS.white,
    opacity: 0.8,
  },
  prayerTime: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.black,
  },
  prayerTimeActive: {
    color: COLORS.white,
  },
  iqamahTime: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.secondary,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.gray,
  },
  legendCard: {
    backgroundColor: COLORS.white,
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 12,
  },
  legendTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 12,
  },
  legendItem: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  legendLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
    width: 60,
  },
  legendDesc: {
    fontSize: 13,
    color: COLORS.gray,
    flex: 1,
  },
});
