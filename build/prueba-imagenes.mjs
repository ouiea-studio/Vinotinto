// Capturas y QR en las reservas, y barra inferior de Viajes. Usa los emuladores de prueba.mjs.
// Archivos: /tmp/qr/{captura.png,foto2.jpg,mala.png}; lector: jsqr en /tmp/qr.
import { createRequire } from 'module';
const { chromium, devices } = createRequire('/tmp/emu/')('playwright-core');
const U = 'http://127.0.0.1:5005/', ok = (n, c, x = '') => console.log(c ? 'OK  ' : 'FAIL', n, x), H = 'http://127.0.0.1:';
await fetch(H + '8080/emulator/v1/projects/demo-vinotinto/databases/(default)/documents', { method: 'DELETE' });
for (const e of ['a@test.co', 'b@test.co']) await fetch(H + '9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: e, password: 'prueba123' }) });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-proxy-server'] }), errs = [];
const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const mk = async e => { const c = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', x => errs.push(x.message)); await p.route(/open-meteo|komoot|nominatim/, r => r.abort()); await p.goto(U); await p.waitForSelector('#login:not([hidden])'); await p.fill('#lCorreo', e); await p.fill('#lClave', 'prueba123'); await p.click('#lOk'); await p.waitForSelector('#login[hidden]', { state: 'attached' }); return p; };
const W = (p, t = 700) => p.waitForTimeout(t), foto = (p, n) => p.screenshot({ path: `/tmp/t/i${n}.png` });
const descifra = async (p, s) => { if (!await p.evaluate(() => !!window.jsQR)) await p.addScriptTag({ path: '/tmp/qr/node_modules/jsqr/dist/jsQR.js' }); return p.evaluate(async s => { const i = document.querySelector(s); await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return { w: c.width, h: c.height, n: i.src.length, t: jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data }; }, s); };
const A = await mk('a@test.co'); await A.waitForSelector('#dlgImp[open]'); await A.setInputFiles('#impFile', '/tmp/data/vinotinto-datos.json'); await A.waitForSelector('#dlgImp:not([open])', { state: 'attached' });
const B = await mk('b@test.co');
await A.goto(U + '#viajes'); await W(A, 1000); await A.click('#viajeLista .viaje'); await A.click('.meta button'); const f0 = await A.inputValue('#vf-f'), f = f0 >= D(0) ? f0 : D(3); await A.fill('#vf-f', f); await A.fill('#vf-fin', f); await A.click('#vF .n'); await W(A);
await A.click('[data-mas]'); await A.click('#vHoja [data-form=ev] >> nth=0'); await A.click('.tipos label >> nth=0'); await A.fill('#vf-n', 'Almuerzo'); await A.fill('#vf-f', f);
ok('sin código a la vista', !await A.isVisible('#vf-cod') && await A.isVisible('text=Subir archivo'));
await A.setInputFiles('#vF .subir input', '/tmp/qr/mala.png'); await A.waitForFunction(() => /No pude/.test(document.querySelector('#vF .subir p').textContent)); ok('archivo dañado avisa', true);
await A.setInputFiles('#vF .subir input', ['/tmp/qr/captura.png', '/tmp/qr/foto2.jpg']); await A.waitForFunction(() => document.querySelectorAll('#vF .subir .minis img').length === 2); await A.locator('.subir').scrollIntoViewIfNeeded(); await foto(A, 1);
await A.click('#vF .n'); await W(A, 1200);
await A.click('#vBar [data-tab=rsv]'); await foto(A, 2); ok('boleta', await A.locator('.boleta').count() === 1); await A.click('[data-img]'); await W(A, 300); await foto(A, 3);
const q1 = await descifra(A, '#vVisor .hojaI:nth-child(1) img'), q2 = await descifra(A, '#vVisor .hojaI:nth-child(2) img');
ok('QR de la captura legible', /^M1PRUEBA/.test(q1.t || ''), JSON.stringify(q1).slice(0, 90)); ok('QR de la foto legible', q2.t === 'SEGUNDO-PASE-REGRESO', JSON.stringify(q2)); ok('caben en Firestore', q1.n < 700000 && q2.n < 700000);
await A.click('#vVisor .hojaI >> nth=0'); ok('acercar', await A.evaluate(() => { const c = document.querySelector('.hojaI.cerca'); return c.scrollWidth > c.clientWidth * 2; })); await foto(A, 4); await A.click('#vVisor [data-x]');
// El otro teléfono, también sin señal
await B.goto(U + '#viajes'); await W(B, 1500); await B.context().setOffline(true); await B.click('#viajeLista .viaje'); await foto(B, 5); await B.click('.sig [data-img]'); ok('B la ve sin señal', await B.locator('#vVisor img').count() === 2); await B.click('#vVisor [data-x]'); await B.context().setOffline(false);
// Ícono de acceso rápido y PDF
await A.click('#vBar [data-tab=plan]'); await foto(A, 8); await A.click('.fila button.pin[data-img]'); ok('ícono abre la imagen de una', await A.locator('#vVisor[open] img').count() === 2 && !await A.isVisible('#vHoja')); await A.click('#vVisor [data-x]');
await A.click('#viajeDet h2:last-of-type button'); await A.fill('#vf-n', 'Concierto en el Auditorio'); await A.fill('#vf-lugar', 'Reforma 50'); await A.setInputFiles('#vF .subir input', '/tmp/qr/roto.pdf'); await A.waitForFunction(() => /No pude/.test(document.querySelector('#vF .subir p').textContent), null, { timeout: 15000 }); ok('PDF dañado avisa', true);
await A.setInputFiles('#vF .subir input', '/tmp/qr/pase.pdf'); await A.waitForFunction(() => document.querySelectorAll('#vF .subir .minis img').length === 2, null, { timeout: 15000 }); await A.click('#vF .n'); await W(A, 1000);
await A.click('#viajeDet h2:last-of-type button'); await A.fill('#vf-n', 'Museo'); await A.click('#vCodD summary'); await A.fill('#vf-url', 'https://example.com/boleta'); await A.click('#vF .n'); await W(A); ok('sin imagen, abre el enlace', await A.getAttribute('.fila:has-text("Museo") a.pin', 'href') === 'https://example.com/boleta');
await A.click('#viajeDet h2:last-of-type button'); await A.setInputFiles('#vF .subir input', '/tmp/qr/largo.pdf'); await A.waitForFunction(() => /primeras 6/.test(document.querySelector('#vF .subir p').textContent), null, { timeout: 20000 }); ok('PDF largo: seis páginas', await A.locator('#vF .minis img').count() === 6); await A.click('#vHoja [data-x]');
await A.locator('.fila:has-text("Concierto")').scrollIntoViewIfNeeded(); await foto(A, 9); await A.setViewportSize({ width: 360, height: 640 }); await foto(A, 10); await A.setViewportSize({ width: 390, height: 664 });
await A.click('.fila:has-text("Concierto") [data-img]'); await W(A, 300); await foto(A, 11); const q3 = await descifra(A, '#vVisor img'); ok('QR del PDF legible', q3.t === 'BOLETA-EN-PDF-123', JSON.stringify(q3)); await A.click('#vVisor [data-x]');
for (const n of ['Concierto', 'Museo']) { await A.click(`.fila:has-text("${n}") .t`); await A.click('#vHoja [data-form]'); await A.click('#vDel'); await W(A); } await A.click('#vBar [data-tab=rsv]');
// Cancelar no cambia nada; quitar y guardar sí
const cuenta = () => A.locator('#vHoja > .minis img').count(), abre = async () => { await A.click('#viajeDet [data-ver]'); }, cierraH = () => A.click('#vHoja [data-x]');
await abre(); await foto(A, 6); await A.click('#vHoja [data-form]'); await A.click('[data-quita="0"]'); await cierraH(); await abre(); ok('cancelar conserva', await cuenta() === 2);
await A.click('#vHoja [data-form]'); await A.click('[data-quita="0"]'); await A.click('#vF .n'); await W(A); await abre(); ok('quitar una', await cuenta() === 1);
await A.click('#vHoja [data-form]'); await A.click('#vDel'); await W(A); await A.click('#tUndo'); await W(A); await A.click('#vBar [data-tab=rsv]'); await abre(); ok('deshacer trae la imagen', await cuenta() === 1);
await A.click('#vHoja [data-form]'); await A.click('#vCodD summary'); await A.fill('#vf-cod', 'ABC'); await A.click('#vF .n'); await W(A); await abre(); await A.click('#vHoja [data-form]'); ok('el código guardado se sigue viendo', await A.inputValue('#vf-cod') === 'ABC' && await A.isVisible('#vf-cod')); await cierraH();
ok('la maleta no cuenta imágenes', (await A.click('#vBar [data-tab=mal]'), await A.locator('#viajeDet .chk').count()) === 21);
// Barra inferior
await A.click('#vBar [data-tab=mal]'); const barra = () => A.evaluate(() => { const r = document.getElementById('vBar').getBoundingClientRect(); return [Math.round(r.bottom), innerHeight, scrollY, Math.round(document.getElementById('app').scrollTop)]; });
await A.evaluate(() => { document.getElementById('app').scrollTop = 1e5; scrollTo(0, 500); }); const p1 = await barra(); ok('barra pegada abajo al final', p1[0] === p1[1] && !p1[2] && p1[3] > 100, p1.join()); await foto(A, 7);
ok('se ve la última fila', await A.evaluate(() => { const l = [...document.querySelectorAll('#viajeDet .bt')].pop().getBoundingClientRect(); return l.bottom <= document.getElementById('vBar').getBoundingClientRect().top - 16; }));
await A.click('#vBar [data-tab=res]'); ok('cambiar de pestaña sube', (await barra())[3] === 0); await A.click('#aSala'); ok('la lista vuelve a deslizar normal', await A.evaluate(() => getComputedStyle(document.body).overflowY !== 'hidden')); 
ok('sin zoom de doble toque', await A.evaluate(() => [...document.querySelectorAll('body, body *')].every(e => getComputedStyle(e).touchAction === 'manipulation')));
console.log('errores', errs); await b.close();
