import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { GhostButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { colors, spacing } from '@/theme/tokens';
import { mmrProgress, mmrRemaining } from '@/domain/analytics';
import type { UserProfile } from '@/domain/types';

export function MmrCard({
  profile,
  startMmr,
  onLogMatch,
}: {
  profile: UserProfile;
  startMmr: number;
  onLogMatch: () => void;
}) {
  const reached = profile.currentMmr >= profile.targetMmr;
  const progress = reached ? 1 : mmrProgress(profile.currentMmr, Math.min(startMmr, profile.currentMmr), profile.targetMmr);
  const remaining = mmrRemaining(profile.currentMmr, profile.targetMmr);

  return (
    <Card tone="purple" style={styles.card}>
      <View style={styles.headerRow}>
        <AppText variant="label">Mmr progress</AppText>
        <GhostButton label="Log match" icon="add-circle-outline" onPress={onLogMatch} />
      </View>

      <View style={styles.mainRow}>
        <ProgressRing progress={progress} size={96} strokeWidth={8}>
          <View style={styles.ringCenter}>
            <AppText variant="heading" style={styles.ringValue}>
              {Math.round(progress * 100)}%
            </AppText>
            <AppText variant="micro">of goal</AppText>
          </View>
        </ProgressRing>

        <View style={styles.numbers}>
          <AppText variant="label">Current → target</AppText>
          <View style={styles.mmrRow}>
            <AppText variant="display" style={styles.currentMmr}>
              {profile.currentMmr.toLocaleString('en-US')}
            </AppText>
            <Ionicons name="arrow-forward" size={18} color={colors.purpleBright} />
            <AppText variant="heading" color={colors.purpleBright}>
              {profile.targetMmr.toLocaleString('en-US')}
            </AppText>
          </View>
          <View style={styles.progressWrap}>
            <ProgressBar value={progress} height={6} />
          </View>
          <AppText variant="caption">
            {reached
              ? 'Target reached — set a new milestone in your profile'
              : `${remaining.toLocaleString('en-US')} MMR to the goal`}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  ringCenter: {
    alignItems: 'center',
  },
  ringValue: {
    fontSize: 20,
  },
  numbers: {
    flex: 1,
    gap: 6,
  },
  mmrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  currentMmr: {
    fontSize: 30,
    lineHeight: 34,
  },
  progressWrap: {
    marginTop: 2,
  },
});
