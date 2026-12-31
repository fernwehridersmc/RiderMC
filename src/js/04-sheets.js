/* ================= folhas ================= */
function openSheet(id){$(id).hidden=false;document.body.style.overflow="hidden";const p=$(id).querySelector(".panel");if(p)p.scrollTop=0}
function closeSheet(id){$(id).hidden=true;if(!document.querySelector(".sheet:not([hidden])"))document.body.style.overflow=""}
document.querySelectorAll(".sheet").forEach(sh=>{sh.addEventListener("click",e=>{if(e.target===sh||e.target.closest("[data-close]")){closeSheet(sh.id);sh.dispatchEvent(new Event("fechou"))}})});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){document.querySelectorAll(".sheet:not([hidden])").forEach(s=>{closeSheet(s.id);s.dispatchEvent(new Event("fechou"))});$("viewer").hidden=true}});
/* botão de apagar com confirmação em dois toques */
function armDel(btn,txt,fn){let arm=false;btn.textContent=txt;btn.onclick=async()=>{if(!arm){arm=true;btn.textContent="Toque de novo pra confirmar";return}await fn()}}
function setNum(el,v,d){el.value=v!=null&&isFinite(v)?fmtN(+v,d):""}

/* --- viagem --- */
let editTripId=null,newPlan=false,tripCor=null;
function openTripSheet(id,plano){
  editTripId=id;newPlan=!!plano;const t=id?DB.viagens.find(v=>v.id===id):null;
  $("shTripT").textContent=t?(t.planejada?"Editar plano":"Editar viagem"):(plano?"Planejar viagem":"Registrar só os números");
  $("tNome").value=t?t.nome:"";$("tIni").value=t?t.inicio||"":(plano?"":todayISO());$("tFim").value=t?t.fim||"":"";
  $("tKm").value=t&&t.kmManual!=null?fmtN(t.kmManual,0):"";$("tNotas").value=t?t.notas||"":"";
  const gk=t?gpsKm(t):0;const plan=newPlan||(t&&t.planejada);
  $("tKmLbl").hidden=plan;$("tKmHint").textContent=gk?(t.desenhada||t.kmEstimado?`O caminho pelas estradas dá uns ${fmtKm(gk)} km (estimado). Preencha só se quiser corrigir pelo odômetro.`:`O GPS mediu ${fmtKm(gk)} km. Preencha só se quiser corrigir; deixe vazio pra usar o GPS.`):"Sem trajeto gravado: informe o total do odômetro.";
  $("tNotas").placeholder=plan?"Ideias, onde dormir, o que não pode faltar…":"Como foi, clima, estrada, o que vale lembrar";
  tripCor=t?t.cor:nextColor();
  $("tCores").innerHTML=ROUTE_COLORS.map(c=>`<button type="button" class="chip" aria-pressed="${c===tripCor}" data-cor="${c}" aria-label="Cor ${c}"><i style="background:${c};width:18px;height:18px"></i></button>`).join("");
  $("tCores").querySelectorAll("[data-cor]").forEach(b=>b.onclick=()=>{tripCor=b.dataset.cor;$("tCores").querySelectorAll("[data-cor]").forEach(x=>x.setAttribute("aria-pressed",x===b))});
  const outras=t&&!t.planejada?reais().filter(v=>v.id!==t.id).sort((a,b)=>{const da=Math.abs(new Date((a.inicio||"2000-01-01")+"T12:00")-new Date((t.inicio||"2000-01-01")+"T12:00")),db=Math.abs(new Date((b.inicio||"2000-01-01")+"T12:00")-new Date((t.inicio||"2000-01-01")+"T12:00"));return da-db}):[];
  $("tJuntaLbl").hidden=!outras.length;
  $("tJunta").innerHTML=`<option value="">Não juntar</option>`+outras.slice(0,30).map(v=>`<option value="${v.id}">${esc(v.nome)} · ${esc(fmtPeriodo(v.inicio,v.fim))} · ${fmtKm(tripKm(v))} km</option>`).join("");
  $("tDelRow").hidden=!t;armDel($("tDel"),"Apagar viagem",delTrip);
  openSheet("shTrip");
}
$("fTrip").addEventListener("submit",e=>{
  e.preventDefault();const nome=$("tNome").value.trim();if(!nome){$("tNome").focus();return}
  let t=editTripId?DB.viagens.find(v=>v.id===editTripId):null;
  if(!t){t={id:uid("v"),nome,inicio:"",fim:"",notas:"",cor:tripCor,segs:[],kmManual:null,paradas:[],criado:Date.now()};
    if(newPlan){t.planejada=true;t.destinos=[];t.checklist=DEFAULT_BAG.map(x=>({id:uid("b"),txt:x,ok:false}));t.motoChk=DEFAULT_MOTOCHK.map(x=>({id:uid("k"),txt:x,ok:false}))}DB.viagens.push(t)}
  t.nome=nome;t.cor=tripCor||t.cor;t.inicio=$("tIni").value;t.fim=$("tFim").value||t.inicio;if(t.fim&&t.inicio&&t.fim<t.inicio){const x=t.fim;t.fim=t.inicio;t.inicio=x}
  t.notas=$("tNotas").value.trim();const k=num($("tKm").value);t.kmManual=k!=null&&k>0?k:null;
  const jid=$("tJunta").value;let msg=t.planejada?"Plano salvo. Agora monte o roteiro.":"Viagem salva.";
  if(jid){const o=DB.viagens.find(v=>v.id===jid);if(o){juntar(t,o);msg=`Viagens juntadas: ${fmtKm(tripKm(t))} km no total.`}}
  save();closeSheet("shTrip");toast(msg);openTrip(t.id);
});
/* junta a viagem "o" dentro de "t", em ordem de data */
function juntar(t,o){
  const pri=(o.inicio||"")<(t.inicio||"");const kmTotal=tripKm(t)+tripKm(o),algumManual=t.kmManual>0||o.kmManual>0;
  const segs=pri?(o.segs||[]).concat(t.segs||[]):(t.segs||[]).concat(o.segs||[]);
  const gpx=pri?(o.gpx||[]).concat(t.gpx||[]):(t.gpx||[]).concat(o.gpx||[]);
  t.segs=segs;t.gpx=gpx;t.paradas=(t.paradas||[]).concat(o.paradas||[]);t.videos=(t.videos||[]).concat(o.videos||[]);
  const ds=[t.inicio,t.fim,o.inicio,o.fim].filter(Boolean).sort();t.inicio=ds[0]||"";t.fim=ds[ds.length-1]||"";
  t.kmManual=algumManual?Math.round(kmTotal):null;
  if(o.notas)t.notas=[t.notas,o.notas].filter(Boolean).join("\n\n");
  t.gravada=t.gravada||o.gravada;
  DB.gastos.forEach(g=>{if(g.viagemId===o.id)g.viagemId=t.id});
  DB.checkins.forEach(c=>{if(c.viagemId===o.id)c.viagemId=t.id});
  DB.posts.forEach(p=>{if(p.viagemId===o.id)p.viagemId=t.id});
  DB.monumentos.forEach(m=>{if(m.parada&&m.parada.v===o.id)m.parada.v=t.id});
  DB.viagens=DB.viagens.filter(v=>v.id!==o.id);
  recomputeStopKm(t);
}
async function delTrip(){
  const t=DB.viagens.find(v=>v.id===editTripId);if(!t)return;
  for(const s of t.paradas||[])for(const f of s.fotos||[]){try{await fotoDel(f)}catch(e){}}
  DB.gastos.forEach(g=>{if(g.viagemId===t.id)g.viagemId=null});
  DB.checkins.forEach(c=>{if(c.viagemId===t.id)c.viagemId=null});
  DB.viagens=DB.viagens.filter(v=>v.id!==t.id);save();closeSheet("shTrip");toast("Viagem apagada. Gastos e check-ins dela ficaram guardados.");curId=null;go("viagens");
}

