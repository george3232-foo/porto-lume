# DriveCAr | R:TN red three-door

## Target

Build a native, editable exterior in the currently open Angelo window. Use the same model for all views.
Acceptance: the silhouette, panel divisions, stance, and painted value gradients must read as the supplied car when placed alongside each of the eight originals at its source resolution.
Preserve the angular facets, the red-to-vermilion highlights and plum shadows. Use a new hand-authored texture. Keep the original screenshots completely separate from model shading.

## Reference survey before construction

- 00 16-25-42, 1037 × 422: front wheel centre (272,292), rear (740,292), ground y≈363.
- 01 16-26-03, 777 × 469: rear plate centre (363,217); six defogger lines, two copper rails, pale sticker on left.
- 02 16-26-25, 929 × 416: opposite side; handle and trim repeat; no contrasting repair patch on this door.
- 03 16-26-38, 704 × 434: headlight centres (183,249) and (444,256); hexagonal emblem; tow eye on viewer right.
- 04 16-26-50, 871 × 432: low front three-quarter, rear wheel centre (654,320). Treat as the main view.
- 05 16-27-13, 780 × 382: mirrors span y≈4…337, black hood intake 16 × 89 px, tilted red roof flap.
- 06 16-27-26, 801 × 485: elevated driver-side rear view; gold traces and a blue-grey repair patch near the trailing lower door edge.
- 07 16-27-39, 777 × 449: opposite rear quarter; white auxiliary lamp below bumper, short exhaust on the other side.
- Images show no cabin detail through the glass. Use opaque, graded glazing with painted reflections.
- View 00 pixel samples: door #8D2022, shoulder #E12E28, hood rail #FA4738, side glass #483C45, window seal #1D1D1D, tyre #1E1F1E.
- View 03 windshield down the centre: #524950 → #807579 → #B4B0AC → #D5D8D1 → #F0F6F1 → white.
- View 01 hatch glass near #232122, tail lenses #892220/#6F221F, bumper #352C31.
- Backdrop varies from #232323 at the top to #383838 near the foot of the frame.

## Reconstruction and units

- See source/solve.py: robust joint fit of symmetric landmarks and eight perspective cameras with variable crop and roll. Use the fit as a construction guide. Some points are estimated, occluded or observed at different positions on a bevel.
- Initial fit: 267 observations, median reprojection residual 1.28 px. Refined survey: 309 observations, median 1.27 px. These figures describe reference calibration only.
- Design coordinates: positive X toward the hatch, positive Z up; right in side view is aft. Negative Y is the side carrying the patch. Centre the datum midway between the axles.
- Use 468 construction units between axles and 5 mm/unit, giving an assumed 2.340 m wheelbase. External length about 4.1 m, roof height about 1.62 m including the lean, plus antenna.
- Estimate tyre radius ≈72 units, tread centre ~180 off centre, outside dust cap about 200. Increase clearance locally if needed. Four tyres meet Z=0.
- Body relative to suspension: observed small lean (~1.4° roll) visible in both head-on views. Level the axles and put this angle into the body mounting; allow the suspension gap below the wider rear arch.
- Belt seam endpoints in fitted units (longitudinal, absolute lateral, height): (63,202,166), (383,208,182). Sill (116,192,61) to (344,194,65).
- Side window perimeter (100,181,199), (206,134,307), (390,134,301), (433,156,242), (407,163,223), (367,167,219).
- Upper roof ends in a raised trailing crease at (443,129,316), hatch drops to (625,188,194). Glass lower edge is forward of the trailing lip, near x=575.
- Front corner of hood (-150,160,156); amber flank marker about (-111,178,119); main lens about (-155,128,117).
- Centre the roof aerial near x=175. It ends around (245,0,359). Roof panel ends near x=312 at z=326.

## Modeling sequence

1. Save a reversible copy of the incoming scene. Keep startup objects intact and isolate them from the product.
2. Construct the red shell from shared vertices, with panel-tone changes at the hood spine, hood cut, fender ridges, belt, kick-up and sill.
3. Shape the real wheel openings with stepped, dark arch extensions and a linked rocker on each side. Include the inner arch shadow and underfloor.
4. Define the canopy with a pinched front, almost flat roof, small A-post quarter windows and clipped rear corners. Inset dark glazing and thick header.
5. Check side, end, top and raised views. Adjust foreshortening, track and tyre clearance before detailing.
6. Revolve faceted wheel profiles, with sidewall steps, inner rim, pale convex disc and concave centre. Keep four independent axle pivots.
7. Model the bumper profiles, returned ends, red lower aprons, recessed grille, round bezels, white lenses, emblem, amber indicators and tow loop.
8. Build the segmented tail lamps and surrounds, offset reflector, reverse light, exhaust, front and rear plates reading R:TN with the distinctive stacked dots.
9. Add two swept mirrors with reflective backs, handles, window separators, seams, roof vent and gasket, aerial, small hexagonal side lights, glass stickers, and the asymmetric patch.
10. Split geometry into logical, named parts under a common root; studio and cameras in their own collection.

