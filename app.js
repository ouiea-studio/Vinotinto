import {datos,sesion,COLS} from './datos.js';

const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TIPOS=['Comida','Aseo casa','Aseo personal','Skincare','Botiquín','Otro'];
const CATS=['Documentos','Ropa','Aseo','Extras'];
const CLIMA={frio:'Frío',intermedio:'Intermedio',caliente:'Caliente'};
const LISTA={Documentos:{t:['Pasaporte o cédula','Tiquetes y reservas','Tarjetas y algo de efectivo','Seguro de viaje']},
 Ropa:{t:['Ropa interior','Medias','Pijama','Zapatos cómodos'],frio:['Chaqueta abrigada','Saco o buzo','Pantalones largos','Bufanda','Guantes','Gorro'],intermedio:['Chaqueta liviana','Saco','Pantalones','Camisetas'],caliente:['Vestido de baño','Shorts','Camisetas frescas','Sandalias','Sombrero o gorra']},
 Aseo:{t:['Cepillo y crema dental','Desodorante','Shampoo','Medicamentos'],frio:['Crema humectante','Bálsamo labial'],intermedio:['Bloqueador'],caliente:['Bloqueador','Repelente','Aloe vera']},
 Extras:{t:['Cargadores','Adaptador de enchufe','Audífonos','Botella de agua'],frio:['Termo'],intermedio:['Paraguas'],caliente:['Gafas de sol','Bolso de playa']}};
const listaClima=c=>CATS.flatMap(k=>[...(LISTA[k].t||[]),...(LISTA[k][c]||[])].map(n=>({n,k})));
const catOf=i=>CATS.includes(i.k)?i.k:'Extras';
const BASICA=['Pasaporte o cédula','Tiquetes y reservas','Cargadores','Adaptador de enchufe','Audífonos','Medicamentos','Cepillo y crema dental','Desodorante','Bloqueador','Ropa interior','Medias','Pijama','Chaqueta','Zapatos cómodos','Gafas de sol','Botella de agua','Tarjetas y algo de efectivo'];
const CHECK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const hoy=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const fmt=f=>{if(!f)return'';const[y,m,d]=f.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('es-CO',{weekday:'short',day:'numeric',month:'short'})};
const masMes=f=>{const[y,m,d]=(f||hoy()).split('-').map(Number);const last=new Date(y,m+1,0).getDate();const n=new Date(y,m,Math.min(d,last));return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0')};
const REPN={semana:'Cada semana',mes:'Cada mes',anio:'Cada año'};
const repOf=o=>o.rep===true?'mes':o.rep?o.rep:o.anual?'anio':'';
const dstr=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const sigF=(f,r)=>{const[y,m,d]=(f||hoy()).split('-').map(Number);if(r==='semana')return dstr(new Date(y,m-1,d+7));if(r==='anio')return dstr(new Date(y+1,m-1,Math.min(d,new Date(y+1,m,0).getDate())));return masMes(f)};
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
let yo='';try{yo=localStorage.getItem('casa-yo')||''}catch(e){}
let vista='mercado';try{vista=localStorage.getItem('casa-vista')||'mercado'}catch(e){}
if(['mercado','viajes','casa','notas'].includes(location.hash.slice(1)))vista=location.hash.slice(1);
const S={mercado:new Map(),viajes:new Map(),items:new Map(),casa:new Map(),fechas:new Map()};
const F={tipo:'Todo',dueno:'Todos',q:''};
let db=null,viaje=null,llego=false;

function pintaYo(){$('yoJS').setAttribute('aria-pressed',yo==='JS');$('yoLD').setAttribute('aria-pressed',yo==='LD')}
for(const w of['JS','LD'])$('yo'+w).onclick=()=>{yo=yo===w?'':w;try{localStorage.setItem('casa-yo',yo)}catch(e){}pintaYo()};
pintaYo();

function ver(v){vista=v;try{localStorage.setItem('casa-vista',v)}catch(e){}
  for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-selected',b.dataset.v===v);
  for(const s of['mercado','viajes','casa','notas'])$('v-'+s).hidden=s!==v;
  if(location.hash!=='#'+v)history.replaceState(null,'','#'+v)}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>ver(b.dataset.v);
const SEC={mercado:['Mercado','Lo que falta en la cocina'],viajes:['Viajes','Maletas y checklists'],casa:['Casa','Pendientes y pagos'],notas:['Calendario','Fechas importantes']};
function centra(){const p=$('pan');p.scrollLeft=Math.max(0,(p.scrollWidth*0.55)-p.clientWidth/2)}
function abre(v){if(!SEC[v]){document.body.dataset.sec='';$('home').hidden=false;$('app').hidden=true;requestAnimationFrame(centra);if(location.hash)history.replaceState(null,'',location.pathname+location.search);scrollTo(0,0);return}ver(v);document.body.dataset.sec=v;$('home').hidden=true;$('app').hidden=false;$('secT').textContent=SEC[v][0];subt();scrollTo(0,0)}
function subt(){const v=document.body.dataset.sec;if(!SEC[v])return;const n=v==='mercado'?$('nMer'):v==='casa'?$('nCasa'):null;if(v==='notas'){$('secS').textContent=SEC[v][1]+($('nCuenta').textContent?' · '+$('nCuenta').textContent:'');return}$('secS').textContent=SEC[v][1]+(n&&!n.hidden&&n.textContent?' · '+n.textContent+(v==='mercado'?' por comprar':' para hoy'):'')}
function cuentas(){const m=$('nMer'),c=$('nCasa');$('hMer').textContent=!m.hidden&&m.textContent?m.textContent+(m.textContent==='1'?' ítem':' ítems'):'Al día';$('hCasa').textContent=!c.hidden&&c.textContent?c.textContent+' para hoy':'Al día';subt()}
new MutationObserver(cuentas).observe(document.querySelector('nav'),{subtree:true,childList:true,characterData:true,attributes:true});
for(const g of document.querySelectorAll('.hot')){g.onclick=()=>abre(g.dataset.v);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();abre(g.dataset.v)}}}
for(const b of document.querySelectorAll('.m'))b.onclick=()=>abre(b.dataset.v);
$('aSala').onclick=()=>abre(null);
addEventListener('hashchange',()=>{const h=location.hash.slice(1);abre(h)});
const h0=location.hash.slice(1);ver(vista);abre(h0);

