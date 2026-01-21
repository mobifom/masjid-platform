/**
 * Volunteer Registration Screen
 */

import { useEffect, useState } from 'react';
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
} from 'react-native';
import { Stack, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../src/store/authStore';
import { api } from '../src/services/api';
import { COLORS, ORG_NAME } from '../src/constants/config';

const VOLUNTEER_AREAS = [
  { id: 'events', label: 'Event Support', icon: 'calendar-outline' },
  { id: 'education', label: 'Education & Teaching', icon: 'school-outline' },
  { id: 'youth', label: 'Youth Programs', icon: 'people-outline' },
  { id: 'community', label: 'Community Outreach', icon: 'heart-outline' },
  { id: 'admin', label: 'Administrative', icon: 'document-text-outline' },
  { id: 'maintenance', label: 'Maintenance & Cleaning', icon: 'construct-outline' },
  { id: 'fundraising', label: 'Fundraising', icon: 'cash-outline' },
  { id: 'media', label: 'Media & Communications', icon: 'megaphone-outline' },
];

const AVAILABILITY_OPTIONS = [
  { id: 'weekday_morning', label: 'Weekday Mornings' },
  { id: 'weekday_afternoon', label: 'Weekday Afternoons' },
  { id: 'weekday_evening', label: 'Weekday Evenings' },
  { id: 'weekend_morning', label: 'Weekend Mornings' },
  { id: 'weekend_afternoon', label: 'Weekend Afternoons' },
  { id: 'weekend_evening', label: 'Weekend Evenings' },
];

export default function VolunteerScreen() {
  const { user } = useAuthStore();

  // Form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [selectedAvailability, setSelectedAvailability] = useState<string[]>([]);
  const [skills, setSkills] = useState('');
  const [message, setMessage] = useState('');

  // UI state
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAlreadyRegistered, setIsAlreadyRegistered] = useState(false);
  const [volunteerStatus, setVolunteerStatus] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Check volunteer status and pre-fill user data
  useEffect(() => {
    checkVolunteerStatus();
    if (user) {
      setFirstName(user.first_name || user.name?.split(' ')[0] || '');
      setLastName(user.last_name || user.name?.split(' ').slice(1).join(' ') || '');
      setEmail(user.email || '');
    }
  }, [user]);

  const checkVolunteerStatus = async () => {
    try {
      const response = await api.getVolunteerStatus();
      if (response.success && response.is_volunteer) {
        setIsAlreadyRegistered(true);
        setVolunteerStatus(response.volunteer?.status || 'pending');
      }
    } catch (error) {
      console.error('Failed to check volunteer status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleArea = (areaId: string) => {
    setSelectedAreas((prev) =>
      prev.includes(areaId)
        ? prev.filter((id) => id !== areaId)
        : [...prev, areaId]
    );
  };

  const toggleAvailability = (availId: string) => {
    setSelectedAvailability((prev) =>
      prev.includes(availId)
        ? prev.filter((id) => id !== availId)
        : [...prev, availId]
    );
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }

    if (!lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }

    if (!email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!phone.trim()) {
      newErrors.phone = 'Phone number is required';
    }

    if (selectedAreas.length === 0) {
      newErrors.areas = 'Please select at least one area of interest';
    }

    if (selectedAvailability.length === 0) {
      newErrors.availability = 'Please select at least one availability option';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      const volunteerData = {
        first_name: firstName,
        last_name: lastName,
        email: email,
        phone: phone,
        areas_of_interest: selectedAreas,
        availability: selectedAvailability,
        skills: skills,
        message: message,
      };

      const response = await api.registerVolunteer(volunteerData);

      if (response.success) {
        Alert.alert(
          'Thank You!',
          'Your volunteer registration has been submitted successfully. We will contact you soon with volunteer opportunities.',
          [
            {
              text: 'OK',
              onPress: () => router.back(),
            },
          ]
        );
      } else {
        throw new Error(response.message || 'Registration failed');
      }
    } catch (error: any) {
      console.error('Volunteer registration error:', error);
      Alert.alert(
        'Registration Failed',
        error.response?.data?.message || error.message || 'An error occurred during registration'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Stack.Screen options={{ title: 'Volunteer' }} />
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (isAlreadyRegistered) {
    return (
      <View style={styles.alreadyRegisteredContainer}>
        <Stack.Screen options={{ title: 'Volunteer' }} />
        <Ionicons name="checkmark-circle" size={80} color={COLORS.success} />
        <Text style={styles.alreadyRegisteredTitle}>Already Registered</Text>
        <Text style={styles.alreadyRegisteredText}>
          You are already registered as a volunteer.
        </Text>
        <View style={styles.statusBadge}>
          <Text style={styles.statusLabel}>Status:</Text>
          <Text style={[
            styles.statusValue,
            volunteerStatus === 'active' && styles.statusActive,
            volunteerStatus === 'pending' && styles.statusPending,
          ]}>
            {volunteerStatus === 'active' ? 'Active' : 'Pending Review'}
          </Text>
        </View>
        <Text style={styles.alreadyRegisteredSubtext}>
          {volunteerStatus === 'pending'
            ? 'Our team will review your application and contact you soon with volunteer opportunities.'
            : 'Thank you for being part of our volunteer team!'}
        </Text>
        <TouchableOpacity
          style={styles.backButtonLarge}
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
      <Stack.Screen options={{ title: 'Volunteer Registration' }} />

      <ScrollView style={styles.scrollView} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <Ionicons name="hand-left" size={48} color={COLORS.primary} />
          <Text style={styles.headerTitle}>Join Our Volunteer Team</Text>
          <Text style={styles.headerSubtitle}>
            Make a difference in your community by volunteering at {ORG_NAME}
          </Text>
        </View>

        {/* Personal Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Information</Text>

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
              style={[styles.input, errors.email && styles.inputError]}
              value={email}
              onChangeText={setEmail}
              placeholder="Enter email address"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            {errors.email && <Text style={styles.errorLabel}>{errors.email}</Text>}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Phone Number <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={[styles.input, errors.phone && styles.inputError]}
              value={phone}
              onChangeText={setPhone}
              placeholder="+64 XXX XXX XXX"
              keyboardType="phone-pad"
            />
            {errors.phone && <Text style={styles.errorLabel}>{errors.phone}</Text>}
          </View>
        </View>

        {/* Areas of Interest */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Areas of Interest <Text style={styles.required}>*</Text></Text>
          <Text style={styles.sectionSubtitle}>Select all that apply</Text>

          <View style={styles.optionsGrid}>
            {VOLUNTEER_AREAS.map((area) => (
              <TouchableOpacity
                key={area.id}
                style={[
                  styles.optionCard,
                  selectedAreas.includes(area.id) && styles.optionCardSelected,
                ]}
                onPress={() => toggleArea(area.id)}
              >
                <Ionicons
                  name={area.icon as any}
                  size={24}
                  color={selectedAreas.includes(area.id) ? COLORS.white : COLORS.primary}
                />
                <Text
                  style={[
                    styles.optionLabel,
                    selectedAreas.includes(area.id) && styles.optionLabelSelected,
                  ]}
                >
                  {area.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {errors.areas && <Text style={styles.errorLabel}>{errors.areas}</Text>}
        </View>

        {/* Availability */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Availability <Text style={styles.required}>*</Text></Text>
          <Text style={styles.sectionSubtitle}>When are you typically available?</Text>

          <View style={styles.checkboxList}>
            {AVAILABILITY_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.id}
                style={styles.checkboxRow}
                onPress={() => toggleAvailability(option.id)}
              >
                <View
                  style={[
                    styles.checkbox,
                    selectedAvailability.includes(option.id) && styles.checkboxChecked,
                  ]}
                >
                  {selectedAvailability.includes(option.id) && (
                    <Ionicons name="checkmark" size={16} color={COLORS.white} />
                  )}
                </View>
                <Text style={styles.checkboxLabel}>{option.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {errors.availability && <Text style={styles.errorLabel}>{errors.availability}</Text>}
        </View>

        {/* Skills & Experience */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Skills & Experience</Text>
          <Text style={styles.sectionSubtitle}>Tell us about any relevant skills or experience</Text>

          <TextInput
            style={[styles.input, styles.textArea]}
            value={skills}
            onChangeText={setSkills}
            placeholder="e.g., Teaching experience, event planning, first aid certified..."
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        {/* Additional Message */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Additional Message</Text>
          <Text style={styles.sectionSubtitle}>Anything else you'd like us to know?</Text>

          <TextInput
            style={[styles.input, styles.textArea]}
            value={message}
            onChangeText={setMessage}
            placeholder="Any additional information or questions..."
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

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
            <Text style={styles.submitButtonText}>Submit Registration</Text>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  alreadyRegisteredContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 24,
  },
  alreadyRegisteredTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.success,
    marginTop: 16,
  },
  alreadyRegisteredText: {
    fontSize: 16,
    color: COLORS.gray,
    textAlign: 'center',
    marginTop: 8,
  },
  alreadyRegisteredSubtext: {
    fontSize: 14,
    color: COLORS.gray,
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 20,
    gap: 8,
  },
  statusLabel: {
    fontSize: 14,
    color: COLORS.gray,
  },
  statusValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  statusActive: {
    color: COLORS.success,
  },
  statusPending: {
    color: '#F57C00',
  },
  backButtonLarge: {
    marginTop: 32,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  backButtonText: {
    color: COLORS.white,
    fontWeight: '600',
    fontSize: 16,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    backgroundColor: COLORS.white,
    padding: 24,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.black,
    marginTop: 12,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.gray,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  section: {
    backgroundColor: COLORS.white,
    padding: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: COLORS.gray,
    marginBottom: 16,
  },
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
  textArea: {
    minHeight: 100,
    paddingTop: 12,
  },
  errorLabel: {
    fontSize: 12,
    color: COLORS.error,
    marginTop: 4,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  optionCard: {
    width: '48%',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.lightGray,
  },
  optionCardSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  optionLabel: {
    fontSize: 13,
    color: COLORS.black,
    marginTop: 8,
    textAlign: 'center',
  },
  optionLabelSelected: {
    color: COLORS.white,
    fontWeight: '500',
  },
  checkboxList: {
    gap: 12,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
    fontSize: 14,
    color: COLORS.black,
  },
  bottomPadding: {
    height: 100,
  },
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
