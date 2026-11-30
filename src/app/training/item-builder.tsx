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
  Stepper,
  TextField,
} from '@/components/ui';
import { POSITIONS, type Position } from '@/domain/types';
import { heroBySlug, profiledHeroesForPosition } from '@/features/heroes/traits';
import {
  evaluateItemPick,
  evaluateItems,
  type ItemAnswer,
  type ItemQuestion,
} from '@/features/item-builder/engine';
import { ITEMS, ITEM_TIER_LABEL, type ItemDefinition } from '@/features/item-builder/items';
import { recordItemAttempt, type ItemAttemptResult } from '@/features/training/service';
import { colors, radius, spacing } from '@/theme/tokens';
import { useApp } from '@/state/AppProvider';

const POSITION_OPTIONS = POSITIONS.map((entry) => ({ value: entry.value, label: entry.short }));

export default function ItemBuilderScreen() {
  const router = useRouter();
  const { refresh } = useApp();

  const [position, setPosition] = useState<Position>('offlane');
  const heroes = useMemo(() => profiledHeroesForPosition(position), [position]);
  const [heroSlug, setHeroSlug] = useState<string>('chaos-knight');
  const [minute, setMinute] = useState(18);
  const [gold, setGold] = useState(1200);
  const [enemies, setEnemies] = useState<string[]>([]);
  const [allies, setAllies] = useState<string[]>([]);
  const [owned, setOwned] = useState<string[]>([]);
  const [picking, setPicking] = useState<{ side: 'enemy' | 'ally'; index: number } | null>(null);
  const [query, setQuery] = useState('');

  const [phase, setPhase] = useState<'setup' | 'choose' | 'result'>('setup');
  const [question, setQuestion] = useState<ItemQuestion | null>(null);
  const [answer, setAnswer] = useState<ItemAnswer | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [argument, setArgument] = useState('');
  const [result, setResult] = useState<ItemAttemptResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const startedAt = useRef(Date.now());

  const activeHeroSlug = heroes.some((hero) => hero.slug === heroSlug)
    ? heroSlug
    : (heroes[0]?.slug ?? heroSlug);
  const activeHero = heroBySlug(activeHeroSlug);
  const nameOf = (slug: string) => heroBySlug(slug)?.name ?? slug;

  const listForPicker = useMemo(() => {
    const term = query.trim().toLowerCase();
    return profiledHeroesForPosition(null).filter((hero) => hero.name.toLowerCase().includes(term));
  }, [query]);

  const setEnemy = (index: number, slug: string | null) => {
    setEnemies((current) => {
      const next = [...current];
      if (slug) next[index] = slug;
      else next.splice(index, 1);
      return next.filter(Boolean);
    });
    setPicking(null);
    setQuery('');
  };

  const setAlly = (index: number, slug: string | null) => {
    setAllies((current) => {
      const next = [...current];
      if (slug) next[index] = slug;
      else next.splice(index, 1);
      return next.filter(Boolean);
    });
    setPicking(null);
    setQuery('');
  };

  const build = () => {
    if (!activeHero) return;
    const nextQuestion: ItemQuestion = {
      heroSlug: activeHero.slug,
      position,
      enemies,
      allies,
      minute,
      gold,
      owned,
    };
    setQuestion(nextQuestion);
    setAnswer(evaluateItems(nextQuestion, 6));
    setPhase('choose');
    setChosen(null);
    setArgument('');
    setResult(null);
    startedAt.current = Date.now();
  };

  const submit = async () => {
    if (!question || !chosen || !activeHero) return;
    setSubmitting(true);
    try {
      const recorded = await recordItemAttempt({
        question,
        chosenItemId: chosen,
        heroName: activeHero.name,
        argument,
        durationSeconds: Math.max(20, Math.round((Date.now() - startedAt.current) / 1000)),
      });
      setResult(recorded);
      setPhase('result');
      await refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setPhase('setup');
    setQuestion(null);
    setAnswer(null);
    setChosen(null);
    setResult(null);
    setArgument('');
  };

  return (
    <Screen header={<PageHeader title="Item builder" subtitle="What the next purchase has to answer" />}>
      {phase === 'setup' ? (
        <>
          <Card style={styles.block}>
            <AppText variant="label">Position</AppText>
            <SegmentedControl
              options={POSITION_OPTIONS}
              value={position}
              onChange={(next) => {
                setPosition(next);
                const first = profiledHeroesForPosition(next)[0];
                if (first) setHeroSlug(first.slug);
              }}
            />

            <AppText variant="label">Hero</AppText>
            <View style={styles.chips}>
              {heroes.map((hero) => (
                <Chip
                  key={hero.slug}
                  label={hero.name}
                  selected={activeHeroSlug === hero.slug}
                  onPress={() => setHeroSlug(hero.slug)}
                />
              ))}
            </View>
            {!activeHero ? (
              <AppText variant="caption" color={colors.red}>
                No profiled hero for this position.
              </AppText>
            ) : null}
          </Card>

          <Card style={styles.block}>
            <AppText variant="label">Enemy picks (up to 3)</AppText>
            <View style={styles.slots}>
              {[0, 1, 2].map((index) => (
                <Slot
                  key={index}
                  label={`Enemy ${index + 1}`}
                  value={enemies[index] ? nameOf(enemies[index]) : null}
                  onPress={() => {
                    setPicking({ side: 'enemy', index });
                    setQuery('');
                  }}
                  onClear={() => setEnemy(index, null)}
                />
              ))}
            </View>

            <AppText variant="label">Ally picks (up to 2)</AppText>
            <View style={styles.slots}>
              {[0, 1].map((index) => (
                <Slot
                  key={index}
                  label={`Ally ${index + 1}`}
                  value={allies[index] ? nameOf(allies[index]) : null}
                  onPress={() => {
                    setPicking({ side: 'ally', index });
                    setQuery('');
                  }}
                  onClear={() => setAlly(index, null)}
                />
              ))}
            </View>

            {picking ? (
              <View style={styles.picker}>
                <TextField
                  placeholder="Search hero"
                  value={query}
                  onChangeText={setQuery}
                  icon="search-outline"
                  autoCorrect={false}
                />
                <View style={styles.chips}>
                  {listForPicker.slice(0, 24).map((hero) => (
                    <Chip
                      key={hero.slug}
                      label={hero.name}
                      onPress={() =>
                        picking.side === 'enemy'
                          ? setEnemy(picking.index, hero.slug)
                          : setAlly(picking.index, hero.slug)
                      }
                    />
                  ))}
                </View>
                <SecondaryButton label="Cancel" onPress={() => setPicking(null)} />
              </View>
            ) : null}

            <View style={styles.steppers}>
              <Stepper label="Minute" value={minute} onChange={setMinute} min={1} max={80} step={1} suffix="'" />
              <Stepper label="Gold available" value={gold} onChange={setGold} min={0} max={12000} step={250} />
            </View>

            <AppText variant="label">Owned items</AppText>
            <View style={styles.chips}>
              {ITEMS.map((item) => (
                <Chip
                  key={item.id}
                  label={item.name}
                  selected={owned.includes(item.id)}
                  onPress={() =>
                    setOwned((current) =>
                      current.includes(item.id)
                        ? current.filter((id) => id !== item.id)
                        : [...current, item.id],
                    )
                  }
                />
              ))}
            </View>
          </Card>

          <Card tone="outline" style={styles.block}>
            <View style={styles.noticeHead}>
              <Ionicons name="information-circle-outline" size={16} color={colors.gold} />
              <AppText variant="label">Data honesty</AppText>
            </View>
            <AppText variant="caption">
              Costs and numeric stats are not bundled — they change every patch. The trainer uses
              cost tiers and game logic only, and never invents numbers. Verify the current patch in
              the shop.
            </AppText>
          </Card>

          <PrimaryButton
            label="Choose my next item"
            icon="search"
            onPress={build}
            disabled={!activeHero || enemies.length === 0}
          />
          {enemies.length === 0 ? (
            <AppText variant="caption">Add at least one enemy pick to build a real context.</AppText>
          ) : null}
          <SecondaryButton label="Back" onPress={() => router.back()} />
        </>
      ) : null}

      {phase === 'choose' && answer && question ? (
        <>
          <Card style={styles.block}>
            <View style={styles.badgeRow}>
              <Badge label={nameOf(question.heroSlug)} tone="gold" />
              <Badge label={`${question.minute}'`} />
              <Badge label={`${question.gold} gold`} />
            </View>
            <AppText variant="subheading">Your next purchase</AppText>
            <AppText variant="caption">
              Enemy threats: {answer.threatSummary.join(', ') || 'not profiled'}
            </AppText>
            {answer.missingProfiles.length > 0 ? (
              <AppText variant="caption" color={colors.gold}>
                No profile for: {answer.missingProfiles.map(nameOf).join(', ')} — those heroes are
                not counted in the threat score.
              </AppText>
            ) : null}
          </Card>

          <View style={styles.candidates}>
            {answer.candidates.map((candidate) => (
              <CandidateRow
                key={candidate.item.id}
                item={candidate.item}
                selected={chosen === candidate.item.id}
                onPress={() => setChosen(candidate.item.id)}
              />
            ))}
          </View>

          <TextField
            label="Why this item now? (optional)"
            placeholder="What problem does it solve, and what are you giving up?"
            value={argument}
            onChangeText={setArgument}
            multiline
            numberOfLines={3}
            style={styles.argument}
          />
          <PrimaryButton
            label="Lock in the purchase"
            icon="checkmark"
            onPress={submit}
            disabled={!chosen}
            loading={submitting}
          />
          <SecondaryButton label="Change the scenario" onPress={reset} />
        </>
      ) : null}

      {phase === 'result' && result ? (
        <>
          <Card tone="alt" style={styles.block}>
            <View style={styles.resultHead}>
              <AppText variant="display" color={result.evaluation.verdict === 'best' ? colors.green : result.evaluation.verdict === 'good' ? colors.gold : colors.red}>
                {result.evaluation.score.toFixed(1)}
              </AppText>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="subheading">
                  {result.evaluation.verdict === 'best'
                    ? 'Best available item'
                    : result.evaluation.verdict === 'good'
                      ? 'Reasonable alternative'
                      : result.evaluation.verdict === 'weak'
                        ? 'Weak for this context'
                        : 'Wrong purchase'}
                </AppText>
                <AppText variant="caption">
                  {result.evaluation.rank ? `Rank ${result.evaluation.rank} of ${ITEMS.length}` : 'Not ranked'}
                </AppText>
              </View>
            </View>
            {result.repetition ? (
              <AppText variant="caption" color={colors.red}>
                Saved to the repetition queue. Due {result.repetition.dueAt}.
              </AppText>
            ) : null}
          </Card>

          <Card style={styles.block}>
            <AppText variant="subheading">Coach explanation</AppText>
            {result.evaluation.feedback.map((line, index) => (
              <AppText key={`${index}-${line.slice(0, 10)}`} variant="body" color={colors.textSecondary}>
                {line}
              </AppText>
            ))}
          </Card>

          {result.evaluation.alternatives.length > 0 ? (
            <Card style={styles.block}>
              <AppText variant="label">Alternatives worth knowing</AppText>
              <AppText variant="body">{result.evaluation.alternatives.join(' · ')}</AppText>
            </Card>
          ) : null}

          <Card tone="outline" style={styles.block}>
            <AppText variant="label">Patch note</AppText>
            <AppText variant="caption">
              Recommendations use bundled role/kit data and cost tiers. They are not a promise about
              the current patch: check the live shop and patch notes before copying a build.
            </AppText>
          </Card>

          <PrimaryButton label="New scenario" icon="refresh" onPress={reset} />
          <SecondaryButton label="Done" onPress={() => router.back()} />
        </>
      ) : null}
    </Screen>
  );
}

function Slot({
  label,
  value,
  onPress,
  onClear,
}: {
  label: string;
  value: string | null;
  onPress: () => void;
  onClear: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.slot, pressed && { opacity: 0.75 }]}>
      <AppText variant="micro">{label}</AppText>
      <View style={styles.slotValue}>
        <AppText variant="caption" numberOfLines={1} style={{ flex: 1 }}>
          {value ?? 'Pick hero'}
        </AppText>
        {value ? (
          <Pressable accessibilityRole="button" hitSlop={8} onPress={onClear}>
            <Ionicons name="close" size={14} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

function CandidateRow({
  item,
  selected,
  onPress,
}: {
  item: ItemDefinition;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.candidate, selected && styles.candidateActive, pressed && { opacity: 0.8 }]}>
      <View style={[styles.radio, selected && styles.radioActive]}>
        {selected ? <View style={styles.radioDot} /> : null}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="bodyStrong">{item.name}</AppText>
        <AppText variant="micro">{ITEM_TIER_LABEL[item.tier]}</AppText>
      </View>
    </Pressable>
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
  slots: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  slot: {
    flex: 1,
    gap: 4,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  slotValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  picker: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
  },
  steppers: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  noticeHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  candidates: {
    gap: spacing.sm,
  },
  candidate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.base,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  candidateActive: {
    borderColor: colors.purpleLine,
    backgroundColor: colors.purpleSoft,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: colors.purpleBright,
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.purpleBright,
  },
  argument: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  resultHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.base,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
});
