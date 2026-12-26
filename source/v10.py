"""Waypost NX-41 • short-field mail carrier."""
from transit import *
vehicle(10,'Waypost NX-41','Bush plane')
nav='navy'
group('Airframe • Keel and speedline')
# Station: x, half beam, keel, upper chine, crown. The two stripes share
# the actual skin, converging as the tail cone narrows.
stations=[(-2.23,.365,.887,1.491,1.576),(-2.13,.448,.79,1.53,1.63),
          (-1.48,.505,.704,1.532,1.623),(-1.36,.54,.66,1.534,1.609),
          (.37,.54,.66,1.534,1.609),(1.92,.169,1.059,1.409,1.46),
          (2.38,.094,1.154,1.358,1.397),(2.535,.052,1.211,1.315,1.34)]
def section(x,b,z,h,t):
    side=[(.57,0),(.86,.077),(1,.235),(1,.32),(1,.526),(1,.562),(1,.601),(1,.92),(.905,1)]
    half=[(b*y,z+(h-z)*f) for y,f in side]+[(.61*b,t)]
    return front(x,half+[(-y,a) for y,a in reversed(half)])
paint=[Y,L,L,nav,L,nav,L,L,L]
skin=paint+['butter']+paint[::-1]+[Y]
solid([section(*row) for row in stations],[[nav]*20,skin,skin,skin,skin,skin,skin],nav,nav)
for s in SIDES:
    decal(s,.551,-.755,1.03,.739,.16,'turbine',.02)
    # Registration on the inclined tail boom
    q=[(x,s*(.545-(x-.37)*.371/1.55),z) for x,z in [(.676,1.21),(1.478,1.263),(1.478,1.387),(.676,1.426)]]
    plate(q,(0,-s*.017,0),'aero',L)
    for j in range(4):
        x=-1.99+j*.104
        plate([(u,s*(.454+(u+2.13)*.057/.65),z) for u,z in [(x,1.224),(x+.053,1.224),(x+.105,1.439),(x+.048,1.439)]],(0,-s*.021,0),D,S)
    cyl((-1.74,.278*s,.86),(-1.565,.336*s,.596),.053,S,10,B)

group('Flight deck • Wraparound glazing')
# Raked windscreen; parallel door jambs and clipped roof shoulders
hull([(-.305,0,1.471,2.20,1.068,.118),(-.359,0,1.605,2.014,1.068,.104),
      (-.336,0,2.005,1.324,1.068,.101),(-.336,0,2.095,1.25,.885,.088)],L,L,L)
pane([(-1.371,-.436,1.612),(-1.371,.436,1.612),(-1.007,.431,2.008),(-1.007,-.431,2.008)],(-1,0,.92),F,.081,.057)
beam((-1.387,0,1.607),(-1.017,0,2.019),.032,.032,nav)
pane([(.642,-.39,1.621),(.642,.39,1.621),(.332,.39,2.002),(.332,-.39,2.002)],(1,0,.82),G,.12,.042)
for s in SIDES:
    sidepanel(s,.54,[(-1.215,1.531),(-.365,1.531),(-.365,1.986),(-.899,1.986),(-1.215,1.616)],G,.102)
    sidepanel(s,.54,[(-.321,1.531),(.467,1.531),(.475,1.631),(.206,1.986),(-.321,1.986)],G,.104)
    for x in [-1.211,-.347]:
        decal(s,.545,x,1.254,.011,.593,'gold',.016)
    box((-.469,s*.556,1.408),(.167,.04,.039),D,.011)
    box((-.469,s*.577,1.417),(.117,.022,.025),M,.006)
    for x in [-.93,-.474]:beam((x,s*.432,.771),(x,s*.672,.593),.035,.04,S)
    box((-.702,s*.674,.593),(.57,.129,.042),Q,.015)

group('Engine • Intake and spinner')
for s in SIDES:
    sign(-2.24,s*.22,1.269,.207,.153,B,-1,.038)
    for z in [1.237,1.299]:sign(-2.248,s*.22,z,.191,.015,Q,-1,.013)
    lamp((-2.24,s*.215,1.076),.071)
sign(-2.251,0,.998,.197,.078,INK)
turned((-2.195,0,1.263),(-1,0,0),[(0,.147),(.093,.148),(.12,.109),(.25,.112),(.267,.181),(.332,.154),(.409,.074),(.425,.024)],
       [S,INK,D,M,nav,nav,L],[D,L],16)
# Opposed swept paddle blades, silver flash and golden tip.
for s in SIDES:
    radial=A([0,.623,.782])*s;chord=A([0,-.782,.623])*s
    rows=[]
    for r,w,shift in [(.066,.043,0),(.256,.086,0),(.617,.101,.028),(.806,.085,.057),(.842,.082,.064),(.942,.066,.088),(.975,.039,.091)]:
        rows.append([A([-2.383+dx,0,1.263])+radial*r+chord*(shift+w*u) for dx,u in [(-.022,-.69),(-.018,.79),(.003,1),(.023,.51),(.019,-.89),(.004,-1)]])
    solid(rows,[S,INK,INK,'milk',L,L],Q,Y)

