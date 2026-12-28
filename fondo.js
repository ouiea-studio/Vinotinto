// Fondo vivo de la sala. Los dibujos salen de build/fondo.py; aquí solo está el movimiento.
const $=id=>document.getElementById(id),home=$('home'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
const quieta=()=>home.hidden||document.hidden||reduce.matches;
const espera=ms=>new Promise(r=>setTimeout(r,ms)),azar=(a,b)=>a+Math.random()*(b-a);
const f=v=>v.toFixed(2);

/* ---------- Teclados ----------
   Cada paso: [teclas blancas, duración en ms]. Piano: 0=do 1=re 2=mi 3=fa 4=sol 5=la 6=si 7=do… Sintetizador: 0=re 1=mi 2=fa 3=sol 4=la 5=si 6=do… */
const PIANO=[
  [[[8,10,12,14],1300],[[],140],[[4,8,10,13],1300],[[],140],[[7,9,11,13],2000]],   // re m7, sol, do maj7
  [[[5,9,11],700],[[12],300],[[11],300],[[],120],[[3,7,9,10],1500]],                // la m, melodía, fa maj7
  [[[2,6,8],420],[[],160],[[2,6,8],240],[[],200],[[5,9,11],1100]],
];
const SINTE=[
  [[[1],170],[[3],170],[[5],170],[[8],170],[[5],170],[[3],170],[[1],420]],
  [[[6],320],[[5],160],[[3],160],[[4],620]],
  [[[0],180],[[2],180],[[4],180],[[6],180],[[9],600]],
];
async function toca(grupo,frases,min,max){
  const ts=[...document.querySelectorAll(`.tecla[data-t="${grupo}"]`)],pulsa=ns=>ts.forEach((t,i)=>t.classList.toggle('on',ns.includes(i)));
  for(let ult=-1;;){
    await espera(azar(min,max));if(quieta())continue;
    let n;do n=Math.floor(Math.random()*frases.length);while(n===ult);ult=n;
    for(const[ns,ms]of frases[n]){pulsa(ns);await espera(ms)}
    pulsa([]);
  }
}
toca('r',PIANO,1800,4200);toca('s',SINTE,3000,7000);

/* ---------- Copas: un destello cada tanto ---------- */
(async()=>{const cs=[...document.querySelectorAll('.copa')];for(let u=-1;;){
  await espera(azar(2500,6000));if(quieta())continue;
  let n;do n=Math.floor(Math.random()*cs.length);while(n===u);u=n;
  cs[n].classList.add('brilla');await espera(1500);cs[n].classList.remove('brilla');
}})();

/* ---------- Limpión del horno ---------- */
const A=[525.6,506.8],B=[563.2,501.9],C=[562.2,534.9],D=[527.8,543.1],T=[0,.2,.4,.6,.8,1];
const tela=document.querySelector('#limpion'),pt=(s,t,k,w)=>{
  const x=A[0]+(B[0]-A[0])*s+t*((D[0]-A[0])+((C[0]-B[0])-(D[0]-A[0]))*s),y=A[1]+(B[1]-A[1])*s+t*((D[1]-A[1])+((C[1]-B[1])-(D[1]-A[1]))*s);
  const p=t**1.6;return f(x+w*p*(1+1.5*Math.sin(k-2*t+s*1.4)))+' '+f(y-w*p*(.8+.8*Math.sin(k*1.3+s*6)))};
const linea=(s,k,w,ts=T)=>ts.map(t=>pt(s,t,k,w)),bajo=[...Array(13)].map((_,i)=>i/12);
function pintaTela(k,w){
  const cinta=(a,b)=>'M'+[...linea(a,k,w),...linea(b,k,w).reverse()].join('L')+'Z';
  const borde='M'+[...linea(0,k,w),...bajo.map(s=>pt(s,1,k,w)),...linea(1,k,w).reverse()].join('L')+'Z';
  let r='';for(let i=0;i<9;i++){const a=(15+72.3*i)/640;r+=cinta(a,Math.min(.995,a+38/640))}
  const [bl,ra,pl,bo]=tela.children;
  bl.setAttribute('d',borde);ra.setAttribute('d',r);bo.setAttribute('d',borde);
  pl.setAttribute('d',[[.32,.31],[.664,.37]].map(([s,t0])=>'M'+linea(s,k,w,[0,.25,.5,.75,1].map(q=>t0+q*(1-t0))).join('L')).join(''));
}

/* ---------- Nevera: se entreabre y deja ver la luz ---------- */
const nev=$('nevera');let abierta=0,meta=0;
function pintaNevera(p){
  nev.toggleAttribute('hidden',p<=0);if(p<=0)return;
  const x=774.6+6*p,arr=411-.9*p;
  $('nvPuerta').setAttribute('d',`M${f(x)} ${f(arr)}L837 408.4V531H${f(x+.6)}Z`);
  $('nvBorde').setAttribute('d',`M837 408.4L${f(x)} ${f(arr)}L${f(x+.9)} 532`);
  $('nvCanto').setAttribute('d',`M${f(x)} ${f(arr)}L${f(x-2*p)} ${f(arr+1.2*p)}L${f(x-1.4*p)} 532H${f(x+.9)}Z`);
  $('nvManija').setAttribute('transform',`translate(${f(5*p)} ${f(-.4*p)})`);
  $('nvLuz').setAttribute('d',`M773.6 440L${f(773.6-15*p)} ${f(440+22*p)}V${f(518.6-4.5*p)}L773.6 518.6Z`);$('nvLuz').setAttribute('opacity',f(.2*p));
}
(async()=>{await espera(8000);for(;;){if(!quieta()){meta=1;await espera(azar(3200,4500));meta=0}await espera(azar(18000,32000))}})();

/* ---------- Cuadros: se tuercen y alguien los va enderezando, uno a uno ---------- */
const mezcla=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(v=>v[1]);
(async()=>{const cs=[...document.querySelectorAll('.cuadro')],signo=()=>Math.random()<.5?-1:1;
  // los grandes solo giran hacia donde no chocan con sus vecinos
  const grados=()=>[azar(1.4,2.3),signo()*azar(2.6,3.8),signo()*azar(2.6,3.8),-azar(1.8,2.8)];
  const pausa=async(a,b)=>{do await espera(azar(a,b));while(quieta())};
  for(;;){
    await pausa(3500,7000);const g=grados();
    for(const i of mezcla([0,1,2,3])){cs[i].classList.add('torcido');cs[i].style.transform=`rotate(${f(g[i])}deg)`;await pausa(500,2200)}
    await pausa(2000,4000);
    for(const i of mezcla([0,1,2,3])){cs[i].classList.remove('torcido');cs[i].style.transform='';await pausa(1500,4000)}
  }})();

/* ---------- Luces del techo ---------- */
document.querySelectorAll('.foco').forEach(async(l,i)=>{
  await espera(1500+i*1700);
  for(let on=false;;){
    if(!quieta()){on=!on;l.classList.add('vive');l.classList.toggle('prende',on)}
    await espera(on?azar(6000,14000):azar(3000,9000));
  }});

/* ---------- Microondas: una taza da vueltas mientras se calienta ---------- */
const mic=$('micro'),taza=$('taza'),asas=taza.querySelectorAll('.asa');let giro=0;
(async()=>{await espera(3000);for(;;){if(!quieta()){mic.classList.add('cocina');await espera(azar(9000,14000));mic.classList.remove('cocina')}await espera(azar(7000,14000))}})();
function pintaTaza(dt){
  giro+=dt*1.15;const c=Math.cos(giro),s=Math.sin(giro);
  taza.setAttribute('transform',`translate(${f(520.8+4*c)} ${f(374.4+.7*s)})`);
  const q=Math.tanh(2.6*Math.cos(giro+.6)),x=4.5*q,w=9.2*q;   // el asa casi siempre de perfil, para que se lea como taza
  asas.forEach(a=>a.setAttribute('d',`M${f(x)} -7.9C${f(w)} -8.6 ${f(w)} -3 ${f(x*.8)} -3`));
}

pintaTaza(0);

/* ---------- Libro rojo: se abre, pasa dos hojas y se cierra ----------
   Bisagra = lomo (de N a M). Cada tapa u hoja gira de 0 (cerrada) a ~165 grados. */
const lib=$('libro'),hojas=$('hojas'),N=[622,641.8],M=[671.6,629.8],DN=[-19.7,-17.5],DM=[-21.6,-15.6],ALTO=32;
const suave=p=>{p=Math.min(1,Math.max(0,p));return p*p*(3-2*p)};
const TIEMPO={tapa:[0,1.5],h1:[1.3,2.5],h2:[2.9,4.1],total:11.2};   // s; la vuelta es el mismo camino al revés
const plano=g=>{const c=Math.cos(g),s=Math.sin(g);return[N,M,[M[0]+DM[0]*c,M[1]+DM[1]*c-ALTO*s],[N[0]+DN[0]*c,N[1]+DN[1]*c-ALTO*s]]};
const dentro=(q,u,v)=>{const x=(a,b,t)=>a+(b-a)*t;return[0,1].map(i=>x(x(q[0][i],q[1][i],u),x(q[3][i],q[2][i],u),v))};
const tr=ps=>'M'+ps.map(p=>f(p[0])+' '+f(p[1])).join('L');
const renglones=(q,de,a)=>{let d='';for(let u=de;u<a;u+=.075)d+=tr([dentro(q,u,.14),dentro(q,u,.86)]);return`<path d="${d}" stroke="#8b8380" stroke-width=".55" fill="none"/>`};
const dibujo=q=>`<path d="${tr([dentro(q,.1,.18),dentro(q,.46,.18),dentro(q,.46,.82),dentro(q,.1,.82)])}Z" fill="#2f5fd6"/><path d="${tr([dentro(q,.1,.18),dentro(q,.3,.18),dentro(q,.18,.6)])}Z" fill="#e8a42e"/>`;
const hoja=(q,color,extra='',g=.9)=>`<path d="${tr(q)}Z" fill="${color}" stroke="#0c0b0b" stroke-width="${g}" stroke-linejoin="round"/>`+extra;
let pasa=-1;
function pintaLibro(t){
  lib.toggleAttribute('hidden',t<0);if(t<0)return;
  const m=Math.min(t,TIEMPO.total-t),ang=k=>suave((m-TIEMPO[k][0])/(TIEMPO[k][1]-TIEMPO[k][0]));
  const piezas=[['tapa',ang('tapa')*2.9],['h1',ang('h1')*2.8],['h2',ang('h2')*2.7]].map(([k,g])=>{const q=plano(g),e=(q[1][0]-q[0][0])*(q[3][1]-q[0][1])-(q[1][1]-q[0][1])*(q[3][0]-q[0][0]);return{k,g,q,vuelta:e>0}});
  const pinta=({k,q,vuelta})=>k==='tapa'?hoja(q,vuelta?'#f7c9bd':'#f41431','',1.2):hoja(q,'#fdfcfa',k==='h1'?(vuelta?renglones(q,.1,.93):renglones(q,.1,.93)):(vuelta?dibujo(q)+renglones(q,.56,.93):renglones(q,.1,.93)));
  const base=plano(0);
  hojas.innerHTML=hoja(base,'#fdfcfa',dibujo(base)+renglones(base,.56,.93),1.9)
    +piezas.filter(p=>!p.vuelta).reverse().map(pinta).join('')+piezas.filter(p=>p.vuelta).map(pinta).join('');
}
(async()=>{await espera(8000);for(;;){if(!quieta())pasa=0;await espera(TIEMPO.total*1000+azar(9000,17000))}})();

/* ---------- Parlantes: rebotan con el bombo ----------
   Dos compases en semicorcheas a 104 bpm. Cada 8 compases, uno de silencio. */
const BOMBO=[1,0,0,0,0,0,.7,0,1,0,0,0,0,0,0,.5, 1,0,0,.6,0,0,1,0,1,0,0,0,0,.6,.8,0],PASO=60/104/4;
const pars=[...document.querySelectorAll('.parlante')].map(p=>[p,...['.woofer','.cono','.tweeter'].map(q=>p.querySelector(q))]);
const crece=(e,x,y=x,g=0)=>{const[cx,cy]=e.dataset.c.split(' ');e.setAttribute('transform',`translate(${cx} ${cy}) rotate(${f(g)}) scale(${x.toFixed(3)} ${y.toFixed(3)}) translate(${-cx} ${-cy})`)};
let compas=0,golpe=0,agudo=0,previo=-1,lado=1;
function pintaParlantes(dt){
  compas+=dt;const n=Math.floor(compas/PASO),calla=Math.floor(n/16)%9===8;
  golpe*=Math.exp(-dt*9);agudo*=Math.exp(-dt*16);
  if(n!==previo){previo=n;if(!calla){const b=BOMBO[n%32];if(b){golpe=Math.max(golpe,b);lado=-lado}if(n%4===2)agudo=1}}
  for(const[p,w,c,t]of pars){crece(p,1+.022*golpe,1+.05*golpe,.5*lado*golpe);crece(w,1+.06*golpe);crece(c,1+.16*golpe);crece(t,1+.09*agudo)}
}

/* ---------- Un solo reloj, a 30 cuadros por segundo ---------- */
let antes=0,k=0;pintaTela(0,.25);
function cuadro(t){
  requestAnimationFrame(cuadro);if(quieta()||t-antes<32)return;
  const dt=Math.min(.1,(t-antes)/1000);antes=t;
  const viento=.35+.65*Math.max(0,Math.sin(t/2300)*Math.sin(t/5100+1));   // brisa con ráfagas
  k+=dt*(1.8+1.4*viento);pintaTela(k,viento);
  pintaParlantes(dt);
  if(mic.classList.contains('cocina'))pintaTaza(dt);
  if(pasa>=0){pasa+=dt;if(pasa>=TIEMPO.total)pasa=-1;pintaLibro(pasa)}
  if(abierta!==meta){abierta+=Math.sign(meta-abierta)*Math.min(Math.abs(meta-abierta),dt/1.8);pintaNevera(abierta*abierta*(3-2*abierta))}
}
requestAnimationFrame(cuadro);
