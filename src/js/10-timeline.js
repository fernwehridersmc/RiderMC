/* ================= Linha do tempo do Google =================
   Lê o arquivo que o Google exporta da Linha do tempo (Timeline.json do celular Android ou iPhone,
   e também os arquivos antigos do Google Takeout) e monta a viagem com o caminho de um ou mais dias.
   O arquivo é lido aqui no celular: nada é enviado pra lugar nenhum. */

/* coordenada em qualquer um dos jeitos que o Google escreve:
   "-26.2295°, -52.6703°", "geo:-26.2295,-52.6703", {latLng:"..."}, {latitudeE7,longitudeE7}, {latE7,lngE7} */
function tlCoord(v){
  if(v==null)return null;
  let la,lo;
  if(typeof v==="object"){
    if(v.latitudeE7!=null&&v.longitudeE7!=null){la=v.latitudeE7/1e7;lo=v.longitudeE7/1e7}
    else if(v.latE7!=null&&v.lngE7!=null){la=v.latE7/1e7;lo=v.lngE7/1e7}
    else if(v.latitude!=null&&v.longitude!=null){la=+v.latitude;lo=+v.longitude}
    else return tlCoord(v.latLng??v.LatLng??v.point??v.placeLocation??null);
  }else{
    const m=String(v).match(/(-?\d+(?:\.\d+)?)\s*°?\s*,\s*(-?\d+(?:\.\d+)?)/);if(!m)return null;la=+m[1];lo=+m[2];
  }
  if(!isFinite(la)||!isFinite(lo)||Math.abs(la)>90||Math.abs(lo)>180||(la===0&&lo===0))return null;
  return[la,lo];
}
function tlTempo(v){
  if(v==null||v==="")return null;
  if(typeof v==="number")return isFinite(v)?(v<1e11?v*1000:v):null;
  if(/^\d{10,}$/.test(v)){const n=+v;return n<1e11?n*1000:n}
  const t=Date.parse(v);return isFinite(t)?t:null;
}
/* junta todos os pontos com hora que o arquivo tiver.
   alt: só a altitude que veio do GPS (a do wi-fi não é confiável) */
