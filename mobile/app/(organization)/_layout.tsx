/**
 * Organization Selection Layout
 */

import { Stack } from 'expo-router';

export default function OrganizationLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="select" />
    </Stack>
  );
}
