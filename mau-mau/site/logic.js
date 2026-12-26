// Regras de cada jogo. "alto": ganha quem tem mais pontos. "r": como se chama a rodada. "w": como se chama vencê-la.
const GAMES={
  maumau:{nome:'Mau mau',r:['rodada','rodadas'],w:['batida','batidas'],nw:'Ainda não bateu',cfg:{limit:100,mode:'reach',out:'leave',late:'last',sym:'espada',size:1,alto:false}},
  canastra:{nome:'Canastra',r:['rodada','rodadas'],w:['batida','batidas'],nw:'Ainda não bateu',cfg:{limit:3000,late:'zero',sym:'copas',size:2,alto:true,v:{limpa:200,suja:100,batida:100,morto:-100}}},
  truco:{nome:'Truco',r:['mão','mãos'],w:['mão ganha','mãos ganhas'],nw:'Nenhuma mão ganha',cfg:{limit:12,late:'zero',sym:'paus',size:2,alto:true,tipo:'paulista'}},
  general:{nome:'General',r:['volta','voltas'],w:['general','generais'],nw:'Nenhum general',cfg:{limit:0,late:'zero',sym:'estrela',size:1,alto:true,boca:'vence',duplo:'nao'}},
  rummikub:{nome:'Rummikub',r:['rodada','rodadas'],w:['rodada ganha','rodadas ganhas'],nw:'Nenhuma rodada ganha',cfg:{limit:0,late:'zero',sym:'estrela',size:1,alto:true,conta:'premio'}},
  cacheta:{nome:'Cacheta',r:['rodada','rodadas'],w:['batida','batidas'],nw:'Ainda não bateu',cfg:{limit:0,late:'last',sym:'copas',size:1,alto:true,ini:10,v:{corre:1,perde:2,dez:4}}},
  outro:{nome:'Outro jogo',r:['rodada','rodadas'],w:['rodada ganha','rodadas ganhas'],nw:'Nenhuma rodada ganha',cfg:{limit:0,late:'zero',sym:'estrela',size:1,alto:true,nome:''}}};
const TRUCO={paulista:{nome:'Paulista',passos:[1,3,6,9,12],alvo:12,especial:11},mineiro:{nome:'Mineiro',passos:[2,4,8,10,12],alvo:12,especial:10},gaucho:{nome:'Gaúcho',passos:[1,2,3,4,5,6],alvo:24}};
// Rummikub. s: soma das pedras que sobraram com cada um; win: quem bateu, ou vazio se as pedras acabaram.
// Quem bate ganha a soma dos outros. Sem batida, ganha quem tem menos, e só conta a diferença; no empate ninguém ganha.
// soma: regra sem prêmio. Cada um só acumula o que sobrou, e ganha a partida quem tem menos.
function rummi(s,win,soma){const L=Object.keys(s),fim=!win;let m=0;if(fim){m=Math.min(...L.map(i=>s[i]));const t=L.filter(i=>s[i]===m);win=t.length===1?t[0]:''}
  if(soma){const pts={...s};if(!fim)pts[win]=0;return{win,pts,fim}}
  const pts={};let g=0;for(const i of L)if(i!==win){pts[i]=m-s[i]||0;g-=pts[i]}if(win)pts[win]=g;return{win,pts,fim}}
