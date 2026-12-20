/* ================= refazer pela estrada =================
   Quando o GPS não gravou um pedaço da viagem, o mapa liga os dois pontos em linha reta.
   Aqui o app pede o caminho pelas estradas ao OSRM (serviço gratuito do OpenStreetMap, sem chave)
   e encaixa no lugar da reta. Fica marcado como estimado e dá pra desfazer. Precisa de internet só nessa hora. */
const OSRM="https://router.project-osrm.org/route/v1/driving/";
function medianaPasso(s){if(s.length<3)return 0;const d=[];for(let i=1;i<s.length;i++)d.push(hav(s[i-1],s[i]));d.sort((a,b)=>a-b);return d[Math.floor(d.length/2)]}
/* trechos retos: um salto de 3 km ou mais, bem maior que o normal daquele trajeto; e, em viagem gravada no app,
   o vão entre um pedaço e outro */
function trechosRetos(t){
  const S=t.segs||[],out=[];
  S.forEach((s,si)=>{const md=medianaPasso(s);for(let i=1;i<s.length;i++){const d=hav(s[i-1],s[i]);if(d>=3&&d>=md*8)out.push({si,i,d,a:s[i-1],b:s[i]})}});
  if(t.gravada)for(let si=1;si<S.length;si++){const a=S[si-1][S[si-1].length-1],b=S[si][0],d=hav(a,b);if(d>=3)out.push({si,entre:true,d,a,b})}
  return out;
}
/* paradas e check-ins que ficam no caminho entre a e b viram pontos de passagem (ex.: o posto onde abasteceram) */
function viasEntre(t,a,b){const d=hav(a,b);
  const cands=(t.paradas||[]).filter(s=>s.lat!=null).map(s=>[s.lat,s.lon]).concat(DB.checkins.filter(c=>c.viagemId===t.id&&c.lat!=null).map(c=>[c.lat,c.lon]));
  return cands.filter(p=>{const da=hav(a,p),db=hav(p,b);return da>1&&db>1&&da+db<=d*1.3}).sort((x,y)=>hav(a,x)-hav(a,y)).slice(0,20)}
