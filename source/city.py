"""Generate the hand-placed waterfront. Run `python source/city.py /path/to/work/dir`."""
from citykit import *
from town import skyline, arcade, station, airport, street, docks, landscape
# Survey schedule: all roots point toward local -X. Surface elevations are explicit.
park(0,-6.24,-1.78,0,0,'Via Marina • westbound')
park(1,3.3,-4.59,0,0,'Stop 08 • boarding, waterfront side')
park(2,6.129,7.468,0,90,'Freight underpass • southbound to the quay')
park(3,-10.87,5.81,.115,16,'Produce deliveries • Mercato del Porto')
park(4,15.987,-11.779,.04,7,'Molo 3 • picking a pallet at the freight quay')
park(5,-19.35,-12.91,.05,20,'Sea wall renewal • fenced excavation')
park(6,-11.57,14.98,4.90,0,'Lume Centrale • elevated harbour line')
park(7,14.23,1.02,.012,0,'Route 3 • tramway to the station')
park(8,-1.532,-6.923,.14,12,'Caffè Luna • scooter parking')
park(9,1.25,-14.27,-1.072,14,'Mira • clearing the east mole, 0.262 m draft')
park(10,-19.39,6.97,.11,32,'Mail apron A2 • ready to taxi west')

group(D0,'01   |   Harbour cutaway • enamel edge and brass bead')
for z,h,w,d,k,b in [(-2.17,.32,47.92,34.92,'blueblack',.46),(-1.88,.095,48.1,35.1,'gold',.33),(-1.8,.49,48.19,35.19,'base',.32)]:box(0,0,z,w,d,h,k,b)
box(0,.12,-1.342,48.11,34.62,.174,'petrol',.241)
for x,w in [(-16.836,14.388),(17.458,13.107)]:box(x,0,-1.237,w,34.999,.347,'base',.071)
box(.616,3.351,-1.237,20.936,28.257,.348,'base')
box(0,-17.509,-1.422,47.76,.155,.32,'base',.057)
# Solid ground in three pieces around a recessed tidal dock.
cub(-23.956,-10.72,-1,23.956,17.488,-.064,'slate',.056,'asphalt');cub(-23.951,-17.50,-.99,-9.8,-10.715,-.06,'iron',.08);cub(11.25,-17.5,-.99,23.957,-10.715,-.06,'iron',.08)
for x,w,txt in [(-.15,5.7,'harbour'),(4.43,2.45,'legend')]:sign(x,-17.61,-1.389,w,.525 if w>4 else .31,txt,'base',.1)
for x in [-3.38,5.97]:pipe((x,-17.592,-1.38),(x,-17.628,-1.38),.08,'gold',8)
# Back street, boulevard and district floors.
group(D0,'02   |   Via Marina • asphalt and stone setts')
cub(-23.98,-6,-.085,23.985,2.6,0,'asphalt');cub(1.72,2.598,-.081,8.13,17.5,0,'asphalt')
for a,b in [(-24,-14.54),(-14.54,1.73),(8.11,24)]:cub(a,2.59,-.078,b,17.5,.11 if a==-24 else .115,'cement' if a==-24 else 'pave',.012)
cub(-24,-8.19,-.078,-13.84,-5.998,.14,'pave',.028);cub(-13.84,-10.72,-.078,10.979,-5.998,.14,'pave',.018);cub(-24,-17.49,-.087,-13.84,-8.17,.05,'soil',.06);cub(-13.84,-17.49,-.082,-9.8,-10.72,.14,'pave',.09)
# The walk steps down at the excavation fence.
cub(10.981,-17.486,-.083,24,-5.999,.04,'cement',.075)
# Paved block joints; thin inset lines, separate from the wheel bands.
for a,b,y1,y2,z in [(-24,1.72,2.6,3.92,.115),(8.13,23.99,2.6,4.97,.115),(-23.98,10.91,-8.14,-6,.14),(-13.8,10.91,-10.71,-8.15,.14),(-13.8,-9.83,-17.35,-10.72,.14)]:
    if a==-24:a=-14.48
    ny=round((y2-y1)/.89);nx=round((b-a)/1.18)
    for j in range(1,ny):
        y=y1+(y2-y1)*j/ny;stripe(a,y,b,y,z-.0041,.021,'stone')
    for j in range(1,nx):
        x=a+(b-a)*j/nx;pathbar(x,y1+.006,x,y2-.006,z-.007,.016,.0074,'stone')
