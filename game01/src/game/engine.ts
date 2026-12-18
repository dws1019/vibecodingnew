import { Sfx } from "./audio";
import {
  EXTRA_LIFE_EVERY,
  H,
  MAX_POWER,
  RETICLE_OFFSET,
  STAGE_LENGTH,
  W,
  bulletCount,
} from "./constants";
import {
  drawBunker,
  drawCarrier,
  drawDart,
  drawDome,
  drawGlider,
  drawHunter,
  drawItem,
  drawPlayer,
  drawReticle,
  drawShadow,
  drawSwirl,
  drawTank,
  drawTurret,
} from "./sprites";
import {
  VARIANT_NAMES,
  drawLabels,
  drawTerrain,
  drawTower,
  isLand,
  roadXAtScreen,
  variantOf,
} from "./terrain";

export type Phase = "title" | "playing" | "paused" | "gameover";

export interface HudState {
  score: number;
  hiScore: number;
  lives: number;
  stage: number;
  power: number;
  progress: number;
  bossHp: number | null;
  bossMax: number;
  banner: string | null;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  fire: boolean;
  bomb: boolean;
}

type AirKind = "dart" | "swirl" | "hunter" | "glider" | "carrier";
type GroundKind = "turret" | "tank" | "dome" | "bunker";

interface Air {
  kind: AirKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  x0: number;
  y0: number;
  hp: number;
  r: number;
  t: number;
  fireT: number;
  fired: number;
  score: number;
  phase: number;
  flash: number;
  dead: boolean;
}

interface Ground {
  kind: GroundKind;
  x: number;
  y: number;
  hp: number;
  r: number;
  t: number;
  fireT: number;
  score: number;
  gun: number;
  body: number;
  flash: number;
  dead: boolean;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  dead: boolean;
}

interface Item {
  x: number;
  y: number;
  t: number;
  dead: boolean;
}

interface FloatText {
  text: string;
  x: number;
  y: number;
  t: number;
  color: string;
}

interface Bomb {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  t: number;
  dur: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  ground: boolean;
}

interface Crater {
  x: number;
  y: number;
  r: number;
}

interface BossPart {
  dx: number;
  dy: number;
  r: number;
  hp: number;
  core: boolean;
  fireT: number;
  flash: number;
}

interface Boss {
  x: number;
  y: number;
  t: number;
  parts: BossPart[];
  max: number;
  settled: boolean;
  dying: number;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const dist2 = (ax: number, ay: number, bx: number, by: number) => (ax - bx) ** 2 + (ay - by) ** 2;

/** 파워 단계별 탄 배치: 2발은 평행, 4·8·16발은 점점 넓게 부채꼴로 퍼진다 */
function shotPattern(n: number) {
  const half = (n - 1) / 2;
  const step = n <= 2 ? 0 : n === 4 ? 0.07 : n === 8 ? 0.075 : 0.068;
  const gap = n <= 2 ? 12 : n === 4 ? 8 : 4;
  return Array.from({ length: n }, (_, i) => {
    const t = i - half;
    return { dx: t * gap, angle: t * step };
  });
}

export class Game {
  phase: Phase = "title";
  input: InputState = { left: false, right: false, up: false, down: false, fire: false, bomb: false };
  /** 터치/마우스 드래그로 기체를 옮길 목표 지점 */
  pointerTarget: { x: number; y: number } | null = null;

  sfx = new Sfx();
  onHud?: (hud: HudState) => void;
  onPhase?: (phase: Phase) => void;

  hiScore = 0;
  private score = 0;
  private nextExtra = EXTRA_LIFE_EVERY;
  private lives = 3;
  private stage = 1;
  private power = 1;
  private time = 0;
  /** 타이틀 화면에서는 석촌호수 근처부터 보여준다 */
  private dist = 2450;
  private stageStart = 0;
  private scrollSpeed = 60;

  private player = { x: W / 2, y: H - 90, alive: true, invuln: 0, respawn: 0, fireCd: 0, bank: 0 };
  private bullets: Bullet[] = [];
  private enemyBullets: Bullet[] = [];
  private bomb: Bomb | null = null;
  private air: Air[] = [];
  private ground: Ground[] = [];
  private items: Item[] = [];
  private texts: FloatText[] = [];
  private particles: Particle[] = [];
  private craters: Crater[] = [];
  private boss: Boss | null = null;
  private bossDone = false;

  private airTimer = 2;
  private groundTimer = 1;
  private carrierTimer = 6;
  private gameOverT = 0;
  private clearT = 0;
  private flash = 0;
  private shake = 0;
  private banner: string | null = null;
  private subBanner: string | null = null;
  private bannerT = 0;
  private hudT = 0;

  // ───────────────────────── 공개 API ─────────────────────────

  start() {
    this.sfx.unlock();
    this.sfx.resume();
    this.score = 0;
    this.nextExtra = EXTRA_LIFE_EVERY;
    this.lives = 3;
    this.stage = 1;
    this.power = 1;
    this.time = 0;
    this.dist = 0;
    this.stageStart = 0;
    this.resetStageState();
    this.player = { x: W / 2, y: H - 90, alive: true, invuln: 2, respawn: 0, fireCd: 0, bank: 0 };
    this.gameOverT = 0;
    this.setPhase("playing");
    this.stageBanner();
    this.sfx.start();
    this.sfx.playMusic("stage");
    this.emitHud();
  }

