# Swimming review

Chrome ran headless through Playwright on Windows with a Ryzen 5 5600 and GeForce GTX 1660 SUPER. The viewport was 960 × 540 for the two full rounds. The test used a fresh browser profile, the default seed, Medium, the ordinary game UI and developer travel. Specimen previews hold the player close enough to examine the rigs without a live attack. The tests in `tests/water.test.ts` separately exercise pursuit, escape and spawn rules.

## Round 1

An early 1280 × 720 attempt sent dive before the new level had finished loading. The level swap released that input. Developer water travel now sets the loading attribute until arrival. The script waits for arrival and for the breath meter when crossing the surface. A sideways current could also carry an idle player out of the tunnel approach. The middle lane now has still water.

The complete `review1` run forced the warning, then filled the room, dived and resurfaced. It repeated the crossing in The Deep End, Pool Rooms, Sunlit Pools, Tidal Arcade, Sanguine Reservoir, Parking Garage, Habitable Zone, Pipe Dreams, Electrical Station and Abandoned Office. It viewed the Long Swimmer, Undertow, Lurker and Drift underwater. There were no page or console errors.

- The hood hint covered the breath meter. Moved air higher and separated the text.
- The meniscus looked like a drawn line. Replaced the heavy stroke with overlapping soft bands and shorter persistence.
- The creatures were washed out, with bead-like limbs. Replaced the ellipsoid batch with continuous tapered cross sections, per-vertex shading and a darker silhouette for the Lurker.
- Added depth marks, level-specific trim, pipe runs, extra daylight in Sunlit Pools and collision checks around the air bell, rails and submerged desk. The physics integration test also caught a crate sleeping above the bed. Wake submerged props on first contact and lower their sleep speed while sinking.

## Round 2

The complete `review2` run repeated all ten locations, flood controls, four underwater previews and surface crossings. It also selected Low, High, Ultra, Very Low, Ultra Low and Medium during a Sunlit Pools dive. The meter and hint were separately readable. The Lurker was dark again. The Drift still shared too much of its silhouette, so it now has a long pale keel and trailing filaments. The Undertow received two reaching chains with a fixed drain root. The renderer skips the dry reflection passes during dives. A follow-up `polish` run exercised the flood, Deep End and all four revised specimens. No page or console errors were recorded in either run.

[Surface crossing](docs/screenshots/water-surface.jpg) · [Sunlit Pools](docs/screenshots/water-sunlit.jpg) · [Undertow](docs/screenshots/water-undertow.jpg)

The second round used the in-game FPS counter with VSync off. Twelve samples taken one second apart after the developer fill and 4.5 seconds of warm-up were 119, 63, 114, 114, 103, 103, 115, 88, 115, 116, 114 and 100. This measures a filled room. It does not establish sustained performance through a natural rise. Cold streaming and some crossings were visibly slow. The counter fell to 5 during early loading, 17 during the garage dive and 18 on leaving the Habitable Zone pool. A later short run also dipped below 60. No GPU memory reclamation measurement was made.

## Travel, fallback and recovery

Forced WebGL 2 by hiding the browser WebGPU entry point before startup. The `route` run swam down the Deep End approach, followed the submerged lane to Sunlit Pools, saved by pausing underwater, reloaded, continued with depleted air and surfaced. The `blackout` run repeated travel and recovery, held dive to the final warning, observed a catch and waited for the wake-up with a full meter. Both runs recorded zero console and page errors.

[WebGL 2 lane](docs/screenshots/water-lane.jpg) · [Low-air warning](docs/screenshots/water-warning.jpg) · [After recovery](docs/screenshots/water-awake.jpg)

A full regression run caught a change to the 12 m room slab in non-pool basins. Restored its original dimensions beneath the dry rim. All 304 earlier tests and 12 water tests subsequently passed. The water tests include 100 seeds, real generated floor meshes at the room-description level, simulated passage swims, air-pocket clearance, buoyancy, enemy reactions, save validation and ten minutes of animation at 30 samples per second.

## Remaining limits

- Water in a flooding room is a bounded sheet. An open doorway can show an abrupt edge. Only the nearest event sheet is drawn when multiple old floods overlap the visible area. Deep basins repeat a common footprint.
- Particle depth, caustics, shafts and the lens film are approximations. The lower tiers and WebGL 2 use cheaper water shading. Tapered creature surfaces can look angular up close. Patrols stay close to a home basin and the Long Swimmer only ventures a short way onto the steps.
- The solver bounds travel time to open air by construction. It does not exhaustively sample all possible prop piles or every animated vertex against every wall. The browser runs used a forced warning and immediate fill to see the full depth. The scheduled rise, hold and drawdown were exercised in simulation. Sustained 60 FPS, hitch-free transitions and memory release remain unconfirmed.

## Repeat the browser checks

Run `npm run build`, then `npm run preview -- --port 4184`. In another PowerShell terminal use the following commands. The script writes screenshots and error reports to `output/water-<name>`.

```powershell
$env:LIVE = 'http://localhost:4184'
$env:TIERS = '1'
$env:BENCH = '1'
node qa/water.mjs review
Remove-Item Env:TIERS, Env:BENCH
$env:SHORT = '1'
$env:GL = '1'
$env:TUNNEL = '1'
$env:BLACKOUT = '1'
node qa/water.mjs blackout
```
