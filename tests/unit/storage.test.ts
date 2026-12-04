// Feature: poltertype-core — U2: save rules, round-trip, load fallback (Properties 5, 6, 7)
import { describe, expect, it } from 'vitest';
import { FIXTURE_ID, INTENDED_MAP, STORAGE_KEY, mapsEqual, type AssociationMap } from '../../src/fixture';
import { parse, serialize, type Checkpoint, type SavedRecord } from '../../src/record';
import { getStorage, load, recoveryMessage, save, type StorageLike } from '../../src/store';
import { disconnectEmail, restore } from '../../src/state';
import { VALID_MAPS, name } from './maps';

const T0 = '2026-12-04T10:00:00.000Z';
const T1 = '2026-12-04T11:00:00.000Z';
const PRIOR: Checkpoint = { map: INTENDED_MAP, timestamp: T0 };

function stub(initial: Record<string, string> = {}, opts: { failGet?: boolean; failSet?: boolean } = {}) {
  const data = new Map(Object.entries(initial));
  const calls = { get: 0, set: 0 };
  const storage: StorageLike = {
    getItem(key) {
      calls.get++;
      if (opts.failGet) throw new DOMException('denied', 'SecurityError');
      return data.get(key) ?? null;
    },
    setItem(key, value) {
      calls.set++;
      if (opts.failSet) throw new DOMException('full', 'QuotaExceededError');
      data.set(key, value);
    },
  };
  return { storage, data, calls };
}

const record = (savedDraft: AssociationMap, checkpoint: Checkpoint | null, savedTimestamp = T1): SavedRecord => ({
  schemaVersion: 1,
  fixtureId: FIXTURE_ID,
  savedDraft,
  savedTimestamp,
  checkpoint,
});

const priors: [string, Checkpoint | null][] = [
  ['no prior checkpoint', null],
  ['a prior checkpoint', PRIOR],
];

describe('Property 5: save rules and commit-after-success', () => {
  for (const draft of VALID_MAPS) {
    for (const [priorName, prior] of priors) {
      it(`saves ${name(draft)} with ${priorName}`, () => {
        const { storage, data, calls } = stub();
        const outcome = save(storage, draft, prior, () => T1);
        expect(outcome.kind).toBe('ok');
        if (outcome.kind !== 'ok') return;
        expect(calls.set).toBe(1);
        const stored = data.get(STORAGE_KEY)!;
        expect(stored).toBe(serialize(outcome.record));
        const json = JSON.parse(stored);
        expect(Object.keys(json)).toEqual(['schemaVersion', 'fixtureId', 'savedDraft', 'savedTimestamp', 'checkpoint']);
        expect(json.schemaVersion).toBe(1);
        expect(json.fixtureId).toBe('crossed-labels-v1');
        expect(json.savedDraft).toEqual(draft);
        expect(json.savedTimestamp).toBe(T1);
        if (mapsEqual(draft, INTENDED_MAP)) {
          expect(outcome.record.checkpoint).toEqual({ map: INTENDED_MAP, timestamp: T1 });
        } else {
          expect(outcome.record.checkpoint).toBe(prior);
        }
      });

      it(`returns writeError and writes nothing when setItem throws for ${name(draft)} with ${priorName}`, () => {
        const { storage, data, calls } = stub({}, { failSet: true });
        expect(save(storage, draft, prior, () => T1)).toEqual({ kind: 'writeError' });
        expect(calls.set).toBe(1);
        expect(data.size).toBe(0);
      });
    }
  }

  it('returns writeError when storage itself is unavailable', () => {
    expect(save(null, INTENDED_MAP, null, () => T1)).toEqual({ kind: 'writeError' });
  });

  it('rejects an invalid draft or a non-intended checkpoint before writing', () => {
    const { storage, calls } = stub();
    expect(save(storage, { fullNameLabel: 'email', emailLabel: 'email' }, null, () => T1).kind).toBe('rejected');
    expect(save(storage, INTENDED_MAP, { map: { fullNameLabel: 'email', emailLabel: 'full-name' }, timestamp: T0 }, () => T1).kind).toBe('rejected');
    expect(calls.set).toBe(0);
  });

  it('never stores anything beyond associations, version, fixture and timestamps', () => {
    const { storage, data } = stub();
    save(storage, INTENDED_MAP, null, () => T1);
    expect(data.get(STORAGE_KEY)).toBe(
      '{"schemaVersion":1,"fixtureId":"crossed-labels-v1","savedDraft":{"fullNameLabel":"full-name","emailLabel":"email"},' +
        '"savedTimestamp":"2026-12-04T11:00:00.000Z","checkpoint":{"map":{"fullNameLabel":"full-name","emailLabel":"email"},' +
        '"timestamp":"2026-12-04T11:00:00.000Z"}}',
    );
  });
});

describe('Property 6: saved record round-trip', () => {
  for (const draft of VALID_MAPS) {
    for (const [cpName, cp] of priors) {
      it(`round-trips ${name(draft)} with ${cpName}`, () => {
        const text = serialize(record(draft, cp));
        const parsed = parse(text);
        expect(parsed.ok).toBe(true);
        if (parsed.ok) expect(serialize(parsed.record)).toBe(text);
      });
    }
  }
});

