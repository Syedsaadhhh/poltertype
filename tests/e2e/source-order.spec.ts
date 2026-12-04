import path from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { button, emailInput, fullNameInput, previewLabel, rawRecord } from './helpers';

const switchTo = async (page: Page, id: 'crossed-labels' | 'twin-ids') => {
  await page.locator(`#specimen-selector [data-specimen="${id}"]`).click();
};
const group = (page: Page, name: 'shipping' | 'billing'): Locator =>
  page.locator(`#preview .address-card[data-group="${name}"]`);
const streetLabel = (scope: Locator): Locator => scope.locator('label').filter({ hasText: /^Street$/ });
const domOrder = (page: Page) =>
  page.locator('#preview .twin-groups').evaluate((root) =>
    Array.from(root.children).map((child) => (child as HTMLElement).dataset.group),
  );
const rect = async (locator: Locator) =>
  locator.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return { x: box.left + window.scrollX, y: box.top + window.scrollY };
  });
const expectStablePosition = (before: { x: number; y: number }, after: { x: number; y: number }) => {
  expect(Math.abs(before.x - after.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(before.y - after.y)).toBeLessThanOrEqual(1);
};

const screenshot = path.resolve('evidence', 'screenshots', 'run-2', 'source-order-stress-test.png');

test('Source order stress test changes the native duplicate target; repair survives both orders', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');
  const storageBefore = await rawRecord(page);
  await switchTo(page, 'twin-ids');

  const shipping = group(page, 'shipping');
  const billing = group(page, 'billing');
  const shippingStreet = shipping.locator('input').first();
  const billingStreet = billing.locator('input').first();
  const neutralControl = button(page, 'Reveal connections');
  const expectStreetLabelFocuses = async (labelLocator: Locator, expected: Locator) => {
    await neutralControl.focus();
    await expect(neutralControl).toBeFocused();
    await expect(shippingStreet).not.toBeFocused();
    await expect(billingStreet).not.toBeFocused();
    await labelLocator.click();
    await expect(expected).toBeFocused();
  };
  const shippingPosition = await rect(shipping);
  const billingPosition = await rect(billing);

  expect(await domOrder(page)).toEqual(['shipping', 'billing']);
  await expect(page.getByText('Source order stress test', { exact: true })).toBeVisible();
  await expect(page.locator('.source-order-lab__status')).toContainText('HTML order: Shipping first. Stress test inactive.');

  // Neutral focus, then the real Billing label resolves to the first matching Shipping input.
  await expectStreetLabelFocuses(streetLabel(billing), shippingStreet);

  // Keyboard activation reorders the existing card sections; the button keeps focus.
  const flip = button(page, 'Flip HTML order');
  await flip.focus();
  await page.keyboard.press('Space');
  await expect(flip).toBeFocused();
  expect(await domOrder(page)).toEqual(['billing', 'shipping']);
  expectStablePosition(shippingPosition, await rect(shipping));
  expectStablePosition(billingPosition, await rect(billing));
  await expect(page.locator('.source-order-lab__status')).toContainText(
    'HTML order: Billing first. Screen layout unchanged. Billing Street target: Billing Street. Shipping Street target: Billing Street.',
  );

  await expectStreetLabelFocuses(streetLabel(billing), billingStreet);
  await expectStreetLabelFocuses(streetLabel(shipping), billingStreet);
  await expect(button(page, 'Download Twin IDs starter HTML')).toBeDisabled();

  await button(page, 'Reveal connections').click();
  await expect(page.locator('.wire-card[data-connection="billingStreet"] .wire-card__actual')).toContainText(
    'Billing Street (#street)',
  );
  await expect(page.locator('.wire-card[data-connection="shippingStreet"] .wire-card__actual')).toContainText(
    'Billing Street (#street)',
  );
  await expect(page.locator('#wire-svg [data-connection]')).toHaveCount(0);
  await page.screenshot({ path: screenshot, fullPage: true });

  // Repair is the only repair action. It makes both source orders stable.
  await button(page, 'Repair duplicate IDs').click();
  expect(await page.locator('#preview input').evaluateAll((inputs) => new Set(inputs.map((input) => input.id)).size)).toBe(4);
  await expectStreetLabelFocuses(streetLabel(billing), billingStreet);
  await expectStreetLabelFocuses(streetLabel(shipping), shippingStreet);
  await expect(page.locator('.wire-card[data-connection="billingStreet"] .wire-card__actual')).toContainText(
    'Billing Street (#street-billing)',
  );
  await expect(button(page, 'Download Twin IDs starter HTML')).toBeEnabled();

  await flip.click(); // Shipping-first DOM while the stress test remains active.
  expect(await domOrder(page)).toEqual(['shipping', 'billing']);
  await expectStreetLabelFocuses(streetLabel(billing), billingStreet);
  await expectStreetLabelFocuses(streetLabel(shipping), shippingStreet);

  await flip.click(); // Return to Billing-first, then exit/reset canonically.
  expect(await domOrder(page)).toEqual(['billing', 'shipping']);
  const exit = button(page, 'Exit stress test');
  await exit.focus();
  await page.keyboard.press('Enter');
  await expect(exit).toBeFocused();
  expect(await domOrder(page)).toEqual(['shipping', 'billing']);
  await expect(billing.locator('input').first()).toHaveAttribute('id', 'street-billing');
  await expect(button(page, 'Download Twin IDs starter HTML')).toBeEnabled();

  // At mobile width, primary Repair/Reveal actions precede evidence and the document does not scroll sideways.
  await page.setViewportSize({ width: 390, height: 844 });
  await button(page, 'Reveal connections').click(); // close
  await button(page, 'Reveal connections').click(); // reopen
  const repairTop = await button(page, 'Repair duplicate IDs').evaluate((element) => element.getBoundingClientRect().top);
  const evidenceTop = await page.locator('#revealed-panel').evaluate((element) => element.getBoundingClientRect().top);
  expect(repairTop).toBeLessThan(evidenceTop);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

  // Switching away while Billing-first is active exits the experiment, retains repair,
  // and leaves the Crossed Labels draft/storage untouched.
  await flip.click();
  expect(await domOrder(page)).toEqual(['billing', 'shipping']);
  await expect(page.locator('.source-order-lab__status')).toContainText(
    'HTML order: Billing first. Screen layout unchanged.',
  );
  await expect(page.locator('.twin-specimen')).toHaveClass(/twin-specimen--stress-active/);

  await switchTo(page, 'crossed-labels');
  expect(await rawRecord(page)).toBe(storageBefore);
  await expect(previewLabel(page, 'Email address')).toHaveAttribute('for', 'full-name');
  await expect(fullNameInput(page)).toHaveAccessibleName('Email address');
  await expect(emailInput(page)).toHaveAccessibleName('Full name');
  await switchTo(page, 'twin-ids');
  expect(await domOrder(page)).toEqual(['shipping', 'billing']);
  await expect(page.locator('.source-order-lab__status')).toContainText(
    'HTML order: Shipping first. Stress test inactive.',
  );
  await expect(page.locator('.twin-specimen')).not.toHaveClass(/twin-specimen--stress-active/);
  await expect(flip).toHaveAttribute('aria-pressed', 'false');
  await expect(billing.locator('input').first()).toHaveAttribute('id', 'street-billing');
  await expect(button(page, 'Download Twin IDs starter HTML')).toBeEnabled();
  expect(await rawRecord(page)).toBe(storageBefore);
});
