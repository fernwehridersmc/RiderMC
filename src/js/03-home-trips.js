/* ================= início ================= */
function heroHTML(){
  const y=thisYear();const vs=reais().filter(v=>ano(v)===y);const km=vs.reduce((a,v)=>a+tripKm(v),0);
  const last=reais().sort(sortTrips).find(v=>(v.segs||[]).length);
  const ufs=ufsVisitados().size;const kml=kmlMedio(consumos());
  const nomes=(DB.perfil.nomes||"").trim();
  return`<div class="hero">
    <svg class="topo" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true" width="100%" height="100%">${topoSVG(400,260,7,"#FF8A62",.35)}</svg>
    ${last?`<svg class="route" viewBox="0 0 200 150" aria-hidden="true">${routeSVG(last,200,150,{w:4,pad:18,color:"#FF6A3D"})}</svg>`:""}
    <div class="eyebrow">Sua estrada em ${y}</div>
    <div class="big num">${fmtKm(km)}<small>KM</small></div>
    <div class="sub">${last?`Última: ${esc(last.nome)} · ${fmtKm(tripKm(last))} km`:(nomes?esc(nomes)+" · ":"")+"Bora pra estrada"}</div>
    <div class="strip">
      <div><b>${vs.length}</b><span>${vs.length===1?"viagem":"viagens"}</span></div>
      <div><b>${vs.reduce((a,v)=>a+dias(v),0)}</b><span>dias rodando</span></div>
      <div><b>${ufs}/27</b><span>estados</span></div>
      <div><b>${fmtN(kml)}</b><span>km/l médio</span></div>
    </div></div>`;
}
function alertasGerais(){
  const al=[];
  DB.itens.map(i=>({i,s:itemStatus(i)})).filter(x=>x.s.cls==="bad"||x.s.cls==="warn").sort((a,b)=>a.s.ordem-b.s.ordem).forEach(({i,s})=>
    al.push({cls:s.cls,go:"moto",badge:s.txt,tit:i.nome,det:s.partes.join(" · ")}));
  DB.docs.map(d=>({d,s:docStatus(d)})).filter(x=>x.s.cls==="bad"||x.s.cls==="warn").forEach(({d,s})=>al.push({cls:s.cls,go:"docs",badge:s.txt,tit:d.titulo,det:s.det}));
  const np=problemas().filter(p=>p.nivel==="bad").length;
  if(np)al.push({cls:"bad",go:"revisar",badge:"Conferir",tit:plural(np,"lançamento parece errado","lançamentos parecem errados"),det:"Toque pra ver e corrigir"});
  const temDados=DB.viagens.length||DB.gastos.length||DB.checkins.length;
  const diasBk=DB.ultimoBackup?Math.floor((Date.now()-new Date(DB.ultimoBackup))/864e5):null;
  if(temDados&&(diasBk==null||diasBk>30))al.push({cls:"warn",go:"backup",badge:"Backup",tit:diasBk==null?"Você ainda não fez nenhum backup":"Último backup há "+diasBk+" dias",det:"Toque pra exportar e guardar no Drive"});
  return al;
}
function alertBtn(a){return`<button type="button" class="alert ${a.cls}" data-go="${a.go}"><span class="badge ${a.cls}">${esc(a.badge)}</span><span class="grow"><b>${esc(a.tit)}</b><small>${esc(a.det||"")}</small></span><span class="chev">${ic("chev",18)}</span></button>`}
function renderHome(){
  $("heroBox").innerHTML=heroHTML();
  $("homeAlerts").innerHTML=alertasGerais().map(alertBtn).join("");
  /* próxima viagem planejada */
  const nx=[];
  const prox=planejadas().filter(v=>v.inicio&&v.inicio>=todayISO()).sort((a,b)=>a.inicio.localeCompare(b.inicio))[0]||planejadas()[0];
  if(prox){const dd=prox.inicio?daysUntil(prox.inicio):null;const bag=prox.checklist||[];const ok=bag.filter(b=>b.ok).length;const al=planAlertas(prox);
    nx.push(`<button type="button" class="alert info" data-trip="${prox.id}"><span class="badge ember">Próxima</span><span class="grow"><b>${esc(prox.nome)}</b><small>${dd!=null?(dd>0?`em ${plural(dd,"dia","dias")}`:dd===0?"é hoje!":"a data passou"):"sem data"} · bagagem ${ok}/${bag.length}${al.length?` · ${plural(al.length,"aviso","avisos")}`:""}</small></span><span class="chev">${ic("chev",18)}</span></button>`)}
  if(REC&&REC.ativo)nx.unshift(`<button type="button" class="alert bad" data-go="gravar"><span class="recdot live" style="color:var(--bad)"></span><span class="grow"><b>Gravando: ${fmtKm1(REC.km||0)} km</b><small>Toque pra abrir o painel de bordo</small></span><span class="chev">${ic("chev",18)}</span></button>`);
  $("homeNext").innerHTML=nx.join("");
  $("homeNext").querySelectorAll("[data-trip]").forEach(b=>b.onclick=()=>openTrip(b.dataset.trip));
  const rec=reais().sort(sortTrips).slice(0,3);
  $("recent").innerHTML=rec.length?rec.map(tripRow).join(""):emptyTrips();
  bindRows($("recent"));
  /* cartões: brasil, rota biker, conquistas */
  const ms=DB.monumentos,mv=ms.filter(m=>m.visitado).length,cq=conquistas(),co=cq.filter(c=>c.ok).length,uf=ufsVisitados().size;
  $("homeCards").innerHTML=`<div class="between"><h2>Coleções</h2></div>
    <button type="button" class="alert" data-go="checkins"><span style="color:var(--ember)">${ic("flag",26)}</span><span class="grow"><b>Nosso Brasil · ${uf}/27 estados</b><small>${plural(DB.checkins.length,"check-in","check-ins")} com foto no mapa</small></span><span class="chev">${ic("chev",18)}</span></button>
    ${ms.length?`<button type="button" class="alert" data-go="rota"><span style="color:var(--ember)">${ic("stamp",26)}</span><span class="grow"><b>Passaporte Rota Biker · ${mv}/${ms.length}</b><small>faltam ${ms.length-mv} carimbos</small><span class="prog" style="display:block;margin-top:6px"><i style="width:${(mv/ms.length*100).toFixed(1)}%"></i></span></span></button>`:""}
    <button type="button" class="alert" data-go="conquistas"><span style="color:var(--ember)">${ic("trophy",26)}</span><span class="grow"><b>Conquistas · ${co}/${cq.length}</b><small>${esc((cq.find(c=>!c.ok)||{}).meta||"Todas conquistadas!")}</small></span><span class="chev">${ic("chev",18)}</span></button>`;
}
$("qFuel").onclick=()=>openGastoSheet({cat:"combustivel"});
$("qGasto").onclick=()=>openGastoSheet({cat:"comida"});
$("qCheckin").onclick=()=>openCkSheet({});
function tripRow(v){const n=(v.paradas||[]).length;const g=totalGastos(gastosDaViagem(v));
  const det=v.planejada?[v.inicio?fmtPeriodo(v.inicio,v.fim):"Sem data",plural((v.destinos||[]).length,"destino","destinos")]:[fmtPeriodo(v.inicio,v.fim),plural(n,"parada","paradas"),g?fmtR0(g):""];
  return`<button type="button" class="trip" data-id="${v.id}"><span class="thumb">${thumbSVG(v)}</span><span class="t"><b>${esc(v.nome)}</b><small>${esc(det.filter(Boolean).join(" · "))}</small></span>${v.planejada?`<span class="badge ember">Plano</span>`:`<span class="km">${fmtKm(tripKm(v))}<small>KM</small></span>`}</button>`}
