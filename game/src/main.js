// main.js — boot, input (keyboard/mouse/touch), screen flow (title, setup,
// race, results, cup), the demo race behind the title, save data, staged
// screenshot scenes (?shot=cover|race|drift|cup) and an autopilot self-test
// (?test=1) that drives a whole race and reports what happened.

import { TRACKS, DIFFICULTIES, ITEMS, clamp } from "./data.js";
import { createRace, updateRace, computeResults, MAX_SPEED } from "./race.js";
import { renderRace } from "./render.js";
import { drawTitle, drawSetup, drawHelp, drawResults, drawCupFinal, drawPause, drawCoverOverlay } from "./screens.js";
import { segmentAt, SEG_LEN } from "./track.js";
import { initAudio, toggleMute, updateEngine, sfx } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
window.addEventListener("error", (e) => { statusEl.textContent = `ERROR ${e.message}`; });

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get("seed") || "7", 10);

function loadSave() {
  try {
    const raw = localStorage.getItem("dim-sum-dash-save");
    if (raw) return { cupsWon: 0, wins: 0, races: 0, typesEver: [], ...JSON.parse(raw) };
  } catch { /* private mode: play without saving */ }
  return { cupsWon: 0, wins: 0, races: 0, typesEver: [] };
}
function storeSave() {
  try { localStorage.setItem("dim-sum-dash-save", JSON.stringify(app.save)); } catch { /* ignore */ }
}

const app = {
  screen: "title",
  mode: "cup",
  playerIdx: 0,
  trackIdx: 0,
  difficultyIdx: 1,
  cupRace: 0,
  cupPoints: {},
  race: null,
  demoRace: null,
  demoTrack: 0,
  paused: false,
  mouse: { x: -99, y: -99 },
  buttons: [],
  save: loadSave(),
  skyOffset: 0,
  frozen: false,
  frozenT: 12.34,
  seedCounter: seed,
};
window.__game = app;

const keys = new Set();
let itemQueued = false;
const touch = { left: false, right: false };

function currentInput() {
  return {
    left: keys.has("ArrowLeft") || keys.has("KeyA") || touch.left,
    right: keys.has("ArrowRight") || keys.has("KeyD") || touch.right,
    up: keys.has("ArrowUp") || keys.has("KeyW") || touch.left || touch.right,
    down: keys.has("ArrowDown") || keys.has("KeyS"),
    drift: keys.has("ShiftLeft") || keys.has("ShiftRight") || keys.has("Space"),
    itemPressed: itemQueued,
  };
}

// Autopilot: drives the title demo, stages screenshots and runs the self-test.
function autopilotInput(race) {
  const p = race.player;
  const ahead = segmentAt(race.track, p.dist + SEG_LEN * 16);
  let desired = clamp(-ahead.curve * 0.075, -0.62, 0.62);
  for (const r of race.racers) {
    if (r === p) continue;
    const dz = r.dist - p.dist;
    if (dz > 0 && dz < 2200 && Math.abs(r.offset - p.offset) < 0.45) {
      desired = clamp(p.offset + (p.offset >= r.offset ? 0.75 : -0.75), -0.85, 0.85);
    }
  }
  const diff = desired - p.offset;
  const inHardCurve = Math.abs(ahead.curve) >= 3.6 && p.speed > MAX_SPEED * 0.55;
  return {
    left: diff < -0.07,
    right: diff > 0.07,
    up: true,
    down: Math.abs(ahead.curve) >= 5.6 && p.speed > MAX_SPEED * 0.97,
    drift: inHardCurve && race.drift.tier < 2,
    itemPressed: Boolean(p.item) && race.time % 3 < 0.05,
  };
}

function drainEvents(race) {
  for (const ev of race.events) {
    if (ev.startsWith("driftBoost")) sfx.driftBoost(parseInt(ev.slice(10), 10) || 1);
    else if (sfx[ev]) sfx[ev]();
  }
  race.events.length = 0;
}

function startRace(trackIdx) {
  app.race = createRace({
    trackDef: TRACKS[trackIdx],
    seed: app.seedCounter++ * 31 + trackIdx * 7 + 3,
    mode: app.mode,
    difficulty: DIFFICULTIES[app.difficultyIdx],
    playerIdx: app.playerIdx,
  });
  app.screen = "race";
  app.paused = false;
  statusEl.textContent = `Racing ${TRACKS[trackIdx].name}`;
}

