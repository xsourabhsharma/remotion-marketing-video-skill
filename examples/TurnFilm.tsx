import {useLayoutEffect, useMemo, useRef} from "react";
import {Audio} from "@remotion/media";
import {Composition, registerRoot, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import {drawTurn, stock} from "./TurnArt";

type Words = {front: string; side: string};

function Sculpture({front, side}: Words) {
  const view = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const model = useMemo(() => stock(front, side), [front, side]);
  useLayoutEffect(() => {
    const c = view.current?.getContext("2d", {willReadFrequently: true});
    if (!c) throw new Error("Missing canvas for the two views.");
    drawTurn(c, model, frame);
  }, [frame, model]);
  return <canvas ref={view} width={width} height={height} aria-label={front + " / " + side} />;
}

function Film(props: Words) {
  return <>
    <Sculpture {...props}/>
    <Audio src={staticFile("turn.wav")} name="Metal and felt"/>
  </>;
}

const settings = {component: Film, fps: 30, durationInFrames: 480, defaultProps: {front:"DAY", side:"NIGHT"}};
function Root() {
  return <>
    <Composition id="WordTurnWide" width={1920} height={1080} {...settings}/>
    <Composition id="WordTurnVertical" width={1080} height={1920} {...settings}/>
    <Composition id="WordTurnSquare" width={1080} height={1080} {...settings}/>
    <Composition id="WordTurnFeed" width={1080} height={1350} {...settings}/>
  </>;
}

registerRoot(Root);
