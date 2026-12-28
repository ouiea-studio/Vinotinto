// Fondo vivo de la sala. Los dibujos salen de build/fondo.py; aquí solo está el movimiento.
const $=id=>document.getElementById(id),home=$('home'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
const quieta=()=>home.hidden||document.hidden||reduce.matches;
const espera=ms=>new Promise(r=>setTimeout(r,ms)),azar=(a,b)=>a+Math.random()*(b-a);
const f=v=>v.toFixed(2);

/* ---------- Teclados ----------
   Cada paso: [teclas blancas, duración en ms]. Piano: 0=mi 1=fa 2=sol 3=la 4=si 5=do… Sintetizador: 0=re 1=mi 2=fa 3=sol 4=la 5=si 6=do… */
const PIANO=[
  [[[6,8,10,12],1300],[[],140],[[2,6,8,11],1300],[[],140],[[5,7,9,11],2000]],   // re m7, sol, do maj7
  [[[3,7,9],700],[[10],300],[[9],300],[[],120],[[1,5,7,8],1500]],                // la m, melodía, fa maj7
  [[[0,4,6],420],[[],160],[[0,4,6],240],[[],200],[[3,7,9],1100]],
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
  const x=774.6+11*p,arr=411-1.6*p;
  $('nvPuerta').setAttribute('d',`M${f(x)} ${f(arr)}L837 408.4V531H${f(x+.6)}Z`);
  $('nvBorde').setAttribute('d',`M837 408.4L${f(x)} ${f(arr)}L${f(x+.9)} 532`);
  $('nvCanto').setAttribute('d',`M${f(x)} ${f(arr)}L${f(x-2*p)} ${f(arr+1.2*p)}L${f(x-1.4*p)} 532H${f(x+.9)}Z`);
  $('nvManija').setAttribute('transform',`translate(${f(9.2*p)} ${f(-.6*p)})`);
  $('nvLuz').setAttribute('opacity',f(.5*p));
}
(async()=>{await espera(5000);for(;;){if(!quieta()){meta=1;await espera(azar(3200,4500));meta=0}await espera(azar(12000,22000))}})();

/* ---------- Un solo reloj, a 30 cuadros por segundo ---------- */
let antes=0,k=0;pintaTela(0,.25);
function cuadro(t){
  requestAnimationFrame(cuadro);if(quieta()||t-antes<32)return;
  const dt=Math.min(.1,(t-antes)/1000);antes=t;
  const viento=.35+.65*Math.max(0,Math.sin(t/2300)*Math.sin(t/5100+1));   // brisa con ráfagas
  k+=dt*(1.8+1.4*viento);pintaTela(k,viento);
  if(abierta!==meta){abierta+=Math.sign(meta-abierta)*Math.min(Math.abs(meta-abierta),dt/1.1);pintaNevera(abierta*abierta*(3-2*abierta))}
}
requestAnimationFrame(cuadro);
