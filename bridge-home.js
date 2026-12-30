/* Presence: a cloud of glowing gas that stands in for a face. No libraries, transparent background.
   var p = Presence(canvas);
   p.state('idle'|'ready'|'listening'|'thinking'|'speaking'|'waiting')
   p.level(0..1)   loudness of whoever is talking. Stop calling it and speaking moves by itself.
   p.mood('calm'|'need'|'#hex')   p.matter('fluid'|'gas'|'cloud'|'storm'|'')   '' lets it change by itself: still water
   while it listens, gas when it talks, cloud then storm while it thinks, and a slow drift between them at rest.
   p.split(1..4)   one body for each thing in hand   p.move(x,y)  its speed across the screen, -1..1 each way   p.pause()  p.play()  p.destroy()
   The canvas is sized by CSS. It rests when the page is hidden and honors reduced motion. */
(function(root){
var VS='attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}';
var HEAD='precision highp float;varying vec2 v;uniform float T,S,L,G,R,W,Z,E;uniform vec2 Y,V;uniform vec4 F;uniform vec3 A,B,C,P0,P1,P2,P3;'+
'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}'+
'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}'+
'const mat2 M=mat2(1.6,1.2,-1.2,1.6);'+
'float f3(vec2 p){float s=.5*n(p);p=M*p;s+=.25*n(p);p=M*p;s+=.125*n(p);return s/.875;}'+
'float f5(vec2 p){float s=.5*n(p);p=M*p;s+=.25*n(p);p=M*p;s+=.125*n(p);p=M*p;s+=.0625*n(p);p=M*p;s+=.0313*n(p);return s/.969;}'+
/* billows: folded noise, round on top the way a cloud is */
'float bl(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*(1.-abs(2.*n(p)-1.));p=M*p;a*=.5;}return s/.94;}'+
'mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}';
/* One cloud, four matters: F = how much is fluid, gas, cloud, storm. Two noise fields bend everything, so one melts into the next. */
var BODY='void main(){float r0=length(v);vec2 p=v/R;'+
/* in flight it leans into the move: a blunt front, and the rest streams out behind and frays */
'float sp=length(V);if(sp>.01){vec2 dr=V/sp,nr=vec2(-dr.y,dr.x);p+=-dr*.36*sp;float al=dot(p,dr),ac=dot(p,nr),bk=max(0.,-al);ac+=sp*bk*.5*(f3(vec2(al*1.6+T*3.,2.))-.5)*2.;'+
'al=al<0.?al*(1.-.62*sp):al*(1.+.5*sp);ac*=1.+sp*(.3+.75*bk);p=dr*al+nr*ac;}'+
'float x0=length(p-P0.xy)/P0.z,x1=length(p-P1.xy)/P1.z,x2=length(p-P2.xy)/P2.z,x3=length(p-P3.xy)/P3.z;'+
'float e0=exp(-9.*x0),e1=exp(-9.*x1),e2=exp(-9.*x2),e3=exp(-9.*x3),es=e0+e1+e2+e3;float r=-log(es+1e-6)/9.;r=max(r,0.)+.55*smoothstep(.93,.5,max(max(e0,e1),max(e2,e3))/(es+1e-6));'+
'vec2 ce=(P0.xy*e0+P1.xy*e1+P2.xy*e2+P3.xy*e3)/(es+1e-6);float sz=(P0.z*e0+P1.z*e1+P2.z*e2+P3.z*e3)/(es+1e-6);'+
'vec2 u=rot(S+W*3.2*max(0.,1.-r))*(p-ce)/sz+ce*3.;'+
'float bend=2.6*F.y+1.1*F.x+1.3*F.z+2.1*F.w;'+
'vec2 q=vec2(f3(u*1.5+vec2(0.,T)),f3(u*1.5+vec2(5.2,1.3-T*.8)));'+
'vec2 w=vec2(f3(u*1.5+q*(2.2-F.x)+vec2(1.7,9.2)+T*.5),f3(u*1.5+q*(2.2-F.x)+vec2(8.3,2.8)-T*.4));'+
'float edge=(q.x-.5)*(.75-.4*F.x)+(w.y-.5)*(.45-.2*F.x)-L*.13;float e=r+edge;vec3 o=vec3(0.);float al=0.;'+
'float fade=smoothstep(1.,.74,r0);float d=f5(u*1.9+w*bend);'+
/* gas */
'float body=smoothstep(.86,.12,e);{float gas=body*smoothstep(.28,.78,d);float fil=body*pow(1.-abs(2.*f5(u*2.3+w*2.1+3.)-1.),7.);'+
'vec3 c=mix(A,B,smoothstep(.3,.7,w.x+(.35-r)*.3));o+=F.y*(c*gas*(1.15+G*1.1)+mix(B,C,.55)*fil*(.5+G*.9+L*.9));}'+
/* fluid: a skin of light, slow bands inside and a wet highlight */
'{float m=smoothstep(.66,.6,e);float rim=exp(-abs(e-.6)*15.);float ca=pow(1.-abs(2.*f3(u*1.7+w*2.4+T*.6)-1.),5.);float deep=smoothstep(.62,.05,e);'+
'vec3 c=mix(A,B,smoothstep(.25,.75,w.x*.7+q.y*.4+(ce.y-p.y)*-.25));float hi=smoothstep(.62,.8,w.y+.22*(p.y-ce.y)+.12*(p.x-ce.x))*m*deep;'+
'o+=F.x*(c*m*(.34+.5*G+.35*deep)+mix(B,C,.35)*rim*(.45+.55*G+.6*L)*step(e,.92)+mix(B,C,.7)*ca*m*(.3+.5*G+.8*L)+C*hi*.55);}'+
/* cloud and storm share billows lit from above; the storm is darker, with lightning inside */
'{float cs=F.z+F.w;if(cs>.004){vec2 k=u*1.25+w*(.8+.5*F.w)+vec2(T*.25,0.);float b=bl(k),b2=bl(k+rot(S)*vec2(-.05,.13));float dn=smoothstep(.8,.25,e+(.62-b)*.75);float li=clamp(.5+(b-b2)*3.6+(p.y-ce.y)*.38/sz,0.,1.35);'+
'vec3 sh=mix(A*.42,A*.12+vec3(.02,.03,.07),F.w/cs);vec3 lt=mix(mix(B,C,.72),mix(A,B,.55),F.w/cs);vec3 c=mix(sh,lt,li*(.35+.65*b));o+=cs*c*dn*(.75+.5*G+.25*L);'+
'float g1=abs(f3(u*2.1+Y+w*1.2)-.5),g2=abs(f3(u*3.4-Y*1.7+w*.8)-.5);float bo=.006/(g1+.0035)+.0028/(g2+.003);float wh=smoothstep(.42,.62,f3(u*1.3+Y*3.));'+
'o+=F.w*Z*(.25+dn)*body*(mix(B,C,.85)*bo*wh*2.6+mix(A,B,.7)*wh*.75*b);}}'+
/* the light in the middle, which the voice drives, and a few sparks */
'float kr=r*r;o+=C*exp(-kr*(9.-5.*L))*(.1+.34*G*(1.-.55*F.w)+1.05*L)*(.5+.75*d);o+=B*exp(-kr*3.4)*(.05+.14*G+.22*L);'+
'vec2 z=u*13.;vec2 i=floor(z);float s=h(i);o+=C*step(.97,s)*smoothstep(.14,0.,length(fract(z)-.5))*body*(1.-F.x)*(.4+.6*sin(T*9.+s*60.))*(.4+G);'+
'o*=1.+.38*L*sin(12.*r-E*2.4+d*3.)*smoothstep(.1,.35,r);o=max(o*fade,0.);o=1.-exp(-o*1.45);gl_FragColor=vec4(o,clamp(max(max(o.r,max(o.g,o.b)),(F.z+F.w)*smoothstep(.75,.3,e)*fade*.55),0.,1.));}';
/* r size, g glow, f flow, s spin, w how tightly it is wound */
var ST={idle:{r:.9,g:.46,f:.24,s:.16,w:.06},ready:{r:.8,g:.55,f:.17,s:.07,w:0},listening:{r:.66,g:.5,f:.08,s:.03,w:0},thinking:{r:.84,g:.58,f:.34,s:1.35,w:.55},speaking:{r:.95,g:.72,f:.32,s:.2,w:.05},waiting:{r:.86,g:.52,f:.18,s:.1,w:0}};
var MOOD={calm:['#2348e8','#38c6ff','#e4fbff'],need:['#e2571c','#ffb531','#fff3cf']};
function hex(c){return [1,3,5].map(function(i){return parseInt(c.substr(i,2),16)/255;});}
function mixc(a,b,t){return a.map(function(x,i){return x+(b[i]-x)*t;});}
function pal(m){if(MOOD[m])return MOOD[m].map(hex);var c=hex(m);return [mixc(c,[.12,.16,.62],.5),c,mixc(c,[1,1,1],.8)];}
var MAT={fluid:[1,0,0,0],gas:[0,1,0,0],cloud:[0,0,1,0],storm:[0,0,0,1]};
var LAY=[[[0,0,1]],[[-.4,.06,.62],[.42,-.08,.58]],[[-.42,-.2,.52],[.43,-.16,.5],[.02,.42,.5]],[[-.42,.32,.45],[.42,.34,.43],[-.4,-.38,.43],[.42,-.36,.45]]];
/* The mind: everything that moves, with no drawing in it, so a 3D scene can use it with Presence.VS and Presence.FS */
function Mind(o){
  o=o||{};var st='idle',since=0,mood=o.mood||'calm',cur={r:o.r||.5,g:0,f:.1,s:.1,w:0},to=pal(mood),fix='',F=(o.from||[0,1,0,0]).slice(),clock=0,heard=0,heardAt=-1e9,parts=1,go=[0,0],seed=o.seed||Math.random()*50,bolt=0,next=1;
  var P=[0,1,2,3].map(function(){return [0,0,.001];});P[0][2]=1;
  var m={T:seed,S:0,L:0,G:0,R:.5,W:0,Z:0,E:0,Y:[0,0],V:[0,0],F:F,col:pal(mood),P:P};
  /* speech with no sound to follow: syllables, words and breaths */
  function talk(t){var syl=Math.pow(Math.abs(Math.sin(t*8.3+1.7*Math.sin(t*2.1))),1.4),word=.55+.45*Math.sin(t*3.1+Math.sin(t*1.3)*2.),br=Math.sin(t*.83+Math.sin(t*.37)*2.);return Math.max(0,(.2+.8*syl*word)*(br<-.82?.08:1));}
  function want(){var t=clock-since;if(fix)return MAT[fix];
    if(st==='listening')return [.85,.15,0,0];if(st==='speaking')return [.12+.1*Math.sin(clock*.5),.88,0,0];
    if(st==='thinking'){var k=Math.max(0,Math.min(1,(t-3)/5));return [0,.2*(1-k),.8*(1-k),k];}
    if(st==='waiting')return [0,.35,.65,0];if(st==='ready'){var b=.5+.5*Math.sin(clock*.35+seed);return [.35+.3*b,.65-.3*b,0,0];}
    var a=(clock*.085+seed)%3,i=Math.floor(a),f=a-i;f=Math.max(0,Math.min(1,(f-.55)/.45));f=f*f*(3-2*f);var l=[MAT.gas,MAT.cloud,MAT.fluid],x=l[i],y=l[(i+1)%3];return x.map(function(v,j){return v+(y[j]-v)*f;});}
  m.state=function(s){if(ST[s]&&s!==st){st=s;since=clock;}};m.now=function(){return st;};
  m.level=function(x){heard=Math.max(0,Math.min(1,+x||0));heardAt=clock;};
  m.mood=function(c){if(c!==mood&&(MOOD[c]||/^#[0-9a-f]{6}$/i.test(c))){mood=c;to=pal(c);}};
  /* how fast it is crossing the screen, each way -1..1 */
  m.move=function(x,y){var n=Math.hypot(x,y),k=n>1?1/n:1;go=[x*k,y*k];};
  m.matter=function(x){fix=MAT[x]?x:'';};m.split=function(k){parts=Math.max(1,Math.min(4,k|0||1));};
  m.step=function(dt,still){
    clock+=dt;var q=ST[st],k=1-Math.exp(-dt*(st==='listening'?6:3.2)),i,j;for(var n in cur)cur[n]+=(q[n]-cur[n])*k;
    var c=1-Math.exp(-dt*2.2);for(i=0;i<3;i++)m.col[i]=mixc(m.col[i],to[i],c);
    var w=want(),kf=1-Math.exp(-dt*(st==='listening'||st==='speaking'?2.6:1.3));for(i=0;i<4;i++)F[i]+=(w[i]-F[i])*kf;
    var ks=1-Math.exp(-dt*1.9);for(i=0;i<4;i++){var g=LAY[parts-1][i],src=LAY[parts-1][0],sway=still||parts<2||!g?0:.045;for(j=0;j<2;j++)P[i][j]+=((g||src)[j]+sway*Math.sin(clock*(.7+i*.13)+i*2+j*1.6)-P[i][j])*ks;P[i][2]+=((g?g[2]:.001)-P[i][2])*ks;}
    var x=st==='speaking'?(clock-heardAt<.4?heard:talk(clock)):st==='listening'?(clock-heardAt<.4?heard*.4:0):st==='waiting'?.12+.12*Math.sin(clock*1.7):0;
    if(still)x*=.45;m.L+=(x-m.L)*(1-Math.exp(-dt*(still?2.5:x>m.L?20:8)));
    /* lightning: soft double flickers inside the cloud, under three a second, none with reduced motion */
    if(F[3]>.25&&!still&&clock>next){bolt=1;next=clock+.9+Math.random()*2.6;m.Y=[Math.random()*30,Math.random()*30];}
    bolt*=Math.exp(-dt*3.4);m.Z=still?.12:.1+.9*bolt;
    if(!still){m.T+=dt*(cur.f*2.2*(1+F[3]*.6-F[0]*.4)+m.L*.35);m.S=(m.S+dt*cur.s*1.3)%(Math.PI*2);}
    var kv=1-Math.exp(-dt*7),sp;for(i=0;i<2;i++)m.V[i]+=((still?0:go[i])-m.V[i])*kv;sp=Math.hypot(m.V[0],m.V[1]);if(!still){m.E=(m.E+dt*4)%628.3;m.T+=dt*sp*.9;}
    m.G=cur.g+.18*sp;m.W=cur.w*(1-.7*sp);m.R=cur.r*(1-.14*sp)*(1+.05*m.L+(still?0:.03*Math.sin(clock*1.25)+.012*Math.sin(clock*2.9)));};
  return m;}
function Presence(cv,o){
  o=o||{};var gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power',preserveDrawingBuffer:!!o.keep});
  var m=Mind(o),last=0,raf=0,on=true,dead=false,U={},cx=null,rm=root.matchMedia&&root.matchMedia('(prefers-reduced-motion: reduce)');
  function build(){
    var sh=function(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(x));return x;};
    var p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,HEAD+BODY));gl.linkProgram(p);gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);var a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    ['T','S','L','G','R','W','Z','E','Y','V','F','A','B','C','P0','P1','P2','P3'].forEach(function(k){U[k]=gl.getUniformLocation(p,k);});}
  try{if(gl)build();}catch(e){if(root.console)console.warn('Presence',e);gl=null;}
  if(!gl){try{cx=cv.getContext('2d');}catch(e){}}
  /* gas is soft, so it is drawn at a modest size and scaled up */
  function fit(){var w=cv.clientWidth||cv.width,d=Math.min(o.max||420,Math.round(w*Math.min(1.5,root.devicePixelRatio||1)));if(d&&(cv.width!==d||cv.height!==d)){cv.width=cv.height=d;}}
  function draw(){
    fit();
    if(!gl){if(!cx)return;var z=cv.width/2,g=cx.createRadialGradient(z,z,0,z,z,z*m.R),s=function(c,a){return 'rgba('+c.map(function(v){return Math.round(v*255);})+','+a+')';};cx.clearRect(0,0,z*2,z*2);g.addColorStop(0,s(m.col[2],.5+.4*m.L));g.addColorStop(.3,s(m.col[1],.45+.3*m.G));g.addColorStop(.7,s(m.col[0],.2));g.addColorStop(1,s(m.col[0],0));cx.fillStyle=g;cx.fillRect(0,0,z*2,z*2);return;}
    if(gl.isContextLost())return;gl.viewport(0,0,cv.width,cv.height);
    'TSLGRWZE'.split('').forEach(function(k){gl.uniform1f(U[k],m[k]);});gl.uniform2fv(U.Y,m.Y);gl.uniform2fv(U.V,m.V);gl.uniform4fv(U.F,m.F);gl.uniform3fv(U.A,m.col[0]);gl.uniform3fv(U.B,m.col[1]);gl.uniform3fv(U.C,m.col[2]);m.P.forEach(function(p,i){gl.uniform3fv(U['P'+i],p);});gl.drawArrays(gl.TRIANGLES,0,3);}
  function loop(now){raf=0;if(dead||!on||document.hidden)return;var still=!!(rm&&rm.matches),s=m.now(),gap=still?100:s==='speaking'||s==='listening'?32:41;
    if(now-last>=gap-3){var dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;m.step(dt,still);draw();}raf=requestAnimationFrame(loop);}
  function go(){if(!raf&&on&&!dead&&!document.hidden&&!o.manual){last=performance.now()-33;raf=requestAnimationFrame(loop);}}
  function lost(e){e.preventDefault();}function back(){try{build();}catch(e){}go();}
  document.addEventListener('visibilitychange',go);cv.addEventListener('webglcontextlost',lost);cv.addEventListener('webglcontextrestored',back);go();
  return {state:m.state,level:m.level,mood:m.mood,matter:m.matter,split:m.split,move:m.move,pause:function(){on=false;},play:function(){on=true;go();},frame:function(dt){m.step(dt,false);draw();},mind:m,draw:draw,
    destroy:function(){dead=true;document.removeEventListener('visibilitychange',go);cv.removeEventListener('webglcontextlost',lost);cv.removeEventListener('webglcontextrestored',back);if(gl){var x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext();}}};
}
Presence.Mind=Mind;Presence.VS=VS;Presence.FS=HEAD+BODY;Presence.matters=Object.keys(MAT);Presence.states=Object.keys(ST);root.Presence=Presence;
})(window);
/* bridge-home.js: Sam's front page on the Bridge (2026-12-29). Built by build.py from home.js, home.css and presence.js.
   HOLDS NO DATA. Everything on screen is read from Firestore after Sam signs in, and it reads and writes only through what
   already existed: family/latest, family/school, household/school (read), Ava's posted weeks (read), BRIDGE_UI (index.html's
   own day, views and family tabs), BRIDGE_DAY (cups) and map-store.js (answers, closing, points).
   It never touches home.html or nanny.html, which don't load it. If anything here fails, BRIDGE_UI.old() puts the old Bridge back. */
