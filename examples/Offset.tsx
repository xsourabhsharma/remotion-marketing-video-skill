import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from "remotion";

const paper = "#fff2cc";
const red = "#ff4828";
const ink = "#181515";
const blue = "#203cdc";

const letters = {
  O: "M50 0Q99 0 99 50V90Q99 140 50 140Q1 140 1 90V50Q1 0 50 0Z M50 32Q37 32 37 50V90Q37 108 50 108Q63 108 63 90V50Q63 32 50 32Z",
  F: "M2 2H98V35H40V59H90V91H40V138H2Z",
  S: "M97 46H62Q62 29 49 29Q37 29 37 39C37 55 99 52 99 96Q99 140 50 140Q1 140 1 92H37Q37 111 51 111Q63 111 63 100C63 84 2 88 2 43Q2 0 50 0Q97 0 97 46Z",
  E: "M2 2H97V35H39V55H88V85H39V105H97V138H2Z",
  T: "M0 2H100V36H69V138H31V36H0Z",
};
const word = ["O", "F", "F", "S", "E", "T"] as const;
const move = (t: number, start: number, end: number) => interpolate(t, [start, end], [0, 1], {
  easing: Easing.bezier(0.76, 0, 0.16, 1),
  extrapolateLeft: "clamp", extrapolateRight: "clamp",
});

const Roller = ({t}: {t: number}) => {
  const turn = move(t, 0.09, 1.18);
  const northWest = move(t, 1.08, 1.6);
  return (
    <g transform={`translate(${540 - 296.4 * northWest} ${540 - 202.35 * northWest}) rotate(${-38 + 38 * turn})`}>
      {Array.from({length: 15}, (_, i) => {
        const n = 14 - i;
        const s = 5.35 + 4 * (1 - turn) - 2.5 * northWest;
        const theta = n * 0.11 + 3.5 * t;
        const travel = (1 - move(t, 0.42, 1.45)) * n * 43;
        return <path key={i} d={letters.O} fillRule="evenodd" fill={[ink, paper, blue, red][n % 4]}
          transform={`translate(${Math.cos(theta) * travel} ${Math.sin(theta) * travel}) scale(${s}) translate(-50 -70)`} />;
      })}
    </g>
  );
};

const Print = ({t, plate}: {t: number; plate: number}) => {
  const settle = move(t, 5.65, 6.65);
  const offset = plate * (1 - settle);
  const expand = move(t, 4.05, 4.65) - move(t, 5.26, 6);
  const size = 2.85 + 1.5 * expand - settle * 0.07;
  return (
    <g transform={`translate(540 540) scale(${size})`} fill={[ink, red, blue][plate]}>
      {word.map((letter, i) => {
        if (i === 0 && t < 1.6) return null;
        const col = i % 3;
        const row = Math.floor(i / 3);
        const arrival = i === 0 ? 1 : move(t, 1.32 + 0.059 * i, 1.84 + 0.059 * i);
        const shear = move(t, 2.25, 2.8) - move(t, 3.5, 4.2);
        const drop = move(t, 4.47 + col * 0.13, 5.18 + col * 0.13);
        const x = (col - 1) * 104 + offset * (8 + 21 * shear) * (row ? -1 : 1);
        const y = (row - 0.5) * 142 + (row ? 1 : -1) * (1 - arrival) * 352 + offset * 5;
        const skew = (row ? 1 : -1) * shear * 14;
        return (
          <g key={i} transform={`translate(${x} ${y}) skewX(${skew})`}>
            {(t < 4.4 ? [0] : [0, 1]).map((copy) => {
              const shift = 350 * (drop - copy);
              return <path key={copy} d={letters[letter]} fillRule="evenodd"
                transform={`translate(-50 ${-70 + shift})`} />;
            })}
          </g>
        );
      })}
    </g>
  );
};

const Register = ({t}: {t: number}) => (
  <g stroke={ink} fill="none" strokeWidth={2.8}>
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => (
      <g key={`${x}${y}`} transform={`translate(${540 + x * 478} ${540 + y * 478}) rotate(${90 * move(t, 5.88, 6.8)})`}>
        <circle r="15" /><path d="M-25 0H25M0 -25V25" />
      </g>
    ))}
  </g>
);

export const Offset = () => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const intro = t < 1.6;
  const registration = move(t, 2.1, 2.38) - move(t, 3.84, 4.1) + move(t, 6, 6.4);
  return (
    <AbsoluteFill style={{background: t >= 4.45 && t < 5.58 ? red : paper}}>
      <svg viewBox="0 0 1080 1080" width="100%" height="100%">
        <defs>
          <pattern id="screen" patternUnits="userSpaceOnUse" width="5" height="5">
            <circle cx="2.5" cy="2.5" r="1" fill={ink} opacity="0.2" />
          </pattern>
        </defs>
        {intro ? <Roller t={t} /> : null}
        {t >= 1.32 ? (
          <g style={{mixBlendMode: "multiply"}}>
            <Print t={t} plate={2} />
            <Print t={t} plate={1} />
            <Print t={t} plate={0} />
          </g>
        ) : null}
        <rect width="1080" height="1080" fill="url(#screen)" />
        <g opacity={registration}>
          <Register t={t} />
          <g fill={ink} textAnchor="middle" fontFamily="Courier New, monospace" fontWeight={700} fontSize={27} letterSpacing={4}>
            <text x="540" y="72">OFFSET PRESS</text>
            <text x="540" y="1028">THREE INKS / ONE PRINT</text>
          </g>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