/* --- parada --- */
let editStop=null,placing=false,returnToSheet=false,placeMode="stop";
function blankStop(){const t=cur();return{id:uid("p"),tipo:"posto",nome:"",obs:"",data:t&&t.inicio||todayISO(),hora:"",lat:null,lon:null,km:null,fotos:[],video:"",criado:Date.now(),_novo:true,_fotosNovas:[],_fotosRemover:[]}}
function typeGrid(el,list,sel,onPick){el.innerHTML=list.map(t=>`<button type="button" data-t="${t.id}" aria-pressed="${sel===t.id}"><i style="background:${t.cor}"></i>${t.nome}</button>`).join("");
  el.querySelectorAll("button").forEach(b=>b.onclick=()=>onPick(b.dataset.t))}
function renderTypes(){typeGrid($("sTypes"),TIPOS,editStop.tipo,id=>{editStop.tipo=id;renderTypes()});$("sMonLbl").hidden=editStop.tipo!=="monumento"}
function monLabel(m){return`${m.num!=null?m.num+" · ":""}${m.nome} — ${m.cidade}${m.uf?"/"+m.uf:""}`}
function sortedMon(){return[...DB.monumentos].sort((a,b)=>(a.num??999)-(b.num??999)||a.nome.localeCompare(b.nome))}
function fillMonSelect(){const c=DB.monumentos.find(m=>m.parada&&m.parada.p===editStop.id);
  $("sMon").innerHTML=`<option value="">Não é da Rota Biker</option>`+sortedMon().map(m=>`<option value="${m.id}"${c&&c.id===m.id?" selected":""}>${esc(monLabel(m))}${m.visitado&&!(c&&c.id===m.id)?" ✓":""}</option>`).join("")}
