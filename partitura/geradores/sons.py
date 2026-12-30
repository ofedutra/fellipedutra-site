# Três baterias para a capa da /partitura, montadas de gravações multimicrofone (CC BY 4.0). Uso: python3 kits.py
import subprocess,json,os,base64,sys,numpy as np
from scipy.signal import sosfilt,butter,resample_poly
from concurrent.futures import ProcessPoolExecutor
R=44100;O='/home/user/som/kits/';Z='/home/user/sfzinstruments/'
NS=Z+'wilkinsonaudio.nakeddrums/Wilkinson Audio/Naked Drums/Samples/';I=json.load(open('/home/user/som/naked.json'))
def le(p,ch=2):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-t','6','-f','f32le','-ac',str(ch),'-ar',str(R),'-'],stdout=subprocess.PIPE,check=True).stdout,np.float32).reshape(-1,ch).astype(float)
def biq(x,t,f,g,q=.8):
    A=10**(g/40);w=2*np.pi*f/R;c=np.cos(w);a=np.sin(w)/2/q;s=2*np.sqrt(A)*a
    if t=='pk': b,d=[1+a*A,-2*c,1-a*A],[1+a/A,-2*c,1-a/A]
    if t=='ls': b,d=[A*((A+1)-(A-1)*c+s),2*A*((A-1)-(A+1)*c),A*((A+1)-(A-1)*c-s)],[(A+1)+(A-1)*c+s,-2*((A-1)+(A+1)*c),(A+1)+(A-1)*c-s]
    if t=='hs': b,d=[A*((A+1)+(A-1)*c+s),-2*A*((A-1)+(A+1)*c),A*((A+1)+(A-1)*c-s)],[(A+1)-(A-1)*c+s,2*((A-1)-(A+1)*c),(A+1)-(A-1)*c-s]
    return sosfilt([[*(np.array(b)/d[0]),*(np.array(d)/d[0])]],x,axis=0)
def eq(x,l):
    for e in l:
        x=sosfilt(butter(2,e[1],e[0],fs=R,output='sos'),x,axis=0) if e[0] in('hp','lp') else biq(x,*e)
    return x
def comp(x,lim,r,at,re):
    a=np.abs(x).max(1);e=np.zeros(len(a));v=0;ka=np.exp(-1/(at*R));kr=np.exp(-1/(re*R))
    for i,z in enumerate(a): k=ka if z>v else kr;v=k*v+(1-k)*z;e[i]=v
    return x*(10**(-np.maximum(0,20*np.log10(e+1e-9)-lim)*(1-1/r)/20))[:,None]
# ---- onde está cada microfone ----
def naked(g,lab,vel,i):
    l=[r for r in I[g] if r[0]=='$'+lab];vs=sorted({r[1] for r in l});l=[r for r in l if r[1]==vs[vel]];return le(NS+l[i%len(l)][2])
_ord={}
def giz(raiz,ref):
    def f(mic,peca,pos,i):
        d=raiz+peca+'/'
        if d not in _ord: # ordena as batidas pela força, medida no microfone de referência
            ns=sorted({int(x.split('-')[0]) for x in os.listdir(d)});_ord[d]=[n for _,n in sorted((np.abs(le(f'{d}{n}-{peca}-{ref[peca]}.flac',1)).max(),n) for n in ns)]
        o=_ord[d];n=o[max(0,min(len(o)-1,int(round(pos*(len(o)-1)))-i))];q=f'{d}{n}-{peca}-'
        if mic in('OH','Amb'): a,b=le(q+mic+'L.flac',1),le(q+mic+'R.flac',1);m=min(len(a),len(b));return np.hstack([a[:m],b[:m]])
        return np.repeat(le(q+mic+'.flac',1),2,1)
    return f
