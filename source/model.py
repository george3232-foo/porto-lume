"""R:TN / model construction. Coordinates measured in 5 mm units in a body-local frame."""
from math import pi,cos,sin,sqrt,radians
import json, sys, os
from pathlib import Path
import numpy as np
DRAW=[];P={}; FIN={}; DENS={};STEP=int(sys.argv[1]) if len(sys.argv)>1 else 2
ROOT=Path(__file__).resolve().parent.parent
DEST=Path(sys.argv[2]) if len(sys.argv)>2 else ROOT
A=np.array

def ler(a,b,t):return tuple((1-t)*A(a)+t*A(b))
def add(a,b):return tuple(A(a)+A(b))
def move(L,v):return [add(p,v) for p in L]
def mean(L):return tuple(np.mean(L,axis=0))
def inset(L,t,dx=0,c=None):
    if c is None:c=mean(L)
    return [add(ler(p,c,t),dx) for p in L]
def cutrect(u,v,a,b,r):
    return [(u-a+r,v-b),(u+a-r,v-b),(u+a,v-b+r),(u+a,v+b-r),(u+a-r,v+b),(u-a+r,v+b),(u-a,v+b-r),(u-a,v-b+r)]
def circ(u,v,r,n,ph=0):return [(u+r*cos(ph+i*2*pi/n),v+r*sin(ph+i*2*pi/n)) for i in range(n)]
def rect(u,v,a,b):return [(u-a,v-b),(u+a,v-b),(u+a,v+b),(u-a,v+b)]
def yz(x,uv):return [(x,u,v) for u,v in uv]
def xz(y,uv):return [(u,y,v) for u,v in uv]
def xy(z,uv):return [(u,v,z) for u,v in uv]
def bil(q,u,v):return ler(ler(q[0],q[1],u),ler(q[3],q[2],u),v)
def flip(p,s):return p[0],p[1]*s,p[2]
def lat(L,s):return [flip(p,s) for p in L]
def nam(s):return '.L' if s==-1 else '.R'

def sw(name,col,finish='Enamel',density=1.):
    P[name]=col;FIN[name]=finish;DENS[name]=density

def ramp(axis,*stops):
    def sample(x,y,z):
        v=axis(x,y,z) if callable(axis) else (x,y,z)[axis]
        keys,cs=zip(*stops)
        if np.isscalar(v):v=x*0+v
        return np.stack([np.interp(v,keys,chan) for chan in zip(*(rgb(c) for c in cs))],axis=-1).astype('f')
    return sample

def rgb(h):return tuple(bytes.fromhex(h.strip('#')))
def tone(src):return (lambda x,y,z:np.array(rgb(src),'f')+0*x[...,None]) if type(src)==str else src
def wash(src,axis,*stops):
    f=tone(src); k,w=zip(*stops)
    def fn(x,y,z):
        v=(x,abs(y),z)[axis]
        return f(x,y,z)*np.interp(v,k,w).astype('f')[...,None]
    return fn

def pal(p,typ,den=1.):
    for n,v in p.items():sw(n,v,typ,den)

pal(dict(ink='1b191c',seam='211d21',trim='201f21',shadow='181718',gasket='242224',black='161618',well='232123',deep='1d1d1d',shoe='262428',graph='393238',iron='473b44',glint='70616c',pip='a0babb'),'Rubber',.66)
for k in ['black','shadow','well','deep']:DENS[k]=.28
pal(dict(edge='ff8059',fringe='ff6246',lip='ff9a6b',ruby='a72020',red='cf2825',brick='7d1e22',wine='621a1d',orange='ed362c',coral='fb4535',seal='662124',amber='ffb754',smoke='422c2e'),'Enamel')
sw('door',ramp(2,(55,'9b2927'),(90,'971d20'),(135,'8b1f22'),(162,'882324'),(190,'8c2122')))
sw('wing',wash(ramp(2,(85,'851c1b'),(119,'8c2020'),(164,'812323')),0,(-147,1.24),(-133,1.03),(-66,1.),(58,.94)))
sw('tailRed',wash(ramp(2,(107,'711d1c'),(157,'821e21'),(199,'882224')),0,(360,.92),(474,1.04),(538,.97),(625,1.18)))
sw('rocker',wash(ramp(2,(54,'76181d'),(65,'90292b'),(84,'993532'),(100,'94312f')),0,(105,.91),(207,1.04),(336,1.0)))
sw('shoulder',wash(ramp(0,(44,'fc4735'),(98,'f73f30'),(185,'e43029'),(251,'d72b26'),(356,'cc2925'),(396,'d62926')),2,(160,1.07),(208,1.0),(230,.98)))
sw('rail',ramp(0,(-155,'ff7957'),(31,'ff714f'),(184,'f94436'),(333,'ed392d'),(472,'df3328'),(625,'bc2925')))
sw('spear',ramp(0,(-151,'fe4839'),(-62,'f94635'),(35,'ed392d'),(91,'f44331')))
sw('hood',wash(ramp(0,(-170,'ff493a'),(-80,'e6352c'),(-18,'d72c28'),(31,'ba2923')),1,(0,1.01),(90,1.012),(133,.98)))
sw('hoodLine',ramp(0,(-160,'9f281f'),(20,'721f1e')))
sw('sail',wash(ramp(0,(360,'c52623'),(438,'c12420'),(520,'b3221f'),(626,'9a2221')),2,(178,.93),(220,1.0),(300,1.04)))
sw('quarter',ramp(0,(366,'ca2423'),(405,'c12423'),(435,'be2623'),(462,'e4382b')))
sw('pillar',ramp(2,(197,'a82522'),(226,'c52524'),(270,'e33429'),(309,'fa4637')))
sw('roof',wash(ramp(0,(161,'ff553f'),(195,'fb4034'),(255,'dd2d25'),(310,'cf2a22'),(380,'ac2220'),(439,'a41e21')),1,(0,.99),(98,1),(137,1.07)))
sw('shade',ramp(0,(367,'901d21'),(401,'8b1b21'),(454,'7c1f22')))
sw('boot',ramp(0,(558,'571b23'),(580,'721922'),(617,'b52321'),(636,'e7362c')))
sw('hatch',ramp(0,(433,'ad2b29'),(448,'773231'),(520,'772523'),(570,'891f1f'),(585,'bf3028')))
sw('sideGlass',wash(ramp(0,(95,'332c30'),(159,'382e35'),(207,'50424c'),(311,'40343b'),(354,'392f35'),(393,'32292f'),(439,'211e20')),2,(200,.81),(236,1.),(273,1.05),(292,.86)),'Glass',1.35)
sw('sky',wash(ramp(2,(194,'ffffff'),(211,'ffffff'),(225,'f3f9f4'),(243,'d8dcd4'),(261,'b8b3af'),(282,'887c80'),(298,'5b4e57'),(313,'423942')),1,(0,1.02),(89,1),(155,.96)),'Glass',1.75)
sw('backglass',ramp(0,(443,'1d1d1d'),(501,'222022'),(543,'272426'),(583,'211f21')),'Glass',1.3)
sw('screenSeal',ramp(2,(187,'4b424b'),(256,'3a3137'),(305,'563f47')),'Rubber')
sw('archTop',ramp(2,(52,'1b1a1b'),(106,'231f20'),(138,'40373e'),(147,'5b4f57'),(162,'5e5059'),(174,'352f32')),'Rubber')
sw('arch',ramp(2,(61,'1d1c1c'),(130,'292526'),(149,'3c3438'),(177,'302a2d')),'Rubber')
sw('archEdge',ramp(2,(80,'1e1d1e'),(125,'3b3539'),(150,'7b6b75'),(182,'5b5056')),'Rubber')

