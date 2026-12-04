# Implementation Plan: poltertype-core (Run 1)

## Overview

TypeScript (plain DOM, no React), Vite, Vitest, Playwright Chromium. All commands run through `npm.cmd` / `npx.cmd`. Task 1 is a self-contained spike that proves native label behavior and the real download before any persistence or workbench work. Must-pass evidence (E1–E11, U1–U4, G1–G4) is required; only the Kiro hook is optional.

## Tasks

- [x] 1. Spike: native fixture, keyboard Reconnect, and real offline download
  - [x] 1.1 Verify toolchain and scaffold the project
    - Record `node -v`; confirm it meets the design's floors (Vite ^7, Vitest ^4, @playwright/test ^1, typescript ^5); stop and report if not
    - `npm.cmd init -y`; install dev deps `vite typescript vitest @playwright/test cross-env`; `npx.cmd playwright install chromium`; exactly one `package-lock.json`
    - Scripts: `dev`, `build` (`vite build`), `preview`, `test` (`vitest run`), `test:e2e` (`playwright test`), `test:e2e:prod` (`cross-env E2E_PROD=1 playwright test`)
    - `vite.config.ts` with `base: './'`; `tsconfig.json` (strict); Vitest limited to `tests/unit/**`
    - Fallback: if the scaffold or Playwright setup blocks, build a plain hand-written native `index.html` spike, prove 1.6/1.7 criteria against it, and record the blocker in `evidence/run-1.md`
    - _Requirements: 13.1, 13.2_
  - [x] 1.2 Create `src/fixture.ts`
    - `INPUT_IDS`, types, `FIXTURE_ID`, `STORAGE_KEY`, `SCHEMA_VERSION`, `DOWNLOAD_NAME`, frozen `ORIGINAL_MAP`, `INTENDED_MAP`, `FIELDS`, `DEMO_NOTE` exactly as in the design
    - _Requirements: 1.1, 1.2, 1.5, 11.5_
  - [x] 1.3 Create `src/exporter.ts`
    - `buildStarterHtml(draft)`: returns `null` unless `draft` deep-equals `INTENDED_MAP`; otherwise emits the full document from `FIELDS` order with `for` from the Draft, `DEMO_NOTE`, no form/script/handlers/action/submit/external refs/`value`
    - `triggerDownload(html, filename)`: one Blob, one object URL, one anchor click, then revoke
    - _Requirements: 10.3, 10.4, 11.1, 11.2, 11.3, 11.4, 11.5_
  - [x] 1.4 Create minimal `index.html` and `src/main.ts`
    - Render the Preview once from `FIELDS` (real `label[for]` + `input[id][type]`, no aria/title/placeholder), Draft starts at `ORIGINAL_MAP`
    - Native `button` "Reconnect labels" sets Draft to `INTENDED_MAP` in one update and only rewrites the two `for` attributes
    - Native `button` "Download starter HTML" calls `buildStarterHtml(draft)` and calls `triggerDownload` only for a non-null result
    - No script focus handlers on the Preview
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.6, 1.7, 3.1, 3.2, 3.3, 10.3_
  - [x] 1.5 Create `playwright.config.ts`
    - Chromium only; `webServer` runs `npm.cmd run dev` by default, or `npm.cmd run preview` (against `dist`) when `E2E_PROD=1`; `acceptDownloads: true`
    - _Requirements: 13.1, 13.3_
  - [x] 1.6 Write E1 spike test in `tests/e2e/native.spec.ts`
    - Original state: `#email` named "Full name", `#full-name` named "Email address"; from Neutral_Focus (focus on a Workbench button) clicking each label focuses the exact crossed input by stable ID
    - Tab to "Reconnect labels", press Enter; then `#full-name` named "Full name", `#email` named "Email address", label clicks from Neutral_Focus focus the matching ID
    - Label text and order unchanged after Reconnect
    - _Requirements: 1.8, 1.9, 1.10, 3.2, 3.3, 3.4, 3.5, 3.6, 13.3_
  - [x] 1.7 Write E9 spike test in `tests/e2e/export.spec.ts`
    - Reconnect, click Download, assert one download named `poltertype-signup-starter.html`, `download.saveAs` to a temp path
    - Read saved bytes: assert no `<script`, `<form`, `on*=`, `action`/`formaction`, submit button, `src=`/`href=` refs, or `value=`
    - New browser context with `javaScriptEnabled: false` and `offline: true` opens the file via `file://`; recheck both accessible names and both label-click focus targets by ID
    - _Requirements: 10.3, 11.1, 11.2, 11.3, 11.4, 11.6_
  - [x] 1.8 Run the spike tests and record results
    - Run `npx.cmd playwright test tests/e2e/native.spec.ts tests/e2e/export.spec.ts`; create `evidence/run-1.md` with Node version, the exact command, and its real exit status (and any scaffold blocker or fallback used)
    - _Requirements: 13.4_

