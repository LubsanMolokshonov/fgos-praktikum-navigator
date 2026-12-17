'use strict';
const one=(s,el=document)=>el.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
const root=document.body.dataset.root;
const settings=new URLSearchParams(location.hash.slice(1));
const field=one('#search');
const normalize=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]+/g,' ').trim();
if(field){
 const filters=['group','age','path','goal'].map(k=>one('#'+k));
 const cards=all('.card');
 const aliases={131:'гпд продленка',119:'физика физик',126:'химия химик',129:'биология биолог',127:'информатика',103:'словесник русский язык литература',70:'история обществознание',72:'технология',73:'немецкий английский иностранный язык',76:'математика математик',77:'география',78:'музыка',69:'начальная школа начальные классы',82:'музрук музыка',84:'физическая культура физкультура',130:'физическая культура физкультура физрук спорт',160:'изо рисование',65:'управление менеджмент директор',118:'безопасность защита родины обж',74:'сопровождение',123:'библиотека',120:'логопед',64:'доу доо детский сад',86:'доу методист'};
 const index=cards.map(c=>normalize([one('h3',c).textContent,one('.tag',c).textContent,aliases[c.dataset.id]||'',one('[data-mode="work"]',c).textContent].join(' ')));
 const sync=()=>{
   field.value=(settings.get('q')||'').slice(0,120);
   for(const f of filters) f.value=[...f.options].some(o=>o.value===settings.get(f.id))?settings.get(f.id):'';
 };
 function filter(update=true){
   const [group,age,path,goal]=filters.map(f=>f.value);
   const words=normalize(field.value).split(' ').filter(Boolean);
   let count=0;
   cards.forEach((card,i)=>{
      const d=card.dataset;
      card.hidden=!!((group&&group!==d.group)||(age&&!d.ages.split(' ').includes(age))||
        (path&&!d.paths.split(' ').includes(path))||!words.every(w=>index[i].includes(w)));
      if(card.hidden) return;
      count++;
      for(const row of card.querySelectorAll('[data-mode]')) row.hidden=row.dataset.mode!==(goal||'work');
      const detail=one('[data-detail]',card);
      detail.href=detail.href.split('#')[0]+(goal?'#'+goal:'');
   });
   one('#total').textContent=count;
   one('#empty').hidden=count>0;
   const active=filters.filter(f=>f.value).length;
   one('.mobilefilters').classList.toggle('active',active>0);
   if(update){
     const hash=new URLSearchParams();
     if(field.value.trim()) hash.set('q',field.value.trim());
     for(const f of filters) if(f.value) hash.set(f.id,f.value);
     history.replaceState(null,'',location.pathname+(hash.size?'#'+hash:''));
   }
 }
 sync(); filter(false);
 field.addEventListener('input',()=>filter());
 for(const f of filters)f.addEventListener('change',()=>filter());
 for(const b of all('[data-reset]'))b.onclick=()=>{
    field.value='';filters.forEach(f=>f.value='');filter();
 };
 const toggle=one('.mobilefilters');
 toggle.onclick=()=>{
   const open=one('#filters').classList.toggle('expanded');
   toggle.setAttribute('aria-expanded',String(open));
 };
 document.addEventListener('keydown',e=>{
   if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&document.activeElement!==field&&!one('dialog').open){
      e.preventDefault();field.focus();
   }
 });
}
const key='fgos-navigator-v1';
let chosen=[];
try{
 const saved=JSON.parse(sessionStorage.getItem(key)||'[]');
 if(Array.isArray(saved))chosen=[...new Set(saved.filter(Number.isInteger))].slice(0,3);
}catch{}
const dialog=one('#comparison'), matrix=one('#matrix');
function refresh(){
 try{sessionStorage.setItem(key,JSON.stringify(chosen))}catch{}
 for(const b of all('[data-count]'))b.textContent=chosen.length;
 for(const b of all('[data-add]')){
   const yes=chosen.includes(+b.dataset.add);
   b.setAttribute('aria-pressed',String(yes));
   one('span',b).textContent=yes?'Выбрано':'Сравнить';
 }
 one('#tray').hidden=!chosen.length;
 document.body.classList.toggle('selected',!!chosen.length);
 one('#notice').textContent=chosen.length===3?'Выбраны три профиля':'Выбрано '+chosen.length+' из 3';
}
for(const b of all('[data-add]'))b.onclick=()=>{
 const id=+b.dataset.add;
 if(chosen.includes(id))chosen=chosen.filter(x=>x!==id);
 else if(chosen.length<3)chosen.push(id);
 else {one('#notice').textContent='Уберите один профиль';return}
 refresh();
};
one('[data-clear]').onclick=()=>{chosen=[];refresh()};
function elem(tag,text=''){
 const e=document.createElement(tag);e.textContent=text;return e;
}
let dataset;
async function show(){
 if(!dialog.open)dialog.showModal();
 matrix.textContent='Загружаем справочник…';
 try{
   if(!dataset){
     const response=await fetch(root+'navigator.json');
     if(!response.ok)throw Error('Не удалось получить данные');
     dataset=await response.json();
   }
   const {profiles,courses}=dataset;
   const items=chosen.map(id=>profiles.find(p=>p.id===id)).filter(Boolean);
   if(items.length!==chosen.length){chosen=items.map(p=>p.id);refresh()}
   matrix.replaceChildren();
   if(items.length<3){
     const select=elem('select');select.setAttribute('aria-label','Добавить профиль');
     select.append(new Option(items.length?'Добавить ещё один профиль':'Выберите профиль для сравнения',''));
     for(const p of [...profiles].sort((a,b)=>a.name.localeCompare(b.name,'ru'))){
       if(!chosen.includes(p.id))select.append(new Option(p.name,p.id));
     }
     select.onchange=()=>{if(select.value){chosen.push(+select.value);refresh();show()}};
     matrix.append(select);
   }
   if(!items.length){matrix.append(elem('p','Выберите до трёх профилей из списка или отметьте их в каталоге.'));return}
   const group=elem('div');group.className='matrix';
   group.style.setProperty('--n',items.length);
   for(const p of items){
     const col=elem('article'),title=elem('h3'),link=elem('a',p.name),remove=elem('button','Убрать');
     link.href=root+'professions/'+p.slug+'/';title.append(link);
     remove.setAttribute('aria-label','Убрать — '+p.name);
     remove.onclick=()=>{chosen=chosen.filter(id=>id!==p.id);refresh();show()};
     col.append(title,remove);group.append(col);
   }
   for(const [label,read] of [
      ['Работа',p=>p.work],['Образование',p=>p.education],['Переход',p=>p.transition],
      ['Пример переподготовки',p=>courses[p.id].title+' · '+courses[p.id].hours+' ч'],
      ['Примеры повышения квалификации',p=>p.kpk.map(i=>courses[i].title+' · '+courses[i].hours+' ч').join('\n')],
      ['Вопрос работодателю',p=>p.question]]){
     group.append(elem('h4',label));
     for(const p of items) group.append(elem('p',read(p)));
   }
   matrix.append(group);
 }catch{matrix.textContent='Не удалось открыть данные. Проверьте подключение и повторите попытку.'}
}
for(const b of all('[data-open]'))b.onclick=show;
one('[data-close]').onclick=()=>dialog.close();
window.addEventListener('pageshow',e=>{
 if(e.persisted){
   try{chosen=JSON.parse(sessionStorage.getItem(key)||'[]')}catch{}
   refresh();
   if(dialog.open)show();
 }
});
if(one('[data-print]')){
 one('[data-print]').onclick=()=>window.print();
 one('[data-copy]').onclick=async()=>{
  try{
    await navigator.clipboard.writeText(one('#letter').textContent);
    one('#copyresult').textContent='Письмо скопировано';
  }catch{
    const range=document.createRange();range.selectNodeContents(one('#letter'));
    getSelection().removeAllRanges();getSelection().addRange(range);
    one('#copyresult').textContent='Скопируйте выделенный текст';
  }
 };
}
refresh();
document.documentElement.classList.add('interactive');
