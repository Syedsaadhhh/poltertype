# Poltertype Run 1 — evidence record

All commands ran on Windows PowerShell from `E:\PolterType.krio` through `npm.cmd` / `npx.cmd`. PowerShell's execution policy blocks `npm.ps1`; it was not changed.

## Execution path

- The earlier Spec task runner (`spec-task-execution`) rejected three dispatch attempts with “child is not ready … mark this exact task as in_progress.” It did not execute a task. The approved plan was implemented by Kiro's native Default agent with file-writing tools and terminal commands. Checkmarks in `tasks.md` were applied only after the corresponding checks passed; they do not claim the Spec runner executed.
- Initial npm and Chromium probes were blocked by Kiro's command sandbox (`ENOTFOUND registry.npmjs.org`; Chrome crashpad `CreateNamedPipe: Access is denied`). After the user changed the sandbox configuration, `npm.cmd ping` returned `PONG 502ms`, dependencies installed, and Playwright Chromium launched successfully.
- No plain-HTML fallback was needed. The Vite + TypeScript + Playwright spike passed before persistence work began.

## Toolchain

Node: **v24.18.0**. One npm lockfile: `package-lock.json`.

| Tool | Installed | Compatibility result |
|---|---:|---|
| Vite | 7.3.8 | Node requirement `^20.19.0 || >=22.12.0`: PASS |
| Vitest | 4.1.12 | Node requirement includes `>=24`; Vite peer allows `^7`: PASS |
| TypeScript | 5.9.3 | PASS |
| @playwright/test | 1.65.2 | Node requirement `>=20`: PASS |
| Chromium headless shell | 159.0.8154.6 | Launch and `label.control` probe: PASS |
| cross-env | 10.1.0 | Node requirement `>=20`: PASS |

Latest registry majors had advanced to Vite 8, Vitest 5 and TypeScript 7. The approved design's compatible majors (Vite 7, Vitest 4, TypeScript 5) were retained. npm 11 held back esbuild's postinstall script; the platform binary was present through its optional dependency and an actual TypeScript transform succeeded, so the script was not approved.

## Spike-first result

**PASS.** `npx.cmd playwright test tests/e2e/native.spec.ts tests/e2e/export.spec.ts` → exit **0**, **2 passed**.

- The authored original gives `#email` the name “Full name” and `#full-name` the name “Email address”; label clicks from focus outside both inputs focus the exact crossed input.
- Reconnect was reached by Tab and activated with Enter. Afterwards both computed names and both native focus targets are correct; label copy, element order and unrelated Preview markup remain unchanged.
- A real browser download named `poltertype-signup-starter.html` was saved to disk. A separate context with `javaScriptEnabled: false` and `offline: true` reopened it over `file://` and rechecked both names and label clicks. The bytes contain no script, form, submit path, external dependency, storage API, input `value`, or values typed into the fixture.
- Fault checks (then reverted): breaking Reconnect made E1/E9 fail; swapping export `for` values made E9 fail. The restored sources passed.

## Resolved clock-rollback bug

`src/record.ts` still requires canonical ISO timestamps and an intended-pair checkpoint map, but no longer assumes wall-clock timestamps are monotonic. The replacement Vitest regression:

1. saves a correct checkpoint at `2026-12-04T11:00:00.000Z`;
2. moves the supplied clock backward and saves a disconnected draft at `2026-12-04T10:00:00.000Z`;
3. reloads the record successfully; and
4. restores the intended pair from the preserved checkpoint.

Focused command: `npm.cmd test -- --run tests/unit/storage.test.ts` → exit **0**, **82 passed**.

## Final gates

