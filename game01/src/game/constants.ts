/** 게임 논리 해상도 (캔버스는 CSS로 확대/축소된다) */
export const W = 480;
export const H = 720;
export const TILE = 32;
export const COLS = W / TILE;

/** 한 스테이지에서 보스가 나타나기까지 스크롤되는 거리(px) */
export const STAGE_LENGTH = 4500;

/** 조준점(지상 폭격 지점)이 기체보다 얼마나 앞에 있는지 */
export const RETICLE_OFFSET = 170;

export const EXTRA_LIFE_EVERY = 30000;