function tlPontos(j){
  const P=[];P.ativ=[];
  const tipo=(x,ini,fim)=>{if(!x||ini==null||fim==null||fim<=ini)return;const t=String(x).toUpperCase();
    const v=/MOTORCYCL/.test(t)?"moto":/PASSENGER|VEHICLE|CAR|DRIVING|TAXI|BUS/.test(t)?"carro":/WALK|RUN|FOOT|CYCL|BIKE/.test(t)?"pe":null;if(v)P.ativ.push({ini,fim,v})};
  const add=(c,t,alt,acc)=>{c=tlCoord(c);t=tlTempo(t);if(!c||t==null)return;
    P.push({la:c[0],lo:c[1],t,ele:(alt!=null&&isFinite(+alt))?+alt:null,acc:(acc!=null&&isFinite(+acc))?+acc:null})};
  /* formato novo: o arquivo que o celular exporta (Android: objeto com semanticSegments; iPhone: uma lista) */
  const seg=s=>{if(!s||typeof s!=="object")return;
    const ini=tlTempo(s.startTime),fim=tlTempo(s.endTime);
    if(Array.isArray(s.timelinePath))for(const p of s.timelinePath){if(!p)continue;
      let t=p.time??null;
      if(t==null&&p.durationMinutesOffsetFromStartTime!=null&&ini!=null)t=ini+(+p.durationMinutesOffsetFromStartTime)*60000;
      add(p.point,t)}
    if(s.activity){add(s.activity.start,ini);add(s.activity.end,fim);tipo((s.activity.topCandidate||{}).type,ini,fim)}
    if(s.visit){const loc=(s.visit.topCandidate||{}).placeLocation;add(loc,ini);add(loc,fim)}
  };
  if(Array.isArray(j))j.forEach(seg);
  else if(j&&typeof j==="object"){
    if(Array.isArray(j.semanticSegments))j.semanticSegments.forEach(seg);
    if(Array.isArray(j.rawSignals))for(const r of j.rawSignals){const p=r&&r.position;if(!p)continue;
      add(p.LatLng??p.latLng,p.timestamp,/gps/i.test(p.source||"")?p.altitudeMeters:null,p.accuracyMeters)}
    /* Takeout antigo: Records.json (todos os pontos) */
    if(Array.isArray(j.locations))for(const l of j.locations){if(!l)continue;
      add(l,l.timestamp??l.timestampMs,(l.accuracy!=null&&l.accuracy<=50)?l.altitude:null,l.accuracy)}
    /* Takeout antigo: um arquivo por mês (2023_JUNE.json) */
    if(Array.isArray(j.timelineObjects))for(const o of j.timelineObjects){if(!o)continue;
      const a=o.activitySegment,v=o.placeVisit;
      if(a){const d=a.duration||{};const ini=tlTempo(d.startTimestamp??d.startTimestampMs),fim=tlTempo(d.endTimestamp??d.endTimestampMs);
        add(a.startLocation,ini);add(a.endLocation,fim);tipo(a.activityType,ini,fim);
        const raw=(a.simplifiedRawPath&&a.simplifiedRawPath.points)||[];
        raw.forEach(p=>add(p,p.timestamp??p.timestampMs));
        if(!raw.length&&ini!=null&&fim!=null){const w=(a.waypointPath&&a.waypointPath.waypoints)||[];
          w.forEach((p,i)=>add(p,ini+(fim-ini)*(i+1)/(w.length+1)))}}
      if(v){const d=v.duration||{};add(v.location,d.startTimestamp??d.startTimestampMs);add(v.location,d.endTimestamp??d.endTimestampMs)}
    }
  }
  return P;
}
/* tira o que atrapalha: sinal de wi-fi muito impreciso, ponto repetido e o ponto que "pula" longe e volta */
function tlLimpar(P){
  P=P.filter(p=>p.acc==null||p.acc<=200).sort((a,b)=>a.t-b.t);
  const u=[];
  for(const p of P){const q=u[u.length-1];
    if(q&&p.t-q.t<1000&&hav([q.la,q.lo],[p.la,p.lo])<0.05){if(q.ele==null&&p.ele!=null)q.ele=p.ele;continue}
    u.push(p)}
  const vel=(a,b)=>{const h=Math.abs(b.t-a.t)/3.6e6,d=hav([a.la,a.lo],[b.la,b.lo]);return h>0?d/h:(d>0.3?1e9:0)};
  const out=[];
  for(let i=0;i<u.length;i++){const p=u[i],a=out[out.length-1],b=u[i+1];
    if(a&&b&&vel(a,p)>200&&vel(p,b)>200&&hav([a.la,a.lo],[p.la,p.lo])>1)continue;
    out.push(p)}
  return out;
}
/* parado no mesmo lugar o sinal treme uns metros: só conta quando andou 80 m ou mais */
function tlFiltrar(pts,minKm=0.08){const out=[];let l=null;
  for(const p of pts){if(!l||hav([l.la,l.lo],[p.la,p.lo])>=minKm){out.push(p);l=p}}
  const z=pts[pts.length-1];if(z&&out[out.length-1]!==z&&out.length)out[out.length-1]=z;
  return out}
