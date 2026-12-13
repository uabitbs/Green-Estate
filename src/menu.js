const dlg=document.querySelector('dialog'),info={
 menu:['Meniu',''], projects:['Mūsų projektai',''],
 about:['Apie mus','„Green Estate“ – nekilnojamojo turto vystymo įmonė. Lietuvoje patys statome ir parduodame namus. Apie būsimus namus galite pasikalbėti tiesiogiai su mumis.'],
 work:['Veikla','Vystome gyvenamuosius kvartalus, statome individualius namus ir kotedžus. Savo pastatytus namus parduodame tiesiogiai pirkėjams.'],
 contact:['Kontaktai',contacts.email||contacts.phone?'':'Kontaktiniai duomenys dar nepaskelbti.']
};
const channels=dlg.querySelector('#contacts');
for(const [prefix,value] of [['mailto:',contacts.email],['tel:',contacts.phone]]){
 if(!value)continue;
 const link=document.createElement('a');
 link.href=prefix+value.trim();link.textContent=value;
 channels.append(link)
}
function show(key){
 if(key==='projects'){window.enterCube();return}
 const [title,copy]=info[key];dlg.querySelector('h2').textContent=title;
 const p=dlg.querySelector('p');p.textContent=copy;p.hidden=!copy;
 channels.hidden=key!=='contact';
 const nav=dlg.querySelector('nav');nav.replaceChildren();
 for(const target of ['projects','about','work','contact'])if(target!==key){
   const btn=document.createElement('button');btn.textContent=info[target][0];btn.onclick=()=>show(target);nav.append(btn)
 }
 if(!dlg.open)dlg.showModal();dlg.querySelector('#close').focus()
}
document.querySelectorAll('[data-do]').forEach(el=>{el.addEventListener('click',()=>show(el.dataset.do))});
dlg.querySelector('#close').onclick=()=>dlg.close();
dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}})