$("sMon").addEventListener("change",()=>{const m=DB.monumentos.find(x=>x.id===$("sMon").value);if(m&&!$("sNome").value.trim())$("sNome").value=m.nome});
function renderLoc(){const l=$("sLoc");if(editStop.lat==null){l.textContent="Sem localização no mapa";l.className="loc"}else{l.textContent=editStop.km!=null?`Marcada no mapa · km ${fmtKm1(editStop.km)} da viagem`:`Marcada no mapa (${editStop.lat.toFixed(4)}, ${editStop.lon.toFixed(4)})`;l.className="loc ok"}}
async function thumbsEditor(box,ids,onRemove){
  box.innerHTML="";
  for(const fid of ids){const u=await fotoURL(fid);if(!u)continue;const b=document.createElement("button");b.type="button";b.setAttribute("aria-label","Remover foto");
    const im=document.createElement("img");im.src=u;im.alt="";b.appendChild(im);
    const x=document.createElement("span");x.textContent="✕";x.style.cssText="position:absolute;top:3px;right:3px;background:rgba(0,0,0,.7);color:#fff;border-radius:50%;width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-size:12px";b.appendChild(x);
    b.onclick=()=>onRemove(fid);box.appendChild(b)}
}
function renderStopThumbs(){thumbsEditor($("sThumbs"),editStop.fotos.filter(f=>!editStop._fotosRemover.includes(f)),fid=>{
  if(editStop._fotosNovas.includes(fid)){editStop._fotosNovas=editStop._fotosNovas.filter(f=>f!==fid);editStop.fotos=editStop.fotos.filter(f=>f!==fid);fotoDel(fid).catch(()=>{})}else editStop._fotosRemover.push(fid);renderStopThumbs()})}
function fillStopForm(){
  $("shStopT").textContent=editStop._novo?"Nova parada":"Editar parada";
  $("sNome").value=editStop.nome;$("sObs").value=editStop.obs;$("sFav").checked=!!editStop.fav;
  fillMonSelect();$("sData").value=editStop.data||"";$("sHora").value=editStop.hora||"";$("sVideo").value=editStop.video||"";
  $("sDelRow").hidden=!!editStop._novo;armDel($("sDel"),"Apagar parada",delStop);
  renderTypes();renderLoc();renderStopThumbs();
}
function readStopForm(){editStop.fav=$("sFav").checked;editStop._mon=$("sMon").value;editStop.nome=$("sNome").value.trim();editStop.obs=$("sObs").value.trim();editStop.data=$("sData").value;editStop.hora=$("sHora").value;editStop.video=$("sVideo").value.trim()}
function openStopSheet(id){
  const t=cur();const s=t.paradas.find(x=>x.id===id);if(!s)return;
  editStop=JSON.parse(JSON.stringify(s));editStop._novo=false;editStop._fotosNovas=[];editStop._fotosRemover=[];editStop.fotos=editStop.fotos||[];
  fillStopForm();openSheet("shStop");
}
function startPlacing(fromSheet,mode){placing=true;placeMode=mode||"stop";returnToSheet=fromSheet;$("placeTxt").textContent=placeMode==="dest"?"Toque no mapa no lugar do destino":"Toque no mapa onde vocês pararam";$("placeBanner").hidden=false;$("mapTrip").scrollIntoView({behavior:"smooth",block:"center"})}
function stopPlacing(){placing=false;$("placeBanner").hidden=true}
$("btnStop").onclick=()=>{editStop=blankStop();startPlacing(false)};
$("placeCancel").onclick=()=>{stopPlacing();if(returnToSheet){fillStopForm();openSheet("shStop")}};
function onMapPlace(e){
  if(!placing)return;const t=cur();
  if(placeMode==="dest"){stopPlacing();openDestSheet({lat:+e.latlng.lat.toFixed(6),lon:+e.latlng.lng.toFixed(6)});return}
  const r=snap(t,e.latlng.lat,e.latlng.lng);
  editStop.lat=+r.lat.toFixed(6);editStop.lon=+r.lon.toFixed(6);editStop.km=r.km;
  stopPlacing();fillStopForm();openSheet("shStop");
}
$("sOnMap").onclick=()=>{readStopForm();closeSheet("shStop");startPlacing(true)};
function gpsAgora(){return new Promise((res,rej)=>{
  if(REC&&lastFix&&Date.now()-lastFix.t<120000)return res({lat:lastFix.lat,lon:lastFix.lon});
  if(!navigator.geolocation)return rej(new Error("Este celular não dá acesso ao GPS aqui."));
  navigator.geolocation.getCurrentPosition(p=>res({lat:p.coords.latitude,lon:p.coords.longitude}),
    err=>rej(new Error(err.code===1?"Permissão de localização negada. Libere nas configurações.":"Não consegui pegar o GPS agora. Tente escolher no mapa.")),
    {enableHighAccuracy:true,timeout:15000,maximumAge:5000})})}
$("sGps").onclick=async()=>{
  $("sLoc").textContent="Buscando sinal de GPS…";$("sLoc").className="loc";
  try{const p=await gpsAgora();const t=cur();const r=snap(t,p.lat,p.lon);editStop.lat=+r.lat.toFixed(6);editStop.lon=+r.lon.toFixed(6);editStop.km=r.km;if(!$("sHora").value)$("sHora").value=nowHM();renderLoc()}
  catch(e){renderLoc();toast(e.message)}
};
async function compress(file,max=1600){
  const url=URL.createObjectURL(file);
  try{
    const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error("img"));i.src=url});
    const sc=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
    const c=document.createElement("canvas");c.width=Math.round(img.naturalWidth*sc);c.height=Math.round(img.naturalHeight*sc);
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);
    return await new Promise(res=>c.toBlob(b=>res(b),"image/jpeg",0.82));
  }finally{URL.revokeObjectURL(url)}
}
async function guardarFotos(files){const ids=[];if(!idb){toast("Este navegador não permite guardar fotos.");return ids}
  for(const f of files){try{const b=await compress(f);if(!b)continue;const id=uid("f");await fotoPut(id,b);ids.push(id)}catch(err){toast("Uma foto não pôde ser lida.")}}return ids}
