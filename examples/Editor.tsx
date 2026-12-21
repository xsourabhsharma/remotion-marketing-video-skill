import {AbsoluteFill} from "remotion";
import {FieldMark, Poster, flex, grotesk, middle, rect, ui} from "./Poster";
import {Station} from "./Station";
import {TurnObject, indexOfView, type SculptureProps} from "./TurnObject";
import {angleAt, correction, pace, question, typeAt, venue} from "./DesignTime";
import {BriefChip, Icon, Mouse, Round, blue, camera, edge, ink, lift, milk,
  mix, out, pressed, step, travel, type Key} from "./DesignTools";

type Props = Pick<SculptureProps, "model" | "optical"> & {f: number};
const center = 1190;
const mid = 510;
const slider = {x: 970, y: 968, length: 370};
const knob = (degrees: number) => slider.x + slider.length * degrees / 90;
const clickX = 1661;
const clickY = 806;
const actionX = 1630;
const flat = {background: "white", boxShadow: lift, border: "1.35px solid " + edge, borderRadius: 23};

function Notes({f}: {f: number}) {
  const change = out(f, pace.enter, pace.enter + 17);
  return <div style={{...rect(0, 0, 460, 1080), background: "white", borderRight: "1.5px solid " + edge,
    fontSize: 25, letterSpacing: "-.021em"}}>
    <div style={{...rect(24, 16, 401, 64), ...flex, gap: 23}}>
      <Icon name="side" size={32} />
      <div style={{...flex, gap: 6, fontSize: 30, fontWeight: 600, letterSpacing: "-.043em"}}>
        ChatGPT <Icon name="down" size={18} />
      </div>
      <div style={{flex: 1}} /><Icon name="chat" size={29} />
    </div>
    <div style={{...rect(121, 159, 300, 89)}}><BriefChip scale={0.95} /></div>
    <div style={{...rect(73, 263, 346, 116), ...flex, background: "#f1f1ef", padding: "0 24px", borderRadius: 32, lineHeight: 1.38}}>
      {question}
    </div>
    <div style={{...rect(34, 444, 377, 174), lineHeight: 1.43}}>
      <div style={{...flex, gap: 11, fontSize: 21, color: "#6a6a66", marginBottom: 20}}>
        <Icon name="done" size={23} />Created a moving poster
      </div>
      Drag the angle to see what happens as you walk past.
    </div>
    <div style={{...rect(34, 616, 260, 42), ...flex, color: "#878785", gap: 23}}>
      <Icon name="export" size={24} /><Icon name="more" size={27} />
    </div>
    <div style={{...rect(34, mix(768, 754, change), 383, 68), ...flex, opacity: change, gap: 11, fontSize: 21, color: "#676763"}}>
      <Icon name="done" size={23} />Updated the venue
    </div>
    <div style={{...rect(23, 860, 410, 175), ...flat, padding: "19px 23px", borderRadius: 32}}>
      <div style={{color: "#888885", marginTop: 3}}>Ask for a change</div>
      <div style={{...rect(19, 94, 369, 58), ...flex, gap: 17}}>
        <Icon name="plus" size={31} />
        <div style={{...flex, fontSize: 22, color: "#1463c3", gap: 7}}><Icon name="pen" size={24} />Design</div>
        <div style={{flex: 1}} />
        <Icon name="mic" /><Round active size={52}><Icon name="wave" /></Round>
      </div>
    </div>
  </div>;
}

function Bar({f}: {f: number}) {
  return <div style={{...rect(460, 0, 1460, 101), ...flex, background: "white",
    padding: "0 39px", borderBottom: "1.5px solid " + edge, gap: 29, fontSize: 25}}>
    <Icon name="close" size={32} />
    <div style={{...flex, gap: 13, fontWeight: 600, fontSize: 27, letterSpacing: "-.034em"}}>
      Type in Motion<Icon name="down" size={20} />
    </div>
    <div style={{fontSize: 21, color: "#747472"}}>{f >= pace.enter && f < pace.enter + 15 ? "Saving..." : "Saved"}</div>
    <div style={{flex: 1}} />
    <Icon name="undo" /><span style={{color: "#b4b4b2"}}><Icon name="redo" /></span>
    <div style={{height: 30, width: 1.5, background: edge}} />
    <Icon name="more" size={29} />
    <div style={{...middle, fontSize: 23, fontWeight: 500, borderRadius: 50, background: ink, color: "white",
      padding: "13px 27px", gap: 11}}><Icon name="export" size={23} />Share</div>
  </div>;
}

