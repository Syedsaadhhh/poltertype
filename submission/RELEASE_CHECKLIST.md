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
| Local Git repository / release commit | VERIFIED | `main` release HEAD `2a8c64f7e2a358ba18cf5f872181e3d2c9c53680` was pushed publicly before the documentation-only live-link update. |

## Public source and app

| Item | Status | URL / result |
|---|---|---|
| Target repository | VERIFIED | Public repository: https://github.com/Syedsaadhhh/poltertype |
| Publication approval | VERIFIED | Entrant directed Kiro to continue release and provide the verified live URL after the exact batch had been presented. |
| Public source repository | VERIFIED | Signed-out isolated Chromium reached https://github.com/Syedsaadhhh/poltertype at release HEAD `2a8c64f…`. |
| Recognizable open-source license on GitHub | VERIFIED | GitHub’s license API detects `MIT License`; `LICENSE` is visible publicly. |
| GitHub Pages deployment | VERIFIED | Actions run `47423741940` succeeded after Pages was enabled; live URL: https://syedsaadhhh.github.io/poltertype/ |
| Signed-out source/app checks | VERIFIED | Isolated Chromium passed initial duplicate targeting, source-order change, Shipping counterexample, unique-ID repair in both orders, Crossed repair, real download, offline/JavaScript-disabled starter, and public MIT/`.kiro` visibility. |
| Availability through Jan 29, 2027 1:00 p.m. PST | BLOCKED | Entrant must keep the submitted repository and app public through judging. |

## Demo video

| Item | Status | Path / result |
|---|---|---|
| Existing fallback MP4 | VERIFIED | `submission/demo.mp4` is preserved unchanged at 130.000 s, 1920×1080 H.264/AAC. SHA-256 `F68292D58E38B37D02C08C90CC0108EDCEBB858D3B3FE1B844714A59FE894CBF` matches `submission/.demo-work/demo-run3-fallback.mp4`. |
| Main judging demo | BLOCKED | Entrant is recording the main video with their own voice and genuine Kiro chat. Do not replace the fallback until the entrant’s recording passes duration, codec, audio, frame and playback checks. |
| Fallback narration/captions | VERIFIED | Existing synthetic narration and captions remain only with the fallback video. Further synthetic-narration work stopped at the entrant’s request. |
| Thumbnail | VERIFIED | Current fallback `submission/thumbnail.png` is 1280×720; update it only if the entrant selects a different final-video frame. |
| Fallback ffprobe | VERIFIED | H.264 video plus mono AAC audio at 48 kHz; duration is under 3:00. |
| Fallback visual frame inspection | VERIFIED | Earlier frame checks cover wrong focus, flip, repair, Crossed proof, Kiro files, downloaded file and final app; the entrant’s replacement requires its own checks. |
| Fallback audio technical inspection | VERIFIED | Audio stream is present; mean level −18.6 dB and peak −1.3 dB. |
| Manual audible playback | NOT RUN | Entrant must play the chosen final MP4 once before public upload. |
| Public YouTube upload approval | BLOCKED | Entrant must explicitly approve upload/publication. |
| Public YouTube playback | BLOCKED | A local MP4 is not the required link; URL absent. |

## Devpost

| Item | Status | Result |
|---|---|---|
| Local copy deck | VERIFIED | `submission/DEVPOST.md`; category is Costume Contest and tested repo/app URLs are inserted. |
| Required public repo/app/video links | BLOCKED | Repo and app are verified; public YouTube URL is still absent. |
| Live Devpost requirements and registration | VERIFIED | Devpost MCP reports submissions open and the entrant already registered; live required fields were inspected. |
| Existing Devpost draft | VERIFIED | Reused project `poltertype-the-ghost-is-the-wire` / submission `1334929`; no duplicate was created. Title, tagline, story, built-with tags, source link and live app link are populated. `submitted_at` remains null. |
| Personal/eligibility and survey answers | BLOCKED | Country, age/eligible-jurisdiction affirmations, 2025 registration, submitter type, AWS employment, learning and future-Kiro answers must come from the entrant. |
| Entrant rules/eligibility agreement | BLOCKED | Entrant must review and explicitly agree; it will not be checked by inference. |
| Final submission approval | BLOCKED | Entrant must explicitly approve final submission after the public video and all answers are reviewed. |
| Actual success confirmation | BLOCKED | Draft preparation is not final submission; `submitted_at` is null. |

## Personal details needed once

The entrant has been asked once for the remaining required values: country; age-of-majority and eligible-jurisdiction affirmations; Kiroween 2025 registration; submitter type; AWS employment; learning survey; future-Kiro-use survey; optional bonus choices; and explicit agreement to the official rules, Devpost terms and eligibility statement. Final submission authorization remains separate. No answer or bonus eligibility is inferred.

## Deadline discipline

Official close: Friday, December 4, 2026 at 2:00 p.m. PST. Target completion: 1:00 p.m. PST. After the deadline, do not modify the submitted repository, video or linked materials; continue later work in a separate copy.
