# Porto Lume · Phase 2 · Living Waterfront

27 December 2026 · Branch `game/living-waterfront`, based on `2bf5247`. Read the [development roadmap](OPEN_WORLD_PLAN.md#23-development-roadmap). Keep Phase 1 available on its release branch. Leave the original GLB, Blender document, public showcase and its 48-second loop intact.

## What the player should be able to do

Walk from the station, watch people use a crossing while cars obey signals, board a working public service, watch the coast go by, get off, and continue a job on foot or in a vehicle. Reuse the three personal vehicles and the two available road/rail services. Keep all five introductory jobs completable, from the real station spawn to Alba with live collisions. This is the first playable Living Waterfront build. The citywide schedule, additional districts, bus driver jobs and train operation belong to later work.

## Evidence and constraints

- Toolchain here: Node 24.19, TypeScript 5.9.3 strict, Three 0.180.0, Vite 7.3.8 and Chromium 147 with WebGL 2. Tests compile ES modules via esbuild. The launcher must serve relative URLs on any static origin.
- The single 30,897,600-byte GLB supplies 260,648 triangles and 81 batches. Keep all three full-size atlases: 4096², 4096 × 2048 and 2048². Decode one bitmap at a time. Reuse materials and instanced meshes. No remote assets, music, rendering services or new Blender files.
- The Phase 1 route on a GTX 1650 started at 97 draws and 317,155 triangles, High, 840 × 546. Target fewer than 130 draws at that viewpoint; retain street detail, sRGB, no tone mapping and the existing mobile settings. Avoid allocating meshes or textures on each frame. Simulate at 60 Hz. One browser at a time, memory is constrained.
- The scene has 20 blocks, 30 main grid intersections, 780 collision boxes after the base build, 70 original people, 86 additional residents at initial spawn and 25 road vehicles. The original showcase keeps its scripted cycle. Movement in game mode uses metres, +X east, -Z north, heading zero north, positive yaw clockwise.
- Crossroads sit on X = −134, −80, −32, 32, 82, 134 and Z = 1.7, −46, −96, −146, −196. Half-width 5.4 m. Zebra stripes are 6.65 m from the centre; stop lines are 8.08 m away. Pavements rise 0.12 m outside the old waterfront. The existing poles at ±6.08 m sit on diagonally opposed corners. Use exactly the same junction indices for signals and drivers.
- Measured bodies: Harbour 08 is 6.42 × 2.54 m including trim, door leaves at local X −1.26 to −0.47, Z 1.01 to 1.08. Old Town 3 is 6.88 × 2.18 m, running at Z −1.02, vestibules ±2.456 m along X. Line 3 already stops at X 14.23, −128 and 128. The passenger train pauses at Centrale every 48 s; the doors clear the coach entrances before boarding. The existing elevated track ends outside the playable district. Preserve its timetable and station exchange.
- Via Marina narrows from 10.8 m to 8.6 m around the original port between X −24 and 24. The tram uses the northern track. The parallel traffic lane is at Z 2.03. The R:TN and truck occupy their southern bays. Leave room for the existing painted crossings and stairs. The Phase 1 truck height envelope was 3.1 m and the minimum measured overhead clearance 3.61 m.

## Junctions and street traffic

- Add one authoritative simulation-clock signal function; stagger adjacent lights. Use green, amber, then an all-red clearance interval. Hold both approaches red during clearance. Never issue two perpendicular greens. Add bright emissive lenses to the visible poles; retain the gold coping and housings. Restore the phase from the saved clock.
- Braking uses the distance of the leading bumper from the stop line, advance speed, stopping envelope and room to clear a junction. Never demand an emergency stop in the middle of a committed turn. Do not apply a signal to another street. Unsignalised intersections keep conflict reservations. Keep pedestrian priority and a safety margin for a player already entering the junction.
- Vary pace, acceleration and gaps. Test that queues start after the signal changes. Avoid hard-coded teleports or deleting live vehicles to clear obstructions. Where practical use a bounded lateral pass around a stopped car on wide clear straights; abort before oncoming traffic or a turn. Do not pass in the rail corridor or through an occupied crossing.
- The player's controls remain free. A patrol can pursue despite red lights. Keep normal contacts, health loss for hard collisions, sight-based pursuit and arrest functioning. Test a full drive with live vehicles and the correct physical tram positions.

## People

- Add pedestrians who approach crossings, wait on the pavement, watch conflicting traffic, then cross at a marked zebra. Cars must yield until the person is clear. Use `signalAt(i,j,horizontal,t)` from `signals.ts` returning `green`, `amber` or `red`. Horizontal refers to the direction of movement. Extra walkers and residents can use the current instanced character batches. Keep close-up variations and small props, movement related to distance travelled and visible reactions to an approaching vehicle.
- Show a range of local activities on the waterfront: stopping at a destination, talking to a neighbour, carrying shopping, pausing at a bench or reading a phone. Retain the original animated station and harbour casts. Avoid overlap with seats, trees, the player and shop facades. Keep continuous leg phases and clean transitions to idle.
- At bus and tram stops give waiting passengers a place on the pavement. Coordinate the exchange with actual dwell and doors. Draw simple original stop markers using the established petrol, warm ivory and gold palette, service number and the correct stop location. Reuse the central shelter and the train platform.

## Passenger service

- The actual Harbour 08 city bus follows the existing outer loop: waterfront eastbound, north to the upper road, westbound, then back to the waterfront. Dwell at five marked stops. Stop before opening doors, close before moving, and respect the signal controller and vehicles ahead. Publish current stop, upcoming stop and door position with the traffic state. Use distance along the continuous circuit. Reuse the original bus and wheels. The tram uses its existing reversible 96 s shuttle with 48 s between visits to Centrale, 4 s at either terminus.
- Provide interchange at Centrale. Use `F` / `E` or the contextual touch action when near a stop, including before arrival. Explain the service and fare. Allow cancellation. Board when actually stopped, charge once, and keep a safe position for reload. Give pedestrians and drivers immediate priority over the waiting action if they leave the stop. Disable boarding during a race, timed delivery or active pursuit.
- An onboard passenger rides with the real vehicle. The map, camera, scenery and stop status advance together. Support looking around, changing perspective, pausing and touch. Prevent the player from walking through or steering the service. Provide a reliable exit on clear pavement; a blocked platform must never strand the player. Reuse the previous safe platform on reload so a player cannot respawn on live rails. Snapshots must remain compatible with Phase 1.
- Use game-time minutes/seconds or the next-stop name for live information. Do not promise an exact bus arrival when traffic and the player can cause delays. Label services and stops in the map. Keep the HUD compact in portrait and landscape.
- Preserve the current 59° base camera and damping rules, 1.61 m on-foot eye and per-vehicle seats. Use an occlusion-tested boom, controlled exterior follow and passenger perspective. Avoid opaque windshield obstruction. Use existing synthesis for bells/door sounds. Use the same sunset and night response as the host game.

## Personal vehicles

- Improve the existing entrance and exit sequence. Keep the collision-checked exit options, tighten approaches through a real door side, favour a reachable side and avoid passing through a wall to board. Animate the panels during entry and exit. Preserve three existing first-person instruments and the handlebars, steering, braking, lights and driver posture. Re-test the 60 Hz controller and all three vehicle rigs.

## Verification

1. Run the ordinary `npm test` showcase loop and the full Phase 1 story with the actual new traffic, transit and pedestrians. Keep failures visible. Check time trial, pursuit, arrest, save/restore and delivery deadline. The full run must complete without resets, goal teleportation, removing civilian collisions or suppressing schedule updates.
2. Assert signal exclusivity, stop, release, crosswalk usage, safe waiting, movement of the traffic pool, and passenger dwell/door timing across complete cycles. Test both services with a fare, a cancelled request, and safe alighting. Check actual stop points for approach clearance.
3. Run strict TypeScript, production build, ZIP integrity and launcher checks. Test the game and original viewer separately on port 5208. Use full-resolution Chromium and look at captures of the contacts, streets, signage, map and riding view. Verify view, keyboard, pause, waypoint, storage reload, simultaneous touch steering and looking, and mobile layouts at 360 × 640, 390 × 844 and 412 × 915 in both orientations.
4. Report measured evidence in `OPEN_WORLD_PLAN.md`, include the remaining scope, and leave separate local Phase 1 and Living Waterfront artifacts. Do not change the public deployment without a release request.

## Open risks

- More yielding can produce a permanent queue. Record which traffic moves over several cycles, then diagnose the exact positions of any stopped vehicles. Allow a stopped tram to depart before crossing the track.
- Bus and tram doors face different kerbs. Check the actual transformed geometry before placing signs or boarding actors. Place markers outside the walking path. Timing changes will change which traffic the story driver encounters; change driving decisions where needed without disabling contacts.
- Mobile testing here is browser emulation; do not infer device GPU or battery performance. Citywide clocks, schedules, a larger railway and further public services remain future additions.

## Completion record · 27 December 2026

[Acceptance results and limits](OPEN_WORLD_PLAN.md#phase-2-verification) include the story, passenger interchange, stress run, boarding geometry, cameras, mobile layouts and offline launcher. Phase 1 stays on `game/first-streets`; this build stays local on `game/living-waterfront`.

- Deviation from the initial passenger layout: the original palm at Centrale occupies the direct tram-door approach. The player waits at (10.855, −3.39), west of the palm. Other passengers pass to its east. Lido uses the eastern vestibule; Centrale and Costa Bella use the western vestibule. The original GLB stays intact.
- One reversible tram timetable now drives visuals, physics, door timing and a 4.8-second lookahead at rail crossings. The bus follows traffic and stops for 5.4 seconds. The accelerated wait runs ten fixed substeps while the player stands still.
- First-person views use open-window cabin geometry, seated riders and a next-stop display. The game keeps the original painted shells for exterior views. Passenger saves use the existing v1 format and checkpoint a safe platform.
- A short station sample in Chromium 147 on the GTX 1650 at 840 × 546, High, measured 58.1 FPS, 98 draw calls and 320,895 submitted triangles. Frame rate varies by view and device.
