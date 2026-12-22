// data.js — every catalogue Dim Sum Dash races with: 4 tracks, 12 racers,
// 8 items, 24 collectible dim sum, 4 modes, cup points and difficulty levels.
// Pure data plus a seeded RNG so staged screenshots and races are reproducible.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const RACER_COUNT = 12;
export const CUP_POINTS = [15, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeIn = (a, b, t) => a + (b - a) * t * t;
export const easeInOut = (a, b, t) => a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);
export const overlap = (x1, w1, x2, w2, pct = 1) => {
  const half = pct / 2;
  return !(x1 + w1 * half < x2 - w2 * half || x1 - w1 * half > x2 + w2 * half);
};

export function formatTime(seconds) {
  if (!isFinite(seconds) || seconds == null) return "--:--.---";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);
  return `${m}:${String(s).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
}

// 12 dim sum racers. kind picks the head shape art.js draws; stats are 1..10.
export const RACERS = [
  { name: "Har Gow Harry", short: "HARRY", kind: "hargow", color: "#ff8fab", accent: "#c9184a", speed: 7, accel: 8, handling: 8 },
  { name: "Siu Mai Sue", short: "SUE", kind: "siumai", color: "#ffd60a", accent: "#e85d04", speed: 8, accel: 7, handling: 7 },
  { name: "Bao Bun Ben", short: "BEN", kind: "bun", color: "#fff3e2", accent: "#9c6644", speed: 6, accel: 9, handling: 9 },
  { name: "Cheung Fun Cherry", short: "CHERRY", kind: "roll", color: "#ffc8dd", accent: "#ff5d8f", speed: 9, accel: 6, handling: 6 },
  { name: "Egg Tart Ella", short: "ELLA", kind: "tart", color: "#ffb703", accent: "#fb8500", speed: 8, accel: 8, handling: 6 },
  { name: "Turnip Cake Tom", short: "TOM", kind: "cake", color: "#f1fa8c", accent: "#588157", speed: 7, accel: 6, handling: 8 },
  { name: "Spring Roll Rosa", short: "ROSA", kind: "springroll", color: "#f4a259", accent: "#bc4b51", speed: 9, accel: 7, handling: 5 },
  { name: "Wonton Wanda", short: "WANDA", kind: "wonton", color: "#ff9770", accent: "#d62828", speed: 7, accel: 9, handling: 7 },
  { name: "Lotus Bun Luna", short: "LUNA", kind: "lotus", color: "#b7e4c7", accent: "#2d6a4f", speed: 6, accel: 8, handling: 10 },
  { name: "Sesame Ball Sam", short: "SAM", kind: "sesame", color: "#e6ccb2", accent: "#7f5539", speed: 8, accel: 6, handling: 8 },
  { name: "Mango Pudding Mia", short: "MIA", kind: "pudding", color: "#ffcf56", accent: "#ef476f", speed: 10, accel: 5, handling: 6 },
  { name: "Tea Cup Theo", short: "THEO", kind: "teacup", color: "#90e0d8", accent: "#0077b6", speed: 7, accel: 7, handling: 9 },
];

// 8 items. power ranks comeback strength for the position-weighted roulette.
export const ITEMS = [
  { id: "chili", name: "Chili Oil Boost", icon: "chili", color: "#e63946", power: 3, desc: "Hot oil in the tank: big boost" },
  { id: "slick", name: "Soy Slick", icon: "slick", color: "#5a189a", power: 2, desc: "Drop a slippery soy puddle behind" },
  { id: "shield", name: "Tea Shield", icon: "shield", color: "#2a9d8f", power: 2, desc: "A bubble of jasmine tea blocks one hit" },
  { id: "ginger", name: "Ginger Snap", icon: "ginger", color: "#f4a259", power: 4, desc: "Snap the rival just ahead into a spin" },
  { id: "star", name: "Sesame Star", icon: "star", color: "#ffd60a", power: 5, desc: "Invincible, faster, and bumps spin rivals" },
  { id: "dart", name: "Chopstick Dart", icon: "dart", color: "#bc6c25", power: 4, desc: "Launch chopsticks straight ahead" },
  { id: "steam", name: "Steam Cloud", icon: "steam", color: "#ced4da", power: 4, desc: "Steam blinds and slows everyone ahead" },
  { id: "coin", name: "Lucky Coin", icon: "coin", color: "#ffb703", power: 1, desc: "Magnet burst: nearby dim sum fly to you" },
];

// 24 collectible dim sum types scattered on every track as pickups.
export const DIM_SUM = [
  "Har Gow", "Siu Mai", "Char Siu Bao", "Cheung Fun", "Egg Tart", "Turnip Cake",
  "Spring Roll", "Wonton", "Lotus Bun", "Sesame Ball", "Mango Pudding", "Tea Egg",
  "Chicken Feet", "Beef Ball", "Shrimp Roll", "Taro Dumpling", "Radish Puff",
  "Pork Rib", "Bean Curd Roll", "Water Chestnut Cake", "Coconut Tart",
  "Black Sesame Roll", "Osmanthus Jelly", "Red Bean Bun",
];

// 4 tracks: palette + scenery set + recipe key (track.js builds the segments).
export const TRACKS = [
  {
    id: "harbor", name: "Harbor Breakfast", sub: "Victoria Harbour at sunrise",
    laps: 3, scenery: ["lantern", "boat", "steamer", "sign", "umbrella"],
    sky: ["#2b6cb0", "#90cdf4", "#fef3c7"], sun: "#fff7ae", sunY: 150,
    hillsFar: "#5b8e7d", hillsNear: "#386641", ground: ["#74c69d", "#52b788"],
    road: ["#6c757d", "#616a72"], rumble: ["#e63946", "#f8f9fa"], lane: "#ffe66d",
    fog: "#cfe8f5", banner: "#e63946", accent: "#ffd60a",
  },
  {
    id: "market", name: "Bamboo Market", sub: "Steam, stalls and tight corners",
    laps: 3, scenery: ["bamboo", "stall", "steamer", "lantern", "teapot"],
    sky: ["#40916c", "#95d5b2", "#fefae0"], sun: "#fff3b0", sunY: 110,
    hillsFar: "#2d6a4f", hillsNear: "#1b4332", ground: ["#95d5b2", "#74c69d"],
    road: ["#8a817c", "#7d746e"], rumble: ["#2a9d8f", "#fefae0"], lane: "#ffffff",
    fog: "#d8f3dc", banner: "#2a9d8f", accent: "#ffb703",
  },
  {
    id: "terrace", name: "Tea Terrace", sub: "Golden hour over the tea hills",
    laps: 3, scenery: ["teapot", "umbrella", "arch", "lantern", "steamer"],
    sky: ["#7b2d8b", "#e76f51", "#f4a261"], sun: "#ffe8d6", sunY: 240,
    hillsFar: "#6d597a", hillsNear: "#355070", ground: ["#b56576", "#a44a63"],
    road: ["#5d5a66", "#524f5c"], rumble: ["#f4a261", "#fff1e6"], lane: "#ffd60a",
    fog: "#f2c6a0", banner: "#e76f51", accent: "#ffd60a",
  },
  {
    id: "neon", name: "Neon Night Market", sub: "Midnight snacks under neon signs",
    laps: 3, scenery: ["neon", "stall", "lantern", "sign", "steamer"],
    sky: ["#0b132b", "#1c2541", "#3a506b"], sun: "#e0fbfc", sunY: 90,
    hillsFar: "#22223b", hillsNear: "#16162a", ground: ["#2b2d42", "#23253a"],
    road: ["#3d405b", "#353850"], rumble: ["#ef476f", "#06d6a0"], lane: "#ffd166",
    fog: "#2b3350", banner: "#ef476f", accent: "#06d6a0",
  },
];

export const MODES = [
  { id: "cup", name: "GRAND CUP", desc: "All 4 tracks, points every race" },
  { id: "single", name: "SINGLE RACE", desc: "Pick a track, 3 laps, 12 racers" },
  { id: "trial", name: "TIME TRIAL", desc: "Solo against the clock, best lap" },
  { id: "endless", name: "ENDLESS RUSH", desc: "Endless laps, endless items" },
];

export const DIFFICULTIES = [
  { id: "mild", name: "MILD", aiSpeed: 0.92, aiItem: 0.5 },
  { id: "spicy", name: "SPICY", aiSpeed: 1.0, aiItem: 1 },
  { id: "extra", name: "EXTRA HOT", aiSpeed: 1.07, aiItem: 1.5 },
];