function emptyTrips(){return`<div class="empty"><b>Nenhuma viagem ainda</b>Toque em Gravar quando sair de moto, ou importe um GPX.</div>`}
function bindRows(el){el.querySelectorAll(".trip").forEach(b=>b.onclick=()=>openTrip(b.dataset.id))}

/* ================= viagens: lista e mapa ================= */
let vwMode="lista";
$("vwLista").onclick=()=>{vwMode="lista";renderViagens()};
$("vwMapa").onclick=()=>{vwMode="mapa";renderViagens()};
$("btnNovo").onclick=()=>openSheet("shNovo");
$("novoGravar").onclick=()=>{closeSheet("shNovo");go("gravar")};
$("novoPlan").onclick=()=>{closeSheet("shNovo");openTripSheet(null,true)};
$("novoManual").onclick=()=>{closeSheet("shNovo");openTripSheet(null)};
$("tripSearch").addEventListener("input",()=>renderList());
function renderViagens(){
  $("vwLista").setAttribute("aria-selected",vwMode==="lista");$("vwMapa").setAttribute("aria-selected",vwMode==="mapa");
  $("vwListBox").hidden=vwMode!=="lista";$("vwMapBox").hidden=vwMode!=="mapa";
  if(vwMode==="lista")renderList();else renderGlobalMap();
}
function renderList(){
  const q=$("tripSearch").value.trim().toLowerCase();
  const hit=v=>!q||(v.nome||"").toLowerCase().includes(q)||(v.notas||"").toLowerCase().includes(q)||(v.paradas||[]).some(s=>(s.nome||"").toLowerCase().includes(q)||(s.obs||"").toLowerCase().includes(q));
  if(!DB.viagens.length){$("allTrips").innerHTML=emptyTrips();return}
  const vs=reais().sort(sortTrips).filter(hit);
  const pl=planejadas().filter(hit).sort((a,b)=>(a.inicio||"9").localeCompare(b.inicio||"9"));
  if(!vs.length&&!pl.length){$("allTrips").innerHTML=`<div class="empty"><b>Nada encontrado</b>Tente outro nome de viagem, parada ou cidade.</div>`;return}
  let html="",lastY=null;
  if(pl.length)html+=`<div class="yearhead">Planejadas</div>`+pl.map(tripRow).join("");
  vs.forEach(v=>{const y=ano(v);if(y!==lastY){const tk=vs.filter(x=>ano(x)===y).reduce((a,x)=>a+tripKm(x),0);html+=`<div class="yearhead between"><span>${y}</span><span class="num" style="font-size:14px;color:var(--muted)">${fmtKm(tk)} km</span></div>`;lastY=y}html+=tripRow(v)});
  $("allTrips").innerHTML=html;bindRows($("allTrips"));
}
let mapGlobal=null,layGlobal=null,gYear="todos",gTipos=new Set(TIPOS.map(t=>t.id)),gRota=false,gFav=false,gCk=true;
function renderGlobalMap(){
  const ys=years();
  $("mapYears").innerHTML=["todos",...ys].map(y=>`<button type="button" class="chip" aria-pressed="${y===gYear}" data-my="${y}">${y==="todos"?"Todos os anos":y}</button>`).join("");
  $("mapYears").querySelectorAll("[data-my]").forEach(b=>b.onclick=()=>{gYear=b.dataset.my;renderGlobalMap()});
  $("mapTypes").innerHTML=TIPOS.map(t=>`<button type="button" class="chip" aria-pressed="${gTipos.has(t.id)}" data-mt="${t.id}"><i style="background:${t.cor}"></i>${t.nome}</button>`).join("");
  $("mapTypes").querySelectorAll("[data-mt]").forEach(b=>b.onclick=()=>{const id=b.dataset.mt;gTipos.has(id)?gTipos.delete(id):gTipos.add(id);renderGlobalMap()});
  $("mapLayers").innerHTML=`<button type="button" class="chip" aria-pressed="${gCk}" id="lyCk">Check-ins</button><button type="button" class="chip" aria-pressed="${gFav}" id="lyFav"><span class="star">★</span> Só favoritos</button><button type="button" class="chip" aria-pressed="${gRota}" id="lyRota">Monumentos</button>`;
  $("lyFav").onclick=()=>{gFav=!gFav;renderGlobalMap()};$("lyRota").onclick=()=>{gRota=!gRota;renderGlobalMap()};$("lyCk").onclick=()=>{gCk=!gCk;renderGlobalMap()};
  if(!mapGlobal){mapGlobal=mkMap($("mapGlobal"));layGlobal=L.layerGroup().addTo(mapGlobal)}
  setTimeout(()=>mapGlobal.invalidateSize(),0);
  layGlobal.clearLayers();
  const vs=reais().filter(v=>gYear==="todos"||ano(v)===gYear);const pts=[];let nStops=0;
  vs.forEach(v=>{
    drawRoute(layGlobal,v.segs||[],v.cor||"#FF6A3D",{w:4}).forEach(l=>{l.bindTooltip(esc(v.nome),{sticky:true});l.on("click",()=>openTrip(v.id))});
    (v.segs||[]).forEach(s=>s.forEach(p=>pts.push(p)));
    sortedStops(v).forEach((s,i)=>{if(s.lat==null||!gTipos.has(s.tipo)||(gFav&&!s.fav))return;nStops++;pts.push([s.lat,s.lon]);
      const m=L.marker([s.lat,s.lon],{icon:stopIcon(s,i+1)}).addTo(layGlobal);
      const div=document.createElement("div");
      div.innerHTML=`<b>${esc(s.nome||tipo(s.tipo).nome)}</b>${esc(tipo(s.tipo).nome)} · ${esc(v.nome)}<div class="row" style="margin-top:8px"><button class="btn btn-sm" type="button">Abrir viagem</button><a class="btn btn-sm" href="${wazeURL(s.lat,s.lon)}" target="_blank" rel="noopener">Waze</a></div>`;
      div.querySelector("button").onclick=()=>openTrip(v.id);m.bindPopup(div)})});
  let nCk=0;
  if(gCk)DB.checkins.filter(c=>c.lat!=null&&(gYear==="todos"||(c.data||"").startsWith(gYear))).forEach(async c=>{nCk++;pts.push([c.lat,c.lon]);const u=await fotoURL(c.foto);
    const m=L.marker([c.lat,c.lon],{icon:photoIcon(u,c.uf)}).addTo(layGlobal);m.bindPopup(`<b>${esc(c.nome||c.cidade||"Check-in")}</b>${esc([c.cidade,c.uf].filter(Boolean).join("/"))} · ${esc(fmtData(c.data))}`)});
  let nMon=0;
  if(gRota)DB.monumentos.forEach(m=>{if(m.lat==null)return;nMon++;pts.push([m.lat,m.lon]);
    const mk=L.marker([m.lat,m.lon],{icon:monIcon(m)}).addTo(layGlobal);
    mk.bindPopup(`<b>${m.num!=null?m.num+" · ":""}${esc(m.nome)}</b>${esc(m.cidade)}${m.uf?"/"+esc(m.uf):""} · ${m.visitado?"visitado":"falta"}${m.aprox?"<br><small>posição aproximada (centro da cidade)</small>":""}<div class="row" style="margin-top:8px"><a class="btn btn-sm" href="${wazeURL(m.lat,m.lon)}" target="_blank" rel="noopener">Waze</a></div>`)});
  $("mapCount").textContent=[vs.length?`${plural(vs.length,"viagem","viagens")} · ${plural(nStops,"parada","paradas")}`:"Nenhuma viagem nesse filtro",gCk&&nCk?plural(nCk,"check-in","check-ins"):"",gRota?`${nMon} monumentos (verde = visitado)`:""].filter(Boolean).join(" · ")+". Toque numa rota pra abrir a viagem.";
  if(pts.length){const bb=L.latLngBounds(pts);setTimeout(()=>mapGlobal.fitBounds(bb,{padding:[24,24],maxZoom:14}),30)}
}

