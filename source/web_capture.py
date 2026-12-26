"""Read the actual Blender vertices and authored UV loops. No edits, no extra .blend."""
from pathlib import Path
import bpy,json,numpy as np
from mathutils import Matrix,Vector
D=Path(data_dir);p=D/'raw';p.mkdir(exist_ok=True);db=bpy.data;s=bpy.context.scene;L=bpy.context.view_layer;L.update()
config=json.loads((D/'index.json').read_text());objects=[];files=[]
for i,row in enumerate(config['scene']):objects.append((db.objects[row[0]],-1,i+1))
for root in s.objects:
    if root.type!='EMPTY' or not (root.get('fleet_number') or root.name=='R:TN   •   DriveCAr'):continue
    for obj in root.children:
        if obj.type=='MESH' and not obj.hide_render:objects.append((obj,root.get('fleet_number',0),0))
for j,(o,k,i) in enumerate(objects):
    me=o.data;ti=me.loop_triangles;tr=o.matrix_local if k>=0 else o.matrix_world
    P=np.empty((len(me.vertices),3),np.float32);me.vertices.foreach_get('co',P.ravel());P=P@np.array(tr.to_3x3(),np.float32).T+np.array(tr.translation,np.float32)
    vi=np.empty(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',vi);uv=np.empty((len(me.loops),2),np.float32);me.uv_layers.active.data.foreach_get('uv',uv.ravel());T=np.empty((len(ti),3),np.int32);ti.foreach_get('loops',T.ravel())
    path='%03d.npz'%j;np.savez(p/path,p=P,uv=uv,vi=vi,t=T);files.append((path,o.name,k,i,len(T)))
(p/'objects.json').write_text(json.dumps(files));print('Captured',len(files),'meshes',sum(a[-1] for a in files),'triangles')
for src,tgt in [('R:TN | Paint & optics • 4096','rosso'),('Transit | Paint, glazing & lettering • 4K','fleet'),('Porto Lume | Facades & signwriting • 2K','lume')]:
    im=db.images[src];assert im.packed_file;(p/(tgt+'.png')).write_bytes(im.packed_file.data)