- [x] 2. Checkpoint - Stop and report before persistence
  - Ensure all tests pass, ask the user if questions arise. Report spike results and wait for approval before starting task 3.

- [x] 3. Pure core: validator, transitions, comparison, guard
  - [x] 3.1 Create `src/validator.ts`
    - `validate(candidate)` accepts exactly the seven Valid_Association_Maps; contract message for unsupported key/target/shape; duplicate-targets message for both duplicate maps
    - _Requirements: 5.2, 5.3, 5.4_
  - [x] 3.2 Create `src/state.ts` transitions
    - Pure `reconnect`, `disconnectEmail`, `restore(checkpoint)`, `applyCandidate(prev, candidate)` (keeps `prev` on rejection); never mutate `ORIGINAL_MAP`/`INTENDED_MAP`
    - _Requirements: 1.5, 3.1, 4.1, 5.5, 8.4_
  - [x] 3.3 Create `src/comparison.ts`
    - `compare(current, checkpoint)` returning `LabelRow[]` plus a `rowText(row)` formatter: "crossed in the original lesson" / "no target" without a Checkpoint (never "regression"); "Regression" with label, Checkpoint target, current target, timestamp, or "still correct" with a Checkpoint
    - `compare()` stays typed over `AssociationMap`. An `'unexpected'` rendered control is not passed to it: the view shows `MISMATCH_MESSAGE` in the Comparison panel instead (task 6.1), and the guard blocks Save and Download
    - _Requirements: 6.1, 6.2, 6.3, 6.4_
  - [x] 3.4 Create `src/guard.ts`
    - `checkConsistency(refs, draft)` reads `control` at call time and compares by strict identity with `refs.inputs[draft[k]]` or `null`; names every mismatched label; export `MISMATCH_MESSAGE`
    - _Requirements: 5.7, 5.11, 5.12_
  - [x] 3.5 Write U1 `tests/unit/state.test.ts`
    - **Property 1: Validator accepts exactly the seven valid maps** — **Validates: Requirements 5.2, 5.3, 5.4, 5.5**
    - **Property 2: Transitions from every valid map** — **Validates: Requirements 1.5, 3.1, 4.1, 8.4, 9.7**
    - **Property 4: Comparison wording against the Checkpoint** — **Validates: Requirements 6.1, 6.2, 6.3, 6.4**
    - Table-driven `it.each` over the seven `VALID_MAPS` plus explicit invalid tables; no fast-check
  - [x] 3.6 Write U4 `tests/unit/guard.test.ts`
    - **Property 3: Consistency guard compares by element identity** — **Validates: Requirements 5.7, 5.11, 5.12**
    - Plain objects as labels/inputs; per map and per label: null-vs-input, other Preview input, same-id foreign object, outside object, non-null when target is none
  - [x] 3.7 Write U3 `tests/unit/starter.test.ts`
    - **Property 8: Export eligibility and Starter_File contract** — **Validates: Requirements 10.1, 10.2, 10.4, 11.1, 11.2, 11.3, 11.4, 11.5**

