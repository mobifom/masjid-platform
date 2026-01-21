/**
 * Donate Page - Multiple donation methods
 * Supports: Stripe, Donorbox, Direct Bank Transfer, Offline Bank Pledge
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
  Linking,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { api } from '../src/services/api';
import { COLORS } from '../src/constants/config';
import { DonationSettings } from '../src/types';

type DonationMethod = 'stripe' | 'donorbox' | 'direct_bank' | 'offline_bank' | null;

interface BankOption {
  [key: string]: string;
}

interface PeriodOption {
  [key: string]: string;
}

export default function DonatePage() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [settings, setSettings] = useState<DonationSettings | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<DonationMethod>(null);

  // Stripe form state
  const [stripeAmount, setStripeAmount] = useState('');
  const [stripeIsRecurring, setStripeIsRecurring] = useState(false);
  const [stripeFrequency, setStripeFrequency] = useState('monthly');
  const [stripeCheckoutUrl, setStripeCheckoutUrl] = useState<string | null>(null);

  // Direct bank form state
  const [directBankAmount, setDirectBankAmount] = useState('');
  const [directBankIsRecurring, setDirectBankIsRecurring] = useState(false);
  const [directBankFrequency, setDirectBankFrequency] = useState('monthly');
  const [directBankResult, setDirectBankResult] = useState<{
    reference_code: string;
    bank_details: { bank: string; account_name: string; account_number: string };
  } | null>(null);

  // Offline bank pledge form state
  const [selectedBank, setSelectedBank] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [offlineAmount, setOfflineAmount] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await api.getDonationSettings();
      if (response.success) {
        setSettings(response.data || response);
      } else {
        // Fallback to old endpoint
        const optionsResponse = await api.getDonationOptions();
        if (optionsResponse.success) {
          setSettings({
            stripe_donations_enabled: false,
            stripe_recurring_enabled: false,
            donorbox_enabled: false,
            direct_bank_enabled: false,
            offline_bank_enabled: true,
            nsia_bank_details: optionsResponse.nsia_bank_details,
            banks: optionsResponse.banks,
            periods: optionsResponse.periods,
            suggested_amounts: [10, 25, 50, 100],
          });
        }
      }
    } catch (error) {
      console.error('Failed to load donation settings:', error);
      // Try fallback
      try {
        const optionsResponse = await api.getDonationOptions();
        if (optionsResponse.success) {
          setSettings({
            stripe_donations_enabled: false,
            stripe_recurring_enabled: false,
            donorbox_enabled: false,
            direct_bank_enabled: false,
            offline_bank_enabled: true,
            nsia_bank_details: optionsResponse.nsia_bank_details,
            banks: optionsResponse.banks,
            periods: optionsResponse.periods,
            suggested_amounts: [10, 25, 50, 100],
          });
        }
      } catch {
        Alert.alert('Error', 'Failed to load donation options');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleStripeCheckout = async () => {
    if (!stripeAmount || parseFloat(stripeAmount) < 1) {
      Alert.alert('Error', 'Minimum donation amount is $1.00');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.createStripeDonationCheckout({
        amount: parseFloat(stripeAmount),
        is_recurring: stripeIsRecurring,
        frequency: stripeIsRecurring ? stripeFrequency : undefined,
      });

      if (response.success && response.checkout_url) {
        // Open Stripe checkout in in-app WebView
        setStripeCheckoutUrl(response.checkout_url);
      }
    } catch (error: any) {
      console.error('Stripe checkout error:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to create checkout session');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDirectBankDonation = async () => {
    if (!directBankAmount || parseFloat(directBankAmount) < 1) {
      Alert.alert('Error', 'Minimum donation amount is $1.00');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.createDirectBankDonation({
        amount: parseFloat(directBankAmount),
        is_recurring: directBankIsRecurring,
        frequency: directBankIsRecurring ? directBankFrequency : undefined,
      });

      if (response.success) {
        setDirectBankResult({
          reference_code: response.reference_code,
          bank_details: response.bank_details,
        });
      }
    } catch (error: any) {
      console.error('Direct bank donation error:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to create donation');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOfflinePledgeSubmit = async () => {
    if (!selectedBank) {
      Alert.alert('Error', 'Please select your bank');
      return;
    }
    if (!accountNumber || accountNumber.length < 10) {
      Alert.alert('Error', 'Please enter a valid account number');
      return;
    }
    if (!offlineAmount || parseFloat(offlineAmount) < 1) {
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
        amount: parseFloat(offlineAmount),
        period: selectedPeriod,
      });

      if (response.success) {
        router.replace({
          pathname: '/donate-success',
          params: {
            method: 'offline_bank',
            pledgeId: response.pledge.id,
            amount: response.pledge.amount,
            period: response.pledge.period_label,
            bankName: settings?.nsia_bank_details?.bank || 'ANZ',
            accountNumber: settings?.nsia_bank_details?.account_number || '',
            accountName: settings?.nsia_bank_details?.account_name || '',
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

  const getAvailableMethods = () => {
    if (!settings) return [];
    const methods: { key: DonationMethod; label: string; icon: string; description: string }[] = [];

    if (settings.stripe_donations_enabled) {
      methods.push({
        key: 'stripe',
        label: 'Pay Online',
        icon: 'card',
        description: 'Credit/Debit card via Stripe',
      });
    }
    if (settings.donorbox_enabled) {
      methods.push({
        key: 'donorbox',
        label: 'Donorbox',
        icon: 'gift',
        description: 'Multiple payment options',
      });
    }
    if (settings.direct_bank_enabled) {
      methods.push({
        key: 'direct_bank',
        label: 'Bank Transfer',
        icon: 'business',
        description: 'Direct bank transfer with reference',
      });
    }
    if (settings.offline_bank_enabled) {
      methods.push({
        key: 'offline_bank',
        label: 'Recurring Pledge',
        icon: 'repeat',
        description: 'Set up recurring bank transfer',
      });
    }
    return methods;
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  // Render Stripe Checkout WebView
  if (selectedMethod === 'stripe' && stripeCheckoutUrl) {
    return (
      <View style={styles.webviewContainer}>
        <View style={styles.webviewHeader}>
          <TouchableOpacity
            onPress={() => {
              setStripeCheckoutUrl(null);
            }}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.black} />
          </TouchableOpacity>
          <Text style={styles.webviewTitle}>Complete Payment</Text>
        </View>
        <WebView
          source={{ uri: stripeCheckoutUrl }}
          style={styles.webview}
          startInLoadingState
          onNavigationStateChange={(navState) => {
            // Check for success/cancel URLs
            if (navState.url.includes('/payments/success') || navState.url.includes('/donate-success')) {
              setStripeCheckoutUrl(null);
              router.push('/donate-success?method=stripe');
            } else if (navState.url.includes('/payments/cancel')) {
              setStripeCheckoutUrl(null);
              Alert.alert('Payment Cancelled', 'Your donation was not completed.');
            }
          }}
          renderLoading={() => (
            <View style={styles.webviewLoading}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          )}
        />
      </View>
    );
  }

  // Render Donorbox WebView
  if (selectedMethod === 'donorbox' && settings?.donorbox_embed_url) {
    return (
      <View style={styles.webviewContainer}>
        <View style={styles.webviewHeader}>
          <TouchableOpacity onPress={() => setSelectedMethod(null)} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={COLORS.black} />
          </TouchableOpacity>
          <Text style={styles.webviewTitle}>Donate via Donorbox</Text>
        </View>
        <WebView
          source={{ uri: settings.donorbox_embed_url }}
          style={styles.webview}
          startInLoadingState
          renderLoading={() => (
            <View style={styles.webviewLoading}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          )}
        />
      </View>
    );
  }

  // Render Direct Bank Result
  if (selectedMethod === 'direct_bank' && directBankResult) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Ionicons name="checkmark-circle" size={64} color={COLORS.primary} />
          <Text style={styles.title}>Donation Registered</Text>
          <Text style={styles.subtitle}>Please complete the bank transfer</Text>
        </View>

        <View style={styles.referenceCard}>
          <Text style={styles.referenceLabel}>Your Reference Code</Text>
          <Text style={styles.referenceCode}>{directBankResult.reference_code}</Text>
          <Text style={styles.referenceNote}>
            Use this reference when making your bank transfer
          </Text>
        </View>

        <View style={styles.bankDetailsCard}>
          <Text style={styles.bankDetailsTitle}>Transfer To</Text>
          <View style={styles.bankDetailRow}>
            <Text style={styles.bankDetailLabel}>Bank:</Text>
            <Text style={styles.bankDetailValue}>{directBankResult.bank_details.bank}</Text>
          </View>
          <View style={styles.bankDetailRow}>
            <Text style={styles.bankDetailLabel}>Account Name:</Text>
            <Text style={styles.bankDetailValue}>{directBankResult.bank_details.account_name}</Text>
          </View>
          <View style={styles.bankDetailRow}>
            <Text style={styles.bankDetailLabel}>Account Number:</Text>
            <Text style={[styles.bankDetailValue, styles.accountNumberText]}>
              {directBankResult.bank_details.account_number}
            </Text>
          </View>
          <View style={styles.bankDetailRow}>
            <Text style={styles.bankDetailLabel}>Amount:</Text>
            <Text style={styles.bankDetailValue}>${directBankAmount}</Text>
          </View>
          <View style={styles.bankDetailRow}>
            <Text style={styles.bankDetailLabel}>Reference:</Text>
            <Text style={[styles.bankDetailValue, styles.accountNumberText]}>
              {directBankResult.reference_code}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.submitButton}
          onPress={() => router.push('/donations')}
        >
          <Text style={styles.submitButtonText}>View My Donations</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => {
            setDirectBankResult(null);
            setSelectedMethod(null);
          }}
        >
          <Text style={styles.secondaryButtonText}>Make Another Donation</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <Ionicons name="heart" size={48} color={COLORS.primary} />
        <Text style={styles.title}>Support NSIA</Text>
        <Text style={styles.subtitle}>Your donation helps our community thrive</Text>
      </View>

      {/* Method Selection */}
      {!selectedMethod && (
        <View style={styles.methodsContainer}>
          <Text style={styles.sectionTitle}>Choose Donation Method</Text>
          {getAvailableMethods().map((method) => (
            <TouchableOpacity
              key={method.key}
              style={styles.methodCard}
              onPress={() => setSelectedMethod(method.key)}
            >
              <View style={styles.methodIcon}>
                <Ionicons name={method.icon as any} size={28} color={COLORS.primary} />
              </View>
              <View style={styles.methodInfo}>
                <Text style={styles.methodLabel}>{method.label}</Text>
                <Text style={styles.methodDescription}>{method.description}</Text>
              </View>
              <Ionicons name="chevron-forward" size={24} color={COLORS.gray} />
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Stripe Form */}
      {selectedMethod === 'stripe' && (
        <View style={styles.formSection}>
          <TouchableOpacity onPress={() => setSelectedMethod(null)} style={styles.backLink}>
            <Ionicons name="arrow-back" size={20} color={COLORS.primary} />
            <Text style={styles.backLinkText}>Choose Different Method</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>Pay Online with Card</Text>

          {/* Suggested Amounts */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Select Amount</Text>
            <View style={styles.amountsGrid}>
              {(settings?.suggested_amounts || [10, 25, 50, 100]).map((amt) => (
                <TouchableOpacity
                  key={amt}
                  style={[
                    styles.amountButton,
                    stripeAmount === String(amt) && styles.amountButtonSelected,
                  ]}
                  onPress={() => setStripeAmount(String(amt))}
                >
                  <Text
                    style={[
                      styles.amountButtonText,
                      stripeAmount === String(amt) && styles.amountButtonTextSelected,
                    ]}
                  >
                    ${amt}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Custom Amount */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Or Enter Custom Amount</Text>
            <View style={styles.amountInputContainer}>
              <Text style={styles.currencySymbol}>$</Text>
              <TextInput
                style={styles.amountInput}
                value={stripeAmount}
                onChangeText={setStripeAmount}
                placeholder="0.00"
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          {/* Recurring Toggle */}
          {settings?.stripe_recurring_enabled && (
            <View style={styles.formGroup}>
              <TouchableOpacity
                style={styles.toggleRow}
                onPress={() => setStripeIsRecurring(!stripeIsRecurring)}
              >
                <View style={[styles.toggle, stripeIsRecurring && styles.toggleActive]}>
                  {stripeIsRecurring && <Ionicons name="checkmark" size={16} color={COLORS.white} />}
                </View>
                <Text style={styles.toggleLabel}>Make this a recurring donation</Text>
              </TouchableOpacity>

              {stripeIsRecurring && (
                <View style={styles.frequencyOptions}>
                  {['weekly', 'monthly', 'yearly'].map((freq) => (
                    <TouchableOpacity
                      key={freq}
                      style={[
                        styles.frequencyButton,
                        stripeFrequency === freq && styles.frequencyButtonSelected,
                      ]}
                      onPress={() => setStripeFrequency(freq)}
                    >
                      <Text
                        style={[
                          styles.frequencyButtonText,
                          stripeFrequency === freq && styles.frequencyButtonTextSelected,
                        ]}
                      >
                        {freq.charAt(0).toUpperCase() + freq.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          )}

          <TouchableOpacity
            style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
            onPress={handleStripeCheckout}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="card" size={20} color={COLORS.white} />
                <Text style={styles.submitButtonText}>
                  Donate ${stripeAmount || '0'}{stripeIsRecurring ? ` / ${stripeFrequency}` : ''}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Direct Bank Form */}
      {selectedMethod === 'direct_bank' && !directBankResult && (
        <View style={styles.formSection}>
          <TouchableOpacity onPress={() => setSelectedMethod(null)} style={styles.backLink}>
            <Ionicons name="arrow-back" size={20} color={COLORS.primary} />
            <Text style={styles.backLinkText}>Choose Different Method</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>Bank Transfer</Text>
          <Text style={styles.formDescription}>
            We'll generate a unique reference code for your transfer. Once you complete the transfer,
            we'll automatically match it to your donation.
          </Text>

          {/* Amount */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Donation Amount (NZD)</Text>
            <View style={styles.amountInputContainer}>
              <Text style={styles.currencySymbol}>$</Text>
              <TextInput
                style={styles.amountInput}
                value={directBankAmount}
                onChangeText={setDirectBankAmount}
                placeholder="0.00"
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          {/* Recurring Toggle */}
          <View style={styles.formGroup}>
            <TouchableOpacity
              style={styles.toggleRow}
              onPress={() => setDirectBankIsRecurring(!directBankIsRecurring)}
            >
              <View style={[styles.toggle, directBankIsRecurring && styles.toggleActive]}>
                {directBankIsRecurring && <Ionicons name="checkmark" size={16} color={COLORS.white} />}
              </View>
              <Text style={styles.toggleLabel}>This will be a recurring donation</Text>
            </TouchableOpacity>

            {directBankIsRecurring && (
              <View style={styles.frequencyOptions}>
                {['weekly', 'monthly'].map((freq) => (
                  <TouchableOpacity
                    key={freq}
                    style={[
                      styles.frequencyButton,
                      directBankFrequency === freq && styles.frequencyButtonSelected,
                    ]}
                    onPress={() => setDirectBankFrequency(freq)}
                  >
                    <Text
                      style={[
                        styles.frequencyButtonText,
                        directBankFrequency === freq && styles.frequencyButtonTextSelected,
                      ]}
                    >
                      {freq.charAt(0).toUpperCase() + freq.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <TouchableOpacity
            style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
            onPress={handleDirectBankDonation}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="business" size={20} color={COLORS.white} />
                <Text style={styles.submitButtonText}>Get Bank Details</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Offline Bank Pledge Form */}
      {selectedMethod === 'offline_bank' && (
        <View style={styles.formSection}>
          <TouchableOpacity onPress={() => setSelectedMethod(null)} style={styles.backLink}>
            <Ionicons name="arrow-back" size={20} color={COLORS.primary} />
            <Text style={styles.backLinkText}>Choose Different Method</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>Register Recurring Pledge</Text>

          {/* Disclaimer */}
          <View style={styles.disclaimerBox}>
            <Ionicons name="information-circle" size={24} color="#856404" />
            <Text style={styles.disclaimerText}>
              This form registers your pledge. You'll need to set up the recurring payment through
              your bank's internet banking.
            </Text>
          </View>

          {/* NSIA Bank Details */}
          {settings?.nsia_bank_details && (
            <View style={styles.bankDetailsCard}>
              <Text style={styles.bankDetailsTitle}>NSIA Bank Details</Text>
              <View style={styles.bankDetailRow}>
                <Text style={styles.bankDetailLabel}>Bank:</Text>
                <Text style={styles.bankDetailValue}>{settings.nsia_bank_details.bank}</Text>
              </View>
              <View style={styles.bankDetailRow}>
                <Text style={styles.bankDetailLabel}>Account Name:</Text>
                <Text style={styles.bankDetailValue}>{settings.nsia_bank_details.account_name}</Text>
              </View>
              <View style={styles.bankDetailRow}>
                <Text style={styles.bankDetailLabel}>Account Number:</Text>
                <Text style={[styles.bankDetailValue, styles.accountNumberText]}>
                  {settings.nsia_bank_details.account_number}
                </Text>
              </View>
            </View>
          )}

          {/* Bank Selection */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Your Bank *</Text>
            <View style={styles.optionsGrid}>
              {Object.entries(settings?.banks || {}).map(([key, name]) => (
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
            <Text style={styles.helperText}>This helps us verify your donations</Text>
          </View>

          {/* Amount */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Donation Amount (NZD) *</Text>
            <View style={styles.amountInputContainer}>
              <Text style={styles.currencySymbol}>$</Text>
              <TextInput
                style={styles.amountInput}
                value={offlineAmount}
                onChangeText={setOfflineAmount}
                placeholder="0.00"
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          {/* Period Selection */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Donation Frequency *</Text>
            <View style={styles.periodGrid}>
              {Object.entries(settings?.periods || {}).map(([key, name]) => (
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

          {/* Consent */}
          <TouchableOpacity
            style={styles.consentRow}
            onPress={() => setConsentChecked(!consentChecked)}
          >
            <View style={[styles.checkbox, consentChecked && styles.checkboxChecked]}>
              {consentChecked && <Ionicons name="checkmark" size={16} color={COLORS.white} />}
            </View>
            <Text style={styles.consentText}>
              I understand this is a pledge registration. I will set up the recurring payment
              through my bank separately.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
            onPress={handleOfflinePledgeSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="heart" size={20} color={COLORS.white} />
                <Text style={styles.submitButtonText}>Register Pledge</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 16,
  },
  methodsContainer: {
    gap: 12,
  },
  methodCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  methodIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: `${COLORS.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  methodInfo: {
    flex: 1,
  },
  methodLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
  },
  methodDescription: {
    fontSize: 13,
    color: COLORS.gray,
    marginTop: 2,
  },
  formSection: {
    gap: 16,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  backLinkText: {
    color: COLORS.primary,
    fontSize: 14,
  },
  formDescription: {
    fontSize: 14,
    color: COLORS.gray,
    lineHeight: 20,
    marginBottom: 8,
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
  amountsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  amountButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.lightGray,
    minWidth: 70,
    alignItems: 'center',
  },
  amountButtonSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  amountButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
  },
  amountButtonTextSelected: {
    color: COLORS.white,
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
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toggle: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: COLORS.lightGray,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  toggleLabel: {
    fontSize: 14,
    color: COLORS.black,
  },
  frequencyOptions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  frequencyButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    alignItems: 'center',
  },
  frequencyButtonSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  frequencyButtonText: {
    fontSize: 14,
    color: COLORS.black,
  },
  frequencyButtonTextSelected: {
    color: COLORS.white,
    fontWeight: '600',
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
  disclaimerBox: {
    backgroundColor: '#fff3cd',
    borderRadius: 8,
    padding: 16,
    flexDirection: 'row',
    gap: 12,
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
  accountNumberText: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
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
  secondaryButton: {
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  referenceCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  referenceLabel: {
    fontSize: 14,
    color: COLORS.gray,
    marginBottom: 8,
  },
  referenceCode: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.primary,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    letterSpacing: 2,
  },
  referenceNote: {
    fontSize: 12,
    color: COLORS.gray,
    marginTop: 8,
    textAlign: 'center',
  },
  webviewContainer: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  webviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
    gap: 12,
  },
  backButton: {
    padding: 4,
  },
  webviewTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.black,
  },
  webview: {
    flex: 1,
  },
  webviewLoading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
});
