import * as T from 'three';
import type { Spot } from './layout';
import type { Fighter, Role } from './responseTypes';

const { PI, cos, sin, hypot, atan2, acos } = Math;
const { clamp, smoothstep, lerp } = T.MathUtils;
const ink = 0x18263d,
  cream = 0xffedc2,
  sun = 0xffb338,
  sea = 0x14666a,
  red = 0xcb4432,
  white = 0xfff9e8;
const sides = [-1, 1];
type Section = [height: number, halfWidth: number, halfDepth: number, z?: number, x?: number];

// A small rigid skeleton per costume. Each joint owns a contiguous range of
// vertices so the same pose rig can stamp many people into the street batch.
function costume(role: Role, second: boolean) {
  const officer = role === 'officer',
    rival = role === 'rival',
    fire = role === 'firefighter',
    medic = role === 'medic',
    mechanic = role === 'mechanic';
  const skin = second ? 0xa85f40 : medic ? 0xc97950 : 0xe89e69,
    hair = second ? 0x271d2a : 0x502e2a;
  const coat = officer
    ? 0x235493
    : rival
      ? second
        ? 0x743456
        : 0xb84030
      : fire
        ? 0xf88a23
        : medic
          ? white
          : 0x2f5972;
  const trim = officer ? 0x61c4eb : rival ? sun : fire ? 0xffe475 : medic ? 0x10a99b : 0xffa328;
  const pants = medic ? sea : fire ? 0x374253 : rival ? 0x363048 : ink;
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [],
    paint = new T.Color();
  const joints: { node: T.Object3D; start: number; end: number }[] = [];
  function joint(parent?: T.Object3D, x = 0, y = 0, z = 0) {
    const node = new T.Object3D();
    node.position.set(x, y, z);
    parent?.add(node);
    joints.push({ node, start: vertices.length, end: vertices.length });
    return node;
  }
  function profile(color: number, rows: Section[], n = 8) {
    const start = vertices.length / 3,
      scale = 1 / cos(PI / n);
    paint.setHex(color);
    for (const [y, w, d, z = 0, x = 0] of rows) {
      const base = vertices.length / 3;
      for (let i = 0; i < n; i++) {
        const a = ((2 * i + 1) * PI) / n;
        vertices.push(x + w * scale * cos(a), y, z + d * scale * sin(a));
        colors.push(paint.r, paint.g, paint.b);
        if (base > start) {
          const p = base + i,
            q = base + ((i + 1) % n);
          indices.push(p - n, p, q, p - n, q, q - n);
        }
      }
    }
    const top = vertices.length / 3 - n;
    for (let i = 1; i < n - 1; i++) indices.push(start, start + i, start + i + 1, top, top + i + 1, top + i);
    joints[joints.length - 1].end = vertices.length;
  }
  function box(c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    profile(
      c,
      [
        [y - h / 2, w / 2, d / 2, z, x],
        [y + h / 2, w / 2, d / 2, z, x],
      ],
      4,
    );
  }
  function cross(x: number, y: number, z: number, size: number) {
    box(sea, x, y, z, size, size, 0.018);
    box(white, x, y, z + 0.013 * Math.sign(z), size * 0.7, size * 0.21, 0.011);
    box(white, x, y, z + 0.014 * Math.sign(z), size * 0.21, size * 0.7, 0.012);
  }
  const hip = joint();
  profile(pants, [
    [-0.084, 0.145, 0.092, 0.01],
    [-0.02, 0.177, 0.117, 0.01],
    [0.085, 0.156, 0.108],
  ]);
  profile(rival ? coat : 0x292737, [
    [0.032, 0.175, 0.119],
    [0.088, 0.169, 0.116],
  ]);
  box(sun, 0, 0.061, -0.122, 0.056, 0.035, 0.01);
  if (!rival)
    for (const s of sides) {
      box(ink, s * 0.159, 0.038, 0.026, 0.075, 0.111, 0.102);
      box(pants, s * 0.161, 0.063, 0.025, 0.079, 0.04, 0.111);
      box(trim, s * 0.162, 0.061, -0.033, 0.029, 0.012, 0.009);
    }
  const body = joint(hip);
  profile(
    coat,
    [
      [0.073, 0.166, 0.117],
      [0.142, 0.184, 0.128],
      [0.244, 0.171, 0.117],
      [0.384, 0.214, 0.142, -0.008],
      [0.446, 0.196, 0.113],
      [0.49, 0.107, 0.086],
    ],
    12,
  );
  profile(skin, [
    [0.45, 0.071, 0.072],
    [0.604, 0.062, 0.064, -0.015],
  ]);
  profile(officer ? ink : trim, [
    [0.454, 0.116, 0.101],
    [0.498, 0.108, 0.096],
    [0.518, 0.086, 0.078],
  ]);
  profile(
    ink,
    [
      [0.083, 0.007, 0.007, -0.12],
      [0.143, 0.007, 0.007, -0.128],
      [0.244, 0.007, 0.007, -0.117],
      [0.384, 0.007, 0.007, -0.15],
      [0.468, 0.007, 0.009, -0.106],
    ],
    4,
  );
  box(sun, 0, 0.361, -0.154, 0.016, 0.033, 0.012);
  if (rival) {
    // Padded hood, drawcords and a split lightning bolt across the back.
    profile(coat, [
      [0.32, 0.061, 0.033, 0.132],
      [0.434, 0.166, 0.089, 0.093],
      [0.506, 0.151, 0.078, 0.073],
    ]);
    profile(
      trim,
      [
        [0.136, 0.009, 0.009, 0.13, -0.065],
        [0.242, 0.059, 0.011, 0.121, 0.015],
        [0.255, 0.057, 0.011, 0.121, 0.021],
      ],
      4,
    );
    profile(
      cream,
      [
        [0.228, 0.05, 0.012, 0.126, -0.02],
        [0.24, 0.054, 0.012, 0.126, -0.018],
        [0.333, 0.008, 0.016, 0.137, 0.056],
      ],
      4,
    );
    for (const s of sides) {
      profile(
        cream,
        [
          [0.303, 0.005, 0.006, -0.138, 0.079 * s],
          [0.38, 0.005, 0.006, -0.148, 0.073 * s],
          [0.47, 0.006, 0.006, -0.102, 0.064 * s],
        ],
        4,
      );
      box(sun, s * 0.079, 0.304, -0.141, 0.012, 0.026, 0.014);
    }
  } else {
    profile(
      trim,
      [
        [0.172, 0.186, 0.131],
        [0.209, 0.18, 0.126],
      ],
      12,
    );
    profile(
      cream,
      [
        [0.18, 0.187, 0.132],
        [0.193, 0.184, 0.13],
      ],
      12,
    );
    for (const s of sides) {
      if (fire || mechanic)
        profile(
          trim,
          [
            [0.21, 0.022, 0.011, -0.114, 0.09 * s],
            [0.38, 0.022, 0.014, -0.141, 0.113 * s],
            [0.468, 0.022, 0.024, -0.081, 0.129 * s],
          ],
          4,
        );
      box(ink, 0.103 * s, 0.441, -0.017, 0.12, 0.032, 0.117);
      box(trim, 0.109 * s, 0.458, -0.024, 0.022, 0.008, 0.099);
    }
    if (medic) {
      cross(-0.095, 0.346, -0.139, 0.081);
      cross(0, 0.33, 0.132, 0.159);
    } else if (officer) {
      profile(
        sun,
        [
          [0.312, 0.008, 0.008, -0.14, -0.092],
          [0.342, 0.033, 0.01, -0.144, -0.092],
          [0.382, 0.033, 0.011, -0.144, -0.092],
        ],
        6,
      );
      box(ink, -0.092, 0.356, -0.156, 0.026, 0.015, 0.007);
      box(ink, 0, 0.337, 0.127, 0.259, 0.111, 0.033);
      for (let i = -2; i <= 2; i++)
        box(i === 0 ? sun : white, i * 0.042, 0.337, 0.148, 0.025, i === 0 ? 0.068 : 0.039, 0.012);
    } else if (fire) {
      // Twin breathing cylinders on a strapped harness.
      box(ink, 0, 0.293, 0.129, 0.251, 0.334, 0.082);
      for (const s of sides) {
        const x = s * 0.061;
        profile(0x9ba9af, [
          [0.139, 0.035, 0.035, 0.185, x],
          [0.166, 0.055, 0.055, 0.185, x],
          [0.405, 0.055, 0.055, 0.185, x],
          [0.432, 0.03, 0.03, 0.185, x],
        ]);
        box(sun, x, 0.442, 0.186, 0.04, 0.034, 0.038);
      }
      for (const y of [0.22, 0.358]) box(ink, 0, y, 0.238, 0.229, 0.031, 0.021);
    } else {
      box(ink, 0, 0.33, 0.128, 0.196, 0.127, 0.025);
      for (const s of sides)
        profile(
          sun,
          [
            [0.283, 0.016, 0.008, 0.143, -s * 0.056],
            [0.378, 0.016, 0.008, 0.143, s * 0.056],
          ],
          4,
        );
      box(0x88422a, -0.149, 0.018, -0.061, 0.111, 0.14, 0.05);
      for (const s of sides) box(s === 1 ? sun : red, -0.147 + s * 0.021, 0.115, -0.062, 0.026, 0.081, 0.029);
    }
    if (officer || fire || medic) {
      box(ink, 0.098, 0.343, -0.147, 0.067, 0.098, 0.046);
      box(ink, 0.12, 0.419, -0.153, 0.009, 0.102, 0.011);
      box(trim, 0.098, 0.373, -0.172, 0.042, 0.012, 0.007);
      for (let i = 0; i < 3; i++) box(0x597281, 0.098, 0.319 + i * 0.012, -0.171, 0.043, 0.006, 0.006);
    }
  }
  const head = joint(body, 0, 0.55, -0.017);
  profile(
    skin,
    [
      [-0.008, 0.055, 0.064, -0.028],
      [0.045, 0.093, 0.092, -0.016],
      [0.112, 0.114, 0.112],
      [0.196, 0.104, 0.102, 0.005],
      [0.226, 0.072, 0.072],
    ],
    12,
  );
  profile(hair, [
    [0.058, 0.089, 0.053, 0.058],
    [0.16, 0.119, 0.094, 0.029],
    [0.216, 0.109, 0.108, 0.006],
    [0.244, 0.076, 0.073],
  ]);
  profile(
    skin,
    [
      [0.061, 0.019, 0.014, -0.113],
      [0.076, 0.019, 0.022, -0.115],
      [0.105, 0.01, 0.008, -0.107],
    ],
    6,
  );
  box(0x723430, 0, 0.037, -0.108, 0.047, 0.006, 0.007);
  for (const s of sides) {
    box(skin, 0.111 * s, 0.079, 0.008, 0.031, 0.054, 0.04);
    box(hair, 0.108 * s, 0.139, -0.026, 0.021, 0.071, 0.058);
    box(hair, s * 0.046, 0.093, -0.111, 0.017, 0.029, 0.009);
    box(white, s * 0.044, 0.099, -0.117, 0.006, 0.007, 0.004);
    profile(
      hair,
      [
        [0.119, 0.025, 0.006, -0.111, 0.044 * s],
        [0.131, 0.026, 0.006, -0.11, 0.051 * s],
      ],
      4,
    );
    if (rival || medic) box(sun, s * 0.121, 0.051, 0.001, 0.015, 0.019, 0.017);
  }
  if (fire) {
    profile(
      red,
      [
        [0.141, 0.161, 0.179, 0.01],
        [0.163, 0.159, 0.176, 0.01],
        [0.177, 0.137, 0.147],
        [0.248, 0.119, 0.132],
        [0.29, 0.068, 0.072],
      ],
      12,
    );
    box(red, 0, 0.273, 0, 0.04, 0.052, 0.183);
    box(ink, 0, 0.208, -0.144, 0.082, 0.079, 0.024);
    box(sun, 0, 0.21, -0.158, 0.049, 0.05, 0.012);
    profile(
      trim,
      [
        [0.175, 0.142, 0.15],
        [0.196, 0.138, 0.15],
      ],
      12,
    );
  } else if (officer || mechanic) {
    profile(
      officer ? ink : trim,
      [
        [0.152, 0.125, 0.13],
        [0.195, 0.135, 0.137],
        [0.241, officer ? 0.151 : 0.111, 0.126, -0.01],
        [0.26, 0.094, 0.093, -0.01],
      ],
      12,
    );
    profile(ink, [
      [0.14, 0.094, 0.066, -0.123],
      [0.159, 0.11, 0.076, -0.115],
    ]);
    profile(
      officer ? trim : ink,
      [
        [0.161, 0.131, 0.135],
        [0.181, 0.134, 0.137],
      ],
      12,
    );
    box(sun, 0, 0.209, -0.141, 0.045, 0.048, 0.014);
    box(ink, 0, 0.21, -0.151, 0.022, 0.01, 0.008);
  } else if (medic) {
    profile(hair, [
      [0.113, 0.062, 0.057, 0.135],
      [0.187, 0.082, 0.074, 0.136],
      [0.244, 0.053, 0.042, 0.132],
    ]);
    profile(
      sea,
      [
        [0.151, 0.119, 0.124],
        [0.179, 0.124, 0.128],
      ],
      12,
    );
  } else {
    profile(
      second ? ink : 0x633141,
      [
        [0.154, 0.126, 0.134],
        [0.226, 0.135, 0.14],
        [0.282, 0.092, 0.089],
        [0.301, 0.05, 0.052],
      ],
      12,
    );
    profile(
      trim,
      [
        [0.145, 0.132, 0.14],
        [0.19, 0.137, 0.145],
      ],
      12,
    );
    box(cream, 0.055, 0.17, -0.139, 0.039, 0.035, 0.024);
  }
  const limbs = sides.map((s) => {
    const thigh = joint(hip, s * 0.095);
    profile(pants, [
      [-0.458, 0.063, 0.067],
      [-0.37, 0.073, 0.074],
      [-0.143, 0.09, 0.099],
      [0.035, 0.078, 0.085],
    ]);
    if (!rival) {
      box(pants, 0.075 * s, -0.206, 0.002, 0.047, 0.134, 0.127);
      box(ink, 0.085 * s, -0.164, 0.002, 0.035, 0.046, 0.136);
    }
    const shin = joint(thigh, 0, -0.42);
    profile(pants, [
      [-0.393, 0.057, 0.057],
      [-0.225, 0.067, 0.074, 0.012],
      [-0.117, 0.073, 0.079, 0.008],
      [0.029, 0.067, 0.069],
    ]);
    profile(fire || medic ? trim : ink, [
      [-0.332, 0.067, 0.071],
      [-0.281, 0.071, 0.077, 0.005],
    ]);
    const shoe = joint(shin, 0, -0.42);
    profile(rival ? white : 0x101c2d, [
      [-0.09, 0.074, 0.132, -0.051],
      [-0.062, 0.077, 0.137, -0.051],
    ]);
    profile(rival ? coat : ink, [
      [-0.063, 0.075, 0.131, -0.05],
      [-0.018, 0.071, 0.124, -0.047],
      [0.021, 0.064, 0.081, -0.01],
      [0.066, 0.063, 0.069],
    ]);
    box(trim, 0, -0.009, -0.143, 0.086, 0.013, 0.021);
    const arm = joint(body, s * 0.213, 0.416);
    profile(coat, [
      [-0.327, 0.056, 0.063],
      [-0.187, 0.067, 0.075],
      [-0.026, 0.079, 0.085],
      [0.031, 0.064, 0.066],
      [0.049, 0.043, 0.04],
    ]);
    profile(trim, [
      [-0.183, 0.071, 0.079],
      [-0.144, 0.074, 0.081],
    ]);
    if (officer || medic) {
      box(ink, s * 0.072, -0.084, 0, 0.022, 0.074, 0.079);
      box(officer ? sun : trim, s * 0.086, -0.083, 0, 0.009, 0.041, 0.048);
    }
    const fore = joint(arm, 0, -0.297);
    profile(mechanic ? skin : coat, [
      [-0.257, 0.044, 0.048],
      [-0.114, 0.06, 0.065],
      [-0.033, 0.062, 0.069],
      [0.028, 0.054, 0.057],
    ]);
    profile(rival ? cream : trim, [
      [-0.259, 0.049, 0.053],
      [-0.214, 0.055, 0.058],
    ]);
    const glove = medic ? 0x309ea8 : fire || mechanic ? ink : skin;
    profile(glove, [
      [-0.374, 0.038, 0.039],
      [-0.343, 0.054, 0.062],
      [-0.282, 0.051, 0.058],
      [-0.24, 0.039, 0.044],
    ]);
    box(glove, -s * 0.044, -0.306, -0.029, 0.039, 0.06, 0.046);
    return { s, arm, fore, thigh, shin, shoe, z: 0, y: 0, roll: 0 };
  });
  function pose(p: Fighter, t: number) {
    const fall = smoothstep(p.fall, 0, 1),
      up = 1 - fall,
      buckle = sin(PI * fall);
    const stun = smoothstep(p.stun, 0, 0.18) * up,
      hit = smoothstep(p.flash, 0, 0.13) * up;
    const strike = clamp(p.strike, 0, 1) * up * (1 - stun),
      guard = Number(p.guard) * up * (1 - stun);
    const ready = Math.max(guard, strike, rival ? 0.82 * up * (1 - stun) : 0);
    const speed = Math.abs(p.speed),
      run = smoothstep(speed, 1.9, 4.8),
      move = smoothstep(speed, 0, 0.75) * up;
    const cycle = 1.5,
      phase = (((p.stride / cycle) % 1) + 1) % 1,
      wave = cos(2 * PI * phase) * move;
    const breath = sin(t * 2.82) * up,
      stance = 0.53 - 0.19 * run;
    let height = 0.912 - 0.052 * run * move - 0.059 * ready - 0.099 * stun - 0.18 * buckle;
    // Hold the sole stationary during contact. Solve both legs against the
    // same hip height, lowering it at long steps before bending either knee.
    for (const leg of limbs) {
      const u = (phase + (leg.s > 0 ? 0.5 : 0)) % 1,
        swing = clamp((u - stance) / (1 - stance), 0, 1);
      const travel = u < stance ? u - stance / 2 : stance * (0.5 - smoothstep(swing, 0, 1));
      const z = cycle * move * travel + leg.s * (0.159 * ready * (1 - move) + 0.057 * stun);
      const lift = sin(PI * swing) * move;
      leg.z = z;
      leg.y = 0.09 + lift * (0.13 + 0.17 * run);
      leg.roll = -lift * (0.39 + 0.34 * run) * (1 - swing);
      height = Math.min(height, leg.y + Math.sqrt(0.839 ** 2 - z * z));
    }
    hip.position.set(p.x, 0, p.z);
    hip.rotation.set((fall * PI) / 2, -p.yaw, 0, 'YXZ');
    body.position.y = 0.004 * breath;
    const lean =
      (-0.035 - 0.16 * run * move - 0.095 * ready - 0.19 * strike - 0.34 * stun + 0.23 * hit) * up -
      0.24 * buckle;
    const twist = -0.12 * wave + 0.36 * strike - 0.18 * guard * (1 - strike) + 0.23 * hit;
    body.rotation.set(lean, twist, 0.027 * move * sin(2 * PI * phase) + 0.135 * stun - 0.11 * hit);
    head.rotation.set(
      -lean * 0.71 - 0.165 * stun + 0.18 * hit + 0.02 * breath - 0.11 * fall,
      -0.81 * twist + 0.12 * sin(0.96 * t) * (up - move) + 0.29 * fall,
      0.08 * stun,
    );
    for (const { s, arm, fore, thigh, shin, shoe, z, y, roll } of limbs) {
      const down = height - y,
        bend = acos(clamp(hypot(down, z) / 0.84, 0, 1));
      const rest = s > 0 ? 0.39 : 0.096;
      const heelDrop = fire ? 0.19 : medic ? 0.13 : rival ? 0.101 : 0.08;
      thigh.rotation.set(
        lerp(atan2(-z, down) + bend, rest - heelDrop, fall),
        0,
        s * (0.058 * ready + 0.13 * fall),
      );
      shin.rotation.x = lerp(-2 * bend, -2 * rest, fall);
      shoe.rotation.set(roll - thigh.rotation.x - shin.rotation.x - 0.18 * fall, -s * 0.085, -thigh.rotation.z);
      // Let the arms settle beside the torso, allowing for the thickness of the pack.
      const restArm = -0.19 - (heelDrop - 0.08) * 1.4 + 0.024 * s;
      const pump = s * wave,
        jab = s > 0 ? strike : 0;
      const walk = -0.125 + (0.46 + 0.33 * run) * pump - 0.32 * run * move;
      const lift = lerp(walk, 0.81 + 0.43 * guard, ready) + 0.31 * stun;
      const elbow =
        lerp(0.24 + (0.27 + 0.88 * run) * move + 0.09 * pump, 1.82 - 0.09 * guard, ready) + 0.29 * stun;
      arm.rotation.set(
        lerp(lerp(lift, 1.89, jab), restArm, fall) + 0.36 * buckle,
        lerp(0.08 * s * ready, -0.075, jab),
        s * (0.116 + 0.022 * breath + 0.12 * stun + 0.49 * fall + 0.31 * buckle) * (1 - jab),
        'YXZ',
      );
      fore.rotation.set(
        lerp(lerp(elbow, 0.086, jab), 0.19, fall),
        s * 0.14 * ready * (1 - jab),
        -s * (0.25 * ready + 0.016 * guard) * (1 - jab),
        'YXZ',
      );
    }
    hip.updateMatrixWorld(true);
  }
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return {
    joints,
    pose,
    vertices: new Float32Array(vertices),
    normals: geometry.getAttribute('normal').array,
    colors: new Float32Array(colors),
    indices,
  };
}

