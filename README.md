# Porto Lume

**[Explore the waterfront in 3D](https://george3232-foo.github.io/porto-lume/)** · [Watch Platform 1](https://george3232-foo.github.io/porto-lume/?view=station) · [Follow the tugboat circuit](https://george3232-foo.github.io/porto-lume/?view=tug)

A working harbour in miniature, built in Blender and animated in Three.js. Ride alongside the tram, watch passengers board the train above Via Marina, or follow the tug as its wake curls around the ends of the basin. Twelve camera positions cover the streets, station, airfield and docks.

[![Blender render of Porto Lume, with the harbour in front, the tramway through the centre and the elevated railway behind the market](.github/porto-lume.webp)](https://george3232-foo.github.io/porto-lume/)

## Under the Sun · City Expansion

**[Play locally](http://localhost:5208/game/)** · [Local offline ZIP](http://localhost:5208/Porto-Lume-ThreeJS.zip) · [Phase 3 brief](PHASE_3_BUILD_PROMPT.md) · [Development roadmap](OPEN_WORLD_PLAN.md#23-development-roadmap)

The local build includes the original showcase at `/` and the game at `/game/`. The GitHub Pages links above refer to the published showcase. Run the local build as described below. To play from the extracted ZIP, start `start.py` and choose **View settings → Play Under the Sun**. The launcher uses loopback port 5210 when available.

Start the story on Platform 1 at Centrale. At the gold arrow, turn right, descend the steps and follow the map east to the bakery. Go upstairs to room 12. The red R:TN, a Riva scooter and a blue Relay truck all have working driver views. The five jobs take you through the garage, Levante petrol station, a ten-gate night race and a police pursuit. Break line of sight and stay clear for six seconds, then meet Alba on foot. **Free roam** starts next to the hatchback on a fresh save.

| Game controls | Action |
| --- | --- |
| WASD or arrows | Move, steer, accelerate, brake and reverse |
| Mouse or drag / V / R / hold C | Look / change perspective / centre camera / look back |
| Hold B / hold Shift / Space | Walk / sprint / jump or handbrake |
| F or E | Enter, exit, ride transit, eat at Caffè Luna, rest at home or use the garage |
| L / H | Lights / horn |
| M / Esc or P | City, Waterfront and Transit maps / pause, save, load and settings |

On a touchscreen, steer with the left stick and drag the scene to look. Tap the minimap for directions. The action button changes with your surroundings. Low, Medium and High settings change screen resolution and shadows; the GLB textures keep their authored sizes. The game uses sRGB output and no tone mapping, with PCFSoft shadows at Medium and High.

**Saving:** one slot per browser and origin, mirrored in localStorage and IndexedDB. Use **Save game** while stationary or rely on checkpoints, vehicle transitions and periodic saves. Return to the same address and port to continue. A different host, a private window or deleted browser data can make the slot unavailable. **Return to road** resets the current objective. **New story** requires confirmation and replaces the slot.

### Exploring the city

Open **M** or tap the minimap. Choose a name or a pin for turn guidance. **Waterfront** zooms in on the old harbour streets; **Transit** shows the bus and tram stops. Use **Clear route** to return to the current story objective. You can also tap an unmarked street to set your own waypoint.

| Destination | What to look for |
| --- | --- |
| Piazza dell’Orologio | Head north into Centro Storico. Leave the car on the south side and walk past the market stalls to the clock tower. |
| Torre Aurora | Follow the avenue to the financial district. The tower rises above a plaza with fountains and shaded benches. |
| Parco degli Aranci | In San Marco, walk through the orange grove, then head east to the school tennis court. |
| Ponte del Sole | Follow either outer avenue north onto the A1. The divided road bends past the hills and crosses the river. |

The city now has 74 blocks, 11.555 km of roads and 71 drivers. The title tour visits all four destinations after the harbour. The browser’s reduced-motion setting keeps the opening camera at the waterfront.

### Riding the waterfront

Open **M → Transit** or tap the minimap and choose **Transit**. Select a stop name to guide the player to that kerb. At Centrale, the turquoise **08** stop is by the harbour shelter. The coral **03** stop is across Via Marina by the tram tracks.

| Service | Route |
| --- | --- |
| **08 · Harbour bus** | Ponente → Centrale → Molo Tre → Monte Alto → Borgo Ovest → Ponente |
| **03 · Old Town tram** | Lido ↔ Centrale ↔ Costa Bella |

- At a stop, use **F**, **E** or the gold action button to board. If the vehicle is away, this starts a 10× wait. Use the button again or leave the stop to cancel. You pay **€2** when the doors open and you board.
- During the ride, use **V** for the cabin or exterior view. Use the action button to request the next stop, cancel a request or get off while the doors are open. If the pavement is blocked, the request carries over to the next clear stop.
- An onboard save resumes on foot at the last clear platform with the fare already paid. Timed deliveries, races and active pursuits disable boarding. Both services are passenger-only.

### Verification

[City Expansion checks](OPEN_WORLD_PLAN.md#phase-3-verification) include the five jobs, the earlier [waterfront tests](OPEN_WORLD_PLAN.md#phase-2-verification), a continuous bus, tram, driving and walking tour, camera and lane clearance, and a saved game on the bridge. Chromium 147 on the GTX 1650 at 840 × 546, High, measured 58.45 FPS, 124 draw calls and 387,975 submitted triangles at the station. Short samples at the clock tower, downtown, park and bridge measured 59.34, 58.76, 58.81 and 58.78 FPS respectively. Frame rate varies by view and device. Touch and layout checks used Chromium emulation.

## Explore the original showcase

Use a WebGL 2 browser. The first visit loads a 30.9 MB model with its painted textures. On slower devices, lower **Shadow detail** in the settings menu.

| Action | Mouse, touch or keyboard |
| --- | --- |
| Orbit / pan / zoom | Drag / right-drag or two fingers / scroll or pinch |
| Follow a vehicle | Click or tap it; drag to release |
| Change camera | Camera menu or **←** / **→** |
| Pause or resume | **Space** or the playback button |
| Change speed | Tap the speed control for 1×, 2× or ½× |
| Reset / full screen / hide controls | **R** / **F** / **H** |

## Downloads

- **[Public showcase ZIP](https://george3232-foo.github.io/porto-lume/Porto-Lume-ThreeJS.zip)** — extract and run `python3 start.py` (Windows: `py start.py`) to open a local copy. All assets and fonts are included. Press Ctrl+C in the terminal to stop the server.
- **[Editable Blender scene](https://github.com/george3232-foo/porto-lume/raw/refs/heads/main/R-TN%20Fleet.blend)** — the static city, all eleven vehicles, four packed textures and the studio cameras. Created with Angelo / Blender 5.3.1. [Full-size Cycles render](Porto%20Lume.png) (3400 × 2500).
- **[Base model (GLB)](https://george3232-foo.github.io/porto-lume/Porto-Lume.glb)** — Y-up, metres, with the paint embedded. The web app adds the coaches, moving passengers, drivers, traffic and water effects at runtime.

## Run and build

Use Node.js 24 with npm. The packaging step also uses Python 3. The exported assets are included, so the web build runs independently of Blender.

For City Expansion, run these commands in the local `game/city-expansion` checkout. The public `main` branch contains the showcase.

```sh
cd web
npm ci
npm run dev
```

Open [localhost:5208](http://localhost:5208/). Stop the development server before starting the preview on the same port.

```sh
npm test
npm run build
npm run preview
```

The build writes the site and downloadable ZIP to `web/dist/`. The [Pages workflow](.github/workflows/pages.yml) tests and builds each push to `main`, then publishes that directory to GitHub Pages. The archive includes the Three.js and Outfit license files.

## Open-world game plan

[Porto Lume: Under the Sun](OPEN_WORLD_PLAN.md) records the design, [ten-phase roadmap](OPEN_WORLD_PLAN.md#23-development-roadmap) and [Phase 3 checklist](OPEN_WORLD_PLAN.md#phase-3-acceptance-criteria). Start with **Resume here** for the latest progress.

## How it works

- [`source/`](source/) contains the modelling, paint, layout, camera calibration and export scripts. The [design notes](BUILD_PROMPT.md) trace the project from the red hatchback to the full waterfront. Some Blender authoring scripts expect a working directory, installed fonts or local QA tools; the completed scene opens directly.
- [`web_capture.py`](source/web_capture.py) reads the mesh loops, UVs and packed textures. [`web_pack.py`](source/web_pack.py) groups 260,648 triangles into 81 batches and corrects the front wheels for straight travel in the web edition. The Blender car retains the original steering pose.
- [`routes.ts`](web/src/routes.ts) coordinates a 48-second cycle with two station stops. [`train.ts`](web/src/train.ts) and [`crowd.ts`](web/src/crowd.ts) synchronize the two coaches, sliding doors and passengers. [`harbor.ts`](web/src/harbor.ts) uses the tug's recent positions to place foam in the water as the boat turns.
- The viewer uses `SRGBColorSpace`, `NoToneMapping` and `PCFSoftShadowMap`. The GLB uses `KHR_materials_unlit`; the viewer applies flat `MeshLambertMaterial` shading with the same sRGB texture in the diffuse and emissive channels. Emissive shares are 0.81 for vehicles, 0.53 for water details, 0.42 for people and gardens, and 0.295 for town geometry. Atlases are 4096 × 4096, 4096 × 2048 and 2048 × 2048.

[`npm test`](web/test.mjs) checks 19 scene poses and 2,880 samples across the loop, including vehicle clearance, pedestrian crossings, eight crossings through open train doors, tug speed and the loop boundaries. A full harbour plan frame measured 105 draw calls and 281,728 rendered triangles in Chromium. The visible count varies with the camera.
