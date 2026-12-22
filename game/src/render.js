// render.js — pseudo-3D segment renderer plus the full race HUD: sky and
// parallax hills, the road with rumble strips and fog, scenery, pickups,
// rival karts, particles, minimap, standings tower, item slot and banners.

import { VIEW_W as W, VIEW_H as H, ITEMS, clamp, lerp, formatTime } from "./data.js";
import { SEG_LEN, ROAD_W, CAM_H, CAM_DEPTH, PLAYER_Z, DRAW_DIST, FOG_DENSITY, segmentAt, project } from "./track.js";
import { rr, panel, text, outlinedText, drawKart, drawItemIcon, drawItemBox, drawDimSumPickup, drawScenery } from "./art.js";

const KART_WORLD_W = 780;
const SCENERY_H = { lantern: 1850, steamer: 1550, bamboo: 2400, stall: 1700, teapot: 1500, sign: 2050, neon: 2050, umbrella: 1650, boat: 1950 };
let frameId = 0;

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function drawSky(ctx, race, app, t) {
  const pal = race.trackDef;
  const grad = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  grad.addColorStop(0, pal.sky[0]);
  grad.addColorStop(0.55, pal.sky[1]);
  grad.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Sun / moon with a soft halo
  const sunX = W * 0.76 - (app.skyOffset * 0.4 % W) * 0.2;
  const halo = ctx.createRadialGradient(sunX, pal.sunY, 8, sunX, pal.sunY, 150);
  halo.addColorStop(0, pal.sun);
  halo.addColorStop(0.25, "rgba(255,244,190,0.55)");
  halo.addColorStop(1, "rgba(255,244,190,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 160, pal.sunY - 160, 320, 320);
  ctx.beginPath(); ctx.arc(sunX, pal.sunY, 42, 0, Math.PI * 2);
  ctx.fillStyle = pal.sun; ctx.fill();
  // Drifting clouds (deterministic layout, parallax by skyOffset)
  ctx.fillStyle = pal.id === "neon" ? "rgba(160,180,230,0.16)" : "rgba(255,255,255,0.82)";
  for (let i = 0; i < 9; i++) {
    const cx = ((i * 337 + 90 - app.skyOffset * (0.25 + (i % 3) * 0.12)) % (W + 360) + W + 360) % (W + 360) - 180;
    const cy = 46 + (i * 53) % 150;
    const s = 0.7 + (i % 4) * 0.22;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -12, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * s, cy + oy * s, r * s * 1.5, r * s * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (pal.id === "neon") {
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173 + 41) % W, sy = (i * 97 + 13) % 240;
      ctx.fillRect(sx, sy, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
    }
  }
  // Far hills, city skyline, near hills — three parallax layers.
  const horizon = H * 0.585;
  const layer = (color, base, amp, freq, off) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, horizon + 4);
    for (let x = 0; x <= W; x += 32) {
      const y = base - Math.abs(Math.sin((x + off) * freq)) * amp - Math.sin((x + off) * freq * 2.7) * amp * 0.3;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, horizon + 4);
    ctx.closePath(); ctx.fill();
  };
  layer(pal.hillsFar, horizon - 46, 92, 0.0042, app.skyOffset * 0.55);
  // Skyline silhouettes with lit windows
  const skyOff = ((app.skyOffset * 0.85) % 128 + 128) % 128;
  for (let i = -1; i < 12; i++) {
    const bx = i * 128 - skyOff;
    const bh = 74 + ((i * 61 + 1280) % 90);
    const bw = 74 + ((i * 37 + 640) % 40);
    ctx.fillStyle = pal.hillsFar;
    ctx.fillRect(bx, horizon - bh, bw, bh + 4);
    ctx.fillStyle = pal.id === "neon" ? "rgba(255,209,102,0.9)" : "rgba(255,243,199,0.55)";
    for (let wy = 0; wy < 5; wy++) {
      for (let wx = 0; wx < 4; wx++) {
        if ((i * 13 + wy * 7 + wx * 3) % 3 !== 0) ctx.fillRect(bx + 9 + wx * (bw / 4.4), horizon - bh + 12 + wy * (bh / 5.6), 6, 8);
      }
    }
  }
  layer(pal.hillsNear, horizon + 2, 44, 0.006, app.skyOffset * 1.25);
  // Ground base under the road so crests never show sky through the foreground.
  ctx.fillStyle = pal.ground[1];
  ctx.fillRect(0, horizon + 2, W, H - horizon);
}

