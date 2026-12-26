"""08 • Riva 95, pressed-steel touring scooter. Axle centres at 234 mm."""
from transit import *

vehicle(8,'Riva 95','Motor scooter')
aqua='mint'; deep='jade'; ivory='milk'

def pipe(path,r,k=M,n=7):
    # Parallel transport keeps the highlight continuous around the bend.
    pts=A(path); seg=[normalize(v) for v in np.diff(pts,axis=0)]
    u=axes(seg[0])[0]; rings=[]
    for i,p in enumerate(pts):
        t=normalize(seg[max(0,i-1)]+seg[min(i,len(seg)-1)])
        u=normalize(u-t*(u@t)); w=np.cross(t,u)
        rings.append([p+r*(u*cos(j*TAU/n)+w*sin(j*TAU/n)) for j in range(n)])
    solid(rings,k)

def oval(z,x,l,w,n=16):
    return [(x+l*cos(i*TAU/n),w*sin(i*TAU/n),z) for i in range(n)]

group('Whitewalls & drum hubs')
for x in (-.765,.645):
    o=(x,0,.234); rr=.234/cos(pi/20)
    prof=[(-.070,.128),(-.073,.151),(-.074,.176),(-.068,.202),(-.05,.224),(-.027,rr)]
    turned(o,(0,1,0),prof+[(-y,r) for y,r in reversed(prof)],
           [D,C,T,T,T,INK,T,T,T,C,D],[S,S],20)
    for s in SIDES:
        turned(o,(0,s,0),[(.064,.134),(.074,.135),(.08,.126),(.075,.116),(.082,.083),(.092,.074),(.093,.045)],
               [INK,M,M,ivory,deep,aqua],[S,M],16)
        cyl((x,.088*s,.234),(x,.119*s,.234),.032,S,8,M)
        for i in range(5):
            a=i*TAU/5
            cyl((x+.1*cos(a),s*.074,.234+.1*sin(a)),(x+.1*cos(a),s*.084,.234+.1*sin(a)),.013,Q,8,D)

group('Leading link & valanced mudguard')
# Crescent fender, rolled lip and a raised centre spear.
rows=[]; lips=[]
for a in np.radians([-10,6,24,43,62,81,100,119,138,153,166]):
    def arc(y,r):return (-.765+r*cos(a),y,.234+r*sin(a))
    rows.append([arc(y,r) for y,r in [(-.113,.237),(-.118,.271),(-.095,.296),(-.053,.31),(0,.315),(.053,.31),(.095,.296),(.118,.271),(.113,.237),(.092,.244),(.08,.261),(0,.271),(-.08,.261),(-.092,.244)]])
    lips.append(arc(.114,.25))
solid(rows,aqua)
for s in SIDES:
    pipe([(x,s*y,z) for x,y,z in lips],.007,ivory)
    p=(-.765,s*.102,.234); q=(-.699,s*.102,.45)
    cyl(p,q,.032,deep,10,r2=.042)
    cyl((-.765,s*.11,.234),(-.765,s*.141,.234),.028,M,8,S)
    cyl(q,(-.615,s*.052,.612),.024,M,10)
    cyl((-.71,s*.102,.416),(-.677,s*.089,.496),.036,S,10)
extrude([(-1.006,.413),(-.942,.502),(-.86,.556),(-.839,.551),(-.889,.497)],.018,0,M)

group('Floor runners & centre stand')
hull([(-.09,0,.175,.665,.335,.055),(-.094,0,.218,.745,.438,.065),(-.09,0,.25,.738,.444,.058),(-.09,0,.265,.71,.42,.05)],
     [deep,aqua,ivory],D,aqua)
for s in SIDES:
    for y in [.069,.123,.177]:
        box((-.088,s*y,.267),(.55,.024,.015),Q,.005)
    rod((-.399,s*.218,.238),(.215,s*.218,.238),.009,M)
    pipe([(.075,s*.13,.206),(.104,s*.154,.099),(.154,s*.186,.022)],.017,Q)
    box((.154,s*.187,.012),(.087,.057,.024),INK,.007)
rod((.107,-.159,.094),(.107,.159,.094),.011,S)
pipe([(.133,-.176,.049),(.161,-.246,.05),(.224,-.265,.067)],.012,M)

