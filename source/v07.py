"""No. 3, Old Town: reversible streetcar with recessed end platforms."""
from transit import *

vehicle(7,'Old Town 3','Electric tram')
gilt='brass'
ox='wine'

group('Running gear • Equalised trucks')
box((0,0,.611),(5.86,1.24,.293),D,.048)
for end in SIDES:
    pivot=end*1.395
    box((pivot,0,.458),(1.415,1.25,.282),INK,.038)
    for x in (pivot-.414,pivot+.414):
        cyl((x,-.93,.303),(x,.93,.303),.072,Q,8)
        for s in SIDES:
            turned((x,s*.743,.303),(0,s,0),
                   [(-.093,.303/cos(pi/16)),(-.051,.303/cos(pi/16)),(-.045,.273),(.084,.273),(.099,.238),(.084,.201)],
                   [S,Q,S,M,D],[D,INK],16)
            cyl((x,s*.805,.303),(x,s*.985,.303),.108,Q,10,S)
            cyl((x,s*.977,.303),(x,s*.999,.303),.059,D,8,'nickel')
    for s in SIDES:
        extrude([(pivot+u,z) for u,z in [(-.676,.51),(-.51,.266),(.51,.266),(.676,.51),(.62,.566),(-.62,.566)]],.081,.902*s,Q)
        for j in range(3):
            box((pivot,s*.954,.335+j*.061),(.43+j*.089,.061,.046),S if j==2 else D)
        for j in SIDES:box((pivot+j*.197,s*.983,.404),(.049,.038,.203),'nickel')
        box((pivot,s*.886,.605),(1.48,.171,.097),D,.018)
box((0,0,.433),(1.147,1.668,.322),Q,.055)
for s in SIDES:
    for i in range(8):decal(s,.844,(i-3.5)*.112,.435,.056,.174,INK)

group('Saloon • Waist rails & panels')
# The end cabins return around the corners, leaving room for sunken sliding doors.
def coach(z,h,y,k):
    over=(y-.994)*.58
    box((0,0,z),(4.246+2*over,2*y,h),k)
    for e in SIDES:
        nose=3.21+(y-.994)*.8
        p=[(e*x,u) for x,u in [(2.79-over,-y),(2.79-over,y),(nose-.38,y),(nose,y-.38),(nose,.38-y),(nose-.38,-y)]]
        solid([zplan(z+u*h,p) for u in (-.5,.5)],k)

hull([(0,0,.656,6.18,1.774,.339),(0,0,.763,6.39,1.839,.343)],ox,D,ox)
coach(1.078,.72,1.005,R)
coach(.758,.099,1.028,ox)
coach(.838,.037,1.012,'butter')
coach(1.993,1.19,.994,C)
coach(1.423,.105,1.027,'brick')
coach(1.471,.042,1.035,'butter')
for s in SIDES:
    for j in (-1,0,1):
        x=j*1.39
        decal(s,1.017,x,1.112,1.313,.421,'brick')
        decal(s,1.024,x,1.112,1.261,.374,R)
    decal(s,1.039,0,1.11,.966,.266,gilt)
    decal(s,1.049,0,1.11,.917,.223,'city')
    for i in SIDES:
        for j in range(3):decal(s,1.035,1.392*i,1.03+j*.073,.507-.089*j,.029,'butter')

group('Sashes • Seven bays')
for s in SIDES:
    for j in range(-3,4):
        x=.59*j
        window(s,1.006,x,2.003,.536,.937,G,.055,.115)
        decal(s,1.022,x,2.244,.516,.046,'cocoa')
        decal(s,1.019,x,2.339,.445,.122,'skylight')
    decal(s,1.029,0,1.523,4.241,.05,'cocoa',.047)

group('Vestibules • Steps & grab irons')
for e in SIDES:
    x=e*2.456
    box((x,0,1.651),(.687,1.763,1.904),ox)
    for s in SIDES:
        decal(s,.909,x,1.654,.607,1.751,'cocoa',.045)
        window(s,.921,x,1.988,.481,.993,'skylight',.032,.134)
        decal(s,.939,x,2.246,.468,.039,'cocoa')
        decal(s,.925,x,1.098,.47,.475,ox)
        decal(s,.939,x,1.098,.407,.414,'cocoa')
        decal(s,.944,x+e*.232,1.402,.041,.209,gilt,.044)
        for h,y in [(.443,.968),(.594,.918),(.736,.864)]:
            box((x,s*y,h),(.671,.236,.073),Q,.015)
            decal(s,y+.121,x,h,.632,.033,gilt)
        for j in SIDES:
            u=x+j*.293
            beam((u,s*.754,.733),(u,s*.996,.436),.046,.05,D)
            rod((u,s*.89,1.048),(u,s*1.018,1.12),.019,gilt,6)
            rod((u,s*1.018,1.111),(u,s*1.018,2.061),.019,gilt,6)
            rod((u,s*1.018,2.052),(u,s*.89,2.127),.019,gilt,6)