(function(){
'use strict';
const UI=window.BRIDGE_UI;if(!UI||!UI.on)return;
const CSS=":host{all:initial;color-scheme:dark;--bg:#0b1322;--pan:#131f36;--ink:#f1f5ff;--mut:#b3c0da;--line:#2d3d5e;--gold:#ffc233;--cy:#5fe3f4;--hud:#b7a4ff;--disp:Antonio,\"Arial Narrow\",sans-serif}\n*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}\n.root{background:var(--bg);color:var(--ink);font:16px/1.45 Outfit,\"IBM Plex Sans\",system-ui,sans-serif}\nbutton,input,textarea{font:inherit;color:inherit}button{cursor:pointer;border:0;min-height:44px;-webkit-tap-highlight-color:transparent}\n:focus-visible{outline:3px solid #fff;outline-offset:2px}\nh1,h2,h3,p{margin:0}h1,h2{font-family:var(--disp);font-weight:600;letter-spacing:.03em;text-transform:uppercase}\nheader{display:flex;align-items:center;gap:10px 14px;padding:calc(10px + env(safe-area-inset-top,0px)) 16px 0 0}\nh1{background:var(--hud);color:#0b1322;font-size:19px;line-height:1.45;padding:9px 18px 9px 16px;border-radius:0 24px 24px 0}\n#fresh{color:var(--mut);font-size:14px;margin-left:auto;text-align:right}\n#sky{position:relative;height:96px;margin-top:10px;border-top:8px solid var(--hud);border-left:8px solid var(--hud);border-top-left-radius:34px;overflow:hidden;background:radial-gradient(ellipse at 50% 60%,#1b2c50,#0b1322 72%);display:block;width:100%;padding:0;border-right:0;border-bottom:0}\n#sky canvas{position:absolute;inset:0;width:100%;height:100%;display:block}\n#home{min-height:100vh;min-height:100dvh}\nmain,.room{padding:14px 16px 120px;max-width:720px;margin:0 auto}\nh2{font-size:20px;margin:26px 0 10px;display:flex;justify-content:space-between;align-items:baseline;gap:10px}h2:first-child{margin-top:4px}h2 small{font:400 15px Outfit,sans-serif;letter-spacing:0;text-transform:none;color:var(--mut)}\n.lead{font-size:21px;line-height:1.3;font-weight:500;text-wrap:balance}.pack{color:#d5def2;margin-top:6px}\n.chk,.warn{border-radius:14px;background:#3a2c08;padding:10px 14px;margin-top:10px}.chk b{color:var(--gold);display:block}\n.day ol{list-style:none;margin:12px 0 0;padding:0}.day li{display:grid;grid-template-columns:72px minmax(0,1fr) auto;gap:10px;padding:9px 0;border-top:1px solid var(--line);align-items:baseline}\n.day li time{color:var(--mut);font-size:15px;font-variant-numeric:tabular-nums}.day li b{font-weight:600}.day li small{display:block;color:var(--mut);font-size:15px;overflow-wrap:anywhere}.day li em{font-style:normal;font-size:14px;color:var(--cy);font-weight:600}\n.day .past{opacity:.62}.day .on b,.day .nx b{color:var(--cy)}\n.who{border-top:1px solid var(--line);padding-top:4px}\n.tm{display:grid;grid-template-columns:72px minmax(0,1fr);gap:10px;width:100%;background:none;text-align:left;border-top:1px solid var(--line);padding:11px 0;align-items:baseline}.tm b{font-weight:500;font-size:15px;color:var(--cy)}.tm span{color:#d5def2}\n.wkd{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;margin-top:6px}.wkd button{background:var(--pan);border-radius:12px;padding:8px 0;display:grid;gap:1px;justify-items:center}\n.wkd i{font-style:normal;font-size:14px;color:var(--mut)}.wkd b{font:600 19px/1.2 var(--disp)}.wkd span,.wkd u{text-decoration:none;font-size:14px;line-height:1.25;color:#d5def2;max-width:100%;overflow:hidden}.wkd u{color:var(--cy)}\n.wkd [aria-pressed=true]{background:var(--hud)}.wkd [aria-pressed=true] *{color:#0b1322}\n.cups{display:flex;align-items:center;gap:6px;margin-top:16px;background:var(--pan);border-radius:26px;padding:5px}.cups button{background:#22345a;border-radius:22px;min-width:44px;padding:0 13px}.cups span{flex:1;text-align:center;white-space:nowrap}.cups [aria-pressed=true]{background:var(--cy);color:#06232a;font-weight:600}.cups button:disabled{opacity:.5}\n.card{background:var(--pan);border:1px solid var(--gold);border-radius:20px;padding:16px;display:grid;gap:12px;margin:4px 0 10px}.hd{border-color:var(--cy)}\n.card .w{color:var(--gold);font-size:15px;display:flex;justify-content:space-between;gap:10px}.card .w i{font-style:normal;color:var(--mut);white-space:nowrap}\n.card h3{font-size:22px;line-height:1.2;font-weight:600}.card p{color:#d5def2;overflow-wrap:anywhere}.card p b{color:var(--ink)}\n.hd ul{list-style:none;margin:0;padding:0}.hd li{padding:8px 0;border-top:1px solid var(--line)}.hd li span{display:block;color:var(--mut);font-size:15px}\n.q{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:10px;width:100%;background:none;text-align:left;padding:11px 0;border-top:1px solid var(--line);align-items:baseline}.q i,.n{font:600 20px/1 var(--disp);color:var(--gold);font-style:normal}.q b{font-weight:600}.q span{display:block;font-weight:400;color:var(--mut);font-size:15px}.q em{font-style:normal;color:var(--mut);font-size:15px}\n.op{display:grid;gap:8px}.op button{background:#22345a;border-radius:14px;padding:9px 14px;text-align:left;font-weight:600}\n.ch{display:flex;gap:8px;flex-wrap:wrap}.ch button{background:#22345a;border-radius:22px;padding:0 16px}\nform{display:flex;gap:8px;align-items:flex-end}input,textarea{flex:1;width:100%;background:#0b1322;border:1px solid #6077a5;border-radius:22px;padding:10px 16px;min-height:46px;font-size:16px;resize:none;margin:0}::placeholder{color:#a4b2ce;opacity:1}\ntextarea{border-radius:18px;line-height:1.35;display:block}\n.go{background:var(--cy);color:#06232a;border-radius:22px;padding:0 18px;font-weight:600}.go:disabled{opacity:.5}\n.sec{background:#22345a;border-radius:22px;padding:0 18px;font-weight:600}\n.lk{background:none;color:var(--cy);padding:0;font-weight:500;text-align:left}.ro{display:flex;flex-wrap:wrap;gap:0 22px}\ndetails summary{cursor:pointer;min-height:44px;display:flex;align-items:center;color:var(--cy);font-weight:500}\n.row{display:grid;grid-template-columns:16px minmax(0,1fr) auto;gap:4px 10px;align-items:start;border-top:1px solid var(--line);padding:10px 0}.row b{font-weight:600;display:block}.row span{color:var(--mut);font-size:15px;display:block;overflow-wrap:anywhere}.row em{font-style:normal;color:var(--gold);font-size:15px;white-space:nowrap;padding-top:1px}\n.dot{width:12px;height:12px;border-radius:50%;margin-top:6px;background:var(--c,var(--cy))}\n.pulse .dot{animation:p 1.8s ease-in-out infinite}@keyframes p{50%{opacity:.25}}\n.hint{color:var(--mut);font-size:15px;margin-top:10px}.err{color:#ffb4a0;font-size:15px}\n.gh{font:500 16px Outfit,sans-serif;color:var(--mut);margin:14px 0 8px}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}\n.grid button,.grid a{background:var(--pan);border-radius:16px;padding:12px 14px;text-align:left;display:grid;align-content:start;gap:3px;min-height:84px;text-decoration:none;color:inherit}.grid b{font:600 19px/1.2 var(--disp);letter-spacing:.03em;text-transform:uppercase}.grid span{color:#c3cfe6;font-size:15px;line-height:1.3}.grid>:last-child:nth-child(odd){grid-column:1/-1;min-height:0}.grid .hot span{color:var(--gold)}\n#find{margin-top:18px}#secs{scroll-margin-top:calc(12px + env(safe-area-inset-top,0px))}\n.room{position:relative}.room>h2:first-child{font-size:26px;margin:calc(4px + env(safe-area-inset-top,0px)) 0 14px}\n#bar{position:fixed;left:0;right:0;bottom:0;background:#101a2ef7;border-top:1px solid var(--line);padding:8px 16px calc(8px + env(safe-area-inset-bottom,0px)) 8px;display:flex;gap:6px;align-items:center;z-index:31}#bar form{flex:1;align-items:center}#gas{width:56px;height:56px;flex:none;display:block}\n#back,#goto{border-radius:24px;padding:0 16px;font:600 17px var(--disp);letter-spacing:.03em;text-transform:uppercase;flex:none;white-space:nowrap}#back{background:var(--hud);color:#0b1322;margin-left:8px}#goto{background:#22345a}\n#toast{position:fixed;left:16px;right:16px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:32;background:#f1f5ff;color:#0b1322;border-radius:16px;padding:8px 8px 8px 16px;min-height:52px;display:flex;justify-content:space-between;align-items:center;gap:12px;max-width:560px}#toast button{background:#0b1322;color:#fff;border-radius:22px;padding:0 16px;flex:none}\n.root.in #goto{display:none}.root:not(.in) #back{display:none}\n.root.sheet #bar{display:none}\n@media(max-width:999px){.root.in #home,.root.in #gas{display:none}}\n@media(min-width:1000px){\n#home{position:fixed;left:0;top:0;bottom:0;width:520px;overflow-y:auto;border-right:8px solid var(--hud);background:var(--bg);padding-bottom:80px;min-height:0;z-index:3;scrollbar-width:thin}\n#sky{display:none}main{padding-bottom:24px}\n#bar{right:auto;width:512px}.root.in #goto,.root.sheet #bar{display:flex}.root.in #goto{display:block}\n#back{position:fixed;right:24px;bottom:16px;min-height:48px;box-shadow:0 0 0 6px #0b1322}.root.sheet #back{display:none}\n#toast{right:auto;width:488px}\n.room{position:fixed;left:520px;right:0;top:0;bottom:0;overflow-y:auto;max-width:none;background:var(--bg);z-index:3;padding:18px 32px 90px}.room>*{max-width:680px}}\n@media(prefers-reduced-motion:reduce){*{animation:none!important}}\n";
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60),cap=s=>String(s||'').replace(/^./,c=>c.toUpperCase());
const LA='America/Los_Angeles',dt=k=>new Date(k+'T12:00:00Z'),plus=(k,n)=>new Date(+dt(k)+n*864e5).toISOString().slice(0,10),wd=k=>dt(k).getUTCDay(),mon=k=>plus(k,-((wd(k)+6)%7));
const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],LONG=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const sv=()=>new Date().toLocaleString('sv-SE',{timeZone:LA}),today=()=>sv().slice(0,10),nowMin=()=>{const t=sv().slice(11,16).split(':');return +t[0]*60+ +t[1]},mapDay=()=>nowMin()<240?plus(today(),-1):today();
const nice=(k,w)=>/^\d{4}-\d\d-\d\d$/.test(k||'')&&!isNaN(dt(k))&&dt(k).toISOString().slice(0,10)==k?(w?WD[wd(k)]+' ':'')+dt(k).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}):'';
const tidy=x=>typeof x=='string'?x.replace(/[<>"]/g,m=>m=='"'?'”':' '):Array.isArray(x)?x.map(tidy):x&&typeof x=='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,tidy(v)])):x;   /* what is stored is never trusted as markup, and is escaped again where it is shown */
const str=i=>{const o={...i};for(const k of['due','at','from','k','now','next','question'])if(o[k]!=null)o[k]=String(o[k]);return o};
const mins=s=>{const m=/^\s*(\d{1,2})(?::(\d\d))?\s*([ap])?/i.exec(s||'');if(!m)return -1;const h=+m[1],p=(m[3]||'').toLowerCase();return(p?h%12+(p=='p'?12:0):h)*60+ +(m[2]||0)},clk=n=>((Math.floor(n/60)+11)%12+1)+':'+String(n%60).padStart(2,'0')+(n<720?'am':'pm');
const calm=matchMedia('(prefers-reduced-motion:reduce)'),WIDE=matchMedia('(min-width:1000px)'),wide=()=>WIDE.matches;
// ---- what has loaded. Not loaded, loaded and empty, and could not load are three different things ----
const D={fam:{},school:{},marks:{},hdeck:{},hswipe:{},hlist:{},weeks:{},map:{},re:{},rank:{}};let DB=null,DBERR=0;
const S={day:null,o:null,all:0,h:null,und:0,draft:{},skip:{},skipD:''},SK='nb-skip';
try{const k=JSON.parse(localStorage.getItem(SK)||'{}');if(k.d==mapDay())S.skip=k.s||{}}catch{}
S.skipD=mapDay();
const saveSkip=()=>{try{localStorage.setItem(SK,JSON.stringify({d:mapDay(),s:S.skip}))}catch{}};
// ---- the page ----
let host,R,$,room=null,started=0,busy=0;
function build(){host=document.createElement('div');host.id='nbHost';R=host.attachShadow({mode:'open'});R.innerHTML=`<style>${CSS}</style><div class="root" id="root"><div id="home"><header><h1>The Bridge</h1><span id="fresh"></span></header><button id="sky" aria-label="Open all projects"><canvas id="cv" aria-hidden="true"></canvas></button><main id="m"></main></div><section class="room" id="room" hidden></section>
<div id="bar"><button id="back">‹ Bridge</button><canvas id="gas" aria-hidden="true"></canvas><form id="tell"><input id="say" aria-label="Tell Murmur anything" placeholder="Tell Murmur" autocomplete="off" enterkeyhint="send"><button class="go">Send</button></form><button id="goto">Go to</button></div><div id="toast" role="status" hidden></div></div>`;
 const d=document.getElementById('detail');d.parentNode.insertBefore(host,d.nextSibling);$=i=>R.getElementById(i)}
