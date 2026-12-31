/* ================= gravação do trajeto (app Android) =================
   O estado fica no IndexedDB a cada 10 s; o id do "vigia" do GPS também,
   pra que, se o Android recarregar o app, o vigia antigo seja desligado e a gravação continue sozinha.
   Desde a versão 2.1 o próprio serviço de GPS guarda cada ponto num arquivo do aparelho (patch_gps.py):
   se o Android derrubar a tela do app com a tela apagada, os pontos não se perdem e voltam quando o app abre. */
let REC=null,watchId=null,recMap=null,recLine=null,recDot=null,recSavedAt=0,recTimer=null,lastFix=null,autAvisou=false;
async function recLoad(){try{REC=await kvGet("rec")}catch(e){REC=null}
  if(!REC){try{REC=JSON.parse(localStorage.getItem(OLD_REC)||"null")}catch(e){REC=null}}
  if(REC&&!REC.ativo)REC=null;if(REC){REC.paradas=REC.paradas||[];REC.pts=REC.pts||[];REC.gastoIds=REC.gastoIds||[];REC.ckIds=REC.ckIds||[]}}
function recSave(force){const now=Date.now();if(!force&&now-recSavedAt<10000)return;recSavedAt=now;
  const snap=REC?JSON.parse(JSON.stringify(REC)):null;
  (snap?kvPut("rec",snap):kvDel("rec")).catch(()=>{try{if(snap)localStorage.setItem(OLD_REC,JSON.stringify(snap));else localStorage.removeItem(OLD_REC)}catch(e){toast("A memória do app encheu: finalize a gravação pra não perder.")}})}
function recClear(){REC=null;lastFix=null;kvDel("rec").catch(()=>{});try{localStorage.removeItem(OLD_REC)}catch(e){}}
/* ---- pontos guardados pelo serviço de GPS (não dependem da tela do app estar viva) ---- */
function parseTrajetoCSV(csv){const out=[];for(const ln of String(csv||"").split("\n")){const c=ln.split(",");if(c.length<4)continue;
  const la=+c[0],lo=+c[1],t=+c[3];if(!c[0]||!c[1]||!isFinite(la)||!isFinite(lo)||!isFinite(t)||t<=0)continue;
  const alt=c[2]?+c[2]:NaN,acc=c[4]?+c[4]:NaN;out.push([la,lo,isFinite(alt)?alt:null,t,isFinite(acc)?acc:null])}return out}
async function lerTrajetoNativo(){if(!(NATIVE&&BG))return[];try{const r=await BG.fernwehLerTrajeto();return parseTrajetoCSV(r&&r.csv)}catch(e){return[]}}
async function limparTrajetoNativo(){if(!(NATIVE&&BG))return;try{await BG.fernwehLimparTrajeto()}catch(e){}}
/* junta os pontos sem repetir e passa as mesmas regras de sempre: precisão até 60 m, nada acima de 250 km/h;
   parado, fica 1 ponto a cada 30 s (prova que a gravação estava viva). Devolve null se não houver ponto novo. */
