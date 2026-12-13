function oakLight(ctx,makeCanvas,forest) {
 const PI=Math.PI,TAU=2*PI,clamp=x=>Math.min(1,Math.max(x,0)),smooth=t=>clamp(t)**2*(3-2*clamp(t));
 const env=(t,a,b,c,d)=>smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c)));
 const A=[826,739],B=[1315.5,765.5],C=[1504,727],D=[1074,709.5],
       a=[827,287.6],b=[1314,204.3],c=[1501,306],d=[1074,355];
 const edge=(p,q,start,end,lo=0,hi=1,fac=1)=>{
   const dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy);
   return {p,q,start,end,lo,hi,fac,len,angle:Math.atan2(dy,dx)};
 };
 const edges=[
   edge(A,D,.25,.96),edge(D,C,.96,2.1,0,.084,.7),edge(D,C,.96,2.1,.36,1,.76),
   edge(A,B,.25,1.58),edge(B,C,1.58,2.1),
   edge(A,a,.64,2.30),edge(D,d,1.18,2.45,0,.278,.75),
   edge(B,b,1.7,3.54),edge(C,c,2.13,3.73),
   edge(a,d,2.3,3.25,0,.57,.72),edge(d,c,3.25,4.49,.78,1,.66),
   edge(a,b,2.30,3.95),edge(c,b,3.73,4.51)
 ];
 function sprite(stops){
  const img=makeCanvas(192,192),g=img.getContext('2d'),gr=g.createRadialGradient(96,96,0,96,96,96);
  for(const [x,col] of stops)gr.addColorStop(x,col);
  g.fillStyle=gr;g.fillRect(0,0,192,192);return img
 }
 const flare=sprite([[0,'#fffff8'],[.043,'#fffada'],[.11,'#ffde8bdc'],[.24,'#ffb34172'],[.5,'#ff92201c'],[1,'#ff9e1d00']]);
 const mist=sprite([[0,'#ffd582da'],[.31,'#ffbf6084'],[.68,'#ffb85324'],[1,'#ff9a2300']]);
 const dust=sprite([[0,'#fffae7'],[.34,'#fff6d8fa'],[.48,'#ffe4a8ba'],[.68,'#ffd97330'],[1,'#ffc05600']]);
 function glow(img,x,y,w,h,alpha=1,rot=0){
  if(alpha<.001)return;
  ctx.globalAlpha=clamp(alpha);
  if(rot){ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.drawImage(img,-w,-h,2*w,2*h);ctx.restore()}
  else ctx.drawImage(img,x-w,y-h,2*w,2*h);
 }
 function spark(x,y,s,k){s*=.77;k*=.82;
  glow(mist,x,y,125*s,126*s,.35*k);
  glow(flare,x,y,49*s,49*s,k);
  glow(flare,x,y,112*s,5.5*s,.9*k,-.045);
  glow(flare,x,y,6*s,30*s,.76*k);
 }
 // Attenuate the cold rails until the moving light reaches each section.
 function rail(E,t){
  const {p,angle,start,end,fac,lo,hi,len}=E;
  const u=(t-start)/(end-start),left=lo*len,right=hi*len,head=u*len;
  if(u>hi+.2)return;
  ctx.save();ctx.translate(...p);ctx.rotate(angle);
  const x=Math.max(left,head),w=right-x;
  if(w>0){
   ctx.globalCompositeOperation="source-over";ctx.globalAlpha=.8*fac;
   let g=ctx.createLinearGradient(0,-24,0,24);
   for(const [pos,a] of [[0,0],[.26,.14],[.4,.48],[.45,.76],[.5,.87],[.55,.76],[.60,.48],[.74,.14],[1,0]])g.addColorStop(pos,'rgba(49,26,6,'+a+')');
   ctx.fillStyle=g;ctx.fillRect(x-1,-24,w+2,48);
  }
  ctx.restore()
 }
 function sweep(E,u,power,span){
  const {p,angle,len,lo,hi,fac}=E,head=u*len,k=power*fac;
  if(u<lo-.03||head>len*hi+span||k<.01)return;
  ctx.save();ctx.translate(...p);ctx.rotate(angle);
  let x=Math.max(head-span,len*lo),z=Math.min(head+5,len*hi);
  if(z>x) {
   for(const [w,clr,alpha] of [[24,'255,146,34',.06],[13,'255,188,58',.31],[5.6,'255,224,105',.69],[2.5,'255,255,242',1]]){
    const g=ctx.createLinearGradient(head-span,0,head+5,0);
    g.addColorStop(0,'rgba('+clr+',0)');g.addColorStop(.82,'rgba('+clr+',.65)');g.addColorStop(.96,'rgba('+clr+',1)');g.addColorStop(1,'rgba('+clr+',0)');
    ctx.globalAlpha=clamp(k*alpha);ctx.fillStyle=g;ctx.fillRect(x,-w*.5,z-x,w)
   }
  }
  ctx.restore();
  const pt=clamp(u),px=p[0]+Math.cos(angle)*len*pt,py=p[1]+Math.sin(angle)*len*pt;
  if(u>=lo&&u<=hi)spark(px,py,1.04,k);
 }
 let seed=48871;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const oak=oakBreeze(ctx,makeCanvas,forest);
 const grains=Array.from({length:156},()=>[rand()*2-1,rand()*2-1,rand()*1.8+1.6,rand(),rand()*TAU,rand()*1.2+.65]);
 const path=[edge(A,a,0,1.55),edge(a,b,1.55,3.24),edge(b,B,3.24,5.18),edge(B,C,5.18,5.83),edge(C,c,5.83,7.3),edge(c,b,7.3,8.05)];
 return function paint(t,hover=-9){
  ctx.save();ctx.drawImage(forest,0,0,1586,992);oak.drawCanopy(t);
  const intro=smooth(t/4.55),loop=TAU*(t-4.55)/13;
  for(const E of edges)rail(E,t);
  const dim=.036+.44*(1-intro)+.065*(1-Math.cos(loop));
  ctx.fillStyle='rgba(2,14,9,'+dim+')';ctx.fillRect(0,0,1586,992);
  ctx.globalCompositeOperation='lighter';
  const sunrise=env(t,1.8,4.9,5.15,7.8), sun=.115+.25*sunrise+.082*Math.cos(loop);
  oak.scatter(t,glow,mist);
  glow(mist,1541,188,270,240,.12+.058*Math.sin(.63*t)+.21*sunrise);
  glow(mist,1130,730,497,62,.09*intro+.32*env(t,.26,1.96,2.3,4.55));
  glow(mist,1175,557,190,325,.16*env(t,1.3,3.33,4.3,5.6));
  for(const [x,y,z,offset,phase,sz] of grains){
   let f=(offset+t/13)%1, yaw=TAU*f+phase;
   let depth=z+.14*Math.cos(yaw);
   const px=1140+(x*940-76*f+26*Math.sin(yaw))/depth,
         py=472+(y*800+136*(.5-f)+24*Math.cos(yaw))/depth;
   let k=env(f,0,.17,.73,1)*(.5+.39*Math.sin(2*yaw))*(.48+.38*intro)*smooth((px-630)/220)*smooth((920-py)/173)*smooth((py-60)/145);
   if(px>1589||k<.03)continue;
   const r=sz*3.0/depth;
   glow(dust,px,py,r,r,k);
   if(k>.27)glow(flare,px,py,r*4,r*4,.19*k);
  }
  for(const E of edges)sweep(E,(t-E.start)/(E.end-E.start),.96,195);
  const highlights=[[A,.25],[D,.96],[B,1.58],[C,2.1],[a,2.3],[c,3.73],[b,4.47]];
  for(const [p,at] of highlights)spark(...p,at===4.47?1.95:1.04,.94*env(t,at-.14,at+.035,at+.085,at+.66));
  const l=(t-6.5)%13;
  if(t>6.5)for(const e of path)sweep(e,(l-e.start)/(e.end-e.start),.64,168);
  if(hover>=0&&hover<2.6)for(const e of path.slice(0,3))sweep(e,(hover*3-e.start)/(e.end-e.start),1.05,226);
  ctx.restore()
 }
}

// The portal is surveyed from the original 1586 x 992 shot. Off-axis pinhole
// projection keeps the shot registered to the page even on tall screens.