// ---- projects ----
const P=()=>D.map.v||[],keyOf=(u,i)=>u.id+'_'+slug(i.id||i.k),talk=(u,i)=>(D.re.v||[]).filter(r=>r.u==u.id&&r.k==slug(i.id||i.k)),busyI=(u,i)=>talk(u,i).some(r=>r.state!='done');
const later=i=>i.s=='you'&&!!i.from&&i.from>mapDay(),needs=(u,i)=>i.s=='you'&&!busyI(u,i)&&!later(i);
const open=()=>P().flatMap(u=>(u.items||[]).filter(i=>needs(u,i)).map(i=>({u,i,id:keyOf(u,i)}))).sort((a,b)=>((a.i.due||'9999')+(a.i.at||'z')).localeCompare((b.i.due||'9999')+(b.i.at||'z'))||(a.u.order||0)-(b.u.order||0));
const doneToday=()=>(D.re.v||[]).filter(r=>r.u!='note'&&r.at&&new Date(r.at).toLocaleDateString('en-CA',{timeZone:LA})==today()).length+P().reduce((n,u)=>n+(u.items||[]).filter(i=>i.s=='done'&&i.cid&&i.closed==mapDay()).length,0);
const ready=()=>D.map.v&&D.re.v,deck=()=>{const a=open().filter(x=>!S.skip[x.id]);return S.all?a:a.slice(0,Math.max(0,5-doneToday()))};
const find=id=>{for(const u of P())for(const i of u.items||[])if(keyOf(u,i)==id)return{u,i,id}};
const nextCheck=()=>{const m=nowMin();return m<570?'this morning':m<810?'around 1:30pm':m<1110?'around 6:30pm':'tomorrow morning'};
// ---- the day ----
const AVA=k=>{const w=(D.weeks.v||{})[mon(k)];return w&&w.days&&w.days[k]},norm=s=>String(s||'').toLowerCase().replace(/\(.*?\)/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function day(k){const F=D.fam.v||{},B=UI.data()||{},s=(F.school||[]).find(x=>x.date==k),a=AVA(k),r=[],all=[],sc=s?!!s.school:null,seen=[];
 let up=-1,who='';if(sc&&s.pickup){up=a?.pickup?mins(a.pickup):mins(s.pickup.time);who=a?.pickup?'Ava':s.pickup.who||''}
 if(sc){if(s.dropoff)r.push([mins(s.dropoff.time),'Lucy’s drop-off',s.dropoff.who||'Driver not set yet','k']);if(up>=0)r.push([up,'Lucy’s pick-up',(who||'Driver not set yet')+(s.pickup.why&&!a?.pickup?'. '+s.pickup.why:''),'k'])}
 if(a&&mins(a.start)>=0)r.push([mins(a.start),'Ava with the kids','Until '+clk(mins(a.end))+(a.note?'. '+a.note:''),'a',mins(a.end)]);
 const add=(t,title,where,kind)=>{const n=norm(title),m=mins(t);if(!n||(a&&/^ava\b/.test(n))||seen.some(x=>x[0]==m&&(x[1]==n||x[1].startsWith(n)||n.startsWith(x[1]))))return;if(sc===false&&/no school|christmas break|winter break|spring break/.test(n))return;seen.push([m,n]);if(m>=0&&/\d/.test(t||''))r.push([m,title,where||'',kind]);else all.push([title,where||''])};
 for(const e of F.family_cal||[])if(e.date==k)add(e.time,e.title,e.where,'f');
 const C=B.calendar;if(C){const w=[...(C.week||[]),...(C.month||[])].filter(x=>x.date==k);for(const x of w)for(const e of x.items||[])add(e.time,e.title,e.where,e.scope=='work'?'w':'f')}
 const chk=[...(s?.flags||[])];if(sc){const n=[...new Set([s.dropoff?.who,who])].filter(x=>/^[a-z]+$/i.test(x||'')&&!/^(ava|sam)$/i.test(x));for(const w of n){const e=all.find(x=>new RegExp('\\b'+w+'\\b','i').test(x[0]));if(e)chk.push(`${w} has “${e[0]}” on the calendar this day and is down for ${s.dropoff?.who==w&&who==w?'both drop-off and pick-up':s.dropoff?.who==w?'drop-off':'pick-up'}.`)}}
 return{k,sc,s,a,up,who,rows:r.sort((x,y)=>x[0]-y[0]),all,chk}}
function headline(d,now){const e=d.a?mins(d.a.end):-1,av=e>now?`Ava has the kids ${mins(d.a.start)>now?'from '+clk(mins(d.a.start))+' ':''}until ${clk(e)}.`:'';
 if(d.sc===null)return av||(D.fam.err?'The school feed didn’t load.':!D.fam.on?'Loading your day.':'School times for this day aren’t in yet.');
 if(!d.sc)return('No school. '+av).trim();const dr=mins(d.s.dropoff?.time),w=d.who?', '+d.who:'';
 if(now<=dr+5)return`Drop-off ${clk(dr)}${d.s.dropoff.who?', '+d.s.dropoff.who:''}. Pick-up ${clk(d.up)}${w}.`;if(now<=d.up+10)return`Lucy’s pick-up is ${clk(d.up)}${w}.`;return av||'School is done for the day.'}
function dayCard(){const t=today(),now=nowMin(),late=now>=1200,k=S.day||(late?plus(t,1):t),d=day(k),isT=k==t,wk=[...Array(7)].map((_,i)=>day(plus(t,i))),nx=wk[1],B=UI.data()||{};
 const name=isT?'Today':k==plus(t,1)?'Tomorrow':LONG[wd(k)],nxi=isT?d.rows.findIndex(r=>(r[4]||r[0])>now&&!(r[4]&&r[0]<=now)):-1,pack=d.sc?(d.s.lines||[]).filter(l=>!/^(drop-off|pick-up)/i.test(l)).map(l=>l.replace(/^(Wear|Bring): /,(_,x)=>x=='Bring'?'Bring ':'')).join('. '):'';
 const F=D.fam.v,stale=F&&F.date!=t&&!(nowMin()<290&&F.date==plus(t,-1)),lg=isT&&B.date==t&&B.calendar?.logistics||[],miss=[];
 if(D.fam.err)miss.push('The school and family feed didn’t load, so this day may be missing things.');else if(stale)miss.push('School and family calendar were last updated '+nice(F.date,1)+'.');
 if(!B.calendar&&UI.dataErr())miss.push('This morning’s work brief didn’t load.');if(F&&F.family_cal_status&&F.family_cal_status!='ok')miss.push('The family calendar didn’t make it into the last update, so this day may be missing things.');if(D.weeks.off)miss.push('Ava’s days show here once you sign in on the Nanny section on this device.');else if(D.weeks.err)miss.push('Ava’s days didn’t load.');
 return`<section class="day" aria-label="Your day"><h2>${name}<small>${LONG[wd(k)]}, ${dt(k).toLocaleDateString('en-US',{month:'long',day:'numeric',timeZone:'UTC'})}</small></h2><p class="lead">${esc(headline(d,isT?now:0))}</p>
${pack?`<p class="pack">${esc(pack)}.</p>`:''}${d.chk.length?`<p class="chk"><b>Worth checking</b> ${d.chk.map(esc).join(' ')}</p>`:''}${miss.map(m=>`<p class="warn">${esc(m)}</p>`).join('')}
<ol>${d.rows.map((r,i)=>{const past=isT&&(r[4]||r[0]+(r[3]=='k'?10:60))<=now,on=isT&&r[4]&&r[0]<=now&&!past;return`<li class="${past?'past':''} ${on?'on':i==nxi?'nx':''}"><time>${clk(r[0])}</time><span><b>${esc(r[1])}</b>${r[2]?`<small>${esc(r[2])}</small>`:''}</span>${on?'<em>Now</em>':i==nxi?'<em>Next</em>':''}</li>`}).join('')||(D.fam.on||D.fam.err?'<li><time></time><span>'+(D.fam.err?'':'Nothing at a set time.')+'</span></li>':'')}${d.all.map(a=>`<li><time>All day</time><span><b>${esc(a[0])}</b>${a[1]?`<small>${esc(a[1])}</small>`:''}</span></li>`).join('')}</ol>
${lg.filter(x=>/^(you|sam|amy)$/i.test(x.label)).length?`<details class="who" ${S.who?'open':''} data-det="who"><summary>Who’s where today</summary>${lg.filter(x=>/^(you|sam|amy)$/i.test(x.label)).map(x=>`<div class="row"><i class="dot"></i><div><b>${esc(x.label)}</b><span>${esc(x.value)}</span></div></div>`).join('')}</details>`:''}
${isT?`<button class="tm" data-day="${nx.k}"><b>Tomorrow</b><span>${esc(headline(nx,0).replace(/\.$/,''))}${nx.rows.filter(r=>r[3]!='k'&&r[3]!='a').map(r=>', '+esc(r[1])+' '+clk(r[0])).join('')}</span></button>`:''}
<div class="wkd" role="group" aria-label="Next seven days">${wk.map(x=>{const w=x.who||(x.a?'Ava':'');return`<button data-day="${x.k}" aria-pressed="${x.k==k}" aria-label="${LONG[wd(x.k)]}, ${x.sc?'pick-up '+clk(x.up)+' '+esc(w):x.sc===false?'no school':'school times not in yet'}"><i>${WD[wd(x.k)]}</i><b>${dt(x.k).getUTCDate()}</b><span>${x.sc?clk(x.up).slice(0,-2):x.sc===false?'Off':'–'}</span><u>${/ or /i.test(w)?'Either':esc(w)||'&nbsp;'}</u></button>`}).join('')}</div>
<button class="lk" data-room="today">More on the family’s week</button></section>`}
function cups(){const t=window.BRIDGE_DAY&&BRIDGE_DAY.get(),x=t?'':'disabled';return`<section class="cups" aria-label="Water, shake and cider"><button data-cup="w-" ${x} aria-label="One less water">−</button><span><b>${t?t.water:'–'}/${t?t.goal:3}</b> ${t&&t.oz==12?'water':'bottles'}</span><button data-cup="w+" ${x} aria-label="One more water">+</button><button data-cup="vits" ${x} aria-pressed="${!!t?.vits}">Shake</button><button data-cup="cider" ${x} aria-pressed="${!!t?.cider}">Cider</button></section>${t&&t.err?'<p class="err">Not saved yet. Trying again.</p>':''}`}
// ---- decisions ----
const CH=['Go ahead with the next step.','Draft it and show me.','Give me the background first.'];
function card(x,n){const{u,i,id}=x,op=Array.isArray(i.options)?i.options.filter(o=>typeof o=='string'):null;return`<div class="card"><div class="w"><span>${esc(u.name)}</span><i>${i.due?'By '+nice(i.due,1)+(i.at?', '+esc(i.at):''):'No date'}</i></div><h3><span class="n">${n}</span> ${esc(i.question||i.k)}</h3><p>${esc(i.now)}</p>${i.next?`<p><b>Next: </b>${esc(i.next)}</p>`:''}
<div class="ch">${(op&&op.length?op:CH).map(t=>`<button data-fill="${esc(t)}" data-id="${esc(id)}">${esc(t.replace(/\.$/,''))}</button>`).join('')}</div><form data-f="${esc(id)}"><textarea id="own" rows="1" maxlength="3000" aria-label="Your answer" placeholder="Or say it your way">${esc(S.draft[id]||'')}</textarea><button class="go" ${busy?'disabled':''}>Send</button></form>
<div class="ro"><button class="lk" data-done="${esc(id)}">It’s done</button><button class="lk" data-skip="${esc(id)}">Not today</button><button class="lk" data-map="${esc(u.id)}">Open the project</button></div></div>`}
function decide(){if(!ready())return`<h2>Decide</h2><p>${DBERR||D.map.err||D.re.err?'Your projects didn’t load. This is a read problem, not an empty list. <button class="lk" data-reload="1">Try again</button>':'Loading your projects.'}</p>`;
 const L=deck(),rest=open().length-L.length,old=D.map.err||D.re.err||D.map.old||D.re.old,o=L.some(x=>x.id==S.o)?S.o:L[0]?.id;
 return`<h2>Decide<small>${L.length?(S.all?L.length+' waiting on you':L.length+' for today'):'Clear for today'}</small></h2>${old?'<p class="warn">This list can’t reach the server right now, so it may be out of date.</p>':''}${L.map((x,n)=>x.id==o?card(x,n+1):`<button class="q" data-o="${esc(x.id)}"><i>${n+1}</i><b>${esc(x.i.question||x.i.k)}<span>${esc(x.u.name)}</span></b><em>${x.i.due?nice(x.i.due,1):''}</em></button>`).join('')||`<p>${rest?'That’s enough for one day. ':'Nothing is waiting on you.'}</p>`}${L.length>1?'<p class="hint">Or answer several at once below, like “1 go ahead, 2 not this week.”</p>':''}
${rest>0&&!S.all?`<button class="lk" data-all="1">Show the other ${rest}</button>`:S.all?'<button class="lk" data-all="">Back to a short list</button>':''}`}
function heard(){const h=S.h;if(!h)return'';return`<div class="card hd"><h3>Here’s what I heard</h3><ul>${h.map(x=>`<li><b>${esc(x.x?x.x.i.k:'Note for Murmur')}</b><span>${esc(x.t)}</span></li>`).join('')}</ul><div class="ro" style="gap:8px"><button class="go" id="hy" ${busy?'disabled':''}>Save ${h.length>1?'all '+h.length:'it'}</button><button class="sec" id="hn" ${busy?'disabled':''}>${S.part?'Leave the rest':'Change it'}</button></div></div>`}
const mineList=()=>((UI.hub()&&UI.hub().todoItems())||[]).filter(i=>i&&!i.done&&(i['for']||'sam')!='amy');
function schoolNeeds(){const it=D.school.v?.items,m=D.marks.v;if(!it||!m)return null;const out=[];for(const i of it){if(i.kind!='need'||(m.marks||{})[i.id]?.sam?.v||!i.due||i.due<plus(today(),-14))continue;if(out.some(o=>o.due==i.due&&norm(o.title).split(' ').some(w=>w.length>5&&norm(i.title).includes(w))))continue;out.push(i)}return out.sort((a,b)=>a.due.localeCompare(b.due))}
function doing(){const a=mineList(),s=(schoolNeeds()||[]).filter(i=>i.due<=plus(today(),14)),bad=[D.school.err||D.marks.err?'School tasks didn’t load.':'',UI.hub()&&UI.hub().todoErr()?'The family list didn’t load.':''].filter(Boolean);if(!a.length&&!s.length&&!bad.length)return'';return`<h2>Do<small>${a.length+s.length?a.length+s.length+' open':''}</small></h2>${bad.map(m=>`<p class="warn">${m}</p>`).join('')}${s.map(i=>`<button class="q" data-room="school"><i>›</i><b>${esc(i.title)}<span>School</span></b><em>${nice(i.due,1)}</em></button>`).join('')}${a.slice(0,5).map(i=>`<button class="q" data-room="todo"><i>›</i><b>${esc(i.text||i.title||'')}<span>Family list</span></b><em>${esc(i.due?nice(i.due,1):'')}</em></button>`).join('')}${a.length>5?`<p class="hint">${a.length-5} more on the family list.</p>`:''}`}
function under(){const L=(D.re.v||[]).filter(r=>r.state!='done').sort((a,b)=>String(b.at).localeCompare(String(a.at)));if(!L.length)return'';const w=L.filter(r=>r.state=='working').length;
 return`<details class="und" data-det="und" ${S.und?'open':''}><summary>${w?w+' underway':''}${w&&L.length>w?', ':''}${L.length>w?L.length-w+' saved for the next check':''}</summary>${L.map(r=>`<div class="row ${r.state=='working'?'pulse':''}"><i class="dot" style="--c:${r.state=='working'?'var(--cy)':'var(--gold)'}"></i><div><b>${esc(r.name)}</b><span>${r.state=='working'?esc(r.step||'Being worked on now'):'“'+esc(r.text)+'” Murmur picks it up '+nextCheck()+'.'}</span></div></div>`).join('')}</details>`}
// ---- sections ----
const REPLY=()=>{const b=UI.data()?.inbox;return b?(UI.inbox(b)||[]).filter(m=>m.stateCls=='reply'&&!/group reserv/i.test((m.subject||'')+' '+(m.cat||''))):null};
const dotN=s=>{const d=document.querySelector(s);return d&&!d.classList.contains('hide')?d.textContent:''};
function tiles(){const t=today(),a=AVA(t),n=nowMin(),cn=dotN('#hbNav button[data-t="nanny"] .dot'),sn=schoolNeeds(),r=REPLY(),todo=UI.hub()&&UI.hub().todoItems(),ml=mineList().length,q=ready()?open().length:null,bd=window.BRIDGE_DAY&&BRIDGE_DAY.get(),th=document.querySelector('#ttxt'),tp=document.querySelector('#tpill'),rk=document.querySelector('#rxStats .rh-name');
 let nx='';if(!a)for(let i=1;i<9&&!nx;i++){const x=AVA(plus(t,i));if(x)nx=`Next: ${LONG[wd(plus(t,i))]} at ${clk(mins(x.start))}`}
 const nan=(D.weeks.off?'Sign in once to see Ava’s days':a?(n>=mins(a.end)?'Ava’s day is done':n>=mins(a.start)?'Ava is here until '+clk(mins(a.end)):'Ava comes at '+clk(mins(a.start))):nx||'Ava’s days and hours')+(cn?`. ${cn} new message${cn=='1'?'':'s'}`:'');
 const hl=D.hlist.v?.homes,hw=D.hdeck.v?.homes&&D.hswipe.on?Object.keys(D.hdeck.v.homes).length:0,ha=D.hlist.v?.answers||{},hn=hl?Object.keys(hl).filter(i=>hl[i].status!='gone'&&!ha[i]?.sam?.v).length:0;
 const g=[['Home',[['nanny','Nanny',nan,cn],['school','School',sn?sn[0]?sn[0].title+', '+nice(sn[0].due):'Nothing due from you':'Calendar, newsletters and contacts',sn&&sn[0]&&sn[0].due<=plus(t,7)],['house','House hunt',hn?hn+(hn==1?' home':' homes')+' waiting on you':'Homes for rent and your shared list',hn],['todo','Family list',todo?ml?ml+' open for you':'All clear':'The list you share with Amy',ml],['info','Family info','School hours, contacts, house notes']]],
 ['Work',[['rest','Restaurant',r?r.length?r.length+(r.length==1?' reply':' replies')+' owed':'No replies owed':'Replies, last night, today’s orders',r&&r.length],['projects','All projects',q==null?'Every project, on the map':q?q+' items need you':'Nothing needs you',q],['threads','Threads',tp&&!tp.classList.contains('hide')&&th?th.textContent.replace(/ for Ready Room$/,''):'Everything in progress']]],
 ['You',[['train','Training',bd?bd.row?'Row done today':'Row still open today':'Row, push-ups and plank',bd&&!bd.row],['log','Rank and record',rk?rk.textContent:'Rank, orders and your record']]]];return g}
const NAMES={nanny:'Nanny',school:'School',house:'House hunt',todo:'Family list',info:'Family info',rest:'Restaurant',projects:'All projects',threads:'Threads',train:'Training',log:'Rank and record',today:'Family week'};
const grid=()=>`<h2 id="secs">Sections</h2>${tiles().map(([g,l])=>`<h3 class="gh">${g}</h3><div class="grid">${l.map(r=>`<button data-room="${r[0]}" class="${r[3]?'hot':''}"><b>${r[1]}</b><span>${esc(r[2])}</span></button>`).join('')}</div>`).join('')}<input id="find" type="search" aria-label="Find anything" placeholder="Find anything" autocomplete="off"><div id="res"></div><p class="hint"><button class="lk" id="oldb">Use the old Bridge on this device</button></p>`;
const home=()=>dayCard()+cups()+heard()+decide()+doing()+under()+grid();
function search(q){q=q.trim().toLowerCase();if(!q)return'';const L=P().flatMap(u=>(u.items||[]).filter(i=>i.s!='done'&&(u.name+' '+i.k+' '+i.now+' '+i.next).toLowerCase().includes(q)).map(i=>[u,i])),T=Object.entries(NAMES).filter(x=>x[1].toLowerCase().includes(q));
 return T.map(([k,n])=>`<button class="q" data-room="${k}"><i>›</i><b>${n}</b><em>Section</em></button>`).join('')+L.slice(0,30).map(([u,i])=>`<button class="q" data-map="${esc(u.id)}"><i>›</i><b>${esc(i.k)}<span>${esc(u.name)}</span></b><em>${i.s=='you'?'Needs you':''}</em></button>`).join('')||'<p class="hint">Nothing matches that.</p>'}
function rest(){const B=UI.data(),r=REPLY(),sv=B?.service?.stats,u=P().find(p=>p.id=='restaurant'),it=u?(u.items||[]).filter(i=>i.s!='done'):null;
 return`<h2>Restaurant</h2>${B&&B.date!=mapDay()?`<p class="warn">This is the brief from ${nice(B.date,1)}.</p>`:''}<h2>Replies owed<small>${r?r.length:''}</small></h2>${r?r.map(m=>`<div class="row"><i class="dot" style="--c:var(--gold)"></i><div><b>${esc(m.sender||m.subject)}</b><span>${esc(m.summary||m.subject||'')}</span></div><em>${esc(m.state||'')}</em></div>`).join('')||'<p>None as of this morning.</p>':'<p>This morning’s inbox isn’t in yet.</p>'}<p class="hint">As of the 4am check. Group requests are left out, because your dad answers those.</p>
<h2>Last night</h2>${sv&&sv.length?sv.filter(x=>!/labor/i.test(x.label)).map(x=>`<div class="row"><i class="dot"></i><div><b>${esc(x.label)}</b></div><em style="color:var(--ink)">${esc(x.value)}</em></div>`).join(''):'<p>Not in yet.</p>'}
<h2>Open items</h2>${it?it.map(i=>`<button class="q" data-map="restaurant"><i>›</i><b>${esc(i.k)}<span>${esc(i.next||'')}</span></b><em>${i.s=='you'?'Needs you':''}</em></button>`).join('')||'<p>Nothing open.</p>':'<p>Loading.</p>'}
<p style="margin-top:18px"><button class="sec" id="orders">Today’s full orders and inbox</button></p>`}
// ---- drawing. Held while a finger is down or a box is being typed in, so nothing moves under Sam ----
let pend=0,down=0,dT=0,rq=0;const typing=()=>{const a=R.activeElement;return a&&/INPUT|TEXTAREA/.test(a.tagName)&&a.id!='say'};
function draw(now){if(!started)return;if(!now&&(typing()||down)){pend=1;return}pend=0;const f=R.activeElement,ds=f&&f.dataset,sel=ds&&(ds.cup?`[data-cup="${ds.cup}"]`:ds.day?`.wkd [data-day="${ds.day}"]`:'');
 if(S.skipD!=mapDay()){S.skip={};S.skipD=mapDay();S.all=0;S.day=null}
 const h=home();if(h!==draw.h){draw.h=h;const fv=$('find')?.value||'';$('m').innerHTML=h;if(fv){$('find').value=fv;$('res').innerHTML=search(fv)}if(sel)R.querySelector(sel)?.focus({preventScroll:true})}
 if(room=='rest'){const r=rest();if(r!==draw.r){draw.r=r;$('room').innerHTML=r}}else draw.r='';
 const n=ready()?deck().length:null;$('fresh').textContent=n==null?'':n?n+' to decide':'Clear for today';const w=(D.re.v||[]);gas?.state(w.some(r=>r.state=='working')?'thinking':'idle');sky()}
const soon=()=>{if(rq)return;rq=setTimeout(()=>{rq=0;draw()},60)};
// ---- moving around. The phone's back gesture works, and the front page comes back where it was ----
let y=0;
function sync(r){const was=room;room=NAMES[r]?r:null;$('root').classList.toggle('in',!!room);document.body.classList.toggle('nb-home',!room);document.body.classList.toggle('nb-own',room=='rest');$('room').hidden=room!='rest';draw(1);const cur=R.activeElement;if(room&&!cur&&was!=room)$('back').focus({preventScroll:true});sky()}
function show(r){if(r&&!room&&!wide())y=scrollY;const was=room;if(r=='threads'){location.href='threads.html';return}
 sync(r);UI.open(r||(wide()?'projects':'none'));if(!wide())scrollTo(0,room?0:y);else $('room').scrollTop=0;if(!room&&was)R.querySelector(`.grid [data-room="${was}"]`)?.focus({preventScroll:true})}
function go(r,rep){if(r=='threads')return show(r);if(r&&r!=room){if(!rep)try{history[room?'replaceState':'pushState']({nb:r},'')}catch{}show(r)}else if(!r&&room){if(history.state&&history.state.nb)history.back();else show(null)}}
addEventListener('popstate',e=>{if(!started||(location.hash=='#nanny'&&!e.state))return;const r=e.state&&e.state.nb||null;if(r!=room)show(r)});
// ---- saving ----
let tT=0,undo=null;function toast(t,back,ms){clearTimeout(tT);$('toast').innerHTML=`<span>${esc(t)}</span>${back?'<button id="undo">Undo</button>':''}`;$('toast').hidden=false;undo=back||null;tT=setTimeout(()=>{$('toast').hidden=true;undo=null},ms||(back?9000:5000))}
const stamp=()=>sv().replace(' ','T'),rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const bonus=u=>[u.id+'_clear_'+mon(mapDay()),{pts:10,why:'Cleared '+u.name,u:u.id,at:stamp()}];
async function answer(x,t){const id=rid(),r=x?{id,u:x.u.id,k:slug(x.i.id||x.i.k),name:x.i.k,text:t,at:new Date().toISOString(),state:'saved'}:{id,u:'note',k:'note-'+id,name:'Note for Murmur',text:t,at:new Date().toISOString(),state:'saved'};
 const won=await DB.settle(r.u,null,x?[[keyOf(x.u,x.i)+'_ans',{pts:3,why:'Answered '+x.i.k,u:x.u.id,at:stamp()}]]:[],[],r,x?bonus(x.u):null);return(won||[]).reduce((n,p)=>n+p[1].pts,0)}
const pts=n=>n?' +'+n+'.':'';
async function lock(f){if(busy)return;if(!DB){toast('Your projects haven’t loaded yet, so nothing was saved. Try again in a moment.');return}busy=1;draw(1);try{await f()}catch(e){toast('That didn’t save. Your words are still here; try again.',null,8000)}busy=0;draw(1)}
const send=(id,t)=>lock(async()=>{const x=find(id);if(!x)throw 0;const n=await answer(x,t);if((S.draft[id]||'').trim()==t)delete S.draft[id];S.o=null;toast(`Saved.${pts(n)} Murmur picks it up ${nextCheck()}.`)});
const close=id=>lock(async()=>{const x=find(id);if(!x)throw 0;const{u,i}=x,it={...i,was:i.s,s:'done',closed:mapDay(),cid:rid()};const won=await DB.settle(u.id,it,[[id+'_done',{pts:2,why:'Closed '+i.k,u:u.id,at:stamp()}]],[],null,bonus(u));S.o=null;
 toast('Closed.'+pts((won||[]).reduce((n,p)=>n+p[1].pts,0)),()=>lock(async()=>{const{was,closed,clr,...z}=it;await DB.settle(u.id,{...z,s:was||'you'},[],[id+'_done'],null,null);toast('Open again.')}))});
/* "1 go ahead, 2 not this week" answers the numbered items; anything else is one note for Murmur. */
function hear(t){const L=deck(),re=/(^|[\s,.;])#?(\d{1,2})[\s.:)\-]+(?=[^\d\s])/g,m=[];let x,last=0;if(!/^\s*#?\d/.test(t))return[{t}];while((x=re.exec(t))){const n=+x[2];if(n==last+1||(n>last&&n<=L.length&&(!x[1].trim()?/[,.;]\s*$/.test(t.slice(0,x.index))||x.index==0:1))){if(L[n-1]){m.push([n,x.index,re.lastIndex]);last=n}}}
 if(!m.length)return[{t}];return m.map((a,i)=>({x:L[a[0]-1],t:t.slice(a[2],i+1<m.length?m[i+1][1]:undefined).replace(/[\s,;]+$/,'').trim()})).filter(a=>a.t)}
function wire(){
R.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
if(b.id=='sky')go('projects');else if(d.room)go(d.room);else if(b.id=='back')go(null);else if(b.id=='goto')$('secs')?.scrollIntoView({behavior:calm.matches?'auto':'smooth'});
else if(d.day){S.day=d.day==today()&&nowMin()<1200||S.day==d.day?null:d.day;draw(1);if(b.className=='tm')R.querySelector('.day').scrollIntoView({block:'nearest'})}
else if(d.cup){const t=BRIDGE_DAY.get();if(!t)return;const ok=d.cup=='w+'?BRIDGE_DAY.set('water',t.water+1):d.cup=='w-'?BRIDGE_DAY.set('water',t.water-1):BRIDGE_DAY.set(d.cup,!t[d.cup]);if(!ok)toast('A new day just started. Give it a second and tap again.');draw(1)}
else if(b.id=='undo'){const f=undo;undo=null;$('toast').hidden=true;f&&f()}
else if(d.o){S.o=d.o;draw(1)}else if('all'in d){S.all=+d.all||0;draw(1)}
else if(d.fill){S.draft[d.id]=d.fill;const o=$('own');o.value=d.fill;o.focus();grow(o)}
else if(d.done)close(d.done);else if(d.skip){S.skip[d.skip]=1;saveSkip();S.o=null;draw(1);toast('Back tomorrow.',()=>{delete S.skip[d.skip];saveSkip();draw(1)})}
else if(d.map){go('projects');UI.map(d.map)}else if(b.id=='orders')UI.orders();else if(d.reload)location.reload();
else if(b.id=='hy')lock(async()=>{let n=0,k=0;const L=S.h.slice();while(L.length){n+=await answer(L[0].x,L[0].t);k++;L.shift();S.h=L.length?L.slice():null;S.part=L.length?1:0}S.o=null;toast(`Saved ${k==1?'it':k+' answers'}.${pts(n)} Murmur picks ${k==1?'it':'them'} up ${nextCheck()}.`)});
else if(b.id=='hn'){if(busy)return;if(S.part){S.part=0;S.h=null;return draw(1)}if($('say').value.trim())return toast('Save this one first, or clear the box, so your new words aren’t lost.');$('say').value=S.raw||'';S.h=null;draw(1);$('say').focus()}
else if(b.id=='oldb'){try{localStorage.setItem('nbOff','1')}catch{}location.reload()}});
R.addEventListener('submit',e=>{e.preventDefault();const i=e.target.querySelector('input,textarea'),v=i.value.trim();if(!v){i.focus();return}const f=e.target.dataset.f;if(f){i.blur();return send(f,v)}
 if(busy)return toast('Still saving the last one. Your words are still in the box.');if(S.h){R.querySelector('.hd')?.scrollIntoView({block:'center'});return toast('Save or change the last one first. Your new words are still in the box.')}if(!ready()||!DB)return toast('Your projects haven’t loaded yet. Your words are still in the box.');if(v.length>3000)return toast('That’s too long for one note.');i.value='';i.blur();S.raw=v;S.part=0;S.h=hear(v);if(room)go(null);draw(1);setTimeout(()=>R.querySelector('.hd')?.scrollIntoView({block:'center'}),80)});
