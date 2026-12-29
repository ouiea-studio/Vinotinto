// Buscador de sitios con datos de OpenStreetMap, sin clave ni cuenta.
// - Photon sugiere mientras se escribe. Es un servicio público para pocas consultas: se espera
//   a que la persona pare de escribir y se recuerda lo ya buscado.
// - Nominatim es el respaldo y solo se usa cuando la persona toca "Buscar": sus reglas
//   prohíben las sugerencias automáticas y piden máximo una consulta por segundo.
const PHOTON = 'https://photon.komoot.io/api/', NOMINATIM = 'https://nominatim.openstreetmap.org/search';
const ya = new Map();
let pausa = 0, ultima = 0;

async function pide(url, señal) {
  const corta = new AbortController(), t = setTimeout(() => corta.abort(), 6000);
  señal?.addEventListener('abort', () => corta.abort());
  try {
    const r = await fetch(url, { signal: corta.signal });
    if (!r.ok) throw new Error('sitios ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
const junta = l => [...new Set(l.filter(Boolean))].join(', ');
const unicos = l => { const v = new Set(); return l.filter(x => { const k = x.sn + x.dir; if (!x.sn || !Number.isFinite(x.slat) || v.has(k)) return false; v.add(k); return true; }).slice(0, 5); };

// cerca: {lat, lon} de la ciudad del viaje. Devuelve [{sn: nombre, dir: dirección, slat, slon}]
export async function sugiere(texto, cerca, señal) {
  const k = texto.toLowerCase() + '|' + (cerca?.lat ?? '');
  if (ya.has(k)) return ya.get(k);
  if (Date.now() < pausa) throw new Error('en pausa');
  const q = new URLSearchParams({ q: texto, limit: 6, ...(cerca?.lat != null ? { lat: cerca.lat, lon: cerca.lon } : {}) });
  let j;
  try { j = await pide(PHOTON + '?' + q, señal); } catch (e) { if (!señal?.aborted) pausa = Date.now() + 5 * 6e4; throw e; }
  const l = unicos((j.features || []).map(({ properties: p, geometry: g }) => ({
    sn: p.name || '', dir: junta([[p.street, p.housenumber].filter(Boolean).join(' '), p.city || p.district || p.county, p.state, p.country]), slon: g.coordinates[0], slat: g.coordinates[1],
  })));
  ya.set(k, l); return l;
}

export async function busca(texto, cerca) {
  const espera = ultima + 1100 - Date.now();
  if (espera > 0) await new Promise(r => setTimeout(r, espera));
  ultima = Date.now();
  const a = cerca?.lat != null ? { viewbox: [cerca.lon - 0.5, cerca.lat + 0.5, cerca.lon + 0.5, cerca.lat - 0.5].join() } : {};
  const j = await pide(NOMINATIM + '?' + new URLSearchParams({ format: 'jsonv2', addressdetails: 1, 'accept-language': 'es', limit: 6, q: texto, ...a }));
  return unicos(j.map(x => { const d = x.address || {}; return {
    sn: x.name || x.display_name.split(',')[0], dir: junta([[d.road, d.house_number].filter(Boolean).join(' '), d.city || d.town || d.village || d.suburb, d.state, d.country]), slat: +x.lat, slon: +x.lon,
  }; }));
}