- [x] 4. Persistence: record and store
  - [x] 4.1 Create `src/record.ts`
    - `serialize` with fixed key order; `parse` categorising `malformed`, `wrong-version`, `wrong-fixture`, `invalid` (draft fails Validator, bad timestamps, or Checkpoint map not deep-equal to `INTENDED_MAP`)
    - _Requirements: 7.1, 7.4, 7.7, 9.1_
  - [x] 4.2 Create `src/store.ts`
    - `load(storage)`: `ok` / `empty` / `fallback` with category, `readError` on throwing `getItem`, never writes
    - `save(storage, draft, existingCheckpoint, now)`: Checkpoint = Draft with same timestamp only for a Correct_Draft, else keep prior; `setItem` in try/catch; return `ok` with the written record only after `setItem` returns, else `writeError`
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.8, 8.1, 8.2, 9.1, 9.2, 9.3_
  - [x] 4.3 Write U2 `tests/unit/storage.test.ts`
    - **Property 5: Save rules and commit-after-success** — **Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.8, 9.3, 9.5, 9.6**
    - **Property 6: Saved_Record round-trip** — **Validates: Requirements 7.7**
    - **Property 7: Load mapping and fallback** — **Validates: Requirements 8.1, 8.2, 9.1, 9.2**
    - Recording `StorageLike` stub with throwing `getItem`/`setItem`

- [x] 5. Checkpoint - Unit tests pass
  - Ensure all tests pass, ask the user if questions arise. Run `npm.cmd test` (G1).

- [x] 6. Workbench wiring
  - [x] 6.1 Create `src/app.ts` render core and move `main.ts` to bootstrap only
    - Create Preview elements once and keep `PreviewRefs`; `ViewState`; each render sets only the two `for` attributes, then reads live `label.control` via `readRendered`
    - "Reveal connections" button and revealed text ("Full name → Email address input (#email)", "no target"), updated on every Draft change
    - Comparison panel from `compare()` over the rendered targets; if any label reads `'unexpected'`, show `MISMATCH_MESSAGE` instead of rows
    - "Disconnect Email label" button; Reconnect via `state.ts`
    - Save/Download availability from `checkConsistency` after every render; on mismatch disable both and show `MISMATCH_MESSAGE`; Download also disabled with "Reconnect both labels to enable download" when Draft ≠ Intended_Map
    - _Requirements: 2.1, 2.2, 2.3, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.6, 5.7, 5.8, 6.1, 10.1, 10.2_
  - [x] 6.2 Wire load, save, and restore in `src/app.ts`
    - On start: `store.load(window.localStorage)` (guarded access) sets Draft/Checkpoint or Original_Map plus category message / "Saved data could not be read; showing the original lesson."; no write
    - "Save draft": Pre_Action_Check first; then `store.save`; on `ok` commit saved draft, Checkpoint, timestamp, "Draft saved" + timestamp, Restore enablement from the returned record; on `writeError` show "Draft was not saved" and change nothing
    - "Restore saved repair": disabled without Checkpoint; sets Draft to Checkpoint map, no write, "Restored from checkpoint; not saved yet"
    - _Requirements: 5.9, 5.10, 7.5, 7.6, 7.8, 8.1, 8.2, 8.3, 8.4, 8.5, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8_
  - [x] 6.3 Wire the Download handler in `src/app.ts`
    - Pre_Action_Check first (mismatch: show `MISMATCH_MESSAGE`, return before `buildStarterHtml`/Blob); null result shows "Reconnect both labels to enable download"; else one `triggerDownload`
    - _Requirements: 5.9, 5.10, 10.3, 10.4_
  - [x] 6.4 Add disclosures and static styling in `index.html` and `src/styles.css`
    - The three scope statements; six named native buttons on one screen; `:focus-visible` outline ≥ 2px on every control; no animations, transitions, audio, ghost imagery, or score
    - _Requirements: 12.1, 12.2, 12.3, 12.4_

