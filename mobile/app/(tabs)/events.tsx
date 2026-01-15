/**
 * Events Screen
 */

import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/services/api';
import { COLORS, DRUPAL_URL } from '../../src/constants/config';
import { useResponsive, getGridItemWidth } from '../../src/utils/responsive';
import type { Event } from '../../src/types';

export default function EventsScreen() {
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { width, isTablet, isLandscape, horizontalPadding, select } = useResponsive();

  // Calculate grid columns for tablets
  const numColumns = isTablet ? (isLandscape ? 3 : 2) : 1;
  const cardWidth = isTablet
    ? getGridItemWidth(width, numColumns, 12, horizontalPadding)
    : width - (horizontalPadding * 2);
  const imageSize = select(100, 120, 140);

  const loadEvents = async () => {
    try {
      const response = await api.getEvents();
      if (response.success) {
        setEvents(response.events);
      }
    } catch (error) {
      console.error('Failed to load events:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadEvents();
    setRefreshing(false);
  };

  const renderEvent = useCallback(({ item }: { item: Event }) => (
    <TouchableOpacity
      style={[
        styles.eventCard,
        { width: cardWidth },
        isTablet && styles.eventCardTablet,
      ]}
      onPress={() => router.push(`/event/${item.id}`)}
    >
      <View style={styles.eventContent}>
        <Text style={[styles.eventTitle, { fontSize: select(16, 17, 18) }]} numberOfLines={2}>
          {item.title}
        </Text>
        <View style={styles.metaItem}>
          <Ionicons name="calendar-outline" size={select(14, 15, 16)} color={COLORS.gray} />
          <Text style={[styles.metaText, { fontSize: select(13, 14, 15) }]}>
            {new Date(item.date).toLocaleDateString('en-NZ', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })}
            {item.time && ` at ${item.time}`}
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="location-outline" size={select(14, 15, 16)} color={COLORS.gray} />
          <Text style={[styles.metaText, { fontSize: select(13, 14, 15) }]} numberOfLines={1}>
            {item.location}
          </Text>
        </View>
        <View style={styles.eventFooter}>
          <View style={styles.priceContainer}>
            {item.is_free ? (
              <Text style={styles.freeLabel}>Free</Text>
            ) : (
              <Text style={styles.price}>${item.price}</Text>
            )}
          </View>
          {item.is_sold_out ? (
            <View style={styles.soldOutBadge}>
              <Text style={styles.soldOutText}>Sold Out</Text>
            </View>
          ) : !item.registration_open ? (
            <View style={styles.closedBadge}>
              <Text style={styles.closedText}>Closed</Text>
            </View>
          ) : (
            <View style={styles.openBadge}>
              <Text style={styles.openText}>Open</Text>
            </View>
          )}
        </View>
      </View>
      <View style={[styles.imageContainer, { width: imageSize, height: imageSize }]}>
        {item.image_url ? (
          <Image
            source={{ uri: `${DRUPAL_URL}${item.image_url}` }}
            style={[styles.eventImage, { width: imageSize, height: imageSize }]}
          />
        ) : (
          <View style={[styles.placeholderImage, { width: imageSize, height: imageSize }]}>
            <Ionicons name="calendar" size={select(32, 40, 48)} color={COLORS.lightGray} />
          </View>
        )}
      </View>
    </TouchableOpacity>
  ), [cardWidth, imageSize, isTablet, select]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      data={events}
      renderItem={renderEvent}
      keyExtractor={(item) => item.id.toString()}
      key={numColumns} // Force re-render when columns change
      numColumns={numColumns}
      contentContainerStyle={[
        styles.listContent,
        { paddingHorizontal: horizontalPadding },
      ]}
      columnWrapperStyle={numColumns > 1 ? styles.columnWrapper : undefined}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Ionicons name="calendar-outline" size={select(64, 80, 96)} color={COLORS.lightGray} />
          <Text style={[styles.emptyText, { fontSize: select(16, 18, 20) }]}>
            No upcoming events
          </Text>
        </View>
      }
    />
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
  listContent: {
    paddingVertical: 16,
    gap: 12,
  },
  columnWrapper: {
    gap: 12,
  },
  eventCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    flexDirection: 'row',
  },
  eventCardTablet: {
    marginBottom: 0,
  },
  eventContent: {
    flex: 1,
    padding: 12,
    justifyContent: 'space-between',
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 6,
    lineHeight: 20,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  metaText: {
    fontSize: 13,
    color: COLORS.gray,
    flex: 1,
  },
  eventFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  priceContainer: {},
  freeLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.success,
  },
  price: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  soldOutBadge: {
    backgroundColor: COLORS.error,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  soldOutText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
  },
  closedBadge: {
    backgroundColor: COLORS.gray,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  closedText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
  },
  openBadge: {
    backgroundColor: COLORS.success,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  openText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
  },
  imageContainer: {
    // Width and height set dynamically
  },
  eventImage: {
    backgroundColor: COLORS.lightGray,
  },
  placeholderImage: {
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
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
