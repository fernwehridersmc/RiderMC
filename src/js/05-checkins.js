/* ================= check-ins ================= */
let editCk=null;
function openCkSheet(o){
  const c=o.id?DB.checkins.find(x=>x.id===o.id):null;
  editCk=c?{...c,_fotoNova:null,_fotoVelha:c.foto}:{id:uid("ck"),nome:"",cidade:"",uf:"",lat:null,lon:null,data:o.data||todayISO(),hora:nowHM(),foto:null,obs:"",viagemId:o.viagemId!==undefined?o.viagemId:(REC&&REC.ativo?"__rec":tripForDate(o.data||todayISO())),criado:Date.now(),_novo:true,_fotoNova:null};
  $("shCkT").textContent=c?"Editar check-in":"Check-in";
  $("ckNome").value=editCk.nome;$("ckCidade").value=editCk.cidade;$("ckData").value=editCk.data||"";$("ckHora").value=editCk.hora||"";$("ckObs").value=editCk.obs||"";
  $("ckUf").innerHTML=`<option value="">—</option>`+UFS.map(u=>`<option value="${u}"${u===editCk.uf?" selected":""}>${u} · ${esc(ufNome(u))}</option>`).join("")+`<option value="EX"${editCk.uf==="EX"?" selected":""}>Fora do Brasil</option>`;
  const vs=[...DB.viagens].filter(v=>!v.planejada).sort(sortTrips);
  $("ckTrip").innerHTML=(REC&&REC.ativo?`<option value="__rec"${editCk.viagemId==="__rec"?" selected":""}>A viagem que está sendo gravada</option>`:"")+`<option value="">Nenhuma</option>`+vs.map(v=>`<option value="${v.id}"${v.id===editCk.viagemId?" selected":""}>${esc(v.nome)} · ${esc(fmtPeriodo(v.inicio,v.fim))}</option>`).join("");
  $("ckDelRow").hidden=!c;armDel($("ckDel"),"Apagar check-in",delCk);
  ckLoc();ckThumb();openSheet("shCk");
  if(editCk._novo&&o.gps!==false)ckGps(true);
}
function ckLoc(){const l=$("ckLoc");if(editCk.lat==null){l.textContent="Sem localização";l.className="loc"}else{l.textContent=`Localização marcada${editCk.uf?" · "+ufNome(editCk.uf):""}`;l.className="loc ok"}}
async function ckThumb(){const box=$("ckThumb");box.innerHTML="";const f=editCk._fotoNova||editCk.foto;if(!f)return;
  thumbsEditor(box,[f],()=>{if(editCk._fotoNova){fotoDel(editCk._fotoNova).catch(()=>{});editCk._fotoNova=null}else editCk.foto=null;ckThumb()})}
async function ckSetPos(lat,lon,auto){
  editCk.lat=+lat.toFixed(6);editCk.lon=+lon.toFixed(6);
  const uf=ufDe(lat,lon);if(uf){editCk.uf=uf;$("ckUf").value=uf}else if(!editCk.uf){editCk.uf="EX";$("ckUf").value="EX"}
  ckLoc();$("ckLoc").textContent+=" · buscando o nome do lugar…";
  const r=await nomeDoLugar(lat,lon);
  if(r.uf&&UFS.includes(r.uf)){editCk.uf=r.uf;$("ckUf").value=r.uf}
  if(r.cidade&&(!$("ckCidade").value||auto))$("ckCidade").value=r.cidade;
  if(r.nome&&!$("ckNome").value&&r.nome!==r.cidade)$("ckNome").placeholder=r.nome;
  ckLoc();if(!r.cidade)$("ckLoc").textContent+=" · sem internet: escreva a cidade";
}
async function ckGps(auto){$("ckLoc").textContent="Buscando sinal de GPS…";$("ckLoc").className="loc";
  try{const p=await gpsAgora();await ckSetPos(p.lat,p.lon,auto)}catch(e){ckLoc();if(!auto)toast(e.message);else $("ckLoc").textContent="Sem GPS agora: toque em Escolher no mapa"}}
