import type {CSSProperties} from "react";
import {Img, staticFile} from "remotion";
import {rect, grotesk, mono, middle} from "./Poster";
import {clamp, mix} from "./DesignTools";

export const paper = "#f6f2e7";
export const pine = "#173c34";
export const saffron = "#ffd348";
export const roman = 'Georgia, "Times New Roman", serif';
export const shade = "0 3px 4px #3d280d14, 0 8px 12px #40280815, 1px 24px 42px #48280322";
export const folio: CSSProperties = {fontFamily: mono, fontWeight: 500, letterSpacing: ".08em", fontSize: 21};
export type Waves = {wild: number[]; vent: number[]};

export function Plate({id, frame = 0, focus = "50% 50%"}: {id: string; frame?: number; focus?: string}) {
  return <Img style={{width: "100%", height: "100%", objectFit: "cover", objectPosition: focus, display: "block"}}
    src={staticFile(`pages/${id}-${frame}.jpg`)} />;
}

export function Trace({data, w, h, color, amount = 1, rise = 1}: {
  data: number[]; w: number; h: number; color: string; amount?: number; rise?: number;
}) {
  const pitch = w / data.length;
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{display: "block"}}>
    {data.map((v, i) => {
      const x = (0.5 + i) * pitch;
      const r = h * 0.47 * v ** 0.73 * clamp(1.65 * rise - 0.63 * i / data.length);
      return <path key={i} d={`M${x} ${h / 2 - r}v${r * 2 + 0.1}`} stroke={color}
        strokeLinecap="round" strokeWidth={pitch * 0.59} opacity={i < amount * data.length ? 1 : 0.26} />;
    })}
  </svg>;
}

export function Rose({size}: {size: number}) {
  return <svg viewBox="-50 -50 100 100" width={size} height={size} style={{display: "block"}}>
    <circle r="44" stroke="currentColor" fill="none" strokeWidth="2.2" />
    {Array.from({length: 8}, (_, i) => <g key={i} transform={`rotate(${45 * i})`}>
      <path fill="currentColor" d={i % 2 ? "M-5 -9 0 -33 5 -9Z" : "M-7 -9 0 -50 7 -9Z"} />
      <path d="M-12 -30 -15 -36" strokeWidth="2.5" stroke="currentColor" />
    </g>)}
    <circle r="12.5" stroke="currentColor" fill="none" strokeWidth="3" />
  </svg>;
}

export function Cover({sweep}: {sweep: number}) {
  return <div style={{...rect(0, 0, 632, 792), overflow: "hidden", color: "#ffe590", background: "#241e0d",
    borderRadius: "4px 11px 11px 3px"}}>
    <Plate id="steam" frame={56} focus="34% 50%" />
    <div style={{...rect(0, 0, 632, 792), background: "linear-gradient(180deg,#1c1204b8,#31190328 54%,#100e08c9)"}} />
    <div style={{...rect(0, 40, 632, 110), ...middle}}><Rose size={80} /></div>
    <div style={{...rect(0, 161, 632, 115), ...middle, fontFamily: roman, fontSize: 111, letterSpacing: "-.077em"}}>Yellowstone</div>
    <div style={{...rect(0, 282, 632, 43), ...middle, fontFamily: roman, fontSize: 36, fontStyle: "italic",
      letterSpacing: "-.036em"}}>A field guide in sound</div>
    <div style={{...rect(52, 689, 528, 56), ...middle, justifyContent: "space-between",
      fontSize: 18, borderTop: "2px solid", fontFamily: mono, letterSpacing: ".105em"}}>
      <span>WINTER EDITION</span><span>VOL. 01</span>
    </div>
    <div style={{...rect(0, 0, 632, 792), boxShadow: "inset 2px 1px 2px #f7f0db66, inset -3px -2px 2px #0005",
      background: "linear-gradient(90deg,#100b0466 0%,#fff2 1.2%,#140a0455 2.4%,#fff1 3.2%,transparent 6.7%)"}} />
    <div style={{...rect(0, 0, 632, 792), mixBlendMode: "screen",
      background: `linear-gradient(107deg,transparent ${-68 + sweep * 175}%,#ffe1b744 ${-45 + sweep * 175}%,transparent ${-27 + sweep * 175}%)`}} />
  </div>;
}

const beast = "M-111 12Q-117 1 -106 -12L-104 -21Q-113 -24 -111 -37Q-104 -28 -95 -30L-90 -37Q-79 -42 -71 -39Q-53 -70 -25 -69C-7 -68 3 -54 15 -46Q36 -35 57 -32Q92 -29 94 -14Q98 -6 102 7Q105 15 104 23L108 35Q100 33 98 24L96 9 89 -7Q86 10 80 18L81 30Q77 34 79 44L85 54 72 54 67 44 61 26 57 10 50 12Q49 26 37 34L29 51 31 56 18 56 21 44 36 19Q26 25 -1 21L-13 28 -19 25 -24 49 -20 55 -35 55 -36 31 -42 25 -46 29 -53 47 -51 54 -67 54 -65 44 -59 22 -69 33 -72 29 -81 41 -87 33 -92 40 -95 25 -102 27 -109 23Z";
function Animal({color}: {color: string}) {
  return <g fill={color}>
    <path d={beast} />
    <path d="M-81 -33Q-66 -36 -68 -49Q-60 -35 -80 -28" />
    <path d="M-103 -16Q-95 -20 -89 -17L-96 -14ZM-99 -29Q-90 -35 -85 -26Q-90 -31 -99 -29" fill={paper} />
    {Array.from({length: 27}, (_, i) => <path key={i} stroke={paper} fill="none" opacity={0.47}
      strokeWidth="0.86" d={`M${-74 + i * 1.92} ${-33 - Math.sin(i / 29 * Math.PI) * 17}q3 7 -2 14`} />)}
  </g>;
}

