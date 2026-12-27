// Avisa a Google Calendar cuando cambian los viajes o las fechas.
// El trabajo lo hace google/Codigo.gs, que vive en la cuenta de Google de la casa.
import { googleCalendar } from './config.js';

const VIAJE = ['id', 'n', 'f', 'fin', 'lug'], FECHA = ['id', 'n', 'f', 'h', 'q', 'rep', 'anual'];
const toma = (l, k) => l.map(o => k.map(c => o[c] ?? '')).sort((a, b) => (a[0] < b[0] ? -1 : 1));

export const hayGoogle = !!googleCalendar;

export function iniciaGoogle(token) {
  let ultima = ''; // por si el teléfono no deja guardar
  const lee = () => { try { return localStorage.getItem('casa-google') || ultima; } catch (e) { return ultima; } };
  const deja = f => { ultima = f; try { localStorage.setItem('casa-google', f); } catch (e) {} };
  const listo = {}; // lo que el servidor ya confirmó, por colección
  let t = 0, enviando = null, vivo = true;

  const firma = () => listo.viajes && listo.fechas ? JSON.stringify([googleCalendar, toma(listo.viajes, VIAJE), toma(listo.fechas, FECHA)]) : '';

  async function envia() {
    const f = firma(); if (!f || !vivo) return false;
    try {
      // text/plain evita la consulta previa del navegador, que Apps Script no responde.
      const r = await fetch(googleCalendar, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ t: await token() }) });
      if (!(await r.json()).ok) return false;
      deja(f); return true;
    } catch (e) { return false; } // sin señal o con error: se intenta de nuevo en el próximo cambio o al abrir
  }
  function manda() {
    clearTimeout(t);
    return enviando ||= envia().finally(() => { enviando = null; }).then(ok => { if (ok) revisa(); return ok; });
  }
  function revisa() {
    if (!hayGoogle || !vivo) return;
    const f = firma(); if (!f || f === lee()) return;
    clearTimeout(t); t = setTimeout(manda, 1000);
  }
  const vuelve = () => { if (!document.hidden) revisa(); };
  document.addEventListener('visibilitychange', vuelve); addEventListener('online', vuelve);

  return {
    datos(col, docs, porConfirmar) {
      if (porConfirmar || !(col === 'viajes' || col === 'fechas')) return;
      listo[col] = docs; revisa();
    },
    ahora: manda,
    para() { vivo = false; clearTimeout(t); document.removeEventListener('visibilitychange', vuelve); removeEventListener('online', vuelve); },
  };
}
