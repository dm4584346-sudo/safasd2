import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';

import {
  AppText,
  Badge,
  Card,
  Chip,
  GhostButton,
  PageHeader,
  PrimaryButton,
  Screen,
  SecondaryButton,
  SectionHeader,
  TextField,
} from '@/components/ui';
import { getDatabase } from '@/db';
import { coachRepository, repetitionRepository, trainingRepository } from '@/db/repositories';
import type { CoachMessageRecord, TrainingDashboard } from '@/domain/training';
import { DRILL_MODULE_LABELS, SKILL_CATEGORY_META } from '@/domain/training';
import { recommendNext } from '@/features/coach/analysis';
import type { CoachContext } from '@/features/coach/coach';
import {
  DEFAULT_GEMINI_MODEL,
  GEMINI_DOCS_URL,
  askCoach,
  clearGeminiConfig,
  getGeminiConfig,
  saveGeminiConfig,
} from '@/features/coach/gemini';
import { useApp } from '@/state/AppProvider';
import { colors, radius, spacing } from '@/theme/tokens';

const MODULE_ROUTES = {
  situation: '/training/situation',
  pro: '/training/pro',
  item: '/training/item-builder',
  draft: '/training/draft',
  review: '/training/repetition',
} as const;

const STARTERS = [
  'Review my biggest mistake so far',
  'What should I train next?',
  'How do I decide when to leave the lane as a support?',
];