## Texture and presentation

- Use a 4096 × 4096 sRGB painted atlas with padded UV islands and hand-authored colour stops. Allocate detail according to visible area. Pack the final image into the blend.
- Author silver gradients in opposite directions in the cap and dish. White highlights at the top of each chrome cap; deeper lower edge. Paint a dark-to-white gradient on the windshield and headlamps. Keep heater rails and window separators sharp at grazing angles.
- Add restrained tonal breakup in paint and tyre faces and small highlights to the lamp optics. Keep broad flat fields clean. Avoid heavy dirt, scratches or rust absent from the references.
- Use Standard display transform, neutral exposure; preserve the sampled sRGB levels with emission-dominant shaded materials and a restrained specular component. Painted sheet metal is a dielectric. Keep rubber and lacquer response distinct.
- Studio: a charcoal vertical falloff, compact dark contact shadows and broad soft key, fill, and edge lighting. The floor must be removable with the studio.
- Match the eight photographed crops via 36 mm sensor, long lens and lens shift from calibration. Camera 04 is the primary reference. Also provide a clear three-quarter view for working in the live window.
- Use Blender's local renderer. Provide a large PNG with the native file and an eight-view comparison with consistent labelling.

## Runtime budget and safety

- Live Angelo hosts Blender 5.3.1 / Python 3.13.13. Both MCPs initially see Scene with Cube, Camera, Light; metric, 1.0, Cycles. Native window 3D region 1566 × 890.
- NVIDIA GTX 1650, ~3450 MiB available at survey. 7.6 GiB system RAM with only ~1.4 GiB available. Avoid concurrent Blender workers; generate texture data tile by tile outside the application. Keep texture GPU footprint close to 100 MiB.
- Keep the object editable and light to orbit: aim below 50k triangles, no subdivision or loaded external libraries, reuse the single texture across finishes. No network dependency or paid generation.
- Run only asset-specific operations in the open window. Blender MCP builds and saves; native Angelo MCP measures and inspects. No changes to extensions or preferences.

## Verification

- Inspect construction, material, and wire views, looking along the sides, end-on, from above, and from both elevated rear angles.
- Run the mesh QA script on the car: normals, closed shells, zero-length edges, loose or duplicate points, grounded tyres, UV validity, overlaps, missing textures, floating or coplanar parts. Investigate errors and any warnings.
- Compare live scene measurements against the design coordinates and inspect wheel/arch gaps. Record actual extents, triangle count, objects and materials.
- Render at the eight original framing ratios and inspect side by side. Check the visible colour fields against the sampled values, and quantify residuals separately from the calibration fit. Revisit glaring differences before delivery.
- Check both plate orientations, the two different doors, the angle of the sunroof, rear lamp orientation, glass marks and six horizontal filaments.
- Verify the final path, embedded texture, dimensions, active camera and visible viewport after saving. Keep the incoming backup separate.

## Limits

- Scale, underside and hidden mechanical interfaces are inferred. No chassis drawings, working suspension, animation, cabin or engine are specified.
- The perspective solver tolerates near-orthographic ambiguities. Use the references to decide competing measurements, prioritising external contour and characteristic details.
## Fleet extension • same live document

Add ten designs of my own to the existing red car scene. Keep one saved project file, with no further milestone files. One collection and one freely movable root per vehicle, no geometry links between different vehicles. Model static exteriors; the shared visual vocabulary comes from the supplied angles: broad coloured facets, small bevels, pearl white reflections, graphic markings, dark rubber, silver recessed hubs and a soft charcoal studio. Use a second authored colour/lettering atlas shared by the fleet. Keep UV borders protected. Keep wheels and small hardware three-dimensional and design both sides and the rear.

- 01  Harbour city bus: jade and cream, route 08 to PORT, panoramic front glass, split doors, many framed side lights, rooftop HVAC and wheel spats.
- 02  Parcel lorry: indigo forward-control cab, butter-yellow tall freight box, winged parcel symbol, roller hardware, side step, mirror arms and rear box doors.
- 03  Orchard tractor: apple-green and warm yellow, large chevron lug rear wheels, oblong hood, stack, fenders, open seat, steering and canopy.
- 04  Dock forklift: persimmon, graphite cage, twin chain towers, slim inset tines, counterweight, LPG cylinder, seat and beacon.
- 05  Tracked excavator: ochre, dark pads, contrasting outline around a raked glass cab, offset articulated arm, hydraulic rams, pins and toothed scoop.
- 06  Tank locomotive: claret and soot, brass courses and whistle, conical chimney, cowcatcher, spoked drivers, valve gear, curved firebox roof.
- 07  Electric streetcar: vermilion and parchment, chamfered ends, clerestory and lattice current collector, single lamp, twin bogies, narrow doors, inset windows and route badges.
- 08  Step-through scooter: aquamarine and cream, sculpted apron, swept cowl, small wheels, tan saddle, mirrors and chrome rack. Pose it upright on its stand.
- 09  Harbour tug: deep blue, orange wheelhouse, pale cabin, flared hull, bow stripes, bollards, side tyre fenders, stack, mast and guardrails.
- 10  Bush plane: bright yellow, dark blue bars, tapering fuselage, high wing, struts, two blades with contrast tips, tall tail and fixed undercarriage.

