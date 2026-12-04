import {
  DEMO_NOTE,
  FIELDS,
  INTENDED_MAP,
  STARTER_HEADING,
  STARTER_TITLE,
  mapsEqual,
  type AssociationMap,
} from './fixture';
import { validate } from './validator';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Builds the standalone starter document from the current validated Draft.
 * Returns null (no file) unless the Draft is exactly the intended pair.
 * Label text, input IDs, types and order come from FIELDS, the same
 * definitions the Preview renders from; `for` values come from the Draft.
 */
export function buildStarterHtml(draft: unknown): string | null {
  const checked = validate(draft);
  if (!checked.ok) return null;
  const map: AssociationMap = checked.value;
  if (!mapsEqual(map, INTENDED_MAP)) return null;

  const fields = FIELDS.map((f) => {
    const target = map[f.labelKey];
    // Only the intended map reaches here, so every target is an allowlisted ID.
    const forAttr = target === null ? '' : ` for="${escapeHtml(target)}"`;
    return [
      '      <div class="field">',
      `        <label${forAttr}>${escapeHtml(f.labelText)}</label>`,
      `        <input id="${escapeHtml(f.inputId)}" type="${escapeHtml(f.inputType)}">`,
      '      </div>',
    ].join('\n');
  }).join('\n');

  return [
    '<!doctype html>',
    '<html lang="en">',
    '  <head>',
    '    <meta charset="utf-8">',
    '    <meta name="viewport" content="width=device-width, initial-scale=1">',
    `    <title>${escapeHtml(STARTER_TITLE)}</title>`,
    '    <style>',
    '      body { font-family: system-ui, sans-serif; margin: 2rem; line-height: 1.5; }',
    '      .field { display: flex; flex-direction: column; gap: 0.25rem; margin-bottom: 1rem; max-width: 24rem; }',
    '      input { font: inherit; padding: 0.4rem; }',
    '      input:focus-visible { outline: 3px solid #1d4ed8; outline-offset: 2px; }',
    '    </style>',
    '  </head>',
    '  <body>',
    '    <main>',
    `      <h1>${escapeHtml(STARTER_HEADING)}</h1>`,
    `      <p>${escapeHtml(DEMO_NOTE)}</p>`,
    fields,
    '    </main>',
    '  </body>',
    '</html>',
    '',
  ].join('\n');
}

/** One Blob, one object URL, one anchor click. */
export function triggerDownload(html: string, filename: string): void {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.hidden = true;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  // Revoke after the browser has taken the download.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