group('Platforms • Motorman glazing & headboards')
for e in SIDES:
    for j in SIDES:
        pane(front(e*3.218,contour(j*.291,1.996,.55,.923,.047)),(e,0,0),F,.112)
        q=[(e*(3.026+u/sqrt(2)),j*(.810-u/sqrt(2)),z) for u,z in contour(0,1.996,.433,.919,.043)]
        pane(q,(e,j,0),G,.12,.047)
        beam((e*3.238,j*.528,1.612),(e*3.238,j*.157,1.697),.025,.024,D)
        beam((e*3.238,j*.158,1.643),(e*3.238,j*.235,1.994),.023,.023,D)
    sign(e*3.301,0,2.544,1.213,.263,gilt,e,.186)
    sign(e*3.311,0,2.544,1.167,.216,'tram',e)

group('Fenders • Pilot grilles & lanterns')
for e in SIDES:
    cyl((e*3.19,0,1.099),(e*3.279,0,1.099),.216,ox,16,gilt)
    lamp((e*3.342,0,1.099),.181,(e,0,0))
    for s in SIDES:
        sign(e*3.237,s*.408,1.111,.303,.047,'butter',e)
        sign(e*3.235,s*.376,1.026,.212,.032,'butter',e)
        cyl((e*3.005,s*.785,1.131),(e*3.072,s*.852,1.131),.076,gilt,10,'stop')
        beam((e*2.867,s*.49,.581),(e*3.224,s*.49,.196),.075,.087,D)
    box((e*3.183,0,.656),(.309,1.646,.165),D,.062,S)
    box((e*3.318,0,.663),(.084,1.364,.048),'nickel',.014)
    box((e*3.222,0,.19),(.169,1.515,.094),Q,.029)
    for i in range(-5,6):beam((e*3.245,i*.129,.19),(e*3.137,i*.129,.607),.037,.048,Q)
    box((e*3.252,0,.455),(.352,.184,.105),INK,.032)
    post(e*3.365,0,.393,.134,.079,S,8,end=Q)

group('Roof • Cambered eaves & clerestory')
hull([(0,0,2.511,6.435,2.054,.394),(0,0,2.561,6.584,2.178,.422),(0,0,2.636,6.579,2.175,.42),
      (0,0,2.733,6.413,1.947,.313),(0,0,2.809,6.13,1.468,.224),(0,0,2.842,5.917,.994,.138)],
      [ox,R,'bone','bone','bone'],ox,'bone')
box((0,0,2.904),(4.952,1.116,.238),'cocoa',.058)
for s in SIDES:
    for i in range(-5,6):decal(s,.569,i*.438,2.915,.371,.127,G)
    box((s*2.699,0,2.845),(.425,.483,.344),ox,.04)
    sign(s*2.933,0,2.871,.348,.301,gilt,s,.069)
    sign(s*2.944,0,2.871,.304,.255,'route',s)
hull([(0,0,2.992,5.071,1.24,.125),(0,0,3.048,5.085,1.249,.136),(0,0,3.114,4.94,1.012,.105)],
     [ox,R],ox,R)

group('Current collector • Diamond frame')
for s in SIDES:
    for e in SIDES:
        post(.496*e,.316*s,3.107,.113,.071,D,8)
        post(.496*e,.316*s,3.144,.029,.092,'bone',8)
    box((0,.316*s,3.222),(1.183,.103,.084),Q,.012)
    for e in SIDES:
        knee=(e*.824,s*.316,3.541)
        beam((e*.114,s*.316,3.23),knee,.048,.053,'brick')
        beam(knee,(0,s*.316,3.854),.042,.048,Q)
        cyl((e*.824,s*.284,3.541),(e*.824,s*.369,3.541),.052,D,8,gilt)
        beam((e*.294,s*.316,3.31),(e*.681,-s*.316,3.478),.025,.027,Q)
    beam((0,s*.517,3.867),(0,s*.689,3.772),.067,.039,Q)
for e in SIDES:beam((e*.824,-.333,3.541),(e*.824,.333,3.541),.036,.038,D)
box((0,0,3.867),(.126,1.087,.06),D,.017,S,M)