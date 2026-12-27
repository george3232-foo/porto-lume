import * as T from 'three';
import { readFileSync } from 'node:fs';
// Decode the packed attributes directly; WebGL is covered in browser checks.
export function baseScene() {
  const dir = 'public/';
  const buf = readFileSync(dir + 'Porto-Lume.glb');
  const size = buf.readUInt32LE(12),
    start = 28 + size;
  const gl = JSON.parse(buf.toString('utf8', 20, 20 + size)),
    meta = JSON.parse(readFileSync(dir + 'motion.json', 'utf8'));
  function attr(i) {
    const a = gl.accessors[i],
      view = gl.bufferViews[a.bufferView],
      dim = { VEC3: 3, VEC2: 2, SCALAR: 1 }[a.type];
    const C = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType];
    return new T.BufferAttribute(
      new C(buf.buffer, buf.byteOffset + start + view.byteOffset, a.count * dim),
      dim,
    );
  }
  const mats = gl.materials.map(() => new T.MeshBasicMaterial({ map: new T.Texture() }));
  const model = new T.Group(),
    nodes = gl.nodes.map((a) => {
      const prim = a.mesh !== undefined && gl.meshes[a.mesh].primitives[0];
      let node;
      if (prim) {
        const g = new T.BufferGeometry();
        for (const [k, i] of Object.entries(prim.attributes))
          g.setAttribute({ POSITION: 'position', TEXCOORD_0: 'uv' }[k] || k.toLowerCase(), attr(i));
        g.setIndex(attr(prim.indices));
        node = new T.Mesh(g, mats[prim.material]);
      } else node = new T.Group();
      if (a.translation) node.position.fromArray(a.translation);
      if (a.rotation) node.quaternion.fromArray(a.rotation);
      node.name = a.name;
      return node;
    });
  gl.nodes.forEach((n, i) => n.children?.forEach((c) => nodes[i].add(nodes[c])));
  gl.scenes[0].nodes.forEach((i) => model.add(nodes[i]));
  return { model, meta };
}
