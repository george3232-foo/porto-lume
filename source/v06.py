"""No. 6 • a short-wheelbase dock railway shunter, with outside cylinders."""
from transit import *
vehicle(6,'Black Cherry Nº 6','Tank locomotive')
paint='claret'; shadow='wine'; gold='brass'
forward=(-1,0,0); up=(0,0,1)
group('Frames • Running boards')
box((.1,0,.76),(4.85,1.13,.598),INK,.06)
box((.09,0,1.141),(5.07,1.918,.133),D,.032)
stripe(.09,.964,1.15,4.93,.052,Y)
axle_z=.535*cos(pi/24)  # Set a flat of each 24-sided tyre on the ground.
centres=(-1.01,.30,1.61)
for x in centres:cyl((x,-.749,axle_z),(x,.749,axle_z),.117,Q,10)
for s in SIDES:
    box((.11,s*.566,.829),(4.78,.081,.387),shadow)
    for x in (-.359,.955):
        box((x,s*.618,.886),(.217,.138,.39),D)
        for z in (.73,.818,.906):box((x,s*.69,z),(.177,.04,.042),S)

group('Drivers • Cast spokes & counterweights')
for s in SIDES:
    axis=(0,s,0); phase=-.88+(s+1)*pi/4
    for x in centres:
        o=(x,s*.722,axle_z)
        turned(o,axis,[(-.095,.397),(-.095,.535),(.049,.535),(.078,.513),(.078,.466),(.084,.455),(.084,.41),(.058,.397)],
               [D,Q,S,M,shadow,paint,shadow,shadow],n=24)
        for i in range(12):
            a=phase+i*pi/6
            def point(d):return (x+d*cos(a),s*.745,axle_z+d*sin(a))
            beam(point(.079),point(.417),.091,.055,paint)
        cyl((x,s*.662,axle_z),(x,s*.818,axle_z),.126,shadow,12,paint)
        cyl((x,s*.81,axle_z),(x,s*.836,axle_z),.081,gold,10,S)
        # Cast crescent opposite the crank pin.
        arc=[phase+pi+j*.265 for j in range(-3,4)]
        extrude([(x+r*cos(a),axle_z+r*sin(a)) for r,aa in [(.432,arc),(.319,arc[::-1])] for a in aa],.054,s*.786,shadow)
        cx=x+.268*cos(phase);cz=axle_z+.268*sin(phase)
        beam((x,s*.769,axle_z),(cx,s*.769,cz),.086,.14,paint)
        cyl((cx,s*.731,cz),(cx,s*.865,cz),.083,shadow,10)
        cyl((cx,s*.837,cz),(cx,s*.905,cz),.07,S,10,gold)
        cyl((cx,s*.898,cz),(cx,s*.919,cz),.041,Q,6,M)
    group('Motion • Crossheads & eccentric links')
    beam((cx-2.62,s*.865,cz),(cx,s*.865,cz),.044,.089,M)
    beam((cx-2.59,s*.889,cz),(cx-.03,s*.889,cz),.009,.03,shadow)
    turned((-1.571,s*.714,.621),forward,[(0,.211),(.044,.233),(.074,.233),(.084,.218),(.458,.218),(.474,.233),(.52,.233),(.551,.197)],
           [Q,gold,Q,INK,Q,gold,D],[S,Q],12)
    cyl((-2.116,s*.714,.621),(-2.165,s*.714,.621),.126,D,10,S)
    cyl((-1.59,s*.714,.621),(-1.229,s*.714,.621),.051,M,8)
    box((-1.266,s*.824,.621),(.193,.283,.173),S,.021)
    beam((-1.266,s*.941,.621),(cx-1.31,s*.941,cz),.047,.098,'nickel')
    for xx,zz in [(-1.266,.621),(cx-1.31,cz)]:
        cyl((xx,s*.885,zz),(xx,s*.982,zz),.081,D,10,gold)
        cyl((xx,s*.971,zz),(xx,s*.997,zz),.045,S,6,M)
    box((-1.83,s*.717,.906),(.436,.32,.164),shadow,.03)
    rod((-1.661,s*.831,.909),(-.565,s*.831,.909),.028,M)
    beam((-.704,s*.844,1.112),(-.527,s*.844,.644),.049,.068,S)
    beam((-.527,s*.845,.644),(.298,s*.845,.533),.034,.054,gold)
    for xx,zz in [(-.527,.644),(-.626,.909),(.298,.533)]:
        cyl((xx,s*.804,zz),(xx,s*.89,zz),.045,D,8,M)
    group('Drivers • Cast spokes & counterweights')

