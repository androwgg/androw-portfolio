// The city on the first screen: one building per branch, one floor per sample. Plain WebGL2, no library.
// Labels are ordinary links placed over the roofs, so everything works by keyboard and without WebGL.
(function(){
  var box=document.getElementById('cityb'),cv=document.getElementById('city'),pz=document.getElementById('pz');if(!box||!cv)return;
  var g=null;try{g=cv.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true})}catch(e){}
  if(!g)return;
  var root=document.documentElement,calm=matchMedia('(prefers-reduced-motion: reduce)').matches,tiles=[].slice.call(box.querySelectorAll('.tile')),N=tiles.length,
      FL=.205,SX=2.75,SZ=3.1,cols=7,rows=3,B=[],hot=-1,mix=0,rise=calm?1:0,t0=0,last=0,seen=true,moving=!calm,day=root.getAttribute('data-theme')==='day',raf=0,cam={yaw:.34,pitch:.47,dist:20},vel=0,shOld='',VP,EYE;
  var VS='#version 300 es\nin vec3 p,n,c;in vec2 u,m;uniform mat4 vp,lp;uniform float rise;out vec3 N,C,W;out vec2 T;flat out vec2 M;out vec4 L;void main(){vec3 q=p;if(m.y>=0.){float k=clamp(rise*2.2-m.y*.055,0.,1.);k=1.-pow(1.-k,3.);q.y=.06+(q.y-.06)*max(k,.001);}N=n;C=c;W=q;T=u;M=m;L=lp*vec4(q,1.);gl_Position=vp*vec4(q,1.);}',
  FS='#version 300 es\nprecision highp float;precision highp sampler2DShadow;in vec3 N,C,W;in vec2 T;flat in vec2 M;in vec4 L;uniform sampler2DShadow sh;uniform vec3 sun,eye,fog;uniform float day,hot,mixh,rad;out vec4 o;float H(vec2 a){return fract(sin(dot(a,vec2(41.3,289.1)))*43758.5);}\nvoid main(){vec3 n=normalize(N),v=normalize(eye-W);float s=1.;vec3 q=L.xyz/L.w*.5+.5;if(q.z<1.&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){s=0.;vec2 t=1./vec2(textureSize(sh,0));for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=texture(sh,vec3(q.xy+vec2(x,y)*t*1.3,q.z-.0022));s/=9.;}\nfloat d=max(dot(n,sun),0.)*s;vec3 sky=mix(vec3(.10,.135,.19),vec3(.62,.74,.86),day),gnd=mix(vec3(.10,.07,.05),vec3(.55,.5,.43),day);vec3 a=mix(gnd,sky,n.y*.5+.5);vec3 key=mix(vec3(.30,.36,.46),vec3(1.05,.97,.84),day);vec3 col=C*(a+key*d);float al=1.;bool on=abs(M.y-hot)<.5;\nif(M.x>4.5){float r=length(T);float k=pow(max(0.,1.-r),2.2);o=vec4(C*k*(1.-day),0.);return;}\nif(M.x>.5&&M.x<1.5){vec2 c=floor(T),f=fract(T),w=max(fwidth(T),vec2(1e-4));vec2 e=smoothstep(vec2(.17,.24)-w,vec2(.17,.24)+w,f)*(1.-smoothstep(vec2(.83,.84)-w,vec2(.83,.84)+w,f));float far=clamp((max(w.x,w.y)-.35)*2.,0.,1.);float k=mix(e.x*e.y,.40,far),r=H(c+M.y*7.7),lit=step(r,mix(.44,.10,day)+(on?mixh:0.));vec3 warm=mix(vec3(1.,.62,.26),vec3(1.,.83,.56),H(c*1.7+M.y));float fr=pow(1.-max(dot(n,v),0.),3.);vec3 gl=mix(vec3(.035,.05,.07)+sky*fr*.9,mix(vec3(.10,.17,.23),vec3(.50,.66,.80),clamp(.25+fr+H(c+3.)*.25,0.,1.)),day);vec3 em=warm*mix(1.05,.85,day)*(.55+.45*H(c*2.3))*(.75+.5*f.y);col=mix(col,mix(gl,em,lit),k);}\nif(M.x>1.5&&M.x<2.5){col=mix(C*(.72+.38*max(dot(n,normalize(vec3(.3,.8,.5))),0.)+(on?.25*mixh:0.)),C*(a+key*d)*1.05,day);}\nfloat r=length(W.xz);if(M.x>2.5&&M.x<3.5)al=1.-smoothstep(rad*.58,rad,r);col=mix(col,fog,smoothstep(rad*.75,rad*1.9,length(eye-W)-rad*.55)*.5);o=vec4(pow(min(col,1.),vec3(1./2.2))*al,al);}',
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
      access:function(){ball(x,y+.86,z,.13,c,2,id,12);rod([x-.36,y+.64,z],[x+.36,y+.64,z],.06,c,2,id);rod([x,y+.66,z],[x,y+.36,z],.09,c,2,id);rod([x,y+.38,z],[x-.2,y+.02,z],.06,c,2,id);rod([x,y+.38,z],[x+.2,y+.02,z],.06,c,2,id)}}[t]||function(){b(0,.02,0,.5,.5,.5)})();}

  var vao=g.createVertexArray(),buf=g.createBuffer(),n0=0,n1=0,pv=g.createVertexArray(),pb=g.createBuffer(),cvA=g.createVertexArray(),cb=g.createBuffer(),PT=[],ptn=0,carn=0,CARS=[];
  [[vao,buf],[pv,pb],[cvA,cb]].forEach(function(x){g.bindVertexArray(x[0]);g.bindBuffer(g.ARRAY_BUFFER,x[1]);[[0,3,0],[1,3,3],[2,3,6],[3,2,9],[4,2,11]].forEach(function(a){g.enableVertexAttribArray(a[0]);g.vertexAttribPointer(a[0],a[1],g.FLOAT,false,ST*4,a[2]*4)})});
  var SZM=2048,tex=g.createTexture(),fb=g.createFramebuffer();g.bindTexture(g.TEXTURE_2D,tex);g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,SZM,SZM);[[g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]].forEach(function(x){g.texParameteri(g.TEXTURE_2D,x[0],x[1])});
  g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,tex,0);g.drawBuffers([g.NONE]);g.bindFramebuffer(g.FRAMEBUFFER,null);
  function pt(x,y,z,s,c,id){PT.push(x,y,z,0,1,0,c[0],c[1],c[2],0,0,s,id)}
  var rad=14;
  function build(){
    var w=box.clientWidth;cols=w<700?4:w<1000?5:7;rows=Math.ceil(N/cols);V=[];PT=[];B=[];var dir=root.dir==='rtl'?1:-1,wall=(day?['#e9dfcd','#d9d3c7','#cfd6d8','#e2cdb8','#c9cfc4']:['#3d4852','#4a4f55','#55504a','#3a4440','#4f5660']).map(rgb),lamp=[1,.66,.3],lime=[.55,.72,.12],pave=rgb(day?'#cbc5b8':'#2b2f33'),road=rgb(day?'#8d9196':'#16191c'),line=rgb(day?'#e8e6df':'#5a5d5c'),tree=rgb(day?'#6f9350':'#24351f');
    rad=Math.max(cols*SX,rows*SZ)*.98;
    quad([-rad,0,rad],[rad,0,rad],[rad,0,-rad],[-rad,0,-rad],[0,1,0],road,3,-1);
    var X0=function(c){return dir*((cols-1)/2-c)*SX},Z0=function(r){return(r-(rows-1)/2)*SZ};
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
    carn=V.length/ST;g.bindBuffer(g.ARRAY_BUFFER,cb);g.bufferData(g.ARRAY_BUFFER,new Float32Array(V),g.DYNAMIC_DRAW);V=[];g.bindBuffer(g.ARRAY_BUFFER,pb);g.bufferData(g.ARRAY_BUFFER,new Float32Array(PT),g.DYNAMIC_DRAW);ptn=PT.length/ST;PT.length=keep}
  function project(p){var m=VP,w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];return[(1+(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w)/2*box.clientWidth,(1-(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w)/2*box.clientHeight]}
  function paint(dt){
    var r=Math.min(2,devicePixelRatio||1),cw=box.clientWidth,ch=box.clientHeight,w=Math.round(cw*r),h=Math.round(ch*r);if(!w||!h)return;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    var wide=cw>=1000,rtl=root.dir==='rtl',tg=[0,wide?1.5:1.1,wide?0:.4],asp=w/h,fov=.5,need=wide?cols*SX*.5/(Math.tan(fov/2)*asp*.6):cols*SX*.6/(Math.tan(fov/2)*asp);cam.dist=Math.max(wide?19:20,Math.min(60,need));
    var pt_=cols===4?.86:cols===5?.62:cam.pitch,cp=Math.cos(pt_),yw=(cam.yaw-(cols===4?.24:0))*(rtl?1:-1);EYE=[tg[0]+Math.sin(yw)*cp*cam.dist,tg[1]+Math.sin(pt_)*cam.dist,tg[2]+Math.cos(yw)*cp*cam.dist];
    var f=1/Math.tan(fov/2),nz=.5,fz=120,pm=new Float32Array([f/asp,0,0,0,0,f,0,0,0,0,(fz+nz)/(nz-fz),-1,0,0,2*fz*nz/(nz-fz),0]);
    /* the text sits on the start side, so the city is pushed to the other one */
    pm[8]=wide?(rtl?.36:-.36):0;pm[9]=wide?.02:.02;VP=mul(pm,look(EYE,tg));
    var sun=nr(day?[rtl?-.55:.55,.8,.5]:[rtl?-.5:.5,.75,.35]),R=rad*1.02,o=new Float32Array([1/R,0,0,0,0,1/R,0,0,0,0,-2/(R*4),0,0,0,-1,1]),lp=mul(o,look([sun[0]*R*2,sun[1]*R*2,sun[2]*R*2],[0,0,0]));
    g.enable(g.DEPTH_TEST);g.disable(g.BLEND);var key=[rise.toFixed(3),day,rtl,cols].join();
    if(key!==shOld){shOld=key;g.bindVertexArray(vao);g.useProgram(D());g.uniformMatrix4fv(D('lp'),false,lp);g.uniform1f(D('rise'),rise);g.bindTexture(g.TEXTURE_2D,null);g.bindFramebuffer(g.FRAMEBUFFER,fb);g.viewport(0,0,SZM,SZM);g.clear(g.DEPTH_BUFFER_BIT);g.drawArrays(g.TRIANGLES,0,n0);g.bindFramebuffer(g.FRAMEBUFFER,null)}
    cars(dt);g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.bindTexture(g.TEXTURE_2D,tex);g.useProgram(P());
    g.uniformMatrix4fv(P('vp'),false,VP);g.uniformMatrix4fv(P('lp'),false,lp);g.uniform1f(P('rise'),rise);g.uniform3fv(P('sun'),sun);g.uniform3fv(P('eye'),EYE);g.uniform3fv(P('fog'),rgb(day?'#dfe3e1':'#22272c'));g.uniform1f(P('day'),day?1:0);g.uniform1f(P('hot'),hot);g.uniform1f(P('mixh'),mix);g.uniform1f(P('rad'),rad);
    g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.bindVertexArray(vao);g.drawArrays(g.TRIANGLES,0,n0);g.bindVertexArray(cvA);g.drawArrays(g.TRIANGLES,0,carn);
    if(!day){g.depthMask(false);g.bindVertexArray(vao);g.drawArrays(g.TRIANGLES,n0,n1);g.useProgram(Q());g.uniformMatrix4fv(Q('vp'),false,VP);g.uniform1f(Q('px'),h*f/2);g.uniform1f(Q('rise'),rise);g.uniform1f(Q('day'),0);g.bindVertexArray(pv);g.drawArrays(g.POINTS,0,ptn);g.depthMask(true)}
    place();
  }
  /* labels: above each roof, nudged apart so that none hides another */
  function place(){var W=box.clientWidth,L=B.map(function(b,i){var k=Math.min(1,Math.max(0,rise*2.2-i*.055));k=1-Math.pow(1-k,3);var q=project([b.cx,.06+(b.h+.98)*k,b.z]),el=tiles[i];if(!el._w){el._w=el.offsetWidth;el._h=el.offsetHeight}return{i:i,x:Math.min(W-el._w/2-4,Math.max(el._w/2+4,q[0])),y:Math.max(el._h+2,q[1]),w:el._w,h:el._h,o:k}});
    for(var n=0;n<6;n++)for(var a=0;a<L.length;a++)for(var b=a+1;b<L.length;b++){var p=L[a],q=L[b],dx=(p.w+q.w)/2+3-Math.abs(p.x-q.x),dy=(p.h+q.h)/2+2-Math.abs(p.y-q.y);if(dx>0&&dy>0){if(dx<dy*1.2&&dx<p.w*.4){var s=p.x<q.x?-1:1;p.x+=s*dx/2;q.x-=s*dx/2}else{var u=p.y<=q.y?-1:1;p.y+=u*dy/2;q.y-=u*dy/2}}}
    L.forEach(function(q){var s=tiles[q.i].style;s.transform='translate('+(q.x-q.w/2).toFixed(1)+'px,'+(q.y-q.h).toFixed(1)+'px)';s.opacity=q.o>.55?1:0})}
  function tick(t){raf=0;var dt=last?Math.min(.05,(t-last)/1000):0;last=t;if(rise<1){if(!t0)t0=t;rise=Math.min(1,(t-t0)/1900)}
    var go=hot>=0?1:0;mix+=(go-mix)*(calm?1:Math.min(1,dt*9));if(Math.abs(vel)>.0004&&!drag){turn(vel);vel*=.92}else if(!drag)vel=0;
    paint(moving?dt:0);if(seen&&!document.hidden&&(moving||rise<1||Math.abs(go-mix)>.01||vel))ask();else last=0}
  function ask(){if(!raf)raf=requestAnimationFrame(tick)}
  function turn(d){cam.yaw=Math.min(.95,Math.max(-.55,cam.yaw+d))}
  function heat(i){if(i===hot)return;if(i>=0||mix<.02)hot=i;else{hot=-1}tiles.forEach(function(a,k){a.classList.toggle('on',k===i)});cv.style.cursor=i>=0?'pointer':'grab';ask()}
  function hit(e){if(!VP)return -1;var r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=1-(e.clientY-r.top)/r.height*2,rtl=root.dir==='rtl',wide=box.clientWidth>=1000,f=Math.tan(.25),tg=[0,wide?1.5:1.1,wide?0:.4],z=nr(sub(tg,EYE)),u=nr(X(z,[0,1,0])),v=X(u,z),a=r.width/r.height,ox=wide?(rtl?.36:-.36):0,px=(x+ox)*f*a,py=(y+.02)*f,d=nr([z[0]+u[0]*px+v[0]*py,z[1]+u[1]*px+v[1]*py,z[2]+u[2]*px+v[2]*py]),best=-1,bt=1e9;
    B.forEach(function(b,i){var lo=[b.x-b.w,0,b.z-b.w],hi=[b.x+b.w,b.h+1,b.z+b.w],t1=-1e9,t2=1e9;for(var k=0;k<3;k++){var p=(lo[k]-EYE[k])/d[k],q=(hi[k]-EYE[k])/d[k];t1=Math.max(t1,Math.min(p,q));t2=Math.min(t2,Math.max(p,q))}if(t1<t2&&t1>0&&t1<bt){bt=t1;best=i}});return best}
  var drag=null,moved=0;
  cv.addEventListener('pointerdown',function(e){drag=[e.clientX];moved=0;vel=0;try{cv.setPointerCapture(e.pointerId)}catch(x){}});
  cv.addEventListener('pointermove',function(e){if(drag){var d=(e.clientX-drag[0]);drag[0]=e.clientX;moved+=Math.abs(d);vel=(root.dir==='rtl'?-1:1)*d*.0032;turn(vel);if(moved>5)heat(-1);ask()}else if(e.pointerType==='mouse')heat(hit(e))});
  cv.addEventListener('pointerup',function(e){if(drag&&moved<6){var i=hit(e);if(i>=0)tiles[i].click()}drag=null;if(calm)vel=0;ask()});
  cv.addEventListener('pointercancel',function(){drag=null;ask()});cv.addEventListener('pointerleave',function(){if(!drag)heat(-1)});
  tiles.forEach(function(a,i){['mouseenter','focus'].forEach(function(n){a.addEventListener(n,function(){heat(i)})});['mouseleave','blur'].forEach(function(n){a.addEventListener(n,function(){heat(-1)})})});
  function again(){tiles.forEach(function(a){a._w=0});build();ask()}
  box.classList.add('on');
  if(pz){pz.hidden=calm;pz.addEventListener('click',function(){moving=!moving;pz.setAttribute('aria-pressed',moving?'false':'true');ask()})}
  new IntersectionObserver(function(e){seen=e[0].isIntersecting;if(seen)ask()}).observe(box);document.addEventListener('visibilitychange',ask);
  var rw=0;new ResizeObserver(function(){var w=box.clientWidth,c=w<700?4:w<1000?5:7;if(c!==cols||!B.length)again();else{if(rw!==w)tiles.forEach(function(a){a._w=0});ask()}rw=w}).observe(box);
  document.fonts&&document.fonts.ready.then(function(){tiles.forEach(function(a){a._w=0});ask()});
  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();box.classList.remove('on');tiles.forEach(function(a){a.style.transform=a.style.opacity=''})});
  new MutationObserver(function(){day=root.getAttribute('data-theme')==='day';again()}).observe(root,{attributes:true,attributeFilter:['data-theme','dir','lang']});
})();
