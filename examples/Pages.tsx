import {useEffect, useState} from "react";
import type {CSSProperties} from "react";
import {Audio} from "@remotion/media";
import {AbsoluteFill, Composition, registerRoot, staticFile, useCurrentFrame, useDelayRender} from "remotion";
import {Icon, Mouse, Wordmark, camera, clamp, ink, mix, out, pressed, step, travel} from "./DesignTools";
import {flex, grotesk, middle, rect, ui} from "./Poster";
import {bars, brief, follow, moments as cue, playerAt, second, wild, vent, writing} from "./PagesTime";
import {Cover, Plate, Rose, Stamp, Trace, folio, paper, pine, roman, saffron, shade, type Waves} from "./PagesArt";

function useWaves() {
  const [data, setData] = useState<Waves>();
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const [handle] = useState(() => delayRender("Read the field recordings"));
  useEffect(() => {
    const controller = new AbortController();
    fetch(staticFile("pages/waves.json"), {signal: controller.signal})
      .then(response => {
        if (!response.ok) throw new Error("Run pages-media.mjs to prepare the field recordings.");
        return response.json() as Promise<Waves>;
      })
      .then(levels => {
        if (![levels.wild, levels.vent].every(values => Array.isArray(values) && values.length === bars &&
          values.every(value => Number.isFinite(value) && value >= 0 && value <= 1))) throw new Error("Check pages/waves.json");
        if (!controller.signal.aborted) {
          setData(levels);
          continueRender(handle);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) cancelRender(error instanceof Error ? error : new Error(String(error)));
      });
    return () => controller.abort();
  }, [cancelRender, continueRender, handle]);
  return data;
}

type Shot = {f: number; waves: Waves};
const waveFile = "Winter audio";
const frameStyle: CSSProperties = {boxSizing: "border-box", overflow: "hidden", background: "white"};
const table = "radial-gradient(ellipse at 27% 9%,#f4f1e8,#e7e2d8 83%,#d9d3ca)";

function TextEntry({f, again}: {f: number; again: boolean}) {
  const time = again ? second : writing;
  const txt = (again ? follow : brief).slice(0, time.filter(t => f >= t).length);
  const send = again ? cue.print : cue.send;
  return <div style={{...rect(0, 0, 1128, 196), background: "white", borderRadius: 48, border: "2px solid #dededb",
    boxShadow: "0 4px 10px #13121108,0 14px 36px #2119090d", fontFamily: ui, color: ink}}>
    <div style={{...rect(39, 15, 1057, 68), ...flex, whiteSpace: "pre", fontSize: 46, letterSpacing: "-.031em"}}>
      {txt || <span style={{color: "#8b8b87"}}>{again ? "Ask for changes" : "Describe your design"}</span>}
      {txt && f < send && <span style={{height: 52, width: 3, marginLeft: 3, background: ink}} />}
    </div>
    <div style={{...rect(21, 95, 1079, 80), ...flex, gap: 24}}>
      <div style={{...middle, width: 61}}><Icon name="plus" size={37} /></div>
      <div style={{...middle, background: "#e8f1ff", color: "#155ec5", borderRadius: 100, fontSize: 26,
        fontWeight: 500, letterSpacing: "-.03em", padding: "12px 19px", gap: 9}}>
        <Icon name="pen" size={26} />Design<Icon name="down" size={17} stroke={2.3} />
      </div>
      <div style={{flex: 1}} />
      <Icon name="mic" size={32} />
      <div style={{...middle, background: ink, color: "white", borderRadius: "50%", width: 73, height: 73,
        transform: `scale(${pressed(f, send)})`}}>
        <Icon name={txt ? "arrow" : "wave"} size={38} stroke={2.1} />
      </div>
    </div>
  </div>;
}

