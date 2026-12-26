"""Assemble the measured parts in the active file. Read RTN.json from the supplied data directory."""
import bpy,bmesh,math,os,json
from pathlib import Path
from mathutils import Matrix,Vector
W=Path(__file__).resolve().parent.parent
DD=Path(globals().get('data_dir',str(W)))
SC=bpy.context.scene;DB=bpy.data;LY=bpy.context.view_layer
DATA=json.loads((DD/'RTN.json').read_text());SURVEY=json.loads((W/'source/cameras.json').read_text())
PRE=globals().get('preview',False)
TITLES=['Axle line','Tail','Offside','Front','Low three-quarter','Plan','Hatch from above','Reverse quarter']
SRC=sorted(W.glob('Screenshot*.png'));TAG='rtn.drivecar';sz=[(1037,422),(777,469),(929,416),(704,434),(871,432),(780,382),(801,485),(777,449)]
U=.005;RM=Matrix.Rotation(math.radians(1.43),3,'X');ctr=Vector((234,1.66,-9.275))
def loc(p):return (RM@(Vector(p)-ctr))*U

def setting(block,key,want):
    opt=[i.identifier for i in block.bl_rna.properties[key].enum_items]
    if opt and want not in opt:raise ValueError((key,want,opt))
    setattr(block,key,want)

def marked(o):o['asset_key']=TAG;return o

def newob(n,d,c):
    o=marked(DB.objects.new(n,d));c.objects.link(o);return o

def col(n,par=None):
    if n not in cs:
        c=marked(DB.collections.new(n));(par or SC.collection).children.link(c);cs[n]=c
    return cs[n]

def rebuild():
    # Remove only earlier objects made by this script. Preserve user additions, including nested items.
    assert bpy.context.mode=='OBJECT'
    for ob in list(SC.objects):
        if ob.get('asset_key')==TAG:DB.objects.remove(ob,do_unlink=True)
    for _ in range(4):
        for c in list(DB.collections):
            if c.get('asset_key')==TAG and not c.objects and not c.children: DB.collections.remove(c)
    for holder in [DB.meshes,DB.lights,DB.cameras,DB.materials,DB.images]:
        for d in list(holder):
            if d.get('asset_key')==TAG and d.users==0:holder.remove(d)
    for c in SC.collection.children:
        if set(c.objects.keys())=={'Cube','Camera','Light'} and len(c.children)==0:
            c.hide_viewport=True;c.hide_render=True
    for o in bpy.context.selected_objects:o.select_set(False)
    LY.objects.active=None

rebuild();cs={};vehicle=col('R:TN   |   3-door');studio=col('Studio   |   Charcoal');cams=col('Views   |   Reference match')
ROOT=newob('R:TN   •   DriveCAr',None,vehicle);ROOT.empty_display_size=.16
ROOT['Wheelbase (m)']=2.34;ROOT['Finish']='Chilli red / satin graphite';ROOT['Source']='Eight supplied turntable views. Dimensions inferred.'
try:SC.view_settings.view_transform='Standard';SC.view_settings.look='None'
except TypeError as err:print(err)
SC.view_settings.exposure=0;SC.view_settings.gamma=1
SC.render.resolution_percentage=100;SC.render.pixel_aspect_x=1.;SC.render.pixel_aspect_y=1.;SC.render.film_transparent=False
SC.render.resolution_x=2400;SC.render.resolution_y=1300
SC.cycles.samples=32;SC.cycles.preview_samples=8;SC.cycles.max_bounces=3;SC.cycles.use_denoising=False;SC.cycles.adaptive_threshold=.016;SC.cycles.sample_clamp_direct=1.06;SC.cycles.sample_clamp_indirect=.2
img=None
if not PRE:
    img=marked(DB.images.load(str(DD/'T_RTN_Paint.png'),check_existing=False));img.name='R:TN | Paint & optics • 4096';img.pack()

def node(t,kind,x,y):
    a=t.nodes.new(kind);a.location=(x,y);return a