$("sFoto").addEventListener("change",async e=>{
  const files=[...e.target.files];e.target.value="";if(!files.length)return;
  const ids=await guardarFotos(files);editStop.fotos.push(...ids);editStop._fotosNovas.push(...ids);if(ids.length)renderStopThumbs();
});
$("fStop").addEventListener("submit",async e=>{
  e.preventDefault();readStopForm();const t=cur();if(!t)return;
  for(const f of editStop._fotosRemover){try{await fotoDel(f)}catch(err){}urlCache.delete(f)}
  const s={...editStop,fotos:editStop.fotos.filter(f=>!editStop._fotosRemover.includes(f))};
  const novo=s._novo,monId=s.tipo==="monumento"?s._mon:"";delete s._novo;delete s._fotosNovas;delete s._fotosRemover;delete s._mon;
  const i=t.paradas.findIndex(x=>x.id===s.id);if(i>=0)t.paradas[i]=s;else t.paradas.push(s);
  linkMonument(t,s,monId);
  if(s.lat!=null&&(!s.cidade||s._latCid!==s.lat+","+s.lon)){const sid=s.id;nomeDoLugar(s.lat,s.lon).then(g=>{const x=(t.paradas||[]).find(p=>p.id===sid);if(x&&g.cidade){x.cidade=g.cidade;x.uf=g.uf;x._latCid=x.lat+","+x.lon;save()}})}
  save();editStop._fotosNovas=[];closeSheet("shStop");toast(novo?"Parada salva.":"Parada atualizada.");renderTrip();celebrar();
});
function discardNewPhotos(){if(editStop&&editStop._fotosNovas&&editStop._fotosNovas.length){editStop._fotosNovas.forEach(f=>fotoDel(f).catch(()=>{}));editStop._fotosNovas=[]}}
$("shStop").addEventListener("fechou",discardNewPhotos);
async function delStop(){
  const t=cur();const s=t.paradas.find(x=>x.id===editStop.id);if(!s)return;
  for(const f of s.fotos||[]){try{await fotoDel(f)}catch(err){}}discardNewPhotos();
  t.paradas=t.paradas.filter(x=>x.id!==s.id);linkMonument(t,s,"");save();closeSheet("shStop");toast("Parada apagada.");renderTrip();
}