function OnDesk({f, waves}: Shot) {
  const reveal = step(f, 13, 43);
  const push = step(f, 52, 76);
  const exit = step(f, cue.send, 175);
  const cam = travel(f, [[0,960,540,1],[46,960,540,1],[78,823,586,1.29],[110,887,577,1.31],
    [138,1074,616,1.27],[145,1074,616,1.27],[172,960,540,1]]);
  const w = mix(mix(1920, 315, reveal), 632, exit);
  const h = mix(mix(1080, 225, reveal), 792, exit);
  const p = travel(f, [[93,707,887,1],[114,980,788,1],[126,1201,748,1],[141,1450,726,0.95],[155,1450,726,0.95]]);
  return <AbsoluteFill style={{...camera(cam.x, cam.y, cam.size), color: ink}}>
    <div style={{...rect(0, 91 - 300 * exit - 146 * push, 1920, 105), ...middle, opacity: step(f, 33, 50) * (1 - push)}}>
      <Wordmark size={76} />
    </div>
    <div style={{...rect(396, 587 + 510 * exit, 1128, 196), opacity: 1 - step(f, 148, 161)}}>
      <TextEntry f={f} again={false} />
    </div>
    {[1,2].map(i => {
      const a = out(f, 15 + 7 * i, 39 + 7 * i);
      const x = i === 1 ? 937 : 1229;
      return <div key={i} style={{...rect(mix(x + 300 * (1 - a), 960, exit) - w / 2,
        mix(398 + 340 * (1 - a), 540, exit) - h / 2, w, h), background: i === 1 ? "white" : pine,
        overflow: "hidden", borderRadius: 12, color: paper, opacity: a * (1 - step(f, 145, 156)),
        transform: `rotate(${(i === 1 ? 3 : 8) * (1 - exit) + 22 * (1 - a)}deg)`, boxShadow: shade}}>
        {i === 1 ? <Plate id="graze" frame={53} focus="52% 64%" /> : <>
          <div style={rect(23, 26, 274, 92)}><Trace data={waves.wild} color={saffron} w={270} h={88} rise={a} /></div>
          <div style={{...rect(23, 147, 272, 56), ...flex, gap: 11, borderTop: "1px solid #ffffff50",
            fontFamily: ui, fontSize: 26, letterSpacing: "-.03em"}}><Icon name="wave" />{waveFile}</div>
        </>}
      </div>;
    })}
    <div style={{...rect(mix(mix(960, 654, reveal), 960, exit) - w / 2, mix(mix(540, 395, reveal), 540, exit) - h / 2, w, h),
      ...frameStyle, borderRadius: 12 * reveal, boxShadow: shade, transform: `rotate(${reveal * -8 * (1 - exit)}deg)`}}>
      <Plate id="steam" frame={Math.min(56, f)} focus="34% 50%" />
    </div>
    <Mouse {...p} opacity={step(f, 105, 118) * (1 - step(f, 147, 154))} size={p.size * pressed(f, cue.send)} />
  </AbsoluteFill>;
}

function Disk({fraction, size, active}: {fraction: number; size: number; active: boolean}) {
  return <svg viewBox="0 0 100 100" width={size} height={size} style={{display: "block"}}>
    <circle cx={50} cy={50} r={49} fill={pine} />
    <circle cx={50} cy={50} r={42} fill="none" stroke={saffron} strokeWidth="3" pathLength={1}
      strokeDasharray={`${fraction} 1`} transform="rotate(-90 50 50)" />
    <path d={active ? "M36 32H45V68H36ZM55 32H64V68H55Z" : "M38 29 72 50 38 71Z"} fill={paper} />
  </svg>;
}

function Page({f, waves}: Shot) {
  const {fraction: play, active} = playerAt(f, cue.listen, wild.frames);
  const hit = pressed(f, cue.listen);
  return <div style={{...rect(0, 0, 632, 792), color: pine, fontFamily: roman, background: paper,
    overflow: "hidden", borderRadius: "7px 0 0 7px"}}>
    <div style={{...rect(52, 47, 521, 53), ...flex, justifyContent: "space-between", ...folio,
      paddingBottom: 16, borderBottom: `2px solid ${pine}`}}>YELLOWSTONE <Rose size={40} /></div>
    <div style={{...rect(52, 145, 521, 40), ...folio}}>01 / WILDLIFE</div>
    <div style={{...rect(45, 195, 581, 185), fontSize: 116, lineHeight: 0.87, letterSpacing: "-.079em"}}>
      American<br /><i style={{letterSpacing: "-.061em"}}>bison</i>
    </div>
    <div style={{...rect(55, 446, 538, 114), fontSize: 32, letterSpacing: "-.024em", lineHeight: 1.27}}>
      Listen for the crunch of snow<br />as a bison digs for grass.
    </div>
    <div style={{...rect(50, 588, 530, 113), ...flex, gap: 30, borderTop: "1.8px solid #173c3477",
      borderBottom: "1.8px solid #173c3477"}}>
      <div style={{transform: `scale(${hit})`}}>
        <Disk fraction={play} size={75} active={active} />
      </div>
      <Trace data={waves.wild} color={pine} amount={play} w={419} h={82} />
    </div>
    <div style={{...rect(55, 719, 519, 36), ...folio, ...flex, justifyContent: "space-between", fontSize: 17}}>
      <span>FIELD RECORDING</span><span>00:0{Math.min(4, Math.round(play * wild.frames / 30))} / 00:04</span>
    </div>
    <div style={{...rect(526, 0, 106, 792), background: "linear-gradient(90deg,transparent,#5d492108 38%,#251d0d14 80%,#180e0238 99%)"}} />
  </div>;
}

