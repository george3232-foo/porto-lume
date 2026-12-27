import * as T from 'three';
import type { Gear } from './responseTypes';
import type { PartFactory } from './hero';

// +Y up, -Z down the sight line. The common pivot sits inside the right mitt.
export function equipment(parent: T.Group, part: PartFactory, mat: T.Material) {
  const ink = 0x182e43,
    steel = 0x50687a,
    brass = 0xffb338,
    ivory = 0xffedc2,
    ember = 0xe45536,
    lagoon = 0x158686,
    ice = 0x78fffa;
  const grip = new T.Group();
  parent.add(grip);
  const stick = part(grip, mat, 'Molo • signal baton');
  stick.loft(
    ink,
    [
      [-0.112, 0.021, 0.021],
      [-0.097, 0.028, 0.028],
      [0.096, 0.026, 0.026],
      [0.116, 0.037, 0.037],
      [0.376, 0.032, 0.032],
      [0.404, 0.025, 0.025],
    ],
    8,
  );
  for (const y of [-0.094, 0.085, 0.12, 0.32, 0.365]) {
    const r = y < 0.1 ? 0.03 : 0.038;
    stick.loft(
      y === 0.32 ? ivory : brass,
      [
        [y, r, r],
        [y + 0.014, r, r],
      ],
      8,
    );
  }
  stick.loft(
    ember,
    [
      [0.135, 0.039, 0.039],
      [0.306, 0.036, 0.036],
    ],
    8,
  );
  stick.loft(
    steel,
    [
      [0.055, 0.056, 0.056],
      [0.073, 0.056, 0.056],
    ],
    8,
  );
  for (const side of [-1, 1]) stick.box(ivory, 0.036 * side, 0.22, 0, 0.008, 0.13, 0.013);

  const lengths = { sidearm: 0.196, pulse: 0.23, scatter: 0.49, carbine: 0.54 };
  function launcher(kind: keyof typeof lengths) {
    const pulse = kind === 'pulse',
      twin = kind === 'scatter',
      long = kind === 'carbine',
      color = pulse ? lagoon : twin ? ember : long ? 0x245679 : brass,
      trim = pulse ? ice : ivory,
      end = lengths[kind];
    const { box, loft, finish } = part(
      grip,
      mat,
      {
        pulse: 'Medusa • arc forks',
        sidearm: 'Ape • compact',
        scatter: 'Levante • double',
        carbine: 'Sirena • long',
      }[kind],
    );
    loft(
      ink,
      [
        [-0.096, 0.027, 0.034, 0.024],
        [0.055, 0.027, 0.035, -0.006],
        [0.08, 0.026, 0.034, -0.01],
      ],
      6,
    );
    box(color, 0, -0.091, 0.025, 0.059, 0.024, 0.082);
    box(ink, 0, 0.066, -0.064, 0.067, 0.045, 0.227);
    // Bevel the painted casing; the aft gauge and sight dots face the eye camera.
    const depth = twin ? 0.2 : long ? 0.26 : pulse ? 0.147 : 0.235;
    loft(
      color,
      [
        [0.077, 0.039, depth / 2, 0.056 - depth / 2],
        [0.122, 0.039, depth / 2, 0.056 - depth / 2],
        [0.136, 0.028, depth / 2 - 0.008, 0.056 - depth / 2],
      ],
      4,
    );
    box(steel, 0, 0.104, 0.057, 0.052, 0.041, 0.007);
    box(ink, 0, 0.104, 0.062, 0.043, 0.025, 0.005);
    box(pulse ? ice : brass, 0, 0.104, 0.066, 0.028, 0.008, 0.004);
    for (const s of [-1, 1]) {
      box(ink, s * 0.021, 0.14, 0.027, 0.017, 0.022, 0.026);
      box(trim, s * 0.021, 0.142, 0.041, 0.008, 0.007, 0.003);
      for (let k = 0; k < 3; k++) box(ink, s * 0.04, 0.103, 0.032 - 0.014 * k, 0.004, 0.03, 0.006);
      box(trim, s * 0.04, 0.093, -0.069, 0.004, 0.009, 0.08);
    }
    if (pulse) {
      for (const s of [-1, 1]) {
        box(ink, 0.039 * s, 0.09, -0.148, 0.04, 0.07, 0.15);
        box(lagoon, 0.039 * s, 0.09, -0.195, 0.047, 0.075, 0.055);
        box(ice, 0.039 * s, 0.092, -0.222, 0.029, 0.049, 0.016);
        for (let k = 0; k < 3; k++) box(ice, 0.039 * s, 0.126, -0.105 - k * 0.022, 0.035, 0.009, 0.012);
      }
      box(steel, 0, 0.065, -0.142, 0.052, 0.03, 0.103);
    } else {
      for (const x of twin ? [-0.032, 0.032] : [0]) {
        const d = end - depth + 0.068;
        box(ink, x, 0.101, -end + d / 2, 0.052, 0.052, d);
        box(steel, x, 0.101, -end + 0.033, 0.06, 0.059, 0.052);
        box(brass, x, 0.101, -end + 0.022, 0.061, 0.061, 0.009);
      }
      box(ember, 0, 0.14, -end + 0.038, 0.012, 0.023, 0.016);
    }
    if (long || twin) {
      box(ink, 0, 0.035, -0.247, 0.077, 0.056, 0.196);
      box(twin ? 0xa54b31 : steel, 0, 0.066, -0.261, 0.089, 0.057, 0.184);
      for (let i = 0; i < 6; i++) box(twin ? brass : ink, 0, 0.062, -0.193 - i * 0.027, 0.094, 0.056, 0.01);
      box(ink, 0, 0.069, 0.14, 0.057, 0.061, 0.18);
      box(color, 0, 0.048, 0.229, 0.065, 0.108, 0.058);
      box(steel, 0, 0.041, 0.26, 0.07, 0.125, 0.018);
      if (long) {
        loft(
          steel,
          [
            [-0.127, 0.031, 0.037, -0.161],
            [-0.068, 0.031, 0.037, -0.14],
            [0.056, 0.031, 0.037, -0.125],
          ],
          4,
        );
        box(brass, 0, -0.108, -0.155, 0.067, 0.012, 0.077);
        box(ink, 0, 0.148, -0.094, 0.058, 0.025, 0.121);
        for (const s of [-1, 1]) box(steel, s * 0.027, 0.177, -0.07, 0.012, 0.05, 0.042);
        box(ink, 0, 0.205, -0.07, 0.064, 0.012, 0.042);
        box(brass, 0, 0.167, -0.091, 0.009, 0.016, 0.009);
      }
    }
    return finish();
  }
  const models = {
    baton: stick.finish(),
    pulse: launcher('pulse'),
    sidearm: launcher('sidearm'),
    scatter: launcher('scatter'),
    carbine: launcher('carbine'),
  };
  const spark = part(grip, new T.MeshBasicMaterial({ vertexColors: true }), 'Sun glint');
  spark.oval(ivory, 0, 0, 0, 0.035, 0.035, 0.072, 6);
  spark.oval(brass, 0, 0, 0, 0.078, 0.012, 0.019, 6);
  spark.oval(brass, 0, 0, 0, 0.012, 0.079, 0.019, 6);
  const flash = spark.finish();
  flash.castShadow = flash.receiveShadow = false;
  let active: T.Mesh | undefined;
  for (const mesh of Object.values(models)) mesh.visible = false;
  function select(gear: Gear, attack: number, first: boolean) {
    if (active) active.visible = false;
    active = gear === 'hands' ? undefined : models[gear];
    grip.visible = !!active;
    if (active) {
      active.visible = true;
      active.castShadow = active.receiveShadow = !first;
    }
    flash.visible = false;
    if (gear !== 'hands' && gear !== 'baton' && attack >= 0 && attack < 0.3) {
      flash.visible = true;
      flash.position.set(0, 0.1, -lengths[gear] - 0.047);
      flash.rotation.z = 0.4 + attack * 3;
      flash.scale.setScalar(1 - attack / 0.3);
    }
  }
  return { grip, select };
}