/* ================= detalhe da viagem ================= */
function sortedStops(t){return[...(t.paradas||[])].sort((a,b)=>{const da=(a.data||"")+(a.hora||""),db=(b.data||"")+(b.hora||"");if(da&&db&&da!==db)return da.localeCompare(db);const ka=a.km??1e9,kb=b.km??1e9;if(ka!==kb)return ka-kb;return(a.criado||0)-(b.criado||0)})}
const VTABS={real:[["diario","Diário"],["gastos","Gastos"],["numeros","Números"],["midia","Mídia"]],plano:[["roteiro","Roteiro"],["bagagem","Checklists"],["gastos","Gastos"]]};
function renderTripTabs(){
  const t=cur();const tabs=VTABS[t&&t.planejada?"plano":"real"];
  if(!tabs.some(x=>x[0]===vTab))vTab=tabs[0][0];
  $("vSeg").innerHTML=tabs.map(([id,n])=>`<button type="button" role="tab" data-vt="${id}" aria-selected="${id===vTab}">${n}</button>`).join("");
  $("vSeg").querySelectorAll("[data-vt]").forEach(b=>b.onclick=()=>{vTab=b.dataset.vt;renderTripTabs()});
  ["diario","gastos","numeros","midia","roteiro","bagagem"].forEach(n=>$("vt-"+n).hidden=n!==vTab);
}
function statBox(v,l,hl){return`<div class="stat${hl?" hl":""}"><b>${v}</b><span>${l}</span></div>`}
let mapTrip=null,layTrip=null;
function renderTrip(){
  const t=cur();if(!t){go("viagens");return}
  const km=tripKm(t),gs=gastosDaViagem(t),gt=totalGastos(gs),st=tripStats(t);
  let strip;
  if(t.planejada){const kp=destKm(t),bag=t.checklist||[];strip=[[kp?"~"+fmtKm(kp):"–","km (reta)"],[dias(t)||"–","dias"],[(t.destinos||[]).length,"destinos"],[`${bag.filter(b=>b.ok).length}/${bag.length}`,"bagagem"]]}
  else strip=[[fmtKm(km),"km"],[dias(t)||"–",dias(t)===1?"dia":"dias"],[gt?fmtR0(gt):"–","gasto"],[st&&st.temE?fmtKm(st.eMax)+" m":(km>0&&gt>0?fmtR(gt/km):"–"),st&&st.temE?"alt. máx.":"R$ por km"]];
  $("vCover").innerHTML=`<div class="cover">${coverSVG(t)}    <div class="meta"><div class="eyebrow">${t.planejada?"Planejada · ":""}${esc(t.inicio?fmtPeriodo(t.inicio,t.fim):"Sem data")}${t.gravada?" · gravada no app":""}</div><h3 id="vNome">${esc(t.nome)}</h3></div>
    <div class="strip">${strip.map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join("")}</div></div>`;
  $("btnStop").hidden=!!t.planejada;
  $("vNotas").textContent=t.notas||"Sem notas. Toque em Editar pra escrever como foi a viagem.";
  if(!mapTrip){mapTrip=mkMap($("mapTrip"));layTrip=L.layerGroup().addTo(mapTrip);mapTrip.on("click",onMapPlace)}
  setTimeout(()=>mapTrip.invalidateSize(),0);
  layTrip.clearLayers();
  drawRoute(layTrip,t.segs||[],t.cor||"#FF6A3D",{w:5});
  const pts=[];(t.segs||[]).forEach(s=>s.forEach(p=>pts.push(p)));
  const ds=(t.destinos||[]).filter(d=>d.lat!=null);
  if(ds.length){const line=(t.planejada?[casa()]:[]).concat(ds.map(d=>[d.lat,d.lon]));
    if(!(t.segs&&t.segs.length))L.polyline(line,{color:t.cor||"#FF6A3D",weight:4,dashArray:"8 8",opacity:.95}).addTo(layTrip);
    ds.forEach((d,i)=>{pts.push([d.lat,d.lon]);L.marker([d.lat,d.lon],{icon:L.divIcon({className:"",html:`<div class="monpin" style="background:#0D1416">${i+1}</div>`,iconSize:[24,24],iconAnchor:[12,12]}),title:d.nome}).addTo(layTrip)});
    if(t.planejada){pts.push(casa());L.marker(casa(),{icon:endIcon(true),interactive:false}).addTo(layTrip)}}
  if(t.segs&&t.segs.length){const f=t.segs[0][0],l=t.segs[t.segs.length-1];L.marker(f,{icon:endIcon(true),interactive:false}).addTo(layTrip);L.marker(l[l.length-1],{icon:endIcon(false),interactive:false}).addTo(layTrip)}
  const ss=sortedStops(t);
  ss.forEach((s,i)=>{if(s.lat==null)return;pts.push([s.lat,s.lon]);
    L.marker([s.lat,s.lon],{icon:stopIcon(s,i+1),title:s.nome||tipo(s.tipo).nome}).addTo(layTrip).on("click",()=>{if(!placing)openStopSheet(s.id)})});
  const cks=DB.checkins.filter(c=>c.viagemId===t.id&&c.lat!=null);
  cks.forEach(async c=>{pts.push([c.lat,c.lon]);const u=await fotoURL(c.foto);L.marker([c.lat,c.lon],{icon:photoIcon(u,c.uf)}).addTo(layTrip).on("click",()=>openCkSheet({id:c.id}))});
  if(pts.length){const bb=L.latLngBounds(pts);setTimeout(()=>mapTrip.fitBounds(bb,{padding:[28,28],maxZoom:15}),30)}
  renderTripTabs();
  renderTimeline(t,ss);
  renderTripGastos(t,gs);
  if(t.planejada){renderRoteiro(t);renderBagagem(t)}else{renderEstrada(t);renderMidia(t)}
}
/* diário: paradas e check-ins agrupados por dia */
async function renderTimeline(t,ss){
  const el=$("timeline");
  const cks=DB.checkins.filter(c=>c.viagemId===t.id);
  const items=ss.map((s,i)=>({k:"s",s,i,dia:s.data||t.inicio||"",ord:(s.data||"")+(s.hora||"")})).concat(cks.map(c=>({k:"c",c,dia:c.data||"",ord:(c.data||"")+(c.hora||"")})));
  if(!items.length){el.innerHTML=`<div class="empty"><b>Nenhuma parada ainda</b>Toque em "Nova parada" e depois no mapa, no ponto onde vocês pararam. Ou faça um check-in com foto.</div>`;return}
  items.sort((a,b)=>a.dia.localeCompare(b.dia)||(a.k==="s"&&b.k==="s"?a.i-b.i:a.ord.localeCompare(b.ord)));
  const byDay=new Map();items.forEach(x=>{if(!byDay.has(x.dia))byDay.set(x.dia,[]);byDay.get(x.dia).push(x)});
  const st=tripStats(t);const dayKm=st?st.dias:{};const dk=[...byDay.keys()].sort();const t0=t.inicio||dk[0];
  el.innerHTML=dk.map(d=>{const n=d&&t0?Math.round((new Date(d+"T12:00")-new Date(t0+"T12:00"))/864e5)+1:null;
    return`<div class="day"><div class="dayhead"><b>${n?"Dia "+n:"Sem data"}</b><span>${d?fmtData(d):""}${dayKm[d]?" · "+fmtKm(dayKm[d])+" km":""}</span></div><div class="timeline">`+
    byDay.get(d).map(x=>x.k==="s"?stopHTML(x.s,x.i):ckHTML(x.c)).join("")+`</div></div>`}).join("");
  el.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>openStopSheet(b.dataset.edit));
  el.querySelectorAll("[data-cked]").forEach(b=>b.onclick=()=>openCkSheet({id:b.dataset.cked}));
  el.querySelectorAll("[data-fuel]").forEach(b=>b.onclick=()=>{const s=t.paradas.find(x=>x.id===b.dataset.fuel);openGastoSheet({cat:"combustivel",viagemId:t.id,data:s.data||t.inicio,local:s.nome||""})});
  el.querySelectorAll("[data-fly]").forEach(b=>b.onclick=()=>{const[la,lo]=b.dataset.fly.split(",").map(Number);mapTrip.setView([la,lo],15);$("mapTrip").scrollIntoView({behavior:"smooth",block:"center"})});
  for(const box of el.querySelectorAll("[data-fotos]")){const ids=box.dataset.fotos.split(",").filter(Boolean);
    for(const fid of ids){const u=await fotoURL(fid);if(!u)continue;const b=document.createElement("button");b.type="button";b.setAttribute("aria-label","Abrir foto");const im=document.createElement("img");im.src=u;im.alt="";b.appendChild(im);b.onclick=()=>openViewer(u);box.appendChild(b)}}
}
function stopHTML(s,i){const tp=tipo(s.tipo);const v=safeURL(s.video);
  return`<div class="stop"><div class="marco" aria-label="${s.km!=null?"km "+fmtKm1(s.km):"parada "+(i+1)}"><small>${s.km!=null?"KM":"Nº"}</small><b>${s.km!=null?fmtKm1(s.km):i+1}</b></div>
  <div class="body"><span class="tag"><i style="background:${tp.cor}"></i>${esc(tp.nome)}${s.hora?" · "+esc(s.hora):""}</span>
  <b>${s.fav?'<span class="star" aria-label="Favorito">★</span> ':""}${esc(s.nome||tp.nome)}</b>${s.obs?`<div class="obs">${esc(s.obs)}</div>`:""}
  ${(s.fotos||[]).length?`<div class="thumbs" data-fotos="${s.fotos.join(",")}"></div>`:""}
  ${v?`<a class="btn btn-sm btn-ghost" href="${esc(v)}" target="_blank" rel="noopener" style="align-self:flex-start">▶ Ver vídeo</a>`:""}
  <div class="row"><button class="btn btn-sm" type="button" data-edit="${s.id}">Editar</button>${s.tipo==="posto"?`<button class="btn btn-sm" type="button" data-fuel="${s.id}">+ Abastecimento</button>`:""}${s.lat!=null?`<button class="btn btn-sm btn-ghost" type="button" data-fly="${s.lat},${s.lon}">Ver no mapa</button><a class="btn btn-sm btn-ghost" href="${wazeURL(s.lat,s.lon)}" target="_blank" rel="noopener">Waze</a>`:""}</div></div></div>`}
