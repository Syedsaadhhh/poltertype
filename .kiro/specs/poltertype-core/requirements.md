# Requirements Document

## Introduction

Poltertype Run 1 is a small static browser app (Vite + TypeScript, thin React view allowed) for a single lesson. A novice maintaining a community signup page sees two normal-looking labels, "Full name" and "Email address", whose real HTML `for`/`id` connections are crossed. In one plain workbench screen the user reveals where each label leads, reconnects both labels with a keyboard-operable control, saves the repair locally, later disconnects the Email label to model a broken edit, sees exactly which saved relationship broke, restores the saved repair, and downloads a working standalone HTML starter.

Run 1 delivers real native behavior and runnable proof only. Run 2 (UI redesign) and Run 3 (video, submission, docs, release polish) are out of scope.

Identifiers fixed by this spec: input IDs `full-name` and `email`; fixture ID `crossed-labels-v1`; storage key `poltertype:crossed-labels:v1`; schema version `1`; download file name `poltertype-signup-starter.html`.

## Glossary

- **Workbench**: The single-screen browser app that hosts the Preview, the controls, the Comparison, and the status messages.
- **Preview**: The live, displayed DOM region in the Workbench containing the Fixture's two labels and two inputs.
- **Fixture**: The one authored lesson form: a "Full name" label with a text input `full-name`, and an "Email address" label with an email input `email`.
- **Association_Map**: A mapping from each of the two label keys (`fullNameLabel`, `emailLabel`) to a target input ID (`full-name` or `email`) or to no target.
- **Original_Map**: The immutable authored Association_Map `{fullNameLabel: "email", emailLabel: "full-name"}`.
- **Intended_Map**: The authored lesson truth Association_Map `{fullNameLabel: "full-name", emailLabel: "email"}`, stored separately from the Original_Map and the Draft.
- **Draft**: The current working Association_Map that drives the Preview.
- **Correct_Draft**: A Draft whose displayed `label.control` targets equal the Intended_Map for both labels.
- **Validator**: The component that accepts or rejects a candidate Association_Map against this Fixture's contract.
- **Valid_Association_Maps**: The seven Association_Maps the Validator accepts: each label target in {`full-name`, `email`, no target}, giving 3×3 = 9 combinations, minus the 2 combinations where both labels share the same input target.
- **Consistency_Guard**: The function that compares each displayed label's live `label.control` by element identity with the rendered Preview input element (the Preview's `#full-name` or `#email` HTMLInputElement object) expected by the validated Draft, or with null when the Draft target is no target, and reports either agreement or a per-label mismatch.
- **Pre_Action_Check**: A Consistency_Guard run that re-reads each displayed label's live `label.control` immediately before a "Save draft" write or a "Download starter HTML" generation, independent of any result cached from an earlier render.
- **Neutral_Focus**: A focus state in which neither input `full-name` nor input `email` is the active element (for example, focus on a Workbench control or on the document body).
- **Comparison**: The Workbench panel that shows Original_Map target, current target, and status for each label.
- **Store**: The component that reads and writes the Saved_Record in `localStorage`.
- **Saved_Record**: The single versioned JSON record under key `poltertype:crossed-labels:v1` holding schema version, fixture ID, the last explicitly saved draft with timestamp, and at most one Checkpoint.
- **Checkpoint**: The last-known-good saved Association_Map (equal to the Intended_Map) with its save timestamp.
- **Exporter**: The component that generates the Starter_File from the current validated, DOM-checked Draft, using the same authored label and input definitions as the Preview, and triggers the browser download.
- **Starter_File**: The downloaded standalone `.html` document.
- **Project**: The npm project, its scripts, tests, build output, and evidence record.
- **Hook**: An optional Kiro development hook; development automation only.

## Requirements

### Requirement 1: Authored native fixture (must-pass)

**User Story:** As a novice maintainer, I want a realistic signup form whose labels are wired with real HTML, so that what I fix is genuine label behavior.

**Evidence:** E1, U1

#### Acceptance Criteria

