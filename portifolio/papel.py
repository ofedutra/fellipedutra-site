# peças de papel do ingresso: granulado, retícula, rasgo e código de barras (viram variáveis CSS)
import base64,io,random,math
import numpy as np
from PIL import Image
from urllib.parse import quote
def svg(w,h,b,extra=''): return "url(\"data:image/svg+xml,"+quote("<svg xmlns='http://www.w3.org/2000/svg' width='%s' height='%s' viewBox='0 0 %s %s'%s>%s</svg>"%(w,h,w,h,extra,b),safe=" ='/:,.()-<>").replace('<','%3C').replace('>','%3E')+"\")"
def grao():
    n=180;r=np.random.default_rng(7);a=r.normal(0,1,(n,n))
    q=np.fft.fftfreq(n)*2*np.pi;g=q[:,None]**2+q[None]**2
    im=lambda x,s:np.fft.ifft2(np.fft.fft2(x)*np.exp(-g*s*s/2)).real
    f=a*.55+im(a,1.1)*2.2+im(r.normal(0,1,(n,n)),5)*4
    f/=f.std();L=np.where(f>0,255,0);A=np.clip(np.abs(f)*9,0,34)
    o=np.dstack([L,L,L,A]).astype('uint8');b=io.BytesIO();Image.fromarray(o,'RGBA').save(b,'WEBP',quality=55,alpha_quality=55,method=6)
    return 'url(data:image/webp;base64,%s)'%base64.b64encode(b.getvalue()).decode()
def reticula(cor,n=24,p=6):
    b=''
    for i in range(n*2):
        x=i*p/2;y=0 if i%2==0 else p/2;t=i/(n*2-1);r=p*.74*(1-t)**.8
        if r<.25: continue
        for yy in ((0,p) if i%2==0 else (y,)): b+="<circle cx='%g' cy='%g' r='%.2f'/>"%(x,yy,r)
    return svg(n*p,p,"<g fill='%s'>%s</g>"%(cor,b))
def rasgo(lado,s):
    random.seed(s);h=120;pts=[];y=0
    while y<h: pts.append((round(random.uniform(1.2,5.4),1),round(y,1)));y+=random.uniform(1.6,4.2)
    pts.append((pts[0][0],h));w=6
    if lado=='e': pts=[(w-x,y) for x,y in pts];ini="M%d 0"%w;fim="L%d %dZ"%(w,h)
    else: ini="M0 0";fim="L0 %dZ"%h
    d=ini+''.join('L%g %g'%q for q in pts)+fim
    return svg(w,h,"<path fill='#f4f1e8' d='%s'/>"%d)
def borda(cor,s,dy):
    random.seed(s);w=240;pts=[];x=0
    while x<w: pts.append((round(x,1),round(random.uniform(.8,5.2)+dy,1)));x+=random.uniform(2,6)
    pts.append((w,pts[0][1]));return svg(w,10,"<path fill='%s' d='M0 10%sL%d 10Z'/>"%(cor,''.join('L%g %g'%q for q in pts),w))
P="212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232".split()
def barras(t):  # Code 128 de verdade: lê "CONTATO" e "AULA"
    c=[ord(x)-32 for x in t];k=(104+sum((i+1)*v for i,v in enumerate(c)))%103
    m=''.join(P[v] for v in [104]+c+[k])+'2331112';y=0;b=''
    for i,x in enumerate(m):
        if i%2==0: b+="<path d='M0 %dh10v%sH0z'/>"%(y,x)
        y+=int(x)
    return svg(10,y,"<g fill='#0b0b0c'>%s</g>"%b," preserveAspectRatio='none' shape-rendering='crispEdges'")
def css(): return '#detShow { --borda: %s, %s; }\n#detAula { --borda: %s, %s; }\n'%(borda('#11141f',5,2.6),borda('#f4f1e8',5,0),borda('#171022',9,2.6),borda('#f4f1e8',9,0))+':root { --grao: %s; }\n.offer, .gx { --ret: %s; --bar: %s; }\n.offer.o2, .gx.o2 { --ret: %s; --bar: %s; }\n.offer, .toco { --rasgo-c: %s; --rasgo-t: %s; }\n'%(grao(),reticula('#11141f'),barras('CONTATO'),reticula('#171022'),barras('AULA'),rasgo('d',3),rasgo('e',8))
if __name__=='__main__': print(len(css()))
