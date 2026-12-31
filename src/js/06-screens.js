/* ================= moto ================= */
function renderMoto(){
  $("mNome").textContent=DB.moto.nome||"Nossa moto";
  const o=odoAtual(),cs=consumos(),k=kmlMedio(cs),aut=autonomia();
  const ano=thisYear();const gA=DB.gastos.filter(g=>(g.data||"").startsWith(ano));
  const kmAno=reais().filter(v=>v.inicio&&v.inicio.startsWith(ano)).reduce((a,v)=>a+tripKm(v),0);
  $("mStats").innerHTML=statBox(o.km!=null?fmtKm(o.km):"–","odômetro (km)",true)+statBox(k?fmtN(k):"–","km/l médio")+statBox(aut?"~"+fmtKm(aut)+" km":"–","autonomia")+statBox(fmtR0(totalGastos(gA.filter(g=>g.cat==="combustivel"||g.cat==="manutencao"))),"moto em "+ano);
  const kmO=kmOdoAno(ano);
  $("mKmAno").innerHTML=kmO?`Em ${ano} a moto rodou <b class="num">${fmtKm(kmO)} km</b> pelo odômetro, contando viagens, rolês e ida ao trabalho${kmAno>0?`. Desses, <b class="num">${fmtKm(Math.min(kmAno,kmO))} km</b> foram em viagens gravadas`:""}.`:`Lance os abastecimentos com o odômetro, até os do dia a dia, que o app mostra aqui quantos km a moto rodou em ${ano}.`;
  const al=[];
  if(o.km==null)al.push(`<div class="alert warn" style="cursor:default"><span class="grow"><b>Informe o odômetro</b><small>Sem ele o app não sabe quantos km faltam pra cada troca.</small></span><button class="btn btn-sm" type="button" id="mOdoNow">Informar</button></div>`);
  const np=problemas().length;if(np)al.push(`<button type="button" class="alert bad" data-go="revisar"><span class="badge bad">Conferir</span><span class="grow"><b>${plural(np,"coisa pra conferir","coisas pra conferir")}</b><small>Lançamentos que parecem errados</small></span><span class="chev">${ic("chev",18)}</span></button>`);
  $("mAlerts").innerHTML=al.join("");const on=$("mOdoNow");if(on)on.onclick=()=>openMotoSheet(true);
  const its=DB.itens.map(i=>({i,s:itemStatus(i)})).sort((a,b)=>a.s.ordem-b.s.ordem);
  $("mItems").innerHTML=its.length?its.map(({i,s})=>`<button type="button" class="item" data-it="${i.id}"><span class="t"><b>${esc(i.nome)}</b><small>${esc([s.partes&&s.partes.length?s.partes.join(" · "):"",s.det].filter(Boolean).join(" — "))}</small></span><span class="badge ${s.cls}">${s.txt}</span></button>`).join("")
    :`<div class="empty"><b>Nenhum item</b>Toque em "+ Item" pra cadastrar.</div>`;
  $("mItems").querySelectorAll("[data-it]").forEach(b=>b.onclick=()=>openItemSheet(b.dataset.it));
  const box=$("mChartBox");
  if(!cs.length)box.innerHTML=`<p class="note">O km/l aparece depois de <b>dois abastecimentos com tanque cheio</b> e odômetro anotado.</p>`;
  else{const last=cs.slice(-10);const ult=cs[cs.length-1];
    box.innerHTML=`<div class="between" style="margin-bottom:6px"><span class="note">Último: <b class="num">${ult.fora?"erro":fmtN(ult.kml)+" km/l"}</b></span><span class="note">Média: <b class="num">${fmtN(k)} km/l</b></span></div>`+
      barChart(last.map(c=>({l:fmtData(c.data).slice(0,5),v:c.fora?KML_MAX:c.kml,t:c.fora?"erro":fmtN(c.kml),c:c.fora?"var(--bad)":null})),"var(--ember)",{label:"Consumo dos últimos tanques"})+
      (cs.some(c=>c.fora)?`<p class="note">Barras vermelhas: consumo impossível, ficou fora da média. <button type="button" class="btn btn-sm btn-ghost" data-go="revisar">Corrigir</button></p>`:"")}
  const fs=DB.gastos.filter(g=>g.cat==="combustivel").sort((a,b)=>(b.data||"").localeCompare(a.data||"")||(b.odo||0)-(a.odo||0));
  const byId=new Map(cs.map(c=>[c.id,c]));
  $("mFuels").innerHTML=fs.length?fs.slice(0,20).map(g=>{const c=byId.get(g.id);return gastoRow(g,true,c?(c.fora?`<span style="color:var(--bad)">erro: ${fmtN(c.kml,0)} km/l</span>`:fmtN(c.kml)+" km/l"):g.cheio===false?"tanque parcial":"tanque cheio")}).join(""):`<div class="empty"><b>Nenhum abastecimento</b>Toque em "+ Abastecer" no próximo posto.</div>`;
  bindGastoRows($("mFuels"));
}
function updateDots(){$("motoDot").hidden=!DB.itens.some(i=>itemStatus(i).cls==="bad");
  $("maisDot").hidden=!(problemas().some(p=>p.nivel==="bad")||DB.docs.some(d=>docStatus(d).cls==="bad"));
  const on=!!(REC&&REC.ativo);$("tabRec").classList.toggle("on",on);$("recPill").hidden=!on||screen==="gravar";if(on)$("recPillTxt").textContent=`REC ${fmtKm1(REC.km||0)} km`}
$("mFuel").onclick=()=>openGastoSheet({cat:"combustivel"});
$("mService").onclick=()=>openGastoSheet({cat:"manutencao"});
$("mNewItem").onclick=()=>openItemSheet(null);
$("mEdit").onclick=()=>openMotoSheet(false);
$("mOdoBtn").onclick=()=>openMotoSheet(true);

/* ================= mais ================= */
function renderMais(){
  const mv=DB.monumentos.filter(m=>m.visitado).length,cq=conquistas(),np=problemas().length,pp=DB.posts.filter(x=>x.status==="postado").length;
  const dv=DB.docs.filter(d=>["bad","warn"].includes(docStatus(d).cls)).length;
  const M=[["checkins","flag","Nosso Brasil",`${ufsVisitados().size}/27 estados · ${DB.checkins.length} check-ins`],
    ["rota","stamp","Passaporte Rota Biker",`${mv} de ${DB.monumentos.length} carimbos`],
    ["conquistas","trophy","Conquistas",`${cq.filter(c=>c.ok).length} de ${cq.length}`],
    ["resumo","chart","Resumo do ano","Km, gastos e recordes"],
    ["gastos","wallet","Gastos","Todos os lançamentos"],
    ["favoritos","star","Favoritos","Lugares que valem voltar"],
    ["galeria","gallery","Álbum de fotos","Fotos com dia e cidade"],
    ["posts","post","Postagens",DB.posts.length?`${pp} postadas · ${DB.posts.length-pp} na fila`:"Instagram e Estrada X"],
    ["docs","doc","Documentos",dv?`${plural(dv,"vencendo","vencendo")}`:"CNH, CRLV, seguro, IPVA",dv?"warn":""],
    ["sos","sos","Emergência","Ficha pra socorrista"],
    ["revisar","check","Revisar dados",np?plural(np,"coisa pra conferir","coisas pra conferir"):"Tudo certo",np?"bad":"ok"],
    ["ajustes","gear","Ajustes","Cidade base, nomes, contatos, tema"],
    ["backup","save","Backup",DB.ultimoBackup?"Último: "+new Date(DB.ultimoBackup).toLocaleDateString("pt-BR"):"Nenhum backup ainda",DB.ultimoBackup?"":"warn"]];
  $("maisMenu").innerHTML=M.map(([go,i,n,d,b])=>`<button type="button" class="mi" data-go="${go}">${ic(i,26)}<b>${n}</b><small>${esc(d)}</small>${b?`<span class="badge ${b}">${b==="ok"?"OK":"!"}</span>`:""}</button>`).join("");
}

