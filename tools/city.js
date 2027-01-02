// The city on the first screen: one building per branch, one floor per sample, and the Nile in front. Plain WebGL2, no library.
// Labels are ordinary links placed over the roofs, so everything works by keyboard and without WebGL.
(function(){
  var box=document.getElementById('cityb'),cv=document.getElementById('city'),pz=document.getElementById('pz');if(!box||!cv)return;
  var g=null;try{g=cv.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true})}catch(e){}
  if(!g)return;
  var root=document.documentElement,calm=matchMedia('(prefers-reduced-motion: reduce)').matches,tiles=[].slice.call(box.querySelectorAll('.tile')),N=tiles.length,
      FL=.205,SX=2.75,SZ=3.1,cols=7,rows=3,shore=6,clock=0,SAIL=[],B=[],hot=-1,mix=0,rise=calm?1:0,t0=0,last=0,seen=true,moving=!calm,day=root.getAttribute('data-theme')==='day',raf=0,cam={yaw:.34,pitch:.47,dist:20},vel=0,shOld='',VP,EYE;
  var VS='#version 300 es\nin vec3 p,n,c;in vec2 u,m;uniform mat4 vp,lp;uniform float rise;out vec3 N,C,W;out vec2 T;flat out vec2 M;out vec4 L;void main(){vec3 q=p;if(m.y>=0.){float k=clamp(rise*2.2-m.y*.055,0.,1.);k=1.-pow(1.-k,3.);q.y=.06+(q.y-.06)*max(k,.001);}N=n;C=c;W=q;T=u;M=m;L=lp*vec4(q,1.);gl_Position=vp*vec4(q,1.);}',
  FS='#version 300 es\nprecision highp float;precision highp sampler2DShadow;in vec3 N,C,W;in vec2 T;flat in vec2 M;in vec4 L;uniform sampler2DShadow sh;uniform vec3 sun,eye,fog;uniform float day,hot,mixh,rad,time,shore;out vec4 o;float H(vec2 a){return fract(sin(dot(a,vec2(41.3,289.1)))*43758.5);}\nvoid main(){vec3 n=normalize(N),v=normalize(eye-W);float s=1.;vec3 q=L.xyz/L.w*.5+.5;if(q.z<1.&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){s=0.;vec2 t=1./vec2(textureSize(sh,0));for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=texture(sh,vec3(q.xy+vec2(x,y)*t*1.3,q.z-.0022));s/=9.;}\nfloat d=max(dot(n,sun),0.)*s;vec3 sky=mix(vec3(.10,.135,.19),vec3(.62,.74,.86),day),gnd=mix(vec3(.10,.07,.05),vec3(.55,.5,.43),day);vec3 a=mix(gnd,sky,n.y*.5+.5);vec3 key=mix(vec3(.30,.36,.46),vec3(1.05,.97,.84),day);vec3 col=C*(a+key*d);float al=1.;bool on=abs(M.y-hot)<.5;\nif(M.x>5.5){float w1=sin(W.x*3.1+time*.9+sin(W.z*2.3)*1.4)*.5+.5,w2=sin(W.z*9.+sin(W.x*1.7+time*.5)*2.-time*.7)*.5+.5,g1=pow(w1*w2,2.5);vec3 deep=mix(vec3(.012,.030,.045),vec3(.16,.36,.44),day),top=mix(vec3(.045,.085,.11),vec3(.50,.68,.72),day);col=mix(deep,top,g1*.75+.12);float near=exp(-(W.z-shore)*.95),col1=pow(max(0.,sin(W.x*2.285+.55)),10.);col+=(1.-day)*vec3(1.,.55,.2)*near*(.16+col1*.9)*(.35+.65*w2);float rr=length(vec2(W.x,W.z*.9));al=(1.-smoothstep(rad*.62,rad*1.05,rr))*(1.-smoothstep(shore+3.4,shore+5.2,W.z));o=vec4(pow(min(col,1.),vec3(1./2.2))*al,al);return;}\nif(M.x>4.5){float r=length(T);float k=pow(max(0.,1.-r),2.2);o=vec4(C*k*(1.-day),0.);return;}\nif(M.x>.5&&M.x<1.5){vec2 c=floor(T),f=fract(T),w=max(fwidth(T),vec2(1e-4));vec2 e=smoothstep(vec2(.17,.24)-w,vec2(.17,.24)+w,f)*(1.-smoothstep(vec2(.83,.84)-w,vec2(.83,.84)+w,f));float far=clamp((max(w.x,w.y)-.35)*2.,0.,1.);float k=mix(e.x*e.y,.40,far),r=H(c+M.y*7.7),lit=step(r,mix(.44,.10,day)+(on?mixh:0.));vec3 warm=mix(vec3(1.,.62,.26),vec3(1.,.83,.56),H(c*1.7+M.y));float fr=pow(1.-max(dot(n,v),0.),3.);vec3 gl=mix(vec3(.035,.05,.07)+sky*fr*.9,mix(vec3(.10,.17,.23),vec3(.50,.66,.80),clamp(.25+fr+H(c+3.)*.25,0.,1.)),day);vec3 em=warm*mix(1.05,.85,day)*(.55+.45*H(c*2.3))*(.75+.5*f.y);col=mix(col,mix(gl,em,lit),k);}\nif(M.x>1.5&&M.x<2.5){col=mix(C*(.72+.38*max(dot(n,normalize(vec3(.3,.8,.5))),0.)+(on?.25*mixh:0.)),C*(a+key*d)*1.05,day);}\nfloat r=length(W.xz);if(M.x>2.5&&M.x<3.5)al=1.-smoothstep(rad*.58,rad,r);col=mix(col,fog,smoothstep(rad*.75,rad*1.9,length(eye-W)-rad*.55)*.5);o=vec4(pow(min(col,1.),vec3(1./2.2))*al,al);}',
  DV='#version 300 es\nin vec3 p;in vec2 m;uniform mat4 lp;uniform float rise;void main(){vec3 q=p;if(m.y>=0.){float k=clamp(rise*2.2-m.y*.055,0.,1.);k=1.-pow(1.-k,3.);q.y=.06+(q.y-.06)*max(k,.001);}gl_Position=lp*vec4(q,1.);}',DF='#version 300 es\nprecision mediump float;out vec4 o;void main(){o=vec4(1.);}',
  PV='#version 300 es\nin vec3 p,c;in vec2 m;uniform mat4 vp;uniform float px,rise;out vec3 C;void main(){vec3 q=p;if(m.y>=0.){float k=clamp(rise*2.2-m.y*.055,0.,1.);k=1.-pow(1.-k,3.);q.y=.06+(q.y-.06)*k;}gl_Position=vp*vec4(q,1.);gl_PointSize=m.x*px/gl_Position.w;C=c;}',PF='#version 300 es\nprecision mediump float;in vec3 C;uniform float day;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;float k=pow(max(0.,1.-r),2.6);o=vec4(C*k*(1.-day*.92),0.);}';
  function prog(v,f){var p=g.createProgram();[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]].forEach(function(x){var s=g.createShader(x[0]);g.shaderSource(s,x[1]);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(s));g.attachShader(p,s)});['p','n','c','u','m'].forEach(function(a,i){g.bindAttribLocation(p,i,a)});g.linkProgram(p);var U={};return function(k){return k===undefined?p:(k in U?U[k]:(U[k]=g.getUniformLocation(p,k)))}}
  var P,D,Q;try{P=prog(VS,FS);D=prog(DV,DF);Q=prog(PV,PF)}catch(e){return}
  function sub(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]]}function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}function X(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}function nr(a){var l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]}
  function mul(a,b){var o=new Float32Array(16);for(var i=0;i<4;i++)for(var j=0;j<4;j++){var s=0;for(var k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o}
  function look(e,c){var z=nr(sub(e,c)),x=nr(X([0,1,0],z)),y=X(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1])}
  function rgb(h){return[1,3,5].map(function(i){return Math.pow(parseInt(h.substr(i,2),16)/255,2.2)})}

  /* mesh: position, normal, colour, window grid, kind and building */
  var V=[],ST=13;
  function vx(p,n,c,u,k,id){V.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],u[0],u[1],k,id)}
  function quad(a,b,c,d,n,col,k,id,uw,vh){n=n||nr(X(sub(b,a),sub(c,a)));uw=uw||0;vh=vh||0;var t=[[0,0],[uw,0],[uw,vh],[0,vh]];vx(a,n,col,t[0],k,id);vx(b,n,col,t[1],k,id);vx(c,n,col,t[2],k,id);vx(a,n,col,t[0],k,id);vx(c,n,col,t[2],k,id);vx(d,n,col,t[3],k,id)}
  function cube(x,y,z,w,h,d,col,k,id,fl){var a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,t=y+h,uw=fl?Math.max(2,Math.round(w*3.1)):0,ud=fl?Math.max(2,Math.round(d*3.1)):0;fl=fl||0;
    quad([a,y,e],[b,y,e],[b,t,e],[a,t,e],0,col,k,id,uw,fl);quad([b,y,c],[a,y,c],[a,t,c],[b,t,c],0,col,k,id,uw,fl);quad([b,y,e],[b,y,c],[b,t,c],[b,t,e],0,col,k,id,ud,fl);quad([a,y,c],[a,y,e],[a,t,e],[a,t,c],0,col,k,id,ud,fl);quad([a,t,e],[b,t,e],[b,t,c],[a,t,c],0,col,k===1?0:k,id)}
  function tube(x,y,z,r,h,col,k,id,fl,s,r2){s=s||20;r2=r2===undefined?r:r2;var u=fl?Math.round(r*6.283*3.1/s)||1:0;for(var i=0;i<s;i++){var a=i/s*6.28319,b=(i+1)/s*6.28319,A=[Math.cos(a),0,Math.sin(a)],C=[Math.cos(b),0,Math.sin(b)],p=[x+A[0]*r,y,z+A[2]*r],q=[x+C[0]*r,y,z+C[2]*r],P2=[x+A[0]*r2,y+h,z+A[2]*r2],Q2=[x+C[0]*r2,y+h,z+C[2]*r2];
      if(fl)quad(q,p,P2,Q2,0,col,k,id,u,fl);else{[[q,C],[p,A],[P2,A],[q,C],[P2,A],[Q2,C]].forEach(function(e){vx(e[0],e[1],col,[0,0],k,id)})}
      var up=[0,1,0],o=[x,y+h,z];vx(o,up,col,[0,0],k===1?0:k,id);vx(Q2,up,col,[0,0],k===1?0:k,id);vx(P2,up,col,[0,0],k===1?0:k,id)}}
  function rod(a,b,r,col,k,id){var d=nr(sub(b,a)),u=nr(X(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),w=X(d,u),s=8;for(var i=0;i<s;i++){var f=function(t){return[u[0]*Math.cos(t)+w[0]*Math.sin(t),u[1]*Math.cos(t)+w[1]*Math.sin(t),u[2]*Math.cos(t)+w[2]*Math.sin(t)]},m=f(i/s*6.28319),n=f((i+1)/s*6.28319),at=function(o,v){return[o[0]+v[0]*r,o[1]+v[1]*r,o[2]+v[2]*r]};[[at(a,m),m],[at(a,n),n],[at(b,n),n],[at(a,m),m],[at(b,n),n],[at(b,m),m]].forEach(function(e){vx(e[0],e[1],col,[0,0],k,id)})}}
  function ball(x,y,z,r,col,k,id,s,sq){s=s||12;sq=sq||1;function n(i,j){var a=i/s*Math.PI,b=j/s*6.28319;return[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)]}function at(m){return[x+m[0]*r,y+m[1]*r*sq,z+m[2]*r]}for(var i=0;i<s;i++)for(var j=0;j<s;j++){var a=n(i,j),b=n(i,j+1),c=n(i+1,j+1),d=n(i+1,j);[a,b,c,a,c,d].forEach(function(m){vx(at(m),m,col,[0,0],k,id)})}}
  function ring(x,y,z,r,t,from,to,col,id,flat){var s=18,p=null;for(var i=0;i<=s;i++){var a=from+(to-from)*i/s,q=flat?[x+Math.cos(a)*r,y,z+Math.sin(a)*r]:[x+Math.cos(a)*r,y+Math.sin(a)*r,z];if(p)rod(p,q,t,col,2,id);p=q}}

  /* what stands on each roof tells you what the branch is */
  function crown(t,x,y,z,id){var c=rgb(day?'#9fbf1e':'#d6f25f'),k=rgb('#1a1f16'),w=rgb(day?'#ffffff':'#f3f6e6');function b(a,h,e,w1,h1,d1,q){cube(x+a,y+h,z+e,w1,h1,d1,q||c,2,id)}
    ({system:function(){b(0,.06,0,1,.68,.1);b(0,.16,.06,.86,.1,.02,k);b(-.3,.32,.06,.24,.32,.02,k);b(.15,.32,.06,.54,.32,.02,k)},
      site:function(){ball(x,y+.5,z,.38,c,2,id,16);ring(x,y+.5,z,.52,.025,0,6.283,w,id,true);rod([x,y,z],[x,y+.14,z],.05,w,2,id)},
      app:function(){b(0,.02,0,.5,.92,.1);b(0,.14,.06,.4,.66,.02,k);b(0,.06,.06,.1,.05,.02,k)},
      sec:function(){b(0,.02,0,.74,.52,.26);ring(x,y+.52,z,.23,.06,0,3.1416,c,id);b(0,.2,.14,.1,.18,.02,k)},
      db:function(){[0,.27,.54].forEach(function(h){tube(x,y+h,z,.42,.2,c,2,id)})},
      auto:function(){[[0,.44,.16],[.08,.3,.34],[-.06,.02,.16]].forEach(function(q,i){var p=[[.14,.92],[-.2,.44],[.06,.44],[-.1,.02]];if(i<3)rod([x+p[i][0],y+p[i][1],z],[x+p[i+1][0],y+p[i+1][1],z],.085,c,2,id)})},
      tool:function(){tube(x,y+.24,z,.15,.66,c,2,id,0,6);tube(x,y+.02,z,.02,.22,w,2,id,0,6,.15);tube(x,y+.9,z,.15,.09,k,2,id,0,6)},
      learn:function(){tube(x,y+.1,z,.28,.26,c,2,id,0,16,.3);cube(x,y+.36,z,.92,.07,.92,c,2,id);rod([x,y+.44,z],[x+.4,y+.44,z+.4],.02,w,2,id);rod([x+.4,y+.44,z+.4],[x+.4,y+.14,z+.4],.03,w,2,id)},
      screen:function(){b(0,.26,0,1.04,.62,.08);b(0,.32,.05,.92,.5,.02,k);b(0,0,0,.1,.28,.08);b(-.2,.44,.065,.34,.07,.01);b(-.08,.6,.065,.58,.07,.01)},
      game:function(){b(0,.02,0,.74,.16,.56);rod([x-.12,y+.16,z],[x-.18,y+.64,z],.05,w,2,id);ball(x-.18,y+.72,z,.17,c,2,id);ball(x+.2,y+.2,z+.06,.09,w,2,id,8)},
      calc:function(){b(0,.02,0,.66,.92,.12);b(0,.66,.07,.52,.18,.02,k);for(var i=0;i<9;i++)b(-.17+(i%3)*.17,.12+Math.floor(i/3)*.17,.07,.11,.11,.03,k)},
      store:function(){b(0,.02,0,.72,.62,.36);ring(x,y+.62,z,.19,.035,0,3.1416,w,id)},
      ai:function(){var a=[[0,.86,0],[-.38,.48,0],[.38,.48,0],[-.2,.1,0],[.22,.1,0],[0,.48,.1]];[[0,1],[0,2],[0,5],[1,3],[2,4],[5,3],[5,4],[1,5],[2,5]].forEach(function(e){var p=a[e[0]],q=a[e[1]];rod([x+p[0],y+p[1],z+p[2]],[x+q[0],y+q[1],z+q[2]],.025,w,2,id)});a.forEach(function(p){ball(x+p[0],y+p[1],z+p[2],.11,c,2,id,10)})},
      agri:function(){rod([x,y,z],[x,y+.5,z],.05,w,2,id);ball(x-.2,y+.56,z,.24,c,2,id,12,.55);ball(x+.22,y+.72,z,.28,c,2,id,12,.55)},
      media:function(){b(0,.06,0,.86,.56,.3);b(-.16,.62,0,.3,.1,.2);tube(x,y+.34,z,.01,.01,k,2,id);ring(x+.05,y+.34,z+.18,.17,.05,0,6.283,w,id);ball(x+.05,y+.34,z+.15,.12,k,2,id,10)},
      doc:function(){b(0,.02,0,.64,.92,.06,w);[.7,.54,.38,.22].forEach(function(h,i){b(i===3?.1:0,h,.04,i===3?.26:.46,.06,.02)})},
      map:function(){ball(x,y+.68,z,.28,c,2,id,16);tube(x,y+.02,z,.015,.5,c,2,id,0,14,.22);ball(x,y+.7,z+.2,.12,k,2,id,10)},
      dash:function(){b(-.3,.02,0,.22,.36,.22);b(0,.02,0,.22,.62,.22);b(.3,.02,0,.22,.92,.22)},
      three:function(){var s=.36,p=function(a,h,e){var q=.62,u=a*Math.cos(q)+e*Math.sin(q),v=-a*Math.sin(q)+e*Math.cos(q);return[x+u*s,y+.52+h*s,z+v*s]};for(var i=0;i<4;i++){var q=[[-1,-1],[1,-1],[1,1],[-1,1]],a=q[i],e=q[(i+1)%4];rod(p(a[0],-1,a[1]),p(e[0],-1,e[1]),.04,c,2,id);rod(p(a[0],1,a[1]),p(e[0],1,e[1]),.04,c,2,id);rod(p(a[0],-1,a[1]),p(a[0],1,a[1]),.04,c,2,id)}ball(x,y+.52,z,.15,w,2,id,10)},
      widget:function(){b(-.2,.02,0,.38,.38,.2);b(.22,.02,0,.38,.38,.2);b(-.2,.44,0,.38,.38,.2);b(.24,.5,0,.1,.38,.14,w);b(.24,.64,0,.38,.1,.14,w)},
      iot:function(){b(0,.1,0,.5,.5,.2);b(0,.22,.11,.24,.26,.02,k);[-.15,0,.15].forEach(function(q){b(q,0,0,.05,.12,.06,w);b(q,.58,0,.05,.12,.06,w)});ring(x,y+.62,z,.34,.03,.7,2.44,w,id);ring(x,y+.62,z,.48,.03,.8,2.34,w,id)},
      sim:function(){for(var i=0;i<18;i++){var q=function(n){return[x-.54+n*.06,y+.5+Math.sin(n*.7)*.3,z]};rod(q(i),q(i+1),.065,c,2,id)}rod([x-.56,y+.06,z],[x+.56,y+.06,z],.03,w,2,id);rod([x-.56,y+.06,z],[x-.56,y+.94,z],.03,w,2,id)},
      tour:function(){tube(x-.16,y+.02,z,.56,.78,c,2,id,0,4,.01);tube(x+.42,y+.02,z+.18,.3,.42,w,2,id,0,4,.01)},
      hr:function(){ball(x-.16,y+.66,z,.19,c,2,id,12);tube(x-.16,y+.02,z,.32,.44,c,2,id,0,14,.14);ball(x+.32,y+.54,z+.1,.14,w,2,id,10);tube(x+.32,y+.02,z+.1,.23,.36,w,2,id,0,12,.1)},
      dev:function(){rod([x-.22,y+.84,z],[x-.54,y+.48,z],.07,c,2,id);rod([x-.54,y+.48,z],[x-.22,y+.12,z],.07,c,2,id);rod([x+.22,y+.84,z],[x+.54,y+.48,z],.07,c,2,id);rod([x+.54,y+.48,z],[x+.22,y+.12,z],.07,c,2,id);rod([x+.1,y+.92,z],[x-.1,y+.04,z],.05,w,2,id)},
      art:function(){[0,.7854].forEach(function(o,n){for(var i=0;i<4;i++){var a=o+i*1.5708,e=a+1.5708;rod([x+Math.cos(a)*.48,y+.52+Math.sin(a)*.48,z+n*.05],[x+Math.cos(e)*.48,y+.52+Math.sin(e)*.48,z+n*.05],.055,n?w:c,2,id)}});ball(x,y+.52,z+.03,.13,c,2,id,10)},
      odoo:function(){ring(x-.24,y+.42,z,.26,.085,0,6.283,c,id);ring(x+.3,y+.7,z+.02,.19,.07,0,6.283,w,id);ring(x+.3,y+.2,z+.02,.15,.06,0,6.283,c,id)},
      jobs:function(){b(0,.06,0,1,.5,.5,w);b(0,.56,0,1.040,.12,.54,c);b(0,.7,0,.4,.1,.12,w)},
      rights:function(){b(0,.02,0,.6,.94,.08,w);[.74,.58,.42].forEach(function(h){b(0,h,.05,.42,.06,.02,k)});b(.2,.1,.1,.4,.24,.06)},
      home:function(){b(0,.02,0,.74,.46,.56,w);rod([x-.54,y+.46,z],[x,y+.96,z],.09,c,2,id);rod([x+.54,y+.46,z],[x,y+.96,z],.09,c,2,id);b(0,.02,.29,.18,.3,.02,k)},
      care:function(){ball(x-.19,y+.64,z,.25,c,2,id,14);ball(x+.19,y+.64,z,.25,c,2,id,14);rod([x-.35,y+.5,z],[x,y+.1,z],.13,c,2,id);rod([x+.35,y+.5,z],[x,y+.1,z],.13,c,2,id);ball(x,y+.44,z,.24,c,2,id,12)},
      stack:function(){[0,.3,.6].forEach(function(h,i){b(i%2?.07:-.07,h+.02,i%2?-.05:.05,.82,.2,.6,i===1?w:c)})},
      access:function(){ball(x,y+.86,z,.13,c,2,id,12);rod([x-.36,y+.64,z],[x+.36,y+.64,z],.06,c,2,id);rod([x,y+.66,z],[x,y+.36,z],.09,c,2,id);rod([x,y+.38,z],[x-.2,y+.02,z],.06,c,2,id);rod([x,y+.38,z],[x+.2,y+.02,z],.06,c,2,id)}}[t]||function(){b(0,.02,0,.5,.5,.5)})();}

  var vao=g.createVertexArray(),buf=g.createBuffer(),n0=0,n1=0,pv=g.createVertexArray(),pb=g.createBuffer(),cvA=g.createVertexArray(),cb=g.createBuffer(),PT=[],ptn=0,carn=0,CARS=[];
  [[vao,buf],[pv,pb],[cvA,cb]].forEach(function(x){g.bindVertexArray(x[0]);g.bindBuffer(g.ARRAY_BUFFER,x[1]);[[0,3,0],[1,3,3],[2,3,6],[3,2,9],[4,2,11]].forEach(function(a){g.enableVertexAttribArray(a[0]);g.vertexAttribPointer(a[0],a[1],g.FLOAT,false,ST*4,a[2]*4)})});
  var SZM=2048,tex=g.createTexture(),fb=g.createFramebuffer();g.bindTexture(g.TEXTURE_2D,tex);g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,SZM,SZM);[[g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]].forEach(function(x){g.texParameteri(g.TEXTURE_2D,x[0],x[1])});
  g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,tex,0);g.drawBuffers([g.NONE]);g.bindFramebuffer(g.FRAMEBUFFER,null);
  function pt(x,y,z,s,c,id){PT.push(x,y,z,0,1,0,c[0],c[1],c[2],0,0,s,id)}
  var rad=14,F2=.25,TG=[0,1.5,0],CX=0,CY=.02;
  /* below 1000px the city is three long streets, wider than the screen: a drag walks along them. A desktop sees all of it at once */
  function per(w){return w<1000?Math.ceil(N/3):7}
  var tall=false,pan=0,goal=null,end=0,ppu=43,side=0,go1=document.getElementById('cgo1'),go2=document.getElementById('cgo2');
  function walk(x){pan=Math.min(end,Math.max(-end,x));[go1,go2].forEach(function(b,i){if(b)b.disabled=side*pan*(i?-1:1)>=end-.05})}
  function walkTo(x){x=Math.min(end,Math.max(-end,x));if(calm)walk(x);else goal=x;ask()}
  function build(){
    var w=box.clientWidth;tall=w<1000;cols=per(w);FL=tall?.165:.205;rows=Math.ceil(N/cols);V=[];PT=[];B=[];var dir=root.dir==='rtl'?1:-1,wall=(day?['#e9dfcd','#d9d3c7','#cfd6d8','#e2cdb8','#c9cfc4']:['#3d4852','#4a4f55','#55504a','#3a4440','#4f5660']).map(rgb),lamp=[1,.66,.3],lime=[.55,.72,.12],pave=rgb(day?'#cbc5b8':'#2b2f33'),road=rgb(day?'#8d9196':'#16191c'),line=rgb(day?'#e8e6df':'#5a5d5c'),tree=rgb(day?'#6f9350':'#24351f');
    rad=Math.max(cols*SX,rows*SZ)*(tall?1.3:.98);
    if(tall){var vis=Math.max(3.05,w/118);ppu=w/(vis*SX);end=Math.max(0,(cols-vis)/2*SX+.25);if(side!==dir){side=dir;goal=null;walk(dir*end);if(!calm){pan=dir*(end-3.2);goal=dir*end}}else walk(pan)}else{side=0;pan=0;goal=null}
    quad([-rad,0,rad],[rad,0,rad],[rad,0,-rad],[-rad,0,-rad],[0,1,0],road,3,-1);
    var X0=function(c){return dir*((cols-1)/2-c)*SX},Z0=function(r){return(r-(rows-1)/2)*SZ};
    /* the Nile runs past the front street, with a corniche, palms and feluccas */
    shore=rows*SZ/2+.62;rad=Math.max(rad,shore+5);var bank=rgb(day?'#d8cdb6':'#33302a'),trunk=rgb(day?'#7a5a3c':'#3f3022'),leaf=rgb(day?'#5f8a45':'#2c4528');
    quad([-rad*1.1,.012,shore+5.6],[rad*1.1,.012,shore+5.6],[rad*1.1,.012,shore],[-rad*1.1,.012,shore],[0,1,0],[0,0,0],6,-1);
    for(var i0=-Math.floor(rad*.62/1.1);i0<=rad*.62/1.1;i0++){cube(i0*1.1,0,shore-.14,1.1,.1,.34,bank,0,-1);if(i0%2===0){cube(i0*1.1,.1,shore-.02,.05,.13,.05,bank,0,-1)}
      if(i0%3===0){var px=i0*1.1+.4,pz=shore-.16,ph=.72+((i0*i0*7)%5)*.07;rod([px,.1,pz],[px+.05,ph,pz],.032,trunk,0,-1);for(var q0=0;q0<7;q0++){var a0=q0*.9,m0=[px+.05+Math.cos(a0)*.2,ph+.08,pz+Math.sin(a0)*.2];rod([px+.05,ph,pz],m0,.022,leaf,0,-1);rod(m0,[px+.05+Math.cos(a0)*.38,ph-.06,pz+Math.sin(a0)*.38],.016,leaf,0,-1)}}}
    SAIL=cols>4?[[-rad*.42,1.5,.16,1,'#f6efdd'],[rad*.1,2.9,.11,1.25,'#f2c9a0'],[rad*.5,1.9,-.13,1.05,'#f6efdd']]:[[-rad*.2,1.4,.12,1,'#f6efdd'],[rad*.25,2.5,-.1,1.15,'#f2c9a0']];
    for(var r=0;r<=rows;r++)for(var i=-Math.ceil(rad/1.1);i<rad/1.1;i++){var z=Z0(r)-SZ/2;quad([i*1.1,.004,z+.018],[i*1.1+.5,.004,z+.018],[i*1.1+.5,.004,z-.018],[i*1.1,.004,z-.018],[0,1,0],line,3,-1)}
    tiles.forEach(function(a,i){var f=+a.dataset.n,c=i%cols,r=Math.floor(i/cols),last=rows-1,left=N-last*cols;if(r===last)c+=(cols-left)/2;var x=X0(c),z=Z0(r),h=f*FL,y=.06,col=wall[(i*3+1)%5],s=i%6,t=a.dataset.go,top=y+h;
      cube(x,0,z,SX-.72,y,SZ-1,pave,0,-1);
      if(s===0)cube(x,y,z,1.42,h,1.42,col,1,i,f);
      else if(s===1){var k=Math.max(2,Math.round(f*.6));cube(x,y,z,1.55,k*FL,1.5,col,1,i,k);cube(x,y+k*FL,z,1.12,(f-k)*FL,1.1,col,1,i,f-k)}
      else if(s===2)tube(x,y,z,.78,h,col,1,i,f,24);
      else if(s===3){cube(x-.4,y,z,.72,h,1.35,col,1,i,f);var k3=Math.max(1,f-2);cube(x+.4,y,z,.72,k3*FL,1.35,col,1,i,k3);cube(x,y,z,.2,Math.max(1,f-3)*FL,1.1,col,0,i)}
      else if(s===4)tube(x,y,z,.84,h,col,1,i,f,8);
      else{cube(x,y,z,1.7,2*FL,1.7,col,1,i,2);cube(x,y+2*FL,z,1.2,(f-2)*FL,1.2,col,1,i,f-2)}
      cube(s===3?x-.4:x,top,z,s===3?.78:s===1?1.18:s===5?1.26:1.1,.05,s===1?1.16:s===5?1.26:1.1,pave,0,i);
      crown(t,s===3?x-.4:x,top+.05,z,i);pt(s===3?x-.4:x,top+.5,z,2.4,lime.map(function(q){return q*.34}),i);
      B.push({x:x,z:z,h:top,w:.85,cx:s===3?x-.4:x});
      [[1,1],[-1,-1]].forEach(function(q){var lx=x+q[0]*(SX/2-.45),lz=z+q[1]*(SZ/2-.6);cube(lx,.06,lz,.03,.62,.03,line,0,-1);cube(lx,.68,lz,.09,.04,.09,day?line:[1,.8,.5],2,-1);pt(lx,.68,lz,1.15,lamp,-1)});
      if(i%2===0){var tx=x-(SX/2-.5),tz=z+SZ/2-.68;rod([tx,.06,tz],[tx,.3,tz],.025,rgb('#4b3a2a'),0,-1);ball(tx,.44,tz,.2,tree,0,-1,8)}});
    n0=V.length/ST;
    tiles.forEach(function(a,i){var b=B[i];[[1,1],[-1,-1]].forEach(function(q){var x=b.x+q[0]*(SX/2-.45),z=b.z+q[1]*(SZ/2-.6),R=1.25,c=[.34,.2,.08];[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]].forEach(function(e){vx([x+e[0]*R,.07,z-e[1]*R],[0,1,0],c,e,5,-1)})})});
    n1=V.length/ST-n0;g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array(V),g.STATIC_DRAW);V=[];
    CARS=[];for(var q=0;q<=rows;q++)[1,-1].forEach(function(d,j){for(var k=0;k<(cols>4?3:2);k++)CARS.push({z:Z0(q)-SZ/2+d*.26,d:d,x:-rad*.7+((k*7.3+q*3.1+j*4.7)%(rad*1.4)),v:.9+((q*3+k*2+j)%4)*.18,c:rgb(['#c8ccd0','#9b3b2e','#2f5d7c','#d9c27a','#3b3f45'][(q*2+k+j)%5])})});
    shOld='';
  }
  function cars(dt){V=[];var L=rad*.72;var keep=PT.length;CARS.forEach(function(c){c.x+=c.d*c.v*dt;if(c.x>L)c.x=-L;if(c.x<-L)c.x=L;cube(c.x,.05,c.z,.36,.09,.17,c.c,0,-1);cube(c.x-c.d*.02,.14,c.z,.19,.07,.145,rgb('#20262b'),0,-1);if(!day){[.055,-.055].forEach(function(o){pt(c.x+c.d*.2,.1,c.z+o,.42,[1,.9,.7],-1);pt(c.x-c.d*.2,.1,c.z+o,.3,[1,.12,.06],-1)})}});
    clock+=dt;SAIL.forEach(function(s){s[0]+=s[2]*dt*(1+.25*Math.sin(clock*.6+s[1]));if(s[0]>rad*.66)s[0]=-rad*.66;if(s[0]<-rad*.66)s[0]=rad*.66;var x=s[0],z=shore+s[1],k=s[3],d=s[2]<0?-1:1,y=.05+Math.sin(clock*1.1+s[1]*3)*.012,hull=rgb(day?'#8a5a34':'#5a3a22'),c=rgb(s[4]).map(function(v){return v*(day?1:.62)}),l=Math.sin(clock*.5+s[1])*.05,up=[0,0,1];
      quad([x-d*.42*k,y+.1,z+.1*k],[x+d*.46*k,y+.15,z+.02],[x+d*.3*k,y,z+.03],[x-d*.34*k,y,z+.07*k],up,hull,0,-1);quad([x-d*.42*k,y+.1,z-.1*k],[x+d*.46*k,y+.15,z+.02],[x-d*.42*k,y+.1,z+.1*k],[x-d*.44*k,y+.1,z],[0,1,0],hull,0,-1);
      rod([x+d*.1*k,y+.05,z],[x+d*.1*k,y+.62*k,z],.014,hull,0,-1);rod([x+d*.34*k,y+.16*k,z+.02],[x-d*.16*k+l,y+1.5*k,z+.02],.012,hull,0,-1);
      var A=[x+d*.34*k,y+.17*k,z+.025],B2=[x-d*.16*k+l,y+1.48*k,z+.025],C2=[x-d*.44*k,y+.24*k,z+.1];[A,B2,C2].forEach(function(p){vx(p,[0,.3,.95],c,[0,0],2,-1)})});
    carn=V.length/ST;g.bindBuffer(g.ARRAY_BUFFER,cb);g.bufferData(g.ARRAY_BUFFER,new Float32Array(V),g.DYNAMIC_DRAW);V=[];g.bindBuffer(g.ARRAY_BUFFER,pb);g.bufferData(g.ARRAY_BUFFER,new Float32Array(PT),g.DYNAMIC_DRAW);ptn=PT.length/ST;PT.length=keep}
  function project(p){var m=VP,w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];return[(1+(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w)/2*box.clientWidth,(1-(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w)/2*box.clientHeight]}
  function paint(dt){
    var r=Math.min(2,devicePixelRatio||1),cw=box.clientWidth,ch=box.clientHeight,w=Math.round(cw*r),h=Math.round(ch*r);if(!w||!h)return;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    var wide=cw>=1000,rtl=root.dir==='rtl',tg=[pan,wide?1.5:1.1,wide?0:.4],asp=w/h,fov=tall?.24:.5,need=cols*SX*.5/(Math.tan(fov/2)*asp*.58);cam.dist=Math.max(19,Math.min(66,need));
    /* phone and tablet: a long lens from high up, near enough to fill the width, so the front street is as easy to read as the back one */
    if(tall)cam.dist=(cw/ppu/2)/(Math.tan(fov/2)*asp)+rows*SZ*.33;
    var pt_=tall?.84:cam.pitch,cp=Math.cos(pt_),yw=(tall?.07:cam.yaw)*(rtl?1:-1);EYE=[tg[0]+Math.sin(yw)*cp*cam.dist,tg[1]+Math.sin(pt_)*cam.dist,tg[2]+Math.cos(yw)*cp*cam.dist];
    var f=1/Math.tan(fov/2),nz=tall?20:.5,fz=tall?cam.dist+80:120,pm=new Float32Array([f/asp,0,0,0,0,f,0,0,0,0,(fz+nz)/(nz-fz),-1,0,0,2*fz*nz/(nz-fz),0]);
    /* the text sits on the start side, so the city is pushed to the other one */
    CX=pm[8]=wide?(rtl?.36:-.36):0;CY=pm[9]=.02;F2=fov/2;TG=tg;VP=mul(pm,look(EYE,tg));
    if(tall){/* the front street stands a fixed way above the bottom edge, whatever the number of rows */var fy=project([pan,0,(rows/2)*SZ])[1];CY=pm[9]=.02+(fy-(ch-84))/ch*-2;VP=mul(pm,look(EYE,tg))}
    var sun=nr(day?[rtl?-.55:.55,.8,.5]:[rtl?-.5:.5,.75,.35]),R=rad*1.02,o=new Float32Array([1/R,0,0,0,0,1/R,0,0,0,0,-2/(R*4),0,0,0,-1,1]),lp=mul(o,look([sun[0]*R*2,sun[1]*R*2,sun[2]*R*2],[0,0,0]));
    g.enable(g.DEPTH_TEST);g.disable(g.BLEND);var key=[rise.toFixed(3),day,rtl,cols].join();
    if(key!==shOld){shOld=key;g.bindVertexArray(vao);g.useProgram(D());g.uniformMatrix4fv(D('lp'),false,lp);g.uniform1f(D('rise'),rise);g.bindTexture(g.TEXTURE_2D,null);g.bindFramebuffer(g.FRAMEBUFFER,fb);g.viewport(0,0,SZM,SZM);g.clear(g.DEPTH_BUFFER_BIT);g.drawArrays(g.TRIANGLES,0,n0);g.bindFramebuffer(g.FRAMEBUFFER,null)}
    cars(dt);g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.bindTexture(g.TEXTURE_2D,tex);g.useProgram(P());
    g.uniformMatrix4fv(P('vp'),false,VP);g.uniformMatrix4fv(P('lp'),false,lp);g.uniform1f(P('rise'),rise);g.uniform3fv(P('sun'),sun);g.uniform3fv(P('eye'),tall?EYE.map(function(v,i){return i?v*rad*1.25/cam.dist:pan}):EYE);g.uniform3fv(P('fog'),rgb(day?'#dfe3e1':'#22272c'));g.uniform1f(P('day'),day?1:0);g.uniform1f(P('hot'),hot);g.uniform1f(P('mixh'),mix);g.uniform1f(P('rad'),rad);g.uniform1f(P('time'),clock);g.uniform1f(P('shore'),shore);
    g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.bindVertexArray(vao);g.drawArrays(g.TRIANGLES,0,n0);g.bindVertexArray(cvA);g.drawArrays(g.TRIANGLES,0,carn);
    if(!day){g.depthMask(false);g.bindVertexArray(vao);g.drawArrays(g.TRIANGLES,n0,n1);g.useProgram(Q());g.uniformMatrix4fv(Q('vp'),false,VP);g.uniform1f(Q('px'),h*f/2);g.uniform1f(Q('rise'),rise);g.uniform1f(Q('day'),0);g.bindVertexArray(pv);g.drawArrays(g.POINTS,0,ptn);g.depthMask(true)}
    place();
  }
  /* labels: above each roof, nudged apart so that none hides another */
  var NEAR=[];for(var nx=-60;nx<=60;nx+=10)for(var ny=-78;ny<=48;ny+=6)NEAR.push([nx,ny]);NEAR.sort(function(a,b){return Math.hypot(a[0],a[1]*1.3)-Math.hypot(b[0],b[1]*1.3)});
  function place(){var W=box.clientWidth,L=B.map(function(b,i){var k=Math.min(1,Math.max(0,rise*2.2-i*.055));k=1-Math.pow(1-k,3);var q=project([b.cx,.06+(b.h+.98)*k,b.z]),el=tiles[i];if(!el._w){el._w=el.offsetWidth;el._h=el.offsetHeight}return{i:i,away:tall&&(q[0]<8||q[0]>W-8),x:Math.min(W-el._w/2-4,Math.max(el._w/2+4,q[0])),y:Math.max(el._h+2,q[1]),w:el._w,h:el._h,o:k}});
    var keep=[];(hot>=0?[L[hot]].concat(L):L).forEach(function(p){if(p.done)return;p.done=1;if(p.away){p.off=true;return}var x0=p.x,y0=p.y,ok=NEAR.some(function(d){p.x=Math.min(W-p.w/2-4,Math.max(p.w/2+4,x0+d[0]));p.y=y0+d[1];return!keep.some(function(q){return Math.abs(p.x-q.x)<(p.w+q.w)/2+5&&Math.abs(p.y-q.y)<(p.h+q.h)/2+3})});if(!ok){p.x=x0;p.y=y0}p.off=p.i!==hot&&!ok;if(!p.off)keep.push(p)});
    L.forEach(function(q){var s=tiles[q.i].style;tiles[q.i].classList.toggle('off',q.off);s.transform='translate('+(q.x-q.w/2).toFixed(1)+'px,'+(q.y-q.h).toFixed(1)+'px)';s.opacity=q.o>.55?1:0})}
  function tick(t){raf=0;var dt=last?Math.min(.05,(t-last)/1000):0;last=t;if(rise<1){if(!t0)t0=t;rise=Math.min(1,(t-t0)/1900)}
    var go=hot>=0?1:0;mix+=(go-mix)*(calm?1:Math.min(1,dt*9));if(goal!==null&&!drag){walk(pan+(goal-pan)*Math.min(1,dt*5.5));if(Math.abs(goal-pan)<.02)goal=null}if(Math.abs(vel)>.0004&&!drag){turn(vel);vel*=.92}else if(!drag)vel=0;
    paint(moving?dt:0);if(seen&&!document.hidden&&(moving||rise<1||Math.abs(go-mix)>.01||vel||goal!==null))ask();else last=0}
  function ask(){if(!raf)raf=requestAnimationFrame(tick)}
  function turn(d){if(tall){walk(pan+d);return}cam.yaw=Math.min(.95,Math.max(-.55,cam.yaw+d))}
  function heat(i){if(i===hot)return;if(i>=0||mix<.02)hot=i;else{hot=-1}tiles.forEach(function(a,k){a.classList.toggle('on',k===i)});cv.style.cursor=i>=0?'pointer':'grab';ask()}
  function hit(e){if(!VP)return -1;var r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=1-(e.clientY-r.top)/r.height*2,f=Math.tan(F2),z=nr(sub(TG,EYE)),u=nr(X(z,[0,1,0])),v=X(u,z),a=r.width/r.height,px=(x+CX)*f*a,py=(y+CY)*f,d=nr([z[0]+u[0]*px+v[0]*py,z[1]+u[1]*px+v[1]*py,z[2]+u[2]*px+v[2]*py]),best=-1,bt=1e9;
    B.forEach(function(b,i){var lo=[b.x-b.w,0,b.z-b.w],hi=[b.x+b.w,b.h+1,b.z+b.w],t1=-1e9,t2=1e9;for(var k=0;k<3;k++){var p=(lo[k]-EYE[k])/d[k],q=(hi[k]-EYE[k])/d[k];t1=Math.max(t1,Math.min(p,q));t2=Math.min(t2,Math.max(p,q))}if(t1<t2&&t1>0&&t1<bt){bt=t1;best=i}});return best}
  var drag=null,moved=0;
  /* a drag may also start on a label; it then moves the city and does not open the link */
  function own(e){return e.target===cv||e.target.closest('.tile')}
  box.addEventListener('dragstart',function(e){e.preventDefault()});
  box.addEventListener('click',function(e){if(moved>=6&&e.target.closest('.tile')&&e.detail){e.preventDefault();e.stopPropagation()}moved=0},true);
  box.addEventListener('pointerdown',function(e){moved=0;if(!own(e))return;drag=[e.clientX];moved=0;vel=0;goal=null;if(e.target===cv)try{cv.setPointerCapture(e.pointerId)}catch(x){}});
  box.addEventListener('pointermove',function(e){if(drag){var d=(e.clientX-drag[0]);drag[0]=e.clientX;moved+=Math.abs(d);vel=tall?-d/ppu:(root.dir==='rtl'?-1:1)*d*.0032;turn(vel);if(moved>5)heat(-1);ask()}else if(e.pointerType==='mouse'&&e.target===cv)heat(hit(e))});
  addEventListener('pointerup',function(e){if(!drag)return;if(moved<6&&e.target===cv){var i=hit(e);if(i>=0)tiles[i].click()}drag=null;if(calm)vel=0;ask()});
  addEventListener('pointercancel',function(){drag=null;ask()});cv.addEventListener('pointerleave',function(){if(!drag)heat(-1)});
  tiles.forEach(function(a,i){['mouseenter','focus'].forEach(function(n){a.addEventListener(n,function(){heat(i)})});['mouseleave','blur'].forEach(function(n){a.addEventListener(n,function(){heat(-1)})})});
  tiles.forEach(function(a,i){a.addEventListener('focus',function(){if(tall&&a.classList.contains('off'))walkTo(B[i].x)})});
  [go1,go2].forEach(function(b,i){if(b)b.addEventListener('click',function(){walkTo((goal===null?pan:goal)+side*(i?-1:1)*(box.clientWidth/ppu-SX*.6))})});
  function again(){tiles.forEach(function(a){a._w=0});build();ask()}
  box.classList.add('on');
  if(pz){pz.hidden=calm;pz.addEventListener('click',function(){moving=!moving;pz.setAttribute('aria-pressed',moving?'false':'true');ask()})}
  new IntersectionObserver(function(e){seen=e[0].isIntersecting;if(seen)ask()}).observe(box);document.addEventListener('visibilitychange',ask);
  var rw=0;new ResizeObserver(function(){var w=box.clientWidth,c=per(w);if(c!==cols||!B.length||(c!==7&&rw!==w))again();else{if(rw!==w)tiles.forEach(function(a){a._w=0});ask()}rw=w}).observe(box);
  document.fonts&&document.fonts.ready.then(function(){tiles.forEach(function(a){a._w=0});ask()});
  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();box.classList.remove('on');tiles.forEach(function(a){a.style.transform=a.style.opacity=''})});
  new MutationObserver(function(){day=root.getAttribute('data-theme')==='day';again()}).observe(root,{attributes:true,attributeFilter:['data-theme','dir','lang']});
})();
