/* ================= GPX ================= */
function simplify(pts,minM=12,max=2500){if(pts.length<3)return pts;const out=[pts[0]];let last=pts[0];for(let i=1;i<pts.length-1;i++){if(hav(last,pts[i])*1000>=minM){out.push(pts[i]);last=pts[i]}}out.push(pts[pts.length-1]);if(out.length>max){const st=Math.ceil(out.length/max);return out.filter((_,i)=>i%st===0||i===out.length-1)}return out}
function parseGPX(text,fname){
  const xml=new DOMParser().parseFromString(text,"application/xml");
  if(xml.getElementsByTagName("parsererror").length)throw new Error(`"${fname}" não é um GPX válido.`);
  const tag=(el,n)=>el.getElementsByTagNameNS("*",n);
  const raw=[];
  const grab=list=>{const pts=[];for(const p of list){const la=+p.getAttribute("lat"),lo=+p.getAttribute("lon");if(!isFinite(la)||!isFinite(lo))continue;
    const e=tag(p,"ele")[0],tm=tag(p,"time")[0];const ele=e?parseFloat(e.textContent):NaN;const t=tm?Date.parse(tm.textContent.trim()):NaN;
    pts.push({la,lo,ele:isFinite(ele)?ele:null,t:isFinite(t)?t:null})}return pts};
  for(const s of tag(xml,"trkseg")){const pts=grab(tag(s,"trkpt"));if(pts.length>1)raw.push(pts)}
  if(!raw.length)for(const r of tag(xml,"rte")){const pts=grab(tag(r,"rtept"));if(pts.length>1)raw.push(pts)}
  if(!raw.length)throw new Error(`"${fname}" não tem trajeto gravado (só pontos soltos).`);
  const segs=raw.map(s=>s.map(p=>[p.la,p.lo]));
  let times=raw.flat().map(p=>p.t).filter(t=>t!=null);
  const nm=tag(xml,"trk")[0]?tag(tag(xml,"trk")[0],"name")[0]:null;
  const nm2=tag(xml,"metadata")[0]?tag(tag(xml,"metadata")[0],"name")[0]:null;
  const name=(nm&&nm.textContent.trim())||(nm2&&nm2.textContent.trim())||fname.replace(/\.gpx$/i,"");
  times=times.map(t=>new Date(t)).sort((a,b)=>a-b);
  return{name,segs:segs.map(s=>simplify(s).map(p=>[+p[0].toFixed(5),+p[1].toFixed(5)])),stats:gpxStats(raw),ini:times[0]?localISO(times[0]):"",fim:times.length?localISO(times[times.length-1]):""};
}
function gpxStats(raw){
  let km=0,mov=0,movKm=0,tot=0,vmax=0,eMax=null,eMin=null,gain=0,loss=0;const dias={};const prof=[];let temT=false,temE=false;
  for(const s of raw){
    let ref=null;let accKm=km;
    for(let i=0;i<s.length;i++){const p=s[i];
      if(p.ele!=null){temE=true;eMax=eMax==null?p.ele:Math.max(eMax,p.ele);eMin=eMin==null?p.ele:Math.min(eMin,p.ele);
        if(ref==null)ref=p.ele;else if(p.ele-ref>=4){gain+=p.ele-ref;ref=p.ele}else if(ref-p.ele>=4){loss+=ref-p.ele;ref=p.ele}}
      if(i>0){const q=s[i-1];const d=hav([q.la,q.lo],[p.la,p.lo]);accKm+=d;
        const dia=p.t!=null?localISO(new Date(p.t)):"";if(dia)dias[dia]=(dias[dia]||0)+d;
        if(p.t!=null&&q.t!=null){temT=true;const dt=(p.t-q.t)/1000;if(dt>0&&dt<10800)tot+=dt;if(dt>0&&dt<600){const v=d/dt*3600;if(v>4){mov+=dt;movKm+=d}}}}
      if(p.ele!=null)prof.push([accKm,p.ele]);
    }
    for(let i=0;i<s.length;i++){if(s[i].t==null)continue;let d=0;let k=i;
      while(k+1<s.length&&s[k+1].t!=null&&s[k+1].t-s[i].t<=20000){d+=hav([s[k].la,s[k].lo],[s[k+1].la,s[k+1].lo]);k++}
      if(k+1<s.length&&s[k+1].t!=null){d+=hav([s[k].la,s[k].lo],[s[k+1].la,s[k+1].lo]);k++;const dt=(s[k].t-s[i].t)/1000;if(dt>=15&&dt<120){const v=d/dt*3600;if(v<250)vmax=Math.max(vmax,v)}}}
    km=accKm;
  }
  return{km,mov:Math.round(mov),movKm,tot:Math.round(tot),vmax,eMax,eMin,gain:Math.round(gain),loss:Math.round(loss),dias,prof:resample(prof,240),temT,temE};
}
function resample(prof,n){if(prof.length<=n)return prof.map(p=>[+p[0].toFixed(2),Math.round(p[1])]);const out=[];const last=prof[prof.length-1][0];let j=0;
  for(let i=0;i<n;i++){const x=last*i/(n-1);while(j<prof.length-1&&prof[j+1][0]<x)j++;
    let mx=prof[j][1];let k=j;while(k<prof.length&&prof[k][0]<=x+last/n){mx=Math.max(mx,prof[k][1]);k++}
    out.push([+x.toFixed(2),Math.round(mx)])}return out}