// Cacheta: quem bate não perde nada; quem correu perde pouco, quem jogou e perdeu, mais; e mais ainda na batida com 10 cartas.
const cacheta=(cfg,who,win,correu,dez)=>Object.fromEntries(who.map(i=>[i,i===win?0:-Math.abs(correu.includes(i)?cfg.v.corre:dez?cfg.v.dez:cfg.v.perde)]));
// Casas do general: [chave, nome, valor]. De 1 a 6 vale a soma dos dados daquele número.
const casas=cfg=>[['1','Ás'],['2','Duque'],['3','Terno'],['4','Quadra (4)'],['5','Quina'],['6','Sena'],['seq','Sequência',20],['full','Full',30],['quadra','Quadra',40],['gen','General',50],...(cfg.duplo==='sim'?[['gen2','2º general',100]]:[])];
// Valores possíveis de uma casa: [pontos, texto, é de primeira]
function valores(cfg,c){const k=casas(cfg).find(x=>x[0]===c);if(!k)return[];if(!k[2])return[1,2,3,4,5].map(n=>[n*+c,`${n} ${n>1?'dados':'dado'}`]);if(c==='gen')return[[50,'Normal'],[100,cfg.boca==='vence'?'De primeira, ganha o jogo':'De primeira',true]];if(c==='gen2')return[[100,'Normal']];return[[k[2],'Normal'],[k[2]+5,'De primeira',true]]}
function replayGeneral(g,upto){
  let cfg={...g.cfg},ended=false;const P={},order=[],on=i=>P[i].on;
  const add=id=>{if(P[id])return;P[id]={id,pts:0,on:true,why:'',wins:0,played:0,booms:0,best:0,drought:0,low:null,high:null,sum:0,hands:0,line:[[0,0]],casa:{},ord:[]};order.push(id)};
  g.start.forEach(add);
  for(const e of g.events.slice(0,upto)){const p=P[e.p];if(e.t==='cfg')cfg={...e.cfg};else if(e.t==='end')ended=true;else if(e.t==='join')add(e.p);else if(p&&e.t==='leave'){p.on=false;p.why='saiu'}else if(p&&e.t==='back'){p.on=true;p.why=''}
    else if(p&&e.t==='dado'){p.ord=p.ord.filter(c=>c!==e.c);delete p.casa[e.c];if(e.v!=null){p.casa[e.c]={v:+e.v||0,s:!!e.s};p.ord.push(e.c)}}}
  const C=casas(cfg).map(c=>c[0]);let boca=null;
  for(const i of order){const p=P[i];p.ord=p.ord.filter(c=>C.includes(c));for(const c of p.ord){const{v,s}=p.casa[c];p.pts+=v;p.played++;p.line.push([p.played,p.pts]);if(c[0]==='g'&&v>0)p.wins++;if(!v)p.riscos=(p.riscos||0)+1;if(s&&v)p.bocas=(p.bocas||0)+1;if(c==='gen'&&s&&v&&cfg.boca==='vence'&&p.on)boca??=i}}
  const al=order.filter(on),n=Math.max(0,...order.map(i=>P[i].played)),rounds=[];
  for(let k=1;k<=n;k++)rounds.push({n:k,win:'',pts:{},boom:[],who:order,after:Object.fromEntries(order.map(i=>[i,P[i].line[Math.min(k,P[i].played)][1]]))});
  const cheio=al.length>0&&n>0&&al.every(i=>P[i].played>=C.length),over=ended||!!boca||cheio||(n>0&&al.length<=1),mx=Math.max(...al.map(i=>P[i].pts));
  return{cfg,P,order,rounds,over,boca,winners:!over||!n?[]:boca?[boca]:al.filter(i=>P[i].pts===mx),rank:[...al].sort((a,b)=>(b===boca)-(a===boca)||P[b].pts-P[a].pts),gone:order.filter(i=>!on(i)),ended};
}
const jogo=g=>GAMES[g.game]?g.game:'maumau';
const last=a=>a.length?Math.max(...a):0;
function parsePts(s){s=String(s??'').trim();if(!/^\d{1,4}(\s*\+\s*\d{1,4})*\s*\+?$/.test(s))return null;return s.split('+').reduce((a,b)=>a+(+b||0),0)}
// Refaz a partida inteira a partir dos eventos: corrigir uma rodada antiga recalcula tudo.
// Aceita soma e subtração: 200+100-45
function parseSoma(s){s=String(s??'').replace(/[−–]/g,'-').replace(/\s/g,'');if(!/^-?\d{1,5}([+-]\d{1,5})*[+-]?$/.test(s))return null;return(s.match(/[+-]?\d+/g)||[]).reduce((a,b)=>a+ +b,0)}
function replay(g,upto=g.events.length){
  if(jogo(g)==='general')return replayGeneral(g,upto);
  const mau=jogo(g)==='maumau',cac=jogo(g)==='cacheta';
  let cfg={...g.cfg};const P={},order=[],rounds=[];let ended=false,lastBoom=[];
  const live=()=>order.filter(i=>P[i].on),worst=()=>{const a=live().map(i=>P[i].pts);return cfg.alto&&a.length?Math.min(...a):last(a)};
  const add=(id,pts)=>{P[id]={id,pts,on:true,why:'',wins:0,played:0,booms:0,streak:0,best:0,dry:0,drought:0,low:null,high:null,sum:0,hands:0,line:[[rounds.length,pts]]};order.push(id)};
  g.start.forEach(i=>add(i,cac?cfg.ini:0));
  g.events.slice(0,upto).forEach((e,idx)=>{
    if(e.t==='cfg')cfg={...e.cfg};
    else if(e.t==='end')ended=true;
    else if(e.t==='join'){if(!P[e.p])add(e.p,cfg.late==='last'?worst():cac?cfg.ini:0)}
    else if(e.t==='leave'){if(P[e.p]){P[e.p].on=false;P[e.p].why='saiu'}}
    else if(e.t==='back'){const p=P[e.p];if(p&&!p.on){const base=cfg.late==='last'?worst():cac?cfg.ini:0;p.pts=p.why==='boom'?base:cac?p.pts:Math.max(p.pts,base);p.on=true;p.why='';p.streak=p.dry=0;p.line.push(null,[rounds.length,p.pts])}}
    else if(e.t==='round'){
      const n=rounds.length+1,who=live(),boom=[];
      let win=e.win;if(jogo(g)==='outro'){const m=Math[cfg.alto?'max':'min'](...who.map(i=>+(e.pts[i]||0))),t=who.filter(i=>+(e.pts[i]||0)===m);win=t.length===1?t[0]:''}
      for(const i of who){const p=P[i],w=i===win,v=w&&mau?0:+(e.pts[i]||0);p.played++;p.pts+=v;if(cac){p.pts=Math.max(0,p.pts);if(e.correu?.includes(i))p.correu=(p.correu||0)+1;if(!p.pts)boom.push(i)}
        if(w){p.wins++;p.streak++;p.dry=0;p.best=Math.max(p.best,p.streak)}
        else{p.streak=0;p.dry++;p.drought=Math.max(p.drought,p.dry)}
        if((!w||!mau)&&e.pts[i]!=null){p.sum+=v;p.hands++;p.low=p.low==null?v:Math.min(p.low,v);p.high=p.high==null?v:Math.max(p.high,v)}
        p.line.push([n,p.pts]);
        if(mau&&cfg.limit&&(cfg.mode==='over'?p.pts>cfg.limit:p.pts>=cfg.limit))boom.push(i)}
      const safe=last(who.filter(i=>!boom.includes(i)).map(i=>P[i].pts));
      for(const i of boom){const p=P[i];p.booms++;if(cfg.out==='back'){p.pts=safe;p.line.push([n,safe])}else{p.on=false;p.why='boom';p.outAt=n}}
      if(boom.length)lastBoom=boom;
      rounds.push({n,idx,win,pts:e.pts,who,boom,after:Object.fromEntries(who.map(i=>[i,P[i].pts]))});
    }});
  const al=live(),best=a=>Math[cfg.alto?'max':'min'](...a.map(i=>P[i].pts));
  // Jogos com alvo: acaba quando alguém chega lá e há um único melhor. Empate na ponta pede mais uma rodada.
  const alvo=!mau&&cfg.limit>0&&al.some(i=>P[i].pts>=cfg.limit)&&al.filter(i=>P[i].pts===best(al)).length===1;
  const over=ended||alvo||(rounds.length>0&&al.length<=1);
  const pool=al.length?al:lastBoom,min=pool.length?best(pool):0;
  const winners=over&&rounds.length?pool.filter(i=>P[i].pts===min):[];
  const rank=[...al].sort((a,b)=>(cfg.alto?P[b].pts-P[a].pts:P[a].pts-P[b].pts)||P[b].wins-P[a].wins),gone=order.filter(i=>!P[i].on).sort((a,b)=>(P[b].outAt||0)-(P[a].outAt||0));
  return{cfg,P,order,rounds,over,winners,rank,gone,ended};
}
const key=s=>s.trim().toLocaleLowerCase('pt-BR');
const gente=(g,i)=>g.team?.[i]?.length?g.team[i]:[g.names[i]];
// por: 'pessoa' ou 'time'
function overall(games,por='pessoa'){const M={};for(const g of games){const r=replay(g);if(!r.rounds.length)continue;for(const i of r.order){const L=por==='time'?[[gente(g,i).map(key).sort().join('+'),g.names[i]]]:gente(g,i).map(n=>[key(n),n]);for(const[k,name]of L){const m=M[k]??={name,games:0,wins:0,bat:0,booms:0,played:0},p=r.P[i];m.bat+=p.wins;m.booms+=p.booms;m.played+=p.played;if(r.over){m.games++;if(r.winners.includes(i))m.wins++}}}}return Object.values(M).sort((a,b)=>b.wins-a.wins||b.bat-a.bat)}
function parseCola(t){const cards=[],notes=[];for(let l of t.split('\n')){l=l.trim();if(!l)continue;const m=l.match(/^(\S{1,3})\s*[-–—:]\s*(.+)$/);m?cards.push([m[1].toUpperCase(),m[2]]):notes.push(l)}return{cards,notes}}
function colaMsg(t,nome='mau mau'){const{cards,notes}=parseCola(t);return[`*Cola ${['canastra','cacheta'].includes(nome)?'da':'do'} ${nome}* ${nome==='general'?'🎲':nome==='rummikub'?'🔢':'♠️♥️♣️♦️'}`,'',...cards.map(([c,x])=>`*${c}* - ${x}`),...(notes.length?['']:[]),...notes.map(n=>'⚠️ '+n)].join('\n')}
