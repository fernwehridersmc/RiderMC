/* ================= viagem já feita, sem GPX: montar o trajeto pela estrada =================
   Marca a saída, as paradas e a chegada (buscando pelo nome ou tocando no mapa) e o app traça
   o caminho pelas estradas com o OSRM (gratuito, sem chave). Serve também pra editar depois
   e pra dar trajeto a uma viagem que ficou sem nenhum. O trajeto fica marcado como estimado. */
let rotaEd=null,mapRota=null,layRota=null,rotaSeq=0,rotaT=null;
const ptOk=p=>p&&p.lat!=null&&isFinite(p.lat);
function rotaPontoCasa(){return{lat:casa()[0],lon:casa()[1],nome:DB.perfil.casaNome||"Casa"}}
/* nome curto pra montar o nome da viagem: "Urubici - SC" vira "Urubici" */
const nomeCurto=s=>String(s||"").split(/\s[-–]\s|,/)[0].trim();
/* pontos de partida ao editar uma viagem: a rota salva, ou as paradas e check-ins dela na ordem do horário */
function rotaPontosIniciais(t){
  if(t&&t.rota&&Array.isArray(t.rota.pts)&&t.rota.pts.length)return t.rota.pts.map(p=>({...p}));
  const out=[rotaPontoCasa()];
  if(t){const ps=sortedStops(t).filter(s=>s.lat!=null).map(s=>({lat:s.lat,lon:s.lon,nome:s.nome||tipo(s.tipo).nome,paradaId:s.id,o:(s.data||"")+(s.hora||"")}))
      .concat(DB.checkins.filter(c=>c.viagemId===t.id&&c.lat!=null).map(c=>({lat:c.lat,lon:c.lon,nome:c.nome||c.cidade||"Check-in",o:(c.data||"")+(c.hora||"")})));
    ps.sort((a,b)=>a.o.localeCompare(b.o));ps.forEach(p=>{delete p.o;out.push(p)});
    if(out.length>2&&hav(casa(),[out[1].lat,out[1].lon])<=5)out.shift(); /* a primeira parada já é em casa */
  }
  if(out.length<2)out.push({lat:null,lon:null,nome:""});
  return out;
}
function openRotaSheet(id){
  const t=id?DB.viagens.find(v=>v.id===id):null;
  rotaEd={id:t?t.id:null,pts:rotaPontosIniciais(t),volta:!!(t&&t.rota&&t.rota.volta),rota:null,legs:[],ok:false};
  const novo=!t;
  $("shRotaT").textContent=novo?"Viagem já feita":"Trajeto pela estrada";
  $("rtIntro").textContent=novo?"Marque de onde saíram, onde pararam e onde chegaram. O app traça o caminho pelas estradas no mapa.":"Ajuste a saída, as paradas e a chegada. O app traça de novo o caminho pelas estradas.";
  document.querySelectorAll("#fRota .rtNovo").forEach(el=>el.hidden=!novo);
  $("rtNome").value="";$("rtIni").value=todayISO();$("rtFim").value="";$("rtIni").required=novo;
  $("rtVolta").checked=rotaEd.volta;
  $("rtParadas").checked=novo||!!(t&&t.rota&&t.rota.paradas);
  $("rtSalvar").textContent=novo?"Salvar viagem":"Salvar trajeto";
  openSheet("shRota");
  if(!mapRota){mapRota=mkMap($("mapRota"));layRota=L.layerGroup().addTo(mapRota)}
  setTimeout(()=>{mapRota.invalidateSize();renderRotaEd(true)},60);
}
function renderRotaPts(){
  const P=rotaEd.pts,n=P.length;let li=0,antes=false;
  $("rtPts").innerHTML=P.map((p,i)=>{
    const papel=i===0?"Saída":i===n-1?"Chegada":"Parada "+i;
    const k=i===0?"S":i===n-1?"C":String(i);
    let leg="";if(ptOk(p)){if(antes){const km=rotaEd.legs[li++];if(rotaEd.ok&&km!=null)leg=`<div class="leg">↓ ${fmtKm1(km)} km pela estrada</div>`}antes=true}
    return leg+`<div class="dest"><span class="k"${i===0?' style="background:var(--pine)"':i===n-1?' style="background:var(--ember);color:var(--ember-ink)"':""}>${k}</span>
      <button type="button" class="t rtPick" data-pk="${i}" style="all:unset;flex:1;min-width:0;cursor:pointer"><b style="display:block;font-weight:750;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${ptOk(p)?esc(p.nome||"Ponto no mapa"):`<span style="color:var(--ember)">Escolher ${papel.toLowerCase()}</span>`}</b><small style="display:block;color:var(--muted);font-size:13px">${papel}${ptOk(p)?" · toque pra trocar":""}</small></button>
      <button type="button" data-up="${i}" aria-label="Subir"${i===0?" disabled":""}>↑</button><button type="button" data-dn="${i}" aria-label="Descer"${i===n-1?" disabled":""}>↓</button><button type="button" data-rm="${i}" aria-label="Tirar do caminho"${n<=2?" disabled":""}>✕</button></div>`}).join("")
    +(rotaEd.volta&&ptOk(P[0])?`<div class="leg">↓ volta pra ${esc(nomeCurto(P[0].nome)||"saída")}${rotaEd.ok&&rotaEd.legs[li]!=null?` · ${fmtKm1(rotaEd.legs[li])} km`:""}</div>`:"");
  const L$=s=>$("rtPts").querySelectorAll(s);
  L$("[data-pk]").forEach(b=>b.onclick=()=>escolherPonto(+b.dataset.pk));
  const mv=(i,j)=>{[P[i],P[j]]=[P[j],P[i]];renderRotaEd()};
  L$("[data-up]").forEach(b=>b.onclick=()=>mv(+b.dataset.up,+b.dataset.up-1));
  L$("[data-dn]").forEach(b=>b.onclick=()=>mv(+b.dataset.dn,+b.dataset.dn+1));
  L$("[data-rm]").forEach(b=>b.onclick=()=>{if(P.length<=2)return;P.splice(+b.dataset.rm,1);renderRotaEd()});
}
function escolherPonto(i,novo){
  const P=rotaEd.pts,n=P.length,papel=i===0?"a saída":i===n-1?"a chegada":"a parada";
  const tinha=ptOk(P[i]),alvo=P[i];
  openPick(tinha?P[i]:null,async pt=>{
    let nome=pt.nome||"";
    P[i]={...P[i],lat:pt.lat,lon:pt.lon,nome:nome||"Buscando o nome…"};renderRotaEd();
    if(!nome){const r=await nomeDoLugar(pt.lat,pt.lon);nome=(r&&(r.cidade?r.cidade+(r.uf?" - "+r.uf:""):r.nome))||"Ponto no mapa";
      if(P[i]&&P[i].lat===pt.lat)P[i].nome=nome;renderRotaPts()}
  },`Escolha ${papel}`);
  /* parada nova que ficou sem lugar (cancelou a escolha) sai da lista */
  if(novo)$("shPick").addEventListener("fechou",()=>{const j=P.indexOf(alvo);if(rotaEd&&j>=0&&!ptOk(alvo)&&P.length>2){P.splice(j,1);renderRotaEd()}},{once:true});
}
$("rtAdd").onclick=()=>{const P=rotaEd.pts;const i=Math.max(1,P.length-1);P.splice(i,0,{lat:null,lon:null,nome:""});renderRotaEd();escolherPonto(i,true)};
$("rtVolta").onchange=()=>{rotaEd.volta=$("rtVolta").checked;renderRotaEd()};
function rotaWaypoints(){const ps=rotaEd.pts.filter(ptOk).map(p=>[p.lat,p.lon]);if(rotaEd.volta&&ps.length>=2)ps.push(ps[0]);return ps}
/* pede o caminho ao OSRM; devolve o traçado e os km de cada trecho */
async function rotaOSRM(pts){
  const url=OSRM+pts.map(p=>`${(+p[1]).toFixed(5)},${(+p[0]).toFixed(5)}`).join(";")+"?overview=full&geometries=geojson";
  const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),25000);
  try{const r=await fetch(url,{signal:ctl.signal});if(!r.ok)throw new Error("HTTP "+r.status);const j=await r.json();
    if(j.code!=="Ok"||!j.routes||!j.routes[0])throw new Error(j.code||"sem rota");const R=j.routes[0];
    return{coords:simplify(R.geometry.coordinates.map(c=>[+c[1].toFixed(5),+c[0].toFixed(5)]),30,4000),legs:(R.legs||[]).map(l=>l.distance/1000),km:R.distance/1000}}
  finally{clearTimeout(tm)}
}
function rotaStatus(txt,cls,retry){const el=$("rtStatus");el.innerHTML=esc(txt)+(retry?` <button type="button" class="btn btn-sm" id="rtRetry" style="margin-left:6px">Tentar de novo</button>`:"");el.className="loc"+(cls?" "+cls:"");
  if(retry)$("rtRetry").onclick=()=>renderRotaEd()}