R.addEventListener('input',e=>{const t=e.target;if(t.id=='find')$('res').innerHTML=search(t.value);else if(t.id=='own'){S.draft[t.closest('form').dataset.f]=t.value;grow(t)}});
R.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.det;if(k)S[k]=e.target.open?1:0},true);
const up=()=>{down=0;clearTimeout(dT);setTimeout(()=>pend&&draw(),250)};R.addEventListener('pointerdown',()=>{down=1;clearTimeout(dT);dT=setTimeout(up,4000)},true);addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);R.addEventListener('focusout',()=>setTimeout(()=>pend&&draw(),250));
new MutationObserver(()=>{const on=document.getElementById('detail').classList.contains('on');$('root').classList.toggle('sheet',on);if(!on&&room=='train')go(null)}).observe(document.getElementById('detail'),{attributes:true,attributeFilter:['class']});
WIDE.addEventListener('change',()=>{if(!room)UI.open(wide()?'projects':'none');sync(room)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()});setInterval(()=>{if(!document.hidden)draw()},60000)}
const grow=t=>{t.style.height='auto';t.style.height=Math.min(200,t.scrollHeight+2)+'px'};
// ---- reading ----
function listen(ref,k,f){const s=D[k];ref.onSnapshot(x=>{s.on=1;s.err=null;s.v=f?f(x):x.exists?x.data():null;soon()},e=>{s.on=1;s.err=(e&&e.code)||'failed';soon()})}
function read(db){const c=(a,b)=>db.collection(a).doc(b);listen(c('family','latest'),'fam');listen(c('family','school'),'school');listen(c('household','school'),'marks',x=>x.exists?x.data():{marks:{}});
 listen(c('household','house_deck'),'hdeck');listen(c('household','house_swipes'),'hswipe');listen(c('household','house_list'),'hlist');
 const N=window.NannyLink;let off=null;const nl=()=>{if(off){try{off()}catch{}off=null}D.weeks={off:!(N&&N.user())};if(D.weeks.off)return soon();const s=D.weeks;off=N.db.collection('weeks').where('week_start','>=',mon(today())).onSnapshot(x=>{s.on=1;s.err=null;s.v={};x.docs.forEach(d=>{s.v[d.id]=d.data()});soon()},()=>{s.err=1;soon()})};
 if(N){D.weeks={};if(N.on)N.on(nl);if(!N.ready||N.ready()||N.user())nl()}else D.weeks={off:true};
 if(window.BRIDGE_DAY)BRIDGE_DAY.on(soon);
 /* Loaded only now, signed in: loaded before that, it would settle on "nobody" and stay there. */
 new Promise((y,n)=>{const e=document.createElement('script');e.src='map-store.js?v=20261230w';e.onload=y;e.onerror=n;document.head.append(e)}).then(()=>window.claude.use('db')).then(s=>{if(!s){DBERR=1;return soon()}DB=s;const f=(col,k,map)=>s.collection(col).limit(500).onSnapshot(q=>{D[k].err=null;D[k].old=!!(q.metadata&&q.metadata.fromCache);if(D[k].old&&!q.docs.length)return soon();D[k].v=map(q.docs.map(d=>({...tidy(d.data()),id:d.id})));soon()},()=>{D[k].err=1;soon()});
  f('universes','map',l=>l.map(u=>({...u,items:(u.items||[]).filter(i=>i&&i.k).map(str)})).sort((a,b)=>(a.ring||0)-(b.ring||0)||(a.order||0)-(b.order||0)));f('replies','re',l=>l)}).catch(()=>{DBERR=1;soon()})}
