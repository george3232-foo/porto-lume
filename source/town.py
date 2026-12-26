"""Porto Lume. Shared architectural details for the streets, port and station."""
from citykit import *

def line(a,b,n):return [a+(b-a)*j/(n-1) for j in range(n)]
def rows(x,w,n):return [x-w*.5+w/n*(i+.5) for i in range(n)]
def pier(x,y,z,h,r,k):
    cyl(x,y,z,r*1.48,.2,k,8);cyl(x,y,z+.18,r*1.15,h-.32,k,8,.92*r);cyl(x,y,z+h-.22,r*.98,.16,k,8,r*1.42);box(x,y,z+h-.09,3*r,3*r,.115,k)
def arch(x,y,z,w,h,k,d=.066,r=None):
    r=r or min(w*.5,h*.38);pts=[(x-w/2,z),(x+w/2,z)]+[(x+cos(a)*w*.5,z+h-r+r*sin(a)) for a in line(0,pi,11)];extrusion(pts,y,d,k)
def fence(x1,x2,y,z,h,k='blueblack',n=None):
    n=n or int((x2-x1)/1.67)+2
    for x in line(x1,x2,n):box(x,y,z,.078,.078,h+.042,k)
    for a in [.32,1]:box((x1+x2)/2,y,z+h*a-.025,x2-x1+.065,.061,.058,k)
def banner(x,y,z,w,h,text,bg='brass',thick=.15):
    bg='gold' if bg=='brass' else bg
    box(x,y+thick*.46,z-h/2-.048,w+.099,thick,h+.098,bg,.029);sign(x,y-.03,z,w,h,text,bg,.05)
def stripes(x,y,z,w,d,h,k='ruby',cl='ivory',n=9):
    for j in range(n):
        col=k if j%2==0 else cl;xx=x-w*.5+(j+.5)*w/n
        solid([[(xx+s*w/n/2,y+v,z+e) for s,v,e in [(-1,-d,-h),(1,-d,-h),(1,.08,0),(-1,.08,0)]],[(xx+s*w/n/2,y+v,z+e+.073) for s,v,e in [(-1,-d,-h),(1,-d,-h),(1,.08,0),(-1,.08,0)]]],col)
        box(xx,y-d+.007,z-h-.151,w/n-.006,.063,.209,col,.021)
    for s in pm:bar((x+s*w*.46,y,z-.68),(x+s*w*.46,y-d*.94,z-h-.008),.036,'iron')
def pitched(x,y,z,w,d,rise,col='terra',hip=.64,trim='tile',detail=1):
    box(x,y,z-.18,w+.07,d+.05,.193,trim,.073);b=w-hip*2
    solid([flat(rim(x,y,w,d),z),flat(rim(x,y,b,.187),z+rise)],col);box(x,y,z+rise-.025,b+.122,.252,.119,trim,.039)
    for s in pm:
        if detail:
            for u in line(-.486,.486,round(w/.39)):
                bar((x+w*u,y+s*d*.5,z),(x+b*u,y+s*.092,z+rise),.045,trim if int(u*88)%5 else 'salmon')
            for h in line(.045,.915,round(d/.88)):
                span=w-2*h*hip;box(x,y+s*((1-h)*d/2+h*.093),z+h*rise-.021,span,.052,.052,trim)
        for e in pm:bar((x+e*w*.5,y+s*d*.5,z),(x+e*b*.5,y+s*.093,z+rise),.112,trim)
def lightwell(x,y,z,w,d,k='metal'):
    box(x,y,z,w,d,.16,k);box(x,y,z+.154,w-.093,d-.093,.028,'roofglass')
    for u in line(-.44,.44,max(3,round(w/.41))):box(x+u*w,y,z+.18,.042,d,.04,'zinc')
def chimney(x,y,z,h=.79):
    box(x,y,z,.52,.55,h,'wheat',.04);box(x,y,z+h-.13,.6,.64,.17,'linen',.032);box(x,y,z+h+.03,.39,.44,.04,'coal')
    for s in pm:cyl(x+.13*s,y,z+h+.058,.088,.215,'tile',8);cyl(x+.13*s,y,z+h+.26,.119,.047,'salmon',8,cap='coal')
def vent(x,y,z,w=1.16):
    roof(x,y,z,w,.807,.525,'alum',.055,'cement');cyl(x,y,z+.52,.312,.048,'iron',12,cap='blueblack')
    for i in range(4):box(x,y-.405,z+.1+i*.084,w-.148,.025,.042,'slate')
    for i in range(5):box(x-.2+i*.1,y,z+.567,.018,.55,.013,'alum')
def door(x,y,z,w,h,k='teal',pane='shop',double=True):
    box(x,y-.026,z,w,.133,h,k);box(x,y-.096,z+.272,w-.123,.048,h-.362,pane)
    if double:box(x,y-.137,z+.037,.058,.052,h-.066,k)
    box(x,y-.125,z+h-.455,w-.046,.05,.063,k)
    for s in pm if double else [1]:box(x+s*(.112 if double else w*.366),y-.152,z+.825,.042,.097,.35,'gold')
def bench(x,y,z,ang=0):
    with move(x,y,z,ang):
        for s in pm:
            box(s*.59,0,0,.087,.436,.42,'blueblack');bar((s*.59,.15,.37),(s*.59,.258,.911),.057,'blueblack')
        for i in range(3):box(0,-.18+.18*i,.405,1.56,.157,.067,'maple',.022)
        for i in range(2):box(0,.165+.038*i,.56+.188*i,1.55,.069,.163,'camel')
def planter(x,y,z,w=1.52,d=.67,flowers=True):
    taper(x,y,z,w-.12,d-.118,.41,w,d,'clink',.049);box(x,y,z+.38,w+.062,d+.06,.079,'curb',.046,'umber')
    for i,u in enumerate(rows(x,w*.9,max(2,round(w/.338)))):
        h=rr(.245,.496);ball(u,y,z+.43+h*.34,.538,d*.94,h,choose(['green','leaf','fern']),6)
        if flowers and i%2==0:ball(u,y-.081,z+.41+h*.8,.22,.208,.192,choose(['papaya','sun','rose','white']),5)
def pot(x,y,z,r=.31):
    cyl(x,y,z,r*.67,.55,'terra',8,r);cyl(x,y,z+.49,r*1.08,.109,'tile',8,cap='soil')
    for i in range(3):ball(x+rr(-.13,.13),y+rr(-.106,.106),z+.76+i*.017,.413-i*.037,.39+i*.032,rr(.42,.74),['green','lime','leaf'][i],6)
def parcel(x,y,z,w=.52,d=.51,h=.46,k='wheat'):
    box(x,y,z,w,d,h,k,.016);box(x,y,z+.003,w*.106,d+.01,h+.008,'wax');box(x+w*.22,y-d/2,z+h*.55,w*.233,.017,h*.267,'linen')
def pallet(x,y,z,load=1,ang=0,k='camel',w=1.22,d=1.25):
    with move(x,y,z,ang):
        for j in [-1,0,1]:box(0,j*d*.425,0,w,.143,.191,'camel')
        for i in range(6):box(-w*.5+w*(i+.5)/6,0,.186,w/6-.023,d,.055,'wheat')
        for i in range(load):
            for s in pm:parcel(0,s*d*.224,.241+i*.44,w*.862,d*.437,.44,k if s>0 or i%2 else 'sand')
def cone(x,y,z):
    box(x,y,z,.342,.342,.049,'coal',.043);cyl(x,y,z+.037,.148,.475,'papaya',7,.037);cyl(x,y,z+.211,.113,.093,'linen',7,.095)
def stanchion(x,y,z,k='teal'):
    cyl(x,y,z,.09,.63,k,8,.071);cyl(x,y,z+.44,.085,.073,'ivory');cyl(x,y,z+.61,.093,.082,'gold')
def drum(x,y,z,k='ruby'):
    cyl(x,y,z,.315,.841,k,10,cap='iron');cyl(x,y,z+.835,.286,.012,k,10)
    for h in [.186,.598]:cyl(x,y,z+h,.337,.047,'iron',10)
    cyl(x+.164,y,z+.84,.045,.025,'ivory',6)