function ckHTML(c){
  return`<div class="stop"><div class="marco" style="border-color:var(--ember)"><small style="color:var(--ember)">CHECK</small><b>${esc(c.uf||"IN")}</b></div>
  <div class="body" style="border-color:color-mix(in srgb,var(--ember) 40%,var(--line))"><span class="tag"><i style="background:var(--ember)"></i>Check-in${c.hora?" · "+esc(c.hora):""}</span>
  <b>${esc(c.nome||c.cidade||"Check-in")}</b><small class="note">${esc([c.cidade,ufNome(c.uf)].filter(Boolean).join(", "))}</small>${c.obs?`<div class="obs">${esc(c.obs)}</div>`:""}
  ${c.foto?`<div class="thumbs" data-fotos="${c.foto}"></div>`:""}
  <div class="row"><button class="btn btn-sm" type="button" data-cked="${c.id}">Editar</button>${c.lat!=null?`<button class="btn btn-sm btn-ghost" type="button" data-fly="${c.lat},${c.lon}">Ver no mapa</button>`:""}</div></div></div>`}
function gastoRow(g,showTrip,extra){const c=cat(g.cat);const v=showTrip&&g.viagemId?DB.viagens.find(x=>x.id===g.viagemId):null;
  const it=g.itemId?DB.itens.find(i=>i.id===g.itemId):null;
  const det=[fmtData(g.data),g.cat==="combustivel"&&g.litros?fmtN(g.litros,2)+" L":"",g.odo!=null?fmtKm(g.odo)+" km":"",(g.desc||it)&&g.local?g.local:"",v?v.nome:""].filter(Boolean).join(" · ");
  return`<button type="button" class="item" data-g="${g.id}"><span class="dot" style="background:${c.cor}"></span><span class="t"><b>${esc(it?it.nome:(g.desc||(g.cat==="combustivel"?(g.local||"Abastecimento"):g.local)||c.nome))}</b><small>${esc(det)}</small></span><span class="v">${fmtR(+g.valor||0)}<small>${extra||esc(c.nome)}</small></span></button>`}
