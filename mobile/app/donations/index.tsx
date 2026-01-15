/**
 * Donations Screen
 */

import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Stack, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/services/api';
import { COLORS } from '../../src/constants/config';
import type { DonationPledge } from '../../src/types';

export default function DonationsScreen() {
  const [donations, setDonations] = useState<DonationPledge[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDonations = async () => {
    try {
      const response = await api.getDonations();
      if (response.success) {
        setDonations(response.donations);
      }
    } catch (error) {
      console.error('Failed to load donations:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDonations();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDonations();
    setRefreshing(false);
  };

  const handleCancel = async (donation: DonationPledge) => {
    Alert.alert(
      'Cancel Pledge',
      'Are you sure you want to cancel this donation pledge?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.cancelDonation(donation.id);
              loadDonations();
            } catch (error) {
              Alert.alert('Error', 'Failed to cancel donation pledge');
            }
          },
        },
      ]
    );
  };

  const renderDonation = ({ item }: { item: DonationPledge }) => (
    <View style={styles.donationCard}>
      <View style={styles.donationHeader}>
        <View style={styles.amountContainer}>
          <Text style={styles.amount}>${item.amount}</Text>
          <Text style={styles.period}>{item.period_label}</Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            item.status === 'active' && styles.statusActive,
            item.status === 'pending' && styles.statusPending,
            item.status === 'cancelled' && styles.statusCancelled,
          ]}
        >
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>

      <View style={styles.donationDetails}>
        <View style={styles.detailRow}>
          <Ionicons name="business-outline" size={16} color={COLORS.gray} />
          <Text style={styles.detailText}>{item.bank_name}</Text>
        </View>
        <View style={styles.detailRow}>
          <Ionicons name="card-outline" size={16} color={COLORS.gray} />
          <Text style={styles.detailText}>{item.account_number}</Text>
        </View>
      </View>

      {item.status !== 'cancelled' && (
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => handleCancel(item)}
        >
          <Text style={styles.cancelButtonText}>Cancel Pledge</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'My Donations',
          headerRight: () => (
            <TouchableOpacity
              onPress={() => router.push('/donations/new')}
              style={styles.addButton}
            >
              <Ionicons name="add" size={24} color={COLORS.white} />
            </TouchableOpacity>
          ),
        }}
      />
      <FlatList
        style={styles.container}
        data={donations}
        renderItem={renderDonation}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="heart-outline" size={64} color={COLORS.lightGray} />
            <Text style={styles.emptyText}>No donation pledges</Text>
            <TouchableOpacity
              style={styles.createButton}
              onPress={() => router.push('/donations/new')}
            >
              <Text style={styles.createButtonText}>Create a Pledge</Text>
            </TouchableOpacity>
          </View>
        }
        ListHeaderComponent={
          donations.length > 0 ? (
            <View style={styles.infoCard}>
              <Ionicons name="information-circle" size={20} color={COLORS.info} />
              <Text style={styles.infoText}>
                Donation pledges are processed via automatic payment from your bank
                account. You can cancel a pledge at any time.
              </Text>
            </View>
          ) : null
        }
      />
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
  addButton: {
    marginRight: 8,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: `${COLORS.info}15`,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.gray,
    lineHeight: 20,
  },
  donationCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  donationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  amountContainer: {},
  amount: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  period: {
    fontSize: 14,
    color: COLORS.gray,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: COLORS.lightGray,
  },
  statusActive: {
    backgroundColor: `${COLORS.success}20`,
  },
  statusPending: {
    backgroundColor: `${COLORS.warning}20`,
  },
  statusCancelled: {
    backgroundColor: `${COLORS.gray}20`,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  donationDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 14,
    color: COLORS.gray,
  },
  cancelButton: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 14,
    color: COLORS.error,
    fontWeight: '500',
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
    marginBottom: 24,
  },
  createButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
  },
});
