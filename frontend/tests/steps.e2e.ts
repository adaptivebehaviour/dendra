import { _electron as electron, expect, test, type ElectronApplication, type Page } from '@playwright/test';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Playwright compiles this file as CommonJS (the shell is not "type": "module", because Electron's sandboxed preload must be CJS).
const appDir = join(__dirname, '..');

type WithOpened = typeof globalThis & { opened?: string[] };

/** Starts the built app with a new workspace, `analysis`, whose start step holds a file and a folder. */
async function withWorkspace(body: (context: { app: ElectronApplication; page: Page; workspace: string }) => Promise<void>): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), 'dendra-e2e-'));
  try {
    const app = await electron.launch({
      // GitHub's Linux runners restrict unprivileged user namespaces, which Chromium's own process sandbox needs.
      args: [appDir, `--user-data-dir=${join(dir, 'userData')}`, ...(process.platform === 'linux' && process.env.CI ? ['--no-sandbox'] : [])],
      cwd: appDir,
      env: { ...process.env, ELECTRON_RENDERER_URL: '' },
    });
    const page = await app.firstWindow();
    // The folder picker answers with `dir`, and what the app would open in Windows is recorded instead.
    await app.evaluate(({ dialog, shell }, location) => {
      dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [location] })) as typeof dialog.showOpenDialog;
      const opened: string[] = ((globalThis as WithOpened).opened = []);
      shell.openPath = async (path) => {
        opened.push(path);
        return '';
      };
    }, dir);
    await page.getByRole('button', { name: 'New workspace' }).click();
    await page.getByRole('button', { name: 'Location' }).click();
    await page.getByLabel('Name').fill('analysis');
    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByTestId('step-0')).toHaveText('0 start');
    const workspace = join(dir, 'analysis');
    await writeFile(join(workspace, '0_start', 'data.csv'), 'a,b\n1,2\n');
    await mkdir(join(workspace, '0_start', 'notes'));
    await body({ app, page, workspace });
    await app.close();
  } finally {
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}

const opened = (app: ElectronApplication) => app.evaluate(() => (globalThis as WithOpened).opened ?? []);

const folders = async (workspace: string) => (await readdir(workspace)).filter((name) => name !== 'dendra.json').sort();

/** Right-clicks a step, chooses the option to create a step of this kind, and completes the dialog. */
async function create(page: Page, from: string, kind: 'sequential' | 'branching', name: string, copy: string[] = []): Promise<void> {
  await page.getByTestId(`step-${from}`).click({ button: 'right' });
  await expect(page.getByRole('menuitem')).toHaveCount(1);
  await page.getByTestId(`create-${kind}`).click();
  await page.getByTestId('name-input').fill(name);
  for (const item of copy) await page.getByLabel(item).check();
  await page.getByTestId('name-submit').click();
  await expect(page.getByTestId('name-input')).toHaveCount(0);
}

test.describe('dendra: steps', () => {
  test('a sequential step is created below its preceding step, with only the selected files copied', async () => {
    await withWorkspace(async ({ page, workspace }) => {
      await create(page, '0', 'sequential', 'import', ['data.csv']);
      await expect(page.getByTestId('step-1')).toHaveText('1 import');
      expect(await folders(workspace)).toEqual(['0_start', '1_import']);
      expect(await readdir(join(workspace, '1_import'))).toEqual(['data.csv']);
      expect(await readFile(join(workspace, '1_import', 'data.csv'), 'utf8')).toBe('a,b\n1,2\n');

      const [start, next] = [await page.getByTestId('step-0').boundingBox(), await page.getByTestId('step-1').boundingBox()];
      expect(next!.x).toBe(start!.x);
      expect(next!.y).toBeGreaterThan(start!.y + start!.height);
    });
  });

  test('two branching steps go on either side of their preceding step, and every step is 100px wide', async () => {
    await withWorkspace(async ({ page, workspace }) => {
      await create(page, '0', 'sequential', 'import');
      await create(page, '1', 'sequential', 'clean');
      await create(page, '1', 'branching', 'an alternative way of cleaning all of the data');
      await create(page, '1', 'branching', 'other');
      expect((await folders(workspace)).map((name) => name.split('_')[0])).toEqual(['0', '1', '1a.0', '1b.0', '2']);

      const box = async (number: string) => (await page.getByTestId(`step-${number}`).boundingBox())!;
      const [step, long, other, short] = [await box('1'), await box('1a.0'), await box('1b.0'), await box('2')];
      // The first branching step goes to the right or the left at random; the second goes to the other side.
      const [left, right] = long.x < other.x ? [long, other] : [other, long];
      expect(left.x + left.width).toBeLessThan(step.x);
      expect(right.x).toBeGreaterThan(step.x + step.width);
      for (const each of [step, long, other, short]) expect(each.width).toBe(100);
      // One line of text is the smallest height, and a long name stops at two lines.
      expect(short.height).toBe(32);
      expect(long.height).toBeGreaterThan(short.height);
      expect(long.height).toBeLessThan(short.height * 2);
    });
  });

  test('a name that is not valid is reported in the dialog, and cancelling makes no changes', async () => {
    await withWorkspace(async ({ page, workspace }) => {
      await page.getByTestId('step-0').click({ button: 'right' });
      await page.getByTestId('create-sequential').click();
      await page.getByTestId('name-input').fill('a:b');
      await page.getByTestId('name-submit').click();
      await expect(page.getByTestId('name-problem')).toBeVisible();
      await page.getByRole('button', { name: 'Cancel' }).click();
      await expect(page.getByTestId('name-input')).toHaveCount(0);
      expect(await folders(workspace)).toEqual(['0_start']);
    });
  });

  test('a click lists the files and folders in a step and opens the one chosen; a double click opens the step folder', async () => {
    await withWorkspace(async ({ app, page, workspace }) => {
      const contents = page.getByTestId('step-contents');
      await page.getByTestId('step-0').click();
      await expect(contents.getByRole('button')).toHaveText(['data.csv', 'notes\\']);
      await contents.getByRole('button', { name: 'data.csv' }).click();
      await expect.poll(() => opened(app)).toEqual([join(workspace, '0_start', 'data.csv')]);

      await page.getByTestId('step-0').dblclick();
      await expect.poll(async () => (await opened(app)).at(-1)).toBe(join(workspace, '0_start'));
    });
  });
});
