from PIL import Image,ImageDraw,ImageFilter,ImageChops
W,H=1200,1798
B=ImageFilter.GaussianBlur
def poly(draws,blur,cresce=0):
    m=Image.new('L',(W,H),0);d=ImageDraw.Draw(m)
    for k,a in draws: getattr(d,k)(a,fill=255)
    if cresce: m=m.filter(ImageFilter.MaxFilter(cresce*2+1))
    return m.filter(B(blur))
cym=poly([('polygon',[(330,-60),(262,60),(215,180),(207,270),(222,380),(262,460),(320,540),(400,615),(480,680),(600,735),(760,757),(900,742),(1050,692),(1260,570),(1260,-60)])],10)
man=poly([('polygon',[(492,700),(495,850),(520,1000),(545,1070),(470,1110),(455,1798),(1080,1798),(1090,1700),(1200,1700),(1200,1170),(1120,1090),(900,1000),(850,930),(850,820),(820,700)])],12)
face=poly([('ellipse',(530,760,800,1180))],70)
box=poly([('rectangle',(120,1065,470,1640))],12)
hat=poly([('ellipse',(430,1235,1260,1400)),('rectangle',(790,1000,870,1260)),('rectangle',(800,1380,860,1798)),('rectangle',(860,1030,930,1140)),('polygon',[(1080,860),(1180,850),(1260,980),(1260,1190),(1110,1130),(1080,1000)])],12,9)
haste=poly([('polygon',[(425,-20),(515,-20),(470,1060),(420,1798),(330,1798),(385,1060),(405,560)]),('polygon',[(100,650),(210,630),(215,740),(150,860),(90,1798),(10,1798),(110,860)]),('polygon',[(200,670),(480,520),(700,400),(780,360),(780,440),(500,580),(220,710)])],12,9)
d=Image.new('L',(W,H),30)
for m,v in((man,120),(box,165),(cym,190),(hat,192),(haste,204)): d=Image.composite(Image.new('L',(W,H),v),d,m)
d=ImageChops.add(d,ImageChops.multiply(face,ImageChops.multiply(man,Image.new('L',(W,H),45))))
frente=ImageChops.lighter(ImageChops.lighter(man,box),ImageChops.lighter(cym,ImageChops.lighter(hat,haste)))
Image.merge('RGB',(d,cym,ImageChops.invert(frente))).resize((400,599),Image.LANCZOS).save('img/cover2-mapa.png',optimize=True)
Image.blend(Image.open('img/cover2.jpg').convert('RGB'),Image.merge('RGB',(d,cym,ImageChops.invert(frente))),.5).resize((600,899)).save('/tmp/map.png')
