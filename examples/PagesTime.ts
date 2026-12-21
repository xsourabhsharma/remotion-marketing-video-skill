export const moments = {
  fps: 30, frames: 855, send: 146, open: 212, listen: 322, next: 459, steam: 518, edit: 583, print: 668, cancel: 733, end: 772,
} as const;

export const brief = "Make a field guide you can hear.";
export const follow = "Turn the sounds into stamps.";
export function strikes(text: string, first: number, last: number) {
  let clock = 0;
  const offsets = Array.from(text, (letter, i) => {
    if (i > 0) clock += (text[i - 1] === " " ? 1.75 : 1) + 0.28 * Math.sin(i * 1.7 + letter.charCodeAt(0));
    return clock;
  });
  return offsets.map(x => first + Math.round((last - first) * x / Math.max(1, clock)));
}
export const writing = strikes(brief, 64, 122);
export const second = strikes(follow, 596, 642);
export const bars = 96;
export const wild = {name: "wild", source: 8, start: 3.64, frames: 116, gain: 7.4};
export const vent = {name: "vent", source: 7, start: 1.83, frames: 72, gain: 2.04};
export const takes = [
  {source: 3, name: "steam", from: 31, count: 100},
  {source: 0, name: "graze", from: 802, count: wild.frames},
  {source: 6, name: "snow", from: 155, count: 1},
  {source: 2, name: "plain", from: 140, count: 1},
  {source: 5, name: "water", from: 243, count: 1},
];

export function playerAt(f: number, from: number, length: number) {
  const elapsed = f - from;
  return {
    frame: Math.max(0, Math.min(length - 1, elapsed)),
    fraction: Math.max(0, Math.min(1, elapsed / length)),
    active: elapsed >= 0 && elapsed < length,
  };
}
