import { cleaningSet } from './custodial'
import { findHall } from './halls/layout'
import { well } from '../water/layout'
import { markerSupply, supply } from '../player/supplies'
import { passageAt, wing } from './routes'
import { stationAt } from './emergency'
import { room } from './room'
import { objects, oddityRoll } from './misplaced'
import { roomSet, setCode } from './remnants'
import { officePlan } from './office'
import { hash, SIZE, type Room, type Level } from './types'
import { resolve } from '../player/player'

export const exhibits = {
  archiveDesk: ['Executive desk', 7],
  conferenceTable: ['Boardroom', 7],
  suiteDoor: ['Room 101', 8],
  decoSconce: ['Brass sconce', 8],
  streetlight: ['Street lighting', 10],
  shopEntry: ['Shop entrance', 10],
  dinerStool: ['Snack counter', 9],
  boundVolume: ['Library stacks', 8],
  linenCart: ['Janitorial cart', 0],
  wringer: ['Mop & wringer', 0],
  wetSign: ['Wet floor sign', 0],
  pedalBin: ['Pedal bin', 0],
  fireBottle: ['Fire extinguisher', 0],
  hoseReel: ['Hose cabinet', 3],
  alarmBox: ['Alarm station', 7],
  bulkheadLamp: ['Caged red light', 0],
  redLantern: ['Blackout lantern', 0],
  ceilingPanel: ['Fluorescent panel', 0],
  deadPanel: ['Unlit panel', 0],
  supplyVent: ['Ceiling diffuser', 0],
  returnVent: ['Return grille', 0],
  stripLight: ['Garage strip light', 3],
  twinLight: ['Twin fluorescent', 7],
  elevator: ['Elevator doors', 0],
  callButton: ['Call button', 0],
  cabin: ['Elevator cabin', 0],
  destinationPanel: ['Destination panel', 0],
  television: ['Portable CRT', 0],
  consoleTV: ['Console TV', 0, 'lounge'],
  deckRail: ['Pool ladder', 1],
  poolTread: ['Submerged steps', 1],
  poolLight: ['Underwater light', 1],
  poolGrate: ['Drain grate', 1],
  bathBottle: ['Lost bottle', 1],
  soapCase: ['Soap case', 1],
  poolKeys: ['Dropped keys', 1],
  tiledArch: ['Tiled arcade', 1],
  skylight: ['Pool skylight', 1],
  diveHood: ['Swim passage', 1],
  diveFrame: ['Tunnel entrance', 1],
  airBell: ['Air pocket', 1],
  cubicle: ['Cubicle desk', 2],
  typing: ['Typing desk', 7],
  telephone: ['Desk phone', 0],
  marker: ['Permanent marker', 0],
  dryBoard: ['Writing board', 7],
  battery: ['9V battery', 0],
  almond: ['Almond water', 0],
  chair: ['Little chair', 0],
  clock: ['Grandfather clock', 0],
  clockFace: ['Clock dial', 0],
  boots: ['Rubber boots', 0],
  bucket: ['Metal bucket', 0],
  birdhouse: ['Birdhouse', 0],
  crates: ['Shipping crates', 4],
  parcels: ['Stacked boxes', 0, 'lounge'],
  play: ['Play towers', 0, 'play'],
  bridge: ['Tunnel bridge', 0, 'play'],
  crawlTube: ['Crawl tube', 0, 'play'],
  playSlide: ['Play slide', 0, 'play'],
  party: ['Party room', 0, 'party'],
  cake: ['Birthday cake', 0, 'party'],
  market: ['Empty market', 0, 'market'],
  shelving: ['Market shelving', 0, 'market'],
  priceRail: ['Shelf tickets', 0, 'market'],
  cart: ['Basket cart', 0, 'market'],
  till: ['Checkout', 0, 'market'],
  lounge: ['TV lounge', 0, 'lounge'],
  mirror: ['Wall mirror', 0, 'lounge'],
  silver: ['Mirror panels', 2, 'waiting'],
  sofa: ['Lounge sofa', 0, 'lounge'],
  loveseat: ['Waiting sofa', 2, 'waiting'],
  register: ['Cash register', 0, 'market'],
  lamp: ['Floor lamp', 0, 'lounge'],
  coveredSettee: ['Covered settee', 0, 'lounge'],
  shroud: ['Covered armchair', 0, 'storage'],
  coveredPress: ['Covered linen press', 0, 'storage'],
  coveredDesk: ['Covered writing desk', 0, 'storage'],
  storage: ['Storage locker', 0, 'storage'],
  lockerAisle: ['Opposite lockers', 0, 'storage'],
  truck: ['Hand truck', 0, 'storage'],
  truckWheel: ['Truck wheel', 0, 'storage'],
  waiting: ['Waiting room', 2, 'waiting'],
  waitingWindow: ['Window frames', 2, 'waiting'],
  machinePlug: ['Appliance plug', 2, 'waiting'],
  junctionBox: ['Wall conduit', 3],
  cableSpan: ['Ceiling cables', 3],
  vending: ['Soda machine', 2, 'waiting'],
  cooler: ['Water cooler', 2, 'waiting'],
  cone: ['Traffic cone', 3],
  bollard: ['Bollards', 3],
  charger: ['Charging station', 3],
  island: ['Charging island', 3],
  barrier: ['Blue Deck barrier', 3],
  tunnel: ['Road tunnel', 4, 'tunnel'],
  intercom: ['Intercom', 4, 'tunnel'],
  plant: ['Plant room', 5, 'plant'],
  valve: ['Valve & gauge', 5, 'plant'],
  dial: ['Pressure gauge', 5, 'plant'],
  headers: ['Supply pipes', 5, 'plant'],
  steam: ['Steam valve', 5],
  tanks: ['Tank gauges', 5],
  cabinet: ['Switchboard', 6],
  meter: ['Analog meter', 6],
  breakers: ['Circuit breakers', 6],
  transformer: ['Transformer', 6],
  wallSwitch: ['Wall switch', 0],
  outlet: ['Wall outlet', 0],
  terminal: ['CRT desks', 7],
  chairs: ['Visitor chairs', 7],
  records: ['Filing cabinets', 7],
  hotel: ['Luggage cart', 8],
  reception: ['Hotel desk', 8],
  serviceBell: ['Service bell', 8],
  case: ['Loose suitcase', 0],
  luggage: ['Cart suitcase', 8],
  door: ['Open door', 0],
  doorHandle: ['Brass lockset', 0],
  doorHinge: ['Door hinges', 0],
  blindDoor: ['Swinging door', 0],
  passageDoor: ['Passage door', 0],
  writing: ['Wall writing', 0],
  print: ['Wall stains', 0],
} as const
export type Exhibit = keyof typeof exhibits
const plans = {
  typing: 'typing',
  terminal: 'typing',
  chairs: 'waiting',
  records: 'records',
} as const

