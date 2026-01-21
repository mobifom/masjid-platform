/**
 * Donate Page - Register donation pledge
 */

import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../src/services/api';
import { COLORS, ORG_NAME } from '../src/constants/config';

interface BankOption {
  [key: string]: string;
}

interface PeriodOption {
  [key: string]: string;
}

interface NsiaBankDetails {
  bank: string;
  account_name: string;
  account_number: string;
}

export default function DonatePage() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [banks, setBanks] = useState<BankOption>({});
  const [periods, setPeriods] = useState<PeriodOption>({});
  const [nsiaBankDetails, setNsiaBankDetails] = useState<NsiaBankDetails | null>(null);

  // Form state
  const [selectedBank, setSelectedBank] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);

  useEffect(() => {
    loadOptions();
  }, []);

  const loadOptions = async () => {
    try {
      const response = await api.getDonationOptions();
      if (response.success) {
        setBanks(response.banks);
        setPeriods(response.periods);
        setNsiaBankDetails(response.nsia_bank_details);
      }
    } catch (error) {
      console.error('Failed to load donation options:', error);
      Alert.alert('Error', 'Failed to load donation options');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    // Validation
    if (!selectedBank) {
      Alert.alert('Error', 'Please select your bank');
      return;
    }
    if (!accountNumber || accountNumber.length < 10) {
      Alert.alert('Error', 'Please enter a valid account number');
      return;
    }
    if (!amount || parseFloat(amount) < 1) {
      Alert.alert('Error', 'Minimum donation amount is $1.00');
      return;
    }
    if (!selectedPeriod) {
      Alert.alert('Error', 'Please select a donation frequency');
      return;
    }
    if (!consentChecked) {
      Alert.alert('Error', 'Please confirm that you understand this is a pledge registration');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.registerDonationPledge({
        bank: selectedBank,
        account_number: accountNumber,
        amount: parseFloat(amount),
        period: selectedPeriod,
      });

      if (response.success) {
        router.replace({
          pathname: '/donate-success',
          params: {
            pledgeId: response.pledge.id,
            amount: response.pledge.amount,
            period: response.pledge.period_label,
            bankName: nsiaBankDetails?.bank || 'ANZ',
            accountNumber: nsiaBankDetails?.account_number || '',
            accountName: nsiaBankDetails?.account_name || '',
          },
        });
      }
    } catch (error: any) {
      console.error('Failed to register pledge:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to register donation pledge');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <Ionicons name="heart" size={48} color={COLORS.primary} />
        <Text style={styles.title}>Register Donation Pledge</Text>
        <Text style={styles.subtitle}>
          Support {ORG_NAME} with a recurring bank transfer
        </Text>
      </View>

      {/* Disclaimer */}
      <View style={styles.disclaimerBox}>
        <Ionicons name="information-circle" size={24} color="#856404" />
        <Text style={styles.disclaimerText}>
          This form registers your pledge to donate. You will need to set up the
          actual recurring payment through your bank's internet banking.
        </Text>
      </View>

      {/* NSIA Bank Details */}
      {nsiaBankDetails && (
        <View style={styles.bankDetailsCard}>
          <Text style={styles.bankDetailsTitle}>{ORG_NAME} Bank Details</Text>
          <View style={styles.bankDetailRow}>
            <Text style={styles.bankDetailLabel}>Bank:</Text>
            <Text style={styles.bankDetailValue}>{nsiaBankDetails.bank}</Text>
          </View>
          <View style={styles.bankDetailRow}>
            <Text style={styles.bankDetailLabel}>Account Name:</Text>
            <Text style={styles.bankDetailValue}>{nsiaBankDetails.account_name}</Text>
          </View>
          <View style={styles.bankDetailRow}>
            <Text style={styles.bankDetailLabel}>Account Number:</Text>
            <Text style={[styles.bankDetailValue, styles.accountNumber]}>
              {nsiaBankDetails.account_number}
            </Text>
          </View>
        </View>
      )}

      {/* Form */}
      <View style={styles.form}>
        {/* Bank Selection */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Your Bank *</Text>
          <View style={styles.optionsGrid}>
            {Object.entries(banks).map(([key, name]) => (
              <TouchableOpacity
                key={key}
                style={[
                  styles.optionButton,
                  selectedBank === key && styles.optionButtonSelected,
                ]}
                onPress={() => setSelectedBank(key)}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    selectedBank === key && styles.optionButtonTextSelected,
                  ]}
                >
                  {name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Account Number */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Your Account Number *</Text>
          <TextInput
            style={styles.input}
            value={accountNumber}
            onChangeText={setAccountNumber}
            placeholder="e.g., 01-0234-0567890-00"
            keyboardType="default"
            autoCapitalize="none"
          />
          <Text style={styles.helperText}>
            This helps us verify your donations
          </Text>
        </View>

        {/* Amount */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Donation Amount (NZD) *</Text>
          <View style={styles.amountInputContainer}>
            <Text style={styles.currencySymbol}>$</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        {/* Period Selection */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Donation Frequency *</Text>
          <View style={styles.periodGrid}>
            {Object.entries(periods).map(([key, name]) => (
              <TouchableOpacity
                key={key}
                style={[
                  styles.periodButton,
                  selectedPeriod === key && styles.periodButtonSelected,
                ]}
                onPress={() => setSelectedPeriod(key)}
              >
                <Text
                  style={[
                    styles.periodButtonText,
                    selectedPeriod === key && styles.periodButtonTextSelected,
                  ]}
                >
                  {name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Consent Checkbox */}
        <TouchableOpacity
          style={styles.consentRow}
          onPress={() => setConsentChecked(!consentChecked)}
        >
          <View style={[styles.checkbox, consentChecked && styles.checkboxChecked]}>
            {consentChecked && <Ionicons name="checkmark" size={16} color={COLORS.white} />}
          </View>
          <Text style={styles.consentText}>
            I understand that this is a pledge registration only. I will need to set up
            the recurring payment through my bank separately.
          </Text>
        </TouchableOpacity>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <>
              <Ionicons name="heart" size={20} color={COLORS.white} />
              <Text style={styles.submitButtonText}>Register Donation Pledge</Text>
            </>
          )}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.black,
    marginTop: 12,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.gray,
    marginTop: 4,
    textAlign: 'center',
  },
  disclaimerBox: {
    backgroundColor: '#fff3cd',
    borderRadius: 8,
    padding: 16,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 14,
    color: '#856404',
    lineHeight: 20,
  },
  bankDetailsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  bankDetailsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 12,
  },
  bankDetailRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  bankDetailLabel: {
    fontSize: 14,
    color: COLORS.gray,
    width: 120,
  },
  bankDetailValue: {
    fontSize: 14,
    color: COLORS.black,
    fontWeight: '500',
    flex: 1,
  },
  accountNumber: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  form: {
    gap: 20,
  },
  formGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.black,
  },
  input: {
    backgroundColor: COLORS.white,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  helperText: {
    fontSize: 12,
    color: COLORS.gray,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  optionButtonSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  optionButtonText: {
    fontSize: 14,
    color: COLORS.black,
  },
  optionButtonTextSelected: {
    color: COLORS.white,
    fontWeight: '600',
  },
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.gray,
    paddingLeft: 12,
  },
  amountInput: {
    flex: 1,
    padding: 12,
    fontSize: 18,
    fontWeight: '600',
  },
  periodGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    alignItems: 'center',
  },
  periodButtonSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  periodButtonText: {
    fontSize: 14,
    color: COLORS.black,
  },
  periodButtonTextSelected: {
    color: COLORS.white,
    fontWeight: '600',
  },
  consentRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    marginTop: 8,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: COLORS.lightGray,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  consentText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.gray,
    lineHeight: 20,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
});
