import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Card,
  Chip,
  Divider,
  IconButton,
  ModalHeader,
  PrimaryButton,
  Screen,
  Stepper,
  TextField,
} from '@/components/ui';
import { colors, radius, spacing } from '@/theme/tokens';
import { formatWinrate } from '@/domain/analytics';
import { POSITIONS, POSITION_LABELS, type Position } from '@/domain/types';
import { useApp } from '@/state/AppProvider';

export default function HeroDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { data, actions } = useApp();
  const hero = data.heroes.find((entry) => entry.slug === slug);

  const [position, setPosition] = useState<Position | null>(hero?.position ?? null);
  const [mastery, setMastery] = useState(hero?.masteryLevel ?? 1);
  const [matches, setMatches] = useState(String(hero?.matches ?? 0));
  const [wins, setWins] = useState(String(hero?.wins ?? 0));
  const [strengths, setStrengths] = useState<string[]>(hero?.strengths ?? []);
  const [weaknesses, setWeaknesses] = useState<string[]>(hero?.weaknesses ?? []);
  const [strengthDraft, setStrengthDraft] = useState('');
  const [weaknessDraft, setWeaknessDraft] = useState('');
  const [saving, setSaving] = useState(false);

  if (!hero) {
    return (
      <View style={styles.root}>
        <ModalHeader title="Hero" />
        <AppText variant="body" style={{ padding: spacing.lg }}>
          This hero is not in your pool anymore.
        </AppText>
      </View>
    );
  }

  const parsedMatches = Math.max(0, Number(matches) || 0);
  const parsedWins = Math.min(parsedMatches, Math.max(0, Number(wins) || 0));

  const addTag = (kind: 'strength' | 'weakness') => {
    const draft = (kind === 'strength' ? strengthDraft : weaknessDraft).trim();
    if (draft.length < 2) return;
    if (kind === 'strength') {
      if (!strengths.includes(draft)) setStrengths([...strengths, draft]);
      setStrengthDraft('');
    } else {
      if (!weaknesses.includes(draft)) setWeaknesses([...weaknesses, draft]);
      setWeaknessDraft('');
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      await actions.updateHero(hero.id, {
        position,
        masteryLevel: mastery,
        matches: parsedMatches,
        wins: parsedWins,
        strengths,
        weaknesses,
      });
      router.back();
    } catch (cause) {
      Alert.alert('Could not save', cause instanceof Error ? cause.message : 'Unknown error');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    Alert.alert('Remove hero', `Remove ${hero.name} from your pool? Match history stays intact.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await actions.removeHero(hero.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ModalHeader
        title={hero.name}
        subtitle={`${POSITION_LABELS[position ?? 'offlane']} · mastery ${mastery}/5`}
        right={<IconButton icon="trash-outline" size={34} variant="ghost" onPress={remove} />}
      />
      <Screen footerInset={40} contentContainerStyle={{ gap: spacing.base }}>
        <Card tone="purple" style={styles.summary}>
          <View style={[styles.art, { backgroundColor: `${hero.accentColor}26`, borderColor: `${hero.accentColor}66` }]}>
            <AppText style={{ fontSize: 20, fontWeight: '800', color: hero.accentColor }}>
              {hero.name
                .split(' ')
                .map((part) => part[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </AppText>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label">Recorded performance</AppText>
            <AppText variant="heading">
              {parsedMatches} games · {formatWinrate(parsedWins, parsedMatches)}
            </AppText>
            <AppText variant="caption">
              {parsedMatches > 0
                ? `${parsedWins} wins · ${parsedMatches - parsedWins} losses`
                : 'Enter your own numbers — nothing is estimated'}
            </AppText>
          </View>
        </Card>

        <View style={styles.section}>
          <AppText variant="label">Position</AppText>
          <View style={styles.chips}>
            {POSITIONS.map((item) => (
              <Chip
                key={item.value}
                label={`${item.short} ${item.label}`}
                selected={position === item.value}
                onPress={() => setPosition(item.value)}
              />
            ))}
          </View>
        </View>

        <Card tone="alt">
          <Stepper label="Mastery level" value={mastery} onChange={setMastery} min={1} max={5} suffix="/ 5" />
          <Divider style={{ marginVertical: spacing.md }} />
          <View style={styles.recordRow}>
            <View style={{ flex: 1 }}>
              <TextField
                label="Matches"
                value={matches}
                onChangeText={setMatches}
                keyboardType="number-pad"
                maxLength={4}
              />
            </View>
            <View style={{ flex: 1 }}>
              <TextField
                label="Wins"
                value={wins}
                onChangeText={setWins}
                keyboardType="number-pad"
                maxLength={4}
              />
            </View>
          </View>
        </Card>

        <View style={styles.section}>
          <AppText variant="label">Strengths</AppText>
          <View style={styles.chips}>
            {strengths.map((tag) => (
              <Pressable
                key={tag}
                onPress={() => setStrengths(strengths.filter((item) => item !== tag))}
                style={styles.tagWrap}>
                <Chip label={`${tag}  ×`} selected />
              </Pressable>
            ))}
          </View>
          <View style={styles.addRow}>
            <View style={{ flex: 1 }}>
              <TextField
                value={strengthDraft}
                onChangeText={setStrengthDraft}
                placeholder="e.g. strong lane pressure"
                onSubmitEditing={() => addTag('strength')}
                returnKeyType="done"
              />
            </View>
            <IconButton icon="add" onPress={() => addTag('strength')} />
          </View>
        </View>

        <View style={styles.section}>
          <AppText variant="label">Weaknesses</AppText>
          <View style={styles.chips}>
            {weaknesses.map((tag) => (
              <Pressable
                key={tag}
                onPress={() => setWeaknesses(weaknesses.filter((item) => item !== tag))}
                style={styles.tagWrap}>
                <Chip label={`${tag}  ×`} />
              </Pressable>
            ))}
          </View>
          <View style={styles.addRow}>
            <View style={{ flex: 1 }}>
              <TextField
                value={weaknessDraft}
                onChangeText={setWeaknessDraft}
                placeholder="e.g. falls off after 25 min"
                onSubmitEditing={() => addTag('weakness')}
                returnKeyType="done"
              />
            </View>
            <IconButton icon="add" onPress={() => addTag('weakness')} />
          </View>
        </View>

        <PrimaryButton
          label={saving ? 'Saving…' : 'Save hero'}
          onPress={save}
          loading={saving}
          icon="checkmark"
        />
        <View style={styles.hintRow}>
          <Ionicons name="information-circle-outline" size={14} color={colors.textMuted} />
          <AppText variant="caption" style={{ flex: 1 }}>
            Logged matches update the games and winrate automatically.
          </AppText>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  art: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  section: {
    gap: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagWrap: {
    borderRadius: radius.pill,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  recordRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  hintRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
});