let undoFn=null,tT=0;
function toast(msg,fn){$('tMsg').textContent=msg;undoFn=fn;$('tUndo').hidden=!fn;$('toast').hidden=false;clearTimeout(tT);tT=setTimeout(()=>{$('toast').hidden=true;undoFn=null},6000)}
$('tUndo').onclick=()=>{const f=undoFn;undoFn=null;$('toast').hidden=true;f&&f()};

function estado(t,warn){$('estado').textContent=t;$('estado').className='note'+(warn?' warn':'');$('estado').hidden=!t;if(t&&warn&&!$('home').hidden)toast(t)}
const errGuardar=e=>estado(e?.code==='permission-denied'?'Tu cuenta no tiene permiso para cambiar la casa.':'No se pudo guardar. Intenta de nuevo.',1);
async function guardar(col,id,data){if(!db){estado('Sin conexión a los datos.',1);return false}
  try{await db.set(col,id,data,errGuardar);return true}catch(e){errGuardar(e);return false}}
async function borrar(col,id){if(!db)return false;try{await db.del(col,id,errGuardar);return true}catch(e){errGuardar(e);return false}}
const cambia=(col,id,patch)=>{const o=S[col].get(id);if(!o)return;return guardar(col,id,{...o,...patch})};

/* ---------- Mercado ---------- */
function filtros(){
  $('tipos').innerHTML=['Todo',...TIPOS].map(t=>`<button class="chip" data-t="${esc(t)}" aria-pressed="${F.tipo===t}">${esc(t)}</button>`).join('');
  $('duenos').innerHTML=['Todos','Ambos','JS','LD'].map(t=>`<button class="chip" data-d="${t}" aria-pressed="${F.dueno===t}">${t==='Todos'?'De todos':t==='Ambos'?'De los dos':'De '+t}</button>`).join('')}
$('tipos').onclick=e=>{const b=e.target.closest('[data-t]');if(b){F.tipo=b.dataset.t;filtros();pintaMercado()}};
$('duenos').onclick=e=>{const b=e.target.closest('[data-d]');if(b){F.dueno=b.dataset.d;filtros();pintaMercado()}};
$('q').oninput=()=>{F.q=$('q').value.trim();pintaMercado()};
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const orden=(a,b)=>norm(a.n).localeCompare(norm(b.n));
function fila(o,modo){const sub=[o.d&&o.d!=='Ambos'?'De '+o.d:'',modo==='c'&&o.por?'Pidió '+o.por:''].filter(Boolean).join(' · ');
  if(modo==='c')return `<li class="row" data-id="${esc(o.id)}"><button class="chk" data-a="comprado" aria-label="Comprado: ${esc(o.n)}">${CHECK}</button><button class="t" data-a="editar"><b>${esc(o.n)}</b>${sub?`<span>${esc(sub)}</span>`:''}</button>${/^https:\/\//.test(o.url||'')?`<a class="add" href="${esc(o.url)}" target="_blank" rel="noopener" style="display:grid;place-items:center;text-decoration:none">Tienda ↗</a>`:''}</li>`;
  return `<li class="row" data-id="${esc(o.id)}"><button class="t" data-a="editar">${esc(o.n)}<span>${esc([o.t,sub].filter(Boolean).join(' · '))}</span></button><button class="add${o.c?' on':''}" data-a="toggle" aria-pressed="${!!o.c}">${o.c?'En lista':'+ Lista'}</button></li>`}