1. THE Preview SHALL contain exactly two native `input` elements, `full-name` (type `text`) and `email` (type `email`), and two visible `label` elements with the text "Full name" and "Email address".
2. THE Preview SHALL show the "Full name" label and the `full-name` input first and the "Email address" label and the `email` input second for every Draft.
3. THE Preview SHALL express each label association only through the label's `for` attribute matching an input `id`.
4. THE Preview SHALL render both inputs without `aria-label`, `aria-labelledby`, `title`, or `placeholder` attributes.
5. THE Workbench SHALL keep the Original_Map unchanged for the whole session.
6. THE Workbench SHALL contain the IDs `full-name` and `email` only on the two Preview inputs.
7. THE Workbench SHALL rely on native label activation for focus transfer, with no script handler that moves focus, simulates highlights, or supplies computed-name text for the Preview.
8. WHILE the Draft equals the Original_Map, THE Preview SHALL give input `email` the accessible name "Full name" and input `full-name` the accessible name "Email address".
9. WHILE the Draft equals the Original_Map, WHEN the user clicks the "Full name" label from Neutral_Focus, THE Preview SHALL move focus to input `email`.
10. WHILE the Draft equals the Original_Map, WHEN the user clicks the "Email address" label from Neutral_Focus, THE Preview SHALL move focus to input `full-name`.

### Requirement 2: Reveal connections (must-pass)

**User Story:** As a novice maintainer, I want to see where each label actually leads, so that I can find the crossed connection.

**Evidence:** E1, E3, E4

#### Acceptance Criteria

1. WHEN the user activates "Reveal connections", THE Workbench SHALL display, for each label, the label text and the target read from that displayed label's `label.control` (for example "Full name → Email address input (#email)").
2. IF a displayed label's `label.control` is null, THEN THE Workbench SHALL display "no target" for that label.
3. WHILE connections are revealed, WHEN the Draft changes through "Reconnect labels", "Disconnect Email label", or "Restore saved repair", THE Workbench SHALL update the revealed text in the rendered DOM to match each displayed label's `label.control` without additional user interaction.
4. WHEN the user activates "Reveal connections" after the Workbench loads a Draft, THE Workbench SHALL display revealed text in the rendered DOM that matches the loaded Draft's displayed `label.control` targets.

### Requirement 3: Reconnect labels (must-pass)

**User Story:** As a novice maintainer, I want one keyboard-operable action that fixes both connections, so that each label focuses its own field.

**Evidence:** E1, U1

#### Acceptance Criteria

1. WHEN the user activates "Reconnect labels", THE Workbench SHALL set the Draft to the Intended_Map, changing both associations in one state update.
2. THE Workbench SHALL provide "Reconnect labels" as a native `button` activatable by Tab focus followed by Enter or Space.
3. WHEN "Reconnect labels" is applied, THE Preview SHALL keep label text, element order, and all markup other than the two `for` attributes identical to the previous Preview.
4. WHILE the Draft equals the Intended_Map, THE Preview SHALL give input `full-name` the accessible name "Full name" and input `email` the accessible name "Email address".
5. WHILE the Draft equals the Intended_Map, WHEN the user clicks the "Full name" label from Neutral_Focus, THE Preview SHALL move focus to input `full-name`.
6. WHILE the Draft equals the Intended_Map, WHEN the user clicks the "Email address" label from Neutral_Focus, THE Preview SHALL move focus to input `email`.

### Requirement 4: Disconnect Email label (must-pass)

**User Story:** As a novice maintainer, I want to simulate a later broken edit, so that I can practice spotting and recovering a lost connection.

**Evidence:** E3, U1

#### Acceptance Criteria

1. WHEN the user activates "Disconnect Email label", THE Workbench SHALL set the Email address label to no target and keep the Full name label's target unchanged.
2. WHEN "Disconnect Email label" is applied to a Draft equal to the Intended_Map, THE Preview SHALL keep input `full-name` named "Full name" and focusable by clicking the "Full name" label.
3. WHEN "Disconnect Email label" is applied to a Draft equal to the Intended_Map, THE Preview SHALL leave input `email` without the accessible name "Email address" and leave the "Email address" label without a `label.control`.
4. THE Workbench SHALL provide "Disconnect Email label" as a native `button` activatable from the keyboard.
5. WHILE the "Email address" label has no target, WHEN the user clicks the "Email address" label from Neutral_Focus, THE Preview SHALL keep Neutral_Focus, with neither input `full-name` nor input `email` focused.

### Requirement 5: Single validated source of truth (must-pass)

**User Story:** As a builder, I want every view and the export to come from one validated state, so that label IDs and targets cannot drift.

**Evidence:** U1, U4, E8, E11

