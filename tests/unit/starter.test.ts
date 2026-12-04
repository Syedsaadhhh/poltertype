// Feature: poltertype-core — U3: export eligibility and starter file contract (Property 8)
import { describe, expect, it } from 'vitest';
import { FIELDS, INTENDED_MAP, mapsEqual } from '../../src/fixture';
import { buildStarterHtml } from '../../src/exporter';
import { DUPLICATE_MAPS, VALID_MAPS, name } from './maps';

describe('Property 8: export eligibility and starter file contract', () => {
  const others = VALID_MAPS.filter((m) => !mapsEqual(m, INTENDED_MAP));

  it('has six non-intended valid maps', () => expect(others).toHaveLength(6));

  it.each(others.map((m) => [name(m), m] as const))('produces no file for %s', (_n, map) => {
    expect(buildStarterHtml(map)).toBeNull();
  });

  it.each([
    ...DUPLICATE_MAPS.map((m) => [name(m), m] as const),
    ['extra key', { ...INTENDED_MAP, extra: '<script>' }] as const,
    ['null', null] as const,
  ])('produces no file for invalid %s', (_n, map) => {
    expect(buildStarterHtml(map)).toBeNull();
  });

  const html = buildStarterHtml({ ...INTENDED_MAP })!;

  it('produces a complete document for the intended map', () => {
    expect(html).not.toBeNull();
    expect(html.startsWith('<!doctype html>\n<html lang="en">')).toBe(true);
    expect(html).toContain('<meta charset="utf-8">');
    expect(html).toMatch(/<title>[^<]+<\/title>/);
    expect(html).toContain('<p>Demo only; responses aren&#39;t collected.</p>');
    expect(html.trimEnd().endsWith('</html>')).toBe(true);
  });

  it('uses the shared field definitions in order with for values from the draft', () => {
    const fieldMarkup = [...html.matchAll(/<label for="([^"]+)">([^<]+)<\/label>\s*<input id="([^"]+)" type="([^"]+)">/g)];
    expect(fieldMarkup.map((m) => ({ for: m[1], text: m[2], id: m[3], type: m[4] }))).toEqual(
      FIELDS.map((f) => ({ for: INTENDED_MAP[f.labelKey], text: f.labelText, id: f.inputId, type: f.inputType })),
    );
    expect(html.match(/<input\b/g)).toHaveLength(2);
    expect(html.match(/<label\b/g)).toHaveLength(2);
  });

  it.each([
    ['script', /<script/i],
    ['form', /<form/i],
    ['button', /<button/i],
    ['inline handler', /\son[a-z]+\s*=/i],
    ['action/formaction', /\s(action|formaction)\s*=/i],
    ['submit input', /type="(submit|image)"/i],
    ['resource reference', /\s(src|href|srcset|data|poster)\s*=/i],
    ['CSS url or import', /url\(|@import/i],
    ['value attribute', /\svalue\s*=/i],
    ['aria-label/title/placeholder', /\s(aria-label|aria-labelledby|title|placeholder)\s*=/i],
    ['storage API', /localStorage|sessionStorage|indexedDB/],
  ])('contains no %s', (_n, pattern) => {
    expect(html).not.toMatch(pattern);
  });
});