function desenharRotaPreview(){
  layRota.clearLayers();const ps=rotaEd.pts.filter(ptOk);const all=[];
  if(rotaEd.ok&&rotaEd.rota){drawRoute(layRota,[rotaEd.rota],"#FF6A3D",{w:5});rotaEd.rota.forEach(p=>all.push(p))}
  else if(ps.length>=2){const line=rotaWaypoints();L.polyline(line,{color:"#FF6A3D",weight:3,dashArray:"7 8",opacity:.9,interactive:false}).addTo(layRota)}
  const n=rotaEd.pts.length;
  rotaEd.pts.forEach((p,i)=>{if(!ptOk(p))return;all.push([p.lat,p.lon]);
    const bg=i===0?"var(--pine)":i===n-1?"var(--ember)":"#0D1416",k=i===0?"S":i===n-1?"C":i;
    L.marker([p.lat,p.lon],{icon:L.divIcon({className:"",html:`<div class="monpin" style="background:${bg}">${k}</div>`,iconSize:[24,24],iconAnchor:[12,12]}),title:p.nome||"",interactive:false}).addTo(layRota)});
  if(all.length)setTimeout(()=>{if(all.length===1)mapRota.setView(all[0],11);else mapRota.fitBounds(L.latLngBounds(all),{padding:[24,24],maxZoom:14})},20);
}
/* mudou algum ponto: desenha na hora e busca o caminho pelas estradas logo depois */
function renderRotaEd(imediato){
  rotaEd.ok=false;rotaEd.rota=null;rotaEd.legs=[];
  renderRotaPts();desenharRotaPreview();
  const ws=rotaWaypoints();$("rtSalvar").disabled=true;
  if(ws.length<2){rotaStatus(ptOk(rotaEd.pts[0])?"Escolha a chegada pra traçar o caminho.":"Escolha a saída e a chegada pra traçar o caminho.");return}
  if(ws.length>25){rotaStatus("São pontos demais: o caminho aceita até 24 paradas.","");return}
  if(!navigator.onLine){rotaStatus("Sem internet: o traçado pelas estradas precisa de sinal. Os pontos ficam marcados.","",true);return}
  rotaStatus("Traçando o caminho pelas estradas…");
  clearTimeout(rotaT);const seq=++rotaSeq;
  rotaT=setTimeout(async()=>{
    try{const r=await rotaOSRM(ws);if(seq!==rotaSeq||!rotaEd)return;
      if(r.coords.length<2)throw new Error("rota vazia");
      rotaEd.rota=r.coords;rotaEd.legs=r.legs;rotaEd.km=r.km;rotaEd.ok=true;
      renderRotaPts();desenharRotaPreview();$("rtSalvar").disabled=false;
      rotaStatus(`Uns ${fmtKm1(r.km)} km pelas estradas (estimado). Confira no mapa.`,"ok")}
    catch(e){if(seq!==rotaSeq)return;rotaStatus("Não consegui traçar o caminho agora.","",true)}
  },imediato?0:500);
}
/* parada criada pelo trajeto: só é apagada sozinha se ninguém escreveu nada nela */
const paradaVazia=s=>s&&s.daRota&&!(s.fotos&&s.fotos.length)&&!s.obs&&!s.video&&!s.fav;
$("fRota").addEventListener("submit",e=>{
  e.preventDefault();if(!rotaEd||!rotaEd.ok||!rotaEd.rota)return;
  const P=rotaEd.pts.filter(ptOk),novo=!rotaEd.id;
  let t=novo?null:DB.viagens.find(v=>v.id===rotaEd.id);if(!novo&&!t)return;
  if(novo){const ini=$("rtIni").value;if(!ini){$("rtIni").focus();return}
    let fim=$("rtFim").value||ini;const ord=[ini,fim].sort();
    const nome=$("rtNome").value.trim()||`${nomeCurto(P[0].nome)||"Saída"} → ${nomeCurto(P[P.length-1].nome)||"Chegada"}`;
    t={id:uid("v"),nome,inicio:ord[0],fim:ord[1],notas:"",cor:nextColor(),segs:[],kmManual:null,paradas:[],criado:Date.now()};DB.viagens.push(t)}
  const comParadas=$("rtParadas").checked;t.paradas=t.paradas||[];
  /* paradas do meio do caminho */
  const meio=P.slice(1,-1),usadas=new Set();
  for(const p of meio){
    let s=p.paradaId&&t.paradas.find(x=>x.id===p.paradaId);
    if(s){if(s.daRota||s.lat==null){s.lat=p.lat;s.lon=p.lon}if(s.daRota&&p.nome)s.nome=p.nome;usadas.add(s.id);continue}
    if(!comParadas){delete p.paradaId;continue}
    s={id:uid("p"),tipo:"outro",nome:p.nome&&p.nome!=="Buscando o nome…"?p.nome:"",obs:"",data:t.inicio||todayISO(),hora:"",lat:p.lat,lon:p.lon,km:null,fotos:[],video:"",criado:Date.now(),daRota:true};
    t.paradas.push(s);p.paradaId=s.id;usadas.add(s.id);
  }
  /* parada que saiu do caminho: apaga se foi o trajeto que criou e está vazia */
  const antes=(t.rota&&t.rota.pts||[]).map(p=>p.paradaId).filter(Boolean);
  t.paradas=t.paradas.filter(s=>!(antes.includes(s.id)&&!usadas.has(s.id)&&paradaVazia(s)));
  P.forEach(p=>{if(p.paradaId&&!t.paradas.some(s=>s.id===p.paradaId))delete p.paradaId});
  t.segs=[rotaEd.rota];t.kmEstimado=+rotaEd.km.toFixed(1);t.desenhada=true;delete t.segsOriginais;
  t.rota={pts:P.map(p=>({lat:p.lat,lon:p.lon,nome:p.nome==="Buscando o nome…"?"":p.nome||"",...(p.paradaId?{paradaId:p.paradaId}:{})})),volta:rotaEd.volta,paradas:comParadas};
  recomputeStopKm(t);save();closeSheet("shRota");rotaEd=null;
  toast(novo?`Viagem salva: ${fmtKm(gpsKm(t))} km pelas estradas (estimado).`:"Trajeto salvo pelas estradas (estimado).",4500);
  if(novo)openTrip(t.id);else renderTrip();
});
$("shRota").addEventListener("fechou",()=>{rotaSeq++;clearTimeout(rotaT)});
$("novoAntiga").onclick=()=>{closeSheet("shNovo");openRotaSheet(null)};