#### Acceptance Criteria

1. THE Workbench SHALL derive the Preview markup, revealed text, Comparison, save availability, export availability, and Starter_File markup from one Draft that has passed the Validator.
2. THE Validator SHALL accept a candidate Association_Map only when the candidate has exactly the keys `fullNameLabel` and `emailLabel`, each mapped to `full-name`, `email`, or no target.
3. IF a candidate Association_Map contains an unsupported key or target ID, THEN THE Validator SHALL reject the candidate with a message stating the value is outside this lesson fixture's contract.
4. IF a candidate Association_Map maps both labels to the same target ID, THEN THE Validator SHALL reject the candidate with a message stating duplicate targets are outside this lesson fixture's contract.
5. IF the Validator rejects a candidate, THEN THE Workbench SHALL keep the previous valid Draft.
6. WHEN the Workbench computes the Comparison, save availability, or export availability, THE Workbench SHALL read each label's current target from the displayed `label.control`.
7. THE Consistency_Guard SHALL report agreement only when, for both labels, the displayed `label.control` is the same element object as the rendered Preview input for that label's Draft target, or is null when that label's Draft target is no target, and SHALL otherwise report a mismatch naming each disagreeing label.
8. IF the Consistency_Guard reports a mismatch, THEN THE Workbench SHALL disable both "Save draft" and "Download starter HTML" and display "Displayed connections do not match the validated draft; save and download are blocked."
9. IF the Pre_Action_Check reports a mismatch, THEN THE Workbench SHALL block the action before any `localStorage` write, Blob creation, or download trigger, and display "Displayed connections do not match the validated draft; save and download are blocked."
10. WHEN the user activates "Save draft" or "Download starter HTML", THE Workbench SHALL run the Pre_Action_Check immediately before the Store write or the Starter_File generation.
11. IF a displayed label's `label.control` is any element other than the expected rendered Preview input, including a different element with the same `id` or an element outside the Preview, THEN THE Consistency_Guard SHALL report a mismatch for that label.
12. IF a displayed label's `label.control` is null while that label's Draft target is an input, THEN THE Consistency_Guard SHALL report a mismatch for that label.

### Requirement 6: Comparison and regression wording (must-pass)

**User Story:** As a novice maintainer, I want to compare original and current wiring and know exactly which saved relationship broke, so that I fix the right thing.

**Evidence:** E2, E3

#### Acceptance Criteria

1. THE Comparison SHALL list, for each label, the Original_Map target, the current target, and whether the current target equals the Intended_Map target.
2. WHILE no Checkpoint exists, THE Comparison SHALL describe each incorrect association as "crossed in the original lesson" or "no target", with no use of the word "regression".
3. WHILE a Checkpoint exists, IF a label's current target differs from the Checkpoint target, THEN THE Comparison SHALL show "Regression" with the label name, the Checkpoint target, the current target, and the Checkpoint timestamp.
4. WHILE a Checkpoint exists, THE Comparison SHALL mark each label whose current target equals the Checkpoint target as "still correct".

### Requirement 7: Explicit local save (must-pass)

**User Story:** As a novice maintainer, I want to save my repair on this device, so that I keep a known-good version.

**Evidence:** U2, E4, E7, E10

#### Acceptance Criteria

1. WHEN the user activates "Save draft", THE Store SHALL write one Saved_Record under key `poltertype:crossed-labels:v1` containing schema version `1`, fixture ID `crossed-labels-v1`, the Draft, an ISO 8601 saved timestamp, and at most one Checkpoint.
2. WHEN the user activates "Save draft" with a Correct_Draft, THE Store SHALL set both the saved draft and the Checkpoint to the Draft with the same timestamp.
3. WHEN the user activates "Save draft" with a Draft that differs from the Intended_Map, THE Store SHALL update the saved draft and keep the existing Checkpoint unchanged.
4. THE Store SHALL limit Saved_Record contents to Association_Maps, schema version, fixture ID, and timestamps, excluding any value typed into Preview inputs.
5. THE Workbench SHALL write to `localStorage` only when the user activates "Save draft".
6. WHEN a Store write succeeds, THE Workbench SHALL display "Draft saved" with the saved timestamp.
7. FOR EACH of the seven Valid_Association_Maps used as the saved draft, both with no Checkpoint and with a Checkpoint equal to the Intended_Map, serializing then parsing then serializing the Saved_Record SHALL produce an identical string (round-trip check).
8. WHEN `localStorage.setItem` returns without throwing during "Save draft", THE Workbench SHALL then update the in-memory saved draft, the in-memory Checkpoint, the displayed saved timestamp, the "Draft saved" status, and the enablement of "Restore saved repair" from the written Saved_Record.