function pintaMercado(){queueMicrotask(resumen);
  const all=[...S.mercado.values()];
  const c=all.filter(o=>o.c).sort(orden);
  $('cuenta').textContent=c.length?c.length+(c.length===1?' producto':' productos'):'';
  $('nMer').hidden=!c.length;$('nMer').textContent=c.length;
  if(!c.length)$('comprar').innerHTML=llego?'<p class="empty">Nada por comprar. Toca “+ Lista” en el catálogo para agregar.</p>':'';
  else $('comprar').innerHTML=TIPOS.concat(['']).map(t=>{const g=c.filter(o=>(o.t||'')===t||(t==='Otro'&&!TIPOS.includes(o.t||'Otro')));return g.length?`<h3>${esc(t||'Sin tipo')}</h3><ul>${g.map(o=>fila(o,'c')).join('')}</ul>`:''}).join('');
  const q=norm(F.q);
  const cat=all.filter(o=>(F.tipo==='Todo'||o.t===F.tipo)&&(F.dueno==='Todos'||o.d===F.dueno)&&(!q||norm(o.n).includes(q))).sort(orden);
  $('catalogo').innerHTML=cat.map(o=>fila(o,'k')).join('')||(llego?'<li class="empty">No hay productos con ese filtro.</li>':'');
  const exacto=all.some(o=>norm(o.n)===q);
  $('nuevoBox').innerHTML=q&&!exacto?`<button class="go" id="nuevo" style="width:100%;margin-bottom:8px">Agregar “${esc(F.q)}” al catálogo</button>`:'';
}
$('nuevoBox').onclick=e=>{if(e.target.id==='nuevo')abrir(null,F.q)};
async function accion(e){const b=e.target.closest('[data-a]');if(!b)return;const id=b.closest('[data-id]').dataset.id;const o=S.mercado.get(id);if(!o)return;
  if(b.dataset.a==='editar')return abrir(o);
  if(b.dataset.a==='comprado'){const prev={...o};if(await cambia('mercado',id,{c:false,at:Date.now()}))toast(o.n+' comprado',()=>guardar('mercado',id,prev))}
  if(b.dataset.a==='toggle'){const prev={...o};await cambia('mercado',id,o.c?{c:false}:{c:true,por:yo,at:Date.now()});if(!prev.c)toast(o.n+' agregado a la lista',()=>guardar('mercado',id,prev))}}
$('comprar').onclick=accion;$('catalogo').onclick=accion;
$('dTipo').innerHTML=TIPOS.map(t=>`<option>${t}</option>`).join('');
let editando=null;
function abrir(o,nombre){editando=o;$('dTit').textContent=o?'Editar producto':'Nuevo producto';$('dNombre').value=o?o.n:nombre||'';$('dTipo').value=o?(TIPOS.includes(o.t)?o.t:'Otro'):(F.tipo!=='Todo'?F.tipo:'Comida');$('dDueno').value=o?(o.d||'Ambos'):'Ambos';$('dUrl').value=o?o.url||'':'';$('dDel').hidden=!o;$('dlg').showModal()}
$('dlg').addEventListener('close',async()=>{const r=$('dlg').returnValue;$('dlg').returnValue='';const o=editando;editando=null;
  if(r==='ok'){const n=$('dNombre').value.trim();if(!n)return;const data={n,t:$('dTipo').value,d:$('dDueno').value,url:$('dUrl').value.trim()};
    if(o)await cambia('mercado',o.id,data);else{const id=nid();await guardar('mercado',id,{...data,c:true,por:yo,at:Date.now()});$('q').value='';F.q='';pintaMercado();toast(n+' agregado y en la lista')}}
  if(r==='del'&&o){const prev={...o};delete prev.id;if(await borrar('mercado',o.id))toast(o.n+' eliminado',()=>guardar('mercado',o.id,prev))}});

