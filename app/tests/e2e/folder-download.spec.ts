import { expect, test, type Page } from '@playwright/test';
import { desktopFixture, nativeCalls } from './desktop-fixture';

// Folder downloads and the home dashboard tiles, driven through the shipped UI.
// Only the native/service boundary is simulated, so these journeys cover the
// queueing logic, not Telegram transfer or the Rust publication step.

async function ready(page: Page) {
  await page.goto('/');
  await expect(page.getByText('Holiday folder photo.jpg', { exact: true })).toBeVisible({ timeout: 30_000 });
}

/** The home dashboard card that owns one section title. */
const homeCard = (page: Page, title: string) => page.getByRole('heading', { name: title, exact: true }).locator('xpath=ancestor::section[1]');

/** The home dashboard folder grid only; sidebar and breadcrumb reuse some folder names. */
const folderTile = (page: Page, name: string) => homeCard(page, 'My folders').getByRole('button').filter({ hasText: name }).first();

/** Answer the destination confirmation and the filename-collision prompt. */
async function acceptDownloadPrompts(page: Page) {
  const confirm = page.getByRole('dialog', { name: /Confirmation/i }).or(page.getByRole('dialog').filter({ hasText: 'Confirm download' }));
  await expect(confirm.first()).toBeVisible({ timeout: 15_000 });
  await confirm.first().getByRole('button', { name: 'Download', exact: true }).click();
  const collision = page.getByRole('dialog').filter({ hasText: 'When a filename already exists' });
  await expect(collision).toBeVisible({ timeout: 15_000 });
  await collision.getByRole('button', { name: 'Continue download', exact: true }).click();
}

const queuedCounts = async (page: Page) => {
  const calls = await nativeCalls(page, 'cmd_transfer_enqueue_many');
  return calls.map((call: any) => call.args.requests.length);
};

const queuedPaths = async (page: Page) => {
  const calls = await nativeCalls(page, 'cmd_transfer_enqueue_many');
  return calls.flatMap((call: any) => call.args.requests.map((request: any) => request.savePath));
};

test('downloading a folder from the home dashboard queues its nested files', async ({ page }) => {
  await desktopFixture(page, { extraFolders: [{ id: 11, name: 'Trips', parent_id: 9 }] });
  await ready(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Home', exact: true }).click();

  await folderTile(page, 'Photos').click({ button: 'right' });
  await page.getByRole('button', { name: 'Download Folder', exact: true }).click();
  await acceptDownloadPrompts(page);

  await expect.poll(() => queuedCounts(page)).toEqual([2]);
  const paths = await queuedPaths(page);
  expect(paths.every((path: string) => path.startsWith('/synthetic/Library/'))).toBe(true);
});

test('a selection that includes a folder downloads the folder contents instead of nothing', async ({ page }) => {
  await desktopFixture(page, { extraFolders: [{ id: 11, name: 'Trips', parent_id: 9 }] });
  await ready(page);

  await page.getByRole('checkbox', { name: 'Select all' }).check();
  await page.getByRole('button', { name: 'Download', exact: true }).click();
  await acceptDownloadPrompts(page);

  await expect.poll(() => queuedCounts(page)).toEqual([2]);
});

test('right-clicking a nested folder offers a download that queues its files', async ({ page }) => {
  await desktopFixture(page, { extraFolders: [{ id: 11, name: 'Trips', parent_id: 9 }] });
  await ready(page);

  await page.getByText('Trips', { exact: true }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Download', exact: true }).or(page.getByRole('button', { name: 'Download', exact: true })).first().click();
  await acceptDownloadPrompts(page);

  await expect.poll(() => queuedCounts(page)).toEqual([1]);
});

test('the home dashboard keeps four folder tiles per row', async ({ page }) => {
  await desktopFixture(page, {
    extraFolders: [
      { id: 11, name: 'Trips', parent_id: null },
      { id: 12, name: 'Work', parent_id: null },
      { id: 13, name: 'Archive', parent_id: null },
      { id: 14, name: 'Family', parent_id: null },
    ],
  });
  await ready(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Home', exact: true }).click();

  const grid = homeCard(page, 'My folders').locator('div.grid').first();
  const tiles = grid.locator(':scope > button');
  // Saved Messages plus five named folders: four in the first row, two below.
  await expect(tiles).toHaveCount(6);
  const tracks = await tiles.first().evaluate(tile => getComputedStyle(tile.parentElement as HTMLElement).gridTemplateColumns.split(' ').filter(Boolean).length);
  expect(tracks).toBe(4);
  const tops = await tiles.evaluateAll(nodes => nodes.map(node => (node as HTMLElement).offsetTop));
  expect(new Set(tops.slice(0, 4)).size).toBe(1);
  expect(tops[4]).toBeGreaterThan(tops[0]);
  expect(tops[5]).toBe(tops[4]);
});

test('a home file-type tile opens the library filtered to that type', async ({ page }) => {
  await desktopFixture(page, { searchJourney: true });
  await ready(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Home', exact: true }).click();

  await page.locator('section').filter({ hasText: 'By file type' }).getByRole('button').filter({ hasText: 'Images' }).first().click();

  const hub = page.getByTestId('workspace-hub');
  await expect(hub).toBeVisible();
  await expect(hub.getByRole('combobox', { name: 'File type', exact: true })).toHaveValue('image');
});

test('a nested folder can be moved out to the top level', async ({ page }) => {
  await desktopFixture(page, { extraFolders: [{ id: 11, name: 'Trips', parent_id: 9 }] });
  await ready(page);

  await page.getByText('Trips', { exact: true }).click({ button: 'right' });
  await page.getByRole('button', { name: 'Move to Folder', exact: true }).click();
  const picker = page.getByRole('dialog', { name: /Move .Trips./ });
  await expect(picker).toBeVisible();
  await picker.getByRole('button', { name: 'Saved Messages', exact: true }).click();
  await picker.getByRole('button', { name: 'Move here', exact: true }).click();

  const calls = await nativeCalls(page, 'cmd_move_folder');
  expect(calls).toHaveLength(1);
  expect(calls[0].args).toEqual({ folderId: 11, newParentId: null });

  // The folder is now top level: it leaves the parent view and joins the sidebar.
  await expect(page.getByTestId('file-explorer').getByText('Trips', { exact: true })).toBeHidden();
  await expect(page.getByRole('complementary').getByText('Trips', { exact: true })).toBeVisible();
  await page.getByRole('complementary').getByRole('button', { name: 'Home', exact: true }).click();
  await expect(folderTile(page, 'Trips')).toBeVisible();
});
