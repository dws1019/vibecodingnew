import { COLS, H, TILE } from "./constants";

export type TileKind = "water" | "sand" | "grass" | "forest";

interface Palette {
  water: string;
  waterHi: string;
  sand: string;
  grass: string;
  grass2: string;
  forest: string;
  tree: string;
  treeHi: string;
  road: string;
  roadLine: string;
  bridge: string;
}

/** 스테이지마다 바뀌는 지형 색상: 초원 → 사막 → 설원 순으로 반복 */
const PALETTES: Palette[] = [
  {
    water: "#1f4f7d",
    waterHi: "#3d78ad",
    sand: "#c9b27c",
    grass: "#4f7d3b",
    grass2: "#578543",
    forest: "#335f2d",
    tree: "#244a22",
    treeHi: "#3f7438",
    road: "#6d655a",
    roadLine: "#b3a993",
    bridge: "#7c5b3b",
  },
  {
    water: "#2b6e7c",
    waterHi: "#4b98a5",
    sand: "#e2c48a",
    grass: "#c09e5f",
    grass2: "#c9a86a",
    forest: "#8c7a47",
    tree: "#6a5b33",
    treeHi: "#9e8c55",
    road: "#7d6a55",
    roadLine: "#e8d6b0",
    bridge: "#5c4632",
  },
  {
    water: "#1b2d4d",
    waterHi: "#36507d",
    sand: "#93a4ba",
    grass: "#cdd9e5",
    grass2: "#d6e1ec",
    forest: "#71879e",
    tree: "#4b6077",
    treeHi: "#8aa1b8",
    road: "#5a6272",
    roadLine: "#e6edf5",
    bridge: "#4a3c33",
  },
];

export function paletteFor(stage: number): Palette {
  return PALETTES[(stage - 1) % PALETTES.length];
}

/** 정수 좌표 해시 → [0, 1) */
export function hash(x: number, y: number, seed: number): number {
  let h =
    Math.imul(x | 0, 374761393) ^
    Math.imul(y | 0, 668265263) ^
    Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function valueNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const a = hash(ix, iy, seed);
  const b = hash(ix + 1, iy, seed);
  const c = hash(ix, iy + 1, seed);
  const d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

export function tileKind(col: number, row: number, stage: number): TileKind {
  const s = stage * 97;
  const n =
    0.62 * valueNoise(col / 5, row / 7, s) +
    0.38 * valueNoise(col / 2.3, row / 3.1, s + 11);
  if (n < 0.3) return "water";
  if (n < 0.36) return "sand";
  if (n > 0.64) return "forest";
  return "grass";
}

/** 행(row)에서 도로 중심의 x 좌표(px). 도로는 구불구불하게 화면을 세로로 가로지른다. */
export function roadCenterX(row: number, stage: number): number {
  const col =
    COLS / 2 +
    3.6 * Math.sin(row * 0.04 + stage * 1.7) +
    1.4 * Math.sin(row * 0.11 + stage);
  return col * TILE;
}

export const ROAD_HALF = 20;

/** 화면 y → 월드 y (위로 갈수록 커진다) */
export function worldYAt(screenY: number, dist: number) {
  return dist + (H - screenY);
}

export function roadXAtScreen(screenY: number, dist: number, stage: number) {
  return roadCenterX(worldYAt(screenY, dist) / TILE, stage);
}

/** 지상 유닛을 놓을 수 있는 땅인지 (물 위는 다리를 제외하고 불가) */
export function isLand(x: number, screenY: number, dist: number, stage: number) {
  const wy = worldYAt(screenY, dist);
  const row = Math.floor(wy / TILE);
  if (Math.abs(x - roadCenterX(wy / TILE, stage)) < ROAD_HALF) return true;
  const col = Math.floor(x / TILE);
  return tileKind(col, row, stage) !== "water";
}

export function drawTerrain(
  ctx: CanvasRenderingContext2D,
  dist: number,
  stage: number,
  time: number,
) {
  const p = paletteFor(stage);
  const r0 = Math.floor(dist / TILE);
  const rows = Math.ceil(H / TILE) + 1;

  // 1) 바닥 타일
  for (let i = 0; i < rows; i++) {
    const row = r0 + i;
    const y = H - (row + 1) * TILE + dist;
    for (let col = 0; col < COLS; col++) {
      const kind = tileKind(col, row, stage);
      const x = col * TILE;
      switch (kind) {
        case "water":
          ctx.fillStyle = p.water;
          break;
        case "sand":
          ctx.fillStyle = p.sand;
          break;
        case "forest":
          ctx.fillStyle = p.forest;
          break;
        default:
          ctx.fillStyle = hash(col, row, 3) > 0.5 ? p.grass : p.grass2;
      }
      ctx.fillRect(x, y, TILE + 0.5, TILE + 0.5);
    }
  }

  // 2) 물결, 나무 등 장식
  for (let i = 0; i < rows; i++) {
    const row = r0 + i;
    const y = H - (row + 1) * TILE + dist;
    for (let col = 0; col < COLS; col++) {
      const kind = tileKind(col, row, stage);
      const x = col * TILE;
      if (kind === "water") {
        const h = hash(col, row, 5);
        if (h > 0.45) {
          const wob = Math.sin(time * 2 + h * 10) * 3;
          ctx.strokeStyle = p.waterHi;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x + 6 + wob, y + 10 + h * 12);
          ctx.quadraticCurveTo(
            x + 12 + wob,
            y + 6 + h * 12,
            x + 18 + wob,
            y + 10 + h * 12,
          );
          ctx.stroke();
        }
      } else if (kind === "forest") {
        for (let k = 0; k < 3; k++) {
          const tx = x + 6 + hash(col, row, 10 + k) * 20;
          const ty = y + 6 + hash(col, row, 20 + k) * 20;
          const r = 5 + hash(col, row, 30 + k) * 4;
          ctx.fillStyle = p.tree;
          ctx.beginPath();
          ctx.arc(tx + 2, ty + 2, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = p.treeHi;
          ctx.beginPath();
          ctx.arc(tx, ty, r * 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === "grass" && hash(col, row, 7) > 0.85) {
        ctx.fillStyle = p.tree;
        ctx.beginPath();
        ctx.arc(x + 16, y + 16, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 3) 도로 (물 위에서는 다리)
  const step = 8;
  const startW = Math.floor(dist / step) * step;
  for (let wy = startW; wy < dist + H + step; wy += step) {
    const sy = H - (wy + step - dist);
    const rowF = wy / TILE;
    const cx = roadCenterX(rowF, stage);
    const underWater =
      tileKind(Math.floor(cx / TILE), Math.floor(rowF), stage) === "water";
    ctx.fillStyle = underWater ? p.bridge : p.road;
    ctx.fillRect(cx - ROAD_HALF, sy, ROAD_HALF * 2, step + 0.5);
    if (underWater) {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(cx - ROAD_HALF - 3, sy, 3, step + 0.5);
      ctx.fillRect(cx + ROAD_HALF, sy, 3, step + 0.5);
    }
    if (Math.floor(wy / step) % 4 < 2) {
      ctx.fillStyle = p.roadLine;
      ctx.fillRect(cx - 1.5, sy, 3, step + 0.5);
    }
  }
}
