# Expansion 9 encounter review

16 December 2026 · Seed 2417 · Windows · Ryzen 5 5600 · GeForce GTX 1660 SUPER

[View all 36 captures](docs/screenshots/entities-9.jpg). Each row shows one encounter in the Yellow Rooms, the offices, the parking garage and Motion. The light varies from warm panels and cool office light to a flashlight in concrete bays and outdoor daylight. The Stretch gets a night pass in Motion.

## Reproduce

Run `npm ci` once. With Chrome installed, run the following from the repository root.

```sh
npm run typecheck
npm test -- --maxWorkers=3
npm run build
node qa/seen.mjs final
node qa/seen-sheet.mjs final
node qa/seen.mjs bench-final
node qa/seen.mjs smoke-final --gl
node qa/seen.mjs portraits --portraits
node qa/seen-sheet.mjs portraits --portraits
node qa/seen.mjs portraits-gl --portraits --gl
node qa/optics.mjs
```

The review uses Playwright and an isolated Vite build. It moves the camera to generated scenery, holds each subject for a screenshot, releases it to the actual AI and logs its state. It stages positions and contact distances deliberately, bypassing the natural random wait and spawn cone. It also tests contact through the game's update loop, the wake-up, menu switches, one-time warning and tier changes. These hooks remain outside the shipping bundle. Captures, JSON observations and timing samples are under `output/playwright/seen-<run>/`.

## Round 1 · Initial staging

- 34 of 36 combinations produced images. The Yellow Rooms and garage had no desk at the initial test positions. In the offices the camera sometimes looked through the desk edge. In Motion the test could outrun the scenery stream.
- The exposed heads and forearms looked cut off. Added a shoulder and hanging fabric on the blind side, refined eye recesses, thumb and fingertip details, and moved the low camera back. Used the live Motion streaming path and looked up real desk rooms before moving.
- The first Medium stress test averaged 12.3 FPS with a 149.7 ms longest interval. GPU utilization stayed high outside the run too. Warmed the render pipelines during loading, shared body materials and limited pose rebuilds. Performance varied substantially across runs.

## Round 2 · Edge contact and readability

- An intermediate drawing error from an out-of-scope scale variable interrupted the first retry. Fixed the reference, then captured all nine subjects across all four settings in `pass2`.
- The office Gripper was readable against the flashlight. The Yellow Rooms hid most of the Underneath in shadow, and the Missing Patch looked like a rectangular mat. The Stretch could blend completely into an unlit arch. The hands under desks still used decorative geometry.
- Rebuilt the small hands as connected joint chains, added pinned fingers for real door slits, and tightened the Peeker's temple contact. Added upper wall holds. The Gripper now disappears at two seconds of direct gaze. Changed the patch to torn triangles that progressively repair. Added a second lighting angle for the dark arch.
- The earlier six-body test held the actors for inspection. Its 199 FPS result excluded live AI and is unsuitable for the performance target.

## Round 3 · Threats, signal and recovery

- All 36 staged encounters ran. Tested the Skipper in the Yellow Rooms and the Stretch on the dark floor. Both incremented the caught tally, entered recovery and woke in a valid refuge with mercy active. Measured distances from the staged hunters were 60.29 m and 76.67 m respectively.
- Fixed the review harness to send the quality control's input event and verify the internal tier index. The earlier change-only attempt stayed on Medium. Tested all six tier indices on both WebGPU and forced WebGL 2. The screen effect uses a held frame, short luminance sorts and local RGB displacement. The Off switch also removes vertex jitter.
- A directed mesh check found that floating-point rounding could leave the temple just short of contact. Moved its support point 2 mm farther onto the side and compressed skin at the contact planes. Checked the submitted vertex data again at 27 sizes on both regular and miniature meshes.
- An additional run during the full unit suite missed two Yellow Rooms shots while rooms were loading. Replaced the fixed delay with a check for the loaded neighbourhood. The existing 100-seed Motion traversal test exceeded five seconds under concurrent load. It passed in isolation and the entire suite passed without raising timeouts.

## Final review

- The production menu placed the Peeker, Gripper and Missing Patch through **Dev** on seed 2417. The group switches and effects switch saved their values. Entities Off disabled the controls. After reloading, the warning stayed hidden and reduced glitches stayed selected.
- All 268 tests in 37 files, TypeScript, the production build and the existing WebGPU and WebGL optics checks passed. No page or console errors were reported by the completed browser checks. Vite warned about the size of the main bundle.
- All 36 staged captures completed. The two recoveries repeated, and the Peeker, Gripper and Static Walker all withdrew under direct observation. The screenshots show held poses. The Underneath is visible for only about half a second in normal play.
- The six-actor test injects two Grippers, two Peekers and two Static Walkers together. It exceeds the natural visitor cap to exercise the requested load. It runs live behaviour for 4.8 seconds in headless Chrome, WebGPU, 960 × 540, Medium. The timer samples successive animation-loop submissions, including the interval across insertion and the first intervals after removal. It does not measure physical display refresh.
- The full review averaged 184.1 FPS with a 9.5 ms 95th percentile and a 27.9 ms insertion interval. Added bounded first-time mesh uploads for simultaneous arrivals. The standalone test confirmed six visible groups and averaged 181.0 FPS, 10.0 ms at the 95th percentile, 31.0 ms worst, 27.6 ms on insertion and 7.6 ms on removal. The average clears 60 FPS. The hitch-free condition failed.
- Tiny figures and silhouettes against dark arches can be difficult to distinguish. A close view can expose the narrow drape behind a corner. The low face can look like a dark lump in daylight. The missing surface is easiest to read during its repair. Contact shadows are approximations. The Stretch's final approach depends heavily on hearing or captions.
- The tests cover generated geometry, rig lengths, pin stability and rendered bounds. They cannot establish every seed, terrain slope, animated prop collision or camera angle. The burst-envelope test measures scheduling and intensity. It does not certify display luminance or photosensitivity safety. Off bypasses entity simulation and removes the cast. A literal zero GPU cost was not measured.