Arrange in rows with an elevated orthographic overview and charcoal shadows. Choose compact, family-consistent proportions; shapes and liveries are original. Look at every model in the live scene and inspect one-vehicle previews, a full composition and rear angles. Verify distinct vehicle groups and transforms, fit, ground contact, triangle counts, packed images and external path status. Run asset QA per vehicle, assess intentional reuse of trim UVs separately, and correct visible issues. Target <200k fleet triangles, limited texture data and no external assets. Preserve the eight match cameras on the red hatch and keep the overview active. Log the single .blend path after final save.
## Porto Lume | the working waterfront

### Target
Extend the open fleet project in place to a single, busy 3D city scene. The acceptance view is a high, three-quarter view of an entire working port block. Find all eleven original silhouettes in it, each performing a credible job. Keep each editable model and its collection intact. The earlier turntable and fleet lineup were development stages; replace the lineup layout with the city. No saved copies or extra Blender scenes. Static diorama, no route animation.

### Constraints measured in the open file
- Angelo 5.3.1 / Cycles / metres / Standard colour management. 1.1 GiB available and 2.9 GiB GPU free on the GTX 1650 at survey. Generate by district, reuse paint materials, avoid concurrent render processes. Cap environment at about 300k triangles; preserve rich detail with batched meshes.
- The bus and box truck measure 2.545 m across their mirrors; use lanes of about 3.3 m and give them margin on both sides. A tram shoe is 3.897 m above rail. Measured flat contact bands 0.650–0.692 m and 0.627–0.771 m either side of centreline on the tram and locomotive; set rails under them, not at nominal gauge.
- Aircraft is 5.241 by 6.724 m on its wheels. Allocate at least 9 m between the mail station and the end fence. Plane parked on apron; point to taxiway. Tug footprint 5.357 x 2.428 m. Cut a water basin with positive space around it. The tractor and excavator are 2.21 and 1.869 m wide. Leave room for the boom and tine tips.

### Layout and art direction
- Handcrafted coastal port cutaway, approx. 47 x 33 m. X across the boulevard, Y inland, Z up. Armature-free existing roots move as a whole. Dedicated city collection and named subcollections. Wide plinth, deep blue sides with fine edge inlay; blue-grey world, warm sun, cool skylight. Main view looks inland from the front left, 34–43 degrees elevation, orthographic. Frame by projected bounds with clear margin, then set the same orientation in the live viewport. Save detail cameras for street scenes.
- Keep saturated vehicles in focus. Model stucco, shaded bays, warm cream limestone, ceramic roof courses, brass civic details, dark mullions and blue glazing with highlight bands. Use an authored atlas for enamel swatches, window light and graphic signs. No purchased or external assets. Protect UV gutters. Stack swatch coordinates on purpose; pack all maps into the project.
- Rear edge: raised brick and stone depot viaduct with shunter and canopied platforms, produce stalls, trees, people and farm tractor below. Cross street and contrasting tall, narrow shop houses, a hotel sign, street furniture, ornamental facade elements and roofs. Airmail apron with prop plane, ground markings, hangar, fence and windsock.
- Boulevard: red hatchback on the road, jade bus at a stop, parcel truck near the logistics yard, streetcar and overhead contact wire, refuge and zebra crossings, signals, lamps, lane markings and a parked scooter. Use differing vehicle headings where paths permit. Connect streets and paving to the block edges.
- Foreshore: excavator in protected works zone with broken ground, barricades and material stock. Promenade with outdoor seating and pedestrians. Handling wharf with forklift among pallets, containers, a hoist and quay detailing. Blue-green inlet, tug at the waterline, wake and harbor wall. Add enough pedestrians with varied dress, poses, luggage and jobs for the station, shops and waterfront to read as active.

### Validation
- Audit new environment meshes for degenerate, loose, open or inconsistent elements and texture/scale problems. Validate the railheads, tyre patches, tracks, hull and stand with geometry in world space, inspect collision pairs at the vehicles, and save a per-vehicle clearance report. Confirm footprints of the larger buildings and ground contact of pedestrians. Use ray or mesh queries against the actual live data. Check the saved file and image packing in place.
- Inspect city renders from the main and detail cameras. Fix obscured vehicles, intersecting shapes, weak contrast, blank or unreadable areas and stray elements. Aim for a 3k or larger city still and keep the work view navigable. The site is a fictional, compressed working district; road and aviation clearances pertain to the stationary artwork only.
## Porto Lume • animated Three.js edition

