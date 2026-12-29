// Viajes: cada viaje es un proyecto con resumen, plan por día, reservas y maleta.
// Todo vive en las colecciones que ya existían: `viajes` y `items`.
// En `items`, sin `tp` es una cosa de la maleta; con `tp` es 'ev' (reserva o actividad),
// 'pend' (pendiente antes de salir), 'mano' (dato a la mano) o 'img' (captura o QR; `de` es su reserva).
import { buscaLugar, clima, tipoClima, hayPronostico, suma, dif } from './clima.js';
import { sugiere, busca } from './sitios.js';
import { comprime, esImagen } from './imagenes.js';

export const CATS = ['Documentos', 'Ropa', 'Aseo', 'Extras'];
export const catOf = i => (CATS.includes(i.k) ? i.k : 'Extras');
export const esMaleta = i => !i.tp;
const CLIMA = { frio: 'Frío', intermedio: 'Intermedio', caliente: 'Caliente' };
const TIPO = { vuelo: 'Vuelo', hotel: 'Hotel', transporte: 'Traslado', comida: 'Comida', entrada: 'Entrada', act: 'Paseo' };
const QUIEN = ['Ambos', 'JS', 'LD'];
const PERSONAL = { Documentos: ['Documento de viaje'], Ropa: ['Ropa interior', 'Medias', 'Partes de arriba', 'Partes de abajo', 'Pijama', 'Zapatos cómodos'], Aseo: ['Cepillo de dientes'], Extras: ['Audífonos'] };
const ROPA_CLIMA = { frio: ['Abrigo', 'Gorro y guantes'], intermedio: ['Chaqueta liviana'], caliente: ['Ropa de baño', 'Gorra'] };
const COMUN = { Documentos: ['Seguro de viaje'], Aseo: ['Crema dental', 'Bloqueador', 'Medicamentos'], Extras: ['Cargadores', 'Adaptador de enchufe'] };

