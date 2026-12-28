"""Dibuja el fondo vivo de la sala. Coordenadas de la sala: 1152x864.
Uso: python3 fondo.py <carpeta de salida>  -> vivo.svg (va en index.html)
"""
import sys
NEGRO='#0c0b0b'
f=lambda v:f'{v:.2f}'.rstrip('0').rstrip('.')
P=lambda pts,z='Z':'M'+'L'.join(f'{f(x)} {f(y)}' for x,y in pts)+z

class Teclado:
    """Teclas blancas calcadas de la ilustración. lineas: dos puntos de cada separación, de cerca a lejos.
    atras, frente y riel: rectas (cerca, lejos) del fondo, del filo y del borde de afuera del teclado."""
    def __init__(s,id,atras,frente,riel,trazo,lineas):s.id,s.atras,s.frente,s.riel,s.trazo,s.lineas=id,atras,frente,riel,trazo,lineas
    @staticmethod
    def cruce(p,q):
        (a,b),(c,d)=p;(e,g),(h,i)=q;m=(a-c)*(g-i)-(b-d)*(e-h);u=a*d-b*c;v=e*i-g*h
        return ((u*(e-h)-(a-c)*v)/m,(u*(g-i)-(b-d)*v)/m)
    def moviles(s,cuales):
        defs=o='';v=.7;media=[tuple(a[k]+(b[k]-a[k])*v for k in (0,1)) for a,b in zip(s.atras,s.frente)]
        for i in cuales:
            (d,c,g),(a,b,e)=[[s.cruce(l,r) for r in (media,s.frente,s.riel)] for l in (s.lineas[i],s.lineas[i+1])]
            slot=P([a,b,e,g,c,d]);id=f'c{s.id}{i}';ang=.34*(c[1]-b[1])/(b[0]-a[0])*57.3
            defs+=f'<clipPath id="{id}"><path d="{slot}"/></clipPath>'
            o+=(f'<g class="tecla" data-t="{s.id}" clip-path="url(#{id})"><path d="{slot}" fill="#2b2930"/>'
                f'<g class="baja" style="transform-origin:{f(a[0])}px {f(a[1])}px;--g:{ang:.1f}deg"><path d="{P([a,b,c,d])}" fill="#fcfcfa"/><path d="{P([b,e,g,c])}" fill="#d1d0d8"/>'
                f'<path d="{P([a,b,e],"")}M{f(b[0])} {f(b[1])}L{f(c[0])} {f(c[1])}" fill="none" stroke="{NEGRO}" stroke-width="{s.trazo}"/></g>'
                f'<path d="{P([d,c,g],"")}" fill="none" stroke="{NEGRO}" stroke-width="{s.trazo}"/></g>')
        return defs,o

# Los dos teclados empiezan en do
rhodes=Teclado('r',((292.4,677.9),(349.5,574.2)),((345.75,671),(377.8,573.75)),((348.25,672.9),(379.4,573.7)),.5,[((334.72, 672.32), (341.7, 671.34)), ((336.63, 668.26), (343.32, 667.72)), ((338.74, 662.65), (345.24, 662.16)), ((340.72, 657.4), (347.05, 656.92)), ((342.62, 652.33), (348.79, 651.89)), ((344.43, 647.52), (350.46, 647.08)), ((346.16, 642.93), (352.06, 642.44)), ((347.83, 638.48), (353.57, 638.08)), ((349.42, 634.24), (355.04, 633.85)), ((350.97, 630.13), (356.43, 629.82)), ((352.43, 626.25), (357.79, 625.9)), ((353.84, 622.5), (359.05, 622.23)), ((355.16, 618.98), (360.29, 618.67)), ((356.49, 615.45), (361.49, 615.19)), ((357.73, 612.14), (362.62, 611.92)), ((358.95, 608.92), (363.74, 608.69)), ((360.12, 605.79), (364.82, 605.57))])
sinte=Teclado('s',((261.4,582.4),(306.7,540)),((300.8,582.4),(334.4,541.1)),((303.3,582.4),(336.7,541.1)),.32,[((292.67, 582.15), (297.8, 582.15)), ((295.01, 579.98), (300.05, 579.98)), ((297.11, 577.55), (302.07, 577.56)), ((299.14, 575.22), (303.94, 575.3)), ((301.08, 572.97), (305.85, 573.01)), ((303.0, 570.76), (307.69, 570.81)), ((304.83, 568.64), (309.45, 568.69)), ((306.67, 566.51), (311.21, 566.57)), ((308.42, 564.5), (312.9, 564.54)), ((310.14, 562.51), (314.51, 562.6)), ((311.82, 560.57), (316.16, 560.61)), ((313.46, 558.67), (317.7, 558.76)), ((315.02, 556.86), (319.21, 556.95)), ((316.59, 555.05), (320.75, 555.1)), ((318.15, 553.25), (322.22, 553.33)), ((319.61, 551.57), (323.61, 551.66))])