class Part:
    def __init__(self,title,group='01 • Coachwork',wheel=None):
        self.name=title; self.group=group; self.verts=[]; self.faces=[]; self.idx={};self.side=1; self.wheel=wheel;DRAW.append(self)
    def ix(self,p):
        q=tuple(round(float(i),5) for i in flip(p,self.side))
        if q not in self.idx:self.idx[q]=len(self.verts);self.verts.append(q)
        return self.idx[q]
    def face(self,k,*vs):
        assert k in P,k
        ix=list(dict.fromkeys(self.ix(p) for p in vs))
        if len(ix)<3: return
        self.faces.append([k,ix])
    def strip(self,k,a,b,loop=False):
        assert len(a)==len(b)
        for j in range(len(a) if loop else len(a)-1):
            h=(j+1)%len(a);self.face(k if type(k)==str else k[j], a[j],b[j],b[h],a[h])
    def solid(self,L,ks,caps=None):
        for i in range(len(L)-1): self.strip(ks if type(ks)==str else ks[i],L[i],L[i+1],True)
        if caps is not None:
            self.face(caps[0],*L[0]);self.face(caps[1],*L[-1]);
        else:self.strip(ks if type(ks)==str else ks[-1],L[-1],L[0],True)
        return self
    def plate(self,outer,v,k,wall='seam',back='shadow'):
        return self.solid([move(outer,v),outer],wall,[back,k])
    def check(self):
        from collections import Counter
        E=Counter(tuple(sorted((j,k))) for _,f in self.faces for j,k in zip(f,f[1:]+f[:1]))
        bd=[(self.verts[j],self.verts[k],v) for (j,k),v in E.items() if v!=2]
        if bd: print(self.name, len(bd),'border edges',bd[:8]);return False
        return True