def station():
    group(D1,'04   |   Brick viaduct • arched ferry vaults')
    # Continuous bridge deck, open portal over Via Posta, rusticated abutments.
    cub(-23.98,12.74,4.06,23.98,17.46,4.53,'brick',.022,'cobble')
    for a,b in [(-23.96,1.72),(8.13,23.96)]:
        cub(a,12.99,.109,b,17.41,4.08,'rust');n=round((b-a)/4.66)
        for x in rows((a+b)/2,b-a,n):
            w=(b-a)/n-.33
            for Y,angle in [(12.954,0),(17.439,180)]:
                with move(x,Y,0,angle):
                    arch(0,.003,.115,w,3.785,'wheat',.151);arch(0,-.05,.127,w-.41,3.56,'umber',.103);arch(0,-.094,.123,w-.574,3.45,'blueblack',.056)
                    box(0,-.135,.12,w-.76,.038,2.13,'bottle');box(0,-.164,2.16,w-.523,.069,.135,'iron')
                    for s in [-1,0,1]:box(s*(w-.8)/3,-.168,.127,.045,.052,2.715 if s else 3.419,'slate')
                    box(w/2+.16,-.012,.116,.452,.361,3.971,'tile');box(w/2+.16,-.034,.133,.53,.391,.422,'stone');box(w/2+.16,-.043,3.76,.535,.399,.19,'sand');box(0,-.132,3.551,.32,.188,.428,'ivory')
    for y in [12.76,17.408]:
        box(0,y,4.012,47.94,.201,.18,'sand');box(0,y,4.369,48,.274,.215,'curb')
        box(4.93,y,3.997,6.64,.266,.424,'pine');box(4.93,y,3.94,6.727,.277,.081,'gold')
        for j in range(9):
            x=1.91+.748*j
            for s in pm:bar((x,y-.14,4.207),(x+.368*s,y-.14,4.019),.052,'copper')
    for x in [1.6,8.27]:
        box(x,15.08,.106,.416,4.588,3.97,'stone');box(x,12.72,.14,.377,.259,1.079,'saffron');sign(x,12.56,.742,.33,.96,'warning','coal',.11)
    banner(4.92,12.533,4.242,2.45,.47,'via','linen')
    group(D1,'05   |   Harbour Line • sleepers and polished rail')
    box(0,14.98,4.529,47.956,2.771,.081,'slate',.013)
    for x in line(-23.82,23.82,75):box(x,14.98,4.606,.234,2.079,.117,'umber',.019)
    for side in pm:
        y=14.98+.699*side
        for z,w,h,col in [(4.715,.225,.046,'iron'),(4.752,.074,.096,'basalt'),(4.836,.162,.064,'rail')]:box(0,y,z,48,w,h,col)
    for a,b in [(-23.9,-7.5),(1.44,23.87)]:fence(a,b,12.778,4.584,.613,'iron')
    fence(-23.9,23.9,17.387,4.584,.729,'iron')
    # Upper platform, open glazed marquise and suspended signs.
    group(D1,'06   |   Centrale • platform canopy')
    cub(-7.61,10.552,4.33,1.564,13.75,5.218,'stone',.035,'pave');box(-3.03,13.581,5.197,9.115,.197,.039,'sun')
    for x in [-7.22,-4.49,-1.77,1.16]:
        pier(x,12.05,5.218,2.469,.088,'teal')
        for s in pm:bar((x,12.05,6.968),(x,12.05+s*1.082,7.676),.105,'pine')
    for j in range(3):box(-3.07,11.23+j*1.076,7.596,9.44,.135,.186,'pine')
    roof(-3.07,12.11,7.742,9.66,3.123,.193,'teal',.07,'copper');lightwell(-3.07,12.109,7.93,8.725,1.594,'pine')
    for x in [-6.31,.237]:
        for s in pm:box(x+.471*s,10.676,7.314,.034,.042,.439,'gold')
        banner(x,10.557,7.196,1.531,.393,'stn','navy')
    # Sandstone booking hall. Three vaulted entrances, brass-trimmed waiting-room glazing.
    group(D1,'07   |   Centrale • booking hall and colonnade')
    with move(-2.28,7.01,.115):
        w=7.08;anchor('hall',0,2.5,0);box(0,2.81,0,w,5.62,4.91,'wheat',.093)
        for s in pm:
            for i in range(6):box(s*3.48,2.58,.046+.36*i,.272,5.228,.303,'sand')
        for z,d,h,k in [(.008,.21,.346,'stone'),(3.775,.21,.184,'curb'),(4.484,.21,.132,'wax'),(4.624,.474,.331,'ivory'),(4.931,.538,.096,'pine')]:box(0,2.676,z,w+d,5.391+d,h,k,.051)
        for x in [-2.18,0,2.18]:
            arch(x,-.068,.12,2.116,3.56,'linen',.193);arch(x,-.18,.129,1.827,3.34,'teal',.103);arch(x,-.22,.152,1.622,3.194,'shop',.078)
            door(x,-.242,.02,1.618,2.247,'pine','pane');box(x,-.271,2.648,.06,.094,.74,'gold')
            for s in pm:bar((x,-.296,2.431),(x+s*.52,-.296,3.051),.041,'copper')
        for x in [-3.29,-1.096,1.096,3.29]:pier(x,-.331,.035,3.732,.145,'ivory')
        box(0,-.448,3.668,7.353,.957,.134,'teal');box(0,-.936,3.679,7.387,.068,.081,'gold');banner(0,-.264,4.169,3.726,.694,'stn','teal',.295)
        for x in [-2.694,2.694]:
            for j in range(4):box(x-.384+j*.256,-.102,3.98,.133,.204,.323,'terra')
        pitched(0,1.867,5.028,7.478,4.176,1.09,'copper',1.06,'teal')
    group(D1,'08   |   Torre dell’Ora • four clock faces and lantern')
    with move(-1.18,8.918,.115):
        box(0,0,4.925,2.609,2.645,5.937,'terra',.117)
        for z,w,h,k in [(6.143,2.878,.248,'sand'),(7.081,2.788,.097,'wax'),(7.227,3.01,.166,'ivory'),(7.418,2.759,2.521,'wheat'),(9.86,2.891,.123,'sand'),(9.989,3.06,.204,'ivory'),(10.203,3.219,.134,'teal')]:box(0,0,z,w,w,h,k,.07)
        for a in range(0,360,90):
            with move(0,0,0,a):
                for x in [-.71,-.23,.23,.71]:arch(x,-1.335,6.41,.252,.625,'blueblack',.099)
                for x in [-1.187,1.187]:box(x,-1.402,7.398,.198,.183,2.468,'ivory',.022)
                for y,r,k in [(-1.436,1.055,'pine'),(-1.501,.96,'gold'),(-1.535,.883,'ivory')]:pipe((0,y+.1,8.665),(0,y,8.665),r,k,28)
                for i in range(12):
                    v=TAU*i/12;bar((.675*sin(v),-1.546,8.665+.675*cos(v)),(.814*sin(v),-1.546,8.665+.814*cos(v)),.045,'navy')
                for x,z in [(.563,.314),(-.411,.29)]:bar((0,-1.573,8.665),(x,-1.573,8.665+z),.071,'navy')
                pipe((0,-1.531,8.665),(0,-1.637,8.665),.084,'ruby',10)
        taper(0,0,10.335,3.194,3.194,1.54,1.172,1.172,'teal',.116)
        for s in pm:
            for e in pm:bar((s*1.54,e*1.54,10.368),(s*.534,e*.534,11.898),.088,'copper')
        box(0,0,11.859,1.312,1.312,.164,'gold',.064);cyl(0,0,11.993,.507,.639,'pine',8);cyl(0,0,12.56,.719,.692,'copper',8,.094);cyl(0,0,13.204,.097,.576,'gold',7,.018);ball(0,0,13.352,.258,.258,.268,'sun')

