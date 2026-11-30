import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AppText } from '@/components/ui/AppText';
import { AppProvider, useApp } from '@/state/AppProvider';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { ready, error, data } = useApp();
  const segments = useSegments();
  const router = useRouter();

  const onboarded = data.profile?.onboardingCompleted === true;
  const inOnboarding = segments[0] === 'onboarding';

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => {});
    if (error) return;

    if (!onboarded && !inOnboarding) {
      router.replace('/onboarding');
    } else if (onboarded && inOnboarding) {
      router.replace('/');
    }
  }, [error, inOnboarding, onboarded, ready, router]);

  if (!ready) {
    return (
      <View style={styles.loading}>
        <View style={styles.logo}>
          <AppText variant="display" style={styles.logoText}>
            DPL
          </AppText>
        </View>
        <AppText variant="label">Dota Pro Lab</AppText>
        <ActivityIndicator color={colors.purpleBright} style={{ marginTop: 20 }} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.loading}>
        <AppText variant="heading" style={{ textAlign: 'center' }}>
          Database error
        </AppText>
        <AppText variant="caption" style={{ textAlign: 'center', paddingHorizontal: 32 }}>
          {error}
        </AppText>
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
      }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
      <Stack.Screen name="profile-edit" options={{ presentation: 'modal', title: 'Edit profile' }} />
      <Stack.Screen name="hero-picker" options={{ presentation: 'modal', title: 'Add hero' }} />
      <Stack.Screen name="hero/[slug]" options={{ presentation: 'modal', title: 'Hero' }} />
      <Stack.Screen name="log-match" options={{ presentation: 'modal', title: 'Log match' }} />
      <Stack.Screen name="schedule" options={{ presentation: 'modal', title: 'Schedule' }} />
      <Stack.Screen name="focus-areas" options={{ presentation: 'modal', title: 'Focus areas' }} />
      <Stack.Screen name="progress" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="training/situation" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="training/pro" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="training/item-builder" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="training/draft" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="training/dashboard" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="training/repetition" options={{ animation: 'slide_from_right' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </AppProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 26,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.purpleLine,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  logoText: {
    fontSize: 28,
    letterSpacing: 2,
    color: colors.purpleBright,
  },
});
