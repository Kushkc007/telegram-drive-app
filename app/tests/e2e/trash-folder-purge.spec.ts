import { expect, test } from '@playwright/test';
import { desktopFixture } from './desktop-fixture';

/** Deleting a parent folder costs one Telegram request per nested folder, so the
 * recycle bin has to explain a rate limit as a wait instead of leaking the raw
 * `FLOOD_WAIT_<seconds>` marker. The Telegram boundary is a controlled fixture;
 * real flood-wait behaviour still needs release acceptance on a real account.
 */
test('permanent folder deletion explains a Telegram rate limit in minutes', async ({ page }) => {
  await desktopFixture(page, {
    trashedFolders: [{ folder_id: 501, name: 'Parent folder' }],
    folderPurgeFloodWaitSeconds: 647,
  });
  await page.goto('/');

  await page.getByRole('complementary').getByRole('button', { name: 'Home', exact: true }).click();
  await page.getByRole('button', { name: /Trash/ }).first().click();

  await expect(page.getByText('Parent folder', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Delete permanently (all)', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Delete permanently', exact: true }).click();

  const alert = page.getByRole('alert');
  await expect(alert).toBeVisible();
  await expect(alert).toContainText('Wait about 11 minutes');
  await expect(alert).not.toContainText('FLOOD_WAIT');
});
