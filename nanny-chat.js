/* nanny-chat.js — one chat for Sam, Amy and Ava (Sam, 2026-12-28: "Let's put a chat section in the
   nanny portal too"; NANNY-SPEC.md §21). Shared by nanny.html and the Nanny tab (family.js), so all
   three see the same thing. Messages live in chat/{id} = {text, from, by, at} in west-family-nanny;
   the rules decide who reads and writes, and a message can't be changed or removed once sent.
   The card is ONE element kept for the life of the page: the host repaints around it and puts it
   back, so a half-typed message and the scroll position survive. No address is ever shown. */
(function(){
"use strict";
var L=window.NannyLink; if(!L||!L.db){ window.NannyChat=null; return; }
var NAMES={sam:'Sam',amy:'Amy',ava:'Ava'}, STEP=50, MAX=1000, TZ='America/Los_Angeles';
function el(t,c,x){ var e=document.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e; }
function ymd(d){ return new Intl.DateTimeFormat('en-CA',{timeZone:TZ}).format(d); }
function clock(d){ return new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit'}).format(d).replace(/\s/g,'').toLowerCase(); }
function dayName(d){ var k=ymd(d); if(k===ymd(new Date())) return 'Today'; if(k===ymd(new Date(Date.now()-864e5))) return 'Yesterday';
  return new Intl.DateTimeFormat('en-US',{timeZone:TZ,weekday:'short',month:'short',day:'numeric'}).format(d); }
/* Plain text only; an https address becomes a link. */
function body(p,s){ String(s||'').split(/(https:\/\/[^\s<>"']+[^\s<>"'.,!?;:)])/).forEach(function(x,i){ if(!x) return;
  if(i%2){ var a=el('a','',x); a.href=x; a.target='_blank'; a.rel='noopener noreferrer'; p.appendChild(a); } else p.appendChild(document.createTextNode(x)); }); }
var CSS='.ch-list{max-height:340px;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;margin:0 -4px;padding:0 4px}'+
'.ch-d{margin:14px 0 8px;text-align:center;font:600 12px/1.3 var(--sans);color:var(--ink-mute,var(--mute))}.ch-d:first-child{margin-top:0}'+
'.ch-m{display:flex;flex-direction:column;align-items:flex-start;margin:0 0 6px}.ch-m.me{align-items:flex-end}'+
'.ch-m .f{margin:6px 0 3px;font:600 12.5px/1.3 var(--sans);color:var(--ink-soft,var(--soft))}'+
'.ch-m .b{box-sizing:border-box;max-width:84%;padding:9px 13px;border-radius:14px;background:var(--panel2);color:var(--ink);font:400 15.5px/1.4 var(--sans);white-space:pre-wrap;overflow-wrap:anywhere}'+
'.ch-m.me .b{background:var(--ac);color:#0b0b12}.ch-m .b a{color:inherit;text-decoration:underline}.ch-m .t{margin:3px 2px 0;font:500 11.5px/1.3 var(--sans);color:var(--ink-mute,var(--mute))}'+
'.ch-w{display:flex;gap:8px;align-items:flex-end;margin-top:12px}'+
'.ch-w textarea{flex:1;min-width:0;box-sizing:border-box;margin:0;min-height:46px;max-height:140px;resize:none;padding:11px 13px;border-radius:12px;border:1px solid var(--line-2,var(--line));background:var(--panel2);color:var(--ink);font:400 16px/1.4 var(--sans)}'+
'.ch-w button{flex:none;height:46px;padding:0 18px;border:0;border-radius:23px;background:var(--ac);color:#0b0b12;font:700 15px/1 var(--sans);cursor:pointer}.ch-w button:disabled{opacity:.4;cursor:default}'+
'.ch-z{display:block;width:1px;height:1px}.ch-n{margin:0 0 10px;font:400 14px/1.45 var(--sans);color:var(--ink-mute,var(--mute))}.ch-m.me .b.no{background:none;border:1px dashed #f0b86e;color:var(--ink)}.ch-re{margin:2px 0 4px;padding:8px 2px;border:0;background:none;color:#f0b86e;font:600 13.5px/1.2 var(--sans);text-decoration:underline;cursor:pointer}.ch-n:empty{display:none}'+
'.ch-old{display:block;margin:0 auto 10px;padding:10px 14px;border:0;background:none;color:var(--ink-soft,var(--soft));font:600 13.5px/1.2 var(--sans);text-decoration:underline;cursor:pointer}'+
'.ch-pill{display:flex;width:100%;box-sizing:border-box;align-items:center;gap:10px;min-height:48px;margin:12px 0 14px;padding:10px 16px;border-radius:14px;border:1px solid var(--line-2,var(--line));background:var(--panel2);color:var(--ink);font:600 15px/1.3 var(--sans);text-align:left;cursor:pointer}'+
'.ch-pill span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ch-pill.new{background:var(--ac);color:#0b0b12;border-color:transparent}';

/* o = {me:'sam'|'amy'|'ava', to:'Ava' | 'Sam and Amy', card:class for the card, badge:function(n)} */
function create(o){
  var msgs=[], limit=STEP, more=false, state='wait', un=null, seen=0, seeing=false, used=false, dwell=0, bottom=true, top=0, key='', io=null;
  var card=el('div',o.card||'card'), st=el('style'); st.textContent=CSS;
  var note=el('div','ch-n'), old=el('button','ch-old','Show earlier messages'), list=el('div','ch-list'), w=el('div','ch-w'), ta=el('textarea'), go=el('button','','Send');
  old.type=go.type='button'; old.hidden=true; list.setAttribute('role','log'); list.setAttribute('aria-label','Messages'); list.tabIndex=0;
  ta.rows=1; ta.maxLength=MAX; ta.placeholder='Message '+o.to; ta.setAttribute('aria-label','Message '+o.to); go.disabled=true;
  w.appendChild(ta); w.appendChild(go); [st,note,list,w].forEach(function(x){ card.appendChild(x); });
  var pillBox=el('div',o.pillBox||''), ps=el('style'), pill=el('button','ch-pill'), pt=el('span'); ps.textContent=CSS; pill.type='button';
  pill.appendChild(pt); pill.appendChild(document.createTextNode('›')); pillBox.appendChild(ps); pillBox.appendChild(pill);
  pill.onclick=function(){ jump(true); };

  function fresh(){ return msgs.filter(function(m){ return m.from!==o.me&&m.ms>seen; }); }
  function newest(){ for(var i=msgs.length-1;i>=0;i--) if(msgs[i].from!==o.me) return msgs[i]; return null; }
  function mark(){ /* Read = the end of the newest message from someone else has been on screen for a second, in a page someone has
       touched. While a page is still loading it is short and the chat flashes past: that is not reading.
       Only times the server has stamped count, so a phone with a fast clock can't skip a message. */
    if(!seeing||!used||document.visibilityState!=='visible') return;
    var m=newest(), t=m&&!m.wait?m.ms:0; if(t>seen){ seen=t; try{ localStorage.setItem(key,String(t)); }catch(e){} } tell(); }
  function tell(){ var f=fresh(), n=f.length, l=f[n-1];
    pt.textContent=n?(n===1?NAMES[l.from]+': '+l.text:n+' new messages'):'Message '+o.to; pill.classList.toggle('new',!!n);
    if(o.badge) o.badge(n); }
  function grow(){ ta.style.height='auto'; if(ta.scrollHeight) ta.style.height=Math.min(140,ta.scrollHeight+2)+'px'; }
  function draw(){
    note.textContent=state==='wait'?'Loading messages…':state==='off'?'Reconnecting. New messages may be missing.':state==='no'?'This account can\'t open the chat.':state==='who'?(o.me==='ava'?'Here the chat is only for Ava. Sam and Amy have it on the Nanny tab.':'This phone is connected with a different account than yours. Tap Disconnect at the bottom, then connect with your own.'):state==='err'?'Couldn\'t load the messages. Refresh the page to try again.':msgs.length?'':'No messages yet. Sam, Amy and Ava all see this chat.';
    w.style.display=state==='no'||state==='who'?'none':'';
    var h=list.scrollHeight, y=settling||!card.isConnected?top:list.scrollTop; list.textContent=''; if(more) list.appendChild(old); old.hidden=!more;
    var pd='', pf='', pm=0, nw=newest(); last=null;
    msgs.forEach(function(m,i){ var d=new Date(m.ms), dn=ymd(d), nx=msgs[i+1];
      if(dn!==pd){ list.appendChild(el('div','ch-d',dayName(d))); pd=dn; pf=''; }
      var r=el('div','ch-m'+(m.from===o.me?' me':'')); if(m.from!==o.me&&(m.from!==pf||m.ms-pm>36e5)) r.appendChild(el('div','f',NAMES[m.from]||''));
      var b=el('div','b'); body(b,m.text); r.appendChild(b);
      if(m.wait||!nx||nx.from!==m.from||nx.ms-m.ms>3e5||ymd(new Date(nx.ms))!==dn) r.appendChild(el('div','t',m.wait?(state==='off'?'Waiting to send. Keep this page open.':'Sending…'):clock(d)));
      if(m===nw){ last=el('i','ch-z'); r.appendChild(last); }
      list.appendChild(r); pf=m.from; pm=m.ms; });
    failed.forEach(function(x){ var r=el('div','ch-m me'), b=el('div','b no'), t=el('button','ch-re','Not sent. Try again'); body(b,x.text); t.type='button';
      t.onclick=function(){ failed.splice(failed.indexOf(x),1); post(x.text); draw(); }; r.appendChild(b); r.appendChild(t); list.appendChild(r); });
    if(bottom) list.scrollTop=list.scrollHeight; else list.scrollTop=grewUp?y+list.scrollHeight-h:y; grewUp=false; if(!settling&&card.isConnected) top=list.scrollTop;
    watch(); mark(); tell();
  }
  /* Moving the card resets its scroll; until it is put back (next frame) a scroll event is not the person's. */
  var settling=false, grewUp=false, failed=[], last=null, lastId='';
  /* Follow a mark at the end of the newest message from someone else. */
  function watch(){ if(!io) return; var m=newest(), id=m?m.id:''; io.disconnect(); if(id!==lastId){ lastId=id; seeing=false; clearTimeout(dwell); dwell=0; } if(last) io.observe(last); }
  function listen(){
    if(un){ try{ un(); }catch(e){} } un=null;
    un=L.db.collection('chat').orderBy('at','desc').limit(limit+1).onSnapshot({includeMetadataChanges:true},function(sn){
      more=sn.docs.length>limit; state=sn.metadata.fromCache?'off':'ok';
      msgs=sn.docs.slice(0,limit).map(function(d){ var x=d.data({serverTimestamps:'estimate'}); return {id:d.id,text:String(x.text||''),from:x.from,ms:x.at&&x.at.toMillis?x.at.toMillis():Date.now(),wait:d.metadata.hasPendingWrites}; }).reverse();
      draw();
    },function(e){ state=e&&e.code==='permission-denied'?'no':'err'; msgs=[]; more=false; draw(); });
  }
  /* The nanny sign-in can be the wrong person's. Only Sam and Amy can open drafts, so the server says which side
     this account is on; on the wrong side the chat closes, so nothing is sent or counted under the wrong name. */
  function check(em){ function side(fam){ if(em!==who||fam===(o.me!=='ava')) return; if(un){ un(); un=null; } msgs=[]; more=false; state='who'; draw(); }
    L.db.collection('drafts').limit(1).get({source:'server'}).then(function(){ side(true); },function(e){ if(e&&e.code==='permission-denied') side(false); }); }
  function reset(){ if(gone) return; var em=L.email(); if(un){ try{ un(); }catch(e){} un=null; } msgs=[]; more=false; limit=STEP; state='wait'; bottom=true;
    if(em!==who){ ta.value=''; go.disabled=true; failed=[]; } who=em; key='nnChat.seen:'+em; seen=0; try{ seen=+localStorage.getItem(key)||0; }catch(e){}
    if(em){ listen(); check(em); } draw(); }
  var who=null, gone=false;
  function send(){
    var t=ta.value.trim(); if(!t||!L.user()) return; bottom=true; ta.value=''; go.disabled=true; grow(); post(t); }
  /* A message that didn't go stays in the list with its own button, apart from whatever is being typed. */
  function post(t){ var em=who;
    L.db.collection('chat').add({text:t.slice(0,MAX),from:o.me,by:L.user().email,at:firebase.firestore.FieldValue.serverTimestamp()}).then(function(){},function(){
      if(em!==who) return; failed.push({text:t}); bottom=true; draw(); }); }
  go.onclick=send;
  /* Keep the keyboard up after Send on a phone. */
  go.addEventListener('mousedown',function(e){ e.preventDefault(); });
  ta.oninput=function(){ go.disabled=!ta.value.trim(); grow(); };
  ta.onkeydown=function(e){ if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches){ e.preventDefault(); send(); } };
  list.addEventListener('scroll',function(){ if(!card.isConnected||settling) return; top=list.scrollTop; bottom=list.scrollHeight-list.clientHeight-top<24; if(bottom) mark(); },{passive:true});
  old.onclick=function(){ limit+=STEP; bottom=false; grewUp=true; listen(); };
  /* Leaving the page stops the second; coming back starts a new one. */
  function vis(){ clearTimeout(dwell); dwell=0; if(io) seeing=false; if(document.visibilityState==='visible') watch(); }
  document.addEventListener('visibilitychange',vis);
  /* The bottom margin leaves out the tab bar that covers the foot of the family pages. */
  if(window.IntersectionObserver) io=new IntersectionObserver(function(es){ var on=es[es.length-1].intersectionRatio>=.6;
    if(!on){ clearTimeout(dwell); dwell=0; seeing=false; } else if(!seeing&&!dwell) dwell=setTimeout(function(){ dwell=0; seeing=true; mark(); },1000); },{threshold:[0,.6],rootMargin:'0px 0px -60px 0px'}); else seeing=true;
  function touched(){ used=true; mark(); }
  var HANDS=['pointerdown','keydown','wheel']; HANDS.forEach(function(t){ window.addEventListener(t,touched,{passive:true}); });
  function jump(focus){ if(!card.isConnected) return; used=true; bottom=true; list.scrollTop=list.scrollHeight; card.scrollIntoView({block:'center'}); if(focus) ta.focus({preventScroll:true}); }
  var off=L.on(function(){ if(L.email()!==who) reset(); }); reset();
  return {
    /* Put the card (or the jump button) into a fresh paint. */
    mount:function(p){ settling=true; p.appendChild(card); requestAnimationFrame(function(){ settling=false; if(!card.isConnected) return; list.scrollTop=bottom?list.scrollHeight:top; grow(); mark(); }); },
    pill:function(p){ p.appendChild(pillBox); },
    typing:function(){ var r=card.getRootNode(); return card.isConnected&&r.activeElement===ta; },
    unread:function(){ return fresh().length; }, jump:jump,
    stop:function(){ gone=true; who=null; if(un){ try{ un(); }catch(e){} un=null; } off(); if(io) io.disconnect(); clearTimeout(dwell); HANDS.forEach(function(t){ window.removeEventListener(t,touched); }); document.removeEventListener('visibilitychange',vis); if(o.badge) o.badge(0); }
  };
}
window.NannyChat={create:create};
})();
