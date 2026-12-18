import { shroud, coveredSettee, coveredPress, coveredDesk } from './shroud'
import waitingWindow from './models/FW-01.bin?url&inline'
import machinePlug from './models/FW-02.bin?url&inline'
import junctionBox from './models/FW-03.bin?url&inline'
import cableSpan from './models/FW-04.bin?url&inline'
import cableSaddle from './models/FW-05.bin?url&inline'
import pullBox from './models/FW-06.bin?url&inline'
import archTiles from './models/BA-31.bin?url&inline'
import pierCap from './models/BA-70.bin?url&inline'
import roofGlass from './models/BA-42.bin?url&inline'
import poolEdge from './models/BA-12.bin?url&inline'
import chute from './models/PL-29.bin?url&inline'
import crawl from './models/PL-91.bin?url&inline'
import flange from './models/PL-99.bin?url&inline'
import upright from './models/PL-18.bin?url&inline'
import pad from './models/PL-13.bin?url&inline'
import bolster from './models/PL-52.bin?url&inline'
import { BufferAttribute } from 'three/webgpu'
import { M } from '../gen/types'
import { decode } from './decode'
import chair from './models/CH-01.bin?url&inline'
import visitor from './models/CH-02.bin?url&inline'
import carton from './models/BX-01.bin?url&inline'
import crate from './models/BX-02.bin?url&inline'
import counter from './models/DS-23.bin?url&inline'
import tv from './models/TV-21.bin?url&inline'
import terminal from './models/VD-14.bin?url&inline'
import desk from './models/DS-26.bin?url&inline'
import pedestal from './models/PD-03.bin?url&inline'
import cabinet from './models/FC-05.bin?url&inline'
import drawer from './models/FD-01.bin?url&inline'
import cooler from './models/WC-19.bin?url&inline'
import basket from './models/BC-02.bin?url&inline'
import caster from './models/CS-09.bin?url&inline'
import soda from './models/VM-08.bin?url&inline'
import frame from './models/SF-30.bin?url&inline'
import cushion from './models/SF-01.bin?url&inline'
import lamp from './models/LP-62.bin?url&inline'
import lane from './models/CO-12.bin?url&inline'
import till from './models/RG-50.bin?url&inline'
import bellCart from './models/LC-11.bin?url&inline'
import wheel from './models/LW-18.bin?url&inline'
import suitcase from './models/SC-63.bin?url&inline'
import hotelDesk from './models/HD-60.bin?url&inline'
import serviceBell from './models/SB-19.bin?url&inline'
import foot from './models/PF-28.bin?url&inline'
import band from './models/PC-28.bin?url&inline'
import elbow from './models/PE-28.bin?url&inline'
import globe from './models/GV-13.bin?url&inline'
import stem from './models/GS-10.bin?url&inline'
import rim from './models/HW-34.bin?url&inline'
import dial from './models/PG-16.bin?url&inline'
import pointer from './models/PN-05.bin?url&inline'
import callBox from './models/IC-48.bin?url&inline'
import cabinetBank from './models/EC-20.bin?url&inline'
import ammeter from './models/AM-43.bin?url&inline'
import breakerTrip from './models/CB-16.bin?url&inline'
import breakers from './models/CB-06.bin?url&inline'
import transformer from './models/TX-17.bin?url&inline'
import bushing from './models/PB-19.bin?url&inline'
import toggle from './models/WS-13.bin?url&inline'
import outlet from './models/SO-12.bin?url&inline'
import cone from './models/TC-66.bin?url&inline'
import bollard from './models/BP-10.bin?url&inline'
import gateMotor from './models/BG-11.bin?url&inline'
import gateArm from './models/BA-15.bin?url&inline'
import charger from './models/EV-75.bin?url&inline'
import longcase from './models/GC-18.bin?url&inline'
import birdhouse from './models/BH-17.bin?url&inline'
import leftBoot from './models/WL-32.bin?url&inline'
import rightBoot from './models/WR-32.bin?url&inline'
import pail from './models/ZB-36.bin?url&inline'
import poolSocket from './models/PF-15.bin?url&inline'
import diveHood from './models/DT-58.bin?url&inline'
import diveFrame from './models/DF-27.bin?url&inline'
import airBell from './models/AB-20.bin?url&inline'
import guideLamp from './models/DL-44.bin?url&inline'
import poolTread from './models/PR-64.bin?url&inline'
import poolLight from './models/PL-69.bin?url&inline'
import poolGrate from './models/PG-10.bin?url&inline'
import bathBottle from './models/PB-24.bin?url&inline'
import soapCase from './models/SC-16.bin?url&inline'
import stairStep from './models/ST-34.bin?url&inline'
import stairLanding from './models/ST-30.bin?url&inline'
import handrail from './models/ST-52.bin?url&inline'
import railBracket from './models/ST-10.bin?url&inline'
import guardPost from './models/ST-90.bin?url&inline'
import stepLamp from './models/ST-31.bin?url&inline'
import ceilingPanel from './models/CL-60.bin?url&inline'
import stripLight from './models/CL-21.bin?url&inline'
import twinLight from './models/CL-32.bin?url&inline'
import supplyVent from './models/CL-58.bin?url&inline'
import fireBottle from './models/FE-16.bin?url&inline'
import hoseReel from './models/FE-71.bin?url&inline'
import alarmBox from './models/FE-11.bin?url&inline'
import bulkheadLamp from './models/FE-42.bin?url&inline'
import linenCart from './models/JN-98.bin?url&inline'
import wringer from './models/JN-62.bin?url&inline'
import wetSign from './models/JN-64.bin?url&inline'
import pedalBin from './models/JN-54.bin?url&inline'
import lcdScreen from './models/OF-64.bin?url&inline'
import keyBank from './models/OF-46.bin?url&inline'
import archiveDesk from './models/OF-98.bin?url&inline'
import conferenceTable from './models/OF-50.bin?url&inline'
import dryBoard from './models/OF-26.bin?url&inline'
import blindFrame from './models/OF-27.bin?url&inline'
import phoneStand from './models/OF-13.bin?url&inline'
import boundVolume from './models/OF-20.bin?url&inline'
import chinaMug from './models/OF-12.bin?url&inline'
import foldingTable from './models/BN-23.bin?url&inline'
import sidePlate from './models/BN-25.bin?url&inline'
import waxCup from './models/BN-08.bin?url&inline'
import latexBalloon from './models/BN-47.bin?url&inline'
import dinerStool from './models/BN-10.bin?url&inline'
import strawCup from './models/BN-11.bin?url&inline'
import cakeTray from './models/BN-18.bin?url&inline'
import waxCandle from './models/BN-21.bin?url&inline'
import suiteDoor from './models/FR-101.bin?url&inline'
import decoSconce from './models/FR-42.bin?url&inline'
import streetlight from './models/FR-51.bin?url&inline'
import shopEntry from './models/FR-22.bin?url&inline'
import reflector from './models/FR-52.bin?url&inline'
import laneSignal from './models/FR-63.bin?url&inline'
import tunnelLamp from './models/FR-56.bin?url&inline'
import pressureTank from './models/PL-19.bin?url&inline'
import bathSteps from './models/PL-14.bin?url&inline'
import endTable from './models/PL-61.bin?url&inline'
import tvCabinet from './models/PL-58.bin?url&inline'
import signRails from './models/PL-11.bin?url&inline'
import readingPendant from './models/PL-51.bin?url&inline'
import indexDrawer from './models/PL-38.bin?url&inline'
import archiveTote from './models/PL-89.bin?url&inline'
import counterTray from './models/BN-89.bin?url&inline'
import redLantern from './models/FE-65.bin?url&inline'
import returnVent from './models/CL-59.bin?url&inline'
import stairLamp from './models/ST-72.bin?url&inline'
import ventFrame from './models/AF-92.bin?url&inline'
import ductJoint from './models/AF-13.bin?url&inline'
import ductDeck from './models/AF-60.bin?url&inline'
import ductLiner from './models/AF-12.bin?url&inline'
import ladderTread from './models/LD-77.bin?url&inline'
import ladderAnchor from './models/LD-28.bin?url&inline'
import ladderGrip from './models/LD-40.bin?url&inline'
import hatchGuard from './models/LD-83.bin?url&inline'
import ladderShoe from './models/LD-19.bin?url&inline'
import woodLeaf from './models/WD-11.bin?url&inline'
import doorFrame from './models/WD-13.bin?url&inline'
import mortise from './models/WD-07.bin?url&inline'
import doorHinge from './models/WD-12.bin?url&inline'
import handTruck from './models/HT-25.bin?url&inline'
import rackPost from './models/GS-64.bin?url&inline'
import rackBack from './models/GS-18.bin?url&inline'
import rackShelf from './models/GS-42.bin?url&inline'
import shelfTicket from './models/GS-09.bin?url&inline'
import liftLeaf from './models/EL-94.bin?url&inline'
import liftPanel from './models/EL-20.bin?url&inline'
import liftLining from './models/EL-78.bin?url&inline'
import liftRail from './models/EL-19.bin?url&inline'
import poolKeys from './models/KR-12.bin?url&inline'
import door from './models/LK-02.bin?url&inline'

