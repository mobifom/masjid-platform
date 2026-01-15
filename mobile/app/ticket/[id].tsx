/**
 * Ticket Detail Screen with QR Code
 */

import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/services/api';
import { COLORS } from '../../src/constants/config';
import type { Ticket } from '../../src/types';

export default function TicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadTicket();
  }, [id]);

  const loadTicket = async () => {
    try {
      const response = await api.getTicket(Number(id));
      if (response.success) {
        setTicket(response.ticket);
      } else {
        setError('Failed to load ticket');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load ticket');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (error || !ticket) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={64} color={COLORS.error} />
        <Text style={styles.errorText}>{error || 'Ticket not found'}</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Your Ticket' }} />
      <ScrollView style={styles.container}>
        <View style={styles.ticketCard}>
          {/* Event Header */}
          <View style={styles.eventHeader}>
            <Text style={styles.eventTitle}>{ticket.event_title}</Text>
            <View style={styles.eventMeta}>
              <Ionicons name="calendar" size={16} color={COLORS.white} />
              <Text style={styles.eventMetaText}>
                {new Date(ticket.event_date).toLocaleDateString('en-NZ', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </Text>
            </View>
            <View style={styles.eventMeta}>
              <Ionicons name="location" size={16} color={COLORS.white} />
              <Text style={styles.eventMetaText}>{ticket.event_location}</Text>
            </View>
          </View>

          {/* Divider */}
          <View style={styles.divider}>
            <View style={styles.dividerCircleLeft} />
            <View style={styles.dividerLine} />
            <View style={styles.dividerCircleRight} />
          </View>

          {/* QR Code */}
          <View style={styles.qrContainer}>
            <Image
              source={{ uri: ticket.qr_code }}
              style={styles.qrCode}
              resizeMode="contain"
            />
            <Text style={styles.scanText}>Scan this code at check-in</Text>
          </View>

          {/* Ticket Details */}
          <View style={styles.details}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Ticket Number</Text>
              <Text style={styles.detailValue}>{ticket.ticket_number}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Attendee</Text>
              <Text style={styles.detailValue}>{ticket.attendee_name}</Text>
            </View>
            {ticket.number_of_guests > 0 && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Additional Guests</Text>
                <Text style={styles.detailValue}>{ticket.number_of_guests}</Text>
              </View>
            )}
          </View>

          {/* Check-in Status */}
          {ticket.checked_in && (
            <View style={styles.checkedInBanner}>
              <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />
              <View>
                <Text style={styles.checkedInText}>Checked In</Text>
                {ticket.check_in_time && (
                  <Text style={styles.checkedInTime}>
                    {new Date(ticket.check_in_time).toLocaleString('en-NZ')}
                  </Text>
                )}
              </View>
            </View>
          )}
        </View>

        {/* Instructions */}
        <View style={styles.instructions}>
          <Text style={styles.instructionsTitle}>Instructions</Text>
          <Text style={styles.instructionsText}>
            Please present this QR code at the event entrance for check-in.
            Make sure your screen brightness is turned up for easy scanning.
          </Text>
        </View>
      </ScrollView>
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
    textAlign: 'center',
  },
  ticketCard: {
    backgroundColor: COLORS.white,
    margin: 16,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  eventHeader: {
    backgroundColor: COLORS.primary,
    padding: 20,
  },
  eventTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: 12,
  },
  eventMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  eventMetaText: {
    fontSize: 14,
    color: COLORS.white,
    opacity: 0.9,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: -10,
  },
  dividerCircleLeft: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    marginLeft: -10,
  },
  dividerLine: {
    flex: 1,
    height: 2,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  dividerCircleRight: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    marginRight: -10,
  },
  qrContainer: {
    alignItems: 'center',
    padding: 24,
    paddingTop: 32,
  },
  qrCode: {
    width: 220,
    height: 220,
    borderRadius: 8,
  },
  scanText: {
    marginTop: 16,
    fontSize: 14,
    color: COLORS.gray,
  },
  details: {
    padding: 20,
    paddingTop: 0,
    gap: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailLabel: {
    fontSize: 14,
    color: COLORS.gray,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.black,
  },
  checkedInBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: `${COLORS.success}15`,
    padding: 16,
    margin: 16,
    marginTop: 0,
    borderRadius: 8,
  },
  checkedInText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.success,
  },
  checkedInTime: {
    fontSize: 12,
    color: COLORS.gray,
    marginTop: 2,
  },
  instructions: {
    padding: 16,
    paddingTop: 0,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 8,
  },
  instructionsText: {
    fontSize: 14,
    color: COLORS.gray,
    lineHeight: 20,
  },
});