function bindGastoRows(el){el.querySelectorAll("[data-g]").forEach(b=>b.onclick=()=>openGastoSheet({id:b.dataset.g}))}
function catBars(list){const tot=totalGastos(list);if(!tot)return"";
  return CATS.map(c=>({c,v:totalGastos(list.filter(g=>g.cat===c.id))})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v)
    .map(x=>`<div class="hbar"><span>${esc(x.c.nome)}</span><span class="bar"><i style="width:${(x.v/tot*100).toFixed(1)}%;background:${x.c.cor}"></i></span><span class="v">${fmtR0(x.v)}</span></div>`).join("")}
function renderTripGastos(t,gs){
  const box=$("vGastoCats");
  if(!gs.length){box.innerHTML=`<div class="empty" style="border:0;padding:8px"><b>Nenhum gasto lançado</b>Lance combustível, comida, hospedagem, pedágio… e o app calcula o custo por km.</div>`;$("vGastoList").innerHTML="";return}
  const km=tripKm(t),tot=totalGastos(gs);
  box.innerHTML=catBars(gs)+`<div class="between"><span class="note">Total</span><b class="num">${fmtR(tot)}</b></div>`+
    (km>0?`<div class="between"><span class="note">Custo por km</span><b class="num">${fmtR(tot/km)}</b></div>`:"")+
    (dias(t)>1?`<div class="between"><span class="note">Por dia</span><b class="num">${fmtR(tot/dias(t))}</b></div>`:"");
  $("vGastoList").innerHTML=[...gs].sort((a,b)=>(b.data||"").localeCompare(a.data||"")).map(g=>gastoRow(g,false)).join("");
  bindGastoRows($("vGastoList"));
}
$("vAddGasto").onclick=()=>{const t=cur();openGastoSheet({cat:"comida",viagemId:t.id,data:t.planejada?todayISO():t.inicio})};
$("vAddFuel").onclick=()=>{const t=cur();openGastoSheet({cat:"combustivel",viagemId:t.id,data:t.planejada?todayISO():t.inicio})};
$("btnEditTrip").onclick=()=>openTripSheet(curId);
$("btnTripCheckin").onclick=()=>{const t=cur();openCkSheet({viagemId:t.id,data:t.inicio})};

