/**
 * Root Layout
 *
 * Multi-tenant app that checks for organization selection first
 */

import { useEffect, useState } from 'react';
import { Text, Platform } from 'react-native';
import { Stack, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useAuthStore } from '../src/store/authStore';
import { useOrganizationStore } from '../src/store/organizationStore';
import { COLORS } from '../src/constants/config';
import { useNotifications } from '../src/hooks/useNotifications';

// Prevent splash screen from auto-hiding
SplashScreen.preventAutoHideAsync();

// Custom header title component that doesn't depend on theme fonts
function CustomHeaderTitle({ children }: { children?: string }) {
  // Get organization branding for dynamic colors
  const organization = useOrganizationStore((state) => state.organization);
  const primaryColor = organization?.branding?.colors?.primary || COLORS.primary;

  return (
    <Text
      style={{
        fontSize: 17,
        fontWeight: '600',
        color: COLORS.white,
      }}
    >
      {children}
    </Text>
  );
}

export default function RootLayout() {
  const { isLoading: authLoading, loadStoredAuth } = useAuthStore();
  const {
    isLoading: orgLoading,
    hasSelectedOrg,
    loadStoredOrganization,
    organization,
  } = useOrganizationStore();
  const segments = useSegments();
  const [isReady, setIsReady] = useState(false);

  // Initialize push notifications
  useNotifications();

  // Load stored data
  useEffect(() => {
    async function loadData() {
      await Promise.all([loadStoredAuth(), loadStoredOrganization()]);
      setIsReady(true);
      SplashScreen.hideAsync();
    }
    loadData();
  }, []);

  // Handle routing based on organization selection
  useEffect(() => {
    if (!isReady) return;

    const inOrgGroup = segments[0] === '(organization)';

    if (!hasSelectedOrg && !inOrgGroup) {
      // No organization selected, redirect to selection
      router.replace('/(organization)/select');
    } else if (hasSelectedOrg && inOrgGroup) {
      // Organization selected but still in org group, go to main app
      router.replace('/(tabs)');
    }
  }, [isReady, hasSelectedOrg, segments]);

  if (!isReady || authLoading || orgLoading) {
    return null;
  }

  // Get dynamic colors from organization branding
  const primaryColor = organization?.branding?.colors?.primary || COLORS.primary;

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: primaryColor,
          },
          headerTintColor: COLORS.white,
          headerTitle: (props) => <CustomHeaderTitle>{props.children as string}</CustomHeaderTitle>,
        }}
      >
        <Stack.Screen name="(organization)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="event/[id]" options={{ title: 'Event Details' }} />
        <Stack.Screen name="event-register/[id]" options={{ title: 'Register' }} />
        <Stack.Screen name="ticket/[id]" options={{ title: 'Ticket' }} />
        <Stack.Screen name="payment-success" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="payment-cancel" options={{ title: 'Payment Cancelled' }} />
        <Stack.Screen name="donate" options={{ title: 'Donate' }} />
        <Stack.Screen name="donate-success" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="donations/index" options={{ title: 'My Donations' }} />
        <Stack.Screen name="volunteer" options={{ title: 'Volunteer' }} />
        <Stack.Screen name="reset-password" options={{ title: 'Reset Password' }} />
        <Stack.Screen name="activation-success" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}