def airport():
    group(D3,'09   |   Posta Aerea • hangar 02')
    with move(-19.438,10.759,.11):
        anchor('hangar',0,.999,0);w=8.775;box(0,1.095,0,w,2.188,3.36,'aqua2',.079)
        for s in pm:
            x=s*3.865;box(x,-.022,.014,.892,.185,3.398,'wax');box(x,-.13,.01,.694,.062,2.915,'teal')
            for i in range(4):box(x,-.181,.41+.683*i,.591,.106,.161,'copper')
            box(s*3.353,-.079,.027,.155,.414,3.391,'ivory')
        box(0,-.054,.008,6.529,.097,3.268,'deep');box(0,-.114,.036,6.41,.061,3.074,'slate')
        for j in range(9):
            x=-2.84+j*.71;box(x,-.158,.042,.684,.051,2.948,'zinc');box(x,-.198,2.236,.579,.047,.539,'shop');box(x,-.226,2.493,.582,.021,.036,'alum')
        box(0,-.24,.01,.097,.104,2.988,'navy');box(0,-.209,.172,6.5,.062,.14,'sun');box(0,-.211,3.034,8.726,.22,.293,'navy');box(0,-.28,3.305,8.86,.408,.086,'sun')
        profile=[(-4.465,3.337),(4.465,3.337),(3.65,3.876),(2.587,4.287),(1.214,4.561),(-1.214,4.561),(-2.587,4.287),(-3.65,3.876)]
        extrusion(profile,1.03,2.49,'metal')
        for y in [-.234,.39,.98,1.628,2.147]:
            for a,b in zip(profile[1:],profile[2:]+[profile[0]]):bar((a[0],y,a[1]),(b[0],y,b[1]),.095,'zinc')
        banner(0,-.394,3.879,4.55,.761,'posta','ivory',.269);banner(-3.879,-.381,2.321,.757,.465,'garage','blueblack',.221)
        for x in [-3,3]:
            box(x,-.326,3.164,.544,.35,.118,'ink');box(x,-.501,3.163,.472,.036,.091,'linen')
    group(D3,'10   |   Taxiway A2 • markings, parcels and windsock')
    for x in [-23.78,-21.55,-16.694,-14.86]:stripe(x,2.91,x,10.35,.11,.027,'slate')
    for y in [3.053,5.22,8.239,10.094]:pathbar(-23.946,y,-14.829,y,.103,.033,.011,'slate')
    for y in [3.461,9.886]:stripe(-23.93,y,-17.321,y,.113,.078,'roadline')
    for j in range(12):stripe(-23.917+j*.717,3.732,-23.582+j*.717,3.732,.111,.09,'sun')
    with move(-19.39,6.97,.11,32):
        for a,b in [(-4.942,-1.003),(1.79,3.7)]:stripe(a,0,b,0,-.00452,.115,'sun')
        stripe(-1.029,-.75,-1.029,.75,-.00425,.117,'sun')
        for e in pm:
            stripe(-2.4,e*2.46,-1.873,e*2.46,.003,.099,'roadline');stripe(-2.4,e*2.46,-2.4,e*1.896,.003,.099,'roadline')
    label(-22.913,7.861,.117,1.421,1.012,'lane')
    x=-23.387;y=9.48
    box(x,y,.11,.486,.481,.208,'iron');cyl(x,y,.259,.059,4.423,'ivory',8,.028);cyl(x,y,4.58,.053,.271,'red')
    for i in range(6):pipe((x+.01+i*.21,y,4.68-i*.044),(x+.223+i*.21,y,4.636-i*.044),.196-i*.019,'red' if i%2==0 else 'white',10,.177-i*.019)
    with move(-14.628,2.923,.11,90):fence(0,7.764,0,1e-3,1.096,'iron',7)
    fence(-23.926,-14.628,2.813,.11,.724,'iron',8)
    for x in [-22.9,-16,-15.38]:cone(x,4.083,.11)
    pallet(-15.665,9.107,.11,2,-4,'wheat',1.063,1.068);parcel(-16.041,8.156,.11);parcel(-15.476,8.207,.11,.546,.506,.514,'sand')
    box(-15.036,5.928,.11,.354,.493,.631,'red',.06);banner(-15.021,5.671,.542,.326,.18,'mail','navy',.043)

def sash(x,y,z,w,h,shut='',rail=False,key='ivory',curve=False,flower=False):
    pane=choose(['pane']*10+['warm','shop']*2)
    if curve:
        arch(x,y-.04,z,w+.16,h+.153,key,.129);arch(x,y-.105,z+.026,w,h-.012,'blueblack',.076);arch(x,y-.145,z+.084,w-.119,h-.141,pane,.042)
    else:
        box(x,y-.036,z,w+.165,.116,h+.16,key);box(x,y-.104,z+.046,w,.064,h-.004,'blueblack');box(x,y-.136,z+.105,w-.114,.029,h-.129,pane)
        box(x,y-.087,z+h+.091,w+.28,.211,.108,key)
    box(x,y-.173,z+.086,.045,.048,h-.148,key);box(x,y-.169,z+h*.68,w-.063,.046,.047,key);box(x,y-.114,z-.024,w+.282,.288,.122,key,.026)
    if shut:
        for s in pm:
            xx=x+s*(w/2+.239);box(xx,y-.094,z+.042,.288,.104,h-.026,shut)
            for i in range(4):box(xx,y-.151,z+.156+i*(h-.392)/3,.227,.026,.063,'pine' if shut!='terra' else 'brick')
    if rail:
        box(x,y-.367,z-.13,w+.393,.789,.139,key,.047);box(x,y-.752,z+.555,w+.404,.057,.058,'pine');box(x,y-.751,z+.095,w+.33,.041,.04,'iron')
        for s in pm:box(x+s*(w+.33)/2,y-.38,z+.566,.044,.713,.045,'pine')
        for u in line(x-(w+.33)/2,x+(w+.33)/2,8):box(u,y-.744,z-.02,.032,.038,.603,'iron')
    if flower:
        box(x,y-.247,z+.06,w*.921,.29,.208,'terra',.033)
        for i in [-1,0,1]:
            ball(x+i*w*.287,y-.292,z+.323,.411,.265,.259,'fern',5);ball(x+i*w*.287-.031,y-.351,z+.424,.135,.144,.134,['red','sun','rose'][i],5)

def storefront(w,k,text,awn,alt='ivory'):
    for s in pm:
        x=s*w*.309;ww=w*.312;box(x,-.08,.151,ww+.105,.133,2.461,k);box(x,-.154,.526,ww-.027,.061,1.938,'shop');box(x,-.189,1.966,ww-.023,.02,.081,'gold');box(x,-.204,.521,.046,.063,1.91,k)
        box(x,-.204,.357,ww+.077,.143,.138,alt)
        for j in [-1,1]:box(x+j*ww*.218,-.213,.569,ww*.328,.054,.569 if j>0 else .362,'warm' if j>0 else 'pane')
    door(0,-.105,.01,w*.261,2.513,k)
    for s in pm:box(s*(w*.5-.119),-.087,.014,.231,.258,3.256,alt)
    box(0,-.147,2.581,w-.184,.297,.726,k,.049);banner(0,-.327,2.936,w*.693,.534,text,alt,.11)
    stripes(0,-.183,2.551,w-.332,1.202,.371,awn,'linen',11)