export default function CoachScreen() {
  const router = useRouter();
  const { data } = useApp();
  const [messages, setMessages] = useState<CoachMessageRecord[]>([]);
  const [dashboard, setDashboard] = useState<TrainingDashboard | null>(null);
  const [due, setDue] = useState(0);
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const [geminiReady, setGeminiReady] = useState(false);
  const [geminiModel, setGeminiModel] = useState(DEFAULT_GEMINI_MODEL);
  const [keyDraft, setKeyDraft] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { exec } = await getDatabase();
    const [history, nextDashboard, dueCount, config] = await Promise.all([
      coachRepository.list(exec, 40),
      trainingRepository.dashboard(exec),
      repetitionRepository.countDue(exec),
      getGeminiConfig(),
    ]);
    setMessages(history);
    setDashboard(nextDashboard);
    setDue(dueCount);
    setGeminiReady(!!config);
    setGeminiModel(config?.model ?? DEFAULT_GEMINI_MODEL);
  }, []);

  useEffect(() => {
    load().catch(() => setNotice('Could not read local coach history on this device.'));
  }, [load]);

  const recommendation = useMemo(
    () => (dashboard ? recommendNext(dashboard) : null),
    [dashboard],
  );

  const send = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || thinking) return;
    setThinking(true);
    setNotice(null);
    try {
      const { exec } = await getDatabase();
      const [nextDashboard, lastAttempt] = await Promise.all([
        trainingRepository.dashboard(exec),
        trainingRepository.lastAttempt(exec),
      ]);
      const context: CoachContext = {
        dashboard: nextDashboard,
        dueMistakes: await repetitionRepository.countDue(exec),
        lastAttempt,
        positions: data.profile
          ? [
              data.profile.primaryPosition,
              data.profile.secondaryPosition,
              data.profile.tertiaryPosition,
            ]
          : [],
        recommendation: recommendNext(nextDashboard),
      };
      const userMessage = await coachRepository.add(exec, 'player', trimmed);
      setMessages((prev) => [...prev, userMessage]);
      setDraft('');
      const reply = await askCoach(trimmed, context);
      const coachMessage = await coachRepository.add(exec, 'coach', reply.text, {
        source: reply.source,
        recommendation: context.recommendation.module,
      });
      setMessages((prev) => [...prev, coachMessage]);
      setDashboard(nextDashboard);
      setDue(context.dueMistakes);
    } catch {
      setNotice('The coach could not answer. The local history is still on this device.');
    } finally {
      setThinking(false);
    }
  };

  const saveKey = async () => {
    const ok = await saveGeminiConfig({ apiKey: keyDraft });
    if (!ok) {
      setNotice('The key is empty or the platform secure store is not available.');
      return;
    }
    setKeyDraft('');
    setGeminiReady(true);
    setSettingsOpen(false);
    setNotice('Key saved in the device keychain. Requests now try Gemini first.');
  };

  const removeKey = async () => {
    await clearGeminiConfig();
    setGeminiReady(false);
    setNotice('Key removed. The coach uses the on-device engine only.');
  };

  const clearChat = async () => {
    const { exec } = await getDatabase();
    await coachRepository.clear(exec);
    setMessages([]);
  };

  return (
    <Screen
      header={
        <PageHeader
          title="AI Coach"
          subtitle={
            geminiReady ? `Cloud coach fallback · ${geminiModel}` : 'On-device coach · works offline'
          }
          right={
            <GhostButton
              label={geminiReady ? 'Cloud' : 'Setup'}
              onPress={() => setSettingsOpen((value) => !value)}
            />
          }
        />
      }>
      <Card tone="purple" style={styles.hero}>
        <View style={styles.heroTop}>
          <Badge label={geminiReady ? 'Gemini optional' : 'On-device'} tone="purple" />
          <AppText variant="micro">Strict mode</AppText>
        </View>
        <AppText variant="heading">A coach that does not agree with you by default</AppText>
        <AppText variant="body" color={colors.textSecondary}>
          It scores the decision against the scenario's criteria, tells you what a better line is,
          and separates objective facts (timings, map state) from debatable reads. If the answer is
          bad, it says so plainly instead of praising the effort.
        </AppText>
      </Card>

      {recommendation ? (
        <Card style={styles.rec}>
          <View style={styles.recTop}>
            <Badge label="Next action" tone="purple" />
            <AppText variant="micro">{DRILL_MODULE_LABELS[recommendation.module]}</AppText>
          </View>
          <AppText variant="subheading">{recommendation.title}</AppText>
          <AppText variant="caption">{recommendation.reason}</AppText>
          <PrimaryButton
            label="Start now"
            onPress={() => router.push(MODULE_ROUTES[recommendation.module] as never)}
          />
        </Card>
      ) : null}

      {due > 0 ? (
        <Card tone="alt" style={styles.dueCard}>
          <View style={styles.recTop}>
            <Badge label={`${due} due`} tone="red" />
            <AppText variant="micro">Error repetition</AppText>
          </View>
          <AppText variant="body">
            Mistakes are coming back for review. The coach will keep returning to them until your
            answers change.
          </AppText>
          <SecondaryButton
            label="Open repetition queue"
            onPress={() => router.push('/training/repetition')}
          />
        </Card>
      ) : null}

      <SectionHeader title="Trainers" subtitle="Every result is recorded to your history" />
      <View style={styles.grid}>
        {(
          [
            ['situation', 'Situation trainer', 'shield-outline'],
            ['pro', 'Pro player mode', 'trophy-outline'],
            ['item', 'Item builder', 'cube-outline'],
            ['draft', 'Draft trainer', 'people-outline'],
          ] as const
        ).map(([id, label, icon]) => (
          <View key={id} style={styles.trainerTile}>
            <View style={styles.trainerIcon}>
              <Ionicons name={icon} size={18} color={colors.purpleBright} />
            </View>
            <AppText variant="bodyStrong">{label}</AppText>
            <SecondaryButton
              label="Open"
              fullWidth={false}
              onPress={() => router.push(MODULE_ROUTES[id] as never)}
            />
          </View>
        ))}
      </View>
      <View style={styles.rowButtons}>
        <SecondaryButton
          label="Training dashboard"
          fullWidth={false}
          onPress={() => router.push('/training/dashboard')}
        />
        <SecondaryButton
          label="Repetition queue"
          fullWidth={false}
          onPress={() => router.push('/training/repetition')}
        />
      </View>

      {settingsOpen ? (
        <Card style={styles.settings}>
          <SectionHeader
            title="Optional Gemini coach"
            subtitle="Your own key, your own quota"
          />
          <AppText variant="caption">
            The app never ships with a key and never stores one in the source or in the database. A
            key you paste here is kept in the device keychain and sent only to Google's Generative
            Language API. Google's free tier has daily and per-minute limits that change over time —
            check the official page before relying on it. There is no promise of unlimited free use,
            and the app works with the on-device engine when Gemini fails or is not configured.
          </AppText>
          <TextField
            label="Google AI Studio API key"
            placeholder="Paste a key to enable the cloud coach"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            value={keyDraft}
            onChangeText={setKeyDraft}
            hint="Stored with expo-secure-store (Keychain on iOS). Never written to SQLite."
          />
          <View style={styles.rowButtons}>
            <PrimaryButton label="Save key" onPress={saveKey} disabled={!keyDraft.trim()} />
            {geminiReady ? (
              <SecondaryButton label="Remove key" fullWidth={false} onPress={removeKey} />
            ) : null}
          </View>
          <GhostButton
            label="Free tier and rate limits (opens browser)"
            onPress={() => Linking.openURL(GEMINI_DOCS_URL)}
          />
        </Card>
      ) : null}

      <SectionHeader
        title="Ask the coach"
        subtitle="Answers never claim more certainty than the scenario supports"
        action={messages.length > 0 ? <GhostButton label="Clear" onPress={clearChat} /> : undefined}
      />

      {messages.length === 0 ? (
        <Card tone="alt" style={styles.emptyChat}>
          <AppText variant="body" color={colors.textSecondary}>
            Start with one of these, or describe the decision you are unsure about. The coach uses
            your own training history, not invented data.
          </AppText>
          <View style={styles.chips}>
            {STARTERS.map((question) => (
              <Chip key={question} label={question} onPress={() => send(question)} />
            ))}
          </View>
        </Card>
      ) : (
        <View style={styles.chat}>
          {messages.map((message) => {
            const isUser = message.role === 'player';
            const meta = (() => {
              try {
                return JSON.parse(message.context || '{}') as { source?: string };
              } catch {
                return {} as { source?: string };
              }
            })();
            return (
              <View
                key={message.id}
                style={[styles.bubble, isUser ? styles.userBubble : styles.coachBubble]}>
                <View style={styles.bubbleTop}>
                  <AppText variant="micro" color={isUser ? colors.textMuted : colors.purpleBright}>
                    {isUser ? 'You' : meta.source === 'gemini' ? 'Coach · Gemini' : 'Coach · on-device'}
                  </AppText>
                </View>
                <AppText variant="body" color={colors.text}>
                  {message.text}
                </AppText>
              </View>
            );
          })}
        </View>
      )}

      {thinking ? (
        <View style={styles.thinking}>
          <ActivityIndicator color={colors.purpleBright} />
          <AppText variant="caption">Coach is checking the decision…</AppText>
        </View>
      ) : null}

      {notice ? (
        <AppText variant="caption" color={colors.gold}>
          {notice}
        </AppText>
      ) : null}

      <Card style={styles.composer}>
        <TextField
          placeholder="Describe your decision or ask a question"
          value={draft}
          onChangeText={setDraft}
          multiline
          hint="You can write in English or Russian. The coach answers from the same engine."
        />
        <PrimaryButton
          label={thinking ? 'Working…' : 'Send'}
          onPress={() => send(draft)}
          disabled={thinking || !draft.trim()}
        />
      </Card>

      {dashboard && dashboard.totalAttempts > 0 && dashboard.weakest ? (
        <Card tone="alt">
          <AppText variant="label">What the coach is tracking</AppText>
          <AppText variant="caption">
            Weakest category: {SKILL_CATEGORY_META[dashboard.weakest.category].label} (avg{' '}
            {dashboard.weakest.avgScore.toFixed(1)} over {dashboard.weakest.attempts} answers). Open
            mistakes: {dashboard.mistakes.open}. These numbers come only from your recorded answers.
          </AppText>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: spacing.sm,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rec: {
    gap: spacing.sm,
  },
  recTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dueCard: {
    gap: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  trainerTile: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 150,
    gap: spacing.sm,
    padding: spacing.base,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'flex-start',
  },
  trainerIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.purpleSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  settings: {
    gap: spacing.md,
  },
  emptyChat: {
    gap: spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  chat: {
    gap: spacing.sm,
  },
  bubble: {
    gap: 4,
    padding: spacing.base,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    maxWidth: '94%',
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: colors.surfaceHigh,
    borderColor: colors.border,
  },
  coachBubble: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderColor: colors.purpleLine,
  },
  bubbleTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  thinking: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  composer: {
    gap: spacing.sm,
  },
});