### Requirement 8: Load, reload, and restore (must-pass)

**User Story:** As a novice maintainer, I want reload to show only what I saved and a restore action for my last good repair, so that I recover without surprises.

**Evidence:** E4, E5, U2

#### Acceptance Criteria

1. WHEN the Workbench loads with a valid Saved_Record, THE Workbench SHALL set the Draft to the saved draft and load the Checkpoint without writing to `localStorage`.
2. WHEN the Workbench loads with no Saved_Record, THE Workbench SHALL set the Draft to the Original_Map with no Checkpoint.
3. WHEN the Workbench reloads after unsaved edits, THE Workbench SHALL discard the unsaved edits and show the last saved draft, or the Original_Map when no Saved_Record exists.
4. WHEN the user activates "Restore saved repair", THE Workbench SHALL set the Draft to the Checkpoint map, leave the Saved_Record unchanged, and display "Restored from checkpoint; not saved yet".
5. WHILE no Checkpoint exists, THE Workbench SHALL disable "Restore saved repair".

### Requirement 9: Storage failure fallback (must-pass)

**User Story:** As a novice maintainer, I want the lesson to keep working when saved data is bad or storage is blocked, so that I am never stuck or misled.

**Evidence:** E6, E7, E10, U2

#### Acceptance Criteria

1. IF the Saved_Record is malformed JSON, has a schema version other than `1`, has a fixture ID other than `crossed-labels-v1`, fails the Validator, or contains a Checkpoint whose Association_Map differs from the Intended_Map, THEN THE Workbench SHALL set the Draft to the Original_Map, display a recovery message naming the failure category, and leave the stored record unmodified until the next explicit save.
2. IF a `localStorage` read throws, THEN THE Workbench SHALL set the Draft to the Original_Map and display "Saved data could not be read; showing the original lesson."
3. IF a `localStorage` write throws, THEN THE Workbench SHALL display "Draft was not saved", keep the in-memory Draft, the in-memory saved draft, the in-memory Checkpoint, and the displayed saved timestamp unchanged, and withhold the "Draft saved" message.
4. WHILE `localStorage` is unavailable, THE Workbench SHALL keep Reveal connections, Reconnect labels, Disconnect Email label, the Comparison, and download operable.
5. IF the first "Save draft" attempt with no prior Saved_Record fails because `localStorage.setItem` throws, THEN THE Workbench SHALL keep "Restore saved repair" disabled.
6. IF a "Save draft" attempt fails after an earlier successful save created a Checkpoint, THEN THE Workbench SHALL keep the earlier saved draft and the earlier Checkpoint with its timestamp.
7. WHEN the user activates "Restore saved repair" after a failed save that followed a successful Checkpoint save, THE Workbench SHALL set the Draft to the earlier Checkpoint map.
8. IF a `localStorage` write throws while the Draft is a Correct_Draft, THEN THE Workbench SHALL keep "Download starter HTML" enabled and keep the Draft operable through Reconnect labels and Disconnect Email label.

### Requirement 10: Export eligibility (must-pass)

**User Story:** As a novice maintainer, I want download available only for a correctly wired visible draft, so that I never export a broken or stale form.

**Evidence:** E7, E8, E9

#### Acceptance Criteria

1. WHILE the Draft is a Correct_Draft, THE Workbench SHALL enable "Download starter HTML".
2. WHILE the Draft differs from the Intended_Map, THE Workbench SHALL disable "Download starter HTML" and display "Reconnect both labels to enable download", including when a Checkpoint exists.
3. WHEN the user activates "Download starter HTML" and the Pre_Action_Check reports agreement, THE Exporter SHALL generate the Starter_File from the current validated Draft and trigger one browser download named `poltertype-signup-starter.html`.
4. IF the current validated Draft differs from the Intended_Map, THEN THE Exporter SHALL generate no Starter_File.

### Requirement 11: Standalone starter file (must-pass)

**User Story:** As a novice maintainer, I want a downloaded HTML file that works on its own, so that I can start my real page from correct markup.

