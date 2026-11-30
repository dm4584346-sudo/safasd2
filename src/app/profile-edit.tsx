import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { RoleSelector } from '@/components/profile/RoleSelector';
import {
  AppText,
  Card,
  ModalHeader,
  PrimaryButton,
  Screen,
  Stepper,
  TextField,
} from '@/components/ui';
import { MAX_WEEKLY_HOURS } from '@/domain/scheduleTemplate';
import type { Position } from '@/domain/types';
import { useApp } from '@/state/AppProvider';
import { colors, spacing } from '@/theme/tokens';

export default function ProfileEditScreen() {
  const router = useRouter();
  const { data, actions } = useApp();
  const profile = data.profile;

  const [nickname, setNickname] = useState(profile?.nickname ?? '');
  const [currentMmr, setCurrentMmr] = useState(profile?.currentMmr ?? 0);
  const [targetMmr, setTargetMmr] = useState(profile?.targetMmr ?? 4000);
  const [primary, setPrimary] = useState<Position>(profile?.primaryPosition ?? 'offlane');
  const [secondary, setSecondary] = useState<Position>(profile?.secondaryPosition ?? 'soft_support');
  const [tertiary, setTertiary] = useState<Position>(profile?.tertiaryPosition ?? 'hard_support');
  const [weeklyHours, setWeeklyHours] = useState(profile?.weeklyHours ?? 20);
  const [saving, setSaving] = useState(false);

  if (!profile) {
    return (
      <View style={styles.root}>
        <ModalHeader title="Edit profile" />
        <AppText variant="body" style={{ padding: spacing.lg }}>
          Profile is not available yet.
        </AppText>
      </View>
    );
  }

  const save = async () => {
    if (nickname.trim().length < 2) {
      Alert.alert('Nickname too short', 'Use at least 2 characters.');
      return;
    }
    if (targetMmr <= currentMmr) {
      Alert.alert('Invalid target', 'Target MMR must be higher than your current MMR.');
      return;
    }
    setSaving(true);
    try {
      await actions.saveProfile({
        nickname: nickname.trim(),
        currentMmr,
        targetMmr,
        primaryPosition: primary,
        secondaryPosition: secondary,
        tertiaryPosition: tertiary,
        weeklyHours,
      });
      router.back();
    } catch (cause) {
      Alert.alert('Could not save', cause instanceof Error ? cause.message : 'Unknown error');
    } finally {
      setSaving(false);
    }
  };

  const selectPrimary = (position: Position) => {
    if (position === secondary) setSecondary(primary);
    if (position === tertiary) setTertiary(primary);
    setPrimary(position);
  };
  const selectSecondary = (position: Position) => {
    if (position === primary) setPrimary(secondary);
    if (position === tertiary) setTertiary(secondary);
    setSecondary(position);
  };
  const selectTertiary = (position: Position) => {
    if (position === primary) setPrimary(tertiary);
    if (position === secondary) setSecondary(tertiary);
    setTertiary(position);
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ModalHeader title="Edit profile" subtitle="All changes are stored locally" />
      <Screen contentContainerStyle={{ gap: spacing.base }}>
        <TextField
          label="Nickname"
          value={nickname}
          onChangeText={setNickname}
          autoCorrect={false}
          maxLength={24}
          icon="person-outline"
        />

        <Card tone="alt">
          <Stepper label="Current MMR" value={currentMmr} onChange={setCurrentMmr} min={0} max={12000} step={100} />
          <View style={styles.divider} />
          <Stepper label="Target MMR" value={targetMmr} onChange={setTargetMmr} min={0} max={12000} step={100} />
          <View style={styles.divider} />
          <Stepper
            label="Training per week"
            value={weeklyHours}
            onChange={setWeeklyHours}
            min={2}
            max={MAX_WEEKLY_HOURS}
            suffix="h"
          />
        </Card>

        <RoleSelector label="Primary position" value={primary} onChange={selectPrimary} />
        <RoleSelector label="Secondary position" value={secondary} onChange={selectSecondary} exclude={[primary]} />
        <RoleSelector
          label="Backup position"
          value={tertiary}
          onChange={selectTertiary}
          exclude={[primary, secondary]}
        />

        <PrimaryButton
          label={saving ? 'Saving…' : 'Save profile'}
          onPress={save}
          loading={saving}
          icon="checkmark"
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
});