const tlKm=pts=>{const f=tlFiltrar(pts);let k=0;for(let i=1;i<f.length;i++)k+=hav([f[i-1].la,f[i-1].lo],[f[i].la,f[i].lo]);return k};
/* hora de sair e de chegar: corta o tempo parado em casa (ou no hotel) antes e depois */
function tlRecorte(pts){
  const a=pts[0],z=pts[pts.length-1];let i=0,k=pts.length-1;
  while(i<pts.length-1&&hav([a.la,a.lo],[pts[i+1].la,pts[i+1].lo])<1)i++;
  while(k>0&&hav([z.la,z.lo],[pts[k-1].la,pts[k-1].lo])<1)k--;
  if(i>=k)return[a.t,z.t];
  return[pts[i].t,pts[k].t];
}
function tlDias(P){
  const m=new Map();
  for(const p of P){const d=localISO(new Date(p.t));let g=m.get(d);if(!g){g={dia:d,pts:[]};m.set(d,g)}g.pts.push(p)}
  const out=[...m.values()];
  for(const g of out){g.km=tlKm(g.pts);const r=tlRecorte(g.pts);g.de=r[0];g.ate=r[1]}
  return out.sort((a,b)=>b.dia.localeCompare(a.dia));
}
/* pontos de cada dia escolhido, entre a saída e a chegada, já no formato do GPX */
function tlTrajeto(sel){
  const raw=[];
  for(const g of sel){const pts=g.pts.filter(p=>p.t>=g.de&&p.t<=g.ate);if(pts.length<2)continue;
    const f=tlFiltrar(pts);if(f.length>1)raw.push(f.map(p=>({la:p.la,lo:p.lo,ele:p.ele,t:p.t})))}
  return raw;
}

/* o Google guarda um ponto a cada poucos minutos: ligados em linha reta, cortam as curvas.
   Aqui o app pede ao OSRM (o mesmo de "Refazer pela estrada") o caminho pelas estradas passando pelos pontos.
   Se um pedaço não der certo (sem rota ou desvio estranho), fica o original. */
async function tlPelaEstrada(segs){
  const out=[];let feitos=0,falhas=0,km=0;
  for(const s of segs){
    const wi=[0];for(let i=1;i<s.length;i++)if(hav(s[wi[wi.length-1]],s[i])>=1.5)wi.push(i);
    if(wi[wi.length-1]!==s.length-1)wi.push(s.length-1);
    if(wi.length<2){out.push(s);continue}
    let novo=[];const junta=r=>{novo=novo.length?novo.concat(r.slice(1)):r.slice()};
    for(let i=0;i<wi.length-1;i+=40){const j=Math.min(i+40,wi.length-1);const parte=wi.slice(i,j+1).map(k=>s[k]);const orig=s.slice(wi[i],wi[j]+1);
      try{const r=await rotaEstrada(parte);const kr=segKm(r);if(r.length<2||kr>segKm(orig)*1.6+3)throw 0;junta(r);feitos++;km+=kr}
      catch(e){falhas++;junta(orig)}}
    out.push(novo);
  }
  return{segs:out,feitos,falhas,km};
}
const medPasso=segs=>{const d=[];segs.forEach(s=>{for(let i=1;i<s.length;i++)d.push(hav(s[i-1],s[i]))});d.sort((a,b)=>a-b);return d.length?d[Math.floor(d.length/2)]:0};

