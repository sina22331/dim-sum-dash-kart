// race.js — the simulation: 12-racer grid, player physics with drift boost
// and slipstream, rubber-banded AI, 8 usable items, dim sum pickups, laps,
// positions, cup points and finish order. Rendering lives in render.js;
// this file only moves numbers and queues events (sfx names) for main.js.

import { RACERS, ITEMS, DIM_SUM, CUP_POINTS, clamp, lerp, makeRng, overlap } from "./data.js";
import { buildTrack, segmentAt, SEG_LEN, PLAYER_Z } from "./track.js";

export const MAX_SPEED = 12000;
const CENTRIFUGAL = 0.31;

function makeRacer(idx, def, isPlayer, gridSlot) {
  const row = Math.floor(gridSlot / 2);
  return {
    idx, def, isPlayer,
    dist: -900 - row * 950,
    offset: gridSlot % 2 === 0 ? -0.46 : 0.46,
    speed: 0,
    steerVis: 0,
    finished: false, finishTime: null,
    item: null, rolling: 0, useTimer: 0,
    boostT: 0, starT: 0, shieldT: 0, spinT: 0, slowT: 0, magnetT: 0,
    targetOffset: 0, wanderT: 0, bumpCd: 0,
    skill: 0.94 + ((idx * 37) % 10) * 0.011,
  };
}

export function createRace(opts) {
  const { trackDef, seed = 1, mode = "single", difficulty, playerIdx = 0 } = opts;
  const track = buildTrack(trackDef, seed);
  const rng = makeRng(seed * 104729 + 17);
  const laps = mode === "endless" ? Infinity : trackDef.laps;

  // Grid order: shuffled rivals, player slotted 7th so the pack is in view.
  const order = RACERS.map((_, i) => i).filter((i) => i !== playerIdx);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  order.splice(6, 0, playerIdx);
  const racers = mode === "trial"
    ? [makeRacer(playerIdx, RACERS[playerIdx], true, 0)]
    : order.map((racerIdx, slot) => makeRacer(racerIdx, RACERS[racerIdx], racerIdx === playerIdx, slot));
  if (mode === "trial") { racers[0].dist = -700; racers[0].offset = 0; }
  const player = racers.find((r) => r.isPlayer);

  return {
    track, trackDef, mode, difficulty, laps, rng, racers, player,
    state: "countdown", countT: 3.6, lastCount: 4,
    time: 0, lap: 1, lapStart: 0, lapTimes: [], bestLap: null,
    coins: 0, typesCollected: new Set(),
    drift: { active: false, dir: 0, charge: 0, tier: 0 },
    slipCharge: 0, blindT: 0, shake: 0, finishT: 0,
    order: [...racers], playerPos: mode === "trial" ? 1 : 7, prevPos: 7,
    projectiles: [], slicks: [], particles: [], floaters: [], confetti: [],
    banner: null, events: [], results: null, playerFinishedAt: null,
    raceSeed: seed,
  };
}

export function topSpeedFor(race, racer) {
  const stat = 0.93 + racer.def.speed * 0.013;
  let top = MAX_SPEED * stat;
  if (racer.isPlayer) top *= 1 + Math.min(10, race.coins) * 0.004;
  if (racer.boostT > 0 || racer.starT > 0) top *= 1.42;
  if (racer.slowT > 0) top *= 0.55;
  return top;
}

function floater(race, text, color = "#ffd60a", x = 0.5, y = 0.38) {
  race.floaters.push({ text, color, t: 0, dur: 1.5, x, y });
}

function banner(race, title, sub = "") {
  race.banner = { title, sub, t: 0, dur: 2.4 };
}

export function spinRacer(race, racer, byPlayer = false) {
  if (racer.starT > 0) return false;
  if (racer.shieldT > 0) {
    racer.shieldT = 0;
    if (racer.isPlayer) { floater(race, "TEA SHIELD BLOCKED IT!", "#7bf1d3"); race.events.push("shieldPop"); }
    return false;
  }
  if (racer.spinT > 0) return false;
  racer.spinT = 1.15;
  racer.boostT = 0;
  if (racer.isPlayer) {
    race.shake = Math.max(race.shake, 0.55);
    floater(race, "SPUN OUT!", "#ff8fab");
    race.events.push("spin");
  } else if (byPlayer) {
    floater(race, `${racer.def.short} SPUN!`, "#ffd60a", 0.5, 0.3);
    race.events.push("hit");
  }
  return true;
}

