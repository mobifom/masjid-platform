/**
 * Home/Dashboard Screen
 */

import { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/authStore';
import { usePrayerStore } from '../../src/store/prayerStore';
import { api } from '../../src/services/api';
import { COLORS, PRAYER_NAMES } from '../../src/constants/config';
import { useResponsive, getGridItemWidth } from '../../src/utils/responsive';

export default function HomeScreen() {
  const { user } = useAuthStore();
  const { nextPrayer, fetchNextPrayer, fetchTodayTimes } = usePrayerStore();
  const [dashboard, setDashboard] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const { width, isTablet, isLandscape, horizontalPadding, select } = useResponsive();

  // Calculate responsive grid columns for quick actions
  const actionColumns = isTablet ? (isLandscape ? 4 : 4) : 2;
  const actionCardWidth = getGridItemWidth(width, actionColumns, 12, horizontalPadding);

  const loadData = async () => {
    try {
      const [dashboardData] = await Promise.all([
        api.getDashboard(),
        fetchNextPrayer(),
        fetchTodayTimes(),
      ]);
      if (dashboardData.success) {
        setDashboard(dashboardData.dashboard);
      }
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // Responsive styles
  const responsiveStyles = useMemo(() => ({
    welcomeCard: {
      padding: select(24, 32, 40),
      paddingHorizontal: horizontalPadding,
    },
    userName: {
      fontSize: select(28, 34, 38),
    },
    prayerCard: {
      marginHorizontal: horizontalPadding,
    },
    prayerName: {
      fontSize: select(24, 28, 32),
    },
    section: {
      paddingHorizontal: horizontalPadding,
    },
    actionCard: {
      width: actionCardWidth,
      padding: select(16, 20, 24),
    },
    actionIcon: select(28, 32, 36),
  }), [width, isTablet, horizontalPadding, actionCardWidth, select]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={isTablet && isLandscape ? styles.tabletLandscapeContent : undefined}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Welcome */}
      <View style={[styles.welcomeCard, responsiveStyles.welcomeCard]}>
        <Text style={styles.welcomeText}>Assalamu Alaikum</Text>
        <Text style={[styles.userName, { fontSize: responsiveStyles.userName.fontSize }]}>
          {user?.name || 'Guest'}
        </Text>
      </View>

      {/* Next Prayer */}
      {nextPrayer && (
        <TouchableOpacity
          style={[styles.prayerCard, responsiveStyles.prayerCard]}
          onPress={() => router.push('/(tabs)/prayer-times')}
        >
          <View style={styles.prayerInfo}>
            <Text style={styles.prayerLabel}>Next Prayer</Text>
            <Text style={[styles.prayerName, { fontSize: responsiveStyles.prayerName.fontSize }]}>
              {PRAYER_NAMES[nextPrayer.name as keyof typeof PRAYER_NAMES] || nextPrayer.name}
            </Text>
            <Text style={styles.prayerTime}>{nextPrayer.time}</Text>
            {nextPrayer.is_tomorrow && (
              <Text style={styles.tomorrowLabel}>Tomorrow</Text>
            )}
          </View>
          <Ionicons name="chevron-forward" size={24} color={COLORS.white} />
        </TouchableOpacity>
      )}

      {/* Quick Stats */}
      <View style={[styles.statsContainer, { paddingHorizontal: horizontalPadding }]}>
        <TouchableOpacity
          style={[styles.statCard, styles.fullWidthCard]}
          onPress={() => router.push('/(tabs)/tickets')}
        >
          <View style={styles.statCardContent}>
            <Ionicons name="ticket" size={select(32, 40, 48)} color={COLORS.primary} />
            <View style={styles.statTextContainer}>
              <Text style={[styles.statNumber, { fontSize: select(24, 28, 32) }]}>
                {dashboard?.stats?.upcoming_events || 0}
              </Text>
              <Text style={styles.statLabel}>Upcoming Events</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={24} color={COLORS.gray} />
        </TouchableOpacity>
      </View>

      {/* Quick Actions */}
      <View style={[styles.section, responsiveStyles.section]}>
        <Text style={[styles.sectionTitle, { fontSize: select(18, 20, 22) }]}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity
            style={[styles.actionCard, responsiveStyles.actionCard]}
            onPress={() => router.push('/(tabs)/events')}
          >
            <Ionicons name="calendar-outline" size={responsiveStyles.actionIcon} color={COLORS.primary} />
            <Text style={styles.actionLabel}>Browse Events</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, responsiveStyles.actionCard]}
            onPress={() => router.push('/donate')}
          >
            <Ionicons name="heart-outline" size={responsiveStyles.actionIcon} color={COLORS.primary} />
            <Text style={styles.actionLabel}>Donate</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, responsiveStyles.actionCard]}
            onPress={() => router.push('/volunteer')}
          >
            <Ionicons name="hand-left-outline" size={responsiveStyles.actionIcon} color={COLORS.primary} />
            <Text style={styles.actionLabel}>Volunteer</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, responsiveStyles.actionCard]}
            onPress={() => router.push('/(tabs)/prayer-times')}
          >
            <Ionicons name="time-outline" size={responsiveStyles.actionIcon} color={COLORS.primary} />
            <Text style={styles.actionLabel}>Prayer Times</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Notifications */}
      {dashboard?.notifications?.length > 0 && (
        <View style={[styles.section, responsiveStyles.section]}>
          <Text style={[styles.sectionTitle, { fontSize: select(18, 20, 22) }]}>Announcements</Text>
          {dashboard.notifications.map((notif: any) => (
            <View key={notif.id} style={styles.notificationCard}>
              <Text style={styles.notificationTitle}>{notif.title}</Text>
              <Text style={styles.notificationMessage}>{notif.message}</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  tabletLandscapeContent: {
    maxWidth: 1200,
    alignSelf: 'center',
    width: '100%',
  },
  welcomeCard: {
    backgroundColor: COLORS.primary,
    padding: 24,
    paddingTop: 16,
  },
  welcomeText: {
    fontSize: 16,
    color: COLORS.white,
    opacity: 0.9,
  },
  userName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.white,
    marginTop: 4,
  },
  prayerCard: {
    backgroundColor: COLORS.primaryDark,
    marginHorizontal: 16,
    marginTop: -20,
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  prayerInfo: {},
  prayerLabel: {
    fontSize: 14,
    color: COLORS.white,
    opacity: 0.8,
  },
  prayerName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.white,
    marginTop: 4,
  },
  prayerTime: {
    fontSize: 18,
    color: COLORS.white,
    marginTop: 4,
  },
  tomorrowLabel: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  fullWidthCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  statTextContainer: {
    alignItems: 'flex-start',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.black,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.gray,
    marginTop: 2,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 12,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  actionLabel: {
    fontSize: 14,
    color: COLORS.black,
    marginTop: 8,
    textAlign: 'center',
  },
  notificationCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.secondary,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
  },
  notificationMessage: {
    fontSize: 14,
    color: COLORS.gray,
    marginTop: 4,
  },
});