function tripStats(t){
  const g=t.gpx||[];if(!g.length)return null;
  const o={km:0,mov:0,movKm:0,tot:0,vmax:0,eMax:null,eMin:null,gain:0,loss:0,dias:{},prof:[],temT:false,temE:false};
  for(const s of g){o.mov+=s.mov;o.movKm+=s.movKm;o.tot+=s.tot;o.vmax=Math.max(o.vmax,s.vmax);o.gain+=s.gain;o.loss+=s.loss;
    if(s.eMax!=null)o.eMax=o.eMax==null?s.eMax:Math.max(o.eMax,s.eMax);if(s.eMin!=null)o.eMin=o.eMin==null?s.eMin:Math.min(o.eMin,s.eMin);
    for(const[d,k]of Object.entries(s.dias||{}))o.dias[d]=(o.dias[d]||0)+k;
    const off=o.km;(s.prof||[]).forEach(p=>o.prof.push([p[0]+off,p[1]]));o.km+=s.km;o.temT=o.temT||s.temT;o.temE=o.temE||s.temE}
  o.prof=resample(o.prof,300);return o;
}
async function readGPXFiles(files){
  const res=[],errs=[];
  for(const f of files){try{res.push(parseGPX(await f.text(),f.name))}catch(e){errs.push(e.message||`Erro lendo "${f.name}".`)}}
  if(errs.length)toast(errs[0]);
  return res;
}
function nextColor(){return ROUTE_COLORS[DB.viagens.length%ROUTE_COLORS.length]}
async function importNewTrip(files){
  const gs=await readGPXFiles(files);if(!gs.length)return;
  gs.sort((a,b)=>(a.ini||"").localeCompare(b.ini||""));
  const all=gs.map(g=>[g.ini,g.fim]).flat().filter(Boolean).sort();
  const t={id:uid("v"),nome:gs[0].name,inicio:all[0]||"",fim:all[all.length-1]||"",notas:"",cor:nextColor(),segs:gs.flatMap(g=>g.segs),gpx:gs.map(g=>g.stats),kmManual:null,paradas:[],criado:Date.now()};
  DB.viagens.push(t);save();closeSheet("shNovo");
  toast(`Viagem importada: ${fmtKm(tripKm(t))} km`);
  openTrip(t.id);celebrar();
}
["gpxNew","gpxQuick"].forEach(id=>$(id).addEventListener("change",async e=>{const files=[...e.target.files];e.target.value="";if(files.length)await importNewTrip(files)}));
$("gpxAdd").addEventListener("change",async e=>{
  const files=[...e.target.files];e.target.value="";const t=cur();if(!t||!files.length)return;
  const gs=await readGPXFiles(files);if(!gs.length)return;
  t.segs=(t.segs||[]).concat(gs.flatMap(g=>g.segs));t.gpx=(t.gpx||[]).concat(gs.map(g=>g.stats));
  for(const g of gs){if(g.ini){const ds=[t.inicio,t.fim,g.ini,g.fim].filter(Boolean).sort();t.inicio=ds[0];t.fim=ds[ds.length-1]}}
  recomputeStopKm(t);save();toast(`Trecho adicionado. Total: ${fmtKm(tripKm(t))} km`);renderTrip();
});
async function importShared(){
  if(!/[?&]compartilhado=1/.test(location.search))return;
  history.replaceState(null,"",location.pathname);
  try{
    const c=await caches.open("compartilhados");const ks=await c.keys();const files=[];
    for(const k of ks){const r=await c.match(k);const txt=await r.text();files.push({name:decodeURIComponent(r.headers.get("X-Nome")||"viagem.gpx"),text:async()=>txt});await c.delete(k)}
    if(files.length)await importNewTrip(files);else toast("Não chegou nenhum arquivo. Tente compartilhar de novo.");
  }catch(err){toast("Não consegui ler o arquivo compartilhado.")}
}
function flatRoute(t){const pts=[];let acc=0;(t.segs||[]).forEach(s=>{s.forEach((p,i)=>{if(i>0)acc+=hav(s[i-1],p);pts.push({p,km:acc})})});return pts}
function snap(t,lat,lon){
  const fr=flatRoute(t);if(!fr.length)return{lat,lon,km:null};
  let best=null,bd=Infinity;
  for(const q of fr){const d=hav([lat,lon],q.p);if(d<bd){bd=d;best=q}}
  if(bd<=3)return{lat:best.p[0],lon:best.p[1],km:best.km};
  return{lat,lon,km:bd<=30?best.km:null};
}
function recomputeStopKm(t){(t.paradas||[]).forEach(s=>{if(s.lat!=null){s.km=snap(t,s.lat,s.lon).km}})}