| Gate | Exact command | Exit | Observed result |
|---|---|---:|---|
| G1 — unit/state/storage/export/guard | `npm.cmd test` | **0** | **4 files, 219 tests passed** |
| TypeScript | `npm.cmd run typecheck` | **0** | `tsc --noEmit`, no diagnostics |
| G2 — development workbench | `npm.cmd run test:e2e` | **0** | **16 Playwright Chromium tests passed** in 25.9 s |
| G3 — production build | `npm.cmd run build` | **0** | `tsc --noEmit && vite build`; 13 modules; `dist/index.html` 2.80 kB, CSS 1.33 kB, JS 11.88 kB |
| G4 — production workbench | `npm.cmd run test:e2e:prod` | **0** | **16 Playwright Chromium tests passed** in 18.6 s against `vite preview` |

`dist/index.html` uses `./assets/...` for both JavaScript and CSS. The production bundle does **not** assume a root path.

The 16 browser tests cover E1–E11: native crossed/repaired names and focus; live Reveal updates; original-not-regression and “Correct, not saved yet”; disconnect regression; saved broken draft reload; restore; unsaved reload loss; four malformed/stale/different-fixture/invalid-checkpoint records left untouched; denied storage reads; failed first and later writes; export refusal with a checkpoint; real offline downloaded file; and pre-action refusal for a foreign target and a same-ID foreign element. Accessible-name assertions are automated semantic evidence, not screen-reader user testing.

## Manual checklist (M1)

| Check | Run / not run | Observed result |
|---|---|---|
| Visual browser inspection of focus outline | **NOT RUN manually** | Automated E1 keyboard traversal read the computed focused-button outline and passed at 3 CSS px; CSS defines `:focus-visible` at 3 px. |
| Scope disclosures | **NOT RUN manually** | Automated E1 found all three exact visible statements. |
| Chromium DevTools Accessibility pane | **NOT RUN** | Not claimed. |
| Screen-reader user testing | **NOT RUN** | Not claimed. |
| Required steering | **RUN** | `.kiro/steering/poltertype-guardrails.md` inspected and present with the four approved guardrails. |
| Optional Kiro hook | **NOT RUN — skipped** | Dropped as authorized; runtime regression detection is the Workbench comparison, not a hook. |

## Genuine trace: requirement → task → implementation → result

- **Requirements 5.9–5.12** require fresh live `label.control` identity checks immediately before Save and Download, with no write or file side effect after a mismatch.
- **Tasks 3.4, 6.3 and 7.5** specify the identity guard, pre-action ordering and test-only DOM tampering evidence.
- **Implementation:** `src/guard.ts` compares each live control with the actual Preview input object; `src/app.ts` runs that check as the first statement of both handlers and refreshes blocked state without repairing the tampered DOM.
- **Observed:** `guard.spec.ts` tampered a `for` to an outside input and inserted a same-ID foreign input. In both cases Save and Download were blocked with the exact mismatch message; spies observed **0 `setItem` calls, 0 object URLs and 0 anchor clicks**. Both cases passed in G2 and G4.

## Files to inspect for the independent hard test

- Durable core: `src/fixture.ts`, `src/validator.ts`, `src/state.ts`, `src/comparison.ts`, `src/guard.ts`, `src/record.ts`, `src/store.ts`, `src/exporter.ts`
- Plain view: `src/app.ts`, `src/main.ts`, `src/styles.css`, `index.html`
- Browser proof: `tests/e2e/native.spec.ts`, `regression.spec.ts`, `storage.spec.ts`, `export.spec.ts`, `guard.spec.ts`
- Exhaustive tables: `tests/unit/maps.ts`, `state.test.ts`, `storage.test.ts`, `starter.test.ts`, `guard.test.ts`
- Project/gates: `package.json`, `package-lock.json`, `vite.config.ts`, `playwright.config.ts`, `tsconfig.json`
- Required steering: `.kiro/steering/poltertype-guardrails.md`

## Remaining blockers and gaps

- No must-pass blocker remains.
- Manual visual inspection, DevTools Accessibility pane inspection and screen-reader user testing were not run and are not claimed.
- The optional test hook was skipped.
- This folder is not a Git repository (`git status` exit 128); no remote repository or release action was created.
