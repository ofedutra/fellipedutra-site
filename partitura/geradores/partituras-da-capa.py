# Capa da /partitura: três estilos. Worship = segunda partitura enviada por Fellipe (30/12), do compasso 15 ao Interlúdio;
# Pop e Rock = grooves enviados por Fellipe no mesmo dia.
# A imagem corta a linha de cima; nada foi completado. Letra da música fica fora da página de propósito.
# O svg guarda cada compasso diferente uma vez; data-ordem diz a sequência com as repetições e casas resolvidas.
# O som (pauta.js) e a animação (capa.js) leem este svg.
import re
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
F=TTFont('/home/user/levada/B.otf');gs=F.getGlyphSet();cm=F.getBestCmap()
n=lambda v:('%.1f'%v).rstrip('0').rstrip('.')
gt=lambda v:('%.2f'%v).rstrip('0').rstrip('.')
def gl(cp,e=.04):
    p=SVGPathPen(gs,ntos=n);gs[cm[cp]].draw(TransformPen(p,(e,0,0,-e,0,0)));return p.getCommands()
P='/home/user/fellipedutra-site/partitura.html';html=open(P).read()
velho=re.search(r'(<svg class="n pauta-capa".*?</svg>\s*)+',html,re.S).group(0)
CAB=re.search(r'd="(M\.39\.5C[^"]*)"',html).group(1)
X0,Q,T=55,84,-30;Y=dict(H=-5,o=5,r=0,p=-10,t=5,m=10,c=15,s=25,b=35);PR='Horp'
# grupo = notas do mesmo travessão (tempo, peças); 'r4','r8','r16' = pausas; nota sozinha = colcheia com bandeirola
def oito(*ps): return [[(i/2,p) for i,p in enumerate(ps[:4])],[(2+i/2,p) for i,p in enumerate(ps[4:])]]
A1=oito('Hb','H','Hc','H','H','H','H','H')
A2=oito('Hb','H','Hc','H','H','H','om','H')
B1=oito('Hb','H','Hc','H','Hb','H','Hc','H')
B2=oito('Hb','H','Hc','H','H','Hb','Hc','H')
S2=[[(0,'rcb'),(.5,'rb'),(1,'rb'),(1.5,'rb')]]+[[(k+i/4,'rcb') for i in range(4)] for k in(2,3)]
R1=[[(0,'ob'),(.5,'o'),(.75,'b')],[(1,'oc'),(1.5,'o')],[(2,'o'),(2.25,'b'),(2.5,'ob')],[(3,'oc'),(3.5,'o')]]
I1=oito('rb','rb','r','rb','rc','r','pb','r')
I2=oito('pb','rb','r','rb','rc','r','pb','r')
P4=lambda k,*ps:[(k+i/4,p) for i,p in enumerate(ps)]
# Pop: partitura enviada por Fellipe (30/12), compassos 22 a 35 (A2 e Refrão)
PM=[(2,'Hb'),(2.5,'H'),(3,'Hc'),(3.5,'H')]
PA=[[(0,'Hb'),(.5,'H')],[(1,'Hc'),(1.5,'H'),(1.75,'b')],PM]
PB=oito('Hb','H','Hc','H','Hb','H','Hc','H')
PR1=[[(0,'Hb'),(.5,'Hb')],P4(1,'Hc','b','H','b'),PM]
# Rock: partitura enviada por Fellipe (30/12), compassos 17 a 32 (Refrão 4x, Intro 2x, A2 4x, Refrão 4x). ('q',tempo,peças) = semínima
KQ=[('q',0,'rb'),('q',1,'rcb'),('q',2,'rb'),('q',3,'rcb')]
KV=[('q',0,'rb'),('q',1,'rcb'),[(2,'rb'),(2.5,'c'),(3,'rcb'),(3.5,'c')]]
KA=[P4(0,'Hb','H','H','H'),P4(1,'Hcb','H','H','H'),P4(2,'Hb','H','Hc','H'),P4(3,'Hb','H','Hc','Hc')]
# Fellipe pediu para começar pelo B2; os compassos 15 a 23 (Ponte e A2) estão em gera-2-Ponte-ao-Interludio.py
WC=dict(b1=B1,b2=B2,s1='s1',s2=S2,ref=R1,i1=I1,i2=I2)
# sequência tocada: (marca, compassos, força no começo, força no fim); o "%" repete o compasso anterior
WS=[('B2',['b1','b2','b2','b2','b1','b2'],.76,.88),('',['s1','s2'],.88,.99),
 ('Refrão',['ref']*4*2,1,1),
 ('Interlúdio',['i1','i2']*2,1,1)]