/* ---------- tela ---------- */
const TL={dias:[],sel:new Set(),ano:"",curtos:false,map:null,layer:null};
const DOW=["dom","seg","ter","qua","qui","sex","sáb"];
const hm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
const tlDiaTxt=d=>`${DOW[new Date(d+"T12:00").getDay()]}, ${fmtData(d)}`;
const tlDia=d=>TL.dias.find(g=>g.dia===d);
function tlViagemNoDia(d){return DB.viagens.find(v=>!v.planejada&&v.inicio&&v.inicio<=d&&(v.fim||v.inicio)>=d)}
function tlPasso(n){$("lnPasso1").hidden=n!==1;$("lnPasso2").hidden=n!==2;$("lnForm").hidden=n!==3;const p=$("shLinha").querySelector(".panel");if(p)p.scrollTop=0}
function abrirLinhaDoTempo(){
  closeSheet("shNovo");
  if(TL.dias.length){tlPasso(2);renderTlDias()}else tlPasso(1);
  $("lnErro").hidden=true;openSheet("shLinha");
}
async function lerArquivosTl(files){
  const btn=$("lnFileLbl");btn.classList.add("busy");$("lnFileTxt").textContent="Lendo o arquivo…";$("lnErro").hidden=true;
  await new Promise(r=>setTimeout(r,60));
  try{
    let P=[],ativ=[];
    for(const f of files){let j;
      try{j=JSON.parse(await f.text())}catch(e){throw new Error(`"${f.name}" não é o arquivo da Linha do tempo (não abriu como JSON).`)}
      const q=tlPontos(j);ativ=ativ.concat(q.ativ||[]);P=P.concat(q);j=null}
    P=tlLimpar(P);TL.ativ=ativ;
    if(P.length<2)throw new Error("Não achei nenhum caminho com hora nesse arquivo. Confira se é o Timeline.json exportado do Google Maps.");
    TL.dias=tlDias(P);TL.sel=new Set();
    const anos=[...new Set(TL.dias.map(g=>g.dia.slice(0,4)))];TL.ano=anos[0];TL.curtos=false;
    $("lnResumo").textContent=`${plural(TL.dias.length,"dia","dias")} no arquivo, de ${fmtData(TL.dias[TL.dias.length-1].dia)} a ${fmtData(TL.dias[0].dia)}. Toque no dia da viagem.`;
    tlPasso(2);renderTlDias();
  }catch(e){$("lnErro").textContent=e.message||"Não consegui ler esse arquivo.";$("lnErro").hidden=false}
  finally{btn.classList.remove("busy");$("lnFileTxt").textContent="Escolher o arquivo Timeline.json"}
}
function renderTlDias(){
  const anos=[...new Set(TL.dias.map(g=>g.dia.slice(0,4)))];
  $("lnAnos").innerHTML=anos.map(a=>`<button type="button" class="chip" aria-pressed="${a===TL.ano}" data-la="${a}">${a}</button>`).join("")+
    `<button type="button" class="chip" aria-pressed="${TL.curtos}" id="lnCurtos">Dias com pouco km</button>`;
  $("lnAnos").querySelectorAll("[data-la]").forEach(b=>b.onclick=()=>{TL.ano=b.dataset.la;renderTlDias()});
  $("lnCurtos").onclick=()=>{TL.curtos=!TL.curtos;renderTlDias()};
  const lista=TL.dias.filter(g=>g.dia.startsWith(TL.ano)&&(TL.curtos?g.km>=1:g.km>=20));
  $("lnDias").innerHTML=lista.length?lista.map(g=>{const v=tlViagemNoDia(g.dia),carro=tlEhCarro(g.dia),gg=tlGoogleAchou(g);
    return`<button type="button" class="alert${carro?" lncarro":""}" data-ld="${g.dia}"><span class="grow"><b>${tlDiaTxt(g.dia)} · ${fmtKm(g.km)} km</b><small>${hm(g.de)} às ${hm(g.ate)}${v?` · já tem a viagem "${esc(v.nome)}"`:""}${!carro&&!v&&gg==="moto"?" · o Google achou que foi de moto":""}</small></span>${carro?`<span class="badge none">De carro</span>`:v?`<span class="badge ok">De moto</span>`:""}<span class="chev">${ic("chev",18)}</span></button>`}).join(""):
    `<div class="empty"><b>Nenhum dia de estrada em ${esc(TL.ano)}</b>${TL.curtos?"O Google não guardou caminho nesse ano.":"Toque em \"Dias com pouco km\" pra ver os dias com trajetos curtos."}</div>`;
  $("lnDias").querySelectorAll("[data-ld]").forEach(b=>b.onclick=()=>{TL.sel=new Set([b.dataset.ld]);tlAbrirForm()});
}
/* o que o Google achou do dia: de moto, de carro ou nada (ele quase sempre chama a moto de carro) */
function tlGoogleAchou(g){const t={};for(const a of TL.ativ||[]){if(localISO(new Date(a.ini))!==g.dia)continue;t[a.v]=(t[a.v]||0)+(a.fim-a.ini)}
  const m=(t.moto||0),c=(t.carro||0);if(!m&&!c)return null;return m>=c?"moto":"carro"}
