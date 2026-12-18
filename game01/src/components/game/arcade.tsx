"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bomb, Heart, Pause, Play, RotateCcw, Volume2, VolumeX, Zap } from "lucide-react";

import { H, MAX_POWER, W, bulletCount } from "@/game/constants";
import { setRenderScale } from "@/game/terrain";
import { Game, type HudState, type Phase } from "@/game/engine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ControlsDialog, ControlsList } from "./controls";

const HI_KEY = "game01-hiscore";

const KEYMAP: Record<string, keyof Game["input"]> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  KeyZ: "fire",
  KeyJ: "fire",
  Space: "fire",
  KeyX: "bomb",
  KeyK: "bomb",
};

const EMPTY_HUD: HudState = {
  score: 0,
  hiScore: 0,
  lives: 3,
  stage: 1,
  power: 1,
  progress: 0,
  bossHp: null,
  bossMax: 0,
  banner: null,
};

export function Arcade() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const dragRef = useRef<{ id: number; sx: number; sy: number; px: number; py: number } | null>(null);
  const [phase, setPhase] = useState<Phase>("title");
  const [hud, setHud] = useState<HudState>(EMPTY_HUD);
  const [muted, setMuted] = useState(false);

  // 게임 인스턴스 생성 + 렌더 루프
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const game = new Game();
    game.hiScore = Number(localStorage.getItem(HI_KEY) ?? 0) || 0;
    game.onHud = setHud;
    game.onPhase = (p) => {
      setPhase(p);
      if (p === "gameover") localStorage.setItem(HI_KEY, String(game.hiScore));
    };
    gameRef.current = game;
    if (process.env.NODE_ENV === "development") {
      (window as unknown as { __game?: Game }).__game = game;
    }
    setHud((h) => ({ ...h, hiScore: game.hiScore }));

    const scale = Math.max(2, Math.ceil(window.devicePixelRatio || 1));
    canvas.width = W * scale;
    canvas.height = H * scale;
    setRenderScale(scale);

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      game.update(dt);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      game.render(ctx);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onBlur = () => {
      if (game.phase === "playing") game.togglePause();
    };
    window.addEventListener("blur", onBlur);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("blur", onBlur);
      game.sfx.stopMusic();
      gameRef.current = null;
    };
  }, []);

  const start = useCallback(() => gameRef.current?.start(), []);
  const togglePause = useCallback(() => gameRef.current?.togglePause(), []);
  const toggleMute = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    g.sfx.muted = !g.sfx.muted;
    setMuted(g.sfx.muted);
  }, []);

  // 키보드 입력
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const g = gameRef.current;
      if (!g) return;
      if (e.code === "Enter" && (g.phase === "title" || g.phase === "gameover")) {
        e.preventDefault();
        g.start();
        return;
      }
      if (e.code === "KeyP" || e.code === "Escape") {
        g.togglePause();
        return;
      }
      if (e.code === "KeyM") {
        toggleMute();
        return;
      }
      const key = KEYMAP[e.code];
      if (key) {
        e.preventDefault();
        g.input[key] = true;
      }
    };
    const up = (e: KeyboardEvent) => {
      const key = KEYMAP[e.code];
      if (key && gameRef.current) gameRef.current.input[key] = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [toggleMute]);

  // 터치/마우스: 드래그한 만큼 기체 이동 + 자동 연사
  const toLogical = (e: React.PointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gameRef.current;
    if (!g || g.phase !== "playing") return;
    g.sfx.unlock();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toLogical(e);
    const pl = g.playerPos();
    dragRef.current = { id: e.pointerId, sx: pt.x, sy: pt.y, px: pl.x, py: pl.y };
    g.pointerTarget = { x: pl.x, y: pl.y };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gameRef.current;
    const d = dragRef.current;
    if (!g || !d || d.id !== e.pointerId) return;
    const pt = toLogical(e);
    g.pointerTarget = { x: d.px + (pt.x - d.sx) * 1.2, y: d.py + (pt.y - d.sy) * 1.2 };
  };
  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    dragRef.current = null;
    if (gameRef.current) gameRef.current.pointerTarget = null;
  };
  const setBomb = (on: boolean) => {
    if (gameRef.current) gameRef.current.input.bomb = on;
  };

  const bossPct = hud.bossHp !== null && hud.bossMax > 0 ? (hud.bossHp / hud.bossMax) * 100 : null;

  return (
    <main className="dark flex min-h-dvh items-center justify-center gap-6 bg-[radial-gradient(ellipse_at_top,#1b2335,#07090d_70%)] p-3 text-foreground">
      {/* 게임 화면 */}
      <div className="relative aspect-[4/3] w-[min(calc(100vw_-_1.5rem),calc(94dvh*4/3))] md:w-[min(calc(100vw_-_20rem),calc(94dvh*4/3))] select-none overflow-hidden rounded-xl border border-white/10 shadow-2xl shadow-black/60">
        <canvas
          ref={canvasRef}
          className="block size-full touch-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />

        {/* 상단 점수 줄 */}
        {phase !== "title" && (
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3 font-mono text-xs tracking-wider text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] sm:text-sm">
            <div>
              <div className="text-white/60">SCORE</div>
              <div className="text-base font-bold tabular-nums sm:text-lg">{hud.score.toLocaleString()}</div>
            </div>
            <div className="flex gap-6 text-center">
              <div>
                <div className="text-white/60">STAGE</div>
                <div className="text-base font-bold sm:text-lg">{hud.stage}</div>
              </div>
              <div>
                <div className="text-white/60">SHOT</div>
                <div className="text-base font-bold text-cyan-300 sm:text-lg">×{bulletCount(hud.power)}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-white/60">HI</div>
              <div className="text-base font-bold tabular-nums sm:text-lg">{hud.hiScore.toLocaleString()}</div>
            </div>
          </div>
        )}
        {phase !== "title" && (
          <div className="pointer-events-none absolute bottom-3 left-3 flex gap-1">
            {Array.from({ length: Math.min(hud.lives, 8) }).map((_, i) => (
              <Heart key={i} className="size-4 fill-rose-500 text-rose-500 drop-shadow" />
            ))}
          </div>
        )}
        {bossPct !== null && phase === "playing" && (
          <div className="pointer-events-none absolute inset-x-24 top-[4.5rem]">
            <Progress value={bossPct} className="[&_[data-slot=progress-indicator]]:bg-rose-500 [&_[data-slot=progress-track]]:h-2 [&_[data-slot=progress-track]]:bg-black/50" />
          </div>
        )}

        {/* 모바일용 폭탄 버튼 */}
        {phase === "playing" && (
          <Button
            size="lg"
            variant="destructive"
            className="absolute right-3 bottom-3 size-16 rounded-full md:hidden"
            onPointerDown={(e) => {
              e.preventDefault();
              setBomb(true);
            }}
            onPointerUp={() => setBomb(false)}
            onPointerLeave={() => setBomb(false)}
          >
            <Bomb className="size-7" />
          </Button>
        )}
        {phase === "playing" && (
          <Button
            size="icon-sm"
            variant="secondary"
            className="absolute top-14 right-3 opacity-70 md:hidden"
            onClick={togglePause}
            aria-label="일시정지"
          >
            <Pause />
          </Button>
        )}

        {/* 오버레이 */}
        {phase === "title" && (
          <Overlay>
            <Card className="w-[82%] max-w-sm bg-background/85 text-center backdrop-blur">
              <CardHeader>
                <Badge variant="secondary" className="mx-auto font-mono">VERTICAL SHOOTER</Badge>
                <CardTitle className="font-mono text-3xl tracking-[0.2em]">STRATO RAID</CardTitle>
                <CardDescription>송파구 하늘을 지켜라! 공중의 적은 기관포로, 지상의 적은 폭탄으로 격파하고 P 아이템을 모아 화력을 올리세요.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <Button size="lg" onClick={start}>
                  <Play /> 게임 시작 (Enter)
                </Button>
                <ControlsList compact />
                <p className="font-mono text-xs text-muted-foreground">HI-SCORE {hud.hiScore.toLocaleString()}</p>
              </CardContent>
            </Card>
          </Overlay>
        )}
        {phase === "paused" && (
          <Overlay>
            <Card className="w-[70%] max-w-xs bg-background/85 text-center backdrop-blur">
              <CardHeader>
                <CardTitle className="font-mono text-2xl tracking-widest">PAUSED</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                <Button onClick={togglePause}>
                  <Play /> 계속하기 (P)
                </Button>
                <Button variant="outline" onClick={start}>
                  <RotateCcw /> 처음부터
                </Button>
              </CardContent>
            </Card>
          </Overlay>
        )}
        {phase === "gameover" && (
          <Overlay>
            <Card className="w-[78%] max-w-xs bg-background/85 text-center backdrop-blur">
              <CardHeader>
                <CardTitle className="font-mono text-3xl tracking-widest text-rose-400">GAME OVER</CardTitle>
                <CardDescription>STAGE {hud.stage}까지 진출</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <div className="font-mono">
                  <div className="text-xs text-muted-foreground">SCORE</div>
                  <div className="text-2xl font-bold tabular-nums">{hud.score.toLocaleString()}</div>
                  {hud.score > 0 && hud.score >= hud.hiScore && (
                    <Badge className="mt-2">NEW RECORD!</Badge>
                  )}
                </div>
                <Button size="lg" onClick={start}>
                  <RotateCcw /> 다시 하기 (Enter)
                </Button>
              </CardContent>
            </Card>
          </Overlay>
        )}
      </div>

      {/* 사이드 패널 (데스크톱) */}
      <aside className="hidden w-64 flex-col gap-4 md:flex">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between font-mono tracking-widest">
              STATUS
              <Badge variant="outline">STAGE {hud.stage}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 font-mono text-sm">
            <Row label="SCORE" value={hud.score.toLocaleString()} />
            <Row label="HI-SCORE" value={hud.hiScore.toLocaleString()} />
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">LIVES</span>
              <span className="flex gap-1">
                {Array.from({ length: Math.min(hud.lives, 8) }).map((_, i) => (
                  <Heart key={i} className="size-4 fill-rose-500 text-rose-500" />
                ))}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">POWER</span>
              <span className="flex items-center gap-1">
                {Array.from({ length: MAX_POWER }).map((_, i) => (
                  <Zap
                    key={i}
                    className={i < hud.power ? "size-4 fill-cyan-300 text-cyan-300" : "size-4 text-muted-foreground/40"}
                  />
                ))}
                <Badge variant="secondary" className="ml-1 tabular-nums">×{bulletCount(hud.power)}</Badge>
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-muted-foreground">
                <span>{bossPct !== null ? "BOSS" : "PROGRESS"}</span>
                <span className="tabular-nums">
                  {bossPct !== null ? `${Math.ceil(bossPct)}%` : `${Math.floor(hud.progress * 100)}%`}
                </span>
              </div>
              <Progress
                value={bossPct ?? hud.progress * 100}
                className={bossPct !== null ? "[&_[data-slot=progress-indicator]]:bg-rose-500" : ""}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-mono tracking-widest">CONTROLS</CardTitle>
          </CardHeader>
          <CardContent>
            <ControlsList />
          </CardContent>
        </Card>

        <div className="flex gap-2">
          <Button
            variant="outline"
            className="flex-1"
            onClick={phase === "title" || phase === "gameover" ? start : togglePause}
          >
            {phase === "playing" ? <Pause /> : <Play />}
            {phase === "playing" ? "일시정지" : phase === "paused" ? "계속" : "시작"}
          </Button>
          <Button variant="outline" size="icon" onClick={toggleMute} aria-label="소리 켜기/끄기">
            {muted ? <VolumeX /> : <Volume2 />}
          </Button>
          <ControlsDialog />
        </div>
      </aside>
    </main>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/35 animate-in fade-in">
      {children}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-bold tabular-nums">{value}</span>
    </div>
  );
}