/* ================= resumo do ano ================= */
let rYear=null;
function yearChips(el,sel,onPick,withAll){
  const ys=years();const list=(withAll?["todos"]:[]).concat(ys.length?ys:[thisYear()]);
  el.innerHTML=list.map(y=>`<button type="button" class="chip" aria-pressed="${y===sel}" data-y="${y}">${y==="todos"?"Todos":y}</button>`).join("");
  el.querySelectorAll("[data-y]").forEach(b=>b.onclick=()=>onPick(b.dataset.y));
}
function renderResumo(){
  const ys=years();if(!rYear||!ys.includes(rYear))rYear=ys.includes(thisYear())?thisYear():(ys[0]||thisYear());
  yearChips($("resYears"),rYear,y=>{rYear=y;renderResumo()},false);
  const vs=reais().filter(v=>ano(v)===rYear),gs=DB.gastos.filter(g=>(g.data||"").startsWith(rYear));
  const km=vs.reduce((a,v)=>a+tripKm(v),0),tot=totalGastos(gs),lit=gs.filter(g=>g.cat==="combustivel").reduce((a,g)=>a+(+g.litros||0),0);
  const gTrips=totalGastos(gs.filter(g=>g.viagemId&&vs.some(v=>v.id===g.viagemId)));
  const cks=DB.checkins.filter(c=>(c.data||"").startsWith(rYear));const ufs=new Set(cks.map(c=>c.uf).filter(u=>UFS.includes(u)));
  $("resStats").innerHTML=statBox(fmtKm(km),"km rodados",true)+statBox(vs.length,"viagens")+statBox(vs.reduce((a,v)=>a+dias(v),0),"dias na estrada")+statBox(vs.reduce((a,v)=>a+(v.paradas||[]).length,0),"paradas")+
    statBox(fmtR0(tot),"gasto total")+statBox(km>0&&gTrips>0?fmtR(gTrips/km):"–","R$ por km")+statBox(fmtN(lit,0),"litros")+statBox(fmtN(kmlMedio(consumos().filter(c=>(c.data||"").startsWith(rYear)))),"km/l médio")+
    statBox(cks.length,"check-ins")+statBox(ufs.size,"estados")+statBox(DB.monumentos.filter(m=>m.visitado&&(m.data||"").startsWith(rYear)).length,"carimbos")+statBox(DB.posts.filter(p=>p.status==="postado"&&(p.data||"").startsWith(rYear)).length,"posts");
  const mk=Array(12).fill(0);vs.forEach(v=>{if(v.inicio)mk[+v.inicio.slice(5,7)-1]+=tripKm(v)});
  $("rMonths").innerHTML=mk.some(x=>x>0)?barChart(mk.map((v,i)=>({l:"JFMAMJJASOND"[i],v,t:v>0?fmtKm(v):""})),"var(--ember)",{label:"Km por mês"}):`<p class="note">Sem viagens com data em ${rYear}.</p>`;
  $("rCats").innerHTML=catBars(gs)||`<p class="note">Nenhum gasto lançado em ${rYear}.</p>`;
  const comb=totalGastos(gs.filter(g=>g.cat==="combustivel")),man=totalGastos(gs.filter(g=>g.cat==="manutencao"));
  const odoKm=(()=>{const o=DB.gastos.filter(g=>g.odo!=null&&(g.data||"").startsWith(rYear)).map(g=>g.odo).sort((a,b)=>a-b);const c=consumos().filter(x=>!x.fora&&(x.data||"").startsWith(rYear));return c.reduce((a,x)=>a+x.km,0)||(o.length>1?o[o.length-1]-o[0]:0)})();
  $("rCusto").innerHTML=`<div class="rec"><span>Combustível</span><b class="num">${fmtR0(comb)}</b></div><div class="rec"><span>Manutenção</span><b class="num">${fmtR0(man)}</b></div>`+
    (odoKm>0?`<div class="rec"><span>Km no odômetro (aprox.)</span><b class="num">${fmtKm(odoKm)}</b></div><div class="rec"><span>Custo por km da moto</span><b class="num">${fmtR((comb+man)/odoKm)}</b></div>`:`<p class="note">Lance abastecimentos com odômetro pra ver o custo por km.</p>`);
  const recs=[];
  if(vs.length){
    const longa=[...vs].sort((a,b)=>tripKm(b)-tripKm(a))[0];recs.push(["Viagem mais longa",`${esc(longa.nome)} · ${fmtKm(tripKm(longa))} km`]);
    const maisDias=[...vs].sort((a,b)=>dias(b)-dias(a))[0];if(dias(maisDias)>1)recs.push(["Mais dias na estrada",`${esc(maisDias.nome)} · ${dias(maisDias)} dias`]);
    const cara=[...vs].map(v=>({v,g:totalGastos(gastosDaViagem(v))})).sort((a,b)=>b.g-a.g)[0];if(cara.g>0)recs.push(["Viagem mais cara",`${esc(cara.v.nome)} · ${fmtR0(cara.g)}`]);
    const alta=vs.map(v=>({v,s:tripStats(v)})).filter(x=>x.s&&x.s.eMax!=null).sort((a,b)=>b.s.eMax-a.s.eMax)[0];if(alta)recs.push(["Lugar mais alto",`${esc(alta.v.nome)} · ${fmtKm(alta.s.eMax)} m`]);
    const rap=vs.map(v=>({v,s:tripStats(v)})).filter(x=>x.s&&x.s.vmax).sort((a,b)=>b.s.vmax-a.s.vmax)[0];if(rap)recs.push(["Velocidade máxima",`${esc(rap.v.nome)} · ${fmtN(rap.s.vmax,0)} km/h`]);
    const mes=mk.indexOf(Math.max(...mk));if(mk[mes]>0)recs.push(["Mês que mais rodaram",`${MESES[mes]} · ${fmtKm(mk[mes])} km`]);
  }
  $("rRecs").innerHTML=recs.length?recs.map(([a,b])=>`<div class="rec"><span>${a}</span><b>${b}</b></div>`).join(""):`<p class="note" style="margin-top:8px">Os recordes aparecem quando tiver viagens em ${rYear}.</p>`;
}
$("rMap").onclick=()=>{gYear=rYear||"todos";vwMode="mapa";go("viagens")};
let gfYear="todos";
function renderAllGastos(){
  yearChips($("gYears"),gfYear,y=>{gfYear=y;renderAllGastos()},true);
  const gs=DB.gastos.filter(g=>gfYear==="todos"||(g.data||"").startsWith(gfYear)).sort((a,b)=>(b.data||"").localeCompare(a.data||""));
  $("gTotal").textContent=fmtR(totalGastos(gs));
  $("gList").innerHTML=gs.length?gs.map(g=>gastoRow(g,true)).join(""):`<div class="empty"><b>Nenhum gasto</b>Toque em "+ Gasto" pra lançar.</div>`;
  bindGastoRows($("gList"));
}
$("gAdd").onclick=()=>openGastoSheet({cat:"comida"});

/* ================= passaporte rota biker ================= */
let rbFilt="todos";
function renderRota(){
  const ms=sortedMon(),mv=ms.filter(m=>m.visitado).length,pct=ms.length?mv/ms.length*100:0;
  $("rbProg").textContent=`${mv} de ${ms.length} carimbos`;$("rbPct").textContent=fmtN(pct,0)+"%";$("rbBar").style.width=pct.toFixed(1)+"%";
  const F=[["todos","Todos"],["faltam","Faltam"],["visitados","Carimbados"],["perto","Mais perto de casa"]];
  $("rbFilter").innerHTML=F.map(([id,n])=>`<button type="button" class="chip" aria-pressed="${rbFilt===id}" data-f="${id}">${n}</button>`).join("");
  $("rbFilter").querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{rbFilt=b.dataset.f;renderRota()});
  let list=ms;
  if(rbFilt==="faltam")list=ms.filter(m=>!m.visitado);
  if(rbFilt==="visitados")list=ms.filter(m=>m.visitado);
  if(rbFilt==="perto")list=ms.filter(m=>!m.visitado&&m.lat!=null).sort((a,b)=>hav(casa(),[a.lat,a.lon])-hav(casa(),[b.lat,b.lon]));
  $("rbList").innerHTML=list.length?list.map(m=>`<button type="button" class="stamp${m.visitado?" ok":""}" data-mon="${m.id}" aria-label="${esc(monLabel(m))}${m.visitado?", carimbado":""}"><b>${m.num??"★"}</b><span>${esc(m.cidade)}${m.uf?"/"+esc(m.uf):""}</span>${m.visitado&&m.data?`<em>${fmtData(m.data).slice(0,5)}</em>`:m.sit&&/constru/i.test(m.sit)?`<em>em obra</em>`:rbFilt==="perto"&&m.lat!=null?`<em>${fmtKm(hav(casa(),[m.lat,m.lon]))} km</em>`:""}</button>`).join("")
    :`<div class="empty" style="grid-column:1/-1"><b>${rbFilt==="visitados"?"Nenhum carimbo ainda":"Nada aqui"}</b>${rbFilt==="visitados"?'Toque num monumento pra marcar a visita, ou crie uma parada do tipo "Monumento".':""}</div>`;
  $("rbList").querySelectorAll("[data-mon]").forEach(b=>b.onclick=()=>openMonSheet(b.dataset.mon));
}
$("rbAdd").onclick=()=>openMonSheet(null);
$("rbMap").onclick=()=>{gRota=true;vwMode="mapa";go("viagens")};

