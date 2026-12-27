# Phase 9 · Under the Sun

## Intent and release bar

Ship a complete branch of Porto Lume in which a returning player can play the eight chapters in §10, change who wins the harbour, load each checkpoint and keep playing after the credits. A fresh player can take the original train opening and five jobs first. Avoid forcing a completed player through the tutorial again.

## Constraints observed on 28 Dec 2026

- Start at `170b583`, after the independent Land, Sea and Air archive. Local branch `game/under-the-sun`. No publishing.
- Node 24.19.0, npm 12.0.2, TS 5.9.3 strict ES2022, Three r180, Vite 7.3.8, no dependency changes. Local GPU GTX 1650. Browser preview 5208, extracted launcher 5210. Leave `/`, original art and the single Blender file alone.
- Journey.chapter 0…5 has strict constraints on part, best, free, night and wanted. It owns the opening jobs and those old save rules must remain intact. Use a separate, validated campaign record after fleet. Keep v1 and all six earlier key sets. An older save starts with no campaign progress. Both the browser and portable file must round-trip it.
- The engine is a 60 Hz simulation. Player radius, street kerbs, physical shopping counters, real cruising cars and the actual law system govern play. The render loop and phone have no authority to award during a cut or animate a second clock. GPS manual override, time trials, transport, fleet, dispatch, normal jobs and outing cannot compete with a live campaign route. Preserve free movement, changing view, normal purchases, gear, weather and music.
- North is negative Z, street spacing about 50 m. West pier contact x 35…44 z 10.1; Alba at (94,9.7); garage forecourt (−54,−18); police (108,−63.5); bookshop (57,−463.6); bank (57,−409.6); farm (548,−386); check access with the actual scene. Reuse venue approach routing. Never require walking through a wall or driving a foot-only waypoint. When the player is in the wrong mode explain what to do.
- Baseline at 840×546 High: 149 calls and 439,797 triangles at Centrale; 250 and 597,215 during an aerial crossing. Keep original mesh, textures, filtering, moving light, shadow and quality controls. Target no extra scene passes while inactive. Use the existing player camera, scale, lighting and weather. No remote resources, model generation or new music.

## Playable design

- Story shortcut on the phone and Z on keyboard. Introduce the case from the title copy and from the fifth original job. A paused opening job may be set aside before the campaign; an active shift, ride or live pursuit must finish first.
- The case: a forged change of ownership would turn public berths and farm access into a private marina. Use dialogue from named local characters. Each chapter needs a material change of play, a location, a direction and a consequence. Let players see the stakes before choosing.
- A New Arrival: a manifest reaches the bakery, then Alba at the pier. Give tangible proof to carry in the world. Protect ground-floor interactions from players upstairs.
- Making a Living: collect a load by vehicle and drive it across the city; the cargo leads to a missing page. The Night Circuit: run Costa’s marked timed street gates. Bring in the actual night sky. Failure returns to the start gate; save the remaining time between gates. Avoid an impounded-car dead end.
- Trouble at the Docks: steal back a missing slip, sort a torn shipping strip and move the slip to one of two contacts. Police response should come from the actual search simulation. Friends in High Places: meet a hotel insider at the financial district, decide whose copy to keep and make the handoff.
- The City Divided: choose a crew with sufficient trust. Seven distinct standings: Bellini Group, Molo Tre Union, Costa Racing Club, Vesper Crew, Police Department, Aurora Hospitality, Valle Cooperative. Show positive and negative changes. Earlier decisions open and close options. Ensure a viable option on every path.
- The Big Score: obtain equipment/authority at the selected crew’s location, make the pickup and reconstruct the deed, then escape through a route and pressure level shaped by the crew. Require real movement and interaction. Mistakes and police detention have a recovery path. No real-world heist techniques.
- Under the Sun: decide who gets the deed and deliver the verdict personally. Multiple distinct, reachable conclusions with dialogue, lasting benefits and an ending archive. Permit replay without deleting the rest of the save or duplicating a checkpoint payment.
- The phone is a diegetic casebook. Give it original harbour artwork, chapter progress, large readable task and button, speaker dialogue, choices with consequences, crew table, resume/suspend, ending view and a bounded replay action. Palette: ink #0b293b, pale paper #fff1d2, amber #ffc567, teal #74e2ca. Use local Outfit. Avoid any scroll trap in short landscape. Distinguish selectable, locked and concluded chapters by text as well as colour. Support reduced motion.
- Use the existing inventory carry pose, pier character, grounded contact markers, map pin and counter staff. Use a text prompt and the established gold interaction button. The casebook and menus freeze simulation. No input should bleed across a modal transition. Respect stamina, visibility, pause, pursuit and weather. Use the existing bell for toasts.
- Narrative state is a small deterministic graph. Validate stage, bounded timer, choice feasibility and completion against the same data as play. Derive trust, accessible options, route and pay from committed decisions. No serialized HTML. Reject invalid subobjects, incompatible jobs, skipped fields and made-up endings. Commit reward and progress together. Save when the player accepts, chooses, completes, suspends or retries. Holding a key must never pay twice.

## Verification gates

1. Use the integrated simulation and original collision world to check stops, real routes, timeouts, vehicle/on-foot boundaries, arrests, valid alternatives, dialogue choices, both puzzles, trust, all endings, replay and ledger totals. Check bad input, old saves, portable import and full-wallet failures.
2. Exercise production Chromium with real click/key events, both views, save/reload, map and story, one full branch, touch portrait/landscape and modal rotation. Use selected starts for long trips when explicitly labelled. Record screenshots. Check earlier gameplay, original showcase and sound with the established regression scripts.
3. Run strict TS, npm test, npm run test:audio, production build, changed-file formatting and whitespace checks. Compare GLB/Blend hashes. Test extracted loopback pages, external resource list, LAN download and ZIP bytes. Preserve earlier archives. Record actual numbers and limitations before ticking §32.

## Release observations

The casebook is accessible from Free roam without replaying earlier work. The last decision changes contract pay and the epilogue. The sight of the harbour remains consistent across endings. Flight and road visibility baselines use seven fixed camera poses. See [measurements and scope](OPEN_WORLD_PLAN.md#phase-9-verification).