export function peopleArt(scene: T.Scene) {
  const roles: Role[] = ['officer', 'rival', 'medic', 'firefighter', 'mechanic'];
  const models = roles.map((role) => [costume(role, false), costume(role, true)]);
  const capacity = 30;
  const floats = capacity * Math.max(...models.flat().map((m) => m.vertices.length));
  const count = capacity * Math.max(...models.flat().map((m) => m.indices.length));
  const position = new T.BufferAttribute(new Float32Array(floats), 3).setUsage(T.DynamicDrawUsage);
  const normal = new T.BufferAttribute(new Float32Array(floats), 3).setUsage(T.DynamicDrawUsage);
  const color = new T.BufferAttribute(new Float32Array(floats), 3).setUsage(T.DynamicDrawUsage);
  const index = new T.BufferAttribute(new Uint32Array(count), 1).setUsage(T.DynamicDrawUsage);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', position);
  geo.setAttribute('normal', normal);
  geo.setAttribute('color', color);
  geo.setIndex(index);
  const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  mesh.name = 'Porto Lume • street crews';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.visible = false;
  mesh.frustumCulled = false;
  scene.add(mesh);
  const identity = new WeakMap<Fighter, number>();
  let serial = 0;
  const previous = new Int32Array(capacity).fill(-1);
  function upload(attr: T.BufferAttribute, length: number) {
    attr.clearUpdateRanges();
    attr.addUpdateRange(0, length);
    attr.needsUpdate = true;
  }
  return (people: readonly Fighter[], eye: Spot, t: number) => {
    let offset = 0,
      cursor = 0,
      used = 0,
      changed = false;
    const pos = position.array,
      norm = normal.array;
    for (const p of people) {
      if (used === capacity) break;
      if ((p.x - eye.x) ** 2 + (p.z - eye.z) ** 2 > 85 ** 2) continue;
      let id = identity.get(p);
      if (id === undefined) {
        id = serial++;
        identity.set(p, id);
      }
      const role = roles.indexOf(p.role),
        variant = id % 2,
        model = models[role][variant];
      const flash = p.flash > 0,
        key = role * 4 + 2 * variant + Number(flash);
      changed ||= previous[used] !== key;
      previous[used++] = key;
      if (changed) {
        for (let i = 0; i < model.indices.length; i++) index.array[cursor + i] = model.indices[i] + offset / 3;
        color.array.set(model.colors, offset);
        if (flash)
          for (let i = 0; i < model.colors.length; i++)
            color.array[offset + i] = 0.66 * model.colors[i] + (i % 3 === 0 ? 0.34 : 0.17);
      }
      model.pose(p, t + id * 1.73);
      const v = model.vertices,
        n = model.normals;
      let floor = Infinity;
      for (const part of model.joints) {
        const m = part.node.matrixWorld.elements;
        for (let i = part.start; i < part.end; i += 3) {
          const j = offset + i,
            x = v[i],
            y = v[i + 1],
            z = v[i + 2],
            nx = n[i],
            ny = n[i + 1],
            nz = n[i + 2];
          pos[j] = m[0] * x + m[4] * y + m[8] * z + m[12];
          pos[j + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
          pos[j + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
          floor = Math.min(floor, pos[j + 1]);
          norm[j] = m[0] * nx + m[4] * ny + m[8] * nz;
          norm[j + 1] = m[1] * nx + m[5] * ny + m[9] * nz;
          norm[j + 2] = m[2] * nx + m[6] * ny + m[10] * nz;
        }
      }
      // The support point shifts from heels to back during a fall and reverses
      // on recovery. Use the actual costume, including helmet and equipment.
      for (let j = offset + 1; j < offset + v.length; j += 3) pos[j] += p.y - floor;
      cursor += model.indices.length;
      offset += v.length;
    }
    if (used < capacity) previous[used] = -1;
    mesh.visible = used > 0;
    geo.setDrawRange(0, cursor);
    if (!used) return;
    upload(position, offset);
    upload(normal, offset);
    if (changed) {
      upload(index, cursor);
      upload(color, offset);
    }
  };
}
