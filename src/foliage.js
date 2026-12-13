function oakBreeze(ctx,makeCanvas,forest,free=false) {
 const {cos,sin,abs,sqrt,min,max,pow,hypot}=Math, tau=2*Math.PI;
 let seed=866;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const rnd=()=>random()*2-1;
 const sat=x=>max(0,min(1,x)),ease=x=>sat(x)**2*(3-2*sat(x));
 const X=774,Y=110,W=786,H=582;
 const canopy=makeCanvas(W,H), pen=canopy.getContext('2d');
 const pixels=pen.createImageData(W,H), rgba=pixels.data;
 const tips=[
 [859,526,809,521],[874,516,836,491],[868,501,856,469],[874,502,882,467],[880,534,844,559],[898,536,872,559],[927,514,901,555],
 [912,426,875,410],[931,424,902,405],[930,471,885,451],[946,446,911,455],[955,411,914,383],[947,377,913,353],[971,381,942,335],[980,360,965,332],
 [1010,315,973,300],[1020,312,990,280],[1045,308,1018,284],[1084,250,1066,208],[1101,252,1101,207],[1143,251,1138,213],[1171,254,1180,209],
 [1249,222,1212,194],[1257,220,1241,180],[1262,212,1276,163],[1280,212,1305,170],[1329,233,1346,191],[1350,227,1368,202],[1341,242,1385,229],
 [1345,268,1381,258],[1366,297,1406,280],[1371,314,1410,293],[1402,348,1434,328],[1406,365,1446,354],[1418,389,1448,365],
 [1434,405,1469,371],[1446,399,1482,386],[1465,404,1491,417],[1443,441,1485,443],[1442,445,1478,457],[1436,449,1472,488],[1411,444,1430,474],
 [1418,537,1450,510],[1431,548,1472,530],[1450,549,1481,568],[1434,565,1469,590],[1416,593,1456,624],[1411,581,1421,616],[1387,561,1401,607],
 [1364,545,1372,586],[1322,552,1344,596],[1339,626,1375,646],[1321,610,1342,647],[1276,604,1290,636],[1240,608,1235,641],
 [1061,585,1030,622],[1062,584,1057,612],[1092,587,1117,617],[1022,581,990,603],[983,591,948,628],[947,585,919,633],
 [927,602,888,643],[921,597,870,617],[912,590,892,570],[911,583,871,579]
 ];
 // Smaller shoots in front of the shaded interior
 const centres=[[872,511],[898,505],[940,492],[922,472],[962,468],[1011,466],[954,445],[998,428],[1041,430],[957,368],[980,376],[1012,356],[1045,352],[1021,328],[1046,307],[1086,292],[1094,320],[1125,311],[1140,276],[1173,252],[1197,275],[1220,244],[1265,253],[1289,235],[1296,267],[1362,277],[1371,318],[1339,350],[1412,356],[1384,359],[1356,389],[1412,415],[1450,410],[1439,438],[1376,501],[1405,532],[1362,550],[1447,545],[1439,575],[1334,510],[1294,489],[1280,527],[1256,502],[1243,424],[1275,392],[1221,405],[1199,386],[1150,415],[1101,382],[1100,411],[1129,378],[1075,438],[1041,473],[1093,532],[1119,545],[1043,552],[1004,543],[992,569],[962,574],[938,590],[918,603],[905,527],[914,422],[1037,389],[975,509],[1245,288],[1366,293],[1210,225],[1404,545],[1186,420]];
 const branches=[];
 function addBranch(x,y,tx,ty,outer){
  const ang=Math.atan2(ty-y,tx-x),length=hypot(tx-x,ty-y),z=rnd()*45+(outer?0:68);
  const phase=rnd()*1.25, base=rnd(),c=cos(ang),s=sin(ang);
  const shoots=[];
  for(let i=0;i<6;i++) {
   let frac=i===5?.82:.31+i*.107;
   let a=ang+(i%2===0?1:-1)*(.68+random()*.85);
   const l=i===5?length*.18:6+random()*11;
   if(i===5)a=ang;
   const leaves=[];
   for(let j=0;j<9;j++){
    const theta=a+(j%2?1:-1)*(1.65-j*.14)+rnd()*.45, elevation=rnd()*.8;
    leaves.push({f:.22+j*.094, theta, elevation, pitch:rnd()*1.7, r:1.88+random()*2.02, ph:random()*tau,lum:random(),bias:rnd()})
   }
   shoots.push({frac,a,l,ph:rnd(),leaves});
  }
  branches.push({x,y,z,tx,ty,ang,length,phase,base,c,s,outer,shoots})
 }
 for(const p of tips)addBranch(...p,true);
 for(const [x,y] of centres){
  const phi=random()*tau;
  addBranch(x,y,x+cos(phi)*31,y+sin(phi)*29,false)
 }
 branches.sort((u,v)=>u.z-v.z);
 // Local palette in shadow, in transmitted sunlight, and at the golden rim.
 const colors=[[15,20,11],[24,27,11],[36,36,13],[50,45,13],[70,55,14],[97,67,13],[132,80,10],[173,101,12],[218,140,21],[249,184,47],[255,226,123]];
 const table=Array.from({length:256},(_,i)=>{
  let v=i*9.999/255,a=v|0,f=v-a;
  return colors[a].map((c,k)=>(c+f*(colors[a+1][k]-c))|0)
 });
 // Project each leaf blade, narrowing it when it turns edge-on and lighting its tilted face.
 function blade(x,y,c,s,r,w,light,tilt){
  const bx=abs(c*r)+abs(s*w)+1,by=abs(s*r)+abs(c*w)+1;
  let m=1/r,n=1/w;
  for(let py=(y-by)|0;py<=y+by;py++){
   let oy=py-y;
   for(let px=(x-bx)|0;px<=x+bx;px++){
    let ox=px-x,u=(ox*c+oy*s)*m;if(u>1.06||u< -1.06)continue;
    let v=(-ox*s+oy*c)*n;
    let q=u*u+v*v;
    if(q>1.42)continue;
    let lip=1-(abs(abs(u)-.48)<.1?.17:0);
    let alpha=sat((lip-q)*w*.73+.47);
    if(alpha<.01)continue;
    const li=min(255,max(0,light+(v>0?tilt:-tilt)+14*u+(q>.59?9:0)))|0;
    let j=(py*W+px)*4,prev=(1-alpha)*rgba[j+3]/255,out=prev+alpha;
    let t=alpha/out,cl=table[li];
    rgba[j]+=t*(cl[0]-rgba[j]);rgba[j+1]+=t*(cl[1]-rgba[j+1]);rgba[j+2]+=t*(cl[2]-rgba[j+2]);rgba[j+3]=255*out;
   }
  }
 }
 // Wind moves west through the crown. Torsion of petioles is faster than bending of twigs.
 function gust(t,x,y,z){
  const p=t+.0065*(x-1400)+.0023*(y-330)+z*.003;
  return .72*sin(p*1.52)+.34*sin(p*2.53+1.6)+.19*cos(p*3.86+1.18)
 }
 // Each opening emits a fan of attenuated rays. The animated foliage at the opening
 // contributes to the intensity of the light reaching the ground below.
 const holes=[
  [1387,397,427,17,.51],[1345,454,434,34,.76],[1251,457,374,24,.87],
  [1234,350,489,16,.91],[1104,356,417,13,.44],[1066,509,288,18,.59],
  [1210,572,254,11,.48],[1397,480,338,10,.37],[1279,305,397,10,.51]
 ];
 function cone(){
  const o=makeCanvas(384,96),g=o.getContext('2d'),im=g.createImageData(384,96);
  for(let i=0;i<384;i++)for(let j=0;j<96;j++){
   const k=(j*384+i)*4,u=i/384,v=(j-48)/48/(.15+.93*u);
   const s=ease(u*28)*pow(1-u,1.56);
   const a=s*(.54*Math.exp(-v*v*4.1)+.27*Math.exp(-v*v*22)+.12*Math.exp(-72*(v-.41)**2)+.10*Math.exp(-55*(v+.45)**2));
   im.data[k]=255;im.data[k+1]=188;im.data[k+2]=85;im.data[k+3]=sat(a)*255;
  }
  g.putImageData(im,0,0);return o
 }
 const shaft=cone();
 function beam(x,y,l,r,angle,k){
   if(k<=.002)return;
   ctx.save();ctx.globalAlpha=sat(k);ctx.translate(x,y);ctx.rotate(Math.PI-angle);ctx.drawImage(shaft,0,-r,l,r*2);ctx.restore()
 }
 // Keep the illuminated front edges of the cube in front of all new growth.
 function front(x,y){
  return min(abs(x-826.7+.002*(y-287)),abs(x-1314-.003*(y-204)),abs(x-1501-.007*(y-306)),
    abs(y-(x<1314?287.6-(x-827)*.171:204.3+(x-1314)*.544)))
 }
 const mask=new Uint8Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)mask[y*W+x]=255*ease((front(x+X,y+Y)-2.5)/6);
 const shade=makeCanvas(W,H),stem=shade.getContext('2d');
 function drawCanopy(t){
  rgba.fill(0);stem.clearRect(0,0,W,H);stem.beginPath();
  for(const b of branches){
   const {x,y,z,tx,ty,length,phase,ang,outer}=b;
   let breeze=gust(t,x,y,z);
   const power=.6+.4*sin(1.11*t+x*.005-y*.002);
   // Preserve the timing of the wind. Long outside shoots flex more than the centre.
   const flex=outer?1.34:1.24;
   let swing=flex*(.109*breeze+.036*sin(3.21*t+phase+ty*.025))*(outer?1:.8);
   const a=ang+swing, bent=(.7+.3*power)*breeze;
   const dx=length*cos(a)-flex*3.7*bent*(outer?1:.69),dy=length*sin(a)+flex*1.2*sin(2*t+phase)*breeze;
   const zoom=1550/(1550-z);
   const rim=ease((ty-563)/60)*ease((tx-849)/165)*(1-ease((tx-1350)/116));
   const sun=sat(.09+(x-830)*.00057+(ty>573?.15:0)+b.base*.1+rim*.27);
   const lightAtTip=.52+.48*sin(.019*tx+.023*ty+1.49*t+phase*.6);
   const ox=x-X,oy=y-Y;
   stem.moveTo(ox,oy);stem.lineTo(ox+dx*.84,oy+dy*.84);
   for(const tw of b.shoots){
    const phi=tw.a+swing*1.26+.185*sin(t*4.48+tw.ph+phase+ty*.025)+bent*.21;
    const u=tw.l*cos(phi),v=tw.l*sin(phi);
    const sx=ox+dx*tw.frac,sy=oy+dy*tw.frac;
    stem.moveTo(sx,sy);stem.lineTo(sx+u,sy+v);
    for(const l of tw.leaves){
     const swirl=sin(t*6.2+phase+tw.ph+l.ph)*.41+.34*sin(t*4.45+ty*.035+tw.ph);
     let theta=l.theta+phi-tw.a+.35*swirl;
     let pitch=l.pitch+.61*breeze+1.04*swirl;
     const c=cos(theta),s=sin(theta),up=sin(pitch),tilt=cos(pitch);
     let r=l.r*zoom*max(.5,cos(l.elevation+.26*swirl)),w=.54*r*(.23+.82*abs(tilt));
     const cx=sx+u*l.f+r*.91*c,cy=sy+v*l.f+r*.91*s;
     const spec=max(0,tilt*.62+s*up*.58+c*up*.54);
     const transmitted=spec*spec*(sun*1.28+.07)*(.47+.53*lightAtTip)*(.28+1.2*l.lum);
     let lit=16+sun*70+rim*61+l.bias*16+12*b.base+189*transmitted+10*swirl;
     blade(cx,cy,c,s,r,w,lit,up*16);
    }
   }
  }
  stem.lineWidth=.84;stem.strokeStyle='rgba(55,37,11,.67)';stem.stroke();
  if(!free){stem.save();stem.globalCompositeOperation="destination-out";stem.lineWidth=7;stem.strokeStyle="#000";stem.beginPath();
  stem.moveTo(826-X,739-Y);stem.lineTo(827-X,287.6-Y);stem.lineTo(1314-X,204-Y);stem.lineTo(1501-X,306-Y);stem.lineTo(1504-X,727-Y);
  stem.moveTo(1314-X,204-Y);stem.lineTo(1315.5-X,765.5-Y);stem.stroke();stem.restore();
  for(let i=0;i<mask.length;i++)if(mask[i]<255)rgba[i*4+3]=rgba[i*4+3]*mask[i]/255;
  }
  pen.putImageData(pixels,0,0);
  ctx.drawImage(shade,X,Y);ctx.drawImage(canopy,X,Y)
 }
 // Estimate transmission across an aperture with a soft boundary. Subpixel motion
 // should never add or remove a full row of leaf shadows at once.
 function transmission(px,py) {
   const cx=px-X,cy=py-Y;
   let total=0,occ=0;
   for(let y=Math.floor(cy)-12;y<=cy+12;y++){
     const v=(y-cy)/12, row=y*W;
     for(let x=Math.floor(cx)-12;x<=cx+12;x++){
       const u=(x-cx)/12, k=1-v*v-u*u;
       if(k<=0)continue;
       const weight=k*k;
       total+=weight;occ+=weight*rgba[(row+x)*4+3]
     }
   }
   return 1-.93*occ/(255*total)
 }
 const state=holes.map(()=>({light:0,filtered:0}));
 let previousTime=-1;
 function scatter(t,glow,mist){
   ctx.save();ctx.globalCompositeOperation='lighter';
   const dt=t-previousTime,reset=previousTime<0||dt<0||dt>1;
   previousTime=t;
   const mix=reset?1:-Math.expm1(-dt/.29);
   const strength=.56+.23*sin(.58*t-1.6)+.13*cos(.79*t+.45);
   const drift=.82*sin(.68*t+.43)+.18*cos(.98*t);
   for(let j=0;j<6;j++){
    const angle=.443+j*.074+.014*drift+.004*sin(.78*t+j);
    beam(1544,180,617,50+32*cos(j*2.9),angle,(.16+.21*strength)*(.66+.27*sin(.66*t+j*1.68)));
   }
   for(let i=0;i<holes.length;i++){
    const [x,y,l,r,k]=holes[i];
    const phase=.0065*(x-1400)+.0023*(y-330);
    const sway=.79*sin(.69*t+1.52*phase)+.21*sin(.97*t+2.53*phase+1.6);
    const gate=ease(.52+.39*sway+.12*cos(t*.85+i*3.62));
    const px=x-2.6*sway,py=y+1.15*sin(.71*t+i*3);
    const a=Math.atan2(y-179,1542-x)*.52+.32+.034*sway;
    const sample=k*transmission(px,py)*(.098+.68*gate)*(.69+.31*strength);
    const s=state[i];
    s.light+=mix*(sample-s.light);
    s.filtered+=mix*(s.light-s.filtered);
    const q=s.filtered;
    beam(px,py,l,r*2.35,a,q);
    beam(px+2,py-2,l*.9,r*.81,a+.055+.01*drift,q*.48);
    glow(mist,px,py,55,52,q*.77);
    glow(mist,px,py,12,10,q*.94);
    const ground=ease((py+l*sin(a)-641)/84);
    if(ground>0){
      const gx=px-(705-py)/Math.tan(a);
      glow(mist,gx,713,95,13,.24*q*ground,-.09);
    }
   }
   ctx.restore()
 }
 return {drawCanopy,scatter};
}

/* One animation clock for the geometry, reflected light and the airborne pollen.
   Positions are on the camera's 1586 × 992 reference plane. */
