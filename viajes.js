// Viajes: cada viaje es un proyecto con resumen, plan por día, reservas y maleta.
// Todo vive en las colecciones que ya existían: `viajes` y `items`.
// En `items`, sin `tp` es una cosa de la maleta; con `tp` es 'ev' (reserva o actividad),
// 'pend' (pendiente antes de salir), 'mano' (dato a la mano) o 'img' (captura o QR; `de` es su reserva).
import { buscaLugar, clima, tipoClima, hayPronostico, suma, dif } from './clima.js';
import { sugiere, busca } from './sitios.js';
import { prepara, esImagen, PAGINAS } from './imagenes.js';
import { manejo, claveRuta, textoRuta } from './rutas.js';

export const CATS = ['Documentos', 'Ropa', 'Aseo', 'Extras'];
export const catOf = i => (CATS.includes(i.k) ? i.k : 'Extras');
export const esMaleta = i => !i.tp;
const CLIMA = { frio: 'Frío', intermedio: 'Intermedio', caliente: 'Caliente' };
const TIPO = { vuelo: 'Vuelo', hotel: 'Hotel', transporte: 'Traslado', comida: 'Comida', entrada: 'Entrada', act: 'Paseo' };
const DE_VIAJE = ['vuelo', 'hotel']; // se editan con el viaje: Transporte y Estadía
const BOGOTA = { lug: 'Bogotá', pais: 'Colombia', lat: 4.6097, lon: -74.0817 };
const QUIEN = ['Ambos', 'JS', 'LD'];
const PERSONAL = { Documentos: ['Documento de viaje'], Ropa: ['Ropa interior', 'Medias', 'Partes de arriba', 'Partes de abajo', 'Pijama', 'Zapatos cómodos'], Aseo: ['Cepillo de dientes'], Extras: ['Audífonos'] };
const ROPA_CLIMA = { frio: ['Abrigo', 'Gorro y guantes'], intermedio: ['Chaqueta liviana'], caliente: ['Ropa de baño', 'Gorra'] };
const COMUN = { Documentos: ['Seguro de viaje'], Aseo: ['Crema dental', 'Bloqueador', 'Medicamentos'], Extras: ['Cargadores', 'Adaptador de enchufe'] };

