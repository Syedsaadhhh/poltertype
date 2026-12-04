import {
  INTENDED_MAP,
  LABEL_KEYS,
  ORIGINAL_MAP,
  fieldFor,
  fieldForInput,
  type AssociationMap,
  type LabelKey,
  type Target,
} from './fixture';
import type { Checkpoint } from './record';

export type RowStatus =
  /** Incorrect, no checkpoint: the label still leads where the original lesson sent it. */
  | { kind: 'crossed' }
  /** Incorrect, no checkpoint: the label leads nowhere. */
  | { kind: 'noTarget' }
  /** Correct, but no checkpoint has been saved yet. Neither crossed nor regressed. */
  | { kind: 'correctUnsaved' }
  /** Differs from an explicitly saved correct checkpoint. */
  | { kind: 'regression'; checkpointTarget: Target; timestamp: string }
  /** Equals the saved checkpoint. */
  | { kind: 'stillCorrect' };

export type LabelRow = {
  label: LabelKey;
  originalTarget: Target;
  currentTarget: Target;
  matchesIntended: boolean;
  status: RowStatus;
};

/**
 * Original → current comparison. `current` must be the targets read from the
 * rendered DOM. "Regression" is only ever reported against a saved checkpoint.
 */
export function compare(current: AssociationMap, checkpoint: Checkpoint | null): LabelRow[] {
  return LABEL_KEYS.map((label) => {
    const currentTarget = current[label];
    const matchesIntended = currentTarget === INTENDED_MAP[label];
    let status: RowStatus;
    if (checkpoint) {
      const checkpointTarget = checkpoint.map[label];
      status =
        currentTarget === checkpointTarget
          ? { kind: 'stillCorrect' }
          : { kind: 'regression', checkpointTarget, timestamp: checkpoint.timestamp };
    } else if (matchesIntended) {
      status = { kind: 'correctUnsaved' };
    } else if (currentTarget === null) {
      status = { kind: 'noTarget' };
    } else {
      status = { kind: 'crossed' };
    }
    return { label, originalTarget: ORIGINAL_MAP[label], currentTarget, matchesIntended, status };
  });
}

export function describeTarget(target: Target): string {
  return target === null ? 'no target' : `${fieldForInput(target).labelText} input (#${target})`;
}

export function statusText(row: LabelRow): string {
  const labelText = fieldFor(row.label).labelText;
  switch (row.status.kind) {
    case 'crossed':
      return 'Crossed in the original lesson';
    case 'noTarget':
      return 'No target';
    case 'correctUnsaved':
      return 'Correct, not saved yet';
    case 'stillCorrect':
      return 'Still correct (matches the saved checkpoint)';
    case 'regression':
      return (
        `Regression: the ${labelText} label led to ${describeTarget(row.status.checkpointTarget)} ` +
        `in the checkpoint saved ${row.status.timestamp}; it now leads to ${describeTarget(row.currentTarget)}`
      );
  }
}
