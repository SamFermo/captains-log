/* map-store.js: gives map.html its data from the Bridge's own store, as Sam.
   No data lives in this file. Needs no new Firestore rules: it uses keys on collections that already exist.
     bridge_data/map        read only here. {saved, universes:{id:'<json>'}, bridge:{used,back}, replies:{id:{state,reply}}, crew}
     bridge_state/_map      Sam only, written here. {replies:{id}, points:{id}, items:{"<universe>_<item>":{s,was,closed}}}
     today's water, cider and shake   through index.html (window.BRIDGE_DAY), which owns that day's document.
     xp/{date}              points, in the same transaction as the receipt in _map, so one thing pays once.
     An item and its points are one transaction (settle), so neither can land alone.
     bridge_state/_streak   READ ONLY. index.html owns it; this page never writes it.                     */
(function(){
'use strict';
var CFG={apiKey:"AIzaSyByAhPS7C86jXG-8y9EQGNbMwncmBPl9oc",authDomain:"sf-staff-portal.firebaseapp.com",projectId:"sf-staff-portal",storageBucket:"sf-staff-portal.firebasestorage.app",messagingSenderId:"395019590035",appId:"1:395019590035:web:d7fcccb093b09b9cb67066"};
var OK=["sam@sanfermoseattle.com","samuel.eliot@gmail.com"];
var slug=function(s){return String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60);};
var mapDay=function(t){var p=new Date(t||Date.now()).toLocaleString('sv-SE',{timeZone:'America/Los_Angeles'}).split(' '),d=p[0];if(+p[1].slice(0,2)<4){d=new Date(d+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-1);d=d.toISOString().slice(0,10);}return d;};   // the map's day turns at 4am by the Seattle clock, like the page's today()
var dayKey=function(){return new Date().toLocaleDateString('en-CA',{timeZone:'America/Los_Angeles'});};
/* Which xp/{date} field a point belongs to. The three fields and their values are THREADS-SPEC section 10. */
var field=function(id){return /_ans$/.test(id)?'asks_answered':/_done$/.test(id)?'next_advanced_by_sam':'threads_closed';};
/* The Bridge's own total, term for term with xpTotal() in index.html. */
function total(k,xp,sc){
  k=k||{};var through=k.xp_banked_through||'',tt=k.txp_through||'',t=+(k.xp_banked||0)||0,cap=3;
  (k.days||[]).forEach(function(x){if(x&&x.d&&!(through&&x.d<=through))t+=typeof x.xp==='number'?x.xp:(x.closed||0);});
  Object.keys(k.session_xp||{}).forEach(function(d){t+=Math.min(k.session_xp[d]||0,cap);});
  Object.keys(k.awards||{}).forEach(function(a){t+=+((k.awards[a]||{}).pts)||0;});
  ((sc&&sc.entries)||[]).forEach(function(e){if(e&&e.result==='pass')t+=8;});t+=(+((sc||{}).courses_done)||0)*25;
  t+=+(k.txp_banked||0)||0;
  Object.keys(xp||{}).forEach(function(d){var x=xp[d]||{};if(!(tt&&d<=tt))t+=(+x.asks_answered||0)+(+x.next_advanced_by_sam||0)+(+x.threads_closed||0);});
  return t;
}
window.MAP_TOTAL=total;
function open_(u,app){
  var db=firebase.firestore(app),FV=firebase.firestore.FieldValue,MINE=db.collection('bridge_state').doc('_map'),MAP=db.collection('bridge_data').doc('map');
  var pub=null,mine=null,src={},streak=null,xp=null,sc=null,subs={},xpOff=null,xpFrom=null;
  var B=null;try{B=(parent!==window?parent:window).BRIDGE_DAY||null;}catch(e){}   /* framed in the Bridge, or loaded by the Bridge itself (bridge-home.js) */
  var ms=function(s){return Math.floor(s/60)+':'+('0'+Math.round(s%60)).slice(-2);};
  /* A universe is stored as text, because Firestore refuses a list inside a list. */
  var uni=function(id){var d=pub.universes[id];try{return typeof d==='string'?JSON.parse(d):d;}catch(e){return{name:id,line:'This one did not load. The rest are fine.',items:[],ring:1,order:99};}};
  /* Today's row shows on the map as soon as the Bridge has it. */
  var live=function(d,id){var t=id==='health'&&B&&B.get();if(!t||!t.meters)return d;var r={};r[t.date]={m:t.meters};if(t.secs)r[t.date].t=ms(t.secs);if(t.push)r[t.date].pu=String(t.push);if(t.plank)r[t.date].pl=ms(t.plank);return Object.assign({},d,{rows:Object.assign({},d.rows,r)});};
  var view={
    day:function(){var t=B&&B.get();return t?[{id:t.date,goal:t.goal,oz:t.oz,water:t.water,cider:t.cider,vits:t.vits,row:t.row,push:t.push>0||t.str,plank:t.plank>0||t.str,err:t.err}]:[];},
    universes:function(){return pub&&mine&&Object.keys(pub.universes||{}).map(function(id){var d=live(uni(id),id);return Object.assign({},d,{id:id,saved:pub.saved,items:(d.items||[]).map(function(i){var o=((mine||{}).items||{})[id+'_'+slug(i.id||i.k)];if(i.s==='done'){i=Object.assign({},i);delete i.was;return i;}   /* closed on the map itself, so there is nothing of Sam's to undo */
      return o&&o.s==='done'?Object.assign({},i,o):i;})});});},
    replies:function(){if(!mine)return null;var a=mine.replies||{},b=(pub&&pub.replies)||{};return Object.keys(a).map(function(id){return Object.assign({},a[id],b[id]||{},{id:id});});},
    points:function(){if(!mine)return null;var a=mine.points||{};return Object.keys(a).map(function(id){return Object.assign({},a[id],{id:id,inBridge:true});});},
    bridge:function(){return pub&&streak&&xp&&sc?[Object.assign({used:[],back:[]},pub.bridge,{id:'now',total:total(streak,xp,sc),asof:dayKey()})]:null;},
    background:function(){var a=pub&&pub.background;if(!pub)return null;return Object.keys(a||{}).map(function(id){var d=a[id];try{d=typeof d==='string'?JSON.parse(d):d;}catch(e){d={};}return Object.assign({},d,{id:id});});},
    crew:function(){var a=(pub&&pub.crew)||{};return Object.keys(a).map(function(id){return Object.assign({id:id},a[id]);});}
  };
  /* Every read keeps its own state, so one source coming back never hides that another is stale or failed. */
  var NEED={universes:['map','mine'],replies:['mine','map'],points:['mine'],bridge:['map','streak','xp','sc'],crew:['map'],background:['map'],day:[]};
  function fire(c){var l=view[c](),n=NEED[c].map(function(k){return src[k]||{};}),err=n.filter(function(x){return x.err;})[0],old=n.some(function(x){return x.old;});
    (subs[c]||[]).forEach(function(s){if(l||old)s.f({metadata:{fromCache:old},docs:(l||[]).map(function(d){return{id:d.id,data:function(){return d;}};})});if(err&&s.e)s.e(err.err);});}
  function from(k){Object.keys(NEED).forEach(function(c){if(NEED[c].indexOf(k)>=0)fire(c);});}
  function got(k,s){src[k]={old:!!(s.metadata&&s.metadata.fromCache)};}
  function fail(k){return function(e){src[k]={old:(src[k]||{}).old,err:e||new Error('failed')};from(k);};}
  var ALL={includeMetadataChanges:true};
  db.collection('bridge_data').doc('map').onSnapshot(ALL,function(s){got('map',s);if(s.exists||!src.map.old)pub=s.exists?s.data():{universes:{}};from('map');},fail('map'));
  MINE.onSnapshot(ALL,function(s){got('mine',s);if(s.exists||!src.mine.old)mine=s.exists?s.data():{};from('mine');},fail('mine'));
  db.collection('bridge_data').doc('boothby').onSnapshot(ALL,function(s){got('sc',s);if(s.exists||!src.sc.old)sc=(s.exists&&s.data().scorecard)||{};from('sc');},fail('sc'));
  db.collection('bridge_state').doc('_streak').onSnapshot(ALL,function(s){got('streak',s);if(s.exists||!src.streak.old)streak=s.exists?s.data():{};var after=(streak||{}).txp_through||'';
    if(streak&&xpFrom!==after){xpFrom=after;if(xpOff)xpOff();var q=db.collection('xp').orderBy(firebase.firestore.FieldPath.documentId());if(after)q=q.startAfter(after);
      xpOff=q.onSnapshot(ALL,function(r){got('xp',r);xp={};r.forEach(function(d){xp[d.id]=d.data();});from('xp');},fail('xp'));}
    from('streak');},fail('streak'));
  if(B)B.on(function(){fire('day');fire('universes');});
  /* One transaction: the receipt and the points land together or not at all, and a receipt that exists never pays again. */
  function pay(id,v){return db.runTransaction(function(tx){return tx.get(MINE).then(function(s){var p=((s.exists&&s.data().points)||{})[id];if(p)return;
    var d=dayKey(),x={by_thread:{}},f=field(id);x[f]=FV.increment(v.pts);x.by_thread['map-'+v.u]=FV.increment(v.pts);
    var m={points:{}};m.points[id]=Object.assign({},v,{day:d});tx.set(MINE,m,{merge:true});tx.set(db.collection('xp').doc(d),x,{merge:true});});});}
  function refund(id){return db.runTransaction(function(tx){return tx.get(MINE).then(function(s){var p=((s.exists&&s.data().points)||{})[id];if(!p)return;
    var x={by_thread:{}},f=field(id);x[f]=FV.increment(-p.pts);x.by_thread['map-'+p.u]=FV.increment(-p.pts);
    var m={points:{}};m.points[id]=FV.delete();tx.set(MINE,m,{merge:true});tx.set(db.collection('xp').doc(dayKey()),x,{merge:true});});});}
  /* The one tapped item (or one answer) and every point it earns or gives back, together or not at all.
     Only that item is written, so a phone with an old copy cannot undo what another device closed. */
  function changed(id,i,have){var out={};if(i){var k=id+'_'+slug(i.id||i.k),had=have[k];if(i.closed&&i.s==='done'){if(!had)out[k]={s:'done',was:i.was||'you',closed:i.closed,cid:i.cid||''};}else if(had){if((had.cid||'')!==(i.cid||''))throw new Error('closed again since');out[k]=FV.delete();}}return out;}
  /* The clear bonus is decided in here, from what is closed and answered at that moment, so two devices closing the last two still earn it. */
  function list(now,uid){var u=(now.universes||{})[uid];return((typeof u==='string'?JSON.parse(u):u)||{}).items||[];}
  function open(now,uid,items,reps){var l=list(now,uid),n=0,some=false;l.forEach(function(i){var k=slug(i.id||i.k),o=items[uid+'_'+k];if(i.s!=='hold')some=true;if(i.s!=='you'||(o&&o.s==='done')||(i.from&&i.from>mapDay()))return;   /* not before its day, so it isn't open yet */
    if(!Object.keys(reps).some(function(r){var x=Object.assign({},reps[r],((now.replies||{})[r])||{});return x.u===uid&&x.k===k&&x.state!=='done';}))n++;});return some?n:1;}
  function settle(uid,item,pays0,back0,reply,clr){return db.runTransaction(function(tx){return Promise.all([tx.get(MINE),tx.get(MAP)]).then(function(two){
    /* Firestore may run this again from the top, so nothing outside may be changed here. */
    var s=two[0],news=(two[1].exists&&two[1].data())||{},won=[],ok={},pays=pays0.slice(),back=back0.slice();
    var now=(s.exists&&s.data())||{},had=now.points||{},m={},pts={},x={by_thread:{}},sum={},d=dayKey(),items=changed(uid,item,now.items||{});
    if(reply&&(now.replies||{})[reply.id])throw new Error('that answer id is taken');
    if(item&&item.s!=='done'&&list(news,uid).some(function(i){return i.s==='done'&&slug(i.id||i.k)===slug(item.id||item.k);}))throw new Error('already closed on the map');
    var move=function(id,n,u){sum[field(id)]=(sum[field(id)]||0)+n;sum['@'+u]=(sum['@'+u]||0)+n;};
    var after=Object.assign({},now.items||{},items),reps=Object.assign({},now.replies||{});if(item&&item.s!=='done'){var ik=uid+'_'+slug(item.id||item.k),was=(now.items||{})[ik];delete after[ik];if(was&&was.clr)back.push(was.clr);}if(reply)reps[reply.id]=reply;
    /* Points only for an item the map still has open. Sam's words or closure are kept either way. */
    list(news,uid).forEach(function(i){var k=uid+'_'+slug(i.id||i.k),shut=(now.items||{})[k];if(shut&&shut.s==='done')return;if(i.s!=='done')ok[k+'_done']=1;if(i.s==='you')ok[k+'_ans']=1;});
    pays=pays.filter(function(p){return !/_(ans|done)$/.test(p[0])||ok[p[0]];});
    if(clr&&pays.length&&!had[clr[0]]&&!open(news,uid,after,reps)&&open(news,uid,now.items||{},now.replies||{})){pays=pays.concat([clr]);Object.keys(items).forEach(function(k){items[k].clr=clr[0];});}
    pays.forEach(function(p){if(had[p[0]])return;won.push(p);pts[p[0]]=Object.assign({},p[1],{day:d});move(p[0],p[1].pts,p[1].u);});
    back.forEach(function(id){if(!had[id])return;pts[id]=FV.delete();move(id,-had[id].pts,had[id].u);});
    /* An empty map in a merge would replace the whole field, so only what changed is ever sent. */
    if(Object.keys(items).length)m.items=items;if(Object.keys(pts).length)m.points=pts;if(reply){m.replies={};m.replies[reply.id]=reply;}
    if(Object.keys(m).length)tx.set(MINE,m,{merge:true});
    if(Object.keys(sum).length){Object.keys(sum).forEach(function(k){if(k[0]==='@')x.by_thread['map-'+k.slice(1)]=FV.increment(sum[k]);else x[k]=FV.increment(sum[k]);});tx.set(db.collection('xp').doc(d),x,{merge:true});}
    return won;});}).then(rank);}
  /* The Log reads xp once at load, so tell it when the map has paid something. */
  function rank(r){if(B&&B.xp)B.xp();return r;}
  function put(c,id,v){var m={};m[c]={};m[c][id]=v;return MINE.set(m,{merge:true});}
  return{settle:settle,collection:function(c){return{limit:function(){return this;},onSnapshot:function(f,e){(subs[c]=subs[c]||[]).push({f:f,e:e});setTimeout(function(){fire(c);},0);}};},
    doc:function(path){var a=path.split('/'),c=a[0],id=a[1];return{
      set:function(v){if(c==='day'){var t=B&&B.get(),ok=!!t&&t.date===id;
          if(ok)['water','cider','vits'].forEach(function(f){if((v[f]||0)!=(t[f]||0))ok=B.set(f,v[f])&&ok;});else if(B)B.set('',0);
          if(!ok)fire('day');return ok?Promise.resolve():Promise.reject(new Error('refused'));}
        return c==='points'?pay(id,v).then(rank):put(c,id,v);},
      delete:function(){return c==='points'?refund(id).then(rank):Promise.reject(new Error('refused'));},
      update:function(v){return c==='universes'?Promise.reject(new Error('use settle')):put(c,id,v);}};}};
}
var ready=new Promise(function(res){
  try{var app;try{app=firebase.app('bridge');}catch(e){app=firebase.initializeApp(CFG,'bridge');}var was='';firebase.auth(app).onAuthStateChanged(function(u){
    /* Signed out, or someone else signed in, after the map opened: start over, so nothing stays on a shared screen. */
    var me=(u&&u.uid)||'';if(was&&me!==was){document.documentElement.style.display='none';return location.reload();}was=me;
    if(!u||OK.indexOf((u.email||'').toLowerCase())<0)return res(null);
    u.getIdToken().then(function(){res(open_(u,app));},function(){res(null);});});}catch(e){res(null);}});
window.claude={use:function(n){return n==='db'?ready:Promise.resolve(null);}};
})();