function applyRaceOutcome(race) {
  if (race.outcomeApplied) return;
  race.outcomeApplied = true;
  app.save.races++;
  if (race.playerFinishedAt === 1) app.save.wins++;
  for (const type of race.typesCollected) {
    if (!app.save.typesEver.includes(type)) app.save.typesEver.push(type);
  }
  if (app.mode === "cup" && race.results) {
    for (const res of race.results) {
      app.cupPoints[res.racer.idx] = (app.cupPoints[res.racer.idx] || 0) + res.points;
    }
    if (app.cupRace >= 3) {
      const standings = Object.entries(app.cupPoints).sort((a, b) => b[1] - a[1]);
      if (parseInt(standings[0][0], 10) === app.playerIdx) app.save.cupsWon++;
    }
  }
  storeSave();
}

function handleAction(action) {
  sfx.click();
  if (action.startsWith("mode:")) {
    app.mode = action.slice(5);
    app.screen = "setup";
  } else if (action === "help") app.screen = "help";
  else if (action === "back") app.screen = app.screen === "help" ? "title" : "title";
  else if (action.startsWith("racer:")) app.playerIdx = parseInt(action.slice(6), 10);
  else if (action.startsWith("track:")) app.trackIdx = parseInt(action.slice(6), 10);
  else if (action.startsWith("diff:")) app.difficultyIdx = parseInt(action.slice(5), 10);
  else if (action === "start") {
    if (app.mode === "cup") { app.cupRace = 0; app.cupPoints = {}; startRace(0); }
    else startRace(app.trackIdx);
  } else if (action === "next") {
    app.cupRace++;
    startRace(app.cupRace);
  } else if (action === "again" || action === "restart") {
    startRace(app.mode === "cup" ? app.cupRace : app.trackIdx);
  } else if (action === "cupfinal") app.screen = "cupfinal";
  else if (action === "newcup") {
    app.mode = "cup"; app.cupRace = 0; app.cupPoints = {}; startRace(0);
  } else if (action === "resume") app.paused = false;
  else if (action === "menu") {
    app.screen = "title";
    app.paused = false;
    app.demoRace = null;
  }
}

window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  initAudio();
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === "KeyE" || e.code === "Enter") itemQueued = true;
  if (e.code === "KeyM") {
    const muted = toggleMute();
    statusEl.textContent = muted ? "Muted" : "Sound on";
  }
  if ((e.code === "KeyP" || e.code === "Escape") && app.screen === "race") app.paused = !app.paused;
  if (e.code === "Enter" && app.screen === "setup") handleAction("start");
});
window.addEventListener("keyup", (e) => keys.delete(e.code));

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  const src = e.touches ? e.touches[0] : e;
  return {
    x: ((src.clientX - rect.left) / rect.width) * canvas.width,
    y: ((src.clientY - rect.top) / rect.height) * canvas.height,
  };
}
canvas.addEventListener("mousemove", (e) => { app.mouse = canvasPos(e); });
canvas.addEventListener("click", (e) => {
  initAudio();
  const pos = canvasPos(e);
  const hit = [...app.buttons].reverse().find((b) => pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h);
  if (hit) handleAction(hit.action);
});
canvas.addEventListener("touchstart", (e) => {
  initAudio();
  const pos = canvasPos(e);
  if (app.screen !== "race") return;
  if (pos.y < 180) itemQueued = true;
  else if (pos.x < canvas.width / 2) touch.left = true;
  else touch.right = true;
  e.preventDefault();
}, { passive: false });
canvas.addEventListener("touchend", () => { touch.left = false; touch.right = false; });

// ---- Staged screenshot scenes (deterministic, seeded) ----
function simulate(race, seconds) {
  const steps = Math.floor(seconds * 30);
  for (let i = 0; i < steps; i++) {
    updateRace(race, 1 / 30, autopilotInput(race));
    race.events.length = 0;
  }
}

