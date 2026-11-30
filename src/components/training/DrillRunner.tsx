import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Badge,
  Card,
  PrimaryButton,
  ProgressBar,
  SecondaryButton,
  TextField,
} from '@/components/ui';
import { DIFFICULTY_META, SKILL_CATEGORY_META, type DrillModule } from '@/domain/training';
import { POSITION_LABELS } from '@/domain/types';
import type { SituationDrill } from '@/features/coach/types';
import { recordDrillAttempt, type DrillAttemptResult } from '@/features/training/service';
import { colors, radius, spacing } from '@/theme/tokens';
import { useApp } from '@/state/AppProvider';

type DrillRunnerProps = {
  queue: SituationDrill[];
  module: DrillModule;
  onExit?: () => void;
  title?: string;
};

const CRITERIA_LABELS: { key: keyof DrillAttemptResult['breakdown']['criteria']; label: string }[] = [
  { key: 'decision', label: 'Decision' },
  { key: 'context', label: 'Situation read' },
  { key: 'risk', label: 'Risk' },
  { key: 'timing', label: 'Timing' },
  { key: 'teamplay', label: 'Team play' },
  { key: 'argumentation', label: 'Reasoning' },
];

export function DrillRunner({ queue, module, onExit, title }: DrillRunnerProps) {
  const router = useRouter();
  const { refresh } = useApp();
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [argument, setArgument] = useState('');
  const [result, setResult] = useState<DrillAttemptResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [scores, setScores] = useState<number[]>([]);
  const startedAt = useRef(Date.now());

  const drill = queue[index];

  if (!drill) {
    const average = scores.length > 0 ? scores.reduce((sum, value) => sum + value, 0) / scores.length : 0;
    return (
      <Card tone="alt" style={styles.summary}>
        <Ionicons name="checkmark-done-circle" size={28} color={colors.green} />
        <AppText variant="heading">Session complete</AppText>
        <AppText variant="body" color={colors.textSecondary} style={{ textAlign: 'center' }}>
          {scores.length} answer{scores.length === 1 ? '' : 's'} recorded. Average score{' '}
          {average.toFixed(1)}/10. Progress is saved automatically.
        </AppText>
        <PrimaryButton
          label={module === 'review' ? 'Back to the queue' : 'Done'}
          icon="arrow-forward"
          onPress={() => {
            if (onExit) onExit();
            else router.back();
          }}
        />
      </Card>
    );
  }

  const category = SKILL_CATEGORY_META[drill.category];
  const difficulty = DIFFICULTY_META[drill.difficulty];
  const nextDrill = queue[index + 1];

  const submit = async () => {
    if (!selected || submitting) return;
    setSubmitting(true);
    try {
      const recorded = await recordDrillAttempt({
        module,
        drill,
        optionId: selected,
        argument,
        durationSeconds: Math.max(20, Math.round((Date.now() - startedAt.current) / 1000)),
      });
      setResult(recorded);
      setScores((current) => [...current, recorded.breakdown.total]);
      await refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const next = () => {
    setResult(null);
    setSelected(null);
    setArgument('');
    setIndex((current) => current + 1);
    startedAt.current = Date.now();
  };

  return (
    <View style={styles.root}>
      <View style={styles.progressRow}>
        <Badge label={`${index + 1} / ${queue.length}`} tone="purple" uppercase={false} />
        <AppText variant="caption" numberOfLines={1} style={{ flex: 1 }}>
          {title ?? drill.title}
        </AppText>
      </View>

      <Card style={styles.contextCard}>
        <View style={styles.badgeRow}>
          <Badge label={category.short} tone="purple" />
          <Badge label={difficulty.label} tone="gold" />
          <Badge label={POSITION_LABELS[drill.position]} />
          <Badge label={`${drill.minute}'`} />
        </View>
        <AppText variant="heading">{drill.title}</AppText>
        <View style={styles.heroRow}>
          <AppText variant="title" color={colors.gold}>
            {drill.heroName}
          </AppText>
          <AppText variant="caption">
            lvl {drill.level} · {drill.items.join(' · ') || 'no items'}
            {drill.gold > 0 ? ` · ${drill.gold} gold` : ''}
          </AppText>
        </View>

        <View style={styles.contextBlock}>
          <InfoLine label="Allies" value={drill.allies.join(', ')} />
          <InfoLine label="Enemies" value={drill.enemies.join(', ')} />
          <InfoLine label="Team" value={drill.teamState} />
          <InfoLine label="Map" value={drill.mapState} />
          <InfoLine label="Objective" value={drill.objective} />
        </View>
      </Card>

      {result ? (
        <ResultCard drill={drill} result={result} onNext={next} hasNext={Boolean(nextDrill)} />
      ) : (
        <View style={styles.options}>
          <AppText variant="subheading">{drill.prompt}</AppText>
          {drill.options.map((option) => {
            const active = selected === option.id;
            return (
              <Pressable
                key={option.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                onPress={() => setSelected(option.id)}
                style={({ pressed }) => [
                  styles.option,
                  active && styles.optionActive,
                  pressed && { opacity: 0.8 },
                ]}>
                <View style={[styles.radio, active && styles.radioActive]}>
                  {active ? <View style={styles.radioDot} /> : null}
                </View>
                <AppText variant="body" style={{ flex: 1 }}>
                  {option.label}
                </AppText>
              </Pressable>
            );
          })}

          <TextField
            label="Explain your decision (optional, but it is graded)"
            placeholder="What information did you use? What are you giving up with this line?"
            value={argument}
            onChangeText={setArgument}
            multiline
            numberOfLines={4}
            style={styles.argument}
          />
          <PrimaryButton
            label="Submit answer"
            icon="send"
            onPress={submit}
            disabled={!selected}
            loading={submitting}
          />
        </View>
      )}
    </View>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoLine}>
      <AppText variant="label" style={styles.infoLabel}>
        {label}
      </AppText>
      <AppText variant="caption" style={{ flex: 1 }}>
        {value}
      </AppText>
    </View>
  );
}

function ResultCard({
  drill,
  result,
  onNext,
  hasNext,
}: {
  drill: SituationDrill;
  result: DrillAttemptResult;
  onNext: () => void;
  hasNext: boolean;
}) {
  const { breakdown, repetition } = result;
  const tone =
    breakdown.verdict === 'strong'
      ? colors.green
      : breakdown.verdict === 'acceptable'
        ? colors.gold
        : colors.red;

  return (
    <View style={styles.result}>
      <Card tone="alt" style={styles.scoreCard}>
        <View style={styles.scoreRow}>
          <AppText variant="display" color={tone}>
            {breakdown.total.toFixed(1)}
          </AppText>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="subheading" color={tone}>
              {breakdown.verdict.toUpperCase()}
            </AppText>
            <AppText variant="caption">
              Decision {breakdown.criteria.decision}/10 · Reasoning{' '}
              {breakdown.criteria.argumentation.toFixed(1)}/10
            </AppText>
          </View>
        </View>
        {breakdown.isMistake ? (
          <AppText variant="caption" color={colors.red}>
            {repetition
              ? `Added to the repetition queue (${repetition.module === 'situation' ? 'same lesson, new variant' : 'scenario saved'}). Due ${repetition.dueAt}.`
              : 'This answer goes into your mistake history.'}
          </AppText>
        ) : (
          <AppText variant="caption" color={colors.green}>
            Not queued for repetition. Keep the reasoning, not just the answer.
          </AppText>
        )}
      </Card>

      <Card style={styles.breakdown}>
        <AppText variant="label">Score breakdown</AppText>
        {CRITERIA_LABELS.map(({ key, label }) => (
          <View key={key} style={styles.criteriaRow}>
            <View style={styles.criteriaHead}>
              <AppText variant="micro">{label}</AppText>
              <AppText variant="micro" color={colors.textSecondary}>
                {breakdown.criteria[key].toFixed(1)}
              </AppText>
            </View>
            <ProgressBar value={breakdown.criteria[key] / 10} height={5} color={tone} />
          </View>
        ))}
      </Card>

      <Card style={styles.feedback}>
        <AppText variant="subheading">Coach review</AppText>
        {breakdown.feedback.map((line, lineIndex) => (
          <AppText key={`${lineIndex}-${line.slice(0, 12)}`} variant="body" color={colors.textSecondary}>
            {line}
          </AppText>
        ))}
        <View style={styles.coachNote}>
          <Ionicons name="megaphone-outline" size={16} color={colors.purpleBright} />
          <AppText variant="bodyStrong" style={{ flex: 1 }}>
            {breakdown.coachLine}
          </AppText>
        </View>
      </Card>

      <Card tone="outline" style={styles.metaCard}>
        <AppText variant="label">What the best line was</AppText>
        {drill.options
          .filter((option) => option.quality === 'best')
          .map((option) => (
            <View key={option.id} style={{ gap: 4 }}>
              <AppText variant="bodyStrong" color={colors.green}>
                {option.label}
              </AppText>
              <AppText variant="caption">{option.consequence}</AppText>
            </View>
          ))}
      </Card>

      <PrimaryButton
        label={hasNext ? 'Next scenario' : 'Finish session'}
        icon="arrow-forward"
        onPress={onNext}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: spacing.base,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  contextCard: {
    gap: spacing.md,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  heroRow: {
    gap: 2,
  },
  contextBlock: {
    gap: spacing.sm,
  },
  infoLine: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  infoLabel: {
    width: 72,
    paddingTop: 1,
  },
  options: {
    gap: spacing.md,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.base,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  optionActive: {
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
    marginTop: 2,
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
    minHeight: 96,
    textAlignVertical: 'top',
  },
  result: {
    gap: spacing.md,
  },
  scoreCard: {
    gap: spacing.sm,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.base,
  },
  breakdown: {
    gap: spacing.sm,
  },
  criteriaRow: {
    gap: 4,
  },
  criteriaHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  feedback: {
    gap: spacing.sm,
  },
  coachNote: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
  },
  metaCard: {
    gap: spacing.sm,
  },
  summary: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xl,
  },
});
