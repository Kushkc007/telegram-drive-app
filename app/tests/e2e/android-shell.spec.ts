import { expect, test, type Locator, type Page } from '@playwright/test';
import { desktopFixture } from './desktop-fixture';

// Android-only presentation layer: touch shell, 3 cards per row, bottom sheet.
// The desktop journeys keep the sidebar layout, so these assertions are
// platform specific.

async function ready(page: Page) {
  await page.goto('/');
  // Android renders the touch shell instead of the desktop sidebar/toolbars.
  await expect(page.getByTestId('android-shell')).toBeVisible({ timeout: 30_000 });
}

/** Counts tiles sharing the first row: the phone layout must show 3. */
async function tilesPerRow(tiles: Locator) {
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

test('the Android build uses bottom tabs, no sidebar and three cards per row', async ({ page }) => {
  await desktopFixture(page, { platform: 'android' });
  await ready(page);

  const nav = page.getByRole('navigation', { name: 'Main' });
  for (const label of ['Home', 'Drive', 'Vault', 'Settings']) {
    await expect(nav.getByRole('button', { name: label, exact: true })).toBeVisible();
  }
  // The desktop sidebar and toolbar must not be rendered on Android.
  await expect(page.getByRole('complementary')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Collapse Sidebar' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'New folder', exact: true })).toHaveCount(0);

  const typeTiles = page.getByTestId('android-type-grid').locator('> button');
  await expect(typeTiles.first()).toBeVisible();
  const types = await tilesPerRow(typeTiles);
  expect(types.total).toBe(5);
  expect(types.perFirstRow).toBe(3);
  expect(types.rows).toBe(2);

  const quickTiles = page.getByTestId('android-quick-grid').locator('> button');
  expect((await tilesPerRow(quickTiles)).perFirstRow).toBe(3);

  // Trash and Shared share the bottom two-column panel.
  const bottom = page.getByTestId('android-bottom-tiles');
  await expect(bottom.getByRole('button', { name: /Trash/ })).toBeVisible();
  await expect(bottom.getByRole('button', { name: /Shared/ })).toBeVisible();

  // Home has no folder grid on Android; folders live on the Drive tab.
  await expect(page.getByTestId('android-folder-grid')).toHaveCount(0);
});

test('the Android Drive tab lists folders with touch actions and upload controls', async ({ page }) => {
  await desktopFixture(page, { platform: 'android' });
  await ready(page);

  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Drive', exact: true }).click();

  // Upload works at the current level, and a new folder can be created here.
  await expect(page.getByRole('button', { name: 'File', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Folder', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'New', exact: true })).toBeVisible();

  // Walk back to the drive root through the breadcrumb (no sidebar on phones).
  const upButton = page.getByRole('button', { name: 'Up one folder' });
  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' });
  await breadcrumb.getByRole('button', { name: 'Home', exact: true }).click();
  await expect(breadcrumb.getByRole('button', { name: 'Home', exact: true })).toHaveAttribute('aria-current', 'location');
  await expect(upButton).toBeDisabled();

  const folderTiles = page.getByTestId('android-folder-grid').locator('> button');
  await expect(folderTiles.first()).toBeVisible();
  await expect(folderTiles.first()).toContainText('Photos');
  expect((await tilesPerRow(folderTiles)).perFirstRow).toBeGreaterThanOrEqual(1);

  // Tapping a folder selects it and shows the same actions as the desktop menu.
  await folderTiles.first().click();
  for (const label of ['Open', 'Download', 'Move', 'Copy', 'Share', 'Rename', 'Colour', 'Info', 'Delete']) {
    await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible();
  }

  // Press and hold opens the bottom sheet instead of a right-click menu.
  const box = await folderTiles.first().boundingBox();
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
});