function stageShot(name) {
  app.frozen = true;
  if (name === "cover") {
    const race = createRace({ trackDef: TRACKS[0], seed, mode: "cup", difficulty: DIFFICULTIES[1], playerIdx: 0 });
    race.countT = 2.5;
    race.lastCount = 3;
    // Roll the whole grid just past the start line so the gantry frames it
    // and the flat start straight fills the foreground.
    for (const r of race.racers) r.dist += 6350;
    // Keep the near right-hand rival fully in frame (it used to crop at
    // the right edge with its nameplate): tuck it in and a touch further.
    for (const r of race.racers) {
      const dz = r.dist - race.player.dist;
      if (!r.isPlayer && dz > 0 && dz < 1600 && r.offset > 0.3) {
        r.offset = 0.3;
        r.dist += 650;
      }
      // And keep the next right-hand row's nameplate clear of that rival's.
      if (!r.isPlayer && dz >= 1600 && dz < 3600 && r.offset > 0.3) {
        r.offset = 0.02;
        r.dist += 500;
      }
    }
    // Steam curling off every steamer on the grid.
    for (const r of race.racers) {
      for (let i = 0; i < 4; i++) {
        race.particles.push({ dist: r.dist - 200, offset: r.offset + (i - 1.5) * 0.16, kind: "steam", rise: i * 0.22, life: i * 0.18, dur: 0.95, vx: 0.05 });
      }
    }
    app.race = race;
    app.screen = "shot-cover";
  } else if (name === "race") {
    const race = createRace({ trackDef: TRACKS[1], seed, mode: "single", difficulty: DIFFICULTIES[1], playerIdx: 0 });
    simulate(race, 34);
    const p = race.player;
    // Park the player just before an item-box row, rivals packed ahead.
    const len = race.track.length;
    let boxZ = null;
    for (const seg of race.track.segments) {
      if (seg.pickups.some((pk) => pk.kind === "box")) {
        const z = seg.index * SEG_LEN;
        let dz = z - (((p.dist % len) + len) % len);
        if (dz < 0) dz += len;
        if (dz > 9000 && (boxZ === null || dz < boxZ.dz)) boxZ = { z, dz };
      }
    }
    if (boxZ) p.dist += boxZ.dz - 3700;
    const rivals = race.racers.filter((r) => !r.isPlayer);
    const spots = [[1050, -0.46], [1950, 0.34], [2900, -0.1], [5800, 0.55], [-2900, 0.52], [-4700, -0.55]];
    rivals.forEach((r, i) => {
      if (i < spots.length) { r.dist = p.dist + spots[i][0]; r.offset = spots[i][1]; }
      else { r.dist = p.dist - 3600 - (i - 5) * 2400; r.offset = (i % 2 ? 0.45 : -0.45); }
      r.speed = MAX_SPEED * 0.9;
    });
    p.speed = MAX_SPEED * 0.94;
    p.offset = 0.08;
    p.item = ITEMS[0];
    p.rolling = 0;
    race.lap = 2;
    race.time = 84.32;
    race.bestLap = 41.208;
    race.coins = 14;
    race.typesCollected = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    race.banner = null;
    race.blindT = 0; p.shieldT = 0; p.starT = 0;
    race.floaters = [{ text: "ITEM READY — PRESS E!", color: "#7bf1d3", t: 0.35, dur: 1.5, x: 0.5, y: 0.3 }];
    race.order = [...race.racers].sort((a, b) => b.dist - a.dist);
    race.playerPos = race.order.indexOf(p) + 1;
    app.race = race;
    app.screen = "shot-race";
  } else if (name === "drift") {
    const race = createRace({ trackDef: TRACKS[3], seed, mode: "single", difficulty: DIFFICULTIES[2], playerIdx: 4 });
    simulate(race, 20);
    const p = race.player;
    // Find a hard neon corner and stage a purple-spark drift through it.
    let bestSeg = null;
    for (const seg of race.track.segments) {
      if (Math.abs(seg.curve) >= 5 && seg.index > 120) { bestSeg = seg; break; }
    }
    const len = race.track.length;
    const lapBase = Math.floor(p.dist / len) * len;
    p.dist = lapBase + bestSeg.index * SEG_LEN + SEG_LEN * 6;
    const dir = Math.sign(bestSeg.curve) || 1;
    p.offset = -dir * 0.34;
    p.speed = MAX_SPEED * 0.97;
    p.steerVis = dir;
    p.starT = 4.2;
    p.boostT = 4.2;
    p.item = ITEMS[4];
    p.rolling = 0;
    // Clear pickups right around the camera so no giant box fills the frame.
    const pSeg = Math.floor((((p.dist % len) + len) % len) / SEG_LEN);
    for (let k = -16; k <= 16; k++) {
      const seg = race.track.segments[(pSeg + k + race.track.segments.length) % race.track.segments.length];
      for (const pk of seg.pickups) pk.taken = 99;
    }
    race.drift = { active: true, dir, charge: 2.65, tier: 3 };
    const rivals = race.racers.filter((r) => !r.isPlayer);
    const spots = [[2600, 0.46], [4200, -0.34], [6100, 0.14], [-1400, -0.52]];
    rivals.forEach((r, i) => {
      if (i < spots.length) { r.dist = p.dist + spots[i][0]; r.offset = spots[i][1]; }
      else { r.dist = p.dist - 3000 - (i - 3) * 2600; r.offset = i % 2 ? 0.4 : -0.4; }
      r.speed = MAX_SPEED * 0.9;
    });
    for (let i = 0; i < 26; i++) {
      race.particles.push({
        dist: p.dist - 240 - i * 55, offset: p.offset + (i % 2 ? 0.32 : -0.32),
        kind: "spark", color: "#c77dff", rise: i * 0.012, life: (i % 8) * 0.04, dur: 0.42, vx: -dir * 0.8,
      });
      race.particles.push({
        dist: p.dist - 320 - i * 90, offset: p.offset + Math.sin(i) * 0.2,
        kind: "steam", rise: i * 0.03, life: (i % 9) * 0.09, dur: 0.95, vx: 0.04,
      });
    }
    race.lap = 3;
    race.time = 127.54;
    race.bestLap = 39.864;
    race.coins = 21;
    race.typesCollected = new Set(Array.from({ length: 17 }, (_, i) => i));
    race.banner = { title: "FINAL LAP!", sub: "", t: 0.5, dur: 2.4 };
    race.blindT = 0;
    race.floaters = [
      { text: "PURPLE DRIFT BOOST!", color: "#c77dff", t: 0.3, dur: 1.5, x: 0.5, y: 0.47 },
      { text: "SESAME STAR!", color: "#ffd60a", t: 0.55, dur: 1.5, x: 0.5, y: 0.56 },
    ];
    race.order = [...race.racers].sort((a, b) => b.dist - a.dist);
    race.playerPos = race.order.indexOf(p) + 1;
    app.race = race;
    app.screen = "shot-race";
  } else if (name === "cup") {
    app.mode = "cup";
    app.cupRace = 1;
    app.playerIdx = 0;
    const race = createRace({ trackDef: TRACKS[1], seed, mode: "cup", difficulty: DIFFICULTIES[1], playerIdx: 0 });
    simulate(race, 16);
    // Fabricate a finished race: player 2nd, cup points after race 2 of 4.
    const orderIdx = [1, 0, 4, 6, 2, 10, 3, 7, 5, 11, 8, 9];
    race.racers.forEach((r) => {
      const place = orderIdx.indexOf(r.idx);
      r.finished = true;
      r.finishTime = 121.4 + place * 2.37;
      r.dist = race.laps * race.track.length - place * 900;
      r.speed = MAX_SPEED * 0.5;
    });
    race.state = "finished";
    race.results = computeResults(race);
    race.playerFinishedAt = 2;
    race.coins = 18;
    race.typesCollected = new Set(Array.from({ length: 13 }, (_, i) => i));
    race.bestLap = 40.512;
    app.cupPoints = { 0: 27, 1: 30, 2: 14, 3: 11, 4: 20, 5: 6, 6: 17, 7: 9, 8: 3, 9: 2, 10: 13, 11: 5 };
    for (let i = 0; i < 90; i++) {
      race.confetti.push({
        x: (i * 0.618) % 1, y: ((i * 0.37) % 0.75),
        vx: 0, vy: 0, rot: i * 0.9, vr: 0,
        color: ["#e63946", "#ffd60a", "#2a9d8f", "#ff8fab", "#8ecae6"][i % 5],
      });
    }
    app.race = race;
    app.screen = "shot-cup";
  }
}