- [x] 7. Remaining Playwright evidence
  - [x] 7.1 Extend E1 in `tests/e2e/native.spec.ts`
    - All six buttons present by name; Reveal text matches `label.control` before and after Reconnect; Preview markup diff after Reconnect limited to the two `for` attributes
    - _Requirements: 2.1, 2.3, 3.3, 12.1_
  - [x] 7.2 Write E2–E5 in `tests/e2e/regression.spec.ts`
    - E2 no "regression" without Checkpoint; E3 disconnect after saved repair flags only Email, Email click keeps Neutral_Focus; E4 saved broken draft + Checkpoint survive reload, Reveal matches loaded Draft, restore rewires both; E5 unsaved edit lost on reload
    - _Requirements: 2.3, 2.4, 4.2, 4.3, 4.5, 6.2, 6.3, 6.4, 7.6, 8.1, 8.3, 8.4_
  - [x] 7.3 Write E6, E7, E10 in `tests/e2e/storage.spec.ts`
    - E6 corrupt, wrong-version, wrong-fixture, and Checkpoint ≠ Intended_Map records fall back with category message and record untouched; E7 throwing `setItem` on first save: no "Draft saved", Restore disabled, correct draft still downloads; E10 failed save after Checkpoint keeps earlier Checkpoint/saved draft, restore rewires both
    - _Requirements: 7.6, 9.1, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 10.1_
  - [x] 7.4 Add E8 to `tests/e2e/export.spec.ts`
    - Original, disconnected, and restored-then-disconnected drafts (with a Checkpoint) have Download disabled with the message and produce no download event
    - _Requirements: 5.1, 10.2, 10.4_
  - [x] 7.5 Write E11 in `tests/e2e/guard.spec.ts`
    - Test-only tampering of a rendered `for` and a same-id foreign element outside the Preview: both buttons disabled, `MISMATCH_MESSAGE` shown; with buttons force-enabled, activation is blocked with spies proving no `setItem` and no download
    - _Requirements: 5.8, 5.9, 5.10, 5.11, 5.12_

- [x] 8. Checkpoint - Unit and dev e2e pass
  - Ensure all tests pass, ask the user if questions arise. Run `npm.cmd test` (G1) and `npm.cmd run test:e2e` (G2).

- [x] 9. Production build, evidence, and steering
  - [x] 9.1 Run the production gates
    - `npm.cmd run build` (G3) and `npm.cmd run test:e2e:prod` (G4); check `dist/index.html` for root-absolute asset paths
    - _Requirements: 13.1, 13.2_
  - [x] 9.2 Create `.kiro/steering/poltertype-guardrails.md`
    - The four rules: native label behavior only; no saved or exported sample input values; no whole-form accessibility claims; no scope increase without user approval
    - _Requirements: 14.1_
  - [x] 9.3 Complete `evidence/run-1.md`
    - G1–G4 commands with real exit statuses; root-path result; M1 checklist (focus outline, disclosures, steering present, hook run or skipped) each marked "run" or "not run" with observed result
    - _Requirements: 13.4, 13.5_

- [x] 10. Final checkpoint - All gates pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 11. Optional Kiro test hook (droppable per timebox)
  - [ ]* 11.1 Create one hook that runs only `npm.cmd test`, run it once, and record the real result in `evidence/run-1.md`
    - Workbench regression detection stays independent of the hook
    - _Requirements: 14.2, 14.3_

## Notes

- Only 11.1 is optional (`*`). All E, U, and G evidence is must-pass and required.
- Unit tests are exhaustive and table-driven over the seven Valid_Association_Maps; no randomized or property-based library.
- `compare()` does not model an `'unexpected'` control. That case is covered by the guard (Save/Download blocked) and the Comparison panel showing `MISMATCH_MESSAGE` (tasks 3.3, 6.1, 7.5).
- Do not start task 3 until the user approves the spike report at task 2.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.5"] },
    { "id": 2, "tasks": ["1.3"] },
    { "id": 3, "tasks": ["1.4"] },
    { "id": 4, "tasks": ["1.6", "1.7"] },
    { "id": 5, "tasks": ["1.8"] },
    { "id": 6, "tasks": ["2"] },
    { "id": 7, "tasks": ["3.1", "3.3", "3.4"] },
    { "id": 8, "tasks": ["3.2", "4.1", "3.6", "3.7"] },
    { "id": 9, "tasks": ["3.5", "4.2"] },
    { "id": 10, "tasks": ["4.3"] },
    { "id": 11, "tasks": ["5"] },
    { "id": 12, "tasks": ["6.1"] },
    { "id": 13, "tasks": ["6.2", "6.4"] },
    { "id": 14, "tasks": ["6.3"] },
    { "id": 15, "tasks": ["7.1", "7.2", "7.3", "7.4", "7.5"] },
    { "id": 16, "tasks": ["8"] },
    { "id": 17, "tasks": ["9.1", "9.2"] },
    { "id": 18, "tasks": ["9.3"] },
    { "id": 19, "tasks": ["10"] },
    { "id": 20, "tasks": ["11.1"] }
  ]
}
```