// Position-weighted roulette: leaders get mild items, the back gets comebacks.
function rollItem(race, racer) {
  const pos = race.order.indexOf(racer) + 1;
  const weights = ITEMS.map((item) => {
    const want = pos <= 3 ? 6 - item.power : pos <= 7 ? 4 : item.power + 1;
    return Math.max(0.4, want);
  });
  let total = weights.reduce((a, b) => a + b, 0);
  let pick = race.rng() * total;
  for (let i = 0; i < ITEMS.length; i++) {
    pick -= weights[i];
    if (pick <= 0) return ITEMS[i];
  }
  return ITEMS[0];
}

export function useItem(race, racer) {
  if (!racer.item || racer.spinT > 0) return;
  const item = racer.item;
  racer.item = null;
  const isP = racer.isPlayer;
  const ahead = race.racers
    .filter((r) => r !== racer && r.dist > racer.dist)
    .sort((a, b) => a.dist - b.dist);
  switch (item.id) {
    case "chili":
      racer.boostT = Math.max(racer.boostT, 2.3);
      if (isP) { floater(race, "CHILI OIL BOOST!", "#ff9770"); race.events.push("boost"); }
      break;
    case "slick":
      race.slicks.push({ dist: racer.dist - 500, offset: racer.offset, owner: racer, ttl: 26 });
      if (isP) floater(race, "SOY SLICK DROPPED", "#c77dff");
      break;
    case "shield":
      racer.shieldT = 14;
      if (isP) { floater(race, "TEA SHIELD UP", "#7bf1d3"); race.events.push("itemBox"); }
      break;
    case "ginger": {
      const target = ahead.find((r) => r.dist - racer.dist < 9500);
      if (target) spinRacer(race, target, isP);
      else if (isP) floater(race, "GINGER SNAP MISSED", "#f4a259");
      if (isP) race.events.push("hit");
      break;
    }
    case "star":
      racer.starT = 6.5;
      racer.boostT = Math.max(racer.boostT, 6.5);
      if (isP) { floater(race, "SESAME STAR!", "#ffd60a"); race.events.push("boost"); }
      break;
    case "dart":
      race.projectiles.push({ dist: racer.dist + 500, offset: racer.offset, owner: racer, speed: racer.speed + 9500, ttl: 2.6 });
      if (isP) race.events.push("dart");
      break;
    case "steam": {
      let hit = 0;
      for (const r of ahead) {
        if (r.dist - racer.dist < 27000 && r.starT <= 0 && r.shieldT <= 0) {
          r.slowT = Math.max(r.slowT, 3.2);
          if (r.isPlayer) race.blindT = Math.max(race.blindT, 2.4);
          hit++;
        }
      }
      if (isP) { floater(race, `STEAM CLOUD x${hit}`, "#e9f0f5"); race.events.push("steam"); }
      break;
    }
    case "coin": {
      racer.magnetT = 4.5;
      if (isP) {
        let got = 0;
        for (const seg of race.track.segments) {
          for (const p of seg.pickups) {
            if (p.kind !== "dimsum" || p.taken > 0) continue;
            let dz = seg.index * SEG_LEN - ((racer.dist % race.track.length) + race.track.length) % race.track.length;
            if (dz < -race.track.length / 2) dz += race.track.length;
            if (dz > -1000 && dz < 9000) { collectDimSum(race, p, false); got++; }
          }
        }
        floater(race, got ? `LUCKY COIN +${got} DIM SUM` : "LUCKY COIN MAGNET", "#ffd60a");
        race.events.push("coin");
      }
      break;
    }
  }
}

function collectDimSum(race, pickup, announce = true) {
  pickup.taken = 25;
  race.coins++;
  const isNew = !race.typesCollected.has(pickup.type);
  race.typesCollected.add(pickup.type);
  if (announce) {
    floater(race, isNew ? `+1 ${DIM_SUM[pickup.type]} (${race.typesCollected.size}/24)` : `+1 ${DIM_SUM[pickup.type]}`, "#ffe9a8", 0.5, 0.62);
    race.events.push("coin");
  }
}

