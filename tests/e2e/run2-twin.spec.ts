import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { button, emailInput, fullNameInput, previewLabel, rawRecord } from './helpers';

declare global {
  interface Window {
    __storageCalls: { reads: number; writes: number };
  }
}

const switchTo = async (page: Page, id: 'crossed-labels' | 'twin-ids') => {
  await page.locator(`#specimen-selector [data-specimen="${id}"]`).evaluate((element: HTMLButtonElement) => element.click());
};

const group = (page: Page, name: 'shipping' | 'billing'): Locator =>
  page.locator(`#preview .address-card[data-group="${name}"]`);
const fieldLabel = (scope: Locator, text: 'Street' | 'City'): Locator =>
  scope.locator('label').filter({ hasText: new RegExp(`^${text}$`) });

const twinShot = path.resolve('evidence', 'screenshots', 'run-2', 'twin-ids-xray.png');

test('Twin IDs reproduces native duplicate targeting, then repairs retained elements and unique IDs', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && consoleErrors.push(message.text()));
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');
  await switchTo(page, 'twin-ids');

  const shipping = group(page, 'shipping');
  const billing = group(page, 'billing');
  await expect(page.locator('#preview .address-card')).toHaveCount(2);
  await expect(page.locator('#preview .address-card h3')).toHaveText(['Shipping address', 'Billing address']);
  await expect(shipping.locator('input').first()).toHaveAttribute('id', 'street');
  await expect(shipping.locator('input').nth(1)).toHaveAttribute('id', 'city');
  await expect(billing.locator('input').first()).toHaveAttribute('id', 'street');
  await expect(billing.locator('input').nth(1)).toHaveAttribute('id', 'city');

  const shippingStreet = shipping.locator('input').first();
  const shippingCity = shipping.locator('input').nth(1);
  const billingStreet = billing.locator('input').first();
  const billingCity = billing.locator('input').nth(1);
  await fieldLabel(billing, 'Street').click();
  await expect(shippingStreet).toBeFocused();
  await fieldLabel(billing, 'City').click();
  await expect(shippingCity).toBeFocused();
  await expect(billingStreet).toHaveAccessibleName('');
  await expect(billingCity).toHaveAccessibleName('');
  await expect(shippingStreet).toHaveAccessibleName('Street Street');
  expect(await shippingStreet.evaluate((input: HTMLInputElement) => input.labels?.length)).toBe(2);
  expect(await billingStreet.evaluate((input: HTMLInputElement) => input.labels?.length)).toBe(0);

  await button(page, 'Reveal connections').click();
  await expect(page.locator('.wire-card[data-connection="billingStreet"]')).toHaveAttribute('data-status', 'wrong');
  await expect(page.locator('.wire-card[data-connection="billingCity"]')).toHaveAttribute('data-status', 'wrong');
  await expect(page.locator('.label-evidence__row[data-input="shippingStreet"] dd')).toHaveText(
    'Linked label text: Shipping — “Street”; Billing — “Street”',
  );
  await expect(page.locator('.label-evidence__row[data-input="billingStreet"] dd')).toHaveText('No linked label');
  await expect(page.locator('#wire-svg')).toBeHidden();
  await expect(page.locator('#wire-svg [data-status="wrong"]')).toHaveCount(0);
  await page.screenshot({ path: twinShot, fullPage: true });

  const identities = await billing.locator('input').evaluateAll((inputs) => {
    inputs.forEach((input, index) => ((input as HTMLElement).dataset.instance = `billing-${index}`));
    return inputs.map((input) => (input as HTMLElement).dataset.instance);
  });
  const repair = button(page, 'Repair duplicate IDs');
  await repair.focus();
  await expect(repair).toBeFocused();
  await page.keyboard.press('Space');

  expect(await billing.locator('input').evaluateAll((inputs) => inputs.map((input) => (input as HTMLElement).dataset.instance))).toEqual(
    identities,
  );
  await expect(billing.locator('input').first()).toHaveAttribute('id', 'street-billing');
  await expect(billing.locator('input').nth(1)).toHaveAttribute('id', 'city-billing');
  await expect(fieldLabel(billing, 'Street')).toHaveAttribute('for', 'street-billing');
  await expect(fieldLabel(billing, 'City')).toHaveAttribute('for', 'city-billing');
  expect(await page.locator('#preview input').evaluateAll((inputs) => new Set(inputs.map((input) => input.id)).size)).toBe(4);
  await fieldLabel(billing, 'Street').click();
  await expect(billingStreet).toBeFocused();
  await expect(billingStreet).toHaveAccessibleName('Street');
  await expect(shippingStreet).toHaveAccessibleName('Street');
  await expect(page.locator('.wire-card[data-status="correct"]')).toHaveCount(4);
  await expect(button(page, 'Download Twin IDs starter HTML')).toBeEnabled();
  await expect(consoleErrors).toEqual([]);
});

