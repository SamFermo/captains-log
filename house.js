/* house.js: THE HOUSE HUNT, 2026-12-28. The swipe round and the shared list, inside the family hub.
   Loaded before family.js by index.html (Sam) and home.html (Amy). family.js owns the sources, the
   hold-repaint rules and the pane; this file owns what the house hunt shows. It lives under Info,
   with a card on Today when something is waiting, because the tab bar is full.

   Same rule as family.js: NO DATA IN THIS FILE, the repo is public. Homes, photos and answers are
   all household/* documents, readable by Sam and Amy only:
     household/house_deck          {round, homes:[{id,name,rent,beds,baths,sqft,url,photos:[https]}]}  read-only here
     household/house_swipes        {sam:{<id>:{y,w,at}}, amy:{...}, summary:{text,at}, summary_notes:{sam,amy}}
     household/house_list          {homes:{<id>:{...}}, answers:{<id>:{sam:{v,why,at},amy}}, notes:{<id>:{<key>:{from,text,at}}}}
   Every write is set(...,{merge:true}) on one key under the writer's own name, so two phones cannot
   erase each other. The swipe answers stay hidden from the other person until both have finished:
   that is manners in this file, not a security rule.

   THE SWIPE ROUND IS ABOUT STYLE ONLY (Sam, 12/28). The homes are examples, some far outside where
   they would live, so no card shows an address, a town or a drive time, and none of the reasons
   offered is price or place. Never read a swipe as a vote on location or rent. */