function checkPickups(race, racer) {
  const len = race.track.length;
  const z = ((racer.dist % len) + len) % len;
  const baseIdx = Math.floor(z / SEG_LEN);
  const segs = race.track.segments;
  for (let k = -1; k <= 2; k++) {
    const seg = segs[(baseIdx + k + segs.length) % segs.length];
    for (const p of seg.pickups) {
      if (p.taken > 0) continue;
      const reach = racer.isPlayer && racer.magnetT > 0 && p.kind === "dimsum" ? 1.6 : 0.44;
      if (!overlap(racer.offset, 0.5, p.offset, 0.5, reach * 2)) continue;
      if (p.kind === "box") {
        if (racer.item || racer.rolling > 0) continue;
        p.taken = 7;
        if (racer.isPlayer) {
          racer.rolling = 0.95;
          race.events.push("itemBox");
        } else {
          racer.item = rollItem(race, racer);
          racer.useTimer = 1.2 + race.rng() * 3.5 / race.difficulty.aiItem;
        }
      } else if (racer.isPlayer) {
        collectDimSum(race, p);
      }
    }
  }
}

function updatePlayer(race, dt, input) {
  const p = race.player;
  const seg = segmentAt(race.track, p.dist + PLAYER_Z);
  const speedRatio = p.speed / MAX_SPEED;
  const top = topSpeedFor(race, p);
  const steerInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  p.steerVis = lerp(p.steerVis, steerInput, Math.min(1, dt * 9));

  // Drift: hold Shift while steering at speed; charge tiers, release to boost.
  const drift = race.drift;
  if (p.spinT > 0) {
    drift.active = false; drift.charge = 0; drift.tier = 0;
  } else if (!drift.active && input.drift && steerInput !== 0 && p.speed > MAX_SPEED * 0.42 && Math.abs(p.offset) < 1.05) {
    drift.active = true;
    drift.dir = steerInput;
    drift.charge = 0;
    drift.tier = 0;
  } else if (drift.active) {
    if (!input.drift || p.speed < MAX_SPEED * 0.3) {
      if (drift.tier >= 1) {
        p.boostT = Math.max(p.boostT, 0.55 + drift.tier * 0.5);
        floater(race, drift.tier >= 3 ? "PURPLE DRIFT BOOST!" : drift.tier === 2 ? "ORANGE DRIFT BOOST!" : "DRIFT BOOST!", ["#8ecae6", "#8ecae6", "#fb8500", "#c77dff"][drift.tier]);
        race.events.push(`driftBoost${drift.tier}`);
      }
      drift.active = false; drift.charge = 0; drift.tier = 0;
    } else {
      const inCurve = Math.sign(seg.curve) === drift.dir && Math.abs(seg.curve) > 1.5;
      drift.charge += dt * (inCurve ? 1.35 : 0.85);
      drift.tier = drift.charge > 2.3 ? 3 : drift.charge > 1.4 ? 2 : drift.charge > 0.65 ? 1 : 0;
    }
  }

  const handling = 0.82 + p.def.handling * 0.045;
  let dx = dt * 2.15 * speedRatio * handling;
  if (drift.active) dx *= 1.45;
  if (p.spinT <= 0) {
    if (input.left) p.offset -= dx;
    if (input.right) p.offset += dx;
    if (drift.active) p.offset += drift.dir * dt * 0.55 * speedRatio;
  }
  // Centrifugal push out of corners; drifting resists it.
  const push = dx * speedRatio * seg.curve * CENTRIFUGAL * (drift.active ? 0.35 : 1);
  p.offset -= push;

  const offRoad = Math.abs(p.offset) > 1;
  if (p.spinT > 0) {
    p.speed = Math.max(0, p.speed - MAX_SPEED * 1.5 * dt);
  } else if (input.up) {
    const accel = (MAX_SPEED / (5.6 - p.def.accel * 0.22)) * (p.boostT > 0 ? 1.7 : 1);
    p.speed += accel * dt;
  } else if (input.down) {
    p.speed -= MAX_SPEED * 0.95 * dt;
  } else {
    p.speed -= MAX_SPEED / 6.5 * dt;
  }
  if (offRoad && p.speed > MAX_SPEED * 0.3) {
    // Deep off-road (|offset| > 1.6) bogs down much harder than the verge.
    p.speed -= MAX_SPEED * (Math.abs(p.offset) > 1.6 ? 1.75 : 0.85) * dt;
    race.shake = Math.max(race.shake, 0.16);
    if (race.rng() < 0.5) spawnParticle(race, p.dist - 200, p.offset, "dust");
  }
  p.speed = clamp(p.speed, 0, top);
  p.offset = clamp(p.offset, -2.45, 2.45);
  p.dist += p.speed * dt;

  // Slipstream: tuck in behind a rival to charge a small boost.
  let drafting = false;
  for (const r of race.racers) {
    if (r === p) continue;
    const dz = r.dist - p.dist;
    if (dz > 600 && dz < 3000 && Math.abs(r.offset - p.offset) < 0.32 && p.speed > MAX_SPEED * 0.55) drafting = true;
  }
  if (drafting && p.boostT <= 0) {
    race.slipCharge += dt;
    if (race.slipCharge > 1.15) {
      race.slipCharge = 0;
      p.boostT = Math.max(p.boostT, 0.9);
      floater(race, "SLIPSTREAM BOOST!", "#8ecae6");
      race.events.push("boost");
    }
  } else {
    race.slipCharge = Math.max(0, race.slipCharge - dt * 1.6);
  }

  if (input.itemPressed) useItem(race, p);
  checkPickups(race, p);
  if (p.rolling > 0) {
    p.rolling -= dt;
    if (Math.floor(p.rolling * 14) !== Math.floor((p.rolling + dt) * 14)) race.events.push("rouletteTick");
    if (p.rolling <= 0) {
      p.item = rollItem(race, p);
      floater(race, p.item.name.toUpperCase(), "#ffe9a8", 0.82, 0.24);
    }
  }
}

