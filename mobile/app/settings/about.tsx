/**
 * About Organization Screen
 *
 * Dynamic about page that shows current organization info
 */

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
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { COLORS } from '../../src/constants/config';
import { useOrganizationStore } from '../../src/store/organizationStore';
import { useAuthStore } from '../../src/store/authStore';

export default function AboutScreen() {
  const organization = useOrganizationStore((state) => state.organization);
  const clearOrganization = useOrganizationStore((state) => state.clearOrganization);
  const logout = useAuthStore((state) => state.logout);

  const appVersion = Constants.expoConfig?.version || '1.0.0';
  const buildNumber = Constants.expoConfig?.ios?.buildNumber || Constants.expoConfig?.android?.versionCode || '1';

  const primaryColor = organization?.branding?.colors?.primary || COLORS.primary;

  const openLink = (url: string) => {
    if (url) {
      Linking.openURL(url);
    }
  };

  const handleSwitchOrganization = () => {
    Alert.alert(
      'Switch Organization',
      'Are you sure you want to switch to a different organization? You will be logged out.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Switch',
          style: 'destructive',
          onPress: async () => {
            await logout();
            await clearOrganization();
            router.replace('/(organization)/select');
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Logo & App Info */}
      <View style={styles.header}>
        <View style={[styles.logoContainer, { backgroundColor: primaryColor }]}>
          <Text style={styles.logoText}>
            {organization?.short_name?.substring(0, 4) || 'APP'}
          </Text>
        </View>
        <Text style={styles.appName}>{organization?.name || 'Masjid Platform'}</Text>
        <Text style={styles.version}>Version {appVersion} (Build {buildNumber})</Text>
      </View>

      {/* About Organization */}
      {organization?.description && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.card}>
            <Text style={styles.aboutText}>{organization.description}</Text>
          </View>
        </View>
      )}

      {/* Services */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Features</Text>
        <View style={styles.servicesGrid}>
          {organization?.features?.prayerTimes?.enabled !== false && (
            <View style={styles.serviceItem}>
              <Ionicons name="time-outline" size={28} color={primaryColor} />
              <Text style={styles.serviceText}>Prayer Times</Text>
            </View>
          )}
          {organization?.features?.events?.enabled !== false && (
            <View style={styles.serviceItem}>
              <Ionicons name="calendar-outline" size={28} color={primaryColor} />
              <Text style={styles.serviceText}>Events</Text>
            </View>
          )}
          {organization?.features?.donations?.enabled !== false && (
            <View style={styles.serviceItem}>
              <Ionicons name="heart-outline" size={28} color={primaryColor} />
              <Text style={styles.serviceText}>Donations</Text>
            </View>
          )}
          {organization?.features?.volunteers?.enabled !== false && (
            <View style={styles.serviceItem}>
              <Ionicons name="people-outline" size={28} color={primaryColor} />
              <Text style={styles.serviceText}>Volunteer</Text>
            </View>
          )}
        </View>
      </View>

      {/* Contact Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Contact</Text>
        <View style={styles.card}>
          {organization?.website && (
            <>
              <TouchableOpacity
                style={styles.linkItem}
                onPress={() => openLink(organization.website!)}
              >
                <Ionicons name="globe-outline" size={24} color={primaryColor} />
                <Text style={styles.linkText}>Website</Text>
                <Ionicons name="open-outline" size={18} color={COLORS.gray} />
              </TouchableOpacity>
              <View style={styles.divider} />
            </>
          )}

          {organization?.email && (
            <>
              <TouchableOpacity
                style={styles.linkItem}
                onPress={() => openLink(`mailto:${organization.email}`)}
              >
                <Ionicons name="mail-outline" size={24} color={primaryColor} />
                <Text style={styles.linkText}>{organization.email}</Text>
                <Ionicons name="open-outline" size={18} color={COLORS.gray} />
              </TouchableOpacity>
              <View style={styles.divider} />
            </>
          )}

          {organization?.phone && (
            <TouchableOpacity
              style={styles.linkItem}
              onPress={() => openLink(`tel:${organization.phone}`)}
            >
              <Ionicons name="call-outline" size={24} color={primaryColor} />
              <Text style={styles.linkText}>{organization.phone}</Text>
              <Ionicons name="open-outline" size={18} color={COLORS.gray} />
            </TouchableOpacity>
          )}

          {organization?.address_city && (
            <>
              <View style={styles.divider} />
              <View style={styles.linkItem}>
                <Ionicons name="location-outline" size={24} color={primaryColor} />
                <Text style={styles.linkText}>
                  {organization.address_city}
                  {organization.address_country ? `, ${organization.address_country}` : ''}
                </Text>
              </View>
            </>
          )}
        </View>
      </View>

      {/* Switch Organization */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Organization</Text>
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.linkItem}
            onPress={handleSwitchOrganization}
          >
            <Ionicons name="swap-horizontal-outline" size={24} color={COLORS.error} />
            <Text style={[styles.linkText, { color: COLORS.error }]}>
              Switch Organization
            </Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.error} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {organization?.name || 'Masjid Platform'}
        </Text>
        <Text style={styles.copyright}>
          Powered by Masjid Platform
        </Text>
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
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  logoText: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.white,
  },
  appName: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.black,
    marginBottom: 4,
    textAlign: 'center',
  },
  version: {
    fontSize: 14,
    color: COLORS.gray,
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
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    overflow: 'hidden',
  },
  aboutText: {
    fontSize: 15,
    color: COLORS.black,
    lineHeight: 22,
    padding: 16,
  },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 8,
  },
  serviceItem: {
    width: '50%',
    alignItems: 'center',
    padding: 16,
  },
  serviceText: {
    fontSize: 12,
    color: COLORS.black,
    textAlign: 'center',
    marginTop: 8,
  },
  linkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  linkText: {
    flex: 1,
    fontSize: 16,
    color: COLORS.black,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.lightGray,
    marginHorizontal: 16,
  },
  footer: {
    alignItems: 'center',
    marginTop: 16,
  },
  footerText: {
    fontSize: 14,
    color: COLORS.gray,
    marginBottom: 4,
  },
  copyright: {
    fontSize: 12,
    color: COLORS.gray,
    marginTop: 8,
  },
});
