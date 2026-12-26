"""Full-size construction library for the ten new vehicles. X aft, Y starboard, Z up.
All sweeps have closed ends. Finish strips share intentionally stacked trim coordinates.
"""
import json,math,os,sys
from pathlib import Path
from math import pi,cos,sin,tan,radians,hypot,sqrt
import numpy as np
from PIL import Image,ImageDraw,ImageFont
out=Path(sys.argv[1]);A=lambda x:np.asarray(x,dtype=float);SIDES=(-1,1);TAU=2*pi
INK='coal';D='dark';S='steel';G='glass';W='white';C='vanilla';F='wind';Y='gold';B='black';R='red';T='tire';H='amber';L='lemon';M='chrome';Q='graphite'
# colour series. Painted, clear, trimmed and highlighted surfaces.
colors={'jade':'22b5a1','sea':'11576c','indigo':'4756bd','royal':'226bce','lemon':'ffc446','gold':'efa536','red':'ed3e32','claret':'ab2642','mango':'ff7136','field':'93c94a','leaf':'4eab59','blue':'265e9b','navy':'253b65','milk':'f3f2e8','vanilla':'ffe5b2','mint':'56dfce','cocoa':'834635','brick':'c24d2b','wine':'7d2231','grape':'635175','slate':'617584','bone':'e7dbca','orange':'fb5725','butter':'fed96c'}
# Each strip lists top, middle, foot. All colours are authored in display space.
grad={
 'coal':'342d36 221f22 19181a','black':'201e20 171619 121214','graphite':'675a65 413940 29252c','dark':'4b424c 312b30 1b191b',
 'steel':'babdc4 817c82 4d4853','chrome':'ffffff c5cbc5 6f626d','brass':'ffeda2 e99942 95582a','tire':'5c5059 312a30 1c1a1c','sidewall':'7a6977 493e47 3a2f37',
 'wind':'493e50 999195 d3d8d3 f8fff9 ffffff','glass':'2b2530 554855 3c3442 211f25','skylight':'c0e3eb 869aab 55556b 363749',
 'reverse':'796770 bfc5c2 f8fffc','white':'817079 c9cfcb ffffff','lamp':'79696d c9d0ca f8fff9','amber':'ffd267 fc972f b85021','stop':'ff8463 d93422 7b2325',
 'leather':'b67b54 754332 442730','nickel':'e2d6cf 95888b 504552','jadeLight':'afffff 5dece0 1aa6a1','oxide':'ab6353 793932 53292d','dusk':'332935 271f2b 141217',
}
labels={}
def rgb(s):return list(bytes.fromhex(s))
def legend(name,text,bg='201d23',fg='fff0c0',kind='type'):
    labels[name]=(text,bg,fg,kind);return name
