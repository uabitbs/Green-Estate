const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');

const sizes = {desktop: [720, 450], mobile: [390, 844]};
const scenarios = ['project', 'return', 'menu'];
const modes = ['animated', 'reduced'];
const [size, scenario, mode] = process.argv.slice(2);

// Run sequentially so each native canvas and its buffers die with the worker.
if (!scenario) {
  for (const viewport of size ? [size] : Object.keys(sizes)) {
    for (const test of scenarios) {
      for (const motion of modes) {
        execFileSync(process.execPath, [__filename, viewport, test, motion], {stdio: 'inherit'});
      }
    }
  }
  process.exit(0);
}

async function run() {
  assert(Object.hasOwn(sizes, size) && scenarios.includes(scenario) && modes.includes(mode));
  const [w, h] = sizes[size];
  const reduce = mode === 'reduced';
  const driver = require('./driver.cjs');
  const {createCanvas, loadImage} = require('@napi-rs/canvas');
  const get = file => loadImage(require('node:path').join(__dirname, '../assets', file));
  const [photo, unlit] = await Promise.all([get('oak.png'), get('oak-flight.png')]);
  photo.addEventListener = unlit.addEventListener = () => {};
  const light = createCanvas(1586, 992), flight = createCanvas(w, h);
  light.style = {};
  flight.style = {};
  light.hidden = flight.hidden = true;
  const hash = scenario === 'menu' ? '#projektai' : '';
  const d = driver(w, h, reduce, true, {light, flight, photo, unlit, factory: createCanvas, hash});
  const {node, click, step, key, settle} = d;

  function pass(frames) {
    for (let i = 0; i < frames; i++) {
      step(75);
      // Materialize each visible frame so Skia can release pending draw commands.
      if (!flight.hidden) flight.data();
      if (!light.hidden) light.data();
    }
  }

  function home() {
    assert(node('inside').hidden);
    assert(!node('home').inert);
    assert(!node('motion').hidden);
    assert(flight.hidden);
  }

  function show() {
    assert(!node('inside').inert);
    assert(node('home').inert);
    assert(!node('inside').hidden);
    assert(flight.hidden);
    assert(node('motion').hidden);
    assert.equal(d.queue, 0);
  }

  if (scenario === 'project') {
    home();
    const contacts = require('../src/contacts.json');
    function checkContacts() {
      node('.contact').fire('click');
      assert(node('dialog').open && !node('#contacts').hidden);
      const fields = node('#contacts').children;
      const links = fields.filter(field => field.href).map(field => field.href);
      assert.deepEqual(links, [
        ...(contacts.phone ? ['tel:' + contacts.phone] : []),
        ...(contacts.email ? ['mailto:' + contacts.email] : [])
      ]);
      const details = fields.find(field => !field.href);
      const values = (details?.children || []).filter((_, i) => i % 2).map(item => item.textContent);
      assert.deepEqual(values, [
        contacts.address, contacts.companyCode, contacts.vatCode,
        contacts.iban?.match(/.{1,4}/g)?.join(' ')
      ].filter(Boolean));
      node('#close').fire('click');
      assert(!node('dialog').open);
    }
    checkContacts();
    node('.about').fire('click');
    assert(node('#contacts').hidden);
    node('#close').fire('click');
    assert(!node('design').svg);
    node('.projects').fire('click');
    if (!reduce) {
      pass(12);
      assert(!flight.hidden);
      assert(node('inside').hidden);
      pass(23);
      assert(!node('inside').hidden);
      assert(node('inside').inert);
    }
    pass(42);
    show();
    assert(node('design').svg);
    node('stage').fire('pointermove', {pointerType: 'mouse', target: node('view0')});
    settle();
    click('view0');
    assert.equal(d.location.hash, '#projektai/gureliu-slenis');
    assert(!node('detail').hidden);
    assert(node('inside').inert);
    checkContacts();
    node('zoomShot').onclick();
    assert(node('picture').open);
    key('Escape');
    assert(!node('detail').hidden);
    node('picture').close();
    key('Escape');
    settle();
    show();
    assert.equal(d.location.hash, '#projektai');
    d.location.hash = '#projektai/sklypas-namams';
    d.win.fire('hashchange');
    pass(38);
    home();
    assert(node('detail').hidden);
  } else if (scenario === 'return') {
    home();
    d.location.hash = '#projektai/gureliu-slenis';
    d.win.fire('hashchange');
    assert(!node('detail').hidden);
    node('toProjects').fire('click');
    settle();
    show();
    click('home');
    pass(38);
    home();
    node('.projects').fire('click');
    if (!reduce) {
      pass(16);
      assert(!flight.hidden);
      key('Escape');
      pass(20);
      home();
      node('.projects').fire('click');
    }
    pass(42);
    show();
  } else {
    show();
    key('Escape');
    pass(37);
    home();
    node('.menu').fire('click');
    assert(node('dialog').open);
    node('nav').children[0].onclick();
    pass(41);
    show();
  }
  console.log('Passed', w, h, scenario, mode);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
