# Run 2 addendum — Same Screen, Different Target

## Shipped

- Added an opt-in **Source order stress test** to the existing Twin IDs specimen. It reorders the retained Shipping/Billing `<section>` elements; it does not clone cards, mutate IDs during a flip, patch `label.control`, script input focus or add a specimen.
- Default and exit state are canonical Shipping → Billing DOM and visual order. While active, CSS grid areas pin Shipping left / Billing right as the DOM order reverses. The invoked native button keeps focus and no positive `tabindex` is used.
- The live `role="status"` names HTML order and both native Street destinations from actual `label.control` object identity. Flip alone leaves duplicate IDs and export disabled. Repair remains the only repair action.
- Repair survives Billing-first and Shipping-first DOM orders. Exiting or switching specimens restores canonical source order without reverting repair or reading/writing Crossed Labels storage.
- Twin no longer draws decorative SVG whose endpoint could look ambiguous. Its group-qualified live route cards and native input focus ring are the proof; Crossed Labels keeps its SVG.
- Primary Reveal/Reconnect/Repair controls now precede the native preview's long evidence and remain visible in the first 1440×900 viewport. At 390px they precede expanded X-ray evidence.
- Corrected the Crossed disclosure to **“Crossed Labels is one of two authored lesson fixtures.”** The other two scope disclosures remain unchanged.

## Focused browser proof

`tests/e2e/source-order.spec.ts` uses the real controls and group-scoped native labels:

1. Shipping-first DOM/visual order: Billing Street focuses Shipping Street.
2. Keyboard Space on **Flip HTML order**: actual DOM becomes Billing-first; both card document coordinates remain within 1 CSS px; the button retains focus.
3. With duplicate IDs, Billing Street and Shipping Street both focus Billing Street; live cards explicitly say `Billing Street (#street)`; export remains disabled.
4. **Repair duplicate IDs** makes all four IDs unique. Both Street labels focus their intended retained input in Billing-first and Shipping-first order; export becomes enabled.
5. Keyboard Enter on **Exit stress test** restores Shipping-first DOM, retains Billing's repaired ID and keeps the action focused.
6. At 390px the Repair action precedes X-ray evidence and the document has no sideways overflow.
7. Switching away and back restores canonical DOM, retains repair and leaves the Crossed draft/storage unchanged.

The focused test initially compared viewport-relative card coordinates after keyboard focus scrolled the page; it was corrected to compare document-space coordinates. A later focused run exposed that disabling Exit immediately after activation loses focus, so the native Exit control remains focusable and harmless while inactive. The final focused and full suites pass.

## Final gates

| Command | Exit | Result |
|---|---:|---|
| `npm.cmd test` | **0** | 4 files, **219 tests passed** |
| `npm.cmd run test:e2e` | **0** | **25 Chromium tests passed**; all prior 24 retained |
| `npm.cmd run build` | **0** | TypeScript + Vite; 17 modules; HTML 6.04 kB, CSS 12.49 kB, JS 28.33 kB |
| `npm.cmd run test:e2e:prod` | **0** | **25 Chromium tests passed** against production |

Completed at **09:50 Pacific**, before the 10:25 stop.

Screenshot: `evidence/screenshots/run-2/source-order-stress-test.png` (**1440×1499**), inspected. It shows Billing-first DOM state, unchanged Shipping-left/Billing-right card placement, group-qualified live destinations and the primary Repair action inside the first viewport.

## Requirement → Kiro implementation → observed result

- **Requirement:** the same Billing Street label must change native destination when only duplicate-ID source order changes, while the cards remain visually fixed; unique-ID repair must survive both orders.
- **Kiro implementation:** `TwinIdsSpecimen.flipHtmlOrder()` appends the existing group sections in reverse order; active-only CSS grid areas preserve card placement; the status and X-ray read retained native references; `exitStressTest()` restores canonical order without changing repair.
- **Observed:** Chromium focused Shipping Street before the flip and Billing Street after it. Shipping's duplicate label then also focused Billing. After repair, each label focused its intended input in both orders, export passed the existing live guard, and the offline starter remained canonical Shipping → Billing.

## Cut / not claimed

- No generalized wire router was added; Twin SVG was removed instead.
- No new route, dependency, fixture, persistence engine, editor, backend, score, audio, publication or Run 3 work.
- This does not claim general accessibility, assistive-technology compatibility, real-user learning or behavior of another product.