  playerPos() {
    return { x: this.player.x, y: this.player.y };
  }

  togglePause() {
    if (this.phase === "playing") {
      this.setPhase("paused");
      this.sfx.suspend();
    } else if (this.phase === "paused") {
      this.setPhase("playing");
      this.sfx.resume();
    }
  }

  update(rawDt: number) {
    const dt = Math.min(rawDt, 1 / 30);
    this.time += dt;

    if (this.phase === "title" || this.phase === "gameover") {
      // 타이틀/게임오버 화면에서는 배경만 천천히 흐른다
      this.dist += 30 * dt;
      if (this.phase === "title" && this.dist > 4000) this.dist = 0;
      this.updateParticles(dt, 30 * dt);
      return;
    }
    if (this.phase === "paused") return;

    const bossHolding = this.boss && this.boss.settled && this.boss.dying <= 0;
    const target = bossHolding ? 0 : this.baseSpeed();
    this.scrollSpeed += (target - this.scrollSpeed) * Math.min(1, dt * 2);
    const sdy = this.scrollSpeed * dt;
    this.dist += sdy;

    this.updatePlayer(dt);
    this.updateSpawns(dt);
    this.updateBomb(dt, sdy);
    this.updateBullets(dt);
    this.updateAir(dt);
    this.updateGround(dt, sdy);
    this.updateBoss(dt, sdy);
    this.updateItems(dt);
    this.updateParticles(dt, sdy);
    this.collide();
    this.cleanup();

    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.5);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 20);
    if (this.bannerT > 0) {
      this.bannerT -= dt;
      if (this.bannerT <= 0) {
        this.banner = null;
        this.subBanner = null;
      }
    }

    if (this.clearT > 0) {
      this.clearT -= dt;
      if (this.clearT <= 0) this.nextStage();
    }

    if (this.gameOverT > 0) {
      this.gameOverT -= dt;
      if (this.gameOverT <= 0) {
        this.setPhase("gameover");
        this.emitHud();
      }
    }

