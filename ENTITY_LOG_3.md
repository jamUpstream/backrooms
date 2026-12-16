# Lockers, Smilers and creatures

16 December 2026 · World 2417 · Windows · Ryzen 5 5600 · GeForce GTX 1660 SUPER · Chrome headless at 960×540

The [Medium contact sheet](docs/screenshots/entities-10.jpg) and [Very Low and Ultra Low sheet](docs/screenshots/entities-10-tiers.jpg) contain stills of the camera scare. Each column follows a single setting through the bank, vents, creatures and camera view.

## What the browser exercised

The QA build loads the same hall coordinates in the Yellow Rooms, garage, offices and Motion. It uses warm ambient light, flashlight on concrete, cool office lighting and the brighter miniature set. It holds the creatures in comparable poses and starts the camera effect through the registry. The bright-room Smilers are deliberately staged for material review. Normal play restricts them to darkness. The harness enters a generated locker with Space, looks through the actual louvers, and leaves. In the garage a Heavy is placed near the occupied locker to verify the warning and forced exit.

In Lights Out the harness also places a live hunter in reach, then lets the attack timer, camera effect, recovery and wake-up run. The final wake was 81.34 m away with mercy active. Spawn distance, dark placement, evasion and the cooldown are separate simulation tests.

## Browser rounds

| Run | Observations and changes |
| --- | --- |
| ten1 | Reviewed five views per setting plus the view through the vent. The Heavy had round eyes and a bright bulbous torso. The Spindle looked like bare rods, the grin was too regular and the latch reflected too much light. Added a folded skull, recessed eyes, uneven skin, fibrous strands and curved, irregular teeth. The hunter wake was 72.49 m away. Rejected the first performance sample because the framing cropped the Spindle. |
| ten2 | Widening the view to include every actor exposed a severe slowdown. The full scene averaged 5.95 FPS with 200.7 ms at the 95th percentile. Dense round fasteners repeated across every door were expensive. Replaced them with low-cost bead and barrel profiles, darkened the plates and softened the eye glow. Switched the capture trigger to elapsed simulation time to catch the smile after the snap even on slow frames. |
| ten3 | The same held scene reached 198.62 FPS with 8.1 ms at the 95th percentile. Close views still showed seams around the chest and feet. Adjusted the Heavy's toes, stance and torso contours and added a second run with live AI. |
| ten4 | Measured 199.25 FPS with live AI. Reviewed the flashlight view and the 81.34 m wake. Blended the abdomen and chest, refined the reaching pose and added a browser assertion that a warning precedes removal from cover. |
| ten-final | Repeated the four Medium scenes and both lower garage tiers. Checked the two group toggles, three comfort modes, vent view, the Heavy's locker inspection, live hunter catch and recovery. No page or console errors. |
| tenGL, ten-confirm-gl and ten-wall-gl | Forced WebGL and repeated the garage views, comfort and group controls, entry, warning and forced exit on the fallback renderer. No page or console errors. |

## Bacteria and Heavy follow-up

The original runs above use the old name Spindle. The picker now calls that creature Bacteria. The internal key stays unchanged. All images on the two linked sheets now come from the follow-up WebGPU run, `wire-final`.

- In `wire1` and `faces1`, the first grin looked too white under the garage flashlight. The knees formed a diamond and the Heavy's elbows looked pieced together. Revised the enamel and sockets, changed the leg IK bend directions and swept continuous geometry across the Heavy's elbows and knees.
- In `wire2` the garage views confirmed the narrower stance and smoother joints on WebGL. The final WebGPU run repeated the lighting, Motion and low-tier checks with no console errors. The Heavy's teeth still catch strong bloom in the office. The thinnest strands become faint at low resolution.
- The live Medium sample averaged 193.92 FPS with a 10.0 ms 95th percentile and a 15.5 ms worst frame under the conditions below. Recovery placed the player 81.34 m away.
- The production Dev panel placed all five held previews at 5 m in the starting room. The separate original-encounter run placed all 12 original subjects. The dropdown has 26 entries. The test suite reached 289 passing tests including preview isolation, seeded calls, pursuit and mid-lunge stopping. Type checking and production build passed.

