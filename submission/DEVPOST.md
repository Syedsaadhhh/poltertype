# Devpost copy deck

## Project title

Poltertype — The Ghost Is the Wire

## Category

Costume Contest

## One-line description

See a label change targets without moving the form—then repair the HTML and prove the fix survives.

## Short description

Poltertype makes invisible form bugs tangible. Two authored lessons let new web developers experience native HTML label routing, change the underlying `for`/`id` cause, and download a working standalone starter.

## Inspiration

Form documentation, linters and accessibility tools already explain or detect many mistakes. I wanted a smaller learning experience for a bug that is easy to miss when a form looks normal: a visible label can activate a different input because its HTML relationship is wrong.

The “haunting” is the browser’s real routing. There is no simulated focus and no invented score. The lesson turns that hidden relationship into something a learner can click, inspect and repair.

## What it does

Poltertype contains two authored specimens:

- **Twin IDs** starts with duplicate Shipping and Billing field IDs. Clicking Billing Street focuses Shipping Street. A deliberate **Flip HTML order** experiment reverses the retained card elements while CSS keeps their visible positions fixed, so the same label can target a different input without moving on screen. The duplicate IDs remain broken. **Repair duplicate IDs** gives Billing unique IDs and reconnects its labels; both labels then work in either tested order.
- **Crossed Labels** starts with Full name and Email address labels pointing to each other’s inputs. **Reveal connections** reads the mounted labels’ native `control` references. The learner reconnects them, can save the authored fixture state and one correct checkpoint locally, and can download a corrected starter.

Both downloads are complete standalone HTML files with no script, form submission path, external dependency, storage access or typed sample values. Automated Chromium tests reopen each downloaded file directly from disk with JavaScript disabled and the browser offline.

## How it was built

Kiro’s native Default agent built the app in three runs from requirements, design and task files tracked under `.kiro/`. The implementation is plain TypeScript and DOM APIs on Vite, with no runtime framework. Native `label[for]`, `input[id]`, `HTMLLabelElement.control` and `input.labels` provide the behavior and evidence.

Vitest checks the finite state, storage, guard and export rules. Playwright drives Chromium against both the development server and production Vite build, including native focus, source-order changes, storage isolation and real downloaded files.

OpenCode contributed external research, prompt coaching and independent QA. It did not build the product. The optional Kiro hook was skipped.

## Challenges

The central challenge was proving that the browser, rather than application script, moved focus. Tests neutralize focus before every claimed Street-label click and assert the exact retained input element that receives it. Another subtle bug appeared in checkpoint storage: wall-clock timestamps can move backward, so valid records could not rely on timestamp monotonicity. The parser now validates canonical timestamps without treating clock rollback as corruption.

For the source-order experiment, the app reorders the existing Shipping and Billing section objects. CSS grid areas preserve their visible positions only while the experiment is active. Switching specimens resets canonical Shipping-first DOM order without reverting a valid ID repair or touching Crossed Labels storage.

## Accomplishments

- The same visible Billing label demonstrably changes native target when only duplicate-ID source order changes.
- The unique-ID repair remains correct in both tested source orders.
- A second crossed-label example corroborates the same `for`/`id` mechanism.
- Both corrected starters are real standalone files tested from disk.
- The repository retains Kiro specs, steering, implementation evidence and reproducible commands.

## What I learned

A label relationship is small in markup but observable in several native surfaces: focus transfer, `label.control`, the input’s `labels` collection and its computed name. Element identity matters when IDs are duplicated; a selector that merely returns the expected string can hide the bug the lesson is trying to show.

## What’s next

After judging, possible follow-up work could explore more authored lessons or additional browser coverage. Those are future ideas, not current features. The submitted build remains two fixed examples rather than a general scanner or arbitrary-site repair tool.

## Testing instructions

1. Open the app and choose **Specimen 02 — Twin IDs**.
2. Click **Billing Street**. Shipping Street receives focus.
3. Click **Flip HTML order**, then click **Billing Street** again. Billing Street now receives focus while card positions stay fixed.
4. Click **Shipping Street**. It also resolves to Billing, proving the flip did not repair duplicate IDs.
5. Click **Repair duplicate IDs**. Click both Street labels, flip again, and repeat; each label now focuses its own field.
6. Download the Twin IDs starter and open it directly from disk.
7. Choose **Specimen 01 — Crossed Labels** for the shorter crossed-`for` example and its separate starter.

## Required links

- Source: https://github.com/Syedsaadhhh/poltertype
- Live app: https://syedsaadhhh.github.io/poltertype/
- Public YouTube demo: **[BLOCKED until the entrant’s recorded video is uploaded and signed-out playback is verified]**

## YouTube upload copy

**Title:** Poltertype — The Ghost Is the Wire | Kiroween 2026 Demo

**Description:**

Poltertype makes invisible HTML form bugs tangible. Watch a visible Billing label change native targets when only duplicate-ID source order changes, then repair the IDs and prove both labels work in either tested order. A second crossed-label specimen and real standalone HTML download corroborate the lesson.

Built with Kiro’s native Default agent from tracked requirements, design, tasks and steering. OpenCode contributed external research, prompt coaching and independent QA.

Category: Kiroween 2026 Costume Contest

Source: https://github.com/Syedsaadhhh/poltertype
Live app: https://syedsaadhhh.github.io/poltertype/

The main judging demo uses the entrant’s own voice and genuine Kiro chat. No music or third-party artwork is used.
