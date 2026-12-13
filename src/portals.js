function projectScenes(assets){
 const {max,min,sin,cos}=Math, {words,brand,names,categories}=assets, range=[0,1,2];
 const ivory='#fff5dc',pine='#112f24',dark='#071912',gold='#ffd994';
 const pos=(x,y,k=1)=>`translate(${x} ${y}) scale(${k})`;
 const gp=(content,attr='')=>`<g ${attr}>${content}</g>`;
 const at=(x,y,content,k=1,attr='')=>gp(content,`transform="${pos(x,y,k)}" ${attr}`);
 const rect=(x,y,w,h,fill,attr='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill==="transparent"?"#000":fill}" ${fill==="transparent"?'fill-opacity="0"':""} ${attr}/>`;
 const dot=(x,y,r,c,attr='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c==="transparent"?"#000":c}" ${c==="transparent"?'fill-opacity="0"':""} ${attr}/>`;
 const line=(d,w,c,attr='')=>`<path fill="none" stroke="${c}" d="${d}" stroke-width="${w}" ${attr}/>`;
 const symbol=(id,x=0,y=0,k=1,attr='')=>`<use xlink:href="#${id}" transform="${pos(x,y,k)}" ${attr}/>`;
 const label=(id,x,y,f,c,align=0,attr='')=>{
   const [,len,shape]=words[id],k=f/100;
   return at(x-align*k*len,y,shape.replaceAll('currentColor',c),k,attr)
 };
 const opacity=v=>`opacity="${v}"`;
 const button=(command,desc,body,more='')=>gp(body,`data-command="${command}" tabindex="0" role="button" aria-label="${desc}" ${more}`);
 const clip=(id,x,y,w,h,content,attr='')=>`<clipPath id="${id}">${rect(x,y,w,h,'#fff',attr)}</clipPath><g clip-path="url(#${id})">${content}</g>`;
 const gradient=(id,stops,mode='v')=>{
   const tag=mode==='r'?'radialGradient':'linearGradient';
   const opt=mode==='v'?'x2="0" y2="1"':mode==='h'?'x2="1" y2="0"':'';
   return `<${tag} id="${id}" ${opt}>`+stops.map(([offset,color,alpha])=>`<stop offset="${offset}" stop-color="${color}" stop-opacity="${alpha}"/>`).join('')+`</${tag}>`;
 };
 const arrow=(x,y,c,k=1,d='up')=>at(x,y,line(d==='up'?'M-8 8L8 -8M-7 -8H8V7':d==='right'?'M-12 0H12M3 -9L12 0L3 9':'M12 0H-12M-3 -9L-12 0L-3 9',1.65,c),k);
 const round=(x,y,k,c,fill='none',d='up')=>at(x,y,dot(0,0,27,fill,`stroke="${c}" stroke-width="1.25" stroke-opacity=".72"`)+arrow(0,0,fill==='none'?c:ivory,.93,d),k);
 const pill=()=>rect(0,0,179,56,ivory,'rx="28"')+label('cta',25,34.4,18,dark)+arrow(146,28,dark,.88);
 const nav=(x,y,dir,k,c)=>button(dir,dir==='left'?'Ankstesnis projektas':'Kitas projektas',dot(x,y,max(24,30*k),'transparent')+round(x,y,k,c,'none',dir),'class="q-nav"');
 const photo=(i,x,y,w,h,ax=.5,ay=.5,k=1,attr='')=>{
   const [u,v]=i===0?[700,467]:[883,883],s=max(w/u,h/v)*k;
   return symbol('art'+i,x+(w-u*s)*ax,y+(h-v*s)*ay,s,attr)
 };
 function heading(W,m,y,edge,c,hasTitle=false){
   const b=m?.64:.926,r=m?.69:.918;
   let a=at(edge-1,y-27*b,brand.replaceAll('currentColor',c),b,'pointer-events="none"');
   if(hasTitle) a+=label('title',W/2,y+12,39,c,.5,'pointer-events="none"');
   const p=rect(1,1,146,59,'transparent',`stroke="${c}" stroke-opacity=".84" stroke-width="1.15" rx="30"`)+arrow(40,30.5,c,.89,'left')+label('back',72,37,19,c);
   a+=button('home','Grįžti į pradžią',at(W-edge-r*148,y-r*30.5,p,r),'class="q-nav"');
   return a
 }
 function note(W,H,m,c,key='notice',align='center'){
   return label(key,align==='center'?W/2:W-(m?20:52),H-(m?13:22),m?11:13.6,c,align==='center'?.5:1,'opacity=".82" pointer-events="none"')
 }

 const ink='#182719',latte='#fff2d6';
 function trim(x,y,w,h,arch=false){
   return arch?`M${x} ${y+h}V${y+h*.319}a${w/2} ${h*.319} 0 0 1 ${w} 0V${y+h}Z`:`M${x} ${y}h${w}v${h}h${-w}Z`
 }
 const mark=(x,y,k,col,on)=>on?dot(x,y,28*k,col)+arrow(x,y,col===ink?ivory:ink,k):round(x,y,k,col);
 const glows=()=>gradient('shine',[[0,'#fffadd',1],[.12,'#ffd678',.82],[.36,'#ffad40',.3],[1,'#ffa942',0]],'r')
   +gradient('depth',[[0,'#271504',.29],[.21,'#562700',.06],[.55,'#291700',0],[.86,'#391d05',.19],[1,'#281206',.37]])
   +gradient('beam',[[0,'#fffde0',1],[.04,'#fff4b1',.98],[.21,'#ffd17e',.5],[1,'#ffa02e',0]],'r');
 const flare=(x,y,k)=>at(x,y,rect(-39,-39,78,78,'url(#shine)')+rect(-90,-2,180,4,'url(#beam)')+rect(-2,-30,4,60,'url(#beam)'),k);

 // A neutral state has three equal panels. Each nonzero weight interpolates
 // toward the selected layout without altering the total area or the gutters.
 const target=index=>range.map(i=>+(i===index));
 const attrs=(name,state)=>`id="${name}" `+Object.entries(state[name]).map(([a,b])=>`${a}="${b}"`).join(' ');
 function layout(W,H,m,amounts){
   const f=m?min(1,H/769):min(W/1536,H/830),edge=m?21:.043*W;
   const top=m&&available?viewProps(W,H,m).top:H*.196,gap=m?12*f:.013*W;
   const span=m?(available?H*.933-top:H*.737)-2*gap:W-3*gap;
   const sum=amounts[0]+amounts[1]+amounts[2];
   const small=m?.22:.247;
   const state={},cards=[];
   const leading=m?top:gap*.5;
   let cursor=leading;
   for(const i of range){
     const u=amounts[i],share=(1-sum)/3+small*sum+(1-3*small)*u;
     const length=sum===0?(m?span/3:W/3-gap):span*share;
     const x=m?edge:sum===0?i*W/3+gap*.5:cursor;
     const y=m?(sum===0?top+(length+gap)*i:cursor):0;
     const w=m?W-2*edge:length,h=m?length:H;
     cursor+=length+gap;
     cards.push({x,y,w,h});
     const c=x+w/2;
     const d=m?trim(x+6,y+6,w-12,h-12):trim(x+15,H*.238,w-30,H*.68);
     const shape=m?trim(x,y,w,h):`M${x} ${y}L${x+w} 0V${H}H${x}Z`;
     const ty=m?y+h-33*f:H*.808,tx=m?x+25:c;
     const ax=m?x+w-38*f:c,ay=m?ty-11*f:H*.869,ar=m?.72*f:f;
     const [pw,ph]=i?[883,883]:[700,467];
     const ih=m?h:H*.82;
     const scale=max(w/pw,ih/ph),fx=[.205,.09,.84][i],fy=m?(i===0?.37:.43):.4;
     const py=(m?y:H*.106)+(ih-ph*scale)*fy;
     state['maskPath'+i]={d:shape};
     state['photoImg'+i]={transform:pos(x+(w-pw*scale)*fx,py,scale)};
     state['veil'+i]={x,y,width:w,height:h};
     if(m)state['wash'+i]={x,y,width:w,height:h,opacity:(i===0?.52:.37)*Math.max(0,sum-u)};
     state['lineFrame'+i]={d};
     const fs=m?30*f:min(47*f,(w-30-32*f)/7.047);
     const cat=(m?11.2:14)*f;
     state['tag'+i]={transform:pos(tx-(m?0:words['cat'+i][1]*.5*cat/100),ty-(m?33:51)*f,cat/100)};
     state['name'+i]={transform:pos(tx-(m?0:words['n'+i][1]*.5*fs/100),ty,fs/100)};
     if(!m)state['pin'+i]={transform:pos(c,H*.59)};
     state['arrowBase'+i]={transform:pos(ax,ay,ar)};
     state['arrowLight'+i]={transform:pos(ax,ay,ar)};
     state['light'+i]={opacity:i===0?max(0,1-amounts[1]-amounts[2]):u};
     state['spark'+i]={transform:pos(m?x+6:c,m?y+6:H*.59,m?f*.8:f*1.45)};
     for(let j=0;j<4;j++)state['rim'+i+j]={d};
     // The hit area excludes the heading, footer and light spilling from a frame.
     state['zone'+i]=m?{x,y,width:w,height:h}:{x:x-gap*.5,y:H*.212,width:w+gap,height:H*.723};
   }
   return {state,edge,f,cards}
 }
 function portals(W,H,m,amounts){
   const {state,edge,f}=layout(W,H,m,amounts);
   const get=k=>attrs(k,state);
   let a=rect(0,0,W,H,'#091813');
   a+=gradient('panels',m?[[0,'#091811',.03],[.36,'#071710',.19],[.77,'#04100e',.83],[1,'#051611',.91]]:[[0,'#041310',.91],[.20,'#08140f',.75],[.39,'#0c160e',.17],[.53,'#0f1b12',.12],[.75,'#041912',.71],[.94,'#04130f',.96],[1,'#04130f',.99]]);
   if(m)a+=gradient('shade',[[0,'#051611',0],[.45,'#051611',.89],[.72,'#051611',1],[1,'#051611',.32]]);
   for(const i of range){
     let g=`<clipPath id="pane${i}"><path ${get('maskPath'+i)}/></clipPath>`;
     g+=`<g clip-path="url(#pane${i})"><use xlink:href="#art${i}" ${get('photoImg'+i)}/><rect fill="url(#panels)" ${get('veil'+i)}/>${m?`<rect fill="url(#shade)" ${get('wash'+i)}/>`:''}</g>`;
     g+=`<path fill="none" stroke="#ffe7b9" stroke-width="1.25" opacity=".61" ${get('lineFrame'+i)}/>`;
     g+=gp(words['cat'+i][2].replaceAll('currentColor',gold),get('tag'+i));
     g+=gp(words['n'+i][2].replaceAll('currentColor',ivory),get('name'+i));
     if(!m){
       let pin=line('M0 0V'+(H*.718-H*.59),1.3,latte,opacity(.8));
       pin+=dot(0,0,16*f,ink,`fill-opacity=".56" stroke="${latte}"`)+dot(0,0,5*f,ivory);
       g+=gp(pin,get('pin'+i))
     }
     g+=gp(dot(0,0,27,'none',`stroke="${ivory}" stroke-width="1.25" stroke-opacity=".72"`)+arrow(0,0,ivory,.93),get('arrowBase'+i));
     let glow='';
     const strokes=[[18,'#ffb541',.1],[9,'#ffb541',.26],[4,'#ffb443',.56],[2,'#fff6d2',1]];
     strokes.forEach(([w,c,s],j)=>glow+=`<path fill="none" stroke="${c}" stroke-width="${w*(f*.82)}" opacity="${s}" ${get('rim'+i+j)}/>`);
     glow+=gp(dot(0,0,28,ivory)+arrow(0,0,ink),get('arrowLight'+i));
     glow+=gp(rect(-39,-39,78,78,'url(#shine)')+rect(-90,-2,180,4,'url(#beam)')+rect(-2,-30,4,60,'url(#beam)'),get('spark'+i));
     g+=gp(glow,get('light'+i));
     const zone=`<rect class="zone" fill="#000" fill-opacity="0" ${get('zone'+i)}/>`;
     a+=button('view'+i,'Peržiūrėti. '+names[i],gp(g,'pointer-events="none"')+zone,`data-choice="${i}" class="portal" aria-haspopup="dialog"`)
   }
   if(!m){
     a+=gradient('ceiling',[[0,'#051711',1],[.36,'#051711',1],[.66,'#051711',.53],[1,'#051711',0]]);
     a+=rect(0,0,W,H*.303,'url(#ceiling)','pointer-events="none"');
     a+=gradient('floor',[[0,'#051711',0],[1,'#051711',1]]);
     a+=rect(0,H*.92,W,H*.08,'url(#floor)','pointer-events="none"')
   }
   return a+note(W,H,m,ivory,'temp')
 }
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const safeImage=src=>typeof src==='string'&&/^(data:image\/(?:jpeg|png|webp|avif);base64,|\.?\.?\/|https:\/\/)/i.test(src);
 const completed=(assets.completed||[]).filter(p=>p&&p.title&&Array.isArray(p.photos)).map((p,j)=>({
    ...p,photos:p.photos.filter(ph=>ph&&ph.size?.length===2&&ph.size.every(q=>Number(q)>0)&&(safeImage(ph.src)||p.demo&&/^albumArt[0-2]$/.test(ph.photo))).map((ph,l)=>({
     ...ph,photo:p.demo?ph.photo:'completedPhoto'+j+'_'+l,title:ph.title||('Nuotrauka '+(l+1))
    }))
 })).filter(p=>p.photos.length);
 const available=completed.length>0, single=completed.length===1,demo=available&&completed[0].demo;
 const albums=!available?[]:single?completed[0].photos:completed.map(p=>({...p.photos[0],title:p.title}));
 const albumTarget=i=>albums.map((_,k)=>+(i===k));
 const fmt=n=>String(n).padStart(2,'0');
 const titleText=(s,x,y,fs,c,w,align=0)=>`<text x="${x}" y="${y}" font-family="DMSans,sans-serif" font-size="${min(fs,1.81*w/max(1,s.length))}" letter-spacing="-.036em" fill="${c}" text-anchor="${align?'end':'start'}">${esc(s)}</text>`;
 const titleFor=(i,x,y,fs,c,w,cover=false)=>demo?label('album'+i,x,y,fs,c):titleText(single&&cover?completed[0].title:albums[i].title,x,y,fs,c,w);
 const archiveImages=()=>available&&!demo?'<defs>'+completed.flatMap(p=>p.photos).map(ph=>`<image id="${ph.photo}" width="${Number(ph.size[0])}" height="${Number(ph.size[1])}" xlink:href="${esc(ph.src)}"/>`).join('')+'</defs>':'';

 const viewProps=(W,H,m)=>{
   const edge=m?21:.043*W;
   const f=m?min(1,H/740):min(H/840,W/1536);
   // Keep the mobile title clear of both the logo and the segmented navigation.
   const TY=m?max(99,min(H*.134,128)):min(H*.123,133);
   const BY=m?TY+max(39,min(H*.055,51)):min(H*.184,199);
   const top=m?BY+max(31,min(H*.044,41)):H*.238;
   return {edge,f,TY,BY,top,bottom:m?H*.933:H*.918}
 };
 function sections(W,H,m,amount){
   const {edge,f,TY,BY,top}=viewProps(W,H,m);
   const t=m?1:min(1.23,max(.87,f));
   const span=m?129:171*t,bar=BY+(m?13:16*t),cx=W/2;
   const state={
     pagePast:{opacity:amount,display:amount===0?'none':'inline',transform:pos(0,(1-amount)*(m?12:21))},
     pageNow:{display:amount===1?'none':'inline'},
     selectedMark:{transform:pos(cx+(amount-.5)*span,bar)},
     labelNow:{opacity:1-.26*amount},
     labelPast:{opacity:.74+.26*amount}
   };
   return {edge,TY,BY,t,span,bar,cx,state}
 }
 function common(W,H,m,amount){
   const {edge,TY,BY,t,span,bar,cx,state}=sections(W,H,m,amount);
   const get=k=>attrs(k,state);
   let a=heading(W,m,m?38:min(64,H*.082),edge,ivory);
   a+=label('title',cx,TY,m?min(40,H*.052):min(88,H*.093),ivory,.5,'pointer-events="none"');
   a+=line(`M${cx-span} ${bar}h${2*span}`,1,ivory,'opacity=".32" pointer-events="none"');
   a+=gp(line(`M${-span/2} 0h${span}`,1.9,gold)+flare(0,0,m?.48:.63*t),get('selectedMark')+' pointer-events="none"');
   const flags=['current','past'];
   for(const [i,key] of flags.entries()){
     const x=cx+span*(i-.5),y=(m?BY-6:BY-7*t);
     const bod=rect(x-span/2,y-(m?23:27*t),span,m?46:54*t,'transparent')+
       gp(label(key,x,BY,m?16.8:21*t,ivory,.5),get(i?'labelPast':'labelNow'));
     a+=button(key,words[key][0]+' projektai',bod,`class="modeLink" id="switch${i}" aria-pressed="${i===Math.round(amount)}" aria-controls="${i?'pagePast':'pageNow'}"`);
   }
   return gp(a,'id="topNav"')
 }
 function archiveLayout(W,H,m,weights){
   const {edge,f,top,bottom}=viewProps(W,H,m);
   const full=W-2*edge,extent=bottom-top;
   const wideW=full*.615;
   const box={x:edge,y:top,w:m?full:wideW,h:m?extent*.489:extent};
   const ix=m?edge:edge+wideW+full*.048,iw=W-edge-ix;
   const iy=m?top+box.h+extent*.046:top+.065*extent;
   const step=m?extent*.133:extent*.226;
   const offset=m?iy+extent*.065:iy+.172*extent;
   const lw=m?min(80,step*.96):min(iw*.233,step*.94);
   const lh=m?min(step*.71,lw*.69):min(lw*.78,step*.676);
   const state={},rows=[];
   const first=Math.floor(weights.indexOf(max(...weights))/3)*3;
   const k=m?1:f;
   for(const [i,album] of albums.entries()){
     const u=weights[i];
     const mid=offset+step*(i%3+.5);
     state['albumLink'+i]={display:i>=first&&i<first+3?'inline':'none'};
     const x=ix+lw+(m?16:24*f);
     rows.push({x:ix,y:mid-lh/2,mid,lw,lh,tx:x});
     const [w,h]=album.size,scale=max(box.w/w,box.h/h)*(1+.032*(1-u));
     const p=pos(box.x+(box.w-w*scale)*.5,box.y+(box.h-h*scale)*(i===1?.49:.5),scale);
     state['plate'+i]={transform:p,opacity:u};
     state['caption'+i]={opacity:u};
     state['ordinal'+i]={opacity:u};
     state['thumb'+i]={opacity:.63+.37*u};
     state['border'+i]={opacity:u};
     state['rowName'+i]={opacity:.76+.24*u};
     state['rowGo'+i]={opacity:u};
   }
   return {edge,f,k,top,box,ix,iw,iy,offset,step,rows,state}
 }
 function shelf(W,H,m,weights){
   const {edge,f,k,top,box,ix,iw,iy,offset,step,rows,state}=archiveLayout(W,H,m,weights);
   const get=key=>attrs(key,state);
   const {x,y,w,h}=box;
   const inset=m?7:15*f;
   const a0=x+inset,b0=y+inset;
   let a=rect(0,-50,W,H+100,'#051711');
   a+=gradient('warmth',[[0,'#614327',.26],[1,'#051710',0]],'r');
   a+=rect(-W*.3,top-H*.36,W*1.67,H*1.55,'url(#warmth)');
   a+=gradient('archiveFade',[[0,'#07130c',.09],[.43,'#07140d',0],[.8,'#061610',.52],[1,'#02110b',.92]]);
   let cover=rect(x,y,w,h,'#11231c');
   let art='';
   for(const [i,album] of albums.entries()){
     art+=`<use xlink:href="#${album.photo}" ${get('plate'+i)}/>`
   }
   cover+=clip('cropCover',x,y,w,h,art)+rect(x,y,w,h,'url(#archiveFade)');
   const path=trim(a0,b0,w-2*inset,h-2*inset);
   for(const [w0,c,b] of [[15,'#ffb541',.08],[7,'#ffb541',.18],[3.6,'#ffbd5b',.31],[1.55,'#fff2c1',.98]]){
     cover+=line(path,w0*(m?.71:k),c,opacity(b))
   }
   cover+=flare(a0,b0,m?.86:1.04*k);
   const cx=x+(m?23:54*k),bottom=y+h-(m?30:59*k);
   const size=m?min(30,h*.13):min(61*k,w/9);
   if(demo)cover+=label('sample',cx,bottom-size*1.26,m?10.4:15*k,gold);
   for(const [i,item] of albums.entries()){
     const project=completed[single?0:i];
     const meta=[project.location,project.year].filter(Boolean).join('  ·  ');
     const caption=meta?titleText(meta,cx,bottom-size*1.26,m?13:19*k,gold,w*.69):'';
     cover+=gp(caption+titleFor(i,cx,bottom,size,ivory,w*.72,true),get('caption'+i))
   }
   cover+=mark(x+w-(m?42:82*k),bottom-size*.34,m?.745:1.07*k,ivory,true);
   const selected=weights.indexOf(max(...weights));
   a+=button('enlarge','Padidinti. '+esc(albums[selected].title),cover,'id="fullCover" class="fullCover" aria-haspopup="dialog"');
   const headingY=iy+(m?min(25,step*.32):min(49*f,step*.33));
   a+=label(single?'gallery':'archive',ix,headingY,m?min(28,step*.41):52*f,ivory);
   for(const i of albums.keys()){
     const dy=headingY-(m?3:7*f);
     const cnt=fmt(i+1)+'  /  '+fmt(albums.length);
     a+=gp(albums.length===3?label('count'+i,ix+iw,dy,m?12:16*f,gold,1):titleText(cnt,ix+iw,dy,m?14:20*f,gold,iw*.3,1),get('ordinal'+i))
   }
   for(const [i,album] of albums.entries()){
     const r=rows[i],sy=offset+(i%3)*step;
     const {x,y,mid,lw,lh,tx}=r;
     const [pw,ph]=album.size,q=max(lw/pw,lh/ph);
     let row=line(`M${ix} ${sy}h${iw}`,1,'#ffe9c2',opacity(.27));
     const th=clip('tClip'+i,x,y,lw,lh,symbol(album.photo,x+(lw-pw*q)/2,y+(lh-ph*q)*.5,q));
     row+=gp(th,get('thumb'+i))+gp(line(trim(x-2.8,y-2.8,lw+5.6,lh+5.6),1.25,gold),get('border'+i));
     const fs=m?min(21.3,step*.35):min(31*f,(W-edge-tx-57*f)/7.37);
     row+=gp(titleFor(i,tx,mid+.34*fs,fs,ivory,W-edge-tx-(m?47:63*f)),get('rowName'+i));
     const ax=W-edge-(m?18:24*f),ak=m?.57:.76*f;
     row+=round(ax,mid,ak,ivory);
     row+=gp(mark(ax,mid,ak,ivory,true),get('rowGo'+i));
     row+=rect(ix-5,sy,iw+10,step,'transparent');
     a+=button('album'+i,'Peržiūrėti. '+esc(album.title),row,`${get('albumLink'+i)} data-album="${i}" class="albumLink" aria-pressed="${selected===i}" aria-haspopup="dialog"`)
   }
   a+=line(`M${ix} ${offset+step*min(3,albums.length)}h${iw}`,1,'#ffe9c2',opacity(.27));
   if(albums.length>3){
     const y=m?H-24:H-35;
     const s=m?.7:.84;
     a+=button('prevSet','Ankstesni įrašai',dot(ix+26,y,25*s,'transparent')+round(ix+26,y,s,ivory,'none','left'),'class="q-nav"');
     a+=button('nextSet','Kiti įrašai',dot(ix+iw-26,y,25*s,'transparent')+round(ix+iw-26,y,s,ivory,'none','right'),'class="q-nav"')
   }
   return a+(demo?note(W,H,m,ivory,m?'examplesMobile':'examples'):'')
 }
 function paint(W,H,m,amounts,past=0,photos=albumTarget(0)){
   if(!available){
     const edge=m?21:.043*W;
     const orig=heading(W,m,m?38:64,edge,ivory)+label('title',W*.5,m?H*.16:H*.167,m?min(40,H*.056):min(100,H*.11),ivory,.5,'pointer-events="none"');
     return glows()+portals(W,H,m,amounts)+orig
   }
   const state=sections(W,H,m,past).state;
   return glows()+archiveImages()+rect(0,0,W,H,'#051711')+
     gp(portals(W,H,m,amounts),attrs('pageNow',state))+
     gp(shelf(W,H,m,photos),attrs('pagePast',state))+common(W,H,m,past)
 }
 return {layout,paint,target,names,categories,albums,sections,archiveLayout,available,completed,single,albumTarget,demo}
}