// ---- Autopilot self-test: drive a full race, report the evidence ----
const testMode = params.get("test") === "1";
let testStats = null;
if (testMode) {
  app.mode = "single";
  app.trackIdx = 1;
  startRace(1);
  testStats = { items: 0, driftBoosts: 0, coinsSeen: 0, spins: 0, bestPos: 12, worstPos: 1, steps: 0 };
}

function runTestFrame() {
  const race = app.race;
  for (let i = 0; i < 90 && race.state !== "finished" && testStats.steps < 30000; i++) {
    updateRace(race, 1 / 30, autopilotInput(race));
    testStats.steps++;
    for (const ev of race.events) {
      if (ev === "itemBox") testStats.items++;
      if (ev.startsWith("driftBoost")) testStats.driftBoosts++;
      if (ev === "spin") testStats.spins++;
    }
    race.events.length = 0;
    testStats.bestPos = Math.min(testStats.bestPos, race.playerPos);
    testStats.worstPos = Math.max(testStats.worstPos, race.playerPos);
  }
  if (race.state === "finished" || testStats.steps >= 30000) {
    const result = {
      finished: race.state === "finished",
      place: race.playerFinishedAt,
      time: Math.round(race.time * 10) / 10,
      lap: race.lap,
      lapTimes: race.lapTimes.map((v) => Math.round(v * 10) / 10),
      coins: race.coins,
      types: race.typesCollected.size,
      ...testStats,
    };
    window.__testResult = result;
    statusEl.textContent = `TESTDONE ${JSON.stringify(result)}`;
    document.title = `TESTDONE ${JSON.stringify(result)}`;
    testStats = null;
  }
}

