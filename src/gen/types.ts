export const SIZE = 12
export const SPAWN = { x: 6, z: 10.95 }
export enum M {
  Paper,
  Carpet,
  Ceiling,
  Concrete,
  Tile,
  Metal,
  Plastic,
  Diffuser,
  Water,
  Fabric,
  Weather,
  Brick,
  Brocade,
  Wood,
  Asphalt,
  Rust,
  Glazing,
  Ice,
}
export type Level = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10
export type Landing = { x: number; z: number; level: Level; storey: number }
export interface Rect {
  mobile?: number
  supportOnly?: boolean
  x: number
  z: number
  w: number
  d: number
  a: number
  h?: number
  shelter?: 'desk' | 'locker'
  framedDesk?: boolean
  bank?: { count: number; double: boolean; seed: number }
  deskFront?: 1 | -1
  guard?: boolean
  steam?: boolean
  prop?: boolean
  gate?: boolean
  liftDoor?: boolean
  duct?: boolean
  plunge?: Landing
  fatal?: boolean
}
export const furnishingNames = [
  'nurseryChair',
  'visitorSeat',
  'packingBox',
  'shippingCrate',
  'lockerRight',
  'lockerLeft',
  'tubeTV',
  'desktopCRT',
  'typingDesk',
  'cubicleTop',
  'pedestal',
  'fileCase',
  'fileDrawer',
  'waterCooler',
  'basketCart',
  'caster',
  'sodaMachine',
  'sofaFrame',
  'sofaCushion',
  'readingLamp',
  'checkoutLane',
  'cashRegister',
  'bellCart',
  'porterWheel',
  'suitcase',
  'hotelDesk',
  'serviceBell',
  'pipeFoot',
  'pipeBand',
  'headerElbow',
  'globeValve',
  'steamStem',
  'handwheel',
  'gaugeCase',
  'gaugePointer',
  'intercom',
  'switchboard',
  'ammeter',
  'breakers',
  'breakerTrip',
  'transformer',
  'bushing',
  'wallSwitch',
  'outlet',
  'cone',
  'bollard',
  'gateMotor',
  'gateArm',
  'charger',
  'longcase',
  'birdhouse',
  'leftBoot',
  'rightBoot',
  'pail',
  'poolSocket',
  'poolTread',
  'poolLight',
  'poolGrate',
  'bathBottle',
  'soapCase',
  'poolKeys',
  'liftLeaf',
  'liftPanel',
  'liftLining',
  'liftRail',
  'handTruck',
  'rackPost',
  'rackBack',
  'rackShelf',
  'shelfTicket',
  'woodLeaf',
  'doorFrame',
  'mortise',
  'doorHinge',
  'ventFrame',
  'ductJoint',
  'ductLiner',
  'ductDeck',
  'ladderTread',
  'ladderAnchor',
  'ladderGrip',
  'ladderShoe',
  'hatchGuard',
  'stairStep',
  'stairLanding',
  'handrail',
  'railBracket',
  'guardPost',
  'stepLamp',
  'stairLamp',
  'ceilingPanel',
  'stripLight',
  'twinLight',
  'supplyVent',
  'returnVent',
  'fireBottle',
  'hoseReel',
  'alarmBox',
  'bulkheadLamp',
  'redLantern',
  'counterTray',
  'pressureTank',
  'bathSteps',
  'endTable',
  'tvCabinet',
  'signRails',
  'readingPendant',
  'indexDrawer',
  'archiveTote',
  'suiteDoor',
  'decoSconce',
  'streetlight',
  'shopEntry',
  'reflector',
  'laneSignal',
  'tunnelLamp',
  'foldingTable',
  'sidePlate',
  'waxCup',
  'latexBalloon',
  'dinerStool',
  'strawCup',
  'cakeTray',
  'waxCandle',
  'lcdScreen',
  'keyBank',
  'archiveDesk',
  'conferenceTable',
  'dryBoard',
  'blindFrame',
  'phoneStand',
  'boundVolume',
  'chinaMug',
  'linenCart',
  'wringer',
  'wetSign',
  'pedalBin',
  'diveHood',
  'diveFrame',
  'airBell',
  'guideLamp',
  'slide',
  'barrel',
  'tubeFlange',
  'playPost',
  'playMat',
  'pitWall',
  'archTiles',
  'pierCap',
  'roofGlass',
  'poolEdge',
  'shroud',
  'coveredSettee',
  'coveredPress',
  'coveredDesk',
  'waitingWindow',
  'machinePlug',
  'junctionBox',
  'cableSpan',
  'cableSaddle',
  'pullBox',
] as const
export const propNames = [
  'net',
  'sideNet',
  'rod',
  'cake',
  'cloth',
  'bead',
  'chairFrame',
  'chairSpine',
  'chairBack',
  'upholstery',
  'piping',
  'trolleyBow',
  'monitorFace',
  'monitorShell',
  'mouse',
  'lead',
  'poolRail',
  ...furnishingNames,
] as const
export type PropName = (typeof propNames)[number]
export interface Box extends Rect {
  waterDepth?: number
  y: number
  h: number
  m: M
  color: number
  print?: { layer: number; width: number; y: number; shift?: number }
  stairSide?: 1 | -1
  // Vertical metres per metre along Z for the underside of a stairwell.
  soffitSlope?: number
  arch?: number
  // The solid sheet and slats remain collision references for the hiding camera.
  panel?: 'proxy' | 'lockerRight' | 'lockerLeft'
  swing?: { dx: number; dz: number }
  hinge?: number
  timber?: { dx: number; dz: number; kind: 'room' | 'false' | 'passage'; sweep: number }
  pitch?: number
  sphere?: boolean
  round?: boolean
  openFile?: boolean
  profile?:
    | 'rim'
    | 'vessel'
    | 'grass'
    | 'leaf'
    | 'bend'
    | 'crt'
    | 'handset'
    | 'padded'
    | 'rubberBall'
    | 'cap'
    | 'dial'
    | 'icicle'
    | 'bank'
    | PropName
  detail?: boolean
  power?: number
  phase?: number
}
export interface Lamp {
  lumens?: number
  kelvin?: number
  x: number
  y: number
  z: number
  power: number
  phase: number
}
export interface Cut {
  x: number
  z: number
  w: number
  d: number
  ceiling: boolean
}
export interface Mooring {
  x: number
  z: number
  length: number
  bow: number
  storey: number
}
export interface Room {
  loose?: import('./loose').Loose[]
  hall?: boolean
  mooring?: Mooring
  oddity?: string
  scene?: 'party' | 'market' | 'storage' | 'lounge' | 'plant' | 'waiting' | 'play' | 'tunnel'
  storey?: number
  level?: Level
  cuts: Cut[]
  x: number
  z: number
  h: number
  boxes: Box[]
  solids: Rect[]
  lamps: Lamp[]
}
export function hash(seed: number, x: number, z: number) {
  let h = seed ^ Math.imul(x, 0x9e3779b1) ^ Math.imul(z, 0x85ebca77)
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return (h ^ (h >>> 16)) >>> 0
}
export function random(seed: number) {
  let n = 0
  return () => hash(seed, ++n, 731) / 4294967296
}
