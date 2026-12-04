import { expect, test } from '@playwright/test';
import { button, emailInput, fullNameInput, previewLabel, rawRecord } from './helpers';

test('clean-start Run 3 opening and longer Crossed Labels path rehearse in one isolated context', async ({ page }) => {
  await page.goto('./');
  expect(await rawRecord(page)).toBeNull();

  // Opening: click Email → wrong native focus → reveal → keyboard repair → click again → right focus.
  await previewLabel(page, 'Email address').click();
  await expect(fullNameInput(page)).toBeFocused();
  await button(page, 'Reveal connections').click();
  await expect(page.locator('#wire-svg [data-status="wrong"]')).toHaveCount(2);
  await page.keyboard.press('Tab');
  await expect(button(page, 'Reconnect labels')).toBeFocused();
  await page.keyboard.press('Enter');
  await previewLabel(page, 'Email address').click();
  await expect(emailInput(page)).toBeFocused();

  // Longer proof: save → disconnect → restore → real export.
  await button(page, 'Save draft').click();
  await button(page, 'Disconnect Email label').click();
  await expect(page.locator('.wire-card[data-connection="emailLabel"]')).toHaveAttribute('data-status', 'open');
  await button(page, 'Restore saved repair').click();
  await expect(emailInput(page)).toHaveAccessibleName('Email address');
  const downloadEvent = page.waitForEvent('download');
  await button(page, 'Download starter HTML').click();
  expect((await downloadEvent).suggestedFilename()).toBe('poltertype-signup-starter.html');
});
