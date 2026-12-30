# planos recortados da foto e fachos de luz, para animar sem placa de vídeo. Usa o mapa de profundidade (R) e o de fundo (B). Rodar na raiz do site.
# Cada plano é completado por baixo do que passa na frente dele, para não aparecer contorno dobrado quando se movem.
import numpy as np
from PIL import Image,ImageFilter
T=(900,1348)
a=np.asarray(Image.open('img/cover2.jpg').convert('RGB').resize(T,Image.LANCZOS)).astype(float)
m=np.asarray(Image.open('img/cover2-mapa.png').convert('RGB').resize(T,Image.BICUBIC)).astype(float)/255
def s(x,p,q): t=np.clip((x-p)/(q-p),0,1); return t*t*(3-2*t)
def bl(x,r):  # desfoque gaussiano com borda espelhada
    p=min(3*r,400); z=np.pad(x,p,mode='symmetric'); fy=np.fft.fftfreq(z.shape[0])[:,None]; fx=np.fft.rfftfreq(z.shape[1])[None]
    return np.clip(np.fft.irfft2(np.fft.rfft2(z)*np.exp(-2*(np.pi*r)**2*(fy**2+fx**2)),s=z.shape),0,None)[p:-p,p:-p]
def completa(im,ok):  # preenche onde ok=0 com o que há em volta, do borrão pequeno ao grande
    o=im*ok[...,None]; falta=1-ok
    for r in (4,9,20,45,100,220):
        w=bl(ok,r); c=np.dstack([bl(im[...,i]*ok,r) for i in range(3)])/np.maximum(w,1e-4)[...,None]
        k=falta*s(w,.02,.3) if r<220 else falta
        o+=c*k[...,None]; falta=falta-k
    return o
def cresce(x,r): return np.asarray(Image.fromarray((x*255).astype('uint8')).filter(ImageFilter.MaxFilter(r))).astype(float)/255
frente=s(m[...,0],.66,.72); corpo=1-s(m[...,2],.25,.75)
def salva(n,x,al=None,q=80):
    o=Image.fromarray(np.clip(x,0,255).astype('uint8'))
    if al is not None:o.putalpha(Image.fromarray((al*255).astype('uint8')))
    o.save(f'img/cover2-{n}.webp',quality=q,alpha_quality=80,method=6)
salva('fundo',completa(a,1-cresce(corpo,17)))
salva('pessoa',completa(a,1-cresce(frente,13)),corpo); salva('frente',a,frente)
# facho: branco, some para os lados e para baixo; vira cor pelo recorte de cada um
W,H=240,600; y,x=np.mgrid[0:H,0:W]; Y=y/H; w=.035+.30*Y; f=np.exp(-((x/W-.5)/w)**2)*s(1-Y,0,.75)*s(Y,0,.03)
for n,c in (('rosa',(255,50,150)),('azul',(70,165,255)),('lilas',(180,120,255))):
    o=np.dstack([np.full((H,W),v) for v in c]+[f*235]).astype('uint8'); Image.fromarray(o,'RGBA').save(f'img/facho-{n}.webp',quality=70,alpha_quality=80,method=6)
