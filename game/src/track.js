// track.js — builds the 4 pseudo-3D segment tracks (curves, hills, scenery,
// item boxes, dim sum pickups, start gantry) and the minimap outline.
// A track is a loop of fixed-length segments; racers carry an absolute
// distance and wrap into it, which keeps laps and positions exact.

import { makeRng, easeIn, easeInOut } from "./data.js";

export const SEG_LEN = 200;
export const RUMBLE = 3;
export const ROAD_W = 2100;
export const CAM_H = 1150;
export const CAM_DEPTH = 1 / Math.tan(((100 / 2) * Math.PI) / 180);
export const PLAYER_Z = CAM_H * CAM_DEPTH;
export const DRAW_DIST = 96;
export const FOG_DENSITY = 4.6;

const CURVE = { easy: 2, medium: 4, hard: 6 };
const HILL = { low: 20, medium: 40, high: 60 };

function lastY(segments) {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    p1: { world: { y: lastY(segments), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    sprites: [],
    pickups: [],
    cars: [],
    fog: 0,
    clip: 0,
    looped: false,
    color: Math.floor(n / RUMBLE) % 2,
  });
}

function addRoad(segments, enter, hold, leave, curve, y) {
  const startY = lastY(segments);
  const endY = startY + (y || 0) * SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) addSegment(segments, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  for (let n = 0; n < hold; n++) addSegment(segments, curve, easeInOut(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n++) addSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
}

const addStraight = (s, n = 25) => addRoad(s, n, n, n, 0, 0);
const addCurve = (s, n, curve, y = 0) => addRoad(s, n, n, n, curve, y);
const addHill = (s, n, y) => addRoad(s, n, n, n, 0, y);
const addSCurves = (s) => {
  addRoad(s, 25, 25, 25, -CURVE.easy, HILL.low);
  addRoad(s, 25, 25, 25, CURVE.medium, HILL.medium);
  addRoad(s, 25, 25, 25, CURVE.easy, -HILL.low);
  addRoad(s, 25, 25, 25, -CURVE.easy, HILL.medium);
  addRoad(s, 25, 25, 25, -CURVE.medium, -HILL.medium);
};
const addDownhillToEnd = (s, n = 50) => addRoad(s, n, n, n, -CURVE.easy, -lastY(s) / SEG_LEN);

// Each recipe is a different rhythm of straights, sweepers, hairpins and hills.
const RECIPES = {
  harbor(s) {
    addStraight(s, 30);
    addCurve(s, 35, CURVE.easy, HILL.low);
    addStraight(s, 20);
    addCurve(s, 40, -CURVE.medium, HILL.medium);
    addSCurves(s);
    addHill(s, 30, HILL.high);
    addCurve(s, 35, CURVE.hard, -HILL.medium);
    addStraight(s, 25);
    addCurve(s, 30, -CURVE.easy, -HILL.low);
    addDownhillToEnd(s, 40);
  },
  market(s) {
    addStraight(s, 22);
    addCurve(s, 28, CURVE.hard, 0);
    addCurve(s, 28, -CURVE.hard, HILL.low);
    addStraight(s, 16);
    addSCurves(s);
    addCurve(s, 30, CURVE.medium, HILL.medium);
    addCurve(s, 26, -CURVE.hard, -HILL.low);
    addHill(s, 24, HILL.medium);
    addCurve(s, 32, CURVE.easy, -HILL.medium);
    addDownhillToEnd(s, 36);
  },
  terrace(s) {
    addStraight(s, 26);
    addHill(s, 34, HILL.high);
    addCurve(s, 42, -CURVE.easy, HILL.medium);
    addHill(s, 26, -HILL.low);
    addSCurves(s);
    addCurve(s, 36, CURVE.medium, HILL.high);
    addStraight(s, 20);
    addCurve(s, 30, -CURVE.medium, -HILL.high);
    addDownhillToEnd(s, 44);
  },
  neon(s) {
    addStraight(s, 24);
    addCurve(s, 30, -CURVE.medium, HILL.low);
    addCurve(s, 24, CURVE.hard, 0);
    addStraight(s, 18);
    addSCurves(s);
    addCurve(s, 34, -CURVE.hard, HILL.medium);
    addHill(s, 22, HILL.low);
    addCurve(s, 28, CURVE.medium, -HILL.medium);
    addCurve(s, 24, -CURVE.easy, 0);
    addDownhillToEnd(s, 38);
  },
};

function addSprite(segments, n, type, offset) {
  segments[n % segments.length].sprites.push({ type, offset });
}

// Scenery, item boxes (rows of 3 across the road) and 24-type dim sum pickups.
function decorate(segments, track, rng) {
  const total = segments.length;
  for (let n = 12; n < total; n += 2 + Math.floor(rng() * 3)) {
    const type = track.scenery[Math.floor(rng() * track.scenery.length)];
    const side = rng() < 0.5 ? -1 : 1;
    addSprite(segments, n, type, side * (2.05 + rng() * 2.6));
    if (rng() < 0.45) addSprite(segments, n + 1, track.scenery[Math.floor(rng() * track.scenery.length)], -side * (2 + rng() * 3));
  }
  // Start gantry and grandstand steamer stacks frame the grid.
  addSprite(segments, 30, "gantry", 0);
  addSprite(segments, 24, "steamer", -2.4);
  addSprite(segments, 24, "steamer", 2.4);
  addSprite(segments, 52, "arch", 0);

  let boxRow = 0;
  for (let n = 60; n < total - 20; n += 95 + Math.floor(rng() * 45)) {
    for (const off of [-0.55, 0, 0.55]) {
      segments[n].pickups.push({ kind: "box", offset: off, taken: 0, row: boxRow });
    }
    boxRow++;
  }
  // Dim sum trails: arcs of 5 pickups, one type per trail, cycling through
  // all 24 types around the lap so a full collection takes a whole cup.
  let typeIdx = Math.floor(rng() * 24);
  for (let n = 40; n < total - 30; n += 72 + Math.floor(rng() * 42)) {
    const baseOff = -0.6 + rng() * 1.2;
    for (let k = 0; k < 5; k++) {
      segments[n + k * 2].pickups.push({
        kind: "dimsum", offset: baseOff + Math.sin(k * 0.9) * 0.28,
        type: typeIdx % 24, taken: 0,
      });
    }
    typeIdx++;
  }
}

// Minimap outline: a loop whose radius swells and pinches with the smoothed
// corner severity, so each track gets a recognisable silhouette.
function buildOutline(segments) {
  const pts = [];
  const n = segments.length;
  for (let i = 0; i < n; i += 2) {
    let curveSum = 0;
    for (let k = -18; k <= 18; k += 3) curveSum += segments[(i + k + n) % n].curve;
    const severity = Math.min(1, Math.abs(curveSum) / 55);
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const r = 0.34 + severity * 0.13 + Math.sin(a * 3 + n) * 0.028;
    pts.push({ x: Math.cos(a) * r * 1.18, y: Math.sin(a) * r, seg: i });
  }
  return pts;
}

export function buildTrack(track, seed = 1) {
  const segments = [];
  RECIPES[track.id](segments);
  const rng = makeRng(seed * 7919 + track.id.length * 131);
  decorate(segments, track, rng);
  return {
    def: track,
    segments,
    length: segments.length * SEG_LEN,
    outline: buildOutline(segments),
  };
}

export function segmentAt(track, z) {
  const n = track.segments.length;
  const idx = Math.floor(z / SEG_LEN) % n;
  return track.segments[(idx + n) % n];
}

export function project(p, cameraX, cameraY, cameraZ, width, height) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(width / 2 + (p.screen.scale * p.camera.x * width) / 2);
  p.screen.y = Math.round(height / 2 - (p.screen.scale * p.camera.y * height) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD_W * width) / 2);
}