**Evidence:** E9, U3

#### Acceptance Criteria

1. THE Starter_File SHALL be a complete HTML document containing `<!doctype html>`, `<html lang="en">`, `<meta charset="utf-8">`, and a non-empty `<title>`.
2. THE Starter_File SHALL contain the "Full name" label with `for="full-name"`, the "Email address" label with `for="email"`, and native inputs with IDs `full-name` and `email`.
3. THE Starter_File SHALL display the visible note "Demo only; responses aren't collected."
4. THE Starter_File SHALL omit `<form>`, `<script>`, inline event handler attributes, `action` and `formaction` attributes, submit buttons, external resource references, and input `value` attributes.
5. THE Exporter SHALL build the Starter_File from the current validated Draft's associations, using the same authored label and input definitions as the Preview (label text, input IDs `full-name` and `email`, input types, and element order), with no other dynamic values.
6. WHEN the Starter_File is opened from disk with JavaScript disabled and no network, THE Starter_File SHALL give `full-name` the accessible name "Full name", give `email` the accessible name "Email address", and move focus to the matching input when each label is clicked.

### Requirement 12: Plain workbench presentation (must-pass)

**User Story:** As a novice maintainer, I want a plain screen with clearly named controls and honest scope notes, so that I understand what the tool does and does not check.

**Evidence:** E1, M1

#### Acceptance Criteria

1. THE Workbench SHALL present all content on one screen with native buttons named "Reveal connections", "Reconnect labels", "Disconnect Email label", "Save draft", "Restore saved repair", and "Download starter HTML".
2. THE Workbench SHALL show a visible focus outline of at least 2 CSS pixels on every interactive control.
3. THE Workbench SHALL display the statements "This is a single original lesson fixture.", "The downloaded starter does not collect responses.", and "This check covers only the two supported label relationships."
4. THE Workbench SHALL use static styling with zero CSS animations or transitions, zero audio, no ghost imagery, and no accessibility score.

### Requirement 13: Runnable project and verification gates (must-pass)

**User Story:** As a solo builder, I want documented commands with real exit codes, so that the proof is repeatable.

**Evidence:** G1, G2, G3, G4, M1

#### Acceptance Criteria

1. THE Project SHALL use npm with one `package-lock.json` and define the scripts `test` (Vitest single run), `test:e2e` (Playwright Chromium against the dev server), `build` (Vite production build), and `test:e2e:prod` (the same Playwright journey against the built output served by `vite preview`).
2. THE Project SHALL configure Vite with `base: './'` so the build output runs from any static path.
3. THE Project SHALL locate Preview inputs in Playwright tests by the stable IDs `#full-name` and `#email`.
4. WHEN each gate command runs through `npm.cmd`, THE Project SHALL record the command and its real exit status in `evidence/run-1.md`.
5. THE Project SHALL record each manual check in `evidence/run-1.md` as "run" or "not run" with the observed result.

### Requirement 14: Kiro steering and optional hook

**User Story:** As a solo builder, I want concise steering and at most one stable test hook, so that Kiro guidance protects the core rules without adding scope.

**Evidence:** M1 (steering file present; hook run recorded or marked skipped)

#### Acceptance Criteria

1. THE Project SHALL include `.kiro/steering/poltertype-guardrails.md` stating four rules: native label behavior only, no saved or exported sample input values, no whole-form accessibility claims, and no scope increase without user approval.
2. WHERE a Hook is included, THE Hook SHALL run only `npm.cmd test` and SHALL be recorded in `evidence/run-1.md` with a real execution result.
3. WHERE a Hook is included, THE Workbench SHALL detect regressions through its own Comparison, independent of the Hook.

## Evidence Items

Playwright accessible-name checks are automated semantic evidence, not screen-reader user testing.

- **Focus checks:** Each E test that clicks a label first places focus at Neutral_Focus (focus outside both fixture inputs, for example on a Workbench control). For a connected label the test asserts the exact focused input by stable ID (`#full-name` or `#email`). For the disconnected "Email address" label the test asserts that neither `#full-name` nor `#email` is focused after the click.
- **Revealed-text checks:** After each Draft change (reconnect, disconnect, restore, load), tests read the rendered DOM with Playwright auto-retrying web-first assertions (for example `expect(locator).toHaveText`). No fixed time threshold applies.
- **Storage failure checks:** Write failures are simulated in the browser by making `localStorage.setItem` throw.
- **Unit test approach:** Vitest unit tests are exhaustive, table-driven tests over all seven Valid_Association_Maps plus explicit invalid cases. No randomized or property-based testing library is used.

