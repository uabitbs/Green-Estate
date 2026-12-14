(function () {
  'use strict';
  let serial = 0;
  const escape = value => String(value).replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
  const area = room => room.areaM2 == null ? '—' :
    room.areaM2.toFixed(2).replace('.', ',') + ' m²';
  const group = (transform, body, attrs = '') => `<g transform="${transform}" ${attrs}>${body}</g>`;
  const rect = (x,y,w,h,fill,r=0) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const line = (d,stroke='#746c59',w=14) =>
    `<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="none"/>`;
  const circle = (x,y,r,fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const paint = (prefix, name) => `url(#${prefix}-${name})`;

  function materials(p) {
    // Stagger the joints of the floorboards. All pattern dimensions are in mm.
    const boards = ['#e4d3b8','#efdfc6','#e8d8c0','#e6d3b5','#ecdbc1','#e9d8bd'];
    const grain = boards.map((color,i) => group(`translate(${i*180} 0)`,
      rect(0,0,180,2100,color) + line(`M0 0V2100M0 ${(i*830)%2100}h180`,'#c7ae8c',6) +
      line('M32 80q30 290 0 640t0 936M130 320q-48 580 0 920t0 820','#f6e8d4',9))).join('');
    const gradient = (id, light, dark) =>
      `<linearGradient id="${p}-${id}" x2=".28" y2="1"><stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient>`;
    return `<defs>
      <pattern id="${p}-oak" width="1080" height="2100" patternUnits="userSpaceOnUse">${grain}</pattern>
      <pattern id="${p}-stone" width="600" height="600" patternUnits="userSpaceOnUse">
        ${rect(0,0,600,600,'#e1e0d9')}${line('M0 600V0H600','#f9f8ef',25)}
      </pattern>
      ${gradient('wood','#d4b28b','#b58e67')}
      ${gradient('linen','#fffff7','#e8e3d6')}
      ${gradient('sage','#c8cfb9','#9eab94')}
      ${gradient('quilt','#e1e6d8','#a7b49c')}
      <filter id="${p}-shade" x="-35%" y="-35%" width="180%" height="190%">
        <feDropShadow dx="25" dy="48" stdDeviation="42" flood-color="#3a2f21" flood-opacity=".28"/>
      </filter></defs>`;
  }

  // Redrawn furniture symbols. Their placement belongs only to the KR45-1 sheets.
  function furniture(p,level) {
    const wood = paint(p,'wood'), linen = paint(p,'linen'), sage = paint(p,'sage');
    const ink = '#454b41', white = '#fffdf5';
    const place = (x,y,body,angle=0) => group(`translate(${x} ${y}) rotate(${angle})`,body);
    function closet(x,y,w,h,n) {
      const vertical = h>w;
      let body = rect(0,0,w,h,'#c8af90');
      for (let i=0; i<n; i++) {
        const a = vertical ? 0 : i*w/n, b = vertical ? i*h/n : 0;
        const u = vertical ? w : w/n, v = vertical ? h/n : h;
        body += rect(a+12,b+12,u-24,v-24,wood,12) +
          rect(a+u*.44,b+v*.44,u*.12,v*.12,'#937551',14);
      }
      return place(x,y,body);
    }
    const toilet = (x,y) => place(x,y,rect(-680,-210,550,420,white,200)+
      rect(-570,-148,380,296,linen,148)+rect(-165,-225,165,450,white,32));
    const basin = (x,y,w,h) => rect(x,y,w,h,white,h*.45) +
      rect(x+45,y+45,w-90,h-90,linen,h*.35)+circle(x+w/2,y+h/2,24,ink);
    function bed(x,y,w,h) {
      const count = h>1200 ? 2 : 1;
      let pillows = '';
      for (let i=0; i<count; i++) {
        pillows += rect(110,90+i*h/count,380,h/count-180,white,85);
      }
      return place(x,y,rect(0,0,w,h,linen,80)+rect(0,0,80,h,wood,15)+pillows+
        rect(495,24,w-530,h-48,paint(p,'quilt'),64)+rect(486,20,145,h-40,linen,40)+
        line(`M660 50l260 112M660 ${h-50}l345 -132M713 50l339 73`,'#f1f0e2',18)+
        rect(w-660,10,395,h-20,'#84947a',30)+
        line(`M${w-605} 35v${h-70}M${w-563} 35v${h-70}`,'#cfd6c9',18));
    }
    function study() {
      return rect(510,500,700,1520,wood,24)+rect(600,965,75,650,ink,18)+
        rect(808,1080,180,440,linen,24)+rect(1050,1070,435,450,sage,100)+
        rect(1410,1090,95,410,'#88957f',42)+circle(815,775,120,linen);
    }
    if (level === 2) {
      const nightstand = y => rect(520,y,415,455,wood,24)+circle(720,y+227,126,linen);
      return study()+bed(500,2980,2050,1000)+closet(3160,500,600,2040,3)+
        group('translate(7800 0) scale(-1 1)',study()+bed(500,2980,2050,1000)+closet(3320,500,600,2040,3))+
        closet(500,4100,1990,600,3)+closet(500,4700,570,1400,2)+closet(1930,4700,560,1400,2)+
        bed(520,7250,2410,2200)+nightstand(6790)+nightstand(9450)+rect(3590,7720,76,1270,ink)+
        rect(3840,7470,600,1200,wood)+basin(3900,7540,480,480)+basin(3900,8100,480,480)+
        rect(4825,9150,1750,800,white,385)+basin(4900,9220,1600,660)+
        rect(6300,6220,1000,1100,'#d0dfdb')+line('M6300 7320L7170 6360L6300 6220','#8caca9')+
        circle(7170,6360,48,white)+line('M6300 6220h-780A780 780 0 0 0 6300 7000','#648986')+
        toilet(7300,8520)+rect(6700,7440,600,600,linen)+circle(7000,7740,223,'#bcc9c6')+
        rect(6950,9600,350,350,linen);
    }

    const chair = (x,y,angle) => place(x,y,rect(-225,-200,450,405,sage,92)+
      rect(-222,-234,444,78,'#77856c',38),angle);
    const dining = chair(1935,1580,0)+chair(1935,3320,180)+
      [2095,2845].map(y => chair(1510,y,-90)+chair(2360,y,90)).join('')+
      rect(1485,1550,900,1800,wood,65)+rect(1785,1630,300,1640,'#e4d6be',15)+
      circle(1935,2450,145,linen)+
      Array.from({length:9},(_,i) => place(1935,2450,
        `<ellipse cx="0" cy="-85" rx="50" ry="105" fill="${i%2 ? '#82956c' : '#596949'}" stroke="none"/>`,i*40)).join('');
    const sofa = rect(3580,1140,1800,720,linen,96)+rect(3580,1140,720,2700,linen,96)+
      [1360,1950,2540,3130].map(y => rect(3760,y,510,565,linen,65)).join('')+
      rect(4300,1320,900,510,linen,65)+place(3860,1430,rect(-165,-165,330,330,sage,65),-14)+
      place(3970,3400,rect(-165,-165,330,330,'#c3ab8d',72),18)+
      rect(5310,2240,540,1080,wood,98)+rect(5420,2410,285,356,linen,10)+
      rect(6940,1775,340,1350,wood,18)+rect(7050,1975,65,1000,ink,8);
    const kitchen = rect(500,5750,1800,800,linen,24)+rect(500,6550,600,3400,linen)+
      rect(1100,9350,2400,600,linen)+closet(2900,7250,600,1800,3)+
      [900,1372,1840].map(x => circle(x,5555,155,sage)).join('')+
      rect(520,8170,560,560,ink,28)+[670,930].map(x =>
        circle(x,8320,94,ink)+circle(x,8580,94,ink)).join('')+
      rect(1770,9418,665,425,'#b4bdb4',48)+rect(1820,9460,360,340,'#d7ded7',42)+
      line('M500 6290H2300M500 7150H1100M500 7750H1100M500 9350H1100M1700 9350V9950M2500 9350V9950M2900 9350V9950','#c8c0af',14)+
      line('M2200 9480v300m65-300v300m65-300v300M2000 9930v-260','#686f69',24);
    return dining+sofa+kitchen+closet(4820,6530,700,2400,4)+toilet(7300,5815)+
      basin(5680,6180,350,230)+rect(6900,8150,400,600,linen)+rect(6900,9350,400,600,linen)+
      circle(7120,9650,114,'#aeb4ac')+line('M6600 6530v650h700');
  }

  function stairs(stair,level) {
    if (!stair) return '';
    const [x,y] = stair.turn;
    const [left,top] = stair.polygon[0], [right,bottom] = stair.polygon[2];
    let body = rect(left,top,right-left,(level===1 ? y : bottom)-top,'#e1c9a7');
    if (level===1) body += `<polygon points="${x},${y} ${right},${y} ${stair.fan.at(4)}" fill="#e1c9a7"/>`;
    for (const a of stair.treadX) {
      body += line(`M${a} ${top}V${level===1 ? y : bottom}`,'#796748',22);
    }
    for (const end of stair.fan.slice(0,stair.visibleFanCount)) body += line(`M${x} ${y}L${end}`,'#796748',22);
    return body + line(`M${left} ${y}H${right}M${left} ${top}H${right}`,'#796748',20) +
      line('M5140 4600H6998V'+(level===1 ? '5320m-90-95 90 95 90-95' :
        '5600H5140m95-90-95 90 95 90'),'#374333',28)+circle(left,4600,42,'#374333');
  }

  function along({from:[x,y],to:[a,b]},draw) {
    return group(`translate(${x} ${y}) rotate(${Math.atan2(b-y,a-x)*180/Math.PI})`,
      draw(Math.hypot(b-y,a-x)));
  }
  function leaf({hinge,swing},width) {
    const radius = width*.9;
    return group(`translate(${hinge==='end' ? width*.95 : width*.05} 0) scale(${hinge==='end' ? -1 : 1} ${swing||1})`,
      line(`M${radius} 0A${radius} ${radius} 0 0 1 0 ${radius}`,'#837962',15)+
      line(`M0 0V${radius}`,'#555747',38));
  }
  function framing(floor,p) {
    let details = '';
    const walls = floor.walls.map(w => {
      const t = w.thicknessMm;
      const cuts = floor.openings.filter(o => o.wallId===w.id).sort((a,b)=>a.offsetMm-b.offsetMm);
      return along(w, length => {
        let start=0, solid='';
        for (const cut of cuts) {
          const {offsetMm:x,widthMm:width} = cut;
          solid += rect(start,-t/2,x-start,t,'#24362f');
          start=x+width;
          details += along(w, () => {
            let frame = '';
            if (cut.kind==='window' || cut.glazed) {
              frame = rect(x,-48,width,96,'#aed1cf') + line(`M${x} -48h${width}M${x} 48h${width}`,'#476864',20);
              const posts = cut.glazed ? [cut.leafOffsetMm,cut.leafOffsetMm+cut.leafWidthMm] :
                cut.panes===2 ? [width/2] : [];
              for (const dx of posts) frame += rect(x+dx-30,-68,60,136,'#476864');
            }
            if (cut.kind==='door') frame += group(`translate(${x+(cut.leafOffsetMm||0)} 0)`,
              leaf(cut,cut.leafWidthMm||width));
            return frame;
          });
        }
        return solid+rect(start,-t/2,length-start,t,'#24362f');
      });
    }).join('');
    for (const gap of floor.unframed||[]) details += along(gap,width => leaf(gap,width));
    return `<g filter="${paint(p,'shade')}">${walls}</g>` + details;
  }

  function diagram(data,floor,p,hasFurniture) {
    const {widthMm:w,depthMm:h} = data;
    const size = Math.min(w,h)/25;
    const floors = [], targets = [], pins = [];
    for (const [i,r] of floor.rooms.entries()) {
      const pts = r.polygon.join(' ');
      const [x,y] = r.labelPoint || r.polygon.reduce(([a,b],[u,v]) =>
        [a+u/r.polygon.length,b+v/r.polygon.length],[0,0]);
      const name = escape([r.id,r.labelLt,area(r)].join(' '));
      floors.push(`<polygon points="${pts}" fill="${paint(p,r.material==='stone'?'stone':'oak')}"/>`);
      targets.push(`<polygon class="gep-target" points="${pts}" data-room="${i}" tabindex="0"
        role="button" aria-pressed="false" aria-label="${name}"/>`);
      pins.push(group(`translate(${x} ${y})`,circle(0,0,size,'currentColor')+
        `<text text-anchor="middle" y="${size*.26}" font-size="${size*(r.id.length > 3 ? .70 : .80)}">${escape(r.id)}</text>`,
        `class="gep-pin" data-pin="${i}" aria-hidden="true"`));
    }
    return `<svg class="gep-drawing" viewBox="-250 -250 ${w+500} ${h+1100}" role="group"
      aria-label="${floor.level} aukšto planas" xmlns="http://www.w3.org/2000/svg">
      ${materials(p)}
      ${rect(0,0,w,h,'#f3eee2')}${floors.join('')}
      ${stairs(floor.stair,floor.level)}
      ${hasFurniture ? `<g class="gep-furniture" stroke="#958d79" stroke-width="13"
        filter="${paint(p,'shade')}">${furniture(p,floor.level)}</g>` : ''}
      ${framing(floor,p)}
      ${targets.join('')}${pins.join('')}
    </svg>`;
  }

  function icon(path) {
    return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  }

  function mount(root,data,options={}) {
    const p = 'gep'+(++serial);
    const panel = document.createElement('section');
    panel.className = 'gep';
    panel.lang = 'lt';
    const furnished = data.unit === 'KR45-1';
    const actions = [
      ['out','Mažinti','M5 12h14'], ['reset','Rodyti visą planą','M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6'],
      ['in','Didinti','M5 12h14M12 5v14']
    ];
    panel.innerHTML = `
      <div class="gep-intro">
        <div class="gep-brand">Gurelių slėnis</div>
        <h2>Aukštų planai</h2>
        <div class="gep-controls">
          <div class="gep-levels" role="group" aria-label="Aukštas">
            ${data.floors.map(f=>`<button type="button" data-level="${Number(f.level)}">${Number(f.level)} aukštas</button>`).join('')}
          </div>
          ${furnished ? '<button type="button" class="gep-switch" role="switch" aria-checked="true">Baldai<span></span></button>' : ''}
        </div>
      </div>
      <div class="gep-paper">
        <div class="gep-scroll"><div class="gep-art"></div></div>
        <div class="gep-tools">
          <div class="gep-scale" aria-hidden="true"><span>0</span><span>1</span><span>2 m</span></div>
          <output class="gep-picked" hidden></output>
          <div class="gep-zoom">${actions.map(([key,label,path])=>
            `<button type="button" data-zoom="${key}" aria-label="${label}" title="${label}">${icon(path)}</button>`).join('')}</div>
        </div>
      </div>
      <div class="gep-schedule">
        <div class="gep-caption"><span>Patalpos</span><span>Plotas</span></div>
        <div class="gep-rooms"></div>
      </div>`;
    const get = selector => panel.querySelector(selector);
    const scroll = get('.gep-scroll'), art = get('.gep-art'), list = get('.gep-rooms');
    const toggle = get('.gep-switch');
    // W1 owns floor selection in the integrated viewer.
    const externalLevel = options.externalLevel ?? (root.id === 'unitViewer');
    if (externalLevel) get('.gep-levels').remove();
    let floor, zoom=1, drag, suppressClick=false, destroyed=false;

    const picked = get('.gep-picked');
    const bar = get('.gep-scale');
    function adjustDrawing() {
      const svg = get('.gep-drawing');
      const scale = Math.min(svg.clientWidth/(data.widthMm+500),svg.clientHeight/(data.depthMm+1100));
      if (!scale) return;
      const available = get('.gep-tools').clientWidth - get('.gep-zoom').offsetWidth - 20;
      const metres = 2000*scale <= available ? 2 : 1000*scale <= available ? 1 : .5;
      bar.style.width = (metres*1000*scale)+'px';
      bar.children[1].textContent = String(metres/2).replace('.',',');
      bar.lastElementChild.textContent = String(metres).replace('.',',')+' m';
      // Keep the index legible at phone sizes without changing any floor geometry.
      const factor = Math.max(1, 15/(scale*Math.min(data.widthMm,data.depthMm)/25));
      art.querySelectorAll('.gep-pin').forEach((pin,i) => {
        const [x,y] = floor.rooms[i].labelPoint || [];
        if (x != null) pin.setAttribute('transform', `translate(${x} ${y}) scale(${factor})`);
      });
    }
    function magnify(value) {
      const ratio = value/zoom;
      const center = (axis,span) => (axis+span/2)*ratio-span/2;
      const x = center(scroll.scrollLeft,scroll.clientWidth);
      const y = center(scroll.scrollTop,scroll.clientHeight);
      zoom = value;
      art.style.width = art.style.height = (zoom*100)+'%';
      scroll.scrollTo(x,y);
      scroll.classList.toggle('gep-large',zoom>1);
      get('[data-zoom="out"]').disabled=zoom===1;
      get('[data-zoom="in"]').disabled=zoom===3;
      adjustDrawing();
    }
    function setLevel(level) {
      if (destroyed) return;
      const next = data.floors.find(f=>f.level===level);
      if (!next || next===floor) return;
      floor=next;
      if (externalLevel) get('h2').textContent=level+' aukšto planas';
      picked.hidden=true;
      picked.textContent='';
      bar.hidden=false;
      panel.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.level===level));
      art.innerHTML=diagram(data,floor,p,furnished);
      list.innerHTML=floor.rooms.map((r,i)=>`<button type="button" data-room="${i}" aria-pressed="false">
        <span class="gep-id">${escape(r.id)}</span><span>${escape(r.labelLt)}</span>
        <span class="gep-area">${area(r)}</span></button>`).join('');
      magnify(1);
    }
    function select(i) {
      panel.querySelectorAll('[data-room]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.room===i));
      panel.querySelectorAll('[data-pin]').forEach(el=>el.classList.toggle('gep-active',el.dataset.pin===i));
      const room = floor.rooms[i];
      bar.hidden=true;
      picked.hidden=false;
      picked.textContent=room.labelLt+' · '+area(room);
      options.onRoomSelect?.(room.id);
    }
    panel.addEventListener('keydown',e=>{
      if (e.target.matches('.gep-target') && (e.key==='Enter'||e.key===' ')) {
        e.preventDefault();
        if (!e.repeat) select(e.target.dataset.room);
      }
    });
    panel.addEventListener('click',e=>{
      if (suppressClick && e.detail && art.contains(e.target)) return;
      const button = e.target.closest('button,[data-room]');
      if (!button) return;
      const {room,level,zoom:action} = button.dataset;
      if (room!==undefined) select(room);
      else if (level) setLevel(+level);
      else if (action) magnify(action==='reset' ? 1 : zoom+(action==='in' ? .5 : -.5));
      else if (button===toggle) toggle.setAttribute('aria-checked',!panel.classList.toggle('gep-bare'));
    });
    // Touch and trackpad use native scrolling. Capture mouse only after a drag begins.
    scroll.addEventListener('pointerdown',e=>{
      suppressClick=false;
      if (zoom>1 && e.pointerType==='mouse' && e.button===0)
        drag={x:e.clientX,y:e.clientY,left:scroll.scrollLeft,top:scroll.scrollTop};
    });
    scroll.addEventListener('pointermove',e=>{
      if (!drag || !e.buttons) return;
      const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
      if (Math.hypot(dx,dy)<4 && !suppressClick) return;
      scroll.setPointerCapture(e.pointerId);
      suppressClick=true;
      scroll.scrollTo(drag.left-dx,drag.top-dy);
    });
    for (const event of ['pointerup','pointercancel','lostpointercapture']) {
      scroll.addEventListener(event,()=>{drag=null;});
    }
    root.append(panel);
    setLevel(options.level ?? data.floors[0].level);
    if (!floor) setLevel(data.floors[0].level);
    const observer = new ResizeObserver(adjustDrawing);
    observer.observe(art);
    return {setLevel,destroy() {
      destroyed=true;
      observer.disconnect();
      panel.remove();
    }};
  }
  window.GEPlans={mount};
})();
