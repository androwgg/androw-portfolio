// Full-length page captures for the portfolio's full-page viewer.
import {chromium} from '/opt/node22/lib/node_modules/playwright/index.mjs';
import sc from '@sparticuz/chromium';
import fs from 'fs'; import sharp from 'sharp';
const base=process.env.BASE||'http://127.0.0.1:8080/work/';
const out=process.env.OUT||'/home/claude/androw-portfolio/assets/full'; fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({executablePath:'/tmp/chromium',args:sc.args});
for(const s of process.argv.slice(2)){
 for(const [w,h,dpr,tag,ow,capCss] of [[1440,900,1.25,'d',1800,30000],[390,844,2,'m',520,30000]]){
  const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,reducedMotion:'reduce',isMobile:tag==='m',hasTouch:tag==='m'});
  const p=await ctx.newPage();
  try{await p.goto(base+s+'/',{waitUntil:'networkidle',timeout:30000});}catch(e){console.log('nav',s,e.message.slice(0,80))}
  const H=await p.evaluate(async(h)=>{for(let y=0;y<document.body.scrollHeight;y+=h){scrollTo(0,y);await new Promise(r=>setTimeout(r,120))}scrollTo(0,0);await (document.fonts&&document.fonts.ready);return document.documentElement.scrollHeight},h);
  await p.evaluate(()=>{for(const el of document.querySelectorAll('body *')){const cs=getComputedStyle(el);if(cs.position==='fixed'){const r=el.getBoundingClientRect();if(r.top>innerHeight*0.5)el.style.setProperty('display','none','important');}}});
  await p.waitForTimeout(900);
  const clipH=Math.min(H,capCss);
  const buf=await p.screenshot({fullPage:true,clip:{x:0,y:0,width:w,height:clipH}});
  for(const old of fs.readdirSync(out))if(old.startsWith(`${s}-${tag}`)&&/^-?\d*\.webp$/.test(old.slice(`${s}-${tag}`.length)))fs.unlinkSync(`${out}/${old}`);
  const big=await sharp(buf,{limitInputPixels:false}).resize({width:ow}).png().toBuffer();
  const BH=(await sharp(big,{limitInputPixels:false}).metadata()).height, T=15000, n=Math.ceil(BH/T);
  for(let i=0;i<n;i++){const f=`${out}/${s}-${tag}${i?'-'+(i+1):''}.webp`;
   await sharp(big,{limitInputPixels:false}).extract({left:0,top:i*T,width:ow,height:Math.min(T,BH-i*T)}).webp({quality:70,effort:6}).toFile(f);
   const m=await sharp(f).metadata();console.log(s,tag,'H='+H,(H>capCss?'CAPPED ':'')+'tile'+(i+1)+'/'+n,m.width+'x'+m.height,Math.round(fs.statSync(f).size/1024)+'KB');}
  await ctx.close();
 }
}
await b.close();
