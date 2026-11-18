/* nanny-link.js — the second Firebase app, for Ava's hours, schedule and notes (NANNY-SPEC.md §13).
   They live in their own project (west-family-nanny) so Ava, a household employee, never signs
   into the restaurant's project. Shared by home.html, the Bridge and nanny.html. Holds no data
   and no private address; who may read what is decided by that project's rules.
   Named app 'nanny', never the default app (the Bridge's session-slot bug, 2026-10). */
(function(){
"use strict";
var CFG={apiKey:"AIzaSyAWWx2wsTjwgdSoAS0kc3RvCUJESKOwPts",authDomain:"west-family-nanny.firebaseapp.com",
  projectId:"west-family-nanny",storageBucket:"west-family-nanny.firebasestorage.app",
  messagingSenderId:"579541581280",appId:"1:579541581280:web:d6224212e7b47e61fe7f85"};
if(!window.firebase||!firebase.initializeApp){ window.NannyLink=null; return; }
var app; try{ app=firebase.app('nanny'); }catch(e){ app=firebase.initializeApp(CFG,'nanny'); }
var auth=app.auth(), db=app.firestore(), subs=[], ready=false, err='';
/* Test harness only (emulators on this machine). No page sets this; it cannot reach a real project. */
if(window.__NANNY_EMU){ auth.useEmulator('http://127.0.0.1:'+window.__NANNY_EMU.auth); db.useEmulator('127.0.0.1',window.__NANNY_EMU.fs); }
auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(function(){});
/* ── Push notifications (NANNY-SPEC.md §17, 2026-11-18) ──────────────────────────────────────
   Each browser gets ONE registration doc, devices/{iid}, iid a random id kept in this browser:
   {email, token, page, at, off}. Token rotation updates the same doc, so turning off is always one
   write to one known doc, and off counts only when the server confirms that write (Odo, 3rd read).
   The functions skip off docs. iPhone: only from a home-screen icon (iOS 16.4+). */
var VAPID='BFBjvT9FNIGhJdT07EfFtS_8zgHWumrzZ28ST6WsuZIrmdq8zCbtmKl6gXbXQkpLesHra4euzjQ_uDdpWiNQqJ8', SW='push-sw.js', PKEY='nnPush.v2';
function isIOS(){ return /iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1); }
function standalone(){ return navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches); }
function page(){ var p=(location.pathname.split('/').pop()||'index.html'); return /^nanny/.test(p)?'nanny.html':/^home/.test(p)?'home.html':'index.html'; }
/* One local record per person, so a second person on a shared phone never overwrites the first's. */
function who(){ var u=auth.currentUser; return u&&u.email?u.email.toLowerCase():''; }
function mark(em){ em=em||who(); if(!em) return null; try{ var m=JSON.parse(localStorage.getItem(PKEY+':'+em)||'null'); return m&&m.email===em?m:null; }catch(e){ return null; } }
function setMark(m,em){ em=em||(m&&m.email)||who(); if(!em) return; try{ if(m) localStorage.setItem(PKEY+':'+em,JSON.stringify(m)); else localStorage.removeItem(PKEY+':'+em); }catch(e){} }
function newIid(){ var a=new Uint8Array(18); crypto.getRandomValues(a); return Array.prototype.map.call(a,function(b){ return ('0'+b.toString(16)).slice(-2); }).join(''); }
/* This browser's registration id, kept across off/on so it stays one doc per browser. */
function iidFor(em){ try{ var x=JSON.parse(localStorage.getItem('nnPush.iid:'+em)||'null'); if(x&&/^[0-9a-f]{36}$/.test(x.iid)) return x.iid; }catch(e){} return newIid(); }
function keepIid(id,em){ try{ localStorage.setItem('nnPush.iid:'+em,JSON.stringify({iid:id})); }catch(e){} }
/* Who last turned notifications on in this browser. Only that person's registration follows a token
   rotation; anyone earlier has been superseded here and must turn on again (Odo, 6th read). */
function lastClaim(){ try{ return localStorage.getItem('nnPush.last')||''; }catch(e){ return ''; } }
function setLastClaim(em){ try{ localStorage.setItem('nnPush.last',em); }catch(e){} }
function canPush(){ return !!(VAPID&&VAPID.indexOf('<<<')<0&&window.isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&
  firebase.messaging&&(!firebase.messaging.isSupported||firebase.messaging.isSupported())); }
