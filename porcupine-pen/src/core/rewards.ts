import { LESSONS, LESSONS_TO_GRADUATE } from './academy';
import { CHARACTER_IDS, CHARACTER_NAME, CYBER_CREW, STARTER, type CharacterId } from './characters';
import { dailyDateOf, levelInfo } from './levelRegistry';
import { computeStreak, onTimeIds } from './streak';

/** The themes that have to be earned. */
export const REWARD_THEME_IDS = ['blossom', 'autumn', 'winter', 'toxic', 'sunset'] as const;
export type RewardThemeId = (typeof REWARD_THEME_IDS)[number];
const THEME_LABEL: Readonly<Record<RewardThemeId, string>> = { blossom: 'Blossom', autumn: 'Autumn', winter: 'Winter', toxic: 'Toxic', sunset: 'Sunset' };

/** What plays when a puzzle is solved; the characters always hop. */
export const CELEBRATION_IDS = ['hop', 'leaves', 'confetti', 'fireflies', 'disco'] as const;
export type CelebrationId = (typeof CELEBRATION_IDS)[number];
export const CELEBRATION_LABEL: Readonly<Record<CelebrationId, string>> = {
  hop: 'Just the hop',
  leaves: 'Falling leaves',
  confetti: 'Confetti',
  fireflies: 'Fireflies',
  disco: 'Disco',
};

/** The parts of the saved progress that achievements are made from. */
export interface RewardInput {
  readonly completed: Readonly<
    Record<string, { readonly hintsUsed?: number; readonly noHints?: true; readonly late?: boolean }>
  >;
  readonly endless: Readonly<Record<string, { readonly solved: number }>>;
  readonly lessonsDone: readonly string[];
  /** Finished enough lessons to graduate, then started them over. */
  readonly graduated?: boolean;
}

/** What was achieved so far. These numbers never go down, so nothing earned is ever lost. */
interface Tally {
  readonly solved: number;
  readonly twins: number;
  readonly burrows: number;
  readonly hard: number;
  readonly noHints: number;
  readonly dailies: number;
  readonly endless: number;
  readonly lessons: number;
  readonly bestStreak: number;
  /** Unlocked members of the cyberpunk crew. */
  readonly crew: number;
}

/** An achievement and what it unlocks. Never raise a `total`: players would lose what they earned. */
export type Reward = {
  readonly title: string;
  readonly goal: string;
  readonly total: number;
  readonly of: keyof Tally;
  /** What it unlocks. */
  readonly name: string;
} & (
  | { readonly kind: 'character'; readonly id: Exclude<CharacterId, typeof STARTER> }
  | { readonly kind: 'theme'; readonly id: RewardThemeId }
  | { readonly kind: 'celebration'; readonly id: Exclude<CelebrationId, 'hop'> }
);

const joins = (
  id: Exclude<CharacterId, typeof STARTER>,
  title: string,
  goal: string,
  total: number,
  of: Exclude<keyof Tally, 'crew'>,
): Reward => ({ kind: 'character', id, name: CHARACTER_NAME[id], title, goal, total, of });

const theme = (id: RewardThemeId, title: string, goal: string, total: number, of: keyof Tally): Reward => ({
  kind: 'theme',
  id,
  name: `${THEME_LABEL[id]} theme`,
  title,
  goal,
  total,
  of,
});

const party = (
  id: Exclude<CelebrationId, 'hop'>,
  title: string,
  goal: string,
  total: number,
  of: keyof Tally,
): Reward => ({
  kind: 'celebration',
  id,
  name: CELEBRATION_LABEL[id],
  title,
  goal,
  total,
  of,
});

