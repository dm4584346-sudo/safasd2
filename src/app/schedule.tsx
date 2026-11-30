import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import {
  AppText,
  Card,
  Chip,
  IconButton,
  ModalHeader,
  PrimaryButton,
  Screen,
  SectionHeader,
  Stepper,
  TextField,
} from '@/components/ui';
import { colors, radius, spacing } from '@/theme/tokens';
import { getDatabase } from '@/db';
import { trainingRepository } from '@/db/repositories';
import { WEEKDAYS } from '@/domain/scheduleTemplate';
import { MODULE_SESSION_TITLE, type DrillModule } from '@/domain/training';
import { TRAINING_BLOCK_META, type TrainingBlockType } from '@/domain/types';
import { recommendNext, type TrainingRecommendation } from '@/features/coach/analysis';
import { useApp } from '@/state/AppProvider';
import { formatDuration, minutesToClock } from '@/utils/date';

const BLOCK_TYPES = Object.values(TRAINING_BLOCK_META);

function BlockTimeEditor({ value, onCommit }: { value: string; onCommit: (next: string) => void }) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const commit = () => {
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(draft)) {
      onCommit(draft);
    } else {
      setDraft(value);
    }
  };

  return (
    <TextInput
      value={draft}
      onChangeText={setDraft}
      onBlur={commit}
      onSubmitEditing={commit}
      keyboardType="numbers-and-punctuation"
      maxLength={5}
      returnKeyType="done"
      selectionColor={colors.purple}
      style={styles.timeInput}
      accessibilityLabel="Block start time"
    />
  );
}

