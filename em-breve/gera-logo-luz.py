from PIL import Image,ImageFilter,ImageChops
import numpy as np
L=Image.open('img/logo.png').convert('RGBA'); W,H=L.size; M=150
b=Image.new('RGBA',L.size,(0,0,0,255)); b.alpha_composite(L)
v=np.zeros((H+2*M,W+2*M),'f4'); v[M:M+H,M:M+W]=np.asarray(b.convert('L')).astype('f4')/255
v=np.clip((v-.04)/.9,0,1)
def bl(a,r): return np.asarray(Image.fromarray((a*255).astype('u1')).filter(ImageFilter.GaussianBlur(r))).astype('f4')/255
h,w=v.shape; X=(np.arange(w)-M)/W; Y=(np.arange(h)-M)/H; XX,YY=np.meshgrid(X,Y)
def mix(a,b,t): return a+(b-a)*t[...,None]
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
az,li,ro=[np.array(c,'f4') for c in((.16,.5,1),(.6,.3,1),(1,.12,.56))]
k=XX*.95+YY*.08
cor=mix(mix(np.broadcast_to(az,(h,w,3)),li,sm(.05,.5,k)),ro,sm(.5,.95,k))
perto=bl(v,14); longe=bl(v,48)
yy,xx=np.mgrid[0:h,0:w]; p=11; d=np.hypot((xx%p)-p/2+.5,(yy%p)-p/2+.5)/p; led=1-sm(.14,.36,d)
halo=np.clip(longe*.55+perto*.45,0,1)*(.45+.75*led); halo=np.clip(halo,0,.85)
# some até zero antes da borda
bx=np.minimum(np.minimum(xx,w-1-xx),np.minimum(yy,h-1-yy))/M; halo*=sm(0,.7,bx)
lat=np.zeros_like(v)
for i in range(1,9):
    dx,dy=int(round(-.55*i)),int(round(.9*i)); lat=np.maximum(lat,np.roll(np.roll(v,dy,0),dx,1)*(1-i/8*.45))
# composição com alfa: halo, lateral, frente
halo=np.clip(halo*1.25,0,.9)
escuro=np.clip(bl(v,40)*.9,0,.5)*sm(0,.7,bx)
C=np.zeros((h,w,3),'f4'); A=escuro
def over(C,A,c,a):
    o=a+A*(1-a); return (c*a[...,None]+C*(A*(1-a))[...,None])/np.maximum(o,1e-4)[...,None],o
C,A=over(C,A,cor,halo)
C,A=over(C,A,cor*.8,lat*.95)
tone=np.where(v>.001,1.,1.)
g=np.zeros((h,w,3),'f4'); a0=np.zeros((h,w),'f4'); la=np.asarray(L).astype('f4')/255
g[:]=1; g[M:M+H,M:M+W]=np.where(la[...,3:]>.02,la[...,:3],1)
face=np.clip(v*1.6,0,1)*0; sol=np.zeros((h,w),'f4'); lum=la[...,:3].mean(-1); sol[M:M+H,M:M+W]=la[...,3]*sm(.25,.45,lum)
g=np.clip(g*1.06,0,1)
C,A=over(C,A,g,sol)
I=Image.fromarray((np.dstack([np.clip(C,0,1),np.clip(A,0,1)])*255+.5).astype('u1'),'RGBA')
I.save('img/logo-luz.webp',quality=92,method=6,alpha_quality=95); print(I.size)