for a,b,y,z in [(-24,-14.54,2.66,.11),(-14.54,1.72,2.66,.115),(8.13,23.98,2.66,.115),(-24,10.91,-6.06,.14)]:
    n=round((b-a)/1.2)
    for j in range(n):box(a+(j+.5)*(b-a)/n,y,-.035,(b-a)/n-.016,.197,z+.044,'curb' if j%6 else 'stone',.014)
for x in [1.67,8.185]:
    for n in range(12):box(x,3.24+1.23*n,0,.206,1.216,.125,'curb',.012)
for x in [-22.5,-15.85,-3.3,7.9,21.6]:
    for y in [-5.68,2.28]:
        if x>0 and x<8 and y>0:continue
        box(x,y,-.01,.62,.299,.017,'coal')
        for j in range(7):box(x-.27+.09*j,y,.005,.031,.268,.01,'metal')

group(D0,'03   |   Crosswalks, tram roadbed and boarding bay')
for x in [-15.21,.17,9.04,20.45]:
    for j in range(13):
        y=-5.52+j*.636
        if min(abs(y-.349),abs(y-1.691))<.17:continue
        stripe(x-.788,y,x+.788,y,0,.32)
    for s in pm:
        y1,y2=(-3.14,-.43) if s>0 else (-.27,2.31)
        if x==.17 and s>0:continue
        for lo,hi in [(y1,y2)] if s>0 else [(y1,.219),(.474,1.56),(1.82,y2)]:stripe(x+1.28*s,lo,x+1.28*s,hi,0,.145)
for i in range(23):
    x=-23.74+2.106*i
    if min(abs(x+.65-v) for v in (-15.21,.17,9.04,20.45))<1.57 or 1<x<8:continue
    stripe(x,-.37,x+1.18,-.37,0,.088,'ivory')
for x1,x2 in [(-23.93,-16.3),(-14.19,-.86),(1.3,7.7),(10.37,19.16),(21.7,23.91)]:
    stripe(x1,-3.246,x2,-3.246,0,.077,'sun' if x1==1.3 else 'roadline')
    if x1!=1.3:stripe(x1,-5.72,x2,-5.72,0,.073,'roadline')
for x in (-22.9,-20,-17.1,-13.87,-10.67,-7.47,-4.27,-1.07,10.73,13.57,16.41,21.59):
    for y in [-5.72,-3.245]:stripe(x,y-.22,x,y+.22,.0024,.075)
for x in (2.1,3.3,4.5,5.7,6.9):
    stripe(x,-5.73,x+.61,-5.73,0,.056,'sun')
label(7.38,-4.56,.001,.92,.59,'solo');label(-2.53,-4.56,.001,.76,.74,'p')
for x,y,angle in [(-11.98,-1.79,0),(-2.51,-1.79,0),(11.99,-1.79,0),(17.4,-1.79,0),(23.12,-1.79,0),(6.0,12.35,90),(3.24,5.28,-90),(-9,1.03,180),(-19.12,1.03,180)]:
    with move(x,y,0,angle):poly([(-1.16,0),(-.37,-.41),(-.48,-.113),(.89,-.113),(.89,.113),(-.48,.113),(-.37,.41)],-.008,.014,'roadline')
for j in range(7):stripe(4.88,3.38+j*2,4.88,4.47+j*2,0,.095)
for i in range(10):stripe(2.02+.643*i,2.99,2.02+.643*i,3.92,0,.31)
stripe(5.03,3.66,7.78,3.66,.0018,.126,'sun')
for y in [.349,1.691]:
    box(0,y,-.024,47.99,.207,.03,'basalt');box(0,y,-.013,48,.108,.025,'rail');box(0,y+.083,-.009,47.991,.026,.019,'coal')

station();airport();skyline();arcade();street();docks();landscape();finish()