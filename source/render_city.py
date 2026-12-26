"""Proof a Porto Lume view in the running instance and restore the delivery configuration."""
import bpy
from pathlib import Path
s=bpy.context.scene;R=s.render;L=bpy.context.view_layer;cy=s.cycles
initial=(s.camera,R.resolution_x,R.resolution_y,R.filepath,cy.samples,cy.device,cy.max_bounces,cy.use_denoising,cy.use_adaptive_sampling,R.filter_size)
try:
    R.resolution_x=width;R.resolution_y=round(width*25/34);cy.samples=spp;cy.max_bounces=globals().get('bounces',0);cy.use_denoising=False;cy.use_adaptive_sampling=False;R.filter_size=1.16
    mode=globals().get('device','CPU');opts=[i.identifier for i in cy.bl_rna.properties['device'].enum_items];assert mode in opts or not opts;cy.device=mode
    for num in numbers:
        s.camera=next(o for o in s.objects if o.type=='CAMERA' and o.name.startswith('Lume %02d '%num));L.update();R.filepath=str(Path(globals().get('dest',data_dir))/('view%02d.png'%num));assert 'FINISHED' in bpy.ops.render.render(write_still=True,scene=s.name)
    print('Rendered',numbers,mode,width,spp)
finally:
    s.camera,R.resolution_x,R.resolution_y,R.filepath,cy.samples,cy.device,cy.max_bounces,cy.use_denoising,cy.use_adaptive_sampling,R.filter_size=initial;L.update()