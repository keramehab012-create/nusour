// اختبار النسخة الاستاتيكية: يفتح الصفحات، يصوّرها، ويجرّب التسجيل والدخول والتعديل والشات
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE || 'http://localhost:4173';
const OUT = process.env.OUT || '/workspace/nusour-site/shots';
const CHROME = process.env.CHROME_BIN || 'google-chrome';
mkdirSync(OUT, { recursive: true });

const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--remote-debugging-port=0', '--user-data-dir=/tmp/nusour-static-profile',
    'about:blank',
], { stdio: ['ignore', 'pipe', 'pipe'] });

const wsUrl = await new Promise((resolve, reject) => {
    let buffer = '';
    const timer = setTimeout(() => reject(new Error('chrome did not start')), 20000);
    chrome.stderr.on('data', (chunk) => {
        buffer += chunk.toString();
        const match = buffer.match(/DevTools listening on (ws:\/\/\S+)/);
        if (match) { clearTimeout(timer); resolve(match[1]); }
    });
});

let nextId = 1;
const pending = new Map();
const ws = new WebSocket(wsUrl);
await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
        const { resolve, reject } = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) reject(new Error(JSON.stringify(message.error)));
        else resolve(message.result);
    }
});
function send(method, params = {}, sessionId) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
}

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, sessionId);
await send('Runtime.enable', {}, sessionId);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function evaluate(script) {
    const result = await send('Runtime.evaluate', { expression: '(async () => {' + script + '})()', awaitPromise: true, returnByValue: true }, sessionId);
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
}

async function evaluateSafe(script) {
    try { return await evaluate(script); } catch (error) { return null; }
}

async function go(route) {
    await send('Page.navigate', { url: BASE + route }, sessionId);
    await sleep(700);
}

async function shoot(route, width, name) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 2, mobile: width < 500 }, sessionId);
    await go(route);
    const metrics = await send('Page.getLayoutMetrics', {}, sessionId);
    const height = Math.min(Math.ceil(metrics.cssContentSize.height), 12000);
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: width < 500 }, sessionId);
    await sleep(350);
    const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }, sessionId);
    writeFileSync(path.join(OUT, name), Buffer.from(data, 'base64'));
    console.log('shot', name, width + 'x' + height);
}

const checks = [];
function check(name, ok, detail) {
    checks.push({ name, ok, detail });
    console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + String(detail).slice(0, 160) : ''));
}

// 1) صفحات عامة
await go('/index.html');
await evaluate("localStorage.clear(); localStorage.setItem('nusour_demo_session','null');");
await go('/index.html');
const homeText = await evaluate("return document.body.innerText;");
check('home has hero line', homeText.includes('من أول حزام لآخر بطولة'));
check('home has belts', homeText.includes('الأحزمة') && homeText.includes('أسود'));
check('home stats 12', homeText.includes('12'));
const anonTabs = await evaluate("return Array.from(document.querySelectorAll('.tabbar .tab')).map(t => t.innerText.trim()).join(',');");
check('no developer tab for anon', !anonTabs.includes('المطوّر'), anonTabs);

for (const [route, name] of [['/index.html', 'home'], ['/players.html', 'players'], ['/schedule.html', 'schedule'], ['/pay.html', 'pay'], ['/login.html', 'login'], ['/app.html', 'app']]) {
    await shoot(route, 390, name + '-390.png');
}
await shoot('/index.html', 1280, 'home-1280.png');
await shoot('/players.html', 1280, 'players-1280.png');
await shoot('/schedule.html', 1280, 'schedule-1280.png');
await shoot('/pay.html', 1280, 'pay-1280.png');

// 2) الجدول 6 أيام و12 حصة
await go('/schedule.html');
const scheduleText = await evaluate("return document.body.innerText;");
const dayCount = await evaluate("return document.querySelectorAll('.day').length;");
check('schedule 6 day cards', dayCount === 6, dayCount);
check('schedule no Thursday', !scheduleText.includes('الخميس فيه'));
check('schedule 12 slots', (scheduleText.match(/5:00 م/g) || []).length === 6 && (scheduleText.match(/6:00 م/g) || []).length === 6);

// 3) أرقام الدفع فاضية
await go('/pay.html');
const payText = await evaluate("return document.body.innerText;");
check('pay numbers blank', (payText.match(/الرقم لسه مش متسجل/g) || []).length === 3);