group('Leg shield & horncast')
# Height, crown, half-span and sweep-back of the hem.
shield=[(.228,-.447,.184,.055),(.281,-.498,.215,.088),(.405,-.579,.248,.121),(.589,-.64,.279,.134),(.78,-.618,.294,.119),(.927,-.574,.279,.086),(.998,-.548,.233,.068),(1.022,-.536,.154,.052)]
rows=[]
for z,x,w,d in shield:
    rows.append([(x+d*u*u+dx,w*u,z) for dx,seq in [(0,range(-4,5)),(.033,range(4,-5,-1))] for j in seq for u in [j/4]])
solid(rows,[[aqua]*8+[M]+[ivory]*8+[M] for _ in rows[:-1]],deep,ivory)
for s in SIDES:
    pipe([(x+d+.014,s*w,z) for z,x,w,d in shield],.012,C)
    lamp((-.547,s*.218,.845),.041,(-1,s*.55,.22),H)
solid([zplan(z,contour(x,0,l,w,.033)) for z,x,l,w in [(.518,-.62,.134,.181),(.61,-.608,.185,.19),(.75,-.585,.174,.152),(.978,-.523,.115,.115),(1.061,-.507,.101,.11)]],ivory)
for j in range(4):
    box((-.701+j*.004,0,.617+j*.025),(.016,.111-j*.006,.012),'sea',.004)
lamp((-.661,0,.786),.048,(-1,0,.24),'brass')
cyl((-.671,0,.788),(-.681,0,.791),.024,'sea',6,aqua)
# Rider's glove pocket and latch
hull([(-.51,0,.537,.099,.287,.041),(-.478,0,.623,.155,.362,.044),(-.453,0,.823,.129,.337,.036)],deep,deep,aqua)
sign(-.388,0,.759,.254,.077,ivory,1,.042)
sign(-.38,0,.781,.062,.019,M,1,.02)

group('Engine cradle & transmission')
extrude([(.112,.24),(.199,.178),(.335,.19),(.427,.44),(.502,.495),(.88,.492),(.951,.388),(.999,.416),(.959,.59),(.749,.685),(.259,.731),(.182,.622)],.222,0,deep)
for s in SIDES:
    extrude([(.242,.181),(.657,.156),(.721,.203),(.713,.281),(.361,.384),(.234,.328)],.069,s*.116,Q,S)
    cyl((.645,s*.122,.234),(.645,s*.166,.234),.065,D,12,M)
    cyl((.645,s*.16,.234),(.645,s*.178,.234),.025,Q,6,S)
    rod((.655,.139*s,.247),(.819,.139*s,.51),.022,M)
pipe([(.32,.111,.263),(.347,.182,.142),(.523,.198,.139)],.026,S)
turned((.43,.198,.135),(1,0,.096),[(0,.029),(.041,.055),(.403,.055),(.436,.041),(.48,.028),(.486,.021)],[Q,S,M,D,M],[D,B],12)

group('Swept side pods & speed flashes')
# Each station describes a rounded cross-section with a broad outer cheek.
stations=[(.082,.394,.476,.159),(.119,.312,.585,.213),(.209,.272,.671,.267),(.32,.275,.71,.297),(.47,.299,.721,.302),(.645,.339,.711,.291),(.791,.379,.684,.263),(.912,.413,.632,.214),(.988,.442,.566,.147),(1.002,.47,.526,.111)]
for s in SIDES:
    shell=[];strake=[]
    for x,lo,hi,w in stations:
        def point(u,h):return (x,s*(.081+(w-.081)*u),lo+(hi-lo)*h)
        shell.append([point(u,h) for u,h in [(0,.07),(.53,0),(.81,.053),(.956,.193),(1,.362),(1,.595),(.946,.756),(.82,.888),(.59,.967),(.28,1),(0,.99)]])
        strake.append(point(.949,.748))
    solid(shell,aqua,deep,deep)
    pipe(strake,.009,M)
    # Cream spear follows the pod taper, with a dark inset below each raised vent.
    solid([[(x,y+s*d,z+h) for d,h in [(-.014,-r),(.011,-r),(.006,r),(-.025,r)]] for (x,y,z),r in zip(strake[1:-1],[.004,.017,.027,.03,.026,.016,.009,.003])],C)
    for i in range(5):
        x=.47+.052*i; y=.302-.0033*i-.004*max(0,i-3); z=.422+.009*i
        a=(x-.018,s*y,z); b=(x+.021,s*y,z+.089-.005*i)
        beam(a,b,.024,.022,'sea')
        beam(off(a,(-.009,s*.005,.006)),off(b,(-.009,s*.005,.002)),.013,.024,deep)
    box((.295,s*.296,.478),(.149,.026,.08),M,.01)
    decal(s,.311,.295,.478,.131,.063,'scoot',.014)

