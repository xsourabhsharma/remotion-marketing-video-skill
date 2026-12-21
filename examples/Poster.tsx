import type {CSSProperties, ReactNode} from "react";
import {AbsoluteFill} from "remotion";
import {TurnObject, type SculptureProps} from "./TurnObject";

export const ui = '"Segoe UI", Helvetica, Arial, sans-serif';
export const grotesk = 'Arial, Helvetica, sans-serif';
export const mono = 'Consolas, "Courier New", monospace';
export const rect = (x: number, y: number, w: number, h: number): CSSProperties =>
  ({position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box"});
export const flex: CSSProperties = {display: "flex", alignItems: "center"};
export const middle: CSSProperties = {...flex, justifyContent: "center"};

export function FieldMark({size}: {size: number}) {
  return <svg width={size * 1.32} height={size} viewBox="0 0 88 66" fill="currentColor">
    {[0, 1, 2, 3].map(i => <path key={i} transform={`translate(${i * 19} 0)`}
      d="M1 15 16 1h14L16 15v36L1 65Z" />)}
  </svg>;
}

export function FieldName({size}: {size: number}) {
  return <div style={{...flex, gap: size * 0.19, fontFamily: grotesk, fontSize: size, letterSpacing: "-0.065em", fontWeight: 700}}>
    <FieldMark size={size * 0.84} />Fieldwork
  </div>;
}

export function NorthEast({size}: {size: number}) {
  return <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={5.5}>
    <path d="M5 43 42 6M8 6h34v34" />
  </svg>;
}

export function Poster({scale, location = "North Hall", ...object}: SculptureProps & {scale: number; location?: ReactNode}) {
  const dark = object.finish === "porcelain";
  return <AbsoluteFill style={{width: 1920, height: 1080, transformOrigin: "0 0", transform: `scale(${scale})`,
    fontFamily: grotesk, overflow: "hidden", background: dark ? "#161718" : "#faf9f3", color: dark ? "#faf9f3" : "#141412"}}>
    <div style={{...rect(0, 0, 1920, 1080)}}><TurnObject {...object} /></div>
    <div style={{...rect(81, 48, 1758, 92), ...flex, justifyContent: "space-between"}}>
      <FieldName size={65} />
      <div style={{...flex, fontSize: 44, letterSpacing: "-.049em", fontWeight: 500}}>
        17<span style={{width: 69, height: 3, background: "currentColor", margin: "6px 6px 0"}} />20 October
      </div>
    </div>
    <div style={{...flex, ...rect(81, 924, 1758, 108), borderTop: "3px solid currentColor", paddingTop: 17, justifyContent: "space-between"}}>
      <div style={{fontWeight: 700, fontSize: 64, letterSpacing: "-.057em"}}>Type in Motion</div>
      <div style={{...flex, gap: 24, fontSize: 44, letterSpacing: "-.047em"}}>{location} <NorthEast size={43} /></div>
    </div>
  </AbsoluteFill>;
}
