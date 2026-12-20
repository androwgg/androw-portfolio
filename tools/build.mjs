// Builds ../index.html from page.tpl + projects.json + hero.json.
// Run: node tools/build.mjs   (uses sharp for image sizes if installed, otherwise tools/sizes.json)
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import {fileURLToPath} from 'url';
const here=path.dirname(fileURLToPath(import.meta.url)), root=path.join(here,'..');
const P=JSON.parse(fs.readFileSync(path.join(here,'projects.json'),'utf8'));
let sharp=null;try{sharp=(await import(process.env.SHARP||'sharp')).default}catch(e){}
const sizesFile=path.join(here,'sizes.json');const sizes=fs.existsSync(sizesFile)?JSON.parse(fs.readFileSync(sizesFile,'utf8')):{};
async function size(rel){if(sharp&&fs.existsSync(path.join(root,rel))){const m=await sharp(path.join(root,rel)).metadata();sizes[rel]=[m.width,m.height]}if(!sizes[rel])throw new Error('missing image '+rel);return sizes[rel]}
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
// validation: everything that lands in attributes, URLs or the inline script must be plain
const COLOR=/^#[0-9a-f]{3,8}$/i, SLUG=/^[a-z0-9-]+$/, TYPES={system:['نظام','System'],site:['موقع','Website']};
for(const p of P){
  if(!SLUG.test(p.slug))throw new Error('bad slug '+p.slug);
  if(!TYPES[p.type])throw new Error('bad type for '+p.slug+': '+p.type);
  for(const k of['bg','glow','bar'])if(!COLOR.test(p[k]||''))throw new Error(`bad colour ${k} for ${p.slug}`);
  for(const k of['tag','t','d'])if(!Array.isArray(p[k])||p[k].length!==2)throw new Error(`${k} must be [ar,en] for ${p.slug}`);
  p.href=`work/${p.slug}/`;
  if(!fs.existsSync(path.join(root,p.href,'index.html')))throw new Error('no page at '+p.href);
}
const WA='https://wa.me/201119619365?text=%D8%A3%D9%87%D9%84%D8%A7%D9%8B%20%D8%A3%D9%86%D8%AF%D8%B1%D9%88%D8%8C%20%D8%B9%D9%86%D8%AF%D9%8A%20%D9%86%D8%B4%D8%A7%D8%B7%20%D9%88%D8%B9%D8%A7%D9%8A%D8%B2%20%D9%85%D9%88%D9%82%D8%B9';
const WAQ='https://wa.me/201119619365?text=%D8%A3%D9%87%D9%84%D8%A7%D9%8B%20%D8%A3%D9%86%D8%AF%D8%B1%D9%88%D8%8C%20%D8%B9%D8%A7%D9%8A%D8%B2%20%D8%B9%D8%B1%D8%B6%20%D8%B3%D8%B9%D8%B1%20%D9%84%D9%86%D8%B4%D8%A7%D8%B7%D9%8A';
const WAICON='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.6-.1 1.3z"/></svg>';
const CHK='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.2l2.4 2.4 4.6-5"/></svg>';
const PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
const ARROW='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
const DW=[480,800,1200], MW=[300,520];
const shot=(s,t,w)=>`assets/shots/${s}-${t}${w}.webp`;
const srcset=(s,t,ws)=>ws.map(w=>`${shot(s,t,w)} ${w}w`).join(', ');
const SIZES={
  hero:['(max-width:1100px) 74vw, 34vw','(max-width:1100px) 20vw, 9vw'],
  system:['(max-width:700px) 72vw, (max-width:1100px) 36vw, 33vw','(max-width:700px) 19vw, (max-width:1100px) 10vw, 9vw'],
  site:['(max-width:700px) 72vw, (max-width:1100px) 36vw, 21vw','(max-width:700px) 19vw, (max-width:1100px) 10vw, 6vw']};
// full-length captures for the full-page viewer: assets/full/<slug>-d.webp, -d-2.webp ... and -m.webp, -m-2.webp ...
// missing captures are fine: the viewer then shows the card's own preview images
const FULLDIR=path.join(root,'assets/full');
async function full(slug){const o={};const all=fs.existsSync(FULLDIR)?fs.readdirSync(FULLDIR):[];
  for(const t of['d','m']){const re=new RegExp('^'+slug+'-'+t+'(?:-([2-9]|[1-9]\\d+))?\\.webp$');
    const tiles=all.map(f=>[f,f.match(re)]).filter(x=>x[1]).map(([f,m])=>[f,m[1]?+m[1]:1]).sort((a,b)=>a[1]-b[1]);
    if(!tiles.length)continue;
    tiles.forEach(([f,n],i)=>{if(n!==i+1)throw new Error(`full captures for ${slug}-${t} must be tiles 1..n with no gaps (found ${f})`)});
    o[t]=[];for(const [f] of tiles){const rel='assets/full/'+f;const [w,h]=await size(rel);o[t].push([rel,w,h])}}
  return o.d&&o.m?o:null}
