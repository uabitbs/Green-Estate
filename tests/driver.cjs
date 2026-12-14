const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const src=html.split('<script>')[1].split('</script>')[0];
const lib=new Function(src.slice(src.indexOf('function projectScenes('),src.indexOf('const review=setupReview('))+'return {projectScenes,setupReview}')();
const projects=require('../src/projects.json');
const {execFileSync}=require('node:child_process');
function fixture(statuses){
 const entries=projects.map((p,i)=>({...p,status:statuses[i]||'draft'}));
 // Exercise the real media filter. Use short URLs only for repeated SVG comparisons.
 const data=execFileSync('python3',['-c',
   'import build,json,sys; print(build.script_data(build.catalog(json.load(sys.stdin))))'
 ],{cwd:path.join(__dirname,'..'),input:JSON.stringify(entries),maxBuffer:5e6});
 const catalog=JSON.parse(data);
 for(const p of [...catalog.active,...catalog.completed]){
   for(const ph of p.photos)ph.src='./'+ph.file;
 }
 return catalog;
}
const type=fixture(['active']);
function driver(w=1536,h=960,reduced=false,full=false,provided={},catalog=type){
 const registry={},descs={},animations=new Map();let now=1000,uid=0,triggers=[],focus;
 function node(key){
   if(registry[key])return registry[key];
   const element={
     key,id:key,hidden:false,disabled:false,inert:false,changed:{},dataset:{},children:[],style:{},listeners:{},
     classList:{toggle(k,v){this[k]=v},contains(k){return !!this[k]}},
     setAttribute(k,v){this.changed[k]=String(v)},getAttribute(k){return this.changed[k]||key+" prop"},hasAttribute(k){return k==='data-choice'&&'choice' in this.dataset},
     getBoundingClientRect(){return {width:w,height:h,left:0,top:0,right:w,bottom:h}},
     showModal(){this.open=true;triggers.forEach(f=>f())},close(){this.open=false;this.fire('close');triggers.forEach(f=>f())},
     addEventListener(k,v){(this.listeners[k]??=[]).push(v)},fire(k,more={}){const e={target:this,preventDefault(){this.defaultPrevented=true},...more};for(const fn of this.listeners[k]||[])fn(e);if(this['on'+k])this['on'+k](e)},
     appendChild(e){this.last=e},append(e){this.children.push(e)},replaceChildren(){this.children=[]},focus(){focus=key},matches(){return false},
     closest(){return this},querySelector(s){return node(s)},querySelectorAll(){return []},
     set innerHTML(markup){this.svg=markup;
       for(const name of Object.keys(registry))if(/^(switch|current|past|page|ordinal|caption|plate|border|rowGo|rowName|album|thumb|selectedMark|labelNow|labelPast|fullCover|enlarge)/.test(name)||/^(maskPath|photoImg|veil|wash|lineFrame|tag|name|pin|arrowBase|arrowLight|light|spark|rim|zone)\d+$/.test(name))delete registry[name];
       for(const [,s] of markup.matchAll(/<(?:g|a) (data-command="[^>]+)>/g)){
          const com=s.match(/data-command="([^"]+)"/)[1],n=node(com);n.dataset.command=com;
          const a=s.match(/data-album="(\d+)"/);if(a)n.dataset.album=a[1];
          const id=s.match(/ id="([^"]+)"/);if(id){n.id=id[1];registry[n.id]=n}
          const i=s.match(/data-choice="(\d+)"/);if(i)n.dataset.choice=i[1];
       }
       for(const [,id] of markup.matchAll(/\sid="([^"]+)"/g)){const el=node(id);if(/^bi\d/.test(id))el.parentNode=node('Bphotos')}
     }
   };
   registry[key]=element;return element
 }

 node('design').querySelectorAll=()=>Object.values(registry).filter(n=>n.dataset?.choice!==undefined);
 node('design').querySelector=s=>node('view'+s.match(/[0-9]/)[0]);
 node('inside').querySelector=()=>node('homeCmd');
 const doc=node('document');
 doc.getElementById=k=>{if(/^(maskPath|photoImg|veil|wash|lineFrame|tag|name|pin|arrowBase|arrowLight|light|spark|rim|zone)\d+$/.test(k))assert(registry[k],'Unknown '+k);return node(k)};
 const buttons=Array.from(html.matchAll(/data-do="([a-z]+)"/g),([,s])=>Object.assign(node('.'+s),{dataset:{do:s}}));
 doc.querySelectorAll=()=>buttons;
 const win=Object.assign(node('window'),{devicePixelRatio:1,matchMedia:q=>Object.assign(node('prefs'+q),{matches:q.includes('reduced-motion')?reduced:true})});
 const raf=fn=>{animations.set(++uid,fn);return uid},caf=k=>{animations.delete(k)};
 const step=millis=>{now+=millis;const items=[...animations];animations.clear();for(const [id,f] of items)f(now)};
 const settle=()=>{for(let k=0;k<12;k++)step(75)};
 const key=key=>doc.fire('keydown',{key});
 const click=key=>node('stage').fire('click',{target:node(key)});
 const observer=class{constructor(f){triggers.push(f)}observe(){}};
 const time={now:()=>now};
 const location={hash:provided.hash||'',pathname:'/index.html',search:''};
 win.history={pushState(state,title,url){location.hash=url.startsWith('#')?url:''}};
 doc.createElement=t=>t==='canvas'?provided.factory(156,156):node('created'+(++uid));
 node('detail').hidden=true;
 let review;

 if(full){
   Object.assign(registry,provided);

   node('inside').inert=true;node('inside').hidden=true;node('motion').hidden=true;
   node('windowFrame').getBoundingClientRect=()=>node('inside').hidden?{width:0,height:0}:{width:w,height:h};
   new Function('document','window','requestAnimationFrame','cancelAnimationFrame','performance','location','MutationObserver',src)(doc,win,raf,caf,time,location,observer)
 }else{
   const f=new Function('document','window','requestAnimationFrame','cancelAnimationFrame','performance','dlg','scene','return ('+lib.setupReview.toString()+')(scene)');
   review=f(doc,win,raf,caf,time,node('dialog'),lib.projectScenes(catalog));
   win.openProject=slug=>review.open(catalog.active.findIndex(p=>p.slug===slug),true);
   win.enterCube=review.close;
 }
 function snapshot(){
    let body=node('design').svg.replace(/<[^<>]+?\sid="([^"]+)"[^>]*>/g,(tag,id)=>{
      if(!(id in registry))return tag;
      for(const [k,v] of Object.entries(node(id).changed)){
        const attr=' '+k+'="'+v+'"';const re=new RegExp(' '+k+'="[^"]*"');if(tag.match(re))tag=tag.replace(re,attr)
      }return tag
    });
    assert(!/NaN|undefined|Infinity/.test(body));return body;
 }
 return {node,click,key,step,settle,win,snapshot,location,get focus(){return focus},get queue(){return animations.size},resize(x,y){w=x;h=y;win.fire('resize')}}
}
module.exports=driver;
module.exports.scene=lib.projectScenes(type);
module.exports.make=lib.projectScenes;
if(require.main===module){
 for(const p of projects.filter(p=>p.status==='draft')){
   for(const text of [p.slug,p.title,p.category.toUpperCase(),p.description]){
     assert(!html.includes(text),text);
   }
   for(const photo of p.photos){
     assert(!html.includes(fs.readFileSync(path.join(__dirname,'../assets',photo.file),'base64')));
   }
 }
 assert(html.includes('<g id="design"></g>'));
 const archive=driver(1536,960,true,false,{},fixture(['active','completed']));
 archive.click('past');archive.click('enlarge');
 assert.equal(archive.node('picTitle').textContent,projects[1].title);
 assert(archive.node('nextPic').hidden);
 archive.node('hidePic').onclick();archive.key('Escape');
 for(const statuses of [['active'],['active','draft','active'],['active','active','active']]){
 const catalog=fixture(statuses);
 const count=catalog.active.length;
 const scene=lib.projectScenes(catalog);
 for(const [w,h] of [[1536,960],[390,844],[375,615],[1920,1080],[390,795],[768,1024],[860,445],[320,568],[2560,1080]])for(const reduced of [true,false]){
   const d=driver(w,h,reduced,false,{},catalog),{key,node,click,settle,step,snapshot}=d;
   const move=i=>node('stage').fire('pointermove',{pointerType:'mouse',target:node('view'+i)});
   const tap=i=>node('stage').fire('click',{pointerType:'touch',target:node(i===-1?'stage':'view'+i)});
   const leave=()=>node('stage').fire('pointerleave',{pointerType:'mouse'});
   const original=snapshot(),m=w/h<.87;
   assert.equal((original.match(/data-choice=/g)||[]).length,count);
   assert(!original.includes('id="pagePast"'));
   assert(!original.includes('data-command="past"'));
   for(const project of catalog.active)assert(original.includes('#projektai/'+project.slug));
   const size=()=>node('stage').changed.viewBox.split(' ').map(Number).slice(2);
   const check=i=>{
     const actual=snapshot(),expected=scene.paint(...size(),m,scene.target(i));
     if(actual!==expected){
       let j=0;while(j<expected.length&&actual[j]===expected[j])j++;
       throw Error([i,j,actual.slice(j-35,j+100),expected.slice(j-35,j+100)].join('\n'))
     }
     if(i!==-1)assert.equal(node('announcement').textContent.split('.')[0],scene.names[i])
   }
   check(-1);
   for(const i of scene.active.keys()){
     move(i);
     step(240);
     if(!reduced){assert(d.queue===1);assert(snapshot()!==original)}
     settle();check(i);
     if(count>1)assert.equal(node('view'+i).changed['aria-expanded'],'true');
   }
   leave();settle();check(-1);
   const last=count-1;
   if(count>1){
     move(0);step(200);const a=snapshot();move(1);if(!reduced)assert(snapshot()===a);
     step(90);move(last);step(180);leave();step(95);move(1);settle();check(1);
     leave();settle()
   }
   click('view0');assert(!node('detail').hidden);
   node('zoomShot').onclick();assert(node('picture').open);
   node('nextPic').onclick();assert.equal(node('bigPic').src,scene.active[0].photos[1].src);
   node('hidePic').onclick();key('Escape');settle();check(-1);
   for(const i of scene.active.keys()){
     if(count>1){
       tap(i);node('stage').fire('pointerleave',{pointerType:'touch'});settle();check(i);assert(node('detail').hidden)
     }
     tap(i);assert(!node('detail').hidden);assert.equal(node('detailTitle').textContent,scene.names[i]);
     key('Escape');settle();check(i);
   }
   tap(-1);settle();check(-1);
   key('ArrowRight');settle();check(count===1?-1:0);key('ArrowLeft');settle();check(count===1?-1:last);
   key('Escape');settle();check(-1);
   node('stage').fire('touchstart',{touches:[{clientX:240,clientY:100}]});node('stage').fire('touchend',{changedTouches:[{clientX:58,clientY:129}]});settle();check(count===1?-1:0);
   d.resize(370,660);move(last);step(100);d.resize(1536,960);step(190);d.resize(w,h);settle();check(last);leave();settle();check(-1);
   assert.equal(d.queue,0);
 }
 console.log('Passed 9 sizes, both motion settings, active projects:',count);
 }
}