/* ================= favoritos ================= */
let favTipo="todos";
function renderFav(){
  const all=[];reais().forEach(v=>(v.paradas||[]).forEach(s=>{if(s.fav)all.push({v,s})}));
  $("favFilter").innerHTML=[["todos","Todos"],...TIPOS.map(t=>[t.id,t.nome])].map(([id,n])=>`<button type="button" class="chip" aria-pressed="${favTipo===id}" data-ft="${id}">${n}</button>`).join("");
  $("favFilter").querySelectorAll("[data-ft]").forEach(b=>b.onclick=()=>{favTipo=b.dataset.ft;renderFav()});
  const list=all.filter(x=>favTipo==="todos"||x.s.tipo===favTipo).sort((a,b)=>(b.s.data||"").localeCompare(a.s.data||""));
  $("favList").innerHTML=list.length?list.map(({v,s})=>{const tp=tipo(s.tipo);return`<div class="mon"><span class="dot" style="background:${tp.cor};width:14px;height:14px"></span><div class="t"><b><span class="star">★</span> ${esc(s.nome||tp.nome)}</b><small>${esc(tp.nome)} · ${esc(v.nome)}${s.data?" · "+fmtData(s.data):""}${s.lat!=null?" · "+esc(distLabel(s.lat,s.lon)):""}</small>${s.obs?`<small style="color:var(--fg)">${esc(s.obs)}</small>`:""}
    <div class="row"><button class="btn btn-sm" type="button" data-ftrip="${v.id}">Ver na viagem</button>${s.lat!=null?`<a class="btn btn-sm btn-ember" href="${wazeURL(s.lat,s.lon)}" target="_blank" rel="noopener">Ir com Waze</a>`:""}</div></div></div>`}).join("")
    :`<div class="empty"><b>Nenhum favorito ${favTipo==="todos"?"ainda":"desse tipo"}</b>Ao salvar uma parada, marque "Vale voltar".</div>`;
  $("favList").querySelectorAll("[data-ftrip]").forEach(b=>b.onclick=()=>openTrip(b.dataset.ftrip));
}

/* ================= álbum de fotos ================= */
let galTrip="",galTipo="todos";
function albumItens(){
  const out=[];
  reais().forEach(v=>{(v.paradas||[]).forEach(s=>(s.fotos||[]).forEach(f=>out.push({f,data:s.data||v.inicio||"",hora:s.hora||"",cidade:s.cidade||"",uf:s.uf||"",nome:s.nome||tipo(s.tipo).nome,tipo:s.tipo,v,ref:s})));
    DB.checkins.filter(c=>c.viagemId===v.id&&c.foto).forEach(c=>out.push({f:c.foto,data:c.data,hora:c.hora||"",cidade:c.cidade,uf:c.uf,nome:c.nome||"Check-in",tipo:"checkin",v,ref:c}))});
  DB.checkins.filter(c=>c.foto&&!(c.viagemId&&DB.viagens.some(v=>v.id===c.viagemId))).forEach(c=>out.push({f:c.foto,data:c.data,hora:c.hora||"",cidade:c.cidade,uf:c.uf,nome:c.nome||"Check-in",tipo:"checkin",v:null,ref:c}));
  return out;
}
async function renderGaleria(){
  const vs=reais().sort(sortTrips);
  $("galTrip").innerHTML=`<option value="">Todas as viagens</option>`+vs.map(v=>`<option value="${v.id}"${v.id===galTrip?" selected":""}>${esc(v.nome)}</option>`).join("");
  $("galTipo").innerHTML=[["todos","Todas"],["checkin","Check-ins"],...TIPOS.map(t=>[t.id,t.nome])].map(([id,n])=>`<button type="button" class="chip" aria-pressed="${galTipo===id}" data-gt="${id}">${n}</button>`).join("");
  $("galTipo").querySelectorAll("[data-gt]").forEach(b=>b.onclick=()=>{galTipo=b.dataset.gt;renderGaleria()});
  const items=albumItens().filter(x=>(!galTrip||(x.v&&x.v.id===galTrip))&&(galTipo==="todos"||x.tipo===galTipo))
    .sort((a,b)=>((b.data||"")+(b.hora||"")).localeCompare((a.data||"")+(a.hora||"")));
  $("galCount").textContent=plural(items.length,"foto","fotos");
  if(!items.length){$("album").innerHTML=`<div class="empty"><b>Nenhuma foto</b>As fotos das paradas e dos check-ins aparecem aqui, com o dia e a cidade.</div>`;return}
  /* agrupa por viagem, na ordem das datas */
  const grupos=[];items.forEach(x=>{const k=x.v?x.v.id:"sem";let g=grupos.find(g=>g.k===k);if(!g){g={k,v:x.v,its:[]};grupos.push(g)}g.its.push(x)});
  const urls=await Promise.all(items.map(x=>fotoURL(x.f)));const uMap=new Map(items.map((x,i)=>[x,urls[i]]));
  const lista=[];
  $("album").innerHTML=grupos.map(g=>`<div class="albhead"><b>${esc(g.v?g.v.nome:"Fora de viagem")}</b><span>${g.v?esc(fmtPeriodo(g.v.inicio,g.v.fim))+" · ":""}${plural(g.its.length,"foto","fotos")}</span></div>
    <div class="album">${g.its.map(x=>{const u=uMap.get(x);if(!u)return"";const i=lista.push({u,cap:legenda(x),x})-1;
      return`<button type="button" class="foto" data-fi="${i}"><span class="im"><img src="${u}" alt="" loading="lazy"></span><span class="cap2"><b>${esc(fmtData(x.data))}</b><span data-cid="${i}">${esc(cidadeTxt(x)||"…")}</span><small>${esc(x.nome)}</small></span></button>`}).join("")}</div>`).join("");
  $("album").querySelectorAll("[data-fi]").forEach(b=>b.onclick=()=>openViewerList(lista,+b.dataset.fi));
  resolverCidades(lista);
}
function cidadeTxt(x){return[x.cidade,x.uf&&x.uf!=="EX"?x.uf:""].filter(Boolean).join(" - ")}
function legenda(x){return[fmtData(x.data),cidadeTxt(x),x.nome].filter(Boolean).join(" · ")}
/* paradas antigas não têm cidade: descobre pela posição (precisa de internet), uma por segundo, e guarda */
let resolvendo=false;
async function resolverCidades(lista){
  if(resolvendo)return;resolvendo=true;
  try{for(const it of lista){const x=it.x,r=x.ref;if(x.cidade||!r||r.lat==null){if(!cidadeTxt(x)){const el=document.querySelector(`[data-cid="${lista.indexOf(it)}"]`);if(el)el.textContent=r&&r.lat!=null?ufNome(ufDe(r.lat,r.lon)):"Sem local"}continue}
      const g=await nomeDoLugar(r.lat,r.lon);
      if(g.cidade){r.cidade=g.cidade;r.uf=g.uf||ufDe(r.lat,r.lon);x.cidade=r.cidade;x.uf=r.uf;save()}else{x.uf=x.uf||ufDe(r.lat,r.lon)}
      it.cap=legenda(x);const el=document.querySelector(`[data-cid="${lista.indexOf(it)}"]`);if(el)el.textContent=cidadeTxt(x)||"Sem internet";
      if(screen!=="galeria")break;await new Promise(z=>setTimeout(z,1100))}}
  finally{resolvendo=false}
}
$("galTrip").addEventListener("change",()=>{galTrip=$("galTrip").value;renderGaleria()});

/* ================= postagens ================= */
const REDES=[{id:"instagram",nome:"Instagram",sig:"IG",cor:"#C13584"},{id:"estradax",nome:"Estrada X",sig:"EX",cor:"#0E5C46"},{id:"outro",nome:"Outra",sig:"•",cor:"#6B7470"}];
const STATUS=[{id:"ideia",nome:"Ideia",cls:"none"},{id:"produzindo",nome:"Produzindo",cls:"warn"},{id:"postado",nome:"Postado",cls:"ok"}];
const rede=id=>REDES.find(r=>r.id===id)||REDES[2];const stt=id=>STATUS.find(x=>x.id===id)||STATUS[0];
function postSort(a,b){const o={produzindo:0,ideia:1,postado:2};return((o[a.status]??1)-(o[b.status]??1))||(b.data||"").localeCompare(a.data||"")}
function postRow(p){const r=rede(p.rede),st=stt(p.status),v=p.viagemId?DB.viagens.find(x=>x.id===p.viagemId):null;
  const det=[p.formato,p.serie,v?v.nome:"",p.data?fmtData(p.data):"",p.views?fmtKm(p.views)+" views":""].filter(Boolean).join(" · ");
  return`<button type="button" class="post" data-post="${p.id}"><span class="rd" style="background:${r.cor}">${r.sig}</span><span class="t"><b>${esc(p.titulo)}</b><small>${esc(det)}</small></span><span class="badge ${st.cls}">${st.nome}</span></button>`}
