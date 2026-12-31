"use strict";
const $=id=>document.getElementById(id);
const APP_VER="2.16";
/* ---- app Android (Capacitor): plugins nativos, ou null no navegador ---- */
const CAP=window.Capacitor;
const NATIVE=!!(CAP&&CAP.isNativePlatform&&CAP.isNativePlatform());
const plug=n=>{try{return NATIVE&&CAP.registerPlugin?CAP.registerPlugin(n):null}catch(e){return null}};
const BG=plug("BackgroundGeolocation"),LNOT=plug("LocalNotifications"),FSYS=plug("Filesystem"),SHARE=plug("Share"),APPN=plug("App");
const OLD_KEY="fernweh_diario_v1",OLD_REC="fernweh_rec";
const ROUTE_COLORS=["#FF6A3D","#7EC6DE","#F2C14E","#5CC493","#C59BFF","#FF8FB1"];
const TIPOS=[
  {id:"posto",nome:"Posto",cor:"#2F7FD8"},
  {id:"comida",nome:"Comida",cor:"#E07A1F"},
  {id:"turistico",nome:"Ponto turístico",cor:"#1F9D6B"},
  {id:"monumento",nome:"Monumento",cor:"#8A4FD6"},
  {id:"pernoite",nome:"Pernoite",cor:"#3B4FB8"},
  {id:"outro",nome:"Outro",cor:"#6B7470"}
];
const tipo=id=>TIPOS.find(t=>t.id===id)||TIPOS[5];
const CATS=[
  {id:"combustivel",nome:"Combustível",cor:"#2F7FD8"},
  {id:"comida",nome:"Comida",cor:"#E07A1F"},
  {id:"hospedagem",nome:"Hospedagem",cor:"#3B4FB8"},
  {id:"pedagio",nome:"Pedágio",cor:"#C9A100"},
  {id:"manutencao",nome:"Manutenção",cor:"#C2303A"},
  {id:"outros",nome:"Outros",cor:"#6B7470"}
];
const cat=id=>CATS.find(c=>c.id===id)||CATS[5];
const CASA_PADRAO=[-26.2295,-52.6716]; /* Pato Branco */
/* Monumentos Bikers: lista oficial (consulta de 27/10/2026, numeração até 45).
   [nº, nome, cidade, UF, lat, lon, situação]. Posição = centro aproximado da cidade até a visita. */