def skyline():
    # Street-wall rhythm: independent buildings and two fully dressed side elevations.
    for j,(x,w,y,n,k,t,shut,style) in enumerate([(10.282,3.904,5.643,2,'peach','forno','teal','tile'),(14.219,3.932,5.22,3,'mint','fiori','pine','flat'),(18.241,4.069,5.434,1,'sun','cinema','navy','film'),(22.105,3.594,5.10,3,'pink2','hotel','terra','hotel')]):
        d=12.482-y;h=3.518+n*2.461;long=style=='hotel';trim='ivory' if j!=1 else 'linen'
        group(D2,['11   |   Forno • shutters and bake ovens','12   |   Fiorista • sea-glass apartments','13   |   Cinema Rex • matinee','14   |   Hotel Aurora • roof garden'][j])
        with move(x,y,.115):
            for sx in pm:
                for sy in [.32,d-.31]:anchor('shop',sx*(w*.5-.294),sy,0)
            box(0,d/2,0,w,d,h,k,.041)
            for z,w1,dd,ht,kk in [(.006,.082,.072,.249,'clink'),(3.299,.231,.299,.159,trim),(3.456,.095,.115,.093,shut),(h-.146,.139,.152,.192,trim),(h+.042,.257,.177,.151,trim)]:box(0,d/2,z,w+w1,d+dd,ht,kk,.045)
            for s in pm:
                for i in range(3*(n+1)):box(s*(w*.5-.13),-.011,3.54+i*.598,.267,.137,.306,trim)
            if style!='film':
                storefront(w,'brick' if j==0 else 'teal' if j==1 else 'maroon',t,['terra','fern','navy','ruby'][j],trim)
                for i in range(n):
                    z=3.91+i*2.461
                    for u in [-w*.242,w*.242]:sash(u,0,z,1.039,1.741,shut if i!=0 and style!='hotel' else '',i==0 or long,trim,i==n-1,j==1 and (i==0 or u>0) or j==0 and u<0)
                # Dressed corners facing north-south cross streets.
                if j==0 or long:
                    with move((-1 if j==0 else 1)*w/2,d*.5,0,-90 if j==0 else 90):
                        for i in range(n):
                            for xx in rows(0,d-.47,3):sash(xx,0,3.91+i*2.461,1.076,1.706,shut if j==0 else '',long and i==0,trim,i==n-1)
                        for idx,xx in enumerate(rows(0,d-.173,3)):
                            door(xx,0,.016,1.479,2.469,shut,'shop' if idx!=2 else 'warm');stripes(xx,-.107,2.539,1.631,.643,.277,'terra' if j==0 else 'ruby','ivory',5)
                        banner(0,-.131,2.98,3.719,.487,'bread' if j==0 else 'oasis',trim,.164)
                if style=='tile':
                    pitched(0,d*.5,h+.196,w+.193,d+.212,1.196,'terra',.583,'tile');chimney(-1.111,d*.666,h+.578,1.317);chimney(.789,d*.41,h+.707,1.19)
                    banner(-1.51,-.176,3.68,.78,.28,'via','linen',.172)
                else:
                    box(0,d/2,h+.193,w+.149,d+.117,.22,'slate',.055,'stone');box(0,d*.5,h+.393,w-.181,d-.181,.031,'cement')
                    for s in pm:box((w/2-.081)*s,d*.5,h+.408,.144,d,.399,k,.013,'ivory');box(0,d*.5+s*(d/2-.089),h+.41,w,.176,.407,trim,.01)
                    vent(0,d*.796,h+.424);vent(.756,d*.592,h+.424,.883);lightwell(-.717,2.502,h+.424,1.324,1.843)
                    if long:
                        for s in pm:pot(s*1.128,1.096,h+.424,.326)
                        for u in [-.552,.552]:box(u,.669,h+.411,.086,.086,1.14,'pine')
                        banner(0,.385,h+1.429,3.064,.748,'oasis','gold',.336)
                        xx=1.246
                        for zz in [4.721,7.082,9.946]:box(xx,-.539,zz,.162,1.087,.149,'iron')
                        roof(xx,-1.084,4.201,.906,.413,6.457,'gold',.05);box(xx,-1.303,4.278,.816,.065,6.236,'ruby')
                        for i,ch in enumerate('HOTEL'):sign(xx,-1.345,9.795-i*1.18,.72,.983,'type_'+ch,'ruby',.063)
                        for s in pm:
                            for zz in line(4.42,10.39,15):pipe((xx+s*.419,-1.258,zz),(xx+s*.419,-1.342,zz),.045,'linen',6)
                    else:
                        chimney(1.25,4.041,h+.42,.853);box(0,4.828,h+.424,.079,.08,1.844,'metal')
                        for i in range(3):box(0,4.828,h+1.64+i*.268,1.021+i*.187,.046,.041,'alum')
            else:
                # Art Deco picture palace, theatre lights, freestanding crown and poster vitrines.
                box(0,-.048,.013,w-.312,.271,5.882,'terra',.093)
                for i in [-1,0,1]:door(i*1.151,-.192,.025,1.087,2.326,'ruby' if i else 'navy','pane' if i else 'warm')
                roof(0,-.776,2.272,w+.273,1.885,1.154,'ruby',.17,'navy')
                for z in [2.343,3.279]:box(0,-.766,z,w+.327,1.938,.071,'gold',.166)
                banner(0,-1.753,2.837,3.756,.542,'matinee','ivory')
                for u in line(-1.973,1.973,15):
                    for zz in [2.408,3.206]:pipe((u,-1.695,zz),(u,-1.766,zz),.045,'linen',6)
                for i in range(3):banner((i-1)*1.128,-.263,4.443,.965,1.398,'poster'+str(i+1),'gold',.126)
                for s in pm:
                    for i in range(3):box(s*(1.426+.198*i),.145,4.763,.141,.742,1.924+.431*i,'ivory')
                for z,k1 in [(5.577,'navy'),(5.75,'gold'),(5.898,'navy')]:box(0,-.192,z,4.036,.411,.142,k1,.041)
                banner(0,-.445,5.689,2.65,.455,'cinema','navy',.142)
                box(0,d/2,h+.191,w+.09,d+.089,.166,'navy',.018,'slate');vent(0,d*.78,h+.357);lightwell(0,d*.53,h+.357,2.673,1.771)
                for x1 in [-1.27,1.27]:box(x1,.342,h+.195,.112,.142,1.437,'navy')
                for i in range(3):box(0,.15,h+.42+i*.397,3.731-.411*i,.61-.049*i,.629,'gold' if i!=1 else 'terra',.128)
                banner(0,-.242,h+1.115,3.119,1.061,'rexx','ruby',.166)
    group(D2,'15   |   Via Posta • mailboxes, flowers and posters')
    pot(8.88,4.345,.115);pot(15.67,4.443,.115);planter(13.281,3.64,.115,1.568,.566);planter(22.556,3.193,.115,1.29,.564)
    for x in [12.13,12.716,13.286,13.794]:
        cyl(x,4.521,.115,.182,.457,'teal',6,.232)
        for i in range(4):
            dx=rr(-.183,.183);dy=rr(-.159,.159);z=rr(.733,1.064);pipe((x+.026*(i-1.5),4.521,.503),(x+dx,4.521+dy,z),.015,'pine',4);ball(x+dx,4.521+dy,z,.209,.2,.201,choose(['sun','pink2','red','linen']),5)
    box(19.885,3.709,.115,.531,.567,.793,'maroon',.086);roof(19.885,3.709,.876,.589,.612,.483,'red',.142);box(19.885,3.39,1.101,.391,.046,.075,'ink');box(19.885,3.416,.826,.251,.032,.215,'linen')
    for x in [9.622,10.436,11.231,16.412,17.245,18.098,18.481,21.028,21.908]:stanchion(x,2.923,.115,'pine')

def arcade():
    group(D2,'16   |   Mercato del Porto • open iron hall')
    for x in [-14.106,-11.555,-8.893,-6.37]:
        for y in [8.815,11.854]:
            anchor('market post',x,y,.115);pier(x,y,.115,3.392,.107,'pine');box(x,y,.124,.352,.335,.413,'clink',.033)
            for s in pm:
                if -14.7<x+s< -6.1:bar((x,y,2.641),(x+s*.795,y,3.403),.087,'teal')
        for s in pm:bar((x,10.349,4.648),(x,10.349+s*1.98,3.355),.146,'pine')
        box(x,10.31,3.366,.148,4.11,.148,'green')
    for y in [8.682,11.934]:box(-10.211,y,3.33,8.338,.186,.219,'teal')
    pitched(-10.207,10.312,3.559,8.412,4.357,1.21,'terra',.241,'brick');box(-10.211,10.321,4.627,6.779,.671,.464,'pine');box(-10.21,10.01,4.797,6.593,.085,.256,'roofglass');pitched(-10.209,10.313,5.139,7.07,.99,.26,'copper',.087,'teal',0)
    for a in line(-13.501,-6.925,11):box(a,9.958,4.751,.044,.086,.376,'ivory')
    for x in [-12.804,-10.22,-7.593]:stripes(x,8.726,3.252,2.524,.674,.364,'pine','ivory',7)
    banner(-10.244,8.038,3.69,3.795,.777,'market','gold',.213)
    for x in [-13.741,-6.737]:box(x,8.369,3.38,.073,.798,.143,'pine')
    for x in [-12.011,-8.468]:box(x,8.23,3.509,.109,.839,.099,'gold')
    group(D2,'17   |   Mercato • fish boxes, crates and fruit')
    for i,x in enumerate([-12.817,-10.22,-7.61]):
        box(x,8.946,.115,2.123,1.001,.752,['teal','green','tile'][i],.039);box(x,8.946,.851,2.429,1.052,.093,'wheat',.036)
        banner(x,8.378,.546,1.613,.378,['fish','fruit','forno'][i],'ivory',.12)
        for j in range(3):
            u=x+(j-1)*.766;box(u,8.925,.924,.727,.876,.174,'camel',.029,'umber')
            for e in pm:box(u+e*.338,8.925,1.078,.05,.843,.12,'wheat')
            for a in range(3):
                for b in range(3):
                    col=[['ice','aqua2','alum'],['red','fern','sun'],['wheat','papaya','lime']][i][j]
                    ball(u+(a-1)*.19,8.895+(b-1)*.236,1.157,.198,.242,.197 if i else .129,col,5)
        for e in pm:box(x+e*.714,11,.115,.802,.883,.87,'maple',.042,'sand')
    pallet(-13.784,5.177,.115,1,8,'maple',.978,1.163);parcel(-13.811,5.371,.796,.764,.648,.413,'sand')
    for i in range(2):parcel(-8.201,7.442,.115+i*.511,.753,.714,.511,'wheat' if i else 'camel')
    group(D1,'18   |   Piazza • clock, canopy and route signs')
    # Corner kiosk and tables on the square, leaving the cross-street open.
    for x in [-4.868,-.236]:
        box(x,6.221,.115,.098,.098,2.877,'pine');cyl(x,6.221,2.839,.211,.162,'gold',7)
    bench(-3.374,4.158,.115,180);bench(.063,4.079,.115,180)
    for x in [-1.685,.96,-5.344]:pot(x,6.104,.115,.318)
    for x in [1.156,-5.404]:
        box(x,3.205,.115,.336,.359,.836,'teal',.047);roof(x,3.205,.92,.365,.399,.246,'ivory',.062);box(x,3.009,1.026,.243,.039,.068,'ink')
    # A catenary of festival flags at both ends of the plaza.
    for x in [-14.11,-6.265]:
        cyl(x,3.328,.115,.058,3.664,'pine',8);ball(x,3.328,3.814,.167,.169,.181,'sun',6)
    for x0,x1,y,h in [(-14.11,-6.265,3.328,3.783),(-4.868,-.236,6.221,2.971)]:
        def hang(u):return (x0+(x1-x0)*u,y,h-.48*sin(u*pi))
        cord([hang(u) for u in line(0,1,11)],.014,'iron',5)
        for j,u in enumerate(line(.06,.94,round((x1-x0)*2.3))):
            a,b,c=hang(u);r=.141;extrusion([(a,c-.428),(a+r,c+.018),(a-r,c+.018)],y,.027,['red','sun','ivory','aqua','azure'][j%5])

