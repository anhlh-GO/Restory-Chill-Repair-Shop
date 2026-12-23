// Run via falcon-browser cdp -- node scripts/check-restory-hud.mjs <sdk.html> <standalone.html>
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
async function verify(file, sdk) {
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
    await call('Page.navigate', { url: pathToFileURL(file).href + (sdk ? '?mock=1' : '?level=20') });
    if (sdk) {
      await until("document.querySelector('.diary .card') !== null");
      await run(`window.starts=[];window.__FALCON_GAME__.on('levelStart', e=>starts.push(e.index));
        for(let i=0;i<3;i++)window.__FALCON_GAME__.on('win',()=>{});
        window.__FALCON_PUBLISH__.startLevel(0)`);
      for (const i of [1, 19]) {
        await until("document.querySelector('.hud') !== null && document.querySelector('#game.repair') !== null");
        await run('window.__FALCON_PUBLISH__.startLevel(' + i + ')');
      }
      assert.deepEqual(await run('starts'), [0, 1, 19]);
    }
    await until("document.querySelector('.hud .work-light button') !== null");
    await run("document.querySelector('.hud .work-light button').click()");
    await until("document.querySelector('.hud .clock')?.textContent?.includes(':')");
    await wait(700);
    for (const selector of [
      '#game.repair',
      '#workshop i',
      '.hud .zoom input',
      '.hud .clock',
      '.hud .pause-key',
      '.hud .checklist-key',
      '.hud .boost',
    ]) {
      assert(
        await run(
          `document.querySelectorAll('.hud').length===1 && document.querySelector('${selector}')?.getBoundingClientRect().width>0`,
        ),
        selector,
      );
    }
    const shot = await call('Page.captureScreenshot', { format: 'png' });
    if (process.env.HUD_SHOTS)
      fs.writeFileSync(
        process.env.HUD_SHOTS + (sdk ? '/sdk.png' : '/standalone.png'),
        Buffer.from(shot.data, 'base64'),
      );
    await run("document.querySelector('.checklist-key').click()");
    await until("!!document.querySelector('.parts-checklist .check-row')");
    await wait(500);
    assert(await run(`(()=>{
      const rect = s=>document.querySelector(s).getBoundingClientRect();
      const list=rect('.check-rows'), key=rect('.checklist-key');
      return document.querySelector('.hud').inert &&
        rect('.task-title').right <= key.left && key.bottom <= rect('.work-light').top &&
        list.bottom <= rect('.check-footer').top+1 &&
        !!document.elementFromPoint(list.left+10,list.top+10)?.closest('.check-rows');
    })()`),'Check the list key, modal stacking and scroll area');
    await run("document.querySelector('.check-close').click()");
    await until("!document.querySelector('.parts-checklist') && !document.querySelector('.hud').inert");
    await run("document.querySelector('.pause-key').click()");
    await until("document.querySelector('.settings-card')!==null");
    await run('document.querySelector(\'.settings-card [aria-label="Chơi lại"]\').click()');
    await until("!document.querySelector('.settings-card') && !!document.querySelector('.hud')");
    if (sdk) assert.deepEqual(await run('starts'), [0, 1, 19, 19]);
    assert.deepEqual(errors, []);
    console.log('PASS', file, 'HUD, pause, retry');
  } finally {
    await rpc('Target.disposeBrowserContext', { browserContextId });
  }
}
try {
  const [sdk, standalone] = process.argv.slice(2);
  await verify(sdk, true);
  await verify(standalone, false);
} finally {
  console.log(
    'SDK messages',
    logs.map((l) => l.slice(0, 95)),
  );
  ws.close();
}
