# Recorta los cuatro cuadros de la ilustración a tamaño completo (orig.ppm) y los guarda en img/
import sys;sys.path.insert(0,'/home/user/vinotinto/build')
from fondo import CUADROS,caja
from PIL import Image,ImageDraw,ImageFilter
Image.MAX_IMAGE_PIXELS=None
im=Image.open('/tmp/w/orig.ppm');k=34/3
for i,c in enumerate(CUADROS):
    x,y,X,Y=caja(c);s=im.crop([round(v*k) for v in (x,y,X,Y)]);m=Image.new('L',s.size,0)
    ImageDraw.Draw(m).polygon([((a-x)*k,(b-y)*k) for a,b in c],fill=255)
    s.putalpha(m.filter(ImageFilter.GaussianBlur(1.5)));s.resize(((X-x)*4,(Y-y)*4),Image.LANCZOS).save(f'/home/user/vinotinto/img/cuadro{i+1}.webp',quality=88,method=6)