async function stage(p,{hero=false}={}){
  const [dw,dh]=await size(shot(p.slug,'d',800)),[mw,mh]=await size(shot(p.slug,'m',300));
  for(const w of DW)await size(shot(p.slug,'d',w)); for(const w of MW)await size(shot(p.slug,'m',w));
  const ld=hero?'eager" fetchpriority="high':'lazy', sz=SIZES[hero?'hero':p.type];
  return `<div class="stage"${hero?` id="hero-stage" style="--bg:${p.bg};--glow:${p.glow};--bar:${p.bar}"`:''}>
        <div class="lap" aria-hidden="true"><div class="bar"><i></i><i></i><i></i></div><div class="scr"><img src="${shot(p.slug,'d',800)}" srcset="${srcset(p.slug,'d',DW)}" sizes="${sz[0]}" width="${dw}" height="${dh}" alt="" loading="${ld}" decoding="async"></div></div>
        <div class="ph" aria-hidden="true"><div class="scr"><img src="${shot(p.slug,'m',300)}" srcset="${srcset(p.slug,'m',MW)}" sizes="${sz[1]}" width="${mw}" height="${mh}" alt="" loading="${ld}" decoding="async"></div></div>
        ${hero?`<a class="open" href="${p.href}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"></a>`:''}<button class="play" type="button" aria-haspopup="dialog"${(f=>f?` data-full="${esc(JSON.stringify(f))}"`:'')(await full(p.slug))} aria-label="اعرض الصفحة كاملة: ${esc(p.t[0])}" data-en-label="View the full page: ${esc(p.t[1])}">${PLAY}</button>
      </div>`;
}
const order=[...P.filter(p=>p.type==='system'),...P.filter(p=>p.type==='site')];
const cards=[];
for(const p of order){
  cards.push(`      <article class="card" data-c="${p.type}" style="--bg:${p.bg};--glow:${p.glow};--bar:${p.bar}">
      ${await stage(p)}
      <div class="meta"><span class="tag"><b data-en="${TYPES[p.type][1]}">${TYPES[p.type][0]}</b><span data-en="${esc(p.tag[1])}">${esc(p.tag[0])}</span></span><h3><a class="lnk" href="${p.href}" target="_blank" rel="noopener"><span data-en="${esc(p.t[1])}">${esc(p.t[0])}</span><span class="vh" data-en="(opens in a new tab)">(يفتح في تبويب جديد)</span></a></h3><p data-en="${esc(p.d[1])}">${esc(p.d[0])}</p><span class="go" aria-hidden="true">${ARROW}</span></div>
      </article>`);
}
const heroSlugs=JSON.parse(fs.readFileSync(path.join(here,'hero.json'),'utf8'));
const hero=heroSlugs.map(s=>{const p=P.find(x=>x.slug===s);if(!p)throw new Error('hero slug not in projects: '+s);return p});
const short=p=>p.s||p.t;
const picks=hero.map((p,i)=>`<button type="button" aria-pressed="${i?'false':'true'}"><i style="background:${p.bg}" aria-hidden="true"></i><span data-en="${esc(short(p)[1])}">${esc(short(p)[0])}</span></button>`).join('');
const heroFull=[];for(const p of hero)heroFull.push(await full(p.slug));
const heroData=JSON.stringify(hero.map((p,i)=>({full:heroFull[i],bg:p.bg,glow:p.glow,bar:p.bar,d:srcset(p.slug,'d',DW),m:srcset(p.slug,'m',MW),d0:shot(p.slug,'d',800),m0:shot(p.slug,'m',300),href:p.href,ar:short(p)[0],en:short(p)[1],t:p.t}))).replace(/</g,'\\u003c');
const n={all:P.length,sys:P.filter(p=>p.type==='system').length,site:P.filter(p=>p.type==='site').length};
const fill={WAICON,WA_QUOTE:WAQ,WA,CHK,N_ALL:n.all,N_SYS:n.sys,N_SITE:n.site,CARDS:cards.join('\n'),HERO_STAGE:await stage(hero[0],{hero:true}),HERO_PICKS:picks,HERO_DATA:heroData,
  HERO_HREF:hero[0].href,HERO_NAME_AR:esc(short(hero[0])[0]),HERO_NAME_EN:esc(short(hero[0])[1])};
let html=fs.readFileSync(path.join(here,'page.tpl'),'utf8').replace(/\{\{([A-Z_]+)\}\}/g,(m,k)=>k==='SCRIPT_HASH'?m:(k in fill?String(fill[k]):m));
if(/\{\{(?!SCRIPT_HASH)[A-Z_]+\}\}/.test(html))throw new Error('unfilled '+html.match(/\{\{[A-Z_]+\}\}/)[0]);
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if(scripts.length!==1)throw new Error('expected one inline script, found '+scripts.length);
const hash='sha256-'+crypto.createHash('sha256').update(scripts[0][1],'utf8').digest('base64');
html=html.replace('{{SCRIPT_HASH}}',()=>hash);
fs.writeFileSync(path.join(root,'index.html'),html);
fs.writeFileSync(sizesFile,JSON.stringify(sizes));
console.log('built',n,hash);