/* --- gasto / abastecimento / serviço --- */
let editG=null,gConfirm=false,gOnSave=null;
function tripForDate(d){if(!d)return null;const v=reais().find(v=>v.inicio&&d>=v.inicio&&d<=(v.fim||v.inicio));return v?v.id:null}
function openGastoSheet(o){
  gConfirm=false;gOnSave=o.onSave||null;
  if(o.id){const g=DB.gastos.find(g=>g.id===o.id);if(!g)return;editG={...g}}
  else{const data=o.data||todayISO();editG={id:uid("g"),cat:o.cat||"comida",valor:null,data,litros:null,preco:null,cheio:true,odo:null,local:o.local||"",desc:"",itemId:null,viagemId:o.viagemId!==undefined?o.viagemId:(REC&&REC.ativo?"__rec":tripForDate(data)),_novo:true}}
  if(REC&&REC.ativo&&!editG.viagemId&&(REC.gastoIds||[]).includes(editG.id))editG.viagemId="__rec";
  $("shGastoT").textContent=editG._novo?(editG.cat==="combustivel"?"Abastecimento":editG.cat==="manutencao"?"Serviço na moto":"Lançar gasto"):"Editar lançamento";
  setNum($("gValor"),editG.valor,2);$("gData").value=editG.data||"";
  setNum($("gLitros"),editG.litros,2);setNum($("gPreco"),editG.preco,2);
  $("gCheio").checked=editG.cheio!==false;$("gOdo").value=editG.odo!=null?String(editG.odo):"";
  const o2=odoAtual().km;$("gOdo").placeholder=o2!=null?`Último: ${fmtKm(o2)}`:"Ex.: 12450";
  $("gLocal").value=editG.local||"";$("gDesc").value=editG.desc||"";
  $("gItem").innerHTML=`<option value="">Escolha o item</option>`+DB.itens.map(i=>`<option value="${i.id}"${i.id===editG.itemId?" selected":""}>${esc(i.nome)}</option>`).join("");
  fillTripSelect();
  $("gDelRow").hidden=!!editG._novo;armDel($("gDel"),"Apagar lançamento",delGasto);
  renderGTypes();gWarn();openSheet("shGasto");
}
function fillTripSelect(){
  const vs=[...DB.viagens].sort(sortTrips);
  $("gViagem").innerHTML=(REC&&REC.ativo?`<option value="__rec"${editG.viagemId==="__rec"?" selected":""}>A viagem que está sendo gravada</option>`:"")+`<option value="">Nenhuma (rolê ou dia a dia: conta só pra moto)</option>`+vs.map(v=>`<option value="${v.id}"${v.id===editG.viagemId?" selected":""}>${esc(v.nome)} · ${esc(fmtPeriodo(v.inicio,v.fim))}</option>`).join("");
}
function renderGTypes(){
  typeGrid($("gTypes"),CATS,editG.cat,id=>{editG.cat=id;renderGTypes();gWarn()});
  const fuel=editG.cat==="combustivel",man=editG.cat==="manutencao";
  ["gLitrosLbl","gPrecoLbl","gCheioLbl"].forEach(id=>$(id).hidden=!fuel);$("gItemLbl").hidden=!man;$("gOdoLbl").hidden=!(fuel||man);
  $("gLocal").placeholder=fuel?"Nome do posto":man?"Oficina":"Restaurante, hotel, praça de pedágio…";
}
/* preço digitado sem vírgula ("629") vira 6,29 */
function fixPreco(p){if(p==null)return p;if(p>PRECO_MAX)for(const d of[100,1000,10]){if(p/d>=PRECO_MIN&&p/d<=PRECO_MAX)return p/d}return p}
function autoFuel(src){
  if(editG.cat!=="combustivel")return;
  let v=num($("gValor").value),l=num($("gLitros").value),p=num($("gPreco").value);
  const pf=fixPreco(p);if(pf!==p&&p!=null){p=pf;setNum($("gPreco"),p,2);toast(`Entendi R$ ${fmtN(p,2)} por litro.`)}
  if(src!=="gValor"&&l&&p)setNum($("gValor"),l*p,2);
  else if(src!=="gPreco"&&v&&l)setNum($("gPreco"),v/l,2);
  else if(src!=="gLitros"&&v&&p)setNum($("gLitros"),v/p,2);
}
["gValor","gLitros","gPreco"].forEach(id=>$(id).addEventListener("change",()=>{autoFuel(id);gConfirm=false;gWarn()}));
["gOdo","gData"].forEach(id=>$(id).addEventListener("change",()=>{gConfirm=false;gWarn()}));
$("gCheio").addEventListener("change",gWarn);
$("gData").addEventListener("change",()=>{if(editG._novo&&!editG.viagemId){editG.viagemId=tripForDate($("gData").value);fillTripSelect()}});
function readGasto(){
  const g={id:editG.id,cat:editG.cat,valor:num($("gValor").value),data:$("gData").value||todayISO(),local:$("gLocal").value.trim(),desc:$("gDesc").value.trim(),viagemId:$("gViagem").value||null,criado:editG.criado||Date.now()};
  if(g.valor!=null)g.valor=+g.valor.toFixed(2);
  if(g.cat==="combustivel"){g.litros=num($("gLitros").value);g.preco=fixPreco(num($("gPreco").value));g.cheio=$("gCheio").checked;if(g.litros!=null)g.litros=+g.litros.toFixed(3);if(g.preco!=null)g.preco=+g.preco.toFixed(3)}
  if(g.cat==="combustivel"||g.cat==="manutencao"){const o=num($("gOdo").value);g.odo=o!=null?Math.round(o):null}
  if(g.cat==="manutencao"){g.itemId=$("gItem").value||null}
  return g;
}
function gWarn(){const W=avisosGasto(readGasto());const box=$("gWarn");box.hidden=!W.length;
  box.innerHTML=W.length?`<b>Confira antes de salvar:</b><br>${W.map(esc).join("<br>")}`:"";
  $("gSave").textContent=W.length&&gConfirm?"Salvar assim mesmo":"Salvar";
  $("gOdo").classList.toggle("badval",W.some(w=>/odômetro|consumo/i.test(w)));
  $("gPreco").classList.toggle("badval",W.some(w=>/preço/i.test(w)));
  $("gLitros").classList.toggle("badval",W.some(w=>/litros não cabem|consumo/i.test(w)));
  return W}
$("fGasto").addEventListener("submit",e=>{
  e.preventDefault();autoFuel("");
  const g=readGasto();
  if(g.valor==null||g.valor<0){toast("Informe o valor.");$("gValor").focus();return}
  const W=gWarn();if(W.length&&!gConfirm){gConfirm=true;gWarn();toast("Tem algo estranho. Corrija, ou toque de novo pra salvar assim.");$("gWarn").scrollIntoView({behavior:"smooth",block:"center"});return}
  /* viagem que está sendo gravada: o lançamento entra nela quando a gravação terminar */
  if(REC){const ids=REC.gastoIds=REC.gastoIds||[];const k=ids.indexOf(g.id);
    if(g.viagemId==="__rec"){g.viagemId=null;if(k<0)ids.push(g.id);if(g.cat==="combustivel"){REC.kmFuel=REC.km||0;autAvisou=false}recSave(true)}
    else if(k>=0){ids.splice(k,1);recSave(true)}}
  else if(g.viagemId==="__rec")g.viagemId=null;
  const i=DB.gastos.findIndex(x=>x.id===g.id);if(i>=0)DB.gastos[i]=g;else DB.gastos.push(g);
  if(g.odo!=null&&(DB.moto.odo==null||g.odo>DB.moto.odo)){DB.moto.odo=g.odo;DB.moto.odoData=g.data}
  save();closeSheet("shGasto");
  const c=g.cat==="combustivel"?consumos().find(x=>x.id===g.id):null;
  toast(editG._novo?(c&&!c.fora?`Lançado. Esse tanque fez ${fmtN(c.kml)} km/l.`:"Lançado."):"Lançamento atualizado.");
  if(gOnSave)gOnSave(g);render();
});
function delGasto(){DB.gastos=DB.gastos.filter(g=>g.id!==editG.id);save();closeSheet("shGasto");toast("Lançamento apagado.");render()}

