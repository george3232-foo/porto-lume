"""Run the installed QA profile over the complete city. The vehicle assemblies are audited separately."""
import gc,sys,bpy,json
from pathlib import Path
sys.path.insert(0,str(Path.home()/'.config/opencode/skills/blender-asset-qa/scripts'))
import qa_check
D=Path(data_dir);catalog=json.loads((D/'index.json').read_text());names=[r[0] for r in catalog['scene']]
result=qa_check.run(objects=names,profile='render',eps=.000135,tol=.002,uv=False)
(D/'city_qa.json').write_text(json.dumps(result,indent=1));print('Pass',result['pass'],len(result['errors']), 'errors',len(result['warnings']),'warnings')
for n,m in result['objects'].items():
    bad={k:v for k,v in m.items() if v and k in ('boundary_edges','wire_edges','nonmanifold_edges','inside_out_islands','loose_verts','zero_length_edges','degenerate_faces','inconsistent_normals_edges','ngons')}
    if bad:print(n,bad)
print(*result['errors'][:36],sep='\n');print(result.keys());gc.collect()