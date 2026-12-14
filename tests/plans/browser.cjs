const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');

(async () => {
  const html = fs.readFileSync(process.argv[2], 'utf8');
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM});
  try {
    for (const [width,height] of [[320,568],[390,844],[760,920],[768,1024],[1280,800],[1920,1080]]) {
      const touch = width <= 760;
      const page = await browser.newPage({viewport:{width,height}, hasTouch:touch,
        reducedMotion:touch ? 'reduce' : 'no-preference'});
      const errors = [];
      page.on('pageerror', error=>errors.push(String(error)));
      page.on('request', request=>errors.push(request.url()));
      const loc = selector=>page.locator(selector);
      const activate = el=>touch ? el.tap() : el.click();
      const fits = async () => assert.ok(await page.evaluate(() =>
        document.documentElement.scrollWidth <= innerWidth &&
        document.querySelector('.gep-tools').scrollWidth <= document.querySelector('.gep-tools').clientWidth));
      await page.setContent(html);
      await fits();
      for (const level of [1,2]) {
        await activate(loc('[data-level="'+level+'"]'));
        const ids = await page.evaluate(n=>data.floors[n-1].rooms.map(r=>r.id),level);
        assert.equal(await loc('.gep-target').count(),ids.length);
        for (const [i,id] of ids.entries()) {
          const pin = loc('.gep-pin').nth(i);
          const box = await pin.boundingBox();
          const x = box.x+box.width/2, y = box.y+box.height/2;
          await page.evaluate(()=>delete document.body.dataset.selected);
          if (touch) await page.touchscreen.tap(x,y);
          else await page.mouse.click(x,y);
          assert.equal(await page.getAttribute('body','data-selected'),id);
          assert.equal(await loc('.gep-rooms [aria-pressed=true] .gep-id').innerText(),id);
          assert.ok(await loc('.gep-picked').isVisible());
          await fits();
        }
        await loc('.gep-target').first().press('Enter');
        assert.equal(await page.getAttribute('body','data-selected'),ids[0]);
        await loc('.gep-target').nth(1).press('Space');
        assert.equal(await page.getAttribute('body','data-selected'),ids[1]);
        await loc('.gep-rooms button').last().press('Space');
        assert.equal(await page.getAttribute('body','data-selected'),ids.at(-1));
        await activate(loc('.gep-switch'));
        assert.equal(await loc('.gep-furniture').isVisible(),false);
        await activate(loc('.gep-switch'));
        assert.equal(await loc('.gep-furniture').isVisible(),true);
        for (let i=0;i<4;i++) await activate(loc('[data-zoom=in]'));
        assert.ok(await loc('[data-zoom=in]').isDisabled());
        assert.ok(await loc('.gep-scroll').evaluate(el=>el.scrollTop>0 && el.scrollLeft>0));
        await activate(loc('[data-zoom=out]'));
        await activate(loc('[data-zoom=reset]'));
        assert.ok(await loc('[data-zoom=out]').isDisabled());
        await fits();
      }
      const result = await page.evaluate(()=>{
        viewer.setLevel(1);
        const root = document.querySelector('#plans');
        const other = GEPlans.mount(root,data,{level:2});
        const unique = new Set([...root.querySelectorAll('[id]')].map(e=>e.id)).size === root.querySelectorAll('[id]').length;
        const counts = [...root.querySelectorAll('.gep')].map(el=>el.querySelectorAll('.gep-target').length);
        other.destroy();
        viewer.destroy();
        viewer.destroy();
        for (let i=0;i<5;i++) GEPlans.mount(root,data).destroy();
        return [unique,counts,root.children.length];
      });
      assert.deepEqual(result,[true,[4,6],0]);
      assert.deepEqual(errors,[]);
      console.log(width,height,'OK');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
