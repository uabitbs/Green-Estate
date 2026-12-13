const dlg=document.querySelector('dialog'),info={
 menu:['Meniu',''], projects:['Mūsų projektai',''],
 about:['Apie mus','„Green Estate“ – nekilnojamojo turto vystymo įmonė. Lietuvoje patys statome ir parduodame namus. Apie būsimus namus galite pasikalbėti tiesiogiai su mumis.'],
 work:['Veikla','Vystome gyvenamuosius kvartalus, statome individualius namus ir kotedžus. Savo pastatytus namus parduodame tiesiogiai pirkėjams.'],
 contact:['Kontaktai','Maketas. Įmonės telefono numeris ir el. pašto adresas dar nepateikti.']
};
function show(key){
 if(key==='projects' && window.enterCube && window.enterCube()) return;
 const [title,copy]=info[key];dlg.querySelector('h2').textContent=title;
 const p=dlg.querySelector('p');p.textContent=copy;p.hidden=!copy;
 dlg.querySelector('#current').hidden=key!=='projects';
 const nav=dlg.querySelector('nav');nav.replaceChildren();
 const items=key==='projects'?['contact','menu']:['projects','about','work','contact'];
 for(const target of items)if(target!==key){
 const btn=document.createElement('button');btn.textContent=key==='projects'&&target==='contact'?'Susisiekti':info[target][0];btn.onclick=()=>show(target);nav.append(btn)}
 if(!dlg.open)dlg.showModal();dlg.querySelector('#close').focus()
}
document.querySelectorAll('[data-do]').forEach(el=>{el.addEventListener('click',()=>show(el.dataset.do))});
dlg.querySelector('#close').onclick=()=>dlg.close();
dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}})

// Small shoots rooted on the oak. Each leaf has a local axis, pitch and torsion.
// Lighting and the branch oscillators share a clock, but the luminous frame does not bend.