function withTimeout(p,ms){ return Promise.race([p,new Promise(function(_,rej){ setTimeout(function(){ rej(new Error('timeout')); },ms); })]); }
/* `gen` moves on every tap (on or off); any save that started earlier stops before its next step.
   The registration is always saved on this phone before it is written, so turn-off can find it. */
var gen=0, pushBusy=false, saving=null;
function getTok(){
  return withTimeout(navigator.serviceWorker.register(SW,{scope:'./'}),10000).then(function(reg){
    return withTimeout(app.messaging().getToken({vapidKey:VAPID,serviceWorkerRegistration:reg}),15000); });
}
/* An explicit turn-on writes the whole registration and stamps `claimed`: the server gives a phone
   to its most recent claim. Nothing else ever changes `claimed` (Odo, 5th read). */
function claimDev(iid,em,tok){ var T=firebase.firestore.FieldValue.serverTimestamp(); return withTimeout(db.collection('devices').doc(iid).set({email:em,token:tok,page:page(),at:T,claimed:T,off:false}),10000); }
/* Turn-off touches only `off` and `at`, so it can't undo a token another tab just rotated. */
function offDev(iid){ return withTimeout(db.collection('devices').doc(iid).update({off:true,at:firebase.firestore.FieldValue.serverTimestamp()}),10000); }
/* A refresh only changes the token and page of an existing registration; it never writes `off`,
   so a turn-off made in another tab always stands (Odo, 4th read). */
function refreshDev(iid,tok){ return withTimeout(db.collection('devices').doc(iid).update({token:tok,page:page(),at:firebase.firestore.FieldValue.serverTimestamp()}),10000); }
function saveToken(force,g){
  var u=auth.currentUser; if(!u||!u.email||g!==gen) return Promise.resolve(null);
  var em=u.email.toLowerCase();
  return getTok().then(function(tok){
    if(!tok) throw new Error('No token from the notification service.');
    if(g!==gen) return null;
    var m=mark(em);
    if(!force){
      /* Refresh: only for a phone already on, only the token, never `off`. */
      if(!m||m.email!==em||(m.token===tok&&m.page===page()&&(Date.now()-(m.t||0))<7*864e5)) return tok;
      /* Superseded here: someone else turned on in this browser since. Say so (the page offers Turn
         on again); keep the record so turn-off and sign-out can still mark it off. */
      if(m.token!==tok&&lastClaim()!==em){ if(!m.superseded){ m.superseded=true; setMark(m,em); fire(); } return tok; }
      var id0=m.iid;
      return refreshDev(id0,tok).then(function(){ var m2=mark(em); if(g===gen&&m2&&m2.iid===id0){ m2.token=tok; m2.page=page(); m2.t=Date.now(); setMark(m2,em); } return tok; });
    }
    var iid=m&&m.email===em&&m.iid?m.iid:iidFor(em);
    /* The registration is saved on this phone BEFORE the write, so even a write that lands after a
       timeout can always be turned off from here (Odo, 4th read). */
    function put(id){
      if(g!==gen) return Promise.resolve(null);
      /* A superseded record stays superseded (shown off, Turn on offered) until the new claim is
         accepted (Odo, 8th read). */
      var prev=mark(em), sup=!!(prev&&prev.superseded);
      keepIid(id,em); setMark({iid:id,email:em,token:tok,page:page(),t:Date.now(),unconfirmed:true,superseded:sup||undefined},em);
      return claimDev(id,em,tok).then(function(){ return id; });
    }
    return put(iid).catch(function(e){
      /* This browser's id was last registered to someone else (shared phone): the rules refuse
         it, so this person gets a fresh id of their own. */
      if(!(e&&e.code==='permission-denied')) throw e;
      return put(newIid());
    }).then(function(id){
      if(id===null||g!==gen) return null;
      /* Only a claim the server accepted makes this person the browser's latest claimant. */
      setLastClaim(em);
      var m3=mark(em); if(m3&&m3.iid===id){ delete m3.unconfirmed; delete m3.superseded; setMark(m3,em); } return tok;
    });
  });
}
/* Off = the server confirmed off:true on this phone's registration. Nothing saved here = nothing
   to turn off. Anything already sent may still arrive for a while; the pages say so. */
