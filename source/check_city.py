"""Measure the geometry in the live scene, in metres. Report ground support, running gear and unintended overlaps."""
import bpy,bmesh,sys,math,json,gc
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
from collections import Counter,defaultdict
import numpy as np
D=Path(data_dir);data=json.loads((D/'index.json').read_text());s=bpy.context.scene;ly=bpy.context.view_layer;ly.update();dirs=Vector((0,0,-1));db=bpy.data
roots={int(o.get('fleet_number',0)):o for o in s.objects if o.type=='EMPTY' and (o.get('fleet_number') or o.name=='R:TN   •   DriveCAr')}
city=[db.objects[a[0]] for a in data['scene']]
def geo(obs):
    ps=[];tri=[]
    for ob in obs:
        m=ob.data;ofs=len(ps);mat=ob.matrix_world;ps.extend(mat@v.co for v in m.vertices);tri.extend(tuple(ofs+i for i in f.vertices) for f in m.loop_triangles)
    return ps,tri
def tree(ps,tri):return BVHTree.FromPolygons(ps,tri,all_triangles=True)
B={};cities={};ground=[];report={};pairerrors=[];street=[0,1,2,4,5,9,22];foot=[];metrics={};support=[]
for i,o in enumerate(city):
    ps,tri=geo([o]);B[i]=tree(ps,tri);cities[i]=[ps,tri]
    me=o.data;nl=len(me.loops);uv=np.empty((nl,2),np.float32);me.uv_layers.active.data.foreach_get('uv',uv.ravel());ls=np.empty((len(tri),3),np.int32);me.loop_triangles.foreach_get('loops',ls.ravel());a,b,c=uv[ls[:,0]],uv[ls[:,1]],uv[ls[:,2]];s1=b-a;s2=c-a;blank=int((np.abs(s1[:,0]*s2[:,1]-s1[:,1]*s2[:,0])<1e-12).sum())
    metrics[o.name]=dict(triangles=len(tri),oob=int(((uv<0)|(uv>1)).sum()),zero_uv=blank,scale=list(o.scale))
    if blank or metrics[o.name]['oob']:print('UV',o.name,metrics[o.name])
def drop(v,indices=street,up=.012,maxd=.065):
    a,b,z=v;h=(a,b,z+up);out=[]
    for k in indices:
        loc,n,j,d=B[k].ray_cast(h,dirs,maxd)
        if loc is not None:out.append((z-loc.z,k))
    return min(out,key=lambda p:abs(p[0])) if out else (9.99,-1)
F={}
for i,r in sorted(roots.items()):
    obs=[o for o in r.children if o.type=='MESH' and not o.hide_render];ps,tri=geo(obs);br=tree(ps,tri);low=min(p.z for p in ps);hi=max(p.z for p in ps);contacts=[p for p in ps if p.z<=low+.00025];cnt=len(contacts);gaps=[drop(v,[4] if i==6 else [2] if i==7 else [1])[0] for v in contacts] if i!=9 else []
    F[i]=br;clip={};touched={}
    for j,bc in B.items():
        hits=br.overlap(bc)
        if not hits:continue
        # Tidal water and intentional wheel/surface contact are distinct from a hard collision.
        touched[j+1]=len(hits);illegal=[]
        for u,v in hits:
            pts=[cities[j][0][k] for k in cities[j][1][v]];bot=min(p.z for p in pts);top=max(p.z for p in pts)
            if i==9 and j==22:continue
            if i!=9 and j in [1,2,4,9,24] and top<=low+.002:continue
            if i==7 and j==18 and bot>hi-.005:continue
            illegal.append([round(a,3) for a in sum(pts,Vector())/3])
        if illegal:clip[j+1]=[len(illegal),illegal[:3]]
    for j in range(i):
        if F[j].overlap(br):pairerrors.append([i,j])
    rec=dict(root=r.name,task=r['Porto Lume'],bottom=round(low,6),top=round(hi,6),contacts=cnt,max_gap_mm=round(max((abs(g) for g in gaps),default=0)*1000,3),all_intersection_counts=touched,unintended=clip,triangles=len(tri));report[i]=rec
    if i==9:
        v=r.location;water=B[22].ray_cast((v.x,v.y,1),dirs,5)[0].z;rec['draft_m']=round(water-low,5)
    if i==7:
        v=r.location;contact=B[18].ray_cast((v.x,v.y,hi-.027),-dirs,.15);rec['wire_clearance_mm']=round((contact[0].z-hi)*1e3,3) if contact[0] else None
    print(i,'min, samples, max gap/mm',rec['bottom'],cnt,rec['max_gap_mm'],'hits',touched,'clip',clip,'special',rec.get('draft_m',rec.get('wire_clearance_mm','')))
for kind,n,x,y,z in data['anchors']:
    gap,j=drop([x,y,z]);foot.append([kind,n,x,y,z,round(gap*1e3,4),j+1]);
    if abs(gap)>.002:support.append(foot[-1])
print('support',Counter(a[0] for a in foot),len(support),'out of tolerance',support[:18]);print('vehicle pairs',pairerrors)
report=dict(vehicles=report,between_vehicles=pairerrors,architecture=metrics,anchors=foot,unseated=support)
(D/'placement.json').write_text(json.dumps(report,indent=1));gc.collect()