describe('Property 7: load mapping and fallback', () => {
  for (const draft of VALID_MAPS) {
    for (const [cpName, cp] of priors) {
      it(`loads ${name(draft)} with ${cpName} without writing`, () => {
        const { storage, calls } = stub({ [STORAGE_KEY]: serialize(record(draft, cp)) });
        const result = load(storage);
        expect(result).toEqual({ kind: 'ok', record: record(draft, cp) });
        expect(calls.set).toBe(0);
      });
    }
  }

  it('returns empty for no record', () => {
    expect(load(stub().storage)).toEqual({ kind: 'empty' });
  });

  const good = JSON.parse(serialize(record(INTENDED_MAP, PRIOR)));
  const variant = (patch: Record<string, unknown>) => JSON.stringify({ ...good, ...patch });
  const failures: [string, string, string][] = [
    ['malformed JSON', '{"schemaVersion":1,', 'malformed'],
    ['JSON that is not an object', '[1,2]', 'malformed'],
    ['schema version 0', variant({ schemaVersion: 0 }), 'wrong-version'],
    ['schema version 2', variant({ schemaVersion: 2 }), 'wrong-version'],
    ['schema version "1"', variant({ schemaVersion: '1' }), 'wrong-version'],
    ['wrong fixture id', variant({ fixtureId: 'other-lesson' }), 'wrong-fixture'],
    ['draft failing the validator', variant({ savedDraft: { fullNameLabel: 'email', emailLabel: 'email' } }), 'invalid'],
    ['unsupported target', variant({ savedDraft: { fullNameLabel: 'phone', emailLabel: 'email' } }), 'invalid'],
    ['bad saved timestamp', variant({ savedTimestamp: 'yesterday' }), 'invalid'],
    ['extra field (e.g. typed values)', variant({ typedName: 'Ada' }), 'invalid'],
    ['checkpoint with extra field', variant({ checkpoint: { ...good.checkpoint, note: 'x' } }), 'invalid'],
    ['checkpoint with bad timestamp', variant({ checkpoint: { ...good.checkpoint, timestamp: 12 } }), 'invalid'],
    ...VALID_MAPS.filter((m) => !mapsEqual(m, INTENDED_MAP)).map(
      (m) => [`checkpoint equal to non-intended ${name(m)}`, variant({ checkpoint: { map: m, timestamp: T0 } }), 'invalid'] as [string, string, string],
    ),
  ];

  it('covers all six non-intended maps as checkpoints', () => {
    expect(failures.filter(([n]) => n.startsWith('checkpoint equal to non-intended'))).toHaveLength(6);
  });

  it.each(failures)('falls back for %s without writing', (_n, text, category) => {
    const { storage, data, calls } = stub({ [STORAGE_KEY]: text });
    expect(load(storage)).toEqual({ kind: 'fallback', category });
    expect(calls.set).toBe(0);
    expect(data.get(STORAGE_KEY)).toBe(text);
    expect(recoveryMessage(category as never)).toContain('showing the original lesson');
  });

  it('keeps a valid checkpoint when the clock moves backward before saving a disconnected draft', () => {
    const { storage, calls } = stub();

    const correctSave = save(storage, INTENDED_MAP, null, () => T1);
    expect(correctSave.kind).toBe('ok');
    if (correctSave.kind !== 'ok') return;
    expect(correctSave.record.checkpoint).toEqual({ map: INTENDED_MAP, timestamp: T1 });

    const disconnected = disconnectEmail(INTENDED_MAP);
    const backwardClockSave = save(storage, disconnected, correctSave.record.checkpoint, () => T0);
    expect(backwardClockSave.kind).toBe('ok');
    if (backwardClockSave.kind !== 'ok') return;
    expect(backwardClockSave.record.savedTimestamp).toBe(T0);
    expect(backwardClockSave.record.checkpoint?.timestamp).toBe(T1);
    expect(calls.set).toBe(2);

    const reloaded = load(storage);
    expect(reloaded.kind).toBe('ok');
    if (reloaded.kind !== 'ok' || !reloaded.record.checkpoint) return;
    expect(reloaded.record.savedDraft).toEqual({ fullNameLabel: 'full-name', emailLabel: null });
    expect(restore(reloaded.record.checkpoint)).toEqual(INTENDED_MAP);
  });

  it('falls back with readError when getItem throws', () => {
    const { storage, calls } = stub({}, { failGet: true });
    expect(load(storage)).toEqual({ kind: 'fallback', category: 'readError' });
    expect(calls.set).toBe(0);
    expect(recoveryMessage('readError')).toBe('Saved data could not be read; showing the original lesson.');
  });

  it('treats a throwing localStorage getter as unavailable storage', () => {
    const win = Object.defineProperty({}, 'localStorage', {
      get() {
        throw new DOMException('denied', 'SecurityError');
      },
    }) as { localStorage: Storage };
    expect(getStorage(win)).toBeNull();
    expect(load(getStorage(win))).toEqual({ kind: 'fallback', category: 'readError' });
  });
});
