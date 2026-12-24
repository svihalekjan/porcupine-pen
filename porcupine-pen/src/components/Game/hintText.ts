import type { Explanation, GroupRef } from '@/core/explain';

/** "row 3", "column 5", or "the highlighted pen" (pens have no names; the highlight shows which). */
function groupName(group: GroupRef): string {
  if (group.kind === 'pen') return 'the highlighted garden';
  return `${group.kind} ${group.index + 1}`;
}

/** "rows 2 and 4", "columns 1, 3 and 5". */
function listOf(groups: readonly GroupRef[]): string {
  const kind = groups[0].kind;
  if (kind === 'pen') return groups.length === 1 ? 'one garden' : `${groups.length} gardens`;
  const numbers = groups.map((g) => g.index + 1);
  const joined = numbers.length === 1 ? `${numbers[0]}` : `${numbers.slice(0, -1).join(', ')} and ${numbers.at(-1)}`;
  return `${kind}${groups.length === 1 ? '' : 's'} ${joined}`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Friendly name of the technique behind a hint, so players learn to recognise it.
 * Null for hints that aren't a deduction (fixing a mistake, a revealed porcupine).
 */
export function techniqueName(explanation: Explanation): string | null {
  switch (explanation.kind) {
    case 'forced':
      return explanation.targets.length === 1 ? 'Last spot' : 'Last spots';
    case 'wouldBlock':
      return 'No room';
    case 'pigeonhole':
      return explanation.inner.length > 2 ? 'Big hedge' : 'Hedge';
    case 'chain':
      return 'Follow-through';
    case 'wrongPorcupine':
    case 'wrongMark':
    case 'reveal':
    case 'none':
      return null;
  }
}

/**
 * One- or two-sentence explanation of a hint, written to teach the reasoning
 * rather than just give the answer. `quota` is 1 (Classic) or 2 (Twins).
 */
export function hintMessage(explanation: Explanation, quota: number): string {
  const porcupines = quota === 1 ? 'its hedgehog' : 'its hedgehogs';
  switch (explanation.kind) {
    case 'wrongPorcupine':
      return 'This hedgehog is in the wrong spot, so the puzzle can’t work out around it.';
    case 'wrongMark':
      return 'This × is hiding a spot that needs a hedgehog.';
    case 'forced': {
      const n = explanation.targets.length;
      const where = capitalize(groupName(explanation.group));
      return n === 1
        ? `${where} has only one spot left where a hedgehog fits. Cells touching a hedgehog, or in a full row, column or garden, don’t count.`
        : `${where} has exactly ${n} spots left and needs a hedgehog in each.`;
    }
    case 'wouldBlock':
      return `A hedgehog on the outlined cell would leave ${groupName(explanation.blocked)} without enough room, so that cell must stay empty.`;
    case 'pigeonhole': {
      const { inner, outer } = explanation;
      const subject =
        inner[0].kind === 'pen'
          ? inner.length === 1
            ? 'The highlighted garden'
            : `These ${inner.length} highlighted gardens`
          : capitalize(listOf(inner));
      const verb = inner.length === 1 ? 'can only fit' : 'can only fit their hedgehogs';
      const object = inner.length === 1 ? porcupines : '';
      return `${subject} ${verb}${object ? ` ${object}` : ''} in ${listOf(outer)}. That uses up ${outer.length === 1 ? 'it' : 'them'}, so the outlined cells must stay empty.`;
    }
    case 'chain':
      return explanation.outcome === 'empty'
        ? 'Imagine a hedgehog on the outlined cell and follow what it forces: something runs out of room. So that cell must stay empty.'
        : 'Imagine the outlined cell stays empty and follow what that forces: something runs out of room. So it needs a hedgehog.';
    case 'reveal':
      return 'Here’s a hedgehog to get you going.';
    case 'none':
      return '';
  }
}

/** What a second tap on Hint will do. */
export function applyLabel(explanation: Explanation): string {
  switch (explanation.kind) {
    case 'wrongPorcupine':
      return 'Tap Hint again to pick it up.';
    case 'wrongMark':
      return 'Tap Hint again to remove the ×.';
    case 'forced':
    case 'reveal':
      return 'Tap Hint again to place it.';
    case 'chain':
      return explanation.outcome === 'porcupine' ? 'Tap Hint again to place it.' : 'Tap Hint again to cross it out.';
    case 'wouldBlock':
      return 'Tap Hint again to cross it out.';
    case 'pigeonhole':
      return explanation.targets.length === 1 ? 'Tap Hint again to cross it out.' : 'Tap Hint again to cross them out.';
    case 'none':
      return '';
  }
}