function Location({f}: {f: number}) {
  const editing = f >= pace.select && f < pace.enter;
  const selection = f < correction[0];
  const text = selection ? "Gallery 2" : typeAt(f, venue, correction);
  return <div style={{whiteSpace: "pre", position: "relative"}}>
    {editing ? <>
      <div style={{...rect(-16, -9, 0, 74), width: "calc(100% + 32px)", border: "3px solid " + blue}}>
        {[-1, 1].map(sign => <div key={sign} style={{...rect(0, 26, 14, 14), left: sign < 0 ? -9 : "calc(100% - 5px)",
          background: "white", border: "3px solid " + blue, borderRadius: 2}}/>)}
      </div>
      <span style={{background: selection ? "#b3d8ff" : "transparent"}}>{text}</span>
      {!selection && <div style={{...rect(0, 1, 3, 51), background: blue, left: "100%"}} />}
      <div style={{...rect(-146, -133, 329, 77), ...middle, ...flat, gap: 21, fontFamily: ui, fontSize: 30,
        letterSpacing: "-.03em", fontWeight: 500, transform: `scale(${0.89 + 0.11 * out(f, pace.select, pace.select + 7)})`}}>
        Arial<Icon name="down" size={20} />
        <div style={{height: 35, width: 2, background: edge}} />
        44<strong style={{fontFamily: grotesk}}>B</strong>
        <div style={{width: 29, height: 29, borderRadius: "50%", background: ink}} />
      </div>
    </> : text}
  </div>;
}

function Angle({f, degrees}: {f: number; degrees: number}) {
  const grabbing = step(f, 320, 335) * (1 - step(f, pace.release + 2, 473));
  const p = knob(degrees);
  const cyan = grabbing > 0.3 ? blue : ink;
  return <>
    <div style={{...rect(634, 922, 1121, 92), ...flat, borderRadius: 54}} />
    <div style={{...rect(677, 935, 242, 66), ...flex, gap: 17, fontWeight: 500, fontSize: 26, whiteSpace: "nowrap"}}>
      <Icon name="orbit" size={37} stroke={1.55} />View angle
    </div>
    <div style={{...rect(slider.x, slider.y - 3.5, slider.length, 7), borderRadius: 10, background: "#dededc"}}>
      <div style={{...rect(0, 0, p - slider.x, 7), borderRadius: 10, background: cyan}} />
      {[1, 2, 3, 4, 5].map(i => <div key={i} style={{...rect((slider.length / 6) * i, 17, 1.5, 6), background: "#bfbfbc"}} />)}
    </div>
    <div style={{...rect(p - 16, slider.y - 16, 32, 32), background: "white", borderRadius: "50%",
      border: "3px solid " + cyan, boxShadow: `0 2px 6px #0003,0 0 0 ${12 * grabbing}px #2388f821`,
      transform: `scale(${pressed(f, pace.drag)})`}} />
    <div style={{...rect(1379, 937, 95, 62), ...middle, fontVariantNumeric: "tabular-nums", fontWeight: 500, fontSize: 26,
      background: "#f5f5f3", borderRadius: 16, whiteSpace: "nowrap"}}>{Math.round(degrees)}{"\u00b0"}</div>
    <div style={{...rect(1504, 945, 1.5, 46), background: edge}} />
    <div style={{...rect(actionX - 100, 935, 200, 66), ...middle, gap: 12, borderRadius: 44, fontWeight: 500, fontSize: 25,
      background: f > 610 && f < 686 ? "#efefed" : "transparent", transform: `scale(${pressed(f, pace.open)})`}}>
      <Icon name="cube" size={28} />Mockup<Icon name="down" size={19} />
    </div>
  </>;
}

function Previews({f, model, optical}: Props) {
  const open = out(f, pace.open, 642) * (1 - step(f, pace.choose + 1, 689));
  if (!open) return null;
  return <div style={{...rect(961, 644, 789, 255), ...flat, opacity: open, padding: "19px 20px", display: "flex", gap: 15,
    borderRadius: 32, boxShadow: "0 8px 17px #0000000b, 0 14px 53px #24241a22", transformOrigin: "83% 100%",
    transform: `translateY(${(1 - open) * 38}px) scale(${0.88 + open * 0.12})`}}>
    {["Print", "Phone", "Station"].map((name, i) => {
      const hover = i === 2 && f >= 653;
      return <div key={name} style={{borderRadius: 20, padding: 8, color: hover ? blue : ink, fontWeight: 500, fontSize: 25,
        background: hover ? "#ebf3ff" : "white", transform: `scale(${i === 2 ? pressed(f, pace.choose) : 1})`}}>
        <div style={{position: "relative", width: 223, height: 146, background: "#e4e5e6", borderRadius: 13, overflow: "hidden"}}>
          {i === 0 && <div style={{...rect(24, 24, 176, 99), transform: "rotate(-8deg)", boxShadow: "2px 5px 10px #36362d47"}}>
            <Poster {...{model, optical}} view={0} scale={176 / 1920} />
          </div>}
          {i === 1 && <div style={{...rect(63, 11, 100, 201), background: "#f8f6ed", borderRadius: 16,
            border: "5px solid #111", boxShadow: "3px 5px 7px #18181a24"}}>
            <div style={{...rect(30, 4, 27, 6), borderRadius: 9, background: ink}} />
            <div style={{...rect(0, 35, 90, 51)}}><TurnObject {...{model, optical}} view={120} /></div>
            <div style={{...rect(9, 96, 47, 11)}}><FieldMark size={10} /></div>
          </div>}
          {i === 2 && <div style={{...rect(-19, 0, 1920, 1080), transform: "scale(.136)", transformOrigin: "0 0"}}>
            <Station f={42} model={model} optical={optical} />
          </div>}
        </div>
        <div style={{...middle, marginTop: 11}}>{name}</div>
      </div>;
    })}
  </div>;
}

