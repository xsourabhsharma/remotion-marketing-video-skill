import {useLayoutEffect, useRef} from "react";
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig} from "remotion";

const tau = 2 * Math.PI;
const stars = Array.from({length: 1450}, (_, i) => ({
  x: random(i * 4) * 2400 - 1200,
  y: random(i * 4 + 1) * 1540 - 770,
  z: random(i * 4 + 2),
  size: 0.45 + random(i * 4 + 3) ** 6 * 1.9,
}));

type Context = CanvasRenderingContext2D;
type Stops = [number, string][];

const light = (c: Context, x: number, y: number, rx: number, ry: number, stops: Stops) => {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [position, color] of stops) glow.addColorStop(position, color);
  c.fillStyle = glow;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
};

const rays = Array.from({length: 1800}, (_, i) => {
  const a = tau * i / 1800;
  return {
    a,
    length: 0.04 + (0.5 + 0.22 * Math.cos(6 * a) + 0.15 * Math.cos(13 * a)) *
      (0.18 + 0.6 * random("length" + i) ** 2),
    brightness: random("ray" + i) ** 3,
  };
});

const sky = (c: Context, t: number) => {
  const ease = (start: number, end: number) => interpolate(t, [start, end], [0, 1], {
    easing: Easing.bezier(0.66, 0, 0.21, 1),
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const retreat = ease(1.25, 6.3);
  const reveal = ease(4.55, 6.5);
  const radius = (1540 - 60 * t) * (1 - retreat) + (211 - 4.5 * t) * retreat;
  const angle = -1.91 + 0.086 * t + 0.67 * retreat;
  const x = 960 - Math.cos(angle) * radius * (1 - retreat);
  const y = 542 + radius * (1 - retreat) - reveal * 128;
  const sx = x + Math.cos(angle) * radius;
  const sy = y + Math.sin(angle) * radius;
  const flash = 0.2 + 0.58 * ease(0, 2.3) + 0.22 * ease(2.3, 3.5) - 0.94 * ease(3.5, 5.7);
  c.save();
  c.fillStyle = "#03060b";
  c.fillRect(0, 0, 1920, 1080);
  c.translate(960, 540);
  c.rotate(0.12 - 0.028 * t);
  for (const star of stars) {
    const d = 1 + (1 - retreat) * 0.55 * star.z;
    c.fillStyle = star.z > 0.85 ? "#ffd8ad" : "#acc8ef";
    c.globalAlpha = 0.19 + (0.40 + 0.1 * Math.cos(1.5 * t + star.x)) * star.z;
    c.fillRect(star.x * d, star.y * d, star.size * d, star.size * d);
  }
  c.restore();
  const corona = radius + 640 - retreat * 247;
  const edge = radius / corona;
  const halo = c.createRadialGradient(x, y, 0, x, y, corona);
  const layers: Stops = [
    [0, "#fffadc"], [0.004, "#ffcf82"], [0.016, "#ff7c37"],
    [0.055, "#b2401b"], [0.135, "#632517"], [0.34, "#291419da"],
    [0.58, "#0c131dab"], [1, "#08263800"],
  ];
  for (const [r, color] of layers) halo.addColorStop(edge + r * (1 - edge), color);
  c.fillStyle = halo;
  c.fillRect(0, 0, 1920, 1080);
  c.save();
  c.translate(x, y);
  c.globalCompositeOperation = "lighter";
  for (const {a, length, brightness} of rays) {
    const theta = a + t * 0.033;
    const r = radius + length * (260 + 65 * Math.cos(5 * a + t * 1.3));
    const bend = theta + 0.075 * Math.sin(8 * a + t * 0.5);
    c.beginPath();
    c.moveTo(radius * Math.cos(theta), radius * Math.sin(theta));
    c.quadraticCurveTo((r + radius) * 0.5 * Math.cos(theta), (r + radius) * 0.5 * Math.sin(theta),
      r * Math.cos(bend), r * Math.sin(bend));
    c.lineWidth = 0.7 + brightness * 2;
    c.strokeStyle = `rgba(255,145,89,${0.003 + brightness * 0.033})`;
    c.stroke();
  }
  c.restore();
  c.save();
  c.beginPath();
  c.arc(x, y, radius, 0, tau);
  c.clip();
  c.fillStyle = "#020408";
  c.fillRect(0, 0, 1920, 1080);
  light(c, sx, sy, radius * 0.82, radius * 0.82, [[0, "#a53d19"], [0.12, "#391915"], [1, "#04071100"]]);
  c.restore();
  c.save();
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = flash;
  light(c, sx, sy, 880, 720, [[0, "#ffffef"], [0.05, "#ffc170"], [0.19, "#ff661f99"], [0.48, "#c52e1140"], [1, "#401a1200"]]);
  light(c, sx, sy, 1550, 13, [[0, "#fff5d9"], [0.15, "#ffb5736e"], [0.48, "#fa51172b"], [1, "#f7884300"]]);
  light(c, sx, sy, 9, 165, [[0, "#ffedba"], [0.24, "#ff894840"], [1, "#ff602300"]]);
  c.restore();
};

const Eclipse = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) throw new Error("A 2D canvas is required to draw the eclipse.");
    sky(ctx, frame / fps);
  }, [frame, fps]);
  return <canvas ref={ref} width={1920} height={1080} style={{position: "absolute", inset: 0}} />;
};

const Title = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const spacing = interpolate(t, [4.6, 9], [36, 89], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  return (
    <div style={{position: "absolute", top: 735, width: "100%", display: "flex",
      justifyContent: "center", gap: spacing, font: "112px Georgia, serif", color: "#ffe6c9"}}>
      {Array.from("UMBRA", (letter, i) => {
        const p = interpolate(t - Math.abs(i - 2) * 0.18, [5.65, 7.15], [0, 1], {
          easing: Easing.out(Easing.cubic), extrapolateLeft: "clamp", extrapolateRight: "clamp",
        });
        return <span key={letter} style={{opacity: p, filter: `blur(${10 * (1 - p)}px)`}}>{letter}</span>;
      })}
    </div>
  );
};

export const Umbra = () => (
  <AbsoluteFill style={{background: "#03060b"}}>
    <Eclipse />
    <Title />
  </AbsoluteFill>
);
