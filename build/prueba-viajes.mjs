// Viajes de punta a punta contra los emuladores (mismas rutas que prueba.mjs).
// El clima habitual y las ciudades van al servicio real; el pronóstico se simula.
import { createRequire } from 'module'; import { execFileSync } from 'child_process'; import fs from 'fs';
const { chromium, devices } = createRequire('/tmp/emu/')('playwright-core');
const U = 'http://127.0.0.1:5005/', ok = (n, c, x = '') => console.log(c ? 'OK  ' : 'FAIL', n, x);
const auth = 'http://127.0.0.1:9099', fsu = 'http://127.0.0.1:8080';
await fetch(fsu + '/emulator/v1/projects/demo-vinotinto/databases/(default)/documents', { method: 'DELETE' });
for (const e of ['a@test.co', 'b@test.co']) await fetch(auth + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: e, password: 'prueba123' }) });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-proxy-server'] }), errs = [];
const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
let sinServicio = false, photon = 0, photonCae = false; const pedidos = [];
const mk = async (e, dev = 'iPhone 13') => {
  const c = await b.newContext({ ...devices[dev], permissions: ['clipboard-write', 'clipboard-read'], serviceWorkers: 'block' }); const p = await c.newPage();
  p.on('pageerror', x => errs.push(x.message));
  await p.route(/open-meteo\.com/, r => {
    const u = r.request().url(); pedidos.push(u); if (sinServicio) return r.abort();
    if (u.includes('/v1/forecast')) { const q = new URL(u).searchParams, t = []; for (let i = -1; i < 20; i++) if (D(i) >= q.get('start_date') && D(i) <= q.get('end_date')) t.push(D(i)); return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { daily: { time: t, temperature_2m_max: t.map(() => 30.4), temperature_2m_min: t.map(() => 20.6), precipitation_probability_max: t.map(() => 80) } } }); }
    try {
      let j = JSON.parse(execFileSync('curl', ['-sS', '-m', '20', u]));
      // Si el servicio real negó la consulta por límite diario, se simula el clima habitual.
      if (j.error && u.includes('archive')) { console.log('     (clima habitual simulado: ' + j.reason + ')'); const q = new URL(u).searchParams; j = { daily: { time: [q.get('start_date')], temperature_2m_max: [30], temperature_2m_min: [11] } }; }
      r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: j }); } catch { r.abort(); }
  });
  // Photon se simula (no responde desde el contenedor); Nominatim es el real.
  await p.route(/photon\.komoot\.io/, r => { photon++; pedidos.push(r.request().url()); return photonCae ? r.abort() : r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { features: [{ properties: { name: 'Contramar', street: 'Calle Durango', housenumber: '200', city: 'Ciudad de México', state: 'Ciudad de México', country: 'México' }, geometry: { type: 'Point', coordinates: [-99.1672259, 19.419611] } }] } }); });
  await p.route(/routing\.openstreetmap/, r => { const u = r.request().url(); pedidos.push(u); try { r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: execFileSync('curl', ['-sS', '-m', '15', '-A', 'Vinotinto/1.0', u]) }); } catch { r.abort(); } });
  await p.route(/nominatim/, r => { const u = r.request().url(); pedidos.push(u); r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: execFileSync('curl', ['-sS', '-m', '15', '-A', 'Vinotinto/1.0', '-H', 'Referer: https://ouiea-studio.github.io/', u]) }); });
  await p.goto(U); await p.waitForSelector('#login:not([hidden])'); await p.fill('#lCorreo', e); await p.fill('#lClave', 'prueba123'); await p.click('#lOk'); await p.waitForSelector('#login[hidden]', { state: 'attached' }); return p;
};
const foto = (p, n) => p.screenshot({ path: `/tmp/t/v${n}.png` }), tx = (p, s) => p.textContent(s), W = (p, t = 700) => p.waitForTimeout(t);
const tab = (p, t) => p.click(`#vBar [data-tab=${t}]`);
const A = await mk('a@test.co');
await A.waitForSelector('#dlgImp[open]'); await A.setInputFiles('#impFile', '/tmp/data/vinotinto-datos.json'); await A.waitForSelector('#dlgImp:not([open])', { state: 'attached' });
const B = await mk('b@test.co');
for (const p of [A, B]) await p.goto(U + '#viajes'); await W(A, 1200);
// Viaje que ya existía
ok('viaje viejo en la lista', await A.locator('#viajeLista .viaje').count() === 1); await foto(A, 1);
await A.click('#viajeLista .viaje'); await foto(A, 2); await tab(A, 'mal');
ok('maleta vieja completa', await A.locator('#viajeDet .chk').count() === 21, await tx(A, '#viajeDet h2')); await foto(A, 3);
await tab(A, 'plan'); await tab(A, 'rsv'); ok('viejo sin errores', !errs.length);
await A.click('.meta button'); ok('viejo: pide clima a mano', await A.isVisible('#vf-clima'));
await A.fill('#vf-fin', await A.evaluate(() => { const v = document.getElementById('vf-f').value.split('-').map(Number); const d = new Date(v[0], v[1] - 1, v[2] + 4); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }));
await A.click('#vF .n'); await W(A); ok('viejo: conserva maleta y nombre', (await tab(A, 'mal'), await A.locator('#viajeDet .chk').count()) === 21);
await A.click('#aSala'); ok('volver a la lista', await A.isVisible('#viajeLista') && !await A.isVisible('#vBar'));
// Viaje nuevo, lejos: clima habitual real
await A.click('[data-form=viajes]'); await A.locator('#vf-lug').pressSequentially('oaxac', { delay: 30 }); await A.waitForSelector('#vSug button', { timeout: 9000 }); await foto(A, 4);
await A.tap('#vSug button >> nth=0'); await A.fill('#vf-f', D(60)); await A.fill('#vf-fin', D(65)); await A.waitForFunction(() => /habitual/.test(document.getElementById('vTmp').textContent), null, { timeout: 30000 });
ok('clima habitual', true, await tx(A, '#vTmp')); await foto(A, 5); await A.click('#vF .n'); await W(A, 1500);
ok('abre el viaje', (await tx(A, '#secT')).startsWith('Oaxaca'), await tx(A, '.meta')); await foto(A, 6);
await tab(A, 'mal'); const n0 = await A.locator('#viajeDet .chk').count(); ok('maleta genérica', n0 >= 22 && !(await tx(A, '#viajeDet')).includes('×'), n0); await foto(A, 7);
await A.click('[data-completa]'); await W(A); ok('completar no duplica', await A.locator('#viajeDet .chk').count() === n0);
// Reserva una sola vez
await A.click('[data-mas]'); await A.click('#vHoja [data-sec=tr]'); ok('+ Transporte abre el viaje', (await tx(A, '#vhT')) === 'Editar viaje'); await A.click('.tipos.dos label >> nth=0'); await foto(A, 8); const v1 = A.locator('#vVuelos .tarj').nth(0);
await v1.locator('.pega summary').click(); await v1.locator('[data-c=n]').fill('Vuelo <b>de ida</b>'); await v1.locator('[data-c=h]').fill('07:40'); await v1.locator('[data-c=cod]').fill('PRUEBA1'); await v1.locator('[data-c=lugar]').fill('Aeropuerto'); await v1.locator('[data-c=url]').fill('https://example.com/x'); await A.click('#vF .n'); await W(A);
await tab(A, 'rsv'); ok('en Reservas', (await tx(A, '#viajeDet')).includes('Vuelo <b>de ida</b>'));
await tab(A, 'plan'); ok('en Plan', (await tx(A, '#viajeDet .caja')).includes('PRUEBA1')); await tab(A, 'res'); ok('en Resumen', (await tx(A, '.sig')).includes('PRUEBA1')); await foto(A, 9);
await A.click('.sig .cop'); ok('copiar', await A.evaluate(() => navigator.clipboard.readText()) === 'PRUEBA1');
// Hotel, idea, pendiente, dato
await A.click('[data-mas]'); await A.click('#vHoja [data-sec=es]'); await A.fill('#vEst [data-c=n]', 'Hotel'); ok('hospedaje toma las fechas', await A.inputValue('#vEst [data-c=f]') === D(60) && await A.inputValue('#vEst [data-c=f2]') === D(65)); await A.fill('#vEst [data-c=f2]', D(63)); await A.click('#vF .n'); await W(A);
await tab(A, 'plan'); await A.click('.dias button >> nth=1'); ok('dormimos en', (await tx(A, '.duer')).includes('Hotel'));
await A.click('#viajeDet h2:last-of-type button'); await A.fill('#vf-n', 'Mirador'); await A.click('#vF .n'); await W(A); await A.click('[data-pon]'); await W(A); ok('idea pasa al día', (await tx(A, '#viajeDet .caja')).includes('Mirador')); await foto(A, 10);
await A.click('#tUndo'); await W(A); ok('deshacer idea', await A.locator('[data-pon]').count() === 1);
await tab(A, 'res'); await A.click('[data-form=pend]'); await A.fill('#vf-n', 'Regar matas'); await A.click('#vF .n'); await A.click('[data-form=mano]'); await A.fill('#vf-n', 'Dirección'); await A.fill('#vf-d', 'Calle 1'); await A.click('#vF .n'); await W(A);
// El otro teléfono
await B.click('#viajeLista .viaje:has-text("Oaxaca")'); ok('B ve todo', /Regar matas/.test(await tx(B, '#viajeDet')) && /Calle 1/.test(await tx(B, '#viajeDet')));
await B.click('#viajeDet .chk'); await W(A); ok('B marca, A lo ve', await A.locator('.fila.ok').count() === 1);
// Los datos de viaje no se cuentan como maleta en la sala
await B.click('#aSala'); await B.click('#aSala'); await W(B); ok('sala visible', await B.isVisible('#home') && !await B.isVisible('#vBar')); ok('resumen sala', !/undefined|NaN/.test(await tx(B, '#res')), (await tx(B, '#res')).replace(/\s+/g, ' ')); await B.click('#res [data-v=viajes]'); ok('panel sin reservas', !/PRUEBA|Regar/.test(await tx(B, '#pkL'))); await foto(B, 11);
// Sin señal
await A.context().setOffline(true); await A.click('[data-form=mano] >> nth=0'); await A.fill('#vf-n', 'Taxi'); await A.fill('#vf-d', '555 0100'); await A.click('#vF .n'); await W(A); ok('sin señal guarda', (await tx(A, '#viajeDet')).includes('555 0100')); await A.context().setOffline(false);
// Servicio caído: clima a mano
sinServicio = true; await A.click('#aSala'); await A.click('[data-form=viajes]'); await A.fill('#vf-lug', 'Pueblo X'); await A.waitForSelector('#vf-clima', { state: 'visible' }); await A.fill('#vf-f', D(-1)); await A.fill('#vf-fin', D(2)); await A.selectOption('#vf-clima', 'frio'); await A.click('#vF .n'); await W(A, 1500);
ok('clima a mano', (await tx(A, '.meta')).includes('Clima frío'), await tx(A, '.meta')); await tab(A, 'mal'); ok('lista de frío', (await tx(A, '#viajeDet')).includes('Abrigo')); sinServicio = false;
// En viaje, con pronóstico
await A.click('.meta button'); await A.locator('#vf-lug').fill('cartagena'); await A.waitForSelector('#vSug button', { timeout: 9000 }); await A.tap('#vSug button >> nth=0'); await A.waitForFunction(() => /Pronóstico/.test(document.getElementById('vTmp').textContent), null, { timeout: 9000 }); await A.click('#vF .n'); await W(A, 1500);
ok('pronóstico', (await tx(A, '.meta')).includes('pronóstico'), await tx(A, '.meta')); await tab(A, 'res'); ok('modo en viaje', /Hoy/.test(await tx(A, '#viajeDet')) && !/Antes de salir/.test(await tx(A, '#viajeDet'))); await foto(A, 12);
// Transporte, vuelos y Google Maps
await A.click('#aSala'); await A.click('[data-form=viajes]'); await A.fill('#vf-lug', 'Zzz'); await A.waitForSelector('#vf-clima', { state: 'visible', timeout: 9000 }); ok('sin transporte no pide vuelos', !await A.isVisible('#vVuelos .tarj'));
await A.fill('#vf-f', D(5)); await A.click('.tipos.dos label >> nth=0'); await A.fill('#vf-fin', D(30)); ok('vuelos siguen las fechas', await A.inputValue('#vVuelos .tarj >> nth=0 >> [data-c=f]') === D(5) && await A.inputValue('#vVuelos .tarj >> nth=1 >> [data-c=f]') === D(30));
await A.fill('#vVuelos .tarj >> nth=0 >> [data-c=vn]', 'avianca'); await A.click('#vF .n'); ok('número mal escrito', await A.isVisible('#vVuelos .tarj')); await A.locator('#vVuelos .tarj').nth(0).scrollIntoViewIfNeeded(); await foto(A, 15);
await A.fill('#vVuelos .tarj >> nth=0 >> [data-c=vn]', 'av 46'); await A.fill('#vVuelos .tarj >> nth=0 >> [data-c=h]', '08:10'); await A.click('#vVuelos .tarj >> nth=1 >> summary >> nth=0'); await A.fill('#vVuelos .tarj >> nth=1 >> [data-c=vn]', 'AV47'); await A.click('#vF .n'); await W(A, 1500);
const r0 = await tx(A, '#viajeDet'); ok('una semana antes pide confirmar', /Confirmar horarios/.test(r0) && /AV 46 · 08:10/.test(r0) && !/AV 47 ·/.test(r0)); ok('enlace del horario', /google\.com\/search\?q=vuelo%20AV%2046/.test(await A.getAttribute('.fila a.cop', 'href')), await A.getAttribute('.fila a.cop', 'href')); await foto(A, 16);
await A.click('[data-rev]'); await W(A); ok('horario confirmado', await A.getAttribute('[data-rev]', 'aria-pressed') === 'true'); await B.goto(U + '#viajes'); await W(B); await B.click('#viajeLista .viaje:has-text("Zzz")'); ok('B lo ve confirmado', await B.getAttribute('[data-rev]', 'aria-pressed') === 'true');
await A.click('.fila:has([data-rev]) .t'); ok('abre ese vuelo', await A.locator('#vVuelos .tarj[open]').count() === 1); await A.fill('#vVuelos .tarj[open] [data-c=h]', '09:30'); await A.click('#vF .n'); await W(A); ok('si cambia la hora, vuelve a pedir', await A.getAttribute('[data-rev]', 'aria-pressed') === 'false');
await tab(A, 'rsv'); ok('vuelos en Reservas', (await tx(A, '#viajeDet')).includes('AV 47'));
await A.click('.meta button'); ok('editar trae los vuelos', await A.inputValue('#vVuelos .tarj >> nth=0 >> [data-c=vn]') === 'AV 46'); await A.click('#vVuelos .tarj >> nth=1 >> summary >> nth=0'); await A.click('#vF .n'); await W(A); ok('editar no duplica vuelos', await A.locator('.boleta').count() === 2);
await tab(A, 'plan'); await A.click('#viajeDet h2:last-of-type button'); await A.locator('#vf-n').pressSequentially('contramar', { delay: 20 }); await A.waitForSelector('.sug button'); ok('una sola consulta al escribir', photon === 1, photon); await foto(A, 17);
await A.tap('.sug button >> nth=0'); ok('elegir llena el sitio', await A.inputValue('#vf-n') === 'Contramar' && /Durango 200/.test(await A.inputValue('#vf-lugar'))); await A.fill('#vf-n', 'Almuerzo largo'); await W(A, 800); ok('renombrar conserva el sitio', (await tx(A, '.sitio')).includes('Contramar') && !await A.locator('.sug button').count()); await A.click('#vF .n'); await W(A);
await A.click('#viajeDet button.pin'); const mp = await A.locator('#vHoja .acts a').evaluateAll(l => l.map(a => a.href)); ok('abre en los dos mapas', /google.*query=Contramar%2C%20Calle%20Durango%20200/.test(mp[0]) && /maps\.apple\.com\/search\?query=Contramar&center=19\.4196\d*,-99\.167/.test(mp[1]), mp.join(' ')); await foto(A, 18); await A.click('[data-x]');
photonCae = true; await A.click('#viajeDet h2:last-of-type button'); await A.fill('#vf-n', 'Museo Frida Kahlo Coyoacán'); await A.click('.sug .mas2'); await A.waitForSelector('.sug [data-i]', { timeout: 9000 }); ok('respaldo real con un toque', /Frida/.test(await tx(A, '.sug')), await tx(A, '.sug button >> nth=0')); await A.tap('.sug button >> nth=0'); await A.click('#vF .n'); await W(A);
await A.click('#viajeDet h2:last-of-type button'); await A.fill('#vf-n', 'Parque'); await A.fill('#vf-lugar', 'Parque México'); await A.click('#vF .n'); await W(A); await A.click('.fila:has-text("Parque") .t'); const m2 = await A.locator('#vHoja .acts a').evaluateAll(l => l.map(a => a.href)); ok('sin elegir, busca el texto', /query=Parque%20M%C3%A9xico%2C%20Zzz/.test(m2[0]) && /apple.*query=Parque%20M%C3%A9xico%2C%20Zzz/.test(m2[1]), m2.join(' '));
await A.click('#vHoja [data-form]'); await A.click('#vF .pega summary'); await A.fill('#vf-gm', 'https://malo.com/maps'); await A.click('#vF .n'); ok('enlace ajeno no entra', await A.isVisible('#vf-gm')); await A.fill('#vf-gm', 'Mira: https://maps.app.goo.gl/AbC123?g_st=ic'); await A.click('#vF .n'); await W(A); await A.click('.fila:has-text("Parque") button.pin'); ok('enlace exacto', await A.getAttribute('#vHoja .acts a', 'href') === 'https://maps.app.goo.gl/AbC123?g_st=ic'); await A.click('[data-x]');
await A.click('.meta button'); await A.click('#vVuelos .tarj >> nth=0 >> summary >> nth=0'); await A.fill('#vVuelos .tarj >> nth=0 >> [data-c=f]', D(25)); await A.click('#vF .n'); await W(A); await tab(A, 'res'); await foto(A, 19); await A.click('[data-ini]'); await W(A); ok('corrige el inicio', !await A.locator('[data-ini]').count() && /Faltan 25/.test(await tx(A, '.meta'))); await A.click('#tUndo'); await W(A); ok('deshacer inicio', await A.locator('[data-ini]').count() === 1);
await A.click('.meta button'); await A.click('.tipos.dos label >> nth=1'); ok('carro esconde vuelos', !await A.isVisible('#vVuelos .tarj')); await A.click('#vF .n'); await W(A); await A.click('[data-ruta]'); { const h = await A.locator('#vHoja .acts a').evaluateAll(l => l.map(a => a.href)); ok('ruta en carro', /maps\/dir\/\?api=1&travelmode=driving&destination=Zzz/.test(h[0]) && /apple\.com\/directions\?mode=driving&destination=Zzz/.test(h[1])); } await A.click('[data-x]'); await foto(A, 20);
await A.click('.meta button'); await A.click('#vDel'); await A.click('#vDel'); await W(A, 1500); await A.click('#viajeLista .viaje:has-text("Pueblo X")');
// Los viajes aparecen solos en el Calendario
const cal = async p => { await p.goto(U + '#notas'); await W(p, 300); return (await tx(p, '#fechas')).replace(/\s+/g, ' '); };
const c0 = await cal(B); ok('calendario: el viaje viejo y los nuevos', /Viaje: Mexico/.test(c0) && /Viaje: Oaxaca/.test(c0) && /Viaje: Pueblo XEn curso/.test(c0), c0); await foto(B, 14);
ok('sala: próxima', /Viaje/.test(await tx(B, '#res')), (await tx(B, '#res')).replace(/\s+/g, ' '));
await B.click('#fechas li:has-text("Oaxaca") .t'); await W(B, 300); ok('tocar abre el viaje', (await tx(B, '#secT')).startsWith('Oaxaca'));
await B.click('.meta button'); await B.fill('#vf-f', D(61)); await B.click('#vF .n'); await W(B, 2500); const c1 = await cal(B); ok('cambia la fecha', c1 !== c0 && /En 5 días|al/.test(c1), c1);
{ const d = B.waitForEvent('download'); await B.evaluate(() => { navigator.canShare = undefined; }); await B.click('#icsTodo'); const t = fs.readFileSync(await (await d).path(), 'utf8'), x = t.split('BEGIN:VEVENT').find(v => v.includes('Oaxaca')) || ''; ok('ics con rango', x.includes('DTSTART;VALUE=DATE:' + D(61).replace(/-/g, '')) && x.includes('DTEND;VALUE=DATE:' + D(66).replace(/-/g, ''))); }
// Eliminar y borrar viaje
await A.click('.meta button'); await A.click('#vDel'); await A.click('#vDel'); await A.waitForSelector('#tUndo', { state: 'visible' }); ok('borrar viaje', !(await tx(A, '#viajeLista')).includes('Pueblo X')); await W(B, 1500); ok('borrar lo quita del calendario', !(await tx(B, '#fechas')).includes('Pueblo X')); await A.click('#tUndo'); await W(A, 1500); ok('deshacer borrado', (await tx(A, '#viajeLista')).includes('Pueblo X'));
await A.click('#viajeLista .viaje:has-text("Pueblo X")'); await tab(A, 'mal'); ok('vuelve su maleta', await A.locator('#viajeDet .chk').count() > 20);
// Pantalla angosta, sin desbordes
for (const w of [390, 360]) { await A.setViewportSize({ width: w, height: 640 }); for (const t of ['res', 'plan', 'rsv', 'mal']) { await tab(A, t); const s = await A.evaluate(() => document.documentElement.scrollWidth); if (s > w) ok('desborde ' + w + t, false, s); } }
ok('solo ciudad, coordenadas y fechas', pedidos.every(u => !/test\.co|PRUEBA|Regar/.test(u)), pedidos.length + ' consultas');
const c = await mk('b@test.co', 'iPad Mini'); await c.goto(U + '#viajes'); await W(c); await c.click('#viajeLista .viaje:has-text("Oaxaca")'); await tab(c, 'plan'); await foto(c, 13);
for (const s of ['mercado', 'casa', 'notas']) { await A.goto(U + '#' + s); await W(A, 200); ok('sección ' + s, await A.isVisible('#v-' + s) && !await A.isVisible('#vBar')); }
console.log('errores', [...new Set(errs)]); await b.close();
