# peças de papel do ingresso da "Em breve": granulado, retícula da foto, rasgo e código de barras. Rodar na raiz do site.
import sys,random,numpy as np
from PIL import Image,ImageOps,ImageFilter
n=180;r=np.random.default_rng(7);a=r.normal(0,1,(n,n))
q=np.fft.fftfreq(n)*2*np.pi;g=q[:,None]**2+q[None]**2
im=lambda x,s:np.fft.ifft2(np.fft.fft2(x)*np.exp(-g*s*s/2)).real
f=a*.55+im(a,1.1)*2.2+im(r.normal(0,1,(n,n)),5)*4;f/=f.std()
Image.fromarray(np.dstack([np.where(f>0,255,0)]*3+[np.clip(np.abs(f)*9,0,34)]).astype('uint8'),'RGBA').save('img/ingresso-grao.webp',quality=55,alpha_quality=55,method=6)
# retícula: a foto de fundo da página impressa em pontos (vira máscara; a cor vem do CSS)
W,H,p,S=278,372,5,4
src=ImageOps.fit(Image.open('img/breve-fundo.jpg').convert('L'),(W,H),centering=(.3,.4)).filter(ImageFilter.GaussianBlur(1))
L=np.asarray(ImageOps.autocontrast(src,2)).astype(float)/255
yy,xx=np.mgrid[0:H*S,0:W*S]/S; c=np.sqrt(.5); u=(xx+yy)*c; v=(yy-xx)*c
cu=(np.floor(u/p)+.5)*p; cv=(np.floor(v/p)+.5)*p; cx=np.clip((cu-cv)*c,0,W-1).astype(int); cy=np.clip((cu+cv)*c,0,H-1).astype(int)
rad=p*.72*np.sqrt(L[cy,cx]); d=np.hypot(u-cu,v-cv)
m=Image.fromarray((np.clip((rad-d)*S+.5,0,1)*(rad>.5)*255).astype('uint8')).resize((W*2,H*2),Image.LANCZOS)
o=Image.new('RGBA',m.size,'white');o.putalpha(m);o.save('img/ingresso-reticula.webp',quality=40,alpha_quality=60,method=6)
def svg(nome,w,h,b,e=''): open('img/'+nome,'w').write("<svg xmlns='http://www.w3.org/2000/svg' width='%s' height='%s' viewBox='0 0 %s %s'%s>%s</svg>"%(w,h,w,h,e,b))
def rasgo(nome,cima,s):
    random.seed(s);x=0;pts=[]
    while x<140: pts.append((round(x,1),round(random.uniform(1.2,5.4),1)));x+=random.uniform(1.6,4.2)
    pts.append((140,pts[0][1]))
    if cima: d='M0 6'+''.join('L%g %g'%(x,6-y) for x,y in pts)+'L140 6Z'
    else: d='M0 0'+''.join('L%g %g'%q for q in pts)+'L140 0Z'
    svg(nome,140,6,"<path fill='#f4f1e8' d='%s'/>"%d)
rasgo('ingresso-rasgo-b.svg',0,3);rasgo('ingresso-rasgo-c.svg',1,8)
P="212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232".split()
c=[ord(x)-32 for x in 'SITE NOVO'];k=(104+sum((i+1)*v for i,v in enumerate(c)))%103;x=0;b=''  # Code 128 de verdade: lê "SITE NOVO"
for i,w in enumerate(''.join(P[v] for v in [104]+c+[k])+'2331112'):
    if i%2==0:b+="<path d='M%d 0h%sv10H%dz'/>"%(x,w,x)
    x+=int(w)
svg('ingresso-barras.svg',x,10,"<g fill='#12061f'>%s</g>"%b," preserveAspectRatio='none' shape-rendering='crispEdges'")
