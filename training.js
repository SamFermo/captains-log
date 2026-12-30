/* TRAINING, 2026-12-29. Sam's training section and the water, shake and cider cups, in one file.
   TRAINING.init(host)       once; host is the page's adapter (index.html, trnHost)
   TRAINING.mount(el)        draws the section into el;  TRAINING.unmount() stops it
   TRAINING.cups(el)         draws the cups row into el and keeps it current
   TRAINING.status()         one line for a tile;  TRAINING.paint() redraws everything open
   This file scores nothing and saves nothing by itself: every tap goes through the host, which keeps the Bridge's
   own rules (points, records, streaks, the 4am guard). No personal data in here: it ships in a public repo. */
(function(){
'use strict';
var H=null, root=null, cupEls=[], V={tab:'today',sel:null,pick:null,met:null,kind:'c',form:'',type:null,own:false,prev:null}, KEY='bridge_plank_run', LEAD=3, EXIT=1, MIN=3, LONG=300;
var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return '&#'+c.charCodeAt(0)+';'; }); }
function T(s){ s=Math.max(0,Math.round(+s||0)); var m=Math.floor(s/60); return m+':'+('0'+s%60).slice(-2); }
function T1(s){ s=Math.round(s*10)/10; var m=Math.floor(s/60), r=(s-m*60).toFixed(1); return m+':'+(r.length<4?'0':'')+r; }
function N(n){ return Math.round(+n||0).toLocaleString('en-US'); }
function D(k){ return new Date(k+'T12:00:00'); }
function K(d){ return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
function back(k,n){ var d=D(k); d.setDate(d.getDate()-n); return K(d); }
function pl(n,w){ return n+' '+w+(n===1?'':'s'); }

/* ── what the page remembers beyond the Bridge's own day: sets, holds, how it felt, own drills, the week's shape ── */
function X(){ var x=H.extras(); x.days=x.days||{}; x.drills=x.drills||[]; return x; }
function XD(d){ return X().days[d||H.day()]||{}; }
function xput(p){ var x=X(), d=H.day(), o=x.days[d]=Object.assign({},x.days[d]); Object.assign(o,p); var w={days:{}}; w.days[d]=p; H.saveExtras(w); }
function xset(p){ Object.assign(X(),p); H.saveExtras(p); }
function DR(){ var s=H.state(), cl=H.classToday(); return [
  {id:'row',n:'Row',ok:s.row,v:s.row?(s.sub?(XD().sub==='class'||H.classRow()?'Class':'Travel'):N(s.m)+' m'):H.sync().busy?'Looking':'Open'},
  {id:'push',n:'Push-ups',ok:s.pu>0||cl,v:s.pu||(cl?'Class':'Open')},
  {id:'plank',n:'Plank',ok:s.pk>0||cl,v:s.pk?T(longest()):(cl?'Class':'Open')}
].concat(X().drills.map(function(q){ var v=(XD().xv||{})[q.id]; return {id:q.id,n:q.n,x:q,ok:!!v,v:v?(q.kind==='h'?T(v):q.kind==='t'?'Done':v):'Open'}; })); }
/* today's longest hold: the holds on record if they add up to what the day holds, else the day's own number */
function holds(){ var h=XD().holds||[], s=H.state().pk; return h.length&&h.reduce(function(a,b){return a+b;},0)===s?h:(s?[s]:[]); }
function longest(){ var h=holds(); return h.length?Math.max.apply(null,h):0; }
function sets(){ var h=XD().sets||[], s=H.state().pu; return h.length&&h.reduce(function(a,b){return a+b;},0)===s?h:(s?[s]:[]); }
function dayHold(r){ var h=(X().days[r.d]||{}).holds; return h&&h.length?Math.max.apply(null,h):(+r.pk||0); }
function past(){ var t=H.day(); return H.rows().filter(function(r){ return r&&r.d&&r.d<t; }); }
function bestHold(){ return past().reduce(function(b,r){ return Math.max(b,dayHold(r)); },0); }
function usualHold(){ var l=past().map(dayHold).filter(Boolean).slice(-8); return l.length?l.reduce(function(a,b){return a+b;},0)/l.length:0; }

/* ── the cups ── */
var IC={shake:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8h10l-1.300 13H8.300zM6 8h12M9 8l1-4h4l1 4M12 4l2-3"/></svg>',
 cider:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2h4M10.500 2v5L7 11v9a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-9l-3.500-4V2M7 14h10"/></svg>'};
function left(){ var s=H.state(), a=[]; if(H.saveError()) return 'Not saved yet. Trying again.';
  var g=s.goal||8; if(s.water<g) a.push(pl(g-s.water,s.one||'glass').replace('glasss','glasses')); if(!s.shake) a.push('shake'); if(!s.cider) a.push('cider');
  return a.length?a.join(', ')+' to go':'All in, +'+H.W.intake; }
function cupsHtml(){ var s=H.state(), g=s.goal||8, one=s.one||'glass';
  return '<div class="four" role="group" aria-label="Water, shake and cider"><div class="w"><i style="transform:translateY('+(100-s.water/g*100)+'%)"><svg viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12V6q15-6 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0V12z"/></svg></i></div>'+
  '<button type="button" data-a="w-" aria-label="One '+one+' fewer"'+(s.water?'':' disabled')+'><b>−</b></button>'+
  '<button type="button" data-a="w+" aria-label="One more '+one+', '+s.water+' of '+g+' so far"><b>'+s.water+'<small>/'+g+'</small></b>'+(s.water<g?(s.oz===40?'+ 40 oz':'+ water'):'full')+'</button>'+
  '<button type="button" class="sh" data-a="shake" aria-pressed="'+s.shake+'">'+IC.shake+(s.shake?'✓ ':'')+'Shake</button>'+
  '<button type="button" class="ci" data-a="cider" aria-pressed="'+s.cider+'">'+IC.cider+(s.cider?'✓ ':'')+'Cider</button></div>'+
  '<p class="mut lf"><span role="status">'+left()+'</span><button type="button" class="lk" data-a="recipe">Recipe</button></p>'; }
function paintCups(){ cupEls=cupEls.filter(function(e){ return e.isConnected||!e._shown; }); cupEls.concat(root?[].slice.call(root.querySelectorAll('.cuphost')):[]).forEach(function(e){
  if(e.isConnected) e._shown=true; var lv=e.querySelector('.w i'), was=lv&&lv.style.transform, f=e.contains(document.activeElement)&&document.activeElement.getAttribute('data-a'); e.innerHTML=cupsHtml();
  var i=e.querySelector('.w i'); if(was&&was!==i.style.transform&&!RM){ var now=i.style.transform; i.style.transition='none'; i.style.transform=was; void i.offsetWidth; i.style.transition=''; i.style.transform=now; }
  if(f){ var b=e.querySelector('[data-a="'+f+'"]'); if(b) b.focus({preventScroll:true}); } }); }

/* ── today ── */
var KIND={Easy:'Ten easy minutes',Test:'2,000 meters, flat out',Long:'Twenty steady minutes',Class:'A strength class counts today',Off:'Nothing planned. Rest is fine.'}, ORD=['Easy','Long','Test','Class','Off'];
function week(){ var w=X().wk; return w&&w.length===7?w:null; }
function shortDay(){ return X().short===H.day(); }
function what(){ if(shortDay()) return 'Five easy minutes'; var w=week(), i=(D(H.day()).getDay()+6)%7; return w?KIND[w[i]]:(H.planned()||KIND.Easy); }
function told(){ /* one honest line about today's row against the last ten */
  var s=H.state(), p=past().filter(function(r){ return +r.m>0; }).slice(-10); if(!s.m||p.length<3) return '';
  var o=[], avg=p.reduce(function(a,r){return a+ +r.m;},0)/p.length, pr=H.peloton(H.day())||[], f=pr.map(function(x){return x.form||0;}).sort(function(a,b){return b-a;})[0], bf=0;
  past().forEach(function(r){ (H.peloton(r.d)||[]).forEach(function(x){ if(x.form>bf) bf=x.form; }); });
  if(p.every(function(r){return +r.m<s.m;})) o.push('Your longest row in the last '+(p.length+1)+'.'); else if(s.m>avg*1.1) o.push('Longer than usual for you.');
  if(f&&bf&&f>bf) o.push('Cleanest form yet.'); var a=H.awards(); if(a.length) o.push(a.join(', ')+'.'); return o.join(' '); }
var card={
row:function(){ var s=H.state(), y=H.sync(), pay=H.rowPays();
  if(s.row&&s.sub) return '<div class="hd"><h2>Row</h2><span class="ok">Covered'+(pay?', +'+pay:'')+'</span></div><p>'+(XD().sub==='class'||H.classRow()?'A class stands in for the row today.':'A travel workout stands in for the row today.')+'</p><div class="lks"><button type="button" class="lk" data-a="unrow">Undo</button></div>';
  if(s.row){ var pr=H.peloton(H.day())||[], b=pr.slice().sort(function(a,c){return (c.m||0)-(a.m||0);})[0]||{};
    var st=[[T(s.secs),'time'],[s.m&&s.secs?T1(s.secs*500/s.m):'–','per 500 m']]; if(b.form) st.push([b.form+'%','form']); else if(s.sk&&s.secs) st.push([Math.round(s.sk*60/s.secs),'strokes a minute']);
    var more=[b.w?b.w+' watts':'',b.spm?b.spm+' strokes a minute':'',b.cls&&b.cls!=='Just Row'?esc(b.cls):'',pr.length>1?pr.length+' rows today':''].filter(Boolean).join(', ');
    return '<div class="hd"><h2>Row</h2><span class="ok">'+(pr.length?'From Peloton':'Logged')+(pay?', +'+pay:'')+'</span></div><div class="n tkbig">'+N(s.m)+'<small> m</small></div><div class="three st">'+st.map(function(q){return '<div><b>'+q[0]+'</b><span>'+q[1]+'</span></div>';}).join('')+'</div>'+
    (more?'<p class="mut">'+more+'</p>':'')+(told()?'<p>'+esc(told())+'</p>':'')+feel('row')+'<div class="lks"><button type="button" class="lk" data-a="sync"'+(y.busy?' disabled':'')+'>'+(y.busy?'Looking…':'Rowed again? Check once more')+'</button><button type="button" class="lk" data-a="unrow">Undo</button></div>'; }
  var msg=y.busy?(y.state==='looking'?'Your Mac is reading Peloton now.':'Asking your Mac to look at Peloton.')+' You can close this, the row will be here when you come back.'
    :y.state==='none'?'Peloton doesn’t show a row from today yet. It can lag a few minutes after you finish.'
    :y.state==='late'?'Your Mac didn’t answer, so it’s probably asleep. Nothing is lost: the 4am check finds the row and pays its points.'
    :y.state==='error'?esc(y.note||'That check didn’t work.')+' The 4am check will still find the row.'
    :y.state==='off'?'The sync button isn’t switched on yet. The 4am check still finds the row.'
    :'Done rowing? Nothing to type.';
  return '<div class="hd"><h2>Row</h2><span class="mut">'+esc(what())+'</span></div><p role="status">'+msg+'</p><button type="button" class="pri'+(y.busy?' busy':'')+'" data-a="sync"'+(y.busy?' disabled':'')+'>'+(y.busy?'<i class="dots" aria-hidden="true"></i>Looking':y.state==='none'||y.state==='late'||y.state==='error'?'Check again':'Sync my row')+'</button>'+
  '<div class="lks"><button type="button" class="lk" data-a="class">Took a class instead</button><button type="button" class="lk" data-a="travel">No rower today</button></div>'; },
push:function(){ var s=H.state(), l=sets(), p=past().filter(function(r){return +r.pu>0;}).slice(-1)[0];
  return '<div class="hd"><h2>Push-ups</h2><span class="mut">'+(l.length>1?l.join(' + '):p&&!s.pu?'last time '+p.pu:'')+'</span></div><div class="n tkbig">'+s.pu+'</div><button type="button" class="'+(s.pu?'tksec':'pri')+'" data-a="count">Count them for me</button><div class="four4">'+[5,10,20].map(function(n){return '<button type="button" class="tksec" data-a="add" data-n="'+n+'" aria-label="Add '+n+'">+'+n+'</button>';}).join('')+'<button type="button" class="tksec" data-a="type" data-id="push" aria-expanded="'+(V.type==='push')+'">Type</button></div>'+typer('push','How many?')+
  (H.classToday()&&!s.pu?'<p class="mut">Your strength class already covers this today.</p>':'')+(s.pu?'<div class="lks"><button type="button" class="lk" data-a="unpush">Undo last set</button></div>':'<p class="mut">Put the phone on the floor under your face and tap it with your nose at the bottom of each one.</p>'); },
plank:function(){ var s=H.state(), h=holds();
  return '<div class="hd"><h2>Plank</h2><span class="mut">'+(h.length>1?h.map(T).join(', '):'')+'</span></div>'+(s.pk?'<div class="n tkbig">'+T(longest())+'</div>'+feel('plank'):'<p>No clock and no record on screen. Hold until you’re done, then see how you did.</p>')+
  (H.classToday()&&!s.pk?'<p class="mut">Your strength class already covers this today.</p>':'')+'<button type="button" class="'+(s.pk?'tksec':'pri')+'" data-a="plank">'+(s.pk?'Hold again':'Start')+'</button>'+
  '<button type="button" class="sw" data-a="voice" aria-pressed="'+(X().voice!==false)+'"><span><b>Talk to me</b><br><span class="mut">Your face is at the floor, so the encouragement is spoken too.</span></span><i></i></button><div class="lks">'+(s.pk?'<button type="button" class="lk" data-a="unhold">Undo last hold</button>':'')+'<button type="button" class="lk" data-a="type" data-id="plank" aria-expanded="'+(V.type==='plank')+'">Type a time</button></div>'+typer('plank','Seconds, or 1:15'); }};
function typer(id,ph){ return V.type===id?'<div class="ty"><input type="text" inputmode="'+(id==='plank'?'text':'numeric')+'" id="tdkType" maxlength="5" placeholder="'+ph+'" aria-label="'+ph+'" autocomplete="off"><button type="button" class="pri" data-a="typed" data-id="'+id+'">Add</button></div>':''; }
var FEEL=['Easy','Hard','All I had'];
function feel(k){ var f=(XD().feel||{})[k]; return '<div class="fl"><span class="mut">How did it feel?</span><div class="three">'+FEEL.map(function(q){return '<button type="button" class="tkchip" data-a="feel" data-id="'+k+'" data-n="'+q+'" aria-pressed="'+(f===q)+'">'+q+'</button>';}).join('')+'</div></div>'; }
function extra(q){ var v=(XD().xv||{})[q.id]; return '<div class="hd"><h2>'+esc(q.n)+'</h2><span class="mut">your own drill, no points</span></div>'+(v?'<div class="n tkbig">'+(q.kind==='h'?T(v):q.kind==='t'?'Done':v)+'</div>':'')+
  (q.kind==='c'?'<div class="three">'+[5,10,20].map(function(n){return '<button type="button" class="tksec" data-a="xadd" data-n="'+n+'">+'+n+'</button>';}).join('')+'</div>':q.kind==='h'?'<button type="button" class="'+(v?'tksec':'pri')+'" data-a="plank">'+(v?'Again':'Start')+'</button>':v?'':'<button type="button" class="pri" data-a="xtick">Mark done</button>')+
  (v?'<div class="lks"><button type="button" class="lk" data-a="xclear">Undo</button></div>':''); }
function lane(){ return '<section class="lane"><div class="wat"></div><div class="dawn"></div><i class="buoy a"></i><i class="buoy b"></i><i class="fin"></i><div class="boat"><i class="wake"></i><i class="hull"></i></div><div class="stops"></div></section>'; }
function stops(){ var L=DR(), n=L.filter(function(x){return x.ok;}).length, all=n===L.length;
  if(!V.sel||!L.some(function(x){return x.id===V.sel;})) V.sel=(L.filter(function(x){return !x.ok;})[0]||L[0]).id;
  var la=root.querySelector('.lane'); if(!la) return; la.style.setProperty('--p',(n/L.length).toFixed(3)); la.classList.toggle('all',all);
  la.querySelector('.stops').innerHTML=L.map(function(x){ return '<button type="button" data-a="sel" data-id="'+esc(x.id)+'" class="'+(x.ok?'ok':'')+(x.id===V.sel?' on':'')+'" aria-pressed="'+(x.id===V.sel)+'"><b>'+esc(x.n)+'</b>'+(x.ok?'✓ ':'')+x.v+'</button>'; }).join('');
  /* sound and the check on the change itself, never on a redraw or a reload */
  var core=L.slice(0,3), key=H.day(), P=V.prev; if(P&&P.d===key){ var fresh=L.filter(function(x){return x.ok&&!P[x.id];}); if(fresh.length){ core.every(function(x){return x.ok;})&&!core.every(function(x){return P[x.id];})?H.fx.drill():H.fx.station(); } }
  V.prev={d:key}; L.forEach(function(x){ V.prev[x.id]=x.ok; });
  var x=L.filter(function(q){return q.id===V.sel;})[0], nx=L.filter(function(q){return !q.ok;})[0], c=root.querySelector('.tkcard'), ae=document.activeElement, typed=ae&&ae.id==='tdkType'?ae.value:null;
  c.innerHTML=(all?'<h3 class="ok">That’s the whole day. Well fought.'+(H.streak()>1?' Row streak: '+H.streak()+' days.':'')+'</h3>':'')+(x.x?extra(x.x):card[x.id]())+(nx&&x.ok?'<button type="button" class="pri" data-a="sel" data-id="'+esc(nx.id)+'">Next: '+esc(nx.n.toLowerCase())+'</button>':'');
  if(V.type){ var i=c.querySelector('#tdkType'); if(i){ if(typed!=null) i.value=typed; i.focus({preventScroll:true}); } } }
var P={};
P.today=function(){ return '<div class="slot wake-s"></div><section class="tkcard pn"></section><section class="cuphost"></section><section class="pn"><button type="button" class="sw" data-a="short" aria-pressed="'+shortDay()+'"><span><b>Short on time</b><br><span class="mut">'+(shortDay()?'Five easy minutes, one set and one hold is a full day.':'Shrinks today. It still counts as a full day.')+'</span></span><i></i></button><button type="button" class="sw" data-a="sound" aria-pressed="'+H.fx.soundOn()+'"><span><b>Sounds</b></span><i></i></button></section>'; };

/* ── progress ── */
function hist(){ var by={}, t=H.day(), s=H.state(), o=[]; H.rows().forEach(function(r){ if(r&&r.d) by[r.d]=r; });
  for(var i=34;i>=0;i--){ var d=back(t,i), r=by[d]||{}, p=H.peloton(d)||[], top=p.slice().sort(function(a,b){return (b.m||0)-(a.m||0);})[0];
    var q=d===t?{m:s.m,secs:s.secs,row:s.row,sub:s.sub,pu:s.pu,pk:longest()}:{m:+r.m||0,secs:+r.rs||0,row:r.wk===1,sub:!!r.sub,pu:+r.pu||0,pk:dayHold(Object.assign({d:d},r))};
    q.d=d; q.cls=H.strength(d); q.pace=p.length&&q.m&&q.secs?q.secs*500/q.m:0; q.form=top&&top.form||0; q.w=top&&top.w||0; q.feel=(X().days[d]||{}).feel||{}; q.xv=(X().days[d]||{}).xv||{}; o.push(q); } return o; }
var MET={pace:['Row pace','per 500 m',T,1],form:['Form','',function(v){return Math.round(v)+'%';}],w:['Power','watts',function(v){return Math.round(v);}],pu:['Push-ups','a day',function(v){return Math.round(v);}],pk:['Plank','',T]};
P.progress=function(){ var h=hist(), i=V.pick==null?h.length-1:V.pick, x=h[i], n=h.filter(function(q){return q.row||q.pu||q.pk||q.cls;}).length, f=(D(h[0].d).getDay()+6)%7, w=H.week(), b=H.bests(), goal=H.W.metersGoal, mg=H.W.monthMeters, mo=H.month();
  if(!V.met) V.met=['pace','pu','pk'].filter(function(k){return h.filter(function(q){return q[k];}).length>2;})[0]||'pace';
  var ex=X().drills.filter(function(q){return x.xv[q.id];}).map(function(q){ return esc(q.n)+' '+(q.kind==='h'?T(x.xv[q.id]):q.kind==='t'?'done':x.xv[q.id]); });
  var bits=[x.sub?'A class or travel workout in place of the row':x.m?N(x.m)+' m'+(x.pace?' at '+T(x.pace):'')+(x.form?', form '+x.form+'%':''):'No row',x.cls?'strength class':'',x.pu?pl(x.pu,'push-up'):'',x.pk?T(x.pk)+' plank':''].concat(ex).filter(Boolean).join(', ');
  var fe=[x.feel.row?'the row felt '+(x.feel.row==='All I had'?'like all you had':x.feel.row.toLowerCase()):'',x.feel.plank?'the plank felt '+(x.feel.plank==='All I had'?'like all you had':x.feel.plank.toLowerCase()):''].filter(Boolean).join(', '); fe=fe&&fe.charAt(0).toUpperCase()+fe.slice(1)+'.';
  return '<section class="pn"><div class="hd"><h2>This week</h2><span class="mut">Monday pays +'+w.pays+'</span></div><div class="two st"><div><b>'+w.rows+'<small> of 7</small></b><span>rows</span></div><div><b>'+N(w.m)+'</b><span>meters of '+N(goal)+'</span></div></div><div class="tkbar"><i style="width:'+Math.min(100,w.m/goal*100)+'%"></i></div><p class="mut">'+esc(w.next)+'<br>This month: '+N(mo)+' of '+N(mg)+' m'+(mo>=mg?', goal met':'')+'.'+(w.last?'<br>'+esc(w.last):'')+'</p></section>'+
  '<section class="pn"><h2>You showed up '+n+' of the last 35 days</h2><div class="cal">'+'MTWTFSS'.split('').map(function(c){return '<span>'+c+'</span>';}).join('')+new Array(f+1).join('<span></span>')+h.map(function(q,j){ return '<button type="button" data-a="pick" data-n="'+j+'" class="'+(j===i?'on':'')+'" aria-label="'+D(q.d).toLocaleDateString('en-US',{month:'long',day:'numeric'})+'"><i class="'+(q.row?'r':'')+'"></i><i class="'+(q.pu||q.cls?'p':'')+'"></i><i class="'+(q.pk||q.cls?'k':'')+'"></i></button>'; }).join('')+'</div><div class="key"><span><i class="r"></i>Row</span><span><i class="p"></i>Push-ups</span><span><i class="k"></i>Plank</span></div><p><b>'+D(x.d).toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'})+'</b><br>'+bits+(fe?'<br><span class="mut">'+fe+'</span>':'')+'</p></section>'+
  '<section class="pn"><h2>Are you getting better?</h2><div class="tkchips">'+Object.keys(MET).map(function(k){return '<button type="button" class="tkchip" data-a="met" data-id="'+k+'" aria-pressed="'+(V.met===k)+'">'+MET[k][0]+'</button>';}).join('')+'</div><p class="fd"></p><svg class="ch" role="img" aria-label="Trend over the last five weeks"></svg></section>'+
  '<section class="pn"><h2>Bests</h2><div class="two st"><div><b>'+(b.k2?T(b.k2):'–')+'</b><span>2,000 meters on the Peloton</span></div><div><b>'+N(b.m)+' m</b><span>most meters in a day</span></div><div><b>'+(b.pu||0)+'</b><span>push-ups in a day</span></div><div><b>'+(Math.max(bestHold(),longest())?T(Math.max(bestHold(),longest())):'–')+'</b><span>plank</span></div></div><p class="mut">'+N(H.lifetime())+' meters rowed in all. Row streak: '+pl(H.streak(),'day')+'.</p></section>'; };
function chart(){ var s=root&&root.querySelector('.ch'); if(!s) return; var h=hist(), M=MET[V.met], low=M[3], P=[], w=s.clientWidth||320, H0=170, fd=root.querySelector('.fd');
  h.forEach(function(q,i){ if(q[V.met]) P.push([i,q[V.met]]); });
  if(P.length<3){ s.innerHTML=''; s.style.display='none'; fd.textContent='Not enough days yet. This fills in after three.'; return; } s.style.display='';
  var v=P.map(function(p){return p[1];}), a=Math.min.apply(null,v), b=Math.max.apply(null,v); if(b-a<1e-6){ b+=1; a-=1; }
  var i0=P[0][0], span=Math.max(1,34-i0), x=function(i){return 8+(i-i0)/span*(w-76);}, y=function(q){ var t=(q-a)/(b-a); return low?18+t*(H0-48):H0-30-t*(H0-48); };
  var avg=P.map(function(p,i){ var l=P.slice(Math.max(0,i-2),i+3); return [p[0],l.reduce(function(t,q){return t+q[1];},0)/l.length]; }), e=avg[avg.length-1], k=Math.max(1,Math.floor(P.length/3)), m=function(l){return l.reduce(function(t,q){return t+q[1];},0)/l.length;}, o=m(P.slice(0,k)), z=m(P.slice(-k)), ch=(z-o)/o*(low?-1:1);
  s.setAttribute('viewBox','0 0 '+w+' '+H0); s.innerHTML='<g class="dt">'+P.map(function(p){return '<circle cx="'+x(p[0])+'" cy="'+y(p[1])+'" r="4"/>';}).join('')+'</g><path class="ln" d="M'+avg.map(function(p){return x(p[0]).toFixed(1)+' '+y(p[1]).toFixed(1);}).join('L')+'"/><circle class="en" cx="'+x(e[0])+'" cy="'+y(e[1])+'" r="6"/><text class="vl" x="'+(x(e[0])+12)+'" y="'+(y(e[1])+6)+'">'+M[2](e[1])+'</text><text x="0" y="'+(H0-4)+'">'+D(h[i0].d).toLocaleDateString('en-US',{month:'short',day:'numeric'})+'</text><text x="'+(w-60)+'" y="'+(H0-4)+'" text-anchor="end">today</text>';
  var u=M[1]?' '+M[1]:''; fd.textContent=(ch>.015?'Yes. ':ch<-.015?'Not lately. ':'About the same. ')+M[0]+' went from about '+M[2](o)+' to '+M[2](z)+u+'. Dots are single days, the line smooths them.'; }

/* ── plan ── */
function goals(){ var b=H.bests(), g=[['2k','2,000 meters under 9:00',b.k2?(b.k2>=540?Math.floor(b.k2-540)+1+' seconds to find from your best, '+T(b.k2)+'. One test a week, the rest easy.':'Done, at '+T(b.k2)+'. Time for a new one.'):'One test a week, the rest easy.'],
  ['mo','Row '+N(H.W.monthMeters)+' meters this month',N(H.month())+' so far. Long rows count the same.'],['wa','Ready for real water by summer','Longer steady rows, form before speed.']], x=X().goal||{};
  if(x.txt) g.push(['own',x.txt,'Your own goal.']); return g; }
P.plan=function(){ var g=(X().goal||{}).k, w=week()||['Easy','Easy','Easy','Easy','Easy','Easy','Easy'], ti=(D(H.day()).getDay()+6)%7, x=X();
  return '<section class="pn"><h2>What are you training for?</h2>'+goals().map(function(q){return '<button type="button" class="li" data-a="goal" data-id="'+q[0]+'" aria-pressed="'+(g===q[0])+'"><span><b>'+esc(q[1])+'</b><br><span class="mut">'+esc(q[2])+'</span></span><em>'+(g===q[0]?'✓':'')+'</em></button>';}).join('')+(V.own?'<div class="ty"><input type="text" id="tdkOwn" maxlength="60" placeholder="Your goal" aria-label="Your goal"><button type="button" class="pri" data-a="owned">Save</button></div>':'<div class="lks"><button type="button" class="lk" data-a="own">'+((x.goal||{}).txt?'Change your own goal':'Write your own')+'</button></div>')+'</section>'+
  '<section class="pn"><div class="hd"><h2>Your week</h2><span class="mut">tap a day to change it</span></div><div class="wk">'+w.map(function(k,i){return '<button type="button" class="'+k+(i===ti?' now':'')+'" data-a="wk" data-n="'+i+'" aria-label="'+['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][i]+': '+k+', change"><b>'+'MTWTFSS'[i]+'</b>'+k+'</button>';}).join('')+'</div><p class="mut">A guide only. Any row counts, any day.</p></section>'+
  '<section class="pn"><h2>Your own drills</h2><p class="mut">Anything you count, hold or tick. It joins the lane and the calendar. No points.</p>'+x.drills.map(function(q){return '<div class="li"><span>'+esc(q.n)+'<br><span class="mut">'+({c:'count',h:'hold',t:'tick'})[q.kind]+'</span></span><button type="button" class="lk" data-a="xdrop" data-id="'+esc(q.id)+'">Remove</button></div>';}).join('')+(x.drills.length<6?'<input type="text" id="tdkNew" maxlength="18" placeholder="Dead hang, squats, stretch" aria-label="Name of the drill" value="'+esc(V.form)+'"><div class="tkchips">'+[['c','Count'],['h','Hold'],['t','Tick']].map(function(k){return '<button type="button" class="tkchip" data-a="kind" data-id="'+k[0]+'" aria-pressed="'+(V.kind===k[0])+'">'+k[1]+'</button>';}).join('')+'</div><button type="button" class="tksec" data-a="xnew">Add it</button>':'')+'</section>'+
  '<section class="pn"><h2>Classes this week</h2><div class="slot classes-s"></div></section>'; };

/* ── drawing ── */
function paint(){ if(!H) return; paintCups(); if(!root) return;
  if(!root.isConnected){ return; }
  if(V.day&&V.day!==H.day()){ V.pick=null; V.type=null; V.sel=null; } V.day=H.day();
  var k=V.tab; if(root._k!==k){ root._k=k; root.querySelector('.tabs').innerHTML=['today','progress','plan'].map(function(t){return '<button type="button" data-a="tab" data-id="'+t+'" aria-pressed="'+(k===t)+'">'+t.charAt(0).toUpperCase()+t.slice(1)+'</button>';}).join(''); root.querySelector('.body').innerHTML=''; }
  root.classList.toggle('plain',k!=='today');
  var b=root.querySelector('.body'), a=document.activeElement, id=a&&b.contains(a)&&!a.closest('.slot')?[a.getAttribute('data-a'),a.getAttribute('data-id'),a.getAttribute('data-n'),a.id]:null, val=a&&a.tagName==='INPUT'?a.value:null;
  [].slice.call(b.querySelectorAll('.slot')).forEach(function(s){ while(s.firstChild) s.removeChild(s.firstChild); });
  if(k==='today'&&b.querySelector('.tkcard')){ var tmp=document.createElement('div'); tmp.innerHTML=P.today(); b.lastElementChild.innerHTML=tmp.lastElementChild.innerHTML; } else b.innerHTML=P[k]();
  slot('.wake-s',H.slots.wake); slot('.classes-s',H.slots.classes);
  if(k==='today'){ stops(); paintCups(); } if(k==='progress') chart();
  if(id&&!b.contains(document.activeElement)){ var q=[].slice.call(b.querySelectorAll('button,input')).filter(function(z){return id[3]?z.id===id[3]:z.getAttribute('data-a')===id[0]&&z.getAttribute('data-id')===id[1]&&z.getAttribute('data-n')===id[2];})[0]; if(q){ if(val!=null&&q.tagName==='INPUT') q.value=val; q.focus({preventScroll:true}); } } }
function slot(q,f){ var s=root.querySelector(q); if(!s) return; var e=f&&f(); if(e) s.appendChild(e); s.style.display=e?'':'none'; }

/* ── the full screen: the plank, a set of push-ups, any drill you hold ── */
var F=null, run=null;
var LINES=['Long neck. Eyes on the floor.','Push the floor away.','Squeeze your glutes.','Breathe low and slow.','Hips level.','Shoulders away from your ears.','Loosen your jaw.','You look steady.','Nothing to count. Just hold.','Stay with this breath.','Elbows under your shoulders.','Strong. Stay there.','Let the work settle in.','Good day to hold.','Quiet face, tight middle.','You’ve got this one.','Ribs down.','Heels back.','One more slow breath.','This is the part that counts.','Steady hands.','Long line, head to heels.'];
function speak(t){ if(X().voice===false) return; try{ speechSynthesis.cancel(); var u=new SpeechSynthesisUtterance(t), v=speechSynthesis.getVoices().filter(function(q){return /^en[-_]US/i.test(q.lang);}); u.voice=v.filter(function(q){return /premium|enhanced|natural/i.test(q.name);})[0]||v.filter(function(q){return /samantha|ava|allison/i.test(q.name);})[0]||null; u.lang='en-US'; u.rate=.94; speechSynthesis.speak(u); }catch(e){} }
function hush(){ try{ speechSynthesis.cancel(); }catch(e){} }
function store(r){ try{ r?localStorage.setItem(KEY,JSON.stringify(r)):localStorage.removeItem(KEY); }catch(e){} }
function full(){ if(!F){ F=document.createElement('div'); F.className='tdk tdkf'; F.setAttribute('role','dialog'); F.setAttribute('aria-modal','true'); F.tabIndex=-1; document.body.appendChild(F);
    F.addEventListener('click',function(e){ if(run&&run.k==='hold'){ e.stopPropagation(); stop(); return; } onTap(e); });
    F.addEventListener('pointerdown',function(e){ if(!run||run.k!=='count'||e.target.closest('button')) return; run.n++; F.querySelector('.cn').textContent=run.n; run.n%10?H.fx.tick():H.fx.station(); });
    document.addEventListener('keydown',function(e){ if(!F.classList.contains('on')) return; if(e.key==='Escape'||(run&&run.k==='hold'&&(e.key===' '||e.key==='Enter'))){ e.preventDefault(); e.stopPropagation(); if(run&&run.k==='hold') stop(); else if(run&&run.k==='count') A.cdone(); else if(!V.ask) A.close(); } },true);
    document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible'&&run&&run.k==='hold') lock(); }); }
  F.classList.add('on'); document.documentElement.classList.add('tdk-lock'); F.focus({preventScroll:true}); return F; }
/* The lock class also colours the strip iOS leaves under a home-screen page (WebKit 313800), so every way out puts it back.
   The body fades its colour over two seconds, so that is held off for the moment of leaving. */
function shut(){ if(F){ F.className='tdk tdkf'; F.innerHTML=''; } var b=document.body, w=b.style.transition; b.style.transition='none'; document.documentElement.classList.remove('tdk-lock'); void getComputedStyle(b).backgroundColor; b.style.transition=w; paint(); }
function lock(){ try{ if(navigator.wakeLock) navigator.wakeLock.request('screen').then(function(l){ if(run&&run.k==='hold'){ run.wl=l; } else l.release(); }).catch(function(){}); }catch(e){} }
function say(t){ var e=F.querySelector('.say'); if(!e) return; e.style.opacity=0; setTimeout(function(){ var q=F.querySelector('.say'); if(q&&run){ q.textContent=t; q.style.opacity=1; } },RM?0:350); speak(t); }
/* No clock, no record, no progress bar, no pattern: the lines come at uneven gaps and the breathing light changes pace,
   so neither can be used to count. */
function hold(resume,x){ var now=Date.now(); run={k:'hold',ts:[],bag:[],x:x||null,t0:resume||now+LEAD*1000,date:H.day()}; if(!resume) store({t0:run.t0,date:run.date,x:run.x});
  full(); F.classList.add('sea'); F.innerHTML='<div class="orb"></div><div class="say">'+(resume?'Still holding':'Get set')+'</div><p class="mut hint">'+(resume?'Tap anywhere when you’re done':'Tap anywhere to cancel')+'</p>'; if(!resume) speak('Get set'); lock();
  var me=run, lt=function(f,ms){ me.ts.push(setTimeout(function(){ if(run===me) f(); },ms)); }, wait=function(a,b){ return (a+Math.random()*(b-a))*1000; };
  function talk(){ if(!me.bag.length) me.bag=LINES.slice().sort(function(){return Math.random()-.5;}); say(me.bag.pop()); lt(talk,wait(8,21)); }
  function breathe(up){ var s=3.4+Math.random()*2.2, o=F.querySelector('.orb'); if(!o) return; o.style.transitionDuration=s+'s'; o.classList.toggle('up',up); lt(function(){ breathe(!up); },s*1000); }
  function go(){ if(!resume){ H.fx.station(); say('Hold'); F.querySelector('.hint').textContent='Tap anywhere when you’re done'; } breathe(true); lt(talk,wait(6,12)); }
  resume?go():lt(go,LEAD*1000); }
function stop(){ var r=run; run=null; r.ts.forEach(clearTimeout); store(null); hush(); try{ r.wl&&r.wl.release(); }catch(e){}
  var s=Math.floor((Date.now()-r.t0)/1000)-EXIT; if(s<MIN){ shut(); return; }
  if(r.date!==H.day()||!H.ok()){ F.innerHTML='<h2>The day turned over during that hold.</h2><p class="mut">It was '+T(s)+', and it isn’t logged anywhere.</p><button type="button" class="pri" data-a="close">Done</button>'; return; }
  if(s>LONG){ V.ask={s:s,x:r.x}; F.innerHTML='<div class="n res">'+T(s)+'</div><h2>That’s longer than five minutes. Keep it?</h2><button type="button" class="pri" data-a="keep">Keep it</button><button type="button" class="tksec" data-a="drop">Throw it away</button>'; return; }
  result(s,r.x); }
function result(s,x){ var line, best=bestHold(), was=Math.max(best,longest()), us=usualHold();
  if(x){ var v=XD().xv||{}; v=Object.assign({},v); v[x]=Math.max(v[x]||0,s); xput({xv:v}); line='Held and logged.'; }
  else { var h=holds().concat([s]); if(!addHold(s,h)){ line='That didn’t save. Close this and add '+T(s)+' with Type a time.'; }
    else line=!was?'Your first one on record.':s>was?'A new best, by '+pl(s-was,'second')+'.':s===was?'That ties your best.':us&&s>us*1.05?'Longer than you usually hold.':'Held and logged. That’s the day’s plank.'; }
  H.fx.drill(); speak(line); F.classList.remove('sea'); F.classList.add('done');
  F.innerHTML='<div class="n res">'+T(s)+'</div><h2>'+line+'</h2>'+(x?'':feel('plank'))+(!x&&s<was?'<button type="button" class="lk" data-a="best">Show my best</button>':'')+'<button type="button" class="pri" data-a="close">Done</button>'; paint(); }
function addHold(s,h){ if(!H.put({plankSecs:H.state().pk+s})) return false; xput({holds:h}); return true; }
function addPush(n){ n=Math.max(0,Math.min(999,parseInt(n,10)||0)); if(!n) return; var l=sets().concat([n]); if(H.put({pushups:H.state().pu+n})) xput({sets:l}); }

/* ── taps ── */
var A={
'w+':function(){ H.cup('water',H.state().water+1); },'w-':function(){ H.cup('water',H.state().water-1); },shake:function(){ H.cup('vits',!H.state().shake); },cider:function(){ H.cup('cider',!H.state().cider); },recipe:function(){ H.recipe(); },
tab:function(d){ V.tab=d.id; V.type=null; }, sel:function(d){ V.sel=d.id; V.type=null; },
sync:function(){ H.fx.prime(); H.sync(true); }, 'class':function(){ if(H.put({workout:true,rowSub:true})) xput({sub:'class'}); }, travel:function(){ if(H.put({workout:true,rowSub:true})) xput({sub:'travel'}); }, unrow:function(){ if(H.put({workout:false,rowSub:false})) H.fx.undo(); },
add:function(d){ H.fx.prime(); addPush(d.n); }, unpush:function(){ var l=sets().slice(), n=l.pop()||0; if(H.put({pushups:Math.max(0,H.state().pu-n)})){ xput({sets:l}); H.fx.undo(); } },
count:function(){ H.fx.prime(); run={k:'count',n:0}; full(); F.innerHTML='<p class="mut">Tap anywhere for each one</p><div class="n cn" aria-live="polite">0</div><button type="button" class="tksec" data-a="cdone">Finish set</button>'; return 1; },
cdone:function(){ var n=run?run.n:0; run=null; addPush(n); shut(); return 1; },
plank:function(){ if(!H.ok()||run) return; H.fx.prime(); hold(0,V.sel!=='plank'?V.sel:null); return 1; },
unhold:function(){ var h=holds().slice(), n=h.pop()||0; if(H.put({plankSecs:Math.max(0,H.state().pk-n)})){ xput({holds:h}); H.fx.undo(); } },
keep:function(){ var q=V.ask; V.ask=null; result(q.s,q.x); return 1; }, drop:function(){ V.ask=null; shut(); return 1; }, close:function(){ shut(); return 1; },
best:function(d,b){ var p=document.createElement('p'); p.textContent='Your best is '+T(Math.max(bestHold(),longest()))+'.'; b.replaceWith(p); return 1; },
feel:function(d,b){ var f=Object.assign({},XD().feel); f[d.id]=f[d.id]===d.n?'':d.n; xput({feel:f}); [].slice.call(b.parentNode.children).forEach(function(z){ z.setAttribute('aria-pressed',z.getAttribute('data-n')===f[d.id]); }); return F&&F.contains(b)?1:0; },
type:function(d){ V.type=V.type===d.id?null:d.id; }, typed:function(d){ var i=root.querySelector('#tdkType'), t=i?i.value.trim():''; V.type=null; if(i) i.blur(); if(d.id==='push'){ addPush(t); return; }
  var m=t.match(/^(\d{1,2}):(\d{2})$/), s=m?+m[1]*60+ +m[2]:parseInt(t,10)||0; if(s>0&&s<=1800) addHold(s,holds().concat([s])); },
voice:function(){ xset({voice:X().voice===false}); }, short:function(){ xset({short:shortDay()?'':H.day()}); }, sound:function(){ var on=!H.fx.soundOn(); H.fx.setSound(on); if(on){ H.fx.prime(); H.fx.station(); } },
pick:function(d){ V.pick=+d.n; }, met:function(d){ V.met=d.id; }, goal:function(d){ xset({goal:Object.assign({},X().goal,{k:(X().goal||{}).k===d.id?'':d.id})}); }, own:function(){ V.own=true; setTimeout(function(){ var i=root.querySelector('#tdkOwn'); if(i) i.focus(); },0); },
owned:function(){ var t=root.querySelector('#tdkOwn').value.trim(); V.own=false; if(t) xset({goal:{k:'own',txt:t}}); },
wk:function(d){ var w=(week()||['Easy','Easy','Easy','Easy','Easy','Easy','Easy']).slice(); w[d.n]=ORD[(ORD.indexOf(w[d.n])+1)%5]; xset({wk:w}); }, kind:function(d){ V.kind=d.id; },
xnew:function(){ var n=V.form.trim(); if(!n) { var i=root.querySelector('#tdkNew'); if(i) i.focus(); return 1; } V.form=''; var id='x'+Date.now().toString(36); xset({drills:X().drills.concat([{id:id,n:n,kind:V.kind}])}); V.tab='today'; V.sel=id; },
xdrop:function(d){ xset({drills:X().drills.filter(function(q){return q.id!==d.id;})}); }, xadd:function(d){ xv(function(v){ return (v||0)+ +d.n; }); }, xtick:function(){ xv(function(){return 1;}); }, xclear:function(){ xv(function(){return 0;}); H.fx.undo(); }};
function xv(f){ if(!H.ok()) return; var v=Object.assign({},XD().xv); v[V.sel]=f(v[V.sel]); xput({xv:v}); }
function onTap(e){ var b=e.target.closest('[data-a]'); if(!b||b.disabled||!A[b.getAttribute('data-a')]) return; e.stopPropagation(); if(A[b.getAttribute('data-a')]({id:b.getAttribute('data-id'),n:b.getAttribute('data-n')},b)!==1) paint(); if(b.getAttribute('data-a')==='tab'&&root){ var t=root.querySelector('.tabs button[aria-pressed=true]'); if(t) t.focus({preventScroll:true}); } }
function onKey(e){ if(e.key!=='Enter'||e.target.tagName!=='INPUT') return; var m={tdkType:'typed',tdkOwn:'owned',tdkNew:'xnew'}[e.target.id]; if(!m) return; e.preventDefault(); var b=root.querySelector('[data-a="'+m+'"]'); if(b) b.click(); }

/* ── styles, all under .tdk ── */
var CSS='.tdk{--pn:#0c1420;--pn2:#17243655;--pn2:#172436;--ink:#e6edf4;--ink2:#a9b7c5;--amb:#f2b134;--cy:#5fd7e0;--bl:#5fa8d3;--ln:#26364a;--on:#0a1018;--dsp:var(--font-disp,Antonio,"Avenir Next Condensed","Arial Narrow",sans-serif);color:var(--ink);font:16px/1.45 var(--font-body,"IBM Plex Sans",-apple-system,sans-serif);font-variant-numeric:tabular-nums;letter-spacing:0;text-align:left}'+
':root[data-sky="day"] .tdk:not(.tdkf){--pn:#e6e9ed;--pn2:#cfd6de;--ink:#10151c;--ink2:#465260;--amb:#835000;--cy:#075f6a;--bl:#245f82;--ln:#abb3bd;--on:#fff}'+
'.tdk *{box-sizing:border-box;min-width:0}.tdk{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}.tdk .body{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}.tdk p,.tdk h2,.tdk h3{margin:0;color:inherit}.tdk h2,.tdk h3,.tdk .n{font-family:var(--dsp);font-weight:600;line-height:1.1;letter-spacing:.01em;text-transform:none}.tdk h2{font-size:25px}.tdk h3{font-size:20px}'+
'.tdk button,.tdk input{font:inherit;color:inherit;letter-spacing:0}.tdk button{border:0;background:none;padding:0;margin:0;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}.tdk button:active:not(:disabled){transform:scale(.97)}.tdk :focus-visible{outline:2px solid var(--bl);outline-offset:3px}'+
'.tdk .mut{color:var(--ink2);font-size:14px}.tdk .ok{color:var(--cy);font-weight:600}.tdk .pn{background:var(--pn);border-radius:22px;padding:18px;display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}.tdk .hd{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.tdk .hd>:last-child{text-align:right}'+
'.tdk .pri,.tdk .tksec{min-height:56px;border-radius:28px;font-weight:600;font-size:17px;padding:0 14px;width:100%}.tdk .pri{background:var(--amb);color:var(--on)}.tdk .tksec{background:var(--pn2)}.tdk .pri:disabled{background:var(--pn2);color:var(--ink);cursor:default}'+
'.tdk .lk{min-height:44px;color:var(--ink2);font-size:15px;text-decoration:underline;text-underline-offset:3px}.tdk .lks{display:flex;flex-wrap:wrap;gap:0 18px;margin:-4px 0 -8px}.tdk .tkbig{font-size:64px;font-weight:600}.tdk .tkbig small{font-size:26px}'+
'.tdk .two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.tdk .three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.tdk .four4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.tdk .st b{display:block;font:600 24px/1.2 var(--dsp)}.tdk .st b small{font-size:15px;color:var(--ink2)}.tdk .st span{font-size:14px;color:var(--ink2)}'+
'.tdk .ty{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}.tdk .ty .pri{width:auto;min-width:84px;min-height:50px}.tdk input[type=text]{width:100%;min-height:50px;border-radius:14px;border:1px solid var(--ink2);background:transparent;padding:0 14px;font-size:16px}.tdk input::placeholder{color:var(--ink2);opacity:1}'+
/* cups */
'.tdk .four{position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));height:96px;border-radius:24px;overflow:hidden;background:#0d1b2b;color:#e6edf4;isolation:isolate}.tdk .four .w{position:absolute;left:0;top:0;width:50%;height:100%;z-index:-1;overflow:hidden}.tdk .four .w>i{position:absolute;inset:0;background:linear-gradient(#1b74a8,#0f4f7c);transition:transform .6s cubic-bezier(.3,1.3,.5,1)}.tdk .four .w svg{position:absolute;left:0;bottom:calc(100% - 1px);width:200%;height:8px;fill:#1b74a8;animation:tdkw 5s linear infinite}@keyframes tdkw{to{transform:translateX(-50%)}}'+
'.tdk .four button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:14px;font-weight:500;border-left:1px solid #ffffff1c;height:96px;text-shadow:0 1px 3px #0008}.tdk .four [data-a="w-"]{border-left:0}.tdk .four [data-a="w-"]:disabled{opacity:.45}.tdk .four b{font:600 32px/1 var(--dsp)}.tdk .four b small{font-size:18px}.tdk .four button svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.tdk .four [aria-pressed=true]{color:#0a1018;text-shadow:none}.tdk .sh[aria-pressed=true]{background:#8fdf8d}.tdk .ci[aria-pressed=true]{background:#ffa24a}'+
'.tdk .lf{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:2px 4px 0}'+
/* the lane */
'.tdk .lane{position:relative;border-radius:22px;overflow:hidden;background:#04263f;height:262px;isolation:isolate;--p:0;container-type:inline-size}.tdk.plain .lane{display:none}.tdk .wat{position:absolute;inset:0 -400px 0 0;background:url(ART-water.webp) 0 0/400px;animation:tdkm 22s linear infinite;filter:brightness(1.35) saturate(1.15)}@keyframes tdkm{to{transform:translateX(-400px)}}.tdk .lane::after{content:"";position:absolute;inset:0;background:linear-gradient(#0000 45%,#03101ce6);z-index:1;pointer-events:none}'+
'.tdk .dawn{position:absolute;inset:0;background:linear-gradient(100deg,#0000 20%,#f2a13466 80%,#ffd28a99);mix-blend-mode:screen;opacity:calc(var(--p)*.6);transition:opacity 1.6s}.tdk .lane.all .dawn{opacity:1}'+
'.tdk .buoy{position:absolute;left:0;right:-60px;height:7px;background:radial-gradient(circle at 3.500px 3.500px,var(--c) 0 3px,#0000 3.500px) 0 0/30px 7px;animation:tdkb 1.65s linear infinite}@keyframes tdkb{to{transform:translateX(-30px)}}.tdk .buoy.a{top:18px;--c:#f2b134}.tdk .buoy.b{top:168px;--c:#e6edf4}.tdk .fin{position:absolute;right:10px;top:25px;height:143px;width:14px;background:repeating-conic-gradient(#fff 0 25%,#04101c 0 50%) 0 0/14px 14px;opacity:.85}'+
'.tdk .boat{position:absolute;top:20px;left:0;width:206px;height:156px;transition:transform 1.8s cubic-bezier(.3,.7,.2,1);transform:translateX(calc(-14px + var(--p)*(100cqw - 206px + 14px - 22px)))}.tdk .hull{position:absolute;inset:0;background:url(ART-boat.webp) 0 0/400% 400%;animation:tdkr 2.600s steps(1) infinite;filter:drop-shadow(-3px 5px 4px #0009)}.tdk .wake{position:absolute;right:96%;top:50%;width:200px;height:26px;margin-top:-13px;background:linear-gradient(90deg,#0000,#cfeef855);clip-path:polygon(0 0,100% 44%,100% 56%,0 100%);filter:blur(2px)}@keyframes tdkr{FRAMES}'+
'.tdk .stops{position:absolute;left:8px;right:8px;bottom:8px;z-index:2;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.tdk .lane:has(.stops>:nth-child(4)){height:326px}.tdk .stops button{min-height:58px;border-radius:16px;font-size:14px;color:#dcebf5;border:2px solid transparent;background:#06182bd9;line-height:1.25;padding:4px}.tdk .stops b{display:block;font:600 17px/1.2 var(--dsp);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tdk .stops .on{border-color:#f2b134}.tdk .stops .ok{background:#5fd7e0;color:#0a1018;font-weight:500}.tdk .stops .ok.on{border-color:#fff}'+
'.tdk .tabs{display:grid;grid-template-columns:repeat(3,1fr);background:var(--pn);border-radius:24px;padding:4px}.tdk .tabs button{min-height:44px;border-radius:20px;font-weight:600;color:var(--ink2)}.tdk .tabs [aria-pressed=true]{background:var(--bl);color:var(--on)}'+
'.tdk .sw{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;width:100%;text-align:left}.tdk .sw>i{flex:none;width:52px;height:32px;border-radius:16px;background:#5b6b7d;position:relative}.tdk .sw>i::after{content:"";position:absolute;left:4px;top:4px;width:24px;height:24px;border-radius:50%;background:#fff;transition:transform .15s}.tdk .sw[aria-pressed=true]>i{background:#1f8f9b}.tdk .sw[aria-pressed=true]>i::after{transform:translateX(20px)}'+
'.tdk .tkchips{display:flex;gap:6px;flex-wrap:wrap}.tdk .tkchip{min-height:44px;padding:0 13px;border-radius:22px;background:var(--pn2);font-size:15px;font-weight:500}.tdk .tkchip[aria-pressed=true]{background:var(--cy);color:var(--on)}.tdk .fl{display:grid;gap:8px}.tdk .fl .tkchip{padding:0 4px}'+
'.tdk .dots{display:inline-block;width:18px;height:18px;border-radius:50%;border:3px solid currentColor;border-right-color:#0000;margin-right:10px;vertical-align:-3px;animation:tdks .9s linear infinite}@keyframes tdks{to{transform:rotate(1turn)}}'+
'.tdk .cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.tdk .cal span{text-align:center;font-size:13px;color:var(--ink2)}.tdk .cal button{min-height:46px;border-radius:10px;background:var(--pn2);display:grid;gap:3px;padding:6px;grid-template-rows:repeat(3,1fr);border:2px solid transparent}.tdk .cal i{border-radius:3px;background:var(--ln)}.tdk .cal .r,.tdk .key .r{background:#3fa9dd}.tdk .cal .p,.tdk .key .p{background:#f2b134}.tdk .cal .k,.tdk .key .k{background:#5fd7e0}:root[data-sky="day"] .tdk .cal .p,:root[data-sky="day"] .tdk .key .p{background:#a86a00}:root[data-sky="day"] .tdk .cal .k,:root[data-sky="day"] .tdk .key .k{background:#0d7f8c}.tdk .cal .on{border-color:var(--ink)}.tdk .key{display:flex;gap:14px;font-size:14px;color:var(--ink2);flex-wrap:wrap}.tdk .key i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px}'+
'.tdk .tkbar{height:10px;border-radius:5px;background:var(--ln);overflow:hidden}.tdk .tkbar i{display:block;height:100%;border-radius:5px;background:var(--cy)}.tdk .ch{width:100%;height:170px;display:block}.tdk .ch text{fill:var(--ink2);font-size:13px}.tdk .ch .vl{fill:var(--ink);font:600 17px var(--dsp)}.tdk .ch .dt{fill:var(--bl);fill-opacity:.5}.tdk .ch .ln{fill:none;stroke:var(--cy);stroke-width:4;stroke-linejoin:round;stroke-linecap:round}.tdk .ch .en{fill:var(--ink)}'+
'.tdk .wk{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}.tdk .wk button{min-height:74px;border-radius:14px;background:var(--pn2);font-size:13px;display:grid;align-content:center;justify-items:center;gap:4px;border:2px solid transparent}.tdk .wk b{font:600 17px/1 var(--dsp)}.tdk .wk .now{border-color:var(--ink)}.tdk .wk .Test{background:#f2b134;color:#0a1018}.tdk .wk .Long{background:#226d98;color:#fff}.tdk .wk .Class{background:#4d5fb0;color:#fff}.tdk .wk .Off{background:none;color:var(--ink2);box-shadow:inset 0 0 0 1px var(--ln)}'+
'.tdk .li{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;padding:8px 0;border-top:1px solid var(--ln);width:100%;text-align:left}.tdk h2+.li{border-top:0}.tdk .li em{font-style:normal;color:var(--cy);font-weight:600;flex:none}.tdk .slot .wtr,.tdk .slot .str-menu{background:none!important;border:0!important;padding:0!important;margin:0;box-shadow:none}.tdk .slot .wtr-top .wtr-k{display:none}.tdk .slot .wtr-v{font:600 24px/1.2 var(--dsp);color:var(--ink)}.tdk .slot .wtr-v small{font:14px var(--font-body,sans-serif);color:var(--ink2)}.tdk .slot .g-body{border:0;background:none;margin:4px 0 0;padding:0}.tdk .slot .row{display:flex;align-items:center;gap:14px;min-height:52px;padding:6px 0;margin:0;border:0;border-top:1px solid var(--ln);font-size:16px;color:var(--ink);background:none}.tdk .slot .row:first-child{border-top:0}.tdk .slot .ck{width:26px;height:26px;accent-color:#1f8f9b;flex:none;margin:0}.tdk .slot .r-txt{flex:1;color:var(--ink);font-size:16px}.tdk .slot .wtr-note{font-size:14px;color:var(--ink2);margin:8px 0 0}.tdk .slot .wtr-note.done{color:var(--cy)}'+
'.tdk .classes-s>div>*+*{margin-top:22px!important}.tdk .str-head{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:4px}.tdk .str-head .lbl{font:600 17px var(--dsp)!important;letter-spacing:.04em!important;color:var(--ink)!important}.tdk .str-sub,.tdk .str-m,.tdk .str-foot{font-size:14px;color:var(--ink2)}.tdk .str-row{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:60px;padding:8px 0;border-top:1px solid var(--ln)}.tdk .str-t{font-size:16px;font-weight:600;color:var(--ink)}.tdk .str-act{display:flex;gap:8px;flex:none}.tdk .str-act button,.tdk .str-act a{min-height:44px;padding:0 14px;border-radius:22px;background:var(--pn2);color:var(--ink);font-size:15px;font-weight:600;text-decoration:none;display:inline-flex;align-items:center}.tdk .str-act .on{background:var(--cy);color:var(--on)}.tdk .str-foot{margin-top:8px}.tdk .wake-s{background:var(--pn);border-radius:22px;padding:6px 18px}.tdk .wake-s .str-row{border:0}.tdk .wake-s .lbl{display:none}.tdk .wake-s .str-sub{font-size:15px;color:var(--ink)}'+
/* full screen */
'.tdkf{position:fixed;inset:0;z-index:9000;background:radial-gradient(120% 70% at 50% 78%,#17557a,#0a2338 55%,#04101c);display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:28px;gap:22px;user-select:none;-webkit-user-select:none;touch-action:manipulation;overflow:hidden}.tdkf.on{display:flex}.tdkf:focus{outline:0}.tdkf.sea{background:#04101c url(ART-sea.webp) 50% 40%/cover;justify-content:flex-end;padding-bottom:calc(9vh + env(safe-area-inset-bottom))}.tdkf::before{content:"";position:absolute;inset:auto 0 0;height:130px;background:linear-gradient(#030f1b00,#030f1b calc(100% - 8px));pointer-events:none}.tdkf.sea::before{inset:50% 0 0;height:auto;background:linear-gradient(to top,#030f1b 8px,#030f1b00 120px),linear-gradient(#0000,#03101ce8 55%)}.tdkf>*{position:relative}'+
'.tdkf .orb{position:absolute;left:50%;top:38%;width:150vmin;height:150vmin;margin:-75vmin;border-radius:50%;background:radial-gradient(circle,#ffc873a6,#f2a13455 22%,#f2a13418 45%,#0000 66%);mix-blend-mode:screen;transform:scale(.55);opacity:.65;transition:transform 4s ease-in-out,opacity 4s ease-in-out;pointer-events:none}.tdkf .orb.up{transform:scale(1);opacity:1}.tdkf .say{font:600 36px/1.15 var(--dsp);min-height:84px;max-width:330px;transition:opacity .5s;display:flex;align-items:center;justify-content:center;text-shadow:0 2px 14px #000c}.tdkf .mut{color:#d5e0ea;font-size:16px}.tdkf .pri,.tdkf .tksec,.tdkf .fl{max-width:340px;width:100%}.tdkf .res{font-size:112px;color:#5fd7e0}.tdkf.done .res{animation:tdkp .7s cubic-bezier(.2,1.5,.4,1)}@keyframes tdkp{from{transform:scale(.6);opacity:0}}.tdkf .cn{font-size:190px}html.tdk-lock,html.tdk-lock body{overflow:hidden!important;background:#030f1b!important;transition:none!important}'+
'@media(min-width:620px){.tdk .lane{height:280px}}@media(prefers-reduced-motion:reduce){.tdk *,.tdkf *{animation:none!important;transition:none!important}}';
function css(){ if(document.getElementById('tdkCss')) return; var f='',i; for(i=0;i<16;i++) f+=(i*6.25)+'%{background-position:'+(i%4*100/3).toFixed(3)+'% '+((i>>2)*100/3).toFixed(3)+'%}'; var s=document.createElement('style'); s.id='tdkCss'; s.textContent=CSS.replace('FRAMES',f).replace(/url\(ART-(\w+)\.webp\)/g,function(m,n){ return 'url("'+H.art(n)+'")'; }); document.head.appendChild(s); }

window.addEventListener('resize',function(){ if(root&&root.isConnected&&V.tab==='progress') chart(); });
window.TRAINING={
  init:function(h){ H=h; css(); return this; },
  mount:function(el){ root=el; el.classList.add('tdk'); el._k=null; el.innerHTML=lane()+'<div class="tabs" role="group" aria-label="Training pages"></div><div class="body"></div>'; if(!el._on){ el._on=1; el.addEventListener('click',onTap); el.addEventListener('keydown',onKey); el.addEventListener('input',function(e){ if(e.target.id==='tdkNew') V.form=e.target.value; }); }
    V.type=null; V.sel=null; V.tab='today'; V.prev=null; setTimeout(paint,0); this.resume(); },
  unmount:function(){ if(root){ root.innerHTML=''; root=null; } },
  cups:function(el){ el.classList.add('tdk'); el.style.gap='0'; if(!el._on){ el._on=1; el.addEventListener('click',onTap); } if(cupEls.indexOf(el)<0) cupEls.push(el); el.innerHTML=cupsHtml(); },
  status:function(){ if(!H) return ''; var L=DR(), o=L.filter(function(x){return !x.ok;}); return !o.length?'All done today':o[0].id==='row'&&H.sync().busy?'Looking for your row':L.length-o.length+' of '+L.length+', next: '+o[0].n.toLowerCase(); },
  /* a hold that was running when the page reloaded picks up where it was */
  resume:function(){ if(run||!H) return; var r=null; try{ r=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} if(!r) return; if(r.date===H.day()&&+r.t0>0&&Date.now()-r.t0<3600000) hold(Math.min(r.t0,Date.now()),r.x); else store(null); },
  holding:function(){ return !!run; }, paint:paint,
  /* Water, shake, cider and push-ups can change here, on another device and on the iPhone widget at once. mine: what this
     page shows; base: what it and the shared copy last agreed on; now: the shared copy. Counts add up, a check follows the last tap. */
  merge:function(mine,base,now,top){ var o={}, n=function(v){return +v||0;}; ['w','p'].forEach(function(k){ o[k]=Math.max(0,Math.min(k==='w'?top||8:999,n(now[k])+n(mine[k])-n(base[k]))); });
    ['c','s'].forEach(function(k){ o[k]=!!mine[k]!==!!base[k]?!!mine[k]:!!now[k]; }); return o; }
};
})();