def parasol(x,y,z,r=1.12,k='red'):
    cyl(x,y,z+.081,.186,.074,'iron');cyl(x,y,z+.097,.035,2.377,'ivory');cyl(x,y,z+2.51,.076,.142,'gold')
    for i in range(10):
        a=i*TAU/10;b=(i+1)*TAU/10;u=(a+b)*.5;p=[(x+.017*cos(u),y+.017*sin(u),z+2.56),(x+r*cos(a),y+r*sin(a),z+2.134),(x+r*cos(b),y+r*sin(b),z+2.134)]
        solid([[(a,b,c-.059) for a,b,c in p],p],k if i%2 else 'ivory')
        pathbar(p[1][0],p[1][1],p[2][0],p[2][1],z+1.984,.044,.102,k if i%2 else 'ivory')
    cyl(x,y,z+2.508,.096,.089,'gold',8,.054)
def table(x,y,z,umbrella=None,orient=-1):
    cyl(x,y,z,.279,.065,'iron');cyl(x,y,z+.045,.074,.686,'iron');cyl(x,y,z+.708,.511,.079,'maple',12,cap='sand');cyl(x+.31,y,z+.786,.085,.127,'white',8,cap='coffee');cyl(x-.259,y-.048,z+.786,.087,.174,'red',7)
    if umbrella:parasol(x,y,z,1.083,umbrella)
    for e in pm:
        with move(x+e*.839,y+e*orient*.224,z,(90 if e<0 else -90)+orient*14):
            for a in pm:
                for b in pm:bar((a*.201,b*.197,0),(a*.177,b*.176,.49),.038,'pine')
                bar((a*.176,.171,.404),(a*.176,.226,.918),.048,'teal')
            box(0,0,.426,.452,.435,.088,'copper',.066);box(0,.211,.691,.452,.065,.226,'teal',.023)

def street():
    group(D4,'19   |   Linea 3 • copper wire and brackets')
    for x in [-23.525,-16.819,-7.686,1.398,8.611,18.918,23.562]:
        y=2.961;z=.115 if x>-14.5 else .11
        cyl(x,y,z,.138,.375,'iron');cyl(x,y,z+.338,.084,4.375,'pine',8,.054);cyl(x,y,4.788,.118,.099,'gold');cyl(x,y,4.87,.075,.154,'pine',7,.026)
        bar((x,y,4.376),(x,.718,4.376),.075,'pine');bar((x,y,4.768),(x,.851,4.371),.058,'pine')
        for u in [1.027,2.529]:cyl(x,u,4.265,.099,.168,'ivory',7)
        cyl(x,1.02,3.913,.02,.434,'iron',6)
    pipe((-24,1.02,3.9266),(24,1.02,3.9266),.019,'coffee',8)
    for x1,x2 in zip([-23.525,-16.819,-7.686,1.398,8.611,18.918],[-16.819,-7.686,1.398,8.611,18.918,23.562]):
        cord([(x1+(x2-x1)*u,1.02,4.327-.231*sin(u*pi)) for u in line(0,1,7)],.012,'iron',5)
        for u in [.332,.666]:cyl(x1+(x2-x1)*u,1.02,3.918,.012,.22,'metal',5)
    for x in [-4.173,19.641]:
        pier(x,3.028,.115,2.746,.061,'pine');banner(x,2.877,2.583,1.143,.397,'tram03','ivory',.201)
    group(D4,'20   |   Fermata 08 • boarding and newspaper rack')
    # Open waiting bay, cut away on the waterfront side so the bus doors remain visible.
    bench(5.576,-7.561,.14,180)
    for x in [4.366,6.786]:
        box(x,-7.814,.14,.082,.099,2.417,'pine');box(x,-7.247,2.459,.1,1.377,.104,'teal');bar((x,-7.799,2.09),(x,-6.949,2.457),.057,'pine')
    roof(5.585,-7.219,2.539,2.846,1.528,.164,'teal',.058,'roofglass')
    for x in line(4.216,6.95,5):box(x,-7.22,2.689,.037,1.479,.038,'ivory')
    banner(5.573,-8.015,2.455,1.955,.373,'bus08','ivory',.158)
    for j in range(2):
        x=7.212+.57*j;box(x,-7.56,.14,.536,.475,.955,'terra' if j==0 else 'azure',.052);box(x,-7.797,.608,.436,.028,.274,'ivory');box(x,-7.807,.903,.298,.039,.061,'ink')
    for x in [1.466]:
        cyl(x,-6.454,.176,.063,2.742,'teal',8);cyl(x,-6.454,.14,.131,.326,'iron',8,.084);banner(x,-6.572,2.532,.619,.521,'number','teal',.121);banner(x,-6.565,1.986,.537,.468,'stn','teal',.112)
    for x in [-3.396,-2.819,-.208,.412]:stanchion(x,-6.259,.14,'iron')
    for x in [-2.94,-.31]:stripe(x-.306,-7.73,x+.308,-6.318,.147,.054,'white')
    box(-3.415,-7.161,.14,.077,.077,1.807,'iron');banner(-3.415,-7.262,1.854,.377,.432,'p','linen',.107)
    group(D4,'21   |   Enamel lanterns, crossings and signalling')
    for x,y,z in [(-22.858,-6.451,.14),(-12.683,-6.456,.14),(-4.517,-6.505,.14),(8.262,-6.548,.14),(18.512,-6.447,.04),(-11.861,2.988,.115),(-1.254,3.126,.115),(15.697,3.07,.115),(21.417,3.001,.115)]:
        s=1 if y<0 else -1
        cyl(x,y,z,.157,.165,'blueblack');cyl(x,y,z+.159,.115,.649,'pine',8,.081);cyl(x,y,z+.78,.068,3.134,'pine',8,.049);cyl(x,y,z+3.782,.089,.112,'gold')
        cord([(x,y,z+3.835),(x,y+s*.244,z+4.025),(x,y+s*.872,z+4.025),(x,y+s*1.061,z+3.868)],.054,'pine')
        cyl(x,y+s*1.061,z+3.741,.279,.164,'teal',10,.085);cyl(x,y+s*1.061,z+3.561,.159,.185,'ivory',10,.252);cyl(x,y+s*1.061,z+3.51,.095,.093,'gold',8,.157)
    for x,y,z,a in [(-16.472,-6.357,.14,-90),(-13.96,3.742,.115,90),(-.993,-6.287,.14,-90),(.928,3.665,.115,90),(9.988,-6.377,.14,0),(8.787,3.704,.115,90),(23.786,-6.281,.04,-90)]:
        with move(x,y,z,a):
            cyl(0,0,.111,.063,2.58,'metal',7);cyl(0,0,0,.096,.631,'gold',7);roof(0,-.069,1.958,.425,.29,1.026,'blueblack',.059);box(0,-.226,1.981,.344,.03,.932,'coal')
            for j in range(3):
                color=['aqua','sun','red'][j] if j==(0 if x<0 else 2) else 'metal';Z=2.133+j*.303
                pipe((0,-.223,Z),(0,-.277,Z),.113,color,10);box(0,-.307,Z+.114,.282,.159,.051,'ink',.04)
    group(D4,'22   |   Caffè Luna • tiled kiosk and terrace')
    with move(-9.621,-8.934,.14):
        anchor('cafe',0,0,0);box(0,0,0,4.209,2.825,2.63,'sand',.142);box(0,0,.12,4.241,2.876,.801,'teal',.166)
        for a,w,d in [(0,4.165,2.825),(180,4.165,2.825),(90,2.817,4.219),(-90,2.817,4.219)]:
            with move(0,0,0,a):
                box(0,-d/2,.918,w-.41,.128,1.364,'pine');box(0,-d/2-.064,1.055,w-.522,.05,1.116,'shop');box(0,-d/2-.126,.927,w-.343,.333,.131,'wheat',.038);box(0,-d/2-.104,1.031,.077,.065,1.222,'ivory')
                for s in pm:box(s*w*.266,-d/2-.106,1.069,.058,.051,1.092,'gold')
                if a==0 or a==180:banner(0,-d/2-.252,2.437,2.296,.463,'tea','ivory',.254)
                else:banner(0,-d/2-.214,2.413,1.316,.393,'ice','pink',.216)
        box(0,0,2.612,4.606,3.337,.182,'ivory',.212);pitched(0,0,2.852,4.692,3.476,.765,'salmon',1.154,'tile');chimney(1.31,.624,3.193,.777)
    for x,y,k,a in [(-12.035,-12.673,'ruby',1),(-11.821,-15.503,'teal',-1),(-5.688,-9.1,'ruby',-1),(-2.419,-9.33,None,1)]:table(x,y,.14,k,a)
    bench(1.228,-9.071,.14,0);planter(3.808,-9.683,.14,1.371,.596);bench(6.561,-9.036,.14);pot(7.926,-9.704,.14)
    for x,y in [(-13.042,-9.163),(-6.931,-7.548),(-3.965,-10.208),(-10.439,-11.101)]:pot(x,y,.14)


def buoy(x,y,z):
    cyl(x,y,z-.096,.39,.188,'red',10,.341);cyl(x,y,z+.076,.29,.523,'red',8,.105);cyl(x,y,z+.241,.248,.099,'linen',8,.208);cyl(x,y,z+.586,.046,.29,'ink');cyl(x,y,z+.871,.082,.162,'sun',6,.047)