group('Boiler • Cladding & smokebox')
turned((.821,0,1.816),forward,[(0,.683),(.167,.683),(.198,.648),(2.087,.648),(2.132,.664),(3.003,.664),(3.048,.634),(3.048,.557),(3.106,.531),(3.157,.42),(3.176,.255)],
       [shadow,gold,paint,gold,INK,Q,gold,D,D,INK],[D,D],24)
for x in (-1.174,-.438,.407):
    cyl((x,0,1.816),(x+.058,0,1.816),.664,gold,24,angle=pi/24)
for i in range(12):
    a=(i+.5)*pi/6
    cyl((-2.219,.589*cos(a),1.816+.589*sin(a)),(-2.255,.589*cos(a),1.816+.589*sin(a)),.029,Q,6,S)
for z in (1.636,1.996):
    box((-2.298,-.451,z),(.093,.216,.054),S)
    post(-2.268,-.535,z-.061,.122,.039,gold,8)
cyl((-2.348,0,1.816),(-2.396,0,1.816),.26,INK,16,gold)
sign(-2.403,0,1.816,.432,.185,'engine')
for s in SIDES:
    for x in (-2.076,-1.169,.501):rod((x,s*.615,1.972),(x,s*.734,1.972),.031,gold)
    rod((-2.096,s*.719,1.972),(.537,s*.719,1.972),.023,gold)
    line([(-1.776,s*.729,.957),(-1.776,s*.729,1.37),(-1.667,s*.729,1.528),(-1.667,s*.508,1.592)],.069,Q)
    post(-1.776,s*.729,1.23,.062,.085,gold,10)

group('Fittings • Chimney, dome & whistle')
turned((-1.753,0,2.362),up,[(0,.32),(.118,.294),(.189,.184),(.262,.168),(.68,.281),(.695,.315),(.751,.315),(.768,.29),(.848,.29),(.877,.261),(.877,.218),(.724,.195)],
       [INK,D,Q,D,gold,gold,Q,INK,D,Q,B],[INK,B],18)
turned((-.777,0,2.356),up,[(0,.351),(.126,.316),(.167,.262),(.393,.262),(.46,.221),(.509,.129)],
       [shadow,gold,paint,paint,paint],[shadow,paint],16)
post(-.777,0,2.85,.057,.096,gold)
turned((.066,0,2.374),up,[(0,.281),(.129,.254),(.166,.212),(.283,.212),(.339,.164),(.373,.087)],
       [shadow,INK,gold,gold,gold],[D,gold],14)
for s in SIDES:
    post(.491,s*.185,2.373,.327,.039,Q,8)
    post(.491,s*.185,2.644,.068,.086,gold,10)
    post(.491,s*.185,2.702,.057,.054,INK,8)
    post(.491,s*.185,2.747,.16+.069*s,.075,gold,10)
box((-2.255,0,2.412),(.415,.298,.09),D,.019)
box((-2.331,0,2.517),(.132,.193,.207),Q)
turned((-2.146,0,2.668),forward,[(0,.154),(.083,.202),(.283,.208),(.303,.235),(.373,.235),(.403,.203),(.389,.174),(.414,.145)],
       [Q,INK,gold,gold,gold,D,'lamp'],[D,W],16)
post(-2.341,0,2.837,.095,.083,gold,10)

group('Water tanks • Gilt lining')
for s in SIDES:
    box((-.055,s*.672,1.487),(1.722,.437,.588),paint,.047)
    for z in (1.293,1.692):decal(s,.896,-.056,z,1.55,.021,Y)
    for x in (-.822,.71):decal(s,.895,x,1.494,.02,.395,Y)
    post(-.606,s*.727,1.767,.069,.13,D,12)
    post(-.606,s*.727,1.824,.029,.144,gold,12)
    box((-.606,s*.727,1.863),(.134,.031,.047),INK)
    decal(s,.908,-.05,1.493,.689,.25,gold)
    decal(s,.916,-.05,1.493,.647,.212,'engine')

