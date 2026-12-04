# Design Document

## Overview

Poltertype Run 1 is a single-screen static browser app that teaches one lesson: two signup labels whose HTML `for`/`id` wiring is crossed, which the user reveals, repairs, saves locally, breaks, diagnoses, restores, and exports as a working standalone HTML starter.

The design splits cleanly into a **deterministic pure-TypeScript core** (fixture definitions, validator, comparison, consistency guard, record serialization, store, exporter) and a **thin DOM view** that renders a validated `Draft` and reads each label's real `label.control` back out of the rendered DOM. Everything the user sees or downloads — Preview markup, revealed text, Comparison, save/export availability, and the exported file — derives from one validated `Draft`. The Preview and the exporter both build from the same authored field definitions. Save and Download each re-read the live `label.control` immediately before acting (Pre_Action_Check) and compare it by element identity with the rendered Preview inputs. Typed input values are never read or stored.

### View technology decision: plain TypeScript DOM, not React

The requirements hinge on *real native* label behaviour: the view must render a real `label[for]`/`input[id]` relationship and then read the live `HTMLLabelElement.control` property back from the DOM to drive Reveal, Comparison, the Consistency Guard, and export gating (R1.7, R2.1, R5.6, R5.7). Plain TypeScript with direct `setAttribute('for', ...)` keeps the rendered attribute and the validated `Draft` trivially aligned and makes the Consistency Guard's "rendered vs validated" comparison meaningful. React would add a reconciliation layer and a dependency whose virtual DOM obscures exactly the native property the lesson is about, for no benefit on one static screen. A `thin React view` is permitted by the requirements but not required; plain TS is simpler, has fewer runtime deps (zero), and is chosen here. The core is framework-agnostic regardless, so this choice is reversible.

### Toolchain and Node compatibility

Node present: **v24.18.0** (satisfies every tool below). Exact versions are confirmed at install time; the ranges below are the compatibility floors.

