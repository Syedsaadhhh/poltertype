# Poltertype Run 2 — local verified handoff

## Scope shipped

Run 2 ships **The Ghost Is the Wire** as one local specimen desk with two authored specimens:

- **Specimen 01 — Crossed Labels:** the verified Run 1 core remains intact: stable IDs/text/order, six original action names, storage key `poltertype:crossed-labels:v1`, schema 1, checkpoint/save/restore behavior, pre-action identity refusal and `poltertype-signup-starter.html`.
- **Specimen 02 — Twin IDs:** a session-local inspect → repair → export lesson. Shipping and Billing initially duplicate `street`/`city`; native Billing labels resolve to Shipping inputs. Repair changes only Billing IDs/`for` values to `street-billing`/`city-billing`; its standalone file is `poltertype-twin-ids-v1-starter.html`. It has no save/history system and performs no Crossed Labels storage I/O.
- **Inline Wiring X-ray:** live `label.control` object identity and each mounted input's native `labels` collection drive text and SVG. Correct/wrong/open/unexpected routes differ by text, line/end shape and color. Unexpected targets show a warning and no authoritative route. Geometry updates through explicit state renders, `ResizeObserver`, window resize and `requestAnimationFrame`; there is no polling.
- **Presentation:** archival paper/charcoal specimen desk, accession records 01/02, double rules, eyelet endpoints, one button system and a 220ms one-shot wire trace. Reduced motion renders static paths. At narrow widths the SVG is hidden while endpoint/status cards and routing text remain.

## Cut decisions

- **Custom fonts cut:** no font download or new package was allowed to compete with Twin proof and final gates. The shipped local stack is Georgia / system sans / ui-monospace, with no live font request and no font redistribution obligation.
- No optional scanner, score, Listen button, arbitrary HTML input, backend, analytics, deployment, video, publication or Run 3 work was added.
- Twin IDs was not cut because its native behavior, storage isolation and real offline export passed inside its bounded gate.

## Execution path

- Kiro Default's native file tools and PowerShell implemented the approved work. The previously rejected Spec runner was not retried and no Kiro internal metadata was edited.
- Before app changes, a concise Requirements → Design → Tasks spec was written to `.kiro/specs/poltertype-run2-uiux/`, referencing `poltertype-core`. `.kiro/steering/poltertype-run2-addendum.md` records the approved presentation and second-specimen scope.
- Work began at **08:36 Pacific** and final gates completed by **08:56 Pacific**, before the 11:00 coding stop.

## Verified baseline before Run 2

Combined baseline command ran the required commands in order:

| Command | Exit | Result |
|---|---:|---|
| `npm.cmd test` | 0 | 4 files, **219 tests passed** |
| `npm.cmd run build` | 0 | TypeScript + Vite production build, 13 modules |
| `npm.cmd run test:e2e` | 0 | **16 Run 1 Chromium tests passed** |

No baseline issue was hidden or weakened.

## Focused Run 2 proof

| Command | Exit | Result |
|---|---:|---|
| `npx.cmd playwright test tests/e2e/run2-xray.spec.ts` | 0 | **4 passed**: crossed/correct/open live endpoints, unexpected warning/no wire, keyboard + reduced motion, 1440/390/320 screenshots and no console errors |
| `npx.cmd playwright test tests/e2e/run2-twin.spec.ts` | 0 | **3 passed** after one test-only strict-locator correction: duplicate native target/name evidence, retained-instance repair + unique IDs, switch/storage isolation, real offline export |
| `npx.cmd playwright test tests/e2e/run2-demo.spec.ts` | 0 | **1 passed**: clean isolated opening and longer save/disconnect/restore/export rehearsal |

The initial Twin focused run had 2 passes and 1 failure because a Playwright strict locator matched both Shipping inputs. The fixture behavior was already correct; the assertion was narrowed to `.first()` / `.nth(1)`, then all 3 passed. No acceptance criterion was weakened.

## Final gates

| Gate | Exact command | Exit | Observed result |
|---|---|---:|---|
| G1 | `npm.cmd test` | **0** | **4 files, 219 tests passed** |
| G2 | `npm.cmd run typecheck` | **0** | `tsc --noEmit`, no diagnostics |
| G3 | `npm.cmd run test:e2e` | **0** | **24 Chromium tests passed** in 50.3 s |
| G4 | `npm.cmd run build` | **0** | 17 modules; HTML 5.85 kB, CSS 10.23 kB, JS 25.22 kB |
| G5 | `npm.cmd run test:e2e:prod` | **0** | **24 Chromium tests passed** against `vite preview` in 1.0 min |

The 24 browser tests retain all 16 Run 1 cases and add eight focused Run 2 cases. Both standalone downloads are saved as real files and reopened over `file://` in separate offline, JavaScript-disabled contexts. Production `dist/index.html` uses relative `./assets/...` paths.

## Screenshot evidence and inspection

Screenshots are local in `evidence/screenshots/run-2/`:

| File | Final dimensions | What it records |
|---|---:|---|
| `crossed-xray-desktop.png` | 1440×1466 | Crossed native form, live wrong routes, bridge marker and linked-label evidence |
| `repaired-xray-desktop.png` | 1440×1466 | Correct native routes and “Correct, not saved yet” state |
| `crossed-xray-mobile-390.png` | 390×2421 | Mobile controls and textual compact endpoints with SVG hidden |
| `crossed-xray-reflow-320.png` | 320×2665 | 320 CSS-pixel reflow with no page-level horizontal overflow |
| `twin-ids-xray.png` | 1440×1555 | Shipping/Billing duplicate-ID convergence and native `input.labels` evidence |