const MON_VER=2;
const DEFAULT_MON=[
 [1,"Serpenteando Café","Bocaiúva do Sul","PR",-25.206,-49.115],
 [2,"Fábrica Cafeteria / Pandechanics","Curitiba","PR",-25.429,-49.271,"Em atualização na lista oficial"],
 [3,"Mirante do 12","Lauro Müller","SC",-28.393,-49.397],
 [4,"Rota 370","Urubici","SC",-28.015,-49.592],
 [5,"Parada Rota 218","Carlópolis","PR",-23.426,-49.722],
 [6,"Parada Rota Bike Café","Rio dos Cedros","SC",-26.738,-49.273],
 [7,"Container da Serra","Doutor Pedrinho","SC",-26.716,-49.483],
 [8,"Parada 261","Guapiara","SP",-24.185,-48.532],
 [9,"Posto Rota 090","Piraí do Sul","PR",-24.526,-49.946],
 [10,"Terrasul Motos","Jaguarão","RS",-32.566,-53.377],
 [11,"Pad Bier Cervejaria","Paranoá","DF",-15.773,-47.780],
 [12,"Centro Cultural Movimento","Socorro","SP",-22.591,-46.529],
 [13,"Rota 513","Ponta Grossa","PR",-25.095,-50.162],
 [14,"Parador 158","Itaara","RS",-29.601,-53.765],
 [15,"Garimpo em Atividade","Ametista do Sul","RS",-27.360,-53.183],
 [16,"Bar Original – Pier SP-270","Piraju","SP",-23.194,-49.384],
 [17,"Armazém Canastra","Piumhi","MG",-20.465,-45.958],
 [18,"Box 1200","Jundiaí","SP",-23.186,-46.884],
 [19,"Rancho Terra Crua","Salesópolis","SP",-23.532,-45.846],
 [20,"Casa Rural","Barra do Ribeiro","RS",-30.291,-51.301],
 [21,"Parada Penhasco","Penha","SC",-26.770,-48.646],
 [22,"Restaurante Mata Virgem","Três Corações","MG",-21.692,-45.255],
 [23,"Bar do Hélio","Santo Antônio da Alegria","SP",-21.087,-47.151],
 [24,"Pousada e Camping Poço do Caixão","Timbé do Sul","SC",-28.829,-49.842],
 [25,"Os Independentes (Parque do Peão)","Barretos","SP",-20.557,-48.568],
 [26,"Restaurante Portal Grill","Porto União","SC",-26.238,-51.078],
 [27,"Restaurante Pedra do Baú","São Bento do Sapucaí","SP",-22.689,-45.731],
 [28,"Hotel Barra Bonita","Barra Bonita","SP",-22.495,-48.558],
 [29,"Rancho Gastronomia e Cultura","São José do Barreiro","SP",-22.645,-44.577],
 [30,"Drei Schritte Restô Bar","Katueté (Paraguai)","PY",-24.247,-54.757],
 [31,"Pro Tork","Siqueira Campos","PR",-23.689,-49.834],
 [32,"Hell's Dogs Motorcycle Bar","Foz do Iguaçu","PR",-25.516,-54.585],
 [33,"Zapata Garage","Garça","SP",-22.212,-49.656,"Visita com agendamento"],
 [34,"Parada da Búfala","Sete Barras","SP",-24.388,-47.926],
 [35,"Portal de São Lourenço","São Lourenço","MG",-22.116,-45.054],
 [36,"Route 60","Abadiânia","GO",-16.197,-48.706],
 [37,"Bela Vista Mall","Conceição do Mato Dentro","MG",-19.037,-43.425],
 [38,"MAPY","Mauá da Serra","PR",-23.899,-51.227],
 [39,"Mar & Sol Praia Hotel","Prado","BA",-17.341,-39.221,"Em construção"],
 [40,"Quiosque Romano","Morro Redondo","RS",-31.588,-52.626,"Em construção"],
 [41,"Rota 41","Casca","RS",-28.561,-51.981,"Em construção"],
 [42,"Tapioca do Irmão Firmino","Caldas Brandão","PB",-7.103,-35.325,"Em construção"],
 [43,"Parada Route","São Miguel do Passa Quatro","GO",-17.058,-48.662],
 [44,"Laranja Doce – Pão com Linguiça","Martinópolis","SP",-22.146,-51.171],
 [45,"Empório Caconde","Caconde","SP",-21.529,-46.644,"Em construção"]
];
const DEFAULT_BAG=["CNH e documento da moto (CRLV)","Capacetes e intercomunicador","Capas de chuva (2)","Luvas e jaquetas","Kit de ferramentas","Kit de primeiros socorros e remédios","Carregador, cabo e power bank","Suporte do celular","GoPro, baterias e cartões","Lubrificante de corrente","Trava de disco / cadeado","Protetor solar","Roupas (por dia)","Passaporte da Rota Biker","Dinheiro trocado pro pedágio"];
const DEFAULT_MOTOCHK=["Calibragem dos pneus","Corrente lubrificada e esticada","Nível do óleo","Freios dianteiro e traseiro","Luzes, setas e buzina","Tanque cheio","Retrovisores e manetes","Bagageiro e alforjes bem presos"];
/* intervalos da Haojue Master Ride 150 (revisões a cada 3.000 km depois da de 1.000 km) */
const DEFAULT_ITENS=[
  {nome:"Troca de óleo do motor",km:3000,meses:6},
  {nome:"Lubrificar e ajustar corrente",km:1000,meses:0},
  {nome:"Revisão periódica",km:3000,meses:6},
  {nome:"Filtro de ar",km:3000,meses:12},
  {nome:"Pastilhas de freio (verificar)",km:3000,meses:6},
  {nome:"Pneus (verificar desgaste)",km:3000,meses:6},
  {nome:"Vela de ignição",km:10000,meses:0},
  {nome:"Fluido de freio",km:0,meses:24},
  {nome:"Kit relação (coroa, pinhão, corrente)",km:15000,meses:0}
];
const UFS=["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];

/* ================= utilidades ================= */
function uid(p){return p+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function hav(a,b){const R=6371,r=Math.PI/180,dLa=(b[0]-a[0])*r,dLo=(b[1]-a[1])*r;const h=Math.sin(dLa/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(h)))}
function segKm(s){let k=0;for(let i=1;i<s.length;i++)k+=hav(s[i-1],s[i]);return k}
function gpsKm(t){return(t.segs||[]).reduce((a,s)=>a+segKm(s),0)}
/* km da viagem: o valor corrigido à mão vale mais que o GPS */
function tripKm(t){if(t.kmManual!=null&&t.kmManual>0)return+t.kmManual;return gpsKm(t)}
const fmtKm=n=>Math.round(n||0).toLocaleString("pt-BR");
const fmtKm1=n=>n<100?(n||0).toLocaleString("pt-BR",{maximumFractionDigits:1}):fmtKm(n);
const fmtR=n=>(n||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const fmtR0=n=>(n||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL",maximumFractionDigits:0});
const fmtN=(n,d=1)=>(n==null||!isFinite(n))?"–":n.toLocaleString("pt-BR",{minimumFractionDigits:d,maximumFractionDigits:d});
/* aceita "6,29", "6.29", "1.234,5", "R$ 45" */
function num(v){if(v==null)return null;let s=String(v).trim().replace(/R\$|\s/gi,"");if(s==="")return null;
  if(s.includes(","))s=s.replace(/\./g,"").replace(",",".");else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,"");
  const n=parseFloat(s);return isFinite(n)?n:null}
function fmtData(s){if(!s)return"";const[y,m,d]=s.split("-");return`${d}/${m}/${y}`}
const MESES=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
function fmtPeriodo(a,b){if(!a)return"Sem data";const[y1,m1,d1]=a.split("-");if(!b||b===a)return`${+d1} ${MESES[m1-1]} ${y1}`;const[y2,m2,d2]=b.split("-");if(y1===y2&&m1===m2)return`${+d1} a ${+d2} ${MESES[m1-1]} ${y1}`;if(y1===y2)return`${+d1} ${MESES[m1-1]} a ${+d2} ${MESES[m2-1]} ${y1}`;return`${fmtData(a)} a ${fmtData(b)}`}
function dias(t){if(!t.inicio)return 0;const a=new Date(t.inicio+"T12:00"),b=new Date((t.fim||t.inicio)+"T12:00");return Math.max(1,Math.round((b-a)/864e5)+1)}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ano=t=>(t.inicio||"").slice(0,4)||"Sem data";
function fmtDur(sec){if(!sec)return"–";const h=Math.floor(sec/3600),m=Math.round((sec%3600)/60);return h?`${h}h${String(m).padStart(2,"0")}`:`${m} min`}
function localISO(dt){return dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0")+"-"+String(dt.getDate()).padStart(2,"0")}
const todayISO=()=>localISO(new Date());
const nowHM=()=>{const d=new Date();return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
function safeURL(u){try{const x=new URL(u);return(x.protocol==="https:"||x.protocol==="http:")?x.href:null}catch(e){return null}}
const thisYear=()=>String(new Date().getFullYear());
function monthsBetween(a,b){const x=new Date(a+"T12:00"),y=new Date(b+"T12:00");return(y.getFullYear()-x.getFullYear())*12+(y.getMonth()-x.getMonth())+(y.getDate()-x.getDate())/30}
function addMonths(iso,m){const d=new Date(iso+"T12:00");d.setMonth(d.getMonth()+m);return localISO(d)}
function daysUntil(iso){return Math.round((new Date(iso+"T12:00")-new Date(todayISO()+"T12:00"))/864e5)}
function slug(s){return String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
const ic=(n,s=20)=>`<svg width="${s}" height="${s}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const plural=(n,a,b)=>`${n} ${n===1?a:b}`;
function toast(m,ms){const t=$("toast");t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,ms||3800)}

/* ================= armazenamento =================
   Tudo no IndexedDB (sem o limite de 5 MB do localStorage, que travava o app).
   Banco "fernweh_fotos": loja "fotos" (imagens) e loja "kv" (dados e gravação). */
let DB={};let idb=null;
function idbOpen(){return new Promise(res=>{try{const r=indexedDB.open("fernweh_fotos",2);
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains("fotos"))d.createObjectStore("fotos");if(!d.objectStoreNames.contains("kv"))d.createObjectStore("kv")};
  r.onsuccess=()=>{idb=r.result;res(idb)};r.onerror=()=>res(null);r.onblocked=()=>res(null)}catch(e){res(null)}})}
function idbTx(store,mode,fn){return new Promise((res,rej)=>{if(!idb)return rej(new Error("sem IndexedDB"));let tx;try{tx=idb.transaction(store,mode)}catch(e){return rej(e)}
  const st=tx.objectStore(store);let out;const r=fn(st);if(r)r.onsuccess=()=>{out=r.result};tx.oncomplete=()=>res(out);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error)})}
const fotoPut=(id,blob)=>idbTx("fotos","readwrite",s=>s.put(blob,id));
const fotoGet=id=>idbTx("fotos","readonly",s=>s.get(id));
const fotoDel=id=>idbTx("fotos","readwrite",s=>s.delete(id));
const kvGet=k=>idbTx("kv","readonly",s=>s.get(k));
const kvPut=(k,v)=>idbTx("kv","readwrite",s=>s.put(v,k));
const kvDel=k=>idbTx("kv","readwrite",s=>s.delete(k));
const urlCache=new Map();
async function fotoURL(id){if(!id)return null;if(urlCache.has(id))return urlCache.get(id);try{const b=await fotoGet(id);if(!b)return null;const u=URL.createObjectURL(b);urlCache.set(id,u);return u}catch(e){return null}}

function defaultMon(){return DEFAULT_MON.map(([n,nome,cidade,uf,lat,lon,sit])=>({id:uid("rb"),num:n,nome,cidade,uf,lat,lon,aprox:true,visitado:false,data:"",carimbo:false,obs:"",parada:null,sit:sit||""}))}
/* atualiza a lista de monumentos pra oficial, sem perder visitas, carimbos e anotações */
function atualizarMonumentos(){
  if((DB.monVer||1)>=MON_VER)return;
  const ms=DB.monumentos;const sl=x=>slug(x).replace(/-/g,"");
  for(const[n,nome,cidade,uf,lat,lon,sit]of DEFAULT_MON){
    let m=ms.find(x=>x.num===n)||ms.find(x=>x.num==null&&sl(x.nome)===sl(nome));
    if(!m){ms.push({id:uid("rb"),num:n,nome,cidade,uf,lat,lon,aprox:true,visitado:false,data:"",carimbo:false,obs:"",parada:null,sit:sit||""});continue}
    const mudouCidade=m.cidade!==cidade;
    Object.assign(m,{num:n,nome,cidade,uf,sit:sit||""});
    if(m.aprox!==false||mudouCidade&&!m.visitado){m.lat=lat;m.lon=lon;m.aprox=true}
  }
  DB.monVer=MON_VER;
}
/* junta repetidos (mesmo monumento ou mesmo item de manutenção com id diferente).
   Acontecia quando o app abria vazio, criava a lista padrão com ids novos e depois
   o backup era juntado: cada monumento ficava duas vezes. Nunca perde carimbo nem anotação. */
function juntarRepetidos(){
  let mudou=0;const sl=x=>slug(x||"").replace(/-/g,"");
  /* monumentos: mesmo número da lista oficial, ou mesmo nome quando não tem número */
  const troca={};const grupos=new Map();
  for(const m of DB.monumentos){const k=m.num!=null?"n"+m.num:"s"+sl(m.nome);if(!grupos.has(k))grupos.set(k,[]);grupos.get(k).push(m)}
  const novos=[];
  for(const g of grupos.values()){
    if(g.length===1){novos.push(g[0]);continue}
    const peso=m=>(m.visitado?8:0)+(m.carimbo?4:0)+(m.parada?2:0)+(m.obs?1:0);
    g.sort((a,b)=>peso(b)-peso(a));const b=g[0];
    for(const o of g.slice(1)){
      if(o.visitado&&!b.visitado){b.visitado=true;b.data=o.data||b.data}
      else if(o.visitado&&o.data&&(!b.data||o.data<b.data))b.data=o.data; /* fica a primeira visita */
      if(o.carimbo)b.carimbo=true;
      if(o.obs&&!(b.obs||"").includes(o.obs))b.obs=b.obs?b.obs+"\n"+o.obs:o.obs;
      if(!b.parada&&o.parada)b.parada=o.parada;
      if(o.aprox===false&&b.aprox!==false&&o.lat!=null){b.lat=o.lat;b.lon=o.lon;b.aprox=false}
      troca[o.id]=b.id;mudou++}
    novos.push(b)}
  if(mudou){DB.monumentos=novos;
    for(const t of DB.viagens)for(const d of t.destinos||[])if(d.mon&&troca[d.mon])d.mon=troca[d.mon]}
  /* itens de manutenção com o mesmo nome: fica o que tem a última troca registrada */
  const ti={},vistos=new Map(),itens=[];let mi=0;
  for(const it of DB.itens){const k=sl(it.nome);const b=vistos.get(k);
    if(!b){vistos.set(k,it);itens.push(it);continue}
    if((it.ultKm||0)>(b.ultKm||0)){b.ultKm=it.ultKm}
    if((it.ultData||"")>(b.ultData||""))b.ultData=it.ultData;
    ti[it.id]=b.id;mi++}
  if(mi){DB.itens=itens;for(const g of DB.gastos)if(g.itemId&&ti[g.itemId])g.itemId=ti[g.itemId]}
  /* viagens, gastos, check-ins e o resto: o mesmo id nunca fica duas vezes */
  for(const k of["viagens","gastos","checkins","posts","docs","pessoas"]){const ids=new Set();const a=DB[k].filter(x=>{if(!x||!x.id)return true;if(ids.has(x.id))return false;ids.add(x.id);return true});
    if(a.length!==DB[k].length){mudou+=DB[k].length-a.length;DB[k]=a}}
  return mudou+mi;
}
function fresh(){return{versao:5,viagens:[],gastos:[],itens:DEFAULT_ITENS.map(i=>({id:uid("m"),...i,ultKm:null,ultData:""})),moto:{nome:"Master Ride",placa:"",tanque:16,odo:null,odoData:""},
  monumentos:defaultMon(),posts:[],checkins:[],docs:[],pessoas:[],perfil:{nomes:"Paola & Deverson",insta:"@fernweh_riders",ex:"@namotojuntospd",casa:CASA_PADRAO,casaNome:"Pato Branco - PR",contatos:"",tema:""},conqVistas:[],ultimoBackup:null}}
function normalize(d){
  const f=fresh();d=d&&typeof d==="object"?d:{};const A=(x,def)=>Array.isArray(x)?x:def;
  return{versao:5,viagens:A(d.viagens,[]),gastos:A(d.gastos,[]),itens:A(d.itens,f.itens),moto:Object.assign(f.moto,d.moto||{}),
    monumentos:A(d.monumentos,f.monumentos),posts:A(d.posts,[]),checkins:A(d.checkins,[]),docs:A(d.docs,[]),pessoas:A(d.pessoas,[]),
    perfil:Object.assign(f.perfil,d.perfil||{}),conqVistas:A(d.conqVistas,null),monVer:Array.isArray(d.monumentos)?(d.monVer||1):MON_VER,ultimoBackup:d.ultimoBackup||null};
}
let saveT=null,saveFail=false;
/* travado: não deu pra LER os dados ao abrir. Nesse caso nada é gravado por cima,
   senão um erro passageiro do celular apagaria tudo (foi o que aconteceu em 12/2026). */
let travado=false;
function save(){if(travado){avisoTravado();return true}clearTimeout(saveT);saveT=setTimeout(flush,250);return true}
function avisoTravado(){toast("Não consegui abrir seus dados. Feche o app e abra de novo: nada foi apagado.",7000)}
async function flush(){clearTimeout(saveT);saveT=null;if(travado)return;
  try{await kvPut("db",JSON.parse(JSON.stringify(DB)));saveFail=false;autoBackupLogo()}
  catch(e){try{localStorage.setItem(OLD_KEY,JSON.stringify(DB));saveFail=false}catch(e2){if(!saveFail)toast("Não deu pra salvar no celular. Exporte um backup agora.");saveFail=true}}}

/* ================= backup automático (app Android) =================
   Cópia dos dados num arquivo do celular, fora do app: pasta Documentos/FernwehViagens.
   Fica lá mesmo se o app for limpo ou desinstalado. Um arquivo "último" + um por dia (10 dias). */
const AUTO_PASTA="FernwehViagens",AUTO_ULT="FernwehViagens/fernweh-backup-automatico.json";
let autoT=null,autoDir=null;
const contaDados=d=>d?((d.viagens||[]).length+(d.gastos||[]).length+(d.checkins||[]).length):0;
function pacoteDados(){return{app:"diario-fernweh-riders",nomeApp:"Fernweh Viagens",versao:5,automatico:true,exportadoEm:new Date().toISOString(),
  viagens:DB.viagens,gastos:DB.gastos,itens:DB.itens,moto:DB.moto,monumentos:DB.monumentos,posts:DB.posts,monVer:DB.monVer,
  checkins:DB.checkins,docs:DB.docs,pessoas:DB.pessoas,perfil:DB.perfil,conqVistas:DB.conqVistas,fotos:{}}}
function autoBackupLogo(){if(!(NATIVE&&FSYS))return;clearTimeout(autoT);autoT=setTimeout(()=>autoBackup().catch(()=>{}),4000)}
async function autoLer(){if(!(NATIVE&&FSYS))return null;
  for(const dir of autoDir?[autoDir]:["DOCUMENTS","EXTERNAL"]){
    try{const r=await FSYS.readFile({path:AUTO_ULT,directory:dir,encoding:"utf8"});const d=JSON.parse(r.data);
      if(d&&d.app==="diario-fernweh-riders"&&Array.isArray(d.viagens)){autoDir=dir;return d}}catch(e){}}
  return null}
async function autoBackup(){
  if(travado||!(NATIVE&&FSYS))return;
  const novo=contaDados(DB);
  const velho=await autoLer(),nv=contaDados(velho);
  if(!novo&&nv)return; /* não troca um backup cheio por dados vazios */
  if(nv>=5&&novo<nv/2&&autoDir){ /* sumiu muita coisa de uma vez: guarda o backup anterior à parte antes de trocar */
    try{await FSYS.writeFile({path:`${AUTO_PASTA}/fernweh-backup-antes-da-queda-${todayISO()}.json`,data:JSON.stringify(velho),directory:autoDir,encoding:"utf8",recursive:true})}catch(e){}}
  const txt=JSON.stringify(pacoteDados());
  /* uma cópia por semana (nome = segunda-feira da semana), guardando as 4 últimas: leve, sem fotos */
  const seg=new Date();seg.setHours(12,0,0,0);seg.setDate(seg.getDate()-((seg.getDay()+6)%7));
  const dia=`${AUTO_PASTA}/fernweh-backup-semana-${localISO(seg)}.json`;
  for(const dir of autoDir?[autoDir]:["DOCUMENTS","EXTERNAL"]){
    try{await FSYS.writeFile({path:AUTO_ULT,data:txt,directory:dir,encoding:"utf8",recursive:true});
      await FSYS.writeFile({path:dia,data:txt,directory:dir,encoding:"utf8",recursive:true});
      autoDir=dir;localStorage.setItem("fernweh_auto_quando",new Date().toISOString());
      try{const ls=await FSYS.readdir({path:AUTO_PASTA,directory:dir});
        const dias=(ls.files||[]).map(f=>typeof f==="string"?f:f.name).filter(n=>/^fernweh-backup-semana-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort();
        for(const n of dias.slice(0,Math.max(0,dias.length-4)))await FSYS.deleteFile({path:`${AUTO_PASTA}/${n}`,directory:dir})}catch(e){}
      return}catch(e){}}
}
async function load(){
  let d=null,lido=false;
  /* tenta ler até 4 vezes: logo depois de abrir, o banco do celular às vezes ainda não responde */
  for(let i=0;i<4&&!lido;i++){
    if(i){await new Promise(r=>setTimeout(r,500*i));if(!idb)await idbOpen()}
    try{d=await kvGet("db");lido=true}catch(e){}
  }
  if(!d){try{const r=localStorage.getItem(OLD_KEY);if(r){d=JSON.parse(r);lido=true}}catch(e){}} /* migração da versão antiga */
  let recuperado=null;
  if(!contaDados(d)){const a=await autoLer();if(contaDados(a)){recuperado=a;d=Object.assign({},d||{},a);lido=true}}
  if(!lido){travado=true;DB=normalize(null);atualizarMonumentos();DB.conqVistas=[];setTimeout(avisoTravado,1500);return}
  DB=normalize(d);atualizarMonumentos();juntarRepetidos();
  if(DB.conqVistas==null)DB.conqVistas=conquistas().filter(c=>c.ok).map(c=>c.id); /* não festeja o que já existia */
  await flush();
  if(!saveFail){try{localStorage.removeItem(OLD_KEY)}catch(e){}}
  if(recuperado)setTimeout(()=>toast(`Seus dados voltaram do backup automático de ${new Date(recuperado.exportadoEm).toLocaleString("pt-BR")}.`,8000),1500);
  else if(contaDados(DB))autoBackupLogo();
}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"&&saveT)flush()});
window.addEventListener("pagehide",()=>{if(saveT)flush()});

const casa=()=>{const c=DB.perfil&&DB.perfil.casa;return Array.isArray(c)&&c.length===2&&isFinite(c[0])?c:CASA_PADRAO};
function distLabel(lat,lon){if(lat==null)return"";return`${fmtKm(hav(casa(),[lat,lon]))} km de casa (linha reta)`}
const reais=()=>DB.viagens.filter(v=>!v.planejada);
const planejadas=()=>DB.viagens.filter(v=>v.planejada);
function sortTrips(a,b){return(b.inicio||"").localeCompare(a.inicio||"")||(b.criado||0)-(a.criado||0)}
function years(){return[...new Set(reais().map(ano).concat(DB.gastos.map(g=>(g.data||"").slice(0,4))))].filter(y=>/^\d{4}$/.test(y)).sort().reverse()}

/* ================= cálculos da moto ================= */
function gastosDaViagem(t){return DB.gastos.filter(g=>g.viagemId===t.id)}
function totalGastos(list){return list.reduce((a,g)=>a+(+g.valor||0),0)}
function odoAtual(){let best=null,bestData="";
  for(const g of DB.gastos)if(g.odo!=null&&(best==null||g.odo>best)){best=g.odo;bestData=g.data}
  for(const i of DB.itens)if(i.ultKm!=null&&(best==null||i.ultKm>best)){best=i.ultKm;bestData=i.ultData||""}
  if(DB.moto.odo!=null&&(best==null||DB.moto.odo>=best)){best=DB.moto.odo;bestData=DB.moto.odoData}
  return{km:best,data:bestData}}
/* km que a moto rodou no ano pelo odômetro: viagens, rolês e ida ao trabalho, tudo junto */
function kmOdoAno(y){const L=[];
  for(const g of DB.gastos)if(g.odo!=null&&g.data)L.push([g.data,+g.odo]);
  for(const i of DB.itens)if(i.ultKm!=null&&i.ultData)L.push([i.ultData,+i.ultKm]);
  if(DB.moto.odo!=null&&DB.moto.odoData)L.push([DB.moto.odoData,+DB.moto.odo]);
  const no=L.filter(x=>x[0].startsWith(y)).map(x=>x[1]),antes=L.filter(x=>x[0]<y).map(x=>x[1]);
  if(!no.length)return null;const ini=antes.length?Math.max(...antes):Math.min(...no),fim=Math.max(...no);
  return fim>ini?fim-ini:null}
/* faixa possível pra uma moto 150 cc: fora disso é erro de digitação */
const KML_MIN=12,KML_MAX=65,PRECO_MIN=3,PRECO_MAX=15;
function tanque(){return+DB.moto.tanque>0?+DB.moto.tanque:16}
/* consumo pelo método do tanque cheio: de um tanque cheio até o próximo */
function consumos(){
  const f=DB.gastos.filter(g=>g.cat==="combustivel"&&g.odo!=null&&g.litros>0).sort((a,b)=>a.odo-b.odo||(a.data||"").localeCompare(b.data||""));
  const out=[];let prev=null,acc=0,ids=[];
  for(const g of f){
    if(prev){acc+=g.litros;ids.push(g.id)}
    if(g.cheio!==false){
      if(prev&&acc>0&&g.odo>prev.odo){const kml=(g.odo-prev.odo)/acc;out.push({data:g.data,km:g.odo-prev.odo,litros:acc,kml,ate:g.odo,de:prev.odo,id:g.id,prevId:prev.id,ids:[prev.id,...ids],fora:kml>KML_MAX||kml<KML_MIN})}
      prev=g;acc=0;ids=[];
    }
  }
  return out;
}
function kmlMedio(list){const ok=list.filter(c=>!c.fora);const k=ok.reduce((a,c)=>a+c.km,0),l=ok.reduce((a,c)=>a+c.litros,0);return l>0?k/l:null}
function itemStatus(it){
  const odo=odoAtual().km;
  const recs=DB.gastos.filter(g=>g.cat==="manutencao"&&g.itemId===it.id).sort((a,b)=>(b.odo||0)-(a.odo||0)||(b.data||"").localeCompare(a.data||""));
  let lastKm=it.ultKm,lastData=it.ultData||"";
  if(recs[0]){if(recs[0].odo!=null&&(lastKm==null||recs[0].odo>=lastKm)){lastKm=recs[0].odo;lastData=recs[0].data||lastData}else if(!lastData||(recs[0].data||"")>lastData)lastData=recs[0].data}
  if(lastKm==null&&!lastData)return{cls:"none",txt:"Sem registro",det:"Informe quando foi feito a última vez",partes:[],ordem:3};
  let restKm=null,restDias=null;
  if(it.km&&lastKm!=null&&odo!=null)restKm=lastKm+it.km-odo;
  if(it.meses&&lastData)restDias=daysUntil(addMonths(lastData,it.meses));
  const partes=[];
  if(restKm!=null)partes.push(restKm<=0?`passou ${fmtKm(-restKm)} km`:`faltam ${fmtKm(restKm)} km`);
  if(restDias!=null)partes.push(restDias<=0?`venceu há ${-restDias} dias`:`faltam ${restDias} dias`);
  const vencido=(restKm!=null&&restKm<=0)||(restDias!=null&&restDias<=0);
  const breve=!vencido&&((restKm!=null&&it.km&&restKm<=Math.max(100,it.km*0.15))||(restDias!=null&&restDias<=30));
  const det=`Última: ${lastKm!=null?fmtKm(lastKm)+" km":""}${lastKm!=null&&lastData?" · ":""}${lastData?fmtData(lastData):""}`;
  if(vencido)return{cls:"bad",txt:"Vencido",det,partes,ordem:0,restKm,restDias};
  if(breve)return{cls:"warn",txt:"Em breve",det,partes,ordem:1,restKm,restDias};
  return{cls:"ok",txt:"Em dia",det,partes,ordem:2,restKm,restDias};
}
function docStatus(d){if(!d.vence)return{cls:"none",txt:"Sem data",dd:null};const dd=daysUntil(d.vence);
  if(dd<0)return{cls:"bad",txt:"Vencido",dd,det:`venceu há ${-dd} dias`};if(dd<=30)return{cls:"warn",txt:"Vence logo",dd,det:dd===0?"vence hoje":`faltam ${dd} dias`};return{cls:"ok",txt:"Em dia",dd,det:`vence em ${fmtData(d.vence)}`}}

/* ================= revisar dados: tudo o que parece errado ================= */
function problemas(){
  const P=[];const hoje=todayISO();const tq=tanque();
  const gNome=g=>g.local||g.desc||cat(g.cat).nome;
  for(const c of consumos())if(c.fora)P.push({nivel:"bad",tit:`Consumo de ${fmtN(c.kml)} km/l não existe`,det:`Entre ${fmtKm(c.de)} e ${fmtKm(c.ate)} km (${fmtN(c.litros,2)} L). Confira o odômetro e os litros desses abastecimentos.`,acoes:c.ids.map(id=>({g:id}))});
  for(const g of DB.gastos){
    const nm=`${gNome(g)} · ${fmtData(g.data)}`;
    if(g.cat==="combustivel"){
      const p=g.preco!=null?g.preco:(g.litros>0?g.valor/g.litros:null);
      if(p!=null&&(p<PRECO_MIN||p>PRECO_MAX))P.push({nivel:"bad",tit:`Preço de ${fmtR(p)} por litro`,det:`${nm}. O normal fica entre ${fmtR(PRECO_MIN)} e ${fmtR(PRECO_MAX)}. Deve ter faltado a vírgula.`,acoes:[{g:g.id}]});
      if(g.litros!=null&&g.litros>tq*1.15)P.push({nivel:"bad",tit:`${fmtN(g.litros,2)} litros num tanque de ${fmtN(tq,0)}`,det:`${nm}. Não cabe: confira os litros (ou o tamanho do tanque em Moto → Editar).`,acoes:[{g:g.id}]});
      if(g.litros!=null&&g.litros>0&&g.litros<0.3)P.push({nivel:"warn",tit:`Só ${fmtN(g.litros,2)} litro`,det:`${nm}. Parece pouco demais.`,acoes:[{g:g.id}]});
      if(g.litros>0&&p!=null&&g.preco!=null&&Math.abs(g.litros*g.preco-g.valor)>Math.max(2,g.valor*0.06))P.push({nivel:"warn",tit:"Valor não bate com litros × preço",det:`${nm}: ${fmtN(g.litros,2)} L × ${fmtR(g.preco)} = ${fmtR(g.litros*g.preco)}, mas o valor é ${fmtR(g.valor)}.`,acoes:[{g:g.id}]});
    }
    if(g.data&&g.data>hoje)P.push({nivel:"warn",tit:"Lançamento com data no futuro",det:`${nm} · ${fmtR(g.valor)}`,acoes:[{g:g.id}]});
    if(!(+g.valor>0))P.push({nivel:"warn",tit:"Lançamento sem valor",det:nm,acoes:[{g:g.id}]});
    if(+g.valor>8000)P.push({nivel:"warn",tit:`Valor alto: ${fmtR(g.valor)}`,det:`${nm}. Confira se não sobrou um zero.`,acoes:[{g:g.id}]});
  }
  /* odômetro voltando no tempo */
  const od=DB.gastos.filter(g=>g.odo!=null&&g.data).sort((a,b)=>a.data.localeCompare(b.data)||(a.criado||0)-(b.criado||0));
  for(let i=1;i<od.length;i++){const a=od[i-1],b=od[i];if(b.odo<a.odo-5&&b.data>=a.data){
      /* faltou um dígito? se odo×10 cabe entre o anterior e o seguinte, sugere a correção */
      const nx=od.slice(i+1).find(x=>x.odo>a.odo);let fix=null;
      for(const m of[10,100])for(let k=0;k<m&&!fix;k++){const c=b.odo*m+k;if(c>a.odo&&(!nx||c<nx.odo)&&c-a.odo<1500){fix=m===10?b.odo*10:c;if(m===10)break}}
      P.push({nivel:"bad",tit:"Odômetro voltou",det:`${gNome(a)}: ${fmtKm(a.odo)} km (${fmtData(a.data)}) → ${gNome(b)}: ${fmtKm(b.odo)} km (${fmtData(b.data)}).${fix?` Parece que faltou um dígito: seria ${fmtKm(fix)} km?`:""}`,acoes:[{g:a.id},{g:b.id}],fix:fix?{g:b.id,odo:fix}:null})}
    else if(b.odo-a.odo>4000&&monthsBetween(a.data,b.data)<1)P.push({nivel:"warn",tit:`${fmtKm(b.odo-a.odo)} km em menos de um mês`,det:`De ${fmtKm(a.odo)} (${fmtData(a.data)}) a ${fmtKm(b.odo)} km (${fmtData(b.data)}). Confira se não tem dígito a mais.`,acoes:[{g:a.id},{g:b.id}]})}
  for(const v of reais()){
    if(v.inicio&&v.inicio>hoje)P.push({nivel:"warn",tit:"Viagem feita com data no futuro",det:v.nome,acoes:[{v:v.id}]});
    if(v.fim&&v.inicio&&v.fim<v.inicio)P.push({nivel:"bad",tit:"Viagem termina antes de começar",det:v.nome,acoes:[{v:v.id}]});
    if(tripKm(v)===0)P.push({nivel:"warn",tit:"Viagem sem quilometragem",det:`${v.nome}: informe os km em Editar.`,acoes:[{v:v.id}]});
    const gk=gpsKm(v);if(v.kmManual>0&&gk>0&&Math.abs(v.kmManual-gk)/gk>0.5)P.push({nivel:"warn",tit:"Km digitado bem diferente do GPS",det:`${v.nome}: digitado ${fmtKm(v.kmManual)} km, GPS ${fmtKm(gk)} km.`,acoes:[{v:v.id}]});
    for(const s of v.paradas||[])if(s.data&&s.data>hoje)P.push({nivel:"warn",tit:"Parada com data no futuro",det:`${s.nome||tipo(s.tipo).nome} · ${v.nome}`,acoes:[{v:v.id}]});
  }
  for(const i of DB.itens)if(i.ultData&&i.ultData>hoje)P.push({nivel:"warn",tit:"Manutenção com data no futuro",det:`${i.nome}: ${fmtData(i.ultData)}`,acoes:[{i:i.id}]});
  for(const c of DB.checkins)if(c.data&&c.data>hoje)P.push({nivel:"warn",tit:"Check-in com data no futuro",det:c.nome||c.cidade||"Check-in",acoes:[{c:c.id}]});
  const ord=p=>(p.fix?0:p.nivel==="bad"?1:2);return P.sort((a,b)=>ord(a)-ord(b));
}
/* avisos de um gasto antes de salvar */
function avisosGasto(g){
  const W=[];const tq=tanque();
  if(g.data&&g.data>todayISO())W.push("A data está no futuro.");
  if(g.cat==="combustivel"){
    if(g.preco!=null&&(g.preco<PRECO_MIN||g.preco>PRECO_MAX))W.push(`Preço por litro de ${fmtR(g.preco)} parece errado.`);
    if(g.litros!=null&&g.litros>tq*1.15)W.push(`${fmtN(g.litros,2)} litros não cabem num tanque de ${fmtN(tq,0)} L.`);
    if(g.odo!=null){
      const outros=DB.gastos.filter(x=>x.id!==g.id&&x.odo!=null&&x.data);
      const antes=outros.filter(x=>x.data<=g.data).sort((a,b)=>b.odo-a.odo)[0];
      const depois=outros.filter(x=>x.data>g.data).sort((a,b)=>a.odo-b.odo)[0];
      if(antes&&g.odo<antes.odo-5)W.push(`O odômetro (${fmtKm(g.odo)}) é menor que o de ${fmtData(antes.data)} (${fmtKm(antes.odo)}).`);
      if(depois&&g.odo>depois.odo+5)W.push(`O odômetro (${fmtKm(g.odo)}) é maior que o de ${fmtData(depois.data)} (${fmtKm(depois.odo)}).`);
      /* simula o km/l que vai dar */
      if(g.litros>0&&g.cheio!==false){const fs=DB.gastos.filter(x=>x.id!==g.id&&x.cat==="combustivel"&&x.odo!=null&&x.odo<g.odo&&x.litros>0).sort((a,b)=>b.odo-a.odo);
        let acc=g.litros,prev=null;for(const x of fs){if(x.cheio!==false){prev=x;break}acc+=x.litros}
        if(prev){const k=(g.odo-prev.odo)/acc;if(k>KML_MAX||k<KML_MIN)W.push(`Com esses números o consumo dá ${fmtN(k)} km/l (desde ${fmtKm(prev.odo)} km). Confira odômetro e litros.`)}}
    }
  }
  if(g.cat==="manutencao"&&g.odo!=null){const o=odoAtual().km;if(o!=null&&g.odo>o+3000)W.push(`O odômetro (${fmtKm(g.odo)}) está bem acima do último registrado (${fmtKm(o)}).`)}
  if(g.valor>8000)W.push(`Valor de ${fmtR(g.valor)}: confira se não sobrou um zero.`);
  return W;
}

/* ================= estados (mapa do Brasil, offline) ================= */
function inRing(x,y,r){let ins=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const xi=r[i][0],yi=r[i][1],xj=r[j][0],yj=r[j][1];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))ins=!ins}return ins}
function ufDe(lat,lon){if(lat==null||typeof BR_UF==="undefined")return"";
  for(const[k,v]of Object.entries(BR_UF))if(v.r.some(r=>inRing(lon,lat,r)))return k;
  /* perto da costa ou fronteira: o estado mais próximo, se for perto */
  let best="",bd=0.25;for(const[k,v]of Object.entries(BR_UF))for(const r of v.r)for(const p of r){const d=Math.hypot(p[0]-lon,p[1]-lat);if(d<bd){bd=d;best=k}}return best}
const ufNome=s=>(typeof BR_UF!=="undefined"&&BR_UF[s]&&BR_UF[s].n)||s;
function ufsVisitados(){const s=new Set();DB.checkins.forEach(c=>{if(c.uf&&UFS.includes(c.uf))s.add(c.uf)});return s}