Acceptance: open the original diorama in a browser with its camera, colours, signage, silhouettes and detail intact. Movement should be visible immediately in several areas and remain convincing on close inspection. Preserve the native scene. No paid services, image substitutions or network assets.

### Measured inputs
- Live Angelo 5.3.1 scene: 261,480 visible triangles before final contact repairs. Extent 48.19 × 35.19 m. Existing camera centre (-.161,-.025,3.285), azimuth 23°, elevation 36°, 62.088 m across at 34:25. Ground Z=0. Harbour water at -.81 m. Track centres Y=1.02 and 14.98; rail Z=.012 and 4.90. Crossing centres X=-15.21, .17, 9.04, 20.45. Use these for timing, routes and camera focus.
- Actual RGB atlas sizes 4096², 4096×2048 and 2048², 16.5 MB of compressed paint. Retain full native resolution, protected UV borders and sRGB. Do not include studio matte or lights in GLB. Mesh count, material indices and modular batches measured in the active scene. Preserve scale and native pivots, split moving details programmatically at connected shells. Verify against the scene triangle count and piece bounds.
- Node 24.19.0, npm 12.0.2, installed Chromium 147, Playwright Python, available Three.js 0.180.0, Vite 7 and TS 5.9. GTX 1650 ~3 GiB free; about 1 GiB available system memory. Run a single browser for validation. Keep texture upload and process overhead bounded. Reserve port 5208.

### Runtime
- Self-contained client and asset bundle. Expose a normal GLB for other viewers and use the exported scene geometry for the web. Three.js WebGL2, sRGB, no cinematic tone curve. Recreate the bright painted look with warm directional key, cool hemisphere, controlled baked paint contribution and directional shadows. Use flat normals. Full-resolution drawing with capped device pixel ratio and adjustable shadows. Preserve source triangles, lettering and colours at every tier. Target <110 colour draws and an interactive 30–60 fps on desktop GPU, respecting memory limits. Measure actual performance separately on available renderer.
- Art direction: open directly on the orthographic waterfront. Minimal lightweight film controls outside of the action with original civic lettering, a small port emblem, named view shortcuts and an unobstructed hide-UI mode. Mouse/touch orbit, pan and dolly; reset, pause, speed, camera presets, full screen. Adaptive layout including portrait and landscape. No music. Prefer unobtrusive ambient motion over camera movement until a view is chosen.
- Deterministic shared clock and bounded movement. Drive traffic in lanes and on both sets of rails. Use easing at stops; coordinate crossing phases, avoid impossible turns, wrong-way reversing and visible teleports. Move the wharf, construction equipment and parked plane in functional ways. Articulate propeller, wheels, locomotive smoke and other mechanical features where geometry permits. Keep tracks and wire contact. Animate the tug, ripples, wake and buoys. Align wind in the pennants, windsock and vegetation. Stagger gait, direction, body movement, waiting and local errands across the actual crowd. Preserve static and dynamic city parts in paused scenes. No regenerating geometry in the frame loop.
- Verification: compare matching time-zero browser and Cycles shots at a common resolution and report actual differences. Check source/GLB counts, full texture dimensions, draw statistics, movement at multiple times and route boundaries, control operation, no console errors or resource failures. Inspect overview, detail views, 360×640, 390×844, 412×915 and corresponding landscapes. Deliver the production site on the LAN and a portable downloadable build. Record any remaining approximation in the handoff.
### Passenger service and continuous motion revision
- Measurement: the red car's tyre/disc surface axes are -13.3000° from the axle. Remove precisely that yaw in the browser export before rolling; keep the reference car in Angelo unchanged.
- Two short heritage coaches on paired two-axle bogies. The platform extends from x=-7.61 to 1.564, front edge y=13.75, deck Z=5.218. Align the actual doors with the two clear bays between the posts. Dwell at zero velocity, open, alight, board, shut, accelerate. An additional platform camera exposes the working platform through a cutaway. Only the web version has this service.
- Rail, tram, street and delivery routes make full forward trips. Use matched copies across the 48 m cut faces and synchronize wheel rotations. Replace the tug's translation with a forward-only circuit, limiting its turn envelope to the surveyed 6.77 m basin. Generate the wake in world space from historical stern positions; surface highlights and wavelets respond to movement. Buoys mark the navigable margins. Stationary jobs include parked tractor, articulated bucket and lift work cycles. Test the complete 48 s transport and passenger cycle and world contacts at sample times. Wind, water, local gestures and civic clocks can run continuously across the cycle.
