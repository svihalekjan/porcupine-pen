/**
 * The loners a player can have in the squad. The first is there from the start, the others join
 * through achievements (core/rewards.ts). Pure data: the drawings are in `UI/CharacterArt`.
 */
export const STREET_CREW = ['hood', 'riot', 'magpie', 'static', 'filter', 'bones'] as const;
export const CYBER_CREW = ['visor', 'patch', 'drone', 'unit9', 'oni', 'glitch'] as const;
/** In the order they stand in the squad. Append only: the order decides who gets which turf. */
export const CHARACTER_IDS = [...STREET_CREW, ...CYBER_CREW] as const;
export type CharacterId = (typeof CHARACTER_IDS)[number];

export const STARTER = 'hood' satisfies CharacterId;

export const CHARACTER_NAME: Readonly<Record<CharacterId, string>> = {
  hood: 'Hood',
  riot: 'Riot',
  magpie: 'Magpie',
  static: 'Static',
  filter: 'Filter',
  bones: 'Bones',
  visor: 'Visor',
  patch: 'Patch',
  drone: 'Drone',
  unit9: 'Unit 9',
  oni: 'Oni.exe',
  glitch: 'Glitch',
};

/** Who stands on the board: everyone unlocked, except the benched. Never empty. */
export function squadOf(unlocked: readonly CharacterId[], benched: readonly CharacterId[]): readonly CharacterId[] {
  const squad = unlocked.filter((id) => !benched.includes(id));
  return squad.length > 0 ? squad : [STARTER];
}

/** The loner of a turf. Both of a Plus One turf are the same. */
export function characterFor(squad: readonly CharacterId[], pen: number): CharacterId {
  return squad[pen % squad.length];
}

/** The benched list after moving `id` on or off the bench. The last one on the board can't be benched. */
export function toggleBench(
  unlocked: readonly CharacterId[],
  benched: readonly CharacterId[],
  id: CharacterId,
): readonly CharacterId[] {
  if (benched.includes(id)) return benched.filter((other) => other !== id);
  return unlocked.some((other) => other !== id && !benched.includes(other)) ? [...benched, id] : benched;
}