// Project each face in metres before normalization. Grain then travels
// with a tipped chair or a swinging door instead of sliding across it.
function model(url: string, twoSkins = false) {
  const g = decode(url, 10000)
  const { position: p, normal: n } = g.attributes
  const uv = new BufferAttribute(new Float32Array(2 * p.count), 2)
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(n.getX(i)),
      y = Math.abs(n.getY(i)),
      z = Math.abs(n.getZ(i))
    // Use different cuts of the metal sheet on the two skins. Rotating
    // a cassette then exposes a different wear pattern on its neighbour.
    if (twoSkins && z > 0.9) {
      uv.setXY(i, p.getX(i) * 0.53 + (n.getZ(i) > 0 ? 0.32 : 0.87), p.getY(i) * 0.41 + 0.13)
      continue
    }
    // Glazing includes a window mullion at U=0. Keep the entire tube
    // inside one clear pane, even on the curved edge of the crown.
    if (Math.round(g.attributes.finish.getX(i) * 255) === M.Glazing) {
      uv.setXY(i, p.getX(i) + 0.65, p.getY(i))
      continue
    }
    uv.setXY(i, x > y && x > z ? p.getZ(i) : p.getX(i), y > x && y > z ? p.getZ(i) : p.getY(i))
  }
  return g.setAttribute('uv', uv)
}

