/**
 * My Tickets Screen
 */

import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/services/api';
import { COLORS } from '../../src/constants/config';
import type { Registration } from '../../src/types';

export default function TicketsScreen() {
  const [upcoming, setUpcoming] = useState<Registration[]>([]);
  const [past, setPast] = useState<Registration[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');

  const loadRegistrations = async () => {
    try {
      const response = await api.getRegistrations();
      if (response.success) {
        setUpcoming(response.upcoming);
        setPast(response.past);
      }
    } catch (error) {
      console.error('Failed to load registrations:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRegistrations();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRegistrations();
    setRefreshing(false);
  };

  const renderTicket = ({ item }: { item: Registration }) => (
    <TouchableOpacity
      style={styles.ticketCard}
      onPress={() => router.push(`/ticket/${item.submission_id}`)}
    >
      <View style={styles.ticketHeader}>
        <View style={styles.ticketDate}>
          <Text style={styles.ticketMonth}>
            {new Date(item.event_date).toLocaleDateString('en-NZ', { month: 'short' })}
          </Text>
          <Text style={styles.ticketDay}>
            {new Date(item.event_date).getDate()}
          </Text>
        </View>
        <View style={styles.ticketInfo}>
          <Text style={styles.ticketTitle} numberOfLines={2}>
            {item.event_title}
          </Text>
          <View style={styles.ticketMeta}>
            <Ionicons name="location-outline" size={14} color={COLORS.gray} />
            <Text style={styles.ticketMetaText} numberOfLines={1}>
              {item.event_location}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.ticketFooter}>
        <Text style={styles.ticketNumber}>{item.ticket_number}</Text>
        <View style={styles.ticketActions}>
          {item.checked_in ? (
            <View style={styles.checkedInBadge}>
              <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
              <Text style={styles.checkedInText}>Checked In</Text>
            </View>
          ) : (
            <Text style={styles.viewTicketText}>View Ticket</Text>
          )}
          <Ionicons name="chevron-forward" size={20} color={COLORS.gray} />
        </View>
      </View>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'upcoming' && styles.tabActive]}
          onPress={() => setActiveTab('upcoming')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'upcoming' && styles.tabTextActive,
            ]}
          >
            Upcoming ({upcoming.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'past' && styles.tabActive]}
          onPress={() => setActiveTab('past')}
        >
          <Text
            style={[styles.tabText, activeTab === 'past' && styles.tabTextActive]}
          >
            Past ({past.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* List */}
      <FlatList
        data={activeTab === 'upcoming' ? upcoming : past}
        renderItem={renderTicket}
        keyExtractor={(item) => item.submission_id.toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="ticket-outline" size={64} color={COLORS.lightGray} />
            <Text style={styles.emptyText}>
              {activeTab === 'upcoming'
                ? 'No upcoming events'
                : 'No past registrations'}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: 14,
    color: COLORS.gray,
    fontWeight: '500',
  },
  tabTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  ticketCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  ticketHeader: {
    flexDirection: 'row',
    padding: 16,
    gap: 16,
  },
  ticketDate: {
    width: 50,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    padding: 8,
  },
  ticketMonth: {
    fontSize: 12,
    color: COLORS.white,
    textTransform: 'uppercase',
  },
  ticketDay: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  ticketInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  ticketTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 4,
  },
  ticketMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ticketMetaText: {
    fontSize: 13,
    color: COLORS.gray,
    flex: 1,
  },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    paddingTop: 0,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
    marginTop: 0,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  ticketNumber: {
    fontSize: 12,
    color: COLORS.gray,
    fontFamily: 'monospace',
  },
  ticketActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  checkedInBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  checkedInText: {
    fontSize: 13,
    color: COLORS.success,
    fontWeight: '500',
  },
  viewTicketText: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 16,
    color: COLORS.gray,
    marginTop: 16,
  },
});