## Medium performance

The test stages two rows of ten numbered doors, a hunter, a follower, a Spindle and a Heavy together. This overrides normal encounter limits. It measures five seconds of animation frame callbacks after warm-up. These rates measure browser frame submissions on this machine. They do not establish display refresh, cold shader compilation time or performance at higher resolutions.

| Final sample | Mean FPS | 95th percentile | Slowest frame |
| --- | ---: | ---: | ---: |
| Held poses in the Yellow Rooms | 199.48 | 8.3 ms | 10.9 ms |
| Live actors in Lights Out | 195.89 | 8.7 ms | 11.8 ms |

## Regression checks and limits

- All 287 tests in 39 files passed. Type checking and the production build succeeded. Vite warned about the main bundle exceeding 500 kB after minification.

- The first full suite found that a relocated bank covered an exit in seed 626. Reserved exit cells now retain their original aisle. A comparison against the cover generator in `f12de4b` checked seeds 0–9,999. All 678 natural exits matched, including coordinates.
- The locker suite replays 100 seeds, checks steel backs, aisle overlaps and opposing doors, and sweeps the camera against hinged leaves and interior parts. A separate case checks the folded top against a full wall and rejects a short pillar as backing. The remaining 1 mm gap accommodates the top lip. A moving prop arriving after entry is outside the camera sweep test.
- Rig tests sample 36,000 frames per creature, cycling scales from 0.6× to 2×. They measure link lengths, connection to the root and Spindle contact with known wall and ceiling planes. The Heavy's reach toward a latch is approximate. Fingers can miss the handle, especially at extreme sizes. The Heavy still looks segmented in close flashlight views, and the Spindle's long limbs can read as straight rods against bright ceilings.
- Smoke uses layered seeded noise. The cheaper single layer looks flatter at low settings. The Spindle requires continuous overhead clearance, so a change in ceiling height can end pursuit. A Heavy can inspect a locker even after the player stops moving. The warning allows 2.2 seconds to react.
- The comfort tests sample the fade and face visibility at 120 Hz. Full and Reduced each have one face pulse. Off has none. Absolute digital sting peaks across 16 seeds were 0.32, 0.105 and 0 respectively. Physical loudness and panel luminance were not measured.

## Reproduce

Run `npm ci` once. The game starts with `npm run dev`. The browser scripts build and serve their own test copy. Screenshots and `review.json` go to `output/playwright/seen-<run>/`.

```sh
npm test -- --maxWorkers=3
npm run typecheck
npm run build
node qa/entity-preview.mjs final
node qa/entities.mjs picker --specimens
node qa/seen.mjs wire-final --ten
node qa/ten-sheet.mjs wire-final
node qa/seen.mjs ten-confirm-gl --ten --gl
```

## 16 December 2026 follow-up, larger lockers and ground pursuit

- In Chrome, `node qa/entity-preview.mjs floor1` placed [ground Bacteria](docs/screenshots/bacteria-ground.jpg), then the suspended form, and the enlarged Heavy in the Yellow Rooms. These were held previews at 5 m. Lit pursuit, freezing, retreat and planted feet were checked in simulation.
- `node qa/seen.mjs wait1 --ten --locker-visit` and the repeat with `waitgl --ten --locker-visit --gl` used a real garage locker. The harness introduced a nearby Watcher during an eligible stay. It approached, [looked through the slats](docs/screenshots/locker-watcher.jpg) and vanished with the player still hidden. Bell and Listener departures and early exits were tested in simulation. The frequency of visits during unguided play remains unmeasured.
- `node qa/seen.mjs size-final --ten` and `node qa/ten-sheet.mjs size-final` refreshed both contact sheets above. The staged Medium load of 20 locker doors, two creatures and two Smilers averaged 197.9 FPS held and 199.7 FPS live on the machine above over five seconds each. The camera scare led to recovery 81.3 m away. The overhead silhouette remains hard to distinguish against the dark Motion ceiling.
- All 295 tests passed, as did type checking and the production build. Comparing seeds 0 through 9999 against 5b29c34 left all 678 rare exit results unchanged.
