// The README's pictures, from the simulated Windows (made-up programs and vendors, no names).
//   npm run shots   ->  docs/screenshot-*.png and docs/demo-open-close.gif (needs ffmpeg)
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';
import { serve } from './server.mjs';

const OUT = fileURLToPath(new URL('../../docs/', import.meta.url));
const server = await serve();
const browser = await launch();

async function open(query, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2, locale: 'en-US', ...options });
  const page = await context.newPage();
  await page.goto(`${server.url}?picture&fast${query}`);
  await page.getByRole('heading', { name: 'Apps', exact: true }).waitFor();
  return { page, context };
}

async function shoot(name, query, steps = async () => {}) {
  const { page, context } = await open(query);
  await steps(page);
  await page.mouse.move(640, 700);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}screenshot-${name}.png` });
  await context.close();
  console.log(`docs/screenshot-${name}.png`);
}

/** The whole round at the speed of the simulation: opened, followed, closed, and what History has. */
async function film() {
  const dir = await mkdtemp(join(tmpdir(), 'stfd-film-'));
  const { page, context } = await open('', { deviceScaleFactor: 1 });
  let frame = 0;
  let going = true;
  const start = Date.now();
  // A picture every tenth of a second; when one is late, it stands for the ones that were missed.
  const camera = (async () => {
    while (going) {
      const picture = await page.screenshot();
      const due = Math.floor((Date.now() - start) / 100);
      while (frame <= due) {
        await writeFile(join(dir, `${String(frame++).padStart(4, '0')}.png`), picture);
      }
      await page.waitForTimeout(Math.max(0, start + frame * 100 - Date.now()));
    }
  })();
  const pause = () => page.waitForTimeout(1000);
  const list = page.getByRole('list', { name: 'Apps' });
  await pause();
  const button = page.getByRole('button', { name: 'Open Circuit Simulator 14' });
  await button.hover();
  await page.waitForTimeout(500);
  await button.click();
  await list.getByText('Closing the rest').first().waitFor();
  await list.getByText('Not open', { exact: true }).nth(1).waitFor();
  await pause();
  await page.getByRole('navigation').getByRole('button', { name: 'History' }).click();
  await pause();
  await page.getByRole('button', { name: 'Details' }).first().click();
  await page.waitForTimeout(2500);
  going = false;
  await camera;
  await context.close();
  const colors = 'split[a][b];[a]palettegen=max_colors=200:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle';
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '10', '-i', join(dir, '%04d.png'), '-vf', `scale=1000:-1:flags=lanczos,${colors}`, `${OUT}demo-open-close.gif`]);
  await rm(dir, { recursive: true });
  console.log(`docs/demo-open-close.gif, ${(frame / 10).toFixed(1)} s`);
}

const firstCard = (page) => page.locator('.app-card-main').first().click();
await Promise.all([
  shoot('main', '&scenario=closing'),
  shoot('app', '&scenario=closing', firstCard),
  shoot('add', '&theme=bugra-light', async (page) => {
    await page.getByRole('button', { name: 'Add app' }).click();
    await page.getByRole('button', { name: 'Choose folder' }).click();
    await page.getByText('Found 6 programs.').waitFor();
    await page.getByRole('button', { name: /^Next/ }).click();
    await page.getByRole('button', { name: /^Next/ }).click();
    await page.getByText('7 services, publisher Example Labs').waitFor();
  }),
  shoot('settings', '', async (page) => {
    await page.keyboard.press('Control+,');
    await page.getByRole('dialog').waitFor();
    await page.getByRole('heading', { name: 'Appearance' }).click();
  }),
]);
await film();
await browser.close();
server.close();
