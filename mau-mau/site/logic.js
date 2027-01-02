// Regras de cada jogo. "alto": ganha quem tem mais pontos. "r": como se chama a rodada. "w": como se chama vencê-la.
const GAMES={
  maumau:{nome:'Mau mau',r:['rodada','rodadas'],w:['batida','batidas'],nw:'Ainda não bateu',cfg:{limit:50,mode:'over',out:'leave',late:'last',sym:'espada',size:1,alto:false}},
  canastra:{nome:'Canastra',r:['rodada','rodadas'],w:['batida','batidas'],nw:'Ainda não bateu',cfg:{limit:3000,late:'zero',sym:'copas',size:2,alto:true,v:{limpa:200,suja:100,batida:100,morto:-100}}},
  truco:{nome:'Truco',r:['mão','mãos'],w:['mão ganha','mãos ganhas'],nw:'Nenhuma mão ganha',cfg:{limit:12,late:'zero',sym:'paus',size:2,alto:true,tipo:'paulista'}},
  general:{nome:'General',r:['volta','voltas'],w:['general','generais'],nw:'Nenhum general',cfg:{limit:0,late:'zero',sym:'estrela',size:1,alto:true,boca:'vence',duplo:'nao',de:'1'}},
  rummikub:{nome:'Rummikub',r:['rodada','rodadas'],w:['rodada ganha','rodadas ganhas'],nw:'Nenhuma rodada ganha',cfg:{limit:0,late:'zero',sym:'estrela',size:1,alto:true,conta:'premio'}},
  cacheta:{nome:'Cacheta',r:['rodada','rodadas'],w:['batida','batidas'],nw:'Ainda não bateu',cfg:{limit:0,late:'last',sym:'copas',size:1,alto:true,ini:10,v:{corre:1,perde:2,dez:4}}},
  // Aqui o "win" da rodada é quem derrubou: cada torre soma uma queda, e ganha quem fica em pé.
  caiu:{nome:'Caiu Perdeu',r:['torre','torres'],w:['queda','quedas'],nw:'Nenhuma queda',u:['queda','quedas'],cfg:{limit:1,late:'zero',sym:'torre',size:1,alto:false}},
  // "win" é quem fez Flip 7 (sete números diferentes) e fechou a rodada.
  flip7:{nome:'Flip 7',r:['rodada','rodadas'],w:['Flip 7','Flip 7'],nw:'Nenhum Flip 7',cfg:{limit:200,late:'zero',sym:'estrela',size:1,alto:true,brutal:'nao'}},
  // Cada carta levada pesa contra. "rod": quantas rodadas tem a partida. "conta": pelas cartas ou pelos patos desenhados nelas.
  pato:{nome:'Nem a Pato!',r:['rodada','rodadas'],w:['carta','cartas'],nw:'Nenhuma carta',cfg:{limit:0,rod:10,late:'zero',sym:'pato',size:1,alto:false,conta:'cartas'}},
  // Variante: palpites em segredo. Quem passa da resposta estoura; quem chega mais perto sem passar ganha 1 ponto.
  secreto:{nome:'Nem a Pato! secreto',r:['rodada','rodadas'],w:['ponto','pontos'],nw:'Nenhum ponto',cfg:{limit:0,rod:10,late:'zero',sym:'pato',size:1,alto:true}},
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
// Flip 7. s: pontos de cada um sem o bônus. A rodada não fica negativa, e os 15 do Flip 7 entram depois disso.
// No modo brutal pode ficar negativa, e quem fez Flip 7 pode tirar 15 de outra pessoa em vez de somar.
function flip7(cfg,s,win,tira){const br=cfg.brutal==='sim',pts=Object.fromEntries(Object.entries(s).map(([i,v])=>[i,br?v:Math.max(0,v)]));if(win in pts){if(br&&tira!==win&&tira in pts)pts[tira]-=15;else pts[win]+=15}return pts}
// Aceita 1.500.000 e 1500000. Vírgula é decimal: 2,5
function parseNum(s){s=String(s??'').replace(/\s/g,'');if(!/^\d{1,3}(\.\d{3})+(,\d+)?$|^\d{1,15}(,\d+)?$/.test(s))return null;return +s.replace(/\./g,'').replace(',','.')}
// Quem chegou mais perto sem passar. No empate, todos os empatados.
function perto(resp,palp){const L=Object.keys(palp).filter(i=>palp[i]!=null&&palp[i]<=resp),m=Math.max(...L.map(i=>palp[i]));return L.filter(i=>palp[i]===m)}
// Casas do general: [chave, nome, valor]. De 1 a 6 vale a soma dos dados daquele número. cfg.de '4': sem as casas 1, 2 e 3.
const casas=cfg=>[...['1','2','3','4','5','6'].filter(n=>n>=(cfg.de==='4'?'4':'1')).map(n=>[n,n]),['seq','Sequência',20],['full','Full',30],['quadra','Quadra',40],['gen','General',50],...(cfg.duplo==='sim'?[['gen2','2º general',100]]:[])];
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
  const mau=jogo(g)==='maumau',cac=jogo(g)==='cacheta',cai=jogo(g)==='caiu',pat=jogo(g)==='pato',sec=jogo(g)==='secreto';let erro='',falta=false; // falta: alguma carta sem os patos anotados, então eles não desempatam
  const pv=p=>cfg.conta==='patos'?Math.max(0,(p.pato||0)-(p.dob||0)):p.cart||0,des=p=>(cfg.conta==='patos'?p.cart:falta?0:p.pato)||0;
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
      for(const i of who){const p=P[i],w=sec?+e.pts[i]>0:i===win;if(sec&&e.palp?.[i]>e.resp)p.est=(p.est||0)+1;let v=w&&mau?0:+(e.pts[i]||0);p.played++;if(pat){const a=pv(p);if(w){if(!e.patos)falta=true;p.cart=(p.cart||0)+(+e.n||1);p.pato=(p.pato||0)+(+e.patos||0)}p.dob=(p.dob||0)+(+e.dob?.[i]||0);v=pv(p)-a}p.pts+=v;if(cac){p.pts=Math.max(0,p.pts);if(e.correu?.includes(i))p.correu=(p.correu||0)+1;if(!p.pts)boom.push(i)}
        if(w){p.wins++;p.streak++;p.dry=0;p.best=Math.max(p.best,p.streak)}
        else{p.streak=0;p.dry++;p.drought=Math.max(p.drought,p.dry)}
        if((!w||!mau)&&e.pts[i]!=null){p.sum+=v;p.hands++;p.low=p.low==null?v:Math.min(p.low,v);p.high=p.high==null?v:Math.max(p.high,v)}
        if(pat)p.wins=p.cart||0;
        if(!v)p.zeros=(p.zeros||0)+1;
        p.line.push([n,p.pts]);
        if(cai&&cfg.limit&&p.pts>=cfg.limit)boom.push(i);
        if(mau&&cfg.limit&&(cfg.mode==='over'?p.pts>cfg.limit:p.pts>=cfg.limit))boom.push(i)}
      if(pat&&who.includes(e.erro))erro=e.erro;
      const safe=last(who.filter(i=>!boom.includes(i)).map(i=>P[i].pts));
      for(const i of boom){const p=P[i];p.booms++;if(cfg.out==='back'){p.pts=safe;p.line.push([n,safe])}else{p.on=false;p.why='boom';p.outAt=n}}
      if(boom.length)lastBoom=boom;
      rounds.push({n,idx,win,pts:e.pts,who,boom,after:Object.fromEntries(who.map(i=>[i,P[i].pts]))});
    }});
  const al=live(),best=a=>Math[cfg.alto?'max':'min'](...a.map(i=>P[i].pts));
  // Jogos com alvo: acaba quando alguém chega lá e há um único melhor. Empate na ponta pede mais uma rodada.
  const alvo=!mau&&!cai&&cfg.limit>0&&al.some(i=>P[i].pts>=cfg.limit)&&al.filter(i=>P[i].pts===best(al)).length===1;
  const over=ended||alvo||(rounds.length>0&&al.length<=1)||(pat&&!!erro)||((pat||sec)&&cfg.rod>0&&rounds.length>=cfg.rod);
  const pool=al.length?al.filter(i=>i!==erro):lastBoom,min=pool.length?best(pool):0;
  let winners=over&&rounds.length?pool.filter(i=>P[i].pts===min):[],mesa=[];
  if(pat&&winners.length){const d=Math.min(...winners.map(i=>des(P[i])));winners=winners.filter(i=>des(P[i])===d);
    // Pato da Mesa: quem mais levou, ou quem errou o "Na mosca!". No empate, decide o outro critério.
    const m=Math.max(...al.map(i=>P[i].pts)),T=al.filter(i=>P[i].pts===m),e=Math.max(...T.map(i=>des(P[i])));mesa=erro?[erro]:T.filter(i=>des(P[i])===e&&!winners.includes(i))}
  const rank=[...al].sort((a,b)=>(pat?(a===erro)-(b===erro)||P[a].pts-P[b].pts||des(P[a])-des(P[b]):0)||(cfg.alto?P[b].pts-P[a].pts:P[a].pts-P[b].pts)||P[b].wins-P[a].wins),gone=order.filter(i=>!P[i].on).sort((a,b)=>(P[b].outAt||0)-(P[a].outAt||0));
  return{cfg,P,order,rounds,over,winners,rank,gone,ended,mesa,erro};
}
const key=s=>s.trim().toLocaleLowerCase('pt-BR');
const gente=(g,i)=>g.team?.[i]?.length?g.team[i]:[g.names[i]];
// por: 'pessoa' ou 'time'
function overall(games,por='pessoa'){const M={};for(const g of games){const r=replay(g);if(!r.rounds.length)continue;for(const i of r.order){const L=por==='time'?[[gente(g,i).map(key).sort().join('+'),g.names[i]]]:gente(g,i).map(n=>[key(n),n]);for(const[k,name]of L){const m=M[k]??={name,games:0,wins:0,bat:0,booms:0,played:0},p=r.P[i];m.bat+=p.wins;m.booms+=p.booms;m.played+=p.played;if(r.over){m.games++;if(r.winners.includes(i))m.wins++}}}}return Object.values(M).sort((a,b)=>b.wins-a.wins||b.bat-a.bat)}
function parseCola(t){const cards=[],notes=[];for(let l of t.split('\n')){l=l.trim();if(!l)continue;const m=l.match(/^(\S{1,3})\s*[-–—:]\s*(.+)$/);m?cards.push([m[1].toUpperCase(),m[2]]):notes.push(l)}return{cards,notes}}
function colaMsg(t,nome='mau mau'){const{cards,notes}=parseCola(t);return[`*Cola ${['canastra','cacheta'].includes(nome)?'da':'do'} ${nome}* ${nome==='general'?'🎲':nome==='rummikub'?'🔢':nome==='caiu perdeu'?'🧱':nome==='flip 7'?'7️⃣':nome.startsWith('nem a pato')?'🦆':'♠️♥️♣️♦️'}`,'',...cards.map(([c,x])=>`*${c}* - ${x}`),...(notes.length?['']:[]),...notes.map(n=>'⚠️ '+n)].join('\n')}
// Só ignora maiúsculas. Acento conta: Vovó e Vovô são pessoas diferentes.
const chave=s=>s.trim().toLocaleLowerCase('pt-BR').normalize('NFC');
// Troca os nomes da partida pelos da lista da temporada, sem mexer no que está guardado. "antes" são as grafias antigas.
const mapa=L=>Object.fromEntries(L.flatMap(p=>[...p.antes,p.nome].map(n=>[chave(n),p.nome])));
function comNomes(g,M){const nm=n=>M[chave(n)]||n,team=g.team&&Object.fromEntries(Object.entries(g.team).map(([i,v])=>[i,v.map(nm)]));
  return{...g,...(team?{team}:{}),names:Object.fromEntries(Object.entries(g.names).map(([i,n])=>[i,team?.[i]?.length?team[i].length<2?team[i][0]:team[i].slice(0,-1).join(', ')+' e '+team[i].at(-1):nm(n)]))}}