def container(x,y,z,k,trim,logo,ang=0):
    with move(x,y,z,ang):
        w=4.662;d=1.756;h=1.889
        box(0,0,0,w,d,h,k,.047)
        for s in pm:
            for i in range(17):box(-2.145+i*.268,s*d/2,.078,.063,.099,h-.134,trim)
            for u in [.022,h-.066]:box(0,s*d/2,u,w+.054,.151,.077,trim)
            for e in pm:
                box(s*w/2,e*d/2,.009,.102,.139,h-.019,trim);box(s*w/2,e*.398,.112,.071,.727,h-.22,k);box(s*w/2+.039*s,e*.369,.14,.038,.05,h-.286,'alum')
        for j in range(12):box(-2.063+j*.375,0,h-.016,.06,d-.047,.052,trim)
        banner(0,-.97,1.092,2.161,.483,logo,trim,.104)
def barricade(x,y,z,ang=0):
    with move(x,y,z,ang):
        for s in pm:
            box(.637*s,0,0,.177,.543,.088,'iron');box(.637*s,0,.086,.087,.103,.922,'white');cyl(.637*s,0,1.003,.069,.117,'papaya')
        for z1 in [.327,.779]:
            box(0,-.047,z1,1.681,.134,.164,'white')
            for u in range(5):
                a=-.748+u*.331;extrusion([(a,z1-.001),(a+.164,z1-.001),(a+.264,z1+.165),(a+.1,z1+.165)],-.119,.029,'red')

def docks():
    group(D5,'23   |   Darsena • tidal water and reflections')
    # Cast edge, tidal colour change, moving highlights and wake broken up in short facets.
    cub(-9.818,-17.497,-.997,11.253,-10.639,-.81,'abyss',.051,'lag')
    patches=[]
    for i in range(302):
        x=rr(-9.697,10.904);y=rr(-17.381,-10.891);u=rr(.106,.88);d=rr(.016,.091);z=-.81+rr(.001,.004)
        if x+u>11.032 or ((x-1.25)/3.13)**2+((y+14.27)/1.396)**2<1:continue
        color=choose(['sea','tide','aqua2','tide','wake','water'])
        if any(px<x+u+.01 and x<pu+.01 and py<y+d+.01 and y<pd+.01 for px,pu,py,pd in patches):continue
        patches.append((x,x+u,y,y+d));poly([(x,y),(x+u*.72,y+d*.19),(x+u,y+d),(x+u*.28,y+d*.84)],z-.0095,.01125,color)
    with move(1.25,-14.27,-.81,14):
        for s in pm:
            for j in range(2):
                p=[(-2.651,.15),(-2.328,.711),(-1.482,1.11),(-.485,1.185),(1.61,1.182),(2.364,1.099),(3.961,1.664),(5.418,2.081)]
                for i,(a,b) in enumerate(zip(p,p[1:])):
                    xx,yy=a;xx2,yy2=b;dd=.111+j*.178;pos=s*(yy+dd);pos2=s*(yy2+dd)
                    if i==0 and j:continue
                    pathbar(xx,pos,xx2,pos2,-.009,rr(.045,.105),.021-.004*j,'foam' if not j else 'wake')
            for i in range(22):
                a=rr(2.61,6.912);b=s*rr(.021,.944);d=rr(.184,.747);pathbar(a,b,a+d,b+s*rr(.012,.103),-.014+i*.00039,.074,.019+.000197*i,choose(['foam','wake','tide']))
    buoy(-6.693,-15.393,-.81);buoy(9.224,-12.102,-.81)
    group(D5,'24   |   Sea walls • mooring rings, capstones and ladders')
    for x,y,z,w,a in [(.619,-10.712,.14,20.854,0),(-9.831,-14.159,.14,6.518,90),(11.219,-14.186,.04,6.528,-90)]:
        with move(x,y,z,a):
            box(0,.027,-1.076,w,.218,1.024,'slate');box(0,-.082,-.772,w-.023,.087,.396,'cobble');box(0,-.112,-.95,w-.016,.093,.126,'bottle')
            n=round(w/1.149)
            for j,u in enumerate(rows(0,w,n)):
                box(u,.023,-.189,w/n-.018,.365,.221,'curb' if j%3 else 'stone',.017)
                if j%3==0:
                    box(u,-.19,-.868,.201,.194,.802,'coal',.021);box(u,-.206,-.311,.209,.195,.122,'sun',.017)
                if j%4==1:
                    box(u,.171,.002,.356,.289,.087,'iron',.04);cyl(u,.171,.065,.105,.225,'blueblack',7);cyl(u,.171,.278,.155,.089,'gold',8)
            if not a:
                for start,end in [(-6.616,-2.622),(-1.601,2.137),(3.077,7.858)]:fence(start,end,.103,.021,.784,'pine')
                for u in [-7.48,2.596,9.001]:
                    for s in pm:cord([(u+s*.224,.151,.017),(u+s*.224,.151,.335),(u+s*.224,-.277,.335),(u+s*.224,-.284,-.938)],.037,'gold')
                    for j in range(5):bar((u-.235,-.286,.182-j*.23),(u+.235,-.286,.182-j*.23),.051,'gold')
    # Asymmetric round beacon at the end of the pier.
    x=-10.54;y=-16.779
    cyl(x,y,.14,.52,.236,'stone',10);cyl(x,y,.375,.433,1.912,'white',10,.279);cyl(x,y,.848,.413,.407,'red',10,.377);cyl(x,y,1.743,.339,.438,'red',10,.322);cyl(x,y,2.281,.516,.134,'ink',10);cyl(x,y,2.407,.284,.588,'warm',8)
    for u,v in circle(5):cyl(x+u*.269,y+v*.269,2.411,.032,.618,'iron',5)
    cyl(x,y,2.983,.419,.224,'red',10,.09);cyl(x,y,3.184,.041,.239,'gold',6)
    group(D5,'25   |   Sea wall works • shale, footings and spoil')
    for x in [-22.991,-21.088,-19.147,-17.242,-15.321]:barricade(x,-8.514,.05)
    for y in [-9.802,-11.728,-13.669,-15.613]:barricade(-14.182,y,.05,90)
    for x in [-22.992,-21.073,-19.188,-17.288,-15.42]:barricade(x,-17.11,.05,180)
    for y in [-9.813,-11.871,-13.929,-15.987]:barricade(-23.683,y,.05,-90)
    for x,y,r in [(-21.868,-15.566,1.22),(-16.093,-10.247,.928),(-15.853,-15.66,.919)]:
        for j in range(3):
            h=r*(1-j*.211);dx=rr(-.642,.642);dy=rr(-.482,.482);cyl(x+dx*.367,y+dy*.367,.046-.004*j,.893*h,.849*h,['dirt','soil','camel'][j],7,.193*h)
        for j in range(21):
            a=rr(0,TAU);b=rr(.67,1.08)*r;q=rr(.083,.286);ball(x+cos(a)*b,y+sin(a)*b,.049+q*.312,q*1.36,q,.741*q,choose(['clink','stone','cedar','dirt']),5)
    for j in range(3):
        y=-9.498-j*.604;pipe((-22.531,y,.341),(-20.072,y,.341),.301,'cement',12);pipe((-22.551,y,.341),(-22.513,y,.341),.217,'coal',12);pipe((-20.063,y,.341),(-20.084,y,.341),.226,'iron',12)
    for x,y in [(-20.673,-11.483),(-17.512,-10.416),(-15.166,-12.29),(-15.701,-13.681),(-20.136,-16.479),(-22.979,-13.461)]:cone(x,y,.05)
    for s in pm:
        x=-17.004+s*.512;box(x,-16.752,.05,.102,.1,1.628,'iron');cyl(x,-16.752,1.656,.114,.187,'papaya')
    banner(-17.004,-16.861,1.329,1.554,.469,'works','ink',.112)
    for j in range(2):
        for x in line(-20.021,-16.112,17):
            y=-11.713-j*.648+(x+17.951)*.279
            if x>-17.377:stripe(x,y,x+.102,y-.271,.05,.048,'dirt')
    group(D6,'26   |   Molo 3 • bonded warehouse and stacked containers')
    # Short quay warehouse, corner loading door, clerestories and corrugated canopy.
    with move(21.485,-10.178,.04):
        anchor('warehouse',0,1.248,0);box(0,1.735,0,4.572,3.467,3.515,'terra',.057);box(0,1.736,.013,4.607,3.528,.354,'brick',.058)
        for a,dx,v,w in [(0,0,0,4.444),(-90,-2.261,1.74,3.413),(90,2.255,1.74,3.402)]:
            with move(dx,v,0,a):
                for s in pm:box(s*(w/2-.121),-.021,.06,.201,.181,3.409,'wheat')
                box(0,-.059,.006,w-.622,.086,2.383,'navy');box(0,-.114,.041,w-.806,.057,2.215,'metal')
                for j in range(10):box(0,-.148,.18+j*.216,w-.842,.023,.046,'iron')
                box(0,-.199,2.446,w+.042,.996,.115,'navy');box(0,-.687,2.457,w,.033,.067,'sun')
                for j in range(5):box((j-2)*w*.17,-.039,2.776,w*.145,.095,.531,'shop')
        pitched(0,1.749,3.641,4.949,3.802,.851,'slate',.182,'iron');lightwell(0,1.745,4.464,3.261,.821,'metal')
        banner(0,-.722,2.831,2.813,.503,'cargo','gold',.094)
        for s in pm:bar((s*.877,-.681,2.46),(s*.877,-.038,3.068),.062,'iron')
    container(20.701,-15.839,.04,'teal','pine','cargo');container(20.844,-13.769,.04,'rust','brick','express');container(20.789,-14.023,1.994,'deep','navy','cargo')
    for x in [19.217,19.868,20.521,21.174]:drum(x,-11.637,.04,choose(['red','gold','teal']))
    for x,y,n,a in [(17.114,-7.32,2,0),(17.278,-9.033,3,0),(17.502,-15.917,1,-8),(12.531,-8.083,2,7),(13.994,-8.002,1,3)]:pallet(x,y,.04,n,a)
    # Pallet beams between the 650 mm fork centres. Both forks stay inside the openings.
    with move(15.987,-11.779,.04,7):pallet(-1.53,0,0,2,0,'maple',1.211,1.375)
    for x1,y1,x2,y2 in [(12.02,-9.003,18.599,-9.003),(11.897,-17.161,23.566,-17.161),(15.551,-6.156,15.551,-9.073),(18.153,-13.566,18.153,-16.855),(11.694,-10.503,11.694,-17.117)]:stripe(x1,y1,x2,y2,.04,.109,'sun')
    for j in range(7):stripe(11.712,-16.946+j*.866,12.162,-16.648+j*.866,.041,.09,'sun')
    group(D6,'27   |   Electric dock crane • lattice jib and hook')
    with move(11.958,-15.864,.04,-17):
        box(0,0,0,1.597,1.573,.161,'iron',.114);cyl(0,0,.14,.651,.331,'navy',10);cyl(0,0,.419,.551,2.372,'saffron',8,.333);cyl(0,0,2.713,.585,.349,'iron',10);cyl(0,0,2.947,.712,.166,'saffron',10)
        box(.082,0,3.1,2.504,1.319,.331,'mustard',.089);box(1.166,0,3.314,.926,1.31,.879,'iron',.112)
        roof(-.485,-.164,3.382,1.172,.966,1.264,'gold',.1);box(-.51,-.656,3.792,.987,.062,.686,'shop');box(-1.091,-.148,3.793,.061,.842,.702,'pane');box(-.525,-.688,3.806,.046,.056,.674,'ivory');box(-.464,-.17,4.658,1.336,1.099,.111,'navy',.052)
        banner(.997,-.67,3.799,.716,.37,'lift','iron',.093)
        for s in pm:
            y=s*.459
            bar((.032,y,3.369),(.267,y,5.67),.123,'saffron');bar((1.286,y,3.654),(.267,y,5.67),.119,'gold');bar((.267,y,5.67),(-.864,y,4.874),.121,'work')
            pipe((.251,y,5.672),(-3.888,y,6.567),.021,'ink',6)
            a=(-.138,y,4.886);b=(-4.706,y,6.539)
            for dh in [0,.46]:bar((a[0],y,a[2]+dh),(b[0],y,b[2]+dh),.104,'work')
            for j in range(9):
                u=mix(a,b,j/9);v=mix(a,b,(j+1)/9);bar((u[0],y,u[2]+.46*(j%2)),(v[0],y,v[2]+.46*(1-j%2)),.069,'saffron')
                if j%2==0 and s==1:bar((u[0],-.46,u[2]),(u[0],.46,u[2]),.075,'gold')
        bar((.26,-.547,5.659),(.26,.55,5.659),.134,'gold');box(-4.665,0,6.51,.241,1.068,.539,'saffron');pipe((-4.676,-.561,6.75),(-4.676,.569,6.75),.132,'iron',9)
        for u in pm:pipe((-4.668,u*.1,6.735),(-4.668,u*.1,3.22),.025,'ink',6)
        box(-4.668,0,2.98,.341,.336,.419,'gold',.066);sign(-4.668,-.194,3.191,.25,.215,'warning','ink',.05);cord([(-4.67,0,3),(-4.67,0,2.839),(-4.515,0,2.681),(-4.634,0,2.515),(-4.826,0,2.57),(-4.873,0,2.713)],.049,'blueblack',7)
    for s in pm:box(14.502+.857*s,-16.648,.04,.097,.097,1.726,'iron')
    banner(14.502,-16.746,1.525,2.041,.551,'dock','navy',.113)

