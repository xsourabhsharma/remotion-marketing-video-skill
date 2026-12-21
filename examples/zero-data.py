"""Sample a published plot with mpmath for the film. No network access."""
import json
import sys
from pathlib import Path

import mpmath as mp

if len(sys.argv) != 2:
    raise SystemExit("Usage: python zero-data.py NEW-PATH.json")
out = Path(sys.argv[1])
if out.exists():
    raise SystemExit("Choose a new file")

mp.mp.dps = 20
# First seven positive heights, rounded to six places, from MathWorld.
heights = (14.134725, 21.022040, 25.010858, 30.424876, 32.935062, 37.586178, 40.918719)
ticks = sorted({k / 40 for k in range(44 * 40 + 1)} | set(heights))
samples = []
for t in ticks:
    z = mp.zeta(mp.mpc("0.5", t))
    if t in heights and abs(z) > 0.000002:
        raise ValueError(f"Check the stated zero at {t}")
    samples.append([t, round(float(z.real), 7), round(float(z.imag), 7)])

with out.open("x", encoding="ascii") as fp:
    json.dump({"heights": heights, "samples": samples}, fp, separators=(",", ":"), allow_nan=False)
    fp.write("\n")
print(len(samples), "samples")
