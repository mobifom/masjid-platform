/**
 * Event Registration Screen
 * Handles both free and paid event registrations
 */

import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from 'react-native';
import { useLocalSearchParams, Stack, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/services/api';
import { useAuthStore } from '../../src/store/authStore';
import { COLORS, MOBILE_SCHEME } from '../../src/constants/config';

interface EventDetails {
  id: number;
  title: string;
  date: string;
  location: string;
  capacity: number | null;
  registered_count: number;
  available: number | null;
  is_sold_out: boolean;
  is_free: boolean;
  price: number;
  registration_open: boolean;
  disclaimer?: string;
  is_registered?: boolean;
}

interface GuestDetails {
  name: string;
  email: string;
  mobile: string;
}

export default function EventRegisterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuthStore();

  // Event state
  const [event, setEvent] = useState<EventDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [includePrimary, setIncludePrimary] = useState(true);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [numberOfGuests, setNumberOfGuests] = useState(0);
  const [guestDetails, setGuestDetails] = useState<GuestDetails[]>([]);
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);

  // Validation state
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Load event and pre-fill user data
  useEffect(() => {
    loadEvent();
    if (user) {
      setFirstName(user.first_name || user.name?.split(' ')[0] || '');
      setLastName(user.last_name || user.name?.split(' ').slice(1).join(' ') || '');
      setEmail(user.email || 'mobiletest@nsia.org.nz');
    } else {
      // Default test email for development
      setEmail('mobiletest@nsia.org.nz');
    }
  }, [id, user]);

  // Update guest details array when number of guests changes
  useEffect(() => {
    const currentLength = guestDetails.length;
    if (numberOfGuests > currentLength) {
      // Add new guest slots
      const newGuests = [...guestDetails];
      for (let i = currentLength; i < numberOfGuests; i++) {
        newGuests.push({ name: '', email: '', mobile: '' });
      }
      setGuestDetails(newGuests);
    } else if (numberOfGuests < currentLength) {
      // Remove excess guest slots
      setGuestDetails(guestDetails.slice(0, numberOfGuests));
    }
  }, [numberOfGuests]);

  const loadEvent = async () => {
    try {
      const [eventResponse, registrationsResponse] = await Promise.all([
        api.getEvent(Number(id)),
        api.getRegistrations(),
      ]);

      if (eventResponse.success) {
        const eventData = eventResponse.event;

        // Check if user is already registered for this event
        if (registrationsResponse.success) {
          const allRegistrations = [
            ...(registrationsResponse.upcoming || []),
            ...(registrationsResponse.past || []),
          ];
          const isRegistered = allRegistrations.some(
            (reg: any) => String(reg.event_id) === String(id)
          );
          eventData.is_registered = isRegistered;
        }

        setEvent(eventData);
      }
    } catch (error) {
      console.error('Failed to load event:', error);
      Alert.alert('Error', 'Failed to load event details');
    } finally {
      setIsLoading(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Check total attendees
    const totalAttendees = (includePrimary ? 1 : 0) + numberOfGuests;
    if (totalAttendees < 1) {
      newErrors.attendees = 'At least one attendee is required';
    }

    // Validate primary contact if included
    if (includePrimary) {
      if (!firstName.trim()) {
        newErrors.firstName = 'First name is required';
      } else if (!/^[a-zA-Z\s\-']+$/.test(firstName)) {
        newErrors.firstName = 'First name can only contain letters, spaces, and hyphens';
      }

      if (!lastName.trim()) {
        newErrors.lastName = 'Last name is required';
      } else if (!/^[a-zA-Z\s\-']+$/.test(lastName)) {
        newErrors.lastName = 'Last name can only contain letters, spaces, and hyphens';
      }

      if (!email.trim()) {
        newErrors.email = 'Email is required';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        newErrors.email = 'Please enter a valid email address';
      }
    }

    // Validate guest names
    for (let i = 0; i < numberOfGuests; i++) {
      if (!guestDetails[i]?.name?.trim()) {
        newErrors[`guest_${i}_name`] = `Guest ${i + 1} name is required`;
      }
    }

    // Validate disclaimer if required
    if (event?.disclaimer && !disclaimerAccepted) {
      newErrors.disclaimer = 'You must accept the terms and conditions';
    }

    // Check availability
    if (event?.capacity && event.available !== null) {
      if (totalAttendees > event.available) {
        newErrors.availability = `Only ${event.available} ticket(s) remaining`;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm() || !event) return;

    setIsSubmitting(true);

    try {
      const totalAttendees = (includePrimary ? 1 : 0) + numberOfGuests;

      const registrationData = {
        first_name: firstName,
        last_name: lastName,
        email: email,
        mobile: mobile,
        number_of_guests: numberOfGuests,
        include_primary: includePrimary,
        total_attendees: totalAttendees,
        guest_details: guestDetails.slice(0, numberOfGuests),
        disclaimer_accepted: disclaimerAccepted,
      };

      if (event.is_free) {
        // Free event - direct registration
        const response = await api.registerForEvent(event.id, registrationData);

        if (response.success) {
          Alert.alert(
            'Registration Successful!',
            `You have been registered for ${event.title}. A confirmation email has been sent to ${email}.`,
            [
              {
                text: 'View My Tickets',
                onPress: () => router.replace('/(tabs)/tickets'),
              },
              {
                text: 'OK',
                onPress: () => router.back(),
              },
            ]
          );
        } else {
          throw new Error(response.message || 'Registration failed');
        }
      } else {
        // Paid event - create checkout session
        // Send platform info so API can use correct return URLs
        const response = await api.createCheckoutSession(event.id, {
          ...registrationData,
          platform: Platform.OS,
        });

        if (response.success && response.checkout_url) {
          if (Platform.OS === 'web') {
            // For web, redirect directly to Stripe checkout
            window.location.href = response.checkout_url;
          } else {
            // For mobile, use in-app browser with deep link return
            const WebBrowser = await import('expo-web-browser');

            // Warm up the browser for faster loading
            await WebBrowser.warmUpAsync();

            try {
              const result = await WebBrowser.openAuthSessionAsync(
                response.checkout_url,
                `${MOBILE_SCHEME}://`
              );

              // Handle the result when browser is closed
              if (result.type === 'cancel' || result.type === 'dismiss') {
                // User closed the browser without completing payment
                Alert.alert(
                  'Payment Incomplete',
                  'You closed the payment window. Your registration was not completed.',
                  [{ text: 'OK' }]
                );
              }
              // If type is 'success', the deep link will be handled by the router
              // and navigate to payment-success or payment-cancel screens
            } finally {
              await WebBrowser.coolDownAsync();
            }
          }
        } else {
          throw new Error(response.message || 'Failed to create checkout session');
        }
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      Alert.alert(
        'Registration Failed',
        error.response?.data?.message || error.message || 'An error occurred during registration'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateGuestDetail = (index: number, field: keyof GuestDetails, value: string) => {
    const newGuests = [...guestDetails];
    newGuests[index] = { ...newGuests[index], [field]: value };
    setGuestDetails(newGuests);
  };

  const getTotalPrice = () => {
    if (!event || event.is_free) return 0;
    const totalAttendees = (includePrimary ? 1 : 0) + numberOfGuests;
    return totalAttendees * event.price;
  };

  const getTotalAttendees = () => {
    return (includePrimary ? 1 : 0) + numberOfGuests;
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

  if (event.is_sold_out) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="close-circle" size={64} color={COLORS.error} />
        <Text style={styles.errorTitle}>Event Sold Out</Text>
        <Text style={styles.errorText}>
          This event has reached its maximum capacity.
        </Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!event.registration_open) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="lock-closed" size={64} color={COLORS.gray} />
        <Text style={styles.errorTitle}>Registration Closed</Text>
        <Text style={styles.errorText}>
          Registration for this event is no longer available.
        </Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (event.is_registered) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="checkmark-circle" size={64} color={COLORS.success} />
        <Text style={styles.successTitle}>Already Registered</Text>
        <Text style={styles.errorText}>
          You are already registered for this event.
        </Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.replace('/(tabs)/tickets')}
        >
          <Text style={styles.primaryButtonText}>View My Tickets</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen options={{ title: 'Register' }} />

      <ScrollView style={styles.scrollView} keyboardShouldPersistTaps="handled">
        {/* Event Summary */}
        <View style={styles.eventSummary}>
          <Text style={styles.eventTitle}>{event.title}</Text>
          <View style={styles.eventMeta}>
            <View style={styles.metaRow}>
              <Ionicons name="calendar-outline" size={16} color={COLORS.gray} />
              <Text style={styles.metaText}>
                {new Date(event.date).toLocaleDateString('en-NZ', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Ionicons name="location-outline" size={16} color={COLORS.gray} />
              <Text style={styles.metaText}>{event.location}</Text>
            </View>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Price per person:</Text>
            {event.is_free ? (
              <Text style={styles.priceFree}>Free</Text>
            ) : (
              <Text style={styles.price}>${event.price.toFixed(2)} NZD</Text>
            )}
          </View>

          {/* Availability Warning */}
          {event.available !== null && event.available <= 5 && event.available > 0 && (
            <View style={styles.warningBanner}>
              <Ionicons name="warning" size={16} color={COLORS.warning} />
              <Text style={styles.warningText}>
                Only {event.available} ticket{event.available !== 1 ? 's' : ''} remaining!
              </Text>
            </View>
          )}
        </View>

        {/* Primary Contact Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Primary Contact</Text>

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Include me in the registration</Text>
            <Switch
              value={includePrimary}
              onValueChange={setIncludePrimary}
              trackColor={{ false: COLORS.lightGray, true: COLORS.primaryLight }}
              thumbColor={includePrimary ? COLORS.primary : COLORS.gray}
            />
          </View>

          {includePrimary && (
            <>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>First Name <Text style={styles.required}>*</Text></Text>
                <TextInput
                  style={[styles.input, errors.firstName && styles.inputError]}
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="Enter first name"
                  autoCapitalize="words"
                />
                {errors.firstName && <Text style={styles.errorLabel}>{errors.firstName}</Text>}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Last Name <Text style={styles.required}>*</Text></Text>
                <TextInput
                  style={[styles.input, errors.lastName && styles.inputError]}
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="Enter last name"
                  autoCapitalize="words"
                />
                {errors.lastName && <Text style={styles.errorLabel}>{errors.lastName}</Text>}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email <Text style={styles.required}>*</Text></Text>
                <TextInput
                  style={[styles.input, styles.inputDisabled]}
                  value={email}
                  editable={false}
                  placeholder="Email address"
                  keyboardType="email-address"
                />
                <Text style={styles.helperText}>Your ticket will be sent to this email</Text>
                {errors.email && <Text style={styles.errorLabel}>{errors.email}</Text>}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Mobile Number</Text>
                <TextInput
                  style={styles.input}
                  value={mobile}
                  onChangeText={setMobile}
                  placeholder="+64 XXX XXX XXX"
                  keyboardType="phone-pad"
                />
                <Text style={styles.helperText}>For event updates and reminders</Text>
              </View>
            </>
          )}
        </View>

        {/* Additional Guests Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Additional Guests</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Number of Additional Guests</Text>
            <View style={styles.numberInput}>
              <TouchableOpacity
                style={styles.numberButton}
                onPress={() => setNumberOfGuests(Math.max(0, numberOfGuests - 1))}
                disabled={numberOfGuests <= 0}
              >
                <Ionicons name="remove" size={24} color={numberOfGuests <= 0 ? COLORS.lightGray : COLORS.primary} />
              </TouchableOpacity>
              <Text style={styles.numberValue}>{numberOfGuests}</Text>
              <TouchableOpacity
                style={styles.numberButton}
                onPress={() => setNumberOfGuests(Math.min(10, numberOfGuests + 1))}
                disabled={numberOfGuests >= 10}
              >
                <Ionicons name="add" size={24} color={numberOfGuests >= 10 ? COLORS.lightGray : COLORS.primary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Guest Details */}
          {guestDetails.map((guest, index) => (
            <View key={index} style={styles.guestCard}>
              <Text style={styles.guestTitle}>Guest {index + 1}</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Name <Text style={styles.required}>*</Text></Text>
                <TextInput
                  style={[styles.input, errors[`guest_${index}_name`] && styles.inputError]}
                  value={guest.name}
                  onChangeText={(value) => updateGuestDetail(index, 'name', value)}
                  placeholder="Guest full name"
                  autoCapitalize="words"
                />
                {errors[`guest_${index}_name`] && (
                  <Text style={styles.errorLabel}>{errors[`guest_${index}_name`]}</Text>
                )}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  style={styles.input}
                  value={guest.email}
                  onChangeText={(value) => updateGuestDetail(index, 'email', value)}
                  placeholder="Guest email (optional)"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Mobile</Text>
                <TextInput
                  style={styles.input}
                  value={guest.mobile}
                  onChangeText={(value) => updateGuestDetail(index, 'mobile', value)}
                  placeholder="Guest mobile (optional)"
                  keyboardType="phone-pad"
                />
              </View>
            </View>
          ))}

          {errors.attendees && (
            <Text style={styles.errorLabel}>{errors.attendees}</Text>
          )}
        </View>

        {/* Disclaimer Section */}
        {event.disclaimer && (
          <View style={styles.section}>
            <View style={styles.disclaimerHeader}>
              <Ionicons name="warning" size={20} color="#F57C00" />
              <Text style={styles.disclaimerTitle}>Important Notice</Text>
            </View>
            <View style={styles.disclaimerBox}>
              <Text style={styles.disclaimerText}>{event.disclaimer}</Text>
            </View>
            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => setDisclaimerAccepted(!disclaimerAccepted)}
            >
              <View style={[styles.checkbox, disclaimerAccepted && styles.checkboxChecked]}>
                {disclaimerAccepted && <Ionicons name="checkmark" size={16} color={COLORS.white} />}
              </View>
              <Text style={styles.checkboxLabel}>
                I have read and agree to the above terms and conditions <Text style={styles.required}>*</Text>
              </Text>
            </TouchableOpacity>
            {errors.disclaimer && <Text style={styles.errorLabel}>{errors.disclaimer}</Text>}
          </View>
        )}

        {/* Order Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Order Summary</Text>
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Attendees</Text>
              <Text style={styles.summaryValue}>{getTotalAttendees()}</Text>
            </View>
            {!event.is_free && (
              <>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Price per person</Text>
                  <Text style={styles.summaryValue}>${event.price.toFixed(2)}</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.summaryRow}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.totalValue}>${getTotalPrice().toFixed(2)} NZD</Text>
                </View>
              </>
            )}
            {event.is_free && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Total</Text>
                <Text style={styles.priceFree}>Free</Text>
              </View>
            )}
          </View>

          {errors.availability && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={16} color={COLORS.error} />
              <Text style={styles.errorBannerText}>{errors.availability}</Text>
            </View>
          )}
        </View>

        {/* Security Note for Paid Events */}
        {!event.is_free && (
          <View style={styles.securityNote}>
            <Ionicons name="lock-closed" size={16} color={COLORS.gray} />
            <Text style={styles.securityText}>
              Payment is processed securely via Stripe. Your card details are never stored on our servers.
            </Text>
          </View>
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Submit Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.submitButtonText}>
              {event.is_free
                ? 'Complete Registration'
                : `Proceed to Payment - $${getTotalPrice().toFixed(2)}`}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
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
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.black,
    marginTop: 16,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.success,
    marginTop: 16,
  },
  errorText: {
    fontSize: 14,
    color: COLORS.gray,
    marginTop: 8,
    textAlign: 'center',
  },
  primaryButton: {
    marginTop: 24,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontWeight: '600',
  },
  backButton: {
    marginTop: 12,
    backgroundColor: COLORS.lightGray,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: COLORS.black,
    fontWeight: '600',
  },

  // Event Summary
  eventSummary: {
    backgroundColor: COLORS.white,
    padding: 16,
    marginBottom: 8,
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 12,
  },
  eventMeta: {
    gap: 8,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaText: {
    fontSize: 14,
    color: COLORS.gray,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  priceLabel: {
    fontSize: 14,
    color: COLORS.gray,
  },
  priceFree: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.success,
  },
  price: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF8E1',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  warningText: {
    fontSize: 14,
    color: '#F57C00',
    fontWeight: '500',
  },

  // Sections
  section: {
    backgroundColor: COLORS.white,
    padding: 16,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 16,
  },

  // Form Elements
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.black,
    marginBottom: 6,
  },
  required: {
    color: COLORS.error,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: COLORS.black,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  inputDisabled: {
    backgroundColor: '#F0F0F0',
    color: COLORS.gray,
  },
  helperText: {
    fontSize: 12,
    color: COLORS.gray,
    marginTop: 4,
  },
  errorLabel: {
    fontSize: 12,
    color: COLORS.error,
    marginTop: 4,
  },

  // Switch Row
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  switchLabel: {
    fontSize: 14,
    color: COLORS.black,
    flex: 1,
  },

  // Number Input
  numberInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  numberButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  numberValue: {
    fontSize: 24,
    fontWeight: '600',
    color: COLORS.black,
    minWidth: 40,
    textAlign: 'center',
  },

  // Guest Card
  guestCard: {
    backgroundColor: COLORS.background,
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  guestTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 12,
  },

  // Disclaimer
  disclaimerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  disclaimerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F57C00',
  },
  disclaimerBox: {
    backgroundColor: '#FFF8E1',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    maxHeight: 150,
    borderWidth: 1,
    borderColor: '#FFE082',
    borderLeftWidth: 4,
    borderLeftColor: '#F57C00',
  },
  disclaimerText: {
    fontSize: 14,
    color: '#5D4037',
    lineHeight: 20,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 14,
    color: COLORS.black,
    lineHeight: 20,
  },

  // Summary
  summaryCard: {
    backgroundColor: COLORS.background,
    borderRadius: 8,
    padding: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: COLORS.gray,
  },
  summaryValue: {
    fontSize: 14,
    color: COLORS.black,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.lightGray,
    marginVertical: 12,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFEBEE',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  errorBannerText: {
    fontSize: 14,
    color: COLORS.error,
    flex: 1,
  },

  // Security Note
  securityNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 16,
    backgroundColor: COLORS.white,
    marginBottom: 8,
  },
  securityText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.gray,
    lineHeight: 18,
  },

  bottomPadding: {
    height: 100,
  },

  // Footer
  footer: {
    backgroundColor: COLORS.white,
    padding: 16,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: COLORS.gray,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
  },
});