def passenger(x,y,z,deg=0,outfit='',bag=False,step=0,scale=1,work=False):
    # Tailored silhouettes, asynchronous strides, a dozen colourways. Measured from the soles.
    skin=choose(['skin','pale','honey','umber2','pink','skin']);shirt=outfit or choose(['rose','teal','ivory','red','sun','green','deep','ice','saffron','azure','ivory','plum','bottle','pink2','terra'])
    hair=choose(['coffee','ink','camel','umber','coal','cedar','wheat']);trousers=choose(['navy','clay','denim','pine','coal','umber','iron']);coat=choose([False,True,False,False]) and not work
    if work:trousers='denim';shirt=outfit or 'papaya';cap='sun'
    else:cap=choose(['ivory','deep','terra',None,None,None,None,None])
    q=scale*rr(.924,1.055);stride=step or rr(-.043,.041)
    actor(x,y,z,deg,q,stride)
    with move(x,y,z,deg):
        for s in pm:
            yy=stride*s*q;lay=.102*q*s;anchor('shoe',lay,yy-.035*q,0)
            box(lay,yy-.032*q,0,.146*q,.281*q,.118*q,'blueblack',.035*q)
            a=(lay,yy,.092*q);b=(s*.108*q,yy*.5-.064*q,.446*q);c=(.102*s*q,0,.833*q)
            pipe(a,b,.085*q,trousers,5,.097*q);pipe(b,c,.093*q,trousers,5,.118*q)
        box(0,0,.739*q,.37*q,.219*q,.174*q,trousers,.043*q)
        solid([flat(rim(0,y*q,w*q,d*q,.049*q),h*q) for y,w,d,h in [(0,.512 if coat else .376,.34 if coat else .251,.631 if coat else .825),(0,.343,.243,1.046),(-.015,.45,.292,1.278),(-.024,.326,.247,1.359)]],shirt)
        if work:
            for h in [.972,1.14]:box(0,-.009*q,h*q,.414*q,.296*q,.049*q,'sun',.045*q)
        elif coat:box(0,0,.91*q,.411*q,.284*q,.046*q,'ebony',.049*q)
        cyl(0,-.026*q,1.302*q,.082*q,.166*q,skin,6);ball(0,-.045*q,1.542*q,.337*q,.318*q,.374*q,skin,7)
        for s in pm:
            ball(s*.16*q,-.037*q,1.529*q,.041*q,.086*q,.089*q,skin,4)
            box(s*.061*q,-.182*q,1.558*q,.027*q,.049*q,.033*q,'ink')
        cyl(0,-.027*q,1.624*q,.178*q,.113*q,hair,8,.124*q);box(0,.062*q,1.493*q,.29*q,.149*q,.185*q,hair,.048*q)
        if cap:
            cyl(0,-.039*q,1.655*q,.204*q,.119*q,cap,8,.147*q);box(0,-.21*q,1.673*q,.272*q,.195*q,.036*q,cap,.062*q)
            if work:cyl(0,-.039*q,1.659*q,.235*q,.037*q,'saffron',8)
        elif coat:ball(0,.136*q,1.652*q,.259*q,.211*q,.239*q,hair,6)
        for s in pm:
            a=(s*.193*q,-.006*q,1.262*q);b=(.257*s*q,-stride*s*.52*q,1.021*q);c=(s*.264*q,(-.088-stride*s*.811)*q,.827*q)
            pipe(a,b,.101*q,shirt,6,.084*q);pipe(b,c,.078*q,shirt if work or coat else skin,6,.059*q);ball(*c,.142*q,.139*q,.174*q,skin,5)
        if bag:
            bx=.328*q;by=c[1];box(bx,by,.365*q,.216*q,.341*q,.345*q,choose(['wheat','brick','teal','gold','plum']),.039*q)
            for s in pm:bar((bx,by+s*.096*q,.697*q),c,.024*q,'coffee')
        if not bag and step and not work:roof(0,.139*q,.925*q,.308*q,.191*q,.382*q,choose(['gold','rust','teal']),.051*q)

