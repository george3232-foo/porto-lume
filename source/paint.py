"""Paint the 4096 colour map from the model's colour keys. No screenshot projection."""
import numpy as np,math
from PIL import Image
from model import P,FIN,DENS,DEST,tone
W=4096;gutter=6;pad=2*gutter;RNG=np.random.default_rng(1976)

def pack(items,density):
    blocks=[]
    for j,(o,i,m,uv,span,left,B) in enumerate(items):
        w,h=[max(4,math.ceil(s*density*DENS[m])) for s in span]
        blocks.append((min(w,h)+pad,max(w,h)+pad,j,h>w))
    blocks.sort(reverse=True);stock=[];y=0;result=[]
    for h,w,j,rot in blocks:
        if w>W:return None
        slot=next((q for q in stock if q[0]+w<=W),None)
        if slot is None:
            if y+h>W:return None
            slot=[0,y];stock.append(slot);y+=h
        result.append((j,slot[0],slot[1],w,h,rot));slot[0]+=w
    return result

def finish(m,x,y,z,base):
    # Long, soft pigment transitions echo the painted highlights on the turntable model.
    a=np.abs(y); tint=0
    if FIN[m]=='Enamel':
        pigment=(.56*np.sin(.085*x+.063*z+.055*a)+.25*np.sin(x*.173+a*.046+.018*z)+.15*np.sin(.46*x+.051*a+.115*z))
        tint=pigment[...,None]*np.array([2.1,.9,.65],'f')
        if m=='hood':
            base+=np.exp(-((x+12)/47)**2-((a-14)/105)**2)[...,None]*np.array([10,20,22],'f')
        if m=='sail':
            tint+=(1.1*np.sin(x*.21+.062*z)+.54*np.sin(x*.47+.109*z))[...,None]*np.array([1.3,.58,.45],'f')
        if m=='shoulder':tint+=(np.cos((x-181)*.027)*1.2)[...,None]
        if m=='sunTop':tint+=np.exp(-((x-226)*.12)**2)[...,None]*np.array([0.,12.,4.],'f')
        if m=='rail':tint+=np.exp(-((x+50)/103)**2)[...,None]*np.array([2.,2.,5.],'f')
    if m in ('topRed','rubyRed','taAmber','indicator','garnet','marker'):
        tint=(.7*np.sin(2.68*y)+.42*np.sin(y*4.8)+.52*np.cos(1.61*z))[...,None]*np.array([3.5,1.65,.85],'f')
    if m=='bright':
        radius=np.sqrt((a-128)**2+(z-116.8)**2)
        tint=(np.exp(-((radius-23.4)/.7)**2)*7-.70*np.sin(a*1.6))[...,None]
    if m in ('moon','dish'):
        radius=np.sqrt(x*x+z*z);tint=(np.cos(radius*1.9)*.44+.8*np.sin(radius*.33))[...,None]
    if m=='sky':
        tint=(np.cos(.017*a)*3.2+np.sin(.02*z)*1.2)[...,None]
    if m=='sideGlass':
        tint=(np.sin(x*.053+.019*z)*1.15+.8*np.cos(.089*x+.058*z))[...,None]
    if m=='backglass':tint=(np.cos(.022*y+.043*x)*1.45)[...,None]
    q=.38 if FIN[m] in ['Glass','Alloy'] else .71 if FIN[m]=='Rubber' else .59
    if m in ['ink','deep','shadow','black','well']:q=.28
    jitter=RNG.standard_normal(x.shape,dtype='f')*q
    return np.clip(np.rint(base+tint+jitter[...,None]),0,255).astype('uint8')

def bake(items):
    lo,hi=.3,6
    for _ in range(11):
        mid=(lo+hi)*.5
        if pack(items,mid) is not None:lo=mid
        else: hi=mid
    slots=pack(items,lo)
    print('UV islands',len(slots),'nominal density px/m',round(lo*200,1),'packing',round(sum(w*h for j,i,k,w,h,r in slots)*100/W**2,2),flush=True)
    result=np.full((W,W,3),[35,31,33],dtype='uint8');overlap=np.zeros((W,W),dtype='uint8')
    for j,x,y,w,h,rot in slots:
        o,i,m,uv,span,left,B=items[j]
        if rot:uv=uv[:,::-1];B=B[::-1];span=span[::-1]
        assert not overlap[y:y+h,x:x+w].any();overlap[y:y+h,x:x+w]=1
        # 6px private extension on ALL sides including optically small details.
        uv=uv*[w-pad-1,h-pad-1]+[x+gutter+.5,y+gutter+.5]
        o.uv[i]=np.column_stack((uv[:,0]/W,1-uv[:,1]/W)).round(9).tolist()
        u=np.clip((np.arange(w,dtype='f')-gutter)/(w-pad-1),0,1)*float(span[0]);v=np.clip((np.arange(h,dtype='f')-gutter)/(h-pad-1),0,1)*float(span[1])
        p=left.astype('f')[:,None,None]+B[0].astype('f')[:,None,None]*u[None,:]+B[1].astype('f')[:,None,None]*v[:,None]
        result[y:y+h,x:x+w]=finish(m,*p,tone(P[m])(*p))
    del overlap
    Image.fromarray(result).save(DEST/'T_RTN_Paint.png',compress_level=5)

# Local studio ground: dense occlusion immediately below tread, wide penumbra under cabin.
def ground():
    grid=1536
    v=np.linspace(-4,4,grid,dtype='f');x,y=np.meshgrid(v,-v)
    def shadow(x,y,a,b,r,soft):
        d1=np.abs(x)-a+r;d2=np.abs(y)-b+r
        d=np.hypot(np.maximum(d1,0),np.maximum(d2,0))+np.minimum(np.maximum(d1,d2),0)-r
        return .5-.5*np.tanh(d/soft)
    dark=1.-.44*shadow(x,y,1.97,1.04,.63,.41)
    dark*=1-.83*shadow(x,y,1.84,.928,.4,.122)
    for i in [-1,1]:
        for j in [-1,1]:
            a=x-i*1.17;b=y-j*.9;ang=-.239 if i<0 else 0
            u=a*math.cos(ang)+b*math.sin(ang);v=b*math.cos(ang)-a*math.sin(ang)
            dark*=1-.71*shadow(u,v,.24,.129,.096,.047)
            dark*=1-.91*shadow(u,v,.093,.101,.023,.021)
    im=Image.fromarray(np.rint(dark*255).astype('uint8'));im.save(DEST/'T_RTN_Contact.png')