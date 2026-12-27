import { open, close, art, model, relief } from './gl.mjs';
await open();
// the board: a slab of olive wood, grooves cut by hand and nine worn cups
await art('siga/board.webp', relief(`
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float lines(vec2 p){p+=(vec2(n2(p*9.),n2(p*9.+4.))-.5)*.006;vec2 a=vec2(.13),b=vec2(.87);float m=.5,d=9.;d=min(d,seg(p,a,vec2(b.x,a.y)));d=min(d,seg(p,vec2(a.x,b.y),b));d=min(d,seg(p,vec2(a.x,m),vec2(b.x,m)));d=min(d,seg(p,a,vec2(a.x,b.y)));d=min(d,seg(p,vec2(b.x,a.y),b));d=min(d,seg(p,vec2(m,a.y),vec2(m,b.y)));d=min(d,seg(p,a,b));d=min(d,seg(p,vec2(b.x,a.y),vec2(a.x,b.y)));return d;}
float cup(vec2 p){float d=9.;for(int i=0;i<9;i++)d=min(d,length(p-vec2(.13+.37*float(i%3),.13+.37*float(i/3))));return d;}
float edge(vec2 p){vec2 q=abs(p-.5)-.5+.035+.012;return .035-(length(max(q,0.))+min(max(q.x,q.y),0.)+(fb2(p*7.)-.5)*.012);}
float hgt(vec2 p){float h=0.;h-=.012*(1.-smoothstep(.0,.0085,lines(p)))*(.8+.4*n2(p*40.));float c=cup(p);h-=.03*(1.-smoothstep(.0,.058,c))+.004*smoothstep(.07,.058,c)*smoothstep(.05,.058,c)*-1.;h+=.0022*n2(p*vec2(6.,210.))+.0016*fb2(p*vec2(3.,40.));h-=.05*(1.-smoothstep(0.,.03,edge(p)));return h;}
vec4 mat(vec2 p){vec3 c=wood(p*1.25,hex(0xc98a48),hex(0x7a4319));float l=1.-smoothstep(.002,.011,lines(p)),k=1.-smoothstep(.02,.062,cup(p));c=mix(c,hex(0x2c1206),l*.8);c=mix(c,hex(0x4a2410),k*.55);c*=1.-.25*smoothstep(.5,.72,fb2(p*3.3+5.));return vec4(c,.32*(1.-k*.5));}
float alp(vec2 p){return smoothstep(0.,.0025,edge(p)-.002);}`), 1600, 1600, { q: 82 });
await art('siga/sand.webp', relief(`
float hgt(vec2 p){vec2 q=p+vec2(fb2(p*2.2),fb2(p*2.2+8.))*.35;float r=.5+.5*sin((q.y*1.+q.x*.35)*44.);return r*.011*smoothstep(.25,.75,fb2(p*1.6+2.))+fb2(p*5.)*.03+n2(p*430.)*.0016;}
vec4 mat(vec2 p){float g=n2(p*620.),k=n2(p*390.+9.);vec3 c=mix(hex(0xe3b67c),hex(0xcf9a5c),fb2(p*4.));c=mix(c,hex(0x7d5027),step(.9,g)*.5);c=mix(c,hex(0xfbe6c0),step(.93,k)*.6);return vec4(c,.05);}`, { amb: 0.7 }), 1800, 1125, { q: 66 });
const stone = (body) => model(`vec2 map(vec3 p){p.y-=.44;float d=ell(p,vec3(.98,.44,.95))+(fb3(p*1.5+S)-.5)*.13+(n3(p*7.+S)-.5)*.007;return vec2(d,1.);}
vec4 mat(float m,vec3 p,vec3 n){${body}}`, { eye: [0, 9, 0.9], at: [0, 0, 0], size: 1.5, sun: [-0.45, 1.1, -0.4], bump: 0.0016, bf: 60 });
await art('siga/light.webp', stone('float v=abs(fb3(p*2.1+3.)-.5);vec3 c=mix(hex(0xf6ead2),hex(0xd9bd93),fb3(p*1.7));c=mix(c,hex(0xa87848),smoothstep(.035,.0,v)*.55);return vec4(c,.72);').replaceAll('+S', '+2.3'), 420, 420, { q: 88 });
await art('siga/dark.webp', stone('float s=n3(p*34.);vec3 c=mix(hex(0x43261f),hex(0x1d100d),fb3(p*2.4));c=mix(c,hex(0xb0836c),smoothstep(.77,.86,s)*.6);c=mix(c,hex(0x080404),smoothstep(.75,.86,n3(p*27.+5.))*.7);return vec4(c,.8);').replaceAll('+S', '+9.1'), 420, 420, { q: 88 });
await close();