const shots: Key[] = [
  [165, 1034, 487, 8.1], [184, 1045, 518, 5.4], [220, center, mid, 1.5],
  [240, center, mid, 1.5], [282, 960, 540, 1], [300, 960, 540, 1],
  [327, 1023, 947, 1.969], [341, 1023, 947, 1.969], [365, center, 574, 1.174],
  [433, center, 574, 1.174], [463, center, mid, 1.5], [476, center, mid, 1.5],
  [508, 1615, 773, 3.91], [567, 1615, 773, 3.91],
  [601, center, 574, 1.18], [624, center, 574, 1.18],
  [649, 1351, 796, 1.945], [683, 1351, 796, 1.945], [705, center, mid, 1.503],
];
const pointerPath: Key[] = [
  [269, 761, 1191, 1.13], [289, 839, 998, 1.07], [323, slider.x, slider.y, 0.82],
  [pace.release + 3, slider.x + slider.length, slider.y, 0.94],
  [478, 1464, 991, 1], [509, clickX, clickY, 0.55],
  [519, clickX, clickY, 0.55], [539, 1699, 901, 0.61],
  [566, 1699, 901, 0.61], [591, 1611, 922, 0.89], [613, actionX + 10, slider.y, 0.9],
  [632, actionX + 10, slider.y, 0.9], [661, 1607, 769, 0.86], [680, 1607, 769, 0.86],
];

export function Editor({f, model, optical}: Props) {
  const view = indexOfView(f - pace.drag);
  const degrees = model.cameras[view][0] * 180 / Math.PI;
  if (Math.abs(degrees - angleAt(view)) > 1e-5) throw new Error("The orbit no longer matches the cue sheet.");
  const pan = travel(f, shots);
  const m = travel(f, pointerPath);
  const dragging = f >= 323 && f <= pace.release + 3;
  const depth = out(f, pace.open, 640) * (1 - step(f, pace.choose + 1, 689));
  const active = f >= 506 && f <= 526;
  const assemble = 1 - step(f, 175, 218);
  const start = out(f, 167, 181);
  const preview = out(f, pace.choose + 7, 700);
  const viewIndex = f < 225 ? Math.round(assemble * 14) : view;
  const mouseScale = dragging ? (0.83 + step(f, 345, 365) * 0.12) : m.size;
  return <AbsoluteFill style={{fontFamily: ui, color: ink, background: milk, opacity: start, overflow: "hidden"}}>
    <AbsoluteFill style={camera(pan.x, pan.y, pan.size)}>
      <AbsoluteFill style={{filter: depth ? `blur(${depth * 5.25}px)` : undefined, opacity: 1 - depth * 0.31}}>
      <div style={{...rect(-200, 0, 2420, 1600), background: "#f4f4f2"}} />
      {f < 326 && <Notes f={f} />}<Bar f={f} />
      <div style={{...rect(550, 150, 1280, 720), boxShadow: "0 0 0 1.2px #1716070b, 0 7px 19px #2a2b200f", overflow: "hidden"}}>
        {preview < 1 && <Poster {...{model, view: viewIndex, optical, open: assemble * 1.4, polish: step(f, 206, 223)}} scale={2 / 3} location={<Location f={f} />} />}
        {preview > 0 && <div style={{...rect(0, 0, 1920, 1080), opacity: preview, transformOrigin: "0 0", transform: "scale(.6666666667)"}}>
          <Station f={0} model={model} optical={optical} />
        </div>}
      </div>
      <Angle f={f} degrees={degrees} />
      </AbsoluteFill>
      <Previews {...{f, model, optical}} />
      {f >= 265 && <Mouse x={dragging ? knob(degrees) : m.x} y={dragging ? slider.y : m.y}
        size={mouseScale * pressed(f, pace.drag) * pressed(f, pace.select) * pressed(f, pace.choose) * pressed(f, pace.open)}
        opacity={(1 - step(f, 515, 526) + step(f, 577, 594)) * (1 - step(f, 683, 692))} beam={active} />}
    </AbsoluteFill>
  </AbsoluteFill>;
}
