// Viajes y fechas hacia Google Calendar: la app real contra los emuladores de Firebase,
// y google/Codigo.gs ejecutado aquí con un calendario simulado. No toca ningún calendario de verdad.
// Antes: emuladores en 9099 y 8080 (reglas con a@test.co y b@test.co) y playwright-core en /tmp/emu.
import { createRequire } from 'module'; import { execFileSync } from 'child_process'; import http from 'http'; import fs from 'fs'; import path from 'path'; import vm from 'vm';
const { chromium, devices } = createRequire('/tmp/emu/')('playwright-core');
const RAIZ = path.resolve(import.meta.dirname, '..'), ok = (n, c, x = '') => { console.log(c ? 'OK  ' : 'FAIL', n, c ? '' : x); if (!c) process.exitCode = 1; };
const FS = 'http://127.0.0.1:8080', DOCS = '/v1/projects/demo-vinotinto/databases/(default)/documents/';
const D = n => { const d = new Date(Date.now() + n * 864e5); return d.toLocaleDateString('sv'); };

/* ---------- Google simulado ---------- */
const props = {}, evs = new Map(); let nid = 0, cals = [], posts = 0, falla = false, creados = 0;
const crea = (tipo, n, ini, fin, rec, op) => { const id = 'g' + ++nid, e = { id, tipo, n, ini, fin, rec, op, rem: [] }; creados++; evs.set(id, e); return { getId: () => id, removeAllReminders() { e.rem = []; }, addPopupReminder(m) { e.rem.push(m); } }; };
const cal = { getId: () => 'cal1', getName: () => 'Vinotinto',
  createEvent: (n, i, f, o) => crea('hora', n, i, f, '', o), createAllDayEvent: (n, i, f, o) => crea('dia', n, i, f, '', o),
  createEventSeries: (n, i, f, r, o) => crea('hora', n, i, f, r, o), createAllDayEventSeries: (n, i, r, o) => crea('dia', n, i, null, r, o),
  getEventSeriesById: id => evs.has(id) ? { deleteEventSeries: () => evs.delete(id) } : null };
const ctx = vm.createContext({ JSON, Date, Object, String, Error, Number, encodeURIComponent,
  Logger: { log() {} }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  Utilities: { formatDate: () => D(0) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; }, getProperties: () => ({ ...props }), deleteProperty: k => { delete props[k]; } }) },
  CalendarApp: { getCalendarById: id => cals.find(c => c.getId() === id) || null, getOwnedCalendarsByName: () => cals, createCalendar: () => { cals = [cal]; return cal; }, newRecurrence: () => ({ addWeeklyRule: () => 'semana', addMonthlyRule: () => 'mes', addYearlyRule: () => 'anio' }) },
  ContentService: { MimeType: { JSON: 1 }, createTextOutput: t => ({ setMimeType: () => t }) },
  UrlFetchApp: { fetch: (u, o = {}) => { const s = execFileSync('curl', ['-s', '--noproxy', '127.0.0.1', '-w', '\n%{http_code}', '-H', 'Authorization: ' + (o.headers?.Authorization || ''), u.replace('https://firestore.googleapis.com', FS)]).toString(), i = s.lastIndexOf('\n'); return { getResponseCode: () => +s.slice(i + 1), getContentText: () => s.slice(0, i) }; } } });
vm.runInContext(fs.readFileSync(RAIZ + '/google/Codigo.gs', 'utf8').replace("'vinotinto-a8523'", "'demo-vinotinto'"), ctx);
ctx.preparar(); ok('crea el calendario una vez', cals.length === 1); ctx.preparar(); ok('repetir preparar no crea otro', cals.length === 1 && props.calendario === 'cal1');

