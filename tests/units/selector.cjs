const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {chromium} = require('playwright');

const repo = path.resolve(__dirname, '../..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ge-units-'));
const file = name => path.join(temp, name);
const put = (name, value) => fs.writeFileSync(file(name), value);
const build = (...args) => execFileSync('python3', ['build.py', ...args], {cwd:temp});
const preview = ['--units-preview', 'preview.html'];
const url = 'http://localhost/preview.html';
const project = '#projektai/gureliu-slenis';
const issues = [];

function prepare() {
  // Always start without sibling modules, even in a combined checkout.
  fs.copyFileSync(path.join(repo,'build.py'),file('build.py'));
  fs.cpSync(path.join(repo,'src'),file('src'),{
    recursive:true, filter:src => !['plans','model'].includes(path.basename(src))
  });
  fs.symlinkSync(path.join(repo,'assets'),file('assets'),'dir');
  fs.mkdirSync(file('src/plans'));
  fs.mkdirSync(file('src/model'));
  build(...preview);
  build(...preview,'--check');
  const html = fs.readFileSync(file('preview.html'),'utf8');
  assert(!/commercial\.jpg|residential\.jpg|Sklypas verslui|Sklypas namams/.test(html));
  assert(html.includes('id="unitData">null</script>'));
  assert.throws(()=>execFileSync('python3',['build.py','--units-preview','index.html'],
    {cwd:temp,stdio:'ignore'}));
}

async function open(browser,width) {
  const page = await browser.newPage({
    viewport:{width,height:width===360?800:900},hasTouch:width===360,
    isMobile:width===360,reducedMotion:'reduce'
  });
  page.setDefaultTimeout(5000);
  page.on('pageerror',error=>issues.push(error.message));
  // Only serve the built document. Every subrequest is a failure.
  await page.route('**/*',route=>{
    if(route.request().url()===url)return route.fulfill({path:file('preview.html')});
    issues.push(route.request().url());
    return route.abort();
  });
  await page.goto(url+project);
  await page.evaluate(()=>document.fonts.ready);
  await page.locator('#units').waitFor();
  return page;
}

async function fits(page) {
  assert.deepEqual(await page.evaluate(()=>['detail','units','unitViews'].filter(id=>{
    const el = document.getElementById(id);
    return el.scrollWidth > el.clientWidth;
  })),[]);
}

async function standalone(browser,width) {
  const page = await open(browser,width);
  const el = selector=>page.locator(selector);
  const choose = selector=>width===360?el(selector).tap():el(selector).click();
  const radio = (name,value)=>choose('input[name="'+name+'"][value="'+value+'"]');
  const key = name=>page.keyboard.press(name);
  await choose('#unitJump');
  assert.equal(await page.evaluate(()=>document.activeElement.name),'house');
  await fits(page);
  for(const house of ['KR45','KR47','KR49']){
    await radio('house',house);
    for(const flat of [1,2]){
      await radio('flat',flat);
      for(const level of [1,2]){
        await radio('level',level);
        assert.equal(await el('#unitCode').textContent(),house+'-'+flat);
        assert.equal(await el('#unitRoomsTitle').textContent(),level+' aukštas · Patalpos');
        assert.match(await el('#unitNotice').innerText(),/dar nepaskelbti/);
        assert(await el('#unitViews').isHidden());
        assert.equal(await el('#unitRooms li').count(),0);
        await fits(page);
      }
    }
  }
  await choose('#unitContact');
  assert.equal(await el('dialog[open] h2').innerText(),'Kontaktai');
  assert.match(await el('dialog[open] p').innerText(),/KR49-2 · 2 aukštas/);
  assert.equal(await el('#contacts a:visible').count(),2);
  if(width===360)await choose('#close');
  else await key('Escape');
  assert.equal(await el('#unitCode').innerText(),'KR49-2');
  assert(await el('[name="level"][value="2"]').isChecked());
  assert.equal(await page.evaluate(()=>document.activeElement.id),'unitContact');
  await key('Shift+Tab');
  await key('ArrowLeft');
  assert(await el('[name="level"][value="1"]').isChecked());
  await key('Shift+Tab');
  await key('ArrowLeft');
  await key('Shift+Tab');
  await key('ArrowRight');
  assert.equal(await el('#unitCode').innerText(),'KR45-1');
  assert.equal(await el('#thumbs button[aria-pressed=true]').evaluate(b=>b===b.parentNode.firstChild),true);
  await key('Tab');
  await key('Tab');
  await key('ArrowRight');
  await key('Tab');
  await key('Enter');
  assert.match(await el('dialog[open] p').innerText(),/KR45-1 · 2 aukštas/);
  await key('Escape');
  if(process.env.GE_SCREENSHOTS){
    await page.setViewportSize({width,height:width===360?800:565});
    await el('#units').evaluate(node=>node.scrollIntoView());
    await fits(page);
    await page.screenshot({path:path.join(process.env.GE_SCREENSHOTS,'units-'+width+'.png')});
  }
  await choose('#zoomShot');
  await key('ArrowRight');
  assert(await el('#thumbs button:last-child[aria-pressed=true]').count());
  await key('Escape');
  await choose('.story [data-do=contact]');
  assert(await el('dialog[open] p').isHidden());
  await key('Escape');
  await key('Escape');
  assert(await el('#units').isHidden());
  await page.goBack();
  await el('#units').waitFor();
  assert(await el('[name="level"][value="2"]').isChecked());
  await page.close();
  console.log('Passed',width,'all units, floors, keyboard, contact return, gallery and history');
}

