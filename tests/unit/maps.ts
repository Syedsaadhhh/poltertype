import type { AssociationMap, Target } from '../../src/fixture';

const TARGETS: readonly Target[] = ['full-name', 'email', null];

/** All nine combinations of the two label targets. */
export const ALL_COMBINATIONS: readonly AssociationMap[] = TARGETS.flatMap((fullNameLabel) =>
  TARGETS.map((emailLabel) => ({ fullNameLabel, emailLabel })),
);

const isDuplicate = (m: AssociationMap) => m.fullNameLabel !== null && m.fullNameLabel === m.emailLabel;

/** The seven Valid_Association_Maps: nine combinations minus the two duplicate-target maps. */
export const VALID_MAPS: readonly AssociationMap[] = ALL_COMBINATIONS.filter((m) => !isDuplicate(m));
export const DUPLICATE_MAPS: readonly AssociationMap[] = ALL_COMBINATIONS.filter(isDuplicate);

export const name = (m: AssociationMap): string => `${m.fullNameLabel ?? 'none'}/${m.emailLabel ?? 'none'}`;