/* ================= números da viagem ================= */
function renderEstrada(t){
  const st=tripStats(t);const km=tripKm(t),gk=gpsKm(t);
  const box=[];
  box.push(statBox(fmtKm(km)+" km",t.kmManual>0&&gk>0?"km (corrigido)":"distância",true));
  if(st&&st.temT){box.push(statBox(fmtDur(st.mov),"tempo rodando"),statBox(fmtDur(st.tot),"tempo total"),statBox(st.mov?fmtN(st.movKm/(st.mov/3600),0)+" km/h":"–","média rodando"),statBox(st.vmax?fmtN(st.vmax,0)+" km/h":"–","máxima"))}
  if(st&&st.temE){box.push(statBox(fmtKm(st.eMax)+" m","altitude máx."),statBox(fmtKm(st.eMin)+" m","altitude mín."),statBox(fmtKm(st.gain)+" m","subida acumulada"),statBox(fmtKm(st.loss)+" m","descida acumulada"))}
  /* consumo dos abastecimentos da viagem */
  const fs=gastosDaViagem(t).filter(g=>g.cat==="combustivel");const ids=new Set(fs.map(g=>g.id));
  const cs=consumos().filter(c=>ids.has(c.id));const k=kmlMedio(cs);
  if(fs.length)box.push(statBox(fmtN(fs.reduce((a,g)=>a+(+g.litros||0),0),1)+" L","combustível"),statBox(k?fmtN(k)+" km/l":"–","consumo"));
  $("vEst").innerHTML=box.join("");
  const dd=st?Object.entries(st.dias).sort():[];
  $("vDiasBox").hidden=dd.length<2;
  $("vDiasList").innerHTML=dd.map(([d,k],i)=>`<div class="daykm"><span>Dia ${i+1} · ${fmtData(d)}</span><b>${fmtKm(k)} km</b></div>`).join("");
  $("vProfBox").hidden=!(st&&st.temE&&st.prof.length>2);
  if(st&&st.temE&&st.prof.length>2)$("vProf").innerHTML=profileChart(st.prof);
  $("vEstNote").textContent=!st?((t.segs&&t.segs.length)?"Esta viagem foi importada numa versão antiga: importe o GPX de novo pra ver tempo e altitude.":"Sem trajeto: tempo, velocidade e altitude aparecem quando a viagem é gravada ou tem GPX."):
    [!st.temT?"Esse trajeto não tem horário: sem tempo e velocidade.":"",!st.temE?"Esse trajeto não tem altitude.":"","A máxima é a média de trechos de 20 segundos, pra não pegar salto do GPS."].filter(Boolean).join(" ");
}
function profileChart(pr){
  const W=340,H=150,pl=38,pb=20,pt=10,pr2=8;
  const xs=pr.map(p=>p[0]),ys=pr.map(p=>p[1]);const x1=xs[xs.length-1]||1;let y0=Math.min(...ys),y1=Math.max(...ys);if(y1-y0<20){y0-=10;y1+=10}
  const X=x=>pl+(W-pl-pr2)*x/x1,Y=y=>pt+(H-pt-pb)*(1-(y-y0)/(y1-y0));
  const line=pr.map((p,i)=>(i?"L":"M")+X(p[0]).toFixed(1)+" "+Y(p[1]).toFixed(1)).join("");
  const area=line+`L${X(x1).toFixed(1)} ${H-pb}L${pl} ${H-pb}Z`;
  const ticks=[0,0.25,0.5,0.75,1].map(f=>x1*f);const yt=[y0,(y0+y1)/2,y1];
  return`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Perfil de altitude da viagem, de ${fmtKm(y0)} a ${fmtKm(y1)} metros">`+
    yt.map(v=>`<line x1="${pl}" x2="${W-pr2}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)" stroke-width="1"/><text x="${pl-4}" y="${(Y(v)+4).toFixed(1)}" text-anchor="end">${fmtKm(v)}</text>`).join("")+
    `<path d="${area}" fill="var(--ember)" opacity=".16"/><path d="${line}" fill="none" stroke="var(--ember)" stroke-width="2" stroke-linejoin="round"/>`+
    ticks.map(v=>`<text x="${X(v).toFixed(1)}" y="${H-5}" text-anchor="middle">${fmtKm(v)}</text>`).join("")+
    `<text x="${W-pr2}" y="${pt+8}" text-anchor="end">m</text></svg><p class="note" style="text-align:right">km da viagem</p>`;
}
function barChart(data,color,o={}){
  const W=320,H=150,pb=22,pt=18,n=data.length,max=Math.max(...data.map(d=>d.v))*1.1||1,bw=Math.min(36,(W-8)/n-6);
  const step=(W-8)/n;
  return`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label||"Gráfico de barras")}">`+
    `<line x1="0" y1="${H-pb}" x2="${W}" y2="${H-pb}" stroke="var(--line)" stroke-width="1"/>`+
    data.map((d,i)=>{const h=(H-pb-pt)*(Math.min(d.v,max)/max),x=4+i*step+(step-bw)/2,y=H-pb-h;
      return`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0,h).toFixed(1)}" rx="4" fill="${d.c||color}"/>`+
      (d.t&&d.v>0?`<text class="lbl" x="${(x+bw/2).toFixed(1)}" y="${(y-4).toFixed(1)}" text-anchor="middle">${esc(d.t)}</text>`:"")+
      `<text x="${(x+bw/2).toFixed(1)}" y="${H-6}" text-anchor="middle">${esc(d.l)}</text>`}).join("")+`</svg>`;
}

