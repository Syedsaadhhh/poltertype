# Poltertype Run 3 — release evidence

Run 3 strengthens the exact demonstrated proof, makes the existing Twin view readable at recording size, and prepares the source, static hosting, demo and submission package. It adds no product feature, fixture, scanner, runtime dependency, account, backend or deployment service beyond static GitHub Pages configuration.

## Clock and release scope

Pacific clock observed at start of execution: **2026-12-04 10:26:29 PST**. Official close: **2026-12-04 2:00 p.m. PST**.

The truthful pitch remains: “Poltertype makes invisible form bugs tangible: flip HTML order without moving the cards, watch the same label target a different input, then repair the IDs and keep both orders correct.” The source-order flip is an experiment, not a repair.

## Proof-gap closure

`tests/e2e/source-order.spec.ts` now uses the existing **Reveal connections** native button as neutral focus before every Street-label click whose focus transfer is asserted. The helper confirms the button itself is focused and neither retained Street input is focused before activating the real label. No application focus handler was added.

The same test now activates Billing-first source order, switches to Crossed Labels without pressing Exit, and returns. Assertions prove canonical Shipping-first DOM, inactive experiment state, preserved Billing unique ID, enabled Twin export, unchanged Crossed Labels draft and unchanged Crossed storage.

| Command | Exit | Observed result |
|---|---:|---|
| `npx.cmd playwright test tests/e2e/source-order.spec.ts` | **0** | **1 passed** in 12.5 s. |

OpenCode’s independent production rerun of the stronger neutral-focus and active-switch checks also passed. These changes close test coverage gaps; they do not claim an application defect.

## Recording frame correction

One small view-only rule in `src/twin.css` lets Twin use the available sheet width while its optional X-ray is closed. At 1440×900 with the real stage scrolled into view, the recording check observed:

- Repair button: y 267.7, height 40.4
- Flip button: y 401.9, height 36
- Shipping Street field: y 570.4, height 72
- Billing Street field: y 570.4, height 72

All are visible in the same viewport. Screenshot: `evidence/screenshots/run-3-framing-check.png`. No text-size reduction, fake split view, route or scripted focus was added. Narrow layout and reduced-motion rules remain in place.

## Release preparation

- `README.md`: audience, first click, experiment-versus-repair distinction, commands, Chromium evidence, static hosting, saved-data scope, offline starter note and limitations.
- `LICENSE`: MIT, Syed Saad, 2026.
- `THIRD_PARTY_NOTICES.md`: no distributed third-party runtime asset; public MDN and Ant Design issue links are references only.
- `.github/workflows/pages.yml`: current GitHub Pages custom-workflow path with `npm ci`, existing build command and `dist/` artifact.
- `submission/`: bounded Devpost copy, Kiro-use account, demo script, narration, captions and live release checklist.

GitHub’s official Pages documentation was checked for the custom Actions flow. The official action repositories reported current major releases `configure-pages@v6`, `upload-pages-artifact@v5` and `deploy-pages@v5`; those majors are pinned in the workflow. Vite retains `base: './'`.

A publishable-file scan covered project text while excluding dependencies, build/test output, screenshots/raw recordings and credentials outside the project. No configured private-key, GitHub token, cloud key or assignment-style secret pattern matched. Root `.kiro/specs/` and `.kiro/steering/` remain release files.

## Final local gates

| Gate | Exact command | Exit | Observed result |
|---|---|---:|---|
| Unit | `npm.cmd test` | **0** | **4 files, 219 tests passed** in 2.37 s. |
| Build | `npm.cmd run build` | **0** | `tsc --noEmit && vite build`; 17 modules; HTML 6.04 kB, CSS 12.63 kB, JS 28.33 kB. |
| Production Chromium | `npm.cmd run test:e2e:prod` | **0** | **25 tests passed** in 30.7 s against `vite preview`. |

## Finished demo media

`submission/demo.mp4` was recorded from the local production build in fresh Playwright contexts. Its 130-second timeline contains the real Twin source-order/repair interactions, Crossed Labels keyboard repair, genuine tracked Kiro spec/source/test files, and the real downloaded Twin starter reopened from disk. A recording-only cursor indicator marks actual click coordinates; native input focus rings remain the browser/app result.

Final `ffprobe` result: H.264 High Profile, 1920×1080, yuv420p; mono AAC at 48 kHz; duration **130.000 seconds**; size **6,203,311 bytes**. Captions render in a dedicated lower band, outside the 1440×900 app frame. Eight extracted frames were inspected across the required sequence. Audio technical checks observed mean −18.6 dB, peak −1.3 dB and expected shot-boundary pauses. Manual audible playback was not available in this agent session and is not claimed.

`submission/thumbnail.png` is a 1280×720 frame made from the real repaired Twin view. The local Microsoft David Desktop voice is disclosed in the upload copy. No music or third-party artwork is present.

## Git and public release

At the start of Run 3 the folder was not a Git repository and had no parent repository. `Syedsaadhhh/poltertype` was queried through authenticated GitHub CLI and did not exist. The local initial release commit, explicit publication approval, remote creation, Pages deployment and signed-out verification are tracked in `submission/RELEASE_CHECKLIST.md`.

## Demo and submission state

The finished H.264 demo is verified locally and uses genuine tracked Kiro specs/source because chat footage was not captured; no chat lookalike was created. Public video/app/repository URLs and Devpost state remain blocked on entrant authorization and are tracked in the release checklist.
