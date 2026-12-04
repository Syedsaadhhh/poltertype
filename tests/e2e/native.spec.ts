import { expect, test } from '@playwright/test';
import {
  emailInput,
  expectLabelFocuses,
  fullNameInput,
  previewLabel,
  previewMarkupWithoutFor,
  revealed,
  tabTo,
} from './helpers';

const BUTTONS = [
  'Reveal connections',
  'Reconnect labels',
  'Disconnect Email label',
  'Save draft',
  'Restore saved repair',
  'Download starter HTML',
];

test('original labels cross focus and names; keyboard Reconnect fixes both', async ({ page }) => {
  await page.goto('./');
  const reveal = page.getByRole('button', { name: 'Reveal connections' });
  const reconnect = page.getByRole('button', { name: 'Reconnect labels' });
  const fullNameLabel = previewLabel(page, 'Full name');
  const emailLabel = previewLabel(page, 'Email address');

  // One screen: six named native buttons and the three scope statements.
  for (const name of BUTTONS) {
    await expect(page.getByRole('button', { name, exact: true })).toHaveJSProperty('tagName', 'BUTTON');
  }
  for (const text of [
    'Crossed Labels is one of two authored lesson fixtures.',
    'The downloaded starter does not collect responses.',
    'This check covers only the two supported label relationships.',
  ]) {
    await expect(page.getByText(text, { exact: true })).toBeVisible();
  }

  // Exactly two inputs, two visible labels, Full name first; IDs only on the Preview inputs.
  await expect(page.locator('#preview input')).toHaveCount(2);
  await expect(page.locator('#preview label')).toHaveText(['Full name', 'Email address']);
  await expect(page.locator('#preview input').first()).toHaveAttribute('id', 'full-name');
  await expect(page.locator('[id="full-name"], [id="email"]')).toHaveCount(2);
  await expect(fullNameInput(page)).toHaveAttribute('type', 'text');
  await expect(emailInput(page)).toHaveAttribute('type', 'email');
  for (const input of [fullNameInput(page), emailInput(page)]) {
    for (const attr of ['aria-label', 'aria-labelledby', 'title', 'placeholder']) {
      await expect(input).not.toHaveAttribute(attr);
    }
  }

  // Original: names and native focus are crossed.
  await expect(emailInput(page)).toHaveAccessibleName('Full name');
  await expect(fullNameInput(page)).toHaveAccessibleName('Email address');
  await expectLabelFocuses(page, reveal, fullNameLabel, emailInput(page));
  await expectLabelFocuses(page, reveal, emailLabel, fullNameInput(page));

  // Reveal connections reads the live label.control relationship.
  await reveal.click();
  await expect(reveal).toHaveAttribute('aria-expanded', 'true');
  await expect(revealed(page)).toHaveText([
    'Full name → Email address input (#email)',
    'Email address → Full name input (#full-name)',
  ]);

  const labelTextBefore = await page.locator('#preview label').allTextContents();
  const markupBefore = await previewMarkupWithoutFor(page);

  // Keyboard only: start from the top of the document, Tab to Reconnect, press Enter.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await tabTo(page, reconnect);
  const outline = await reconnect.evaluate((el) => {
    const s = getComputedStyle(el);
    return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
  });
  expect(outline.style).not.toBe('none');
  expect(outline.width).toBeGreaterThanOrEqual(2);
  await page.keyboard.press('Enter');

  // Revealed text updates in the DOM without further interaction.
  await expect(revealed(page)).toHaveText([
    'Full name → Full name input (#full-name)',
    'Email address → Email address input (#email)',
  ]);

  // Repaired: each input is named by its own label and each label focuses its own input.
  await expect(fullNameInput(page)).toHaveAccessibleName('Full name');
  await expect(emailInput(page)).toHaveAccessibleName('Email address');
  await expectLabelFocuses(page, reveal, fullNameLabel, fullNameInput(page));
  await expectLabelFocuses(page, reveal, emailLabel, emailInput(page));

  // Label copy, order, and all markup other than the two `for` values are unchanged.
  expect(await page.locator('#preview label').allTextContents()).toEqual(labelTextBefore);
  expect(await previewMarkupWithoutFor(page)).toBe(markupBefore);
});