async function rotaEstrada(pts){
  const url=OSRM+pts.map(p=>`${(+p[1]).toFixed(5)},${(+p[0]).toFixed(5)}`).join(";")+"?overview=full&geometries=geojson";
  const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),20000);
  try{const r=await fetch(url,{signal:ctl.signal});if(!r.ok)throw new Error("HTTP "+r.status);const j=await r.json();
    if(j.code!=="Ok"||!j.routes||!j.routes[0])throw new Error(j.code||"sem rota");
    return simplify(j.routes[0].geometry.coordinates.map(c=>[+c[1].toFixed(5),+c[0].toFixed(5)]),30,4000)}
  finally{clearTimeout(tm)}
}
async function refazerPelaEstrada(t){
  const tr=trechosRetos(t);if(!tr.length)return;
  if(!navigator.onLine){toast("Precisa de internet pra buscar o caminho pelas estradas. Tente quando tiver sinal.");return}
  toast("Buscando o caminho pelas estradas…",8000);
  const antes=JSON.parse(JSON.stringify(t.segs));let feitos=0,falhas=0,kmRota=0;
  /* de trás pra frente, pra os índices não mudarem */
  const ord=[...tr].sort((x,y)=>y.si-x.si||(y.i||0)-(x.i||0));
  for(const g of ord){
    try{const rota=await rotaEstrada([g.a,...viasEntre(t,g.a,g.b),g.b]);if(rota.length<2)throw 0;const meio=rota.slice(1,-1);
      if(g.entre){const A=t.segs[g.si-1],B=t.segs[g.si];t.segs.splice(g.si-1,2,A.concat(meio,B))}
      else t.segs[g.si].splice(g.i,0,...meio);
      feitos++;kmRota+=segKm(rota)}catch(e){falhas++}
  }
  if(!feitos){toast("Não consegui buscar o caminho agora. Tente de novo daqui a pouco.");return}
  if(!t.segsOriginais)t.segsOriginais=antes;
  t.kmEstimado=+((t.kmEstimado||0)+kmRota).toFixed(1);
  recomputeStopKm(t);save();renderTrip();
  toast(falhas?`Refiz ${plural(feitos,"trecho","trechos")} pela estrada. ${plural(falhas,"não deu","não deram")} certo: tente de novo.`:"Pronto: o trecho sem GPS agora segue as estradas (estimado).",5000);
}
function desfazerEstrada(t){if(!t.segsOriginais)return;t.segs=t.segsOriginais;delete t.segsOriginais;delete t.kmEstimado;delete t.desenhada;recomputeStopKm(t);save();renderTrip();toast("Voltou o trajeto como foi gravado.")}
/* viagem sem trajeto nenhum (ex.: a gravação não salvou): desenha pela estrada saindo de casa e passando pelas paradas */
function pontosParaDesenhar(t){
  const ps=sortedStops(t).filter(s=>s.lat!=null).map(s=>({p:[s.lat,s.lon],o:(s.data||"")+(s.hora||"")}))
    .concat(DB.checkins.filter(c=>c.viagemId===t.id&&c.lat!=null).map(c=>({p:[c.lat,c.lon],o:(c.data||"")+(c.hora||"")})));
  ps.sort((a,b)=>a.o.localeCompare(b.o));const out=ps.map(x=>x.p);
  if(out.length&&hav(casa(),out[0])>5)out.unshift(casa());
  return out.length>=2?out.slice(0,25):null;
}
async function desenharPelaEstrada(t){
  const pts=pontosParaDesenhar(t);if(!pts)return;
  if(!navigator.onLine){toast("Precisa de internet pra buscar o caminho pelas estradas. Tente quando tiver sinal.");return}
  toast("Buscando o caminho pelas estradas…",8000);
  try{const rota=await rotaEstrada(pts);t.segs=[rota];t.segsOriginais=[];t.kmEstimado=+segKm(rota).toFixed(1);t.desenhada=true;
    recomputeStopKm(t);save();renderTrip();toast("Trajeto desenhado pelas estradas (estimado). Confira no mapa.",5000)}
  catch(e){toast("Não consegui buscar o caminho agora. Tente de novo daqui a pouco.")}
}
function renderReta(t){
  const box=$("vRetaBox");if(!box)return;
  if(t.planejada){box.hidden=true;return}
  const temTrajeto=!!(t.segs&&t.segs.length);
  /* trajeto traçado pela estrada tem retas longas de verdade (rodovia sem curva): não é buraco do GPS */
  const tr=t.desenhada?[]:trechosRetos(t);
  let h="";
  if(tr.length){const km=tr.reduce((a,g)=>a+g.d,0);
    h+=`<b>${tr.length===1?"Um trecho ficou em linha reta":plural(tr.length,"trecho ficou","trechos ficaram")+" em linha reta"} (${fmtKm(km)} km)</b>
    <p class="note">É o pedaço em que o GPS não gravou. O app pode buscar o caminho pelas estradas e encaixar no lugar, passando pelas paradas que ficam no meio. Fica marcado como estimado.</p>
    <button class="btn btn-ember btn-sm" type="button" id="vRetaBtn">Refazer pela estrada</button>`}
  else if(!temTrajeto){h+=`<b>Esta viagem não tem trajeto</b>
    <p class="note">Marque a saída, as paradas e a chegada, e o app traça o caminho pelas estradas.${pontosParaDesenhar(t)?" Já começa com as paradas e check-ins desta viagem.":""} Fica marcado como estimado.</p>
    <button class="btn btn-ember btn-sm" type="button" id="vDesenharBtn">${ic("route",18)}Montar trajeto pela estrada</button>`}
  const sep=()=>h?'<hr style="border:0;border-top:1px solid var(--line);margin:12px 0">':"";
  if(t.desenhada&&temTrajeto){h+=`${sep()}<b>Trajeto traçado pelas estradas</b>
    <p class="note">Uns ${fmtKm(gpsKm(t))} km pelo caminho das estradas (estimado), não gravados pelo GPS.${t.kmManual>0?` Nos números da viagem vale o que você digitou: ${fmtKm(t.kmManual)} km.`:""}</p>
    <button class="btn btn-sm" type="button" id="vRotaEdit">${ic("edit",16)}Editar trajeto</button>`}
  else if(t.kmEstimado){h+=`${sep()}<p class="note">Inclui ${fmtKm(t.kmEstimado)} km refeitos pela estrada (estimado), onde o GPS não gravou.</p>
    ${t.segsOriginais?`<button class="btn btn-sm btn-ghost" type="button" id="vRetaUndo">Desfazer</button>`:""}`}
  box.innerHTML=h;box.hidden=!h;
  if($("vRetaBtn"))$("vRetaBtn").onclick=e=>{e.target.disabled=true;refazerPelaEstrada(t).finally(()=>{if($("vRetaBtn"))$("vRetaBtn").disabled=false})};
  if($("vDesenharBtn"))$("vDesenharBtn").onclick=()=>openRotaSheet(t.id);
  if($("vRotaEdit"))$("vRotaEdit").onclick=()=>openRotaSheet(t.id);
  if($("vRetaUndo"))$("vRetaUndo").onclick=()=>desfazerEstrada(t);
}