const P = {
  vuelo: '<path d="M3 14l18-9-6 16-3-7z"/><path d="M12 14l9-9"/>', hotel: '<path d="M3 19V6M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6M7 11h.01"/>',
  transporte: '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v3M17 16v3"/>', comida: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 1-4 5-3 10h3"/>',
  entrada: '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10"/>', act: '<path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><path d="M12 9h.01"/>',
  res: '<path d="M4 11l8-7 8 7v9H4z"/>', plan: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', maleta: '<path d="M4 8h16v12H4zM9 8V4h6v4M9 12v4M15 12v4"/>',
  mas: '<path d="M12 5v14M5 12h14"/>', chk: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', mano: '<path d="M5 4h14v16H5zM9 9h6M9 13h6"/>',
};
const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[k] || P.act}</svg>`;

export function iniciaViajes({ $, S, esc, norm, nid, hoy, guardar, borrar, cambia, toast, llego }) {
  const U = { v: null, tab: 'res', dia: '', q: 'Todo' };
  const lista = $('viajeLista'), det = $('viajeDet'), barra = $('vBar'), hoja = $('vHoja');
  const V = () => S.viajes.get(U.v);
  const FIN = v => v.fin || v.f;
  const de = tp => [...S.items.values()].filter(i => i.v === U.v && (i.tp || '') === tp);
  const D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const fm = (s, o) => D(s).toLocaleDateString('es-CO', o).replace(/\./g, '');
  const dia = s => fm(s, { weekday: 'short', day: 'numeric', month: 'short' }).replace(/ de /g, ' ').replace(',', '');
  const cor = s => fm(s, { day: 'numeric', month: 'short' }).replace(' de ', ' ');
  const ord = (a, b) => ((a.f || '9') + (a.h || '99')).localeCompare((b.f || '9') + (b.h || '99'));
  const imgs = id => [...S.items.values()].filter(i => i.tp === 'img' && i.de === id && esImagen(i.d)).sort((a, b) => (a.at || 0) - (b.at || 0));
  const esRes = e => e.tipo !== 'act' || e.cod || imgs(e.id).length;
  const verImg = (e, c = 'cop') => { const n = imgs(e.id).length; return n ? `<button class="${c}" data-img="${esc(e.id)}" aria-label="Ver imagen de ${esc(e.n)}">${c === 'cop' ? 'Ver' : n > 1 ? `Ver ${n} imágenes` : 'Ver imagen'}</button>` : ''; };
  // Mapas: si el sitio se eligió de la lista lleva nombre y coordenadas; si no, se busca el texto en la ciudad del viaje.
  const MAPS = /https:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|share\.google|maps\.google\.[a-z.]+|(?:www\.)?google\.[a-z.]+\/maps)[^\s"<>]*/i;
  const ciudad = v => [v?.lug, v?.pais].filter(Boolean).join(', ');
  const enCiudad = t => (t.includes(',') ? t : [t, ciudad(V())].filter(Boolean).join(', '));
  const cod = encodeURIComponent, pegado = e => (MAPS.test(e.gm || '') ? e.gm.match(MAPS)[0] : '');
  const hayMapa = e => !!(e.lugar || e.sn || pegado(e));
  const google = e => pegado(e) || 'https://www.google.com/maps/search/?api=1&query=' + cod(e.sn ? [e.sn, e.lugar].filter(Boolean).join(', ') : enCiudad(e.lugar));
  const apple = e => 'https://maps.apple.com/search?query=' + (e.sn ? cod(e.sn) + `&center=${+e.slat},${+e.slon}&span=0.02,0.02` : cod(enCiudad(e.lugar || e.n)));
  const enlace = (h, t, c = 'bt') => `<a class="${c}" href="${esc(h)}" target="_blank" rel="noopener">${t}</a>`;
  const mapas = e => enlace(google(e), 'Google Maps') + enlace(apple(e), 'Mapas de Apple');
  const ruta = v => enlace('https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=' + cod(ciudad(v)), 'Google Maps') + enlace('https://maps.apple.com/directions?mode=driving&destination=' + cod(ciudad(v)), 'Mapas de Apple');
  const pin = e => hayMapa(e) ? `<button class="pin" data-mapa="${esc(e.id)}" aria-label="Abrir ${esc(e.n)} en un mapa">${ic('act')}</button>` : '';
  /* Vuelos: AV46 se guarda junto y se lee "AV 46" */
  const VUELO = /^([A-Z][A-Z0-9]|[0-9][A-Z])(\d{1,4}[A-Z]?)$/;
  const junta = t => String(t || '').toUpperCase().replace(/[\s-]/g, '');
  const lee = n => String(n || '').replace(VUELO, '$1 $2');
  const valeVuelo = c => c.setCustomValidity(!c.value.trim() || VUELO.test(junta(c.value)) ? '' : 'Escríbelo con las letras de la aerolínea, como AV 46');
  const huella = e => e.vn + ' ' + e.f + ' ' + (e.h || '');
  const consulta = e => 'https://www.google.com/search?q=' + encodeURIComponent('vuelo ' + lee(e.vn) + ' ' + fm(e.f, { day: 'numeric', month: 'long', year: 'numeric' }));
  const url = u => (/^https?:\/\//i.test(u || '') ? u : '');
  const enViaje = v => v.f && v.f <= hoy() && FIN(v) >= hoy();
  const rango = v => !v.f ? 'Sin fecha' : FIN(v) === v.f ? cor(v.f) : D(v.f).getMonth() === D(FIN(v)).getMonth() && D(v.f).getFullYear() === D(FIN(v)).getFullYear() ? D(v.f).getDate() + ' al ' + cor(FIN(v)) : cor(v.f) + ' al ' + cor(FIN(v));
  const cuenta = v => { if (!v.f) return ''; const h = hoy(), k = dif(h, v.f); return k > 1 ? `Faltan ${k} días` : k === 1 ? 'Mañana' : FIN(v) < h ? 'Terminado' : `Día ${1 - k} de ${dif(v.f, FIN(v)) + 1}`; };
  const textoClima = v => v.cl ? `${v.cl.min}° a ${v.cl.max}°, ${v.cl.tipo === 'pronostico' ? 'pronóstico' : 'clima habitual'}` : v.clima ? 'Clima ' + CLIMA[v.clima].toLowerCase() : v.lat != null ? 'Clima por confirmar' : 'Falta el lugar';
  const delDia = (v, f) => { const x = v.cl?.d?.[f]; return x ? ` · ${x[0]}° a ${x[1]}°${x[2] >= 50 ? ', lluvia' : ''}` : ''; };

  /* ---------- Maleta: lista genérica ---------- */
  const listaDe = c => [
    ...['JS', 'LD'].flatMap(q => [...Object.entries(PERSONAL).flatMap(([k, l]) => l.map(n => ({ n, k, q }))), ...(ROPA_CLIMA[c] || []).map(n => ({ n, k: 'Ropa', q }))]),
    ...Object.entries(COMUN).flatMap(([k, l]) => l.map(n => ({ n, k, q: 'Ambos' })))];
  const ropaDe = c => ['JS', 'LD'].flatMap(q => (ROPA_CLIMA[c] || []).map(n => ({ n, k: 'Ropa', q })));
  // El id sale del nombre: si los dos teléfonos completan la lista a la vez, no se duplica.
  async function completa(v, cosas) {
    const ya = [...S.items.values()].filter(i => i.v === v && esMaleta(i));
    const faltan = cosas.filter(x => !ya.some(i => norm(i.n) === norm(x.n) && (!i.q || i.q === 'Ambos' || i.q === x.q)));
    const t = Date.now();
    await Promise.all(faltan.map((x, i) => guardar('items', `${v}-${norm(x.n).replace(/[^a-z0-9]+/g, '-')}-${x.q}`, { v, ...x, ok: false, at: t + i })));
    return faltan.length;
  }

  /* ---------- Clima ---------- */
  const buscando = new Map();
  function refresca(v) {
    if (!v || v.lat == null || !v.f || FIN(v) < hoy() || !llego() || !navigator.onLine) return;
    const edad = Date.now() - (v.cl?.at || 0), pr = hayPronostico(v.f);
    if (v.cl && (pr ? v.cl.tipo === 'pronostico' && edad < 6 * 36e5 : edad < 30 * 864e5)) return;
    if (Date.now() - (buscando.get(v.id) || 0) < 10 * 6e4) return;
    buscando.set(v.id, Date.now());
    const { id, lat, lon, f } = v, fin = FIN(v);
    clima({ lat, lon }, f, fin).then(async cl => {
      const a = S.viajes.get(id);
      if (!a || a.lat !== lat || a.lon !== lon || a.f !== f || FIN(a) !== fin) { buscando.delete(id); return; }
      const nuevo = !a.clima, c = tipoClima(cl);
      await cambia('viajes', id, { cl, clima: c });
      if (nuevo) await completa(id, ropaDe(c));
    }).catch(() => {});
  }

  /* ---------- Piezas ---------- */
  const chk = o => `<button class="chk" data-ok="${esc(o.id)}" aria-pressed="${!!o.ok}" aria-label="Listo: ${esc(o.n)}"><i>${ic('chk')}</i></button>`;
  const cop = t => `<button class="cop" data-cop="${esc(t)}" aria-label="Copiar ${esc(t)}">Copiar</button>`;
  const icono = e => `<span class="ic ${TIPO[e.tipo] ? e.tipo : 'act'}">${ic(e.tipo)}</span>`;
  const sitio = e => (e.lugar || TIPO[e.tipo] || '').split(',')[0];
  const filaEv = e => `<div class="fila"><span class="hora">${esc(e.h || '')}</span>${icono(e)}<button class="t" data-ver="${esc(e.id)}"><b>${esc(e.n)}</b><small>${esc([lee(e.vn), e.cod && 'Reserva ' + e.cod].filter(Boolean).join(' · ') || sitio(e))}</small></button>${pin(e)}</div>`;
  const vac = t => `<p class="vac">${t}</p>`;
  const invita = (t, p) => `<section class="caja sig"><h3>${t}</h3><p>${p}</p><div class="acts"><button class="bt n" data-form="ev" data-tipo="vuelo">Agregar reserva</button></div></section>`;

  const T = {
    res(v) {
      const en = enViaje(v), h = hoy(), a = new Date(), hora = String(a.getHours()).padStart(2, '0') + ':' + String(a.getMinutes()).padStart(2, '0');
      const ev = de('ev').filter(e => e.f).sort(ord), s = ev.find(e => e.f + (e.h || '99') >= h + hora);
      const pe = de('pend').sort((x, y) => !!x.ok - !!y.ok || (x.f || '9').localeCompare(y.f || '9') || (x.at || 0) - (y.at || 0)), ma = de('mano').sort((x, y) => (x.at || 0) - (y.at || 0));
      const sig = s ? `<section class="caja sig"><span class="q">Lo que sigue · ${s.f === h ? 'hoy' : esc(dia(s.f))}${s.h ? ', ' + esc(s.h) : ''}</span><h3>${esc(s.n)}</h3><p>${esc([lee(s.vn), s.lugar].filter(Boolean).join(' · '))}</p>${s.cod ? `<div class="cod"><span>${esc(s.cod)}</span>${cop(s.cod)}</div>` : ''}${imgs(s.id).length ? `<div class="acts">${verImg(s, 'bt')}</div>` : ''}<div class="acts">${hayMapa(s) ? `<button class="bt" data-mapa="${esc(s.id)}">Ver en el mapa</button>` : ''}<button class="bt n" data-ver="${esc(s.id)}">Ver detalle</button></div></section>`
        : ev.length ? '' : invita('Empieza por lo reservado', 'El vuelo o el hotel aparece solo en su día.');
      const hoyL = `<h2>Hoy <small>${esc(dia(h) + delDia(v, h))}</small></h2><div class="caja">${ev.filter(e => e.f === h).map(filaEv).join('') || vac('Día libre.')}</div>`;
      const pen = `<h2>Antes de salir ${pe.length ? `<small>${pe.filter(p => p.ok).length} de ${pe.length}</small>` : ''}<button data-form="pend">Agregar</button></h2><div class="caja">${pe.map(p => `<div class="fila${p.ok ? ' ok' : ''}">${chk(p)}<button class="t" data-form="pend" data-id="${esc(p.id)}"><b>${esc(p.n)}</b><small>${p.f ? esc(dia(p.f)) : 'Sin fecha'}</small></button><span class="q">${esc(p.q)}</span></div>`).join('') || vac('Nada pendiente en la casa.')}</div>`;
      const man = `<h2>A la mano <button data-form="mano">Agregar</button></h2><div class="caja">${ma.map(x => `<div class="fila"><button class="t" data-form="mano" data-id="${esc(x.id)}"><b>${esc(x.d)}</b><small>${esc(x.n)}</small></button>${cop(x.d)}</div>`).join('') || vac('Direcciones, teléfonos y datos clave.')}</div>`;
      // Una semana antes de cada vuelo, pide confirmar que el horario siga igual.
      const vu = ev.filter(e => e.tipo === 'vuelo'), rev = vu.filter(e => e.vn && e.f >= h && dif(h, e.f) <= 7);
      const hor = rev.length ? `<h2>Confirmar horarios</h2><div class="caja">${rev.map(e => { const ok = e.rev === huella(e); return `<div class="fila${ok ? ' ok' : ''}"><button class="chk" data-rev="${esc(e.id)}" aria-pressed="${ok}" aria-label="Horario confirmado: ${esc(lee(e.vn))}"><i>${ic('chk')}</i></button><button class="t" data-form="ev" data-id="${esc(e.id)}"><b>${esc(lee(e.vn))}${e.h ? ' · ' + esc(e.h) : ''}</b><small>${esc(dia(e.f))}</small></button><a class="cop" href="${esc(consulta(e))}" target="_blank" rel="noopener">Ver horario</a></div>`; }).join('')}</div>` : '';
      const lejos = v.f && v.tr !== 'carro' && vu[0] && dif(v.f, vu[0].f) >= 7 && vu[0].f <= FIN(v) ? `<section class="caja aviso"><p>El viaje empieza el ${esc(cor(v.f))}, pero el primer vuelo es el ${esc(cor(vu[0].f))}.</p><button class="cop" data-ini="${vu[0].f}">Empezar el ${esc(cor(vu[0].f))}</button></section>` : '';
      const auto = v.tr === 'carro' && ciudad(v) && FIN(v) >= h ? `<div class="acts"><button class="bt" data-ruta>${ic('transporte')}<span>Ruta a ${esc(v.lug)}</span></button></div>` : '';
      return lejos + sig + auto + hor + (en ? hoyL + man : pen + man);
    },
    plan(v) {
      if (!v.f) return `<section class="caja sig"><h3>Faltan las fechas</h3><p>Con salida y regreso se arma el plan por día.</p><div class="acts"><button class="bt n" data-form="viajes" data-id="${esc(v.id)}">Poner fechas</button></div></section>`;
      const fin = FIN(v), ev = de('ev');
      if (!U.dia || U.dia < v.f || U.dia > fin) U.dia = enViaje(v) ? hoy() : v.f;
      const dias = Array.from({ length: Math.min(120, dif(v.f, fin) + 1) }, (_, i) => suma(v.f, i));
      const del = ev.filter(e => e.f === U.dia).sort(ord), du = ev.find(e => e.tipo === 'hotel' && e.f && e.f <= U.dia && (e.f2 || e.f) > U.dia);
      const ideas = ev.filter(e => !e.f).sort((a, b) => (a.at || 0) - (b.at || 0)), fuera = ev.filter(e => e.f && (e.f < v.f || e.f > fin)).sort(ord);
      const fila2 = (e, sub, b) => `<div class="fila"><button class="t" data-ver="${esc(e.id)}"><b>${esc(e.n)}</b><small>${esc(sub)}</small></button>${pin(e)}${b}</div>`;
      const pon = e => `<button class="cop" data-pon="${esc(e.id)}">Al ${esc(fm(U.dia, { weekday: 'short' }))} ${D(U.dia).getDate()}</button>`;
      return `<div class="dias" id="vDias">${dias.map(x => `<button data-dia="${x}" aria-pressed="${x === U.dia}">${esc(fm(x, { weekday: 'short' }))}<b>${D(x).getDate()}</b><em>${'<i></i>'.repeat(Math.min(4, ev.filter(e => e.f === x).length))}</em></button>`).join('')}</div>