The screenshots were inspected. The dark X-ray evidence text was too small in the first capture, so wire-card, native-label evidence and technical-note sizes were increased once. The full development and production suites regenerated the final captures after that correction.

## Color checks

A local contrast calculation checked the flat pairs actually used for ordinary copy, controls and meaningful route/focus boundaries:

- ink/paper 14.64:1
- paper/slate 12.06:1
- spectral/slate 7.18:1
- amber/slate 4.88:1
- spectral-dark/paper 4.94:1
- danger/paper 4.82:1
- adjusted muted/paper-2 5.21:1
- paper-hi/spectral-dark 5.64:1

Wrong SVG routes were changed from amber-on-paper to danger-on-paper after inspection. These calculations are design checks, not a WCAG conformance claim.

## Genuine requirement → Kiro action → code → observed result

- **Requirement R2.4.2–R2.4.6:** Twin must reproduce duplicate-ID native targeting, repair only Billing IDs/labels, preserve Crossed state without storage I/O, and export only after live relationships and unique IDs pass.
- **Kiro action:** implemented the bounded adapter after the Crossed X-ray's four focused tests passed; kept the selector hidden until Twin's three focused proofs passed.
- **Code:** `src/twin-ids.ts` retains all four input/label objects, never calls `getElementById`, repairs only Billing, and rechecks `label.control`, `input.labels` and unique IDs immediately before building bytes. `src/app.ts` detaches/mounts one specimen at a time and leaves the Run 1 state/store untouched.
- **Observed:** in Chromium, Billing Street focused Shipping Street and Billing's input had an empty computed name in the original. Shipping Street had two linked native labels. After repair all four IDs were unique, every label focused its retained intended input, switching restored the unsaved Crossed draft with zero Twin storage writes, and the real Twin file reopened offline with four correct native names/focus targets.

## Clean-start demo rehearsal

`run2-demo.spec.ts` used a fresh isolated browser context and passed this exact sequence:

1. Click **Email address** → native focus moves to `#full-name`.
2. Click **Reveal connections** → two wrong live routes appear.
3. Press Tab to **Reconnect labels**, then Enter.
4. Click **Email address** again → native focus moves to `#email`.
5. Save the correct checkpoint.
6. Disconnect Email → open endpoint and regression reason.
7. Restore saved repair → native relationship returns, unsaved.
8. Download the real Crossed Labels starter.

Twin IDs remains a short second proof and is not needed in the opening sequence.

## Honest NOT RUN / remaining release blockers

- Chromium DevTools Accessibility pane inspection: **NOT RUN**.
- Screen-reader user testing: **NOT RUN** and not claimed.
- axe or another scanner: **NOT RUN** and no score is claimed.
- User research/usability study: **NOT RUN**.
- WCAG conformance evaluation: **NOT RUN** and not claimed.
- Custom font files/license packaging: **NOT RUN — cut in favor of proof and final gates**.
- Deployment, public submission, video recording, YouTube processing and Devpost work: **NOT RUN — reserved for Run 3**.
- This local folder remains outside Git; no remote or release action was created.

## Same Screen, Different Target — source-order stress test addendum

Completed at **09:50 Pacific**. Full detail: `evidence/run-2-source-order-addendum.md`.

- Twin IDs now includes an opt-in **Source order stress test**. **Flip HTML order** reorders the existing Shipping/Billing section objects while active-only grid areas keep Shipping left and Billing right. **Exit stress test** restores canonical Shipping-first DOM order without reverting a valid repair.
- The live status and group-qualified route cards name targets from real `label.control` object identity. With duplicate IDs, Billing Street focuses Shipping Street before the flip and Billing Street after it; Shipping Street then also targets Billing. Flip alone leaves export disabled.
- After **Repair duplicate IDs**, both Street labels focus their intended retained inputs in Billing-first and Shipping-first source order; export is enabled only after the existing live unique-ID/relationship guard passes.
- Twin's potentially ambiguous decorative SVG was removed. Crossed Labels retains its SVG; Twin uses native focus plus group-qualified route pairs.
- Reveal and current Repair/Reconnect controls now precede the long evidence and are visible inside the first 1440×900 viewport. The 390px flow places them before expanded evidence with no document overflow.
- Corrected disclosure: **“Crossed Labels is one of two authored lesson fixtures.”**

Final addendum gates: `npm.cmd test` → **219 passed, exit 0**; `npm.cmd run test:e2e` → **25 passed, exit 0**; `npm.cmd run build` → **exit 0**; `npm.cmd run test:e2e:prod` → **25 passed, exit 0**. All prior 24 browser cases remain.

Requirement → implementation → observed result: the requirement was to make source order alone change the native duplicate-ID destination while card positions stay fixed, then prove repair survives both orders. `TwinIdsSpecimen.flipHtmlOrder()` appends the retained sections in reverse; active-only CSS pins visual areas; `exitStressTest()` restores canonical order. Chromium observed the destination change with ≤1 CSS px card movement, then observed correct native focus for both labels in both orders after repair.

Screenshot inspected: `evidence/screenshots/run-2/source-order-stress-test.png` (1440×1499).