type ExhibitView = { x: number; z: number; yaw: number; pitch: number; diveY?: number }
function view(
  r: Room,
  key: Exhibit,
  seed: number,
  taken?: ReadonlySet<string>,
): ExhibitView | undefined {
  const baseX = r.x * SIZE,
    baseZ = r.z * SIZE
  const at = (x: number, z: number, yaw = 0, pitch = -0.14) => ({
    x: x + baseX,
    z: z + baseZ,
    yaw,
    pitch,
  })
  function face(x: number, z: number, yaw: number, d: number, y: number) {
    return {
      x: x + d * Math.sin(yaw),
      z: z + d * Math.cos(yaw),
      yaw,
      pitch: Math.atan2(y - 1.7, d),
    }
  }
  switch (key) {
    case 'boundVolume':
    case 'archiveDesk':
    case 'conferenceTable':
    case 'suiteDoor':
    case 'decoSconce':
    case 'streetlight':
    case 'shopEntry':
    case 'dinerStool': {
      const b = r.boxes.find(
        (o) => o.profile === key && (key !== 'boundVolume' || (o.y > 1.2 && o.y < 1.85)),
      )
      if (!b) return
      if (key === 'conferenceTable') return face(b.x, b.z, b.a + 1.57, 2.52, 1)
      if (key === 'boundVolume') return face(b.x, b.z, b.a + 0.25, 1.1, 1.58)
      if (key === 'dinerStool') return face(b.x, b.z, b.a + Math.PI + 0.43, 1.95, 0.75)
      if (key === 'streetlight') return face(b.x, b.z, b.a + (b.a > 0 ? -0.9 : 0.9), 3.91, 4.1)
      return face(
        b.x,
        b.z,
        b.a + 0.18,
        key === 'decoSconce' ? 1.45 : 2.24,
        b.y + (key === 'archiveDesk' ? 0.56 : 0),
      )
    }
    case 'linenCart':
    case 'wringer':
    case 'wetSign':
    case 'pedalBin': {
      const b = r.boxes.find((o) => o.profile === key)
      if (!b) return
      const d = key === 'linenCart' ? 1.54 : key === 'wringer' ? 1.31 : 1.05
      return face(b.x, b.z, b.a + (b.x - baseX < 6 ? 0.21 : -0.21), d, b.y + 0.035)
    }
    case 'fireBottle':
    case 'hoseReel':
    case 'alarmBox':
    case 'bulkheadLamp':
    case 'redLantern': {
      const b = r.boxes.find((o) => o.profile === key)
      if (!b) return
      if (key === 'redLantern') return face(b.x, b.z, Math.PI - 0.38, 1.34, b.y)
      const distance = key === 'hoseReel' || key === 'alarmBox' ? 1.16 : 0.85
      return face(b.x, b.z, b.a + 0.22, distance, b.y)
    }
    case 'ceilingPanel':
    case 'deadPanel':
    case 'supplyVent':
    case 'returnVent':
    case 'stripLight':
    case 'twinLight': {
      const profile = key === 'deadPanel' ? 'ceilingPanel' : key
      for (const b of r.boxes) {
        if (b.profile !== profile || (key === 'deadPanel' && b.y > 3.9)) continue
        if (key !== 'supplyVent' && key !== 'returnVent') {
          const lit = r.lamps.some((l) => l.power && Math.hypot(l.x - b.x, l.z - b.z) < 0.11)
          if (lit === (key === 'deadPanel')) continue
        }
        const distance = Math.max(0.71, (b.y - 1.7) * 0.62)
        for (const yaw of [0.22, Math.PI + 0.22, -1.3, 1.3]) {
          const p = face(b.x, b.z, b.a + yaw, distance, b.y)
          if (Math.abs(p.x - baseX - 6) > 5.55 || Math.abs(p.z - baseZ - 6) > 5.55) continue
          if (r.solids.some((s) => resolve({ ...p }, s, 0.36))) continue
          // A clear standing spot can still put a column between the lens and camera.
          const blocked = r.solids.some((s) => {
            if (s.h !== undefined && s.h < 1.65) return false
            for (let step = 1; step <= 6; step++) {
              const t = step / 6
              if (resolve({ x: p.x + (b.x - p.x) * t, z: p.z + (b.z - p.z) * t }, s, 0.34))
                return true
            }
            return false
          })
          if (!blocked) return p
        }
      }
      return
    }
    case 'elevator':
      return at(3, 10.92, 0, -0.21)
    case 'cabin':
      return at(3, 7.97, 0, -0.19)
    case 'callButton':
    case 'destinationPanel': {
      const outside = key === 'callButton'
      const panel = r.boxes.find((b) => b.profile === 'liftPanel' && b.z > baseZ + 8 === outside)
      if (panel)
        return face(panel.x, panel.z, outside ? -0.23 : -0.4, outside ? 0.87 : 1.03, panel.y)
      return
    }
    case 'tiledArch':
      if (r.boxes.some((b) => b.profile === 'archTiles')) return at(6, 10.99, 0, 0.18)
      return
    case 'skylight': {
      const roof = r.boxes.find((b) => b.profile === 'roofGlass' && b.d > 4)
      if (roof) return at(6, 10.65, Math.atan2(baseX + 6 - roof.x, 4.65), 0.77)
      return
    }
    case 'diveHood':
    case 'diveFrame':
    case 'airBell': {
      const hood = r.boxes.find((b) => b.profile === 'diveHood')
      if (!hood) return
      const bed = hood.y - hood.h / 2 - 2.12
      if (key === 'airBell') return { ...at(6.19, 7.65, 0.11, 0.65), diveY: bed + 0.78 }
      if (key === 'diveFrame')
        return { ...at(5.68, 1.68, -Math.PI + 0.09, -0.04), diveY: bed + 1.04 }
      return { ...at(9.45, 10.01, 0.67, -0.53), diveY: bed + 4.74 }
    }
    case 'deckRail': {
      // Stand on the shallow ledge beside the ladder.
      return at(4.48, 0.69, 1.85, -0.62)
    }
    case 'poolTread':
    case 'poolLight':
    case 'poolGrate':
    case 'bathBottle':
    case 'soapCase':
    case 'poolKeys': {
      const b = r.boxes.find((o) => o.profile === key && (key !== 'poolGrate' || o.w === 1))
      if (!b) return
      const dive = (yaw: number, distance: number, rise: number, offset = 0) => ({
        x: b.x + distance * Math.sin(yaw) + offset,
        z: b.z + distance * Math.cos(yaw),
        yaw,
        pitch: Math.atan2(-rise, distance),
        diveY: b.y + rise,
      })
      if (key === 'poolTread') return dive(0.51, 1.54, -0.28)
      if (key === 'poolLight') return dive(b.a - 0.31, 1.19, 0.12)
      if (key === 'poolGrate') return dive(-0.38, 1.11, 1.04)
      // Keep small reflective items outside the centre of the flashlight beam.
      if (key === 'poolKeys') return dive(0.08, 0.47, 0.33, 0.157)
      return dive(0.14, 0.56, 0.34, 0.095)
    }
    case 'dryBoard': {
      const b = r.boxes.find((o) => o.profile === 'dryBoard')
      return b && face(b.x, b.z, b.a, 1.42, b.y)
    }
    case 'marker': {
      const item = markerSupply(seed, r)
      if (item)
        return face(item.x, item.z, ((item.z * 17) % (2 * Math.PI)) + 0.22, 0.56, item.y + 0.05)
      return
    }
    case 'battery':
    case 'almond': {
      const item = supply(seed, r)
      if (!item || item.kind !== (key === 'battery' ? 0 : 1) || taken?.has(item.id)) return
      return face(item.x, item.z, ((item.z * 17) % (2 * Math.PI)) + 0.24, 0.78, item.y + 0.09)
    }
    case 'consoleTV': {
      const b = r.boxes.find((o) => o.profile === 'tubeTV' && o.mobile === undefined)
      return b && face(b.x, b.z, b.a + 0.25, 2.04, 1.13)
    }
    case 'boots': {
      const pair = r.loose?.filter((p) => p.kind === 'boot')
      if (pair?.length !== 2) return
      return face((pair[0].x + pair[1].x) / 2, pair[0].z, 0.54, 1.06, 0.16)
    }
    case 'clockFace':
    case 'clock':
    case 'birdhouse':
    case 'bucket': {
      const prop = r.loose?.find((p) => p.kind === (key === 'clockFace' ? 'clock' : key))
      if (!prop) return
      if (key === 'clockFace') return face(prop.x, prop.z, 0.17, 0.87, 1.57)
      if (key === 'clock') return face(prop.x, prop.z, 0.29, 2.31, 0.99)
      if (key === 'birdhouse') return face(prop.x, prop.z, -0.48, 1.14, 1.32)
      return face(prop.x, prop.z, 0.81, 1.08, 0.25)
    }
    case 'television':
    case 'telephone':
    case 'case':
    case 'chair': {
      const prop = r.loose?.find((p) => p.kind === key)
      if (!prop) return
      if (key === 'case') return face(prop.x, prop.z, 0.22, 1.09, 0.29)
      if (key === 'television') return face(prop.x, prop.z, 0.27, 1.47, 0.45)
      return key === 'telephone'
        ? face(prop.x, prop.z, 0.29, 0.87, 1.26)
        : face(prop.x, prop.z, 0.12, 2.75, 0.36)
    }
    case 'crates': {
      // Flood debris can include a single, smaller crate.
      const row = r.loose?.filter((o) => o.kind === 'crate' && o.dimensions?.[0] === 1.37)
      if (row?.length !== 3) return
      return face(row[2].x, row[2].z, -1.06, 2.42, 0.54)
    }
    case 'parcels':
      return at(8.35, 8.56, -0.15, -0.46)
    case 'crawlTube':
      return r.h >= 3.34 ? at(6.23, 5.65, 0.12, 0.41) : undefined
    case 'playSlide': {
      const slide = r.boxes.find((b) => b.profile === 'slide')
      if (!slide) return
      return face(slide.x, slide.z, Math.sign(baseX + 6 - slide.x) * 0.71, 2.64, slide.h * 0.58)
    }
    case 'play':
    case 'bridge':
      return (key === 'bridge') === r.h >= 3.34 ? at(6, 10.9) : undefined
    case 'cake':
      return at(8.43, 9.36, 0, -0.52)
    case 'mirror':
    case 'silver':
      return at(3.53, 4.64, 0, -0.04)
    case 'sofa':
      return at(4.08, 5.12, 0.25, -0.495)
    case 'loveseat':
      return at(3.1, 8.95, -0.2, -0.53)
    case 'register':
      return at(4.81, 10.16, 0.3, -0.365)
    case 'lamp':
      return at(3.01, 4.86, 0.506, -0.36)
    case 'shroud':
    case 'coveredSettee':
    case 'coveredDesk':
    case 'coveredPress': {
      const b = r.boxes.find((o) => o.profile === key)
      if (!b) return
      if (key === 'coveredDesk') return face(b.x, b.z, -0.35, 2.25, b.h * 0.53)
      return face(
        b.x,
        b.z,
        b.a + (key === 'shroud' ? 0.28 : -0.32),
        key === 'shroud' ? 1.91 : 2.23,
        b.h * 0.53,
      )
    }
    case 'storage':
    case 'lockerAisle': {
      const b = r.solids.find((q) => q.bank?.double && q.a === 0)
      if (!b) return
      const side = key === 'storage' ? -1 : 1
      return face(b.x + (side * b.w) / 2, b.z + b.d / 4, (side * Math.PI) / 2, 1.06, 1.26)
    }
    case 'truck':
    case 'truckWheel': {
      const frame = r.boxes.find((b) => b.profile === 'handTruck')
      if (!frame || !r.loose?.some((p) => p.kind === 'carton' && p.y > 0.3)) return
      return key === 'truck'
        ? face(frame.x, frame.z, -0.67, 1.66, 0.69)
        : face(frame.x - 0.252, frame.z - 0.11, -2.04, 0.96, 0.22)
    }
    case 'shelving':
      return at(6.53, 7.53, 1.01, -0.34)
    case 'priceRail': {
      const label = r.boxes.find(
        (b) =>
          b.profile === 'shelfTicket' &&
          b.x > baseX + 4.9 &&
          b.x < baseX + 5 &&
          b.y > 1.24 &&
          b.y < 1.6,
      )
      if (label) return face(label.x, label.z, 1.02, 1.12, label.y - 0.19)
      return
    }
    case 'cart':
      return at(6.09, 10.37, -0.85, -0.57)
    case 'till':
      return at(5.9, 10.34, 0.622, -0.355)
    case 'waitingWindow':
      return at(4.88, 4.19, 0.42, -0.1)
    case 'machinePlug':
    case 'junctionBox': {
      const b = r.boxes.find((o) => o.profile === key)
      if (!b) return
      return key === 'machinePlug'
        ? face(b.x + 0.065, b.z, Math.PI + 0.77, 0.96, 0.48)
        : face(b.x, b.z, 0.29, 1.48, 1.94)
    }
    case 'cableSpan':
      if (r.boxes.some((b) => b.profile === key)) return at(6.45, 1.94, 1.69, 0.51)
      return
    case 'vending': {
      const b = r.boxes.find((q) => q.profile === 'sodaMachine')
      return b && face(b.x, b.z, b.a - 0.28, 2.07, 1.02)
    }
    case 'cooler':
      return at(7.53, 6.005, 0.357, -0.635)
    case 'cone':
    case 'bollard': {
      const b = r.boxes.find((o) => o.profile === key && o.z - baseZ < 0.5)
      if (!b) return
      return key === 'cone'
        ? face(b.x, b.z, 0.24, 1.22, 0.38)
        : face(b.x + 0.46, b.z, 0.37, 1.88, 0.55)
    }
    case 'charger':
    case 'island': {
      const unit = r.boxes.find((b) => b.profile === 'charger')
      if (!unit) return
      return key === 'charger'
        ? face(unit.x, unit.z, unit.a - 0.31, 1.63, 1.39)
        : face(unit.x, unit.z, unit.a + 0.53, 3.98, 1.07)
    }
    case 'barrier': {
      const box = r.boxes.find((b) => b.profile === 'gateMotor')
      if (!box) return
      return face(box.x + 0.59 * Math.cos(box.a), box.z, box.a - 0.37, 2.63, 0.68)
    }
    case 'cabinet':
    case 'meter':
    case 'breakers': {
      const panel = r.boxes.find((b) => b.profile === 'switchboard')
      if (!panel) return
      if (key === 'cabinet') return face(panel.x, panel.z, panel.a + 0.23, 2.49, 1.07)
      const instrument = r.boxes.find(
        (b) =>
          b.z > panel.z &&
          b.z - panel.z < 0.8 &&
          b.a === panel.a &&
          (key === 'meter'
            ? b.profile === 'ammeter'
            : b.profile === 'breakers' || b.profile === 'breakerTrip'),
      )
      return (
        instrument &&
        face(
          instrument.x,
          instrument.z,
          panel.a + 0.32,
          key === 'meter' ? 0.86 : 0.87,
          instrument.y,
        )
      )
    }
    case 'transformer': {
      const unit = r.boxes.find((b) => b.profile === 'transformer' && b.z - baseZ < 6)
      return unit && face(unit.x + 0.714, unit.z, 0.31, 3.58, 1.39)
    }
    case 'wallSwitch':
    case 'outlet': {
      const plate = r.boxes.find((b) => b.profile === key && b.z - baseZ < 0.3)
      if (!plate) return
      return key === 'outlet'
        ? face(plate.x, plate.z, -0.16, 0.86, plate.y)
        : face(plate.x - 0.188, plate.z, 0.31, 0.55, plate.y + 0.124)
    }
    case 'tanks': {
      const dial = r.boxes.find((b) => b.profile === 'gaugeCase' && b.w === 0.274)
      return dial && face(dial.x, dial.z, 0.25, 1.63, 1.32)
    }
    case 'steam': {
      const stem = r.boxes.find((b) => b.profile === 'steamStem' && b.a < 0)
      return stem && face(stem.x, stem.z, stem.a + 0.51, 1.07, stem.y)
    }
    case 'headers':
      return at(5.21, 3.18, 1.27, Math.atan2(r.h - 2.36, 2.19))
    case 'dial': {
      const dial = r.boxes.find((b) => b.profile === 'gaugeCase')
      return dial && face(dial.x, dial.z, 0.19, 0.731, dial.y)
    }
    case 'valve':
      return at(3.54, 7.24, 0.34, -0.31)
    case 'tunnel':
      return at(6, 10.9, 0, 0.21)
    case 'intercom': {
      const b = r.solids.find((s) => s.prop && s.h === 1.74)
      return b && face(b.x, b.z, 1.34, 1.08, 1.376)
    }
    case 'door':
    case 'doorHandle': {
      const b = r.boxes.find((o) => o.profile === 'woodLeaf' && o.w === 1.133 && Math.abs(o.a) > 1)
      if (!b) return
      const yaw = b.a + Math.PI
      if (key === 'door') return face(b.x, b.z, yaw - 0.52, 1.87, 1.08)
      return face(b.x + 0.475 * Math.cos(b.a), b.z - 0.475 * Math.sin(b.a), yaw - 0.57, 0.87, 0.91)
    }
    case 'blindDoor':
    case 'doorHinge': {
      const b = r.boxes.find((o) => o.profile === 'woodLeaf' && o.hinge !== undefined)
      if (!b) return
      if (key === 'doorHinge') return face(b.x - 0.46, b.z + 0.024, 0.34, 0.62, 1.11)
      return face(b.x, b.z, 0.17, 1.83, 1.06)
    }
    case 'passageDoor':
      if (r.boxes.some((b) => b.profile === 'woodLeaf' && b.d > 1.3)) return at(3, 7.94, 0, -0.27)
      return
    case 'writing':
    case 'print': {
      const b = r.boxes.find(
        (o) => o.print && o.w > o.d && (key === 'writing' ? o.print.layer < 6 : o.print.layer >= 6),
      )
      return b && face(b.x, b.z, 0, 2.1, b.print!.y)
    }
    case 'hotel':
    case 'luggage': {
      const cart = r.boxes.find((b) => b.profile === 'bellCart')
      if (!cart) return
      return key === 'hotel'
        ? face(cart.x, cart.z, cart.a + 0.39, 2.16, 0.947)
        : face(cart.x, cart.z, cart.a + 0.16, 1.12, 0.6)
    }
    case 'serviceBell':
    case 'reception': {
      const desk = r.boxes.find((b) => b.profile === 'hotelDesk')
      if (!desk) return
      if (key === 'reception') return face(desk.x, desk.z, desk.a + 0.19, 4.22, 1.05)
      const bell = r.boxes.find((b) => b.profile === 'serviceBell')
      return bell && face(bell.x, bell.z, desk.a - 0.26, 0.776, 1.273)
    }
    case 'typing':
    case 'cubicle': {
      const b = r.solids.find(
        (o) => o.shelter === 'desk' && (key === 'cubicle' ? o.deskFront : o.framedDesk && !o.prop),
      )
      if (!b) return
      return face(b.x, b.z, b.a + (b.deskFront === -1 ? Math.PI : 0), b.d / 2 + 1.12, 0.81)
    }
    case 'terminal': {
      const b = r.boxes.find((o) => o.profile === 'desktopCRT')
      return b && face(b.x, b.z, b.a + 0.43, 1.36, 1.058)
    }
    case 'chairs': {
      const b = r.boxes.filter((o) => o.profile === 'chairBack')[1]
      return b && face(b.x, b.z, b.a + 0.49, 1.92, 0.57)
    }
    case 'records': {
      const b = r.boxes.find((o) => o.openFile)
      if (!b) return
      return face(b.x, b.z, b.a + 0.31, 1.49, 0.94)
    }
    default:
      return at(6, 10.9)
  }
}

