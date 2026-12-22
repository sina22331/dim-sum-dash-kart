// screens.js — title/menu over a live race backdrop, racer + track setup,
// help with the 8-item catalogue, race results with podium, cup standings
// and pause. Every clickable thing registers into app.buttons for main.js.

import { VIEW_W as W, VIEW_H as H, RACERS, TRACKS, ITEMS, MODES, DIFFICULTIES, formatTime } from "./data.js";
import { rr, panel, text, outlinedText, drawKart, drawHead, drawItemIcon, drawScenery } from "./art.js";

export function button(ctx, app, x, y, w, h, label, action, opts = {}) {
  const hover = app.mouse.x >= x && app.mouse.x <= x + w && app.mouse.y >= y && app.mouse.y <= y + h;
  const fill = opts.fill || (hover ? "#e63946" : "rgba(38,16,28,0.88)");
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = hover ? 4 : 2.5;
  ctx.strokeStyle = opts.stroke || "#ffd60a"; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 26, opts.color || "#ffffff");
  app.buttons.push({ x, y, w, h, action });
  return hover;
}

function menuBackdropShade(ctx) {
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, "rgba(20,6,16,0.72)");
  grad.addColorStop(0.55, "rgba(20,6,16,0.34)");
  grad.addColorStop(1, "rgba(20,6,16,0.08)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
}

export function depthStrip(ctx, y) {
  panel(ctx, W / 2 - 495, y, 990, 54, "rgba(26,12,20,0.85)");
  text(ctx, "4 TRACKS  •  12 RACERS  •  8 ITEMS  •  24 DIM SUM  •  3-LAP CUPS", W / 2, y + 28, 27, "#ffd60a");
}

