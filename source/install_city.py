"""Install or refresh the Porto Lume shells and cameras in the open DriveCAr scene."""
from pathlib import Path
import bpy,math,bmesh,json,gc,hashlib
from mathutils import Vector,Matrix
from math import radians,cos,sin
D=Path(data_dir);cfg=json.loads((D/'index.json').read_text());db=bpy.data;s=bpy.context.scene;ly=bpy.context.view_layer
assert bpy.context.mode=='OBJECT' and db.filepath.endswith('/R-TN Fleet.blend')
TAG='Porto.Lume.26';cityname='PORTO LUME   |   Working waterfront';imgname='Porto Lume | Facades & signwriting • 2K';uvname='Porto Lume paint'
roots={int(o.get('fleet_number',0)):o for o in s.objects if o.type=='EMPTY' and (o.get('fleet_number') or o.name=='R:TN   •   DriveCAr')}
assert sorted(roots)==list(range(11))
def mode(block,key,value):
    opts=[i.identifier for i in block.bl_rna.properties[key].enum_items]
    if opts and value not in opts:raise KeyError((key,value,opts))
    setattr(block,key,value)
def own(d):d['builder']=TAG;return d
def tagged(d):return d and d.get('builder')==TAG
def new(n,d,c):
    o=own(db.objects.new(n,d));c.objects.link(o);return o
def coll(n,par):
    c=db.collections.get(n)
    if c:assert tagged(c);return c
    c=own(db.collections.new(n));par.children.link(c);return c
def node(t,kind,x,y):
    nd=t.nodes.new(kind);nd.location=(x,y);return nd
city=coll(cityname,s.collection);img=db.images.get(imgname)
if not img:
    img=own(db.images.load(str(D/'T_Lume.png'),check_existing=False));img.name=imgname;img.pack();img.filepath='//T_Lume.png'
assert tagged(img) and img.packed_file
mats=[]
for kind,fac,rough,em in [('Townscape',.706,.78,.932),('Lagoon',.481,.364,1.015),('Citizens & foliage',.574,.743,.953)]:
    n='Porto Lume   /   '+kind;m=db.materials.get(n)
    if not m:
        m=own(db.materials['Transit   /   Enamels & signage'].copy());m.name=n
    assert tagged(m);t=m.node_tree;lookup=lambda typo:next(nd for nd in t.nodes if nd.type==typo)
    tx=lookup('TEX_IMAGE');tx.image=img;tx.label='Lume • shades, glass, lettering and artwork';t.nodes.active=tx
    lookup('UVMAP').uv_map=uvname;lookup('EMISSION').inputs['Strength'].default_value=em
    bs=lookup('BSDF_PRINCIPLED');bs.inputs['Roughness'].default_value=rough;bs.inputs['Coat Weight'].default_value=.041 if kind=='Lagoon' else 0.;bs.inputs['Specular IOR Level'].default_value=.085
    mix=lookup('MIX_SHADER');mix.inputs[0].default_value=fac;mix.label='Paint with directional daylight'
    mode(m.cycles,'emission_sampling','NONE');mats.append(m)
for m in db.materials:
    if m.name.startswith(('R:TN   /   ','Transit   /   ')):mode(m.cycles,'emission_sampling','NONE')
