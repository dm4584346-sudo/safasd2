import type { Position } from '@/domain/types';
import type { SkillCategory, TrainingAttempt, TrainingDashboard } from '@/domain/training';
import type { TrainingRecommendation } from './analysis';
import { recommendNext, strengthsOf, weaknessSignals } from './analysis';
import { SKILL_CATEGORY_META } from '@/domain/training';

export type CoachContext = {
  dashboard: TrainingDashboard;
  dueMistakes: number;
  lastAttempt: TrainingAttempt | null;
  positions: Position[];
  recommendation: TrainingRecommendation;
};

export type CoachReply = {
  text: string;
  source: 'on-device' | 'gemini';
  suggestedQuestions: string[];
};

const INTENT_KEYWORDS: { intent: string; patterns: string[] }[] = [
  { intent: 'items', patterns: ['item', 'buy', 'purchase', 'предмет', 'закуп', 'купить'] },
  { intent: 'draft', patterns: ['draft', 'pick', 'counter', 'драфт', 'пик', 'контрпик'] },
  { intent: 'laning', patterns: ['lane', 'creep', 'лейн', 'крип', 'лайн'] },
  { intent: 'teamfight', patterns: ['fight', 'teamfight', 'файт', 'драк', 'тимфайт'] },
  { intent: 'vision', patterns: ['vision', 'ward', 'вижен', 'вард', 'вижн'] },
  { intent: 'movement', patterns: ['rotate', 'gank', 'ротац', 'ганг', 'карт'] },
  { intent: 'plan', patterns: ['plan', 'schedule', 'next', 'план', 'расписан', 'дальше'] },
  { intent: 'review', patterns: ['why', 'wrong', 'mistake', 'почему', 'ошиб', 'неправ'] },
];

export function detectIntent(question: string): string {
  const text = question.toLowerCase();
  for (const entry of INTENT_KEYWORDS) {
    if (entry.patterns.some((pattern) => text.includes(pattern))) return entry.intent;
  }
  return 'general';
}

function dataLine(dashboard: TrainingDashboard): string {
  if (dashboard.totalAttempts === 0) {
    return 'You have no recorded drill answers yet. I will not invent a profile for you.';
  }
  return `You have ${dashboard.totalAttempts} answers, average ${dashboard.avgScore.toFixed(1)}/10, ${
    Math.round(dashboard.accuracy * 100)
  }% at 7 or higher.`;
}

function lastAttemptSection(attempt: TrainingAttempt | null): string {
  if (!attempt) return 'There is no previous answer for me to review.';
  const category = SKILL_CATEGORY_META[attempt.category]?.label ?? attempt.category;
  return `Your last answer (${category}, ${attempt.heroName || attempt.module}) scored ${
    attempt.score
  }/10. The line you chose was: "${attempt.optionLabel}".`;
}

function focusQuestion(category: string): string {
  const questions: Record<string, string> = {
    itemization: 'What does the item actually answer: their damage, their control, or your team\u2019s timing?',
    draft: 'Which enemy hero must never get a clean fight, and who on your side punishes them?',
    laning: 'Where is the wave going to be in 30 seconds, and who controls it?',
    teamfight: 'What is the first spell that must not land, and who is responsible for it?',
    vision: 'What decision would change if you had vision there, and who can place it safely?',
    map_movement: 'What does the enemy lose if they respond to you — and what do you lose if they do not?',
    timing: 'Which power spike expires if you do not act in this window?',
    economy: 'What gold is actually available to you without contest, and what is it for?',
    positioning: 'Which enemy cooldown can reach you from where you stand?',
    decision_making: 'What is the guaranteed gain, and what is the coin flip you are choosing instead?',
    general: 'Name the one piece of information that would change your decision.',
  };
  return questions[category] ?? questions.general;
}

function categoryFromIntent(intent: string): string | null {
  switch (intent) {
    case 'items':
      return 'itemization';
    case 'draft':
      return 'draft';
    case 'laning':
      return 'laning';
    case 'teamfight':
      return 'teamfight';
    case 'vision':
      return 'vision';
    case 'movement':
      return 'map_movement';
    default:
      return null;
  }
}

/**
 * Local coach: rule-based, runs offline, does not pretend to know the current
 * patch. It reasons only from the learner's own recorded answers and the
 * scenario bank.
 */