function updateAI(race, dt, racer) {
  const seg = segmentAt(race.track, racer.dist + PLAYER_Z);
  const aheadSeg = segmentAt(race.track, racer.dist + PLAYER_Z + SEG_LEN * 14);
  let target = MAX_SPEED * race.difficulty.aiSpeed * racer.skill * (0.93 + racer.def.speed * 0.013);
  // Rubber-banding keeps the pack honest but beatable.
  const gap = racer.dist - race.player.dist;
  if (gap > 26000) target *= 0.93;
  else if (gap < -26000) target *= 1.06;
  else if (gap < -9000) target *= 1.03;
  if (Math.abs(aheadSeg.curve) >= 5) target *= 0.86;
  else if (Math.abs(aheadSeg.curve) >= 3.5) target *= 0.93;
  if (racer.boostT > 0 || racer.starT > 0) target *= 1.38;
  if (racer.slowT > 0) target *= 0.55;
  if (racer.spinT > 0) target = MAX_SPEED * 0.08;
  if (racer.finished) target = Math.min(target, MAX_SPEED * 0.55);

  const accel = MAX_SPEED / 5.2;
  racer.speed += clamp(target - racer.speed, -accel * 1.6 * dt, accel * dt);
  racer.speed = clamp(racer.speed, 0, MAX_SPEED * 1.5);

  // Lane choice: wander, dodge slicks, avoid running into the kart ahead.
  racer.wanderT -= dt;
  if (racer.wanderT <= 0) {
    racer.wanderT = 1.6 + race.rng() * 2.6;
    racer.targetOffset = clamp((race.rng() * 2 - 1) * 0.72 - seg.curve * 0.06, -0.85, 0.85);
  }
  for (const s of race.slicks) {
    const dz = s.dist - racer.dist;
    if (dz > 0 && dz < 3200 && Math.abs(s.offset - racer.offset) < 0.5) {
      racer.targetOffset = clamp(s.offset + (racer.offset >= s.offset ? 0.85 : -0.85), -0.9, 0.9);
    }
  }
  for (const other of race.racers) {
    if (other === racer) continue;
    const dz = other.dist - racer.dist;
    if (dz > 0 && dz < 1500 && Math.abs(other.offset - racer.offset) < 0.42) {
      racer.targetOffset = clamp(racer.offset + (racer.offset >= other.offset ? 0.6 : -0.6), -0.9, 0.9);
      if (racer.starT <= 0) racer.speed = Math.min(racer.speed, other.speed * 1.01);
    }
  }
  const steerRate = dt * 1.15 * (racer.speed / MAX_SPEED);
  racer.offset += clamp(racer.targetOffset - racer.offset, -steerRate, steerRate);
  racer.offset -= (dt * 2 * (racer.speed / MAX_SPEED)) * (racer.speed / MAX_SPEED) * seg.curve * CENTRIFUGAL * 0.55;
  racer.offset = clamp(racer.offset, -1.25, 1.25);
  racer.steerVis = clamp((racer.targetOffset - racer.offset) * 2.2, -1, 1);
  racer.dist += racer.speed * dt;

  checkPickups(race, racer);
  if (racer.item) {
    racer.useTimer -= dt;
    if (racer.useTimer <= 0) useItem(race, racer);
  }
}

