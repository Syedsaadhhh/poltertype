import { expect, test } from '@playwright/test';
import {
  button,
  comparisonStatus,
  emailInput,
  expectLabelFocuses,
  expectLabelFocusesNothing,
  fullNameInput,
  previewLabel,
  rawRecord,
  revealed,
  statusMessage,
} from './helpers';

test('broken original without checkpoint is never called regression', async ({ page }) => {
  await page.goto('./');

  await expect(page.locator('#comparison')).toContainText('Crossed in the original lesson');
  await expect(page.locator('#comparison')).not.toContainText(/regression/i);
  await expect(button(page, 'Restore saved repair')).toBeDisabled();

  await button(page, 'Reconnect labels').click();
  await expect(comparisonStatus(page, 'fullNameLabel')).toHaveText('Correct, not saved yet');
  await expect(comparisonStatus(page, 'emailLabel')).toHaveText('Correct, not saved yet');
  await expect(page.locator('#comparison')).not.toContainText(/regression/i);
});

test('disconnect after saved repair flags only Email as regression', async ({ page }) => {
  await page.goto('./');
  const neutral = button(page, 'Reveal connections');

  await button(page, 'Reconnect labels').click();
  await button(page, 'Save draft').click();
  await expect(statusMessage(page)).toContainText('Draft saved');
  await expect(button(page, 'Restore saved repair')).toBeEnabled();

  await button(page, 'Reveal connections').click();
  await button(page, 'Disconnect Email label').click();

  // Full name stays natively wired. Email is genuinely disconnected.
  await expect(fullNameInput(page)).toHaveAccessibleName('Full name');
  await expect(emailInput(page)).not.toHaveAccessibleName('Email address');
  await expect(previewLabel(page, 'Email address')).not.toHaveAttribute('for');
  await expectLabelFocuses(page, neutral, previewLabel(page, 'Full name'), fullNameInput(page));
  await expectLabelFocusesNothing(page, neutral, previewLabel(page, 'Email address'));

  // Revealed text updates without another Reveal interaction.
  await expect(revealed(page)).toHaveText([
    'Full name → Full name input (#full-name)',
    'Email address → no target',
  ]);
  await expect(comparisonStatus(page, 'fullNameLabel')).toContainText(/still correct/i);
  await expect(comparisonStatus(page, 'fullNameLabel')).not.toContainText(/regression/i);
  await expect(comparisonStatus(page, 'emailLabel')).toContainText(/^Regression: the Email address label/);
  await expect(comparisonStatus(page, 'emailLabel')).toContainText('it now leads to no target');
});

test('saved broken draft and checkpoint survive reload; restore rewires both', async ({ page }) => {
  await page.goto('./');

  await button(page, 'Reconnect labels').click();
  await button(page, 'Save draft').click();
  const checkpointRecord = JSON.parse((await rawRecord(page))!);
  expect(checkpointRecord.checkpoint.map).toEqual({ fullNameLabel: 'full-name', emailLabel: 'email' });

  await button(page, 'Disconnect Email label').click();
  await button(page, 'Save draft').click();
  await expect(statusMessage(page)).toContainText('The earlier correct checkpoint was kept.');
  const brokenRecordText = (await rawRecord(page))!;
  const brokenRecord = JSON.parse(brokenRecordText);
  expect(brokenRecord.savedDraft).toEqual({ fullNameLabel: 'full-name', emailLabel: null });
  expect(brokenRecord.checkpoint).toEqual(checkpointRecord.checkpoint);

  await page.reload();
  await expect(statusMessage(page)).toContainText('Loaded the draft saved');
  await expect(fullNameInput(page)).toHaveAccessibleName('Full name');
  await expect(emailInput(page)).not.toHaveAccessibleName('Email address');
  await expect(previewLabel(page, 'Email address')).not.toHaveAttribute('for');
  await expect(button(page, 'Download starter HTML')).toBeDisabled();

  // Reveal after load reflects the loaded broken draft.
  await button(page, 'Reveal connections').click();
  await expect(revealed(page)).toHaveText([
    'Full name → Full name input (#full-name)',
    'Email address → no target',
  ]);
  await expect(comparisonStatus(page, 'emailLabel')).toContainText(/^Regression:/);

  await button(page, 'Restore saved repair').click();
  await expect(statusMessage(page)).toHaveText('Restored from checkpoint; not saved yet');
  await expect(revealed(page)).toHaveText([
    'Full name → Full name input (#full-name)',
    'Email address → Email address input (#email)',
  ]);
  await expect(fullNameInput(page)).toHaveAccessibleName('Full name');
  await expect(emailInput(page)).toHaveAccessibleName('Email address');
  await expectLabelFocuses(page, button(page, 'Reveal connections'), previewLabel(page, 'Full name'), fullNameInput(page));
  await expectLabelFocuses(page, button(page, 'Reveal connections'), previewLabel(page, 'Email address'), emailInput(page));
  await expect(button(page, 'Download starter HTML')).toBeEnabled();

  // Restore changes only the working draft; it does not silently save.
  expect(await rawRecord(page)).toBe(brokenRecordText);
});

test('unsaved edit does not survive reload', async ({ page }) => {
  await page.goto('./');
  await button(page, 'Reconnect labels').click();
  await button(page, 'Save draft').click();
  const saved = await rawRecord(page);

  await button(page, 'Disconnect Email label').click();
  await expect(emailInput(page)).not.toHaveAccessibleName('Email address');
  expect(await rawRecord(page)).toBe(saved);

  await page.reload();
  await expect(fullNameInput(page)).toHaveAccessibleName('Full name');
  await expect(emailInput(page)).toHaveAccessibleName('Email address');
  await expect(previewLabel(page, 'Email address')).toHaveAttribute('for', 'email');
  expect(await rawRecord(page)).toBe(saved);
});