def mkmat(n):
    m=marked(DB.materials.new('R:TN   /   '+n));t=m.node_tree;t.nodes.clear();link=t.links.new
    out=node(t,'ShaderNodeOutputMaterial',490,80);em=node(t,'ShaderNodeEmission',-30,100)
    if PRE:
        tx=node(t,'ShaderNodeVertexColor',-330,65);tx.layer_name='Paint study'
    else:
        tx=node(t,'ShaderNodeTexImage',-600,100);tx.image=img;tx.label='Hand-painted colour • 4K';tx.width=286
        uv=node(t,'ShaderNodeUVMap',-850,100);uv.uv_map='Enamel';link(uv.outputs[0],tx.inputs[0])
    link(tx.outputs['Color'],em.inputs['Color'])
    if PRE:link(em.outputs[0],out.inputs['Surface'])
    else:
        f,r,metal,coat={'Enamel':(.056,.46,0.,.12),'Alloy':(.054,.34,1.,.045),'Glass':(.044,.36,0.,.1),'Rubber':(.079,.72,0.,0.),'Optics':(.048,.36,0.,.16),'Print':(.05,.59,0.,0.)}[n]
        bs=node(t,'ShaderNodeBsdfPrincipled',-30,-100);link(tx.outputs[0],bs.inputs['Base Color']);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=r;bs.inputs['Coat Weight'].default_value=coat;bs.inputs['Coat Roughness'].default_value=.24;bs.inputs['Specular IOR Level'].default_value=.18
        mix=node(t,'ShaderNodeMixShader',262,80);mix.inputs[0].default_value=f;mix.label='Painted light + studio';link(em.outputs[0],mix.inputs[1]);link(bs.outputs[0],mix.inputs[2]);link(mix.outputs[0],out.inputs[0])
        em.inputs['Strength'].default_value=1+.47*f
    return m
mats={m:mkmat(m) for m in sorted({m for part in DATA for m in part['finishes']})}

for d in DATA:
    group=col(d['collection'],vehicle)
    if d['axle']:
        i,s=d['axle'];pivot=Vector(((i-234)*U,0 if d['name'].startswith('Axle') else s*.900,.360));verts=[Vector(((i-234+x)*U,s*y*U,(z+72)*U))-pivot for x,y,z in d['vertices']]
        if not i and not d['name'].startswith('Axle'):
            aim=Matrix.Rotation(math.radians(-13.3),3,'Z');verts=[aim@v for v in verts]
    else:
        a=[loc(p) for p in d['vertices']];pivot=sum(a,Vector())/len(a);verts=[v-pivot for v in a]
    mesh=marked(DB.meshes.new('SM • '+d['name']));mesh.from_pydata(verts,[],d['faces']);mesh.update()
    if mesh.validate(verbose=False):raise ValueError(d['name'])
    obj=newob(d['name'],mesh,group);obj.parent=ROOT;obj.location=pivot
    index=list(dict.fromkeys(d['finishes']))
    for key in index:mesh.materials.append(mats[key])
    for face,n in zip(mesh.polygons,d['finishes']):face.material_index=index.index(n)
    uv=mesh.uv_layers.new(name='Enamel');uv.data.foreach_set('uv',[x for f in d['uv'] for pair in f for x in pair]);
    attr=mesh.color_attributes.new(name='Paint study',type='BYTE_COLOR',domain='CORNER');attr.data.foreach_set('color_srgb',[i/255. for f in d['colors'] for c in f for i in c+[255]])
    bm=bmesh.new();bm.from_mesh(mesh);ng=[f for f in bm.faces if len(f.verts)>4];
    if ng:bmesh.ops.triangulate(bm,faces=ng)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.normal_update()
    if bm.calc_volume(signed=True)<0:bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
    bm.to_mesh(mesh);bm.free();mesh.update()

for i,(cam,rows) in enumerate(zip(SURVEY['cameras'],SURVEY['ori'])):
    w,h=sz[i];_,_,_,scale,px,py,inv=cam;dist=10000/inv
    ca=marked(DB.cameras.new(TITLES[i]));ob=newob(f'{i:02}  |  '+TITLES[i],ca,cams);ob.location=loc(Vector((234,0,160))+dist*Vector(rows[2]));ob.rotation_euler=(RM@Matrix(rows).transposed()).to_euler();ob['Source width']=w;ob['Source height']=h
    ca.sensor_width=36;setting(ca,'sensor_fit','HORIZONTAL');ca.lens=36*dist*scale/w;ca.shift_x=(.5*w-px)/w;ca.shift_y=(py-.5*h)/w;ca.clip_start=.025;ca.clip_end=200;ca.display_size=.18;ca.passepartout_alpha=1;ob.hide_set(True)
    if i==4:SC.camera=ob

for a in bpy.context.screen.areas:
    if a.type!='VIEW_3D':continue
    sp=a.spaces.active;v=sp.region_3d;sh=sp.shading;sp.overlay.show_overlays=False;sp.clip_start=.01;sp.clip_end=400;sp.lens=85
    setting(sh,'type','SOLID');setting(sh,'color_type','VERTEX');setting(sh,'light','FLAT');setting(sh,'background_type','VIEWPORT');sh.background_color=(.032,.032,.032);sh.show_cavity=False;sh.show_shadows=False
    setting(v,'view_perspective','PERSP');v.view_location=(0,0,.85);v.view_rotation=Vector((.83,1.,-.32)).to_track_quat('-Z','Y');v.view_distance=6.15
    a.tag_redraw()
