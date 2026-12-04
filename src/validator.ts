import { INPUT_IDS, LABEL_KEYS, type AssociationMap, type Target } from './fixture';

export type ValidationResult =
  | { ok: true; value: AssociationMap }
  | { ok: false; message: string };

export const DUPLICATE_MESSAGE =
  "Both labels point to the same input. Duplicate targets are outside this lesson fixture's contract.";

export function contractMessage(what: string): string {
  return `${what} is outside this lesson fixture's contract.`;
}

function isTarget(value: unknown): value is Target {
  return value === null || (typeof value === 'string' && (INPUT_IDS as readonly string[]).includes(value));
}

/**
 * Accepts only the seven association maps this fixture supports.
 * Rejections describe this fixture's contract, not HTML validity in general.
 */
export function validate(candidate: unknown): ValidationResult {
  if (typeof candidate !== 'object' || candidate === null || Array.isArray(candidate)) {
    return { ok: false, message: contractMessage('A value that is not an association map') };
  }
  const keys = Object.keys(candidate);
  for (const key of keys) {
    if (!(LABEL_KEYS as readonly string[]).includes(key)) {
      return { ok: false, message: contractMessage(`The label key "${key}"`) };
    }
  }
  for (const key of LABEL_KEYS) {
    if (!keys.includes(key)) {
      return { ok: false, message: contractMessage(`A map without "${key}"`) };
    }
  }
  const record = candidate as Record<string, unknown>;
  for (const key of LABEL_KEYS) {
    const value = record[key];
    if (!isTarget(value)) {
      return { ok: false, message: contractMessage(`The target ${JSON.stringify(value) ?? String(value)} for "${key}"`) };
    }
  }
  const fullNameLabel = record.fullNameLabel as Target;
  const emailLabel = record.emailLabel as Target;
  if (fullNameLabel !== null && fullNameLabel === emailLabel) {
    return { ok: false, message: DUPLICATE_MESSAGE };
  }
  return { ok: true, value: Object.freeze({ fullNameLabel, emailLabel }) };
}
