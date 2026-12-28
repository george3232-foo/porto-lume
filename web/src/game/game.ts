import './edition.css';
import { Gamepads, type Mode } from './gamepad';
import { Settings } from './leisurePage';
import { Recreation, nearby, venues } from './recreation';
import { activityDisplay } from './activityDisplay';
import { visibleFaces } from './visibleFaces';
import { Campaign } from './campaign';
import { carrying } from './plot';
import './story.css';
import { placeName } from './navigation';
import { ruralVisibility } from './ruralVisibility';
import { Operators } from './operators';
import { fleetScene } from './fleetScene';
import { operatorDisplay } from './fleetPanel';
import { berths } from './fleetTypes';
import { Outing } from './outing';
import { buildCountry } from './countryScene';
import './game.css';
import './combat.css';
import './afterDark.css';
import './fleet.css';
import { createSky } from './sky';
import { weatherArt } from './weatherArt';
import { nightLights } from './nightLights';
import { buildMiraggio } from './miraggio';
import { AfterDark, beatsPerSet, inClub } from './afterDark';
import { stationNames } from './skyState';
import { cityDisplay } from './cityDisplay';
import { Law } from './law';
import { repairCost } from './support';
import { combatHUD, wheel } from './combatHUD';
import { buildClinic } from './clinic';
import { peopleArt } from './peopleArt';
import { responseArt } from './responseArt';
import { offers } from './work';
import { Phone } from './phone';
import { buildRooms } from './rooms';
import { newDay } from './daily';
import { atCounter, locations } from './venues';
import { Passage } from './passage';
import { passengerSaloon } from './saloon';
import { stepCity, synchronizeTram } from './simulation';
import * as T from 'three';
import { PARK, PLACES, type Car, type Pose, type Spot } from './layout';
import { StreetsWorld, dist, clamp } from './spatial';
import { buildStreets } from './streets';
import { buildLandmarks } from './landmarks';
import { buildCity } from './city';
import { loadHarbor } from './portGame';
import { createHero } from './hero';
import { pierContact } from './lifeArt';
import { createLife } from './life';
import { shopLight } from './shopAtlas';
import { createDrive } from './driver';
import { Input, $ } from './controls';
import { Player } from './player';
import { Journey, carSpawn, cash } from './journey';
import { HUD } from './hud';
import { View } from './view';
import { Soundscape } from './audio';
import { Saves, type Save } from './save';

