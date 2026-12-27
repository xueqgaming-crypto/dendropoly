# Dendropoly • public alpha

Run with Node 24. From this folder run `npm run dev`, then visit http://localhost:8080. No dependencies. On Windows use Node 24 and run `node local.mjs`. The local server stores worlds in worlds.sqlite. Keep a backup with the server stopped. Host behind HTTPS for remote play. For Cloudflare Workers use `bash scripts/build.sh`, then `node scripts/validate-artifact.mjs`. Deploy dist/server/index.js as an ES module with a persistent D1 binding named DB and a current compatibility date. The worker creates its table on first play. Do not publish local saves. Run `node test.mjs` for the simulated-clock integration tour.

## Play

Start on desktop. The highlighted parcel is reserved for your seat. Choose one land offer, plant a grove and charter another plot for wetlands. Use Tech tree for the next goal. Five seconds equal a day. Data accumulates at 45% health and labs speed this up. Trade surplus for ore and mine selectively. Watch purity and soil. Building over an occupied lot replaces its project. Drag to pan, scroll in to enter a parcel and scroll out to return, hold Shift to zoom, use arrows on the map toolbar to rotate and the split square to color soil fertility. Click the music toggle to listen.

Build an orbital dock at era VI. The dock is revealed during play. Build all eight modules in six stages each for first flight. Navigator assists approach. Battery reduces launch costs. Cargo raises capacity, Laboratory improves scans, Cabin carries passengers, Oxygen slows depletion and Seed bank lowers colony cost. Choose a destination and approach manually or spend power on assistance. Land within 12 km. Move the mouse to look, WASD to move, arrows to steer, Shift to sprint, Space to jump and Esc to regain the cursor. Scan, then settle with wood and a sample. Fly home or use emergency return. The first four planets are accessible before era VIII.

Invite copies the URL for this world. Share privately. Each separate browser profile claims one of four permanent seats. Keep the same browser storage and bookmark the URL for reconnecting. A new world is available under Crew. Sharing lets teammates replace your structures and board a cabin from the same planet. Crew can gift land or five units of the resource selected for payment in Economy.

Both rivals must opt in via Rivalry. Raids target active stewards in management on the same world. A pride costs 25 credits and a swarm 18. Defend within 45 seconds. A surviving raid destroys one project, then another every 20 seconds up to four for lions or three for insects. Land survives. Pay 4 for a spear (short reach, double damage) or 9 for a bow. Face nearest threat, aim and click while mouse-locked or press F. Win 6 credits for clearing a raid. Each inhabited holding earns credits every three days. Timers continue after disconnect.

## Engineering and limits

The original 18 by 18 grid, four starts, habitat concepts and three views guided a rewrite. A Canvas 2D renderer projects heightfields with layered sprites, view culling, cached terrain and simplified distant detail. This is not a full mesh engine. Clipping and sprite overlap can occur, particularly on steep slopes. Advanced shadows, individualized building meshes, detailed animal anatomy, full accessibility, remappable keys and touch exploration are unfinished. Music is an original short loop with playback changes.

Ecology is per world. Fourteen species or functional groups have population or biomass equations. Vines are a separate pressure index. Four scan labels share one reward model. Raids use timed approach paths, range and aim checks with no obstacle collision. Population and inventory are shared across your colonies. 32 destinations use deterministic variations. Flight shows a single target at a time. Detailed star systems, stations, alien diplomacy, separate planetary markets, treaty negotiation, advanced food webs and diplomacy beyond the Nexus remain future work.

Server checks purchases, ownership, era requirements and movement bounds and uses versioned writes. Polling every 650 ms can delay input and movement. No account recovery, seat removal, anti-cheat service, abuse controls or load guarantee. Keep invitation URLs private. Catch-up is capped at 120 days per absence. Default headers and platform hosting quotas apply. Intended for small trusted groups.

The included local integration tour exercised 150 Worker requests with four sessions, reconnect, both raid outcomes, era X, assisted flight, passengers and colonies. One Node 24 run took 932 ms with 16242 KiB peak sampled JS heap and 1745 characters per response on average. These are local measurements with a simulated clock and SQLite, not hosted latency or client memory. Settings displays the current browser frame rate. Stable 60 FPS has not been established.

## Establishing the food web

Open Life and stock turkey tail fungus and earthworms on claimed land. They recycle litter. Add a grove for willow oak, then deer and cougars. A meadow supports white clover, bumblebees and cottontails, which support bobcats. Both cats need a predator reserve. In wetlands introduce algae, then water fleas, bluegill and great blue herons. Population requirements appear in Life. Removing habitat causes decline. Trade includes emergency foraging. These are stylized gameplay relationships, not field ecology estimates.

## Standard controllers

Press any button after connecting. D-pad navigates, A activates, B returns, bumpers change tabs, View selects header actions, tap Start to zoom between the selected point and ground level, or hold Start to pause. Use the left stick to select parcels or move and right stick to rotate and zoom or look. X opens Build or jumps. Y switches LT between Harvest and Dematerialize. Left trigger sprints or tracks a target on the Rivalry screen. Right trigger fires or toggles soil. Test with node pad-test.mjs. Only simulated input was tested. Mapping depends on browser and hardware.

