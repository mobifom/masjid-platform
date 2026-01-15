/**
 * Payment Success Screen
 * Displayed after successful Stripe payment
 */

import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useLocalSearchParams, Stack, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../src/services/api';
import { COLORS } from '../src/constants/config';

interface RegistrationResult {
  submission_id: number;
  ticket_number: string;
  event_id: number;
  event_title: string;
  event_date: string;
  location: string;
  total_attendees: number;
  amount_paid: number;
}

export default function PaymentSuccessScreen() {
  const { session_id } = useLocalSearchParams<{ session_id: string }>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [registration, setRegistration] = useState<RegistrationResult | null>(null);

  useEffect(() => {
    if (session_id) {
      verifyPayment();
    } else {
      setError('No payment session found');
      setIsLoading(false);
    }
  }, [session_id]);

  const verifyPayment = async () => {
    try {
      const response = await api.verifyPayment(session_id!);

      if (response.success && response.status === 'completed') {
        setRegistration(response.registration);
      } else if (response.status === 'pending') {
        setError('Payment is still being processed. Please wait a moment.');
      } else {
        setError(response.message || 'Payment verification failed');
      }
    } catch (err: any) {
      console.error('Payment verification error:', err);
      setError(err.response?.data?.message || 'Failed to verify payment');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: 'Processing Payment', headerShown: false }} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Verifying your payment...</Text>
          <Text style={styles.loadingSubtext}>Please don't close this screen</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: 'Payment Issue', headerShown: false }} />
        <View style={styles.centerContainer}>
          <View style={styles.iconCircle}>
            <Ionicons name="alert-circle" size={48} color={COLORS.warning} />
          </View>
          <Text style={styles.errorTitle}>Payment Issue</Text>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.replace('/(tabs)/tickets')}
          >
            <Text style={styles.primaryButtonText}>View My Tickets</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => router.replace('/(tabs)/events')}
          >
            <Text style={styles.secondaryButtonText}>Browse Events</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Registration Complete', headerShown: false }} />
      <View style={styles.centerContainer}>
        {/* Success Icon */}
        <View style={[styles.iconCircle, styles.successCircle]}>
          <Ionicons name="checkmark" size={48} color={COLORS.white} />
        </View>

        {/* Success Message */}
        <Text style={styles.successTitle}>Payment Successful!</Text>
        <Text style={styles.successSubtitle}>
          Your registration has been confirmed
        </Text>

        {/* Registration Details */}
        {registration && (
          <View style={styles.detailsCard}>
            <Text style={styles.eventTitle}>{registration.event_title}</Text>

            <View style={styles.detailRow}>
              <Ionicons name="calendar-outline" size={18} color={COLORS.gray} />
              <Text style={styles.detailText}>
                {new Date(registration.event_date).toLocaleDateString('en-NZ', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Ionicons name="location-outline" size={18} color={COLORS.gray} />
              <Text style={styles.detailText}>{registration.location}</Text>
            </View>

            <View style={styles.detailRow}>
              <Ionicons name="people-outline" size={18} color={COLORS.gray} />
              <Text style={styles.detailText}>
                {registration.total_attendees} attendee{registration.total_attendees !== 1 ? 's' : ''}
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.ticketRow}>
              <Text style={styles.ticketLabel}>Ticket Number</Text>
              <Text style={styles.ticketNumber}>{registration.ticket_number}</Text>
            </View>

            <View style={styles.amountRow}>
              <Text style={styles.amountLabel}>Amount Paid</Text>
              <Text style={styles.amountValue}>${registration.amount_paid.toFixed(2)} NZD</Text>
            </View>
          </View>
        )}

        {/* Confirmation Note */}
        <View style={styles.noteContainer}>
          <Ionicons name="mail-outline" size={18} color={COLORS.gray} />
          <Text style={styles.noteText}>
            A confirmation email with your ticket has been sent to your email address.
          </Text>
        </View>

        {/* Action Buttons */}
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.replace('/(tabs)/tickets')}
        >
          <Text style={styles.primaryButtonText}>View My Tickets</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.replace('/(tabs)/events')}
        >
          <Text style={styles.secondaryButtonText}>Browse More Events</Text>
        </TouchableOpacity>
      </View>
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
    padding: 24,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.black,
    marginTop: 24,
  },
  loadingSubtext: {
    fontSize: 14,
    color: COLORS.gray,
    marginTop: 8,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.lightGray,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  successCircle: {
    backgroundColor: COLORS.success,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 16,
    color: COLORS.gray,
    marginBottom: 32,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    color: COLORS.gray,
    textAlign: 'center',
    marginBottom: 32,
  },
  detailsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
    width: '100%',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 16,
    textAlign: 'center',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  detailText: {
    fontSize: 14,
    color: COLORS.gray,
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.lightGray,
    marginVertical: 16,
  },
  ticketRow: {
    alignItems: 'center',
    marginBottom: 12,
  },
  ticketLabel: {
    fontSize: 12,
    color: COLORS.gray,
    marginBottom: 4,
  },
  ticketNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 1,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amountLabel: {
    fontSize: 14,
    color: COLORS.gray,
  },
  amountValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.success,
  },
  noteContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    width: '100%',
    marginBottom: 24,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.gray,
    lineHeight: 18,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '600',
  },
});
