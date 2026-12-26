import bpy,os
sc=bpy.context.scene;re=sc.render
saved=sc.camera,re.filepath,re.resolution_x,re.resolution_y,sc.cycles.samples,sc.cycles.device,sc.cycles.max_bounces,re.filter_size,sc.cycles.use_denoising
try:
    sc.cycles.samples=spp;sc.cycles.max_bounces=2;sc.cycles.use_denoising=False;re.filter_size=1.1
    if cpu:sc.cycles.device='CPU'
    for i in frames:
        sc.camera=next(ob for ob in bpy.data.collections['Views   |   Reference match'].objects if ob.name.startswith('%02d'%i))
        re.resolution_x=round(sc.camera['Source width']*scale);re.resolution_y=round(sc.camera['Source height']*scale)
        re.filepath=os.path.join(data_dir,'proof%d.png'%i)
        assert 'FINISHED' in bpy.ops.render.render(write_still=True,scene=sc.name)
    print('Saved proofs:',frames)
finally:
    sc.camera,re.filepath,re.resolution_x,re.resolution_y,sc.cycles.samples,sc.cycles.device,sc.cycles.max_bounces,re.filter_size,sc.cycles.use_denoising=saved