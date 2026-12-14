const MODO=window.MODO||"oficina";const PERM=MODO=="operador"?[1,2]:[0,2];

const MOTIVOS=["Cliente canceló","Cliente enfermo / no viaja","Cambio de fecha o tour","Error de reserva / duplicada","No contesta / no se presentó antes de salir","Cancelado por la oficina","Otro"];
const D={ajustes:{cap:14,plan:12,tol:5,retraso:10,retrasoRojo:20,espera:30,gps:20,fotoDias:90},zonaMapa:"Quintana Roo, México",
puntos:{chichen:"Oxxo Bosque Real",holbox:"Oxxo Bosque Real",coloradas:"Oxxo Bosque Real",suytun:"Oxxo Bosque Real",hubiku:"Oxxo Bosque Real",cozumel:"Miniso Plaza Paseo del Carmen"},
ops:[{n:"Carlos",tel:""},{n:"Miguel",tel:""},{n:"Operador 3",tel:""},{n:"Operador 4",tel:""}],
clientes:[],sueltas:[],unidades:0,asign:{},envios:{},bajaron:{},reportes:{},avis:{},confOp:null,salida:null,pend:null,rutaId:"0",opNombre:"",rep:0,tab:0,vanSel:1};
try{Object.assign(D,JSON.parse(localStorage.getItem("rec12")||"{}"))}catch(e){}
if(!D.envios)D.envios={};if(!D.avis)D.avis={};if(!D.zonaMapa)D.zonaMapa="Quintana Roo, México";if(!D.ops)D.ops=[{n:"Carlos",tel:""},{n:"Miguel",tel:""}];
const save=()=>{localStorage.setItem("rec12",JSON.stringify(D));if(window.Nube)Nube.cambio()};
const enc=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o))));
const dec=s=>JSON.parse(decodeURIComponent(escape(atob(s.replace(/\s+/g,"")))));
function ahora(){return new Date()}
function nowMin(){const d=ahora();return d.getHours()*60+d.getMinutes()}
function lvDe(m){return m>=D.ajustes.retrasoRojo?"r":m>=D.ajustes.retraso?"o":""}
function retrasoDe(c){if(!D.opNombre||c.canc||c.est!="P"||c.min==null)return -1;const m=nowMin()-c.min;return m>240?-1:m}
function lateList(){return D.clientes.map((c,i)=>({c,i,m:retrasoDe(c)})).filter(x=>x.c.van==D.vanSel&&x.m>=D.ajustes.retraso).map(x=>({...x,lv:lvDe(x.m)})).sort((a,b)=>b.m-a.m)}
function sonar(){try{navigator.vibrate&&navigator.vibrate([400,200,400,200,400])}catch(e){}
try{const A=new(window.AudioContext||window.webkitAudioContext)();const o=A.createOscillator(),g=A.createGain();o.connect(g);g.connect(A.destination);o.frequency.value=880;g.gain.value=0.2;o.start();o.stop(A.currentTime+0.5)}catch(e){}}
function checkRetrasos(){let nuevo=false;lateList().forEach(x=>{const k=D.rutaId+"_"+x.i+"_"+x.lv;if(!D.avis[k]){D.avis[k]=1;nuevo=true}});
if(nuevo){sonar();save();render()}}
function nextNav(){const cl=act().filter(c=>c.van==D.vanSel);
const p=cl.filter(c=>c.est=="P"&&c.hotel).sort((a,b)=>(a.min==null)-(b.min==null)||a.min-b.min)[0];
if(p)return{nombre:p.hotel,hora:p.hora};
const d=dests(cl.filter(c=>c.est=="A")).find(x=>!D.bajaron[D.vanSel+"|"+x.p]&&!x.p.startsWith("⚠"));
return d?{nombre:d.p,hora:""}:null}
function navegar(){const t=nextNav();if(!t){alert("No hay más paradas pendientes en esta van.");return}
const u="https://www.google.com/maps/dir/?api=1&travelmode=driving&destination="+encodeURIComponent(t.nombre+", "+D.zonaMapa);
window.open(u,"_blank")}
function setZona(v){D.zonaMapa=v.trim()||"Quintana Roo, México";save()}
function waUrl(t){return "https://wa.me/?text="+encodeURIComponent(t)}
function mapsUrl(p){return "https://www.google.com/maps?q="+p.lat.toFixed(6)+","+p.lng.toFixed(6)}
function obtenerPos(){return new Promise(res=>{if(!navigator.geolocation){res({err:"Este teléfono no ofrece ubicación."});return}
navigator.geolocation.getCurrentPosition(p=>res({lat:p.coords.latitude,lng:p.coords.longitude,acc:Math.round(p.coords.accuracy||0)}),
e=>res({err:e&&e.code==1?"No diste permiso de ubicación.":"No pude obtener la ubicación."}),{enableHighAccuracy:true,timeout:12000,maximumAge:15000})})}
function abrirWAoPend(t){const u=waUrl(t);let w=null;try{w=window.open(u,"_blank")}catch(e){}
if(!w){D.pend=u;save();render()}else{D.pend=null;save();render()}}
function abrirPend(){if(!D.pend)return;const u=D.pend;D.pend=null;save();window.open(u,"_blank");render()}
async function salir(){if(D.salida&&!confirm("Ya registraste la salida a las "+hm(D.salida)+". ¿Registrarla de nuevo ahora?"))return;
const p=await obtenerPos();D.salida=Date.now();D.locT=D.salida;if(!p.err)D.salidaPos=p;save();
let t="🚐 VAN "+D.vanSel+" - "+(D.opNombre||"operador")+" SALIÓ a las "+hm(D.salida)+"\n";
if(p.err){t+="(sin ubicación: "+p.err+")";alert(p.err+" Registré la salida y mando el mensaje sin ubicación.")}
else t+="📍 "+mapsUrl(p)+(p.acc?"\n(precisión aprox. "+p.acc+" m)":"");
abrirWAoPend(t)}
async function enviarUbicacion(){const p=await obtenerPos();if(p.err){alert(p.err);return}
D.salidaPos=p;D.locT=Date.now();save();
abrirWAoPend("📍 VAN "+D.vanSel+" - "+(D.opNombre||"operador")+" · ubicación "+hm(Date.now())+"\n"+mapsUrl(p)+(p.acc?"\n(precisión aprox. "+p.acc+" m)":""))}
const DBP=()=>new Promise((res,rej)=>{const r=indexedDB.open("recogidas12",1);r.onupgradeneeded=()=>r.result.createObjectStore("fotos");r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function idb(mode,fn){const db=await DBP();return new Promise((res,rej)=>{const tx=db.transaction("fotos",mode);const rq=fn(tx.objectStore("fotos"));tx.oncomplete=()=>res(rq&&rq.result);tx.onerror=()=>rej(tx.error)})}
const putFoto=(id,blob)=>idb("readwrite",s=>s.put({blob,t:Date.now()},id));
const getFoto=id=>idb("readonly",s=>s.get(id));
async function purgarFotos(){const cut=Date.now()-D.ajustes.fotoDias*86400000;let n=0;const db=await DBP();
return new Promise(res=>{const tx=db.transaction("fotos","readwrite");const rq=tx.objectStore("fotos").openCursor();
rq.onsuccess=()=>{const c=rq.result;if(c){if(c.value.t<cut){c.delete();n++}c.continue()}};tx.oncomplete=()=>res(n);tx.onerror=()=>res(n)})}
function fotoId(i){return D.rutaId+"_"+i}
function vidId(i){return "v"+D.rutaId+"_"+i}
async function comprimir(file){const bm=await createImageBitmap(file);const k=Math.min(1,1280/Math.max(bm.width,bm.height));
const cv=document.createElement("canvas");cv.width=Math.round(bm.width*k);cv.height=Math.round(bm.height*k);cv.getContext("2d").drawImage(bm,0,0,cv.width,cv.height);
return new Promise(r=>cv.toBlob(r,"image/jpeg",0.7))}
async function fotoSel(i,inp){const f=inp.files&&inp.files[0];if(!f)return;
try{const b=await comprimir(f);await putFoto(fotoId(i),b);const c=D.clientes[i];c.fotoOk=true;c.fotoEnv=0;c.foto="📷 Foto tomada "+hm(Date.now());c.fotoT=Date.now();delete urlC[fotoId(i)];save();render()}
catch(e){alert("No pude guardar la foto. Intenta de nuevo.")}}
function fotoOmitir(i){const m=prompt("¿Por qué no hay foto?\n1 Efectivo\n2 Cupón en celular\n3 No trae\n4 Sin señal/batería\n5 Otro\n(escribe el motivo)");
if(m===null)return;const c=D.clientes[i];c.fotoOk=false;c.foto="Sin foto: "+(m||"sin motivo");save();render()}
async function vidSel(i,inp){const f=inp.files&&inp.files[0];if(!f)return;
try{await putFoto(vidId(i),f);const c=D.clientes[i];c.vidOk=true;c.vidEnv=0;c.vidT=Date.now();c.vidMB=(f.size/1048576).toFixed(1);save();render()}
catch(e){alert("No pude guardar el video. Revisa que haya espacio en el teléfono e intenta de nuevo.")}}
async function enviarVideo(i){const c=D.clientes[i],r=await getFoto(vidId(i));if(!r){alert("No encuentro el video en este teléfono. Grábalo otra vez.");return}
const tipo=r.blob.type||"video/mp4",ext=tipo.includes("webm")?"webm":tipo.includes("3gp")?"3gp":"mp4";
const files=[new File([r.blob],"evidencia_van"+c.van+"_"+norm(c.nombre).replace(/[^a-z0-9]+/g,"_")+"."+ext,{type:tipo})];
if(!(navigator.canShare&&navigator.canShare({files}))){alert("Este navegador no deja compartir el video desde aquí. Mándalo desde la galería del teléfono.");return}
const texto="EVIDENCIA "+(c.est=="S"?"NO SHOW":"NO ESTÁ")+" · VAN "+c.van+" · "+c.nombre+" · "+c.pax+" pax · "+c.hotel+" · hora asignada "+c.hora+(c.llego?" · llegué "+hm(c.llego):"")+" · video "+hm(c.vidT)+(D.opNombre?" · "+D.opNombre:"");
try{await navigator.share({files,text:texto});c.vidEnv=Date.now();save();render()}
catch(e){if(e&&e.name!="AbortError")alert("No se pudo abrir WhatsApp. Intenta de nuevo.")}}
function vidBlock(c,i){return `<div style="margin-top:6px"><label class="b ${c.vidOk?"n":"o"}">${c.vidOk?"🎥 REGRABAR VIDEO":"🎥 GRABAR VIDEO DE EVIDENCIA"}<input type="file" accept="video/*" capture="environment" style="display:none" onchange="vidSel(${i},this)"></label>`+
(c.vidOk?`<div class="ok">🎥 Video guardado ${hm(c.vidT)} · ${c.vidMB} MB</div>`+(c.vidEnv?`<div class="ok">✔ Compartido a las ${hm(c.vidEnv)}</div><button class="b n" onclick="enviarVideo(${i})">📤 Enviar de nuevo</button>`:`<button class="b g" onclick="enviarVideo(${i})">📤 ENVIAR VIDEO AL GRUPO</button>`):`<div class="warn">⚠ Falta el video de evidencia</div>`)+`</div>`}
const urlC={};
async function thumbs(){for(const im of document.querySelectorAll("img[data-fid]")){const id=im.dataset.fid;
if(!urlC[id]){const r=await getFoto(id);if(r)urlC[id]=URL.createObjectURL(r.blob)}if(urlC[id]&&im.src!=urlC[id])im.src=urlC[id]}}
function verFoto(id){if(!urlC[id])return;const o=document.createElement("div");o.id="ov";o.innerHTML='<img src="'+urlC[id]+'">';o.onclick=()=>o.remove();document.body.appendChild(o)}
function fileDe(blob,c){return new File([blob],"cupon_van"+c.van+"_"+norm(c.nombre).replace(/[^a-z0-9]+/g,"_")+".jpg",{type:"image/jpeg"})}
async function enviarFoto(i){const c=D.clientes[i],r=await getFoto(fotoId(i));if(!r){alert("No encuentro la foto en este teléfono. Tómala otra vez.");return}
const files=[fileDe(r.blob,c)];
if(!(navigator.canShare&&navigator.canShare({files}))){alert("Este navegador no deja compartir fotos desde aquí. Abre la foto, mantenla presionada o mándala desde la galería.");return}
const texto="VAN "+c.van+" · "+c.nombre+" · "+c.pax+" pax · "+c.hora+" · cupón "+hm(c.fotoT||Date.now())+(D.opNombre?" · "+D.opNombre:"");
try{await navigator.share({files,text:texto});c.fotoEnv=Date.now();save();render()}
catch(e){if(e&&e.name!="AbortError")alert("No se pudo abrir WhatsApp. Intenta de nuevo.")}}
async function compartirFotos(){const cl=D.clientes.map((c,i)=>({c,i})).filter(x=>x.c.van==D.vanSel&&!x.c.canc&&x.c.fotoOk);
if(!cl.length){alert("Todavía no hay fotos de cupones en esta van.");return}
const files=[];for(const {c,i} of cl){const r=await getFoto(fotoId(i));if(r)files.push(fileDe(r.blob,c))}
if(navigator.canShare&&navigator.canShare({files})){try{await navigator.share({files,text:"Cupones VAN "+D.vanSel+" - "+(D.opNombre||"operador")+" ("+files.length+" fotos)"});cl.forEach(x=>x.c.fotoEnv=Date.now());save();render()}catch(e){}}
else alert("Este navegador no deja compartir fotos desde aquí. Mándalas desde la galería del teléfono.")}
async function limpiarFotos(){const n=await purgarFotos();alert("Fotos y videos borrados por vencidos: "+n)}
const SAMPLE=`[7/12, 12:15 a.m.] +52 998 000 0000: 😀
[7/12, 12:16 a.m.] +52 998 000 0000: Holbox
Nombre Cliente Uno
2 pax
Hotel Riu Ejemplo
7 am
[5/12, 6:08 a.m.] +52 998 000 0000: Buen día

Éste pick up se cancela
[7/12, 12:16 a.m.] +52 998 000 0000: Cozumel
Nombre Cliente Dos
3 Pax
Hotel Catalonia Ejemplo habitación 5110
Hora 700 am
[7/12, 12:16 a.m.] +52 998 000 0000: 😀
[7/12, 12:16 a.m.] +52 998 000 0000: Tour Suytun
Nombre Cliente Tres
4 personas
Hotel Sandos Ejemplo hab 103
Hora 7 05 am

Esta es la lista de hoy 2 unidades`;
function tab(i){if(!PERM.includes(i))return;D.tab=i;render()}

function norm(s){return (s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g," ").trim()}
function parseHora(h){h=(h||"").replace(/[;.]/g,":").replace(/\s+/g," ").trim().replace(/^[^\d]+/,"");
let m=h.match(/^(\d{1,2})\s*:?\s*(\d{2})\s*([ap])?/i),hh,mi,ap;
if(m){hh=+m[1];mi=+m[2];ap=m[3]}else{m=h.match(/^(\d{1,2})\s*([ap])?/i);if(!m)return{min:null,txt:h};hh=+m[1];mi=0;ap=m[2]}
if(ap){ap=ap.toLowerCase();if(ap=="p"&&hh<12)hh+=12;if(ap=="a"&&hh==12)hh=0}
if(hh>23||mi>59)return{min:null,txt:h};
return{min:hh*60+mi,txt:String(hh).padStart(2,"0")+":"+String(mi).padStart(2,"0")}}
const WA=/^[ \t]*(?:\[?\d{1,2}[\/.\-]\d{1,2}(?:[\/.\-]\d{2,4})?,?[ \t]+\d{1,2}[:.]\d{2}(?::\d{2})?[ \t]*(?:[ap]\.?[ \t]?m\.?)?|\[?\d{1,2}[:.]\d{2}(?::\d{2})?[ \t]*(?:[ap]\.?[ \t]?m\.?)?(?:[ \t]*,[ \t]*\d{1,2}[\/.\-]\d{1,2}(?:[\/.\-]\d{2,4})?)?)[ \t]*\]?[ \t]*[-–]?[ \t]*[^:\n]{1,50}:[ \t]?/gim;
const HORA_SOLA=/^(?:\d{1,2}\s*[:;.]\s*\d{2}\s*(?:[ap]\.?\s?m\.?)?|\d{1,2}\s*[:;.]?\s*\d{0,2}\s*[ap]\.?\s?m\.?)\s*$/i;
const PAXW="pax|pasajeros?|personas?|adultos?|adults?";
const REF_CANC=/\b(pick ?up|pickup|recogida|reserva|este|esta|ese|esa|cliente|pasajero|pax)\b/;
const GEN_CANC=/\b(lista|todos|todas|general|cancelaciones|ayer|manana|hoy|favor|recuerden|avisar|avisen|politica|politicas)\b/;
function esCliente(T){return new RegExp("\\b("+PAXW+")\\b|\\d\\s*(?:"+PAXW+")|^\\s*x\\s?\\d+\\s*$","im").test(T)||(/^\s*nombre/im.test(T)&&/^\s*hotel/im.test(T))}
function nombreEn(nt,nombre){const n=norm(nombre);if(!n)return false;if(nt.includes(n))return true;
const tk=n.split(" ").filter(t=>t.length>=3);return tk.length>=2&&tk.filter(t=>nt.includes(t)).length>=2}
function parse(t){
t=t.replace(/[\u200e\u200f\u202f\u00a0]/g," ");
const um=t.match(/(\d+)\s*unidades/i);const unidades=um?+um[1]:0;
const wa=new RegExp(WA.source,"im").test(t);
let blocks=wa?t.replace(WA,"\n\u0001\n").split("\u0001"):t.split(/\n\s*\n/);
const cl=[],sueltas=[];let van=1,has=false,zAct="",prev=false;
blocks.forEach(b=>{const T=b.trim();if(!T)return;
if(!/[\p{L}\p{N}]/u.test(T)){if(has){van++;has=false;zAct=""}prev=false;return}
if(!esCliente(T)){
if(/cancel/i.test(T)){const nt=norm(T),msg="Mensaje de la oficina: "+T.replace(/\s+/g," ");
const hits=cl.filter(x=>x.nombre&&!x.canc&&nombreEn(nt,x.nombre));
if(hits.length)hits.forEach(c=>{c.canc=true;c.motivo=msg});
else if(prev&&T.length<=100&&REF_CANC.test(nt)&&!GEN_CANC.test(nt)&&cl.length){const c=cl[cl.length-1];c.canc=true;c.motivo=msg}
else sueltas.push(T.replace(/\s+/g," "));
prev=false;return}
if(!/unidades/i.test(T)&&T.length<80)zAct=T;prev=false;return}
const L=T.split("\n").map(x=>x.trim()).filter(Boolean);
let tour="",nombre="",pax=0,hotel="",hab="",hora="",zona="";
L.forEach((l,i)=>{let m;
if(m=l.match(/^nombre(?:\s+del\s+cliente)?\s*:?\s*(.+)/i))nombre=m[1].trim();
else if(m=l.match(/^hotel\s*:?\s*(.+)/i)){hotel=m[1].trim();const h=hotel.match(/\b(?:hab(?:itaci[oó]n)?|room)\b\.?\s*:?\s*([A-Za-z0-9-]+)/i);if(h){hab=h[1];hotel=hotel.replace(h[0],"").replace(/\s+/g," ").trim()}}
else if(m=l.match(/^hora(?:rio)?(?:\s+asignad[oa])?\s*:?\s*(.+)/i))hora=m[1].trim();
else if(m=l.match(/^zona\s*:?\s*(.+)/i))zona=m[1].trim();
else if(m=l.match(new RegExp("(\\d+)\\s*(?:"+PAXW+")\\b","i"))||l.match(new RegExp("^(?:"+PAXW+")\\s*:?\\s*(\\d+)","i"))||l.match(/^x\s?(\d+)\s*$/i))pax=+m[1];
else if(HORA_SOLA.test(l))hora=l;
else if(i==0&&!/unidades/i.test(l))tour=l.replace(/^tour\s*:?\s*/i,"").trim()});
const ph=parseHora(hora);has=true;prev=true;
cl.push({tour,nombre,pax,hotel,hab,hora:ph.txt||hora,min:ph.min,zona:zona||zAct,van,est:"P",foto:"",canc:false,motivo:""})});
return{clientes:cl,unidades,sueltas}}

function punto(t){const n=" "+norm(t).replace(/[^a-z0-9]+/g," ")+" ";const f=new Set();
Object.keys(D.puntos).forEach(k=>{if(n.includes(k.replace(/s$/,"")))f.add(D.puntos[k])});
if(f.size==1)return [...f][0];if(f.size>1)return "⚠ tour ambiguo ("+t+")";return "⚠ sin punto definido ("+t+")"}
function esCoz(t){return norm(t).includes("cozumel")}
function bad(c){return !c.nombre||!c.pax||!c.hotel||c.min==null||!c.tour||punto(c.tour).startsWith("⚠")}
function act(){return D.clientes.filter(c=>!c.canc)}
function dups(){const s={},d=[];D.clientes.forEach((c,i)=>{if(c.canc)return;const k=norm(c.nombre)+"|"+norm(c.hotel)+"|"+c.hora;if(c.nombre&&s[k]!==undefined)d.push([s[k],i]);else s[k]=i});return d}
function pegar(){const t=document.getElementById("ta").value;
if(D.clientes.length&&!confirm("Ya hay una lista cargada. ¿Reemplazarla?"))return;
const r=parse(t);D.clientes=r.clientes;D.sueltas=r.sueltas;D.unidades=r.unidades;D.asign={};D.envios={};D.bajaron={};D.reportes={};D.vanSel=1;D.rutaId=String(Date.now());save();render()}
function vlist(){const ids=[...new Set(act().map(c=>c.van))].sort((a,b)=>a-b);
return ids.map(id=>{const cl=act().filter(c=>c.van==id);return{id,cl,pax:cl.reduce((s,c)=>s+c.pax,0)}})}
function stops(cl){const m={};cl.forEach(c=>{const k=norm(c.hotel)+"|"+c.hora;(m[k]=m[k]||{hotel:c.hotel,hora:c.hora,min:c.min,pax:0,cl:[]});m[k].pax+=c.pax;m[k].cl.push(c)});
return Object.values(m).sort((a,b)=>(a.min==null)-(b.min==null)||a.min-b.min)}
function dests(cl){const s={};cl.forEach(c=>{const p=punto(c.tour);(s[p]=s[p]||{p,t:new Set(),cl:[]});s[p].t.add(c.tour);s[p].cl.push(c)});
const e=Object.values(s).map(x=>({p:x.p,t:[...x.t],cl:x.cl,coz:[...x.t].some(esCoz)}));
e.sort((a,b)=>(b.coz?1:0)-(a.coz?1:0));return e}
function hm(ts){const d=new Date(ts);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")}
function mmss(ms){const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")}
function bajar(van,p){const cl=act().filter(c=>c.van==van);const d=dests(cl).find(x=>x.p==p);
const ab=d.cl.filter(c=>c.est=="A"),pend=d.cl.filter(c=>c.est=="P"),pax=ab.reduce((s,c)=>s+c.pax,0);
let q="¿Bajaron "+pax+" pax en "+p+"?";if(pend.length)q+="\n⚠ Aún hay "+pend.length+" cliente(s) pendientes de este destino.";
if(!confirm(q))return;D.bajaron[van+"|"+p]={t:Date.now(),pax};save();render()}
function deshacerBajar(van,p){delete D.bajaron[van+"|"+p];save();render()}
function cancelarForm(){const i=+document.getElementById("cc").value,mo=document.getElementById("mt").value,tx=document.getElementById("mo").value.trim();
if(mo=="Otro"&&!tx){alert("Escribe el motivo en el cuadro de texto");return}
const c=D.clientes[i];if(!confirm("¿Cancelar a "+c.nombre+" ("+c.pax+" pax)?\nMotivo: "+(tx?mo+" - "+tx:mo)))return;
c.canc=true;c.motivo=tx?mo+" - "+tx:mo;c.cancT=Date.now();save();render()}
function cancelarDup(i){const c=D.clientes[i];if(!confirm("¿Cancelar duplicado de "+c.nombre+"?"))return;c.canc=true;c.motivo="Error de reserva / duplicada";c.cancT=Date.now();save();render()}
function restaurar(i){D.clientes[i].canc=false;D.clientes[i].motivo="";save();render()}
function descartar(i){D.sueltas.splice(i,1);save();render()}
function prepararEnvio(id,op,prev){const v=vlist().find(x=>x.id==id);
let m1="VAN "+id+" - "+op+" ("+v.pax+" pax)\n";
stops(v.cl).forEach((p,i)=>{m1+=`${i+1}) ${p.hora} ${p.hotel} - ${p.cl.map(c=>c.nombre+" ("+c.pax+")"+(c.hab?" hab "+c.hab:"")+" ["+c.tour+"]").join(", ")}\n`});
const ds=dests(v.cl),hayC=ds.some(x=>x.coz);
m1+="\nAL TERMINAR DE RECOGER:\n"+ds.map((x,i)=>`${i+1}) ${x.p} — ${x.coz?"bajan los de Cozumel":(hayC?"bajan los demás":"bajan todos")}.`).join("\n");
const pl={van:id,op,rid:String(Date.now()),puntos:D.puntos,clientes:v.cl.map(c=>({tour:c.tour,nombre:c.nombre,pax:c.pax,hotel:c.hotel,hab:c.hab,hora:c.hora,min:c.min}))};
D.asign[id]={op,t:Date.now(),tEnv:null,conf:null,esperas:0,prev:prev||"",rid:pl.rid};
D.envios[id]={van:id,op,m1,m2:"RUTA#"+enc(pl)+"#",s1:false,s2:false};save();render()}
function asignar(){const id=+document.getElementById("vn").value,op=document.getElementById("op").value;
const a=D.asign[id];if(a&&!confirm("La van "+id+" ya está asignada a "+a.op+". ¿Preparar de nuevo para "+op+"?"))return;prepararEnvio(id,op,a?a.op:"")}
function chk(id){const e=D.envios[id],a=D.asign[id];if(e&&a&&!a.tEnv&&(e.s1||e.c1)&&(e.s2||e.c2))a.tEnv=Date.now()}
function abrirWA(id,n){D.envios[id]["s"+n]=true;chk(id);save();window.open("https://wa.me/?text="+encodeURIComponent(D.envios[id]["m"+n]),"_blank");render()}
function copiarFallback(t){const a=document.createElement("textarea");a.value=t;a.setAttribute("readonly","");a.style.cssText="position:fixed;top:0;left:0;opacity:0";
document.body.appendChild(a);a.select();a.setSelectionRange(0,t.length);let r=false;try{r=document.execCommand("copy")}catch(e){}a.remove();return r}
function copiar(id,n){const t=D.envios[id]["m"+n];const ok=()=>{D.envios[id]["c"+n]=true;chk(id);save();render()};
const fail=()=>alert("No pude copiar. Mantén presionado el texto de la vista previa y cópialo a mano.");
if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,()=>copiarFallback(t)?ok():fail())}
else{copiarFallback(t)?ok():fail()}}
function cerrarEnvio(id){delete D.envios[id];save();render()}
function estConf(id){const a=D.asign[id];if(!a)return{s:"none"};if(a.conf)return{s:"ok"};if(!a.tEnv)return{s:"falta"};
const left=a.tEnv+D.ajustes.espera*60000-Date.now();return left>0?{s:"esp",left}:{s:"sin"}}
function llamar(id){const a=D.asign[id],o=D.ops.find(x=>x.n==a.op);if(!o||!o.tel){alert("Agrega el teléfono de "+a.op+" en Ajustes.");return}window.open("tel:"+o.tel,"_self")}
function esperar(id){const a=D.asign[id];a.tEnv=Date.now();a.esperas=(a.esperas||0)+1;save();render()}
function reasignar(id){const a=D.asign[id],nuevo=document.getElementById("ro"+id).value;
if(nuevo==a.op){alert("Elige otro operador para reasignar.");return}
if(!confirm("¿Reasignar la van "+id+" de "+a.op+" a "+nuevo+"?"))return;prepararEnvio(id,nuevo,a.op)}
function confManual(id){D.asign[id].conf=Date.now();D.asign[id].manual=true;save();render()}
function importarConf(){const t=document.getElementById("rc").value;const m=t.match(/CONFIRMA#([A-Za-z0-9+\/=\s]+)#/);
if(!m){alert("No encontré el código de confirmación. Copia el mensaje completo.");return}
let p;try{p=dec(m[1])}catch(e){alert("El código está incompleto.");return}
const a=D.asign[p.van];if(!a){alert("La van "+p.van+" no está asignada en este teléfono.");return}
if(a.op!=p.op){alert("Ojo: la van "+p.van+" está asignada a "+a.op+" y quien confirmó es "+p.op+". No apliqué la confirmación.");return}
a.conf=p.t;save();alert("Van "+p.van+" confirmada por "+p.op);render()}
function confirmarRuta(){const van=D.vanSel,t=Date.now();D.confOp=t;save();
const msg="CONFIRMADO VAN "+van+" - "+(D.opNombre||"operador")+" ("+hm(t)+")\n\nCONFIRMA#"+enc({van,op:D.opNombre,t})+"#";
window.open("https://wa.me/?text="+encodeURIComponent(msg),"_blank");render()}
function cargarRuta(){const t=document.getElementById("rt").value;const m=t.match(/RUTA#([A-Za-z0-9+\/=\s]+)#/);
if(!m){alert("No encontré el código de la ruta. Copia el mensaje que empieza con RUTA#.");return}
let p;try{p=dec(m[1])}catch(e){alert("El código está incompleto. Copia el mensaje completo.");return}
if(act().length&&!confirm("Esto reemplaza la ruta guardada en este teléfono. ¿Continuar?"))return;
D.clientes=p.clientes.map(c=>({...c,van:p.van,zona:"",est:"P",foto:"",canc:false,motivo:""}));D.puntos=p.puntos;D.vanSel=p.van;D.opNombre=p.op;D.rutaId=String(p.rid||Date.now());
D.asign={};D.envios={};D.bajaron={};D.reportes={};D.sueltas=[];D.unidades=0;D.confOp=null;D.rep=0;D.avis={};D.salida=null;D.salidaPos=null;D.locT=null;D.pend=null;save();render()}
function pendRep(){return act().filter(c=>c.t&&c.t>D.rep).length+Object.values(D.bajaron).filter(b=>b.t>D.rep).length}
function reportar(){const van=D.vanSel,cl=act().filter(c=>c.van==van);const E={A:"Abordaron",N:"No estaban",S:"No show",P:"Pendientes"};
let msg="REPORTE VAN "+van+" - "+(D.opNombre||"operador")+" ("+hm(Date.now())+")\n";
if(D.salida)msg+="Salió: "+hm(D.salida)+"\n";
["A","N","S","P"].forEach(e=>{const l=cl.filter(c=>c.est==e);if(l.length)msg+=E[e]+": "+l.map(c=>c.nombre+" ("+c.pax+")").join(", ")+"\n"});
const ab=cl.filter(c=>c.est=="A"),con=ab.filter(c=>c.fotoOk),sin=ab.filter(c=>!c.fotoOk);
if(ab.length){msg+="Cupones con foto: "+con.length+" de "+ab.length+"\n";if(sin.length)msg+="Sin foto: "+sin.map(c=>c.nombre+(c.foto?" ("+c.foto.replace("Sin foto: ","")+")":"")).join(", ")+"\n"}
const ev=cl.filter(c=>c.est=="N"||c.est=="S"),cv=ev.filter(c=>c.vidOk),sv=ev.filter(c=>!c.vidOk);
if(ev.length){msg+="Video de evidencia: "+cv.length+" de "+ev.length+"\n";if(sv.length)msg+="Falta video: "+sv.map(c=>c.nombre).join(", ")+"\n"}
const retr=[];lateList().forEach(x=>retr.push({n:x.c.nombre,m:x.m,p:1}));cl.forEach(c=>{if(c.est=="A"&&c.demora>=D.ajustes.retraso)retr.push({n:c.nombre,m:c.demora,p:0})});
if(retr.length)msg+="⏰ Retrasos: "+retr.map(x=>x.n+" +"+x.m+" min"+(x.p?" (aún pendiente)":"")).join(", ")+"\n";
Object.entries(D.bajaron).forEach(([k,b])=>{if(k.split("|")[0]==van)msg+="Bajaron en "+k.split("|")[1]+": "+b.pax+" pax "+hm(b.t)+"\n"});
const rp={van,op:D.opNombre,t:Date.now(),est:{},bajaron:{},fotos:{con:con.length,total:ab.length},videos:{con:cv.length,total:ev.length},retr,salio:D.salida||null};cl.forEach(c=>{rp.est[norm(c.nombre)+"|"+c.hora]=c.est});
Object.entries(D.bajaron).forEach(([k,b])=>{if(k.split("|")[0]==van)rp.bajaron[k.split("|")[1]]=b});
msg+="\nREPORTE#"+enc(rp)+"#";D.rep=Date.now();save();
window.open("https://wa.me/?text="+encodeURIComponent(msg),"_blank");render()}
function importarRep(){const t=document.getElementById("ri").value;const m=t.match(/REPORTE#([A-Za-z0-9+\/=\s]+)#/);
if(!m){alert("No encontré el código del reporte. Copia el mensaje completo.");return}
let p;try{p=dec(m[1])}catch(e){alert("El código está incompleto.");return}
let n=0;D.clientes.forEach(c=>{if(c.van==p.van&&!c.canc){const e=p.est[norm(c.nombre)+"|"+c.hora];if(e){c.est=e;n++}}});
Object.entries(p.bajaron||{}).forEach(([k,b])=>D.bajaron[p.van+"|"+k]=b);
D.reportes[p.van]={op:p.op,t:p.t,fotos:p.fotos||null,videos:p.videos||null,retr:p.retr||[],salio:p.salio||null};const a=D.asign[p.van];if(a&&!a.conf&&a.op==p.op)a.conf=p.t;
save();alert("Reporte aplicado: "+n+" clientes actualizados");render()}
function est(i,e){const c=D.clientes[i];c.est=e;c.t=Date.now();
if(e=="A"&&D.opNombre&&c.min!=null){const m=nowMin()-c.min;c.demora=m>0&&m<=240?m:0}
if(e=="P")delete c.demora;save();render()}
function llegue(i){D.clientes[i].llego=Date.now();save();render()}
function adj(k,d,min){D.ajustes[k]=Math.max(min||1,D.ajustes[k]+d);render()}
function setPunto(k,v){D.puntos[k]=v}
function setOp(i,k,v){D.ops[i][k]=v.trim();save()}
function selVan(v){D.vanSel=+v;render()}
function guardar(){save();alert("Cambios guardados")}
function ctr(l,k,min){return `<div class="card"><div>${l}</div><div class="row"><button class="b n pm" onclick="adj('${k}',-1,${min||1})">−</button><div class="big">${D.ajustes[k]}</div><button class="b pm" onclick="adj('${k}',1)">+</button></div></div>`}
function destOf(van,cl){return dests(cl).map((x,i)=>{const b=D.bajaron[van+"|"+x.p];return `🏁 ${i+1}) ${x.p} (${x.t.join(", ")}) ${b?`<span class="ok">✔ bajaron ${b.pax} pax · ${hm(b.t)}</span>`:`<small>pendiente</small>`}`}).join("<br>")}
const opOpts=sel=>D.ops.filter(o=>o.n).map(o=>`<option ${o.n==sel?"selected":""}>${o.n}</option>`).join("");
function nubeCard(){const n=window.Nube;if(!n)return"";
if(n.user)return `<div class="card"><b>☁ Nube</b> <span id="nubeEst">${n.txt()}</span><br><small>Cuenta: ${n.user.email}</small><button class="b n" onclick="Nube.logout()">Cerrar sesión</button>${D.opNombre?"":`<a class="b" href="panel.html" target="_blank">📊 ABRIR PANEL DE MONITOREO</a>`}</div>`;
return `<div class="card"><b>☁ Nube (opcional)</b><br><small>Inicia sesión para que la oficina vea tu avance. Sin sesión todo sigue funcionando igual.</small><input id="nbE" type="email" placeholder="Correo" autocomplete="username"><input id="nbP" type="password" placeholder="Contraseña" autocomplete="current-password"><button class="b" onclick="Nube.login()">ENTRAR</button><small id="nubeEst">${n.txt()}</small></div>`}
function confBlock(id){const a=D.asign[id];if(!a)return"";const e=estConf(id);
if(e.s=="ok")return `<div class="ok">✅ Confirmada por ${a.op} a las ${hm(a.conf)}${a.manual?" (marcada a mano)":""}</div>`;
if(e.s=="falta")return `<div class="warn">📨 Asignada a ${a.op}: falta enviar los dos mensajes</div>`;
if(e.s=="esp")return `<div>⏳ Esperando a ${a.op} · quedan <b class="cd" data-van="${id}">${mmss(e.left)}</b></div><button class="b n" onclick="confManual(${id})">Marcar confirmada a mano</button>`;
return `<div class="card y"><div class="warn">⚠ SIN CONFIRMAR · ${a.op} no confirmó en ${D.ajustes.espera} min${a.esperas?" (esperas: "+a.esperas+")":""}</div>
<div class="row"><button class="b g" onclick="llamar(${id})">📞 LLAMAR</button><button class="b o" onclick="esperar(${id})">⏳ ESPERAR</button></div>
<select id="ro${id}">${opOpts("")}</select><button class="b r" onclick="reasignar(${id})">REASIGNAR</button>
<button class="b n" onclick="confManual(${id})">Ya confirmó (marcar)</button></div>`}
function envioCards(){const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;");
return Object.values(D.envios).sort((a,b)=>a.van-b.van).map(e=>{const id=e.van;
return `<div class="card"><b>Enviar a ${e.op} · Van ${id}</b>${D.asign[id]&&D.asign[id].prev?` <small>(antes: ${D.asign[id].prev})</small>`:""}<br><small>Manda los dos mensajes, uno después del otro.</small>
<div style="margin-top:10px"><b>1) Ruta para leer</b> ${e.s1?'<span class="ok">✔ enviado</span>':""}<pre>${esc(e.m1)}</pre>
<div class="row"><button class="b g" onclick="abrirWA(${id},1)">ENVIAR POR WHATSAPP</button><button class="b n" onclick="copiar(${id},1)">${e.c1?"✔ Copiado":"COPIAR"}</button></div></div>
<div style="margin-top:10px"><b>2) Código para cargar en la app</b> ${e.s2?'<span class="ok">✔ enviado</span>':""}<pre>${esc(e.m2)}</pre>
<div class="row"><button class="b g" onclick="abrirWA(${id},2)">ENVIAR POR WHATSAPP</button><button class="b n" onclick="copiar(${id},2)">${e.c2?"✔ Copiado":"COPIAR"}</button></div></div>
<small>Los ${D.ajustes.espera} min de confirmación empiezan cuando se envían o copian los dos mensajes.</small><button class="b n" onclick="cerrarEnvio(${id})">Cerrar</button></div>`}).join("")}
function render(){document.querySelectorAll("nav button").forEach((b,i)=>b.className=i==D.tab?"on":"");const m=document.getElementById("m");
if(D.tab==0){let h=nubeCard()+`<div class="card"><b>Pegar lista de WhatsApp</b><textarea id="ta" rows="6" placeholder="Pega aquí..."></textarea><button class="b" onclick="pegar()">PEGAR LISTA DE WHATSAPP</button><button class="b n" onclick="document.getElementById('ta').value=SAMPLE">Cargar ejemplo</button></div>`;
if(D.clientes.length){const V=vlist(),A=act(),tot=A.reduce((s,c)=>s+c.pax,0),C=D.clientes.map((c,i)=>({c,i})).filter(x=>x.c.canc),nb=A.filter(bad).length,DU=dups();
const nconf=V.filter(v=>estConf(v.id).s=="ok").length,nauto=C.filter(x=>/^Mensaje de la oficina/.test(x.c.motivo||"")).length;
h+=`<div class="card"><b>${A.length} clientes · ${tot} pax · ${V.length} vans</b> <small>(como las armó la oficina)</small>${D.unidades>0&&D.unidades!=V.length?`<br><span class="warn">⚠ La oficina dijo ${D.unidades} unidades y la lista trae ${V.length} grupos</span>`:""}${nb?`<br><span class="warn">⚠ ${nb} cliente(s) con datos incompletos (en amarillo)</span>`:""}${nauto?`<br><span class="warn">⚠ ${nauto} cliente(s) cancelado(s) por mensajes de la lista: revisa en Cancelados</span>`:""}<br>Rutas confirmadas: <b>${nconf} / ${V.length}</b></div>`;
DU.forEach(([a,b])=>h+=`<div class="card y">⚠ Posible duplicado: <b>${D.clientes[b].nombre}</b> · ${D.clientes[b].hora} · ${D.clientes[b].hotel}<button class="b r" onclick="cancelarDup(${b})">CANCELAR EL DUPLICADO</button></div>`);
(D.sueltas||[]).forEach((s,i)=>h+=`<div class="card y">⚠ Mensaje de cancelación sin cliente claro (no cancelé a nadie):<br><i>${s}</i><br><small>Si aplica a un cliente, cancélalo abajo con su motivo.</small><button class="b n" onclick="descartar(${i})">Descartar aviso</button></div>`);
if(C.length)h+=`<div class="card"><b>❌ Cancelados (${C.length})</b>${C.map(({c,i})=>`<div style="margin-top:8px"><span class="canc">${c.nombre} · ${c.pax} pax · ${c.hora} · ${c.hotel} · ${c.tour}</span><br><small>Motivo: ${c.motivo||"sin motivo"}${c.cancT?" · "+hm(c.cancT):""}</small></div><button class="b n" onclick="restaurar(${i})">Restaurar</button>`).join("")}</div>`;
V.forEach(v=>{const over=v.pax>D.ajustes.cap;const rc=v.cl.filter(c=>c.est=="A").length;const R=D.reportes[v.id];h+=`<div class="card"><b>Van ${v.id}</b> · ${v.pax} pax ${over?`<span class="warn">⚠ pasa de ${D.ajustes.cap}</span>`:`<span class="ok">✔</span>`}${v.cl[0].zona?`<br><small>Zona: ${v.cl[0].zona}</small>`:""}${R?`<br><span class="ok">📩 Reporte de ${R.op||"operador"} a las ${hm(R.t)} · abordaron ${rc}/${v.cl.length}</span>${R.salio?`<br><span class="ok">🚐 Salió a las ${hm(R.salio)}</span>`:""}${R.retr&&R.retr.length?`<br><span class="warn">⏰ Retrasos: ${R.retr.map(x=>x.n+" +"+x.m+" min"+(x.p?" (pendiente)":"")).join(", ")}</span>`:""}${R.fotos&&R.fotos.total?`<br><span class="${R.fotos.con<R.fotos.total?"warn":"ok"}">📷 Cupones con foto: ${R.fotos.con} de ${R.fotos.total}</span>`:""}${R.videos&&R.videos.total?`<br><span class="${R.videos.con<R.videos.total?"warn":"ok"}">🎥 Video de evidencia: ${R.videos.con} de ${R.videos.total}</span>`:""}<br><small>Fotos, videos y ubicación llegan al grupo de WhatsApp de la oficina.</small>`:""}`;
stops(v.cl).forEach((p,i)=>h+=`<div class="${p.cl.some(bad)?'y':''}">${i+1}. ${p.hora||"⚠ sin hora"} · ${p.hotel||"⚠ sin hotel"} · ${p.pax} pax<br><small>${p.cl.map(c=>(c.nombre||"⚠ sin nombre")+" ("+(c.pax||"⚠ sin pax")+") "+(c.tour||"⚠ sin tour")+(c.hab?" hab "+c.hab:"")).join(" · ")}</small></div>`);
h+=`<div>${destOf(v.id,v.cl)}</div>${confBlock(v.id)}</div>`});
h+=`<div class="card"><b>Cancelar reserva</b><select id="cc">${A.map(c=>`<option value="${D.clientes.indexOf(c)}">${c.nombre} · ${c.hora} · ${c.hotel}</option>`).join("")}</select>
<select id="mt">${MOTIVOS.map(x=>`<option>${x}</option>`).join("")}</select><input id="mo" placeholder="Detalle del motivo (obligatorio si es Otro)">
<button class="b r" onclick="cancelarForm()">CANCELAR RESERVA</button></div>`;
h+=`<div class="card"><b>Asignar</b><br>Van<select id="vn">${V.map(v=>`<option value="${v.id}">Van ${v.id} (${v.pax} pax)</option>`).join("")}</select>Operador<select id="op">${opOpts("")}</select><button class="b g" onclick="asignar()">PREPARAR MENSAJES DE RUTA</button></div>`+envioCards()+`
<div class="card"><b>Recibir confirmación del operador</b><textarea id="rc" rows="2" placeholder="Pega aquí el mensaje CONFIRMADO..."></textarea><button class="b" onclick="importarConf()">APLICAR CONFIRMACIÓN</button></div>
<div class="card"><b>Recibir reporte del operador</b><textarea id="ri" rows="3" placeholder="Pega aquí el mensaje REPORTE..."></textarea><button class="b" onclick="importarRep()">APLICAR REPORTE</button></div>`}
m.innerHTML=h}
else if(D.tab==1){const V=vlist();const on=navigator.onLine;
let h=`<div class="net ${on?"on1":"off1"}">${on?"📶 Con internet":"✈ Sin internet · todo se guarda en el teléfono"}</div>`+nubeCard();
if(!V.length)h+=`<div class="card"><b>Cargar ruta</b><br><small>Copia el mensaje que empieza con RUTA# y pégalo aquí. Después funciona sin internet.</small><textarea id="rt" rows="5" placeholder="Pega aquí el mensaje RUTA#..."></textarea><button class="b g" onclick="cargarRuta()">CARGAR RUTA</button></div>`;
else{const cl=D.clientes.map((c,i)=>({c,i})).filter(x=>x.c.van==D.vanSel&&!x.c.canc);
const late=lateList();
if(D.pend)h+=`<div class="card y"><b>WhatsApp no se abrió solo</b><button class="b g" onclick="abrirPend()">📲 TOCA PARA ABRIR WHATSAPP</button></div>`;
if(late.length)h+=`<div class="card" style="background:#ffe0b2;border:2px solid #e8890c"><b>⏰ ${late.length} recogida(s) con retraso</b><br>${late.map(x=>`${x.lv=="r"?"🔴":"🟠"} ${x.c.nombre} · ${x.c.hotel} · +${x.m} min`).join("<br>")}</div>`;
h+=D.confOp?`<div class="card"><span class="ok">✅ Confirmaste la ruta a las ${hm(D.confOp)}</span><button class="b n" onclick="confirmarRuta()">REENVIAR CONFIRMACIÓN</button></div>`
:`<div class="card y"><b>Confirma que recibiste tu ruta</b><br><small>La oficina espera tu confirmación.</small><button class="b g" onclick="confirmarRuta()">✅ CONFIRMAR RUTA</button></div>`;
h+=`<select onchange="selVan(this.value)">${V.map(v=>`<option value="${v.id}" ${v.id==D.vanSel?"selected":""}>Van ${v.id}${D.opNombre?" · "+D.opNombre:""}</option>`).join("")}</select>`;
const r=cl.filter(x=>x.c.est=="A").length,pr=pendRep(),nf=cl.filter(x=>x.c.fotoOk).length,ns=cl.filter(x=>x.c.fotoOk&&!x.c.fotoEnv).length,evs=cl.filter(x=>x.c.est=="N"||x.c.est=="S"),nv=evs.filter(x=>x.c.vidOk).length;
h+=`<div class="card big">Recogidos ${r} / ${cl.length}<br><small>Pendientes ${cl.filter(x=>x.c.est=="P").length} · 📷 ${nf} fotos${ns?" · sin enviar "+ns:""}${evs.length?" · 🎥 "+nv+"/"+evs.length+" videos":""}</small></div>`;
h+=D.salida?`<div class="card"><span class="ok">🚐 Saliste a las ${hm(D.salida)}</span>${D.salidaPos?`<br><small>Ubicación enviada: ${D.salidaPos.lat.toFixed(4)}, ${D.salidaPos.lng.toFixed(4)}</small>`:`<br><span class="warn">Salida sin ubicación</span>`}
<button class="b" onclick="enviarUbicacion()">📍 ENVIAR MI UBICACIÓN OTRA VEZ</button>
<small>Para que la oficina te siga en vivo: en el grupo de WhatsApp toca el clip → Ubicación → Compartir ubicación en tiempo real. La app no puede activarlo por ti.</small></div>`
:`<button class="b g" onclick="salir()">▶ SALIR (envía hora y ubicación)</button>`;
const nx=nextNav();
h+=`<button class="b" onclick="navegar()">🧭 NAVEGAR${nx?" A "+nx.nombre+(nx.hora?" ("+nx.hora+")":""):""}</button>`;
cl.sort((a,b)=>(a.c.min==null)-(b.c.min==null)||a.c.min-b.c.min).forEach(({c,i})=>{const names={P:"Pendiente",A:"Abordó",N:"No está",S:"No show"};let cd="";
if(c.llego&&c.est=="P"){const left=Math.max(0,D.ajustes.tol*60-Math.floor((Date.now()-c.llego)/1000));
cd=`<div>⏱ Tolerancia: ${Math.floor(left/60)}:${String(left%60).padStart(2,"0")}</div>`}
const rm=retrasoDe(c),lv=rm>=0?lvDe(rm):"";
h+=`<div class="card" style="${lv?"border-left:10px solid "+(lv=="r"?"#c62828":"#e8890c"):""}"><b>${c.nombre}</b> · ${c.pax||"⚠"} pax <span class="pill st-${c.est}">${names[c.est]}</span><br>${c.hora} · ${c.hotel}${c.hab?" · hab "+c.hab:""} · <small>${c.tour}</small>${lv?`<div class="${lv=="r"?"warn":"nar"}">⏰ +${rm} min de retraso</div>`:""}${c.est=="A"&&c.demora>=D.ajustes.retraso?`<div class="nar">Se recogió con +${c.demora} min de retraso</div>`:""}${cd}
<div class="row"><button class="b n" onclick="llegue(${i})">LLEGUÉ</button><button class="b g" onclick="est(${i},'A')">Abordó</button></div>
<div class="row"><button class="b o" onclick="est(${i},'N')">No está</button><button class="b r" onclick="if(confirm('¿Confirmar NO SHOW?'))est(${i},'S')">No show</button></div>
${(c.est=="N"||c.est=="S")?vidBlock(c,i):""}
${c.est=="A"?`<div class="row"><label class="b ${c.fotoOk?"n":"g"}">${c.fotoOk?"📷 REPETIR FOTO":"📷 TOMAR FOTO"}<input type="file" accept="image/*" capture="environment" style="display:none" onchange="fotoSel(${i},this)"></label><button class="b n" onclick="fotoOmitir(${i})">Sin foto</button></div>
${c.fotoOk?`<img class="th" data-fid="${fotoId(i)}" onclick="verFoto(this.dataset.fid)" alt="cupón">
${c.fotoEnv?`<div class="ok">✔ Compartida a las ${hm(c.fotoEnv)}</div><button class="b n" onclick="enviarFoto(${i})">📤 Enviar de nuevo</button>`:`<button class="b g" onclick="enviarFoto(${i})">📤 ENVIAR ESTA FOTO AL GRUPO</button>`}`:""}<small>${c.foto}</small>`:""}
${c.est!="P"?`<button class="b n" onclick="est(${i},'P')">Deshacer</button>`:""}</div>`});
h+=`<div class="card"><b>Al terminar de recoger, ve en este orden:</b>`;
dests(cl.map(x=>x.c)).forEach((x,i)=>{const b=D.bajaron[D.vanSel+"|"+x.p],pa=x.cl.filter(c=>c.est=="A").reduce((s,c)=>s+c.pax,0),sinPax=!b&&pa==0&&!x.cl.some(c=>c.est=="P");
h+=`<div style="margin-top:10px">🏁 ${i+1}) ${x.p}<br><small>${x.t.join(", ")} · ${pa} pax a bordo</small>`+
(b?`<div class="ok">✔ Bajaron ${b.pax} pax · ${hm(b.t)}</div><button class="b n" onclick="deshacerBajar(${D.vanSel},'${x.p.replace(/'/g,"\\'")}')">Deshacer</button>`
:sinPax?`<div class="nar">⏭ Sin pasajeros a bordo para este destino: omite esta parada.</div>`
:`<button class="b g" onclick="bajar(${D.vanSel},'${x.p.replace(/'/g,"\\'")}')">${x.coz?"BAJARON EN "+x.p.toUpperCase():"LLEGAMOS A "+x.p.toUpperCase()}</button>`)+`</div>`});
h+=`</div><div class="card ${pr?"y":""}"><b>Reporte a la oficina</b><br><small>${pr?"Cambios sin reportar: "+pr:"Todo reportado"}</small><button class="b" onclick="reportar()">📩 ENVIAR REPORTE A LA OFICINA</button><small>Si no hay señal, el mensaje queda en cola en WhatsApp y sale cuando regrese.</small></div>
<div class="card"><b>Fotos de cupones</b><br><small>${nf} guardadas en este teléfono por ${D.ajustes.fotoDias} días.</small><button class="b" onclick="compartirFotos()">📤 ENVIAR TODAS LAS FOTOS DE LA VAN</button></div>`;
h+=`<div class="card"><small>Nuevo día o nueva ruta:</small><textarea id="rt" rows="3" placeholder="Pega aquí otro mensaje RUTA#..."></textarea><button class="b n" onclick="cargarRuta()">CARGAR OTRA RUTA</button></div>`}
m.innerHTML=h;thumbs()}
else{m.innerHTML=`<div class="card"><b>Operadores</b><br><small>El teléfono sirve para el botón LLAMAR cuando alguien no confirma.</small>${D.ops.map((o,i)=>`<div style="margin-top:8px"><input value="${o.n}" placeholder="Nombre" onchange="setOp(${i},'n',this.value)"><input type="tel" value="${o.tel}" placeholder="Teléfono" onchange="setOp(${i},'tel',this.value)"></div>`).join("")}</div>
<div class="card"><b>Mapa (botón NAVEGAR)</b><br><small>Se agrega al nombre del hotel para que Google Maps lo busque en tu zona: de Tulum sur hasta Moon Palace al norte.</small><input value="${D.zonaMapa}" onchange="setZona(this.value)"></div>
<div class="card"><b>Capacidad</b></div>${ctr("Capacidad máxima por van (pax) - avisa si la oficina la pasa","cap")}
<div class="card"><b>Punto de encuentro por tour</b><br><small>Con Cozumel en la van, primero va a su punto y después al Oxxo.</small>${Object.keys(D.puntos).map(k=>`<div style="margin-top:8px">${k.charAt(0).toUpperCase()+k.slice(1)}<input value="${D.puntos[k]}" onchange="setPunto('${k}',this.value)"></div>`).join("")}</div>
<div class="card"><b>Tiempos y alertas</b><br><small>El retraso se cuenta desde la hora de cada recogida.</small></div>${ctr("Tolerancia No show (min)","tol")}${ctr("Retraso naranja (min)","retraso")}${ctr("Retraso rojo (min)","retrasoRojo")}${ctr("Espera para confirmar ruta (min)","espera")}${ctr("Intervalo GPS (seg)","gps")}
${ctr("Conservar fotos y videos (días)","fotoDias")}<button class="b n" onclick="limpiarFotos()">🗑 Borrar fotos y videos vencidos ahora</button>
<button class="b g" onclick="guardar()">GUARDAR CAMBIOS</button>`}}
window.addEventListener("online",render);window.addEventListener("offline",render);
let ultMin=-1;
setInterval(()=>{if(D.opNombre&&D.clientes.length){checkRetrasos();const nm=nowMin();if(nm!=ultMin){ultMin=nm;if(D.tab==1){render();return}}}
if(D.tab==1&&D.clientes.some(c=>c.llego&&c.est=="P")){render();return}
if(D.tab==0){let ch=false;document.querySelectorAll(".cd").forEach(s=>{const e=estConf(+s.dataset.van);if(e.s!="esp")ch=true;else s.textContent=mmss(e.left)});if(ch)render()}},1000);
purgarFotos().catch(()=>{});
if("serviceWorker" in navigator&&location.protocol.indexOf("http")==0){navigator.serviceWorker.register("sw.js").catch(()=>{})}
document.querySelectorAll("nav button").forEach((b,i)=>{if(!PERM.includes(i))b.style.display="none"});
if(!PERM.includes(D.tab))D.tab=PERM[0];
render();