const P = {
  vuelo: '<path d="M3 14l18-9-6 16-3-7z"/><path d="M12 14l9-9"/>', hotel: '<path d="M3 19V6M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6M7 11h.01"/>',
  transporte: '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v3M17 16v3"/>', comida: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 1-4 5-3 10h3"/>',
  entrada: '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10"/>', act: '<path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><path d="M12 9h.01"/>',
  res: '<path d="M4 11l8-7 8 7v9H4z"/>', plan: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', maleta: '<path d="M4 8h16v12H4zM9 8V4h6v4M9 12v4M15 12v4"/>',
  adj: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 20h2M19 18v2"/>', enl: '<path d="M10 14l10-10M14 4h6v6M18 14v6H4V6h6"/>',
  edi: '<path d="M4 20l1-5L16 4l4 4L9 19zM13 7l4 4"/>', mas: '<path d="M12 5v14M5 12h14"/>', chk: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', mano: '<path d="M5 4h14v16H5zM9 9h6M9 13h6"/>',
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
  // Reservado: lo que se marcó a mano; si nunca se marcó, lo que ya tiene código, enlace, imagen o número de vuelo.
  const esRes = e => (typeof e.res === 'boolean' ? e.res : !!(e.cod || e.url || e.vn || imgs(e.id).length));
  const verImg = (e, c = 'cop') => { const n = imgs(e.id).length; return n ? `<button class="${c}" data-img="${esc(e.id)}" aria-label="Ver imagen de ${esc(e.n)}">${c === 'cop' ? 'Ver' : n > 1 ? `Ver ${n} imágenes` : 'Ver imagen'}</button>` : ''; };
  // Mapas: si el sitio se eligió de la lista lleva nombre y coordenadas; si no, se busca el texto en la ciudad del viaje.
  const MAPS = /https:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|share\.google|maps\.google\.[a-z.]+|(?:www\.)?google\.[a-z.]+\/maps)[^\s"<>]*/i;
  const ciudad = v => [v?.lug, v?.pais].filter(Boolean).join(', ');
  const enCiudad = t => (t.includes(',') ? t : [t, ciudad(document.body.dataset.sec === 'viajes' && V())].filter(Boolean).join(', '));
  const cod = encodeURIComponent, pegado = e => (MAPS.test(e.gm || '') ? e.gm.match(MAPS)[0] : '');
  const reg = id => S.items.get(id) || S.fechas.get(id); // las fechas del Calendario usan el mismo mapa
  const hayMapa = e => !!(e.lugar || e.sn || pegado(e));
  const google = e => pegado(e) || 'https://www.google.com/maps/search/?api=1&query=' + cod(e.sn ? [e.sn, e.lugar].filter(Boolean).join(', ') : enCiudad(e.lugar));
  const apple = e => 'https://maps.apple.com/search?query=' + (e.sn ? cod(e.sn) + `&center=${+e.slat},${+e.slon}&span=0.02,0.02` : cod(enCiudad(e.lugar || e.n)));
  const enlace = (h, t, c = 'bt') => `<a class="${c}" href="${esc(h)}" target="_blank" rel="noopener">${t}</a>`;
  const mapas = e => enlace(google(e), 'Google Maps') + enlace(apple(e), 'Mapas de Apple');
  const ruta = v => enlace('https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=' + cod(ciudad(v)), 'Google Maps') + enlace('https://maps.apple.com/directions?mode=driving&destination=' + cod(ciudad(v)), 'Mapas de Apple');
  const pin = e => hayMapa(e) ? `<button class="pin" data-mapa="${esc(e.id)}" aria-label="Abrir ${esc(e.n)} en un mapa">${ic('act')}</button>` : '';
  // Lo adjunto se abre de una: la imagen o el PDF, y si no hay, el enlace de la confirmación.
  const adj = e => imgs(e.id).length ? `<button class="pin" data-img="${esc(e.id)}" aria-label="Abrir lo adjunto de ${esc(e.n)}">${ic('adj')}</button>` : url(e.url) ? `<a class="pin" href="${esc(url(e.url))}" target="_blank" rel="noopener" aria-label="Abrir el enlace de ${esc(e.n)}">${ic('enl')}</a>` : '';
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

  const sale = v => v.sal || BOGOTA;
  const enCarro = v => (v.lat != null && v.man?.k === claveRuta(sale(v), v) ? v.man : null);
  function refrescaRuta(v) { // si no se pudo calcular al guardar, se intenta al abrir el viaje
    if (v.tr !== 'carro' || v.lat == null || enCarro(v) || !llego() || !navigator.onLine || Date.now() - (buscando.get('r' + v.id) || 0) < 10 * 6e4) return;
    buscando.set('r' + v.id, Date.now());
    manejo(sale(v), v).then(man => { const a = S.viajes.get(v.id); if (a?.tr === 'carro' && a.lat != null && claveRuta(sale(a), a) === man.k) cambia('viajes', v.id, { man }); }).catch(() => {});
  }
  const cajaRuta = v => `<section class="caja ruta"><div><b>${esc(sale(v).lug)} a ${esc(v.lug || v.n)}</b><small>${esc(enCarro(v) ? textoRuta(enCarro(v)) + (enCarro(v).nada ? '' : ', sin tráfico') : 'En carro')}</small></div>${ciudad(v) ? '<button class="cop" data-ruta>Ver ruta</button>' : ''}</section>`;

  /* ---------- Piezas ---------- */
  const chk = o => `<button class="chk" data-ok="${esc(o.id)}" aria-pressed="${!!o.ok}" aria-label="Listo: ${esc(o.n)}"><i>${ic('chk')}</i></button>`;
  const cop = t => `<button class="cop" data-cop="${esc(t)}" aria-label="Copiar ${esc(t)}">Copiar</button>`;
  const icono = e => `<span class="ic ${TIPO[e.tipo] ? e.tipo : 'act'}">${ic(e.tipo)}</span>`;
  const sitio = e => (e.lugar || TIPO[e.tipo] || '').split(',')[0];
  const filaEv = e => `<div class="fila"><span class="hora">${esc(e.h || '')}</span>${icono(e)}<button class="t" data-ver="${esc(e.id)}"><b>${esc(e.n)}</b><small>${esc([lee(e.vn), e.cod ? 'Reserva ' + e.cod : esRes(e) && 'Reservado'].filter(Boolean).join(' · ') || sitio(e))}</small></button>${adj(e)}${pin(e)}</div>`;
  const vac = t => `<p class="vac">${t}</p>`;
  const editaViaje = (sec, t, c = '') => `<button ${c ? `class="${c}" ` : ''}data-form="viajes" data-id="${esc(U.v)}" data-sec="${sec}">${t}</button>`;
  const invita = (t, p) => `<section class="caja sig"><h3>${t}</h3><p>${p}</p><div class="acts">${editaViaje('tr', 'Transporte', 'bt n')}${editaViaje('es', 'Estadía', 'bt n')}</div></section>`;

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
      const auto = v.tr === 'carro' && FIN(v) >= h ? cajaRuta(v) : '';
      return lejos + sig + auto + hor + (en ? hoyL + man : pen + man);
    },
    plan(v) {
      if (!v.f) return `<section class="caja sig"><h3>Faltan las fechas</h3><p>Con salida y regreso se arma el plan por día.</p><div class="acts"><button class="bt n" data-form="viajes" data-id="${esc(v.id)}">Poner fechas</button></div></section>`;
      const fin = FIN(v), ev = de('ev');
      if (!U.dia || U.dia < v.f || U.dia > fin) U.dia = enViaje(v) ? hoy() : v.f;
      const dias = Array.from({ length: Math.min(120, dif(v.f, fin) + 1) }, (_, i) => suma(v.f, i));
      const del = ev.filter(e => e.f === U.dia).sort(ord), du = ev.find(e => e.tipo === 'hotel' && e.f && e.f <= U.dia && (e.f2 || e.f) > U.dia);
      const ideas = ev.filter(e => !e.f).sort((a, b) => (a.at || 0) - (b.at || 0)), fuera = ev.filter(e => e.f && (e.f < v.f || e.f > fin)).sort(ord);
      const fila2 = (e, sub, b) => `<div class="fila"><button class="t" data-ver="${esc(e.id)}"><b>${esc(e.n)}</b><small>${esc(sub)}</small></button>${adj(e)}${pin(e)}${b}</div>`;
      const pon = e => `<button class="cop" data-pon="${esc(e.id)}">Al ${esc(fm(U.dia, { weekday: 'short' }))} ${D(U.dia).getDate()}</button>`;
      return `<div class="dias" id="vDias">${dias.map(x => `<button data-dia="${x}" aria-pressed="${x === U.dia}">${esc(fm(x, { weekday: 'short' }))}<b>${D(x).getDate()}</b><em>${'<i></i>'.repeat(Math.min(4, ev.filter(e => e.f === x).length))}</em></button>`).join('')}</div>
<h2>Día ${dif(v.f, U.dia) + 1} <small>${esc(dia(U.dia) + delDia(v, U.dia))}</small><button data-form="ev" data-tipo="act" data-f="${U.dia}">Agregar</button></h2><div class="caja">${del.map(filaEv).join('') || vac('Día libre. Agrega algo o trae una idea.')}${du && du.f !== U.dia ? `<div class="duer"><button data-ver="${esc(du.id)}">${ic('hotel')}<span>Dormimos en ${esc(du.n)}</span></button>${adj(du)}${pin(du)}</div>` : ''}</div>
${fuera.length ? `<h2>Fuera de las fechas</h2><div class="caja">${fuera.map(e => fila2(e, dia(e.f), pon(e))).join('')}</div>` : ''}<h2>Ideas sin día <button data-form="ev" data-tipo="act">Agregar</button></h2><div class="caja">${ideas.map(e => fila2(e, sitio(e), pon(e))).join('') || vac('Lugares que quieren ver, sin fecha todavía.')}</div>`;
    },
    rsv() { // solo lo reservado, como boletas en orden de fecha
      const r = de('ev').filter(esRes).sort(ord);
      const dato = (t, x) => (x ? `<span><small>${t}</small><b>${esc(x)}</b></span>` : '');
      return `<div class="boletas">${r.map(e => {
        const im = imgs(e.id), k = TIPO[e.tipo] ? e.tipo : 'act';
        const lado = im.length ? `<button class="qr" data-img="${esc(e.id)}" aria-label="Ver imagen de ${esc(e.n)}"><img src="${im[0].d}" alt=""></button>` : '';
        return `<article class="boleta"><div class="papel"><button class="cara" data-ver="${esc(e.id)}"><span class="franja ${k}">${ic(k)}<b>${TIPO[k]}</b>${e.vn ? `<em>${esc(lee(e.vn))}</em>` : ''}</span><strong>${esc(e.n)}</strong><span class="datos">${dato(e.tipo === 'hotel' ? 'Entrada' : 'Día', e.f ? (e.tipo === 'hotel' ? cor(e.f) : dia(e.f)) : 'Por definir')}${dato('Salida', e.f2 && cor(e.f2))}${dato('Hora', e.h)}${e.f2 ? dato('Noches', String(Math.max(1, dif(e.f, e.f2)))) : ''}</span></button><div class="talon">${lado}<span class="clave"><small>${e.cod ? 'Código' : im.length ? 'Confirmación' : 'Estado'}</small><b>${esc(e.cod || (im.length ? (im.length > 1 ? im.length + ' imágenes' : 'Imagen') : 'Reservado'))}</b></span>${e.cod ? cop(e.cod) : ''}${im.length ? '' : adj(e)}${pin(e)}</div></div></article>`;
      }).join('')}</div>` + (r.length ? '' : `<section class="caja sig"><h3>Sin reservas todavía</h3><p>Aquí sale lo que marques como Reservado en vuelos, estadía y actividades.</p><div class="acts"><button class="bt n" data-tab="plan">Ir al Plan</button></div></section>`);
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
      if (document.body.dataset.sec === 'viajes') { refresca(v); refrescaRuta(v); }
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
    muestra(tit(e.n) + (im.length ? `<div class="minis">${im.map((x, i) => `<button data-img="${esc(id)}" data-n="${i}" aria-label="Ver imagen ${i + 1}"><img src="${x.d}" alt=""></button>`).join('')}</div>` : '') + (e.cod ? `<div class="cod">${`<span>${esc(e.cod)}</span>`}${cop(e.cod)}</div>` : '') + `<button class="rsvd" data-res="${esc(id)}" aria-pressed="${esRes(e)}"><i>${ic('chk')}</i>Reservado</button><dl>${[['Tipo', TIPO[e.tipo]], ['Vuelo', lee(e.vn)], ['Cuándo', e.f ? dia(e.f) + (e.h ? ', ' + e.h : '') : 'Sin día'], ['Salida', e.f2 && dia(e.f2)], ['Lugar', e.lugar], ['Nota', e.nota]].filter(r => r[1]).map(r => `<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl>${hayMapa(e) ? `<div class="acts">${mapas(e)}</div>` : ''}<div class="acts">${url(e.url) ? `<a class="bt" href="${esc(url(e.url))}" target="_blank" rel="noopener">Reserva</a>` : ''}<button class="bt n" data-form="ev" data-id="${esc(e.id)}">Editar</button></div>`);
  }
  const inp = (k, l, v, x = '', c = '') => `<label class="${c}">${l}<input id="vf-${k}" name="${k}" value="${esc(v)}" ${x}></label>`;
  const sel = (k, l, v, o, c = 'mitad') => `<label class="${c}">${l}<select id="vf-${k}" name="${k}">${o.map(([a, b]) => `<option value="${a}"${a === v ? ' selected' : ''}>${b}</option>`).join('')}</select></label>`;
  const nombre = (l, v) => inp('n', l, v, 'required autocomplete="off"'), qs = QUIEN.map(q => [q, q]);
  const SUBIR = o => `<label class="rsvd"><input type="checkbox" class="marca"${esRes(o) ? ' checked' : ''}><i>${ic('chk')}</i>Reservado</label>` + ARCHIVO;
  const ARCHIVO = `<div class="subir"><span>Captura, código QR o PDF</span><div class="minis"></div><label class="cop"><input type="file" accept="image/*,application/pdf,.pdf" multiple>Subir archivo</label><p role="status"></p></div>`;
  const campos = {
    ev: o => { const v = V(), lim = v?.f ? `min="${v.f}" max="${FIN(v)}"` : ''; return `<fieldset class="tipos" aria-label="Tipo">${Object.entries(TIPO).filter(([k]) => ['comida', 'entrada', 'act'].includes(k) || k === o.tipo).map(([k, t]) => `<label><input type="radio" name="tipo" value="${k}"${(o.tipo || 'act') === k ? ' checked' : ''}>${ic(k)}${t}</label>`).join('')}</fieldset><div class="lugar">${nombre('Nombre', o.n)}<ul class="sug" data-de="n"></ul></div>${inp('f', 'Día', o.f, 'type="date" ' + lim, 'mitad')}${inp('h', 'Hora', o.h, 'type="time"', 'mitad')}${SUBIR(o)}<div class="lugar">${inp('lugar', 'Sitio o dirección', o.lugar, 'autocomplete="off"')}<ul class="sug" data-de="lugar"></ul><p class="sitio" role="status"></p></div><details class="pega"${o.gm ? ' open' : ''}><summary>Pegar un enlace de Google Maps</summary><input id="vf-gm" name="gm" aria-label="Enlace de Google Maps" value="${esc(o.gm)}" autocomplete="off" inputmode="url" placeholder="https://maps.app.goo.gl/…"></details><details class="pega" id="vCodD"${o.cod || o.url ? ' open' : ''}><summary>Escribir código o enlace</summary><div class="dosc">${inp('cod', 'Código de reserva', o.cod, 'autocomplete="off" autocapitalize="characters"')}${inp('url', 'Enlace a la confirmación', o.url, 'type="url" placeholder="https://"')}</div></details><label>Nota<textarea id="vf-nota" name="nota">${esc(o.nota)}</textarea></label><p class="fuente">Sitios de <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></p>`; },
    // Una fecha del Calendario. El nombre no busca sitios: suele ser un cumpleaños o una cita.
    fecha: o => nombre('Nombre', o.n) + inp('f', 'Día', o.f, 'type="date" required', 'mitad') + inp('h', 'Hora', o.h, 'type="time"', 'mitad') + sel('q', 'De quién', o.q || 'Ambos', qs) + sel('rep', 'Repetir', o.rep === true ? 'mes' : o.rep || (o.anual ? 'anio' : ''), [['', 'No se repite'], ['semana', 'Cada semana'], ['mes', 'Cada mes'], ['anio', 'Cada año']]) + `<div class="lugar">${inp('lugar', 'Lugar', o.lugar, 'autocomplete="off" placeholder="Sitio o dirección"')}<ul class="sug" data-de="lugar"></ul><p class="sitio" role="status"></p></div><details class="pega"${o.gm ? ' open' : ''}><summary>Pegar un enlace de Google Maps</summary><input id="vf-gm" name="gm" aria-label="Enlace de Google Maps" value="${esc(o.gm)}" autocomplete="off" inputmode="url" placeholder="https://maps.app.goo.gl/…"></details>` + ARCHIVO + '<p class="fuente">Sitios de <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></p>',
    pend: o => nombre('Qué falta', o.n) + inp('f', 'Para cuándo', o.f, 'type="date"', 'mitad') + sel('q', 'Quién', o.q || 'Ambos', qs),
    mano: o => nombre('Qué es', o.n) + inp('d', 'Dato', o.d, 'required autocomplete="off"'),
    items: o => nombre('Qué llevar', o.n) + sel('q', 'De quién', o.q || (U.q === 'Todo' ? 'Ambos' : U.q), qs) + sel('k', 'Categoría', o.id ? catOf(o) : 'Ropa', CATS.map(k => [k, k])),
    viajes: o => `<div class="lugar"><label>¿A dónde van?<input id="vf-lug" name="lug" value="${esc(o.lug || '')}" ${o.id ? '' : 'required '}autocomplete="off" placeholder="Escribe una ciudad"></label><ul id="vSug" class="sug"></ul></div>${o.id ? nombre('Nombre del viaje', o.n) : ''}${inp('f', 'Fecha de inicio', o.f, 'type="date" required', 'mitad')}${inp('fin', 'Fecha de final', o.fin, 'type="date" required', 'mitad')}<p id="vTmp" role="status"></p>${sel('clima', '¿Qué clima hace?', o.clima || 'intermedio', Object.entries(CLIMA), '')}<h3 id="vSecT">Transporte</h3><fieldset class="tipos dos" aria-label="Transporte">${[['avion', 'vuelo', 'Vuelo'], ['carro', 'transporte', 'Carro']].map(([k, i, t]) => `<label><input type="radio" name="tr" value="${k}"${o.tr === k ? ' checked' : ''}>${ic(i)}${t}</label>`).join('')}</fieldset><fieldset class="tarjs" id="vVuelos" aria-label="Vuelos"></fieldset><div class="lugar" id="vCarro"><label>Salen de<input id="vf-sal" value="${esc((o.sal || BOGOTA).lug)}" autocomplete="off"></label><ul class="sug" id="vSug2"></ul><p class="sitio" id="vMan" role="status"></p></div><h3 id="vSecE">Estadía</h3><fieldset class="tarjs" id="vEst" aria-label="Estadía"></fieldset><p class="fuente">Lugares y clima de <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> y GeoNames. Rutas y sitios de <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>, <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">corregir el mapa</a></p>`,
  };
  const NOM = { ev: 'Agregar al viaje', pend: 'Pendiente', mano: 'Dato a la mano', items: 'Para la maleta', viajes: 'Nuevo viaje' };

  function form(c, id, pre = {}) {
    const col = { viajes: 'viajes', fecha: 'fechas' }[c] || 'items', conSitio = c === 'ev' || c === 'fecha';
    const o = id ? { ...S[col].get(id) } : pre; if (id && !o.id) return;
    if (c === 'ev' && DE_VIAJE.includes(o.tipo)) return form('viajes', U.v, id ? { abre: id } : { sec: o.tipo === 'hotel' ? 'es' : 'tr' });
    const del = id ? `<button type="button" class="bt d" id="vDel">${c === 'viajes' ? 'Borrar viaje' : 'Eliminar'}</button>` : '';
    muestra(tit(!id ? NOM[c] : c === 'viajes' ? 'Editar viaje' : c === 'fecha' ? 'Editar fecha' : 'Editar') + `<form id="vF">${campos[c](o)}<div class="acts">${del}<button class="bt n">Guardar</button></div></form>`);
    const f = $('vF'), E = f.elements;
    if (c === 'viajes') return formViaje(f, E, o, pre);
    if (id) $('vDel').onclick = async () => { cierra(); const its = [[col, S[col].get(id)], ...(conSitio ? imgs(id) : []).map(i => ['items', i])].map(([t, i]) => [t, { ...i }]); if (!(await Promise.all(its.map(([t, i]) => borrar(t, i.id)))).includes(false)) toast(o.n + (c === 'fecha' ? ' borrada' : ' eliminado'), () => { for (const [t, { id: k, ...i }] of its) guardar(t, k, i); }); };
    if (conSitio) { E.gm.oninput = () => E.gm.setCustomValidity(''); f.querySelector('.bt.n').onclick = () => { valeMapa(E.gm); abreMalos(f); }; f.eligio = buscador(f, E, o, c === 'ev' ? V : () => BOGOTA); f.imagenes = subidor(o, f); }
    f.onsubmit = async e => {
      e.preventDefault(); const r = Object.fromEntries(new FormData(f)); r.n = r.n.trim(); if (!r.n) return;
      if (c === 'fecha' && o.anual) r.anual = false; // campo viejo: ahora manda `rep`
      if (conSitio) { r.gm = r.gm.match(MAPS)?.[0] || ''; Object.assign(r, f.eligio()); }
      if (c === 'ev' && r.f) U.dia = r.f;
      let guardaImg = null;
      if (conSitio) { const b = f.querySelector('.bt.n'); if (b.disabled) return; b.disabled = true; guardaImg = await f.imagenes(); if (c === 'ev') r.res = guardaImg.res; if ($('vF') !== f || !hoja.open) return; }
      cierra();
      const k = id || nid(); guardaImg?.guarda(k, c === 'ev' ? U.v : '');
      if (id) cambia(col, id, r); else guardar('items', k, { v: U.v, ...(c === 'items' ? {} : { tp: c }), ...(c === 'items' || c === 'pend' ? { ok: false } : {}), ...r, at: Date.now() });
    };
  }

  const valeMapa = c => c.setCustomValidity(!c.value.trim() || MAPS.test(c.value) ? '' : 'Pega un enlace de Google Maps');
  // Un campo con error dentro de algo plegado no se podría ver: se despliega.
  const abreMalos = f => f.querySelectorAll('input').forEach(i => { if (i.willValidate && !i.validity.valid) for (let d = i.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; });

  // Capturas y códigos QR: se preparan al elegirlos y se guardan o quitan solo al tocar Guardar.
  function subidor(o, raiz) {
    const viejas = o.id ? imgs(o.id) : [], quedan = viejas.map(x => ({ id: x.id, d: x.d })), caja = raiz.querySelector('.subir .minis'), aviso = raiz.querySelector('.subir p'), arch = raiz.querySelector('.subir input');
    // Al poner una imagen, un código o un enlace se marca solo como reservado, salvo que ya lo hayan tocado.
    const marca = raiz.querySelector('.marca'); let tocada = typeof o.res === 'boolean' && !o.res; if (marca) marca.onchange = () => { tocada = true; };
    const reserva = () => { if (marca && !tocada) marca.checked = true; };
    raiz.addEventListener('input', e => { if (['cod', 'url', 'vn'].includes(e.target.dataset.c || e.target.name) && e.target.value.trim()) reserva(); });
    let turno = Promise.resolve();
    const pon = () => { caja.innerHTML = quedan.map((x, i) => `<span><img src="${x.d}" alt="Imagen ${i + 1}"><button type="button" data-quita="${i}" aria-label="Quitar imagen ${i + 1}">×</button></span>`).join(''); };
    caja.onclick = e => { const b = e.target.closest('[data-quita]'); if (b) { quedan.splice(+b.dataset.quita, 1); pon(); } };
    arch.onchange = e => {
      e.stopPropagation(); const l = [...arch.files]; arch.value = ''; if (!l.length) return;
      aviso.textContent = 'Preparando…';
      turno = turno.then(async () => {
        let mal = 0, corto = false; for (const a of l) { try { const p = await prepara(a); for (const d of p.l) quedan.push({ d, at: Date.now() + quedan.length }); if (p.faltan) corto = true; pon(); reserva(); } catch (err) { mal++; } }
        aviso.textContent = mal ? 'No pude leer ese archivo. Prueba con una captura.' : corto ? `Quedan las primeras ${PAGINAS} páginas del PDF.` : '';
      });
    };
    pon();
    return async () => { await turno; return { n: quedan.length, res: marca?.checked, cambio: tocada, guarda: (de, v) => { for (const x of viejas) if (!quedan.some(q => q.id === x.id)) borrar('items', x.id); for (const x of quedan) if (!x.id) guardar('items', nid(), { v, tp: 'img', de, d: x.d, at: x.at }); } }; };
  }
  // Imagen a pantalla completa. Un toque la acerca y otro la devuelve.
  const visor = document.createElement('dialog'); visor.id = 'vVisor'; visor.className = 'vj'; visor.setAttribute('aria-label', 'Imagen adjunta'); document.body.append(visor);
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
  function buscador(f, E, o, donde) {
    let sitio = o.sn ? { sn: o.sn, slat: o.slat, slon: o.slon } : null, t = 0, ac = null, hallados = [];
    const vivo = () => f.isConnected, listas = [...f.querySelectorAll('.sug')];
    const dice = x => { if (vivo()) f.querySelector('.sitio').textContent = x; };
    const cuenta2 = () => dice(sitio ? 'En el mapa: ' + sitio.sn : '');
    const limpia = () => { hallados = []; listas.forEach(l => { l.innerHTML = ''; }); };
    const pon = (c, l, q, pie) => { if (!vivo()) return; limpia(); hallados = l; listas.find(x => x.dataset.de === c).innerHTML = l.map((x, i) => `<li><button type="button" data-i="${i}"><b>${esc(x.sn)}</b><small>${esc(x.dir)}</small></button></li>`).join('') + (pie ? `<li><button type="button" class="mas2" data-busca="${esc(q)}">${pie}</button></li>` : ''); };
    const escribe = c => () => {
      if (c === 'lugar') { sitio = null; cuenta2(); }
      clearTimeout(t); ac?.abort(); limpia(); const q = E[c].value.trim();
      if (q.length < 4 || (c === 'n' && sitio)) return;
      t = setTimeout(async () => {
        const yo = ac = new AbortController(), otra = `Buscar “${esc(q)}”`;
        try { const l = await sugiere(q, donde(), yo.signal); if (!yo.signal.aborted) pon(c, l, q, l.length ? '' : otra); }
        catch (e) { if (!yo.signal.aborted && navigator.onLine) pon(c, [], q, otra); }
      }, 600);
    };
    if (listas.some(l => l.dataset.de === 'n')) E.n.oninput = escribe('n'); E.lugar.oninput = escribe('lugar');
    listas.forEach(l => {
      l.onmousedown = e => e.preventDefault();
      l.onclick = async e => {
        const b = e.target.closest('button'); if (!b) return; const c = l.dataset.de;
        if (b.dataset.busca != null) {
          const q = b.dataset.busca; b.disabled = true; b.textContent = 'Buscando…';
          let r = []; try { r = await busca(q, donde()); } catch (err) { /* sin servicio: queda el texto */ }
          if (!vivo() || E[c].value.trim() !== q) return;
          pon(c, r, q, ''); if (!r.length) dice('No lo encontré. En el mapa se buscará por el texto.'); return;
        }
        const x = hallados[+b.dataset.i]; if (!x) return; sitio = x;
        if (c === 'n' || !E.n.value.trim()) E.n.value = x.sn;
        E.lugar.value = x.dir; E.gm.value = ''; limpia(); E[c].blur(); cuenta2();
      };
    });
    cuenta2();
    return () => { clearTimeout(t); ac?.abort(); return { sn: sitio?.sn || '', slat: sitio?.slat ?? null, slon: sitio?.slon ?? null }; };
  }

  // Un vuelo o un hospedaje dentro del viaje. Es la misma reserva que se ve en el Plan y en Reservas.
  function tarjeta(x, abierta, donde) {
    const vuelo = x.tipo === 'vuelo', el = document.createElement('details'); el.className = 'tarj'; el.open = abierta;
    const c = (k, l, v, a = '', w = 'todo') => `<label class="${w}">${l}<input data-c="${k}" value="${esc(v)}" ${a}></label>`;
    const mas = c('cod', 'Código de reserva', x.cod, 'autocomplete="off" autocapitalize="characters"') + c('url', 'Enlace a la confirmación', x.url, 'type="url" placeholder="https://"');
    const nota = `<label class="todo">Nota<textarea data-c="nota">${esc(x.nota)}</textarea></label>`;
    el.innerHTML = `<summary><span><b></b><small></small></span></summary><div class="dentro">${vuelo
      ? c('vn', 'Número', lee(x.vn), 'placeholder="AV 46" autocomplete="off" autocapitalize="characters"', '') + c('h', 'Hora', x.h, 'type="time"', '') + c('f', 'Día', x.f, 'type="date"') + SUBIR(x)
      : `<div class="lugar">${c('n', 'Nombre', x.n, 'autocomplete="off" placeholder="Hotel, apartamento, casa"')}<ul class="sug" data-de="n"></ul></div>` + c('f', 'Entrada', x.f, 'type="date"', '') + c('f2', 'Salida', x.f2, 'type="date"', '') + `<div class="lugar">${c('lugar', 'Dirección', x.lugar, 'autocomplete="off"')}<ul class="sug" data-de="lugar"></ul><p class="sitio" role="status"></p></div>` + SUBIR(x)}
<details class="pega"${x.cod || x.url || x.nota || x.gm ? ' open' : ''}><summary>Código, enlace o nota</summary><div class="dosc">${vuelo ? c('n', 'Nombre', x.n, 'autocomplete="off"') + c('lugar', 'Aeropuerto', x.lugar, 'autocomplete="off"') : ''}${mas}${vuelo ? '' : c('gm', 'Enlace de Google Maps', x.gm, 'inputmode="url" autocomplete="off"')}${nota}</div></details><button type="button" class="quita">Quitar ${vuelo ? 'vuelo' : 'hospedaje'}</button></div>`;
    const I = Object.fromEntries([...el.querySelectorAll('[data-c]')].map(i => [i.dataset.c, i]));
    const t = { x, el, I, fuera: false };
    const rotulo = () => {
      el.querySelector('summary b').textContent = I.n.value.trim() || (vuelo ? 'Vuelo' : 'Hospedaje');
      const a = I.f.value, b = I.f2?.value;
      el.querySelector('summary small').textContent = vuelo ? [lee(junta(I.vn.value)), a && dia(a) + (I.h.value ? ', ' + I.h.value : '')].filter(Boolean).join(' · ') : a ? cor(a) + (b ? ' al ' + cor(b) : '') : '';
      if (I.f2) I.f2.min = a ? suma(a, 1) : '';
    };
    el.addEventListener('input', e => { if (e.target.dataset.c) e.target.setCustomValidity(''); });
    el.addEventListener('change', rotulo); el.addEventListener('toggle', rotulo); rotulo();
    const eligio = vuelo ? null : buscador(el, I, x, donde), imagenes = subidor(x, el);
    t.pon = (k, v) => { I[k].value = v; rotulo(); };
    t.valida = () => { if (vuelo) valeVuelo(I.vn); else valeMapa(I.gm); };
    el.querySelector('.quita').onclick = () => { t.fuera = true; el.remove(); };
    t.guarda = async v => {
      const r = Object.fromEntries(Object.entries(I).map(([k, i]) => [k, i.value.trim()])), im = await imagenes();
      if (vuelo) r.vn = junta(r.vn); else { r.gm = r.gm.match(MAPS)?.[0] || ''; Object.assign(r, eligio()); }
      const algo = im.n || ['cod', 'url', 'nota', 'lugar', ...(vuelo ? ['vn', 'h'] : ['n'])].some(k => r[k]);
      r.n = r.n || (vuelo ? 'Vuelo' : 'Hospedaje');
      r.res = im.res;
      if (x.id) {
        const a = S.items.get(x.id); if (!a) return;
        const p = Object.fromEntries(Object.entries(r).filter(([k, y]) => (k === 'res' ? esRes(a) !== y || (!!im.cambio && a.res !== y) : (a[k] ?? '') !== (y ?? ''))));
        if (Object.keys(p).length) await cambia('items', x.id, p);
        im.guarda(x.id, v);
      } else if (algo) { const id = nid(); await guardar('items', id, { v, tp: 'ev', tipo: x.tipo, ...r, at: Date.now() }); im.guarda(id, v); }
    };
    return t;
  }

  function formViaje(f, E, o, pre) {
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
      lugar = null; cl = null; clave = ''; diceR(''); hallados = []; dice(''); modo(false); clearTimeout(t); ac?.abort(); const q = E.lug.value.trim();
      sug([]); if (q.length < 2) return;
      t = setTimeout(async () => {
        const yo = ac = new AbortController();
        try { const l = await buscaLugar(q, yo.signal); if (yo.signal.aborted) return; hallados = l; sug(l); modo(!l.length); if (!l.length) dice('No encontré ese lugar. Elige el clima.'); }
        catch (e) { if (yo.signal.aborted) return; modo(true); dice('No pude buscar el lugar. Elige el clima.'); }
      }, 300);
    };
    // Transporte y estadía
    const donde = () => lugar || V(), grupo = tipo => (o.id ? [...S.items.values()].filter(i => i.v === o.id && i.tp === 'ev' && i.tipo === tipo).sort(ord) : []);
    const arma = (caja, tipo, hay, texto, otra) => {
      const l = hay.map(x => tarjeta({ ...x }, x.id === pre.abre, donde)), b = document.createElement('button'); b.type = 'button'; b.className = 'cop'; b.textContent = texto;
      const suma1 = (x, ab) => { const t = tarjeta({ tipo, ...x }, ab, donde); l.push(t); b.before(t.el); return t; };
      caja.append(...l.map(t => t.el), b); b.onclick = () => suma1(otra(l.filter(t => !t.fuera)), true); return { l, suma1 };
    };
    const vs = grupo('vuelo'), pasoV = pre.abre && vs.some(x => x.id === pre.abre);
    if (!E.tr.value && vs.length) E.tr.value = 'avion';
    const vu = arma($('vVuelos'), 'vuelo', vs, 'Agregar otro vuelo', l => (l.length === 1 ? { n: 'Vuelo de regreso', f: E.fin.value } : { n: 'Vuelo ' + (l.length + 1) }));
    if (!vs.length) { vu.ida = vu.suma1({ n: 'Vuelo de ida', f: o.f }, true); vu.vuelta = vu.suma1({ n: 'Vuelo de regreso', f: o.fin }, false); }
    const es = arma($('vEst'), 'hotel', grupo('hotel'), 'Agregar hospedaje', l => ({ f: l.at(-1)?.I.f2.value || E.f.value, f2: l.length && l.at(-1).I.f2.value === E.fin.value ? '' : E.fin.value }));
    let fuerza = pasoV && E.tr.value !== 'avion', fant = [E.f.value, E.fin.value];
    const mueve = () => { // lo que aún no se guarda sigue las fechas del viaje mientras nadie le cambie el día
      const [a, b] = fant, x = E.f.value, y = E.fin.value; fant = [x, y];
      if (vu.ida && vu.ida.I.f.value === a) vu.ida.pon('f', x); if (vu.vuelta && vu.vuelta.I.f.value === b) vu.vuelta.pon('f', y);
      for (const t of es.l) if (!t.x.id) { if (t.I.f.value === a) t.pon('f', x); if (t.I.f2.value === b) t.pon('f2', y); }
    };
    let sal = o.sal || BOGOTA, man = o.man || null, esperaR = null, t2 = 0, ac2 = null, hall2 = [];
    const diceR = x => { if ($('vF') === f) $('vMan').textContent = x; };
    function pideRuta() {
      if (E.tr.value !== 'carro') return;
      if (!lugar || !sal) { diceR(E.lug.value.trim() ? 'Elige la ciudad de la lista para calcular el tiempo.' : ''); return; }
      const k = claveRuta(sal, lugar), di = r => diceR(textoRuta(r) + (r.nada ? '' : ', sin tráfico ni paradas'));
      if (man?.k === k) return di(man);
      diceR('Calculando el tiempo…');
      esperaR = manejo(sal, lugar).then(r => { if (!sal || !lugar || claveRuta(sal, lugar) !== k) return; man = r; di(r); }).catch(() => { if (sal && lugar && claveRuta(sal, lugar) === k) diceR('No pude calcular el tiempo ahora. Lo intento después.'); });
    }
    const Sa = $('vf-sal'), s2 = $('vSug2'), sug2 = l => { hall2 = l; s2.innerHTML = l.map((x, i) => `<li><button type="button" data-i="${i}"><b>${esc(x.lug)}</b> ${esc([x.zona, x.pais].filter(Boolean).join(', '))}</button></li>`).join(''); };
    Sa.oninput = () => { sal = null; sug2([]); diceR(''); clearTimeout(t2); ac2?.abort(); const q = Sa.value.trim(); if (q.length < 2) return; t2 = setTimeout(async () => { const yo = ac2 = new AbortController(); try { const l = await buscaLugar(q, yo.signal); if (!yo.signal.aborted && f.isConnected) { sug2(l); if (!l.length) diceR('No encontré esa ciudad.'); } } catch (e) { if (!yo.signal.aborted) diceR('No pude buscar la ciudad.'); } }, 300); };
    s2.onmousedown = e => e.preventDefault();
    s2.onclick = e => { const b = e.target.closest('button'); if (!b) return; const { lug, pais, lat, lon } = hall2[+b.dataset.i]; sal = { lug, pais, lat, lon }; Sa.value = lug; sug2([]); Sa.blur(); pideRuta(); };
    const conVuelos = () => E.tr.value === 'avion' || fuerza;
    const pintaTr = () => { const a = $('vVuelos'); a.hidden = a.disabled = !conVuelos(); $('vCarro').hidden = E.tr.value !== 'carro'; pideRuta(); };
    f.querySelector('.bt.n').onclick = () => { for (const t of [...(conVuelos() ? vu.l : []), ...es.l]) if (!t.fuera) t.valida(); abreMalos(f); };
    pintaTr();
    if (pre.sec === 'es' && !es.l.length) es.suma1({ f: o.f, f2: o.fin }, true);
    const va = pre.abre ? [...vu.l, ...es.l].find(t => t.x.id === pre.abre)?.el : pre.sec ? $(pre.sec === 'es' ? 'vSecE' : 'vSecT') : null;
    if (va) hoja.scrollTop += va.getBoundingClientRect().top - hoja.getBoundingClientRect().top - 16;
    const s = $('vSug');
    s.onmousedown = e => e.preventDefault(); // que el campo no pierda el foco antes del toque
    s.onclick = e => { const b = e.target.closest('button'); if (!b) return; lugar = hallados[+b.dataset.i]; E.lug.value = lugar.lug; sug([]); modo(false); E.lug.blur(); pideClima(); pideRuta(); };
    f.onchange = e => { if (e.target === E.f || e.target === E.fin) { E.fin.min = E.f.value; mueve(); pideClima(); } if (e.target.name === 'tr') { fuerza = false; pintaTr(); } };
    modo(manual); if (o.f) E.fin.min = o.f;
    if (o.cl && lugar) dice(`${o.cl.tipo === 'pronostico' ? 'Pronóstico' : 'Clima habitual'}: ${o.cl.min}° a ${o.cl.max}°.`);
    if (o.id) $('vDel').onclick = () => borraViaje(o.id);
    f.onsubmit = async e => {
      e.preventDefault(); const b = f.querySelector('.bt.n'); if (b.disabled) return; b.disabled = true;
      const lim = new Promise(r => setTimeout(r, 4000)); await Promise.race([Promise.all([!cl && espera, E.tr.value === 'carro' && esperaR]), lim]);
      const id = o.id || nid(), a = S.viajes.get(id) || {}, txt = E.lug.value.trim(), ini = E.f.value, fin = E.fin.value;
      const igual = a.f === ini && FIN(a) === fin && a.lat === lugar?.lat && a.lon === lugar?.lon;
      const r = { ...a, n: E.n ? E.n.value.trim() || a.n : txt, f: ini, fin, lug: txt, tr: E.tr.value || '', at: a.at || Date.now() }; delete r.id;
      for (const k of ['pais', 'zona', 'lat', 'lon']) { if (lugar) r[k] = lugar[k]; else delete r[k]; }
      if (cl) { r.cl = cl; r.clima = tipoClima(cl); } else if (!igual) { delete r.cl; if (lugar) delete r.clima; }
      if (!lugar) { delete r.cl; r.clima = E.clima.value; }
      if (r.tr === 'carro') { if (sal) r.sal = sal; if (man && lugar && sal && man.k === claveRuta(sal, lugar)) r.man = man; else delete r.man; }
      const tarjs = [...(conVuelos() ? vu.l : []), ...es.l]; buscando.delete(id); buscando.delete('r' + id); cierra();
      if (!await guardar('viajes', id, r)) return;
      await Promise.all(tarjs.filter(t => !t.fuera).map(t => t.guarda(id)));
      const its = tarjs.filter(t => t.fuera && S.items.has(t.x.id)).flatMap(t => [S.items.get(t.x.id), ...imgs(t.x.id)]).map(i => ({ ...i }));
      if (its.length && !(await Promise.all(its.map(i => borrar('items', i.id)))).includes(false)) toast((its.length > 1 ? 'Quitado del viaje' : its[0].n + ' quitado'), () => { for (const { id: k, ...i } of its) guardar('items', k, i); });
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
    else if ('form' in s) form(s.form, s.id, { tipo: s.tipo, f: s.f, sec: s.sec });
    else if ('img' in s) abreImg(s.img, +s.n || 0);
    else if ('res' in s) { const o = S.items.get(s.res); if (o) { const v = !esRes(o); b.setAttribute('aria-pressed', v); cambia('items', s.res, { res: v }); } }
    else if ('ver' in s) ver(s.ver);
    else if ('mas' in s) muestra(tit('Agregar') + `<div class="menu"><button data-form="ev" data-tipo="act">${ic('act')}Actividad o idea</button>${editaViaje('tr', ic('vuelo') + 'Transporte')}${editaViaje('es', ic('hotel') + 'Estadía')}<button data-form="items">${ic('maleta')}Para la maleta</button><button data-form="pend">${ic('chk')}Pendiente</button><button data-form="mano">${ic('mano')}Dato a la mano</button></div>`);
    else if ('ok' in s) { const o = S.items.get(s.ok); if (o) cambia('items', s.ok, { ok: !o.ok }); }
    else if ('mapa' in s) { const o = reg(s.mapa); if (o) muestra(tit(o.sn || o.n) + (o.lugar ? `<p>${esc(o.lugar)}</p>` : '') + `<div class="acts">${mapas(o)}</div>`); }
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
    pinta: () => pinta(), cabecera, toque,
    // Accesos de una fecha del Calendario: lo adjunto y el mapa solo salen si existen.
    accesos: o => adj(o) + pin(o) + `<button class="pin edi" data-form="fecha" data-id="${esc(o.id)}" aria-label="Editar ${esc(o.n)}">${ic('edi')}</button>`,
    abre(id) { if (!S.viajes.has(id)) return; U.v = id; U.tab = 'res'; U.dia = ''; U.q = 'Todo'; pinta(true); },
    atras() { if (!V()) return false; U.v = null; pinta(true); return true; },
    cierra() { U.v = null; if (visor.open) visor.close(); if (hoja.open) hoja.close(); },
  };
}