/* --- item de manutenção --- */
let editItemId=null;
function openItemSheet(id){
  editItemId=id;const it=id?DB.itens.find(i=>i.id===id):null;
  $("shItemT").textContent=it?"Item de manutenção":"Novo item de manutenção";
  $("iNome").value=it?it.nome:"";$("iKm").value=it&&it.km?String(it.km):"";$("iMeses").value=it&&it.meses?String(it.meses):"";
  $("iUltKm").value=it&&it.ultKm!=null?String(it.ultKm):"";$("iUltData").value=it?it.ultData||"":"";$("iUltData").max=todayISO();$("iWarn").hidden=true;
  $("iDelRow").hidden=!it;armDel($("iDel"),"Apagar item",delItem);openSheet("shItem");
}
$("fItem").addEventListener("submit",e=>{
  e.preventDefault();const nome=$("iNome").value.trim();if(!nome)return;
  const ud=$("iUltData").value;if(ud&&ud>todayISO()){$("iWarn").hidden=false;$("iWarn").innerHTML="<b>A data está no futuro.</b> Use a data em que o serviço foi feito.";return}
  const uk=num($("iUltKm").value);const o=odoAtual().km;
  if(uk!=null&&o!=null&&uk>o+50){$("iWarn").hidden=false;$("iWarn").innerHTML=`<b>Km maior que o odômetro atual (${fmtKm(o)}).</b> Atualize o odômetro primeiro.`;return}
  let it=editItemId?DB.itens.find(i=>i.id===editItemId):null;
  if(!it){it={id:uid("m")};DB.itens.push(it)}
  it.nome=nome;it.km=num($("iKm").value)||0;it.meses=num($("iMeses").value)||0;
  it.ultKm=uk!=null?Math.round(uk):null;it.ultData=ud;
  save();closeSheet("shItem");toast("Item salvo.");render();
});
function delItem(){DB.gastos.forEach(g=>{if(g.itemId===editItemId)g.itemId=null});
  DB.itens=DB.itens.filter(i=>i.id!==editItemId);save();closeSheet("shItem");toast("Item apagado.");render()}

/* --- moto --- */
let motoOnlyOdo=false;
function openMotoSheet(onlyOdo){
  motoOnlyOdo=onlyOdo;$("moWarn").hidden=true;
  $("shMotoT").textContent=onlyOdo?"Atualizar odômetro":"Dados da moto";
  ["moNomeLbl","moPlacaLbl","moTanqueLbl"].forEach(id=>$(id).hidden=onlyOdo);
  $("moNome").value=DB.moto.nome||"";$("moPlaca").value=DB.moto.placa||"";setNum($("moTanque"),DB.moto.tanque,1);
  const o=odoAtual();$("moOdo").value=o.km!=null?String(o.km):"";
  openSheet("shMoto");
}
$("fMoto").addEventListener("submit",e=>{
  e.preventDefault();
  const o=num($("moOdo").value);const atual=odoAtual().km;
  if(o!=null&&atual!=null&&o<atual-5&&motoOnlyOdo){$("moWarn").hidden=false;$("moWarn").innerHTML=`<b>O odômetro não pode voltar.</b> O último registro é ${fmtKm(atual)} km. Se esse registro está errado, corrija em Mais → Revisar dados.`;return}
  if(!motoOnlyOdo){DB.moto.nome=$("moNome").value.trim()||"Master Ride";DB.moto.placa=$("moPlaca").value.trim().toUpperCase();const tq=num($("moTanque").value);DB.moto.tanque=tq>0&&tq<40?tq:DB.moto.tanque}
  if(o!=null){DB.moto.odo=Math.round(o);DB.moto.odoData=todayISO()}
  save();closeSheet("shMoto");toast("Moto atualizada.");render();
});

/* --- monumento --- */
let editMon=null;
function openMonSheet(id){
  const m=id?DB.monumentos.find(x=>x.id===id):null;
  editMon=m?{...m}:{id:uid("rb"),num:null,nome:"",cidade:"",uf:"",lat:null,lon:null,aprox:false,visitado:false,data:"",carimbo:false,obs:"",parada:null,_novo:true};
  $("shMonT").textContent=m?"Monumento":"Novo monumento";
  $("mnNum").value=editMon.num??"";$("mnNome").value=editMon.nome;$("mnCidade").value=editMon.cidade;$("mnUf").value=editMon.uf;
  $("mnVis").checked=editMon.visitado;$("mnData").value=editMon.data||(m&&!m.visitado?todayISO():editMon.data||"");$("mnCarimbo").checked=!!editMon.carimbo;$("mnObs").value=editMon.obs||"";
  $("mnDelRow").hidden=!m;armDel($("mnDel"),"Tirar da lista",()=>{DB.monumentos=DB.monumentos.filter(x=>x.id!==editMon.id);save();closeSheet("shMon");toast("Monumento tirado da lista.");render()});
  monLoc();openSheet("shMon");
}
function monLoc(){$("mnLoc").textContent=(editMon.sit?editMon.sit+" · ":"")+(editMon.lat==null?"Sem posição no mapa":editMon.aprox?"Posição aproximada (centro da cidade)":"Posição marcada no lugar");$("mnLoc").className="loc"+(editMon.lat!=null&&!editMon.aprox?" ok":"")}
$("mnGps").onclick=async()=>{$("mnLoc").textContent="Buscando sinal de GPS…";
  try{const p=await gpsAgora();editMon.lat=+p.lat.toFixed(6);editMon.lon=+p.lon.toFixed(6);editMon.aprox=false;$("mnVis").checked=true;if(!$("mnData").value)$("mnData").value=todayISO();monLoc()}catch(e){monLoc();toast(e.message)}};
