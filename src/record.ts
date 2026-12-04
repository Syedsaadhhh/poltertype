import { FIXTURE_ID, INTENDED_MAP, SCHEMA_VERSION, mapsEqual, type AssociationMap } from './fixture';
import { validate } from './validator';

export interface Checkpoint {
  /** Always equal to the intended map; any other value makes the record invalid. */
  readonly map: AssociationMap;
  readonly timestamp: string;
}

export interface SavedRecord {
  readonly schemaVersion: typeof SCHEMA_VERSION;
  readonly fixtureId: typeof FIXTURE_ID;
  readonly savedDraft: AssociationMap;
  readonly savedTimestamp: string;
  readonly checkpoint: Checkpoint | null;
}

export type ParseCategory = 'malformed' | 'wrong-version' | 'wrong-fixture' | 'invalid';
export type ParseResult = { ok: true; record: SavedRecord } | { ok: false; category: ParseCategory };

const RECORD_KEYS = ['schemaVersion', 'fixtureId', 'savedDraft', 'savedTimestamp', 'checkpoint'];
const CHECKPOINT_KEYS = ['map', 'timestamp'];

/** Only canonical ISO 8601 UTC strings as produced by Date.prototype.toISOString. */
export function isIsoTimestamp(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const time = Date.parse(value);
  return !Number.isNaN(time) && new Date(time).toISOString() === value;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const actual = Object.keys(value);
  return actual.length === keys.length && keys.every((k) => actual.includes(k));
}

function mapJson(map: AssociationMap) {
  return { fullNameLabel: map.fullNameLabel, emailLabel: map.emailLabel };
}

/** Fixed key order so serialize → parse → serialize is string-identical. */
export function serialize(record: SavedRecord): string {
  return JSON.stringify({
    schemaVersion: record.schemaVersion,
    fixtureId: record.fixtureId,
    savedDraft: mapJson(record.savedDraft),
    savedTimestamp: record.savedTimestamp,
    checkpoint: record.checkpoint
      ? { map: mapJson(record.checkpoint.map), timestamp: record.checkpoint.timestamp }
      : null,
  });
}

export function parse(text: string): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, category: 'malformed' };
  }
  if (!isPlainObject(data)) return { ok: false, category: 'malformed' };
  if (data.schemaVersion !== SCHEMA_VERSION) return { ok: false, category: 'wrong-version' };
  if (data.fixtureId !== FIXTURE_ID) return { ok: false, category: 'wrong-fixture' };
  // Extra keys are rejected so nothing beyond associations and timestamps is ever accepted.
  if (!hasExactKeys(data, RECORD_KEYS)) return { ok: false, category: 'invalid' };

  const draft = validate(data.savedDraft);
  if (!draft.ok || !isIsoTimestamp(data.savedTimestamp)) return { ok: false, category: 'invalid' };

  let checkpoint: Checkpoint | null = null;
  if (data.checkpoint !== null) {
    const cp = data.checkpoint;
    if (!isPlainObject(cp) || !hasExactKeys(cp, CHECKPOINT_KEYS)) return { ok: false, category: 'invalid' };
    const cpMap = validate(cp.map);
    if (!cpMap.ok || !mapsEqual(cpMap.value, INTENDED_MAP)) return { ok: false, category: 'invalid' };
    if (!isIsoTimestamp(cp.timestamp)) return { ok: false, category: 'invalid' };
    // Wall clocks can move backward between explicit saves. The checkpoint and
    // draft timestamps are independently valid ISO timestamps; their ordering
    // does not determine whether the record is valid.
    checkpoint = Object.freeze({ map: cpMap.value, timestamp: cp.timestamp });
  }

  return {
    ok: true,
    record: Object.freeze({
      schemaVersion: SCHEMA_VERSION,
      fixtureId: FIXTURE_ID,
      savedDraft: draft.value,
      savedTimestamp: data.savedTimestamp,
      checkpoint,
    }),
  };
}