const nextFrame = () => new Promise<number>((r) => requestAnimationFrame(r));
const load = (n: number, label: string) => {
  document.querySelector<HTMLElement>('#load i')!.style.width = `${n * 100}%`;
  document.querySelector<HTMLElement>('#load span')!.textContent = label;
};
function fail(error: unknown) {
  console.error(error);
  $('splash').hidden = false;
  $('playmenu').hidden = true;
  $('load').hidden = false;
  load(0, 'The city could not load. Enable WebGL 2 and reload.');
  const retry = document.createElement('button');
  retry.textContent = 'Reload';
  retry.onclick = () => location.reload();
  $('load').append(retry);
}
async function launch() {
  const url = new URL(location.href),
    qa = url.searchParams.has('qa');
  const w = new StreetsWorld(),
    saves = new Saves(),
    fx = new Soundscape();
  const canvas = $<HTMLCanvasElement>('playfield'),
    input = new Input(canvas);
  let quality = innerWidth < 750 || input.touch ? 1 : 2;
  try {
    const level = localStorage.getItem('first-streets-quality');
    if (level && ['0', '1', '2'].includes(level)) quality = +level;
    fx.enabled = localStorage.getItem('first-streets-mute') !== '1';
  } catch {}
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    stencil: false,
  });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NoToneMapping;
  const light = createSky(w, renderer),
    view = new View(w, input);
  function resize() {
    view.resize();
    light.quality(quality);
    $('detail').textContent = 'Quality · ' + ['Low', 'Medium', 'High'][quality];
  }
  resize();
  addEventListener('resize', resize);
  const opened = saves.open();
  await document.fonts.ready;
  const port = await loadHarbor(w, renderer, (n) =>
    load(0.04 + n * 0.66, 'Unpacking the harbour  ·  ' + Math.round(n * 100) + '%'),
  );
  await nextFrame();
  load(0.73, 'Laying out Via Marina');
  const lamps = buildStreets(w);
  w.bounds();
  await nextFrame();
  load(0.8, 'Building the three northern districts');
  const districts = buildCity(w);
  buildLandmarks(w);
  const interiors = buildRooms(w);
  buildClinic(w);
  const miraggio = buildMiraggio(w);
  load(0.83, 'Opening the mountain pass and airport');
  const country = buildCountry(w);
  const visibility = ruralVisibility(w.scene, light.sun);
  const facing = ['town', 'fronts']
    .map((name) => port.model.getObjectByName(name))
    .filter((o): o is T.Mesh => o instanceof T.Mesh)
    .map((o) => visibleFaces(o));
  const walls: { mesh: T.Mesh; update: (position: T.Vector3) => void }[] = [];
  w.scene.traverse((o) => {
    if (!(o instanceof T.Mesh) || !o.userData.staticFaces) return;
    const update = visibleFaces(o, 16);
    if (update) walls.push({ mesh: o, update });
  });
  const screenFrustum = new T.Frustum(),
    screenMatrix = new T.Matrix4();
  load(0.84, 'Opening the shops');
  await nextFrame();
  const life = createLife(w, port.fleet, districts.map);
  w.traffic = life.traffic;
  const drives = createDrive(w, port.fleet);
  w.parked = drives.cars;
  const contact = pierContact(w.scene);
  const hero = createHero(w),
    player = new Player(w, drives, input, view, fx, port.start);
  const story = new Journey(
    drives.cars,
    (card) => {
      hud.toast(card);
      fx.bell();
    },
    () => save(),
  );
  const law = new Law(w, story, player, life, input, fx, () => save());
  const fleet = responseArt(w),
    cast = peopleArt(w.scene);
  const after = new AfterDark(w, story, save, fx.note.bind(fx));
  const outing = new Outing(story, save);
  const campaign = new Campaign(story, save);
  const recreation = new Recreation(story, save);
  const vessels = fleetScene(w, port);
  const operators = new Operators(
    story,
    vessels.rigs,
    () => ({
      forward: input.forward,
      right: input.right,
      up: Number(input.down('KeyQ')) - Number(input.down('KeyX')),
      brake: input.down('ShiftLeft', 'ShiftRight'),
    }),
    save,
  );
  const operatorHUD = operatorDisplay();
  const illuminate = nightLights(w, port.fleet),
    weather = weatherArt(w);
  // The hand-painted atlas has a built-in daylight fill. Scale that fill only
  // in this game scene, including the fleet copies used by moving traffic.
  const paint = new Set<T.MeshLambertMaterial>();
  w.scene.traverse((o) => {
    if (
      o instanceof T.Mesh &&
      o.material instanceof T.MeshLambertMaterial &&
      o.material.emissiveMap === o.material.map &&
      o.material.map
    )
      paint.add(o.material);
  });
  for (let i = 0; i < beatsPerSet; i++) $('markers').append(document.createElement('i'));
  const hud = new HUD(w, story, law);
  hud.show(false);
  let state: Mode = 'title',
    fromPause = false;
  let visited = false,
    tick = 0,
    accumulator = 0,
    last = 0,
    lastSave = 0,
    titleTime = 0,
    resetConfirm = false,
    stored = -1;
  let fps = 0,
    count = 0,
    counter = 0,
    patrol = Infinity,
    renderError = false;
  const message = (title: string, body: string) => hud.toast({ title, body });
  const passage = new Passage(
    w,
    life,
    player,
    story,
    message,
    () => fx.bell(),
    () => save(),
  );
  const saloon = passengerSaloon(w.scene);
  const target = () => operators.active?.pose ?? passage.target;
  function snapshot(): Save {
    const { x, z, y, yaw } = player.hero;
    return {
      version: 1,
      saved: Date.now(),
      hero: { x, z, y, yaw },
      seat: player.car?.id ?? -1,
      first: view.first,
      cars: drives.cars.map(({ x, y, z, yaw, lights, id, distance }) => ({
        x,
        y,
        z,
        yaw,
        lights: after.savedLights(id, lights),
        id,
        distance,
      })),
      story: story.snapshot(),
      daily: structuredClone(story.daily),
      order: law.snapshot(),
      after: after.snapshot(),
      outing: outing.snapshot(),
      fleet: structuredClone(operators.book),
      campaign: { ...campaign.r },
      edition: { ...recreation.r },
    };
  }
  function checkpoint() {
    if (!intro && !player.busy && state !== 'title' && player.hero.grounded) return snapshot();
  }
  function save() {
    const data = checkpoint();
    if (!data) return false;
    lastSave = story.clock;
    return saves.write(data);
  }
  function reload(slot: Save) {
    operators.reset(slot.fleet);
    campaign.reset(slot.campaign);
    recreation.reset(slot.edition);
    $('toast').hidden = true;
    passage.reset();
    for (const c of drives.cars) {
      const row = slot.cars.find((a) => a.id === c.id);
      if (row) Object.assign(c, row, { speed: 0, steer: 0 });
    }
    view.first = slot.first;
    player.reset(slot.hero, drives.cars.find((c) => c.id === slot.seat) ?? null);
    story.restore(slot.story);
    story.daily = slot.daily ? structuredClone(slot.daily) : newDay();
    w.approach?.(player.target, 1);
    lastSave = story.clock;
    synchronizeTram(w, port.tramPosition, story.clock);
    life.reset(player.target);
    law.reset(slot.order);
    after.reset(slot.after);
    outing.reset(slot.outing);
    visited = inClub(player.target);
    fx.reset();
    port.update(story.clock);
  }
  function park(c: Car) {
    const p = carSpawn(c);
    Object.assign(c, {
      x: p.x,
      z: p.z,
      y: w.height(p.x, p.z),
      yaw: p.yaw,
      speed: 0,
      steer: 0,
      lights: false,
      distance: 0,
    });
  }
  function reset(free: boolean) {
    operators.reset();
    campaign.reset();
    recreation.reset();
    $('toast').hidden = true;
    passage.reset();
    for (const car of drives.cars) park(car);
    story.daily = newDay();
    story.restore({
      chapter: 0,
      part: 0,
      money: 120,
      health: 100,
      seconds: 0,
      clock: 0,
      wanted: 0,
      best: 0,
      free,
      night: false,
      manual: null,
    });
    view.first = false;
    synchronizeTram(w, port.tramPosition, 0);
    life.reset();
    player.reset(free ? { x: 11.43, z: 5.17, y: 0, yaw: 1.54 } : port.start);
    law.reset();
    after.reset();
    outing.reset();
    visited = false;
    fx.reset();
    port.update(0);
    lastSave = 0;
  }
  function show(next: Mode) {
    const play = next === 'play';
    if (state === 'leisure' && next !== 'leisure') recreation.leave();
    $('leisure').hidden = next !== 'leisure';
    state = next;
    last = 0;
    accumulator = 0;
    resetConfirm = false;
    input.active = play || next === 'leisure';
    hud.show(play);
    $('wheel').hidden = next !== 'wheel';
    if (next === 'wheel') wheel(law, selectGear);
    $('handset').hidden = next !== 'phone';
    $('splash').hidden = next !== 'title';
    $('modal').hidden = next !== 'pause' && next !== 'map';
    $('menu').hidden = next !== 'pause';
    $('atlas').hidden = next !== 'map';
    if (next === 'map') hud.chartDraw(target());
    if (next === 'pause') {
      $('progress').textContent =
        `${story.name}   ·   ${cash(story.money)}   ·   ${campaign.active ? `${campaign.chapter + 1}/8 chapters` : `${story.chapter}/5 jobs`}`;
      $('mode').textContent = story.free ? 'Resume story' : 'Free roam';
      $('restart').textContent = 'New story';
      $('fleetHint').textContent = operators.active
        ? 'Fleet · Saves resume on foot at this gate.'
        : 'Z · Story    /    I · Fleet    /    P · Phone';
      $('recover').textContent = operators.active ? 'Abandon duty' : 'Return to road';
      $<HTMLButtonElement>('recover').disabled = !operators.active && !law.canRecover;
      $<HTMLButtonElement>('mode').disabled = !story.allowToggle || story.chapter === 5;
      $<HTMLButtonElement>('loadSave').disabled = !saves.slot;
      $('audio').textContent = 'Sound · ' + (fx.enabled ? 'On' : 'Off');
    }
    if (play) canvas.style.opacity = '';
    if (!play) input.unlock();
    else {
      fx.start();
      canvas.focus();
      input.reset();
    }
    fx.mute(!play);
  }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  after.reduced = reducedMotion.matches;
  function atmosphere(t: number, dt: number) {
    const c = after.c,
      eye = view.cam.position;
    const fill = (1 - 0.855 * c.night) * (1 - 0.35 * c.rain - 0.18 * c.mist) + c.flash * 0.24;
    for (const material of paint) material.emissiveIntensity = fill;
    lamps(Math.max(c.night, c.mist * 0.4, c.rain * 0.25), t);
    shopLight.value = Math.max(c.night * (c.hour < 5 ? 0.36 : 1), c.rain * 0.33, c.mist * 0.21);
    light.update(view.cam, view.focus, c, t, dt, after.reduced);
    illuminate(c, eye, t, after.reduced);
    vessels.draw(operators.active?.id, {
      first: view.first,
      cam: view.cam,
      clock: t,
      climate: c,
      reduced: after.reduced,
    });
    weather(c, target(), view.cam, t, dt, after.reduced, quality);
    miraggio(c, eye, t, after.reduced);
    country(c, eye, t, after.reduced);
    const { x, z } = view.cam.position;
    port.model.visible = z > -394 && Math.hypot(Math.max(0, Math.abs(x) - 100), Math.max(0, -z - 25)) < 434;
    visibility(view.cam, renderer.shadowMap.enabled);
    if (port.model.visible) for (const update of facing) update?.(view.cam.position);
  }
  function renderScene() {
    interiors.draw(view.cam.position, state === 'title' ? titleTime : story.clock);
    districts(view.cam.position.x, view.cam.position.z);
    screenFrustum.setFromProjectionMatrix(
      screenMatrix.multiplyMatrices(view.cam.projectionMatrix, view.cam.matrixWorldInverse),
    );
    for (const { mesh, update } of walls) {
      if (mesh.visible && mesh.parent?.visible && screenFrustum.intersectsObject(mesh))
        update(view.cam.position);
    }
    renderer.render(w.scene, view.cam);
  }
  let intro = 0;
  function arrive() {
    intro = 0;
    $('arrival').hidden = true;
    story.clock = 2.37;
    synchronizeTram(w, port.tramPosition, story.clock);
    life.reset();
    hud.show(true);
    view.reset(port.start.yaw);
    fx.note(456, 0.2, 0.12, 439);
    fx.note(587, 0.24, 0.12, 562, 0.17);
    // The objective panel already describes the stairs. Keep the doorway visible.
  }
  function introduction(dt: number) {
    // Last approach to Centrale; 96 s is a seamless passenger-cycle boundary.
    // Ride alongside the train, then cut to the open door beside the player.
    intro += dt;
    const t = 90.25 + Math.min(intro, 3.75) * (5.75 / 3.75) + Math.max(0, intro - 3.75);
    port.update(t);

    synchronizeTram(w, port.tramPosition, t);
    if (dt > 0) life.step(dt, t, player.target, 0);
    life.draw(t);
    hero.draw({ ...player.hero, entry: 1 }, dt);
    const x = port.fleet[6].position.x;
    view.arrival(x, intro);
    atmosphere(t, dt);
    renderScene();
    if (intro > 6.12) arrive();
  }
  $('skip').onclick = () => {
    if (intro) arrive();
  };
  canvas.addEventListener('pointerdown', () => {
    if (intro) arrive();
  });
  function start(free: boolean) {
    if (saves.slot) {
      reload(saves.slot);
      if (free && story.active && story.allowToggle) {
        story.free = true;
        story.night = false;
        story.manual = null;
      }
    } else reset(free);
    show('play');
    input.lock();
    if (!saves.slot && !free) {
      intro = 0.001;
      $('arrival').hidden = false;
      hud.show(false);
      fx.note(311, 1.31, 0.12, 286);
      fx.note(466, 1.33, 0.055, 425);
    }
  }
  function recover(reason: string) {
    law.combat.holster();
    passage.reset();
    const c = player.car;
    if (c) {
      park(c);
      player.reset(c, c);
    } else player.reset({ x: 11.43, z: 5.17, y: 0, yaw: Math.PI / 2 });
    campaign.recover();
    story.retry(reason);
    life.reset();
    save();
  }
  function garage() {
    const { x, z, speed } = player.target;
    return Math.abs(x + 54) < 4 && z < -7.2 && z > -35 && Math.abs(speed) < 1.6;
  }
  function diner() {
    return !player.car && dist(player.target, { x: -6.35, z: 8.06 }) < 1.95;
  }
  function room() {
    const p = player.target;
    return !p.car && p.x > 50 && p.x < 64 && p.z < -24 && p.z > -36 && p.y > 3;
  }
  const settings = new Settings();
  let statusUntil = 0;
  const pads = new Gamepads(
    input,
    () => ({
      mode: state,
      driving: !!player.car,
      operating: !!operators.active,
      armed: law.combat.drawn && !operators.active && !player.car,
    }),
    (on) => {
      document.body.classList.toggle('using-pad', on);
      $('padStatus').textContent = on ? 'Gamepad · Phone → Play → Controls' : 'Gamepad disconnected';
      $('padStatus').hidden = false;
      statusUntil = performance.now() + 2800;
    },
  );
  const sportDisplay = activityDisplay(recreation, input, () => show('play'));
  function playSport() {
    if (player.busy || !player.hero.grounded || passage.active || !recreation.begin(player.target))
      return false;
    show('leisure');
    sportDisplay(after.reduced);
    return true;
  }
  function sportTick(dt: number) {
    const phase = recreation.round?.phase;
    recreation.step(dt, input.down('Space', 'SportTouch'));
    if (phase !== recreation.round?.phase) pads.pulse();
  }
  const phone = new Phone({
    settings,
    playSport,
    connected: () => pads.available,
    story,
    law,
    after,
    outing,
    saves,
    save,
    checkpoint,
    target,
    play: () => show('play'),
    map() {
      fromPause = false;
      show('map');
    },
    riding: () => passage.active,
    load(data) {
      reload(data);
      show('play');
      const saved = save();
      message('Game loaded', saved ? story.name : 'Device storage unavailable.');
    },
    capture() {
      refresh(0);
      return canvas;
    },
  });
  function openPhone(
    venue?: Parameters<Phone['open']>[0],
    nightPage: boolean | 'outing' | 'operators' | 'story' = false,
  ) {
    if (player.busy || !player.hero.grounded) {
      message('Phone', 'Finish the current movement first.');
      return;
    }
    show('phone');
    if (operators.active || nightPage === 'operators') phone.openFleet();
    else if (nightPage === 'story') phone.openStory();
    else if (nightPage === 'outing') phone.openOutings();
    else if (nightPage) phone.openAfterDark();
    else phone.open(venue);
  }
  function action() {
    if (operators.active) return operators.prompt(player.target);
    if (passage.active) return passage.prompt();
    if (player.busy) return '';
    if (player.hero.grounded) {
      if (campaign.canAct(player.target)) return 'Story · ' + campaign.current.speaker.split(' · ')[0];
      const prompt = law.prompt(player.target);
      if (prompt) return prompt;
      const activity = nearby(player.target);
      if (activity && recreation.available) return venues[activity].name;
      const stamp = outing.prompt(player.target);
      if (stamp) return stamp;
      const club = after.prompt(player.target);
      if (club) return club;
      const duty = operators.prompt(player.target);
      if (duty) return duty;
    }
    const work = story.workPrompt(player.target);
    if (work && player.hero.grounded) return work;
    const service = !player.car && player.hero.grounded && atCounter(player.hero);
    if (service) return locations[service].service;
    if (player.car) {
      if (Math.abs(player.car.speed) > 2) return '';
      if (garage() && player.car.damage && !player.car.burning && !story.wanted)
        return 'Repair & exit · €' + repairCost(player.car);
      return garage() ? 'Store & exit' : 'Exit ' + player.car.name;
    }
    const car = player.nearest();
    if (car)
      return law.unavailable(car)
        ? law.r.held.includes(car.id)
          ? 'Impounded'
          : 'Disabled · Info'
        : 'Enter ' + car.name;
    if (room()) return 'Rest & save';
    if (garage()) return 'Call vehicle · €15';
    if (diner()) return 'Lunch · €5';
    if (player.hero.grounded) {
      const prompt = life.street.prompt(player.target);
      if (prompt) return prompt;
    }
    return passage.prompt();
  }
  function endDuty(cancel = false) {
    if (!operators.finish(cancel)) return;
    player.reset(player.hero);
    input.reset();
    operatorHUD(operators, input.yaw);
  }
  function interact() {
    if (operators.active) {
      endDuty();
      return;
    }
    if (passage.active) {
      passage.interact();
      return;
    }
    if (player.busy) return;
    if (player.hero.grounded && campaign.canAct(player.target)) {
      openPhone(undefined, 'story');
      return;
    }
    if (
      player.hero.grounded &&
      (law.interact(player.target) || outing.interact(player.target) || after.interact(player.target))
    ) {
      if (after.mix) $('toast').hidden = true;
      return;
    }
    if (playSport()) return;
    if (player.hero.grounded && operators.start(player.target)) {
      $('toast').hidden = true;
      input.reset();
      view.reset(operators.active!.pose.yaw, true);
      return;
    }
    const nearest = !player.car && player.nearest();
    if (nearest && law.unavailable(nearest)) {
      message(nearest.name, law.unavailable(nearest));
      return;
    }
    if (player.hero.grounded && story.handoff(player.target)) return;
    if (!player.car && !player.nearest()) {
      const place = atCounter(player.hero);
      if (place && player.hero.grounded) {
        openPhone(place);
        return;
      }
      if (diner()) {
        if (story.health >= 100) {
          message('Caffè Luna', 'You’re already at full health.');
          return;
        }
        if (!story.pay(5, 'Caffè Luna')) {
          message('Caffè Luna', 'You need €5 for lunch.');
          return;
        }
        story.health = Math.min(100, story.health + 40);
        save();
        message('Caffè Luna · −€5', 'Fresh focaccia and an espresso.');
        return;
      }
      if (room()) {
        story.health = 100;
        message(
          'Casa Limone',
          save() ? 'Health restored. Progress saved.' : 'Health restored. Could not save to this device.',
        );
        return;
      }
      if (garage()) {
        const cars = drives.cars,
          c = cars[(stored = (stored + 1) % cars.length)];
        const why = law.unavailable(c);
        if (why || story.wanted || law.r.calls.some((q) => q?.car === c.id)) {
          message(c.name, why || 'Vehicle call unavailable during an active response.');
          return;
        }
        const free = [-24, -16, -29].find(
          (z) =>
            !w.blocked(-54, z, c.width * 0.55, 0, c) &&
            dist({ x: -54, z }, player.target) > 4 &&
            !cars.some((q) => q !== c && dist(q, { x: -54, z }) < (q.length + c.length) / 2 + 0.6),
        );
        if (free) {
          if (!story.pay(15, 'Garage Vela')) {
            message('Garage Vela', 'You need €15 to call a vehicle.');
            return;
          }
          Object.assign(c, { speed: 0, x: -54, z: free, y: w.height(-54, free), yaw: Math.PI, steer: 0 });
          save();
          message('Ready in the garage', c.name + ' · Approach to drive.');
        } else message('Garage full', 'Drive a vehicle out to make room.');
        return;
      }
      if (player.hero.grounded && life.street.interact(player.target, story, save, message)) return;
    }
    if (!player.car && !player.nearest() && passage.interact()) {
      law.combat.holster();
      return;
    }
    const putting = player.car && garage(),
      err = player.interact();
    if (err) message(placeName(player.target.x, player.target.z), err);
    else {
      law.combat.holster();
      if (putting && player.car) {
        if (player.car.damage && !player.car.burning && !story.wanted)
          message('Garage Vela', law.support.repair(player.car));
        else message('Vehicle stored', 'Its position will be saved here.');
      }
    }
  }
  function selectGear(i: number) {
    if (i < 0) law.combat.holster();
    else law.combat.choose(law.r, i);
    if (state === 'wheel') {
      show('play');
      input.lock();
    }
  }
  input.act = (k) => {
    if (state === 'leisure') {
      if (k === 'Escape') show('play');
      else if (k === 'Space' || k === 'KeyF' || k === 'Enter') {
        recreation.action();
        pads.pulse(0.24);
        sportDisplay(after.reduced);
      }
      return;
    }
    if (state === 'title') {
      if (k === 'Enter') start(false);
      return;
    }
    if (intro) {
      arrive();
      if (!input.down('KeyW', 'KeyA', 'KeyS', 'KeyD')) return;
    }
    if (state === 'wheel') {
      if (k === 'Escape' || k === 'Tab') {
        show('play');
        input.lock();
      } else if (/^Digit[0-6]$/.test(k)) selectGear(+k[5] - 1);
      return;
    }
    if (state === 'phone') {
      if (k === 'Escape' || k === 'Backspace') phone.back();
      if (k === 'KeyP' || k === 'KeyN' || k === 'KeyO' || k === 'KeyI' || k === 'KeyZ') show('play');
      return;
    }
    if (after.mix && state === 'play' && !['Escape', 'KeyV', 'KeyN', 'KeyP', 'KeyR'].includes(k)) {
      if (k === 'Space' || k === 'Mouse0') after.tap();
      else if (k === 'KeyF' || k === 'KeyE') after.cancel();
      return;
    }
    if (k === 'KeyZ' && (state === 'play' || state === 'pause') && !after.mix) {
      openPhone(undefined, 'story');
      return;
    }
    if (k === 'KeyI' && (state === 'play' || state === 'pause') && !after.mix) {
      openPhone(undefined, 'operators');
      return;
    }
    if (k === 'KeyO' && (state === 'play' || state === 'pause') && !after.mix) {
      openPhone(undefined, 'outing');
      return;
    }
    if (k === 'KeyN' && (state === 'play' || state === 'pause')) {
      openPhone(undefined, true);
      return;
    }
    if (state === 'play' && (k === 'KeyT' || k === 'KeyY')) {
      const channel = k === 'KeyY' ? 0 : (after.r.station % 6) + 1;
      after.tune(channel);
      message(channel ? stationNames[channel] : 'Radio off', channel ? after.label : 'Press T to tune in.');
      return;
    }
    if (k === 'KeyP' && (state === 'play' || state === 'pause')) {
      openPhone();
      return;
    }
    if (k === 'Escape') {
      show(state === 'play' || (state === 'map' && fromPause) ? 'pause' : 'play');
      return;
    }
    if (k === 'KeyM') {
      if (state === 'map') {
        show(fromPause ? 'pause' : 'play');
        return;
      }
      fromPause = state === 'pause';
      show('map');
      return;
    }
    if (state !== 'play') return;
    if (operators.active) {
      if (k === 'Space') operators.active.act();
      if (k === 'KeyF' || k === 'KeyE') endDuty();
      if (k === 'KeyV') view.first = !view.first;
      if ((k === 'KeyV' || k === 'KeyR') && operators.active) view.reset(operators.active.pose.yaw, true);
      return;
    }
    if (!player.car && !passage.active) {
      if (k === 'Tab') {
        if (law.allowed) show('wheel');
        else message('Gear', 'Finish this shift or enter free roam to equip gear.');
        return;
      }
      if (law.allowed) {
        if (/^Digit[0-6]$/.test(k)) selectGear(+k[5] - 1);
        if (k === 'KeyG') law.combat.drawn = true;
        if (k === 'Mouse0' && law.combat.drawn) k = 'KeyJ';
        if (law.combat.key(k, law.r)) return;
      }
    }
    if (k === 'Space' && !passage.aboard) player.jump();
    if (k === 'KeyF' || k === 'KeyE') interact();
    if (k === 'KeyV') {
      view.first = !view.first;
      view.reset(player.car?.yaw ?? input.yaw, !!player.car);
    }
    if (k === 'KeyL' && player.car && !player.car.burning) {
      after.manualLights();
      player.car.lights = !player.car.lights;
    }
    if (k === 'KeyH' && player.car) fx.horn();
    if (k === 'KeyR') {
      view.reset(passage.target.yaw, !!player.car);
    }
  };
  $('begin').onclick = () => start(false);
  $('roam').onclick = () => start(true);
  $('recover').onclick = () => {
    if (operators.active) {
      if ($('recover').textContent !== 'Confirm exit') {
        $('recover').textContent = 'Confirm exit';
        $('progress').textContent = 'End this duty without pay and return to its gate?';
        return;
      }
      endDuty(true);
      show('play');
      return;
    }
    if (!law.canRecover) return;
    recover('Returned to Via Marina');
    show('play');
  };
  $('mode').onclick = () => {
    story.toggle();
    show('play');
  };
  $('save').onclick = () => {
    const ok = save();
    $('progress').textContent = ok
      ? operators.active
        ? 'Saved. Continue on foot at the gate.'
        : passage.aboard
          ? 'Saved. Continue from the last clear stop.'
          : 'Saved on this device.'
      : 'Finish the current movement, then try again.';
    $<HTMLButtonElement>('loadSave').disabled = !saves.slot;
  };
  $('loadSave').onclick = () => {
    if (saves.slot) {
      reload(saves.slot);
      show('play');
      message('Saved game loaded', story.name);
    }
  };
  $('restart').onclick = () => {
    if (!resetConfirm) {
      resetConfirm = true;
      $('restart').textContent = 'Confirm reset';
      $('progress').textContent = 'This will replace your save. Select Confirm reset to continue.';
      return;
    }
    reset(false);
    show('play');
    save();
  };
  $('audio').onclick = () => {
    fx.enabled = !fx.enabled;
    try {
      localStorage.setItem('first-streets-mute', fx.enabled ? '0' : '1');
    } catch {}
    $('audio').textContent = 'Sound · ' + (fx.enabled ? 'On' : 'Off');
  };
  $('detail').onclick = () => {
    quality = (quality + 1) % 3;
    try {
      localStorage.setItem('first-streets-quality', String(quality));
    } catch {}
    resize();
    refresh();
  };
  $('screen').onclick = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else
      document.documentElement.requestFullscreen?.().catch(() => {
        $('progress').textContent = 'Full screen is unavailable in this browser.';
      });
  };
  addEventListener('resize', () => {
    if (state === 'map') hud.chartDraw(target());
  });
  hud.onChange = () => {
    hud.chartDraw(target());
    save();
  };
  // Packed image bitmaps are released after upload. Recover the scene and its
  // last save together if the browser discards the WebGL context.
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    save();
    show('pause');
    $('progress').textContent = 'Graphics paused. Restoring the city…';
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  addEventListener('blur', () => {
    pads.cancel();
    if (state === 'leisure') show('pause');
  });
  document.addEventListener('visibilitychange', () => {
    pads.cancel();
    if (document.hidden && state === 'leisure') show('pause');
    last = 0;
    if (document.hidden && state === 'play') {
      if (intro) arrive();
      save();
      show('pause');
    }
  });
  addEventListener('pagehide', () => save());
  document.addEventListener('pointerlockchange', () => {
    if (state === 'play' && !document.pointerLockElement) {
      if (intro) arrive();
      show('pause');
    }
  });
  function advance(dt: number) {
    tick++;
    const old = player.busy;
    const {
      target: p,
      encounter,
      respawn,
      hit,
    } = stepCity(w, port.tramPosition, player, life, story, dt, passage);
    patrol = Math.min(encounter.copDistance, law.siren);
    const inside = !operators.active && inClub(p);
    if (inside && !visited && !after.mix && !story.wanted && !story.active && !story.daily.shift) {
      message(
        'Club Miraggio',
        after.c.open
          ? 'The DJ booth is at the west end. Try the blood orange soda at the bar.'
          : 'Open decks and bar · 18:00–04:00. Set the time in After Dark.',
      );
    }
    visited = inside;
    if (hit) {
      fx.knock(0.43);
      pads.pulse(0.65);
    }
    if (respawn) recover(respawn);

    if (!passage.aboard && ((old && !player.busy) || story.clock - lastSave > 12)) save();
  }
  function refresh(dt = 1 / 60) {
    const title = state === 'title',
      t = title ? titleTime : story.clock;

    port.update(t);
    if (title) w.tram.x = port.fleet[7].position.x;
    hero.wear(story.daily.jacket);
    const shift = story.daily.shift;
    hero.carry(
      campaign.active && carrying(campaign.r.step)
        ? 'papers'
        : shift && shift.leg > 0
          ? offers[shift.job].parcel
          : undefined,
    );
    const p = target(),
      pose = player.hero,
      ride = passage.info();
    const goal = ride ? { task: ride.message, point: null, radius: 0 } : story.goal(p);
    const cabin = view.first ? passage.aboard : null;
    saloon(cabin, p, cabin ? passage.service!.next : -1);
    port.fleet[7].visible = cabin !== '03';
    for (const c of drives.cars) {
      drives.draw(c, dt, c === p.car, view.first && player.seated, player.car === c ? pose.entry : 0, t);
    }
    if (title) {
      const time = reducedMotion.matches ? 0 : t,
        loc = view.title(time);
      const tag = $('vista');
      if (tag.textContent !== loc) tag.textContent = loc;
      const fade = clamp((0.43 - Math.abs(((time + 5) % 10) - 5)) / 0.43);
      canvas.style.opacity = time < 1 || !fade ? '' : String(1 - fade);
    }
    life.draw(t, cabin === '08', title ? view.focus : undefined);
    contact(
      p,
      t,
      !title &&
        ((story.active && story.chapter === 4 && story.part === 1) ||
          (campaign.active && campaign.current.point === PLACES.pier)) &&
        !story.wanted,
    );
    if (title) {
      hero.draw({ ...pose, entry: 1 }, dt);
    } else {
      if (operators.active) {
        view.operate(operators.active, dt);
        hero.draw({ ...pose, entry: 1 }, dt);
      } else if (passage.aboard) {
        view.ride(p, dt);
        hero.draw({ ...pose, entry: 1 }, dt);
      } else {
        const close = view.set(p, pose, player.seated, drives.seat, dt, law.combat.drawn, law.combat.cover);
        pose.first = view.first || close;
        hero.draw(pose, dt);
      }
      hero.action(passage.aboard || operators.active ? null : law.combat.pose, view.cam);
      if (state === 'play') {
        fx.update(
          t,
          p,
          pose.stride,
          pose.grounded,
          patrol,
          passage.aboard,
          after,
          operators.active,
          life.street.hub(p),
        );
        cityDisplay(after, story, p, !fx.enabled);
        hud.draw(
          p,
          input.yaw,
          view.cam,
          goal,
          action(),
          operators.active ? berths[operators.active.id].name : (ride?.title ?? ''),
          !!passage.aboard,
        );
        operatorHUD(operators, input.yaw);
        combatHUD(law, story, p, view.cam, !p.car && !operators.active && !passage.active && !after.mix);
      }
    }
    fleet(law.units, view.cam.position, t, reducedMotion.matches);
    cast(law.people, view.cam.position, t);
    interiors.loading(goal.kerbDepth && goal.point ? goal.point : undefined, p, t);
    hud.marker(goal);
    atmosphere(t, dt);
    renderScene();
  }
  function loop(now: number) {
    // Some browsers update the live query before dispatching its change event.
    after.reduced = reducedMotion.matches;
    if (after.reduced) after.c.flash = 0;
    const dt = last ? clamp((now - last) / 1000, 0, 0.16) : 0;
    last = now;
    try {
      if (now > statusUntil && !$('padStatus').hidden) $('padStatus').hidden = true;
      if (!document.hidden) {
        pads.vibration = settings.vibration;
        pads.update(dt);
      }
      if (!document.hidden && state === 'leisure') {
        accumulator += dt;
        while (accumulator >= 1 / 60) {
          sportTick(1 / 60);
          accumulator -= 1 / 60;
        }
        sportDisplay(after.reduced);
      }
      if (!document.hidden && (state === 'play' || state === 'title')) {
        if (intro) {
          introduction(dt);
          requestAnimationFrame(loop);
          return;
        }
        if (state === 'play') {
          accumulator += dt;
          while (accumulator >= 1 / 60) {
            // As on the tram, let the city run faster during an idle platform wait.
            const waitingTrain = operators.active === vessels.rigs.rail && vessels.rigs.rail.waiting;
            const steps = input.forward || input.right ? 1 : passage.waiting >= 0 ? 10 : waitingTrain ? 5 : 1;
            for (let i = 0; i < steps; i++) {
              advance(1 / 60);
              if (passage.waiting < 0 && (!waitingTrain || !vessels.rigs.rail.waiting)) break;
            }
            accumulator -= 1 / 60;
          }
        } else if (dt > 0) {
          titleTime += dt;
          synchronizeTram(w, port.tramPosition, titleTime);
          life.step(dt, titleTime, { ...port.start, car: null, speed: 0 }, 0);
        }
        refresh(dt);
        counter += dt;
        count++;
        if (counter >= 1) {
          fps = count / counter;
          count = counter = 0;
        }
      }
    } catch (e) {
      if (!renderError) {
        renderError = true;
        fail(e);
      }
      return;
    }
    requestAnimationFrame(loop);
  }
  await opened;
  load(0.97, 'Lighting the waterfront');
  refresh();
  await nextFrame();
  if (saves.slot) {
    $('begin').firstChild!.textContent = 'Continue ';
    if (
      saves.slot.story.wanted ||
      saves.slot.story.free ||
      saves.slot.story.seconds > 0 ||
      saves.slot.story.chapter === 5
    )
      $('roam').hidden = true;
  }
  $('load').hidden = true;
  $('playmenu').hidden = false;
  const summary = () => ({
    state,
    intro,
    tick,
    fps,
    quality,
    first: view.first,
    player: snapshot(),
    goal: story.goal(target()),
    duty: operators.active?.id ?? null,
    transit: passage.info(),
    traffic: life.traffic.length,
    area: w.solids.length,
    calls: renderer.info.render.calls,
    tris: renderer.info.render.triangles,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
  });
  if (qa)
    Object.assign(window, {
      __streets: {
        summary,
        w,
        interiors,
        saves,
        port,
        passage,
        drives,
        life,
        player,
        story,
        recreation,
        pads,
        sportTick,
        law,
        view,
        hud,
        after,
        outing,
        operators,
        fx,
        atmosphere,
        save,
        reset,
        reload,
        advance,
        input,
        refresh,
        show,
        renderer,
        start,
      },
    });
  requestAnimationFrame(loop);
}
launch().catch(fail);