group('High wing • Ailerons and bars')
# Airfoil sections with washout and dihedral outboard of the cabin
foil=[(0,0),(.037,.062),(.139,.117),(.336,.141),(.742,.079),(.755,.077),(1,.02),(1,-.009),(.755,-.014),(.742,-.015),(.22,-.047),(.054,-.036)]
for s in SIDES:
    wing=[];finishes=[]
    for y,k in [(-.009,L),(.54,L),(1.565,L),(2.458,L),(2.549,nav),(2.63,'milk'),(2.915,nav),(3.109,L),(3.265,L),(3.353,nav)]:
        f=max(0,(y-.54)/2.813);clip=max(0,(y-3.109)/.244)
        lead=-1.093+.183*f+.185*clip**2;length=1.554-.39*f-.441*clip**2
        wing.append([(lead+length*u,s*y,2.049+.099*f+v*(1-.29*f-.47*clip**2)) for u,v in foil])
        if len(wing)>1:
            paintwing=[k]*len(foil)
            if y>1.565:paintwing[4]=paintwing[8]=Y if k==L else D
            finishes.append(paintwing)
    # share a single center seam without coincident faces
    if s<0:
        left=wing[:0:-1];leftpaint=finishes[::-1]
    else:
        wing[0]=[(x,0,z) for x,y,z in wing[0]]
        solid(left+wing,leftpaint+finishes,nav,nav)
    lamp((-.561,s*3.349,2.166),.048,(0,s,0),'stop' if s<0 else 'jadeLight')
    for x in [-.871,-.028]:
        mount=(x,s*1.995,2.098)
        beam((-1.03,s*.477,.861),mount,.056,.046,nav)
        box(mount,(.156,.134,.091),Y,.025)
    for y in [1.78,2.326,2.979]:
        box((.092-.074*(y-1.78),s*y,2.027+.035*(y-.54)),(.157,.046,.05),Y,.012)

group('Empennage • Rudder and elevators')
fin=[(1.236,1.365),(1.81,1.929),(2.017,2.244),(2.143,2.318),(2.406,2.318),(2.524,2.217),(2.621,1.426),(2.56,1.277),(2.185,1.249)]
solid([lateral(-.066,shrink(fin,.959)),lateral(-.043,fin),lateral(.043,fin),lateral(.066,shrink(fin,.959))], [Y,L,L],L,L)
for s in SIDES:
    def rudder(q,k):plate(lateral(.071*s,q),(0,-.016*s,0),k)
    rudder([(1.963,2.094),(2.481,2.094),(2.466,2.185),(2.023,2.185)],nav)
    rudder([(1.921,2.031),(2.49,2.031),(2.487,2.061),(1.941,2.061)],nav)
    decal(s,.073,2.183,1.812,.384,.296,'race')
    beam((2.475,.068*s,1.454),(2.394,.068*s,2.27),.013,.015,Y)
    # swept tailplane
    rows=[]
    for y,x,c,h in [(.012,1.524,.985,.048),(.867,1.831,.691,.036),(.974,1.867,.646,.033),(1.076,1.96,.49,.021)]:
        rows.append([(x+c*u,s*y,1.32+h*v) for u,v in [(0,0),(.105,.71),(.381,1),(.728,.68),(.746,.62),(1,.29),(1,-.39),(.216,-.81)]])
    solid(rows,[[L,L,L,Y,L,L,L,L],nav,L],L,L)
    rod((1.979,s*.082,1.164),(2.133,s*.718,1.307),.014,S)
lamp((2.603,0,1.606),.041,(1,0,0),'reverse')
post(2.267,0,2.302,.047,.045,D);post(2.267,0,2.343,.06,.04,'stop',10,r2=.032)

group('Fixed gear • Oleo and forks')
for s in SIDES:
    wheel(-.142,.891*s,.332,.22,s,hub=M)
    cyl((-.142,s*.719,.332),(-.142,s*.907,.332),.067,D)
    cyl((-.142,s*.448,.855),(-.142,s*.754,.323),.067,nav,10,r2=.047)
    beam((.249,s*.401,.749),(-.142,s*.747,.339),.066,.048,S)
    cyl((-.142,s*.99,.332),(-.142,s*1.037,.332),.084,nav,12,L)
wheel(-1.887,0,.225,.148)
cyl((-1.939,0,.8),(-1.939,0,.473),.056,S)
box((-1.939,0,.478),(.107,.23,.065),nav,.021)
for s in SIDES:
    beam((-1.939,s*.094,.485),(-1.887,s*.094,.207),.035,.054,nav)
cyl((-1.887,-.131,.225),(-1.887,.131,.225),.034,M)
