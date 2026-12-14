const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Inspect the actual triangles without exposing a test API to the page.
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(__dirname + '/fixture.js', 'utf8'), context);
vm.runInNewContext(fs.readFileSync(__dirname + '/../../src/model/model.js', 'utf8')
  .replace('window.GEModel = { mount }', 'window.geometry = { validate, buildMesh, height }'), context);
const { validate, buildMesh, height } = context.window.geometry;
const sample = context.window.sampleModel;

function check(plan) {
  const snapshot = JSON.stringify(plan);
  let rooms = 0, openings = 0;
  for (const floor of validate(plan)) {
    rooms += floor.rooms.length;
    for (const cut of [false, true]) {
      const mesh = buildMesh(floor, cut, () => {});
      assert.equal(mesh.anchors.length, floor.rooms.length);
      assert(mesh.vertices.every(Number.isFinite));
      const areas = floor.rooms.map(() => 0);
      for (let i = 0; i < mesh.vertices.length; i += 21) {
        const [x,y,z,,,,id,u,v,,,,,,a,b] = mesh.vertices.subarray(i, i + 21);
        if (id > 0) {
          assert.equal(z, 0);
          areas[id - 1] += Math.abs((u-x)*(b-y) - (v-y)*(a-x)) / 2;
        }
      }
      floor.rooms.forEach(({ polygon }, i) => {
        const twice = polygon.reduce((sum, [x, y], j) => {
          const [u,v] = polygon[(j+1) % polygon.length];
          return sum + x*v - y*u;
        }, 0);
        assert(Math.abs(Math.abs(twice)/2 - areas[i]) < 1);
      });

      for (const wall of floor.walls) {
        // Each wall block consists of a horizontal cap and four sides.
        const { vertices } = buildMesh({ rooms: [], walls: [wall] }, cut, () => {});
        const blocks = [];
        for (let i = 0; i < vertices.length; i += 42) {
          if (vertices[i + 6] !== 0) continue; // threshold
          const distance = j => (vertices[j]-wall.from[0])*wall.ux + (vertices[j+1]-wall.from[1])*wall.uy;
          blocks.push({ start: distance(i), end: distance(i + 7), top: vertices[i+2], base: vertices[i+44] });
          i += 4 * 42;
        }
        let cursor = 0;
        const expected = [];
        const top = cut ? height.cut : height.wall;
        for (const { offsetMm, widthMm, kind } of wall.gaps) {
          if (!cut) openings++;
          if (cursor < offsetMm) expected.push([cursor, offsetMm, 0, top]);
          cursor = offsetMm + widthMm;
          if (kind === 'window') expected.push([offsetMm, cursor, 0, height.sill]);
          if (!cut) expected.push([offsetMm, cursor, kind === 'window' ? height.windowTop : height.door, top]);
        }
        if (cursor < wall.length) expected.push([cursor, wall.length, 0, top]);
        assert.equal(blocks.length, expected.length);
        blocks.forEach(({ start, end, base, top }, i) => {
          const [x, y, low, high] = expected[i];
          assert(Math.abs(x-start) < .01 && Math.abs(y-end) < .01);
          assert.equal(base, low);
          assert.equal(top, high);
        });
      }
    }
  }
  assert.equal(JSON.stringify(plan), snapshot);
  console.log('Verified both wall modes, 2 levels, %d rooms, %d openings', rooms, openings);
}

check(sample);
const diagonal = structuredClone(sample);
diagonal.floors[0].walls.push({id:'slope', from:[8000,6000], to:[2000,1500], thicknessMm:180});
diagonal.floors[0].openings.push({wallId:'slope', offsetMm:1700, widthMm:900, kind:'door'});
check(diagonal);
for (const breakPlan of [
  f => f.rooms[0].polygon.push(f.rooms[0].polygon[0]),
  f => f.rooms[1].id = f.rooms[0].id,
  f => f.walls[0].to = f.walls[0].from,
  f => f.walls[0].thicknessMm = -5,
  f => f.openings[0].wallId = 'unknown',
  f => f.openings[0].widthMm = 1e5,
  f => f.openings[0].kind = 'other',
  f => f.openings.push(f.openings[0])
]) {
  const plan = structuredClone(sample);
  breakPlan(plan.floors[1]);
  assert.throws(() => validate(plan), /Invalid GEModel plan/);
}
if (process.argv[2]) check(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')));
