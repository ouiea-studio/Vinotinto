// Teclas del piano que se hunden solas en frases cortas, con silencios entre una y otra.
// Cada paso: [teclas, cuánto dura en ms]. Las teclas van de 0 (la más cercana) a 7.
const FRASES=[
  [[[0,2,4],900],[[],150],[[5],260],[[4],260],[[2],520]],
  [[[1,3],420],[[5],240],[[6],240],[[3,5],800]],
  [[[7],220],[[6],220],[[4],220],[[2],440],[[],120],[[0,3],900]],
  [[[2,4,6],600],[[],180],[[1,3,5],1000]],
];
const teclas=[...document.querySelectorAll('.tecla')],home=document.getElementById('home');
const quieto=matchMedia('(prefers-reduced-motion:reduce)');
const espera=ms=>new Promise(r=>setTimeout(r,ms));
const pulsa=ns=>teclas.forEach((t,i)=>t.classList.toggle('on',ns.includes(i)));
let ultima=-1;
(async()=>{for(;;){
  await espera(1600+Math.random()*2600);
  if(home.hidden||document.hidden||quieto.matches)continue;
  let n;do n=Math.floor(Math.random()*FRASES.length);while(n===ultima);ultima=n;
  for(const[ns,ms]of FRASES[n]){pulsa(ns);await espera(ms)}
  pulsa([]);
}})();
