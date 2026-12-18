/** Web Audio로 즉석 합성하는 효과음과 배경음악 (외부 음원 파일 없음) */

export type Theme = "stage" | "boss";

/** 8분음표 단위 패턴. 숫자는 MIDI 음 번호, null은 쉼표 */
const THEMES: Record<Theme, { bpm: number; lead: (number | null)[]; bass: number[] }> = {
  stage: {
    bpm: 132,
    lead: [
      69, null, 72, null, 76, 74, 72, null,
      71, null, 67, null, 71, 72, 74, null,
      72, null, 69, null, 65, 69, 72, 74,
      76, null, 75, null, 76, null, 71, null,
    ],
    bass: [
      45, 57, 45, 57, 45, 57, 45, 57,
      43, 55, 43, 55, 43, 55, 43, 55,
      41, 53, 41, 53, 41, 53, 41, 53,
      40, 52, 40, 52, 40, 52, 44, 52,
    ],
  },
  boss: {
    bpm: 150,
    lead: [
      64, null, 67, null, 70, null, 69, 67,
      64, null, 67, null, 71, null, 70, null,
      64, null, 67, null, 70, null, 69, 67,
      63, null, 66, null, 69, null, 71, null,
    ],
    bass: [
      40, 40, 52, 40, 40, 52, 40, 52,
      40, 40, 52, 40, 40, 52, 40, 52,
      40, 40, 52, 40, 40, 52, 40, 52,
      39, 39, 51, 39, 39, 51, 39, 51,
    ],
  },
};

const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);

export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private _muted = false;

  private theme: Theme | null = null;
  private step = 0;
  private nextT = 0;
  private timer: ReturnType<typeof setInterval> | null = null;

  get muted() {
    return this._muted;
  }
  set muted(v: boolean) {
    this._muted = v;
    if (this.master) this.master.gain.value = v ? 0 : 1;
  }

  /** 사용자 입력(키/클릭) 이후에 호출해야 브라우저가 소리를 허용한다 */
  unlock() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this._muted ? 0 : 1;
      this.master.connect(ctx.destination);
      this.sfxBus = ctx.createGain();
      this.sfxBus.connect(this.master);
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0.5;
      this.musicBus.connect(this.master);
      const len = ctx.sampleRate;
      this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  suspend() {
    if (this.ctx?.state === "running") void this.ctx.suspend();
  }
  resume() {
    if (this.ctx?.state === "suspended") void this.ctx.resume();
  }

  // ── 합성 기본 단위 ──

  private osc(
    bus: GainNode | null,
    t0: number,
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    slideTo?: number,
  ) {
    const ctx = this.ctx;
    if (!ctx || !bus) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(bus);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  private noise(
    bus: GainNode | null,
    t0: number,
    dur: number,
    vol: number,
    cutoff: number,
    type: BiquadFilterType = "lowpass",
  ) {
    const ctx = this.ctx;
    if (!ctx || !bus || !this.noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(bus);
    src.start(t0, Math.random() * 0.5, dur + 0.05);
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0) {
    if (!this.ctx) return;
    this.osc(this.sfxBus, this.ctx.currentTime + delay, freq, dur, type, vol, slideTo);
  }
  private burst(dur: number, vol: number, cutoff: number, type: BiquadFilterType = "lowpass", delay = 0) {
    if (!this.ctx) return;
    this.noise(this.sfxBus, this.ctx.currentTime + delay, dur, vol, cutoff, type);
  }

  // ── 효과음 ──

  shoot(power: number) {
    this.tone(1100 + power * 120, 0.04, "square", 0.012 + power * 0.002, 700);
  }
  bomb() {
    this.tone(620, 0.42, "triangle", 0.06, 140);
    this.burst(0.35, 0.04, 2500, "bandpass");
  }
  /** 폭탄이 빈 땅에 떨어졌을 때 */
  thud() {
    this.burst(0.18, 0.12, 400);
    this.tone(120, 0.15, "sine", 0.1, 60);
  }
  /** 탄이 적에 맞았지만 아직 격추되지 않았을 때 */
  tink() {
    this.tone(1800, 0.03, "square", 0.012, 1400);
  }
  bossHit() {
    this.tone(180, 0.12, "square", 0.06, 90);
    this.burst(0.12, 0.08, 1800);
  }
  explode(big = false) {
    this.burst(big ? 0.8 : 0.3, big ? 0.4 : 0.18, big ? 700 : 1400);
    if (big) this.tone(90, 0.7, "sine", 0.25, 30);
  }
  die() {
    this.burst(1.1, 0.35, 500);
    this.tone(320, 0.9, "sawtooth", 0.06, 40);
  }
  itemAppear() {
    this.tone(990, 0.08, "triangle", 0.05);
    this.tone(1320, 0.1, "triangle", 0.05, undefined, 0.08);
  }
  pickup() {
    [880, 1175, 1568].forEach((f, i) => this.tone(f, 0.08, "square", 0.04, undefined, i * 0.05));
  }
  powerUp(level: number) {
    const base = 523 * 2 ** ((level - 1) / 4);
    [1, 1.25, 1.5, 2].forEach((m, i) => this.tone(base * m, 0.14, "square", 0.05, undefined, i * 0.07));
    this.tone(base * 4, 0.35, "triangle", 0.05, base * 2, 0.28);
  }
  extraLife() {
    [660, 880, 1320, 1760].forEach((f, i) => this.tone(f, 0.12, "square", 0.04, undefined, i * 0.1));
  }
  warning() {
    [0, 0.4, 0.8, 1.2].forEach((d) => this.tone(440, 0.3, "sawtooth", 0.05, 330, d));
  }
  start() {
    [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.12, "triangle", 0.06, undefined, i * 0.08));
  }
  clear() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
      this.tone(f, 0.22, "triangle", 0.07, undefined, i * 0.13),
    );
  }
  gameOver() {
    [392, 370, 349, 330].forEach((f, i) => this.tone(f, 0.38, "triangle", 0.07, undefined, 0.6 + i * 0.36));
    this.tone(165, 1.2, "sine", 0.08, 110, 2.04);
  }

  // ── 배경음악 ──

  playMusic(theme: Theme) {
    if (!this.ctx) return;
    if (this.theme === theme && this.timer) return;
    this.stopMusic();
    this.theme = theme;
    this.step = 0;
    this.nextT = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 25);
  }

  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.theme = null;
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || !this.theme) return;
    const th = THEMES[this.theme];
    const dur = 60 / th.bpm / 2;
    if (this.nextT < ctx.currentTime) this.nextT = ctx.currentTime + 0.02;
    while (this.nextT < ctx.currentTime + 0.15) {
      const t = this.nextT;
      const i = this.step % th.lead.length;
      this.osc(this.musicBus, t, midi(th.bass[i % th.bass.length]), dur * 0.9, "triangle", 0.13);
      const l = th.lead[i];
      if (l !== null) this.osc(this.musicBus, t, midi(l), dur * 1.6, "square", 0.035);
      if (this.step % 4 === 0) this.osc(this.musicBus, t, 130, 0.12, "sine", 0.22, 45);
      if (this.step % 4 === 2) this.noise(this.musicBus, t, 0.09, 0.07, 1800, "bandpass");
      if (this.step % 2 === 1) this.noise(this.musicBus, t, 0.03, 0.04, 8000, "highpass");
      this.nextT += dur;
      this.step++;
    }
  }
}
