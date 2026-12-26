"""Prepare native mesh data and diagnostic corner colours. Full mode packs an atlas."""
from model import *
from collections import Counter

def close_splits(o):
    # A seam may have several short edges along one long edge on the neighbouring face.
    e=Counter(tuple(sorted((j,k))) for m,face in o.faces for j,k in zip(face,face[1:]+face[:1]))
    bd={k for edge,n in e.items() if n==1 for k in edge}
    vs=A(o.verts)
    for k,f in o.faces:
        new=[]
        for a,b in zip(f,f[1:]+f[:1]):
            new.append(a)
            if e[tuple(sorted((a,b)))]!=1:continue
            v=vs[b]-vs[a];mid=[]
            for i in bd-{a,b}:
                t=(vs[i]-vs[a])@v/(v@v)
                if 0<t<1 and np.linalg.norm(vs[a]+t*v-vs[i])<.00005:mid.append((t,i))
            new.extend(i for t,i in sorted(mid))
        f[:]=new

for ob in DRAW:close_splits(ob)
if not all([o.check() for o in DRAW]):raise ValueError('open part')
print('Parts:',len(DRAW),' faces:', sum(len(o.faces) for o in DRAW),flush=True)

# Project each face into a local plane; use the longest edge as one basis vector.
islands=[]
for ob in DRAW:
    ob.uv=[];ob.col=[];ob.fins=[];vs=A(ob.verts)
    for m,face in ob.faces:
        v=vs[face];d=np.roll(v,-1,axis=0)-v;u=d[np.argmax((d*d).sum(axis=1))];u=u/np.linalg.norm(u)
        n=np.cross(v-v[0],d).sum(axis=0);area=np.linalg.norm(n)
        if area<.00001:raise ValueError((ob.name,m,v))
        w=np.cross(n/area,u);w=w/np.linalg.norm(w);B=A([u,w]);mid=v.mean(axis=0);uv=(v-mid)@B.T; lo=uv.min(axis=0);span=np.ptp(uv,axis=0); left=mid+lo@B
        uv=(uv-lo)/span
        swatch=tone(P[m])(*v.T);ob.col.append(np.clip(swatch,0,255).round(0).astype('i').tolist());ob.fins.append(FIN[m]);ob.uv.append(None)
        islands.append((ob,len(ob.uv)-1,m,uv,span,left,B))

if STEP==1:
    for o,i,m,uv,*_ in islands:
        l=int(sqrt(len(o.faces)))+1;o.uv[i]=((uv*.9+[i%l+.05,i//l+.05])/l).tolist()
else:
    from paint import bake,ground
    bake(islands);ground()
output=[dict(name=o.name,collection=o.group,vertices=o.verts,faces=[f for m,f in o.faces],uv=o.uv,colors=o.col,finishes=o.fins,axle=o.wheel) for o in DRAW]
with open(DEST/'RTN.json','w') as out:json.dump(output,out,separators=(',',':'))