# Porto Lume: Under the Sun

**Open-world game plan · Approved direction, 27 December 2026 · Working title**

Arrive at Centrale by train, walk through the market, collect the red R:TN and drive down Via Marina. From there, earn a living on the waterfront, race after dark, join a crew or build a business. The same roads, railways and harbour serve all four paths.

## Resume here

| Checkpoint | State |
| --- | --- |
| Public showcase | [Waterfront showcase](https://george3232-foo.github.io/porto-lume/) · [`f3889d8`](https://github.com/george3232-foo/porto-lume/commit/f3889d810ea2917da858df4398d26a388a257268) |
| Game progress | **10 of 10 local releases verified, 28 December 2026.** [Complete Edition](#33-phase-10-complete-edition) on `game/complete-edition` includes all prior phases. [Play locally](http://localhost:5208/game/) · [Controls](README.md#complete-edition-controls-and-activities). |
| Street Life checkpoint | Work paused on `game/street-life` from `fbc33c0`. [Brief](STREET_LIFE_BUILD_PROMPT.md) · All ten release branches are on GitHub. The latest build passed strict TypeScript, placement checks and a 28-view Chromium tour with a continuous R:TN drive ending at 100 health. Local captures: `dist/qa/streetlife/v3/`. Repeat the full browser, performance and offline checks after the final alley and promenade changes before marking a new release. |
| Player choices | Switch between **first and third person** on foot and in vehicles. Combine **crime and city life**: story, combat, pursuits, honest work, exploration and ownership. |
| Follow-up checks | Physical gamepad input and vibration, sustained phone performance, battery use, heat and integrated GPU frame rates remain unverified. No further phase is scheduled. |
| First playable route | Walk from Centrale to the harbour, enter the red hatchback, drive a connected street circuit, exit and continue on foot. Test both perspectives. |
| Release evidence | [Phase 10 acceptance criteria](#phase-10-acceptance-criteria) · [Ten-phase roadmap and revisions](#23-development-roadmap) · `dist/qa/complete-edition/release.json` |

### What already exists

- [The editable Blender project](R-TN%20Fleet.blend) contains the city, eleven vehicles, packed paint and studio cameras. Keep this single project file and the red car’s original reference pose.
- [The Three.js showcase](web/) adds 70 pedestrians, two passenger coaches, boarding and alighting, responsive water, animated machinery and twelve camera views. Its 48-second transport cycle uses matching copies at the cut edges of the model. The local game uses connected streets, live traffic and collision detection.
- [README](README.md) covers the local game, tests and deployment. [BUILD_PROMPT.md](BUILD_PROMPT.md) records the modelling and export work. The [authoring scripts](source/) and [viewer code](web/src/) are the starting materials.
- Keep the public showcase available at its current URL. Develop the game on a separate branch. The game runs locally at `/game/`. Section 21 describes a possible future layout; the current viewer is in `web/`.

### Scope

| Decision | Direction |
| --- | --- |
| Genre | Open-world action-adventure and life simulation |
| Setting | Fictional Mediterranean coastal metropolis |
| Art | Handcrafted low-poly geometry, painted textures, colourful vehicles and original signage |
| Technology | Three.js and TypeScript; custom 60 Hz collision and vehicle simulation |
| Platforms | Desktop and mobile browsers |
| Mode | Single-player first. Multiplayer is a possible future expansion. |

World size, content counts and frame rates below are targets. Phase 1 includes basic versions of systems that later releases expand. Use the [Phase 1 checklist](#24-phase-1-the-first-streets) to decide what belongs in the first playable release.

## Contents

- [1. Game inspiration](#1-game-inspiration)
- [2. Massive city expansion](#2-massive-city-expansion)
- [3. Playable character](#3-playable-character)
- [4. First-person and third-person cameras](#4-first-person-and-third-person-cameras)
- [5. Fully drivable vehicle system](#5-fully-drivable-vehicle-system)
- [6. Vehicle physics and details](#6-vehicle-physics-and-details)
- [7. Living city and NPC intelligence](#7-living-city-and-npc-intelligence)
- [8. Police and wanted system](#8-police-and-wanted-system)
- [9. Combat and action](#9-combat-and-action)
- [10. Story mode](#10-story-mode)
- [11. Missions, jobs and side activities](#11-missions-jobs-and-side-activities)
- [12. Enterable buildings and interiors](#12-enterable-buildings-and-interiors)
- [13. Economy, properties and businesses](#13-economy-properties-and-businesses)
- [14. Vehicle customization](#14-vehicle-customization)
- [15. Dynamic weather and day/night cycle](#15-dynamic-weather-and-daynight-cycle)
- [16. Advanced water and maritime gameplay](#16-advanced-water-and-maritime-gameplay)
- [17. In-game smartphone](#17-in-game-smartphone)
- [18. Game HUD and interface](#18-game-hud-and-interface)
- [19. Sound design](#19-sound-design)
- [20. Controls](#20-controls)
- [21. Technical architecture](#21-technical-architecture)
- [22. Save and progression system](#22-save-and-progression-system)
- [23. Development roadmap](#23-development-roadmap)
- [24. Phase 1: The First Streets](#24-phase-1-the-first-streets)
- [25. Phase 2: Living Waterfront](#25-phase-2-living-waterfront)
- [26. Phase 3: City Expansion](#26-phase-3-city-expansion)
- [27. Phase 4: Life in Porto Lume](#27-phase-4-life-in-porto-lume)
- [28. Phase 5: Law and Disorder](#28-phase-5-law-and-disorder)
- [29. Phase 6: After Dark](#29-phase-6-after-dark)
- [30. Phase 7: Beyond the City](#30-phase-7-beyond-the-city)
- [31. Phase 8: Land, Sea and Air](#31-phase-8-land-sea-and-air)
- [32. Phase 9: Under the Sun](#32-phase-9-under-the-sun)
- [33. Phase 10: Complete Edition](#33-phase-10-complete-edition)
- [34. Preserving our current work](#34-preserving-our-current-work)

## 1. Game inspiration

I'd take the strongest gameplay ideas from different generations of GTA and develop our own world, characters, missions and identity around them.

| Inspiration | What we'll incorporate |
|---|---|
| GTA III | Freedom to explore, vehicle acquisition, criminal opportunities |
| GTA Vice City | Colourful coastal atmosphere, nightlife, businesses and property ownership |
| GTA San Andreas | Character progression, customization, countryside, activities and multiple districts |
| GTA IV | Weighty vehicle handling, pedestrian reactions, physical interactions and city atmosphere |
| GTA V | First-person gameplay, elaborate heists, wildlife, detailed vehicles and dynamic encounters |

Porto Lume's distinctive feature will be its **fully functioning coastal economy**. The railway, cargo port, airport, road network, businesses and waterfront will all contribute to gameplay.

You could spend an entire session working legitimate jobs or become the city's most wanted criminal.

---

## 2. Massive city expansion

The published waterfront sets the scale for the expansion.

| Feature | Current prototype | Proposed expanded game |
|---|---:|---:|
| World dimensions | 48 × 35 metres | Approximately 2,000 × 1,500 metres |
| World area | 0.0017 km² | 3 km² |
| Vehicles | 11 | 50–70 vehicle designs |
| Pedestrians | 70 animated figures | Dynamic population throughout the city |
| Districts | 1 compact waterfront | 12 distinct districts |
| Accessible interiors | None fully playable | 35+ |
| Character control | None | Full character controller |
| Traffic | Scripted loops | Reactive traffic simulation |
| Time | Animated clock | Full day/night cycle |
| Weather | Sea breeze | Dynamic weather |
| Missions | None | 30+ story missions and repeatable activities |
| Police | None | Five-level wanted system |

These figures describe the original expansion targets. For the features delivered and tested in each local release, see the [roadmap](#23-development-roadmap).

### Proposed world map

```text
                        NORTH
                           ↑

         ╱╲    MOUNTAINS & FOREST     ╱╲
        ╱  ╲________________________╱  ╲
       │                                │
       │  FARMLANDS      HILLTOP VILLAS │
       │      ╲              ╱          │
       │       ╲── HIGHWAY ─╱           │
       │                                │
       │  AIRPORT      SUBURBS    LAKE  │
       │      │            │        │   │
       │  INDUSTRIAL ─ DOWNTOWN ─ HILLS │
       │      │            │            │
       │  RAIL YARD ─── OLD TOWN        │
       │      │            │            │
       │  CARGO PORT ─ PORTO LUME ─ BEACH
       │      │        WATERFRONT    │  │
       └──────┴────────────┴─────────┘
                MARINA          BRIDGE
       ~~~~~~~~~~~~~~~~~~~~~~~~~│~~~~~~~
       ~~~~~~~   OCEAN   ~~~~~~~│~~~~~~~
       ~~~~~~~~~~~~~~~~~~~~ RESORT ISLAND
       ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
```

The existing Porto Lume becomes the historic centrepiece of the new map.

### The 12 districts

| District | Environment and gameplay |
|---|---|
| **01. Porto Lume Waterfront** | Our existing city, expanded promenade, cafés, tramway, station, markets and marina |
| **02. Centro Storico** | Narrow cobblestone streets, old apartments, plazas, rooftop routes, underground passages |
| **03. Financial District** | Skyscrapers, banks, corporate offices, luxury dealerships and underground parking |
| **04. Costa Bella** | Beaches, palm trees, hotels, clubs, beach activities and coastal racing |
| **05. Porto Industriale** | Factories, warehouses, container terminals, shipyards and heavy machinery |
| **06. Aeroporto Internazionale** | Operational airport, runways, terminals, hangars, aircraft and cargo operations |
| **07. San Marco Suburbs** | Residential streets, schools, parks, supermarkets, garages and neighbourhood businesses |
| **08. Monte Alto** | Winding mountain roads, expensive villas, viewpoints and hillside estates |
| **09. Valle Verde** | Farms, vineyards, tractors, barns, dirt roads and small villages |
| **10. Bosco National Park** | Forest trails, waterfalls, wildlife, camping grounds and abandoned structures |
| **11. Ferrovia Centrale** | Expanded railway network, freight yards, maintenance depots and stations |
| **12. Isola del Sole** | Offshore island with a resort, private marina, lighthouse and exclusive properties |

#### Connecting everything

- Multi-lane highways
- Flyovers and interchanges
- Underground tunnels
- Bridges and opening drawbridges
- Functional railway lines
- Coastal highways
- Mountain switchbacks
- Pedestrian shortcuts
- Bicycle paths
- Underground parking
- Ferry routes
- Rural dirt roads

The current miniature display base will disappear in gameplay. Roads will physically connect to neighbouring districts, and the sea will extend to the horizon.

---

## 3. Playable character

We'll create an original, fully rigged human character matching the artistic style of the existing city, with considerably more detail than the background pedestrians.

### Character abilities

- Walk, jog and sprint
- Jump and climb
- Crouch and take cover
- Vault over fences
- Climb ladders
- Swim and dive
- Carry objects
- Enter and exit vehicles
- Sit on benches and furniture
- Interact with shopkeepers
- Use a mobile phone
- Engage in melee and ranged combat
- React physically to impacts
- Recover from falls

#### Character customization

- Male and female character options
- Hairstyles and facial hair
- Skin tones
- Shirts, jackets and trousers
- Shoes and accessories
- Sunglasses and hats
- Backpacks
- Tattoos
- Outfits saved in wardrobes

#### Character progression

| Attribute | How it improves |
|---|---|
| Stamina | Running, swimming and exercise |
| Strength | Physical activities and gym training |
| Driving | Time behind the wheel and racing |
| Flying | Flight time and aviation challenges |
| Shooting | Practice and combat experience |
| Stealth | Quiet movement and stealth objectives |
| Reputation | Completing missions and city activities |

---

## 4. First-person and third-person cameras

This will be a major part of the game.

### First-person mode

You'll experience the city from human eye level.

- Visible hands and arms
- Natural walking movement
- Adjustable head bob
- Subtle breathing
- Independent looking and walking directions
- Visible character body when looking down
- Surface-dependent footsteps
- Weapon and interaction animations
- Driver-seat perspective
- Functional vehicle dashboards
- Aircraft cockpit views
- Boat wheelhouse views

### Third-person mode

- Over-the-shoulder character camera
- Adjustable follow distance
- Smooth camera rotation
- Automatic camera collision avoidance
- Shoulder switching
- Vehicle chase camera
- Speed-responsive field of view
- Cinematic camera during important events
- Adjustable camera sensitivity

### Additional camera modes

- Vehicle bonnet camera
- Rear-view camera
- Cinematic driving camera
- Photo mode
- Aerial city overview
- Original Porto Lume diorama view

Pressing **V** will change the gameplay perspective.

The original diorama mode is worth preserving as a special feature, so you can watch the entire city operate from above whenever you want.

---

## 5. Fully drivable vehicle system

Every vehicle we've already created should eventually have a playable purpose.

### Existing eleven vehicles

| Vehicle | New functionality |
|---|---|
| 🔴 Red R:TN hatchback | Fully drivable starter car |
| 🚌 Harbour 08 bus | Passenger routes, functional doors, fares and bus driver jobs |
| 🚚 Relay PX24 truck | Cargo deliveries, freight contracts and transport missions |
| 🚜 Pippin tractor | Farming, towing and rural activities |
| 🏗️ Quay forklift | Lift pallets, load trucks and operate warehouses |
| 🚧 Quarry excavator | Independent boom, arm and bucket controls |
| 🚂 Black Cherry locomotive | Drive trains, stop at stations and transport passengers |
| 🚋 Old Town streetcar | Operate tram routes and collect passengers |
| 🛵 Riva scooter | Leaning, delivery missions and narrow-street exploration |
| 🚢 Mira tugboat | Harbour navigation, towing and maritime jobs |
| ✈️ Waypost aircraft | Takeoff, landing, flight and airmail missions |

### New vehicles to create

#### Civilian vehicles

- Compact hatchbacks
- Family sedans
- Station wagons
- Luxury sedans
- Sports cars
- Supercars
- Classic muscle cars
- Convertibles
- SUVs
- Pickup trucks
- Minivans
- Electric cars
- Off-road 4×4s

#### Motorcycles and bicycles

- Sports motorcycles
- Cruiser motorcycles
- Dirt bikes
- Road bicycles
- Mountain bikes
- Electric scooters

#### Emergency and government vehicles

- Police patrol cars
- Police SUVs
- Police motorcycles
- Armoured police vans
- Ambulances
- Fire engines
- Rescue helicopters
- Coastguard boats

#### Commercial vehicles

- Taxis
- Garbage trucks
- Tow trucks
- Fuel tankers
- Cement mixers
- Semi-trucks with detachable trailers
- Delivery vans
- Mobile cranes

#### Watercraft and aircraft

- Speedboats
- Fishing boats
- Jet skis
- Sailing boats
- Luxury yachts
- Ferries
- Cargo ships
- Passenger helicopters
- Light aircraft
- Cargo planes

---

## 6. Vehicle physics and details

The existing vehicles currently follow predefined animation routes. We'll introduce a proper driving simulation.

### Driving physics

- Engine torque and acceleration
- Automatic transmission
- Reverse gear
- Functional steering
- Individual wheel rotation
- Suspension compression and rebound
- Weight transfer during braking
- Tyre grip
- Handbrake turns
- Drifting
- Wet-road handling
- Off-road traction
- Vehicle-to-vehicle collisions
- Vehicle rollover and recovery
- Different handling characteristics for each vehicle

### Interactive vehicle details

- Opening doors
- Opening bonnet and boot on supported vehicles
- Working headlights
- Brake lights
- Reverse lights
- Indicators
- Hazard lights
- Horn
- Windscreen wipers
- Animated steering wheel
- Speedometer
- Engine RPM gauge
- Fuel gauge
- Rear-view mirrors where performance permits
- Exhaust smoke
- Tyre marks
- Dust and water spray

### Vehicle damage

- Cracked windows
- Damaged body panels
- Broken lights
- Detached bumpers
- Flat tyres
- Engine smoke
- Engine failure
- Disabled vehicles
- Repairable damage

Every vehicle class will feel different. Driving the red hatchback should be a completely different experience from operating the bus, a motorcycle or a heavy truck.

---

## 7. Living city and NPC intelligence

This is what will make the game feel alive.

The existing 70 pedestrians have scripted animations. We'll retain their visual style and introduce autonomous behaviour.

### NPC daily routines

Pedestrians will have occupations, destinations and schedules.

For example:

| Time | Activity |
|---|---|
| 05:00 | Fishermen leave the harbour |
| 06:00 | Markets open and delivery trucks arrive |
| 07:30 | Morning commuters board trains and buses |
| 09:00 | Offices and shops open |
| 12:30 | Cafés and restaurants become crowded |
| 15:00 | Tourists visit the beach |
| 17:30 | Evening rush hour begins |
| 20:00 | Restaurants, cinemas and clubs become active |
| 23:00 | Nightlife increases |
| 02:00 | Streets become quiet, with night workers and patrols |

### Pedestrian behaviours

- Walking to destinations
- Waiting at traffic lights
- Crossing roads
- Boarding buses and trains
- Carrying groceries
- Sitting in cafés
- Looking at phones
- Talking in groups
- Walking dogs
- Jogging
- Taking photographs
- Shopping
- Working at construction sites
- Reacting to rain
- Avoiding approaching vehicles
- Reacting to accidents
- Running away from danger
- Calling emergency services
- Responding to the player

### Traffic intelligence

- Lane-based navigation
- Traffic signal awareness
- Turning at intersections
- Roundabouts
- Overtaking
- Parking
- Yielding to pedestrians
- Emergency vehicle priority
- Traffic congestion
- Accident avoidance
- Route recalculation
- Rush-hour traffic patterns
- Drivers with different personalities

The 48-second animation loop will remain available in the original showcase. The game will use continuously simulated journeys across connected roads.

---

## 8. Police and wanted system

One of the most important GTA-inspired gameplay systems.

### Five wanted levels

| Level | Police response |
|---|---|
| ⭐ | Nearby officers investigate minor offences |
| ⭐⭐ | Patrol cars pursue the player |
| ⭐⭐⭐ | Multiple patrol vehicles, coordinated searches and roadblocks |
| ⭐⭐⭐⭐ | Tactical response units and police helicopters |
| ⭐⭐⭐⭐⭐ | Citywide response involving specialised units and coastguard support |

### Police behaviour

- Regular street patrols
- Officers walking around neighbourhoods
- Witness reports
- Visual detection
- Vehicle pursuits
- Foot pursuits
- Searches around the player's last known location
- Police helicopters with searchlights
- Marine police
- Arrest sequences
- Police station processing
- Fines and vehicle impoundment
- Gradual reduction of wanted levels when searches end

Police will respond to what happens in the world. They will have to locate and pursue the player using the same navigable streets and environments.

### Other emergency services

- Ambulances responding to injuries
- Firefighters responding to fires
- Tow trucks clearing damaged vehicles
- Coastguard rescue operations
- Hospital recovery and respawning

---

## 9. Combat and action

A stylized, arcade-oriented action system consistent with the game's art direction.

- Hand-to-hand combat
- Punches, blocks and dodges
- Lock-on targeting
- Third-person aiming
- First-person aiming
- Cover system
- Weapon selection wheel
- Melee weapons
- Handguns
- Shotguns
- Rifles
- Non-lethal equipment
- Ammunition and reload animations
- Health and armour
- NPC combat reactions
- Physics-based falls
- Environmental damage
- Vehicle combat encounters
- Stealth-based mission options

Combat will be one available approach to missions. We'll also include opportunities to resolve situations through driving, negotiation, exploration and other non-combat objectives.

---

## 10. Story mode

### Working storyline — *Under the Sun*

You arrive in Porto Lume by passenger train with very little money. A mechanic near Caffè Luna has the keys to an old red hatchback waiting for you.

Your first accommodation is a small rented room above a bakery near Via Marina.

Initially, you earn money through deliveries, taxi work and odd jobs around the harbour. Eventually, you discover that several competing organisations are fighting for control of the city's transport and property industries.

Your decisions affect your reputation, relationships, opportunities and the future of the city.

#### Main factions

| Faction | Role |
|---|---|
| **The Bellini Group** | Powerful property developers and luxury business owners |
| **Molo Tre Union** | Dockworkers, freight operators and harbour contacts |
| **Costa Racing Club** | Street racers, mechanics and vehicle enthusiasts |
| **The Vesper Crew** | An underground criminal organisation |
| **Porto Lume Police Department** | Police officers, detectives and city authorities |
| **Aurora Hospitality** | Hotel owners, entertainment venues and influential entrepreneurs |
| **Valle Cooperative** | Farmers and rural communities protecting their land |

#### Story chapters

1. **A New Arrival** — Arrive at Centrale station and discover the city.
2. **Making a Living** — Find employment, earn money and restore your first car.
3. **The Night Circuit** — Enter the racing community and make powerful contacts.
4. **Trouble at the Docks** — Become involved in a dispute over the harbour.
5. **Friends in High Places** — Enter the world of luxury property and corporate influence.
6. **The City Divided** — Choose allies as the rival factions turn against each other.
7. **The Big Score** — Undertake a major multi-stage operation shaped by previous choices.
8. **Under the Sun** — Determine who controls Porto Lume.

Multiple endings could depend on your loyalties and decisions.

### Opening sequence

1. A cinematic shot follows the existing steam locomotive across the expanded harbour.
2. The train arrives at Platform 1.
3. The passenger doors open.
4. Your character steps out carrying a suitcase.
5. The camera transitions seamlessly behind your character.
6. You receive your first phone message.
7. You walk down the station stairs into the crowded market.
8. You meet a mechanic near Caffè Luna.
9. You receive the keys to our original red hatchback.
10. You enter the car, start the engine and drive through Porto Lume.

**From that moment, you're free to explore.**

---

## 11. Missions, jobs and side activities

I want the city to offer plenty of gameplay even after the main storyline is complete.

### Legitimate jobs

| Job | Gameplay |
|---|---|
| Taxi driver | Pick up passengers and transport them across the city |
| Bus driver | Follow routes and schedules |
| Courier | Deliver packages by scooter or van |
| Truck driver | Transport freight between districts |
| Train driver | Operate passenger services |
| Tram operator | Maintain the city tram timetable |
| Forklift operator | Load and unload cargo |
| Excavator operator | Complete construction contracts |
| Fisherman | Catch and sell fish |
| Tugboat captain | Assist ships and operate harbour services |
| Pilot | Deliver mail and passengers |
| Farmer | Cultivate land and transport produce |
| Mechanic | Repair and customize vehicles |
| Tow truck driver | Recover broken-down vehicles |
| Paramedic | Respond to emergencies |
| Firefighter | Respond to fires and rescue missions |
| Garbage collector | Complete municipal collection routes |

### Criminal activities

- Vehicle theft
- Fictional robbery missions
- Underground racing
- Rival crew encounters
- Contraband delivery missions
- Getaway driving
- High-value vehicle recovery
- Multi-stage heists
- Territory disputes
- Criminal reputation progression

### Recreational activities

- Street races
- Circuit races
- Motorcycle races
- Boat races
- Off-road races
- Flight challenges
- Stunt jumps
- Time trials
- Fishing
- Photography challenges
- Beach activities
- Basketball
- Pool
- Darts
- Bowling
- Gym training
- Exploring hidden locations
- Collectibles and achievements

---

## 12. Enterable buildings and interiors

The existing buildings are primarily designed for exterior viewing. First-person gameplay requires proper interiors, opening doors and navigable spaces.

### Existing buildings to convert first

- Caffè Luna
- Hotel Aurora
- Cinema Rex
- Porto Lume Centrale station
- Mercato del Porto
- Bakery
- Florist
- Post office
- Aircraft hangar
- Harbour warehouse
- Cargo terminal

### New accessible interiors

- Player apartments
- Car dealerships
- Motorcycle dealerships
- Police stations
- Hospitals
- Fire stations
- Banks
- Convenience stores
- Supermarkets
- Clothing shops
- Barber shops
- Restaurants
- Nightclubs
- Bars
- Gyms
- Vehicle customization garages
- Petrol stations
- Offices
- Warehouses
- Luxury villas
- Airport terminals
- Ferry terminal
- Underground car parks

Interiors will have furniture, lighting, NPCs, interactive objects and functional entrances. High-priority locations will support seamless entry from the street.

---

## 13. Economy, properties and businesses

You should have something meaningful to work towards.

### Player finances

- Cash
- Bank account
- Mission rewards
- Salaries
- Business income
- Vehicle purchases
- Repairs
- Clothing purchases
- Property purchases
- Medical bills
- Police fines

### Property ownership

Progress from:

```text
Rented room above a bakery
            ↓
Small city apartment
            ↓
Waterfront apartment with garage
            ↓
Suburban house
            ↓
Luxury downtown penthouse
            ↓
Hilltop villa
            ↓
Private island estate
```

Properties can provide:

- Safehouses
- Vehicle storage
- Wardrobes
- Sleeping and time advancement
- Personal belongings
- Interior upgrades
- Mission contacts
- Passive income opportunities

### Purchasable businesses

- Caffè Luna
- Taxi company
- Car repair garage
- Freight company
- Hotel
- Nightclub
- Fishing business
- Farm
- Marina
- Vehicle dealership
- Courier company
- Aviation company

Each business can unlock its own missions, management decisions and upgrades.

---

## 14. Vehicle customization

A fully interactive garage system.

### Exterior customization

- Body colours
- Metallic, matte and gloss finishes
- Custom decals
- Racing stripes
- Wheel designs
- Tyres
- Spoilers
- Bumpers
- Body kits
- Window tints
- Headlight variations
- Custom registration plates
- Suspension height

### Performance upgrades

- Engine upgrades
- Transmission
- Brakes
- Suspension
- Tyre compounds
- Handling upgrades
- Durability upgrades

### Interior customization

- Seat colours
- Steering wheels
- Dashboard themes
- Interior trim
- Additional gauges

Our original red hatchback will be the first fully customizable vehicle.

---

## 15. Dynamic weather and day/night cycle

The city needs to feel different depending on when you explore it.

### Time of day

- Sunrise
- Early morning
- Bright midday
- Afternoon
- Golden hour
- Sunset
- Blue hour
- Night
- Midnight

#### Night-time effects

- Illuminated shop windows
- Neon cinema and hotel signage
- Streetlights
- Working vehicle headlights
- Apartment lights switching on and off
- Illuminated railway stations
- Aircraft navigation lights
- Lighthouse beam
- Reflections on water
- Nightclubs and nightlife
- Stars and moonlight

### Weather system

| Weather | Effects |
|---|---|
| Clear | Bright sunlight and strong shadows |
| Cloudy | Softer shadows and muted lighting |
| Rain | Wet roads, puddles, umbrellas and spray |
| Thunderstorm | Lightning, thunder and stronger wind |
| Fog | Reduced visibility and atmospheric depth |
| Coastal mist | Morning haze around the harbour |
| Strong winds | Moving trees, flags, waves and debris |

Weather will influence driving, pedestrian behaviour, traffic, flight and maritime activities.

---

## 16. Advanced water and maritime gameplay

Since Porto Lume is a coastal city, water should be one of its defining features.

We'll expand the existing responsive tugboat water system into:

- Large open ocean
- Shallow coastal water
- Beaches
- Rivers and canals
- Dynamic waves
- Boat buoyancy
- Speed-dependent wakes
- Turning wakes
- Bow waves
- Propeller wash
- Reflections
- Underwater visibility
- Swimming
- Diving
- Floating objects
- Fishing
- Boat docking
- Ferries
- Moving cargo ships
- Yacht interiors
- Coastguard patrols
- Offshore islands

Imagine driving to the marina, leaving your car, boarding a speedboat and travelling to another island without a loading screen.

That's the target experience.

---

## 17. In-game smartphone

A fully interactive original smartphone interface.

| Application | Function |
|---|---|
| Contacts | Call mission characters and services |
| Messages | Receive jobs and story updates |
| Maps | GPS navigation and destinations |
| Wallet | Check cash and transactions |
| Bank | Manage money |
| Camera | Take in-game photographs |
| Gallery | View saved photographs |
| Motors | Browse vehicles for sale |
| Properties | Browse available homes and businesses |
| Jobs | Accept available contracts |
| Weather | View current conditions and forecast |
| News | Updates about events in the city |
| Taxi | Request transportation |
| Garage | Manage owned vehicles |
| Settings | Controls, accessibility, audio and graphics |

---

## 18. Game HUD and interface

We'll create a polished, original game interface using the same navy, cream and gold visual language as Porto Lume.

### Normal gameplay

```text
┌───────────────────────────────────────────────────────────┐
│                                                           │
│  PORTO LUME                                  € 12,450     │
│  Via Marina                                   ★ ★ ☆ ☆ ☆  │
│                                                           │
│                                                           │
│                                                           │
│                                                           │
│                       GAME WORLD                          │
│                                                           │
│                                                           │
│                                                           │
│  ╭─────────────╮                                          │
│  │     N       │                                          │
│  │   ╭───╮     │                            086 km/h       │
│  │ ──┤ ▲ ├──   │                            GEAR  3        │
│  │   ╰───╯     │                            FUEL ▰▰▰▰▱     │
│  ╰─────────────╯                                          │
│  ♥ ▰▰▰▰▰▰▰▰    ◆ ▰▰▰▰▱▱                                │
└───────────────────────────────────────────────────────────┘
```

### HUD elements

- Rotating minimap
- GPS navigation route
- Health
- Armour
- Stamina
- Money
- Wanted indicators
- Current street name
- Vehicle name
- Speedometer
- Gear indicator
- Mission objectives
- Contextual interaction prompts
- Phone notifications
- Weapon selection

### Pause menu

- Continue
- World map
- Missions
- Character statistics
- Inventory
- Garage
- Properties
- Achievements
- Save game
- Load game
- Settings
- Photo mode
- Return to main menu

---

## 19. Sound design

The original showcase is silent. The playable game uses local Web Audio. See [After Dark](#29-phase-6-after-dark) for implemented sounds and remaining limits.

### Environmental sounds

- Ocean waves
- Seagulls
- Wind through palm trees
- Harbour machinery
- Distant traffic
- Pedestrian conversations
- Market ambience
- Church bells
- Station announcements
- Rain and thunder
- Night-time insects

### Vehicle sounds

- Individual engine characteristics
- RPM-dependent engine sound
- Gear changes
- Tyre skids
- Horns
- Sirens
- Brake squeals
- Train whistles
- Railway wheel sounds
- Aircraft engines
- Boat engines
- Door-opening sounds

### Original radio stations

- **Lume FM** — contemporary pop
- **Costa Radio** — Mediterranean music
- **Midnight 88** — electronic and synthwave
- **Radio Ferrovia** — classic rock
- **Breeze Jazz** — jazz and lounge
- **Porto News** — fictional news and city updates

The soundtrack, station identities, advertisements and presenters will be original.

---

## 20. Controls

### PC controls

| Key | On foot | In vehicle |
|---|---|---|
| W A S D | Movement | Driving |
| Mouse | Look around | Camera control |
| Shift | Sprint | Vehicle-specific function |
| Space | Jump | Handbrake |
| F | Enter vehicle | Exit vehicle |
| E | Interact | Vehicle interaction |
| V | Change perspective | Change perspective |
| C | Crouch | Look behind |
| H | Gesture | Horn |
| L | Flashlight | Headlights |
| Tab | Equipment wheel | Radio selection |
| M | Map | Map |
| P | Phone | Phone |
| Esc | Pause | Pause |

### Mobile controls

- Virtual movement joystick
- Swipe-to-look camera
- Context-sensitive action buttons
- Accelerate and brake pedals
- Steering controls
- Handbrake
- Vehicle entry and exit
- Camera switching
- Touch-friendly minimap
- Touch-operated smartphone
- Adjustable control placement

### Controller support

- Xbox controllers
- PlayStation controllers
- Analogue steering
- Trigger-based acceleration
- Controller vibration, where supported

---

## 21. Technical architecture

This expansion requires converting the existing Three.js viewer into a game engine with independent gameplay systems.

### Proposed project structure

```text
Porto-Lume/
│
├── original-showcase/
│   └── Existing interactive diorama
│
├── game/
│   ├── core/
│   │   ├── GameLoop
│   │   ├── InputManager
│   │   ├── PhysicsWorld
│   │   ├── AssetManager
│   │   └── SaveManager
│   │
│   ├── world/
│   │   ├── Districts
│   │   ├── Terrain
│   │   ├── RoadNetwork
│   │   ├── WorldStreaming
│   │   ├── Weather
│   │   └── TimeOfDay
│   │
│   ├── player/
│   │   ├── CharacterController
│   │   ├── AnimationController
│   │   ├── FirstPersonCamera
│   │   ├── ThirdPersonCamera
│   │   └── InteractionSystem
│   │
│   ├── vehicles/
│   │   ├── RoadVehicles
│   │   ├── Motorcycles
│   │   ├── Aircraft
│   │   ├── Watercraft
│   │   ├── RailVehicles
│   │   └── HeavyMachinery
│   │
│   ├── ai/
│   │   ├── Pedestrians
│   │   ├── Traffic
│   │   ├── Police
│   │   ├── EmergencyServices
│   │   └── Navigation
│   │
│   ├── gameplay/
│   │   ├── Missions
│   │   ├── Combat
│   │   ├── WantedSystem
│   │   ├── Economy
│   │   ├── Businesses
│   │   └── Properties
│   │
│   ├── audio/
│   ├── ui/
│   └── assets/
│
└── Blender/
    └── Existing editable city and fleet project
```

This is a proposed logical structure. I'll preserve the existing project and its working deployment while introducing the game separately.

### Performance and world streaming

The current scene already contains **260,648 source triangles**, 81 geometry batches and approximately 31 MB of model data.

Loading the entire expanded city at its current detail density would exceed the practical memory limits of many browsers.

We'll use spatial streaming.

```text
       ░ ░ ░ ░ ░ ░ ░
       ░ ▒ ▒ ▒ ▒ ▒ ░
       ░ ▒ ▓ ▓ ▓ ▒ ░
       ░ ▒ ▓ ● ▓ ▒ ░
       ░ ▒ ▓ ▓ ▓ ▒ ░
       ░ ▒ ▒ ▒ ▒ ▒ ░
       ░ ░ ░ ░ ░ ░ ░

       ● Player
       ▓ Full environment detail
       ▒ Surrounding city
       ░ Distant skyline
```

#### Optimization techniques

- 64 × 64 metre world sections
- Asynchronous asset loading
- Predictive loading in the direction of travel
- Distance-based levels of detail
- Shared geometry and materials
- Instanced street furniture
- Texture atlas reuse
- Frustum and occlusion culling
- Physics simulation near the player
- Simplified distant NPC simulation
- Reusable vehicle and pedestrian pools
- Automatic unloading of distant districts
- Separate interior loading
- Shader-based environmental effects
- Web Workers for suitable background calculations

We'll preserve the original high-resolution models and textures at close range.

#### Performance targets

| Platform | Target |
|---|---|
| Desktop dedicated GPU | 60 FPS |
| Integrated GPU | 30–45 FPS |
| Mid-range mobile | 30 FPS |
| High-end mobile | 45–60 FPS |

These are engineering targets that we'll validate on actual hardware.

---

## 22. Save and progression system

The game will support persistent progress.

- Automatic saving
- Manual save slots
- Mission checkpoints
- Character appearance
- Purchased vehicles
- Vehicle modifications
- Owned properties
- Business progress
- Bank balance
- Mission history
- Player statistics
- Discovered locations
- Achievements
- Gameplay settings

Initially, we'll use browser storage through IndexedDB, with downloadable save files for backup and transfer between devices.

GitHub Pages can continue hosting the single-player game. Online multiplayer and synchronized cloud accounts would require a separate backend.

---

## 23. Development roadmap

All ten local releases passed their phase checks. The links lead to scope, measurements and remaining test limits for each release. The broader size and content figures in §2 are design targets.

| Phase | Release | Playable scope | Local branch and revision |
|---|---|---|---|
| **1** | [The First Streets](#24-phase-1-the-first-streets) | Character movement, both camera perspectives, collision, red car driving, expanded waterfront | `game/first-streets` · `2bf5247` |
| **2** | [Living Waterfront](#25-phase-2-living-waterfront) | Traffic AI, pedestrians, public transport, vehicle entry and exit | `game/living-waterfront` · `1ea402f` |
| **3** | [City Expansion](#26-phase-3-city-expansion) | Old town, suburbs, downtown, highway and larger road network | `game/city-expansion` · `6c03303` |
| **4** | [Life in Porto Lume](#27-phase-4-life-in-porto-lume) | Interiors, shops, money, employment, phone and saving | `game/life-in-porto-lume` · `9d2d598` |
| **5** | [Law and Disorder](#28-phase-5-law-and-disorder) | Police, wanted system, combat, vehicle damage and emergency services | `game/law-and-disorder` · `b019245` |
| **6** | [After Dark](#29-phase-6-after-dark) | Dynamic time, weather, nightlife, sound and radio | `game/after-dark` · `520e1f8` |
| **7** | [Beyond the City](#30-phase-7-beyond-the-city) | Countryside, airport, mountains, farms and forests | `game/beyond-the-city` · `9d46e85` |
| **8** | [Land, Sea and Air](#31-phase-8-land-sea-and-air) | Boats, planes, helicopters, trains and heavy machinery | `game/land-sea-and-air` · `170b583` |
| **9** | [Under the Sun](#32-phase-9-under-the-sun) | Story campaign, factions, heists, progression and multiple endings | `game/under-the-sun` · `3c39782` |
| **10** | [Complete Edition](#33-phase-10-complete-edition) | Optimization, controller support, mobile refinement, achievements and additional activities | `game/complete-edition` |

Each release has an independent offline ZIP under `dist/releases/`. The first six were verified on 27 December 2026 and the final four on 28 December 2026.

---

## 24. Phase 1: The First Streets

The first release should establish how it feels to explore, drive and switch between the two perspectives.

### World

- [x] Expand the current 48 × 35 metre diorama to approximately **300 × 250 metres**.
- [x] Preserve all recognizable existing buildings and vehicles.
- [x] Remove the display plinth from gameplay.
- [x] Extend Via Marina in both directions.
- [x] Add approximately 15–20 interconnected city blocks.
- [x] Add residential side streets.
- [x] Add multiple intersections.
- [x] Add a coastal driving route.
- [x] Add functional pavements and alleyways.
- [x] Add a vehicle garage.
- [x] Add a petrol station.
- [x] Add a small police station.
- [x] Add a player apartment.
- [x] Extend the waterfront and ocean.
- [x] Add surrounding terrain and a distant skyline.

### Player

- [x] Fully animated original character.
- [x] Walking, running, sprinting and jumping.
- [x] First-person mode.
- [x] Third-person mode.
- [x] Grounded collision physics.
- [x] Proper stairs and slopes.
- [x] Vehicle entry and exit animations.

### Vehicles

Three fully controllable starting vehicles:

- [x] Red R:TN hatchback.
- [x] Riva scooter.
- [x] Relay delivery truck.

Each needs steering, acceleration, braking, suspension, lights, engine sounds and a driver-seat camera.

### Initial gameplay

- [x] Free roam
- [x] Working minimap
- [x] GPS route guidance
- [x] Basic economy
- [x] Player health
- [x] Initial traffic and pedestrian reactions
- [x] Five introductory missions
- [x] Basic police pursuit
- [x] Garage and vehicle storage
- [x] Save and load
- [x] Desktop and mobile controls

### First five missions

| Mission | Objective |
|---|---|
| **01 — Welcome to Porto Lume** | Arrive by train, explore the station and find your apartment |
| **02 — The Red Machine** | Collect the original red hatchback and learn to drive |
| **03 — Special Delivery** | Complete a timed delivery across the waterfront |
| **04 — Midnight Run** | Participate in your first street race |
| **05 — Trouble on Via Marina** | Experience a police pursuit and meet your first criminal contact |

### Phase 1 acceptance criteria

Verify each item in the playable build before advancing to Phase 2:

- [x] You can walk from the station to the harbour without clipping through buildings.
- [x] Both camera perspectives work smoothly.
- [x] You can enter the red car and drive around the entire playable district.
- [x] The street network connects without visible teleportation.
- [x] Vehicles respond properly to steering, acceleration and braking.
- [x] Pedestrians react to approaching vehicles.
- [x] All five missions can be completed.
- [x] Saving and reloading preserves progress.
- [x] Desktop and mobile controls are functional.
- [x] The original Porto Lume showcase remains available.

### Phase 1 verification · 27 December 2026

- Local release `game/first-streets`. Build with `cd web && npm ci && npm test && npm run build`. The showcase remains at `/` and the game opens at `/game/`. The public release at the top of this document is tracked separately.
- `web/test-game.mjs` starts on Platform 1, uses real pedestrian and bicycle-model controls, and completes the five missions consecutively with collisions, 25 traffic vehicles, the moving tram and pursuing patrol. It uses the same `stepCity` as the playable build. No position changes between jobs. The separate clear-road and failure-path tests reset fixtures after the story run.
- The run finished all ten race gates in 84.90 s, evaded the patrol in 18.58 s, and reached Alba with €1,735. Real-time traffic can change a route; the test proves a complete route through the district. The playable world uses a 300 × 250 m footprint including water and 20 blocks. The pedestrian area ends at the sea wall.
- `web/scripts/landmark-check.mjs` verified 20 apartment steps, 2.04 m minimum stair headroom, 2.65 m at the door, 55 furniture support points and 3.61 m minimum truck clearance. The station staircase has 26 treads and continuous sloped collision support. All three vehicle parking spaces clear the static colliders.
- Chromium 147 on the GTX 1650 loaded the original 4096², 4096 × 2048 and 2048² atlases. Checked the train arrival, both perspectives, lights, dashboard, scooter and truck views, garage recall, lunch and healing, map waypoint, pause settings, real reload, simultaneous touch input and six portrait/landscape viewport sizes. No errors in the final game or showcase runs. The desktop station sample was 52.9 FPS on High. Phone testing used touch emulation.
- Strict TypeScript, Vite production build, extracted ZIP (including both HTML entry points and local launcher), original showcase poses, in-browser camera change and pause passed. The root showcase still contains the 260,648-triangle original model. No changes to the packed `.blend` or the GLB.

---

## 25. Phase 2: Living Waterfront

**Local release · 27 December 2026 · `game/living-waterfront`**

[Technical brief](PHASE_2_BUILD_PROMPT.md) · [Game](http://127.0.0.1:5208/game/) · [Local download](http://127.0.0.1:5208/Porto-Lume-ThreeJS.zip)

### Phase 2 acceptance criteria

- [x] Coordinate lights and civilian driving at 18 intersections. Give each direction 10 seconds of green, 1.8 seconds of amber and 1.2 seconds of all-red clearance. Restore the phase from game time.
- [x] Vary speed, acceleration and following distance. Yield on occupied crossings, reserve turns across the tramway and pass a stationary vehicle on a clear, wide straight.
- [x] Keep the 70 original people and 86 pavement walkers. Add eight people who wait and cross at zebras, 18 waterfront residents who shop, converse or read, and a passenger exchange at each stop.
- [x] Run Bus 08 through Ponente, Centrale, Molo Tre, Monte Alto and Borgo Ovest. Shuttle Tram 03 between Lido and Costa Bella via Centrale.
- [x] Let the player choose a platform on the map, wait or cancel, pay €2 at boarding, look around, change perspective, request or cancel the next stop and get off through open doors. Prevent boarding during timed runs and pursuits.
- [x] Keep a safe checkpoint at the most recent clear platform. If a landing is blocked, carry the request to the next stop without a second fare. Accept existing Phase 1 saves.
- [x] Approach an accessible side of each personal vehicle, animate the car and truck doors within the available space, and refuse unsafe exits. Keep three working driver views.
- [x] Complete the five introductory jobs with live traffic and a separate continuous journey on foot, by bus, by tram and into the R:TN. Preserve the showcase and both local releases.

### Phase 2 verification

Run `npm test && npm run build` in `web/`. All simulations use the game’s 60 Hz step. The two route tests start independently at Centrale.

| Check | Observed result |
| --- | --- |
| [Five jobs](web/test-game.mjs) | Walked 172.5 m to the car. Finished the ten gates in 91.13 s, escaped in 18.60 s and reached Alba with €1,735. The failure tests cover arrest and the delivery deadline. |
| [Interchange](web/test-game.mjs) | Platform 1 → Bus 08 → Molo Tre → walk to Costa Bella → Tram 03 → Centrale → R:TN. Two fares cost €4. No resets or manual repositioning during the journey. |
| [Traffic and passengers](web/scripts/waterfront-check.mjs) | Two starting times, 475 stop lines crossed without running a red, all 25 drivers stopped and restarted, longest wait 14.70 s. All eight zebras used; minimum distance from a crossing pedestrian’s centre to a vehicle footprint 1.43 m. All eight stops served and passenger paths clear of static obstructions. |
| Extended traffic run | Ten different start times across 3,210 simulated seconds. Observed 4,618 approaches crossing stop lines, zero crossings on red, zero car/tram overlaps. Longest stationary wait 21.30 s; minimum pedestrian centre-to-vehicle distance 1.08 m. This was an additional local stress run. |
| [Service doors](web/scripts/service-doors-check.mjs) | 40 poses at eight platforms. The moving bus leaves open to 0.798 m. Each tram door clears its original 0.624 m panel width. Maximum error between the door centre and painted stop was 6.4 mm. |
| [Passenger views](web/scripts/ride-view-check.mjs) | 57,600 exterior follow and orbit samples, eight stops, viaduct, corners and five tram reversals. No detected camera collisions. Largest automatic-follow movement in one step: 0.80 m. |
| [Personal vehicles](web/scripts/door-check.mjs) | 72 entry/exit sequences, 1,424 open-door poses, three wall spacings. |

**Browser and package.** A short station sample in Chromium 147 on the GTX 1650 at 840 × 546, High, measured 58.1 FPS, 98 draw calls and 320,895 submitted triangles. Frame rate varies by view and device. The original 4096², 4096 × 2048 and 2048² atlases loaded at full resolution. Tested both perspectives, settings, desktop input, simultaneous touch steering and look, all stop labels, fare and cancellation, 10× waiting and real save reload after leaving Lido. The player returned on foot to Lido with €118 and first-person view intact. Both maps fit without scrolling at 360 × 640, 390 × 844, 412 × 915 and their landscape rotations, plus 840 × 546 and 1366 × 768. The game, transit and showcase Chromium runs logged no errors.

Strict TypeScript, Vite, original 48 s loop, archive integrity and both extracted entry points on launcher port 5210 passed. Local archives: `dist/releases/Porto-Lume-First-Streets.zip` and `dist/releases/Porto-Lume-Living-Waterfront.zip`. The latter contains 20,297,750 bytes, SHA-256 `616fba6b406b937fff8786f73136a8d715f7d0f1deb3777d08181e01478c929f`. The preview serves a copy at `/Porto-Lume-ThreeJS.zip`. The packed Blender file, the original GLB and public Pages deployment are unchanged.

**Limits.** This release serves one district. The train at Centrale remains part of the station scene. Public transport is passenger-only; traffic can delay the bus. Citywide schedules, railway expansion, driving jobs and the other districts remain future work. Mobile checks use Chromium emulation. Physical phone performance is unmeasured.

---

## 26. Phase 3: City Expansion

**Local release · 27 December 2026 · `game/city-expansion`**

[Technical brief](PHASE_3_BUILD_PROMPT.md) · [Play the current release](http://127.0.0.1:5208/game/)

### Phase 3 acceptance criteria

- [x] Connect all six northern streets to 54 new city blocks, bringing the total to 74. Walk from the road into Piazza dell’Orologio, across the square at Torre Aurora and into Parco degli Aranci.
- [x] Drive the divided four-lane A1 in either direction. Match the wheels, traffic, signs, railings, camera and navigation to the curved road and elevated deck.
- [x] Add regional drivers, pavement walkers, market and office visitors, and a tennis match. Keep the original signals, crossings and two transit lines operating.
- [x] Choose all four destinations by name or marker on the city map. Keep the Waterfront and Transit views legible at phone sizes. Continue a saved trip in the R:TN on the bridge.
- [x] Retain the original stories and transit tests. Travel from Platform 1 on both services, collect the car, stop and walk at each new district, cross the A1 and return to the waterfront on foot, in one continuous run.
- [x] Verify both game perspectives, keyboard and touch controls, the original showcase and the independent offline package.

### Phase 3 verification

| Check | Observed result |
| --- | --- |
| [World and navigation](web/scripts/expansion-check.mjs) | 170 surface street sections and 777.1 m of A1, 11.555 km total. 33,052 street samples, 12,432 highway lane samples, six street joins and three landmark approaches. Peak grade 5.96%; 260 rays against the rendered deck, worst support error 0.40 mm. |
| Buildings and cameras | 21.9 MiB of packed architecture in the three districts. 33.32 m clock tower and 84.34 m Torre Aurora. 27,984 highway camera samples in six runs; shortest follow 6.74 m, largest step 0.45 m. 3,000 title camera checks in two aspect ratios. |
| [Street life](web/scripts/regional-life-check.mjs) | All 46 new drivers travelled at least 869 m in 120 s; 71 civilian drivers total. 108 new pavement walkers, 36 additional visitors, 129,636 samples including tennis returns and net clearance. |
| [Continuous city trip](web/test-game.mjs) | Bus 08 → Molo Tre → Costa Bella → Tram 03 → Centrale → R:TN. After €4 in fares, 2,579.0 m of driving and 164.7 m of landmark walks in 266.3 s. The car reached 93.8 km/h and 6.20 m above sea level on the bridge. Finished with €116 and 100 health. |
| Existing game | All five jobs, €1,735, 91.13 s time trial and 18.60 s escape. 475 legal crossings of stop lines, eight passenger exchanges, 57,600 passenger camera samples and 72 boarding and exit sequences. |

**Browser.** Chromium 147 on the GTX 1650 at 840 × 546, High, measured 58.45 FPS, 124 draw calls and 387,975 submitted triangles at the station. Short samples at the clock tower, downtown, park and bridge measured 59.34, 58.76, 58.81 and 58.78 FPS respectively. Tested all three maps at 360 × 640, 390 × 844, 412 × 915 and their rotations, plus 840 × 546 and 1366 × 768. The four named buttons and map targets set the same coordinates in every layout. Checked the five title shots, reduced motion, simultaneous steering and look, transit, settings and both camera modes. Reloaded a real save at (−31, −687.35) on the bridge; the first-person view, San Marco waypoint, 6.2 m elevation and ability to drive survived. The original three texture sizes, showcase controls and 48-second loop passed. No browser errors. Mobile measurements use Chromium emulation; physical phone performance is unmeasured.

**Packaging.** Strict TypeScript, Prettier, `git diff --check`, `npm test` and `npm run build` passed. Verified the extracted launcher on port 5210, both HTML pages, linked assets and localhost/LAN responses on 5208. `dist/releases/Porto-Lume-City-Expansion.zip` · 20,324,226 bytes · SHA-256 `880664db8d62d8bf12d673a6cb2d5f69913deb031acc783931024ab8b729ccd0`. The first two release archives, original GLB, editable Blender project and published site remain unchanged.

**Scope.** The hills beyond the bridge are scenery. The regional drivers use the outer A1 lanes. The transit routes still serve the waterfront. The new shop fronts at this checkpoint are exterior displays.

---

## 27. Phase 4: Life in Porto Lume

**Local release · 27 December 2026 · `game/life-in-porto-lume`**

[Technical brief](PHASE_4_BUILD_PROMPT.md) · [How to play](README.md#your-first-shift) · [Game](http://127.0.0.1:5208/game/) · [Combined offline ZIP](http://127.0.0.1:5208/Porto-Lume-ThreeJS.zip)

### Phase 4 acceptance criteria

- [x] Walk into six furnished spaces in the existing city. Keep both camera modes, moving entrance doors, solid furnishings, staff and access to the flat over the bakery.
- [x] Accept, cancel, resume and finish paid work on foot, in the R:TN, on the Riva and in the Relay. Require a handoff at every stop, protect the current story and pay once on completion.
- [x] Use cash, a bank balance, transaction history, takeaway food, jackets, a lifetime transit pass and a purchasable second safehouse. Prevent overdrafts and duplicate unlocks.
- [x] Open the phone by keyboard or touch. Use Jobs, Places, Maps, Wallet, Bank, Bag, Messages, Wardrobe, Homes, Camera, Photos and Saves. Keep the phone responsive and the simulation paused behind it.
- [x] Keep previous saves readable. Resume inside an interior with a shift underway, restore owned items and balances, keep three manual slots, export and import a JSON backup and reject bad data without replacing the game.
- [x] Retain all earlier job, driving, transit and showcase checks. Verify the local launcher, LAN preview, both entries, archive and unchanged original assets.

### Phase 4 verification

[Full simulation](web/test-game.mjs) · [Shop geometry](web/scripts/interior-check.mjs) · [Work](web/scripts/work-check.mjs) · [Finances](web/scripts/daily-check.mjs) · [Save slots](web/scripts/save-check.mjs)

Each new shift test starts independently with €120. The same 60 Hz simulation runs throughout each journey, with the original fleet, moving tram and all civilian drivers. The walking runs visit both counters. Each driving run enters the correct vehicle from the street, comes to rest at every required loading point and uses the real handoff condition. The simulations finish with 100 health. A separate accounting test completes all five in succession for €975 gross pay.

| Shift | Distance | Time | Final cash |
| --- | ---: | ---: | ---: |
| Workshop breakfast | 314.1 m | 50.4 s | €230 |
| First edition | 169.2 m | 27.8 s | €185 |
| The fitting | 936.8 m | 106.8 s | €365 |
| Lunch express | 842.2 m | 102.8 s | €275 |
| The packing round | 1,625.4 m | 203.4 s | €520 |

**Placement.** Six openings 1.72 m wide, paired door leaves in 546 poses, 4 mm minimum travel clearance and 1.866 m clear between retracted leaves. 72 sprint traversals at three lateral offsets and 14,544 first- and third-person camera samples. The 656 ray checks from furnishing and staff bases to the rendered tiles measured a maximum support gap of 1 mm at the joints. The largest furnishing mesh used 33,340 vertices. Room 12 retained all 20 steps, 2.04 m stair headroom and 55 support checks.

**Browser.** In Chromium 147 on the GTX 1650 at 840 × 546, High, the short station sample measured 58.16 FPS, 132 draw calls and 403,947 submitted triangles. Third-person samples at the six interiors measured 58.66–58.80 FPS and 80–172 draw calls. Checked the phone and menus, all three map views, touch inputs, automatic doors, keyboard and touch prompts, service counters, the parcel on the courier’s bag and kerbside pickups. Verified all three manual slots, a reload mid-delivery at Panificio Luna, a second reload with purchased items and a villa, a legacy save, a real JSON download and restore, rejection of malformed data, and a persistent photo with JPEG download and confirmed deletion. Tested the three portrait sizes 360 × 640, 390 × 844 and 412 × 915 and their landscape rotations, plus 840 × 546 and 1366 × 768. Mobile testing used Chromium emulation. Physical phone performance remains unmeasured.

**Regression and delivery.** All five story jobs reached €1,735, the original city tour finished at 100 health, both transit lines passed the passenger checks and the original showcase passed its 48-second loop and camera tests. Strict TypeScript, Prettier, Vite, `git diff --check`, archive integrity and the extracted launcher on port 5210 passed. Checked the preview and ZIP over loopback and LAN. `dist/releases/Porto-Lume-Life-in-Porto-Lume.zip` · 20,356,063 bytes · SHA-256 `f25bcee18e68e767371dff3b45f7fbc73a6bf7c9e09036d9f31fb4d407fd7468`. The three earlier ZIPs, GLB, Blender source and public site remain unchanged.

**Scope.** These six venues and five contracts start the city's employment and property systems. Other storefronts remain exterior scenery. There is one additional purchasable house. The gallery stays in this browser; save files carry game progress separately. The next milestone is **Phase 5: Law and Disorder**.

---

## 28. Phase 5: Law and Disorder

Independent release on `game/law-and-disorder` from `9d2d598`. [Technical brief](PHASE_5_BUILD_PROMPT.md). In free roam use **Phone → Dispatch → City incidents**. The five introductory missions retain the original scripted rules. Equipment, enforcement, traffic, shift and service logic share the fixed 60 Hz simulation.

### Phase 5 acceptance criteria

- [x] Witness reports and street officers, vehicle pursuit, roadblock, tactical van, search helicopter and offshore launch across five wanted levels. Break contact for gradual search decay. Arrest or surrender leads to the staffed police desk, a fine and possible vehicle impound.
- [x] The harbour ledger (€220), Red seal (€580) and Signal 112 (€140) with GPS, interactions, cancellation, nonviolent options and one payment per completion.
- [x] Six equipment choices, armour, lock-on, guard, dodge, cover, magazine and reserve ammunition, reloading, hit reactions and recoverable knockdowns. Switch perspectives. Keep residents out of target selection.
- [x] All three vehicles show reversible damage and lose performance after serious impacts. A disabled motor can catch fire. Working fire, tow and medical crews, Garage Vela repairs and clinic recovery.
- [x] Save and restore calls, injuries, armour, equipment, car condition, incident stage, impound and search status. Preserve existing story, shifts, travel and old saves. Desktop keys and simultaneous touchscreen actions.

### Phase 5 verification

**Simulation.** Completed the negotiation at 100 health and the alternate route using four stun charges. Drove Red seal continuously with the real player controller, 728.0 m, three searches cleared, 100 health, €580 paid once. Restored an active Signal 112 call and completed the handoff. A separate escalation reached each star, lost each star in order when hidden, and checked detention, a €150 fine, impounded-car reload and zero-cash release. Drove a worn hatchback to a disabling collision. Verified fire response, towing, clinic recovery, ambulance billing and full repairs. Original story: 5/5, €1,735, 91.13 s time trial, 18.60 s pursuit. Original continuous city tour: 2,579.0 m driving and 164.7 m walking, both fares, 93.8 km/h on the A1, health 100. All five shifts reached their final payment.

**Placement.** The clinic is on the east side of Centro Storico. Checked 129 support contacts (1 mm maximum gap), 26 collider edges, 183 walking samples, 3 × 2.897 m door clearance, 3.31 m canopy and 3.40 m ambulance-bay clearance. Moved one street palm and rechecked the upper ward against adjacent scenery: zero intruding triangles. Previous vehicle-door, interior, stair and transit tests remain in the suite.

**Delivery.** All 14 Chromium checks passed on the built site, including the 11 earlier suites. Tested keyboard and touch, full save import and reload, two perspectives for all six equipment choices, three damaged cockpits, emergency arrivals and simultaneous movement, aim, fire and pause. No UI button overlaps across 360 × 640, 390 × 844, 412 × 915, their rotations, 840 × 546 and 1366 × 768. Mobile coverage is Chromium emulation. On the GTX 1650 at High, 840 × 546, Centrale averaged 60.00 FPS over 98 frame intervals, 135 draws and 420,433 submitted triangles. The five-star waterfront view registered 181 calls and 510,804 triangles; the in-game frame counter showed 45.25 FPS during the scripted exercise, including test overhead. Logs and views: `dist/qa/law-and-disorder/`. `npm test`, strict TypeScript, Prettier, Vite and diff checks passed.

**Package:** `dist/releases/Porto-Lume-Law-and-Disorder.zip` · 20,399,638 bytes · SHA-256 `945a7633324f34781e2cd043a0bdc1dc75f06a54b5a2af47be8b59fb60adf564`. The extracted `start.py` launcher served both entries and all nine built assets on loopback 5210. The local and LAN previews on port 5208 served byte-identical pages and ZIP.

**Scope.** Combat uses animated reactions and recoverable falls. Scuffs, broken glass, tyre compression, smoke and fire are reversible effects. The tow boom and spray are animated; vehicle delivery occurs on completion. Calls restart their route on load. Police searches persist, while individual combatants and pursuit vehicles are reconstructed. The launch and helicopter are response units. Player-controlled travel by water and air belongs to Phase 8. The public showcase and editable fleet remain unchanged.

---

## 29. Phase 6: After Dark

[Technical brief](PHASE_6_BUILD_PROMPT.md) · local branch `game/after-dark`, based on `b019245`. Press **N**, tap the clock or choose **Phone → After Dark**. In free roam, select **Club Miraggio**, set 22:00 and start GPS. Enter from the north, visit the east bar and play the west booth.

### Phase 6 acceptance criteria

- [x] Run a 24-minute day with 1×, 4× and Hold. Change the clock independently of the service timetable and mission timers. Preserve Midnight Run's night override.
- [x] Light the original buildings, station, city windows, apartments, traffic, ships and lighthouse. Animate a sun, moon, stars and cloud banks with sunrise, sunset and blue hour.
- [x] Make all seven forecasts playable, with wet grip and braking, gradual drying, puddles and spray, slower traffic, umbrellas, blowing leaves, weather shelter, thunder and a reduced-motion setting that suppresses lightning.
- [x] Synthesize six original stations and changing local sounds on the existing Web Audio master. Keep the title silent, support radio on foot and in vehicles, fade to silence on pause and restore the selection on load.
- [x] Open Club Miraggio nightly 18:00–04:00. Walk in, buy an €8 soda, play a 16-beat set at 120 BPM, cancel, replay and collect the correct fee once.
- [x] Save weather, volume, time, station and results alongside the earlier fields. Accept older saves, preserve the previous releases and verify both pages in the extracted ZIP.

### Phase 6 verification

**Gameplay.** Chromium followed the waypoint on foot from the approach pavement, through the entrance to both counters. The first drink took health from 59 to 84 and cash from €120 to €112. A cancelled set paid nothing. Sixteen timed Space presses earned 100% and €150. After a full page reload, the player had €262, 84 health, one completed set, Breeze Jazz at 37%, a held clock at 22:00 and a thunderstorm. The closed booth rejected a daytime attempt. From 14 m/s, dry versus storm braking distances were 6.42/8.83 m for the hatchback and scooter and 8.79/12.09 m for the truck.

**Geometry and sound.** The entrance measures 3.60 × 3.259 m. The fixture checked 724 support contacts (maximum gap 1.60 mm), 13 collider edges and 258 walking samples, with no scenery clashes. All 13 offline audio scenarios passed at 48 kHz stereo. The station peaks ranged from 0.240 to 0.329. Rapid tuning and pause created 1,869 sources over the test, peaked at 105 live or scheduled and finished with zero. Live Chromium playback used one 48 kHz context. The pause meter fell below 0.001 RMS.

**Production.** All 18 Chromium exercises passed across desktop and emulated touch, including three portrait sizes and their landscape rotations, the original showcase, prior releases' gameplay, reload, reduced motion and capture review. The legacy fixture removes `after` as well as `daily` and `order` to recreate the actual early save envelope. A v1 record with just the newest extension and both intervening extensions missing remains invalid. `npm test`, `npm run test:audio`, `npm run build`, strict TypeScript, Prettier and diff checks passed. Vite still reports the shared Three.js chunk above 500 kB. Evidence: `dist/qa/after-dark/`.

| High, GTX 1650, Chromium 147, 840 × 546 | Sample FPS | Draw calls | Submitted triangles |
| --- | ---: | ---: | ---: |
| Centrale, 10:30, clear | 60.00 | 136 | 420,459 |
| Via Marina, 22:00, thunderstorm | 60.00 | 221 | 518,138 |
| Market, midday rain | 60.00 | 245 | 604,932 |
| Miraggio dance floor, 22:00 | 60.00 | 73 | 180,982 |

These are short samples. Four seven-weather cycles held steady at 237 geometries, 16 textures and 40 programs. Physical mobile performance remains unmeasured. Reflections and beams are stylized shader effects. News uses text over synthesized cues, and street voices are distant murmurs. The three-day forecast repeats. Player-controlled aircraft and boats remain in Phase 8.

**Package:** `dist/releases/Porto-Lume-After-Dark.zip` · 20,436,483 bytes · SHA-256 `817c77a3c08fde1ec5f063750d9978762e0366bcf8d4af8ab5dbb71d6c0e9adb`. The extracted launcher served both pages and all nine built assets on loopback 5210. The LAN and loopback previews on 5208 matched the build. The original GLB, editable fleet and public showcase are unchanged.

---

## 30. Phase 7: Beyond the City

[Technical brief](PHASE_7_BUILD_PROMPT.md) · local branch `game/beyond-the-city`, based on `520e1f8`. In **Free roam**, choose **O** or **Phone → Outings → Start outing**. Open **M → Region** to see both sides of the city. Choose a stop in Outings to reroute the job. Collect stamps on foot with **F**, **E** or the action button. Playable flight, rail, boats and heavy equipment are scheduled for Phase 8.

### Phase 7 acceptance criteria

- [x] Drive from the original waterfront through the city into both wings without a loading screen, fast travel or a vehicle change. Keep the A1 connected, the four portal openings clear and the other boundary walls intact.
- [x] Follow the forest trail to the waterfall, climb the winding pass to the 61 m belvedere, cross the farm track to the staffed cooperative and walk into the passenger terminal. Protect the operating runway.
- [x] Run the aircraft circuit, grazing sheep, windmill, forest wildlife, waterfall, rural traffic and pedestrians. Carry day, night, weather, lighting, audio and emergency calls into the new terrain.
- [x] Support both perspectives, weather-dependent handling, touch controls, the regional map, GPS and changing destinations from the phone.
- [x] Pay €400 once per completed outing. Keep partial stamps, elapsed time and results through reload. Accept the four previous v1 save formats. Block conflicting jobs, patrol-time stamp collection and invalid progress.
- [x] Verify both pages and assets in the offline package, desktop and emulated touch play, earlier gameplay, original asset hashes and LAN delivery. Keep all six earlier releases independent.

### Phase 7 verification

**Continuous play.** The integrated test started at the Free roam spawn on Via Marina, entered the R:TN and drove to Bosco. It climbed the northern road to Monte Alto, descended the southern pass, crossed the city to Valle Verde and took the eastern loop to the airport. It covered **4,521.4 m driving and 150.9 m walking**, including the trip past the check-in desks to the north windows. The fourth stamp took the balance from €120 to €520 at 511.0 seconds. Health remained at 100. The test used the real 60 Hz player, steering controller, collision world and all 89 drivers. No position or time was reset en route.

**Independent browser checks.** Chromium used selected starting positions for the approaches, collected the summit stamp first, reloaded at 61.06 m with the first-person camera, radio and next stop intact, then finished the set. Reloading at the terminal retained one fee, one completion and the best time. Replay and cancellation kept the prior result. The phone paused the clock. The save tests also covered a full wallet, mixed jobs, manual destinations and malformed records. Removing `outing`, `after`, `order` and `daily` reproduces the first v1 save shape.

| Check | Measurement |
| --- | --- |
| Roads and GPS | 4.284 km added, 15.839 km total. Four 10.8 m gateways; 22,018 lane checks, 20 directed GPS routes and 2,100 ground rays. Maximum support error 0.002 mm, peak grade 18.23%. |
| Pass cameras and wheels | 45,816 lens samples across the three player vehicles, two approaches, two directions and both views. Minimum chase distance 6.41 m, largest frame step 0.45 m. All 76,360 wheel probes matched the intended 2 mm offset to two decimal places in millimetres. |
| Rain and stopping | 710 wet-surface rays found exactly one layer. At 14 m/s the hatchback and scooter stopped in 6.42/8.83 m on dry/wet asphalt and 7.81/11.78 m on the farm track. The truck took 8.79/12.09 and 10.70/16.10 m respectively. |
| Bosco | 987 rooted trees. Nearest tree or prop in the checked corridor 8.10 m from a through-road centre. Clear approach, protected pool and open sightlines to the falls. |
| Monte Alto | 407 trees and 3,379 flower clumps. 12,504 rock contact samples, 0.28 m embedment, 0.38 m minimum bell clearance and an 8.25 m road reserve. |
| Valle Verde | 3,829 grounded instances including 520 trees, 440 vines and 24 sheep. Mill sails clear the ground by 3.60 m and the tower by 1.31 m. |
| Airport | 1,594 clear walking samples; 5,220 perimeter samples closed. 4,963 flight intervals and 1,204 wheel contacts. Minimum fence clearance 8.79 m. No low rain particles inside the hall in either storm view. |
| Rural life | 18 additional drivers, 30 extra walkers, 21 completed emergency dispatches and seven five-star pursuit locations including the bends and summit. |

**Rendering and sound.** Visibility checks use both the camera and sun frusta, with one shared buffer per static vegetation batch. The shadow window follows the slope. The revised vault blocks rain in departures, and the travelling aircraft sound uses the same trajectory as its model. All 17 stereo renders at 48 kHz passed, including the falls, clearing, aircraft and shelter. Rapid tuning and pause still ended with zero active sources.

**Production.** All 23 Chromium exercises passed: five for the new world plus the 18 earlier checks. At the four destinations, the camera review covered both perspectives at dawn, in daylight, during a thunderstorm and at night. All three vehicles were checked in chase and driver views, including a wet ascent. The touch suite exercised 360 × 640, 390 × 844, 412 × 915, their landscape rotations, 840 × 546 and 1366 × 768. The phone and map stayed usable through live rotation. Four loops through all seven weather states and the new districts held at 370 geometries, 19 textures and 46 shader programs. The reduced-motion test held the mill stationary.

| High, GTX 1650, Chromium 147, 840 × 546 | Sample FPS | Draw calls | Submitted triangles |
| --- | ---: | ---: | ---: |
| Centrale · clear | 60.00 | 135 | 421,101 |
| Western gate, facing the city | 60.00 | 106 | 257,311 |
| Cascata Azzurra | 60.00 | 52 | 198,693 |
| Forest track | 60.00 | 79 | 315,514 |
| Monte Alto · café | 60.00 | 34 | 111,610 |
| Monte Alto · approach | 60.00 | 33 | 175,409 |
| Valle Verde · cooperative | 60.00 | 117 | 348,435 |
| Valle Verde · windmill | 60.00 | 44 | 87,890 |
| Terminal · clear | 60.00 | 46 | 79,378 |
| Terminal · thunderstorm | 60.00 | 43 | 74,208 |

These were short desktop runs. Touch testing used Chromium emulation; mobile performance on physical hardware is unmeasured. Some wider, more detailed views cost more than the rural target. At 1000 × 625, the fixed cooperative view drew 126 calls and 364,338 triangles, and looking back into the city from the western approach drew 252 calls and 645,747 triangles. The original game textures and quality levels are intact. Vite still warns about the game and shared port chunks exceeding 500 kB before compression.

`npm test`, `npm run test:audio`, `npm run build`, strict TypeScript, Prettier and Git whitespace checks passed. Evidence: `dist/qa/beyond-the-city/` contains `simulation.log`, `verified.json`, `performance7.json`, `driving.json`, contact sheets, browser captures and the offline launcher checks. Chromium opened the extracted showcase and game and reported zero external resource requests.

**Package:** `dist/releases/Porto-Lume-Beyond-the-City.zip` · 20,478,124 bytes · SHA-256 `ee5972cbc09b3754db6a05dd18b385ad078dfccc6df3aab61d88d521b1db42d1`. Both pages and all nine production assets were served from the extracted archive by `start.py` on loopback 5210. The loopback and LAN previews on 5208 matched the build byte for byte. All six prior ZIPs passed integrity checks and retain the original GLB. The editable Blender project, original viewer and public `main` remain unchanged.

---

## 31. Phase 8: Land, Sea and Air

[Build brief](PHASE_8_BUILD_PROMPT.md) · branch `game/land-sea-and-air`, based on `9d46e85`. In **Free roam**, open **Phone → Fleet** or press **I**. Choose a vehicle, set GPS and approach its marked gate on foot. Use **F/E** to board or hand over, **V** to switch views, **P** for the live field guide and **Esc** to pause. [Detailed controls](README.md#land-sea-and-air--vehicle-duties).

### Phase 8 acceptance criteria

- [x] Board all six vehicles from reachable operating points in one world. Navigate from the waterfront to the terminal with the existing driver, street simulation, traffic and collision geometry.
- [x] Pilot a Mira tug through the moorings, make fast to a tender, tow it back and secure it. Protect the quay, sailboats, lighthouse, other work sites and open-water limits.
- [x] Take control of the scheduled Black Cherry, run to Belvedere and back, stop both coaches, exchange passengers and release the locomotive to its timetable. Keep the steam, rods, wheels, doors and passengers synchronized.
- [x] Lift a pallet into a loading bed and lower the empty forks to park. Extend, lift, slew, curl and tip the excavator into a separate receiver with a safe return to work position.
- [x] Taxi the Waypost, rotate, steer in flight, drop mail over Bosco, land and return to the apron. Fly Gabbiano over the city, hold a rescue hover, winch up the survivor and return to the pad. Keep the passenger perimeter closed and manage conflicting airport traffic.
- [x] Provide first and third person, local guidance, touch and keyboard controls, weather response, night lighting and synthesized sounds. Pause the controls on modal screens and present a clear route back to the departure gate on recovery.
- [x] Save completion counts, best times and one wallet receipt per paid handoff. Support old saves, replay, emergency and job locks, premature handoffs, cancellation and portable backup. Reload an unfinished run at the gate on foot.
- [x] Test the new duties, previous gameplay, physical placement, performance, browser layouts, asset integrity and extracted launcher. Keep the seven previous releases and public showcase intact.

### Phase 8 verification

**How the duties work.** The operating sites are part of the same map. Driving to the airport uses the normal road graph; the last stretch of the GPS line goes around the check-in counter. The operator boards at the public gate. Each vehicle uses a separate 60 Hz controller and contributes a moving world target to the camera, weather, sound, city simulation and radar. While operating, the on-foot position remains the checkpoint. Boarding requires free roam with no active job, service call or police search. Other work stays locked until handoff. Finish locally or explicitly abandon a duty to restart it. The logbook follows `outing` in the v1 save envelope. To reproduce the earliest save remove `fleet`, `outing`, `after`, `order` and `daily`, in that order.

| Duty | Measurement or test | Payout |
| --- | --- | ---: |
| Mira | 130.1 m controlled tow circuit. Separate clear and storm trials returned within 1.05 and 1.27 m of the berth. Minimum tug-centre distance to an anchored sail envelope 3.84 m, protected radius 3.05 m. | €220 |
| Black Cherry | 212.04 m round trip. Dry and wet braking errors 0.745 and 0.632 m before the guard aligned the coaches. Both door cycles, four leaves, two driving positions and line limits checked. | €260 |
| Quay 25 | 46.4 m manoeuvring. Fork spacing 650 mm, stroke 860 mm and bed 720 mm. Checked under-height stop, pallet attachment, fork travel, steering, placement and empty return. | €180 |
| Quarry HX 07 | Fixed tracks. Bucket swept 70°, maximum radius 4.604 m. Minimum clearances 0.111 m above the deck and 0.191 m above the bin rim. Lift and curl interlocks, load transfer and reset exercised. | €200 |
| Waypost | 4,366 m in a separate hand-steered clear trial and 8,192 m with storm, missed rotation, boundary correction and cancelled approach. Minimum measured clearance 1.17 m to parked aircraft and 13.35 m over the perimeter fence. | €360 |
| Gabbiano | 2,977 m guided rescue and 2,954 m storm recovery with an interrupted hoist. Main rotor radius 4.492 m; 14.3 m of cable and 61 deck-contact frames per successful pickup. Wheels and skids rest at apron y 0.045 m. | €320 |

**Boundaries.** The tug stays in the bay with simplified hull and towline contacts. Belvedere is an exchange halt on the viaduct. There is no street exit there. The forklift has steering assistance on the painted bend and the excavator uses articulated links on a fixed base. Gravel and the mail parachute are animated. Airfield traffic is held during manual operation. Taxi and landing are assisted. The player can bank, change throttle and adjust altitude in the flight corridor. The rescue helicopter has optional guidance and protects its two vertical approaches. Unfinished duties restart at the gate on load. The logbook and payments persist.

**Connected run.** Starting at the Free roam spawn, the player covered 694.2 m on foot and 1,219.6 m in the red R:TN. The same simulation completed all six duties in 711.6 s, retained 100 health and took the wallet from €120 to €1,660 with six receipts. There were 14,062 camera samples (6.65 m minimum boom), 27 portable save round trips and a scan of 4,582,674 vertices in the flight corridors. The tallest measured terrain was 84.58 m above sea level.

**Release checks.** 29 Chromium exercises, including a full touch run of both freight jobs, 30 stereo audio scenarios, strict TypeScript, production build, simulation, formatting and archive checks passed. On High at 840 × 546 the GTX 1650 held 60 FPS in these short samples. Four weather and vehicle loops stabilized at 390 geometries, 27 textures and 44 programs. The helicopter crossing cost 250 calls and 597,215 triangles, above the 550,000 target. Physical phone performance remains unmeasured. Vite reports two chunks over 500 kB. Evidence: `dist/qa/land-sea-and-air/`.

**Package:** `dist/releases/Porto-Lume-Land-Sea-and-Air.zip` · 20,513,841 bytes · SHA-256 `b8c03313d821040b87574e187f680cc0c732eb78bfad9eed9fe56094de6e1438`. The extracted launcher served both pages without external resource requests. LAN and loopback downloads matched. Seven earlier releases, the GLB and the Blender file retain their hashes.

---

## 32. Phase 9: Under the Sun

[Technical brief](PHASE_9_BUILD_PROMPT.md) · [Playable guide](README.md#under-the-sun--the-harbour-campaign) · `game/under-the-sun` from `170b583`.

### Phase 9 acceptance criteria

- [x] Preserve the opening jobs and enable all eight chapters from a new or returning Free roam save.
- [x] Connect the forged manifest to the physical bakery, pier, Vela and Levante, run a timed night circuit and use the real city search system for two staged heists.
- [x] Track seven faction standings. Offer relationships, preparation, alternate getaway gates, a final vote and four reachable endings. Award one fee per chapter and keep the ending’s contract bonus during replay.
- [x] Provide keyboard and touch interactions, routing, a suspendable phone casebook, retries, save migration and portable checkpoints. Exclude simultaneous jobs and reject unreachable choices.
- [x] Test the playable branches, original game, showcase and offline build. Verify the eight previous releases and preserve the source art.

### Phase 9 verification

The new arc runs alongside the opening five jobs. At the bakery, Sofia hands over a suspicious manifest. Alba, Teo, Nina, Elena, Chiara, Ivo, Leone, Serra and Rico trace the paper trail. Trust is derived from choices in order. It cannot be edited separately in a save. The two deciding contacts each give one group the three points needed for a seat at Rico’s table. Costa, Valle and Aurora also gain or lose standing. There are four crews, with distinct preparation sites and one to three stars of police response.

| Ending | Final handoff | Continuing benefit |
| --- | --- | --- |
| A working waterfront | Valle Cooperative | The packing round +€50 |
| Keys to the marina | Banca Aurora | The fitting +€50 |
| The night harbour | Sartoria | Lunch express +€50 |
| The public record | Commissariato | First edition +€50 |

The integrated fixture checked 97 encounter locations, 28 gate passes, eight escapes, four crews and endings, a surrender, activity locks, wallet limits, cancellation, malformed decisions and 210 portable save round trips. Each full playthrough added €3,430 before expenses. The police outcome paid €115 on the next First edition shift. The timed Costa test drove the red R:TN continuously through all five gates for 344.9 m in 39.1 seconds and finished at 100 health. Branch tests placed the player at each encounter. The campaign is not a single recorded drive across all four branches.

Chromium played the union route with selected staging locations, checkpoints, two puzzles, escapes, an ending and replay. The wallet went from €120 to €3,550. Eight viewport sizes covered opening, contact, suspension and resumption, including a live rotation. The named contacts use the casebook, existing shop staff, carried papers, Alba’s pier appearance and the in-world gold route. The story changes job payments and the epilogue; it does not replace district geometry.

The 29 earlier Chromium exercises and two campaign exercises passed. The seven fixed rendering poses for the next comparison are in `dist/qa/under-the-sun/poses.json` with PNG captures. The full simulation, 30 audio checks, strict type check, production build, formatting and whitespace checks passed. Physical mobile performance is unmeasured and Vite warns about the game and port chunks. The extracted launcher served both pages in Chromium with no outside resource requests. The LAN and loopback downloads matched the build. All nine ZIPs pass integrity checks, including the original GLB hash. The editable Blender file is unchanged.

**Package:** `dist/releases/Porto-Lume-Under-the-Sun.zip` · 20,522,608 bytes · SHA-256 `80ee9f64f51499be97889f19f4a112fdace3822904b7b8db18acf87e45e38105`. Evidence: `dist/qa/under-the-sun/`.

---

## 33. Phase 10: Complete Edition

[Technical brief](PHASE_10_BUILD_PROMPT.md) · [Playing and controls](README.md#complete-edition-controls-and-activities) · local branch `game/complete-edition` from `3c39782`.

### Phase 10 acceptance criteria

- [x] Use the standard Gamepad mapping for driving, flight, looking, actions and menus. Check dead zones, held buttons, disconnect, reconnect and optional rumble with injected inputs.
- [x] Save touch handedness and vibration preferences. Check both orientations, live rotation, simultaneous gestures and cancelled touches.
- [x] Derive 22 achievements from permanent records. Check old saves, campaign replay, portable saves and browser reloads.
- [x] Walk to the east quay and through Miraggio’s north door. Test fishing and five darts, failed attempts, scores, payouts, retries, interrupted play and wallet limits.
- [x] Reduce triangle submissions without changing mesh detail, textures, camera, lighting or shadow geometry. Compare both paths within the same frame.
- [x] Verify earlier modes, the production build, audio, both pages of the extracted package, preview downloads and all ten ZIPs. Preserve the public showcase and the original Blender and GLB files.

### Phase 10 verification

**Activities and saves.** The 60 Hz simulation walked both approaches against the world collision geometry. Play sets a route to the east rail (66, 15.6) or Club Miraggio (−254, −183). The world pauses while the activity runs. Fishing gives a 1.05-second bite window followed by a 12-second fight. The darts guides speed up with each throw. In Chromium, a 2.823 kg catch and five inner bulls took the wallet from €120 to €249. A reload during a round restored the venue without a payout.

The v1 save adds `edition` after `campaign`: fish landed, best weight in grams, completed rounds, best score and inner bulls. The game derives awards from permanent progress including previous endings. Earlier save formats remain readable. Touch and vibration preferences stay in local browser storage.

**Input.** The controller checks exercised the standard Xbox and PlayStation button layout, analogue triggers, stick dead zones, menus, driving, helicopter controls, activities, unplugging, held buttons on reconnect and unavailable or rejected vibration. Touch tests covered 360 × 640, 390 × 844, 412 × 915, all three landscape rotations, 840 × 546 and 1366 × 768. They included simultaneous steering and lift, pointer cancellation, a live rotation and a complete darts round. Chromium simulated gamepad input and touch. Physical controllers, rumble motors, integrated GPUs and phone frame rate, battery use and heat remain unverified.

**Rendering.** The city checks scenery against both the camera and the light’s shadow volume. Large opaque, single-sided walls use two index ranges: a full list for shadows and a camera list that skips faces turned away from every eye position in the current cell. Cells span 12 m at the waterfront and 16 m in the city, with a 20 cm guard band. The extra index and plane data cost memory. The simulation verified 125,179 skipped back faces across four town views. The table compares the same frame with the optimization disabled and enabled at 840 × 546 on High.

| View | Triangles before | Triangles after | Reduction | Draw calls after | Changed pixels |
| --- | ---: | ---: | ---: | ---: | ---: |
| Centrale | 435,149 | 360,488 | 17.2% | 136 | 0 |
| Helicopter over the city | 635,625 | 539,639 | 15.1% | 255 | 0 |
| Bank | 242,058 | 223,575 | 7.6% | 119 | 0 |
| Waterfront at night | 193,355 | 149,675 | 22.6% | 75 | 0 |
| Bakery | 398,435 | 339,576 | 14.8% | 161 | 0 |
| Valle Verde | 174,790 | 173,522 | 0.7% | 76 | 0 |
| Bay from above | 148,370 | 98,052 | 33.9% | 37 | 0 |

All 3,210,480 RGB pixels matched across the seven pairs. The separate Phase 9 captures used identical camera matrices, but four of those older frames differed (night 24,681 pixels, bakery 4,172, Valle 2,877 and bay 604). Only the paired renders within the same frame isolate the optimization from changes in the running world. A separate series of 16 short samples on the GTX 1650 measured about 60 FPS at 840 × 546 on High. These desktop measurements do not establish a frame rate on other devices.

**Release.** All 35 production Chromium exercises passed, including the 31 from Phase 9. The full simulation, 30 stereo audio checks, strict TypeScript build, formatting and whitespace checks passed. Vite warns about the two chunks over 500 kB. The extracted `start.py` served the showcase, Fleet, campaign, achievements and fishing on loopback with no external resource requests. Both preview downloads matched the archive. All ten ZIPs passed integrity checks. The original GLB in every archive and the editable Blender file matched their recorded hashes.

**Package:** `dist/releases/Porto-Lume-Complete-Edition.zip` · 20,533,628 bytes · SHA-256 `eb092835d312ece58c234ff387a05a5ccc7b30a7c1e5b5a916fb96ebf74347e3`. Evidence: `dist/qa/complete-edition/`.

---

## 34. Preserving our current work

We'll keep the existing project accessible throughout development.

| Version | Location |
|---|---|
| **Original interactive showcase** | [Existing Porto Lume demo](https://george3232-foo.github.io/porto-lume/) |
| **Source repository** | [GitHub — Porto Lume](https://github.com/george3232-foo/porto-lume) |
| **Open-world game** | Local `/game/` on `game/complete-edition` · [earlier branches](#23-development-roadmap) |
| **Editable Blender project** | Existing `R-TN Fleet.blend` |

Use a separate development branch for the game. Keep the current showcase as a stable release.

---

### Art direction

The most valuable thing about our project is its art direction. The colourful buildings, handcrafted vehicles, painted textures, signage and Mediterranean waterfront give it a recognizable identity.

**Preserve that visual style throughout the entire game.**

Imagine walking out of Hotel Aurora in first person during heavy rain, seeing the cinema lights reflected on the wet pavement, hearing a tram approaching, watching passengers leave the station, getting into our red hatchback, switching on the headlights and driving along a coastal highway toward a completely different district.

That is the experience I want us to build.

The ten local releases connect the waterfront to three inland neighbourhoods, a mountain pass, forest, farms and the international airport. They bring paid work, shopping, home ownership, pursuits, nightlife and vehicle duties to the same world. Pilots can now leave the airport, cross downtown and return by air.
