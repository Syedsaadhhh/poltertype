# Design — Poltertype Run 2 UI/UX

## Architecture

Keep the deterministic Run 1 modules unchanged. Refactor only the DOM shell in `app.ts` and add three bounded modules:

- `xray.ts`: generic live-reference renderer. It consumes authored connection descriptors plus retained label/input objects, reads `label.control` and each input's native `labels` collection, emits text metadata, and draws an aria-hidden SVG overlay from current element rectangles. `ResizeObserver` plus window resize/requestAnimationFrame update geometry; state changes call it directly. No polling.
- `twin-ids.ts`: authored Twin IDs adapter with retained group/label/input references, two states (`original`, `repaired`), strict relationship/unique-ID export guard, and fixed-string standalone exporter.
- `specimens.ts`: two-entry presentation registry only. It does not generalize the Crossed Labels validator, store or exporter.

`app.ts` retains Crossed Labels state and event handlers. Switching detaches one specimen DOM and mounts the other into `#preview`; detached Cross refs remain in memory. Only Crossed Labels calls `store.load/save`. Reveal is shared. Twin exposes only Repair and its own Download.

## X-ray data flow

1. Read every mounted label's live `control`.
2. Compare by object identity against mounted specimen input objects.
3. Classify `correct`, `wrong`, `open` or `unexpected` using authored intended input references.
4. Read each mounted input's `labels` collection and preserve card/group context in text.
5. Update text immediately. Draw paths from label/input rectangles through the reserved wire lane. Crossing routes receive a bridge gap/arc; open routes terminate in a ring. Unexpected routes render no path.
6. At ≤700px hide the geometry SVG and retain compact endpoint/status cards.

Crossed Labels continues to use `guard.ts` for authoritative Save/Download gating; the X-ray is explanatory, not a second source of truth.

## Visual system

CSS custom properties implement the supplied paper/ink/slate/spectral/amber/danger palette, spacing and typography. Georgia, system sans and ui-monospace are the time-safe licensed fallback; custom fonts are cut before verification work. The form is paper; the X-ray is charcoal. Motion is a 220ms one-shot path trace and is removed for `prefers-reduced-motion`.

## Twin IDs

The adapter creates Shipping and Billing cards once. In original state both use `street` and `city`; native labels resolve to the first matching Shipping controls. Repair mutates only Billing IDs and matching `htmlFor` values. Export checks, immediately before Blob creation: all four IDs unique, every label's `control` is its intended retained input, and state is repaired. Output is fixed authored HTML with no form/script/value/external resource.

## Test strategy

- Preserve all Run 1 tests.
- Add `run2-xray.spec.ts`: live endpoints in crossed/repaired/disconnected states, linked-label evidence, unexpected target warning/no wire, keyboard/reduced motion, 1440/390/320 layouts, console capture and screenshots.
- If Twin ships, add `run2-twin.spec.ts`: duplicate native behavior, linked-label/no-label evidence, retained instances/repair/unique IDs, switch isolation/no storage write, real offline export and screenshot.
- Inspect screenshots once and make one fit/contrast/readability correction before final gates.
