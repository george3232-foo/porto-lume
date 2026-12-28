# Porto Lume

**[Explore the waterfront in 3D](https://george3232-foo.github.io/porto-lume/)** · [Watch Platform 1](https://george3232-foo.github.io/porto-lume/?view=station) · [Follow the tugboat circuit](https://george3232-foo.github.io/porto-lume/?view=tug)

A working harbour in miniature, built in Blender and animated in Three.js. Ride alongside the tram, watch passengers board the train above Via Marina, or follow the tug as its wake curls around the ends of the basin. Twelve camera positions cover the streets, station, airfield and docks.

[![Blender render of Porto Lume, with the harbour in front, the tramway through the centre and the elevated railway behind the market](.github/porto-lume.webp)](https://george3232-foo.github.io/porto-lume/)

## Under the Sun · Complete Edition

**[Play locally](http://localhost:5208/game/)** · [Local offline ZIP](http://localhost:5208/Porto-Lume-ThreeJS.zip) · [Phase 10 brief](PHASE_10_BUILD_PROMPT.md) · [Phase 9 brief](PHASE_9_BUILD_PROMPT.md) · [Development roadmap](OPEN_WORLD_PLAN.md#23-development-roadmap)

The local build includes the original showcase at `/` and the game at `/game/`. The GitHub Pages links above refer to the published showcase. Run the local build as described below. To play from the extracted ZIP, start `start.py` and choose **View settings → Play Under the Sun**. The launcher uses loopback port 5210 when available.

Start the story on Platform 1 at Centrale. At the gold arrow, turn right, descend the steps and follow the map east to the bakery. Go upstairs to room 12. The red R:TN, a Riva scooter and a blue Relay truck all have working driver views. The five jobs take you through the garage, Levante petrol station, a ten-gate night race and a police pursuit. Break line of sight and stay clear for six seconds, then meet Alba on foot. **Free roam** starts next to the hatchback on a fresh save.

| Game controls | Action |
| --- | --- |
| WASD or arrows | Move, steer, accelerate, brake and reverse |
| Mouse or drag / V / R / hold C | Look / change perspective / centre camera / look back |
| Hold B / hold Shift / Space | Walk / sprint / jump or handbrake |
| F or E | Interact, collect, deliver, shop, board, eat or rest |
| L / H | Lights / horn |
| P / M / Esc | Phone / maps / back or pause |
| Z / Phone → Play | Harbour campaign / fishing, darts, awards and control preferences |
| I / Q and X / Space / Shift during duties | Fleet / raise and lower / tool or guidance / brake |
| O / R in the map / 1–4 in Region | Outings / regional map / select destination |
| N / T / Y | After Dark / next station / radio off |

On a touchscreen, steer with the on-screen stick and drag the scene to look. Tap the minimap for directions. The action button changes with your surroundings. Low, Medium and High settings change screen resolution and shadows; the GLB textures keep their authored sizes. The game uses sRGB output and no tone mapping, with PCFSoft shadows at Medium and High.

### Complete Edition controls and activities

In **Free roam**, open **Phone → Play**, pick an activity and choose **Set GPS**. Follow the gold route, step into the ring on foot and press **F/E**. Finish any current job or suspend the campaign first. Use **Space**, the on-screen action button or **A / Cross** to play. Press **Esc** or **B / Circle** to leave. The game saves your payment and records when you finish. If you leave or reload during a round, you can start again at the venue without receiving a partial payment.

- **Breakwater fishing · East quay.** Cast at the sea rail. Wait for **Hook now!** before striking, then hold to reel. Release in short bursts to keep the line from snapping. You have 12 seconds to land the fish. Heavier catches pay more.
- **Five darts · Club Miraggio.** Enter through the north door and walk to the centre. Start the round. For each dart, lock the horizontal position, then choose the height to throw. The thin inner ring triples the number and the outer ring doubles it. A treble 20 scores 60; the outer and inner bulls score 25 and 50. Earn €1 per three points over five darts.
- **View awards** shows all 22 achievements, their requirements and your progress. Earlier saves get credit for the records they contain. Replaying the campaign keeps your previous endings.
- **Controls** lets you move the touch stick to either side and toggle vibration. The map, pedals and action buttons move with the layout. These preferences stay on the device, separate from your portable save.

Use a standard-mapped controller on localhost or HTTPS. Press a button to connect, then release the controls. Let go after changing screens, too. Disconnecting the active controller during ordinary play pauses the game. Some browsers restrict controllers on plain HTTP over Wi-Fi; touch remains available.

| Xbox / PlayStation | Action |
| --- | --- |
| Left / right stick | Move or steer / look |
| RT, LT / R2, L2 | Accelerate, brake or reverse; attack and aim with gear drawn |
| A / Cross | Select, interact, enter or exit, cast, reel or throw |
| B / Circle | Back, sprint or brake |
| X / Square | Jump, handbrake, use tool or tap the beat |
| Y / Triangle | Change perspective |
| LB, RB / L1, R1 | Lower and raise on duties; horn and lights in a car; cover and dodge on foot |
| D-pad ↑ / ↓ | Phone / equipment wheel on foot or next station in a vehicle |
| D-pad ← / → | Story / Fleet; reload / guard with gear drawn |
| L3 / R3 | Centre view / look back |
| Menu / Options · View / Create | Pause · map |
| D-pad or left stick in menus | Move focus; left and right adjust the volume slider |

### Under the Sun · the harbour campaign

Choose **Free roam → Phone → Story**, or press **Z**. You can also finish the five opening jobs first. Starting the case pauses any untimed opening job. Finish live shifts, passenger rides, police searches and vehicle duties before starting. Your first stop is **Sofia’s counter inside Panificio Luna**. The bakery entrance faces south. The case starts downstairs.

- Follow the gold route. Walk to a contact or stop a road vehicle in the marked ring and press **F/E** or tap the gold button. Open Story any time to see your current lead, fee, decisions and faction trust. Use **Suspend campaign** to do other work. Opening the phone pauses the clock.
- **The Night Circuit:** stop at the start, then drive five gates in 90 seconds. Abandoning the race resets its timer and gates. Loading a checkpoint restores the time you had left.
- **Trouble at the Docks** and **The Big Score:** put the stamps in chronological order, then lose the search. Detention during the escape returns the operation to its pickup. Meet your contacts and take the deed through the two escape gates in a vehicle.
- **The City Divided:** each crew requires three trust points. The slip and witness decisions determine who shows up. Your crew changes the staging location, getaway, police response and final offer. You can always take the independent route.
- Completing all eight chapters pays **€3,430**, before expenses or fines. Delivering the signed deed unlocks one of four endings and an extra **€50** on a particular recurring shift. Replaying the campaign keeps previous endings and cash. A new signed deed replaces the current bonus. **New story** resets the whole game instead.

### Land, Sea and Air · vehicle duties

Choose **Free roam → Phone → Fleet** or press **I**. Select a vehicle, tap **Set GPS**, then drive or walk to the gate. Follow the final aisle or stairway **on foot** and press **F/E** or tap the gold action. The blue-green line in the objective panel shows the instrument reading. The gold arrow points towards the next target relative to your view. Use **V** for the cab or chase camera and drag to look around. **P** shows the current field guide while you work. **M** opens the map.

For a short first job, try **Quarry HX 07**. Go west from the red car on Via Marina to the bulk pier. Press **W** to extend the stick into the amber gravel, then **Space** to scoop. Raise fully with **Q**, turn right with **D**, pull back with **S** and press **Space** to tip. Turn left with **A**, lower with **X** and hand over with **F**. The bucket and boom have stops, so you can hold each direction until the instruction changes.

| Vehicle · pay | Where to board | How to finish |
| --- | --- | --- |
| Mira tug · €220 | West quay launch | **W/S** ahead or astern, **A/D** helm. Brake with **Shift** within 7.5 m of the orange tender. Below one knot, hook it with **Space**. Turn on the spot and tow it back. Secure within 3 m at the same low speed. |
| Black Cherry · €260 | Centrale platform 1, left at the top of the steps | Wait for departure. **W** drives west, **Shift** brakes. Stop within 1.2 m of Belvedere, **Space** opens the coaches. Wait for boarding, reverse with **S** to Centrale, then repeat the door cycle. |
| Quay 25 forklift · €180 | East freight pier | Drive into pallet 01. Lift fully with **Q**, reverse with **S** to the blue stop, then **W+A** into the marked bend. Lower with **X** onto bed 02. Reverse home and lower fully. |
| Quarry HX 07 excavator · €200 | West bulk pier | Load the teal bin from the amber pile. Follow the sequence above. |
| Waypost · €360 | Airport departures, left of check-in to gate 1 | Hold **W** to taxi to runway 27. **W+Q** rotates at 22 m/s. **A/D** bank, **W/S** adjust throttle, **Q/X** change altitude. Fly to Bosco or hold **Shift** for guidance. Press **Space** within 100 m to drop mail. Press again for the automatic approach to 09. **Space** cancels before final descent. |
| Gabbiano · €320 | Airport departures, right of check-in to gate 2 | **Space** selects Guide. Climb to 100 m with **Q**. Over the boat, descend with **X** to 14 m and release the controls for six seconds. Guide back, climb to 100 m and descend onto the H. For manual flight use **W/S** for thrust, **A/D** to turn, **Shift** to brake. |

**Touch:** use the left stick for both axes, the right buttons to operate the brakes, auxiliary controls and tools. The phone displays the instrument guide and lets you cycle stations. The active duty keeps the phone on that page. Select weather and time before boarding. Finish other jobs, service calls or a police search before starting.

**Handoff and saves:** park, then use **F/E** or the gold action to collect your pay. Each handoff makes one entry in Wallet. Completing the six jobs once pays **€1,540**. Replays earn another fee. Fleet records the count and fastest simulated time for each trade, including the rail wait. An idle rail wait runs at 5×. To quit early use **Pause → Abandon duty → Confirm exit**. Loading a save from an unfinished duty resumes on foot at the gate without paying for that run. Earlier saves start with an empty logbook.

**Operating limits:** the rail duty runs on the viaduct between Centrale and Belvedere. The halt is for passenger exchange. The two cargo machines work inside their staff piers, with steering assistance on the forklift bend and return. The excavator works from fixed tracks. The tug operates within the bay. Air traffic clears for a player's flight. Outside protected climbs and approaches, the plane flies at 100–135 m over the inland region, and the helicopter at 100–124 m with an additional corridor over the city and water. The plane uses guided taxi, landing and parking. The helicopter can descend at the rescue site and its pad.

### A drive beyond the city

In **Free roam**, press **O** or open **Phone → Outings**. Start **Postcards from Porto Lume** and collect four stamps in any order. You can also choose a single destination without starting the job. The roads continue through two openings on each side of the city, one beside downtown and another in San Marco.

| Map key | Stop | What to look for |
| --- | --- | --- |
| 1 | Bosco · Cascata Azzurra | Follow the forest track to the wooden rail overlooking the waterfall. The campsite lies across the trail. |
| 2 | Monte Alto · Belvedere | Take either winding road up to the 61 m terrace. Look for the café beside the bell pavilion. |
| 3 | Valle Verde · Cooperativa Verde | Turn down the farm track, past the windmill and livestock, and walk west to the produce counter. |
| 4 | Aeroporto · Partenze | Park beside the southern approach. Collect the stamp outside, then enter departures and walk around the check-in desks to the viewing windows. |

Park near each stop and **press F or tap the gold action button on foot**. Choose **Outings** to change the next stop. The fourth stamp pays **€400**. Current stamps, the chosen destination, elapsed time, completed outings and best time travel with the save. The timer stops when you open the phone or pause. Replay for another fee or abandon the current run to unlock other jobs. Clear any pursuit before collecting a stamp.

Open **M → Region** or tap the minimap and **Region**. Use **R** inside the map to switch between city and regional views. Pick a label, pin, destination button or number key to set GPS. An active outing manages its route through the phone. These are connected roads with no fast travel. Watch the aircraft from the terminal. Use the two Fleet gates for player-operated flights.

### A night at Miraggio

Start in **Free roam**. Press **N**, tap the clock or open **Phone → After Dark**. Choose **Club Miraggio → Set time to 22:00 tonight → GPS to Club Miraggio**. Follow the route west into Centro Storico. Park on Viale del Sole and walk through the north entrance beneath the pink sign. The club is open from **18:00 to 04:00**.

- At the west booth, press **F** to start a 16-beat set. After the count-in, tap **Space**, click, or use the beat button as each dot crosses the centre line. A tight hit scores more, extra taps cost points. Earn **€50** at 45%, **€90** at 65% or **€150** at 90%. Press **F** again to stop early. You can replay a set. The phone shows your personal best and earnings.
- At the east bar, **€8** buys a blood orange soda that restores 25 health up to 100. At full health the bartender leaves your balance alone.
- **Clock & weather** offers eight time choices, **Hold**, **1×** (one city minute each second) and **4×**. Automatic forecasts follow a three-day sequence. You can also choose clear skies, clouds, rain, thunderstorms, fog, coastal mist or strong wind. Wet roads take time to dry. Start braking early. Headlights come on in darkness, rain or fog. **L** takes manual control. The Midnight Run story race sets its own lighting and forecast.
- **Radio** works on foot and in vehicles. Choose Lume FM, Costa Radio, Midnight 88, Radio Ferrovia, Breeze Jazz or Porto News. **T** cycles stations and **Y** turns the receiver off. Close the phone to listen. The club plays Midnight 88 at 120 BPM. News is a live text bulletin over music. The volume slider controls the receiver; **Pause → Sound** controls all audio. The browser generates the music and effects locally.
- Time, weather, station, volume and completed sets travel with your save. A new game or an older save starts at **10:30** with a dry street and the radio off. Pausing freezes the set. Loading a save returns you to the booth if you saved there; start a fresh set to play again.

### Dispatch and the five-star search

In **Free roam**, open **P → Dispatch → City incidents**. Each assignment reserves the route and pays on the last handoff. You can abandon a job in Dispatch. Police keep looking if you leave a job mid-pursuit. The five introductory missions retain their own rules, including the original six-second escape. Finish a shift or leave it before taking an incident.

| Incident | Route | Pay |
| --- | --- | ---: |
| The harbour ledger | Walk east along the promenade. Use the gold action to talk to the pair, or stop them with your equipment. Bring the ledger to the desk at the Commissariato. | €220 |
| Red seal | Collect the tracked case on foot. Drive through three checkpoints, lose the search and deliver on foot in Ponente. A roadblock closes one lane; try another street. | €580 |
| Signal 112 | Approach the injured worker near the garage, call for help and stay nearby. Help them up after the paramedics finish. | €140 |

- **On foot:** Tab or **Gear** opens the wheel. Keys **1–6** equip fists, baton, stun pulse, sidearm, scatter or carbine. **0** holsters. Use **J** or left click to attack, **K** to lock on or hold the right mouse button to aim. Hold **G** to guard. Use **Q** to dodge, **X** beside a wall or parked vehicle to take cover and **U** to reload. Switch between perspectives with **V**. Touch buttons appear after equipping gear. Dispatch → Gear & controls sells armour (€35) and refills (€24).
- **Wanted:** Witnesses report shots and dangerous driving. Foot patrols investigate at one star; patrol cars join at two. Three adds a second patrol and a roadblock, four adds a tactical vehicle and helicopter, and five adds more road support and a coastguard launch. The map shows where you were last seen. Once hidden, each star takes 4 seconds plus the current star count to clear. If officers close in while you're stopped, leave before the arrest meter fills or surrender through Dispatch.
- **Processing:** A fine costs up to €30 per star. Release held vehicles on foot at the police desk for up to €15 each. Charges are capped at your available cash. **Dispatch → Vehicles & GPS** locates the desk, clinic, garage and fleet.
- **Health and damage:** The clinic entrance faces north. Walk in for care (up to €10). Dispatch can send paramedics (up to €12) or a tow truck. After a heavy crash, exit and move clear of fire. Firefighters respond automatically. Recovery gets you running even with an empty wallet. If there's room, an unattended vehicle returns to Garage Vela. Drive a damaged vehicle into the garage and stop to see the full repair price.

### Your first shift

1. Choose **Free roam**, then press **P** or tap the phone at the top right. In **Jobs**, accept **Workshop breakfast**. If you're playing the story, Jobs offers to switch to free roam when the current objective allows it. You can resume your story in the pause menu after work.
2. Walk to Panificio Luna on Via Forno. Look for **OPEN** under the striped awning, to the right of the stairs to room 12. The doors open automatically. At the counter, press **F** or **E**, or tap the gold action, to collect the rolls.
3. Follow the gold route north. Walk into Sartoria and give Elena the rolls for **€110**. The parcel disappears from your satchel. Use the action again to buy a jacket. Your phone's **Wardrobe** lets you switch colours you own.

| Repeatable shift | What to do | Pay |
| --- | --- | ---: |
| Workshop breakfast | On foot, take rolls from Panificio Luna to Sartoria. | €110 |
| First edition | On foot, collect newspapers at Libreria for Banca Aurora. | €65 |
| Lunch express | Ride the Riva 95 from the pizzeria to the bank. | €155 |
| The fitting | Take the R:TN from Sartoria to the bank and bring back the uniform order. | €245 |
| The packing round | Take the Relay from Levante to the pizzeria, the bookshop and back to Levante. | €400 |

For driving jobs, the map first guides you to the vehicle. Stop inside the gold oval by the kerb at each destination and press the action button. Payment comes on the last handoff. **Jobs → Cancel shift** ends an unfinished job without pay. A shift reserves GPS and pauses passenger boarding until you finish or cancel.

### Living in Porto Lume

- **Places** gives directions to all six interiors. Walk in from the south and approach the counter. **Maps** opens the city map. **Messages** has story, work and payment updates.
- **Wallet** lists the last 18 cash transactions, your balance and lifetime wages. Deposit or withdraw whole euros in **Bank** or at Banca Aurora. Purchases use cash.
- A lemon bun (€4) restores up to 20 health; a pizza slice (€8) restores up to 45. Carry up to five portions in **Bag**. At Libreria, buy the **€45 Porto Pass** for unlimited waterfront bus and tram journeys.
- **Homes** guides you to room 12 or Villa Ginestra. Visit the villa in San Marco and buy it for **€1,500** to rest, recover health and save there. Your original room stays available.
- **Camera** captures the view without the HUD. **Photos** stores up to 24 shots per browser origin, with JPEG download and deletion. The longest edge is capped at 1920 px. Download any pictures you want to keep separately from your game backup.

**Saving:** The pause menu and automatic checkpoints share a current save. **Phone → Saves** adds three independent manual slots, JSON export and confirmed import. Back up the current game before changing browser, device, address or port. The game mirrors saves in localStorage and IndexedDB when available. Older saves keep all previously recorded progress. Vehicles from pre-damage saves start in good condition. Pending calls restart their route on load. The save also keeps equipment, current assignment, search, impounds and car condition. A new story replaces current progress after confirmation and leaves manual slots intact. Clearing browser data can erase all local saves and photos. **Return to road** resets your current story objective.

### Exploring the city

Open **M** or tap the minimap. Choose a name or a pin for turn guidance. **Waterfront** zooms in on the old harbour streets; **Transit** shows the bus and tram stops. Use **Clear route** to return to the current story objective. You can also tap an unmarked street to set your own waypoint.

| Destination | What to look for |
| --- | --- |
| Piazza dell’Orologio | Head north into Centro Storico. Leave the car on the south side and walk past the market stalls to the clock tower. |
| Torre Aurora | Follow the avenue to the financial district. The tower rises above a plaza with fountains and shaded benches. |
| Parco degli Aranci | In San Marco, walk through the orange grove, then head east to the school tennis court. |
| Ponte del Sole | Follow either outer avenue north onto the A1. The divided road bends past the hills and crosses the river. |

The 74 city blocks connect to 4.284 km of new roads. The full network covers 15.839 km, with 89 drivers and 30 new pedestrians in the countryside. The title tour visits all four destinations after the harbour. The browser’s reduced-motion setting keeps the opening camera at the waterfront.

### Riding the waterfront

Open **M → Transit** or tap the minimap and choose **Transit**. Select a stop name to guide the player to that kerb. At Centrale, the turquoise **08** stop is by the harbour shelter. The coral **03** stop is across Via Marina by the tram tracks.

| Service | Route |
| --- | --- |
| **08 · Harbour bus** | Ponente → Centrale → Molo Tre → Monte Alto → Borgo Ovest → Ponente |
| **03 · Old Town tram** | Lido ↔ Centrale ↔ Costa Bella |

- At a stop, use **F**, **E** or the gold action button to board. If the vehicle is away, this starts a 10× wait. Use the button again or leave the stop to cancel. You pay **€2** when you board unless you own the Porto Pass.
- During the ride, use **V** for the cabin or exterior view. Use the action button to request the next stop, cancel a request or get off while the doors are open. If the pavement is blocked, the request carries over to the next clear stop.
- An onboard save resumes on foot at the last clear platform with the fare already paid. Timed deliveries, races and active pursuits disable boarding. Both services are passenger-only.

### Verification

[Complete Edition checks](OPEN_WORLD_PLAN.md#phase-10-verification) cover 35 Chromium exercises, 30 audio scenarios and seven same-frame rendering comparisons. All seven views submitted fewer triangles and matched pixel for pixel. Controller and touch checks used emulation. The extracted launcher ran both pages without external resources. Local archive: `dist/releases/Porto-Lume-Complete-Edition.zip` · 20,533,628 bytes · SHA-256 `eb092835d312ece58c234ff387a05a5ccc7b30a7c1e5b5a916fb96ebf74347e3`.

[Under the Sun checks](OPEN_WORLD_PLAN.md#phase-9-verification) cover all four crews and outcomes, 210 save round trips, the continuous Costa drive, 31 browser exercises and offline startup. Local archive: `dist/releases/Porto-Lume-Under-the-Sun.zip` (20,522,608 bytes, SHA-256 `80ee9f64f51499be97889f19f4a112fdace3822904b7b8db18acf87e45e38105`).

[Land, Sea and Air checks](OPEN_WORLD_PLAN.md#phase-8-verification) cover all six duties on a continuous trip, 29 Chromium exercises and 30 stereo audio scenarios. The independent archive is `dist/releases/Porto-Lume-Land-Sea-and-Air.zip` (20,513,841 bytes, SHA-256 `b8c03313d821040b87574e187f680cc0c732eb78bfad9eed9fe56094de6e1438`).

[Beyond the City checks](OPEN_WORLD_PLAN.md#phase-7-verification) include a continuous **4.52 km drive** in the red R:TN, 151 m on foot, all four stamps and the walk through the terminal. All 23 production browser exercises and 17 offline audio scenarios passed. At 840 × 546 on High, short GTX 1650 samples at all four stops ran at **60 FPS**. The busiest of these four sampled views was the cooperative at 117 calls and 348,435 submitted triangles. Wider views looking back into the city cost more. Touch checks used Chromium emulation; performance on a physical phone remains unmeasured. The local release is `dist/releases/Porto-Lume-Beyond-the-City.zip` (20,478,124 bytes).

[After Dark checks](OPEN_WORLD_PLAN.md#phase-6-verification) cover local time, weather transitions, wet braking, the six stations, club geometry, the walk to the decks and the payment after reload. The station sample measured **60 FPS, 136 calls and 420,459 submitted triangles** on High at 840 × 546 on a GTX 1650. The thunderstorm sample on Via Marina measured 221 calls and 518,138 triangles. Touch and rotation checks used Chromium emulation. Run `npm run test:audio` in `web/` with local Chromium to exercise the offline audio renders.

[Law and Disorder checks](OPEN_WORLD_PLAN.md#phase-5-verification) cover the three incidents, all five wanted levels, damage, service calls, recovery and saved consequences. The Red seal drive lasted 728 m and finished with 100 health. The clinic passed 129 support checks with 1 mm maximum gap. All 14 production Chromium checks passed. On the GTX 1650 at 840 × 546, High, the station sample measured 60.00 FPS with 135 draws and 420,433 submitted triangles. The five-star scene reached 181 draws and 510,804 triangles. Mobile tests used Chromium emulation.

[Life in Porto Lume checks](OPEN_WORLD_PLAN.md#phase-4-verification) include all five new shifts, the original five jobs, [City Expansion](OPEN_WORLD_PLAN.md#phase-3-verification) and [Living Waterfront](OPEN_WORLD_PLAN.md#phase-2-verification). They cover shop geometry, moving doors, transfers, purchases, transit, old saves, manual slots, photos and backups. In Chromium 147 on the GTX 1650 at 840 × 546, High, the short station sample measured 58.16 FPS, 132 draw calls and 403,947 submitted triangles. Third-person samples at the six interiors measured 58.66–58.80 FPS and 80–172 draw calls. Frame rate varies with the device and view. The touch and phone checks used Chromium emulation.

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

- **[Complete Edition ZIP on the local preview](http://localhost:5208/Porto-Lume-ThreeJS.zip)** — includes the game and showcase. Extract the ZIP and run `python3 start.py` (Windows: `py start.py`).
- **[Public showcase ZIP](https://george3232-foo.github.io/porto-lume/Porto-Lume-ThreeJS.zip)** — extract and run `python3 start.py` (Windows: `py start.py`) to open a local copy. All assets and fonts are included. Press Ctrl+C in the terminal to stop the server.
- **[Editable Blender scene](https://github.com/george3232-foo/porto-lume/raw/refs/heads/main/R-TN%20Fleet.blend)** — the static city, all eleven vehicles, four packed textures and the studio cameras. Created with Angelo / Blender 5.3.1. [Full-size Cycles render](Porto%20Lume.png) (3400 × 2500).
- **[Base model (GLB)](https://george3232-foo.github.io/porto-lume/Porto-Lume.glb)** — Y-up, metres, with the paint embedded. The web app adds the coaches, moving passengers, drivers, traffic and water effects at runtime.

## Run and build

Use Node.js 24 with npm. The packaging step also uses Python 3. The exported assets are included, so the web build runs independently of Blender.

For the complete game, run these commands in the local `game/complete-edition` checkout. The public `main` branch contains the showcase.

```sh
cd web
npm ci
npm run dev
```

Open [localhost:5208](http://localhost:5208/). Stop the development server before starting the preview on the same port.

```sh
npm test
npm run test:audio
npm run build
npm run preview
```

The build writes the site and downloadable ZIP to `web/dist/`. The [Pages workflow](.github/workflows/pages.yml) tests and builds each push to `main`, then publishes that directory to GitHub Pages. The archive includes the Three.js and Outfit license files.

## Open-world game plan

[Porto Lume: Under the Sun](OPEN_WORLD_PLAN.md) records the design, [ten-phase roadmap](OPEN_WORLD_PLAN.md#23-development-roadmap) and [Phase 10 checklist](OPEN_WORLD_PLAN.md#phase-10-acceptance-criteria). Start with **Resume here** for the latest progress.

## How it works

- [`source/`](source/) contains the modelling, paint, layout, camera calibration and export scripts. The [design notes](BUILD_PROMPT.md) trace the project from the red hatchback to the full waterfront. Some Blender authoring scripts expect a working directory, installed fonts or local QA tools; the completed scene opens directly.
- [`web_capture.py`](source/web_capture.py) reads the mesh loops, UVs and packed textures. [`web_pack.py`](source/web_pack.py) groups 260,648 triangles into 81 batches and corrects the front wheels for straight travel in the web edition. The Blender car retains the original steering pose.
- [`routes.ts`](web/src/routes.ts) coordinates a 48-second cycle with two station stops. [`train.ts`](web/src/train.ts) and [`crowd.ts`](web/src/crowd.ts) synchronize the two coaches, sliding doors and passengers. [`harbor.ts`](web/src/harbor.ts) uses the tug's recent positions to place foam in the water as the boat turns.
- The viewer uses `SRGBColorSpace`, `NoToneMapping` and `PCFSoftShadowMap`. The GLB uses `KHR_materials_unlit`; the viewer applies flat `MeshLambertMaterial` shading with the same sRGB texture in the diffuse and emissive channels. Emissive shares are 0.81 for vehicles, 0.53 for water details, 0.42 for people and gardens, and 0.295 for town geometry. Atlases are 4096 × 4096, 4096 × 2048 and 2048 × 2048.

[`npm test`](web/test.mjs) checks 19 scene poses and 2,880 samples across the loop, including vehicle clearance, pedestrian crossings, eight crossings through open train doors, tug speed and the loop boundaries. A full harbour plan frame measured 105 draw calls and 281,728 rendered triangles in Chromium. The visible count varies with the camera.
