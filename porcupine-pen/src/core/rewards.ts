import { computeStreak, onTimeIds } from './streak';

/** What the porcupine wears. */
export type OutfitId = 'none' | 'scarf' | 'crown';
export const OUTFIT_IDS: readonly OutfitId[] = ['none', 'scarf', 'crown'];
export const OUTFIT_LABEL: Readonly<Record<OutfitId, string>> = {
  none: 'Nothing',
  scarf: 'Cosy scarf',
  crown: 'Golden crown',
};

/** Something earned with a daily streak. */
export type Reward =
  | { readonly days: number; readonly kind: 'outfit'; readonly id: OutfitId; readonly name: string }
  | { readonly days: number; readonly kind: 'theme'; readonly id: 'blossom'; readonly name: string };

export const REWARDS: readonly Reward[] = [
  { days: 7, kind: 'outfit', id: 'scarf', name: OUTFIT_LABEL.scarf },
  { days: 30, kind: 'theme', id: 'blossom', name: 'Blossom theme' },
  { days: 100, kind: 'outfit', id: 'crown', name: OUTFIT_LABEL.crown },
];

interface StreakLength {
  readonly current: number;
  readonly best: number;
}

/** The streak still needed for an outfit or theme, or null if it can be used. */
export function rewardLock(id: string, { current, best }: StreakLength): { days: number; left: number } | null {
  const reward = REWARDS.find((r) => r.id === id);
  // The best streak decides, so a reward is kept when the streak breaks.
  if (!reward || best >= reward.days) return null;
  return { days: reward.days, left: reward.days - current };
}

/** The reward earned by solving `levelId`: the best streak reached it only with this level. */
export function rewardEarnedBy(
  levelId: string,
  completed: Readonly<Record<string, { readonly late?: boolean }>>,
  today: Date,
): Reward | null {
  const ids = onTimeIds(completed);
  const after = computeStreak(ids, today).best;
  const before = computeStreak(ids.filter((id) => id !== levelId), today).best;
  return REWARDS.find((r) => before < r.days && after >= r.days) ?? null;
}
