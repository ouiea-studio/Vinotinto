import {createRequire} from 'module';import fs from 'fs';import {spawn} from 'child_process';const {chromium}=createRequire('/tmp/emu/')('playwright-core');
import http from 'http';let actual='viejo';const T={html:'text/html',js:'text/javascript',css:'text/css',jpg:'image/jpeg',png:'image/png',webmanifest:'application/json'};const srv=http.createServer((q,r)=>{let p=new URL(q.url,'http://x').pathname;if(p==='/')p='/index.html';const f='/tmp/t/'+actual+p;if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[p.split('.').pop()]||'text/plain','cache-control':'no-store'});r.end(fs.readFileSync(f))}).listen(5100+process.argv[2].length*7+process.argv[2].charCodeAt(0)%7);const U='http://127.0.0.1:'+(5100+process.argv[2].length*7+process.argv[2].charCodeAt(0)%7)+'/',ok=(n,c,x='')=>console.log(c?'OK  ':'FAIL',n,x);
const caso=process.argv[2],P='/tmp/t/pf-'+caso,L=U+'';
fs.rmSync(P,{recursive:true,force:true});
let dir='viejo';
const open=()=>chromium.launchPersistentContext(P,{executablePath:'/usr/bin/google-chrome',args:['--no-proxy-server'],serviceWorkers:'block'});
const FALLA=`IDBFactory.prototype.open=function(){throw new DOMException('Connection to Indexed Database server lost','UnknownError')}`;
const CUELGA=`IDBFactory.prototype.open=function(){return new EventTarget()}`;
async function sesion(site,init,f){const c=await open();
  actual=site;
  if(init)await c.addInitScript(init);const p=await c.newPage();let nav=0;p.on('domcontentloaded',()=>nav++);await p.goto(U);const r=await f(p,()=>nav);await c.close();return r}
const entra=async p=>{await p.waitForSelector('#login:not([hidden])');await p.fill('#lCorreo','a@test.co');await p.fill('#lClave','prueba123');await p.click('#lOk');await p.waitForSelector('#login[hidden]',{state:'attached'});await p.waitForTimeout(1500)};
const pide=async(p,ms=7000)=>{await p.waitForTimeout(ms);return p.isVisible('#login')};
const datos=p=>p.textContent('#res').then(t=>t.replace(/\s+/g,' ').slice(0,60));
if(caso==='viejo'){await sesion('viejo','',entra);for(const[n,i]of[['falla',FALLA],['cuelga',CUELGA]])console.log('REPRO viejo, IndexedDB',n,'-> pide contraseña:',await sesion('viejo',i,p=>pide(p)));console.log('REPRO viejo, siguiente apertura normal -> pide:',await sesion('viejo','',p=>pide(p,2500)))}
if(caso==='mejora'){await sesion('viejo','',entra);await sesion('nuevo','',async p=>{ok('sesión vieja pasa sin pedir clave',!await pide(p,2500));ok('quedó en localStorage',await p.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('firebase:authUser'))))});
 for(const[n,i]of[['falla',FALLA],['cuelga',CUELGA]])await sesion('nuevo',i,async p=>{ok('nuevo, IndexedDB '+n+': sigue dentro',!await pide(p),await datos(p));})}
if(caso==='salir'){await sesion('nuevo','',async p=>{await entra(p);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.evaluate(()=>document.getElementById('noSalir').click());await p.waitForTimeout(1500);ok('cerrar sesión pide clave',await p.isVisible('#login')&&!await p.textContent('#lMsg'))});await sesion('nuevo','',async(p,n)=>{ok('sigue cerrada al reabrir, sin recargas',await pide(p,2000)&&n()===1,n())})}
if(caso==='perdida'){await sesion('nuevo','',entra);await sesion('nuevo',`Object.keys(localStorage).filter(k=>k.startsWith('firebase:')).forEach(k=>localStorage.removeItem(k))`,async(p,n)=>{ok('sesión borrada: pide clave tras 2 recargas',await pide(p,5000)&&n()===3,n());ok('avisa y trae el correo',/sola/.test(await p.textContent('#lMsg'))&&await p.inputValue('#lCorreo')==='a@test.co')})}

process.exit(0);