$("fMon").addEventListener("submit",e=>{
  e.preventDefault();const nome=$("mnNome").value.trim();if(!nome)return;
  const n=num($("mnNum").value);const visitouAgora=$("mnVis").checked&&!editMon.visitado;
  Object.assign(editMon,{num:n!=null?Math.round(n):null,nome,cidade:$("mnCidade").value.trim(),uf:$("mnUf").value.trim().toUpperCase(),visitado:$("mnVis").checked,data:$("mnVis").checked?$("mnData").value:"",carimbo:$("mnCarimbo").checked,obs:$("mnObs").value.trim(),_auto:false});
  const novo=editMon._novo;delete editMon._novo;
  const i=DB.monumentos.findIndex(x=>x.id===editMon.id);if(i>=0)DB.monumentos[i]=editMon;else DB.monumentos.push(editMon);
  save();closeSheet("shMon");toast(novo?"Monumento adicionado.":visitouAgora?"Carimbo no passaporte! 🏍️":"Monumento atualizado.");render();celebrar();
});
function linkMonument(t,s,monId){
  DB.monumentos.forEach(m=>{if(m.parada&&m.parada.p===s.id&&m.id!==monId){m.parada=null;if(m._auto){m.visitado=false;m.data="";m._auto=false}}});
  if(!monId)return;const m=DB.monumentos.find(x=>x.id===monId);if(!m)return;
  m.parada={v:t.id,p:s.id};if(!m.visitado){m.visitado=true;m._auto=true}m.data=s.data||m.data||t.inicio||"";
  if(s.lat!=null){m.lat=s.lat;m.lon=s.lon;m.aprox=false}
}

/* --- destino do roteiro --- */
let destDraft=null;
function openDestSheet(o){
  destDraft=o;$("dMonLbl").hidden=!o.mon;$("dNomeLbl").hidden=!!o.mon;$("dNome").required=!o.mon;
  $("shDestT").textContent=o.mon?"Monumento no roteiro":"Novo destino";$("dNome").value="";$("dDia").value="";
  if(o.mon)$("dMonSel").innerHTML=sortedMon().filter(m=>m.lat!=null).map(m=>`<option value="${m.id}">${esc(monLabel(m))}${m.visitado?" ✓":""}</option>`).join("");
  openSheet("shDest");
  if(!o.mon&&o.lat!=null)nomeDoLugar(o.lat,o.lon).then(r=>{if(r&&!$("dNome").value)$("dNome").value=r.cidade||r.nome||""});
}
$("fDest").addEventListener("submit",e=>{
  e.preventDefault();const t=cur();if(!t)return;t.destinos=t.destinos||[];const dia=$("dDia").value;
  if(destDraft.mon){const m=DB.monumentos.find(x=>x.id===$("dMonSel").value);if(!m)return;t.destinos.push({id:uid("d"),nome:`${m.nome} (${m.cidade})`,lat:m.lat,lon:m.lon,mon:m.id,dia})}
  else{const nome=$("dNome").value.trim();if(!nome)return;t.destinos.push({id:uid("d"),nome,lat:destDraft.lat,lon:destDraft.lon,dia})}
  save();closeSheet("shDest");toast("Destino adicionado.");renderTrip();
});

/* --- vídeo --- */
let editVid=null;
function openVidSheet(id){
  const t=cur();const v=id?(t.videos||[]).find(x=>x.id===id):null;
  editVid=v?{...v}:{id:uid("vd"),titulo:"",url:"",is360:true,paradaId:null,_novo:true};
  $("shVidT").textContent=v?"Editar vídeo":"Novo vídeo";$("vdTit").value=editVid.titulo;$("vdUrl").value=editVid.url;$("vd360").checked=!!editVid.is360;
  $("vdStop").innerHTML=`<option value="">Viagem inteira</option>`+sortedStops(t).map((s,i)=>`<option value="${s.id}"${s.id===editVid.paradaId?" selected":""}>${i+1} · ${esc(s.nome||tipo(s.tipo).nome)}</option>`).join("");
  $("vdDelRow").hidden=!v;armDel($("vdDel"),"Apagar vídeo",()=>{const t=cur();t.videos=(t.videos||[]).filter(x=>x.id!==editVid.id);save();closeSheet("shVid");toast("Vídeo apagado.");renderTrip()});
  openSheet("shVid");
}
$("fVid").addEventListener("submit",e=>{
  e.preventDefault();const t=cur();const url=safeURL($("vdUrl").value.trim());
  if(!url){toast("Cole um link que comece com https://");$("vdUrl").focus();return}
  const v={id:editVid.id,titulo:$("vdTit").value.trim()||"Vídeo",url,is360:$("vd360").checked,paradaId:$("vdStop").value||null};
  t.videos=t.videos||[];const i=t.videos.findIndex(x=>x.id===v.id);if(i>=0)t.videos[i]=v;else t.videos.push(v);
  save();closeSheet("shVid");toast("Vídeo salvo.");renderTrip();
});