/* ================= roteiro (viagem planejada) ================= */
function destKm(t){const ds=(t.destinos||[]).filter(d=>d.lat!=null);if(!ds.length)return 0;let k=0,prev=casa();for(const d of ds){k+=hav(prev,[d.lat,d.lon]);prev=[d.lat,d.lon]}return k}
function autonomia(){const k=kmlMedio(consumos());return k?k*tanque()*0.9:null}
/* avisos cruzados: manutenção e documentos que vencem antes/durante a viagem, trechos longos */
function planAlertas(t){
  const A=[];const fim=t.fim||t.inicio;const kmPlan=destKm(t)*1.25*(t.destinos&&t.destinos.length?2:1);
  DB.itens.forEach(i=>{const s=itemStatus(i);if(s.cls==="bad")A.push({cls:"bad",tit:`${i.nome}: vencido`,det:s.partes.join(" · ")});
    else if(s.restKm!=null&&kmPlan&&s.restKm<kmPlan)A.push({cls:"warn",tit:`${i.nome} vence durante a viagem`,det:`faltam ${fmtKm(s.restKm)} km e o roteiro tem uns ${fmtKm(kmPlan)} km`});
    else if(fim&&s.restDias!=null&&s.restDias<=daysUntil(fim))A.push({cls:"warn",tit:`${i.nome} vence até a volta`,det:s.partes.join(" · ")})});
  DB.docs.forEach(d=>{if(d.vence&&fim&&d.vence<=fim)A.push({cls:d.vence<todayISO()?"bad":"warn",tit:`${d.titulo} vence ${d.vence<todayISO()?"(já venceu)":"antes da volta"}`,det:`vence em ${fmtData(d.vence)}`})});
  return A;
}
const wxCache=new Map();
const WX={0:"☀️ céu limpo",1:"🌤️ poucas nuvens",2:"⛅ parcial",3:"☁️ nublado",45:"🌫️ neblina",48:"🌫️ neblina",51:"🌦️ garoa",53:"🌦️ garoa",55:"🌦️ garoa",61:"🌧️ chuva fraca",63:"🌧️ chuva",65:"🌧️ chuva forte",80:"🌦️ pancadas",81:"🌧️ pancadas",82:"⛈️ pancadas fortes",95:"⛈️ temporal",96:"⛈️ temporal",99:"⛈️ temporal"};
async function clima(lat,lon,dia){
  const k=`${lat.toFixed(2)},${lon.toFixed(2)},${dia}`;if(wxCache.has(k))return wxCache.get(k);
  const p=(async()=>{try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=America%2FSao_Paulo&start_date=${dia}&end_date=${dia}`);
    if(!r.ok)return null;const j=await r.json();const d=j.daily;if(!d||!d.time||!d.time.length)return null;
    return{cod:d.weather_code[0],max:d.temperature_2m_max[0],min:d.temperature_2m_min[0],chuva:d.precipitation_probability_max[0]}}catch(e){return null}})();
  wxCache.set(k,p);return p;
}
function renderRoteiro(t){
  const ds=t.destinos||[];const aut=autonomia();let prev=casa();
  $("destList").innerHTML=ds.length?`<div class="dest"><span class="k" style="background:var(--pine)">⌂</span><span class="t"><b>Saída: ${esc(DB.perfil.casaNome||"casa")}</b></span></div>`+ds.map((d,i)=>{
    let leg="";if(d.lat!=null){const k=hav(prev,[d.lat,d.lon])*1.3;prev=[d.lat,d.lon];const longe=aut&&k>aut;leg=`<div class="leg${longe?" warn":""}">↓ uns ${fmtKm(k)} km de estrada${longe?` · mais que a autonomia (~${fmtKm(aut)} km): planeje um posto no meio`:""}</div>`}
    return leg+`<div class="dest"><span class="k">${i+1}</span><span class="t"><b>${esc(d.nome)}</b><small>${d.dia?fmtData(d.dia)+" · ":""}${d.lat!=null?esc(distLabel(d.lat,d.lon)):"sem posição"}</small><span class="wx" data-wx="${i}"></span></span>
    <button type="button" data-up="${i}" aria-label="Subir"${i===0?" disabled":""}>↑</button><button type="button" data-dn="${i}" aria-label="Descer"${i===ds.length-1?" disabled":""}>↓</button><button type="button" data-rm="${i}" aria-label="Tirar do roteiro">✕</button></div>`}).join("")
    :`<div class="empty"><b>Roteiro vazio</b>Comece adicionando o primeiro destino.</div>`;
  const mv=(i,j)=>{const a=t.destinos;[a[i],a[j]]=[a[j],a[i]];save();renderTrip()};
  $("destList").querySelectorAll("[data-up]").forEach(b=>b.onclick=()=>mv(+b.dataset.up,+b.dataset.up-1));
  $("destList").querySelectorAll("[data-dn]").forEach(b=>b.onclick=()=>mv(+b.dataset.dn,+b.dataset.dn+1));
  $("destList").querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{t.destinos.splice(+b.dataset.rm,1);save();renderTrip()});
  /* previsão do tempo (até 16 dias) */
  ds.forEach(async(d,i)=>{const dia=d.dia||t.inicio;if(d.lat==null||!dia)return;const dd=daysUntil(dia);if(dd<0||dd>15)return;
    const w=await clima(d.lat,d.lon,dia);const box=$("destList").querySelector(`[data-wx="${i}"]`);if(!w||!box)return;
    box.innerHTML=`<span>${WX[w.cod]||"tempo"}</span><span>${Math.round(w.min)}–${Math.round(w.max)}°C</span><span class="${w.chuva>=50?"rain":""}">chuva ${w.chuva??"?"}%</span>`});
  const pts=ds.filter(d=>d.lat!=null);const gl=$("gmapsLink");
  if(pts.length){const dest=pts[pts.length-1],way=pts.slice(0,-1).map(d=>`${d.lat},${d.lon}`).join("|");
    gl.href=`https://www.google.com/maps/dir/?api=1&origin=${casa().join(",")}&destination=${dest.lat},${dest.lon}${way?"&waypoints="+encodeURIComponent(way):""}&travelmode=driving`;gl.removeAttribute("aria-disabled")}
  else{gl.removeAttribute("href");gl.setAttribute("aria-disabled","true")}
  $("planAlerts").innerHTML=planAlertas(t).map(a=>`<div class="alert ${a.cls}" style="cursor:default"><span class="badge ${a.cls}">Atenção</span><span class="grow"><b>${esc(a.tit)}</b><small>${esc(a.det)}</small></span></div>`).join("");
}
$("destAdd").onclick=()=>startPlacing(false,"dest");
$("destMon").onclick=()=>openDestSheet({mon:true});
$("planStart").onclick=()=>{const t=cur();if(!t)return;t.planejada=false;if(!t.inicio||t.inicio>todayISO())t.inicio=todayISO();if(!t.fim||t.fim<t.inicio)t.fim=t.inicio;save();vTab="diario";toast("Boa viagem! Toque em Gravar pra registrar o trajeto.");renderTrip()};
function chkList(el,arr,onChange){
  el.innerHTML=arr.map((x,i)=>`<label class="chk${x.ok?" done":""}" for="ck-${x.id}"><input type="checkbox" id="ck-${x.id}" data-bi="${i}"${x.ok?" checked":""}><span>${esc(x.txt)}</span><button type="button" data-bx="${i}" aria-label="Tirar ${esc(x.txt)} da lista">✕</button></label>`).join("");
  el.querySelectorAll("[data-bi]").forEach(c=>c.onchange=()=>{arr[+c.dataset.bi].ok=c.checked;save();onChange()});
  el.querySelectorAll("[data-bx]").forEach(c=>c.onclick=e=>{e.preventDefault();arr.splice(+c.dataset.bx,1);save();onChange()});
}
function renderBagagem(t){
  const b=t.checklist=t.checklist||[];const m=t.motoChk=t.motoChk||DEFAULT_MOTOCHK.map(x=>({id:uid("k"),txt:x,ok:false}));
  $("bagProg").textContent=b.length?`${b.filter(x=>x.ok).length} de ${b.length} prontos`:"Lista vazia";
  $("motoChkProg").textContent=`${m.filter(x=>x.ok).length} de ${m.length} conferidos`;
  chkList($("bagList"),b,renderTrip);chkList($("motoChkList"),m,renderTrip);
}
$("bagForm").addEventListener("submit",e=>{e.preventDefault();const t=cur();const v=$("bagNew").value.trim();if(!t||!v)return;(t.checklist=t.checklist||[]).push({id:uid("b"),txt:v,ok:false});$("bagNew").value="";save();renderTrip()});
$("bagReset").onclick=()=>{const t=cur();(t.checklist||[]).forEach(x=>x.ok=false);(t.motoChk||[]).forEach(x=>x.ok=false);save();renderTrip()};

/* ================= mídia da viagem ================= */
function fotosDaViagem(t){const out=[];sortedStops(t).forEach((s,i)=>(s.fotos||[]).forEach(f=>out.push({f,cap:`${s.nome||tipo(s.tipo).nome} · ${t.nome}`,tipo:s.tipo,v:t})));
  DB.checkins.filter(c=>c.viagemId===t.id&&c.foto).forEach(c=>out.push({f:c.foto,cap:`${c.nome||c.cidade||"Check-in"} · ${t.nome}`,tipo:"checkin",v:t}));return out}
async function fillGrid(el,items){
  el.innerHTML="";
  for(const it of items){const u=await fotoURL(it.f);if(!u)continue;const b=document.createElement("button");b.type="button";
    b.setAttribute("aria-label","Abrir foto: "+it.cap);
    const im=document.createElement("img");im.src=u;im.alt="";im.loading="lazy";b.appendChild(im);b.onclick=()=>openViewer(u,it.cap);el.appendChild(b)}
}
function renderMidia(t){
  const fs=fotosDaViagem(t);
  if(fs.length)fillGrid($("mdFotos"),fs);else $("mdFotos").innerHTML=`<div class="empty" style="grid-column:1/-1"><b>Sem fotos</b>Adicione fotos nas paradas ou faça check-ins.</div>`;
  const vids=(t.videos||[]).map(v=>({...v,own:true}));
  (t.paradas||[]).forEach(s=>{if(safeURL(s.video))vids.push({id:"s-"+s.id,titulo:s.nome||tipo(s.tipo).nome,url:s.video,is360:false,paradaId:s.id,own:false})});
  $("vidList").innerHTML=vids.length?vids.map(v=>{const s=v.paradaId?(t.paradas||[]).find(x=>x.id===v.paradaId):null;const u=safeURL(v.url);
    return`<div class="vid"><span class="ic">${v.is360?"360°":"▶"}</span><span class="t"><b>${esc(v.titulo)}</b><small>${v.own?"":"link da parada · "}${s?esc(s.nome||tipo(s.tipo).nome):"viagem inteira"}</small></span>
    ${u?`<a class="btn btn-sm" href="${esc(u)}" target="_blank" rel="noopener">Abrir</a>`:""}${v.own?`<button class="btn btn-sm btn-ghost" type="button" data-vid="${v.id}">Editar</button>`:""}</div>`}).join("")
    :`<div class="empty"><b>Nenhum vídeo</b>Cole o link dos vídeos da GoPro desta viagem.</div>`;
  $("vidList").querySelectorAll("[data-vid]").forEach(b=>b.onclick=()=>openVidSheet(b.dataset.vid));
  const ps=DB.posts.filter(x=>x.viagemId===t.id).sort(postSort);
  $("tripPosts").innerHTML=ps.length?ps.map(postRow).join(""):`<div class="empty"><b>Nada postado desta viagem</b>Registre as ideias e os posts aqui.</div>`;
  bindPostRows($("tripPosts"));
}
$("artOpen").onclick=()=>{artTripId=curId;artFoto=null;go("arte")};
$("vidAdd").onclick=()=>openVidSheet(null);
$("tripPostAdd").onclick=()=>openPostSheet({viagemId:curId});
$("gpxExport").onclick=async()=>{
  const t=cur();if(!t||!(t.segs&&t.segs.length)){toast("Esta viagem não tem trajeto pra exportar.");return}
  const segs=t.segs.map(sg=>"<trkseg>"+sg.map(p=>`<trkpt lat="${p[0]}" lon="${p[1]}"/>`).join("")+"</trkseg>").join("");
  const wpts=sortedStops(t).filter(s=>s.lat!=null).map(s=>`<wpt lat="${s.lat}" lon="${s.lon}"><name>${esc(s.nome||tipo(s.tipo).nome)}</name><type>${esc(tipo(s.tipo).nome)}</type></wpt>`).join("");
  const gpx=`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Fernweh Viagens" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>${esc(t.nome)}</name></metadata>${wpts}<trk><name>${esc(t.nome)}</name>${segs}</trk></gpx>`;
  const nome=`${slug(t.nome)||"viagem"}.gpx`;const blob=new Blob([gpx],{type:"application/gpx+xml"});
  if(NATIVE)await shareFile(blob,nome,"GPX da viagem");else{downloadBlob(blob,nome);toast("GPX salvo em Downloads.")}
};