$("ckGps").onclick=()=>ckGps(false);
$("ckPick").onclick=()=>{const keep=readCk();closeSheet("shCk");openPick(editCk.lat!=null?editCk:null,async p=>{Object.assign(editCk,keep);openSheet("shCk");await ckSetPos(p.lat,p.lon,true)},"Onde foi o check-in?")};
function readCk(){return{nome:$("ckNome").value.trim(),cidade:$("ckCidade").value.trim(),uf:$("ckUf").value,data:$("ckData").value,hora:$("ckHora").value,obs:$("ckObs").value.trim(),viagemId:$("ckTrip").value||null}}
$("ckFoto").addEventListener("change",async e=>{const f=[...e.target.files];e.target.value="";if(!f.length)return;
  const ids=await guardarFotos(f.slice(0,1));if(!ids.length)return;if(editCk._fotoNova)fotoDel(editCk._fotoNova).catch(()=>{});editCk._fotoNova=ids[0];ckThumb()});
$("shCk").addEventListener("fechou",()=>{if(editCk&&editCk._fotoNova){fotoDel(editCk._fotoNova).catch(()=>{});editCk._fotoNova=null}});
$("fCk").addEventListener("submit",async e=>{
  e.preventDefault();Object.assign(editCk,readCk());
  if(editCk.lat==null&&!editCk.cidade){toast("Marque onde foi (GPS ou mapa) ou escreva a cidade.");return}
  if(editCk.data&&editCk.data>todayISO()){toast("A data está no futuro.");return}
  if(editCk._fotoNova){if(editCk._fotoVelha&&editCk._fotoVelha!==editCk._fotoNova){fotoDel(editCk._fotoVelha).catch(()=>{});urlCache.delete(editCk._fotoVelha)}editCk.foto=editCk._fotoNova}
  else if(!editCk.foto&&editCk._fotoVelha){fotoDel(editCk._fotoVelha).catch(()=>{});urlCache.delete(editCk._fotoVelha)}
  const novo=editCk._novo,ufAntes=ufsVisitados();
  const c={id:editCk.id,nome:editCk.nome,cidade:editCk.cidade,uf:editCk.uf,lat:editCk.lat,lon:editCk.lon,data:editCk.data,hora:editCk.hora,foto:editCk.foto||null,obs:editCk.obs,viagemId:editCk.viagemId,criado:editCk.criado};
  if(c.viagemId==="__rec"){c.viagemId=null;if(REC){(REC.ckIds=REC.ckIds||[]).push(c.id);recSave(true)}}
  editCk._fotoNova=null;
  const i=DB.checkins.findIndex(x=>x.id===c.id);if(i>=0)DB.checkins[i]=c;else DB.checkins.push(c);
  save();closeSheet("shCk");
  const ufNovo=novo&&c.uf&&UFS.includes(c.uf)&&!ufAntes.has(c.uf);
  toast(ufNovo?`Estado novo no mapa: ${ufNome(c.uf)}! ${ufsVisitados().size}/27 🇧🇷`:novo?"Check-in feito!":"Check-in atualizado.",4500);
  render();celebrar();
});
async function delCk(){const c=DB.checkins.find(x=>x.id===editCk.id);if(c&&c.foto){fotoDel(c.foto).catch(()=>{})}
  DB.checkins=DB.checkins.filter(x=>x.id!==editCk.id);save();closeSheet("shCk");toast("Check-in apagado.");render()}

/* --- mapa do Brasil (desenhado no app, funciona offline) --- */
const BRP=(()=>{let x0=180,x1=-180,y0=90,y1=-90;
  if(typeof BR_UF!=="undefined")Object.values(BR_UF).forEach(v=>v.r.forEach(r=>r.forEach(([x,y])=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)})));
  const k=Math.cos(15*Math.PI/180);const W=1000,pad=30;const sc=(W-2*pad)/((x1-x0)*k);const H=Math.round((y1-y0)*sc+2*pad);
  return{W,H,X:lon=>pad+(lon-x0)*k*sc,Y:lat=>pad+(y1-lat)*sc}})();