function bindPostRows(el){el.querySelectorAll("[data-post]").forEach(b=>b.onclick=()=>openPostSheet({id:b.dataset.post}))}
let pStatus="todos",pRede="todas";
function renderPosts(){
  const all=DB.posts;const viewsEX=all.filter(p=>p.rede==="estradax").reduce((a,p)=>a+(+p.views||0),0);
  $("postStats").innerHTML=statBox(all.filter(p=>p.status==="postado").length,"postadas")+statBox(all.filter(p=>p.status==="produzindo").length,"produzindo")+statBox(all.filter(p=>p.status==="ideia").length,"ideias")+statBox(fmtKm(viewsEX),"views Estrada X");
  $("postStatus").innerHTML=[["todos","Todas"],...STATUS.map(x=>[x.id,x.nome])].map(([id,n])=>`<button type="button" class="chip" aria-pressed="${pStatus===id}" data-ps="${id}">${n}</button>`).join("");
  $("postStatus").querySelectorAll("[data-ps]").forEach(b=>b.onclick=()=>{pStatus=b.dataset.ps;renderPosts()});
  $("postRede").innerHTML=[["todas","Todas as redes"],...REDES.map(x=>[x.id,x.nome])].map(([id,n])=>`<button type="button" class="chip" aria-pressed="${pRede===id}" data-pr="${id}">${n}</button>`).join("");
  $("postRede").querySelectorAll("[data-pr]").forEach(b=>b.onclick=()=>{pRede=b.dataset.pr;renderPosts()});
  const list=all.filter(p=>(pStatus==="todos"||p.status===pStatus)&&(pRede==="todas"||p.rede===pRede)).sort(postSort);
  $("postList").innerHTML=list.length?list.map(postRow).join(""):`<div class="empty"><b>Nenhuma postagem ${all.length?"nesse filtro":"ainda"}</b>Toque em "+ Postagem" pra registrar uma ideia ou um post feito.</div>`;
  bindPostRows($("postList"));
  const used=new Set(DB.posts.map(p=>p.paradaId).filter(Boolean));const ideas=[];
  reais().forEach(v=>(v.paradas||[]).forEach(s=>{if((s.fav||s.tipo==="monumento")&&!used.has(s.id))ideas.push({v,s,t:s.nome||tipo(s.tipo).nome,d:`${tipo(s.tipo).nome} · ${v.nome}`,cor:tipo(s.tipo).cor,serie:s.tipo==="monumento"?"Rota Biker":"Viagem"})}));
  DB.checkins.forEach(c=>{if(!used.has(c.id)&&c.foto)ideas.push({c,t:c.nome||c.cidade||"Check-in",d:`Check-in · ${[c.cidade,c.uf].filter(Boolean).join("/")}`,cor:"#FF6A3D",serie:"Check-in"})});
  $("postIdeasBox").hidden=!ideas.length;
  $("postIdeas").innerHTML=ideas.slice(0,10).map((x,i)=>`<div class="vid"><span class="ic" style="background:${x.cor};color:#fff">${x.c?"✓":x.s.tipo==="monumento"?"★":"♥"}</span><span class="t"><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span><button class="btn btn-sm" type="button" data-idea="${i}">+ Post</button></div>`).join("");
  $("postIdeas").querySelectorAll("[data-idea]").forEach(b=>b.onclick=()=>{const x=ideas[+b.dataset.idea];
    openPostSheet({viagemId:x.v?x.v.id:x.c.viagemId,paradaId:x.s?x.s.id:x.c.id,titulo:x.t,serie:x.serie})});
}
$("postAdd").onclick=()=>openPostSheet({});
let editPost=null;
function openPostSheet(o){
  const p=o.id?DB.posts.find(x=>x.id===o.id):null;
  editPost=p?{...p}:{id:uid("po"),titulo:o.titulo||"",rede:"instagram",status:"ideia",formato:"Carrossel",data:todayISO(),viagemId:o.viagemId||null,paradaId:o.paradaId||null,link:"",views:null,serie:o.serie||"",obs:"",_novo:true};
  $("shPostT").textContent=p?"Editar postagem":"Nova postagem";
  $("poTit").value=editPost.titulo;$("poFmt").value=editPost.formato;$("poData").value=editPost.data||"";$("poLink").value=editPost.link||"";
  $("poViews").value=editPost.views!=null?String(editPost.views):"";$("poSerie").value=editPost.serie||"";$("poObs").value=editPost.obs||"";
  $("poTrip").innerHTML=`<option value="">Nenhuma</option>`+reais().sort(sortTrips).map(v=>`<option value="${v.id}"${v.id===editPost.viagemId?" selected":""}>${esc(v.nome)}</option>`).join("");
  fillPostStops();renderPostChips();$("poDelRow").hidden=!p;
  armDel($("poDel"),"Apagar postagem",()=>{DB.posts=DB.posts.filter(x=>x.id!==editPost.id);save();closeSheet("shPost");toast("Postagem apagada.");render()});
  openSheet("shPost");
}
function fillPostStops(){const v=DB.viagens.find(x=>x.id===$("poTrip").value);
  $("poStop").innerHTML=`<option value="">Viagem inteira / nenhuma</option>`+(v?sortedStops(v).map((s,i)=>`<option value="${s.id}"${s.id===editPost.paradaId?" selected":""}>${i+1} · ${esc(s.nome||tipo(s.tipo).nome)}</option>`).join(""):"");
  $("poStop").closest("label").hidden=!v}
$("poTrip").addEventListener("change",()=>{editPost.paradaId=null;fillPostStops()});
function renderPostChips(){
  $("poRede").innerHTML=REDES.map(r=>`<button type="button" class="chip" aria-pressed="${editPost.rede===r.id}" data-r="${r.id}">${r.nome}</button>`).join("");
  $("poRede").querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>{editPost.rede=b.dataset.r;renderPostChips()});
  $("poStatus").innerHTML=STATUS.map(x=>`<button type="button" class="chip" aria-pressed="${editPost.status===x.id}" data-st="${x.id}">${x.nome}</button>`).join("");
  $("poStatus").querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{editPost.status=b.dataset.st;renderPostChips()});
}
$("fPost").addEventListener("submit",e=>{
  e.preventDefault();const titulo=$("poTit").value.trim();if(!titulo)return;
  const link=$("poLink").value.trim();const vw=num($("poViews").value);
  const p={id:editPost.id,titulo,rede:editPost.rede,status:editPost.status,formato:$("poFmt").value,data:$("poData").value,viagemId:$("poTrip").value||null,paradaId:$("poStop").value||editPost.paradaId||null,
    link:link?(safeURL(link)||""):"",views:vw!=null?Math.round(vw):null,serie:$("poSerie").value,obs:$("poObs").value.trim()};
  if(link&&!p.link){toast("O link precisa começar com https://");return}
  const i=DB.posts.findIndex(x=>x.id===p.id);if(i>=0)DB.posts[i]=p;else DB.posts.push(p);
  save();closeSheet("shPost");toast(editPost._novo?"Postagem registrada.":"Postagem atualizada.");render();celebrar();
});

