"use client";

import { HelpCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const CONTROLS: { keys: string[]; label: string; short?: boolean }[] = [
  { keys: ["←↑↓→", "WASD"], label: "이동", short: true },
  { keys: ["Z", "Space"], label: "공중 사격", short: true },
  { keys: ["X", "K"], label: "지상 폭탄", short: true },
  { keys: ["P", "Esc"], label: "일시정지" },
  { keys: ["M"], label: "소리 켜기/끄기" },
];

export function ControlsList({ compact = false }: { compact?: boolean }) {
  const items = compact ? CONTROLS.filter((c) => c.short) : CONTROLS;
  return (
    <ul className="flex flex-col gap-2 text-sm">
      {items.map((c) => (
        <li key={c.label} className="flex items-center justify-between gap-2">
          <span className="flex gap-1">
            {c.keys.map((k) => (
              <Badge key={k} variant="outline" className="font-mono">
                {k}
              </Badge>
            ))}
          </span>
          <span className="text-muted-foreground">{c.label}</span>
        </li>
      ))}
    </ul>
  );
}

export function ControlsDialog() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="icon" aria-label="게임 방법" />}>
        <HelpCircle />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>게임 방법</DialogTitle>
          <DialogDescription>
            화면이 위로 계속 흐르는 종스크롤 슈팅입니다. 하늘의 적과 땅의 적을 서로 다른 무기로 상대하세요.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 text-sm">
          <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
            <li>
              <b className="text-foreground">기관포</b>는 비행하는 적만 맞힐 수 있습니다.
            </li>
            <li>
              <b className="text-foreground">폭탄</b>은 기체 앞의 조준점에 떨어져 포대·전차·돔 같은 지상 목표를
              파괴합니다. 한 번에 하나만 투하할 수 있어요.
            </li>
            <li>조준점이 <b className="text-rose-400">빨갛게 깜빡이면</b> 아래에 지상 목표가 있다는 뜻입니다.</li>
            <li>
              스테이지 끝 한강에는 <b className="text-foreground">수상요새</b>가 나타납니다. 네 포대를 먼저 부수면
              중앙 코어의 방어막이 사라집니다.
            </li>
            <li>
              금색 <b className="text-amber-300">P 운반기</b>를 격추하면 <b className="text-cyan-300">P 아이템</b>이
              떨어집니다. 먹을 때마다 총알이 <b className="text-foreground">2 → 4 → 8 → 16발</b>로 늘어나고, 최대
              파워에서는 2,000점을 줍니다. 격추되면 파워가 한 단계 내려갑니다.
            </li>
            <li>무대는 송파구입니다. 가락시장에서 출발해 올림픽공원·석촌호수·잠실을 지나 한강의 수상요새와 싸웁니다. 스테이지마다 낮 → 노을 → 밤으로 바뀝니다.</li>
            <li>30,000점마다 기체가 1대 늘어납니다.</li>
            <li>모바일: 화면을 드래그해 이동(자동 연사), 오른쪽 아래 버튼으로 폭탄.</li>
          </ul>
          <ControlsList />
        </div>
      </DialogContent>
    </Dialog>
  );
}
