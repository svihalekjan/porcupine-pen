import { firstUnsolvedNumber, nextChallenge, type Challenge } from './challenge';
import { burrowLevelId, dailyDateOf, endlessKey, formatDayLabel, levelInfo, resolveLevel, type LevelInfo } from './levelRegistry';
import { DIFFICULTY_LABEL, MODES, packLevelId, type Mode } from './packs';
import { BURROW_LEVELS } from './pool/burrows';
import { createPuzzle } from './puzzle';
import type { Board, Difficulty } from './types';
import { isSolved } from './validator';

/** How many places to remember; older ones are only used when newer ones have nothing left to play. */
const MAX_RECENT = 5;

/** The parts of the saved progress that decide where to continue. */
export interface ResumeInput {
  /** Ids of the last played levels, newest first, at most one per level list. */
  readonly recent: readonly string[];
  readonly games: Readonly<Record<string, { readonly board: Board; readonly elapsedMs: number }>>;
  readonly completed: Readonly<Record<string, unknown>>;
  readonly endless: Readonly<Record<string, { readonly currentId: string | null }>>;
}

/** What "Continue" on the home screen opens. */
export type Resume = { readonly label: string } & (
  | { readonly kind: 'unfinished'; readonly id: string; readonly elapsedMs: number }
  | { readonly kind: 'next'; readonly id: string }
  | { readonly kind: 'endless'; readonly mode: Mode; readonly size: number; readonly difficulty: Difficulty }
);

/** Levels with the same key belong together: a list, an endless slot, Burrows, or the dailies. */
function listKey({ kind, mode, size, difficulty, endlessDifficulty }: LevelInfo): string {
  if (kind === 'daily' || kind === 'burrows') return kind;
  return `${kind}-${endlessKey(mode, size, difficulty ?? endlessDifficulty ?? 'medium')}`;
}

/** `recent` with `id` in front, in place of an earlier level of the same list. */
export function addRecent(recent: readonly string[], id: string): readonly string[] {
  const info = levelInfo(id);
  if (!info || recent[0] === id) return recent;
  const key = listKey(info);
  const others = recent.filter((other) => {
    const otherInfo = levelInfo(other);
    return otherInfo && listKey(otherInfo) !== key;
  });
  return [id, ...others].slice(0, MAX_RECENT);
}

function labelOf(id: string, info: LevelInfo): string {
  const board = `${MODES[info.mode].label} ${info.size}×${info.size}`;
  switch (info.kind) {
    case 'pack':
      return `${board} · ${DIFFICULTY_LABEL[info.difficulty ?? 'medium']} · #${info.number}`;
    case 'endless':
      return `Endless · ${board} · ${DIFFICULTY_LABEL[info.endlessDifficulty ?? 'medium']}`;
    case 'burrows':
      return `Burrows · #${info.number}`;
    case 'daily':
      return `Daily ${MODES[info.mode].label} · ${formatDayLabel(dailyDateOf(id) ?? '')}`;
  }
}

/** Level `id` if its board was started but isn't solved. */
function unfinished(id: string, info: LevelInfo, games: ResumeInput['games']): Resume | null {
  const game = games[id];
  if (!game || game.board.every((cell) => cell === 'empty')) return null;
  // Solved endless boards aren't kept, and rebuilding one just to check would be slow.
  if (info.kind !== 'endless') {
    const level = resolveLevel(id);
    if (!level || level.regions.length !== game.board.length || isSolved(createPuzzle(level), game.board)) return null;
  }
  return { kind: 'unfinished', id, elapsedMs: game.elapsedMs, label: labelOf(id, info) };
}

/** The level to play after `info`: the next open one of its list, then of harder lists. */
function nextLevelId({ kind, mode, size, difficulty }: LevelInfo, completed: ResumeInput['completed']): string | null {
  if (kind === 'burrows') {
    return BURROW_LEVELS.map((_, i) => burrowLevelId(i + 1)).find((id) => !completed[id]) ?? null;
  }
  if (kind !== 'pack' || !difficulty) return null;
  let list: Challenge | null = { mode, size, difficulty };
  // Lists of a retired size aren't offered any more: go straight to the next one.
  if (!MODES[mode].packSizes.includes(size)) list = nextChallenge(list);
  for (; list; list = nextChallenge(list)) {
    const n = firstUnsolvedNumber(list, completed);
    if (n !== null) return packLevelId(list.mode, list.size, list.difficulty, n);
  }
  return null;
}

/**
 * Where the player left off: the last puzzle if it's unfinished, else the next
 * one of the same kind. Solved dailies lead nowhere, so what was played before
 * them is used. Null when there is nothing to continue.
 */
export function findResume({ recent, games, completed, endless }: ResumeInput): Resume | null {
  for (const id of recent) {
    const info = levelInfo(id);
    if (!info) continue;
    if (info.kind === 'endless') {
      const { mode, size } = info;
      const difficulty = info.endlessDifficulty ?? 'medium';
      if (!MODES[mode].endlessSizes.includes(size)) continue;
      // The slot's current puzzle; an older one may have been replaced.
      const current = endless[endlessKey(mode, size, difficulty)]?.currentId;
      const started = current && unfinished(current, info, games);
      return started || { kind: 'endless', mode, size, difficulty, label: labelOf(id, info) };
    }
    const started = unfinished(id, info, games);
    if (started) return started;
    const next = nextLevelId(info, completed);
    const nextInfo = next && levelInfo(next);
    if (next && nextInfo) {
      return unfinished(next, nextInfo, games) ?? { kind: 'next', id: next, label: labelOf(next, nextInfo) };
    }
  }
  return null;
}
