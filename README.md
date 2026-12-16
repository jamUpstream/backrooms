# Backrooms

**[Play in your browser](https://backrooms-aj7.pages.dev/)** · [Field guide](GUIDE.md) · [Screenshots](#gallery) · [Sound samples](#sound-samples)

A first-person exploration game by **jamUpstream**. You wake up on damp carpet under a buzzing fluorescent panel. A staircase can take you to another floor of the same building. A vent might take you somewhere else entirely.

[![The Yellow Rooms, with fluorescent panels, stained carpet and the creator's signature on the wall](docs/screenshots/start.jpg)](https://backrooms-aj7.pages.dev/)

> **Flashing lights and sudden sounds.** Select **Yes** at the **Reduce flicker?** prompt to soften the lighting effects. You can also disable jump scares and entities in **Encounters**, or enable subtitles and rebind controls.

## Exploring

- Eleven connected environments and a hidden stop-motion world called **Motion**. One seed determines the layout, passages and rare exits. Try `2417` in **World** to explore the starting layout above.
- Climb ladders, crawl through ducts, wade through water and cross halls up to 200 m wide. Loose objects react when you bump them.
- A ringing phone can be answered with **Space**. Listen for a buzz or a laugh before the line goes dead. Watch for falling chairs and cartons sliding off stacks.
- Listen before you run. The Listener follows noise, the Watcher stops when you look at it, and light holds back the Dark Thing. Hide in a locker or under a desk, or switch entities off for a quiet walk.
- Collect batteries, almond water and notes. Photograph what you find, including with a detached camera and high-resolution PNG export.

## Controls

| Action | Default input |
| --- | --- |
| Move and look | WASD and mouse, or arrow keys to look |
| Sprint / crouch | Hold Shift / C |
| Lean / look back | Q or E / hold right mouse or R |
| Pick up, answer a phone, hide, or use a lift | Space |
| Skip a sequence | Hold Space |
| Flashlight / inventory | F / I |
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

## Sound samples

The game synthesizes audio at runtime. These WAV files demonstrate isolated channels from seed `2417`.

- [Footsteps on carpet, concrete, tile and water](docs/samples/steps.wav) · 14 seconds
- [Breathing and exertion](docs/samples/breath.wav) · 24 seconds, with a quiet lead-in

Run `node qa/steps.mjs` and `node qa/breath.mjs` to regenerate them in `output/audio/`.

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

The live site uses a direct Cloudflare Pages upload of `dist/`. After a successful build and push to main, authenticated maintainers can publish with `npx wrangler pages deploy dist --project-name backrooms --branch main`.

## Inside the project

Built with strict TypeScript, Three.js, TSL, cannon-es, Web Audio and Vite. Geometry, materials, animation and sound are generated in code. The captures and audio samples in `docs/` are documentation only.

| Directory | Purpose |
| --- | --- |
| `src/gen`, `src/levels` | Seeded layouts, hall placement and Motion |
| `src/render`, `src/materials` | Lighting, surfaces, camera effects and quality tiers |
| `src/player`, `src/ai`, `src/entities` | Movement, navigation and encounters |
| `src/audio`, `src/sequences` | Synthesized sound and first-person sequences |
| `tests`, `qa` | Vitest checks and browser capture scripts |

Read the [field guide](GUIDE.md) for generation rules, debugging shortcuts and implementation decisions. Development logs cover [realism](REALISM_LOG.md), [entities](ENTITY_LOG.md), [Motion](MOTION_LOG.md) and [vast halls](HALL_LOG.md).
