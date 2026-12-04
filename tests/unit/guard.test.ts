// Feature: poltertype-core — U4: consistency guard compares by element identity (Property 3)
import { describe, expect, it } from 'vitest';
import { LABEL_KEYS, type AssociationMap, type InputId, type LabelKey } from '../../src/fixture';
import { checkConsistency, readRendered, type PreviewRefs } from '../../src/guard';
import { VALID_MAPS, name } from './maps';

type FakeInput = { id: InputId };

function rendered(draft: AssociationMap) {
  const inputs: Record<InputId, FakeInput> = { 'full-name': { id: 'full-name' }, email: { id: 'email' } };
  const controls: Record<LabelKey, object | null> = {
    fullNameLabel: draft.fullNameLabel === null ? null : inputs[draft.fullNameLabel],
    emailLabel: draft.emailLabel === null ? null : inputs[draft.emailLabel],
  };
  // `control` is a getter so the guard must read it at call time.
  const labels = {
    fullNameLabel: { get control() { return controls.fullNameLabel; } },
    emailLabel: { get control() { return controls.emailLabel; } },
  };
  const refs: PreviewRefs = { labels, inputs };
  return { refs, inputs, controls };
}

const other = (id: InputId): InputId => (id === 'email' ? 'full-name' : 'email');

describe('Property 3: consistency guard compares by element identity', () => {
  it.each(VALID_MAPS.map((m) => [name(m), m] as const))('agrees for %s when controls are the rendered inputs', (_n, draft) => {
    const { refs } = rendered(draft);
    expect(checkConsistency(refs, draft)).toEqual({ agree: true });
    for (const key of LABEL_KEYS) expect(readRendered(refs.labels[key], refs.inputs)).toBe(draft[key]);
  });

  for (const draft of VALID_MAPS) {
    for (const key of LABEL_KEYS) {
      const target = draft[key];
      const cases: [string, (inputs: Record<InputId, FakeInput>) => object | null, boolean][] = [
        ['a same-id foreign element', () => ({ id: target ?? 'email' }), true],
        ['an element outside the Preview', () => ({ tagName: 'INPUT', outside: true }), true],
      ];
      if (target !== null) {
        cases.push(['null while the draft has an input', () => null, false]);
        cases.push(['the other Preview input', (inputs) => inputs[other(target)], false]);
      } else {
        cases.push(['a Preview input while the draft has no target', (inputs) => inputs.email, false]);
      }
      for (const [label, makeControl, isUnexpected] of cases) {
        it(`mismatch for ${name(draft)} when ${key} control is ${label}`, () => {
          const { refs, inputs, controls } = rendered(draft);
          expect(checkConsistency(refs, draft)).toEqual({ agree: true });
          controls[key] = makeControl(inputs); // tamper after the first check
          expect(checkConsistency(refs, draft)).toEqual({ agree: false, mismatched: [key] });
          if (isUnexpected) expect(readRendered(refs.labels[key], refs.inputs)).toBe('unexpected');
        });
      }
    }
  }

  it('names both labels when both disagree', () => {
    const draft = VALID_MAPS.find((m) => m.fullNameLabel === 'full-name' && m.emailLabel === 'email')!;
    const { refs, controls } = rendered(draft);
    controls.fullNameLabel = null;
    controls.emailLabel = { id: 'email' };
    expect(checkConsistency(refs, draft)).toEqual({ agree: false, mismatched: ['fullNameLabel', 'emailLabel'] });
  });
});
