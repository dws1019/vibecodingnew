/** 게임 논리 해상도 (캔버스는 CSS로 확대/축소된다) */
export const W = 800;
export const H = 600;

/** 한 스테이지에서 보스가 나타나기까지 스크롤되는 거리(px) — 송파구 남쪽 끝에서 한강까지 */
export const STAGE_LENGTH = 4450;

/** 조준점(지상 폭격 지점)이 기체보다 얼마나 앞에 있는지 */
export const RETICLE_OFFSET = 160;

export const EXTRA_LIFE_EVERY = 30000;

/** 파워 단계별 총알 수: 1단계 2발 → 2단계 4발 → 3단계 8발 → 4단계 16발 */
export const MAX_POWER = 4;
export const bulletCount = (power: number) => 2 ** power;
