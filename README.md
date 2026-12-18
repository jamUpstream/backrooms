# Backrooms

**[Play in your browser](https://backrooms-aj7.pages.dev/)** · [Field guide](GUIDE.md) · [Screenshots](#gallery) · [Sound samples](#sound-samples)

A first-person exploration game by **jamUpstream**. You wake up on damp carpet under a buzzing fluorescent panel. A staircase can take you to another floor of the same building. A vent might take you somewhere else entirely.

[![The Yellow Rooms, with fluorescent panels, stained carpet and the creator's signature on the wall](docs/screenshots/start.jpg)](https://backrooms-aj7.pages.dev/)

> **Flashing lights, glitches and sudden sounds.** Select **Yes** at the **Reduce flicker?** prompt to soften the lighting effects. You can also disable jump scares and entities in **Encounters**, or enable subtitles and rebind controls.

## Phones and tablets

Play in landscape. Start requests fullscreen and a landscape lock. If either request is unavailable, rotate the device manually. Portrait pauses the simulation and clears held controls. A fullscreen button appears when supported outside fullscreen. The web app manifest also requests landscape and fullscreen when launched from a home screen.

- Drag the left stick to walk. Push to its rim to sprint. Swipe on the right to look. Adjust swipe sensitivity from 40% to 400% under **Access**. The default is 150%.
- Mobile starts at Very Low with immediate turning, motion blur, depth of field, lens effects and found footage off. Desktop starts at Low. Explicit quality and camera choices are kept. Adaptive quality is opt-in. Very Low on mobile uses a smaller flashlight shadow map.
- Start the game by touch for fullscreen and audio, then press a controller button. The touch controls return on tap or disconnect. Use the sticks to move and look, Start to pause, D-pad and A to navigate, B to go back, and hold View or Select for the objective. Unmapped mobile controllers with four axes and at least twelve buttons use the standard layout as a best effort.
- Mobile defaults to Uncapped with VSync off. The independent clock waits for GPU completion on WebGPU and WebGL 2. The counter measures game draws. The device and browser may present fewer frames. Enable VSync or set a frame limit to reduce battery use.
- Tap the hand to interact. Hold the crouch control to crawl or hide. Enable **Access > Toggle crouch** to press once to crouch and again to stand on touch, keyboard or gamepad. The crouch button stays gold while toggled. The arrows in deep water dive and surface. Hold either button beside the eye to lean left or right. Drag while leaning to turn. The eye still looks back and supports sliding sideways to lean.
- Hold the clipboard for your objective. The book opens the journal and the backpack opens inventory. Pause opens settings, save slots and the floor directory. **World** includes touch instructions and developer access.
- Hold **Skip** during a skippable sequence. In photo mode use the arrows for height, the shutter for a still and **Exit photo** to resume.

Run `npm run test:mobile` for Chrome touch emulation. Set `GL=1` to simulate the WebGL 2 fallback without fullscreen or orientation lock, and `INTRO=1` to exercise the intro. Device performance and native orientation behavior need physical testing.

## Continue a run

Choose **New Game** with the displayed seed or type another unsigned seed. **Continue** opens the most recent valid save. **Load Game** lists the autosave and three manual slots with their previews. Use **Esc > Save / Load** during play. Export downloads JSON. Import into a manual slot. Replacing an occupied slot and deleting a slot require confirmation. Delete also removes its backup. Saves live in IndexedDB on the current browser and origin. Copy an export before clearing site data.

The game requests a save each minute of play, on pause, on floor changes, when an objective advances and on hiding or leaving the tab. Chases, arrival scenes, camera scares, capture, moving into cover and passage transitions defer writes. A browser may terminate a tab before its final asynchronous write finishes. Use a manual slot before closing if you need an exact checkpoint. Resume skips the intro, restores the loaded inventory and grants at least 30 seconds without hunters. On a new run the bag for that seed remains available. A different seed has its own bag. The autosave is shared, so use a manual slot to keep multiple worlds.

## Swimming and diving

Hold **Space** to rise and **C** or **Ctrl** to dive. Hold **Shift** for a faster stroke. Move and look as usual. On a standard controller use A, B and the sprint trigger. The pickup, crouch and sprint bindings also control swimming. Swim toward a rim to pull out, or hold rise at a ladder. You can float quietly by releasing movement.

In World settings, choose Normal (40 seconds), Generous (70 seconds) or Unlimited oxygen. Hide the breath meter for sound and peripheral cues only. Sprinting costs another 48% air and a nearby threat another 24%. The last fifth of the tank brings a warning. Surfacing for four seconds restores a full breath. Blackout uses the normal dry recovery and mercy rules and preserves collected items.

- Deep pools use alternating bays in the Pool Rooms. The Deep End has the highest frequency. Elsewhere, flooded basins have a one-room buffer on all sides, including diagonal neighbours. The placement update removes some old basins while retaining the position and depth of those that remain.
- Look for recessed pools in Pool Rooms and its four named storeys. Dive in front of the steps and swim along the green lights beneath the tiled hood. Rise under its central brass light to take a breath, dive again to clear the lip, then swim through the far end. The Deep End leads to Sunlit Pools and the other hoods lead to The Deep End. Arrival adds the destination to visited floors with a Swim-through label.
- The world seed selects new basins outside passage, hall and pit cells. Selected rooms receive a new interior. The shared doorway grid, original starting cell and old travel links remain. Pool basins are 5.4 to 9.12 m deep. Parking, Habitable Zone, Pipe Dreams, Electrical Station and Abandoned Office sections use 2.6 to 3.58 m sumps. Their rims stay dry. A drain current tops out at 0.19 m/s against a normal stroke of 1.52 m/s.
- Flood warnings start with an irregular drip from a clear spot on the ceiling. Look for a spreading damp patch and listen for nearby impacts. The drops hit the rising water once the floor floods. Rooms without a clear path for the leak skip the event.
- Flooding events in World settings affect new events. Normal first checks after 224 to 558 seconds on the floor. Rare doubles the delay. Off leaves existing water in place. An eligible interior cell gives 14 seconds of warning, fills over 60 to 180 seconds, holds for 153 seconds and drains for 76 seconds, sometimes leaving 38 cm. Water pressure slows cover doors. Rising water forces an exit from cover before it can submerge the player. The solver reserves breathable headroom. Each flood is local to its room.
- The Drift retreats from approach. The Lurker crosses beneath deep water. When the drain rattles, swim away from the Undertow or break contact behind the hood. A Long Swimmer follows splashing. Hold still, leave the water or aim the torch at it. The Water creatures switch is under Encounters. Hostile and Entities Off still apply.
- A save retains breath, vertical position, drift velocity, tunnel progress, room water levels and soaking time. Active creatures reset on load. Grabs and captures defer saves. Quest equipment stays anchored, including over water. Its original pickup position is independent of loose props.
- In developer mode use **Water** to go to a basin, stage a flood or fill the current room, enable unlimited air, or preview a specimen. Creature previews are harmless and excluded from journal sightings. Enable Entities and Water creatures to see them. Developer flooding bypasses normal scheduling. Pool Rooms and permanent basins reject extra floods, including overlapping flood layers from older saves.

See [water review and limitations](WATER_LOG.md) and [save format](docs/SAVE_FORMAT.md).

Very Low and Ultra Low use translucent water with depth tint, ripples and simplified highlights. Selecting either preset sets vignette to 100% and exposure to -1 EV. Both sliders remain adjustable. Switching back restores the previous higher-tier values.

Sound captions follow the current room, water depth and the direction of nearby creature sounds. Watcher and Passerby footsteps follow their stride, so a stationary figure stays quiet.

### Water on the camera

Surfacing leaves beads that refract the scene, join together and run down the glass. Only resurfacing after submersion wets the lens. Wading, swimming at the surface and nearby impacts leave the lens dry. Turn off **Camera > Lens effects** to disable the spray. Steady camera reduces its density. The refraction and bead simulation are adapted from Stillwater. Water audio uses generated impact noise, bubble resonances, alternating strokes, depth filtering and drips.

### Elevators

The original seeded lift links now occupy recessed, full-height shafts. Face the closed doors and tap **Space** to call the elevator. Once the doors open, walk inside and press **Space** again to ride. The outer panel gives the current level and the cabin panel shows the destination. The doors reopen after travel, stay open while the threshold is occupied and close when you walk away. Use **Dev > Teleport to passage > Elevator** to find a real landing.

## Finding the way out

Hold **Tab** during play for your current task and survey counts. Release it to clear the view. The journal lists places you still need to visit. The field note, the journal and telephone calls give environmental clues without a compass heading, distance or waypoint. Dark blood smears can mark a stretch of floor. Their orientation is random and the marks break off before the destination.

Some rooms help you pick up the trail again. The current lead on **Tab** and in **Journal > Objective** changes as you search, take a detour, secure an item or finish a survey stop. On another floor, look for the type of passage suggested by the clue. Once the items or calls are complete, the lead favours unvisited areas on your level, then other missing floors and finally the unsealed exit. You can survey in any order.

Subtle selects one room in each two-by-two block and Clear selects two, excluding the starting room. In those rooms short, broken patches of blood can reappear along a walkable route from where you entered. They stop short of the target and skip water and unsafe ground. Occasional reminders wait until you are out of danger. Clear also names the next floor. None disables these leads. The original items, passages, survey requirements and exit stay fixed for your seed.

Escape requires both the seeded task and a full survey. Visit **all 11 main floors, 14 named sublevels and 9 special Yellow Rooms wings** in any order. Visits recorded in older saves count. Each named place counts once, even if you find multiple copies. The procedural floors and rooms can repeat indefinitely, so the survey covers this finite set. Motion, Outside, unnumbered special encounters and extra storeys are optional. The original rare door still gives its excursion, but cannot roll the end credits before completing the run.

- **Fuse chain** requires three ceramic fuses on different floors.
- **Deep descent** requires the service keycard and a sealed door on a named sublevel.
- **Signal** requires answering three service phones in sequence. Calls give sound and setting clues with text and browser speech synthesis where available.

Face a stand and press **Space**. The service pocket in **I** holds fuses and the card separately from the nine regular slots. The anchored models stay outside the loose-prop simulation. Facing the final door, press **Space** or walk into it after the seal releases. After Outside and credits, **Continue exploring** returns to the same seed. **New Game** advances to the next seed.

**World > Objective hints** offers None (no stains or journal transmissions), Subtle (sparse stains and remembered clues) and Clear (more frequent stains and immediate feedback). The task and survey checklist are available in every mode. Old transmissions are reconstructed from completed steps to avoid revealing direct instructions. **Dev > Escape** can select a task, preview the next stand or door and clear the autosave. Using **Complete step** on the door deliberately previews the ending without a full survey. **Go to next item** respects the seal.

Press **J** to pause and open the field journal. Rebind it under Access, use button 16 on a standard gamepad if the browser exposes it, or choose Journal in the pause menu. Browse Levels, Creatures, Items & slips, Objective, Events and Stats. A new discovery takes an in-game photograph. Sightings count individual actors. Sustained observation reveals additional notes. Completion covers the eleven base levels, named storeys, special areas, Motion, Outside, creatures, supplies, slips, events and escape. Repeated visits count separately from completion.

### Implementation notes

The objective planner reads existing room geometry without changing the generation stream. It checks reciprocal passages, flood-fills the player footprint on a 25 cm grid, rejects occupied stands and checks the exit approach. It searches for the first passage at least 64, 76 or 88 metres away for Rare, Normal or Relentless respectively. Off uses the Normal route. All target positions clear a 61 metre straight-line exclusion zone. Later targets can be near their arrival point. The solver uses reversible connections and omits vents, one-way drops and switchbacks from required steps. They remain available for exploration. Run `npx vitest run tests/progress.test.ts` for the seed sweep. Call `validate(seed, kind, difficulty)` from `src/objectives/plan.ts` for one world.

Persistent deltas cover moved and toppled props and locker hinge offsets. Fixed scenery doors retain their generated state. Collection IDs, remaining stack counts and objective steps are protected from eviction. See [the save schema](docs/SAVE_FORMAT.md) and [browser runs and limitations](PROGRESS_LOG.md).

## Exploring

Starting or continuing a run gives you **60 seconds of quiet play**. Walking and standing still both count. The intro, menus, photo mode, hidden tabs and transitions do not count. Changing floors keeps the same timer. Unexplained sounds, ringing phones, haunted props, scares and spontaneous creature encounters begin only after that minute, at their usual difficulty. Room hum, your own actions and safety cues stay audible. Explicit developer previews still work immediately.

- Eleven connected environments and a hidden stop-motion world called **Motion**. One seed determines the layout, passages and rare exits. Try `2417` in **World** to explore the starting layout above.
- Climb ladders, crawl through ducts, wade, swim, dive and cross halls up to 200 m wide. Loose objects react when you bump them.
- A ringing phone can be answered with **Space**. Listen for a buzz or a laugh before the line goes dead. Watch for falling chairs and cartons sliding off stacks.
- Listen before you run. The Listener follows noise, the Watcher stops when you look at it, and light holds back the Dark Thing. Hide in a locker or under a desk, or switch entities off for a quiet walk.
- Collect batteries, almond water and notes. Photograph what you find, including with a detached camera and high-resolution PNG export.

## Lockers and creatures in expansion 10

**Face the numbered door and press Space.** The player steps back for the door swing, climbs in and looks out through the upper grille. Press Space again to leave. Holding C while stationary also works. Release C to step out. Entry requires a clear path, a look angle within about 46 degrees of the door normal and a distance of at most 1.2 m from the selected bay. The camera can turn about 18 degrees either way through the grille.

Each steel bay is 44 cm wide, 47 cm deep and 2 m high. Rows have 2–12 compartments. Single rows can back onto walls. Freestanding rows use two banks with opposing doors and a shared solid steel back. The generator reserves both aisles before accepting a location. The rivets, chipped paint, hardware, ajar leaves and occasional stored items are procedural. Motion uses the same compartments with its miniature finish.

A nearby Watcher, Bell or ground-level Listener can stop outside an occupied locker for 3 to 6 seconds. The [Watcher looks through the vent](docs/screenshots/locker-watcher.jpg) and suddenly disappears. The others turn away and leave. Each stay gets one seeded 60% chance, a clear approach within 15 m is required and visits have a 22 second cooldown. No visitor spawns at your door. Leaving early interrupts the visit and gives you 1.65 seconds before that visitor can hunt again.

Hiding cuts sight. Heavy breathing after a sprint carries farther than a resting heartbeat. Stamina takes about 18 seconds to refill inside. **A rattling latch gives you 2.2 seconds to leave** before the door opens. The creature pauses briefly so you can move away. Desks and corners still work.

| Encounter | How to react |
| --- | --- |
| Watcher Smiler | Harmless. Approach it or shine the flashlight on it to disperse the smoke. |
| Following Smiler | Harmless. It aims to stay about 8–11 m behind you. Light drives it away. |
| Hunting Smiler | Listen for a wavering hum, a rising giggle and a breath. Aim at the face or reach light. It needs 2.6 continuous seconds of unobstructed contact within 2.05 m in darkness to catch you. |
| Bacteria | A broken call warns you of sight contact. A howl precedes a 1.45 s rush. [Ground Bacteria](docs/screenshots/bacteria-ground.jpg) can chase in lit rooms even while watched. Aim the flashlight at its head to stop it. Ceiling Bacteria requires continuous overhead cover in darkness and freezes when watched. Hold the beam for 2.15 seconds to repel either form. Both can check a locker within reach. |
| The Heavy | Look for the wide grin and pinprick eyes above its hunched shoulders. Break sight and stop making noise. It follows footsteps, checks doors and listens at lockers. It loses the trail after 2.7 quiet seconds. A normal sprint outruns it. |

Use **Esc > Encounters** for **Smilers**, **New creatures** and **Jumpscares**. Hostile disables the Hunting Smiler, Bacteria and Heavy along with earlier hunters. Entities Off removes all of them. The separate Ambient scares control covers the original world events. Full gives the Hunting Smiler a 2.42 s camera scare. Reduced uses 1.36 s, a quieter sting and no camera shake. Off uses a 1.05 s dim to black. Reduce glitch and flashing caps Full at Reduced. Reduce flicker uses Off. A 90 s interval separates camera scares. A catch during that interval uses ordinary recovery. Audio levels are digital limits. Your playback volume still matters.

The new encounters have their own seed sequence and begin checking after 12 seconds. The director allows two Smilers at once within the existing limits of four harmless visitors and one hunter in this family. Normal hostile placements require 25 m of separation, a path and an escape. Three in five Bacteria rolls select ground travel. The surface stays fixed for that encounter. Ground scales range from 0.79 to 1.52, ceiling scales from 0.6 to 2. Heavy scales range from 1.12 to 2. Spawns must fit the room. Smiler face widths range from roughly 16 cm to a metre. Smilers use the navigation light estimate below 0.11, including Motion's night cycle. Very Low and Ultra Low use a single dithered smoke layer.

For a quick look, use the developer encounter picker described below. Select Bacteria and choose **Ground** (default) or **Ceiling**. Try the dark floor for live Smilers and ceiling Bacteria. [Browser captures](docs/screenshots/entities-10.jpg) and [lower tiers](docs/screenshots/entities-10-tiers.jpg) include stills of the camera scare. See [the review log](ENTITY_LOG_3.md) for what was staged, performance measurements and limitations.

The wire creature formerly called the Spindle appears as **Bacteria**. The underlying species key stays the same for seed compatibility. The broken call and chase draw on descriptions of the [Lifeform](https://kanepixelsbackrooms.fandom.com/wiki/The_Lifeform) in [Pitfalls](https://www.youtube.com/watch?v=0XwlWXtpaCM). The ceiling grips, freeze response and flashlight retreat are specific to this game. The voice starts with a seeded pulse, harmonics and filtered noise. The release adds a pitched growl during pursuit.

## Being watched in expansion 9

A falling tone, a breath or a dry scrape can give away a hiding place. Use **Esc > Encounters** to set **Entities** to Off, Rare, Normal or Relentless. **Hostile** controls both generations of threats, including Motion's night hunters. **Peekers** controls the seven new harmless sightings. **Passive sightings** still controls the older visitors. **Glitch effects** switches off the image breakup and optional signal noise. The Skipper keeps its audible warning and movement timing.

Natural encounters now take turns. A Watcher, a Smiler, a passing figure, a peeker or a water creature gets the scene to itself. After it clears, the minimum quiet gap is 14.4 seconds on Rare, 6 seconds on Normal and about 2.9 seconds on Relentless. Separate seeded timers and placement checks can make the wait longer. Changing the setting rescales the remaining wait. Motion keeps its groups of matching puppets and night hunters. Daytime puppets only reserve the encounter within 44 m. Manual developer spawns bypass the schedule.

A nearby Watcher or ground Listener that fits the stairwell can follow you along a straight flight or around a switchback, including across a change of floor or level. Look back to stop the Watcher. Quiet footsteps and pauses help against the Listener. A pursuer that has reached the stairs keeps its position when you cross. The arrival grace period still applies.

Solid bodies stop movement at their torso, with room to slide around or back away. Height matters for ceiling creatures and swimming. Peeks, sound-only encounters, shadows and invisible effects leave the path open. Held developer previews of physical actors stay put at contact. Run `node qa/contacts.mjs` with Chrome installed to check live mode changes, forward movement into a held Watcher and removal with Off in a separate local test build.

| Encounter | What to watch for |
| --- | --- |
| The Leaning One | A blank face and long arms at the far end of a corridor. Walking toward it or watching it for about three seconds ends the sighting. It disappears by 12 m. |
| The Peeker | A tilted face slips around a vertical edge. Its one visible eye follows you. Look at it directly to make it withdraw. |
| The Gripper | Five long fingers tighten against the wall in sequence. Sometimes a face with sealed eyes appears above the hand. A two-second stare or approaching within 3 m makes it let go. |
| The Underneath | A brief interruption beneath a desk, at a door slit or under furniture and vehicles in Motion. |
| The Stretch | In darkness, face it to stop it. Find light or hold a flashlight on its face for 2.3 seconds to drive it back. It fades from sight between 10 and 7 m. Listen for footsteps and close breathing. |
| The Skipper | A crushed, repeating sound precedes each jump by 0.38 seconds. The flashlight slows it. Stay hidden or break sight for 3.4 seconds to shake it. |
| Static Walker | A broken silhouette advances in short steps. A direct look or approach disperses it. |
| The Duplicate | A familiar object hangs upside down. It vanishes when you look away. |
| Missing Patch | A piece of floor loses its material and repairs itself over about two seconds. |

**Access > Reduce glitch and flashing** steadies lights, suppresses catch flashes and leaves 16% of the normal glitch envelope. **Reduce flicker** suppresses glitches and screen scares altogether. The new warning appears once per browser profile when storage is available. The choice of flicker reduction remains available at launch. Enable sound captions for directional cues.

### Placement and testing

[Compare the three hiding creatures in four settings](docs/screenshots/corner-entities.jpg) or [see the original nine encounters](docs/screenshots/entities-9.jpg). The close-ups use held poses. The Peeker turns its head and tracks with its single eye. The Gripper braces its thumb below the fingers. Each fingertip stays fixed as the middle joints bend. The hand needs 32 cm of clear wall per unit of scale. The Underneath looks up from beneath furniture. Only fingers reach through the narrow gap at the bottom of a door. Motion steps the poses at 12 frames per second.

For a closer look, press the backtick key, unlock Dev with `i am here`, and use **Test an encounter**. Choose the creature in **Entity**, enable **Hold in place** and click **Spawn ahead**. The preview needs a suitable hiding spot. On seed 2417 the first two work from the starting room. For the Underneath, choose **Rooms & props > Typing desk**, walk backwards for a second, then reopen Dev and spawn it.

Blender generates five shared meshes. The Peeker has a recessed tracking eye, one sealed socket and a narrow toothless mouth. The Underneath has a flatter face and two irregular rows of teeth. The Gripper's face puckers around a vertical opening as it breathes. Its hand uses a sculpted palm and a straight finger with paired knuckle ridges and a short worn nail. The game bends the mesh around each chain of joints and keeps the pads against the wall. The Underneath uses the same finger with shorter links. The seed controls the pose, jaw asymmetry and skin variation. The game keeps the existing hiding spots and encounter timing.

```powershell
blender --background --factory-startup --python-exit-code 1 --python scripts/models/haunts.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/haunts.py -- game
node qa/seen.mjs haunts --portraits
node qa/seen-sheet.mjs haunts --portraits
```

The first command writes the studio study to `output/models/Haunts.blend` and `Haunts.png`. The second rebuilds the five game meshes. The last two capture the posed models in Chrome and assemble `output/playwright/seen-haunts/corners.jpg`.

- The new director has its own random stream. The seed, floor, loaded geometry, player path and tick sequence determine the result. Attempts begin after 5 seconds for visitors and 24 for threats. A failed search retries later. Successful visitor attempts use intervals around 41, 21 or 10 seconds by difficulty. The new family caps at four visitors and one hunter, alongside the existing cast.
- Natural spawns start outside the camera cone, with 25 m for threats and 4 m for visitors except hands and low gaps. Hunters require a route and a way out. Continued contact for 0.66 seconds triggers the existing recovery. The regular refuge search checks both families and grants 30 seconds of mercy. Motion keeps its return to the originating world.
- Designs use scales from 0.4x to 3x, favouring human-sized figures. Reach scales with the rig, speed and pitch vary inversely with the square root of size, and larger bodies sound heavier. The Duplicate retains the source prop's exact dimensions, including on Motion streetlamps. Its seed picks a nearby source and determines sound pitch. Large bodies need headroom. Very small hands can reach through the gap under an ajar door.
- Office partitions, pillars, door leaves and upper wall edges provide contact planes. The Underneath uses actual clearances. Motion uses the same behaviours with stepped poses and the miniature material in the walkable landscape. The ascent and castle stay clear. The signal holds parts of a captured frame and sorts short runs of pixels locally. Very Low and Ultra Low enlarge the displaced blocks.
- To inspect a sighting, press backtick, enter `i am here`, then choose **Dev > Test an encounter**. Select an entity, optionally check **Hold in place**, and choose **Spawn ahead**. The five shortcut buttons preview the three Smilers, Bacteria and the Heavy at 5 m, falling back to a closer clear spot. Held previews are inert and work in bright rooms during mercy. For a different distance, keep Hold in place checked and use the distance list. For live behavior, clear the checkbox and spawn again. Live creatures still need their usual space, light and mercy conditions. The older sightings choose a suitable site and distance automatically. Try a long dark hall for the Stretch, a desk for the Underneath or an office for a corner. Developer placement can turn the camera toward the result. Normal play never does this.

See [the encounter review](ENTITY_LOG_2.md) for reproducible browser runs, hardware and known limits.

## Creature models and close-ups

[See the in-game lineup](docs/screenshots/vigil.jpg) or [compare four phases of each stride](docs/screenshots/gait.jpg). To inspect a model, start seed 2417, press the backtick key, enter `i am here` and open **Test an encounter**. Enable **Hold in place**, select **3 m (held close-up)** under **Distance** and click **Spawn ahead**. The game tries a more distant spot if the near one is obstructed. Standing Room turns toward the camera for this pose. The Ceiling Crawler needs a working lamp. Paired and climbing Listener tests use the usual distances. Water previews have their own viewpoints in the Deep End.

[Compare all 27 procedural appearances in the same room](docs/screenshots/variants.jpg). In a held preview, **Body variant** starts on **Original**. Pick an alternate and spawn again to compare it, or choose **Seeded** to see what the test spawn would normally use. Live encounters always use the actor seed. An independent hash gives the original roughly 60% of encounters and each alternate roughly 20%. It leaves size, speed, detection, collision, level generation and AI randomness alone.

The Watcher uses the procedural body and face from `1d765b8`. Hollow has a narrow chest, level stare and sealed mouth. Crooked leans at the spine, with a canted jaw and offset eye sockets. All three freeze with their stride. The Listener can hold its face low or turn it upward. The Dark Thing can bow into its hood or lean sideways. The Witness, Standing Room, Sitter and Passerby share bowed and vacant poses. The Wick folds or spreads its wings and the Bell changes its profile. Variations use the same vertices and joint anchors as their base forms.

The Witness and Passerby use the reflected player's 29-bone Blender rig. The Witness wears a long charcoal coat and tracks the camera with its neck and head. The Passerby has a shorter, faded jacket and a loose, uneven stride. Each has its own sculpted face, weighted fingers, and a lighter mesh for distant views. Both keep their Original, Bowed and Vacant appearances.

To rebuild the Witness studio file and preview in `output/models`, run `blender --background --factory-startup --python-exit-code 1 --python scripts/models/silver.py -- witness`. Repeat with `-- witness game` and `-- witness game far` for the two runtime meshes. Substitute `passerby` to build the other suit. After `npm run build`, run `node qa/vigil.mjs --torch --variants witness passerby` for all six close-ups.

Blender also supplies the Heavy's moving torso, Bacteria's head, the four distant walkers' faces, apparitions, Smilers and water creatures. The studio scripts retain the earlier full collection. The game skips nine retired faces and two retired torsos, which still have geometry tests in the studio collection.

[See the Heavy builds, corner creatures, Smilers and water creatures together](docs/screenshots/recast.jpg). In **Test an encounter**, choose **The Heavy** and enable **Hold in place** to switch between **Brute**, **Hunched**, **Grinning** and **Seeded**. The Heavy uses its own seeded distribution. Brute (50%) has a broad chest and a restrained bite. Hunched (30%) carries one shoulder higher and reaches lower. Grinning (20%) stands straighter and pulls the smile wider. The three share one Blender torso, one head, collision dimensions and gameplay rules.

The three Smilers share a mesh with tapered eyes, irregular enamel, different mouth widths and head angles. Very Low, Ultra Low and the screen-filling scare use a related canvas drawing. The four aquatic meshes follow their own joints in one extra draw call. The Drift and the Lurker use continuous undulating mantles, the Long Swimmer has a narrow head with gill slits and the Undertow has a contracting opening above its grate. Its free tendrils curl low independently of the two grasping arms. The Undertow's outer arms branch at their tips. Only the original pair of arms can grip the player. The Echo stays sound-only. The Duplicate still uses its source prop, and the Missing Patch remains a surface defect. Natural spawn distances, encounter rules and saved runs are unchanged.

```powershell
blender --background --factory-startup --python-exit-code 1 --python scripts/models/vigil.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/vigil.py -- game
blender --background --factory-startup --python-exit-code 1 --python scripts/models/anatomy_study.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/anatomy_study.py -- game
npm run build
node qa/vigil.mjs --torch
node qa/vigil.mjs --torch --variants
node qa/vigil.mjs --torch --variants heavy
node qa/seen.mjs recast2 --portraits
node qa/vigil-sheet.mjs --recast
node qa/seen.mjs anatomy --gait
node qa/seen.mjs vigil --vigil
node qa/vigil-sheet.mjs
node qa/vigil-sheet.mjs --gait
```

The studio commands write `Vigil.blend`, `Anatomy.blend` and matching PNGs in `output/models`. These include archived pieces. Use the in-game galleries to see which parts are active. The Chrome scripts capture flashlight previews, four stride phases from an oblique angle, and four levels for the distant walkers. The sheet script assembles the galleries. To rebuild only the six new Vigil meshes, use `-- game recast` on the Vigil bake. This skips Bacteria and the archived meshes. Use `node qa/vigil.mjs --live watcher heavy` for a production check.

## Marking a route

Look for the blue-capped permanent marker on the ground or on an office writing board tray. Collect it once with **Space**, the hand button or gamepad **X**. A separate seeded roll gives eligible empty rooms a one-in-fourteen chance of a floor drop before clearance checks. Existing supply rolls stay the same.

Aim at a flat wall, office partition or writing board within 1.85 m. A small blue diamond shows where the ink will land. Tap **M** or left-click with the pointer locked to leave an X. Hold and move your view to draw your own trail. On touch screens use the blue pencil button and drag. On gamepad hold **X** and aim with the right stick. Pickups take priority. Rebind M in Access.

The pen uses no inventory slot. Ink stays on its original level and storey and travels with the saved pack. Each run holds up to 512 permanent strokes of 192 points each. Releasing the control, crossing a corner or losing reach ends the line. Marking is available on the regular Backrooms floors. Motion and Outside use separate scenery.

In developer tools, select **Permanent marker** before collecting one, then **Writing board**. Rebuild both Blender models with `blender --background --factory-startup --python-exit-code 1 --python scripts/models/wayfinding.py -- game`. Omit `-- game` to save the studio scene and render in `output/models`. Run `node qa/collectibles.mjs ink --ink` after building to test the pickup, drawing and Continue in Chrome.

## Controls

| Action | Default input |
| --- | --- |
| Check current task and survey | Hold Tab |
| Move and look | WASD and mouse, or arrow keys to look |
| Sprint / crouch | Hold Shift / C |
| Lean / look back | Q or E / hold right mouse or R |
| Pick up, answer a phone, hide, call or ride an elevator | Space |
| Mark a wall / hold to draw | M or left mouse button |
| Skip a sequence | Hold Space |
| Flashlight / inventory | F / I |
| Discovery journal | J |
| Use battery / drink almond water | 1 / 2 |
| Photo mode / save PNG | P / Enter |
| Settings | Esc |

A standard gamepad is also supported. See the [full controls](GUIDE.md#controls) for climbing, crawling and flying the free camera.

## Camera settings

Press **Esc > Camera** while exploring. Motion blur starts on at 35%. Depth of field starts on at 28% with **Auto focus**. Both effects can be toggled at any time. The browser remembers your choices.

| Focus > Depth of field | Light & film > Motion blur |
| --- | --- |
| ![Focus on the near pillars while the wall behind them softens](docs/screenshots/focus.jpg) | ![A right turn with a short horizontal shutter trail](docs/screenshots/turn.jpg) |
| Auto focus keeps distant rooms clear and softens the background when you look at something close. Turn it off to focus manually. | Adjust shutter strength while walking or turning. The effect pauses in photo mode for clean stills. |

[View the camera panel](docs/screenshots/controls.jpg) &middot; [Looking down the hall](docs/screenshots/auto.jpg) &middot; [Focusing on a nearby pillar](docs/screenshots/near.jpg)

## Gallery

| Pool Rooms | Terror Hotel |
| --- | --- |
| ![A lane rope floating in blue water between tiled pillars](docs/screenshots/pools.jpg) | ![A red carpet and repeating doors under wall lamps](docs/screenshots/hotel.jpg) |
| **Abandoned Office** | **Pipe Dreams** |
| ![Desks and a forgotten ball in the dark office](docs/screenshots/office.jpg) | ![A narrow service aisle between rusted pipes](docs/screenshots/pipes.jpg) |
| **Parking Garage** | **Endless City** |
| ![Concrete columns and empty parking bays](docs/screenshots/garage.jpg) | ![A deserted street in the fog](docs/screenshots/city.jpg) |

## Adaptive sound

Footsteps follow actual foot plants. Crouching softens the heel and lengthens the roll to the toes. Sprinting shortens it. Left and right contacts alternate with small changes in pitch and pressure. Walking out of water leaves a diminishing splash, which wears off faster on carpet. The flashlight clicks differently on and off. Each timber door keeps a hinge pitch tied to its position, and loose props change timbre with material and collision speed.

**Room music** controls the original procedural score. After the quiet minute, short phrases alternate with silence. Pool Rooms, service spaces and large halls have different harmonies and decay times. Movement changes the pace. An active chase brings in a low pulse that fades after escape. The music dips during calls, spoken clues, hiding and low air. Level 9 keeps its navigation signal without music. Motion and Outside keep their dedicated scores.

## Sound samples

The game synthesizes its base sounds at runtime. These WAV files demonstrate isolated channels from seed `2417`.

- [Footsteps on carpet, concrete, tile and water](docs/samples/steps.wav) · 14 seconds
- [Breathing and exertion](docs/samples/breath.wav) · 24 seconds, with a quiet lead-in

Run `node qa/steps.mjs` and `node qa/breath.mjs` to regenerate them in `output/audio/`.

### Recorded sound layers

The published game mixes edited excerpts from [Mixkit's horror collection](https://mixkit.co/free-sound-effects/horror/) into six existing cues. Each one uses the same playback, volume and caption controls as its procedural version. Three [Mixkit footstep recordings](https://mixkit.co/free-sound-effects/footsteps/) supply nine individual contacts mixed with the synthesized steps. Each step picks a different take from the preceding one.

| Mixkit recording | Local filename | Use |
| --- | --- | --- |
| Golem stomp c | `3046.mp3` | Heavy footfalls |
| Zombie monster growl | `1973.wav` | Bacteria's chase howl |
| Terror radio frequency | `2566.wav` | Skipper bursts, broken signals and telephone buzz |
| Troll warrior laugh | `409.wav` | Laughter in the receiver |
| Footsteps in a tunnel loop | `543.wav` | Hard floor contacts |
| Footsteps on mattress loop | `534.wav` | Soft surfaces |
| Footsteps in a muddy puddle | `536.wav` | Wading and wet soles |

The [Mixkit Sound Effects Free License](https://mixkit.co/license/) permits game use and restricts redistribution with source files. Keep recordings and intermediate edits out of Git. A fresh checkout plays the procedural cues automatically. To reproduce the release mix, download all seven original effects from Mixkit into `output/mixkit/` using the filenames above. With FFmpeg on PATH, run `npm run audio:prepare` before starting Vite or building. The script writes `src/audio/local/horror.json` locally. The four horror recordings alone still work, with procedural footsteps if the shoe recordings are missing. Vite embeds the edits in the playable build without any runtime requests to Mixkit.

## Run locally

Use a current Node.js release with npm and a hardware-accelerated desktop browser. The renderer tries WebGPU first and falls back to WebGL 2.

```sh
git clone https://github.com/jamUpstream/backrooms.git
cd backrooms
npm ci
npm run dev
```

Open the local URL printed by Vite. Click **Click to begin** and choose a flicker preference. Once the scene loads, exploration can continue offline in the open tab. Reloading needs a connection to the server.

## Build and verify

```sh
npm run typecheck
npm test -- --maxWorkers=3
npm run build
npm run preview
```

With Google Chrome installed, use `npm run test:focus` to compare edge contrast at two camera distances with depth of field on and off. Run `npm run test:optics` to exercise gameplay focus, motion blur, retro tiers, saved settings and the WebGL fallback. Run `node qa/optics.mjs --gallery` after a build for additional level captures in `output/optics/`.

For releases, use `npm run release` on a clean, committed `main` with GitHub and Wrangler authenticated locally. This builds the game, pushes to GitHub, verifies the remote commit, deploys `dist/` to Cloudflare Pages and compares production with the local files. A retry from the same commit is safe if the upload fails. The Pages project uses direct upload. A bare Git push alone only updates GitHub.

## Blender props

The FL-03 inspection light appears on the carpet in the wake-up sequence. The TL-12 desk phone rings on wooden cabinets and on Signal stands. To preview a call, open **Dev > Rooms & props > Desk phone**. Press **Space** or tap the hand when the prompt appears. The handset tilts and the cord extends. The anchored Signal version advances the objective as soon as you answer.

The BT-09 battery, AW-01 almond water tin and CF-32 ceramic fuse use the same workflow. **Dev > Rooms & props** takes you to an uncollected **9V battery** or **Almond water** on the current seed. For the fuse, choose **Fuse chain** in Dev, then **Start objective** and **Go to next item**. Starting a different objective replaces your current objective progress. The battery uses an enlarged 9V silhouette for visibility on the carpet. Supply locations, pickup range, charge and stamina effects are unchanged.

These five props are original procedural models. Blender 5.3 generates their studio scenes and smaller game meshes. To reproduce a model, run these commands from the repository root with Blender on your path. Use `FL-03`, `BT-09`, `AW-01` or `CF-32` in place of `TL-12` for the other models. The studio command writes a fresh scene and render under `output/models/<code>/`, so keep manual edits in a separate file.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/build.py -- TL-12
blender --background --factory-startup --python-exit-code 1 --python scripts/models/build.py -- TL-12 game
```

The two consumables also generate their transparent inventory pictures in `src/ui` during the studio render. After rendering all three pickups, run `blender --background --factory-startup --python-exit-code 1 --python scripts/models/lineup.py` to compose `output/models/Supplies.blend` and `Supplies.png`. Run `npm run build` and `node qa/collectibles.mjs` to check the floor pickups, inventory and fuse stand in Chrome. Set `TOUCH=1` for touch emulation and `GL=1` for WebGL 2.

The game command writes a single indexed mesh per prop under `src/render/models`. The browser build includes these files. No Blender installation is required to run the game. Mobile and desktop share the reduced meshes, with the finish and cord motion calculated in the shader. The studio glass and microscopic surface grain stay in the Blender render.

### Furniture and lockers

Open **Dev > Rooms & props** and choose **Little chair**, **Visitor chairs**, **Stacked boxes**, **Hand truck**, **Shipping crates**, **Storage locker** or **Opposite lockers**. The last two face the doors from opposite aisles. Press **Space** or tap the hand to enter and leave.

The little chair (CH-01), visitor seat (CH-02), carton (BX-01) and crate (BX-02) each follow one physics body. The ball on the little chair moves independently. In bays with a pillar on the crate side, the three crates sit a little closer together to clear its footing. The locker (LK-02) uses a mirrored door mesh with open vents. The cabinet, hooks, numbers and wear still come from the room generator.

Run the first command for the editable scene and render in `output/models/Furniture.blend` and `Furniture.png`. The second rebuilds all five game meshes. Run the last two commands for the in-game preview and locker interaction checks.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/furniture.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/furniture.py -- game
npm run build
node qa/collectibles.mjs furniture --furniture
```

### CRTs and office furniture

**Dev > Rooms & props** has six inspection views. **Portable CRT** finds a loose TV-21 with one physics body including its aerials. **Console TV** shows the larger set on a lounge cabinet. **CRT desks** focuses on a VD-14 terminal. **Typing desk** and **Cubicle desk** face the hiding entrances. **Filing cabinets** shows an extended drawer in the records room. The drawers keep their seeded positions during play.

The DS-26 desk fits the original worktop sizes in typing and training rooms and freestanding hiding spots. The DS-23 counter rests on two PD-03 pedestals in cubicles. Cabinet rows share the FC-05 case and FD-01 drawer meshes. Each drawer uses its own placement, with the open tray and file tabs generated in the room. The keyboard and mouse in the studio illustrate their placement. In-game keyboards, mice and cables still use the game's procedural models.

The studio command creates `output/models/Office.blend` and `Office.png`. The optional DS-23 counter is hidden in the studio lineup. Enable its collection in Blender to inspect it separately.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/office.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/office.py -- game
npm run build
node qa/collectibles.mjs office --office
```

### Waiting rooms and markets

Open **Dev > Rooms & props** and choose **Soda machine**, **Water cooler** or **Basket cart**. These are scenery. The machine and cooler do not dispense inventory items, and the cart stays parked.

The VM-08 soda machine appears behind a bench in about two out of five eligible waiting rooms. The room seed determines the case colour and whether its sign lamp works. A short divider separates the compressor from the seating. The WC-19 cooler includes a ribbed bottle, two taps, a drip grate and a cup dispenser. The game uses tinted reflective surfaces for the bottle. Blender also renders partial transmission. The BC-02 cart carries two open baskets on a chrome frame and uses four instances of the CS-09 caster at the original axle positions.

The first command builds `output/models/Retail.blend` and `Retail.png`. The second regenerates the four meshes in `src/render/models`. The Chrome preview captures each exhibit with the flashlight off and on. Set `TOUCH=1` and `GL=1` for touch emulation on WebGL 2.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/retail.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/retail.py -- game
npm run build
node qa/collectibles.mjs retail --retail
```

### Lounge and checkout

Open **Dev > Rooms & props** and select **Lounge sofa**, **Waiting sofa**, **Floor lamp**, **Checkout** or **Cash register**. The SF-30 frame uses three SF-01 cushion pairs in the lounge. Waiting rooms have teal upholstery and a two-seat version beside the magazine table. The LP-62 lamp keeps both seeded shade colours and stays unlit. The CO-12 counter and RG-50 register are static scenery. The models use the existing placement and collision footprints.

The studio scene and render are written to `output/models/Lounge.blend` and `output/models/Lounge.png`. The game export uses lighter meshes with simplified key markings. Rebuild the models and preview each in Chrome with the flashlight off and on using the following commands.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/lounge.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/lounge.py -- game
npm run build
node qa/collectibles.mjs lounge --lounge
```

### Hotel reception and luggage

In **Dev > Rooms & props**, select **Luggage cart**, **Cart suitcase**, **Loose suitcase**, **Hotel desk** or **Service bell**. The LC-11 cart keeps its two curved rails and four socket mounts. Each LW-18 wheel meets the floor at the original axle position. The loaded SC-63 suitcase scales to the cart and keeps its seed-selected leather colour. The loose version uses the same mesh at its original physics size, including the handle. Only the loose case can move and take on water.

The HD-60 walnut counter faces the central aisle in either hotel layout. The SB-19 service bell rests on the writing pad. The cart, counter and bell remain scenery. Key placement, collision footprints and encounter rules are unchanged.

The first command creates `output/models/Hotel.blend` and `output/models/Hotel.png`. The game export uses the existing curved rails, simplified stitching and shared wheels. The preview checks the five views with the flashlight off and on. Set `TOUCH=1` and `GL=1` for the mobile WebGL 2 preview.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/hotel.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/hotel.py -- game
npm run build
node qa/collectibles.mjs hotel --hotel
```

### Industrial fittings and tunnel intercom

Open **Dev > Rooms & props** to inspect **Supply pipes**, **Valve & gauge**, **Pressure gauge**, **Steam valve**, **Tank gauges** or **Intercom**. Supply pipes use 300 mm centreline bends between the straight runs and the floor risers. The game scales the bolted flanges and collars to each pipe diameter. The horizontal stem keeps the Pipe Dreams steam effect at its packing seal.

The handwheels and gauge needles turn around separate shaft origins during generation. Their angles are fixed by the room seed. The intercom mounts against the tunnel wall with its conduit seated on the kerb. The controls are scenery and have no new interactions.

The studio command writes `output/models/Industrial.blend` and `output/models/Industrial.png`. The game command rebuilds nine shared meshes. The Chrome preview captures each view twice with the flashlight off and on. Set `TOUCH=1` and `GL=1` for the touch layout on WebGL 2.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/industrial.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/industrial.py -- game
npm run build
node qa/collectibles.mjs industrial --industrial
```

### Electrical Station and wall fittings

Open **Dev > Rooms & props** and choose **Switchboard**, **Analog meter**, **Circuit breakers**, **Transformer**, **Wall switch** or **Wall outlet**. Electrical Station keeps its original cabinet aisles, pilot lights and transformer platforms. Each cabinet door has a meter and a bank of six breakers. The room seed sets the needle readings and which banks have a tripped breaker. The wall switches and outlets also appear in other levels. These controls are decorative.

The first command writes the studio scene and render to `output/models/Electrical.blend` and `output/models/Electrical.png`. The second regenerates the eight shared game meshes. After building, the Chrome check visits all six views with the flashlight off and on.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/electrical.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/electrical.py -- game
npm run build
node qa/collectibles.mjs electrical --electrical
```

### Parking Garage and Blue Deck

In **Dev > Rooms & props**, choose **Traffic cone**, **Bollards**, **Charging station** or **Charging island** to visit the Parking Garage. **Blue Deck barrier** takes you to B1. The two station cabinets on each pair of islands face the centre aisle. Their tethered plugs, card readers and displays are scenery. The barriers stay closed and retain their lane footprints. The cones still use the original weighted physics bodies, including in flooded rooms.

The first command saves the Blender scene and render as `output/models/Garage.blend` and `output/models/Garage.png`. The second rebuilds five shared game meshes. After building, the last command checks all five views in Chrome with the flashlight off and on.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/garage.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/garage.py -- game
npm run build
node qa/collectibles.mjs garage --garage
```

### Misplaced objects

Open **Dev > Rooms & props** to see **Grandfather clock**, **Clock dial**, **Rubber boots**, **Metal bucket** or **Birdhouse**. The room seed and loose object IDs are unchanged. The clock retains its 1.85 m height. Its collision shapes follow the new wooden plinth, waist and hood. The dial is stopped at 10:09 and the pendulum and weights stay still. Each boot moves independently. The bucket handle and birdhouse perch move with their respective bodies.

The first command writes `output/models/Oddities.blend` and `output/models/Oddities.png`. The second rebuilds the five shared meshes, including one for each boot. The Chrome check captures each view with the flashlight off and on.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/oddities.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/oddities.py -- game
npm run build
node qa/collectibles.mjs oddities --oddities
```

### Indoor playground and Motion ball pit

Open **Dev > Rooms & props**. **Play towers** shows the low room with a crawl tube on the stair platform. **Tunnel bridge** shows the taller version spanning the aisle. **Crawl tube** and **Play slide** give close views. Motion has separate **Slide** and **Ball pit** previews.

Six shared Blender meshes fit the seeded equipment. The oval windows stop above the crawling surface. Narrow openings use a smaller woven net panel. Motion keeps its painted finish and uses a simpler slide at reduced detail. Fourteen padded sections surround its ball pit at the original inner wall positions. The towers remain scenery with their original collision footprints.

The first command writes `output/models/Playground.blend` and `output/models/Playground.png`. The second rebuilds the game meshes.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/playground.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/playground.py -- game
npm run build
node qa/collectibles.mjs playground --playground
node qa/props.mjs playground play bridge Slide "Ball pit"
```

### Mirrors and Pool Rooms architecture

In **Dev > Rooms & props**, try **Wall mirror** in the Yellow Rooms lounge and **Mirror panels** in the Office Blocks waiting room. Walk sideways, crouch or tilt your head. The glass reflects the room and a faceless figure dressed in black. The player model is drawn only by the reflected camera, with a single shared view across all ten office panes. The mirror pass runs in normal play when the glass is in view from inside its room. Looking down still gives an unobstructed view of the floor.

The reflection wears a charcoal suit inspired by the Witness. Its blank head, collar, tie, coat, hands and shoes follow a 29-bone armature. The game reads the bind pivots from `SG-18.json` and two skinning influences per vertex from `SG-18.bin`. Each step follows the player's distance counter, including when camera bob is disabled. The leg solver bends the knees and keeps the supporting foot at floor height. The mirror figure never participates in collision or encounter scheduling.

Switch the flashlight on with **F** while facing either mirror. The reflection raises the same FL-03 inspection light that you picked up. The gloved fingers curl around the grip, the elbow draws back near the glass and the lens follows your aim. Switching off or exhausting the battery hides the light and relaxes the arm. The glow exists only in the mirror pass and leaves the gameplay beam and first-person camera unchanged.

Open `output/models/Silver.blend` and play frames 1 through 120 to preview the walk and crouch. Select **Silver | Pose** in the Outliner for the armature. The studio build checks closed surfaces, winding, triangle areas, weight sums and UV islands. The game uses vertex colors, so the UVs stay in the Blender file. Run `node qa/collectibles.mjs reflection --silver` after building to capture both mirrors plus the desktop lean, crouch, approach and downward views.

**Tiled arcade** shows the glazed arch surrounds and pier caps. **Pool skylight** shows the recessed lightwell in Sunlit Pools. **Pool ladder** also shows the rounded tile edging. These fittings follow the existing dimensions of the seeded architecture.

The studio commands write `Silver.blend` and `Bathhouse.blend` with preview images under `output/models`. Append `-- game` to each Blender command to regenerate the runtime meshes.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/silver.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/bathhouse.py
npm run build
node qa/collectibles.mjs gallery --gallery
```

### Pool Rooms fittings

Open **Dev > Rooms & props** and choose **Pool ladder** to stand on the shallow ledge. **Submerged steps**, **Underwater light**, **Drain grate**, **Lost bottle**, **Soap case** and **Dropped keys** start underwater in a basin without a current. Normal swimming and oxygen settings apply.

The ladder rails still follow the generated depth, with flanged sockets and stays between the non-slip treads. The new light guards surround the existing luminous panels. Both drain sizes share one grate. The bottles, soap cases and changing room keys are scenery. The generator keeps the same random draws and shifts props to nearby clear tiles to avoid the raised lane paint, other objects and sunken desks.

The first command writes `output/models/Pools.blend` and `output/models/Pools.png`. The second rebuilds seven shared game meshes. The browser check captures each view with the flashlight off and on.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/pools.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/pools.py -- game
npm run build
node qa/collectibles.mjs pools --pools
```

### Submerged swim passage

In **Dev > Rooms & props**, choose **Swim passage** to see the curved canopy from above, **Tunnel entrance** to swim between the rows of floor lights, or **Air pocket** to look up into the open bell. These previews use a still basin with normal oxygen rules. The new supports follow the original dive route. The lamp lenses are easier to see underwater and cast the same light as before.

The first command writes `output/models/Diveway.blend` and `output/models/Diveway.png`. The second builds the four shared meshes. The browser check captures all three views with the flashlight off and on.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/diveway.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/diveway.py -- game
npm run build
node qa/collectibles.mjs diveway --diveway
```

### Passenger elevator

Open **Dev > Rooms & props** for **Elevator doors**, **Call button**, **Elevator cabin** and **Destination panel**. To ride, choose **Dev > Passages > Elevator**, face the closed doors and press **Space**. Wait for the doors to part, walk inside and press **Space** again. The outside readout shows the current level number and the inside one shows the destination. Each shaft still serves its seeded pair of landings.

The two steel leaves share one mesh with different wear on opposite faces. Each travels one metre into the existing wall pocket. The lining, curved rail and button station are instanced separately. The station has one light source regardless of the number of active display segments.

The first command saves a cutaway view to `output/models/Elevator.blend` and `output/models/Elevator.png`. The second regenerates the four game meshes. The browser checks capture both flashlight states and test a complete ride.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/elevator.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/elevator.py -- game
npm run build
node qa/collectibles.mjs elevator --elevator
node qa/landing.mjs elevator-trip
```

### Storage hand truck and market shelving

Open **Dev > Rooms & props** and select **Hand truck** or **Truck wheel**. The frame stays parked. Walk against the cartons from the side to push them off the loading plate. Two treaded wheels, the axle, skids, steel toe, cross straps and ribbed grips share one mesh. The 38 mm support and the separate carton bodies retain the existing physics.

**Empty market**, **Market shelving** and **Shelf tickets** show the complete aisle, the three adjoining bays and the ticket channel. Each rack keeps its generated length and collision footprint. The middle shelf sits in one of three positions on a 50 mm slot pitch. Shelf heights are set during generation. Tickets avoid seams and other tickets while preserving the random draws for the rest of the room.

The first command creates `output/models/Stockroom.blend` and `output/models/Stockroom.png`. The second packs the truck and four reusable shelf parts for the game. The browser check captures all five views with the flashlight off and on.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/stockroom.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/stockroom.py -- game
npm run build
node qa/collectibles.mjs stockroom --stockroom
```

### Wooden doors and frames

Face a wooden door from within about two metres. Press **Space** (or your remapped interaction key) or tap the **hand** on mobile. Use it again during the swing to reverse it. If the door stops against you, step clear and it will finish moving. You can aim at the panel or the doorway after it opens.

- **Room doors** start at their original seeded angles. A closed panel blocks movement and sight. The Listener can knock, and the Heavy can knock and then slowly push one open.
- **False doors** start closed. Some reveal the wallpaper, others a dark recess or boards. You may hear a reply when you open one. The backing stays solid.
- **Passage doors** start closed. Open one fully, then walk through. You can close it from the other floor once you're clear of the threshold. Both sides share a single door.

The run remembers door positions, including swings in progress, using the same sparse saves as moved props. Lockers, elevators, objective exits and rare exits keep their own rules.

Use **Dev > Rooms & props** to try **Open door**, **Swinging door** (a false door) and **Passage door**, or inspect **Brass lockset** and **Door hinges**.

Four reusable meshes provide the oak panel, lined frame, brass mortise set and butt hinges. The panel fits the existing slab while each lockset retains its size on both faces. The small gap under an open door still accommodates The Underneath. Navigation checks the two jambs and lintel separately to keep the opening clear.

The first command saves `output/models/Doors.blend` and `output/models/Doors.png`. The second bakes the game meshes. The Chrome checks inspect the doors with the flashlight off and on, operate all three types and test travel in both directions.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/doors.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/doors.py -- game
npm run build
node qa/collectibles.mjs doors --doors
node qa/transit.mjs --doors
```

### Ventilation and industrial ladders

Use **Dev > Passages** to visit **Wall vent**, **Long vent**, **Ladder up**, **Ladder down** or **Long ladder**. Hold **C** and walk into the opening to crawl. At the bottom of a ladder, walk up to the metalwork and hold **W** to climb. At the top, face the opening and use **W** to go down, or turn your back to the opening and use **S** to descend while facing the rungs. You can also grip with **Space** at close range. The hint shows which way is up. Releasing movement holds your height. **A/D** shift your grip, **Shift** climbs faster, and you can look around independently. On touch or a controller use the movement stick and sprint control.

The ladder follows the actual 292 mm rung spacing, including the offset service shafts. Only crossing a rung plays a boot contact. The guard over the lower approach clears when the destination is ready. Pool ladders retain their separate swim-and-pull-up controls.

The vent frame has a pressed surround and three remaining blades above the opening. The folded duct walls and ribbed floor pans use different cuts of the metal finish. Each joint between cells has one flange. Ladder brackets follow the shaft offsets, and the grip sockets extend over the opening from the deck. The three-sided guard leaves the approach clear. These meshes follow the original passage locations and controls.

The first command generates `output/models/Access.blend` and `output/models/Access.png`. The second bakes the nine reusable game meshes. The browser checks cover the developer views, ladder reversals and duct bends.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/access.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/access.py -- game
npm run build
node qa/collectibles.mjs access --access
node qa/transit.mjs --routes
node qa/transit.mjs --bends
```

### Staircases and landings

Open **Dev > Passages** and choose **Level stairwell**, **Stairs up**, **Stairs down**, **Switchback stairs** or **Stair pit**. Walk with the usual movement controls. The step spacing, collision slopes, floor connections and seed layout stay the same.

The precast steps have brass edging and two dark grip strips at the downhill edge. Expansion joints divide the terrazzo landings. Bent brackets tie the handrails into the walls or the bolted guard posts above exposed flights. Hooded step lights and caged lamps illuminate the routes.

The first command writes `output/models/Stairs.blend` and `output/models/Stairs.png`. The second bakes seven shared meshes. The browser checks capture all five views and walk both directions on the straight stairs and across the switchback landings.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/stairs.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/stairs.py -- game
npm run build
node qa/collectibles.mjs stairs --stairs
node qa/transit.mjs --stairs
```

### Ceiling lights and ventilation

Open **Dev > Rooms & props** to inspect **Fluorescent panel**, **Unlit panel**, **Ceiling diffuser**, **Garage strip light**, **Twin fluorescent** or **Return grille**. Use the flashlight to inspect the lens clips, gaskets and folded metal edges.

Five shared meshes fit the seeded lights and the 60 cm ceiling grid. Grid lights reserve space for the complete housing of earlier fixtures, including unlit ones. If the row is occupied, the panel, lens and light source move together by one or two tiles in the same column. If none fit, the panel is omitted. These checks happen after the power and flicker rolls so later lamps keep their seeded behaviour. Compare the arcade ceiling on seed 2417 [before](docs/screenshots/arcade-ceiling-before.jpg) and [after](docs/screenshots/arcade-ceiling.jpg). The twin fixture keeps the separate lamp phases. Bright classic panels have a softer highlight on the acrylic while retaining their room light output. Under outdoor canopies the lamp centres move 48 cm toward the aisle to clear the posts. Grilles use the nearest clear tile in a three by three patch and are omitted if the patch is full. The square supply diffuser and angled return grille are decorative. Traversable vents keep their existing openings.

The first command generates `output/models/Ceiling.blend` and `output/models/Ceiling.png`. The second bakes the game meshes. The browser check captures all six views with the flashlight off and on.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/ceiling.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/ceiling.py -- game
npm run build
node qa/collectibles.mjs ceiling --ceiling
```

### Emergency fittings

Use **Dev > Rooms & props** to visit the fire extinguisher, hose cabinet, alarm station, caged red light and blackout lantern. These are environmental details. They add no interaction prompts or new sounds.

Hall extinguishers follow the original perimeter placements. A separate seeded roll selects an additional wall fitting in 9% of eligible Yellow Rooms and 16% of eligible office, garage, service and hotel rooms. The generator skips occupied spaces and walls with writing. The units project less than the player's wall clearance. In red corridors the original light power and flicker phases remain. The caged lenses sit closer to the walls and the two-sided lanterns move to clear tiles between ceiling panels.

The first command generates `output/models/Emergency.blend` and `output/models/Emergency.png`. The second bakes the five game meshes. The browser check visits all five with the flashlight off and on.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/emergency.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/emergency.py -- game
npm run build
node qa/collectibles.mjs emergency --emergency
```

### Waiting-room windows and electrical fittings

Open **Dev > Rooms & props** and select **Window frames** or **Appliance plug** in Office Blocks, or **Wall conduit** or **Ceiling cables** in the Parking Garage. Crouch beside the soda machine to see the cord pass behind its cabinet. The plug and garage fittings are decorative. Switches, ordinary outlets, collision boxes and room layout rolls keep their existing behavior.

The two five-pane banks retain the player reflection planes. Each pane sits 3.5 mm behind its reflection, inside a gasket and aluminium frame. The garage cables terminate within each bay so a change of ceiling height in the next room cannot leave a loose end.

Use Blender 5.3 for the studio scene and PNG (`output/models/Fittings.blend` and `output/models/Fittings.png`), then bake the six game meshes and check the four views with the flashlight off and on.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/models/fittings.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/fittings.py -- game
npm run build
node qa/collectibles.mjs wiring --wiring
```

### Covered furniture

In **Dev > Rooms & props**, choose **Covered armchair**, **Covered writing desk** or **Covered linen press** for storage, or **Covered settee** for the lounge. The two storage chairs share a mesh. All five placements use their original solid boxes, heights, rotations and layout rolls.

Blender settles each fitted dust sheet against a rounded furniture form and the floor for 30 frames. Fold shadows and a discolored hem are baked into the cloth. The game instances the finished meshes with room lighting and the flashlight. The sheets stay fixed during play.

Run the first command with Blender 5.3 to generate `output/models/Dustcovers.blend` and its studio PNG. The second bakes the lower-poly game models.

```powershell
blender --background --factory-startup --python-exit-code 1 --python scripts/models/dustcovers.py
blender --background --factory-startup --python-exit-code 1 --python scripts/models/dustcovers.py -- game
npm run build
node qa/collectibles.mjs covers --covers
```

### Environmental props and Motion miniatures

The eight Blender scenes below produce 50 game meshes. Open the named `.blend` files in `output/models` after running the studio commands. The matching PNGs show the studio lighting. The game uses the smaller indexed meshes with room lighting, or Motion's painted finish and frame timing. These scenes are generated locally and excluded from Git.

| Scene | Script | Meshes | Where to look |
| --- | --- | ---: | --- |
| Custodial | custodial | 4 | Janitorial cart, mop and wringer, wet floor sign and pedal bin |
| Workrooms | workrooms | 9 | Cubicle and executive desks, boardroom, library stacks, desk phone and blinds |
| Banquet | banquet | 8 | Folding tables, plates, cups, cake fittings, balloons and diner stools |
| Frontages | frontages | 7 | Room 101, brass sconce, shop entrance, streetlight, warehouse and tunnel lights |
| Plantroom | plantroom | 8 | Pressure tanks, pool steps, lounge furniture, aisle signs, pendant, drawers and totes |
| Clearance | clearance | 4 | Service keycard, service stand, exit reader and maintenance slips |
| Miniatures | miniatures | 6 | Motion car, water tower and roof, stage light, street lamp and fountain |
| Soundstage | soundstage | 4 | Motion film camera, model town table, dollhouses and the Snackrooms counter tray |

Open **Dev ? Rooms & props** to visit real seeded examples. **Film camera** and **Model town** are in the Motion section. **Deep descent ? Start objective ? Go to next item** previews the pass and replaces the current objective. The reader has three red indicators while the survey is incomplete. The lever and indicators change with the seal. Taking a service item removes its stand as before.

A separate hash samples a cart or wringer at 3% each and a bin at 4% in eligible rooms. Placement requires a long wall down to the floor, room for the equipment and a clear approach. A folding sign accompanies the cart or wringer. These are fixed props. The phone stand remains part of its original loose body. The room 101 panels and storefronts retain their existing scenery behavior. The procedural generator still builds walls, variable spans, lighting, party tablecloths, slide surfaces, cables, foliage and moving parts. Creature models are unchanged.

Run from the project root in PowerShell with Blender 5.3 on the path. The first command in the loop replaces generated studio files, so save any hand edits separately.

```powershell
foreach ($scene in 'custodial','workrooms','banquet','frontages','plantroom','clearance','miniatures','soundstage') {
  blender --background --factory-startup --python-exit-code 1 --python "scripts/models/$scene.py"
  blender --background --factory-startup --python-exit-code 1 --python "scripts/models/$scene.py" -- game
}
npm run build
node qa/collectibles.mjs cleaning --cleaning
node qa/collectibles.mjs fitout --fitout
node qa/collectibles.mjs showroom --showroom
```

## Inside the project

Built with strict TypeScript, Three.js, TSL, cannon-es, Web Audio and Vite. Geometry, materials, animation and sound are generated in code. The captures and audio samples in `docs/` are documentation only.

| Directory | Purpose |
| --- | --- |
| `src/gen`, `src/levels` | Seeded layouts, hall placement and Motion |
| `src/render`, `src/materials` | Lighting, surfaces, camera effects and quality tiers |
| `src/player`, `src/ai`, `src/entities` | Movement, navigation and encounters |
| `src/audio`, `src/sequences` | Sound synthesis, edited effects and first-person sequences |
| `tests`, `qa` | Vitest checks and browser capture scripts |

Read the [field guide](GUIDE.md) for generation rules, debugging shortcuts and implementation decisions. Development logs cover [realism](REALISM_LOG.md), [entities](ENTITY_LOG.md), [Motion](MOTION_LOG.md) and [vast halls](HALL_LOG.md).
