import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import {
  MISMATCH_MESSAGE,
  button,
  emailInput,
  fullNameInput,
  previewLabel,
  statusMessage,
  tabTo,
} from './helpers';

const shot = (name: string) => path.resolve('evidence', 'screenshots', 'run-2', name);

function collectConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test('Wiring X-ray follows live native endpoints through crossed, repaired and disconnected states', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors = collectConsoleErrors(page);
  await page.goto('./');

  // The first-viewport promise is real before X-ray is opened.
  await expect(page.getByText('Click Email address. See where it really goes.')).toBeVisible();
  await previewLabel(page, 'Email address').click();
  await expect(fullNameInput(page)).toBeFocused();

  await button(page, 'Reveal connections').click();
  await expect(page.getByRole('heading', { name: 'Wiring X-ray' })).toBeVisible();
  await expect(page.locator('#native-status-line')).toHaveText('Both labels exist. The wrong field still gets focus.');
  await expect(page.locator('.wire-card[data-connection="fullNameLabel"]')).toHaveAttribute('data-status', 'wrong');
  await expect(page.locator('.wire-card[data-connection="emailLabel"]')).toHaveAttribute('data-status', 'wrong');
  await expect(page.locator('.wire-card[data-connection="emailLabel"] .wire-card__actual')).toContainText(
    'Signup Full name (#full-name)',
  );
  await expect(page.locator('#wire-svg [data-connection][data-status="wrong"]')).toHaveCount(2);
  await expect(page.locator('#wire-svg [data-wire-bridge="true"]')).toHaveCount(1);
  await expect(page.locator('.label-evidence__row[data-input="full-name"] dd')).toHaveText(
    'Linked label text: Signup — “Email address”',
  );
  await expect(page.locator('.label-evidence__row[data-input="email"] dd')).toHaveText(
    'Linked label text: Signup — “Full name”',
  );
  await page.screenshot({ path: shot('crossed-xray-desktop.png'), fullPage: true });

  await button(page, 'Reconnect labels').click();
  await expect(page.locator('.wire-card[data-status="correct"]')).toHaveCount(2);
  await expect(page.locator('#wire-svg [data-status="correct"]')).toHaveCount(2);
  await expect(page.locator('#native-status-line')).toHaveText('The browser now resolves every label to its intended field.');
  await expect(page.locator('.label-evidence__row[data-input="full-name"] dd')).toContainText('“Full name”');
  await expect(page.locator('.label-evidence__row[data-input="email"] dd')).toContainText('“Email address”');
  await previewLabel(page, 'Email address').click();
  await expect(emailInput(page)).toBeFocused();
  await page.screenshot({ path: shot('repaired-xray-desktop.png'), fullPage: true });

  await button(page, 'Save draft').click();
  await button(page, 'Disconnect Email label').click();
  await expect(page.locator('.wire-card[data-connection="fullNameLabel"]')).toHaveAttribute('data-status', 'correct');
  await expect(page.locator('.wire-card[data-connection="emailLabel"]')).toHaveAttribute('data-status', 'open');
  await expect(page.locator('#wire-svg [data-connection="emailLabel"][data-status="open"]')).toHaveCount(1);
  await expect(page.locator('.label-evidence__row[data-input="email"] dd')).toHaveText('No linked label');
  await expect(page.locator('#native-status-line')).toHaveText('An open endpoint means the label has no native target.');
  await expect(page.locator('#comparison tr[data-label="emailLabel"]')).toContainText(/^Email address.*Regression:/);
  await expect(errors).toEqual([]);
});

test('unexpected live target shows a warning and withholds an authoritative wire', async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto('./');
  await button(page, 'Reconnect labels').click();
  await button(page, 'Reveal connections').click();
  await expect(page.locator('#wire-svg [data-connection]')).toHaveCount(2);

  await page.evaluate(() => {
    const foreign = document.createElement('input');
    foreign.id = 'foreign-xray-target';
    document.body.append(foreign);
    document.querySelector<HTMLLabelElement>('#preview label')!.htmlFor = foreign.id;
  });
  // Save's existing pre-action check refreshes the blocked UI without repairing the DOM.
  await button(page, 'Save draft').click();
  await expect(statusMessage(page)).toHaveText(MISMATCH_MESSAGE);
  await expect(page.locator('#xray-warning')).toContainText('Unexpected target for Signup Full name');
  await expect(page.locator('.wire-card[data-connection="fullNameLabel"]')).toHaveAttribute('data-status', 'unexpected');
  await expect(page.locator('#wire-svg [data-connection="fullNameLabel"]')).toHaveCount(0);
  await expect(page.locator('#wire-svg [data-connection="emailLabel"]')).toHaveCount(1);
  await expect(errors).toEqual([]);
});

test('Reveal is keyboard-operable and wire motion is static under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const reveal = button(page, 'Reveal connections');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await tabTo(page, reveal);
  await page.keyboard.press('Enter');
  await expect(reveal).toHaveAttribute('aria-expanded', 'true');
  const pathLocator = page.locator('#wire-svg .wire-route__path').first();
  await expect(pathLocator).toBeAttached();
  expect(await pathLocator.evaluate((element) => getComputedStyle(element).animationName)).toBe('none');
});

test('mobile and 320px reflow retain routing text without horizontal page overflow', async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await button(page, 'Reveal connections').click();
  await expect(page.locator('#wire-svg')).toBeHidden();
  await expect(page.locator('.wire-card')).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await page.screenshot({ path: shot('crossed-xray-mobile-390.png'), fullPage: true });

  await page.setViewportSize({ width: 320, height: 844 });
  await expect(page.locator('.wire-card')).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await page.screenshot({ path: shot('crossed-xray-reflow-320.png'), fullPage: true });
  await expect(errors).toEqual([]);
});