/* ================= navegação ================= */
let screen="inicio",curId=null,vTab="diario";
const SCREENS=["inicio","viagens","viagem","gravar","moto","mais","checkins","resumo","gastos","rota","conquistas","favoritos","galeria","posts","arte","docs","sos","revisar","ajustes","backup"];
const TAB_OF={viagem:"viagens",arte:"viagens",checkins:"mais",resumo:"mais",gastos:"mais",rota:"mais",conquistas:"mais",favoritos:"mais",galeria:"mais",posts:"mais",docs:"mais",sos:"mais",revisar:"mais",ajustes:"mais",backup:"mais"};
const BACK={viagem:"viagens",arte:"viagem",checkins:"mais",resumo:"mais",gastos:"mais",rota:"mais",conquistas:"mais",favoritos:"mais",galeria:"mais",posts:"mais",docs:"mais",sos:"mais",revisar:"mais",ajustes:"mais",backup:"mais"};
const cur=()=>DB.viagens.find(v=>v.id===curId);
function go(s,keepScroll){
  if(placing)stopPlacing();
  screen=s;
  SCREENS.forEach(n=>$("scr-"+n).hidden=n!==s);
  const tab=TAB_OF[s]||s;
  document.querySelectorAll("nav.tabs button").forEach(b=>{if(b.dataset.go===tab)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
  render();
  if(!keepScroll)window.scrollTo(0,0);
}
const RENDER={inicio:()=>renderHome(),viagens:()=>renderViagens(),viagem:()=>renderTrip(),gravar:()=>renderRec(),moto:()=>renderMoto(),mais:()=>renderMais(),checkins:()=>renderCheckins(),
  resumo:()=>renderResumo(),gastos:()=>renderAllGastos(),rota:()=>renderRota(),conquistas:()=>renderConquistas(),favoritos:()=>renderFav(),galeria:()=>renderGaleria(),posts:()=>renderPosts(),
  arte:()=>renderArte(),docs:()=>renderDocs(),sos:()=>renderSos(),revisar:()=>renderRevisar(),ajustes:()=>renderAjustes(),backup:()=>renderBackup()};
function render(){try{RENDER[screen]&&RENDER[screen]()}catch(e){console.error(e);toast("Algo deu errado nesta tela. Tente de novo.")}updateDots()}
document.addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b&&!b.disabled)go(b.dataset.go)});
function openTrip(id){curId=id;const t=DB.viagens.find(v=>v.id===id);vTab=t&&t.planejada?"roteiro":"diario";go("viagem")}
$("vBack").onclick=()=>go("viagens");

/* ================= mapas ================= */
function darkUI(){const t=document.documentElement.dataset.theme;return t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches}
/* mapa de ruas: OpenStreetMap (grátis, sem chave). No tema escuro o próprio app escurece o mapa (filtro no CSS). */
const TILE_URL="https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTR='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
function mkMap(el,view){
  const m=L.map(el,{zoomControl:true,attributionControl:true});
  L.tileLayer(TILE_URL,{maxZoom:19,attribution:ATTR}).addTo(m);
  m.setView(view||casa(),8);return m}
