(function () {
  'use strict';

  // Demonstration parameters in mm. No vertical dimensions are inferred from the plan.
  const height = { wall: 2700, door: 2100, sill: 800, windowTop: 2200, cut: 1250 };
  const positive = n => Number.isFinite(n) && n > 0;
  const named = s => typeof s === 'string' && s.trim().length > 0;
  const requirePlan = valid => {
    if (!valid) throw new Error('Invalid GEModel plan');
  };

  function validate(data) {
    requirePlan(data.version === 1 && data.unit === 'KR45-1' &&
      positive(data.widthMm) && positive(data.depthMm) &&
      Array.isArray(data.floors) && data.floors.length === 2);
    const point = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) &&
      p[0] >= 0 && p[0] <= data.widthMm && p[1] >= 0 && p[1] <= data.depthMm;
    const ids = new Set();
    return [1, 2].map(level => {
      const floor = data.floors.find(f => f.level === level);
      requirePlan(floor && Array.isArray(floor.rooms) && floor.rooms.length &&
        Array.isArray(floor.walls) && floor.walls.length && Array.isArray(floor.openings));
      for (const { id, labelLt, polygon } of floor.rooms) {
        requirePlan(named(id) && !ids.has(id) && named(labelLt) &&
          Array.isArray(polygon) && polygon.length >= 3 && polygon.every(point));
        ids.add(id);
        let area = 0;
        polygon.forEach(([x, y], i) => {
          const [u, v] = polygon[(i + 1) % polygon.length];
          requirePlan(x !== u || y !== v);
          area += x * v - y * u;
        });
        requirePlan(Math.abs(area) > 0);
      }
      const walls = new Map();
      for (const { id, from, to, thicknessMm } of floor.walls) {
        requirePlan(named(id) && !walls.has(id) && point(from) && point(to) && positive(thicknessMm));
        const dx = to[0] - from[0], dy = to[1] - from[1];
        const length = Math.hypot(dx, dy);
        requirePlan(positive(length));
        walls.set(id, { from, length, ux: dx / length, uy: dy / length, thicknessMm, gaps: [] });
      }
      for (const gap of floor.openings) {
        requirePlan(walls.has(gap.wallId) && ['door', 'window'].includes(gap.kind) &&
          Number.isFinite(gap.offsetMm) && gap.offsetMm >= 0 && positive(gap.widthMm));
        walls.get(gap.wallId).gaps.push(gap);
      }
      for (const wall of walls.values()) {
        let end = 0;
        wall.gaps.sort((a, b) => a.offsetMm - b.offsetMm);
        for (const gap of wall.gaps) {
          requirePlan(gap.offsetMm >= end);
          end = gap.offsetMm + gap.widthMm;
          requirePlan(end <= wall.length + 1e-6);
        }
      }
      const stair = floor.stair;
      if (stair) {
        requirePlan(Array.isArray(stair.polygon) && stair.polygon.length >= 3 && stair.polygon.every(point));
        if (stair.treadX) requirePlan(Array.isArray(stair.treadX) && stair.treadX.every(Number.isFinite) &&
          point(stair.turn) && Array.isArray(stair.fan) && stair.fan.every(point));
      }
      return { rooms: floor.rooms, walls: [...walls.values()], stair, level };
    });
  }

  // Split a simple polygon into trapezoids between consecutive vertex heights.
  // Pairing intersections from left to right also handles concave rooms.
  function floorMesh(polygon, quad) {
    const rows = [...new Set(polygon.map(p => p[1]))].sort((a, b) => a - b);
    let anchor, best = 0;
    for (let i = 1; i < rows.length; i++) {
      const top = rows[i - 1], bottom = rows[i], mid = (top + bottom) / 2;
      const edges = [];
      polygon.forEach(([x, y], j) => {
        const [u, v] = polygon[(j + 1) % polygon.length];
        if ((y < mid) === (v < mid)) return;
        const at = row => x + (u - x) * (row - y) / (v - y);
        edges.push({ at, center: at(mid) });
      });
      edges.sort((a, b) => a.center - b.center);
      for (let k = 0; k < edges.length; k += 2) {
        const left = edges[k], right = edges[k + 1];
        quad([left.at(top), top], [right.at(top), top],
          [right.at(bottom), bottom], [left.at(bottom), bottom]);
        const size = (right.center - left.center) * (bottom - top);
        if (size > best) {
          anchor = [(left.center + right.center) / 2, mid];
          best = size;
        }
      }
    }
    return anchor;
  }

  function buildMesh(floor, cut, shade) {
    const vertices = [];
    function face(points, rgb, room = 0) {
      for (const i of [0, 1, 2, 0, 2, 3]) {
        const [x, y, z = 0] = points[i];
        vertices.push(x, y, z, ...rgb, room);
      }
    }
    const anchors = floor.rooms.map(({ polygon, labelPoint }, index) => {
      const auto = floorMesh(polygon, (...points) => face(points, [236, 231, 211], index + 1));
      return Array.isArray(labelPoint) && labelPoint.length === 2 && labelPoint.every(Number.isFinite)
        ? labelPoint : auto;
    });
    if (floor.level === 2 && floor.stair?.polygon) {
      // Neutral plan symbol only. The stair rise is unknown.
      floorMesh(floor.stair.polygon, (...points) => face(points, [192, 202, 189], -1));
    }

    const top = cut ? height.cut : height.wall;
    for (const { from, length, ux, uy, thicknessMm, gaps } of floor.walls) {
      // Distances are measured along the directed axis, even for reversed or oblique walls.
      function point(d, side, z) {
        const r = side * thicknessMm / 2;
        return [from[0] + ux * d - uy * r, from[1] + uy * d + ux * r, z];
      }
      function block(start, end, low = 0, high = top) {
        if (start >= end || low >= high) return;
        const corners = z => [point(start, -1, z), point(end, -1, z),
          point(end, 1, z), point(start, 1, z)];
        const base = corners(low), cap = corners(high);
        face(cap, [255, 254, 242]);
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4;
          const light = [-uy - ux, -ux + uy, uy + ux, ux - uy][i] * 23;
          face([base[i], base[j], cap[j], cap[i]], [187 + light, 187 + light, 171 + light]);
        }
        if (low === 0) shade(base);
      }

      let cursor = 0;
      for (const { kind, offsetMm, widthMm } of gaps) {
        block(cursor, offsetMm);
        cursor = offsetMm + widthMm;
        if (kind === 'window') {
          block(offsetMm, cursor, 0, height.sill);
        } else {
          // W2 room polygons terminate at wall faces. Bridge the threshold at floor level.
          face([point(offsetMm, -1, 0), point(cursor, -1, 0),
            point(cursor, 1, 0), point(offsetMm, 1, 0)], [228, 223, 203], -1);
        }
        block(offsetMm, cursor, kind === 'window' ? height.windowTop : height.door);
      }
      block(cursor, length);
    }
    return { vertices: new Float32Array(vertices), anchors };
  }

  const vertexSource = `
    attribute vec3 position, color;
    attribute float room;
    uniform mat4 projection;
    uniform vec2 size;
    uniform float selection;
    varying vec3 tint;
    varying vec2 uv;
    varying float id;
    void main() {
      gl_Position = projection * vec4(position, 1.);
      uv = position.xy / size;
      id = room;
      tint = room > 0. && selection == room ? vec3(.46, .69, .54) : color / 255.;
      if (room == 0. && position.z == 0.) tint *= .82;
    }`;
  const fragmentSource = `
    precision mediump float;
    varying vec3 tint;
    varying vec2 uv;
    varying float id;
    uniform sampler2D shadows;
    uniform bool picking;
    void main() {
      if (picking) {
        gl_FragColor = vec4(id / 255., 0., 0., 1.);
      } else {
        float shade = id != 0. ? texture2D(shadows, uv).a : 0.;
        gl_FragColor = vec4(tint * (1. - shade * .32), 1.);
      }
    }`;

  function renderer(gl, data) {
    const { widthMm, depthMm } = data;
    const program = gl.createProgram();
    function compile(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    compile(gl.VERTEX_SHADER, vertexSource);
    compile(gl.FRAGMENT_SHADER, fragmentSource);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      throw new Error('WebGL program unavailable');
    }
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.DITHER);
    const uniform = key => gl.getUniformLocation(program, key);
    const projection = uniform('projection'), selection = uniform('selection'), picking = uniform('picking');
    gl.uniform2f(uniform('size'), widthMm, depthMm);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [key, count, offset] of [['position', 3, 0], ['color', 3, 3], ['room', 1, 6]]) {
      const loc = gl.getAttribLocation(program, key);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, count, gl.FLOAT, false, 28, offset * 4);
    }
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    let count = 0;

    function upload(floor, cut) {
      // Bake contact shadows once per floor/view mode, without a second render pass per frame.
      const map = document.createElement('canvas');
      const scale = 768 / Math.max(widthMm, depthMm);
      map.width = Math.ceil(widthMm * scale);
      map.height = Math.ceil(depthMm * scale);
      const ctx = map.getContext('2d');
      ctx.scale(scale, scale);
      ctx.shadowBlur = 28;
      ctx.shadowColor = '#000';
      const mesh = buildMesh(floor, cut, base => {
        ctx.beginPath();
        for (const [x, y] of base) ctx.lineTo(x, y);
        ctx.fill();
      });
      const stair = floor.stair;
      if (stair?.polygon && stair.treadX && stair.turn && stair.fan) {
        const top = Math.min(...stair.polygon.map(p => p[1]));
        const bottom = Math.max(...stair.polygon.map(p => p[1]));
        ctx.shadowBlur = 0;
        ctx.lineWidth = 28;
        ctx.beginPath();
        for (const x of stair.treadX) {
          ctx.moveTo(x, top);
          ctx.lineTo(x, floor.level === 1 ? stair.turn[1] : bottom);
        }
        ctx.moveTo(stair.treadX[0], stair.turn[1]);
        ctx.lineTo(...stair.turn);
        for (const end of stair.fan.slice(0, stair.visibleFanCount)) {
          ctx.moveTo(...stair.turn);
          ctx.lineTo(...end);
        }
        ctx.stroke();
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
      count = mesh.vertices.length / 7;
      return mesh.anchors;
    }

    function draw(matrix, index, pick = false) {
      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      gl.uniformMatrix4fv(projection, false, matrix);
      gl.uniform1f(selection, index);
      gl.uniform1i(picking, pick);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    }

    function dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    }
    return { upload, draw, dispose };
  }

  // One orthographic frame for both floors. Keep the same world origin and camera on setLevel.
  function cameraMatrix(data, view, width, heightPx) {
    const { widthMm: w, depthMm: d } = data;
    const c = Math.cos(view.yaw), s = Math.sin(view.yaw);
    const a = Math.sin(view.pitch), b = Math.cos(view.pitch);
    const h = view.cut ? height.cut : height.wall;
    const extentX = Math.abs(c) * w + Math.abs(s) * d;
    const extentY = (Math.abs(s) * w + Math.abs(c) * d) * a + b * h;
    const scale = 1.72 * view.zoom * Math.min(width / extentX, heightPx / extentY);
    const x = scale / width, y = scale / heightPx, z = 1 / (w + d + h);
    const m = new Float32Array([
      c*x, -s*a*y, -s*b*z, 0,
      -s*x, -c*a*y, -c*b*z, 0,
      0, b*y, -a*z, 0,
      0, 0, 0, 1
    ]);
    for (let i = 0; i < 3; i++) m[12+i] = -(m[i]*w + m[i+4]*d + m[i+8]*h) / 2;
    m[12] += 2 * view.x / width;
    m[13] -= 2 * view.y / heightPx;
    return m;
  }

  const initialView = () => ({ yaw: .51, pitch: .94, zoom: 1, x: 0, y: 0, cut: true });
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const controls = [
    ['left', 'Sukti į kairę', 'M7 4 3 8l4 4M3 8h11a6 6 0 1 1-5.2 9'],
    ['right', 'Sukti į dešinę', 'M17 4l4 4-4 4m4-4H10a6 6 0 1 0 5.2 9'],
    ['out', 'Tolinti', 'M5 12h14'],
    ['in', 'Artinti', 'M5 12h14M12 5v14'],
    ['reset', 'Atkurti vaizdą', 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6']
  ];

  function mount(root, data, options = {}) {
    if (!root || !root.append) return null;
    const canvas = document.createElement('canvas');
    const panel = document.createElement('section');
    const events = new AbortController();
    const pointers = new Map();
    let gl, gpu, observer, notice, floors, floor, anchors, selection = 0, frame = 0;
    let view = initialView(), moved = false;
    function listen(target, type, fn, opts) {
      target.addEventListener(type, fn, { ...opts, signal: events.signal });
    }
    function destroy() {
      notice?.remove();
      if (events.signal.aborted) return;
      events.abort();
      observer?.disconnect();
      cancelAnimationFrame(frame);
      pointers.clear();
      panel.remove();
      gpu?.dispose();
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    }

    try {
      floors = validate(data);
      requirePlan(floors.every(f => f.rooms.length <= 255));
      requirePlan([1, 2].includes(options.level ?? 1));
      gl = canvas.getContext('webgl', { alpha: true, antialias: true });
      if (!gl) return null;
      gpu = renderer(gl, data);
    } catch {
      destroy();
      return null;
    }

    panel.className = 'ge-model';
    panel.lang = 'lt';
    panel.setAttribute('aria-label', 'Schematiškas 3D vaizdas');
    // All plan text is assigned via textContent below.
    panel.innerHTML = `
      <div class="gem-head">
        <div class="gem-title"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 22 7.5v10L12 23 2 17.5v-10ZM2 7.5 12 13l10-5.5M12 13v10"/></svg>Schematiškas 3D vaizdas</div>
        <div class="gem-levels" role="group" aria-label="Aukštas">
          <button type="button" data-level="1">1 aukštas</button>
          <button type="button" data-level="2">2 aukštas</button>
        </div>
      </div>
      <div class="gem-body">
        <div class="gem-scene">
          <div class="gem-stage"><div class="gem-marks" aria-hidden="true"></div></div>
          <div class="gem-tools" role="group" aria-label="Vaizdo valdymas">
            ${controls.map(([action, label, icon]) => `<button type="button" data-action="${action}" title="${label}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}"/></svg></button>`).join('')}
          </div>
        </div>
        <div class="gem-side">
          <div class="gem-label">Patalpos</div>
          <div class="gem-rooms"></div>
          <button class="gem-walls" type="button">Visas sienų aukštis</button>
          <div class="gem-note">Aukščiai tik pavyzdiniai. Sienos – ${height.wall} mm, durys – ${height.door} mm, langai – nuo ${height.sill} iki ${height.windowTop} mm. Pjūvis – ${height.cut} mm.</div>
        </div>
      </div>`;
    const get = selector => panel.querySelector(selector);
    const stage = get('.gem-stage'), markers = get('.gem-marks'), list = get('.gem-rooms');
    const levels = get('.gem-levels'), walls = get('.gem-walls');
    // When W1 supplies a level, its floor picker owns that state unless it opts into changes.
    const controlled = options.level != null && !options.onLevelChange;
    if (controlled) levels.className = 'gem-current';
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Sukti rodyklėmis, artinti ir tolinti + ir −, atkurti Home. Patalpą pasirinkite sąraše.');
    stage.prepend(canvas);
    listen(canvas, 'webglcontextlost', () => {
      destroy();
      if (options.onUnavailable) options.onUnavailable();
      else {
        notice = document.createElement('div');
        notice.textContent = '3D vaizdas nepasiekiamas.';
        root.append(notice);
      }
    });

    function render(event) {
      cancelAnimationFrame(frame);
      frame = 0;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height || events.signal.aborted) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2, 3072 / Math.max(rect.width, rect.height));
      const w = Math.round(rect.width * ratio), h = Math.round(rect.height * ratio);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const matrix = cameraMatrix(data, view, rect.width, rect.height);
      if (event) {
        // Read a single pixel of a room-ID pass. Walls and openings obey the same depth test.
        const x = Math.floor((event.clientX - rect.left) * w / rect.width);
        const y = h - 1 - Math.floor((event.clientY - rect.top) * h / rect.height);
        const pixel = new Uint8Array(4);
        gpu.draw(matrix, selection, true);
        gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        gpu.draw(matrix, selection);
        return pixel[0];
      }
      gpu.draw(matrix, selection);
      const placed = [];
      anchors.forEach(([u, v], i) => {
        const marker = markers.children[i];
        const x = (1 + matrix[0]*u + matrix[4]*v + matrix[12]) * rect.width / 2;
        const y = (1 - matrix[1]*u - matrix[5]*v - matrix[13]) * rect.height / 2;
        marker.hidden = !view.cut || placed.some(p => Math.abs(x-p.x) < 36 && Math.abs(y-p.y) < 25);
        if (!marker.hidden) {
          marker.style.left = x + 'px';
          marker.style.top = y + 'px';
          placed.push({ x, y });
        }
      });
    }
    function schedule() {
      if (!frame && !events.signal.aborted) frame = requestAnimationFrame(() => render());
    }
    function select(index) {
      const room = floor.rooms[index - 1];
      if (!room || events.signal.aborted) return;
      selection = index;
      Array.from(list.children).forEach((item, i) => {
        item.setAttribute('aria-pressed', i + 1 === index);
        markers.children[i].classList.toggle('gem-picked', i + 1 === index);
      });
      schedule();
      options.onRoomSelect?.(room.id);
    }
    function upload() {
      walls.setAttribute('aria-pressed', !view.cut);
      anchors = gpu.upload(floor, view.cut);
      schedule();
    }
    function setLevel(level) {
      if (events.signal.aborted || ![1, 2].includes(level)) return;
      if (floor === floors[level - 1]) return;
      floor = floors[level - 1];
      selection = 0;
      if (controlled) levels.textContent = level + ' aukštas';
      else for (const btn of levels.children) btn.setAttribute('aria-pressed', Number(btn.dataset.level) === level);
      list.replaceChildren();
      markers.replaceChildren();
      floor.rooms.forEach(room => {
        const item = document.createElement('button');
        const id = document.createElement('span');
        id.textContent = room.id;
        markers.append(id.cloneNode(true));
        item.type = 'button';
        item.setAttribute('aria-pressed', 'false');
        item.append(id, room.labelLt);
        list.append(item);
      });
      upload();
    }
    listen(levels, 'click', e => {
      const level = Number(e.target.dataset.level);
      if (!level || floor === floors[level - 1]) return;
      setLevel(level);
      options.onLevelChange?.(level);
    });
    listen(list, 'click', e => select(Array.from(list.children).indexOf(e.target.closest('button')) + 1));
    listen(walls, 'click', () => {
      view.cut = !view.cut;
      upload();
    });

    function zoom(factor, clientX, clientY) {
      const old = view.zoom;
      view.zoom = clamp(old * factor, .65, 3);
      if (clientX !== undefined) {
        const rect = canvas.getBoundingClientRect();
        view.x += (clientX - rect.left - rect.width / 2 - view.x) * (1 - view.zoom / old);
        view.y += (clientY - rect.top - rect.height / 2 - view.y) * (1 - view.zoom / old);
      }
    }
    function update() {
      view.pitch = clamp(view.pitch, .35, Math.PI / 2);
      const limit = Math.max(0, view.zoom - 1) / 2;
      view.x = clamp(view.x, -canvas.clientWidth * limit, canvas.clientWidth * limit);
      view.y = clamp(view.y, -canvas.clientHeight * limit, canvas.clientHeight * limit);
      schedule();
    }
    function action(name) {
      if (name === 'reset') {
        view = initialView();
        upload();
      }
      if (name === 'in' || name === 'out') zoom(name === 'in' ? 1.2 : 1 / 1.2);
      if (name === 'left' || name === 'right') view.yaw += name === 'left' ? -.3 : .3;
      if (name === 'up' || name === 'down') view.pitch += name === 'up' ? .15 : -.15;
      update();
    }
    listen(get('.gem-tools'), 'click', e => action(e.target.closest('button')?.dataset.action));
    listen(canvas, 'keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const key = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
        '+': 'in', '=': 'in', '-': 'out', Home: 'reset' }[e.key];
      if (key) {
        e.preventDefault();
        action(key);
      }
    });
    listen(canvas, 'wheel', e => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0015)), e.clientX, e.clientY);
      update();
    }, { passive: false });

    const distance = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    listen(canvas, 'pointerdown', e => {
      if (e.button !== 0 || pointers.size >= 2) return;
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, e);
      moved = pointers.size > 1;
    });
    listen(canvas, 'pointermove', e => {
      const prev = pointers.get(e.pointerId);
      if (!prev || (!moved && distance(e, prev) < 5)) return;
      moved = true;
      const dx = e.clientX - prev.clientX, dy = e.clientY - prev.clientY;
      if (pointers.size === 2) {
        const other = [...pointers.values()].find(p => p.pointerId !== e.pointerId);
        zoom(distance(e, other) / Math.max(1, distance(prev, other)),
          (other.clientX + prev.clientX) / 2, (other.clientY + prev.clientY) / 2);
        view.x += dx / 2;
        view.y += dy / 2;
      } else if (e.shiftKey) {
        view.x += dx;
        view.y += dy;
      } else {
        view.yaw += dx * .009;
        view.pitch += dy * .006;
      }
      pointers.set(e.pointerId, e);
      update();
    });
    listen(canvas, 'pointerup', e => {
      if (!pointers.delete(e.pointerId) || moved) return;
      const marker = Array.from(markers.children).findIndex(node => {
        const rect = node.getBoundingClientRect();
        return !node.hidden && e.clientX >= rect.left && e.clientX <= rect.right &&
          e.clientY >= rect.top && e.clientY <= rect.bottom;
      });
      select(marker >= 0 ? marker + 1 : render(e));
    });
    for (const type of ['pointercancel', 'lostpointercapture']) {
      listen(canvas, type, e => pointers.delete(e.pointerId));
    }

    try {
      setLevel(options.level ?? 1);
      root.append(panel);
      observer = new ResizeObserver(update);
      observer.observe(canvas);
      return { setLevel, destroy };
    } catch {
      destroy();
      return null;
    }
  }

  window.GEModel = { mount };
})();
