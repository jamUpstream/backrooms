import { reservedExit } from "../../gen/exitSites";
import { hash, type Rect, type Room } from "../../gen/types";
export const bayWidth = 0.44;
export const bankHeight = 2;
export const ventHeight = 1.676;
export const bays = (b: Rect) =>
  b.bank?.count ?? Math.max(1, Math.round(b.d / 0.635));
export const twoRows = (b: Rect) => b.bank?.double ?? b.w >= 0.8;
export function lockerBay(b: Rect, index: number, sign: number) {
  const pitch = b.d / bays(b),
    center = (index + 0.5) * pitch - b.d / 2,
    width = pitch - 0.042;
  const wear = hash(b.bank?.seed ?? 0, index, sign);
  return {
    center,
    width,
    hingeX: sign * (b.w / 2 + 0.023),
    hingeZ: center - width / 2 - 0.003,
    wear,
    ajar: b.bank && wear % 13 === 0 ? sign * 0.139 : 0,
  };
}
// Separating axes of both oriented rectangles, including rotated corridor furniture.
export function overlaps(a: Rect, b: Rect) {
  for (const t of [a.a, b.a]) {
    const c = Math.cos(t),
      s = Math.sin(t),
      dx = b.x - a.x,
      dz = b.z - a.z;
    const u = (q: Rect) => Math.abs(Math.cos(q.a - t)),
      v = (q: Rect) => Math.abs(Math.sin(q.a - t));
    if (
      2 * Math.abs(dx * c - dz * s) >=
        a.w * u(a) + a.d * v(a) + b.w * u(b) + b.d * v(b) - 1e-6 ||
      2 * Math.abs(dx * s + dz * c) >=
        a.d * u(a) + a.w * v(a) + b.d * u(b) + b.w * v(b) - 1e-6
    )
      return false;
  }
  return true;
}
export function aisle(b: Rect) {
  const shift = twoRows(b) ? 0 : 0.56;
  return {
    ...b,
    x: b.x + shift * Math.cos(b.a),
    z: b.z - shift * Math.sin(b.a),
    w: b.w + (twoRows(b) ? 2.24 : 1.14),
    d: b.d + 0.12,
  };
}
export function placeBanks(r: Room, seed: number, worldSeed: number) {
  const candidates = r.solids.filter((b) => b.shelter === "locker");
  if (!candidates.length) return;
  const keepExit = !r.level && !r.storey && reservedExit(worldSeed, r.x, r.z);
  const pending = new Set(candidates);
  r.boxes = r.boxes.filter((b) => !pending.has(b));
  r.solids = r.solids.filter((b) => !pending.has(b));
  for (const b of candidates) {
    const id = hash(seed, Math.round(b.x * 100), Math.round(b.z * 100));
    const count =
      r.scene === "storage"
        ? 2
        : Math.min(12, Math.max(3, Math.round(b.d / 0.369)));
    function fit(
      x: number,
      z: number,
      a: number,
      double: boolean,
      slots = count,
    ) {
      const q = {
        ...b,
        x,
        z,
        a,
        w: double ? 0.94 : 0.47,
        d: slots * bayWidth,
        h: bankHeight,
        bank: { double, count: slots, seed: id },
      };
      const zone = aisle(q);
      const c = Math.abs(Math.cos(a)),
        s = Math.abs(Math.sin(a));
      if (
        r.h < bankHeight + 0.01 ||
        Math.abs(zone.x - 6) + (c * zone.w + s * zone.d) / 2 > 5.93 ||
        Math.abs(zone.z - 6) + (c * zone.d + s * zone.w) / 2 > 5.93 ||
        r.solids.some((o) => overlaps(zone, o.bank ? aisle(o) : o)) ||
        r.cuts.some((o) => overlaps(zone, { ...o, a: 0 }))
      )
        return false;
      Object.assign(b, q);
      r.solids.push(b);
      return true;
    }
    // Original storage rooms and dedicated halls keep a central pair of aisles.
    // Keep the original free-standing location in candidate exit rooms.
    // A wall-backed row here could occupy the north door's swing or approach.
    if (!keepExit && !r.hall && !r.scene && b.prop) {
      let onWall = false;
      for (const wall of r.solids) {
        if (
          wall.prop ||
          wall.shelter ||
          (wall.h ?? 0) < bankHeight ||
          Math.max(wall.w, wall.d) < count * bayWidth + 0.04
        )
          continue;
        const yaw = wall.a + (wall.w > wall.d ? Math.PI / 2 : 0),
          // The folded top projects 12 mm past the back. Leave 1 mm at the wall.
          offset = Math.min(wall.w, wall.d) / 2 + 0.235 + 0.013;
        for (const a of [yaw, yaw + Math.PI]) {
          if (
            fit(
              wall.x + Math.cos(a) * offset,
              wall.z - Math.sin(a) * offset,
              a,
              false,
            )
          ) {
            onWall = true;
            break;
          }
        }
        if (onWall) break;
      }
      if (onWall) continue;
    }
    for (let n = count; n >= 2; n--) if (fit(b.x, b.z, b.a, true, n)) break;
  }
}