    this.hudT -= dt;
    if (this.hudT <= 0) {
      this.hudT = 0.1;
      this.emitHud();
    }
  }

  render(ctx: CanvasRenderingContext2D) {
    const mapDist = this.mapDist();
    ctx.save();
    if (this.shake > 0) ctx.translate(rand(-this.shake, this.shake), rand(-this.shake, this.shake));

    drawTerrain(ctx, mapDist, this.stage);
    drawLabels(ctx, mapDist);

    // 지상 레이어
    for (const c of this.craters) {
      ctx.fillStyle = "rgba(40, 28, 18, 0.55)";
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.r, c.r * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(15, 10, 6, 0.5)";
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.r * 0.55, c.r * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (this.boss) this.drawBoss(ctx, this.boss);
    for (const g of this.ground) this.drawGroundUnit(ctx, g);
    this.drawParticles(ctx, true);
    drawTower(ctx, mapDist, this.stage, this.time);

    if (this.phase !== "title") {
      const p = this.player;
      if (p.alive && this.gameOverT <= 0) {
        drawReticle(ctx, p.x, p.y - RETICLE_OFFSET, this.reticleLocked(), this.time);
      }
      if (this.bomb) {
        const k = Math.min(1, this.bomb.t / this.bomb.dur);
        const bx = this.bomb.sx + (this.bomb.tx - this.bomb.sx) * k;
        const by = this.bomb.sy + (this.bomb.ty - this.bomb.sy) * k;
        ctx.fillStyle = "#1a1a1a";
        ctx.beginPath();
        ctx.arc(bx, by, 4.5 - k * 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffcf5a";
        ctx.beginPath();
        ctx.arc(bx, by, 2 - k, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 공중 그림자
    for (const a of this.air) drawShadow(ctx, a.x, a.y, a.r * 0.8, a.r * 0.5);
    for (const it of this.items) drawShadow(ctx, it.x, it.y, 9, 5);
    const p = this.player;
    const playerVisible =
      this.phase !== "title" && p.alive && (p.invuln <= 0 || Math.floor(this.time * 20) % 2 === 0);
    if (playerVisible) drawShadow(ctx, p.x, p.y, 13, 7);

    // 공중 레이어
    ctx.strokeStyle = this.power >= MAX_POWER ? "#9ff3ff" : "#fff6a8";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (const b of this.bullets) {
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - b.vx * 0.016, b.y - b.vy * 0.016);
    }
    ctx.stroke();
    for (const it of this.items) drawItem(ctx, it.x, it.y, it.t);
    for (const a of this.air) this.drawAirUnit(ctx, a);
    if (playerVisible) drawPlayer(ctx, p.x, p.y, this.time, p.bank);
    for (const b of this.enemyBullets) {
      ctx.fillStyle = "rgba(255, 80, 120, 0.45)";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffe3ea";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r - 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    this.drawParticles(ctx, false);

    ctx.textAlign = "center";
    ctx.font = "bold 16px ui-monospace, 'Malgun Gothic', monospace";
    for (const t of this.texts) {
      ctx.globalAlpha = Math.max(0, 1 - t.t / 1.2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(0,0,0,0.7)";
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(1, this.flash)})`;
      ctx.fillRect(0, 0, W, H);
    }

    if (this.banner && this.phase !== "title") {
      ctx.save();
      ctx.textAlign = "center";
      ctx.font = "bold 38px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "rgba(0,0,0,0.6)";
      const warn = this.banner === "WARNING";
      ctx.fillStyle = warn ? (Math.floor(this.time * 6) % 2 ? "#ff4757" : "#ffd166") : "#ffffff";
      ctx.strokeText(this.banner, W / 2, H * 0.4);
      ctx.fillText(this.banner, W / 2, H * 0.4);
      if (this.subBanner) {
        ctx.font = "bold 18px 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif";
        ctx.lineWidth = 4;
        ctx.fillStyle = "#e8f1ff";
        ctx.strokeText(this.subBanner, W / 2, H * 0.4 + 34);
        ctx.fillText(this.subBanner, W / 2, H * 0.4 + 34);
      }
      ctx.restore();
    }
  }

  // ───────────────────────── 내부 로직 ─────────────────────────

  private mapDist() {
    return this.dist - this.stageStart;
  }

  private setPhase(phase: Phase) {
    this.phase = phase;
    this.onPhase?.(phase);
  }

  private emitHud() {
    if (this.score > this.hiScore) this.hiScore = this.score;
    const boss = this.boss;
    this.onHud?.({
      score: this.score,
      hiScore: this.hiScore,
      lives: this.lives,
      stage: this.stage,
      power: this.power,
      progress: Math.min(1, this.mapDist() / STAGE_LENGTH),
      bossHp: boss ? boss.parts.reduce((s, p) => s + Math.max(0, p.hp), 0) : null,
      bossMax: boss ? boss.max : 0,
      banner: this.banner,
    });
  }

  private difficulty() {
    return 1 + (this.stage - 1) * 0.25;
  }

  private baseSpeed() {
    return 55 + this.stage * 5;
  }

  private showBanner(text: string, sec: number, sub: string | null = null) {
    this.banner = text;
    this.subBanner = sub;
    this.bannerT = sec;
  }

  private stageBanner() {
    this.showBanner(`STAGE ${this.stage}`, 2.4, `송파구 · ${VARIANT_NAMES[variantOf(this.stage)]}`);
  }

  private resetStageState() {
    this.bullets = [];
    this.enemyBullets = [];
    this.bomb = null;
    this.air = [];
    this.ground = [];
    this.items = [];
    this.texts = [];
    this.craters = [];
    this.particles = [];
    this.boss = null;
    this.bossDone = false;
    this.airTimer = 2;
    this.groundTimer = 1;
    this.carrierTimer = 5;
    this.clearT = 0;
    this.scrollSpeed = this.baseSpeed();
  }

  private nextStage() {
    this.stage += 1;
    this.stageStart = this.dist;
    this.resetStageState();
    this.flash = 1;
    this.stageBanner();
    this.sfx.playMusic("stage");
  }

  private addScore(n: number) {
    this.score += n;
    if (this.score >= this.nextExtra) {
      this.nextExtra += EXTRA_LIFE_EVERY;
      this.lives += 1;
      this.sfx.extraLife();
      this.popText("1UP", this.player.x, this.player.y - 30, "#7dffb0");
    }
  }

  private popText(text: string, x: number, y: number, color: string) {
    this.texts.push({ text, x, y, t: 0, color });
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    if (!p.alive) {
      if (this.gameOverT <= 0 && p.respawn > 0) {
        p.respawn -= dt;
        if (p.respawn <= 0) {
          p.alive = true;
          p.x = W / 2;
          p.y = H - 90;
          p.invuln = 2.5;
        }
      }
      return;
    }
    if (p.invuln > 0) p.invuln -= dt;

    const speed = 260;
    let mx = 0;
    let my = 0;
    if (this.input.left) mx -= 1;
    if (this.input.right) mx += 1;
    if (this.input.up) my -= 1;
    if (this.input.down) my += 1;
    if (mx && my) {
      mx *= Math.SQRT1_2;
      my *= Math.SQRT1_2;
    }
    let vx = mx * speed;
    let vy = my * speed;
    if (this.pointerTarget) {
      const dx = this.pointerTarget.x - p.x;
      const dy = this.pointerTarget.y - p.y;
      const d = Math.hypot(dx, dy);
      const max = speed * 1.6;
      if (d > 1) {
        const s = Math.min(max, d / dt) / d;
        vx = dx * s;
        vy = dy * s;
      } else {
        vx = vy = 0;
      }
    }
    p.x = Math.max(16, Math.min(W - 16, p.x + vx * dt));
    p.y = Math.max(H * 0.32, Math.min(H - 24, p.y + vy * dt));
    p.bank += (Math.max(-1, Math.min(1, vx / speed)) - p.bank) * Math.min(1, dt * 10);

    p.fireCd -= dt;
    if ((this.input.fire || this.pointerTarget) && p.fireCd <= 0) {
      p.fireCd = 0.11;
      for (const s of shotPattern(bulletCount(this.power))) {
        this.bullets.push({
          x: p.x + s.dx,
          y: p.y - 12 + Math.abs(s.dx) * 0.3,
          vx: Math.sin(s.angle) * 780,
          vy: -Math.cos(s.angle) * 780,
          r: 3,
          dead: false,
        });
      }
      this.sfx.shoot(this.power);
    }

    if (this.input.bomb && !this.bomb) {
      this.bomb = { sx: p.x, sy: p.y - 8, tx: p.x, ty: p.y - RETICLE_OFFSET, t: 0, dur: 0.45 };
      this.sfx.bomb();
    }
  }

  private reticleLocked() {
    const rx = this.player.x;
    const ry = this.player.y - RETICLE_OFFSET;
    if (this.ground.some((g) => !g.dead && dist2(g.x, g.y, rx, ry) < (g.r + 8) ** 2)) return true;
    const b = this.boss;
    if (b && b.dying <= 0) {
      return b.parts.some(
        (part) =>
          part.hp > 0 &&
          this.partVulnerable(b, part) &&
          dist2(b.x + part.dx, b.y + part.dy, rx, ry) < (part.r + 8) ** 2,
      );
    }
    return false;
  }

  // ── 적·아이템 생성 ──

  private updateSpawns(dt: number) {
    const diff = this.difficulty();

    if (!this.boss && !this.bossDone && this.mapDist() >= STAGE_LENGTH) {
      this.spawnBoss();
      return;
    }

    this.airTimer -= dt;
    if (this.airTimer <= 0) {
      this.airTimer = (rand(1.2, 2.0) / diff) * (this.boss ? 1.8 : 1);
      this.spawnAirWave();
    }

    this.carrierTimer -= dt;
    if (this.carrierTimer <= 0) {
      this.carrierTimer = rand(10, 14);
      this.air.push(this.makeAir("carrier", rand(150, W - 150), -30));
      this.sfx.itemAppear();
    }

    if (this.boss) return;
    this.groundTimer -= dt;
    if (this.groundTimer <= 0) {
      this.groundTimer = rand(1.0, 1.8) / diff;
      this.spawnGround();
    }
  }

  private makeAir(kind: AirKind, x: number, y: number): Air {
    const base = { x, y, x0: x, y0: y, vx: 0, vy: 0, t: 0, fired: 0, phase: 0, flash: 0, dead: false };
    const s = this.stage;
    switch (kind) {
      case "dart":
        return { ...base, kind, hp: 1, r: 11, score: 100, vy: 190 + s * 12, fireT: rand(0.3, 1.1) };
      case "swirl":
        return { ...base, kind, hp: 1, r: 11, score: 80, vy: 140 + s * 8, fireT: rand(0.8, 2) };
      case "hunter":
        return { ...base, kind, hp: 4 + s, r: 16, score: 300, y0: rand(90, 200), fireT: 0 };
      case "glider":
        return { ...base, kind, hp: 1, r: 12, score: 150, vx: x < 0 ? 190 : -190, fireT: 0 };
      case "carrier":
        return { ...base, kind, hp: 6, r: 16, score: 500, vy: 70, fireT: Infinity, phase: Math.random() * 6 };
    }
  }

  private spawnAirWave() {
    const kind = pick<AirKind>(["dart", "dart", "swirl", "hunter", "glider"]);
    if (kind === "dart") {
      const n = 2 + Math.floor(Math.random() * Math.min(4, 1 + this.stage));
      for (let i = 0; i < n; i++) this.air.push(this.makeAir("dart", rand(40, W - 40), -30 - i * 45));
    } else if (kind === "swirl") {
      const x = rand(120, W - 120);
      const phase = Math.random() * Math.PI * 2;
      for (let i = 0; i < 6; i++) {
        const a = this.makeAir("swirl", x, -30 - i * 34);
        a.phase = phase + i * 0.5;
        this.air.push(a);
      }
    } else if (kind === "hunter") {
      const n = this.stage >= 2 ? 2 : 1;
      for (let i = 0; i < n; i++) this.air.push(this.makeAir("hunter", rand(80, W - 80), -30 - i * 40));
    } else {
      const left = Math.random() < 0.5;
      const y = rand(60, 230);
      for (let i = 0; i < 4; i++) {
        const g = this.makeAir("glider", left ? -30 - i * 40 : W + 30 + i * 40, y);
        g.y0 = y;
        this.air.push(g);
      }
    }
  }

  private makeGround(kind: GroundKind, x: number, y: number): Ground {
    const base = { x, y, t: 0, gun: Math.PI / 2, body: 0, flash: 0, dead: false };
    switch (kind) {
      case "turret":
        return { ...base, kind, hp: 1, r: 14, score: 200, fireT: rand(1, 2.5) };
      case "tank":
        return { ...base, kind, hp: 1, r: 13, score: 300, fireT: rand(1.2, 2.8) };
      case "dome":
        return { ...base, kind, hp: 1, r: 14, score: 500, fireT: Infinity };
      case "bunker":
        return { ...base, kind, hp: 2, r: 15, score: 400, fireT: rand(1.5, 3) };
    }
  }

  private spawnGround() {
    const y = -30;
    const md = this.mapDist();
    const kind = pick<GroundKind>(["turret", "turret", "tank", "tank", "dome", "bunker"]);
    if (kind === "tank") {
      const x = roadXAtScreen(y, md);
      if (isLand(x, y, md)) this.ground.push(this.makeGround("tank", x, y));
      return;
    }
    const count = kind === "dome" ? 1 + Math.floor(Math.random() * 3) : 1;
    let placed = 0;
    for (let tries = 0; tries < 12 && placed < count; tries++) {
      const x = rand(30, W - 30);
      const yy = y - placed * 36;
      if (Math.abs(x - roadXAtScreen(yy, md)) < 40) continue;
      if (!isLand(x, yy, md)) continue;
      this.ground.push(this.makeGround(kind, x, yy));
      placed++;
    }
  }

  private spawnBoss() {
    const s = this.stage;
    const turretHp = 2 + s;
    const coreHp = 6 + s * 2;
    const parts: BossPart[] = [
      { dx: -82, dy: -48, r: 16, hp: turretHp, core: false, fireT: rand(1, 2), flash: 0 },
      { dx: 82, dy: -48, r: 16, hp: turretHp, core: false, fireT: rand(1, 2), flash: 0 },
      { dx: -82, dy: 56, r: 16, hp: turretHp, core: false, fireT: rand(1, 2), flash: 0 },
      { dx: 82, dy: 56, r: 16, hp: turretHp, core: false, fireT: rand(1, 2), flash: 0 },
      { dx: 0, dy: 0, r: 26, hp: coreHp, core: true, fireT: 2, flash: 0 },
    ];
    this.boss = { x: W / 2, y: -170, t: 0, parts, max: turretHp * 4 + coreHp, settled: false, dying: 0 };
    this.showBanner("WARNING", 2.6, "한강 수상요새 접근 중");
    this.sfx.warning();
    this.sfx.playMusic("boss");
  }

  // ── 갱신 ──

  private fireAimed(x: number, y: number, speed: number, spread = 0) {
    const p = this.player;
    if (!p.alive) return;
    const base = Math.atan2(p.y - y, p.x - x);
    const shots = spread > 0 ? 3 : 1;
    for (let i = 0; i < shots; i++) {
      const a = base + (shots > 1 ? (i - 1) * spread : 0);
      this.enemyBullets.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 4, dead: false });
    }
  }

  private bulletSpeed() {
    return 160 + this.stage * 18;
  }

  private updateBomb(dt: number, sdy: number) {
    const b = this.bomb;
    if (!b) return;
    b.t += dt;
    b.ty += sdy;
    b.sy += sdy;
    if (b.t < b.dur) return;
    this.bomb = null;
    this.detonate(b.tx, b.ty);
  }

  private dropItem(x: number, y: number) {
    this.items.push({ x, y, t: 0, dead: false });
  }

  private detonate(x: number, y: number) {
    this.explosion(x, y, 10, ["#ffcf5a", "#ff8c42", "#6b4a2b"], true, 90);
    let hit = false;
    for (const g of this.ground) {
      if (g.dead || dist2(g.x, g.y, x, y) > (g.r + 14) ** 2) continue;
      hit = true;
      g.hp -= 1;
      g.flash = 0.1;
      if (g.hp <= 0) {
        g.dead = true;
        this.addScore(g.score);
        this.craters.push({ x: g.x, y: g.y, r: g.r + 2 });
        this.explosion(g.x, g.y, 18, ["#ffe08a", "#ff7a3d", "#9a3b1f", "#3a3a3a"], true, 140);
        this.sfx.explode();
        const chance = g.kind === "bunker" ? 0.3 : g.kind === "dome" ? 0.15 : 0.05;
        if (Math.random() < chance) this.dropItem(g.x, g.y);
      }
    }
    const boss = this.boss;
    if (boss && boss.dying <= 0) {
      for (const part of boss.parts) {
        if (part.hp <= 0 || !this.partVulnerable(boss, part)) continue;
        const px = boss.x + part.dx;
        const py = boss.y + part.dy;
        if (dist2(px, py, x, y) > (part.r + 12) ** 2) continue;
        hit = true;
        part.hp -= 1;
        part.flash = 0.12;
        this.addScore(50);
        this.sfx.bossHit();
        if (part.hp <= 0) {
          this.addScore(part.core ? 0 : 1000);
          this.explosion(px, py, 24, ["#ffe08a", "#ff7a3d", "#c23b22"], true, 170);
          this.sfx.explode(part.core);
          this.shake = 6;
          if (part.core) {
            boss.dying = 2.2;
            this.enemyBullets = [];
          } else if (boss.parts.filter((q) => !q.core && q.hp > 0).length === 2) {
            // 포대 절반을 부수면 보급 아이템
            this.dropItem(px, py);
          }
        }
      }
    }
    if (!hit) this.sfx.thud();
  }

  private partVulnerable(boss: Boss, part: BossPart) {
    if (!part.core) return true;
    return boss.parts.every((p) => p.core || p.hp <= 0);
  }

  private updateBullets(dt: number) {
    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -20 || b.x < -20 || b.x > W + 20) b.dead = true;
    }
    for (const b of this.enemyBullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) b.dead = true;
    }
  }

  private updateAir(dt: number) {
    const p = this.player;
    const bs = this.bulletSpeed();
    for (const a of this.air) {
      a.t += dt;
      if (a.flash > 0) a.flash -= dt;
      switch (a.kind) {
        case "dart": {
          if (a.y < p.y - 90) {
            a.vx += Math.sign(p.x - a.x) * 260 * dt;
            a.vx = Math.max(-150, Math.min(150, a.vx));
          }
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          a.fireT -= dt;
          if (a.fireT <= 0 && a.fired === 0 && a.y > 20) {
            a.fired = 1;
            this.fireAimed(a.x, a.y, bs);
          }
          break;
        }
        case "swirl": {
          a.y += a.vy * dt;
          a.x = a.x0 + Math.sin(a.t * 2.6 + a.phase) * 100;
          a.fireT -= dt;
          if (a.fireT <= 0 && a.fired === 0) {
            a.fired = 1;
            if (a.y > 30 && Math.random() < 0.5) this.fireAimed(a.x, a.y, bs);
          }
          break;
        }
        case "hunter": {
          if (a.t < 1.1) {
            a.vy = (a.y0 - a.y) * 3;
          } else if (a.t < 2.8) {
            a.vy = 0;
            a.vx = (p.x - a.x) * 0.6;
            if ((a.t > 1.4 && a.fired === 0) || (a.t > 2.1 && a.fired === 1)) {
              a.fired++;
              this.fireAimed(a.x, a.y, bs * 1.1, 0.22);
            }
          } else {
            a.vx *= 0.95;
            a.vy -= 520 * dt;
          }
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          break;
        }
        case "glider": {
          a.x += a.vx * dt;
          a.y = a.y0 + Math.sin(a.t * 3) * 26;
          if (a.fired === 0 && Math.abs(a.x - p.x) < 50 && a.x > 0 && a.x < W) {
            a.fired = 1;
            this.fireAimed(a.x, a.y, bs);
          }
          break;
        }
        case "carrier": {
          a.y += a.vy * dt;
          a.x = a.x0 + Math.sin(a.t * 1.2 + a.phase) * 140;
          break;
        }
      }
      if (a.t > 0.5 && (a.y > H + 50 || a.y < -90 || a.x < -110 || a.x > W + 110)) a.dead = true;
    }
  }

  private updateGround(dt: number, sdy: number) {
    const p = this.player;
    const bs = this.bulletSpeed() * 0.9;
    const md = this.mapDist();
    for (const g of this.ground) {
      g.t += dt;
      if (g.flash > 0) g.flash -= dt;
      g.y += sdy;
      if (g.kind === "tank") {
        const ny = g.y + 28 * dt;
        const nx = roadXAtScreen(ny, md);
        g.body = Math.atan2(ny - g.y, nx - g.x) - Math.PI / 2;
        g.x = nx;
        g.y = ny;
      }
      if (g.kind !== "dome") g.gun = Math.atan2(p.y - g.y, p.x - g.x);
      g.fireT -= dt;
      if (g.fireT <= 0) {
        g.fireT = rand(2.2, 3.6) / this.difficulty();
        if (g.y > 10 && g.y < H * 0.72 && p.alive) {
          this.fireAimed(g.x + Math.cos(g.gun) * 14, g.y + Math.sin(g.gun) * 14, bs);
        }
      }
      if (g.y > H + 40) g.dead = true;
    }
    for (const c of this.craters) c.y += sdy;
  }

  private updateBoss(dt: number, sdy: number) {
    const b = this.boss;
    if (!b) return;
    b.t += dt;
    b.y += sdy;
    if (!b.settled && b.y >= 200) b.settled = true;
    for (const part of b.parts) if (part.flash > 0) part.flash -= dt;

    if (b.dying > 0) {
      b.dying -= dt;
      if (Math.random() < dt * 14) {
        this.explosion(b.x + rand(-110, 110), b.y + rand(-90, 90), 12, ["#ffe08a", "#ff7a3d", "#c23b22"], true, 150);
        this.sfx.explode();
      }
      if (b.dying <= 0) {
        this.explosion(b.x, b.y, 70, ["#ffffff", "#ffe08a", "#ff7a3d", "#7fd3ff"], true, 280);
        this.addScore(5000 * this.stage);
        this.popText(`+${(5000 * this.stage).toLocaleString()}`, b.x, b.y, "#ffd166");
        this.boss = null;
        this.bossDone = true;
        this.flash = 0.9;
        this.shake = 10;
        this.sfx.stopMusic();
        this.sfx.explode(true);
        this.sfx.clear();
        this.showBanner(`STAGE ${this.stage} CLEAR`, 3);
        this.clearT = 3.2;
      }
      return;
    }

    if (!b.settled || b.y < 40) return;
    const bs = this.bulletSpeed();
    const coreOpen = b.parts.every((p) => p.core || p.hp <= 0);
    for (const part of b.parts) {
      if (part.hp <= 0) continue;
      part.fireT -= dt;
      if (part.fireT > 0) continue;
      const px = b.x + part.dx;
      const py = b.y + part.dy;
      if (part.core) {
        if (!coreOpen) {
          part.fireT = 1;
          continue;
        }
        part.fireT = 2.2 / this.difficulty();
        const n = 12 + this.stage * 2;
        const off = b.t;
        for (let i = 0; i < n; i++) {
          const a = off + (Math.PI * 2 * i) / n;
          this.enemyBullets.push({
            x: px,
            y: py,
            vx: Math.cos(a) * bs * 0.8,
            vy: Math.sin(a) * bs * 0.8,
            r: 4,
            dead: false,
          });
        }
        this.fireAimed(px, py, bs * 1.2, 0.18);
      } else {
        part.fireT = rand(1.4, 2.2) / this.difficulty();
        this.fireAimed(px, py, bs);
      }
    }
  }

  private updateItems(dt: number) {
    for (const it of this.items) {
      it.t += dt;
      it.y += 55 * dt;
      it.x += Math.sin(it.t * 3) * 40 * dt;
      if (it.y > H + 30) it.dead = true;
    }
    for (const t of this.texts) {
      t.t += dt;
      t.y -= 30 * dt;
    }
    this.texts = this.texts.filter((t) => t.t < 1.2);
  }

  private collectItem(it: Item) {
    it.dead = true;
    if (this.power < MAX_POWER) {
      this.power += 1;
      this.sfx.powerUp(this.power);
      this.popText(`POWER UP! ×${bulletCount(this.power)}`, this.player.x, this.player.y - 34, "#9ff3ff");
      this.flash = Math.max(this.flash, 0.25);
    } else {
      this.addScore(2000);
      this.sfx.pickup();
      this.popText("+2,000", this.player.x, this.player.y - 34, "#ffd166");
    }
    this.emitHud();
  }

  private explosion(x: number, y: number, n: number, colors: string[], ground: boolean, power = 120) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(power * 0.2, power);
      const life = rand(0.35, 0.8);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life,
        max: life,
        size: rand(2, 5.5),
        color: pick(colors),
        ground,
      });
    }
  }

  private updateParticles(dt: number, sdy: number) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt + (p.ground ? sdy : 0);
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  private collide() {
    // 공중 사격 → 공중 적
    for (const b of this.bullets) {
      if (b.dead) continue;
      for (const a of this.air) {
        if (a.dead || dist2(a.x, a.y, b.x, b.y) > (a.r + b.r) ** 2) continue;
        b.dead = true;
        a.hp -= 1;
        a.flash = 0.06;
        if (a.hp <= 0) {
          a.dead = true;
          this.addScore(a.score);
          this.explosion(a.x, a.y, 16, ["#fff1a8", "#ffb347", "#ff5e3a"], false, 150);
          this.sfx.explode();
          if (a.kind === "carrier" || (a.kind === "hunter" && Math.random() < 0.2)) this.dropItem(a.x, a.y);
        } else {
          this.sfx.tink();
        }
        break;
      }
    }

    const p = this.player;
    if (!p.alive || this.gameOverT > 0) return;

    // 아이템은 무적 중에도 먹을 수 있다
    for (const it of this.items) {
      if (!it.dead && dist2(p.x, p.y, it.x, it.y) < 24 ** 2) this.collectItem(it);
    }

    if (p.invuln > 0) return;
    for (const b of this.enemyBullets) {
      if (!b.dead && dist2(p.x, p.y, b.x, b.y) < (b.r + 4) ** 2) {
        b.dead = true;
        this.killPlayer();
        return;
      }
    }
    for (const a of this.air) {
      if (!a.dead && dist2(p.x, p.y, a.x, a.y) < (a.r + 7) ** 2) {
        a.dead = true;
        this.explosion(a.x, a.y, 12, ["#fff1a8", "#ffb347"], false);
        this.killPlayer();
        return;
      }
    }
  }

  private killPlayer() {
    const p = this.player;
    p.alive = false;
    p.respawn = 1.6;
    this.bomb = null;
    this.pointerTarget = null;
    this.power = Math.max(1, this.power - 1);
    this.explosion(p.x, p.y, 40, ["#ffffff", "#bde0ff", "#ffb347", "#ff5e3a"], false, 220);
    this.enemyBullets = [];
    this.shake = 8;
    this.sfx.die();
    this.lives -= 1;
    if (this.lives <= 0) {
      this.lives = 0;
      this.gameOverT = 2.4;
      this.sfx.stopMusic();
      this.sfx.gameOver();
    }
    this.emitHud();
  }

  private cleanup() {
    this.bullets = this.bullets.filter((b) => !b.dead);
    this.enemyBullets = this.enemyBullets.filter((b) => !b.dead);
    this.air = this.air.filter((a) => !a.dead);
    this.ground = this.ground.filter((g) => !g.dead);
    this.items = this.items.filter((i) => !i.dead);
    this.craters = this.craters.filter((c) => c.y < H + 80);
  }

  // ── 그리기 ──

  private drawAirUnit(ctx: CanvasRenderingContext2D, a: Air) {
    const f = a.flash > 0;
    if (a.kind === "dart") drawDart(ctx, a.x, a.y, a.vx, f);
    else if (a.kind === "swirl") drawSwirl(ctx, a.x, a.y, a.t, f);
    else if (a.kind === "hunter") drawHunter(ctx, a.x, a.y, a.t, f);
    else if (a.kind === "carrier") drawCarrier(ctx, a.x, a.y, a.t, f);
    else drawGlider(ctx, a.x, a.y, a.vx, f);
  }

  private drawGroundUnit(ctx: CanvasRenderingContext2D, g: Ground) {
    const f = g.flash > 0;
    if (g.kind === "turret") drawTurret(ctx, g.x, g.y, g.gun, f);
    else if (g.kind === "tank") drawTank(ctx, g.x, g.y, g.body, g.gun, f);
    else if (g.kind === "dome") drawDome(ctx, g.x, g.y, g.t, f);
    else drawBunker(ctx, g.x, g.y, f);
  }

  /** 한강 위에 떠 있는 수상요새 */
  private drawBoss(ctx: CanvasRenderingContext2D, b: Boss) {
    ctx.save();
    ctx.translate(b.x, b.y);
    // 물결(항적)
    for (let i = 0; i < 3; i++) {
      const k = ((b.t * 0.6 + i / 3) % 1);
      ctx.strokeStyle = `rgba(230, 245, 255, ${0.5 * (1 - k)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 140 + k * 60, 118 + k * 50, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    const R = 132;
    const pts: number[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i + Math.PI / 8;
      pts.push(Math.cos(a) * R, Math.sin(a) * R * 0.85);
    }
    const path = (ox: number, oy: number) => {
      ctx.beginPath();
      ctx.moveTo(pts[0] + ox, pts[1] + oy);
      for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i] + ox, pts[i + 1] + oy);
      ctx.closePath();
    };
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    path(8, 10);
    ctx.fill();
    ctx.fillStyle = "#4a5260";
    path(0, 0);
    ctx.fill();
    ctx.strokeStyle = "#262b33";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = "#5d6676";
    ctx.lineWidth = 2;
    ctx.strokeRect(-100, -70, 200, 140);
    ctx.beginPath();
    ctx.moveTo(-100, 0);
    ctx.lineTo(-40, 0);
    ctx.moveTo(40, 0);
    ctx.lineTo(100, 0);
    ctx.moveTo(0, -70);
    ctx.lineTo(0, -40);
    ctx.moveTo(0, 40);
    ctx.lineTo(0, 70);
    ctx.stroke();
    const blink = Math.floor(b.t * 3) % 2 === 0;
    ctx.fillStyle = blink ? "#ff5d5d" : "#5a1f1f";
    for (const [x, y] of [
      [-112, 0],
      [112, 0],
      [0, -100],
      [0, 100],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    const coreOpen = b.parts.every((p) => p.core || p.hp <= 0);
    const p = this.player;
    for (const part of b.parts) {
      const f = part.flash > 0;
      if (part.core) {
        ctx.fillStyle = "#1d2129";
        ctx.beginPath();
        ctx.arc(0, 0, part.r + 6, 0, Math.PI * 2);
        ctx.fill();
        if (part.hp > 0) {
          const pulse = 0.6 + 0.4 * Math.sin(b.t * 6);
          ctx.fillStyle = f ? "#ffffff" : `rgba(255, ${70 + pulse * 80}, 60, 1)`;
          ctx.beginPath();
          ctx.arc(0, 0, part.r * (0.75 + pulse * 0.1), 0, Math.PI * 2);
          ctx.fill();
          if (!coreOpen) {
            ctx.strokeStyle = `rgba(120, 200, 255, ${0.5 + 0.3 * Math.sin(b.t * 8)})`;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(0, 0, part.r + 3, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      } else if (part.hp > 0) {
        const ang = Math.atan2(p.y - (b.y + part.dy), p.x - (b.x + part.dx));
        ctx.save();
        ctx.translate(-b.x, -b.y);
        drawTurret(ctx, b.x + part.dx, b.y + part.dy, ang, f);
        ctx.restore();
      } else {
        ctx.fillStyle = "#22252b";
        ctx.beginPath();
        ctx.arc(part.dx, part.dy, part.r - 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, ground: boolean) {
    ctx.save();
    if (!ground) ctx.globalCompositeOperation = "lighter";
    for (const p of this.particles) {
      if (p.ground !== ground) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + p.life / p.max), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