/* ---------- Servidores: la app y el script, que como Google responde con una redirección ---------- */
let resp = '';
const g = http.createServer(async (q, r) => {
  const h = { 'access-control-allow-origin': '*' };
  if (q.method === 'OPTIONS') { r.writeHead(405); return r.end(); }
  if (q.url === '/eco') { r.writeHead(200, { ...h, 'content-type': 'application/json' }); return r.end(resp); }
  let b = ''; for await (const c of q) b += c; posts++;
  if (falla) { r.writeHead(500); return r.end(); }
  resp = ctx.doPost({ postData: { contents: b } }); r.writeHead(302, { ...h, location: '/eco' }); r.end();
}).listen(5006, '127.0.0.1');
const TIPOS = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
const w = http.createServer((q, r) => {
  let p = new URL(q.url, 'http://x').pathname; if (p === '/') p = '/index.html';
  if (p === '/config.js') { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end("export const firebaseConfig={apiKey:'demo',projectId:'demo-vinotinto',appId:'x',emulador:true};export const googleCalendar='http://127.0.0.1:5006/exec';"); }
  try { const d = fs.readFileSync(RAIZ + p); r.writeHead(200, { 'content-type': TIPOS[path.extname(p)] || 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); }
}).listen(5005, '127.0.0.1');

/* ---------- Datos y teléfonos ---------- */
await fetch(FS + '/emulator/v1/projects/demo-vinotinto/databases/(default)/documents', { method: 'DELETE' });
const signUp = async e => (await (await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:' + e[0] + '?key=demo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: e[1], password: 'prueba123', returnSecureToken: true }) })).json()).idToken;
for (const e of ['a@test.co', 'b@test.co', 'c@test.co']) await signUp(['signUp', e]);
const val = o => ({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v }])) });
const pon = (c, id, o) => fetch(FS + DOCS + c + '/' + id, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'content-type': 'application/json' }, body: JSON.stringify(val(o)) });
await pon('viajes', 'mex', { n: 'Mexico', f: D(4), at: 1 });
await pon('fechas', 'nav', { n: 'Pasada', f: D(-3), h: '16:26', q: 'Ambos', at: 1 });
await pon('fechas', 'cum', { n: 'Cumple', f: '1990-03-05', anual: true, q: 'LD', at: 1 });
await pon('fechas', 'cita', { n: 'Cita', f: D(10), h: '15:30', q: 'JS', rep: '', at: 1 });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-proxy-server'] }), errs = [];
const mk = async e => {
  const c = await b.newContext({ ...devices['iPhone 13'], timezoneId: 'America/Bogota', serviceWorkers: 'block' }), p = await c.newPage(); p.on('pageerror', x => errs.push(x.message));
  await p.route(/open-meteo|fonts\./, r => r.abort()); await p.goto('http://127.0.0.1:5005/'); await p.fill('#lCorreo', e); await p.fill('#lClave', 'prueba123'); await p.click('#lOk'); await p.waitForSelector('#login[hidden]', { state: 'attached' }); return p;
};
const hasta = async f => { for (let i = 0; i < 60; i++) { if (f()) return true; await new Promise(r => setTimeout(r, 150)); } return false; };
const uno = n => [...evs.values()].filter(e => e.n === n), dia = d => d.toLocaleDateString('sv');
const estado = () => JSON.stringify([...evs.values()].map(e => [e.n, dia(e.ini), e.fin && dia(e.fin), e.rec]));

const A = await mk('a@test.co');
ok('al abrir pasa lo que ya existía', await hasta(() => evs.size === 3), estado());
const m = uno('Viaje: Mexico')[0]; ok('viaje sin regreso: un día', m && m.tipo === 'dia' && dia(m.ini) === D(4) && dia(m.fin) === D(5), estado());
ok('lo pasado no se copia', !uno('Pasada').length); ok('cumpleaños cada año', uno('Cumple')[0]?.rec === 'anio');
const c = uno('Cita')[0]; ok('cita a la hora de Bogotá', c && c.ini.toISOString() === new Date(D(10) + 'T15:30:00-05:00').toISOString() && c.rem[0] === 60);

