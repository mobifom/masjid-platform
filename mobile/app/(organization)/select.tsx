/**
 * Organization Selection Screen
 *
 * First screen users see to select their masjid/organization
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useOrganizationStore, Organization } from '../../src/store/organizationStore';
import {
  getOrganizations,
  getNearbyOrganizations,
  searchOrganizations,
} from '../../src/services/organizations';
import { COLORS } from '../../src/constants/config';

export default function OrganizationSelectScreen() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [filteredOrgs, setFilteredOrgs] = useState<Organization[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [locationPermission, setLocationPermission] = useState<boolean | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  const setOrganization = useOrganizationStore((state) => state.setOrganization);

  // Load organizations
  const loadOrganizations = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setIsLoading(true);

      let orgs: Organization[];

      // Try to get nearby organizations if we have location
      if (userLocation) {
        try {
          orgs = await getNearbyOrganizations({
            lat: userLocation.lat,
            lng: userLocation.lng,
            radius: 100,
          });

          // If no nearby orgs, get all orgs
          if (orgs.length === 0) {
            orgs = await getOrganizations();
          }
        } catch {
          orgs = await getOrganizations();
        }
      } else {
        orgs = await getOrganizations();
      }

      setOrganizations(orgs);
      setFilteredOrgs(orgs);
    } catch (error) {
      console.error('Error loading organizations:', error);
      Alert.alert('Error', 'Failed to load organizations. Please try again.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [userLocation]);

  // Request location permission
  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationPermission(status === 'granted');

      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({});
        setUserLocation({
          lat: location.coords.latitude,
          lng: location.coords.longitude,
        });
      }
    } catch (error) {
      console.error('Error getting location:', error);
      setLocationPermission(false);
    }
  };

  useEffect(() => {
    requestLocationPermission();
  }, []);

  useEffect(() => {
    loadOrganizations();
  }, [userLocation, loadOrganizations]);

  // Handle search
  const handleSearch = useCallback(async (query: string) => {
    setSearchQuery(query);

    if (!query.trim()) {
      setFilteredOrgs(organizations);
      return;
    }

    // Local filter for immediate response
    const localFiltered = organizations.filter(
      (org) =>
        org.name.toLowerCase().includes(query.toLowerCase()) ||
        org.short_name.toLowerCase().includes(query.toLowerCase()) ||
        org.address_city?.toLowerCase().includes(query.toLowerCase())
    );
    setFilteredOrgs(localFiltered);

    // Also search API for more results
    try {
      const results = await searchOrganizations({ q: query });
      // Merge with local results, removing duplicates
      const merged = [...localFiltered];
      results.forEach((org) => {
        if (!merged.find((o) => o.id === org.id)) {
          merged.push(org);
        }
      });
      setFilteredOrgs(merged);
    } catch {
      // Keep local results on API error
    }
  }, [organizations]);

  // Handle organization selection
  const handleSelectOrganization = async (org: Organization) => {
    try {
      await setOrganization(org);
      router.replace('/(tabs)');
    } catch (error) {
      console.error('Error selecting organization:', error);
      Alert.alert('Error', 'Failed to select organization. Please try again.');
    }
  };

  // Render organization item
  const renderOrganizationItem = ({ item }: { item: Organization }) => (
    <TouchableOpacity
      style={styles.orgCard}
      onPress={() => handleSelectOrganization(item)}
      activeOpacity={0.7}
    >
      <View style={styles.orgIconContainer}>
        <Ionicons
          name={item.type === 'masjid' ? 'business' : 'home'}
          size={32}
          color={item.branding?.colors?.primary || COLORS.primary}
        />
      </View>
      <View style={styles.orgInfo}>
        <Text style={styles.orgName}>{item.name}</Text>
        <Text style={styles.orgShortName}>{item.short_name}</Text>
        {item.address_city && (
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={14} color={COLORS.gray} />
            <Text style={styles.orgLocation}>
              {item.address_city}
              {item.address_country ? `, ${item.address_country}` : ''}
            </Text>
          </View>
        )}
      </View>
      <Ionicons name="chevron-forward" size={24} color={COLORS.gray} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Select Your Masjid</Text>
        <Text style={styles.subtitle}>
          Choose your local masjid or Islamic center to get started
        </Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={COLORS.gray} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or city..."
          placeholderTextColor={COLORS.gray}
          value={searchQuery}
          onChangeText={handleSearch}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => handleSearch('')}>
            <Ionicons name="close-circle" size={20} color={COLORS.gray} />
          </TouchableOpacity>
        )}
      </View>

      {/* Location Status */}
      {locationPermission === false && (
        <TouchableOpacity
          style={styles.locationBanner}
          onPress={requestLocationPermission}
        >
          <Ionicons name="location-outline" size={18} color={COLORS.primary} />
          <Text style={styles.locationBannerText}>
            Enable location to find nearby masjids
          </Text>
        </TouchableOpacity>
      )}

      {/* Organizations List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading organizations...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredOrgs}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderOrganizationItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                setIsRefreshing(true);
                loadOrganizations(false);
              }}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="business-outline" size={64} color={COLORS.lightGray} />
              <Text style={styles.emptyText}>No organizations found</Text>
              <Text style={styles.emptySubtext}>
                {searchQuery
                  ? 'Try a different search term'
                  : 'Pull down to refresh'}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.white,
    opacity: 0.9,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    marginHorizontal: 20,
    marginTop: -20,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: COLORS.black,
  },
  locationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e8f5e9',
    marginHorizontal: 20,
    marginTop: 15,
    paddingVertical: 10,
    borderRadius: 8,
  },
  locationBannerText: {
    marginLeft: 8,
    color: COLORS.primary,
    fontSize: 14,
  },
  listContent: {
    padding: 20,
    paddingTop: 15,
  },
  orgCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  orgIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  orgInfo: {
    flex: 1,
  },
  orgName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 2,
  },
  orgShortName: {
    fontSize: 14,
    color: COLORS.gray,
    marginBottom: 4,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orgLocation: {
    fontSize: 13,
    color: COLORS.gray,
    marginLeft: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: COLORS.gray,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 50,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.gray,
    marginTop: 15,
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.gray,
    marginTop: 5,
  },
});
