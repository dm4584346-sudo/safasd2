import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Card,
  Chip,
  IconButton,
  ModalHeader,
  PrimaryButton,
  Screen,
  TextField,
} from '@/components/ui';
import { colors, spacing } from '@/theme/tokens';
import { useApp } from '@/state/AppProvider';

const SUGGESTIONS = [
  'Laning',
  'Map awareness',
  'Itemisation',
  'Teamfighting',
  'Drafting',
  'Positioning',
  'Farming efficiency',
  'Vision control',
  'Communication',
  'Roshan control',
  'Catch & initiation',
  'Buyback decisions',
];

export default function FocusAreasScreen() {
  const router = useRouter();
  const { data, actions } = useApp();
  const todayRow = data.progress.find((row) => row.date === data.today);

  const [strengths, setStrengths] = useState<string[]>(todayRow?.strengths ?? []);
  const [weaknesses, setWeaknesses] = useState<string[]>(todayRow?.weaknesses ?? []);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const addCustom = () => {
    const value = draft.trim();
    if (value.length < 2) return;
    if (!weaknesses.includes(value)) setWeaknesses([...weaknesses, value]);
    setDraft('');
  };

  const toggleSuggestion = (tag: string) => {
    if (weaknesses.includes(tag)) {
      setWeaknesses(weaknesses.filter((item) => item !== tag));
    } else if (strengths.includes(tag)) {
      setStrengths(strengths.filter((item) => item !== tag));
    } else {
      setWeaknesses([...weaknesses, tag]);
    }
  };

  const markStrong = (tag: string) => {
    setWeaknesses(weaknesses.filter((item) => item !== tag));
    if (!strengths.includes(tag)) setStrengths([...strengths, tag]);
  };

  const save = async () => {
    setSaving(true);
    try {
      await actions.setFocusAreas({ strengths, weaknesses });
      router.back();
    } catch (cause) {
      Alert.alert('Could not save', cause instanceof Error ? cause.message : 'Unknown error');
    } finally {
      setSaving(false);
    }
  };

  const tags = Array.from(new Set([...SUGGESTIONS, ...strengths, ...weaknesses]));

  return (
    <View style={styles.root}>
      <ModalHeader title="Focus areas" subtitle="What you are good at, and what leaks MMR" />
      <Screen footerInset={40} contentContainerStyle={{ gap: spacing.base }}>
        <Card style={{ gap: spacing.sm }}>
          <AppText variant="label">Strengths ({strengths.length})</AppText>
          <View style={styles.chips}>
            {strengths.map((tag) => (
              <Pressable key={tag} onPress={() => setStrengths(strengths.filter((item) => item !== tag))}>
                <Chip label={`${tag}  ×`} selected />
              </Pressable>
            ))}
            {strengths.length === 0 ? <AppText variant="caption">Tap a suggestion → Strong.</AppText> : null}
          </View>
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <AppText variant="label">Weak points ({weaknesses.length})</AppText>
          <View style={styles.chips}>
            {weaknesses.map((tag) => (
              <Pressable key={tag} onPress={() => setWeaknesses(weaknesses.filter((item) => item !== tag))}>
                <Chip label={`${tag}  ×`} />
              </Pressable>
            ))}
            {weaknesses.length === 0 ? <AppText variant="caption">Everything you add lands here by default.</AppText> : null}
          </View>
        </Card>

        <View style={styles.addRow}>
          <View style={{ flex: 1 }}>
            <TextField
              label="Custom focus"
              value={draft}
              onChangeText={setDraft}
              placeholder="e.g. high-ground fights"
              onSubmitEditing={addCustom}
              returnKeyType="done"
            />
          </View>
          <IconButton icon="add" onPress={addCustom} />
        </View>

        <AppText variant="label">Suggestions</AppText>
        <View style={styles.suggestions}>
          {tags.map((tag) => {
            const isStrong = strengths.includes(tag);
            const isWeak = weaknesses.includes(tag);
            return (
              <View key={tag} style={[styles.suggestion, (isStrong || isWeak) && styles.suggestionActive]}>
                <Pressable onPress={() => toggleSuggestion(tag)} style={styles.suggestionLabel}>
                  <AppText
                    variant="caption"
                    color={isStrong ? colors.purpleBright : isWeak ? colors.red : colors.textSecondary}>
                    {tag}
                  </AppText>
                </Pressable>
                <Pressable
                  accessibilityLabel={`Mark ${tag} as strength`}
                  onPress={() => markStrong(tag)}
                  hitSlop={6}>
                  <AppText variant="micro" color={isStrong ? colors.purpleBright : colors.textMuted}>
                    STRONG
                  </AppText>
                </Pressable>
              </View>
            );
          })}
        </View>

        <PrimaryButton
          label={saving ? 'Saving…' : 'Save focus areas'}
          onPress={save}
          loading={saving}
          icon="checkmark"
        />
        <AppText variant="caption">
          Saved per day. Phase 2 recommendations will read the latest entry to pick drills.
        </AppText>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.surfaceAlt,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  suggestionActive: {
    borderColor: colors.borderStrong,
  },
  suggestionLabel: {
    paddingVertical: 1,
  },
});
