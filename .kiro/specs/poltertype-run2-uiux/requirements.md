# Requirements — Poltertype Run 2 UI/UX

## Scope

Run 2 refines the verified `poltertype-core` into **The Ghost Is the Wire**, a one-route archival specimen desk. Crossed Labels remains the initial specimen and retains its Run 1 IDs, storage schema/key, six action names, persistence rules, mismatch guard and download. A bounded second authored specimen, Twin IDs, may ship only after its native behavior and real offline export pass. No arbitrary intake, scanner, backend, accounts, analytics, runtime AI, deployment, recording or Run 3 work.

## Must-pass requirements

### R2.1 — Preserve the verified core

1. Run 1's 219 unit tests and 16 Chromium cases SHALL retain the same or stronger assertions.
2. Crossed Labels SHALL keep `#full-name`, `#email`, label text/order, `poltertype:crossed-labels:v1`, schema 1 and `poltertype-signup-starter.html`.
3. Save, Disconnect, Restore and Download SHALL retain their verified behavior and pre-action identity refusal.

**Evidence:** baseline and final G1–G5; existing E1–E11.

### R2.2 — Inline Wiring X-ray

1. Crossed Labels SHALL be immediately usable in the first viewport with its native form visible.
2. Reveal connections SHALL toggle a titled **Wiring X-ray** alongside/below that same form, with no copied form or modal.
3. SVG wires SHALL be derived from live `label.control` references and mounted input object identity. Wrong, correct, open and unexpected states SHALL differ by text plus shape/endpoint, not color alone.
4. Text SHALL show current `for`, actual destination and linked-label text read from native `input.labels`; unexpected controls SHALL show a warning and no authoritative wire.
5. X-ray text SHALL update immediately after Draft changes; geometry SHALL update on reveal and resize without polling. Reduced motion SHALL be static.
6. Narrow layouts SHALL keep routing text and compact endpoints even when SVG wires are hidden.

**Evidence:** R2 Playwright X-ray tests, screenshots at 1440×900, 390×844 and 320px reflow.

### R2.3 — Specimen desk presentation

1. The workbench SHALL use one compact masthead, accession tags 01/02, warm paper, charcoal routing surface, tokens, deliberate spacing and one button system.
2. It SHALL use Georgia/system sans/ui-monospace fallback unless licensed local font files are added with their license texts.
3. Focus indicators and meaningful flat color pairs SHALL meet the supplied 3:1/4.5:1 thresholds; this SHALL NOT be described as WCAG conformance.
4. Motion SHALL be a one-time wire trace/reroute of 180–260ms and disabled under reduced motion. No loops, sound, parallax, perspective, jump scares or mascot.

**Evidence:** CSS/token inspection, keyboard/reduced-motion test, screenshots and local contrast calculation.

### R2.4 — Bounded Twin IDs specimen

1. IF Twin IDs ships, the selector SHALL mount only one native specimen at a time and preserve the in-memory Crossed Labels Draft without writing storage on switches.
2. Original Twin IDs SHALL render Shipping then Billing, each with Street and City; duplicate IDs `street`/`city` SHALL make Billing labels control Shipping inputs. References/group scoping SHALL replace `getElementById`.
3. Repair duplicate IDs SHALL rename only Billing inputs and their labels to `street-billing`/`city-billing`, preserving element instances, text, groups and order.
4. X-ray SHALL derive routes and `input.labels` evidence from live native references; broken routes converge on Shipping and Billing inputs report no linked labels.
5. Twin export SHALL be available only after live relationship and unique-ID checks pass, and SHALL create `poltertype-twin-ids-v1-starter.html` with no script, submit path, external dependency, storage or entered values.
6. Twin SHALL be session-local and SHALL never read or write the Run 1 storage key. No separate save/history UI.
7. IF native focus/name, switching isolation and offline export do not pass in the timebox, Twin SHALL be omitted from the selector and recorded as cut.

**Evidence:** Twin Playwright native/repair/switch/export tests and screenshot if shipped.

### R2.5 — Verification and handoff

1. Final gates SHALL run `npm.cmd test`, `npm.cmd run typecheck`, `npm.cmd run test:e2e`, `npm.cmd run build`, and `npm.cmd run test:e2e:prod` with real exit codes.
2. Playwright SHALL check desktop 1440×900, mobile 390×844, 320px reflow, reduced motion, console errors and real offline downloads.
3. `evidence/run-2.md` SHALL record shipped/cut scope, commands/results, screenshot paths, one requirement trace, clean-start demo and honest NOT RUN items.

**Evidence:** G1–G5, screenshot files and Run 2 evidence record.