const tlDiasCarro=()=>(DB.perfil.diasCarro=Array.isArray(DB.perfil.diasCarro)?DB.perfil.diasCarro:[]);
const tlEhCarro=d=>tlDiasCarro().includes(d);
function tlVeiculo(v){TL.veiculo=v;$("lnVeic").querySelectorAll("[data-vc]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.vc===v));
  const carro=v==="carro";["lnNome","lnDe","lnAte","lnEstrada","lnDestino"].forEach(id=>{const l=$(id).closest("label");if(l)l.hidden=carro});
  $("lnCarroInfo").hidden=!carro;$("lnCriar").textContent=carro?"Foi de carro: não contar":"Criar viagem"}
function tlMarcarCarro(){const sel=tlSelecionados();const ds=tlDiasCarro();sel.forEach(g=>{if(!ds.includes(g.dia))ds.push(g.dia)});save();
  toast(sel.length>1?"Dias marcados como carro: não entram na moto.":"Dia marcado como carro: não entra na moto.");tlPasso(2);renderTlDias()}
function tlSelecionados(){return[...TL.sel].sort().map(tlDia).filter(Boolean)}
function tlAbrirForm(){
  const sel=tlSelecionados();if(!sel.length)return;
  const v=tlViagemNoDia(sel[0].dia);
  $("lnNome").value=v&&!(v.segs&&v.segs.length)?v.nome:`Viagem de ${fmtData(sel[0].dia)}`;
  tlPasso(3);tlVeiculo(tlEhCarro(sel[0].dia)?"carro":"moto");tlAtualizarForm(true);
}
/* dias vizinhos com caminho, pra viagem de mais de um dia */
function tlVizinhos(){
  const sel=tlSelecionados();const a=new Date(sel[0].dia+"T12:00"),z=new Date(sel[sel.length-1].dia+"T12:00");
  const out=[];for(let k=-3;k<=3+Math.round((z-a)/864e5);k++){const d=new Date(a);d.setDate(d.getDate()+k);const iso=localISO(d);const g=tlDia(iso);if(g&&g.km>=1)out.push(g)}
  return out;
}
function tlAtualizarForm(novo){
  const sel=tlSelecionados();if(!sel.length){tlPasso(2);renderTlDias();return}
  const f=sel[0],l=sel[sel.length-1];
  if(novo){$("lnDe").value=hm(f.de);$("lnAte").value=hm(l.ate);TL.estradaAuto=true}
  $("lnDiasSel").innerHTML=tlVizinhos().map(g=>`<button type="button" class="chip" aria-pressed="${TL.sel.has(g.dia)}" data-lv="${g.dia}">${tlDiaTxt(g.dia)} · ${fmtKm(g.km)} km</button>`).join("");
  $("lnDiasSel").querySelectorAll("[data-lv]").forEach(b=>b.onclick=()=>{const d=b.dataset.lv;
    if(TL.sel.has(d)){if(TL.sel.size>1)TL.sel.delete(d)}else TL.sel.add(d);
    /* dias no meio entram junto (a viagem é seguida) */
    const ds=[...TL.sel].sort();const a=new Date(ds[0]+"T12:00"),z=new Date(ds[ds.length-1]+"T12:00");
    for(let x=new Date(a);x<=z;x.setDate(x.getDate()+1)){const iso=localISO(x);if(tlDia(iso))TL.sel.add(iso)}
    tlAtualizarForm(true)});
  /* onde colocar: viagem nova ou uma que já existe nesses dias / sem trajeto */
  const d0=f.dia,d1=l.dia;
  const alvo=DB.viagens.filter(v=>!v.planejada&&((v.inicio&&v.inicio<=d1&&(v.fim||v.inicio)>=d0)||!(v.segs&&v.segs.length)))
    .sort((a,b)=>(b.inicio||"").localeCompare(a.inicio||"")).slice(0,15);
  const atual=$("lnDestino").value;
  $("lnDestino").innerHTML=`<option value="">Nova viagem</option>`+alvo.map(v=>`<option value="${v.id}">${esc(v.nome)}${v.inicio?` (${fmtPeriodo(v.inicio,v.fim)})`:""}${!(v.segs&&v.segs.length)?" · sem trajeto":v.desenhada?" · troca o traçado estimado":" · somar ao trajeto"}</option>`).join("");
  const noDia=alvo.find(v=>!(v.segs&&v.segs.length)&&v.inicio&&v.inicio<=d1&&(v.fim||v.inicio)>=d0);
  $("lnDestino").value=novo?(noDia?noDia.id:""):(alvo.some(v=>v.id===atual)?atual:"");
  tlAplicarHoras();tlPreview();
}
/* as horas de saída e chegada valem pro primeiro e pro último dia */
function tlAplicarHoras(){
  const sel=tlSelecionados();
  sel.forEach(g=>{const r=tlRecorte(g.pts);g.de=g.pts[0].t;g.ate=g.pts[g.pts.length-1].t;if(sel.length===1){g.de=r[0];g.ate=r[1]}
    else{if(g===sel[sel.length-1])g.de=g.pts[0].t;if(g===sel[0])g.ate=g.pts[g.pts.length-1].t}});
  const em=(g,hhmm)=>{const[h,m]=(hhmm||"").split(":").map(Number);if(!isFinite(h))return null;const d=new Date(g.dia+"T00:00");d.setHours(h,m||0,0,0);return d.getTime()};
  const a=em(sel[0],$("lnDe").value),z=em(sel[sel.length-1],$("lnAte").value);
  if(a!=null)sel[0].de=a;if(z!=null)sel[sel.length-1].ate=z+59999;
}
function tlPreview(){
  const sel=tlSelecionados();const raw=tlTrajeto(sel);
  const segs=raw.map(s=>s.map(p=>[p.la,p.lo]));const km=segs.reduce((a,s)=>a+segKm(s),0);
  const pts=raw.reduce((a,s)=>a+s.length,0);
  $("lnInfo").textContent=pts>1?`${fmtKm(km)} km · ${plural(pts,"ponto","pontos")} do Google${sel.length>1?` · ${plural(sel.length,"dia","dias")}`:""}`:"Nesse horário não tem caminho. Ajuste a saída e a chegada.";
  $("lnCriar").disabled=pts<2;
  if(TL.estradaAuto){const mp=medPasso(segs);$("lnEstrada").checked=mp>=0.8;$("lnEstradaHint").textContent=mp>=0.8?`Nesse dia o Google guardou um ponto a cada ${fmtN(mp,1)} km, mais ou menos: em linha reta o caminho corta as curvas.`:"Nesse dia o Google guardou bastante ponto: o caminho já segue as estradas."}
  const el=$("lnMapa");
  if(typeof L==="undefined")return;
  if(!TL.map){TL.map=mkMap(el);TL.layer=L.layerGroup().addTo(TL.map)}
  setTimeout(()=>{TL.map.invalidateSize();TL.layer.clearLayers();
    const ok=segs.filter(s=>s.length>1);if(!ok.length)return;
    drawRoute(TL.layer,ok,"#FF6A3D",{w:4});
    L.marker(ok[0][0],{icon:endIcon(true),interactive:false}).addTo(TL.layer);
    const u=ok[ok.length-1];L.marker(u[u.length-1],{icon:endIcon(false),interactive:false}).addTo(TL.layer);
    TL.map.fitBounds(L.latLngBounds(ok.flat()).pad(0.12))},60);
}
async function tlCriar(e){
  e.preventDefault();
  if(TL.veiculo==="carro"){tlMarcarCarro();return}
  const sel=tlSelecionados();
  {const ds=tlDiasCarro();const n=ds.length;DB.perfil.diasCarro=ds.filter(d=>!sel.some(g=>g.dia===d));if(DB.perfil.diasCarro.length!==n)save()}tlAplicarHoras();const raw=tlTrajeto(sel);
  if(!raw.length){toast("Nesse horário não tem caminho. Ajuste a saída e a chegada.");return}
  let segs=raw.map(s=>simplify(s.map(q=>[q.la,q.lo])).map(q=>[+q[0].toFixed(5),+q[1].toFixed(5)]));
  let est=null;
  if($("lnEstrada").checked){
    if(!navigator.onLine)toast("Sem internet: a viagem fica com o caminho do Google. Depois dá pra refazer pela estrada.",5000);
    else{const b=$("lnCriar");b.disabled=true;b.textContent="Buscando as estradas…";
      try{est=await tlPelaEstrada(segs)}finally{b.disabled=false;b.textContent="Criar viagem"}
      if(!est.feitos){toast("Não consegui buscar as estradas agora: a viagem fica com o caminho do Google.",5000);est=null}}
  }
  const original=segs;if(est)segs=est.segs;
  const stats=gpxStats(raw);const ts=raw.flat().map(p=>p.t);
  const ini=localISO(new Date(Math.min(...ts))),fim=localISO(new Date(Math.max(...ts)));
  const nome=$("lnNome").value.trim()||`Viagem de ${fmtData(ini)}`;
  let t=DB.viagens.find(v=>v.id===$("lnDestino").value);
  const antes=t&&!(!(t.segs&&t.segs.length)||t.desenhada)?t.segs:[];
  if(t){
    if(!(t.segs&&t.segs.length)||t.desenhada){t.segs=segs;t.gpx=[stats];delete t.segsOriginais;delete t.kmEstimado;delete t.desenhada}
    else{t.segs=t.segs.concat(segs);t.gpx=(t.gpx||[]).concat([stats])}
    const ds=[t.inicio,t.fim,ini,fim].filter(Boolean).sort();t.inicio=ds[0];t.fim=ds[ds.length-1];
    if(nome)t.nome=nome;t.linhaDoTempo=true;recomputeStopKm(t);
  }else{
    t={id:uid("v"),nome,inicio:ini,fim,notas:"",cor:nextColor(),segs,gpx:[stats],kmManual:null,paradas:[],criado:Date.now(),linhaDoTempo:true};
    DB.viagens.push(t);
  }
  /* encaixado nas estradas: marcado como estimado, e o botão Desfazer volta ao caminho do Google */
  if(est){t.segsOriginais=JSON.parse(JSON.stringify(antes.concat(original)));t.kmEstimado=+(((t.kmEstimado||0)+est.km)).toFixed(1);recomputeStopKm(t)}
  save();closeSheet("shLinha");
  toast(`Viagem pronta: ${fmtKm(tripKm(t))} km pela Linha do tempo do Google${est?" (caminho pelas estradas)":""}`,4500);
  openTrip(t.id);celebrar();
}
$("novoLinha").onclick=abrirLinhaDoTempo;
$("lnFile").addEventListener("change",async e=>{const files=[...e.target.files];e.target.value="";if(files.length)await lerArquivosTl(files)});
$("lnOutroArq").onclick=()=>{TL.dias=[];TL.sel=new Set();tlPasso(1)};
$("lnVoltar").onclick=()=>{tlPasso(2);renderTlDias()};
["lnDe","lnAte"].forEach(id=>$(id).addEventListener("change",()=>{tlAplicarHoras();tlPreview()}));
$("lnForm").addEventListener("submit",tlCriar);
$("lnVeic").querySelectorAll("[data-vc]").forEach(b=>b.onclick=()=>tlVeiculo(b.dataset.vc));
$("lnEstrada").addEventListener("change",()=>{TL.estradaAuto=false});
