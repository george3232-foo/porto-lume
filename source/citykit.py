"""Porto Lume: geometry and original sign painting for a coastal block. Metres, Z up."""
import os,sys,json,random,math,time
from math import sin,cos,pi,hypot,sqrt,radians,atan2
from pathlib import Path
from contextlib import contextmanager
from PIL import Image,ImageDraw,ImageFont
import numpy as np
OUT=Path(sys.argv[1]);OUT.mkdir(parents=True,exist_ok=True)
SEED=488;random.seed(SEED);choose=random.choice;rr=random.uniform
TAU=2*pi;pm=(-1,1)
# Graded swatches leave an inset margin for filtering; two additional rails per colour for shadow and rim.
colors={
'ink':'242738','ebony':'342838','blueblack':'233645','iron':'46525d','slate':'657280','alum':'acb9b7','zinc':'899f9e','linen':'fff4dd','ivory':'ffedc2','white':'fbf7e9','wax':'d6caa7','sand':'ebc789','wheat':'dba662','camel':'b57b4e','maple':'b46738','cedar':'784334','umber':'472d2b','red':'e74536','ruby':'a33137','rust':'ae4b32','terra':'d76846','peach':'ed9776','rose':'c95459','salmon':'f47a58','papaya':'fd7f34','saffron':'ffb338','sun':'ffda56','mustard':'d69339','lime':'bed161','fern':'86b752','green':'579852','leaf':'43875c','pine':'205755','aqua':'31c7ae','lagoon':'178c91','teal':'14666a','mint':'83d6b4','sage':'91b9a3','ice':'9adce5','sky':'71b7db','azure':'407dc0','deep':'274989','navy':'273a60','plum':'74415a','lavender':'a38cc7','skin':'efa674','honey':'b9673e','umber2':'824532','pale':'ffcb96','pink':'ffb29b','clay':'d38657','denim':'4c719d',
'curb':'e5d6ba','pave':'c9bcaa','stone':'b3a796','clink':'95857c','asphalt':'545866','dust':'62616a','basalt':'394451','coal':'373340','cobble':'817979','cement':'a4a4a0','roadline':'f7edce','tramway':'777675','soil':'b98664','dirt':'9a664d','sea':'208aa2','wake':'86e4df','foam':'defff4','tide':'32b4be','abyss':'144966','base':'16334a','gold':'f4ad4b','grass':'9ab955','metal':'586773','copper':'5bb8ae','bottle':'416f66','coffee':'5f3832','brick':'993f39','tile':'bd5440','pink2':'dd757f','cloud':'f7f3db','rail':'a9a99f','speck':'717681','petrol':'173a51','slip':'95a2a4','work':'eda047','moss':'6f8648','aqua2':'49a9b9','maroon':'852e42'}
shifts={'pane':['34455d','45657c','66849b','82a9b9'],'shop':['253243','1e343e','476373','7fa3a6'],'warm':['583634','bd6741','ffbd63','ffe6ab'],'lag':['176583','1785a6','229db1','4ebcca'],'water':['178197','1d93a7','27a7af','49bec0'],'roofglass':['30394e','42647b','89acbc','afd2d4']}
size=2048;sheet=Image.new('RGB',(size,size),'#333447');rng=np.random.default_rng(SEED);slots={}
def place(name,u,v,im,p=4):
    w,h=im.size;slots[name]=(u+p+.5,size-v-h+p+.5,w-2*p-1,h-2*p-1);sheet.paste(im,(u,v))
def rgb(h):return list(bytes.fromhex(h))
for name,col in list(colors.items())+list(shifts.items()):
    g=col if isinstance(col,list) else [col,col];a=np.array(list(map(rgb,g)),float)
    for j in range(3):
        num=len(slots);x=num%32*64;y=num//32*64
        arr=np.stack([np.interp(np.linspace(0,1,64), np.linspace(0,1,len(g)),p) for p in a.T],axis=-1)[:,None,:]
        # upper ledge, colour, occluded return
        arr=arr*[1,.82,.67][j]+np.array([1.,2.,8.])*j
        arr=arr*np.linspace(1.03,.971,64)[:,None,None]+rng.normal(0,1.45 if name not in ['asphalt','dust','pave','soil','cement'] else 3.15,(64,64,1))
        place((name,j),x,y,Image.fromarray(np.uint8(np.clip(arr,0,255))))
