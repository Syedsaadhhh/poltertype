import { expect, test } from '@playwright/test';
import { MISMATCH_MESSAGE, button, statusMessage } from './helpers';

type Counters = { writes: number; blobs: number; clicks: number };

declare global {
  interface Window {
    __poltertypeCounters: Counters;
  }
}

async function instrumentSideEffects(page: import('@playwright/test').Page): Promise<void> {
  await page.evaluate(() => {
    window.__poltertypeCounters = { writes: 0, blobs: 0, clicks: 0 };
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      window.__poltertypeCounters.writes++;
      return originalSetItem.call(this, key, value);
    };
    const originalCreate = URL.createObjectURL;
    URL.createObjectURL = function (object) {
      window.__poltertypeCounters.blobs++;
      return originalCreate.call(this, object);
    };
    const originalClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      window.__poltertypeCounters.clicks++;
      return originalClick.call(this);
    };
  });
}

async function counters(page: import('@playwright/test').Page): Promise<Counters> {
  return page.evaluate(() => window.__poltertypeCounters);
}

async function expectPreActionRefusal(page: import('@playwright/test').Page): Promise<void> {
  // Buttons were enabled before tampering. Save must re-read the live controls.
  await button(page, 'Save draft').click();
  await expect(statusMessage(page)).toHaveText(MISMATCH_MESSAGE);
  await expect(page.locator('#guard-message')).toHaveText(MISMATCH_MESSAGE);
  await expect(page.locator('#comparison-message')).toHaveText(MISMATCH_MESSAGE);
  await expect(button(page, 'Save draft')).toBeDisabled();
  await expect(button(page, 'Download starter HTML')).toBeDisabled();
  expect(await counters(page)).toEqual({ writes: 0, blobs: 0, clicks: 0 });

  // Force-enable only in the test to invoke Download's own pre-action check.
  await button(page, 'Download starter HTML').evaluate((el: HTMLButtonElement) => {
    el.disabled = false;
  });
  await button(page, 'Download starter HTML').click();
  await expect(statusMessage(page)).toHaveText(MISMATCH_MESSAGE);
  await expect(button(page, 'Download starter HTML')).toBeDisabled();
  expect(await counters(page)).toEqual({ writes: 0, blobs: 0, clicks: 0 });
}

test('live for-attribute tampering blocks save and download before any side effect', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Reconnect labels').click();
  await expect(button(page, 'Save draft')).toBeEnabled();
  await expect(button(page, 'Download starter HTML')).toBeEnabled();
  await instrumentSideEffects(page);

  // This target is a real input, but not one of the two actual fixture inputs.
  await page.evaluate(() => {
    const foreign = document.createElement('input');
    foreign.id = 'foreign-input';
    document.body.append(foreign);
    document.querySelector<HTMLLabelElement>('#preview label')!.htmlFor = 'foreign-input';
  });
  expect(await page.evaluate(() => document.querySelector<HTMLLabelElement>('#preview label')!.control?.id)).toBe('foreign-input');
  await expectPreActionRefusal(page);
});

test('a same-id foreign input fails the identity check and blocks both actions', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Reconnect labels').click();
  await instrumentSideEffects(page);

  await page.evaluate(() => {
    const impostor = document.createElement('input');
    impostor.id = 'full-name';
    impostor.dataset.testImpostor = 'true';
    document.body.prepend(impostor); // first in tree order for label[for=full-name]
  });
  expect(
    await page.evaluate(() => {
      const label = document.querySelector<HTMLLabelElement>('#preview label')!;
      return label.control?.getAttribute('data-test-impostor');
    }),
  ).toBe('true');
  await expectPreActionRefusal(page);
});
