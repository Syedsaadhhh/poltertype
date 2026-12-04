// Authored lesson constants for the single Poltertype fixture.
// The Preview and the exporter both render from FIELDS; only the label `for`
// values vary, and they come from the validated Draft.

export const INPUT_IDS = ['full-name', 'email'] as const;
export type InputId = (typeof INPUT_IDS)[number];

export const LABEL_KEYS = ['fullNameLabel', 'emailLabel'] as const;
export type LabelKey = (typeof LABEL_KEYS)[number];

/** null = the label has no target. */
export type Target = InputId | null;
export type AssociationMap = Readonly<Record<LabelKey, Target>>;

export const FIXTURE_ID = 'crossed-labels-v1';
export const STORAGE_KEY = 'poltertype:crossed-labels:v1';
export const SCHEMA_VERSION = 1;
export const DOWNLOAD_NAME = 'poltertype-signup-starter.html';

/** Immutable authored original: each label leads to the opposite field. */
export const ORIGINAL_MAP: AssociationMap = Object.freeze({
  fullNameLabel: 'email',
  emailLabel: 'full-name',
});

/** Authored lesson truth, kept separate from the original and the Draft. */
export const INTENDED_MAP: AssociationMap = Object.freeze({
  fullNameLabel: 'full-name',
  emailLabel: 'email',
});

export type FieldDef = Readonly<{
  labelKey: LabelKey;
  labelText: string;
  inputId: InputId;
  inputType: 'text' | 'email';
}>;

/** Display order is fixed: Full name first, Email address second. */
export const FIELDS: readonly FieldDef[] = Object.freeze([
  Object.freeze({ labelKey: 'fullNameLabel', labelText: 'Full name', inputId: 'full-name', inputType: 'text' }),
  Object.freeze({ labelKey: 'emailLabel', labelText: 'Email address', inputId: 'email', inputType: 'email' }),
] as const);

export const DEMO_NOTE = "Demo only; responses aren't collected.";
export const STARTER_TITLE = 'Community signup starter';
export const STARTER_HEADING = 'Community signup';

export function fieldFor(key: LabelKey): FieldDef {
  const field = FIELDS.find((f) => f.labelKey === key);
  if (!field) throw new Error(`Unknown label key ${key}`);
  return field;
}

export function fieldForInput(id: InputId): FieldDef {
  const field = FIELDS.find((f) => f.inputId === id);
  if (!field) throw new Error(`Unknown input id ${id}`);
  return field;
}

export function mapsEqual(a: AssociationMap, b: AssociationMap): boolean {
  return LABEL_KEYS.every((k) => a[k] === b[k]);
}