<h2>Día ${dif(v.f, U.dia) + 1} <small>${esc(dia(U.dia) + delDia(v, U.dia))}</small><button data-form="ev" data-tipo="act" data-f="${U.dia}">Agregar</button></h2><div class="caja">${del.map(filaEv).join('') || vac('Día libre. Agrega algo o trae una idea.')}${du && du.f !== U.dia ? `<button class="duer" data-ver="${esc(du.id)}">${ic('hotel')}<span>Dormimos en ${esc(du.n)}</span></button>` : ''}</div>
${fuera.length ? `<h2>Fuera de las fechas</h2><div class="caja">${fuera.map(e => fila2(e, dia(e.f), pon(e))).join('')}</div>` : ''}<h2>Ideas sin día <button data-form="ev" data-tipo="act">Agregar</button></h2><div class="caja">${ideas.map(e => fila2(e, sitio(e), pon(e))).join('') || vac('Lugares que quieren ver, sin fecha todavía.')}</div>`;
    },
    rsv() {
      const r = de('ev').filter(esRes).sort(ord);
      return [['Transporte', ['vuelo', 'transporte']], ['Dónde dormir', ['hotel']], ['Comidas y entradas', ['comida', 'entrada', 'act']]].map(([t, k]) => {
        const x = r.filter(e => k.includes(e.tipo));
        return x.length ? `<h2>${t}</h2><div class="caja">${x.map(e => `<div class="fila">${icono(e)}<button class="t" data-ver="${esc(e.id)}"><b>${esc(e.n)}</b><small>${e.f ? esc(e.f2 ? cor(e.f) + ' al ' + cor(e.f2) : (e.vn ? lee(e.vn) + ' · ' : '') + dia(e.f) + (e.h ? ', ' + e.h : '')) : 'Sin fecha'}</small></button>${verImg(e) || (e.cod ? cop(e.cod) : '')}</div>`).join('')}</div>` : '';
      }).join('') || invita('Sin reservas', 'Vuelos, hoteles, traslados, mesas y entradas.');
    },
    mal(v) {
      const x = de('').filter(i => U.q === 'Todo' || (i.q || 'Ambos') === U.q).sort((a, b) => !!a.ok - !!b.ok || (a.at || 0) - (b.at || 0)), k = x.filter(i => i.ok).length;
      return `<div class="seg">${['Todo', ...QUIEN].map(q => `<button data-q="${q}" aria-pressed="${q === U.q}">${q}</button>`).join('')}</div><h2>Empacado <small>${k} de ${x.length}</small><button data-form="items">Agregar</button></h2><div class="met"><i style="width:${x.length ? k / x.length * 100 : 0}%"></i></div><div class="caja">${CATS.map(c => { const y = x.filter(i => catOf(i) === c); return y.length ? `<p class="cat">${c}</p>` + y.map(i => `<div class="fila${i.ok ? ' ok' : ''}">${chk(i)}<button class="t" data-form="items" data-id="${esc(i.id)}"><b>${esc(i.n)}</b></button>${U.q === 'Todo' ? `<span class="q">${esc(i.q || 'Ambos')}</span>` : ''}</div>`).join('') : ''; }).join('') || vac('Maleta vacía.')}</div><div class="acts"><button class="bt" data-completa>Completar con la lista básica</button></div>`;
    },
  };

  /* ---------- Pantalla ---------- */
  function cabecera() {
    const act = document.body.dataset.sec === 'viajes', v = act && V();
    document.body.toggleAttribute('data-viaje', !!v); barra.hidden = !v;
    $('aSala').innerHTML = `<span aria-hidden="true">←</span> ${v ? 'Viajes' : 'Sala'}`;
    if (act) $('secT').textContent = v ? v.n : 'Viajes';
  }
  function pinta(arriba) {
    if (U.v && !V()) { U.v = null; if (hoja.open) hoja.close(); }
    const v = V(); lista.hidden = !!v; det.hidden = !v; cabecera();
    if (!v) {
      const h = hoy(), vs = [...S.viajes.values()].sort((a, b) => (a.f || '9').localeCompare(b.f || '9')), pasado = x => x.f && FIN(x) < h;
      const c = x => { const it = [...S.items.values()].filter(i => i.v === x.id && esMaleta(i)), k = it.filter(i => i.ok).length, p = pasado(x); return `<button class="caja viaje${p ? ' v' : ''}" data-viaje="${esc(x.id)}"><b>${esc(x.n)}</b><span><i>${esc(rango(x))}</i><strong>${esc(cuenta(x))}</strong></span>${p ? '' : `<div class="met"><i style="width:${it.length ? k / it.length * 100 : 0}%"></i></div>`}</button>`; };
      const pa = vs.filter(pasado).reverse();
      lista.innerHTML = `<h2>Próximos <button data-form="viajes">Nuevo viaje</button></h2>${vs.filter(x => !pasado(x)).map(c).join('') || (llego() ? `<div class="caja">${vac('Todavía no hay viajes.')}</div>` : '')}${pa.length ? '<h2>Pasados</h2>' + pa.map(c).join('') : ''}`;
    } else {
      const sl = $('vDias')?.scrollLeft || 0;
      det.innerHTML = `<div class="meta"><p><b>${esc(rango(v))}</b><span>${esc(textoClima(v))}</span></p><p><b>${esc(cuenta(v))}</b><button data-form="viajes" data-id="${esc(v.id)}">Editar viaje</button></p></div>` + T[U.tab](v);
      barra.innerHTML = [['res', 'Resumen', 'res'], ['plan', 'Plan', 'plan'], 0, ['rsv', 'Reservas', 'entrada'], ['mal', 'Maleta', 'maleta']].map(t => t ? `<button data-tab="${t[0]}"${U.tab === t[0] ? ' aria-current="page"' : ''}>${ic(t[2])}${t[1]}</button>` : `<button class="mas" data-mas aria-label="Agregar">${ic('mas')}</button>`).join('');
      const di = $('vDias');
      if (di) { di.scrollLeft = sl; const s = di.querySelector('[aria-pressed=true]'); if (s) { const l = s.offsetLeft - di.offsetLeft; if (l < sl + 16 || l + 60 > sl + di.clientWidth) di.scrollLeft = l - 120; } }
      if (document.body.dataset.sec === 'viajes') refresca(v);
    }
    if (arriba) { scrollTo(0, 0); $('app').scrollTop = 0; }
  }

  // En iPhone, al cerrar el teclado la página puede quedar corrida. Dentro de un viaje solo se desliza
  // #app, así que la página siempre vuelve a su sitio.
  const endereza = () => { if (V() && !hoja.open && (scrollY || visualViewport?.offsetTop)) scrollTo(0, 0); };
  hoja.addEventListener('close', () => { document.activeElement?.blur?.(); endereza(); setTimeout(endereza, 350); });
  window.visualViewport?.addEventListener('resize', endereza);

  /* ---------- Hojas ---------- */
  let borra = null;
  const cierra = () => hoja.close();
  const muestra = h => { hoja.innerHTML = h; if (!hoja.open) hoja.showModal(); hoja.scrollTop = 0; };
  const tit = t => `<h2><span id="vhT" tabindex="-1" autofocus>${esc(t)}</span><button type="button" data-x aria-label="Cerrar">×</button></h2>`;
  function ver(id) {
    const e = S.items.get(id); if (!e) return;
    const im = imgs(id);
    muestra(tit(e.n) + (im.length ? `<div class="minis">${im.map((x, i) => `<button data-img="${esc(id)}" data-n="${i}" aria-label="Ver imagen ${i + 1}"><img src="${x.d}" alt=""></button>`).join('')}</div>` : '') + (e.cod ? `<div class="cod">${`<span>${esc(e.cod)}</span>`}${cop(e.cod)}</div>` : '') + `<dl>${[['Tipo', TIPO[e.tipo]], ['Vuelo', lee(e.vn)], ['Cuándo', e.f ? dia(e.f) + (e.h ? ', ' + e.h : '') : 'Sin día'], ['Salida', e.f2 && dia(e.f2)], ['Lugar', e.lugar], ['Nota', e.nota]].filter(r => r[1]).map(r => `<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl>${hayMapa(e) ? `<div class="acts">${mapas(e)}</div>` : ''}<div class="acts">${url(e.url) ? `<a class="bt" href="${esc(url(e.url))}" target="_blank" rel="noopener">Reserva</a>` : ''}<button class="bt n" data-form="ev" data-id="${esc(e.id)}">Editar</button></div>`);
  }
  const inp = (k, l, v, x = '', c = '') => `<label class="${c}">${l}<input id="vf-${k}" name="${k}" value="${esc(v)}" ${x}></label>`;
  const sel = (k, l, v, o, c = 'mitad') => `<label class="${c}">${l}<select id="vf-${k}" name="${k}">${o.map(([a, b]) => `<option value="${a}"${a === v ? ' selected' : ''}>${b}</option>`).join('')}</select></label>`;
  const nombre = (l, v) => inp('n', l, v, 'required autocomplete="off"'), qs = QUIEN.map(q => [q, q]);
  const campos = {
    ev: o => { const v = V(), lim = v?.f ? `min="${v.f}" max="${FIN(v)}"` : ''; return `<fieldset class="tipos" aria-label="Tipo">${Object.entries(TIPO).map(([k, t]) => `<label><input type="radio" name="tipo" value="${k}"${(o.tipo || 'act') === k ? ' checked' : ''}>${ic(k)}${t}</label>`).join('')}</fieldset><div class="lugar">${nombre('Nombre', o.n)}<ul class="sug" data-de="n"></ul></div>${inp('f', 'Día', o.f, 'type="date" ' + lim, 'mitad')}${inp('h', 'Hora', o.h, 'type="time"', 'mitad')}${inp('vn', 'Número de vuelo', lee(o.vn), 'autocomplete="off" autocapitalize="characters" placeholder="AV 46"')}<div class="subir"><span id="vImT">Captura o código QR</span><div class="minis" id="vMin"></div><label class="cop"><input type="file" id="vArch" accept="image/*" multiple aria-describedby="vImE">Subir imagen</label><p id="vImE" role="status"></p></div>${inp('f2', 'Día de salida del hotel', o.f2, 'type="date" ' + lim)}<div class="lugar">${inp('lugar', 'Sitio o dirección', o.lugar, 'autocomplete="off"')}<ul class="sug" data-de="lugar"></ul><p class="sitio" id="vSitio" role="status"></p></div><details class="pega"${o.gm ? ' open' : ''}><summary>Pegar un enlace de Google Maps</summary><input id="vf-gm" name="gm" aria-label="Enlace de Google Maps" value="${esc(o.gm)}" autocomplete="off" inputmode="url" placeholder="https://maps.app.goo.gl/…"></details><details class="pega" id="vCodD"${o.cod || o.url ? ' open' : ''}><summary>Escribir código o enlace</summary><div class="dosc">${inp('cod', 'Código de reserva', o.cod, 'autocomplete="off" autocapitalize="characters"')}${inp('url', 'Enlace a la confirmación', o.url, 'type="url" placeholder="https://"')}</div></details><label>Nota<textarea id="vf-nota" name="nota">${esc(o.nota)}</textarea></label><p class="fuente">Sitios de <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></p>`; },
    pend: o => nombre('Qué falta', o.n) + inp('f', 'Para cuándo', o.f, 'type="date"', 'mitad') + sel('q', 'Quién', o.q || 'Ambos', qs),
    mano: o => nombre('Qué es', o.n) + inp('d', 'Dato', o.d, 'required autocomplete="off"'),
    items: o => nombre('Qué llevar', o.n) + sel('q', 'De quién', o.q || (U.q === 'Todo' ? 'Ambos' : U.q), qs) + sel('k', 'Categoría', o.id ? catOf(o) : 'Ropa', CATS.map(k => [k, k])),
    viajes: o => `<div class="lugar"><label>¿A dónde van?<input id="vf-lug" name="lug" value="${esc(o.lug || '')}" ${o.id ? '' : 'required '}autocomplete="off" placeholder="Escribe una ciudad"></label><ul id="vSug" class="sug"></ul></div>${o.id ? nombre('Nombre del viaje', o.n) : ''}${inp('f', 'Fecha de inicio', o.f, 'type="date" required', 'mitad')}${inp('fin', 'Fecha de final', o.fin, 'type="date" required', 'mitad')}<p id="vTmp" role="status"></p><fieldset class="tipos dos" aria-label="Medio de transporte"><legend>¿En qué van?</legend>${[['avion', 'vuelo', 'Avión'], ['carro', 'transporte', 'Carro']].map(([k, i, t]) => `<label><input type="radio" name="tr" value="${k}"${o.tr === k ? ' checked' : ''}>${ic(i)}${t}</label>`).join('')}</fieldset><div id="vVuelos"></div>${sel('clima', '¿Qué clima hace?', o.clima || 'intermedio', Object.entries(CLIMA), '')}<p class="fuente">Lugares y clima de <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> y GeoNames</p>`,
  };
  const NOM = { ev: 'Agregar al viaje', pend: 'Pendiente', mano: 'Dato a la mano', items: 'Para la maleta', viajes: 'Nuevo viaje' };

  function form(c, id, pre = {}) {
    const o = id ? { ...S[c === 'viajes' ? 'viajes' : 'items'].get(id) } : pre; if (id && !o.id) return;
    const del = id ? `<button type="button" class="bt d" id="vDel">${c === 'viajes' ? 'Borrar viaje' : 'Eliminar'}</button>` : '';
    muestra(tit(id ? 'Editar' : NOM[c]) + `<form id="vF">${campos[c](o)}<div class="acts">${del}<button class="bt n">Guardar</button></div></form>`);
    const f = $('vF'), E = f.elements;
    if (c === 'viajes') return formViaje(f, E, o);
    if (id) $('vDel').onclick = async () => { cierra(); const its = [S.items.get(id), ...(c === 'ev' ? imgs(id) : [])].map(i => ({ ...i })); if (!(await Promise.all(its.map(i => borrar('items', i.id)))).includes(false)) toast(o.n + ' eliminado', () => { for (const { id: k, ...i } of its) guardar('items', k, i); }); };
    if (c === 'ev') { const aj = () => { const h = E.tipo.value === 'hotel'; E.f2.closest('label').hidden = !h; E.f2.disabled = !h; if (h && E.f.value) E.f2.min = suma(E.f.value, 1); const w = E.tipo.value === 'vuelo'; E.vn.closest('label').hidden = !w; E.vn.disabled = !w; }; aj(); f.onchange = aj; E.vn.oninput = () => E.vn.setCustomValidity(''); E.gm.oninput = () => E.gm.setCustomValidity(''); const eligio = buscador(f, E, o); f.querySelector('.bt.n').onclick = () => { if (!E.vn.disabled) valeVuelo(E.vn); E.gm.setCustomValidity(!E.gm.value.trim() || MAPS.test(E.gm.value) ? '' : 'Pega un enlace de Google Maps'); if (!E.gm.validity.valid) E.gm.closest('details').open = true; if (!E.url.validity.valid) $('vCodD').open = true; };
      f.eligio = eligio; f.imagenes = subidor(o); }
    f.onsubmit = async e => {
      e.preventDefault(); const r = Object.fromEntries(new FormData(f)); r.n = r.n.trim(); if (!r.n) return;
      if (c === 'ev') { if (r.tipo !== 'hotel') r.f2 = ''; r.vn = r.tipo === 'vuelo' ? junta(r.vn) : ''; r.gm = r.gm.match(MAPS)?.[0] || ''; const x = f.eligio(); r.sn = x?.sn || ''; r.slat = x?.slat ?? null; r.slon = x?.slon ?? null; }
      if (c === 'ev' && r.f) U.dia = r.f;
      let guardaImg = null;
      if (c === 'ev') { const b = f.querySelector('.bt.n'); if (b.disabled) return; b.disabled = true; guardaImg = await f.imagenes(); if ($('vF') !== f || !hoja.open) return; }
      cierra();
      const k = id || nid(); guardaImg?.(k);
      if (id) cambia('items', id, r); else guardar('items', k, { v: U.v, ...(c === 'items' ? {} : { tp: c }), ...(c === 'items' || c === 'pend' ? { ok: false } : {}), ...r, at: Date.now() });
    };
  }

  // Capturas y códigos QR: se preparan al elegirlos y se guardan o quitan solo al tocar Guardar.
  function subidor(o) {
    const viejas = o.id ? imgs(o.id) : [], quedan = viejas.map(x => ({ id: x.id, d: x.d })), v = U.v, caja = $('vMin'), aviso = $('vImE'), arch = $('vArch');
    let turno = Promise.resolve();
    const pon = () => { caja.innerHTML = quedan.map((x, i) => `<span><img src="${x.d}" alt="Imagen ${i + 1}"><button type="button" data-quita="${i}" aria-label="Quitar imagen ${i + 1}">×</button></span>`).join(''); };
    caja.onclick = e => { const b = e.target.closest('[data-quita]'); if (b) { quedan.splice(+b.dataset.quita, 1); pon(); } };
    arch.onchange = e => {
      e.stopPropagation(); const l = [...arch.files]; arch.value = ''; if (!l.length) return;
      aviso.textContent = 'Preparando…';
      turno = turno.then(async () => {
        let mal = 0; for (const a of l) { try { quedan.push({ d: await comprime(a), at: Date.now() + quedan.length }); pon(); } catch (err) { mal++; } }
        aviso.textContent = mal ? 'No pude leer esa imagen. Prueba con una captura.' : '';
      });
    };
    pon();
    return async () => { await turno; return de => { for (const x of viejas) if (!quedan.some(q => q.id === x.id)) borrar('items', x.id); for (const x of quedan) if (!x.id) guardar('items', nid(), { v, tp: 'img', de, d: x.d, at: x.at }); }; };
  }
  // Imagen a pantalla completa. Un toque la acerca y otro la devuelve.
  const visor = document.createElement('dialog'); visor.id = 'vVisor'; visor.className = 'vj'; visor.setAttribute('aria-label', 'Imagen de la reserva'); document.body.append(visor);
  function abreImg(id, n = 0) {
    const l = imgs(id); if (!l.length) return;
    visor.innerHTML = `<div class="rollo">${l.map((x, i) => `<div class="hojaI"><img src="${x.d}" alt="Imagen ${i + 1} de ${l.length}"></div>`).join('')}</div><button data-x aria-label="Cerrar">×</button>${l.length > 1 ? `<p>Desliza para ver las ${l.length}</p>` : ''}`;
    visor.showModal(); const r = visor.firstChild; r.scrollLeft = r.clientWidth * n;
  }
  visor.onclick = e => {
    if (e.target.closest('[data-x]')) return visor.close();
    const c = e.target.closest('.hojaI'); if (!c) return visor.close();
    const b = c.getBoundingClientRect(), px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
    if (c.classList.toggle('cerca')) { c.scrollLeft = c.scrollWidth * px - b.width / 2; c.scrollTop = c.scrollHeight * py - b.height / 2; }
  };

  // Sugiere sitios reales al escribir el nombre o el sitio. Al elegir uno se llena la dirección.
  function buscador(f, E, o) {
    let sitio = o.sn ? { sn: o.sn, slat: o.slat, slon: o.slon } : null, t = 0, ac = null, hallados = [];
    const vivo = () => $('vF') === f, cerca = V(), listas = [...f.querySelectorAll('.sug')];
    const dice = x => { if (vivo()) $('vSitio').textContent = x; };
    const cuenta2 = () => dice(sitio ? 'En el mapa: ' + sitio.sn : '');
    const limpia = () => { hallados = []; listas.forEach(l => { l.innerHTML = ''; }); };
    const pon = (c, l, q, pie) => { if (!vivo()) return; limpia(); hallados = l; listas.find(x => x.dataset.de === c).innerHTML = l.map((x, i) => `<li><button type="button" data-i="${i}"><b>${esc(x.sn)}</b><small>${esc(x.dir)}</small></button></li>`).join('') + (pie ? `<li><button type="button" class="mas2" data-busca="${esc(q)}">${pie}</button></li>` : ''); };
    const escribe = c => () => {
      if (c === 'lugar') { sitio = null; cuenta2(); }
      clearTimeout(t); ac?.abort(); limpia(); const q = E[c].value.trim();
      if (q.length < 4 || (c === 'n' && (E.tipo.value === 'vuelo' || sitio))) return;
      t = setTimeout(async () => {
        const yo = ac = new AbortController(), otra = `Buscar “${esc(q)}”`;
        try { const l = await sugiere(q, cerca, yo.signal); if (!yo.signal.aborted) pon(c, l, q, l.length ? '' : otra); }
        catch (e) { if (!yo.signal.aborted && navigator.onLine) pon(c, [], q, otra); }
      }, 600);
    };
    E.n.oninput = escribe('n'); E.lugar.oninput = escribe('lugar');
    listas.forEach(l => {
      l.onmousedown = e => e.preventDefault();
      l.onclick = async e => {
        const b = e.target.closest('button'); if (!b) return; const c = l.dataset.de;
        if (b.dataset.busca != null) {
          const q = b.dataset.busca; b.disabled = true; b.textContent = 'Buscando…';
          let r = []; try { r = await busca(q, cerca); } catch (err) { /* sin servicio: queda el texto */ }
          if (!vivo() || E[c].value.trim() !== q) return;
          pon(c, r, q, ''); if (!r.length) dice('No lo encontré. En el mapa se buscará por el texto.'); return;
        }
        const x = hallados[+b.dataset.i]; if (!x) return; sitio = x;
        if (c === 'n' || !E.n.value.trim()) E.n.value = x.sn;
        E.lugar.value = x.dir; E.gm.value = ''; limpia(); E[c].blur(); cuenta2();
      };
    });
    cuenta2();
    return () => { clearTimeout(t); ac?.abort(); return sitio; };
  }

  function formViaje(f, E, o) {
    let lugar = o.lat != null ? { lug: o.lug, pais: o.pais, zona: o.zona || '', lat: o.lat, lon: o.lon } : null, cl = null, clave = '', espera = null, t = 0, ac = null, manual = !lugar && !!o.id;
    const dice = x => { if ($('vF') === f) $('vTmp').textContent = x; };
    const modo = m => { manual = m; if ($('vF') === f) E.clima.closest('label').hidden = !m; };
    const sug = l => { if ($('vF') === f) $('vSug').innerHTML = l.map((x, i) => `<li><button type="button" data-i="${i}"><b>${esc(x.lug)}</b> ${esc([x.zona, x.pais].filter(Boolean).join(', '))}</button></li>`).join(''); };
    let hallados = [];
    function pideClima() {
      if (!lugar) return;
      const ini = E.f.value, fin = E.fin.value || ini;
      if (!ini) { dice('Pon las fechas y busco el clima.'); return; }
      if (fin < ini || fin < hoy()) { dice(''); return; }
      const k = [lugar.lat, lugar.lon, ini, fin].join(); if (k === clave) return;
      clave = k; cl = null; dice('Buscando el clima…');
      espera = clima(lugar, ini, fin).then(r => { if (k !== clave) return; cl = r; modo(false); dice(`${r.tipo === 'pronostico' ? 'Pronóstico' : 'Clima habitual'}: ${r.min}° a ${r.max}°, ${CLIMA[tipoClima(r)].toLowerCase()}.`); })
        .catch(() => { if (k !== clave) return; clave = ''; dice('No pude ver el clima ahora. Lo busco después.'); });
    }
    E.lug.oninput = () => {
      lugar = null; cl = null; clave = ''; hallados = []; dice(''); modo(false); clearTimeout(t); ac?.abort(); const q = E.lug.value.trim();
      sug([]); if (q.length < 2) return;
      t = setTimeout(async () => {
        const yo = ac = new AbortController();
        try { const l = await buscaLugar(q, yo.signal); if (yo.signal.aborted) return; hallados = l; sug(l); modo(!l.length); if (!l.length) dice('No encontré ese lugar. Elige el clima.'); }
        catch (e) { if (yo.signal.aborted) return; modo(true); dice('No pude buscar el lugar. Elige el clima.'); }
      }, 300);
    };
    // Los vuelos son las mismas reservas de tipo vuelo: aquí solo se ponen número, día y hora.
    const nuevo = (n, f2) => ({ n, f: f2, h: '', vn: '', de: f2 });
    const vuelos = o.id ? [...S.items.values()].filter(i => i.v === o.id && i.tp === 'ev' && i.tipo === 'vuelo').sort(ord).map(i => ({ ...i })) : [];
    if (!vuelos.length) vuelos.push(nuevo('Vuelo de ida', o.f || ''), nuevo('Vuelo de regreso', o.fin || ''));
    const caja = $('vVuelos');
    const pintaVuelos = () => {
      const si = E.tr.value === 'avion'; caja.hidden = !si;
      caja.innerHTML = si ? vuelos.map((x, i) => `<div class="vuelta" role="group" aria-label="${esc(x.n)}"><b>${esc(x.n)}</b><label>Número<input data-c="vn" data-i="${i}" value="${esc(lee(x.vn))}" placeholder="AV 46" autocomplete="off" autocapitalize="characters"></label><label>Hora<input type="time" data-c="h" data-i="${i}" value="${esc(x.h)}"></label><label class="todo">Día<input type="date" data-c="f" data-i="${i}" value="${esc(x.f)}"></label></div>`).join('') + '<button type="button" class="cop" id="vOtro">Agregar otro vuelo</button>' : '';
      if (si) $('vOtro').onclick = () => { vuelos.push(nuevo('Vuelo ' + (vuelos.length + 1), '')); pintaVuelos(); };
    };
    caja.oninput = e => { const { c, i } = e.target.dataset; if (!c) return; if (c === 'vn') e.target.setCustomValidity(''); vuelos[i][c] = c === 'vn' ? junta(e.target.value) : e.target.value; if (c === 'f') vuelos[i].de = null; };
    const mueve = () => { // los vuelos nuevos siguen las fechas del viaje mientras nadie les cambie el día
      vuelos.forEach((x, i) => { if (x.id || x.de == null) return; const d = x.n === 'Vuelo de ida' ? E.f.value : x.n === 'Vuelo de regreso' ? E.fin.value : ''; x.f = x.de = d; const c = caja.querySelector(`[data-c=f][data-i="${i}"]`); if (c) c.value = d; });
    };
    const guardaVuelos = id => Promise.all(vuelos.map(x => {
      if (x.id) { const a = S.items.get(x.id); return a && ['vn', 'f', 'h'].some(k => (a[k] || '') !== (x[k] || '')) ? cambia('items', x.id, { vn: x.vn || '', f: x.f || '', h: x.h || '' }) : 0; }
      return x.vn ? guardar('items', nid(), { v: id, tp: 'ev', tipo: 'vuelo', n: x.n, vn: x.vn, f: x.f, h: x.h, at: Date.now() }) : 0;
    }));
    f.querySelector('.bt.n').onclick = () => caja.querySelectorAll('[data-c=vn]').forEach(valeVuelo);
    pintaVuelos();
    const s = $('vSug');
    s.onmousedown = e => e.preventDefault(); // que el campo no pierda el foco antes del toque
    s.onclick = e => { const b = e.target.closest('button'); if (!b) return; lugar = hallados[+b.dataset.i]; E.lug.value = lugar.lug; sug([]); modo(false); E.lug.blur(); pideClima(); };
    f.onchange = e => { if (e.target === E.f || e.target === E.fin) { E.fin.min = E.f.value; mueve(); pideClima(); } if (e.target.name === 'tr') pintaVuelos(); };
    modo(manual); if (o.f) E.fin.min = o.f;
    if (o.cl && lugar) dice(`${o.cl.tipo === 'pronostico' ? 'Pronóstico' : 'Clima habitual'}: ${o.cl.min}° a ${o.cl.max}°.`);
    if (o.id) $('vDel').onclick = () => borraViaje(o.id);
    f.onsubmit = async e => {
      e.preventDefault(); const b = f.querySelector('.bt.n'); if (b.disabled) return; b.disabled = true;
      if (espera && !cl) await Promise.race([espera, new Promise(r => setTimeout(r, 4000))]);
      const id = o.id || nid(), a = S.viajes.get(id) || {}, txt = E.lug.value.trim(), ini = E.f.value, fin = E.fin.value;
      const igual = a.f === ini && FIN(a) === fin && a.lat === lugar?.lat && a.lon === lugar?.lon;
      const r = { ...a, n: E.n ? E.n.value.trim() || a.n : txt, f: ini, fin, lug: txt, tr: E.tr.value || '', at: a.at || Date.now() }; delete r.id;
      for (const k of ['pais', 'zona', 'lat', 'lon']) { if (lugar) r[k] = lugar[k]; else delete r[k]; }
      if (cl) { r.cl = cl; r.clima = tipoClima(cl); } else if (!igual) { delete r.cl; if (lugar) delete r.clima; }
      if (!lugar) { delete r.cl; r.clima = E.clima.value; }
      buscando.delete(id); cierra();
      if (!await guardar('viajes', id, r)) return;
      if (r.tr === 'avion') await guardaVuelos(id);
      if (!o.id) { U.v = id; U.tab = 'res'; U.q = 'Todo'; U.dia = ''; pinta(true); await completa(id, listaDe(r.clima)); }
      else if (r.clima && r.clima !== a.clima) await completa(id, ropaDe(r.clima));
    };
  }

  async function borraViaje(id) {
    const b = $('vDel');
    if (borra !== b) { borra = b; b.textContent = 'Toca otra vez'; setTimeout(() => { if (borra === b) { borra = null; b.textContent = 'Borrar viaje'; } }, 4000); return; }
    borra = null; cierra();
    const v = { ...S.viajes.get(id) }; delete v.id;
    const its = [...S.items.values()].filter(i => i.v === id).map(i => ({ ...i }));
    U.v = null; pinta(true);
    if ((await Promise.all([borrar('viajes', id), ...its.map(i => borrar('items', i.id))])).includes(false)) return;
    toast('Viaje borrado', () => { guardar('viajes', id, v); for (const { id: k, ...i } of its) guardar('items', k, i); });
  }

  /* ---------- Toques ---------- */
  async function toque(e) {
    if (e.target === hoja) return cierra();
    const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
    if ('x' in s) cierra();
    else if ('cop' in s) { try { await navigator.clipboard.writeText(s.cop); b.textContent = 'Copiado'; } catch (err) { b.textContent = 'No se pudo'; } setTimeout(() => { b.textContent = 'Copiar'; }, 1500); }
    else if ('form' in s) form(s.form, s.id, { tipo: s.tipo, f: s.f });
    else if ('img' in s) abreImg(s.img, +s.n || 0);
    else if ('ver' in s) ver(s.ver);
    else if ('mas' in s) muestra(tit('Agregar') + `<div class="menu"><button data-form="ev" data-tipo="vuelo">${ic('entrada')}Reserva</button><button data-form="ev" data-tipo="act">${ic('act')}Actividad o idea</button><button data-form="items">${ic('maleta')}Para la maleta</button><button data-form="pend">${ic('chk')}Pendiente</button><button data-form="mano">${ic('mano')}Dato a la mano</button></div>`);
    else if ('ok' in s) { const o = S.items.get(s.ok); if (o) cambia('items', s.ok, { ok: !o.ok }); }
    else if ('mapa' in s) { const o = S.items.get(s.mapa); if (o) muestra(tit(o.sn || o.n) + (o.lugar ? `<p>${esc(o.lugar)}</p>` : '') + `<div class="acts">${mapas(o)}</div>`); }
    else if ('ruta' in s) muestra(tit('Ruta a ' + V().lug) + `<div class="acts">${ruta(V())}</div>`);
    else if ('rev' in s) { const o = S.items.get(s.rev); if (o) cambia('items', s.rev, { rev: o.rev === huella(o) ? '' : huella(o) }); }
    else if ('ini' in s) {
      const { id, f, cl, ...x } = V(), prev = { ...x, f, ...(cl ? { cl } : {}) }; buscando.delete(id); U.dia = '';
      if (await guardar('viajes', id, { ...x, f: s.ini })) toast('Empieza el ' + cor(s.ini), () => guardar('viajes', id, prev));
    }
    else if ('pon' in s) { const o = S.items.get(s.pon), f = o?.f || ''; if (o && await cambia('items', s.pon, { f: U.dia })) toast('Quedó el ' + dia(U.dia), () => cambia('items', s.pon, { f })); }
    else if ('completa' in s) { const n = await completa(U.v, listaDe(V()?.clima)); toast(n ? n + ' cosas agregadas' : 'La lista ya está completa'); }
    else if ('tab' in s) { U.tab = s.tab; pinta(true); }
    else if ('dia' in s) { U.dia = s.dia; pinta(); }
    else if ('q' in s) { U.q = s.q; pinta(); }
    else if ('viaje' in s) { U.v = s.viaje; U.tab = 'res'; U.dia = ''; U.q = 'Todo'; pinta(true); }
  }
  for (const x of [lista, det, barra, hoja]) x.addEventListener('click', toque);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && V()) pinta(); });

  return {
    pinta: () => pinta(), cabecera,
    abre(id) { if (!S.viajes.has(id)) return; U.v = id; U.tab = 'res'; U.dia = ''; U.q = 'Todo'; pinta(true); },
    atras() { if (!V()) return false; U.v = null; pinta(true); return true; },
    cierra() { U.v = null; if (visor.open) visor.close(); if (hoja.open) hoja.close(); },
  };
}
