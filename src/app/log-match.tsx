import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import {
  AppText,
  Card,
  Chip,
  ModalHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
  Stepper,
  TextField,
} from '@/components/ui';
import { colors, spacing } from '@/theme/tokens';
import { useApp } from '@/state/AppProvider';

export default function LogMatchScreen() {
  const router = useRouter();
  const { data, actions } = useApp();
  const profile = data.profile;

  const [result, setResult] = useState<'win' | 'loss'>('win');
  const [heroId, setHeroId] = useState<number | null>(data.heroes[0]?.id ?? null);
  const [delta, setDelta] = useState(25);
  const [duration, setDuration] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  if (!profile) return null;

  const selectedHero = data.heroes.find((hero) => hero.id === heroId) ?? null;
  const mmrAfter = Math.max(0, profile.currentMmr + (result === 'win' ? delta : -delta));

  const save = async () => {
    setSaving(true);
    try {
      await actions.logMatch({
        heroId,
        result,
        deltaMmr: delta,
        position: selectedHero?.position ?? profile.primaryPosition,
        durationMinutes: duration.trim() ? Math.max(0, Number(duration) || 0) : null,
        notes: notes.trim(),
      });
      router.back();
    } catch (cause) {
      Alert.alert('Could not save match', cause instanceof Error ? cause.message : 'Unknown error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ModalHeader title="Log match" subtitle="Updates MMR, winrate and hero stats" />
      <Screen footerInset={40} contentContainerStyle={{ gap: spacing.base }}>
        <SegmentedControl
          value={result}
          onChange={setResult}
          options={[
            { value: 'win', label: 'Win' },
            { value: 'loss', label: 'Loss' },
          ]}
        />

        <View style={styles.section}>
          <AppText variant="label">Hero</AppText>
          <View style={styles.chips}>
            {data.heroes.map((hero) => (
              <Chip
                key={hero.id}
                label={hero.name}
                selected={heroId === hero.id}
                onPress={() => setHeroId(heroId === hero.id ? null : hero.id)}
              />
            ))}
            {data.heroes.length === 0 ? (
              <AppText variant="caption">No heroes in your pool yet — add them in Profile.</AppText>
            ) : null}
          </View>
        </View>

        <Card tone="alt">
          <Stepper
            label={result === 'win' ? 'MMR gained' : 'MMR lost'}
            value={delta}
            onChange={setDelta}
            min={0}
            max={100}
            step={5}
          />
          <AppText variant="caption" style={{ marginTop: spacing.sm }}>
            {`${profile.currentMmr.toLocaleString('en-US')} → ${mmrAfter.toLocaleString('en-US')} MMR`}
          </AppText>
        </Card>

        <TextField
          label="Duration (minutes, optional)"
          value={duration}
          onChangeText={setDuration}
          keyboardType="number-pad"
          maxLength={3}
          placeholder="e.g. 42"
        />

        <TextField
          label="Notes (optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="What decided the game?"
          multiline
          style={{ minHeight: 70, textAlignVertical: 'top' }}
          maxLength={280}
        />

        <PrimaryButton
          label={saving ? 'Saving…' : 'Save match'}
          onPress={save}
          loading={saving}
          icon="checkmark"
        />
        <AppText variant="caption">
          MMR change is your own entry. Adjust it to exactly what the game awarded.
        </AppText>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  section: {
    gap: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
});
