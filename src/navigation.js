(()=>{
 const id=s=>document.getElementById(s);
 const hero=document.querySelector('main'),forest=document.querySelector('.forest');
 const img=id('photo'),clean=id('unlit'),canvas=id('light'),trip=id('flight'),pause=id('motion');
 const home=id('home'),inside=id('inside'),portalTitle=id('showTitle'),launch=document.querySelector('.projects');
 const viewer=id('picture');
 function direct(inProjects){
   home.inert=inProjects;home.style.opacity=inProjects?0:1;
   inside.hidden=inside.inert=!inProjects;inside.style.opacity=1;
   if(inProjects)window.fitReview();
   (inProjects?portalTitle:launch)?.focus({preventScroll:true});
 }
 const homeTitle=document.title;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const ctx=canvas.getContext('2d',{alpha:false});
 const canFly=ctx&&trip.getContext('2d',{alpha:false});
 let ready=false,p=0,direction=0;
 function route(initial=false){
   const hash=location.hash;
   const index=review.projects.findIndex(project=>hash==='#projektai/'+project.slug);
   const projects=index>=0||hash==='#projektai';
   if(dlg.open)dlg.close();
   if(viewer.open)viewer.close();
   review.close();
   document.title=index>=0?review.projects[index].title+' — Green Estate':
     projects?'Mūsų projektai — Green Estate':homeTitle;
   // Direct links and history jumps may arrive before the oak images load.
   if(initial||!ready||index>=0){
     const fromPortal=!initial&&p===1&&!direction;
     p=projects?1:0;direction=0;
     if(ready){compose();land();update()}
     else if(!initial||projects)direct(projects);
     if(index>=0)review.open(index,fromPortal);
   }else if(projects&&p===1&&!direction){
     window.fitReview()
   }else navigate(projects?1:-1)
 }
 function visit(hash){
   if(location.hash!==hash)window.history.pushState(null,'',hash||location.pathname+location.search);
   route()
 }
 window.goHome=()=>visit('');
 window.enterCube=()=>visit('#projektai');
 window.openProject=slug=>visit('#projektai/'+slug);
 for(const link of [id('toHome'),id('toProjects')]){
   link.addEventListener('click',e=>{
     if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
     e.preventDefault();
     if(link.id==='toHome')window.goHome();else window.enterCube()
   })
 }
 window.addEventListener('hashchange',()=>route());
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!dlg.open&&!viewer.open&&!e.defaultPrevented&&(p>0||direction>0)){
     e.preventDefault();window.goHome()
   }
 });
 route(true);
 if(!canFly)return;
 const buffer=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 let draw,fly,box,playing=!reduced.matches,frame=0,stamp=null,elapsed=5.25,hoverTime=-50;
 const secondsIn=2.85,secondsOut=2.4;
 const active=()=>ready&&playing&&!document.hidden&&!dlg.open&&(p<1||direction!==0);
 function fit(){
   const rect=hero.getBoundingClientRect(),r=forest.getBoundingClientRect();
   const w=Math.max(1,rect.width),h=Math.max(1,rect.height);
   const ratio=Math.min(window.devicePixelRatio||1,2.25,Math.sqrt(1610000/(w*h)));
   const tw=Math.max(1,Math.round(w*ratio)),th=Math.max(1,Math.round(h*ratio));
   if(trip.width!==tw||trip.height!==th){trip.width=tw;trip.height=th}
   box={x:(r.left-rect.left)*tw/w,y:(r.top-rect.top)*th/h,w:r.width*tw/w}
 }
 function compose(){
   const v=flightTiming(p);
   if(v.handoff<1&&!canvas.hidden)draw(elapsed,elapsed-hoverTime);
   if(p>0&&p<1)fly(elapsed,p,box);
   trip.hidden=p===0||p===1;
   trip.style.opacity=String(v.handoff);
   home.style.opacity=String(v.home);
   pause.style.opacity=String(v.home);
   pause.hidden=p>0;
   if(v.inside>0){
     if(inside.hidden){inside.hidden=false;window.fitReview()}
     inside.style.opacity=String(v.inside);
   }else inside.hidden=true;
 }
 function land(){
   direction=0;
   home.inert=p===1;
   inside.inert=p!==1;
   pause.disabled=false;pause.hidden=p===1;
   (p===1?portalTitle:launch)?.focus({preventScroll:true})
 }
 function loop(now){
   if(!active())return;
   if(stamp===null||now-stamp>=1000/60-1){
     const dt=stamp===null?0:Math.min(.075,Math.max(0,now-stamp)/1000);
     stamp=now;elapsed+=dt;
     if(direction)p=Math.min(1,Math.max(0,p+dt*(direction>0?1/secondsIn:-1/secondsOut)));
     compose();
     if((direction>0&&p>=1)||(direction<0&&p<=0))land()
   }
   if(active())frame=requestAnimationFrame(loop)
 }
 function update(){
   cancelAnimationFrame(frame);stamp=null;
   const label=playing?'Pristabdyti animaciją':'Paleisti animaciją';
   pause.setAttribute('aria-label',label);pause.title=label;
   pause.classList.toggle('paused',!playing);
   if(active())frame=requestAnimationFrame(loop)
 }
 function navigate(sign){
   if(!ready||sign===direction||(direction===0&&p===(sign>0?1:0)))return;
   fit();direction=sign;
   home.inert=inside.inert=true;pause.disabled=true;
   if(!playing||reduced.matches){
     p=direction>0?1:0;compose();land();
   }
   update()
 }
 function load(){
   if(ready||!img.naturalWidth||!clean.naturalWidth||!img.complete||!clean.complete)return;
   draw=oakLight(ctx,buffer,img);
   fly=oakFlight(trip,buffer,clean);
   ready=true;pause.hidden=p===1;fit();
   if(playing){draw(elapsed);canvas.hidden=false}
   update();
 }
 function resize(){
   if(!ready)return;
   fit();if(p>0)compose()
 }
 function sweepOnFocus(){if(active()&&!direction&&p===0&&elapsed>4.8&&elapsed-hoverTime>2.65)hoverTime=elapsed}
 launch.addEventListener('pointerenter',sweepOnFocus);
 launch.addEventListener('focus',sweepOnFocus);
 pause.addEventListener('click',()=>{
   if(direction)return;
   playing=!playing;
   if(playing&&canvas.hidden){canvas.hidden=false;elapsed=5.25;compose()}
   update()
 });
 document.addEventListener('visibilitychange',update);
 new MutationObserver(update).observe(dlg,{attributes:true,attributeFilter:['open']});
 reduced.addEventListener('change',()=>{
   playing=!reduced.matches;hoverTime=-50;
   canvas.hidden=!playing||!ready;
   if(ready){
     if(direction){p=direction>0?1:0;compose();land()}
     else compose()
   }
   update()
 });
 window.addEventListener('resize',resize);
 if(typeof ResizeObserver==='function')new ResizeObserver(resize).observe(hero);
 for(const photo of [img,clean])photo.addEventListener('load',load,{once:true});
 load();
})();
