/* nanny-cal.js — Ava's schedule as a Week or Month board (NANNY-SPEC.md §20, 2026-12-28).
   One drawing of the schedule, shared by Ava's page (nanny.html) and the Nanny tab (family.js), so
   what Sam and Amy check is the same picture Ava gets. Modelled on the staff portal's "Mine" view.
   No DOM, no Firebase, no data: it takes plain objects and returns HTML strings and plain lists,
   and the planning half (what is saved, what is posted, what would change) is tested on its own
   in nanny-cal.test.js. Dates are "YYYY-MM-DD", weeks are keyed by their Monday, times are
   Seattle wall-clock "HH:MM". */
(function(root){
"use strict";
var N=(typeof module!=='undefined'&&module.exports)?require('./nanny-core.js'):root.NannyCore;
if(!N) return;
var WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
  MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
var USUAL_START='13:30', USUAL_PICKUP='15:10', USUAL_END='17:30', FRI_START='12:30';
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function dow(y){ var p=y.split('-'); return new Date(Date.UTC(+p[0],+p[1]-1,+p[2])).getUTCDay(); }
function weekOf(y){ return N.addDays(y,-((dow(y)+6)%7)); }
function monthAdd(m,n){ var p=m.split('-'); return new Date(Date.UTC(+p[0],+p[1]-1+n,1)).toISOString().slice(0,7); }
function monthName(m,today){ var n=MONTHS[+m.slice(5)-1]||m; return today&&m.slice(0,4)!==today.slice(0,4)?n+' '+m.slice(0,4):n; }
function monthEnd(m){ return N.addDays(monthAdd(m,1)+'-01',-1); }
/* Every Monday whose week touches the month. */
function weeksIn(m){ var o=[], w=weekOf(m+'-01'), e=monthEnd(m); while(w<=e){ o.push(w); w=N.addDays(w,7); } return o; }
function label(y){ var p=y.split('-'); return WD[dow(y)]+' '+(+p[2])+' '+MO[+p[1]-1]; }
function listOf(a){ return a.length<2?(a[0]||''):a.slice(0,-1).join(', ')+' and '+a[a.length-1]; }
function isHM(h){ return /^\d{2}:\d{2}$/.test(h||''); }
function h12(h){ if(!isHM(h)) return ''; var a=h.split(':'), x=+a[0]; return (x%12||12)+':'+a[1]+(x<12?'am':'pm'); }
function short(h){ return h12(h).replace(/[ap]m$/,''); }

/* ── Planning (the family's side) ─────────────────────────────────────────────────────────── */
function normDay(x){ x=x||{}; return {start:x.start!=null?x.start:USUAL_START,pickup:x.pickup||'',end:x.end||'',homework:!!x.homework,note:String(x.note||'')}; }
function sameDay(a,b){ return JSON.stringify(normDay(a))===JSON.stringify(normDay(b)); }
function usualDay(y){ return {start:dow(y)===5?FRI_START:USUAL_START,pickup:USUAL_PICKUP,end:USUAL_END,homework:dow(y)===2,note:''}; }
/* Ava's answer, only if it is for the list now sent (sending again clears it). */
function agreed(fd){ var a=fd&&fd.answer; return a&&a.v===fd.version&&Array.isArray(a.picked)?a.picked.slice().sort():null; }
function iso(v){ try{ return v&&v.toDate?v.toDate().toISOString():(v?String(v):''); }catch(e){ return ''; } }
/* One week as the family has it now. o = {pub, draft, fri, edits:{ymd:day|null}, note, today}.
   The saved copy wins; a week never saved or posted starts from the usual Tuesday. A Friday Ava
   agreed to AFTER the week was last saved joins it (saved later than that, the save wins).
   Days before today come from the posted week only and never change. */
function planWeek(wk,o){
  var pub=o.pub||null, dr=o.draft||null, src=dr||pub, days={}, sug={}, fri=N.addDays(wk,4), t=o.today, k;
  if(src) Object.keys(src.days||{}).forEach(function(d){ days[d]=normDay(src.days[d]); });
  else{ var tue=N.addDays(wk,1); if(tue>=t){ days[tue]=usualDay(tue); sug[tue]='usual'; } }
  var fd=o.fri, ag=agreed(fd);
  if(ag&&ag.indexOf(fri)>=0&&!days[fri]&&fri>=t){
    var saved=src?iso(src.updated_at||src.published_at):'';
    if(!saved||iso(fd.answer.at)>saved){ days[fri]=usualDay(fri); sug[fri]='agreed'; }
  }
  Object.keys(o.edits||{}).forEach(function(d){ if(weekOf(d)!==wk||d<t) return; delete sug[d];
    if(o.edits[d]) days[d]=normDay(o.edits[d]); else delete days[d]; });
  for(k=0;k<7;k++){ var y=N.addDays(wk,k); if(y>=t) break; delete days[y]; if(pub&&pub.days&&pub.days[y]) days[y]=normDay(pub.days[y]); }
  /* A Friday Ava said yes to that the family has since taken off, and no post has told Ava yet. */
  var drop=ag&&ag.indexOf(fri)>=0&&!days[fri]&&fri>=t&&!(pub&&((pub.days||{})[fri]||iso(pub.published_at)>iso(fd.answer.at)))?fri:null;
  return {wk:wk,days:days,drop:drop,suggested:sug,note:o.note!=null?o.note:(src?src.note||'':''),pub:pub};
}
/* What posting this week would change on Ava's page: [{ymd, kind:'add'|'change'|'remove', day, was}],
   {kind:'note'}, {kind:'drop'} (an agreed Friday that isn't happening) and {kind:'off'} (a week with no days that Ava has never been told about). */
function changes(p,today){
  var out=[], pd=(p.pub&&p.pub.days)||{}, all={};
  if(N.addDays(p.wk,6)<today) return out;
  Object.keys(p.days).concat(Object.keys(pd)).forEach(function(d){ if(d>=today) all[d]=1; });
  Object.keys(all).sort().forEach(function(d){ var a=p.days[d], b=pd[d];
    if(a&&!b) out.push({ymd:d,kind:'add',day:a});
    else if(!a&&b) out.push({ymd:d,kind:'remove',was:normDay(b)});
    else if(!sameDay(a,b)) out.push({ymd:d,kind:'change',day:a,was:normDay(b)}); });
  if((p.note||'').trim()!==((p.pub&&p.pub.note)||'').trim()) out.push({ymd:p.wk,kind:'note',note:(p.note||'').trim()});
  if(p.drop) out.push({ymd:p.drop,kind:'drop'});
  if(!p.pub&&!Object.keys(p.days).some(function(d){ return d>=today; })) out.push({ymd:p.wk,kind:'off'});
  return out;
}

/* ── What Ava sees ────────────────────────────────────────────────────────────────────────── */
/* weeks = {monday: posted week}, fris = [fridays docs]. Returns {ymd:{day, st}}, st one of
   'on' (posted), 'agreed' (a Friday Ava said yes to, times not posted yet), 'ask' (waiting on Ava). */
function posted(weeks,fris,today){
  var o={};
  Object.keys(weeks||{}).forEach(function(w){ var d=(weeks[w]&&weeks[w].days)||{}; Object.keys(d).forEach(function(k){ o[k]={day:normDay(d[k]),st:'on'}; }); });
  (fris||[]).forEach(function(f){ if(!f) return; var ag=agreed(f);
    (ag||(f.order||[]).slice(0,2)).forEach(function(d){ if(!o[d]&&d>=today&&!(ag&&weeks[weekOf(d)]&&iso(weeks[weekOf(d)].published_at)>iso(f.answer.at))) o[d]={day:null,st:ag?'agreed':'ask'}; }); });
  return o;
}
/* The Mondays in view that aren't posted and aren't over. */
function unposted(weeks,list,today){ return list.filter(function(w){ return !(weeks||{})[w]&&N.addDays(w,6)>=today; }); }

/* ── Drawing ──────────────────────────────────────────────────────────────────────────────── */
var STN={on:'',add:'not posted',change:'changed, not posted',remove:'coming off',agreed:'agreed',ask:'asked'};
/* v = {mode:'week'|'month', at:'YYYY-MM-DD' (week's Monday) | 'YYYY-MM', today, days:{ymd:{day,st}},
   tap:bool, pick:ymd}. A tappable cell carries data-d. */
function board(v){
  var cells=[], i, h='<div class="nc-dow" aria-hidden="true">'+['M','T','W','T','F','S','S'].map(function(x){ return '<span>'+x+'</span>'; }).join('')+'</div><div class="nc-grid">';
  if(v.mode==='week') for(i=0;i<7;i++) cells.push(N.addDays(v.at,i));
  else{ var a=weekOf(v.at+'-01'), e=monthEnd(v.at), z=N.addDays(weekOf(e),6); while(a<=z){ cells.push(a); a=N.addDays(a,1); } }
  cells.forEach(function(d){
    /* A month is posted in whole weeks, so a day next door that posting would also change shows here.
       Any other is just a gap. */
    var out=v.mode==='month'&&d.slice(0,7)!==v.at; if(out&&!(v.days[d]&&/^(add|change|remove)$/.test(v.days[d].st))){ h+='<div class="nc-c pad"></div>'; return; }
    var x=v.days[d], st=x?x.st:'', un=!x&&d>=v.today&&(v.miss||[]).indexOf(weekOf(d))>=0, cls='nc-c'+(x?' s-'+st:'')+(d<v.today?' past':'')+(d===v.today?' today':'')+(v.pick===d?' pick':'')+(out?' out':'')+(un?' un':'');
    var al=label(d)+(d===v.today?', today':'')+(x?(x.day?', '+h12(x.day.start)+' to '+h12(x.day.end):'')+(STN[st]?', '+STN[st]:''):un?', not posted yet':', off');
    var inner='<span class="n">'+(+d.slice(8))+(out?' '+MO[+d.slice(5,7)-1]:'')+'</span>'+(x?(x.day?'<span class="a">'+esc(short(x.day.start))+'<i>to '+esc(short(x.day.end))+'</i></span>':'<span class="a">'+(st==='ask'?'?':'Yes')+'</span>'):'');
    h+=v.tap&&d>=v.today?'<button type="button" class="'+cls+'" data-d="'+d+'" aria-label="'+esc(al)+'"'+(v.pick===d?' aria-pressed="true"':'')+'>'+inner+'</button>'
      :'<div class="'+cls+'" role="img" aria-label="'+esc(al)+'">'+inner+'</div>'; });
  return '<div class="nc">'+h+'</div></div>';
}
/* The days in view, spelled out under the board. */
function range(v){ return v.mode==='week'?[v.at,N.addDays(v.at,6)]:[v.at+'-01',monthEnd(v.at)]; }
function inView(v){ var r=range(v); return Object.keys(v.days).filter(function(d){ return d>=r[0]&&d<=r[1]; }).sort(); }
function rows(v){
  return inView(v).filter(function(d){ return d>=v.today||v.mode==='week'; }).map(function(d){ var x=v.days[d], y=x.day, tg=STN[x.st];
    return '<div class="nc-r'+(d===v.today?' today':'')+(d<v.today?' past':'')+(x.st==='remove'?' gone':'')+'"><div class="w"><b>'+WD[dow(d)]+'</b><span>'+esc(label(d).slice(4))+'</span></div><div class="t">'+
      (y?'<b>'+esc(h12(y.start))+' – '+esc(h12(y.end))+'</b>'+(d===v.today?'<em>Today</em>':'')+(tg&&x.st!=='on'?'<em class="q">'+esc(tg)+'</em>':'')+
        '<span>'+(y.pickup?'School pickup '+esc(h12(y.pickup)):'No school pickup')+(y.homework?' · Homework':'')+'</span>'+(y.note?'<span class="nt">'+esc(y.note)+'</span>':'')
      :x.st==='agreed'?'<b>You said yes</b><span>Times show here once they\'re posted.</span>':'<b>Waiting on your answer</b><span>See the Fridays card.</span>')+'</div></div>'; }).join('');
}
/* How far back and ahead the arrows go: the start of last month to six months out. */
function bounds(mode,today){ var m=today.slice(0,7), a=monthAdd(m,-1), z=monthAdd(m,6); return mode==='month'?[a,z]:[weekOf(a+'-01'),weekOf(monthEnd(z))]; }
function clamp(mode,at,today){ var b=bounds(mode,today); return at<b[0]?b[0]:at>b[1]?b[1]:at; }
/* Where a fresh page opens: this week, or next week when nothing is left in this one. */
function firstWeek(days,today){ var w=weekOf(today), e=N.addDays(w,6), n=N.addDays(w,7), ks=Object.keys(days);
  if(ks.some(function(d){ return d>=today&&d<=e; })) return w;
  return ks.some(function(d){ return d>=n&&d<=N.addDays(n,6); })?n:w; }
function weekTitle(w,today){ var t=weekOf(today); return w===t?'This week':w===N.addDays(t,7)?'Next week':'Week of '+label(w).slice(4); }

/* Ava's schedule exactly as Ava's page shows it. Also behind "See what Ava sees" on the Nanny tab.
   v = {mode, at, today, weeks, fris}. */
function avaView(v){
  var days=posted(v.weeks,v.fris,v.today), wl=v.mode==='week'?[v.at]:weeksIn(v.at), q={mode:v.mode,at:v.at,today:v.today,days:days};
  var r=range(v), miss=unposted(v.weeks,wl,v.today), have=inView(q), left=have.filter(function(d){ return d>=v.today&&days[d].st==='on'; }).length, over=r[1]<v.today; q.miss=miss;
  var wait=have.some(function(d){ return days[d].st!=='on'; }), h=board(q);
  h+='<div class="nc-l"><span><i class="k1"></i>You\'re working</span>'+(wait?'<span><i class="k2"></i>Not set yet</span>':'')+'<span><i class="k3"></i>Today</span></div>';
  /* A month counts as unposted when no week starting in it is posted; the few days shared with
     the month before don't make it look half done. */
  var own=wl.filter(function(w){ return N.addDays(w,6)>=v.today&&(v.mode==='week'||w>=r[0]); });
  if(own.length&&!left&&own.every(function(w){ return miss.indexOf(w)>=0; }))
    h+='<div class="nc-wn">'+esc(v.mode==='week'?weekTitle(v.at,v.today):monthName(v.at,v.today))+' isn\'t posted yet.</div>';
  else if(miss.length) h+='<div class="nc-wn">Not posted yet: the week'+(miss.length>1?'s':'')+' of '+esc(listOf(miss.map(function(w){ return label(w).slice(4); })))+'.</div>';
  var rs=rows(q);
  if(rs) h+='<div class="nc-rs">'+rs+'</div>';
  else if(!miss.length&&!over) h+='<div class="nc-wn">'+(v.mode==='week'?esc(weekTitle(v.at,v.today))+': no days':'No days left in '+esc(monthName(v.at,v.today)))+'.</div>';
  wl.forEach(function(w){ var d=(v.weeks||{})[w]; if(d&&d.note&&(v.mode==='week'||N.addDays(w,6)>=v.today)) h+='<div class="nc-wn"><small>Note for the week of '+esc(label(w).slice(4))+'</small>'+esc(d.note)+'</div>'; });
  return h;
}
/* Both hosts name their colours differently; each falls back to the other's. */
var CSS='.nc{--l:var(--line-2,var(--line));--m:var(--ink-mute,var(--mute));--s:var(--ink-soft,var(--soft));--nw:#f0b86e}'+
'.nc-top{display:flex;align-items:center;gap:8px;margin:0 0 12px}.nc-top b{flex:1;text-align:center;font:700 19px/1.1 var(--disp);letter-spacing:.05em}'+
'.nc-top button{width:44px;height:44px;border-radius:10px;border:1px solid var(--line-2,var(--line));background:var(--panel2);color:var(--ink);font:600 20px/1 var(--sans);cursor:pointer}.nc-top button:disabled{opacity:.3;cursor:default}'+
'.nc-dow,.nc-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.nc-dow{margin-bottom:5px}.nc-dow span{text-align:center;font:600 12px/1 var(--sans);color:var(--m)}'+
'.nc-c{appearance:none;box-sizing:border-box;width:100%;min-height:58px;margin:0;padding:6px 0;border-radius:8px;border:1.5px solid transparent;background:var(--panel2);color:var(--ink);text-align:center;font:inherit;display:flex;flex-direction:column;align-items:center;justify-content:flex-start}'+
'button.nc-c{cursor:pointer;-webkit-tap-highlight-color:transparent}.nc-c.pad{background:none}'+
'.nc-c .n{display:block;font:600 12px/1.1 var(--sans);color:var(--m)}.nc-c .a{display:block;margin-top:4px;font:700 13px/1.15 var(--sans)}.nc-c .a i{display:block;font:500 11px/1.2 var(--sans);font-style:normal;white-space:nowrap}@media(max-width:360px){.nc-c .a{font-size:12px}.nc-c .a i{font-size:9.5px}}'+
'.nc-c.s-on{background:var(--ac);color:#0b0b12}.nc-c.s-on .n{color:#0b0b12}'+
'.nc-c.s-add,.nc-c.s-change,.nc-c.s-ask,.nc-c.s-agreed{background:none;border:1.5px dashed var(--nw);color:var(--nw)}.nc-c.s-agreed{border-style:solid;border-color:var(--ac);color:var(--ac)}.nc-c.s-remove{background:none;border:1.5px dashed var(--l);color:var(--m)}.nc-c.s-remove .a{text-decoration:line-through}'+
'.nc-c.un{background:none;border-color:var(--panel2)}.nc-c.out{opacity:.65}.nc-c.past{opacity:.4}.nc-c.today{box-shadow:0 0 0 2px var(--ink)}.nc-c.pick{box-shadow:0 0 0 2px var(--nw)}'+
'.nc-l{display:flex;flex-wrap:wrap;gap:6px 14px;margin:10px 2px 0;font:500 12px/1.3 var(--sans);color:var(--ink-mute,var(--mute))}.nc-l i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:6px;vertical-align:-1px;box-sizing:border-box}.nc-l .k1{background:var(--ac)}.nc-l .k2{border:1.5px dashed #f0b86e}.nc-l .k3{box-shadow:0 0 0 2px var(--ink)}'+
'.nc-rs{margin-top:12px}.nc-r{display:flex;gap:12px;padding:11px 0;border-top:1px solid var(--line)}.nc-r .w{flex:0 0 54px}.nc-r .w b{display:block;font:700 15px/1.2 var(--sans)}.nc-r .w span{font:500 12.5px/1.3 var(--sans);color:var(--ink-mute,var(--mute))}'+
'.nc-r .t{flex:1;min-width:0}.nc-r .t b{font:600 15.5px/1.25 var(--sans)}.nc-r .t span{display:block;margin-top:2px;font:400 13.5px/1.4 var(--sans);color:var(--ink-soft,var(--soft));overflow-wrap:anywhere}.nc-r .t .nt{color:var(--ink)}'+
'.nc-r em{display:inline-block;margin-left:8px;padding:2px 8px;border-radius:999px;background:var(--ink);color:#0b0b12;font:600 11px/1.3 var(--sans)}.nc-r em.q{background:none;border:1px dashed #f0b86e;color:#f0b86e}.nc-r.past{opacity:.5}.nc-r.gone .t b{text-decoration:line-through}'+
'.nc-wn{margin-top:10px;padding:10px 12px;border-radius:8px;background:var(--panel2);font:400 14px/1.45 var(--sans);color:var(--ink)}.nc-wn small{display:block;margin-bottom:3px;font:600 12px/1.3 var(--sans);color:var(--ink-mute,var(--mute))}';

var api={weekOf:weekOf,monthAdd:monthAdd,monthName:monthName,monthEnd:monthEnd,weeksIn:weeksIn,label:label,listOf:listOf,h12:h12,normDay:normDay,sameDay:sameDay,
  usualDay:usualDay,agreed:agreed,planWeek:planWeek,changes:changes,posted:posted,unposted:unposted,board:board,rows:rows,inView:inView,inViewRange:range,avaView:avaView,firstWeek:firstWeek,bounds:bounds,clamp:clamp,weekTitle:weekTitle,CSS:CSS};
if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.NannyCal=api;
})(this);