function renderSegment(ctx, pal, x1, y1, w1, x2, y2, w2, colorIdx, fog) {
  const r1 = w1 / 5.2, r2 = w2 / 5.2;
  const l1 = w1 / 28, l2 = w2 / 28;
  ctx.fillStyle = pal.ground[colorIdx];
  ctx.fillRect(0, y2, W, y1 - y2);
  polygon(ctx, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, pal.rumble[colorIdx]);
  polygon(ctx, x1 + w1 + r1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + r2, y2, pal.rumble[colorIdx]);
  polygon(ctx, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, pal.road[colorIdx]);
  if (colorIdx === 0) {
    for (const laneX of [-1 / 3, 1 / 3]) {
      polygon(ctx,
        x1 + laneX * w1 - l1 / 2, y1, x1 + laneX * w1 + l1 / 2, y1,
        x2 + laneX * w2 + l2 / 2, y2, x2 + laneX * w2 - l2 / 2, y2, pal.lane);
    }
  }
  if (fog > 0.02) {
    ctx.fillStyle = pal.fog;
    ctx.globalAlpha = fog;
    ctx.fillRect(0, y2, W, y1 - y2);
    ctx.globalAlpha = 1;
  }
}

function spritePos(seg, percent, offset) {
  const scale = lerp(seg.p1.screen.scale, seg.p2.screen.scale, percent);
  const x = lerp(seg.p1.screen.x, seg.p2.screen.x, percent) + scale * offset * ROAD_W * (W / 2);
  const y = lerp(seg.p1.screen.y, seg.p2.screen.y, percent);
  return { scale, x, y };
}