// Prefilter by the same layout rolls used in generation. Validate the real
// room afterwards since passages, halls and reserved rooms take precedence.
export function locateExhibit(
  seed: number,
  key: Exhibit,
  skip?: string,
  taken?: ReadonlySet<string>,
) {
  if (key === 'marker' && taken?.has('marker')) return
  const [, level, scene] = exhibits[key] as readonly [string, Level, Room['scene']?]
  const storey =
    key === 'tiledArch'
      ? 2
      : key === 'skylight'
        ? 1
        : key === 'barrier'
          ? -1
          : key === 'boundVolume' || key === 'dinerStool'
            ? 1
            : 0
  if (key === 'returnVent') {
    const hall = findHall(seed)
    for (let i = hall.x; i < hall.x + hall.w; i++)
      for (let j = hall.z; j < hall.z + hall.d; j++) {
        if (skip === i + ',' + j) continue
        const p = view(room(seed, i, j, level, storey), key, seed)
        if (p) return { level, storey, ...p, id: i + ',' + j }
      }
    return
  }
  const oddity = key === 'clockFace' ? 'clock' : key
  const lift =
    key === 'elevator' || key === 'callButton' || key === 'cabin' || key === 'destinationPanel'
  const isOddity = objects.some((type) => type === oddity)
  for (let ring = 1; ring <= 64; ring++)
    for (let i = -ring; i <= ring; i++)
      for (let j = -ring; j <= ring; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== ring || skip === i + ',' + j) continue
        if (key === 'linenCart' || key === 'wringer' || key === 'wetSign' || key === 'pedalBin') {
          const cleaning = cleaningSet(seed, level, i, j)
          if (
            !i ||
            !j ||
            (key === 'wetSign' ? !cleaning || cleaning === 'pedalBin' : key !== cleaning)
          )
            continue
        }
        if (
          (key === 'fireBottle' || key === 'alarmBox' || key === 'hoseReel') &&
          stationAt(seed, level, i, j)?.key !== key
        )
          continue
        if ((key === 'bulkheadLamp' || key === 'redLantern') && wing(seed, i, j) !== 'blackout')
          continue
        if (key === 'passageDoor' && passageAt(seed, i, j, level, storey)?.kind !== 'door') continue
        if (lift && passageAt(seed, i, j, level, storey)?.kind !== 'lift') continue
        if (level === 1 && key !== 'tiledArch' && key !== 'skylight') {
          // Still water keeps the camera clear of the current during a close-up.
          const basin = well(seed, level, storey, i, j)
          if (!basin || basin.code & 2) continue
          if ((key === 'diveHood' || key === 'diveFrame' || key === 'airBell') && !basin.tube)
            continue
        }
        if (isOddity) {
          const n = oddityRoll(seed, level, i, j)
          if (n % 100 >= 19 || objects[(n >>> 9) % objects.length] !== oddity) continue
        }
        if (scene && roomSet(setCode(seed, level, i, j), level) !== scene) continue
        if (key in plans && officePlan(seed, i, j) !== plans[key as keyof typeof plans]) continue
        if (
          level === 8 &&
          !storey &&
          key !== 'suiteDoor' &&
          key !== 'decoSconce' &&
          hash(seed ^ (level * 761), i, j) % 10 > 3
        )
          continue
        const r = room(seed, i, j, level, storey)
        if ((scene && r.scene !== scene) || r.hall || r.cuts.length) continue
        if (lift && !r.boxes.some((b) => b.profile === 'liftLeaf')) continue
        const p = view(r, key, seed, taken)
        if (!p || Math.abs(p.x - i * SIZE - 6) > 5.6 || Math.abs(p.z - j * SIZE - 6) > 5.6) continue
        if (!r.solids.some((s) => resolve({ ...p }, s, 0.34)))
          return { level, storey, ...p, id: i + ',' + j }
      }
}
