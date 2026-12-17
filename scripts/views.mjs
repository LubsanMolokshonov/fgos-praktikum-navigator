import {checklist, about} from './resources.mjs';
import {icon} from './icons.mjs';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const ages={preschool:'Дошкольники',primary:'Младшие школьники',teens:'Подростки',adults:'Взрослые'};
const paths={teaching:'Педагогическое',related:'По профилю предмета',other:'Из другой области'};
const names={dou:'Дошкольное',primary:'Начальная школа',subjects:'Предметы',education:'Воспитание и кружки',support:'Сопровождение',special:'Коррекционная педагогика',leadership:'Управление'};
const modes={work:'Чем занимается',transition:'Переход в профессию',skill:'Развитие навыков'};
const pick=(label,id,items,all)=>`<label class="picker">${label}<span><select id="${id}"><option value="">${all}</option>${Object.entries(items).map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select>${icon('down')}</span></label>`;
const tag=g=>`<span class="tag ${g}">${icon(g)}${names[g]}</span>`;
const compare=p=>`<button class="add js" data-add="${p.id}" aria-pressed="false" aria-label="Сравнить — ${esc(p.name)}">${icon('plus')}<span>Сравнить</span></button>`;

export function render(ctx,write){
 const {profiles,groups,routes,courses,sources,site,repo,stamp,courseUrl}=ctx;
 const root=new URL(site).pathname;
 const url=p=>root+'professions/'+p.slug+'/';
 const route=r=>root+'routes/'+r.slug+'/';
 const byId=id=>profiles.find(p=>p.id===id);
 const refList=links=>`<section class="sources"><h2>Источники</h2><ul>${[...new Set(links)].map(link=>`<li><a href="${esc(link)}">${esc(sources[link])}</a></li>`).join('')}</ul><p>Материал подготовлен «ФГОС-практикумом». Дата сверки — ${stamp}. <a href="${root}about/">Как мы проверяем сведения</a></p></section>`;
 const crumbs=(title,part='')=>`<nav class="crumbs" aria-label="Путь по сайту"><a href="${root}">Профессии</a>${part?`<a href="${root}routes/">Маршруты</a>`:''}<span>${esc(title)}</span></nav>`;
 function page(path,title,description,content,{kind='WebPage',section='home',more={},image='cover.png'}={}){
 const canonical=site+path;
 const nav=(s,href,label)=>`<a href="${root}${href}"${section===s?' aria-current="page"':''}>${label}</a>`;
 const org={'@type':'Organization',name:'ФГОС-практикум',url:'https://fgos.pro/'};
 const schema={'@context':'https://schema.org','@type':kind,name:title,description,url:canonical,inLanguage:'ru-RU',author:org,publisher:org,...more};
 write(path,`<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | ФГОС-практикум</title>
<meta name="description" content="${esc(description)}"><link rel="canonical" href="${canonical}">
<meta property="og:type" content="${kind==='Article'?'article':'website'}"><meta property="og:locale" content="ru_RU">
<meta property="og:site_name" content="ФГОС-практикум"><meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}">
<meta property="og:image" content="${site}assets/${image}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}assets/icon.svg"><link rel="stylesheet" href="${root}assets/site.css">
<link rel="preload" href="${root}assets/onest/onest-400-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>
<script defer src="${root}assets/site.js"></script>
</head><body data-root="${root}">
<a class="skip" href="#main">К содержанию</a>
<header><div class="wrap top"><a class="brand" href="${root}" aria-label="ФГОС-практикум. Навигатор профессий"><img src="${root}assets/logo.svg" alt="ФГОС-практикум" width="134" height="37"><b>Навигатор<br>профессий</b></a>
<nav aria-label="Основное меню">${nav('home','','Профессии')}${nav('routes','routes/','Маршруты')}${nav('check','checklist/','Чек-лист')}${nav('about','about/','О проекте')}</nav>
<button class="compare js" data-open>${icon('compare')}Сравнение <b data-count>0</b></button></div></header>
<main id="main">${content}</main>
<footer><div class="wrap"><div><b>ФГОС-практикум</b><p>Навигатор педагогических профессий России</p></div><div><a href="${root}about/">Методика и данные</a><a href="${repo}">GitHub ↗</a><a href="${root}checklist/">Чек-лист</a></div></div></footer>
<div id="tray" hidden><span id="notice" role="status"></span><button class="primary" data-open>Сравнить <b data-count></b></button><button data-clear>Очистить</button></div>
<dialog id="comparison" aria-labelledby="dialog-title"><div class="dialogtitle"><h2 id="dialog-title">Сравнение профилей</h2><button aria-label="Закрыть" data-close>${icon('close')}</button></div><div id="matrix"></div></dialog>
</body></html>`);
 }
 const routeCards=rs=>`<div class="routelist">${rs.map(r=>`<a href="${route(r)}"><span>${String(routes.indexOf(r)+1).padStart(2,'0')}</span><div><h3>${esc(r.title)}</h3><p>${esc(r.summary)}</p></div>${icon('arrow')}</a>`).join('')}</div>`;
 const question=q=>`<aside class="question"><h2>Что спросить до обучения</h2><p>${esc(q)}</p><a href="${root}checklist/">Взять шаблон письма ${icon('arrow')}</a></aside>`;
 const options=(id,p)=>`<a class="example" data-course="${id}" href="${esc(courseUrl(id,'pages_'+p.slug))}"><span>${esc(courses[id].title)}<small>${courses[id].hours} ч · fgos.pro</small></span>${icon('external')}</a>`;
 function card(p){
 return `<article class="card" data-id="${p.id}" data-group="${p.group}" data-ages="${p.ages.join(' ')}" data-paths="${p.paths.join(' ')}">
   ${tag(p.group)}<h3><a href="${url(p)}">${esc(p.name)}</a></h3>
   ${Object.keys(modes).map(k=>`<p data-mode="${k}"${k==='work'?'':' hidden'}>${esc(p[k])}</p>`).join('')}
   <div class="cardfoot"><a data-detail href="${url(p)}">Подробнее ${icon('arrow')}</a>${compare(p)}</div></article>`;
 }
 const list=groups.map(g=>g.ids.map(byId));
 const ordered=Array.from({length:Math.max(...list.map(l=>l.length))},(_,i)=>list.map(l=>l[i])).flat().filter(Boolean);
 const catalog=`<section class="hero"><div class="wrap">
 <div><p class="eyebrow">${icon('compass')} Навигатор педагогических профессий</p>
 <h1>Кем вы хотите работать<br><em>в образовании?</em></h1>
 <p class="intro">Сравните обязанности, требования к диплому и пути в профессию. Узнайте, когда стоит пройти переподготовку.</p>
 <label class="search js">${icon('search')}<input type="search" id="search" aria-label="Поиск профессии" placeholder="Например, воспитатель" maxlength="120"><kbd>/</kbd></label></div>
 <img src="${root}assets/compass.svg" alt="" width="540" height="330"></div></section>
 <div class="wrap catalog" id="catalog">
 <aside class="filters js" id="filters"><div><h2>Фильтры</h2><button class="reset" data-reset>Сбросить</button></div>
 ${pick('Направление','group',Object.fromEntries(groups.map(g=>[g.key,g.name])),'Все направления')}
 ${pick('С кем работать','age',ages,'Любой возраст')}
 ${pick('Ваше образование','path',paths,'Любой профиль')}
 ${pick('Ваша цель','goal',{transition:'Сменить профессию',skill:'Развить навыки'},'Изучить профессию')}
 <p>Подбор помогает выбрать, что изучить. Соответствие вакансии уточните у работодателя.</p></aside>
 <section class="results"><div class="resulttop"><h2>Профессии и профили <span aria-live="polite" id="total">42</span></h2>
 <button class="mobilefilters js" aria-expanded="false" aria-controls="filters">${icon('filter')} Фильтры</button></div>
 <noscript>Все профили доступны по ссылкам. Для фильтров и сравнения включите JavaScript.</noscript>
 <div id="empty" hidden><h3>Совпадений нет</h3><p>Измените запрос или уберите часть фильтров.</p><button class="primary" data-reset>Сбросить фильтры</button></div>
 <div class="grid">${ordered.map(card).join('')}</div></section></div>
 <section class="wrap bottom"><h2>Как выбрать свой путь</h2>${routeCards([routes[0],routes[6],routes[8]])}<a class="more" href="${root}routes/">Все 10 маршрутов ${icon('arrow')}</a></section>`;
 page('','Навигатор педагогических профессий России','Сравните 42 профиля в образовании. Обязанности, требования к диплому, варианты переподготовки и повышения квалификации для педагогов.',catalog,{kind:'CollectionPage',more:{mainEntity:{'@type':'ItemList',itemListElement:ordered.map((p,i)=>({'@type':'ListItem',position:i+1,name:p.name,url:site+'professions/'+p.slug+'/'}))}}});
 for(const p of profiles){
 const related=routes.filter(r=>r.profiles.includes(p.id));
 const siblings=profiles.filter(x=>x.group===p.group&&x.id!==p.id);
 const shared=Object.keys(sources).filter(s=>/Ст\. 46 |Ч\. 5\.2 ст\. 47 |Ст\. 76 /.test(sources[s]));
 const links=[...p.sources,...shared];
 page('professions/'+p.slug+'/',p.name+' — обязанности, образование и обучение',p.work,`<div class="wrap">${crumbs(p.name)}
 <div class="layout"><article class="reading">${tag(p.group)}<h1>${esc(p.name)}</h1><p class="lead">${esc(p.work)}</p>
 ${compare(p)}
 <h2>Какое образование проверить</h2><p>${esc(p.education)}</p>
 <h2 id="transition">Если меняете профессию</h2><p>${esc(p.transition)}</p>
 ${question(p.question)}
 <h2 id="skill">Если уже работаете в этой области</h2><p>${esc(p.skill)}</p>
 <h2>Что вы получите после обучения</h2><p>После успешной итоговой аттестации по программе переподготовки выдают диплом, а после повышения квалификации — удостоверение. Для поступления на программы дополнительного профессионального образования нужно иметь или получать среднее профессиональное или высшее образование. Проверьте также условия конкретной программы.</p>
 <p>Решение о приёме на работу принимает работодатель. Для работы по основным общеобразовательным программам уточните, подходит ли организация, проводящая обучение, под требования части 5.2 статьи 47 закона об образовании.</p>
 </article>
 <aside class="side"><h2>Примеры программ</h2><p>Объём указан для конкретной программы. Это не требование к должности.</p><h3>Переподготовка</h3>${options(p.id,p)}<h3>Повышение квалификации</h3>${p.kpk.map(i=>options(i,p)).join('')}
 <h3>Сравните с другими профилями</h3>${siblings.slice(0,3).map(s=>`<a href="${url(s)}">${esc(s.name)}</a>`).join('')}</aside></div>
 <div class="bottom">${related.length?`<h2>Подходящие маршруты</h2>${routeCards(related)}`:''}${refList(links)}</div></div>`,{kind:'Article',more:{headline:p.name,citation:[...new Set(links)]}});
 }
 page('routes/','Карьерные маршруты педагогов','Десять пошаговых разборов смены профессии, требований к образованию и выбора обучения.',`<div class="wrap textpage">${crumbs('Маршруты')}<h1>Карьерные маршруты</h1><p class="lead">Отталкивайтесь от своего опыта и цели. В каждом разборе есть четыре шага и вопрос для разговора с работодателем или приёмной комиссией.</p>${routeCards(routes)}</div>`,{section:'routes',kind:'CollectionPage'});
 for(const r of routes) page('routes/'+r.slug+'/',r.title,r.summary,`<div class="wrap textpage">${crumbs(r.title,true)}
 <article class="reading"><h1>${esc(r.title)}</h1><p class="lead">${esc(r.summary)}</p>
 ${r.steps.map((s,i)=>`<section class="step"><b>${i+1}</b><div><h2>${esc(s.title)}</h2><p>${esc(s.text)}</p></div></section>`).join('')}
 ${question(r.question)}</article>
 <h2>Профили для сравнения</h2><div class="grid">${r.profiles.map(i=>card(byId(i))).join('')}</div>
 ${refList(r.sources)}</div>`,{kind:'Article',section:'routes',more:{headline:r.title,citation:r.sources}});
 page('checklist/','Чек-лист перед выбором обучения','Что спросить у работодателя и учебного центра до оплаты обучения. Печатный список и образец письма.',`<div class="wrap textpage">${crumbs('Чек-лист')}${checklist()}</div>`,{section:'check'});
 page('about/','Как устроен навигатор профессий','Редакция, источники, критерии выбора программ и открытые данные навигатора педагогических профессий.',`<div class="wrap textpage">${crumbs('О проекте')}${about(ctx,root)}${refList(Object.keys(sources))}</div>`,{section:'about',kind:'AboutPage'});
}