export function renderRace(ctx, race, app, t, opts = {}) {
  const pal = race.trackDef;
  const track = race.track;
  const p = race.player;
  frameId++;
  ctx.save();
  if (race.shake > 0.01) {
    ctx.translate((Math.random() - 0.5) * race.shake * 22, (Math.random() - 0.5) * race.shake * 16);
  }
  drawSky(ctx, race, app, t);

  const position = ((p.dist % track.length) + track.length) % track.length;
  const baseSegment = segmentAt(track, position);
  const basePercent = (position % SEG_LEN) / SEG_LEN;
  const playerSegment = segmentAt(track, position + PLAYER_Z);
  const playerPercent = ((position + PLAYER_Z) % SEG_LEN) / SEG_LEN;
  const playerY = lerp(playerSegment.p1.world.y, playerSegment.p2.world.y, playerPercent);
  const cameraZ = position - PLAYER_Z;

  // Assign racers to segments for back-to-front drawing.
  for (const seg of track.segments) seg.cars.length = 0;
  for (const r of race.racers) {
    if (r.isPlayer) continue;
    const z = ((r.dist % track.length) + track.length) % track.length;
    const seg = segmentAt(track, z);
    r.renderPercent = (z % SEG_LEN) / SEG_LEN;
    seg.cars.push(r);
  }

  let maxy = H;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  const drawn = [];
  for (let n = 0; n < DRAW_DIST; n++) {
    const segment = track.segments[(baseSegment.index + n) % track.segments.length];
    segment.looped = segment.index < baseSegment.index;
    segment.fog = Math.pow(n / DRAW_DIST, 2) * (FOG_DENSITY / 6);
    segment.clip = maxy;
    segment.drawnFrame = frameId;
    const loopZ = segment.looped ? track.length : 0;
    project(segment.p1, p.offset * ROAD_W - x, playerY + CAM_H, cameraZ - loopZ, W, H);
    project(segment.p2, p.offset * ROAD_W - x - dx, playerY + CAM_H, cameraZ - loopZ, W, H);
    x += dx;
    dx += segment.curve;
    if (segment.p1.camera.z <= CAM_DEPTH || segment.p2.screen.y >= segment.p1.screen.y || segment.p2.screen.y >= maxy) continue;
    renderSegment(ctx, pal,
      segment.p1.screen.x, segment.p1.screen.y, segment.p1.screen.w,
      segment.p2.screen.x, segment.p2.screen.y, segment.p2.screen.w,
      segment.color, segment.fog);
    maxy = segment.p1.screen.y;
    drawn.push(segment);
  }

  // Sprites, pickups and rival karts, far to near, clipped by the road crest.
  for (let n = drawn.length - 1; n >= 0; n--) {
    const segment = drawn[n];
    const fogA = 1 - segment.fog * 0.75;
    for (const sprite of segment.sprites) {
      const pos = spritePos(segment, 0, sprite.offset);
      if (sprite.type === "gantry" || sprite.type === "arch") {
        const hgt = segment.p1.screen.w * 0.8;
        if (hgt < 26) continue;
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, W, segment.clip); ctx.clip();
        ctx.globalAlpha = fogA;
        drawScenery(ctx, sprite.type, segment.p1.screen.x, segment.p1.screen.y, hgt, pal, t);
        ctx.restore();
      } else {
        const hgt = pos.scale * SCENERY_H[sprite.type] * (W / 2);
        if (hgt < 7 || pos.x < -260 || pos.x > W + 260) continue;
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, W, segment.clip); ctx.clip();
        ctx.globalAlpha = fogA;
        drawScenery(ctx, sprite.type, pos.x, pos.y, hgt, pal, t);
        ctx.restore();
      }
    }
    for (const pickup of segment.pickups) {
      if (pickup.taken > 0) continue;
      const pos = spritePos(segment, 0.5, pickup.offset);
      const w = pos.scale * (pickup.kind === "box" ? 640 : 540) * (W / 2);
      if (w < 6) continue;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, segment.clip); ctx.clip();
      ctx.globalAlpha = fogA;
      if (pickup.kind === "box") drawItemBox(ctx, pos.x, pos.y - w * 0.62, w, t);
      else drawDimSumPickup(ctx, pos.x, pos.y - w * 0.5, w, pickup.type, t);
      ctx.restore();
    }
    // Soy slicks lying on this segment
    for (const s of race.slicks) {
      const z = ((s.dist % track.length) + track.length) % track.length;
      if (segmentAt(track, z) !== segment) continue;
      const pos = spritePos(segment, (z % SEG_LEN) / SEG_LEN, s.offset);
      const w = pos.scale * 900 * (W / 2);
      if (w < 8) continue;
      ctx.save();
      ctx.globalAlpha = 0.88 * fogA;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, w * 0.5, w * 0.16, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#3a0ca3"; ctx.fill();
      ctx.beginPath();
      ctx.ellipse(pos.x - w * 0.16, pos.y - w * 0.04, w * 0.2, w * 0.06, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.fill();
      ctx.restore();
    }
    for (const r of segment.cars) {
      const pos = spritePos(segment, r.renderPercent || 0, r.offset);
      const w = pos.scale * KART_WORLD_W * (W / 2);
      if (w < 9 || pos.x < -320 || pos.x > W + 320) continue;
      const dz = r.dist - p.dist;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, segment.clip + w * 0.2); ctx.clip();
      ctx.globalAlpha = fogA;
      drawKart(ctx, pos.x, pos.y, w, r.def, {
        steer: r.steerVis,
        spin: r.spinT > 0 ? (1.15 - r.spinT) * 9 : 0,
        bob: Math.abs(Math.sin(t * 11 + r.idx * 2)) * (r.speed > 600 ? 1 : 0),
        star: r.starT > 0, shield: r.shieldT > 0,
        nameTag: !opts.noTags && dz > 0 && dz < 9000 && w > 112 && pos.x > 80 && pos.x < W - 80 ? r.def.short : null,
        t,
      });
      ctx.restore();
    }
    // Particles anchored in the world (steam, sparks, flames, dust)
    for (const pt of race.particles) {
      const z = ((pt.dist % track.length) + track.length) % track.length;
      if (segmentAt(track, z) !== segment) continue;
      const pos = spritePos(segment, (z % SEG_LEN) / SEG_LEN, pt.offset);
      const base = pos.scale * 620 * (W / 2);
      if (base < 3) continue;
      const lifeT = pt.life / pt.dur;
      ctx.save();
      if (pt.kind === "steam") {
        ctx.globalAlpha = 0.5 * (1 - lifeT) * fogA;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y - base * (0.25 + pt.rise * 0.75), base * (0.16 + lifeT * 0.3), 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff"; ctx.fill();
      } else if (pt.kind === "spark") {
        ctx.globalAlpha = (1 - lifeT) * fogA;
        ctx.strokeStyle = pt.color || "#8ecae6";
        ctx.lineWidth = Math.max(1.5, base * 0.05);
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y - base * 0.06);
        ctx.lineTo(pos.x - pt.vx * base * 0.7, pos.y - base * (0.1 + lifeT * 0.3));
        ctx.stroke();
      } else if (pt.kind === "flame") {
        ctx.globalAlpha = 0.85 * (1 - lifeT) * fogA;
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y - base * 0.16, base * 0.14 * (1 - lifeT * 0.5), base * 0.3 * (1 - lifeT), 0, 0, Math.PI * 2);
        ctx.fillStyle = lifeT < 0.4 ? "#ffd60a" : "#fb8500"; ctx.fill();
      } else {
        ctx.globalAlpha = 0.45 * (1 - lifeT) * fogA;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y - base * 0.12, base * (0.14 + lifeT * 0.26), 0, Math.PI * 2);
        ctx.fillStyle = "#d8c3a5"; ctx.fill();
      }
      ctx.restore();
    }
  }

  // Chopstick darts in flight
  for (const d of race.projectiles) {
    const dz = d.dist - p.dist;
    if (dz < -400 || dz > 26000) continue;
    const seg = segmentAt(track, ((d.dist % track.length) + track.length) % track.length);
    if (seg.drawnFrame !== frameId) continue;
    const pos = spritePos(seg, ((d.dist % SEG_LEN) + SEG_LEN) % SEG_LEN / SEG_LEN, d.offset);
    const s = pos.scale * 520 * (W / 2);
    if (s < 5) continue;
    ctx.save();
    ctx.translate(pos.x, pos.y - s * 0.7);
    drawItemIcon(ctx, "dart", s * 0.5, t);
    ctx.restore();
  }

  // Player kart, big at the bottom centre, leaning and bouncing with speed.
  const speedRatio = p.speed / 12000;
  const boostKick = p.boostT > 0 ? 0.07 : 0;
  const kartW = 308 * (1 + boostKick) * (opts.playerScale || 1);
  const kartX = W / 2 + p.steerVis * 26 + (race.drift.active ? race.drift.dir * 18 : 0);
  const bounce = Math.abs(Math.sin(t * 13)) * (Math.abs(p.offset) > 1 ? 7 : 2.4) * speedRatio;
  if (race.drift.active) {
    const colors = ["#ffffff", "#8ecae6", "#fb8500", "#c77dff"];
    ctx.save();
    ctx.strokeStyle = colors[race.drift.tier];
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const sx = kartX + side * kartW * 0.5;
      const sy = H - 102 + (i % 4) * 15 - (opts.playerLift || 0);
      ctx.globalAlpha = 0.75 + Math.random() * 0.25;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      // Sparks fan out sideways and trail behind the rear wheels.
      ctx.lineTo(
        sx + side * (48 + Math.random() * 72) - race.drift.dir * 18,
        sy + 16 + Math.random() * 30,
      );
      ctx.stroke();
      // Glowing contact dot where the tyre is scrubbing.
      ctx.beginPath();
      ctx.arc(sx, sy, 3.5 + Math.random() * 3, 0, Math.PI * 2);
      ctx.fillStyle = colors[race.drift.tier];
      ctx.fill();
    }
    ctx.restore();
  }
  drawKart(ctx, kartX, H - 26 - bounce - (opts.playerLift || 0), kartW, p.def, {
    steer: p.steerVis + (race.drift.active ? race.drift.dir * 0.35 : 0),
    spin: p.spinT > 0 ? (1.15 - p.spinT) * 9 : 0,
    bob: bounce * 0.14,
    star: p.starT > 0, shield: p.shieldT > 0, t,
  });

  // Boost speed lines rushing past the edges
  if (p.boostT > 0 || race.slipCharge > 0.35) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineCap = "round";
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + t * 0.7;
      const r0 = 330 + ((i * 97 + Math.floor(t * 900)) % 190);
      const len = 42 + (i % 5) * 13;
      ctx.lineWidth = 2.5 + (i % 3);
      ctx.globalAlpha = 0.16 + (i % 4) * 0.09;
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(a) * r0 * 1.35, H / 2 + Math.sin(a) * r0 * 0.72);
      ctx.lineTo(W / 2 + Math.cos(a) * (r0 + len) * 1.35, H / 2 + Math.sin(a) * (r0 + len) * 0.72);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Steam-cloud blindness washing over the screen
  if (race.blindT > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.82, race.blindT * 0.5);
    for (let i = 0; i < 16; i++) {
      const cx = ((i * 211 + Math.floor(t * 130)) % (W + 240)) - 120;
      const cy = 90 + (i * 83) % (H - 180);
      const r = 90 + (i % 4) * 42;
      const g = ctx.createRadialGradient(cx, cy, 6, cx, cy, r);
      g.addColorStop(0, "rgba(245,250,252,0.95)");
      g.addColorStop(1, "rgba(245,250,252,0)");
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    ctx.restore();
    outlinedText(ctx, "STEAMED!", W / 2, 150, 44, "#ffffff", "rgba(70,90,110,0.9)");
  }

  ctx.restore();
  if (opts.hud !== false) renderHud(ctx, race, app, t);
  renderConfetti(ctx, race);
}

