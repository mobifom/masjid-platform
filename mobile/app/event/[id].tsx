/**
 * Event Detail Screen
 */

import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, Stack, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/services/api';
import { COLORS, DRUPAL_URL } from '../../src/constants/config';
import type { Event } from '../../src/types';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [event, setEvent] = useState<Event | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadEvent();
  }, [id]);

  const loadEvent = async () => {
    try {
      const response = await api.getEvent(Number(id));
      if (response.success) {
        setEvent(response.event);
      }
    } catch (error) {
      console.error('Failed to load event:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = () => {
    if (!event) return;

    if (event.is_sold_out) {
      Alert.alert('Sold Out', 'This event is sold out.');
      return;
    }

    if (!event.registration_open) {
      Alert.alert('Registration Closed', 'Registration for this event is closed.');
      return;
    }

    // Navigate to registration form
    router.push(`/event-register/${event.id}` as any);
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={64} color={COLORS.error} />
        <Text style={styles.errorText}>Event not found</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: event.title }} />
      <ScrollView style={styles.container}>
        {/* Event Image */}
        {event.image_url && (
          <Image
            source={{ uri: `${DRUPAL_URL}${event.image_url}` }}
            style={styles.image}
          />
        )}

        {/* Event Details */}
        <View style={styles.content}>
          <Text style={styles.title}>{event.title}</Text>

          <View style={styles.metaContainer}>
            <View style={styles.metaItem}>
              <Ionicons name="calendar" size={20} color={COLORS.primary} />
              <View>
                <Text style={styles.metaLabel}>Date</Text>
                <Text style={styles.metaValue}>
                  {new Date(event.date).toLocaleDateString('en-NZ', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </Text>
              </View>
            </View>

            {event.time && (
              <View style={styles.metaItem}>
                <Ionicons name="time" size={20} color={COLORS.primary} />
                <View>
                  <Text style={styles.metaLabel}>Time</Text>
                  <Text style={styles.metaValue}>{event.time}</Text>
                </View>
              </View>
            )}

            <View style={styles.metaItem}>
              <Ionicons name="location" size={20} color={COLORS.primary} />
              <View>
                <Text style={styles.metaLabel}>Location</Text>
                <Text style={styles.metaValue}>{event.location}</Text>
              </View>
            </View>

            {event.capacity && (
              <View style={styles.metaItem}>
                <Ionicons name="people" size={20} color={COLORS.primary} />
                <View>
                  <Text style={styles.metaLabel}>Capacity</Text>
                  <Text style={styles.metaValue}>
                    {event.registered_count || 0} / {event.capacity} registered
                  </Text>
                </View>
              </View>
            )}
          </View>

          {/* Price */}
          <View style={styles.priceCard}>
            <Text style={styles.priceLabel}>Registration Fee</Text>
            {event.is_free ? (
              <Text style={styles.priceFree}>Free</Text>
            ) : (
              <Text style={styles.price}>${event.price}</Text>
            )}
          </View>

          {/* Description */}
          {event.description && (
            <View style={styles.descriptionContainer}>
              <Text style={styles.descriptionTitle}>About this event</Text>
              <Text style={styles.description}>{event.description}</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Register Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.registerButton,
            (event.is_sold_out || !event.registration_open) &&
              styles.registerButtonDisabled,
          ]}
          onPress={handleRegister}
          disabled={event.is_sold_out || !event.registration_open}
        >
          <Text style={styles.registerButtonText}>
            {event.is_sold_out
              ? 'Sold Out'
              : !event.registration_open
              ? 'Registration Closed'
              : event.is_free
              ? 'Register Now'
              : `Register - $${event.price}`}
          </Text>
        </TouchableOpacity>
      </View>
    </>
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.error,
    marginTop: 16,
  },
  image: {
    width: '100%',
    height: 220,
    backgroundColor: COLORS.lightGray,
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: 20,
  },
  metaContainer: {
    gap: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  metaLabel: {
    fontSize: 12,
    color: COLORS.gray,
  },
  metaValue: {
    fontSize: 15,
    color: COLORS.black,
    marginTop: 2,
  },
  priceCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    marginTop: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 14,
    color: COLORS.gray,
  },
  priceFree: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.success,
  },
  price: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  descriptionContainer: {
    marginTop: 24,
  },
  descriptionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    color: COLORS.gray,
    lineHeight: 24,
  },
  footer: {
    backgroundColor: COLORS.white,
    padding: 16,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  registerButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  registerButtonDisabled: {
    backgroundColor: COLORS.gray,
  },
  registerButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.white,
  },
});
