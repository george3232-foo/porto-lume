import { equipment } from './gearArt';
import type { ActionPose } from './responseTypes';
import { coats } from './daily';
import * as T from 'three';
import type { HeroPose, World } from './layout';

const ink = 0x192c42,
  denim = 0x294863,
  seam = 0x43637a,
  sea = 0x087783,
  tide = 0x109697,
  deep = 0x075263,
  cream = 0xffefd0,
  white = 0xfffaf0,
  sun = 0xffbf38,
  rust = 0xb94732,
  coral = 0xf56141,
  skin = 0xc77a50,
  light = 0xe09a69,
  hair = 0x30202a,
  curl = 0x502b29,
  hide = 0x763f31,
  tan = 0xad6239;
const { sin, cos, PI, acos, atan2, hypot } = Math;
const { clamp, smoothstep, damp } = T.MathUtils;
const tau = PI * 2;

// One vertex-coloured batch per moving part. Profiles are [height, x radius,
// z radius, z offset, x offset]; four sides give a rectangular section.
type Ring = [number, number, number, number?, number?];
export type PartFactory = typeof part;
function part(parent: T.Object3D, mat: T.Material, name: string, x = 0, y = 0, z = 0) {
  const geo = new T.BufferGeometry(),
    mesh = new T.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  const vertices: number[] = [],
    colors: number[] = [],
    paint = new T.Color();
  function tri(c: number, a: number[], b: number[], d: number[]) {
    paint.setHex(c);
    vertices.push(...a, ...b, ...d);
    for (let i = 0; i < 3; i++) colors.push(paint.r, paint.g, paint.b);
  }
  function loft(c: number, rings: Ring[], n = 10) {
    const scale = 1 / cos(PI / n);
    const rows = rings.map(([h, w, d, cz = 0, cx = 0]) =>
      Array.from({ length: n }, (_, i) => {
        const a = (tau * (i + 0.5)) / n;
        return [cx + w * scale * cos(a), h, cz + d * scale * sin(a)];
      }),
    );
    for (let k = 1; k < rows.length; k++) {
      const a = rows[k - 1],
        b = rows[k];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        tri(c, a[i], b[i], b[j]);
        tri(c, a[i], b[j], a[j]);
      }
    }
    const a = rows[0],
      b = rows[rows.length - 1];
    for (let i = 1; i < n - 1; i++) {
      tri(c, a[0], a[i], a[i + 1]);
      tri(c, b[0], b[i + 1], b[i]);
    }
  }
  function box(c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    loft(
      c,
      [
        [y - h / 2, w / 2, d / 2, z, x],
        [y + h / 2, w / 2, d / 2, z, x],
      ],
      4,
    );
  }
  function oval(c: number, x: number, y: number, z: number, w: number, h: number, d: number, n = 8) {
    loft(
      c,
      [
        [y - h, 0.35 * w, 0.35 * d, z, x],
        [y - h * 0.47, w * 0.87, d * 0.87, z, x],
        [y + h * 0.2, w, d, z, x],
        [y + h * 0.78, w * 0.68, d * 0.68, z, x],
        [y + h, 0.25 * w, 0.25 * d, z, x],
      ],
      n,
    );
  }
  function finish() {
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return mesh;
  }
  return { loft, box, oval, tri, finish };
}