/* ================= imagem pra postar ================= */
let artTripId=null,artFoto=null,artFmt="story",artShow={alt:true,gasto:false,paradas:true};
let artModelo=(()=>{try{return localStorage.getItem("fw-art-modelo")||"mapa"}catch(e){return"mapa"}})();
const artSlots={};let artSlotIdx=0,artTok=0;
let logoImg=null;
function loadLogo(){return new Promise(res=>{if(logoImg)return res(logoImg);const i=new Image();i.onload=()=>{logoImg=i;res(i)};i.onerror=()=>res(null);i.src="assets/icon-512.png"})}
function loadImg(u){return new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src=u})}
$("artBack").onclick=()=>{curId=artTripId;go("viagem")};
function slotsDe(id){return artSlots[id]||(artSlots[id]=[null,null,null])}
function renderSlots(){
  const sl=slotsDe(artTripId);const box=$("artSlots");box.innerHTML="";
  sl.forEach((it,i)=>{const d=document.createElement("div");d.className="slot"+(it?" cheio":"");
    const b=document.createElement("button");b.type="button";b.className="pick";
    if(it){b.setAttribute("aria-label",`Trocar a foto ${i+1}`);const im=document.createElement("img");im.src=it.url;im.alt="";b.appendChild(im)}
    else{b.setAttribute("aria-label",`Escolher a foto ${i+1}`);b.innerHTML=`<b>+</b>Foto ${i+1}`}
    b.onclick=()=>{artSlotIdx=i;$("artSlotFile").click()};d.appendChild(b);
    if(it){const x=document.createElement("button");x.type="button";x.className="rm";x.textContent="×";x.setAttribute("aria-label",`Tirar a foto ${i+1}`);
      x.onclick=()=>{URL.revokeObjectURL(it.url);sl[i]=null;renderArte()};d.appendChild(x)}
    box.appendChild(d)});
}
$("artSlotFile").addEventListener("change",async e=>{
  const f=e.target.files&&e.target.files[0];e.target.value="";if(!f||!artTripId)return;
  try{const b=await compress(f,1600);if(!b)throw new Error("foto");const url=URL.createObjectURL(b);const img=await loadImg(url);if(!img)throw new Error("foto");
    const sl=slotsDe(artTripId);if(sl[artSlotIdx])URL.revokeObjectURL(sl[artSlotIdx].url);sl[artSlotIdx]={url,img};renderArte()}
  catch(err){toast("Não consegui abrir essa foto. Tente outra.")}
});
async function renderArte(){
  const t=DB.viagens.find(v=>v.id===artTripId);if(!t){go("viagens");return}
  const mapa=artModelo==="mapa";
  $("artModelo").innerHTML=[["mapa","Mapa e fotos"],["classico","Clássico"]].map(([id,n])=>`<button type="button" class="chip" aria-pressed="${artModelo===id}" data-am="${id}">${n}</button>`).join("");
  $("artModelo").querySelectorAll("[data-am]").forEach(b=>b.onclick=()=>{artModelo=b.dataset.am;try{localStorage.setItem("fw-art-modelo",artModelo)}catch(e){}renderArte()});
  $("artFmt").innerHTML=[["story","Story 9:16"],["feed","Feed 4:5"]].map(([id,n])=>`<button type="button" class="chip" aria-pressed="${artFmt===id}" data-af="${id}">${n}</button>`).join("");
  $("artFmt").querySelectorAll("[data-af]").forEach(b=>b.onclick=()=>{artFmt=b.dataset.af;renderArte()});
  const st=tripStats(t);
  const opts=[["paradas","Paradas no mapa"],["gasto","Mostrar gasto"]];if(st&&st.temE)opts.unshift(["alt","Altitude máx."]);
  $("artOpts").innerHTML=opts.map(([id,n])=>`<button type="button" class="chip" aria-pressed="${!!artShow[id]}" data-ao="${id}">${n}</button>`).join("");
  $("artOpts").querySelectorAll("[data-ao]").forEach(b=>b.onclick=()=>{artShow[b.dataset.ao]=!artShow[b.dataset.ao];renderArte()});
  $("artFundoBox").hidden=mapa;$("artSlotsBox").hidden=!mapa;
  if(mapa)renderSlots();
  else{const fs=fotosDaViagem(t);const box=$("artFotos");box.innerHTML="";
    const none=document.createElement("button");none.type="button";none.textContent="Sem foto";none.setAttribute("aria-pressed",String(!artFoto));none.onclick=()=>{artFoto=null;renderArte()};box.appendChild(none);
    for(const it of fs){const u=await fotoURL(it.f);if(!u)continue;const b=document.createElement("button");b.type="button";b.setAttribute("aria-pressed",String(artFoto===it.f));b.setAttribute("aria-label","Usar foto de fundo");
      const im=document.createElement("img");im.src=u;im.alt="";b.appendChild(im);b.onclick=()=>{artFoto=it.f;renderArte()};box.appendChild(b)}}
  if(document.activeElement!==$("artLeg"))artLegenda();
  await drawArte(t);
}
function rrect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function wrap(c,txt,max){const ws=String(txt).split(/\s+/);const lines=[];let l="";for(const w of ws){const tst=l?l+" "+w:w;if(c.measureText(tst).width>max&&l){lines.push(l);l=w}else l=tst}if(l)lines.push(l);return lines}
/* desenha numa tela fora da vista e só troca a prévia no fim (evita mistura quando o usuário toca rápido) */
async function drawArte(t){
  const tok=++artTok;try{await document.fonts.ready}catch(e){}
  const W=1080,H=artFmt==="story"?1920:1350;const cv=document.createElement("canvas");cv.width=W;cv.height=H;
  const mapa=artModelo==="mapa";const btns=[$("artShare"),$("artSave"),$("artIG"),$("artEX")];
  let espera=null;if(mapa)espera=setTimeout(()=>{if(tok===artTok)$("artLoad").hidden=false},250);
  btns.forEach(b=>b.disabled=true);
  try{if(mapa)await drawArteMapa(cv,t,tok);else await drawArteClassico(cv,t)}
  catch(err){console.warn(err)}
  finally{clearTimeout(espera);if(tok===artTok){$("artLoad").hidden=true;btns.forEach(b=>b.disabled=false)}}
  if(tok!==artTok)return;
  const out=$("artCanvas");out.width=W;out.height=H;out.getContext("2d").drawImage(cv,0,0);
}
function artFont(c){return(w,sz,mono,st)=>{if("fontStretch"in c)c.fontStretch=st||"normal";return`${w} ${sz}px ${mono?'"Plex Mono", ui-monospace, monospace':'"Archivo", "Arial Narrow", sans-serif'}`}}
function artPontos(t){const pts=[];(t.segs||[]).forEach(s=>s.forEach(p=>pts.push(p)));(t.paradas||[]).forEach(s=>{if(s.lat!=null)pts.push([s.lat,s.lon])});return pts}
/* cabeçalho: logo, data e título; devolve onde o título terminou */
async function artCabecalho(c,t,W,story,ts,maxL,F){
  const M=72;
  const lg=await loadLogo();if(lg){c.save();c.beginPath();c.arc(M+44,M+44,44,0,Math.PI*2);c.clip();c.drawImage(lg,M,M,88,88);c.restore();c.strokeStyle="#FF6A3D";c.lineWidth=4;c.beginPath();c.arc(M+44,M+44,46,0,7);c.stroke()}
  c.fillStyle="#fff";c.font=F(900,40,false,"expanded");c.textBaseline="alphabetic";c.fillText("FERNWEH",M+112,M+42);
  c.fillStyle="#FF8A62";c.font=F(700,24,false,"expanded");c.fillText("V I A G E N S",M+114,M+78);
  let y=M+88+(story?140:100);
  c.fillStyle="#FF8A62";c.font=F(700,34,true);c.fillText(fmtPeriodo(t.inicio,t.fim).toUpperCase(),M,y);y+=story?96:84;
  c.fillStyle="#FFFFFF";c.font=F(900,ts,false,"expanded");
  let tl=wrap(c,t.nome.toUpperCase(),W-2*M);if(tl.length>maxL){c.font=F(900,ts*0.8,false,"expanded");tl=wrap(c,t.nome.toUpperCase(),W-2*M)}
  tl.slice(0,maxL).forEach(l=>{c.fillText(l,M,y);y+=ts*1.02});
  return y;
}
/* rota com brilho, início e fim, paradas numeradas; X/Y convertem lat/lon em pontos da imagem */
function artRota(c,t,X,Y,F,gross){
  const k=gross||1;
  const seg=(s,col,w)=>{c.beginPath();s.forEach((p,i)=>i?c.lineTo(X(p[1]),Y(p[0])):c.moveTo(X(p[1]),Y(p[0])));c.strokeStyle=col;c.lineWidth=w;c.lineCap="round";c.lineJoin="round";c.stroke()};
  c.save();c.shadowColor="rgba(255,106,61,.6)";c.shadowBlur=30;(t.segs||[]).forEach(s=>seg(s,"#FF6A3D",12*k));c.restore();
  (t.segs||[]).forEach(s=>seg(s,"#06090A",20*k));(t.segs||[]).forEach(s=>seg(s,"#FF6A3D",11*k));
  if(t.segs&&t.segs.length&&t.segs[0].length){const f=t.segs[0][0],l=t.segs[t.segs.length-1];const L2=l[l.length-1];
    c.fillStyle="#5CC493";c.strokeStyle="#fff";c.lineWidth=6;c.beginPath();c.arc(X(f[1]),Y(f[0]),16,0,7);c.fill();c.stroke();
    if(L2){c.fillStyle="#fff";c.strokeStyle="#0D1416";c.beginPath();c.arc(X(L2[1]),Y(L2[0]),16,0,7);c.fill();c.stroke()}}
  if(artShow.paradas)sortedStops(t).forEach((s,i)=>{if(s.lat==null)return;const px=X(s.lon),py=Y(s.lat);
    c.fillStyle=tipo(s.tipo).cor;c.strokeStyle="#fff";c.lineWidth=5;c.beginPath();c.arc(px,py-34,26,0,7);c.fill();c.stroke();
    c.beginPath();c.moveTo(px-12,py-14);c.lineTo(px,py);c.lineTo(px+12,py-14);c.fill();
    c.fillStyle="#fff";c.font=F(700,28,true);c.textAlign="center";c.fillText(String(i+1),px,py-24);c.textAlign="left"});
}
/* números da viagem em colunas (km, dias, paradas, altitude, gasto) */
function artNumeros(c,t,W,by,F,maxFs){
  const M=72;const st=tripStats(t);const km=tripKm(t);const boxes=[[fmtKm(km),"KM"],[String(dias(t)||"–"),dias(t)===1?"DIA":"DIAS"],[String((t.paradas||[]).length),"PARADAS"]];
  if(artShow.alt&&st&&st.temE)boxes.push([fmtKm(st.eMax)+" m","ALT. MÁX."]);
  if(artShow.gasto){const gt=totalGastos(gastosDaViagem(t));if(gt)boxes.push([fmtR0(gt),"GASTO"])}
  const n=boxes.length;
  c.fillStyle="rgba(255,255,255,.16)";c.fillRect(M,by-26,W-2*M,2);
  const cw=(W-2*M)/n;boxes.forEach(([v,l],i)=>{const bx=M+i*cw;
    const base=n>4?Math.min(62,maxFs):maxFs;let fs=base;c.fillStyle="#fff";c.font=F(800,fs,false,"expanded");while(c.measureText(v).width>cw-16&&fs>30){fs-=4;c.font=F(800,fs,false,"expanded")}
    c.fillText(v,bx,by+base);c.fillStyle="#FF8A62";c.font=F(700,24,true);c.fillText(l,bx,by+base+44)});
}
function artRodape(c,W,H,F){c.fillStyle="rgba(238,240,234,.85)";c.font=F(700,28);c.textAlign="center";c.fillText([DB.perfil.insta,DB.perfil.ex?"Estrada X "+DB.perfil.ex:""].filter(Boolean).join("  ·  "),W/2,H-52);c.textAlign="left"}

