import { postcards } from './postcards';
import * as T from 'three';
import { Masonry } from './cityMesh';
import type { Spot, Target } from './layout';
import { clamp, type StreetsWorld } from './spatial';
import { locations, venues, type Venue } from './venues';
import { bakery, pizza, books } from './foodShops';
import { bank, tailor, villa } from './cityRooms';
import { attendant, loadingClerk } from './staff';

export interface Room {
  m: Masonry;
  solid(x: number, y: number, z: number, width: number, height: number, depth: number, color: number): void;
  block(x: number, y: number, z: number, width: number, height: number, depth: number): void;
  sign(
    text: string,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    bg: number,
    fg: number,
    side?: number,
  ): void;
  plant(x: number, y: number, z: number, scale: number): void;
}
const furnish = { bakery, pizza, books, bank, tailor, villa };
const cream = 0xffecbf,
  brass = 0xf8b952,
  ink = 0x17354b;
const colors: Record<Venue, number[]> = {
  bakery: [0xffdeb0, 0xd6804f, 0xb36d44],
  pizza: [0xffdca6, 0xad4c39, 0xf2c585],
  tailor: [0xf6d9b4, 0x966946, 0xb57c51],
  bank: [0xe2e3d9, 0xe5c794, 0xf7e6c6],
  books: [0xffe5b8, 0xb37743, 0xc78e53],
  villa: [0xf6dfc1, 0xe1a966, 0xffe4a9],
};
// Interpolate soft contact shadows across each tile. Only the furniture
// footprints in this room are needed, once, before uploading its floor.
function shadeFloor(mesh: T.Mesh, footprints: { x: number; z: number; w: number; d: number }[]) {
  const p = mesh.geometry.getAttribute('position'),
    c = mesh.geometry.getAttribute('color');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    if (Math.abs(p.getY(i) - 0.16) > 0.001 || z > -0.26) continue;
    let gap = Math.min(4.38 - Math.abs(x), 9.18 + z, Math.abs(x) > 1 ? -0.26 - z : 4);
    for (const b of footprints) {
      const dx = Math.max(0, Math.abs(x - b.x) - b.w / 2),
        dz = Math.max(0, Math.abs(z - b.z) - b.d / 2);
      gap = Math.min(gap, Math.sqrt(dx * dx + dz * dz));
    }
    const k = 1 - 0.59 * Math.exp(-4.3 * gap);
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * (0.16 + 0.84 * k));
  }
}
function decorate(m: Masonry, id: Venue) {
  const [wall, tile, alt] = colors[id],
    { color } = locations[id];
  // The floor substrate steps up 40 mm from the paving. Coloured inlay
  // replaces individual tiles. The outer shell supplies jambs and lintel.
  m.box(0, 0.12, -4.72, 8.76, 0.039, 8.92, ink);
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 12; j++) {
      const stripe = (i === 1 || i === 10 || j === 1 || j === 10) && i * j !== 0 && i < 11 && j < 11;
      const col = stripe
        ? (i + j) % 2 === 0
          ? color
          : cream
        : (i + (id === 'books' || id === 'tailor' ? 0 : j)) % 2 === 0
          ? tile
          : alt;
      const dx = 0.726 / 4,
        dz = (8.92 / 12 - 0.004) / 4;
      for (let u = 0; u < 4; u++)
        for (let v = 0; v < 4; v++)
          m.deck(
            (i - 5.5) * 0.73 + (u - 1.5) * dx,
            0.16,
            -4.72 + ((j - 5.5) * 8.92) / 12 + (v - 1.5) * dz,
            dx,
            dz,
            col,
          );
    }
  m.box(0, 0.12, -0.13, 1.72, 0.04, 0.26, 0xd2b275);
  m.deck(0, 0.163, -1, 1.94, 0.84, color);
  for (const s of [-1, 1]) {
    m.deck(0, 0.165, -1 + s * 0.31, 1.83, 0.018, brass);
    m.deck(s * 0.88, 0.165, -1, 0.018, 0.61, brass);
  }
  m.box(0, 3.13, -4.72, 8.76, 0.015, 8.92, 0xffeed5);
  for (let side = 0; side < 4; side++) {
    m.frame([0, -4.39, 0, 4.39][side], [-9.19, -4.72, -0.25, -4.72][side], side);
    const width = side % 2 ? 8.96 : 8.76;
    const fronts = side === 2 ? [-1, 1] : [0];
    for (const s of fronts) {
      const span = s ? 3.52 : width,
        u = s * 2.62;
      m.box(u, 0.16, 0, span, 2.97, 0.02, wall);
      m.box(u, 0.16, 0.017, span, 0.107, 0.015, color);
      m.box(u, 0.267, 0.016, span, 0.016, 0.013, brass);
    }
    if (side === 2) m.box(0, 2.74, 0, 1.72, 0.39, 0.02, wall);
    m.box(0, 3.025, 0.044, width, 0.105, 0.08, color);
    m.box(0, 3.01, 0.042, width, 0.02, 0.064, brass);
  }
  m.frame();
  // Door track is proud of the wall, with daylight visible between the rails.
  m.box(0, 2.718, -0.36, 3.78, 0.09, 0.19, ink);
  m.box(0, 2.746, -0.457, 3.62, 0.026, 0.016, brass);
  for (const s of [-1, 1]) m.box(s * 0.925, 0.16, 0.096, 0.13, 2.55, 0.012, color);
  m.box(0, 2.704, 0.044, 1.98, 0.087, 0.088, brass);
}
function plant(m: Masonry, x: number, y: number, z: number, s: number) {
  m.ring(x, y, z, 0.142 * s, 0.35 * s, 0.197 * s, 0xae593c);
  m.ring(x, y + 0.31 * s, z, 0.211 * s, 0.065 * s, 0.211 * s, 0xe49960);
  m.ring(x, y + 0.375 * s, z, 0.18 * s, 0.005 * s, 0.18 * s, 0x6e4133);
  for (let k = 0; k < 11; k++) {
    const a = k * 2.4,
      dx = Math.sin(a) * s,
      dz = Math.cos(a) * s,
      reach = 0.15 + (k % 3) * 0.055;
    const bottom: [number, number, number] = [x, y + 0.38 * s, z];
    const tip: [number, number, number] = [x + dx * reach, y + s * (0.81 + 0.09 * (k % 4)), z + dz * reach];
    for (const side of [-1, 1]) {
      const edge: [number, number, number] = [
        x + dx * reach * 0.44 + dz * side * 0.074,
        y + 0.64 * s,
        z + dz * reach * 0.44 - dx * side * 0.074,
      ];
      m.face(0x4a8c52, bottom, edge, tip);
      m.face(0x2e6e51, tip, edge, bottom);
    }
  }
}
function doorLeaf(m: Masonry, color: number, side: number) {
  for (const s of [-1, 1]) m.box(s * 0.397, 0.164, 0, 0.064, 2.54, 0.064, color);
  m.box(0, 0.164, 0, 0.73, 0.52, 0.051, color);
  for (const h of [0.684, 2.33, 2.643]) m.box(0, h, 0, 0.73, 0.06, 0.06, color);
  for (const s of [-1, 1]) {
    m.box(0, 0.265, s * 0.027, 0.62, 0.33, 0.012, ink);
    m.box(0, 0.29, s * 0.036, 0.57, 0.28, 0.007, color);
    m.box(-side * 0.383, 0.985, s * 0.061, 0.037, 0.49, 0.045, brass);
  }
  m.box(0, 0.75, 0, 0.73, 0.025, 0.05, brass);
  m.box(0, 1.458, 0, 0.73, 0.044, 0.044, color);
  m.box(0, 2.39, 0, 0.03, 0.253, 0.05, color);
}
const cssColor = (c: number) => '#' + c.toString(16).padStart(6, '0');
function boards(m: Masonry) {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 1024;
  const c = sheet.getContext('2d')!;
  postcards(c);
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new T.MeshBasicMaterial({ map });
  let tile = 0;
  const sign: Room['sign'] = (text, x, y, z, width, height, bg, fg, side = 0) => {
    if (tile >= 36) throw new Error('Venue sign sheet is full');
    const i = (tile % 4) * 256,
      j = Math.floor(tile++ / 4) * 84;
    c.fillStyle = cssColor(bg);
    c.fillRect(i, j, 256, 84);
    c.strokeStyle = c.fillStyle = cssColor(fg);
    c.lineWidth = 2;
    c.strokeRect(i + 8, j + 8, 240, 68);
    c.save();
    c.translate(i + 128, j + 43);
    c.scale((3.27 * height) / width, 1);
    c.font = '700 47px Outfit, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, 0, 0, (221 * width) / (3.27 * height));
    c.restore();
    m.frame(x, z, side);
    m.panel(0, y, 0, width, height, 0xffffff, [i + 3, j + 3, i + 253, j + 81]);
    m.frame();
  };
  return { sign, mat };
}
export function buildRooms(w: StreetsWorld) {
  const m = new Masonry(),
    signs = new Masonry(),
    { sign, mat: paint } = boards(signs);
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  // A diffuse fill represents the pendant lighting. Share one shader across
  // all six buildings, with no shadow maps or per-product light lists.
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.48;',
    );
  };
  const rooms = venues.map((id, i) => {
    const { x, z, color, name, host } = locations[id],
      root = new T.Group();
    root.name = name;
    root.position.set(x, 0, z);
    w.scene.add(root);
    const feet: { x: number; z: number; w: number; d: number }[] = [];
    const block: Room['block'] = (a, y, b, width, height, depth) => {
      if (y <= 0.161) feet.push({ x: a, z: b, w: width, d: depth });
      w.box(x + a, z + b, width, depth, y, y + height);
    };
    const r: Room = {
      m,
      sign,
      block,
      solid(a, y, b, width, height, depth, col) {
        m.box(a, y, b, width, height, depth, col);
        block(a, y, b, width, height, depth);
      },
      plant: (a, y, b, scale) => plant(m, a, y, b, scale),
    };
    decorate(m, id);
    w.floor(x, z - 4.72, 8.76, 8.92, 0.16);
    w.floor(x, z - 0.125, 1.72, 0.27, 0.16);
    w.vehicleStop(x, z, 1.82);
    const lining = m.mesh(mat);
    lining.name = 'Floor and walls';
    root.add(lining);
    furnish[id](r);
    shadeFloor(lining, feet);
    m.frame();
    const furniture = m.mesh(mat);
    furniture.name = 'Furnishings';
    root.add(furniture);
    // An enamel plaque and amber lamp identify a working entrance from the street.
    const edge = id === 'bakery' ? -1 : 1;
    m.box(edge * 1.19, 1.52, 0.143, 0.5, 0.39, 0.089, ink);
    sign(id === 'villa' ? 'CASA' : 'OPEN', edge * 1.19, 1.57, 0.19, 0.462, 0.29, color, cream);
    m.box(edge * 1.19, 1.918, 0.143, 0.325, 0.055, 0.092, brass);
    for (const s of [-1, 1]) {
      const n = (i + (s > 0 ? 3 : 0)) % 6,
        u = n * 170;
      m.box(s * 3.05, 1.17, -0.298, 0.98, 1.36, 0.076, ink);
      m.box(s * 3.05, 1.193, -0.339, 0.932, 1.314, 0.01, brass);
      signs.frame(s * 3.05, -0.346, 2);
      signs.panel(0, 1.213, 0, 0.888, 1.274, 0xffffff, [u + 5, 775, u + 165, 1015]);
    }
    signs.frame();
    const frames = m.mesh(mat);
    frames.name = 'Entry';
    const lettering = signs.mesh(paint);
    lettering.name = 'Enamel';
    root.add(frames, lettering);
    const staff = host ? attendant(m, mat, i, color) : null;
    if (staff) {
      staff.pivot.name = host;
      root.add(staff.pivot);
      block(0, 0.16, -7.36, 0.59, 1.78, 0.47);
    }
    const leaves = [-1, 1].map((s) => {
      doorLeaf(m, color, s);
      const leaf = m.mesh(mat);
      leaf.name = 'Door';
      root.add(leaf);
      const shift = w.slider(x + s * 0.43, z - 0.36, 0.858, s * 0.932);
      return (amount: number) => {
        shift(amount);
        leaf.position.set(s * (0.43 + 0.932 * amount), 0, -0.36);
      };
    });
    let open = 0;
    const slide = (value: number) => {
      open = value;
      for (const place of leaves) place(value);
    };
    slide(0);
    return {
      id,
      root,
      slide,
      approach(p: Target, dt: number) {
        const nearby =
          !p.car && p.y < 2.5 && Math.abs(p.x - x) < 3.35 && Math.abs(p.z - z + 0.36) < (open ? 4.85 : 4.05);
        const value = clamp(open + (nearby ? 4 : -2.3) * dt);
        if (value !== open) slide(value);
      },
      draw(p: Spot, t: number) {
        root.visible = Math.abs(p.x - x) < 64 && Math.abs(p.z - z) < 64;
        if (root.visible) staff?.watch(p.x - x, p.z - z, t);
      },
    };
  });
  w.approach = (p, dt) => {
    for (const room of rooms) room.approach(p, dt);
  };
  return {
    rooms,
    loading: loadingClerk(w, m, mat),
    draw(p: Spot, t: number) {
      for (const room of rooms) room.draw(p, t);
    },
  };
}
