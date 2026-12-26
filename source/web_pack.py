"""Batch Blender's real loops into glTF. Preserve all triangles, winding, atlas texels and motion membership.
Run after city.py and the live web_capture.py. The GLB is independently viewable at rest, Y-up in metres.
"""
import sys,struct,json,math,os
from pathlib import Path
from collections import defaultdict,Counter
import numpy as np
from math import sin,cos,radians,pi
D=Path(sys.argv[1]);R=D/'raw';out=Path(__file__).resolve().parents[1]/'web/public';out.mkdir(exist_ok=True,parents=True)
load=lambda fn:json.loads(fn.read_text());world=load(D/'index.json');meta=load(D/'motion.json');objs=load(R/'objects.json');names=['lume','rosso','fleet']
P=world['parking'];slots=defaultdict(list)
for k,a,tag in meta['shells']:slots[k].append((a,tag))
assert len(meta['actors'])==70
# Face-local source UVs, plus a rigid articulation index for the crowd. No palette reduction.
GL=dict(asset=dict(version='2.0',generator='DriveCAr / Porto Lume'),scene=0,scenes=[dict(name='Porto Lume',nodes=[])],nodes=[],meshes=[],materials=[],buffers=[],bufferViews=[],accessors=[],images=[],textures=[],samplers=[dict(magFilter=9729,minFilter=9987,wrapS=33071,wrapT=33071)],extensionsUsed=['KHR_materials_unlit'])
output=bytearray();draws=defaultdict(list);total=0
for i,n in enumerate(names):
    GL['materials'].append(dict(name=n,pbrMetallicRoughness=dict(baseColorTexture=dict(index=i),metallicFactor=0,roughnessFactor=.86),extensions={'KHR_materials_unlit':{}}));GL['textures'].append(dict(sampler=0,source=i))
def buf(data,target=None):
    view=dict(buffer=0,byteOffset=len(output),byteLength=len(data));output.extend(data);output.extend(b'\0'*(-len(output)%4))
    if target:view['target']=target
    GL['bufferViews'].append(view);return len(GL['bufferViews'])-1
def field(a,idx=False,pos=False):
    typ={np.dtype('uint16'):5123,np.dtype('uint32'):5125,np.dtype('float32'):5126}[a.dtype];k=1 if a.ndim==1 else a.shape[-1]
    acc=dict(bufferView=buf(a.tobytes(),34963 if idx else 34962),componentType=typ,count=len(a),type={1:'SCALAR',2:'VEC2',3:'VEC3'}[k]);
    if pos:acc.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
    GL['accessors'].append(acc);return len(GL['accessors'])-1

def islands(n,faces):
    parent=list(range(n))
    def find(a):
        while a!=parent[a]:parent[a]=parent[parent[a]];a=parent[a]
        return a
    for a,b,c in faces.tolist():
        i=find(a);parent[find(b)]=i;parent[find(c)]=i
    ix=defaultdict(list)
    for i in range(n):ix[find(i)].append(i)
    return list(ix.values())