# Build all replacement data before swapping any existing object. Same-name objects retain their identities.
updated=[];expected=[]
for i,(n,d,nv,nt) in enumerate(cfg['scene']):
    buf=(D/('%03d.mesh'%i)).read_bytes();digest=hashlib.sha256(buf).hexdigest();ob=db.objects.get(n);expected.append(n)
    if ob:
        assert tagged(ob) and ob.type=='MESH'
        if ob.get('source')==digest:continue
    a=json.loads(buf);assert a['i']==i and len(a['v'])==nv and a['n']==n
    me=own(db.meshes.new('Lume   /   '+n));me.from_pydata(a['v'],[],a['f']);me.update();assert not me.validate(verbose=False),n
    me.materials.append(mats[1 if n.startswith('23 ') else 2 if d.startswith('H ') else 0]);uv=me.uv_layers.new(name=uvname);uv.data.foreach_set('uv',[x for p in a['u'] for x in p]);del buf,a
    bm=bmesh.new();bm.from_mesh(me);ng=[f for f in bm.faces if len(f.verts)>4]
    if ng:bmesh.ops.triangulate(bm,faces=ng)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.normal_update();bm.to_mesh(me);bm.free();me.update();assert len(me.loop_triangles)==nt,(n,nt,len(me.loop_triangles))
    corners=[(min(v.co[j] for v in me.vertices),max(v.co[j] for v in me.vertices)) for j in range(3)];mid=Vector(((corners[0][0]+corners[0][1])*.5,(corners[1][0]+corners[1][1])*.5,corners[2][0]));me.transform(Matrix.Translation(-mid));me.update();updated.append((ob,n,d,me,mid,digest))
for ob,n,d,me,mid,digest in updated:
    if ob:
        old=ob.data;title=old.name;ob.data=me
        if not old.users:db.meshes.remove(old)
        me.name=title
    else:ob=new(n,me,coll(d,city))
    ob.location=mid;ob['source']=digest;ob['district']=d
for key,(x,y,z,angle,task) in cfg['parking'].items():
    root=roots[int(key)];root.location=(x,y,z);root.rotation_euler.z=radians(angle);root['Porto Lume']=task
ly.update()
cc=coll('I   •   Views & daylight',city)
# The car studio stays available for inspection; its rig is off for day exteriors.
studio=db.collections.get('Studio   |   Charcoal')
if studio:studio.hide_render=True
wldname='Porto Lume   /   Adriatic sky';w=db.worlds.get(wldname)
if not w:
    w=own(s.world.copy());w.name=wldname
assert tagged(w);s.world=w;wt=w.node_tree;wt.nodes.clear();link=wt.links.new
out=node(wt,'ShaderNodeOutputWorld',534,0);mix=node(wt,'ShaderNodeMixShader',324,0);bg=node(wt,'ShaderNodeBackground',72,0);bg.inputs['Color'].default_value=(.321,.438,.615,1);bg.inputs['Strength'].default_value=.82
back=node(wt,'ShaderNodeBackground',64,-206);tex=node(wt,'ShaderNodeTexCoord',-698,-212);sep=node(wt,'ShaderNodeSeparateXYZ',-479,-212);ramp=node(wt,'ShaderNodeValToRGB',-279,-206);ramp.color_ramp.elements[0].color=(.059,.117,.183,1);ramp.color_ramp.elements[1].color=(.304,.483,.552,1);link(tex.outputs['Window'],sep.inputs[0]);link(sep.outputs['Y'],ramp.inputs[0]);link(ramp.outputs[0],back.inputs[0]);lp=node(wt,'ShaderNodeLightPath',-25,246);link(lp.outputs['Is Camera Ray'],mix.inputs[0]);link(bg.outputs[0],mix.inputs[1]);link(back.outputs[0],mix.inputs[2]);link(mix.outputs[0],out.inputs[0]);w.color=(.085,.129,.202)
name='Porto Lume   |   September sunshine';sun=db.objects.get(name)
if not sun:
    typ=next(i.identifier for i in bpy.types.Light.bl_rna.properties['type'].enum_items if i.identifier=='SUN');sun=new(name,own(db.lights.new(name,typ)),cc)