ESTILOS=[dict(id='groove',kit='worship',bpm=68,C=WC,SEQ=WS,txt='Partitura de bateria em 4/4, com as partes B2, Refrão e Interlúdio. Groove de bumbo, caixa e chimbal que cresce até o refrão e segue no prato de condução'),
 dict(id='groove-pop',kit='pop',bpm=102,C=dict(a=PA,b=PB,r=PR1),SEQ=[('A2',['a']*4+['a','a','b','b'],.8,.88),('Refrão',['r']*16,1,1)],txt='Partitura de groove pop em 4/4, com A2 e Refrão. Chimbal em colcheias, caixa nos tempos 2 e 4 e bumbo mais cheio no refrão'),
 dict(id='groove-rock',kit='rock',bpm=150,C=dict(q=KQ,v=KV,a=KA),SEQ=[('Refrão',['q','q','q','v']*4,1,1),('Intro',['q','v','v','v']*2,.97,.97),('A2',['a']*16,.84,.94),('Refrão',['q','q','q','v']*4,1,1)],txt='Partitura de rock em 4/4, com Refrão, Intro, A2 e Refrão. Condução em semínimas com bumbo em todos os tempos e, no A2, chimbal em semicolcheias')]
def faz(E):
    global C,K,estilo
    C=E['C'];SEQ=E['SEQ'];K=list(C);estilo=E['kit']
    ordem=[];forca=[];ens=[]
    for nome,cs,f0,f1 in SEQ:
        if nome: ens.append(f'{len(ordem)*4}:{nome}')
        a,z=0,len(cs)
        for i,c in enumerate(cs):
            fr=lambda j:f0+(f1-f0)*max(0,min(1,(j-a)/(z-a)))
            ordem.append(K.index(c));forca.append(f'{fr(i):.2f}-{fr(i+1):.2f}')
    acento=lambda t,p:.8 if p=='H' and t%.5 else 1 if t%1==0 or p in 'tmcb' and t%.5==0 else .92
    def x(b,t): # nas semicolcheias da virada, um pouco mais juntos para não encostar na barra
        if b<len(K) and t>2 and any(isinstance(g,list) and g[-1][0]==3.75 for g in C[K[b]] if not isinstance(C[K[b]],str)): t=2+(t-2)*.95
        return X0+(b*4+t)*Q
    def cab(p,X):
        y=-5 if p=='o' and estilo=='pop' else Y[p] # pop: chimbal aberto no lugar do chimbal, com o círculo em cima
        if p in PR: return f'<path class="t" d="M{n(X-4.6)} {n(y-4.4)}l9.2 8.8m0-8.8l-9.2 8.8"/>'+(f'<path d="M{n(X-10.5)} -10.6h21v1.2h-21z"/>' if p=='p' else '')
        return f'<path transform="translate({n(X-5.9)} {y}) scale(10)" d="{CAB}"/>'
    def nota(b,t,s,h): return f'<g class="nt" data-b="{b}" data-t="{gt(t)}" data-s="{s}" data-v="{",".join(gt(acento(t,p)) for p in s)}">{h}</g>'
    def trave(b,t,x1,x2,y): return f'<g class="tv" data-b="{b}" data-t="{gt(t)}"><rect class="tr" x="{n(x1)}" y="{n(y)}" width="{n(x2-x1)}" height="5"/></g>'
    pausa=lambda b,t,cp,dx=5,y=20:f'<path transform="translate({n(x(b,t)-dx)} {y})" d="{gl(cp)}"/>'
    corpo=''
    for b,k in enumerate(K):
        comp=C[k];out=[]
        if k=='min': # prato e bumbo em mínima, pausa de semínima, prato e bumbo em semínima
            X=x(b,0);Z=x(b,3)
            out.append(nota(b,0,'pb',f'<path transform="translate({n(X-6)} -10)" d="{gl(0xE0A8)}"/><path d="M{n(X-10.5)} -10.6h21v1.2h-21z"/><path d="M{n(X+4.6)} -36h1.6V34h-1.6z"/><path transform="translate({n(X-5.9)} 35)" d="{gl(0xE0A3)}"/>'))
            out.append(pausa(b,2,0xE4E5));out.append(nota(b,3,'pb',cab('p',Z)+cab('b',Z)+f'<path d="M{n(Z+4.3)} -36h1.6V33.3h-1.6z"/>'))
        elif k=='sem': # semibreve
            X=x(b,0);out.append(nota(b,0,'pb',f'<path transform="translate({n(X-7)} -10)" d="{gl(0xE0A7)}"/><path d="M{n(X-11.5)} -10.6h24v1.2h-24z"/><path transform="translate({n(X-8)} 35)" d="{gl(0xE0A2)}"/>'))
        elif k=='s1': # quatro semínimas
            for t,q in enumerate(['rb','rb','rb','rc']):
                X=x(b,t);out.append(nota(b,t,q,''.join(cab(p,X) for p in q)+f'<path d="M{n(X+4.3)} {T}h1.6V{33.3 if 'b' in q else 13.3}h-1.6z"/>'))
        elif k=='pausa': # contagem: um clique leve por tempo
            out.append(f'<path transform="translate({n(x(b,1.5)-6)} 10)" d="{gl(0xE4E3)}"/>')
            for t in range(4): out.append(f'<g class="nt" data-b="{b}" data-t="{t}" data-s="x"><text class="c" x="{n(x(b,t))}" y="62">{t+1}</text></g>')
        else:
            for g in comp:
                if g[0]=='q':
                    _,t,q=g;X=x(b,t);out.append(nota(b,t,q,''.join(cab(p,X) for p in q)+f'<path d="M{n(X+4.3)} {T}h1.6V{33.3 if 'b' in q else 13.3}h-1.6z"/>'));continue
                if isinstance(g,tuple): out.append(pausa(b,g[0],{'r8':0xE4E6,'r16':0xE4E7}[g[1]],4));continue
                topo=T if len(g)>1 else min(Y[p] for p in g[0][1])-33
                for i,(t,s) in enumerate(g):
                    X=x(b,t);aberto=estilo=='pop';base=max((-5 if aberto and p=='o' else Y[p])-(0 if p in PR else 1.7) for p in s)
                    if all(p in PR for p in s): base-=3.5
                    h=''.join(cab(p,X+(-10.4 if p=='m' and 'o' in s else 0)) for p in s)+(f'<path class="t" d="M{n(X-3)} -39a3 3 0 1 0 6 0a3 3 0 1 0-6 0z"/>' if aberto and 'o' in s else '')+f'<path d="M{n(X+4.3)} {n(topo)}h1.6V{n(base)}h-1.6z"/>'
                    if len(g)==1: h+=f'<path transform="translate({n(X+4.3)} {n(topo)})" d="{gl(0xE240)}"/>'
                    out.append(nota(b,t,s,h))
                    if i:
                        t0=g[i-1][0];out.append(trave(b,t,x(b,t0)+4.3,X+5.9,T))
                        if t-t0<.5 and (g[i+1][0] if i+1<len(g) else int(t)+1)-t<.5: out.append(trave(b,t,x(b,t0)+4.3,X+5.9,T+7.5))
        corpo+=f'<g class="fx" data-b="{b}">'+''.join(out)+'</g>'
    N=len(K);lin=''.join(f'M0 {y}H{n(x(N,0))}' for y in range(0,41,10));bar=''.join(f'M{n(x(b,0)-11.8)} 0V40' for b in range(1,N+1))
    svg=(f'<svg class="n pauta-capa" viewBox="0 -78 381 144" id="{E['id']}"{'' if E['id']=='groove' else ' hidden'} role="img" aria-label="{E['txt']}" data-kit="{E['kit']}" data-c="'
     +';'.join(f'{n(x(b,0))},{Q},0' for b in range(N))+f'" data-ordem="{",".join(map(str,ordem))}" data-forca="{",".join(forca)}" data-ensaio="{";".join(ens)}" data-pausa="{K.index('pausa') if 'pausa' in K else -1}" data-bpm="{E['bpm']}" data-pagina focusable="false"><path class="l" d="{lin}"/><path class="b" d="{bar}"/><path class="cur" d="M-1 -40h2v104h-2z"/><path d="M3 10h5.6v20H3zM11.4 10H17v20h-5.6z"/><text x="24" y="19.6">4</text><text x="24" y="39.6">4</text>{corpo}<text class="ens" x="49" y="-51">{SEQ[0][0]}</text></svg>')
    print(E['id'],len(svg),'bytes;',len(ordem),'compassos;',round(len(ordem)*4/E['bpm']*60),'s;',ens)
    return svg
svgs=[faz(E) for E in ESTILOS]
open(P,'w').write(html.replace(velho,'\n    '.join(svgs)+'\n  '))
open('zz.html','w').write('<meta charset=utf-8><link rel=stylesheet href="/fonts/fonts.css"><link rel=stylesheet href="/partitura.css"><body style="background:#000;color:#fff">'+''.join(re.sub('viewBox="[^"]*"',f'viewBox="{a} -50 1060 120" style="width:1590px;height:180px;position:static;translate:none;overflow:hidden;animation:none"',v).replace(' pauta-capa','').replace(' hidden','') for v in svgs[1:] for a in(0,1008,2016)))
