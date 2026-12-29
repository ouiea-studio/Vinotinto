// Tiempo en carro entre dos ciudades con el servicio público de rutas de OpenStreetMap (FOSSGIS, OSRM).
// Sin clave. Sus reglas: máximo una consulta por segundo y uso ligero, por eso se recuerda lo ya calculado.
// Solo se envían las coordenadas de las dos ciudades. El tiempo no incluye tráfico ni paradas.
const BASE = 'https://routing.openstreetmap.de/routed-car/route/v1/driving/';
const ya = new Map(); let cola = Promise.resolve(), ultima = 0;
export const claveRuta = (a, b) => [a.lon, a.lat, b.lon, b.lat].map(n => (+n).toFixed(3)).join();

// Devuelve { min, km, k } o { nada: true, k } si no se puede llegar por carretera.
export function manejo(a, b) {
  const k = claveRuta(a, b);
  if (ya.has(k)) return Promise.resolve(ya.get(k));
  const p = cola.then(async () => {
    if (ya.has(k)) return ya.get(k);
    const e = ultima + 1100 - Date.now(); if (e > 0) await new Promise(r => setTimeout(r, e));
    ultima = Date.now();
    const corta = new AbortController(), t = setTimeout(() => corta.abort(), 9000);
    try {
      const j = await (await fetch(`${BASE}${+a.lon},${+a.lat};${+b.lon},${+b.lat}?overview=false`, { signal: corta.signal })).json();
      let r;
      if (j.code === 'Ok') r = { min: Math.max(5, Math.round(j.routes[0].duration / 300) * 5), km: Math.round(j.routes[0].distance / 1000), k };
      else if (j.code === 'NoRoute') r = { nada: true, k };
      else throw new Error('ruta ' + j.code);
      ya.set(k, r); return r;
    } finally { clearTimeout(t); }
  });
  cola = p.catch(() => {}); return p;
}
export const textoRuta = r => (r.nada ? 'No hay ruta por carretera.' : `Cerca de ${[Math.floor(r.min / 60) && Math.floor(r.min / 60) + ' h', r.min % 60 && r.min % 60 + ' min'].filter(Boolean).join(' ')} · ${r.km} km`);
