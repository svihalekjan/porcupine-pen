import { LESSONS, LESSONS_TO_GRADUATE } from './academy';
import { dailyDateOf, dailyIdForDay, levelInfo } from './levelRegistry';
import { DAILY_MODES } from './packs';
import { computeStreak, onTimeIds } from './streak';

/** What the porcupine wears. */
export const OUTFIT_IDS = [
  'none',
  'flower',
  'gradcap',
  'beanie',
  'glasses',
  'bow',
  'hardhat',
  'strawhat',
  'wizard',
  'scarf',
  'crown',
  'headlamp',
  'sunglasses',
  'headphones',
  'pirate',
  'viking',
  'hero',
  'astronaut',
  'ninja',
  'detective',
  'knight',
  'wings',
] as const;
export type OutfitId = (typeof OUTFIT_IDS)[number];
export const OUTFIT_LABEL: Readonly<Record<OutfitId, string>> = {
  none: 'Nothing',
  flower: 'Daisy',
  gradcap: 'Graduation cap',
  beanie: 'Woolly hat',
  glasses: 'Round glasses',
  bow: 'Bow tie',
  hardhat: 'Hard hat',
  strawhat: 'Straw hat',
  wizard: 'Wizard hat',
  scarf: 'Cosy scarf',
  crown: 'Golden crown',
  headlamp: 'Head lamp',
  sunglasses: 'Sunglasses',
  headphones: 'Headphones',
  pirate: 'Pirate captain',
  viking: 'Viking helmet',
  hero: 'Superhero cape',
  astronaut: 'Space helmet',
  ninja: 'Ninja mask',
  detective: 'Detective kit',
  knight: 'Knight’s helmet',
  wings: 'Butterfly wings',
};

/** The colour of its quills. */
export const COAT_IDS = ['green', 'brown', 'snow', 'midnight', 'gold', 'clay', 'zebra', 'rainbow', 'flame', 'galaxy', 'candy', 'glow', 'cactus'] as const;
export type CoatId = (typeof COAT_IDS)[number];
export const COAT_LABEL: Readonly<Record<CoatId, string>> = {
  green: 'Garden green',
  brown: 'Chestnut brown',
  snow: 'Snow white',
  midnight: 'Midnight blue',
  gold: 'Pure gold',
  clay: 'Red clay',
  zebra: 'Zebra stripes',
  rainbow: 'Rainbow',
  flame: 'Flames',
  galaxy: 'Galaxy',
  candy: 'Mint and pink',
  glow: 'Glow in the dark',
  cactus: 'Cactus',
};

/** The themes that have to be earned. */
export const REWARD_THEME_IDS = ['blossom', 'autumn', 'winter'] as const;
export type RewardThemeId = (typeof REWARD_THEME_IDS)[number];
const THEME_LABEL: Readonly<Record<RewardThemeId, string>> = { blossom: 'Blossom', autumn: 'Autumn', winter: 'Winter' };

/** What plays when a puzzle is solved; the hedgehogs always hop. */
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
    Record<string, { readonly bestMs?: number; readonly hintsUsed?: number; readonly noHints?: true; readonly late?: boolean }>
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
  readonly big: number;
  readonly noHints: number;
  /** Levels and dailies with a best time under FAST_MS. */
  readonly fast: number;
  readonly dailies: number;
  /** Days with every daily puzzle solved, on time or later. */
  readonly fullDays: number;
  readonly endless: number;
  readonly lessons: number;
  readonly bestStreak: number;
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
  | { readonly kind: 'outfit'; readonly id: OutfitId }
  | { readonly kind: 'coat'; readonly id: CoatId }
  | { readonly kind: 'theme'; readonly id: RewardThemeId }
  | { readonly kind: 'celebration'; readonly id: Exclude<CelebrationId, 'hop'> }
);

const FAST_MS = 60_000;

const wear = (id: OutfitId, title: string, goal: string, total: number, of: keyof Tally): Reward => ({
  kind: 'outfit',
  id,
  name: OUTFIT_LABEL[id],
  title,
  goal,
  total,
  of,
});

const coat = (id: CoatId, title: string, goal: string, total: number, of: keyof Tally): Reward => ({
  kind: 'coat',
  id,
  name: `${COAT_LABEL[id]} coat`,
  title,
  goal,
  total,
  of,
});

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