// ---- the strip of projects at the top on a phone. Loads last, and the page is complete without it ----
let SK3=null,skWant=0;
function sky(){if(!started||wide()||room||!P().length){return}if(SK3)return SK3.set(P());if(skWant)return;skWant=1;const run=()=>{try{SK3=mkSky();SK3.set(P())}catch(e){$('sky').hidden=true}};
 (window.requestIdleCallback||(f=>setTimeout(f,400)))(()=>{if(window.THREE)return run();const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';s.onload=run;s.onerror=()=>{$('sky').hidden=true};document.head.append(s)})}
function mkSky(){const T=window.THREE,st=$('sky'),rd=new T.WebGLRenderer({canvas:$('cv'),antialias:true,alpha:true});rd.setPixelRatio(Math.min(2,devicePixelRatio));const sc=new T.Scene,cam=new T.PerspectiveCamera(36,1,.1,200);sc.add(new T.AmbientLight('#aab8ff',.5));const l=new T.DirectionalLight('#fff',.75);l.position.set(-4,9,6);sc.add(l);
 const hc=document.createElement('canvas');hc.width=hc.height=64;const x=hc.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64);const halo=new T.CanvasTexture(hc);let G=[],W=0,H=0,sig='',last=0;
 const place=()=>{W=st.clientWidth;H=st.clientHeight;if(!W||!H||!G.length)return;rd.setSize(W,H,false);cam.aspect=W/H;const cols=Math.min(7,G.length),rows=Math.ceil(G.length/cols),GZ=3.7;G.forEach((o,i)=>{const r=Math.floor(i/cols),inr=Math.min(cols,G.length-r*cols);o.position.set((i%cols-(inr-1)/2)*3.1,0,(r-(rows-1)/2)*GZ)});const w=cols*3.1+.4,h=rows*GZ*.86,f=Math.tan(cam.fov*Math.PI/360),d=Math.max(w/2/f/cam.aspect,h/2/f)+1.5;cam.position.set(0,d*.86,d*.5);cam.lookAt(0,-.2,0);cam.updateProjectionMatrix()};
 const set=U=>{const s=U.map(u=>u.id+u.color+(u.items||[]).map(i=>needs(u,i)?'y':'n').join('')).join();if(s==sig)return;sig=s;G.forEach(o=>{sc.remove(o);o.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})});
  G=U.map(p=>{const o=new T.Group,its=(p.items||[]).filter(i=>i.s!='done').map(i=>needs(p,i)).sort((a,b)=>b-a),n=Math.max(6,its.length);for(let i=0;i<n;i++){const has=i<its.length,yy=its[i],a=i/n*6.283+.05,b=(i+1)/n*6.283-.05,s=new T.Shape;s.absarc(0,0,1,a,b,false);s.absarc(0,0,.52,b,a,true);const c=yy?'#ff9d00':p.color||'#7f9cf5',m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:yy?.75:has?.35:.16,bevelEnabled:false,curveSegments:8}),new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:yy?.3:has?.18:.05,roughness:.35,transparent:!has,opacity:has?1:.45}));m.rotation.x=-Math.PI/2;o.add(m)}
   const h=new T.Sprite(new T.SpriteMaterial({map:halo,color:p.color||'#7f9cf5',transparent:true,opacity:.38,depthWrite:false,blending:T.AdditiveBlending}));h.scale.set(4.2,4.2,1);o.add(h);sc.add(o);return o});place();G.forEach((o,i)=>o.rotation.y=i);rd.render(sc,cam)};
 new ResizeObserver(()=>{place();if(W&&H)rd.render(sc,cam)}).observe(st);const loop=n=>{requestAnimationFrame(loop);if(document.hidden||room||calm.matches||wide()||!st.clientHeight||n-last<50||scrollY>300)return;last=n;G.forEach((o,i)=>o.rotation.y=n/9000+i);rd.render(sc,cam)};requestAnimationFrame(loop);return{set}}
let gas=null;
function start(){if(started)return;try{build();wire();started=1;try{gas=window.Presence&&Presence($('gas'))}catch{}
 try{if(history.state&&history.state.nb)history.replaceState(null,'')}catch{}
 const n=location.hash=='#nanny';if(n)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 sync(n?'nanny':null);if(!n)UI.open(wide()?'projects':'none');read(UI.db())}catch(e){console.error('bridge-home',e);started=0;if(host)host.remove();UI.old()}}
window.BRIDGE_HOME={start,changed:soon,
 /* index.html moved by itself: a tapped notification, a pill, a link inside a family tab. */
 moved:r=>{if(!started||r==room||r=='bridge'||!NAMES[r])return;if(room=='house'&&r=='info')return;if(r=='meals')return;if(!room)y=scrollY;try{location.hash=='#nanny'?history.replaceState({nb:r},'',location.pathname+location.search):history[room?'replaceState':'pushState']({nb:r},'')}catch{}   /* a notification already made its own step in the history */
  sync(r)},
 navH:()=>started?$('bar').offsetHeight:0,_t:{hear,day,S,D}};
if(UI.user())start();
})();
