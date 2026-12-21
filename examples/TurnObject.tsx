import {useEffect, useLayoutEffect, useRef, useState} from "react";
import {Img, staticFile, useDelayRender} from "remotion";

type Geometry = {parts: number[][]; cameras: number[][]; layers: number};
export type Finish = "ink" | "foil" | "citrus" | "porcelain";
export type SculptureProps = {model: Geometry; view: number; optical: boolean; finish?: Finish; open?: number; polish?: number};

const end = 120;
export const indexOfView = (view: number) => Math.max(0, Math.min(end, Math.round(view)));

export function useGeometry() {
  const [model, setModel] = useState<Geometry>();
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const [handle] = useState(() => delayRender("Load Turntype geometry"));
  useEffect(() => {
    const controller = new AbortController();
    fetch(staticFile("turn/geometry.json"), {signal: controller.signal})
      .then(response => {
        if (!response.ok) throw new Error("Run turn-geometry.mjs before previewing Turntype.");
        return response.json() as Promise<Geometry>;
      })
      .then(data => {
        if (data.cameras?.length !== end + 1 || !Number.isInteger(data.layers) || data.layers < 1 ||
          !(data.parts?.length > 0 && data.parts.length <= 5000) ||
          !data.parts.every(part => part.length === 13 && part.every(Number.isFinite)) ||
          !data.cameras.every(camera => camera.length === 3 && camera.every(Number.isFinite) && camera[2] > 0)) {
          throw new Error("Invalid Turntype geometry. Rebuild the JSON from its source.");
        }
        if (!controller.signal.aborted) {
          setModel(data);
          continueRender(handle);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) cancelRender(error instanceof Error ? error : new Error(String(error)));
      });
    return () => controller.abort();
  }, [cancelRender, continueRender, handle]);
  return model;
}

const surfaces = [
  {corners: [0, 3, 2, 1], color: 2}, {corners: [4, 5, 6, 7], color: 2},
  {corners: [0, 1, 5, 4], color: 0}, {corners: [1, 2, 6, 5], color: 1},
  {corners: [2, 3, 7, 6], color: 0}, {corners: [3, 0, 4, 7], color: 1},
];

function project(c: CanvasRenderingContext2D, model: Geometry, view: number, open: number) {
  const [angle, tilt, span] = model.cameras[view];
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const scale = 1920 / span;
  c.clearRect(0, 0, 1920, 1080);
  const metal = (colors: string[], shift: number) => {
    const fill = c.createLinearGradient(-200 + shift, 50, 2100 + shift, 810);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    return fill;
  };
  const shift = Math.sin(angle * 2) * 381;
  const inks = [
    metal(["#be260e", "#ff743e", "#f13a0e", "#bb2007", "#fe5b21", "#db320b"], shift),
    metal(["#1527a5", "#407bfa", "#1141d5", "#032daa", "#4e79ff", "#1535ae"], -shift),
    metal(["#283449", "#99aec9", "#e9eeff", "#5a7392", "#becce3", "#465679"], -shift),
  ];
  for (const part of model.parts) {
    const [z0, z1, a, b, d, e, g, h, j, k, col, , row] = part;
    const lift = open * ((row + 0.5) / model.layers - 0.5);
    const slide = open * (0.12 * Math.sin(row * 0.28 + col) + 0.082 * (col - 1.5));
    const point = (x: number, y: number, z: number) => [
      960 + scale * (x * ca + y * sa + slide),
      540 + scale * ((x * sa - y * ca) * st - (z + lift) * ct),
    ];
    const verts = [point(a,d,z0), point(b,d,z0), point(b,e,z0), point(a,e,z0),
      point(g,j,z1), point(h,j,z1), point(h,k,z1), point(g,k,z1)];
    for (const {corners, color} of surfaces) {
      const [p, q, r, s] = corners.map(i => verts[i]);
      if ((q[0] - p[0]) * (r[1] - p[1]) >= (q[1] - p[1]) * (r[0] - p[0])) continue;
      c.beginPath();
      c.moveTo(p[0], p[1]);
      c.lineTo(q[0], q[1]);
      c.lineTo(r[0], r[1]);
      c.lineTo(s[0], s[1]);
      c.closePath();
      c.fillStyle = inks[color];
      c.fill();
      c.strokeStyle = "#171b302d";
      c.lineWidth = 0.85;
      c.stroke();
      c.beginPath();
      c.moveTo(s[0], s[1]);
      c.lineTo(r[0], r[1]);
      c.strokeStyle = color === 2 ? "#ffffffaa" : "#ffefe980";
      c.lineWidth = 0.94;
      c.stroke();
    }
  }
}

const treatment: Record<Finish, string> = {
  ink: "none",
  foil: "grayscale(1) contrast(1.45) brightness(1.3)",
  citrus: "hue-rotate(48deg) saturate(1.35) brightness(1.13)",
  porcelain: "grayscale(1) invert(1) contrast(1.16)",
};

export function TurnObject({model, view, optical, finish = "ink", open = 0, polish = open ? 0 : 1}: SculptureProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const index = indexOfView(view);
  const raster = optical && polish === 1;
  useLayoutEffect(() => {
    if (raster) return;
    const context = ref.current?.getContext("2d");
    if (!context) throw new Error("Canvas 2D is unavailable.");
    project(context, model, index, open);
  }, [index, model, open, raster]);
  const style = {display: "block", width: "100%", height: "100%", filter: treatment[finish]};
  const src = staticFile(`turn/optics/${String(index).padStart(3, "0")}.png`);
  if (raster) return <Img style={style} src={src} />;
  const edge = polish * 166 - 33;
  const sheen = `linear-gradient(107deg, transparent ${edge - 10}%, #fff9 ${edge - 2}%, transparent ${edge + 16}%)`;
  return <div style={{position: "relative", width: "100%", height: "100%"}}>
    <canvas ref={ref} width={1920} height={1080} style={style} />
    {polish > 0 && polish < 1 && <>
      {optical && <div style={{position: "absolute", inset: 0, background: "#faf9f3",
        maskImage: `linear-gradient(107deg,#000 ${edge - 1}%,transparent ${edge + 2}%)`}}>
        <Img style={style} src={src} />
      </div>}
      <div style={{position: "absolute", inset: 0, background: sheen, mixBlendMode: "screen"}} />
    </>}
  </div>;
}