def disco():
    return ('<g transform="translate(344.83 519.47) scale(33 9.7)"><circle r="1" fill="#2d2d2c"/>'
     '<g fill="none" stroke="#fff" stroke-opacity=".09" stroke-width=".018"><circle r=".86"/><circle r=".7"/><circle r=".54"/></g>'
     '<g class="gira"><path d="M-.44 -.03L-.86 -.09L-.86 .03L-.44 .01Z" fill="#e9e6e2"/><path d="M.44 -.02L.8 -.12L.8 .1L.44 .02Z" fill="#fff" opacity=".22"/>'
     f'<circle r=".37" fill="{NEGRO}"/><circle r=".335" fill="#06a9c0"/><path d="M-.2 .1H.2V.21H-.2Z" fill="#fffaf0"/><circle cy="-.2" r=".06" fill="{NEGRO}"/></g></g>'
     f'<ellipse cx="344.8" cy="519.4" rx=".9" ry=".55" fill="{NEGRO}"/>'
     f'<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M366.3 522.3L375.7 523L380 525.5" stroke="{NEGRO}" stroke-width="1.7"/><path d="M366.3 522.3L375.7 523L380 525.5" stroke="#f4f2f0" stroke-width=".8"/><path d="M363.4 523.3L366.2 522.4" stroke="{NEGRO}" stroke-width="1.7"/></g>')

# Contorno de la planta, en px del recorte (24 px por unidad, origen 555,560)
PLANTA=[(x/24+555,y/24+560) for x,y in [(655,82),(690,150),(705,190),(722,285),(785,215),(791,232),(780,385),(960,320),(1000,310),(998,335),(940,378),(888,428),(1000,540),(1097,612),(1080,632),(920,667),(850,664),(850,716),(832,722),(832,782),(782,818),(777,886),(777,1030),(735,1052),(700,1035),(688,886),(655,802),(590,792),(578,760),(590,737),(560,720),(525,707),(470,710),(451,702),(468,602),(400,618),(265,656),(260,640),(330,572),(430,488),(340,492),(172,508),(190,488),(290,433),(400,406),(468,394),(436,360),(306,240),(340,230),(430,255),(525,262),(558,260),(578,205),(608,150),(640,92)]]

