import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Chip, ModalHeader, Screen, TextField } from '@/components/ui';
import { colors, radius, spacing } from '@/theme/tokens';
import { HERO_CATALOG } from '@/domain/heroes';
import { POSITIONS, type Position } from '@/domain/types';
import { useApp } from '@/state/AppProvider';

export default function HeroPickerScreen() {
  const { data, actions } = useApp();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Position | null>(null);
  const [added, setAdded] = useState<string[]>([]);

  const ownedSlugs = new Set([...data.heroes.map((hero) => hero.slug), ...added]);

  const heroes = useMemo(() => {
    const term = query.trim().toLowerCase();
    return HERO_CATALOG.filter((hero) => {
      if (filter && !hero.positions.includes(filter)) return false;
      if (!term) return true;
      return hero.name.toLowerCase().includes(term);
    });
  }, [filter, query]);

  const add = async (slug: string) => {
    if (ownedSlugs.has(slug)) return;
    const hero = HERO_CATALOG.find((entry) => entry.slug === slug);
    try {
      await actions.addHero(slug, hero?.positions[0] ?? null);
      setAdded((current) => [...current, slug]);
    } catch (cause) {
      Alert.alert('Could not add hero', cause instanceof Error ? cause.message : 'Unknown error');
    }
  };

  return (
    <View style={styles.root}>
      <ModalHeader title="Add hero" subtitle="Pick any Dota 2 hero for your pool" />
      <Screen footerInset={40} contentContainerStyle={{ gap: spacing.base }}>
        <TextField
          placeholder="Search heroes"
          value={query}
          onChangeText={setQuery}
          icon="search-outline"
          autoCorrect={false}
        />
        <View style={styles.filters}>
          <Chip label="All" selected={filter === null} onPress={() => setFilter(null)} />
          {POSITIONS.map((position) => (
            <Chip
              key={position.value}
              label={position.short}
              selected={filter === position.value}
              onPress={() => setFilter(position.value)}
            />
          ))}
        </View>

        <View style={styles.list}>
          {heroes.map((hero) => {
            const owned = ownedSlugs.has(hero.slug);
            return (
              <Pressable
                key={hero.slug}
                disabled={owned}
                onPress={() => add(hero.slug)}
                style={({ pressed }) => [styles.row, owned && styles.rowOwned, pressed && { opacity: 0.75 }]}>
                <View style={[styles.dot, { backgroundColor: hero.color }]} />
                <View style={{ flex: 1 }}>
                  <AppText variant="bodyStrong">{hero.name}</AppText>
                  <AppText variant="micro">{hero.positions.map((p) => p.replace('_', ' ')).join(' · ')}</AppText>
                </View>
                {owned ? (
                  <Ionicons name="checkmark-circle" size={20} color={colors.green} />
                ) : (
                  <Ionicons name="add-circle-outline" size={20} color={colors.purpleBright} />
                )}
              </Pressable>
            );
          })}
          {heroes.length === 0 ? (
            <AppText variant="caption" style={{ textAlign: 'center', marginTop: spacing.lg }}>
              No heroes match that search.
            </AppText>
          ) : null}
        </View>

        <AppText variant="caption">
          Suggested roles are a shortcut for filtering — you can change a hero’s position in its card after adding.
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
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  list: {
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  rowOwned: {
    opacity: 0.55,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
