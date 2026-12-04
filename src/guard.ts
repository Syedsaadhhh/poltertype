import { LABEL_KEYS, type AssociationMap, type InputId, type LabelKey, type Target } from './fixture';

// Structural types so unit tests can pass plain objects; the app passes real elements.
export type LabelLike = { readonly control: object | null };
export type PreviewRefs = {
  /** The two rendered Preview <label> elements. */
  labels: Readonly<Record<LabelKey, LabelLike>>;
  /** The #full-name / #email elements the view created; never re-queried by id. */
  inputs: Readonly<Record<InputId, object>>;
};

export type GuardResult = { agree: true } | { agree: false; mismatched: LabelKey[] };

export const MISMATCH_MESSAGE =
  'Displayed connections do not match the validated draft; save and download are blocked.';

/** What a label actually leads to, by identity with the rendered fixture inputs. */
export type Rendered = Target | 'unexpected';

export function readRendered(label: LabelLike, inputs: PreviewRefs['inputs']): Rendered {
  const control = label.control; // read live
  if (control === null) return null;
  if (control === inputs['full-name']) return 'full-name';
  if (control === inputs.email) return 'email';
  return 'unexpected';
}

/**
 * Reads each label's live `control` at call time and compares it by object
 * identity with the rendered input the Draft expects (or null for no target).
 */
export function checkConsistency(refs: PreviewRefs, draft: AssociationMap): GuardResult {
  const mismatched = LABEL_KEYS.filter((key) => {
    const target = draft[key];
    const expected = target === null ? null : refs.inputs[target];
    return refs.labels[key].control !== expected;
  });
  return mismatched.length === 0 ? { agree: true } : { agree: false, mismatched };
}
