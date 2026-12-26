"""Build only the individually tagged Transit models. Existing red hatch is preserved."""
import math,json,bpy,bmesh,os
from mathutils import Vector,Matrix
from pathlib import Path
D=Path(data_dir);sc=bpy.context.scene;db=bpy.data;ly=bpy.context.view_layer;tag='rtn_fleet_26';data=json.loads((D/'fleet.json').read_text());original=db.objects.get('R:TN   •   DriveCAr')
assert original and bpy.context.mode=='OBJECT'
def own(o):o['builder']=tag;return o
def new(n,d,c):o=own(db.objects.new(n,d));c.objects.link(o);return o
def coll(name):
    c=own(db.collections.new(name));sc.collection.children.link(c);return c
def mode(block,k,v):
    options=[i.identifier for i in block.bl_rna.properties[k].enum_items]
    if options and v not in options:raise ValueError((v,options))
    setattr(block,k,v)
for o in list(sc.objects):
    if o.get('builder')==tag:db.objects.remove(o,do_unlink=True)
for holder in [db.collections,db.meshes,db.cameras,db.materials,db.images]:
    for d in list(holder):
        if d.get('builder')==tag and (d.users==0 or (isinstance(d,bpy.types.Collection) and not d.all_objects)):holder.remove(d)
img=own(db.images.load(str(D/'T_Transit.png'),check_existing=False));img.pack();img.name='Transit | Paint, glazing & lettering • 4K';img.filepath='//T_Transit.png'
mats=[]
for old,suffix in [('Enamel','Enamels & signage'),('Glass','Glazing & brightwork'),('Rubber','Rubber & graphite')]:
    m=own(db.materials['R:TN   /   '+old].copy());m.name='Transit   /   '+suffix
    tree=m.node_tree;tx=next(n for n in tree.nodes if n.type=='TEX_IMAGE');tx.image=img;tx.label='Paint & type • shared trim sheet';tree.nodes.active=tx
    uv=next(n for n in tree.nodes if n.type=='UVMAP');uv.uv_map='Transit finishes';mats.append(m)
# Position along projected rows, half of the vertical pitch accounted for by the 30-degree elevation.
layout={1:(-7.28,12,29),2:(-.1,12,29),7:(7.06,12,31),6:(-7.15,3.65,28),9:(.11,3.65,32),10:(7.48,3.65,28),5:(-8.15,-5.,28),3:(-2.98,-5.,32),4:(2.01,-5.,29),8:(5.56,-5.,35)}
original.location=(9.307,-5,0);original.rotation_euler.z=math.radians(29)
# Reference cameras track the car. The drafting and studio aids remain independent of its mesh.
ly.update()
if not original.get('parked'):
    for ob in db.collections['Views   |   Reference match'].objects:ob.parent=original
    floor=db.objects.get('Studio • Contact')
    if floor:floor.parent=original;floor.hide_render=True
    original['parked']=True
for veh in data:
    k=veh['n'];prefix=str(k).zfill(2);title=prefix+'   /   '+veh['kind']+'   •   '+veh['name'];c=coll(title)
    rt=new(title,None,c);rt.empty_display_size=.175;rt['model']=veh['kind'];rt['livery']=veh['name'];rt['fleet_number']=k
    x,y,turn=layout[k];rt.location=(x,y,0);rt.rotation_euler.z=math.radians(turn)
    for j,(part,m) in enumerate(veh['parts'].items()):
        title=prefix+'   |   '+part
        me=own(db.meshes.new('SM • '+title));me.from_pydata(m['v'],[],m['f']);me.update()
        if me.validate(verbose=False):raise ValueError((title,'invalid polygon'))
        ob=new(title,me,c);ob.parent=rt;keys=sorted(set(m['p']))
        for p in keys:me.materials.append(mats[p])
        me.polygons.foreach_set('material_index',[keys.index(v) for v in m['p']]);uv=me.uv_layers.new(name='Transit finishes');uv.data.foreach_set('uv',[i for uvpair in m['u'] for i in uvpair])
        bm=bmesh.new();bm.from_mesh(me);ng=[f for f in bm.faces if len(f.verts)>4]
        if ng:bmesh.ops.triangulate(bm,faces=ng)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.normal_update();bm.to_mesh(me);bm.free();me.update()
        mid=sum((Vector(v) for v in ob.bound_box),Vector())/8;me.transform(Matrix.Translation(-mid));ob.location=mid
    del veh['parts']
ly.update()
# create a plate camera for this whole lineup
cc=coll('Studio   |   Fleet composition');ca=own(db.cameras.new('Transit   |   Line-up'));cam=new('Transit   |   All vehicles',ca,cc)
mode(ca,'type','ORTHO');ca.ortho_scale=25.9;ca.clip_start=.02;ca.clip_end=250
at=Vector((0,3.52,1.46));cam.location=at+Vector((0,-29,16.75));cam.rotation_euler=(at-cam.location).to_track_quat('-Z','Y').to_euler();cam.hide_set(True);sc.camera=cam
for obj in bpy.context.selected_objects:obj.select_set(False)
sc.render.resolution_x=3000;sc.render.resolution_y=1710
for a in bpy.context.screen.areas:
    if a.type=='VIEW_3D':
        sp=a.spaces.active;sp.overlay.show_overlays=False;sp.lens=50;sh=sp.shading;mode(sh,'type','SOLID');mode(sh,'color_type','TEXTURE');mode(sh,'light','FLAT');mode(sh,'background_type','VIEWPORT');sh.background_color=(.033,.033,.033);sh.show_shadows=False;sh.show_cavity=False
        rv=sp.region_3d;mode(rv,'view_perspective','ORTHO');rv.view_location=at;rv.view_rotation=cam.rotation_euler.to_quaternion();rv.view_distance=19.9;sp.clip_end=275;a.tag_redraw()
ly.objects.active=None;ly.update();print('Fleet assembly:',len(data),'new vehicles;',len(sc.objects),'objects in original scene.')