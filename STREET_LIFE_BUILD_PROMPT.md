# Porto Lume · Street life — build brief

## What should change

A player leaving the station in the R:TN should keep seeing neighbours on errands, recognisable cars, shade, changing shop windows and places worth stopping at all the way to the northern edge. Use the quality of the original painted harbour as the reference. Judge this at eye level and at ordinary driving speed on the side streets too. The work belongs in the existing Three.js world on a new local branch from Complete Edition `fbc33c0`.

## Field observations before editing the game

- Drove north from (34.25, −14) to (34.25, −573.34) continuously, under power through 89 simulated vehicles. Ended with 100 health. At z −287.16 the 32 m disc contained zero roaming pavement walkers and zero traffic vehicles. At z −337 and −387 the counts were two walkers, zero vehicles. These counters exclude special groups such as the tennis players.
- In 28 further fixed views (960 × 600), the western edge, school and northern exit each had zero pavement walkers inside 32 m. At the school the composition is all signs, pencils, an empty lawn and pavement. Almost all detail is behind the property line. The financial district has a thin ring of similar dark windows under identical arcades. Long side elevations in the first 190 m are flat shutter grids.
- `life.ts` gives the 54 inland blocks 108 roaming people, on exactly two of four sides. The waterfront grid has its own 20 blocks, several with special uses. `regionalLife.ts` puts only 30 drivers on ten urban circuits, plus 16 with motorway routes and 18 country drivers. Several long north-south links miss a commuter route entirely. The non-bus cars have one common box body and rectangular glass cabin.
- Block dimensions vary from 48–92 m across and 52–80 m deep. Expanded streets have a 5.4 m half-width and ±2.25 m driving lanes. Preserve the ±7.65 m footpath centrelines and all access from the port. Keep the original quay, train platform, tram reservation and loading areas clear. Existing sidewalks are typically 0.12 m above road level. Some use a planted verge at 0.128 m.
- Existing material language: painted sea-green shutters, warm stucco and limestone trim, dark iron and terracotta. In the first-person sample at the school the baseline submitted 133,521 triangles / 66 calls. The west edge reached 515,870 / 222. Keep tests reproducible with live-traffic caveats. See `dist/qa/streetlife/before/`.

## Real streets studied

