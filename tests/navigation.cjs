// Run the two canvas sizes in separate processes to release native frame buffers.
if (!process.argv[2]) {
  const {execFileSync} = require('node:child_process');
  for (const size of ['desktop','mobile'])
    execFileSync(process.execPath, [__filename, size], {stdio:'inherit'});
  process.exit(0);
}
const [w,h] = process.argv[2]==='mobile' ? [390,844] : [720,450];
const dfn=require('./driver.cjs'),{createCanvas,loadImage}=require('@napi-rs/canvas'),assert=require('assert/strict');
(async()=>{
 const get=file=>loadImage(require('path').join(__dirname,'../assets',file));
 const [photo,unlit]=await Promise.all([get('oak.png'),get('oak-flight.png')]);photo.addEventListener=unlit.addEventListener=()=>{};
 for(const reduce of [false,true]){
   const light=createCanvas(1586,992),flight=createCanvas(w,h);
   light.style={};flight.style={};light.hidden=flight.hidden=true;
   const d=dfn(w,h,reduce,true,{light,flight,photo,unlit,factory:createCanvas});
   const {node,click,step,key,settle}=d;
   const pass=n=>{for(let i=0;i<n;i++)step(75)};
   const home=()=>{assert(node('inside').hidden);assert(!node('home').inert);assert(!node('motion').hidden);assert(flight.hidden)};
   const show=()=>{assert(!node('inside').inert);assert(node('home').inert);assert(!node('inside').hidden);assert(flight.hidden);assert(node('motion').hidden);assert.equal(d.queue,0)};
   home();assert(!node('design').svg);
   node('.projects').fire('click');
   if(!reduce){
     pass(12);assert(!flight.hidden);assert(node('inside').hidden);
     pass(23);assert(!node('inside').hidden);assert(node('inside').inert)
   }
   pass(42);show();assert(node('design').svg);
   node('stage').fire('pointermove',{pointerType:'mouse',target:node('view0')});settle();
   click('view0');assert.equal(d.location.hash,'#projektai/gureliu-slenis');
   assert(!node('detail').hidden);assert(node('inside').inert);
   node('zoomShot').onclick();assert(node('picture').open);
   key('Escape');assert(!node('detail').hidden);node('picture').close();
   key('Escape');settle();show();assert.equal(d.location.hash,'#projektai');
   d.location.hash='#projektai/sklypas-namams';d.win.fire('hashchange');pass(38);home();
   assert(node('detail').hidden);
   d.location.hash='#projektai/gureliu-slenis';d.win.fire('hashchange');assert(!node('detail').hidden);
   node('toProjects').fire('click');settle();show();
   click('home');pass(38);home();node('.projects').fire('click');
   if(!reduce){pass(16);assert(!flight.hidden);key('Escape');pass(20);home();node('.projects').fire('click')}
   pass(42);show();
   key('Escape');pass(37);home();node('.menu').fire('click');assert(node('dialog').open);node('nav').children[0].onclick();pass(41);show();
   console.log(w,h,'Passed initial open, selection, photo, back, return, Escape, menu, reduced motion',reduce)
 }
})().catch(err=>{console.error(err);process.exit(1)})
