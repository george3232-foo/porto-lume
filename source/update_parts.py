"""Apply revised build data to existing Transit parts without replacing live objects."""
import bpy,bmesh,json
from pathlib import Path
from mathutils import Matrix,Vector
D=Path(data_dir);sc=bpy.context.scene;db=bpy.data;ly=bpy.context.view_layer;tag='rtn_fleet_26'
assert bpy.context.mode=='OBJECT' and db.filepath.endswith('R-TN Fleet.blend')
assert not any(o.mode!='OBJECT' for o in sc.objects if o.get('builder')==tag)
mats=[db.materials['Transit   /   '+k] for k in ('Enamels & signage','Glazing & brightwork','Rubber & graphite')]
updates=[]
for veh in json.loads((D/'fleet.json').read_text()):
    k=veh['n'];prefix=str(k).zfill(2)
    if k not in numbers:continue
    for part,m in veh['parts'].items():
        title=prefix+'   |   '+part;ob=db.objects[title]
        assert ob.get('builder')==tag and ob.data.users==1
        me=db.meshes.new('Rev • '+title);me['builder']=tag;me.from_pydata(m['v'],[],m['f']);me.update()
        if me.validate(verbose=False):raise ValueError((title,'invalid polygon'))
        keys=sorted(set(m['p']))
        for p in keys:me.materials.append(mats[p])
        me.polygons.foreach_set('material_index',[keys.index(v) for v in m['p']]);uv=me.uv_layers.new(name='Transit finishes');uv.data.foreach_set('uv',[i for uvpair in m['u'] for i in uvpair])
        bm=bmesh.new();bm.from_mesh(me);ng=[f for f in bm.faces if len(f.verts)>4]
        if ng:bmesh.ops.triangulate(bm,faces=ng)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.normal_update();bm.to_mesh(me);bm.free();me.update()
        me.transform(Matrix.Translation(-ob.location));me.update()
        if len(me.vertices)==len(ob.data.vertices) and max((x.co-y.co).length for x,y in zip(me.vertices,ob.data.vertices)) < 0.000004:
            db.meshes.remove(me);continue
        updates.append((ob,me))
for ob,me in updates:
    old=ob.data;name=old.name;ob.data=me;db.meshes.remove(old);me.name=name
ly.update();print('Revised',len(updates),'parts:',[o.name for o,_ in updates])