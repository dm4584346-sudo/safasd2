import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Badge,
  Card,
  Chip,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  Screen,
  SegmentedControl,
  TextField,
} from '@/components/ui';
import { POSITIONS, type Position } from '@/domain/types';
import {
  DRAFT_NOTICE,
  evaluateDraft,
  generateDraft,
  heroName,
  suggestHeroes,
} from '@/features/draft/engine';
import { heroBySlug, profiledHeroesForPosition } from '@/features/heroes/traits';
import { recordDraftAttempt, type DraftAttemptResult } from '@/features/training/service';
import { colors, radius, spacing } from '@/theme/tokens';
import { useApp } from '@/state/AppProvider';

const POSITION_OPTIONS = POSITIONS.map((entry) => ({ value: entry.value, label: entry.short }));

export default function DraftTrainerScreen() {
  const router = useRouter();
  const { refresh } = useApp();
  const [position, setPosition] = useState<Position>('offlane');
  const [draft, setDraft] = useState<{ enemies: string[]; allies: string[] } | null>(null);
  const [candidate, setCandidate] = useState<string | null>(null);
  const [argument, setArgument] = useState('');
  const [result, setResult] = useState<DraftAttemptResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const startedAt = useRef(Date.now());

  const pool = useMemo(() => profiledHeroesForPosition(position), [position]);
  const suggestions = useMemo(
    () => (draft ? suggestHeroes(position, draft.enemies, draft.allies, 3) : []),
    [draft, position],
  );

  const generate = () => {
    const next = generateDraft(position);
    setDraft(next);
    setCandidate(null);
    setArgument('');
    setResult(null);
    setShowSuggestions(false);
    startedAt.current = Date.now();
  };

  const submit = async () => {
    if (!draft || !candidate) return;
    setSubmitting(true);
    try {
      const recorded = await recordDraftAttempt({
        position,
        candidate,
        heroName: heroName(candidate),
        enemies: draft.enemies,
        allies: draft.allies,
        argument,
        durationSeconds: Math.max(20, Math.round((Date.now() - startedAt.current) / 1000)),
      });
      setResult(recorded);
      await refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const color = (slug: string) => heroBySlug(slug)?.color ?? colors.textMuted;

  return (
    <Screen header={<PageHeader title="Draft trainer" subtitle="Counterpicks, synergy, win conditions" />}>
      <Card style={styles.block}>
        <AppText variant="label">Your position</AppText>
        <SegmentedControl
          options={POSITION_OPTIONS}
          value={position}
          onChange={(next) => {
            setPosition(next);
            setDraft(null);
            setCandidate(null);
            setResult(null);
          }}
        />
        <AppText variant="caption">
          P3 and P4 are the focus. Every draft generates a full enemy lineup and four allies, then
          grades your pick against their threats and your team\u2019s jobs.
        </AppText>
      </Card>

      {draft ? (
        <>
          <Card style={styles.block}>
            <AppText variant="heading">Enemy lineup</AppText>
            <View style={styles.heroList}>
              {draft.enemies.map((slug) => (
                <View key={`enemy-${slug}`} style={styles.heroRow}>
                  <View style={[styles.dot, { backgroundColor: color(slug) }]} />
                  <AppText variant="body" style={{ flex: 1 }}>
                    {heroName(slug)}
                  </AppText>
                  <AppText variant="micro">enemy</AppText>
                </View>
              ))}
            </View>
            <View style={styles.divider} />
            <AppText variant="label">Your allies</AppText>
            <View style={styles.heroList}>
              {draft.allies.map((slug) => (
                <View key={`ally-${slug}`} style={styles.heroRow}>
                  <View style={[styles.dot, { backgroundColor: color(slug) }]} />
                  <AppText variant="body" style={{ flex: 1 }}>
                    {heroName(slug)}
                  </AppText>
                </View>
              ))}
            </View>
          </Card>

          {!result ? (
            <>
              <Card style={styles.block}>
                <AppText variant="label">Pick your hero ({position.replace('_', ' ')} pool)</AppText>
                <View style={styles.chips}>
                  {pool.map((hero) => (
                    <Chip
                      key={hero.slug}
                      label={hero.name}
                      selected={candidate === hero.slug}
                      onPress={() => setCandidate(hero.slug)}
                    />
                  ))}
                </View>
                <SecondaryButton
                  label={showSuggestions ? 'Hide suggestions' : 'Show 3 best-fit heroes'}
                  icon="bulb-outline"
                  onPress={() => setShowSuggestions((value) => !value)}
                />
                {showSuggestions ? (
                  <View style={styles.suggestions}>
                    {suggestions.map(({ hero, evaluation }) => (
                      <Pressable
                        key={hero.slug}
                        onPress={() => setCandidate(hero.slug)}
                        style={styles.suggestionRow}>
                        <View style={[styles.dot, { backgroundColor: hero.color }]} />
                        <AppText variant="bodyStrong" style={{ flex: 1 }}>
                          {hero.name}
                        </AppText>
                        <AppText variant="micro">{evaluation.verdict}</AppText>
                      </Pressable>
                    ))}
                    <AppText variant="micro">
                      Heuristic suggestion from the bundled kit profiles, not patch win rates.
                    </AppText>
                  </View>
                ) : null}
              </Card>

              <TextField
                label="Your plan (optional, graded as context)"
                placeholder="What is your job in fights, and which enemy hero are you picking for?"
                value={argument}
                onChangeText={setArgument}
                multiline
                numberOfLines={3}
                style={styles.argument}
              />
              <PrimaryButton
                label="Lock in the pick"
                icon="checkmark"
                onPress={submit}
                disabled={!candidate}
                loading={submitting}
              />
            </>
          ) : null}
        </>
      ) : (
        <Card tone="alt" style={styles.empty}>
          <Ionicons name="git-compare-outline" size={26} color={colors.purpleBright} />
          <AppText variant="subheading">Generate a draft</AppText>
          <AppText variant="caption" style={{ textAlign: 'center' }}>
            A lineup is created from the bundled hero profiles. You pick the hero; the coach grades
            the pick against their kit, not against imaginary win rates.
          </AppText>
        </Card>
      )}

      {result ? (
        <>
          <Card tone="alt" style={styles.block}>
            <View style={styles.resultHead}>
              <AppText
                variant="display"
                color={
                  result.evaluation.verdict === 'strong'
                    ? colors.green
                    : result.evaluation.verdict === 'playable'
                      ? colors.gold
                      : colors.red
                }>
                {result.evaluation.score.toFixed(1)}
              </AppText>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="subheading">{result.evaluation.verdict.toUpperCase()}</AppText>
                <AppText variant="caption">Your pick: {heroName(candidate ?? '')}</AppText>
              </View>
            </View>
            {result.repetition ? (
              <AppText variant="caption" color={colors.red}>
                Saved to the repetition queue. Due {result.repetition.dueAt}.
              </AppText>
            ) : null}
            <AppText variant="body" color={colors.textSecondary}>
              {result.evaluation.narrative}
            </AppText>
          </Card>

          <Section title="What your pick answers" lines={result.evaluation.answered} tone={colors.green} />
          <Section title="What it leaves exposed" lines={result.evaluation.exposed} tone={colors.red} />
          <Section title="Synergy with your team" lines={result.evaluation.synergy} tone={colors.purpleBright} />
          <Section title="Weaknesses to respect" lines={result.evaluation.weaknesses} tone={colors.gold} />
          <Section title="Win conditions" lines={result.evaluation.winConditions} tone={colors.green} />

          <Card style={styles.block}>
            <AppText variant="label">Lane note</AppText>
            <AppText variant="body" color={colors.textSecondary}>
              {result.evaluation.laneNote}
            </AppText>
          </Card>

          <Card tone="outline" style={styles.block}>
            <AppText variant="label">Data honesty</AppText>
            <AppText variant="caption">{DRAFT_NOTICE}</AppText>
          </Card>

          <PrimaryButton label="Next draft" icon="refresh" onPress={generate} />
          <SecondaryButton label="Done" onPress={() => router.back()} />
        </>
      ) : (
        <PrimaryButton label={draft ? 'Re-roll the draft' : 'Generate enemy draft'} icon="shuffle" onPress={generate} />
      )}

      <SecondaryButton label="Back" onPress={() => router.back()} />
    </Screen>
  );
}

function Section({ title, lines, tone }: { title: string; lines: string[]; tone: string }) {
  if (lines.length === 0) return null;
  return (
    <Card style={styles.block}>
      <AppText variant="label">{title}</AppText>
      {lines.map((line) => (
        <View key={line} style={styles.lineRow}>
          <View style={[styles.bullet, { backgroundColor: tone }]} />
          <AppText variant="body" color={colors.textSecondary} style={{ flex: 1 }}>
            {line}
          </AppText>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  heroList: {
    gap: spacing.sm,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  suggestions: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  argument: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl,
  },
  resultHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.base,
  },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 6,
  },
});
