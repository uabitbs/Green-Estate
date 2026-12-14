const assert = require('node:assert/strict');
const plan = require('../../src/plans/kr45-1.json');

assert.equal(plan.version, 1);
assert.equal(plan.unit, 'KR45-1');
assert.equal(plan.widthMm, 500 + 6800 + 250);
assert.equal(plan.depthMm, 500 + 9450 + 500);
assert.deepEqual(plan.floors.map(f => [f.level, f.rooms.length]), [[1, 4], [2, 6]]);
const areas = [578, 629, 243, 4814, 506, 1279, 1201, 398, 1135, 1190];
const ids = new Set();
function identify(id) {
  assert.ok(id && !ids.has(id), id);
  ids.add(id);
}
function inBounds([x, y]) {
  assert.ok(0 <= x && x <= plan.widthMm && 0 <= y && y <= plan.depthMm);
}
function contains(polygon, x, y) {
  return polygon.filter(([a,b], i) => {
    const [c,d] = polygon[(i+1) % polygon.length];
    return a === c && a > x && (b > y) !== (d > y);
  }).length % 2;
}

let index = 0;
for (const floor of plan.floors) {
  const { rooms, walls, openings, stair, level } = floor;
  for (const { id, labelLt, areaM2, polygon, labelPoint } of rooms) {
    identify(id);
    assert.equal(id, '1-' + (++index));
    assert.ok(labelLt);
    assert.equal(areaM2, areas[index-1] / 100);
    assert.ok(contains(polygon, ...labelPoint));
    assert.equal(new Set(polygon.map(String)).size, polygon.length);
    polygon.forEach(([x,y], i) => {
      inBounds([x,y]);
      const [a,b] = polygon[(i+1) % polygon.length];
      assert.ok(x === a || y === b);
    });
  }
  const rectangles = [];
  for (const { id, from, to, thicknessMm } of walls) {
    identify(id);
    const [x,y] = from, [a,b] = to, half = thicknessMm / 2;
    assert.ok(half > 0 && ((x === a && y < b) || (y === b && x < a)));
    const length = a-x+b-y;
    const cuts = openings.filter(o => o.wallId === id).sort((l,r) => l.offsetMm-r.offsetMm);
    let cursor = 0;
    for (const cut of [...cuts, {offsetMm: length, widthMm: 0}]) {
      assert.ok(cursor <= cut.offsetMm, id);
      const rect = y === b ? [x+cursor,y-half,x+cut.offsetMm,y+half]
                          : [x-half,y+cursor,x+half,y+cut.offsetMm];
      inBounds(rect.slice(0,2));
      inBounds(rect.slice(2));
      rectangles.push(rect);
      cursor = cut.offsetMm + cut.widthMm;
    }
  }
  assert.equal(openings.length, level === 1 ? 7 : 11);
  for (const cut of openings) {
    assert.ok(walls.some(w => w.id === cut.wallId));
    assert.ok(['door','window'].includes(cut.kind) && cut.widthMm > 0);
    if (cut.glazed) assert.ok(cut.leafOffsetMm + cut.leafWidthMm <= cut.widthMm);
  }
  // Sample each cell induced by all wall and polygon edges, including narrow returns.
  const polygons = rooms.map(r => r.polygon);
  if (level === 2) polygons.push(stair.polygon);
  function centers(axis) {
    const edges = new Set([...polygons.flat().map(p => p[axis]),
      ...rectangles.flatMap(r => [r[axis], r[axis+2]])]);
    return [...edges].sort((a,b) => a-b).map((v,i,list) => (v+list[i-1])/2).slice(1);
  }
  for (const x of centers(0)) for (const y of centers(1)) {
    const count = polygons.filter(p => contains(p,x,y)).length +
      rectangles.filter(([a,b,c,d]) => a < x && x < c && b < y && y < d).length;
    assert.ok(count <= 1, 'Overlap at ' + [level,x,y]);
  }
}
for (const key of ['polygon','turn','treadX','fan']) {
  assert.deepEqual(plan.floors[0].stair[key], plan.floors[1].stair[key]);
}
console.log('KR45-1: 2 floors, 10 rooms, 20 walls, 18 wall openings and aligned stairs OK');
