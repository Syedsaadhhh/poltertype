// Feature: poltertype-core — U1: validator, transitions, comparison (Properties 1, 2, 4)
import { describe, expect, it } from 'vitest';
import { INTENDED_MAP, ORIGINAL_MAP, mapsEqual, type AssociationMap } from '../../src/fixture';
import { DUPLICATE_MESSAGE, validate } from '../../src/validator';
import { applyCandidate, disconnectEmail, reconnect, restore } from '../../src/state';
import { compare, statusText } from '../../src/comparison';
import { DUPLICATE_MAPS, VALID_MAPS, name } from './maps';

const CHECKPOINT = { map: INTENDED_MAP, timestamp: '2026-12-04T10:00:00.000Z' };
const ORIGINAL_SNAPSHOT = JSON.stringify(ORIGINAL_MAP);
const INTENDED_SNAPSHOT = JSON.stringify(INTENDED_MAP);

describe('fixture tables', () => {
  it('has exactly seven valid maps and two duplicate maps', () => {
    expect(VALID_MAPS).toHaveLength(7);
    expect(DUPLICATE_MAPS).toHaveLength(2);
  });
});

describe('Property 1: validator accepts exactly the seven valid maps', () => {
  it.each(VALID_MAPS.map((m) => [name(m), m] as const))('accepts %s', (_n, map) => {
    const result = validate(map);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toEqual(map);
  });

  it.each(DUPLICATE_MAPS.map((m) => [name(m), m] as const))('rejects duplicate %s with the duplicate message', (_n, map) => {
    expect(validate(map)).toEqual({ ok: false, message: DUPLICATE_MESSAGE });
  });

  const invalid: [string, unknown][] = [
    ['null', null],
    ['array', ['full-name', 'email']],
    ['string', 'full-name'],
    ['missing emailLabel', { fullNameLabel: 'full-name' }],
    ['extra key', { fullNameLabel: 'full-name', emailLabel: 'email', phoneLabel: null }],
    ['unsupported key', { nameLabel: 'full-name', emailLabel: 'email' }],
    ['unsupported target', { fullNameLabel: 'phone', emailLabel: 'email' }],
    ['target with selector syntax', { fullNameLabel: '#full-name', emailLabel: 'email' }],
    ['empty string target', { fullNameLabel: '', emailLabel: 'email' }],
    ['numeric target', { fullNameLabel: 1, emailLabel: 'email' }],
    ['undefined target', { fullNameLabel: undefined, emailLabel: 'email' }],
  ];
  it.each(invalid)('rejects %s as outside this fixture contract', (_n, candidate) => {
    const result = validate(candidate);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain("outside this lesson fixture's contract");
  });

  it.each(VALID_MAPS.map((m) => [name(m), m] as const))('keeps previous draft %s when a candidate is rejected', (_n, prev) => {
    for (const [, candidate] of [...invalid, ...DUPLICATE_MAPS.map((m) => ['dup', m] as const)]) {
      const result = applyCandidate(prev, candidate);
      expect(result.draft).toBe(prev);
      expect(result.error).not.toBeNull();
    }
  });
});

describe('Property 2: transitions from every valid map', () => {
  it.each(VALID_MAPS.map((m) => [name(m), m] as const))('from %s', (_n, start) => {
    const frozenStart = Object.freeze({ ...start }) as AssociationMap;
    const repaired = reconnect();
    expect(repaired).toEqual(INTENDED_MAP);
    expect(repaired).not.toBe(INTENDED_MAP);

    const disconnected = disconnectEmail(frozenStart);
    expect(disconnected.emailLabel).toBeNull();
    expect(disconnected.fullNameLabel).toBe(frozenStart.fullNameLabel);
    expect(frozenStart).toEqual(start);

    expect(restore(CHECKPOINT)).toEqual(INTENDED_MAP);
    expect(JSON.stringify(ORIGINAL_MAP)).toBe(ORIGINAL_SNAPSHOT);
    expect(JSON.stringify(INTENDED_MAP)).toBe(INTENDED_SNAPSHOT);
  });

  it('keeps Full name correct after disconnecting a repaired draft', () => {
    expect(disconnectEmail(reconnect())).toEqual({ fullNameLabel: 'full-name', emailLabel: null });
  });

  it('cannot mutate the authored maps', () => {
    expect(Object.isFrozen(ORIGINAL_MAP)).toBe(true);
    expect(Object.isFrozen(INTENDED_MAP)).toBe(true);
  });
});

describe('Property 4: comparison wording against the checkpoint', () => {
  it.each(VALID_MAPS.map((m) => [name(m), m] as const))('without checkpoint, %s never says regression', (_n, current) => {
    const rows = compare(current, null);
    expect(rows.map((r) => r.label)).toEqual(['fullNameLabel', 'emailLabel']);
    for (const row of rows) {
      expect(row.originalTarget).toBe(ORIGINAL_MAP[row.label]);
      expect(row.currentTarget).toBe(current[row.label]);
      expect(row.matchesIntended).toBe(current[row.label] === INTENDED_MAP[row.label]);
      const text = statusText(row);
      expect(text.toLowerCase()).not.toContain('regress');
      if (row.matchesIntended) expect(text).toBe('Correct, not saved yet');
      else if (row.currentTarget === null) expect(text).toBe('No target');
      else expect(text).toBe('Crossed in the original lesson');
    }
  });

  it('describes the untouched original as crossed, never regressed', () => {
    expect(compare(ORIGINAL_MAP, null).map(statusText)).toEqual([
      'Crossed in the original lesson',
      'Crossed in the original lesson',
    ]);
  });

  it('describes the repaired draft before any checkpoint as correct, not saved yet', () => {
    expect(compare(INTENDED_MAP, null).map((r) => r.status.kind)).toEqual(['correctUnsaved', 'correctUnsaved']);
  });

  it.each(VALID_MAPS.map((m) => [name(m), m] as const))('with checkpoint, %s flags exactly the changed labels', (_n, current) => {
    for (const row of compare(current, CHECKPOINT)) {
      const text = statusText(row);
      if (current[row.label] === INTENDED_MAP[row.label]) {
        expect(row.status.kind).toBe('stillCorrect');
        expect(text.toLowerCase()).toContain('still correct');
      } else {
        expect(row.status).toEqual({
          kind: 'regression',
          checkpointTarget: INTENDED_MAP[row.label],
          timestamp: CHECKPOINT.timestamp,
        });
        expect(text).toMatch(/^Regression: the (Full name|Email address) label/);
        expect(text).toContain(CHECKPOINT.timestamp);
      }
    }
  });

  it('flags only Email after disconnecting a saved repair', () => {
    const rows = compare(disconnectEmail(INTENDED_MAP), CHECKPOINT);
    expect(rows.map((r) => r.status.kind)).toEqual(['stillCorrect', 'regression']);
    expect(statusText(rows[1]!)).toBe(
      'Regression: the Email address label led to Email address input (#email) in the checkpoint saved ' +
        '2026-12-04T10:00:00.000Z; it now leads to no target',
    );
  });

  it('mapsEqual compares both targets', () => {
    expect(mapsEqual(ORIGINAL_MAP, INTENDED_MAP)).toBe(false);
    expect(mapsEqual({ ...INTENDED_MAP }, INTENDED_MAP)).toBe(true);
  });
});
