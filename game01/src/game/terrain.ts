/**
 * 송파구 배경 지도.
 *
 * 지도 좌표: x 0~800, y는 남쪽(0)에서 북쪽(한강)으로 갈수록 커진다.
 * 비행 순서: 가락시장 → 양재대로 → 중대로 → 올림픽공원 → 석촌호수·롯데월드타워·잠실역(올림픽로)
 *          → 잠실 아파트 단지·잠실종합운동장(탄천) → 올림픽대로 → 한강·잠실대교
 *
 * 지도는 300px 높이의 조각(chunk)으로 한 번만 그려 캐시하고, 매 프레임에는 조각 이미지만 붙인다.
 * 롯데월드타워는 높이감을 주기 위해 매 프레임 원근(시차)을 넣어 따로 그린다.
 */
import { H, W } from "./constants";

type Ctx = CanvasRenderingContext2D;

// ───────────────────────── 난수 ─────────────────────────

export function hash(x: number, y: number, seed: number): number {
  let h =
    Math.imul(x | 0, 374761393) ^
    Math.imul(y | 0, 668265263) ^
    Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function mulberry32(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rngFor = (a: number, b: number, c: number) => mulberry32(Math.floor(hash(a, b, c) * 4294967296));

// ───────────────────────── 지도 형상 ─────────────────────────

/** 송파대로: 남쪽(가락·문정)에서 북서쪽(잠실역·잠실대교)으로 비스듬히 뻗는다 */
const DAERO: [number, number][] = [
  [560, -300],
  [545, 600],
  [515, 1300],
  [470, 2400],
  [434, 2900],
  [416, 3110],
  [392, 3500],
  [380, 4160],
];
export const DAERO_HALF = 24;

export function daeroX(y: number): number {
  if (y <= DAERO[0][1]) return DAERO[0][0];
  for (let i = 1; i < DAERO.length; i++) {
    const [x1, y1] = DAERO[i];
    if (y <= y1) {
      const [x0, y0] = DAERO[i - 1];
      return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
    }
  }
  return DAERO[DAERO.length - 1][0];
}

/** 동서 방향 큰길: 양재대로, 중대로, 올림픽로, 올림픽대로 */
const MAJORS = [
  { y: 600, h: 14 },
  { y: 1500, h: 14 },
  { y: 3160, h: 16 },
  { y: 4185, h: 16 },
];

const RIVER_Y = 4255;
const RIVER_END = 5900;
const riverEdge = (x: number) => RIVER_Y + 14 * Math.sin(x / 140);
const BRIDGE_X = 380;
const BRIDGE_HALF = 20;
const tancheonX = (y: number) => 26 + 7 * Math.sin(y / 110);

interface Rect {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
interface Ellipse {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

const LAKES: Ellipse[] = [
  { cx: 314, cy: 2880, rx: 85, ry: 160 }, // 석촌호수 서호
  { cx: 559, cy: 2880, rx: 85, ry: 160 }, // 석촌호수 동호
];
export const TOWER = { x: 566, y: 3098, half: 26 };
const PARK: Rect = { x0: 590, x1: W, y0: 1880, y1: 2660 };
const MOAT: Ellipse = { cx: 705, cy: 2250, rx: 92, ry: 150 };
const MARKET: Rect = { x0: 60, x1: 390, y0: 130, y1: 530 };
const STADIUM: Rect = { x0: 40, x1: 340, y0: 3540, y1: 4140 };
const LOTTE_W: Rect = { x0: 196, x1: 396, y0: 3058, y1: 3138 };
const LOTTE_E: Rect = { x0: 478, x1: 700, y0: 3060, y1: 3138 };

const inRect = (r: Rect, x: number, y: number, m = 0) =>
  x >= r.x0 - m && x <= r.x1 + m && y >= r.y0 - m && y <= r.y1 + m;
const ellipseD = (e: Ellipse, x: number, y: number) =>
  ((x - e.cx) / e.rx) ** 2 + ((y - e.cy) / e.ry) ** 2;

/** 일반 건물 블록을 놓지 않는 곳 (랜드마크·물가) */
function reserved(x: number, y: number) {
  return (
    inRect(MARKET, x, y, 12) ||
    inRect(PARK, x, y, 12) ||
    inRect(STADIUM, x, y, 12) ||
    inRect(LOTTE_W, x, y, 14) ||
    inRect(LOTTE_E, x, y, 14) ||
    LAKES.some((l) => ellipseD(l, x, y) < 1.6) ||
    (y > 4150 && y < RIVER_END + 40)
  );
}

export function waterAt(x: number, y: number) {
  if (y >= riverEdge(x) && y < RIVER_END) return Math.abs(x - BRIDGE_X) > BRIDGE_HALF;
  if (x < tancheonX(y)) return true;
  if (LAKES.some((l) => ellipseD(l, x, y) <= 1)) return true;
  const m = ellipseD(MOAT, x, y);
  return m > 0.86 && m < 1;
}

/** 화면 좌표 → 지도 y */
export const mapYAt = (screenY: number, mapDist: number) => mapDist + (H - screenY);
export const screenYOf = (mapY: number, mapDist: number) => H - (mapY - mapDist);

/** 지상 유닛을 놓을 수 있는 곳인지 (물·타워 위는 불가) */
export function isLand(x: number, screenY: number, mapDist: number) {
  const y = mapYAt(screenY, mapDist);
  if (waterAt(x, y)) return false;
  if (Math.abs(x - TOWER.x) < 40 && Math.abs(y - TOWER.y) < 40) return false;
  return true;
}

export function roadXAtScreen(screenY: number, mapDist: number) {
  return daeroX(mapYAt(screenY, mapDist));
}

// ───────────────────────── 시간대(스테이지)별 색 ─────────────────────────

export const VARIANT_NAMES = ["낮", "노을", "밤"];
export const variantOf = (stage: number) => (stage - 1) % 3;

const P = {
  ground: "#bdb9b0",
  lot: "#d6d1c6",
  road: "#4d5056",
  road2: "#8f8d88",
  lane: "#f4f4f4",
  center: "#f2c94c",
  park: "#7cab57",
  park2: "#6a9c48",
  path: "#ddd2b6",
  tree: "#3d7536",
  treeHi: "#5b9a4c",
  water: "#3b7cb5",
  waterHi: "#7fb2dd",
  shore: "#cdbf9c",
  roofs: ["#ece7dc", "#dcd6cb", "#c9cfd6", "#b7c3ce", "#e5d3bb", "#d4dde6", "#c8b8a6"],
  facade: "#a9a398",
  window: "#6f8296",
  shadow: "rgba(20,24,30,0.28)",
};

/** 낮은 그대로, 노을·밤은 곱하기(multiply)로 색을 입힌다 */
const TINT: (string | null)[] = [null, "#ffc898", "#1f2a52"];

// ───────────────────────── 조각 캐시 ─────────────────────────

const CH = 300;
const XS = [0, 120, 260, 400, 540, 670, W];
const ROW = 170;
let renderScale = 2;
const cache = new Map<string, HTMLCanvasElement>();
const MAX_CACHE = 10;

export function setRenderScale(s: number) {
  if (s !== renderScale) {
    renderScale = s;
    cache.clear();
  }
}

function getChunk(ci: number, variant: number) {
  const key = `${variant}:${ci}`;
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const c = document.createElement("canvas");
  c.width = W * renderScale;
  c.height = CH * renderScale;
  const ctx = c.getContext("2d")!;
  // y축을 뒤집어 지도 좌표(북쪽이 +y) 그대로 그린다
  ctx.setTransform(renderScale, 0, 0, -renderScale, 0, renderScale * (ci + 1) * CH);
  paintMap(ctx, ci * CH, (ci + 1) * CH, variant);
  cache.set(key, c);
  if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value!);
  return c;
}

export function drawTerrain(ctx: Ctx, mapDist: number, stage: number) {
  const v = variantOf(stage);
  const s = renderScale;
  for (let ci = Math.floor(mapDist / CH); ci * CH < mapDist + H; ci++) {
    const img = getChunk(ci, v);
    const sy = Math.round(screenYOf((ci + 1) * CH, mapDist) * s) / s;
    ctx.drawImage(img, 0, sy, W, CH);
  }
}

// ───────────────────────── 지도 그리기 (지도 좌표, y 위쪽) ─────────────────────────

type Lights = number[]; // [x, y, kind] 반복. kind 0 = 창문, 1 = 가로등

function paintMap(ctx: Ctx, y0: number, y1: number, v: number) {
  const lights: Lights = [];
  ctx.fillStyle = P.ground;
  ctx.fillRect(0, y0, W, y1 - y0);

  // 골목길(격자)
  ctx.fillStyle = P.road2;
  for (const x of XS) ctx.fillRect(x - 6, y0, 12, y1 - y0);
  for (let k = Math.floor(y0 / ROW); k <= Math.ceil(y1 / ROW); k++) ctx.fillRect(0, k * ROW - 5, W, 10);

  // 일반 블록: 화면 위(북쪽)부터 그려야 아래 건물이 앞을 가린다
  const k0 = Math.floor((y0 - 90) / ROW);
  const k1 = Math.floor((y1 + 70) / ROW);
  for (let k = k1; k >= k0; k--) {
    for (let i = 0; i < XS.length - 1; i++) drawCell(ctx, i, k, lights);
  }

  // 랜드마크
  if (overlaps(MARKET, y0, y1)) drawMarket(ctx);
  if (overlaps(PARK, y0, y1)) drawOlympicPark(ctx);
  if (y1 > 2650 && y0 < 3200) drawSeokchon(ctx, lights);
  if (overlaps(STADIUM, y0, y1)) drawStadium(ctx);

  drawTancheon(ctx, y0, y1);
  if (y1 > 4150) drawHanRiver(ctx, y0, y1);
  drawMajorRoads(ctx, y0, y1, lights);

  // 시간대 색 + 밤 조명
  const tint = TINT[v];
  if (tint) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = tint;
    ctx.fillRect(0, y0, W, y1 - y0);
    ctx.restore();
  }
  if (v === 2) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < lights.length; i += 3) {
      const x = lights[i];
      const y = lights[i + 1];
      if (lights[i + 2] === 0) {
        ctx.fillStyle = "rgba(255, 214, 130, 0.85)";
        ctx.fillRect(x - 1.75, y - 1.5, 3.5, 3);
      } else {
        const g = ctx.createRadialGradient(x, y, 0, x, y, 11);
        g.addColorStop(0, "rgba(255, 205, 130, 0.32)");
        g.addColorStop(1, "rgba(255, 220, 150, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - 11, y - 11, 22, 22);
      }
    }
    ctx.restore();
  }
}

const overlaps = (r: Rect, y0: number, y1: number) => r.y1 + 60 > y0 && r.y0 - 60 < y1;

function tree(ctx: Ctx, x: number, y: number, r: number) {
  ctx.fillStyle = P.tree;
  ctx.beginPath();
  ctx.arc(x + 1.5, y - 1.5, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.treeHi;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.78, 0, Math.PI * 2);
  ctx.fill();
}

/** 3/4 시점 건물: 아래쪽(남쪽)에 창문 있는 정면, 위쪽에 옥상, 오른쪽 아래로 그림자 */
function building(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  d: number,
  ht: number,
  roof: string,
  lights: Lights,
  rnd: () => number,
) {
  const fh = ht * 0.42;
  ctx.fillStyle = P.shadow;
  ctx.fillRect(x + ht * 0.3, y - ht * 0.18, w, d + fh);
  ctx.fillStyle = P.facade;
  ctx.fillRect(x, y, w, fh);
  ctx.fillStyle = P.window;
  const rows = Math.max(1, Math.floor((fh - 2) / 7));
  const cols = Math.max(1, Math.floor((w - 3) / 7));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = x + 3 + c * 7;
      const wy = y + 3 + r * 7;
      ctx.fillRect(wx, wy, 3.5, 3);
      if (rnd() < 0.3) lights.push(wx + 1.75, wy + 1.5, 0);
    }
  }
  ctx.fillStyle = roof;
  ctx.fillRect(x, y + fh, w, d);
  ctx.strokeStyle = "rgba(0,0,0,0.18)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + fh + 0.5, w - 1, d - 1);
  if (w > 26) {
    ctx.fillStyle = "rgba(0,0,0,0.13)";
    ctx.fillRect(x + w * 0.3, y + fh + d * 0.3, Math.max(5, w * 0.14), d * 0.4);
  }
}