/* ---------- Viajes ---------- */
function pintaViajes(){queueMicrotask(resumen);
  const vs=[...S.viajes.values()].sort((a,b)=>(a.f||'9').localeCompare(b.f||'9'));
  const it=[...S.items.values()];
  $('trips').innerHTML=vs.map(v=>{const m=it.filter(i=>i.v===v.id),k=m.filter(i=>i.ok).length,p=m.length?Math.round(k/m.length*100):0;
    return `<button class="trip" data-id="${esc(v.id)}"><strong>${esc(v.n)}</strong><span>${v.f?esc(fmt(v.f)):'Sin fecha'} · ${k} de ${m.length} listos</span><div class="meter"><i style="width:${p}%"></i></div></button>`}).join('')||(llego?'<p class="empty">Todavía no hay viajes. Crea uno arriba y agrega su lista básica.</p>':'');
  if(viaje&&!S.viajes.has(viaje))viaje=null;
  $('viajeLista').hidden=!!viaje;$('viajeDet').hidden=!viaje;
  if(viaje){const v=S.viajes.get(viaje);const m=it.filter(i=>i.v===viaje).sort((a,b)=>(CATS.indexOf(catOf(a))-CATS.indexOf(catOf(b)))||(a.ok-b.ok)||(a.at||0)-(b.at||0));
    $('vTitulo').textContent=v.n;$('vSub').textContent=[v.f?fmt(v.f):'',v.clima?'Clima '+CLIMA[v.clima].toLowerCase():'',m.filter(i=>i.ok).length+' de '+m.length+' listos'].filter(Boolean).join(' · ');
    let lc='';$('items').innerHTML=m.map(i=>{const c=catOf(i);const hd=c!==lc?(lc=c,`<li class="cath">${esc(c)}</li>`):'';return hd+`<li class="row${i.ok?' done':''}" data-id="${esc(i.id)}"><button class="chk" data-a="ok" aria-label="Listo: ${esc(i.n)}">${CHECK}</button><span class="t"><b>${esc(i.n)}</b></span><button class="x" data-a="del" aria-label="Quitar ${esc(i.n)}">×</button></li>`}).join('')||'<li class="empty">La maleta está vacía. Agrega cosas o usa la lista básica.</li>'}}
$('trips').onclick=e=>{const b=e.target.closest('.trip');if(b){viaje=b.dataset.id;pintaViajes();scrollTo(0,0)}};
$('volver').onclick=()=>{viaje=null;pintaViajes()};
$('fViaje').onsubmit=async e=>{e.preventDefault();const n=$('vNombre').value.trim(),clima=$('vClima').value;if(!n||!clima)return;const id=nid();if(await guardar('viajes',id,{n,f:$('vFecha').value,clima,at:Date.now()})){$('fViaje').reset();viaje=id;pintaViajes();let t=Date.now();for(const x of listaClima(clima))await guardar('items',nid(),{v:id,n:x.n,k:x.k,ok:false,at:t++})}};
$('fItem').onsubmit=async e=>{e.preventDefault();const n=$('iNombre').value.trim();if(!n||!viaje)return;if(await guardar('items',nid(),{v:viaje,n,k:$('iCat').value,ok:false,at:Date.now()}))$('iNombre').value=''};
$('basica').onclick=async()=>{if(!viaje)return;const c=S.viajes.get(viaje)?.clima||'intermedio';const ya=new Set([...S.items.values()].filter(i=>i.v===viaje).map(i=>norm(i.n)));let t=Date.now();for(const x of listaClima(c))if(!ya.has(norm(x.n)))await guardar('items',nid(),{v:viaje,n:x.n,k:x.k,ok:false,at:t++})};
$('items').onclick=async e=>{const b=e.target.closest('[data-a]');if(!b)return;const id=b.closest('[data-id]').dataset.id;const i=S.items.get(id);if(!i)return;
  if(b.dataset.a==='ok')cambia('items',id,{ok:!i.ok});
  if(b.dataset.a==='del'){const prev={...i};delete prev.id;if(await borrar('items',id))toast(i.n+' quitado',()=>guardar('items',id,prev))}};
let pideBorrar=0;
$('borrarViaje').onclick=async()=>{if(!viaje)return;if(Date.now()-pideBorrar>4000){pideBorrar=Date.now();$('borrarViaje').textContent='Toca otra vez para borrar';setTimeout(()=>$('borrarViaje').textContent='Borrar viaje',4000);return}
  pideBorrar=0;$('borrarViaje').textContent='Borrar viaje';const id=viaje,v={...S.viajes.get(id)};delete v.id;const its=[...S.items.values()].filter(i=>i.v===id);
  for(const i of its)await borrar('items',i.id);await borrar('viajes',id);viaje=null;pintaViajes();
  toast('Viaje borrado',async()=>{await guardar('viajes',id,v);for(const i of its){const c={...i};delete c.id;await guardar('items',i.id,c)}})};

/* ---------- Casa ---------- */
$('cTipo').onchange=()=>{$('cRep').value=$('cTipo').value==='pago'?'mes':''};
$('fCasa').onsubmit=async e=>{e.preventDefault();const n=$('cNombre').value.trim();if(!n)return;
  if(await guardar('casa',nid(),{n,k:$('cTipo').value,q:$('cQuien').value,f:$('cFecha').value,rep:$('cRep').value,ok:false,por:yo,at:Date.now()})){$('cNombre').value='';$('cFecha').value='';$('cRep').value=''}};