function retileMaps(){document.documentElement.classList.toggle("mapdark",darkUI())}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{retileMaps();if(screen==="inicio")renderHome()});
function drawRoute(layer,segs,color,opts={}){
  const w=opts.w||5,lines=[];
  segs.forEach(s=>{if(s.length<2)return;
    L.polyline(s,{color:darkUI()?"#06090A":"#1B1210",weight:w+4,opacity:.8,lineCap:"round",lineJoin:"round",interactive:false}).addTo(layer);
    lines.push(L.polyline(s,{color,weight:w,opacity:1,lineCap:"round",lineJoin:"round"}).addTo(layer))});
  return lines;
}
function endIcon(start){return L.divIcon({className:"",html:`<div class="endpt${start?" start":""}"></div>`,iconSize:[15,15],iconAnchor:[7,7]})}
function stopIcon(s,n){const c=tipo(s.tipo).cor;return L.divIcon({className:"",html:`<div class="pin" style="background:${c}"><i>${n}</i></div>`,iconSize:[28,28],iconAnchor:[14,28],popupAnchor:[0,-26]})}
function monIcon(m){return L.divIcon({className:"",html:`<div class="monpin" style="background:${m.visitado?"#23744F":"#7A827D"}">${m.num??"★"}</div>`,iconSize:[24,24],iconAnchor:[12,12],popupAnchor:[0,-10]})}
function photoIcon(u,txt,n){const c=n>1?`<span class="cnt">${n}</span>`:"";return L.divIcon({className:"",html:u?`<div class="photopin"><img src="${u}" alt="">${c}</div>`:`<div class="photopin noimg">${esc(txt||"✓")}${c}</div>`,iconSize:[44,44],iconAnchor:[22,22],popupAnchor:[0,-20]})}
/* fotos no mapa de ruas: as que ficariam uma em cima da outra viram um grupo com o número;
   tocar no grupo aproxima o mapa até elas se separarem */
function clusterPhotos(map,items){
  if(map._ckc){map.off("zoomend",map._ckc.draw);map.removeLayer(map._ckc.g)}
  const g=L.layerGroup().addTo(map);
  const draw=()=>{g.clearLayers();const cl=[];
    for(const it of items){const p=map.latLngToLayerPoint([it.lat,it.lon]);const c=cl.find(c=>c.p.distanceTo(p)<46);if(c)c.items.push(it);else cl.push({p,items:[it]})}
    cl.forEach(c=>{const f=c.items[0];const m=L.marker([f.lat,f.lon],{icon:photoIcon(f.u,f.txt,c.items.length),zIndexOffset:500}).addTo(g);
      m.on("click",()=>{if(c.items.length>1){const b=L.latLngBounds(c.items.map(i=>[i.lat,i.lon]));
          if(map.getZoom()>=17||b.getNorthEast().distanceTo(b.getSouthWest())<15)f.open(c.items);else map.fitBounds(b.pad(0.4),{maxZoom:18})}
        else f.open(c.items)})})};
  map.on("zoomend",draw);map._ckc={g,draw};draw();return g;
}
async function ckItems(list){const out=[];for(const c of list){if(c.lat==null)continue;const u=await fotoURL(c.foto);
  out.push({lat:c.lat,lon:c.lon,u,txt:c.uf,open:its=>abrirFotosCk(its.map(i=>i.c)),c})}return out}
function abrirFotosCk(cs){const fs=cs.filter(c=>c.foto);if(fs.length){Promise.all(fs.map(c=>fotoURL(c.foto))).then(us=>openViewerList(fs.map((c,i)=>({u:us[i],cap:legendaCk(c)})).filter(x=>x.u),0))}else openCkSheet({id:cs[0].id})}
function legendaCk(c){return[c.nome||"",[c.cidade,c.uf].filter(Boolean).join("/"),fmtData(c.data)].filter(Boolean).join(" · ")}
function wazeURL(lat,lon){return`https://waze.com/ul?ll=${lat},${lon}&navigate=yes`}
function gmapsURL(lat,lon){return`https://www.google.com/maps/search/?api=1&query=${lat},${lon}`}

