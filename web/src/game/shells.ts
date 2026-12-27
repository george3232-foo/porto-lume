import type { Masonry } from './cityMesh';

// The draw and collision callbacks share a +Z-facing lot frame. Casa Limone's
// shop is offset from the centre of the upstairs flat.
export function shell(
  m: Pick<Masonry, 'box'>,
  solid: (x: number, z: number, width: number, depth: number, top: number, lo: number) => void,
  x: number,
  z: number,
  width: number,
  depth: number,
  top: number,
  color: number,
  offset = 0,
) {
  const door = x + offset,
    front = z + depth / 2;
  function wall(left: number, right: number, back: number, face: number, lo = 0.12, hi = 3.15, paint = color) {
    const u = door + (left + right) / 2,
      v = front + (back + face) / 2;
    m.box(u, lo, v, right - left, hi - lo, face - back, paint);
    solid(u, v, right - left, face - back, hi, lo);
  }
  const left = -width / 2 - offset,
    right = width / 2 - offset;
  wall(left, right, -depth, 0, 3.15, top);
  wall(left, right, -depth, -9.2);
  wall(left, -4.4, -9.2, 0);
  wall(4.4, right, -9.2, 0);
  // Limestone reveals wrap the front edge, with no threshold across the opening.
  const stone = 0xffedc2;
  wall(-4.4, -1.02, -0.24, 0);
  wall(1.02, 4.4, -0.24, 0);
  wall(-1.02, -0.86, -0.24, 0.09, 0.12, 2.74, stone);
  wall(0.86, 1.02, -0.24, 0.09, 0.12, 2.74, stone);
  wall(-1.02, 1.02, -0.24, 0.09, 2.74, 2.91, stone);
  wall(-1.02, 1.02, -0.24, 0, 2.91);
}