export function drawTitle(ctx, app, t) {
  menuBackdropShade(ctx);
  // Lanterns strung across the top
  ctx.strokeStyle = "rgba(255,214,10,0.5)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.quadraticCurveTo(W / 2, 78, W, 26);
  ctx.stroke();
  for (let i = 0; i < 11; i++) {
    const lx = 70 + i * 114;
    const ly = 44 + Math.sin((i / 10) * Math.PI) * 30 + Math.sin(t * 2 + i) * 3;
    ctx.beginPath(); ctx.ellipse(lx, ly + 18, 17, 20, 0, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? "#ffd60a" : "#e63946"; ctx.fill();
    ctx.fillStyle = "rgba(255,160,90,0.25)";
    ctx.beginPath(); ctx.ellipse(lx, ly + 18, 27, 30, 0, 0, Math.PI * 2); ctx.fill();
  }
  outlinedText(ctx, "DIM SUM", 84, 152, 108, "#ffd60a", "#7f1d2d", "left");
  outlinedText(ctx, "DASH", 84, 248, 108, "#ff8fab", "#7f1d2d", "left");
  text(ctx, "Hong Kong tea-house kart racing", 90, 318, 29, "#ffffff", "left", 800);
  text(ctx, "Steamer karts • drift boosts • item comebacks", 90, 350, 20, "#ffe9a8", "left", 700);
  const save = app.save;
  text(ctx, `Cups won ${save.cupsWon}  •  Race wins ${save.wins}  •  Dim sum types found ${save.typesEver.length}/24`,
    90, 380, 17, "#cfe8f5", "left", 700);

  const labels = [...MODES.map((m) => [m.name, m.desc, `mode:${m.id}`]), ["HOW TO PLAY", "Controls and the 8 items", "help"]];
  labels.forEach(([name, desc, action], i) => {
    const y = 402 + i * 50;
    const hover = button(ctx, app, 84, y, 486, 44, "", action);
    text(ctx, name, 108, y + 23, 24, hover ? "#ffffff" : "#ffd60a", "left");
    text(ctx, desc, 546, y + 23, 15.5, "#f1faee", "right", 700);
  });
  depthStrip(ctx, H - 62);
}

// Cover overlay for the staged grid screenshot: title over the starting grid.
export function drawCoverOverlay(ctx, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, 300);
  grad.addColorStop(0, "rgba(20,6,16,0.62)");
  grad.addColorStop(1, "rgba(20,6,16,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 300);
  outlinedText(ctx, "DIM SUM DASH", W / 2, 88, 104, "#ffd60a", "#7f1d2d");
  text(ctx, "Hong Kong tea-house kart racing — steamer karts, drift boosts, item comebacks", W / 2, 138, 24, "#ffffff", "center", 800);
  depthStrip(ctx, H - 70);
}

function statBar(ctx, x, y, w, label, value, color) {
  text(ctx, label, x, y, 16, "#ffe9a8", "left", 800);
  rr(ctx, x + 92, y - 8, w, 16, 8);
  ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fill();
  rr(ctx, x + 92, y - 8, (w * value) / 10, 16, 8);
  ctx.fillStyle = color; ctx.fill();
  text(ctx, `${value}`, x + 92 + w + 18, y, 17, "#ffffff", "left", 800);
}

export function drawSetup(ctx, app, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#2b0f1e");
  grad.addColorStop(0.6, "#571c34");
  grad.addColorStop(1, "#7f1d2d");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  drawScenery(ctx, "lantern", 70, 150, 130, TRACKS[0], t);
  drawScenery(ctx, "lantern", W - 70, 150, 130, TRACKS[0], t);
  const mode = MODES.find((m) => m.id === app.mode);
  outlinedText(ctx, mode.name, W / 2, 52, 52, "#ffd60a", "rgba(59,13,30,0.9)");
  text(ctx, mode.desc, W / 2, 92, 21, "#ffe9a8", "center", 700);

  // Racer grid, 4 x 3 — all 12 selectable
  text(ctx, "CHOOSE YOUR RACER", 56, 128, 22, "#ffffff", "left", 900);
  RACERS.forEach((racer, i) => {
    const cx = 56 + (i % 4) * 148;
    const cy = 146 + Math.floor(i / 4) * 118;
    const selected = app.playerIdx === i;
    const hover = app.mouse.x >= cx && app.mouse.x <= cx + 136 && app.mouse.y >= cy && app.mouse.y <= cy + 106;
    rr(ctx, cx, cy, 136, 106, 14);
    ctx.fillStyle = selected ? "rgba(255,214,10,0.3)" : hover ? "rgba(255,255,255,0.16)" : "rgba(20,8,16,0.55)";
    ctx.fill();
    ctx.lineWidth = selected ? 4 : 2;
    ctx.strokeStyle = selected ? "#ffd60a" : "rgba(255,255,255,0.35)";
    ctx.stroke();
    ctx.save();
    ctx.translate(cx + 68, cy + 42);
    drawHead(ctx, racer.kind, racer.color, racer.accent, 30);
    ctx.restore();
    text(ctx, racer.short, cx + 68, cy + 88, 17, selected ? "#ffd60a" : "#ffffff", "center", 800);
    app.buttons.push({ x: cx, y: cy, w: 136, h: 106, action: `racer:${i}` });
  });
  // Selected racer detail with stat bars
  const sel = RACERS[app.playerIdx];
  panel(ctx, 56, 512, 592, 150, "rgba(20,8,16,0.66)");
  drawKart(ctx, 150, 646, 150, sel, { t });
  text(ctx, sel.name, 246, 544, 27, "#ffd60a", "left");
  statBar(ctx, 246, 582, 210, "SPEED", sel.speed, "#e63946");
  statBar(ctx, 246, 612, 210, "ACCEL", sel.accel, "#ffd60a");
  statBar(ctx, 246, 642, 210, "HANDLING", sel.handling, "#2a9d8f");

  // Track cards, 2 x 2 (cup races them in order)
  text(ctx, app.mode === "cup" ? "CUP TRACKS — IN ORDER" : "CHOOSE YOUR TRACK", 700, 128, 22, "#ffffff", "left", 900);
  TRACKS.forEach((track, i) => {
    const cx = 700 + (i % 2) * 262;
    const cy = 146 + Math.floor(i / 2) * 168;
    const selected = app.mode === "cup" || app.trackIdx === i;
    rr(ctx, cx, cy, 250, 156, 14);
    ctx.save();
    ctx.clip();
    const sky = ctx.createLinearGradient(0, cy, 0, cy + 156);
    sky.addColorStop(0, track.sky[0]);
    sky.addColorStop(0.62, track.sky[2]);
    sky.addColorStop(0.63, track.ground[0]);
    sky.addColorStop(1, track.ground[1]);
    ctx.fillStyle = sky;
    ctx.fillRect(cx, cy, 250, 156);
    ctx.beginPath(); ctx.arc(cx + 196, cy + 42, 21, 0, Math.PI * 2);
    ctx.fillStyle = track.sun; ctx.fill();
    // Road trapezoid with rumble edges
    ctx.beginPath();
    ctx.moveTo(cx + 62, cy + 156); ctx.lineTo(cx + 112, cy + 98);
    ctx.lineTo(cx + 140, cy + 98); ctx.lineTo(cx + 196, cy + 156);
    ctx.closePath(); ctx.fillStyle = track.road[0]; ctx.fill();
    ctx.strokeStyle = track.rumble[0]; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = track.lane; ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
    ctx.beginPath(); ctx.moveTo(cx + 126, cy + 100); ctx.lineTo(cx + 129, cy + 156); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    rr(ctx, cx, cy, 250, 156, 14);
    ctx.lineWidth = selected ? 4 : 2;
    ctx.strokeStyle = selected ? "#ffd60a" : "rgba(255,255,255,0.35)";
    ctx.stroke();
    panel(ctx, cx + 10, cy + 8, 230, 52, "rgba(20,8,16,0.62)", "rgba(255,214,10,0.4)");
    text(ctx, `${i + 1}. ${track.name}`, cx + 125, cy + 26, 20, "#ffffff", "center", 900);
    text(ctx, track.sub, cx + 125, cy + 48, 14, "#ffe9a8", "center", 700);
    if (app.mode !== "cup") app.buttons.push({ x: cx, y: cy, w: 250, h: 156, action: `track:${i}` });
  });

  // Difficulty + start
  text(ctx, "DIFFICULTY", 700, 506, 20, "#ffffff", "left", 900);
  DIFFICULTIES.forEach((d, i) => {
    const x = 700 + i * 176;
    const selected = app.difficultyIdx === i;
    button(ctx, app, x, 524, 164, 46, d.name, `diff:${i}`, {
      fill: selected ? "#e63946" : "rgba(20,8,16,0.7)", size: 21,
    });
  });
  button(ctx, app, 700, 592, 340, 70, "START RACE ▶", "start", { fill: "#2a9d8f", size: 34 });
  button(ctx, app, 1056, 592, 168, 70, "← BACK", "back", { size: 26 });
}

export function drawHelp(ctx, app, t) {
  ctx.fillStyle = "rgba(16,5,13,0.9)";
  ctx.fillRect(0, 0, W, H);
  outlinedText(ctx, "HOW TO PLAY", W / 2, 64, 56, "#ffd60a", "rgba(59,13,30,0.9)");
  panel(ctx, 70, 110, 540, 330, "rgba(30,12,24,0.85)");
  const controls = [
    ["↑ / W", "Accelerate"],
    ["↓ / S", "Brake / reverse"],
    ["← → / A D", "Steer"],
    ["SHIFT / SPACE + steer", "Drift — release for boost"],
    ["E / ENTER", "Use item"],
    ["P", "Pause"],
    ["M", "Mute"],
  ];
  text(ctx, "CONTROLS", 100, 142, 24, "#ffd60a", "left", 900);
  controls.forEach(([key, what], i) => {
    text(ctx, key, 100, 182 + i * 36, 20, "#8ecae6", "left", 800);
    text(ctx, what, 340, 182 + i * 36, 20, "#ffffff", "left", 700);
  });
  panel(ctx, 70, 462, 540, 190, "rgba(30,12,24,0.85)");
  text(ctx, "RACING TIPS", 100, 492, 24, "#ffd60a", "left", 900);
  const tips = [
    "Drift corners: blue, orange, purple sparks = bigger boost.",
    "Tuck behind a rival to charge a slipstream boost.",
    "Collect dim sum for top speed — 24 types to find.",
    "Items get stronger further back. Never give up!",
  ];
  tips.forEach((tip, i) => text(ctx, `• ${tip}`, 100, 530 + i * 30, 17.5, "#f1faee", "left", 600));

  panel(ctx, 642, 110, 568, 542, "rgba(30,12,24,0.85)");
  text(ctx, "THE 8 ITEMS", 672, 142, 24, "#ffd60a", "left", 900);
  ITEMS.forEach((item, i) => {
    const y = 186 + i * 58;
    ctx.save(); ctx.translate(706, y); drawItemIcon(ctx, item.icon, 23, t); ctx.restore();
    text(ctx, item.name, 748, y - 11, 21, "#ffffff", "left", 900);
    text(ctx, item.desc, 748, y + 15, 16.5, "#ffe9a8", "left", 600);
  });
  button(ctx, app, W / 2 - 120, 662, 240, 48, "← BACK", "back", { size: 24 });
}

function resultsTable(ctx, app, race, x, y, w) {
  const results = race.results;
  const cup = app.mode === "cup";
  panel(ctx, x, y, w, 44 + results.length * 34, "rgba(20,8,16,0.78)");
  text(ctx, "PLACE", x + 52, y + 24, 16, "#ffe9a8", "center", 800);
  text(ctx, "RACER", x + 96, y + 24, 16, "#ffe9a8", "left", 800);
  text(ctx, "TIME", x + w - (cup ? 138 : 30), y + 24, 16, "#ffe9a8", "right", 800);
  if (cup) text(ctx, "PTS / CUP", x + w - 26, y + 24, 16, "#ffe9a8", "right", 800);
  results.forEach((res, i) => {
    const ry = y + 58 + i * 34;
    const r = res.racer;
    if (r.isPlayer) {
      rr(ctx, x + 10, ry - 15, w - 20, 30, 8);
      ctx.fillStyle = "rgba(255,214,10,0.3)"; ctx.fill();
    }
    text(ctx, `${res.place}`, x + 52, ry, 21, i < 3 ? "#ffd60a" : "#ffffff", "center", 900);
    ctx.save(); ctx.translate(x + 88, ry); drawHead(ctx, r.def.kind, r.def.color, r.def.accent, 13); ctx.restore();
    text(ctx, r.isPlayer ? `${r.def.name} (YOU)` : r.def.name, x + 112, ry, 17.5, r.isPlayer ? "#ffd60a" : "#f1faee", "left", 800);
    text(ctx, res.time ? formatTime(res.time) : "—", x + w - (cup ? 138 : 30), ry, 16.5, "#cfe8f5", "right", 700);
    if (cup) {
      const total = app.cupPoints[r.idx] || 0;
      text(ctx, `+${res.points} / ${total}`, x + w - 26, ry, 17, "#ffd60a", "right", 800);
    }
  });
}

export function drawResults(ctx, app, race, t) {
  ctx.fillStyle = "rgba(16,5,13,0.55)";
  ctx.fillRect(0, 0, W, H);
  const place = race.playerFinishedAt;
  const title = race.mode === "trial" ? "TIME TRIAL COMPLETE"
    : place === 1 ? "🏆 YOU WIN!" : `FINISHED ${place}${["", "st", "nd", "rd"][place] || "th"}`;
  outlinedText(ctx, title, W / 2, 58, 58, "#ffd60a", "rgba(59,13,30,0.95)");
  const sub = app.mode === "cup"
    ? `${race.trackDef.name} — race ${app.cupRace + 1} of 4 in the Grand Cup`
    : `${race.trackDef.name} • ${race.coins} dim sum • ${race.typesCollected.size}/24 types • best lap ${formatTime(race.bestLap)}`;
  text(ctx, sub, W / 2, 102, 22, "#ffffff", "center", 800);

  // Podium with the top 3 steamer karts (skip in time trial)
  if (race.mode !== "trial") {
    const top3 = race.results.slice(0, 3);
    const spots = [
      { res: top3[1], x: 196, h: 92, label: "2nd" },
      { res: top3[0], x: 386, h: 138, label: "1st" },
      { res: top3[2], x: 576, h: 62, label: "3rd" },
    ];
    for (const spot of spots) {
      if (!spot.res) continue;
      const baseY = 596;
      rr(ctx, spot.x - 84, baseY - spot.h, 168, spot.h, 10);
      ctx.fillStyle = spot.label === "1st" ? "#e9c46a" : "#b08968";
      ctx.fill();
      ctx.strokeStyle = "#7f5539"; ctx.lineWidth = 3; ctx.stroke();
      outlinedText(ctx, spot.label, spot.x, baseY - spot.h / 2, 40, "#fff8ec", "rgba(90,50,10,0.8)");
      drawKart(ctx, spot.x, baseY - spot.h - 6, spot.label === "1st" ? 196 : 164, spot.res.racer.def, {
        bob: Math.abs(Math.sin(t * 5 + spot.x)) * 0.7, t,
      });
      text(ctx, spot.res.racer.def.short, spot.x, baseY - spot.h - (spot.label === "1st" ? 196 : 164) * 0.78 - 18, 21,
        spot.res.racer.isPlayer ? "#ffd60a" : "#ffffff", "center", 900);
    }
    resultsTable(ctx, app, race, 706, 130, 520);
  } else {
    panel(ctx, W / 2 - 330, 150, 660, 300, "rgba(20,8,16,0.82)");
    text(ctx, "LAP TIMES", W / 2, 192, 26, "#ffd60a", "center", 900);
    race.lapTimes.forEach((lt, i) => {
      text(ctx, `Lap ${i + 1}`, W / 2 - 170, 240 + i * 44, 24, "#ffe9a8", "left", 800);
      text(ctx, formatTime(lt), W / 2 + 170, 240 + i * 44, 24, lt === race.bestLap ? "#7bf1d3" : "#ffffff", "right", 800);
    });
    text(ctx, `Total ${formatTime(race.time)}  •  ${race.coins} dim sum collected`, W / 2, 400, 22, "#ffffff", "center", 800);
    drawKart(ctx, W / 2, 640, 230, race.player.def, { bob: Math.abs(Math.sin(t * 5)) * 0.6, t });
  }

  const cupNext = app.mode === "cup" && app.cupRace < 3;
  const cupDone = app.mode === "cup" && app.cupRace >= 3;
  if (cupNext) button(ctx, app, W / 2 - 330, 632, 320, 62, `NEXT: ${TRACKS[app.cupRace + 1].name.toUpperCase()} ▶`, "next", { fill: "#2a9d8f", size: 24 });
  else if (cupDone) button(ctx, app, W / 2 - 330, 632, 320, 62, "CUP STANDINGS 🏆", "cupfinal", { fill: "#2a9d8f", size: 27 });
  else button(ctx, app, W / 2 - 330, 632, 320, 62, "RACE AGAIN", "again", { fill: "#2a9d8f", size: 28 });
  button(ctx, app, W / 2 + 14, 632, 320, 62, "MAIN MENU", "menu", { size: 28 });
}

export function drawCupFinal(ctx, app, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#1c0a24");
  grad.addColorStop(1, "#571c34");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  const standings = RACERS.map((def, idx) => ({ def, idx, points: app.cupPoints[idx] || 0 }))
    .sort((a, b) => b.points - a.points);
  const champion = standings[0];
  const playerPlace = standings.findIndex((s) => s.idx === app.playerIdx) + 1;
  outlinedText(ctx, "GRAND CUP CHAMPION", W / 2, 62, 56, "#ffd60a", "rgba(59,13,30,0.95)");
  text(ctx, playerPlace === 1 ? "You take the golden steamer trophy!" : `You finished ${playerPlace}${["", "st", "nd", "rd"][playerPlace] || "th"} in the cup`,
    W / 2, 106, 24, "#ffffff", "center", 800);
  // Trophy: golden steamer stack with handles
  ctx.save();
  ctx.translate(300, 430);
  for (let i = 0; i < 3; i++) {
    rr(ctx, -104 + i * 12, -i * 58 - 58, 208 - i * 24, 56, 12);
    ctx.fillStyle = ["#e9c46a", "#f4d35e", "#ffd60a"][i]; ctx.fill();
    ctx.strokeStyle = "#b97f26"; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.strokeStyle = "#ffd60a"; ctx.lineWidth = 13;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.arc(s * 122, -128, 44, s > 0 ? -1.3 : Math.PI - 1.8, s > 0 ? 1.3 : Math.PI + 1.8, s < 0); ctx.stroke();
  }
  ctx.fillStyle = "#b97f26";
  ctx.fillRect(-16, 2, 32, 44);
  rr(ctx, -86, 46, 172, 30, 8); ctx.fillStyle = "#7f5539"; ctx.fill();
  ctx.restore();
  drawKart(ctx, 300, 238, 220, champion.def, { bob: Math.abs(Math.sin(t * 5)) * 0.7, t });
  text(ctx, champion.def.name, 300, 492, 30, "#ffd60a", "center", 900);
  text(ctx, `${champion.points} points`, 300, 528, 22, "#ffffff", "center", 800);

  panel(ctx, 560, 140, 640, 44 + 12 * 36, "rgba(20,8,16,0.8)");
  text(ctx, "FINAL CUP STANDINGS — 4 TRACKS", 880, 166, 21, "#ffe9a8", "center", 900);
  standings.forEach((s, i) => {
    const y = 204 + i * 36;
    if (s.idx === app.playerIdx) {
      rr(ctx, 574, y - 16, 612, 32, 8);
      ctx.fillStyle = "rgba(255,214,10,0.3)"; ctx.fill();
    }
    text(ctx, `${i + 1}`, 616, y, 21, i < 3 ? "#ffd60a" : "#ffffff", "center", 900);
    ctx.save(); ctx.translate(656, y); drawHead(ctx, s.def.kind, s.def.color, s.def.accent, 14); ctx.restore();
    text(ctx, s.idx === app.playerIdx ? `${s.def.name} (YOU)` : s.def.name, 684, y, 19,
      s.idx === app.playerIdx ? "#ffd60a" : "#f1faee", "left", 800);
    text(ctx, `${s.points} pts`, 1168, y, 19, "#ffd60a", "right", 900);
  });
  button(ctx, app, W / 2 - 330, 632, 320, 62, "NEW GRAND CUP", "newcup", { fill: "#2a9d8f", size: 28 });
  button(ctx, app, W / 2 + 14, 632, 320, 62, "MAIN MENU", "menu", { size: 28 });
}

export function drawPause(ctx, app, race) {
  ctx.fillStyle = "rgba(16,5,13,0.72)";
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 250, 170, 500, 380);
  outlinedText(ctx, "PAUSED", W / 2, 232, 54, "#ffd60a", "rgba(59,13,30,0.9)");
  text(ctx, `${race.trackDef.name} • Lap ${Math.min(race.lap, race.laps === Infinity ? race.lap : race.laps)} • ${race.playerPos}/12`,
    W / 2, 282, 21, "#ffffff", "center", 800);
  button(ctx, app, W / 2 - 180, 316, 360, 56, "RESUME", "resume", { fill: "#2a9d8f", size: 27 });
  button(ctx, app, W / 2 - 180, 388, 360, 56, "RESTART RACE", "restart", { size: 27 });
  button(ctx, app, W / 2 - 180, 460, 360, 56, "QUIT TO MENU", "menu", { size: 27 });
}