/* ================= desenhos: rota em miniatura e curvas de nível ================= */
function routeSVG(t,W,H,o={}){
  const segs=(t.segs||[]).filter(s=>s.length>1);let lines=segs;
  if(!segs.length){const ds=(t.destinos||[]).filter(d=>d.lat!=null).map(d=>[d.lat,d.lon]);const ps=(t.paradas||[]).filter(s=>s.lat!=null).map(s=>[s.lat,s.lon]);
    const L2=(t.planejada?[casa()]:[]).concat(ds.length?ds:ps);if(L2.length>1)lines=[L2];else return""}
  let la0=90,la1=-90,lo0=180,lo1=-180;lines.forEach(s=>s.forEach(([a,b])=>{la0=Math.min(la0,a);la1=Math.max(la1,a);lo0=Math.min(lo0,b);lo1=Math.max(lo1,b)}));
  const kx=Math.cos((la0+la1)/2*Math.PI/180),pad=o.pad??W*0.14,sx=Math.max((lo1-lo0)*kx,1e-4),sy=Math.max(la1-la0,1e-4);
  const sc=Math.min((W-2*pad)/sx,(H-2*pad)/sy),cx=W/2,cy=H/2,mx=(lo0+lo1)/2,my=(la0+la1)/2;
  const X=b=>(cx+(b-mx)*kx*sc).toFixed(1),Y=a=>(cy-(a-my)*sc).toFixed(1);
  const step=s=>{const n=Math.ceil(s.length/400);return s.filter((_,i)=>i%n===0||i===s.length-1)};
  const d=lines.map(s=>step(s).map((p,i)=>(i?"L":"M")+X(p[1])+" "+Y(p[0])).join("")).join("");
  const sw=o.w||Math.max(2,W/40);const dash=(!segs.length)?` stroke-dasharray="${sw*1.6} ${sw*1.4}"`:"";
  const f=lines[0][0],ls=lines[lines.length-1],l=ls[ls.length-1];
  return`<path d="${d}" fill="none" stroke="${o.case||"rgba(0,0,0,.55)"}" stroke-width="${sw+sw*0.9}" stroke-linecap="round" stroke-linejoin="round"/>`+
    `<path d="${d}" fill="none" stroke="${o.color||"#FF6A3D"}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${dash}/>`+
    (o.ends!==false?`<circle cx="${X(f[1])}" cy="${Y(f[0])}" r="${sw*1.3}" fill="#5CC493" stroke="#fff" stroke-width="${sw*0.5}"/><circle cx="${X(l[1])}" cy="${Y(l[0])}" r="${sw*1.3}" fill="#fff" stroke="#0D1416" stroke-width="${sw*0.5}"/>`:"");
}
/* curvas de nível procedurais (sempre iguais pra mesma semente) */
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296}}
function topoPaths(W,H,seed,n=9){
  const r=rng(seed);const out=[];
  const cx=W*(0.55+r()*0.35),cy=H*(0.25+r()*0.5);
  for(let i=1;i<=n;i++){const R=i*Math.max(W,H)/n*0.62;const pts=[];const ph=[r()*6.28,r()*6.28,r()*6.28];
    for(let k=0;k<=48;k++){const a=k/48*Math.PI*2;const rr=R*(1+0.13*Math.sin(3*a+ph[0])+0.07*Math.sin(5*a+ph[1])+0.04*Math.sin(9*a+ph[2]+i*0.4));
      pts.push([cx+Math.cos(a)*rr*1.25,cy+Math.sin(a)*rr*0.82])}
    out.push("M"+pts.map(p=>p[0].toFixed(1)+" "+p[1].toFixed(1)).join("L")+"Z")}
  return out;
}
function topoSVG(W,H,seed,color,op){return topoPaths(W,H,seed).map((d,i)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${i%4===3?1.6:0.8}" opacity="${op}"/>`).join("")}
function hashStr(s){let h=2166136261;for(const ch of String(s)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function thumbSVG(t){
  const dk=darkUI();const bg=dk?"#0D1416":"#E6E9E2";const tl=dk?"#2A3A3F":"#C9CFC5";
  return`<svg viewBox="0 0 80 80" aria-hidden="true"><rect width="80" height="80" fill="${bg}"/>${topoSVG(80,80,hashStr(t.id),tl,1)}${routeSVG(t,80,80,{w:3.2,pad:12,color:t.cor||"#FF6A3D",ends:false,case:dk?"rgba(0,0,0,.6)":"rgba(255,255,255,.85)"})}</svg>`}
function coverSVG(t){
  return`<svg class="art" viewBox="0 0 320 200" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="cg" cx="78%" cy="20%" r="80%"><stop offset="0" stop-color="#3A1E15"/><stop offset=".55" stop-color="#0D1416"/></radialGradient></defs>
    <rect width="320" height="200" fill="url(#cg)"/>${topoSVG(320,200,hashStr(t.id),"#FF8A62",.16)}${routeSVG(t,320,200,{w:4.5,pad:30,color:t.cor||"#FF6A3D"})}</svg>`}