export function localCoachReply(question: string, ctx: CoachContext): CoachReply {
  const intent = detectIntent(question);
  const weaknesses = weaknessSignals(ctx.dashboard);
  const strengths = strengthsOf(ctx.dashboard);
  const category = categoryFromIntent(intent) ?? ctx.dashboard.weakest?.category ?? null;
  const categoryLabel = category ? SKILL_CATEGORY_META[category as SkillCategory]?.label ?? category : 'your game';
  const sections: string[] = [];

  if (intent === 'review' && ctx.lastAttempt) {
    sections.push(lastAttemptSection(ctx.lastAttempt));
    sections.push(
      'I am not going to call it a bad answer just because it lost. Read the parts of the situation you did not use: enemy cooldowns, where your team was, and which objective was actually available.',
    );
    sections.push(`Concrete question: ${focusQuestion(category ?? 'general')}`);
  } else if (intent === 'plan') {
    sections.push(dataLine(ctx.dashboard));
    sections.push(
      `Next action: ${ctx.recommendation.title}. ${ctx.recommendation.reason}`,
    );
    if (ctx.dueMistakes > 0) {
      sections.push(
        `${ctx.dueMistakes} mistake${ctx.dueMistakes === 1 ? ' is' : 's are'} due for repetition. Do those first; new material will not fix an old error you never corrected.`,
      );
    }
  } else if (intent === 'items') {
    sections.push(
      'I cannot quote live item stats or prices: they change every patch and this build does not bundle them. Any recommendation here is about what the purchase answers, not about numbers.',
    );
    sections.push(
      'Use the Item Builder: it scores items against the enemy threats and your role, and it tells you when the purchase is wrong. Type your reasoning there and I will grade it.',
    );
    sections.push(`Concrete question: ${focusQuestion('itemization')}`);
  } else if (intent === 'draft') {
    sections.push(
      'A draft is not a list of counters. It is a plan for which fights you take. If you cannot say what your team does at minute 20, the pick is not the problem.',
    );
    sections.push('Open the Draft Trainer and pick against a generated enemy lineup; the analysis shows what your hero answers and what it leaves exposed.');
    sections.push(`Concrete question: ${focusQuestion('draft')}`);
  } else {
    sections.push(dataLine(ctx.dashboard));
    if (weaknesses.length > 0) {
      sections.push(
        `The data says your weakest area is ${weaknesses[0].category ? SKILL_CATEGORY_META[weaknesses[0].category].label.toLowerCase() : categoryLabel} — ${weaknesses[0].reason}`,
      );
    } else if (ctx.dashboard.totalAttempts >= 3) {
      sections.push('I do not see a category below 7/10 with enough evidence yet. That means the next step is harder scenarios, not easier ones.');
    }
    if (strengths.length > 0) {
      sections.push(
        `Your strongest area with evidence is ${(SKILL_CATEGORY_META[strengths[0].category]?.label ?? strengths[0].category).toLowerCase()} (${strengths[0].avgScore.toFixed(1)}/10). Do not spend the whole session there.`,
      );
    }
    if (ctx.lastAttempt) sections.push(lastAttemptSection(ctx.lastAttempt));
    sections.push(`Concrete question: ${focusQuestion(category ?? 'general')}`);
  }

  sections.push(
    'I will keep pushing the same weak spot until your answers change. Say "plan" for the next action, or answer a drill and I will review the reasoning.',
  );

  return {
    text: sections.join('\n\n'),
    source: 'on-device',
    suggestedQuestions: [
      'What should I train next?',
      'Why was my last answer wrong?',
      'How should I think about item timing?',
      'What does my weakest category say about my play?',
    ],
  };
}

/** Serialises only the learner's own aggregate data; never secrets. */
export function buildGeminiSystemPrompt(): string {
  return [
    'You are a strict Dota 2 coach inside a training app.',
    'Rules:',
    '- Do not agree just to be agreeable. If a plan is bad, say why in plain terms.',
    '- Separate facts from opinions. You do not have live patch data; never invent item costs, win rates, hero stats or patch numbers.',
    '- When the user asks about items or drafts, reason from role, timings, enemy threats and win conditions, and say the numbers must be checked in-game.',
    '- Use only the learner data supplied. Do not invent progress.',
    '- Answer in under 220 words, end with one concrete question or next drill.',
  ].join('\n');
}

export function buildGeminiUserPrompt(question: string, ctx: CoachContext): string {
  const weak = weaknessSignals(ctx.dashboard)
    .map((item) => `${item.category}: ${item.avgScore}/10 over ${item.attempts}`)
    .join('; ');
  return [
    `Learner question: ${question}`,
    `Data: ${dataLine(ctx.dashboard)}`,
    `Weak categories: ${weak || 'not enough data'}`,
    `Overdue mistakes: ${ctx.dueMistakes}`,
    ctx.lastAttempt
      ? `Last answer: ${ctx.lastAttempt.category}, score ${ctx.lastAttempt.score}/10, option "${ctx.lastAttempt.optionLabel}", reasoning "${ctx.lastAttempt.argument.slice(0, 300)}"`
      : 'Last answer: none',
    `Recommended next action: ${ctx.recommendation.title} — ${ctx.recommendation.reason}`,
  ].join('\n');
}
