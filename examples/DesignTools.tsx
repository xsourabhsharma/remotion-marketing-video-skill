import type {CSSProperties, ReactNode} from "react";
import {AbsoluteFill, Easing} from "remotion";
import {FieldName, flex, grotesk, middle, mono, rect, ui} from "./Poster";
import {keystrokes, pace, question, typeAt} from "./DesignTime";

export const ink = "#171716";
export const milk = "#fafaf9";
export const edge = "#e5e5e3";
export const blue = "#126af0";
export const lift = "0 4px 7px #18181205, 0 14px 48px #21211b0e, 0 3px 17px #09090806";
export const clamp = (p: number) => Math.min(1, Math.max(0, p));
const ease = Easing.bezier(0.62, 0, 0.16, 1);
const easeOut = Easing.bezier(0.17, 0.89, 0.22, 1);

export const step = (f: number, a: number, b: number) => ease(clamp((f - a) / (b - a)));
export const out = (f: number, a: number, b: number) => easeOut(clamp((f - a) / (b - a)));
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const pressed = (f: number, start: number) =>
  1 - 0.12 * Math.sin(Math.PI * clamp((f - start + 2) / 7));
export const camera = (x: number, y: number, scale: number): CSSProperties =>
  ({transform: `translate(960px,540px) scale(${scale}) translate(${-x}px,${-y}px)`, transformOrigin: "0 0"});

export type Key = [number, number, number, number];
export function travel(f: number, keys: Key[]) {
  let [, x, y, size] = keys[0];
  for (let i = 1; i < keys.length; i++) {
    const [end, tx, ty, scale] = keys[i];
    const start = keys[i - 1][0];
    if (f <= start) break;
    const p = step(f, start, end);
    x = mix(x, tx, p);
    y = mix(y, ty, p);
    size = mix(size, scale, p);
    if (f < end) break;
  }
  return {x, y, size};
}

const symbols = {
  pen: "M14 5 6 13 4 20 11 18 19 10M14 5 16.5 2.5Q17 2 18 3L21 6Q22 7 21 8L19 10ZM6 13 11 18",
  plus: "M12 4V20M4 12H20",
  wave: "M3 10V14M7.5 5V19M12 8V16M16.5 3V21M21 9V15",
  arrow: "M12 20V4M5 11 12 4 19 11",
  done: "M4 13 9 18 20 6",
  down: "M6 9 12 15 18 9",
  side: "M5 4H19Q21 4 21 6V18Q21 20 19 20H5Q3 20 3 18V6Q3 4 5 4ZM9 4V20",
  chat: "M11 4H6Q3 4 3 7V18Q3 21 6 21H17Q20 21 20 18V13M10 11 18 3Q19 2 20 3L21 4Q22 5 21 6L13 14 9 15Z",
  close: "M6 6 18 18M18 6 6 18",
  undo: "M8 5 3 10 8 15M3 10H14C20 10 21 15 20 19",
  redo: "M16 5 21 10 16 15M21 10H10C4 10 3 15 4 19",
  export: "M12 15V3M7 8 12 3 17 8M4 13V19Q4 21 6 21H18Q20 21 20 19V13",
  mic: "M5 11A7 7 0 0 0 19 11M12 18V21M9 6A3 3 0 0 1 15 6V11A3 3 0 0 1 9 11Z",
  image: "M6 3H18Q21 3 21 6V18Q21 21 18 21H6Q3 21 3 18V6Q3 3 6 3M3 17 9 11 14 16 17 13 21 17M16 8A1 1 0 1 0 16 10 1 1 0 1 0 16 8Z",
  pointer: "M5 3 21 12 13 14 10 21Z",
  cube: "M12 2 21 7V17L12 22 3 17V7ZM12 12 21 7M12 12 3 7M12 12V22",
  orbit: "M4 11C1 14 7 17 13 17S24 14 20 11M10 14 13 17 10 20M7 10V5L12 3 17 5V10M7 5 12 7 17 5M12 7V12",
  eye: "M2 12C7 3 17 3 22 12 17 21 7 21 2 12M9 12A3 3 0 1 0 15 12 3 3 0 1 0 9 12Z",
  more: "M5 12H5.2M12 12H12.2M19 12H19.2",
};
export type SymbolName = keyof typeof symbols;

