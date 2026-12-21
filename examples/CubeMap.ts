type Block = {
  id: number;
  k: number;
  x: number;
  y: number;
  z: number;
  col: number;
  row: number;
};

function checkOrder(n: number) {
  if (!Number.isInteger(n) || n < 1 || n > 15) {
    throw new RangeError("Cube order must be an integer from 1 to 15.");
  }
}

export function triangular(n: number): number {
  checkOrder(n);
  return n * (n + 1) / 2;
}

export function layout(n: number): Block[] {
  checkOrder(n);
  const blocks: Block[] = [];
  // Growing a side a = k(k-1)/2 by k adds two strips, k by a and k by (a+k).
  // Their area is k(2a+k) = k^3, so the next cube fills both strips exactly.
  for (let k = 1; k <= n; k++) {
    for (let i = 0; i < k ** 3; i++) {
      // Reverse successive rows and slabs so each step crosses one shared face.
      const line = Math.floor(i / k);
      const z = Math.floor(line / k);
      const y = z % 2 ? k - 1 - line % k : line % k;
      const x = line % 2 ? k - 1 - i % k : i % k;

      // The L at radius r owns indices r^2 through (r+1)^2 - 1.
      // Its 2r+1 cells run left to top on odd rings and top to left on even rings.
      const index = blocks.length;
      const r = Math.floor(Math.sqrt(index));
      const step = index - r * r;
      const along = r % 2 ? step : 2 * r - step;
      const col = Math.min(r, along);
      const row = Math.min(r, 2 * r - along);
      blocks.push({id: index + 1, k, x, y, z, col, row});
    }
  }
  return blocks;
}