def case(name,L,ks,caps,group):return Part(name,group).solid(L,ks,caps)
def box(name,outline,v,front,group,edges='seam',back='shadow'):return Part(name,group).plate(outline,v,front,edges,back)
def pieces(k):return [o for o in DRAW if o.group.startswith(k)]
body=Part('Rosso • Monocoque')
# Belt landmarks and shared vertices at both sides of the roof, arches and doors
T=(-150,160,156); N=(-162,0,156); H=(-157,106,156); L=(-144,165,146); LB=(-128,165,88)
G0=(-95,181,90);G1=(-72,187,133);G2=(-58,190,145);G3=(53,202,155);G4=(74,201,143)
D1=(63,202,166.5);D2=(383.4,208,181.5);D3=(116,192,61);D4=(343.6,194,65);D5=(367,167,219.5)
M1=ler(D1,D3,.777);M2=ler(D2,D4,.786)
A0=(100,181,199.5); A1=(206,134,306.5); C1=(390,134,301.4); C2=(433,156,242); C3=(407,163,223); C4=(466,178,236.4); C5=(429,182,214)
J=(600,188,122); K=(625,188,194); Q=(574,200,117)
U1=(379,207,157);U2=(397,207,169);U3=(519,205,174);U4=(536,204,165)
C=(5,0,195); D=(18,127,193); E=(65,161,198)
W0=(42,0,195.5);W1=(52,109,196.2);W2=(161,0,307.5);W3=(176,120,304.5)
R0=(168,0,313);R1=(179,122,311.4);R2=(188,132,309);R3=(179,0,313.5);R4=(195,127,313.4)
R5=(444,129,316);R6=(444,0,315);R7=(442,117,308);R8=(442,0,307.5)
B0=(450,0,304);B1=(450,115,304);B2=(457,121,299);B3=(565,162,214);B4=(576,151,205);B5=(576,0,205)
BT=(625,0,194);RB=(600,0,122);NB=(-152,0,146);ND=(-136,0,88)
under=[LB,G0,G1,G2,G3,G4,D3,D4,U1,U2,U3,U4,Q,J]
# Dark joints are part of the topology. Preserve the cut lines through the highlights.
def offset(p,d):return add(p,(d,0,d*.045))
for s in [-1,1]:
    body.side=s; f=body.face; strip=body.strip
    # leading edge, tapered hood inset and cheek
    f('hood',N,H,D,C)
    h0=add(H,(0,.52,0));h1=add(D,(4.9,5,-.5)); f('hoodLine',H,h0,h1,D)
    f('spear',h0,T,E,h1);f('hood',D,h1,E,W1,W0,C)
    # glass base facets with the return into the A post
    f('edge',N,H,h0,T,L,NB);f('brick',NB,L,LB,ND)
    toe=ler(L,D1,.06);toe2=ler(LB,G0,.30)
    f('red',L,toe,toe2,LB); f('wing',toe,D1,G3,G2,G1,G0,toe2)
    f('wing',D1,G4,G3)
    front0=offset(D1,5); front1=offset(A0,5);rear0=offset(D2,-5);rear1=offset(D5,-5)
    fu=ler(D1,A0,.25);fl=ler(L,T,.61); f('rail',L,toe,D1,fu,fl); f('spear',T,fl,fu,A0,E)
    f('seam',D1,front0,front1,A0,fu)
    f('ink',D1,G4,D3,M1,front0)
    # door stamping with rocker, convex shoulder, narrow top reflection
    f('door',front0,rear0,M2,M1); f('rocker',M1,M2,D4,D3)
    f('shadow',rear0,D2,U1,D4,M2); f('seam',rear0,rear1,D5,D2)
    belt=[front0,rear0]; sill=[front1,rear1];bl=[ler(*p,.13) for p in zip(belt,sill)];bh=[ler(*p,.935) for p in zip(belt,sill)]
    strip('rail',belt,bl);strip('shoulder',bl,bh);strip('rail',bh,sill)
    t1=ler(D2,D5,.14);t2=ler(D2,K,.79);t3=ler(t2,C5,.102)
    f('tailRed',D2,U1,U2,U3,U4,Q,J,K,t2);f('rail',D2,t2,t3,t1)
    f('ruby',t2,K,t3);f('sail',t1,t3,C4,C5,D5)
    f('sail',t3,K,C4);
    # replace broad highlight with a thin rim and an inner red triangular facet
    i4=ler(C4,C2,.19); i5=ler(C5,C3,.22)
    f('quarter',D5,C3,C2,i4,i5);f('rail',i5,i4,C4,C5,D5)
    f('wine',C1,C2,C4); f('sail',C1,C4,K,R5)
    # Side glass and its black border. Divider at the leading vent, tapered rear post.
    a=ler(A0,A1,.125); b=ler(A0,A1,.76);c=ler(C1,C2,.43); l1=ler(front1,rear1,.282)
    low0=add(ler(A0,A1,.12),(1,-3,-6));low1=add(l1,(-10,-3,4));low2=add(l1,(4,-4,4));low3=add(rear1,(-1,-2,4)); low4=add(D5,(0,-2,4));low5=add(C3,(-1,-2,3))
    high0=(192,144,279);high1=(208,141.5,280.5);high2=(353.6,140,280);high3=(388,140,278);high4=add(C2,(-4,-2,1))
    f('ink',A0,front1,l1,low1,low0,a);f('ink',l1,rear1,low3,low2,low1);f('ink',rear1,D5,low4,low3);f('ink',D5,C3,low5,low4)
    f('trim',C3,C2,high4,low5);f('deep',a,b,high0,low0);f('deep',b,A1,C1,c,high3,high2,high1,high0);f('ink',c,C2,high4,high3)
    f('sideGlass',low0,low1,high0);f('ink',low1,low2,high1,high0);f('sideGlass',low2,low3,high2,high1);f('seam',low3,low4,high2);f('sideGlass',low4,low5,high4,high3,high2)
    # Split shared door-top edge at the vent foot
    for _,idx in body.faces:
        u,v,w=[body.ix(p) for p in [front1,rear1,l1]]
        if u in idx and v in idx and w not in idx:
            n=idx.index(u); idx.insert(n+1 if idx[(n+1)%len(idx)]==v else idx.index(v)+1,w)
    f('pillar',A0,a,b,A1,R2,W3,E)
    # windshield: broad central panel, two narrower corners and wrapping gasket
    gl0=(48.9,0,201);gl1=(60,108,201.2);gl2=(71.942,150,204);gl3=(173.116,112,298);gl4=(159,0,301);gl5=(163,116,296)
    strip('screenSeal',[W0,W1,E,W3,W2],[gl0,gl1,gl2,gl3,gl4]);f('sky',gl0,gl1,gl3,gl4);f('sky',gl1,gl2,gl3)
    f('lip',W2,W3,R1,R0);f('edge',W3,R2,R1);f('edge',R0,R1,R4,R3);f('fringe',R1,R2,A1,R4)
    # roof gutters, rear inset panel and rail
    sr0=(375,0,311.9);sr1=(375,104,311.9);sr2=(384,116,312); sr3=(406,128,310.3)
    f('roof',R3,R4,sr2,sr1,sr0);f('roof',R4,A1,C1,sr3,sr2);f('roof',sr2,sr3,R5,R7);f('orange',C1,R5,sr3)
    f('shade',sr0,sr1,sr2,R7,R8);f('coral',R7,R5,R6,R8)
    # rear panel, recessed trapezoidal glass
    f('hatch',R6,R5,B2,B1,B0);f('sail',R5,K,B3,B2);f('boot',B5,B4,B3,K,BT)
    g0=(457,0,297);g1=(457,111,297);g2=(463,116,292.37615);g3=(561,153,216.85321);g4=(566,145,213);g5=(566,0,213)
    strip('ink',[B0,B1,B2,B3,B4,B5],[g0,g1,g2,g3,g4,g5]);f('backglass',g0,g1,g2,g3,g4,g5)
    f('brick',BT,K,J,RB)
    # roll under the outer panels to form four genuine arch returns
    inner=[(x,0,z) for x,y,z in under];inner[0]=ND;strip('well',under,inner)