## Weather and frame timing

Thunderstorms run for five simulation days per 36-day cycle, offset by planet. Groves reduce erosion and wetlands help retain water quality. Use Settings → Preview storm to see the effects for 18 seconds without changing the simulation. Enable audio for the thunder and rainfall. Reduced effects suppress animated rain and lightning. Reduced motion preferences are honored on startup.

Procedural foliage is drawn once into a sprite atlas. The game separates terrain and creature drawing, skips unchanged frames, uses lower detail during camera movement and restores fine detail at rest. The Settings meter shows browser animation callbacks per second and JS drawing time, which excludes GPU completion. Test browser baseline suspends drawing for three seconds. In cloud Chrome a stationary map reached 60 FPS with a browser-only reading of 60 FPS. Other samples including traversal and storm scenes fell to 1–2 FPS. A full terrain repaint took 148 ms in one rotation sample. These are development observations before the final movement optimizations, not a hardware guarantee. Detailed tree sprites, procedural effects and stylized lighting are not photorealistic models.

## Living valley release

Return to the same URL and browser profile to keep playing. The live indicator reflects the last successful sync. Clients poll for changes every 650 ms when visible and idle. Timers advance server-side when the world is accessed, with up to 120 days of catch-up.

Each planet with settlements gets its own Miso, with an articulated orange and white model and temporary paw depressions. A guardian visits unclaimed sites every 15–20 seconds, creating springs, ridges and meadows. Up to 16 unclaimed blessings persist at once. Click Miso or open the Miso tab to locate the guardian or offer 3 food to influence the next site. Feeding adds up to three bonus levels to the upcoming blessing. Drag a creature over Miso or the circle that appears at top center. Release elsewhere to cancel. The Life panel can feed one population or biomass unit, including tiny organisms. The Miso panel offers a wild visitor. Wild visitors return after 12 simulation days.

The paw button centers a nearby animal briefly for inspection and capture. Wild animals are visitors to the starting valley. Resident animals belong to stocked habitats. Fish require wetland water, including when a meadow or project replaces a pond. Deer trails and rabbit hollows develop on restored habitats. Choose the triangle or Land → Shape terrain to raise, lower or level your own land, dig a wetland on an open parcel, or reset the elevation. Terrain boundaries remain fixed. This is parcel editing, without fluid dynamics.

First-person exploration uses WebGL with a projected Canvas fallback. Click the scene to hide panels and look around. E scans, Esc restores the menus. The landscape uses 3D geometry, moving grass, reflective water, procedural distant peaks and animated sky. Creatures and trees use stylized cutouts. Visual clipping is still possible. The cloud test browser sometimes reported 1 FPS in this mode. Stable high frame rates on a physical computer are unverified. Run node guardian-test.mjs for food web and guardian checks in addition to the standard tests.

## Frontier release

The original 18 × 18 valley sits inside a 54 × 54 world. You can explore beyond your holdings. Face an available frontier parcel and choose Expand territory to buy it with 2–4 wood or food. Continue across adjacent parcels until the outer boundary. Map purchases are also possible. Regional bonuses apply to oak groves in Fernwood, meadow food on the Amber steppe, reed water in Mist marsh and mined ore in the Silver highlands. Soil and browsing affect vegetation density, trails and rabbit hollows. The Land panel tracks the next milestone. Old saves retain parcel IDs, but terrain contours, costs and vegetation may differ.

Click to capture the mouse. Drag or use arrows if capture is unavailable. Horizontal rotation is unlimited. Look almost vertically up or down. Walk with WASD, sprint with Shift, jump with Space, scan with E and follow the Miso compass with M. The eye height is 1.36 metres at a scale of 20 metres per parcel. Passing gusts move foliage and add light drift. Reduced effects disable gusts. Enable sound to hear them.

Tab opens parcel management, L opens Life, and Esc releases the mouse. Select the parcel underfoot, the one in sight or existing land using Manage parcel. Use the same building, food web, trade, research and orbital menus in first person. Animal releases require suitable habitat and food. Look toward an introduced animal using Life, or choose Miso → Find Miso. First-person Miso has a fixed world size, projected as a depth-tested upright sprite.

### Creative house building

On a vacant parcel you own, choose Build a house. Each steward can reserve one 12 × 12 × 10 building area per planet. Each wood makes 24 cedar pieces, each seed makes 24 moss pieces, and each ore makes 24 pieces shared by the four mineral finishes. Removing a block does not refund it. Start from an empty plot or choose the 356-block starter cottage. Aim at the ground grid or a block face. Click to capture the mouse, then left click places, right click removes, R places and Q removes. Use 1–6 or scroll for material. B toggles the workshop on foot. Clear requires two presses. Release an empty plot from the map before changing its terrain. Blocks and houses persist. Houses are creative structures and do not replace the era requirement for Canopy homes.