export const REWARDS: readonly Reward[] = [
  wear('flower', 'Green fingers', 'Solve 25 puzzles', 25, 'solved'),
  wear('gradcap', 'Graduate', 'Finish seven Academy lessons', LESSONS_TO_GRADUATE, 'lessons'),
  wear('sunglasses', 'Too cool', 'Solve 25 levels or dailies in under a minute', 25, 'fast'),
  wear('scarf', 'One cosy week', 'Reach a 7-day streak', 7, 'bestStreak'),
  wear('wings', 'Spread your wings', 'Reach a 14-day streak', 14, 'bestStreak'),
  coat('brown', 'Daily walk', 'Solve 10 daily puzzles', 10, 'dailies'),
  wear('beanie', 'One hundred', 'Solve 100 puzzles', 100, 'solved'),
  wear('glasses', 'Sharp eyes', 'Solve 50 levels or dailies without hints', 50, 'noHints'),
  wear('bow', 'Double trouble', 'Solve 50 Twins puzzles', 50, 'twins'),
  wear('headlamp', 'Tunnel explorer', 'Solve 25 Burrows puzzles', 25, 'burrows'),
  wear('hardhat', 'Tough nut', 'Solve 50 hard puzzles', 50, 'hard'),
  coat('snow', 'Endless winter', 'Solve 25 Endless puzzles', 25, 'endless'),
  wear('strawhat', 'Head gardener', 'Solve 25 puzzles on 10×10', 25, 'big'),
  theme('winter', 'Frosty mornings', 'Solve 30 daily puzzles', 30, 'dailies'),
  party('confetti', 'Party time', 'Solve 150 puzzles', 150, 'solved'),
  party('disco', 'Dance floor', 'Solve 200 puzzles', 200, 'solved'),
  wear('headphones', 'In the zone', 'Solve 50 Endless puzzles', 50, 'endless'),
  wear('pirate', 'Treasure hunt', 'Solve 50 puzzles on 10×10', 50, 'big'),
  wear('hero', 'Double duty', 'Solve both daily puzzles on 14 days', 14, 'fullDays'),
  party('leaves', 'Leaf pile', 'Solve 75 Endless puzzles', 75, 'endless'),
  party('fireflies', 'Little lights', 'Solve 100 Twins puzzles', 100, 'twins'),
  coat('cactus', 'Prickly habit', 'Solve 60 daily puzzles', 60, 'dailies'),
  wear('ninja', 'Swift and silent', 'Solve 100 levels or dailies in under a minute', 100, 'fast'),
  coat('clay', 'Down to earth', 'Solve 100 Burrows puzzles', 100, 'burrows'),
  theme('autumn', 'Rich harvest', 'Solve 250 puzzles', 250, 'solved'),
  wear('knight', 'King of the castle', 'Solve 100 puzzles on 10×10', 100, 'big'),
  coat('candy', 'Sweet tooth', 'Solve 150 Endless puzzles', 150, 'endless'),
  wear('viking', 'Conqueror', 'Solve 100 hard puzzles', 100, 'hard'),
  coat('zebra', 'Seeing double', 'Solve 150 Twins puzzles', 150, 'twins'),
  theme('blossom', 'In full bloom', 'Reach a 30-day streak', 30, 'bestStreak'),
  coat('midnight', 'In the dark', 'Solve 100 levels or dailies without hints', 100, 'noHints'),
  wear('detective', 'Case closed', 'Solve 200 levels or dailies without hints', 200, 'noHints'),
  coat('glow', 'Light in the tunnel', 'Solve 200 Burrows puzzles', 200, 'burrows'),
  wear('wizard', 'Puzzle wizard', 'Solve 500 puzzles', 500, 'solved'),
  coat('gold', 'Solid gold', 'Solve 200 hard puzzles', 200, 'hard'),
  coat('rainbow', 'After the rain', 'Solve 100 daily puzzles', 100, 'dailies'),
  wear('astronaut', 'Out of this world', 'Solve 750 puzzles', 750, 'solved'),
  coat('flame', 'On fire', 'Reach a 60-day streak', 60, 'bestStreak'),
  wear('crown', 'Garden royalty', 'Reach a 100-day streak', 100, 'bestStreak'),
  coat('galaxy', 'Reach for the stars', 'Solve 1000 puzzles', 1000, 'solved'),
];

function tally({ completed, endless, lessonsDone, graduated }: RewardInput, today: Date): Tally {
  let [solved, twins, burrows, hard, big, noHints, fast, dailies, fullDays, endlessSolved] = [
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  ];
  const add = (count: number, mode: string, size: number, difficulty: string | undefined) => {
    solved += count;
    if (mode === 'twins') twins += count;
    if (mode === 'burrows') burrows += count;
    if (difficulty === 'hard') hard += count;
    if (size === 10) big += count;
  };
  for (const [id, win] of Object.entries(completed)) {
    const info = levelInfo(id);
    if (!info) continue;
    add(1, info.mode, info.size, info.difficulty);
    if (win.noHints || win.hintsUsed === 0) noHints++;
    if (win.bestMs !== undefined && win.bestMs < FAST_MS) fast++;
    const day = dailyDateOf(id);
    if (day) {
      dailies++;
      // Each day once, whichever of its puzzles comes first.
      if (info.mode === DAILY_MODES[0] && DAILY_MODES.every((mode) => completed[dailyIdForDay(mode, day)])) fullDays++;
    }
  }
  for (const [key, record] of Object.entries(endless)) {
    const [mode, size, difficulty] = key.split('-');
    endlessSolved += record.solved;
    add(record.solved, mode, Number(size), difficulty);
  }
  return {
    solved,
    twins,
    burrows,
    hard,
    big,
    noHints,
    fast,
    dailies,
    fullDays,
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
  const counts = tally(progress, today);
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

/** What `after` has earned that `before` had not: the news to announce. */
export function newRewards(before: RewardInput, after: RewardInput, today: Date): Reward[] {
  const had = new Set(earnedRewards(before, today));
  return earnedRewards(after, today).filter((reward) => !had.has(reward));
}
