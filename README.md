# Porto Lume

**[Explore the waterfront in 3D](https://george3232-foo.github.io/porto-lume/)** · [Watch Platform 1](https://george3232-foo.github.io/porto-lume/?view=station) · [Follow the tugboat circuit](https://george3232-foo.github.io/porto-lume/?view=tug)

A working harbour in miniature, built in Blender and animated in Three.js. Ride alongside the tram, watch passengers board the train above Via Marina, or follow the tug as its wake curls around the ends of the basin. Twelve camera positions cover the streets, station, airfield and docks.

[![Blender render of Porto Lume, with the harbour in front, the tramway through the centre and the elevated railway behind the market](.github/porto-lume.webp)](https://george3232-foo.github.io/porto-lume/)

## Explore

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

- **[Animated city ZIP](https://george3232-foo.github.io/porto-lume/Porto-Lume-ThreeJS.zip)** — extract and run `python3 start.py` (Windows: `py start.py`) to open a local copy. All assets and fonts are included. Press Ctrl+C in the terminal to stop the server.
- **[Editable Blender scene](https://github.com/george3232-foo/porto-lume/raw/refs/heads/main/R-TN%20Fleet.blend)** — the static city, all eleven vehicles, four packed textures and the studio cameras. Created with Angelo / Blender 5.3.1. [Full-size Cycles render](Porto%20Lume.png) (3400 × 2500).
- **[Base model (GLB)](https://george3232-foo.github.io/porto-lume/Porto-Lume.glb)** — Y-up, metres, with the paint embedded. The web app adds the coaches, moving passengers, drivers, traffic and water effects at runtime.

## Run and build

Use Node.js 24 with npm. The packaging step also uses Python 3. The exported assets are included, so the web build runs independently of Blender.

```sh
git clone https://github.com/george3232-foo/porto-lume.git
cd porto-lume/web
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

[Porto Lume: Under the Sun](OPEN_WORLD_PLAN.md) records the design, [ten-phase roadmap](OPEN_WORLD_PLAN.md#23-development-roadmap) and [Phase 1 checklist](OPEN_WORLD_PLAN.md#24-phase-1-the-first-streets). Start with **Resume here** for the latest progress.

## How it works

- [`source/`](source/) contains the modelling, paint, layout, camera calibration and export scripts. The [design notes](BUILD_PROMPT.md) trace the project from the red hatchback to the full waterfront. Some Blender authoring scripts expect a working directory, installed fonts or local QA tools; the completed scene opens directly.
- [`web_capture.py`](source/web_capture.py) reads the mesh loops, UVs and packed textures. [`web_pack.py`](source/web_pack.py) groups 260,648 triangles into 81 batches and corrects the front wheels for straight travel in the web edition. The Blender car retains the original steering pose.
- [`routes.ts`](web/src/routes.ts) coordinates a 48-second cycle with two station stops. [`train.ts`](web/src/train.ts) and [`crowd.ts`](web/src/crowd.ts) synchronize the two coaches, sliding doors and passengers. [`harbor.ts`](web/src/harbor.ts) uses the tug's recent positions to place foam in the water as the boat turns.
- The viewer uses `SRGBColorSpace`, `NoToneMapping` and `PCFSoftShadowMap`. The GLB uses `KHR_materials_unlit`; the viewer applies flat `MeshLambertMaterial` shading with the same sRGB texture in the diffuse and emissive channels. Emissive shares are 0.81 for vehicles, 0.53 for water details, 0.42 for people and gardens, and 0.295 for town geometry. Atlases are 4096 × 4096, 4096 × 2048 and 2048 × 2048.

[`npm test`](web/test.mjs) checks 19 scene poses and 2,880 samples across the loop, including vehicle clearance, pedestrian crossings, eight crossings through open train doors, tug speed and the loop boundaries. A full harbour plan frame measured 105 draw calls and 281,728 rendered triangles in Chromium. The visible count varies with the camera.
