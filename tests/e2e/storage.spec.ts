import { expect, test } from '@playwright/test';
import {
  STORAGE_KEY,
  button,
  emailInput,
  fullNameInput,
  previewLabel,
  rawRecord,
  statusMessage,
} from './helpers';

const INTENDED = { fullNameLabel: 'full-name', emailLabel: 'email' };
const ORIGINAL = { fullNameLabel: 'email', emailLabel: 'full-name' };
const T0 = '2026-12-04T10:00:00.000Z';

function record(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: 1,
    fixtureId: 'crossed-labels-v1',
    savedDraft: INTENDED,
    savedTimestamp: T0,
    checkpoint: { map: INTENDED, timestamp: T0 },
    ...overrides,
  };
}

const recoveryCases: [string, string, RegExp][] = [
  ['malformed', '{"schemaVersion":1,', /malformed/i],
  ['wrong version', JSON.stringify(record({ schemaVersion: 2 })), /unsupported version/i],
  ['wrong fixture', JSON.stringify(record({ fixtureId: 'another-fixture' })), /different lesson fixture/i],
  [
    'checkpoint is not the intended pair',
    JSON.stringify(record({ checkpoint: { map: ORIGINAL, timestamp: T0 } })),
    /outside this lesson fixture's contract/i,
  ],
];

test.describe('invalid stored records', () => {
  for (const [name, text, message] of recoveryCases) {
    test(`${name} falls back visibly to the usable original and stays untouched`, async ({ page }) => {
      await page.goto('./');
      await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: STORAGE_KEY, value: text });
      await page.reload();

      await expect(statusMessage(page)).toContainText(message);
      await expect(statusMessage(page)).toContainText('showing the original lesson');
      await expect(emailInput(page)).toHaveAccessibleName('Full name');
      await expect(fullNameInput(page)).toHaveAccessibleName('Email address');
      await expect(button(page, 'Reconnect labels')).toBeEnabled();
      await expect(button(page, 'Reveal connections')).toBeEnabled();
      expect(await rawRecord(page)).toBe(text);
    });
  }
});

test('denied localStorage getter shows read recovery and leaves the session usable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('denied', 'SecurityError');
      },
    });
  });
  await page.goto('./');
  await expect(statusMessage(page)).toHaveText('Saved data could not be read; showing the original lesson.');

  await button(page, 'Reconnect labels').click();
  await expect(fullNameInput(page)).toHaveAccessibleName('Full name');
  await expect(emailInput(page)).toHaveAccessibleName('Email address');
  await expect(button(page, 'Download starter HTML')).toBeEnabled();
  const download = page.waitForEvent('download');
  await button(page, 'Download starter HTML').click();
  await download;
});

test('failed first save never claims success, leaves Restore disabled, and correct draft still downloads', async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Object.defineProperty(window, '__originalSetItem', { value: original });
    Storage.prototype.setItem = function () {
      throw new DOMException('blocked', 'QuotaExceededError');
    };
  });
  await page.goto('./');
  await button(page, 'Reconnect labels').click();
  await expect(button(page, 'Download starter HTML')).toBeEnabled();

  await button(page, 'Save draft').click();
  await expect(statusMessage(page)).toContainText('Draft was not saved');
  await expect(statusMessage(page)).not.toContainText('Draft saved');
  await expect(page.locator('#saved-at')).toHaveText('Not saved on this device');
  await expect(page.locator('#checkpoint-at')).toHaveText('None');
  await expect(button(page, 'Restore saved repair')).toBeDisabled();
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBeNull();

  // The in-memory correct draft remains operable and exportable.
  await expect(fullNameInput(page)).toHaveAccessibleName('Full name');
  await expect(emailInput(page)).toHaveAccessibleName('Email address');
  const download = page.waitForEvent('download');
  await button(page, 'Download starter HTML').click();
  expect((await download).suggestedFilename()).toBe('poltertype-signup-starter.html');
  await button(page, 'Disconnect Email label').click();
  await button(page, 'Reconnect labels').click();
  await expect(button(page, 'Download starter HTML')).toBeEnabled();
});

test('failed later save preserves the previous draft and checkpoint; Restore still repairs', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Reconnect labels').click();
  await button(page, 'Save draft').click();
  await expect(statusMessage(page)).toContainText('Draft saved');
  const priorText = (await rawRecord(page))!;
  const prior = JSON.parse(priorText);
  const priorSavedAt = prior.savedTimestamp;
  const priorCheckpointAt = prior.checkpoint.timestamp;

  await page.evaluate(() => {
    Storage.prototype.setItem = function () {
      throw new DOMException('blocked', 'QuotaExceededError');
    };
  });
  await button(page, 'Disconnect Email label').click();
  await button(page, 'Save draft').click();

  await expect(statusMessage(page)).toContainText('Draft was not saved');
  await expect(page.locator('#saved-at')).toHaveText(priorSavedAt);
  await expect(page.locator('#checkpoint-at')).toHaveText(priorCheckpointAt);
  await expect(button(page, 'Restore saved repair')).toBeEnabled();
  expect(await rawRecord(page)).toBe(priorText);
  await expect(emailInput(page)).not.toHaveAccessibleName('Email address');

  await button(page, 'Restore saved repair').click();
  await expect(statusMessage(page)).toHaveText('Restored from checkpoint; not saved yet');
  await expect(fullNameInput(page)).toHaveAccessibleName('Full name');
  await expect(emailInput(page)).toHaveAccessibleName('Email address');
  await expect(previewLabel(page, 'Email address')).toHaveAttribute('for', 'email');
  expect(await rawRecord(page)).toBe(priorText);
});