D=giz(Z+'drumgizmo.drskit/DrumGizmo/DRSKit/Samples/',dict(Kdrum_with_contact='Kdrum_front',Snare='Snare_top',Hihat_closed='Hihat',Hihat_semi_open='Hihat',Ride_tip='OHR',Crash_left_shank='OHL',Tom1='Tom1',Tom2='Tom2',Tom3='Tom3'))
M=giz(Z+'drumgizmo.muldjordkit/DrumGizmo/MuldjordKit/Samples/',dict(KdrumR='KdrumR',Snare='Snare_top',HihatClosed='Hihat',HihatOpen='Hihat',RideR='OHR',CrashL='OHL',Tom2='Tom2',Tom3='Tom3',Tom4='Tom4'))
def rms(x): a=np.abs(x).max(1);i=np.argmax(a>a.max()*.1);return np.sqrt((x[i:i+int(.15*R)]**2).mean())
def soma(mics,pega,forte,ganhos=None):
    xs=[pega(m) for m in mics];
    if ganhos is None:
        ref=[forte(m) for m in mics];ganhos=[10**(db/20)/rms(x) for (m,db),x in zip(mics.items(),ref)]
    n=max(map(len,xs));y=np.zeros((n,2));base=xs[0].mean(1)[:R//5]
    for k,x in enumerate(xs):
        if k: # polaridade: soma com o microfone próximo sem cancelar o grave
            l=lambda z:sosfilt(butter(2,[50,400],'bp',fs=R,output='sos'),z);m=min(len(base),len(x));c=np.correlate(l(x[:m].mean(1)),l(base[:m]),'full')[m-1:m-1+int(.004*R)]
            if abs(c.min())>1.2*abs(c.max()): x=-x
        y[:len(x)]+=x*ganhos[k]
    return y,ganhos
def acaba(y,seg,eqs,cp=None,sat=1,semi=0,cauda=.5):
    if semi: y=resample_poly(y[:int(seg*1.7*R)],1000,round(1000*2**(semi/12)),axis=0)
    y=eq(y,eqs);y/=np.abs(y).max()
    if cp: y=comp(y,*cp);y/=np.abs(y).max()
    if sat>1: y=np.tanh(y*sat)/np.tanh(sat)
    a=np.abs(y).max(1);i=max(0,np.argmax(a>.06)-int(.0012*R));y=y[i:i+int(seg*R)].copy()
    y[:30]*=np.linspace(0,1,30)[:,None];c=int(cauda*len(y));y[-c:]*=(np.cos(np.linspace(0,np.pi,c))/2+.5)[:,None]
    return y/np.abs(y).max()*.92
# ---- receitas: peça -> (microfones em dB, camadas [(força, nº de versões)], acabamento) ----
def N(m,lab): return lambda pos,i:(lambda g:naked(g,lab,pos[0],pos[1]+i))
def G(f,p): return lambda pos,i:(lambda g:f(g,p,pos,i))
K={}
K[1]=dict(nome='Grande',vol=dict(b=1,c=.95,H=.46,o=.52,r=.5,p=.8,t=.9,m=.92,s=.92),sala=[1.9,.2,dict(c=1,t=.8,m=.8,s=.7,p=.5,r=.25,o=.2,H=.15,b=.06)],p=dict(
 b=(dict(kick_in=0,kick_sub=-1,kick_oh=-11,kick_cr=-9,kick_fr=-9),N(0,'center'),[((2,0),1),((4,0),2)],dict(seg=.75,eqs=[('hp',30),('ls',75,3),('pk',300,-6,.8),('pk',3800,5,.8),('hs',8000,2)],cp=(-14,3,.006,.08),sat=1.5)),
 c=(dict(snare_top1=0,snare_bot=-7,snare_oh=-4,snare_cr=-5,snare_fr=-4),N(0,'center'),[((2,10),2),((4,10),4)],dict(seg=.95,eqs=[('hp',75),('pk',165,3,1),('pk',480,-3,1),('pk',4200,3,.7),('hs',9000,3)],cp=(-16,3.5,.004,.09),sat=1.6,semi=-1.5)),
 H=(dict(hats_oh=0,hats_di=-5,hats_cr=-12,hats_fr=-10),N(0,'closed'),[((1,0),3),((2,0),4)],dict(seg=.38,eqs=[('hp',350),('pk',900,-3,1),('hs',9000,2)],cp=(-20,3,.0005,.03))),
 o=(dict(hats_oh=0,hats_di=-6,hats_cr=-12,hats_fr=-9),N(0,'half'),[((1,0),3),((2,0),3)],dict(seg=.9,eqs=[('hp',350),('pk',900,-3,1),('hs',9000,2)])),
 r=(dict(crash1_oh=0,crash1_cr=-8,crash1_fr=-5),N(0,'edge'),[((0,0),2),((1,0),4)],dict(seg=2.2,eqs=[('hp',260),('pk',480,-2,1),('pk',3800,-2,.8),('hs',9000,1)],cp=(-16,2,.002,.12),semi=-3,cauda=.75)), # Worship: condução tocada na borda, aberta, sem ping
 p=(dict(crash2_oh=0,crash2_cr=-8,crash2_fr=-4),N(0,'edge'),[((2,0),2)],dict(seg=3.6,eqs=[('hp',220),('pk',3600,-2,1),('hs',9000,2)],cauda=.7)),
 t=(dict(tom1_di=0,tom1_oh=-6,tom1_cr=-7,tom1_fr=-4),N(0,'center'),[((1,0),1),((2,0),2)],dict(seg=1.2,eqs=[('hp',60),('ls',140,3),('pk',450,-6,.8),('pk',4000,5,.8)],cp=(-16,3,.006,.12),sat=1.4,semi=-1)),
 m=(dict(tom3_di=0,tom3_oh=-6,tom3_cr=-7,tom3_fr=-4),N(0,'center'),[((1,0),1),((2,0),2)],dict(seg=1.35,eqs=[('hp',50),('ls',110,3),('pk',420,-6,.8),('pk',3800,5,.8)],cp=(-16,3,.006,.12),sat=1.4,semi=-1)),
 s=(dict(tom5_di=0,tom5_oh=-6,tom5_cr=-7,tom5_fr=-4),N(0,'center'),[((2,0),1)],dict(seg=1.5,eqs=[('hp',38),('ls',80,3),('pk',380,-6,.8),('pk',3600,5,.8)],cp=(-16,3,.006,.12),sat=1.4))))
K[2]=dict(nome='Quente',vol=dict(b=1,c=.95,H=.42,o=.48,r=.5,p=.75,t=.9,m=.92,s=.92),sala=[1.2,.13,dict(c=1,t=.8,m=.8,s=.7,p=.4,r=.25,o=.2,H=.15,b=.08)],p=dict(
 b=(dict(Kdrum_front=0,Kdrum_back=-5,OH=-12,Amb=-9),G(D,'Kdrum_with_contact'),[(.55,1),(1,2)],dict(seg=.8,eqs=[('hp',30),('ls',70,3),('pk',280,-5,.8),('pk',3200,6,.8),('hs',8000,2)],cp=(-14,3,.006,.08),sat=1.5)),
 c=(dict(Snare_top=0,Snare_bottom=-7,OH=-5,Amb=-6),G(D,'Snare'),[(.6,2),(1,4)],dict(seg=.7,eqs=[('hp',120),('ls',200,-3),('pk',560,-3,1),('pk',5000,4,.7),('hs',9000,3)],cp=(-16,3,.004,.09),sat=1.4,semi=4.5)),
 H=(dict(OH=0,Hihat=-4,Amb=-10),G(D,'Hihat_closed'),[(.55,3),(1,4)],dict(seg=.38,eqs=[('hp',350),('pk',900,-3,1),('hs',9000,2)],cp=(-20,3,.0005,.03))),
 o=(dict(OH=0,Hihat=-5,Amb=-9),G(D,'Hihat_semi_open'),[(.5,3),(1,3)],dict(seg=.9,eqs=[('hp',350),('pk',900,-3,1),('hs',9000,2)])),
 r=(dict(OH=0,Ride=-8,Amb=-8),G(D,'Ride_tip'),[(.5,2),(1,4)],dict(seg=1.5,eqs=[('hp',300),('pk',420,-3,1),('hs',9000,2)],cp=(-22,4,.0005,.03),cauda=.7)),
 p=(dict(OH=0,Amb=-5),G(D,'Crash_left_shank'),[(1,2)],dict(seg=3.6,eqs=[('hp',220),('hs',9000,2)],cauda=.7)),
 t=(dict(Tom1=0,OH=-7,Amb=-7),G(D,'Tom1'),[(.6,1),(1,2)],dict(seg=1.2,eqs=[('hp',60),('ls',140,2),('pk',450,-6,.8),('pk',3800,6,.8)],cp=(-16,3,.006,.12),sat=1.4)),
 m=(dict(Tom2=0,OH=-7,Amb=-7),G(D,'Tom2'),[(.6,1),(1,2)],dict(seg=1.4,eqs=[('hp',48),('ls',100,2),('pk',420,-6,.8),('pk',3800,6,.8)],cp=(-16,3,.006,.12),sat=1.4)),
 s=(dict(Tom3=0,OH=-7,Amb=-7),G(D,'Tom3'),[(1,1)],dict(seg=1.6,eqs=[('hp',36),('ls',80,2),('pk',380,-6,.8),('pk',3600,6,.8)],cp=(-16,3,.006,.12),sat=1.4))))
K[3]=dict(nome='Seco',vol=dict(b=1,c=.95,H=.42,o=.46,r=.5,p=.75,t=.9,m=.92,s=.92),sala=[.7,.1,dict(c=1,t=.8,m=.8,s=.7,p=.3,r=.2,o=.2,H=.1,b=.05)],p=dict(
 b=(dict(KdrumR=0,OH=-14,Amb=-13),G(M,'KdrumR'),[(.5,1),(1,2)],dict(seg=.6,eqs=[('hp',32),('ls',75,4),('pk',320,-6,.8),('pk',3800,4,.8)],cp=(-14,3,.006,.07),sat=1.6)),
 c=(dict(Snare_top=0,Snare_bottom=-7,OH=-6,Amb=-10),G(M,'Snare'),[(.6,2),(1,4)],dict(seg=.7,eqs=[('hp',85),('pk',190,3,1),('pk',520,-3,1),('pk',4500,3,.7),('hs',9000,2)],cp=(-16,3,.005,.07),sat=1.6)),
 H=(dict(OH=0,Hihat=-2,Amb=-14),G(M,'HihatClosed'),[(.55,3),(1,4)],dict(seg=.34,eqs=[('hp',350),('pk',900,-3,1),('hs',9000,1)],cp=(-20,3,.0005,.03))),
 o=(dict(OH=0,Hihat=-4,Amb=-12),G(M,'HihatOpen'),[(.5,3),(1,3)],dict(seg=.8,eqs=[('hp',350),('pk',900,-3,1),('hs',9000,1)])),
 r=(dict(OH=0,RideR=-6,Amb=-12),G(M,'RideR'),[(.5,2),(1,4)],dict(seg=1.4,eqs=[('hp',300),('pk',420,-3,1),('hs',9000,1)],cp=(-22,4,.0005,.03),cauda=.7)),
 p=(dict(OH=0,Amb=-8),G(M,'CrashL'),[(1,2)],dict(seg=3.2,eqs=[('hp',220),('hs',9000,1)],cauda=.7)),
 t=(dict(Tom2=0,OH=-9,Amb=-11),G(M,'Tom2'),[(.6,1),(1,2)],dict(seg=1,eqs=[('hp',60),('ls',140,2),('pk',450,-6,.8),('pk',4000,4,.8)],cp=(-16,3,.006,.1),sat=1.5)),
 m=(dict(Tom3=0,OH=-9,Amb=-11),G(M,'Tom3'),[(.6,1),(1,2)],dict(seg=1.1,eqs=[('hp',50),('ls',110,2),('pk',420,-6,.8),('pk',4000,4,.8)],cp=(-16,3,.006,.1),sat=1.5)),
 s=(dict(Tom4=0,OH=-9,Amb=-11),G(M,'Tom4'),[(1,1)],dict(seg=1.3,eqs=[('hp',38),('ls',80,2),('pk',380,-6,.8),('pk',3800,4,.8)],cp=(-16,3,.006,.1),sat=1.5))))
ALVO=dict(b=-11.5,c=-13.5,H=-25,o=-20.5,r=-24.5,p=-16.5,t=-14,m=-14,s=-14) # volume médio dos primeiros 100 ms, em dB
def peca(a):
    kn,p=a;mics,fab,cam,fim=K[kn]['p'][p];g=None;res=[];log=[]
    forte=fab(cam[-1][0],0)
    for ci,(pos,nv) in enumerate(cam):
        for i in range(nv):
            y,g=soma(mics,fab(pos,i),forte,g);y=acaba(y,**fim);f=f'{O}{kn}-{p}{ci}{i}.mp3'
            subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar','44100','-i','-','-c:a','libmp3lame','-b:a','128k','-map_metadata','-1',f],input=y.astype(np.float32).tobytes(),check=True)
            res.append((f'{p}{ci}{i}',base64.b64encode(open(f,'rb').read()).decode()))
    X=np.abs(np.fft.rfft(y.mean(1),R))**2;b=10*np.log10(np.array([X[lo:hi].sum() for lo,hi in [(20,120),(120,500),(500,2500),(2500,8000),(8000,20000)]])/X.sum()+1e-9)
    e=np.cumsum((y**2).sum(1));v=20*np.log10(np.sqrt((y[:4410]**2).mean()));alvo=-20.5 if (kn,p)==(1,'r') else ALVO[p];K[kn]['vol'][p]=0;res.append(('vol',round(float(min(1.25,10**((alvo-v)/20))),2)));return kn,res,f"{kn}{p} rms100 {20*np.log10(np.sqrt((y[:4410]**2).mean())):.1f} e95 {np.searchsorted(e,.95*e[-1])/R:.2f}s {X.argmax()}Hz {b.round().astype(int)}"
if __name__=='__main__':
    os.makedirs(O,exist_ok=True);qs=[int(x) for x in sys.argv[1:]] or [1,2,3];T=[(k,p) for k in qs for p in K[k]['p']];S={k:{} for k in qs}
    CRED={1:'Naked Drums, de Wilkinson Audio',2:'DRSKit, de DrumGizmo e DRSDrums',3:'MuldjordKit, de Lars Muldjord (DrumGizmo)'}
    with ProcessPoolExecutor(6) as ex:
        for k,r,l in ex.map(peca,T): K[k]['vol'][l[1]]=r.pop()[1];S[k].update(r);print(l,'vol',K[k]['vol'][l[1]])
    ESTILO={1:('worship','','bcHorptms'),2:('pop','-pop','bcH'),3:('rock','-rock','bcHr')} # estilo, arquivo e só as peças que ele usa
    for k in qs:
        e,suf,usa=ESTILO[k];f=f'{O}partitura-bateria{suf}.js';so=lambda d:{n:v for n,v in d.items() if n[0] in usa}
        open(f,'w').write(f'/* Batidas gravadas: {CRED[k]}. Licença CC BY 4.0 (creativecommons.org/licenses/by/4.0). Mixadas e equalizadas para esta página. */\n(window.BATERIAS=window.BATERIAS||{{}}).{e}='+json.dumps(dict(vol=so(K[k]['vol']),sala=[*K[k]['sala'][:2],so(K[k]['sala'][2])],som=so(S[k])),separators=(',',':'))+';\n');print(f,os.path.getsize(f))