for n,t in [('port','08   PORT'),('portside','08  •  PORT'),('busno','08'),('city','CITY LINE'),('lorry','PX  24'),('farm','V  36'),('lift','2.5 t'),('dig','HX  07'),('engine','Nº  6'),('tram','3   OLD TOWN'),('route','3'),('scoot','95'),('tug','MIRA'),('plane','N-41')]:legend(n,t)
legend('busband','08  /  CITY LINE','13675f','ffe9b5');legend('aero','NX • 41','ffd04f','18284c');legend('post','EXPRESS','ffbf3e','233163','wing');legend('wingmark','','3446a5','ffdb66','wing');legend('chev','','201e23','ffc24e','bars');legend('cargo','24','f5a02a','302831');legend('hull','MIRA','173665','fae6bd');legend('lifering','','f05d2f','fff5e3','buoy');legend('stripe','','c33226','fff3dc','bars');legend('turbine','AIR  MAIL','283b67','ffda6c');legend('race','41','f4ba36','1d315c')
WID=4096;HH=2048;SLOTS={};PAL={};
def atlas():
    sheet=Image.new('RGB',(WID,HH),'#262128');rnd=np.random.default_rng(364)
    def insert(key,x,y,im,pad=4):
        w,h=im.size;SLOTS[key]=[x+pad,HH-y-h+pad,w-2*pad,h-2*pad];sheet.paste(im,(x,y))
    def band(key,ramp):
        j=len(PAL);PAL[key]=ramp;f=np.linspace(0,1,192);t=np.linspace(0,1,len(ramp));a=A(ramp)
        im=np.stack([np.interp(f,t,p) for p in a.T],axis=1)[:,None,:];v=np.arange(128)[None,:,None]
        img=im*(1.+.013*np.sin(.062*v)+.006*np.sin(.118*v+.1*np.arange(192)[:,None,None]))+rnd.normal(0,.72,(192,128,1))
        insert(key,j%32*128,192*(j//32),Image.fromarray(np.uint8(np.clip(img,0,255))))
    for key,h in colors.items():
        base=A(rgb(h));
        for i,k in enumerate([.45,.575,.68,.82,1,1.08]):
            p=base*k+np.array([1.,1.5,6.])*(1-k)*2
            if i==5:p=p*.79+np.array([255,201,145])*.23
            band(key+str(i),[p*1.04,p*.969,p*.995 if i<3 else p*.926])
    for key,h in grad.items():band(key,list(map(rgb,h.split())))
    for j,(key,(s,bg,fg,kind)) in enumerate(labels.items()):
        im=Image.new('RGB',(512,160),'#'+bg);d=ImageDraw.Draw(im);c='#'+fg
        if kind=='wing':
            w=140 if s else 242;mid=12+w*.5 if s else 256;h=59
            for sg in [-1,1]:
                for k in range(3):
                    yy=38+21*k;end=(.55-k*.123)*w
                    d.polygon([(mid+sg*(.18*w),yy),(mid+sg*end,yy),(mid+sg*(end-.065*w),yy+14),(mid+sg*(.18*w),yy+14)],fill=c)
            d.polygon([(mid,26),(mid+w*.167,53),(mid+w*.167,104),(mid,131),(mid-w*.167,104),(mid-w*.167,53)],fill=c)
            d.line([(mid-w*.128,58),(mid,76),(mid+w*.128,58)],fill='#'+bg,width=5);d.line([(mid,76),(mid,113)],fill='#'+bg,width=4)
        if kind=='bars':
            for jx in range(-120,620,105):d.polygon([(jx,0),(jx+55,0),(jx-45,160),(jx-100,160)],fill=c)
        if s:
            font=ImageFont.truetype('/usr/share/fonts/truetype/lato/Lato-Heavy.ttf',146)
            mark=Image.new('L',(1600,200));ImageDraw.Draw(mark).text((4,0),s,fill=255,font=font,anchor='lt');mark=mark.crop(mark.getbbox())
            xoff=164 if kind=='wing' else 0;w0=512-xoff;f=.63 if len(s)<5 else .53
            mark=mark.resize((int(w0*.84),int(160*f)),Image.Resampling.LANCZOS);im.paste(c,(xoff+(w0-mark.width)//2,(160-mark.height)//2,xoff+(w0+mark.width)//2,(160+mark.height)//2),mark)
        insert(key,j%8*512,1280+j//8*160,im,5)
    assert len(PAL)<=32*6 and len(labels)<=32
    sheet.save(out/'T_Transit.png',compress_level=4)
atlas()
VEH=[];sub='Coachwork';datum=None
normalize=lambda v:v/max(np.linalg.norm(v),1e-12)
def axes(vec):
    v=normalize(A(vec));w=A([0,0,1]) if abs(v[2])<.98 else A([0,1,0]);u=normalize(np.cross(w,v));return u,np.cross(v,u)
def ler(a,b,t):return A(a)*(1-t)+t*A(b)
def rot(p,a):return (p[0]*cos(a)-p[1]*sin(a),p[0]*sin(a)+p[1]*cos(a))
def contour(x,y,w,h,k):
    a=w/2;b=h/2;k=min(k,a*.93,b*.93)
    if not k:return [(x-a,y-b),(x+a,y-b),(x+a,y+b),(x-a,y+b)]
    return [(x-a+k,y-b),(x+a-k,y-b),(x+a,y-b+k),(x+a,y+b-k),(x+a-k,y+b),(x-a+k,y+b),(x-a,y+b-k),(x-a,y-b+k)]
def zplan(z,q):return [(x,y,z) for x,y in q]
def lateral(y,q):return [(x,y,z) for x,z in q]
def front(x,q):return [(x,y,z) for y,z in q]
def off(q,d):return A(q)+A(d)
def shrink(q,f):return ler(np.mean(q,axis=0),A(q),f)
def coord(p):return np.round(A(p),6).tolist()

def vehicle(idx,name,kind,sky=0):
    global veh,sub
    veh={'n':idx,'name':name,'kind':kind,'parts':{},'sky':sky};VEH.append(veh);group('Coachwork')
def group(n):
    global sub
    sub=n

def solid(rows,wall,base=None,top=None,wrap=False):
    # one typed mesh assembly per logical part. Separate islands stay independently selectable with L.
    rows=A(rows);n=rows.shape[1];N=len(rows);ps=rows.reshape(-1,3);mid=ps.mean(axis=0)
    if n<3:raise ValueError((veh['name'],sub,'short profile'))
    m=veh['parts'].setdefault(sub,{'v':[],'f':[],'u':[],'p':[]});start=len(m['v']);m['v']+=coord(ps)
    zmin=ps[:,2].min();zmax=ps[:,2].max()
    def facet(ind,k,flip=False):
        if k is None:raise ValueError((sub,wall))
        vert=ps[ind];raw=np.cross(vert[1]-vert[0],vert[-1]-vert[0]);nr=normalize(raw)
        if not wrap and nr@(vert.mean(axis=0)-mid)<0:nr=-nr
        if not wrap and flip:nr=-nr
        if np.linalg.norm(raw)<1e-12:
            cr=np.cross(vert-vert[0],np.roll(vert,-1,axis=0)-vert).sum(axis=0);nr=normalize(cr)
        if k in colors:
            v=nr[2];shade=0 if v<-.58 else 1 if v<-.08 else 2 if v<.18 else 3 if v<.45 else 5 if v<.88 else 4
            k+=str(shade)
        sx,sy,w,h=SLOTS[k];ax=np.argmax(abs(nr))
        if ax==2:uv=vert[:,[0,1]].copy()
        elif ax==0:uv=vert[:,[1,2]].copy();uv[:,0]*=np.sign(nr[0])
        else:uv=vert[:,[0,2]].copy();uv[:,0]*=-np.sign(nr[1])
        den=np.ptp(uv,axis=0);uv=(uv-uv.min(axis=0))/np.maximum(den,.00000001)
        if k in ('chrome','graphite','coal','steel','tire','sidewall','brass','nickel','reverse','lamp','dark','leather') and ax!=2 and zmax-zmin>.0001:
            uv[:,1]=(vert[:,2]-zmin)/(zmax-zmin)
        uv=uv*[w,h]+[sx,sy];uv/=[WID,HH]
        m['f'].append([start+i for i in ind]);m['u']+=np.round(uv,7).tolist();m['p'].append(1 if k in ('wind','glass','lamp','chrome','white','reverse','skylight') else 2 if k in ('black','tire','coal','sidewall','dark','graphite','dusk') else 0)
    for j in range(N if wrap else N-1):
        ks=wall[j] if type(wall) in (tuple,list) else wall
        for i in range(n):
            u=(j+1)%N;t=(i+1)%n
            facet([j*n+i,j*n+t,u*n+t,u*n+i],ks[i] if type(ks) in (tuple,list) else ks)
    if not wrap:
        facet(list(reversed(range(n))),base or wall);facet(list(range(n*(N-1),N*n)),top or base or wall)

def plate(q,v,k,e=None,base=None):solid([off(q,v),q],e or k,base or e or k,k)
def box(c,d,k,r=0,e=None,t=None,foot=None):
    x,y,z=c;w,l,h=d
    if r==0:solid([zplan(z+a*h,contour(x,y,w,l,0)) for a in (-.5,.5)],k,foot or k,t or k)
    else:
        r=min(r,h*.4,w*.32,l*.32);r2=r*.76
        rows=[zplan(z-h/2+zz,contour(x,y,w-2*f,l-2*f,max(r*.4,r-f*.51))) for zz,f in [(0,r2),(r2,0),(h-r2,0),(h,r2)]]
        solid(rows,[k,k,e or k],foot or k,t or k)

def hull(dims,wall,base,top):solid([zplan(z,contour(x,y,w,l,k)) for x,y,z,w,l,k in dims],wall,base,top)
def extrude(p,s,mid,k,end=None,wall=None):
    solid([lateral(mid-s/2,p),lateral(mid+s/2,p)],wall or k,end or k,end or k)
def beam(a,b,w,d,k):
    a=A(a);b=A(b);u,v=axes(b-a);q=[(u*x*w+v*y*d)*.5 for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    solid([q+a,q+b],k)
def cyl(a,b,r,k,n=12,end=None,r2=None,begin=None,angle=0):
    a=A(a);b=A(b);u,v=axes(b-a);p=A([u*cos(angle+i*TAU/n)+v*sin(angle+i*TAU/n) for i in range(n)])
    solid([a+p*r,b+p*(r2 or r)],k,begin or k,end or k)
def post(x,y,z,h,r,k,n=12,**kw):cyl((x,y,z),(x,y,z+h),r,k,n,**kw)
def turned(o,v,profile,shades,ends=None,n=20,phase=None):
    o=A(o);v=normalize(A(v));u,w=axes(v);p=pi/n if phase is None else phase;q=A([u*cos(p+i*TAU/n)+w*sin(p+i*TAU/n) for i in range(n)])
    rows=[o+v*d+q*r for d,r in profile];solid(rows,shades,*(ends or [None,None]),wrap=not ends)

def pane(q,offset,k=G,b=.092,deep=.028,edge=INK):
    q=A(q);v=normalize(A(offset));i=shrink(q,1-b)
    solid([q-v*deep,q+v*.009,i+v*.012,i+v*.005],[edge,edge,D],edge,k)
def sidepanel(s,y,p,k,b=.09):pane(lateral(s*y,p),(0,s,0),k,b)
def window(s,y,x,z,w,h,k=G,r=.04,b=.094):sidepanel(s,y,contour(x,z,w,h,r),k,b)
def decal(s,y,x,z,w,h,k,d=.024):plate(lateral(s*y,contour(x,z,w,h,.0)),(0,-d*s,0),k,INK if k in labels else k)
def sign(x,y,z,w,h,k,side=-1,depth=.034):plate(front(x,contour(y,z,w,h,min(.012,h*.11))),(-side*depth,0,0),k,INK if k in labels else k)
def rod(a,b,r,k,n=8):cyl(a,b,r,k,n)
def line(points,r,k,n=8):
    for i,(a,b) in enumerate(zip(points,points[1:])):
        extension=normalize(A(b)-A(a))*r*.39
        rod(A(a)-extension if i else a,A(b)+extension if i<len(points)-2 else b,r,k,n)
def lamp(c,r,v=(-1,0,0),k='lamp'):
    turned(c,v,[(d*r,w*r) for d,w in [(-.48,.84),(-.04,1),(.14,.97),(.22,.83),(.18,.76),(.27,.71)]],[INK,Q,D,M,k],[B,k],16)
def wheel(x,y,r,w,side=1,tread=False,hub=M,z=None):
    z=r if z is None else z;v=(0,side,0);o=(x,y,z);n=20 if r>.205 else 16;cr=r/cos(pi/n);a=w/2
    treadcount=16
    if tread:cr=(r-.039)/cos(pi/n)
    profile=[(-a*.99,.57),(-a*1.0,.81),(-a*.79,.965),(-a*.62,1),(a*.62,1),(a*.89,.93),(a,.82),(a*1.02,.75),(a*.991,.71),(a*.98,.61),(a*1.02,.59),(a*1.1,.54),(a*1.14,.308),(a*1.06,.281)]
    turned(o,v,[(q,u*cr) for q,u in profile],[D,T,T,INK,T,T,'sidewall','sidewall',D,INK,hub,hub,M],[D,'reverse' if hub==M else hub],n)
    if tread:
        for j in range(treadcount):
            theta=(j+.5)*TAU/treadcount
            co,si=cos(theta),sin(theta);e=A([co,0,si]);tan=A([-si,0,co]);ac=A([0,1.,0]);u=A(o)
            for p in SIDES:
                m=u+e*(cr-.072);q=[m+tan*dt+ac*(p*dw) for dt,dw in [(-r*.075,.004),(r*.035,.004),(r*.15,w*.49),(-r*.006,w*.49)]]
                solid([q,off(q,e*((r-.15*r*sin(pi/treadcount))/cos(pi/treadcount)-cr+.072))],D,D,T)
        cyl((x,y+side*a*1.023,z),(x,y+side*a*1.23,z),cr*.178,D,10,hub)
        for j in range(6):
            a0=j*pi/3;cx=x+cos(a0)*cr*.39;cz=z+sin(a0)*cr*.39
            cyl((cx,y+side*a*1.097,cz),(cx,y+side*a*1.18,cz),max(.013,r*.032),S,6,M)

def axle(x,y,r,w,tread=False,hub=M,z=None):
    h=r if z is None else z
    cyl((x,-y,h),(x,y,h),r*.26,INK,10)
    for s in SIDES:wheel(x,y*s,r,w,s,tread,hub,z)

def mirror(x,y,z,s):
    line([(x+.18,s*(y-.04),z+.14),(x-.08,s*(y+.16),z+.17),(x-.16,s*(y+.18),z)],.022,INK)
    box((x-.156,s*(y+.19),z-.049),(.092,.165,.29),D,.036)
    sign(x-.103,s*(y+.19),z-.047,.122,.238,'reverse',1)
def arch(x,y,z,r,s,k=D):
    ang=np.radians([7,38,66,114,142,173]);a=[(x+r*cos(t),z+r*sin(t)) for t in ang];b=[(x+r*1.195*cos(t),z+r*1.195*sin(t)) for t in ang[::-1]]
    extrude(a+b,.085,s*y,k,k,Q)

def stripe(x,y,z,l,w,k):
    for s in SIDES:decal(s,y,x,z,l,w,k,.035)
def wheelhouse_pair(x,y,z,r):
    for s in SIDES:
        arch(x,y,z,r,s);cyl((x,s*(y-.385),z),(x,s*(y-.233),z),r*.913,D,16,INK)

def wipers(x,y,z,l,h,x2=None):
    for s in SIDES:
        arm=(x,s*y,z);tip=(x2 or x,s*y+l,z+h)
        beam(arm,tip,.021,.021,INK);beam((tip[0],tip[1]-l*.65,tip[2]-.025),(tip[0],tip[1]+l*.38,tip[2]+.025),.017,.033,D)

def save():
    for veh in VEH:
        d=veh['parts'];print('%02d'%veh['n'],veh['kind'],len(d),'parts',sum(sum(len(f)-2 for f in p['f']) for p in d.values()),'tris',flush=True)
    (out/'fleet.json').write_text(json.dumps(VEH,separators=(',',':')))