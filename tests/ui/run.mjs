// The built interface in Chromium against the simulated Windows (src/api/mock.ts): every view opens
// without an error, an app is added in four steps, an opened app is followed until what it left is
// closed, and the rules of desktopUI hold where a browser can see them: the title bar's order and
// sizes, its buttons, Settings, the command search, undo, the states of an update, every theme, and
// no sideways scroll down to 1280x720 at 150 %. What only Windows can show is in
// tests/windows/window.ps1.
//   npm run test:ui   (builds first; CHROMIUM_PATH picks a browser when Playwright finds none)
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { launch } from './browser.mjs';
import { serve } from './server.mjs';

let server;
let browser;

before(async () => {
  server = await serve();
  browser = await launch();
});
after(async () => {
  await browser?.close();
  server?.close();
});

/** Each test has a browser context of its own, so a few run side by side. */
const tests = [];
const test = (name, run) => tests.push([name, run]);

async function open({ scenario, update, width = 1280, height = 800, locale = 'en-US' } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, locale, colorScheme: 'dark' });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`);
  });
  await page.goto(`${server.url}?fast${scenario ? `&scenario=${scenario}` : ''}${update ? `&update=${update}` : ''}`);
  await page.getByRole('heading', { name: /^(Apps|Uygulamalar)$/ }).waitFor();
  return { page, context, problems };
}

const nav = (page, name) => page.getByRole('navigation').getByRole('button', { name: new RegExp(`^${name}`) }).click();
const settingsWindow = (page) => page.getByRole('dialog', { name: /^(Settings|Ayarlar)$/ });
const closed = (page) => page.evaluate(() => window.__stfdClosed ?? null);
const box = async (locator) => {
  const b = await locator.boundingBox();
  return { ...b, right: b.x + b.width };
};
const card = (page, name) => page.getByRole('list', { name: 'Apps' }).getByRole('button', { name: new RegExp(`^${name}`) });

test('every view opens without an error', async () => {
  const { page, context, problems } = await open();
  await card(page, 'Circuit Simulator 14').click();
  await page.getByRole('heading', { name: 'Circuit Simulator 14', exact: true }).waitFor();
  await page.getByRole('heading', { name: 'Services' }).waitFor();
  for (const [name, heading] of [
    ['History', 'History'],
    ['Apps', 'Apps'],
  ]) {
    await nav(page, name);
    await page.getByRole('heading', { name: heading, exact: true }).waitFor();
  }
  await page.getByRole('button', { name: 'Add app' }).click();
  await page.getByRole('heading', { name: 'Add an app' }).waitFor();
  assert.deepEqual(problems, []);
  await context.close();
});

test('an app is added in four steps, with its services found in its folder', async () => {
  const { page, context, problems } = await open({ scenario: 'empty' });
  await page.getByRole('heading', { name: 'No apps yet' }).waitFor();
  await page.getByRole('button', { name: 'Add your first app' }).click();

  // Nothing to go on before a folder is chosen.
  const next = page.getByRole('button', { name: /^Next/ });
  assert.equal(await next.isDisabled(), true);
  await page.getByRole('button', { name: 'Choose folder' }).click();
  await page.getByText('Found 6 programs.').waitFor();

  // The likely program is chosen, and its name comes from the program itself.
  await next.click();
  await page.getByRole('radio', { name: /^Circuit Simulator/ }).waitFor();
  assert.equal(await page.getByRole('radio', { name: /^Circuit Simulator/ }).getAttribute('aria-checked'), 'true');
  assert.equal(await page.getByLabel('Name').inputValue(), 'Circuit Simulator 14');
  assert.equal(await page.getByRole('radio', { name: /Uninstaller/ }).count(), 0, 'uninstallers are hidden');

  await next.click();
  await page.getByText('7 services, publisher Example Labs').waitFor();
  assert.equal(await page.getByRole('checkbox', { name: 'Use Example Labs Domain Service' }).isChecked(), true);
  await page.getByRole('checkbox', { name: 'Use Example Labs Time Synchronization' }).uncheck();
  // Two of them start with Windows; by default they start only when needed from now on.
  assert.equal(await page.getByRole('switch', { name: 'Start 2 of them only when needed' }).getAttribute('aria-checked'), 'true');

  await next.click();
  await page.getByText('6 services · 1 folder').waitFor();
  assert.equal(await page.getByRole('checkbox', { name: 'Put STFD\'s shortcut in place of "Circuit Simulator 14" on the desktop' }).isChecked(), true);
  await page.getByText('Windows will ask once').waitFor();
  await page.getByRole('button', { name: 'Save app' }).click();

  await page.getByRole('heading', { name: 'Circuit Simulator 14', exact: true }).waitFor();
  await page.getByText('Circuit Simulator 14 is ready. Open it with the new shortcut on your desktop.').waitFor();
  await page.getByText('Example Labs Domain Service').first().waitFor();
  assert.equal(await page.getByText('Example Labs Time Synchronization').count(), 0);
  await nav(page, 'Apps');
  await card(page, 'Circuit Simulator 14').waitFor();
  assert.deepEqual(problems, []);
  await context.close();
});

test('a folder that holds unrelated programs is refused', async () => {
  const { page, context } = await open();
  await page.evaluate(() => (window.__stfdPick = 'C:\\Program Files'));
  await page.getByRole('button', { name: 'Add app' }).click();
  await page.getByRole('button', { name: 'Choose folder' }).click();
  await page.getByText('This folder holds many unrelated programs').waitFor();
  assert.equal(await page.getByRole('button', { name: /^Next/ }).isDisabled(), true);
  await context.close();
});

test('an opened app is followed until what it left is closed', async () => {
  const { page, context, problems } = await open();
  await card(page, 'Circuit Simulator 14').click();
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await page.getByText('Opening Circuit Simulator 14').waitFor();
  const now = page.getByRole('region', { name: 'Now' });
  await now.getByText('Open', { exact: true }).waitFor();
  await now.getByText('circuitsim.exe', { exact: true }).waitFor();
  // The program closes on its own; its helpers stay until the wait runs out.
  await now.getByText(/^Closing the rest in/).waitFor();
  await now.getByText('elsvcloc.exe', { exact: true }).waitFor();
  await now.getByText('Not open', { exact: true }).waitFor({ timeout: 10_000 });
  await nav(page, 'History');
  const first = page.getByRole('listitem').first();
  await first.getByText('Cleaned up').waitFor();
  await first.getByText('stopped 7 services').waitFor();
  assert.deepEqual(problems, []);
  await context.close();
});

test('the wait can be cut short or skipped', async () => {
  const { page, context } = await open({ scenario: 'closing' });
  await card(page, 'Circuit Simulator 14').click();
  const now = page.getByRole('region', { name: 'Now' });
  await now.getByText(/^Closing the rest in 0:2/).waitFor();
  await now.getByRole('button', { name: 'Leave running' }).click();
  await page.getByText('Circuit Simulator 14: everything stays running this time.').waitFor();
  await now.getByText('Not open', { exact: true }).waitFor();
  await nav(page, 'History');
  await page.getByRole('listitem').first().getByText('Left running').waitFor();
  await context.close();

  const second = await open({ scenario: 'closing' });
  await card(second.page, 'Circuit Simulator 14').click();
  const region = second.page.getByRole('region', { name: 'Now' });
  await region.getByRole('button', { name: 'Close now' }).click();
  await region.getByText('Not open', { exact: true }).waitFor({ timeout: 5000 });
  await second.context.close();
});

test('leftovers are closed by hand after a look at what goes', async () => {
  const { page, context } = await open();
  await card(page, 'Field Solver 2024 R1').click();
  await page.getByRole('region', { name: 'Now' }).getByText('licserver.exe', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Close leftovers now' }).click();
  const dialog = page.getByRole('dialog', { name: 'Close what Field Solver 2024 R1 left?' });
  await dialog.getByText('1 program').waitFor();
  await dialog.getByText('2 services to stop').waitFor();
  await dialog.getByText('Sample Systems Licensing Web Service').waitFor();
  await dialog.getByRole('button', { name: 'Close them' }).click();
  await page.getByText('Stopped 2 services and closed 1 program.').waitFor();
  await page.getByRole('region', { name: 'Now' }).getByText('Not open. Its shortcut opens it with STFD.').waitFor();
  await context.close();
});

test('an app is removed only after a question', async () => {
  const { page, context } = await open();
  await card(page, 'Circuit Simulator 14').click();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Remove Circuit Simulator 14?' });
  await dialog.getByText('Windows asks once for permission').waitFor();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('heading', { name: 'Circuit Simulator 14', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
  await page.getByText('Circuit Simulator 14 was removed, with its shortcuts.').waitFor();
  assert.equal(await card(page, 'Circuit Simulator 14').count(), 0);
  await context.close();
});

test('a service rule changes on the app page', async () => {
  const { page, context } = await open();
  await card(page, 'Circuit Simulator 14').click();
  const row = page.getByRole('listitem').filter({ hasText: 'Example Labs Time Synchronization' });
  const start = row.getByRole('checkbox', { name: 'Start before' });
  assert.equal(await start.isChecked(), true);
  await start.uncheck();
  await nav(page, 'Apps');
  await card(page, 'Circuit Simulator 14').click();
  assert.equal(await page.getByRole('listitem').filter({ hasText: 'Example Labs Time Synchronization' }).getByRole('checkbox', { name: 'Start before' }).isChecked(), false);
  await context.close();
});

test('the title bar has its zones in order and at their sizes', async () => {
  const { page, context } = await open({ width: 1280, height: 720 });
  const bar = await box(page.locator('.titlebar'));
  assert.deepEqual([bar.x, bar.y, bar.width, bar.height], [0, 0, 1280, 46]);
  const parts = [
    page.getByRole('button', { name: 'STFD', exact: true }),
    page.getByRole('button', { name: 'Add app' }),
    page.getByRole('navigation', { name: 'Main' }),
    page.locator('.titlebar-status'),
    page.getByRole('button', { name: 'Settings (Ctrl+,)' }),
    page.getByRole('button', { name: 'Minimize' }),
    page.getByRole('button', { name: 'Restore' }),
    page.getByRole('button', { name: 'Close', exact: true }),
  ];
  const boxes = await Promise.all(parts.map(box));
  for (let i = 1; i < boxes.length; i++) assert.ok(boxes[i].x >= boxes[i - 1].right, `part ${i} comes after part ${i - 1}`);
  for (const b of boxes.slice(5)) assert.deepEqual([b.width, b.height, b.y], [42, 46, 0]);
  // The corner of the screen closes the window: no gap at the top or the right.
  assert.equal(boxes[7].right, 1280);
  assert.equal(await page.evaluate(() => document.elementFromPoint(1279, 0)?.closest('button')?.getAttribute('aria-label')), 'Close');
  assert.equal((await box(page.locator('.statusbar'))).height, 26);
  await parts[7].click();
  assert.equal(await closed(page), 'window');
  await context.close();
});

test('the middle button, a double click and F11 change the window', async () => {
  const { page, context } = await open();
  const middle = (name) => page.getByRole('button', { name, exact: true });
  await middle('Restore').click();
  await middle('Maximize').waitFor();
  const gap = await box(page.locator('.titlebar-gap'));
  await page.mouse.dblclick(gap.x + 40, gap.y + 20);
  await middle('Restore').waitFor();
  // A double click on a button is only a click on the button.
  await page.getByRole('navigation').getByRole('button', { name: 'History' }).dblclick();
  await middle('Restore').waitFor();
  await page.keyboard.press('F11');
  await page.getByRole('button', { name: 'STFD', exact: true }).click();
  await page.getByRole('menuitem', { name: /^Leave full screen/ }).click();
  await page.getByRole('button', { name: 'STFD', exact: true }).click();
  await page.getByRole('menuitem', { name: /^Full screen/ }).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('menu').count(), 0);
  await context.close();
});

test('settings open over the program, act at once and close three ways', async () => {
  const { page, context, problems } = await open({ width: 1280, height: 800 });
  const settings = settingsWindow(page);
  await page.keyboard.press('Control+,');
  await settings.waitFor();
  const size = await box(settings);
  assert.deepEqual([size.width, size.height], [900, 640]);
  await page.keyboard.press('Escape');
  assert.equal(await settings.count(), 0);
  await page.getByRole('button', { name: 'Settings (Ctrl+,)' }).click();
  await settings.getByRole('button', { name: 'Done' }).click();
  assert.equal(await settings.count(), 0);
  await page.keyboard.press('Control+,');
  await page.mouse.click(20, 400);
  assert.equal(await settings.count(), 0);

  await page.keyboard.press('Control+,');
  for (const name of ['Theme', 'Interface size', 'Window', 'Language']) await settings.getByRole('heading', { name, exact: true }).waitFor();
  await settings.getByRole('radio', { name: 'Nord' }).click();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'nord');
  await settings.getByRole('switch', { name: "STFD's own title bar" }).click();
  assert.equal(await page.getByRole('button', { name: 'Minimize' }).count(), 0, 'the title bar of Windows has the buttons');
  await settings.getByRole('switch', { name: "STFD's own title bar" }).click();

  // Each section opens at its top, also after another one was scrolled, and the window keeps its size.
  const scroll = settings.locator('.settings-scroll');
  await scroll.evaluate((el) => el.scrollTo(0, 9999));
  assert.ok((await scroll.evaluate((el) => el.scrollTop)) > 0);
  for (const name of ['About', 'Closing', 'Watching', 'Appearance']) {
    await settings.getByRole('button', { name, exact: true }).click();
    await settings.getByRole('heading', { name, exact: true }).waitFor();
    assert.equal(await scroll.evaluate((el) => el.scrollTop), 0, name);
    assert.deepEqual(await box(settings), size, name);
  }
  assert.deepEqual(problems, []);
  await context.close();
});

test('About says what it is, whose theme it wears and which keys there are', async () => {
  const { page, context } = await open();
  await page.keyboard.press('Control+,');
  const settings = settingsWindow(page);
  await settings.getByRole('radio', { name: 'Flexoki', exact: true }).click();
  await settings.getByRole('button', { name: 'About', exact: true }).click();
  for (const text of [/^Version \d+\.\d+\.\d+ · MIT license$/, 'github.com/bugragungoz', 'The STFD project', 'User manual', 'Ctrl+K', /Theme Flexoki: Flexoki by Steph Ango, MIT/, /Not affiliated/]) await settings.getByText(text, typeof text === 'string' ? { exact: true } : {}).waitFor();
  await context.close();
});

test('a new version is fetched and installed only by hand, in one state at a time', async () => {
  const { page, context, problems } = await open({ update: 'new' });
  await page.getByRole('button', { name: /, 9\.8\.7 is available$/ }).click();
  const settings = settingsWindow(page);
  await settings.getByText('STFD 9.8.7 is available (2027-01-10)').waitFor();
  await settings.getByRole('button', { name: 'Download the update' }).click();
  await settings.getByText(/^Downloading STFD 9\.8\.7: \d\.\d MB of 4\.3 MB$/).waitFor();
  await settings.getByRole('button', { name: 'Cancel' }).click();
  await settings.getByRole('button', { name: 'Download the update' }).click();
  await settings.getByText('STFD 9.8.7 is ready').waitFor();
  assert.equal(await closed(page), null);
  await settings.getByRole('button', { name: 'Close and update' }).click();
  assert.equal(await closed(page), 'update');
  assert.deepEqual(problems, []);
  await context.close();

  const following = await open({ update: 'new', scenario: 'closing' });
  await following.page.getByRole('button', { name: /9\.8\.7 is available$/ }).click();
  await following.page.getByRole('button', { name: 'Download the update' }).click();
  await following.page.getByText('STFD 9.8.7 is ready').waitFor();
  assert.equal(await following.page.getByRole('button', { name: 'Close and update' }).isDisabled(), true, 'not while an app is followed');
  await following.context.close();
});

test('an update that does not work says why, and a start without a connection says nothing', async () => {
  const offline = await open({ update: 'offline' });
  await offline.page.waitForTimeout(900);
  assert.equal(await offline.page.getByText('GitHub could not be reached').count(), 0);
  await offline.page.keyboard.press('Control+,');
  await offline.page.getByRole('button', { name: 'About', exact: true }).click();
  await offline.page.getByRole('button', { name: 'Look for a new version' }).click();
  await offline.page.getByRole('alert').getByText('GitHub could not be reached').waitFor();
  await offline.page.getByRole('button', { name: 'Try again' }).waitFor();
  await offline.page.getByRole('button', { name: 'All versions' }).waitFor();
  await offline.context.close();

  const damaged = await open({ update: 'damaged' });
  await damaged.page.getByRole('button', { name: /9\.8\.7 is available$/ }).click();
  await damaged.page.getByRole('button', { name: 'Download the update' }).click();
  await damaged.page.getByRole('alert').getByText('The file is not the one GitHub names').waitFor();
  assert.equal(await damaged.page.getByRole('button', { name: 'Close and update' }).count(), 0);
  await damaged.context.close();

  // After an installation that was cancelled, STFD opens with the reason.
  const failed = await open({ update: 'failed' });
  await settingsWindow(failed.page).getByRole('alert').getByText('This is still the old version').waitFor();
  await failed.context.close();
});

test('commands are found by name or by another word for them', async () => {
  const { page, context } = await open();
  await page.keyboard.press('Control+k');
  const finder = page.getByRole('dialog', { name: 'Find a command' });
  await finder.getByRole('searchbox').fill('zoom');
  await finder.getByRole('option', { name: /^Interface size/ }).waitFor();
  assert.equal(await finder.getByRole('option').first().getAttribute('aria-selected'), 'true');
  await finder.getByRole('searchbox').fill('dracula');
  await page.keyboard.press('Enter');
  assert.equal(await finder.count(), 0);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dracula');
  await page.keyboard.press('Control+k');
  await finder.getByRole('searchbox').fill('no such thing');
  await finder.getByText('Nothing by that name').waitFor();
  await page.keyboard.press('Escape');
  await page.keyboard.press('F1');
  await page.getByRole('dialog', { name: 'All keys' }).getByText('Ctrl+Z').waitFor();
  await context.close();
});

test('what was taken away comes back, with Undo and with Ctrl+Z', async () => {
  const { page, context } = await open();
  await nav(page, 'History');
  const entries = page.locator('.history-row');
  await entries.first().waitFor();
  const before = await entries.count();
  await page.getByRole('button', { name: 'Clear history' }).click();
  await page.getByText('Nothing yet').waitFor();
  await page.getByRole('button', { name: 'Undo' }).click();
  await entries.first().waitFor();
  assert.equal(await entries.count(), before);

  await nav(page, 'Apps');
  await card(page, 'Circuit Simulator 14').click();
  const service = page.getByRole('listitem').filter({ hasText: 'Example Labs Domain Service' });
  await service.getByRole('checkbox', { name: 'Stop after' }).uncheck();
  await service.getByRole('button', { name: 'Remove Example Labs Domain Service' }).click();
  await page.getByText('Removed Example Labs Domain Service').waitFor();
  assert.equal(await service.count(), 0);
  await page.getByRole('status').getByRole('button', { name: 'Close' }).click();
  await page.keyboard.press('Control+z');
  await service.waitFor();
  assert.equal(await service.getByRole('checkbox', { name: 'Stop after' }).isChecked(), false);
  await page.keyboard.press('Control+z');
  await page.waitForFunction(() => [...document.querySelectorAll('.rule-row')].find((r) => r.textContent.includes('Domain Service'))?.querySelectorAll('input')[1].checked);
  await context.close();
});

test('quick changes all stay, also while the state is read again', async () => {
  const { page, context } = await open();
  await card(page, 'Circuit Simulator 14').click();
  const boxes = page.locator('.rule-row input');
  await boxes.first().waitFor();
  const count = await boxes.count();
  // The state is read every second and a change takes a moment to store: this goes on for both.
  for (let i = 0; i < count; i++) {
    await boxes.nth(i).uncheck();
    await page.waitForTimeout(90);
    for (let k = 0; k <= i; k++) assert.equal(await boxes.nth(k).isChecked(), false, `box ${k} after change ${i}`);
  }
  await page.waitForTimeout(1500);
  assert.equal(await page.locator('.rule-row input:checked').count(), 0);
  await context.close();
});

test('quitting asks only while an app is followed', async () => {
  const quit = async (page) => {
    await page.getByRole('button', { name: 'STFD', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Quit STFD' }).click();
  };
  const idle = await open();
  await quit(idle.page);
  assert.equal(await closed(idle.page), 'app');
  await idle.context.close();
  const busy = await open({ scenario: 'closing' });
  await quit(busy.page);
  const question = busy.page.getByRole('dialog', { name: 'Quit while an app is open?' });
  await question.getByRole('button', { name: 'Cancel' }).click();
  assert.equal(await closed(busy.page), null);
  await quit(busy.page);
  await question.getByRole('button', { name: 'Quit' }).click();
  assert.equal(await closed(busy.page), 'app');
  await busy.context.close();
});

test('the first start shows its tips once', async () => {
  const { page, context } = await open({ scenario: 'empty' });
  await page.getByRole('heading', { name: 'Good to know' }).waitFor();
  assert.ok((await page.locator('.tips li').count()) <= 3);
  assert.equal(await page.locator('.btn-primary').count(), 1, 'one filled button');
  await page.getByRole('button', { name: 'Got it' }).click();
  assert.equal(await page.locator('.tips').count(), 0);
  await context.close();
});

test('nothing below moves while an app opens and closes', async () => {
  const { page, context } = await open();
  const second = card(page, 'Field Solver 2024 R1');
  const open1 = page.getByRole('button', { name: 'Open Circuit Simulator 14' });
  const at = await box(second);
  await open1.click();
  await page.getByRole('list', { name: 'Apps' }).getByText('Open', { exact: true }).nth(1).waitFor();
  assert.deepEqual(await box(second), at);

  // On the app's page its state may grow, but it never shrinks back while the page is open.
  await card(page, 'Circuit Simulator 14').click();
  const services = page.getByRole('heading', { name: 'Services', exact: true });
  let lowest = 0;
  for (let i = 0; i < 60; i++) {
    const { y } = await services.boundingBox();
    assert.ok(y >= lowest - 0.5, `Services moved up from ${lowest} to ${y}`);
    lowest = Math.max(lowest, y);
    if (i > 10 && (await page.getByRole('region', { name: 'Now' }).getByText('Not open', { exact: true }).count())) break;
    await page.waitForTimeout(150);
  }
  await context.close();
});

test('the language follows the setting', async () => {
  const { page, context } = await open();
  await page.keyboard.press('Control+,');
  await page.getByRole('radio', { name: 'Türkçe' }).click();
  await settingsWindow(page).getByRole('heading', { name: 'Ayarlar', exact: true }).waitFor();
  await settingsWindow(page).getByRole('button', { name: 'Tamam' }).click();
  await page.getByText('7 hizmet · 30 sn bekler').waitFor();
  await context.close();
});

/** Text or controls that stick out sideways; what scrolls on its own or is cut on purpose is fine. */
const sticksOut = (page) =>
  page.evaluate(() => {
    const out = [];
    if (document.documentElement.scrollWidth > innerWidth) out.push('page');
    for (const el of document.querySelectorAll('.titlebar, .view, .view-body, .card, .settings-scroll, .settings-body, .dialog-body, .toast, .menu')) if (el.scrollWidth > el.clientWidth + 1) out.push(el.className);
    for (const el of document.querySelectorAll('.titlebar button')) {
      const r = el.getBoundingClientRect();
      if (r.right > innerWidth + 0.5 || (r.width > 0 && el.scrollWidth > el.clientWidth + 1)) out.push(el.getAttribute('aria-label') ?? el.textContent);
    }
    return out;
  });

// 853x480 is 1280x720 at 150 %, 600x400 the smallest window at 150 %.
for (const [width, height] of [[1280, 720], [900, 600], [853, 480], [600, 400]]) {
  for (const locale of ['en-US', 'tr-TR']) {
    test(`nothing sticks out at ${width}x${height} in ${locale}`, async () => {
      const { page, context } = await open({ width, height, locale, scenario: 'closing', update: 'new' });
      const fits = async (where) => assert.deepEqual(await sticksOut(page), [], where);
      await fits('apps');
      await page.locator('.app-card-main').first().click();
      await page.locator('.rule-row').first().waitFor();
      await fits('app');
      await page.keyboard.press('Control+2');
      await page.locator('.history-row .link-button').first().click();
      await fits('history');
      await page.keyboard.press('Control+,');
      for (let i = 0; i < 4; i++) {
        await page.locator('.settings-nav button').nth(i).click();
        await fits(`settings ${i}`);
      }
      await page.keyboard.press('Escape');
      await page.keyboard.press('Control+n');
      await page.locator('.card .btn').first().click();
      await page.locator('.card .path').waitFor();
      for (const step of ['program', 'services', 'finish']) {
        await page.locator('.wizard-actions .btn-primary').click();
        await page.locator('.wizard-actions .btn-primary:enabled').waitFor();
        await fits(`add ${step}`);
      }
      await context.close();
    });
  }
}

test('every theme draws every view', async () => {
  const { page, context, problems } = await open({ scenario: 'closing' });
  await page.keyboard.press('Control+,');
  const themes = page.locator('.themes [role=radio]');
  assert.equal(await themes.count(), 33);
  const seen = new Set();
  for (let i = 0; i < 33; i++) {
    await themes.nth(i).click();
    seen.add(await page.evaluate(() => getComputedStyle(document.body).backgroundColor + getComputedStyle(document.body).color + getComputedStyle(document.querySelector('.btn-primary')).backgroundColor + document.documentElement.dataset.theme));
    assert.deepEqual(await sticksOut(page), [], `theme ${i}`);
  }
  assert.equal(seen.size, 33);
  assert.deepEqual(problems, []);
  await context.close();
});

describe('the interface', { concurrency: 4 }, () => {
  for (const [name, run] of tests) it(name, run);
});
