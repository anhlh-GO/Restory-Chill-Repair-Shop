// Run via falcon-browser cdp -- node scripts/check-english-ui.mjs (after build:standalone)
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';

const ws = new WebSocket(process.env.FALCON_CDP_WS);
await once(ws, 'open');
let id = 0;
const calls = new Map(),
  errors = [],
  logs = [];
ws.onmessage = ({ data }) => {
  const msg = JSON.parse(data);
  if (msg.id) {
    const p = calls.get(msg.id);
    calls.delete(msg.id);
    if (msg.error) p.reject(Error(msg.error.message));
    else p.resolve(msg.result);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    errors.push(msg.params.exceptionDetails.exception?.description?.slice(0, 250));
  } else if (msg.method === 'Runtime.consoleAPICalled') {
    const line = msg.params.args.map((a) => a.value ?? a.description).join(' ');
    if (line.includes('FSDK-') && msg.params.type === 'error') errors.push(line.slice(0, 160));
    if (/log_level|Config|game_ready/.test(line)) logs.push(line);
  }
};
function rpc(method, params = {}, sessionId) {
  const i = ++id;
  return new Promise((resolve, reject) => {
    calls.set(i, { resolve, reject });
    ws.send(JSON.stringify({ id: i, method, params, sessionId }));
  });
}
async function verify(file) {
  assert(!/(?:src|href)="\.\/assets\//.test(fs.readFileSync(file, 'utf8')));
  const { browserContextId } = await rpc('Target.createBrowserContext');
  try {
    const { targetId } = await rpc('Target.createTarget', { browserContextId, url: 'about:blank' });
    const { sessionId } = await rpc('Target.attachToTarget', { targetId, flatten: true });
    const call = (method, params) => rpc(method, params, sessionId);
    const run = async (expression) => {
      const { result, exceptionDetails } = await call('Runtime.evaluate', {
        expression,
        returnByValue: true,
      });
      if (exceptionDetails) throw Error(exceptionDetails.exception?.description);
      return result.value;
    };
    async function until(expression) {
      for (let n = 0; n < 100; n++) {
        if (errors.length) throw Error(errors.join(' '));
        if (await run(expression)) return;
        await wait(150);
      }
      throw Error('Timeout ' + expression);
    }
    await call('Runtime.enable');

    await call('Emulation.setDeviceMetricsOverride', {
      width: 360,
      height: 760,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await call('Page.navigate', { url: pathToFileURL(file).href });
    await until("document.querySelector('.diary .card')!==null");
    const tap = async (sel) => {
      await run('document.querySelector(' + JSON.stringify(sel) + ').click()');
      await wait(450);
    };
    await tap('.home-gear');
    await tap('.language-choice');
    await check('languages');
    await tap('.language-row[lang="en-US"]');
    assert.equal(await run('document.documentElement.lang'), 'en-US');
    async function check(page) {
      for (const [width, height] of [
        [320, 568],
        [390, 844],
        [430, 932],
      ]) {
        await call('Emulation.setDeviceMetricsOverride', {
          width,
          height,
          deviceScaleFactor: 1,
          mobile: true,
        });
        await wait(250);
        const issues = await run(
          `[...document.querySelectorAll('#journal .sheet:last-child :is(.rs-content,.caption,.intro-name,.intro-story,.dialog-copy,.option-name,.language-choice,.fine,.headline,.test-levels,.bundle-title,.stock-name,.task-title)')].filter(n=>n.clientWidth && (n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+1)).map(n=>n.textContent)`,
        );
        console.log(page, width, JSON.stringify(issues));
        assert.equal(issues.length, 0);
      }
    }
    await check('settings');
    await tap('.settings-x');
    await check('diary');
    await tap('.home-store');
    await check('shop');
    await tap('.free-coins');
    await tap('[aria-label="Confirm"]');
    assert(await run("document.querySelector('.free-coins').disabled"));
    assert.match(await run("document.querySelector('.free-coins .rs-content').textContent"), /^(30:00|29:5[0-9])$/);
    await run('window.testNow = Date.now(); Date.now = () => window.testNow + 1801000');
    await until("!document.querySelector('.free-coins').disabled");
    assert.equal(await run("document.querySelector('.free-coins .rs-content').textContent"), 'Free');
    await tap('[aria-label="Close shop"]');
    await tap('.home-ads');
    await check('remove ads');
    await tap('.price');
    await check('confirm');
    await tap('[aria-label="Cancel"]');
    await tap('[aria-label="Close"]');
    await tap('.diary .card');
    await check('level intro');
    await tap('[aria-label="Start"]');
    await until("document.querySelector('.pause-key')!==null");
    await tap('.pause-key');
    await check('pause');
    assert.deepEqual(errors, []);
  } finally {
    await rpc('Target.disposeBrowserContext', { browserContextId });
  }
}
try {
  await verify('dist/index.html');
} finally {
  ws.close();
}
