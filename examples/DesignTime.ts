export const pace = {
  fps: 30, frames: 1024, attach: 29, send: 160, assembly: 174, drag: 336, release: 456,
  select: 513, enter: 569, open: 624, choose: 681, ride: 704, end: 896,
};
export const question = "Make a poster that changes as I walk by.";
export const keystrokes = [
  49, 52, 54, 56, 58, 61, 63, 67, 69, 72, 74, 76, 78, 80, 84, 86, 88, 90, 92, 97,
  99, 101, 104, 106, 109, 111, 113, 115, 117, 120, 123, 126, 128, 130, 132, 134, 137, 139, 141, 144,
];
export const venue = "North Hall";
export const correction = [530, 532, 535, 538, 540, 542, 545, 547, 549, 552];

export function angleAt(view: number) {
  const p = Math.max(0, Math.min(1, view / 120));
  return 90 * p * p * (3 - 2 * p);
}

export function typeAt(f: number, text: string, strokes: number[]) {
  if (text.length !== strokes.length) throw new Error("Give each letter a time, including spaces.");
  return text.slice(0, strokes.filter(at => f >= at).length);
}