# Axle tunnel; the top lives inside the coachwork, the darker sills beneath the crease.
case('Floorpan • Box section',[xz(t,[(-131,68),(-94,41),(86,24),(489,33),(554,56),(564,87),(557,116),(-117,104)]) for t in (-125,125)],'deep',['shadow','shadow'],'02 • Running gear')
for s in [-1,1]:
    rocker=[(88,173,64),(94,166,49),(359,166,52),(371,173,72)]
    case('Sill return'+nam(s),[lat(rocker,s),lat([(92,117,80),(97,117,30),(355,117,34),(366,117,79)],s)],'deep',['deep','shadow'],'02 • Running gear')

# Extruded, faceted flare and sill unit. The back edge keys into the steel wing.
for s in [-1,1]:
    outer=[G0,G1,G2,G3,G4,D3,D4,U1,U2,U3,U4,Q]
    inner=[(-98,188,55),(-61,202,128),(-52,208,134),(47,222,142),(56,221,132),(105,197,50),(354,199,53),(394,221,145),(405,222,151),(513,221,157),(522,220,152),(554,204,99)]
    peak=[add(p,(-1 if i<5 else 1, v, -4.8 if i in (1,2,3,4,7,8,9,10) else -2)) for i,(p,v) in enumerate(zip(outer,[7,16,20,20,16,4,4,15,19,19,15,7]))]
    ridge=[ler(p,q,.133) for p,q in zip(peak,inner)]
    a=[add(p,(0,-5,4)) for p in outer];a[0]=(-98,174,93);a[-1]=(575,194,122)
    lining=[add(p,(0,-16,1)) for p in inner];bury=[add(p,(0,-15,6)) for p in outer]
    ob=Part('Basalt • Wing extensions'+nam(s),'02 • Running gear');ob.side=s
    rails=[a,outer,peak,ridge,inner,lining,bury];keys=['seam','archTop','archEdge','arch','well','well','well']
    # return at the two free ends, avoid a bridge over the openings
    for i,row in enumerate(rails):ob.strip(keys[i],row,rails[(i+1)%len(rails)])
    for i in [0,-1]:ob.face('arch',*[row[i] for row in rails])

# Running gear uses level wheel axes. 'wheel' is (axle,side); wheel coordinates are relative to the axle in x and z.
def wheelProfile(o,profile,colors,n=24,caps=None):
    rings=[xz(d,circ(0,0,r,n,pi/n)) for r,d in profile]
    o.solid(rings,colors,caps)

def capGrad(*stops):return ramp(2,*stops)
sw('rubber',capGrad((-72,'1c1b1c'),(-35,'211f20'),(28,'393136'),(70,'5b4c55')),'Rubber',.78)
sw('tread',capGrad((-73,'1d1c1c'),(0,'211e22'),(31,'262327'),(73,'423b41')),'Rubber',.49)
sw('tyreBand',capGrad((-57,'3b3036'),(-3,'41383e'),(31,'51454d'),(60,'72646e')),'Rubber',1.2)
sw('rim',capGrad((-56,'181818'),(-12,'1b1b1b'),(35,'333233'),(59,'4c4248')),'Rubber')
sw('moon',capGrad((-42,'665961'),(-35,'796c73'),(-26,'928788'),(-11,'b6b6af'),(1,'c9cec7'),(18,'e8eee8'),(35,'f8fdfa'),(41,'ffffff')),'Alloy',1.7)
sw('dish',capGrad((-23,'fbfffb'),(-18,'e5eae4'),(-5,'c3c7bf'),(6,'aca9a4'),(19,'887c80'),(23,'76696c')),'Alloy',2.)
sw('scallop',capGrad((-24,'ffffff'),(0,'d7dad5'),(21,'fffcff')),'Alloy')
R=72/cos(pi/24)
for i in [0,468]:
    where='Front' if i==0 else 'Rear'
    for s in [-1,1]:
        namw=where+nam(s);grp='03 • '+namw;axis=(i,s)
        tyre=Part('Rubber • '+namw,grp,axis)
        wheelProfile(tyre,[(44,155),(60,155),(69,159),(R,164),(R,193),(69.6,200),(59,205),(56,206),(53,204),(49,202),(45,202),(43,199),(43,159)],['shadow','tread','tread','tread','rubber','rubber','tyreBand','tyreBand','rim','rim','rim','shadow','shadow'])
        rim=Part('Steel wheel • '+namw,grp,axis); wheelProfile(rim,[(42.2,153),(45,157),(45,196),(42,202),(40,203)],['deep','rim','rim','ink'],caps=['well','deep'])
        cap=Part('Moon disc • '+namw,grp,axis);wheelProfile(cap,[(40,198),(41.4,202.7),(39,205.7),(23,208),(21.4,207),(18,204.9)],['seam','moon','moon','scallop','dish'],32,['deep','dish'])
    axle=Part('Axle • '+where,'02 • Running gear',(i,1));wheelProfile(axle,[(16,-159),(16,159)],'shadow',12,['deep','deep'])
