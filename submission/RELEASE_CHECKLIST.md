# Poltertype release checklist

Status meanings: **VERIFIED** = observed directly; **BLOCKED** = needs approval/input or an unavailable external result; **NOT RUN** = not attempted yet. Missing links are never treated as complete.

## Local release

| Item | Status | Evidence / exact result |
|---|---|---|
| Strengthened neutral-focus source-order test | VERIFIED | `npx.cmd playwright test tests/e2e/source-order.spec.ts` → exit 0, 1 passed. |
| Active-switch reset case | VERIFIED | Same focused run switches away while Billing-first is active, returns Shipping-first/inactive, keeps repaired Billing ID/export eligibility, and observes unchanged Crossed state/storage. |
| 1440×900 recording frame | VERIFIED | `evidence/screenshots/run-3-framing-check.png`; Flip, Repair and both Street label/input pairs are visible together. |
| Unit suite | VERIFIED | `npm.cmd test` → exit 0; 4 files, 219 tests passed in 2.37 s. |
| TypeScript + Vite build | VERIFIED | `npm.cmd run build` → exit 0; `tsc --noEmit`, Vite 17 modules, relative production assets. |
| Production Chromium suite | VERIFIED | `npm.cmd run test:e2e:prod` → exit 0; 25 tests passed in 30.7 s. |
| Publishable-file secret scan | VERIFIED | 49 project text files scanned; no configured private-key/token/password patterns matched. Dependencies, build/test output and credentials outside the project were excluded. |
| MIT license | VERIFIED | `LICENSE`, copyright 2026 Syed Saad. |
| Root `.kiro/` specs and steering included | VERIFIED | `.kiro/specs/` and `.kiro/steering/` are in the release inventory. |
| Local Git repository / release commit | VERIFIED | Git initialized on `main`; reviewed initial release commit `d5eb47b9333c5efa6ba1a5a4f93fbbd6478586ca`. |

## Public source and app

| Item | Status | URL / result |
|---|---|---|
| Target repository availability | VERIFIED | `Syedsaadhhh/poltertype` did not exist when queried through GitHub CLI. |
| Publication approval | BLOCKED | Entrant must explicitly approve creating the public repository, pushing the release commit and enabling GitHub Pages. |
| Public source repository | BLOCKED | URL not created or verified. |
| Recognizable open-source license on GitHub | BLOCKED | Local MIT file is ready; remote verification awaits publication. |
| GitHub Pages deployment | BLOCKED | Workflow prepared in `.github/workflows/pages.yml`; no deployment exists yet. |
| Signed-out source/app checks | BLOCKED | Await verified public URLs. Required checks: both repairs, source-order experiment and real downloaded starter. |
| Availability through Jan 29, 2027 1:00 p.m. PST | BLOCKED | Entrant must keep the submitted repository and app public through judging. |

## Demo video

| Item | Status | Path / result |
|---|---|---|
| Narration and captions | VERIFIED | `submission/narration.txt`, `submission/captions.srt`; narration is 290 words. Local Microsoft David Desktop synthetic voice is disclosed. |
| Genuine Kiro evidence | VERIFIED | Finished video shows real tracked spec, implementation and stronger test files; it explicitly discloses that chat footage was not captured. |
| Finished H.264 MP4 | VERIFIED | `submission/demo.mp4`; 130.000 s (2:10), 1920×1080 H.264 High/yuv420p, 6,203,311 bytes. |
| Thumbnail | VERIFIED | `submission/thumbnail.png`; 1280×720, built from the real repaired Twin frame. |
| ffprobe duration/codecs | VERIFIED | H.264 video plus mono AAC audio at 48 kHz; duration is under 3:00. |
| Required visual frame inspection | VERIFIED | Extracted frames at 0:05, 0:18, 0:38, 0:58, 1:10, 1:22, 1:43 and 2:02. Wrong focus, flip, repair, Crossed proof, Kiro files, downloaded file and final app are readable. Captions sit in a separate bottom band and do not cover the app. |
| Audio technical inspection | VERIFIED | Audio stream is present; mean level −18.6 dB, peak −1.3 dB, and expected shot-boundary pauses were detected. |
| Manual audible playback | NOT RUN | This agent session has no audio-monitoring channel; no claim of listening is made. Entrant should play the MP4 once before upload. |
| Public YouTube upload approval | BLOCKED | Entrant must explicitly approve upload/publication. |
| Public YouTube playback | BLOCKED | A local MP4 is not the required link; URL absent. |

## Devpost

| Item | Status | Result |
|---|---|---|
| Local copy deck | VERIFIED | `submission/DEVPOST.md`; category is Costume Contest and the opening claim is bounded. |
| Required public repo/app/video links | BLOCKED | No tested URLs yet. |
| Real Devpost field inspection | NOT RUN | Do not guess identity or eligibility fields. |
| Entrant rules/eligibility agreement | BLOCKED | Entrant must review and explicitly agree; it will not be checked by inference. |
| Final submission approval | BLOCKED | Entrant must explicitly approve final submission after links and form values are reviewed. |
| Actual success confirmation | BLOCKED | No form save or final submission has occurred. |

## Personal details needed once

Before final Devpost submission, the entrant must provide or personally confirm: the identity/profile details shown by Devpost, country/age and other eligibility answers, solo/team status as the form asks it, agreement to the official event rules, and final submission authorization. No bonus eligibility is inferred.

## Deadline discipline

Official close: Friday, December 4, 2026 at 2:00 p.m. PST. Target completion: 1:00 p.m. PST. After the deadline, do not modify the submitted repository, video or linked materials; continue later work in a separate copy.