function Tool({f}: {f: number}) {
  const mobile = step(f, cue.next, 470);
  return <div style={{...rect(775, 21, 370, 78), ...flex, background: "#fff", borderRadius: 100, boxShadow: shade, fontSize: 26,
    letterSpacing: "-.025em", color: ink, fontFamily: ui, fontWeight: 500}}>
    <div style={{...rect(7 + 178 * mobile, 7, 178, 64), background: ink, borderRadius: 80}} />
    {["Book", "Phone"].map((t, i) => <div key={t} style={{...rect(7 + i * 178, 7, 178, 64), ...middle,
      gap: 12, color: (i === 0) === (mobile < 0.5) ? "white" : ink, transform: `scale(${i ? pressed(f, cue.next) : 1})`}}>
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round">
        <path d={i === 0 ? "M15 7Q11 4 2 5V24Q11 23 15 26Q19 23 28 24V5Q19 4 15 7V26" :
          "M10 2H20Q23 2 23 5V25Q23 28 20 28H10Q7 28 7 25V5Q7 2 10 2M13 24H17"} />
      </svg>
      {t}
    </div>)}
  </div>;
}

function CoverTurn({f, waves}: Shot) {
  const open = step(f, cue.open + 1, 252);
  const angle = 180 * open;
  const sx = mix(644, 960, open);
  const sy = mix(144, 164, open);
  const tilt = Math.sin(open * Math.PI);
  const title = step(f, 168, 175);
  const bound = Math.max(0, -Math.cos(open * Math.PI));
  const toPhone = step(f, cue.next, 487);
  const expand = step(f, 328, 365) * (1 - step(f, 397, 433));
  const imageW = mix(632 + expand * 930, 439, toPhone);
  const imageH = mix(792 + expand * 107, 452, toPhone);
  const left = mix(sx - expand * 781, 740.5, toPhone);
  const {fraction: page, frame: picture} = playerAt(f, cue.listen, wild.frames);
  const phoneCenter = 740.5;
  const pointer = travel(f, [
    [170, 1511, 866, 1], [195, 1371, 787, 1], [209, 1201, 707, 1], [217, 1187, 700, 1],
    [239, 570, 530, 1], [281, 363, 972, 0.88], [301, 471, 859, 0.88],
    [316, 411, 801, 0.84], [326, 413, 801, 0.84], [343, 518, 931, 0.84],
    [413, 937, 389, 1], [437, 1002, 190, 1], [454, 1060, 65, 1], [465, 1060, 65, 1], [482, 1092, 117, 1],
  ]);
  return <>
    {f < 486 && <div style={{...rect(sx - 632 * bound, sy, 632 * (1 + bound), 800),
      opacity: title * (1 - step(f, 459, 471)), borderRadius: 10, background: "#e5dece", boxShadow:
      "inset 0 -9px 0 #44372a33, 0 1px 1px #3c3021a6, 0 4px 4px #4e3b2580, 3px 13px 17px #422f1870, 12px 46px 60px #513b212b"}} />}
    {f >= 252 && f < 485 && <div style={{...rect(sx - 632, sy, 632, 792), overflow: "hidden",
      transform: `translateX(${toPhone * 320}px) scale(${1 - 0.32 * toPhone})`, opacity: 1 - step(f, 459, 471),
      clipPath: `inset(0 0 0 ${(1 - bound) * 100}%)`, borderRadius: "7px 0 0 7px", background: "#ded6c6"}}>
      <Page f={f} waves={waves} />
    </div>}
    <div style={{...rect(left, mix(sy - expand * 73, 147, toPhone), imageW, imageH), overflow: "hidden", opacity: title,
      borderRadius: `${toPhone * 32}px ${7 + toPhone * 25}px ${7 * (1 - toPhone)}px 0`}}>
      <Plate id="graze" frame={picture} focus="51% 60%" />
      {expand > 0 && <div style={{...rect(0, imageH - 244, imageW, 244), background: "linear-gradient(0deg,#051311a6,transparent)",
          opacity: step(f, 354, 369) * (1 - step(f, 393, 409))}}>
        <div style={{...rect(113, 86, 400, 56), ...flex, gap: 13, color: paper, fontFamily: ui, fontSize: 23,
          letterSpacing: "-.018em"}}><Icon name="wave" size={26} />American bison</div>
        <div style={rect(112, 132, 1324, 48)}><Trace color={paper} w={1324} h={48} data={waves.wild} amount={page} /></div>
      </div>}
      <div style={{...rect(0, 0, 86, imageH), opacity: (1 - toPhone) * (1 - expand),
        background: "linear-gradient(90deg,#100f0c55,#443e3719 24%,#ffffff12 63%,transparent)"}} />
      <div style={{...rect(0, 0, imageW, imageH), opacity: 1 - open, background:
        `linear-gradient(90deg,rgba(0,0,0,0.61),#00000016 ${40 + 60 * tilt}%)`}} />
    </div>
    {angle < 180 && <div style={{...rect(sx, sy, 632, 792), transformOrigin: "0% 50%", opacity: title,
      transform: `perspective(2700px) rotateY(${-angle}deg)`}}>
      {angle <= 90 ? <Cover sweep={step(f, 172, 229)} /> : <div style={{...rect(0, 0, 632, 792), transform: "scaleX(-1)"}}>
        <Page f={f} waves={waves} />
      </div>}
      <div style={{...rect(0, 0, 632, 792), opacity: tilt, background: "linear-gradient(90deg,#3412000a,#22180a42)"}} />
    </div>}
    {f > 468 && <div style={{...rect(phoneCenter, 599, 439, 374), borderRadius: "0 0 32px 32px", background: paper,
      transformOrigin: "50% 0", transform: `scaleY(${out(f, 468, 487)})`, opacity: step(f, 468, 480)}} />}
    {f > 238 && <div style={{...rect(0, -160 * (1 - out(f, 238, 257)), 1920, 120), opacity: step(f, 241, 254)}}><Tool f={f} /></div>}
    <Mouse {...pointer} size={pointer.size * pressed(f, cue.open) * pressed(f, cue.listen) * pressed(f, cue.next)}
      opacity={f < 264 ? step(f, 180, 201) * (1 - step(f, 219, 235)) : f < 394
        ? step(f, 278, 299) * (1 - step(f, 326, 339)) : step(f, 413, 429) * (1 - step(f, 465, 475))} />
  </>;
}

