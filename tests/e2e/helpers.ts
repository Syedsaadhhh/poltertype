import { expect, type Locator, type Page } from '@playwright/test';

/** Inputs are always located by their stable IDs, never by accessible name. */
export const fullNameInput = (page: Page): Locator => page.locator('#full-name');
export const emailInput = (page: Page): Locator => page.locator('#email');

/** Labels are located by exact visible text inside the given container. */
export const label = (scope: Page | Locator, text: 'Full name' | 'Email address'): Locator =>
  scope.locator('label').filter({ hasText: new RegExp(`^${text}$`) });

export const previewLabel = (page: Page, text: 'Full name' | 'Email address'): Locator =>
  label(page.locator('#preview'), text);

export async function expectNeitherInputFocused(page: Page): Promise<void> {
  await expect(fullNameInput(page)).not.toBeFocused();
  await expect(emailInput(page)).not.toBeFocused();
}

/** Put focus on a Workbench control outside both fixture inputs. */
export async function focusNeutral(page: Page, control: Locator): Promise<void> {
  await control.focus();
  await expect(control).toBeFocused();
  await expectNeitherInputFocused(page);
}

/** Press Tab from the current position until `target` is focused. Keyboard only. */
export async function tabTo(page: Page, target: Locator, maxPresses = 40): Promise<void> {
  for (let i = 0; i < maxPresses; i++) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error(`Target was not reachable with ${maxPresses} Tab presses`);
}

/** Click a label from Neutral_Focus and assert the exact input that receives focus. */
export async function expectLabelFocuses(
  page: Page,
  neutral: Locator,
  labelLocator: Locator,
  expected: Locator,
): Promise<void> {
  await focusNeutral(page, neutral);
  await labelLocator.click();
  await expect(expected).toBeFocused();
}

/** Click a disconnected label from Neutral_Focus; neither fixture input may gain focus. */
export async function expectLabelFocusesNothing(page: Page, neutral: Locator, labelLocator: Locator): Promise<void> {
  await focusNeutral(page, neutral);
  await labelLocator.click();
  await expectNeitherInputFocused(page);
}

export const revealed = (page: Page): Locator => page.locator('#revealed li');
export const comparisonStatus = (page: Page, key: 'fullNameLabel' | 'emailLabel'): Locator =>
  page.locator(`#comparison tbody tr[data-label="${key}"] td`).last();
export const statusMessage = (page: Page): Locator => page.locator('#status');
export const button = (page: Page, name: string): Locator => page.getByRole('button', { name, exact: true });

export const STORAGE_KEY = 'poltertype:crossed-labels:v1';
export const MISMATCH_MESSAGE =
  'Displayed connections do not match the validated draft; save and download are blocked.';

export async function rawRecord(page: Page): Promise<string | null> {
  return page.evaluate((key) => window.localStorage.getItem(key), STORAGE_KEY);
}

/** Preview markup with every `for` value blanked, for "only `for` changed" comparisons. */
export async function previewMarkupWithoutFor(page: Page): Promise<string> {
  const html = await page.locator('#preview').innerHTML();
  return html.replace(/\sfor="[^"]*"/g, ' for=""');
}