keys={};locs={};settings={}
wheelsets={0:[(-1.17,.36),(1.17,.36)],1:[(-1.78,.444),(1.81,.444)],2:[(-1.863,.442),(1.024,.442),(2.013,.442)],3:[(-1.068,.404),(.937,.729)],4:[(-.048,.354),(1.427,.277)],6:[(-1.01,.535*cos(pi/24)),(.30,.535*cos(pi/24)),(1.61,.535*cos(pi/24))],7:[(-1.809,.303),(-.981,.303),(.981,.303),(1.809,.303)],8:[(-.765,.234),(.645,.234)]}
def split(k,n,t,group):
    lo=t.min(0);hi=t.max(0);x,y,z=(lo+hi)*.5;w,d,h=hi-lo
    if k==10 and 'Engine •' in n and x<-2.33:return 'prop'
    if k==4 and 'Carriage •' in n:return 'fork'
    if k==5:
        if 'Tool •' in n:return 'bucket'
        if 'Boom •' in n or 'Hydraulics' in n:return 'boom' if x<-.31 or 'Hydraulics' in n else 'upper'
        if 'House •' in n or 'Cab •' in n:return 'upper'
    if k==6 and 'Motion •' in n:
        side='left' if y<0 else 'right'
        if w>2.2:return 'rod_'+side
        if abs(y)>.9 and w>1.1:return 'link_'+side
        if abs(y)>.9 and abs(x-.3)<.3:return 'pin_'+side
    if k==1 and 'Entry •' in n and -.99>y and -.26>x>-1.371 and lo[2]>.37 and w<.52:return 'doorA' if x<-.868 else 'doorB'
    if k in wheelsets:
        for j,(u,r) in enumerate(wheelsets[k]):
            if k==0:
                if n.startswith(('Steel wheel','Rubber •','Moon disc')) and abs(x-u)<.2:return 'wheel%d'%j+('L' if y<0 else 'R')
            elif k==6:
                if 'Drivers •' in n and abs(x-u)<.573:return 'wheel%d'%j
            elif k==8:
                if 'Whitewalls' in n and abs(x-u)<.27:return 'wheel%d'%j
            elif (k!=7 or 'Running gear' in n) and abs(x-u)<.016 and abs(z-r)<.018 and abs(y)>.39 and h>.081 and w<2.11*r:return 'wheel%d'%j
            elif k==3 and 'Power •' in n and abs(y)>.535 and abs(x-u)<r and abs(z-r)<r and w<.237 and d<.231 and h<.25:return 'wheel%d'%j
    return 'body'