function ensureDemoRace() {
  if (!app.demoRace || app.demoRace.state === "finished" || app.demoRace.time > 75) {
    app.demoRace = createRace({
      trackDef: TRACKS[app.demoTrack % TRACKS.length],
      seed: seed + app.demoTrack * 13,
      mode: "single",
      difficulty: DIFFICULTIES[1],
      playerIdx: app.demoTrack % 12,
    });
    app.demoTrack++;
    simulate(app.demoRace, 9);
  }
  return app.demoRace;
}

let lastTs = performance.now();
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = clamp((ts - lastTs) / 1000, 0, 0.05);
  lastTs = ts;
  const t = app.frozen ? app.frozenT : ts / 1000;
  app.buttons = [];

  if (testStats) runTestFrame();

  if (app.screen === "title" || app.screen === "setup" || app.screen === "help") {
    const demo = ensureDemoRace();
    if (!app.frozen) {
      updateRace(demo, dt, autopilotInput(demo));
      demo.events.length = 0;
      const seg = segmentAt(demo.track, demo.player.dist);
      app.skyOffset += seg.curve * (demo.player.speed / MAX_SPEED) * dt * 130;
    }
    renderRace(ctx, demo, app, t, { hud: false });
    if (app.screen === "title") drawTitle(ctx, app, t);
    else if (app.screen === "setup") drawSetup(ctx, app, t);
    else drawHelp(ctx, app, t);
    updateEngine(0, false, false);
  } else if (app.screen === "shot-cover") {
    renderRace(ctx, app.race, app, t, { hud: false, playerScale: 0.84, playerLift: 62 });
    drawCoverOverlay(ctx, t);
  } else if (app.screen === "shot-race") {
    renderRace(ctx, app.race, app, t);
  } else if (app.screen === "shot-cup") {
    renderRace(ctx, app.race, app, t, { hud: false, noTags: true });
    drawResults(ctx, app, app.race, t);
  } else if (app.screen === "cupfinal") {
    drawCupFinal(ctx, app, t);
    updateEngine(0, false, false);
  } else if (app.screen === "race" || app.screen === "results") {
    const race = app.race;
    if (!app.frozen && !app.paused && app.screen === "race") {
      const input = currentInput();
      itemQueued = false;
      updateRace(race, dt, input);
      drainEvents(race);
      const seg = segmentAt(race.track, race.player.dist);
      app.skyOffset += seg.curve * (race.player.speed / MAX_SPEED) * dt * 130;
      if (race.state === "finished" && race.finishT > 2.3) {
        applyRaceOutcome(race);
        app.screen = "results";
      }
    }
    renderRace(ctx, race, app, t, { hud: app.screen === "race", noTags: app.screen === "results" });
    if (app.screen === "results") drawResults(ctx, app, race, t);
    if (app.paused) drawPause(ctx, app, race);
    updateEngine(race.player.speed / MAX_SPEED, race.drift.active, app.screen === "race" && !app.paused);
  }
}

const shot = params.get("shot");
if (shot) stageShot(shot);
requestAnimationFrame(frame);