def planta():
    # fondo que tapa la planta fija: piso, tablas y mesa; se recorta a su silueta
    q=lambda *p:[(x/24+555,y/24+560) for x,y in p]
    sil=P([p for p in PLANTA if p[1]<594.8]);n=NEGRO
    return (f'<mask id="cpl" maskUnits="userSpaceOnUse" x="560" y="558" width="46" height="40"><path d="{sil}" fill="#fff" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></mask>',
      f'<g mask="url(#cpl)"><path d="{P(q((150,60),(1150,60),(1150,960),(150,960)))}" fill="#92251b"/>'
      f'<path d="{P(q((150,0),(1150,0),(1150,75),(840,135),(560,185),(330,230),(150,255)))}" fill="#1f1e1e"/>'
      f'<path d="{P(q((0,275),(330,225),(560,180),(840,130),(1200,75)),"")}" fill="none" stroke="{n}" stroke-width="1.5"/>'
      f'<path d="{P(q((0,550),(180,505),(990,342),(1200,303)),"")}{P(q((540,740),(1090,612),(1200,590)),"")}" fill="none" stroke="{n}" stroke-width=".5"/>'
      f'<path d="{P(q((0,1000),(140,865),(360,790),(540,758),(840,765),(1200,772),(1200,1000)))}" fill="#2c2c2b" stroke="{n}" stroke-width="1.6"/></g>'
      '<g class="planta"><image href="img/planta.png" x="563" y="561" width="40" height="44"/></g>')

def nevera():
    vis='M772 400H838V465.6L820 465.2L800 469L793.8 474L791.3 481L792.8 498L797.6 516L801 526L802.6 530.4L790 525.6L775.6 520.3L772 519Z'
    # solo la luz: una rendija plana y su reflejo sobre el mueble, sin mostrar lo de adentro
    return (f'<clipPath id="cnv"><path d="{vis}"/></clipPath><linearGradient id="gnv" gradientUnits="userSpaceOnUse" x1="796" y1="0" x2="810" y2="0"><stop stop-color="#a5a4a3"/><stop offset="1" stop-color="#a5a4a3" stop-opacity="0"/></linearGradient>',
      f'<g id="nevera" hidden><path id="nvLuz" fill="#ffe3a0"/><g clip-path="url(#cnv)"><path d="M775 411.4H788V530H775Z" fill="#ffeec2"/><path d="M775 411.4H776.6V530H775Z" fill="#f3c877"/><path d="M775 411H800" stroke="{NEGRO}" stroke-width=".9"/><path id="nvCanto" fill="#6f6d6c" stroke="{NEGRO}" stroke-width=".9"/><path id="nvPuerta" fill="url(#gnv)"/><path id="nvBorde" fill="none" stroke="{NEGRO}" stroke-width="1.5"/>'
      f'<g id="nvManija"><image href="img/manija.webp" x="780" y="417" width="10" height="35"/></g></g>'
      f'<path d="M774.4 409V519" stroke="{NEGRO}" stroke-width="1.5"/></g>')

# Manija de la nevera, recortada del dibujo para que no cambie al empezar a moverse
MANIJA=[(781.6,421),(782.2,419.2),(784.5,418),(787,419.2),(788,422),(788,446),(787,449),(785,450.6),(783,449),(782.8,440),(781.6,437)]

COPAS=[(421.7,511,523.4,10.6),(433.4,511,523.4,10.6),(444,508.7,522.7,10.6),(452.4,553.3,563.6,8.6),(463.8,554,564.2,9.4),(475.1,549.4,560.8,9.4)]
def copas():
    d=o=''
    for i,(x,a,b,w) in enumerate(COPAS):
        h=b-a;r=w/2
        d+=f'<clipPath id="cc{i}"><path d="M{f(x-r*.62)} {f(a)}C{f(x-r)} {f(a+h*.45)} {f(x-r*1.1)} {f(b)} {f(x)} {f(b)}C{f(x+r*1.1)} {f(b)} {f(x+r)} {f(a+h*.45)} {f(x+r*.62)} {f(a)}Z"/></clipPath>'
        s=3.6;px,py=x+r*.5,a+h*.2;c=.45
        o+=(f'<g class="copa"><g clip-path="url(#cc{i})"><path class="barre" d="M{f(x-1.6)} {f(b+1)}L{f(x+1.6)} {f(a-1)}H{f(x+4)}L{f(x+.8)} {f(b+1)}Z" fill="#fff"/></g>'
            f'<path class="chispa" style="transform-origin:{f(px)}px {f(py)}px" d="M{f(px)} {f(py-s)}L{f(px+c)} {f(py-c)}L{f(px+s)} {f(py)}L{f(px+c)} {f(py+c)}L{f(px)} {f(py+s)}L{f(px-c)} {f(py+c)}L{f(px-s)} {f(py)}L{f(px-c)} {f(py-c)}Z" fill="#fff" stroke="{NEGRO}" stroke-width=".45" stroke-linejoin="round"/></g>')
    return d,o