def classify(k,i,n,p,tri):
    global keys
    tags=np.empty(len(p),object);tags[:]='town';bones=np.zeros(len(p),np.float32)
    if k>=0:
        for inds in islands(len(p),tri):tags[inds]='v%d_'%k+split(k,n,p[inds],inds)
        return tags,bones
    shell=slots[i];angles=Counter()
    if i in (7,8,16):tags[:]='fronts'
    if i==6:
        for inds in islands(len(p),tri):
            if p[inds,2].min()>5.211:tags[inds]='canopy'
    if i in (8,10,13,18,21,23,26,27,28,29,30,31,32):
        assert shell and shell[0][0]==0
        original=np.array(load(D/('%03d.mesh'%(i-1)))['v'],np.float32)
        assert original.shape==p.shape and abs(original-p).max()<.000012,(n,original.shape,p.shape)
        for (a,kind),(b,_) in zip(shell,shell[1:]+[(len(p),'')]):
            if not kind:continue
            c=p[a:b];x,y,z=(c.min(axis=0)+c.max(axis=0))*.5
            if kind.startswith('p'):
                person,part=kind[1:].split('_');bones[a:b]=1+int(person)*6+['torso','legL','legR','armL','armR','head'].index(part);kind='people'
            if kind=='clock':
                side=angles['clock']//2;kind='clock%d_%d'%(side,angles['clock']%2);angles['clock']+=1
            if kind=='signals':
                if len(c)!=20:continue
                kind='lamp%d'%(angles['signal']%3);angles['signal']+=1
            if kind=='marquee':kind='bulbs%d'%(angles['bulbs']%2);angles['bulbs']+=1
            if kind=='buoys':kind='buoy%d'%(1 if x>0 else 0)
            if kind=='gulls':kind='gull%d'%(angles['gull']//7);angles['gull']+=1
            tags[a:b]=kind
    return tags,bones

for f,n,k,i,nt in objs:
    with np.load(R/f) as a:p=a['p'];uv=a['uv'];vi=a['vi'];tri=a['t']
    # The reference still has the front hubs steered by -13.3 degrees. Undo the static pose before wheel roll.
    if k==0 and 'Front.' in n and n.startswith(('Rubber •','Moon disc •','Steel wheel •')):
        angle=radians(13.3);c,s=cos(angle),sin(angle);pivot=np.array([-1.17, -.9 if n.endswith('.L') else .9],np.float32)
        p[:,:2]=(p[:,:2]-pivot)@np.array([[c,s],[-s,c]],np.float32)+pivot
        axis=np.linalg.eigh(np.cov(p.T))[1][:,0];assert abs(axis[0])<1.e-5 and abs(axis[2])<1.e-5
    total+=nt;assert np.isfinite(p).all() and np.isfinite(uv).all()
    tags,bones=classify(k,i,n,p,vi[tri]);group=tags[vi[tri[:,0]]];assert (group==tags[vi[tri[:,1]]]).all() and (group==tags[vi[tri[:,2]]]).all(),n
    for kind in sorted(set(group)):
        facet=tri[group==kind];ids,inv=np.unique(facet.ravel(),return_inverse=True);q=p[vi[ids]][:,[0,2,1]].copy();q[:,2]*=-1;uvs=uv[ids].copy();uvs[:,1]=1-uvs[:,1]
        draws[k,kind].append((q,uvs,inv.ravel(),bones[vi[ids]]))
# World-space architecture and local-space fleet: one rigid parent for each vehicle.
for k in range(11):
    x,y,z,deg,job=P[str(k)];a=radians(deg)*.5;GL['nodes'].append(dict(name='fleet%d'%k,children=[],translation=[x,z,-y],rotation=[0,sin(a),0,cos(a)],extras=dict(lumeJob=job)));GL['scenes'][0]['nodes'].append(k)
for (k,key),items in draws.items():
    ps=[];us=[];ts=[];bns=[];base=0
    for q,uv,t,bn in items:ps.append(q);us.append(uv);ts.append(t+base);bns.append(bn);base+=len(q)
    p=np.concatenate(ps);uv=np.concatenate(us);tri=np.concatenate(ts).astype(np.uint32 if base>=65535 else np.uint16)
    assert tri.max()<len(p) and len(p)==len(uv);att=dict(POSITION=field(p,pos=True),TEXCOORD_0=field(uv))
    if key=='people':att['_MOTION']=field(np.concatenate(bns));assert len(set(np.concatenate(bns)))==420
    j=len(GL['nodes']);GL['nodes'].append(dict(name=key,mesh=len(GL['meshes'])));GL['meshes'].append(dict(name=key,primitives=[dict(attributes=att,indices=field(tri,True),material=0 if k<0 else 1 if not k else 2)]))
    (GL['scenes'][0]['nodes'] if k<0 else GL['nodes'][k]['children']).append(j);keys[key]=len(tri)//3
assert sum(keys.values())==total and len(keys)==len(draws)
for i,name in enumerate(names):GL['images'].append(dict(name=name,mimeType='image/png',bufferView=buf((R/(name+'.png')).read_bytes())))
GL['buffers'].append(dict(byteLength=len(output)));glb=out/'Porto-Lume.glb';header=json.dumps(GL,separators=(',',':')).encode();header+=b' '*(-len(header)%4)
with open(glb,'wb') as b:
    b.write(struct.pack('<4sIIII',b'glTF',2,28+len(header)+len(output),len(header),0x4e4f534a));b.write(header);b.write(struct.pack('<II',len(output),0x004e4942));b.write(output)
with open(glb,'rb') as b:
    magic,v,size,z,js=struct.unpack('<4sIIII',b.read(20));doc=json.loads(b.read(z));length,typ=struct.unpack('<II',b.read(8));assert size==glb.stat().st_size and length==len(output) and magic==b'glTF' and v==2
    assert sum(doc['accessors'][m['primitives'][0]['indices']]['count']//3 for m in doc['meshes'])==total
    assert all(v['byteOffset']%4==0 and v['byteOffset']+v['byteLength']<=length for v in doc['bufferViews'])
metaOut=dict(actors=meta['actors'],parking=P,wheels=wheelsets,triangles=total,draws=keys)
(out/'motion.json').write_text(json.dumps(metaOut,separators=(',',':'),ensure_ascii=False));print('GLB',size,'bytes,',total,'triangles,',len(keys),'batches.');print(keys)