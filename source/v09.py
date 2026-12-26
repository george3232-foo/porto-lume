"""Mira • short harbour tractor, with a high sheer forward and an open towing deck."""
from transit import *
vehicle(9,'Mira','Harbour tug')
nav='navy'; ocean='blue'; fire='mango'; ivory='milk'; brass='brass'
group('Hull • Boot stripe and sheer')
# Half breadths from the stem to the transom; third coordinate is the rise of the gunwale.
stations=[(-2.61,.13,.34),(-2.54,.39,.31),(-2.35,.64,.26),(-2.02,.855,.17),(-1.52,1.005,.08),(-1.05,1.045,.035),(-.4,1.06,0),(1.33,1.06,0),(1.97,1.015,.01),(2.34,.918,.04),(2.54,.73,.06),(2.61,.48,.064)]
path=[(x,s*y,d) for s in SIDES for x,y,d in (stations if s<0 else stations[::-1])]
def shell(z,a,b,rise=0):return [(x*a,y*b,z+rise*d) for x,y,d in path]
solid([shell(0,.875,.783),shell(.047,.904,.841),shell(.177,.94,.917,.12),shell(.219,.949,.933,.15),shell(.686,.995,.995,.39),shell(.9,1,1)],['wine',R,'claret',ocean,nav], 'wine','slate')
# Raised open bulwark with inlaid cream ribbon, wraparound rubber rubbing strake.
solid([shell(.875,.998,.998),shell(1.014,1,1,1),shell(1.059,1,1,1),shell(1.113,1,1,1),shell(1.113,.961,.918,1),shell(.874,.961,.918)],[nav,C,nav,'slate',ocean,nav],wrap=True)
solid([shell(1.076,.957,.914,1),shell(1.072,1.011,1.034,1),shell(1.095,1.021,1.052,1),shell(1.17,1.021,1.052,1),shell(1.193,1.01,1.032,1),shell(1.19,.957,.914,1)],[INK,D,T,Q,D,INK],wrap=True)
# MIRA painted on both bow quarters, following the flare.
for s in SIDES:
    def bow(t,z):
        x,y,d=ler(stations[3],stations[4],t)
        return (x,s*(y+.012),z+d*.5)
    plate([bow(.028,.672),bow(.972,.672),bow(.972,.861),bow(.028,.861)],(.027,-s*.044,0),'hull',nav)
    for i in range(2):
        p=-2.31+i*.136
        def slash(x,z):return (x,s*(.64+(x+2.35)*.652+.012),z)
        plate([slash(p,.565),slash(p+.069,.565),slash(p+.151,.933),slash(p+.082,.933)],(.04,-s*.05,0),C if i else fire)
sign(2.621,0,.694,.792,.239,'hull',1,.068)
group('Fenders • Tyres and stem pads')
for s in SIDES:
    for x,y,rise in [(-1.11,1.105,.045),(.245,1.123,0),(1.57,1.107,.005)]:
        z=.728+rise
        turned((x,s*y,z),(0,s,0),[(-.083,.149),(-.083,.234),(-.053,.279),(.043,.279),(.082,.242),(.091,.203),(.079,.15),(.054,.139),(-.057,.139)],[D,T,INK,T,'sidewall',T,D,B,D],n=16)
        for a in SIDES:
            line([(x+a*.14,s*(y-.151),1.162+rise),(x+a*.12,s*(y-.09),1.226+rise),(x+a*.093,s*(y+.052),1.2+rise),(x+a*.07,s*(y+.026),z+.234)],.018,'nickel',6)
    for x,y in [(-2.595,.179),(-2.511,.406)]:
        cyl((x+.1,s*y*.93,.656),(x,s*y,1.49),.087,T,10,D,r2=.095)
    box((2.59,s*.578,.862),(.155,.163,.523),T,.046)

group('Deckhouse • Doors and portholes')
hull([(-.23,0,.878,2.39,1.56,.17),(-.23,0,1.018,2.39,1.56,.17),(-.23,0,1.667,2.32,1.495,.143)],[nav,ivory],nav,C)
box((-.23,0,1.672),(2.53,1.648,.11),fire,.04)
for s in SIDES:
    for x in (-1.055,-.625,.552):
        turned((x,.758*s,1.357),(0,s,0),[(-.042,.155),(.025,.155),(.047,.137),(.048,.115),(.034,.105)],[nav,brass,'nickel',INK],[D,'skylight'],14)
    decal(s,.786,-.052,1.341,.509,.641,nav,.057)
    decal(s,.798,-.052,1.339,.454,.593,C)
    window(s,.804,-.052,1.464,.301,.218,G,.041,.16)
    decal(s,.834,.088,1.258,.114,.037,brass,.05)
    box((-.065,.852*s,1.015),(.548,.188,.068),Q,.014)
    for x in (-.359,.255):line([(x,s*.75,1.181),(x,s*.837,1.181),(x,s*.837,1.535),(x,s*.743,1.535)],.016,M)
    for y in (.247,.543):
        turned((-1.413,s*y,1.352),(-1,0,0),[(-.084,.127),(.02,.127),(.044,.104),(.038,.088)],[nav,brass,D],[D,G],12)
# machinery access hatch facing the winch
sign(.969,0,1.325,1.038,.482,nav,1,.073)
for i in range(5):sign(.984,0,1.154+i*.084,.941,.041,S,1)

group('Bridge • Panoramic glazing')
hull([(-.603,0,1.707,1.612,1.4,.149),(-.603,0,1.92,1.612,1.4,.149),(-.64,0,2.486,1.774,1.46,.149),(-.64,0,2.558,1.774,1.46,.149)],[fire,fire,'orange'],fire,fire)
sign(-1.425,0,1.813,.668,.16,'tug')
for j in (-1,0,1):
    y=j*.374
    pane([(-1.417,y-.176,1.953),(-1.417,y+.176,1.953),(-1.519,y+.181,2.448),(-1.519,y-.181,2.448)],(-1,0,-.21),F,.109)