/** The first ones come fast, so the squad starts growing right away; the cyberpunk crew comes later. */
export const REWARDS: readonly Reward[] = [
  joins('riot', 'Warm-up', 'Solve your first puzzle', 1, 'solved'),
  joins('magpie', 'Getting around', 'Solve 5 puzzles', 5, 'solved'),
  joins('static', 'Good reception', 'Solve 15 puzzles', 15, 'solved'),
  joins('filter', 'Street smart', 'Finish seven Street School lessons', LESSONS_TO_GRADUATE, 'lessons'),
  joins('bones', 'Seven days straight', 'Reach a 7-day streak', 7, 'bestStreak'),
  joins('drone', 'Underground', 'Solve 25 Underpass puzzles', 25, 'burrows'),
  joins('patch', 'No help needed', 'Solve 50 levels or dailies without hints', 50, 'noHints'),
  theme('sunset', 'Golden hour', 'Solve 15 daily puzzles', 15, 'dailies'),
  theme('winter', 'Cold front', 'Solve 30 daily puzzles', 30, 'dailies'),
  joins('visor', 'One hundred', 'Solve 100 puzzles', 100, 'solved'),
  joins('unit9', 'Two of a kind', 'Solve 50 Plus One puzzles', 50, 'twins'),
  party('confetti', 'Party for one', 'Solve 150 puzzles', 150, 'solved'),
  party('leaves', 'Out all day', 'Solve 75 Endless puzzles', 75, 'endless'),
  party('disco', 'Dance alone', 'Solve 200 puzzles', 200, 'solved'),
  joins('oni', 'Hard-wired', 'Solve 100 hard puzzles', 100, 'hard'),
  party('fireflies', 'City lights', 'Solve 100 Plus One puzzles', 100, 'twins'),
  theme('autumn', 'Long walk home', 'Solve 250 puzzles', 250, 'solved'),
  joins('glitch', 'Night shift', 'Solve 300 puzzles', 300, 'solved'),
  theme('blossom', 'Soft side', 'Reach a 30-day streak', 30, 'bestStreak'),
  theme('toxic', 'Full crew', 'Unlock all six of the second crew', CYBER_CREW.length, 'crew'),
];

function tally({ completed, endless, lessonsDone, graduated }: RewardInput, today: Date): Omit<Tally, 'crew'> {
  let [solved, twins, burrows, hard, noHints, dailies, endlessSolved] = [0, 0, 0, 0, 0, 0, 0];
  const add = (count: number, mode: string, difficulty: string | undefined) => {
    solved += count;
    if (mode === 'twins') twins += count;
    if (mode === 'burrows') burrows += count;
    if (difficulty === 'hard') hard += count;
  };
  for (const [id, win] of Object.entries(completed)) {
    const info = levelInfo(id);
    if (!info) continue;
    add(1, info.mode, info.difficulty);
    if (win.noHints || win.hintsUsed === 0) noHints++;
    if (dailyDateOf(id)) dailies++;
  }
  for (const [key, record] of Object.entries(endless)) {
    const [mode, , difficulty] = key.split('-');
    endlessSolved += record.solved;
    add(record.solved, mode, difficulty);
  }
  return {
    solved,
    twins,
    burrows,
    hard,
    noHints,
    dailies,
    endless: endlessSolved,
    lessons: graduated ? LESSONS.length : LESSONS.filter((lesson) => lessonsDone.includes(lesson.id)).length,
    bestStreak: computeStreak(onTimeIds(completed), today).best,
  };
}

export interface Achievement {
  readonly reward: Reward;
  /** From 0 to `reward.total`. */
  readonly done: number;
  readonly earned: boolean;
}

export function achievements(progress: RewardInput, today: Date): Achievement[] {
  const solved = tally(progress, today);
  const crew = REWARDS.filter(
    ({ id, of, total }) => CYBER_CREW.some((member) => member === id) && of !== 'crew' && solved[of] >= total,
  ).length;
  const counts: Tally = { ...solved, crew };
  return REWARDS.map((reward) => {
    const done = Math.min(counts[reward.of], reward.total);
    return { reward, done, earned: done >= reward.total };
  });
}

/** Everything earned so far. */
export function earnedRewards(progress: RewardInput, today: Date): Reward[] {
  return achievements(progress, today)
    .filter(({ earned }) => earned)
    .map(({ reward }) => reward);
}

/** Everyone who can be in the squad, in squad order. */
export function unlockedCharacters(progress: RewardInput, today: Date): CharacterId[] {
  const earned = new Set<string>(earnedRewards(progress, today).map(({ id }) => id));
  return CHARACTER_IDS.filter((id) => id === STARTER || earned.has(id));
}

/** What `after` has earned that `before` had not: the news to announce. */
export function newRewards(before: RewardInput, after: RewardInput, today: Date): Reward[] {
  const had = new Set(earnedRewards(before, today));
  return earnedRewards(after, today).filter((reward) => !had.has(reward));
}