async function drawArteClassico(cv,t){
  const story=artFmt==="story";const W=cv.width,H=cv.height;const c=cv.getContext("2d");const F=artFont(c);
  const g=c.createRadialGradient(W*.85,H*.12,40,W*.5,H*.5,H);g.addColorStop(0,"#3A1E15");g.addColorStop(.6,"#0D1416");c.fillStyle=g;c.fillRect(0,0,W,H);
  let temFoto=false;
  if(artFoto){const u=await fotoURL(artFoto);const im=u?await loadImg(u):null;
    if(im){temFoto=true;const sc=Math.max(W/im.naturalWidth,H/im.naturalHeight);const iw=im.naturalWidth*sc,ih=im.naturalHeight*sc;c.drawImage(im,(W-iw)/2,(H-ih)/2,iw,ih);
      const ov=c.createLinearGradient(0,0,0,H);ov.addColorStop(0,"rgba(13,20,22,.86)");ov.addColorStop(.45,"rgba(13,20,22,.35)");ov.addColorStop(1,"rgba(13,20,22,.94)");c.fillStyle=ov;c.fillRect(0,0,W,H)}}
  if(!temFoto){c.save();c.globalAlpha=.16;c.strokeStyle="#FF8A62";topoPaths(W,H,hashStr(t.id),12).forEach((d,i)=>{c.lineWidth=i%4===3?2.6:1.3;c.stroke(new Path2D(d))});c.restore()}
  const M=72;
  const y=await artCabecalho(c,t,W,story,story?92:78,3,F);
  const statsH=story?320:250,footH=110;const top=y+10,bottom=H-statsH-footH;const pts=artPontos(t);
  if(pts.length>1&&bottom-top>200){
    let la0=90,la1=-90,lo0=180,lo1=-180;pts.forEach(([a,o])=>{la0=Math.min(la0,a);la1=Math.max(la1,a);lo0=Math.min(lo0,o);lo1=Math.max(lo1,o)});
    const kx=Math.cos((la0+la1)/2*Math.PI/180);const bw=W-2*M-80,bh=bottom-top-100;const sx=Math.max((lo1-lo0)*kx,1e-4),sy=Math.max(la1-la0,1e-4);
    const sc=Math.min(bw/sx,bh/sy);const cx=W/2,cy=(top+bottom)/2,mx=(lo0+lo1)/2,my=(la0+la1)/2;
    artRota(c,t,o=>cx+(o-mx)*kx*sc,a=>cy-(a-my)*sc,F);
  }
  artNumeros(c,t,W,H-footH-statsH+30,F,78);
  artRodape(c,W,H,F);
}

/* ---------- modelo "Mapa e fotos": mapa de verdade no fundo + até 3 fotos ---------- */
/* mapa de fundo: OpenStreetMap (o mesmo do app, grátis, sem chave), escurecido para combinar com o visual */
const ART_TILES=[
  {url:(z,x,y)=>`https://tile.openstreetmap.org/${z}/${x}/${y}.png`,filtro:"grayscale(1) invert(1) brightness(.7) contrast(1.2)",attr:"© OpenStreetMap"}];
const tileCache=new Map();
function loadTile(u){if(tileCache.has(u))return tileCache.get(u);
  const p=new Promise(res=>{const i=new Image();i.crossOrigin="anonymous";let ok=false;
    const tm=setTimeout(()=>{if(!ok){i.src="";res(null)}},9000);
    i.onload=()=>{ok=true;clearTimeout(tm);res(i)};i.onerror=()=>{clearTimeout(tm);res(null)};i.src=u});
  p.then(im=>{if(!im)tileCache.delete(u)});if(tileCache.size>400)tileCache.delete(tileCache.keys().next().value);
  tileCache.set(u,p);return p}
const mercX=(lon,z)=>(lon+180)/360*256*Math.pow(2,z);
const mercY=(lat,z)=>{const s=Math.sin(Math.max(-85,Math.min(85,lat))*Math.PI/180);return(0.5-Math.log((1+s)/(1-s))/(4*Math.PI))*256*Math.pow(2,z)};
/* desenha os pedaços do mapa que cobrem a imagem inteira; devolve o crédito do mapa usado ou null */
async function artMapaFundo(c,W,H,Zf,wcx,wcy,cx,cy,tok){
  const zt=Math.max(1,Math.min(18,Math.floor(Zf-0.3)));const k=Math.pow(2,Zf-zt);const s=256*k;
  const ox=wcx/k-cx/k,oy=wcy/k-cy/k;/* canto superior esquerdo, em pixels do mundo no zoom zt */
  const n=Math.pow(2,zt);const x0=Math.floor(ox/256),x1=Math.floor((ox+W/k)/256),y0=Math.max(0,Math.floor(oy/256)),y1=Math.min(n-1,Math.floor((oy+H/k)/256));
  const lista=[];for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)lista.push([tx,ty]);
  for(const fonte of ART_TILES){
    const ims=await Promise.all(lista.map(([tx,ty])=>loadTile(fonte.url(zt,((tx%n)+n)%n,ty))));
    if(tok!==artTok)return null;
    const ok=ims.filter(Boolean).length;if(ok<lista.length*0.6)continue;
    c.save();c.filter=fonte.filtro;
    lista.forEach(([tx,ty],i)=>{const im=ims[i];if(!im)return;const px=Math.floor(tx*s-ox*k),py=Math.floor(ty*s-oy*k);c.drawImage(im,px,py,Math.ceil(s)+1,Math.ceil(s)+1)});
    c.restore();return fonte.attr}
  return null;
}
function artFoto3(c,img,x,y,w,h){
  c.save();c.shadowColor="rgba(0,0,0,.55)";c.shadowBlur=34;c.shadowOffsetY=12;c.fillStyle="#F4F1EA";rrect(c,x,y,w,h,22);c.fill();c.restore();
  const b=7;c.save();rrect(c,x+b,y+b,w-2*b,h-2*b,16);c.clip();
  const sc=Math.max((w-2*b)/img.naturalWidth,(h-2*b)/img.naturalHeight);const iw=img.naturalWidth*sc,ih=img.naturalHeight*sc;
  c.drawImage(img,x+b+(w-2*b-iw)/2,y+b+(h-2*b-ih)/2,iw,ih);c.restore();
}
async function drawArteMapa(cv,t,tok){
  const story=artFmt==="story";const W=cv.width,H=cv.height;const c=cv.getContext("2d");const F=artFont(c);const M=72;
  c.fillStyle="#0D1416";c.fillRect(0,0,W,H);
  const fotos=slotsDe(t.id).filter(Boolean);
  const footH=story?100:90,statsTop=H-footH-(story?190:170);/* by dos números */
  const ph=story?296:224;const photoTop=statsTop-26-40-ph;
  /* mede o título sem desenhar, pra saber onde começa a janela da rota */
  const ts=story?84:66,maxL=story?3:2;
  c.save();c.font=F(900,ts,false,"expanded");let nl=wrap(c,t.nome.toUpperCase(),W-2*M).length;if(nl>maxL){c.font=F(900,ts*.8,false,"expanded");nl=wrap(c,t.nome.toUpperCase(),W-2*M).length}c.restore();
  const tituloFim=M+88+(story?140:100)+(story?96:84)+Math.min(nl,maxL)*ts*1.02-ts*0.3;
  const winTop=tituloFim+(story?60:40),winBot=(fotos.length?photoTop:statsTop-26)-(story?60:40);
  const pts=artPontos(t);let attr=null,X=null,Y=null;
  if(pts.length>1&&winBot-winTop>120){
    let la0=90,la1=-90,lo0=180,lo1=-180;pts.forEach(([a,o])=>{la0=Math.min(la0,a);la1=Math.max(la1,a);lo0=Math.min(lo0,o);lo1=Math.max(lo1,o)});
    const bw=W-2*M-60,bh=winBot-winTop;const dx=Math.max(mercX(lo1,0)-mercX(lo0,0),1e-9),dy=Math.max(mercY(la0,0)-mercY(la1,0),1e-9);
    const Zf=Math.max(3,Math.min(15.5,Math.log2(Math.min(bw/dx,bh/dy))));
    const cx=W/2,cy=(winTop+winBot)/2;const wcx=(mercX(lo0,Zf)+mercX(lo1,Zf))/2,wcy=(mercY(la0,Zf)+mercY(la1,Zf))/2;
    X=lon=>cx+mercX(lon,Zf)-wcx;Y=lat=>cy+mercY(lat,Zf)-wcy;
    attr=await artMapaFundo(c,W,H,Zf,wcx,wcy,cx,cy,tok);if(tok!==artTok)return;
  }
  if(attr){/* puxa o mapa pras cores do app: escurece e esquenta */
    c.save();c.globalCompositeOperation="multiply";c.fillStyle="#E9B49A";c.fillRect(0,0,W,H);c.restore();
    c.save();c.globalCompositeOperation="screen";const gl=c.createRadialGradient(W*.85,H*.1,30,W*.85,H*.1,H*.75);gl.addColorStop(0,"rgba(255,106,61,.30)");gl.addColorStop(1,"rgba(255,106,61,0)");c.fillStyle=gl;c.fillRect(0,0,W,H);c.restore();
  }else{
    const g=c.createRadialGradient(W*.85,H*.12,40,W*.5,H*.5,H);g.addColorStop(0,"#3A1E15");g.addColorStop(.6,"#0D1416");c.fillStyle=g;c.fillRect(0,0,W,H);
    c.save();c.globalAlpha=.16;c.strokeStyle="#FF8A62";topoPaths(W,H,hashStr(t.id),12).forEach((d,i)=>{c.lineWidth=i%4===3?2.6:1.3;c.stroke(new Path2D(d))});c.restore()}
  /* sombra em cima (título) e embaixo (fotos e números) para o texto ler bem */
  const gt=c.createLinearGradient(0,0,0,winTop+40);gt.addColorStop(0,"rgba(13,20,22,.92)");gt.addColorStop(.62,"rgba(13,20,22,.62)");gt.addColorStop(1,"rgba(13,20,22,0)");c.fillStyle=gt;c.fillRect(0,0,W,winTop+40);
  const bTop=(fotos.length?photoTop:statsTop-26)-(story?160:120);
  const gb=c.createLinearGradient(0,bTop,0,H);gb.addColorStop(0,"rgba(13,20,22,0)");gb.addColorStop(.38,"rgba(13,20,22,.78)");gb.addColorStop(1,"rgba(13,20,22,.97)");c.fillStyle=gb;c.fillRect(0,bTop,W,H-bTop);
  const vg=c.createRadialGradient(W/2,H*.5,H*.35,W/2,H*.5,H*.78);vg.addColorStop(0,"rgba(6,9,10,0)");vg.addColorStop(1,"rgba(6,9,10,.55)");c.fillStyle=vg;c.fillRect(0,0,W,H);
  if(X)artRota(c,t,X,Y,F);
  await artCabecalho(c,t,W,story,ts,maxL,F);
  if(fotos.length){const g=24,n=fotos.length,w=(W-2*M-(n-1)*g)/n;fotos.forEach((it,i)=>artFoto3(c,it.img,M+i*(w+g),photoTop,w,ph))}
  artNumeros(c,t,W,statsTop,F,story?78:70);
  artRodape(c,W,H,F);
  if(attr){c.fillStyle="rgba(238,240,234,.42)";c.font=F(500,17,true);c.textAlign="right";c.fillText(attr,W-24,H-16);c.textAlign="left"}
}
function artBlob(){return new Promise(res=>$("artCanvas").toBlob(b=>res(b),"image/png"))}
function artName(){const t=DB.viagens.find(v=>v.id===artTripId);return`fernweh-${slug(t?t.nome:"viagem")}-${artFmt}.png`}
$("artSave").onclick=async()=>{const b=await artBlob();if(!b){toast("Não consegui gerar a imagem.");return}
  if(NATIVE){await shareFile(b,artName(),"Imagem da viagem");return}
  downloadBlob(b,artName());toast("Imagem salva em Downloads.")};