// Normalise about each collider centre before applying the seeded dimensions.
// Per-chunk instance attributes and disposal belong to the copy.
function template(
  source: string | ReturnType<typeof model>,
  w: number,
  h: number,
  d: number,
  anchorY = h / 2,
) {
  const geometry = (typeof source === 'string' ? model(source) : source)
    .translate(0, -anchorY, 0)
    .scale(1 / w, 1 / h, 1 / d)
  return () => geometry.clone()
}

// The instance pitch turns about X. Orient the shaft along X so the
// handwheel and pointer roll on their bearings without tilting the dial.
function spindle(url: string, diameter: number, depth: number) {
  const geometry = model(url)
    .rotateY(Math.PI / 2)
    .scale(1 / depth, 1 / diameter, 1 / diameter)
  return () => geometry.clone()
}

// The centre of the sheet between the vents is the render anchor. Mirror
// the latch and reverse the winding for the opposite aisle, leaving the
// procedural numbers facing the reader on both sides.
const right = model(door)
  .translate(0, -1.0205, -0.009)
  .scale(1 / 0.398, 1, 10)
const left = right.clone().scale(-1, 1, 1)
const triangles = left.index!.array
for (let i = 0; i < triangles.length; i += 3) {
  const swap = triangles[i]
  triangles[i] = triangles[i + 1]
  triangles[i + 1] = swap
}
// The drawer's origin is the centre of its front panel. The TV's height
// references the wooden case so the aerials extend above its physics body.
const card = model(drawer).scale(1 / 0.744, 1 / 0.305, 1 / 0.039)
// The Blender fixtures are face up. Mount their backs at the upper box face.
function overhead(url: string, w: number, d: number, drop = 0.046) {
  return template(model(url).rotateX(Math.PI), w, drop, d, -drop / 2)
}

// Wall hardware is authored from the mounting plane toward local +Z.
function onWall(url: string, w: number, h: number, d: number) {
  return template(model(url).translate(0, 0, -d / 2), w, h, d, 0)
}

