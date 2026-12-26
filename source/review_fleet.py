"""Render one model at a time in place. Restore all visibility and settings."""
import bpy,math
from mathutils import Vector
D=bpy.data;s=bpy.context.scene;cam=s.camera;R=s.render;L=bpy.context.view_layer
state=cam.location.copy(),cam.rotation_euler.copy(),cam.data.ortho_scale,R.resolution_x,R.resolution_y,R.filepath,s.cycles.samples,s.cycles.device,s.cycles.max_bounces,R.filter_size
roots={o.get('fleet_number',0):o for o in s.objects if o.type=='EMPTY' and (o.get('fleet_number') or o.get('asset_key')=='rtn.drivecar')}
meshes={i:[o for o in s.objects if o.type=='MESH' and o.parent==rt and o.name!='Studio • Contact'] for i,rt in roots.items()}
obs=sum(meshes.values(),[]);vis=[(o,o.hide_render) for o in obs];
try:
    s.cycles.samples=spp;s.cycles.device='CPU';s.cycles.max_bounces=0;R.filter_size=1.1;R.resolution_x=width;R.resolution_y=round(width*.655)
    for n in numbers:
        rt=roots[n];mes=meshes[n];q=rt.rotation_euler.to_matrix();ca=cam.data
        for o in obs:o.hide_render=o.parent!=rt
        v=Vector((1,1.41,.59)) if rear else Vector((-.845,-1.34,.545))
        if n==10:v.z=.94
        q=(q@v).normalized();r=(-q).to_track_quat('-Z','Y');cam.rotation_euler=r.to_euler();ic=r.inverted()
        pts=[ic@(o.matrix_world@p.co) for o in mes for p in o.data.vertices]
        a=Vector([min(p[i] for p in pts) for i in range(3)]);b=Vector([max(p[i] for p in pts) for i in range(3)]);target=r@((a+b)*.5);size=b-a
        ca.ortho_scale=max(size.x,size.y*R.resolution_x/R.resolution_y)*1.109;cam.location=target+q*25;L.update();R.filepath=data_dir+('/rear' if rear else '/review')+str(n)+'.png'
        assert 'FINISHED' in bpy.ops.render.render(write_still=True,scene=s.name)
    print('Rendered',numbers)
finally:
    cam.location,cam.rotation_euler,cam.data.ortho_scale,R.resolution_x,R.resolution_y,R.filepath,s.cycles.samples,s.cycles.device,s.cycles.max_bounces,R.filter_size=state
    for o,h in vis:o.hide_render=h
    L.update()