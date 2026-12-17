import {readFileSync,writeFileSync,mkdirSync,cpSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {handbook} from './handbook.mjs';
import {dataset} from './dataset.mjs';
import {render} from './views.mjs';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read = file=>JSON.parse(readFileSync('data/'+file+'.json','utf8'));
const groups=read('groups'), routes=read('routes'), sources=read('sources'), slugs=read('slugs');
const courses=Object.fromEntries(read('courses').map(c=>[c.id,c]));
const profiles=[...read('school'),...read('support')].map(p=>({...p,slug:slugs[p.id],group:groups.find(g=>g.ids.includes(p.id))?.key}));
const site='https://lubsanmolokshonov.github.io/fgos-praktikum-navigator/';
const repo='https://github.com/LubsanMolokshonov/fgos-praktikum-navigator';
const stamp='17 декабря 2026 года';
const courseUrl=(id,content)=>{
 const c=courses[id];
 return 'https://fgos.pro/kursy/'+c.slug+'/?'+new URLSearchParams({
    utm_source:'github',utm_medium:'referral',utm_campaign:'navigator_'+c.program_type,
    utm_content:content,utm_term:String(id)
 });
};
const context={profiles,groups,routes,courses,sources,site,repo,stamp,courseUrl};
dataset(context);
handbook(context);
rmSync('dist',{recursive:true,force:true});
mkdirSync('dist');
cpSync('assets','dist/assets',{recursive:true});
for (const ext of ['json','csv']) cpSync('data/navigator.'+ext,'dist/navigator.'+ext);
const urls=new Set();
function write(path,html){
 if(urls.has(path)||!/^(?:[a-z0-9-]+\/)*$/.test(path))throw Error('Проверьте путь '+path);
 mkdirSync('dist/'+path,{recursive:true});
 writeFileSync('dist/'+path+'index.html',html);
 urls.add(site+path);
}
render(context,write);
writeFileSync('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[...urls].map(u=>`  <url><loc>${u}</loc></url>`).join('\n')+'\n</urlset>\n');
writeFileSync('dist/.nojekyll','');
console.log(`Собрано ${urls.size} страниц. ${profiles.length} профиля, ${routes.length} маршрутов.`);