## Model revision · 16 December 2026

[Compare the Peeker and Gripper](docs/screenshots/corner-entities.jpg). An original ImageGen study informed the proportions, lighting and poses. All in-game geometry, skin variation and animation come from code. The preview holds each actor in place and selects a Gripper with a face. The close views at about one metre bypass the usual withdrawal distance.

- **Round 1.** Examined the two models at approach distance and close up in the offices, Yellow Rooms, parking garage and Motion. Flashlight glare flattened the hands. The neck and shoulder read as a thin post. Darkened the skin, broadened the shoulders and bent the neck behind the edge.
- **Round 2.** Stopped the run when the shoulder changes conflicted with the existing mantle method and overflowed the vertex buffer. Separated the methods. The bone test also found that the thumb could overextend. Adjusted the segment lengths and checked the full grip cycle again.
- **Round 3.** The hunched poses and asymmetrical face were easier to read. A nail in the garage stretched back to the corner. The renderer now presses skin against the nearest wall plane. Added a triangle check over 48 poses and a test for repeatable face geometry and gaze changes.
- **Final check.** Captured both distances in all four settings in Chrome on WebGPU and WebGL. Both runs completed without browser errors. Repeated the full 36-scene WebGPU review, including the Leaning One's coat, the Stretch's ribbed torso, the low face, the Skipper's wrapped head and the Static Walker's uneven panels. Both recovery checks and all six tier selections completed. All 270 tests, type checking and the production build passed. Vite still warns about bundle size.
- **Performance.** The same Medium six-actor benchmark averaged 163.1 FPS. The 95th percentile was 12.9 ms, the insertion interval was 28.0 ms and the first interval after removal was 5.3 ms. A hitch on simultaneous arrival remains possible.
- **Remaining visual limits.** In a close flashlight beam the hand can look angular and the Peeker's hair can break into thin dashes on WebGL. The shadow beneath each finger approximates contact with a soft projected shape. Without the flashlight the Peeker's eye can be hard to see against the Yellow Rooms wallpaper.

## Blender pass for hiding creatures, 17 December 2026

[Compare the three updated models](docs/screenshots/corner-entities.jpg). The portrait review stages real corners, desks and a car in the Yellow Rooms, Abandoned Office, Parking Garage and Motion. Chrome runs at 960 by 540 on Medium. Each round uses an approach view and a held close view with the Gripper's optional face present. The close views bypass normal retreat distances.

- **First review** (`haunts1`, WebGPU). Compared against `before-sculpts`. The Peeker's single eye tracked the camera. The Gripper lost most facial detail and the Underneath faced below the crouching camera. The closer desk shot also activated automatic hiding. Matched the world shader's colour encoding, curved the fingers toward the pads, increased upward gaze and kept the review camera beyond the hiding trigger.
- **Second review** (`haunts2`, WebGL 2). The low face and fingers were legible against office carpet, but the body appeared to float above a broad shadow. Moved the shadow under the head and added small contact shadows under the fingers. Lengthened the roots of the Peeker's teeth into the palate.
- **Final review** (`haunts-final` and `haunts-gl`). Repeated all 24 views per backend. Both reports recorded zero browser errors. The comparison uses the WebGL 2 captures. WebGPU flashlight bloom can wash out the Gripper's knuckles against white paint. The Underneath is deliberately hard to pick out in ambient light. Floor and wall contact shadows are soft projections.
- **Checks**. All 434 tests passed, including animated fingertip contact at the 19 mm door opening and reuse of one draw buffer. TypeScript and production build passed. Vite reported the large bundle warning.
- **Performance**. `node qa/seen.mjs bench-haunts` staged two Peekers, two Grippers and two Static Walkers together. Chrome WebGPU on the GeForce GTX 1660 SUPER averaged 117.2 FPS over 567 frame intervals. The 95th percentile was 20.1 ms and the longest interval was 159.8 ms. The first interval after adding all six was 35.9 ms. Simultaneous appearances can still hitch.

## Second sculpt and ceiling review, 17 December 2026

- **WebGL 2** (`hush1`). Held the three creatures at two distances in the office, arcade, garage and Motion. The dark nail tips and the Gripper's folded mouth were clearer against the lit wall. The first enamel rows looked too regular. Varied tooth sizes and angles, corrected winding and adjusted the jaw opening, eye movement and facial folds.
- **WebGPU** (`hush2`). Repeated the 24 views in Chrome on Medium with the revised models. [See the final close-ups](docs/screenshots/corner-entities.jpg). Both rounds had zero browser errors. Flashlight bloom still reduces contrast on a white wall. The Underneath is easiest to see with a light.
- **Ceiling**. Matched the overlapping arcade fixtures at seed 2417, cell (-1, 0). Repeated the camera view at (-2.17, 4.18) after moving the recessed panel to the next clear pair of tiles. A scan of 7,500 generated rooms including sublevels found 18 overlapping pairs before and zero after, with 18,222 light housings and grilles in both samples. Tests include the featured room, arcade locations across 100 seeds and blocked fallback rows.
- All 436 tests, type checking and production build passed. The build still reports a large JavaScript chunk.
