import { expect, test, type Locator, type Page } from '@playwright/test';
import { desktopFixture } from './desktop-fixture';

// Android presentation layer: colour cards, safe-area header, bottom tabs.
// Desktop keeps the sidebar tree, so these assertions are platform specific.

async function ready(page: Page) {
  await page.goto('/');
  await expect(page.getByTestId('android-shell')).toBeVisible({ timeout: 30_000 });
}

async function perFirstRow(tiles: Locator) {
  const boxes = await tiles.evaluateAll(elements => elements.map(element => {
    const rect = element.getBoundingClientRect();
    return { top: Math.round(rect.top) };
  }));
  const tops = [...new Set(boxes.map(box => box.top))];
  return {
    total: boxes.length,
    rows: tops.length,
    perFirstRow: boxes.filter(box => box.top === tops[0]).length,
  };
}

test('the Android home shows three cards per row with search only on home', async ({ page }) => {
  await desktopFixture(page, { platform: 'android' });
  await ready(page);

  const nav = page.getByRole('navigation', { name: 'Main' });
  for (const label of ['Home', 'Drive', 'Vault', 'Settings']) {
    await expect(nav.getByRole('button', { name: label, exact: true })).toBeVisible();
  }
  // No desktop chrome on Android.
  await expect(page.getByRole('complementary')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Collapse Sidebar' })).toHaveCount(0);

  // Search lives on the home page only.
  await expect(page.getByRole('searchbox')).toBeVisible();

  const categories = page.getByTestId('android-type-grid').locator('> button');
  const layout = await perFirstRow(categories);
  expect(layout.total).toBeGreaterThanOrEqual(6);
  expect(layout.perFirstRow).toBe(3);
  expect(layout.rows).toBeGreaterThanOrEqual(2);

  // Trash and Shared are quick-access chips, not a separate panel.
  const quick = page.getByTestId('android-quick-grid');
  await expect(quick.getByRole('button', { name: /Trash/ })).toBeVisible();
  await expect(quick.getByRole('button', { name: /Shared/ })).toBeVisible();

  // Uploads are available from home at the parent level.
  const shell = page.getByTestId('android-shell');
  await expect(shell.getByRole('button', { name: 'Upload file', exact: true })).toBeVisible();
  await expect(shell.getByRole('button', { name: 'Upload folder', exact: true })).toBeVisible();

  // Leaving home drops the search field.
  await nav.getByRole('button', { name: 'Drive', exact: true }).click();
  await expect(page.getByRole('searchbox')).toHaveCount(0);
});

test('the Android Drive root lists folders plus Saved Messages, not loose files', async ({ page }) => {
  await desktopFixture(page, { platform: 'android' });
  await ready(page);

  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Drive', exact: true }).click();

  const upButton = page.getByRole('button', { name: 'Up one folder' });
  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' });
  await breadcrumb.getByRole('button', { name: 'Home', exact: true }).click();

  const folders = page.getByTestId('android-folder-grid').locator('> button');
  await expect(folders.first()).toBeVisible();

  // The root files are reachable through their own Saved Messages entry.
  const savedMessages = folders.filter({ hasText: 'Saved Messages' });
  await expect(savedMessages).toHaveCount(1);
  await expect(folders.filter({ hasText: 'Photos' })).toHaveCount(1);

  // A folder keeps the same touch actions as the desktop context menu.
  const photos = folders.filter({ hasText: 'Photos' }).first();
  await photos.click();
  for (const label of ['Open', 'Download', 'Move', 'Copy', 'Share', 'Rename', 'Colour', 'Info', 'Delete']) {
    await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible();
  }

  // Press and hold opens the bottom sheet.
  const box = await photos.boundingBox();
  expect(box).not.toBeNull();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(700);
    await page.mouse.up();
    const sheet = page.getByRole('dialog').filter({ hasText: 'Download folder' });
    await expect(sheet).toBeVisible();
    await sheet.getByRole('button', { name: 'Open', exact: true }).click();
    await expect(sheet).toHaveCount(0);
  }

  // Inside a folder the files are listed and the breadcrumb goes back.
  await expect(breadcrumb.getByRole('button', { name: 'Photos', exact: true })).toHaveAttribute('aria-current', 'location');
  await expect(page.getByText('Holiday folder photo.jpg', { exact: true })).toBeVisible();
  await upButton.click();
  await expect(breadcrumb.getByRole('button', { name: 'Home', exact: true })).toHaveAttribute('aria-current', 'location');
  await expect(page.getByTestId('android-folder-grid')).toBeVisible();
});

test('the Android Settings tab is a phone list instead of the desktop modal', async ({ page }) => {
  await desktopFixture(page, { platform: 'android' });
  await ready(page);

  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Back up folder layout/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Restore folder layout/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Sign out/ })).toBeVisible();
});
