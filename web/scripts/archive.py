"""Write the distributable static site and a local-only launcher. No npm install needed by the recipient."""
from pathlib import Path
import zipfile,shutil
root=Path(__file__).resolve().parents[1];out=root/'dist';arc=out/'Porto-Lume-ThreeJS.zip'
for folder,name in [('three','Three'),('@fontsource/outfit','Outfit')]:
    shutil.copyfile(root/'node_modules'/folder/'LICENSE',out/(name+'-LICENSE.txt'))
with zipfile.ZipFile(arc,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=5) as z:
    for path in sorted(out.rglob('*')):
        if path==arc or not path.is_file():continue
        if path==out/'index.html':
            html=path.read_text();html='\n'.join(line for line in html.splitlines() if 'Porto-Lume-ThreeJS.zip' not in line);z.writestr('Porto Lume/index.html',html)
        else:z.write(path,'Porto Lume/'+path.relative_to(out).as_posix())
    z.write(root/'scripts'/'start.py','Porto Lume/start.py')
    z.writestr('Porto Lume/Read me.txt','''PORTO LUME  /  Under the Sun  /  Complete Edition

Unzip first. Run python3 start.py in this folder (Windows: py start.py).
A local-only server opens the city in your browser. Stop it with Ctrl+C.
To play Under the Sun, choose View settings > Play Under the Sun or add game/ to the address.
WASD moves or drives; drag to look, V switches view and F enters/exits.
Space jumps or brakes, Shift sprints, B walks, M opens the map and Esc pauses.
L controls headlights, H sounds the horn and C looks back. R aligns the camera.
Tap the minimap to place a waypoint. At Casa Limone, go upstairs to room 12.
Head north through Centro Storico, downtown and San Marco. Take either outer
avenue to join the A1 and drive across Ponte del Sole. Select a landmark on
the city map to follow a route, or open Transit and select a stop label.
F / E or the gold action button waits for or boards a bus or tram. A ticket
costs EUR 2. Use the action again to cancel a wait, request the next stop
or step off when the doors open. V switches between the cabin and exterior.
An onboard save resumes on the most recent clear platform.

Street Life  /  Local update
Visit the red and green produce stalls or approach a painted food window on
foot. Use F/E, A/Cross or the gold button to eat. The prompt shows the price.
Full health costs nothing. Check the receipt under Wallet. Newsstands offer
free directions. Businesses follow local hours; try 12:30 in After Dark.
Allow crossing traffic to clear before driving into a junction. The parked
street vehicles are scenery. The red hatchback, scooter and truck are yours.

Complete Edition  /  Phase 10
Choose Free roam and open Phone > Play. Find Breakwater fishing or Five darts,
select GPS, walk to the gold ring and press F/E. Use Space, A/Cross or touch.
Tap to cast. When the float dips, strike and hold in short bursts to reel in.
In darts, stop the horizontal guide and then the vertical one. Throw five darts.
Play also holds achievements, controller help, vibration and touch handedness.
On localhost or HTTPS, press a button on a standard Xbox or PlayStation pad.
Release all controls after menu changes. Left stick moves, right looks, triggers
drive and reverse. A/Cross interacts, X/Square uses tools, Y/Triangle changes
view, B/Circle sprints or brakes. Bumpers lower/raise. D-pad up opens Phone.
Use the D-pad to move through menus and A/Cross to select. B/Circle goes back.
Menu/Options pauses. View/Create opens the map. Hardware support varies.

Under the Sun  /  Phase 09
Choose Free roam > Phone > Story (Z), or finish the five opening jobs.
Start the case at Panificio Luna. Follow the gold route and use F/E at a stop.
Play eight chapters. Choose your contacts, rebuild the two documents in time
order and lose the search before delivery. Check Story for trust and rewards.
Suspend there to do other work. Replay keeps endings and the rest of the save.

Land, Sea and Air  /  Phase 08
Choose Free roam. Press I or open Phone > Fleet. Select a vehicle, set GPS,
travel to its gate and board on foot with F/E. Press V to switch views.
W/S drive, A/D steer, Q/X lift or lower, Shift brakes, Space operates a tool.
On touch use the left stick and the labelled controls. Open Fleet during a duty
for instructions. Park and hand over with F/E to collect one receipt. Pause >
Abandon duty ends an incomplete run without pay. Loading an unfinished duty
returns you to the gate on foot. Your logbook keeps completed runs and bests.

Mira (EUR 220) - West quay. Brake inside 7.5 m of the orange tender. Hook it
below 1 knot, pivot and tow it home. Secure below 1 knot within 3 m of port.
Black Cherry (EUR 260) - Centrale platform 1. Wait for the train. Drive west
with W, brake at Belvedere, Space to cycle doors. Reverse with S and repeat.
Quay 25 (EUR 180) - East pier. W into 01, Q to lift, S to the blue stop,
W+A to turn left, X to unload, S to reverse home and X to lower fully.
Quarry HX 07 (EUR 200) - West pier. W extends, Space scoops, Q raises,
D slews, S pulls back, Space tips, A returns and X lowers to park.
Waypost (EUR 360) - Departures gate 1. W taxis to 27, W+Q takes off. Fly to
Bosco or hold Brake to follow the mail route. Space drops, then Space again
requests guided landing on 09. Space cancels guidance before final descent.
Gabbiano (EUR 320) - Gate 2. Space for Guide, Q to climb to 100 m. Over the
boat descend with X to 14 m. Release controls for the six-second winch cycle.
Guide and climb again. Descend onto the airport pad before handing over.

Beyond the City  /  Phase 07
In Free roam, press O or tap Phone > Outings. Start Postcards from Porto Lume
and drive through the east or west city gates. Collect all four stamps in any
order. Park and press F or tap the action button on foot. The fourth stamp
pays EUR 400. Choose Outings to change stops, abandon the job or play again.
Stamps, the active route, time and best result are saved with your game.

M > Region shows both sides of the city. Use R in the map to switch views.
Pick a destination or use 1 to 4: Bosco waterfall, Monte Alto viewpoint,
Valle Verde cooperative and airport departures. Walk through the terminal
to watch the aircraft from the north windows. The runway is restricted.

After Dark  /  Phase 06
Press N or tap the clock for After Dark. At 1x, one city minute passes per
second. Hold the clock, speed it up to 4x, or jump to a different time.
Choose Auto for changing conditions, or select any of the seven forecasts.
Rain reduces grip. Headlights come on automatically at night and in poor
visibility. Press L to take control. Midnight Run sets its own conditions.

Pick a station in After Dark > Radio or press T to tune and Y for off.
Close the phone to listen. Music, weather and city sounds are synthesized
locally. The pause menu controls all sound. Porto News uses text bulletins.

In Free roam, choose After Dark > Club Miraggio. Set the time to 22:00,
then choose GPS. Go in through the north entrance on foot. From 18:00 until
04:00, the east bar serves a blood orange soda for EUR 8 (+25 health). At the
west booth, press F to start. Tap Space, click, or tap the gold button when
a bead reaches the centre of the track. Play 16 beats at 120 BPM. Score at
least 45%, 65% or 90% to earn EUR 50, 90 or 150. F ends a set early.

Law and Disorder  /  Phase 05
In Free roam, open Phone (P) > Dispatch > City incidents. Start The harbour
ledger to negotiate or fight, Signal 112 to help the paramedics, or Red seal
for a driving challenge. Stay out of sight to clear one star at a time.
Select Dispatch > Surrender to accept a fine. Release impounded vehicles on
foot at the police desk. Clinic, garage and police GPS are in Vehicles & GPS.

On foot, tap Gear or press Tab. Keys 1-6 equip, 0 holsters. J or left click
attacks; K locks on, G guards, Q dodges, X uses cover and U reloads. F or E
interacts. On touch, the right-hand buttons appear after equipping gear.
Emergency services sends an ambulance or tow. Fires trigger an automatic
response. Garage Vela does full repairs. The original story and shifts keep
their own rules. Save before quitting; use Phone > Saves to transfer progress.

Life in Porto Lume  /  Phase 04
Open the phone with P or the phone icon. Choose Jobs > Workshop breakfast in
Free roam. Follow the route to the downstairs counter at Panificio Luna. Take
the rolls to the tailor across town. Stand near a counter and press F/E or
the gold action button to collect, deliver or shop. For vehicle jobs, stop
inside the gold kerb marker in the assigned vehicle before using the action.
Open Jobs to cancel your shift. Finish it to collect the full payment.

Places gives directions to all six interiors. Buy food to use from your bag,
choose a jacket at Sartoria, find a lifetime Porto Pass at the bookshop or
buy Villa Ginestra in San Marco for EUR 1,500. Bank transfers and Wallet are
on the phone. Camera takes an in-game picture; Photos holds up to 24 shots.

Phone > Saves gives you three manual slots and JSON export/import in addition
to the usual automatic progress and pause-menu save. Save data belongs to
this browser at this address. Export a file before changing devices, browser,
host or port. Download photos separately as JPEGs. The launcher uses port
5210 when available. Older saves keep existing possessions and default to
a clear morning with the radio off when time and radio data are absent.

Alternatively host this folder on any ordinary static web server.
All models, painted textures, lettering and fonts are included. No external services are required.

Drag to orbit; right-drag or use two fingers to pan. Scroll or pinch to zoom.
Click a vehicle to follow. Drag to release. Use the camera menu to visit Platform 1
or the Tugboat circuit. Space pauses, arrows change views, R resets, H hides the UI.
The model download is the static, 11-vehicle base. The page supplies the animated
coaches, passengers, crew, smoke, water and traffic. Keep all site files together.
''')
with zipfile.ZipFile(arc) as z:assert z.testzip() is None
print('Packaged',arc.name,arc.stat().st_size,'bytes')
