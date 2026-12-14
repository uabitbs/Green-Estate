const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const demo = require('./standalone.cjs');
const plan = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : null;
const issues = [];

async function run(browser, width) {
  const mobile = width < 500;
  const page = await browser.newPage({
    viewport: { width, height: mobile ? 844 : 900 }, hasTouch: mobile, isMobile: mobile,
    reducedMotion: mobile ? 'reduce' : 'no-preference', offline: true
  });
  page.setDefaultTimeout(5000);
  page.on('pageerror', err => issues.push(err.message));
  page.on('request', req => issues.push(req.url()));
  await page.evaluate(() => {
    window.draws = 0;
    const proto = WebGLRenderingContext.prototype;
    const draw = proto.drawArrays;
    proto.drawArrays = function (...args) {
      window.draws++;
      return draw.apply(this, args);
    };
  });
  await page.setContent(demo);
  const el = s => page.locator(s);
  const canvas = el('canvas');
  const activate = target => mobile ? target.tap() : target.click();
  const marker = () => el('.gem-marks span').first().boundingBox();
  const settle = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await canvas.waitFor();
  await settle();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  const draws = await page.evaluate(() => window.draws);
  assert(draws > 0);
  await settle();
  assert.equal(await page.evaluate(() => window.draws), draws, 'idle render loop');
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  const initial = await marker();
  const clickAt = (x, y) => mobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
  // Hit the floor directly, clear of the label.
  await clickAt(initial.x - (mobile ? 6 : 20), initial.y + 8);
  assert.equal(await el('.gem-rooms [aria-pressed=true] span').innerText(), '1-1');
  if (process.env.GE_SCREENSHOTS) {
    await settle();
    await page.screenshot({path: path.join(process.env.GE_SCREENSHOTS, 'demo-' + width + '.png'), fullPage:true});
  }
  await activate(el('[data-level="2"]'));
  assert.equal(await el('.gem-rooms [aria-pressed=true]').count(), 0);
  await el('.gem-rooms button').last().press('Enter');
  assert.equal(await el('.gem-rooms [aria-pressed=true] span').innerText(), '2-4');
  await activate(el('.gem-walls'));
  await settle();
  assert.equal(await el('.gem-marks span:visible').count(), 0);
  await activate(el('[data-action="reset"]'));
  await activate(el('[data-level="1"]'));
  await page.evaluate(() => window.scrollTo(0, 0));
  await canvas.press('ArrowRight');
  await settle();
  assert.notDeepEqual(await marker(), initial);
  await canvas.press('Home');
  await settle();
  assert.deepEqual(await marker(), initial);

  const bounds = await canvas.boundingBox();
  const x = bounds.x + bounds.width/2, y = bounds.y + bounds.height/2;
  if (mobile) {
    const session = await page.context().newCDPSession(page);
    const touch = (type, ...points) => session.send('Input.dispatchTouchEvent', {
      type, touchPoints: points.map((offset, id) => ({x: x + offset, y, id}))
    });
    await touch('touchStart', -35, 35);
    await touch('touchMove', -54, 54);
    await touch('touchEnd');
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 65, y - 25);
    await page.mouse.up();
    await settle();
    assert.notDeepEqual(await marker(), initial);
    await canvas.press('Home');
    await page.mouse.wheel(0, -180);
  }
  await page.waitForFunction(left => document.querySelector('.gem-marks span').getBoundingClientRect().x < left - 3, initial.x);
  assert.equal(await el('.gem-rooms [aria-pressed=true]').count(), 0, 'drag selected room');
  assert(await page.evaluate(() => document.querySelector('footer')
    .dispatchEvent(new WheelEvent('wheel', { bubbles:true, cancelable:true, deltaY:50 }))));
  await activate(el('[data-action="reset"]'));
  await settle();
  assert.deepEqual(await marker(), initial);
  if (process.env.GE_SCREENSHOTS && mobile) {
    await activate(el('[data-level="2"]'));
    await activate(el('.gem-walls'));
    await page.waitForTimeout(300); // allow Chromium's tap highlight to clear
    await page.screenshot({path: path.join(process.env.GE_SCREENSHOTS, 'demo-walls.png'), fullPage:true});
  }

  await page.evaluate(() => {
    viewer.destroy();
    viewer.destroy();
    const bad = structuredClone(sampleModel);
    bad.floors[1].rooms[0].polygon[0][0] = NaN;
    for (const data of [null, {}, bad, { ...sampleModel, unit:'KR49-1' }]) {
      if (GEModel.mount(root, data) !== null || root.children.length) throw Error('Accepted invalid plan');
    }
    const proto = HTMLCanvasElement.prototype;
    const getContext = proto.getContext;
    proto.getContext = () => null;
    const result = GEModel.mount(root, sampleModel);
    proto.getContext = getContext;
    if (result !== null || root.children.length) throw Error('Failed 2D fallback');
    for (let i = 0; i < 5; i++) {
      const instance = GEModel.mount(root, sampleModel, {onRoomSelect() { throw Error('Stale listener'); }});
      instance.setLevel(2);
      const old = root.querySelector('.gem-rooms button');
      instance.destroy();
      old.click();
      instance.setLevel(1);
      if (root.children.length) throw Error('Stale viewer');
    }
    window.lost = 0;
    GEModel.mount(root, sampleModel, {onUnavailable() { window.lost++; }});
    root.querySelector('canvas').getContext('webgl').getExtension('WEBGL_lose_context').loseContext();
  });
  await page.waitForFunction(() => window.lost === 1 && !root.children.length);
  const counts = await page.evaluate(input => {
    const data = input || sampleModel;
    const selected = [];
    const instance = GEModel.mount(root, data, {level: 2, onRoomSelect(id) { selected.push(id); }});
    for (const level of [2, 1]) {
      instance.setLevel(level);
      const floor = data.floors.find(f => f.level === level);
      const buttons = root.querySelectorAll('.gem-rooms button');
      if (buttons.length !== floor.rooms.length) throw Error('Missing rooms');
      buttons.forEach((button, i) => {
        button.click();
        if (button.getAttribute('aria-pressed') !== 'true' || selected.at(-1) !== floor.rooms[i].id ||
          !button.textContent.includes(floor.rooms[i].labelLt)) throw Error('Wrong room');
      });
    }
    window.testInstance = instance;
    return selected.length;
  }, plan);
  for (const level of [1, 2]) {
    await page.evaluate(level => window.testInstance.setLevel(level), level);
    await settle();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert(await page.evaluate(() => !document.querySelector('canvas').getContext('webgl').getError()));
  }
  await page.evaluate(() => window.testInstance.destroy());
  assert.deepEqual(issues, []);
  console.log(width, 'px, offline, selection callbacks:', counts, 'OK');
  await page.close();
}

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM || undefined});
  try {
    console.log('Chromium', browser.version());
    for (const width of [1440, 390, 360]) await run(browser, width);
  } finally { await browser.close(); }
})();