// Temporada: junta partidas de várias mesas e tira tudo dos próprios jogos. Nada aqui é anotado à mão.
const semNome=n=>/^(nós|eles|time \d+)$/i.test(n.trim()); // duplas deixadas em branco
const BATE=['maumau','canastra','rummikub','cacheta']; // jogos em que alguém bate
const noJogo=g=>jogo(g)==='outro'?'em '+nomeJogo(g):(['canastra','cacheta'].includes(jogo(g))?'na ':'no ')+nomeJogo(g).toLowerCase();
const nomeJogo=g=>jogo(g)==='outro'?(g.cfg.nome||'Outro jogo'):GAMES[jogo(g)].nome;
function temporada(games){
  const key=chave;
  const P={},J={},H={},rod=[],fim=[],Q={},X={},Z={};let andamento=0,semNomes=0;
  const boa=(a,b)=>/^\p{Ll}/u.test(a)&&/^\p{Lu}/u.test(b)?b:a,pes=n=>{const p=P[key(n)]??={k:key(n),name:n,wins:0,games:0,bat:0,rod:0};p.name=boa(p.name,n);return p},gt=(g,i)=>gente(g,i).filter(n=>!semNome(n));
  for(const g of games){const r=replay(g);if(!r.rounds.length)continue;
    if(BATE.includes(jogo(g)))for(const o of r.rounds){const e=g.events[o.idx];rod.push({t:e.at||g.created+o.idx,win:e.fim?[]:o.win?gt(g,o.win):[],who:o.who.flatMap(i=>gt(g,i))})}
    if(jogo(g)==='caiu')for(const o of r.rounds)for(const n of o.win?gt(g,o.win):[]){pes(n);Q[key(n)]=(Q[key(n)]||0)+1}
    if(jogo(g)==='flip7')for(const o of r.rounds)for(const n of o.win?gt(g,o.win):[]){pes(n);X[key(n)]=(X[key(n)]||0)+1}
    if(!r.over||!r.winners.length){if(!r.over)andamento++;continue}
    for(const i of r.mesa||[])for(const n of gt(g,i)){pes(n);Z[key(n)]=(Z[key(n)]||0)+1}
    fim.push({g,r,t:Math.max(g.created,...g.events.map(e=>e.at||0))})}
  rod.sort((a,b)=>a.t-b.t);fim.sort((a,b)=>a.t-b.t);
  // Maior sequência e maior seca de cada pessoa, na ordem em que as coisas aconteceram
  const corre=(L,ok)=>{const m={};for(const x of L)for(const n of x.who){const q=m[key(n)]??={s:0,d:0,S:0,D:0};pes(n);if(ok(x,n)){q.S=Math.max(q.S,++q.s);q.d=0}else{q.D=Math.max(q.D,++q.d);q.s=0}}return f=>{const v=Math.max(0,...Object.values(m).map(q=>q[f]));return v?{v,w:Object.keys(m).filter(k=>m[k][f]===v).map(k=>P[k].name)}:null}};
  const tem=(L,n)=>L.some(x=>key(x)===key(n));
  for(const x of rod)for(const n of x.who){const p=pes(n);p.rod++;if(tem(x.win,n))p.bat++}
  const bat=corre(rod,(x,n)=>tem(x.win,n));
  const part=fim.map(({g,r,t})=>({g,r,t,win:r.winners.flatMap(i=>gt(g,i)),who:r.order.flatMap(i=>gt(g,i))})),vit=corre(part,(x,n)=>tem(x.win,n));
  const topo=O=>{const v=Math.max(...Object.values(O));return Object.keys(O).length?{v,w:Object.keys(O).filter(k=>O[k]===v).map(k=>P[k].name)}:null};
  let virada=null,apertada=null;
  for(const x of part){const{g,r}=x,nj=nomeJogo(g),j=J[key(nj)]??={nome:nj,n:0,p:{}};j.n++;if(!x.who.length||x.who.length<r.order.length)semNomes++;
    for(const n of x.who){const p=pes(n),q=j.p[key(n)]??={k:key(n),name:n,wins:0,games:0},w=tem(x.win,n);p.games++;q.games++;if(w){p.wins++;q.wins++}}
    const L=r.order.filter(i=>!r.winners.includes(i));
    for(const a of r.winners)for(const b of L)for(const m of gt(g,a))for(const n of gt(g,b)){(H[key(m)]??={})[key(n)]=(H[key(m)][key(n)]||0)+1}
    if(r.winners.length!==1||!L.length)continue;
    const w=r.winners[0],al=r.cfg.alto,esc=r.cfg.limit||(jogo(g)==='cacheta'?g.cfg.ini:0)||Math.max(1,...r.rounds.flatMap(o=>Object.values(o.after).map(Math.abs)));
    // Virada: o maior atraso de quem acabou ganhando. Compara pela proporção, porque 100 pontos na canastra não são 100 no truco.
    for(const o of r.rounds.slice(0,-1)){const V=o.who.filter(i=>i!==w).map(i=>o.after[i]);if(o.after[w]==null||!V.length)continue;const d=al?Math.max(...V)-o.after[w]:o.after[w]-Math.min(...V);if(d>0&&(!virada||d/esc>virada.q))virada={q:d/esc,d,g,w}}
    const V=L.filter(i=>r.P[i].why!=='saiu').map(i=>r.P[i].pts);if(V.length&&!r.boca&&!['caiu','pato'].includes(jogo(g))){const d=al?r.P[w].pts-Math.max(...V):Math.min(...V)-r.P[w].pts;if(d>=0&&(!apertada||d/esc<apertada.q))apertada={q:d/esc,d,g,w}}}
  const F=[];for(const a in H)for(const b in H[a])if(H[a][b]>1&&!H[b]?.[a])F.push({de:P[a].name,quem:P[b].name,n:H[a][b]});
  const mf=Math.max(0,...F.map(f=>f.n)),ord=(a,b)=>b.wins-a.wins||a.games-b.games||a.name.localeCompare(b.name);
  return{n:part.length,andamento,semNomes,part,pessoas:Object.values(P).sort(ord),jogos:Object.values(J).map(j=>({...j,p:Object.values(j.p).map(q=>({...q,name:P[q.k].name})).sort(ord)})).sort((a,b)=>b.n-a.n),
    seqBat:bat('S'),secaBat:bat('D'),seqVit:vit('S'),secaVit:vit('D'),virada,apertada,quedas:topo(Q),flips:topo(X),mesa:topo(Z),fregues:F.filter(f=>f.n===mf)};
}