assert len(slots)<=320
font='/usr/share/fonts/truetype/lato/Lato-Black.ttf';cond='/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf';serif='/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
ns=0
def lettering(key,txt,fg='ivory',bg='navy',f=font,scale=.62,edge=False):
    global ns
    im=Image.new('RGB',(512,100),'#'+colors[bg]);ink='#'+colors[fg];d=ImageDraw.Draw(im)
    if edge:d.rectangle((12,10,499,89),outline=ink,width=2)
    face=ImageFont.truetype(f,110);sp=face.getbbox(txt);m=Image.new('L',(sp[2]-sp[0]+4,sp[3]-sp[1]+4));ImageDraw.Draw(m).text((2-sp[0],2-sp[1]),txt,fill=255,font=face)
    m=m.crop(m.getbbox()).resize((445,int(scale*100)),Image.Resampling.LANCZOS);x=(512-m.width)//2;y=(100-m.height)//2;im.paste(ink,(x,y,x+m.width,y+m.height),m)
    place(key,ns%4*512,646+(ns//4)*100,im,5);ns+=1
for param in [
('market','MERCATO','ivory','pine',serif),('diporto','DEL PORTO','sun','teal'),('stn','PORTO  LUME','navy','ivory',font,.59,True),('number','08','navy','sun'),('hotel','HOTEL','ivory','ruby',serif),('oasis','AURORA','ivory','teal',serif,.56,True),('rexx','R E X','sun','ruby'),('cinema','C I N E M A','linen','navy'),('matinee','LA  DOLCE  VITA','navy','ivory',font,.57),('bar','BAR','linen','papaya'),('cafe','CAFFÈ','ivory','brick',serif),('forno','FORNO','linen','terra',serif),('bread','PANE  E  PIZZA','brick','ivory',font,.55),('fiori','FIORI','ivory','pine',serif),('posta','POSTA   AEREA','ivory','navy',font,.65),('garage','H  02','navy','sun'),('mail','AIR MAIL','sun','navy'),('bus08','08   PORTO','white','teal'),('tram03','3    CENTRO','white','ruby'),('via','VIA  MARINA','white','azure',font,.55,True),('works','LAVORI','ink','saffron'),('cargo','LUME CARGO','ivory','deep'),('dock','MOLO   3','navy','ivory',font,.6,True),('lift','5 t','ink','saffron'),('ice','GELATO','white','rose',serif),('fish','PESCE','ivory','teal'),('no','03','white','ruby'),('solo','BUS','sun','asphalt'),('p','P','white','deep'),('harbour','PORTO LUME','ivory','base',serif),('legend','MARINA    /    08','sun','base'),('railnr','1','white','teal'),('plates','27','ivory','navy'),('lane','A2','ink','sun'),('tea','CAFFÈ  LUNA','white','teal',serif),('kilo','A   2','sun','asphalt'),('express','EXPRESS','deep','sun'),('fruit','FRUTTA','pine','ivory'),('roll','OFFICINA','ivory','navy'),('speed','30','ink','white')]:lettering(*param)
for char in 'HOTELREX':
    if 'type_'+char not in slots:lettering('type_'+char,char,'ivory','ruby',font,.73)
# Small cut-paper movie posters, nautical ads, tiled signs and cargo warnings.
for j in range(4):
    im=Image.new('RGB',(256,200),['#f98749','#63c3ca','#263956','#ffd051'][j]);d=ImageDraw.Draw(im)
    if j<3:
        d.ellipse((65+j*16,14,167+j*16,94),fill=['#ffe998','#fff6cb','#fad381'][j]);d.polygon([(0,166),(51,86),(93,116),(172,59),(261,124),(264,200),(0,200)],fill=['#a44545','#177877','#ce5940'][j]);d.polygon([(0,120),(128,148),(256,99),(256,200),(0,200)],fill='#273752')
        for i in [12,56,96,140,183,218]:d.rectangle((i,rr(98,149),i+27,179),fill='#273752');d.rectangle((i+9,152,i+17,161),fill='#ffdc8a')
        d.text((128,179),['SOLE','LIDO','LUNA'][j],font=ImageFont.truetype(font,30),anchor='mm',fill='#fff4d3')
    else:
        for u in range(-32,400,80):d.polygon([(u,0),(u+40,0),(u-55,200),(u-95,200)],fill='#322c35')
    place(('poster1','poster2','poster3','warning')[j],j*256,1846,im,6)
assert ns<=48
sheet.save(OUT/'T_Lume.png',compress_level=5);del sheet

# Batched, closed shells. Corner UVs on a painted palette and a signage bank.
scene=[];name='';district='';t=(0,0,0,1,0);anchors=[];PARK={}
def local(x,y,z):a,b,h,c,s=t;return (a+c*x-s*y,b+s*x+c*y,h+z)
@contextmanager
def move(x=0,y=0,z=0,deg=0):
    global t
    o=t;a=radians(deg);c=cos(a);s=sin(a);t=(*local(x,y,z),c*o[3]-s*o[4],s*o[3]+c*o[4]);yield;t=o

def flush():
    if not name:return
    mesh={'v':verts,'f':faces,'u':uvs,'n':name,'d':district,'i':len(scene)};scene.append([name,district,len(verts),sum(len(f)-2 for f in faces)])
    (OUT/('%03d.mesh'%mesh['i'])).write_text(json.dumps(mesh,separators=(',',':')))

def group(d,n):
    global name,district,verts,faces,uvs
    flush();district=d;name=n;verts=[];faces=[];uvs=[]

def finish():
    flush();assert len(PARK)==11
    (OUT/'motion.json').write_text(json.dumps(dict(actors=actors,shells=semantics)))
    (OUT/'index.json').write_text(json.dumps(dict(scene=scene,anchors=anchors,parking=PARK),indent=1))
    print('City:',len(scene),'objects,',sum(v[2] for v in scene),'vertices,',sum(v[3] for v in scene),'triangles,',len(anchors),'placement samples')
    print('By area:',{d:sum(a[3] for a in scene if a[1]==d) for d in sorted(set(r[1] for r in scene))})

def anchor(kind,x,y,z):anchors.append([kind,name,*[round(a,5) for a in local(x,y,z)]])
def park(i,x,y,z,yaw,job):PARK[i]=[x,y,z,yaw,job]
def sub(a,b):return (a[0]-b[0],a[1]-b[1],a[2]-b[2])
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def norm(p):d=hypot(*p);return tuple(v/d for v in p)
def mix(a,b,q):return tuple(x+(y-x)*q for x,y in zip(a,b))
"""Label source ranges before the exact live mesh capture is batched into glTF."""
actors=[];semantics=[]
def actor(x,y,z,deg,size,stride):actors.append([x,y,z,deg,size,stride])
def mark():
    if not name:return
    kind='';k=int(name[:2]);stack=sys._getframe(2);refs=[];person=False;sgn=0
    while stack:
        if stack.f_code.co_filename.endswith('town.py'):
            refs.append(filesrc[stack.f_lineno-1].strip())
            if stack.f_code.co_name=='passenger':person=True;sgn=stack.f_locals.get('s',0)
        stack=stack.f_back
    if not refs:return
    line=refs[0];last=refs[-1]
    if person:
        part='torso'
        if line.startswith(('box(lay,','pipe(a,b,.085*q')):part='leg'
        elif line.startswith(('pipe(a,b,.101*q','bx=.328','for s in pm:bar((bx,')):part='arm'
        elif any(tok in line for tok in ['1.558*q','1.302*q','1.529*q','1.624*q','1.655*q','1.659*q','1.652*q']):part='head'
        if part in ['arm','leg']:part+='L' if sgn<0 and 'bx' not in line else 'R'
        kind='p%d_%s'%(len(actors)-1,part)
    elif k==23:
        if 'buoy(' in last:kind='buoys'
        elif 'poly([(x,y)' in line:kind='waves'
        elif 'pathbar(' in line:kind='wake'
        else:kind='water'
    elif k==10 and '4.68-i' in line:kind='sock'
    elif k==18 and 'c-.428' in line:kind='flags'
    elif k==26 and 'pallet(-1.53' in last:kind='load'
    elif k==27 and 'with move' not in line and not any(t in last for t in ['14.502','1.597,1.573']):
        kind='crane'
        if '4.668,u*.1' in line:kind='rope'
        if '4.668,0,2.98' in last:kind='hook'
    elif k==28 and ('tree(' in last or 'palm(' in last):kind='garden'
    elif k==21 and '2.133' not in line and '.113,color,10' in line:kind='signals'
    elif k==8 and '-1.573,8.665' in line:kind='clock'
    elif k==13 and 'u,-1.695' in line:kind='marquee'
    elif k==32 and 'gull(' in last:kind='gulls'
    semantics.append([k,len(verts),kind])
filesrc=(Path(__file__).with_name('town.py')).read_text().splitlines()
def solid(rows,k,cap=None,sole=None,side=None):
    mark()
    start=len(verts);q=[v for row in rows for v in row];cnt=len(rows[0]);end=len(q)
    verts.extend([tuple(round(v,5) for v in local(*p)) for p in q])
    def face(ids,key):
        ps=[q[i] for i in ids];a=ps[0];no=cross(sub(ps[1],a),sub(ps[-1],a));ax=max(range(3),key=lambda j:abs(no[j]));u=1 if ax==0 else 0;v=1 if ax==2 else 2
        inv=(ax==0 and no[0]<0) or (ax==1 and no[1]>0);xs=[p[u] for p in ps];ys=[p[v] for p in ps];xl=min(xs);yl=min(ys);w=max(xs)-xl;h=max(ys)-yl
        if key in slots:slot=key
        else:
            # Front and sunlit ribbons retain the brighter value.
            nx=no[0]*t[3]-no[1]*t[4];ny=no[1]*t[3]+no[0]*t[4]
            light=(-.45*nx-.24*ny+.88*no[2])/max(1e-12,hypot(*no));shade=0 if light>.38 else 1 if light>-.21 else 2
            if key in shifts:shade=0
            slot=(key,shade)
        x0,y0,dx,dy=slots[slot];dx/=max(w,.000001);dy/=max(h,.000001)
        faces.append([start+i for i in ids]);uvs.extend((round((x0+((w+xl-x) if inv else (x-xl))*dx)/size,7),round((y0+(y-yl)*dy)/size,7)) for x,y in zip(xs,ys))
    for j in range(len(rows)-1):
        m=cnt*j;sw=k if isinstance(k,str) else k[j]
        for i in range(cnt):
            r=(i+1)%cnt;prop=side.get(i,sw) if side else sw
            face([m+i,m+r,m+r+cnt,m+i+cnt],prop)
    face(list(reversed(range(cnt))),sole or (k if isinstance(k,str) else k[0]));face(list(range(end-cnt,end)),cap or (k if isinstance(k,str) else k[-1]))

def rim(x,y,w,d,b=0):
    u=x-w*.5;v=x+w*.5;r=y-d*.5;s=y+d*.5
    if not b:return [(u,r),(v,r),(v,s),(u,s)]
    b=min(b,w*.42,d*.42);return [(u+b,r),(v-b,r),(v,r+b),(v,s-b),(v-b,s),(u+b,s),(u,s-b),(u,r+b)]
def flat(ps,z):return [(x,y,z) for x,y in ps]
def poly(ps,z,h,k,cap=None):solid([flat(ps,z),flat(ps,z+h)],k,cap)
def box(x,y,z,w,d,h,k,b=0,cap=None):poly(rim(x,y,w,d,b),z,h,k,cap)
def cub(x1,y1,z1,x2,y2,z2,k,b=0,cap=None):box((x1+x2)/2,(y1+y2)/2,z1,x2-x1,y2-y1,z2-z1,k,b,cap)
def roof(x,y,z,w,d,h,k,r=.085,cap=None):
    r=min(r,w*.245,d*.245,h*.82);solid([flat(rim(x,y,w,d,r),z),flat(rim(x,y,w,d,r),z+h-r),flat(rim(x,y,w-r*1.55,d-r*1.55,r*.53),z+h)],[k,k],cap or k)
def taper(x,y,z,w,d,h,w2,d2,k,r=0):solid([flat(rim(x,y,w,d,r),z),flat(rim(x,y,w2,d2,r*.8),z+h)],k)
def sign(x,y,z,w,h,txt,k='ink',d=.062):solid([flat(rim(x,y+d/2,w,d),z-h/2),flat(rim(x,y+d/2,w,d),z+h/2)],k,side={0:txt})
def label(x,y,z,w,d,txt):box(x,y,z-.012,w,d,.016,'coal',cap=txt)
def pathbar(x1,y1,x2,y2,z,w,h,k):
    l=hypot(x2-x1,y2-y1);a=(y2-y1)/l*w*.5;b=(x1-x2)/l*w*.5
    poly([(x1+a,y1+b),(x2+a,y2+b),(x2-a,y2-b),(x1-a,y1-b)],z,h,k)
def stripe(x1,y1,x2,y2,z,w,k='roadline'):pathbar(x1,y1,x2,y2,z-.006,w,.011,k)
def extrusion(points,y,d,k):solid([[(a,y+d/2,b) for a,b in points],[(a,y-d/2,b) for a,b in points]],k)
unit={}
def circle(n,phase=.5):
    if (n,phase) not in unit:unit[n,phase]=[(cos(TAU*(i+phase)/n),sin(TAU*(i+phase)/n)) for i in range(n)]
    return unit[n,phase]
def cyl(x,y,z,r,h,k,n=8,r2=None,cap=None):
    s=r if r2 is None else r2;solid([[(x+u*rad,y+v*rad,zz) for u,v in circle(n)] for zz,rad in [(z,r),(z+h,s)]],k,cap)
def pipe(a,b,r,k,n=7,r2=None,cap=None):
    delta=norm(sub(b,a));w=(0,0,1) if abs(delta[2])<.97 else (0,1,0);u=norm(cross(w,delta));v=cross(delta,u);grid=[(x*u[0]+y*v[0],x*u[1]+y*v[1],x*u[2]+y*v[2]) for x,y in circle(n)]
    solid([[(p[0]+dx*rad,p[1]+dy*rad,p[2]+dz*rad) for dx,dy,dz in grid] for p,rad in [(a,r),(b,r if r2 is None else r2)]],k,cap)
def bar(a,b,w,k):pipe(a,b,w*.70710678,k,4)
def cord(ps,r,k,n=6):
    for i,(a,b) in enumerate(zip(ps,ps[1:])):pipe(mix(a,b,-.012) if i else a,mix(a,b,1.015) if i+2<len(ps) else b,r,k,n)
def ball(x,y,z,w,d,h,k,n=7):
    solid([[(x+u*w*.5*f,y+v*d*.5*f,z+dz*h*.5) for u,v in circle(n,ph)] for dz,f,ph in [(-1,.49,.3),(-.33,.97,.5),(.46,.91,.77),(1,.37,.69)]],k)
def notch(x,y,z,r,h,k):cyl(x,y,z,r,h,k,8,.77*r)
D0='A   •   Quays, streets and foundation';D1='B   •   Lume Centrale';D2='C   •   Shopping streets';D3='D   •   Air mail';D4='E   •   Marina & public transit';D5='F   •   Foreshore & works';D6='G   •   Freight quay';D7='H   •   People & gardens'