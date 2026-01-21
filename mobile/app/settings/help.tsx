/**
 * Help & Support Screen
 */

import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, ORG_NAME, ORG_EMAIL, ORG_FEEDBACK_EMAIL } from '../../src/constants/config';

interface FAQItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FAQItem[] = [
  {
    question: 'How do I register for an event?',
    answer: 'Go to the Events tab, select an event, and tap "Register". Follow the prompts to complete your registration. For paid events, you\'ll be directed to our secure payment system.',
  },
  {
    question: 'How can I view my tickets?',
    answer: 'Your tickets are available in the Tickets tab. Each ticket includes a QR code that will be scanned at the event entrance.',
  },
  {
    question: 'How do I set up prayer time notifications?',
    answer: 'Go to Profile > Prayer Reminders. You can enable/disable notifications for each prayer and customize how many minutes before the prayer you want to be reminded.',
  },
  {
    question: 'How do I make a donation?',
    answer: 'Tap on "Donate" from the home screen. You can make a one-time donation or set up a recurring pledge through direct debit.',
  },
  {
    question: 'How do I become a volunteer?',
    answer: 'Tap on "Volunteer" from the home screen and fill out the registration form. Our team will review your application and contact you.',
  },
  {
    question: 'Can I get a refund for a paid event?',
    answer: 'Refund policies vary by event. Please contact us directly for refund requests. Contact details are available below.',
  },
  {
    question: 'How do I reset my password?',
    answer: 'On the login screen, tap "Forgot Password?" and enter your email. You\'ll receive a link to reset your password.',
  },
  {
    question: 'Why am I not receiving notifications?',
    answer: 'Make sure notifications are enabled in both the app settings (Profile > Notifications) and your device settings. Also check that you have a stable internet connection.',
  },
];

export default function HelpScreen() {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const handleContact = (type: 'email' | 'phone' | 'website') => {
    switch (type) {
      case 'email':
        Linking.openURL(`mailto:${ORG_EMAIL}?subject=${ORG_NAME} App Support`);
        break;
      case 'phone':
        Linking.openURL('tel:+6494436985');
        break;
      case 'website':
        Linking.openURL('https://nsia.org.nz');
        break;
    }
  };

  const handleFeedback = () => {
    Alert.alert(
      'Send Feedback',
      'How would you like to send feedback?',
      [
        {
          text: 'Email',
          onPress: () => Linking.openURL(`mailto:${ORG_FEEDBACK_EMAIL}?subject=${ORG_NAME} App Feedback`),
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Contact Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Contact Us</Text>
        <View style={styles.contactCard}>
          <TouchableOpacity style={styles.contactItem} onPress={() => handleContact('phone')}>
            <View style={styles.contactIcon}>
              <Ionicons name="call-outline" size={24} color={COLORS.primary} />
            </View>
            <View style={styles.contactContent}>
              <Text style={styles.contactLabel}>Phone</Text>
              <Text style={styles.contactValue}>09 443 6985</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.gray} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.contactItem} onPress={() => handleContact('email')}>
            <View style={styles.contactIcon}>
              <Ionicons name="mail-outline" size={24} color={COLORS.primary} />
            </View>
            <View style={styles.contactContent}>
              <Text style={styles.contactLabel}>Email</Text>
              <Text style={styles.contactValue}>info@nsia.org.nz</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.gray} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.contactItem} onPress={() => handleContact('website')}>
            <View style={styles.contactIcon}>
              <Ionicons name="globe-outline" size={24} color={COLORS.primary} />
            </View>
            <View style={styles.contactContent}>
              <Text style={styles.contactLabel}>Website</Text>
              <Text style={styles.contactValue}>nsia.org.nz</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.gray} />
          </TouchableOpacity>
        </View>
      </View>

      {/* FAQ Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
        <View style={styles.faqCard}>
          {FAQ_ITEMS.map((item, index) => (
            <View key={index}>
              <TouchableOpacity
                style={styles.faqItem}
                onPress={() => setExpandedIndex(expandedIndex === index ? null : index)}
              >
                <Text style={styles.faqQuestion}>{item.question}</Text>
                <Ionicons
                  name={expandedIndex === index ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color={COLORS.gray}
                />
              </TouchableOpacity>
              {expandedIndex === index && (
                <View style={styles.faqAnswer}>
                  <Text style={styles.faqAnswerText}>{item.answer}</Text>
                </View>
              )}
              {index < FAQ_ITEMS.length - 1 && <View style={styles.divider} />}
            </View>
          ))}
        </View>
      </View>

      {/* Feedback Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Feedback</Text>
        <TouchableOpacity style={styles.feedbackCard} onPress={handleFeedback}>
          <View style={styles.feedbackIcon}>
            <Ionicons name="chatbubble-ellipses-outline" size={32} color={COLORS.primary} />
          </View>
          <View style={styles.feedbackContent}>
            <Text style={styles.feedbackTitle}>Send Feedback</Text>
            <Text style={styles.feedbackText}>
              Help us improve the app by sharing your thoughts and suggestions
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={COLORS.gray} />
        </TouchableOpacity>
      </View>

      {/* Location Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Visit Us</Text>
        <View style={styles.locationCard}>
          <View style={styles.locationIcon}>
            <Ionicons name="location-outline" size={32} color={COLORS.primary} />
          </View>
          <View style={styles.locationContent}>
            <Text style={styles.locationName}>North Shore Islamic Association</Text>
            <Text style={styles.locationAddress}>46 Tawa Road, Albany</Text>
            <Text style={styles.locationAddress}>Auckland 0632, New Zealand</Text>
          </View>
          <TouchableOpacity
            style={styles.directionsButton}
            onPress={() => Linking.openURL('https://maps.google.com/?q=46+Tawa+Road+Albany+Auckland')}
          >
            <Ionicons name="navigate-outline" size={16} color={COLORS.white} />
            <Text style={styles.directionsText}>Get Directions</Text>
          </TouchableOpacity>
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
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.black,
    marginBottom: 12,
  },
  contactCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    overflow: 'hidden',
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  contactIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: `${COLORS.primary}10`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  contactContent: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 13,
    color: COLORS.gray,
    marginBottom: 2,
  },
  contactValue: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.lightGray,
    marginHorizontal: 16,
  },
  faqCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    overflow: 'hidden',
  },
  faqItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  faqQuestion: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.black,
    marginRight: 12,
  },
  faqAnswer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  faqAnswerText: {
    fontSize: 14,
    color: COLORS.gray,
    lineHeight: 20,
  },
  feedbackCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
  },
  feedbackIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: `${COLORS.primary}10`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  feedbackContent: {
    flex: 1,
  },
  feedbackTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 4,
  },
  feedbackText: {
    fontSize: 13,
    color: COLORS.gray,
    lineHeight: 18,
  },
  locationCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  locationIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: `${COLORS.primary}10`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  locationContent: {
    alignItems: 'center',
    marginBottom: 16,
  },
  locationName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 8,
    textAlign: 'center',
  },
  locationAddress: {
    fontSize: 14,
    color: COLORS.gray,
    textAlign: 'center',
  },
  directionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  directionsText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
});