| Tool | Target range | Node requirement | Fits v24.18.0 |
|------|-------------|------------------|---------------|
| Vite | ^7 | 20.19+ or 22.12+ ([Vite guide](https://vite.dev/guide/)) | yes |
| Vitest | ^4 | Vite ≥6.4, Node ≥22.12 ([Vitest guide](https://vitest.dev/guide/)) | yes |
| @playwright/test | ^1 (latest) | Node 22.x, 24.x, or 26.x ([Playwright system requirements](https://playwright.dev/docs/intro)) | yes |
| typescript | ^5 | — | yes |

PowerShell blocks `npm.ps1`, so every script and gate runs through **`npm.cmd`** / **`npx.cmd`**. Content was rephrased for compliance with licensing restrictions.

## Architecture

```mermaid
flowchart TD
  subgraph Core["Pure TS core (no DOM, no storage)"]
    FIX[fixture.ts\nIDs, FIELDS definitions,\nOriginal/Intended maps]
    VAL[validator.ts]
    CMP[comparison.ts]
    EXP[exporter.ts\nbuildStarterHtml draft]
    REC[record.ts\nserialize/parse]
    GUARD[guard.ts\nlabel.control identity\nvs rendered inputs]
  end
  subgraph Side["Side-effect adapters"]
    STORE[store.ts\nlocalStorage read/write]
    DL[exporter.ts\ntriggerDownload Blob]
  end
  subgraph View["Thin DOM view"]
    APP[app.ts\nstate machine + render\n+ PreviewRefs]
    MAIN[main.ts\nbootstrap]
  end
  FIX --> VAL --> APP
  FIX --> CMP --> APP
  FIX --> EXP
  FIX --> APP
  VAL --> REC
  REC --> STORE --> APP
  APP -- "live labels + rendered inputs + Draft" --> GUARD --> APP
  APP -- "Draft (after guard agrees)" --> EXP --> DL
  MAIN --> APP
```

**Data-flow invariant (single source of truth).** The view holds exactly one in-memory `Draft` that has passed the `Validator`. The Preview is rendered from `FIELDS` plus that `Draft`. Every derived artifact — revealed text, Comparison, save availability, export availability, Starter_File — is computed from that `Draft` and from the live `label.control` of the rendered labels (R5.1, R5.6). Availability is recomputed after every render, and Save and Download additionally run a fresh Pre_Action_Check against the live DOM immediately before the `localStorage` write or the Starter_File generation (R5.9, R5.10). The Starter_File is built from the `Draft` only after that check agrees. No module reaches into `localStorage` except `store.ts`, and only on explicit "Save draft" (R7.5).

## Components and Interfaces

All identifiers are fixed by the spec: input IDs `full-name`, `email`; fixture ID `crossed-labels-v1`; storage key `poltertype:crossed-labels:v1`; schema version `1`; download name `poltertype-signup-starter.html`.

### `fixture.ts` — authored constants

```ts
export const INPUT_IDS = ['full-name', 'email'] as const;
export type InputId = (typeof INPUT_IDS)[number];
export type LabelKey = 'fullNameLabel' | 'emailLabel';
export type Target = InputId | null;               // null = no target
export type AssociationMap = Record<LabelKey, Target>;

export const FIXTURE_ID = 'crossed-labels-v1';
export const STORAGE_KEY = 'poltertype:crossed-labels:v1';
export const SCHEMA_VERSION = 1;
export const DOWNLOAD_NAME = 'poltertype-signup-starter.html';

export const ORIGINAL_MAP: AssociationMap = { fullNameLabel: 'email', emailLabel: 'full-name' };
export const INTENDED_MAP: AssociationMap = { fullNameLabel: 'full-name', emailLabel: 'email' };

// Authored field definitions, in display order. The Preview and the exporter both render from this.
export type FieldDef = {
  labelKey: LabelKey;
  labelText: string;
  inputId: InputId;
  inputType: 'text' | 'email';
};
export const FIELDS: readonly FieldDef[] = Object.freeze([
  { labelKey: 'fullNameLabel', labelText: 'Full name',     inputId: 'full-name', inputType: 'text'  },
  { labelKey: 'emailLabel',    labelText: 'Email address', inputId: 'email',     inputType: 'email' },
]);
export const DEMO_NOTE = "Demo only; responses aren't collected.";
```

`ORIGINAL_MAP` is read-only for the whole session (R1.5); `INTENDED_MAP` is stored separately from both `ORIGINAL_MAP` and the `Draft` (glossary). `FIELDS` fixes label text, input IDs, input types, and element order for both the Preview (R1.1, R1.2) and the Starter_File (R11.5). A label's `for` value is the only part that varies, and it comes from the `Draft`.

### `validator.ts`

```ts
export type ValidationResult =
  | { ok: true; value: AssociationMap }
  | { ok: false; message: string };

export function validate(candidate: unknown): ValidationResult;
```

Accepts only an object with exactly keys `fullNameLabel` and `emailLabel`, each mapped to `full-name`, `email`, or `null` (R5.2). Rejects unsupported key/target with a "outside this lesson fixture's contract" message (R5.3) and rejects duplicate non-null targets with a duplicate-targets message (R5.4). The view keeps the previous valid `Draft` on rejection (R5.5).

### `comparison.ts`

```ts
export type LabelRow = {
  label: LabelKey;
  originalTarget: Target;
  currentTarget: Target;           // read from rendered label.control by the caller
  matchesIntended: boolean;
  status:
    | { kind: 'crossed' }          // incorrect vs intended, no checkpoint
    | { kind: 'noTarget' }         // null, no checkpoint
    | { kind: 'regression'; checkpointTarget: Target; timestamp: string }
    | { kind: 'stillCorrect' };    // equals checkpoint target
};
export function compare(
  current: AssociationMap,
  checkpoint: { map: AssociationMap; timestamp: string } | null,
): LabelRow[];
```

Without a checkpoint, incorrect associations are described as "crossed in the original lesson" or "no target" and the word "regression" never appears (R6.2). With a checkpoint, a label whose current target differs from the checkpoint target is a `regression` carrying the checkpoint target, current target, and checkpoint timestamp (R6.3); labels equal to the checkpoint target are `stillCorrect` (R6.4).

### `guard.ts` — Consistency Guard (reads live `label.control`, compares by identity)

```ts
// Structural types so Vitest can pass plain objects; app.ts passes the real elements.
export type LabelLike = { readonly control: object | null };   // HTMLLabelElement satisfies this
export type PreviewRefs = {
  labels: Record<LabelKey, LabelLike>;        // the two rendered Preview <label> elements
  inputs: Record<InputId, object>;            // the rendered Preview #full-name / #email HTMLInputElement objects
};
export type GuardResult =
  | { agree: true }
  | { agree: false; mismatched: LabelKey[] };

export function checkConsistency(refs: PreviewRefs, draft: AssociationMap): GuardResult;

export const MISMATCH_MESSAGE =
  'Displayed connections do not match the validated draft; save and download are blocked.';
```

For each label, `checkConsistency` reads `refs.labels[k].control` **at call time** (never a cached render result) and computes `expected = draft[k] === null ? null : refs.inputs[draft[k]]`. The label agrees only when `control === expected` (strict object identity). A `null` control is "no target" and agrees only when the Draft target is none (R5.12). Any other element is a mismatch for that label (R5.11), including a different element carrying the same `id`, an element outside the Preview, or the other Preview input. The result names every disagreeing label (R5.7). `PreviewRefs.inputs` holds the element objects the view created when it rendered the Preview, never the result of a fresh `getElementById`, so a same-id impostor cannot pass.

The guard is used in two places in `app.ts`:

- **After every render**, to compute Save and Download availability. On mismatch both buttons are disabled and `MISMATCH_MESSAGE` is shown (R5.8).
- **As the Pre_Action_Check**, as the first statement of the "Save draft" and "Download starter HTML" handlers, before `store.save`, `buildStarterHtml`, Blob creation, or `triggerDownload`. On mismatch the handler shows `MISMATCH_MESSAGE` and returns, so no `localStorage` write, Blob, object URL, or anchor click occurs (R5.9, R5.10).

### `store.ts` — persistence (side-effect: localStorage)

```ts
export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;  // window.localStorage in the app; a stub in Vitest

export type LoadResult =
  | { kind: 'ok'; record: SavedRecord }
  | { kind: 'empty' }
  | { kind: 'fallback'; category: 'malformed' | 'wrong-version' | 'wrong-fixture' | 'invalid' | 'readError' };
export function load(storage: StorageLike): LoadResult;

export type SaveOutcome =
  | { kind: 'ok'; record: SavedRecord }
  | { kind: 'writeError' };
export function save(
  storage: StorageLike,
  draft: AssociationMap,
  existingCheckpoint: Checkpoint | null,
  now: () => string,
): SaveOutcome;
```

`save` is called only after the Pre_Action_Check agrees. It builds the next `SavedRecord`, calls `storage.setItem` **inside a try/catch**, and returns `{ ok, record }` only when `setItem` returns without throwing (R7.8, R9.3). The view commits in-memory saved draft / checkpoint / timestamp / status / Restore-enablement *from the returned record*, after the successful write, never before. `load` categorises malformed JSON, wrong schema version, wrong fixture ID, invalid content, and read exceptions (R9.1, R9.2) and never writes. The `invalid` category covers a saved draft that fails the Validator **and** a stored checkpoint whose map is not deep-equal to `INTENDED_MAP` (or fails the Validator). Both get the same visible fallback: Draft = Original_Map, no Checkpoint, recovery message naming the category, stored record left untouched until the next explicit save (R9.1).

### `record.ts` — serialization

```ts
export function serialize(record: SavedRecord): string;  // JSON.stringify with fixed key order
export function parse(text: string): ParseResult;      // categorised result used by store.load

type ParseResult =
  | { ok: true; record: SavedRecord }
  | { ok: false; category: 'malformed' | 'wrong-version' | 'wrong-fixture' | 'invalid' };
```

`parse` checks, in order: JSON syntax (`malformed`), `schemaVersion === 1` (`wrong-version`), `fixtureId === 'crossed-labels-v1'` (`wrong-fixture`), then `validate(savedDraft)`, timestamp strings, and `checkpoint === null || deepEqual(checkpoint.map, INTENDED_MAP)` (`invalid`). Fixed key order guarantees the round-trip string-identity check (R7.7).

### `exporter.ts`

```ts
// Returns null (no Starter_File) unless the draft passes the Validator and deep-equals INTENDED_MAP.
export function buildStarterHtml(draft: AssociationMap): string | null;
export function triggerDownload(html: string, filename: string): void; // Blob + object URL + anchor click
```

`buildStarterHtml(draft)` first re-validates `draft` and returns `null` unless it deep-equals `INTENDED_MAP` (R10.4). It then iterates `FIELDS` in order, the same definitions the Preview renders from, and emits for each field `<label for="${draft[f.labelKey]}">${f.labelText}</label>` followed by `<input id="${f.inputId}" type="${f.inputType}">`. Label text, input IDs, input types, and order come from `FIELDS`; the `for` values come from the Draft; nothing else is dynamic (R11.2, R11.5). Because only the Intended_Map is accepted, every `for` value is one of the allowlisted IDs. The document includes `<!doctype html>`, `<html lang="en">`, `<meta charset="utf-8">`, a non-empty `<title>`, and the visible `DEMO_NOTE` (R11.1, R11.3). It omits `<form>`, `<script>`, inline handlers, `action`/`formaction`, submit buttons, external references, and input `value` (R11.4).

**Download data flow** (`app.ts` handler): (1) Pre_Action_Check via `checkConsistency(refs, state.draft)`; on mismatch show `MISMATCH_MESSAGE` and return. (2) `html = buildStarterHtml(state.draft)`; if `null` show "Reconnect both labels to enable download" and return. (3) `triggerDownload(html, DOWNLOAD_NAME)`, which creates exactly one Blob and one anchor click (R10.3). No Blob or object URL exists before step 3.

### `app.ts` — state machine + render

Creates the Preview elements once from `FIELDS` and keeps their object references in `PreviewRefs`. Holds the in-memory state and applies transitions. Each render sets only the two labels' `for` attributes from the Draft, then rebuilds revealed text, Comparison, and availability from the live `label.control` via the guard. The Save and Download handlers start with the Pre_Action_Check described under `guard.ts`. Native label activation moves focus with no scripted focus handler (R1.7).

## Data Models

### In-memory view state

```ts
interface ViewState {
  draft: AssociationMap;                                   // current validated Draft -> drives Preview
  savedDraft: AssociationMap | null;                       // last successfully persisted draft
  checkpoint: { map: AssociationMap; timestamp: string } | null; // last-known-good (equals Intended_Map)
  savedTimestamp: string | null;
  revealed: boolean;
  status: string;                                          // user-facing message
}
```

### Stored record schema (localStorage, key `poltertype:crossed-labels:v1`)

```ts
interface Checkpoint { map: AssociationMap; timestamp: string }  // map must equal Intended_Map; otherwise load rejects the record as 'invalid'

interface SavedRecord {
  schemaVersion: 1;                 // exact match required on load (R9.1)
  fixtureId: 'crossed-labels-v1';   // exact match required on load (R9.1)
  savedDraft: AssociationMap;       // last explicitly saved Draft
  savedTimestamp: string;           // ISO 8601
  checkpoint: Checkpoint | null;    // at most one (R7.1)
}
```

Example persisted value:

```json
{
  "schemaVersion": 1,
  "fixtureId": "crossed-labels-v1",
  "savedDraft": { "fullNameLabel": "full-name", "emailLabel": "email" },
  "savedTimestamp": "2025-01-15T10:30:00.000Z",
  "checkpoint": {
    "map": { "fullNameLabel": "full-name", "emailLabel": "email" },
    "timestamp": "2025-01-15T10:30:00.000Z"
  }
}
```

The record holds only association maps, schema version, fixture ID, and timestamps — never any value typed into a Preview input (R7.4).

### State transitions

```mermaid
stateDiagram-v2
  [*] --> Load
  Load --> ShowOriginal: no record / fallback
  Load --> ShowSaved: valid record (draft + checkpoint)
  ShowOriginal --> Working
  ShowSaved --> Working
  Working --> Working: Reveal (toggle, no Draft change)
  Working --> Intended: Reconnect labels
  Intended --> EmailDisconnected: Disconnect Email label
  Working --> SaveCheck: Save draft
  SaveCheck --> Blocked: Pre_Action_Check mismatch (no write)
  SaveCheck --> SaveTry: Pre_Action_Check agrees
  SaveTry --> Saved: setItem ok -> commit saved+checkpoint
  SaveTry --> SaveFailed: setItem throws -> keep in-memory state
  Working --> DownloadCheck: Download starter HTML
  DownloadCheck --> Blocked: Pre_Action_Check mismatch (no Blob)
  DownloadCheck --> NoFile: Draft != Intended_Map (buildStarterHtml returns null)
  DownloadCheck --> Downloaded: agrees + Draft == Intended_Map -> one download
  Working --> Restored: Restore saved repair (checkpoint exists)
```

Transition rules mapped to requirements:

| Transition | Effect | Requirements |
|-----------|--------|--------------|
| **Load (valid record)** | `draft = savedDraft`, load checkpoint, no write | R8.1 |
| **Load (no record)** | `draft = ORIGINAL_MAP`, no checkpoint | R8.2 |
| **Load (fallback)** | `draft = ORIGINAL_MAP`, no checkpoint, show failure-category message, record untouched (includes a checkpoint not equal to `INTENDED_MAP`) | R9.1, R9.2 |
| **Reconnect labels** | `draft = INTENDED_MAP` in one update | R3.1 |
| **Disconnect Email label** | `emailLabel = null`, `fullNameLabel` unchanged | R4.1 |
| **Save / Download blocked** | fresh Pre_Action_Check reports mismatch: show `MISMATCH_MESSAGE`; no `setItem`, no Blob, no download; state unchanged | R5.8, R5.9, R5.10 |
| **Download** | Pre_Action_Check agrees and `buildStarterHtml(draft)` returns a document: one download named `poltertype-signup-starter.html`; returns `null` (no file) for any Draft other than `INTENDED_MAP` | R10.3, R10.4 |
| **Save success** | Pre_Action_Check agrees, then after `setItem` returns: commit saved draft, checkpoint (set to Draft iff Correct_Draft else keep prior), timestamp, status "Draft saved", Restore enablement | R7.1–R7.3, R7.6, R7.8 |
| **Save failure** | show "Draft was not saved"; keep Draft, saved draft, checkpoint, timestamp; no "Draft saved" | R9.3, R9.5, R9.6 |
| **Restore saved repair** | `draft = checkpoint.map`, record unchanged, status "Restored from checkpoint; not saved yet" | R8.4, R9.7 |
| **Reload discards unsaved** | reload re-runs Load; unsaved edits gone | R8.3 |

### How the view reads `label.control`

After each render, for each label element the view reads the native `HTMLLabelElement.control` property (the element the label is actually wired to) and maps it back to a displayed target by identity with the rendered Preview inputs:

```ts
type Rendered = Target | 'unexpected';   // 'unexpected' = some element that is not a Preview input
function readRendered(labelEl: HTMLLabelElement, refs: PreviewRefs): Rendered {
  const ctrl = labelEl.control;           // native resolution of for -> id, read live
  if (ctrl === null) return null;          // shown as "no target"
  if (ctrl === refs.inputs['full-name']) return 'full-name';
  if (ctrl === refs.inputs['email']) return 'email';
  return 'unexpected';                     // same-id impostor or element outside the Preview
}
```

Revealed text and the Comparison current target consume this rendered value (R2.1, R2.2, R2.3, R5.6). Availability and the Pre_Action_Check use `checkConsistency`, which applies the same identity rule, so the displayed state cannot silently diverge from what the browser actually wired. An `'unexpected'` value always produces a guard mismatch.

## Correctness Properties

The input space here is finite and small: each label target is in {`full-name`, `email`, none}, giving nine maps, of which the Validator accepts seven (the two duplicate-target maps are invalid). Every check below is therefore an **exhaustive, table-driven Vitest test** over all seven Valid_Association_Maps (`VALID_MAPS`, enumerated in the test file) plus an explicit table of invalid cases. No randomized or property-based testing library is used. Native accessible-name and focus behavior, render structure, keyboard operability, revealed-text updates, presentation, and the build gates are covered by Playwright E1–E11, gates G1–G4, and manual M1 (see Testing Strategy).

### Property 1: Validator accepts exactly the seven valid maps

*For all* seven `VALID_MAPS`, `validate` returns `ok: true` with an equal value. *For all* rows of the invalid table (missing key, extra key, unsupported key, unsupported target string, non-string target, non-object candidate, and both duplicate-target maps), `validate` returns `ok: false` with the contract message, or with the duplicate-targets message for the two duplicate maps. Applying any rejected candidate leaves the previous Draft unchanged.

**Validates: Requirements 5.2, 5.3, 5.4, 5.5**

### Property 2: Transitions from every valid map

*For all* seven `VALID_MAPS` as the starting Draft: Reconnect yields a Draft deep-equal to `INTENDED_MAP` in one update; Disconnect Email yields `emailLabel: null` with `fullNameLabel` unchanged; Restore with a Checkpoint yields the Checkpoint map and makes no storage call. `ORIGINAL_MAP` and `INTENDED_MAP` are unchanged after every transition.

**Validates: Requirements 1.5, 3.1, 4.1, 8.4, 9.7**

### Property 3: Consistency guard compares by element identity

*For all* seven `VALID_MAPS`, `checkConsistency` reports agreement when each label's `control` is the identical rendered input object for its Draft target, or `null` for no target. For each map and each label it reports a mismatch naming exactly the tampered label(s) for these cases: `null` while the Draft target is an input; the other Preview input; a different object with the same `id`; an object outside the Preview; and a non-null control when the Draft target is none.

**Validates: Requirements 5.7, 5.11, 5.12**

### Property 4: Comparison wording against the Checkpoint

*For all* seven `VALID_MAPS` × {no Checkpoint, Checkpoint = `INTENDED_MAP`}, every Comparison row carries the Original_Map target, the current target, and `matchesIntended`. Without a Checkpoint no rendered row text contains "regression" (case-insensitive), and incorrect rows read "crossed in the original lesson" or "no target". With a Checkpoint, each label differing from the Checkpoint shows "Regression" with label name, Checkpoint target, current target, and timestamp, and each equal label shows "still correct".

**Validates: Requirements 6.1, 6.2, 6.3, 6.4**

### Property 5: Save rules and commit-after-success

*For all* seven `VALID_MAPS` × {no prior Checkpoint, prior Checkpoint} × {`setItem` succeeds, `setItem` throws}: on success exactly one `setItem` call writes key `poltertype:crossed-labels:v1` with schema `1`, fixture `crossed-labels-v1`, the Draft, and an ISO 8601 timestamp; the Checkpoint is set to the Draft with the same timestamp only for `INTENDED_MAP`, otherwise the prior Checkpoint is kept; the record has only maps, version, fixture ID, and timestamps. On throw, `save` returns `writeError` and the Draft, saved draft, Checkpoint, timestamp, and Restore enablement are unchanged.

**Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.8, 9.3, 9.5, 9.6**

### Property 6: Saved_Record round-trip

*For all* seven `VALID_MAPS` as the saved draft × {no Checkpoint, Checkpoint = `INTENDED_MAP`}, `serialize(parse(serialize(r)).record)` is string-identical to `serialize(r)`.

**Validates: Requirements 7.7**

### Property 7: Load mapping and fallback

*For all* seven `VALID_MAPS` as the stored draft × {no Checkpoint, Checkpoint = `INTENDED_MAP`}, `load` returns `ok` with that draft and Checkpoint and makes no `setItem` call. An empty store returns `empty`. Each row of the failure table returns `fallback` with its category and no `setItem` call: malformed JSON; schema version `0`, `2`, and `"1"`; wrong fixture ID; saved draft failing the Validator; a Checkpoint map equal to **each of the six non-intended `VALID_MAPS`** (`invalid`); and a throwing `getItem` (`readError`).

**Validates: Requirements 8.1, 8.2, 9.1, 9.2**

### Property 8: Export eligibility and Starter_File contract

*For all* seven `VALID_MAPS` × {no Checkpoint, Checkpoint}, Download is enabled exactly when the Draft is `INTENDED_MAP`. `buildStarterHtml` returns `null` for the six other maps. For `INTENDED_MAP` it returns a document containing `<!doctype html>`, `<html lang="en">`, `<meta charset="utf-8">`, a non-empty `<title>`, the demo note, and the labels and inputs in `FIELDS` order with `for` values taken from the Draft. The document contains no `<form>`, `<script>`, `on*=` attribute, `action`/`formaction`, submit button, `src`/`href` resource reference, or `value` attribute.

**Validates: Requirements 10.1, 10.2, 10.4, 11.1, 11.2, 11.3, 11.4, 11.5**

## Error Handling

| Failure | Detection | Response | Requirements |
|---------|-----------|----------|--------------|
| Malformed / wrong-version / wrong-fixture / invalid stored record (draft fails Validator, or checkpoint map ≠ Intended_Map) | `record.parse` + Validator + checkpoint equality check | Draft = Original_Map, no Checkpoint; message naming the failure category; stored record left untouched until next explicit save | R9.1 |
| `localStorage` read throws | try/catch around `getItem` | Draft = Original_Map; "Saved data could not be read; showing the original lesson." | R9.2 |
| `localStorage` write throws | try/catch around `setItem` | "Draft was not saved"; keep Draft, saved draft, Checkpoint, timestamp; withhold "Draft saved"; no in-memory commit | R9.3, R9.5, R9.6 |
| `localStorage` unavailable | load/save return fallback outcomes | Reveal, Reconnect, Disconnect, Comparison, and Download stay operable; Download stays enabled while Draft is correct | R9.4, R9.8 |
| Invalid candidate map | `validate` rejects | Keep previous valid Draft; show contract/duplicate message | R5.3, R5.4, R5.5 |
| Live `label.control` is not the identical expected Preview input (null vs input, other Preview input, same-id foreign element, element outside Preview), detected after a render | `checkConsistency(refs, draft)` after render | Disable Save and Download; show `MISMATCH_MESSAGE` | R5.7, R5.8, R5.11, R5.12 |
| Same mismatch present at the moment Save or Download is activated (including tampering after the last render) | Pre_Action_Check: fresh `checkConsistency` as the first statement of the handler | Show `MISMATCH_MESSAGE` and return before any `setItem`, `buildStarterHtml`, Blob, object URL, or anchor click | R5.9, R5.10 |
| Download requested for a Draft other than Intended_Map | `buildStarterHtml` returns `null` | No file; show "Reconnect both labels to enable download" | R10.2, R10.4 |

Two ordering rules carry the design. First, **check before act**: Save and Download always run a fresh Pre_Action_Check before any side effect. Second, **commit after success** (R7.8, R9.3): the store calls `setItem` first, and the view mutates in-memory saved/checkpoint state only from the record the store returns on success, so a thrown write never leaves memory ahead of storage.

## Testing Strategy

Two layers. **Exhaustive table-driven Vitest tests** (Node environment, no DOM library) cover the pure core: every Correctness Property above iterates all seven `VALID_MAPS` via `it.each` plus its explicit invalid table. The guard tests pass plain objects as labels and inputs, because the guard only checks `control` identity. The store tests inject a `StorageLike` stub whose `setItem`/`getItem` can throw and that records calls. No randomized or property-based testing library is used. Each test block carries the tag comment `Feature: poltertype-core, Property {n}: {title}`. **Semantic e2e** (Playwright Chromium) covers native accessible names, focus, render structure, keyboard operability, live revealed-text updates, guard tampering in a real DOM, the real download, and the offline reopened file.

### Spike first (sequenced before persistence and the rest of the workbench)

The first implementation step is a minimal native + download spike that proves the lesson's irreducible core before any storage or workbench UI exists. **Minimal file set:**

- `index.html` — mount point plus a native "Reconnect labels" `button` and a "Download starter HTML" `button`.
- `src/fixture.ts` — IDs, `FIELDS`, `DEMO_NOTE`, `ORIGINAL_MAP`, `INTENDED_MAP`.
- `src/exporter.ts` — final signatures `buildStarterHtml(draft): string | null` and `triggerDownload`.
- `src/main.ts` — render the Preview from `FIELDS` + the current Draft (starts at `ORIGINAL_MAP`), Reconnect sets Draft to `INTENDED_MAP`, Download calls `buildStarterHtml(draft)` and downloads only a non-null result.
- `tests/e2e/spike.spec.ts` — the pass/fail journey below.
- `vite.config.ts` (`base: './'`), `package.json`, `tsconfig.json`, `playwright.config.ts`.

**Pass criteria (all must hold):**
1. In Original state, `#email` has accessible name "Full name" and `#full-name` has "Email address"; clicking each label from Neutral_Focus moves focus to the crossed input.
2. Reconnect is activated from the keyboard (Tab to the button, then Enter). Afterwards each input's accessible name and label-click focus match its own label.
3. Clicking Download produces one real browser download named `poltertype-signup-starter.html`, generated from the current Draft; the test saves it to disk with `download.saveAs`.
4. A **separate Playwright browser context created with `javaScriptEnabled: false` and `offline: true`** opens the saved file from disk (`file://`) and re-checks: `#full-name` named "Full name", `#email` named "Email address", and clicking each label focuses the matching input.

**Fail/fallback:** if the Vite scaffold or Playwright setup blocks the spike, fall back to a plain hand-written native `index.html` (no bundler) to prove criteria 1–4, and record the scaffold blocker in `evidence/run-1.md` per the requirements' stop condition. Persistence and workbench work begin only after the spike passes.

### Playwright configuration

- `test:e2e` runs against the Vite **dev server**; `test:e2e:prod` (G4) runs the same specs against **`vite preview`** of the production build. One `playwright.config.ts` with two projects (or `webServer` entries) selected by env, Chromium only.
- Preview inputs are located by the stable IDs `#full-name` and `#email` (R13.3).
- Label-click tests set Neutral_Focus first, then assert the exact focused ID (or that neither input is focused for the disconnected label). Revealed-text assertions use auto-retrying web-first assertions (`toHaveText`), no fixed timing.
- Storage-failure e2e overrides `localStorage.setItem`/`getItem` in the page to throw.

### Evidence mapping

| Evidence | Kind | Covers |
|----------|------|--------|
| E1 `native.spec.ts` | Playwright | R1, R2, R3, R12 — crossed names/focus, render structure and markup diff limited to `for`, keyboard Reconnect |
| E2, E3, E4, E5 `regression.spec.ts` | Playwright | R2, R4, R6, R7, R8 — regression wording, disconnect, reload, restore, live revealed text |
| E6, E7, E10 `storage.spec.ts` | Playwright | R7, R9, R10 — fallback (incl. checkpoint ≠ Intended_Map), failed save, checkpoint retention |
| E8, E9 `export.spec.ts` | Playwright | R5, R10, R11 — gating, offline reopened file |
| E11 `guard.spec.ts` | Playwright | R5 — test-only tampering of a rendered `for` (and a same-id foreign element) blocks save and download; spies confirm no `setItem` and no download |
| U1 `state.test.ts` | Vitest | R1, R3, R4, R5, R8 — Props 1, 2 |
| U2 `storage.test.ts` | Vitest | R7, R8, R9 — Props 5, 6, 7 |
| U3 `starter.test.ts` | Vitest | R10, R11 — Prop 8 |
| U4 `guard.test.ts` | Vitest | R5 — Prop 3; comparison wording (Prop 4) lives alongside in `state.test.ts` |
| G1–G4 | Gate | R13 — `npm.cmd test`, `run test:e2e`, `run build`, `run test:e2e:prod` exit codes in `evidence/run-1.md` |
| M1 | Manual | R12, R13, R14 — focus outline, disclosures, steering present, hook run or skipped |

### Project scripts (`package.json`, run via `npm.cmd` / `npx.cmd`)

```jsonc
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest run",                 // single run, not watch (G1)
    "test:e2e": "playwright test",        // dev server (G2)
    "test:e2e:prod": "cross-env E2E_PROD=1 playwright test"  // vite preview of build (G4)
  }
}
```

`vite.config.ts` sets `base: './'` (R13.2); `evidence/run-1.md` records each gate's real exit status and whether any root-path assumption remains.

## Kiro Steering and Optional Hook

`.kiro/steering/poltertype-guardrails.md` (concise) states four rules (R14.1):

1. Native label behavior only — no scripted focus, highlight, or computed-name injection for the Preview.
2. No saved or exported sample input values — records and the Starter_File carry association maps and authored strings only.
3. No whole-form or whole-page accessibility claims — checks cover only the two supported label relationships.
4. No scope increase without user approval — one fixture, one saved draft, one Checkpoint.

**Optional single hook (last, droppable).** A Kiro hook that runs only `npm.cmd test` on save, recorded in `evidence/run-1.md` as run or skipped (R14.2). The Workbench detects regressions through its own Comparison independent of the hook (R14.3). Per the timebox, drop this hook before weakening any native or export proof.

## Build Order (from requirements)

1. Native Original/Intended fixture + real download, proven by the spike (E1, E9) — before persistence or presentation.
2. Workbench, Comparison, Save, regression, Restore.
3. Remaining tests, production build, and the G4 preview smoke run.
