import { setFatalFalls } from './render/filters'
import { JumpscareManager, comfort, sting, envelope, type Comfort } from './jumpscares/manager'
import { Engulf } from './render/smoke/cloud'
import { Family, enabled, Appearance, type Emit } from './entities/peekers/family'
import { names as sightings, type Species, dangerous } from './entities/peekers/sites'
import { Apparitions } from './render/glitch/cast'
import { PropEvents } from './sequences/props'
import { Hiding } from './player/hiding'
import { hallAt } from './gen/halls/layout'
import { Supplies } from './render/supplies'
import { Scare } from './render/scare'
import { detectBackend } from './render/compat'
import { caption, accessibility, action, gamepad, prefs, binds } from './ui/accessibility'
import { label } from './player/bindings'
import { installPacing } from './render/pacing'
import { performanceSample } from './settings/pacing'
import { Arrivals } from './sequences/arrival'
import { arrivalLight } from './render/shade'
import './ui/style.css'
import { assemble } from './sequences/motion'
import { start } from './levels/motion/layout'
import { Motion } from './render/stopmotion/motion'
import { miniature } from './render/optics'
import { outsideEnds, motionDoor, type Outcome, rareExit, exitReturn } from './gen/exit'
import { entering, Glimpse } from './sequences/glimpse'
import { Dusk } from './outdoor/dusk'
import DuskWorker from './outdoor/worker?worker&inline'
import type { Scenery } from './outdoor/bake'
import { ExitDoor } from './outdoor/door'
import { daylight } from './render/shade'
import { disturbance } from './render/distortion'
import { Disturbance, mark } from './entities/disturbance'
import { Encounters, type Kind } from './entities/encounters'
import { preview, previews, hasPreview } from './entities/creatures/preview'
import { spawnTest, clearTest, specimens } from './entities/testing'
import { Cast } from './render/entities'
import { encounterSettings } from './ui/encounters'
import { refuge, shelter } from './ai/refuge'
import { respawnPose } from './player/opening'
import { at } from './ai/navigation'
import { contact } from './audio/foley'
import { SPAWN } from './gen/types'
import { sublevel } from './gen/sublevels'
import { Opening, wakePose, ease } from './player/opening'
import { handlight } from './render/handlight'
import { View, grade, waking } from './render/view'
import { World } from './render/world'
import {
  hallFade,
  torch,
  visibility,
  shutter,
  impact,
  leaveWake,
  bodyWake,
  resetWater,
} from './render/shade'
import {
  terrain,
  TURN,
  floorSeed,
  featureSide,
  names,
  nearest,
  passageAt,
  floorName,
  type Link,
  type SpecialWing,
} from './gen/routes'
import { Player } from './player/player'
import { Traversal, eye, opening } from './player/travel'
import { input } from './player/input'
import { Menu, fail, el } from './ui/menu'
import { Sound } from './audio/sound'
import { SIZE, type Rect, type Level, type Landing } from './gen/types'
async function init() {
  accessibility()
  let warned = false
  try {
    warned = localStorage.getItem('backrooms.signalWarning') === '1'
  } catch {}
  el('safety').hidden = warned
  await detectBackend()
  function progress(value: number, stage: string) {
    ;(el('progress') as HTMLProgressElement).value = value
    el('stage').textContent = stage
  }
  progress(5, 'Preparing the renderer')
  const view = new View()
  await view.init()
  const canvas = view.renderer.domElement
  canvas.setAttribute('aria-label', names[0])
  let world = new World(view, 2417, 0),
    standby = new World(view, 2417, 0)
  standby.layer.visible = false
  const player = new Player()
  const cover = new Hiding()
  let propEvents = new PropEvents()
  const swing = (x: number, z: number, a: number) =>
    inMotion && motion ? motion.swing(x, z, a) : view.swing(x, z, a)
  const chapters = new Arrivals(),
    chapter = el('chapter')
  const chapterKey = (seed: number) => 'backrooms.arrivals.' + seed
  function loadChapters(seed: number) {
    chapters.seen.clear()
    chapters.active = chapters.pending = undefined
    try {
      for (const n of JSON.parse(localStorage.getItem(chapterKey(seed)) ?? '[]'))
        if (Number.isInteger(n)) chapters.seen.add(n)
    } catch {}
  }
  loadChapters(world.seed)
  function chasing() {
    return (
      encounters.list.some((e) => e.enemy && e.state === 'chase') ||
      family.list.some((e) => e.enemy && e.state === 'chase')
    )
  }

  let encounters = new Encounters(world)
  const cast = new Cast(view)
  const family = new Family()
  const jumps = new JumpscareManager()
  const engulf = new Engulf()
  const comfortMode = () =>
    comfort(effects.jumps.value as Comfort, prefs.steady, prefs.reduceGlitch)
  let stomp = 0
  function capture(actor: unknown) {
    const smiler = actor instanceof Appearance && actor.species === 'hunter'
    const started =
      smiler &&
      jumps.start(
        actor.species,
        comfortMode(),
        actor.seed,
        !inMotion && encounters.time < encounters.grace,
        !!(
          chapters.active ||
          intro.active ||
          travel.active ||
          jump ||
          fall ||
          glimpse ||
          intro.dip > 0 ||
          audio?.phone.active
        ),
      )
    if (!started) audio?.caught()
    else player.torch = false
    return started
  }
  const apparitions = new Apparitions(view)
  const emit: Emit = (actor, cue) => {
    if (cue === 'thump' && !prefs.steady && !prefs.reduceGlitch)
      stomp = Math.max(
        stomp,
        0.012 * menu.bob * Math.max(0, 1 - Math.hypot(actor.x - player.x, actor.z - player.z) / 17),
      )
    if (cue !== 'rip' || (effects.glitches.checked && !prefs.steady))
      audio?.apparition(actor, cue, player)
  }
  const clearFamily = () => {
    family.reset()
    apparitions.clear()
  }
  const options = () => ({
    mode: encounters.mode,
    hostile: (el('hostile') as HTMLInputElement).checked,
    smilers: (el('smilers') as HTMLInputElement).checked,
    creatures: (el('creatures') as HTMLInputElement).checked,
    peekers: (el('peekers') as HTMLInputElement).checked,
  })
  function field() {
    return inMotion && motion
      ? { nav: motion.plan.nav, night: motion.night }
      : { nav: encounters.nav, exit: level === 0 && !world.storey ? site : undefined }
  }
  let heartbeat = 0
  function watch(dt: number, hidden: boolean, moving = false) {
    if (cover.locker) {
      if (inMotion) audio?.breathe(dt, player, false)
      heartbeat -= dt
      if (heartbeat <= 0) {
        audio?.heartbeat(1 - player.stamina)
        heartbeat = 0.48 + 0.45 * player.stamina
      }
    } else heartbeat = 0
    if (encounters.mode === 'off') return
    if (inMotion && motion?.ascent.mounted) {
      if (family.list.length) clearFamily()
      return
    }
    const o = options()
    if (!o.hostile && !o.peekers && !o.smilers) return
    const caught = family.update(
      field(),
      {
        x: player.x,
        z: player.z,
        camera: pose,
        eye: pose.y,
        yaw: pose.yaw,
        pitch: pose.pitch,
        half: Math.atan(Math.tan((view.camera.fov * Math.PI) / 360) * view.camera.aspect),
        torch: player.torch,
        crouch: player.eye < 1.2,
        step: false,
        sprint: player.running,
        click: clicked,
        moving,
        locker: !inMotion && encounters.visits.active ? undefined : cover.locker,
        breath: Math.min(1, 1 - player.stamina + (heartbeat > 0.72 ? 0.13 : 0)),
        hidden,
      },
      dt,
      o,
      !inMotion && encounters.time < encounters.grace,
      emit,
    )
    const inspector = family.list.find((e) => e.inspectTime >= 2.2)
    if (inspector && cover.locker) {
      inspector.checked = true
      cover.forceExit()
      audio?.cover(true, true)
    }
    return caught
  }
  let tension = new Disturbance()
  let deaths = 0,
    catches = 0,
    clicked = false,
    lastTorch = false
  let recovery:
    | {
        time: number
        target: ReturnType<typeof refuge>
        swapped: boolean
        outsideHold?: number
        voluntary?: boolean
        smile?: boolean
      }
    | undefined
  function settings(mode: Parameters<Encounters['configure']>[0], visitors: boolean) {
    encounters.hostileEnabled = options().hostile
    encounters.configure(mode, visitors)
    family.configure(options())
    apparitions.clear(mode === 'off')
    if (inMotion && motion) motion.play(0, player, encounters)
    cast.update(encounters)
    audio?.encounters([], player, false, 0)
  }
  const introOn = el('introOn') as HTMLInputElement
  try {
    introOn.checked = localStorage.getItem('backrooms.intro') !== 'off'
  } catch {}
  introOn.onchange = () => {
    try {
      localStorage.setItem('backrooms.intro', introOn.checked ? 'on' : 'off')
    } catch {}
  }
  const exitOn = el('rareExit') as HTMLInputElement
  const ending = el('exitEnding') as HTMLSelectElement
  const credits = el('credits')
  let discovered = 0
  try {
    discovered = Number(localStorage.getItem('backrooms.discovered')) || 0
  } catch {}
  el('discovered').textContent = String(discovered)
  const outcome = el('outcome') as HTMLSelectElement
  outcome.onchange = () => {
    if (!inMotion && !glimpse) removeExterior()
  }
  el('lockDev').addEventListener('click', () => {
    exitOn.checked = true
    outcome.value = 'mixed'
    ending.value = 'rare'
    if (!inMotion && !glimpse) removeExterior()
  })
  let motion: Motion | undefined,
    inMotion = false,
    woodStep = 0
  let site = rareExit(world.seed)
  let door: ExitDoor | undefined, outside: Dusk | undefined
  let glimpse: Glimpse | undefined, returnSpot: ReturnType<typeof exitReturn> | undefined
  let creditTime = 0
  let sceneryWorker: Worker | undefined
  function prepareDusk(s: NonNullable<typeof site>) {
    const seed = world.seed
    if (motionDoor(seed, outcome.value as Outcome)) {
      motion = new Motion(seed)
      motion.position.set(s.x, 0, s.z - 10)
      motion.set(0, 1)
      view.prepareExterior(motion)
      motion.visible = false
      view.scene.add(motion)
      return
    }
    const worker = (sceneryWorker = new DuskWorker())
    worker.onmessage = ({ data }: MessageEvent<Scenery>) => {
      if (worker !== sceneryWorker) return
      worker.terminate()
      const dusk = new Dusk(seed, s, data)
      view.prepareExterior(dusk)
      sceneryWorker = undefined
      outside = dusk
      dusk.visible = false
      view.scene.add(dusk)
    }
    worker.onerror = () => {
      removeExterior()
      site = undefined
      fail(new Error('Unable to generate the outside scene.'))
    }
    worker.postMessage(seed)
  }
  function removeExterior() {
    woodStep = 0
    sceneryWorker?.terminate()
    sceneryWorker = undefined
    door?.dispose()
    outside?.dispose()
    motion?.dispose()
    motion = undefined
    miniature.value = 0
    if (inMotion) {
      inMotion = false
      view.camera.far = 30
      view.camera.updateProjectionMatrix()
      world.layer.visible = true
      canvas.setAttribute('aria-label', names[level])
    }
    door = outside = undefined
    daylight.value.set(0, 0, 0, 0)
    audio?.daylight(world.seed, Infinity)
  }
  let loading = true,
    holding = false,
    intro = new Opening(world.seed, introOn.checked)
  player.hasTorch = intro.owned
  const lamp = handlight(view.scene)
  const skip = el('opening'),
    pickup = el('pickup')
  pickup.ontransitionend = () => {
    if (pickup.style.opacity === '0') pickup.hidden = true
  }
  window.addEventListener('keydown', (e) => {
    if (
      !loading &&
      (intro.active || chapters.active || glimpse || recovery?.outsideHold !== undefined) &&
      action(e) === 'Space'
    ) {
      e.preventDefault()
      holding = true
    }
  })
  window.addEventListener('keyup', (e) => {
    if (action(e) === 'Space') holding = false
  })
  window.addEventListener('blur', () => {
    holding = false
  })
  let audio: Sound | undefined,
    fall:
      | {
          hole: Rect
          target: Landing | ReturnType<typeof refuge>
          start: typeof pose
          time: number
        }
      | undefined,
    landing = 0,
    travel = new Traversal(),
    pending: Link | undefined,
    jump:
      | {
          level: Level
          x: number
          z: number
          castle?: boolean
          area?: SpecialWing
          yaw?: number
          pitch?: number
        }
      | undefined
  let level: Level = 0,
    shot = false,
    clock = 0,
    last = 0,
    frames = 0,
    fps = 0,
    from = 0

  const visited = new Map<string, { level: Level; storey: number; x: number; z: number }>([
    [names[0], { level: 0, storey: 0, x: player.x, z: player.z }],
  ])
  let until = 0,
    pulse = 0
  function hide() {
    view.closePortal()
    standby.layer.visible = false
  }
  function clear() {
    hide()
    standby.reset(world.seed, level)
    pending = undefined
  }
  function arrive(l: Level, spot?: Link, source?: 'drop' | 'debug') {
    if (source !== 'debug' && !recovery) chapters.enter(level, l, spot?.kind ?? source)
    else chapters.pending = undefined
    resetWater()
    tension.clear()
    clearFamily()
    const old = world
    propEvents = new PropEvents()
    world = standby
    standby = old
    world.layer.visible = true
    world.layer.position.y = 0
    if (l !== level || old.storey !== world.storey) audio?.reset(world.seed, l, world.storey)
    level = l
    encounters.transfer(world, !!spot || !!fall, !!recovery)
    cast.update(encounters)
    audio?.encounters([], player, false, 0)
    cover.reset(swing)
    const name = floorName(l, world.storey)
    if (spot && !visited.has(name))
      visited.set(name, {
        level: l,
        storey: world.storey,
        x: spot.x + 3,
        z: spot.z + 3.86,
      })
    el('arrival')
      .getAnimations()
      .forEach((a) => {
        a.currentTime = 0
      })
    el('arrival').textContent = name
    until = chapters.pending ? 0 : clock + 3
    canvas.setAttribute('aria-label', name)
    canvas.removeAttribute('aria-busy')
    view.setLevel(l, world.seed, world.storey)
    hide()
    if (spot) {
      pending = passageAt(
        world.seed,
        Math.floor(spot.x / SIZE),
        Math.floor(spot.z / SIZE),
        level,
        world.storey,
      )
      if (spot.kind === 'wall' || spot.kind === 'lift' || spot.kind === 'door')
        pulse = spot.kind === 'wall' ? 0.26 : 0.12
    } else clear()
  }
  function display(l: Link) {
    const o = opening(l)
    standby.layer.position.y = l.offset
    standby.layer.visible = true
    view.portal(l.to, l.x, o.y, l.z, o.axis, o.w, o.h, l.offset, standby.storey)
  }
  let pose = eye(player, world.seed, level, world.storey)
  let cameraTrip: typeof pose | undefined
  visibility.value = 5
  view.setLevel(level)
  const save = () => {
    shot = true
  }
  function sound() {
    if (!audio) {
      audio = new Sound()
      audio.reset(world.seed, level, world.storey)
    }
    audio.play()
    audio.volume(menu.volume)
  }
  function open() {
    player.releaseInput()
    audio?.volume(0)
    menu.show(world.seed, level, player, visited, world.storey)
    ;(el('replayArrival') as HTMLButtonElement).disabled =
      inMotion || !!jump || travel.active || cover.active
    if (inMotion) {
      el('location').textContent = 'Motion'
      el('localFloors').replaceChildren()
      el('localFloors').textContent = motion?.ascent.mounted
        ? 'Floating Castle'
        : hallAt(world.seed, Math.floor(player.x / 12), Math.floor(player.z / 12))
          ? 'Soundstage'
          : Math.abs(player.x) < 14 && Math.abs(player.z + 9) < 18
            ? 'Town'
            : 'Hills'
    }
    if (document.pointerLockElement) document.exitPointerLock()
  }
  function resume() {
    menu.close()
    sound()
    controls.lock()
  }
  function reset(seed: number, play = introOn.checked, debug = false) {
    removeExterior()
    loadChapters(seed)
    site = rareExit(seed, debug)
    glimpse = returnSpot = undefined
    creditTime = 0
    credits.hidden = true
    recovery = undefined
    jumps.active = undefined
    tension = new Disturbance()
    clearFamily()
    encounters = new Encounters(world, encounters.mode, encounters.visitors)
    encounters.hostileEnabled = options().hostile
    cast.update(encounters)
    deaths = 0
    setFatalFalls(deaths)
    el('deaths').textContent = '0'
    catches = 0
    el('catches').textContent = '0'
    cover.reset(swing)
    fall = undefined
    landing = 0
    resetWater()
    waking.value.set(play ? 0 : 1, 0, 0, 0)
    intro = new Opening(seed, play)
    holding = false
    pickup.hidden = true
    menu.resetWelcome()
    el('hud').hidden = true
    canvas.style.visibility = 'hidden'
    canvas.setAttribute('aria-label', names[0])
    canvas.removeAttribute('aria-busy')
    cameraTrip = undefined
    Object.assign(player, new Player(), { developer: player.developer })
    player.hasTorch = intro.owned
    if (debug && site) {
      player.x = site.x
      player.z = site.z + 2.1
      player.pitch = -0.22
      menu.dismissWelcome()
    }
    grade.value.w = 1
    clear()
    jump = undefined
    travel = new Traversal()
    if (seed !== world.seed) {
      visited.clear()
      visited.set(names[0], { level: 0, storey: 0, x: player.x, z: player.z })
    }
    until = 0
    pulse = 0
    level = 0
    clock = 0
    visibility.value = 5
    propEvents = new PropEvents()
    world.reset(seed, level)
    view.setLevel(level, seed)
    audio?.resetBreathing(seed)
    audio?.reset(seed, level)
    pose = eye(player, seed, level)
    resume()
  }
  const menu = new Menu(view, player, reset, resume, save, (l, point, area, storey = 0) => {
    const dest = point ? (player.developer ? point : undefined) : visited.get(floorName(l, storey))
    if (!dest || jump !== undefined) return
    if (point && player.developer) audio?.phone.reset()
    if (inMotion && motion && point?.castle) {
      motion.ascent.visitDeck()
      Object.assign(player, {
        x: point.x,
        z: point.z + motion.ascent.site.offset,
        yaw: point.yaw ?? 0,
        pitch: point.pitch ?? 0,
        photo: false,
      })
      player.releaseInput()
      motion.play(0, player, encounters)
      resume()
      return
    }
    if (inMotion && motion && point?.hall) {
      motion.ascent.mounted = false
      Object.assign(player, {
        x: point.x,
        z: point.z,
        yaw: 0,
        pitch: -0.06,
        photo: false,
      })
      player.releaseInput()
      motion.play(0, player, encounters)
      resume()
      return
    }
    if (inMotion) {
      removeExterior()
      returnSpot = undefined
      player.x = pose.x = SPAWN.x
      player.z = pose.z = SPAWN.z
    }
    clear()
    player.photo = false
    cameraTrip = undefined
    jump = { level: l, ...dest, area }
    standby.reset(world.seed, l, storey)
    canvas.setAttribute('aria-busy', 'true')
    resume()
  })
  const effects = encounterSettings(settings)
  const testKind = el('testKind') as HTMLSelectElement
  const testStatus = el('testStatus')
  const testRange = el('testRange') as HTMLSelectElement
  const spindleSurface = el('spindleSurface') as HTMLSelectElement
  const support = () =>
    spindleSurface.value === 'ceiling' ? ('ceiling' as const) : ('ground' as const)
  const testHold = el('testHold') as HTMLInputElement
  function group(label: string, entries: [string, string][]) {
    const section = document.createElement('optgroup')
    section.label = label
    for (const [id, name] of entries) section.append(new Option(name, id))
    testKind.append(section)
  }
  group(
    'Smilers and creatures',
    previews.map((id) => [id, sightings[id]]),
  )
  group('Original encounters', Object.entries(specimens))
  group(
    'Sightings and glitches',
    Object.entries(sightings).filter(([id]) => !hasPreview(id)),
  )
  testKind.value = 'witness'
  const shortcuts = previews.map((id) => {
    const button = document.createElement('button')
    button.className = 'small'
    button.textContent = sightings[id]
    button.title = 'Preview ' + sightings[id] + ' nearby, held in place'
    button.dataset.preview = id
    button.onclick = () => {
      testKind.value = id
      testHold.checked = true
      testRange.value = '5'
      describeTest()
      el('spawnTest').click()
    }
    el('newPreviews').append(button)
    return button
  })
  const climbTest = el('climbTest') as HTMLInputElement
  const pairTest = el('pairTest') as HTMLInputElement
  const describeTest = () => {
    el('listenerOptions').hidden = testKind.value !== 'listener'
    const k = testKind.value
    el('spindleOptions').hidden = k !== 'spindle'
    for (const button of shortcuts)
      button.setAttribute('aria-pressed', String(button.dataset.preview === k && testHold.checked))
    el('testDistance').hidden = k in sightings && !(hasPreview(k) && testHold.checked)
    if (hasPreview(k)) {
      testStatus.textContent = testHold.checked
        ? 'Held preview. Light and mercy restrictions apply only to live tests.'
        : k === 'heavy'
          ? 'Move to draw its attention. Stay still to lose it.'
          : k === 'spindle'
            ? support() === 'ground'
              ? 'Chases on sight. Aim the flashlight at its head or hide.'
              : 'Needs a long, dark hall. Look at it to freeze it.'
            : 'Needs darkness. Try Lights Out. Only the Hunting Smiler can catch you.'
      return
    }
    testStatus.textContent =
      k === 'echo'
        ? 'Sound only. Walk to hear the echo.'
        : k === 'crawler'
          ? 'Look up near a lit ceiling panel to see the shadow.'
          : testHold.checked
            ? 'Holds the test subject still for inspection.'
            : k === 'witness'
              ? 'Watches from a distance. Never attacks.'
              : 'Uses live behavior. Each spawn replaces your previous test.'
  }
  spindleSurface.onchange = testKind.onchange = testHold.onchange = describeTest
  pairTest.onchange = () => {
    if (pairTest.checked) climbTest.checked = false
    describeTest()
  }
  climbTest.onchange = () => {
    if (climbTest.checked) pairTest.checked = false
    describeTest()
  }
  describeTest()
  el('spawnTest').onclick = () => {
    if (!player.developer) return
    if (encounters.mode === 'off') {
      testStatus.textContent = 'Turn on Entities under Encounters to spawn a test.'
      return
    }
    if (testKind.value in sightings) {
      const k = testKind.value as Species
      if (!enabled(k, options())) {
        testStatus.textContent =
          'Enable ' +
          (dangerous(k) && !options().hostile
            ? 'Hostile'
            : hasPreview(k)
              ? k === 'heavy' || k === 'spindle'
                ? 'New creatures'
                : 'Smilers'
              : 'Peekers') +
          ' under Encounters first.'
        return
      }
      if (
        travel.active ||
        cover.active ||
        jump ||
        player.photo ||
        recovery ||
        fall ||
        motion?.ascent.mounted
      ) {
        testStatus.textContent = 'Leave cover, photo mode or the passage first.'
        return
      }
      if (!inMotion && !testHold.checked && encounters.time < encounters.grace && dangerous(k)) {
        testStatus.textContent =
          'Mercy is active. Hold the pose or wait for the grace period to end.'
        return
      }
      const f = field()
      f.nav.sync()
      clearTest(encounters)
      clearFamily()
      family.update(
        f,
        {
          ...pose,
          eye: pose.y,
          half: 1,
          torch: false,
          crouch: false,
          step: false,
          sprint: false,
          click: false,
          hidden: true,
        },
        0,
        options(),
        false,
        emit,
      )
      if (hasPreview(k) && testHold.checked) {
        const exhibit = preview(f, pose, k, world.seed, Number(testRange.value), support())
        if (!exhibit) {
          testStatus.textContent =
            k === 'spindle' && support() === 'ceiling'
              ? 'Bacteria needs a clear overhead surface. Try an indoor hall.'
              : 'No clear space for a preview here. Face an open aisle.'
          return
        }
        const { actor, center, range } = exhibit
        family.list.push(actor)
        player.yaw = Math.atan2(pose.x - actor.x, pose.z - actor.z)
        player.pitch = Math.atan2(center - pose.y, range)
        testStatus.textContent =
          sightings[k] + ' placed ' + range.toFixed(1) + ' m ahead. Held in place.'
        resume()
        return
      }
      for (let i = 0; i < 14; i++) {
        const actor = family.spawn(
          f,
          {
            ...pose,
            eye: pose.y,
            half: 1,
            torch: false,
            crouch: false,
            step: false,
            sprint: false,
            click: false,
            hidden: false,
          },
          k,
          world.seed + i * 37,
          true,
          support(),
        )
        if (!actor) continue
        player.yaw = Math.atan2(pose.x - actor.x, pose.z - actor.z)
        player.pitch = Math.atan2(
          (actor.roof !== undefined
            ? actor.roof - actor.form.height * 0.49
            : actor.site.y + (actor.site.wall ? 0 : actor.form.height * 0.55)) - pose.y,
          Math.hypot(actor.x - pose.x, actor.z - pose.z),
        )
        if (testHold.checked) {
          actor.test = 'hold'
          actor.reveal = 1
        }
        testStatus.textContent = sightings[k] + ' placed.'
        resume()
        return
      }
      testStatus.textContent = hasPreview(k)
        ? 'No live site here. Try a long dark hall or use the preview buttons above.'
        : 'No suitable site here. Try another room or longer sightline.'
      return
    }
    if (
      !options().hostile &&
      ['listener', 'watcher', 'bell', 'dark', 'wick'].includes(testKind.value)
    ) {
      testStatus.textContent = 'Enable Hostile first.'
      return
    }
    if (inMotion) {
      testStatus.textContent = 'Backrooms encounters are unavailable in Motion.'
      return
    }
    if (player.photo || cover.active || travel.active || travel.low || jump || fall || recovery) {
      testStatus.textContent = 'Leave cover, exit photo mode or finish the passage first.'
      return
    }
    const kind = testKind.value as Kind
    const range = Number(testRange.value)
    const climbing = kind === 'listener' && climbTest.checked
    const paired = kind === 'listener' && pairTest.checked
    const actor = spawnTest(
      encounters,
      pose,
      kind,
      range,
      testHold.checked,
      Number((el('listenerSize') as HTMLSelectElement).value),
      climbing,
      paired,
    )
    if (!actor) {
      testStatus.textContent = climbing
        ? 'Face a solid wall with open floor and ceiling, or try a smaller Listener.'
        : kind === 'crawler'
          ? 'Face a ceiling light at least 5 m away.'
          : 'No clear spot ahead. Face an open stretch of at least 5 m.'
      return
    }
    clearFamily()
    const d = Math.hypot(actor.x - pose.x, actor.z - pose.z)
    const y =
      kind === 'crawler'
        ? (encounters.nav.tile(actor)?.h ?? 2.4)
        : actor.roof
          ? actor.roof - actor.form.height * 0.5
          : encounters.nav.ground(actor) + actor.form.height * 0.57
    player.pitch = climbing ? 0 : Math.atan2(y - pose.y, d)
    if (actor.climb && testHold.checked)
      player.yaw = Math.atan2(pose.x - actor.climb.wall.x, pose.z - actor.climb.wall.z)
    testStatus.textContent =
      (paired ? 'Two Listeners' : specimens[kind]) + ' placed ' + d.toFixed(1) + ' m ahead.'
    resume()
  }
  function removeTest() {
    clearFamily()
    clearTest(encounters)
    cast.update(encounters)
    describeTest()
  }
  el('clearTest').onclick = removeTest
  el('lockDev').addEventListener('click', removeTest)
  const refresh = el('refresh') as HTMLDialogElement
  let fright = 0
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'F5') return
      e.preventDefault()
      if (e.repeat || document.querySelector('dialog[open]')) return
      player.releaseInput()
      holding = false
      refresh.returnValue = ''
      refresh.showModal()
      audio?.volume(0)
      if (document.pointerLockElement) document.exitPointerLock()
    },
    true,
  )
  refresh.onclose = () => {
    if (refresh.returnValue === 'yes') {
      location.reload()
      return
    }
    if (!loading && !menu.opened) {
      audio?.volume(menu.volume)
      controls.lock()
    }
    if (
      refresh.returnValue === 'no' &&
      comfortMode() === 'full' &&
      effects.scares.checked &&
      !loading &&
      !recovery &&
      !intro.active &&
      !chapters.active &&
      !travel.active &&
      !glimpse &&
      !jump &&
      !fall &&
      encounters.time >= encounters.grace &&
      jumps.start('disturbance', 'full', world.seed, false, false)
    ) {
      fright = 0.39
      audio?.startle(1)
    }
  }
  const torchUsed = () => {
    intro.hint = 0
    clicked = true
  }
  const items = new Supplies(player, resume, () => audio?.pickup(), torchUsed)
  const scare = new Scare()
  const controls = input(
    canvas,
    player,
    () =>
      items.dialog.open ||
      refresh.open ||
      menu.opened ||
      loading ||
      !!chapters.active ||
      intro.active ||
      !!fall ||
      !!recovery ||
      !!glimpse,
    () => jump !== undefined,
    open,
    resume,
    save,
    sound,
    () => {
      const wasPaused = menu.opened
      if (!wasPaused) open()
      menu.access(player, world.seed, () => {
        if (!wasPaused) resume()
      })
    },
    torchUsed,
    () => items.take(),
    () => loading || !!chapters.active || intro.active || !!fall || !!recovery || !!glimpse,
  )
  el('exitDebug').onclick = () => {
    if (!player.developer) return
    exitOn.checked = true
    reset(Number((el('seed') as HTMLInputElement).value) >>> 0, false, true)
  }
  el('replayArrival').onclick = () => {
    if (inMotion || jump || travel.active) return
    player.photo = false
    cameraTrip = undefined
    chapters.enter(level, level, undefined, true)
    resume()
  }
  el('replay').onclick = () => reset(world.seed, true)
  el('restart').onclick = () => reset(world.seed)
  el('settings').onclick = open
  const frame = () => new Promise(requestAnimationFrame)
  while (!world.ready) {
    if (!inMotion) world.update(player.x, player.z)
    if (world.error) throw Error(world.error)
    progress(18 + world.progress * 61, 'Generating rooms')
    await frame()
  }
  visibility.value = world.coverage
  view.camera.position.set(player.x, 1.7, player.z)
  lamp(world.seed, true, 0)
  progress(80, 'Compiling materials')
  await frame()
  await view.renderer.compileAsync(view.scene, view.camera)
  progress(92, 'Developing first frame')
  await frame()
  waking.value.x = intro.active ? 0 : 1
  lamp(world.seed, !intro.owned, 0)
  if (encounters.mode !== 'off') apparitions.prepare(world, encounters.nav)
  view.draw(0)
  const backend = view.renderer.backend as unknown as { device?: GPUDevice }
  if (backend.device) await backend.device.queue.onSubmittedWorkDone()
  apparitions.clear()
  await menu.benchmark(backend.device)
  progress(100, 'Ready')
  el('slow').hidden = true
  el('stage').hidden = true
  el('begin').hidden = false
  await new Promise<void>((resolve) => {
    el('begin').onclick = () => {
      // Fullscreen consumes the first gesture. The flicker answer supplies
      // a fresh gesture for pointer lock and audio, even in a restricted embed.
      if (!document.fullscreenElement && document.fullscreenEnabled) {
        void document.documentElement.requestFullscreen?.().catch(() => {})
      }
      el('begin').hidden = el('safety').hidden = true
      el('flickerChoice').hidden = false
      el(prefs.steady ? 'flickerYes' : 'flickerNo').focus()
    }
    el('flickerYes').onclick = () => start(true)
    el('flickerNo').onclick = () => start(false)
    function start(reduce: boolean) {
      try {
        localStorage.setItem('backrooms.signalWarning', '1')
      } catch {}
      const steady = el('steady') as HTMLInputElement
      steady.checked = reduce
      steady.dispatchEvent(new Event('change', { bubbles: true }))
      sound()
      controls.lock()
      if (intro.active) audio?.wake(0)
      el('loader').hidden = true
      loading = false
      last = performance.now()
      resolve()
    }
  })
  const poll = gamepad(player)
  const pacing = installPacing(view.renderer, backend.device?.queue)
  await view.renderer.setAnimationLoop((now) => {
    poll(
      now,
      menu.opened,
      !!chapters.active || !!fall || !!jump || intro.active || !!recovery || !!glimpse,
    )
    if (refresh.open || items.dialog.open) {
      pacing.due(now, true)
      last = now
      return
    }
    if (!shot && !pacing.due(now, menu.opened || refresh.open)) return
    const elapsedMs = Math.max(0, now - last)
    const dt = Math.min(0.06, elapsedMs * 0.001)
    last = now
    if (!inMotion) world.update(player.x, player.z)
    if (world.error) {
      fail(world.error)
      void view.renderer.setAnimationLoop(null)
      return
    }

    if (!world.ready && (world.coverage < 4.5 || intro.active)) return
    if (canvas.style.visibility) canvas.style.visibility = ''
    visibility.value = Math.min(world.coverage, visibility.value + dt * 23)
    hallFade.value += (Number(world.span > 0) - hallFade.value) * (1 - Math.exp(-dt * 2.4))
    let hint = ''
    const event = jumps.tick(document.hidden ? 0 : Math.min(0.3, elapsedMs * 0.001))
    if (event === 'sting' && jumps.active) audio?.sting(sting(jumps.active.seed, jumps.active.mode))
    player.sprintSeconds = encounters.mode === 'off' ? 9 : 7
    let playing = false
    if (standby.error) throw Error(standby.error)
    const here =
      site &&
      exitOn.checked &&
      !level &&
      !world.storey &&
      !jump &&
      !fall &&
      !recovery &&
      !intro.active
        ? site
        : undefined
    const range = here ? Math.hypot(here.x - player.x, here.z - player.z) : Infinity
    if (!glimpse && !inMotion) {
      if (here && range < 27) {
        if (!door) {
          door = new ExitDoor(here, world.seed)
          view.scene.add(door)
          prepareDusk(here)
        }
        door.set(0, player.torch, motion ? clock : undefined)
        daylight.value.set(here.x, here.z, 0, motion ? 2 : 1)
        const proximity = menu.opened || player.z < here.z ? Infinity : range
        if (motion) audio?.music(world.seed, proximity)
        else audio?.daylight(world.seed, proximity)
      } else if (door) removeExterior()
    }
    if (
      chapters.begin(
        pose,
        chasing(),
        !!(
          menu.opened ||
          intro.active ||
          jump ||
          fall ||
          travel.active ||
          travel.low ||
          recovery ||
          glimpse ||
          inMotion ||
          player.photo ||
          landing > 0 ||
          !world.ready ||
          grade.value.w < 0.97
        ),
      )
    ) {
      player.releaseInput()
      holding = false
      until = 0
      chapter.textContent = names[level]
      chapter.hidden = false
    }
    if (chapters.active) {
      const clip = chapters.active
      const before = clip.progress
      clock += dt
      const done = chapters.advance(dt, holding)
      const t = clip.progress
      pose = clip.sample(menu.bob)
      if (before < 0.18 && t >= 0.18 && !done) audio?.arrival(clip.scene.cue)
      audio?.update(dt, player, world.lamps, false, clock, world.solids)
      audio?.arrivalMix(t, level)
      arrivalLight.value.set(...clip.scene.light, done ? -1 : t)
      chapter.style.opacity = String(ease(t, 0.16, 0.29) * (1 - ease(t, 0.65, 0.84)))
      if (done) {
        chapter.hidden = true
        player.releaseInput()
        holding = false
        pose = clip.origin
        try {
          localStorage.setItem(chapterKey(world.seed), JSON.stringify([...chapters.seen]))
        } catch {}
      }
    } else if (glimpse && (outside || motion) && door && returnSpot) {
      const g = glimpse,
        d = g.site
      const delta = document.hidden ? 0 : Math.min(0.18, elapsedMs * 0.001)
      clock += delta
      standby.update(returnSpot.x, returnSpot.z)
      const frameDone = g.advance(delta, holding)
      const frame = motion ? assemble(g, menu.bob) : g.sample(g.time, menu.bob)
      pose = frame.pose
      grade.value.w = frame.fade
      door.set(frame.open, false, motion ? g.time : undefined)
      daylight.value.z = frame.open
      const scene = (outside ?? motion)!
      if (motion) {
        motion.set(g.time, frame.exposure)
        miniature.value = ease(g.time, 2, 5)
      } else outside!.set(g.time, frame)
      scene.visible = g.time > 0.91
      if (scene.visible) {
        if (pose.z > d.z + 0.045) view.portal(0, d.x, 1.05, d.z, 1, 0.535, 1.05, 0)
        else {
          world.layer.visible = false
          view.closePortal()
        }
      }
      if (motion) {
        const step = Math.floor(frame.walk / 0.69)
        audio?.music(world.seed, 0, g.time, 0, step > woodStep && !g.skipped)
        woodStep = step
        if (frameDone) {
          woodStep = 0
          inMotion = true
          player.finishPassage(false)
          player.releaseInput()
          player.x = start.x
          player.z = start.z
          player.pitch = pose.pitch
          player.yaw = pose.yaw
          pose.x = start.x
          pose.z = start.z
          motion.position.set(0, 0, 0)
          motion.set(23, 1)
          motion.visible = true
          door.dispose()
          door = undefined
          daylight.value.set(0, 0, 0, 0)
          glimpse = site = undefined
          holding = false
          el('discovered').textContent = String(++discovered)
          try {
            localStorage.setItem('backrooms.discovered', String(discovered))
          } catch {}
          canvas.setAttribute('aria-label', 'Motion')
        }
      } else audio?.daylight(world.seed, 0, g.time, frame.walk, frame.fade)
      if (frameDone && !motion) {
        const finish =
          (ending.value === 'always' || (ending.value === 'rare' && outsideEnds(world.seed))) &&
          !g.skipped
        creditTime += delta
        if (finish) {
          credits.hidden = false
          credits.style.opacity = String(ease(creditTime, 0, 1) * (1 - ease(creditTime, 2.6, 4)))
        }
        if (standby.ready && (!finish || creditTime >= 4)) {
          const target = returnSpot
          credits.hidden = true
          glimpse = returnSpot = site = undefined
          holding = holding && !g.skipped && !finish
          removeExterior()
          view.camera.far = 30
          view.camera.updateProjectionMatrix()
          audio?.resetBreathing(world.seed)
          el('discovered').textContent = String(++discovered)
          try {
            localStorage.setItem('backrooms.discovered', String(discovered))
          } catch {}
          recovery = {
            time: 1.44,
            target,
            swapped: false,
            outsideHold: g.held,
          }
          if (finish || g.skipped) {
            player.finishPassage(false)
            player.x = target.x
            player.z = target.z
            player.yaw = 0
            player.pitch = -0.13
            player.lean = player.roll = 0
            arrive(level)
            until = 0
            recovery = undefined
            pose = eye(player, world.seed, level)
            player.releaseInput()
            grade.value.w = 1
            if (finish) open()
          }
        }
      }
    } else if (intro.active) {
      const delta = document.hidden ? 0 : Math.min(0.25, elapsedMs * 0.001)
      clock += delta
      intro.advance(delta, holding)
      const w = wakePose(world.seed, intro.time, !menu.bob)
      pose = w
      player.eye = w.y
      player.yaw = w.yaw
      player.pitch = w.pitch
      waking.value.set(w.eyes, w.blur, 0, 0)
      audio?.update(dt, player, world.lamps, false, clock, world.solids)
      audio?.wake(intro.time)
      skip.dataset.time = intro.time.toFixed(3)
      skip.style.setProperty('--width', Math.min(100, intro.held / 0.0064) + '%')
      if (!intro.active) {
        player.releaseInput()
        player.hasTorch = intro.owned
      }
    } else if (recovery?.smile && jumps.active?.kind === 'smile') {
      const a = jumps.active
      const shake = envelope(a.time / a.length, a.mode).shake * menu.bob
      pose.yaw = player.yaw + shake * 0.068 * Math.sin(a.time * 32)
      pose.roll = shake * 0.039 * Math.sin(a.time * 48)
      standby.update(recovery.target.x, recovery.target.z)
      player.torch = false
    } else if (recovery) {
      const r = recovery
      if (r.smile) {
        r.smile = false
        r.time = 1.44
        audio?.caught()
      }
      clock += dt
      r.time += dt
      if (!r.swapped) {
        standby.update(r.target.x, r.target.z)
        const t = r.time
        grade.value.w = 1 - ease(t, 0.52, 1.42)
        if (!r.voluntary && t < 1.44) {
          waking.value.y =
            ease(t, 0, 0.58) *
            (0.76 + (prefs.steady || prefs.reduceGlitch ? 0 : 0.13 * Math.sin(t * 12)))
          pose.roll = menu.bob * 0.096 * Math.sin(19 * t)
          pose.yaw = player.yaw + 0.037 * Math.sin(t * 33)
          player.torch = !prefs.steady && !prefs.reduceGlitch && t > 0.18 && t < 0.48
        }
        if (t >= 1.44 && standby.ready) {
          if (inMotion) {
            removeExterior()
            returnSpot = undefined
            audio?.resetBreathing(world.seed)
          }
          r.swapped = true
          r.time = 0
          player.finishPassage(false)
          player.x = r.target.x
          player.z = r.target.z
          player.stamina = 1
          player.exhausted = false
          player.hasTorch = intro.owned = true
          player.battery = Math.max(player.battery, 0.51)
          player.torch = r.target.dark
          player.lean = player.roll = 0
          travel = new Traversal()
          arrive(level)
          until = 0
          grade.value.w = 1
          waking.value.set(0, 1, 0, 0)
        }
      } else {
        if (r.outsideHold !== undefined) {
          r.outsideHold = holding ? r.outsideHold + dt : 0
          if (r.outsideHold >= 0.58) r.time = 5
        }
        const w = respawnPose(world.seed ^ catches, r.time, !menu.bob)
        pose = {
          ...w,
          x: w.x - SPAWN.x + r.target.x,
          z: w.z - SPAWN.z + r.target.z,
        }
        player.yaw = w.yaw
        player.pitch = w.pitch
        waking.value.set(w.eyes, w.blur, 0, 0)
        audio?.update(dt, player, world.lamps, false, clock, world.solids)
        audio?.wake(r.time * 2.72, true)
        if (r.time >= 5) {
          player.releaseInput()
          lastTorch = player.torch
          holding = false
          recovery = undefined
        }
      }
    } else if (fall) {
      clock += dt
      const { hole, start, target } = fall
      standby.update(target.x, target.z)
      const t = (fall.time = Math.min(1.68, fall.time + dt))
      const center = ease(t, 0, 0.75)
      pose = {
        ...start,
        x: start.x + (hole.x - start.x) * center,
        z: start.z + (hole.z - start.z) * center,
        y: start.y - 4.905 * t * t,
        pitch: start.pitch + (-1.18 - start.pitch) * ease(t, 0, 1.2),
        roll: start.roll + menu.bob * 0.14 * Math.sin(t * 2),
      }
      grade.value.w = 1 - ease(t, 1.03, 1.68)
      if (t >= 1.68 && 'exit' in target) {
        deaths++
        setFatalFalls(deaths)
        el('deaths').textContent = String(deaths)
        audio?.pitImpact()
        player.torch = false
        intro.hint = 0
        recovery = { time: 1.44, target, swapped: false }
        fall = undefined
      } else if (t >= 1.68 && standby.ready && 'level' in target) {
        fall = undefined
        player.finishPassage(false)
        player.x = target.x
        player.z = target.z
        player.pitch = -0.22
        player.roll = player.lean = 0
        travel = new Traversal()
        arrive(target.level, undefined, 'drop')
        const name = floorName(target.level, world.storey)
        if (!visited.has(name)) visited.set(name, target)
        pose = eye(player, world.seed, level, world.storey)
        landing = 0.86
        if (target.level === 1) {
          impact.value.set(target.x, target.z, clock)
          audio?.splash()
        } else audio?.passage('drop')
      }
    } else if (jump !== undefined) {
      const dest = jump
      standby.update(dest.castle ? SPAWN.x : dest.x, dest.castle ? SPAWN.z : dest.z)
      grade.value.w = Math.max(0.12, grade.value.w - dt * 5)
      if (standby.ready && grade.value.w <= 0.12) {
        const target = jump.level
        jump = undefined
        player.x = dest.x
        player.z = dest.z
        player.releaseInput()
        player.yaw = dest.yaw ?? 0
        player.pitch =
          dest.pitch ??
          (dest.area === 'atrium'
            ? 0.45
            : dest.area === 'pitfield'
              ? -0.54
              : dest.area === 'shafts'
                ? -0.43
                : -0.06)
        if (dest.area === 'arcade' || dest.area === 'manila') {
          player.yaw =
            -0.53 *
            featureSide(
              floorSeed(world.seed, standby.storey),
              Math.floor(dest.x / SIZE),
              Math.floor(dest.z / SIZE),
              dest.area,
            )
        }
        player.roll = player.lean = 0
        player.finishPassage(false)
        travel = new Traversal()
        arrive(target, undefined, dest.area || player.developer ? 'debug' : undefined)
        if (dest.castle && player.developer) {
          // Use the normal return layer, without consuming the rare door.
          removeExterior()
          motion = new Motion(world.seed)
          motion.ascent.visitDeck()
          grade.value.w = miniature.value = 1
          view.closePortal()
          player.z += motion.ascent.site.offset
          motion.set(23, 1)
          view.prepareExterior(motion)
          view.scene.add(motion)
          world.layer.visible = false
          view.camera.far = 150
          view.camera.updateProjectionMatrix()
          inMotion = true
          returnSpot = exitReturn(world.seed, { ...SPAWN, i: 0, j: 0 })
          encounters.list = []
          cast.update(encounters)
          audio?.encounters([], player, false, 0)
          motion.play(0, player, encounters)
          until = 0
          canvas.setAttribute('aria-label', 'Motion')
        }
        pose = eye(player, world.seed, level, world.storey)
        if (dest.castle && motion) pose.y = player.eye + motion.ascent.height(player.x, player.z)
      }
    } else if (!menu.opened) {
      clock += dt
      const held = (key: string) => Number(player.keys.has(key))
      player.advanceLook(elapsedMs, menu.delay)
      player.look(
        (held('ArrowRight') - held('ArrowLeft')) * dt * 820,
        (held('ArrowDown') - held('ArrowUp')) * dt * 660,
      )
      if (player.photo) {
        cameraTrip ??= { ...pose }
        const pos = cameraTrip,
          distance = dt * (held('ShiftLeft') ? 5 : 1.63)
        const f = (held('KeyW') - held('KeyS')) * distance,
          strafe = (held('KeyD') - held('KeyA')) * distance
        const co = Math.cos(player.yaw),
          si = Math.sin(player.yaw)
        const x = pos.x + strafe * co - si * f * Math.cos(player.pitch)
        const z = pos.z - strafe * si - co * f * Math.cos(player.pitch)
        if (Math.hypot(x - player.x, z - player.z) < 11 && (inMotion || world.loaded(x, z))) {
          pos.x = x
          pos.z = z
        }
        pos.y = Math.max(
          pose.y - 6,
          Math.min(
            pose.y + 9,
            pos.y + distance * (held('Space') - held('KeyC')) + Math.sin(player.pitch) * f,
          ),
        )
        pos.pitch = player.pitch
        pos.yaw = player.yaw
        pos.roll = 0
      } else if (inMotion && motion && returnSpot) {
        cameraTrip = undefined
        const route = motion.ascent,
          previous = { x: player.x, z: player.z }
        const tap = player.keys.has('Space')
        const step =
          !cover.active &&
          !route.floating &&
          player.update(
            dt,
            route.mounted ? motion.plan.deck : motion.plan.floor,
            () => true,
            menu.bob,
          )
        route.update(player, previous, dt)
        player.advanceGlance(dt)
        pose = {
          x: player.cameraX,
          z: player.cameraZ,
          y: player.eye + route.height(player.x, player.z),
          yaw: player.yaw + player.rearAngle,
          pitch: player.pitch,
          roll: player.roll,
        }
        if (!route.mounted && !route.floating) {
          player.keys.delete('Space')
          if (cover.active) {
            player.stamina = Math.min(1, player.stamina + dt / 18)
            player.running = false
          }
          hint = cover.update(
            player,
            pose,
            motion.plan.floor,
            dt,
            tap,
            !!(held('KeyC') || held('ControlLeft') || held('ControlRight')),
            swing,
            (open, metal) => audio?.cover(open, metal),
          )
        }
        const hit =
          motion.play(dt, player, encounters, cover.hidden) ||
          watch(
            dt,
            cover.active,
            Math.hypot(previous.x - player.x, previous.z - player.z) > 0.00001,
          )
        const stage = hallAt(world.seed, Math.floor(player.x / 12), Math.floor(player.z / 12))
        const home = motion.plan.core.door
        audio?.music(
          world.seed,
          0,
          23 + motion.time,
          motion.night,
          step,
          motion.company.danger,
          route.reel(pose, home),
          stage ? 12 * Math.hypot(stage.w, stage.d) : 0,
        )
        clicked = false
        const leaving =
          route.mounted &&
          player.z < home.z + route.site.offset &&
          Math.abs(player.x - home.x) < 0.82 &&
          home.z + route.site.offset - player.z < 1.27 &&
          Math.cos(player.yaw) < -0.5 &&
          held('KeyW')
        if (hit || leaving) {
          if (hit) {
            el('catches').textContent = String(++catches)
            cover.reset(swing)
          }
          recovery = {
            smile: !!hit && capture(hit),
            time: hit ? 0 : 0.54,
            target: returnSpot,
            swapped: false,
            voluntary: !hit,
          }
          player.releaseInput()
        }
      } else {
        cameraTrip = undefined
        const near = travel.active
          ? pending
          : nearest(world.seed, player.x, player.z, level, 22, world.storey)
        if (near && (near.x !== pending?.x || near.z !== pending.z)) {
          hide()
          pending = near
          standby.reset(world.seed, near.to, near.storey ?? world.storey)
        } else if (!near && pending) clear()
        if (pending) standby.update(player.x, player.z)
        const px = player.x,
          pz = player.z
        const tap = player.keys.has('Space')
        if (cover.active) {
          player.wakeStrength = player.displacement = 0
          travel.step = false
          travel.sound = undefined
          travel.hint = ''
          player.running = false
          player.stamina = player.developer
            ? 1
            : Math.min(1, player.stamina + dt / (cover.locker ? 18 : 11))
        }
        const next = cover.active
          ? undefined
          : travel.update(
              player,
              dt,
              world.seed,
              level,
              world.solids.filter((b) => !b.fatal && !b.plunge),
              world.loaded,
              menu.bob,
              pending,
              standby.ready,
              world.storey,
            )
        player.keys.delete('Space')
        if (next === undefined)
          world.simulate(
            dt,
            travel.active || cover.active ? player : { x: px, z: pz },
            player,
            (kind, force, at) => audio?.propImpact(kind, force, at, player),
          )
        hint = travel.hint
        if (pending?.storey !== undefined && !travel.active) {
          const nextSection = sublevel(level, pending.storey)
          if (nextSection) {
            const approach = (player.z - pending.z) * pending.side
            if (
              pending.kind === 'stairs' &&
              (pending.returns
                ? Math.abs(player.x - pending.x - TURN.x) < 0.72 &&
                  approach > -0.89 &&
                  approach < 1.4
                : Math.abs(player.x - pending.x) < 1.35 && approach > 3.85 && approach < 6.2)
            )
              hint = (pending.offset > 0 ? 'Up to ' : 'Down to ') + nextSection.name
            if (pending.kind === 'ladder' && hint) hint += ' to ' + nextSection.name
          }
        }
        if (level === 1 && !travel.active) {
          if (travel.step && player.wakeStrength > 0.01)
            leaveWake(player.x, player.z, clock, player.wakeStrength, player.yaw)
          if (player.displacement > 0) {
            bodyWake(player.x, player.z, clock, player.displacement)
            if (!travel.step && player.displacement > player.immersion)
              audio?.slosh(player.displacement * 0.42)
          }
        }
        if (travel.sound) audio?.passage(travel.sound)
        audio?.breathe(dt, player, !travel.active)
        const surface = travel.step
          ? contact(
              world.tiles.get(at(player.x, player.z))?.surfaces ?? [],
              player.x,
              player.z,
              terrain(world.seed, level, player.x, player.z, world.storey),
              player.immersion,
              travel.low,
            )
          : undefined
        player.advanceGlance(dt, !travel.active)
        if (!travel.active && next === undefined) audio?.phone.update(world, player)
        audio?.update(dt, player, world.lamps, travel.step, clock, world.solids, surface, world)
        if (next !== undefined) arrive(next, pending)
        pose = travel.pose(player, world.seed, level, pending, world.storey)
        pose.yaw += player.rearAngle
        const hole =
          !travel.active && next === undefined
            ? world.solids.find(
                (b) =>
                  (b.fatal || b.plunge) &&
                  Math.abs(player.x - b.x) < b.w / 2 - 0.165 &&
                  Math.abs(player.z - b.z) < b.d / 2 - 0.165,
              )
            : undefined
        if (hole) {
          player.releaseInput()
          clear()
          const target =
            hole.plunge ??
            refuge(
              world,
              player,
              [...encounters.list, ...family.list].filter((e) => e.enemy),
              0x7a91 + deaths,
            )
          standby.reset(
            world.seed,
            hole.plunge?.level ?? level,
            hole.plunge?.storey ?? world.storey,
          )
          fall = { hole, target, time: 0, start: pose }
          audio?.passage('drop')
        }
        if (
          intro.walk(
            player.x,
            player.z,
            level === 0 && !world.storey && !travel.active,
            elapsedMs * 0.001,
          )
        ) {
          player.hasTorch = true
          menu.dismissWelcome()
          audio?.pickup()
        }
        if (!fall && !travel.active && next === undefined && landing <= 0) {
          const crouch = !!(held('KeyC') || held('ControlLeft') || held('ControlRight'))
          const still = !(held('KeyW') || held('KeyA') || held('KeyS') || held('KeyD'))
          const sprint = !!(
            !still &&
            !crouch &&
            !player.exhausted &&
            (held('ShiftLeft') || held('ShiftRight'))
          )
          if (
            !cover.active &&
            !travel.low &&
            !hint &&
            audio?.phone.reachable(player, world.solids)
          ) {
            if (tap) audio.phone.answer()
            hint = tap ? '' : 'Space  /  Answer telephone'
          } else if (!travel.low && !hint)
            hint = cover.update(
              player,
              pose,
              world.solids,
              dt,
              tap,
              crouch,
              swing,
              (open, metal) => {
                audio?.cover(open, metal)
                if (metal) clicked = true
              },
            )
          const corner =
            !cover.active &&
            still &&
            !hint &&
            encounters.mode !== 'off' &&
            shelter(player, world.solids, encounters.nav.light(player))?.kind === 'corner'
          const hidden = cover.hidden || (!!corner && crouch && !player.torch)
          if (corner)
            hint = hidden
              ? 'Hidden  /  Release C to leave'
              : player.torch
                ? 'Turn off flashlight to hide'
                : 'Hold C to hide'
          if (encounters.mode !== 'off') {
            const caught =
              encounters.update(
                {
                  x: player.x,
                  z: player.z,
                  camera: pose,
                  eye: pose.y,
                  yaw: pose.yaw,
                  pitch: pose.pitch,
                  half: Math.atan(Math.tan((view.camera.fov * Math.PI) / 360) * view.camera.aspect),
                  torch: player.torch,
                  moving: !cover.active && Math.hypot(player.x - px, player.z - pz) > 0.00001,
                  crouch: crouch || cover.active,
                  step: travel.step,
                  sprint,
                  hidden,
                  locker: family.list.some((e) => e.inspectTime > 0) ? undefined : cover.locker,
                  click: clicked || player.torch !== lastTorch,
                },
                dt,
              ) ||
              watch(
                dt,
                hidden || cover.active || travel.low,
                Math.hypot(player.x - px, player.z - pz) > 0.00001,
              )
            clicked = false
            lastTorch = player.torch
            playing = !caught
            const safe =
              !caught &&
              !hidden &&
              !cover.active &&
              (!pending || Math.hypot(pending.x - player.x, pending.z - player.z) > 7) &&
              !hole &&
              !travel.low &&
              encounters.time > encounters.grace + 2 &&
              !encounters.warning &&
              !family.list.some((e) => e.enemy && e.state === 'chase') &&
              intro.dip <= 0
            const hit = tension.update(
              dt,
              player,
              encounters.list,
              mark(world.seed, level, world.storey, player),
              safe,
              !prefs.steady && effects.scares.checked && (!jumps.remaining || tension.elapsed >= 0),
              effects.distort.checked,
              false, // Signal glitches now belong exclusively to the entity director.
            )
            const fallen = propEvents.update(
              dt,
              world,
              pose,
              encounters.nav,
              effects.scares.checked &&
                !prefs.steady &&
                !caught &&
                !hidden &&
                !cover.active &&
                !travel.low &&
                !encounters.warning &&
                !chasing() &&
                tension.elapsed < 0 &&
                !audio?.phone.active &&
                intro.dip <= 0 &&
                !encounters.list.some(
                  (e) => e.enemy && Math.hypot(player.x - e.x, player.z - e.z) < 13,
                ),
            )
            if (fallen) caption(fallen === 'carton' ? 'A box tumbles down' : 'A chair tips over')
            audio?.encounters(
              encounters.list,
              player,
              travel.step,
              tension.hush ? 0.5 : encounters.warning,
            )
            if (level === 1)
              for (const actor of encounters.list) {
                if (actor.splash) {
                  bodyWake(actor.x, actor.z, clock, 1.9)
                  actor.splash = false
                }
              }
            if (hit && jumps.start('disturbance', comfortMode(), world.seed, false, false)) {
              const event = scare.event(level, tension.variation)
              if (comfortMode() === 'reduced') audio?.sting(sting(world.seed, 'reduced'))
              else if (comfortMode() === 'full') {
                if (event) audio?.surprise(event, tension.side)
                else audio?.startle(tension.side)
              }
            }
            if (caught) {
              catches++
              el('catches').textContent = String(catches)
              const target = refuge(
                world,
                player,
                [...encounters.list, ...family.list].filter((e) => e.enemy),
                catches,
              )
              recovery = { time: 0, target, swapped: false, smile: capture(caught) }
              clear()
              standby.reset(world.seed, level, world.storey)
              player.releaseInput()
              cover.reset(swing)
              intro.hint = 0
            }
          }
        }
        if (intro.dip > 0) {
          const dip = ease(0.81 - intro.dip, 0, 0.34) * ease(intro.dip, 0, 0.47)
          pose.y -= dip * (menu.bob ? 0.28 : 0.075)
          pose.pitch -= dip * Math.min(0.665, Math.max(0, pose.pitch + 1.48)) * (menu.bob ? 1 : 0.3)
          pose.roll += 0.043 * dip * menu.bob
        }
        if (
          pending &&
          standby.ready &&
          pending.kind !== 'lift' &&
          (pending.kind !== 'wall' || Math.hypot(player.x - pending.x, player.z - pending.z) < 0.94)
        )
          display(pending)
        else hide()
        pulse = Math.max(0, pulse - dt)
        grade.value.w =
          pulse > 0 && !prefs.steady && !prefs.reduceGlitch
            ? 1 - 0.3 * Math.abs(Math.sin(pulse * 7))
            : Math.min(1, grade.value.w + dt * 4)
      }
    }
    if (
      here &&
      !cover.active &&
      !chapters.active &&
      door &&
      (outside || motion) &&
      !glimpse &&
      !menu.opened &&
      !travel.active &&
      !player.photo &&
      !recovery &&
      !fall &&
      !jump &&
      player.keys.has('KeyW') &&
      Math.abs(player.rearAngle) < 0.01 &&
      entering(here, pose)
    ) {
      clear()
      creditTime = 0
      glimpse = new Glimpse(here, pose, world.seed)
      returnSpot = exitReturn(world.seed, here)
      view.camera.far = 150
      view.camera.updateProjectionMatrix()
      player.releaseInput()
      player.torch = lastTorch = clicked = false
      encounters.list = []
      cast.update(encounters)
      audio?.encounters([], player, false, 0)
      playing = false
      holding = false
      until = 0
      intro.hint = intro.dip = 0
      pickup.hidden = true

      menu.dismissWelcome()
      standby.update(returnSpot.x, returnSpot.z)
      last = performance.now()
    }
    if (landing > 0) {
      landing = Math.max(0, landing - dt)
      const submersion = ease(landing, 0, 0.86)
      pose.y -= (pose.y - (level === 1 ? 0.235 : 0.91)) * submersion
      waking.value.y = 0.65 * submersion
    }
    if (
      audio?.phone.active &&
      (inMotion || travel.active || jump || recovery || fall || glimpse || chapters.active)
    )
      audio.phone.reset()
    if (player.developer && !intro.active) player.hasTorch = intro.owned = true
    skip.hidden = !intro.active
    if (intro.active) skip.querySelector('kbd')!.textContent = label(binds.physical('Space'))
    if (intro.hint > 0 && intro.dip <= 0.47 && !menu.opened && !player.photo) {
      pickup.hidden = false
      pickup.style.opacity = '1'
    } else pickup.style.opacity = '0'
    lamp(
      world.seed,
      !glimpse && (!intro.owned || intro.dip > 0.47) && level === 0 && !world.storey,
      clock,
      ease(0.81 - intro.dip, 0.08, 0.34) * (intro.dip > 0 ? 1 : 0),
    )
    el('arrival').hidden = until <= clock
    if (!intro.active && !recovery && (player.photo || fall || jump))
      audio?.breathe(dt, player, false)
    if (!playing) {
      tension.clear()
      if (!intro.active && !recovery) audio?.releaseHush()
    }
    disturbance.value.set(
      tension.bend,
      scare.event(level, tension.variation) ? 0 : tension.side * tension.image,
      tension.elapsed,
      tension.variation,
    )
    if (fright > 0) {
      fright = Math.max(0, fright - dt)
      disturbance.value.set(0.22, Math.min(1, fright * 6), 0.73 - fright, 17)
    }
    if (comfortMode() === 'off') disturbance.value.y = 0
    if (comfortMode() === 'reduced') {
      disturbance.value.y *= 0.31
      if (tension.elapsed > 0.53) tension.elapsed = -1
    }
    scare.show(
      level,
      tension,
      playing && comfortMode() === 'full' && effects.scares.checked && !player.photo,
    )
    engulf.draw(jumps.active)
    if (cover.locker && family.list.some((e) => e.inspectTime > 0))
      hint = 'Latch moving  /  Space to escape'
    items.update(
      world,
      !inMotion && !glimpse && !intro.active,
      !loading &&
        !intro.active &&
        !jump &&
        !fall &&
        !recovery &&
        !glimpse &&
        !chapters.active &&
        !player.photo &&
        !menu.opened &&
        !cover.active &&
        !travel.active,
    )
    if (prefs.steady) disturbance.value.set(0, 0, 0, 0)
    const cam = view.camera
    const point = player.photo && cameraTrip ? cameraTrip : pose

    stomp *= Math.exp(-dt * 13)
    cam.position.set(point.x, point.y + stomp * Math.sin(clock * 54), point.z)
    cam.rotation.set(point.pitch, point.yaw, point.roll, 'YXZ')
    view.photo = player.photo
    if (player.torch) cam.getWorldDirection(torch.value)
    else torch.value.set(0, 0, 0)
    shutter.value = travel.shutter
    if (shot && menu.printScale) view.resize(menu.printScale)
    if (encounters.mode !== 'off') cast.update(encounters)
    if (recovery || glimpse || fall || jump || chapters.active) {
      if (family.list.length) clearFamily()
    } else if (encounters.mode !== 'off') {
      apparitions.draw(
        family,
        world,
        inMotion ? motion : undefined,
        field().nav,
        effects.glitches.checked && !prefs.steady && !player.photo && !menu.opened,
        effects.reduced.checked,
      )
    }
    audio?.simplify(view.quality === 5)
    view.draw(clock, player)
    frames++
    if (now - from >= 500) {
      fps = Math.round((1000 * frames) / (now - from))
      if (!menu.opened && view.adaptive && !shot && from)
        menu.adapt(performanceSample(fps, pacing.limit))
      frames = 0
      from = now
    }
    if (!intro.active)
      menu.hud(
        player,
        fps,
        hint.replace(/\b(Space|W|S|C|F)\b/g, (k) =>
          label(binds.physical(k === 'Space' ? k : 'Key' + k)),
        ),
        !!document.pointerLockElement,
        controls.state.drag,
      )
    if (recovery || glimpse || chapters.active) el('hud').hidden = true
    if (
      intro.hint > 0 ||
      intro.dip > 0 ||
      !pickup.hidden ||
      (items.canTake && hint.includes('Space'))
    )
      el('hint').hidden = true
    if (shot) {
      shot = false
      const name = 'backrooms-' + world.seed + '-' + level + '-' + Date.now() + '.png'
      canvas.toBlob((blob) => {
        if (!blob) return
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = name
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 5000)
      }, 'image/png')
      if (menu.printScale) view.resize()
    }
  })
}
init().catch(fail)