function blockedByRoad(xa: number, xb: number, ya: number, yb: number) {
  for (const yy of [ya, (ya + yb) / 2, yb]) {
    const dx = daeroX(yy);
    if (xb > dx - DAERO_HALF - 6 && xa < dx + DAERO_HALF + 6) return true;
  }
  return MAJORS.some((m) => yb > m.y - m.h - 4 && ya < m.y + m.h + 4);
}

function drawCell(ctx: Ctx, i: number, k: number, lights: Lights) {
  const x0 = i === 0 ? 62 : XS[i] + 9;
  const x1 = XS[i + 1] - 9;
  const cy0 = k * ROW + 8;
  const cy1 = (k + 1) * ROW - 8;
  if (reserved((x0 + x1) / 2, (cy0 + cy1) / 2)) return;
  const rnd = rngFor(i, k, 11);
  const r = rnd();
  const cw = x1 - x0;
  const chh = cy1 - cy0;
  ctx.fillStyle = P.lot;
  ctx.fillRect(x0, cy0, cw, chh);

  if (r < 0.48) {
    // 아파트 단지: 판상형 동 2줄
    const roof = P.roofs[Math.floor(rnd() * P.roofs.length)];
    for (let j = 1; j >= 0; j--) {
      const y = cy0 + 12 + j * 74;
      const split = cw > 110 && rnd() < 0.5;
      const ht = 38 + rnd() * 55;
      const parts = split ? 2 : 1;
      const w = (cw - 20 - (parts - 1) * 12) / parts;
      for (let p = parts - 1; p >= 0; p--) {
        const x = x0 + 10 + p * (w + 12);
        if (blockedByRoad(x, x + w, y, y + 22 + ht * 0.42)) continue;
        building(ctx, x, y, w, 22, ht, roof, lights, rnd);
      }
    }
    for (let t = 0; t < 5; t++) {
      const tx = x0 + 6 + rnd() * (cw - 12);
      const ty = cy0 + 4 + rnd() * 8;
      if (!blockedByRoad(tx - 4, tx + 4, ty - 4, ty + 4)) tree(ctx, tx, ty, 4);
    }
  } else if (r < 0.74) {
    // 저층 주택가
    for (let gy = 3; gy >= 0; gy--) {
      for (let gx = 0; gx < 4; gx++) {
        const cellW = cw / 4;
        const cellH = chh / 4;
        const w = cellW - 8 - rnd() * 6;
        const d = cellH - 22 - rnd() * 8;
        const ht = 8 + rnd() * 12;
        const x = x0 + 4 + gx * cellW;
        const y = cy0 + 4 + gy * cellH;
        if (d < 6 || blockedByRoad(x, x + w, y, y + d + ht)) continue;
        building(ctx, x, y, w, d, ht, P.roofs[Math.floor(rnd() * P.roofs.length)], lights, rnd);
      }
    }
  } else if (r < 0.82) {
    // 학교: 운동장 + 교사동
    if (!blockedByRoad(x0, x1, cy0, cy1)) {
      ctx.fillStyle = "#c49a6c";
      ctx.fillRect(x0 + 8, cy0 + 8, cw - 16, chh * 0.5);
      ctx.strokeStyle = "rgba(255,255,255,0.7)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(x0 + cw / 2, cy0 + 8 + chh * 0.25, cw / 2 - 16, chh * 0.18, 0, 0, Math.PI * 2);
      ctx.stroke();
      building(ctx, x0 + 10, cy0 + chh * 0.62, cw - 20, 22, 30, "#e7dcc8", lights, rnd);
    }
  } else if (r < 0.9) {
    // 근린공원
    ctx.fillStyle = P.park;
    ctx.fillRect(x0, cy0, cw, chh);
    for (let t = 0; t < 14; t++) {
      const tx = x0 + 8 + rnd() * (cw - 16);
      const ty = cy0 + 8 + rnd() * (chh - 16);
      if (!blockedByRoad(tx - 6, tx + 6, ty - 6, ty + 6)) tree(ctx, tx, ty, 5 + rnd() * 3);
    }
  } else {
    // 업무용 빌딩
    const n = cw > 100 ? 2 : 1;
    for (let p = n - 1; p >= 0; p--) {
      const w = 44;
      const x = x0 + 12 + p * (cw / n);
      const y = cy0 + 20 + rnd() * 30;
      if (blockedByRoad(x, x + w, y, y + 100)) continue;
      building(ctx, x, y, w, 40, 90 + rnd() * 60, "#9fb6c9", lights, rnd);
    }
  }
}

