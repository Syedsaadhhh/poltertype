# How Kiro built Poltertype

Poltertype was built by Kiro’s native Default agent in three bounded runs. The tracked `.kiro/` directory is the primary record: requirements, design, tasks and steering are present in the public source rather than reconstructed for submission.

## Run 1: native core and proof

Kiro first wrote a requirements-first spec under `.kiro/specs/poltertype-core/`. Three attempts to dispatch the earlier Spec task runner were rejected because the child task state was not ready. The runner executed no task. After that rejection, Kiro’s native Default agent implemented the approved plan directly with file tools and PowerShell; the completed task checkboxes record verified work, not Spec-runner execution.

The build order deliberately proved the irreducible behavior first:

1. render real `label[for]` and `input[id]` relationships;
2. use keyboard-operable repair;
3. download a real standalone HTML file; and
4. reopen that file over `file://` in a separate offline, JavaScript-disabled Chromium context.

The requirements that protect release side effects are visible in `.kiro/specs/poltertype-core/requirements.md` (5.9–5.12). Their implementation is split between `src/guard.ts` and the first statements of the Save/Download handlers in `src/app.ts`. Browser tests tamper with a live `for` value and a same-ID foreign element, then prove that storage writes and downloads remain blocked.

Live browser checks also exposed a storage assumption that unit-only work could have missed. A correct checkpoint saved after a wall-clock rollback was being treated as invalid because timestamps appeared out of order. Kiro changed `src/record.ts` to validate canonical ISO timestamps without assuming monotonic wall time and added the focused regression in `tests/unit/storage.test.ts`. The full Run 1 record is `evidence/run-1.md`.

## Run 2: presentation and second authored proof

Before changing the UI, Kiro wrote `.kiro/specs/poltertype-run2-uiux/` and the bounded steering addendum `.kiro/steering/poltertype-run2-addendum.md`. The Crossed Labels IDs, storage key/schema, action names, checkpoint behavior and export contract stayed intact.

Kiro added the specimen-desk presentation and a live Wiring X-ray driven by mounted element references. `src/xray.ts` reads each label’s native `control` and each input’s `labels` collection. It explains the browser relationship but does not replace the existing save/download guard.

Twin IDs shipped only after its native focus/name behavior, Crossed Labels storage isolation and standalone offline export passed. `src/twin-ids.ts` retains the original label, input and section objects. Repair changes only Billing IDs and matching `for` values. The adapter never adds persistence and never reads or writes the Crossed Labels key.

## Source-order stress test

The later Run 2 addendum made the hidden mechanism visible without adding a third specimen. `TwinIdsSpecimen.flipHtmlOrder()` appends the retained Billing and Shipping sections in reverse order. Active-only CSS grid areas in `src/twin.css` keep Shipping left and Billing right. The same visible Billing label therefore changes native target while its card stays put.

This experiment is explicitly not the repair. With duplicate IDs, both Street labels resolve to the first matching Street input after the flip. Only **Repair duplicate IDs** creates unique Billing IDs and reconnects the labels. `exitStressTest()` restores canonical Shipping-first DOM order without reverting that valid repair. `tests/e2e/source-order.spec.ts` proves native focus in both orders and the downloaded Twin file is checked separately from disk.

## Run 3: stronger demonstrated proof and release

Run 3 tightened the exact path shown in the demo. Before every claimed Street-label transfer, the source-order test puts focus on an existing external native button and asserts that neither Street input is focused. It also switches away while Billing-first mode is still active, then returns and verifies canonical source order, inactive experiment state, preserved repair and unchanged Crossed Labels state/storage.

A small view-only Twin layout rule makes the Flip control, Repair action and both Street fields readable in one 1440×900 recording frame. Native focus behavior and narrow/reduced-motion rules remain unchanged.

Run 3 also added the public README, MIT license, notices, GitHub Pages workflow, submission copy, reproducible video assets and release evidence. Final command results and public verification state are recorded in `evidence/run-3.md` and `submission/RELEASE_CHECKLIST.md`.

## Tool and collaborator disclosure

- Kiro native Default agent: requirements/design/tasks, implementation, tests, evidence, release preparation and demo automation.
- Rejected Spec task runner: no task executed; it was not retried.
- OpenCode: external research, prompt coaching and independent QA, including independent reruns of the existing unit/build/production-browser gates and the stronger Run 3 checks.
- Optional Kiro hook: skipped.
- Not used: custom agents, Powers, MCP, Crew, property-based testing, or a claim that all Kiro client surfaces participated.

No incremental Git history is claimed for Runs 1 or 2. The folder was outside Git through those runs; Run 3 creates the first truthful release commit from the verified source snapshot.