// 4) تسجيل لاعب جديد
await go('/players.html');
const registerResult = await evaluate(`
  const form = document.querySelector('form[data-action="register"]');
  form.querySelector('[name=full_name]').value = 'سيف الدين';
  form.querySelector('[name=guardian_phone]').value = '01011112222';
  form.querySelector('[name=pin]').value = '4321';
  form.requestSubmit();
  await new Promise(r => setTimeout(r, 300));
  return document.body.innerText;
`);
check('register notice', registerResult.includes('اللاعب اتسجّل'), registerResult.slice(0, 80));
const stored = await evaluate("const s = JSON.parse(localStorage.getItem('nusour_demo_v1')); return s.players.length;");
check('player stored', stored === 4, stored);

// 5) دخول المطوّر
await go('/login.html');
await evaluateSafe(`
  const form = document.querySelector('form[data-action="login-dev"]');
  form.querySelector('[name=email]').value = 'karim@nusour.app';
  form.querySelector('[name=password]').value = 'NusourDemo2026!';
  form.requestSubmit();
  await new Promise(r => setTimeout(r, 600));
`);
await sleep(1200);
const afterLogin = await evaluate("return location.pathname + '|' + document.body.innerText;");
check('dev login lands on developer', afterLogin.startsWith('/developer.html'), afterLogin.slice(0, 60));
check('developer page shows players', afterLogin.includes('نسبة التعلّم والحزام'));
check('dev tab visible', afterLogin.includes('المطوّر'));

// 6) تعديل نسبة وحزام لاعب
await evaluate(`
  const form = document.querySelector('form[data-action="player"][data-player-id="1"]');
  form.querySelector('[name=progress]').value = '90';
  form.querySelector('[name=belt][value=brown]').checked = true;
  form.requestSubmit();
  await new Promise(r => setTimeout(r, 300));
`);
const afterEdit = await evaluate("const s = JSON.parse(localStorage.getItem('nusour_demo_v1')); return JSON.stringify(s.players[0]);");
check('dev edit saved', afterEdit.includes('"progress":90') && afterEdit.includes('brown'), afterEdit);

// 7) أرقام الدفع من صفحة المطوّر
await evaluate(`
  const form = document.querySelector('form[data-action="site"]');
  form.querySelector('[name=pay_instapay]').value = '01098765432';
  form.requestSubmit();
  await new Promise(r => setTimeout(r, 300));
`);
await go('/pay.html');
const payAfter = await evaluate("return document.body.innerText;");
check('pay number appears', payAfter.includes('01098765432'));
check('pay blank count drops', (payAfter.match(/الرقم لسه مش متسجل/g) || []).length === 2);

// 8) شات الفريق
await go('/developer.html');
await evaluate(`
  const form = document.querySelector('form[data-action="chat"]');
  form.querySelector('[name=body]').value = 'رسالة اختبار من النسخة الاستاتيكية';
  form.requestSubmit();
  await new Promise(r => setTimeout(r, 300));
`);
const chatText = await evaluate("return document.body.innerText;");
check('chat message saved', chatText.includes('رسالة اختبار من النسخة الاستاتيكية'));
await shoot('/developer.html', 390, 'developer-390.png');
await shoot('/developer.html', 1280, 'developer-1280.png');

// 9) خروج ودخول لاعب
await evaluateSafe(`
  document.querySelector('form[data-action="logout"]').requestSubmit();
  await new Promise(r => setTimeout(r, 500));
`);
await sleep(1000);
await go('/login.html');
await evaluateSafe(`
  const form = document.querySelector('form[data-action="login-player"]');
  form.querySelector('[name=phone]').value = '01012345678';
  form.querySelector('[name=pin]').value = '1234';
  form.requestSubmit();
  await new Promise(r => setTimeout(r, 600));
`);
await sleep(1200);
const playerView = await evaluate("return location.pathname + '|' + document.body.innerText;");
check('player login lands on account', playerView.startsWith('/account.html'), playerView.slice(0, 50));
check('player sees own 90% brown', playerView.includes('90%') && playerView.includes('بني'));
check('player cannot see other players', !playerView.includes('محمود سيد حسن'));
const playerTabs = await evaluate("return Array.from(document.querySelectorAll('.tabbar .tab')).map(t => t.innerText.trim()).join(',');");
check('player has no developer tab', !playerTabs.includes('المطوّر'), playerTabs);
await shoot('/account.html', 390, 'player-account-390.png');
await shoot('/players.html', 390, 'player-players-390.png');

// 10) لاعب يحاول يفتح صفحة المطوّر
await go('/developer.html');
const blocked = await evaluate("return document.body.innerText;");
check('player blocked from developer page', blocked.includes('الصفحة دي للمطوّرين بس'));

const failed = checks.filter((item) => !item.ok);
console.log('\n' + (checks.length - failed.length) + '/' + checks.length + ' checks passed');
if (failed.length) console.log('failed:', failed.map((item) => item.name).join(', '));

ws.close();
chrome.kill('SIGKILL');
process.exit(failed.length ? 1 : 0);