# The two end assemblies are sloped in side elevation. Dimensions from the low camera and end crops.
FR='04 • Facia';RE='05 • Tail';GL='06 • Glass & hardware';RO='07 • Roof';UND='02 • Running gear'
sw('blackout',ramp(2,(65,'1c1a1c'),(91,'211e20'),(116,'292728'),(135,'343033'),(150,'201e21')),'Rubber')
sw('chin',ramp(2,(25,'7d2225'),(32,'923630'),(47,'81221f'),(65,'52191b')))
sw('bumper',ramp(2,(55,'3a3337'),(70,'2a2527'),(80,'242225'),(86,'554650')),'Rubber')
sw('chinLip',ramp(2,(84,'6e1c1c'),(96,'96211f'),(102,'da2c23')))
sw('barBack',ramp(2,(91,'272427'),(102,'383035'),(116,'262327'),(122,'181618')),'Rubber')
sw('rearblack',ramp(2,(123,'393236'),(148,'231e21'),(176,'181619'),(188,'151516')),'Rubber')
sw('apron',ramp(2,(58,'a02c29'),(73,'8a1f20'),(86,'711e1f'),(100,'5d191a')))
sw('rubyRed',ramp(2,(131,'9b2021'),(142,'832721'),(154,'5f1c1f'),(156,'9d2721'),(175,'752120'),(178,'b22821')),'Optics',2)
sw('topRed',ramp(2,(152,'ae2621'),(166,'8d211e'),(178,'762020')),'Optics',2)
sw('rubyRim',ramp(2,(133,'de3228'),(150,'952422'),(180,'d92b24')),'Optics',2)
sw('indicator',ramp(2,(63,'b95421'),(68,'a3471e'),(73,'984d21'),(74,'fdb43c'),(78,'ffbc56')),'Optics',3.)
sw('taAmber',ramp(2,(134,'ffb65c'),(136,'bc4c20'),(151,'903020'),(157,'78271d')),'Optics',2.6)
sw('marker',ramp(2,(110,'ed9631'),(119,'b36920'),(128,'844214')),'Optics',3)
sw('garnet',ramp(2,(147,'c1261f'),(151,'982924'),(159,'8b2523'),(166,'411b1b')),'Optics',3)
sw('jewel',ramp(2,(105,'ffffff'),(118,'e0e6e0'),(129,'bbb9b5'),(139,'8b8083')),'Alloy',3)
sw('vault',ramp(2,(84,'63545c'),(91,'40373d'),(112,'2d282b'),(134,'211f21'),(150,'493d44')),'Rubber',1.7)
sw('bright',ramp(2,(89,'fcfffe'),(98,'e9efe9'),(116,'ced2cb'),(129,'b4b1ac'),(140,'908285'),(145,'6a5f67')),'Optics',2.45)
sw('reflect',ramp(2,(89,'8d8086'),(103,'d0d2cd'),(126,'ffffff'),(146,'ffffff')),'Alloy',2.)
sw('white',ramp(2,(61,'d0d0ca'),(73,'a59d9c'),(95,'696165')),'Optics',1.8)
sw('oxide','3b3238','Alloy')
# dark sheet metal behind the suspension, aligned to the openings, forward lip hidden by bumper
for s in [-1,1]:
    for i in [0,468]:
        profile=[(-106,77),(-84,125),(-60,148),(49,155),(75,130),(104,68),(74,49),(-64,53)] if i==0 else [(-119,74),(-78,151),(-36,171),(49,175),(108,119),(83,61),(45,46),(-81,46)]
        case('Wheel tub • '+('Front' if not i else 'Rear')+nam(s),[xz(t*s,[(x+i,z) for x,z in profile]) for t in (114,136 if not i else 142)],'well',['shadow','well'],UND)

def silhouette(half):return [(y,z) for y,z in half]+[(-y,z) for y,z in reversed(half)]
def face3(fn,L,d=0):return [(fn(y,z,d),y,z) for y,z in L]
def fg(y,z,d):return -141-.231*(z-88)+abs(y)*.028-d
def bg(y,z,d):return 602+.352*(z-122)+d
# rolled grille recess, open centre lined in black lacquer
mask=silhouette([(149,87),(164,106),(161,138),(156,147),(147,149.5)])
gm=[face3(fg,mask,-10),face3(fg,mask,2),face3(fg,inset(mask,.04),4),face3(fg,inset(mask,.096),4),face3(fg,inset(mask,.13),2)]
case('Grille • Return and reveal',gm,['deep','vault','trim','blackout'],['well','blackout'],FR)
# bright eyebrow on the red raised crossmember beneath the lights
for s in [-1,1]:
    def across(y0,y1,z0,z1):return [(y0*s,z0),(y1*s,z0),((y1-7)*s,z1),(y0*s,z1)]
    for j,shape in enumerate([across(.5,61,88,98),across(61.3,119,88,98)]):
        if j==1:shape[-1]=(55*s,98)
        top=[(y,z if z<90 else 95.5) for y,z in shape]
        case(('Centre rib' if not j else 'Outside rib')+nam(s),[face3(fg,shape,-1.5),face3(fg,shape,6.2),face3(fg,top,9.3)],['brick',['brick','brick','red','red']],['wine','chinLip'],FR)
    # three stepped bezel surfaces, floating silver inner face and a faceted lens
    def lamp(d,r):return face3(fg,circ(128*s,116.8,r,16,pi/16),d)
    bowls=[lamp(d,r) for d,r in [(-3,30),(3.8,34.2),(7,34.5),(9,31.8),(9.5,28.8),(8,27.4),(9.6,25.3)]]
    case('Roundel • Headlight'+nam(s),bowls,['seam','vault','arch','vault','iron','reflect'],['well','bright'],FR)
    # amber and ruby side markers, inset framed hexagons
    for b,(X,Y,Z) in enumerate([(-111,176,119),(581,196.5,158.5)]):
        def lens(r,o):
            return [(x,s*(Y+(x-X)*(-.26 if b else .345)+(z-Z)*.039+o),z) for x,z in circ(X,Z,r,6,pi/6)]
        case(('Garnet reflector' if b else 'Revolving side marker')+nam(s),[lens(7.9,-8),lens(9.4,2),lens(8.4,3.2),lens(6.9,3.4),lens(6.25,4.4)],['trim','iron','ink' if b else 'iron','ruby' if b else 'amber'],['deep','garnet' if b else 'marker'],RE if b else FR)

