import { open, close, art, relief } from './gl.mjs';
await open();
const ed = `float ed(vec2 p){vec2 q=abs(p-.5)-.5+.09+.006;return .09-(length(max(q,0.))+min(max(q.x,q.y),0.));}float alp(vec2 p){return smoothstep(0.,.006,ed(p));}`;
// painted wooden letter blocks; the letter itself is real text on top
for (const [f, a, b, i] of [['wood', '0xe3b77e', '0xb27a41', 0], ['hit', '0x3a9a63', '0x1f6a41', 1], ['near', '0xf5c545', '0xcf9417', 2], ['no', '0x5a6a70', '0x37464d', 3]]) await art(`word-guess/${f}.webp`, relief(`${ed}
float hgt(vec2 p){return .05*(1.-exp(-max(ed(p),0.)*17.))+.0024*n2(p*vec2(5.,95.)+${i}.)+.0014*fb2(p*vec2(3.,22.));}
vec4 mat(vec2 p){vec3 c=wood(p*vec2(.55,.5)+${i}.7,hex(${a}),hex(${b}));c=mix(c,hex(${a})*1.15,smoothstep(.075,.02,ed(p))*.4);return vec4(c,.42);}`, { depth: 1.1 }), 200, 200, { q: 82 });
await art('word-guess/slot.webp', relief(`${ed}
float hgt(vec2 p){return -.045*smoothstep(.012,.05,ed(p))+.0022*n2(p*vec2(5.,95.));}
vec4 mat(vec2 p){vec3 c=wood(p*vec2(.55,.5)+5.,hex(0x6d4326),hex(0x3f2413));return vec4(c*(1.-.45*smoothstep(.01,.06,ed(p))),.2);}`, { depth: 1.2 }), 200, 200, { q: 78 });
await art('word-guess/cloth.webp', relief(`float w(vec2 p){vec2 q=p*96.;float a=.5+.5*sin(q.x*6.28318),b=.5+.5*sin(q.y*6.28318);float c=mod(floor(q.x)+floor(q.y),2.);return mix(a,b,c);}
float hgt(vec2 p){return .0045*w(p)+.002*np(p*vec2(200.,40.),vec2(200.,40.));}vec4 mat(vec2 p){vec3 c=mix(hex(0x123a4c),hex(0x24607a),w(p)*.6+.4*np(p*vec2(30.,192.),vec2(30.,192.)));c*=.9+.2*np(p*vec2(8.),vec2(8.));return vec4(c,.05);}`, { shadow: 0 }), 480, 480, { q: 66 });
await art('juice-sort/wall.webp', relief(`vec2 g(vec2 p){p*=vec2(9.,9.);return p;}float ed(vec2 p){vec2 f=abs(fract(g(p))-.5);return .5-max(f.x,f.y);}
float hgt(vec2 p){vec2 id=floor(g(p));return .010*(1.-exp(-max(ed(p)-.02,0.)*26.))+.004*fb2(p*7.+id*1.7);}
vec4 mat(vec2 p){vec2 id=floor(g(p));float k=mod(id.x+id.y,2.);vec3 c=mix(hex(0xfff6dc),hex(0xfdeab8),k);c*=.93+.1*h1(id+3.);c=mix(hex(0xcdb98d),c,smoothstep(.015,.03,ed(p)));return vec4(c,.62*smoothstep(.02,.04,ed(p)));}`, { shadow: 0, depth: 1.2, amb: 0.8 }), 1000, 1000, { q: 72 });
await art('juice-sort/shelf.webp', relief(`float hgt(vec2 p){return .010*smoothstep(0.,.10,p.y)-.02*smoothstep(.86,1.,p.y)+.004*n2(p*vec2(3.,60.));}
vec4 mat(vec2 p){vec3 c=wood(p*vec2(.35,.5)+2.,hex(0xb56d35),hex(0x6d3413));c*=mix(1.25,.72,smoothstep(.05,1.,p.y));return vec4(c,.3);}`, { shadow: 0 }), 1600, 90, { q: 74 });
await close();