function turnOff(){
  gen++;
  var em=who(), m=mark(em);
  if(!m||!m.iid) return Promise.resolve(true);
  return offDev(m.iid).then(function(){ return true; },function(e){
    /* Never reached the server (an enable that didn't land): nothing there is on. */
    var c=e&&e.code; return !!(m.unconfirmed&&(c==='not-found'||c==='permission-denied'));
  }).then(function(ok){ if(ok){ var m2=mark(em); if(m2&&m2.iid===m.iid) setMark(null,em); } return ok; });
}
function clearBadge(){
  try{ if(navigator.clearAppBadge) navigator.clearAppBadge().catch(function(){}); }catch(e){}
  try{ if(window.caches) caches.open('push-badge-v1').then(function(c){ return c.put('n',new Response('0')); }).catch(function(){}); }catch(e){}
}
var push={
  /* 'unsupported' | 'home-screen' (iPhone, open from the icon first) | 'blocked' | 'off' | 'on' */
  state:function(){
    if(!VAPID||VAPID.indexOf('<<<')>=0) return 'unsupported';
    if(isIOS()&&!standalone()) return 'home-screen';
    if(!canPush()) return 'unsupported';
    if(Notification.permission==='denied') return 'blocked';
    var m=mark(); return Notification.permission==='granted'&&m&&!m.superseded?'on':'off';
  },
  /* Call from a tap: the permission prompt needs one. Resolves to the new state, or rejects. */
  enable:function(){
    if(pushBusy) return Promise.resolve(push.state()); pushBusy=true;
    var g=++gen;
    return Promise.resolve(Notification.requestPermission()).then(function(p){
      if(p!=='granted'||g!==gen) return push.state();
      return saveToken(true,g).then(function(){ return push.state(); });
    }).then(function(s){ pushBusy=false; fire(); return s; },function(e){ pushBusy=false; fire(); throw e; });
  },
  /* Resolves true once the server has this phone marked off; false if that couldn't be confirmed
     (offline): the caller says so and the switch stays on to retry. */
  disable:function(){ return turnOff().then(function(ok){ fire(); return ok; }); },
  clearBadge:clearBadge
};
/* Keep a working phone's token fresh (FCM rotates them); never prompts. One at a time. */
function pushRefresh(){
  try{ if(push.state()==='on'&&!saving){ var g=gen; saving=saveToken(false,g).catch(function(){}).then(function(){ saving=null; }); } }catch(e){}
}
document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible') clearBadge(); });
clearBadge();

function fire(){ subs.slice().forEach(function(f){ try{ f(auth.currentUser); }catch(e){} }); }
auth.onAuthStateChanged(function(u){ ready=true; if(u) pushRefresh(); fire(); });
auth.getRedirectResult().catch(function(e){ err=(e&&e.message)||String(e); fire(); });
window.NannyLink={
  db:db, auth:auth,
  ready:function(){ return ready; },
  user:function(){ var u=auth.currentUser; return u&&u.email?u:null; },
  email:function(){ var u=auth.currentUser; return u&&u.email?u.email.toLowerCase():''; },
  error:function(){ return err; },
  on:function(f){ subs.push(f); return function(){ subs=subs.filter(function(x){return x!==f;}); }; },
  /* hint: the address this person already uses, so Google offers it first. */
  connect:function(hint){
    err=''; var p=new firebase.auth.GoogleAuthProvider();
    var cp={prompt:'select_account'}; if(hint) cp.login_hint=hint; p.setCustomParameters(cp);
    return auth.signInWithPopup(p).catch(function(e){
      var c=(e&&e.code)||'';
      if(c==='auth/popup-blocked'||c==='auth/operation-not-supported-in-this-environment'||c==='auth/cancelled-popup-request')
        return auth.signInWithRedirect(p).catch(function(e2){ err=(e2&&e2.message)||String(e2); fire(); return null; });
      if(c==='auth/popup-closed-by-user') return null;
      err=(e&&e.message)||String(e); fire(); return null; });
  },
  push:push,
  /* Signing out turns this phone's notifications off first, while the rules still know who it is.
     Resolves {pushOff:false} if that couldn't be confirmed, so the page can say so. */
  disconnect:function(){ return turnOff().then(function(ok){ return auth.signOut().then(function(){ return {pushOff:ok}; }); }); },
  /* A tapped notification on an already-open page: route it even when the URL hash is unchanged. */
  onOpen:function(f){ if('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message',function(e){ if(e.data&&e.data.nnOpen) f(String(e.data.nnOpen)); }); }
};
})();
