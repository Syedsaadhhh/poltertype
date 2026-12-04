import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';
import {
  button,
  emailInput,
  expectNeitherInputFocused,
  fullNameInput,
  label,
  rawRecord,
  statusMessage,
} from './helpers';

const TYPED_NAME = 'Ada Typed-Sample-9137';
const TYPED_EMAIL = 'typed-sample-9137@example.test';

declare global {
  interface Window {
    __downloadObjectUrls: number;
  }
}

test('downloaded file works from disk offline with JavaScript disabled', async ({ page, browser }, testInfo) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Reconnect labels' }).click();
  await expect(fullNameInput(page)).toHaveAccessibleName('Full name');

  // Values typed into the sample inputs must never reach the file.
  await fullNameInput(page).fill(TYPED_NAME);
  await emailInput(page).fill(TYPED_EMAIL);

  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download starter HTML' }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe('poltertype-signup-starter.html');
  const filePath = testInfo.outputPath('poltertype-signup-starter.html');
  await download.saveAs(filePath);

  // Checks on the saved bytes.
  const html = await readFile(filePath, 'utf8');
  expect(html.startsWith('<!doctype html>')).toBe(true);
  expect(html).toContain('<html lang="en">');
  expect(html).toContain('<meta charset="utf-8">');
  expect(html).toMatch(/<title>[^<]+<\/title>/);
  expect(html).toContain("Demo only; responses aren&#39;t collected.");
  expect(html).toContain('<label for="full-name">Full name</label>');
  expect(html).toContain('<label for="email">Email address</label>');
  expect(html).toContain('<input id="full-name" type="text">');
  expect(html).toContain('<input id="email" type="email">');
  expect(html).not.toMatch(/<script/i);
  expect(html).not.toMatch(/<form/i);
  expect(html).not.toMatch(/<button/i);
  expect(html).not.toMatch(/\son[a-z]+\s*=/i);
  expect(html).not.toMatch(/\s(action|formaction)\s*=/i);
  expect(html).not.toMatch(/type\s*=\s*"?(submit|image)/i);
  expect(html).not.toMatch(/\s(src|href|srcset|data|poster)\s*=/i);
  expect(html).not.toMatch(/@import|url\(/i);
  expect(html).not.toMatch(/\svalue\s*=/i);
  expect(html).not.toContain(TYPED_NAME);
  expect(html).not.toContain(TYPED_EMAIL);
  expect(html).not.toMatch(/localStorage|sessionStorage|indexedDB/);

  // Reopen the saved file from disk in a separate offline context with JavaScript disabled.
  const offline = await browser.newContext({ javaScriptEnabled: false, offline: true });
  try {
    const reopened = await offline.newPage();
    const fileUrl = pathToFileURL(filePath).href;
    const requests: string[] = [];
    reopened.on('request', (request) => requests.push(request.url()));
    await reopened.goto(fileUrl);

    await expect(reopened.locator('script, form, button, iframe, object, embed, link')).toHaveCount(0);
    await expect(reopened.getByText("Demo only; responses aren't collected.")).toBeVisible();
    await expect(fullNameInput(reopened)).toHaveAccessibleName('Full name');
    await expect(emailInput(reopened)).toHaveAccessibleName('Email address');
    await expect(fullNameInput(reopened)).toHaveValue('');
    await expect(emailInput(reopened)).toHaveValue('');

    // No buttons exist in the starter; clicking the heading clears focus to the body.
    const neutral = reopened.locator('h1');
    const neutralClick = async () => {
      await neutral.click();
      await expectNeitherInputFocused(reopened);
    };
    await neutralClick();
    await label(reopened, 'Full name').click();
    await expect(fullNameInput(reopened)).toBeFocused();
    await neutralClick();
    await label(reopened, 'Email address').click();
    await expect(emailInput(reopened)).toBeFocused();

    // Typing and pressing Enter has nowhere to submit to.
    await emailInput(reopened).fill('x@example.test');
    await emailInput(reopened).press('Enter');
    expect(reopened.url()).toBe(fileUrl);

    // The only request was the file itself: no external resources.
    expect(requests).toEqual([fileUrl]);
  } finally {
    await offline.close();
  }
});


test('broken drafts cannot download, including when a correct checkpoint exists', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => {
    Object.defineProperty(window, '__downloadObjectUrls', { value: 0, writable: true });
    const original = URL.createObjectURL;
    URL.createObjectURL = function (object) {
      window.__downloadObjectUrls++;
      return original.call(this, object);
    };
  });
  const createdUrls = () => page.evaluate(() => window.__downloadObjectUrls);

  // The authored original is consistent but broken. UI refuses export.
  await expect(button(page, 'Download starter HTML')).toBeDisabled();
  await expect(page.locator('#download-note')).toHaveText('Reconnect both labels to enable download');
  await button(page, 'Download starter HTML').evaluate((el: HTMLButtonElement) => {
    el.disabled = false;
  });
  await button(page, 'Download starter HTML').click();
  await expect(statusMessage(page)).toHaveText('Reconnect both labels to enable download');
  expect(await createdUrls()).toBe(0);

  // Create a correct checkpoint, then disconnect Email. A checkpoint cannot
  // substitute for the visible Draft when deciding what to export.
  await button(page, 'Reconnect labels').click();
  await button(page, 'Save draft').click();
  expect(JSON.parse((await rawRecord(page))!).checkpoint.map).toEqual({
    fullNameLabel: 'full-name',
    emailLabel: 'email',
  });
  await button(page, 'Disconnect Email label').click();
  await expect(button(page, 'Download starter HTML')).toBeDisabled();
  await expect(page.locator('#download-note')).toHaveText('Reconnect both labels to enable download');
  await button(page, 'Download starter HTML').evaluate((el: HTMLButtonElement) => {
    el.disabled = false;
  });
  await button(page, 'Download starter HTML').click();
  expect(await createdUrls()).toBe(0);

  // Restore makes the working Draft correct, but a subsequent unsaved
  // disconnect makes it broken and ineligible again.
  await button(page, 'Restore saved repair').click();
  await expect(button(page, 'Download starter HTML')).toBeEnabled();
  await button(page, 'Disconnect Email label').click();
  await expect(button(page, 'Download starter HTML')).toBeDisabled();
  await button(page, 'Download starter HTML').evaluate((el: HTMLButtonElement) => {
    el.disabled = false;
  });
  await button(page, 'Download starter HTML').click();
  expect(await createdUrls()).toBe(0);
});