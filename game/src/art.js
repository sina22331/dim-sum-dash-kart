// art.js — all procedural canvas art: bamboo-steamer karts with dim sum
// drivers, trackside scenery for the 4 themes, item icons and dim sum
// pickups. No images, no fonts beyond the system stack, zero network.

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill = "rgba(26,12,20,0.78)", stroke = "rgba(255,214,10,0.85)") {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

export function text(ctx, str, x, y, size, color = "#fff", align = "center", weight = 900) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function outlinedText(ctx, str, x, y, size, fill, stroke = "#3b0d1e", align = "center") {
  ctx.font = `900 ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeStyle = stroke;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function circle(ctx, x, y, r, color) { ellipse(ctx, x, y, r, r, color); }

// Driver heads: one silhouette per racer kind, all with a cheerful face.
// Drawn centred at (0,0) with radius r, in local kart space.
export function drawHead(ctx, kind, color, accent, r, blink = 0) {
  ctx.save();
  if (kind === "bun" || kind === "lotus") {
    circle(ctx, 0, 0, r, color);
    ctx.strokeStyle = accent; ctx.lineWidth = r * 0.12;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.32, -r * 0.95);
      ctx.quadraticCurveTo(i * r * 0.42, -r * 0.4, i * r * 0.3, -r * 0.12);
      ctx.stroke();
    }
    if (kind === "lotus") { circle(ctx, 0, -r * 0.72, r * 0.2, accent); }
  } else if (kind === "hargow" || kind === "wonton") {
    ellipse(ctx, 0, r * 0.08, r * 1.05, r * 0.92, color);
    ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = r * 0.14;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(-r * 0.55 + i * r * 0.36, -r * 0.55, r * 0.24, Math.PI, 0);
      ctx.stroke();
    }
    ellipse(ctx, 0, r * 0.62, r * 0.3, r * 0.15, accent);
  } else if (kind === "siumai") {
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, r * 0.8);
    ctx.quadraticCurveTo(-r * 0.95, -r * 0.5, -r * 0.55, -r * 0.75);
    ctx.lineTo(r * 0.55, -r * 0.75);
    ctx.quadraticCurveTo(r * 0.95, -r * 0.5, r * 0.85, r * 0.8);
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ellipse(ctx, 0, -r * 0.72, r * 0.58, r * 0.24, "#fff3e2");
    circle(ctx, 0, -r * 0.82, r * 0.2, accent);
    circle(ctx, -r * 0.34, -r * 0.7, r * 0.12, "#2a9d8f");
    circle(ctx, r * 0.34, -r * 0.7, r * 0.12, "#2a9d8f");
  } else if (kind === "tart") {
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const rad = r * (1 + Math.sin(a * 9) * 0.07);
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad * 0.92;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = "#e8a04c"; ctx.fill();
    ellipse(ctx, 0, 0, r * 0.72, r * 0.62, color);
    ellipse(ctx, -r * 0.22, -r * 0.24, r * 0.3, r * 0.16, "rgba(255,255,255,0.55)");
  } else if (kind === "cake") {
    rr(ctx, -r * 0.92, -r * 0.85, r * 1.84, r * 1.7, r * 0.28);
    ctx.fillStyle = color; ctx.fill();
    ctx.fillStyle = accent;
    for (const [gx, gy] of [[-0.55, -0.5], [0.4, -0.62], [0.62, 0.35], [-0.6, 0.5], [0.05, -0.15]]) {
      ellipse(ctx, gx * r, gy * r, r * 0.14, r * 0.07, accent);
    }
  } else if (kind === "roll" || kind === "springroll") {
    ctx.save();
    ctx.rotate(-0.18);
    rr(ctx, -r * 1.12, -r * 0.62, r * 2.24, r * 1.24, r * 0.6);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = r * 0.13;
    for (const fx of [-0.65, 0, 0.65]) {
      ctx.beginPath();
      ctx.moveTo(fx * r, -r * 0.58);
      ctx.quadraticCurveTo(fx * r + r * 0.18, 0, fx * r, r * 0.58);
      ctx.stroke();
    }
    ctx.restore();
  } else if (kind === "sesame") {
    circle(ctx, 0, 0, r, color);
    ctx.fillStyle = "#fff8ec";
    const seeds = [[-0.5, -0.45], [0.1, -0.7], [0.55, -0.3], [-0.72, 0.1], [0.72, 0.25], [-0.25, 0.62], [0.4, 0.6], [0, 0.05]];
    for (const [sx, sy] of seeds) ellipse(ctx, sx * r, sy * r, r * 0.13, r * 0.07, "#fff8ec");
  } else if (kind === "pudding") {
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, r * 0.75);
    ctx.quadraticCurveTo(-r * 0.95, -r * 0.75, 0, -r * 0.85);
    ctx.quadraticCurveTo(r * 0.95, -r * 0.75, r * 0.9, r * 0.75);
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ellipse(ctx, 0, r * 0.78, r * 0.95, r * 0.2, "#fff3e2");
    circle(ctx, r * 0.45, -r * 0.62, r * 0.18, accent);
    ellipse(ctx, -r * 0.35, -r * 0.35, r * 0.28, r * 0.14, "rgba(255,255,255,0.6)");
  } else if (kind === "teacup") {
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, -r * 0.55);
    ctx.quadraticCurveTo(-r * 0.85, r * 0.75, 0, r * 0.8);
    ctx.quadraticCurveTo(r * 0.85, r * 0.75, r * 0.95, -r * 0.55);
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ellipse(ctx, 0, -r * 0.55, r * 0.95, r * 0.24, "#eafffb");
    ellipse(ctx, 0, -r * 0.55, r * 0.78, r * 0.17, "#b5651d");
    ctx.strokeStyle = accent; ctx.lineWidth = r * 0.16;
    ctx.beginPath(); ctx.arc(r * 1.05, 0, r * 0.34, -1.2, 1.2); ctx.stroke();
    ctx.strokeStyle = accent; ctx.lineWidth = r * 0.1;
    ctx.beginPath(); ctx.moveTo(-r * 0.8, r * 0.25); ctx.quadraticCurveTo(0, r * 0.55, r * 0.8, r * 0.25); ctx.stroke();
  } else {
    circle(ctx, 0, 0, r, color);
  }
  // Face: eyes, smile, blush. Blink squashes the eyes.
  const eyeY = r * 0.02, eyeDX = r * 0.34, eyeR = r * 0.11;
  if (blink > 0.5) {
    ctx.strokeStyle = "#33202a"; ctx.lineWidth = r * 0.07; ctx.lineCap = "round";
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * eyeDX - eyeR, eyeY); ctx.lineTo(s * eyeDX + eyeR, eyeY); ctx.stroke();
    }
  } else {
    circle(ctx, -eyeDX, eyeY, eyeR, "#33202a");
    circle(ctx, eyeDX, eyeY, eyeR, "#33202a");
    circle(ctx, -eyeDX + eyeR * 0.35, eyeY - eyeR * 0.35, eyeR * 0.38, "#fff");
    circle(ctx, eyeDX + eyeR * 0.35, eyeY - eyeR * 0.35, eyeR * 0.38, "#fff");
  }
  ctx.strokeStyle = "#33202a"; ctx.lineWidth = r * 0.08; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(0, r * 0.18, r * 0.26, 0.25, Math.PI - 0.25); ctx.stroke();
  ellipse(ctx, -r * 0.58, r * 0.3, r * 0.17, r * 0.1, "rgba(255,120,150,0.55)");
  ellipse(ctx, r * 0.58, r * 0.3, r * 0.17, r * 0.1, "rgba(255,120,150,0.55)");
  ctx.restore();
}

// A bamboo-steamer kart seen from behind, centred at (x, y) on the ground.
// w is the kart width in pixels; steer -1..1 leans it, spin rotates the body.
export function drawKart(ctx, x, y, w, racer, opts = {}) {
  const { steer = 0, spin = 0, bob = 0, star = false, shield = false, nameTag = null, t = 0 } = opts;
  const h = w * 0.78;
  ctx.save();
  ctx.translate(x, y - bob * w * 0.03);
  // Soft ground shadow: wide faint halo under a tighter core.
  ellipse(ctx, 0, w * 0.015, w * 0.62, w * 0.14, "rgba(0,0,0,0.16)");
  ellipse(ctx, 0, 0, w * 0.52, w * 0.11, "rgba(0,0,0,0.3)");
  ctx.rotate(spin + steer * 0.1);
  ctx.translate(0, -h * 0.5);
  // Wheels
  for (const s of [-1, 1]) {
    rr(ctx, s * w * 0.5 - w * 0.11, h * 0.28, w * 0.22, h * 0.34, w * 0.07);
    ctx.fillStyle = "#26222b"; ctx.fill();
    rr(ctx, s * w * 0.5 - w * 0.07, h * 0.34, w * 0.14, h * 0.22, w * 0.05);
    ctx.fillStyle = "#4a4458"; ctx.fill();
    circle(ctx, s * w * 0.5, h * 0.45, w * 0.045, "#ffd60a");
  }
  // Steamer basket body: stacked bamboo rings with woven slats
  const bodyY = h * 0.08, bodyH = h * 0.52;
  rr(ctx, -w * 0.46, bodyY, w * 0.92, bodyH, w * 0.1);
  const grad = ctx.createLinearGradient(0, bodyY, 0, bodyY + bodyH);
  grad.addColorStop(0, "#e9c46a");
  grad.addColorStop(0.55, "#d9a441");
  grad.addColorStop(1, "#b97f26");
  ctx.fillStyle = grad; ctx.fill();
  ctx.save();
  rr(ctx, -w * 0.46, bodyY, w * 0.92, bodyH, w * 0.1);
  ctx.clip();
  ctx.strokeStyle = "rgba(120,72,20,0.45)";
  ctx.lineWidth = Math.max(1, w * 0.014);
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(i * w * 0.085, bodyY);
    ctx.lineTo(i * w * 0.1, bodyY + bodyH);
    ctx.stroke();
  }
  for (let i = 1; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.46, bodyY + (bodyH * i) / 3);
    ctx.lineTo(w * 0.46, bodyY + (bodyH * i) / 3);
    ctx.stroke();
  }
  ctx.restore();
  // Coloured rim + number plate
  rr(ctx, -w * 0.48, bodyY - h * 0.045, w * 0.96, h * 0.11, w * 0.05);
  ctx.fillStyle = racer.accent; ctx.fill();
  circle(ctx, 0, bodyY + bodyH * 0.52, w * 0.14, "#fff8ec");
  ctx.strokeStyle = racer.accent; ctx.lineWidth = w * 0.025; ctx.stroke();
  // Exhaust pipes
  for (const s of [-1, 1]) {
    rr(ctx, s * w * 0.3 - w * 0.045, bodyY + bodyH - h * 0.02, w * 0.09, h * 0.14, w * 0.03);
    ctx.fillStyle = "#8d99ae"; ctx.fill();
    ellipse(ctx, s * w * 0.3, bodyY + bodyH + h * 0.12, w * 0.045, w * 0.025, "#3a3f4b");
  }
  // Driver: scarf, arms on the rim, big dim sum head
  const headR = w * 0.245;
  const headY = bodyY - headR * 0.72;
  ctx.strokeStyle = "#fff3e2";
  ctx.lineWidth = w * 0.085;
  ctx.lineCap = "round";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * headR * 0.7, headY + headR * 0.75);
    ctx.quadraticCurveTo(s * w * 0.42, bodyY + h * 0.02, s * w * 0.4, bodyY + h * 0.09);
    ctx.stroke();
    circle(ctx, s * w * 0.4, bodyY + h * 0.09, w * 0.055, "#fff3e2");
  }
  // Flowing scarf behind the head
  ctx.fillStyle = racer.accent;
  ctx.beginPath();
  const wave = Math.sin(t * 9 + x * 0.01) * w * 0.04;
  ctx.moveTo(-headR * 0.55, headY + headR * 0.55);
  ctx.quadraticCurveTo(-w * 0.52, headY + headR * 0.4 + wave, -w * 0.58, headY + headR * 1.05 + wave);
  ctx.quadraticCurveTo(-w * 0.34, headY + headR * 0.95, -headR * 0.3, headY + headR * 0.95);
  ctx.closePath();
  ctx.fill();
  drawHead(ctx, racer.kind, racer.color, racer.accent, headR, (t * 0.7 + x * 0.001) % 3 > 2.88 ? 1 : 0);
  if (star) {
    // Translucent golden bubble (like the shield) with orbiting sparkles,
    // instead of a bare debug-style ellipse.
    const pulse = 0.5 + Math.sin(t * 9) * 0.5;
    ctx.fillStyle = `rgba(255,214,10,${0.1 + pulse * 0.07})`;
    ctx.strokeStyle = `rgba(255,224,102,${0.45 + pulse * 0.3})`;
    ctx.lineWidth = Math.max(1.2, w * 0.016);
    ctx.beginPath();
    ctx.ellipse(0, h * 0.06, w * 0.57, h * 0.51, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = `rgba(255,244,190,${0.28 + pulse * 0.2})`;
    ctx.lineWidth = Math.max(1, w * 0.01);
    ctx.beginPath();
    ctx.ellipse(0, h * 0.06, w * 0.52, h * 0.46, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Four-point sparkles travelling around the bubble rim.
    ctx.fillStyle = "#fff3b0";
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + t * 2.6;
      const sx = Math.cos(a) * w * 0.57;
      const sy = h * 0.06 + Math.sin(a) * h * 0.51;
      const s = w * (0.028 + 0.02 * (0.5 + Math.sin(t * 11 + i * 1.7) * 0.5));
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 11 + i * 1.7);
      ctx.beginPath();
      ctx.moveTo(sx, sy - s * 2.1);
      ctx.quadraticCurveTo(sx, sy, sx + s * 2.1, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy + s * 2.1);
      ctx.quadraticCurveTo(sx, sy, sx - s * 2.1, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy - s * 2.1);
      ctx.fill();
      ctx.restore();
    }
  }
  if (shield) {
    ctx.fillStyle = "rgba(120,230,210,0.22)";
    ctx.strokeStyle = "rgba(160,255,235,0.85)";
    ctx.lineWidth = w * 0.025;
    ctx.beginPath();
    ctx.ellipse(0, h * 0.05, w * 0.56, h * 0.52, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  if (nameTag) {
    ctx.font = `800 ${Math.max(11, w * 0.13)}px "Trebuchet MS", sans-serif`;
    const tw = ctx.measureText(nameTag).width + 16;
    const ty = y - h - w * 0.16;
    rr(ctx, x - tw / 2, ty - 12, tw, 24, 12);
    ctx.fillStyle = "rgba(26,12,20,0.72)"; ctx.fill();
    text(ctx, nameTag, x, ty + 1, Math.max(11, w * 0.13), "#ffe9a8");
  }
}

// Item icons, drawn centred at (0,0) inside a box of half-size s.
export function drawItemIcon(ctx, icon, s, t = 0) {
  ctx.save();
  if (icon === "chili") {
    ctx.rotate(0.5);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.7);
    ctx.quadraticCurveTo(s * 0.85, -s * 0.2, s * 0.35, s * 0.85);
    ctx.quadraticCurveTo(s * 0.1, s * 0.4, -s * 0.35, s * 0.1);
    ctx.quadraticCurveTo(-s * 0.7, -s * 0.35, 0, -s * 0.7);
    ctx.fillStyle = "#e63946"; ctx.fill();
    ellipse(ctx, -s * 0.08, -s * 0.18, s * 0.16, s * 0.34, "rgba(255,255,255,0.5)");
    ctx.strokeStyle = "#2a9d8f"; ctx.lineWidth = s * 0.18; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(0, -s * 0.68); ctx.quadraticCurveTo(s * 0.3, -s * 1.0, s * 0.62, -s * 0.95); ctx.stroke();
  } else if (icon === "slick") {
    ellipse(ctx, 0, s * 0.48, s * 1.0, s * 0.34, "#3a0ca3");
    ellipse(ctx, -s * 0.34, s * 0.36, s * 0.5, s * 0.22, "#5a189a");
    ellipse(ctx, s * 0.38, s * 0.56, s * 0.44, s * 0.18, "#7209b7");
    ellipse(ctx, -s * 0.25, s * 0.12, s * 0.22, s * 0.09, "rgba(255,255,255,0.65)");
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.95);
    ctx.quadraticCurveTo(s * 0.42, -s * 0.25, s * 0.3, s * 0.05);
    ctx.quadraticCurveTo(0, s * 0.28, -s * 0.3, s * 0.05);
    ctx.quadraticCurveTo(-s * 0.42, -s * 0.25, 0, -s * 0.95);
    ctx.fillStyle = "#5a189a"; ctx.fill();
  } else if (icon === "shield") {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.95);
    ctx.quadraticCurveTo(s * 0.85, -s * 0.7, s * 0.8, -s * 0.1);
    ctx.quadraticCurveTo(s * 0.75, s * 0.65, 0, s * 1.0);
    ctx.quadraticCurveTo(-s * 0.75, s * 0.65, -s * 0.8, -s * 0.1);
    ctx.quadraticCurveTo(-s * 0.85, -s * 0.7, 0, -s * 0.95);
    ctx.fillStyle = "rgba(42,157,143,0.9)"; ctx.fill();
    ctx.strokeStyle = "#b7f0e4"; ctx.lineWidth = s * 0.12; ctx.stroke();
    drawHead(ctx, "teacup", "#90e0d8", "#0077b6", s * 0.42);
  } else if (icon === "ginger") {
    ctx.fillStyle = "#f4a259";
    for (const [gx, gy, gr] of [[-0.35, 0.25, 0.5], [0.3, 0.35, 0.55], [0, -0.25, 0.52], [0.55, -0.35, 0.36], [-0.6, -0.2, 0.34]]) {
      circle(ctx, gx * s, gy * s, gr * s, "#f4a259");
    }
    ctx.strokeStyle = "#bc6c25"; ctx.lineWidth = s * 0.09;
    for (const [gx, gy] of [[-0.35, 0.25], [0.3, 0.35], [0, -0.25]]) {
      ctx.beginPath(); ctx.arc(gx * s, gy * s, s * 0.26, 0.4, 2.4); ctx.stroke();
    }
    ctx.strokeStyle = "#ffd60a"; ctx.lineWidth = s * 0.14; ctx.lineCap = "round";
    for (const a of [0.4, 2.2, 4.2]) {
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.95, Math.sin(a) * s * 0.95);
      ctx.lineTo(Math.cos(a) * s * 1.2, Math.sin(a) * s * 1.2);
      ctx.stroke();
    }
  } else if (icon === "star") {
    ctx.rotate(Math.sin(t * 4) * 0.15);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rad = i % 2 === 0 ? s * 1.05 : s * 0.48;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = "#ffd60a"; ctx.fill();
    ctx.strokeStyle = "#e85d04"; ctx.lineWidth = s * 0.12; ctx.lineJoin = "round"; ctx.stroke();
    circle(ctx, -s * 0.18, -s * 0.08, s * 0.09, "#7f4f24");
    circle(ctx, s * 0.18, -s * 0.08, s * 0.09, "#7f4f24");
    ctx.strokeStyle = "#7f4f24"; ctx.lineWidth = s * 0.08;
    ctx.beginPath(); ctx.arc(0, s * 0.08, s * 0.22, 0.3, Math.PI - 0.3); ctx.stroke();
  } else if (icon === "dart") {
    ctx.rotate(-0.7);
    for (const off of [-0.22, 0.22]) {
      ctx.beginPath();
      ctx.moveTo(off * s - s * 0.11, s * 0.95);
      ctx.lineTo(off * s, -s * 1.05);
      ctx.lineTo(off * s + s * 0.11, s * 0.95);
      ctx.closePath();
      ctx.fillStyle = "#bc6c25"; ctx.fill();
      rr(ctx, off * s - s * 0.13, s * 0.62, s * 0.26, s * 0.2, s * 0.05);
      ctx.fillStyle = "#e63946"; ctx.fill();
    }
  } else if (icon === "steam") {
    for (const [gx, gy, gr] of [[-0.45, 0.3, 0.5], [0.05, 0.05, 0.65], [0.55, 0.35, 0.45], [0, 0.5, 0.55]]) {
      circle(ctx, gx * s, gy * s, gr * s, "rgba(233,240,245,0.95)");
    }
    ctx.strokeStyle = "#8ecae6"; ctx.lineWidth = s * 0.13; ctx.lineCap = "round";
    for (const gx of [-0.4, 0.05, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(gx * s, -s * 0.35);
      ctx.quadraticCurveTo(gx * s + s * 0.22, -s * 0.65, gx * s, -s * 0.95);
      ctx.stroke();
    }
  } else if (icon === "coin") {
    circle(ctx, 0, 0, s * 0.92, "#ffb703");
    ctx.strokeStyle = "#e85d04"; ctx.lineWidth = s * 0.14; ctx.stroke();
    circle(ctx, 0, 0, s * 0.66, "#ffd60a");
    rr(ctx, -s * 0.26, -s * 0.26, s * 0.52, s * 0.52, s * 0.08);
    ctx.fillStyle = "#fff3e2"; ctx.fill();
    ctx.strokeStyle = "#e85d04"; ctx.lineWidth = s * 0.09; ctx.stroke();
  }
  ctx.restore();
}

// A floating item box: red-gold tea-house gift box with a spinning "?" lid.
export function drawItemBox(ctx, x, y, w, t) {
  const bobY = Math.sin(t * 3 + x * 0.02) * w * 0.06;
  ctx.save();
  ctx.translate(x, y + bobY);
  ellipse(ctx, 0, w * 0.62 - bobY, w * 0.42, w * 0.1, "rgba(0,0,0,0.3)");
  ctx.rotate(Math.sin(t * 2.2 + x * 0.01) * 0.08);
  const grad = ctx.createLinearGradient(0, -w / 2, 0, w / 2);
  grad.addColorStop(0, "#ff5964");
  grad.addColorStop(1, "#c9184a");
  rr(ctx, -w / 2, -w / 2, w, w, w * 0.14);
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = "#ffd60a"; ctx.lineWidth = w * 0.07; ctx.stroke();
  ctx.fillStyle = "#ffd60a";
  ctx.fillRect(-w * 0.09, -w / 2, w * 0.18, w);
  ctx.fillRect(-w / 2, -w * 0.09, w, w * 0.18);
  circle(ctx, 0, 0, w * 0.24, "#fff8ec");
  text(ctx, "?", 0, w * 0.02, w * 0.42, "#c9184a");
  ctx.restore();
}

// Collectible dim sum pickup: a glowing mini steamer with a dumpling on top.
// typeIdx 0..23 shifts the dumpling colour so all 24 types read differently.
const PICKUP_COLORS = ["#ff8fab", "#ffd60a", "#fff3e2", "#ffc8dd", "#ffb703", "#f1fa8c", "#f4a259", "#ff9770"];
export function drawDimSumPickup(ctx, x, y, w, typeIdx, t) {
  const bobY = Math.sin(t * 4 + x * 0.03 + typeIdx) * w * 0.07;
  ctx.save();
  ctx.translate(x, y + bobY);
  ellipse(ctx, 0, w * 0.55 - bobY, w * 0.4, w * 0.09, "rgba(0,0,0,0.28)");
  const glow = ctx.createRadialGradient(0, 0, w * 0.1, 0, 0, w * 0.85);
  glow.addColorStop(0, "rgba(255,214,10,0.5)");
  glow.addColorStop(1, "rgba(255,214,10,0)");
  circle(ctx, 0, 0, w * 0.85, glow);
  // Steamer base
  rr(ctx, -w * 0.44, w * 0.08, w * 0.88, w * 0.34, w * 0.08);
  ctx.fillStyle = "#d9a441"; ctx.fill();
  ctx.strokeStyle = "rgba(120,72,20,0.6)"; ctx.lineWidth = Math.max(1, w * 0.03);
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath(); ctx.moveTo(i * w * 0.12, w * 0.1); ctx.lineTo(i * w * 0.13, w * 0.4); ctx.stroke();
  }
  rr(ctx, -w * 0.46, w * 0.02, w * 0.92, w * 0.1, w * 0.04);
  ctx.fillStyle = "#e63946"; ctx.fill();
  // Dumpling on top
  const col = PICKUP_COLORS[typeIdx % PICKUP_COLORS.length];
  ellipse(ctx, 0, -w * 0.14, w * 0.36, w * 0.3, col);
  ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = w * 0.05;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(-w * 0.18 + i * w * 0.18, -w * 0.34, w * 0.11, Math.PI, 0);
    ctx.stroke();
  }
  circle(ctx, -w * 0.12, -w * 0.14, w * 0.045, "#33202a");
  circle(ctx, w * 0.12, -w * 0.14, w * 0.045, "#33202a");
  ctx.restore();
}

// Trackside scenery sprites. (x, y) is the ground point, h the pixel height.
export function drawScenery(ctx, type, x, y, h, track, t) {
  ctx.save();
  ctx.translate(x, y);
  const u = h / 100;
  if (type === "lantern") {
    ctx.fillStyle = "#5a3d2b";
    ctx.fillRect(-2.5 * u, -100 * u, 5 * u, 100 * u);
    ctx.fillRect(-16 * u, -100 * u, 32 * u, 4 * u);
    for (const s of [-1, 1]) {
      const lx = s * 13 * u, ly = -82 * u + Math.sin(t * 2 + s) * 1.5 * u;
      ctx.strokeStyle = "#5a3d2b"; ctx.lineWidth = 2 * u;
      ctx.beginPath(); ctx.moveTo(lx, -98 * u); ctx.lineTo(lx, ly - 12 * u); ctx.stroke();
      ellipse(ctx, lx, ly, 13 * u, 15 * u, "#e63946");
      ctx.strokeStyle = "rgba(255,214,10,0.8)"; ctx.lineWidth = 1.6 * u;
      for (const f of [-0.6, 0, 0.6]) {
        ctx.beginPath();
        ctx.ellipse(lx, ly, Math.abs(f) * 13 * u + 2 * u, 15 * u, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "#ffd60a";
      ctx.fillRect(lx - 5 * u, ly - 17 * u, 10 * u, 4 * u);
      ctx.fillRect(lx - 1.5 * u, ly + 15 * u, 3 * u, 9 * u);
      ellipse(ctx, lx, ly, 20 * u, 22 * u, "rgba(255,120,80,0.14)");
    }
  } else if (type === "steamer") {
    const levels = 4;
    for (let i = 0; i < levels; i++) {
      const ly = -i * 17 * u;
      rr(ctx, -30 * u, ly - 17 * u, 60 * u, 17 * u, 5 * u);
      ctx.fillStyle = i % 2 ? "#d9a441" : "#e9c46a"; ctx.fill();
      ctx.strokeStyle = "rgba(120,72,20,0.55)"; ctx.lineWidth = 1.6 * u;
      for (let k = -4; k <= 4; k++) {
        ctx.beginPath(); ctx.moveTo(k * 7 * u, ly - 16 * u); ctx.lineTo(k * 7.4 * u, ly - 1 * u); ctx.stroke();
      }
      rr(ctx, -31 * u, ly - 19 * u, 62 * u, 5 * u, 2 * u);
      ctx.fillStyle = "#b97f26"; ctx.fill();
    }
    ellipse(ctx, 0, -levels * 17 * u - 6 * u, 26 * u, 9 * u, "#e9c46a");
    circle(ctx, 0, -levels * 17 * u - 13 * u, 5 * u, "#e63946");
    // Steam wisps
    ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 3 * u; ctx.lineCap = "round";
    for (const s of [-1, 0, 1]) {
      const ph = (t * 0.7 + s * 0.33) % 1;
      ctx.beginPath();
      ctx.moveTo(s * 14 * u, -levels * 17 * u - 16 * u - ph * 26 * u);
      ctx.quadraticCurveTo(s * 14 * u + 7 * u, -levels * 17 * u - 26 * u - ph * 26 * u, s * 14 * u, -levels * 17 * u - 36 * u - ph * 26 * u);
      ctx.stroke();
    }
  } else if (type === "bamboo") {
    for (const [bx, bh, lean] of [[-16, 96, -4], [0, 110, 2], [16, 88, 6], [28, 70, 9]]) {
      ctx.strokeStyle = "#2d6a4f"; ctx.lineWidth = 6 * u; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(bx * u, 0); ctx.quadraticCurveTo(bx * u + lean * u * 0.4, -bh * u * 0.55, bx * u + lean * u, -bh * u); ctx.stroke();
      ctx.strokeStyle = "#40916c"; ctx.lineWidth = 2 * u;
      for (let i = 1; i < 5; i++) {
        const ny = -bh * u * (i / 5);
        ctx.beginPath(); ctx.moveTo(bx * u + lean * u * (i / 5) - 4 * u, ny); ctx.lineTo(bx * u + lean * u * (i / 5) + 4 * u, ny); ctx.stroke();
      }
      ctx.fillStyle = "#52b788";
      for (let i = 0; i < 5; i++) {
        const a = -0.9 + i * 0.45;
        ctx.save();
        ctx.translate(bx * u + lean * u, -bh * u);
        ctx.rotate(a);
        ellipse(ctx, 11 * u, 0, 12 * u, 3.4 * u, i % 2 ? "#52b788" : "#74c69d");
        ctx.restore();
      }
    }
  } else if (type === "stall") {
    ctx.fillStyle = "#7f5539";
    ctx.fillRect(-34 * u, -42 * u, 68 * u, 42 * u);
    ctx.fillStyle = "#9c6644";
    ctx.fillRect(-34 * u, -42 * u, 68 * u, 7 * u);
    for (const s of [-1, 1]) { ctx.fillStyle = "#5a3d2b"; ctx.fillRect(s * 32 * u - 2.5 * u, -78 * u, 5 * u, 78 * u); }
    // Striped awning
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? "#fff3e2" : track.banner;
      ctx.beginPath();
      ctx.moveTo((-42 + i * 14) * u, -62 * u);
      ctx.lineTo((-35 + i * 14) * u, -84 * u);
      ctx.lineTo((-21 + i * 14) * u, -84 * u);
      ctx.lineTo((-28 + i * 14) * u, -62 * u);
      ctx.closePath(); ctx.fill();
    }
    // Dim sum on the counter
    for (let i = 0; i < 4; i++) {
      const gx = (-24 + i * 16) * u;
      rr(ctx, gx - 7 * u, -52 * u, 14 * u, 9 * u, 2 * u);
      ctx.fillStyle = "#e9c46a"; ctx.fill();
      ellipse(ctx, gx, -54 * u, 5.5 * u, 4 * u, PICKUP_COLORS[i % 8]);
    }
    ellipse(ctx, 0, -88 * u, 9 * u, 10 * u, "#e63946");
  } else if (type === "teapot") {
    ellipse(ctx, 0, -34 * u, 34 * u, 30 * u, "#457b9d");
    ellipse(ctx, -10 * u, -46 * u, 15 * u, 10 * u, "rgba(255,255,255,0.35)");
    ctx.beginPath();
    ctx.moveTo(28 * u, -44 * u);
    ctx.quadraticCurveTo(52 * u, -58 * u, 56 * u, -38 * u);
    ctx.quadraticCurveTo(44 * u, -30 * u, 30 * u, -28 * u);
    ctx.closePath(); ctx.fillStyle = "#457b9d"; ctx.fill();
    ctx.strokeStyle = "#1d3557"; ctx.lineWidth = 6 * u;
    ctx.beginPath(); ctx.arc(-38 * u, -38 * u, 15 * u, 1.1, 4.6); ctx.stroke();
    ellipse(ctx, 0, -63 * u, 15 * u, 6 * u, "#1d3557");
    circle(ctx, 0, -70 * u, 5.5 * u, "#ffd60a");
    ctx.fillStyle = "#f1faee";
    ctx.beginPath(); ctx.arc(0, -34 * u, 13 * u, 0, Math.PI * 2); ctx.fill();
    text(ctx, "茶", 0, -33 * u, 17 * u, "#e63946");
    ctx.fillStyle = "#5a3d2b";
    ctx.fillRect(-30 * u, -6 * u, 60 * u, 6 * u);
  } else if (type === "sign" || type === "neon") {
    ctx.fillStyle = "#3a3f4b";
    ctx.fillRect(-3 * u, -92 * u, 6 * u, 92 * u);
    const neon = type === "neon";
    const chars = neon ? "夜市點心" : "茶樓點心";
    rr(ctx, -17 * u, -118 * u, 34 * u, 92 * u, 6 * u);
    ctx.fillStyle = neon ? "#141428" : "#fff3e2"; ctx.fill();
    ctx.strokeStyle = neon ? track.accent : "#e63946";
    ctx.lineWidth = 3 * u; ctx.stroke();
    if (neon) { ctx.shadowColor = track.accent; ctx.shadowBlur = 14 * u; }
    for (let i = 0; i < 4; i++) {
      text(ctx, chars[i], 0, (-102 + i * 22) * u, 19 * u, neon ? "#ff8fab" : "#c9184a");
    }
    ctx.shadowBlur = 0;
  } else if (type === "umbrella") {
    ctx.strokeStyle = "#5a3d2b"; ctx.lineWidth = 4 * u;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -72 * u); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? "#fff3e2" : track.banner;
      ctx.beginPath();
      ctx.moveTo(0, -96 * u);
      const a1 = Math.PI + (i / 6) * Math.PI, a2 = Math.PI + ((i + 1) / 6) * Math.PI;
      ctx.lineTo(Math.cos(a1) * 46 * u, -72 * u + Math.sin(a1) * 10 * u);
      ctx.quadraticCurveTo(Math.cos((a1 + a2) / 2) * 50 * u, -80 * u, Math.cos(a2) * 46 * u, -72 * u + Math.sin(a2) * 10 * u);
      ctx.closePath(); ctx.fill();
    }
    circle(ctx, 0, -98 * u, 4 * u, "#ffd60a");
    ellipse(ctx, 0, -34 * u, 22 * u, 5 * u, "#fff3e2");
    ctx.fillStyle = "#7f5539"; ctx.fillRect(-2 * u, -34 * u, 4 * u, 34 * u);
  } else if (type === "boat") {
    ctx.beginPath();
    ctx.moveTo(-52 * u, -14 * u);
    ctx.quadraticCurveTo(0, 4 * u, 52 * u, -14 * u);
    ctx.lineTo(42 * u, -26 * u);
    ctx.lineTo(-42 * u, -26 * u);
    ctx.closePath();
    ctx.fillStyle = "#7f5539"; ctx.fill();
    ctx.fillStyle = "#e63946"; ctx.fillRect(-42 * u, -30 * u, 84 * u, 5 * u);
    ctx.strokeStyle = "#5a3d2b"; ctx.lineWidth = 4 * u;
    ctx.beginPath(); ctx.moveTo(0, -26 * u); ctx.lineTo(0, -98 * u); ctx.stroke();
    // Junk sail with battens
    ctx.beginPath();
    ctx.moveTo(3 * u, -96 * u);
    ctx.quadraticCurveTo(44 * u, -80 * u, 40 * u, -34 * u);
    ctx.lineTo(3 * u, -30 * u);
    ctx.closePath();
    ctx.fillStyle = "#f4a261"; ctx.fill();
    ctx.strokeStyle = "rgba(120,60,20,0.6)"; ctx.lineWidth = 2 * u;
    for (let i = 1; i < 5; i++) {
      const sy = -96 * u + i * 14 * u;
      ctx.beginPath(); ctx.moveTo(3 * u, sy); ctx.quadraticCurveTo(30 * u, sy + 4 * u, 41 * u, sy + 8 * u); ctx.stroke();
    }
    ellipse(ctx, -18 * u, -44 * u, 8 * u, 10 * u, "#e63946");
  } else if (type === "arch" || type === "gantry") {
    // Drawn wide: h is the full span height; caller scales x by road width.
    const span = h * 2.6;
    for (const s of [-1, 1]) {
      ctx.fillStyle = "#c9184a";
      ctx.fillRect(s * span / 2 - 7 * u, -h, 14 * u, h);
      ctx.fillStyle = "#ffd60a";
      ctx.fillRect(s * span / 2 - 9 * u, -h, 18 * u, 8 * u);
      ellipse(ctx, s * span / 2, -h + 26 * u, 11 * u, 13 * u, "#e63946");
    }
    rr(ctx, -span / 2 - 16 * u, -h - 34 * u, span + 32 * u, 38 * u, 8 * u);
    ctx.fillStyle = track.banner; ctx.fill();
    ctx.strokeStyle = "#ffd60a"; ctx.lineWidth = 3.5 * u; ctx.stroke();
    const label = type === "gantry" ? "DIM SUM DASH" : "飲茶 • YUM CHA";
    outlinedText(ctx, label, 0, -h - 14 * u, 30 * u, "#fff8ec", "rgba(59,13,30,0.85)");
    for (let i = -4; i <= 4; i++) {
      if (i === 0) continue;
      ellipse(ctx, i * span / 9, -h + 14 * u, 7 * u, 8.5 * u, i % 2 ? "#e63946" : "#ffd60a");
    }
  }
  ctx.restore();
}
