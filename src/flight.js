function flightTiming(p) {
 const range=(l,h)=>{const a=Math.min(1,Math.max(0,(p-l)/(h-l)));return a*a*(3-2*a)};
 return {home:1-range(0,.15),handoff:range(0,.095),path:range(.055,.907),
         shade:range(.716,.955),inside:range(.784,.987),name:range(.793,.976),
         detail:range(.822,.993),action:range(.85,1)}
}
function oakFlight(canvas,makeCanvas,clean){
 const ctx=canvas.getContext('2d',{alpha:false}),film=makeCanvas(1586,992),fc=film.getContext('2d',{alpha:false});
 const {max,min,sin,cos,hypot,exp,pow,abs}=Math;
 const sat=x=>min(1,max(0,x)),mix=(a,b,t)=>a+(b-a)*t,ease=x=>sat(x)**2*(3-2*sat(x));
 const F=1420,T=1690,PX=1150,PY=632;
 const canopy=oakBreeze(fc,makeCanvas,clean,true);
 function halo(stops) {
  const b=makeCanvas(192,192),g=b.getContext('2d'),c=g.createRadialGradient(96,96,0,96,96,96);
  for(const [x,y] of stops)c.addColorStop(x,y);
  g.fillStyle=c;g.fillRect(0,0,192,192);return b
 }
 const sun=halo([[0,'#ffdea2ee'],[.30,'#ffb55781'],[.65,'#ffab381d'],[1,'#ff9b1800']]);
 const star=halo([[0,'#fffced'],[.05,'#fff5b9'],[.17,'#ffca6599'],[.52,'#ffa12621'],[1,'#ffa12600']]);
 const blur=halo([[0,'#fff6bbcc'],[.4,'#ffdf95bb'],[.52,'#ffdf9577'],[.8,'#ffc15616'],[1,'#ffc15600']]);
 function stamp(c,img,x,y,w,h,alpha,rot=0){
  if(alpha<.001||w<.01)return;
  c.globalAlpha=sat(alpha);
  if(rot){c.save();c.translate(x,y);c.rotate(rot);c.drawImage(img,-w,-h,2*w,2*h);c.restore()}
  else c.drawImage(img,x-w,y-h,w*2,h*2)
 }
 const glow=(...p)=>stamp(fc,...p);
 const shine=(...p)=>stamp(ctx,...p);
 function unproject(x,y,z){return [(x-PX)*z/F,(y-PY)*z/F,z]}
 const A=unproject(826,739,1590),B=unproject(1315.5,765.5,1278),C=unproject(1504,727,1703),D=unproject(1074,709.5,2026);
 const a=unproject(827,287.6,1590),b=unproject(1314,204.3,1278),c=unproject(1501,306,1703),d=unproject(1074,355,2026);
 const rails=[[a,d,1],[d,c,1],[d,D,1],[D,C,2],[A,D,2],[B,C,0],[C,c,0],[b,c,0],[A,B,0],[A,a,0],[B,b,0],[a,b,0]];
 let randSeed=23228;
 const rand=()=>((randSeed=(randSeed*1664525+1013904223)>>>0)/4294967296);
 const motes=Array.from({length:555},()=>[rand()*1470-755,rand()*580-453,rand()*1510+190,rand()*6.283,rand()*.84+.28,rand()]);
 let W,H,portrait,ox,oy,z,lens,cx,cy,scale,sx,sy,base,q;
 const project=([x,y,d])=>[ox+(x-cx)*lens/(d-z),oy+(y-cy)*lens/(d-z),lens/(d-z)];
 function setCamera(box,travel){
  W=canvas.width;H=canvas.height;portrait=W<=H;
  const r=box.w/1586, anchorX=box.x+r*PX,anchorY=box.y+r*PY;
  q=travel;
  // Ease the change in subject magnification, then solve for physical travel.
  z=T*(1-pow(198/T,q));
  cx=(portrait?-28:-92)*q;
  cy=(portrait?1:0)*q;
  const targetLens=portrait?min(H*.409,W*1.04):max(W*.422,H*.6);
  lens=F*r*pow(targetLens/(F*r),q);
  scale=(lens/F)*T/(T-z);
  const recenter=1-pow(1-q,2.1);
  const requestedX=mix(anchorX,W*(portrait?.265:.515),recenter);
  const requestedY=mix(anchorY,H*(portrait?.317:.43),recenter);
  ox=max(requestedX,W-(436-cx*F/T)*scale-.6);
  oy=requestedY;
  sx=ox-(PX+cx*F/T)*scale;sy=oy-(PY+cy*F/T)*scale;
  base=min(W/1536,H/830);
 }
 function prepareScene(t) {
  fc.save();fc.drawImage(clean,0,0,1586,992);
  canopy.drawCanopy(t);
  const intro=ease(t/4.55),cycle=(t-4.55)*Math.PI*2/13;
  let dim=.036+.44*(1-intro)+.065*(1-cos(cycle));
  fc.fillStyle='rgba(2,14,9,'+mix(dim,.035,ease(q*3))+')';fc.fillRect(0,0,1586,992);
  fc.globalCompositeOperation='lighter';
  canopy.scatter(t,glow,sun);
  glow(sun,1541,188,270,240,.12+.058*sin(.63*t)+.21*ease((t-1.8)/3.1)*(1-ease((t-5.15)/2.65)));
  glow(sun,1130,730,497,62,.095+.13*q);
  fc.restore()
 }
 // Solve the ray/ground intersection for each strip of the moss plane. Close
 // patches of grass travel faster than the trunk; the seam is under the roots.
 function environment(){
  ctx.fillStyle='#08150f';ctx.fillRect(0,0,W,H);
  ctx.drawImage(film,sx,sy,1586*scale,992*scale);
  // The moss rolls downhill in front of the roots. A shallower slope near
  // the oak avoids pulling the same blades across the whole foreground.
  const y0=sy+749*scale;
  if(y0>=H||q<.001)return;
  const stride=4,tilt=(z/T)/365;
  for(let y=max(Math.ceil(y0),0);y<H;y+=stride){
    const dist=(y+stride/2-y0)/scale;
    const k=1/(1+dist*tilt),span=k/scale;
    const v=749+dist*k;
    const u=PX+(cx*F/T)*(1+dist*k*(1-z/T)/365)-ox*span;
    const dh=max(.70,stride*k*k/scale);
    if(v>992)break;
    ctx.globalAlpha=ease(dist/44);
    ctx.drawImage(clean,u,v-dh*.5,W*span,dh,0,y,W,stride)
  }
  ctx.globalAlpha=1;
  const spill=ctx.createLinearGradient(0,y0,0,y0+scale*85);
  spill.addColorStop(0,'rgba(255,172,54,0)');spill.addColorStop(.4,'rgba(255,163,40,.037)');spill.addColorStop(1,'rgba(255,163,40,0)');
  ctx.fillStyle=spill;ctx.fillRect(0,y0,W,H-y0)
 }
 // Frustum clipping before perspective division also handles a beam behind the viewer.
 function clipped(one,two){
  let near=0,far=1;
  const evalPlanes=([x,y,d])=>[d-z-12,(x-cx)*lens+(ox+133)*(d-z),(cx-x)*lens+(W-ox+133)*(d-z),(y-cy)*lens+(oy+133)*(d-z),(cy-y)*lens+(H-oy+133)*(d-z)];
  let aa=evalPlanes(one),bb=evalPlanes(two);
  for(let i=0;i<5;i++){
    if(aa[i]<0&&bb[i]<0)return null;
    if(aa[i]<0)near=max(near,aa[i]/(aa[i]-bb[i]));
    if(bb[i]<0)far=min(far,aa[i]/(aa[i]-bb[i]))
  }
  if(near>=far)return null;
  let pt=u=>project(one.map((v,i)=>mix(v,two[i],u)));
  return [pt(near),pt(far)]
 }
 const crown=[[805,524],[846,477],[895,396],[916,344],[974,324],[979,273],[1040,270],[1066,207],[1170,212],[1274,166],[1357,200],[1412,314],[1447,323],[1454,367],[1503,388]];
 const skirts=[[805,537],[879,572],[903,643],[992,612],[1039,623],[1092,601],[1122,613],[1176,638],[1212,606],[1240,635],[1302,629],[1361,635],[1400,588],[1452,625],[1483,550],[1503,398]];
 function contour(points,x) {
   for(let i=1;i<points.length;i++){
    const [xa,ya]=points[i-1],[xb,yb]=points[i];
    if(x<=xb)return mix(ya,yb,sat((x-xa)/(xb-xa)))
   }
   return points.at(-1)[1]
 }
 function occlusion(px,py,type){
  let x=(px-sx)/scale,y=(py-sy)/scale;
  if(x<805||x>1503)return 1;
  let tw=31+max(0,y-688)*.43;
  const trunk=ease((abs(1169-x)-tw)/4);
  if(type===2)return trunk;
  if(y>=622)return trunk*ease((y-contour(skirts,x)+4)/8);
  const top=contour(crown,x);
  return max(ease((top-y+4)/9),ease((y-contour(skirts,x)+4)/9))*trunk
 }
 // The emissive bars have physical thickness. Their projected widths, bloom
 // and defocus increase near the lens.
 const bands=[[29,'#fd810b',.028],[19,'#ff8b0b',.06],[11,'#ff920e',.115],[6.4,'#ff9a19',.25],[3.6,'#ffbc47',.52],[2.12,'#ffdb8e',.93],[1.38,'#fff3d4',1]];
 function luminous(P,Q,id,kind,power){
  const seg=clipped(P,Q);if(!seg)return;
  let [[x,y,s],[u,v,r]]=seg,len=hypot(u-x,v-y);if(len<.1)return;
  const nx=(v-y)/len,ny=(x-u)/len;
  const strength=kind?.8:1;
  const brush=(f,g,alpha)=>{
   if(alpha<.012)return;
   let x0=mix(x,u,f),x1=mix(x,u,g),y0=mix(y,v,f),y1=mix(y,v,g);
   const p=mix(s,r,f),d=mix(s,r,g),l=max(.1,min(13,p)),h=max(.1,min(13,d));
   for(const [radius,col,opacity] of bands){
    const a=radius*(radius>4?pow(l,.68):l),b=radius*(radius>4?pow(h,.68):h);
    ctx.globalAlpha=sat(strength*power*alpha*opacity);
    ctx.fillStyle=col;
    ctx.beginPath();ctx.moveTo(x0+nx*a,y0+ny*a);ctx.lineTo(x1+nx*b,y1+ny*b);
    ctx.lineTo(x1-nx*b,y1-ny*b);ctx.lineTo(x0-nx*a,y0-ny*a);ctx.closePath();ctx.fill();
   }
  };
  if(!kind){brush(0,1,1);return}
  let count=Math.ceil(len/2.5),first=0,last=0;
  for(let j=0;j<=count;j++){
   let f=j/count,val=j===count?0:Math.round(occlusion(mix(x,u,f),mix(y,v,f),kind)*5)/5;
   if(last!==val){brush(first,f,last);first=f;last=val}
  }
 }
 function floating(t){
   for(const [x,y,depth,phase,size,drift] of motes){
    const dz=depth-z;
    if(dz<35)continue;
    const k=lens/dz,px=ox+(x-cx+6*sin(phase+t*.46))*k,py=oy+(y-cy+8*cos(phase+t*.37))*k;
    if(px< -42||px>W+42||py< -42||py>H+42)continue;
    const fade=ease((dz-35)/125)*(.4+.56*drift)*(.58+.36*sin(phase+1.4*t))*ease(q*12);
    const defocus=pow(max(0,k/base-2.1),1.2);
    const rad=min(70,size*k*1.35+defocus*1.22*base);
    shine(blur,px,py,rad,rad,fade/(1+defocus*.37));
    if(drift>.61)shine(star,px,py,rad*2.7,rad*2.7,fade*.33/(1+defocus*.16))
   }
 }
 function edgeLighting(t){
  ctx.save();ctx.globalCompositeOperation='lighter';
  const power=.91+.24*sin(Math.PI*q)+.07*sin(2*t);
  for(let i=0;i<rails.length;i++)luminous(rails[i][0],rails[i][1],i,rails[i][2],power);
  for(const pt of [a,b,c,A,B,C,D]){
    if(pt[2]-z<20)continue;
    const [x,y,k]=project(pt);
    if(x< -150||y< -150||x>W+150||y>H+150)continue;
    const r=58*min(3,k);
    shine(star,x,y,r,r,.41+.23*sin(q*8));
    shine(star,x,y,1.9*r,r*.12,.3)
  }
  // Diffuse spill on contact with the light plane. The camera crosses between A and B.
  const entrance=A[2]+(B[2]-A[2])*(cx-A[0])/(B[0]-A[0]);
  const dist=z-entrance;
  const bloom=exp(-((dist/66)**2))*(1-ease((q-.91)/.09));
  shine(sun,W*.86,H*.44,W*.97,H*.92,bloom*.21);
  shine(sun,W*.04,H*.57,W*.48,H*.82,bloom*.17);
  shine(star,W*.82,H*.39,W*.91,4*base,bloom*.12);
  floating(t);
  ctx.restore()
 }
 function gradient(hor,stops){
   const g=ctx.createLinearGradient(0,0,hor?W:0,hor?0:H);
   for(const [position,value] of stops)g.addColorStop(position,'rgba(4,17,12,'+sat(value)+')');
   ctx.fillStyle=g;ctx.fillRect(0,0,W,H)
 }
 function tint(v){
  const n=v.shade;
  ctx.save();ctx.globalAlpha=1;
  if(!portrait){
   gradient(true,[[0,.20+.61*n],[.25,.12+.56*n],[.42,.09+.49*n],[.67,.04+.16*n],[1,.055+.065*n]]);
   gradient(false,[[0,.39],[.23,.02],[.67,.02],[.82,.235],[1,.61]]);
  }else{
   const intro=1-ease(q*2.43);
   gradient(false,[[0,.63],[.14,.02],[.39,.01],[.54,.12+intro*.45+n*.46],[.67,.39+intro*.61+n*.45],[.86,.75+intro*.25+n*.16],[1,.95+.05*max(intro,n)]]);
  }
  if(sy>-.12*H)gradient(false,[[0,1],[max(0,min(.85,sy/H)),ease((sy/H+.12)/.12)],[min(.99,sy/H+.12),0]]);
  const bottom=(sy+scale*(749+243/(1-243*(z/T)/365)))/H;
  if(bottom<1.22)gradient(false,[[max(0,bottom-.245),0],[min(1,max(.01,bottom-.008)),ease((1.22-bottom)/.22)],[1,1]]);
  if(sx>-.17*W)gradient(true,[[0,1],[max(0,min(.83,sx/W)),ease((sx/W+.17)/.17)],[min(1,sx/W+.17),0]]);
  ctx.restore()
 }
 return (t,p,box)=>{
   const v=flightTiming(p);
   setCamera(box,v.path);prepareScene(t);environment();edgeLighting(t);tint(v)
 }
}


// The artboards share the same vector type, framing, photos and controls.
