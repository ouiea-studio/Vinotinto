// Lugares y clima con Open-Meteo (gratis para uso personal, sin clave).
// Solo se envían el nombre de la ciudad, sus coordenadas y las fechas.
const BASE = {
  lugar: 'https://geocoding-api.open-meteo.com/v1/search',
  pronostico: 'https://api.open-meteo.com/v1/forecast',
  historia: 'https://archive-api.open-meteo.com/v1/archive',
};
const DIAS_PRONOSTICO = 15; // hoy + 15 = los 16 días que entrega el servicio
const ANIOS = 5;

const aFecha = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const aTexto = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const suma = (s, n) => { const d = aFecha(s); d.setDate(d.getDate() + n); return aTexto(d); };
export const dif = (a, b) => Math.round((aFecha(b) - aFecha(a)) / 864e5);
const hoy = () => aTexto(new Date());
const menor = (a, b) => (a < b ? a : b);
const mayor = (a, b) => (a > b ? a : b);

async function pide(base, params, señal) {
  const corta = new AbortController();
  const t = setTimeout(() => corta.abort(), 10000);
  señal?.addEventListener('abort', () => corta.abort());
  try {
    const r = await fetch(base + '?' + new URLSearchParams(params), { signal: corta.signal });
    if (!r.ok) throw new Error('Open-Meteo ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

export async function buscaLugar(texto, señal) {
  const j = await pide(BASE.lugar, { name: texto, count: 5, language: 'es' }, señal);
  return (j.results || []).map(r => ({
    lug: r.name, pais: r.country || '', zona: r.admin1 && r.admin1 !== r.name ? r.admin1 : '', lat: r.latitude, lon: r.longitude,
  }));
}

const DIARIO = 'temperature_2m_max,temperature_2m_min';
const filas = j => (j.daily?.time || []).map((f, i) => ({
  f, min: j.daily.temperature_2m_min[i], max: j.daily.temperature_2m_max[i], ll: j.daily.precipitation_probability_max?.[i],
})).filter(x => Number.isFinite(x.min) && Number.isFinite(x.max));
const prom = a => Math.round(a.reduce((s, x) => s + x, 0) / a.length);

const otroAnio = (s, n) => { const [y, m, d] = s.split('-').map(Number); return aTexto(new Date(y - n, m - 1, Math.min(d, new Date(y - n, m, 0).getDate()))); };

export const hayPronostico = ini => dif(hoy(), ini) <= DIAS_PRONOSTICO;

// Devuelve {tipo:'pronostico'|'habitual', min, max, d:{fecha:[min,max,lluvia]}, at}
export async function clima({ lat, lon }, ini, fin) {
  const lugar = { latitude: lat, longitude: lon, timezone: 'auto' };
  if (hayPronostico(ini)) {
    const a = mayor(ini, hoy()), b = menor(fin, suma(hoy(), DIAS_PRONOSTICO));
    if (a <= b) {
      // Si el pronóstico falla, seguimos con el clima habitual.
      const x = await pide(BASE.pronostico, { ...lugar, daily: DIARIO + ',precipitation_probability_max', start_date: a, end_date: b }).then(filas, () => []);
      if (x.length) return {
        tipo: 'pronostico', min: prom(x.map(d => d.min)), max: prom(x.map(d => d.max)), at: Date.now(),
        d: Object.fromEntries(x.map(d => [d.f, [Math.round(d.min), Math.round(d.max), d.ll ?? 0]])),
      };
    }
  }
  const hasta = menor(fin, suma(ini, 30));
  const res = await Promise.allSettled(Array.from({ length: ANIOS }, (_, i) =>
    pide(BASE.historia, { ...lugar, daily: DIARIO, start_date: otroAnio(ini, i + 1), end_date: otroAnio(hasta, i + 1) })));
  if (res.filter(r => r.status === 'fulfilled').length < 3) throw new Error('muy pocos años para promediar');
  const x = res.flatMap(r => (r.status === 'fulfilled' ? filas(r.value) : []));
  if (!x.length) throw new Error('sin datos de clima');
  return { tipo: 'habitual', min: prom(x.map(d => d.min)), max: prom(x.map(d => d.max)), d: {}, at: Date.now() };
}

// Promedio entre mínima y máxima: un lugar de días calientes y noches frías pide chaqueta liviana.
export const tipoClima = ({ min, max }) => { const m = (min + max) / 2; return m < 12 ? 'frio' : m < 23 ? 'intermedio' : 'caliente'; };