group('Cab • Arched roof & glazing')
box((1.43,0,2.06),(1.402,1.812,1.75),paint,.046)
for s in SIDES:
    window(s,.909,1.441,2.426,1.147,.799,G,.121,.122)
    decal(s,.929,1.488,2.421,.056,.755,shadow,.046)
    decal(s,.938,1.43,2.012,1.201,.048,gold,.063)
    decal(s,.915,1.433,1.327,1.241,.042,Y)
    for x in (.848,2.016):
        for z in (1.45,1.924):rod((x,s*.886,z),(x,s*.985,z),.029,D)
        rod((x,s*.973,1.428),(x,s*.973,1.947),.021,gold)
    pane(front(.724,contour(s*.594,2.592,.424,.532,.077)),forward,F,.159)
    pane(front(2.136,contour(s*.448,2.468,.692,.745,.088)),(1,0,0),G,.128)
    for y in (.328,.568):rod((2.159,s*y,2.084),(2.159,s*y,2.85),.016,gold)
    for z in (2.078,2.855):box((2.146,s*.448,z),(.061,.759,.039),shadow)
roof=[(i*.26,3.168-.187*(i/4)**2) for i in range(-4,5)]
crown=[(y,z-.065) for y,z in roof[1:-1]]+[(.904,2.938),(.904,2.896),(-.904,2.896),(-.904,2.938)]
solid([front(.735,crown),front(2.124,crown)],paint)
for a,b,d,k in [(.593,2.282,0,INK),(.579,2.295,.079,Q)]:
    section=[(y*(1+d*.114),z+d) for y,z in roof]+[(y*(1+d*.114),z+d-.092) for y,z in roof[::-1]]
    solid([front(a,section),front(b,section)],k)
for s in SIDES:box((1.44,s*1.039,2.987),(1.719,.041,.053),gold)
box((1.44,0,3.239),(.669,.672,.087),D,.031)

group('Bunker • Coal & tail lights')
box((2.323,0,1.536),(.529,1.697,.695),shadow,.048)
box((2.355,0,1.879),(.522,1.784,.091),D,.023)
for i in range(3):
    for j in range(8):
        x=2.185+.148*i;y=(j-3.5)*.192
        cyl((x,y,1.874),(x+.036*cos(j),y+.029*sin(i+j),1.98+.071*sin(i*8+j)**2+.053*(1-i)),.137,[D,INK,Q][(i+j)%3],5,r2=.067,angle=j)
sign(2.602,0,1.531,.607,.231,gold,1)
sign(2.611,0,1.531,.568,.193,'engine',1)
for s in SIDES:
    lamp((2.632,s*.647,1.58),.124,(1,0,0),'stop')
    for x in (2.267,2.527):beam((x,s*.779,1.12),(x,s*.884,.36),.048,.052,D)
    for z in (.369,.633,.897):box((2.398,s*.883,z),(.368,.237,.049),S)

group('Pilot • Buffers & drawgear')
for s in SIDES:
    x=.091+2.477*s
    box((x,0,.876),(.192,1.99,.438),R,.033)
    for y in SIDES:
        turned((x,y*.659,.875),(s,0,0),[(.076,.164),(.135,.164),(.159,.087),(.336,.087),(.358,.176),(.399,.18),(.427,.147)],[INK,D,S,D,INK,Q],[D,Q],12)
        for yy in (.295,.895):cyl((x+s*.085,y*yy,.878),(x+s*.12,y*yy,.878),.035,D,6,M)
    box((x+s*.18,0,.856),(.234,.252,.171),INK,.018)
    box((x+s*.317,0,.861),(.112,.323,.123),Q,.011)
    post(x+s*.313,0,.763,.21,.046,S,8)
for s in SIDES:
    beam((-2.945,0,.165),(-2.532,s*.98,.165),.113,.103,shadow)
    beam((-2.527,s*.96,.172),(-2.316,s*.892,.741),.077,.075,D)
for i in range(-6,7):
    a=i/6
    beam((-2.945+.406*abs(a),a*.959,.164),(-2.434,a*.897,.703),.067,.069,R)