### USB gamepads

Use a data-capable cable and a browser that recognizes the controller through the Gamepad API. Press any button. Pad in the header shows detection status. Standard layouts work automatically. For nonstandard devices open Pad → Remap controller, release each input between steps and skip absent inputs. Mappings persist in local browser storage per controller model. One gamepad steers one browser player at a time. Hardware compatibility is unverified.

Use the left stick to walk and right stick to look, X to jump, left stick press to sprint and Y to toggle the LT tool. A selects, D-pad navigates, left/right change dropdowns, bumpers switch tabs. B toggles full view on foot. In full view use D-pad up for Life, down to manage land, left to harvest and right to track Miso. Outside the workshop, press the right stick to claim. In the workshop RT places, LT removes and right stick press cycles material. Open the menu with B to exit the workshop.

Run node frontier-test.mjs, node guardian-test.mjs, node pad-test.mjs and node test.mjs for movement, building, ecology, simulated controller and server checks. Frame rates depend on browser, hardware and scene. No physical gamepad or sustained frame rate guarantee was tested.

## Civilization edition

The green guide action proposes one purchase, introduction or era change at a time. The Tech tree includes all fifteen projects. Use a different parcel per project to preserve its production. The field lab becomes available in era 3 for 8 wood and 3 ore. In era 6 the dock needs 6 alloy and 2 tech. Build Drive and Navigator there. Reach four worlds and build a Living nexus to finish. You can continue playing.

Economy shows the last simulated day's net production. Worker priorities divide a shared population into teams and modify output in colonies with housing. Teams are modeled in aggregate. Walking figures and construction flags visualize work. Individual routes are illustrative and buildings start operating right away.

Open /?watch for a local rules-based demonstration or /?watch=100 for fast playback. Use the day buttons or jump to unlocked eras. Continue after the Nexus to see all 32 destinations. The flight chart tracks the expedition. A short cinematic follows the first launch even at high speed. The AI runs in memory with no server writes. Background tabs suspend playback. Speed is a target subject to rendering performance.

Run node campaign-test.mjs for guided solo progression, depleted watershed recovery, and the full expedition. Run node frontier-test.mjs, node guardian-test.mjs and node pad-test.mjs for additional checks.


Open /?new to preview or regenerate a valley before committing to the first day. Browser storage retains the last world and a link to the previous world in Crew. Keep bookmarks for older saves. The server stores the terrain seed with each world. Original worlds retain seed zero. Run node valley-test.mjs to check terrain seeds and map switching.

While walking, pointer movement turns the view. The Walk button requests pointer lock for unlimited rotation where supported. After entering by wheel, one click captures the cursor for continuous rotation. Escape releases it. The wheel selects materials in construction mode. Use B to exit construction first.

## Wildlife and camera edition

Use Esc or ☰ to open the menu. The menu pauses solo world time until resume or a new join. Invited worlds with multiple seats keep running. Three automatic save slots use local browser storage for the world links and player keys. The world data is server-side. Reset and delete require confirmation. Shared worlds can only be unlinked from the local menu. Bookmark your world and keep your site data for access.

Scroll into the terrain under the cursor or select a point and choose Walk here. Scroll back through the elevated view and regional map to inspect all 32 planets. The system chart is a schematic. Flight still uses the ship and power. Right-click land for a bearing and range. Shift + right-click clears it. In construction mode use right-click to remove blocks, and in flight right-click to face the target planet.

Open /?new&wildlife for the rotatable field guide. Miso uses the same 3D rig across views with a sprite fallback. The other 13 original procedural models use instanced WebGL geometry with articulated joints. The map uses larger scale for visibility. Without WebGL the game falls back to illustrated animals. The viewer requires WebGL. Predators and prey respond locally within habitat bounds, while the population equations operate at world scale. Distant forage and movement are simplified. A bear visitor appears on the starting planet. To establish bears plant a grove, establish fungus, earthworms and willow oak, then introduce bears with 5 food.

The reference list in src/guide.js pairs each animal with an external listing. Some are broader taxonomic matches. The listings are for comparison only. No external mesh, texture, animation or third-party license is bundled. Run node wild-test.mjs for save protections, bear populations and geometry checks.


### Harvest and wildlife

Select a patch and press G or Harvest. On foot, aim at the ground and press G. Repeated harvests deplete cover in four steps. One step regrows every five days. Continuing on a bare developed site dismantles your building over three presses, or strips workshop blocks layer by layer. Habitat harvests may take one animal from a population of at least two. Settling fresh ground includes the first harvest. The receipt lists the land cost separately.

Drag animals on the map. A green ring marks suitable ground or water. Drop on Miso to feed the guardian instead. An occasional tornado crosses the landscape during a thunderstorm. Miso automatically gives chase and feeding increases the interception speed. Fallen trees recover after 14 days.

Run node season-test.mjs to check the new simulation rules and camera coordinates.
