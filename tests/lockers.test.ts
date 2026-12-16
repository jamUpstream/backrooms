import { it, expect } from "vitest";
import { room } from "../src/gen/room";
import { type Rect, type Room } from "../src/gen/types";
import { modelCover } from "../src/gen/cover";
import {
  aisle,
  bays,
  overlaps,
  lockerBay,
  placeBanks,
} from "../src/props/lockers/placement";
import { entrance, Hiding } from "../src/player/hiding";
import { Player } from "../src/player/player";
import { local } from "../src/entities/peekers/sites";
import { findHall } from "../src/gen/halls/layout";
import { rareExit } from "../src/gen/exit";
import { patch } from "../src/levels/motion/layout";
it("replays 100 seeds and validates both aisles, back panels and free-standing rows", () => {
  let count = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const hall = findHall(seed);
    const samples = () => [
      room(seed, hall.x + 1, hall.z + 1, 3),
      room(seed, 0, 0, 5, -1),
      room(seed, 3, 2),
    ];
    const rows = (r: Room) => r.solids.filter((o) => o.shelter === "locker");
    const batch = samples();
    expect(batch.map(rows)).toEqual(samples().map(rows));
    expect(rows(batch[0]).length).toBeGreaterThan(0);
    for (const r of batch)
      for (const b of rows(r)) {
        count++;
        expect(bays(b)).toBeGreaterThanOrEqual(2);
        expect(bays(b)).toBeLessThanOrEqual(12);
        expect(b.d / bays(b)).toBeCloseTo(0.44);
        expect(b.h).toBe(2);
        const zone = aisle(b);
        expect(r.solids.filter((o) => o !== b && overlaps(zone, o))).toEqual(
          [],
        );
        expect(zone.w - b.w).toBeGreaterThanOrEqual(b.bank!.double ? 2 : 1);
        const back = local(b, b.a, b.bank!.double ? 0 : -b.w / 2 + 0.009, 0);
        expect(
          r.boxes.some(
            (o) =>
              !o.swing &&
              o.h > 1.7 &&
              o.d === b.d &&
              o.w === 0.018 &&
              Math.hypot(o.x - back.x, o.z - back.z) < 0.00001,
          ),
        ).toBe(true);
      }
    const items = patch(
      seed,
      Math.floor((hall.x + 1) / 2),
      Math.floor((hall.z + 1) / 2),
    );
    for (const b of items.filter((b) => b.bank)) {
      expect(bays(b)).toBe(4);
      expect(
        items.filter(
          (o) => o !== b && o.kind !== "stage" && overlaps(aisle(b), o),
        ),
      ).toEqual([]);
    }
  }
  expect(count).toBeGreaterThan(120);
}, 25000);

it("fits the folded top against a full wall and uses opposing rows for a short pillar", () => {
  for (const d of [0.38, 2.7]) {
    const wall = { x: 2, z: 6, w: 0.2, d, a: 0, h: 3 };
    const candidate: Rect = { ...locker(), prop: true, x: 6, z: 6 };
    const r: Room = {
      x: 0,
      z: 0,
      level: 3,
      solids: [wall, candidate],
      boxes: [],
      lamps: [],
      cuts: [],
      h: 3,
    };
    placeBanks(r, 17, 42);
    expect(r.solids).toContain(candidate);
    expect(candidate.bank!.double).toBe(d < 1);
    expect(overlaps(aisle(candidate), wall)).toBe(false);
    if (d > 1)
      expect(
        candidate.x - candidate.w / 2 - 0.012 - (wall.x + wall.w / 2),
      ).toBeCloseTo(0.001, 6);
  }
});

it("keeps the original north swing clear when a wall-backed bank could occupy a rare exit", () => {
  const exit = rareExit(626)!;
  expect([exit.i, exit.j]).toEqual([-7, 13]);
  expect(exit.x).toBeCloseTo(-80.85544633138925);
  expect(exit.z).toBeCloseTo(156.13);
});

function locker(double = false, a = 0): Rect {
  return {
    x: 0,
    z: 0,
    a,
    w: double ? 0.94 : 0.47,
    d: 1.76,
    h: 2,
    bank: { seed: 17, count: 4, double },
    shelter: "locker",
  };
}
it("rejects the back, sides, wrong yaw and excess distance even at rotated banks", () => {
  for (const a of [0, 0.56, Math.PI / 2, Math.PI]) {
    const b = locker(false, a);
    function test(u: number, v: number, turn = 0) {
      return entrance({ ...local(b, a, u, v), yaw: a + Math.PI / 2 + turn }, [
        b,
      ]);
    }
    expect(test(1.3, 0.18)).toBeDefined();
    expect(test(-1, 0.18, Math.PI)).toBeUndefined();
    expect(test(0.6, 0.18, Math.PI)).toBeUndefined();
    expect(
      entrance(
        { ...local(b, a, 0.8, 0.18), yaw: a + Math.PI / 2, pitch: 1.3 },
        [b],
      ),
    ).toBeUndefined();
    expect(test(0.6, 0.18, 1)).toBeUndefined();
    expect(test(1.45, 0.18)).toBeUndefined();
    expect(test(0.6, 0.78, 0.5)).toBeUndefined();
  }
});

it("sweeps the camera through real moving leaves and interior panels in both directions", () => {
  for (const double of [true, false])
    for (const side of double ? [-1, 1] : [1])
      for (let i = 0; i < 4; i++) {
        const b = locker(double, 0.72);
        const bay = lockerBay(b, i, side);
        const p = new Player();
        Object.assign(p, local(b, b.a, side * (b.w / 2 + 0.48), bay.center), {
          yaw: b.a + (side * Math.PI) / 2,
        });
        const r: Room = {
          x: 0,
          z: 0,
          solids: [b],
          boxes: [],
          lamps: [],
          cuts: [],
          h: 3,
        };
        modelCover(r, 33);
        const h = new Hiding();
        let rot = 0;
        const pose = { ...p, y: 1.68 };
        const hinge = local(b, b.a, bay.hingeX, bay.hingeZ);
        const parts = r.boxes.filter(
          (o) =>
            !o.swing ||
            Math.hypot(o.x + o.swing.dx - hinge.x, o.z + o.swing.dz - hinge.z) <
              0.001,
        );
        for (let frame = 0; frame < 165; frame++) {
          h.update(
            p,
            pose,
            [b],
            1 / 60,
            frame === 0 || frame === 82,
            false,
            (_x, _z, r) => (rot = r),
            () => {},
          );
          if (frame === 80) expect(h.locker).toBeDefined();
          for (const o of parts) {
            const q = o.swing
              ? local(hinge, -rot, pose.x - hinge.x, pose.z - hinge.z)
              : pose;
            const v = local({ x: 0, z: 0 }, -o.a, q.x - o.x, q.z - o.z);
            const dy = pose.y - o.y,
              co = Math.cos(o.pitch ?? 0),
              si = Math.sin(o.pitch ?? 0);
            if (
              Math.abs(v.x) < o.w / 2 + 0.028 &&
              Math.abs(co * dy + si * v.z) < o.h / 2 + 0.028 &&
              Math.abs(co * v.z - si * dy) < o.d / 2 + 0.028
            )
              throw Error("Camera intersected " + [frame, o.y, o.w, o.h, o.d]);
          }
        }
        expect(h.active).toBe(false);
      }
});