function renderConfetti(ctx, race) {
  for (const c of race.confetti) {
    ctx.save();
    ctx.translate(c.x * W, c.y * H);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-6, -3.5, 12, 7);
    ctx.restore();
  }
}

export function renderHud(ctx, race, app, t) {
  const p = race.player;
  const pal = race.trackDef;
  // Lap + race clock, top-left
  panel(ctx, 18, 16, 290, 74);
  const lapLabel = race.mode === "endless" ? `LAP ${race.lap}` : `LAP ${Math.min(race.lap, race.laps)}/${race.laps}`;
  text(ctx, lapLabel, 38, 42, 31, "#ffd60a", "left");
  text(ctx, formatTime(race.time), 290, 42, 23, "#ffffff", "right", 800);
  text(ctx, race.bestLap ? `BEST ${formatTime(race.bestLap)}` : race.trackDef.name.toUpperCase(), 38, 72, 16, "#ffe9a8", "left", 700);
  if (race.mode === "trial") text(ctx, "TIME TRIAL", 290, 72, 16, "#8ecae6", "right", 800);

  // Standings tower under the lap panel
  if (race.mode !== "trial") {
    const rows = race.order.slice(0, 5);
    const showPlayer = !rows.includes(p);
    const towerH = 48 + (rows.length + (showPlayer ? 1 : 0)) * 27;
    panel(ctx, 18, 102, 290, towerH, "rgba(26,12,20,0.66)");
    text(ctx, "STANDINGS", 36, 122, 16, "#ffe9a8", "left", 800);
    const drawRow = (racer, place, y) => {
      if (racer.isPlayer) {
        rr(ctx, 26, y - 13, 274, 26, 8);
        ctx.fillStyle = "rgba(255,214,10,0.28)"; ctx.fill();
      }
      text(ctx, `${place}`, 44, y + 1, 19, racer.isPlayer ? "#ffd60a" : "#ffffff");
      ctx.beginPath(); ctx.arc(72, y, 8, 0, Math.PI * 2);
      ctx.fillStyle = racer.def.color; ctx.fill();
      ctx.strokeStyle = racer.def.accent; ctx.lineWidth = 2.5; ctx.stroke();
      text(ctx, racer.isPlayer ? "YOU" : racer.def.short, 90, y + 1, 17, racer.isPlayer ? "#ffd60a" : "#f1faee", "left", 800);
      // Fixed reference speed (not the player's, which is ~0 on the grid
      // and inflated gaps to +52s); cap the display at ±9.9s.
      const gap = clamp((racer.dist - p.dist) / 9000, -9.9, 9.9);
      const gapTxt = racer.isPlayer ? "" : `${gap > 0 ? "+" : ""}${gap.toFixed(1)}s`;
      text(ctx, gapTxt, 292, y + 1, 15, "#cfe8f5", "right", 700);
    };
    rows.forEach((racer, i) => drawRow(racer, i + 1, 152 + i * 27));
    if (showPlayer) drawRow(p, race.playerPos, 152 + rows.length * 27);
  }

  // Big position pill, top-centre
  if (race.mode !== "trial") {
    panel(ctx, W / 2 - 86, 16, 172, 76, "rgba(26,12,20,0.78)", pal.accent);
    const suffix = ["", "st", "nd", "rd"][race.playerPos] || "th";
    outlinedText(ctx, `${race.playerPos}`, W / 2 - 6, 54, 56, "#ffffff", "rgba(59,13,30,0.9)", "right");
    text(ctx, `${suffix} / 12`, W / 2 + 4, 62, 26, "#ffd60a", "left");
  } else {
    panel(ctx, W / 2 - 110, 16, 220, 62, "rgba(26,12,20,0.78)", pal.accent);
    text(ctx, "TIME TRIAL", W / 2, 38, 24, "#ffffff");
    text(ctx, race.bestLap ? `BEST LAP ${formatTime(race.bestLap)}` : "SET A BEST LAP", W / 2, 62, 16, "#8ecae6", "center", 700);
  }

  // Item slot + dim sum counter, top-right
  panel(ctx, W - 142, 16, 124, 124);
  text(ctx, "ITEM [E]", W - 80, 36, 15, "#ffe9a8", "center", 800);
  if (p.rolling > 0) {
    const idx = Math.floor(t * 13) % ITEMS.length;
    ctx.save(); ctx.translate(W - 80, 84);
    drawItemIcon(ctx, ITEMS[idx].icon, 30, t);
    ctx.restore();
    text(ctx, "ROLLING...", W - 80, 126, 14, "#ffffff", "center", 800);
  } else if (p.item) {
    ctx.save(); ctx.translate(W - 80, 82);
    const pulse = 1 + Math.sin(t * 6) * 0.06;
    ctx.scale(pulse, pulse);
    drawItemIcon(ctx, p.item.icon, 31, t);
    ctx.restore();
    text(ctx, p.item.name.toUpperCase(), W - 80, 126, 13.5, "#ffd60a", "center", 800);
  } else {
    text(ctx, "?", W - 80, 84, 44, "rgba(255,255,255,0.35)");
    text(ctx, "HIT A ? BOX", W - 80, 126, 13.5, "rgba(255,255,255,0.65)", "center", 700);
  }
  panel(ctx, W - 142, 152, 124, 58, "rgba(26,12,20,0.66)");
  drawDimSumPickup(ctx, W - 116, 176, 34, race.coins % 24, t);
  text(ctx, `${race.coins}`, W - 88, 174, 27, "#ffd60a", "left");
  text(ctx, `${race.typesCollected.size}/24 TYPES`, W - 80, 198, 13, "#ffe9a8", "center", 700);

  // Minimap, bottom-left: track outline with a dot per racer
  panel(ctx, 18, H - 196, 208, 178, "rgba(26,12,20,0.62)");
  text(ctx, race.trackDef.name.toUpperCase(), 122, H - 178, 14.5, "#ffe9a8", "center", 800);
  const outline = race.track.outline;
  const mapCx = 122, mapCy = H - 98, mapScale = 172;
  ctx.beginPath();
  outline.forEach((pt, i) => {
    const px = mapCx + pt.x * mapScale, py = mapCy + pt.y * mapScale;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 9; ctx.lineJoin = "round"; ctx.stroke();
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 3.5; ctx.stroke();
  // Start/finish tick
  const startPt = outline[0];
  ctx.beginPath(); ctx.arc(mapCx + startPt.x * mapScale, mapCy + startPt.y * mapScale, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff"; ctx.fill();
  for (const r of race.racers) {
    const frac = (((r.dist % race.track.length) + race.track.length) % race.track.length) / race.track.length;
    const pt = outline[Math.floor(frac * outline.length) % outline.length];
    ctx.beginPath();
    ctx.arc(mapCx + pt.x * mapScale, mapCy + pt.y * mapScale, r.isPlayer ? 6.5 : 4.2, 0, Math.PI * 2);
    ctx.fillStyle = r.isPlayer ? "#ffd60a" : r.def.color;
    ctx.fill();
    ctx.strokeStyle = r.isPlayer ? "#ffffff" : "rgba(0,0,0,0.5)";
    ctx.lineWidth = r.isPlayer ? 2.4 : 1.2;
    ctx.stroke();
  }

  // Speed gauge, bottom-right
  const kmh = Math.round((p.speed / 12000) * 184);
  panel(ctx, W - 196, H - 122, 178, 104, "rgba(26,12,20,0.66)");
  const gx = W - 107, gy = H - 52;
  ctx.beginPath();
  ctx.arc(gx, gy, 62, Math.PI * 0.95, Math.PI * 2.05);
  ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 11; ctx.lineCap = "round"; ctx.stroke();
  ctx.beginPath();
  ctx.arc(gx, gy, 62, Math.PI * 0.95, Math.PI * (0.95 + clamp(p.speed / 17000, 0, 1) * 1.1));
  ctx.strokeStyle = p.boostT > 0 ? "#fb8500" : "#ffd60a"; ctx.stroke();
  outlinedText(ctx, `${kmh}`, gx, gy - 16, 46, "#ffffff", "rgba(59,13,30,0.9)");
  text(ctx, "km/h", gx, gy + 14, 16, "#ffe9a8", "center", 700);
  if (race.drift.active) {
    const colors = ["#ffffff", "#8ecae6", "#fb8500", "#c77dff"];
    text(ctx, `DRIFT ${"●".repeat(race.drift.tier)}${"○".repeat(3 - race.drift.tier)}`, gx, H - 142, 17, colors[race.drift.tier]);
  } else if (race.slipCharge > 0.2) {
    text(ctx, "SLIPSTREAM...", gx, H - 142, 17, "#8ecae6");
  }

  // Countdown lights + numbers
  if (race.state === "countdown") {
    const n = Math.ceil(race.countT - 0.6);
    panel(ctx, W / 2 - 130, 128, 260, 64);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(W / 2 - 62 + i * 62, 160, 21, 0, Math.PI * 2);
      ctx.fillStyle = n <= 3 - i ? "#e63946" : "rgba(255,255,255,0.18)";
      ctx.fill();
      ctx.strokeStyle = "#ffd60a"; ctx.lineWidth = 3; ctx.stroke();
    }
    if (n >= 1 && n <= 3) outlinedText(ctx, `${n}`, W / 2, 300, 150, "#ffd60a");
    text(ctx, "Hold ↑ to rev — Shift+steer drifts, E uses item", W / 2, H - 148, 21, "#ffffff");
  }

  // Centre banner (GO!, FINAL LAP, finish)
  if (race.banner) {
    const b = race.banner;
    const scaleIn = b.t < 0.22 ? 0.6 + (b.t / 0.22) * 0.4 : 1;
    const alpha = b.t > b.dur - 0.4 ? Math.max(0, (b.dur - b.t) / 0.4) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(W / 2, 238);
    ctx.scale(scaleIn, scaleIn);
    outlinedText(ctx, b.title, 0, 0, 84, "#ffd60a");
    if (b.sub) text(ctx, b.sub, 0, 58, 26, "#ffffff", "center", 800);
    ctx.restore();
  }

  // Floating feedback text. While a centre banner is up, floaters drop
  // below it (y~0.62) and spread sideways so they never stack on the
  // banner or on each other.
  race.floaters.forEach((f, i) => {
    const alpha = f.t < 0.15 ? f.t / 0.15 : f.t > f.dur - 0.35 ? (f.dur - f.t) / 0.35 : 1;
    let fx = f.x, fy = f.y;
    if (race.banner) {
      fy = Math.max(f.y, 0.62);
      fx = clamp(0.5 + (i - (race.floaters.length - 1) / 2) * 0.34, 0.24, 0.76);
    }
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    outlinedText(ctx, f.text, fx * W, fy * H - f.t * 44, 30, f.color);
    ctx.restore();
  });
}