export const furnishings = {
  waitingWindow: onWall(waitingWindow, 0.72, 1.49, 0.137),
  // Origin at the socket centre. The cable runs left in the model's local frame.
  machinePlug: onWall(machinePlug, 0.4, 0.34, 0.072),
  junctionBox: onWall(junctionBox, 0.244, 1.4, 0.074),
  // All cable hardware uses the same datum at the underside of the slab.
  cableSpan: template(cableSpan, 0.059, 0.2, 2.8, -0.1),
  cableSaddle: template(cableSaddle, 0.152, 0.116, 0.057, -0.058),
  pullBox: template(pullBox, 0.21, 0.136, 0.21, -0.068),
  shroud,
  coveredSettee,
  coveredPress,
  coveredDesk,
  archTiles: template(archTiles, 2, 1, 0.7),
  pierCap: template(pierCap, 0.7, 0.14, 0.7),
  roofGlass: template(roofGlass, 2, 0.36, 2),
  poolEdge: template(poolEdge, 1.2, 0.12, 0.154),
  slide: template(chute, 1.217, 1.34, 2.9),
  barrel: template(crawl, 0.91, 0.91, 0.8, 0),
  tubeFlange: template(flange, 0.989, 0.989, 0.084, 0),
  playPost: template(upright, 0.198, 2, 0.198),
  playMat: template(pad, 1.31, 0.063, 0.79),
  pitWall: template(bolster, 1.25, 0.52, 0.29),
  counterTray: template(counterTray, 0.7, 0.11, 0.89),
  pressureTank: template(pressureTank, 1.337, 1.91, 1.337),
  bathSteps: template(bathSteps, 0.575, 1.447, 0.449),
  endTable: template(endTable, 0.609, 0.45, 0.609),
  tvCabinet: template(tvCabinet, 1.407, 0.586, 0.674),
  signRails: template(signRails, 1.12, 0.59, 0.029, 0),
  readingPendant: template(readingPendant, 0.51, 0.408, 0.51, 0),
  indexDrawer: template(indexDrawer, 0.744, 0.305, 0.059, 0),
  archiveTote: template(archiveTote, 0.52, 0.358, 0.52),
  suiteDoor: template(suiteDoor, 1.214, 2.232, 0.18),
  decoSconce: template(decoSconce, 0.303, 0.436, 0.48, 0),
  streetlight: template(streetlight, 0.156, 2.54, 0.8),
  shopEntry: template(shopEntry, 0.8, 2.17, 0.28),
  reflector: template(reflector, 0.774, 0.492, 0.774),
  laneSignal: template(laneSignal, 0.61, 0.63, 0.207, 0),
  tunnelLamp: template(tunnelLamp, 0.249, 0.115, 0.565, 0),
  foldingTable: template(foldingTable, 2.34, 0.7645, 1.05),
  sidePlate: template(sidePlate, 0.252, 0.024, 0.252),
  waxCup: template(waxCup, 0.082, 0.12, 0.082),
  latexBalloon: template(latexBalloon, 0.377, 0.467, 0.377),
  dinerStool: template(dinerStool, 0.502, 1.038, 0.502),
  strawCup: template(strawCup, 0.112, 0.24, 0.112),
  cakeTray: template(cakeTray, 0.366, 0.025, 0.366),
  waxCandle: template(waxCandle, 0.011, 0.093, 0.011),
  lcdScreen: template(lcdScreen, 0.64, 0.56, 0.23),
  keyBank: template(keyBank, 0.448, 0.016, 0.159, 0),
  archiveDesk: template(archiveDesk, 2.18, 0.8125, 0.92),
  conferenceTable: template(conferenceTable, 1.43, 0.7745, 5.06),
  dryBoard: template(dryBoard, 2.64, 1.37, 0.079, 0),
  blindFrame: template(blindFrame, 2.656, 1.972, 0.11, 0),
  phoneStand: template(phoneStand, 0.411, 1.1425, 0.373),
  boundVolume: template(boundVolume, 0.184, 0.25, 0.13),
  chinaMug: template(chinaMug, 0.16, 0.122, 0.09),
  linenCart: template(linenCart, 0.99, 1, 0.5),
  wringer: template(wringer, 0.44, 1.232, 0.375),
  wetSign: template(wetSign, 0.3, 0.625, 0.37),
  pedalBin: template(pedalBin, 0.36, 0.524, 0.36),
  fireBottle: onWall(fireBottle, 0.284, 0.624, 0.19),
  hoseReel: onWall(hoseReel, 0.67, 0.79, 0.202),
  alarmBox: onWall(alarmBox, 0.226, 0.806, 0.122),
  bulkheadLamp: onWall(bulkheadLamp, 0.264, 0.402, 0.174),
  redLantern: template(redLantern, 0.639, 0.302, 0.184, 0),
  ceilingPanel: overhead(ceilingPanel, 1.2, 0.6),
  stripLight: overhead(stripLight, 1.2, 0.21),
  twinLight: overhead(twinLight, 1.25, 0.383),
  supplyVent: overhead(supplyVent, 0.58, 0.58, 0.05),
  returnVent: overhead(returnVent, 0.58, 0.58, 0.05),
  // Treads and landing reference the walking plane. The support origin is
  // on the grip centreline. Lamp housings start at the mounting surface.
  stairStep: template(stairStep, 1.4, 0.206, 0.34, 0),
  stairLanding: template(stairLanding, 3, 0.204, 1.64, 0),
  handrail: template(handrail, 0.052, 0.052, 1, 0),
  railBracket: template(railBracket, 0.09, 0.15, 0.1, 0),
  guardPost: template(guardPost, 0.152, 0.9, 0.126, 0),
  stepLamp: template(stepLamp, 0.31, 0.142, 0.054, 0),
  stairLamp: template(stairLamp, 0.72, 0.176, 0.098, 0),
  // The skin sits on the air side of the sheet. Cuffs and shoes follow the
  // existing cylindrical grip axis and the centre of the deck plate.
  ventFrame: template(ventFrame, 1.08, 1.066, 0.22, 0),
  ductJoint: template(ductJoint, 1.328, 1.228, 0.066, 0),
  ductDeck: template(ductDeck, 1.224, 0.015, 1.224, 0),
  ductLiner: template(ductLiner, 1.22, 1.19, 0.028, 0),
  ladderTread: template(ladderTread, 0.766, 0.064, 0.064, 0),
  ladderAnchor: template(ladderAnchor, 0.172, 0.177, 0.334, 0),
  ladderGrip: template(model(ladderGrip).rotateX(-Math.PI / 2), 0.085, 0.085, 0.401, 0),
  hatchGuard: template(hatchGuard, 1.74, 0.962, 1.81, 0),
  ladderShoe: template(ladderShoe, 0.194, 0.046, 0.235, 0),
  woodLeaf: template(woodLeaf, 1.133, 2.037, 0.048),
  doorFrame: template(doorFrame, 1.33, 2.1525, 0.266),
  mortise: template(mortise, 0.067, 0.067, 0.067, 0),
  doorHinge: template(doorHinge, 0.026, 0.126, 0.026, 0),
  // The truck origin is between its uprights. Shelf and ticket heights reference the rail.
  handTruck: template(handTruck, 0.606, 1.27, 0.622),
  rackPost: template(rackPost, 0.96, 1.912, 0.064),
  rackBack: template(rackBack, 0.854, 1.9, 1.736),
  rackShelf: template(rackShelf, 0.96, 0.13, 1.798, 0),
  shelfTicket: template(shelfTicket, 0.089, 0.039, 0.0025, 0),
  // Fittings start at the mounting surface. The sliding leaf straddles the track.
  liftLeaf: template(model(liftLeaf, true), 0.94, 2.23, 0.05),
  liftPanel: template(liftPanel, 0.207, 0.54, 0.068, 0),
  liftLining: template(liftLining, 0.78, 2.19, 0.065),
  liftRail: template(liftRail, 1.93, 0.11, 0.131, 0),
  // Socket and tread origins sit on the tubing axes. Light depth starts at the wall.
  poolSocket: template(poolSocket, 0.154, 0.154, 0.026, 0),
  diveHood: template(diveHood, 2.72, 0.25, 5.8),
  diveFrame: template(diveFrame, 2.804, 2.12, 0.286),
  airBell: template(airBell, 2, 0.68, 2),
  guideLamp: template(guideLamp, 0.156, 0.082, 0.462),
  poolTread: template(poolTread, 0.708, 0.052, 0.078, 0),
  poolLight: template(poolLight, 0.69, 0.32, 0.153, 0),
  poolGrate: template(poolGrate, 1, 0.08, 1),
  bathBottle: template(bathBottle, 0.098, 0.098, 0.223),
  soapCase: template(soapCase, 0.108, 0.062, 0.171),
  poolKeys: template(poolKeys, 0.087, 0.007, 0.155),
  longcase: template(longcase, 0.446, 1.85, 0.31),
  birdhouse: template(birdhouse, 0.45, 1.714, 0.51),
  leftBoot: template(leftBoot, 0.14, 0.323, 0.268),
  rightBoot: template(rightBoot, 0.14, 0.323, 0.268),
  pail: template(pail, 0.35, 0.509, 0.4),
  cone: template(cone, 0.376, 0.662, 0.38),
  bollard: template(bollard, 0.224, 1, 0.224),
  gateMotor: template(gateMotor, 0.49, 1.08, 0.53),
  // The arm pivots at axle height. The charger mounts at the pillar face.
  gateArm: template(gateArm, 1.54, 0.116, 0.099, 0),
  charger: template(charger, 0.477, 0.754, 0.35, 0),
  switchboard: template(cabinetBank, 1.61, 2.04, 0.67),
  transformer: template(transformer, 1.33, 1.67, 2.11),
  bushing: template(bushing, 0.218, 0.444, 0.218),
  // Front-mounted details share the attachment plane of the wall or cabinet door.
  ammeter: template(ammeter, 0.438, 0.365, 0.09, 0),
  breakerTrip: template(breakerTrip, 0.487, 0.326, 0.099, 0),
  breakers: template(breakers, 0.487, 0.326, 0.099, 0),
  wallSwitch: template(toggle, 0.086, 0.135, 0.047, 0),
  outlet: template(outlet, 0.082, 0.127, 0.022, 0),
  // Pipe fittings are anchored at their ports, not at a bounding box centre.
  pipeFoot: template(foot, 0.342, 0.342, 0.077, 0),
  pipeBand: template(band, 0.345, 0.316, 0.096, 0),
  headerElbow: template(elbow, 0.276, 0.438, 0.338, 0),
  globeValve: template(globe, 0.232, 0.386, 0.323, 0),
  steamStem: template(stem, 0.102, 0.102, 0.47, 0),
  handwheel: spindle(rim, 0.338, 0.072),
  gaugeCase: template(dial, 0.158, 0.158, 0.093, 0),
  gaugePointer: spindle(pointer, 0.158, 0.093),
  intercom: template(callBox, 0.486, 1.585, 0.3),
  bellCart: template(bellCart, 1.138, 1.81, 0.696),
  porterWheel: template(wheel, 0.178, 0.178, 0.057),
  suitcase: template(suitcase, 0.636, 0.494, 0.26),
  hotelDesk: template(hotelDesk, 6.02, 1.168, 1.256),
  serviceBell: template(serviceBell, 0.186, 0.135, 0.186),
  sofaFrame: template(frame, 2.421, 0.9, 0.83),
  sofaCushion: template(cushion, 0.683, 0.9, 0.83),
  readingLamp: template(lamp, 0.488, 1.71, 0.488),
  checkoutLane: template(lane, 0.992, 0.987, 2.26),
  cashRegister: template(till, 0.509, 0.636, 0.453),
  waterCooler: template(cooler, 0.395, 1.48, 0.402),
  basketCart: template(basket, 0.531, 0.995, 0.689),
  caster: template(caster, 0.091, 0.091, 0.037),
  sodaMachine: template(soda, 1, 1.88, 0.84),
  tubeTV: template(tv, 0.652, 0.495, 0.425),
  desktopCRT: template(terminal, 0.448, 0.569, 0.453),
  cubicleTop: template(counter, 2.36, 0.058, 0.88),
  typingDesk: template(desk, 2.65, 0.7745, 1.13),
  pedestal: template(pedestal, 0.32, 0.725, 0.73),
  fileCase: template(cabinet, 0.79, 1.692, 0.72),
  fileDrawer: () => card.clone(),
  nurseryChair: template(chair, 0.3, 0.591, 0.288),
  visitorSeat: template(visitor, 0.492, 0.904, 0.5),
  packingBox: template(carton, 0.518, 0.347, 0.423),
  shippingCrate: template(crate, 1.37, 0.86, 1.18),
  lockerRight: () => right.clone(),
  lockerLeft: () => left.clone(),
}
