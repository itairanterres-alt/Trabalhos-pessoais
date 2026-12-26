const last=a=>a.length?Math.max(...a):0;
function parsePts(s){s=String(s??'').trim();if(!/^\d{1,4}(\s*\+\s*\d{1,4})*\s*\+?$/.test(s))return null;return s.split('+').reduce((a,b)=>a+(+b||0),0)}
// Refaz a partida inteira a partir dos eventos: corrigir uma rodada antiga recalcula tudo.
function replay(g,upto=g.events.length){
  let cfg={...g.cfg};const P={},order=[],rounds=[];let ended=false,lastBoom=[];
  const live=()=>order.filter(i=>P[i].on),worst=()=>last(live().map(i=>P[i].pts));
  const add=(id,pts)=>{P[id]={id,pts,on:true,why:'',wins:0,played:0,booms:0,streak:0,best:0,dry:0,drought:0,low:null,high:null,sum:0,hands:0,line:[[rounds.length,pts]]};order.push(id)};
  g.start.forEach(i=>add(i,0));
  g.events.slice(0,upto).forEach((e,idx)=>{
    if(e.t==='cfg')cfg={...e.cfg};
    else if(e.t==='end')ended=true;
    else if(e.t==='join'){if(!P[e.p])add(e.p,cfg.late==='last'?worst():0)}
    else if(e.t==='leave'){if(P[e.p]){P[e.p].on=false;P[e.p].why='saiu'}}
    else if(e.t==='back'){const p=P[e.p];if(p&&!p.on){const base=cfg.late==='last'?worst():0;p.pts=p.why==='boom'?base:Math.max(p.pts,base);p.on=true;p.why='';p.streak=p.dry=0;p.line.push(null,[rounds.length,p.pts])}}
    else if(e.t==='round'){
      const n=rounds.length+1,who=live(),boom=[];
      for(const i of who){const p=P[i],w=i===e.win,v=w?0:+(e.pts[i]||0);p.played++;p.pts+=v;
        if(w){p.wins++;p.streak++;p.dry=0;p.best=Math.max(p.best,p.streak)}
        else{p.streak=0;p.dry++;p.drought=Math.max(p.drought,p.dry);if(e.pts[i]!=null){p.sum+=v;p.hands++;p.low=p.low==null?v:Math.min(p.low,v);p.high=p.high==null?v:Math.max(p.high,v)}}
        p.line.push([n,p.pts]);
        if(cfg.limit&&(cfg.mode==='over'?p.pts>cfg.limit:p.pts>=cfg.limit))boom.push(i)}
      const safe=last(who.filter(i=>!boom.includes(i)).map(i=>P[i].pts));
      for(const i of boom){const p=P[i];p.booms++;if(cfg.out==='back'){p.pts=safe;p.line.push([n,safe])}else{p.on=false;p.why='boom';p.outAt=n}}
      if(boom.length)lastBoom=boom;
      rounds.push({n,idx,win:e.win,pts:e.pts,who,boom,after:Object.fromEntries(who.map(i=>[i,P[i].pts]))});
    }});
  const al=live(),over=ended||(rounds.length>0&&al.length<=1);
  const pool=al.length?al:lastBoom,min=pool.length?Math.min(...pool.map(i=>P[i].pts)):0;
  const winners=over&&rounds.length?pool.filter(i=>P[i].pts===min):[];
  const rank=[...al].sort((a,b)=>P[a].pts-P[b].pts||P[b].wins-P[a].wins),gone=order.filter(i=>!P[i].on).sort((a,b)=>(P[b].outAt||0)-(P[a].outAt||0));
  return{cfg,P,order,rounds,over,winners,rank,gone,ended};
}
const key=s=>s.trim().toLocaleLowerCase('pt-BR');
function overall(games){const M={};for(const g of games){const r=replay(g);if(!r.rounds.length)continue;for(const i of r.order){const k=key(g.names[i]),m=M[k]??={name:g.names[i],games:0,wins:0,bat:0,booms:0,played:0};const p=r.P[i];m.bat+=p.wins;m.booms+=p.booms;m.played+=p.played;if(r.over){m.games++;if(r.winners.includes(i))m.wins++}}}return Object.values(M).sort((a,b)=>b.wins-a.wins||b.bat-a.bat)}
function parseCola(t){const cards=[],notes=[];for(let l of t.split('\n')){l=l.trim();if(!l)continue;const m=l.match(/^(\S{1,3})\s*[-–—:]\s*(.+)$/);m?cards.push([m[1].toUpperCase(),m[2]]):notes.push(l)}return{cards,notes}}
function colaMsg(t){const{cards,notes}=parseCola(t);return['*Cola do mau mau* ♠️♥️♣️♦️','',...cards.map(([c,x])=>`*${c}* - ${x}`),...(notes.length?['']:[]),...notes.map(n=>'⚠️ '+n)].join('\n')}
