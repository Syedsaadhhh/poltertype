# Poltertype — The Ghost Is the Wire

Poltertype is a small browser lesson for people learning HTML forms. It makes two invisible `label[for]` / `input[id]` bugs visible through native browser behavior.

**Live app:** https://syedsaadhhh.github.io/poltertype/

**First click:** open **Specimen 02 — Twin IDs**, then click the visible **Billing Street** label. Shipping Street receives focus because both address groups reuse the same IDs.

## The two specimens

- **Twin IDs:** Shipping and Billing begin with duplicate `street` and `city` IDs. **Flip HTML order** deliberately changes only source order while CSS keeps the cards in place. The same visible label can then resolve to a different input. This flip is an experiment, not a repair. **Repair duplicate IDs** gives Billing unique IDs and reconnects its labels; both tested source orders then work.
- **Crossed Labels:** Full name and Email address begin with crossed `for` values. Reveal the live routes, reconnect the labels, optionally save a fixture definition and checkpoint on this device, and download the corrected starter.

Both previews use real labels and inputs. The app reads each mounted label’s native `control` reference. It does not script label activation or draw a fake focus state.

## Run locally

Requirements: Node.js 24 and npm.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the URL printed by Vite. The source `index.html` is the Vite entry point; opening that file directly through `file://` does **not** start the app.

The two downloaded starter files are different. They are complete standalone HTML documents, and the automated Chromium checks reopen them directly from disk with JavaScript disabled and the browser offline.

## Verify and build

```powershell
npm.cmd test
npm.cmd run typecheck
npm.cmd run test:e2e
npm.cmd run build
npm.cmd run test:e2e:prod
```

The recorded release evidence covers Chromium through Playwright. It does not claim testing in every browser, a whole-page accessibility audit, a screen-reader evaluation, or learning outcomes from user research.

## Static hosting

`npm.cmd run build` writes `dist/`. Vite uses `base: './'`, so generated asset references remain relative and the output can be served from a repository subpath. `.github/workflows/pages.yml` builds with `npm ci` plus the existing build command and deploys `dist/` through GitHub Pages.

## Saved data and downloads

- Crossed Labels uses local key `poltertype:crossed-labels:v1`, schema `1`.
- Stored data is limited to authored association maps, fixture/schema identifiers, checkpoint state and timestamps.
- Twin IDs is session-local and never reads or writes Crossed Labels storage.
- Values typed into sample inputs are never saved or exported.
- Exported starters contain no form submission path, script, storage access, external dependency or typed input value.

## Scope

Poltertype contains two authored examples with working HTML starters. It is not a general scanner, arbitrary-site repair tool, automated score, conformance evaluation or screen-reader test.

## Project evidence

- Kiro requirements, designs and task records: [`.kiro/specs/`](.kiro/specs/)
- Project steering: [`.kiro/steering/`](.kiro/steering/)
- Run evidence: [`evidence/`](evidence/)
- Kiro build narrative: [`submission/KIRO_USAGE.md`](submission/KIRO_USAGE.md)

## License and acknowledgements

Original project code and documentation are available under the [MIT License](LICENSE). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for dependency/asset scope and inspiration links.