for s in SIDES:
    for a,b,c,d in [(-1.25,-.653,-1.363,-.653),(-.625,.046,-.625,.084)]:
        pane([(a,.703*s,1.953),(b,.703*s,1.953),(d,.729*s,2.448),(c,.729*s,2.448)],(0,s,-.053),G,.103)
    pane([(.207,s*.126,1.963),(.207,s*.543,1.963),(.245,s*.563,2.448),(.245,s*.126,2.448)],(1,0,-.077),G,.11)
    decal(s,.71,-.622,1.821,1.206,.038,C)
    # Companionway life rings, alternating wraps.
    buoy=[]
    for i in range(24):
        a=i*TAU/24
        buoy.append([(.582+r*cos(a),s*(.821+y),1.397+r*sin(a)) for r,y in [(.14,-.041),(.205,-.041),(.23,-.022),(.23,.022),(.205,.041),(.14,.041),(.126,.022),(.126,-.022)]])
    solid(buoy,[ivory if i%6 in (2,3) else 'orange' for i in range(24)],wrap=True)
    box((.582,s*.773,1.556),(.157,.09,.076),nav)
box((-.645,0,2.559),(1.995,1.681,.092),nav,.032)
hull([(-.645,0,2.592,1.982,1.676,.148),(-.645,0,2.679,1.856,1.538,.145)],ivory,ivory,ivory)
group('Signal mast • Lamps and horn')
post(-.46,0,2.671,.108,.135,nav)
post(-.46,0,2.752,.757,.051,C,10,r2=.032)
for z,w in [(2.98,.445),(3.294,.298)]:
    rod((-.46,-w,z),(-.46,w,z),.024,C)
    for s in SIDES:rod((-.46,s*w*.86,z),(-.46,-s*.013,z-.157),.013,brass,6)
post(-.46,0,3.464,.081,.056,D);post(-.46,0,3.54,.077,.048,'lamp',10,end=Q)
for s in SIDES:
    box((-.98,s*.694,2.692),(.325,.18,.107),nav,.023)
    post(-.98,s*.694,2.736,.104,.075,'stop' if s<0 else 'jadeLight',10,end=INK)
    post(-.46,s*.423,2.962,.093,.043,H,8,end=nav)
post(-1.285,0,2.649,.15,.063,brass)
lamp((-1.322,0,2.852),.142)
post(-.113,-.332,2.66,.117,.036,D)
cyl((-.036,-.332,2.77),(-.316,-.332,2.77),.041,brass,12,INK,.087)
group('Funnel • Engine casing')
box((.615,0,1.79),(.648,.935,.168),nav,.056)
# Raked funnel, recessed soot-black throat.
solid([[(x+r*cos(i*TAU/20),r*sin(i*TAU/20),z) for i in range(20)] for x,z,r in [(.6,1.845,.304),(.628,1.947,.286),(.734,2.461,.261),(.746,2.522,.261),(.787,2.722,.255),(.798,2.78,.254),(.81,2.829,.29),(.825,2.912,.29),(.825,2.912,.216),(.766,2.596,.202)]],[D,nav,C,fire,C,INK,T,Q,B],D,B)
for s in SIDES:
    rod((.735,s*.367,1.839),(.91,s*.367,2.44),.037,'nickel')
    rod((.91,s*.367,2.426),(.91,s*.173,2.426),.03,S)

group('Tow deck • Warping drum and bitts')
box((1.606,0,.956),(.754,1.09,.128),nav,.041)
for s in SIDES:
    extrude([(1.272,1.007),(1.931,1.007),(1.723,1.373),(1.483,1.373)],.094,s*.424,fire)
    cyl((1.603,s*.302,1.26),(1.603,s*.364,1.26),.227,D,16,S)
    cyl((1.603,s*.45,1.26),(1.603,s*.517,1.26),.1,Q,12,brass)
cyl((1.603,-.44,1.26),(1.603,.44,1.26),.15,S,16)
for i in range(10):cyl((1.603,-.31+.062*i,1.26),(1.603,-.249+.062*i,1.26),.171,'nickel' if i%2 else Q,14)
for x,y,z in [(-1.979,.437,1.427),(2.228,.544,1.334)]:
    for s in SIDES:
        box((x,s*y,.943),(.394,.216,.11),ocean,.024)
        for dx in (-.102,.102):
            post(x+dx,s*y,.983,z-.983,.064,D,10)
            post(x+dx,s*y,z-.03,.059,.088,Q,10,end=S)
        rod((x-.194,s*y,z-.1),(x+.194,s*y,z-.1),.025,M)
# Tow staple on centreline of the stern
line([(2.359,-.167,.891),(2.359,-.167,1.369),(2.359,.167,1.369),(2.359,.167,.891)],.048,D)
rod((2.359,-.226,1.369),(2.359,.226,1.369),.064,brass)
group('Safety • Perimeter rails')
for s in SIDES:
    for run in [[(-2.323,.543,.255),(-1.925,.818,.15),(-1.421,.958,.073),(-.848,.985,.025),(-.411,.998,0)],[(.277,.998,0),(.918,.998,0),(1.544,.993,0),(2.038,.939,.015),(2.388,.796,.047),(2.518,.429,.064)]]:
        for x,y,h in run:post(x,s*y,1.155+h,.367,.024,ivory,8)
        for z,r in [(1.351,.014),(1.516,.022)]:line([(x,s*y,z+h) for x,y,h in run],r,ivory,8)