function filaC(o){const h=hoy(),late=o.f&&o.f<h&&!o.ok,isHoy=o.f===h&&!o.ok;
  const sub=[o.q&&o.q!=='Ambos'?o.q:'Los dos',o.f?(late?'Venció '+fmt(o.f):isHoy?'Hoy':fmt(o.f)):'',REPN[repOf(o)]||'',o.ult?'Último pago '+fmt(o.ult):''].filter(Boolean);
  return `<li class="row${o.ok?' done':''}" data-id="${esc(o.id)}"><button class="chk" data-a="ok" aria-label="Hecho: ${esc(o.n)}">${CHECK}</button><button class="t" data-a="editar"><b>${esc(o.n)}${late?'<span class="tag v">Vencido</span>':isHoy?'<span class="tag">Hoy</span>':''}</b><span class="${late?'late':''}">${esc(sub.join(' · '))}</span></button></li>`}
function pintaCasa(){queueMicrotask(resumen);const all=[...S.casa.values()];const pend=all.filter(o=>!o.ok).sort((a,b)=>(a.f||'9999').localeCompare(b.f||'9999')||orden(a,b));
  const pagos=pend.filter(o=>o.k==='pago'),tareas=pend.filter(o=>o.k!=='pago'),hechos=all.filter(o=>o.ok).sort((a,b)=>(b.at||0)-(a.at||0));
  const urg=pend.filter(o=>o.f&&o.f<=hoy()).length;$('nCasa').hidden=!urg;$('nCasa').textContent=urg;
  $('pagos').innerHTML=pagos.map(filaC).join('')||(llego?'<li class="empty">Sin pagos. Agrega luz, agua, gas, internet y administración con “Cada mes”.</li>':'');
  $('tareas').innerHTML=tareas.map(filaC).join('')||(llego?'<li class="empty">Sin pendientes.</li>':'');
  $('hechos').innerHTML=hechos.slice(0,40).map(filaC).join('');$('hechosSum').textContent='Hechos ('+hechos.length+')'}
async function accionC(e){const b=e.target.closest('[data-a]');if(!b)return;const id=b.closest('[data-id]').dataset.id;const o=S.casa.get(id);if(!o)return;
  if(b.dataset.a==='editar')return abrirC(o);
  const prev={...o};delete prev.id;
  if(o.ok){cambia('casa',id,{ok:false});return}
  if(repOf(o)){const nf=sigF(o.f,repOf(o));if(await cambia('casa',id,{f:nf,ult:hoy(),at:Date.now()}))toast((o.k==='pago'?'Pagado':'Hecho')+'. Próximo: '+fmt(nf),()=>guardar('casa',id,prev))}
  else if(await cambia('casa',id,{ok:true,at:Date.now()}))toast(o.n+' hecho',()=>guardar('casa',id,prev))}
$('pagos').onclick=accionC;$('tareas').onclick=accionC;$('hechos').onclick=accionC;
let editC=null;
function abrirC(o){editC=o;$('eNombre').value=o.n;$('eTipo').value=o.k==='pago'?'pago':'tarea';$('eQuien').value=o.q||'Ambos';$('eFecha').value=o.f||'';$('eRep').value=repOf(o);$('dlgC').showModal()}
$('dlgC').addEventListener('close',async()=>{const r=$('dlgC').returnValue;$('dlgC').returnValue='';const o=editC;editC=null;if(!o)return;
  if(r==='ok'){const n=$('eNombre').value.trim();if(n){await cambia('casa',o.id,{n,k:$('eTipo').value,q:$('eQuien').value,f:$('eFecha').value,rep:$('eRep').value})}}
  if(r==='del'){const prev={...o};delete prev.id;if(await borrar('casa',o.id))toast(o.n+' eliminado',()=>guardar('casa',o.id,prev))}});


/* ---------- Calendario ---------- */
const proxF=o=>{const r=repOf(o);let f=o.f;if(!r||!f)return f;let i=0;const h=hoy();if(r==='anio'&&f<h){const[y,m,d]=f.split('-');f=new Date().getFullYear()+'-'+m+'-'+d}while(f<h&&i++<800)f=sigF(f,r);return f};
const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
function filaF(o,pas){const f=pas?o.f:proxF(o);const[y,m,d]=f.split('-').map(Number);const dias=Math.round((new Date(y,m-1,d)-new Date(hoy()+'T00:00'))/864e5);
  const cuando=pas?'':dias===0?'Hoy':dias===1?'Mañana':dias<=30?'En '+dias+' días':'';
  const sub=[o.h||'',o.q&&o.q!=='Ambos'?o.q:'Los dos',REPN[repOf(o)]||''].filter(Boolean).join(' · ');
  return `<li class="row fecha" data-id="${esc(o.id)}"><span class="dia"><b>${d}</b><small>${MES[m-1]}${y!==new Date().getFullYear()?' '+y:''}</small></span><span class="t"><b>${esc(o.n)}${cuando?`<span class="tag${dias<=1?' v':''}">${cuando}</span>`:''}</b><span>${esc(sub)}</span></span><button class="x" data-a="del" aria-label="Borrar ${esc(o.n)}">×</button></li>`}