test('switching preserves Crossed Labels working state and performs no Twin storage I/O', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Reconnect labels').click();
  await button(page, 'Save draft').click();
  await button(page, 'Disconnect Email label').click(); // unsaved working state
  const savedBefore = await rawRecord(page);

  await page.evaluate(() => {
    Object.defineProperty(window, '__storageCalls', { value: { reads: 0, writes: 0 } });
    const calls = window.__storageCalls;
    const get = Storage.prototype.getItem;
    const set = Storage.prototype.setItem;
    Storage.prototype.getItem = function (key) {
      calls.reads++;
      return get.call(this, key);
    };
    Storage.prototype.setItem = function (key, value) {
      calls.writes++;
      return set.call(this, key, value);
    };
  });

  await switchTo(page, 'twin-ids');
  await button(page, 'Repair duplicate IDs').click();
  await switchTo(page, 'crossed-labels');
  await expect(previewLabel(page, 'Email address')).not.toHaveAttribute('for');
  await expect(emailInput(page)).not.toHaveAccessibleName('Email address');
  await expect(fullNameInput(page)).toHaveAccessibleName('Full name');
  expect(await rawRecord(page)).toBe(savedBefore);
  expect(
    await page.evaluate(() => window.__storageCalls),
  ).toEqual({ reads: 1, writes: 0 }); // the one read is this test's rawRecord check, not Twin
});

test('Twin repaired starter downloads and works offline without JavaScript', async ({ page, browser }, testInfo) => {
  await page.goto('./');
  await switchTo(page, 'twin-ids');
  await button(page, 'Repair duplicate IDs').click();
  const shipping = group(page, 'shipping');
  const billing = group(page, 'billing');
  await shipping.locator('input').first().fill('Typed shipping value must not export');
  await billing.locator('input').first().fill('Typed billing value must not export');

  const downloadEvent = page.waitForEvent('download');
  await button(page, 'Download Twin IDs starter HTML').click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe('poltertype-twin-ids-v1-starter.html');
  const filePath = testInfo.outputPath('poltertype-twin-ids-v1-starter.html');
  await download.saveAs(filePath);
  const html = await readFile(filePath, 'utf8');
  expect(html).toContain('<label for="street-billing">Street</label>');
  expect(html).toContain('<input id="city-billing" type="text">');
  expect(html).not.toMatch(/<script|<form|\son[a-z]+=|\s(action|formaction|value|src|href)=/i);
  expect(html).not.toContain('Typed shipping value must not export');
  expect([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1])).toEqual([
    'street',
    'city',
    'street-billing',
    'city-billing',
  ]);

  const offline = await browser.newContext({ javaScriptEnabled: false, offline: true });
  try {
    const reopened = await offline.newPage();
    const fileUrl = pathToFileURL(filePath).href;
    const requests: string[] = [];
    reopened.on('request', (request) => requests.push(request.url()));
    await reopened.goto(fileUrl);
    const sections = reopened.locator('main section');
    await expect(sections).toHaveCount(2);
    const reopenedShipping = sections.first();
    const reopenedBilling = sections.nth(1);
    for (const [scope, ids] of [
      [reopenedShipping, ['street', 'city']],
      [reopenedBilling, ['street-billing', 'city-billing']],
    ] as const) {
      await expect(scope.locator('input').first()).toHaveAccessibleName('Street');
      await expect(scope.locator('input').nth(1)).toHaveAccessibleName('City');
      await fieldLabel(scope, 'Street').click();
      await expect(scope.locator(`#${ids[0]}`)).toBeFocused();
      await fieldLabel(scope, 'City').click();
      await expect(scope.locator(`#${ids[1]}`)).toBeFocused();
    }
    expect(requests).toEqual([fileUrl]);
  } finally {
    await offline.close();
  }
});
