function setupReview(scene){
 const id=s=>document.getElementById(s);
 const inside=id('inside'),frame=id('windowFrame'),stage=id('stage'),design=id('design');
 const picture=id('picture'),{names,categories}=scene;
 const prefersStill=window.matchMedia('(prefers-reduced-motion: reduce)');
 const hover=window.matchMedia('(hover: hover) and (pointer:fine)');
 const still=()=>prefersStill.matches||id('motion').classList.contains('paused');
 const live=()=>!inside.hidden&&!inside.inert&&!picture.open;
 const nearest=e=>e.target.closest?.('[data-command]');
 const indexOf=g=>g?.hasAttribute('data-choice')?Number(g.dataset.choice):-1;
 const count=names.length;
 const detail=id('detail');
 let project=null;
 id('toHome').querySelector('svg').innerHTML=scene.brand;

 let W,H,m,lastW=0,lastH=0,frameId=0,press,ignoreClick=0,zoom;
 let expanded=-1,active=0,weights=scene.target(-1),input='';

 const {available,albums,completed,single,albumTarget}=scene;
 let past=0,section=0,selected=0,slides=albumTarget(0),savedPhoto=0;
 const tracks={};
 function animate(channel,duration,interpolate){
   cancelAnimationFrame(tracks[channel]);
   const start=performance.now();
   if(still()){interpolate(1);return}
   const tick=now=>{
     const x=Math.min(1,Math.max(0,(now-start)/duration));
     if(x>=1||still()){interpolate(1);return}
     interpolate(x*x*(3-2*x));tracks[channel]=requestAnimationFrame(tick)
   };
   tracks[channel]=requestAnimationFrame(tick)
 }
 function updateControls(){
   if(!available)return;
   for(const i of [0,1]){
     const group=id(i?'pagePast':'pageNow');
     group.setAttribute('aria-hidden',String(i!==section));
     id('switch'+i).setAttribute('aria-pressed',String(i===section));
     for(const g of group.querySelectorAll('[data-command]'))g.setAttribute('tabindex',i===section?'0':'-1')
   }
   for(const i of albums.keys())id('albumLink'+i).setAttribute('aria-pressed',String(i===selected));
   id('fullCover').setAttribute('aria-label','Padidinti. '+albums[selected].title);
   const desc=section?'Įgyvendinti projektai':'Vystomi projektai';
   stage.setAttribute('aria-label',desc);id('showTitle').textContent=desc;
   if(section)id('announcement').textContent=desc+'. '+albums[selected].title
 }
 function switchMode(next){
   if(!available||next===section||!live())return;
   if(next&&expanded!==-1)select(-1);
   section=next;
   updateControls();
   if(!section)id('announcement').textContent='Vystomi projektai';
   if(input==='keyboard')id('switch'+next)?.focus({preventScroll:true});
   const from=past;
   animate('page',550,k=>{
     past=k===1?next:from+(next-from)*k;
     patch(scene.sections(W,H,m,past).state)
   })
 }
 function choose(index){
   const count=albums.length;
   if(!available||!section)return;
   index=(index+count)%count;
   if(index===selected)return;
   const a=slides.slice(),b=albumTarget(index),old=selected;
   selected=index;updateControls();
   const apply=k=>{
     slides=k===1?b:a.map((x,i)=>x+k*(b[i]-x));
     patch(scene.archiveLayout(W,H,m,slides).state)
   };
   if(Math.floor(old/3)!==Math.floor(index/3)){cancelAnimationFrame(tracks.slides);apply(1)}
   else animate('slides',445,apply)
 }
 function photoAt(index=selected,sub=0){
   choose(index);
   const album=completed[single?0:selected],photos=album.photos;
   savedPhoto=single?selected:(sub+photos.length)%photos.length;
   showPhoto(album,savedPhoto)
 }
 function showPhoto(album,index){
   const {photos}=album,ph=photos[index];
   id('bigPic').src=ph.src;
   id('bigPic').alt=ph.alt||ph.title;
   id('picTitle').textContent=album.title;
   const number=String(index+1).padStart(2,'0')+' / '+String(photos.length).padStart(2,'0');
   id('picCopy').textContent=[ph.title||ph.alt,number].join('   ·   ');
   id('picCredit').textContent=album.credit||[album.location,album.year].filter(Boolean).join(' · ');
   id('prevPic').hidden=id('nextPic').hidden=photos.length===1;
   if(!picture.open){
     picture.showModal();id('hidePic').focus();
     if(!still())picture.animate?.([{opacity:0,transform:'scale(.966)'},{opacity:1,transform:'scale(1)'}],{duration:330,easing:'ease-out'})
   }else if(!still())id('bigPic').animate?.([{opacity:.55},{opacity:1}],{duration:245,easing:'ease-out'})
 }
 const rowIndex=g=>g?.dataset?.album!==undefined?Number(g.dataset.album):-1;
 function handlePast(g,touch){
   const cmd=g?.dataset.command;
   if(cmd==='home'||cmd==='current'){switchMode(0);return}
   if(cmd==='nextSet'||cmd==='prevSet'){
     const pages=Math.ceil(albums.length/3);
     choose(3*((pages+Math.floor(selected/3)+(cmd==='nextSet'?1:-1))%pages));return
   }
   if(cmd==='enlarge'){photoAt();return}
   const i=rowIndex(g);
   if(i>=0){
     if(touch&&i!==selected)choose(i);else photoAt(i)
   }
 }

 function describe(){
   for(const g of design.querySelectorAll('[data-choice]')){
     const i=indexOf(g);
     g.setAttribute('aria-label',(count>1&&input==='touch'&&expanded!==i?'Išplėsti. ':'Peržiūrėti. ')+names[i]);
     if(count>1)g.setAttribute('aria-expanded',String(i===expanded));
   }
   id('announcement').textContent=expanded<0?'':names[expanded]+'. '+categories[expanded]
 }
 function paint(){
   const {width:w,height:h}=frame.getBoundingClientRect();
   if(w<1||h<1||(w===lastW&&h===lastH))return;
   lastW=w;lastH=h;
   const ratio=w/h;
   m=ratio<.87;
   W=m?Math.max(390,Math.round(671*ratio)):Math.max(1536,Math.round(698*ratio));
   H=Math.max(m?636:670,Math.round(W/ratio));
   stage.setAttribute('viewBox','0 0 '+W+' '+H);
   stage.style.height=Math.max(h,Math.round(H*w/W))+'px';
   frame.scrollTop=0;
   design.innerHTML=scene.paint(W,H,m,weights,past,slides);
   describe();updateControls()
 }
 function redraw(next){
   weights=next;
   patch(scene.layout(W,H,m,weights).state)
 }
 function patch(state){
   for(const [name,attrs] of Object.entries(state)){
     const node=id(name);
     for(const [key,value] of Object.entries(attrs)){
       const v=String(value);
       if(node.getAttribute(key)!==v)node.setAttribute(key,v)
     }
   }
 }
 // Interruptible motion. Always resume from the proportions on screen.
 function select(i,force=false){
   if(i===expanded&&!force)return;
   cancelAnimationFrame(frameId);
   frameId=0;
   expanded=i;
   describe();
   const a=weights.slice(),b=scene.target(i),start=performance.now();
   if(still()||force){redraw(b);return}
   const tick=now=>{
     const t=Math.max(0,Math.min(1,(now-start)/655));
     if(t>=1||still()){frameId=0;redraw(b);return}
     const k=t*t*(3-2*t);
     redraw(a.map((x,j)=>x+(b[j]-x)*k));
     frameId=requestAnimationFrame(tick)
   };
   frameId=requestAnimationFrame(tick)
 }
 function bringForward(){
   const enabled=!!stage.animate&&!still();
   detail.classList.toggle('approach',enabled);
   if(!enabled)return;
   const card=scene.layout(W,H,m,weights).cards[active];
   const x=(card.x+card.w*.5)/W,y=(card.y+card.h*.45)/H,factor=count===1?1.26:m?2.1:Math.min(3.37,W/card.w*1.05);
   const css=`translate(${(0.5-x)*100}%,${(0.5-y)*100}%) scale(${factor})`;
   zoom?.cancel();
   frame.classList.toggle('approach',true);
   zoom=stage.animate([
     {transformOrigin:`${x*100}% ${y*100}%`,transform:'translate(0%,0%) scale(1)'},
     {transformOrigin:`${x*100}% ${y*100}%`,transform:css}
   ],{duration:900,fill:'forwards',easing:'cubic-bezier(.58,.02,.2,1)'})
 }
 function displayShot(index){
   const {photos}=project;
   savedPhoto=(index+photos.length)%photos.length;
   const shot=photos[savedPhoto];
   id('detailPhoto').src=shot.src;
   id('detailPhoto').alt=shot.alt;
   for(const [i,button] of Array.from(id('thumbs').children).entries()){
     button.setAttribute('aria-pressed',String(i===savedPhoto))
   }
   if(picture.open)showPhoto(project,savedPhoto)
 }
 function open(index,animateEntry){
   active=index;
   project=scene.active[index];
   if(section)switchMode(0);
   select(index,!animateEntry);
   if(animateEntry)bringForward();
   inside.inert=true;
   id('category').textContent=project.category;
   id('detailTitle').textContent=project.title;
   id('description').textContent=project.description;
   id('location').hidden=!project.location;
   id('location').querySelector('span').textContent=project.location;
   const thumbs=id('thumbs');
   thumbs.replaceChildren();
   project.photos.forEach((photo,i)=>{
     const button=document.createElement('button'),img=document.createElement('img');
     img.src=photo.src;img.alt=photo.alt;
     button.append(img);button.onclick=()=>displayShot(i);
     thumbs.append(button)
   });
   displayShot(0);
   detail.hidden=false;detail.scrollTop=0;
   id('detailTitle').focus({preventScroll:true})
 }
 function close(){
   if(!project)return;
   project=null;detail.hidden=true;inside.inert=false;
   detail.classList.toggle('approach',false);
   frame.classList.toggle('approach',false);
   zoom?.cancel();zoom=null;
   select(input==='mouse'?-1:active,true);
   design.querySelector('[data-choice="'+active+'"]')?.focus({preventScroll:true})
 }
 id('zoomShot').onclick=()=>showPhoto(project,savedPhoto);
 function shift(delta){
   if(project){displayShot(savedPhoto+delta);return}
   if(section){
     if(picture.open){
       if(single)photoAt(selected+delta);
       else photoAt(selected,savedPhoto+delta)
     }else{
       choose(selected+delta);
       if(input==='keyboard')id('albumLink'+selected)?.focus({preventScroll:true})
     }
     return
   }
   if(count===1)return;
   const next=expanded<0?(delta>0?0:count-1):(expanded+delta+count)%count;
   select(next);
   if(input==='keyboard')design.querySelector('[data-choice="'+next+'"]')?.focus({preventScroll:true})
 }
 function activate(g,touch=false){
   if(!live())return;
   if(g?.dataset.command==='past'){switchMode(1);return}
   if(section){handlePast(g,touch);return}
   if(g?.dataset.command==='current')return;
   if(g?.dataset.command==='home'){select(-1);window.goHome?.();return}
   const i=indexOf(g);
   if(i===-1||count>1&&touch&&expanded!==i)select(i);
   else window.openProject(scene.active[i].slug)
 }
 stage.addEventListener('pointermove',e=>{
   if(!live()||e.pointerType==='touch'||(e.pointerType==='pen'&&e.buttons))return;
   input='mouse';
   if(section){const i=rowIndex(nearest(e));if(i>=0)choose(i);return}
   select(indexOf(nearest(e)))
 });
 stage.addEventListener('pointerleave',e=>{
   if(live()&&e.pointerType!=='touch'&&input==='mouse')select(-1)
 });
 window.addEventListener('blur',()=>{if(live()&&input==='mouse')select(-1)});
 stage.addEventListener('pointerdown',e=>{input=e.pointerType==='touch'?'touch':'mouse'});
 stage.addEventListener('click',e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   e.preventDefault();
   if(performance.now()<ignoreClick)return;
   const touch=e.pointerType==='touch'||(!e.pointerType&&(input==='touch'||!input&&!hover.matches));
   input=touch?'touch':'mouse';
   activate(nearest(e),touch)
 });
 stage.addEventListener('focusin',e=>{
   if(live()&&input==='keyboard'){
     if(section){const i=rowIndex(nearest(e));if(i>=0)choose(i)}
     else select(indexOf(nearest(e)))
   }
 });
 stage.addEventListener('focusout',e=>{
   if(live()&&!section&&input==='keyboard'&&!stage.contains(e.relatedTarget))select(-1)
 });
 stage.addEventListener('keydown',e=>{
   const g=nearest(e);
   if(g&&(e.key==='Enter'||e.key===' ')){
     input='keyboard';e.preventDefault();activate(g)
   }
 });
 function swipe(el){
   el.addEventListener('touchstart',e=>{
     input='touch';
     press=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null
   },{passive:true});
   el.addEventListener('touchend',e=>{
     if(!press)return;
     const touch=e.changedTouches[0],dx=touch.clientX-press[0],dy=touch.clientY-press[1];
     press=null;
     if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5){
       ignoreClick=performance.now()+445;shift(dx<0?1:-1)
     }
   },{passive:true});
   el.addEventListener('touchcancel',()=>{press=null})
 }
 swipe(id('zoomShot'));swipe(stage);swipe(picture.querySelector('.media'));
 id('prevPic').onclick=()=>shift(-1);id('nextPic').onclick=()=>shift(1);id('hidePic').onclick=()=>picture.close();
 picture.addEventListener('click',e=>{
   if(e.target!==picture)return;
   const r=picture.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)picture.close()
 });
 picture.addEventListener('close',()=>{
   if(!project&&section&&input==='keyboard'&&live())id('albumLink'+selected)?.focus({preventScroll:true})
 });
 document.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||dlg.open)return;
   if(project){
     if(e.key==='Escape'&&!picture.open){e.preventDefault();window.enterCube()}
     if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
       e.preventDefault();shift(e.key==='ArrowRight'?1:-1)
     }
     return
   }
   if(inside.hidden||inside.inert)return;
   if(e.key==='Tab')input='keyboard';
   if(!picture.open&&section&&e.key==='Escape'){
     e.preventDefault();input='keyboard';switchMode(0);return
   }
   if(!picture.open&&available&&e.target?.id?.startsWith('switch')&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){
     e.preventDefault();input='keyboard';switchMode(1-section);return
   }
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'||(!picture.open&&m&&(e.key==='ArrowUp'||e.key==='ArrowDown'))){
     e.preventDefault();input='keyboard';shift(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1);return
   }
   if(count>1&&!picture.open&&e.key==='Escape'&&expanded!==-1){
     e.preventDefault();select(-1)
   }
 });
 if(typeof ResizeObserver==='function')new ResizeObserver(()=>paint()).observe(frame);
 window.addEventListener('resize',()=>paint());
 window.fitReview=paint;
 paint();
 return {projects:scene.active,open,close}
}

