(()=>{
 const id=name=>document.getElementById(name);
 const detail=id('detail'),root=id('units'),viewer=id('unitViewer');
 const rooms=id('unitRooms'),notice=id('unitNotice'),modes=id('unitModes');
 const data=JSON.parse(id('unitData').textContent);
 const area=new Intl.NumberFormat('lt-LT',{maximumFractionDigits:2});
 const modules=new Map([['2D',window.GEPlans],['3D',window.GEModel]]);
 const buttons=Array.from(modes.querySelectorAll('button'));
 const value=name=>root.querySelector('input[name="'+name+'"]:checked').value;
 let mode='2D',instance=null,level=1;

 function destroy(){
   try{instance?.destroy()}catch(error){console.warn(error)}
   instance=null;
   viewer.replaceChildren();
   id('unitViews').hidden=true
 }
 function selectRoom(roomId){
   for(const item of rooms.children){
     if(item.dataset.room===roomId)item.setAttribute('aria-current','true');
     else item.removeAttribute('aria-current')
   }
 }
 function showView(){
   if(instance){
     try{instance.setLevel(level);return}
     catch(error){console.warn(error);destroy()}
   }
   // A missing renderer or unavailable graphics context must leave the list usable.
   while(modules.size){
     if(!modules.has(mode))mode=modules.keys().next().value;
     for(const button of buttons){
       button.hidden=!modules.has(button.dataset.view);
       button.setAttribute('aria-pressed',String(button.dataset.view===mode))
     }
     id('unitViews').hidden=false;
     try{
       instance=modules.get(mode).mount(viewer,data,{level,onRoomSelect:selectRoom});
       if(typeof instance?.destroy!=='function'||typeof instance.setLevel!=='function'){
         throw new Error('Invalid '+mode+' viewer')
       }
       return
     }catch(error){
       console.warn(error);destroy();modules.delete(mode)
     }
   }
   notice.hidden=false;
   notice.textContent='Šio būsto plano peržiūra šiuo metu nepasiekiama.'
 }
 function update(){
   const code=value('house')+'-'+value('flat');
   level=Number(value('level'));
   root.dataset.level=String(level);
   id('unitCode').textContent=code;
   id('unitRoomsTitle').textContent=level+' aukštas · Patalpos';
   rooms.replaceChildren();
   const floor=code==='KR45-1'&&data?.unit===code&&Array.isArray(data.floors)
     &&data.floors.find(f=>f?.level===level);
   if(!Array.isArray(floor?.rooms)||!floor.rooms.length||
      !floor.rooms.every(r=>typeof r?.id==='string'&&typeof r.labelLt==='string')){
     destroy();
     notice.hidden=false;
     notice.textContent='Šio aukšto planas ir patalpų sąrašas dar nepaskelbti.';
     return
   }
   notice.hidden=true;
   for(const room of floor.rooms){
     const item=document.createElement('li');
     item.dataset.room=room.id;
     item.append(room.id+' · '+room.labelLt);
     if(Number.isFinite(room.areaM2)){
       const size=document.createElement('span');
       size.textContent=area.format(room.areaM2)+' m²';
       item.append(size)
     }
     rooms.append(item)
   }
   showView()
 }

 for(const [name,api] of modules){
   if(typeof api?.mount!=='function')modules.delete(name)
 }
 for(const button of buttons){
   button.onclick=()=>{
     if(mode===button.dataset.view)return;
     destroy();mode=button.dataset.view;
     selectRoom(null);showView();
     modes.querySelector('[aria-pressed="true"]:not([hidden])')?.focus({preventScroll:true})
   }
 }
 root.querySelector('.unit-picker').addEventListener('change',update);
 // Keep the gallery's document-level shortcuts out of radios and embedded views.
 root.addEventListener('keydown',event=>{
   if(event.key==='ArrowRight'||event.key==='ArrowLeft')event.stopPropagation()
 });
 id('unitContact').addEventListener('click',()=>{
   // The existing data-do handler opens Kontaktai and resets this paragraph.
   const copy=document.querySelector('dialog p');
   copy.textContent='Gurelių slėnis · '+id('unitCode').textContent+' · '+level+' aukštas';
   copy.hidden=false
 });
 id('unitJump').onclick=()=>{
   root.scrollIntoView({block:'start'});
   root.querySelector('input:checked').focus({preventScroll:true})
 };
 function syncProject(){
   root.hidden=detail.hidden||location.hash!=='#projektai/gureliu-slenis';
   id('unitJump').hidden=root.hidden;
   if(root.hidden)destroy();
   else update()
 }
 new MutationObserver(syncProject).observe(detail,{attributes:true,attributeFilter:['hidden']});
 syncProject()
})();