function juntarPontos(base,novos,inicio){
  const vistos=new Set(base.map(p=>p[3]));
  const extra=novos.filter(p=>!vistos.has(p[3])&&p[3]>=inicio-60000&&(p[4]==null||p[4]<=60));
  if(!extra.length)return null;
  const cand=base.concat(extra).sort((a,b)=>a[3]-b[3]);
  const pts=[];let km=0;
  for(const p of cand){const last=pts[pts.length-1];
    if(last){const d=hav(last,p),dt=(p[3]-last[3])/1000;if(dt<=0)continue;if(d/dt*3600>250)continue;if(d*1000<10&&dt<30)continue;if(dt<=10800)km+=d}
    pts.push([p[0],p[1],p[2],p[3]])}
  return{pts,km};
}
let recSyncando=false;
async function recSync(){
  if(!REC||!REC.ativo||recSyncando)return 0;recSyncando=true;
  try{const novos=await lerTrajetoNativo();if(!novos.length||!REC)return 0;
    const j=juntarPontos(REC.pts,novos,REC.inicio);if(!j)return 0;
    const ganho=j.pts.length-REC.pts.length;REC.pts=j.pts;REC.km=j.km;recSave(true);return Math.max(0,ganho)}
  finally{recSyncando=false}
}
/* pedaços sem gravar: mais de 3 min sem ponto e mais de 1 km em linha reta */
function buracos(pts){const out=[];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dt=(b[3]-a[3])/1000,d=hav(a,b);if(dt>180&&d>1)out.push({de:a[3],ate:b[3],km:d})}return out}
const hhmm=t=>new Date(t).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
/* aviso de segurança: se o GPS parar de chegar por 12 min, o celular mostra uma notificação (vale mesmo com o app fechado) */
const AVISO_ID=7351;let avisoEm=0;
function armarAviso(){if(!LNOT||!REC||!REC.ativo)return;const now=Date.now();if(now-avisoEm<60000)return;avisoEm=now;
  try{LNOT.schedule({notifications:[{id:AVISO_ID,title:"A gravação da viagem pode ter parado",body:"Faz 12 minutos que o GPS não chega no app. Toque pra abrir o Fernweh Viagens e conferir.",smallIcon:"ic_tracking",schedule:{at:new Date(now+12*60000),allowWhileIdle:true}}]}).catch(()=>{})}catch(e){}}
