import bpy,os,sys,json
sys.path.insert(0,os.path.expanduser('~/.config/opencode/skills/blender-asset-qa/scripts'))
import qa_check
obs=[o for o in bpy.data.collections['R:TN   |   3-door'].all_objects if o.type=='MESH'];bpy.context.view_layer.update()
checks=qa_check.run(objects=[o.name for o in obs],profile='render',eps=.00018,tol=.002)
with open(data_dir+'/qa.json','w') as fp:json.dump(checks,fp,indent=2)
print('QA',checks['pass'], len(checks['objects']),'meshes',sum(d['tris'] for d in checks['objects'].values()),'triangles',checks['ground_z'],'ground')
print('errors',len(checks['errors']),*checks['errors'][:18],sep='\n');print('warnings',len(checks['warnings']),*checks['warnings'][:12],sep='\n')
print('defects',[(n,k,v) for n,d in checks['objects'].items() for k,v in d.items() if k in ('boundary_edges','nonmanifold_edges','degenerate_faces','duplicate_verts','zero_length_edges','uv_zero_area_faces','inside_out_islands','inconsistent_normals_edges','loose_verts') and v][:20])