1. [Visit Genoa, historic shops](https://www.visitgenoa.it/en/node/21751). Confectioners, artisans, small food counters and cloth merchants occupy narrow shop bays. The photographs show multiple depths: overhead lettering, merchandise, a working counter and shelves behind the shopkeeper. Give displays recognisable goods, warm pools of light and separate solid joinery.
2. [Visit Genoa, mediaeval streets](https://www.visitgenoa.it/en/node/4094). The square photograph shows shaded tables and clustered seated customers set back from clear walking routes. The alleys have alternating painted walls, green shutters, hanging laundry and a human scale. Extend detail onto secondary elevations, vary the shutter rhythm and break the skyline over lanes.
3. [Photographic Survey of Barcelona, Sant Antoni](https://www.barcelona.cat/surveyfotografic/en/project/superilla_sant_antoni.html). Streets mix open café tables, groups, low planters and large irregular shade canopies. Treat vegetation, street objects and people as related compositions. Leave sunlit gaps and sightlines at junctions.
4. [Global Street Design Guide, Sidewalks](https://globaldesigningcities.org/publication/global-street-design-guide/designing-streets-people/designing-for-pedestrians/sidewalks/). Separate frontage, clear path and furniture zones. Reference widths: 1.8–2.4 m residential and 2.4–4.5 m busy commercial. Fit the game's narrow kerbs by keeping fixed objects out of the player path, rejecting crowded sites and concentrating larger cafés in setbacks and squares. No claim of municipal code compliance.
5. [Gehl, Kaefer and Reigstad, Close encounters with buildings](https://www.urbaplan.ch/wp-content/uploads/2015/02/jangehl_urbandesign_article-1.pdf). Their Copenhagen comparison found 75% of passers-by turned toward active façades vs 21% at inactive examples. Model stopping, looking, conversing and working as well as walking. These observations inform animation, not a population forecast for Italy.

Source photographs were viewed as references. All shipped artwork is local and original. No new external services, music or dependencies.

## District programme

### The first turn off Via Marina

- Carry the dense visual treatment north immediately. Work on the streets linking the first five jobs, underused garden edges and market approaches. Protect the working shops and entrances.
- Use shallow displays and flowered upper stories, shaded tables, orange sellers, bikes or scooters and time-varying foot traffic. Preserve loading and turning space.
- Leave the authored harbour model, painted textures, vehicles, red R:TN pose and the public showcase alone.

### Centro Storico

- Use the mixed colours of Genoese streets: warm plaster, striped fabric, louvres, hanging signs perpendicular to the wall, colourful flowers, baskets and light strings. Add activity in the alleys as well as at the clock.
- Create small business frontages on former blank sides. Use several depths, window goods, structural frames, sills and an awning casting shade. Never cover operable shop doors or replace named destinations.
- Make a journey through the market different from a drive on a wide boulevard: close groups and browsing, a produce cart and café seats. Include a way to interact on foot.

### Distretto Finanziario

- Keep the high-rise silhouette. Add a more detailed pedestrian level with blade signs, window surrounds, mixed branding, distinctive advertising, shade trees, newsstands, commuters and pavement lunch stops. Keep the Banca Aurora axis clear.
- Make the working day and evening different. Taxi roof lamps and liveries should read from both ends. Consider the east and west approaches as important as the bank forecourt.

### San Marco

- Use a greener residential rhythm, flowering beds, small shade trees with forked trunks, garden detail, parked vehicles, social groups near the school, park and neighbourhood shops. Mix joggers, dog walkers or people carrying groceries into the flow.
- Continue the treatment through the last houses at z −598. Keep the school, orange garden and tennis court legible. The highway itself remains a highway.

## Systems and art direction

- Model different silhouettes for everyday traffic: rounded small car, saloon, estate, commercial delivery van and marked taxi. Shape the nose, shoulders, roof, glass and tail separately. Use sloped windscreens, contrasting pillars, inset grilles, side lamps, bumpers, badges, mirrors, door trim and proper moving tyres with hubs. Preserve the 4.16 × 1.79 m traffic envelope and ground contact on slopes. Paint palette: #dc503b, #e6a735, #138f91, #476f9b, #ffefd0, #7ba768, #913e53, #63bfc6 plus service liveries.
- Add real vehicles to selected underused circuits. Keep the original trip and police logic, allow for junction queues, test for overlaps and minimum travel. Park vehicles only outside through-lanes with static collision, away from turns and pedestrian crossings. Keep the airport route and peripheral terrain intact.
- Fill the missing sides of blocks with scheduled street users. Add people in groups and at specific objects: waiting for lunch, running a stall, seated across a table, walking home or chatting on a corner. A change of activity must be readable from pose, prop and placement. Vary pace, phases, clothing, hair, bags and size. Support night changes and umbrellas in rain.
- Work in metres, Y up; outward wall axes follow the existing masonry frame. Keep attached objects supported, tables and displays above the pavement and awnings above heads. Check proposed sites against the static collision world and retain clear routes for the existing walkers. Give substantial objects physical collision. Keep the world live on both sides of the road.
- Place objects with deterministic spatial rules, not camera-specific if-statements. Repeat a family of fixtures, not a single identical sequence. Surfaces: #f9e7bf plaster, #944339 terracotta, #164957 glazed iron, #133443 deepest recesses, #e7ad49 lettering and warm lights. Use local painted signs and hand-drawn merchandise. Avoid external image or font requests.
- Interact through the existing context prompt (F/E, touch, standard controller). Offer several actual purchases and/or local directions. Use the real wallet and save rules. Existing gameplay takes priority. No forced mission, modal on approach or permanent marker over every stand.
- Extend existing ambience at active streets within the existing audio lifecycle. Keep reduced motion, rain, fog and night lighting. No additional soundtrack.

## Engineering constraints

- Node 24.19, Three r180, TypeScript 5.9.3 strict, Vite 7.3.8. Local GTX 1650 and about 2.6 GiB immediately available system memory at inspection. Keep the 60 Hz simulation and current renderer settings, sRGB, no tone mapping, full atlases, cameras, AA and shadows. Use the current player camera and lighting; no presentation-only effects.
- Use packed geometry and indexed prototypes instanced across the city. Avoid one draw per window, tree, passer-by or car part. Reuse existing material and buffer helpers. Use spatial batches or distance/frustum checks for close work and bound dynamic buffers. Keep collision and placement independent from visibility.
- Aim for <100 extra calls per street view and 60 FPS in short 840 × 546 desktop samples. Report representative measurements and excesses. New art intentionally changes pixels; verify identical camera transforms on displacement-free samples and unchanged original assets. Mobile emulation only measures layout and interaction.
- Preserve saved campaigns, devices, radio, touch layouts, operation, law, GPS, shadow lists and showcase. Keep `game/complete-edition`, all ten archives and the single Blender source intact. Work locally. Keep the production preview at 5208. No publishing.

## Verification

1. Compare the same 28 standing positions and the continuous red hatchback trip. Record the same camera, visible geometry and crowd counts. Include the ordinary northern roads, edges, alleys, back streets, sky at dusk, rain and shops at night. Review actual images, identify intrusive repeats or gaps and iterate.
2. Inspect at least four different vehicle silhouettes at street height. Test tyre contact, driver movement and traffic conflicts using the simulation. Keep the original lane, path and timer checks. Update count expectations to explicit new totals.
3. Measure the distribution of new residents, support, colliders and routes. Test a transaction, insufficient cash or full health, and a saved outcome. Walk or drive the route at human height; check for obstructed sightlines, clipping, bad shading, signage and pedestrian poses.
4. Run strict TS, production build, simulation and offline audio tests. Exercise desktop, touch portrait and landscape, campaign, controller and previous gameplay. Verify both pages and downloads, the extracted launcher and the original artefact hashes.
5. Record results and departures below. Update the roadmap and player guide. Keep before/after contact sheets, measured JSON and the new independent ZIP locally.