await A.goto('http://127.0.0.1:5005/#viajes'); await A.click('[data-form=viajes]'); await A.fill('#vf-lug', 'Villa de Leyva'); await A.fill('#vf-f', D(20)); await A.fill('#vf-fin', D(23)); await A.click('#vF .n');
ok('viaje nuevo llega solo', await hasta(() => uno('Viaje: Villa de Leyva').length === 1), estado());
let v = uno('Viaje: Villa de Leyva')[0]; ok('incluye el día de regreso', dia(v.ini) === D(20) && dia(v.fin) === D(24), estado()); ok('lleva el lugar', v.op.location === 'Villa de Leyva');
await A.click('.meta button'); await A.fill('#vf-fin', D(25)); await A.click('#vF .n');
ok('cambio de fechas: un solo evento', await hasta(() => uno('Viaje: Villa de Leyva').length === 1 && dia(uno('Viaje: Villa de Leyva')[0].fin) === D(26)), estado());

const B = await mk('b@test.co'); await new Promise(r => setTimeout(r, 2500)); ok('el segundo teléfono no duplica', evs.size === 4, estado());
const antes = creados, p0 = posts; await pon('viajes', 'mex', { n: 'Mexico', f: D(4), at: 1, clima: 'caliente' }); await new Promise(r => setTimeout(r, 2000)); ok('el clima no reescribe nada', posts === p0 && creados === antes);

falla = true; await A.goto('http://127.0.0.1:5005/#notas'); await A.fill('#fNombre', 'Concierto'); await A.fill('#fDia', D(12)); await A.click('#fFecha .go'); await new Promise(r => setTimeout(r, 2500)); ok('con Google caído, la app guarda igual', /Concierto/.test(await A.textContent('#fechas')) && !uno('Concierto').length);
falla = false; await A.click('#icsTodo'); ok('el botón lo pone al día', await hasta(() => uno('Concierto').length === 1), estado()); ok('mensaje', await A.waitForFunction(() => /al día/.test(document.getElementById('tMsg').textContent), null, { timeout: 5000 }).then(() => true, () => false)); await A.screenshot({ path: '/tmp/google-notas.png' });

evs.delete(uno('Cita')[0].id); // alguien lo borró a mano en Google
await A.click('#fechas .row:has-text("Cita") .edi'); await A.click('#vDel'); await A.goto('http://127.0.0.1:5005/#viajes'); await A.reload(); await A.click('#viajeLista .viaje:has-text("Villa")'); await A.click('.meta button'); await A.click('#vDel'); await A.click('#vDel');
ok('borrar el viaje lo quita de Google', await hasta(() => !uno('Viaje: Villa de Leyva').length && !Object.keys(props).includes('f:cita')), estado());
await A.click('#tUndo'); ok('deshacer lo devuelve', await hasta(() => uno('Viaje: Villa de Leyva').length === 1), estado());

// Viaje viejo sin regreso: al ponérselo, el evento se alarga. Y una fecha borrada en la app sale de Google.
await A.click('#aSala').catch(() => {}); if (!await A.isVisible('#viajeLista')) await A.goto('http://127.0.0.1:5005/#viajes');
await A.click('#viajeLista .viaje:has-text("Mexico")'); await A.click('.meta button'); await A.fill('#vf-fin', D(11)); await A.click('#vF .n');
ok('al poner el regreso, el evento cubre todo el viaje', await hasta(() => uno('Viaje: Mexico').length === 1 && dia(uno('Viaje: Mexico')[0].ini) === D(4) && dia(uno('Viaje: Mexico')[0].fin) === D(12)), estado());
await A.goto('http://127.0.0.1:5005/#notas'); for (const x of ['Concierto', 'Cumple']) { await A.click(`#fechas .row:has-text("${x}") .edi`); await A.click('#vDel'); ok('borrar ' + x + ' lo quita de Google', await hasta(() => !uno(x).length), estado()); }

const n = evs.size, mal = t => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ t }) } })).ok;
ok('otra cuenta no puede', !mal(await signUp(['signInWithPassword', 'c@test.co'])) && evs.size === n); ok('sin permiso no puede', !mal('') && !mal('x.y.z') && evs.size === n);
ok('sin errores en la app', !errs.length, errs.join());
await b.close(); g.close(); w.close(); process.exit();
