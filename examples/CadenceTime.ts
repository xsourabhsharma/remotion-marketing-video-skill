export const frames = 180;
export const fps = 30;
export const rate = 48000;
export const tau = Math.PI * 2;
export const cycles = (n: number, d: number) => n - d * Math.floor(n / d);
export const groups = [3, 4] as const;
export type Count = typeof groups[number];

export function wheelAt(frame: number, count: Count) {
  const sign = count === 3 ? 1 : -1;
  const period = frames / count;
  const age = cycles(frame, period);
  const t = age / fps;
  const angle = (sign === 1 ? 0 : Math.PI) + sign * tau * cycles(frame, frames) / frames;
  const strike = Math.exp(-8 * t);
  const separation = Math.min(age, period - age) * tau / frames;
  const dx = 226 * (1 - Math.cos(separation));
  const dy = 226 * Math.sin(separation);
  const gap = 34 + 10;
  const compression = Math.max(0, Math.sqrt(Math.max(0, gap * gap - dy * dy)) - dx - 32);
  const ringing = Math.max(0, t - 4 / fps);
  const lift = 7 * Math.sin(44 * ringing) * Math.exp(-10 * ringing);
  return {angle, age, sign, strike, compression, lift};
}

export function hits(count: Count) {
  return Array.from({length: count}, (_, i) => i * frames / count);
}