LY.update()
print('Native assembly:',len(DATA),'parts,',len(mats),'finishes. Camera:',SC.camera.name)
# ---------------- Backdrop and light rig ----------------
def gray(v):
    a=((v/255+.055)/1.055)**2.4
    return (a,a,a,1)

def sweep(t):
    uv=node(t,'ShaderNodeTexCoord',-1000,310);split=node(t,'ShaderNodeSeparateXYZ',-775,310);r=node(t,'ShaderNodeValToRGB',-566,310)
    t.links.new(uv.outputs['Window'],split.inputs[0]);t.links.new(split.outputs[1],r.inputs[0]);r.color_ramp.elements[0].color=gray(56);r.color_ramp.elements[1].color=gray(34);r.color_ramp.elements.new(.48).color=gray(45)
    return r.outputs['Color']

if not PRE:
    world=SC.world if SC.world and SC.world.get('asset_key')==TAG else marked(DB.worlds.new('Studio   /   Slate'))
    SC.world=world;wt=world.node_tree;wt.nodes.clear();wlink=wt.links.new;out=node(wt,'ShaderNodeOutputWorld',500,40)
    key=node(wt,'ShaderNodeBackground',30,35);key.inputs['Color'].default_value=(.235,.222,.244,1)
    back=node(wt,'ShaderNodeBackground',35,220);wlink(sweep(wt),back.inputs[0]);lp=node(wt,'ShaderNodeLightPath',-195,385);mix=node(wt,'ShaderNodeMixShader',260,60)
    wlink(lp.outputs['Is Camera Ray'],mix.inputs[0]);wlink(key.outputs[0],mix.inputs[1]);wlink(back.outputs[0],mix.inputs[2]);wlink(mix.outputs[0],out.inputs[0]);world.color=(.03,.03,.03)
    for name,xyz,energy,size,ys,colour in [('01 / Front softbox',(-3.4,-2.6,5.7),450,4.9,2.8,(1,.92,.875)),('02 / Long fill',(-1.3,4.5,3.2),220,4.4,2.,(.905,.95,1)),('03 / Rear strip',(3.9,.1,4.8),390,3.7,.82,(1,.86,.76))]:
        li=marked(DB.lights.new(name,'AREA'));li.energy=energy;setting(li,'shape','RECTANGLE');li.size=size;li.size_y=ys;li.color=colour
        lamp=newob(name,li,studio);lamp.location=xyz;lamp.rotation_euler=(Vector((0,0,.63))-Vector(xyz)).to_track_quat('-Z','Y').to_euler();lamp.hide_set(True)
    m=marked(DB.materials.new('Charcoal   /   Contact'))
    im=marked(DB.images.load(str(DD/'T_RTN_Contact.png'),check_existing=False));im.name='Charcoal | Shadow';im.colorspace_settings.name='Non-Color';im.pack()
    t=m.node_tree;t.nodes.clear();link=t.links.new
    back=sweep(t);shadow=node(t,'ShaderNodeTexImage',-600,5);shadow.image=im;setting(shadow,'extension','EXTEND');shadow.width=262
    mult=node(t,'ShaderNodeMixRGB',-196,90);setting(mult,'blend_type','MULTIPLY');mult.inputs[0].default_value=1.;link(back,mult.inputs[1]);link(shadow.outputs[0],mult.inputs[2]);em=node(t,'ShaderNodeEmission',50,90);link(mult.outputs[0],em.inputs[0]);link(em.outputs[0],node(t,'ShaderNodeOutputMaterial',300,90).inputs[0]);m.diffuse_color=gray(48)
    g=marked(DB.meshes.new('Studio • Sweep'));g.from_pydata([(-90,-90,-.0005),(90,-90,-.0005),(90,90,-.0005),(-90,90,-.0005)],[],[(0,1,2,3)]);g.update();uv=g.uv_layers.new(name='Matte');uv.data.foreach_set('uv',[v/8+.5 for p in g.vertices for v in p.co.xy]);g.materials.append(m);floor=newob('Studio • Contact',g,studio);floor.hide_select=True
    floor.visible_shadow=False;floor.visible_glossy=False;floor.visible_diffuse=False;floor.visible_transmission=False
    # Hide the sweep in flat modelling mode. It remains in camera renders.
    floor.hide_set(True)
    for material in mats.values():
        tr=material.node_tree;tr.nodes.active=next(v for v in tr.nodes if v.type=='TEX_IMAGE')
    for a in bpy.context.screen.areas:
        if a.type=='VIEW_3D':
            sh=a.spaces.active.shading;setting(sh,'color_type','TEXTURE');a.tag_redraw()
    LY.update()