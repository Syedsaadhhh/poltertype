import { INTENDED_MAP, type AssociationMap } from './fixture';
import type { Checkpoint } from './record';
import { validate } from './validator';

// Pure, non-mutating Draft transitions. Every result is a fresh frozen map.

/** Reconnect labels: both associations change together to the intended pair. */
export function reconnect(): AssociationMap {
  return Object.freeze({ ...INTENDED_MAP });
}

/** Disconnect Email label: only Email changes; Full name keeps its target. */
export function disconnectEmail(draft: AssociationMap): AssociationMap {
  return Object.freeze({ fullNameLabel: draft.fullNameLabel, emailLabel: null });
}

/** Restore saved repair: the working Draft becomes the checkpoint map. Nothing is saved. */
export function restore(checkpoint: Checkpoint): AssociationMap {
  return Object.freeze({ ...checkpoint.map });
}

export type ApplyResult = { draft: AssociationMap; error: string | null };

/** Accept a candidate only if it passes the Validator; otherwise keep the previous Draft. */
export function applyCandidate(previous: AssociationMap, candidate: unknown): ApplyResult {
  const checked = validate(candidate);
  return checked.ok ? { draft: checked.value, error: null } : { draft: previous, error: checked.message };
}
