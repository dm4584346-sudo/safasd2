export type FeatureId =
  | 'ai-coach'
  | 'situation-trainer'
  | 'item-builder'
  | 'draft-trainer'
  | 'replay-analyzer'
  | 'opendota'
  | 'recommendations';

export type FeatureStatus = 'available' | 'coming-soon';

export type FeatureDescriptor = {
  id: FeatureId;
  title: string;
  description: string;
  phase: 2 | 3;
  icon: string;
  accent: string;
  status: FeatureStatus;
};

/**
 * Roadmap surface shown on the AI Coach tab. Items are real extension points:
 * each one already has a TypeScript contract in `features/contracts.ts` and a
 * planned database migration slot, but no fake UI is wired to them.
 */
export const FEATURES: FeatureDescriptor[] = [
  {
    id: 'ai-coach',
    title: 'AI Coach',
    description:
      'Strict personal coach: scores decisions, explains errors, remembers weak spots. Runs on-device; optional Gemini key for cloud answers.',
    phase: 2,
    icon: 'sparkles',
    accent: '#8B5CF6',
    status: 'available',
  },
  {
    id: 'situation-trainer',
    title: 'Situation Trainer',
    description: 'Decision drills from real game states — lane, teamfight, map movement.',
    phase: 2,
    icon: 'git-branch',
    accent: '#3DDC97',
    status: 'available',
  },
  {
    id: 'item-builder',
    title: 'Item Builder',
    description: 'Itemisation plans that adapt to enemy lineup and game minute.',
    phase: 2,
    icon: 'cube',
    accent: '#F2C14E',
    status: 'available',
  },
  {
    id: 'draft-trainer',
    title: 'Draft Trainer',
    description: 'Pick/ban practice with counter-pick reasoning for P3 and P4.',
    phase: 2,
    icon: 'people',
    accent: '#EF4459',
    status: 'available',
  },
  {
    id: 'recommendations',
    title: 'Personal Recommendations',
    description: 'Daily focus built from your weakest training areas and recent results.',
    phase: 2,
    icon: 'compass',
    accent: '#A78BFA',
    status: 'available',
  },
  {
    id: 'replay-analyzer',
    title: 'Replay Analyzer',
    description: 'Timeline highlights and mistake patterns pulled from match replays.',
    phase: 3,
    icon: 'film',
    accent: '#4C8DFF',
    status: 'coming-soon',
  },
  {
    id: 'opendota',
    title: 'OpenDota Import',
    description: 'Automatic match history import instead of manual logging.',
    phase: 3,
    icon: 'cloud-download',
    accent: '#5DADE2',
    status: 'coming-soon',
  },
];

export function featuresByPhase(phase: 2 | 3): FeatureDescriptor[] {
  return FEATURES.filter((feature) => feature.phase === phase);
}
