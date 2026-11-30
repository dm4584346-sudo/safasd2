import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RoleSelector } from '@/components/profile/RoleSelector';
import { AppText } from '@/components/ui/AppText';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Reveal } from '@/components/ui/Reveal';
import { Stepper, TextField } from '@/components/ui/Form';
import { colors, radius, spacing } from '@/theme/tokens';
import { HERO_CATALOG, findHero } from '@/domain/heroes';
import { DEFAULT_TARGET_MMR, MAX_WEEKLY_HOURS } from '@/domain/scheduleTemplate';
import { POSITION_LABELS, POSITION_SHORT, type Position } from '@/domain/types';
import { useApp } from '@/state/AppProvider';
import { formatDuration } from '@/utils/date';

const STEPS = ['Identity', 'Roles', 'Commitment', 'Hero pool'] as const;

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { actions } = useApp();

  const [step, setStep] = useState(0);
  const [nickname, setNickname] = useState('');
  const [currentMmr, setCurrentMmr] = useState(1000);
  const [targetMmr, setTargetMmr] = useState(DEFAULT_TARGET_MMR);
  const [primary, setPrimary] = useState<Position>('offlane');
  const [secondary, setSecondary] = useState<Position>('soft_support');
  const [tertiary, setTertiary] = useState<Position>('hard_support');
  const [weeklyHours, setWeeklyHours] = useState(20);
  const [heroSlugs, setHeroSlugs] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmedNickname = nickname.trim();
  const identityValid = trimmedNickname.length >= 2 && targetMmr > currentMmr;

  const suggestedHeroes = useMemo(
    () =>
      HERO_CATALOG.filter((hero) =>
        hero.positions.some((position) => [primary, secondary, tertiary].includes(position)),
      ).slice(0, 24),
    [primary, secondary, tertiary],
  );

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

  const toggleHero = (slug: string) => {
    setHeroSlugs((current) =>
      current.includes(slug)
        ? current.filter((item) => item !== slug)
        : current.length >= 6
          ? current
          : [...current, slug],
    );
  };

  const finish = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await actions.completeOnboarding({
        nickname: trimmedNickname,
        currentMmr,
        targetMmr,
        primaryPosition: primary,
        secondaryPosition: secondary,
        tertiaryPosition: tertiary,
        weeklyHours,
      });
      for (const slug of heroSlugs) {
        const hero = findHero(slug);
        await actions.addHero(slug, hero?.positions[0] ?? null);
      }
      router.replace('/');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the profile');
    } finally {
      setSubmitting(false);
    }
  };

  const next = () => {
    if (step === 0 && !identityValid) {
      setError(
        trimmedNickname.length < 2
          ? 'Enter a nickname with at least 2 characters'
          : 'Target MMR must be higher than your current MMR',
      );
      return;
    }
    setError(null);
    setStep((value) => Math.min(STEPS.length - 1, value + 1));
  };

  const back = () => {
    setError(null);
    setStep((value) => Math.max(0, value - 1));
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top, 20), paddingBottom: 32 + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <View style={styles.brandRow}>
          <View style={styles.brandMark}>
            <AppText variant="mono" color={colors.purpleBright} style={{ letterSpacing: 1.5 }}>
              DPL
            </AppText>
          </View>
          <View>
            <AppText variant="label">Dota Pro Lab</AppText>
            <AppText variant="caption">Personal esports training academy</AppText>
          </View>
        </View>

        <View style={styles.progressRow}>
          {STEPS.map((label, index) => (
            <View key={label} style={styles.progressItem}>
              <View
                style={[
                  styles.progressBar,
                  { backgroundColor: index <= step ? colors.purpleBright : colors.surfaceHigh },
                ]}
              />
              <AppText
                variant="micro"
                color={index <= step ? colors.purpleBright : colors.textMuted}
                numberOfLines={1}>
                {label}
              </AppText>
            </View>
          ))}
        </View>

        {step === 0 ? (
          <Reveal style={styles.section}>
            <View style={styles.titleBlock}>
              <AppText variant="title">Build your player card</AppText>
              <AppText variant="body">
                This profile drives every plan, drill and recommendation in the lab. Everything is stored on your
                device.
              </AppText>
            </View>

            <TextField
              label="In-game nickname"
              placeholder="e.g. Miracle-"
              value={nickname}
              onChangeText={setNickname}
              autoCapitalize="words"
              autoCorrect={false}
              icon="person-outline"
              maxLength={24}
              returnKeyType="done"
            />

            <Card tone="alt">
              <Stepper
                label="Current MMR"
                value={currentMmr}
                onChange={setCurrentMmr}
                min={0}
                max={12000}
                step={100}
              />
              <View style={styles.divider} />
              <Stepper
                label="Target MMR"
                value={targetMmr}
                onChange={setTargetMmr}
                min={0}
                max={12000}
                step={100}
              />
              <View style={styles.divider} />
              <AppText variant="caption">
                {targetMmr > currentMmr
                  ? `${(targetMmr - currentMmr).toLocaleString('en-US')} MMR to climb`
                  : 'Target must be above your current MMR'}
              </AppText>
            </Card>
          </Reveal>
        ) : null}

        {step === 1 ? (
          <Reveal style={styles.section}>
            <View style={styles.titleBlock}>
              <AppText variant="title">Where do you play?</AppText>
              <AppText variant="body">
                Phase 1 training is tuned for positions 3 and 4, with position 5 as your backup. Pick three roles —
                the last slot is optional to change later.
              </AppText>
            </View>
            <RoleSelector label="Primary position" value={primary} onChange={selectPrimary} />
            <RoleSelector
              label="Secondary position"
              value={secondary}
              onChange={selectSecondary}
              exclude={[primary]}
            />
            <RoleSelector
              label="Backup position"
              value={tertiary}
              onChange={selectTertiary}
              exclude={[primary, secondary]}
            />
            <Card tone="purple">
              <AppText variant="label">Your lane focus</AppText>
              <AppText variant="bodyStrong">
                {POSITION_SHORT[primary]} {POSITION_LABELS[primary]} · {POSITION_SHORT[secondary]}{' '}
                {POSITION_LABELS[secondary]}
              </AppText>
              <AppText variant="caption">
                Draft, itemisation and situation drills will be weighted toward these roles.
              </AppText>
            </Card>
          </Reveal>
        ) : null}

        {step === 2 ? (
          <Reveal style={styles.section}>
            <View style={styles.titleBlock}>
              <AppText variant="title">How much time can you invest?</AppText>
              <AppText variant="body">
                We start from a 6-hour daily template with built-in breaks, then scale it to the hours you can
                actually sustain.
              </AppText>
            </View>
            <Card tone="alt">
              <Stepper
                label="Training per week"
                value={weeklyHours}
                onChange={setWeeklyHours}
                min={2}
                max={MAX_WEEKLY_HOURS}
                step={1}
                suffix="h"
              />
              <View style={styles.divider} />
              <AppText variant="caption">
                {`≈ ${formatDuration(Math.round((weeklyHours * 60) / 6))} per day across six training days, plus one rest day.`}
              </AppText>
            </Card>
            <Card>
              <AppText variant="label">Starter plan · 6 hours</AppText>
              {[
                ['Theory', '45m'],
                ['Mechanics drill', '45m'],
                ['Ranked block', '90m'],
                ['Replay review', '45m'],
                ['Situational drills', '45m'],
                ['Closing ranked game', '30m'],
                ['Breaks', '60m'],
              ].map(([label, duration]) => (
                <View key={label} style={styles.planRow}>
                  <AppText variant="body">{label}</AppText>
                  <AppText variant="bodyStrong">{duration}</AppText>
                </View>
              ))}
              <AppText variant="caption">You can edit every block, move it or mark a rest day later.</AppText>
            </Card>
          </Reveal>
        ) : null}

        {step === 3 ? (
          <Reveal style={styles.section}>
            <View style={styles.titleBlock}>
              <AppText variant="title">Pick your heroes</AppText>
              <AppText variant="body">
                Chaos Knight and Skywrath Mage are already in your pool. Add up to six more heroes to start tracking.
              </AppText>
            </View>
            <View style={styles.heroGrid}>
              {suggestedHeroes.map((hero) => {
                const selected = heroSlugs.includes(hero.slug);
                return (
                  <Pressable
                    key={hero.slug}
                    onPress={() => toggleHero(hero.slug)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [
                      styles.heroChip,
                      selected && styles.heroChipSelected,
                      pressed && { opacity: 0.8 },
                    ]}>
                    <View style={[styles.heroDot, { backgroundColor: hero.color }]} />
                    <AppText variant="caption" color={selected ? colors.text : colors.textSecondary}>
                      {hero.name}
                    </AppText>
                    {selected ? <Ionicons name="checkmark" size={13} color={colors.purpleBright} /> : null}
                  </Pressable>
                );
              })}
            </View>

            <Card tone="purple">
              <AppText variant="label">Summary</AppText>
              <AppText variant="bodyStrong">{trimmedNickname || 'Your nickname'}</AppText>
              <AppText variant="caption">
                {`${currentMmr.toLocaleString('en-US')} → ${targetMmr.toLocaleString('en-US')} MMR · ${POSITION_SHORT[primary]} / ${POSITION_SHORT[secondary]} / ${POSITION_SHORT[tertiary]} · ${weeklyHours}h per week`}
              </AppText>
              <AppText variant="caption">
                {heroSlugs.length > 0
                  ? `+ ${heroSlugs.length} hero${heroSlugs.length > 1 ? 'es' : ''} on top of the starter pool`
                  : 'Starter pool: Chaos Knight, Skywrath Mage'}
              </AppText>
            </Card>
          </Reveal>
        ) : null}

        {error ? (
          <AppText variant="caption" color={colors.red}>
            {error}
          </AppText>
        ) : null}

        <View style={styles.footer}>
          {step === 0 ? (
            <AppText variant="caption" style={{ textAlign: 'center' }}>
              Step 1 of 4 · your data never leaves this device
            </AppText>
          ) : (
            <SecondaryButton label="Back" onPress={back} fullWidth={false} icon="chevron-back" />
          )}
          <View style={{ flex: 1 }} />
          {step < STEPS.length - 1 ? (
            <View style={styles.nextButton}>
              <PrimaryButton label="Continue" onPress={next} fullWidth={false} icon="arrow-forward" />
            </View>
          ) : (
            <View style={styles.nextButton}>
              <PrimaryButton
                label={submitting ? 'Saving…' : 'Enter the lab'}
                onPress={finish}
                loading={submitting}
                disabled={!identityValid}
                fullWidth={false}
                icon="rocket-outline"
                iconPosition="left"
              />
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
    minHeight: '100%',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  brandMark: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.purpleLine,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressRow: {
    flexDirection: 'row',
    gap: 6,
  },
  progressItem: {
    flex: 1,
    gap: 6,
  },
  progressBar: {
    height: 3,
    borderRadius: 2,
  },
  section: {
    gap: spacing.base,
  },
  titleBlock: {
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  planRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  heroGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  heroChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  heroChipSelected: {
    backgroundColor: colors.purpleSoft,
    borderColor: colors.purpleLine,
  },
  heroDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  nextButton: {
    minWidth: 150,
  },
});