function Pocket({f, waves, steam}: Shot & {steam: boolean}) {
  const {fraction, active} = playerAt(f, cue.steam, vent.frames);
  const amount = steam ? fraction : 1;
  const label = steam ? "Steam vents" : "American bison";
  return <div style={{...rect(0, 0, 439, 826), background: paper, color: pine, fontFamily: roman}}>
    <div style={rect(0, 0, 439, 452)}>
      {steam ? <Plate id="steam" frame={Math.min(99, Math.max(0, f - 505))} /> :
        <Plate id="graze" frame={wild.frames - 1} focus="51% 60%" />}
      <div style={{...rect(0, 0, 439, 170), background: "linear-gradient(180deg,#12130c66,transparent)"}} />
      <div style={{...rect(27, 30, 380, 36), ...flex, justifyContent: "space-between", color: "white",
        fontSize: 28, letterSpacing: "-.064em"}}><span>Yellowstone</span><Rose size={38} /></div>
    </div>
    <div style={{...rect(0, 452, 439, 374), opacity: out(f, 478, 496)}}>
      <div style={{...rect(31, 34, 370, 34), ...folio, fontSize: 16}}>{steam ? "02 / THERMAL" : "01 / WILDLIFE"}</div>
      <div style={{...rect(26, 72, 397, 85), fontSize: steam ? 68 : 58, letterSpacing: "-.075em"}}>{label}</div>
      <div style={{...rect(27, 183, 380, 78), ...flex, gap: 22}}>
        <Disk fraction={amount} size={67} active={steam && active} />
        <Trace color={pine} amount={amount} data={steam ? waves.vent : waves.wild} w={287} h={72} />
      </div>
      <div style={{...rect(30, 283, 373, 53), borderTop: "1.5px solid #173c3466", paddingTop: 15, ...folio, fontSize: 17,
        ...flex, justifyContent: "space-between"}}>FIELD RECORDING<Icon name="wave" size={28} /></div>
    </div>
  </div>;
}