assert tagged(sun);sun.location=(-19,-23,31);sun.rotation_euler=Vector((.583,.641,-1.04)).to_track_quat('-Z','Y').to_euler();sun.data.color=(1,.884,.773);sun.data.energy=3.73;sun.data.angle=radians(5.2);sun.hide_set(True)
# Orthographic views. Fit the main shot to all visible vertices in camera space.
R=s.render;R.resolution_x=3400;R.resolution_y=2500;R.resolution_percentage=100;R.filter_size=1.22;R.film_transparent=False
cy=s.cycles;cy.samples=28;cy.max_bounces=1;cy.use_denoising=False;cy.adaptive_threshold=.024;cy.sample_clamp_direct=4;cy.sample_clamp_indirect=.25;cy.use_adaptive_sampling=True
cams=[]
def cam(label,at,az,el,scale):
    name='Lume %02d   |   '%len(cams)+label;ob=db.objects.get(name)
    if not ob:ob=new(name,own(db.cameras.new(name)),cc)
    assert tagged(ob);ca=ob.data;mode(ca,'type','ORTHO');ca.clip_start=.04;ca.clip_end=320
    p=radians(az);a=radians(el);v=Vector((-sin(p)*cos(a),-cos(p)*cos(a),sin(a)));rot=(-v).to_track_quat('-Z','Y');at=Vector(at)
    if not scale:
        mn=[1e6,1e6];mx=[-1e6,-1e6];ri=rot.inverted().to_matrix().to_4x4()
        for m in s.objects:
            if m.type!='MESH' or m.hide_render or m.name=='Cube':continue
            tr=ri@m.matrix_world
            for pt in m.data.vertices:
                x,y,z=tr@pt.co;mn[0]=min(mn[0],x);mn[1]=min(mn[1],y);mx[0]=max(mx[0],x);mx[1]=max(mx[1],y)
        cen=rot@Vector(((mn[0]+mx[0])*.5,(mn[1]+mx[1])*.5,0));at=cen+v*2;scale=max(mx[0]-mn[0],(mx[1]-mn[1])*R.resolution_x/R.resolution_y)*1.068
    ob.location=at+v*85;ob.rotation_euler=rot.to_euler();ca.ortho_scale=scale;ob['Centre']=list(at);ob.hide_set(True);cams.append(ob);return ob
cam('Porto Lume',(0,0,0),23,36,0)
cam('Via Marina',(-3.15,-1.296,1.762),-12,28,16.6)
cam('Old town matinee',(15.644,3.32,3.74),21,21,19.728)
cam('The morning train',(-12.205,10.048,3.312),21,29,16.743)
cam('Molo 3',(15.58,-13.678,2.115),15,31.5,14.9)
cam('Tug and terrace',(-1.883,-10.778,1.31),30,33,19.827)
cam('Air mail',(-18.931,7.039,1.764),-21,32,11.928)
cam('Sea wall works',(-18.517,-12.438,1.264),24,24,11.893)
cam('Centrale',(-.909,6.426,4.33),-24,22,17.362)
cam('Plan view',(0,0,0),0,89.995,51)
s.camera=main=cams[0];ly.update()
for ob in bpy.context.selected_objects:ob.select_set(False)
ly.objects.active=None
for a in bpy.context.screen.areas:
    if a.type!='VIEW_3D':continue
    sp=a.spaces.active;sp.overlay.show_overlays=False;sp.lens=50;sh=sp.shading;mode(sh,'type','SOLID');mode(sh,'color_type','TEXTURE');mode(sh,'light','FLAT');mode(sh,'background_type','VIEWPORT');sh.background_color=(.084,.14,.197);sh.show_shadows=False;sh.show_cavity=False
    rv=sp.region_3d;mode(rv,'view_perspective','ORTHO');rv.view_location=Vector(main['Centre']);rv.view_rotation=main.rotation_euler.to_quaternion();rv.view_distance=main.data.ortho_scale*.84;sp.clip_end=320;a.tag_redraw()
ly.update();gc.collect();print('Porto Lume:',len(updated),'updated;',len(s.objects),'objects total;',len(expected),'city meshes;',len(cams),'views;',len(roots),'fleet roots; camera width',round(main.data.ortho_scale,3))