function spawnParticle(race, dist, offset, kind, color = null) {
  race.particles.push({
    dist, offset, kind, color,
    rise: 0, life: 0, dur: kind === "spark" ? 0.4 : 0.9,
    vx: (race.rng() - 0.5) * 0.7,
  });
  if (race.particles.length > 260) race.particles.splice(0, race.particles.length - 260);
}

function updateCollisions(race) {
  const p = race.player;
  for (const r of race.racers) {
    if (r === p || r.bumpCd > 0) continue;
    const dz = Math.abs(r.dist - p.dist);
    if (dz < 330 && overlap(p.offset, 0.52, r.offset, 0.52, 0.9)) {
      if (p.starT > 0) {
        if (spinRacer(race, r, true)) floater(race, "STAR BUMP!", "#ffd60a", 0.5, 0.3);
        r.bumpCd = 1.2;
      } else if (r.starT > 0) {
        spinRacer(race, p);
        r.bumpCd = 1.2;
      } else {
        const pushDir = p.offset >= r.offset ? 1 : -1;
        p.offset = clamp(p.offset + pushDir * 0.16, -2.45, 2.45);
        r.offset = clamp(r.offset - pushDir * 0.12, -1.25, 1.25);
        if (p.speed > r.speed) p.speed = Math.max(r.speed * 0.94, p.speed * 0.9);
        race.shake = Math.max(race.shake, 0.3);
        race.events.push("hit");
        r.bumpCd = 0.7;
      }
    }
  }
  // Soy slicks spin whoever crosses them (owner is immune briefly by distance).
  for (const s of race.slicks) {
    for (const r of race.racers) {
      if (r === s.owner && race.time - (s.bornAt || 0) < 2.5) continue;
      if (Math.abs(r.dist - s.dist) < 300 && Math.abs(r.offset - s.offset) < 0.42 && r.speed > MAX_SPEED * 0.25) {
        if (spinRacer(race, r, s.owner.isPlayer)) s.ttl = 0;
      }
    }
  }
  // Chopstick darts fly forward and spin the first kart they meet.
  for (const d of race.projectiles) {
    for (const r of race.racers) {
      if (r === d.owner) continue;
      if (Math.abs(r.dist - d.dist) < 420 && Math.abs(r.offset - d.offset) < 0.45) {
        spinRacer(race, r, d.owner.isPlayer);
        d.ttl = 0;
        break;
      }
    }
  }
}

export function computeResults(race) {
  const sorted = [...race.racers].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.dist - a.dist;
  });
  return sorted.map((racer, i) => ({
    racer, place: i + 1,
    points: CUP_POINTS[i] || 0,
    time: racer.finished ? racer.finishTime : null,
  }));
}