function Mobile({f, waves}: Shot) {
  const swipe = step(f, 504, 531);
  const next = step(f, 555, 587);
  const dismiss = step(f, 488, 504);
  const hide = step(f, 666, 690);
  const x = 740.5 - 522 * next - 700 * hide;
  const point = travel(f, [[552, 831, 241, 1], [571, 1291, 358, 1], [583, 1403, 414, 1],
    [615, 1570, 788, 1], [649, 1559, 682, 1], [665, 1735, 608, 1],[682, 1745, 618, 1]]);
  return <>
    <div style={{...rect(0, -160 * dismiss, 1920, 122), opacity: 1 - dismiss}}><Tool f={f} /></div>
    <div style={{...rect(x, 147 - next * 20, 439, 826), borderRadius: 32, overflow: "hidden", boxShadow: shade}}>
      {[0,1].map(i => <div key={i} style={{...rect((i - swipe) * 439, 0, 439, 826)}}>
        <Pocket steam={i === 1} f={f} waves={waves} />
      </div>)}
      <div style={{...rect(340, 391, 65, 38), ...middle, gap: 7}}>
        {[0, 1].map(i => <div key={i} style={{width: 9 + (1 - Math.abs(i - swipe)) * 17,
          height: 9, background: "white", borderRadius: 18, opacity: 1 - 0.54 * Math.abs(i - swipe)}} />)}
      </div>
    </div>
    {f < 532 && <div style={{...rect(1097 - 289 * swipe, 478 - 23 * swipe, 58, 58), border: "3px solid white",
      background: "#ffffff36", borderRadius: 100, boxShadow: "0 6px 15px #0003", opacity: step(f, 494, 502) * (1 - step(f, 521, 531))}} />}
    {next > 0 && <div style={{...rect(687 + 710 * (1 - next), 198 + hide * 920, 1128, 512), opacity: next}}>
      <div style={{...rect(60, 35, 835, 70), ...flex, gap: 14, fontSize: 40, letterSpacing: "-.043em", color: ink,
        fontWeight: 600, fontFamily: ui}}><Icon name="wave" size={44} />{waveFile}</div>
      <div style={rect(67, 128, 980, 113)}><Trace data={waves.wild} color={pine} w={980} h={120} rise={next} /></div>
      <div style={rect(0, 283, 1128, 196)}><TextEntry f={f} again /></div>
    </div>}
    <Mouse {...point} size={point.size * pressed(f, cue.edit) * pressed(f, cue.print)}
      opacity={f < 608 ? step(f, 564, 577) * (1 - step(f, 586, 596)) : step(f, 634, 649) * (1 - step(f, 668, 677))} />
  </>;
}

function Postmark({f}: {f: number}) {
  const hit = out(f, cue.cancel - 1, cue.cancel + 6);
  if (f < cue.cancel) return null;
  return <svg width={770} height={360} viewBox="0 0 770 360" style={{...rect(1152, 647, 770, 360),
    transform: `rotate(-11deg) scale(${1.08 - 0.08 * hit})`, mixBlendMode: "multiply", opacity: 0.88}}>
    <defs>
      <path id="field-letter" d="M66 182a114 114 0 1 1 228 0a114 114 0 1 1 -228 0" />
    </defs>
    <g fill="none" stroke="#15352f">
      {[148, 139, 99].map((r, i) => <circle key={r} cx="180" cy="182" r={r} strokeWidth={i === 1 ? 2.5 : 5} />)}
      {Array.from({length: 6}, (_, i) => <path key={i} strokeWidth="5" d={`M341 ${104 + i * 31}q48 -32 94 0t94 0t94 0t94 0t94 0`} />)}
    </g>
    <text fontSize="26" fontFamily={grotesk} letterSpacing="4" fontWeight="700" fill="#15352f">
      <textPath href="#field-letter" textLength="708">YELLOWSTONE * FIELD NOTES * WINTER * </textPath>
    </text>
    <g transform="translate(123 125)" color="#15352f"><Rose size={114} /></g>
  </svg>;
}

