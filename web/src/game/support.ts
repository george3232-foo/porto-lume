import type { Car, Spot, Target, Traffic } from './layout';
import { clamp, dist, type StreetsWorld } from './spatial';
import type { Unit, Role, Fighter } from './responseTypes';
import { calls, type Record5 } from './record';
import { createRescue, type Service } from './rescue';
import { actor, heading } from './encounters';
import { patient, clinic, desk, garage } from './incidents';
import { post } from './daily';
import type { Journey } from './journey';

const dimensions: Partial<Record<Unit['kind'], [number, number]>> = {
  patrol: [1.8, 4.2],
  tactical: [2.05, 4.9],
  barrier: [3.8, 0.6],
  ambulance: [2.08, 5.4],
  fire: [2.3, 6.4],
  tow: [2.18, 5.9],
};
export function syncResponders(w: StreetsWorld, units: Unit[]) {
  const pool = w.responders;
  let i = 0;
  for (const unit of units) {
    const size = dimensions[unit.kind];
    if (!unit.active || !size) continue;
    const c = pool[i] ?? (pool[i] = {} as Traffic);
    i++;
    c.x = unit.x;
    c.y = unit.y;
    c.z = unit.z;
    c.yaw = unit.yaw;
    c.speed = unit.speed;
    c.width = size[0];
    c.length = size[1];
    c.police = unit.kind === 'patrol' || unit.kind === 'tactical' || unit.kind === 'barrier';
  }
  pool.length = i;
}
export function repairCost(car: Car) {
  return Math.ceil((car.damage ?? 0) * (car.id === 2 ? 1.3 : car.id === 8 ? 0.52 : 0.88));
}
export function parkClear(w: StreetsWorld, car: Car, spots: Spot[]) {
  for (const { x, z } of spots) {
    const y = w.height(x, z);
    if (
      [-1, -0.5, 0, 0.5, 1].every(
        (k) => !w.blocked(x, z + (k * (car.length - car.width)) / 2, car.width * 0.52, y, car),
      )
    ) {
      Object.assign(car, { x, z, y, yaw: Math.PI, speed: 0, steer: 0, lights: false });
      return true;
    }
  }
  return false;
}
export function impound(w: StreetsWorld, car: Car) {
  return parkClear(
    w,
    car,
    [120.03, 116.8, 123.4, 95.97, 99.2, 92.6].map((x) => ({ x, z: -58 })),
  );
}
export class Support {
  private w: StreetsWorld;
  private story: Journey;
  readonly rescue: ReturnType<typeof createRescue>;
  readonly people: Fighter[] = [];
  readonly team: Fighter[] = [];
  private casualty: Fighter;
  private staff: Fighter[];
  private cooldown = 0;
  private burnTime = 0;
  private retry = 0;
  constructor(w: StreetsWorld, story: Journey) {
    this.w = w;
    this.story = story;
    this.rescue = createRescue(w);
    this.staff = [
      actor(w, 'medic', clinic.x, -182.4, Math.PI),
      actor(w, 'officer', desk.x, -65.78, Math.PI),
      actor(w, 'mechanic', garage.x + 4.2, -16, -1.57),
    ];
    this.casualty = actor(w, 'mechanic', patient.x, patient.z, Math.PI / 2);
    for (const role of ['medic', 'firefighter', 'mechanic'] as Role[]) this.team.push(actor(w, role, 0, 0));
  }
  reset(r: Record5) {
    this.rescue.reset();
    this.people.length = 0;
    this.retry = this.cooldown = this.burnTime = 0;
    this.w.parked.forEach((c, i) => {
      c.damage = r.damage[i];
      c.burning = r.burning[i];
    });
    for (const [i, target] of r.calls.entries())
      if (target && !this.rescue.request(calls[i], target)) {
        r.calls[i] = null;
        if (i === 0 && r.active === 'aid' && r.stage === 1) r.stage = 0;
      }
  }
  ask(r: Record5, kind: Service, point: Spot, vehicle = -1) {
    const i = calls.indexOf(kind);
    if (r.calls[i] || !this.rescue.request(kind, point)) return false;
    r.calls[i] = { x: point.x, z: point.z, car: vehicle };
    return true;
  }
  repair(car: Car, roadside = false) {
    const cost = repairCost(car);
    if (!cost) return 'Vehicle is already in good condition.';
    if (car.burning) return 'Wait for the fire crew.';
    const s = this.story;
    if (roadside) {
      // Roadside recovery can always get a stranded driver moving, even at €0.
      const bill = Math.min(s.money, Math.ceil(cost * 0.65));
      post(s, -bill, 'Roadside recovery');
      car.damage = Math.min(24, car.damage ?? 0);
      return `Engine running · €${bill}. Garage Vela can finish the repair.`;
    }
    if (!s.pay(cost, 'Garage repairs')) return `You need €${cost} for repairs.`;
    car.damage = 0;
    return `Repaired ${car.name} for €${cost}.`;
  }
  step(dt: number, r: Record5, p: Target, impact: number, save: () => void, riding = false) {
    const s = this.story,
      w = this.w;
    this.cooldown -= dt;
    this.retry -= dt;
    if (p.car && impact > 5.4 && this.cooldown <= 0) {
      const c = p.car;
      c.damage = Math.min(
        100,
        (c.damage ?? 0) + Math.ceil((impact - 4) * (c.id === 8 ? 3.8 : c.id === 2 ? 2.25 : 3.1)),
      );
      this.cooldown = 1.2;
      if (c.damage === 100) {
        c.burning = true;
        c.lights = false;
        s.say({
          title: 'Engine fire',
          body: 'Get out and step away. Firefighters and recovery are on the way.',
        });
      } else if (c.damage >= 25)
        s.say({
          title: `${c.name} · ${100 - c.damage}%`,
          body: 'Visit Garage Vela for repairs. Phone → Dispatch for recovery.',
        });
    }
    for (const c of w.parked) {
      if (!c.burning) continue;
      if (this.retry <= 0 && !this.rescue.busy('fire') && !this.ask(r, 'fire', c, c.id)) this.retry = 1;
      if (!riding && dist(c, p) < 3.6 && this.burnTime <= 0) {
        s.health = Math.max(0, s.health - 4);
        this.burnTime = 1.3;
      }
    }
    this.burnTime -= dt;
    if (
      s.health > 0 &&
      s.health <= 25 &&
      !riding &&
      !s.wanted &&
      !s.active &&
      !r.active &&
      this.retry <= 0 &&
      !this.rescue.busy('ambulance') &&
      !p.car
    ) {
      if (this.ask(r, 'ambulance', p))
        s.say({ title: 'Medical team dispatched', body: 'Stay near the marked pickup for treatment.' });
      else this.retry = 1;
    }
    for (const kind of this.rescue.step(dt)) {
      const i = calls.indexOf(kind),
        dest = r.calls[i];
      r.calls[i] = null;
      if (!dest) continue;
      const car = w.parked.find((c) => c.id === dest.car),
        near = dist(p, dest);
      if (kind === 'ambulance') {
        if (r.active === 'aid' && r.stage === 1 && near >= 13) {
          r.stage = 0;
          s.say({
            title: 'Lost contact',
            body: 'Stay with the worker while the crew responds. Call again on site.',
          });
        } else if (r.active === 'aid' && r.stage === 1 && dist(dest, patient) < 0.1) {
          r.stage = 2;
          s.say({ title: 'Worker stabilised', body: 'Return to the worker and help them up.' });
        } else if (near < 13 && s.health > 0 && s.health < 100 && !riding) {
          s.health = 100;
          const bill = Math.min(12, s.money);
          s.pay(bill, 'Ambulance');
          s.say({ title: 'Treated by paramedics', body: `Health restored · €${bill}` });
        } else s.say({ title: 'Ambulance cleared', body: 'You left the pickup point. Call again if needed.' });
      } else if (car && kind === 'fire') {
        car.burning = false;
        const sent = this.ask(r, 'tow', car, car.id);
        s.say({
          title: 'Fire out',
          body: sent
            ? 'Recovery crews will clear the wreck.'
            : 'Request recovery in Dispatch when the road is clear.',
        });
      } else if (car && kind === 'tow') {
        if (dist(car, dest) > 8 || car.burning || !car.damage || Math.abs(car.speed) > 1) {
          s.say({ title: 'Recovery cancelled', body: 'The vehicle is no longer ready at the pickup.' });
          save();
          continue;
        }
        const text = this.repair(car, true);
        const moved =
          p.car !== car &&
          !r.held.includes(car.id) &&
          parkClear(
            w,
            car,
            [-23, -16, -29].map((z) => ({ x: garage.x, z })).filter((a) => dist(p, a) > 5),
          );
        s.say({ title: moved ? 'Delivered to Garage Vela' : 'Roadside service', body: text });
      }
      save();
    }
    for (const [i, kind] of calls.entries())
      if (r.calls[i] && !this.rescue.busy(kind)) {
        r.calls[i] = null;
        if (kind === 'ambulance' && r.active === 'aid' && r.stage === 1) r.stage = 0;
        if (kind !== 'fire') s.say({ title: 'Road blocked', body: 'Crew unavailable. Please call again.' });
        save();
      }
    this.people.length = 0;
    this.people.push(...this.staff);
    if (r.active === 'aid') {
      const a = this.casualty;
      a.fall = r.stage < 2 ? 1 : Math.max(0, a.fall - dt);
      a.hp = r.stage < 2 ? 0 : 80;
      this.people.push(a);
    }
    for (const unit of this.rescue.units) {
      if (!unit.active || !unit.working) continue;
      const i = calls.indexOf(unit.kind as Service),
        dest = r.calls[i];
      if (!dest) continue;
      const crew = this.team[i];
      for (const a of [0, 1.57, -1.57, 3.14]) {
        const yaw = heading(dest, unit) + a,
          span = i === 0 ? 1.35 : 3.55;
        const x = dest.x + Math.sin(yaw) * span,
          z = dest.z - Math.cos(yaw) * span,
          y = w.height(x, z);
        if (w.blocked(x, z, 0.31, y)) continue;
        Object.assign(crew, { x, y, z, yaw: yaw + Math.PI, strike: clamp(0.5 + 0.4 * Math.sin(s.clock * 3)) });
        this.people.push(crew);
        break;
      }
    }
  }
}
