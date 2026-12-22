/**
 * Automated RNG band QA: unit tests + local browser pass on :4200.
 * Usage: node scripts/rng-bands-qa.mjs
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const APP = process.env.RNG_APP_URL || 'http://localhost:4200/aleatorio';
const DEBUG_PORT = Number(process.env.RNG_DEBUG_PORT || 9223);
const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];

const results = [];

function record(name, ok, detail) {
  results.push({ name, ok, detail });
  const mark = ok ? 'PASS' : 'FAIL';
  console.log(`${mark}  ${name}${detail ? ` — ${detail}` : ''}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(fn, label, ms = 8000) {
  const start = Date.now();
  let last;
  while (Date.now() - start < ms) {
    last = await fn();
    if (last) return last;
    await sleep(80);
  }
  throw new Error(`timeout: ${label}${last === undefined ? '' : ` (${JSON.stringify(last)})`}`);
}

function run(command, args, cwd) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      shell: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    child.stdout.on('data', (chunk) => {
      out += chunk;
      process.stdout.write(chunk);
    });
    child.stderr.on('data', (chunk) => {
      out += chunk;
      process.stderr.write(chunk);
    });
    child.on('close', (code) => resolve({ code: code ?? 1, out }));
  });
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || 'CDP error'));
        else resolve(msg.result);
      }
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.text || 'evaluate failed');
    }
    return result.result?.value;
  }
}

async function connectPage() {
  const version = await waitFor(async () => {
    try {
      const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
      return res.ok ? await res.json() : null;
    } catch {
      return null;
    }
  }, 'browser debug port');

  const ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve);
    ws.addEventListener('error', reject);
  });
  const browser = new Cdp(ws);
  const { targetId } = await browser.send('Target.createTarget', { url: APP });
  const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true });

  const page = {
    sessionId,
    send(method, params = {}) {
      const id = browser.nextId++;
      browser.ws.send(JSON.stringify({ id, method, params, sessionId }));
      return new Promise((resolve, reject) => {
        browser.pending.set(id, { resolve, reject });
      });
    },
    async evaluate(expression) {
      const result = await this.send('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      if (result.exceptionDetails) {
        throw new Error(result.exceptionDetails.text || 'evaluate failed');
      }
      return result.result?.value;
    },
  };

  await page.send('Page.enable');
  await page.send('Runtime.enable');
  await waitFor(() => page.evaluate(`document.readyState === 'complete' && !!document.querySelector('[data-rng=draw]')`), 'rng page');
  return { browser, page, ws };
}

const PAGE_HELPERS = `
  const setNative = (el, value) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(el, String(value));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const bands = () => [...document.querySelectorAll('[data-rng=band]')].map((band) => ({
    from: band.querySelector('[data-rng=band-from]')?.textContent.trim() ?? '',
    ceiling: band.querySelector('[data-rng=band-ceiling]')?.value ?? '',
    steps: [...band.querySelectorAll('[data-rng=band-step-selected]')].map((btn) => Number(btn.dataset.step)),
  }));
  const resultNumbers = () => [...document.querySelectorAll('[data-rng=result] span')].map((el) => el.textContent.trim());
  const parseLocaleNumber = (text) => Number(String(text).replace(/\\./g, '').replace(',', '.'));
`;

async function setBandSteps(page, steps) {
  await page.evaluate(`document.querySelector('[data-rng=band] [data-rng=steps-toggle]')?.click()`);
  await sleep(80);
  await page.evaluate(`(() => {
    const wanted = ${JSON.stringify(steps)};
    const band = document.querySelector('[data-rng=band]');
    for (const option of band?.querySelectorAll('[data-rng=band-step]') ?? []) {
      const step = Number(option.dataset.step);
      const on = option.getAttribute('aria-pressed') === 'true';
      if (wanted.includes(step) !== on) option.click();
    }
    return true;
  })()`);
  await sleep(80);
}

async function configureRange(page, min, max) {
  await page.evaluate(`(() => { ${PAGE_HELPERS}
    setNative(document.querySelector('[data-rng=min]'), ${JSON.stringify(String(min))});
    setNative(document.querySelector('[data-rng=max]'), ${JSON.stringify(String(max))});
    document.querySelector('[data-rng=fill]')?.click();
    return true;
  })()`);
  await sleep(120);
  return page.evaluate(`(() => { ${PAGE_HELPERS} return bands(); })()`);
}

async function drawOnce(page) {
  await page.evaluate(`document.querySelector('[data-rng=draw]')?.click()`);
  await sleep(80);
  return page.evaluate(`(() => { ${PAGE_HELPERS}
    return {
      numbers: resultNumbers(),
      flash: !!document.querySelector('[data-rng=flash]'),
      label: document.querySelector('[data-rng=flash-label]')?.textContent.trim() ?? '',
      body: document.body.innerText,
    };
  })()`);
}

function numbersFromLocale(list) {
  return list.map((text) => {
    const raw = String(text).trim();
    if (raw.includes(',') && raw.includes('.')) {
      return raw.lastIndexOf(',') > raw.lastIndexOf('.')
        ? Number(raw.replace(/\./g, '').replace(',', '.'))
        : Number(raw.replace(/,/g, ''));
    }
    if (raw.includes(',')) {
      const parts = raw.split(',');
      if (parts.length === 2 && parts[1].length === 3) return Number(parts.join(''));
      return Number(raw.replace(',', '.'));
    }
    return Number(raw);
  });
}

function inRange(values, min, max) {
  return values.every((value) => Number.isFinite(value) && value >= min && value <= max);
}

async function runBrowserCases(page) {
  const defaultCount = await page.evaluate(`document.querySelector('[data-rng=count][data-count="1"]')?.getAttribute('aria-pressed')`);
  record('default count is 1', defaultCount === 'true', `pressed=${defaultCount}`);

  const initialBands = await page.evaluate(`(() => { ${PAGE_HELPERS} return bands(); })()`);
  record(
    'default bands are 1-10, 10-30, 30-50, 50-100, 100-1000, 1000-10000',
    initialBands.map((band) => `${band.from}-${band.ceiling}`).join('|') ===
      '1-10|10-30|30-50|50-100|100-1000|1000-10000',
    initialBands.map((band) => `${band.from}-${band.ceiling}`).join(' | '),
  );

  const noAdd = await page.evaluate(`![...document.querySelectorAll('button')].some((btn) => /añadir franja|add band/i.test(btn.textContent || ''))`);
  record('no manual add-band button', noAdd);

  const small = await configureRange(page, 1, 10);
  const smallOk =
    small.length === 1 &&
    small[0].from === '1' &&
    small[0].ceiling === '10';
  record('range 1-10 first band ends at 10', smallOk, JSON.stringify(small));

  const smallDraw = await drawOnce(page);
  const smallNums = numbersFromLocale(smallDraw.numbers);
  record(
    'range 1-10 draws one in-range number',
    smallNums.length === 1 && inRange(smallNums, 1, 10) && !smallDraw.flash,
    smallDraw.numbers.join(', '),
  );

  await configureRange(page, 0, 1);
  await setBandSteps(page, [0.5]);
  const unit = await page.evaluate(`(() => { ${PAGE_HELPERS} return bands(); })()`);
  const unitDraw = await drawOnce(page);
  const unitNums = numbersFromLocale(unitDraw.numbers);
  record(
    'range 0-1 with halves stays on 0 / 0.5 / 1',
    unit[0]?.steps?.includes(0.5) &&
      !unit[0]?.steps?.includes(1) &&
      unitNums.length === 1 &&
      [0, 0.5, 1].includes(unitNums[0]),
    `${JSON.stringify(unit)} → ${unitDraw.numbers.join(', ')}`,
  );

  await configureRange(page, 0, 1);
  await setBandSteps(page, [0.1]);
  const tenthBands = await page.evaluate(`(() => { ${PAGE_HELPERS} return bands(); })()`);
  const tenthDraw = await drawOnce(page);
  const tenthNums = numbersFromLocale(tenthDraw.numbers);
  const tenthOk =
    tenthBands[0]?.steps?.includes(0.1) &&
    tenthNums.length === 1 &&
    tenthNums[0] >= 0 &&
    tenthNums[0] <= 1 &&
    Math.abs(tenthNums[0] * 10 - Math.round(tenthNums[0] * 10)) < 1e-8;
  record('decimal tenths stay on 0.1 steps', tenthOk, `${JSON.stringify(tenthBands)} → ${tenthDraw.numbers.join(', ')}`);

  const hundred = await configureRange(page, 1, 100);
  const hundredChain = hundred.every((band, index) => index === 0 || band.from === hundred[index - 1].ceiling);
  const hundredDraw = await drawOnce(page);
  record(
    'range 1-100 chained bands and in-range draw',
    hundredChain && hundred.at(-1)?.ceiling === '100' && inRange(numbersFromLocale(hundredDraw.numbers), 1, 100),
    `${hundred.map((band) => `${band.from}-${band.ceiling}`).join(' | ')} → ${hundredDraw.numbers.join(', ')}`,
  );

  const mid = await configureRange(page, 10, 500);
  const midDraw = await drawOnce(page);
  record(
    'range 10-500 chained and in range',
    mid[0]?.from === '10' && mid.every((band, index) => index === 0 || band.from === mid[index - 1].ceiling) && inRange(numbersFromLocale(midDraw.numbers), 10, 500),
    `${mid.map((band) => `${band.from}-${band.ceiling}`).join(' | ')} → ${midDraw.numbers.join(', ')}`,
  );

  const big = await configureRange(page, 100, 10000);
  const bigDraws = [];
  for (let i = 0; i < 5; i += 1) {
    const drawn = await drawOnce(page);
    bigDraws.push(...numbersFromLocale(drawn.numbers));
  }
  record(
    'range 100-10000 chained bands, no overlap, draws inside',
    big[0]?.from === '100' &&
      big.at(-1)?.ceiling === '10000' &&
      big.every((band, index) => index === 0 || band.from === big[index - 1].ceiling) &&
      inRange(bigDraws, 100, 10000),
    `${big.map((band) => `${band.from}-${band.ceiling} [${band.steps.join(',')}]`).join(' | ')} → ${bigDraws.join(', ')}`,
  );

  await configureRange(page, 1, 10);
  await page.evaluate(`(() => { ${PAGE_HELPERS}
    const input = document.querySelector('[data-rng=band-ceiling]');
    setNative(input, '8');
    return true;
  })()`);
  await sleep(120);
  const split = await page.evaluate(`(() => { ${PAGE_HELPERS} return bands(); })()`);
  record(
    'lowering ceiling 10 to 8 splits residual 8-10',
    split.length === 2 && split[0].ceiling === '8' && split[1].from === '8' && split[1].ceiling === '10',
    JSON.stringify(split),
  );

  await configureRange(page, 1, 50);
  const beforeRaise = await page.evaluate(`(() => { ${PAGE_HELPERS} return bands(); })()`);
  await page.evaluate(`(() => { ${PAGE_HELPERS}
    const input = document.querySelector('[data-rng=band-ceiling]');
    setNative(input, '15');
    return true;
  })()`);
  await sleep(120);
  const afterRaise = await page.evaluate(`(() => { ${PAGE_HELPERS} return bands(); })()`);
  record(
    'raising first ceiling reflows the next band start',
    afterRaise[0]?.ceiling === '15' && afterRaise[1]?.from === '15' && Number(afterRaise[1]?.ceiling) > 15,
    `${JSON.stringify(beforeRaise)} → ${JSON.stringify(afterRaise)}`,
  );

  await configureRange(page, 1, 10);
  await setBandSteps(page, [0.5]);
  const halfOnly = await drawOnce(page);
  const halfNums = numbersFromLocale(halfOnly.numbers);
  record(
    'removing whole-number step leaves only halves or remaining step values',
    halfNums.length === 1 &&
      halfNums[0] >= 1 &&
      halfNums[0] <= 10 &&
      Math.abs(halfNums[0] * 2 - Math.round(halfNums[0] * 2)) < 1e-8,
    halfOnly.numbers.join(', '),
  );

  await configureRange(page, 1, 10);
  await page.evaluate(`document.querySelector('[data-rng=count][data-count="3"]')?.click()`);
  const multi = await drawOnce(page);
  const flashStart = await page.evaluate(`(() => ({
    flash: !!document.querySelector('[data-rng=flash]'),
    label: document.querySelector('[data-rng=flash-label]')?.textContent.trim() ?? '',
    listed: document.querySelectorAll('[data-rng=result] span').length,
    valueVisible: !!document.querySelector('[data-rng=flash-value]'),
    nextDisabled: document.querySelector('[data-rng=flash-next]')?.disabled ?? false,
  }))()`);
  record(
    'three numbers open flashcard Número 1 without listing values',
    flashStart.flash && /1/.test(flashStart.label) && flashStart.listed === 0 && !flashStart.valueVisible && flashStart.nextDisabled,
    JSON.stringify(flashStart),
  );

  await page.evaluate(`(() => {
    const card = document.querySelector('[data-rng=flash-card]');
    card?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 }));
    return true;
  })()`);
  await sleep(80);
  const held = await page.evaluate(`document.querySelector('[data-rng=flash-value]')?.textContent.trim() ?? ''`);
  await page.evaluate(`(() => {
    const card = document.querySelector('[data-rng=flash-card]');
    card?.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
    return true;
  })()`);
  await sleep(80);
  const released = await page.evaluate(`!document.querySelector('[data-rng=flash-value]')`);
  record('hold reveals one flashcard value and release hides it', held !== '' && released, `held=${held}`);

  await page.evaluate(`document.querySelector('[data-rng=flash-next]')?.click()`);
  await sleep(80);
  const second = await page.evaluate(`document.querySelector('[data-rng=flash-label]')?.textContent.trim() ?? ''`);
  record('next flashcard shows Número 2', /2/.test(second), second);

  await page.send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });
  await page.evaluate(`location.reload()`);
  await waitFor(() => page.evaluate(`!!document.querySelector('[data-rng=draw]')`), 'mobile reload');
  const mobile = await configureRange(page, 1, 10);
  const overflow = await page.evaluate(`document.documentElement.scrollWidth <= window.innerWidth + 1`);
  record(
    'mobile 390px keeps 1-10 band usable without horizontal overflow',
    mobile[0]?.ceiling === '10' && overflow,
    JSON.stringify(mobile),
  );
}

async function main() {
  const frontendDir = join(ROOT, 'frontend');
  const unit = await run('npm', ['run', 'test:ci'], frontendDir);
  record('unit tests', unit.code === 0, `exit ${unit.code}`);

  try {
    const health = await fetch(APP);
    record('local app on :4200', health.ok, `status ${health.status}`);
  } catch (error) {
    record('local app on :4200', false, String(error));
  }

  const browserPath = EDGE_CANDIDATES.find((path) => existsSync(path));

  if (!browserPath) {
    record('local browser available', false, 'Edge/Chrome not found');
  } else {
    const profile = mkdtempSync(join(tmpdir(), 'rng-qa-'));
    const child = spawn(
      browserPath,
      [
        `--remote-debugging-port=${DEBUG_PORT}`,
        `--user-data-dir=${profile}`,
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        'about:blank',
      ],
      { stdio: 'ignore' },
    );

    try {
      const { page, ws } = await connectPage();
      await runBrowserCases(page);
      ws.close();
    } catch (error) {
      record('browser cases', false, error instanceof Error ? error.message : String(error));
    } finally {
      child.kill();
    }
  }

  const failed = results.filter((item) => !item.ok);
  console.log('');
  console.log(`RNG QA ${failed.length ? 'FAILED' : 'PASSED'}: ${results.length - failed.length}/${results.length}`);
  for (const item of results) {
    console.log(`- ${item.ok ? 'PASS' : 'FAIL'} ${item.name}${item.detail ? ` | ${item.detail}` : ''}`);
  }
  process.exit(failed.length ? 1 : 0);
}

await main();