/* --- escolher um ponto no mapa (check-in, cidade base) --- */
let mapPick=null,pickMk=null,pickPt=null,pickCb=null;
function openPick(start,cb,titulo){
  pickCb=cb;pickPt=start&&start.lat!=null?{lat:start.lat,lon:start.lon}:null;$("shPickT").textContent=titulo||"Toque no mapa";
  $("pickSearch").value="";$("pickResults").innerHTML="";openSheet("shPick");
  if(!mapPick){mapPick=mkMap($("mapPick"));mapPick.on("click",e=>setPick(e.latlng.lat,e.latlng.lng))}
  setTimeout(()=>{mapPick.invalidateSize();if(pickPt){setPick(pickPt.lat,pickPt.lon);mapPick.setView([pickPt.lat,pickPt.lon],13)}else{if(pickMk){pickMk.remove();pickMk=null}mapPick.setView(casa(),7);$("pickTxt").textContent="Nenhum ponto escolhido";$("pickOk").disabled=true}},60);
}
function setPick(lat,lon){pickPt={lat:+lat.toFixed(6),lon:+lon.toFixed(6)};
  if(!pickMk)pickMk=L.marker([lat,lon],{icon:L.divIcon({className:"",html:`<div class="pin" style="background:var(--ember)"><i>✓</i></div>`,iconSize:[28,28],iconAnchor:[14,28]})}).addTo(mapPick);else pickMk.setLatLng([lat,lon]);
  const uf=ufDe(lat,lon);$("pickTxt").textContent=`Ponto escolhido${uf?" · "+ufNome(uf):""}`;$("pickTxt").className="loc ok";$("pickOk").disabled=false}
$("pickOk").onclick=()=>{if(!pickPt)return;closeSheet("shPick");if(pickCb)pickCb(pickPt)};
let pickT=null;
/* busca de lugar: Nominatim; se falhar, Photon (os dois grátis, sem chave) */
async function fetchJson(url,ms){const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),ms||8000);try{const r=await fetch(url,{signal:ctl.signal});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(t)}}
function photonLugar(f){const p=f.properties||{},c=f.geometry.coordinates;const nome=p.name||p.street||p.city||"";
  const resto=[p.city!==nome?p.city:"",p.state,p.country].filter(Boolean).join(", ");return{name:nome,display_name:[nome,resto].filter(Boolean).join(", "),lat:c[1],lon:c[0],address:p}}
async function buscaLugares(q){
  try{return await fetchJson(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=br,py,ar,uy&accept-language=pt-BR&q=${encodeURIComponent(q)}`)}
  catch(e){const j=await fetchJson(`https://photon.komoot.io/api/?limit=5&bbox=-74,-56,-34,6&q=${encodeURIComponent(q)}`);return(j.features||[]).map(photonLugar).filter(x=>x.name)}}
$("pickSearch").addEventListener("input",()=>{clearTimeout(pickT);const q=$("pickSearch").value.trim();if(q.length<3){$("pickResults").innerHTML="";return}
  pickT=setTimeout(async()=>{try{const j=await buscaLugares(q);
    $("pickResults").innerHTML=j.map((x,i)=>`<button type="button" class="item" data-pr="${i}" style="min-height:52px"><span class="t"><b>${esc(x.name||x.display_name.split(",")[0])}</b><small>${esc(x.display_name)}</small></span></button>`).join("")||`<p class="note">Nada encontrado.</p>`;
    $("pickResults").querySelectorAll("[data-pr]").forEach(b=>b.onclick=()=>{const x=j[+b.dataset.pr];setPick(+x.lat,+x.lon);pickPt.nome=x.name||x.display_name.split(",")[0];mapPick.setView([+x.lat,+x.lon],13);$("pickResults").innerHTML=""})}
    catch(e){$("pickResults").innerHTML=`<p class="note">A busca precisa de internet. Dá pra tocar direto no mapa.</p>`}},500)});
/* nome do lugar pela posição (internet); sem internet, só o estado pelo mapa offline */
const geoCache=new Map();
async function nomeDoLugar(lat,lon){
  const k=lat.toFixed(3)+","+lon.toFixed(3);if(geoCache.has(k))return geoCache.get(k);
  let out={uf:ufDe(lat,lon)};
  try{const j=await fetchJson(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&accept-language=pt-BR&lat=${lat}&lon=${lon}`,7000);const a=j.address||{};
    const iso=a["ISO3166-2-lvl4"]||"";const uf=iso.startsWith("BR-")?iso.slice(3):out.uf;
    out={nome:j.name||a.tourism||a.amenity||a.road||"",cidade:a.city||a.town||a.village||a.municipality||a.county||"",uf}}
  catch(e){try{const j=await fetchJson(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}`,7000);const p=(j.features&&j.features[0]&&j.features[0].properties)||{};
    if(p.city||p.name)out={nome:p.name&&p.name!==p.city?p.name:"",cidade:p.city||p.county||"",uf:out.uf}}catch(e2){}}
  geoCache.set(k,out);return out;
}
