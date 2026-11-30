import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors, radius, spacing } from '@/theme/tokens';
import { TRAINING_BLOCK_META, type TrainingSession } from '@/domain/types';
import { formatDuration, shortDate } from '@/utils/date';

export function SessionRow({
  session,
  onToggle,
  compact = false,
}: {
  session: TrainingSession;
  onToggle?: (completed: boolean) => void;
  compact?: boolean;
}) {
  const meta = TRAINING_BLOCK_META[session.type];
  const completed = session.status === 'completed';

  return (
    <View style={[styles.row, completed && styles.rowCompleted]}>
      <View style={[styles.typeBar, { backgroundColor: meta.color }]} />
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: completed }}
        accessibilityLabel={`${session.title} ${completed ? 'completed' : 'not completed'}`}
        disabled={!onToggle}
        onPress={() => onToggle?.(!completed)}
        hitSlop={6}
        style={({ pressed }) => [styles.check, pressed && { opacity: 0.7 }]}>
        <Ionicons
          name={completed ? 'checkmark-circle' : 'ellipse-outline'}
          size={22}
          color={completed ? colors.green : colors.textMuted}
        />
      </Pressable>

      <View style={styles.body}>
        <AppText
          variant={compact ? 'body' : 'bodyStrong'}
          color={completed ? colors.textSecondary : colors.text}
          numberOfLines={1}>
          {session.title}
        </AppText>
        <View style={styles.metaRow}>
          <AppText variant="micro" color={meta.color}>
            {meta.label}
          </AppText>
          <AppText variant="micro">{formatDuration(session.plannedMinutes)}</AppText>
          {session.status === 'skipped' ? (
            <AppText variant="micro" color={colors.red}>
              Skipped
            </AppText>
          ) : null}
        </View>
      </View>

      {completed && session.actualMinutes > 0 ? (
        <AppText variant="caption" color={colors.green}>
          +{formatDuration(session.actualMinutes)}
        </AppText>
      ) : null}
    </View>
  );
}

export function HistoryRow({ session }: { session: TrainingSession }) {
  const meta = TRAINING_BLOCK_META[session.type];
  return (
    <View style={styles.historyRow}>
      <View style={[styles.historyDot, { backgroundColor: meta.color }]} />
      <View style={styles.body}>
        <AppText variant="body" numberOfLines={1}>
          {session.title}
        </AppText>
        <AppText variant="micro">
          {shortDate(session.date)} · {meta.label}
        </AppText>
      </View>
      <AppText variant="caption" color={colors.textSecondary}>
        {formatDuration(session.actualMinutes)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 10,
    paddingRight: spacing.md,
    paddingLeft: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  rowCompleted: {
    opacity: 0.72,
  },
  typeBar: {
    width: 3,
    height: 28,
    borderRadius: 2,
  },
  check: {
    padding: 2,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 10,
  },
  historyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