(function(){
"use strict";
var WHY={y:['Outside look','Kitchen','Natural light','Colors and finishes','Layout','Old character','Clean and modern','Yard'],
  n:['Outside look','Kitchen','Too dark','Colors and finishes','Layout','Too dated','Too plain','Yard']};
var ANS=['Like','Maybe','Pass'];

/* ── pure helpers, exported for the tests and the Sheet sync ── */
function unwrap(u){ /* a link copied out of Gmail is wrapped in google.com/url?q= */
  try{ var x=new URL(u); if(/(^|\.)google\.com$/.test(x.hostname)&&x.pathname==='/url'){ var q=x.searchParams.get('q')||x.searchParams.get('url'); if(q) return unwrap(q); } }catch(e){}
  return u; }
function cleanUrl(s){
  var m=/https?:\/\/[^\s<>"]+/i.exec(String(s||'')); if(!m) return null;
  try{ var x=new URL(unwrap(m[0].replace(/[),.;]+$/,''))); if(!/^https?:$/.test(x.protocol)||!/\./.test(x.hostname)) return null;
    x.protocol='https:'; x.search=''; x.hash=''; x.username=''; x.password='';
    return x.href.replace(/\/+$/,''); }catch(e){ return null; } }
function homeId(url){ var z=/(\d+)_zpid/.exec(url); if(z) return 'z'+z[1];
  var h1=0xdeadbeef,h2=0x41c6ce57,s=url.toLowerCase().replace(/^https:\/\/(www\.)?/,'');
  for(var i=0;i<s.length;i++){ var c=s.charCodeAt(i); h1=Math.imul(h1^c,2654435761); h2=Math.imul(h2^c,1597334677); }
  return 'h'+(h1>>>0).toString(36)+(h2>>>0).toString(36); }
function addrKey(a){ return String(a||'').toLowerCase().split(',')[0].replace(/[^a-z0-9]+/g,' ').trim(); }
function other(me){ return me==='sam'?'amy':'sam'; }
function av(a,p){ var v=a&&a[p]&&a[p].v; return ANS.indexOf(v)>=0?v:''; }
function bucket(home,a,me){
  if(home.status==='gone') return 'gone';
  var m=av(a,me), t=av(a,other(me));
  if(!m) return 'needs';
  if(!t) return 'waiting';
  if(m==='Pass'&&t==='Pass') return 'passed';
  if(m==='Like'&&t==='Like') return 'both';
  if(m==='Pass'||t==='Pass') return 'split';
  return 'maybe'; }
function swiped(sw,p,id){ var x=sw&&sw[p]&&sw[p][id]; return x&&typeof x.y==='boolean'?x:null; }
function left(deck,sw,p){ return ((deck&&deck.homes)||[]).filter(function(h){ return !swiped(sw,p,h.id); }); }

function create(c){
  var el=c.el, esc=c.esc, ME=c.me, YOU=ME==='sam'?'Sam':'Amy', THEM=ME==='sam'?'Amy':'Sam';
  var open=false, keep=false, view=null, last=null, SHOT={}, SEEN={}, DRAFT={}, OPENF={}, addText='', addMsg='', busy=false;
  function src(k){ var s=c.src[k]; return s.ready&&!s.err?s.data:null; }
  function money(n){ return n?'$'+Number(n).toLocaleString('en-US'):''; }
  function save(k,o){ return c.src[k].ref().set(o,{merge:true}).then(function(){return true;},function(e){
    c.flash('Could not save ('+((e&&e.code)||e)+'). Nothing was changed; try again.'); return false; }); }
  function now(){ return new Date().toISOString(); }
  function deck(){ return src('hdeck'); }
  function sw(){ return src('hswipe')||{}; }
  function list(){ return src('hlist')||{}; }
  function homes(){ var h=list().homes||{}; return Object.keys(h).map(function(id){ return Object.assign({},h[id],{id:id}); })
    .sort(function(a,b){ return String(b.added_at||'').localeCompare(String(a.added_at||'')); }); }
  function needs(){ var a=list().answers||{}; return homes().filter(function(h){ return bucket(h,a[h.id],ME)==='needs'; }); }
  /* An answer cannot be saved safely before the saved ones have loaded. */
  function ready(k){ return c.src[k].ready&&!c.src[k].err; }

  function go(v){ open=true; keep=true; if(v) view=v; c.setTab('info',true); }

  /* ── the card on Today, and the way in from Info ── */
  function today(b){
    var n=ready('hlist')?needs().length:0, d=deck(), l=d&&ready('hswipe')?left(d,sw(),ME).length:0;
    if(!n&&!l) return;
    b.appendChild(el('div','sec want','House hunt<em>needs you</em>'));
    var k=el('div','card');
    if(n){ k.appendChild(el('div','',n===1?'<b>1 home</b> is waiting for your answer.':'<b>'+n+' homes</b> are waiting for your answer.'));
      var g=el('button','lnk','Open the list ›'); g.onclick=function(){go('list');}; k.appendChild(g); }
    if(l){ k.appendChild(el('div','',l===d.homes.length?'<b>The style round is ready.</b> '+l+' example homes, like or pass.':'<b>'+l+' left</b> in your style round.'));
      var s=el('button','lnk',l===d.homes.length?'Start swiping ›':'Keep swiping ›'); s.onclick=function(){go('swipe');}; k.appendChild(s); }
    b.appendChild(k);
  }
  function entry(b){
    b.appendChild(el('div','sec','House hunt'));
    var k=el('button','games-link hh-in','<span class="gl-em" aria-hidden="true">🏡</span><span class="gl-t"><b>Homes for rent</b><span>The style round and our shared list</span></span><span class="gl-go" aria-hidden="true">›</span>');
    k.onclick=function(){go();}; b.appendChild(k);
  }
  /* True when the house hunt is what Info should show. A fresh tap on Info goes back to Info. */
  function showing(anim){ if(anim){ if(!keep) open=false; keep=false; } return open; }

  function paint(b){
    var back=el('button','lnk','‹ Back to Info'); back.onclick=function(){ open=false; c.render(); }; b.appendChild(back);
    if(!view) view=deck()&&ready('hswipe')&&left(deck(),sw(),ME).length?'swipe':'list';
    var seg=el('div','mvpill');
    [['swipe','Style round'],['list','Our list']].forEach(function(t){
      var x=el('button','mvopt'+(view===t[0]?' on':''),t[1]); x.setAttribute('aria-pressed',view===t[0]);
      x.onclick=function(){ view=t[0]; c.render(); }; seg.appendChild(x); });
    b.appendChild(seg);
    (view==='swipe'?paintSwipe:paintList)(b);
  }

  /* ══ the swipe round ══ */
  function pics(h){ return (h.photos||[]).filter(function(u){ return /^(https:\/\/|data:image\/)/.test(u); }); }
  /* Fetch a card's first photos before it is on top. */
  function ahead(h){ if(SEEN[h.id]) return; SEEN[h.id]=1; pics(h).slice(0,3).forEach(function(u){ var i=new Image(); i.referrerPolicy='no-referrer'; i.src=u; }); }
  /* The photos are a strip you swipe, with the next one showing at the edge. Swiping them never
     answers: only the two buttons, the words under the photos, or the arrow keys do (Sam, 12/28).
     The last panel opens the full listing. */
  function photoBox(h){
    var x=el('div','hh-ph'), P=pics(h);
    if(!P.length){ x.appendChild(el('div','hh-np','No photos for this one.')); return x; }
    var s=el('div','hh-sc'), n=Math.min(SHOT[h.id]||0,P.length), S=[], ct=el('div','hh-ct'), B=[];
    P.forEach(function(u,q){
      var d=el('div','hh-sl');
      (function draw(){
        d.innerHTML=''; var i=el('img',''); i.referrerPolicy='no-referrer'; i.alt='Photo '+(q+1)+' of '+P.length+', '+h.name; i.draggable=false;
        if(q>2) i.loading='lazy';
        i.onerror=function(){ var w=el('div','hh-np'), r=el('button','lnk','This photo didn’t load. Try again'); r.onclick=draw; w.appendChild(r); i.replaceWith(w); };
        i.src=u; d.appendChild(i); })();
      S.push(d); s.appendChild(d); });
    if(h.url){ var e=el('div','hh-sl hh-end','<p>That’s all '+P.length+' photos here.</p>'); e.appendChild(zlink(h)); S.push(e); s.appendChild(e); }
    x.appendChild(s);
    function left0(q){ return Math.min(S[q].offsetLeft-S[0].offsetLeft,s.scrollWidth-s.clientWidth); }
    function label(){ ct.textContent=n>=P.length?'':n?(n+1)+' of '+P.length:'1 of '+P.length+(P.length>1?' · swipe for more':'');
      ct.classList.toggle('hide',n>=P.length); if(B.length){ B[0].classList.toggle('hide',n===0); B[1].classList.toggle('hide',n===S.length-1); } }
    if(S.length>1) [[-1,'Previous photo','hh-l','‹'],[1,'Next photo','hh-r','›']].forEach(function(d){
      var t=el('button',d[2],d[3]); t.setAttribute('aria-label',d[1]);
      t.onclick=function(){ var q=Math.max(0,Math.min(S.length-1,n+d[0])); n=q; SHOT[h.id]=n; label(); s.scrollTo({left:left0(q),behavior:'smooth'}); }; B.push(t); x.appendChild(t); });
    x.appendChild(ct); label();
    var T; s.addEventListener('scroll',function(){ clearTimeout(T); T=setTimeout(function(){ if(!s.isConnected||!s.clientWidth) return;
      var best=0; S.forEach(function(_,q){ if(Math.abs(left0(q)-s.scrollLeft)<Math.abs(left0(best)-s.scrollLeft)) best=q; });
      n=best; SHOT[h.id]=n; label(); },90); },{passive:true});
    if(n) requestAnimationFrame(function(){ s.scrollLeft=left0(n); });
    return x;
  }
  function zlink(h){ var a=safeLink(h.url,/(^|\.)zillow\.com$/.test(host(h.url))?'Look closer on Zillow ›':'See the full listing ›'); a.draggable=false; return a; }
  function host(u){ try{ return new URL(u).hostname; }catch(e){ return ''; } }
  function facts(h){
    return [h.beds?h.beds+' bed':'',h.baths?h.baths+' bath':'',h.sqft?Number(h.sqft).toLocaleString('en-US')+' sq ft':''].filter(Boolean).join(', '); }
  function safeLink(u,t){ var a=el('a','lnk',t); a.href=u; a.target='_blank'; a.rel='noopener noreferrer'; return a; }
  function deckCard(h){
    var k=el('article','hh-card'); k.appendChild(photoBox(h));
    k.appendChild(el('span','hh-st y','Like')); k.appendChild(el('span','hh-st n','Pass'));
    k.appendChild(el('div','hh-b','<div class="hh-ad">'+esc(h.name)+'</div><div class="hh-p"><b>'+esc(money(h.rent))+'</b><span>'+esc(facts(h))+'</span></div>'+
      '<div class="hh-ex"><b>Just an example.</b> Not one we’re considering. Ignore where it is; go by the style.</div>'));
    if(h.url) k.querySelector('.hh-p').insertAdjacentElement('afterend',zlink(h));
    return k;
  }
  function paintSwipe(b){
    if(!c.gate(b,'hdeck','the style round')||!c.gate(b,'hswipe','your answers')) return;
    var d=deck(); if(!d||!(d.homes||[]).length){ b.appendChild(el('div','quiet','No homes in the style round yet.')); return; }
    var L=left(d,sw(),ME), h=L[0], N=d.homes.length;
    if(!h) return paintDone(b,d);
    if(N===L.length) b.appendChild(el('div','bar','These '+N+' homes are only examples, so Claude can learn your style. None of them is a real option for us, and some are far outside our area, so don’t pass on one because of where it is. '+THEM+' can’t see your answers until you’ve both finished.'));
    b.appendChild(el('div','hh-top','<span>'+(N-L.length+1)+' of '+N+'</span><span>Style only</span>'));
    var k=deckCard(h); b.appendChild(k); bind(k,h);
    var r=el('div','hh-go'), no=el('button','btn hh-n','Not my style'), ye=el('button','btn hh-y','My style');
    no.onclick=function(){swipe(k,h,false);}; ye.onclick=function(){swipe(k,h,true);}; r.appendChild(no); r.appendChild(ye); b.appendChild(r);
    whyRow(b,d);
    L.slice(1,3).forEach(ahead);
  }
  function whyRow(b,d){
    var x=last&&swiped(sw(),ME,last); if(!x) return;
    var h=d.homes.filter(function(q){return q.id===last;})[0]; if(!h) return;
    var w=el('div','hh-why'); w.appendChild(el('p','',(x.y?'You liked ':'You passed on ')+'“'+esc(h.name)+'.” What was it? Skip this if you like.'));
    var cs=el('div','chips'), W=x.w||[];
    WHY[x.y?'y':'n'].forEach(function(t){ var q=el('button','chip'+(W.indexOf(t)>=0?' on':''),t); q.setAttribute('aria-pressed',W.indexOf(t)>=0);
      q.onclick=function(){ var id=h.id, o={}; o[ME]={}; o[ME][id]={w:W.indexOf(t)>=0?W.filter(function(z){return z!==t;}):W.concat(t)}; save('hswipe',o); }; cs.appendChild(q); });
    var u=el('button','lnk','Undo'); u.onclick=function(){ var o={}; o[ME]={}; o[ME][h.id]={y:null,w:[],at:now()}; last=null; save('hswipe',o); };
    cs.appendChild(u); w.appendChild(cs); b.appendChild(w);
  }
  function swipe(k,h,y){
    if(busy) return; busy=true;
    k.classList.remove('drag'); k.style.transform='translateX('+(y?130:-130)+'%) rotate('+(y?14:-14)+'deg)'; k.style.opacity='0';
    setTimeout(function(){ busy=false; var o={}; o[ME]={}; o[ME][h.id]={y:y,w:[],at:now()}; last=h.id;
      save('hswipe',o).then(function(ok){ if(!ok){ last=null; c.render(); } }); },230);
  }
  /* Arrow keys, on a computer. One listener for the life of the page; it only acts on a card on screen. */
  var CUR=null;
  document.addEventListener('keydown',function(e){
    if(!CUR||!CUR.k.isConnected||!CUR.k.offsetParent||e.metaKey||e.ctrlKey||e.altKey||e.repeat) return;
    var t=e.composedPath?e.composedPath()[0]:e.target; if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){ e.preventDefault(); swipe(CUR.k,CUR.h,e.key==='ArrowRight'); } });
  function bind(k,h){
    CUR={k:k,h:h};
    var sx=null, sy=0, x=0, on=false;
    function reset(){ sx=null; on=false; x=0; k.classList.remove('drag'); k.style.transform=''; k.querySelectorAll('.hh-st').forEach(function(s){s.style.opacity=0;}); }
    k.addEventListener('pointerdown',function(e){ if(busy||(e.button&&e.button>0)||e.target.closest('.hh-ph')) return; sx=e.clientX; sy=e.clientY; x=0; on=false; });
    k.addEventListener('pointermove',function(e){ if(sx===null) return; x=e.clientX-sx;
      if(!on){ if(Math.abs(x)<9||Math.abs(x)<Math.abs(e.clientY-sy)) return; on=true; k.classList.add('drag'); try{k.setPointerCapture(e.pointerId);}catch(_){} }
      k.style.transform='translateX('+x+'px) rotate('+(x/20)+'deg)';
      k.querySelector('.hh-st.y').style.opacity=Math.max(0,Math.min(1,x/90)); k.querySelector('.hh-st.n').style.opacity=Math.max(0,Math.min(1,-x/90)); });
    k.addEventListener('pointerup',function(){ if(sx===null) return; var go=on&&Math.abs(x)>85, y=x>0, was=on;
      if(was) k.addEventListener('click',function s(e){ e.stopPropagation(); e.preventDefault(); },{capture:true,once:true});
      if(go){ sx=null; on=false; swipe(k,h,y); } else reset(); });
    k.addEventListener('pointercancel',reset);
  }
  function mini(h,extra){ var r=el('div','hh-mi'); var t=el('div','','<b>'+esc(h.name)+'</b><small>'+esc([money(h.rent),facts(h)].filter(Boolean).join(', '))+'</small>'+(extra?'<small>'+extra+'</small>':''));
    r.appendChild(t); r.appendChild(safeLink(h.url,'See it ›')); return r; }
  function paintDone(b,d){
    var S=sw(), tl=left(d,S,other(ME)).length, mine=d.homes.filter(function(h){return swiped(S,ME,h.id).y;}).length;
    if(tl){
      b.appendChild(el('div','clear','You’re done. You liked '+mine+' of '+d.homes.length+'.'));
      b.appendChild(el('div','tnote',THEM+' has '+tl+' to go. When you’ve both finished, this shows what you both liked and where you split.'));
      whyRow(b,d); return; }
    var G={both:[],split:[],none:0};
    d.homes.forEach(function(h){ var m=swiped(S,ME,h.id), t=swiped(S,other(ME),h.id);
      if(m.y&&t.y) G.both.push(h); else if(m.y!==t.y) G.split.push([h,m,t]); else G.none++; });
    b.appendChild(el('div','sec','What we learned'));
    var k=el('div','card'), s=S.summary;
    k.appendChild(el('div','note-b',s&&s.text?esc(s.text):'Both rounds are in. Claude’s write-up of what you each like goes here next.'));
    if(s&&s.text){ var nk='summary', saved=((S.summary_notes||{})[ME]||{}).text||'';
      k.appendChild(field(nk,saved,'Anything wrong? Say so here',function(v){ var o={summary_notes:{}}; o.summary_notes[ME]={text:v,at:now()}; return save('hswipe',o); }));
      var tn=((S.summary_notes||{})[other(ME)]||{}).text; if(tn) k.appendChild(el('div','line','<b>'+THEM+':</b> '+esc(tn))); }
    b.appendChild(k);
    b.appendChild(el('div','sec','You both liked<em>'+G.both.length+'</em>'));
    var c1=el('div','card list'); G.both.forEach(function(h){ c1.appendChild(mini(h)); }); if(!G.both.length) c1.appendChild(el('div','quiet','None this time.')); b.appendChild(c1);
    b.appendChild(el('div','sec','Where you split<em>'+G.split.length+'</em>'));
    var c2=el('div','card list'); G.split.forEach(function(q){ var w=function(x){ return (x.y?'liked it':'passed')+((x.w||[]).length?' ('+esc(x.w.join(', ').toLowerCase())+')':''); };
      c2.appendChild(mini(q[0],'You '+w(q[1])+'. '+THEM+' '+w(q[2])+'.')); }); if(!G.split.length) c2.appendChild(el('div','quiet','You agreed on everything.')); b.appendChild(c2);
    b.appendChild(el('div','tnote','You both passed on '+G.none+'.'));
  }

  /* One text field with its own Save. What is typed survives a repaint until it is saved. */
  function field(key,saved,label,fn){
    var r=el('div','hh-f'), i=el('input','fld'); i.type='text'; i.maxLength=400; i.placeholder=label; i.setAttribute('aria-label',label);
    i.value=key in DRAFT?DRAFT[key]:saved;
    var s=el('button','btn','Save'); s.classList.toggle('hide',i.value===saved);
    i.addEventListener('input',function(){ DRAFT[key]=i.value; s.classList.toggle('hide',i.value===saved); });
    s.onclick=function(){ var v=i.value.trim(); i.blur(); s.disabled=true; fn(v).then(function(ok){ if(ok&&(DRAFT[key]||'').trim()===v) delete DRAFT[key]; c.render(); }); };
    i.addEventListener('keydown',function(e){ if(e.key==='Enter'&&!s.disabled&&i.value!==saved) s.onclick(); });
    r.appendChild(i); r.appendChild(s); return r; }

  /* ══ our list ══ */
  function addRow(b){
    var r=el('div','hh-f'), i=el('input','fld'); i.type='text'; i.inputMode='url'; i.placeholder='Paste a listing link'; i.setAttribute('aria-label','Paste a listing link'); i.value=addText;
    i.addEventListener('input',function(){ addText=i.value; });
    var s=el('button','btn pri','Add');
    s.onclick=function(){
      var u=cleanUrl(i.value); i.blur();
      if(!u){ addMsg=i.value.trim()?'That doesn’t look like a link. Copy the listing’s web address and paste it here.':'Paste a link first.'; c.render(); return; }
      var id=homeId(u), dup=homes().filter(function(h){return h.id===id||h.url===u;})[0];
      if(dup){ addMsg='That one is already on the list'+(dup.address?': '+dup.address:'')+'.'; addText=''; c.render(); return; }
      s.disabled=true; var o={homes:{}}; o.homes[id]={url:u,added_by:ME,added_at:now(),status:'active'};
      save('hlist',o).then(function(ok){ if(ok){ addText=''; addMsg='Added. '+THEM+' can see it now. Claude fills in the details on its next check.'; } c.render(); });
    };
    i.addEventListener('keydown',function(e){ if(e.key==='Enter'&&!s.disabled) s.onclick(); });
    r.appendChild(i); r.appendChild(s); b.appendChild(r);
    if(addMsg) b.appendChild(el('div','tnote',esc(addMsg)));
  }
  function setAns(id,p){ var o={answers:{}}, a={}; a[ME]=Object.assign({at:now()},p); o.answers[id]=a; return save('hlist',o); }
  function homeCard(h,a,ns){
    var k=el('div','card hh-h'), m=av(a,ME), t=av(a,other(ME)), my=(a&&a[ME])||{}, th=(a&&a[other(ME)])||{};
    var title=h.address?h.address+(h.city?', '+h.city:''):'New listing', host=''; try{ host=new URL(h.url).hostname.replace(/^www\./,''); }catch(e){}
    var top=el('div','hh-t');
    if(/^https:\/\//.test(h.photo||'')){ var im=el('img',''); im.src=h.photo; im.alt=''; im.loading='lazy'; im.referrerPolicy='no-referrer'; im.onerror=function(){ im.remove(); }; top.appendChild(im); }
    var who=h.added_by===ME?'You':h.added_by===other(ME)?THEM:'Claude';
    top.appendChild(el('div','','<b>'+esc(title)+'</b>'+(h.rent?'<small>'+esc(money(h.rent))+' a month'+(h.rent_note?' ('+esc(h.rent_note)+')':'')+'</small>':'')+
      (facts(h)?'<small>'+esc(facts(h))+'</small>':'')+(h.address?'':'<small>'+esc(host)+'. Details to come.</small>')+
      '<small>'+who+' added it'+(h.added_at?' · '+esc(c.day(h.added_at)):'')+'</small>')); k.appendChild(top);
    k.appendChild(el('div','hh-2','<div><span>You</span><b class="hh-'+m+'">'+(m||'No answer yet')+'</b></div><div><span>'+THEM+'</span><b class="hh-'+t+'">'+(t||'No answer yet')+'</b>'+(th.why?'<small>'+esc(th.why)+'</small>':'')+'</div>'));
    Object.keys(ns||{}).map(function(q){return ns[q];}).filter(function(n){return n&&n.text;}).sort(function(x,y){return String(x.at||'').localeCompare(String(y.at||''));})
      .forEach(function(n){ k.appendChild(el('div','line','<b>'+esc(n.from||'Claude')+':</b> '+esc(n.text))); });
    if(h.status!=='gone'){
      var cs=el('div','hh-a'); ANS.forEach(function(v){ var q=el('button','chip'+(m===v?' on':''),v); q.setAttribute('aria-pressed',m===v);
        q.onclick=function(){ setAns(h.id,{v:m===v?'':v}); }; cs.appendChild(q); }); k.appendChild(cs);
      if(m) k.appendChild(field('why:'+h.id,my.why||'','Why? A few words help',function(v){ return setAns(h.id,{why:v}); })); }
    var f=el('div','hh-x'); f.appendChild(safeLink(h.url,'Open the listing ›'));
    var g=el('button','lnk',h.status==='gone'?'Put it back':'It’s gone'); g.onclick=function(){
      if(h.status!=='gone'&&g.textContent!=='Tap again to move it'){ g.textContent='Tap again to move it'; return; }
      var o={homes:{}}; o.homes[h.id]={status:h.status==='gone'?'active':'gone',status_by:ME,status_at:now()}; save('hlist',o); };
    f.appendChild(g); k.appendChild(f); return k;
  }
  function paintList(b){
    if(!c.gate(b,'hlist','our list')) return;
    addRow(b);
    var A=list().answers||{}, N=list().notes||{}, G={}; homes().forEach(function(h){ var q=bucket(h,A[h.id],ME); (G[q]=G[q]||[]).push(h); });
    if(!homes().length){ b.appendChild(el('div','quiet','Nothing here yet. Paste a link above and it shows for you both.')); return; }
    [['needs','Needs you',1],['both','You both like'],['split','You disagree'],['maybe','Still thinking'],['waiting','Waiting on '+THEM]].forEach(function(s){
      var g=G[s[0]]; if(!g) return; b.appendChild(el('div','sec'+(s[2]?' want':''),s[1]+'<em>'+g.length+'</em>'));
      g.forEach(function(h){ b.appendChild(homeCard(h,A[h.id],N[h.id])); }); });
    [['passed','You both passed'],['gone','No longer available']].forEach(function(s){
      var g=G[s[0]]; if(!g) return; var d=el('details','fold'); d.open=!!OPENF[s[0]]; d.appendChild(el('summary','','<span>'+s[1]+' · '+g.length+'</span>'));
      d.addEventListener('toggle',function(){ OPENF[s[0]]=d.open; }); var x=el('div','foldb'); g.forEach(function(h){ x.appendChild(homeCard(h,A[h.id],N[h.id])); }); d.appendChild(x); b.appendChild(d); });
  }
  return {today:today, entry:entry, showing:showing, paint:paint};
}
var API={create:create,cleanUrl:cleanUrl,homeId:homeId,addrKey:addrKey,bucket:bucket,left:left,swiped:swiped,ANS:ANS};
if(typeof window!=='undefined') window.HouseHunt=API;
if(typeof module!=='undefined'&&module.exports) module.exports=API;
})();