export function updateRace(race, dt, input) {
  dt = Math.min(dt, 0.05);
  // Ambient timers always tick so staged scenes can animate.
  for (const f of race.floaters) f.t += dt;
  race.floaters = race.floaters.filter((f) => f.t < f.dur);
  if (race.banner) { race.banner.t += dt; if (race.banner.t > race.banner.dur) race.banner = null; }
  race.shake = Math.max(0, race.shake - dt * 1.8);
  race.blindT = Math.max(0, race.blindT - dt);
  for (const pt of race.particles) { pt.life += dt; pt.rise += dt; pt.offset += pt.vx * dt; }
  race.particles = race.particles.filter((pt) => pt.life < pt.dur);
  for (const c of race.confetti) { c.y += c.vy * dt; c.x += c.vx * dt; c.rot += c.vr * dt; }
  race.confetti = race.confetti.filter((c) => c.y < 1.1);

  if (race.state === "countdown") {
    race.countT -= dt;
    const n = Math.ceil(race.countT - 0.6);
    if (n < race.lastCount && n >= 1) { race.lastCount = n; race.events.push("countBeep"); }
    if (race.countT <= 0.6 && race.state === "countdown") {
      race.state = "racing";
      race.lapStart = 0;
      banner(race, "GO!", `${race.trackDef.name} — ${race.mode === "endless" ? "endless laps" : `${race.laps} laps`}`);
      race.events.push("goBeep");
    }
    return;
  }
  if (race.state === "finished") {
    race.finishT += dt;
    for (const r of race.racers) {
      r.speed = Math.max(MAX_SPEED * 0.35, r.speed - MAX_SPEED * 0.2 * dt);
      r.dist += r.speed * dt;
    }
    return;
  }

  race.time += dt;
  const p = race.player;
  updatePlayer(race, dt, input);
  for (const r of race.racers) if (!r.isPlayer) updateAI(race, dt, r);
  updateCollisions(race);

  for (const r of race.racers) {
    r.boostT = Math.max(0, r.boostT - dt);
    r.starT = Math.max(0, r.starT - dt);
    r.shieldT = Math.max(0, r.shieldT - dt);
    r.spinT = Math.max(0, r.spinT - dt);
    r.slowT = Math.max(0, r.slowT - dt);
    r.magnetT = Math.max(0, r.magnetT - dt);
    r.bumpCd = Math.max(0, r.bumpCd - dt);
    // Steam trails from every steamer kart.
    if (r.speed > MAX_SPEED * 0.25 && race.rng() < dt * 14) {
      spawnParticle(race, r.dist - 320, r.offset + (race.rng() - 0.5) * 0.24, "steam");
    }
  }
  if (race.drift.active) {
    const colors = ["#ffffff", "#8ecae6", "#fb8500", "#c77dff"];
    for (const s of [-1, 1]) spawnParticle(race, p.dist - 260, p.offset + s * 0.3, "spark", colors[race.drift.tier]);
  }
  if (p.boostT > 0 && race.rng() < dt * 30) {
    spawnParticle(race, p.dist - 380, p.offset + (race.rng() - 0.5) * 0.4, "flame");
  }

  for (const d of race.projectiles) { d.dist += d.speed * dt; d.ttl -= dt; }
  race.projectiles = race.projectiles.filter((d) => d.ttl > 0);
  for (const s of race.slicks) { if (s.bornAt === undefined) s.bornAt = race.time; s.ttl -= dt; }
  race.slicks = race.slicks.filter((s) => s.ttl > 0);
  for (const seg of race.track.segments) {
    for (const pk of seg.pickups) if (pk.taken > 0) pk.taken -= dt;
  }

  // Positions and lap bookkeeping.
  race.order = [...race.racers].sort((a, b) => b.dist - a.dist);
  race.prevPos = race.playerPos;
  race.playerPos = race.order.indexOf(p) + 1;
  if (race.playerPos < race.prevPos && race.mode !== "trial") {
    floater(race, `${race.playerPos}${["", "st", "nd", "rd"][race.playerPos] || "th"} PLACE!`, "#7bf1d3", 0.5, 0.3);
    race.events.push("positionUp");
  }

  const lapNow = Math.max(1, Math.floor(p.dist / race.track.length) + 1);
  if (lapNow > race.lap) {
    const lapTime = race.time - race.lapStart;
    race.lapTimes.push(lapTime);
    if (race.bestLap == null || lapTime < race.bestLap) race.bestLap = lapTime;
    race.lapStart = race.time;
    race.lap = lapNow;
    if (race.mode !== "endless" && race.lap === race.laps) {
      banner(race, "FINAL LAP!", `Best lap so far — keep pushing`);
      race.events.push("finalLap");
    } else if (race.mode === "endless") {
      banner(race, `LAP ${race.lap}`, `${race.coins} dim sum collected`);
      race.events.push("lap");
    } else {
      banner(race, `LAP ${race.lap}/${race.laps}`, "");
      race.events.push("lap");
    }
  }

  for (const r of race.racers) {
    if (!r.finished && r.dist >= race.laps * race.track.length) {
      r.finished = true;
      r.finishTime = race.time;
    }
  }
  if (p.finished && race.state === "racing") {
    race.state = "finished";
    race.finishT = 0;
    race.results = computeResults(race);
    race.playerFinishedAt = race.results.find((r) => r.racer.isPlayer).place;
    banner(race, race.playerFinishedAt === 1 ? "YOU WIN!" : `FINISHED ${race.playerFinishedAt}${["", "st", "nd", "rd"][race.playerFinishedAt] || "th"}!`, "");
    race.events.push("finish");
    for (let i = 0; i < 130; i++) {
      race.confetti.push({
        x: race.rng(), y: -0.1 - race.rng() * 0.4,
        vx: (race.rng() - 0.5) * 0.08, vy: 0.25 + race.rng() * 0.35,
        rot: race.rng() * 6.28, vr: (race.rng() - 0.5) * 9,
        color: ["#e63946", "#ffd60a", "#2a9d8f", "#ff8fab", "#8ecae6"][i % 5],
      });
    }
  }
}