function proximas(){return [...S.fechas.values()].filter(o=>o.f&&proxF(o)>=hoy()).sort((a,b)=>proxF(a).localeCompare(proxF(b)))}
function pintaNotas(){queueMicrotask(resumen);const up=proximas();const pas=[...S.fechas.values()].filter(o=>o.f&&proxF(o)<hoy()).sort((a,b)=>b.f.localeCompare(a.f));
  $('nCuenta').textContent=up.length?up.length+(up.length===1?' fecha':' fechas'):'';
  $('hNot').textContent=up.length?(()=>{const[y,m,d]=proxF(up[0]).split('-').map(Number);return 'Próxima: '+d+' '+MES[m-1]})():'Sin fechas';
  $('fechas').innerHTML=up.map(o=>filaF(o,false)).join('')||(llego?'<li class="empty">Sin fechas. Agrega cumpleaños, aniversarios o citas.</li>':'');
  $('pasadas').innerHTML=pas.slice(0,40).map(o=>filaF(o,true)).join('');$('pasadasSum').textContent='Pasadas ('+pas.length+')';subt()}
$('fFecha').onsubmit=async e=>{e.preventDefault();const n=$('fNombre').value.trim(),f=$('fDia').value;if(!n||!f)return;
  if(await guardar('fechas',nid(),{n,f,h:$('fHora').value||'',q:$('fQuien').value,rep:$('fRep').value,por:yo||'',at:Date.now()})){$('fFecha').reset()}};
const icsTxt=s=>String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
function vevent(o){const f=o.f.replace(/-/g,'');const st=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');const L=['BEGIN:VEVENT','UID:'+o.id+'@vinotinto','DTSTAMP:'+st,'SUMMARY:'+icsTxt(o.n)];
  if(o.h){const[hh,mm]=o.h.split(':').map(Number);const e=new Date(2000,0,1,hh+1,mm);L.push('DTSTART;TZID=America/Bogota:'+f+'T'+o.h.replace(':','')+'00','DTEND;TZID=America/Bogota:'+f+'T'+String(e.getHours()).padStart(2,'0')+String(e.getMinutes()).padStart(2,'0')+'00')}
  else{const[y,m,d]=o.f.split('-').map(Number);const n=new Date(y,m-1,d+1);L.push('DTSTART;VALUE=DATE:'+f,'DTEND;VALUE=DATE:'+n.getFullYear()+String(n.getMonth()+1).padStart(2,'0')+String(n.getDate()).padStart(2,'0'))}
  const rr={semana:'WEEKLY',mes:'MONTHLY',anio:'YEARLY'}[repOf(o)];if(rr)L.push('RRULE:FREQ='+rr);
  L.push('DESCRIPTION:'+icsTxt('Vinotinto · '+(o.q&&o.q!=='Ambos'?o.q:'Los dos')),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsTxt(o.n),'TRIGGER:'+(o.h?'-PT1H':'-PT15H'),'END:VALARM','END:VEVENT');return L}
function ics(list){const tz=['BEGIN:VTIMEZONE','TZID:America/Bogota','BEGIN:STANDARD','DTSTART:19700101T000000','TZOFFSETFROM:-0500','TZOFFSETTO:-0500','TZNAME:-05','END:STANDARD','END:VTIMEZONE'];
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Vinotinto//Casa//ES','CALSCALE:GREGORIAN','X-WR-CALNAME:Vinotinto',...tz,...list.flatMap(vevent),'END:VCALENDAR'].join('\r\n')+'\r\n'}
async function bajaIcs(list,name){if(!list.length){estado('No hay fechas próximas para pasar.',1);return}
  const file=new File([ics(list)],name,{type:'text/calendar'});
  if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}}
  const u=URL.createObjectURL(file),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
const slug=t=>norm(t).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'fecha';
$('icsTodo').onclick=()=>bajaIcs(proximas(),'vinotinto-fechas.ics');
async function accionF(e){const b=e.target.closest('[data-a]');if(!b)return;const id=b.closest('[data-id]').dataset.id;const o=S.fechas.get(id);if(!o)return;
  if(b.dataset.a==='ics')return bajaIcs([o],slug(o.n)+'.ics');
  if(b.dataset.a==='del'){const prev={...o};delete prev.id;if(await borrar('fechas',id))toast(o.n+' borrada',()=>guardar('fechas',id,prev))}}