def shield(r,d):return face3(fg,circ(0,122,r,6,pi/6),d)
case('Medallion • Six facets',[shield(16,-1),shield(19,4),shield(16.8,6.5),shield(15.6,7.4)],['deep','seam','iron'],['trim','jewel'],FR)

# Full-width bumpers with turned ends. The four main courses include the narrow top catch light.
bar=Part('Bumper • Front blade',FR)
# extrusion along Y ends with a tapered, swept cheek over each return
for s in [-1,1]:
    def bump_slice(x,fw,back,z):
        return [(x-8,fw,z+29),(x-8,fw,z+25),(x-2,fw*.97,z+3),(x,fw*.97,z),(back,fw*.94,z+2),(back,fw*.935,z+31)]
    e0=bump_slice(-170,0,-114,56);e1=bump_slice(-157,134,-109,56);e2=bump_slice(-144,194,-98,56);bar.side=s
    bar.strip(['graph','bumper','iron','shadow','deep','iron'],e0,e1,True);bar.strip(['graph','bumper','iron','shadow','deep','iron'],e1,e2,True);bar.face('bumper',*e2)
    def bf(t):return [(-164+(abs(y)-134)*.165+.246*(85-z)-t,y,z) for y,z in rect(133*s,70,29-t*.57,8.9-t*.54)]
    case('Amber • Indicator'+nam(s),[bf(-5),bf(2.4),bf(4),bf(5.3),bf(6.7)],['deep','iron','black',['iron','amber','amber','iron']],['trim','indicator'],FR)

case('Apron • Front valance',[[(-125-(z-30)*.67,y,z) for y,z in silhouette([(157,30),(183,55),(183,61)])],[(-110 if z<36 else -115,y,z) for y,z in silhouette([(158,30),(180,56),(178,69)])]],'brick',['chin','wine'],FR)
# stylised towing recess and lower edge
hookcut=[(-71,29),(-76,44),(-89,49),(-103,44),(-107,29)]
box('Tow socket • Pocket',[(-129-(z-30)*.67,y,z) for y,z in hookcut],(12,0,0),'shadow',FR,'deep')
case('Tow loop • Red enamel',[yz(-126,circ(-89,36.4,13.2,8,pi/8)),yz(-146,circ(-89,37.4,12.8,8,pi/8)),yz(-146,circ(-89,37.4,8,8,pi/8)),yz(-126,circ(-89,36.4,8.8,8,pi/8))],['ink',['ink','ink','ink','ink','ruby','red','red','ruby'],'wine','brick'],None,FR)
# rear black panel, number-plate pocket, split-lens tail lights and lower trim
rearSil=silhouette([(194,122),(194,170),(190,185)])
case('Tail panel • Ribbed black',[face3(bg,rearSil,-6),face3(bg,rearSil,5),face3(bg,inset(rearSil,.022),7.4)],['ink','deep'],['well','rearblack'],RE)
box('Hatch • Plate reveal',face3(bg,silhouette([(85,125),(74,183.4)]),8.3),(-4.8,0,0),'blackout',RE,'seam')
box('Hatch • Garnish',face3(bg,silhouette([(193,120),(194,126.5)]),8.9),(-7,0,0),'ruby',RE,'red')
for s in [-1,1]:
    def tail(v,d):return face3(bg,[(s*y,z) for y,z in v],d)
    q=[(90,134),(187.2,134),(184,178),(90,178)];
    case('Tail light • Bezel'+nam(s),[tail(inset(q,-.1),4),tail(inset(q,-.1),9),tail(q,11),tail(inset(q,.069),12)],['seam','deep','rubyRim'],['wine','rubyRed'],RE)
    for j,(a,b,z1,z2,k) in enumerate([(92,182.5,156,176,'topRed'),(92,149,136,155,'rubyRed'),(149.5,184.2,136,155,'taAmber')]):
        l=[(a,z1),(b,z1),(b-(1.5 if j==2 else .05),z2),(a,z2)]
        case(['Brake','Tail','Turn'][j]+' • Fresnel'+nam(s),[tail(l,10),tail(l,12.7),tail(inset(l,.055),13.5)],['brick',['amber' if j==2 else 'red','ruby','ruby','ruby']],['wine',k],RE)

def stern(y,extra):
    return [(636+extra,y,119),(632+extra,y*.985,100),(615+extra,y*.94,92),(575,y*.90,92),(567,y,116)]
rbar=Part('Bumper • Rear blade',RE)
for s in [-1,1]:
    rbar.side=s;face=stern(200,1);rbar.strip(['barBack','deep','shadow','deep','graph'],stern(0,0),face,True);rbar.face('barBack',*face)
shRear=silhouette([(131,61),(185,94),(177,100)])
case('Apron • Rear valance',[[(541+(.3*(z-61)),y,z) for y,z in shRear],[(576+.84*(z-61),y,z) for y,z in shRear]],'brick',['brick','apron'],RE)
for s in [-1,1]:
    def revshape(a,b,off):
        return [(578+.84*(z-61)+off,y,z) for y,z in [(s*91+y,77+z+(y*.16 if s==1 else 0)) for y,z in rect(0,0,a,b)]]
    case(('Auxiliary • Reversing light' if s==1 else 'Auxiliary • Fog light')+nam(s),[revshape(24,10.9,-6),revshape(24,11,3),revshape(21,9.5,5)],['trim','graph'],['deep','white' if s==1 else 'brick'],RE)