// An isolated contract fixture. No sample files enter src/ or the offline deliverable.
const sample = {version:1,unit:'KR45-1',widthMm:4000,depthMm:3000,
  floors:[1,2].map(level=>({level,walls:[],openings:[],rooms:[{
    id:level+'-1',labelLt:level===1?'TEST_Koridorius':'TEST_Kambarys',
    areaM2:level===1?null:12.5,polygon:[[0,0],[4000,0],[4000,3000],[0,3000]]
  }]}))};
const plan = value=>put('src/plans/kr45-1.json',JSON.stringify(value));
function mock(api){
  return `window.${api}={mount(root,data,{level,onRoomSelect}){
    if(window.fail3D && '${api}'==='GEModel')throw Error('No graphics context');
    const btn=document.createElement('button');
    root.append(btn);
    function setLevel(n){
      btn.textContent='${api} '+n;
      btn.onclick=()=>onRoomSelect(data.floors[n-1].rooms[0].id);
    }
    setLevel(level);
    return {setLevel,destroy(){window.disposed=(window.disposed||0)+1;btn.remove()}};
  }};`;
}

async function contract(browser) {
  for(const invalid of [{unit:'KR47-1'},{test:true},{demo:true},{draft:true}]){
    plan({...sample,...invalid});
    build(...preview);
    assert(!fs.readFileSync(file('preview.html'),'utf8').includes('TEST_Koridorius'));
  }
  plan(sample);
  build(...preview);
  let page = await open(browser,360);
  assert(await page.locator('#unitViews').isHidden());
  assert.match(await page.locator('#unitNotice').innerText(),/nepasiekiama/);
  assert.equal(await page.locator('#unitRooms').innerText(),'1-1 · TEST_Koridorius');
  await page.close();
  put('src/plans/plans.js',mock('GEPlans'));
  build(...preview);
  page = await open(browser,1440);
  assert(await page.locator('[data-view="3D"]').isHidden());
  assert.equal(await page.locator('#unitViewer').innerText(),'GEPlans 1');
  await page.close();
  put('src/model/model.js',mock('GEModel'));
  build();
  assert(!/unitViewer|TEST_Koridorius|GEModel|GEPlans/.test(fs.readFileSync(file('index.html'),'utf8')));
  build(...preview);
  for(const width of [360,1440]){
    page = await open(browser,width);
    const el = s=>page.locator(s);
    await el('[name=level][value="2"]').click();
    assert.equal(await el('#unitViewer').innerText(),'GEPlans 2');
    assert.match(await el('#unitRooms').innerText(),/TEST_Kambarys\s+12,5 m²/);
    await el('[data-view="3D"]').click();
    assert.equal(await el('#unitViewer').innerText(),'GEModel 2');
    await el('#unitViewer button').click();
    assert.equal(await el('#unitRooms [aria-current]').getAttribute('data-room'),'2-1');
    await fits(page);
    for(const house of ['KR45','KR47','KR49']){
      await el('[name=house][value="'+house+'"]').click();
      for(const flat of [2,1]){
        await el('[name=flat][value="'+flat+'"]').click();
        if(house==='KR45'&&flat===1)continue;
        assert(await el('#unitViews').isHidden());
        assert.equal(await el('#unitViewer').innerHTML(),'');
        assert.equal(await el('#unitRooms').innerHTML(),'');
      }
    }
    await el('[name=house][value=KR45]').click();
    await el('[data-view="2D"]').click();
    await page.evaluate(()=>window.fail3D=true);
    await el('[data-view="3D"]').click();
    assert(await el('[data-view="3D"]').isHidden());
    assert.equal(await el('#unitViewer').innerText(),'GEPlans 2');
    const before = await page.evaluate(()=>window.disposed);
    await el('#toProjects').click();
    assert.equal(await page.evaluate(()=>window.disposed),before+1);
    await page.close();
  }
  console.log('Passed build isolation, room list, renderer contract, teardown and fallback');
}

(async()=>{
  let browser;
  try{
    prepare();
    browser = await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
    for(const width of [360,1440])await standalone(browser,width);
    await contract(browser);
    assert.deepEqual(issues,[]);
  }finally{
    await browser?.close();
    fs.rmSync(temp,{recursive:true,force:true});
  }
})().catch(error=>{console.error(error);process.exitCode=1});