export default function ScheduleScreen() {
  const { data, actions } = useApp();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<TrainingBlockType>('theory');
  const [startTime, setStartTime] = useState('18:00');
  const [duration, setDuration] = useState(45);
  const [recommendation, setRecommendation] = useState<TrainingRecommendation | null>(null);
  const [addedRecommendation, setAddedRecommendation] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getDatabase()
      .then(async ({ exec }) => {
        const dashboard = await trainingRepository.dashboard(exec);
        if (!cancelled && dashboard.totalAttempts > 0) {
          setRecommendation(recommendNext(dashboard));
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const recommendationType = (module: DrillModule): TrainingBlockType =>
    module === 'item' || module === 'draft' ? 'analysis' : 'situational';

  const addRecommendation = async () => {
    if (!recommendation) return;
    const latest = [...data.schedule].sort((a, b) => a.sortOrder - b.sortOrder).at(-1);
    const nextStart = latest
      ? minutesToClock(latest.startTime, latest.durationMinutes + 10)
      : '18:00';
    await actions.addBlock({
      title: MODULE_SESSION_TITLE[recommendation.module],
      type: recommendationType(recommendation.module),
      startTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(nextStart) ? nextStart : '18:00',
      durationMinutes: 20,
      isBreak: false,
    });
    setAddedRecommendation(true);
  };

  const blocks = [...data.schedule].sort((a, b) => a.sortOrder - b.sortOrder);
  const totalMinutes = blocks.reduce((sum, block) => sum + block.durationMinutes, 0);
  const breakMinutes = blocks
    .filter((block) => block.isBreak)
    .reduce((sum, block) => sum + block.durationMinutes, 0);

  const changeDuration = async (id: number, current: number, delta: number) => {
    const next = Math.max(5, Math.min(240, current + delta));
    if (next === current) return;
    await actions.updateBlock(id, { durationMinutes: next });
  };

  const removeBlock = (id: number, blockTitle: string) => {
    Alert.alert('Delete block', `Remove “${blockTitle}” from the schedule?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void actions.removeBlock(id) },
    ]);
  };

  const addBlock = async () => {
    const cleanTitle = title.trim();
    if (cleanTitle.length < 2) {
      Alert.alert('Name required', 'Give the block a name.');
      return;
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
      Alert.alert('Invalid time', 'Use 24h format, for example 19:30.');
      return;
    }
    await actions.addBlock({
      title: cleanTitle,
      type,
      startTime,
      durationMinutes: duration,
      isBreak: type === 'break',
    });
    setTitle('');
    setAdding(false);
  };

  return (
    <View style={styles.root}>
      <ModalHeader title="Schedule" subtitle={`${formatDuration(totalMinutes)} planned · ${formatDuration(breakMinutes)} breaks`} />
      <Screen footerInset={40} contentContainerStyle={{ gap: spacing.base }}>
        <Card tone="alt">
          <View style={styles.restHeader}>
            <View style={{ flex: 1 }}>
              <AppText variant="label">Rest days</AppText>
              <AppText variant="caption">Days without automatic planning.</AppText>
            </View>
          </View>
          <View style={styles.weekRow}>
            {WEEKDAYS.map((day) => {
              const isRest = data.settings.restDays.includes(day.index);
              return (
                <Pressable
                  key={day.index}
                  onPress={() => actions.toggleRestDay(day.index)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isRest }}
                  style={({ pressed }) => [
                    styles.dayChip,
                    isRest && styles.dayChipRest,
                    pressed && { opacity: 0.75 },
                  ]}>
                  <AppText variant="caption" color={isRest ? colors.red : colors.textSecondary}>
                    {day.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </Card>

        {recommendation ? (
          <Card tone="purple" style={{ gap: spacing.sm }}>
            <View style={styles.restHeader}>
              <View style={{ flex: 1 }}>
                <AppText variant="label">Recommended from your training results</AppText>
                <AppText variant="bodyStrong">{recommendation.title}</AppText>
              </View>
            </View>
            <AppText variant="caption">{recommendation.reason}</AppText>
            <View style={styles.weekRow}>
              <PrimaryButton
                label={addedRecommendation ? 'Added to schedule' : 'Add as a 20 min block'}
                disabled={addedRecommendation}
                style={{ flexGrow: 1 }}
                onPress={() => void addRecommendation()}
              />
            </View>
          </Card>
        ) : null}

        <SectionHeader title="Training blocks" subtitle="Duration edits apply to today’s plan" />

        <View style={styles.list}>
          {blocks.map((block) => {
            const meta = TRAINING_BLOCK_META[block.type] ?? TRAINING_BLOCK_META.theory;
            return (
              <Card key={block.id} padded={false} style={styles.blockCard}>
                <View style={styles.blockTop}>
                  <View style={[styles.typeDot, { backgroundColor: meta.color }]} />
                  <View style={styles.blockText}>
                    <AppText variant="bodyStrong" numberOfLines={1}>
                      {block.title}
                    </AppText>
                    <AppText variant="micro" color={meta.color}>
                      {meta.label} · {block.startTime} → {minutesToClock(block.startTime, block.durationMinutes)}
                    </AppText>
                  </View>
                  <IconButton icon="trash-outline" size={32} variant="ghost" onPress={() => removeBlock(block.id, block.title)} />
                </View>
                <View style={styles.blockFooter}>
                  <View style={styles.timeBlock}>
                    <AppText variant="caption">Start</AppText>
                    <BlockTimeEditor
                      value={block.startTime}
                      onCommit={(next) => {
                        if (next !== block.startTime) void actions.updateBlock(block.id, { startTime: next });
                      }}
                    />
                  </View>
                  <View style={styles.stepperRow}>
                    <Pressable
                      onPress={() => changeDuration(block.id, block.durationMinutes, -15)}
                      style={({ pressed }) => [styles.stepBtn, pressed && { opacity: 0.7 }]}>
                      <Ionicons name="remove" size={14} color={colors.text} />
                    </Pressable>
                    <AppText variant="bodyStrong" style={{ minWidth: 52, textAlign: 'center' }}>
                      {formatDuration(block.durationMinutes)}
                    </AppText>
                    <Pressable
                      onPress={() => changeDuration(block.id, block.durationMinutes, 15)}
                      style={({ pressed }) => [styles.stepBtn, pressed && { opacity: 0.7 }]}>
                      <Ionicons name="add" size={14} color={colors.text} />
                    </Pressable>
                  </View>
                </View>
              </Card>
            );
          })}
        </View>

        {adding ? (
          <Card tone="purple" style={{ gap: spacing.md }}>
            <AppText variant="label">New block</AppText>
            <TextField label="Title" value={title} onChangeText={setTitle} placeholder="e.g. Laning drill" maxLength={40} />
            <View style={styles.chips}>
              {BLOCK_TYPES.map((item) => (
                <Chip
                  key={item.type}
                  label={item.label}
                  selected={type === item.type}
                  onPress={() => setType(item.type)}
                />
              ))}
            </View>
            <TextField
              label="Start time (24h)"
              value={startTime}
              onChangeText={setStartTime}
              placeholder="19:30"
              keyboardType="numbers-and-punctuation"
              maxLength={5}
            />
            <Stepper label="Duration (minutes)" value={duration} onChange={setDuration} min={5} max={240} step={5} />
            <PrimaryButton label="Add block" icon="add" onPress={addBlock} />
          </Card>
        ) : (
          <PrimaryButton label="Add training block" icon="add" onPress={() => setAdding(true)} />
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  restHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  weekRow: {
    flexDirection: 'row',
    gap: 6,
  },
  dayChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceHigh,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  dayChipRest: {
    backgroundColor: colors.redSoft,
    borderColor: 'rgba(239,68,89,0.4)',
  },
  list: {
    gap: spacing.sm,
  },
  blockCard: {
    padding: spacing.md,
    gap: spacing.md,
  },
  blockTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  typeDot: {
    width: 4,
    height: 30,
    borderRadius: 2,
  },
  blockText: {
    flex: 1,
    gap: 2,
  },
  blockFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  timeBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  timeInput: {
    minWidth: 64,
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceHigh,
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHigh,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
});