function drawMarket(ctx: Ctx) {
  const m = MARKET;
  ctx.fillStyle = "#cfcabd";
  ctx.fillRect(m.x0, m.y0, m.x1 - m.x0, m.y1 - m.y0);
  const rnd = rngFor(1, 2, 3);
  // 긴 경매장 지붕
  for (let j = 5; j >= 0; j--) {
    const y = m.y0 + 18 + j * 62;
    const x = m.x0 + 14;
    const w = m.x1 - m.x0 - 28;
    ctx.fillStyle = P.shadow;
    ctx.fillRect(x + 8, y - 6, w, 40);
    ctx.fillStyle = "#8fb3c9";
    ctx.fillRect(x, y, w, 40);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    for (let s = 0; s < w; s += 9) ctx.fillRect(x + s, y, 2, 40);
    ctx.fillStyle = "#6d93ab";
    ctx.fillRect(x, y + 18, w, 4);
    // 주차된 트럭
    for (let c = 0; c < 10; c++) {
      ctx.fillStyle = ["#f4f4f4", "#3a6ea5", "#d9534f", "#e0b437"][Math.floor(rnd() * 4)];
      ctx.fillRect(x + 6 + rnd() * (w - 16), y - 14, 9, 6);
    }
  }
}

function drawOlympicPark(ctx: Ctx) {
  const p = PARK;
  const rnd = rngFor(7, 7, 7);
  ctx.fillStyle = P.park;
  ctx.fillRect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0);
  // 잔디마당
  ctx.fillStyle = "#93bf6a";
  ctx.beginPath();
  ctx.ellipse(705, 2250, 60, 105, 0, 0, Math.PI * 2);
  ctx.fill();
  // 몽촌토성(언덕) + 해자
  ctx.strokeStyle = "#5e8f40";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.ellipse(MOAT.cx, MOAT.cy, MOAT.rx * 0.84, MOAT.ry * 0.84, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = P.water;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.ellipse(MOAT.cx, MOAT.cy, MOAT.rx * 0.963, MOAT.ry * 0.963, 0, 0, Math.PI * 2);
  ctx.stroke();
  // 산책로
  ctx.strokeStyle = P.path;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(600, 1900);
  ctx.bezierCurveTo(640, 2050, 600, 2200, 630, 2420);
  ctx.bezierCurveTo(645, 2520, 640, 2590, 650, 2640);
  ctx.stroke();
  // 작은 호수
  ctx.fillStyle = P.water;
  ctx.beginPath();
  ctx.ellipse(645, 1990, 30, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  // 나무
  for (let t = 0; t < 230; t++) {
    const x = p.x0 + 8 + rnd() * (p.x1 - p.x0 - 16);
    const y = p.y0 + 8 + rnd() * (p.y1 - p.y0 - 16);
    const d = ellipseD(MOAT, x, y);
    if (d > 0.7 && d < 1.12) continue;
    if (ellipseD({ cx: 645, cy: 1990, rx: 36, ry: 28 }, x, y) < 1) continue;
    if (ellipseD({ cx: 705, cy: 2250, rx: 62, ry: 108 }, x, y) < 1) continue;
    tree(ctx, x, y, 4 + rnd() * 3);
  }
  // 세계평화의 문 광장
  ctx.fillStyle = "#e3dccb";
  ctx.beginPath();
  ctx.arc(650, 2615, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.shadow;
  ctx.beginPath();
  ctx.moveTo(603, 2618);
  ctx.lineTo(658, 2604);
  ctx.lineTo(713, 2618);
  ctx.lineTo(713, 2610);
  ctx.lineTo(658, 2596);
  ctx.lineTo(603, 2610);
  ctx.fill();
  ctx.fillStyle = "#f3f1ea";
  ctx.beginPath();
  ctx.moveTo(595, 2632);
  ctx.lineTo(650, 2618);
  ctx.lineTo(705, 2632);
  ctx.lineTo(705, 2641);
  ctx.lineTo(650, 2627);
  ctx.lineTo(595, 2641);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#c0392b";
  ctx.fillRect(646, 2616, 8, 14);
}

function drawSeokchon(ctx: Ctx, lights: Lights) {
  const rnd = rngFor(3, 3, 3);
  for (const l of LAKES) {
    ctx.fillStyle = P.park;
    ctx.beginPath();
    ctx.ellipse(l.cx, l.cy, l.rx + 22, l.ry + 22, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let t = 0; t < 70; t++) {
      const a = rnd() * Math.PI * 2;
      const s = 1.08 + rnd() * 0.12;
      tree(ctx, l.cx + Math.cos(a) * l.rx * s, l.cy + Math.sin(a) * l.ry * s, 4 + rnd() * 2);
    }
    ctx.fillStyle = P.shore;
    ctx.beginPath();
    ctx.ellipse(l.cx, l.cy, l.rx + 5, l.ry + 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = P.water;
    ctx.beginPath();
    ctx.ellipse(l.cx, l.cy, l.rx, l.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = P.waterHi;
    ctx.lineWidth = 1.5;
    for (let w = 0; w < 14; w++) {
      const x = l.cx + (rnd() - 0.5) * l.rx * 1.2;
      const y = l.cy + (rnd() - 0.5) * l.ry * 1.4;
      ctx.beginPath();
      ctx.moveTo(x - 6, y);
      ctx.quadraticCurveTo(x, y + 3, x + 6, y);
      ctx.stroke();
    }
  }
  // 서호의 작은 섬과 성
  ctx.fillStyle = P.shore;
  ctx.beginPath();
  ctx.arc(300, 2985, 24, 0, Math.PI * 2);
  ctx.fill();
  tree(ctx, 286, 2975, 5);
  tree(ctx, 314, 2972, 5);
  ctx.fillStyle = "#f6f1f5";
  ctx.fillRect(294, 2982, 14, 12);
  ctx.fillStyle = "#e48fb0";
  for (const cx of [294, 301, 308]) {
    ctx.beginPath();
    ctx.moveTo(cx - 3.5, 2994);
    ctx.lineTo(cx, 3004 + (cx === 301 ? 4 : 0));
    ctx.lineTo(cx + 3.5, 2994);
    ctx.fill();
  }
  // 호수 북쪽 복합시설: 서쪽은 유리 돔 실내 테마파크, 동쪽은 타워 저층부(몰)
  const w = LOTTE_W;
  building(ctx, w.x0, w.y0, w.x1 - w.x0, 56, 40, "#a9c6dd", lights, rnd);
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 1;
  for (let x = w.x0 + 10; x < w.x1; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, w.y0 + 17);
    ctx.lineTo(x, w.y0 + 73);
    ctx.stroke();
  }
  const e = LOTTE_E;
  building(ctx, e.x0, e.y0, e.x1 - e.x0, 60, 30, "#ddd7cc", lights, rnd);
}

function drawStadium(ctx: Ctx) {
  const s = STADIUM;
  ctx.fillStyle = "#d9d3c5";
  ctx.fillRect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0);
  // 야구장 (홈플레이트가 남쪽, 외야가 북쪽)
  const hx = 150;
  const hy = 3575;
  ctx.fillStyle = P.shadow;
  ctx.beginPath();
  ctx.moveTo(hx + 10, hy - 8);
  ctx.arc(hx + 10, hy - 8, 132, Math.PI / 4, (3 * Math.PI) / 4);
  ctx.fill();
  ctx.fillStyle = "#e0e2e5";
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.arc(hx, hy, 132, Math.PI / 4, (3 * Math.PI) / 4);
  ctx.fill();
  ctx.fillStyle = "#5fa04a";
  ctx.beginPath();
  ctx.moveTo(hx, hy + 6);
  ctx.arc(hx, hy + 6, 110, Math.PI / 4, (3 * Math.PI) / 4);
  ctx.fill();
  ctx.fillStyle = "#c08a5a";
  ctx.beginPath();
  ctx.moveTo(hx, hy + 6);
  ctx.lineTo(hx + 30, hy + 36);
  ctx.lineTo(hx, hy + 66);
  ctx.lineTo(hx - 30, hy + 36);
  ctx.fill();
  ctx.fillStyle = "#5fa04a";
  ctx.beginPath();
  ctx.moveTo(hx, hy + 18);
  ctx.lineTo(hx + 18, hy + 36);
  ctx.lineTo(hx, hy + 54);
  ctx.lineTo(hx - 18, hy + 36);
  ctx.fill();
  // 주경기장
  const cx = 195;
  const cy = 3925;
  ctx.fillStyle = P.shadow;
  ctx.beginPath();
  ctx.ellipse(cx + 16, cy - 12, 112, 88, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ebe9e4";
  ctx.beginPath();
  ctx.ellipse(cx, cy, 112, 88, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c9c5bd";
  ctx.lineWidth = 1;
  for (let r = 0.78; r < 1; r += 0.05) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 112 * r, 88 * r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#b5523b";
  ctx.beginPath();
  ctx.ellipse(cx, cy, 82, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5e9e4a";
  ctx.beginPath();
  ctx.ellipse(cx, cy, 62, 43, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  for (let x = cx - 60; x < cx + 60; x += 16) ctx.fillRect(x, cy - 43, 8, 86);
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  for (const r of [0.85, 0.92]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 82 * r, 62 * r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // 보조경기장
  ctx.fillStyle = "#6aa957";
  ctx.fillRect(268, 3700, 56, 90);
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.strokeRect(272, 3704, 48, 82);
}

function drawTancheon(ctx: Ctx, y0: number, y1: number) {
  const top = Math.min(y1, RIVER_Y + 20);
  for (let y = y0 - 2; y < top; y += 6) {
    const x = tancheonX(y);
    ctx.fillStyle = "#86b062";
    ctx.fillRect(0, y, x + 20, 6.5);
    ctx.fillStyle = P.water;
    ctx.fillRect(0, y, x, 6.5);
  }
}

function drawHanRiver(ctx: Ctx, y0: number, y1: number) {
  const rnd = rngFor(9, Math.floor(y0), 9);
  // 한강공원
  ctx.fillStyle = "#86b062";
  ctx.fillRect(0, 4196, W, 80);
  for (let t = 0; t < 40; t++) tree(ctx, rnd() * W, 4205 + rnd() * 30, 4);
  // 강
  ctx.fillStyle = P.water;
  for (let x = 0; x < W; x += 8) {
    const e = riverEdge(x + 4);
    ctx.fillRect(x, e, 8.5, RIVER_END - e);
  }
  ctx.fillStyle = "#86b062";
  ctx.fillRect(0, RIVER_END, W, 60);
  // 물결
  ctx.strokeStyle = P.waterHi;
  ctx.lineWidth = 1.5;
  const from = Math.max(y0, RIVER_Y + 20);
  const to = Math.min(y1, RIVER_END - 10);
  for (let n = 0; n < ((to - from) * W) / 9000; n++) {
    const x = rnd() * W;
    const y = from + rnd() * (to - from);
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.quadraticCurveTo(x, y + 3, x + 8, y);
    ctx.stroke();
  }
  // 잠실대교 그림자와 교각
  ctx.fillStyle = "rgba(10,30,50,0.35)";
  ctx.fillRect(BRIDGE_X + BRIDGE_HALF, RIVER_Y - 10, 12, RIVER_END - RIVER_Y + 10);
  ctx.fillStyle = "#7d8088";
  for (let y = RIVER_Y + 60; y < RIVER_END; y += 130) ctx.fillRect(BRIDGE_X - 26, y, 52, 10);
}

function drawMajorRoads(ctx: Ctx, y0: number, y1: number, lights: Lights) {
  for (const m of MAJORS) {
    if (m.y + m.h < y0 - 2 || m.y - m.h > y1 + 2) continue;
    ctx.fillStyle = P.road;
    ctx.fillRect(0, m.y - m.h, W, m.h * 2);
    ctx.fillStyle = P.center;
    ctx.fillRect(0, m.y - 1.6, W, 1.1);
    ctx.fillRect(0, m.y + 0.5, W, 1.1);
    ctx.fillStyle = P.lane;
    for (let x = 0; x < W; x += 26) {
      ctx.fillRect(x, m.y - m.h / 2, 13, 1);
      ctx.fillRect(x, m.y + m.h / 2, 13, 1);
    }
    for (let x = 20; x < W; x += 70) lights.push(x, m.y - m.h - 3, 1, x + 35, m.y + m.h + 3, 1);
  }
  // 송파대로 (한강 위에서는 잠실대교)
  const ys = Math.floor((y0 - 8) / 4) * 4;
  ctx.fillStyle = P.road;
  for (let y = ys; y < y1 + 8; y += 4) {
    const x = daeroX(y);
    ctx.fillRect(x - DAERO_HALF, y, DAERO_HALF * 2, 4.6);
  }
  for (let y = ys; y < y1 + 8; y += 4) {
    const x = daeroX(y);
    ctx.fillStyle = P.center;
    ctx.fillRect(x - 2.6, y, 1.2, 4.6);
    ctx.fillRect(x + 1.4, y, 1.2, 4.6);
    if (Math.floor(y / 12) % 2 === 0) {
      ctx.fillStyle = P.lane;
      ctx.fillRect(x - 13, y, 1, 4.6);
      ctx.fillRect(x + 12, y, 1, 4.6);
    }
    if (y > RIVER_Y - 20) {
      ctx.fillStyle = "#c9c9c9";
      ctx.fillRect(x - DAERO_HALF, y, 3, 4.6);
      ctx.fillRect(x + DAERO_HALF - 3, y, 3, 4.6);
    }
    if (y % 52 === 0) lights.push(x - DAERO_HALF - 3, y, 1, x + DAERO_HALF + 3, y + 26, 1);
  }
  // 횡단보도 (주요 교차로)
  for (const m of MAJORS) {
    if (m.y < y0 - 30 || m.y > y1 + 30) continue;
    const x = daeroX(m.y);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let s = -DAERO_HALF + 2; s < DAERO_HALF; s += 6) {
      ctx.fillRect(x + s, m.y + m.h + 2, 3, 8);
      ctx.fillRect(x + s, m.y - m.h - 10, 3, 8);
    }
  }
}

// ───────────────────────── 매 프레임: 타워와 지명 ─────────────────────────

const TOWER_COLORS = [
  { n: "#9aa7b4", w: "#c3cdd8", e: "#aeb9c5", s: "#dde5ed", top: "#f4f7fa" },
  { n: "#9a7f74", w: "#e2b79a", e: "#c09078", s: "#f2cdb0", top: "#ffe4cc" },
  { n: "#1d2640", w: "#2f3b5e", e: "#27324f", s: "#3a4870", top: "#5a6a96" },
];

/** 롯데월드타워: 화면 위치에 따라 기울어 보이도록(시차) 그린다 */
export function drawTower(ctx: Ctx, mapDist: number, stage: number, time: number) {
  const v = variantOf(stage);
  const sx = TOWER.x;
  const sy = screenYOf(TOWER.y, mapDist);
  if (sy < -40 || sy > H + 300) return;
  const lean = { x: (sx - W / 2) * 0.14, y: -200 + (sy - H / 2) * 0.12 };
  const b = TOWER.half;
  const t = 6;
  const tx = sx + lean.x;
  const ty = sy + lean.y;

  // 그림자
  ctx.fillStyle = v === 2 ? "rgba(0,0,0,0.25)" : "rgba(20,24,30,0.3)";
  ctx.beginPath();
  ctx.moveTo(sx - b, sy + b);
  ctx.lineTo(sx + b, sy - b);
  ctx.lineTo(sx + b + 190, sy + 70);
  ctx.lineTo(sx + 175, sy + 95);
  ctx.closePath();
  ctx.fill();

  const base = [
    [sx - b, sy - b],
    [sx + b, sy - b],
    [sx + b, sy + b],
    [sx - b, sy + b],
  ];
  const top = [
    [tx - t, ty - t],
    [tx + t, ty - t],
    [tx + t, ty + t],
    [tx - t, ty + t],
  ];
  const col = TOWER_COLORS[v];
  const faces = [
    { i: 0, j: 1, nx: 0, ny: -1, c: col.n },
    { i: 1, j: 2, nx: 1, ny: 0, c: col.e },
    { i: 2, j: 3, nx: 0, ny: 1, c: col.s },
    { i: 3, j: 0, nx: -1, ny: 0, c: col.w },
  ].sort((a, c) => a.nx * -lean.x + a.ny * -lean.y - (c.nx * -lean.x + c.ny * -lean.y));

  for (const f of faces) {
    ctx.fillStyle = f.c;
    ctx.beginPath();
    ctx.moveTo(base[f.i][0], base[f.i][1]);
    ctx.lineTo(base[f.j][0], base[f.j][1]);
    ctx.lineTo(top[f.j][0], top[f.j][1]);
    ctx.lineTo(top[f.i][0], top[f.i][1]);
    ctx.closePath();
    ctx.fill();
    // 세로 유리 골조선
    ctx.strokeStyle = v === 2 ? "rgba(140,170,255,0.25)" : "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1;
    for (const k of [0.33, 0.66]) {
      ctx.beginPath();
      ctx.moveTo(
        base[f.i][0] + (base[f.j][0] - base[f.i][0]) * k,
        base[f.i][1] + (base[f.j][1] - base[f.i][1]) * k,
      );
      ctx.lineTo(top[f.i][0] + (top[f.j][0] - top[f.i][0]) * k, top[f.i][1] + (top[f.j][1] - top[f.i][1]) * k);
      ctx.stroke();
    }
  }
  if (v === 2) {
    // 밤: 층별 조명
    ctx.fillStyle = "rgba(255, 220, 150, 0.6)";
    for (let k = 0.08; k < 0.95; k += 0.06) {
      const lx = sx + lean.x * k;
      const ly = sy + b + (ty + t - (sy + b)) * k;
      const hw = b + (t - b) * k;
      ctx.fillRect(lx - hw * 0.8, ly - 0.6, hw * 1.6, 1.2);
    }
  }
  ctx.fillStyle = col.top;
  ctx.fillRect(tx - t, ty - t, t * 2, t * 2);
  // 첨탑과 항공등
  ctx.strokeStyle = col.top;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx + lean.x * 0.1, ty + lean.y * 0.1);
  ctx.stroke();
  if (Math.floor(time * 1.5) % 2 === 0) {
    ctx.fillStyle = "#ff3b3b";
    ctx.beginPath();
    ctx.arc(tx + lean.x * 0.1, ty + lean.y * 0.1, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

const LABELS: { t: string; x: number; y: number }[] = [
  { t: "가락시장", x: 225, y: 565 },
  { t: "송파대로", x: 615, y: 1000 },
  { t: "중대로", x: 680, y: 1530 },
  { t: "양재대로", x: 700, y: 630 },
  { t: "탄천", x: 62, y: 2300 },
  { t: "올림픽공원", x: 705, y: 1850 },
  { t: "평화의 문", x: 650, y: 2690 },
  { t: "석촌호수", x: 314, y: 2690 },
  { t: "롯데월드타워", x: 690, y: 3030 },
  { t: "잠실역", x: 470, y: 3198 },
  { t: "올림픽로", x: 720, y: 3192 },
  { t: "잠실종합운동장", x: 190, y: 3510 },
  { t: "올림픽대로", x: 650, y: 4215 },
  { t: "잠실대교", x: 450, y: 4420 },
  { t: "한 강", x: 640, y: 4560 },
];

export function drawLabels(ctx: Ctx, mapDist: number) {
  ctx.save();
  ctx.font = "600 12px 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const l of LABELS) {
    const y = screenYOf(l.y, mapDist);
    if (y < -20 || y > H + 20) continue;
    const w = ctx.measureText(l.t).width + 14;
    ctx.fillStyle = "rgba(10, 14, 22, 0.55)";
    ctx.beginPath();
    ctx.roundRect(l.x - w / 2, y - 10, w, 20, 10);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(l.t, l.x, y + 0.5);
  }
  ctx.restore();
}