/* ---------- postar: legenda pronta + abre o Instagram ou o Estrada X com a imagem ---------- */
function legendaPadrao(t){
  const nomes=(t.paradas||[]).map(p=>p.nome).filter(Boolean);const vistos=[];for(const n of nomes)if(!vistos.includes(n))vistos.push(n);
  const km=tripKm(t);
  return[`${t.nome} 🏍️`,
    [t.inicio?fmtPeriodo(t.inicio,t.fim):"",km?`${fmtKm(km)} km de estrada`:""].filter(Boolean).join(" · "),
    vistos.length?`Paradas: ${vistos.slice(0,6).join(" → ")}`:"",
    "",(DB.perfil&&DB.perfil.nomes)||"Fernweh Riders",
    "#fernwehriders #viagemdemoto #mototurismo #motoviagem #estradaafora #partiumoto"].filter((x,i)=>x||i===3).join("\n");
}
function artLegenda(){const t=DB.viagens.find(v=>v.id===artTripId);if(!t)return;const el=$("artLeg");el.value=t.legenda||legendaPadrao(t)}
$("artLeg").addEventListener("input",()=>{const t=DB.viagens.find(v=>v.id===artTripId);if(!t)return;t.legenda=$("artLeg").value;save()});
$("artLegRefazer").onclick=()=>{const t=DB.viagens.find(v=>v.id===artTripId);if(!t)return;delete t.legenda;save();artLegenda();toast("Legenda refeita.")};
async function copiarTexto(s){
  try{await navigator.clipboard.writeText(s);return true}catch(e){}
  const ta=document.createElement("textarea");ta.value=s;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();
  let ok=false;try{ok=document.execCommand("copy")}catch(e){}ta.remove();return ok;
}
$("artLegCopiar").onclick=async()=>{toast(await copiarTexto($("artLeg").value)?"Legenda copiada. É só colar no app.":"Não consegui copiar. Segure no texto e copie.")};
const REDE_APP={instagram:{nome:"Instagram",pacote:"com.instagram.android"},estradax:{nome:"Estrada X",pacote:"com.cbc.estradax"}};
async function postarEm(rede){
  const r=REDE_APP[rede];const b=await artBlob();if(!b){toast("Não consegui gerar a imagem.");return}
  const leg=$("artLeg").value;const copiou=await copiarTexto(leg);
  if(NATIVE&&FSYS&&BG){
    try{const b64=(await blobToDataURL(b)).split(",")[1];const f=await FSYS.writeFile({path:artName(),data:b64,directory:"CACHE"});
      await BG.fernwehPostar({uri:f.uri,pacote:r.pacote,texto:leg});
      toast(copiou?`Abrindo o ${r.nome}. A legenda já está copiada: segure no campo do texto e toque em Colar.`:`Abrindo o ${r.nome}.`,7000);return}
    catch(e){const m=String(e&&(e.message||e)||"");
      if(/nao_instalado/.test(m))toast(`Não achei o ${r.nome} neste celular. Escolha o app na lista.`,5000);
      await shareFile(b,artName(),`Postar no ${r.nome}`);return}}
  const f=new File([b],artName(),{type:"image/png"});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:"Fernweh Viagens"});if(copiou)toast("A legenda já está copiada. É só colar.")}catch(e){}}
  else{$("artSave").click();toast(copiou?"Imagem baixada e legenda copiada.":"Imagem baixada.")}
}
$("artIG").onclick=()=>postarEm("instagram");$("artEX").onclick=()=>postarEm("estradax");
$("artShare").onclick=async()=>{const b=await artBlob();if(!b){toast("Não consegui gerar a imagem.");return}
  if(NATIVE){await shareFile(b,artName(),"Fernweh Viagens");return}
  const f=new File([b],artName(),{type:"image/png"});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:"Fernweh Viagens"})}catch(e){if(e&&e.name!=="AbortError")toast("Não deu pra compartilhar. Use Salvar imagem.")}}
  else{toast("Este navegador não compartilha arquivos. Baixando a imagem…");$("artSave").click()}};

/* ================= documentos ================= */
function renderDocs(){
  const ds=[...DB.docs].sort((a,b)=>(a.vence||"9").localeCompare(b.vence||"9"));
  $("docList").innerHTML=ds.length?ds.map(d=>{const s=docStatus(d);return`<button type="button" class="item" data-doc="${d.id}"><span style="color:var(--ember)">${ic("doc",24)}</span><span class="t"><b>${esc(d.titulo)}</b><small>${esc(s.det||"")}${d.num?" · "+esc(d.num):""}</small></span><span class="badge ${s.cls}">${s.txt}</span></button>`}).join("")
    :`<div class="empty"><b>Nenhum documento</b>Cadastre a CNH dos dois, o licenciamento e o seguro: o app avisa antes de vencer.</div>`;
  $("docList").querySelectorAll("[data-doc]").forEach(b=>b.onclick=()=>openDocSheet(b.dataset.doc));
}
$("docAdd").onclick=()=>openDocSheet(null);
let editDocId=null;
function openDocSheet(id){editDocId=id;const d=id?DB.docs.find(x=>x.id===id):null;
  $("shDocT").textContent=d?"Documento":"Novo documento";$("dcTipo").value=d?d.tipo:"cnh";$("dcTit").value=d?d.titulo:"";$("dcVence").value=d?d.vence:"";$("dcNum").value=d?d.num||"":"";$("dcObs").value=d?d.obs||"":"";
  $("dcDelRow").hidden=!d;armDel($("dcDel"),"Apagar documento",()=>{DB.docs=DB.docs.filter(x=>x.id!==editDocId);save();closeSheet("shDoc");toast("Documento apagado.");render()});
  openSheet("shDoc")}
$("dcTipo").addEventListener("change",()=>{if(!$("dcTit").value)$("dcTit").value=$("dcTipo").selectedOptions[0].textContent});
$("fDoc").addEventListener("submit",e=>{e.preventDefault();const titulo=$("dcTit").value.trim()||$("dcTipo").selectedOptions[0].textContent;const vence=$("dcVence").value;if(!vence)return;
  let d=editDocId?DB.docs.find(x=>x.id===editDocId):null;if(!d){d={id:uid("dc")};DB.docs.push(d)}
  Object.assign(d,{tipo:$("dcTipo").value,titulo,vence,num:$("dcNum").value.trim(),obs:$("dcObs").value.trim()});save();closeSheet("shDoc");toast("Documento salvo.");render()});