$('fechas').onclick=accionF;$('pasadas').onclick=accionF;
/* ---------- Peek ---------- */
let peekV='';
function peek(){const box=$('peek');if(!peekV){box.hidden=true;return}
  const h=hoy();let rows=[],t='',c='',tN=0;
  if(peekV==='mercado'){const L=[...S.mercado.values()].filter(o=>o.c).sort(orden);t='Mercado';tN=L.length;c='var(--coral)';const G=new Map();for(const o of L){const k=o.t||'Otro';if(!G.has(k))G.set(k,[]);G.get(k).push(o.n)}rows=[...G].map(([k,v])=>['§'+k,v])}
  if(peekV==='viajes'){c='var(--blue)';const vs=[...S.viajes.values()];const pr=vs.filter(v=>v.f&&v.f>=h).sort((a,b)=>a.f.localeCompare(b.f))[0]||vs.sort((a,b)=>(b.at||0)-(a.at||0))[0];
    t=pr?pr.n:'Viajes';if(pr){const L=[...S.items.values()].filter(i=>i.v===pr.id&&!i.ok);tN=L.length;rows=CATS.map(k=>['§'+k,L.filter(i=>catOf(i)===k).map(i=>i.n)]).filter(r=>r[1].length)}}
  if(peekV==='casa'){t='Pendientes';c='var(--mint)';rows=[...S.casa.values()].filter(o=>!o.ok).sort((a,b)=>(a.f||'9999').localeCompare(b.f||'9999')).map(o=>[o.n,o.f?fmt(o.f):'',o.f&&o.f<h])}
  if(peekV==='notas'){t='Próximas fechas';c='var(--mus)';rows=proximas().map(o=>{const[y,m,d]=proxF(o).split('-').map(Number);return[o.n,d+' '+MES[m-1]+(o.h?' · '+o.h:'')]})}
  $('pkT').textContent=t;$('pkN').textContent=tN||'';$('pkN').hidden=!tN;$('pkC').style.background=c;
  $('pkL').innerHTML=rows.length?rows.slice(0,12).map(([n,m,late])=>n[0]==='§'?`<li class="grp"><b>${esc(n.slice(1))}</b><ul>${m.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></li>`:`<li class="${late?'late':''}"><span>${esc(n)}</span>${m?`<small>${esc(m)}</small>`:''}</li>`).join('')+(rows.length>12?`<li class="vacio"><span>y ${rows.length-12} más</span></li>`:''):`<li class="vacio"><span>${llego?'Nada pendiente.':'Cargando…'}</span></li>`;
  $('pkGo').textContent='Abrir →';box.hidden=false;
  for(const b of $('res').querySelectorAll('button'))b.setAttribute('aria-expanded',b.dataset.v===peekV)}
$('pkX').onclick=()=>{peekV='';peek();for(const b of $('res').querySelectorAll('button'))b.setAttribute('aria-expanded','false')};
$('pkGo').onclick=()=>{const v=peekV;peekV='';peek();abre(v)};
/* ---------- Resumen ---------- */
function resumen(){const el=$('res');if(!el)return;
  const mer=[...S.mercado.values()].filter(o=>o.c).length;
  const vs=[...S.viajes.values()];const h=hoy();
  const prox=vs.filter(v=>v.f&&v.f>=h).sort((a,b)=>a.f.localeCompare(b.f))[0]||vs.sort((a,b)=>(b.at||0)-(a.at||0))[0];
  let via='Sin viajes';
  if(prox){const its=[...S.items.values()].filter(i=>i.v===prox.id);const ok=its.filter(i=>i.ok).length;via='Empacar '+prox.n+(its.length?' · '+ok+'/'+its.length:'')}
  const pend=[...S.casa.values()].filter(o=>!o.ok);const urg=pend.filter(o=>o.f&&o.f<=h).length;
  const casa=pend.length?pend.length+(pend.length===1?' pendiente':' pendientes')+(urg?' · '+urg+' para hoy':''):'Al día';
  const up=proximas();const notas=up.length?(()=>{const[y,m,d]=proxF(up[0]).split('-').map(Number);return up[0].n+' · '+d+' '+MES[m-1]})():'Sin fechas';
  const rows=[['mercado','var(--coral)','Mercado',mer?mer+(mer===1?' ítem':' ítems'):'Al día'],['casa','var(--mint)','Casa',casa],['notas','var(--mus)','Calendario',notas],['viajes','var(--blue)','Viajes',via]];
  el.innerHTML=rows.map(([v,c,n,t])=>`<li><button data-v="${v}" aria-expanded="${v===peekV}" aria-controls="peek"><i style="background:${c}"></i><b>${n}</b><span>${esc(llego?t:'…')}</span></button></li>`).join('');if(peekV)peek()}