def limpion():
    return ('<path d="M525 507.6L563.8 502.6L563 536.5L527.2 544.9Z" fill="#262424"/><g id="limpion"><path class="lt" fill="#fdfcfa"/><path class="lr" fill="#12cbe8"/>'
      f'<path class="lp" fill="none" stroke="{NEGRO}" stroke-width=".55" stroke-linecap="round"/><path class="lb" fill="none" stroke="{NEGRO}" stroke-width=".9" stroke-linejoin="round"/></g>')

# Cuadros: contorno en px del recorte (6 px por unidad, origen 850,280)
CUADROS=[[(x/6+850,y/6+280) for x,y in c] for c in (
 [(53,146),(572,52),(587,62),(589,970),(578,975),(58,937),(50,800)],
 [(627,140),(875,100),(892,100),(897,445),(885,452),(632,467),(626,300)],
 [(631,535),(660,523),(885,513),(901,518),(898,860),(880,865),(635,860)],
 [(925,188),(1170,148),(1415,120),(1430,138),(1429,772),(1415,778),(935,766)])]
def caja(c):
    xs,ys=[p[0] for p in c],[p[1] for p in c];return int(min(xs))-1,int(min(ys))-1,int(max(xs))+2,int(max(ys))+2
def cuadros():
    o=''
    for i,c in enumerate(CUADROS):
        x,y,X,Y=caja(c);px=(min(p[0] for p in c)+max(p[0] for p in c))/2
        o+=(f'<path d="{P(c)}" fill="#f9ddd3" stroke="#f9ddd3" stroke-width="1"/>'
            f'<image class="cuadro" style="transform-origin:{f(px)}px {f(y+6)}px" href="img/cuadro{i+1}.webp" x="{x}" y="{y}" width="{X-x}" height="{Y-y}"/>')
    return o

def micro():
    # a contraluz: tonos planos, malla de la puerta y siluetas en tinta
    v='M502 358.2L537.5 356.9L538.5 376.8L503.8 378.7Z';t='#1f1a17'
    return (f'<clipPath id="cmi"><path d="{v}"/></clipPath><pattern id="malla" width="1.5" height="1.5" patternUnits="userSpaceOnUse" patternTransform="rotate(43)"><circle cx=".75" cy=".75" r=".3" fill="{t}"/></pattern>',
     f'<g id="micro"><g clip-path="url(#cmi)"><path d="{v}" fill="#c9782a"/><ellipse cx="520.5" cy="367" rx="15.5" ry="11.5" fill="#e59a35"/><ellipse cx="520.5" cy="367.5" rx="10" ry="8.6" fill="#f3bb5c"/>'
     '<g class="vapor" fill="none" stroke="#fbdc9c" stroke-width="1.1" stroke-linecap="round"><path d="M520.8 363.4Q519.2 361.7 520.8 360T520.8 356.6"/></g>'
     f'<path d="M509 375.4Q520.8 374.6 532.6 374.9L532 375.9Q520.8 376.6 509.8 376.4Z" fill="{t}"/>'
     f'<g id="taza"><path class="asa" fill="none" stroke="{t}" stroke-width="1.35"/><path d="M-5.2 -9.2Q0 -10.2 5.2 -9.3C5.2 -4.6 4.4 -2 2.5 -1.1L2.7 0Q0 .6 -2.7 0L-2.5 -1.1C-4.4 -2 -5.2 -4.6 -5.2 -9.2Z" fill="{t}"/></g>'
     f'<path d="{v}" fill="url(#malla)" opacity=".5"/></g><path d="{v}" fill="none" stroke="{NEGRO}" stroke-width=".9"/></g>')