function desarmarAviso(){avisoEm=0;try{if(LNOT)LNOT.cancel({notifications:[{id:AVISO_ID}]}).catch(()=>{})}catch(e){}}
/* economia de bateria: é o que mais derruba a gravação */
async function renderBateria(){
  const txt=$("recBatTxt"),btn=$("recBatBtn");if(!txt||!btn)return;btn.hidden=true;
  if(!(NATIVE&&BG))return;
  try{const r=await BG.fernwehBateria();
    if(r&&r.liberada){txt.innerHTML="<b>✓ Bateria liberada.</b> O Android não vai pausar a gravação pra economizar.";}
    else{txt.innerHTML="<b>⚠ A economia de bateria está ligada pro app.</b> Ela é o que mais faz o celular parar a gravação com a tela apagada.";btn.hidden=false}}
  catch(e){/* app antigo, sem o botão: fica o texto fixo */}
}
function hms(ms){const s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),ss=s%60;return h?`${h}:${String(m).padStart(2,"0")}:${String(ss).padStart(2,"0")}`:`${m}:${String(ss).padStart(2,"0")}`}
function renderRec(){
  $("apkBox").hidden=NATIVE;$("recTips").hidden=!NATIVE;
  const on=!!(REC&&REC.ativo&&watchId!=null),lost=!!(REC&&REC.ativo&&watchId==null);
  $("recIdle").hidden=!!REC;$("recOn").hidden=!on;$("recLost").hidden=!lost;
  $("recEndBtn").textContent="Finalizar viagem";$("recDiscard").textContent="Descartar gravação";recEndArm=false;recDiscArm=false;
  $("recStartBtn").disabled=false;
  if(lost){const last=REC.pts[REC.pts.length-1];$("recLostTxt").textContent=(NATIVE?"O celular fechou o app no meio da gravação. ":"Esta gravação foi feita no app Android. ")+`Ficaram ${fmtKm1(REC.km||0)} km gravados${last?" até "+new Date(last[3]).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}):""}.`;$("recResume").hidden=!NATIVE}
  if(on){
    if(!recMap){recMap=mkMap($("mapRec"));recLine=L.polyline([],{color:"#FF6A3D",weight:6}).addTo(recMap);recDot=L.circleMarker(casa(),{radius:9,color:"#fff",weight:3,fillColor:"#FF6A3D",fillOpacity:1})}
    setTimeout(()=>recMap.invalidateSize(),0);
    recLine.setLatLngs(REC.pts.map(p=>[p[0],p[1]]));
    if(REC.pts.length){const l=REC.pts[REC.pts.length-1];recDot.setLatLng([l[0],l[1]]).addTo(recMap);recMap.setView([l[0],l[1]],Math.max(recMap.getZoom(),14))}
    updateRecLive();
  }
  const gb=$("recGapBox");if(gb){const bs=on?buracos(REC.pts):[];gb.hidden=!bs.length;
    if(bs.length){const km=bs.reduce((a,b)=>a+b.km,0);$("recGapTxt").textContent=(bs.length===1?`Entre ${hhmm(bs[0].de)} e ${hhmm(bs[0].ate)} o celular parou o GPS`:`Em ${bs.length} momentos o celular parou o GPS`)+` (${fmtKm1(km)} km em linha reta). Esse pedaço fica reto no mapa; depois de finalizar, dá pra refazer pela estrada na tela da viagem.`}}
  if(!REC)renderBateria();
  updateDots();
}
function updateRecLive(){
  if(!REC)return;
  $("recKm").textContent=fmtKm1(REC.km||0);$("recNStops").textContent=REC.paradas.length+(REC.ckIds||[]).length;
  $("recTime").textContent=hms(Date.now()-REC.inicio);
  $("recVel").textContent=lastFix&&lastFix.v!=null&&Date.now()-lastFix.t<30000?fmtN(lastFix.v,0):"–";
  const aut=autonomia();const desde=REC.kmFuel!=null?(REC.km||0)-REC.kmFuel:null;
  $("recAuto").textContent=desde!=null?fmtKm(desde)+(aut?"/"+fmtKm(aut):""):"–";
  $("recAuto").style.color=aut&&desde!=null&&desde>aut*0.8?"#FF6B7C":"";
  if(aut&&desde!=null&&desde>aut*0.8&&!autAvisou){autAvisou=true;toast(`Atenção: já são ${fmtKm(desde)} km desde o último abastecimento. Procure um posto.`,6000)}
  const velho=lastFix&&Date.now()-lastFix.t>90000;
  $("recGps").textContent=lastFix?(velho?`Sem sinal do GPS desde ${new Date(lastFix.t).toLocaleTimeString("pt-BR")}. Confira se a localização está ligada.`:`Último sinal ${new Date(lastFix.t).toLocaleTimeString("pt-BR")} · precisão ${lastFix.acc!=null?Math.round(lastFix.acc)+" m":"?"}`):"Esperando sinal do GPS… (pode levar 1 minuto)";
  $("recGps").style.color=velho?"#FF6B7C":"";
  updateDots();
}
function onFix(l){
  if(!REC||!REC.ativo)return;
  const t=l.time||Date.now();
  lastFix={t:Date.now(),v:l.speed!=null?l.speed*3.6:null,acc:l.accuracy,lat:l.latitude,lon:l.longitude};
  if(l.accuracy!=null&&l.accuracy>60){updateRecLive();return}
  const p=[+l.latitude.toFixed(6),+l.longitude.toFixed(6),l.altitude!=null?Math.round(l.altitude):null,t];
  const last=REC.pts[REC.pts.length-1];
  armarAviso();
  if(last){const d=hav(last,p),dt=(p[3]-last[3])/1000;if(dt<=0)return;if(d/dt*3600>250)return;if(d*1000<10&&dt<30){updateRecLive();return}if(dt<=10800)REC.km=(REC.km||0)+d}
  REC.pts.push(p);recSave(false);
  if(recLine&&screen==="gravar"){recLine.addLatLng([p[0],p[1]]);recDot.setLatLng([p[0],p[1]]).addTo(recMap);if(!recMap.getBounds().pad(-0.15).contains([p[0],p[1]]))recMap.panTo([p[0],p[1]])}
  updateRecLive();
}
async function addWatch(){
  watchId=await BG.addWatcher({backgroundTitle:"Gravando a viagem",backgroundMessage:"O Fernweh Viagens está gravando o trajeto. Toque pra abrir.",requestPermissions:true,stale:false,distanceFilter:0},
    (loc,err)=>{if(err){if(/service not running/i.test(err.message||"")){setTimeout(()=>{if(REC&&REC.ativo)addWatch().catch(()=>{})},1500);return}if(err.code==="NOT_AUTHORIZED"){toast("O app precisa da localização. Abrindo as configurações…");setTimeout(()=>BG.openSettings(),1500)}return}if(loc)onFix(loc)});
  if(REC){REC.watchId=watchId;recSave(true)}
  armarAviso();
  clearInterval(recTimer);recTimer=setInterval(()=>{if(screen==="gravar"&&REC)updateRecLive();else updateDots()},1000);
}
async function startRec(){
  if(!BG){toast(NATIVE?"O GPS do app não carregou. Instale a versão mais nova pelo link.":"A gravação funciona no app Android. Baixe pelo botão abaixo.");return}
  $("recStartBtn").disabled=true;
  try{if(LNOT){const pm=await LNOT.checkPermissions();if(pm.display!=="granted")await LNOT.requestPermissions()}}catch(e){}
  await limparTrajetoNativo();
  REC={ativo:true,inicio:Date.now(),pts:[],paradas:[],km:0,gastoIds:[],ckIds:[],kmFuel:null,watchId:null};lastFix=null;autAvisou=false;recSave(true);
  try{await addWatch();toast("Gravando! Pode apagar a tela e abrir o Waze.")}catch(e){toast("Não consegui ligar o GPS: "+(e.message||e));recClear();watchId=null}
  renderRec();
}
/* o Android recarregou o app durante a gravação: desliga o vigia antigo e volta a gravar */
async function autoResume(){
  if(!(NATIVE&&BG&&REC&&REC.ativo))return;
  const ganho=await recSync();
  if(REC.watchId!=null){try{await BG.removeWatcher({id:REC.watchId})}catch(e){}}
  /* o serviço de GPS pode demorar um instante pra ficar pronto quando o app abre: tenta de novo */
  for(let i=0;i<3&&watchId==null;i++){try{await addWatch()}catch(e){await new Promise(r=>setTimeout(r,1500))}}
  toast(watchId==null?"Não consegui religar o GPS. Abra a aba Gravar e toque em Continuar gravando.":ganho?"Gravação retomada. O trajeto do tempo em que o app ficou fechado foi recuperado.":"Gravação retomada.",5000);
}
async function resumeRec(){if(!BG||!REC)return;await recSync();try{await addWatch();toast("Gravação retomada.")}catch(e){toast("Não consegui ligar o GPS.")}renderRec()}
async function stopWatch(){const id=watchId!=null?watchId:REC&&REC.watchId;if(id!=null&&BG){try{await BG.removeWatcher({id})}catch(e){}}watchId=null;clearInterval(recTimer);recTimer=null;desarmarAviso()}
function buildTripFromRec(){
  const pts=REC.pts;if(pts.length<2)return null;
  const raw=[];let segc=[];
  pts.forEach((p,i)=>{if(i&&p[3]-pts[i-1][3]>10800000){if(segc.length>1)raw.push(segc);segc=[]}segc.push({la:p[0],lo:p[1],ele:p[2],t:p[3]})});
  if(segc.length>1)raw.push(segc);if(!raw.length)return null;
  const ini=localISO(new Date(pts[0][3])),fim=localISO(new Date(pts[pts.length-1][3]));
  const t={id:uid("v"),nome:`Viagem de ${fmtData(ini).slice(0,5)}`,inicio:ini,fim,notas:"",cor:nextColor(),
    segs:raw.map(s=>simplify(s.map(q=>[q.la,q.lo])).map(q=>[+q[0].toFixed(5),+q[1].toFixed(5)])),gpx:[gpxStats(raw)],kmManual:null,paradas:[],criado:Date.now(),gravada:true};
  t.paradas=REC.paradas.map(q=>{const d=new Date(q.t);return{id:uid("p"),tipo:q.tipo,nome:"",obs:"",data:localISO(d),hora:String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"),lat:q.lat,lon:q.lon,km:null,fotos:[],video:"",criado:q.t}});
  recomputeStopKm(t);return t;
}
let fechaTrip=null;
async function finishRec(){
  await stopWatch();
  await recSync();
  const t=buildTripFromRec();const gIds=REC.gastoIds||[],cIds=REC.ckIds||[];
  recClear();limparTrajetoNativo();
  if(!t){toast("Gravação muito curta: nada foi salvo.");renderRec();return}
  DB.viagens.push(t);
  DB.gastos.forEach(g=>{if(gIds.includes(g.id))g.viagemId=t.id});
  DB.checkins.forEach(c=>{if(cIds.includes(c.id))c.viagemId=t.id});
  save();fechaTrip=t;
  /* sugere o nome pela cidade mais longe de casa */
  let nome=t.nome;try{let far=null,fd=0;t.segs.forEach(s=>s.forEach(p=>{const d=hav(casa(),p);if(d>fd){fd=d;far=p}}));
    if(far&&fd>15){const r=await nomeDoLugar(far[0],far[1]);if(r.cidade)nome=`${(DB.perfil.casaNome||"").split(" - ")[0]||"Casa"} → ${r.cidade}`}}catch(e){}
  const st=t.gpx[0];
  $("fechaResumo").textContent=`${fmtKm(tripKm(t))} km · ${fmtDur(st.mov)} rodando${st.eMax!=null?` · até ${fmtKm(st.eMax)} m de altitude`:""}${t.paradas.length?` · ${plural(t.paradas.length,"parada","paradas")}`:""}`;
  $("fcNome").value=nome;["fcComb","fcComida","fcHosp","fcPed","fcNotas"].forEach(id=>$(id).value="");
  $("fcComb").closest("label").hidden=gIds.length>0;
  go("viagens");openTrip(t.id);openSheet("shFecha");celebrar();
}
$("fFecha").addEventListener("submit",async e=>{
  e.preventDefault();const t=fechaTrip;if(!t)return;
  t.nome=$("fcNome").value.trim()||t.nome;t.notas=$("fcNotas").value.trim();
  [["fcComb","combustivel"],["fcComida","comida"],["fcHosp","hospedagem"],["fcPed","pedagio"]].forEach(([id,c])=>{const v=num($(id).value);if(v>0)DB.gastos.push({id:uid("g"),cat:c,valor:+v.toFixed(2),data:t.fim||t.inicio,local:"",desc:"",viagemId:t.id,criado:Date.now()})});
  save();closeSheet("shFecha");toast("Viagem salva! 🏍️");renderTrip();
  if($("fcBackup").checked)$("btnExport").click();
});
$("fcPular").onclick=()=>{closeSheet("shFecha");toast("Viagem salva. Dá pra editar depois.")};
let recEndArm=false,recDiscArm=false;
$("recStartBtn").onclick=startRec;
$("recResume").onclick=resumeRec;
$("recFinishLost").onclick=finishRec;
$("recEndBtn").onclick=()=>{if(!recEndArm){recEndArm=true;$("recEndBtn").textContent="Toque de novo pra finalizar";setTimeout(()=>{recEndArm=false;$("recEndBtn").textContent="Finalizar viagem"},4000);return}finishRec()};
$("recDiscard").onclick=async()=>{if(!recDiscArm){recDiscArm=true;$("recDiscard").textContent="Toque de novo: apaga o trajeto gravado";return}
  await stopWatch();recClear();limparTrajetoNativo();toast("Gravação descartada.");renderRec()};
$("recBatBtn").onclick=async()=>{try{await BG.fernwehLiberarBateria()}catch(e){try{await BG.openSettings()}catch(e2){}}};
function posRec(){const l=REC&&REC.pts[REC.pts.length-1];const f=lastFix&&Date.now()-lastFix.t<120000?lastFix:null;const lat=f?f.lat:l&&l[0],lon=f?f.lon:l&&l[1];return lat==null?null:{lat:+(+lat).toFixed(6),lon:+(+lon).toFixed(6)}}
$("recStopBtn").onclick=()=>{const tb=$("recTypes");tb.hidden=!tb.hidden;
  tb.innerHTML=TIPOS.map(t=>`<button type="button" data-rt="${t.id}"><i style="background:${t.cor}"></i>${t.nome}</button>`).join("");
  tb.querySelectorAll("[data-rt]").forEach(b=>b.onclick=()=>{const p=posRec();
    if(!p){toast("Ainda sem sinal do GPS. Tente de novo em instantes.");return}
    REC.paradas.push({tipo:b.dataset.rt,lat:p.lat,lon:p.lon,t:Date.now()});recSave(true);
    tb.hidden=true;updateRecLive();toast(`Parada marcada (${tipo(b.dataset.rt).nome}). Nome e fotos você coloca depois.`)})};
$("recFuelBtn").onclick=()=>openGastoSheet({cat:"combustivel",viagemId:null,onSave:g=>{if(!REC)return;REC.gastoIds.push(g.id);REC.kmFuel=REC.km||0;autAvisou=false;recSave(true);updateRecLive()}});
$("recCheckinBtn").onclick=()=>openCkSheet({viagemId:"__rec"});
$("recAvisarBtn").onclick=openAvisar;
$("recPill").onclick=()=>go("gravar");

/* botão voltar do Android */
if(APPN&&APPN.addListener){APPN.addListener("backButton",()=>{
  if(!$("viewer").hidden){$("viewer").hidden=true;return}
  const open=[...document.querySelectorAll(".sheet:not([hidden])")];if(open.length){const s=open[open.length-1];closeSheet(s.id);s.dispatchEvent(new Event("fechou"));return}
  if(placing){stopPlacing();return}
  if(screen==="arte"){curId=artTripId;go("viagem");return}
  if(BACK[screen]){go(BACK[screen]);return}
  if(screen!=="inicio"){go("inicio");return}
  if(APPN.minimizeApp)APPN.minimizeApp();
});
  APPN.addListener("appStateChange",async st=>{
    if(st.isActive){if(REC&&REC.ativo&&NATIVE)await recSync();if(screen==="gravar")renderRec()}
    else{if(REC)recSave(true);flush()}});
}

/* visualizador de foto: passa pra lado (setas ou arrastando o dedo) */
let vList=[],vIdx=0;
function openViewer(u,cap){openViewerList([{u,cap}],0)}
function openViewerList(list,i){vList=list;vIdx=i;showV();$("viewer").hidden=false}
function showV(){const it=vList[vIdx];if(!it)return;$("viewerImg").src=it.u;$("viewerCap").textContent=(it.cap||"")+(vList.length>1?`  (${vIdx+1}/${vList.length})`:"");
  $("viewerPrev").hidden=vList.length<2;$("viewerNext").hidden=vList.length<2}
function stepV(d){if(vList.length<2)return;vIdx=(vIdx+d+vList.length)%vList.length;showV()}
$("viewerPrev").onclick=e=>{e.stopPropagation();stepV(-1)};$("viewerNext").onclick=e=>{e.stopPropagation();stepV(1)};
$("viewerClose").onclick=()=>$("viewer").hidden=true;
$("viewer").onclick=e=>{if(e.target===$("viewer"))$("viewer").hidden=true};
let vX=null;$("viewer").addEventListener("touchstart",e=>{vX=e.touches[0].clientX},{passive:true});
$("viewer").addEventListener("touchend",e=>{if(vX==null)return;const dx=e.changedTouches[0].clientX-vX;vX=null;if(Math.abs(dx)>50)stepV(dx<0?1:-1)});
document.addEventListener("keydown",e=>{if($("viewer").hidden)return;if(e.key==="ArrowRight")stepV(1);if(e.key==="ArrowLeft")stepV(-1)});

/* ================= arquivos ================= */
function downloadBlob(blob,nome){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=nome;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
function blobToDataURL(b){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsDataURL(b)})}
async function dataURLToBlob(d){const r=await fetch(d);return r.blob()}
async function shareFile(blob,nome,titulo){
  if(!(FSYS&&SHARE)){downloadBlob(blob,nome);return true}
  try{const b64=(await blobToDataURL(blob)).split(",")[1];
    const r=await FSYS.writeFile({path:nome,data:b64,directory:"CACHE"});
    await SHARE.share({title:titulo,files:[r.uri],dialogTitle:titulo});return true}
  catch(e){const m=String(e&&(e.message||e)||"");if(!/cancel/i.test(m))toast("Não deu pra compartilhar o arquivo.");return false}
}

/* ================= backup ================= */
function todasFotos(){const s=new Set();DB.viagens.forEach(v=>(v.paradas||[]).forEach(p=>(p.fotos||[]).forEach(f=>s.add(f))));DB.checkins.forEach(c=>{if(c.foto)s.add(c.foto)});return[...s]}
$("btnExport").onclick=async()=>{
  toast("Preparando o backup…");const fotos={};
  for(const f of todasFotos()){try{const b=await fotoGet(f);if(b)fotos[f]=await blobToDataURL(b)}catch(e){}}
  DB.ultimoBackup=new Date().toISOString();
  const pack={app:"diario-fernweh-riders",nomeApp:"Fernweh Viagens",versao:5,exportadoEm:DB.ultimoBackup,viagens:DB.viagens,gastos:DB.gastos,itens:DB.itens,moto:DB.moto,monumentos:DB.monumentos,posts:DB.posts,monVer:DB.monVer,
    checkins:DB.checkins,docs:DB.docs,pessoas:DB.pessoas,perfil:DB.perfil,conqVistas:DB.conqVistas,fotos};
  const blob=new Blob([JSON.stringify(pack)],{type:"application/json"});
  const nome=`fernweh-viagens-${todayISO()}.json`;
  await flush();
  if(NATIVE){if(screen==="backup")renderBackup();const ok=await shareFile(blob,nome,"Backup do Fernweh Viagens");if(ok)toast("Escolha o Google Drive pra guardar o backup.");return}
  downloadBlob(blob,nome);if(screen==="backup")renderBackup();toast("Backup gerado. Guarde o arquivo no Drive.");
};
let pendingImport=null;
$("impFile").addEventListener("change",async e=>{
  const f=e.target.files[0];e.target.value="";if(!f)return;
  try{const d=JSON.parse(await f.text());if(d.app!=="diario-fernweh-riders"||!Array.isArray(d.viagens))throw 0;
    mostrarImport(d);
  }catch(err){toast("Esse arquivo não é um backup do Fernweh.")}
});
function mostrarImport(d){
    pendingImport=d;const np=d.viagens.reduce((a,v)=>a+(v.paradas||[]).length,0);
    const box=$("impConfirm");box.hidden=false;
    box.innerHTML=`<b>Backup de ${esc(new Date(d.exportadoEm).toLocaleString("pt-BR"))}</b><p class="note">${plural(d.viagens.length,"viagem","viagens")}, ${plural(np,"parada","paradas")}, ${plural((d.gastos||[]).length,"lançamento","lançamentos")}, ${plural((d.checkins||[]).length,"check-in","check-ins")}, ${plural(Object.keys(d.fotos||{}).length,"foto","fotos")}.</p>
    <div class="row"><button class="btn btn-ember btn-sm" type="button" id="impMerge">Juntar com o que já tem</button><button class="btn btn-danger btn-sm" type="button" id="impReplace">Substituir tudo</button><button class="btn btn-sm" type="button" id="impCancel">Cancelar</button></div>`;
    $("impMerge").onclick=()=>doImport(false);$("impReplace").onclick=()=>doImport(true);$("impCancel").onclick=()=>{pendingImport=null;box.hidden=true};
    box.scrollIntoView&&box.scrollIntoView({block:"center"});
}
$("autoRestore").onclick=async()=>{const d=await autoLer();if(!d){toast("Não achei o backup automático.");return}mostrarImport(d)};
function mergeById(dst,src){for(const x of src||[]){const i=dst.findIndex(y=>y.id===x.id);if(i>=0)dst[i]=x;else dst.push(x)}}
async function doImport(replace){
  const d=pendingImport;if(!d)return;
  if(replace){for(const f of todasFotos()){try{await fotoDel(f)}catch(e){}}
    DB=normalize({itens:d.itens||undefined,moto:d.moto,monumentos:d.monumentos||undefined,perfil:d.perfil,conqVistas:d.conqVistas||null,ultimoBackup:DB.ultimoBackup})}
  mergeById(DB.viagens,d.viagens);mergeById(DB.gastos,d.gastos);mergeById(DB.posts,d.posts);
  mergeById(DB.checkins,d.checkins);mergeById(DB.docs,d.docs);mergeById(DB.pessoas,d.pessoas);
  if(!replace&&Array.isArray(d.itens))mergeById(DB.itens,d.itens);
  if(!replace&&Array.isArray(d.monumentos))mergeById(DB.monumentos,d.monumentos);
  if(!replace&&d.moto){if(d.moto.odo!=null&&(DB.moto.odo==null||d.moto.odo>DB.moto.odo)){DB.moto.odo=d.moto.odo;DB.moto.odoData=d.moto.odoData}
    if(!DB.moto.placa&&d.moto.placa){DB.moto.placa=d.moto.placa;DB.moto.nome=d.moto.nome||DB.moto.nome;if(d.moto.tanque)DB.moto.tanque=d.moto.tanque}}
  if(replace)DB.monVer=d.monVer||1;atualizarMonumentos();juntarRepetidos();
  if(DB.conqVistas==null)DB.conqVistas=conquistas().filter(c=>c.ok).map(c=>c.id);
  else DB.conqVistas=[...new Set([...DB.conqVistas,...(d.conqVistas||conquistas().filter(c=>c.ok).map(c=>c.id))])];
  for(const[id,du]of Object.entries(d.fotos||{})){try{await fotoPut(id,await dataURLToBlob(du))}catch(e){}}
  urlCache.clear();await flush();pendingImport=null;$("impConfirm").hidden=true;aplicarTema();
  const np=problemas().filter(p=>p.nivel==="bad").length;
  toast(`${plural(d.viagens.length,"viagem importada","viagens importadas")}.${np?` ${plural(np,"lançamento parece errado","lançamentos parecem errados")}: veja em Revisar dados.`:""}`,6000);renderBackup();
}
async function renderBackup(){
  $("lastBackup").textContent=DB.ultimoBackup?new Date(DB.ultimoBackup).toLocaleString("pt-BR"):"Nunca. Faça o primeiro!";
  $("verTxt").textContent=`Fernweh Viagens ${APP_VER}${NATIVE?" · app Android":" · site"}`;
  if(NATIVE&&FSYS){$("autoBox").hidden=false;autoLer().then(a=>{
    if(!a){$("autoTxt").textContent="Ainda não foi feito. Ele é salvo sozinho depois de cada mudança.";$("autoRestore").hidden=true;return}
    $("autoTxt").textContent=`Salvo sozinho em ${new Date(a.exportadoEm).toLocaleString("pt-BR")}: ${plural(a.viagens.length,"viagem","viagens")} e ${plural((a.gastos||[]).length,"lançamento","lançamentos")}. Fica na pasta Documentos/FernwehViagens do celular, com uma cópia por semana das últimas 4 semanas (sem as fotos, pra não pesar).`;
    $("autoRestore").hidden=false}).catch(()=>{})}
  try{if(navigator.storage&&navigator.storage.estimate){const e=await navigator.storage.estimate();const used=e.usage||0,q=e.quota||1;
    $("useBar").style.width=Math.min(100,used/q*100).toFixed(1)+"%";$("useTxt").textContent=`${(used/1048576).toFixed(1)} MB usados de ${(q/1073741824).toFixed(1)} GB disponíveis`}
    else $("useTxt").textContent="Este navegador não informa o espaço."}catch(e){$("useTxt").textContent="Este navegador não informa o espaço."}
}

/* ================= partida ================= */
(async()=>{
  await idbOpen();
  await load();aplicarTema();retileMaps();
  await recLoad();
  go("inicio");
  if(REC&&REC.ativo&&NATIVE){await autoResume();if(screen==="inicio")renderHome()}
  importShared();
  /* widget "Iniciar viagem" da tela inicial */
  if(APPN){try{const r=APPN.getLaunchUrl&&await APPN.getLaunchUrl();if(r&&r.url)await pelaTelaInicial(r.url)}catch(e){}
    if(APPN.addListener)APPN.addListener("appUrlOpen",e=>{pelaTelaInicial(e&&e.url).catch(()=>{})})}
})();
/* cada toque no widget tem a hora do toque no endereço: o mesmo toque nunca inicia duas gravações */
async function pelaTelaInicial(url){
  const m=String(url||"").match(/^fernweh:\/\/gravar(?:\?t=(\d+))?/);if(!m)return;
  const t=m[1]||"";if(t){if(localStorage.getItem("fw_widget_t")===t)return;localStorage.setItem("fw_widget_t",t)}
  go("gravar");
  if(REC&&REC.ativo){toast("A viagem já está sendo gravada.");return}
  if(travado){avisoTravado();return}
  await startRec();
}
if(!NATIVE&&"serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost")){navigator.serviceWorker.register("sw.js").catch(()=>{})}
if(navigator.storage&&navigator.storage.persist){navigator.storage.persist().catch(()=>{})}