# downturned, hollow tailpipe with dark throat
pipe=Part('Exhaust • Rolled outlet',RE)
def tip(x,r):return yz(x,circ(-116,56.4-(x-557)*.084,r,10,pi/10))
pipe.solid([tip(527,8.6),tip(615,8.6),tip(616,8.8),tip(623,8.8),tip(624,6.75),tip(588,7.2)],['oxide','iron','iron','graph','ink'],['shadow','black'])
box('Exhaust • Recess',[(578.4+.84*(z-61),y,z) for y,z in [(-130,60),(-122,69),(-106,69),(-97,60)]],(-6,0,0),'black',RE)
# Roof panel with lifted rear lip, dark gasket, illuminated antenna and vent recess
sw('sunTop',wash(ramp(0,(213,'ff764e'),(219,'ff5a3a'),(232,'ff4a39'),(260,'fa4837'),(317,'fd4231')),1,(0,1.0),(82,.99),(94,.93)))
sw('whip',ramp(2,(309,'19191b'),(324,'242023'),(345,'44383f'),(361,'736371')),'Alloy',2.2)
sw('mirrorRed',ramp(2,(198,'9d3129'),(211,'912722'),(229,'7b2221'),(236,'b52224')))
sw('mirrorGlass',ramp(2,(204,'fafffd'),(211,'e4ece5'),(226,'95908f'),(236,'4b4149')),'Glass',1.7)
sw('mend',ramp(2,(87,'707d82'),(106,'5a6871'),(140,'424855')),'Enamel',2)
sw('sticker',ramp(2,(196,'e5f7f1'),(204,'b7d7d0'),(214,'8ea9a1'),(222,'50545b'),(227,'4d464e')),'Print',2.5)
sw('taxStripe','efffff','Print',3)
sw('heater',ramp(2,(210,'e09a45'),(244,'cf8133'),(285,'dfa148'),(305,'efb967')),'Optics',3.2)
sw('filament','ef9e43','Optics',3.5)
sw('sliver','f46a4c','Enamel')
sw('cast',ramp(2,(166,'772527'),(211,'6f2928')))
sw('frit',ramp(2,(180,'393436'),(190,'3b343a'),(200,'4b4148')),'Rubber')

def flap(inset,d,angle):
    return [(x-.039*(96-abs(y)),y,313.65+d+angle*(x-213)) for x,y in cutrect(264,0,55-inset,99-inset,11)]
case('Vent • Rubber gasket',[flap(-1,-7,-.002),flap(-1,.2,-.004),flap(2,1,-.004),flap(7,1.6,-.004)],['wine','wine','seam'],['shade','deep'],RO)
case('Vent • Tilt roof',[flap(6.5,-2,-.002),flap(6.5,.95,.104),flap(8,2,.104),flap(13,2.7,.104)],['deep','ink',['ruby','ruby','red','orange','orange','fringe','edge','fringe']],['shadow','sunTop'],RO)

def tube(name,group,profile,n,material,colors):
    v=A(profile[-1][0])-A(profile[0][0]);v=v/np.linalg.norm(v);p=np.cross(v,A([0.,1.,0.]));p/=np.linalg.norm(p);q=np.cross(v,p)
    return case(name,[[tuple(A(pt)+r*(cos(k*2*pi/n)*q+sin(k*2*pi/n)*p)) for k in range(n)] for pt,r in profile],material,colors,group)
tube('Radio • Flexible mast',RO,[((173,0,309),4.4),((180,0,317),3.9),((194,0,326.2),2.35),((244,0,359.4),1.14)],8,['ink','deep','whip'],['black','glint'])
# Air intake angled with the hood
hood_z=lambda x:156+.235*(x+157)
def slat(x0,x1,y0,y1,h):return [(x+.031*abs(y),y,hood_z(x)+h) for x,y in [(x0,y0),(x1,y0),(x1,y1),(x0,y1)]]
case('Scuttle • Lipped opening',[slat(-34,-7,-65,65,-3.5),slat(-34,-7,-65,65,1.35),slat(-32,-9,-64,64,2.15)],['graph','iron'],['deep','frit'],FR)
for s in [-1,1]:
    case('Scuttle • Intake'+nam(s),[slat(-32,-9,1.8*s,62*s,.4),slat(-31,-10,2.1*s,61.7*s,2.9)],['iron'],['deep','trim'],FR)
    # sloped handle set into the red belt
    def doorline(x,z,d):
        t=(x-63)/320;z0=166.5+15*t;rho=(z-z0)/(33+5*t)
        return (x,s*(202+6*t-(21+20.5*t)*rho+d),z)
    def handle(i,d):
        return [doorline(x,z,d) for x,z in [(310+i,186+i),(362-i,188.4+i),(359-i,198-i),(309+i,195.8-i)]]
    case('Door • Pull'+nam(s),[handle(-.65,-3.5),handle(-.6,2.2),handle(.42,3.5),handle(1.42,4.4)],['wine',['rail','red','ruby','red'],'deep'],['deep','trim'],GL)
    # mirror arm and enamel housing
    Lm=[(129,178,200.5),(167,175,203.5),(170,166,222),(147,171.5,224)]
    Mm=[(142,193,205),(171,193,207),(170,190,230),(148,190,230)]
    Tm=[(155,237,212),(174,237,212),(174,231,236),(157,231,236)]
    case('Mirror • Trapezoid'+nam(s),[lat(v,s) for v in (Lm,Mm,Tm)],[['cast','brick','red','mirrorRed'],['brick','brick','red','mirrorRed']],['seam','mirrorRed'],GL)
    top=[(145,188,228.7),(171.4,188,229),(174.5,231.7,233.5),(157,231.7,233.5)]
    case('Mirror • Upper rim'+nam(s),[lat(top,s),lat(move(top,(0,0,3)),s)],['orange','red','ruby','fringe'],['brick','coral'],GL)
    edge=[(172.4,185,204),(175.9,236.3,211.5),(175.4,231,235.3),(171.5,184,230.7)]
    case('Mirror • Silver return'+nam(s),[lat(shape,s) for shape in (move(edge,(-8,0,0)),edge,inset(edge,.15,(.75,0,0)))],['brick','cast'],['wine','mirrorGlass'],GL)
    # cast trapezoid across the shoulder below the mirror
    mount=[doorline(x,z,1.8) for x,z in [(150,170.61),(167,171.4),(168,204.3),(128.4,201.4)]]
    box('Mirror • Plinth'+nam(s),mount,(0,-6*s,0),'cast',GL,'brick')
    # small bronze vent-window catch
    def clipxy(x,z):return (x,s*(180.6-(z-200)*.493),z)
    box('Vent latch'+nam(s),[clipxy(x,z) for x,z in [(110,202),(115,202),(122,208.6),(119,208.4)]],(0,-5*s,0),'smoke',GL,'seam')

