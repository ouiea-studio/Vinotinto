// Vinotinto → Google Calendar.
// Este código vive en script.google.com, en la cuenta de Google dueña del calendario.
// La app avisa cuando cambia un viaje o una fecha; aquí se leen los datos y se pone al día el calendario.
// No guarda contraseñas: usa el permiso temporal de quien tiene la app abierta, y las reglas
// de Firestore deciden si esa persona puede leer la casa.

const PROYECTO = 'vinotinto-a8523';
const NOMBRE = 'Vinotinto';
const ZONA = 'America/Bogota';

// Se ejecuta una sola vez, a mano: pide los permisos y crea el calendario.
function preparar() {
  const cal = calendario_();
  UrlFetchApp.fetch('https://firestore.googleapis.com/', { muteHttpExceptions: true });
  Logger.log('Listo. El calendario "' + cal.getName() + '" ya existe en tu cuenta.');
}

function doGet() { return responde_({ ok: true, vinotinto: 1 }); }

function doPost(e) {
  const llave = LockService.getScriptLock();
  try {
    const t = JSON.parse(e.postData.contents).t;
    if (!t) throw new Error('sin permiso');
    llave.waitLock(60000);
    // Si la lectura falla, se detiene aquí y el calendario queda como estaba.
    const quiero = eventos_(lee_('viajes', t), lee_('fechas', t));
    return responde_(Object.assign({ ok: true }, alDia_(quiero)));
  } catch (err) {
    return responde_({ ok: false, error: String(err.message || err) });
  } finally {
    llave.releaseLock();
  }
}

function responde_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Leer la casa ---------- */
function lee_(coleccion, t) {
  const base = 'https://firestore.googleapis.com/v1/projects/' + PROYECTO + '/databases/(default)/documents/' + coleccion + '?pageSize=300';
  const filas = [];
  let pagina = '';
  do {
    const r = UrlFetchApp.fetch(base + (pagina ? '&pageToken=' + encodeURIComponent(pagina) : ''),
      { headers: { Authorization: 'Bearer ' + t }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('no se pudo leer ' + coleccion + ' (' + r.getResponseCode() + ')');
    const x = JSON.parse(r.getContentText());
    (x.documents || []).forEach(d => {
      const o = { id: d.name.split('/').pop() };
      Object.keys(d.fields || {}).forEach(k => {
        const v = d.fields[k];
        o[k] = 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue : undefined;
      });
      filas.push(o);
    });
    pagina = x.nextPageToken || '';
  } while (pagina);
  return filas;
}

/* ---------- Lo que debería haber en el calendario ---------- */
const FECHA = /^\d{4}-\d\d-\d\d$/;

function eventos_(viajes, fechas) {
  const r = {};
  viajes.forEach(v => {
    const ok = FECHA.test(v.f || '');
    r['v:' + v.id] = ok ? { n: 'Viaje: ' + v.n, f: v.f, fin: FECHA.test(v.fin || '') && v.fin >= v.f ? v.fin : v.f, h: '', rep: '', lug: v.lug || '', q: '' } : null;
  });
  fechas.forEach(o => {
    const ok = FECHA.test(o.f || '');
    const rep = o.rep || (o.anual ? 'anio' : '');
    r['f:' + o.id] = ok ? { n: o.n, f: o.f, fin: o.f, h: /^\d\d:\d\d$/.test(o.h || '') ? o.h : '', rep: rep, lug: '', q: o.q && o.q !== 'Ambos' ? o.q : 'Los dos' } : null;
  });
  return r;
}

/* ---------- Comparar y cambiar solo lo necesario ---------- */
// Por cada evento creado se guarda su id de Google y una copia de lo que decía.
// Solo se tocan esos eventos; lo que ustedes agreguen a mano en Google no se cambia.
function alDia_(quiero) {
  const cal = calendario_(), mem = PropertiesService.getScriptProperties(), guardado = mem.getProperties();
  const hoy = Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd');
  const n = { nuevos: 0, cambiados: 0, borrados: 0 };
  Object.keys(guardado).filter(k => /^[vf]:/.test(k) && !quiero[k]).forEach(k => {
    quita_(cal, JSON.parse(guardado[k]).id);
    mem.deleteProperty(k);
    n.borrados++;
  });
  Object.keys(quiero).filter(k => quiero[k]).forEach(k => {
    const x = quiero[k], firma = JSON.stringify(x), antes = guardado[k] && JSON.parse(guardado[k]);
    if (antes && antes.x === firma) return;
    if (!antes && !x.rep && x.fin < hoy) return; // lo que ya pasó no se copia
    if (antes) quita_(cal, antes.id);
    mem.setProperty(k, JSON.stringify({ id: crea_(cal, x).getId(), x: firma }));
    if (antes) n.cambiados++; else n.nuevos++;
  });
  return n;
}

function calendario_() {
  const mem = PropertiesService.getScriptProperties(), id = mem.getProperty('calendario');
  const ya = id && CalendarApp.getCalendarById(id);
  if (ya) return ya;
  if (id) throw new Error('el calendario Vinotinto ya no existe en Google');
  const cal = CalendarApp.getOwnedCalendarsByName(NOMBRE)[0] || CalendarApp.createCalendar(NOMBRE, { timeZone: ZONA });
  mem.setProperty('calendario', cal.getId());
  return cal;
}

function quita_(cal, id) {
  let serie = null;
  try { serie = cal.getEventSeriesById(id); } catch (e) { /* lo borraron en Google */ }
  if (!serie) return;
  try { serie.deleteEventSeries(); } catch (e) {
    if (!/not exist|no existe|already been deleted|ya se (ha )?(borr|elimin)/i.test(String(e))) throw e;
  }
}

// Mediodía: así el día no se corre aunque el proyecto esté en otra zona horaria.
function dia_(f, mas) {
  const p = f.split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2] + (mas || 0), 12);
}

function crea_(cal, x) {
  const op = { description: 'Vinotinto' + (x.q ? ' · ' + x.q : '') + '. Se cambia en la app.', location: x.lug };
  const regla = { semana: 'addWeeklyRule', mes: 'addMonthlyRule', anio: 'addYearlyRule' }[x.rep];
  const rec = regla && CalendarApp.newRecurrence()[regla]();
  let ev;
  if (x.h) {
    const ini = new Date(x.f + 'T' + x.h + ':00-05:00'), fin = new Date(ini.getTime() + 36e5);
    ev = regla ? cal.createEventSeries(x.n, ini, fin, rec, op) : cal.createEvent(x.n, ini, fin, op);
  } else if (regla) ev = cal.createAllDayEventSeries(x.n, dia_(x.f), rec, op);
  else ev = cal.createAllDayEvent(x.n, dia_(x.f), dia_(x.fin, 1), op);
  ev.removeAllReminders();
  ev.addPopupReminder(x.h ? 60 : 900); // una hora antes, o a las 9 a. m. del día anterior
  return ev;
}