export function createHero(w: World) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const root = new T.Group();
  root.name = 'Luce • Porto Lume express';
  w.scene.add(root);
  const pelvis = part(root, mat, 'High waist');
  pelvis.loft(
    denim,
    [
      [-0.088, 0.145, 0.091, 0.012],
      [-0.018, 0.174, 0.114, 0.01],
      [0.085, 0.146, 0.096],
    ],
    12,
  );
  pelvis.loft(
    hide,
    [
      [0.036, 0.161, 0.11],
      [0.076, 0.157, 0.107],
    ],
    12,
  );
  pelvis.box(sun, 0, 0.054, -0.112, 0.061, 0.032, 0.008);
  const hip = pelvis.finish();
  const coat = part(hip, mat, 'Sea-glass blouson');
  coat.loft(
    deep,
    [
      [0.066, 0.153, 0.108],
      [0.117, 0.158, 0.11],
    ],
    12,
  );
  coat.loft(
    sea,
    [
      [0.108, 0.168, 0.12],
      [0.17, 0.177, 0.117],
      [0.25, 0.158, 0.106],
      [0.383, 0.198, 0.136, -0.01],
      [0.443, 0.19, 0.107],
      [0.485, 0.106, 0.085],
    ],
    12,
  );
  coat.loft(
    tide,
    [
      [0.39, 0.199, 0.135, -0.01],
      [0.446, 0.192, 0.109],
      [0.493, 0.093, 0.078],
    ],
    12,
  );
  coat.loft(
    cream,
    [
      [0.381, 0.2, 0.138, -0.01],
      [0.395, 0.2, 0.136, -0.01],
    ],
    12,
  );
  coat.loft(
    ink,
    [
      [0.112, 0.009, 0.004, -0.121],
      [0.25, 0.009, 0.004, -0.108],
      [0.384, 0.009, 0.004, -0.148],
      [0.47, 0.009, 0.004, -0.1],
    ],
    4,
  );
  coat.box(sun, 0, 0.35, -0.145, 0.015, 0.035, 0.009);
  for (const s of [-1, 1]) {
    coat.loft(
      ink,
      [
        [0.136, 0.022, 0.012, -0.105, 0.137 * s],
        [0.26, 0.024, 0.013, -0.099, 0.116 * s],
        [0.386, 0.025, 0.015, -0.13, 0.121 * s],
        [0.478, 0.023, 0.048, -0.05, 0.13 * s],
      ],
      4,
    );
    coat.box(tan, 0.12 * s, 0.333, -0.13, 0.046, 0.052, 0.017);
    coat.box(sun, 0.12 * s, 0.335, -0.142, 0.054, 0.013, 0.009);
    coat.loft(
      cream,
      [
        [0.147, 0.007, 0.005, -0.111, 0.064 * s],
        [0.213, 0.007, 0.005, -0.094, 0.129 * s],
      ],
      4,
    );
  }
  const body = coat.finish();
  const pack = part(body, mat, 'Waxed canvas • sunrise over the mole', 0, 0.281, 0.113);
  pack.loft(
    hide,
    [
      [-0.19, 0.146, 0.065, 0.055],
      [-0.16, 0.175, 0.086, 0.055],
      [0.128, 0.171, 0.083, 0.055],
      [0.175, 0.139, 0.056, 0.055],
    ],
    8,
  );
  pack.box(tan, 0, 0.025, 0.137, 0.281, 0.226, 0.026);
  pack.loft(
    sun,
    [
      [-0.034, 0.117, 0.012, 0.159],
      [0.019, 0.16, 0.014, 0.158],
      [0.138, 0.16, 0.022, 0.144],
      [0.17, 0.132, 0.036, 0.108],
    ],
    4,
  );
  pack.box(ink, 0, -0.114, 0.145, 0.258, 0.067, 0.032);
  pack.box(cream, 0, -0.099, 0.163, 0.252, 0.009, 0.005);
  for (const s of [-1, 1]) {
    pack.box(hide, s * 0.104, -0.022, 0.18, 0.027, 0.107, 0.012);
    pack.box(sun, s * 0.104, -0.048, 0.189, 0.038, 0.019, 0.009);
    pack.box(deep, s * 0.166, -0.078, 0.059, 0.041, 0.118, 0.093);
    pack.box(ink, s * 0.102, 0.177, 0.041, 0.04, 0.053, 0.043);
  }
  pack.box(hide, 0, 0.199, 0.041, 0.21, 0.019, 0.034);
  pack.oval(coral, -0.026, 0.077, 0.174, 0.039, 0.039, 0.006, 12);
  pack.tri(cream, [-0.044, 0.035, 0.182], [0.012, 0.035, 0.182], [0.012, 0.115, 0.182]);
  pack.tri(deep, [0.021, 0.035, 0.182], [0.062, 0.035, 0.182], [0.021, 0.092, 0.182]);
  pack.box(deep, 0.007, 0.023, 0.181, 0.128, 0.01, 0.004);
  const bag = pack.finish();
  // Strapped to the existing satchel so a handoff changes the silhouette.
  function parcel(press: boolean) {
    const goods = part(bag, mat, press ? 'Morning edition' : 'Luna breakfast box', 0, -0.024, 0.251);
    if (press) {
      for (let k = 0; k < 4; k++)
        goods.box(k % 2 ? 0xe4d7bc : cream, 0, 0, k * 0.034 - 0.052, 0.302, 0.216, 0.033);
      goods.box(ink, 0, 0.068, 0.069, 0.265, 0.036, 0.005);
      goods.box(0x547096, -0.046, -0.01, 0.069, 0.093, 0.07, 0.005);
      for (let n = 0; n < 6; n++) goods.box(0x615757, 0.052, 0.02 - n * 0.014, 0.069, 0.059, 0.006, 0.005);
    } else {
      goods.box(0xe89946, 0, 0, 0, 0.336, 0.217, 0.138);
      goods.box(cream, 0, 0.085, 0, 0.343, 0.045, 0.144);
      goods.box(rust, 0, -0.012, 0.071, 0.308, 0.116, 0.008);
      goods.oval(sun, 0, -0.012, 0.08, 0.055, 0.046, 0.008, 10);
      for (const d of [-1, 0, 1]) goods.box(cream, d * 0.022, -0.008, 0.088, 0.007, 0.034, 0.003);
    }
    for (const s of [-1, 1]) {
      goods.box(hide, s * 0.107, 0, 0.077, 0.022, 0.242, 0.013);
      for (const edge of [-1, 1]) goods.box(hide, s * 0.107, edge * 0.114, -0.034, 0.022, 0.014, 0.229);
      goods.box(sun, s * 0.107, -0.055, 0.088, 0.031, 0.031, 0.013);
    }
    const mesh = goods.finish();
    mesh.visible = false;
    return mesh;
  }
  const rolls = parcel(false),
    papers = parcel(true);
  function carry(goods?: 'breakfast' | 'papers') {
    rolls.visible = goods === 'breakfast';
    papers.visible = goods === 'papers';
  }
  const collar = part(body, mat, 'Knotted neckerchief');
  collar.loft(skin, [
    [0.457, 0.067, 0.068],
    [0.61, 0.066, 0.065, -0.008],
  ]);
  collar.loft(
    rust,
    [
      [0.461, 0.108, 0.103],
      [0.5, 0.119, 0.098],
      [0.528, 0.089, 0.088],
    ],
    12,
  );
  collar.loft(
    coral,
    [
      [0.482, 0.119, 0.109, -0.006],
      [0.509, 0.124, 0.105],
      [0.537, 0.094, 0.088],
    ],
    12,
  );
  collar.oval(coral, -0.085, 0.498, 0.082, 0.049, 0.038, 0.045);
  const scarf = collar.finish();
  const tail = part(scarf, mat, 'Scarf tails', -0.085, 0.5, 0.096);
  tail.loft(
    coral,
    [
      [-0.174, 0.008, 0.008, 0.114, -0.093],
      [-0.104, 0.036, 0.01, 0.102, -0.066],
      [0, 0.019, 0.018],
    ],
    4,
  );
  tail.loft(
    cream,
    [
      [-0.133, 0.027, 0.012, 0.108, -0.077],
      [-0.12, 0.033, 0.012, 0.104, -0.072],
    ],
    4,
  );
  tail.loft(
    rust,
    [
      [-0.114, 0.011, 0.009, 0.116, 0.03],
      [-0.078, 0.032, 0.009, 0.09, 0.021],
      [0, 0.027, 0.012],
    ],
    4,
  );
  const ribbon = tail.finish();
  const face = part(scarf, mat, 'Luce', 0, 0.552, -0.018);
  face.loft(
    light,
    [
      [-0.011, 0.053, 0.059, -0.034],
      [0.041, 0.093, 0.091, -0.018],
      [0.114, 0.113, 0.108],
      [0.189, 0.106, 0.102, 0.007],
      [0.22, 0.079, 0.078, 0.015],
    ],
    12,
  );
  face.loft(
    skin,
    [
      [0.061, 0.021, 0.013, -0.111],
      [0.075, 0.018, 0.021, -0.114],
      [0.11, 0.011, 0.007, -0.106],
    ],
    6,
  );
  face.box(hide, 0, 0.038, -0.111, 0.046, 0.005, 0.005);
  face.oval(hair, 0, 0.15, 0.051, 0.122, 0.133, 0.107, 10);
  for (const s of [-1, 1]) {
    face.oval(skin, 0.111 * s, 0.078, 0.003, 0.022, 0.033, 0.021);
    face.oval(sun, 0.12 * s, 0.048, 0.001, 0.01, 0.012, 0.01);
    face.oval(hair, s * 0.106, 0.136, -0.037, 0.019, 0.051, 0.036);
    face.loft(
      hair,
      [
        [0.124, 0.024, 0.005, -0.111, 0.045 * s],
        [0.134, 0.022, 0.005, -0.11, 0.049 * s],
      ],
      4,
    );
    face.box(skin, s * 0.066, 0.078, -0.101, 0.018, 0.006, 0.005);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    face.oval(
      i % 3 ? hair : curl,
      0.093 * sin(a),
      0.181 - 0.033 * cos(a),
      0.099 * cos(a),
      0.043,
      0.047,
      0.043,
      6,
    );
  }
  face.loft(
    deep,
    [
      [0.166, 0.129, 0.139, 0.012],
      [0.206, 0.133, 0.146, 0.013],
    ],
    12,
  );
  face.loft(
    sun,
    [
      [0.174, 0.133, 0.143, 0.012],
      [0.199, 0.135, 0.148, 0.013],
    ],
    12,
  );
  for (let i = -2; i <= 2; i++)
    face.oval(i % 2 ? hair : curl, i * 0.042, 0.23 - 0.009 * i * i, -0.058, 0.05, 0.049, 0.07);
  face.oval(hair, 0.056, 0.242, 0.13, 0.087, 0.08, 0.086);
  face.oval(curl, 0.081, 0.259, 0.149, 0.064, 0.057, 0.073);
  face.oval(coral, 0.033, 0.2, 0.126, 0.075, 0.029, 0.06);
  const head = face.finish();
  const eyes = part(head, mat, 'Eyes', 0, 0.101, -0.107);
  for (const s of [-1, 1]) {
    eyes.oval(white, 0.044 * s, 0, 0, 0.019, 0.011, 0.006);
    eyes.oval(hair, 0.043 * s, 0, -0.006, 0.009, 0.011, 0.005);
    eyes.box(white, 0.043 * s - 0.003, 0.004, -0.011, 0.004, 0.004, 0.002);
  }
  const gaze = eyes.finish();
  const limbs = [-1, 1].map((s) => {
    const sleeve = part(body, mat, 'Raglan sleeve', s * 0.198, 0.402, 0);
    sleeve.loft(
      sea,
      [
        [-0.246, 0.06, 0.064],
        [-0.115, 0.077, 0.081],
        [0.001, 0.072, 0.083],
        [0.05, 0.042, 0.05],
      ],
      8,
    );
    sleeve.loft(
      cream,
      [
        [-0.183, 0.075, 0.078],
        [-0.142, 0.078, 0.082],
      ],
      8,
    );
    sleeve.loft(
      sun,
      [
        [-0.15, 0.079, 0.083],
        [-0.137, 0.08, 0.084],
      ],
      8,
    );
    sleeve.loft(
      deep,
      [
        [-0.279, 0.061, 0.064],
        [-0.239, 0.069, 0.069],
      ],
      8,
    );
    sleeve.oval(ink, 0.072 * s, -0.073, 0, 0.009, 0.043, 0.042);
    sleeve.oval(sun, 0.08 * s, -0.072, 0, 0.006, 0.026, 0.025);
    const arm = sleeve.finish();
    const glove = part(arm, mat, 'Fingerless mitt', 0, -0.27, 0);
    glove.loft(
      light,
      [
        [-0.241, 0.034, 0.035],
        [-0.103, 0.05, 0.05],
        [-0.012, 0.052, 0.052],
        [0.036, 0.042, 0.041],
      ],
      8,
    );
    glove.loft(
      s === 1 ? coral : ink,
      [
        [-0.222, 0.042, 0.044],
        [-0.186, 0.043, 0.045],
      ],
      8,
    );
    if (s < 0) {
      glove.oval(sun, -0.042, -0.204, 0, 0.011, 0.027, 0.027);
      glove.box(deep, -0.052, -0.204, 0, 0.007, 0.031, 0.031);
    }
    glove.oval(hide, 0, -0.272, -0.009, 0.044, 0.067, 0.049);
    glove.oval(light, -s * 0.031, -0.267, -0.044, 0.021, 0.038, 0.021);
    for (let i = 0; i < 4; i++)
      glove.oval(light, -s * 0.009, -0.319 + 0.004 * i, -0.042 + 0.021 * i, 0.03, 0.027, 0.012, 6);
    const palm = glove.finish();
    const pants = part(hip, mat, 'Twill trousers', s * 0.093, 0, 0);
    pants.loft(
      denim,
      [
        [-0.451, 0.066, 0.067],
        [-0.343, 0.074, 0.084],
        [-0.135, 0.087, 0.103],
        [-0.023, 0.089, 0.099],
        [0.038, 0.072, 0.081],
      ],
      8,
    );
    pants.box(seam, s * 0.081, -0.182, 0.012, 0.022, 0.127, 0.121);
    pants.box(ink, s * 0.093, -0.134, 0.012, 0.012, 0.035, 0.124);
    pants.box(sun, s * 0.101, -0.14, 0.012, 0.006, 0.018, 0.018);
    const thigh = pants.finish();
    const calf = part(thigh, mat, 'Turn-up', 0, -0.42, 0);
    calf.loft(
      denim,
      [
        [-0.32, 0.052, 0.051],
        [-0.134, 0.066, 0.071, 0.012],
        [-0.022, 0.064, 0.065],
        [0.039, 0.06, 0.06],
      ],
      8,
    );
    calf.loft(
      seam,
      [
        [-0.325, 0.059, 0.06],
        [-0.279, 0.061, 0.062],
      ],
      8,
    );
    calf.loft(
      cream,
      [
        [-0.42, 0.042, 0.044],
        [-0.321, 0.044, 0.045],
      ],
      8,
    );
    calf.loft(
      coral,
      [
        [-0.361, 0.045, 0.046],
        [-0.344, 0.045, 0.046],
      ],
      8,
    );
    const shin = calf.finish();
    const boot = part(shin, mat, 'Deck trainer', 0, -0.42, 0);
    boot.loft(
      ink,
      [
        [-0.09, 0.057, 0.134, -0.056],
        [-0.078, 0.064, 0.142, -0.056],
      ],
      8,
    );
    boot.loft(
      cream,
      [
        [-0.079, 0.065, 0.143, -0.056],
        [-0.051, 0.065, 0.146, -0.056],
      ],
      8,
    );
    boot.loft(
      deep,
      [
        [-0.052, 0.064, 0.142, -0.056],
        [-0.028, 0.061, 0.131, -0.05],
        [0.023, 0.056, 0.079, -0.006],
        [0.048, 0.052, 0.064],
      ],
      8,
    );
    boot.oval(cream, 0, -0.04, -0.153, 0.055, 0.027, 0.05);
    boot.box(coral, 0, 0.012, 0.073, 0.037, 0.069, 0.015);
    for (let i = 0; i < 3; i++) boot.box(cream, 0, 0.014 - 0.01 * i, -0.089 - 0.018 * i, 0.084, 0.012, 0.016);
    const shoe = boot.finish();
    return { s, arm, palm, thigh, shin, shoe };
  });

  let phase = 0,
    lastDistance = 0,
    lastYaw = 0,
    turn = 0,
    motion = 0,
    air = 0,
    landing = 0,
    fall = 0,
    ready = false;
  function draw(p: HeroPose, dt: number) {
    const seat = clamp(p.entry, 0, 1),
      t = p.time;
    frame.visible = false;
    first = p.first;
    clock = t;
    root.visible = seat < 0.999;
    if (!root.visible) {
      ready = false;
      return;
    }
    dt = clamp(dt, 0, 0.1);
    const run = smoothstep(p.speed, 1.85, 4.8),
      sprint = smoothstep(p.speed, 4.8, 7.8);
    const cycle = 1.32 + run * 0.94 + sprint * 0.42;
    if (!ready) {
      lastDistance = p.stride;
      lastYaw = p.yaw;
      air = +!p.grounded;
      fall = landing = turn = motion = 0;
      ready = true;
    }
    // Integrate distance deltas so changing speed never snaps to a different step.
    phase = (phase + clamp(p.stride - lastDistance, 0, 0.85) / cycle) % 1;
    const delta = p.yaw - lastYaw;
    turn = damp(turn, clamp(atan2(sin(delta), cos(delta)) / Math.max(dt, 0.001), -5, 5), 9, dt);
    lastYaw = p.yaw;
    lastDistance = p.stride;
    motion = damp(motion, smoothstep(p.speed, 0, 0.95), 17, dt);
    air = damp(air, +!p.grounded, p.grounded ? 32 : 14, dt);
    landing = damp(landing, 0, 12, dt);
    if (p.grounded && fall > 1.5) landing = Math.min(0.115, fall * 0.016);
    fall = p.grounded ? 0 : -p.vy;
    const reach = sin(PI * seat),
      step = motion * (1 - air) * (1 - seat),
      wave = cos(tau * phase),
      breath = sin(t * 2.7);
    const stance = 0.54 - 0.19 * run - 0.055 * sprint;
    const bounce = sin(2 * tau * (phase - stance * 0.5));
    let height =
      0.895 +
      (0.012 - 0.05 * run - 0.035 * wave * wave - 0.035 * run * wave * wave) * step -
      landing -
      0.345 * seat -
      0.066 * reach -
      0.035 * air;
    // Lower the hips just enough to reach both contact points at heel strike.
    for (const { s } of limbs) {
      const u = (phase + (s > 0 ? 0.5 : 0)) % 1;
      if (u <= stance) {
        const offset = cycle * (u - stance * 0.5) * step;
        height = Math.min(height, 0.09 + Math.sqrt(0.839 ** 2 - offset ** 2));
      }
    }
    root.rotation.y = -p.yaw;
    const back = p.first ? 0.105 : 0;
    root.position.set(p.x - back * sin(p.yaw), p.y, p.z + back * cos(p.yaw));
    hip.position.set(0.022 * sin(tau * phase) * step, height, 0);
    head.visible = scarf.visible = !p.first;
    body.position.y = 0.004 * breath;
    body.rotation.set(
      -(0.035 + 0.19 * run * step + 0.27 * reach + 0.13 * air + landing),
      0.128 * wave * step - 0.31 * reach - 0.027 * turn,
      -0.043 * sin(tau * phase) * step - 0.018 * turn * motion,
    );
    head.rotation.set(
      -0.68 * body.rotation.x + 0.027 * breath,
      -0.62 * body.rotation.y - 0.038 * turn + 0.086 * sin(t * 0.89) * (1 - step),
      -0.6 * body.rotation.z,
    );
    gaze.scale.y = clamp(Math.abs(((t + 0.45) % 3.7) - 1.85) * 17, 0.06, 1);
    bag.rotation.set(0.042 * step * bounce + 0.1 * air, 0.032 * wave * step, 0.025 * wave * step);
    bag.position.y = 0.281 + 0.012 * step * bounce;
    ribbon.rotation.x = -0.19 - 0.54 * motion - 0.17 * sin(t * 9) * motion - 0.37 * air;
    ribbon.rotation.z = 0.17 * sin(t * 5) + 0.07 * turn;
    for (const { s, arm, palm, thigh, shin, shoe } of limbs) {
      const u = (phase + (s > 0 ? 0.5 : 0)) % 1;
      const swing = clamp((u - stance) / (1 - stance), 0, 1);
      const lift = sin(PI * swing);
      const travel = u < stance ? u / stance - 0.5 : 0.5 - smoothstep(swing, 0, 1);
      let z = cycle * stance * travel * step;
      let y = 0.09 + lift * (0.114 + 0.205 * run) * step;
      const tuck = smoothstep(p.vy, -5, 4);
      z += air * (s > 0 ? -0.28 : 0.31) * (0.53 + 0.47 * tuck) - seat * 0.5;
      y += air * (s > 0 ? 0.09 + 0.25 * tuck : 0.06 + 0.11 * tuck) + reach * (s > 0 ? 0.165 : 0.042);
      // Equal 42 cm segments: solve knee and ankle about the sagittal axis.
      const down = height - y,
        bend = acos(clamp(hypot(down, z) / 0.84, 0, 1));
      thigh.rotation.x = atan2(-z, down) + bend;
      shin.rotation.x = -2 * bend;
      shoe.rotation.set(
        -thigh.rotation.x + 2 * bend - lift * step * (0.28 + 0.56 * run) * (1 - swing) - 0.29 * air,
        -s * 0.075,
        0,
      );
      const pump = s * wave * step;
      arm.rotation.set(
        -0.14 +
          (0.43 + 0.29 * run) * pump -
          0.39 * run * step +
          air * (s * 0.62 + 0.07) +
          seat * 0.61 +
          reach * (s > 0 ? 0.84 : 0.24),
        -0.09 * s,
        s * (0.105 + 0.045 * breath + 0.06 * step + 0.55 * air + 0.23 * reach),
      );
      arm.visible = true;
      palm.rotation.y = palm.rotation.z = 0;
      palm.rotation.x =
        0.23 + 0.04 * breath + step * (0.18 + 0.91 * run) + 0.12 * pump + 0.62 * air + 0.45 * seat;
    }
  }
  // Cache each dyed vertex once. A wardrobe change only updates those
  // attributes; no new meshes, materials or geometry are needed.
  const palette = coats.map((coat) => coat.dyes.map((hex) => new T.Color(hex)));
  const dyes: { attr: T.BufferAttribute; indices: number[]; tones: number[] }[] = [];
  root.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return;
    const attr = obj.geometry.getAttribute('color') as T.BufferAttribute;
    const indices: number[] = [],
      tones: number[] = [];
    for (let i = 0; i < attr.count; i++) {
      const tone = palette[0].findIndex(
        (c) =>
          Math.abs(c.r - attr.getX(i)) + Math.abs(c.g - attr.getY(i)) + Math.abs(c.b - attr.getZ(i)) < 1e-6,
      );
      if (tone >= 0) {
        indices.push(i);
        tones.push(tone);
      }
    }
    if (indices.length) dyes.push({ attr, indices, tones });
  });
  let worn = 0;
  function wear(jacket: number) {
    if (jacket === worn) return;
    worn = jacket;
    for (const { attr, indices, tones } of dyes) {
      indices.forEach((n, i) => {
        const c = palette[jacket][tones[i]];
        attr.setXYZ(n, c.r, c.g, c.b);
      });
      attr.needsUpdate = true;
    }
  }
  // Shared kit, two sets of anchors. The near-camera mitts share the actual
  // vertex buffers, so even wardrobe changes during a fight carry across.
  const frame = new T.Group();
  frame.name = 'Luce • active equipment';
  frame.visible = false;
  w.scene.add(frame);
  const { select, grip } = equipment(frame, part, mat);
  const hands = limbs.map(({ palm, arm }) => {
    const mitt = palm.clone();
    mitt.castShadow = mitt.receiveShadow = false;
    const cuff = arm.clone(false);
    cuff.castShadow = cuff.receiveShadow = false;
    frame.add(mitt, cuff);
    return { mitt, cuff };
  });
  const left = new T.Vector3(),
    right = grip.position,
    downAxis = new T.Vector3(0, -1, 0),
    axis = new T.Vector3(),
    elbow = new T.Vector3(),
    inverse = new T.Quaternion();
  let first = false,
    clock = 0;

  // Solve a 27 cm sleeve and 28 cm forearm in jacket coordinates. The
  // outward pole keeps the elbows clear of the chest as the wrists cross.
  function reachHand(index: number, target: T.Vector3) {
    const { arm, palm, s } = limbs[index];
    axis.copy(target).add(frame.position).sub(body.position).applyQuaternion(inverse).sub(arm.position);
    const distance = clamp(axis.length(), 0.02, 0.5499);
    axis.normalize();
    const along = (distance * distance + 0.27 ** 2 - 0.28 ** 2) / (2 * distance);
    elbow.set(s * 0.49, -1, 0.21);
    elbow
      .addScaledVector(axis, -axis.dot(elbow))
      .setLength(Math.sqrt(0.27 ** 2 - along ** 2))
      .addScaledVector(axis, along);
    axis.multiplyScalar(distance).sub(elbow).normalize();
    arm.quaternion.setFromUnitVectors(downAxis, elbow.normalize());
    palm.quaternion.copy(arm.quaternion).invert();
    axis.applyQuaternion(palm.quaternion);
    palm.quaternion.setFromUnitVectors(downAxis, axis);
  }

  function action(pose: ActionPose | null, camera: T.PerspectiveCamera) {
    if (!pose || !root.visible) {
      frame.visible = false;
      return;
    }
    const { gear, attack, reload } = pose,
      baton = gear === 'baton',
      melee = baton || gear === 'hands',
      long = gear === 'scatter' || gear === 'carbine',
      aim = +pose.aim,
      block = +pose.guard,
      cover = +pose.cover,
      dash = pose.dodge < 0 ? 0 : sin(PI * pose.dodge),
      strike = melee ? smoothstep(attack, 0, 0.34) * (1 - smoothstep(attack, 0.39, 1)) : 0,
      kick = melee || attack < 0 ? 0 : 1 - smoothstep(attack, 0, 0.64),
      load = smoothstep(reload, 0, 0.3) * (1 - smoothstep(reload, 0.68, 1)),
      swap = smoothstep(reload, 0.23, 0.46) * (1 - smoothstep(reload, 0.49, 0.7)),
      sway = 0.008 * sin(clock * 2.7) + 0.013 * motion * cos(tau * phase * 2);
    frame.visible = true;
    select(gear, attack, first);
    root.rotation.y = -pose.yaw;
    const drop = 0.04 + 0.26 * cover + 0.16 * dash;
    hip.position.y -= drop;
    body.rotation.set(
      -0.11 - 0.18 * cover - 0.32 * dash - 0.1 * strike,
      0.18 * strike - 0.12 * block,
      -0.24 * dash,
    );
    head.rotation.x = clamp(pose.pitch, -0.55, 0.55) - body.rotation.x;
    head.rotation.y = -body.rotation.y;
    for (const { arm, thigh, shin, shoe, s } of limbs) {
      arm.visible = !first;
      // Preserve each ankle's gait contact while flexing into low cover.
      const a = thigh.rotation.x,
        b = a + shin.rotation.x,
        z = 0.42 * (sin(a) + sin(b)) - 0.095 * s * (1 - motion),
        y = 0.42 * (cos(a) + cos(b)) - drop,
        bend = acos(clamp(hypot(y, z) / 0.84, 0, 1));
      thigh.rotation.x = atan2(z, y) + bend;
      shin.rotation.x = -2 * bend;
      shoe.rotation.x += b - thigh.rotation.x + 2 * bend;
    }
    if (first) {
      if (frame.parent !== w.scene) w.scene.add(frame);
      frame.position.copy(camera.position);
      frame.quaternion.copy(camera.quaternion);
      frame.scale.setScalar(0.36);
    } else {
      if (frame.parent !== hip) hip.add(frame);
      frame.position.set(0, 0.402, 0);
      frame.quaternion.identity();
      frame.scale.setScalar(1);
      inverse.copy(body.quaternion).invert();
    }
    const half = Math.tan((camera.fov * PI) / 360),
      width = first ? clamp(half * camera.aspect, 0.31, 0.94) : 1;
    if (melee) {
      const raised = first ? -0.29 * half : 0.058;
      right.set(
        (first ? 0.244 * width : 0.183) - width * (0.085 * strike + 0.067 * block),
        raised + 0.107 * block + 0.092 * strike,
        first ? -0.397 - 0.238 * strike : -0.284 - 0.23 * strike,
      );
      left.set(
        first ? width * (-0.25 + 0.058 * block) : -0.172 + 0.067 * block,
        raised + 0.036 + 0.087 * block - 0.08 * strike,
        -0.348 - 0.063 * block,
      );
      grip.rotation.set(-0.55 - 1.34 * strike, 0, (first ? -0.17 : -0.4) + 1.35 * block + 0.71 * strike);
    } else {
      const pitch = first ? 0 : clamp(pose.pitch, -0.72, 0.72),
        reach = first ? 0.47 + 0.065 * aim : long ? 0.272 : 0.395 + 0.064 * aim;
      right.set(
        first ? width * (0.236 - 0.147 * aim) : 0.123 - 0.045 * aim,
        first
          ? -(long ? 0.148 : 0.104) - half * (0.236 - 0.095 * aim)
          : -0.042 + 0.116 * aim + sin(pitch) * reach,
        -cos(pitch) * reach + 0.04 * kick + 0.05 * load,
      );
      grip.rotation.set(
        pitch + (first ? 0.065 : 0) + 0.14 * kick + 0.3 * load - 0.18 * (1 - aim) * (first ? 0 : 1),
        (first ? 0.195 * width : 0) + 0.33 * load,
        0.57 * load,
        'YXZ',
      );
    }
    right.y += sway - 0.051 * dash - 0.038 * cover + 0.033 * kick + 0.043 * load;
    right.x -= 0.053 * dash + 0.045 * load;
    grip.rotation.z -= 0.27 * dash;
    if (!melee) {
      left.set(-0.046, -0.018, long ? -0.193 : -0.044);
      left.x -= 0.081 * swap;
      left.y -= 0.11 * load + 0.162 * swap;
      left.z += load * (long ? 0.061 : 0.056);
      left.applyQuaternion(grip.quaternion).add(right);
    } else left.y += sway - 0.086 * dash - 0.035 * cover;
    for (let i = 0; i < 2; i++) {
      const target = i ? right : left,
        { mitt, cuff } = hands[i];
      mitt.visible = cuff.visible = first;
      if (!first) {
        reachHand(i, target);
        continue;
      }
      axis
        .set((i ? 1 : -1) * width * 0.44, -half * 0.61, -0.085)
        .sub(target)
        .normalize();
      mitt.position.copy(target).addScaledVector(axis, 0.28);
      mitt.quaternion.setFromUnitVectors(downAxis, axis.negate());
      // Keep the elbow seam closed even at the far end of a jab. Extend
      // only the sleeve, leaving the watch, fingers and grip at true scale.
      axis.set((i ? 1 : -1) * width * 0.55, -half * 0.77, -0.06).sub(mitt.position);
      cuff.scale.y = axis.length() / 0.27;
      cuff.position.copy(mitt.position).add(axis);
      cuff.quaternion.setFromUnitVectors(downAxis, axis.normalize().negate());
    }
  }
  return { draw, wear, carry, action };
}