# Punched repair patch, only on the left. Follow the door plane so its narrow return stays dark.
def patch(x,z):return (x,-(194.9+.108*(z-65)+.012*(x-343)+.88),z)
box('Door • Tin patch',[patch(x,z) for x,z in [(333,91.8),(351.8,92.1),(366.2,135.5),(348,134.5)]],(0,7,0),'mend',GL,'iron')

# Set the face of the heater ribbons on the same plane as the rear glazing.
def rearUV(y,z,h):return (457+(297-z)*109/84+h,y,z)
def raised(name,uv,fn,base,peak,k,wall='ink',group=GL):
    return case(name,[[fn(y,z,d) for y,z in uv] for d in (base,peak)],wall,['deep',k],group)
for s in [-1,1]:
    raised('Heater • Collector'+nam(s),[(s*y,z) for y,z in [(141,212),(125,218),(104,284),(114.5,292.5)]],rearUV,-2.4,1.85,'heater','amber')
for j in range(6):
    z=284-j*13.1;half=104+4.19*j
    raised('Heater • Ribbon %02d'%(j+1),rect(0,z,half+.84,.462),rearUV,-.58,1.11,'filament','heater')
raised('Hatch • Inspection decal',rect(-94.7,209,32.3,4.5),rearUV,-4,2.42,'sticker','frit')
# small octagonal certification mark on driver's side glass
winds=lambda y,z,h:(60+(z-201.2)*1.16+(-y-108)*.207-h,y,z)
raised('Windscreen • Certification',circ(-130,215,11.4,8,pi/8),winds,-9.,1.9,'sticker','glint')
raised('Windscreen • Perforation',rect(-130,211.4,7,.7),winds,1.25,2.65,'taxStripe','pip')

# Matching number plates. Small letterforms are geometry; the bisected upper dot is intentional.
sw('plate',ramp(2,(32,'30292d'),(74,'211e20'),(129,'2d262a'),(171,'211e20')),'Print',1.7)
sw('type','e0e2da','Print',3.4); sw('typeEdge','686165','Print',2.7); sw('dot','d0d5cf','Print',2.7)
for sn in [-1,1]:
    facing=RE if sn==1 else FR
    label='Tail' if sn==1 else 'Nose'
    def number(u,v,d=0):
        if sn==-1:return (-176-v*.268-d,-u,55.3+v)
        return (625+v*.345+d,u*1.19,153.9+v*1.05)
    def letters(shape,d=0):return [number(u,v,d) for u,v in shape]
    def form(f):return cutrect(0,0,47-f,18.4-f,3.5-f*.4)
    case('Registration • '+label,[letters(form(0),-9),letters(form(.25),.9),letters(form(1.55),2),letters(form(3),2.22)],['ink',['graph','graph','graph','iron','iron','iron','graph','graph'],'trim'],['deep','plate'],facing)
    def stamp(n,p,k='type'):
        box(label+' • '+n,letters(p,3.25),(-1.75*sn,0,0),k,facing,'typeEdge')
    stamp('T',[(-2.5,11.3),(14.8,11.3),(14.8,7.8),(8.2,7.8),(8.2,-11),(4.2,-11),(4.2,7.8),(-2.5,7.8)])
    stamp('N',[(20.2,-11),(20.2,11.3),(24.8,11.3),(34.4,-4.9),(34.4,11.3),(38.4,11.3),(38.4,-11),(33.9,-11),(24.3,5.3),(24.3,-11)])
    stamp('Lower point',circ(-10,-6.2,4.55,14),'dot');stamp('Upper point',circ(-10,6,4.72,14),'type')
    box(label+' • Half tone',letters([(-10,2.4),(-12.1,3),(-13.5,5.5),(-12.9,8.5),(-10,9.56)],3.92),(-1.11*sn,0,0),'graph',facing,'graph')
    # R with a counter cut out through the raised lettering
    r=Part(label+' • R',facing)
    outline=[(-36.6,-11),(-36.6,11.3),(-28.5,11.3),(-25,10.7),(-22,9),(-20.8,5.4),(-21.9,2.1),(-25.7,.25),(-24,-.9),(-19,-11),(-24,-11),(-28.5,-2.2),(-32.3,-2.2),(-32.3,-11)]
    void=[(-32.3,1.2),(-32.3,8.35),(-29.3,8.35),(-27.3,8.04),(-26,6.9),(-25.7,5),(-26.6,2.65),(-29.3,1.2)]
    for z,k in [(1.58,'deep'),(3.25,'type')]:
        a,b=letters(outline,z),letters(void,z)
        r.strip(k,a[:8],b);r.face(k,a[0],b[0],b[-1],*a[7:])
    for p in (outline,void):r.strip('typeEdge',letters(p,1.58),letters(p,3.25),True)