| ID | Type | Name | Covers |
|----|------|------|--------|
| E1 | Playwright | `native.spec.ts › original labels cross focus and names; keyboard Reconnect fixes both` | R1, R2, R3, R12 |
| E2 | Playwright | `regression.spec.ts › broken original without checkpoint is never called regression` | R6 |
| E3 | Playwright | `regression.spec.ts › disconnect after saved repair flags only Email as regression` | R2, R4, R6 |
| E4 | Playwright | `regression.spec.ts › saved broken draft and checkpoint survive reload; restore rewires both` | R2, R7, R8 |
| E5 | Playwright | `regression.spec.ts › unsaved edit does not survive reload` | R8 |
| E6 | Playwright | `storage.spec.ts › corrupt, wrong-version, and wrong-fixture records fall back to original` | R9 |
| E7 | Playwright | `storage.spec.ts › failed first save never claims save and leaves Restore disabled; correct draft still downloads` | R7, R9, R10 |
| E8 | Playwright | `export.spec.ts › broken drafts cannot download, even with a checkpoint` | R5, R10 |
| E9 | Playwright | `export.spec.ts › downloaded file works from disk offline with JavaScript disabled` | R10, R11 |
| E10 | Playwright | `storage.spec.ts › failed save after checkpoint keeps earlier checkpoint and saved draft; restore rewires both` | R7, R9 |
| E11 | Playwright | `guard.spec.ts › test-only tampering of a rendered label for attribute blocks save and download with mismatch message` | R5 |
| U1 | Vitest | `state.test.ts` (table over all seven Valid_Association_Maps: Validator accepts each; table of unsupported-key, unsupported-target, and both duplicate-target maps: Validator rejects each; Reconnect and Disconnect transitions from each of the seven maps) | R1, R3, R4, R5 |
| U2 | Vitest | `storage.test.ts` (save rules for each of the seven maps; saved draft and Checkpoint committed only after `setItem` succeeds; load fallback categories including a Checkpoint not equal to the Intended_Map; round-trip check over all seven maps with and without Checkpoint) | R7, R8, R9 |
| U3 | Vitest | `starter.test.ts` (Starter_File generated from the Intended_Map uses the authored label text, IDs, types, and order; no Starter_File for the six other maps; no script, form, external reference, or value) | R10, R11 |
| U4 | Vitest | `guard.test.ts` (table over all seven maps: agreement when each `label.control` is the identical rendered input element or null for no target; mismatch naming each label for null-vs-input, wrong input, same-id foreign element, and element outside the Preview) | R5 |
| G1 | Gate | `npm.cmd test` exits 0 | R13 |
| G2 | Gate | `npm.cmd run test:e2e` exits 0 | R13 |
| G3 | Gate | `npm.cmd run build` exits 0 | R13 |
| G4 | Gate | `npm.cmd run test:e2e:prod` exits 0 against built output | R13 |
| M1 | Manual | `evidence/run-1.md` checklist (visual focus outline, disclosures, steering present, hook run or skipped) | R12, R13, R14 |

## Delivery Constraints

- Build order: (1) native original and repaired Fixture plus the real download, proven by E1 and E9, before persistence or presentation; (2) workbench, Comparison, save, regression, restore; (3) remaining tests, production build, G4 smoke run.
- Stop condition: if scaffold or test setup blocks step 1, fall back to a plain native HTML spike and report the blocker.
- Timebox: target 2 to 2.5 active hours, 3-hour ceiling. Drop the optional Hook before weakening native or export proof.
- Build output: relative base (`./`); report in `evidence/run-1.md` whether any root-path assumption remains.
- Local only: no remote repository, paid service, or Devpost activity.

## Out of Scope

- Run 2 UI redesign; Run 3 video, submission, docs, and release polish.
- Ghost imagery, animation, sound, and any accessibility score.
- General HTML editor, arbitrary pasted HTML, free-form import, lesson packages, more than one fixture.
- Accounts, server, database, runtime AI, analytics, remote monitoring.
- Full version history (only one saved draft and one Checkpoint).
- Deployment automation.
- Whole-form or whole-page accessibility claims, and screen-reader user testing.
