# Run persistence and escape review

16 December 2026. Windows desktop, Ryzen 5 5600, GeForce GTX 1660 SUPER. Chrome headless. These tests used temporary browser profiles. The screenshots below come from the game.

## Round 1 / Fuse chain, seed 2417

Collected the first fuse using Space, opened the archive, saved manually, exported JSON, rejected an edited checksum and imported the original. The first journal keystroke on reload arrived before the streamed world was ready. The save actions also stacked vertically, pushing the last slot down. Changed restoration to wait for local coverage, made the test wait for the visible canvas and placed the row controls inline.

## Round 2 / Fuse chain, seed 2417

Continue, J, the exact player and inventory comparison, and all three fuse pickups worked. The first Space press on the door could be lost while the outdoor scene was being generated. The door stayed shut. Queued entry while the player remains near it and added an opening message.

## Round 3 / Fuse chain, seed 2417

Completed the save, export, import, reload and journal steps again. Passed through the door in Parking Garage, saw Outside and the existing credits, chose Continue exploring, and verified four completed steps. Opened all journal sections. Replaced overlapping floor arrows between a pickup and its passage with a route that trims the shared portion. Corrected single-visit labels and selected-tab contrast.

## Round 4 / Deep descent, seed 2417

Repeated the full sequence with the service card. Loaded it from the title, entered the exit at Locked on B1 of Pipe Dreams, finished credits, returned and verified two completed steps. Added a title seed field for the next test and retained Motion ascent progress and the discovery tally in the save.

## Round 5 / Signal, seed 87166

Started a new seed on the title screen. Answered all three calls with Space and verified the directions in the journal. Continued through Outside, credits and the return choice. Verified four completed steps. Then changed an autosave coordinate directly in the test browser without updating the checksum. The slot identified a backup and loading displayed the recovery message. No browser errors were reported in the three successful runs.

[Save slots](docs/screenshots/progress-archive.jpg) / [Objective journal](docs/screenshots/progress-journal.jpg) / [Outside](docs/screenshots/progress-outside.jpg)

The browser runs used Dev to select a type and jump between checked locations. The tests used the actual interactions, file chooser, download, IndexedDB, reload and cinematic. They did not use Complete step. These were not uninterrupted walks through the entire routes. The 1,000-seed sweep separately exercised procedural routes at three difficulty values. A render test also displaces and removes an objective mesh and checks reconstruction. Audio output from installed speech voices, every graphics/accessibility combination, physical controllers and a forced browser quota failure remain unverified.

## Endurance sample

Chrome at 960 by 540, Medium, idle in the Yellow Rooms with entities off. Ten one-minute intervals with a garbage collection between samples. Instrumentation recorded requestAnimationFrame counts, the frame spanning each worker save message and postMessage duration. Other browser tests ran on the same computer during some intervals.

| Minute | Frames/s | Save frame in ms | JS heap after GC in MB |
| --- | ---: | ---: | ---: |
| 1 | 153.2 | 12.4 | 17.02 |
| 2 | 137.4 | 40.5 | 17.08 |
| 3 | 186.4 | 13.1 | 17.10 |
| 4 | 185.7 | 40.3 | 16.85 |
| 5 | 154.6 | 11.9 | 16.85 |
| 6 | 185.1 | 37.4 | 16.85 |
| 7 | 133.4 | 48.2 | 16.85 |
| 8 | 197.3 | 16.0 | 16.85 |
| 9 | 199.2 | 10.5 | 16.89 |
| 10 | 197.3 | 10.2 | 16.89 |

Posting each save to the worker took at most 0.21 ms. Initial JS heap before the first autosave was 15.07 MB. It settled below the first minute's sample. This measurement excludes GPU allocations and worker memory. The test ran during development before final changes to journal counting, rare-exit flags and displacement recovery. It cannot establish zero memory growth during active traversal.

## Reproduction

Run `npm run build` before the browser commands. Chrome must be installed.

```sh
npm test -- --maxWorkers=3
npm run typecheck
npm run build
node qa/progress.mjs round3 "Fuse chain"
node qa/progress.mjs round4 "Deep descent"
node qa/progress.mjs round5 Signal 87166
node qa/endurance.mjs
```

Final automated result was 304 passing tests across 41 files, including the original 295, with a successful type check and production build. Vite still reports a large bundle.
