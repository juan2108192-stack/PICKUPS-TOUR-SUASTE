(function(){
const B="https://www.gstatic.com/firebasejs/"+(window.FB_VER||"13.4.0")+"/";
const N=window.Nube={user:null,ult:0,pend:false,err:""};
let S=null,tm=null,cargando=null;const hashes={};
const hhmm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
N.txt=()=>{if(!N.user)return N.err||"Sin sesión: todo sigue guardándose en el teléfono.";
if(N.err)return "⚠ "+N.err;if(N.pend)return navigator.onLine?"☁ enviando…":"☁ en cola: se enviará cuando haya internet";
return N.ult?"✅ Sincronizado "+hhmm(N.ult):"✅ Sesión iniciada"};
function paint(){const e=document.getElementById("nubeEst");if(e)e.textContent=N.txt()}
async function cargar(){if(S)return S;if(cargando)return cargando;
cargando=(async()=>{try{
const [a,au,fs]=await Promise.all([import(B+"firebase-app.js"),import(B+"firebase-auth.js"),import(B+"firebase-firestore.js")]);
const app=a.initializeApp(window.FB_CONFIG),auth=au.getAuth(app);let db;
try{db=fs.initializeFirestore(app,{localCache:fs.persistentLocalCache()})}catch(e){db=fs.getFirestore(app)}
S={au,fs,auth,db};
au.onAuthStateChanged(auth,u=>{N.user=u?{uid:u.uid,email:u.email}:null;N.err="";paint();
if(u)N.cambio(true);if(typeof render=="function")render()});
return S}catch(e){S=null;N.err="No se pudo cargar la nube (¿sin internet?).";paint();return null}finally{cargando=null}})();
return cargando}
N.login=async()=>{const e=(document.getElementById("nbE")||{}).value,p=(document.getElementById("nbP")||{}).value;
if(!e||!p){alert("Escribe correo y contraseña.");return}
const s=await cargar();if(!s){alert("No hay conexión con la nube. Intenta cuando tengas internet.");return}
try{await s.au.signInWithEmailAndPassword(s.auth,e.trim(),p)}
catch(x){alert(x&&x.code=="auth/network-request-failed"?"Sin internet para iniciar sesión.":"No pude entrar: revisa correo y contraseña.")}};
N.logout=async()=>{if(S)await S.au.signOut(S.auth)};
const limpio=o=>JSON.parse(JSON.stringify(o));
const cMin=c=>({nombre:c.nombre,pax:c.pax,hotel:c.hotel,hora:c.hora,min:c.min==null?-1:c.min,tour:c.tour,coz:esCoz(c.tour),est:c.est,t:c.t||0,demora:c.demora||0,llego:c.llego||0,fotoOk:!!c.fotoOk,vidOk:!!c.vidOk,canc:!!c.canc});
const dMin=cl=>dests(cl).map(x=>({p:x.p,coz:x.coz,pax:x.cl.reduce((s,c)=>s+c.pax,0)}));
function docs(){const out=[];
if(D.opNombre&&D.clientes.length){const van=D.vanSel,cl=D.clientes.filter(c=>c.van==van);
out.push({col:"rutas",id:D.rutaId+"_"+van,data:{opUid:N.user.uid,op:D.opNombre,van,rid:D.rutaId,confOp:D.confOp||0,salida:D.salida||0,
loc:D.salidaPos?{lat:D.salidaPos.lat,lng:D.salidaPos.lng,acc:D.salidaPos.acc||0,t:D.locT||D.salida||0}:null,
clientes:cl.map(cMin),bajaron:Object.entries(D.bajaron).filter(([k])=>k.split("|")[0]==van).map(([k,b])=>({p:k.split("|").slice(1).join("|"),t:b.t,pax:b.pax})),
dest:dMin(cl.filter(c=>!c.canc)),v:"1.1"}})}
else if(!D.opNombre){Object.entries(D.asign||{}).forEach(([van,a])=>{if(!a.rid)return;const cl=act().filter(c=>c.van==van),o=D.ops.find(x=>x.n==a.op)||{};
out.push({col:"asignaciones",id:a.rid+"_"+van,data:{van:+van,op:a.op,tel:o.tel||"",rid:a.rid,t:a.t,tEnv:a.tEnv||0,esperas:a.esperas||0,conf:a.conf||0,manual:!!a.manual,
espera:D.ajustes.espera,clientes:cl.map(cMin),dest:dMin(cl),v:"1.1"}})})}
return out}
async function push(){if(!N.user||!S||typeof D=="undefined")return;
const lista=docs().filter(d=>{const h=JSON.stringify(d.data);if(hashes[d.col+"/"+d.id]===h)return false;hashes[d.col+"/"+d.id]=h;return true});
if(!lista.length)return;N.pend=true;N.err="";paint();
try{await Promise.all(lista.map(d=>S.fs.setDoc(S.fs.doc(S.db,d.col,d.id),limpio({...d.data,upd:Date.now()}))));N.ult=Date.now()}
catch(e){lista.forEach(d=>delete hashes[d.col+"/"+d.id]);N.err=e&&e.code=="permission-denied"?"Esta cuenta no tiene permiso para enviar esto.":"No se pudo enviar ("+((e&&e.code)||"error")+")"}
N.pend=false;paint()}
N.cambio=now=>{if(!N.user||!S)return;clearTimeout(tm);tm=setTimeout(push,now?0:1500)};
window.addEventListener("online",()=>{cargar().then(()=>N.cambio(true))});
setTimeout(cargar,300);
})();