# Hand-stitched bench with pale piping, two broad cushions and a retaining belt.
group('Saddle & brightwork')
solid([oval(z,x,l,w) for z,x,l,w in [(.649,.445,.256,.141),(.718,.428,.294,.176),(.751,.424,.299,.18)]],ivory)
def seat(z,l,w):
    return [(.405+l*cos(a),w*sin(a)*(1+.25*cos(a)),z+.026*cos(a)+.017*cos(a)**2) for a in np.arange(20)*TAU/20]
solid([seat(z,l,w) for z,l,w in [(.726,.317,.178),(.745,.337,.198),(.759,.339,.199),(.813,.333,.194),(.843,.298,.17),(.857,.226,.116)]],[D,C,'leather','leather','leather'],D,'leather')
pipe([(.455,-.205,.755),(.455,-.203,.81),(.455,-.173,.848),(.455,-.104,.861),(.455,.104,.861),(.455,.173,.848),(.455,.203,.81),(.455,.205,.755)],.012,'cocoa')
for s in SIDES:
    cyl((.455,s*.183,.781),(.455,s*.218,.781),.016,M,8)
    rod((.9,s*.113,.571),(.969,s*.155,.78),.011,M)
rack=[(.696,.125,.643),(.767,.156,.757),(.818,.156,.78),(.991,.156,.78),(1.022,.133,.78)]
pipe(rack+[(x,-y,z) for x,y,z in reversed(rack)],.012)
pipe([(.788,-.154,.766),(.768,-.134,.866),(.765,-.108,.891),(.765,.108,.891),(.768,.134,.866),(.788,.154,.766)],.013)
for x in [.819,.868,.917,.966,1.013]:rod((x,-.157,.78),(x,.157,.78),.008,M)

group('Tail skirt & lighting')
solid([zplan(z,contour(x,0,l,w,.029)) for z,x,l,w in [(.221,.938,.057,.176),(.34,.955,.079,.217),(.483,.926,.157,.249),(.561,.879,.2,.208),(.645,.809,.183,.166)]],deep)
box((.996,0,.529),(.079,.209,.109),ivory,.026)
box((1.033,0,.535),(.041,.174,.076),'stop',.012)
sign(1.054,0,.551,.127,.011,'stop',1,.012)
box((.991,0,.35),(.025,.21,.117),M,.008)
sign(1.006,0,.35,.192,.099,'scoot',1,.016)
for s in SIDES:
    rod((.893,s*.125,.496),(.952,s*.233,.491),.014,S)
    lamp((.952,s*.226,.491),.044,(1,s*.23,0),H)

group('Headset, controls & mirrors')
post(-.503,0,1.018,.101,.054,M)
turned((-.504,0,1.163),(-1,0,.066),[(-.131,.051),(-.102,.089),(-.041,.111),(.064,.118),(.087,.109),(.095,.094),(.106,.077)],[deep,aqua,aqua,M,M,'lamp'],[deep,'lamp'],20)
post(-.48,0,1.252,.031,.058,M,12,end=G)
beam((-.49,-.026,1.285),(-.464,.012,1.285),.005,.006,R)
for s in SIDES:
    cyl((-.509,0,1.142),(-.476,s*.252,1.154),.069,aqua,10,r2=.042)
    a=(-.476,s*.24,1.154); b=(-.416,s*.411,1.144)
    turned(a,A(b)-A(a),[(0,.045),(.031,.047),(.04,.034),(.048,.038),(.056,.03),(.172,.03),(.184,.027)],[Q,M,D,INK,D,M],[Q,M],10)
    pipe([(-.484,s*.235,1.137),(-.531,s*.276,1.115),(-.53,s*.323,1.109),(-.503,s*.39,1.107)],.009)
    cyl((-.489,s*.209,1.167),(-.494,s*.216,1.224),.018,S,8)
    pipe([(-.494,s*.216,1.207),(-.511,s*.237,1.298),(-.515,s*.266,1.329),(-.51,s*.354,1.375)],.01)
    turned((-.505,s*.355,1.377),(1,-s*.36,.085),[(-.036,.031),(-.019,.065),(-.003,.073),(.012,.071),(.016,.061)],[aqua,aqua,M,M],[deep,'reverse'],14)
