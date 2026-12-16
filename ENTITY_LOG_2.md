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