$('res').onclick=e=>{const b=e.target.closest('button[data-v]');if(!b)return;peekV=peekV===b.dataset.v?'':b.dataset.v;peek();if(!peekV)b.setAttribute('aria-expanded','false')};
/* ---------- Datos ---------- */
const pinta={mercado:pintaMercado,viajes:pintaViajes,items:pintaViajes,casa:pintaCasa,fechas:pintaNotas};
filtros();pintaMercado();pintaViajes();pintaCasa();pintaNotas();
let parar=null;
function conectar(){let pend=COLS.length;const listas=new Set();
  const listo=()=>{if(llego)return;llego=true;clearTimeout(t);estado('');pintaTodo();if(!COLS.some(c=>S[c].size)&&navigator.onLine)$('dlgImp').showModal()};
  const t=setTimeout(()=>{if(COLS.some(c=>S[c].size)){listo();estado('Sin conexión. Los cambios se envían al volver la señal.',1)}else estado('Los datos aún no cargan. Revisa tu conexión.',1)},6000);
  const subs=COLS.map(col=>db.escuchar(col,(docs,deCache)=>{const m=S[col];m.clear();for(const d of docs)m.set(d.id,d);
      if(!deCache&&!listas.has(col)){listas.add(col);if(--pend===0){if(llego)estado('');listo()}}
      if(llego)pintaTodo()},
    err=>{clearTimeout(t);if(err?.code==='permission-denied'){estado('Esta cuenta no tiene acceso a la casa.');if(!$('dlgNo').open)$('dlgNo').showModal();return}estado('No se pudieron cargar los datos ('+(err?.code||'error')+').',1)}));
  estado('Cargando…');return()=>{clearTimeout(t);subs.forEach(f=>f());for(const c of COLS)S[c].clear();llego=false;pintaTodo()}}
const pintaTodo=()=>{pintaMercado();pintaViajes();pintaCasa();pintaNotas()};
filtros();pintaTodo();

$('impFile').onchange=async()=>{const f=$('impFile').files[0];if(!f)return;$('impMsg').textContent='Copiando…';
  try{const n=await db.importar(JSON.parse(await f.text()));$('dlgImp').close();toast(n+' datos copiados')}
  catch(e){$('impMsg').textContent=e?.code==='permission-denied'?'Tu cuenta no tiene permiso.':'Ese archivo no sirve. Elige vinotinto-datos.json.'}
  $('impFile').value=''};

/* ---------- Acceso ---------- */
const MSG={'auth/invalid-credential':'El correo o la contraseña no coinciden.','auth/wrong-password':'El correo o la contraseña no coinciden.','auth/user-not-found':'El correo o la contraseña no coinciden.','auth/invalid-email':'Revisa el correo.','auth/too-many-requests':'Demasiados intentos. Espera unos minutos.','auth/network-request-failed':'Sin conexión a internet.'};
const lMsg=t=>$('lMsg').textContent=t;
// Correo de quien entró en este teléfono; se borra solo con "Cerrar sesión".
const marca=c=>{try{c?localStorage.setItem('casa-correo',c):localStorage.removeItem('casa-correo')}catch(e){}};
const marcado=()=>{try{return localStorage.getItem('casa-correo')||''}catch(e){return''}};
// Si la sesión debería estar y no aparece, la app se recarga hasta dos veces antes de pedir la contraseña.
function recupera(){const c=marcado();if(!c)return false;
  try{const n=+sessionStorage.getItem('casa-intentos')||0;if(n<2&&navigator.onLine){sessionStorage.setItem('casa-intentos',n+1);setTimeout(()=>location.reload(),600);return true}sessionStorage.removeItem('casa-intentos')}catch(e){}
  $('lCorreo').value=c;lMsg('La sesión se cerró sola. Entra una vez más.');return false}
$('fLogin').onsubmit=async e=>{e.preventDefault();lMsg('');$('lOk').disabled=true;
  try{await sesion.entrar($('lCorreo').value.trim(),$('lClave').value);$('lClave').value=''}catch(e){lMsg(MSG[e?.code]||'No se pudo entrar ('+(e?.code||'error')+').')}
  $('lOk').disabled=false};
$('lOlvido').onclick=async()=>{const c=$('lCorreo').value.trim();if(!c){lMsg('Escribe primero tu correo.');return}
  try{await sesion.olvido(c);lMsg('Si ese correo tiene cuenta, te llegará un mensaje para cambiarla.')}catch(e){lMsg(MSG[e?.code]||'No se pudo enviar el correo.')}};
const salir=()=>{marca('');return sesion.salir()};
$('salir').onclick=salir;
const reintenta=()=>{$('dlgNo').close();parar?.();parar=conectar()};
$('noOtra').onclick=reintenta;
$('noSalir').onclick=()=>{$('dlgNo').close();salir()};
// El iPhone no recarga la app al volver a ella: si estaba sin acceso, probamos otra vez.
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&$('dlgNo').open)reintenta()});
if(!sesion){$('login').hidden=false;$('lOk').disabled=true;lMsg('Falta conectar la app con Firebase.')}
else sesion.alCambiar(u=>{if(u)navigator.storage?.persist?.().catch(()=>{}); // pide al teléfono no borrar la sesión guardada
  parar?.();parar=null;db=u?datos:null;
  if(u){marca(u.email);lMsg('');try{sessionStorage.removeItem('casa-intentos')}catch(e){}}else if(recupera())return;
  $('login').hidden=!!u;$('noCorreo').textContent=u?.email||'';if(u)parar=conectar();else abre(null)});

if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
