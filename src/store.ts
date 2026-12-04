import { FIXTURE_ID, INTENDED_MAP, SCHEMA_VERSION, STORAGE_KEY, mapsEqual, type AssociationMap } from './fixture';
import { parse, serialize, type Checkpoint, type ParseCategory, type SavedRecord } from './record';
import { validate } from './validator';

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export type LoadResult =
  | { kind: 'ok'; record: SavedRecord }
  | { kind: 'empty' }
  | { kind: 'fallback'; category: ParseCategory | 'readError' };

export type SaveOutcome = { kind: 'ok'; record: SavedRecord } | { kind: 'writeError' } | { kind: 'rejected' };

/**
 * Returns window.localStorage, or null when even reading the property throws
 * (some browsers throw a SecurityError from the getter when storage is denied).
 */
export function getStorage(win: { readonly localStorage: Storage }): StorageLike | null {
  try {
    return win.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Never writes. Bad records are reported and left untouched until the next explicit save. */
export function load(storage: StorageLike | null): LoadResult {
  if (!storage) return { kind: 'fallback', category: 'readError' };
  let text: string | null;
  try {
    text = storage.getItem(STORAGE_KEY);
  } catch {
    return { kind: 'fallback', category: 'readError' };
  }
  if (text === null) return { kind: 'empty' };
  const parsed = parse(text);
  return parsed.ok ? { kind: 'ok', record: parsed.record } : { kind: 'fallback', category: parsed.category };
}

/**
 * Builds the next record and writes it. Returns the record only after setItem
 * returned without throwing; callers commit in-memory saved state from it.
 * A correct Draft becomes the new checkpoint; any other Draft keeps the prior one.
 */
export function save(
  storage: StorageLike | null,
  draft: AssociationMap,
  existingCheckpoint: Checkpoint | null,
  now: () => string,
): SaveOutcome {
  const checked = validate(draft);
  if (!checked.ok) return { kind: 'rejected' };
  if (existingCheckpoint && !mapsEqual(existingCheckpoint.map, INTENDED_MAP)) return { kind: 'rejected' };
  if (!storage) return { kind: 'writeError' };

  const timestamp = now();
  const checkpoint: Checkpoint | null = mapsEqual(checked.value, INTENDED_MAP)
    ? Object.freeze({ map: checked.value, timestamp })
    : existingCheckpoint;
  const record: SavedRecord = Object.freeze({
    schemaVersion: SCHEMA_VERSION,
    fixtureId: FIXTURE_ID,
    savedDraft: checked.value,
    savedTimestamp: timestamp,
    checkpoint,
  });
  try {
    storage.setItem(STORAGE_KEY, serialize(record));
  } catch {
    return { kind: 'writeError' };
  }
  return { kind: 'ok', record };
}

export const READ_ERROR_MESSAGE = 'Saved data could not be read; showing the original lesson.';

export function recoveryMessage(category: ParseCategory | 'readError'): string {
  const kept = ' The stored record was left unchanged; it is replaced only if you choose Save draft.';
  switch (category) {
    case 'readError':
      return READ_ERROR_MESSAGE;
    case 'malformed':
      return 'Saved data is malformed (not a readable record); showing the original lesson.' + kept;
    case 'wrong-version':
      return 'Saved data uses an unsupported version; showing the original lesson.' + kept;
    case 'wrong-fixture':
      return 'Saved data belongs to a different lesson fixture; showing the original lesson.' + kept;
    case 'invalid':
      return "Saved data contains connections outside this lesson fixture's contract; showing the original lesson." + kept;
  }
}