/* ================= emergência ================= */
function idade(n){if(!n)return"";const d=new Date(n+"T12:00"),h=new Date();let a=h.getFullYear()-d.getFullYear();if(h<new Date(h.getFullYear(),d.getMonth(),d.getDate()))a--;return a>0&&a<120?a+" anos":""}
function renderSos(){
  $("sosList").innerHTML=DB.pessoas.length?DB.pessoas.map(p=>`<div class="sos"><div class="between"><h3>${esc(p.nome)}</h3><button class="btn btn-sm" type="button" data-pes="${p.id}">Editar</button></div>
    ${p.sangue?`<div class="big">${esc(p.sangue)}</div>`:""}
    <div class="kv">${idade(p.nasc)?`<span>Idade</span><b>${idade(p.nasc)}</b>`:""}${p.alerg?`<span>Alergias</span><b>${esc(p.alerg)}</b>`:""}${p.plano?`<span>Plano</span><b>${esc(p.plano)}</b>`:""}${p.cont?`<span>Avisar</span><b>${esc(p.cont)}</b>`:""}</div>
    ${p.fone?`<a class="btn btn-ember" href="tel:${esc(p.fone.replace(/[^\d+]/g,""))}">Ligar pra ${esc(p.cont||"contato")}: ${esc(p.fone)}</a>`:""}</div>`).join("")
    :`<div class="empty"><b>Nenhuma ficha</b>Cadastre você e a garupa: tipo sanguíneo, alergias e quem avisar.</div>`;
  $("sosList").querySelectorAll("[data-pes]").forEach(b=>b.onclick=()=>openPesSheet(b.dataset.pes));
}
$("pesAdd").onclick=()=>openPesSheet(null);
let editPesId=null;
function openPesSheet(id){editPesId=id;const p=id?DB.pessoas.find(x=>x.id===id):{};
  [["peNome","nome"],["peSangue","sangue"],["peNasc","nasc"],["peAlerg","alerg"],["pePlano","plano"],["peCont","cont"],["peFone","fone"]].forEach(([el,k])=>$(el).value=p[k]||"");
  $("peDelRow").hidden=!id;armDel($("peDel"),"Apagar ficha",()=>{DB.pessoas=DB.pessoas.filter(x=>x.id!==editPesId);save();closeSheet("shPes");render()});openSheet("shPes")}
$("fPes").addEventListener("submit",e=>{e.preventDefault();const nome=$("peNome").value.trim();if(!nome)return;
  let p=editPesId?DB.pessoas.find(x=>x.id===editPesId):null;if(!p){p={id:uid("pe")};DB.pessoas.push(p)}
  Object.assign(p,{nome,sangue:$("peSangue").value.trim().toUpperCase(),nasc:$("peNasc").value,alerg:$("peAlerg").value.trim(),plano:$("pePlano").value.trim(),cont:$("peCont").value.trim(),fone:$("peFone").value.trim()});
  save();closeSheet("shPes");toast("Ficha salva.");render()});

/* ================= revisar dados ================= */
function renderRevisar(){
  const P=problemas();
  if(!P.length){$("revList").innerHTML=`<div class="empty"><b>Tudo certo ✓</b>Nenhum lançamento estranho. O app confere sozinho a cada novo lançamento.</div>`;return}
  $("revList").innerHTML=P.map((p,i)=>`<div class="alert ${p.nivel}" style="cursor:default;flex-direction:column;align-items:stretch"><span><b>${esc(p.tit)}</b><small style="display:block">${esc(p.det)}</small></span>
    <span class="row">${p.fix?`<button class="btn btn-sm btn-ember" type="button" data-fix="${i}">Corrigir pra ${fmtKm(p.fix.odo)} km</button>`:""}${p.acoes.map((a,j)=>`<button class="btn btn-sm" type="button" data-ac="${i}:${j}">${a.g?"Abrir "+esc(gLabel(a.g)):a.v?"Abrir viagem":a.i?"Abrir item":"Abrir check-in"}</button>`).join("")}</span></div>`).join("");
  $("revList").querySelectorAll("[data-fix]").forEach(b=>b.onclick=()=>{const f=P[+b.dataset.fix].fix;const g=DB.gastos.find(x=>x.id===f.g);if(!g)return;g.odo=f.odo;save();toast(`Odômetro corrigido: ${fmtKm(f.odo)} km.`);render()});
  $("revList").querySelectorAll("[data-ac]").forEach(b=>b.onclick=()=>{const[i,j]=b.dataset.ac.split(":").map(Number);const a=P[i].acoes[j];
    if(a.g)openGastoSheet({id:a.g,onSave:()=>{}});else if(a.v){curId=a.v;openTripSheet(a.v)}else if(a.i)openItemSheet(a.i);else if(a.c)openCkSheet({id:a.c})});
}
function gLabel(id){const g=DB.gastos.find(x=>x.id===id);if(!g)return"lançamento";return`${(g.local||cat(g.cat).nome).slice(0,18)} ${fmtData(g.data).slice(0,5)}`}

/* ================= ajustes ================= */
let ajCasa=null;
function renderAjustes(){
  const p=DB.perfil;$("ajNomes").value=p.nomes||"";$("ajInsta").value=p.insta||"";$("ajEx").value=p.ex||"";$("ajCasaNome").value=p.casaNome||"";$("ajFam").value=p.contatos||"";$("ajTema").value=p.tema||"";
  ajCasa=casa();ajLoc();
}
function ajLoc(){$("ajCasaLoc").textContent=`Posição de casa: ${ajCasa[0].toFixed(4)}, ${ajCasa[1].toFixed(4)}${ufDe(ajCasa[0],ajCasa[1])?" · "+ufNome(ufDe(ajCasa[0],ajCasa[1])):""}`}
$("ajCasaGps").onclick=async()=>{try{const p=await gpsAgora();ajCasa=[+p.lat.toFixed(5),+p.lon.toFixed(5)];ajLoc();const r=await nomeDoLugar(p.lat,p.lon);if(r.cidade)$("ajCasaNome").value=`${r.cidade}${r.uf?" - "+r.uf:""}`}catch(e){toast(e.message)}};
$("ajCasaMapa").onclick=()=>openPick({lat:ajCasa[0],lon:ajCasa[1]},async p=>{ajCasa=[+p.lat.toFixed(5),+p.lon.toFixed(5)];ajLoc();const r=await nomeDoLugar(p.lat,p.lon);if(r.cidade)$("ajCasaNome").value=`${r.cidade}${r.uf?" - "+r.uf:""}`},"Onde fica a casa de vocês?");
$("fAjustes").addEventListener("submit",e=>{e.preventDefault();
  Object.assign(DB.perfil,{nomes:$("ajNomes").value.trim(),insta:$("ajInsta").value.trim(),ex:$("ajEx").value.trim(),casaNome:$("ajCasaNome").value.trim(),casa:ajCasa,contatos:$("ajFam").value.trim(),tema:$("ajTema").value});
  aplicarTema();save();toast("Ajustes salvos.")});
function aplicarTema(){const t=DB.perfil.tema;if(t)document.documentElement.dataset.theme=t;else delete document.documentElement.dataset.theme;
  const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=darkUI()?"#0D1416":"#F1F2EE";retileMaps()}

/* ================= avisar a família (WhatsApp) ================= */
function contatos(){return(DB.perfil.contatos||"").split(/\n+/).map(l=>{const[n,...r]=l.split(",");const f=(r.join(",")||n).replace(/\D/g,"");return{nome:(r.length?n:"Contato").trim(),fone:f}}).filter(c=>c.fone.length>=10)}
let avPos=null;
async function openAvisar(){
  avPos=null;try{avPos=await gpsAgora()}catch(e){}
  const link=avPos?` Estamos aqui: https://maps.google.com/?q=${avPos.lat.toFixed(5)},${avPos.lon.toFixed(5)}`:"";
  const km=REC&&REC.ativo?` Já rodamos ${fmtKm1(REC.km||0)} km.`:"";
  const T=[["sai","Saindo agora",`Saindo agora de moto 🏍️.${km}${link}`],["par","Parada",`Fizemos uma parada, tudo bem por aqui.${km}${link}`],["che","Chegamos",`Chegamos bem! 🙌${km}${link}`],["onde","Onde estamos",`Passando pra avisar onde estamos.${km}${link}`]];
  $("avTpl").innerHTML=T.map(([id,n],i)=>`<button type="button" class="chip" aria-pressed="${i===0}" data-tp="${i}">${n}</button>`).join("");
  $("avTxt").value=T[0][2];
  $("avTpl").querySelectorAll("[data-tp]").forEach(b=>b.onclick=()=>{$("avTxt").value=T[+b.dataset.tp][2];$("avTpl").querySelectorAll("[data-tp]").forEach(x=>x.setAttribute("aria-pressed",x===b))});
  const cs=contatos();
  $("avContatos").innerHTML=(cs.length?cs:[{nome:"Escolher no WhatsApp",fone:""}]).map((c,i)=>`<button type="button" class="btn btn-ember" data-wa="${i}">${ic("msg",20)}${esc(c.fone?"Mandar pra "+c.nome:c.nome)}</button>`).join("");
  $("avContatos").querySelectorAll("[data-wa]").forEach(b=>b.onclick=()=>{const c=(cs.length?cs:[{fone:""}])[+b.dataset.wa];const f=c.fone?(c.fone.length<=11?"55"+c.fone:c.fone):"";
    window.open(`https://wa.me/${f}?text=${encodeURIComponent($("avTxt").value)}`,"_blank","noopener")});
  openSheet("shAvisar");
}