export function Icon({name, size = 27, stroke = 1.7}: {name: SymbolName; size?: number; stroke?: number}) {
  return <svg style={{display: "block", flexShrink: 0}} viewBox="0 0 24 24" width={size} height={size}>
    <path d={symbols[name]} stroke="currentColor" fill="none" strokeWidth={name === "more" ? 3 : stroke}
      strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

export function Mouse({x, y, size, opacity = 1, beam = false}: {
  x: number; y: number; size: number; opacity?: number; beam?: boolean;
}) {
  const width = (beam ? 27 : 48) * size;
  return <svg viewBox="0 0 38 49" style={{...rect(x - width * (beam ? 0.5 : 0.07), y - width * (beam ? 0.61 : 0.08),
    width, width * 49 / 38), opacity, filter: "drop-shadow(1px 2.5px 2.7px #0005)", overflow: "visible"}}>
    {beam ? <>
      {[6, 3].map(sw => <path d="M9 3 19 6 29 3M19 6V43M9 46 19 43 29 46" fill="none" stroke={sw === 3 ? ink : "white"}
        strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round" key={sw} />)}
    </> : <path d="M2 3Q2 1 4 2L34 30Q36 32 33 32H21L28 45 20 48 13 34 4 42Q2 44 2 41Z"
      stroke="#fff" fill="#111" strokeWidth={2.7} strokeLinejoin="round" />}
  </svg>;
}

export function BriefCover({scale}: {scale: number}) {
  return <div style={{...rect(0, 0, 320, 412), transformOrigin: "0 0", transform: `scale(${scale})`,
    background: "#f8f6ee", color: "#151513", fontFamily: grotesk, borderRadius: 5,
    boxShadow: "0 0 0 1px #0002, 0 4px 0 #edebde, 0 6px 0 #aba99d, 0 21px 49px #29170124",
    overflow: "hidden"}}>
    <div style={{...rect(19, 18, 290, 40)}}><FieldName size={27} /></div>
    <div style={{...rect(0, 89, 320, 207), overflow: "hidden"}}>
      {Array.from({length: 28}, (_, i) => {
        const p = i / 27;
        return <div key={i} style={{...rect(-106 + i * 18.8, -26 + 34 * Math.sin(p * 5.6), 37, 237),
          background: `linear-gradient(98deg,${p < 0.5 ? "#ff6437,#bd1a03 60%,#f6d2a1" : "#4377ff,#0a29a1 60%,#e2ecfc"})`,
          transform: `rotate(${16 + 32 * Math.sin(p * Math.PI + 0.9)}deg)`, borderRadius: 18}} />;
      })}
    </div>
    <div style={{...rect(19, 325, 283, 92), fontWeight: 700, fontSize: 37, letterSpacing: "-.061em"}}>
      Type in Motion
      <div style={{fontFamily: mono, fontSize: 14, letterSpacing: ".015em", fontWeight: 400, marginTop: 5}}>Exhibition brief</div>
    </div>
    <div style={{...rect(0, 0, 320, 412), background: "linear-gradient(75deg,transparent 23%,#fff3 42%,transparent 64%)"}} />
  </div>;
}

export function BriefChip({scale = 1}: {scale?: number}) {
  return <div style={{...rect(0, 0, 314, 91), ...flex, background: "white", border: "1.6px solid #dddeda",
    borderRadius: 22, gap: 19, padding: "0 17px", fontFamily: ui, transformOrigin: "0 0", transform: `scale(${scale})`}}>
    <div style={{position: "relative", width: 46, height: 60}}><BriefCover scale={0.144} /></div>
    <div><div style={{fontSize: 23, letterSpacing: "-.025em", lineHeight: 1.31, fontWeight: 600}}>Type in Motion</div>
      <div style={{fontSize: 19, color: "#656563"}}>PDF</div></div>
  </div>;
}

export function Round({children, active = false, size = 61}: {children: ReactNode; active?: boolean; size?: number}) {
  return <div style={{...middle, width: size, height: size, borderRadius: "50%",
    background: active ? ink : "transparent", color: active ? "white" : ink}}>{children}</div>;
}

export function Wordmark({size, progress = 1}: {size: number; progress?: number}) {
  return <div style={{...middle, fontFamily: ui, fontSize: size, letterSpacing: "-.056em", lineHeight: 1.23, whiteSpace: "nowrap"}}>
    <span style={{fontWeight: 600}}>ChatGPT</span>
    <span style={{marginLeft: ".23em", fontWeight: 400, display: "inline-block",
      clipPath: `inset(0 ${(1 - progress) * 100}% -12% 0)`}}>Design</span>
  </div>;
}

export function Composer({f}: {f: number}) {
  const t = step(f, 1, pace.attach + 4);
  const receiving = out(f, 14, 25) * (1 - out(f, pace.attach + 4, 51));
  const shrink = step(f, pace.attach - 1, 42);
  const open = step(f, 15, 36);
  const submit = step(f, pace.send + 2, 182);
  const reveal = step(f, 6, 29);
  const line = typeAt(f, question, keystrokes);
  const pan = travel(f, [[0, 994, 495, 1.82], [34, 931, 510, 1.15], [48, 931, 510, 1.15],
    [75, 755, 545, 1.78], [116, 822, 545, 1.68], [148, 982, 541, 1.36], [161, 982, 541, 1.36],
    [184, 1477, 649, 5.3]]);
  const pointer = travel(f, [[37, 454, 465, 1.08], [55, 872, 797, 0.92], [120, 1010, 799, 0.91],
    [154, 1481, 647, 0.92], [162, 1481, 647, 0.92]]);
  const a = step(f, 0, 31);
  const coverX = mix(839, 395, a) + 130 * Math.sin(Math.PI * a);
  const coverY = mix(257, 416, a) - 89 * Math.sin(Math.PI * a);
  const coverScale = mix(1.07, 0.85, t) * (1 - shrink) + 0.144 * shrink;
  const cursorX = coverX + 168 * coverScale;
  const cursorY = coverY + 218 * coverScale;
  return <AbsoluteFill style={{background: "white", fontFamily: ui, color: ink}}>
    <AbsoluteFill style={{...camera(pan.x, pan.y, pan.size), opacity: 1 - submit}}>
      <div style={{...rect(350, mix(333, 236, open), 1220, 135), ...middle,
        opacity: reveal, transform: `translateY(${-30 * submit}px)`}}>
        <Wordmark size={78} />
      </div>
      <div style={{...rect(361, mix(489, 387, open), 1198, 322), opacity: reveal, borderRadius: 50,
        background: "#fff", boxShadow: `${lift}, 0 0 0 ${1.7 + receiving * 2}px rgba(${receiving > 0.1 ? "42,117,242" : "80,80,70"},${0.15 + receiving * 0.66})`,
        transform: `translateY(${(1 - open) * 12}px) scale(${1 - submit * 0.03})`}}>
        {shrink > 0 && <div style={{...rect(21, 19, 314, 91), opacity: shrink}}>
          <BriefChip />
          <div style={{...rect(294, -5, 29, 29), ...middle, background: ink, color: "white", borderRadius: "50%", border: "2px solid white"}}>
            <Icon name="close" size={18} stroke={2.4} />
          </div>
        </div>}
        <div style={{...rect(38, mix(37, 129, open), 1117, 56), ...flex, fontSize: 41, letterSpacing: "-.028em",
          color: line ? ink : "#848482", whiteSpace: "pre", opacity: receiving > 0.1 && shrink < 0.95 ? 0 : 1}}>
          {line || (receiving > 0.3 ? "Drop your brief here" : "Describe a design")}
          {line && f < pace.send && <span style={{display: "block", height: 47, marginLeft: 2.5, width: 2.5,
            background: ink, opacity: f < 148 || f > 155 ? 1 : 0}} />}
        </div>
        <div style={{...rect(18, 219, 1160, 84), ...flex, gap: 15}}>
          <Round><Icon name="plus" size={37} /></Round>
          <div style={{...middle, gap: 10, background: "#e8f1ff", color: "#125ac1", fontWeight: 500, fontSize: 27,
            letterSpacing: "-.03em", padding: "11px 21px", borderRadius: 500}}>
            <Icon name="pen" size={28} />Design<Icon name="down" size={18} stroke={2.1} />
          </div>
          <div style={{flex: 1}} /><Round><Icon name="mic" size={32} /></Round>
          <div style={{marginRight: 13, transform: `scale(${pressed(f, pace.send)})`}}>
            <Round size={76} active><Icon name={line ? "arrow" : "wave"} size={39} stroke={2.2} /></Round>
          </div>
        </div>
      </div>
      {f < 42 && <div style={{...rect(coverX, coverY, 320 * coverScale, 412 * coverScale),
        transform: `rotate(${-9 + 18 * t - 9 * shrink}deg)`, opacity: 1 - shrink}}>
        <BriefCover scale={coverScale} />
      </div>}
      <Mouse x={mix(cursorX, pointer.x, step(f, 29, 38))} y={mix(cursorY, pointer.y, step(f, 29, 38))}
        size={pointer.size * pressed(f, pace.attach) * pressed(f, pace.send)}
        opacity={f < 73 ? 1 - step(f, 45, 64) : step(f, 122, 137) * (1 - step(f, 163, 171))} />
    </AbsoluteFill>
  </AbsoluteFill>;
}
