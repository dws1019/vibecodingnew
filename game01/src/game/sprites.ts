/** 모든 그래픽은 이미지 파일 없이 캔버스 도형으로 그린다 */
type Ctx = CanvasRenderingContext2D;

function poly(ctx: Ctx, pts: number[]) {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
}

const PLAYER_SHAPE = [0, -18, 5, -6, 17, 7, 17, 11, 5, 9, 3, 14, -3, 14, -5, 9, -17, 11, -17, 7, -5, -6];

export function drawPlayer(ctx: Ctx, x: number, y: number, time: number, bank: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1 - Math.abs(bank) * 0.18, 1);
  // 엔진 불꽃
  const flame = 6 + Math.sin(time * 40) * 2.5;
  ctx.fillStyle = "#ffb347";
  poly(ctx, [-3, 13, 3, 13, 0, 13 + flame]);
  ctx.fill();
  ctx.fillStyle = "#fff3c4";
  poly(ctx, [-1.5, 13, 1.5, 13, 0, 13 + flame * 0.55]);
  ctx.fill();
  // 기체
  ctx.fillStyle = "#dfe7f1";
  poly(ctx, PLAYER_SHAPE);
  ctx.fill();
  ctx.strokeStyle = "#5b6878";
  ctx.lineWidth = 1;
  ctx.stroke();
  // 날개 줄무늬
  ctx.fillStyle = "#3478e0";
  poly(ctx, [-15, 8, -6, 2, -6, 5, -15, 10]);
  ctx.fill();
  poly(ctx, [15, 8, 6, 2, 6, 5, 15, 10]);
  ctx.fill();
  // 캐노피
  ctx.fillStyle = "#86dbff";
  ctx.beginPath();
  ctx.ellipse(0, -3, 2.6, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawShadow(ctx: Ctx, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(x + 16, y + 26, w, h, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawDart(ctx: Ctx, x: number, y: number, vx: number, flash: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-vx * 0.002);
  ctx.fillStyle = flash ? "#ffffff" : "#e0444e";
  poly(ctx, [0, 14, 11, -8, 4, -4, 0, -11, -4, -4, -11, -8]);
  ctx.fill();
  ctx.fillStyle = flash ? "#ffffff" : "#ffd166";
  ctx.beginPath();
  ctx.arc(0, 1, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSwirl(ctx: Ctx, x: number, y: number, t: number, flash: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 6);
  ctx.fillStyle = flash ? "#ffffff" : "#9b5de5";
  for (let i = 0; i < 3; i++) {
    ctx.rotate((Math.PI * 2) / 3);
    poly(ctx, [0, 0, 12, -3, 10, 4]);
    ctx.fill();
  }
  ctx.fillStyle = flash ? "#ffffff" : "#f1e3ff";
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawHunter(ctx: Ctx, x: number, y: number, t: number, flash: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = flash ? "#ffffff" : "#2f6b4f";
  const pts: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    pts.push(Math.cos(a) * 17, Math.sin(a) * 17);
  }
  poly(ctx, pts);
  ctx.fill();
  ctx.strokeStyle = "#163829";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = flash ? "#ffffff" : "#1b2a22";
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  const glow = 0.6 + 0.4 * Math.sin(t * 10);
  ctx.fillStyle = `rgba(255, 221, 87, ${glow})`;
  ctx.beginPath();
  ctx.arc(0, 2, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawGlider(ctx: Ctx, x: number, y: number, vx: number, flash: boolean) {
  ctx.save();
  ctx.translate(x, y);
  if (vx < 0) ctx.scale(-1, 1);
  ctx.fillStyle = flash ? "#ffffff" : "#21c4d6";
  poly(ctx, [14, 0, -6, -13, -2, 0, -6, 13]);
  ctx.fill();
  ctx.fillStyle = flash ? "#ffffff" : "#0b5560";
  poly(ctx, [8, 0, -2, -4, -2, 4]);
  ctx.fill();
  ctx.restore();
}

export function drawTurret(ctx: Ctx, x: number, y: number, angle: number, flash: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = flash ? "#ffffff" : "#5d6470";
  const pts: number[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i + Math.PI / 8;
    pts.push(Math.cos(a) * 14, Math.sin(a) * 14);
  }
  poly(ctx, pts);
  ctx.fill();
  ctx.strokeStyle = "#2b3038";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.rotate(angle);
  ctx.fillStyle = "#2b3038";
  ctx.fillRect(0, -2.5, 15, 5);
  ctx.fillStyle = flash ? "#ffffff" : "#8d96a3";
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawTank(
  ctx: Ctx,
  x: number,
  y: number,
  bodyAngle: number,
  gunAngle: number,
  flash: boolean,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.save();
  ctx.rotate(bodyAngle);
  ctx.fillStyle = "#2c2c24";
  ctx.fillRect(-11, -14, 6, 28);
  ctx.fillRect(5, -14, 6, 28);
  ctx.fillStyle = flash ? "#ffffff" : "#6f7a3c";
  ctx.fillRect(-7, -12, 14, 24);
  ctx.restore();
  ctx.rotate(gunAngle);
  ctx.fillStyle = "#2c2c24";
  ctx.fillRect(0, -2, 15, 4);
  ctx.fillStyle = flash ? "#ffffff" : "#8d9a4c";
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawDome(ctx: Ctx, x: number, y: number, t: number, flash: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#3d4550";
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash ? "#ffffff" : "#d7e3ea";
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(0, 200, 170, ${0.5 + 0.5 * Math.sin(t * 4)})`;
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBunker(ctx: Ctx, x: number, y: number, flash: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#2f3329";
  ctx.fillRect(-15, -15, 30, 30);
  ctx.fillStyle = flash ? "#ffffff" : "#7b7f6a";
  ctx.fillRect(-12, -12, 24, 24);
  ctx.fillStyle = "#1e211a";
  ctx.fillRect(-8, -3, 16, 4);
  ctx.restore();
}

export function drawReticle(ctx: Ctx, x: number, y: number, locked: boolean, time: number) {
  const show = !locked || Math.floor(time * 10) % 2 === 0;
  if (!show) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = locked ? "#ff3b4e" : "rgba(255,255,255,0.85)";
  ctx.lineWidth = 2;
  const s = 11;
  const c = 4;
  ctx.beginPath();
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    ctx.moveTo(sx * s, sy * (s - c));
    ctx.lineTo(sx * s, sy * s);
    ctx.lineTo(sx * (s - c), sy * s);
  }
  ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle;
  ctx.fillRect(-1.5, -1.5, 3, 3);
  ctx.restore();
}

/** 아이템 운반기: 격추하면 파워업 아이템(P)을 떨어뜨린다 */
export function drawCarrier(ctx: Ctx, x: number, y: number, t: number, flash: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = flash ? "#ffffff" : `rgba(255, 230, 120, ${0.5 + 0.4 * Math.sin(t * 8)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 9, t * 2, 0, Math.PI * 2);
  ctx.stroke();
  const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 15);
  g.addColorStop(0, flash ? "#ffffff" : "#fff7c2");
  g.addColorStop(0.6, flash ? "#ffffff" : "#f4b400");
  g.addColorStop(1, flash ? "#ffffff" : "#a86b00");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5a3a00";
  ctx.font = "bold 13px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("P", 0, 1);
  ctx.restore();
}

export function drawItem(ctx: Ctx, x: number, y: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  const pulse = 1 + Math.sin(t * 10) * 0.08;
  ctx.scale(pulse, pulse);
  const hue = (t * 240) % 360;
  ctx.fillStyle = `hsla(${hue}, 90%, 60%, 0.35)`;
  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.fill();
  const pts: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + t * 1.5;
    pts.push(Math.cos(a) * 13, Math.sin(a) * 13);
  }
  ctx.fillStyle = `hsl(${hue}, 85%, 55%)`;
  poly(ctx, pts);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 14px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("P", 0, 1);
  ctx.restore();
}