def libro():
    return ('<g id="libro" hidden><path d="M602.3 624.3L622 641.8L620.9 643L602.7 627.6Z" fill="#fdfcfa"/><g id="hojas"></g></g>')

FOCOS=[(482.9,270.2),(624.5,271.1),(744,272.2)]
def focos():
    d=('<radialGradient id="gfo"><stop stop-color="#ffdf6b" stop-opacity=".95"/><stop offset=".45" stop-color="#ffdf6b" stop-opacity=".45"/><stop offset="1" stop-color="#ffdf6b" stop-opacity="0"/></radialGradient>'
       '<linearGradient id="gha" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffe27a" stop-opacity=".6"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></linearGradient>')
    l='M-6.5 0C-4 -2 -2.5 -2.8 0 -2.8C2.5 -2.8 4 -2 6.5 0C4 2 2.5 2.7 0 2.7C-2.5 2.7 -4 2 -6.5 0Z'
    o=''.join(f'<g class="foco" transform="translate({x} {y})"><path class="off" d="{l}" fill="#b9aeaa" stroke="{NEGRO}" stroke-width=".8"/><g class="on"><ellipse rx="42" ry="13" fill="url(#gfo)"/><path d="M-5 1H5L30 62H-30Z" fill="url(#gha)"/><path d="{l}" fill="#fffbe0" stroke="{NEGRO}" stroke-width=".8"/></g></g>' for x,y in FOCOS)
    return d,o

# Parlantes: contorno (12 px por unidad, origen 284,436), y (cx, cy, radio) del woofer y del tweeter
PARLANTES=[([(x/12+284,y/12+436) for x,y in c],w,t) for c,w,t in (
 ([(92,100),(95,40),(107,18),(200,8),(510,14),(526,35),(526,560),(505,581),(110,579),(92,565)],(308.8,465.2,11.9),(308.75,447.6,6.1)),
 ([(903,150),(905,60),(915,30),(932,0),(1245,0),(1300,35),(1319,60),(1326,300),(1316,567),(1290,576),(930,572),(911,547)],(377,465.2,11.7),(377.3,447.6,5.5)))]
def parlantes():
    o=''
    for i,(c,w,t) in enumerate(PARLANTES):
        x,y,X,Y=caja(c);im=f'<image href="img/parlante{i+1}.webp" x="{x}" y="{y}" width="{X-x}" height="{Y-y}"/>'
        def cono(clase,cx,cy,r,dentro=''):
            id=f'cp{i}{clase}'
            return f'<g class="{clase}" data-c="{cx} {cy}"><clipPath id="{id}"><circle cx="{cx}" cy="{cy}" r="{r}"/></clipPath><g clip-path="url(#{id})">{im}</g>{dentro}</g>'
        o+=f'<g class="parlante" data-c="{f((x+X)/2)} {f(max(p[1] for p in c))}">{im}{cono("woofer",*w,cono("cono",w[0],w[1],8.2))}{cono("tweeter",*t)}</g>'
    return o

if __name__=='__main__':
    out=sys.argv[1]
    dr,r=rhodes.moviles(range(16));ds,s=sinte.moviles(range(1,14));dp,p=planta();dn,n=nevera();dc,c=copas();dm,mi=micro();df,fo=focos()
    open(out+'/vivo.svg','w').write('<svg class="fondo" viewBox="0 0 1152 864" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>'+dr+ds+dp+dn+dc+dm+df+'</defs>'+fo+cuadros()+mi+parlantes()+disco()+s+r+limpion()+c+n+p+libro()+'</svg>')
    print(' '.join(f'{x:.2f},{y:.2f}' for x,y in PLANTA))