function ufPath(uf){return BR_UF[uf].r.map(r=>"M"+r.map(([x,y])=>BRP.X(x).toFixed(1)+" "+BRP.Y(y).toFixed(1)).join("L")+"Z").join("")}
let ckFiltro="";
async function renderCheckins(){
  const vis=ufsVisitados();const cks=[...DB.checkins].sort((a,b)=>((b.data||"")+(b.hora||"")).localeCompare((a.data||"")+(a.hora||"")));
  const inBR=cks.filter(c=>c.lat!=null&&c.uf!=="EX");
  /* fotos maiores quando são poucas */
  const R=inBR.length>40?14:inBR.length>15?19:25;
  let svg=`<svg viewBox="0 0 ${BRP.W} ${BRP.H}" role="img" aria-label="Mapa do Brasil com ${vis.size} estados visitados e ${inBR.length} check-ins"><defs>`;
  const pins=[];
  for(const c of[...inBR].reverse()){const u=await fotoURL(c.foto);const x=BRP.X(c.lon),y=BRP.Y(c.lat);pins.push({c,u,x,y})}
  pins.forEach((p,i)=>svg+=`<clipPath id="cp${i}"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${R}"/></clipPath>`);
  svg+=`</defs>`;
  svg+=Object.keys(BR_UF).map(uf=>`<path class="uf${vis.has(uf)?" on":""}" d="${ufPath(uf)}" stroke-width="${vis.has(uf)?2.4:1.2}" data-uf="${uf}"><title>${esc(BR_UF[uf].n)}</title></path>`).join("");
  svg+=Object.keys(BR_UF).filter(u=>vis.has(u)).map(uf=>{const r=BR_UF[uf].r.reduce((a,b)=>b.length>a.length?b:a);let sx=0,sy=0;r.forEach(([x,y])=>{sx+=x;sy+=y});return`<text x="${BRP.X(sx/r.length).toFixed(0)}" y="${BRP.Y(sy/r.length).toFixed(0)}" fill="#FF8A62" font-family="Plex Mono,monospace" font-weight="700" font-size="20" text-anchor="middle" opacity=".75">${uf}</text>`}).join("");
  pins.forEach((p,i)=>{svg+=p.u?`<g data-ck="${p.c.id}" style="cursor:pointer"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${R+4}" fill="#FF6A3D"/><image href="${p.u}" x="${(p.x-R).toFixed(1)}" y="${(p.y-R).toFixed(1)}" width="${R*2}" height="${R*2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#cp${i})"/></g>`
    :`<g data-ck="${p.c.id}" style="cursor:pointer"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${R*0.6}" fill="#FF6A3D" stroke="#fff" stroke-width="3"/></g>`});
  svg+=`</svg>`;
  $("brBox").innerHTML=svg+`<div class="brlegend"><span><b>${vis.size}</b>/27 estados</span><span><b>${cks.length}</b> check-ins</span><span><b>${new Set(cks.map(c=>(c.cidade||"").toLowerCase()).filter(Boolean)).size}</b> cidades</span></div>`;
  $("brBox").querySelectorAll("[data-ck]").forEach(g=>g.addEventListener("click",()=>{const c=DB.checkins.find(x=>x.id===g.dataset.ck);if(!c)return;fotoURL(c.foto).then(u=>{if(u)openViewer(u,`${c.nome||c.cidade||"Check-in"} · ${[c.cidade,c.uf].filter(Boolean).join("/")} · ${fmtData(c.data)}`);else openCkSheet({id:c.id})})}));
  $("brBox").querySelectorAll("path[data-uf]").forEach(p=>p.addEventListener("click",()=>{ckFiltro=ckFiltro===p.dataset.uf?"":p.dataset.uf;renderCkList()}));
  renderCkList();
}
function renderCkList(){
  const vis=ufsVisitados();const cks=[...DB.checkins].sort((a,b)=>((b.data||"")+(b.hora||"")).localeCompare((a.data||"")+(a.hora||"")));
  const ufs=[...vis].sort();
  $("ckUfs").innerHTML=ufs.length?[["","Todos"],...ufs.map(u=>[u,`${u} · ${cks.filter(c=>c.uf===u).length}`])].map(([u,n])=>`<button type="button" class="chip" aria-pressed="${ckFiltro===u}" data-cf="${u}">${n}</button>`).join(""):"";
  $("ckUfs").querySelectorAll("[data-cf]").forEach(b=>b.onclick=()=>{ckFiltro=b.dataset.cf;renderCkList()});
  const list=cks.filter(c=>!ckFiltro||c.uf===ckFiltro);
  $("ckList").innerHTML=list.length?list.map(c=>{const v=c.viagemId?DB.viagens.find(x=>x.id===c.viagemId):null;
    return`<button type="button" class="trip" data-ckl="${c.id}"><span class="thumb" data-ckf="${c.foto||""}" style="display:flex;align-items:center;justify-content:center;color:var(--ember)">${ic("flag",24)}</span><span class="t"><b>${esc(c.nome||c.cidade||"Check-in")}</b><small>${esc([c.cidade,c.uf==="EX"?"fora do Brasil":ufNome(c.uf)].filter(Boolean).join(", "))} · ${esc(fmtData(c.data))}${v?" · "+esc(v.nome):""}</small></span><span class="badge ember">${esc(c.uf||"?")}</span></button>`}).join("")
    :`<div class="empty"><b>Nenhum check-in ${ckFiltro?"nesse estado":"ainda"}</b>Em cada lugar especial, toque em Check-in e tire uma foto. Ela aparece aqui no mapa do Brasil.</div>`;
  $("ckList").querySelectorAll("[data-ckl]").forEach(b=>b.onclick=()=>openCkSheet({id:b.dataset.ckl}));
  $("ckList").querySelectorAll("[data-ckf]").forEach(async s=>{const u=await fotoURL(s.dataset.ckf);if(u)s.innerHTML=`<img src="${u}" alt="" style="width:100%;height:100%;object-fit:cover">`});
}
$("ckAdd").onclick=()=>openCkSheet({});
let mapCk=null,layCk=null;
$("ckMapReal").onclick=async()=>{
  let box=$("ckMapBox");
  if(box){box.remove();mapCk=null;$("ckMapReal").innerHTML=`${ic("map",18)}Ver no mapa de ruas`;return}
  box=document.createElement("div");box.id="ckMapBox";box.className="map tall";$("brBox").after(box);$("ckMapReal").innerHTML=`${ic("map",18)}Esconder mapa de ruas`;
  mapCk=mkMap(box);layCk=L.layerGroup().addTo(mapCk);const pts=[];
  for(const c of DB.checkins){if(c.lat==null)continue;pts.push([c.lat,c.lon]);const u=await fotoURL(c.foto);
    const m=L.marker([c.lat,c.lon],{icon:photoIcon(u,c.uf)}).addTo(layCk);const div=document.createElement("div");
    div.innerHTML=`<b>${esc(c.nome||c.cidade||"Check-in")}</b>${esc([c.cidade,c.uf].filter(Boolean).join("/"))} · ${esc(fmtData(c.data))}<div class="row" style="margin-top:8px"><button class="btn btn-sm" type="button">Editar</button><a class="btn btn-sm" href="${wazeURL(c.lat,c.lon)}" target="_blank" rel="noopener">Waze</a></div>`;
    div.querySelector("button").onclick=()=>openCkSheet({id:c.id});m.bindPopup(div)}
  setTimeout(()=>{mapCk.invalidateSize();if(pts.length)mapCk.fitBounds(L.latLngBounds(pts),{padding:[30,30],maxZoom:12})},50);
};
/* imagem do mapa pra postar */
$("ckShare").onclick=async()=>{
  try{await document.fonts.ready}catch(e){}
  const cv=$("ckCanvas");const W=1080,H=1350;const c=cv.getContext("2d");const vis=ufsVisitados();
  const F=(w,s,m,st)=>{if("fontStretch"in c)c.fontStretch=st||"normal";return`${w} ${s}px ${m?'"Plex Mono", monospace':'"Archivo", "Arial Narrow", sans-serif'}`};
  const g=c.createRadialGradient(W*.8,H*.1,40,W*.5,H*.5,H);g.addColorStop(0,"#3A1E15");g.addColorStop(.6,"#0D1416");c.fillStyle=g;c.fillRect(0,0,W,H);
  c.save();c.globalAlpha=.14;c.strokeStyle="#FF8A62";topoPaths(W,H,11,12).forEach((d,i)=>{c.lineWidth=i%4===3?2.4:1.2;c.stroke(new Path2D(d))});c.restore();
  const M=70;
  c.fillStyle="#FF8A62";c.font=F(700,30,true);c.fillText("FERNWEH VIAGENS",M,M+30);
  c.fillStyle="#fff";c.font=F(900,92,false,"expanded");c.fillText("NOSSO BRASIL",M,M+130);c.font=F(900,92,false,"expanded");c.fillText("DE MOTO",M,M+225);
  /* mapa */
  const top=M+270,bh=H-top-230,sc=Math.min((W-2*M)/BRP.W,bh/BRP.H),ox=(W-BRP.W*sc)/2;
  c.save();c.translate(ox,top);c.scale(sc,sc);
  Object.keys(BR_UF).forEach(uf=>{const p=new Path2D(ufPath(uf));c.fillStyle=vis.has(uf)?"#5A2A18":"#1C2A2E";c.fill(p);c.strokeStyle=vis.has(uf)?"#FF6A3D":"#33474D";c.lineWidth=vis.has(uf)?3:1.5;c.stroke(p)});
  const R=DB.checkins.length>40?16:DB.checkins.length>15?22:30;
  for(const ck of DB.checkins){if(ck.lat==null||ck.uf==="EX")continue;const x=BRP.X(ck.lon),y=BRP.Y(ck.lat);const u=await fotoURL(ck.foto);const im=u?await loadImg(u):null;
    c.beginPath();c.arc(x,y,R+5,0,7);c.fillStyle="#FF6A3D";c.fill();
    if(im){c.save();c.beginPath();c.arc(x,y,R,0,7);c.clip();const s2=Math.max(2*R/im.naturalWidth,2*R/im.naturalHeight);c.drawImage(im,x-im.naturalWidth*s2/2,y-im.naturalHeight*s2/2,im.naturalWidth*s2,im.naturalHeight*s2);c.restore()}}
  c.restore();
  /* números */
  const by=H-200;const boxes=[[`${vis.size}/27`,"ESTADOS"],[String(DB.checkins.length),"CHECK-INS"],[fmtKm(reais().reduce((a,v)=>a+tripKm(v),0)),"KM RODADOS"]];
  const bw=(W-2*M-40)/3;boxes.forEach(([v,l],i)=>{const x=M+i*(bw+20);c.fillStyle="rgba(255,255,255,.06)";rrect(c,x,by,bw,120,18);c.fill();
    c.fillStyle="#fff";c.textAlign="center";c.font=F(700,52,true);c.fillText(v,x+bw/2,by+66);c.fillStyle="#93A39F";c.font=F(800,22);c.fillText(l,x+bw/2,by+100);c.textAlign="left"});
  c.fillStyle="rgba(238,240,234,.85)";c.font=F(700,28);c.textAlign="center";c.fillText([DB.perfil.insta,DB.perfil.ex?"Estrada X "+DB.perfil.ex:""].filter(Boolean).join("  ·  "),W/2,H-36);c.textAlign="left";
  const b=await new Promise(r=>cv.toBlob(r,"image/png"));if(!b){toast("Não consegui gerar a imagem.");return}
  const nome=`nosso-brasil-${todayISO()}.png`;
  if(NATIVE){await shareFile(b,nome,"Nosso Brasil de moto");return}
  const f=new File([b],nome,{type:"image/png"});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:"Nosso Brasil de moto"});return}catch(e){if(e&&e.name==="AbortError")return}}
  downloadBlob(b,nome);toast("Imagem salva em Downloads.");
};