const tree = "M0 0 -4 14 -1 13 -9 25 -4 23 -15 38 -6 36 -21 55 -12 54 -26 69 -8 66 -17 74 -3 71 -3 85 3 85 3 71 21 76 12 68 28 72 12 52 21 55 7 36 15 38 6 22 10 24 2 12 5 14Z";
const designs = [
  {paper: "#ffdb78", dark: "#562616", light: "#f27439", caption: "American bison", date: "01"},
  {paper: "#f6edc8", dark: "#143d44", light: "#84b1b0", caption: "Steam vents", date: "02"},
  {paper: "#f7ded0", dark: "#3f203d", light: "#ea7159", caption: "Winter woods", date: "03"},
];

function perforations(w: number, h: number) {
  const holes: string[] = [];
  for (let x = 10; x < w; x += 20) for (const y of [0, h]) holes.push(`M${x - 5} ${y}a5 5 0 1 0 10 0a5 5 0 1 0 -10 0z`);
  for (let y = 10; y < h; y += 20) for (const x of [0, w]) holes.push(`M${x - 5} ${y}a5 5 0 1 0 10 0a5 5 0 1 0 -10 0z`);
  return `M0 0H${w}V${h}H0Z` + holes.join("");
}

const rim = perforations(480, 600);
export function Stamp({index, data, grow, uid}: {index: number; data: number[]; grow: number; uid: string}) {
  const {paper: sun, dark, light, caption, date} = designs[index];
  const layer = (i: number) => {
    const y = 184 + i * 8;
    return data.map((v, j) => {
      const u = j / (data.length - 1);
      const x = 32 + u * 416;
      const height = 64 * Math.sin(5.5 * u + 0.091 * i + index) + 21 * Math.sin(9 * u + i / 11);
      const wave = data[(j + i + index * 17) % data.length];
      const line = mix(y + 2, y + height - 68 * (v * 0.7 + wave * 0.3) * (1 - 0.01 * i), grow);
      return (j === 0 ? "M" : "L") + x.toFixed(1) + " " + line.toFixed(1);
    }).join("");
  };
  return <svg viewBox="0 0 480 600" width="480" height="600" style={{display: "block", fontFamily: grotesk}}>
    <defs><clipPath id={uid}><rect x="32" y="32" width="416" height="536" /></clipPath></defs>
    <path d={rim} fill={paper} fillRule="evenodd" />
    <g clipPath={`url(#${uid})`}>
      <path d="M32 32H448V568H32Z" fill={sun} />
      <circle cx={index === 1 ? 175 : 294} cy={278 - 98 * grow} r={109} fill={light} />
      {Array.from({length: 40}, (_, i) => <path key={i}
        d={layer(i) + "V568H32Z"} fill={i < 16 ? light : sun} stroke={dark} strokeWidth={i < 16 ? 1.4 : 2.6} />)}
      <g opacity={grow} transform={`translate(0 ${38 * (1 - grow)})`}>
        {index === 0 && <g transform="translate(241 334) scale(1.48)"><Animal color={dark} /></g>}
        {index === 1 && <g fill={sun}>
          {Array.from({length: 12}, (_, i) => <path key={i}
            d={`M${144 + i * 10} 410q-49 -38 16 -111t75 -121q-38 -79 64 -146`} stroke={i % 4 ? sun : dark}
            fill="none" strokeWidth={i % 4 ? 11 : 2} />)}
        </g>}
        {index === 2 && Array.from({length: 8}, (_, i) => {
          const s = 1.33 + 1.4 * Math.abs(Math.sin(i * 9 + 0.3));
          return <path key={i} d={tree} fill={dark} transform={`translate(${54 + i * 54} ${431 - 83 * s}) scale(${s})`} />;
        })}
      </g>
      <path d="M31 400Q123 393 206 407T450 392V569H31Z" fill={dark} />
      <text fill={sun} x="239" y="484" textAnchor="middle" fontFamily={roman} fontSize="73" letterSpacing="-5">Yellowstone</text>
      <text fill={sun} x="240" y="529" textAnchor="middle" fontSize="23" letterSpacing="3">{caption.toUpperCase()}</text>
      <text fill={dark} x="53" y="100" fontWeight="700" fontSize="63" letterSpacing="-5">{date}</text>
      <path d="M373 66h43m-43 8h43m-43 8h43m-43 8h43" stroke={dark} strokeWidth={3} />
    </g>
  </svg>;
}