function PrintRun({f, waves}: Shot) {
  const leave = step(f, 750, cue.end);
  const shake = f >= cue.cancel ? Math.sin((f - cue.cancel) * 1.45) * Math.exp(-(f - cue.cancel) / 2.4) : 0;
  return <AbsoluteFill style={{transform: `translate(${-2180 * leave}px,${shake * 7 - 80 * leave}px) rotate(${-5 * leave}deg)`}}>
    {[0,1,2].map(i => {
      const at = [676,688,701][i];
      const arrival = step(f, at - 11, at);
      const settle = out(f, at, at + 14);
      const tilt = [-9, 1, 9][i] - (1 - arrival) * 17 + 2 * (1 - settle);
      const size = (1 + (1 - arrival) * 0.7 - 0.037 * (1 - settle)) * (1 + step(f, 692, 733) * 0.085);
      if (arrival <= 0) return null;
      return <div key={i} style={{...rect(720 + (i - 1) * 574, 221 + (i === 1 ? -53 : 26) + 719 * (1 - arrival), 480, 600),
        transform: `scale(${size}) rotate(${tilt}deg)`, opacity: clamp(arrival * 1.6)}}>
        <div style={{...rect(4, 8, 472, 585), background: "#70553b13", boxShadow: "0 4px 10px #36261942,0 25px 30px #36261926"}} />
        <div style={rect(0,0,480,600)}><Stamp uid={`design-${i}`} index={i} grow={out(f, at - 7, at + 21)}
          data={i === 1 ? waves.vent : waves.wild} /></div>
      </div>;
    })}
    <Postmark f={f} />
  </AbsoluteFill>;
}

function Signature({f}: {f: number}) {
  const arrival = out(f, 756, 785);
  return <AbsoluteFill style={{color: ink, fontFamily: ui}}>
    <div style={{...rect(922 * (1 - arrival), 409, 1920, 164), ...middle, opacity: arrival}}>
      <Wordmark size={123} />
    </div>
    <div style={{...rect(0, 599, 1920, 68), ...middle, fontSize: 33, letterSpacing: "-.023em", color: "#575753",
      opacity: out(f, 778, 801)}}>An independent product concept</div>
    <div style={{...rect(0, 955, 1920, 69), ...middle, fontSize: 24, letterSpacing: "-.009em", color: "#6a6966",
      opacity: out(f, 785, 803)}}>Yellowstone footage and field recordings by the National Park Service</div>
  </AbsoluteFill>;
}

function Stage({f, waves}: Shot) {
  const cam = travel(f, [
    [153,960,540,1], [179,960,540,1], [206,943,544,1.11],[222,941,510,1.06],
    [254,960,530,1.01], [273,960,530,1.01],[304,773,657,1.45], [324,773,657,1.45],
    [365,960,540,1.31], [395,960,540,1.34],[434,960,533,1],[462,960,533,1],
    [487,960,536,1],[502,960,552,1.11],[537,960,551,1.21],[553,960,553,1.21],
    [587,960,540,0.96],[619,1003,531,1.01],[650,1012,532,1.05],[667,1012,532,1.05],[690,960,540,1],
  ]);
  return <AbsoluteFill style={camera(cam.x, cam.y, cam.size)}>
    {f < 487 ? <CoverTurn f={f} waves={waves} /> : <Mobile f={f} waves={waves} />}
  </AbsoluteFill>;
}

function LivingPages() {
  const f = useCurrentFrame();
  const waves = useWaves();
  if (!waves) return null;
  const warmth = step(f, 146, 178) * (1 - step(f, 549, 588)) + step(f, 667, 684) * (1 - step(f, 750, 772));
  return <AbsoluteFill style={{background: "#fff", overflow: "hidden"}}>
    <AbsoluteFill style={{background: table, opacity: warmth}} />
    {f < 175 && <OnDesk f={f} waves={waves} />}
    {f > 150 && f < 690 && <Stage f={f} waves={waves} />}
    {f >= 756 && <Signature f={f} />}
    {f > 665 && f < cue.end && <PrintRun f={f} waves={waves} />}
    <Audio name="Winter field guide" src={staticFile("pages/mix.wav")} />
  </AbsoluteFill>;
}

export const Pages = () => <Composition id="LivingPages" component={LivingPages} width={1920} height={1080}
  fps={cue.fps} durationInFrames={cue.frames} />;

registerRoot(Pages);
