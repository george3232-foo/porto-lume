import bpy,os,sys,json
sys.path.insert(0,os.path.expanduser('~/.config/opencode/skills/blender-asset-qa/scripts'))
import qa_check
from mathutils import Vector
report={}
for i in numbers:
    rt=next(o for o in bpy.context.scene.objects if o.get('fleet_number')==i)
    obs=[o for o in rt.children if o.type=='MESH'];checks=qa_check.run(objects=[o.name for o in obs],profile='render',eps=.00015,tol=.002,uv=False)
    pts=[o.matrix_local@p.co for o in obs for p in o.data.vertices];lo=[round(min(v[k] for v in pts),4) for k in range(3)];hi=[round(max(v[k] for v in pts),4) for k in range(3)];dims=[round(a-b,3) for a,b in zip(hi,lo)]
    keys=('boundary_edges','nonmanifold_edges','degenerate_faces','zero_length_edges','inside_out_islands','inconsistent_normals_edges','loose_verts')
    bad=[(n,k,v) for n,d in checks['objects'].items() for k,v in d.items() if k in keys and v];nf=sum(d['tris'] for d in checks['objects'].values());
    report[i]=dict(name=rt.name,dimensions=dims,count=nf,qa=checks)
    print(i,nf,dims,lo[2],len(checks['errors']),'errors,',len(checks['warnings']),'warnings',bad[:10]);print(*checks['errors'][:18],sep='\n');print(*checks['warnings'][:4],sep='\n')
with open(data_dir+'/fleet_check_'+str(numbers[0])+'.json','w') as f:json.dump(report,f,indent=1)