def tree(x,y,z,h=4.4,r=1.22,roundbed=True):
    with move(x,y,z):
        anchor('tree',0,0,0)
        if roundbed:
            cyl(0,0,0,.697,.173,'stone',10,.695,'curb');cyl(0,0,.163,.549,.032,'soil',10,cap='moss')
        cyl(0,0,.061,.17,h*.58,'cedar',7,.094)
        for a in [0,2.07,4.31]:
            u=cos(a)*r;v=sin(a)*r;pipe((0,0,.39*h),(u*.48,v*.48,h*.669),.092,'cedar',6,.046)
        mood=choose([['leaf','green','fern','grass','fern'],['pine','leaf','leaf','green','fern'],['green','fern','fern','grass','lime']])
        for i in range(6):
            a=TAU*(i*.2+.041);u=cos(a)*r*.512;v=sin(a)*r*.512;f=rr(.882,1.107)
            if i==5:u=v=0
            ball(u,v,(.832 if i==5 else .687+rr(-.052,.053))*h,1.226*r*f,1.211*r*f,1.448*r*f,mood[4 if i==5 else i%4],7)
        if roundbed:
            for i in range(6):
                u,v=circle(6)[i];ball(u*.334,v*.344,.283,.388,.336,.267,choose(['fern','leaf','grass']),5)

def palm(x,y,z,h=3.85):
    with move(x,y,z):
        anchor('palm',0,0,0);cyl(0,0,0,.469,.16,'curb',9,cap='soil');p=[(0,0,.031),(.066,.011,h*.36),(.024,.047,h*.64),(-.19,.064,h)]
        for i in range(3):pipe(p[i],p[i+1],.147-i*.021,'camel',8,.117-i*.019)
        for j in range(11):
            q=(j+1)/12;u=mix(p[int(3*q)],p[int(3*q)+1],3*q%1);cyl(*u,.154-j*.005,.053,'cedar',7)
        ball(*p[-1],.501,.451,.421,'pine',7)
        for i in range(12):
            with move(*p[-1],i*137.5):
                r=rr(1.126,1.769);delta=rr(-.718,.338);k=['leaf','green','fern','lime','leaf'][i%5];pts=[(0,.082,.02),(.37*r,.186,.35),(.711*r,.205,.301+delta*.456),(r,.011,delta-.113)]
                for j,(a,b) in enumerate(zip(pts,pts[1:])):
                    x1,w1,z1=a;x2,w2,z2=b
                    for s in pm:
                        c=[(x1,0,z1),(x2,0,z2),(x2,w2*s,z2-.079),(x1,w1*s,z1-.075)]
                        if s<0:c.reverse()
                        solid([[(x,y,z-.037) for x,y,z in c],c],k if s==1 else 'green')

def gull(x,y,z,a=0):
    with move(x,y,z,a):
        for s in pm:cyl(s*.042,0,0,.009,.128,'gold',5)
        ball(0,0,.181,.189,.353,.169,'white',6);ball(0,-.119,.286,.148,.139,.148,'linen',6);pipe((0,-.155,.278),(0,-.293,.264),.04,'saffron',5,.008)
        for s in pm:pipe((s*.057,-.061,.205),(s*.051,.249,.194),.066,'slip',5,.019,'ink')

def landscape():
    group(D7,'28   |   Gardens • palms, canopy trees & tubs')
    for x,y,z,h,r in [(-13.688,7.317,.115,3.217,.786),(-6.867,5.077,.115,4.493,1.139),(.639,5.22,.115,3.352,.869),(-14.765,-6.978,.14,3.681,1.047),(-7.593,-6.826,.14,3.172,.88),(9.845,-9.183,.14,4.337,1.234),(23.294,4.098,.115,3.837,.936)]:tree(x,y,z,h,r)
    for x,y,z,h in [(-18.411,-6.991,.14,3.863),(-13.155,-10.984,.14,3.876),(-4.047,-8.053,.14,3.738),(8.842,-7.177,.14,4.156),(-.467,5.238,.115,3.994),(11.631,3.496,.115,4.092)]:palm(x,y,z,h)
    for x,y,z,w,d in [(-20.598,-7.271,.14,2.421,.698),(-16.752,-7.633,.14,1.409,.62),(-11.301,-6.672,.14,2.172,.733),(-7.084,6.799,.115,1.682,.645),(-21.627,11.91,4.584,1.529,.595)]:
        if x==-21.627:continue
        planter(x,y,z,w,d)
    group(D7,'29   |   Commuters on the piazza & station platform')
    for x,y,a,bag,step in [(-3.398,5.422,154,1,.11),(-2.548,5.761,-48,0,-.14),(-4.568,4.372,27,1,.09),(-.063,3.316,-85,1,-.161),(-2.244,3.728,83,0,-.128),(-7.172,12.882,-52,0,0),(-6.143,12.783,173,1,0),(-5.35,11.252,95,0,.14),(-3.036,11.663,-94,1,-.14),(-.737,11.343,84,1,0),(.535,12.638,170,0,0)]:passenger(x,y,5.218 if y>10 else .115,a,bag=bag,step=step)
    for x,y,a,col,b,s in [(-12.39,7.619,148,'ivory',True,1),(-9.628,7.88,196,'red',False,.906),(-7.262,7.751,98,'deep',True,1),(-11.476,3.646,39,'teal',False,1),(-10.529,3.607,-73,'sun',False,.729),(-8.812,3.21,98,'rose',True,.983),(-13.179,3.51,-88,'deep',False,1),(-10.589,9.844,13,'ivory',False,1),(-7.984,9.936,17,'teal',False,1)]:passenger(x,y,.115,a,col,b,.124 if y<4 else 0,s)
    group(D7,'30   |   Boarding the bus and crossing Via Marina')
    for x,y,z,a,b,step,q in [(2.506,-6.482,.14,174,1,0,1),(3.352,-6.783,.14,149,0,0,.923),(4.271,-6.492,.14,111,1,.071,1),(6.155,-6.641,.14,-168,0,0,1),(7.248,-6.658,.14,106,1,-.082,.961),(3.445,-8.456,.14,-81,0,.161,1),(.002,-1.333,0,188,1,.183,.978),(.423,-2.414,0,167,0,-.142,1),(-15.369,-4.292,0,-5,1,-.159,1),(-14.838,-2.874,0,7,0,.127,.921),(20.232,-1.664,0,-8,0,-.139,1),(20.647,-2.473,0,8,1,.16,.737),(-4.762,3.173,.115,22,1,0,1),(-8.17,3.142,.115,70,0,.09,.826)]:passenger(x,y,z,a,bag=b,step=step,scale=q)
    group(D7,'31   |   Shop crowds, air mail, dockhands and builders')
    for x,y,a,b,t in [(9.439,4.265,150,1,0),(10.127,3.768,179,0,-.149),(12.357,3.202,135,0,0),(14.586,3.692,-61,1,.094),(15.387,3.722,55,0,0),(16.795,4.503,153,0,0),(17.463,4.379,-161,1,-.129),(18.634,4.209,-87,0,.113),(19.311,3.283,103,0,.172),(21.081,4.021,-166,1,.074),(22.071,4.401,13,1,.144)]:passenger(x,y,.115,a,bag=b,step=t)
    for x,y,z,a,col,worker in [(-16.004,6.612,.11,67,'navy',1),(-21.247,9.554,.11,-51,'blueblack',1),(-16.743,-11.23,.05,35,'saffron',1),(-15.255,-14.532,.05,129,'papaya',1),(-22.724,-11.715,.05,-25,'papaya',1),(13.343,-11.357,.04,-48,'teal',1),(17.879,-10.706,.04,22,'papaya',1),(15.777,-8.451,.04,168,'deep',1),(21.934,-10.695,.04,61,'saffron',1),(11.598,-7.471,.04,6,'navy',1),(-13.243,5.939,.115,-98,'deep',0)]:passenger(x,y,z,a,col,False,.091,1,worker)
    group(D7,'32   |   Terrace regulars, luggage and harbour gulls')
    for x,y,a,b,q in [(-6.081,-7.367,-58,1,1),(-5.475,-7.637,64,0,.916),(-.673,-8.616,-45,0,1),(2.469,-9.463,58,1,1),(4.613,-10.161,7,0,.92),(5.242,-9.925,-52,0,.707),(-10.242,-14.17,61,0,.973),(-12.707,-14.059,-88,1,1),(-11.771,-11.189,-166,0,1),(-9.328,-7.047,151,0,.99),(-13.724,-6.895,13,1,.89),(-15.344,-7.62,87,0,.986),(-21.02,-6.476,-65,1,1),(-19.012,-7.777,-96,0,.978)]:passenger(x,y,.14,a,bag=b,step=.078,scale=q)
    for x,y,z,ang in [(-7.448,-10.699,.361,34),(8.23,-10.688,.361,-56),(10.772,-10.684,.361,143),(-9.875,-15.364,.361,117),(11.169,-13.868,.261,14),(-8.096,-10.096,3.102,-16)]:gull(x,y,z,ang)
    for x,y,z in [(-4.461,11.759,5.218),(-.024,12.867,5.218),(2.971,-6.886,.14),(21.603,3.979,.115)]:
        roof(x,y,z,.356,.296,.53,'rust',.049);box(x,y,z+.528,.124,.093,.072,'ink');box(x,y,z+.19,.372,.214,.054,'gold')