/** Web Audio로 즉석 합성하는 효과음 (외부 음원 파일 없음) */
export class Sfx {
  private ctx: AudioContext | null = null;
  muted = false;

  /** 사용자 입력(키/클릭) 이후에 호출해야 브라우저가 소리를 허용한다 */
  unlock() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    slideTo?: number,
    delay = 0,
  ) {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noise(dur: number, vol: number, cutoff: number) {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  }

  shoot() {
    this.tone(1100, 0.04, "square", 0.015, 700);
  }
  bomb() {
    this.tone(620, 0.42, "triangle", 0.05, 140);
  }
  hit() {
    this.tone(260, 0.05, "square", 0.03, 180);
  }
  explode(big = false) {
    this.noise(big ? 0.7 : 0.28, big ? 0.35 : 0.16, big ? 700 : 1400);
  }
  die() {
    this.noise(1.1, 0.35, 500);
    this.tone(320, 0.9, "sawtooth", 0.06, 40);
  }
  extraLife() {
    [660, 880, 1320].forEach((f, i) => this.tone(f, 0.12, "square", 0.04, undefined, i * 0.1));
  }
  warning() {
    [0, 0.35, 0.7].forEach((d) => this.tone(440, 0.25, "sawtooth", 0.04, 330, d));
  }
  clear() {
    [523, 659, 784, 1047].forEach((f, i) =>
      this.tone(f, 0.22, "triangle", 0.06, undefined, i * 0.13),
    );
  }
}
