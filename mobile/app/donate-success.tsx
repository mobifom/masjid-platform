/**
 * Donation Success Page - Shows confirmation after pledge registration
 */

import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, ORG_NAME } from '../src/constants/config';

export default function DonateSuccessPage() {
  const params = useLocalSearchParams<{
    pledgeId: string;
    amount: string;
    period: string;
    bankName: string;
    accountNumber: string;
    accountName: string;
  }>();

  const formatAmount = (amount: string) => {
    const num = parseFloat(amount);
    return isNaN(num) ? '$0.00' : `$${num.toFixed(2)}`;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Success Icon */}
      <View style={styles.iconContainer}>
        <View style={styles.iconCircle}>
          <Ionicons name="checkmark" size={48} color={COLORS.white} />
        </View>
      </View>

      {/* Success Message */}
      <Text style={styles.title}>Pledge Registered!</Text>
      <Text style={styles.subtitle}>
        Thank you for your commitment to support {ORG_NAME}
      </Text>

      {/* Pledge Summary */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Your Pledge</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Amount:</Text>
          <Text style={styles.summaryValue}>{formatAmount(params.amount)}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Frequency:</Text>
          <Text style={styles.summaryValue}>{params.period}</Text>
        </View>
      </View>

      {/* Next Steps */}
      <View style={styles.stepsCard}>
        <Text style={styles.stepsTitle}>Next Steps</Text>
        <Text style={styles.stepsIntro}>
          To complete your donation setup, please set up a recurring payment through your bank:
        </Text>

        <View style={styles.step}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>1</Text>
          </View>
          <Text style={styles.stepText}>
            Log in to your internet banking
          </Text>
        </View>

        <View style={styles.step}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>2</Text>
          </View>
          <Text style={styles.stepText}>
            Set up a recurring payment using the details below
          </Text>
        </View>

        <View style={styles.step}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>3</Text>
          </View>
          <Text style={styles.stepText}>
            Use your name as the payment reference
          </Text>
        </View>
      </View>

      {/* NSIA Bank Details */}
      <View style={styles.bankCard}>
        <View style={styles.bankHeader}>
          <Ionicons name="business" size={24} color={COLORS.primary} />
          <Text style={styles.bankTitle}>{ORG_NAME} Bank Details</Text>
        </View>

        <View style={styles.bankDetail}>
          <Text style={styles.bankLabel}>Bank:</Text>
          <Text style={styles.bankValue}>{params.bankName}</Text>
        </View>

        <View style={styles.bankDetail}>
          <Text style={styles.bankLabel}>Account Name:</Text>
          <Text style={styles.bankValue}>{params.accountName}</Text>
        </View>

        <View style={styles.bankDetail}>
          <Text style={styles.bankLabel}>Account Number:</Text>
          <Text style={[styles.bankValue, styles.accountNumber]}>
            {params.accountNumber}
          </Text>
        </View>
      </View>

      {/* Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.replace('/(tabs)/profile')}
        >
          <Ionicons name="person" size={20} color={COLORS.white} />
          <Text style={styles.primaryButtonText}>View My Donations</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.replace('/(tabs)')}
        >
          <Text style={styles.secondaryButtonText}>Back to Home</Text>
        </TouchableOpacity>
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
    padding: 16,
    paddingBottom: 32,
  },
  iconContainer: {
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 16,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.black,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.gray,
    textAlign: 'center',
    marginBottom: 24,
  },
  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: COLORS.gray,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.black,
  },
  stepsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  stepsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 8,
  },
  stepsIntro: {
    fontSize: 14,
    color: COLORS.gray,
    lineHeight: 20,
    marginBottom: 16,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberText: {
    color: COLORS.white,
    fontWeight: '600',
    fontSize: 14,
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.black,
    lineHeight: 20,
  },
  bankCard: {
    backgroundColor: '#e8f5e9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  bankHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  bankTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  },
  bankDetail: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  bankLabel: {
    fontSize: 14,
    color: COLORS.gray,
    width: 120,
  },
  bankValue: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.black,
    flex: 1,
  },
  accountNumber: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  buttonContainer: {
    gap: 12,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: COLORS.white,
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: COLORS.gray,
    fontSize: 16,
    fontWeight: '500',
  },
});
