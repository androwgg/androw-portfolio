// Renders the artwork of the games: a small ray marcher and a relief (height map) shader, run in headless Chromium.
// Every picture is drawn from code here, so there is nothing to license. Usage: node tools/art/<game>.mjs
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
export const WORK = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../work');
const sharp = (await import(process.env.SHARP || 'sharp')).default;
export const NOISE = `
float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float hp(vec2 p,vec2 m){return h1(mod(p,m)+3.1);}
float np(vec2 p,vec2 m){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hp(i,m),hp(i+vec2(1,0),m),f.x),mix(hp(i+vec2(0,1),m),hp(i+vec2(1,1),m),f.x),f.y);}
float fb2(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float fb3(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+1.7;a*=.5;}return s;}
vec2 vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=vec2(h1(i+g),h1(i+g+7.7));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}
vec3 hex(int c){vec3 v=vec3((c>>16)&255,(c>>8)&255,c&255)/255.;return pow(v,vec3(2.2));}
vec3 wood(vec2 p,vec3 a,vec3 b){float w=fb2(p*vec2(.9,5.)+3.);float ring=.5+.5*sin((p.y*9.+w*7.+fb2(p*vec2(.5,1.4))*9.)*2.1);float gr=n2(p*vec2(5.,190.))*.6+n2(p*vec2(11.,420.))*.4;vec3 c=mix(a,b,ring*.55+w*.35);c*=.82+.3*gr;c*=1.-.35*smoothstep(.72,.95,n2(p*vec2(3.,120.)+9.));return c;}`;
const TONE = `vec3 tone(vec3 c){c=max(c,0.);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}`;
const HEAD = `#version 300 es
precision highp float;precision highp int;out vec4 o;uniform vec2 R,O;uniform sampler2D T;
#define PI 3.14159265
${NOISE}${TONE}
`;
const SDF = `
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float sph(vec3 p,float r){return length(p)-r;}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/max(b,1e-4);}
float cap(vec3 p,vec3 a,vec3 b,float r,float q){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(r,q,h);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cyl(vec3 p,float h,float r){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
void U(inout vec2 r,float d,float m){if(d<r.x)r=vec2(d,m);}
`;
/** scene: vec2 map(vec3 p) (distance, material) and vec4 mat(float id, vec3 p, vec3 n) (linear colour, gloss 0..1). */
export const model = (scene, { eye = [0, 2.4, 7], at = [0, 1, 0], size = 1.6, sun = [-0.55, 0.9, 0.6], ground = 1, step = 0.8, back = '', bump = 0.004, bf = 22, extra = '' } = {}) => HEAD + SDF + scene + `
vec3 nor(vec3 p){vec2 e=vec2(.0012,0);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float shd(vec3 p,vec3 l){float t=.02,r=1.;for(int i=0;i<60;i++){float h=map(p+l*t).x*${step.toFixed(2)};r=min(r,9.*h/t);if(r<.003||t>9.)break;t+=clamp(h,.012,.35);}return clamp(r,0.,1.);}
float occ(vec3 p,vec3 n){float s=0.,a=1.;for(int i=1;i<6;i++){float h=.05*float(i*i)*.55;s+=(h-map(p+n*h).x)*a;a*=.62;}return clamp(1.-1.5*s,0.,1.);}
vec3 sky(vec3 d){vec3 c=mix(vec3(.95,.82,.66),vec3(.42,.62,.86),smoothstep(-.1,.75,d.y));return c+vec3(1.,.8,.5)*pow(max(dot(d,normalize(vec3(${sun}))),0.),60.)*2.;}
${extra}
vec4 shade(vec2 uv){vec3 ro=vec3(${eye.map((v) => v.toFixed(3))}),ta=vec3(${at.map((v) => v.toFixed(3))}),f=normalize(ta-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f),L=normalize(vec3(${sun}));
 vec3 rd=f;ro+=(r*uv.x+u*uv.y)*${size.toFixed(3)};float t=0.,m=-1.;for(int i=0;i<200;i++){vec2 h=map(ro+rd*t);if(h.x<.0008*(1.+t*.1)){m=h.y;break;}t+=h.x*${step.toFixed(2)};if(t>40.)break;}
 float tg=-ro.y/rd.y;if(m<0.||(tg>0.&&tg<t&&${ground}==1)){if(${ground}==1&&tg>0.){vec3 p=ro+rd*tg;float s=shd(p+vec3(0,.004,0),L),a=occ(p,vec3(0,1,0));float k=(1.-s)*.42+(1.-a)*.4;return vec4(vec3(.10,.055,.02)*0.,clamp(k,0.,.78));}return vec4(0);}
 vec3 p=ro+rd*t,n=nor(p);float e=${bump.toFixed(4)};vec3 q=p*${bf.toFixed(1)};n=normalize(n+e*${bf.toFixed(1)}*4.*(vec3(n3(q+vec3(.3,0,0)),n3(q+vec3(0,.3,0)),n3(q+vec3(0,0,.3)))-n3(q)));
 vec4 c=mat(m,p,n);float s=shd(p+n*.01,L),a=occ(p,n),dif=max(dot(n,L),0.),wr=max((dot(n,L)+.35)/1.35,0.),fr=pow(1.-max(dot(n,-rd),0.),4.);vec3 rf=reflect(rd,n);
 vec3 li=vec3(1.0,.86,.66)*2.6*mix(dif*s,wr*s,.35)+vec3(.46,.62,.85)*.75*(.55+.45*n.y)*a+vec3(.85,.62,.4)*.34*max(-n.y*.6+.5,0.)*a;
 vec3 col=c.rgb*li+c.rgb*vec3(1.,.55,.35)*.14*wr*a;float g=c.a;col+=(sky(rf)*a*(.03+.5*fr)*g*g+vec3(1.,.92,.8)*pow(max(dot(rf,L),0.),mix(6.,140.,g))*g*1.7*s);col+=c.rgb*fr*.28*a;
 return vec4(tone(col*.62),1.);}
void main(){vec4 a=vec4(0);for(int j=0;j<3;j++)for(int i=0;i<3;i++){vec2 p=(gl_FragCoord.xy+O+(vec2(i,j)-1.)/3.)*2.-R;vec4 c=shade(p/R.y);a+=vec4(c.rgb*c.a,c.a);}a/=9.;o=vec4(a.a>0.?a.rgb/a.a:vec3(0),a.a);}`;
/** Flat relief: float hgt(vec2 p) and vec4 mat(vec2 p) (linear colour, gloss), optional float alp(vec2 p). p runs 0..aspect, 0..1, y down. */
export const relief = (body, { sun = [-0.5, 0.62, 0.62], depth = 1, shadow = 1, amb = 0.55 } = {}) => HEAD + SDF + (body.includes('float alp(') ? body : body + '\nfloat alp(vec2 p){return 1.;}') + `
vec4 shade(vec2 p){float e=1.2/R.y,h=hgt(p),D=${depth.toFixed(3)};vec3 n=normalize(vec3(-(hgt(p+vec2(e,0))-hgt(p-vec2(e,0)))*D/(2.*e),(hgt(p+vec2(0,e))-hgt(p-vec2(0,e)))*D/(2.*e),1.)),L=normalize(vec3(${sun}));vec4 c=mat(p);
 float s=1.;if(${shadow}==1)for(int i=1;i<26;i++){float t=float(i)*.0045;float k=h*D+L.z/length(L.xy)*t-hgt(p+vec2(L.x,-L.y)/length(L.xy)*t)*D;s=min(s,clamp(1.+k*260./(1.+float(i)*.5),0.,1.));}
 float ao=0.;for(int i=0;i<8;i++){float a=float(i)*.785;ao+=max(hgt(p+vec2(cos(a),sin(a))*.012)*D-h*D,0.);}ao=clamp(1.-ao*9.,.25,1.);
 vec3 V=vec3(0,0,1),H=normalize(L+V);vec3 col=c.rgb*(vec3(1.,.93,.82)*1.75*max(dot(n,L),0.)*s+vec3(.72,.82,.95)*${amb.toFixed(2)}*ao);col+=vec3(1.,.95,.86)*pow(max(dot(n,H),0.),mix(8.,190.,c.a))*c.a*c.a*1.1*s;return vec4(tone(col*.62),alp(p));}
void main(){vec4 a=vec4(0);for(int j=0;j<3;j++)for(int i=0;i<3;i++){vec2 g=gl_FragCoord.xy+O+(vec2(i,j)-1.)/3.;vec4 c=shade(vec2(g.x,R.y-g.y)/R.y);a+=vec4(c.rgb*c.a,c.a);}a/=9.;o=vec4(a.a>0.?a.rgb/a.a:vec3(0),a.a);}`;
let br, pg;
export async function open() { br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); pg = await br.newPage(); await pg.setContent('<canvas id=c></canvas>');
  await pg.evaluate(() => { window.draw = async (src, W, H, tex) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('webgl2', { alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false }); if (!g) return 'no webgl'; const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x; }, p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, src)); g.linkProgram(p); g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.uniform2f(g.getUniformLocation(p, 'R'), W, H); if (tex) { const i = new Image(); i.src = tex; await i.decode(); const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; k.getContext('2d').drawImage(i, 0, 0); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, k); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); } g.enable(g.SCISSOR_TEST); const S = 160; for (let y = 0; y < H; y += S) for (let x = 0; x < W; x += S) { g.scissor(x, y, S, S); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); await new Promise((r) => setTimeout(r)); } return c.toDataURL('image/png'); }; }); }
export async function art(file, src, W, H, { tex, q = 84 } = {}) { const only = process.argv.slice(2); if (only.length && !only.some((x) => file.includes(x))) return; const t = Date.now(), d = await pg.evaluate(([a, b, c, e]) => window.draw(a, b, c, e), [src, W, H, tex || null]); if (!d.startsWith('data:')) throw new Error(d); const out = path.join(WORK, file); await sharp(Buffer.from(d.split(',')[1], 'base64')).webp({ quality: q, alphaQuality: 90, effort: 6 }).toFile(out); console.log(file, W + 'x' + H, Math.round(fs.statSync(out).size / 1024) + 'KB', ((Date.now() - t) / 1000).toFixed(1) + 's'); }
export const close = () => br.close();

/** Raw fragment shader with the same helpers, for whole scenes. */
export const raw = (body) => HEAD + SDF + body;
export const uri = (svg) => 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
/** Tiny SVG string builder for the flat drawings that the relief shader then presses into paper, clay or metal. */
export const s = (t, a, ...k) => `<${t}${Object.entries(a || {}).map(([n, v]) => ` ${n}="${v}"`).join('')}>${k.flat(9).filter((x) => x !== null && x !== undefined).join('')}</${t}>`;