/* ================= conquistas ================= */
function conquistas(){
  const vs=reais();const kmT=vs.reduce((a,v)=>a+tripKm(v),0);const maxKm=Math.max(0,...vs.map(tripKm));const maxD=Math.max(0,...vs.map(dias));
  const uf=ufsVisitados().size;const ck=DB.checkins.length;const mon=DB.monumentos.filter(m=>m.visitado).length;
  const alt=Math.max(0,...vs.map(v=>{const s=tripStats(v);return s&&s.eMax||0}));const fav=vs.reduce((a,v)=>a+(v.paradas||[]).filter(s=>s.fav).length,0);
  const posts=DB.posts.filter(p=>p.status==="postado").length;const grav=vs.filter(v=>v.gravada).length;
  const C=(id,nome,ok,meta,icon)=>({id,nome,ok:!!ok,meta,icon});
  return[
    C("primeira","Primeira viagem",vs.length>=1,"Registre a primeira viagem","route"),
    C("gravada","Gravada no app",grav>=1,"Grave uma viagem pelo app","rec"),
    C("km1k","1.000 km",kmT>=1000,`${fmtKm(kmT)} de 1.000 km`,"bike"),
    C("km5k","5.000 km",kmT>=5000,`${fmtKm(kmT)} de 5.000 km`,"bike"),
    C("km10k","10.000 km",kmT>=10000,`${fmtKm(kmT)} de 10.000 km`,"bike"),
    C("bate300","Bate e volta 300",maxKm>=300,`Maior viagem: ${fmtKm(maxKm)} km`,"route"),
    C("longa","Estradão: 1.000 km",maxKm>=1000,`Maior viagem: ${fmtKm(maxKm)} km`,"route"),
    C("fds","Fim de semana fora",maxD>=2,"Uma viagem de 2 dias ou mais","flag"),
    C("semana","Uma semana na estrada",maxD>=7,`Maior: ${plural(maxD,"dia","dias")}`,"flag"),
    C("serra","Lá em cima",alt>=1400,`Altitude máxima: ${fmtKm(alt)} m de 1.400`,"chart"),
    C("ck1","Primeiro check-in",ck>=1,"Faça um check-in com foto","flag"),
    C("ck10","10 check-ins",ck>=10,`${ck} de 10`,"flag"),
    C("uf3","3 estados",uf>=3,`${uf} de 3 estados`,"map"),
    C("uf7","Sul e Sudeste",uf>=7,`${uf} de 7 estados`,"map"),
    C("uf27","Brasil inteiro",uf>=27,`${uf} de 27 estados`,"map"),
    C("rb1","Primeiro carimbo",mon>=1,"Visite um Monumento Biker","stamp"),
    C("rb5","5 carimbos",mon>=5,`${mon} de 5 monumentos`,"stamp"),
    C("rb10","10 carimbos",mon>=10,`${mon} de 10 monumentos`,"stamp"),
    C("fav5","Bons achados",fav>=5,`${fav} de 5 lugares "vale voltar"`,"star"),
    C("post10","Criadores",posts>=10,`${posts} de 10 posts publicados`,"post")
  ];
}
function celebrar(){
  const cq=conquistas();const vistas=new Set(DB.conqVistas||[]);const novas=cq.filter(c=>c.ok&&!vistas.has(c.id));
  if(!novas.length)return;
  DB.conqVistas=[...vistas,...novas.map(c=>c.id)];save();
  setTimeout(()=>toast(`🏆 Conquista: ${novas.map(c=>c.nome).join(", ")}!`,5000),900);
}
function renderConquistas(){
  const cq=conquistas();const ok=cq.filter(c=>c.ok).length;
  $("conqProg").textContent=`${ok} de ${cq.length} conquistadas`;
  $("conqList").innerHTML=cq.map(c=>`<div class="patch${c.ok?" ok":""}"><div class="p">${ic(c.icon,34)}</div><b>${esc(c.nome)}</b><small>${c.ok?"Conquistada":esc(c.meta)}</small></div>`).join("");
}
